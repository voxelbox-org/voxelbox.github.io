"""Regenerate the public case study index and details from source."""

import argparse
import html
from pathlib import Path

from studio_shell import shared_shell

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://voxelbox.org"


STUDIES = [  # oldest first; rendered newest-first on the hub
    dict(
        num="01", slug="community-game-servers",
        title="Community game servers — where it all started",
        h1='Community game <span class="g">servers.</span>',
        status="live", tags=["game servers", "self-hosted", "community"],
        summary="Free, well-run game worlds on hardware we own — the build that started VoxelBox, and the ops discipline everything else inherited.",
        problem=[
            "Free community servers usually mean laggy, abandoned worlds; well-run ones usually mean a subscription. Players kept having to choose between a stable world and a welcoming one.",
            "The reason is unglamorous: running servers properly is operations work — backups, updates, moderation, and clear communication. Most volunteer setups skip it, and the world quietly dies a few weeks after launch.",
        ],
        built=[
            "A self-hosted game server platform on hardware we own — Minecraft, Palworld, Satisfactory, and more — treated like production infrastructure rather than a hobby box.",
            "That means a management panel for provisioning worlds, a public live-status page anyone can check, scheduled backups, and update notices people can actually rely on.",
        ],
        parts=[
            ("Panel", "A web console for provisioning and managing every world from one place."),
            ("Status", "A public live-status page — no guessing whether the server is up."),
            ("Backups", "Scheduled snapshots, so a bad update never costs a community its world."),
            ("Comms", "Update notices and announcements that reach players before the change does."),
        ],
        outcome=[
            "The worlds are still online and the communities outlived week one — the real test. Just as important, the discipline these servers demanded (monitoring, backups, honest status pages) is the same discipline that now runs every client system we ship.",
        ],
        link=("/servers", "See the worlds"),
    ),
    dict(
        num="02", slug="custom-prints",
        title="Custom 3D prints — a print shop run like a server farm",
        h1='Prints, run like <span class="g">production.</span>',
        status="live", tags=["3D printing", "fabrication", "made-to-order"],
        summary="Made-to-order 3D prints — from idea or file to finished part — with the same queue, quality checks, and status comms we give servers.",
        problem=[
            "One-off custom parts and gifts sit in an awkward gap: mass production won't touch them, and bespoke fabrication is priced for businesses. Most hobby print services fill the gap badly — no queue, no quality bar, no idea when your part ships.",
            "The printing is the easy half. The hard half is everything around it: intake, scheduling, failure recovery, and telling people what's actually happening with their order.",
        ],
        built=[
            "A made-to-order print service run with server-ops discipline. Requests come in as anything from a rough idea to a finished model file, get turned into a printable design, and enter a real queue.",
            "The printers are treated like the rest of our fleet: jobs are monitored, failures are caught and re-run instead of shipped, and the customer hears about progress without having to ask.",
        ],
        parts=[
            ("Intake", "From a rough idea or a model file to a printable design."),
            ("Queue", "A real schedule — orders don't disappear into a pile."),
            ("QC", "Failed or flawed prints get caught and re-run, not shipped."),
            ("Comms", "Status updates along the way, unprompted."),
        ],
        outcome=[
            "The same ops discipline we apply to servers, applied to atoms. Custom parts ship predictably, and the service pays its way inside a brand people already trust with their game worlds.",
        ],
        link=("/3d-prints", "See the print service"),
    ),
    dict(
        num="03", slug="demo-pipeline",
        title="The demo pipeline — a live site in minutes",
        h1='The demo <span class="g">pipeline.</span>',
        status="live", tags=["infrastructure", "hosting", "web"],
        summary="Idea to live, shareable demo in minutes — every mockup gets its own voxelbox.org subdomain, TLS included, no server work per site.",
        problem=[
            "The best pitch for a business without a website is showing them <em>their</em> site — not a portfolio PDF. But standing up a hosted, shareable demo used to cost an afternoon of server work per prospect: a vhost, a certificate, DNS, deployment.",
            "At one demo a month that's tolerable. As a sales motion, it's a bottleneck.",
        ],
        built=[
            "A publishing pipeline on our own hardware. Every demo gets its own voxelbox.org subdomain with TLS through secure tunnels — no ports opened, no per-site server setup.",
            "One JSON feed drives the whole catalog, and the voxelbox.org homepage reads the same feed — so new work automatically appears on the front page the moment it's published.",
        ],
        parts=[
            ("Router", "One reverse proxy fronts every demo site — adding one is configuration, not surgery."),
            ("Tunnels", "TLS and public reachability without exposing the home network."),
            ("Feed", "A single JSON file is the catalog, the demo shelf, and the homepage wall."),
            ("Zero-touch", "Publish a demo and the homepage updates itself — no HTML edits."),
        ],
        outcome=[
            "Idea to live, shareable demo in minutes. It's the machinery behind the live portfolio list on our homepage — and behind every mockup we hand a prospect.",
        ],
        link=("https://demos.voxelbox.org", "Browse the demo shelf"),
    ),
    dict(
        num="04", slug="self-hosted-ai",
        title="The AI stack — models on metal we own",
        h1='Models on metal <span class="g">we own.</span>',
        status="in production", tags=["self-hosted LLMs", "image gen", "speech", "infrastructure"],
        summary="Language models, image generation, speech, and private search — served from our own AI hardware, with cloud models pulled in only when a task earns it.",
        problem=[
            "Building AI products on rented APIs means per-token bills, rate limits, and data leaving the building on every request. That's fine for a prototype; it's a poor foundation for products that run around the clock.",
            "We wanted to build AI features where the economics and the privacy are ours — and where an experiment that runs all night doesn't show up as an invoice.",
        ],
        built=[
            "A dedicated AI compute node serving open-weight language models behind one API, plus an image-generation studio, speech-to-text and text-to-speech, and a private meta-search engine.",
            "On top of it, a hybrid routing layer: local models handle the volume, and frontier cloud models are pulled in only for the tasks that genuinely need them. Running it for real also taught us the failure modes — the stack now has memory guardrails so one heavy job can't take the box down.",
        ],
        parts=[
            ("LLM serving", "Open-weight models behind one consistent API for every product."),
            ("Image & speech", "Generation, transcription, and voice — all on-prem."),
            ("Hybrid brain", "A router that picks local vs cloud per task, so cost follows value."),
            ("Guardrails", "Memory and load protection earned the hard way, in production."),
        ],
        outcome=[
            "Every AI feature we ship — Voxelburg's residents, the ops fleet, the assistants — runs on this stack. Fixed costs, no rate-limit surprises, and data that stays home by default.",
        ],
        link=None,
    ),
    dict(
        num="05", slug="client-radar",
        title="Client Radar — lead generation on autopilot",
        h1='Client <span class="g">Radar.</span>',
        status="in production", tags=["automation", "data pipeline", "internal tool"],
        summary="An automated sweep that finds local businesses with no web presence, enriches each lead, and drafts outreach — with a human approving every send.",
        problem=[
            "Finding local businesses that need a website is hours of manual map-scrolling and note-taking — the kind of work that quietly never gets done.",
            "And when it does get done, it's inconsistent: different notes, missed contact details, outreach written from scratch every time.",
        ],
        built=[
            "An automated sweep of open map data that finds businesses with no web presence, enriches each lead with contact details and context, and drafts tailored outreach for each one.",
            "The system deliberately keeps a human in the loop: nothing sends without review. The machine does the research and the first draft; a person makes the call.",
        ],
        parts=[
            ("Sweep", "Open map data scanned for businesses with no web presence."),
            ("Enrich", "Contact details and context gathered per lead, automatically."),
            ("Draft", "Tailored outreach written for each business — not a mail-merge blast."),
            ("Review", "A human approves every message before anything sends."),
        ],
        outcome=[
            "Prospecting went from an afternoon of manual research to a reviewed queue that's waiting each morning. It's the same pattern we build for clients: boring, valuable work done by a system instead of a person.",
        ],
        link=None,
    ),
    dict(
        num="06", slug="discord-assistant",
        title="The ops assistant — an AI teammate in Discord",
        h1='An AI teammate <span class="g">in Discord.</span>',
        status="in production", tags=["AI assistant", "chat ops", "playbooks"],
        summary="An AI assistant that lives where the team already is — reading playbooks, running real checks, and answering with actions instead of links.",
        problem=[
            "Every tool grows a dashboard, and nobody opens dashboards. Our team lives in Discord — so every status check or routine task meant a context switch away from where the conversation was happening.",
            "Meanwhile the knowledge of <em>how</em> to do those tasks lived in people's heads, which doesn't scale and doesn't survive a vacation.",
        ],
        built=[
            "An AI assistant that runs as a Discord bot, backed by our self-hosted model stack. It can hold a conversation, but the point is that it acts: it calls real tools — status checks, queries, jobs — instead of just describing them.",
            "Its skills live in a library of written playbooks the bot can list and follow. Teaching it a new job means writing a short document, not shipping new code.",
        ],
        parts=[
            ("Skills", "A playbook library the assistant reads and follows — knowledge as files, not folklore."),
            ("Tools", "Real actions wired in: checks, queries, and jobs, not just chat."),
            ("Brain", "Hybrid local/cloud models — routine work stays on our hardware."),
            ("Home field", "It lives in Discord because that's where the team already is."),
        ],
        outcome=[
            "Answers and operations happen in the channel where the question was asked. And because skills are documents, tribal knowledge steadily turns into things the assistant can do for anyone on the team.",
        ],
        link=None,
    ),
    dict(
        num="07", slug="mission-control",
        title="Mission control — the whole stack on one screen",
        h1='The whole stack, <span class="g">one screen.</span>',
        status="in production", tags=["dashboard", "observability", "internal tool"],
        summary="A self-hosted hub that answers 'is everything up, and what changed?' in one view — status, operational feeds, and common actions for every service we run.",
        problem=[
            "A dozen hosts, dozens of services, tunnels, and game worlds — each with its own logs and its own status page. The question “is everything healthy right now?” had no single answer; it had fifteen browser tabs.",
            "And when something did break, the first ten minutes went to figuring out where to even look.",
        ],
        built=[
            "A self-hosted operations hub: live status for every service in one view, the operational data feeds that matter, and the routine actions within reach instead of buried in SSH sessions.",
            "It became the natural front door for everything else we bolted on — the agent fleet reports into the same picture, so the dashboard shows not just what's up, but what the fleet found.",
        ],
        parts=[
            ("Status", "Every service, one view — real responses, not just green dots."),
            ("Feeds", "The operational data that matters, aggregated in one place."),
            ("Actions", "Routine operations one click away, not one SSH session away."),
            ("Dogfood", "Runs self-hosted on the same stack it watches."),
        ],
        outcome=[
            "“Is everything up?” takes one glance. It's also the pattern we now build for clients who run anything — a business dashboard is the same idea wearing different data.",
        ],
        link=None,
    ),
    dict(
        num="08", slug="the-fleet",
        title="The fleet — infrastructure that watches itself",
        h1='Infrastructure that <span class="g">watches itself.</span>',
        status="in production", tags=["AI agents", "monitoring", "chat ops"],
        summary="A fleet of self-hosted agents that patrol the stack on timers, investigate anomalies, and report to Discord — often with the diagnosis attached.",
        problem=[
            "A growing stack of hosts, tunnels, and services means outages get noticed by users before operators. Babysitting dashboards doesn't scale, and 3 a.m. incidents don't wait for business hours.",
            "Worse, simple uptime checks lie: a wedged machine can still answer pings while every service on it is silent. We learned that one in production.",
        ],
        built=[
            "A fleet of self-hosted agents that patrol the infrastructure on timers: watchdogs that check real service responses (not just pings), a sentinel that investigates anomalies and writes up what it found, and scheduled sweeps for the routine chores.",
            "A hybrid local/cloud AI brain does the reasoning, and everything reports into Discord — the same place the ops assistant lives — where the team can talk to the fleet and issue commands.",
        ],
        parts=[
            ("Watchdogs", "Real HTTP-level checks against every service — because pings lie."),
            ("Sentinel", "An agent that investigates anomalies and arrives with a write-up."),
            ("Sweeps", "Scheduled agents for the routine chores nobody should do by hand."),
            ("Chat ops", "Findings, alerts, and commands all flow through Discord."),
        ],
        outcome=[
            "The infrastructure notices its own problems and often arrives with a diagnosis before a human has looked. Operations happen in chat, with a paper trail for free.",
        ],
        link=None,
    ),
    dict(
        num="09", slug="network-edge",
        title="The edge — public products, zero open doors",
        h1='Public products, <span class="g">zero open doors.</span>',
        status="in production", tags=["networking", "security", "tunnels"],
        summary="Every public service we run reaches the internet through secure outbound tunnels — no inbound ports, origins that refuse direct connections, and private tools behind an access gate.",
        problem=[
            "Self-hosting traditionally means punching holes: port forwards, an exposed home IP, and a consumer router with hard limits on what it will even forward. Every new service was another opening to defend — and another thing that broke when hardware moved.",
            "Serving real products to the public from your own hardware means the edge has to be boring, hardened, and portable. A hobbyist network wasn't going to carry a business.",
        ],
        built=[
            "We rebuilt the edge around secure outbound tunnels: services dial out to the edge network, and visitors are routed back through it — so nothing on our network listens for inbound connections at all.",
            "Origin servers were locked down to refuse anything that doesn't arrive through the tunnel, even direct hits on the raw IP with a forged hostname. Internal tools sit behind an authenticated access gate, and because a tunnel connector is just software, it moves to healthy hardware when a host misbehaves — services have survived machine failures by relocating in minutes.",
        ],
        parts=[
            ("Tunnels", "Outbound-only connections carry all public traffic — no inbound ports."),
            ("Locked origins", "Direct hits on the raw IP get refused, forged hostnames included."),
            ("Access gate", "Private tools require authentication at the edge, before our network."),
            ("Portable", "Connectors relocate to healthy hardware when a host fails."),
        ],
        outcome=[
            "A stranger scanning our address finds almost nothing to talk to, while a dozen public products keep serving. The edge stopped being the scary part of self-hosting — and it's the same pattern we deploy for clients who want products on hardware they own.",
        ],
        link=None,
    ),
    dict(
        num="10", slug="voxelburg",
        title="Voxelburg — a living AI town",
        h1='A living AI <span class="g">town.</span>',
        status="live", tags=["AI agents", "self-hosted LLMs", "simulation"],
        summary="A persistent virtual town where AI residents live out their days — chatting, forming opinions, and remembering you between visits.",
        problem=[
            "“We use AI” is easy to say and hard to show. Screenshots of chatbots all look the same, and a demo that resets every session proves nothing about running agents for real.",
            "We wanted a piece of proof you can walk around in — AI characters with memories, relationships, and plans, running continuously on our own hardware rather than rented API calls.",
        ],
        built=[
            "Voxelburg: a persistent virtual town where AI residents live out their days — chatting with each other, forming opinions, and remembering visitors between sessions.",
            "The agent simulation, the language models, and the world state all run on VoxelBox's self-hosted AI stack. It isn't a scripted demo; it's the same agentic machinery we use for business automation, wearing a friendlier face.",
        ],
        parts=[
            ("Residents", "Agents with memories, relationships, and daily plans of their own."),
            ("World", "A persistent simulation that keeps running whether or not anyone's watching."),
            ("Models", "Self-hosted LLMs doing the thinking — no per-conversation API bill."),
            ("Front door", "Walkable in the browser, by anyone, any time."),
        ],
        outcome=[
            "A public, always-on demonstration of agentic AI infrastructure — the same building blocks we use for client work, running where anyone can poke at them.",
        ],
        link=("https://demos.voxelbox.org/", "Browse Public Demos"),
    ),
    dict(
        num="11", slug="studio-site",
        title="voxelbox.org — the studio site as a system",
        h1='The studio site <span class="g">as a system.</span>',
        status="live", tags=["web", "interactive", "static-fast"],
        summary="An explorable studio world: floating architectural districts, a continuous camera journey, original games, and a live portfolio of what we build.",
        problem=[
            "A studio that sells custom systems can't credibly run on a page-builder template. The site itself has to make the argument: fast, owned end-to-end, and cheap to keep fresh.",
            "The usual trap is the opposite trade — either a beautiful site that's a chore to update, or an easy one that looks like everyone else's.",
        ],
        built=[
            "A custom three-dimensional studio world, built from procedural architecture and connected districts. Native scrolling moves the camera through design, intelligent systems, original games, and the next project, with every destination also available as a regular link.",
            "Real project previews are displayed inside the world, alongside a live portfolio list driven by our demo feed. New work appears automatically, while useful project links remain available if the feed cannot load. The site is served and cached on our own stack.",
        ],
        parts=[
            ("Static core", "Hand-written HTML, CSS, and JS — nothing between you and the page."),
            ("A living world", "An original architectural scene with a scroll-driven camera, a deconstruction control, motion settings, and accessible content when 3D is unavailable."),
            ("Live wall", "Feed-driven portfolio — new work appears with zero HTML edits."),
            ("Self-hosted", "Served, cached, and monitored on the same stack we sell."),
        ],
        outcome=[
            "You're reading it. The site loads fast, updates itself when work ships, and doubles as the honest answer to “what would you build for us?”",
        ],
        link=("/home", "Visit the homepage"),
    ),
    dict(
        num="12", slug="launch-os",
        title="Launch OS — from first lead to launch day",
        h1='From first lead to <span class="g">launch day.</span>',
        status="in production", tags=["web platform", "pipeline", "internal tool"],
        summary="A lead-to-launch platform that carries every prospect through one pipeline — from automated lead sweep to a launch checklist that won't let a project ship half-finished.",
        problem=[
            "Winning a client is only step one. Leads, proposals, build status, and launch checklists were scattered across chats, notes, and memory — and the gap between “they said yes” and “the site is live” is exactly where projects stall.",
            "Client Radar solved the top of the funnel, but a spreadsheet was still playing project manager for everything after.",
        ],
        built=[
            "Launch OS: a lead-to-launch platform that carries every prospect through one pipeline — from the first automated lead sweep, through proposal and build, to a launch checklist that gates go-live.",
            "It grew out of Client Radar and absorbed it as the front of the funnel, so a business found by the sweep and a project shipping next week live in the same system, at different stages.",
        ],
        parts=[
            ("Pipeline", "Lead → proposal → build → launch, as explicit stages with owners."),
            ("Radar intake", "Client Radar feeds the funnel automatically."),
            ("Checklists", "Launch gates so nothing ships half-finished."),
            ("One screen", "The status of every project, without asking anyone."),
        ],
        outcome=[
            "One screen answers “where is every project right now.” Nothing lives in someone's head, and nothing falls through the crack between sales and delivery.",
        ],
        link=None,
    ),
    dict(
        num="13", slug="equestrian-events",
        title="Equestrian event entry & live scoring platform",
        h1='Horse shows, minus the <span class="g">clipboard.</span>',
        status="private pilot", tags=["web platform", "automation", "live scoring"],
        summary="Online entries, automatic conflict-aware ride times, live scoring, and an AI concierge — a horse show run from one screen.",
        problem=[
            "Horse shows still run on paper entries, hand-built ride times, and a stressed organizer with a clipboard. Riders don't know their times until the last minute, and every schedule change ripples through the whole day by phone call.",
            "The scheduling itself is genuinely hard: one rider on three horses, shared equipment, class ordering — a hand-built schedule breaks the moment anything changes.",
        ],
        built=[
            "A full entry platform: online entries with waitlists, automatic ride-time generation that respects horse and rider conflicts, and live scoring published as classes run.",
            "Notifications keep riders updated without anyone touching a phone tree, and an AI concierge answers entry questions around the clock — the questions that used to interrupt an organizer's day one text at a time.",
        ],
        parts=[
            ("Entries", "Online entry with waitlists — no paper, no transcription."),
            ("Scheduler", "Automatic ride times that respect horse and rider conflicts."),
            ("Live scoring", "Results published as classes run, not hours later."),
            ("Concierge", "An AI that answers entry questions 24/7."),
        ],
        outcome=[
            "An organizer can run entries, scheduling, and day-of scoring from one screen. Currently in a private pilot with a launch partner ahead of public release — it publishes here the day it ships.",
        ],
        link=None,
    ),
]


