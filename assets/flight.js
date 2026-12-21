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

let current = -1;
let position = 0;
let lastScroll = -Infinity;
let origin = 0;
let leg = 1;
let frame = 0;
let inView = true;
let sky;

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
  const number = document.createElement('b');
  number.textContent = String(index + 1).padStart(2, '0');
  entry.querySelector('span').replaceChildren(number, ' ' + label);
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

function draw(value) {
  position = value;
  stage.toggleAttribute('data-traveling', Math.abs(value - Math.round(value)) > .01);
  select(Math.round(value));
  stops.forEach((stop, index) => {
    const distance = index - value;
    const out = Math.abs(distance) >= .999;
    stop.hidden = out;
    if (out) return;
    // Each diorama follows a curved route across a different depth of sky.
    const x = Math.sin(distance * Math.PI / 2) * (index % 2 ? 34 : -18);
    const y = distance * 123;
    stop.style.transform = distance ? 'translate3d(' + x + '%, ' + y + '%, 0)' : '';
    stop.style.opacity = String(clamp((1 - Math.abs(distance)) * 2));
  });
  sky?.move(value, view.hasAttribute('data-night'), motion() && inView, stops[current], markers[current].id);
}

function update(now) {
  frame = 0;
  const raw = Math.min(last, Math.max(0, (scrollY - origin) / leg));
  const target = Math.round(raw);
  if (!motion() || !inView) return draw(target);
  const segment = Math.floor(raw);
  const transit = segment + ease(clamp((raw - segment - .12) / .76));
  // If a wheel or touch gesture stops between islands, bring the nearest
  // artwork into focus. Never move the document on behalf of the visitor.
  const settling = now - lastScroll > 100;
  const delta = (settling ? target : transit) - position;
  if (Math.abs(delta) < .002) {
    draw(settling ? target : transit);
    if (!settling && transit !== target) requestDraw();
    return;
  }
  draw(position + delta * (settling ? .23 : .38));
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
  const extra = Math.min(0, innerHeight - top - view.offsetHeight);
  view.style.top = (top + extra) + 'px';
  requestDraw();
}

function travel(index) {
  const dest = (index + stops.length) % stops.length;
  const old = current;
  scrollTo({ top: origin + leg * dest, behavior: 'instant' });
  draw(dest);
  if (motion() && old !== dest) {
    // Keep controls stationary and usable even during rapid repeat taps.
    stops[dest].querySelector('img').animate([{ opacity: .35 }, { opacity: 1 }],
      { duration: 300, easing: 'ease-out' });
  }
}

previous.addEventListener('click', () => travel(current - 1));
next.addEventListener('click', () => travel(current + 1));
tour.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  event.preventDefault();
  const wasLink = event.target.closest('.waypoint');
  travel(current + (event.key === 'ArrowRight' ? 1 : -1));
  if (wasLink) route[current].focus({ preventScroll: true });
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
  if (swiped) travel(current + (dx < 0 ? 1 : -1));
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
draw(Math.round(Math.min(last, Math.max(0, (scrollY - origin) / leg))));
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
  if (inView) {
    lastScroll = performance.now();
    requestDraw();
  }
}, { passive: true });

// Decoration is optional. A missing canvas never blocks the stops or links.
import('./island-sky.js?v=1').then(({ mountSky }) => {
  sky = mountSky(view.querySelector('.sky'));
  requestDraw();
}).catch(() => {});
