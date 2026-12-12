const sceneWidth = 960;
const sceneHeight = 548;
const paper = "#ebe9dd";
const ink = "#152327";
const mint = "#8cdec3";
const amber = "#f5aa72";
const cell = 9;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const mounted = new WeakSet();

function noise(x, y, seed) {
  const mixed = Math.imul(x + seed, 374761393) + Math.imul(y - seed, 668265263);
  return ((Math.imul(mixed ^ (mixed >>> 13), 1274126177) >>> 0) / 4294967296);
}

function pixel(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, size, size);
}

function glyph(ctx, text, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function polygon(ctx, points, color) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  points.slice(1).forEach(point => ctx.lineTo(...point));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function hatch(ctx, points, base, highlight, marks, density, seed) {
  ctx.save();
  polygon(ctx, points, base);
  ctx.clip();
  const xs = points.map(point => point[0]);
  const ys = points.map(point => point[1]);
  for (let y = Math.min(...ys); y < Math.max(...ys); y += cell) {
    for (let x = Math.min(...xs); x < Math.max(...xs); x += cell) {
      const shade = noise(x, y, seed);
      if (shade < density) glyph(ctx, marks[Math.floor(shade * 100) % marks.length], x, y, highlight);
    }
  }
  ctx.restore();
}

function moon(ctx, x, y) {
  const step = 5;
  for (let row = -6; row <= 6; row++) {
    for (let col = -6; col <= 6; col++) {
      if ((row * row + col * col) > 39) continue;
      if ((row + 2) ** 2 + (col - 3) ** 2 < 33) continue;
      pixel(ctx, x + col * step, y + row * step, step, row > 1 ? "#cf885b" : "#a86242");
    }
  }
}

function makeCloud(centerX, centerY, width, seed, speed, travel) {
  const marks = ".·-~:='";
  const texture = [];
  for (let x = -width; x <= width; x += cell) {
    for (let y = -30; y <= 18; y += cell) {
      const swell = (x / width) ** 2 + (y / (y < 0 ? 30 : 19)) ** 2;
      const shade = noise(x, y, seed);
      if (swell + shade * .85 > 1.1 || shade < .15) continue;
      texture.push({x: centerX + x, y: centerY + y, mark: marks[Math.floor(shade * 100) % marks.length],
        color: y > 0 ? "#76867d" : "#989f94"});
    }
  }
  return {texture, speed, travel};
}

const clouds = [
  makeCloud(113, 157, 104, 81, .28, 48),
  makeCloud(309, 98, 107, 65, -.24, 46),
  makeCloud(705, 192, 148, 46, .22, 56),
  makeCloud(911, 107, 121, 97, -.27, 44)
];

const terrainLayers = [
  {
    seed: 11, baseline: 297, amplitude: 49, phase: .3, fill: null,
    start: "...:~-", end: "::+~-=", edge: "#7a8782", shadow: "#9aa59a", length: 93
  },
  {
    seed: 49, baseline: 337, amplitude: 52, phase: 1.9, fill: "#bac4b4",
    start: ".-/+×:", end: "/×|:=+", edge: "#395450", shadow: "#55706a", length: 125
  },
  {
    seed: 82, baseline: 412, amplitude: 46, phase: 4.2, fill: "#64837a",
    start: "/+×#·|", end: "#×%=:;", edge: ink, shadow: "#263f3e", length: 91
  },
  {
    seed: 104, baseline: 476, amplitude: 46, phase: 1.9, fill: ink,
    start: "/×#%+|", end: ".:·'-=", edge: "#263e3d", shadow: "#587873", length: 85
  }
];

function ridge(ctx, layer) {
  for (let x = 0; x < sceneWidth; x += cell) {
    const column = x / cell;
    const offset = (Math.sin(x / 95 + layer.phase) + Math.sin(x / 43 - layer.phase) * .38) * layer.amplitude;
    const steps = noise(Math.floor(column / 3), 0, layer.seed) * 15;
    const edge = Math.round((layer.baseline + offset - steps) / cell) * cell;
    if (layer.fill) {
      ctx.fillStyle = layer.fill;
      ctx.fillRect(x, edge + cell, cell, sceneHeight - edge);
    }
    const maximum = Math.min(edge + layer.length, sceneHeight + cell);
    for (let y = edge; y < maximum; y += cell) {
      const shade = noise(column, y / cell, layer.seed);
      if (shade < .2) continue;
      const marks = y < edge + cell * 3 ? layer.start : layer.end;
      const color = y < edge + cell * 2 ? layer.edge : layer.shadow;
      glyph(ctx, marks[Math.floor(shade * 100) % marks.length], x, y - 3, color);
    }
  }
}

function pine(ctx, x, base, height, color, lit) {
  const step = 4;
  const tiers = Math.floor(height / step);
  for (let row = 0; row < tiers; row++) {
    const y = base - height + row * step;
    const spread = Math.max(0, Math.floor(row * .3) - (row % 5 === 0 ? 1 : 0));
    for (let col = -spread; col <= spread; col++) {
      const shade = noise(x + col, y, 29);
      if (shade < .16 && row > 2) continue;
      pixel(ctx, x + step * col, y, step, col < 0 && shade > .65 ? lit : color);
    }
  }
  for (let y = base; y < base + 12; y += step) pixel(ctx, x, y, step, color);
}

export function workshop(ctx) {
  hatch(ctx, [[335, 401], [532, 338], [722, 400], [542, 466]], "#a9b6a3", "#4d6b62", "/:·=+", .59, 13);
  hatch(ctx, [[335, 401], [542, 466], [542, 483], [335, 419]], "#3a5b54", "#7d9988", "×/-_", .46, 25);
  hatch(ctx, [[542, 466], [722, 400], [722, 418], [542, 483]], "#263f3e", "#628578", "#×:;", .51, 37);

  for (let step = 0; step < 16; step++) {
    ctx.fillStyle = step % 2 ? "#b6c4b1" : "#8ca493";
    ctx.fillRect(389 + step * 6, 424 - step * 2, 15, 3);
  }

  const roofLeft = [406, 284];
  const roofBack = [520, 241];
  const roofRight = [638, 280];
  const roofFront = [523, 325];
  const baseLeft = [406, 377];
  const baseRight = [638, 374];
  const baseFront = [523, 419];
  hatch(ctx, [roofLeft, roofFront, baseFront, baseLeft], "#294840", "#638979", "·:|×+", .64, 31);
  hatch(ctx, [roofFront, roofRight, baseRight, baseFront], ink, "#42695b", "-+|:×", .7, 55);
  hatch(ctx, [roofLeft, roofBack, roofRight, roofFront], "#427267", "#78aa94", "×+/-·", .79, 73);
  polygon(ctx, [[406, 284], [523, 325], [638, 280], [638, 290], [523, 335], [406, 294]], "#679884");
  polygon(ctx, [[408, 283], [520, 242], [636, 280], [523, 323]], "#527f70");

  hatch(ctx, [[441, 281], [519, 252], [605, 280], [524, 310]], "#285650", "#6c9d87", "·:/+=", .86, 47);
  polygon(ctx, [[442, 281], [518, 253], [525, 255], [448, 283]], mint);
  polygon(ctx, [[447, 282], [524, 308], [599, 280], [605, 282], [524, 312], [441, 284]], "#74b5a0");

  polygon(ctx, [[429, 315], [501, 340], [501, 381], [429, 356]], "#19332f");
  for (let index = 0; index < 6; index++) {
    const x = 435 + index * 10;
    const y = 324 + Math.round(index * 3.5);
    ctx.fillStyle = index % 2 ? "#507e70" : "#6ea68c";
    ctx.fillRect(x, y, 3, 25);
  }
  polygon(ctx, [[431, 351], [499, 375], [499, 380], [431, 356]], "#78aa94");

  polygon(ctx, [[545, 343], [619, 314], [619, 362], [545, 391]], "#0e1b1a");
  polygon(ctx, [[552, 347], [612, 323], [612, 356], [552, 380]], "#803f30");
  for (let index = 0; index < 12; index++) {
    const x = 552 + index * 5;
    const y = 347 - index * 2;
    ctx.fillStyle = index % 4 === 0 ? "#ab6247" : amber;
    ctx.fillRect(x, y, 5, 30);
    ctx.fillStyle = index % 4 === 0 ? "#613b32" : "#e38e5c";
    ctx.fillRect(x, y + 14, 5, 3);
  }
  polygon(ctx, [[550, 378], [613, 353], [621, 358], [552, 385]], "#ca815a");

  hatch(ctx, [[629, 386], [653, 376], [671, 382], [648, 392]], "#548777", "#94c5ad", "++·/", .62, 51);
  polygon(ctx, [[629, 386], [648, 392], [648, 416], [629, 410]], "#356154");
  polygon(ctx, [[648, 392], [671, 382], [671, 406], [648, 416]], "#203b36");
  pixel(ctx, 657, 397, 5, mint);

  ctx.fillStyle = "#243c36";
  ctx.fillRect(579, 213, 5, 62);
  ctx.fillRect(581, 228, 23, 3);
  ctx.fillRect(593, 221, 3, 14);
  pixel(ctx, 578, 211, 7, "#a15e44");
}

function drawLandscape(ctx) {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, sceneWidth, sceneHeight);
  ctx.font = "600 12px ui-monospace, monospace";
  ctx.textBaseline = "top";

  moon(ctx, 761, 117);

  for (let i = 0; i < 69; i++) {
    const x = Math.round(noise(i, 0, 10) * sceneWidth / cell) * cell;
    const y = Math.round(noise(i, 0, 16) * 245 / cell) * cell + 8;
    glyph(ctx, i % 9 === 0 ? "+" : "·", x, y, i % 9 === 0 ? "#717f78" : "#9da69c");
  }

  terrainLayers.forEach(layer => ridge(ctx, layer));

  hatch(ctx, [[0, 469], [127, 426], [255, 389], [321, 393], [181, 442], [85, 488], [112, 522], [231, 548], [0, 548]],
    "#6f9a8b", "#b9d0bb", "-_=:.·", .78, 28);
  hatch(ctx, [[0, 527], [117, 498], [225, 504], [294, 493], [334, 528], [512, 548], [0, 548]],
    ink, "#4f7067", "-=×#·/", .66, 62);

  for (const [x, y, height] of [[165, 393, 49], [187, 400, 31], [248, 402, 28], [307, 414, 58], [342, 390, 34], [717, 392, 44], [742, 413, 59], [781, 395, 37], [801, 405, 74], [857, 429, 46]]) {
    pine(ctx, x, y, height, "#244440", "#58796e");
  }

  workshop(ctx);

  for (const [x, y, height] of [[15, 495, 63], [68, 515, 52], [107, 506, 87], [152, 526, 61], [263, 523, 34], [785, 507, 54], [828, 520, 88], [879, 515, 64], [924, 488, 85], [948, 521, 53]]) {
    pine(ctx, x, y, height, ink, "#42645b");
  }

  for (const [x, y] of [[386, 423], [477, 431], [507, 443], [691, 413], [715, 394]]) {
    ctx.fillStyle = "#344a42";
    ctx.fillRect(x, y, 3, 7);
    pixel(ctx, x, y - 2, 3, mint);
  }
}

