const tour = document.querySelector('.journey');
const view = tour.querySelector('.world-view');
const stage = tour.querySelector('.stage');
const stops = [...stage.querySelectorAll('.island')];
const markers = [...tour.querySelectorAll('.waymark')];
const copy = [...tour.querySelectorAll('.pitch')];
const route = [...tour.querySelectorAll('.waypoint')];
const prompt = tour.querySelector('.prompt');
const controls = tour.querySelector('.controls');
const entry = controls.querySelector('.entry');
const [previous, next] = controls.querySelectorAll('button');
const skyButton = tour.querySelector('.night-switch');
const home = tour.dataset.tour === 'home';
const last = stops.length - 1;
const motion = () => document.documentElement.hasAttribute('data-motion-on');
const clamp = n => Math.max(0, Math.min(1, n));
const ease = n => n * n * (3 - 2 * n);
const mix = (a, b, n) => a + (b - a) * n;

// Each stop is a place the camera can rest. On the home page a stop also has
// an interior, so scrolling walks in through the doorway before flying on.
const places = stops.map(stop => {
  const [x = 50, y = 50] = (stop.dataset.door || '').split(' ').map(Number);
  const inside = stop.querySelector('.inside');
  // The way on from a room: the window or screen the camera leaves through.
  const [wx = 50, wy = 50] = (stop.dataset.exit || '').split(' ').map(Number);
  return { stop, outside: inside ? stop.querySelector('.outside') : stop, inside, x, y, way: { x: wx, y: wy } };
});
const copyStack = tour.querySelector('.copy-stack');
// Share of one leg spent on each part of a walk-in: rest outside, walk in,
// rest inside, then fly to the next island.
const WALK_IN = .03, INSIDE = .46, WALK_OUT = .56;

let current = -1;
let position = 0;
let lastFrame = 0;
let origin = 0;
let leg = 1;
let span = last;
let frame = 0;
let inView = true;
let sky, film;
// Where the home tour's camera work ends; beyond it the page covers the world.
const REST = 2.6;
// What the film layer needs beyond the layers: light and rushing blocks.
let shot = {};

// The pill names the island, or the room once the camera is inside it.
let named = '';
function name(index, inside) {
  const text = (inside && stops[index].dataset.room) || stops[index].dataset.label;
  if (named === index + text) return;
  named = index + text;
  const number = document.createElement('b');
  number.textContent = String(index + 1).padStart(2, '0');
  entry.querySelector('span').replaceChildren(number, ' ' + text);
}

function select(index) {
  if (current === index) return;
  current = index;
  view.dataset.theme = stops[index].dataset.theme;
  route.forEach((a, i) => {
    if (index === i) a.setAttribute('aria-current', 'step');
    else a.removeAttribute('aria-current');
    copy[i].hidden = index !== i;
    stops[i].inert = index !== i;
  });

  const label = stops[index].dataset.label;
  name(index, false);
  if (home) {
    entry.href = stops[index].querySelector('.landing').href;
    entry.setAttribute('aria-label', 'Enter ' + label);
  } else {
    entry.href = '#' + (markers[index + 1]?.id || prompt.dataset.end);
    entry.setAttribute('aria-label', label + '. Continue to ' + (stops[index + 1]?.dataset.label || 'island map'));
  }
  prompt.href = '#' + (markers[index + 1]?.id || prompt.dataset.end);
  const hint = index === last ? (home ? 'Selected work' : 'Island map') : 'Scroll to explore';
  prompt.querySelector('span').textContent = hint;
  prompt.setAttribute('aria-label', hint);
}

// One layer of the scene: where it sits, how large it is and how solid.
// The film layer also reads the extras: turn, blur, gain and lead.
function pose(layers, el, x, y, scale, opacity, extra) {
  layers.set(el, { x, y, scale, opacity, ...extra });
}
const bell = (n, rise, peak, fade, end) => ease(clamp((n - rise) / (peak - rise))) * (1 - ease(clamp((n - fade) / (end - fade))));
const settle = n => 1 - Math.pow(1 - n, 3);

