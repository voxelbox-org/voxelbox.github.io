// Content below the home tour arrives with the scroll instead of sitting in
// place like a slide. Each piece follows the page position, eased the same
// way as the camera above, so scrolling back carries it out again. Without
// this script, or with motion paused, every piece is simply in place.
const sheet = document.querySelector('.onward');
const PIECES = '.section-head, .project, .also, .detail, .desk, .clip, .chart, .feed-note, .server';
const pieces = sheet ? [...sheet.querySelectorAll(PIECES)]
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

// The first time a browser meets a new kind of drawing (a rounded picture
// that is fading, a layer moving by part of a pixel) the graphics driver stops
// to build a shader for it, and on a first visit that pause landed mid-scroll
// as a dropped frame. So as soon as the page has loaded, a copy of everything
// below the tour is drawn behind the page, a screen at a time, both arriving
// and settled, and those pauses are spent while the page is still.
function prime() {
  if (!motion() || scrollY > 40 || !sheet.offsetHeight) return;
  const box = document.createElement('div');
  box.inert = true;
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;contain:strict';
  const copy = sheet.cloneNode(true);
  copy.querySelectorAll('video, audio, iframe, canvas, script, dialog').forEach(el => el.remove());
  // Nothing else on the page may mistake the copy for the real thing, so it
  // loses its ids and every data hook except the two the styles rely on.
  copy.querySelectorAll('*').forEach(el => {
    el.removeAttribute('id');
    for (const name of Object.keys(el.dataset)) if (name !== 'watch' && name !== 'state') delete el.dataset[name];
  });
  const parts = [...copy.querySelectorAll(PIECES)];
  // Things that react to the pointer are drawn mid-reaction too: cards pass
  // under the mouse during a scroll, and a picture zooming in its frame or an
  // arrow sliding aside is one more kind of drawing.
  const lively = [...copy.querySelectorAll('.cover img, .vb-icon')];
  const arriving = on => {
    parts.forEach(el => {
      el.classList.toggle('flowing', on);
      el.style.opacity = on ? '.7' : '';
      el.style.transform = on ? 'translate3d(0,12.3px,0)' : '';
    });
    lively.forEach(el => {
      el.style.transition = 'none';
      el.style.willChange = on ? '' : 'transform';
      el.style.transform = on ? '' : el.matches('img') ? 'scale(1.02)' : 'translateX(1.5px)';
    });
  };
  // Pictures are fetched and decoded first, so they are drawn here as well.
  const art = [...copy.querySelectorAll('img')];
  art.forEach(img => { img.loading = 'eager'; });
  // The copy keeps the sheet's own shape, since that changes how it is drawn.
  const shape = getComputedStyle(sheet);
  copy.style.cssText = 'margin:0;border-radius:' + shape.borderRadius + ';box-shadow:' + shape.boxShadow;
  // A sheet of paper lies over the copy. It is a hair short of solid, or the
  // browser would see the copy is covered and skip drawing it.
  const lid = document.createElement('div');
  lid.style.cssText = 'position:absolute;inset:0;background:var(--vb-paper);opacity:.996';
  box.append(copy, lid);
  document.body.append(box);
  const end = copy.offsetHeight;
  let at = 0, pass = 0;
  const step = () => {
    if (scrollY > 40 || at >= end || !motion()) return box.remove();
    copy.style.transform = 'translate3d(0,' + -at + 'px,0)';
    arriving(!pass);
    if (pass) at += innerHeight * .9;
    pass = 1 - pass;
    setTimeout(() => requestAnimationFrame(step), 140);
  };
  const ready = Promise.allSettled(art.map(img => img.decode()));
  Promise.race([ready, new Promise(done => setTimeout(done, 4000))]).then(() => requestAnimationFrame(step));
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
  if (document.readyState === 'complete') prime();
  else addEventListener('load', prime, { once: true });
}