const fireflies = [
  {x: 150, y: 432, spread: 23, speed: .84, offset: 1.2},
  {x: 226, y: 482, spread: 37, speed: .59, offset: 3.1},
  {x: 309, y: 472, spread: 20, speed: .70, offset: 1.8},
  {x: 702, y: 456, spread: 28, speed: .76, offset: 4.1},
  {x: 774, y: 481, spread: 41, speed: .52, offset: 2.2},
  {x: 865, y: 449, spread: 28, speed: .69, offset: 2.7}
];

export function drawWorkshopActivity(ctx, time) {
  for (let column = 0; column < 12; column++) {
    const x = 552 + column * 5;
    const y = 347 - column * 2;
    ctx.globalAlpha = .17 + .6 * Math.max(0, Math.sin(time * 2.1 - column * .65));
    ctx.fillStyle = column % 4 === 0 ? "#a8563d" : "#ffe1a2";
    ctx.fillRect(x, y + 4, 5, 8);
    ctx.fillRect(x, y + 19, 5, 6);
  }

  const ping = (time % 4) / 4;
  const reach = 8 + Math.round(ping * 38);
  ctx.globalAlpha = (1 - ping) * .76;
  pixel(ctx, 579, 211, 6, amber);
  glyph(ctx, "·", 580 - reach, 206 - reach / 2, "#925339");
  glyph(ctx, "·", 580 + reach, 206 - reach / 2, "#925339");
  glyph(ctx, "+", 578, 206 - reach, "#925339");

  const travel = Math.sin(time * .52);
  const x = Math.round(695 + travel * 39);
  const y = Math.round(330 + travel * 13 + Math.sin(time * 1.9) * 7);
  ctx.globalAlpha = .25;
  ctx.fillStyle = ink;
  ctx.fillRect(x - 8, 391 + Math.round(travel * 9), 17, 3);
  ctx.globalAlpha = 1;
  polygon(ctx, [[x - 12, y], [x, y - 6], [x + 12, y], [x, y + 6]], "#609d8a");
  polygon(ctx, [[x - 12, y], [x, y + 6], [x, y + 18], [x - 12, y + 12]], "#2d5e53");
  polygon(ctx, [[x, y + 6], [x + 12, y], [x + 12, y + 12], [x, y + 18]], ink);
  pixel(ctx, x + 5, y + 7, 4, mint);
  glyph(ctx, "·", x - 2, y + 16 + Math.round(time * 7) % 6, "#c17b4e");
}

