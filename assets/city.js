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
// Blocks sit on a grid with a road between each pair, on an island in the sea.
const PITCH = 14, HALF = 5, REACH = 4, SLAB = .15;
const SHORE = (REACH + .5) * PITCH + 4;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
let seedState = 20261224;
const rand = () => {
  seedState |= 0; seedState = seedState + 0x6D2B79F5 | 0;
  let t = Math.imul(seedState ^ seedState >>> 15, 1 | seedState);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
// The city keeps the visitor's calendar and clock: snow in winter, blossom in
// spring, fireflies on summer nights, falling leaves in autumn, and lights on
// for anyone who comes by after dark.
const today = new Date(), month = today.getMonth(), season = ['winter', 'spring', 'summer', 'autumn'][Math.floor((month + 1) % 12 / 3)];
const winter = season === 'winter', evening = today.getHours() >= { winter: 17, spring: 19, summer: 21, autumn: 19 }[season] || today.getHours() < 6;
const newYear = (month === 11 && today.getDate() === 31) || (month === 0 && today.getDate() === 1);
const LEAVES = { winter: ['#6fae5c', '#7dba63', '#5c9a50', '#88c26b'], spring: ['#f2b3c6', '#8ccb6c', '#eb9db8', '#f6cbd8'], summer: ['#6fae5c', '#7dba63', '#5c9a50', '#88c26b'], autumn: ['#d9772f', '#e3a03a', '#b8502c', '#a3a549'] }[season];
// Hedges, lawns and roof gardens turn with the trees; projects keep their colours.
const TURN = { spring: { '#7dba63': '#f0b0c6', '#8fc073': '#a9d886', '#5c9a50': '#eb9db8', '#a9cf86': '#b9df95' }, autumn: { '#7dba63': '#d68a3a', '#8fc073': '#d0a04c', '#5c9a50': '#b8502c', '#a9cf86': '#cdb56c' } }[season] || {};
let wild = true;
// What drifts through the air: two colours, how fast it falls and how much of it.
const AIR = { winter: ['#ffffff', '#ffffff', 1, 1500, 1], spring: ['#f7b9cc', '#fbdde6', .4, 420, 1.3], summer: ['#ffe27a', '#d9ff8a', 0, 1500, 1.5], autumn: ['#d9772f', '#e3a03a', .55, 320, 1.6] }[season];
const pick = list => list[Math.floor(rand() * list.length)];

// Kinds of block: 0 ground, 1 building with windows, 2 plain, 3 glows at
// night, 4 glows and pulses, 5 water, 6 cloud, 7 a headlight's beam. A quarter
// added to a kind means floodlights pick it out after dark.
const still = [], moving = [], beams = [];
const box = (list, x, y, z, sx, sy, sz, color, kind = 2, seed = rand()) => {
  const [r, g, b] = typeof color === 'string' ? hex(wild && TURN[color] || color) : color;
  list.push(x, y + sy / 2, z, sx, sy, sz, r, g, b, kind, seed);
  return list.length / 11 - 1;
};

// Letters are five blocks tall, so a building can carry its own name.
const LETTERS = {
  A: '010 101 111 101 101', C: '111 100 100 100 111', D: '110 101 101 101 110', E: '111 100 110 100 111', G: '1111 1000 1011 1001 1111',
  H: '101 101 111 101 101', I: '1 1 1 1 1', L: '100 100 100 100 111', M: '10001 11011 10101 10001 10001', N: '1001 1101 1011 1001 1001',
  O: '111 101 101 101 111', Q: '1110 1010 1010 1110 0011', R: '110 101 110 101 101', S: '111 100 111 001 111', T: '111 010 010 010 010',
  U: '101 101 101 101 111', V: '101 101 101 101 010', X: '101 101 010 101 101', B: '110 101 110 101 110',
};
function sign(b, text, x, y, z, unit, color, kind = 3) {
  const glyphs = [...text].map(letter => LETTERS[letter].split(' '));
  let at = x - unit * (glyphs.reduce((sum, rows) => sum + rows[0].length + 1, 0) - 1) / 2;
  for (const rows of glyphs) {
    rows.forEach((row, i) => {
      for (const run of row.matchAll(/1+/g)) b(at + (run.index + run[0].length / 2) * unit, y + (4 - i) * unit, z, run[0].length * unit, unit, .14, color, kind);
    });
    at += (rows[0].length + 1) * unit;
  }
}
// A framed pair of glass doors with a step in front.
function door(b, z, frame, leaf, glass = '#ffd89a', w = 1.6, h = 2.2) {
  b(0, 0, z, w + .5, h + .25, .2, frame); b(0, 0, z + .08, w, h, .14, leaf);
  for (const side of [-1, 1]) b(side * w / 4, .55, z + .14, w * .3, h * .62, .1, glass, 3);
  b(0, 0, z + .65, w + 1.2, .14, 1.1, '#cfccc2');
}

// One building per project. Each is drawn around its block's centre with its
// door facing +z, where the camera comes down to meet it. `float` adds a
// block that rises and falls; those with the same lift and pace move as one.
const SITES = {
  studio: { grid: [1, -2], side: -1, top: 11.5, build(b, float) {
    b(0, 0, 0, 7, 5, 6, '#f4f1ea', 1);
    b(0, 5, 0, 7.8, .8, 6.8, '#ff6225'); b(0, 5.8, 0, 5.8, .8, 4.8, '#f2581d');
    b(-2.8, 0, -1.8, 2.4, 9, 2.4, '#ebe7dd', 1); b(-2.8, 9, -1.8, 2.8, .7, 2.8, '#ff6225'); b(-2.8, 9.7, -1.8, 1.4, .7, 1.4, '#e04f17');
    // A screen of code on the roof.
    b(1, 6.6, .3, 5, 3.4, .4, '#1d1b26'); b(-.9, 6.4, -.3, .25, 1.4, .25, '#3b3c38'); b(2.9, 6.4, -.3, .25, 1.4, .25, '#3b3c38');
    [[0, 1.6, '#ff6225'], [.5, 2.3, '#a98bff'], [.5, 1.3, '#f4f1ea'], [1, 1.9, '#58c9b9'], [.5, .8, '#a98bff'], [0, 1.1, '#ff6225']].forEach(([inset, long, color], i) =>
      b(-1.05 + inset + long / 2, 9.35 - i * .46, .54, long, .2, .1, color, i === 5 ? 4 : 3));
    door(b, 3.05, '#e04f17', '#24221f');
    b(0, 2.6, 3.5, 4.2, .2, 1, '#ff6225'); b(0, 3, 3.08, 5.8, 1.7, .14, '#181918'); sign(b, 'STUDIO', 0, 3.23, 3.2, .24, '#ff8a55');
    b(3.9, 0, 3.7, 1.3, 1.3, 1.3, '#ff6225'); b(3.7, 1.3, 3.8, .8, .8, .8, '#f4f1ea'); b(-3.9, 0, 3.7, 1, 1, 1, '#181918');
    float(3.7, 2.7, 3.8, .55, .55, .55, '#ff6225', 4, .22, 1.5);
  } },
  nadir: { grid: [-3, -2], side: 1, top: 17, build(b, float) {
    b(0, 0, 0, 8, .5, 8, '#2b4a63'); b(0, .5, 0, 6.4, .7, 6.4, '#10243a'); b(0, 1.2, 0, 3.8, 13, 3.8, '#1d4263', 1);
    b(0, 6, 0, 4.2, .35, 4.2, '#3fd0c9', 3); b(0, 10.5, 0, 4.2, .35, 4.2, '#3fd0c9', 3);
    b(0, 14.2, 0, 2.4, .8, 2.4, '#10243a'); b(0, 15, 0, .25, 2.2, .25, '#c9d6de'); b(0, 17.2, 0, .5, .5, .5, '#3fd0c9', 4);
    b(0, 0, 3.6, 2.6, .3, 1.2, '#2b4a63'); b(0, .6, 3.4, 2.2, .3, .8, '#2b4a63');
    b(0, 1.2, 1.95, 1.7, 2.3, .16, '#3fd0c9', 3); b(0, 1.2, 2.02, 1.4, 2.1, .16, '#06121d');
    b(0, 3.9, 1.98, 3.7, 1.4, .16, '#0a1826'); sign(b, 'NADIR', 0, 4.1, 2.1, .19, '#7ff0ea');
    for (const x of [-3, 3]) { b(x, .5, 3, .5, 1.6, .5, '#10243a'); b(x, 2.1, 3, .6, .6, .6, '#3fd0c9', 4); }
    // The probe runs down the front of the tower on its cable.
    b(0, 14.1, 2.2, .5, .4, 1.4, '#f0b429'); b(0, 6.6, 2.85, .06, 7.5, .06, '#c9d6de');
    const probe = (x, y, z, sx, sy, sz, color, kind = 2) => float(x, y, z, sx, sy, sz, color, kind, 1.6, .5);
    probe(0, 8.9, 2.9, 2, .8, .9, '#f0b429'); probe(0, 8.5, 2.9, 1.5, .4, .7, '#2a2d31'); probe(0, 9.7, 2.9, .5, .25, .5, '#2a2d31');
    probe(-.6, 8.95, 3.36, .35, .35, .12, '#fff1c4', 3); probe(.6, 8.95, 3.36, .35, .35, .12, '#fff1c4', 3);
  } },
  lanternmarch: { grid: [-1, 0], side: -1, top: 12.5, build(b, float) {
    b(0, 0, 0, 6.4, 5, 6, '#a39e93');
    for (const [x, z] of [[-3.2, -3], [3.2, -3], [-3.2, 3], [3.2, 3]]) {
      b(x, 0, z, 1.9, 7.4, 1.9, '#8f8a7f'); b(x, 7.4, z, 2.4, .6, 2.4, '#b0452e'); b(x, 8, z, 1.5, .6, 1.5, '#9c3b27'); b(x, 8.6, z, .7, .6, .7, '#86301f');
      b(x, 9.2, z, .1, 1.5, .1, '#3b3c38'); b(x + .5, 10, z, .9, .6, .08, '#ff6225');
      b(x, 5.2, z + .98, .5, 1, .1, '#ffcf7a', 3); b(x, 2.6, z + .98, .5, 1, .1, '#ffcf7a', 3);
    }
    for (let i = -2; i <= 2; i++) b(i * 1.02, 5, 2.75, .56, .6, .5, '#8f8a7f');
    b(0, 5, -.6, 2.6, 4.2, 2.6, '#a8a397'); b(0, 9.2, -.6, 3, .5, 3, '#b0452e'); b(0, 6.6, .74, .6, 1.2, .1, '#ffcf7a', 3);
    // The gate, its hanging banners and the lanterns along the way in.
    b(0, 0, 3.05, 2.5, 3.1, .2, '#6b5a45'); b(0, 0, 3.12, 1.8, 2.7, .2, '#3a2a1d'); for (const x of [-.45, 0, .45]) b(x, 0, 3.24, .08, 2.7, .06, '#1f1711');
    for (const x of [-1.75, 1.75]) { b(x, 1.3, 3.1, .8, 1.9, .12, '#b0452e'); b(x, 1.8, 3.18, .35, .5, .08, '#ffcf7a', 3); }
    b(0, 3.75, 4.06, 6.6, 1.05, .16, '#3a2a1d'); sign(b, 'LANTERNMARCH', 0, 3.98, 4.18, .118, '#ffcf7a');
    for (const x of [-1.9, 1.9]) for (const z of [4.6, 6.4]) { b(x, 0, z, .16, 1.5, .16, '#3a2a1d'); b(x, 1.5, z, .42, .5, .42, '#ffb347', 4); }
    for (const [x, z, c] of [[-4.4, 4.4, '#e08a2e'], [4.4, 4.4, '#d2622a'], [-4.5, .2, '#e6a93a'], [4.5, -.4, '#e08a2e']]) { b(x, 0, z, .3, 1.3, .3, '#6b5a45'); b(x, 1.3, z, 1.3, 1.3, 1.3, c); b(x, 2.6, z, .8, .5, .8, c); }
    float(0, 10.4, -.6, 1.2, 1.2, 1.2, '#ffb347', 4, .35, 1.3);
  } },
  commonground: { grid: [3, 0], side: 1, top: 11, build(b, float) {
    b(0, 0, 0, 8.4, 2.6, 7, '#f2eee2', 1); b(0, 2.6, 0, 6.2, 2.6, 5, '#e9e4d5', 1); b(0, 5.2, 0, 4, 2.6, 3.4, '#e0dbcb', 1);
    // Every terrace is a garden with somebody's house on it.
    b(0, 2.6, 0, 8.4, .14, 7, '#86bd6a'); b(0, 5.2, 0, 6.2, .14, 5, '#86bd6a'); b(0, 7.8, 0, 4, .14, 3.4, '#86bd6a');
    for (const [x, y, z, c, roof] of [[-3.6, 2.7, 2.7, '#f0b429', '#8a3b2a'], [3.6, 2.7, 2.7, '#3f6fd0', '#24384f'], [-2.6, 5.3, 1.7, '#ff6225', '#7a3122'], [2.6, 5.3, 1.7, '#f4f1ea', '#c9483b'], [-.9, 7.9, .8, '#8f6bff', '#3d2f70']]) {
      b(x, y, z, 1, .8, .9, c); b(x, y + .8, z, 1.2, .25, 1.1, roof); b(x, y + 1.05, z, .7, .22, .7, roof); b(x, y + .22, z + .47, .3, .36, .06, '#ffe2a6', 3);
    }
    for (const [x, y, z] of [[-2.5, 2.7, 3], [2.4, 2.7, 3], [-1.4, 5.3, 2.05], [1.4, 5.3, 2.05], [1.2, 7.9, .9]]) { b(x, y, z, .16, .4, .16, '#6b5a45'); b(x, y + .4, z, .7, .7, .7, '#5fa55a'); }
    b(.4, 7.9, -.6, .2, 2.9, .2, '#3b3c38'); float(.4, 11, -.6, .9, .9, .9, '#5fa55a', 4, .25, 1.2);
    door(b, 3.55, '#5fa55a', '#24221f');
    b(0, 2.62, 3.6, 5.8, 1.1, .16, '#2f5a34'); sign(b, 'COMMONGROUND', 0, 2.92, 3.72, .098, '#e9f5dc');
    for (const x of [-3.6, 3.6]) { b(x, 0, 4.2, .35, 1.1, .35, '#6b5a45'); b(x, 1.1, 4.2, 1.3, 1.3, 1.3, '#6fae5c'); }
  } },
  cretaceous: { grid: [2, 2], side: -1, top: 14, build(b, float) {
    b(0, 0, -.8, 6.6, 3.2, 5, '#e9dfc6', 1); b(0, 3.2, -.8, 5.4, 3, 4, '#ded3b8', 1); b(0, 6.2, -.8, 5.9, .4, 4.4, '#7dba63');
    b(-3.6, 0, 3.6, 1.3, 5.2, 1.3, '#7b684f'); b(3.6, 0, 3.6, 1.3, 5.2, 1.3, '#7b684f'); b(0, 5.2, 3.6, 9, 1.5, 1.5, '#5a4a38');
    b(0, 5.38, 4.38, 7.4, 1.15, .12, '#24331f'); sign(b, 'CRETACEOUS', 0, 5.56, 4.48, .16, '#ffb27f');
    for (const x of [-3.6, 3.6]) { b(x, 6.7, 3.6, .3, .7, .3, '#3b3c38'); b(x, 7.4, 3.6, .7, .7, .7, '#ffb347', 4); }
    // The park's mascot stands on the roof, clear of the gate.
    const y = 2.3;
    b(-.3, 5.9 + y, -.8, 3.6, 1.9, 1.7, '#4f9a49'); b(-.3, 7.8 + y, -.8, 2.4, .5, 1.1, '#5cae54'); b(-.3, 5.75 + y, -.8, 3, .2, 1.3, '#cfe0a0');
    for (const [x, z] of [[-1.5, -.2], [.9, -.2], [-1.5, -1.4], [.9, -1.4]]) b(x, 4.3 + y, z, .7, 1.6, .6, '#448a3f');
    b(1.9, 7 + y, -.8, .9, 2.6, .9, '#4f9a49'); b(2.7, 9.2 + y, -.8, 1.9, 1, 1.1, '#5cae54'); b(3.5, 9 + y, -.8, .5, .45, .9, '#448a3f');
    b(2.9, 9.7 + y, -.25, .32, .32, .12, '#fff8e8'); b(2.95, 9.72 + y, -.18, .16, .22, .1, '#181918');
    b(-2.6, 6.6 + y, -.8, 1.4, 1, 1, '#4f9a49'); b(-3.7, 6.3 + y, -.8, 1.2, .7, .7, '#448a3f'); b(-4.6, 6.1 + y, -.8, .9, .4, .4, '#3d7a39');
    for (const x of [-1.2, -.3, .6]) b(x, 8.3 + y, -.8, .5, .5, .3, '#ff6225');
    door(b, 1.75, '#7b684f', '#2a211a');
    // Ferns, and an egg waiting to hatch.
    for (const [x, z] of [[-4.3, 1.6], [4.3, 1.4], [-2.3, 4.6], [2.4, 4.8], [-4.4, -2.6]]) { b(x, 0, z, .3, .9, .3, '#6b5a45'); b(x, .9, z, 1.7, .2, .4, '#5c9a50'); b(x, .95, z, .4, .2, 1.7, '#6fae5c'); }
    b(-2.1, 0, 2.6, 1.3, .3, 1.1, '#a08a5f'); float(-2.1, .35, 2.6, .7, .9, .7, '#fff3da', 2, .05, 5);
  } },
  servers: { grid: [-1, 2], side: 1, top: 13.4, build(b) {
    b(0, 0, 0, 9.4, 1, 7, '#4a4f56'); b(0, 1, -.3, 9, 7.6, 4.6, '#3a4048');
    for (const x of [-3.2, 0, 3.2]) {
      b(x, 1, 0, 2.5, 8.4, 6, '#2c3138'); b(x, 9.4, 0, 1.4, .6, 2, '#565c65');
      // Each cabinet is a rack of drives with their activity lights.
      for (let y = x ? 1.5 : 4.4; y < 8.9; y += .74) {
        b(x, y, 3.02, 2.1, .52, .12, '#474e58');
        b(x - .75, y + .17, 3.12, .2, .2, .08, rand() > .3 ? '#7ee081' : '#ff6225', 4);
        b(x + .25, y + .2, 3.12, .5 + rand() * .7, .12, .08, pick(['#58c9f0', '#7ee081', '#ff8a55']), 3);
      }
    }
    for (const x of [-1.6, 1.6]) { b(x, 1, 2.2, .3, 8, .3, '#ff6225'); b(x, 1, 2.6, .18, 8, .18, '#3f6fd0'); }
    door(b, 3.15, '#7ee081', '#15181c', '#bff5c0', 1.6, 2.6); b(0, 0, 4.2, 3, .5, 1.4, '#5b616a');
    b(0, 9.7, 2.5, 7.6, 1.9, .35, '#15181c'); for (const x of [-3, 3]) b(x, 9.4, 2.2, .3, 1.2, .3, '#565c65'); sign(b, 'SERVERS', 0, 10, 2.74, .26, '#7ee081');
    for (const x of [-4.2, 4.2]) { b(x, 1, 3.1, .5, .9, .5, '#2c3138'); b(x, 1.9, 3.1, .5, .5, .5, '#7ee081', 4); }
  } },
  quantum: { grid: [-3, 1], side: -1, top: 12.4, build(b, float) {
    b(0, 0, 0, 7, 4, 6, '#ece7fa', 1); b(0, 4, 0, 4.2, 3, 4, '#ddd5f6', 1); b(0, 4, 0, 7.2, .3, 6.2, '#5b4bb0'); b(0, 7, 0, 4.6, .4, 4.4, '#5b4bb0');
    b(-2.6, 7.4, 0, .4, 4.2, .4, '#6d5bd0'); b(2.6, 7.4, 0, .4, 4.2, .4, '#6d5bd0'); b(0, 11.6, 0, 5.6, .4, .4, '#6d5bd0');
    // Two qubits share the frame.
    float(-1.1, 8.6, 0, 1.2, 1.2, 1.2, '#8f6bff', 4, .7, 1.1); float(1.1, 9.3, 0, 1.2, 1.2, 1.2, '#ff6225', 4, .7, 1.45);
    b(0, 7.4, 0, 3.4, .25, 1.4, '#3d2f86'); for (const x of [-1.1, 1.1]) b(x, 7.65, 0, .7, .12, .7, '#c9baff', 3);
    door(b, 3.05, '#8f6bff', '#2a2540', '#d9ccff'); b(0, 2.6, 3.4, 3.4, .2, .8, '#8f6bff');
    b(0, 2.86, 3.06, 5.6, 1.12, .16, '#2a2540'); sign(b, 'QUANTUM', 0, 3.02, 3.18, .16, '#c9baff');
    for (const [x, c] of [[-3.8, '#8f6bff'], [3.8, '#ff6225']]) { b(x, 0, 4, .9, .6, .9, '#d6cdf3'); b(x, .6, 4, .5, .5, .5, c, 4); }
  } },
};
// The last block in town is still going up: this is where the walk ends.
const WORKS = { grid: [1, 1], build(b, float) {
  b(0, 0, 0, 9.4, .12, 9.4, '#c9b48e'); b(-1.6, 0, 0, 5, 2.6, 5, '#f1efe8', 1);
  for (let floor = 0; floor < 3; floor++) {
    const y = 2.6 + floor * 1.9;
    for (const x of [-3.9, -1.6, .7]) for (const z of [-2.3, 2.3]) b(x, y, z, .24, 1.7, .24, '#ff6225');
    b(-1.6, y + 1.7, 0, 5, .2, 5, floor < 2 ? '#cfccc2' : '#b9b6ac');
  }
  for (const x of [-3.9, .7]) for (const z of [-2.3, 2.3]) b(x, 8.3, z, .2, 1.1, .2, '#ff6225');
  // The crane, and the block it is bringing down.
  for (let y = 0; y < 15; y += 1.5) { b(3.4, y, -1.8, .9, .2, .9, '#f0b429'); for (const [x, z] of [[-.36, -.36], [.36, -.36], [-.36, .36], [.36, .36]]) b(3.4 + x, y, -1.8 + z, .14, 1.5, .14, '#f0b429'); }
  b(3.4, 15, -1.8, 1.3, 1.1, 1.3, '#f4f1ea'); b(3.4, 15.2, -1.12, 1, .6, .1, '#24221f'); b(.2, 16.1, -1.8, 11.4, .35, .5, '#f0b429'); b(3.4, 16.4, -1.8, .3, 1.6, .3, '#f0b429');
  b(5.2, 15.1, -1.8, 1.3, 1.1, 1, '#565c65'); b(-1.6, 15.85, -1.8, .8, .3, .8, '#24221f'); b(-5.4, 16.1, -1.8, .3, .3, .3, '#ff4a2a', 4); b(3.4, 18, -1.8, .3, .3, .3, '#ff4a2a', 4);
  float(-1.6, 11.6, -1.8, 1.9, 1.9, 1.9, '#ff6225', 3, 1.5, .55); float(-1.6, 13.5, -1.8, .5, .3, .5, '#24221f', 2, 1.5, .55);
  float(-1.6, 13.8, -1.8, .07, 2.1, .07, '#24221f', 2, 1.5, .55, 15.85);
  for (const [x, z, c] of [[3.5, 3, '#c9483b'], [2.2, 3.4, '#f4f1ea'], [3.6, 1.6, '#3f6fd0']]) b(x, .12, z, 1.1, .9, 1.1, c);
  for (let i = -4; i <= 4; i++) if (Math.abs(i) > .5) { b(i, 0, 4.6, .8, .75, .1, i % 2 ? '#ff6225' : '#f4f1ea'); }
  for (const x of [-4.5, 4.5]) { b(x, 0, 4.4, .16, 3, .16, '#3b3c38'); b(x, 3, 4.4, .6, .4, .3, '#fff1c4', 3); }
} };

const WALLS = ['#f4efe2', '#ece2cd', '#e9d3b8', '#dfb99a', '#d98f6c', '#c9d6cf', '#b9cdd6', '#f0d9a0', '#e6e3da', '#d8c6b6', '#a9bfae', '#efe6d8'];
const AWNINGS = ['#ff6225', '#c9483b', '#3f6fd0', '#4f9a49', '#f0b429', '#6d5bd0'];
const key = (x, z) => x + ',' + z;
const taken = new Map();
for (const [name, site] of [...Object.entries(SITES), ['works', WORKS]]) {
  taken.set(key(...site.grid), name);
  // The block the camera comes down over is kept open.
  taken.set(key(site.grid[0], site.grid[1] + 1), 'plaza');
}
const live = [];
function tree(x, z, y = SLAB) {
  const tall = .9 + rand() * .8, wide = 1.1 + rand() * .7, leaf = pick(LEAVES);
  box(still, x, y, z, .32, tall, .32, '#6b5a45');
  box(still, x, y + tall, z, wide, wide * .8, wide, leaf);
  box(still, x, y + tall + wide * .8, z, wide * .6, wide * .35, wide * .6, leaf);
}
box(still, 0, -3, 0, SHORE * 2, 3, SHORE * 2, '#dedcd3', 0);
box(still, 0, -3, 0, 900, 1.9, 900, '#6fb3c6', 5);
for (let gx = -REACH; gx <= REACH; gx++) for (let gz = -REACH; gz <= REACH; gz++) {
  const cx = gx * PITCH, cz = gz * PITCH, what = taken.get(key(gx, gz));
  box(still, cx, 0, cz, HALF * 2, SLAB, HALF * 2, what === 'plaza' ? '#e2d7c0' : '#dfd9cb');
  // A street lamp on two corners of every block; they come on after dark.
  for (const [x, z] of [[-4.7, 4.7], [4.7, -4.7]]) {
    box(still, cx + x, SLAB, cz + z, .14, 2.3, .14, '#3b3c38');
    box(still, cx + x, SLAB + 2.3, cz + z, .42, .26, .42, '#ffe2a6', 3);
  }
  if (what === 'plaza') {
    // Only low hedges here, so nothing stands between the camera and the door.
    for (const z of [-3.9, -2.3, 2.3, 3.9]) for (const x of [-4.2, 4.2]) {
      box(still, cx + x, SLAB, cz + z, .9, .5, 1.3, '#7dba63');
      box(still, cx + x + (rand() - .5) * .4, SLAB + .5, cz + z + (rand() - .5) * .8, .22, .16, .22, pick(['#ff6225', '#f0b429', '#e87fa8']));
    }
    box(still, cx, SLAB, cz + 3, 1.6, .35, 1.6, '#8fd0de'); box(still, cx, SLAB + .35, cz + 3, .5, .6, .5, '#ff6225', 3);
    continue;
  }
  if (what) {
    const site = what === 'works' ? WORKS : SITES[what];
    site.at = [cx, SLAB, cz]; wild = false;
    site.build((x, y, z, sx, sy, sz, color, kind = 2, seed) => box(still, cx + x, SLAB + y, cz + z, sx, sy, sz, color, kind < 3 ? kind + .25 : kind, seed),
      (x, y, z, sx, sy, sz, color, kind, lift, pace, hung) => {
        live.push({ id: box(moving, cx + x, SLAB + y, cz + z, sx, sy, sz, color, kind === 2 ? 2.25 : kind), y: SLAB + y, tall: sy, lift, pace, hung });
      });
    wild = true;
    continue;
  }
  if (rand() < .16) {
    box(still, cx, SLAB, cz, HALF * 2 - .6, .08, HALF * 2 - .6, '#a9cf86');
    box(still, cx, SLAB, cz, 1.1, .1, HALF * 2 - .6, '#e9dfc6'); box(still, cx, SLAB, cz, 3, .16, 3, '#8fd0de');
    for (let i = 0; i < 9; i++) { const x = (rand() - .5) * 8, z = (rand() - .5) * 8; if (Math.hypot(x, z) > 2.8 && Math.abs(x) > 1) tree(cx + x, cz + z); }
    continue;
  }
  // One, two or four lots to a block, taller toward the middle of town.
  const lots = pick([[[0, 0, 8.6, 8.6]], [[-2.3, 0, 4, 8.6], [2.3, 0, 4, 8.6]], [[0, -2.3, 8.6, 4], [0, 2.3, 8.6, 4]],
    [[-2.3, -2.3, 4, 4], [2.3, -2.3, 4, 4], [-2.3, 2.3, 4, 4], [2.3, 2.3, 4, 4]]]);
  const centre = 1 - Math.min(1, Math.hypot(gx, gz) / (REACH * 1.3));
  for (const [x, z, w, d] of lots) {
    const tall = 2.4 + rand() * (3 + centre * 4.4), wall = rand() < .05 ? '#4a5058' : pick(WALLS);
    const sx = w - rand() * .8, sz = d - rand() * .8;
    box(still, cx + x, SLAB, cz + z, sx, tall, sz, wall, 1);
    let top = SLAB + tall, wide = sx, deep = sz;
    if (rand() < .4 && tall < 7.5) {
      const more = 1.4 + rand() * 2;
      wide = sx * .62; deep = sz * .62;
      box(still, cx + x, top, cz + z, wide, more, deep, wall, 1);
      top += more;
    }
    if (rand() < .3) box(still, cx + x, SLAB + 1.15, cz + z + sz / 2 + .22, sx * .8, .14, .5, pick(AWNINGS));
    // What people keep on their roofs.
    const roof = rand(), rx = cx + x + (rand() - .5) * wide * .3, rz = cz + z + (rand() - .5) * deep * .3;
    if (roof < .34) { box(still, rx, top, rz, .8, .45, .8, '#b9b6ac'); box(still, rx - .9, top, rz + .2, .5, .3, .5, '#cfccc2'); }
    else if (roof < .48) { box(still, cx + x, top, cz + z, wide * .84, .12, deep * .84, '#8fc073'); box(still, rx, top + .12, rz, .7, .6, .7, '#5c9a50'); }
    else if (roof < .6) { for (const px of [-.3, .3]) for (const pz of [-.3, .3]) box(still, rx + px, top, rz + pz, .1, .6, .1, '#6b5a45'); box(still, rx, top + .6, rz, .95, .95, .95, '#a4764f'); box(still, rx, top + 1.55, rz, .6, .25, .6, '#7b5a3c'); }
    else if (roof < .7) box(still, cx + x, top, cz + z, wide * .6, .24, deep * .6, '#ff6225');
    else if (roof < .8) { box(still, rx, top, rz, .16, 1.8, .16, '#3b3c38'); box(still, rx, top + 1.8, rz, .2, .2, .2, '#ff4a2a', 4); }
    else if (roof < .9) for (const pz of [-.5, .5]) box(still, rx, top + .05, rz + pz, 1.3, .1, .7, '#35577d');
  }
}
// Traffic comes and goes through a tunnel mouth at each end of every road.
for (let i = -REACH; i < REACH; i++) for (const end of [-1, 1]) for (const along of [0, 1]) {
  const lane = (i + .5) * PITCH;
  const put = (far, y, long, tall, wide, color) => along ? box(still, end * far, y, lane, long, tall, wide, color) : box(still, lane, y, end * far, wide, tall, long, color);
  put(SHORE - 1.6, 1.3, 3, .5, 4.6, '#b9b2a2'); put(SHORE - 1.4, 0, 2.2, 1.3, 3.4, '#15161a');
  for (const side of [-1, 1]) along ? box(still, end * (SHORE - 1.6), 0, lane + side * 2, 3, 1.3, .6, '#c9c2b2') : box(still, lane + side * 2, 0, end * (SHORE - 1.6), .6, 1.3, 3, '#c9c2b2');
}
// Trees stand along the promenade between the tunnels.
for (let i = -REACH; i <= REACH; i++) for (const end of [-1, 1]) for (const step of [-3, 0, 3]) {
  tree(i * PITCH + step, end * (SHORE - 1.4), 0); tree(end * (SHORE - 1.4), i * PITCH + step, 0);
}
// Out at sea: a lighthouse on the harbour wall and a few small islands.
box(still, SHORE + 7, -3, -30, 16, 3.2, 3, '#c9c2b2');
for (let i = 0; i < 6; i++) box(still, SHORE + 13, .2 + i * 1.7, -30, 2.6 - i * .2, 1.7, 2.6 - i * .2, i % 2 ? '#f4f1ea' : '#ff6225');
box(still, SHORE + 13, 10.4, -30, 2.2, .3, 2.2, '#3b3c38'); box(still, SHORE + 13, 10.7, -30, 1.1, 1.1, 1.1, '#fff1c4', 4); box(still, SHORE + 13, 11.8, -30, 1.7, .5, 1.7, '#ff6225');
box(still, -SHORE - 5, -3, 18, 12, 3, 2.4, '#a08a5f'); box(still, -SHORE - 11, -3, 18, 2.4, 3, 9, '#a08a5f');
for (const [x, z, size] of [[-52, -112, 15], [18, -126, 22], [86, -104, 13], [-118, -58, 17], [124, -34, 14], [-112, 44, 11], [112, 52, 12]]) {
  box(still, x, -3, z, size * 1.25, 2.2, size, '#ead9ae'); box(still, x, -.8, z, size, 1.4, size * .78, '#8fc073');
  box(still, x - size * .1, .6, z, size * .62, size * .14, size * .5, '#7dba63'); box(still, x - size * .16, .6 + size * .14, z, size * .34, size * .13, size * .3, '#9aa08f');
  for (let i = 0; i < 6; i++) tree(x + (rand() - .5) * size * .85, z + size * (.27 + rand() * .1), .6);
}

// Traffic lights stand on the two corners of each junction without a lamp.
// Every junction gives each road its turn, with a pause between to clear.
const EDGE = SHORE - 1.2, CYCLE = 11, GREEN = 3.7;
const signals = [];
const LIGHTS = { go: hex('#4fd07a'), slow: hex('#ffc13d'), stop: hex('#ff4a34') };
for (let i = -REACH; i < REACH; i++) for (let j = -REACH; j < REACH; j++) {
  const x = (i + .5) * PITCH, z = (j + .5) * PITCH, one = { offset: (i + j) & 1 ? CYCLE / 2 : 0, lenses: [] };
  for (const corner of [-2.3, 2.3]) {
    box(still, x + corner, SLAB, z + corner, .12, 1.7, .12, '#3b3c38'); box(still, x + corner, SLAB + 1.7, z + corner, .32, .8, .32, '#24272c');
    for (const along of [true, false]) one.lenses.push({ along, x: x + corner, z: z + corner, id: box(moving, 0, 0, 0, 1, 1, 1, '#ff4a34', 3) });
  }
  signals.push(one);
}
function signal(along, offset, time) {
  const at = (time + offset + (along ? 0 : CYCLE / 2)) % CYCLE;
  return at < GREEN ? 'go' : at < GREEN + 1 ? 'slow' : 'stop';
}
const lanes = [];
for (let i = -REACH; i < REACH; i++) for (const along of [true, false]) for (const way of [-1, 1]) {
  const lane = (i + .5) * PITCH + way * (along ? .95 : -.95), count = 1 + Math.floor(rand() * 2.6), cars = [];
  for (let n = 0; n < count; n++) {
    const bus = rand() < .14, color = bus ? pick(['#ff6225', '#3f6fd0']) : pick(['#ff6225', '#24272c', '#f4f1ea', '#3f6fd0', '#f0b429', '#c9483b', '#58a79b']);
    // Everyone sets off from the middle of a block, clear of the junctions.
    const block = Math.floor((n + rand() * .8) / count * (REACH * 2 - 1)) - REACH + 1;
    cars.push({ at: block * PITCH, pace: 0, top: 4.5 + rand() * 3, long: bus ? 3.4 : 1.9, bus,
      wheels: box(moving, 0, 0, 0, 1, 1, 1, '#17181b'), body: box(moving, 0, 0, 0, 1, 1, 1, color), cab: box(moving, 0, 0, 0, 1, 1, 1, bus ? '#2b3a48' : '#22282e'),
      roof: box(moving, 0, 0, 0, 1, 1, 1, color), lamp: box(moving, 0, 0, 0, 1, 1, 1, '#fff1c4', 3), tail: box(moving, 0, 0, 0, 1, 1, 1, '#e0341f', 3),
      beam: box(beams, 0, 0, 0, 1, 1, 1, '#ffe7b0', 7, along ? (way > 0 ? 0 : 1) : (way > 0 ? 2 : 3)) });
  }
  lanes.push({ i, along, way, lane, cars });
}
// The van a visitor can drive. Traffic treats it like anyone else on the road.
const van = { on: false, x: 0, z: 0, dir: Math.PI, pace: 0 };
// Cars slow for a red light and for whoever is in front.
function drive(time, step) {
  for (const { i, along, way, lane, cars } of lanes) for (const car of cars) {
    const nose = car.at + car.long / 2;
    let room = 1e3;
    for (const other of cars) if (other !== car) {
      const gap = (((other.at - car.at) % (EDGE * 2)) + EDGE * 2) % (EDGE * 2);
      room = Math.min(room, gap - (other.long + car.long) / 2 - .8);
    }
    // Only from in front, though: a nudge from the side doesn't hold anyone up.
    if (van.on && Math.abs((along ? van.z : van.x) - lane) < .95) {
      const gap = (along ? van.x : van.z) * way - car.at;
      if (gap > 0) room = Math.min(room, gap - car.long / 2 - 1.7);
    }
    // The next junction ahead, and where to stop for it.
    const next = Math.floor((nose + 3.3) / PITCH + .5) + .5, stop = next * PITCH - 3.7 - nose;
    if (Math.abs(next) < REACH) {
      const cross = way * next - .5, offset = (i + cross) & 1 ? CYCLE / 2 : 0;
      // A light that changes too late to stop for is driven through.
      if (signal(along, offset, time) !== 'go' && stop > car.pace * car.pace / 22 - .1) room = Math.min(room, stop);
    }
    const want = Math.min(car.top, Math.sqrt(2 * 7 * Math.max(0, room)));
    car.braking = want < car.pace - .05 || car.pace < .1;
    car.pace += clamp(want - car.pace, -14 * step, 4 * step);
    car.at += Math.min(car.pace * step, Math.max(0, room));
    if (car.at > EDGE) car.at -= EDGE * 2;
  }
}
// A raised railway follows the waterfront all the way round the town, clear of
// everywhere the camera goes, with a station halfway along each side. Two trains share it, half a lap apart.
const RAIL = SHORE - 4.4, DECK = 5.2, LAP = RAIL * 8;
for (const side of [-1, 1]) for (const along of [true, false]) {
  const put = (far, y, across, long, tall, wide, color, kind) => along ? box(still, far, y, side * RAIL + across, long, tall, wide, color, kind) : box(still, side * RAIL + across, y, far, wide, tall, long, color, kind);
  put(0, DECK - .45, 0, RAIL * 2 + (along ? 1.9 : -1.9), .45, 1.9, '#b9b2a2');
  for (const rail of [-.45, .45]) put(0, DECK, rail, RAIL * 2 + (along ? 1 : -1), .08, .12, '#565c65');
  for (let i = -REACH; i <= REACH; i++) for (const step of [-3, 3]) { put(i * PITCH + step, 0, 0, .5, DECK - .45, .5, '#cfc8b8'); put(i * PITCH + step, DECK - .8, 0, .8, .35, 1.6, '#cfc8b8'); }
  for (const edge of [-1, 1]) {
    put(0, DECK - .2, edge * 1.45, 9, .5, .9, '#e6e3da'); put(0, DECK + .3, edge * 1.08, 9, .04, .12, '#f0b429');
    for (const step of [-3.6, 0, 3.6]) put(step, DECK + .3, edge * 1.6, .14, 1.9, .14, '#3b3c38');
    put(0, DECK + 2.2, edge * 1.5, 8.4, .16, 1.1, '#ff6225'); put(0, DECK + 2.08, edge * 1.5, 7.6, .1, .3, '#fff1c4', 3);
  }
}
const trains = ['#3f6fd0', '#ff6225'].map((color, n) => ({ start: n * 2, cars: Array.from({ length: 12 }, (_, i) => ({
  back: i * 1.36 + Math.floor(i / 4) * .3,
  body: box(moving, 0, 0, 0, 1, 1, 1, '#f4f1ea'), belt: box(moving, 0, 0, 0, 1, 1, 1, color),
  glass: box(moving, 0, 0, 0, 1, 1, 1, i ? '#ffe9b8' : '#2b3a48', i ? 3 : 2), roof: box(moving, 0, 0, 0, 1, 1, 1, '#cfccc2'),
})) }));
// Where on the loop a train's nose is: it eases between stations and waits.
function ride(time, start) {
  const leg = time / 23 + start, whole = Math.floor(leg);
  return (whole + smooth(.18, 1, leg - whole)) * LAP / 4 + RAIL + 8;
}
function onLoop(far) {
  const run = ((far % LAP) + LAP) % LAP, side = Math.floor(run / (LAP / 4)), at = run % (LAP / 4) - RAIL;
  // Each side is measured from its middle, where the station is.
  return side === 0 ? [at, -RAIL] : side === 1 ? [RAIL, at] : side === 2 ? [-at, RAIL] : [-RAIL, -at];
}
// The passenger's view: above the train, a little behind its nose, turned in
// toward the town. Averaging along the track rounds off the corners.
function aboard(time, tall) {
  // A tall screen sees less to each side, so it looks further along the track.
  const inward = tall ? .97 : .9;
  const nose = ride(time, trains[0].start), eye = [0, DECK + 3.7, 0], ahead = [0, DECK + 1.4, 0];
  for (let i = -5; i <= 5; i++) {
    const [x, z] = onLoop(nose - 9 + i), [u, w] = onLoop(nose + 10 + i * 1.6);
    eye[0] += x / 11; eye[2] += z / 11; ahead[0] += u / 11 * inward; ahead[2] += w / 11 * inward;
  }
  return { eye, ahead };
}
// Now and then a whale comes up off the north or the south shore.
const WHALE = 34;
const whale = [[0, 0, 5.4, 1.9, 2.4, '#3d5a78'], [.3, -.35, 4.6, .5, 2.1, '#c9d6dc'], [-3.5, .25, 1.9, 1, 1.2, '#3d5a78'], [-4.9, .75, 1, .35, 3, '#34506c'], [-.6, 1.9, 1, .7, .3, '#34506c'], [1.9, .75, .2, .2, 2.46, '#15161a']]
  .map(([far, y, long, tall, wide, color]) => ({ far, y, long, tall, wide, id: box(moving, 0, -50, 0, 0, 0, 0, color) }));
const spout = Array.from({ length: 9 }, () => box(moving, 0, -50, 0, 0, 0, 0, '#ffffff'));
function surface(time) {
  const turn = Math.floor(time / WHALE), t = (time % WHALE) / 9, up = t < 1, side = turn & 1 ? 1 : -1, way = turn & 2 ? 1 : -1;
  const x = way * (-14 + t * 26) + (turn % 3) * 12, y = -4.6 + Math.sin(Math.PI * t) * 4.1, z = side * (SHORE + 12);
  for (const part of whale) place(part.id, x + part.far * way, up ? y + part.y : -50, z, part.long, part.tall, part.wide);
  spout.forEach((id, i) => {
    const age = (t - .42) * 9 - i * .09, on = up && age > 0 && age < 1.5, size = on ? .5 - age * .2 : 0;
    place(id, x + (1.2 + Math.sin(i * 2.4) * age * .7) * way, on ? y + 1.9 + age * 4.4 - age * age * 2.9 : -50, z + Math.cos(i * 2.4) * age * .7, size, size, size);
  });
}
// Boats pass along the shore.
const boats = [];
for (const [lane, along, way, speed, hull, sail] of [[-86, true, 1, 1.6, '#f4f1ea', '#ff6225'], [88, false, -1, 1.3, '#c9483b', '#f4f1ea'], [-84, false, 1, 1.5, '#24384f', '#f0b429'], [84, true, -1, 1.2, '#f4f1ea', '#3f6fd0'], [-98, true, -1, 2.2, '#24384f', null]]) {
  const long = sail ? 3.6 : 9, wide = sail ? 1.3 : 2.6;
  const part = (far, y, l, t, w, color, kind) => ({ far, y, l, t, w, id: box(moving, 0, 0, 0, 1, 1, 1, color, kind) });
  boats.push({ lane, along, way, speed, start: rand() * 240, parts: [part(0, -1.3, long, .8, wide, hull), part(-way * long * .1, -.5, long * .5, .25, wide * .7, '#d9c49a'),
    ...(sail ? [part(0, -.3, .12, 4.4, .12, '#6b5a45'), part(-.75, .5, 1.3, 3, .1, sail), part(.6, .5, .9, 2, .1, '#ffffff')]
      : [part(-way * 2.6, -.3, 2, 2.2, 1.8, '#f4f1ea'), part(way * .4, -.3, 1.8, 1, 1.8, '#ff6225'), part(way * 2.4, -.3, 1.8, 1, 1.8, '#3f6fd0'), part(way * .4, .7, 1.8, 1, 1.8, '#5fa55a'), part(-way * 2.6, 1.9, .4, .9, .4, '#ff6225')])] });
}
// People walk the pavement around their block.
const people = [];
for (let i = 0; i < 90; i++) {
  const gx = Math.floor(rand() * (REACH * 2 + 1)) - REACH, gz = Math.floor(rand() * (REACH * 2 + 1)) - REACH;
  people.push({ x: gx * PITCH, z: gz * PITCH, pace: (.7 + rand() * .7) * (rand() < .5 ? 1 : -1), start: rand() * 40,
    legs: box(moving, 0, 0, 0, .22, .25, .22, '#2f333a'), body: box(moving, 0, 0, 0, .3, .4, .3, pick(['#ff6225', '#3f6fd0', '#f4f1ea', '#5fa55a', '#8f6bff', '#c9483b', '#f0b429'])),
    head: box(moving, 0, 0, 0, .26, .26, .26, pick(['#e8c39e', '#c99873', '#8d5f3f', '#f1d3b3'])) });
}
// Two hot-air balloons drift slowly round the edge of town.
const balloons = [];
for (const [color, band, far, high, pace, turn] of [['#ff6225', '#f4f1ea', 44, 25, .045, 0], ['#3f6fd0', '#f0b429', 58, 31, -.03, 2.4]]) {
  balloons.push({ far, high, pace, turn,
    top: box(moving, 0, 0, 0, 2.2, .9, 2.2, color), body: box(moving, 0, 0, 0, 3.2, 2.6, 3.2, color), band: box(moving, 0, 0, 0, 3.3, .5, 3.3, band),
    neck: box(moving, 0, 0, 0, 1.8, .8, 1.8, color), basket: box(moving, 0, 0, 0, .9, .7, .9, '#6b5a45'), flame: box(moving, 0, 0, 0, .35, .4, .35, '#ffb347', 4) });
}
// Gulls circle the harbour side of town.
const gulls = [];
for (let i = 0; i < 11; i++) gulls.push({ far: 20 + rand() * 38, high: 17 + rand() * 9, pace: .1 + rand() * .08, turn: rand() * 7,
  body: box(moving, 0, 0, 0, .3, .2, .3, '#ffffff', 6), left: box(moving, 0, 0, 0, 1, .08, .3, '#ffffff', 6), right: box(moving, 0, 0, 0, 1, .08, .3, '#ffffff', 6) });
// Clouds keep to the far side, clear of the view down into town.
const clouds = [];
for (let i = 0; i < 9; i++) {
  const parts = [];
  for (let j = 0; j < 4; j++) parts.push({ id: box(moving, 0, 0, 0, 4 + rand() * 5, 1.2 + rand() * 1.4, 3 + rand() * 3, '#ffffff', 6), dx: (j - 1.5) * 2.8, dy: rand() * .9, dz: (rand() - .5) * 2.4 });
  clouds.push({ parts, x: (rand() - .5) * SHORE * 2.6, y: 24 + rand() * 14, z: -SHORE * (1 + rand() * .9), speed: .5 + rand() * .7 });
}

// The holidays bring a tree to the square by the building site.
const festive = month === 11 || (month === 0 && today.getDate() < 7);
if (festive) {
  const x = WORKS.at[0], z = WORKS.at[2] + PITCH - 1;
  box(still, x, SLAB, z, 2.6, .5, 2.6, '#c9483b'); box(still, x, SLAB + .5, z, .7, .9, .7, '#6b5a45');
  [4.6, 3.8, 3, 2.2, 1.3].forEach((wide, i) => {
    const y = SLAB + 1.3 + i * 1.25;
    box(still, x, y, z, wide, .95, wide, '#3f7d46', 2.25); box(still, x, y + .95, z, wide * .7, .3, wide * .7, '#4b8c50', 2.25);
    for (let k = 0; k < 8; k++) {
      const turn = (k + i * .5) / 8 * Math.PI * 2, reach = wide / 2 / Math.max(Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn)));
      box(still, x + Math.cos(turn) * reach, y + .2 + (k % 2) * .3, z + Math.sin(turn) * reach, .24, .24, .24, ['#ff6225', '#ffd36b', '#7ff0ea', '#e87fa8'][(k + i) % 4], 4);
    }
  });
  box(still, x, SLAB + 7.5, z, .3, 1.1, .3, '#ffd36b', 3); box(still, x, SLAB + 7.9, z, 1, .3, .3, '#ffd36b', 3);
  for (const [dx, dz, color] of [[-2, 1.6, '#3f6fd0'], [2.1, 1.3, '#ff6225'], [1.4, 2.3, '#f4f1ea']]) { box(still, x + dx, SLAB, z + dz, .9, .7, .9, color); box(still, x + dx, SLAB, z + dz, .22, .74, .94, '#ffd36b'); }
}

