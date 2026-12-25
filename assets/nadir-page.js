// The descent: the four pictures share one camera, so fading between them
// reads as a single dive. Everything follows the page position.
const dive = document.querySelector('.dive');
const stops = [...dive.querySelectorAll('.dive-stop')];
const stage = dive.querySelector('.dive-stage');
const frames = [...dive.querySelectorAll('.dive-stage img')];
const figure = dive.querySelector('.dive-depth span');
const clamp = n => Math.max(0, Math.min(1, n));
let queued = 0;

function draw() {
  queued = 0;
  // Read against the part of the screen the picture fills, below the header.
  const middle = parseFloat(getComputedStyle(stage).top) + stage.offsetHeight / 2;
  const centres = stops.map(stop => { const box = stop.getBoundingClientRect(); return box.top + box.height / 2; });
  let at = 0;
  for (let i = 1; i < stops.length; i++) at += clamp((middle - centres[i - 1]) / (centres[i] - centres[i - 1]));
  if (Math.abs(at - Math.round(at)) < .02) at = Math.round(at);
  const from = Math.min(stops.length - 2, Math.floor(at));
  const a = +stops[from].dataset.depth, b = +stops[from + 1].dataset.depth;
  figure.textContent = Math.round(a + (b - a) * (at - from)).toLocaleString('en-US');
  const moving = document.documentElement.hasAttribute('data-motion-on');
  frames.forEach((frame, i) => {
    if (i) frame.style.opacity = moving ? clamp((at - i + .8) / .6) : +(at > i - .5);
  });
}
const request = () => { queued ||= requestAnimationFrame(draw); };
addEventListener('scroll', request, { passive: true });
addEventListener('resize', request);
new MutationObserver(request).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion-on'] });
draw();

const lamp = document.querySelector('.lamp');
const lampSwitch = lamp.querySelector('button');
lampSwitch.hidden = false;
lampSwitch.addEventListener('click', () => {
  const lit = lamp.toggleAttribute('data-lit');
  lampSwitch.setAttribute('aria-pressed', lit);
});
