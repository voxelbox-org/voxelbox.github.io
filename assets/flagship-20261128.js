/* One run per visit. The canvas stops drawing once its scene settles. */
const scenes = {
  "work": ["windows", "hinge", "#ff845f", "Project windows hinge open in depth"],
  "services": ["circuit", "trace", "#c4afff", "A circuit traces from pad to pad"],
  "about": ["forge", "temper", "#ff9c69", "Hot voxels cool into a solid studio mark"],
  "games": ["portal", "warp", "#b6a2ff", "A pixel portal folds open toward the arcade"],
  "contact": ["packet", "send", "#ffa082", "An outgoing signal converges into a message"],
  "business-launch": ["rocket", "launch", "#ffb361", "A launch tower assembles from the ground up"],
  "case-studies": ["archive", "fan", "#cdbdff", "The case file stack fans out"],
  "case-studies/client-radar": ["radar", "sweep", "#a7edbd", "A radar sweep picks out leads"],
  "case-studies/community-game-servers": ["fleet", "sync", "#a5caff", "World nodes converge into a hosted cluster"],
  "case-studies/custom-prints": ["layers", "print", "#ffc187", "Print layers drop in one pass at a time"],
  "case-studies/demo-pipeline": ["pipeline", "relay", "#c2b2ff", "A prototype moves through the release pipeline"],
  "case-studies/discord-assistant": ["chat", "reply", "#b4b3ff", "Pixel messages arrive in alternating bursts"],
  "case-studies/equestrian-events": ["course", "race", "#ffd095", "Course markers light along the track"],
  "case-studies/launch-os": ["ladder", "launch", "#ff9e79", "Lead-to-launch steps build upward"],
  "case-studies/mission-control": ["mission", "align", "#82e3f1", "Dashboard modules align on a control grid"],
  "case-studies/network-edge": ["circuit", "relay", "#90eac8", "Packets travel from the perimeter to the edge"],
  "case-studies/self-hosted-ai": ["server", "compute", "#b7b9ff", "Compute racks initialize bottom to top"],
  "case-studies/studio-site": ["windows", "compose", "#ffab93", "A site layout assembles into stacked windows"],
  "case-studies/the-fleet": ["fleet", "orbit", "#aec9ff", "Operators swing in from their orbits"],
  "case-studies/voxelburg": ["city", "grow", "#b6df9c", "A voxel town rises block by block"],
  "work/nadir": ["sonar", "descend", "#83dbe9", "A sonar probe descends through depth rings"],
  "work/fable": ["mosaic", "shuffle", "#f5a6f6", "Twenty-five tiles trade places and lock"],
  "work/commonground": ["city", "zone", "#bce8a1", "City blocks rise by district"],
  "work/cretaceous": ["fossil", "excavate", "#e5d598", "A fossil emerges one stratum at a time"],
  "servers": ["fleet", "scan", "#9ce5fa", "A world selector scans its server nodes"],
  "servers/paladise": ["island", "tide", "#80e5cb", "An island rises out of the tide"],
  "servers/embervale": ["flame", "ignite", "#ffad73", "A voxel flame climbs out of the Shroud"],
  "servers/ficsit-sector-7": ["pipeline", "convey", "#f6c27a", "A conveyor slots parts into a factory line"],
  "servers/deadfall": ["barricade", "barricade", "#cfd59b", "A survival barricade drops into place"],
  "servers/bloodmoor": ["crest", "eclipse", "#ff99ad", "An eclipse reveals a crimson keep"],
  "servers/chernarus-expeditions": ["forest", "patrol", "#b9d198", "A diagonal sweep reveals the treeline"],
  "servers/valheim": ["mountain", "summit", "#b5d9f7", "Mountain ridges build toward the summit"],
  "servers/windrose": ["compass", "gust", "#95e1fa", "A storm compass swings around to find north"],
  "palworld-server": ["island", "landfall", "#a4ecc7", "Island terraces settle from the shoreline in"],
  "ai-tools": ["server", "compile", "#b9a5ff", "An AI compute core compiles into a stack"],
  "3d-prints": ["layers", "slice", "#ffd393", "An offset extrusion resolves slice by slice"],
  "announcements": ["beacon", "broadcast", "#ff9f85", "A studio beacon broadcasts outward"],
  "applications": ["ladder", "join", "#ecc2ff", "Open steps connect into a path to the team"],
  "community": ["orbit", "gather", "#a4e9c6", "Community nodes move toward a circled meeting point"],
  "costs": ["chart", "balance", "#ffca81", "A ledger balances column by column"],
  "getting-started": ["course", "guide", "#9ee5e4", "A path lights up from the first step"],
  "ip": ["crest", "stamp", "#efc78e", "A geometric imprint stamps into place"],
  "partners": ["orbit", "link", "#c4b8ff", "Partner nodes dock in pairs"],
  "portfolio": ["mosaic", "catalog", "#efaff1", "A portfolio mosaic sorts itself by row"],
  "privacy": ["vault", "seal", "#accdff", "The sides of a voxel vault close inward"],
  "rules": ["barricade", "grid", "#a9e1b3", "A set of boundary blocks snaps to a grid"],
  "showcase": ["windows", "spotlight", "#ffa684", "A spotlight crosses the showcase windows"],
  "status": ["wave", "pulse", "#a1e8bb", "A telemetry pulse runs across the display"],
  "studio-beta": ["portal", "boot", "#bcb0ff", "The beta workbench boots around its core"],
  "support": ["beacon", "rescue", "#ffbf94", "Signal rings move inward toward help"],
  "team": ["orbit", "rally", "#f5b9db", "Studio nodes converge in a staggered rally"],
  "terms": ["archive", "settle", "#d8c4ff", "Agreement layers settle into a single stack"],
  "update-pings": ["wave", "ping", "#aedcfb", "An update ping bounces down the signal line"],
  "agency": ["circuit", "route", "#aaebde", "Business automation routes converge on a hub"],
  "agency/case-study": ["mission", "unpack", "#cfb6ff", "A case file unfolds into an evidence grid"],
  "quantum-lab": ["entangle", "correlate", "#b9c1ff", "Paired voxels move in correlated patterns"],
  "quantum-lab-chsh": ["compass", "measure", "#c8aaff", "Measurement axes resolve around a paired state"],
  "quantum-lab-depth": ["layers", "dephase", "#a8e8ef", "Circuit layers spread with increasing depth"],
  "404": ["packet", "recover", "#ffac8f", "Missing fragments return to their signal"]
};

