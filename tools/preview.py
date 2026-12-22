"""Run the VoxelBox PR locally on a loopback preview server."""

import argparse
import json
import mimetypes
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import URLError
from urllib.parse import quote, unquote, urlsplit
from urllib.request import Request, urlopen

RETIRED_SERVER_SLUGS = {
    "american-truck-simulator", "beammp", "enshrouded", "euro-truck-simulator-2",
    "garrys-mod", "left-4-dead-2", "minecraft", "no-more-room-in-hell",
    "rust", "satisfactory", "sons-of-the-forest", "squad",
    "team-fortress-2", "terraria", "the-forest",
}
RETIRED_SERVER_ROUTES = {f"/{slug}-server" for slug in RETIRED_SERVER_SLUGS}
# Retired games that have a current server guide go to that guide.
RETIRED_SERVER_GUIDES = {
    "/enshrouded-server": "/servers/embervale",
    "/satisfactory-server": "/servers/ficsit-sector-7",
}
FORM_PATHS = {
    "/api/apply", "/api/beta-signup", "/api/contact", "/api/push/subscribe",
    "/api/push/unsubscribe", "/api/preview-lead",
}
LEAD_ENDPOINT = b"https://demos.voxelbox.org/api/lead"
SHOWCASE_FEED = "/assets/showcase-status/current.json"
NEWS_FEED = "/api/preview-news"
NEWS_UPSTREAM = "https://panel.voxelbox.org/vb-status/news.json"
CSP = (
    "default-src 'self'; script-src 'self'; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "font-src 'self' https://fonts.gstatic.com data:; "
    "img-src 'self' data: https://static-cdn.jtvnw.net https://demos.voxelbox.org "
    "https://eleven-public-cdn.elevenlabs.io; "
    "connect-src 'self' https://demos.voxelbox.org https://panel.voxelbox.org "
    "https://status.voxelbox.org; frame-ancestors 'self'; base-uri 'self'; "
    "form-action 'self'; object-src 'none'"
)


