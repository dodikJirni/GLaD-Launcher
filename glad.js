const descriptions = [
  "Выбирай сборку и запускай Minecraft. Во время игры кнопка «Играть» меняется на «Закрыть».",
  "Магазин подбирает файлы под версию игры и загрузчик. Моды и шейдеры можно искать по названию.",
  "Отдельная папка для каждого мира с его модами и настройками. Передай готовую сборку другу в ZIP.",
  "Загружай свои скины или выбирай из каталога Ely.by. Чтобы рассмотреть скин, поверни модель мышью.",
  "Переключай локальные профили. Выбранный ник появится в игре и на серверах с поддержкой таких профилей.",
  "Настраивай громкость музыки и щелчков отдельно. Пока идёт игра, музыка в лаунчере на паузе.",
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
// This URL opt-in affects only the current page. It never writes a system or browser preference.
const fullMotion = new URLSearchParams(location.search).get("motion") === "on";
root.classList.toggle("full-motion", fullMotion);
const fadesOnly = () => reduced.matches && !fullMotion;
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const screenImage = document.querySelector("#screen");
const panel = document.querySelector("#screen-panel");
const track = tabs[0].parentElement;
const nav = document.querySelector("nav");
const ease = "cubic-bezier(.2,.76,.23,1)";
const canAnimate = () => typeof Element.prototype.animate === "function";
const running = new Map();
function transition(element, frames, duration, delay = 0, finish) {
  running.get(element)?.cancel();
  if (fadesOnly()) {
    frames = frames.map(({ opacity, offset }) => (offset == null ? { opacity } : { opacity, offset }));
    duration = Math.min(420, duration);
  }
  const animation = element.animate(frames, { duration, delay, easing: ease, fill: "both" });
  running.set(element, animation);
  animation.onfinish = animation.oncancel = () => {
    if (running.get(element) !== animation) return;
    running.delete(element);
    finish?.();
    animation.cancel();
  };
}
reduced.addEventListener?.("change", () => {
  if (fadesOnly()) for (const animation of running.values()) animation.finish();
});
function marker(container, item) {
  if (!item || !item.offsetWidth) {
    container.classList.remove("gliding");
    return;
  }
  container.style.setProperty("--marker-x", item.offsetLeft + "px");
  container.style.setProperty("--marker-width", item.offsetWidth + "px");
  container.classList.add("gliding");
}
function animateScreen(direction) {
  const old = panel.querySelector(".leaving");
  if (old) {
    running.get(old)?.cancel();
    old.remove();
  }
  const previous = screenImage.cloneNode(false);
  previous.removeAttribute("id");
  previous.className = "leaving";
  previous.alt = "";
  previous.setAttribute("aria-hidden", "true");
  screenImage.before(previous);
  transition(
    previous,
    [
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: "translateX(" + -direction * 1.75 + "%) scale(.985)" },
    ],
    390,
    0,
    () => previous.remove(),
  );
  transition(
    screenImage,
    [
      { opacity: 0, transform: "translateX(" + direction * 2.5 + "%) scale(.985)" },
      { opacity: 1, transform: "none" },
    ],
    460,
  );
  transition(
    caption,
    [
      { opacity: 0, translate: "0 8px" },
      { opacity: 1, translate: "none" },
    ],
    360,
    55,
  );
  transition(
    counter,
    [
      { opacity: 0, translate: "0 -5px" },
      { opacity: 1, translate: "none" },
    ],
    290,
  );
}
let slide = 0,
  request = 0,
  displayed = 0;
const counter = document.querySelector("#counter"),
  caption = document.querySelector(".caption p");
