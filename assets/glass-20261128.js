/* Each route pairs an optical movement with an entrance for its own content. */
const scenes = {
  "work": ["Lens shutters uncover project images", "shutter", "#8fe8fc", "#bba0ff", ".project-picture img"],
  "services": ["Prism layers separate as each service arrives", "prism", "#ffbd9b", "#ebaafa", ".service-block"],
  "about": ["A layered iris opens around the studio story", "iris", "#fbc2b4", "#ada8ff", ".studio-story"],
  "games": ["A ribbon bends around the arcade's featured game", "ribbon", "#c5a7ff", "#6dcbff", ".arcade-art"],
  "contact": ["Glass panes draw together around the inquiry", "planes", "#f2b5c8", "#a096ff", ".contact-layout"],
  "business-launch": ["Light climbs a stepped prism beside the launch package", "prism", "#ffc191", "#ef85b3", ".launch-package, .quote-note"],
  "case-studies": ["An index of refractive folios fans open", "shutter", "#c0b9ff", "#82c6ff", ".cs-list .cs"],
  "case-studies/client-radar": ["Scan ripples track the research milestones", "echo", "#b6f2cf", "#75d3f9", ".cs-article h2"],
  "case-studies/community-game-servers": ["Network rings gather around each hosting milestone", "iris", "#a0dcff", "#69b2df", ".cs-article h2"],
  "case-studies/custom-prints": ["A glass extrusion traces the fabrication stages", "prism", "#ffc99c", "#ff9fa1", ".cs-article h2"],
  "case-studies/demo-pipeline": ["A refracted beam moves along the release sequence", "ribbon", "#bcb5ff", "#64dcfa", ".cs-article h2"],
  "case-studies/discord-assistant": ["Conversation ripples alternate across the milestones", "echo", "#bfb4ff", "#799efa", ".cs-article h2"],
  "case-studies/equestrian-events": ["Course lights bend toward the next event milestone", "ribbon", "#ffe1ae", "#d58eeb", ".cs-article h2"],
  "case-studies/launch-os": ["Risers of light follow the launch milestones", "prism", "#ffc09a", "#fc82a9", ".cs-article h2"],
  "case-studies/mission-control": ["Control panes align into a glass console", "planes", "#9cedf7", "#749af4", ".cs-article h2"],
  "case-studies/network-edge": ["An edge signal sweeps across the article", "tide", "#9be9db", "#7fbaf9", ".cs-article h2"],
  "case-studies/self-hosted-ai": ["Interleaved lens shutters mark the compute stages", "shutter", "#bec9ff", "#8f85ff", ".cs-article h2"],
  "case-studies/studio-site": ["Nested windows turn across the design milestones", "planes", "#fcb2a8", "#b8a5ff", ".cs-article h2"],
  "case-studies/the-fleet": ["Operator rings rotate in layered formation", "iris", "#acd7ff", "#86b6f7", ".cs-article h2"],
  "case-studies/voxelburg": ["Refractions stack over the town simulation", "prism", "#b2dfbf", "#7fc9e2", ".cs-article h2"],
  "work/nadir": ["Deep-water caustics lead into the dive screenshot", "tide", "#8ae0f5", "#4a9de1", ".detail-image img"],
  "work/fable": ["A fan of colors opens across the real gallery", "ribbon", "#ffb9fd", "#a892ff", ".detail-image img"],
  "work/commonground": ["City blocks align in a glass plane before the game capture", "planes", "#b2edbc", "#79bbf7", ".detail-image img"],
  "work/cretaceous": ["Layered fossil glints reveal the park screenshot", "prism", "#ffe0ab", "#efa09b", ".detail-image img"],
  "servers": ["An orbital selector opens the directory one world at a time", "iris", "#9edeea", "#a684ff", ".server-card"],
  "servers/paladise": ["An island tide foregrounds the Paladise join card", "tide", "#89f0ce", "#69b8fa", ".server-join"],
  "servers/embervale": ["An ember ribbon curls past the join instructions", "ribbon", "#ffc497", "#ec8cb8", ".server-join"],
  "servers/ficsit-sector-7": ["Conveyor panes move toward the factory join card", "planes", "#ffd8a1", "#ff9fc2", ".server-join"],
  "servers/deadfall": ["A distortion wave crosses the Deadfall address", "echo", "#d4e3b4", "#7cad97", ".server-join"],
  "servers/bloodmoor": ["A crimson eclipse rolls past the join heading", "iris", "#ffb2bf", "#ad8aff", ".server-join"],
  "servers/chernarus-expeditions": ["A treeline of refractions sweeps toward the join steps", "prism", "#c5ecb0", "#71abe1", ".server-join"],
  "servers/valheim": ["A pale ice ribbon climbs across the Valheim join card", "ribbon", "#b7e7ff", "#c4b1ff", ".server-join"],
  "servers/windrose": ["A storm spiral points toward the Windrose address", "iris", "#9ce7f0", "#7eaef4", ".server-join"],
  "palworld-server": ["A coastal ripple opens the live Paladise panels", "tide", "#a7f8df", "#71b4fc", ".server-live-panel, #pal-live .card"],
  "ai-tools": ["Stacked panes reveal the private tool cards", "planes", "#c8b8ff", "#8dcbf5", ".card"],
  "3d-prints": ["Glass slices align above the print options", "prism", "#ffd9a1", "#ef8fbd", ".mod, .card"],
  "announcements": ["A broadcast ripple opens the announcements index", "echo", "#ffc0ae", "#a09df7", ".sec-head, .bot-line"],
  "applications": ["An iris frames the application form", "iris", "#ecc2ff", "#80daf6", "form"],
  "community": ["Community signals intersect above the directory", "echo", "#abf0d5", "#8bbaf7", ".card, .mod"],
  "costs": ["A narrow refracted line shifts across the ledger", "prism", "#ffcf8f", "#b99cfa", ".card, table"],
  "getting-started": ["A ribbon follows the first steps into VoxelBox", "ribbon", "#9decf3", "#b598fc", ".step, .card"],
  "ip": ["A clean pane seals around the licensing title", "planes", "#f5d5a9", "#a5bef9", "main h2, .card"],
  "partners": ["Paired lenses overlap before each partner block", "iris", "#d0bfff", "#8baddf", ".mod, .card"],
  "portfolio": ["A staggered glass shutter opens the live catalog", "shutter", "#ffb5ef", "#a394ff", "[data-portfolio-grid]"],
  "privacy": ["Frosted planes close around the privacy summary", "planes", "#bed9ff", "#a7a2eb", ".card, .notice"],
  "rules": ["Intersecting light bands define the rule summaries", "prism", "#bce6cb", "#72bdde", ".card, main h2"],
  "showcase": ["A moving lens highlights the showcase entries", "shutter", "#ffbfac", "#c694f6", ".card, .mod"],
  "status": ["A low-key monitor pulse passes through the status headings", "echo", "#aef4c6", "#7dbaf2", ".mod, .card"],
  "studio-beta": ["An opening portal frames the beta signup", "iris", "#c8bbff", "#84d5ff", "#signup form, .fact"],
  "support": ["A soft beacon leads into the support options", "echo", "#ffc799", "#b394fa", ".card, .mod"],
  "team": ["Portrait panes align with the team sections", "planes", "#ffc4db", "#b791f0", ".card, .mod"],
  "terms": ["Clear planes settle behind the agreement text", "planes", "#dbccff", "#91badf", ".card, main h2"],
  "update-pings": ["An outward signal moves along the notification options", "echo", "#aee0fb", "#8c99ff", ".card, .mod"],
  "agency": ["Routing ribbons converge into the consulting page", "ribbon", "#a8eee0", "#8a9bfc", ".section-head h2"],
  "agency/case-study": ["A reading frame resolves around each case", "shutter", "#d1beff", "#88b8ff", "[data-cs-mount] h1, [data-cs-mount] h2"],
  "quantum-lab": ["Paired wavefronts precede the Bell-pair measurements", "echo", "#c3cfff", "#7cb7ff", ".ql-article h2, table"],
  "quantum-lab-chsh": ["The lens rotates through Bell measurement angles", "iris", "#d7baff", "#8593ff", ".ql-article h2, table"],
  "quantum-lab-depth": ["Refracted circuit layers separate before the depth plot", "prism", "#a9eff1", "#8db7ff", ".ql-depth, .ql-article h2"],
  "404": ["A fragmented light ribbon finds the recovery links", "ribbon", "#ffbca5", "#c095ff", "h1, .text-link"]
};

