// Honor the same motion setting as the project detail pages.
const preference = 'voxelbox-glass-motion';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector('[data-motion]');
const motionSwitch = document.querySelector('.motion-switch');
let paused = false;

function syncMotion(read = true) {
  if (read) {
    try { paused = localStorage.getItem(preference) === 'paused'; } catch {}
  }
  document.documentElement.toggleAttribute('data-motion-on', !paused && !reduce.matches);
  if (motionSwitch) {
    motionSwitch.hidden = reduce.matches;
    motionSwitch.title = paused ? 'Play motion' : 'Pause motion';
    motionSwitch.setAttribute('aria-label', motionSwitch.title);
  }
  if (toggle) {
    toggle.hidden = reduce.matches;
    toggle.textContent = paused ? 'Play motion' : 'Pause motion';
  }
}
function switchMotion() {
  paused = !paused;
  try { localStorage.setItem(preference, paused ? 'paused' : 'on'); } catch {}
  syncMotion(false);
}
toggle?.addEventListener('click', switchMotion);
motionSwitch?.addEventListener('click', switchMotion);
reduce.addEventListener('change', () => syncMotion(false));
addEventListener('storage', event => {
  if (event.key === preference || event.key === null) syncMotion();
});
addEventListener('pageshow', () => syncMotion());
syncMotion();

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