// One unbroken push-in. The next picture already sits inside this one, at
// the door or the window, and the camera travels into it. Both pictures move
// as one rigid scene, so there is never a cut: the room is seen through the
// doorway long before the camera is inside it.
const ZOOM = 8;
const SKY = { studio: [.77, .91, .96], lab: [.54, .86, .91], arcade: [.84, .79, .98] };
const NIGHT_SKY = { studio: [.14, .23, .45], lab: [.05, .31, .4], arcade: [.29, .21, .44] };
const LAMP = [1, .9, .72], NIGHT_LAMP = [.78, .5, .26];
function dolly(layers, from, to, at, n, start, backdrop, side) {
  // A close-up needs the large artwork; ask for it once the move begins.
  if (from.sizes !== '1480px') from.sizes = '1480px';
  const s = ease(n);
  const dx = 50 - at.x, dy = 50 - at.y;
  const arc = Math.sin(Math.PI * s);
  const turn = side * 1.5 * arc;
  glow = .5 * bell(n, .08, .4, .46, .82);
  glowX = at.x + dx * s;
  glowY = at.y + dy * s;
  shot.light = from;
  shot.rush = bell(n, .05, .3, .42, .75);
  if (s < .93) pose(layers, from, dx * s, dy * s, start * Math.pow(ZOOM, s), 1 - clamp((s - .52) / .4), {
    pivot: at.x + '% ' + at.y + '%', px: at.x / 100, py: at.y / 100, turn, blur: .04 + .22 * arc,
  });
  // The opening stays the size of the doorway until the wall has gone soft,
  // then it widens to the whole frame.
  const open = ease(clamp((s - .5) / .42));
  pose(layers, to, -dx * (1 - s), -dy * (1 - s), Math.pow(ZOOM, s - 1), clamp((s - .02) / .12), {
    turn, blur: .12 * arc, iris: mix(.3, 1.7, open), rim: (1 - open) * clamp(s / .15),
    back: backdrop, backing: 1 - ease(clamp((s - .45) / .45)),
  });
}

// Pass from one stop to the next on a tour page. The view grows around its
// door while the next stop opens up from the same point on screen.
function pass(layers, from, to, door, n) {
  // A close-up needs the large artwork; ask for it once the move begins.
  const art = from.matches('img') ? from : from.querySelector('img');
  if (art.sizes !== '1480px') art.sizes = '1480px';
  const e = ease(n);
  const dx = 50 - door.x, dy = 50 - door.y;
  glow = Math.sin(Math.PI * clamp((n - .2) / .5));
  glowX = door.x + dx * e;
  glowY = door.y + dy * e;
  pose(layers, from, dx * e, dy * e, Math.pow(5, n), 1 - clamp((n - .5) / .38), { pivot: door.x + '% ' + door.y + '%' });
  const open = ease(clamp((n - .22) / .78));
  pose(layers, to, -dx * (1 - e), -dy * (1 - e), mix(.14, 1, open), clamp((n - .3) / .32));
}

let glow = 0, glowX = 50, glowY = 50;
const skyCanvas = view.querySelector('.sky');