# Compose each study around the way its system works.
LAYOUTS = {
    # slug: (hero, article, evidence)
    "community-game-servers": ("console", "board", "cluster"),
    "custom-prints": ("plate", "spread", "steps"),
    "demo-pipeline": ("masthead", "rail", "pipeline"),
    "self-hosted-ai": ("console", "feature", "rack"),
    "client-radar": ("scan", "comparison", "pipeline"),
    "discord-assistant": ("portal", "spread", "threads"),
    "mission-control": ("scan", "dashboard", "cluster"),
    "the-fleet": ("portal", "rail", "ring"),
    "network-edge": ("plate", "comparison", "rack"),
    "voxelburg": ("masthead", "spread", "neighborhood"),
    "studio-site": ("console", "feature", "neighborhood"),
    "launch-os": ("plate", "board", "steps"),
    "equestrian-events": ("masthead", "comparison", "lanes"),
}


def head(title, description, route):
    title = html.escape(title)
    description = html.escape(html.unescape(description))
    canonical = f"{SITE}/{route}"
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <meta name="theme-color" content="#ebe9dd">
  <link rel="canonical" href="{canonical}">
  <link rel="icon" href="/favicon.ico?v=stacked" sizes="any">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{description}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="{canonical}">
  <meta property="og:image" content="{SITE}/social-preview.png?v=stacked">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="preload" href="/assets/space-medium.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/engine-20261030.css?v=woff2">
  <script type="module" src="/assets/engine-20261030.js"></script>
  <script src="/assets/studio-data-20261030.js" defer></script>
  <link rel="stylesheet" href="/assets/glass-20261128.css?v=woff2">
  <link rel="stylesheet" href="/assets/glass-case-studies-20261128.css?v=layouts20261128">
  <link rel="stylesheet" href="/assets/voxelbox-site-motion.css?v=world1">
  <link rel="stylesheet" href="/assets/css/voxelbox-detail-motion.css?v=1">
  <script type="module" src="/assets/voxelbox-site-motion.js?v=world1"></script>
  <link rel="stylesheet" href="/assets/voxel-terrain-site-20261128.css?v=smooth1">
  <link rel="stylesheet" href="/assets/voxel-world-pages-20261129.css?v=panorama1">
  <link rel="stylesheet" href="/assets/voxel-landmarks-20261129.css">
  <link rel="stylesheet" href="/assets/voxel-terrain-building-links-20261129.css?v=story1">
  <link rel="stylesheet" href="/assets/voxel-terrain-ultrawide-20261129.css?v=baked1">
  <link rel="stylesheet" href="/assets/voxel-terrain-tracks-20261129.css">
  <link rel="stylesheet" href="/assets/voxel-terrain-chapters-20261129.css?v=baked1">
  <link rel="stylesheet" href="/assets/voxel-terrain-grounded-20261129.css?v=hills1">
  <script type="module" blocking="render" src="/assets/voxel-journey-20261129.js?v=flow1"></script>