const patterns = {
  windows: ["01111110", "11111111", "11000011", "11011011", "11000011", "11111111", "01111110"],
  circuit: ["11000011", "01011010", "01111110", "00011000", "01111110", "01011010", "11000011"],
  forge: ["00011000", "00111100", "01111110", "11111111", "11111111", "01111110", "00111100", "00011000"],
  portal: ["00111100", "01100110", "11000011", "11000011", "11000011", "11000011", "01100110", "00111100"],
  packet: ["11111111", "11000011", "10100101", "10011001", "10000001", "11111111"],
  rocket: ["00011000", "00111100", "00111100", "00100100", "00111100", "01111110", "11111111", "01011010"],
  archive: ["01111110", "01000010", "01111010", "01000010", "01111010", "01000010", "01111110", "00111111"],
  radar: ["00111100", "01000010", "10011001", "10100101", "10100101", "10011001", "01000010", "00111100"],
  fleet: ["11011011", "11011011", "00000000", "11011011", "11011011", "00000000", "11011011", "11011011"],
  layers: ["11111111", "00000000", "01111110", "00000000", "00111100", "00000000", "00011000"],
  pipeline: ["11100111", "10111101", "11111111", "00100100", "11111111", "10111101", "11100111"],
  chat: ["11111100", "10000100", "10110100", "11111111", "01010001", "00010101", "00011111", "00000010"],
  course: ["01111110", "11000011", "10011001", "10100101", "10100101", "10000001", "11011111", "01011000"],
  ladder: ["00000011", "00000111", "00001110", "00011100", "00111000", "01110000", "11100000", "11000000"],
  mission: ["11101111", "10101001", "11101111", "00000000", "11111011", "10001011", "11111011"],
  server: ["11111111", "11010011", "11111111", "00000000", "11111111", "11010011", "11111111"],
  city: ["11000110", "11000110", "00011000", "11011011", "11000011", "00110100", "00110100", "11000011"],
  sonar: ["00011000", "00111100", "00011000", "01100110", "11011011", "10100101", "01011010", "00111100"],
  mosaic: ["101010101", "000000000", "101010101", "000000000", "101010101", "000000000", "101010101", "000000000", "101010101"],
  fossil: ["00001110", "00011011", "10111111", "11111000", "00111000", "00111100", "00011000", "00110110"],
  island: ["00011000", "00111100", "01111110", "11111111", "11111111", "01111110", "00011000"],
  flame: ["00011000", "00011100", "01001100", "01101110", "01111110", "11101111", "11100111", "01111110"],
  barricade: ["11101110", "11111111", "00101010", "11111111", "01110111", "11111111", "11000011"],
  crest: ["11111111", "10100101", "10111101", "10011001", "11000011", "01111110", "00111100", "00011000"],
  forest: ["01000100", "11100100", "01001110", "11100100", "01001110", "01000100", "11000111"],
  mountain: ["00011000", "00111100", "00111110", "01111110", "01111011", "11101111", "11011111", "11111111"],
  compass: ["00011000", "00111100", "00111100", "11111111", "11111111", "00111100", "00111100", "00011000"],
  beacon: ["01000010", "10000001", "10100101", "10111101", "10111101", "10011001", "00011000", "00111100"],
  orbit: ["00111100", "11000011", "10000001", "10011001", "10011001", "10000001", "11000011", "00111100"],
  chart: ["00000011", "00000011", "00011011", "00011011", "11011011", "11011011", "11011011", "11111111"],
  vault: ["00111100", "01000010", "01000010", "11111111", "11100111", "11100111", "11111111", "11111111"],
  wave: ["00011000", "00011000", "00100100", "00100100", "01100110", "11100111", "00000000", "01000010"],
  entangle: ["11000011", "11000011", "01100110", "00111100", "00111100", "01100110", "11000011", "11000011"]
};

