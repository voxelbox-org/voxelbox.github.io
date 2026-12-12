const home = document.querySelector(".glass-home");
const siteMenu = document.getElementById("site-menu");
const button = siteMenu?.querySelector(".home-motion-toggle");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const storageKey = "voxelbox-glass-motion";
const prism = home?.querySelector("[data-project-prism]");
const prismTabs = [...(prism?.querySelectorAll("[data-prism-tabs] a") ?? [])];
const prismPanels = [...(prism?.querySelectorAll("[data-prism-panel]") ?? [])];
const gameplay = prism?.querySelector(".gh-prism-gameplay");
const watchGameplay = prism?.querySelector(".gh-prism-watch");

let paused = false;
let selectedProject = -1;

function restorePreference() {
  try {
    paused = localStorage.getItem(storageKey) === "paused";
  } catch {
    /* The controls also work when storage is unavailable. */
  }
}

const motionAllowed = () => !paused && !reducedMotion.matches;

function stopGameplay(restoreFocus = false) {
  if (!gameplay || gameplay.hidden) return;
  const hadFocus = gameplay === document.activeElement;
  gameplay.pause();
  gameplay.hidden = true;
  watchGameplay.hidden = false;
  if (restoreFocus && hadFocus) watchGameplay.focus({preventScroll: true});
}

function setupGameplay() {
  if (!watchGameplay || !gameplay?.canPlayType("video/webm")) return;
  const still = gameplay.closest(".gh-prism-shot")?.querySelector("img");
  watchGameplay.hidden = false;
  watchGameplay.addEventListener("click", () => {
    if (still?.currentSrc) gameplay.poster = still.currentSrc;
    gameplay.hidden = false;
    watchGameplay.hidden = true;
    if (gameplay.readyState) gameplay.currentTime = 0;
    gameplay.focus({preventScroll: true});
    gameplay.play().catch(() => stopGameplay(true));
  });
  gameplay.addEventListener("ended", () => stopGameplay(true));
}

function showProject(index, animate = false) {
  if (!prismPanels[index] || selectedProject === index) return;
  stopGameplay();
  selectedProject = index;
  prism.toggleAttribute("data-prism-engaged", animate);
  prism.dataset.prismProject = prismPanels[index].id;
  prismPanels.forEach((panel, position) => {
    const active = position === index;
    panel.hidden = !active;
    prismTabs[position].setAttribute("aria-selected", String(active));
    prismTabs[position].tabIndex = active ? 0 : -1;
  });
}

function setupPrism() {
  if (!prismTabs.length || prismTabs.length !== prismPanels.length) return;
  const tabList = prism.querySelector("[data-prism-tabs]");
  tabList.setAttribute("role", "tablist");
  prismTabs.forEach((tab, index) => {
    const panel = prismPanels[index];
    tab.id = panel.id + "-tab";
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    tab.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showProject(index, true);
    });
  });

  tabList.addEventListener("keydown", event => {
    const current = prismTabs.indexOf(event.target);
    if (current < 0) return;
    const last = prismTabs.length - 1;
    const next = {
      ArrowLeft: current === 0 ? last : current - 1,
      ArrowRight: current === last ? 0 : current + 1,
      Home: 0,
      End: last,
      " ": current
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    showProject(next, true);
    prismTabs[next].focus({preventScroll: true});
  });

  function chooseFromFragment() {
    const index = prismPanels.findIndex(panel => "#" + panel.id === location.hash); if (index !== -1) {
      showProject(prismPanels[index].id, true);
      prismTabs[index].focus({preventScroll: true});
    }
  });

  function chooseFromFragment() {    if (index < 0) return;
    showProject(index);
  }

  chooseFromFragment();
  if (selectedProject < 0) showProject(0);
  prism.setAttribute("data-prism-ready", "");
  addEventListener("hashchange", chooseFromFragment);
  setupGameplay();
}

function trackChapters() {
  const nav = siteMenu?.querySelector(".home-chapter-index");
  if (!nav) return;

  const links = new Map([...nav.querySelectorAll('a[href^="#"]')].map(link => [link.hash.slice(1), link]));
  const chapters = [...home.querySelectorAll("[data-landscape-chapter]")].map(section => ({
    link: links.get(section.id),
    section
  }));

  let current;
  let frame;
  function update() {
    frame = 0;
    if (home.querySelector("[data-world-story]")) {
      current = undefined;
      return;
    }
    const guide = innerHeight * .24;
    const chapter = chapters.findLast(({section}) => section.getBoundingClientRect().top <= guide);
    if (chapter === current) return;
    current?.link?.removeAttribute("aria-current");
    current?.section.removeAttribute("data-home-active");
    chapter?.link?.setAttribute("aria-current", "location");
    chapter?.section.setAttribute("data-home-active", "");
    current = chapter;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  addEventListener("scroll", schedule, {passive: true});
  addEventListener("resize", schedule, {passive: true});
  addEventListener("pageshow", schedule);
  document.fonts?.ready.then(schedule);
  schedule();
}

function syncMotion() {
  const active = motionAllowed();
  document.body.toggleAttribute("data-glass-paused", !active);
  if (button) {
    button.hidden = reducedMotion.matches;
    button.textContent = paused ? "Play motion" : "Pause motion";
  }
  dispatchEvent(new Event("voxelbox-motion-change"));
}

if (home) {
  setupPrism();
  trackChapters();
  button?.addEventListener("click", () => {
    paused = !paused;
    try {
      localStorage.setItem(storageKey, paused ? "paused" : "on");
    } catch {
      /* The current page still retains the preference. */
    }
    syncMotion();
  });

  addEventListener("storage", event => {
    if (event.key !== storageKey && event.key !== null) return;
    paused = event.newValue === "paused";
    syncMotion();
  });
  addEventListener("pageshow", event => {
    if (!event.persisted) return;
    restorePreference();
    syncMotion();
  });
  reducedMotion.addEventListener("change", syncMotion);
  restorePreference();
  syncMotion();
}