<link rel="stylesheet" href="/assets/voxel-world-fixes-20261204.css?v=polish1">
<link rel="stylesheet" href="/assets/studio-shell.css?v=2">
<link rel="stylesheet" href="/assets/studio-theme-bridge.css?v=1"></head>
"""


def open_page(title, description, route, page_type, header, layout=None):
    attrs = f' data-cs-layout="{layout}"' if layout else ""
    return (
        head(title, description, route)
        + f'<body class="retained" data-flagship="{page_type}" data-route="{route}"{attrs}>'
        + '<div class="route-landscape" aria-hidden="true">'
        + '<img src="/assets/voxel-terrain-20261128.webp" width="740" height="440" alt="" decoding="async">'
        + '<canvas data-voxel-journey="systems"></canvas></div>'
        + '<a class="skip-link" href="#main">Skip to content</a>'
        + header.strip()
        + '\n<main id="main" tabindex="-1">'
    )


def render_detail(s, prev_s, next_s, header, footer):
    title = f"{html.unescape(s['title'].split(' — ')[0])} — Case Study | VoxelBox"
    route = f"case-studies/{s['slug']}"
    hero, layout, evidence = LAYOUTS.get(s["slug"], ("masthead", "rail", "cluster"))
    tags = f'<span class="cs-tag cs-tag--live">{s["status"]}</span>' + "".join(
        f'<span class="cs-tag">{t}</span>' for t in s["tags"])
    problem = "\n".join(f"          <p>{p}</p>" for p in s["problem"])
    built = "\n".join(f"          <p>{p}</p>" for p in s["built"])
    outcome = "\n".join(f"          <p>{p}</p>" for p in s["outcome"])
    facts = "\n".join(
        f'          <div class="fact"><span class="k">{k}</span><p>{p}</p></div>'
        for k, p in s["parts"])
    live_btn = (f'\n        <a class="btn btn--ghost" href="{s["link"][0]}">{s["link"][1]}</a>'
                if s["link"] else "")
    pn = []
    if prev_s:
        pn.append(f'<a href="/case-studies/{prev_s["slug"]}">← CS·{prev_s["num"]} — {html.escape(html.unescape(prev_s["title"].split(" — ")[0]))}</a>')
    pn.append('<a href="/case-studies">All case studies</a>')
    if next_s:
        pn.append(f'<a href="/case-studies/{next_s["slug"]}">CS·{next_s["num"]} — {html.escape(html.unescape(next_s["title"].split(" — ")[0]))} →</a>')
    pn_html = "\n          ".join(pn)

    return f"""{open_page(title, s["summary"], route, "case-study", header, layout)}
  <section class="page-hero" data-cs-hero="{hero}">
    <div class="wrap cs-hero-content">
      <div class="cs-heading">
        <span class="eyebrow">case study · CS·{s["num"]}</span>
        <h1>{s["h1"]}</h1>
      </div>
      <div class="cs-hero-details">
        <p class="lead">{s["summary"]}</p>
        <div class="cs-tags cs-hero-tags">{tags}</div>
        <div class="btn-row">
          <a class="btn btn--primary" href="/contact">Build something like this <span class="ar">→</span></a>{live_btn}
        </div>
      </div>
    </div>
  </section>

  <div class="cs-article">
    <nav class="cs-milestones" aria-label="Case study milestones">
      <a href="#problem">The problem</a>
      <a href="#build">The build</a>
      <a href="#outcome">The outcome</a>
    </nav>
    <div class="cs-chapters">
      <section class="sec" id="problem">
        <div class="wrap">
          <div class="sec-head" data-reveal>
            <span class="eyebrow">the problem</span>
            <h2>What we were handed.</h2>
          </div>
          <div class="cs-prose" data-reveal>
{problem}
          </div>
        </div>
      </section>

      <section class="sec" id="build">
        <div class="wrap">
          <div class="sec-head" data-reveal>
            <span class="eyebrow">what we built</span>
            <h2>The system.</h2>
          </div>
          <div class="cs-prose" data-reveal>
{built}
          </div>
          <div class="facts" data-cs-evidence="{evidence}" data-reveal>
{facts}
          </div>
        </div>
      </section>

      <section class="sec" id="outcome">
        <div class="wrap">
          <div class="sec-head" data-reveal>
            <span class="eyebrow">the outcome</span>
            <h2>What changed.</h2>
          </div>
          <div class="cs-prose" data-reveal>
{outcome}
          </div>
          <div class="cs-pn" data-reveal>
            {pn_html}
          </div>
        </div>
      </section>
    </div>

  </div>

    <section class="final" aria-label="Get started">
      <div class="final-bg" data-final-bg aria-hidden="true"></div>
      <div class="wrap final-in" data-reveal>
        <span class="eyebrow">your project</span>
        <h2>The next study could be yours.</h2>
        <p class="lead">Bring us the problem — the messy, manual, “there has to be a better way” kind. We'll design the system, build it, and run it.</p>
        <div class="btn-row">
          <a class="btn btn--primary" href="/contact">Start a Project <span class="ar">→</span></a>
          <a class="btn btn--ghost" href="/case-studies">All case studies</a>
        </div>
      </div>
    </section>
