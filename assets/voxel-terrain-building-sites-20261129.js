import {BUILDING_HIT_BOUNDS, drawBuilding, drawBuildingGround} from "./voxel-terrain-buildings-20261129.js?v=signs1";
import {mountWorldTracks} from "./voxel-terrain-tracks-20261129.js";

const destinations = [
  [".landmark-sign", ".landmark-destination", "route", ".landmark-board"],
  [".gh-prism-panel", ".gh-sign-link", "route", ".gh-prism-shot"],
  [".gh-project", null, "work"],
  [".gh-band .gh-section-lead", ".gh-sign-link", "archive"],
  [".gh-index > a", null, "services"],
  [".gh-worlds", ".gh-sign-link", "play"],
  [".official-showcase-card, .server-grid > .server-card", "h3 a", "community"],
  [".gh-lab .gh-section-lead", ".gh-sign-link", "lab"],
  [".gh-next", ".gh-sign-link", "contact"],
  [".cs-list > a.cs", null, "archive"],
  [".holos > a.holo, .mods > a.mod, .grid > a.card", null, "work"],
  [".gpl-contents > a, .gp-rail > a", null, "services"],
  [".ld-server .ld-join", "a[href]", "community"],
  [".contact-band, .final", ".button[href], .btn[href], a[href]", "contact"],
];

const captions = [
  ".landmark-intro, .landmark-copy, .landmark-plate, .landmark-index-heading",
  ".gh-intro-copy, .gh-prism-caption, .gh-project-info, .gh-world-links, .gh-next-links",
  ".gh-section-lead > :not(.world-building-site)",
  ":is(.official-showcase-card, .server-card, .cs) > :not(.world-building-site)",
  "#studies .sec-head, .server-roster-heading",
].join(", ");

function smooth(value) {
  const fraction = Math.min(1, Math.max(0, value));
  return fraction * fraction * (3 - 2 * fraction);
}

function screenBox(box, scroll, storyFrame) {
  const x = box.step ? storyFrame.x : 0;
  const y = box.step ? storyFrame.pinTop - storyFrame.yFor(box.step) : -scroll;
  return {left: box.left - x, right: box.right - x, top: box.top + y, bottom: box.bottom + y};
}

function overlap(a, b, scroll, trackOffsets, storyFrame) {
  const box = screenBox(b, scroll, storyFrame);
  const offset = trackOffsets.get(b.track) ?? 0;
  const width = Math.min(a.right, box.right - offset) - Math.max(a.left, box.left - offset);
  const height = Math.min(a.bottom, box.bottom) - Math.max(a.top, box.top);
  return Math.min(width, height);
}

function identity(value) {
  let hash = 0;
  for (const char of value) hash = (Math.imul(hash, 31) + char.codePointAt(0)) | 0;
  return hash >>> 0;
}

function buildingKind(kind, item, link) {
  if (kind !== "route") return kind;
  const destination = link.href.toLowerCase();
  if (destination.includes("lanternmarch")) return "play";
  if (/odyssey|signal-lost|nadir/.test(destination)) return "lab";
  if (/commonground|studio-beta/.test(destination)) return "services";
  if (/cretaceous|survivors|riftbound/.test(destination)) return "community";
  return item.closest('[data-route="games"]') ? "play" : "work";
}