async function display(index) {
  const n = (index + tabs.length) % tabs.length,
    serial = ++request;
  const direction = index < 0 ? -1 : index >= tabs.length ? 1 : Math.sign(n - displayed);
  slide = n;
  marker(track, tabs[n]);
  track.scrollTo({
    left: tabs[n].offsetLeft - track.clientWidth / 2 + tabs[n].offsetWidth / 2,
    behavior: fadesOnly() ? "instant" : "smooth",
  });
  if (n === displayed) {
    caption.textContent = descriptions[n];
    return;
  }
  const image = new Image();
  image.src = "assets/screen-" + n + ".png";
  try {
    await image.decode();
  } catch {
    if (serial === request) {
      slide = displayed;
      marker(track, tabs[displayed]);
      caption.textContent = "Скриншот не загрузился. Попробуй ещё раз.";
    }
    return;
  }
  if (serial !== request) return;
  tabs.forEach((button, i) => {
    button.setAttribute("aria-selected", String(i === n));
    button.tabIndex = i === n ? 0 : -1;
  });
  panel.setAttribute("aria-labelledby", tabs[n].id);
  if (canAnimate()) animateScreen(direction);
  displayed = n;
  screenImage.src = image.src;
  screenImage.alt = tabs[n].textContent + " в GLaD Launcher";
  counter.textContent = "0" + (n + 1) + " / 06";
  caption.textContent = descriptions[n];
}
tabs.forEach((btn, i) => {
  btn.id = "page-" + i;
  btn.setAttribute("aria-controls", "screen-panel");
  btn.tabIndex = i === 0 ? 0 : -1;
  btn.addEventListener("click", () => display(i));
  btn.addEventListener("keydown", (event) => {
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next == null) return;
    event.preventDefault();
    tabs[(next + tabs.length) % tabs.length].focus({ preventScroll: true });
    display(next);
  });
});
panel.setAttribute("aria-labelledby", tabs[0].id);
document.querySelector(".prev").onclick = () => display(slide - 1);
document.querySelector(".next").onclick = () => display(slide + 1);
let x = 0,
  y = 0;
panel.addEventListener(
  "touchstart",
  (e) => {
    x = e.touches[0].clientX;
    y = e.touches[0].clientY;
  },
  { passive: true },
);
panel.addEventListener(
  "touchend",
  (e) => {
    const dx = x - e.changedTouches[0].clientX,
      dy = y - e.changedTouches[0].clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.8) display(slide + Math.sign(dx));
  },
  { passive: true },
);
const navlinks = Array.from(document.querySelectorAll("nav a"));
let activeLink;
function updateNav() {
  root.classList.toggle("scrolled", scrollY > 30);
  let current;
  for (const link of navlinks) {
    if (document.querySelector(link.hash).getBoundingClientRect().top < innerHeight * 0.43) current = link;
  }
  if (current === activeLink) return;
  activeLink?.removeAttribute("aria-current");
  current?.setAttribute("aria-current", "location");
  activeLink = current;
  marker(nav, current);
}
updateNav();
addEventListener("scroll", updateNav, { passive: true });
function alignMarkers() {
  marker(track, tabs[slide]);
  marker(nav, activeLink);
}
alignMarkers();
if ("ResizeObserver" in window) {
  const sizing = new ResizeObserver(alignMarkers);
  for (const item of [nav, track, ...tabs, ...navlinks]) sizing.observe(item);
} else addEventListener("resize", alignMarkers);

// Start each element when it reaches the viewport, even inside a tall section on mobile.
if ("IntersectionObserver" in window && canAnimate()) {
  const reveal = (element, delay = 0) => {
    if (!element.classList.contains("waiting")) return;
    observer.unobserve(element);
    element.classList.remove("waiting");
    element.closest(".reveal")?.classList.add("shown");
    if (!canAnimate() || element.matches(":focus-within")) return;
    transition(
      element,
      [
        { opacity: 0, translate: "0 32px", scale: ".985" },
        { opacity: 1, offset: 0.76 },
        { opacity: 1, translate: "none", scale: "1" },
      ],
      780,
      delay,
    );
  };
  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        .forEach(({ target }, i) => reveal(target, Math.min(150, i * 65)));
    },
    { threshold: 0.035, rootMargin: "0px 0px -28px" },
  );
  const items = ".screenshots > *, .prose > *, .preview, .faq h2, .faq details, .bottom > *, footer > *";
  for (const el of document.querySelectorAll(items)) {
    el.classList.add("waiting");
    observer.observe(el);
  }
  document.addEventListener("focusin", (event) => {
    const el = event.target.closest(".waiting");
    if (el) reveal(el);
  });
}

