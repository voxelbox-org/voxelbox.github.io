"""Copy the homepage navigation to the studio, work, server and case study pages."""

import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HEADER = re.compile(r'<header class="studio-header">.*?</dialog>', re.S)
FOOTER = re.compile(r'<footer class="studio-footer">.*?</footer>', re.S)


def shared_shell(active=""):
    home = (ROOT / "index.html").read_text(encoding="utf-8")
    header, footer = HEADER.findall(home), FOOTER.findall(home)
    if len(header) != 1 or len(footer) != 1 or "/cdn-cgi/" in header[0] + footer[0]:
        raise ValueError("Expected the original homepage navigation and footer.")
    menu = re.sub(r'\s*<nav class="home-chapter-index".*?</nav>\s*', '\n  ', header[0], flags=re.S)
    menu = menu.replace('<a href="/home" aria-current="page">', '<a href="/home">')
    if active:
        link = f'<a href="/{active}"'
        menu = menu.replace(link + ">", link + ' aria-current="page">', 1)
    return menu, footer[0]


def section(page):
    if page.parent.name == "work" or page.stem in ("portfolio", "case-studies"):
        return "work"
    if page.stem == "business-launch":
        return "services"
    if page.stem in ("about", "games", "services", "work"):
        return page.stem
    return ""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Report stale markup without writing files.")
    args = parser.parse_args()
    pending = {}
    count = 0
    for folder in (ROOT, ROOT / "work", ROOT / "case-studies", ROOT / "servers"):
        for page in folder.glob("*.html"):
            if page.name == "index.html":
                continue
            html = page.read_bytes().decode("utf-8")
            if "/assets/studio-shell.css" not in html:
                continue
            header, footer = shared_shell(section(page))
            result, heads = HEADER.subn(lambda _: header, html)
            result, feet = FOOTER.subn(lambda _: footer, result)
            if (heads, feet) != (1, 1):
                raise ValueError(f"Unexpected shell in {page}")
            count += 1
            if result != html:
                pending[page] = result
    if args.check and pending:
        parser.exit(1, "Stale navigation in " + ", ".join(str(p.relative_to(ROOT)) for p in pending) + "\n")
    for page, content in pending.items():
        page.write_bytes(content.encode("utf-8"))
    print(f"Checked {count} pages and updated {len(pending)}.")


if __name__ == "__main__":
    main()
