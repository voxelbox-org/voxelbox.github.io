# VoxelBox route and interaction checklist

The apex and /home share index.html. The studio pages use studio-main.css and studio-main.js. Shared navigation lives in studio-shell.css and the static header, dialog and footer on each page. Edit the navigation in index.html and run `python scripts/studio_shell.py` to propagate it. The case study generator uses the same helper. The detailed reference pages keep their individual layouts.

| Route | Layout | Check |
| --- | --- | --- |
| / and /home | Scroll through three islands, followed by selected work, AI tools, gameplay, community servers, Quantum Lab, and inquiry | Scroll, swipe, press arrow keys or follow a waypoint. The island and caption open the same destination. Check the sky, motion, chapter links and gameplay. Stale server data must never display old player counts. |
| /studio-island | Orange-roofed house, Design Loft and Workshop | Step inside, open the project markers, then follow the island map. |
| /automation-lab | Lab, Control Room and Observatory | Check the AI tools and experiment links. Load /automation-lab#observatory directly. |
| /arcade | Castle, Lantern Courtyard and Arcade Hall | Try the gameplay clip, close it and check that playback stops. Open each game cabinet. |
| /work | Project grid with category filters | The filters show six projects, two websites, one AI tool, and three games. |
| /services | Service overview and process | All three jump links reach their sections. |
| /about | Studio story and team link | Check the team, community and Lanternmarch destinations. |
| /games | Featured game and six more browser games | Start the clip on demand. Original Camp is part of Lanternmarch. |
| /contact | Project options and inquiry form | Only enable submission when the form handler is ready. Check the email alternative without scripts. |
| /business-launch | Launch scope and quote request | Both inquiry buttons preselect Business Launch. |
| /case-studies | Spotlight dossier and a separate case directory | An index of refractive folios fans open |
| /case-studies/client-radar | Scan frame and paired research funnel | Scan ripples track the research milestones |
| /case-studies/community-game-servers | Console and hosting control board | Network rings gather around each hosting milestone |
| /case-studies/custom-prints | Chamfered plate and stepped fabrication tray | A glass extrusion traces the fabrication stages |
| /case-studies/demo-pipeline | Masthead with a release rail | A refracted beam moves along the release sequence |
| /case-studies/discord-assistant | Offset portal with staggered conversation threads | Conversation ripples alternate across the milestones |
| /case-studies/equestrian-events | Two-column spread with entry lanes | Course lights bend toward the next event milestone |
| /case-studies/launch-os | Glass plate and launch gates with rising steps | Risers of light follow the launch milestones |
| /case-studies/mission-control | Terminal scan and nested dashboard mosaic | Control panes align into a glass console |
| /case-studies/network-edge | Diagonal lead plate and ingress and security racks | An edge signal sweeps across the article |
| /case-studies/self-hosted-ai | Console and full-width compute racks | Interleaved lens shutters mark the compute stages |
| /case-studies/studio-site | Console and a window wall | Nested windows turn across the design milestones |
| /case-studies/the-fleet | Portal with sticky operator rail and concentric units | Operator rings rotate in layered formation |
| /case-studies/voxelburg | Skyline masthead and stepped neighborhood spread | Refractions stack over the town simulation |
| /work/nadir | Dive station with the project screenshot beside the title | Deep-water caustics lead into the dive screenshot |
| /work/fable | Portfolio feature with a framed project shot and separated captions | A fan of colors opens across the real gallery |
| /work/commonground | City-builder feature with its image in a wide stage | City blocks align in a glass plane before the game capture |
| /work/cretaceous | Photo-led park feature with an overlapping title panel | Layered fossil glints reveal the park screenshot |
| /servers | Directory with a dedicated host introduction and asymmetric world panels | An orbital selector opens the directory one world at a time |
| /servers/paladise | Itinerary with a separate address island | An island tide foregrounds the Paladise join card |
| /servers/embervale | Side-by-side world introduction and join instructions | An ember ribbon curls past the join instructions |
| /servers/ficsit-sector-7 | Factory-style instruction and connection lanes | Conveyor panes move toward the factory join card |
| /servers/deadfall | Stacked survival instructions under an inset masthead | A distortion wave crosses the Deadfall address |
| /servers/bloodmoor | Centered world profile with a detached access card | A crimson eclipse rolls past the join heading |
| /servers/chernarus-expeditions | Field guide with an offset title and join notes | A treeline of refractions sweeps toward the join steps |
| /servers/valheim | Split entrance into title and instructions | A pale ice ribbon climbs across the Valheim join card |
| /servers/windrose | Windrose join console around its connection address | A storm spiral points toward the Windrose address |
| /palworld-server | Two-island dashboard with a featured live stats tile | A coastal ripple opens the live Paladise panels |
| /ai-tools | Workspace directory with wide lead and closing tool cards | Stacked panes reveal the private tool cards |
| /3d-prints | Offset catalog masthead and print specimen rows | Glass slices align above the print options |
| /announcements | Newsroom masthead directly beside the live dispatch feed | A broadcast ripple opens the announcements index |
| /applications | Guidance column beside the application form | An iris frames the application form |
| /community | Centered community masthead and staggered link mosaic | Community signals intersect above the directory |
| /costs | Side-by-side cost facts and striped finance ledgers | A narrow refracted line shifts across the ledger |
| /getting-started | Inset masthead and full-width alternating step tiles | A ribbon follows the first steps into VoxelBox |
| /ip | License sections with headings and evidence in separate columns | A clean pane seals around the licensing title |
| /partners | Centered intro above paired partner panels and separate notices | Paired lenses overlap before each partner block |
| /portfolio | Live project shelf with two enlarged first cards | A staggered glass shutter opens the live catalog |
| /privacy | Narrow document reader with uninterrupted clause separators | Frosted planes close around the privacy summary |
| /rules | Rules index beside a general board and separate server panels | Intersecting light bands define the rule summaries |
| /showcase | Uneven showcase shelf with a wider opening pair | A moving lens highlights the showcase entries |
| /status | Service console with status directory beside the title | A low-key monitor pulse passes through the status headings |
| /studio-beta | Signup counter with product introduction beside the form | An opening portal frames the beta signup |
| /support | Help-desk introduction leading into a split FAQ | A soft beacon leads into the support options |
| /team | Offset masthead and uneven portrait spread | Portrait panes align with the team sections |
| /terms | Two-column agreement with a full-width opening clause | Clear planes settle behind the agreement text |
| /update-pings | Notification panel that bridges the masthead and setup options | An outward signal moves along the notification options |
| /agency/ | Consulting deck with wide features and a project grid | Routing ribbons converge into the consulting page |
| /agency/case-study | Case reading frame around a recoverable project entry | A reading frame resolves around each case |
| /agency/case-study?id=support-agent | Staggered dialogue and outcome cards | A message ripple precedes the case |
| /agency/case-study?id=llm-portal | Two full-width portal chapters opening into a paired close | A model portal opens its iris |
| /agency/case-study?id=lead-intake | Three side-by-side intake stages above the tools | Data moves across a coastal-style wave |
| /agency/case-study?id=ops-dashboard | Wide evidence and narrow tool lanes | Glass panes align like an operations dashboard |
| /agency/case-study?id=discord-automation | Tall solution panel beside the problem and results | A routing ribbon joins the automation headings |
| /agency/case-study?id=kb-rag | Alternating single-column source cards | A prism breaks the case into source layers |
| /quantum-lab | Bell-pair observation notebook with wide evidence tables | Paired wavefronts precede the Bell-pair measurements |
| /quantum-lab-chsh | Plum notebook insert with the Bell test setup and full-width results | The lens rotates through Bell measurement angles |
| /quantum-lab-depth | Green graph-paper insert with the circuit-depth plot beside the reading column | Refracted circuit layers separate before the depth plot |
| /404 | Self-contained recovery card with centered actions | A fragmented light ribbon finds the recovery links |