function paintWorkshop(ctx, w, h) {
  const backdrop = document.createElement("canvas");
  backdrop.width = w;
  backdrop.height = h;
  const base = backdrop.getContext("2d", {alpha: false});
  const scale = Math.max(w / sceneWidth, h / sceneHeight);
  const left = (w - sceneWidth * scale) / 2;
  const top = (h - sceneHeight * scale) / 2;
  base.setTransform(scale, 0, 0, scale, left, top);
  drawLandscape(base);

  return time => {
    ctx.resetTransform();
    ctx.drawImage(backdrop, 0, 0);
    ctx.setTransform(scale, 0, 0, scale, left, top);
    ctx.font = "600 12px ui-monospace, monospace";
    ctx.textBaseline = "top";

    for (const {texture, speed, travel} of clouds) {
      const offset = Math.round(Math.sin(time * speed) * travel);
      for (const dot of texture) glyph(ctx, dot.mark, dot.x + offset, dot.y, dot.color);
    }
    drawWorkshopActivity(ctx, time);

    for (const {x, y, spread, speed, offset} of fireflies) {
      const angle = time * speed + offset;
      ctx.globalAlpha = .5 + Math.sin(angle * 1.7) * .36;
      const xx = Math.round(x + Math.sin(angle) * spread);
      const yy = Math.round(y + Math.cos(angle * 1.1) * 10);
      glyph(ctx, offset > 3 ? "·" : "+", xx, yy, mint);
    }
    for (let index = 0; index < 13; index++) {
      const phase = (time * (12 + index % 5) + index * 17) % 33;
      const x = 9 + index * 13 + Math.round(phase);
      const y = 469 - index * 4 + (index % 3) * 8;
      ctx.globalAlpha = .45 * Math.sin(phase / 33 * Math.PI);
      glyph(ctx, "=", x, y, mint);
    }
    ctx.globalAlpha = 1;
  };
}