class PreviewHandler(BaseHTTPRequestHandler):
    def respond(self, status, content_type, body, headers=None):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("X-Content-Type-Options", "nosniff")
        for name, value in (headers or {}).items():
            self.send_header(name, value)
        self.end_headers()
        if self.command != "HEAD":
            try:
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionAbortedError, ConnectionResetError):
                # The browser navigated away before the response finished.
                pass

    def redirect(self, path, status=HTTPStatus.MOVED_PERMANENTLY):
        self.respond(status, "text/plain; charset=utf-8", b"", {"Location": path})

    def json_response(self, status, **data):
        self.respond(status, "application/json", json.dumps(data).encode("utf-8"))

    def serve_file(self, path, status=HTTPStatus.OK):
        content_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        body = path.read_bytes()
        if path.suffix in {".html", ".js"}:
            body = body.replace(LEAD_ENDPOINT, b"/api/preview-lead")
            body = body.replace(NEWS_UPSTREAM.encode(), NEWS_FEED.encode())
        if self.server.exercise_forms and path.name in {"engine-20261030.js", "notifications-20261030.js"}:
            production_check = b"[\x27voxelbox.org\x27,\x27www.voxelbox.org\x27].includes(location.hostname)"
            body = body.replace(production_check, b"true")
        if content_type.startswith("text/") or path.suffix == ".js":
            content_type += "; charset=utf-8"
        self.respond(status, content_type, body)

    def not_found(self):
        error_page = self.server.site_root / "404.html"
        if error_page.is_file():
            self.serve_file(error_page, HTTPStatus.NOT_FOUND)
        else:
            self.respond(HTTPStatus.NOT_FOUND, "text/plain; charset=utf-8", b"Page not found")

    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if path in {"/", "/home"}:
            self.serve_file(self.server.site_root / "index.html")
            return
        if path in {"/index", "/index.html", "/auth", "/auth/", "/play", "/play/"}:
            self.redirect("/home")
            return
        if path in {"/start-a-project", "/start-a-project/"}:
            self.redirect("https://portal.voxelbox.org/start-a-project/", HTTPStatus.FOUND)
            return
        if path.removesuffix(".html") in RETIRED_SERVER_ROUTES:
            self.redirect(RETIRED_SERVER_GUIDES.get(path.removesuffix(".html"), "/servers"))
            return
        if path.removesuffix(".html") == "/fivem-server" or path.startswith("/rp/"):
            self.respond(HTTPStatus.GONE, "text/plain; charset=utf-8", b"Gone")
            return
        if path == "/api/push/key":
            if self.server.exercise_forms:
                self.json_response(HTTPStatus.OK, key="AQ", preview=True)
            else:
                self.json_response(HTTPStatus.SERVICE_UNAVAILABLE, error="Web push is disabled in preview.")
            return
        if path == "/api/beta-signup/health":
            self.json_response(HTTPStatus.OK, ok=True, preview=True)
            return
        if not path.startswith("/") or "\\" in path or "\x00" in path:
            self.not_found()
            return
        if path == NEWS_FEED:
            self.serve_public_feed(NEWS_UPSTREAM)
            return
        if path == SHOWCASE_FEED:
            self.serve_showcase_feed()
            return
        parts = path.strip("/").split("/")
        if any(part.startswith(".") for part in parts) or parts[0] in {"api", "tools"}:
            self.not_found()
            return

        root = self.server.site_root
        candidate = root.joinpath(*parts).resolve()
        if not candidate.is_relative_to(root):
            self.not_found()
            return
        # Match the origin's try_files preference for /route.html over /route/.
        clean_page = candidate.with_name(candidate.name + ".html")
        if not path.endswith("/") and not candidate.suffix and clean_page.is_file():
            self.serve_file(clean_page)
        elif candidate.is_file() and not path.endswith("/"):
            self.serve_file(candidate)
        elif (candidate / "index.html").is_file():
            if path.endswith("/"):
                self.serve_file(candidate / "index.html")
            else:
                self.redirect(quote(path, safe="/") + "/")
        else:
            self.not_found()

    def serve_showcase_feed(self):
        snapshot = self.server.site_root / SHOWCASE_FEED.lstrip("/")
        self.serve_public_feed("https://voxelbox.org" + SHOWCASE_FEED, snapshot)

    def serve_public_feed(self, url, snapshot=None):
        request = Request(
            url, headers={"User-Agent": "VoxelBox PR preview", "Accept": "application/json"},
        )
        try:
            with urlopen(request, timeout=5) as response:
                body = response.read(65536)
                data = json.loads(body)
                if not isinstance(data, dict):
                    raise ValueError("Expected a JSON object")
        except (OSError, URLError, ValueError):
            if snapshot is not None and snapshot.is_file():
                self.serve_file(snapshot)
            else:
                self.json_response(HTTPStatus.SERVICE_UNAVAILABLE, error="The live feed is unavailable.")
            return
        self.respond(HTTPStatus.OK, "application/json", body)

    do_HEAD = do_GET

    def do_POST(self):
        if urlsplit(self.path).path not in FORM_PATHS:
            self.json_response(HTTPStatus.NOT_FOUND, error="Unknown preview form.")
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 65536:
                raise ValueError("Invalid payload length")
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError("Expected a JSON object")
        except (UnicodeError, ValueError):
            self.json_response(HTTPStatus.BAD_REQUEST, error="Invalid preview form submission.")
            return
        # No delivery, storage or upstream request occurs here.
        self.json_response(HTTPStatus.OK, ok=True, preview=True)

    def log_request(self, code="-", size="-"):
        if not self.server.quiet:
            super().log_request(code, size)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--quiet", action="store_true", help="Hide individual request logs.")
    parser.add_argument("--exercise-forms", action="store_true", help="Exercise forms against local mocks.")
    args = parser.parse_args()
    root = args.root.resolve()
    if not (root / "index.html").is_file():
        parser.error(f"index.html is missing in {root}")
    with ThreadingHTTPServer(("127.0.0.1", args.port), PreviewHandler) as server:
        server.site_root = root
        server.quiet = args.quiet
        server.exercise_forms = args.exercise_forms
        print(f"Preview at http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
