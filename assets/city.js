// A small voxel city drawn live in the browser. Scrolling flies a camera
// through it and down to the door of one building for each project, where
// that project's card opens. Cars drive, lights blink and clouds drift the
// whole time. Without WebGL, or with motion paused, the same cards are simply
// listed on the page.
const root = document.querySelector('.city');
const view = root.querySelector('.city-view');
const canvas = root.querySelector('canvas');
const intro = root.querySelector('.city-intro');
const outro = root.querySelector('.city-outro');
const cards = [...root.querySelectorAll('.stop[data-site]')];
const tagLayer = root.querySelector('.city-tags');
const route = root.querySelector('.city-route');
const nightButton = root.querySelector('.city-night');
const header = document.querySelector('.studio-header');
const motion = () => document.documentElement.hasAttribute('data-motion-on');
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const ease = n => n * n * (3 - 2 * n);
const mix = (a, b, n) => a + (b - a) * n;
const smooth = (a, b, n) => ease(clamp((n - a) / (b - a)));

// ---- The city ----------------------------------------------------------
// Blocks sit on a grid with a road between each pair.
const PITCH = 14, HALF = 5, REACH = 4, SLAB = .15;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
let seedState = 20261224;
const rand = () => {
  seedState |= 0; seedState = seedState + 0x6D2B79F5 | 0;
  let t = Math.imul(seedState ^ seedState >>> 15, 1 | seedState);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const pick = list => list[Math.floor(rand() * list.length)];

// Kinds of block: 0 ground, 1 building with windows, 2 plain, 3 glows at
// night, 4 glows and pulses.
const still = [], moving = [];
const box = (list, x, y, z, sx, sy, sz, color, kind = 2, seed = rand()) => {
  const [r, g, b] = typeof color === 'string' ? hex(color) : color;
  list.push(x, y + sy / 2, z, sx, sy, sz, r, g, b, kind, seed);
  return list.length / 11 - 1;
};

// One building per project. Each is drawn around its block's centre with its
// door facing +z, where the camera comes down to meet it.
const SITES = {
  studio: { grid: [1, -2], side: -1, top: 10.5, build(b) {
    b(0, 0, 0, 7, 5, 6, '#f4f1ea', 1);
    b(0, 5, 0, 7.8, .8, 6.8, '#ff6225'); b(0, 5.8, 0, 5.8, .8, 4.8, '#f2581d'); b(0, 6.6, 0, 3.8, .8, 2.8, '#e04f17');
    b(-2.8, 0, -1.8, 2.4, 9, 2.4, '#ebe7dd', 1); b(-2.8, 9, -1.8, 2.8, .7, 2.8, '#ff6225'); b(-2.8, 9.7, -1.8, 1.4, .7, 1.4, '#e04f17');
    b(0, 0, 3.05, 1.5, 2.3, .12, '#24221f'); b(0, 2.5, 3.5, 2.6, .25, 1, '#ff6225');
    b(3.9, 0, 3.7, 1.5, 1.5, 1.5, '#ff6225', 3); b(-3.9, 0, 3.7, 1, 1, 1, '#181918');
  } },
  nadir: { grid: [-3, -2], side: 1, top: 17, build(b) {
    b(0, 0, 0, 6.4, 1.2, 6.4, '#10243a'); b(0, 1.2, 0, 3.4, 13, 3.4, '#173550', 1);
    b(0, 6, 0, 3.8, .35, 3.8, '#3fd0c9', 3); b(0, 10.5, 0, 3.8, .35, 3.8, '#3fd0c9', 3);
    b(0, 14.2, 0, 2.2, .8, 2.2, '#10243a'); b(0, 15, 0, .25, 2.2, .25, '#c9d6de'); b(0, 17.2, 0, .5, .5, .5, '#3fd0c9', 4);
    b(0, 1.2, 1.76, 1.3, 2.2, .12, '#06121d'); b(2.6, 1.2, 2.6, .9, .9, .9, '#3fd0c9', 4); b(-2.6, 1.2, 2.6, .9, .9, .9, '#3fd0c9', 4);
  } },
  lanternmarch: { grid: [-1, 0], side: -1, top: 12.5, build(b, live) {
    b(0, 0, 0, 6.4, 5, 6, '#96928a');
    for (const [x, z] of [[-3.2, -3], [3.2, -3], [-3.2, 3], [3.2, 3]]) {
      b(x, 0, z, 1.9, 7.4, 1.9, '#827e75'); b(x, 7.4, z, 2.4, .6, 2.4, '#8a3b2a'); b(x, 8, z, 1.5, .6, 1.5, '#7a3122'); b(x, 8.6, z, .7, .6, .7, '#6b2a1d');
    }
    for (let i = -2; i <= 2; i++) b(i * 1.02, 5, 2.75, .56, .6, .5, '#827e75');
    b(0, 5, -.6, 2.6, 4.2, 2.6, '#8d8980'); b(0, 9.2, -.6, 3, .5, 3, '#8a3b2a');
    b(0, 0, 3.05, 1.7, 2.6, .12, '#2a211a'); b(-1.5, 2.2, 3.15, .4, .4, .3, '#ffb347', 4); b(1.5, 2.2, 3.15, .4, .4, .3, '#ffb347', 4);
    live.push({ bob: box(moving, 0, 10.4, -.6, 1.2, 1.2, 1.2, '#ffb347', 4), y: 10.4, lift: .35, pace: 1.3 });
  } },
  commonground: { grid: [3, 0], side: 1, top: 10.5, build(b) {
    b(0, 0, 0, 8.4, 2.6, 7, '#efece2', 1); b(0, 2.6, 0, 6.2, 2.6, 5, '#e6e2d6', 1); b(0, 5.2, 0, 4, 2.6, 3.4, '#dedacd', 1);
    b(0, 7.8, 0, 2, 2, 2, '#5fa55a', 3); b(0, 9.8, 0, .2, 1.4, .2, '#3b3c38');
    b(0, 0, 3.55, 1.6, 2.1, .12, '#24221f'); b(-2.6, 2.6, 2.9, 1, .5, 1, '#5fa55a'); b(2.6, 2.6, 2.9, 1, .5, 1, '#5fa55a');
    b(-3.6, 0, 4.2, .35, 1.1, .35, '#6b5a45'); b(-3.6, 1.1, 4.2, 1.3, 1.3, 1.3, '#6fae5c'); b(3.6, 0, 4.2, .35, 1.1, .35, '#6b5a45'); b(3.6, 1.1, 4.2, 1.3, 1.3, 1.3, '#6fae5c');
  } },
  cretaceous: { grid: [2, 2], side: -1, top: 10.5, build(b) {
    b(0, 0, -.8, 6.6, 3.2, 5, '#e3dbc6', 1); b(0, 3.2, -.8, 4.6, 1.3, 3.4, '#d6cdb5');
    b(-3.3, 0, 3.6, 1.3, 6, 1.3, '#6b5a45'); b(3.3, 0, 3.6, 1.3, 6, 1.3, '#6b5a45'); b(0, 6, 3.6, 8.2, 1.2, 1.5, '#4c3f30'); b(0, 6.25, 4.4, 4.4, .7, .15, '#ff6225', 3);
    // The park's mascot stands on the roof.
    b(-.3, 5.9, -.8, 3.6, 1.9, 1.7, '#4f8f4a'); b(-.3, 7.8, -.8, 2.4, .5, 1.1, '#58a052');
    for (const [x, z] of [[-1.5, -.2], [.9, -.2], [-1.5, -1.4], [.9, -1.4]]) b(x, 4.5, z, .7, 1.4, .6, '#447d40');
    b(1.9, 7, -.8, .9, 2.6, .9, '#4f8f4a'); b(2.7, 9.2, -.8, 1.9, 1, 1.1, '#58a052'); b(3.5, 9, -.8, .5, .45, .9, '#447d40');
    b(2.9, 9.75, -.25, .28, .28, .12, '#181918'); b(-2.6, 6.6, -.8, 1.4, 1, 1, '#4f8f4a'); b(-3.7, 6.3, -.8, 1.2, .7, .7, '#447d40'); b(-4.6, 6.1, -.8, .9, .4, .4, '#3d7239');
    for (const x of [-1.2, -.3, .6]) b(x, 8.3, -.8, .5, .5, .3, '#ff6225');
    b(0, 0, 1.75, 1.5, 2.1, .12, '#2a211a');
  } },
  servers: { grid: [-1, 2], side: 1, top: 10.5, build(b) {
    b(0, 0, 0, 9.4, 1, 7, '#34373b');
    for (const x of [-3.2, 0, 3.2]) {
      b(x, 1, 0, 2.3, 8, 6, '#23262a', 1, .93); b(x, 9, 0, 1.4, .6, 2, '#3d4045');
      for (let y = 2; y < 8.5; y += 1.3) b(x + (rand() - .5) * 1.2, y, 3.05, .3, .3, .12, rand() > .5 ? '#7ee081' : '#ff6225', 4);
    }
    b(0, 1, 3.05, 1.2, 2, .12, '#0e0f11'); b(-4.2, 1, 3.8, .8, .8, .8, '#7ee081', 4);
  } },
  quantum: { grid: [-3, 1], side: -1, top: 12, build(b, live) {
    b(0, 0, 0, 7, 4, 6, '#e8e4f4', 1); b(0, 4, 0, 4.2, 3, 4, '#dcd6f0', 1); b(0, 7, 0, 4.6, .4, 4.4, '#5b4bb0');
    b(-2.6, 7.4, 0, .3, 4, .3, '#5b4bb0'); b(2.6, 7.4, 0, .3, 4, .3, '#5b4bb0'); b(0, 11.4, 0, 5.5, .3, .3, '#5b4bb0');
    live.push({ bob: box(moving, -1.1, 8.6, 0, 1.2, 1.2, 1.2, '#8f6bff', 4), y: 8.6, lift: .7, pace: 1.1 });
    live.push({ bob: box(moving, 1.1, 9.3, 0, 1.2, 1.2, 1.2, '#ff6225', 4), y: 9.3, lift: .7, pace: 1.45 });
    b(0, 0, 3.05, 1.5, 2.2, .12, '#2a2540'); b(0, 2.5, 3.4, 2.4, .2, .8, '#8f6bff', 3);
  } },
};

const WALLS = ['#f1efe8', '#e4e1d6', '#d9d6cc', '#cfd3cf', '#e8ddcf', '#cfccc2', '#dfe3da', '#ede6da'];
const key = (x, z) => x + ',' + z;
const taken = new Map();
for (const [name, site] of Object.entries(SITES)) {
  taken.set(key(...site.grid), name);
  // The block the camera comes down over is kept open.
  taken.set(key(site.grid[0], site.grid[1] + 1), 'plaza');
}
const live = [];
function tree(x, z, list = still) {
  const tall = .9 + rand() * .8, wide = 1.1 + rand() * .7;
  box(list, x, SLAB, z, .32, tall, .32, '#6b5a45');
  box(list, x, SLAB + tall, z, wide, wide, wide, pick(['#6fae5c', '#7dba63', '#5c9a50']));
}
box(still, 0, -1, 0, 900, 1, 900, '#dedcd3', 0);
for (let gx = -REACH; gx <= REACH; gx++) for (let gz = -REACH; gz <= REACH; gz++) {
  const cx = gx * PITCH, cz = gz * PITCH, what = taken.get(key(gx, gz));
  if (what === 'plaza') {
    box(still, cx, 0, cz, HALF * 2, SLAB, HALF * 2, '#e9e6da');
    // Only low hedges here, so nothing stands between the camera and the door.
    for (const z of [-3.9, -2.3, 2.3, 3.9]) for (const x of [-4.2, 4.2]) box(still, cx + x, SLAB, cz + z, .9, .5, 1.3, '#7dba63');
    box(still, cx, SLAB, cz + 3, 1.6, .35, 1.6, '#cfd8e0'); box(still, cx, SLAB + .35, cz + 3, .5, .6, .5, '#ff6225', 3);
    continue;
  }
  box(still, cx, 0, cz, HALF * 2, SLAB, HALF * 2, '#ecebe4');
  // A street lamp on two corners of every block; they come on after dark.
  for (const [x, z] of [[-4.7, 4.7], [4.7, -4.7]]) {
    box(still, cx + x, SLAB, cz + z, .14, 2.3, .14, '#3b3c38');
    box(still, cx + x, SLAB + 2.3, cz + z, .42, .26, .42, '#ffe2a6', 3);
  }
  if (what) {
    const site = SITES[what];
    site.at = [cx, SLAB, cz];
    site.build((x, y, z, ...rest) => box(still, cx + x, SLAB + y, cz + z, ...rest), {
      push: item => live.push({ ...item, x: cx, z: cz }),
    });
    continue;
  }
  if (rand() < .14) {
    box(still, cx, SLAB, cz, HALF * 2 - .6, .08, HALF * 2 - .6, '#cfdcb4');
    for (let i = 0; i < 7; i++) tree(cx + (rand() - .5) * 8, cz + (rand() - .5) * 8);
    continue;
  }
  // One, two or four lots to a block, taller toward the middle of town.
  const lots = pick([[[0, 0, 8.6, 8.6]], [[-2.3, 0, 4, 8.6], [2.3, 0, 4, 8.6]], [[0, -2.3, 8.6, 4], [0, 2.3, 8.6, 4]],
    [[-2.3, -2.3, 4, 4], [2.3, -2.3, 4, 4], [-2.3, 2.3, 4, 4], [2.3, 2.3, 4, 4]]]);
  const centre = 1 - Math.min(1, Math.hypot(gx, gz) / (REACH * 1.3));
  for (const [x, z, w, d] of lots) {
    const tall = 2.4 + rand() * (3 + centre * 4.4), wall = rand() < .06 ? '#2f312e' : pick(WALLS);
    const sx = w - rand() * .8, sz = d - rand() * .8;
    box(still, cx + x, SLAB, cz + z, sx, tall, sz, wall, 1);
    let top = SLAB + tall;
    if (rand() < .4 && tall < 7.5) {
      const more = 1 + rand() * 2;
      box(still, cx + x, top, cz + z, sx * .62, more, sz * .62, wall, 1);
      top += more;
    }
    if (rand() < .55) box(still, cx + x + (rand() - .5) * sx * .3, top, cz + z + (rand() - .5) * sz * .3, .8, .45, .8, '#b9b6ac');
    if (rand() < .12) box(still, cx + x, top, cz + z, .18, 1.6, .18, '#3b3c38');
    if (rand() < .1) box(still, cx + x, top, cz + z, sx * .5, .2, sz * .5, '#ff6225');
  }
}

// Traffic keeps to the roads between the blocks; clouds cross overhead.
const EDGE = (REACH + .5) * PITCH + 10;
const cars = [];
for (let i = 0; i < 38; i++) {
  // Each side of a road carries traffic one way.
  const along = rand() < .5, way = rand() < .5 ? 1 : -1;
  const lane = (Math.floor(rand() * (REACH * 2)) - REACH + .5) * PITCH + way * (along ? -.95 : .95);
  const color = pick(['#ff6225', '#181918', '#f4f1ea', '#3f6fd0', '#f0b429', '#8a8f98']);
  cars.push({ along, lane, way, speed: 4 + rand() * 4, start: rand() * EDGE * 2,
    body: box(moving, 0, 0, 0, 1, 1, 1, color), cab: box(moving, 0, 0, 0, 1, 1, 1, '#22282e'), lamp: box(moving, 0, 0, 0, 1, 1, 1, '#fff1c4', 3) });
}
// People walk the pavement around their block.
const people = [];
for (let i = 0; i < 70; i++) {
  const gx = Math.floor(rand() * (REACH * 2 + 1)) - REACH, gz = Math.floor(rand() * (REACH * 2 + 1)) - REACH;
  people.push({ x: gx * PITCH, z: gz * PITCH, pace: (.7 + rand() * .7) * (rand() < .5 ? 1 : -1), start: rand() * 40,
    body: box(moving, 0, 0, 0, .3, .55, .3, pick(['#ff6225', '#3f6fd0', '#181918', '#5fa55a', '#8f6bff', '#c9483b', '#f0b429'])),
    head: box(moving, 0, 0, 0, .26, .26, .26, pick(['#e8c39e', '#c99873', '#8d5f3f', '#f1d3b3'])) });
}
// Two hot-air balloons drift slowly round the edge of town.
const balloons = [];
for (const [color, band, far, high, pace, turn] of [['#ff6225', '#f4f1ea', 44, 25, .045, 0], ['#3f6fd0', '#f0b429', 58, 31, -.03, 2.4]]) {
  balloons.push({ far, high, pace, turn,
    top: box(moving, 0, 0, 0, 2.2, .9, 2.2, color), body: box(moving, 0, 0, 0, 3.2, 2.6, 3.2, color), band: box(moving, 0, 0, 0, 3.3, .5, 3.3, band),
    neck: box(moving, 0, 0, 0, 1.8, .8, 1.8, color), basket: box(moving, 0, 0, 0, .9, .7, .9, '#6b5a45'), flame: box(moving, 0, 0, 0, .35, .4, .35, '#ffb347', 4) });
}
const clouds = [];
for (let i = 0; i < 9; i++) {
  const parts = [];
  for (let j = 0; j < 3; j++) parts.push({ id: box(moving, 0, 0, 0, 5 + rand() * 5, 1 + rand() * .8, 3 + rand() * 3, '#ffffff', 2), dx: (j - 1) * 3.4, dy: rand() * .8, dz: (rand() - .5) * 2.4 });
  clouds.push({ parts, x: (rand() - .5) * EDGE * 2.4, y: 26 + rand() * 9, z: (rand() - .5) * EDGE * 2.2, speed: .5 + rand() * .7 });
}

// ---- The route ---------------------------------------------------------
const order = cards.map(card => card.dataset.site).filter(name => SITES[name]);
const keys = [{ eye: [0, 48, 84], at: [0, 2, 0] }];
const legs = [];
for (const name of order) {
  const site = SITES[name], [x, y, z] = site.at;
  site.far = { eye: [x + site.side * 9, y + 14, z + 31], at: [x, y + site.top * .45, z] };
  // Taller buildings are met from a little further back.
  site.near = { eye: [x + site.side * 2.2, y + 3.2, z + 12.5 + site.top * .32], at: [x, y + site.top * .46, z + 1] };
  legs.push({ to: site.far, kind: legs.length ? 'up' : 'glide', span: legs.length ? 1.25 : 1.1 });
  site.leg = legs.length;
  legs.push({ to: site.near, kind: 'down', span: .85, site });
}
legs.push({ to: { eye: [-46, 40, 74], at: [0, 3, 0] }, kind: 'up', span: 1.3 });
let total = 0;
legs.forEach((leg, i) => { leg.from = i ? legs[i - 1].to : keys[0]; leg.start = total; total += leg.span; });
for (const name of order) SITES[name].stopAt = legs[SITES[name].leg].start + legs[SITES[name].leg].span;

const cam = { eye: [0, 0, 0], at: [0, 0, 0] };
function shoot(t) {
  let leg = legs[legs.length - 1];
  for (const one of legs) if (t < one.start + one.span) { leg = one; break; }
  const e = clamp((t - leg.start) / leg.span), a = leg.from, b = leg.to;
  let sx = ease(e), sy = sx, lift = 0;
  if (leg.kind === 'up') {
    // Leaving a doorway the camera climbs first, then travels.
    sx = smooth(.16, 1, e);
    sy = 1 - Math.pow(1 - e, 2.4);
    lift = Math.sin(Math.PI * sx) * 9;
  }
  cam.eye[0] = mix(a.eye[0], b.eye[0], sx); cam.eye[2] = mix(a.eye[2], b.eye[2], sx);
  cam.eye[1] = mix(a.eye[1], b.eye[1], sy) + lift;
  const look = ease(e);
  for (let i = 0; i < 3; i++) cam.at[i] = mix(a.at[i], b.at[i], look);
  return { leg, e };
}

// ---- Drawing -----------------------------------------------------------
const VERTEX = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec3 iPos;
layout(location=3) in vec3 iSize;
layout(location=4) in vec3 iCol;
layout(location=5) in vec2 iKind;
uniform mat4 uCam;
uniform vec2 uShift;
out vec3 vAt; out vec3 vNor; out vec3 vCol; out vec2 vKind; out float vTop;
void main() {
  vec3 at = iPos + aPos * iSize;
  vAt = at; vNor = aNor; vCol = iCol; vKind = iKind; vTop = iPos.y + iSize.y * .5;
  gl_Position = uCam * vec4(at, 1.);
  gl_Position.xy += uShift * gl_Position.w;
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vAt; in vec3 vNor; in vec3 vCol; in vec2 vKind; in float vTop;
uniform vec3 uEye; uniform vec3 uSky; uniform float uNight; uniform float uTime;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 n = normalize(vNor);
  float kind = vKind.x, seed = vKind.y, far = length(vAt - uEye);
  vec3 col = vCol;
  // Every face is made of small cubes: a little grain and a faint joint.
  vec2 face = abs(n.x) > .5 ? vAt.zy : abs(n.y) > .5 ? vAt.xz : vAt.xy;
  float glow = 0.;
  if (kind < .5) {
    // The ground: lane dashes down the middle of each road.
    vec2 road = abs(mod(vAt.xz, ${PITCH}.) - ${PITCH / 2}.);
    float edge = ${(REACH + .5) * PITCH}.;
    if (max(abs(vAt.x), abs(vAt.z)) < edge) {
      float dash = 0.;
      if (road.x < .09 && road.y > 2.6) dash = step(.5, fract(vAt.z / 1.7));
      if (road.y < .09 && road.x > 2.6) dash = step(.5, fract(vAt.x / 1.7));
      col = mix(vec3(.80, .79, .75), vec3(.97), dash);
    }
  } else {
    vec2 cell = floor(face * 2.), part = fract(face * 2.);
    float joint = 1. - smoothstep(0., .05, min(min(part.x, 1. - part.x), min(part.y, 1. - part.y)));
    float near = clamp(1. - far / 60., 0., 1.);
    col *= 1. + (hash(cell + seed * 9.) - .5) * .06 * near - joint * .08 * near;
    col *= mix(.8, 1., smoothstep(0., 3., vAt.y));
  }
  if (kind > .5 && kind < 1.5 && abs(n.y) < .5 && vAt.y > 1.1 && vAt.y < vTop - .35) {
    vec2 grid = face / vec2(1., 1.25), in_ = fract(grid), id = floor(grid);
    float pane = step(.2, in_.x) * step(in_.x, .8) * step(.28, in_.y) * step(in_.y, .82);
    // Lights come on and go off a few at a time.
    float turn = floor(uTime * .12 + hash(id + seed) * 8.);
    float lit = step(mix(.62, .3, step(.9, seed)), hash(id + seed * 31. + turn * .37));
    col = mix(col, vec3(.17, .21, .26), pane * .86);
    glow = pane * lit;
  }
  float sun = max(dot(n, normalize(vec3(.45, .8, .35))), 0.);
  float light = (.64 + .36 * sun) * (1. - .07 * abs(n.x));
  vec3 day = col * light;
  vec3 dark = col * light * vec3(.2, .24, .36);
  vec3 lamp = vec3(1., .78, .42);
  if (kind > 2.5) {
    float beat = kind > 3.5 ? .65 + .35 * sin(uTime * 2.6 + seed * 40.) : 1.;
    day = vCol * (.9 + .1 * beat);
    dark = vCol * 1.25 * beat;
  }
  vec3 seen = mix(day, dark + lamp * glow * 1.15, uNight);
  float haze = 1. - exp(-far * far * .00011);
  color = vec4(mix(seen, uSky, haze), 1.);
}`;

function perspective(out, fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2), range = 1 / (near - far);
  out.fill(0);
  out[0] = f / aspect; out[5] = f; out[10] = (far + near) * range; out[11] = -1; out[14] = 2 * far * near * range;
}
function lookAt(out, eye, at) {
  let zx = eye[0] - at[0], zy = eye[1] - at[1], zz = eye[2] - at[2];
  let len = Math.hypot(zx, zy, zz) || 1; zx /= len; zy /= len; zz /= len;
  let xx = zz, xz = -zx; len = Math.hypot(xx, xz) || 1; xx /= len; xz /= len;
  const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
  out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
  out[4] = 0; out[5] = yy; out[6] = zy; out[7] = 0;
  out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
  out[12] = -(xx * eye[0] + xz * eye[2]); out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]); out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]); out[15] = 1;
}
function multiply(out, a, b) {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
}

let gl = null, uniforms = null, buffer = null, movingData = null;
const proj = new Float32Array(16), look = new Float32Array(16), both = new Float32Array(16);
function start() {
  gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(shader)); return false; }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program);
  uniforms = Object.fromEntries(['uCam', 'uShift', 'uEye', 'uSky', 'uNight', 'uTime'].map(name => [name, gl.getUniformLocation(program, name)]));
  // A cube: six faces, each with its own flat normal.
  const cube = [];
  for (const [axis, sign] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3;
    const corner = (a, b) => { const p = [0, 0, 0]; p[axis] = sign * .5; p[u] = a * .5; p[v] = b * .5 * sign; return p; };
    const normal = [0, 0, 0]; normal[axis] = sign;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) cube.push(...corner(a, b), ...normal);
  }
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cube), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  movingData = new Float32Array(moving);
  const all = new Float32Array(still.length + moving.length);
  all.set(still); all.set(movingData, still.length);
  gl.bufferData(gl.ARRAY_BUFFER, all, gl.DYNAMIC_DRAW);
  [[2, 3, 0], [3, 3, 12], [4, 3, 24], [5, 2, 36]].forEach(([at, size, offset]) => {
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 44, offset); gl.vertexAttribDivisor(at, 1);
  });
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  return true;
}

function place(id, x, y, z, sx, sy, sz) {
  const at = id * 11;
  movingData[at] = x; movingData[at + 1] = y + sy / 2; movingData[at + 2] = z;
  if (sx) { movingData[at + 3] = sx; movingData[at + 4] = sy; movingData[at + 5] = sz; }
}
function stir(time) {
  for (const car of cars) {
    const run = ((car.start + time * car.speed) % (EDGE * 2)) - EDGE, far = run * car.way;
    const x = car.along ? far : car.lane, z = car.along ? car.lane : far;
    const long = car.along ? [1.9, .75] : [.75, 1.9], cab = car.along ? [1, .7] : [.7, 1];
    const nose = car.way * .98;
    place(car.body, x, .12, z, long[0], .5, long[1]);
    place(car.cab, x - (car.along ? car.way * .15 : 0), .62, z - (car.along ? 0 : car.way * .15), cab[0], .42, cab[1]);
    place(car.lamp, x + (car.along ? nose : 0), .3, z + (car.along ? 0 : nose), car.along ? .08 : .6, .16, car.along ? .6 : .08);
  }
  for (const cloud of clouds) {
    const x = ((cloud.x + time * cloud.speed + EDGE * 1.3) % (EDGE * 2.6)) - EDGE * 1.3;
    for (const part of cloud.parts) {
      const at = part.id * 11;
      place(part.id, x + part.dx, cloud.y + part.dy, cloud.z + part.dz, movingData[at + 3], movingData[at + 4], movingData[at + 5]);
    }
  }
  for (const item of live) {
    const at = item.bob * 11;
    movingData[at + 1] = SLAB + item.y + .6 + Math.sin(time * item.pace) * item.lift;
  }
  const lap = 4.62 * 8;
  for (const one of people) {
    // Once round the block is four sides; a small bounce on each step.
    const run = (((one.start + time * one.pace) % lap) + lap) % lap, side = Math.floor(run / (lap / 4)), along = run % (lap / 4) - 4.62;
    const x = one.x + (side === 0 ? along : side === 1 ? 4.62 : side === 2 ? -along : -4.62);
    const z = one.z + (side === 0 ? -4.62 : side === 1 ? along : side === 2 ? 4.62 : -along);
    const hop = Math.abs(Math.sin(time * 7 * one.pace + one.start)) * .07;
    place(one.body, x, SLAB + hop, z, .3, .55, .3);
    place(one.head, x, SLAB + .55 + hop, z, .26, .26, .26);
  }
  for (const one of balloons) {
    const turn = one.turn + time * one.pace, x = Math.cos(turn) * one.far, z = Math.sin(turn) * one.far;
    const y = one.high + Math.sin(time * .4 + one.turn) * 1.2;
    place(one.top, x, y + 2.6, z, 2.2, .9, 2.2);
    place(one.body, x, y, z, 3.2, 2.6, 3.2);
    place(one.band, x, y + .9, z, 3.3, .5, 3.3);
    place(one.neck, x, y - .8, z, 1.8, .8, 1.8);
    place(one.flame, x, y - 1.5, z, .35, .4, .35);
    place(one.basket, x, y - 2.6, z, .9, .7, .9);
  }
}
// ---- The page ----------------------------------------------------------
const tags = order.map((name, i) => {
  const card = cards.find(one => one.dataset.site === name), title = card.querySelector('h2').textContent.trim();
  const tag = document.createElement('button');
  tag.type = 'button'; tag.className = 'city-tag'; tag.tabIndex = -1; tag.textContent = title;
  tag.addEventListener('click', () => visit(i));
  tagLayer.append(tag);
  const dot = document.createElement('button');
  dot.type = 'button'; dot.setAttribute('aria-label', 'Go to ' + title); dot.innerHTML = '<span></span>'; dot.firstChild.textContent = title;
  dot.addEventListener('click', () => visit(i));
  route.append(dot);
  return { name, card, tag, dot, shown: -1, set: '' };
});
const state = { on: false, time: 0, last: 0, t: 0, want: 0, night: 0, dark: false, px: 0, py: 0, tx: 0, ty: 0, frame: 0, top: 0, room: 1, wide: 1, tall: 1, seen: true, now: -2 };

function visit(i) {
  const site = SITES[order[i]];
  scrollTo({ top: state.top + site.stopAt / total * state.room + 1, behavior: motion() ? 'smooth' : 'auto' });
}
function measure() {
  const bar = header ? header.offsetHeight : 0;
  root.style.setProperty('--city-top', bar + 'px');
  if (!state.on) return;
  state.wide = view.clientWidth; state.tall = view.clientHeight;
  const narrow = state.wide < 760;
  root.style.height = Math.round(state.tall + total * innerHeight * (narrow ? .62 : .72)) + 'px';
  let top = 0;
  for (let el = root; el; el = el.offsetParent) top += el.offsetTop;
  state.top = top - bar;
  state.room = Math.max(1, root.offsetHeight - state.tall);
  const dense = Math.min(devicePixelRatio || 1, narrow ? 1.25 : 1.5);
  canvas.width = Math.round(state.wide * dense); canvas.height = Math.round(state.tall * dense);
  gl.viewport(0, 0, canvas.width, canvas.height);
  request();
}
function show(el, amount) {
  // Anything above nothing is drawn; only what can be read can be used.
  const open = amount > 0, usable = amount > .02;
  if (el.inert === usable) el.inert = !usable;
  const set = open ? amount.toFixed(3) : '';
  if (el.dataset.set === set) return;
  el.dataset.set = set;
  el.style.opacity = open ? set : '0';
  el.style.visibility = open ? 'visible' : 'hidden';
  el.style.transform = open && amount < 1 ? 'translate3d(0,' + ((1 - amount) * 26).toFixed(1) + 'px,0) scale(' + (.94 + amount * .06).toFixed(4) + ')' : '';
}

function draw(now) {
  state.frame = 0;
  if (!state.on) return;
  const step = state.last ? Math.min(.064, (now - state.last) / 1000) : .016;
  state.last = now;
  state.time += step;
  state.want = clamp((scrollY - state.top) / state.room) * total;
  state.t += (state.want - state.t) * (1 - Math.exp(-step / .18));
  if (Math.abs(state.want - state.t) < .0004) state.t = state.want;
  state.px += (state.tx - state.px) * (1 - Math.exp(-step / .3));
  state.py += (state.ty - state.py) * (1 - Math.exp(-step / .3));

  // The opening view circles slowly on its own.
  const turn = .35 + Math.sin(state.time * .06) * .3;
  keys[0].eye[0] = Math.sin(turn) * 86; keys[0].eye[2] = Math.cos(turn) * 86;
  const { leg, e } = shoot(state.t);
  const index = legs.indexOf(leg), lastLeg = index === legs.length - 1;

  // How open each card is.
  // For its first moments every card, name and the closing words are drawn
  // almost invisibly, so the browser has them ready before they are needed.
  const warm = state.time < .7 ? .004 : 0;
  let open = 0, current = -1;
  tags.forEach((item, i) => {
    const site = SITES[item.name];
    let amount = 0;
    if (index === site.leg) amount = smooth(.56, .9, e);
    else if (index === site.leg + 1) amount = 1 - smooth(0, .2, e);
    if (amount > open) open = amount;
    if (amount > .5) current = i;
    amount = Math.max(amount, warm);
    if (amount !== item.shown) { item.shown = amount; show(item.card, amount); }
  });
  const opening = index === 0 ? 1 - smooth(.05, .4, e) : 0, closing = lastLeg ? smooth(.55, .9, e) : 0;
  show(intro, opening);
  show(outro, Math.max(closing, warm));
  // Names stay out of the way of any words on screen.
  const quiet = Math.max(open / .6, opening, closing);
  if (current !== state.now) {
    state.now = current;
    tags.forEach((item, i) => i === current ? item.dot.setAttribute('aria-current', 'step') : item.dot.removeAttribute('aria-current'));
  }

  // Night falls on its own at the end of the walk, or when asked for.
  const dusk = Math.max(state.dark ? 1 : 0, lastLeg ? smooth(.15, .75, e) : 0);
  state.night += (dusk - state.night) * (1 - Math.exp(-step / .5));
  root.toggleAttribute('data-dark', state.night > .5);

  const narrow = state.wide < 760, aspect = state.wide / state.tall;
  perspective(proj, (aspect < 1 ? 66 : 48) * Math.PI / 180, aspect, .3, 420);
  // The camera is hand-held: it sways a little even when the page is still.
  const sway = Math.sin(state.time * .31) * .5, rise = Math.sin(state.time * .23 + 1) * .2;
  const eye = [cam.eye[0] + sway + state.px * 1.6 * (1 - open * .6), cam.eye[1] + rise - state.py * .9 * (1 - open * .6), cam.eye[2] + Math.cos(state.time * .19) * .35];
  if (aspect < 1) {
    // A tall screen stands further back so the building still fits.
    for (let i = 0; i < 3; i++) eye[i] = cam.at[i] + (eye[i] - cam.at[i]) * mix(1, 1.45, open);
  }
  lookAt(look, eye, cam.at);
  multiply(both, proj, look);
  // The building moves aside to leave room for its card.
  const shiftX = narrow ? 0 : -.3 * open, shiftY = narrow ? .34 * open : 0;

  stir(state.time);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, still.length * 4, movingData);
  const n = state.night, sky = [mix(.980, .055, n), mix(.976, .065, n), mix(.965, .11, n)];
  gl.clearColor(sky[0], sky[1], sky[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(uniforms.uCam, false, both);
  gl.uniform2f(uniforms.uShift, shiftX, shiftY);
  gl.uniform3fv(uniforms.uEye, eye);
  gl.uniform3fv(uniforms.uSky, sky);
  gl.uniform1f(uniforms.uNight, n);
  gl.uniform1f(uniforms.uTime, state.time);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, (still.length + moving.length) / 11);

  // A name floats over each project's building until its card is open.
  for (const item of tags) {
    const site = SITES[item.name], x = site.at[0], y = site.at[1] + site.top + 1.6, z = site.at[2];
    const w = both[3] * x + both[7] * y + both[11] * z + both[15];
    let set = '';
    if (w > 6 && quiet < 1) {
      const sx = ((both[0] * x + both[4] * y + both[8] * z + both[12]) / w + shiftX) * .5 + .5;
      const sy = .5 - ((both[1] * x + both[5] * y + both[9] * z + both[13]) / w + shiftY) * .5;
      const fade = clamp((w - 6) / 10) * (1 - quiet) * (1 - smooth(120, 170, w));
      if (sx > -.1 && sx < 1.1 && sy > 0 && sy < 1 && fade > .03) {
        set = 'translate3d(' + (sx * state.wide).toFixed(1) + 'px,' + (sy * state.tall).toFixed(1) + 'px,0) translate(-50%,-100%)|' + fade.toFixed(2);
      }
    }
    if (!set && warm) set = 'translate3d(60px,90px,0) translate(-50%,-100%)|0.01';
    if (set === item.set) continue;
    item.set = set;
    const [move, fade] = set.split('|');
    item.tag.style.transform = move || '';
    item.tag.style.opacity = fade || '0';
    item.tag.style.visibility = set ? 'visible' : 'hidden';
  }
  request();
}
function request() {
  if (!state.frame && state.on && state.seen && !document.hidden) state.frame = requestAnimationFrame(draw);
}

function turn() {
  const want = motion() && !!gl;
  if (want === state.on) return;
  state.on = want;
  root.toggleAttribute('data-live', want);
  if (!want) {
    cancelAnimationFrame(state.frame); state.frame = 0; state.last = 0;
    root.style.height = '';
    for (const el of [intro, outro, ...cards]) { el.inert = false; el.style.opacity = el.style.visibility = el.style.transform = ''; delete el.dataset.set; }
    tags.forEach(item => { item.shown = -1; });
    return;
  }
  // Pictures are fetched and decoded now, so no card stalls the walk as it opens.
  for (const card of cards) {
    const img = card.querySelector('img');
    if (img) { img.loading = 'eager'; img.decode().catch(() => {}); }
  }
  measure();
}

// Bobbing things were placed around their own block.
for (const item of live) {
  const at = item.bob * 11;
  moving[at] += item.x; moving[at + 2] += item.z;
}
if (start()) {
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', measure);
  document.addEventListener('visibilitychange', () => { state.last = 0; request(); });
  new IntersectionObserver(([entry]) => { state.seen = entry.isIntersecting; state.last = 0; request(); }).observe(root);
  new MutationObserver(turn).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion-on'] });
  view.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    state.tx = event.clientX / state.wide - .5; state.ty = event.clientY / state.tall - .5;
  }, { passive: true });
  nightButton.addEventListener('click', () => {
    state.dark = !state.dark;
    nightButton.setAttribute('aria-pressed', String(state.dark));
    nightButton.textContent = state.dark ? 'Day' : 'Night';
  });
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); gl = null; turn(); });
  turn();
}