function draw(value) {
  position = value;
  glow = 0;
  shot = { light: null, rush: 0 };
  // How far inside the camera is: 0 out in the open, 1 standing in a room.
  let depth = 0;
  const index = Math.min(last, Math.floor(value));
  const part = value - index;
  const here = places[index], there = places[index + 1];
  const layers = new Map();
  let transit = 0, flight = index, focus = Math.round(value);

  if (here.inside) {
    focus = Math.min(last, Math.floor(value + .17));
    const dark = view.hasAttribute('data-night');
    const side = index % 2 ? -1 : 1;
    // The camera keeps creeping forward while it stands in a room.
    const creep = 1 + .05 * clamp((part - INSIDE) / (WALK_OUT - INSIDE));
    if (part <= WALK_IN) pose(layers, here.outside, 0, 0, 1, 1);
    else if (part < INSIDE) {
      transit = (part - WALK_IN) / (INSIDE - WALK_IN);
      dolly(layers, here.outside, here.inside, here, transit, 1, dark ? NIGHT_LAMP : LAMP, side);
      depth = ease(transit);
    } else if (part <= WALK_OUT || !there) {
      const way = here.way || { x: 50, y: 50 };
      pose(layers, here.inside, 0, 0, creep, 1, { pivot: way.x + '% ' + way.y + '%', px: way.x / 100, py: way.y / 100 });
      depth = 1;
    } else {
      transit = (part - WALK_OUT) / (1 - WALK_OUT);
      depth = 1 - ease(clamp(transit / .6));
      flight = index + transit;
      const theme = there.stop.dataset.theme;
      dolly(layers, here.inside, there.outside, here.way, transit, creep, (dark ? NIGHT_SKY : SKY)[theme], -side);
    }
  } else {
    transit = there ? ease(clamp((part - .12) / .76)) : 0;
    flight = index + transit;
    if (transit <= 0) pose(layers, here.outside, 0, 0, 1, 1);
    else if (transit >= 1) pose(layers, there.outside, 0, 0, 1, 1);
    else pass(layers, here.outside, there.outside, here, transit);
  }

  const moving = transit > .01 && transit < .99;
  stage.toggleAttribute('data-traveling', moving);
  view.toggleAttribute('data-moving', moving);
  select(Math.min(last, focus));
  name(current, !!here.inside && current === index && part > (WALK_IN + INSIDE) / 2);
  // Each link of the route fills as the camera covers that leg.
  route.forEach((a, i) => { if (i) a.style.setProperty('--fill', clamp(value - i + 1).toFixed(3)); });
  // The words step aside while the camera moves and return at each rest.
  copyStack.style.opacity = moving ? String(clamp(1 - 5 * Math.min(transit, 1 - transit))) : '';
  places.forEach(place => {
    const shown = layers.has(place.outside) || layers.has(place.inside);
    place.stop.hidden = !shown;
    for (const el of [place.outside, place.inside]) {
      if (!el) continue;
      const layer = layers.get(el);
      if (el !== place.stop) el.style.visibility = layer ? '' : 'hidden';
      if (!layer) continue;
      const still = layer.scale === 1 && !layer.x && !layer.y;
      el.style.transformOrigin = layer.pivot || '';
      el.style.transform = still ? '' : 'translate3d(' + layer.x + '%, ' + layer.y + '%, 0) scale(' + layer.scale + ')' +
        (layer.turn ? ' rotate(' + layer.turn.toFixed(2) + 'deg)' : '');
      el.style.opacity = layer.opacity >= 1 ? '' : String(layer.opacity);
    }
  });
  // While the camera moves, the film layer draws the shot and the page's own
  // images step aside. At rest, or without the film, the images show as usual.
  const filmed = moving && motion() && !!film?.render({
    ...shot, layers: [...layers], at: value, travel: transit, glow, night: view.hasAttribute('data-night'),
  });
  if (!filmed) film?.clear();
  stage.toggleAttribute('data-film', filmed);
  // The words drift up and soften as they leave, and settle as they return.
  copyStack.style.setProperty('--away', moving ? (1 - clamp(1 - 5 * Math.min(transit, 1 - transit))).toFixed(3) : '0');
  // Past the last room the next part of the page slides over the world, and
  // the world eases back to let it.
  if (home) view.style.setProperty('--cover', clamp((value - REST) / Math.max(.01, span - REST)).toFixed(3));
  // The sky drifts closer with the camera, so the clouds give the move depth.
  stage.style.setProperty('--glow', glow.toFixed(3));
  if (glow) {
    stage.style.setProperty('--glow-x', glowX.toFixed(2) + '%');
    stage.style.setProperty('--glow-y', glowY.toFixed(2) + '%');
  }
  if (skyCanvas) skyCanvas.style.transform = depth ? 'scale(' + (1 + .16 * depth).toFixed(4) + ')' : '';
  sky?.move(flight, view.hasAttribute('data-night'), motion() && inView, stops[current], markers[current].id);
}

function update(now) {
  frame = 0;
  let raw = Math.min(span, Math.max(0, (scrollY - origin) / leg));
  // Browsers that report whole pixels stop a hair short; treat that as arrived.
  if (Math.abs(raw - Math.round(raw)) * leg < 1.5) raw = Math.round(raw);
  if (!motion() || !inView) {
    view.removeAttribute('data-flying');
    lastFrame = 0;
    return draw(Math.min(last, Math.round(raw)));
  }
  // The camera follows the page exactly where the visitor leaves it, so a
  // pause partway through a doorway holds there and scrolling back walks out.
  const waited = lastFrame ? Math.min(250, now - lastFrame) : 16;
  const elapsed = Math.min(64, waited);
  const gap = raw - position;
  if (Math.abs(gap) < .002) {
    view.removeAttribute('data-flying');
    lastFrame = 0;
    return draw(raw);
  }
  lastFrame = now;
  // Ease toward the page position, but never lurch: a hard flick of the wheel
  // is spread over a few more frames instead of jumping the zoom.
  const step = gap * (1 - Math.exp(-elapsed / 150));
  const limit = Math.max(.016, (Math.abs(gap) - .6) * .1) * waited / 16;
  draw(position + Math.max(-limit, Math.min(limit, step)));
  requestDraw();
}

function requestDraw() {
  if (!frame) frame = requestAnimationFrame(update);
}

function measure() {
  const header = document.querySelector('.studio-header');
  const top = getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
  leg = markers[1].offsetTop - markers[0].offsetTop;
  origin = tour.getBoundingClientRect().top + scrollY - top;
  // The sticky view travels the height of the section beyond itself.
  span = Math.max(last, (tour.offsetHeight - view.offsetHeight) / leg);
  const extra = Math.min(0, innerHeight - top - view.offsetHeight);
  view.style.top = (top + extra) + 'px';
  film?.measure();
  requestDraw();
}

