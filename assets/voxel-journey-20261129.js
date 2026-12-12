import {drawWorkshopActivity, workshop} from "./voxel-terrain-20261128.js?v=journey1";
import {mountBuildingSites} from "./voxel-terrain-building-sites-20261129.js?v=signs1";
import {mountWorldStory} from "./voxel-terrain-story-20261129.js?v=baked1";

const ink = "#152327";
const mint = "#8cdec3";
const amber = "#f5aa72";
const step = 9;
const tileWidth = step * 42;
const tileMargin = step * 8;
const mapWidth = 1200;
const chapterStride = mapWidth * .93;
const landmarkOrigin = mapWidth * .72;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const chapterNames = ["intro", "work", "systems", "worlds", "community", "lab", "contact"];
const lastChapter = chapterNames.length - 1;
const storageKey = "voxelbox-landscape-pose-v1";
const mounted = new WeakSet();
let shownSky;
const skies = ["#ebe9dd", "#e6e7da", "#d7e5da", "#e4e6cf", "#e8e3d2", "#d9e5e4", "#efdfca"];
const terrain = [
  {height: .59, speed: .26, amplitude: .073, base: "#c8cdc0", marks: "..·-~:=", color: "#77887e", band: 67},
  {height: .66, speed: .46, amplitude: .062, base: "#a5b5a4", marks: ".:/+×=", color: "#4d6b60", band: 112},
  {height: .745, speed: .72, amplitude: .094, base: "#5c7e72", marks: "/+×#·|", color: "#2b5047", band: 108},
  {height: .875, speed: 1, amplitude: .053, base: ink, marks: "#/×:–=", color: "#4f7269", band: 120}
];

const clamp = (value, lower, upper) => Math.min(upper, Math.max(lower, value));
const floorTo = (number, size) => Math.floor(number / size) * size;

function normalizePath(path = location.pathname) {
  const clean = path.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, "").replace(/\.html$/i, "");
  return clean === "index" || !clean ? "home" : clean.replace(/\/index$/, "");
}

export function chapterForRoute(path) {
  const route = normalizePath(path);
  if (/^quantum-lab(?:-|$)/.test(route)) return "lab";
  if (/^(?:games|play)(?:\/|$)/.test(route)) return "worlds";
  if (/^(?:servers|community|announcements|getting-started|support|status|costs|rules|update-pings)(?:\/|$)|-server$/.test(route)) return "community";
  if (/^(?:services|studio-beta|ai-tools|business-launch)(?:\/|$)/.test(route)) return "systems";
  if (/^(?:contact|applications|start-a-project|privacy|terms|ip)(?:\/|$)/.test(route)) return "contact";
  if (/^(?:home|about|team|partners|404)(?:\/|$)/.test(route)) return "intro";
  return "work";
}

function motionAllowed() {
  if (reduced.matches || document.body.hasAttribute("data-glass-paused")) return false;
  try { return localStorage.getItem("voxelbox-glass-motion") !== "paused"; }
  catch { return true; }
}

function readPose() {
  try {
    const pose = JSON.parse(sessionStorage.getItem(storageKey));
    const age = Date.now() - pose?.stamp;
    if (typeof pose?.path !== "string" || !Number.isFinite(pose.clock) || pose.clock < 0 ||
        !Number.isFinite(pose.progress) || pose.progress < 0 || pose.progress > lastChapter ||
        !Number.isFinite(age) || age < 0) return null;
    return {...pose, age};
  } catch {
    return null;
  }
}

function sourcePath() {
  if (!document.referrer) return null;
  try {
    const source = new URL(document.referrer);
    return source.origin === location.origin ? normalizePath(source.pathname) : null;
  } catch {
    return null;
  }
}

function hash(x, y, salt = 0) {
  const mixed = Math.imul(x + salt, 374761393) + Math.imul(y - salt, 668265263);
  return (Math.imul(mixed ^ (mixed >>> 13), 1274126177) >>> 0) / 4294967296;
}

function colorBetween(from, to, amount) {
  const first = parseInt(from.slice(1), 16);
  const second = parseInt(to.slice(1), 16);
  const mix = shift => Math.round(((first >> shift) & 255) * (1 - amount) + ((second >> shift) & 255) * amount);
  return `rgb(${mix(16)}, ${mix(8)}, ${mix(0)})`;
}

