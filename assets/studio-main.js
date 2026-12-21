// Honor the same motion setting as the project detail pages.
const preference = 'voxelbox-glass-motion';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector('[data-motion]');
let paused = false;

function syncMotion(read = true) {
  if (read) {
    try { paused = localStorage.getItem(preference) === 'paused'; } catch {}
  }
  document.documentElement.toggleAttribute('data-motion-on', !paused && !reduce.matches);
  if (toggle) {
    toggle.hidden = reduce.matches;
    toggle.textContent = paused ? 'Play motion' : 'Pause motion';
  }
}
toggle?.addEventListener('click', () => {
  paused = !paused;
  try { localStorage.setItem(preference, paused ? 'paused' : 'on'); } catch {}
  syncMotion(false);
});
reduce.addEventListener('change', () => syncMotion(false));
addEventListener('storage', event => {
  if (event.key === preference || event.key === null) syncMotion();
});
addEventListener('pageshow', () => syncMotion());
syncMotion();

const gallery = document.querySelector('.islands');
if (gallery) {
  const slides = [...gallery.querySelectorAll('.island')];
  const controls = gallery.querySelector('.controls');
  const caption = controls.querySelector('span');
  const [previous, next] = controls.querySelectorAll('button');
  const stage = gallery.querySelector('.stage');
  let current = 0;
  function step(direction) {
    slides[current].hidden = true;
    current = (current + direction + slides.length) % slides.length;
    const slide = slides[current];
    slide.hidden = false;
    const index = document.createElement('b');
    index.textContent = String(current + 1).padStart(2, '0');
    caption.replaceChildren(index, ' ' + slide.dataset.label);
  }
  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  gallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') step(1);
    if (event.key === 'ArrowLeft') step(-1);
  });
  let start;
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    stage.setPointerCapture(event.pointerId);
    start = event;
  });
  stage.addEventListener('pointercancel', () => { start = null; });
  stage.addEventListener('pointerup', event => {
    if (start?.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.clientX;
    if (Math.abs(dx) > Math.max(45, Math.abs(event.clientY - start.clientY))) step(dx < 0 ? 1 : -1);
    start = null;
  });
  controls.hidden = false;
}

// Leave the clip as a media link until someone requests playback.
// Some browsers start a media session even for preload="none".
const play = document.querySelector('[data-watch]');
play?.addEventListener('click', function watch(event) {
  const video = document.createElement('video');
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !video.canPlayType('video/webm')) return;
  event.preventDefault();
  play.removeEventListener('click', watch);
  const frame = play.parentElement;
  const poster = frame.querySelector('img');
  video.src = play.href;
  video.muted = true;
  video.controls = true;
  video.playsInline = true;
  video.setAttribute('aria-label', 'Lanternmarch gameplay preview');
  video.poster = poster.src;
  frame.replaceChildren(video);
  video.focus({ preventScroll: true });
  video.addEventListener('error', () => {
    play.textContent = 'Open gameplay video';
    frame.replaceChildren(poster, play);
    play.focus({ preventScroll: true });
  });
  video.play().catch(() => {
    // If playback requires another user gesture, leave the native controls available.
  });
});
