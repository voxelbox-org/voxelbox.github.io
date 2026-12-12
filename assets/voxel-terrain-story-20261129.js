const scenes = {
  home: "[data-landscape-chapter]",
  work: ".landmark-opening, .landmark-index, .landmark-tail, .contact-band",
  games: ".landmark-opening, .landmark-index, .landmark-tail, .contact-band",
  servers: ".gp-intro, .server-roster",
  "case-studies": ".page-hero, #studies",
};
const homeChapters = ["intro", "work", "systems", "worlds", "community", "lab", "contact"];
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function element(marker) {
  const node = document.createElement("div");
  node.setAttribute(marker, "");
  return node;
}

export function mountWorldStory(main, route, motionAllowed, invalidate) {
  const home = route === "home";
  const selector = scenes[route];
  const parent = home ? main?.querySelector(".landscape-content") : main;
  if (!selector || !parent) return null;
  const sections = [...parent.children].filter(child => child.matches(selector));
  if (sections.length < 2) return null;

  const root = element("data-world-story");
  const pin = element("data-world-story-pin");
  const track = element("data-world-story-track");
  const steps = sections.map(section => ({
    section, node: element("data-world-story-step"),
    chapter: homeChapters.indexOf(section.dataset.landscapeChapter),
    y: 0,
  }));
  const byNode = new Map(steps.map(step => [step.node, step]));
  const indexMenu = home ? document.getElementById("site-menu") : null;
  const navigation = new Map(Array.from(indexMenu?.querySelectorAll('.home-chapter-index a[href^="#"]') ?? [],
    link => [link.hash.slice(1), link]));
  let layout;
  let previous;
  let lastX = -1;
  let pendingLayout = 0;
  const historyNavigation = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  const initialTarget = hashTarget();
  let initialHash = !historyNavigation && initialTarget && sections.some(section => section.contains(initialTarget))
    ? location.hash : "";
  let focusingTarget = false;
  const sizes = "ResizeObserver" in window ? new ResizeObserver(queueLayout) : null;
  root.append(pin);
  pin.append(track);
  track.append(...steps.map(step => step.node));

  function stepFor(node) {
    return byNode.get(node?.closest("[data-world-story-step]"));
  }

  function mark(step) {
    if (step === previous || !home) return;
    navigation.get(previous?.section.id)?.removeAttribute("aria-current");
    previous?.section.removeAttribute("data-home-active");
    navigation.get(step?.section.id)?.setAttribute("aria-current", "location");
    step?.section.setAttribute("data-home-active", "");
    previous = step;
  }

  function measure() {
    if (!root.isConnected) return;
    const view = frame();
    const reading = view?.active ? {step: steps[view.index], y: view.yFor(steps[view.index]), fraction: view.fraction} : null;
    const width = root.clientWidth;
    const compare = layout?.start;
    root.style.setProperty("--world-story-width", `${width}px`);
    root.style.setProperty("--world-story-height", CSS.supports("height", "100svh")
      ? "max(120px, 100svh)" : `${Math.max(120, innerHeight)}px`);
    const height = pin.clientHeight;
    const transition = Math.min(width * .74, Math.max(height * .9, 280));
    let distance = 0;
    for (const [index, step] of steps.entries()) {
      step.start = distance;
      step.overflow = Math.max(0, step.node.scrollHeight - height);
      step.finish = distance + step.overflow;
      distance = step.finish + (index + 1 < steps.length ? transition : 0);
    }
    root.style.setProperty("--world-story-distance", `${distance}px`);
    layout = {width, height, transition, distance, start: root.getBoundingClientRect().top + scrollY};
    const target = initialHash && initialHash === location.hash ? hashTarget(initialHash) : null;
    if (!jump(target, "instant", true) && reading) {
      const {step, fraction, y} = reading;
      const stage = fraction > 0 ? step.finish + fraction * transition : step.start + Math.min(y, step.overflow);
      scrollInstant(layout.start + stage);
    }
    if (compare !== layout.start) mark(undefined);
  }

  function queueLayout() {
    if (!root.isConnected || pendingLayout) return;
    pendingLayout = requestAnimationFrame(() => {
      pendingLayout = 0;
      measure();
      invalidate();
    });
  }

  function frame(scroll = scrollY) {
    if (!layout) return null;
    const {start, distance, width, height, transition} = layout;
    const walked = clamp(scroll - start, 0, distance);
    let index = 0;
    while (index + 1 < steps.length && walked >= steps[index + 1].start) index++;
    const step = steps[index];
    const fraction = index + 1 < steps.length ? clamp((walked - step.finish) / transition, 0, 1) : 0;
    const x = width * (index + fraction);
    const pinTop = Math.min(start + distance - scroll, Math.max(0, start - scroll));
    return {
      x, width, pinTop, height, index, fraction, walked, entered: scroll >= start,
      active: scroll >= start && scroll <= start + distance,
      yFor: item => clamp(walked - item.start, 0, item.overflow),
    };
  }

  function render(scroll) {
    const next = frame(scroll);
    if (!next) return null;
    if (next.x !== lastX) {
      root.style.setProperty("--world-story-x", `${next.x}px`);
      lastX = next.x;
    }
    for (const step of steps) {
      const y = next.yFor(step);
      if (y === step.y) continue;
      step.node.style.setProperty("--world-step-y", `${y}px`);
      step.y = y;
    }
    const current = steps[next.index + (next.fraction >= .5 ? 1 : 0)];
    mark(scroll >= layout.start ? current : undefined);
    return next;
  }

  function chapter(scroll) {
    if (!home || !layout) return null;
    const next = frame(scroll);
    const current = steps[next.index].chapter;
    return current + next.fraction * ((steps[next.index + 1]?.chapter ?? current) - current);
  }

  function hashTarget(hash = location.hash) {
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
    catch { return null; }
  }

  function scrollInstant(top) {
    if (Math.abs(scrollY - top) > .75) window.scrollTo({top, behavior: "instant"});
  }

  function jump(target, behavior, reveal = false) {
    const step = stepFor(target);
    if (!step || !layout) return false;
    let y = 0;
    if (reveal && target !== step.section) {
      const contentTop = target.getBoundingClientRect().top - step.node.getBoundingClientRect().top;
      y = clamp(contentTop - layout.height * .38, 0, step.overflow);
    }
    const top = layout.start + step.start + y;
    if (behavior === "instant") scrollInstant(top);
    else window.scrollTo({top, behavior});
    return true;
  }

  function restingPosition() {
    const guide = 2;
    if (sections.at(-1).getBoundingClientRect().bottom <= guide) return null;
    const step = steps.findLast(({section}) => section.getBoundingClientRect().top <= guide && section.getBoundingClientRect().bottom >= 0);
    return step ? {step, y: Math.max(0, guide - 2 - step.section.getBoundingClientRect().top)} : null;
  }

  function sync() {
    if (motionAllowed() && !root.isConnected) {
      const resting = initialHash ? null : restingPosition();
      sections[0].before(root);
      steps.forEach(step => step.node.append(step.section));
      steps.forEach(step => sizes?.observe(step.node));
      measure();
      if (resting) scrollInstant(layout.start + resting.step.start + Math.min(resting.y, resting.step.overflow));
      return true;
    }
    if (!motionAllowed() && root.isConnected) {
      const view = frame();
      const step = view?.active ? steps[view.index + (view.fraction >= .5 ? 1 : 0)] : null;
      const y = step ? view.yFor(step) : 0;
      sizes?.disconnect();
      root.before(...sections);
      root.remove();
      layout = undefined;
      mark(undefined);
      if (step) scrollInstant(step.section.getBoundingClientRect().top + scrollY + y);
      return true;
    }
    return false;
  }

  function followChapter(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.getAttribute("role") === "tab" || !layout) return;
    const target = hashTarget(link.hash);
    if (!jump(target, "smooth", true)) return;
    event.preventDefault();
    initialHash = "";
    if (location.hash !== link.hash) history.pushState(history.state, "", link.hash);
    if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
    focusingTarget = true;
    target.focus({preventScroll: true});
    focusingTarget = false;
  }
  main.addEventListener("click", followChapter);
  indexMenu?.addEventListener("click", followChapter);
  main.addEventListener("focusin", event => {
    const step = stepFor(event.target);
    if (!step || !layout || focusingTarget) return;
    const view = frame();
    const position = event.target.getBoundingClientRect();
    if (view.index !== steps.indexOf(step) || view.fraction > .12 ||
        position.top < view.pinTop || position.bottom > view.pinTop + view.height) {
      jump(event.target, "instant", true);
    }
  });
  addEventListener("hashchange", () => {
    initialHash = "";
    jump(hashTarget(), "instant", true);
  });
  if (initialHash) {
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
      addEventListener(type, event => { if (event.isTrusted) initialHash = ""; }, {capture: true, passive: true});
    }
    // The browser can run its own fragment scroll after the first layout.
    addEventListener("scroll", () => { if (initialHash) queueLayout(); }, {passive: true});
    addEventListener("pageshow", event => {
      if (event.persisted) initialHash = "";
      else if (initialHash) requestAnimationFrame(queueLayout);
    });
  }
  addEventListener("resize", queueLayout, {passive: true});
  document.fonts?.ready.then(queueLayout);
  sync();
  return {frame, render, chapter, stepFor, sync, measure};
}
