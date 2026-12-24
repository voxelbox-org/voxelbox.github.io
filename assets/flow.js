// Every main page is animated the whole way down, not only as it arrives:
// the home page below its tour, and every other page in full. Each piece follows the page position: it eases in, then keeps
// drifting at its own depth while it is on screen, so pictures and words slide
// past each other like the layers of the tour above. Pictures lean toward the
// pointer, a soft light follows it across the page, the chart fills as it
// comes in, a line under the header tracks the
// page, and the footer is uncovered from beneath. Without this script, or
// with motion paused, every piece is simply in place.
const sheet = document.querySelector('.onward') || document.querySelector('main');
const PIECES = '.section-head, .project, .also, .detail, .desk, .clip, .chart, .feed-note, .server, .game, .photo, .strip, .filters, .field, '
  // The same on the case studies, the server guides and the other inner pages.
  + '.sec-head, .card, .fact, .cs-prose, .mod, .server-card, .cs, .panel, .step, .cta';
const PICTURES = '.desk, .clip, .chart, .photo';
// Cards that open something answer the pointer too, more gently than pictures.
const CARDS = '.server-card, a.cs, a.card';
// The top of a page sinks back and dims as the reader moves past it.
const OPENING = '.intro, .welcome, .page-hero > .wrap, .inner-hero, .cs-hero-content';
// A piece inside another piece rides along with it and is not moved twice.
const pieces = sheet ? [...sheet.querySelectorAll(PIECES)]
  .filter(el => !el.parentElement.closest(PIECES))
  .map(el => ({ el, top: 0, tall: 0, reach: 1, wait: 0, now: 1, to: 1, depth: 0, lean: null, set: '', away: false })) : [];
const motion = () => document.documentElement.hasAttribute('data-motion-on');
const clamp = n => Math.max(0, Math.min(1, n));
const ease = n => n * n * (3 - 2 * n);
const pointer = matchMedia('(hover: hover) and (pointer: fine)');
let frame = 0, last = 0, height = 0, room = 1;

// Things that lean toward the pointer: the pictures that are pieces in their
// own right, and the frame inside each project card.
const leans = [];
function leaning(el, piece, strength = 1, rise = 0) {
  const lean = { el, piece, rise, x: 0, y: 0, lift: 0, toX: 0, toY: 0, toLift: 0, set: '' };
  leans.push(lean);
  if (piece) piece.lean = lean;
  const host = piece ? el : el.closest('a') || el;
  host.addEventListener('pointermove', event => {
    if (!pointer.matches || !motion() || event.pointerType === 'touch') return;
    const box = el.getBoundingClientRect();
    lean.toY = ((event.clientX - box.left) / box.width - .5) * 7 * strength;
    lean.toX = (.5 - (event.clientY - box.top) / box.height) * 6 * strength;
    lean.toLift = 1;
    request();
  });
  host.addEventListener('pointerleave', () => {
    lean.toX = lean.toY = lean.toLift = 0;
    request();
  });
}
const tilt = lean => 'perspective(900px) rotateX(' + lean.x.toFixed(2) + 'deg) rotateY(' + lean.y.toFixed(2) + 'deg)';

// The chart's bars grow from nothing as it arrives.
const bars = sheet ? [...sheet.querySelectorAll('.chart label')].map(label => {
  const meter = label.querySelector('meter'), figure = label.querySelector('b');
  return meter && figure ? { meter, figure, full: meter.value, text: figure.textContent, piece: pieces.find(piece => piece.el.contains(meter)) } : null;
}).filter(Boolean) : [];

const opening = sheet && !sheet.matches('.onward') ? sheet.querySelector(OPENING) : null;
const lead = { end: 0, set: '' };

// A soft warm light trails the pointer across the page.
const glow = document.createElement('i');
glow.className = 'page-glow';
glow.setAttribute('aria-hidden', 'true');
const light = { x: 0, y: 0, on: 0, toX: 0, toY: 0, toOn: 0, set: '' };

const header = document.querySelector('.studio-header');
const progress = document.createElement('i');
progress.className = 'page-progress';
progress.setAttribute('aria-hidden', 'true');