The origin retains redirect and status handling for retired servers, /fivem-server, /rp/, /index, /start-a-project, and gated routes. The /404 design remains available through its existing route.

## Verification

Start the loopback server as described in [the preview guide](../tools/preview.md). From the repository root in a second terminal, run these checks.

```sh
npm ci --prefix tools/keyboard-checks --ignore-scripts
tools/keyboard-checks/node_modules/.bin/playwright install chromium
node tools/keyboard-checks/studio.mjs
python scripts/studio_shell.py --check
python scripts/generate-case-studies.py --check
```

The browser check uses localhost and stubs the server feed. It exercises fresh and expired data, keyboard controls, reduced motion, the menu, filters, local form handling, and the static fallback. Set WEBKIT=1 with the corresponding Playwright browser installed for WebKit coverage.

The browser check scrolls through all three tours and opens all 13 detail dialogs. The waymarks in each page determine the scroll distance. Keep their order aligned with the copy, illustrations and navigation in that page. The optional canvas in `assets/island-sky.js` adds ambient movement. Links, scrolling and room controls work independently of canvas. Each island includes a static room list for visitors without JavaScript.

Pause motion from the route bar or site menu. This preference is shared across pages. System reduced motion disables animation. The sky setting lasts for the tab session. The rooms and project covers are illustrations. The gameplay video and product screenshots show the actual projects.