const agency = {
  "support-agent": ["echo", "#9fe5f8", "#b9a3ff"],
  "llm-portal": ["iris", "#b6a6ff", "#91d6f8"],
  "lead-intake": ["tide", "#ffca9d", "#ed86c1"],
  "ops-dashboard": ["planes", "#a4ebcf", "#719cf2"],
  "discord-automation": ["ribbon", "#aebeff", "#a190ff"],
  "kb-rag": ["prism", "#edb2f9", "#90baff"]
};

const media = matchMedia("(prefers-reduced-motion: reduce)");
const storageKey = "voxelbox-glass-motion";
const route = document.body.dataset.route;
const project = new URLSearchParams(location.search).get("id");
const variant = route === "agency/case-study" && Object.hasOwn(agency, project) ? agency[project] : null;
const scene = scenes[route];
const label = variant ? route + "/" + project : route;

function init() {
  const main = document.querySelector("main");
  if (!main || !scene) return;
  const [, shape, primary, secondary, selector] = scene;
  const style = variant || [shape, primary, secondary];
  main.dataset.glassMotion = label;
  document.body.style.setProperty("--glass-color", style[1]);
  const hero = main.querySelector(".inner-hero,.page-hero,.banner,.ql-article,.hero,[data-cs-mount]") || main;
  if (!("ResizeObserver" in window && "IntersectionObserver" in window)) return;
  const seed = [...label].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 721);
  setupScene(hero, style, seed);
  addReadingLine();
  addLuster(main);
  if (Element.prototype.animate) animateContent(main, selector, style[0], seed);
}