function block(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function shape(ctx, coordinates, color) {
  ctx.beginPath();
  ctx.moveTo(...coordinates[0]);
  for (const point of coordinates.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function glyph(ctx, mark, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillText(mark, x, y);
}

function pine(ctx, x, y, size, color, lights) {
  const unit = 4;
  const rows = Math.round(size / unit);
  for (let row = 0; row < rows; row++) {
    const width = Math.max(0, Math.floor(row / 3) - (row % 5 === 0 ? 1 : 0));
    for (let col = -width; col <= width; col++) {
      const detail = hash(row, col, Math.floor(size));
      if (detail < .16) continue;
      block(ctx, x + col * unit, y - size + row * unit, unit, unit, col > 0 && detail > .77 ? lights : color);
    }
  }
  block(ctx, x, y, unit, unit * 3, color);
}

function relief(worldX, layer, index, height, lift = 0) {
  const broad = Math.sin(worldX / (265 + index * 91) - .6 + index * 1.4);
  const smaller = Math.sin(worldX / (99 - index * 11) + index * 1.74) * .49;
  const texture = (hash(Math.floor(worldX / (step * 3)), 0, 38 + index) - .5) * step * 2.2;
  const bump = height * layer.amplitude * (broad + smaller);
  let y = height * layer.height + bump + texture;
  if (index < 2 && worldX < mapWidth * .56) {
    const fade = clamp((mapWidth * .56 - worldX) / (mapWidth * .35), 0, 1);
    y = Math.max(y, height * (.565 + fade * .026));
  }
  return floorTo(y - lift, step);
}

function tileFor(cache, index, tile, height, lift, limit, profile, worldX, mapWidth) {
  if (index < 2 && worldX < mapWidth * .56) {
    const fade = clamp((mapWidth * .56 - worldX) / (mapWidth * .35), 0, 1);
    y = Math.max(y, height * (.565 + fade * .026));
  }
}  const key = `${index}:${tile}:${lift}${profile ? `:${profile.join(",")}` : ""}`;
  if (cache.has(key)) {
    const value = cache.get(key);
    cache.delete(key);
    cache.set(key, value);
    return value;
  }
  const layer = terrain[index];
  const ground = document.createElement("canvas");
  const regularTop = floorTo(height * (.37 + index * .085) - lift, step);
  const top = profile ? Math.min(regularTop, Math.min(...profile) - step * 3) : regularTop;
  ground.width = tileWidth;
  ground.height = Math.ceil(height - top);
  const ctx = ground.getContext("2d");
  ctx.font = "600 12px ui-monospace, monospace";
  ctx.textBaseline = "top";
  ctx.translate(0, -top);
  const start = tile * tileWidth;
  const level = profile
    ? x => profile[Math.floor((x - start + tileMargin) / step)]
    : x => relief(x, layer, index, height, lift);
  let soil;
  if (profile) {
    // The exposed tops of the hills transition into the same green as the lower valley.
    soil = ctx.createLinearGradient(0, 0, 0, height);
    soil.addColorStop(.26, "#c0ccb8");
    soil.addColorStop(.45, "#b2c2ae");
    soil.addColorStop(.61, "#99b09f");
    soil.addColorStop(.79, "#739183");
    soil.addColorStop(.96, layer.base);
  }
  for (let col = 0; col < tileWidth; col += step) {
    const worldX = start + col;
    const y = level(worldX);
    const nativeY = profile ? relief(worldX, layer, index, height, lift) : y;
    const region = worldX / (mapWidth * 1.35) + index * .38;
    const shade = Math.max(0, Math.sin(region * 1.33 + index)) * (index < 2 ? .22 : .2);
    const tint = soil ?? colorBetween(layer.base, index < 2 ? "#d3d9ce" : "#789385", shade);
    const treeBand = index === 0 ? 20 : step;
    block(ctx, col, y + treeBand, step, height - y + step, tint);
    const edge = profile ? nativeY + layer.band + 5 * step : y + layer.band;
    for (let row = y - step; row < Math.min(height + step, edge); row += step) {
      const value = hash(worldX / step, row / step, 33 + index * 24);
      let threshold = row < y + step && index === 0 ? .64 : .31;
      if (profile) {
        const crestGrain = clamp(1 - (row - y - 3 * step) / (layer.band + step), 0, 1);
        const slopeGrain = clamp(1 - Math.abs(row - nativeY - 3 * step) / (layer.band + step), 0, 1);
        threshold = .96 - .61 * Math.max(crestGrain, slopeGrain * .72);
      }
      if (value < threshold) continue;
      const mark = layer.marks[Math.floor(value * 31) % layer.marks.length];
      const light = value > .85 && index > 1;
      glyph(ctx, mark, col, row, profile ? (light ? "#c0ceb1b0" : "#395f5285") : (light ? "#95ab94" : layer.color));
    }
  }
  if (index > 1) {
    const spacing = index === 2 ? 62 : 73;
    for (let slot = Math.floor((start - 48) / spacing); slot <= Math.ceil((start + tileWidth + 48) / spacing); slot++) {
      const seed = hash(slot, index, 85);
      if (seed < (index === 2 ? .32 : .44)) continue;
      const worldX = Math.round((slot + (seed - .5) * .68) * spacing);
      const base = level(worldX);
      if (base == null) continue;
      const y = base + (index === 2 ? 25 : 27);
      const size = (19 + Math.round(hash(slot, 19, 85) * 38)) * (index === 2 ? .85 : 1.16);
      pine(ctx, worldX - start, y, Math.round(size),
        profile ? "#527565a8" : index === 2 ? "#335a50" : ink, profile ? "#789880c8" : "#52786a");
    }
  }
  const value = {ground, top};
  cache.set(key, value);
  if (cache.size > limit) cache.delete(cache.keys().next().value);
  return value;
}

function cloudTile(cache, index) {
  if (cache.has(index)) return cache.get(index);
  const seed = hash(index, 7, 48);
  const half = Math.round(42 + seed * 105);
  const rise = 20 + Math.round(hash(index, 50, 52) * 26);
  const texture = document.createElement("canvas");
  texture.width = half * 2 + step * 2;
  texture.height = rise + 34;
  const ctx = texture.getContext("2d");
  ctx.font = "600 12px ui-monospace, monospace";
  ctx.textBaseline = "top";
  const marks = ".·-~:='";
  for (let col = -half; col <= half; col += step) {
    for (let row = -rise; row <= 18; row += step) {
      const shade = hash(col, row, 28 + index);
      const span = (col / half) ** 2 + (row / (row < 0 ? rise : 22)) ** 2;
      if (span + shade * .85 > 1.05 || shade < .14) continue;
      glyph(ctx, marks[Math.floor(shade * 100) % marks.length], col + half, row + rise, row > -2 ? "#667b70" : "#849486");
    }
  }
  const tile = {texture, half, rise, x: index * 224 + seed * 180, y: .105 + hash(index, 31, 52) * .31};
  cache.set(index, tile);
  if (cache.size > 24) cache.delete(cache.keys().next().value);
  return tile;
}

function cloudsInView(ctx, cache, time, camera, view, width, height, compact) {
  const shift = time * 13.8 + camera * .17 + view;
  const first = Math.floor((shift - 150) / 224);
  const last = Math.ceil((shift + width + 150) / 224);
  const opening = 1 - clamp(camera / (mapWidth * .7), 0, 1);
  for (let index = first; index < last; index++) {
    const tile = cloudTile(cache, index);
    const x = tile.x - shift;
    const right = clamp(x / width, 0, 1);
    const clearance = compact ? .57 : .6 * (1 - clamp((right - .36) / .26, 0, 1));
    ctx.globalAlpha = (.39 + .24 * right) * (1 - opening * clearance);
    ctx.drawImage(tile.texture, x - tile.half, tile.y * height - tile.rise);
  }
  ctx.globalAlpha = 1;
}

function crescent(ctx, x, y) {
  const size = 5;
  for (let row = -6; row <= 6; row++) {
    for (let col = -6; col <= 6; col++) {
      if (row * row + col * col > 39 || (row + 2) ** 2 + (col - 3) ** 2 < 33) continue;
      block(ctx, x + col * size, y + row * size, size, size, row > 1 ? "#ce8a5e" : "#a86242");
    }
  }
}

function sculpt(ctx, x, y, size, rise, accent, pattern = 0) {
  const depth = Math.round(size * .36);
  const top = y - rise;
  shape(ctx, [[x - size, top], [x, top - depth], [x + size, top], [x, top + depth]], "#619686");
  shape(ctx, [[x - size, top], [x, top + depth], [x, y + depth], [x - size, y]], "#345c50");
  shape(ctx, [[x, top + depth], [x + size, top], [x + size, y], [x, y + depth]], ink);
  for (let col = 0; col < size - 7; col += 7) {
    const yy = top + depth - col * depth / size;
    if ((col / 7 + pattern) % 4 === 0) continue;
    block(ctx, x + col + 2, yy + Math.min(8, rise * .28), 4, Math.min(10, rise * .39), accent);
  }
}

function platform(ctx, x, y, size) {
  const wide = size * 2.4;
  const front = size * .46;
  shape(ctx, [[x - wide, y], [x, y - front], [x + wide, y], [x, y + front]], "#a5b5a2");
  shape(ctx, [[x - wide, y], [x, y + front], [x, y + front + 10], [x - wide, y + 10]], "#587b6e");
  shape(ctx, [[x, y + front], [x + wide, y], [x + wide, y + 10], [x, y + front + 10]], "#34554c");
  for (let i = -6; i <= 6; i++) glyph(ctx, i % 2 ? "·" : "=", x + i * size / 4, y + Math.abs(i) * 2 - 7, "#537365");
}

let workshopTexture;
const districtTextures = new Map();

function workshopTile() {
  if (workshopTexture) return workshopTexture;
  workshopTexture = document.createElement("canvas");
  workshopTexture.width = 425;
  workshopTexture.height = 285;
  const ctx = workshopTexture.getContext("2d");
  ctx.translate(-320, -205);
  ctx.font = "600 12px ui-monospace, monospace";
  ctx.textBaseline = "top";
  workshop(ctx);
  return workshopTexture;
}

function districtTile(index) {
  if (districtTextures.has(index)) return districtTextures.get(index);
  const texture = document.createElement("canvas");
  texture.width = 360;
  texture.height = 245;
  const ctx = texture.getContext("2d");
  ctx.translate(180, 215);
  ctx.font = "600 12px ui-monospace, monospace";
  ctx.textBaseline = "top";

  platform(ctx, 0, -20, 65);
  if (index === 1) {
    sculpt(ctx, -58, -25, 38, 53, amber, 1);
    sculpt(ctx, 19, -37, 64, 92, mint, 3);
    sculpt(ctx, 42, -132, 22, 19, amber, 1);
  } else if (index === 2) {
    for (const [x, y, height] of [[-78, -20, 44], [-35, -31, 103], [10, -41, 139], [52, -22, 65], [91, -43, 34]]) {
      sculpt(ctx, x, y, 23, height, mint, height % 4);
      block(ctx, x, y - height - 24, 3, 17, ink);
      block(ctx, x - 1, y - height - 27, 5, 5, amber);
    }
  } else if (index === 3) {
    pine(ctx, -83, -24, 57, ink, "#7c9f84");
    pine(ctx, 83, -30, 73, ink, "#7c9f84");
    pine(ctx, 119, -22, 48, ink, "#7c9f84");
    sculpt(ctx, -13, -34, 43, 37, amber, 3);
    sculpt(ctx, 40, -16, 28, 29, amber, 1);
  } else if (index === 4) {
    for (const [x, y, w] of [[-78, -33, 24], [-37, -57, 35], [27, -34, 43], [80, -31, 24]]) {
      sculpt(ctx, x, y, w, w + 4, amber, w % 4);
    }
    for (let i = -3; i <= 3; i++) block(ctx, i * 24, -2 - Math.abs(i) * 3, 4, 5, amber);
  } else if (index === 5) {
    for (const [x, y] of [[-75, -34], [-34, -54], [49, -54], [89, -31]]) sculpt(ctx, x, y, 19, 30, mint, 2);
    sculpt(ctx, 5, -41, 31, 89, mint, 3);
  } else {
    pine(ctx, -83, -24, 56, ink, "#658d7b");
    sculpt(ctx, -41, -21, 34, 49, amber, 0);
    sculpt(ctx, 35, -31, 51, 61, amber, 3);
    block(ctx, 31, -149, 4, 42, ink);
    shape(ctx, [[35, -149], [63, -146], [35, -132]], amber);
  }
  districtTextures.set(index, texture);
  return texture;
}

function site(ctx, index, x, y, size, time, opacity) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.globalAlpha = opacity;
  if (index === 0) {
    ctx.translate(-535, -459);
    ctx.drawImage(workshopTile(), 320, 205);
    if (opacity > .98) drawWorkshopActivity(ctx, time);
  } else {
    ctx.drawImage(districtTile(index), -180, -215);
  }
  if (index === 5) {
    for (let i = 0; i < 26; i++) {
      const angle = i * Math.PI / 13 + time * .15;
      const xx = 5 + Math.cos(angle) * 64;
      const yy = -148 + Math.sin(angle) * 18;
      glyph(ctx, i % 4 ? "·" : "+", Math.round(xx), Math.round(yy), i % 4 ? "#477865" : "#ad704e");
    }
  }
  ctx.restore();
}

function travelers(ctx, time, camera, view, width, height) {
  const interval = 211;
  for (let lane = 0; lane < 2; lane++) {
    const travel = time * (lane ? -20 : 25) + camera * (.73 + lane * .13) + view;
    const start = Math.floor((travel - 52) / interval);
    const end = Math.ceil((travel + width + 52) / interval);
    for (let index = start; index < end; index++) {
      const seed = hash(index, lane, 102);
      if (seed < .24) continue;
      const position = index * interval + seed * 120;
      const x = Math.round(position - travel);
      const arc = Math.sin(position / 273 + lane * .9 + time * (lane ? .27 : -.30)) * height * .028;
      const y = Math.round(height * (lane ? .905 : .82) + arc + Math.sin(time * 2.4 + seed * 18) * 3);
      if (seed < .55) {
        block(ctx, x - 7, y, 12, 4, "#628777");
        block(ctx, x - 2, y - 8, 5, 8, amber);
        block(ctx, x - 1, y - 12, 4, 4, ink);
        block(ctx, x - 3 + Math.round(time * 7) % 3, y, 3, 4, "#c38a64");
      } else {
        sculpt(ctx, x, y - 7, 9, 9, seed < .78 ? mint : amber);
      }
      for (let i = 1; i <= 3; i++) {
        ctx.globalAlpha = .57 / i;
        glyph(ctx, "·", x + (lane ? -1 : 1) * (9 + i * 12), y - 5 + i % 2, mint);
      }
      ctx.globalAlpha = 1;
    }
  }
}

function dispatch(ctx, time, camera, view, width, height) {
  const epoch = Math.floor(time / 11);
  const age = (time % 11) / 11;
  const shift = camera * .17 + view;
  const first = Math.floor((shift - 100) / mapWidth);
  const last = Math.ceil((shift + width + 100) / mapWidth);
  ctx.globalAlpha = Math.sin(age * Math.PI) * .68;
  for (let region = first; region < last; region++) {
    const origin = (region + .48 + hash(epoch, region, 87) * .41) * mapWidth - shift;
    const y = (.29 + hash(epoch, region, 81) * .18) * height;
    const color = hash(epoch, region, 92) > .6 ? "#a46c4b" : "#698b7a";
    for (let i = 0; i < 8; i++) {
      const x = origin - 100 * age + i * 9;
      glyph(ctx, i === 0 ? "+" : i === 2 ? ":" : "·", Math.round(x), Math.round(y + 22 * age - i * 2), color);
    }
  }
  ctx.globalAlpha = 1;
}

function settlementRows(plots, width, levelWork) {
  const rows = [];
  for (const plot of plots) {
    const level = levelWork && plot.step?.section.id === "design";
    let row = rows.find(([first]) => first.step === plot.step && (level || Math.abs(first.top - plot.top) < 16));
    if (!row) rows.push(row = []);
    row.push(plot);
  }
  return rows.map(plots => {
    const row = plots.sort((a, b) => a.x - b.x);
    const first = row[0];
    const last = row.at(-1);
    return {
      row,
      left: first.x - first.scale * 128,
      right: last.x + last.scale * 128,
      level: levelWork && first.step?.section.id === "design",
      visibility: clamp((first.clip?.[1] ?? width) / (width * .24), 0, 1),
    };
  });
}

function settlementElevation(plots, offset, width, height, lift, shoulder, levelWork) {
  const rows = settlementRows(plots, width, levelWork);
  // Each settlement sits on a broad hillside rather than its own peak: the
  // ground holds its height out to the nearer screen edge and eases down over
  // most of the view on the other side, so neighbouring sections read as one
  // rolling landscape.
  const slope = Math.max(shoulder, width * .9);
  const edgeHold = width * .34;
  return worldX => {
    const x = worldX - offset;
    const native = relief(worldX, terrain[2], 2, height, lift);
    const roll = Math.sin(worldX / 157) * 13 + Math.sin(worldX / 62) * 5 +
      (hash(Math.floor(worldX / (step * 3)), 0, 40) - .5) * step;
    let crest = native;
    for (const {row, left, right, visibility, level} of rows) {
      const leftReach = slope * (1 + 3 * clamp(1 - left / edgeHold, 0, 1));
      const rightReach = slope * (1 + 3 * clamp(1 - (width - right) / edgeHold, 0, 1));
      const outside = Math.max((left - x) / leftReach, (x - right) / rightReach, 0) * shoulder;
      if (outside >= shoulder || visibility === 0) continue;
      let index = 0;
      while (index + 1 < row.length && x >= row[index + 1].x) index++;
      const from = row[index];
      const to = row[index + 1] ?? from;
      const fraction = to === from ? 0 : clamp((x - from.x) / (to.x - from.x), 0, 1);
      const foot = from.y + (to.y - from.y) * fraction;
      const scale = level ? from.scale + (to.scale - from.scale) * fraction : from.scale;
      const grade = foot - 12 * scale - step;
      const weight = (1 - outside / shoulder) * visibility;
      const blend = weight * weight * (3 - 2 * weight);
      const planted = Math.max(height * .28, Math.min(foot - step * .5, grade + roll * (level ? .5 : 1)));
      crest = Math.min(crest, native + (planted - native) * blend);
    }
    return floorTo(crest, step);
  };
}

function makeScene(ctx, pixelWidth, pixelHeight, viewportWidth, viewportHeight, path, home, routeAnchor, sites, story) {
  const compact = viewportWidth <= 650;
  const panoramic = viewportWidth >= 1700 && viewportWidth >= viewportHeight * 2;
  const height = compact ? 880 : 760;
  const width = height * pixelWidth / pixelHeight;
  const scale = pixelHeight / height;
  const cut = new Map();
  const tileLimit = Math.max(30, terrain.length * (Math.ceil(width / tileWidth) + 3));
  const sky = new Map();
  const rail = Math.min(viewportWidth * .88, clamp(viewportWidth * .74, 1536, 2080));
  const focus = panoramic ? .5 + Math.min(.18, rail * .31 / viewportWidth) : compact ? .58 : .72;
  const view = landmarkOrigin - width * focus;
  const districtWidth = panoramic ? width * rail / viewportWidth * 1.08 : width;
  const size = compact ? clamp(width / 620, .56, .77) : clamp(districtWidth / 1190, .89, panoramic ? 1.24 : 1.44);
  const rise = panoramic ? height * clamp((viewportHeight - 920) * .00023, 0, .12) : 0;
  const elevations = [.32, .61, .96, 1.04].map(depth => depth * rise);
  const connectedRoute = home || path === "work" || path === "games";
  const levelWork = home && viewportWidth >= 1120;
  const settlementReach = Math.min(610, Math.max(width * .31, height * .46));
  let mist;
  if (viewportWidth <= 760) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    mist = ctx.createLinearGradient(0, 0, 0, height);
    mist.addColorStop(0, "#eae9da28");
    mist.addColorStop(.36, "#eae9da42");
    mist.addColorStop(.56, "#eae9dab7");
    mist.addColorStop(.72, "#eae9dad4");
    mist.addColorStop(1, "#eae9dade");
  }
  let valleyMist;
  if (story && !mist) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    valleyMist = ctx.createLinearGradient(0, 0, 0, height);
    valleyMist.addColorStop(0, "#eae9da00");
    valleyMist.addColorStop(.42, "#eae9da22");
    valleyMist.addColorStop(.63, "#eae9da9c");
    valleyMist.addColorStop(.83, "#eae9da97");
    valleyMist.addColorStop(1, "#eae9da29");
  }

  return (progress, time, moving, scroll = scrollY) => {
    const storyFrame = story?.render(scroll);
    const trackTravel = sites?.trackTravel(scroll, viewportHeight, storyFrame) ?? 0;
    const homeStory = home && storyFrame;
    const connectedFrame = connectedRoute && storyFrame;
    const storyPan = connectedFrame || storyFrame?.entered;
    const groundTravel = trackTravel + (storyPan ? storyFrame.x : 0);
    const base = storyPan ? routeAnchor : progress;
    const groundScale = width / (viewportWidth * terrain[2].speed);
    // Work and Play begin at the same map coordinates as their matching sections of Home.
    const origin = connectedFrame ? routeAnchor * viewportWidth * groundScale : base * chapterStride;
    const world = origin + groundTravel * groundScale;
    const chapter = Math.floor(progress);
    const transition = progress - chapter;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.font = "600 12px ui-monospace, monospace";
    ctx.textBaseline = "top";
    const skyColor = colorBetween(skies[chapter], skies[Math.min(chapter + 1, skies.length - 1)], transition);
    if (skyColor !== shownSky) document.body.style.setProperty("--route-sky", shownSky = skyColor);
    block(ctx, 0, 0, width, height, skyColor);
    cloudsInView(ctx, sky, time, world, view, width, height, compact);
    crescent(ctx, Math.round(mapWidth * .815 - world * .07 - view),
      Math.round(height * (compact ? .54 : connectedFrame ? .132 : .25)));
    dispatch(ctx, time, world, view, width, height);
    const groundOffset = Math.round(world * terrain[2].speed + view);
    const buildings = sites?.project({
      cameraOffset: groundOffset, stride: chapterStride, view, width, height, speed: terrain[2].speed,
      relief: x => relief(x, terrain[2], 2, height, elevations[2]), moving, scroll, story, storyFrame,
      groundReach: connectedFrame ? settlementReach : 0,
    }) || [];

    terrain.forEach((layer, index) => {
      const offset = Math.round(world * layer.speed + view);
      const first = Math.floor(offset / tileWidth);
      const end = Math.ceil((offset + width) / tileWidth);
      const lift = elevations[index] + (connectedFrame && index === 2 ? height * .048 : 0);
      const elevation = index === 2 && connectedRoute
        ? settlementElevation(buildings, offset, width, height, lift, settlementReach, levelWork) : null;
      for (let tile = first; tile < end; tile++) {
        const profile = elevation && Array.from({length: (tileWidth + 2 * tileMargin) / step + 1},
          (_, i) => elevation(tile * tileWidth - tileMargin + i * step));
        const {ground, top} = tileFor(cut, index, tile, height, lift, tileLimit, profile);
        ctx.drawImage(ground, tile * tileWidth - offset, top);
      }
      if (index !== 2) return;
      if (storyPan) return;
      for (let current = 0; current <= lastChapter; current++) {
        const x = current * chapterStride + landmarkOrigin - world - view;
        if (x < -220 || x > width + 220) continue;
        const alters = current ? Math.sin(current * 1.28) * height * .028 : 0;
        const ground = height * (compact ? .75 : .798) + alters - elevations[2];
        let opacity = panoramic
          ? clamp((1 - Math.abs(current - progress)) / .46, 0, 1) *
            clamp((Math.min(x, width - x) - size * 65) / (size * 145), 0, 1)
          : 1;
        for (const building of buildings) {
          const combined = size + building.scale;
          const distance = Math.max(Math.abs(building.x - x) / (130 * combined), Math.abs(building.y - ground) / (100 * combined));
          const clearance = clamp((distance - .72) / .46, 0, 1);
          opacity = Math.min(opacity, 1 - (1 - clearance) * building.opacity);
        }
        if (opacity > 0) site(ctx, current, x, ground, size, time, opacity);
      }
    });
    if (!connectedRoute) sites?.paintGround(ctx, buildings, groundOffset);
    const atmosphere = mist || (storyPan && valleyMist);
    if (atmosphere) {
      travelers(ctx, time, world, view, width, height);
      const clearing = connectedFrame && !home ? clamp(storyFrame.x / (storyFrame.width * .66), 0, 1) : 0;
      const reveal = homeStory ? clamp(storyFrame.x / (storyFrame.width * .34), 0, 1)
        : connectedFrame ? .58 + clearing * .42
        : home ? clamp((scroll - viewportHeight * .06) / (viewportHeight * .40), 0, 1) : 1;
      ctx.globalAlpha = reveal * reveal * (3 - 2 * reveal);
      block(ctx, 0, 0, width, height, atmosphere);
      ctx.globalAlpha = 1;
    }
    if (homeStory) {
      const projection = viewportWidth / width;
      const x = width * focus - storyFrame.x / projection;
      if (x >= -215 * size && x <= width + 215 * size) {
        const y = height * (compact ? .75 : .798) - elevations[2] + storyFrame.pinTop / projection;
        site(ctx, 0, x, y, size, time, 1);
      }
    }
    sites?.paintBuildings(ctx, buildings, time, connectedRoute);
    if (!atmosphere) travelers(ctx, time, world, view, width, height);
  };
}