function measure() {
  height = innerHeight;
  const end = document.documentElement.scrollHeight;
  room = Math.max(1, end - height);
  const narrow = innerWidth < 760;
  const rows = new Map();
  for (const piece of pieces) {
    // A piece a filter has put away takes no part until it is back.
    piece.away = !piece.el.offsetParent;
    if (piece.away) continue;
    // Read the resting place, not where the motion has it right now.
    let top = 0;
    for (let el = piece.el; el; el = el.offsetParent) top += el.offsetTop;
    piece.top = top;
    piece.tall = piece.el.offsetHeight;
    // Pieces near the end of the page still finish arriving.
    piece.reach = Math.max(80, Math.min(height * .36, 360, end - top - 8));
    // Neighbours on one row follow each other in.
    const row = piece.el.parentElement.tagName + top;
    const place = rows.get(row) || 0;
    piece.wait = place * .16;
    rows.set(row, place + 1);
    // How near the piece is: pictures hang back, words come forward, and
    // the cards of one row each ride a little differently.
    const el = piece.el;
    piece.depth = el.matches(PICTURES) ? -.075 : el.matches('.detail') ? .04
      : el.matches('.project') ? [0, -.055, .035][place % 3] : 0;
    if (narrow) piece.depth = el.matches('.project') ? 0 : piece.depth * .45;
  }
  if (opening) {
    let top = 0;
    for (let el = opening; el; el = el.offsetParent) top += el.offsetTop;
    // Only an opening that starts on the first screen takes part.
    lead.end = top < height * .6 ? top + opening.offsetHeight : 0;
  }
  // The footer waits under the page and is uncovered by its last screen, as
  // long as it fits on the screen whole and the page above is wide enough to
  // hide all of it.
  const footer = document.querySelector('.studio-footer');
  const page = document.querySelector('main');
  const fits = motion() && footer && page && page.offsetWidth >= document.documentElement.clientWidth - 1
    && footer.offsetHeight < height - (header?.offsetHeight || 0) - 60;
  document.documentElement.toggleAttribute('data-reveal', !!fits);
  request();
}

function still(piece) {
  piece.now = piece.to = 1;
  if (!piece.set) return;
  piece.set = '';
  piece.el.classList.remove('flowing');
  piece.el.style.opacity = piece.el.style.transform = '';
}

function update(now) {
  frame = 0;
  if (!motion()) {
    document.documentElement.removeAttribute('data-flow');
    document.documentElement.removeAttribute('data-reveal');
    last = 0;
    pieces.forEach(still);
    for (const lean of leans) {
      lean.x = lean.y = lean.lift = lean.toX = lean.toY = lean.toLift = 0;
      if (!lean.piece) lean.el.style.transform = lean.set = '';
    }
    for (const bar of bars) {
      bar.meter.value = bar.full;
      bar.figure.textContent = bar.text;
    }
    progress.style.transform = '';
    if (lead.set) opening.style.opacity = opening.style.translate = lead.set = '';
    light.on = light.toOn = 0;
    if (light.set) glow.style.opacity = glow.style.transform = light.set = '';
    return;
  }
  document.documentElement.setAttribute('data-flow', '');
  const step = last ? Math.min(64, now - last) : 16;
  const pull = 1 - Math.exp(-step / 150), swing = 1 - Math.exp(-step / 90);
  const y = scrollY;
  let moving = false;

  for (const lean of leans) {
    const gap = Math.abs(lean.toX - lean.x) + Math.abs(lean.toY - lean.y) + Math.abs(lean.toLift - lean.lift);
    if (gap < .01) {
      lean.x = lean.toX; lean.y = lean.toY; lean.lift = lean.toLift;
    } else {
      lean.x += (lean.toX - lean.x) * swing;
      lean.y += (lean.toY - lean.y) * swing;
      lean.lift += (lean.toLift - lean.lift) * swing;
      moving = true;
    }
    if (lean.piece) continue;
    const set = lean.lift || lean.x || lean.y ? tilt(lean) + ' translate3d(0,' + (-6 * lean.lift).toFixed(1) + 'px,0)' : '';
    if (set !== lean.set) lean.el.style.transform = lean.set = set;
  }

  for (const piece of pieces) {
    if (piece.away) {
      still(piece);
      continue;
    }
    piece.to = clamp((y + height - piece.top) / piece.reach - piece.wait);
    const gap = piece.to - piece.now;
    if (Math.abs(gap) < .002) piece.now = piece.to;
    else {
      piece.now += gap * pull;
      moving = true;
    }
    // Only what is on or near the screen is worth moving.
    const near = piece.top + piece.tall > y - 160 && piece.top < y + height + 160;
    const lean = piece.lean;
    const drift = near && piece.depth ? Math.max(-56, Math.min(56, (piece.top + piece.tall / 2 - y - height / 2) * piece.depth)) : 0;
    const rise = lean ? lean.rise * lean.lift : 0;
    const leaned = lean && (lean.x || lean.y || rise);
    if (piece.now >= 1 && !drift && !leaned) {
      still(piece);
      continue;
    }
    // Opacity and position only: neither makes the browser repaint.
    const fade = piece.now >= 1 ? '' : piece.now.toFixed(3);
    const set = 'translate3d(0,' + ((1 - piece.now) * 44 + drift - rise).toFixed(1) + 'px,0)' + (leaned ? ' ' + tilt(lean) : '');
    if (set + fade === piece.set) continue;
    piece.set = set + fade;
    piece.el.classList.add('flowing');
    piece.el.style.opacity = fade;
    piece.el.style.transform = set;
  }

  for (const bar of bars) {
    const grown = bar.piece ? ease(bar.piece.now) : 1;
    const value = bar.full * grown;
    if (bar.meter.value === value) continue;
    bar.meter.value = value;
    bar.figure.textContent = grown >= 1 ? bar.text : value.toFixed(1) + '%';
  }

  if (lead.end) {
    const gone = clamp(y / lead.end);
    // Moved with translate, which the older pages' styles leave alone.
    const set = gone ? '0 ' + (Math.min(y, lead.end) * .16).toFixed(1) + 'px' : '';
    if (set !== lead.set) {
      opening.style.translate = lead.set = set;
      opening.style.opacity = gone ? (1 - ease(gone) * .85).toFixed(3) : '';
    }
  }

  if (light.on || light.toOn) {
    // The light lags a little behind the pointer, like a lamp being carried.
    const trail = 1 - Math.exp(-step / 200);
    const gap = Math.abs(light.toX - light.x) + Math.abs(light.toY - light.y) + Math.abs(light.toOn - light.on) * 100;
    if (gap < .5) {
      light.x = light.toX; light.y = light.toY; light.on = light.toOn;
    } else {
      light.x += (light.toX - light.x) * trail;
      light.y += (light.toY - light.y) * trail;
      light.on += (light.toOn - light.on) * trail;
      moving = true;
    }
    const set = light.on ? 'translate3d(' + light.x.toFixed(1) + 'px,' + light.y.toFixed(1) + 'px,0)' + light.on.toFixed(3) : '';
    if (set !== light.set) {
      light.set = set;
      glow.style.opacity = light.on ? Math.max(.004, light.on).toFixed(3) : '';
      glow.style.transform = light.on ? 'translate3d(' + light.x.toFixed(1) + 'px,' + light.y.toFixed(1) + 'px,0)' : '';
    }
  }

  progress.style.transform = 'scaleX(' + clamp(y / room).toFixed(4) + ')';
  last = moving ? now : 0;
  if (moving) request();
}