// Keep the answer in the document until the closing animation finishes.
for (const details of document.querySelectorAll("details")) {
  const summary = details.querySelector("summary");
  const answer = summary.nextElementSibling;
  summary.addEventListener("click", (event) => {
    if (!canAnimate() || event.defaultPrevented) return;
    event.preventDefault();
    const opening = !details.open || details.classList.contains("closing");
    const height = details.offsetHeight;
    const opacity = details.open ? getComputedStyle(answer).opacity : "0";
    running.get(details)?.cancel();
    running.get(answer)?.cancel();
    details.open = true;
    details.classList.toggle("closing", !opening);
    details.classList.add("expanding");
    const finish = () => {
      details.open = opening;
      details.classList.remove("expanding", "closing");
    };
    const fade = fadesOnly();
    if (!fade) {
      const end = opening ? details.offsetHeight : summary.offsetHeight + details.clientTop;
      transition(
        details,
        [{ height: height + "px" }, { height: end + "px" }],
        opening ? 370 : 285,
        0,
        finish,
      );
    }
    transition(
      answer,
      [
        { opacity, translate: opening ? "0 -6px" : "none" },
        { opacity: opening ? 1 : 0, translate: opening ? "none" : "0 -6px" },
      ],
      opening ? 275 : fade ? 190 : 285,
      opening ? 35 : 0,
      fade ? finish : undefined,
    );
  });
}
// Keep the section height stable when a shorter explanation is selected.
const examples = document.querySelector(".assistant-mode");
const exampleButtons = Array.from(examples.querySelectorAll("button"));
function showExample(key) {
  for (const button of exampleButtons)
    button.setAttribute("aria-pressed", String(button.dataset.example === key));
  for (const item of document.querySelectorAll("#gladik [data-copy], #gladik [data-shot]")) {
    item.hidden = (item.dataset.copy || item.dataset.shot) !== key;
    if (item.hidden || !canAnimate()) continue;
    transition(
      item,
      [
        { opacity: 0, translate: "0 9px" },
        { opacity: 1, translate: "0 0" },
      ],
      340,
    );
  }
}
examples.hidden = false;
for (const button of exampleButtons) {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") !== "true") showExample(button.dataset.example);
  });
}
examples.addEventListener("keydown", (event) => {
  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  const next = exampleButtons.find((button) => button.getAttribute("aria-pressed") !== "true");
  next.focus({ preventScroll: true });
  next.click();
});

// Keep the same-origin installer usable when GitHub's API is unavailable.
async function latest() {
  if (!location.protocol.startsWith("http")) return;
  try {
    const r = await fetch("https://api.github.com/repos/dodikJirni/GLaD-Launcher/releases/latest", {
      signal: AbortSignal.timeout(4800),
    });
    if (!r.ok) return;
    const release = await r.json(),
      v = release.tag_name.replace(/^v/, "");
    if (!/^\d+\.\d+\.\d+$/.test(v) || release.draft || release.prerelease) return;
    const here = document.querySelector("[data-version]").textContent.split(".");
    const diff = v
      .split(".")
      .map((x, i) => Number(x) - Number(here[i]))
      .find(Boolean);
    if (!diff || diff < 0) return;
    const asset = release.assets.find((a) => a.name === "GLaD-Launcher-Setup.exe");
    if (!asset || !/^sha256:[\da-f]{64}$/i.test(asset.digest)) return;
    const url =
      "https://github.com/dodikJirni/GLaD-Launcher/releases/download/v" + v + "/GLaD-Launcher-Setup.exe";
    if (asset.browser_download_url.toLowerCase() !== url.toLowerCase()) return;
    document.querySelectorAll("[data-get]").forEach((a) => (a.href = url));
    document.querySelectorAll("[data-version]").forEach((el) => (el.textContent = v));
    document.querySelector("[data-size]").textContent =
      (asset.size / 1048576).toFixed(1).replace(".", ",") + " МБ";
    document.querySelector("[data-hash]").textContent = asset.digest.slice(7);
    const link = document.querySelector(".mirror");
    link.href = "downloads/GLaD-Launcher-Setup.exe";
    link.textContent = "Скачать с этого сайта версию " + here.join(".");
  } catch {}
}
latest();