// Visitors can finish the building the walk ends at, a floor at a time and
// then the roof. The browser remembers how far they got.
const PAINT = ['#f0b429', '#58a79b', '#e87fa8', '#3f6fd0', '#c9483b', '#8fc073'];
const tower = { done: 0, color: Math.floor(Math.random() * PAINT.length), parts: [] };
{
  const [x, , z] = WORKS.at;
  for (let floor = 0; floor < 3; floor++) tower.parts.push({ floor, x: x - 1.6, y: SLAB + 2.6 + floor * 1.9, z, wide: 4.9, tall: 1.7, deep: 4.9, id: box(moving, 0, -50, 0, 0, 0, 0, '#ffffff', 1.25) });
  for (const [dx, dy, dz, wide, tall, deep, color, kind] of [[0, 0, 0, 4.7, .16, 4.7, '#8fc073', 2.25], [-1.3, .16, -1.2, 1.3, 1, 1.3, '#5c9a50', 2.25], [1.4, .16, 1.3, .9, .7, .9, '#6fae5c', 2.25],
    [1.3, .16, -1.3, 1.5, .9, 1.4, '#f4f1ea', 2.25], [-1.4, .16, 1.4, .1, 1.7, .1, '#3b3c38', 2.25], [-1, 1.2, 1.4, .8, .6, .08, '#ff6225', 3]])
    tower.parts.push({ floor: 3, x: x - 1.6 + dx, y: SLAB + 8.3 + dy, z: z + dz, wide, tall, deep, id: box(moving, 0, -50, 0, 0, 0, 0, color, kind) });
  for (const part of tower.parts) part.up = 0;
}
// Seven golden cubes are hidden around town. The browser remembers which have
// been found, and finding them all turns the trains to gold.
const GOLD = '#ffc21f';
const golds = [
  { hint: 'One is on the roof where the code gets written.', at: () => [SITES.studio.at[0] + 1, 10.4, SITES.studio.at[2] + .3] },
  { hint: 'A dinosaur is wearing one as a hat.', at: () => [SITES.cretaceous.at[0] + 2.7, 12.9, SITES.cretaceous.at[2] - .8] },
  { hint: 'One has been left on the doorstep of the game servers.', at: () => [SITES.servers.at[0] - 2.9, .5, SITES.servers.at[2] + 4.6] },
  { hint: 'One sits above the light that guides the boats in. The train passes it.', at: () => [SHORE + 13, 12.6, -30] },
  { hint: 'One hangs beneath the orange balloon.', at: time => { const { turn, pace, far, high } = balloons[0], a = turn + time * pace; return [Math.cos(a) * far, high + Math.sin(time * .4 + turn) * 1.2 - 4.1, Math.sin(a) * far]; } },
  { hint: 'One is balanced on the crane, where the walk ends.', at: () => [WORKS.at[0] - 4.6, 16.8, WORKS.at[2] - 1.8] },
  { hint: 'One is riding on the front of a train.', at: time => { const [x, z] = onLoop(ride(time, trains[0].start)); return [x, DECK + 1.75, z]; } },
].map(gold => ({ ...gold, got: false, gone: 0, spot: [0, 0, 0], id: box(moving, 0, -50, 0, 0, 0, 0, GOLD, 4, .3) }));
const crumbs = Array.from({ length: 12 }, () => box(moving, 0, -50, 0, 0, 0, 0, GOLD, 4, .3));
let burst = null, gilded = false;
const left = () => golds.filter(gold => !gold.got).length;
try { for (const n of (localStorage.getItem('voxelbox-gold') || '').split(',')) if (golds[+n] && n !== '') golds[+n].got = true; } catch { /* Nothing is remembered where storage is turned off. */ }
function glint(time) {
  golds.forEach((gold, i) => {
    if (gold.got) { place(gold.id, 0, -50, 0, 0, 0, 0); return; }
    // Turning on the spot: the cube narrows one way as it widens the other.
    const spin = Math.abs(Math.cos(time * 1.6 + i)), [x, y, z] = gold.spot = gold.at(time);
    place(gold.id, x, y + Math.sin(time * 2 + i) * .12, z, .5 + spin * .5, .95, 1 - spin * .5);
  });
  const age = burst ? time - burst.born : 9;
  crumbs.forEach((id, i) => {
    const turn = i * 2.4, far = age * 3.2, size = age < 1.1 ? .34 * (1 - age / 1.1) : 0;
    if (size) place(id, burst.at[0] + Math.cos(turn) * far, burst.at[1] + .5 + age * (3 + i % 3) - age * age * 4, burst.at[2] + Math.sin(turn) * far, size, size, size);
    else place(id, 0, -50, 0, 0, 0, 0);
  });
  if (!gilded && !left()) {
    gilded = true;
    for (const { cars } of trains) for (const car of cars) { movingData.set(hex(GOLD), car.belt * 11 + 6); movingData.set(hex(GOLD), car.roof * 11 + 6); movingData.set(hex('#ffe08a'), car.body * 11 + 6); for (const id of [car.belt, car.roof, car.body]) movingData[id * 11 + 9] = 2.25; }
  }
}
// The van itself, facing its own way: drawn apart from the rest of the city so
// that it can turn freely. Its headlights' beam comes last.
const vanBoxes = [];
for (const x of [-.44, .44]) for (const z of [-.62, .66]) box(vanBoxes, x, 0, z, .16, .4, .42, '#17181b', 2, .5);
for (const [x, y, z, wide, tall, long, color, kind] of [[0, .18, 0, .92, .34, 2.1, '#ff6225', 2.25], [0, .52, -.3, .92, .66, 1.5, '#ff6225', 2.25], [0, .52, .62, .88, .42, .36, '#2b3a48', 2], [0, .94, .56, .9, .1, .4, '#f4f1ea', 2.25],
  [0, .6, -.3, .95, .3, .7, '#f4f1ea', 2.25], [0, 1.18, -.35, .7, .42, .7, '#c9955c', 2.25], [0, 1.6, -.35, .72, .02, .14, '#f4f1ea', 2.25], [0, 1.19, -.35, .14, .42, .72, '#f4f1ea', 2.25],
  [-.32, .28, 1.05, .2, .14, .06, '#fff1c4', 3], [.32, .28, 1.05, .2, .14, .06, '#fff1c4', 3], [-.36, .3, -1.05, .14, .16, .06, '#e0341f', 3], [.36, .3, -1.05, .14, .16, .06, '#e0341f', 3]]) box(vanBoxes, x, y, z, wide, tall, long, color, kind, .5);