function ambientPainter(ctx, w, h, ratio, tone) {
  const width = w / ratio;
  const height = h / ratio;
  const step = Math.min(11, Math.max(6, Math.round(width / 46)));
  const color = tone === "light" ? "#224c40" : mint;
  const marks = "·.:-+=×#/";
  const columns = Math.ceil(width / step);
  const rows = Math.ceil(height / step);

  return time => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = `600 ${step}px ui-monospace, monospace`;
    ctx.textBaseline = "top";
    ctx.fillStyle = color;

    for (let col = 0; col < columns; col++) {
      const progress = col / columns;
      const x = step * col;
      const curve = Math.sin(progress * 10 - time * .5) * 1.7 + Math.sin(progress * 22 + time * .25);
      const ridge = Math.round(rows * (.66 - progress * .28) + curve + noise(col, 0, 17) * 2);
      for (let row = Math.max(0, ridge - 2); row < rows; row++) {
        const texture = noise(col, row, 71);
        const depth = row - ridge;
        if (texture < .58 - progress * .31 || (depth < 0 && texture < .83)) continue;
        const shade = Math.sin(col * .34 - row * .49 - time * 2.2);
        ctx.globalAlpha = progress * (.31 + (depth < 2 ? .37 : .16) + shade * .15);
        ctx.fillText(marks[Math.floor(texture * 100) % marks.length], x, row * step);
      }
    }

    for (let i = 0; i < 14; i++) {
      const progress = .35 + noise(i, 9, 74) * .65;
      const x = progress * width + Math.sin(time * .44 + i) * step * 3;
      const y = height * (.11 + noise(i, 8, 12) * .33) + Math.cos(time * .8 + i) * step;
      ctx.globalAlpha = progress * (.38 + Math.sin(time + i) * .23);
      ctx.fillText(i % 3 ? "·" : "+", Math.round(x), Math.round(y));
    }
    ctx.globalAlpha = 1;
  };
}