function travel(index) {
  const dest = (index + stops.length) % stops.length;
  const old = current;
  const flying = motion() && inView && Math.abs(dest - position) <= 1.2;
  scrollTo({ top: origin + leg * dest, behavior: 'instant' });
  // A neighbouring stop is flown to, through the doorway, like a scroll.
  // The marker lets anything waiting on the move know when it has landed.
  view.toggleAttribute('data-flying', flying);
  if (flying) return requestDraw();
  draw(dest);
  if (motion() && old !== dest) {
    // Keep controls stationary and usable even during rapid repeat taps.
    stops[dest].querySelector('img').animate([{ opacity: .35 }, { opacity: 1 }],
      { duration: 300, easing: 'ease-out' });
  }
}

// Step from where the page is heading, so taps during a flight still count.
function step(by) {
  const raw = Math.min(last, Math.max(0, (scrollY - origin) / leg));
  travel(by > 0 ? Math.floor(raw + .02) + 1 : Math.ceil(raw - .02) - 1);
}

previous.addEventListener('click', () => step(-1));
next.addEventListener('click', () => step(1));
tour.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  event.preventDefault();
  const wasLink = event.target.closest('.waypoint');
  step(event.key === 'ArrowRight' ? 1 : -1);
  if (wasLink) route[Math.round(Math.min(last, Math.max(0, (scrollY - origin) / leg)))].focus({ preventScroll: true });
});

tour.querySelectorAll('button[data-go]').forEach(button => {
  button.addEventListener('click', () => {
    travel(Number(button.dataset.go));
    entry.focus({ preventScroll: true });
  });
});

// Retain native links, including Ctrl+click and touch activation. A horizontal
// drag changes destinations and consumes only its own trailing click.
let start;
let swiped = false;
stage.addEventListener('pointerdown', event => {
  swiped = false;
  if (!event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
  start = event;
  event.target.setPointerCapture(event.pointerId);
});
stage.addEventListener('pointercancel', () => { start = null; });
stage.addEventListener('pointerup', event => {
  if (start?.pointerId !== event.pointerId) return;
  const dx = event.clientX - start.clientX;
  swiped = Math.abs(dx) > Math.max(42, Math.abs(event.clientY - start.clientY));
  start = null;
  if (swiped) step(dx < 0 ? 1 : -1);
});
stage.addEventListener('click', event => {
  if (event.detail && swiped) event.preventDefault();
  swiped = false;
}, true);

stage.querySelectorAll('[aria-haspopup="dialog"]').forEach(button => {
  const dialog = document.getElementById(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => dialog.showModal());
  dialog.querySelector('.close-discovery').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => dialog.querySelector('video')?.pause());
});

function night(on) {
  view.toggleAttribute('data-night', on);
  skyButton.setAttribute('aria-pressed', String(on));
  skyButton.title = on ? 'Switch to daylight' : 'Switch to night';
  requestDraw();
}
skyButton.addEventListener('click', () => {
  const on = !view.hasAttribute('data-night');
  night(on);
  try { sessionStorage.setItem('voxelbox-night', String(on)); } catch {}
});
try { night(sessionStorage.getItem('voxelbox-night') === 'true'); } catch {}

tour.dataset.ready = '';
controls.hidden = false;
tour.querySelector('.compass').hidden = false;
measure();
draw(Math.min(last, Math.round(Math.max(0, (scrollY - origin) / leg))));
const observer = new IntersectionObserver(entries => {
  inView = entries[0].isIntersecting;
  requestDraw();
});
observer.observe(view);
new ResizeObserver(measure).observe(view);
new MutationObserver(requestDraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion-on'] });
addEventListener('resize', measure);
addEventListener('pageshow', measure);
addEventListener('scroll', () => {
  if (inView) requestDraw();
}, { passive: true });

// Decoration is optional. A missing canvas never blocks the stops or links.
import('./island-sky.js?v=1').then(({ mountSky }) => {
  sky = mountSky(view.querySelector('.sky'));
  requestDraw();
}).catch(() => {});

// So is the film layer. Without it the same moves play on the images.
if (places.every(place => place.inside)) {
  import('./film.js?v=3').then(({ mountFilm }) => {
    film = mountFilm(view, places.flatMap(place => [place.outside, place.inside]));
    film?.measure();
    requestDraw();
  }).catch(() => {});
}