</main>{footer}</body></html>
"""


def render_hub(header, footer):
    cards = []
    for s in reversed(STUDIES):  # newest first
        tags = f'<span class="cs-tag cs-tag--live">{s["status"]}</span>' + "".join(
            f'<span class="cs-tag">{t}</span>' for t in s["tags"])
        cards.append(f"""          <a class="cs" href="/case-studies/{s["slug"]}" data-reveal>
            <span class="cs-num">CS·{s["num"]}</span>
            <h3>{html.escape(html.unescape(s["title"]))}</h3>
            <p>{s["summary"]}</p>
            <div class="cs-tags">{tags}</div>
            <span class="cs-read">Read the study <span class="ar" aria-hidden="true">→</span></span>
          </a>""")
    cards_html = "\n\n".join(cards)
    title = "Case Studies — VoxelBox | Real systems, real outcomes"
    desc = ("Deep dives into systems VoxelBox has designed, built, and run — event platforms, "
            "AI worlds, and automation pipelines. The problem, the build, and what changed.")
    header = header.replace('<a href="/work">Work</a>', '<a href="/work" aria-current="page">Work</a>', 1)
    return f"""{open_page(title, desc, "case-studies", "case-index", header)}
  <section class="page-hero">
    <div class="wrap">
      <span class="eyebrow">proof of work</span>
      <h1>Case <span class="g">studies.</span></h1>
      <p class="lead">Not screenshots — systems. Each study walks through the problem we were handed, what we designed and built, and what actually changed once it was running. Everything here runs on infrastructure we own and operate.</p>
      <div class="btn-row">
        <a class="btn btn--primary" href="/contact">Start a Project <span class="ar">→</span></a>
        <a class="btn btn--ghost" href="https://demos.voxelbox.org">Browse live demos</a>
      </div>
    </div>
  </section>

    <section class="sec" id="studies">
      <div class="wrap">
        <div class="sec-head" data-reveal>
          <span class="eyebrow">the work</span>
          <h2>Problem → system → outcome.</h2>
          <p class="lead">A running list of builds we can talk about in detail — click any study for the full story. More are in flight; private pilots get published here once they ship.</p>
        </div>

        <div class="cs-list">

