const collections = ".landmark-grid, .gh-small-spread, .gh-index, .gh-server-grid, .server-grid, .cs-list, .holos, .mods";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let nextId = 0;

function trackLabel(track) {
  const section = track.closest("section");
  const labelId = section?.getAttribute("aria-labelledby")?.trim().split(/\s+/)[0];
  const heading = (labelId && document.getElementById(labelId)) || section?.querySelector("h2");
  return heading?.textContent.trim() || "Destinations";
}

function connectTrack(track, items, invalidate) {
  const label = trackLabel(track);
  if (!track.id) {
    let id;
    do { id = `world-track-${++nextId}`; } while (document.getElementById(id));
    track.id = id;
  }
  track.setAttribute("data-world-track", "");
  track.setAttribute("role", "region");
  track.setAttribute("aria-label", label);

  const controls = document.createElement("div");
  controls.className = "world-track-controls";
  const direction = getComputedStyle(track).direction === "rtl" ? -1 : 1;

  function advance(step) {
    const {left} = track.getBoundingClientRect();
    const edge = left + track.clientLeft + (direction < 0 ? track.clientWidth : 0);
    const inset = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
    const position = track.scrollLeft * direction;
    const end = track.scrollWidth - track.clientWidth;
    const stops = items.filter(item => !item.hidden && item.offsetWidth).map(item => {
      const bounds = item.getBoundingClientRect();
      const start = direction > 0 ? bounds.left : bounds.right;
      return Math.min(end, Math.max(0, position + (start - edge) * direction - inset));
    });
    const target = step > 0 ? stops.find(stop => stop > position + 1) ?? end
      : stops.findLast(stop => stop < position - 1) ?? 0;
    const stationary = reducedMotion.matches || document.body.hasAttribute("data-glass-paused");
    track.scrollBy({left: (target - position) * direction, behavior: stationary ? "instant" : "smooth"});
  }

  function button(text, name, step) {
    const control = document.createElement("button");
    control.type = "button";
    control.className = `world-track-${name}`;
    control.textContent = text;
    control.setAttribute("aria-label", `${text} in ${label}`);
    control.setAttribute("aria-controls", track.id);
    control.addEventListener("click", () => {
      if (control.getAttribute("aria-disabled") !== "true") {
        advance(step);
      }
    });
    return control;
  }

  const previous = button("Previous", "prev", -1);
  const next = button("Next", "next", 1);
  controls.append(previous, next);
  track.before(controls);

  function update() {
    const end = track.scrollWidth - track.clientWidth;
    const position = track.scrollLeft * direction;
    const hidden = end <= 1;
    if (controls.hidden !== hidden) controls.hidden = hidden;
    const tabIndex = hidden ? -1 : 0;
    if (track.tabIndex !== tabIndex) track.tabIndex = tabIndex;
    previous.setAttribute("aria-disabled", String(position <= 1));
    next.setAttribute("aria-disabled", String(position >= end - 1));
  }

  track.addEventListener("scroll", () => {
    update();
    invalidate(track);
  }, {passive: true});

  function refreshLayout() {
    update();
    invalidate();
  }
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(refreshLayout);
    observer.observe(track);
    items.forEach(item => observer.observe(item));
  } else addEventListener("resize", refreshLayout, {passive: true});
  update();
}

export function mountWorldTracks(main, invalidate) {
  if (!main) return [];
  return [...main.querySelectorAll(collections)].filter(track => {
    const items = [...track.children].filter(item => item.hasAttribute("data-world-building"));
    if (items.length < 2) return false;
    if (!track.hasAttribute("data-world-track")) connectTrack(track, items, invalidate);
    return true;
  });
}