function request() {
  if (!frame) frame = requestAnimationFrame(update);
}

// The first time a browser meets a new kind of drawing (a rounded picture
// that is fading, a layer moving by part of a pixel) the graphics driver stops
// to build a shader for it, and on a first visit that pause landed mid-scroll
// as a dropped frame. So as soon as the page has loaded, a copy of it (on the
// home page, of everything below the tour) is drawn behind the page, a screen at a time, both arriving
// and settled, and those pauses are spent while the page is still.
function prime() {
  if (!motion() || scrollY > 40 || !sheet.offsetHeight) return;
  const box = document.createElement('div');
  box.inert = true;
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;contain:strict';
  const copy = sheet.cloneNode(true);
  copy.querySelectorAll('video, audio, iframe, canvas, script, dialog, object, embed').forEach(el => el.remove());
  // A copied choice must not take the tick away from the real one.
  copy.querySelectorAll('[name]').forEach(el => el.removeAttribute('name'));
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

// A page with no pieces to move still gets the line and the footer.
if (sheet) {
  header?.append(progress);
  document.body.append(glow);
  // Marked so the browser readies it at load, not on the first scroll.
  opening?.classList.add('leading');
  addEventListener('pointermove', event => {
    if (!pointer.matches || !motion() || event.pointerType === 'touch') return;
    // Only over the page itself, not the header, the tour or the footer.
    const over = sheet.contains(event.target);
    if (over) {
      light.toX = event.clientX;
      light.toY = event.clientY;
      // It comes up where the pointer is, not from wherever it last was.
      if (!light.on && !light.toOn) { light.x = light.toX; light.y = light.toY; }
    }
    if (!over && !light.toOn) return;
    light.toOn = over ? 1 : 0;
    request();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    if (!light.toOn) return;
    light.toOn = 0;
    request();
  });
  for (const piece of pieces) {
    if (piece.el.matches(PICTURES)) leaning(piece.el, piece);
    else if (piece.el.matches(CARDS)) leaning(piece.el, piece, .3, 5);
  }
  sheet.querySelectorAll('.cover').forEach(el => leaning(el));
  // Start where the page already is, so nothing sweeps in on load.
  measure();
  for (const piece of pieces) piece.now = clamp((scrollY + height - piece.top) / piece.reach - piece.wait);
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', measure);
  // A filter can put pieces away or bring them back without resizing the page.
  sheet.addEventListener('click', event => { if (event.target.closest('.filters')) setTimeout(measure); });
  addEventListener('load', measure);
  new ResizeObserver(measure).observe(sheet);
  new MutationObserver(measure).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion-on'] });
  if (document.readyState === 'complete') prime();
  else addEventListener('load', prime, { once: true });
}