{cards_html}

        </div>
      </div>
    </section>

    <section class="final" aria-label="Get started">
      <div class="final-bg" data-final-bg aria-hidden="true"></div>
      <div class="wrap final-in" data-reveal>
        <span class="eyebrow">your project</span>
        <h2>The next study could be yours.</h2>
        <p class="lead">Bring us the problem — the messy, manual, “there has to be a better way” kind. We'll design the system, build it, and run it.</p>
        <div class="btn-row">
          <a class="btn btn--primary" href="/contact">Start a Project <span class="ar">→</span></a>
          <a class="btn btn--ghost" href="https://demos.voxelbox.org">See live demos</a>
        </div>
      </div>
    </section>
</main>{footer}</body></html>
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail when checked-in pages are stale.")
    args = parser.parse_args()
    header, footer = shared_shell()
    pages = {ROOT / "case-studies.html": render_hub(header, footer)}
    for index, study in enumerate(STUDIES):
        previous = STUDIES[index - 1] if index else None
        following = STUDIES[index + 1] if index + 1 < len(STUDIES) else None
        path = ROOT / "case-studies" / f"{study['slug']}.html"
        pages[path] = render_detail(study, previous, following, header, footer)

    if args.check:
        stale = [
            str(path.relative_to(ROOT))
            for path, content in pages.items()
            if not path.is_file() or path.read_text(encoding="utf-8") != content
        ]
        if stale:
            parser.exit(1, "Regenerate these case study pages:\n" + "\n".join(stale) + "\n")
        print(f"Verified {len(pages)} generated case study pages.")
        return

    for path, content in pages.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8", newline="\n")
    print(f"Generated {len(pages)} case study pages.")


if __name__ == "__main__":
    main()