const agencyProjects = {
  "support-agent": ["chat", "answer", "#9fd9fa", "Support messages lock into a response"],
  "llm-portal": ["portal", "provision", "#c5aaff", "An internal model portal lights from its corners"],
  "lead-intake": ["packet", "sort", "#ffb883", "Lead packets move into their lanes"],
  "ops-dashboard": ["mission", "triage", "#a9e8c0", "Operational panels appear by priority"],
  "discord-automation": ["circuit", "dispatch", "#b2b9ff", "Community commands dispatch through connected nodes"],
  "kb-rag": ["archive", "retrieve", "#dfa9ff", "Source fragments assemble into an open record"]
};
const route = document.body.dataset.route;
const project = new URLSearchParams(location.search).get("id");
const art = route === "agency/case-study" && Object.hasOwn(agencyProjects, project)
  ? agencyProjects[project]
  : scenes[route];
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const selectors = ".inner-hero, .page-hero, .banner, .ql-article, .hero";
const main = document.querySelector("main");
const hero = main?.querySelector(selectors) ?? main;
if (art && hero) mountScene(hero, art);

function mountScene(hero, [shape, effect, color, description]) {
  hero.classList.add("flagship-stage");
  hero.style.setProperty("--scene-tone", color);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.dataset.voxelScene = effect;
  canvas.dataset.sceneDescription = description;
  canvas.setAttribute("aria-hidden", "true");
  const afterIntro = hero.querySelector(":scope > h2, :scope > .grid, :scope > [data-cs-mount]");
  if (afterIntro) afterIntro.before(canvas);
  else hero.append(canvas);

  const grid = patterns[shape];
  const columns = grid[0].length;
  const rows = grid.length;
  const seed = [...document.body.dataset.route].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const cells = grid.flatMap((line, y) => [...line].flatMap((bit, x) => bit === "1" ? [{
    x: x - (columns - 1) / 2,
    y: y - (rows - 1) / 2,
    noise: ((x * 37 + y * 73 + seed * 31) % 97) / 97,
    z: ((x * 13 + y * 29 + seed) % 7) / 7
  }] : []));
  const movingCells = cells.map(cell => ({ ...cell, ...choreography(effect, cell) }));
  const colorNum = parseInt(color.slice(1), 16);
  const rgb = [colorNum >> 16, colorNum >> 8 & 255, colorNum & 255];
  const start = performance.now();
  let frame;
  let visible = true;

  function face(points, light, alpha) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = "rgba(" + rgb.map(n => Math.round(n * light)).join(",") + "," + alpha + ")";
    ctx.fill();
    ctx.strokeStyle = "rgba(" + rgb.join(",") + "," + Math.min(.85, alpha * .55) + ")";
    ctx.lineWidth = .7;
    ctx.stroke();
  }

  function draw(now) {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const unit = Math.min(width / (columns + 3.8), height / (rows + 2.4));
    const ox = width * .49, oy = height * .48;
    const total = motion.matches ? 1 : clamp((now - start) / 1500);

    ctx.strokeStyle = color + "31";
    ctx.lineWidth = 1;
    ctx.strokeRect(ox - unit * 3.95, oy - unit * 3.95, unit * 8.1, unit * 8.1);
    ctx.strokeRect(ox - unit * 4.22, oy - unit * 4.21, unit * 8.62, unit * 8.62);
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    ctx.moveTo(ox, 0);
    ctx.lineTo(ox, height);
    ctx.moveTo(0, oy);
    ctx.lineTo(width, oy);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const { x, y, z, noise, dx, dy, delay, swell } of movingCells) {
      const step = clamp((total - delay) / (1 - delay));
      const rest = (1 - step) ** 3;
      const px = ox + (x + .28 * y + dx * rest) * unit;
      const py = oy + (.91 * y - .14 * x + dy * rest) * unit;
      const size = unit * (.56 + z * .29) * (1 + swell * Math.sin(step * Math.PI));
      const d = size * .26;
      const strength = (.57 + noise * .36) * (.24 + .76 * step);
      const quarter = size / 2;
      face([[px-quarter,py-quarter],[px+d-quarter,py-quarter-d],[px+quarter+d,py-quarter-d],[px+quarter,py-quarter]], .96, strength);
      face([[px+quarter,py-quarter],[px+quarter+d,py-quarter-d],[px+quarter+d,py+quarter-d],[px+quarter,py+quarter]], .49, strength);
      face([[px-quarter,py-quarter],[px+quarter,py-quarter],[px+quarter,py+quarter],[px-quarter,py+quarter]], .73 + z * .22, strength);
    }

    if (total < 1 && visible) frame = requestAnimationFrame(draw);
  }

  const refresh = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };
  new ResizeObserver(refresh).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) refresh();
    else if (!frame) frame = requestAnimationFrame(() => { cancelAnimationFrame(frame); frame = null; });
  }).observe(canvas);
  motion.addEventListener("change", refresh);
  refresh();
}

