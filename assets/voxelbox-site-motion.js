const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const preferenceKey = "voxelbox-glass-motion";

function motionAllowed() {
  if (reduced.matches || document.body?.hasAttribute("data-glass-paused")) return false;
  return !storedPause();
}

function storedPause() {
  try { return localStorage.getItem(preferenceKey) === "paused"; }
  catch { return null; }
}

let routeTransition;
function useRouteTransition(event) {
  const {viewTransition} = event;
  if (!viewTransition) return;
  routeTransition = viewTransition;
  viewTransition.ready.catch(() => {});
  const clear = () => {
    if (routeTransition === viewTransition) routeTransition = null;
  };
  viewTransition.finished.then(clear, clear);
  if (!motionAllowed()) viewTransition.skipTransition();
}

function markRouteArrival(replay = false) {
  const {body} = document;
  if (!body?.hasAttribute("data-flagship") || !motionAllowed()) return;
  if (replay && body.hasAttribute("data-voxel-enter")) {
    body.removeAttribute("data-voxel-enter");
    requestAnimationFrame(() => requestAnimationFrame(() => markRouteArrival()));
    return;
  }
  body.setAttribute("data-voxel-enter", "");
}

addEventListener("pageswap", useRouteTransition);
addEventListener("pagereveal", event => {
  useRouteTransition(event);
  if (!event.viewTransition) markRouteArrival(true);
});

function mountMotionControl(hero) {
  const {body} = document;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "glass-motion-button";
  hero.classList.add("glass-has-scene");
  hero.append(button);

  let paused = storedPause() ?? false;
  function applyPreference() {
    body.toggleAttribute("data-glass-paused", paused || reduced.matches);
    button.hidden = reduced.matches;
    button.textContent = paused ? "Play motion" : "Pause motion";
    dispatchEvent(new Event("voxelbox-motion-change"));
  }

  function refreshPreference() {
    paused = storedPause() ?? paused;
    applyPreference();
  }

  button.addEventListener("click", () => {
    paused = !paused;
    try { localStorage.setItem(preferenceKey, paused ? "paused" : "on"); }
    catch { /* The active page still retains the preference. */ }
    applyPreference();
  });
  addEventListener("storage", event => {
    if (event.key === null || event.key === preferenceKey) refreshPreference();
  });
  addEventListener("pageshow", event => {
    if (event.persisted) refreshPreference();
  });
  reduced.addEventListener("change", applyPreference);
  applyPreference();
}

function init() {
  const {body} = document;
  if (!body?.hasAttribute("data-flagship")) return;
  function sync() {
    const playing = motionAllowed();
    body.toggleAttribute("data-site-motion", playing);
    // The scroll motion shared with the main pages reads this switch.
    document.documentElement.toggleAttribute("data-motion-on", playing);
    if (playing) return;
    routeTransition?.skipTransition();
    body.removeAttribute("data-voxel-enter");
    body.querySelectorAll("[data-motion-arrived]").forEach(node => node.removeAttribute("data-motion-arrived"));
  }
  sync();
  addEventListener("voxelbox-motion-change", sync);
  addEventListener("pageshow", event => {
    sync();
    if (event.persisted && !("onpagereveal" in window)) markRouteArrival(true);
  });
  addEventListener("storage", event => {
    if (event.key === null || event.key === preferenceKey) sync();
  });
  reduced.addEventListener("change", sync);
  if (!("onpagereveal" in window)) markRouteArrival();

  const main = document.querySelector("main");
  if (main && body.dataset.flagship !== "home") {
    if (body.dataset.route) main.dataset.glassMotion = body.dataset.route;
    const hero = main.querySelector(".inner-hero, .page-hero, .banner, .hero, .ql-article, .modal-hero") || main;
    mountMotionControl(hero);
  }
  if (!("IntersectionObserver" in window)) return;
  const observed = new WeakSet();
  const chapters = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      chapters.unobserve(target);
      if (motionAllowed()) target.setAttribute("data-motion-arrived", "");
    }
  }, {rootMargin: "0px 0px -24px", threshold: .08});

  function watch(container, selector, addAccent = false) {
    container.querySelectorAll(selector).forEach((target, index) => {
      if (observed.has(target)) return;
      observed.add(target);
      if (addAccent) {
        const accent = document.createElement("span");
        accent.className = "motion-heading-accent";
        accent.setAttribute("aria-hidden", "true");
        target.dataset.motionHeading = index % 2 ? "return" : "forward";
        target.append(accent);
      }
      chapters.observe(target);
    });
  }

  if (main) {
    const headings = "h2:not(:is(.faq-item *, details *, [hidden] *, .gh-terrain-divider *))";
    watch(main, headings, true);
    watch(main, ".ld-steps li, .server-live-panel");
    const dynamicArticle = main.querySelector("[data-cs-mount]");
    if (dynamicArticle) {
      new MutationObserver(changes => {
        if (changes.some(change => [...change.addedNodes].some(node => node.nodeType === Node.ELEMENT_NODE && !node.matches(".motion-heading-accent")))) {
          watch(dynamicArticle, headings, true);
        }
      }).observe(dynamicArticle, {childList: true, subtree: true});
    }
  }
  const footer = document.querySelector(".site-footer");
  if (footer) chapters.observe(footer);
}

if (document.readyState === "loading") addEventListener("DOMContentLoaded", init, {once: true});
else init();