function motionAllowed() {
  if (document.hidden || reduced.matches || document.body.hasAttribute("data-glass-paused")) return false;
  try { return localStorage.getItem("voxelbox-glass-motion") !== "paused"; }
  catch { return true; }
}

function mount(canvas, painter, interval, alpha) {
  if (mounted.has(canvas)) return;
  const ctx = canvas.getContext("2d", {alpha});
  if (!ctx) return;
  mounted.add(canvas);

  let inView = false;
  let playing = false;
  let timer = 0;
  let lastFrame = 0;
  let time = 0;
  let paint;

  function pulse() {
    timer = 0;
    if (!playing || document.hidden) return;
    const now = performance.now();
    time += Math.min((now - lastFrame) / 1000, .25);
    lastFrame = now;
    paint(time);
    timer = window.setTimeout(pulse, Math.max(interval - (now - lastFrame), 0));
  }

  function sync() {
    playing = inView && Boolean(paint) && motionAllowed();
    if (!playing) {
      window.clearTimeout(timer);
      timer = 0;
    } else if (!timer) {
      lastFrame = performance.now();
      timer = window.setTimeout(pulse, interval);
    }
  }

  function fit() {
    const {width, height} = canvas.getBoundingClientRect();
    if (!(width && height)) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    if (w === canvas.width && h === canvas.height && paint) return;

    canvas.width = w;
    canvas.height = h;
    paint = painter(ctx, w, h, ratio);
    paint(time);
    canvas.setAttribute("data-voxel-ready", "");
    sync();
  }

  fit();
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(canvas);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    }).observe(canvas);
  }
  document.addEventListener("visibilitychange", sync);
  addEventListener("voxelbox-motion-change", sync);
  addEventListener("pageshow", sync);
  addEventListener("storage", sync);
  addEventListener("resize", fit, {passive: true});
  reduced.addEventListener("change", sync);
}

export function mountAmbient(canvas) {
  mount(canvas, (ctx, w, h, ratio) => ambientPainter(ctx, w, h, ratio, canvas.dataset.voxelAmbient), 110, true);
}

document.querySelectorAll("canvas[data-voxel-terrain]").forEach(canvas => mount(canvas, paintWorkshop, 80, false));
document.querySelectorAll("canvas[data-voxel-ambient]").forEach(mountAmbient);