function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

function choreography(effect, { x, y, z, noise }) {
  const r = Math.hypot(x, y);
  const s = Math.sign(x) || 1;
  const motions = {
    hinge: [x * .8, y * -.6 + s * 1.5, Math.abs(x) / 14, .2],
    trace: [-3, 0, (x + y + 8) / 28, .27],
    temper: [0, -z * 5, z / 3, .38],
    warp: [-x * .9, -y * .9, r / 17, .35],
    send: [-6, 1, (x + 4) / 16, .06],
    launch: [0, 3 + z*3, (4 - y) / 16, .2],
    fan: [y * .8, -x * .65, (y + 4) / 18, .08],
    sweep: [Math.sin(y) * 4, -x / 2, (Math.atan2(y,x) + Math.PI) / 13, .12],
    sync: [-x * .8, y * .5, noise / 3, .21],
    print: [0, -4, (4 - y) / 15, .03],
    relay: [5, 0, (x + 4) / 16, .22],
    reply: [s * 5, 0, (y + 4) / 16, .22],
    race: [-y * .7, x * .7, (Math.atan2(y,x) + Math.PI) / 14, .31],
    align: [x * .8, y * .5, z / 2, .08],
    compute: [0, 3, (4 - y) / 18 + noise / 10, .34],
    compose: [s * 3, -4 + z * 3, (y + 4) / 14, .1],
    orbit: [y, -x, r / 13, .25],
    grow: [0, (4 - z * 2), (4 - y) / 17 + noise / 10, .18],
    descend: [0, -5, (y + 4) / 17, .11],
    shuffle: [(noise - .5) * 8, (z - .5) * 7, noise / 2.4, .15],
    zone: [Math.sign(y) * 3, 3, z / 2.5, .23],
    excavate: [0, 3.7, (y + 4) / 16, .02],
    scan: [2, -2, (x + 4) / 16 + z / 10, .24],
    tide: [x * .35, 3, r / 13, .2],
    ignite: [Math.sin(y) * 1.4, 4, (4 - y) / 14, .5],
    convey: [-5.5, 0, (4 - x) / 15, .19],
    barricade: [s * .8, -3.8, (4 - y) / 16 + z / 8, .04],
    eclipse: [4 - z, -1.5, r / 10, .21],
    patrol: [3, -2, (x - y + 8) / 28, .27],
    summit: [x / 2, 4.5, (4 - y) / 15, .15],
    gust: [y * .85, -x * 1.4, noise / 5, .26],
    landfall: [x * -.65, 5, (4 - y) / 16, .15],
    compile: [0, -5 * z, z / 2, .4],
    slice: [s * 4, -z, (y + 4) / 16, .18],
    broadcast: [-x, -y, r / 11, .44],
    join: [x * 1.1, 3, (4 - x) / 15, .18],
    gather: [x * .9, y * .9, noise / 2, .13],
    balance: [0, r * .9, (x + 4) / 20, .22],
    guide: [-x * .3, -y * .3, (Math.atan2(x,-y) + Math.PI) / 13, .24],
    stamp: [0, -3, r / 16, .56],
    link: [s * 4.5, -y * .25, Math.abs(x) / 12, .18],
    catalog: [0, -4, (y + 4) / 17 + z / 8, .12],
    seal: [s * 4, 0, (4 - Math.abs(x)) / 13, .18],
    grid: [(noise - .5) * 4, (z - .5) * 4, (y + 4) / 17, .04],
    spotlight: [1, 1, (x - y + 8) / 28, .43],
    pulse: [-x * .2, y * -.7, (x + 4) / 16, .4],
    boot: [x * -.8, 3 * z, (6 - r) / 15, .33],
    rescue: [x * 1.2, y * .7, (6 - r) / 14, .23],
    rally: [s * 4, y * .6, (y + 4) / 17, .19],
    settle: [0, -5 * z, (4 - y) / 19 + z / 12, -.13],
    ping: [0, Math.sin(x) * 4, (x + 4) / 16, .36],
    route: [x * 1.0, 0, (6 - r) / 13, .3],
    unpack: [s * 2.8, y * -.5, (y + 4) / 18, .2],
    correlate: [s * 2.4, -y * .44, Math.abs(y) / 10, .25],
    measure: [-y, x, Math.max(Math.abs(x),Math.abs(y)) / 12, .13],
    dephase: [s * -.5, Math.sin(x) * 3.5, (y + 4) / 17, .22],
    recover: [(noise - .5) * 8, (z - .5) * 7, (6 - r) / 13, .28],
    answer: [s * -3, y * .5, (y + 4) / 13, .14],
    provision: [x * -.8, y * -.8, (6 - r) / 10, .11],
    sort: [s * 3.6, z * -4, (4 - y) / 17, .26],
    triage: [-x * .5, 2 + z, (x + y + 8) / 28, .13],
    dispatch: [5, -y * .6, (4 - x) / 15 + noise / 12, .27],
    retrieve: [y * -.7, s * 2, (6 - r) / 12, .18]
  };
  const [dx, dy, delay, swell] = motions[effect];
  return {dx, dy, delay, swell};
}

if (document.body.dataset.flagship === "case-study" && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    entries.filter(entry => entry.isIntersecting).forEach(entry => {
      entry.target.classList.add("flagship-milestone-in");
      observer.unobserve(entry.target);
    });
  }, { threshold: .15 });
  document.querySelectorAll("main .sec[id]").forEach(section => observer.observe(section));
}