export function mountJourney(canvas, {chapter, route = document.body.dataset.route || location.pathname, offset = 0} = {}) {
  if (mounted.has(canvas)) return;
  const ctx = canvas.getContext("2d", {alpha: false});
  if (!ctx) return;
  mounted.add(canvas);

  const path = normalizePath(location.pathname);
  const baseChapter = typeof chapter === "number" ? chapter : chapterNames.indexOf(chapter);
  const fallback = chapterNames.indexOf(chapterForRoute(route));
  const routeChapter = Number.isFinite(baseChapter) && baseChapter >= 0 ? baseChapter : fallback;
  const routeOffset = Number.isFinite(offset) ? clamp(offset, -.3, .3) : 0;
  const routeAnchor = clamp(routeChapter + routeOffset, 0, lastChapter);
  const home = chapter === undefined && normalizePath(route) === "home";
  const chapters = home ? chapterNames.flatMap((name, index) => {
    const element = document.querySelector(`[data-landscape-chapter="${name}"]`);
    return element ? [{element, index}] : [];
  }) : [];
  const recent = readPose();
  const historyNavigation = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  const source = recent?.path === sourcePath() || historyNavigation ? recent : null;

  let marks = [];
  let paint;
  let progress = routeAnchor;
  let time = phaseOf(recent);
  let entrance;
  let visible = false;
  let timer = 0;
  let frame = 0;
  let lastTime = 0;
  let moving = false;
  let stillFrame = 0;
  let scrollUntil = 0;
  let scrollRange = 1;
  const main = document.querySelector("main");
  const story = mountWorldStory(main, path, motionAllowed, refreshStory);
  const sites = mountBuildingSites(canvas, pageProgress, refreshSites);

  function refreshStory() {
    measure();
    sites?.refreshLayout();
    refreshSites();
  }

  function phaseOf(pose) {
    const travel = pose?.animated && motionAllowed() ? Math.min(pose.age / 1000, .7) : 0;
    return (pose?.clock ?? 0) + travel;
  }

  function pageProgress(scroll = scrollY) {
    const storyChapter = story?.chapter(scroll);
    if (storyChapter != null) return storyChapter;
    if (!marks.length) {
      const distance = clamp(scroll / scrollRange, 0, 1) * (sites ? .51 : .23);
      return clamp(routeAnchor + (routeAnchor > lastChapter - .22 ? -distance : distance), 0, lastChapter);
    }
    let index = 0;
    while (index + 1 < marks.length && scroll >= marks[index + 1].top) index++;
    const start = marks[index];
    const end = marks[index + 1];
    if (!end) return start.index;
    const fraction = clamp((scroll - start.top) / Math.max(1, end.top - start.top), 0, 1);
    return start.index + (end.index - start.index) * fraction;
  }

  function initialTarget() {
    if (home && location.hash && scrollY < 1) {
      try {
        const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        const chapter = target?.closest("[data-landscape-chapter]")?.dataset.landscapeChapter;
        const index = chapterNames.indexOf(chapter);
        if (index >= 0) return index;
      } catch { /* Invalid hash escapes leave the current scroll position in control. */ }
    }
    return pageProgress();
  }

  function measure() {
    const top = scrollY;
    scrollRange = Math.max(innerHeight * 2.75, sites ? document.documentElement.scrollHeight - innerHeight : 0, 1);
    marks = chapters.map(({element, index}) => ({
      index,
      top: element.getBoundingClientRect().top + top + innerHeight * (index === 0 ? .6 : .06)
    }));
  }

  function arrive(pose, target) {
    entrance = undefined;
    progress = target;
    if (!pose || pose.path === path || pose.age > 30000 || !motionAllowed()) return;
    const distance = Math.abs(pose.progress - target);
    if (distance < .015) return;
    progress = pose.progress;
    entrance = {from: progress, elapsed: 0, duration: Math.min(1.25, .62 + distance * .14),
      drift: distance > 1.6 ? Math.sign(target - progress) : 0};
  }

  function rememberOpening() {
    if (!entrance?.drift || entrance.snapshot) return;
    const still = document.createElement("canvas");
    still.width = canvas.width;
    still.height = canvas.height;
    const copy = still.getContext("2d", {alpha: false});
    if (!copy) return;
    copy.drawImage(canvas, 0, 0);
    entrance.snapshot = still;
  }

  function savePose() {
    if (!paint) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({path, progress, clock: time, stamp: Date.now(),
        animated: visible && motionAllowed()}));
    } catch { /* The landscape works when session storage is unavailable. */ }
  }

  function fit() {
    const {width, height} = canvas.getBoundingClientRect();
    if (!(width && height)) return;
    story?.measure();
    measure();
    const compact = width <= 650;
    const pixelLimit = compact ? 520000 : 2000000;
    const scale = Math.min(devicePixelRatio || 1, compact ? 1.25 : 1.5, Math.sqrt(pixelLimit / (width * height)));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    sites?.refreshLayout();
    if (paint && canvas.width === w && canvas.height === h) {
      return;
    }
    if (!paint) arrive(source, initialTarget());
    canvas.width = w;
    canvas.height = h;
    paint = makeScene(ctx, w, h, width, height, path, home, routeAnchor, sites, story);
    paint(progress, time, motionAllowed());
    if (sites) {
      measure();
      sites.refreshLayout();
    }
    rememberOpening();
    canvas.setAttribute("data-voxel-ready", "");
  }

  function request() {
    if (frame || !moving) return;
    window.clearTimeout(timer);
    timer = 0;
    frame = requestAnimationFrame(render);
  }

  function refreshSites() {
    if (!sites || !paint || document.hidden) return;
    if (moving) {
      request();
      return;
    }
    if (stillFrame) return;
    stillFrame = requestAnimationFrame(() => {
      stillFrame = 0;
      if (moving || document.hidden) return;
      paint(progress, time, motionAllowed());
    });
  }

  function render(now) {
    frame = 0;
    if (!moving || document.hidden || !paint) return;
    const interval = now - lastTime;
    if (interval < 10) {
      request();
      return;
    }
    const dt = Math.min(interval / 1000, .10);
    lastTime = now;
    time += dt;
    const scroll = scrollY;
    const target = pageProgress(scroll);
    const distance = target - progress;
    if (entrance) {
      entrance.elapsed += dt;
      const fraction = Math.min(1, entrance.elapsed / entrance.duration);
      const ease = fraction * fraction * (3 - 2 * fraction);
      if (entrance.snapshot) {
        const drawing = clamp(target - entrance.drift * .3 * (1 - ease), 0, lastChapter);
        progress = ease < .5 ? entrance.from : drawing;
        paint(drawing, time, true, scroll);
        ctx.resetTransform();
        ctx.globalAlpha = 1 - ease;
        const width = canvas.width;
        const height = canvas.height;
        const shift = entrance.drift * width * .035 * ease;
        ctx.drawImage(entrance.snapshot, -shift, 0, width, height);
        ctx.globalAlpha = 1;
      } else {
        progress = entrance.from + (target - entrance.from) * ease;
        paint(progress, time, true, scroll);
      }
      if (fraction === 1) entrance = undefined;
    } else {
      progress = Math.abs(distance) < .00035 ? target : progress + distance * (1 - Math.exp(-dt * 17));
      paint(progress, time, true, scroll);
    }
    if (entrance || now < scrollUntil || Math.abs(target - progress) > .00035) request();
    else timer = window.setTimeout(request, 38);
  }

  function stop() {
    moving = false;
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(stillFrame);
    frame = 0;
    stillFrame = 0;
    timer = 0;
  }

  function sync() {
    if (story?.sync()) refreshStory();
    const next = visible && !document.hidden && motionAllowed();
    if (!next) {
      stop();
      refreshSites();
      return;
    }
    if (moving) return;
    moving = true;
    lastTime = performance.now();
    request();
  }

  fit();
  if ("ResizeObserver" in window) {
    const changes = new ResizeObserver(fit);
    changes.observe(canvas);
    chapters.forEach(({element}) => changes.observe(element));
    if (sites && main) changes.observe(main);
  }
  if ("IntersectionObserver" in window) {
    const region = canvas.closest("main") || document.querySelector("main") || canvas;
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(region);
  } else {
    visible = true;
    sync();
  }
  // As the footer arrives, the landscape rides up with it, so the valley meets
  // the dark ground of the footer instead of leaving an empty band of sky.
  const landscape = canvas.closest(".route-landscape, .landscape-backdrop");
  const footer = document.querySelector("body > .site-footer");
  let docked = 0;
  function dock() {
    if (!landscape || !footer) return;
    const shift = Math.min(0, Math.round(footer.getBoundingClientRect().top - innerHeight));
    if (shift === docked) return;
    docked = shift;
    landscape.style.transform = shift ? `translate3d(0, ${shift}px, 0)` : "";
  }
  dock();
  addEventListener("resize", () => { fit(); dock(); }, {passive: true});
  addEventListener("scroll", () => {
    dock();
    if (moving) {
      scrollUntil = performance.now() + 120;
      request();
    } else refreshSites();
  }, {passive: true});
  addEventListener("voxelbox-motion-change", sync);
  addEventListener("storage", sync);
  addEventListener("pagehide", () => { savePose(); stop(); });
  addEventListener("pageshow", event => {
    if (event.persisted && paint) {
      const record = readPose();
      time = Math.max(time, phaseOf(record));
      measure();
      sites?.refreshLayout();
      arrive(record, initialTarget());
      paint(progress, time, motionAllowed());
      rememberOpening();
    }
    sync();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) savePose();
    sync();
  });
  reduced.addEventListener("change", sync);
}

document.querySelectorAll("canvas[data-voxel-journey]").forEach(canvas => mountJourney(canvas, {
  chapter: canvas.dataset.voxelJourney || undefined,
  offset: Number(canvas.dataset.voxelJourneyOffset || 0)
}));