if (document.readyState === "loading") addEventListener("DOMContentLoaded", init, { once: true });
else init();

function storedPause() {
  try { return localStorage.getItem(storageKey) === "paused"; }
  catch { return null; }
}

function motionAllowed() {
  return !media.matches && !document.body.hasAttribute("data-glass-paused") && storedPause() !== true;
}

function setupScene(hero, [shape, a, b], seed) {
  const canvas = document.createElement("canvas");
  canvas.className = "glass-motif";
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  if (!context) return;
  hero.classList.add("glass-has-scene");
  hero.prepend(canvas);

  const toggle = document.createElement("button");
  toggle.className = "glass-motion-button";
  toggle.setAttribute("aria-label", "Toggle motion");  toggle.type = "button";
  hero.append(toggle);

  const pointer = { x: 0, y: 0, toX: 0, toY: 0 };
  let visible = true;
  let frame;
  let lastFrame = 0;
  let time = 0;
  let userPaused = storedPause() ?? false;
  let paused = userPaused || media.matches;

  function start() {
    cancelAnimationFrame(frame);
    lastFrame = 0;
    frame = requestAnimationFrame(render);
  }

  function syncPlayback() {
    paused = userPaused || media.matches;
    document.body.toggleAttribute("data-glass-paused", paused);
    toggle.hidden = media.matches;
    toggle.textContent = userPaused ? "Play motion" : "Pause motion";
    start();
    dispatchEvent(new Event("voxelbox-motion-change"));
  }

  function refreshPreference() {
    userPaused = storedPause() ?? userPaused;
    syncPlayback();
  }

  toggle.addEventListener("click", () => {
    userPaused = !userPaused;
    try { localStorage.setItem(storageKey, userPaused ? "paused" : "on"); }
    catch { /* Motion control is still available for this page. */ }
    syncPlayback();
  });

  hero.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || paused) return;
    const bounds = hero.getBoundingClientRect();
    pointer.toX = (event.clientX - bounds.x) / bounds.width - .5;
    pointer.toY = (event.clientY - bounds.y) / bounds.height - .5;
  }, { passive: true });
  hero.addEventListener("pointerleave", () => {
    pointer.toX = 0;
    pointer.toY = 0;
  });

  function render(now) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    if (lastFrame && now - lastFrame < 30 && visible && !paused) {
      frame = requestAnimationFrame(render);
      return;
    }
    if (!paused && lastFrame) time += Math.min(now - lastFrame, 80) / 1000;
    lastFrame = now;
    const ratio = Math.min(1.4, window.devicePixelRatio || 1);
    const pixelsWide = Math.round(width * ratio), pixelsHigh = Math.round(height * ratio);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
    }
    pointer.x += (pointer.toX - pointer.x) * .085;
    pointer.y += (pointer.toY - pointer.y) * .085;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const compact = width < 700;
    const x = width * (compact ? .82 : .78) + pointer.x * 112;
    const y = height * .48 + pointer.y * 72;
    const unit = Math.min(width * (compact ? .58 : .39), height * .82);
    context.save();
    context.translate(x, y);
    if (compact) context.globalAlpha = .64;
    const phase = time * (.71 + seed % 11 * .048) + (seed % 150) / 70;
    const drift = Math.sin(phase * .8) * unit * .39;
    const light = context.createRadialGradient(drift, -unit * .1, 0, drift, -unit * .1, unit * .72);
    light.addColorStop(0, a + "34");
    light.addColorStop(.56, b + "22");
    light.addColorStop(1, b + "00");
    context.fillStyle = light;
    context.fillRect(-unit * 1.2, -unit, unit * 2.4, unit * 2);
    drawOptic(context, shape, a, b, unit, phase, seed);
    context.restore();
    if (visible && !paused && !document.hidden) frame = requestAnimationFrame(render);
  }

  new ResizeObserver(start).observe(hero);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else cancelAnimationFrame(frame);
  }).observe(hero);
  media.addEventListener("change", syncPlayback);
  addEventListener("storage", event => {
    if (event.key === null || event.key === storageKey) refreshPreference();
  });
  addEventListener("pageshow", event => {
    if (event.persisted) refreshPreference();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(frame);
    else if (visible) start();
  });
  syncPlayback();
}

