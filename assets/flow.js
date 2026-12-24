// Content below the home tour arrives with the scroll instead of sitting in
// place like a slide. Each piece follows the page position, eased the same
// way as the camera above, so scrolling back carries it out again. Without
// this script, or with motion paused, every piece is simply in place.
const sheet = document.querySelector('.onward');
const pieces = sheet ? [...sheet.querySelectorAll('.section-head, .project, .also, .detail, .desk, .clip, .chart, .feed-note, .server')]
  .map(el => ({ el, top: 0, reach: 1, wait: 0, now: 1, to: 1 })) : [];
const motion = () => document.documentElement.hasAttribute('data-motion-on');
const clamp = n => Math.max(0, Math.min(1, n));
let frame = 0, last = 0, height = 0;

function measure() {
  height = innerHeight;
  const end = document.documentElement.scrollHeight;
  const rows = new Map();
  for (const piece of pieces) {
    // Read the resting place, not where the motion has it right now.
    let top = 0;
    for (let el = piece.el; el; el = el.offsetParent) top += el.offsetTop;
    piece.top = top;
    // Pieces near the end of the page still finish arriving.
    piece.reach = Math.max(80, Math.min(height * .36, 360, end - top - 8));
    // Neighbours on one row follow each other in.
    const row = piece.el.parentElement.tagName + top;
    piece.wait = (rows.get(row) || 0) * .16;
    rows.set(row, (rows.get(row) || 0) + 1);
  }
  request();
}

function settle(piece) {
  piece.now = piece.to = 1;
  piece.el.classList.remove('flowing');
  piece.el.style.opacity = piece.el.style.transform = '';
}

function update(now) {
  frame = 0;
  if (!motion()) {
    document.documentElement.removeAttribute('data-flow');
    last = 0;
    return pieces.forEach(settle);
  }
  document.documentElement.setAttribute('data-flow', '');
  const pull = 1 - Math.exp(-(last ? Math.min(64, now - last) : 16) / 150);
  let moving = false;
  for (const piece of pieces) {
    piece.to = clamp((scrollY + height - piece.top) / piece.reach - piece.wait);
    const gap = piece.to - piece.now;
    if (Math.abs(gap) < .002) {
      // A piece still waiting below the fold must be held back as well.
      if (piece.now === piece.to && (piece.now >= 1) === !piece.el.classList.contains('flowing')) continue;
      piece.now = piece.to;
    } else {
      piece.now += gap * pull;
      moving = true;
    }
    if (piece.now >= 1) settle(piece);
    else {
      piece.el.classList.add('flowing');
      // Opacity and position only: neither makes the browser repaint.
      piece.el.style.opacity = piece.now.toFixed(3);
      piece.el.style.transform = 'translate3d(0,' + ((1 - piece.now) * 44).toFixed(1) + 'px,0)';
    }
  }
  last = moving ? now : 0;
  if (moving) request();
}

function request() {
  if (!frame) frame = requestAnimationFrame(update);
}

if (pieces.length) {
  // Start where the page already is, so nothing sweeps in on load.
  measure();
  for (const piece of pieces) piece.now = clamp((scrollY + height - piece.top) / piece.reach - piece.wait);
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', measure);
  new ResizeObserver(measure).observe(sheet);
  new MutationObserver(request).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion-on'] });
}