function drawTrails(ctx, buildings, offset) {
  const rows = [];
  for (const building of buildings) {
    let row = rows.find(([first]) => first.step === building.step && Math.abs(first.top - building.top) < 12);
    if (!row) rows.push(row = []);
    row.push(building);
  }
  ctx.save();
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    for (let i = 1; i < row.length; i++) {
      const left = row[i - 1];
      const right = row[i];
      const distance = right.x - left.x;
      if (distance < 60) continue;
      ctx.save();
      clipToTrack(ctx, left.clip);
      ctx.globalAlpha = Math.min(left.opacity, right.opacity);
      for (let x = left.x + 85 * left.scale; x < right.x - 85 * right.scale; x += 8) {
        const fraction = (x - left.x) / distance;
        const world = offset + x;
        const center = left.y + fraction * (right.y - left.y);
        const y = Math.round((center + 24 + Math.sin(world / 58) * 11) / 4) * 4;
        const depth = 23 + Math.round(Math.sin(world / 33) * 6);
        ctx.fillStyle = "#77948780";
        ctx.fillRect(Math.round(x), y - 6, 8, depth + 8);
        ctx.fillStyle = "#b6c4a9c4";
        ctx.fillRect(Math.round(x), y, 8, 5);
        ctx.fillStyle = "#45665b9c";
        ctx.fillRect(Math.round(x) + 2, y + 10, 4, 2);
        ctx.fillStyle = "#61837556";
        ctx.fillRect(Math.round(x), y + depth + 2, 8, 5);
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

function clipToTrack(ctx, clip) {
  if (!clip) return;
  ctx.beginPath();
  ctx.rect(clip[0], clip[2], clip[1], clip[3]);
  ctx.clip();
}

function makeDestination(root, item, selector, kind, interior) {
  const link = item.matches("a[href]") ? item : selector && item.querySelector(selector);
  if (!link || !/^https?:$/.test(link.protocol) || link.getAttribute("href").startsWith("#")) return null;
  const slot = document.createElement("span");
  slot.className = "world-building-site";
  slot.setAttribute("aria-hidden", "true");
  const host = interior ? item.querySelector(interior) : item;
  if (!host) return null;
  if (item.matches(".gh-worlds")) host.insertBefore(slot, item.querySelector(".gh-world-links"));
  else host.prepend(slot);

  const hit = document.createElement("a");
  hit.className = "world-building-hit";
  hit.tabIndex = -1;
  hit.hidden = true;
  for (const name of ["href", "target", "rel", "download", "referrerpolicy"]) {
    if (link.hasAttribute(name)) hit.setAttribute(name, link.getAttribute(name));
  }
  hit.title = link.getAttribute("aria-label") || item.querySelector("h2, h3, strong")?.textContent.trim() || link.textContent.trim();
  root.append(hit);
  const name = buildingKind(kind, item, link);
  item.dataset.worldBuilding = name;
  return {slot, link, hit, sign: item.querySelector(".world-sign"),
    kind: name, seed: identity(link.href), opening: !!item.closest(".landmark-opening")};
}

export function mountBuildingSites(canvas, progressAt, invalidate) {
  const main = document.querySelector("main");
  if (!main) return null;
  const overlay = document.createElement("div");
  overlay.className = "world-building-hits";
  overlay.setAttribute("aria-hidden", "true");
  const sites = destinations.flatMap(([query, selector, kind, interior]) =>
    Array.from(main.querySelectorAll(query), item => makeDestination(overlay, item, selector, kind, interior)).filter(Boolean));
  if (!sites.length) return null;
  document.body.append(overlay);
  let layout;
  let activeTrack;
  const tracks = mountWorldTracks(main, track => {
    if (track) {
      activeTrack = track;
      invalidate();
    } else refreshLayout();
  });
  const trackLayers = new Map();
  for (const site of sites) {
    const track = site.slot.closest("[data-world-track]");
    site.track = track;
    if (track) {
      if (!trackLayers.has(track)) {
        const layer = document.createElement("div");
        layer.className = "world-track-hits";
        layer.setAttribute("aria-hidden", "true");
        track.append(layer);
        trackLayers.set(track, layer);
      }
      trackLayers.get(track).append(site.hit);
    }
    for (const event of ["pointerover", "pointerout"]) site.hit.addEventListener(event, invalidate);
    site.hit.addEventListener("mousedown", event => { if (event.button === 0) event.preventDefault(); });
  }
  for (const event of ["focusin", "focusout"]) main.addEventListener(event, invalidate);
  function refreshLayout() {
    layout = undefined;
    invalidate();
  }
  new MutationObserver(refreshLayout).observe(main, {subtree: true, attributes: true, attributeFilter: ["hidden"]});
  if ("ResizeObserver" in window) {
    const sizes = new ResizeObserver(refreshLayout);
    sizes.observe(main);
    for (const {slot, sign} of sites) {
      sizes.observe(slot);
      if (sign) sizes.observe(sign);
    }
  }
  document.fonts?.ready.then(refreshLayout);

  function measure({stride, view, width, height, speed, relief, scroll, story, storyFrame}) {
    const viewport = canvas.getBoundingClientRect();
    const projection = viewport.width / width;
    if (!projection) return null;
    const end = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    function contentBounds(element, track) {
      const {left, right, top, bottom, width, height} = element.getBoundingClientRect();
      if (!width || !height) return null;
      const step = storyFrame ? story.stepFor(element) : null;
      const offset = (track?.scrollLeft ?? 0) + (step ? storyFrame.x : 0);
      const vertical = step ? storyFrame.yFor(step) - storyFrame.pinTop : scroll;
      return {element, track, step, width, height, left: left + offset, right: right + offset, top: top + vertical, bottom: bottom + vertical};
    }
    function adjustPosition(position, offset, vertical) {
      return { ...position,
        left: position.left + offset,
        right: position.right + offset,
        top: position.top + vertical,
        bottom: position.bottom + vertical
      };
    }
    const trackBounds = new Map(tracks.map(track => [track, contentBounds(track)]));
    const getContent = element => contentBounds(element, element.closest("[data-world-track]"));
    const reading = Array.from(main.querySelectorAll(captions), getContent).filter(Boolean);
    const controls = Array.from(main.querySelectorAll("a[href], button, input, select, textarea, video[controls]"), getContent)
      .filter(bounds => bounds && !bounds.element.matches(".world-building-hit"));
    const plots = [];
    for (const site of sites) {
      const rect = contentBounds(site.slot, site.track);
      if (!rect) continue;
      const bounds = BUILDING_HIT_BOUNDS[site.kind];
      const ratio = Number.parseFloat(getComputedStyle(site.slot).getPropertyValue("--world-building-fill"));
      const size = Math.min(rect.width * (ratio || .83) / bounds.width, rect.height * .98 / bounds.height);
      const face = site.sign && contentBounds(site.sign, site.track);
      const side = face && face.left >= rect.right - 12 && face.top < rect.bottom;
      const center = (rect.left + rect.right) / 2;
      // Move side-mounted buildings within their slot so a short wall bracket reaches the plaque.
      const midpoint = side ? Math.max(center, Math.min(rect.right, face.left - (bounds.x + bounds.width) * size - 4)) : center;
      const documentTop = rect.top;
      const anchorScroll = site.opening || rect.step ? 0 : Math.max(0, Math.min(end, documentTop + rect.height / 2 - viewport.height * .51));
      const cameraAtAnchor = Math.round(progressAt(anchorScroll) * stride * speed + view);
      const worldX = (midpoint - viewport.left) / projection + cameraAtAnchor;
      const grounded = relief(worldX);
      const grade = Math.max(-10, Math.min(10, (grounded - height * .745) * projection * .17));
      const foot = documentTop - anchorScroll + (rect.height - bounds.height * size) / 2 - bounds.y * size + grade;
      plots.push({site, step: rect.step, documentTop, anchorScroll, midpoint, worldX, foot, size, bounds, face, side});
    }
    for (const {site, size, bounds} of plots) {
      site.hit.style.width = `${bounds.width * size}px`;
      site.hit.style.height = `${bounds.height * size}px`;
    }
    return {projection, viewport, reading, controls, trackBounds, plots, inStory: !!storyFrame};
  }

  function trackTravel(scroll, height, storyFrame) {
    const bounds = layout?.trackBounds.get(activeTrack);
    if (!bounds || (bounds.step && !storyFrame)) return 0;
    const box = screenBox(bounds, scroll, storyFrame);
    const visibleHeight = Math.min(height, box.bottom) - Math.max(0, box.top);
    const viewport = layout.viewport;
    const visibleWidth = Math.min(viewport.right, box.right) - Math.max(viewport.left, box.left);
    return activeTrack.scrollLeft * smooth(visibleHeight / 74) * smooth(visibleWidth / Math.min(150, bounds.width));
  }

  function project({cameraOffset, stride, view, width, height, speed, relief, moving, scroll, story, storyFrame, groundReach}) {
    const mode = moving ? "moving" : "static";
    if (document.body.dataset.worldBuildings !== mode) {
      document.body.dataset.worldBuildings = mode;
      layout = undefined;
    }
    if (layout && layout.inStory !== !!storyFrame) layout = undefined;
    layout ??= measure({stride, view, width, height, speed, relief, scroll, story, storyFrame});
    if (!layout) return [];
    const {projection, viewport, reading, controls, trackBounds, plots} = layout;
    const trackOffsets = new Map(tracks.map(track => [track, track.scrollLeft]));
    const visible = [];
    const displayed = new Set();
    for (const {site, step, documentTop, anchorScroll, midpoint, worldX, foot, size, bounds, face, side} of plots) {
      const track = trackBounds.get(site.track);
      const rail = track && screenBox(track, scroll, storyFrame);
      const distance = Math.abs(scroll - anchorScroll);
      const worldAnchored = moving && !track && !step;
      const near = viewport.height * (site.opening ? .29 : .20);
      const far = viewport.height * (site.opening ? .57 : .41);
      if (worldAnchored && distance >= far) continue;
      const trackOffset = trackOffsets.get(site.track) ?? 0;
      const stageX = step ? storyFrame.x : 0;
      const x = worldAnchored ? worldX - cameraOffset : (midpoint - viewport.left - trackOffset - stageX) / projection;
      const screenFoot = step ? foot + storyFrame.pinTop - storyFrame.yFor(step) : worldAnchored ? foot : foot + anchorScroll - scroll;
      const y = (screenFoot - viewport.top) / projection;
      const hitTop = screenFoot + bounds.y * size;
      const hitBottom = hitTop + bounds.height * size;
      if (hitBottom + 105 * size < viewport.top || hitTop > viewport.bottom + 14) continue;
      const left = viewport.left + x * projection + bounds.x * size;
      const right = left + bounds.width * size;
      const visibleLeft = Math.max(rail?.left ?? viewport.left, viewport.left);
      const visibleRight = Math.min(rail?.right ?? viewport.right, viewport.right);
      const visibleTop = Math.max(step ? storyFrame.pinTop : viewport.top, viewport.top);
      const visibleBottom = Math.min(step ? storyFrame.pinTop + storyFrame.height : viewport.bottom, viewport.bottom);
      if (visibleRight <= visibleLeft || visibleBottom <= visibleTop ||
          hitBottom < visibleTop - 135 * size || hitTop > visibleBottom + 16) continue;
      const shoulder = step ? Math.max(60, 230 * size, groundReach * projection) : 60;
      if (right < visibleLeft - shoulder || left > visibleRight + shoulder) continue;
      const sign = face && screenBox(face, scroll, storyFrame);
      if (sign) {
        sign.left -= trackOffset;
        sign.right -= trackOffset;
      }
      const shape = {left, right, top: hitTop, bottom: hitBottom};
      if (sign && Math.min(sign.right, right) > Math.max(sign.left, left) &&
          Math.min(sign.bottom, hitBottom) > Math.max(sign.top, hitTop)) {
        if (side) shape.right = Math.max(left, sign.left - 1);
        else if (sign.top > hitTop) shape.bottom = sign.top - 1;
      }
      const text = worldAnchored ? reading.reduce((covered, region) => Math.max(covered, overlap(shape, region, scroll, trackOffsets, storyFrame)), 0) : 0;
      const opacity = worldAnchored ? smooth((far - distance) / (far - near)) * (1 - .65 * smooth(text / 30)) : 1;
      const blocked = controls.some(region => region.element !== site.link && overlap(shape, region, scroll, trackOffsets, storyFrame) > 4);
      if (!blocked && opacity > .36 && shape.right > visibleLeft && left < visibleRight &&
          shape.bottom > visibleTop && hitTop < visibleBottom) {
        const {hit} = site;
        const linkX = rail ? left - rail.left + trackOffset : left;
        const linkY = rail ? hitTop - rail.top : hitTop;
        const shift = `translate(${linkX.toFixed(2)}px, ${linkY.toFixed(2)}px)`;
        const clipTop = Math.max(0, visibleTop - hitTop);
        const clipRight = right - shape.right;
        const clipBottom = hitBottom - Math.min(shape.bottom, visibleBottom);
        const clip = clipTop || clipRight || clipBottom
          ? `inset(${clipTop.toFixed(2)}px ${clipRight.toFixed(2)}px ${clipBottom.toFixed(2)}px 0)` : "";
        if (hit.style.transform !== shift) hit.style.transform = shift;
        if (hit.style.clipPath !== clip) hit.style.clipPath = clip;
        if (hit.hidden) hit.hidden = false;
        displayed.add(site);
      }
      const active = site.hit.matches(":hover") || site.link.matches(":focus-visible, :hover") || site.sign?.matches(":focus-within");
      visible.push({x, y, step, top: documentTop, scale: size / projection, opacity, active, kind: site.kind, seed: site.seed,
        sign: sign && {side, left: (sign.left - viewport.left) / projection, right: (sign.right - viewport.left) / projection,
          top: (sign.top - viewport.top) / projection, bottom: (sign.bottom - viewport.top) / projection},
        clip: (rail || step) && [visibleLeft / projection, (visibleRight - visibleLeft) / projection, visibleTop / projection, (visibleBottom - visibleTop) / projection]});
    }
    for (const site of sites) if (!site.hit.hidden && !displayed.has(site)) site.hit.hidden = true;
    return visible;
  }

  function paintLayer(ctx, buildings, draw, time, onTerrain) {
    for (const building of buildings) {
      ctx.save();
      clipToTrack(ctx, building.clip);
      ctx.globalAlpha = building.opacity;
      draw(ctx, building, time, onTerrain);
      ctx.restore();
    }
  }

  function paintGround(ctx, buildings, offset, withHillsides = true) {
    drawTrails(ctx, buildings, offset);
    if (withHillsides) paintLayer(ctx, buildings, drawBuildingGround);
  }

  function paintBuildings(ctx, buildings, time, onTerrain) {
    paintLayer(ctx, buildings, drawBuilding, time, onTerrain);
  }

  return {project, paintGround, paintBuildings, refreshLayout, trackTravel};
}