box(vanBoxes, 0, .16, 3.6, 2.6, .02, 5, '#ffe7b0', 7, 2);
// Where the parcel goes: a ring of lights on the road outside that project.
const ring = Array.from({ length: 10 }, () => box(moving, 0, -50, 0, 0, 0, 0, '#ff6225', 4, .3));
const arrow = [[1, .5], [.7, .4], [.35, .4]].map(() => box(moving, 0, -50, 0, 0, 0, 0, '#ff6225', 4, .3));
const TOP = 9, ROADS = 60;
// Turns the wheel and moves the van on. Returns how hard it bumped something.
function steer(turn, push, step) {
  const want = push > 0 ? TOP : push < 0 ? (van.pace > .5 ? 0 : -3.5) : 0;
  van.pace += clamp(want - van.pace, -(push ? 16 : 7) * step, 8 * step);
  // Even crawling along a kerb it can still be turned round.
  if (Math.abs(van.pace) > .2) van.dir -= turn * 2.5 * Math.sign(van.pace) * clamp(Math.abs(van.pace) / 3.2, .5, 1) * step;
  van.x += Math.sin(van.dir) * van.pace * step; van.z += Math.cos(van.dir) * van.pace * step;
  let bump = 0;
  // Pushed back out of whatever it hit, it loses the speed that went into it
  // and is turned to run alongside.
  const shove = (dx, dz) => {
    van.x += dx; van.z += dz;
    const far = Math.hypot(dx, dz); if (!far) return;
    const nx = dx / far, nz = dz / far, into = -(Math.sin(van.dir) * nx + Math.cos(van.dir) * nz) * Math.sign(van.pace);
    if (into <= 0) return;
    bump = Math.max(bump, into * Math.abs(van.pace));
    van.pace *= 1 - into * Math.min(1, 9 * step);
    const way = Math.sign((Math.sin(van.dir) * nz - Math.cos(van.dir) * nx) * van.pace);
    // The driver's own steering comes first.
    if (into < .92 && way * turn * van.pace <= 0) van.dir += way * into * 3 * step;
  };
  const R = .62, wall = HALF + R;
  for (const { along, way, lane, cars } of lanes) for (const car of cars) {
    const x = along ? car.at * way : lane, z = along ? lane : car.at * way, hx = along ? car.long / 2 : .45, hz = along ? .45 : car.long / 2;
    const px = van.x - x, pz = van.z - z, ox = hx + R - Math.abs(px), oz = hz + R - Math.abs(pz);
    if (ox > 0 && oz > 0) ox < oz ? shove(Math.sign(px || 1) * ox, 0) : shove(0, Math.sign(pz || 1) * oz);
  }
  const bx = van.x - Math.round(van.x / PITCH) * PITCH, bz = van.z - Math.round(van.z / PITCH) * PITCH, ox = wall - Math.abs(bx), oz = wall - Math.abs(bz);
  if (ox > 0 && oz > 0) ox < oz ? shove(Math.sign(bx) * ox, 0) : shove(0, Math.sign(bz) * oz);
  // Each road ends at the tunnel, which is for through traffic only.
  if (Math.abs(van.x) > ROADS) shove(Math.sign(van.x) * ROADS - van.x, 0);
  if (Math.abs(van.z) > ROADS) shove(0, Math.sign(van.z) * ROADS - van.z);
  return bump;
}
const doorstep = name => [SITES[name].at[0], SITES[name].at[2] + PITCH / 2];
function signpost(time, name) {
  const [x, z] = name ? doorstep(name) : [0, 0], y = name ? 3.4 + Math.sin(time * 3) * .3 : -50;
  ring.forEach((id, i) => { const turn = i / ring.length * Math.PI * 2 + time * .6; place(id, x + Math.cos(turn) * 1.8, name ? .03 : -50, z + Math.sin(turn) * 1.8, .42, .1, .42); });
  arrow.forEach((id, i) => place(id, x, y + [.8, .4, 0][i], z, [1.5, 1, .5][i], .4, [1.5, 1, .5][i]));
}
// A new floor comes down from the crane as a small block and opens out.
function raise(step) {
  for (const part of tower.parts) {
    const want = part.floor < tower.done ? 1 : 0;
    part.up = want ? Math.min(1, part.up + step / .9) : 0;
    const t = part.up, size = t ? mix(.38, 1, smooth(.45, .85, t)) + Math.sin(clamp((t - .85) / .15) * Math.PI) * .03 : 0;
    place(part.id, part.x, t ? mix(WORKS.at[1] + 11.6, part.y, smooth(0, .6, t)) : -50, part.z, part.wide * size, part.tall * size, part.deep * size);
    if (part.floor < 3) movingData.set(hex(PAINT[(tower.color + part.floor) % PAINT.length]), part.id * 11 + 6);
  }
}