function drawOptic(ctx, shape, a, b, size, time, seed) {
  const shine = ctx.createLinearGradient(-size * .7, -size * .6, size * .55, size * .7);
  shine.addColorStop(0, a + "00");
  shine.addColorStop(.26, a + "ad");
  shine.addColorStop(.56, "#f4efffec");
  shine.addColorStop(.79, b + "82");
  shine.addColorStop(1, b + "00");
  ctx.strokeStyle = shine;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const width = (1.4 + seed % 8 * .18);

  switch (shape) {
    case "planes":
    case "shutter":
      drawPlanes(ctx, shape, a, b, size, time, seed, width);
      break;
    case "prism":
      drawPrisms(ctx, a, b, size, time, seed, width);
      break;
    case "iris":
    case "echo":
      drawRings(ctx, shape, size, time, seed, width);
      break;
    default:
      drawWaves(ctx, shape, size, time, seed, width);
  }
}

function drawPlanes(ctx, shape, a, b, size, time, seed, width) {
  const depth = seed % 3 + 4;
  const wafer = shape === "shutter";
  for (let index = 0; index < depth; index++) {
    const spacing = (index - (depth - 1) / 2);
    const angle = (seed % 96 - 48) / 103 + Math.sin(time + index * .19) * .27;
    ctx.save();
    ctx.translate(spacing * size * .13, spacing * size * -.08);
    ctx.rotate(angle + (wafer ? spacing * .12 : .02 * spacing));
    const gradient = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
    gradient.addColorStop(0, a + "42");
    gradient.addColorStop(.5, "#a7caff08");
    gradient.addColorStop(1, b + "40");
    ctx.fillStyle = gradient;
    ctx.lineWidth = width;
    ctx.beginPath();
    const w = size * (wafer ? .62 : .77), h = size * (wafer ? .74 : .58);
    if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, size * .09);
    else ctx.rect(-w / 2, -h / 2, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawPrisms(ctx, a, b, size, time, seed, width) {
  const layers = 6 + seed % 4;
  const tilt = (seed % 31 - 15) * .023;
  ctx.rotate(tilt + Math.sin(time * .7) * .13);
  for (let n = 0; n < layers; n++) {
    const z = (n - (layers - 1) / 2);
    const phase = time + n * .34;
    const x = Math.cos(phase) * size * .06 + z * size * .052;
    const y = z * size * .079;
    const radius = size * (.47 - Math.abs(z) * .018);
    ctx.fillStyle = n % 2 ? a + "21" : b + "26";
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let face = 0; face < 6; face++) {
      const angle = face / 6 * Math.PI * 2 + time * .14;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius * .49;
      if (face === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawRings(ctx, shape, size, time, seed, width) {
  const echo = shape === "echo";
  const count = 6 + seed % 5;
  const twist = (seed % 71 - 35) * .022;
  for (let index = 0; index < count; index++) {
    const phase = time + index * .29;
    const radius = size * (.18 + index * (echo ? .054 : .043));
    const ox = echo ? Math.sin(phase * .66 + index) * radius * .22 : Math.cos(phase) * size * .061;
    const oy = Math.cos(phase + index * .3) * size * .067;
    ctx.lineWidth = width * (index % 3 ? 1 : 2.3);
    ctx.beginPath();
    ctx.ellipse(ox, oy, radius, radius * (echo ? .64 : .34 + .22 * Math.sin(phase)), twist + Math.sin(phase) * .17, .04, Math.PI * (1.75 + Math.cos(phase) * .17));
    ctx.stroke();
  }
}

function drawWaves(ctx, shape, size, time, seed, width) {
  const tide = shape === "tide";
  const rotation = (seed % 55 - 27) * .018;
  ctx.rotate(rotation);
  for (let band = 0; band < 13; band++) {
    const offset = band - 6;
    ctx.lineWidth = width + (band % 4 === 0 ? 1.5 : 0);
    ctx.beginPath();
    for (let line = 0; line <= 72; line++) {
      const x = line / 72 * 2 - 1;
      const attack = Math.pow(Math.cos(x * Math.PI / 2), .72);
      const base = Math.sin(x * (tide ? 3.3 : 3.95) + time + offset * .1);
      const fold = Math.sin(x * 6.2 - time + band * .28) * (tide ? .065 : .14);
      const y = (base * (tide ? .17 : .27) + fold) * attack + offset * (tide ? .036 : .026);
      if (line === 0) ctx.moveTo(x * size * .72, y * size);
      else ctx.lineTo(x * size * .72, y * size);
    }
    ctx.stroke();
  }
}

function animateContent(main, selector, shape, seed) {
  const groups = ".sec-head, section > h2, .process-section article, .contact-band h2, .detail-story, .server-join, .cs-block, .faq-item, .notice, .contact-band .button, .final .btn-row";
  const nodes = [...new Set([
    ...main.querySelectorAll(selector),
    ...main.querySelectorAll(groups)
  ])].slice(0, 52);
  if (!nodes.length && main.querySelector("h1")) nodes.push(main.querySelector("h1"));
  const animations = new Set();
  const positions = new Map(nodes.map((node, index) => [node, index]));
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (!motionAllowed()) continue;
      const index = positions.get(entry.target);
      const animation = entry.target.animate(entranceFrames(shape, seed, index, entry.target), {
        duration: 850 + seed % 310,
        delay: (index % 4) * 95,
        easing: "cubic-bezier(.17,.68,.17,1)"
      });
      animations.add(animation);
      animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
    }
  }, { threshold: .14 });
  const stop = () => { animations.forEach(animation => animation.cancel()); };
  addEventListener("voxelbox-motion-change", () => { if (!motionAllowed()) stop(); });
  media.addEventListener("change", () => { if (media.matches) stop(); });
  nodes.forEach(node => observer.observe(node));
}


function entranceFrames(shape, seed, index, element) {
  const compact = innerWidth < 760;
  const sign = (seed + index) % 2 ? 1 : -1;
  const x = sign * (compact ? 11 : 32 + seed % 24);
  const y = compact ? 22 : 33 + seed % 24;
  const image = element.tagName === "IMG" || element.matches(".arcade-art,.detail-image,.ed-game-art");
  const lights = {
    planes: [x + "px 13px", ".96", ".5deg"],
    shutter: [x + "px 0", ".94", sign * 2 + "deg"],
    prism: ["0 " + y + "px", ".91", sign * 1.7 + "deg"],
    echo: ["0 " + y * .57 + "px", ".93", "0deg"],
    iris: ["0 " + y * .72 + "px", ".94", "0deg"],
    tide: [x * .5 + "px " + y + "px", ".97", "0deg"],
    ribbon: [x + "px " + y * .68 + "px", ".96", sign * 1.4 + "deg"]
  };
  const [translate, scale, rotate] = lights[shape];
  if (image) {
    const firstClip = index % 2 ? "inset(0 14% 0 0 round 16px)" : "inset(0 0 19% 0 round 16px)";
    return [
      { translate, scale: "1.065", clipPath: firstClip, opacity: .66, filter: "saturate(.58)" },
      { translate: "0 0", scale: "1", clipPath: "inset(0)", opacity: 1, filter: "saturate(1)" }
    ];
  }
  return [{ translate, scale, rotate, opacity: .64 }, { translate: "0 0", scale: "1", rotate: "0deg", opacity: 1 }];
}

function addReadingLine() {
  const line = document.createElement("span");
  line.className = "glass-reading-line";
  line.setAttribute("aria-hidden", "true");
  document.body.append(line);
  let frame = 0;
  const render = () => {
    frame = 0;
    const scroller = document.scrollingElement;
    const height = scroller.scrollHeight - scroller.clientHeight;
    const progress = height > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / height)) : 0;
    line.style.setProperty("--glass-progress", progress.toFixed(4));
  };
  const schedule = () => {
    if (!frame && motionAllowed()) frame = requestAnimationFrame(render);
  };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule, { passive: true });
  addEventListener("voxelbox-motion-change", schedule);
  schedule();
}

function addLuster(main) {
  const targets = main.querySelectorAll(".cs, .server-card, .project-picture, .arcade-feature, .card, .fact, .launch-package");
  for (const target of [...targets].slice(0, 24)) {
    if (!target.clientWidth) continue;
    const glint = document.createElement("span");
    glint.className = "glass-luster";
    glint.setAttribute("aria-hidden", "true");
    target.dataset.glassLuster = "";
    target.append(glint);
    let pending = false;
    target.addEventListener("pointermove", event => {
      if (pending || event.pointerType !== "mouse" || !motionAllowed()) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        const rect = target.getBoundingClientRect();
        glint.style.setProperty("--glass-light-x", ((event.clientX - rect.left) / rect.width * 100).toFixed(1) + "%");
        glint.style.setProperty("--glass-light-y", ((event.clientY - rect.top) / rect.height * 100).toFixed(1) + "%");
      });
    }, { passive: true });
  }
}