// ---- The route ---------------------------------------------------------
const order = cards.map(card => card.dataset.site).filter(name => SITES[name]);
const keys = [{ eye: [0, 46, 88], at: [0, 1, 0] }];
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
// The walk ends over the building site, with the town and the sea behind it.
const [endX, endY, endZ] = WORKS.at;
legs.push({ to: { eye: [endX + 9, endY + 21, endZ + 36], at: [endX - 1, endY + 7, endZ] }, kind: 'up', span: 1.3 });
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
const SUN = [-.501, .601, .622];
const RISE = `uniform float uRise;
// On arrival the town grows out of the ground, block by block from the middle.
float grown(vec2 at) {
  if (uRise > 9.) return 1.;
  vec2 block = floor((at + ${PITCH / 2}.) / ${PITCH}.);
  float t = clamp((uRise - .15 - length(block) * .17 - fract(sin(dot(block, vec2(12.9, 78.2))) * 437.5) * .3) / .75, 0., 1.) - 1.;
  return max(0., 1. + 2.3 * t * t * t + 1.3 * t * t);
}
`;
const VERTEX = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec3 iPos;
layout(location=3) in vec3 iSize;
layout(location=4) in vec3 iCol;
layout(location=5) in vec2 iKind;
uniform mat4 uCam; uniform mat4 uSun;
uniform vec2 uShift; uniform float uStill; uniform vec3 uMove;
${RISE}flat out float vStill;
out vec3 vAt; out vec3 vIn; out vec3 vShade;
flat out vec3 vNor; flat out vec3 vCol; flat out vec2 vKind; flat out vec3 vSize; flat out float vBase;
void main() {
  // Only the van is moved and turned here; for everything else this is nothing.
  mat3 spin = mat3(cos(uMove.z), 0., -sin(uMove.z), 0., 1., 0., sin(uMove.z), 0., cos(uMove.z));
  vec3 at = spin * (iPos + aPos * iSize) + vec3(uMove.x, 0., uMove.y), nor = spin * aNor;
  vAt = at; vIn = aPos + .5; vNor = nor; vCol = iCol; vKind = iKind; vSize = iSize; vBase = iPos.y - iSize.y * .5;
  vShade = (uSun * vec4(at + nor * .07, 1.)).xyz * .5 + .5;
  vStill = uStill;
  if (at.y > .16 && iKind.x != 6.) at.y = .16 + (at.y - .16) * grown(iPos.xz);
  gl_Position = uCam * vec4(at, 1.);
  gl_Position.xy += uShift * gl_Position.w;
}`;
const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vAt; in vec3 vIn; in vec3 vShade;
flat in vec3 vNor; flat in vec3 vCol; flat in vec2 vKind; flat in vec3 vSize; flat in float vBase;
uniform vec3 uEye; uniform vec3 uSky; uniform float uNight; uniform float uTime; uniform sampler2DShadow uShade; uniform float uSoft; uniform float uDusk; uniform float uSnow;
flat in float vStill;
${RISE}out vec4 color;
const vec3 SUN = vec3(${SUN});
float hash(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void main() {
  vec3 n = vNor, col = vCol;
  float kind = floor(vKind.x), lit = step(.1, fract(vKind.x)), seed = vKind.y, far = length(vAt - uEye);
  if (kind == 7.) {
    // A headlight's beam, fading along the road ahead of the car.
    vec2 p = seed < .5 ? vIn.xz : seed < 1.5 ? vec2(1. - vIn.x, vIn.z) : seed < 2.5 ? vIn.zx : vec2(1. - vIn.z, vIn.x);
    float side = 1. - smoothstep(.25 + p.x * .2, .3 + p.x * .68, abs(p.y - .5) * 2.);
    color = vec4(vCol, uNight * .5 * side * (1. - p.x) * (1. - p.x) * exp(-far * far * .00005));
    return;
  }
  float glow = 0., gleam = 0.;
  bool side = abs(n.y) < .5;
  vec2 face = abs(n.x) > .5 ? vAt.zy : side ? vAt.xy : vAt.xz;
  if (kind == 0. && !side) {
    // The ground: a kerb-side line, dashes down the middle and a crossing at
    // each corner.
    vec2 road = abs(mod(vAt.xz, ${PITCH}.) - ${PITCH / 2}.);
    float edge = ${(REACH + .5) * PITCH}., out_ = max(abs(vAt.x), abs(vAt.z));
    col = vec3(.885, .855, .78);
    if (out_ < edge + 4. && min(road.x, road.y) < 2.) {
      col = vec3(.565, .575, .60);
      float paint = 0.;
      if (road.x < .08 && road.y > 4.) paint = step(.5, fract(vAt.z / 1.7));
      if (road.y < .08 && road.x > 4.) paint = step(.5, fract(vAt.x / 1.7));
      if (road.x < 1.8 && road.y > 2.3 && road.y < 3.4) paint = step(.5, fract(vAt.x / .8));
      if (road.y < 1.8 && road.x > 2.3 && road.x < 3.4) paint = step(.5, fract(vAt.z / .8));
      col = mix(col, vec3(.95, .94, .90), paint * .9);
    }
  } else if (kind == 5.) {
    // The sea, in square swells, with surf along the harbour wall.
    vec2 cell = floor(vAt.xz / 1.4);
    float swell = sin(cell.x * .31 + uTime * .7) * sin(cell.y * .27 - uTime * .5) + sin((cell.x + cell.y) * .17 + uTime * .4) * .6;
    float chop = hash(cell + floor(uTime * .8 + hash(cell) * 6.));
    float calm = clamp(1. - far / 230., 0., 1.);
    col = mix(col, vec3(.20, .50, .62), .42 - swell * .11);
    col += (chop - .5) * .07 * calm;
    float wall = max(abs(vAt.x), abs(vAt.z)) - ${SHORE}.;
    col = mix(col, vec3(.93, .97, .96), step(wall, .5 + .5 * sin(uTime * 1.1 + (cell.x + cell.y) * .8)) * .75);
    gleam = step(.965, chop) * calm;
  } else if (kind < 3.) {
    // Every face is made of small cubes: a little grain and a faint joint.
    vec2 cell = floor(face * 2.), part = fract(face * 2.);
    float near = clamp(1. - far / 60., 0., 1.);
    float joint = 1. - smoothstep(0., .05, min(min(part.x, 1. - part.x), min(part.y, 1. - part.y)));
    col *= 1. + (hash(cell + seed * 90.) - .5) * .07 * near - joint * .07 * near;
    if (side) col *= mix(.84, 1., smoothstep(0., 2.6, vAt.y));
  }
  if (kind == 1.) {
    if (side) {
      // Whole windows only, spaced to fit the wall, with shops at street level.
      vec2 wall = vec2(abs(n.x) > .5 ? vSize.z : vSize.x, vSize.y), at = vec2(abs(n.x) > .5 ? vIn.z : vIn.x, vIn.y);
      vec2 many = max(vec2(1.), floor(wall / vec2(1.02, 1.25)));
      vec2 grid = at * many, in_ = fract(grid), id = floor(grid);
      bool shop = vBase < .3 && id.y < .5;
      float pane = shop ? step(.09, in_.x) * step(in_.x, .91) * step(.12, in_.y) * step(in_.y, .74)
        : step(.22, in_.x) * step(in_.x, .78) * step(.24, in_.y) * step(in_.y, .8);
      float sill = shop ? 0. : step(.16, in_.x) * step(in_.x, .84) * step(.15, in_.y) * step(in_.y, .24);
      col = mix(col, col * 1.1 + .03, sill);
      // Glass holds a little of the sky; lights come on and go off a few at a time.
      float tone = hash(id + seed * 57.), turn = floor(uTime * .12 + tone * 8.);
      float on = step(shop ? .3 : .56, hash(id * 1.7 + seed * 311. + turn * 3.7));
      col = mix(col, mix(vec3(.20, .27, .34), vec3(.50, .64, .72), tone * .55 + in_.y * .25), pane * .92);
      glow = pane * on * (.75 + .4 * tone);
    } else if (n.y > .5) {
      // A flat roof sits a little below its rim.
      vec2 rim = min(vIn.xz, 1. - vIn.xz) * vSize.xz;
      col *= mix(.86, 1.04, step(min(rim.x, rim.y), .22));
    }
  }
  if (uSnow > 0. && vStill > .5 && kind < 3.) {
    // Snow settles on whatever faces up, and is swept from the roads.
    vec2 patch_ = floor(vAt.xz * 2.);
    float lies = n.y > .5 ? .5 + .3 * hash(patch_ + 3.) : side && kind != 0. ? .8 * step(vSize.y - vIn.y * vSize.y, .1 + .1 * hash(floor(face * 2.))) * step(.6, vSize.y) : 0.;
    if (kind == 0.) {
      vec2 road = abs(mod(vAt.xz, ${PITCH}.) - ${PITCH / 2}.);
      float street = min(road.x, road.y);
      if (street < 2.) lies *= step(1.7, street) * .7;
    }
    col = mix(col, vec3(.89, .925, .99), lies * uSnow);
  }
  float shade = 1.;
  if (n.y > -.5 && dot(n, SUN) > 0. && kind != 6.) {
    if (vShade.x > 0. && vShade.x < 1. && vShade.y > 0. && vShade.y < 1.) {
      shade = 0.;
      for (int i = 0; i < 4; i++) shade += texture(uShade, vec3(vShade.xy + vec2(i & 1, i >> 1) * uSoft - uSoft * .5, vShade.z - .0008));
      shade = mix(1., shade * .25, smoothstep(.6, 1., grown(vAt.xz)));
    }
    // Now and then a cloud's shadow crosses town.
    vec2 drift = vAt.xz * .045 - vec2(uTime * .035, 0.);
    shade *= 1. - .3 * smoothstep(.35, .8, sin(drift.x) * sin(drift.y * 1.3 + 1.) + .35 * sin(drift.x * 2.3 + drift.y));
  }
  float sun = max(dot(n, SUN), 0.) * shade;
  vec3 air = mix(vec3(.63, .66, .74), vec3(.70, .75, .83), n.y * .5 + .5);
  if (kind == 6.) { air = vec3(.90, .93, .97); sun *= .25; }
  vec3 day = col * (air + sun * mix(vec3(.56, .45, .27), vec3(.95, .42, .12), uDusk)) + gleam * .22;
  // After dark: moonlight, a pool of light under every lamp, and floodlights
  // on each project's building.
  vec3 dark = col * (vec3(.115, .145, .26) + sun * vec3(.10, .13, .21));
  if (uNight > .01) {
    if (vAt.y < 3.2 && vAt.y > -.5 && kind < 3.) {
      vec2 block = mod(vAt.xz + ${PITCH / 2}., ${PITCH}.) - ${PITCH / 2}.;
      vec2 a = block - vec2(-4.7, 4.7), b = block - vec2(4.7, -4.7);
      float inland = step(max(abs(vAt.x), abs(vAt.z)), ${SHORE - 3}.);
      dark += col * vec3(1., .70, .36) * (exp(-dot(a, a) * .22) + exp(-dot(b, b) * .22)) * inland * .85 * (1. - vAt.y * .22);
    }
    dark += lit * col * vec3(.95, .80, .66) * (.30 + .42 * exp(-max(vAt.y, 0.) * .13)) * (.72 + .28 * max(n.z, 0.));
    vec3 lamp = hash(vec2(seed * 91., floor(vIn.y * 9.))) > .86 ? vec3(.66, .82, 1.) : vec3(1., .77, .42);
    dark = mix(dark, lamp, min(glow, 1.));
    dark += gleam * vec3(.32, .38, .5);
  }
  if (kind == 3. || kind == 4.) {
    float beat = kind > 3.5 ? .65 + .35 * sin(uTime * 2.6 + seed * 40.) : 1.;
    day = vCol * (.86 + .1 * beat + .1 * sun);
    dark = vCol * 1.12 * beat;
  }
  if (uNight > .01) {
    // The lighthouse sweeps its beam over the water and the rooftops.
    vec2 out_ = vAt.xz - vec2(${SHORE + 13}., -30.);
    float reach = length(out_), turn = uTime * .55;
    dark += vec3(1., .88, .62) * smoothstep(.975, .998, abs(dot(out_ / max(reach, .01), vec2(cos(turn), sin(turn))))) * exp(-reach * .018) * smoothstep(3., 9., reach) * (kind == 5. ? .5 : .2);
  }
  vec3 seen = mix(day, dark, uNight);
  float haze = 1. - exp(-far * far * .000034);
  color = vec4(mix(seen, uSky, haze), 1.);
}`;
// The sky is one large triangle behind everything: a gradient, then stars and a
// moon as night comes on.
const SKY_VERTEX = `#version 300 es
uniform vec3 uRight; uniform vec3 uUp; uniform vec3 uAhead; uniform vec2 uShift;
out vec3 vRay;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  vRay = uAhead + uRight * (p.x - uShift.x) + uUp * (p.y - uShift.y);
  gl_Position = vec4(p, 1., 1.);
}`;
const SKY_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vRay; uniform vec3 uSky; uniform float uNight; uniform float uTime; uniform float uMoon; uniform float uDusk;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void main() {
  vec3 ray = normalize(vRay);
  float up = clamp(ray.y, 0., 1.);
  vec3 top = mix(vec3(.50, .74, .88), vec3(.025, .035, .09), uNight);
  top = mix(top, vec3(.36, .30, .52), uDusk * .75);
  vec3 col = mix(uSky, top, 1. - exp(-up * 3.1));
  if (uNight > .02 && ray.y > 0.) {
    vec2 p = vec2(atan(ray.x, -ray.z), asin(ray.y)) * 62., cell = floor(p), part = fract(p) - .5;
    float star = step(.955, hash(cell + 71.)) * step(max(abs(part.x), abs(part.y)), .07 + .07 * hash(cell + 9.));
    col += star * uNight * (.5 + .4 * sin(uTime * 1.4 + hash(cell) * 40.)) * smoothstep(.02, .2, up);
    // A square moon, as it should be here.
    vec2 moon = vec2(atan(ray.x, -ray.z), asin(ray.y)) - vec2(-.42, .34);
    float disc = step(max(abs(moon.x), abs(moon.y)), .045);
    float crater = step(max(abs(moon.x - .015), abs(moon.y - .012)), .011) + step(max(abs(moon.x + .02), abs(moon.y + .018)), .008);
    col = mix(col, vec3(.97, .95, .86) - crater * .09, disc * uNight * uMoon);
    col += vec3(.20, .22, .30) * exp(-length(moon) * 9.) * uNight * (1. - disc) * uMoon;
  }
  color = vec4(col, 1.);
}`;
// Snowflakes, petals, leaves and fireflies are loose squares in a box that
// travels with the camera.
const SNOW_VERTEX = `#version 300 es
uniform mat4 uCam; uniform vec3 uEye; uniform vec2 uShift; uniform float uTime; uniform float uScale; uniform float uNight; uniform float uFall; uniform float uSize;
out float vFade; out float vTone;
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
void main() {
  float id = float(gl_VertexID);
  vec3 span = vec3(56., 40., 56.), at = vec3(hash(id + 1.), hash(id + 2.3), hash(id + 5.7)) * span;
  at += vec3(uTime * .7 * step(.01, uFall) + sin(uTime * .6 + id) * (2.2 - uFall * 1.4), sin(uTime * .8 + id * 2.) * (1. - uFall) - uTime * (1.7 + hash(id + 9.) * 1.3) * uFall, cos(uTime * .5 + id * 1.7) * (2. - uFall * 1.3));
  float low = hash(id + 2.3) * 8.5 + .4 + sin(uTime * .8 + id * 2.) * .5;
  at = mod(at - uEye, span) - span * .5;
  if (uFall < .01) at.y = low - uEye.y;
  vFade = smoothstep(1.5, 5., length(at)) * (1. - smoothstep(18., 27., length(at)));
  vTone = hash(id + 7.);
  // Fireflies come out after dark, keep low, and blink.
  if (uFall < .01) vFade *= uNight * smoothstep(.1, .9, sin(uTime * (1. + vTone) + id * 3.));
  gl_Position = uCam * vec4(at + uEye, 1.);
  gl_Position.xy += uShift * gl_Position.w;
  gl_PointSize = clamp(uSize * uScale * (.045 + .05 * hash(id + 4.)) / gl_Position.w, 1.5, 9.);
}`;
const SNOW_FRAGMENT = `#version 300 es
precision mediump float; in float vFade; in float vTone; uniform vec3 uTint; uniform vec3 uOther; out vec4 color; void main() { color = vec4(vTone < .5 ? uTint : uOther, vFade * .85); }`;
// A firework climbs as a short trail, then bursts into falling squares.
const SPARK_VERTEX = `#version 300 es
uniform mat4 uCam; uniform vec2 uShift; uniform vec3 uFrom; uniform float uAge; uniform float uSeed; uniform float uScale;
out float vFade;
float hash(float n) { return fract(sin(n * 91.345 + uSeed) * 47453.5453); }
void main() {
  float id = float(gl_VertexID), size = .34, after = uAge - 1.;
  vec3 at = uFrom;
  if (after < 0.) {
    float t = clamp(uAge - id * .012, 0., 1.);
    at.y = mix(0., uFrom.y, 1. - (1. - t) * (1. - t)); at.x += sin(id + uAge * 9.) * .12;
    vFade = id < 16. ? 1. - id / 16. : 0.;
  } else {
    float turn = hash(id + 1.) * 6.2832, high = hash(id + 3.) * 2. - 1.;
    vec3 way = vec3(cos(turn) * sqrt(1. - high * high), high, sin(turn) * sqrt(1. - high * high));
    at += way * (11. + 4. * hash(id + 5.)) * (1. - exp(-1.9 * after)) / 1.9;
    at.y -= .9 * after * after;
    vFade = (1. - smoothstep(.9, 2.4, after)) * (.6 + .4 * sin(after * 9. + id)) * mix(.12, 1., smoothstep(0., .4, after));
    size = mix(.6, .28, clamp(after, 0., 1.));
  }
  gl_Position = uCam * vec4(at, 1.);
  gl_Position.xy += uShift * gl_Position.w;
  gl_PointSize = vFade > .01 ? clamp(uScale * size / gl_Position.w, 1.5, 16.) : 0.;
}`;
const SPARK_FRAGMENT = `#version 300 es
precision mediump float; in float vFade; uniform vec3 uTint; out vec4 color; void main() { color = vec4(uTint, vFade); }`;
const SHADE_FRAGMENT = `#version 300 es
precision mediump float; out vec4 color; void main() { color = vec4(1.); }`;

function perspective(out, tan, aspect, near, far) {
  const f = 1 / tan, range = 1 / (near - far);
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

let gl = null, city = null, sky = null, buffer = null, beamBuffer = null, movingData = null, cityArray = null, beamArray = null, skyArray = null, vanArray = null, vanBeam = null, air = null, spark = null;
const blocks = [];
const proj = new Float32Array(16), look = new Float32Array(16), both = new Float32Array(16), fromSun = new Float32Array(16);
const beamData = new Float32Array(beams);
function build(vertex, fragment) {
  const program = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  // Asked for only once all of them are under way, so they can build side by side.
  return () => ready(program, parts);
}
function ready(program, parts) {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(parts.map(shader => gl.getShaderInfoLog(shader)).join('') || gl.getProgramInfoLog(program));
    return null;
  }
  const uniforms = {};
  for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
    const { name } = gl.getActiveUniform(program, i);
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  return { program, ...uniforms };
}
function start() {
  gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  let shade;
  const wanted = [[VERTEX, FRAGMENT], [SKY_VERTEX, SKY_FRAGMENT], [VERTEX, SHADE_FRAGMENT], [SPARK_VERTEX, SPARK_FRAGMENT], [SNOW_VERTEX, SNOW_FRAGMENT]];
  [city, sky, shade, spark, air] = wanted.map(pair => build(...pair)).map(done => done());
  if (!city || !sky || !shade) { gl = null; return false; }
  // A cube: six faces, each with its own flat normal.
  const cube = [];
  for (const [axis, sign] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3;
    const corner = (a, b) => { const p = [0, 0, 0]; p[axis] = sign * .5; p[u] = a * .5; p[v] = b * .5 * sign; return p; };
    const normal = [0, 0, 0]; normal[axis] = sign;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) cube.push(...corner(a, b), ...normal);
  }
  const shape = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, shape);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cube), gl.STATIC_DRAW);
  const read = (store, start) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, shape);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, store);
    [[2, 3, 0], [3, 3, 12], [4, 3, 24], [5, 2, 36]].forEach(([at, size, offset]) => {
      gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 44, start + offset); gl.vertexAttribDivisor(at, 1);
    });
  };
  const boxes = data => {
    const array = gl.createVertexArray(), store = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, store);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    read(store, 0);
    return [array, store];
  };
  movingData = new Float32Array(moving);
  [cityArray, buffer] = boxes(movingData);
  // What stands still is sorted by block, so only the blocks in view need
  // drawing. The ground and the sea are kept apart, to be drawn last.
  const groups = new Map();
  for (let at = 0; at < still.length; at += 11) {
    const cell = n => clamp(Math.round(n / PITCH), -REACH - 1, REACH + 1);
    const name = still[at + 3] > 99 ? 'ground' : key(cell(still[at]), cell(still[at + 2]));
    if (!groups.has(name)) groups.set(name, { low: [1e9, 1e9, 1e9], high: [-1e9, -1e9, -1e9], from: [] });
    const group = groups.get(name);
    group.from.push(at);
    for (let k = 0; k < 3; k++) {
      group.low[k] = Math.min(group.low[k], still[at + k] - still[at + 3 + k] / 2);
      group.high[k] = Math.max(group.high[k], still[at + k] + still[at + 3 + k] / 2);
    }
  }
  const sorted = new Float32Array(still.length);
  let filled = 0;
  for (const [name, group] of groups) {
    group.first = filled / 11; group.count = group.from.length; group.last = name === 'ground';
    // Blocks spring up a little past their full height on arrival.
    group.high[1] *= 1.15;
    for (const at of group.from) for (let k = 0; k < 11; k++) sorted[filled++] = still[at + k];
    delete group.from;
  }
  const [stillArray, stillStore] = boxes(sorted);
  for (const group of groups.values()) {
    group.array = gl.createVertexArray();
    gl.bindVertexArray(group.array);
    read(stillStore, group.first * 44);
    blocks.push(group);
  }
  [beamArray, beamBuffer] = boxes(beamData);
  let vanStore;
  [vanArray, vanStore] = boxes(new Float32Array(vanBoxes));
  vanBeam = gl.createVertexArray(); gl.bindVertexArray(vanBeam); read(vanStore, vanBoxes.length * 4 - 44);
  skyArray = gl.createVertexArray();
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);

  // The buildings never move and nor does the sun, so their shadows are drawn
  // once, from the sun's side, and looked up from then on.
  const fine = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), Math.min(screen.width, screen.height) < 760 ? 2048 : 3072), wide = 96;
  const map = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, fine, fine);
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  proj.fill(0); proj[0] = proj[5] = 1 / wide; proj[10] = -1 / 130; proj[15] = 1;
  lookAt(look, SUN.map(n => n * 130), [0, 0, 0]); look[14] += 130;
  multiply(fromSun, proj, look);
  gl.viewport(0, 0, fine, fine);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(shade.program);
  gl.uniformMatrix4fv(shade.uCam, false, fromSun); gl.uniform1f(shade.uRise, 99);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
  gl.bindVertexArray(stillArray);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, still.length / 11);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(frame); gl.deleteProgram(shade.program);
  gl.useProgram(city.program);
  gl.uniformMatrix4fv(city.uSun, false, fromSun);
  gl.uniform1i(city.uShade, 0); gl.uniform1f(city.uSoft, 1.3 / fine);
  gl.uniform1f(city.uSnow, winter ? 1 : 0);
  return true;
}

function place(id, x, y, z, sx, sy, sz, data = movingData) {
  const at = id * 11;
  data[at] = x; data[at + 1] = y + sy / 2; data[at + 2] = z;
  data[at + 3] = sx; data[at + 4] = sy; data[at + 5] = sz;
}
function stir(time, step) {
  drive(time, step);
  for (const one of signals) for (const lens of one.lenses) {
    const now = signal(lens.along, one.offset, time), at = lens.id * 11;
    place(lens.id, lens.x, SLAB + (now === 'go' ? 1.76 : now === 'slow' ? 2 : 2.24), lens.z, lens.along ? .38 : .2, .2, lens.along ? .2 : .38);
    movingData.set(LIGHTS[now], at + 6);
  }
  for (const { along, way, lane, cars } of lanes) for (const car of cars) {
    const run = car.at, far = run * way, { bus, long } = car;
    // `ahead` is measured from the middle of the car toward its nose.
    const put = (id, ahead, y, long, tall, wide, data) => along
      ? place(id, far + ahead * way, y, lane, long, tall, wide, data) : place(id, lane, y, far + ahead * way, wide, tall, long, data);
    const tall = bus ? .5 : .36, wide = bus ? .95 : .82;
    put(car.wheels, 0, .02, long * .86, .24, wide + .06);
    put(car.body, 0, .2, long, tall, wide);
    put(car.cab, bus ? 0 : -.12, .2 + tall, bus ? 3.3 : 1.05, bus ? .45 : .32, wide * .9);
    put(car.roof, bus ? 0 : -.12, .2 + tall + (bus ? .45 : .32), bus ? 3.4 : .95, bus ? .22 : .07, wide * .9);
    put(car.lamp, long / 2, .32, .08, .14, wide * .84); put(car.tail, -long / 2, .34, .08, car.braking ? .2 : .09, wide * .84);
    // No beam reaches out past the tunnel's end.
    const reach = Math.min(5, Math.max(.1, EDGE - run - 1));
    put(car.beam, long / 2 + reach / 2, .16, reach, .02, 2.6, beamData);
  }
  for (const train of trains) {
    const nose = ride(time, train.start);
    for (const car of train.cars) {
      const [x, z] = onLoop(nose - car.back);
      place(car.body, x, DECK + .16, z, 1.3, 1.25, 1.3); place(car.belt, x, DECK + .3, z, 1.33, .24, 1.33);
      place(car.glass, x, DECK + .76, z, 1.34, .4, 1.34); place(car.roof, x, DECK + 1.41, z, 1.12, .12, 1.12);
    }
  }
  raise(step);
  surface(time);
  glint(time);
  for (const boat of boats) {
    const far = (((boat.start + time * boat.speed) % 300) - 150) * boat.way, roll = Math.sin(time * .9 + boat.start) * .1;
    for (const part of boat.parts) boat.along ? place(part.id, far + part.far, part.y + roll, boat.lane, part.l, part.t, part.w) : place(part.id, boat.lane, part.y + roll, far + part.far, part.w, part.t, part.l);
  }
  for (const cloud of clouds) {
    const x = ((cloud.x + time * cloud.speed + SHORE * 6) % (SHORE * 3)) - SHORE * 1.5;
    for (const part of cloud.parts) {
      const at = part.id * 11;
      movingData[at] = x + part.dx; movingData[at + 1] = cloud.y + part.dy; movingData[at + 2] = cloud.z + part.dz;
    }
  }
  for (const item of live) {
    const at = item.id * 11, y = item.y + Math.sin(time * item.pace) * item.lift;
    // A crane's cable hangs from a fixed point and pays out to its load.
    const tall = item.hung ? item.hung + SLAB - y : item.tall;
    movingData[at + 1] = y + tall / 2; movingData[at + 4] = tall;
  }
  const lap = 4.62 * 8;
  for (const one of people) {
    // Once round the block is four sides; a small bounce on each step.
    const run = (((one.start + time * one.pace) % lap) + lap) % lap, side = Math.floor(run / (lap / 4)), along = run % (lap / 4) - 4.62;
    const x = one.x + (side === 0 ? along : side === 1 ? 4.62 : side === 2 ? -along : -4.62);
    const z = one.z + (side === 0 ? -4.62 : side === 1 ? along : side === 2 ? 4.62 : -along);
    const hop = Math.abs(Math.sin(time * 7 * one.pace + one.start)) * .07;
    place(one.legs, x, SLAB, z, .22, .25 + hop, .22);
    place(one.body, x, SLAB + .25 + hop, z, .3, .4, .3);
    place(one.head, x, SLAB + .65 + hop, z, .26, .26, .26);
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
  for (const one of gulls) {
    const turn = one.turn + time * one.pace, x = Math.cos(turn) * one.far + 8, z = Math.sin(turn) * one.far, y = one.high + Math.sin(time * .5 + one.turn) * 1.5;
    const beat = Math.sin(time * 7 + one.turn * 9) * .22;
    place(one.body, x, y, z, .32, .22, .5);
    place(one.left, x - .55, y + .1 + beat, z, .8, .07, .32); place(one.right, x + .55, y + .1 + beat, z, .8, .07, .32);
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
const state = { on: false, time: 0, last: 0, t: 0, want: 0, night: +evening, choice: null, sharp: 1, best: 0, settled: false, hover: -1, gold: -1, mx: 0, my: 0, aim: false, arrive: false, shows: 0, nextShow: 0, riding: false, boarded: 0, ride: 0, look: 0, spin: 0, drag: null, dragged: false, photo: false, party: 0, driving: false, wheel: 0, hold: null, eye: [0, 0, 0], shift: [0, 0], px: 0, py: 0, tx: 0, ty: 0, frame: 0, top: 0, room: 1, wide: 1, tall: 1, seen: true, now: -2 };

// Anyone can ride the train round the town. Scrolling on gets off again.
const rideButton = document.createElement('button');
rideButton.type = 'button'; rideButton.className = 'city-ride'; rideButton.textContent = 'Ride the train';
nightButton.after(rideButton);
// A picture of the city as it looks right now, framed like a postcard.
const cardButton = document.createElement('button');
cardButton.type = 'button'; cardButton.className = 'city-postcard'; cardButton.textContent = 'Postcard';
rideButton.after(cardButton);
async function postcard() {
  // Taken straight after drawing, while the picture is still there to copy.
  const upright = canvas.height > canvas.width, wide = upright ? 1000 : 1500, tall = upright ? 1500 : 1000, edge = 44, foot = 110, card = document.createElement('canvas'), pen = card.getContext('2d');
  card.width = wide; card.height = tall;
  const w = wide - edge * 2, h = tall - edge - foot, scale = Math.min(canvas.width / w, canvas.height / h), sw = w * scale, sh = h * scale;
  pen.fillStyle = '#faf9f6'; pen.fillRect(0, 0, wide, tall);
  // An upright picture is taken from the lower part, where the town is.
  pen.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) * (upright ? .9 : .5), sw, sh, edge, edge, w, h);
  const face = getComputedStyle(root).fontFamily;
  pen.textBaseline = 'middle'; pen.fillStyle = '#1b1c1a'; pen.font = (upright ? '700 34px ' : '700 40px ') + face; pen.fillText('Greetings from VoxelBox', edge, tall - foot / 2);
  pen.textAlign = 'right'; pen.font = '700 26px ' + face; pen.fillText('voxelbox.org', wide - edge - 34, tall - foot / 2);
  pen.fillStyle = '#ff6225'; pen.fillRect(wide - edge - 20, tall - foot / 2 - 10, 20, 20);
  const blob = await new Promise(done => card.toBlob(done, 'image/jpeg', .92));
  if (!blob) return;
  const file = new File([blob], 'voxelbox-postcard.jpg', { type: 'image/jpeg' });
  // Phones offer their own way to save or send it.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (error) { if (error.name === 'AbortError') return; }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file); link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
// How the hunt for the golden cubes is going. Pressing it gives a clue.
const goldButton = document.createElement('button'), note = document.createElement('p');
goldButton.type = 'button'; goldButton.className = 'city-gold';
note.className = 'city-note'; note.setAttribute('role', 'status');
nightButton.before(goldButton); view.append(note);
let clue = -1, hush = 0;
function say(words) {
  note.textContent = words; note.toggleAttribute('data-on', true);
  clearTimeout(hush); hush = setTimeout(() => note.removeAttribute('data-on'), 5200);
}
function tally() {
  goldButton.textContent = 'Cubes ' + (golds.length - left()) + '/' + golds.length;
  goldButton.setAttribute('aria-label', (golds.length - left()) + ' of ' + golds.length + ' golden cubes found. ' + (left() ? 'Get a clue' : 'Every cube is found'));
}
tally();
goldButton.addEventListener('click', () => {
  if (!left()) { say('You found every golden cube, so the trains run in gold.'); return; }
  // Each press moves on to the next cube still out there.
  do clue = (clue + 1) % golds.length; while (golds[clue].got);
  say(golds[clue].hint);
});
// Which golden cube is at this point of the picture, if one can be seen there.
function goldAt(x, y, reach) {
  let found = -1, nearest = 1e9;
  golds.forEach((gold, i) => {
    if (gold.got) return;
    const [gx, base, gz] = gold.spot, gy = base + .5, w = both[3] * gx + both[7] * gy + both[11] * gz + both[15];
    if (w < 1 || w > nearest) return;
    const sx = (((both[0] * gx + both[4] * gy + both[8] * gz + both[12]) / w + state.shift[0]) * .5 + .5) * state.wide;
    const sy = (.5 - ((both[1] * gx + both[5] * gy + both[9] * gz + both[13]) / w + state.shift[1]) * .5) * state.tall;
    // A cube far away is small, so a near miss still counts.
    if (Math.max(Math.abs(sx - x), Math.abs(sy - y)) > Math.max(reach, state.tall * proj[5] * .3 / w)) return;
    if (!hidden(gx, gy, gz)) { found = i; nearest = w; }
  });
  return found;
}
// How far along the line between two points the first building stands, from 0
// to 1; 1 is a clear view. Posts and twigs can be left out.
function clearTo(from, to, slim = 0) {
  const way = to.map((n, k) => n - from[k] || 1e-6);
  let first = 1;
  for (let at = 0; at < still.length; at += 11) {
    if (still[at + 3] < slim && still[at + 5] < slim) continue;
    let enter = 0, leave = first;
    for (let k = 0; k < 3 && enter < leave; k++) {
      const half = still[at + 3 + k] / 2, a = (still[at + k] - half - from[k]) / way[k], b = (still[at + k] + half - from[k]) / way[k];
      enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b));
    }
    if (enter < leave) first = enter;
  }
  return first;
}
function hidden(x, y, z) {
  const to = [x, y, z], far = Math.hypot(...to.map((n, k) => n - state.eye[k]));
  return clearTo(state.eye, to) < 1 - .8 / far;
}
function collect(i) {
  golds[i].got = true; burst = { at: golds[i].spot, born: state.time };
  try { localStorage.setItem('voxelbox-gold', golds.map((gold, n) => gold.got ? n : '').filter(n => n !== '').join(',')); } catch { /* As above. */ }
  tally();
  sound?.found(golds.length - left());
  if (left()) say('You found a golden cube. ' + left() + ' to go.');
  else {
    // The last one is worth a show, wherever it was found.
    say('That was the last golden cube. The trains now run in gold.');
    celebrate();
  }
}
function celebrate() { state.choice = 1; state.party = state.time + 11; state.shows = 0; state.nextShow = state.time + 1.4; }

// The city's sound is off until someone asks for it, and fetched only then.
const Audio = window.AudioContext || window.webkitAudioContext;
const soundButton = document.createElement('button');
soundButton.type = 'button'; soundButton.className = 'city-sound'; soundButton.textContent = 'Sound';
if (Audio) goldButton.after(soundButton);
let audio = null, sound = null, loud = false;
function hear() {
  soundButton.textContent = loud ? 'Mute' : 'Sound';
  if (!audio) return;
  // Nothing plays for a city that is off screen or standing still.
  const play = loud && state.on && state.seen && !document.hidden;
  (play ? audio.resume() : audio.suspend()).catch(() => {});
}
soundButton.addEventListener('click', async () => {
  loud = !loud;
  // Browsers only allow sound that starts from the press itself.
  audio ||= new Audio();
  hear();
  if (sound || !loud) return;
  try { const { sounds } = await import('./city-sound.js?v=2'); sound ||= sounds(audio, season); } catch { loud = false; hear(); }
});
// Anyone can take the van out and deliver a parcel to each project's door.
const driveButton = document.createElement('button');
driveButton.type = 'button'; driveButton.className = 'city-drive'; driveButton.textContent = 'Drive a van';
rideButton.after(driveButton);
const held = new Set(), chase = { dir: Math.PI, arm: 6 };
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
let rounds = [], bumped = 0;
const titleOf = name => tags.find(item => item.name === name).tag.textContent;
// The nearest door still waiting for its parcel comes next.
function nextStop() {
  const far = name => { const [x, z] = doorstep(name); return Math.abs(x - van.x) + Math.abs(z - van.z); };
  rounds.sort((a, b) => far(a) - far(b));
}
function takeWheel(on) {
  if (on === state.driving) return;
  if (on && state.riding) board(false);
  state.driving = van.on = on; state.boarded = scrollY; state.hold = null; held.clear();
  driveButton.textContent = on ? 'Park the van' : 'Drive a van';
  root.toggleAttribute('data-drive', on);
  if (on) {
    // Set off from a stretch of road with nobody on it.
    const cars = lanes.flatMap(({ along, way, lane, cars }) => cars.map(car => along ? [car.at * way, lane] : [lane, car.at * way]));
    const spots = [0, 14, -14, 28, -28, 42, -42].flatMap(z => [7.95, -6.05, 21.95].map(x => [x, z]));
    [van.x, van.z] = spots.find(([x, z]) => cars.every(car => Math.hypot(car[0] - x, car[1] - z) > 4.5)) || spots[0];
    van.dir = chase.dir = Math.PI; van.pace = 0; chase.arm = 6;
    rounds = [...order]; nextStop();
    say((matchMedia('(pointer: coarse)').matches ? 'Press and hold where you want to go, or near the bottom to reverse.' : 'Use the arrow keys, or hold the mouse where you want to go.') + ' First parcel: ' + titleOf(rounds[0]) + '.');
  }
  request();
}
function drivenBy(step) {
  let turn = 0, push = 0;
  if (state.hold) { turn = clamp((state.hold[0] / state.wide - .5) * 3.4, -1, 1); push = state.hold[1] > state.tall * .82 ? -1 : 1; }
  else { turn = held.has('right') - held.has('left'); push = held.has('up') - held.has('down'); }
  const bump = steer(turn, push, step);
  if (bump > 2.5 && state.time > bumped) { sound?.bump(bump / TOP); bumped = state.time + .5; }
  const [x, z] = doorstep(rounds[0]);
  if (Math.hypot(van.x - x, van.z - z) > 2.6) return;
  const done = rounds.shift(), at = order.length - rounds.length;
  burst = { at: [x, 1, z], born: state.time };
  sound?.found(at);
  if (rounds.length) { nextStop(); say('Delivered to ' + titleOf(done) + '. Next parcel: ' + titleOf(rounds[0]) + '.'); }
  else { rounds = [...order.filter(name => name !== done), done]; say('All ' + order.length + ' parcels delivered. Nice driving!'); celebrate(); }
}
function board(on) {
  if (on) takeWheel(false);
  state.riding = on; state.boarded = scrollY; state.look = 0;
  rideButton.textContent = on ? 'Get off' : 'Ride the train';
  request();
}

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
  const dense = Math.min(devicePixelRatio || 1, narrow ? 1.25 : 1.5) * state.sharp;
  canvas.width = Math.round(state.wide * dense); canvas.height = Math.round(state.tall * dense);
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

// The button always offers the other half of the day.
function label(dark) {
  if (nightButton.getAttribute('aria-pressed') === String(dark)) return;
  nightButton.setAttribute('aria-pressed', String(dark));
  nightButton.textContent = dark ? 'Day' : 'Night';
}
// A machine that can't keep up is given a coarser picture. If that doesn't
// help, the page is being held back by something else and the picture returns.
const gaps = [];
let spent = 0;
function pace(gap) {
  if (gap > .4 || state.time < 1) return;
  gaps.push(gap); spent += gap;
  if (spent < 1.2 || gaps.length < 8) return;
  // The middle gap: one long stall says nothing about the drawing.
  const usual = gaps.sort((a, b) => a - b)[gaps.length >> 1];
  gaps.length = spent = 0;
  if (state.settled || usual < .024) return;
  if (state.best && usual > state.best * .9) { state.sharp = 1; state.settled = true; }
  else if (state.sharp > .55) { state.sharp *= .8; state.best = usual; }
  else state.settled = true;
  measure();
}

// Whether any of a block could be on screen: it isn't when all eight of its
// corners are past the same edge.
function inView({ low, high }, shiftX, shiftY) {
  const past = [0, 0, 0, 0, 0];
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? low[0] : high[0], y = i & 2 ? low[1] : high[1], z = i & 4 ? low[2] : high[2];
    const w = both[3] * x + both[7] * y + both[11] * z + both[15];
    const sx = both[0] * x + both[4] * y + both[8] * z + both[12] + shiftX * w, sy = both[1] * x + both[5] * y + both[9] * z + both[13] + shiftY * w;
    if (w < 0) past[0]++;
    if (sx > w) past[1]++;
    if (sx < -w) past[2]++;
    if (sy > w) past[3]++;
    if (sy < -w) past[4]++;
  }
  return !past.includes(8);
}

// Which project's building is under the pointer, if any.
const ray = { right: [0, 0, 0], up: [0, 0, 0], ahead: [0, 0, 0] };
function point(eye, shiftX, shiftY, free) {
  let found = -1, nearest = 1e9;
  if (free && state.aim) {
    const x = state.mx / state.wide * 2 - 1 - shiftX, y = 1 - state.my / state.tall * 2 - shiftY;
    const way = [0, 1, 2].map(i => ray.ahead[i] + ray.right[i] * x + ray.up[i] * y);
    order.forEach((name, i) => {
      const site = SITES[name], half = [4.2, site.top / 2, 4.2], mid = [site.at[0], site.at[1] + site.top / 2, site.at[2]];
      let enter = 0, leave = 1e9;
      for (let k = 0; k < 3; k++) {
        const a = (mid[k] - half[k] - eye[k]) / way[k], b = (mid[k] + half[k] - eye[k]) / way[k];
        enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b));
      }
      if (enter < leave && enter < nearest) { nearest = enter; found = i; }
    });
  }
  const gold = state.aim && state.drag === null ? goldAt(state.mx, state.my, 14) : -1;
  if (found === state.hover && gold === state.gold) return;
  state.hover = found; state.gold = gold;
  canvas.style.cursor = found < 0 && gold < 0 ? '' : 'pointer';
}

const sparks = [];
function launch(from = [endX - 22 + Math.random() * 44, 12 + Math.random() * 7, endZ - 30 - Math.random() * 24]) {
  if (sparks.length >= 7) return;
  sound?.firework();
  sparks.push({ from, born: state.time, seed: Math.random() * 9, tint: hex(['#ff7a3d', '#ffd36b', '#7ff0ea', '#ff8fc0', '#9db8ff'][Math.floor(Math.random() * 5)]) });
}
// After dark, a click on open sky or street sends one up from there.
function launchAt() {
  const x = state.mx / state.wide * 2 - 1 - state.shift[0], y = 1 - state.my / state.tall * 2 - state.shift[1];
  const way = [0, 1, 2].map(i => ray.ahead[i] + ray.right[i] * x + ray.up[i] * y), far = 60 / Math.hypot(...way);
  const [a, b, c] = way.map((n, i) => state.eye[i] + n * far);
  launch([a, clamp(b, 14, 60), c]);
}

function draw(now) {
  state.frame = 0;
  if (!state.on) return;
  const step = state.last ? Math.min(.064, (now - state.last) / 1000) : .016;
  if (state.last) pace((now - state.last) / 1000);
  state.last = now;
  state.time += step;
  state.want = clamp((scrollY - state.top) / state.room) * total;
  state.t += (state.want - state.t) * (1 - Math.exp(-step / .18));
  if (Math.abs(state.want - state.t) < .0004) state.t = state.want;
  state.px += (state.tx - state.px) * (1 - Math.exp(-step / .3));
  state.py += (state.ty - state.py) * (1 - Math.exp(-step / .3));

  // The opening view circles slowly on its own, and can be dragged round.
  const away = smooth(0, legs[0].span * .7, state.t);
  const turn = .35 + Math.sin(state.time * .06) * .3 + state.spin * (1 - away);
  keys[0].eye[0] = Math.sin(turn) * 88; keys[0].eye[2] = Math.cos(turn) * 88;
  const { leg, e } = shoot(state.t);
  const index = legs.indexOf(leg), lastLeg = index === legs.length - 1;
  if (state.riding && Math.abs(scrollY - state.boarded) > 80) board(false);
  state.ride = clamp(state.ride + (state.riding ? step : -step) / 2.2);
  if (state.driving && Math.abs(scrollY - state.boarded) > 80) takeWheel(false);
  state.wheel = clamp(state.wheel + (state.driving ? step : -step) / 2);
  const riding = ease(state.ride), wheel = ease(state.wheel), afoot = 1 - smooth(0, .4, Math.max(state.ride, state.wheel));
  if (riding) {
    // The way on and off rises over the rooftops.
    const { eye, ahead } = aboard(state.time, state.wide < state.tall), dx = ahead[0] - eye[0], dz = ahead[2] - eye[2], c = Math.cos(state.look), s = Math.sin(state.look);
    const at = [eye[0] + dx * c - dz * s, ahead[1], eye[2] + dx * s + dz * c];
    for (let i = 0; i < 3; i++) { cam.eye[i] = mix(cam.eye[i], eye[i], riding); cam.at[i] = mix(cam.at[i], at[i], riding); }
    cam.eye[1] += Math.sin(Math.PI * riding) * 14;
  }

  if (state.driving) drivenBy(step);
  if (wheel) {
    // The camera follows behind, and comes in close when a wall is in the way.
    const swing = Math.atan2(Math.sin(van.dir - chase.dir), Math.cos(van.dir - chase.dir));
    chase.dir += swing * (1 - Math.exp(-step / .22));
    const s = Math.sin(chase.dir), c = Math.cos(chase.dir), from = [van.x, 1.6, van.z], arm = state.wide < state.tall ? 8.4 : 7.8;
    const eye = [van.x - s * arm, 4.2, van.z - c * arm], room = Math.max(.3, clearTo(from, eye, .7) - .06) * arm;
    chase.arm = room < chase.arm ? mix(chase.arm, room, 1 - Math.exp(-step / .05)) : mix(chase.arm, room, 1 - Math.exp(-step / .5));
    const near = chase.arm / arm, at = [van.x + s * 3, 1.1, van.z + c * 3];
    for (let i = 0; i < 3; i++) { cam.eye[i] = mix(cam.eye[i], mix(from[i], eye[i], near), wheel); cam.at[i] = mix(cam.at[i], at[i], wheel); }
    cam.eye[1] += (1 - near) * 1.4 * wheel + Math.sin(Math.PI * wheel) * 14;
  }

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
    amount *= afoot;
    if (amount > open) open = amount;
    if (amount > .5) current = i;
    amount = Math.max(amount, warm);
    if (amount !== item.shown) { item.shown = amount; show(item.card, amount); }
  });
  const opening = index === 0 ? (1 - smooth(.05, .4, e)) * afoot : 0, closing = lastLeg ? smooth(.55, .9, e) * afoot : 0;
  show(intro, opening);
  // Between stops there is room for these buttons; a card needs the space.
  rideButton.hidden = driveButton.hidden = cardButton.hidden = open > .05;
  root.toggleAttribute('data-card', open > .05);
  show(outro, Math.max(closing, warm));
  // Names stay out of the way of any words on screen.
  const quiet = Math.max(open / .6, opening, closing);
  if (current !== state.now) {
    state.now = current;
    tags.forEach((item, i) => i === current ? item.dot.setAttribute('aria-current', 'step') : item.dot.removeAttribute('aria-current'));
  }

  // Night falls on its own at the end of the walk, or when asked for.
  const falls = lastLeg ? smooth(.15, .75, e) : 0, dusk = state.choice === null ? Math.max(falls, +evening) : state.choice;
  label(dusk > .5);
  state.night += (dusk - state.night) * (1 - Math.exp(-step / 1.1));
  root.toggleAttribute('data-dark', state.night > .5);

  const narrow = state.wide < 760, aspect = state.wide / state.tall;
  let lens = Math.tan((aspect < 1 ? 33 : 24) * Math.PI / 180);
  // The camera is hand-held: it sways a little even when the page is still.
  const sway = Math.sin(state.time * .31) * .5, rise = Math.sin(state.time * .23 + 1) * .2;
  const loose = 1 - wheel, eye = [cam.eye[0] + (sway + state.px * 1.6 * (1 - open * .6)) * loose, cam.eye[1] + (rise - state.py * .9 * (1 - open * .6)) * loose, cam.eye[2] + Math.cos(state.time * .19) * .35 * loose];
  if (aspect < 1) {
    // A tall screen stands further back so the building still fits, but never
    // behind the houses across the street; a wider lens makes up the rest.
    const want = mix(1, 1.45, open), back = eye[2] - cam.at[2], room = Math.max(1, Math.min(want, 19 / back));
    const most = open > 0 ? mix(want, room, smooth(0, .5, open)) : 1;
    for (let i = 0; i < 3; i++) eye[i] = cam.at[i] + (eye[i] - cam.at[i]) * most;
    lens *= want / most;
  }
  perspective(proj, lens, aspect, .3, 460);
  lookAt(look, eye, cam.at);
  multiply(both, proj, look);
  // The building moves aside to leave room for its card.
  const shiftX = narrow ? 0 : -.3 * open + .34 * closing, shiftY = narrow ? .34 * open - .42 * closing : 0;

  signpost(state.time, state.driving ? rounds[0] : null);
  stir(state.time, step);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, movingData);
  // Between day and night the horizon burns orange for a moment.
  const n = state.night, glow = Math.pow(4 * n * (1 - n), 1.4) * .8;
  const tint = [[.935, .085, 1], [.948, .10, .60], [.935, .19, .38]].map(([day, dark, dusk]) => mix(mix(day, dark, n), dusk, glow));
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(city.program);
  gl.uniformMatrix4fv(city.uCam, false, both);
  gl.uniform2f(city.uShift, shiftX, shiftY);
  gl.uniform3fv(city.uEye, eye);
  gl.uniform3fv(city.uSky, tint);
  gl.uniform1f(city.uNight, n); gl.uniform1f(city.uDusk, glow);
  gl.uniform1f(city.uRise, state.arrive ? state.time : 99);
  gl.uniform1f(city.uTime, state.time);
  gl.uniform1f(city.uStill, 0);
  gl.bindVertexArray(cityArray);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, moving.length / 11);
  if (state.wheel) {
    gl.uniform3f(city.uMove, van.x, van.z, van.dir);
    gl.bindVertexArray(vanArray); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, vanBoxes.length / 11 - 1);
    gl.uniform3f(city.uMove, 0, 0, 0);
  }
  // Nearest first, so whatever they hide costs next to nothing.
  gl.uniform1f(city.uStill, 1);
  for (const one of blocks) one.far = one.last ? 1e9 : Math.hypot((one.low[0] + one.high[0]) / 2 - eye[0], (one.low[2] + one.high[2]) / 2 - eye[2]);
  for (const one of blocks.sort((a, b) => a.far - b.far)) if (inView(one, shiftX, shiftY)) {
    gl.bindVertexArray(one.array);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, one.count);
  }
  // The sky fills in behind whatever has been drawn.
  gl.useProgram(sky.program);
  ray.right = [look[0] * lens * aspect, look[4] * lens * aspect, look[8] * lens * aspect];
  ray.up = [look[1] * lens, look[5] * lens, look[9] * lens];
  ray.ahead = [-look[2], -look[6], -look[10]];
  gl.uniform3fv(sky.uRight, ray.right); gl.uniform3fv(sky.uUp, ray.up); gl.uniform3fv(sky.uAhead, ray.ahead);
  gl.uniform2f(sky.uShift, shiftX, shiftY);
  gl.uniform3fv(sky.uSky, tint); gl.uniform1f(sky.uNight, n); gl.uniform1f(sky.uDusk, glow); gl.uniform1f(sky.uTime, state.time);
  // On a narrow screen the closing words need the moon's part of the sky.
  gl.uniform1f(sky.uMoon, narrow ? 1 - closing : 1);
  gl.bindVertexArray(skyArray);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (n > .02) {
    gl.useProgram(city.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, beamBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, beamData);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
    gl.bindVertexArray(beamArray);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, beamData.length / 11);
    if (state.wheel) {
      gl.uniform3f(city.uMove, van.x, van.z, van.dir);
      gl.bindVertexArray(vanBeam); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, 1);
      gl.uniform3f(city.uMove, 0, 0, 0);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  if (air && (AIR[2] || n > .02)) {
    gl.useProgram(air.program);
    gl.uniformMatrix4fv(air.uCam, false, both); gl.uniform3fv(air.uEye, eye); gl.uniform2f(air.uShift, shiftX, shiftY);
    gl.uniform1f(air.uTime, state.time); gl.uniform1f(air.uScale, canvas.height / lens);
    gl.uniform1f(air.uNight, n); gl.uniform1f(air.uFall, AIR[2]); gl.uniform1f(air.uSize, AIR[4]); gl.uniform3fv(air.uTint, hex(AIR[0])); gl.uniform3fv(air.uOther, hex(AIR[1]));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.bindVertexArray(skyArray);
    gl.drawArrays(gl.POINTS, 0, Math.round(AIR[3] * (narrow ? .47 : 1)));
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  // Fireworks go up over the finished walk: a short show, then now and again.
  const party = state.time < state.party;
  if ((closing > .6 || (newYear && opening > .6) || party) && n > .6) {
    // Finding the last cube sets them off in front of the camera.
    if (state.time > state.nextShow) { launch(party ? [0, 1, 2].map(i => i === 1 ? clamp(eye[1] + 8 + Math.random() * 8, 16, 60) : eye[i] + ray.ahead[i] * 48 + ray.right[i] / (lens * aspect) * (Math.random() - .5) * 40) : undefined); state.shows++; state.nextShow = state.time + (state.shows < 8 ? .5 + Math.random() : 6 + Math.random() * 4); }
  } else if (closing < .1 && !party && !(newYear && opening > .1)) { state.shows = 0; state.nextShow = 0; }
  while (sparks.length && state.time - sparks[0].born > 3.4) sparks.shift();
  if (spark && sparks.length) {
    gl.useProgram(spark.program);
    gl.uniformMatrix4fv(spark.uCam, false, both); gl.uniform2f(spark.uShift, shiftX, shiftY); gl.uniform1f(spark.uScale, canvas.height / lens);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
    gl.bindVertexArray(skyArray);
    for (const one of sparks) {
      gl.uniform3fv(spark.uFrom, one.from); gl.uniform1f(spark.uAge, state.time - one.born); gl.uniform1f(spark.uSeed, one.seed); gl.uniform3fv(spark.uTint, one.tint);
      gl.drawArrays(gl.POINTS, 0, 110);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  if (sound && loud) sound.listen({ time: state.time, step, high: eye[1], shore: smooth(SHORE - 26, SHORE, Math.max(Math.abs(eye[0]), Math.abs(eye[2]))) * (1 - smooth(20, 60, eye[1])), night: n, riding, engine: state.driving ? Math.abs(van.pace) / TOP : -1, rail: ride(state.time, trains[0].start) });
  if (state.photo) { state.photo = false; postcard(); }
  state.eye = eye; state.shift = [shiftX, shiftY];
  point(eye, shiftX, shiftY, open < .1 && closing < .1 && !wheel);

  // From the train the buildings line up, so a name behind another is left out.
  const clear = new Set();
  if (riding) {
    const placed = [];
    tags.map((item, i) => {
      const [x, y, z] = SITES[item.name].at, w = both[3] * x + both[7] * y + both[11] * z + both[15];
      return { i, w, x: (both[0] * x + both[4] * y + both[8] * z + both[12]) / w * state.wide / 2 };
    }).filter(one => one.w > 6).sort((a, b) => a.w - b.w).forEach(one => {
      if (placed.some(x => Math.abs(x - one.x) < 150)) return;
      placed.push(one.x); clear.add(one.i);
    });
  }
  // A name floats over each project's building until its card is open.
  tags.forEach((item, i) => {
    const site = SITES[item.name], x = site.at[0], y = site.at[1] + site.top + 1.6, z = site.at[2];
    const w = both[3] * x + both[7] * y + both[11] * z + both[15];
    let set = '';
    // On the opening view, names show beside the headline, not behind it.
    const over = state.hover === i, aside = opening > 0 && !narrow;
    if (w > 6 && (!riding || clear.has(i)) && (quiet < 1 || over || aside)) {
      const sx = ((both[0] * x + both[4] * y + both[8] * z + both[12]) / w + shiftX) * .5 + .5;
      const sy = .5 - ((both[1] * x + both[5] * y + both[9] * z + both[13]) / w + shiftY) * .5;
      const fade = over ? 1 : clamp((w - 6) / 10) * (aside ? smooth(.5, .56, sx) * (state.arrive ? smooth(1.7, 2.3, state.time) : 1) : 1 - quiet) * (1 - smooth(130, 180, w));
      if (sx > -.1 && sx < 1.1 && sy > 0 && sy < 1 && fade > .03) {
        set = 'translate3d(' + (sx * state.wide).toFixed(1) + 'px,' + (sy * state.tall).toFixed(1) + 'px,0) translate(-50%,-100%)|' + fade.toFixed(2);
      }
    }
    if (wheel) {
      // At the wheel only the next stop is named, at the edge if it's out of view.
      set = '';
      if (state.driving && item.name === rounds[0]) {
        const [dx, dz] = doorstep(item.name), dw = both[3] * dx + both[7] * 5 + both[11] * dz + both[15], side = narrow ? 80 : 110;
        let sx = (both[0] * dx + both[4] * 5 + both[8] * dz + both[12]) / Math.abs(dw), sy = -(both[1] * dx + both[5] * 5 + both[9] * dz + both[13]) / Math.abs(dw);
        if (dw < 1) { sx = sx < 0 ? -1 : 1; sy = 0; }
        set = 'translate3d(' + clamp((sx * .5 + .5) * state.wide, side, state.wide - side).toFixed(1) + 'px,' + clamp((sy * .5 + .5) * state.tall, state.tall * .24, state.tall * .5).toFixed(1) + 'px,0) translate(-50%,-100%)|' + wheel.toFixed(2);
      }
    }
    if (!set && warm) set = 'translate3d(60px,90px,0) translate(-50%,-100%)|0.01';
    if (set === item.set) return;
    item.set = set;
    const [move, fade] = set.split('|');
    item.tag.style.transform = move || '';
    item.tag.style.opacity = fade || '0';
    item.tag.style.visibility = set ? 'visible' : 'hidden';
  });
  request();
}
function request() {
  if (!state.frame && state.on && state.seen && !document.hidden) state.frame = requestAnimationFrame(draw);
}

function turn() {
  const want = motion() && !!gl;
  if (want === state.on) return;
  state.on = want; hear();
  root.toggleAttribute('data-live', want);
  if (!want) {
    takeWheel(false); state.wheel = 0;
    state.riding = false; state.ride = 0; rideButton.textContent = 'Ride the train';
    cancelAnimationFrame(state.frame); state.frame = 0; state.last = 0;
    root.style.height = '';
    for (const el of [intro, outro, ...cards]) { el.inert = false; el.style.opacity = el.style.visibility = el.style.transform = ''; delete el.dataset.set; }
    tags.forEach(item => { item.shown = -1; });
    return;
  }
  // Only someone arriving at the top sees the town go up.
  if (!state.time) state.arrive = scrollY < 60;
  // Pictures are fetched and decoded now, so no card stalls the walk as it opens.
  for (const card of cards) {
    const img = card.querySelector('img');
    if (img) { img.loading = 'eager'; img.decode().catch(() => {}); }
  }
  measure();
}

// How busy our servers are right now, when the page's status feed knows.
const busy = root.querySelector('.city-live');
function playing() {
  const worlds = Object.values(window.voxelboxWorlds || {}).filter(world => world?.state === 'online');
  const players = worlds.reduce((sum, world) => sum + (Number.isInteger(world.players) && world.players > 0 ? world.players : 0), 0);
  busy.hidden = !worlds.length;
  busy.textContent = worlds.length + (worlds.length === 1 ? ' world' : ' worlds') + ' online' + (players ? ' · ' + players + ' playing now' : '');
}
if (busy) { addEventListener('voxelbox-worlds', playing); playing(); }
// The button beside the closing words adds the next floor.
const builder = root.querySelector('.city-build');
function named() { builder.textContent = ['Add a floor', 'Add another floor', 'Add the top floor', 'Add the roof', 'Start again'][tower.done]; }
if (builder) {
  try {
    const [done, color] = (localStorage.getItem('voxelbox-tower') || '').split(',').map(Number);
    if (done > 0 && done <= 4 && color >= 0 && color < PAINT.length) { tower.done = done; tower.color = color; }
  } catch { /* Nothing is remembered where storage is turned off. */ }
  builder.addEventListener('click', () => {
    if (tower.done < 4) tower.done++;
    else { tower.done = 0; tower.color = (tower.color + 1) % PAINT.length; }
    // The finished building is worth celebrating.
    if (tower.done === 4) { state.shows = 0; state.nextShow = state.time + .9; }
    named();
    try { localStorage.setItem('voxelbox-tower', tower.done + ',' + tower.color); } catch { /* As above. */ }
  });
  named();
}
if (start()) {
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', measure);
  document.addEventListener('visibilitychange', () => { state.last = 0; hear(); request(); });
  new IntersectionObserver(([entry]) => { state.seen = entry.isIntersecting; state.last = 0; hear(); request(); }).observe(root);
  new MutationObserver(turn).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion-on'] });
  view.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    state.tx = event.clientX / state.wide - .5; state.ty = event.clientY / state.tall - .5;
    const box = canvas.getBoundingClientRect();
    state.mx = event.clientX - box.left; state.my = event.clientY - box.top; state.aim = event.target === canvas;
  }, { passive: true });
  view.addEventListener('pointerleave', () => { state.aim = false; });
  rideButton.addEventListener('click', () => board(!state.riding));
  driveButton.addEventListener('click', () => takeWheel(!state.driving));
  addEventListener('keydown', event => {
    if (!state.driving || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape') { takeWheel(false); return; }
    // The arrow keys steer instead of scrolling the page.
    if (KEYS[event.code]) { held.add(KEYS[event.code]); event.preventDefault(); }
  });
  addEventListener('keyup', event => { held.delete(KEYS[event.code]); });
  addEventListener('blur', () => { held.clear(); state.hold = null; });
  cardButton.addEventListener('click', () => { state.photo = true; request(); });
  addEventListener('keydown', event => { if (event.key === 'Escape' && state.riding) board(false); });
  // Dragging sideways turns the opening view, or the passenger's head.
  canvas.addEventListener('pointerdown', event => {
    state.dragged = false;
    if (state.driving && event.button === 0) { state.hold = [event.offsetX, event.offsetY]; canvas.setPointerCapture(event.pointerId); return; }
    if (event.button === 0 && (state.riding || state.t < legs[0].span * .5)) { state.drag = event.clientX; canvas.setPointerCapture(event.pointerId); }
  });
  canvas.addEventListener('pointermove', event => {
    if (state.hold) { state.hold = [event.offsetX, event.offsetY]; return; }
    if (state.drag === null) return;
    const far = event.clientX - state.drag;
    if (!state.dragged && Math.abs(far) < 6) return;
    state.dragged = true; state.drag = event.clientX;
    if (state.riding) state.look = clamp(state.look - far / state.wide * 2.4, -2.6, 2.6);
    // Kept within half a turn either way, so the walk always starts the short way round.
    else { state.spin -= far / state.wide * 3; state.spin -= Math.round(state.spin / (Math.PI * 2)) * Math.PI * 2; }
  });
  for (const over of ['pointerup', 'pointercancel']) canvas.addEventListener(over, () => { state.drag = state.hold = null; });
  canvas.addEventListener('click', event => {
    if (state.dragged) { state.dragged = false; return; }
    const box = canvas.getBoundingClientRect();
    state.mx = event.clientX - box.left; state.my = event.clientY - box.top;
    // Fingers are given more room than a mouse.
    const gold = goldAt(state.mx, state.my, event.pointerType === 'mouse' ? 14 : 24);
    if (gold >= 0) collect(gold);
    else if (state.hover >= 0) visit(state.hover);
    else if (state.night > .5 && !state.driving) launchAt();
  });
  nightButton.addEventListener('click', () => {
    state.choice = nightButton.getAttribute('aria-pressed') === 'true' ? 0 : 1;
    label(!!state.choice);
  });
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); gl = null; turn(); });
  turn();
}
