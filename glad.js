const descriptions = [
  "Выбирай сборку и запускай Minecraft. Во время игры кнопка «Играть» меняется на «Закрыть».",
  "Магазин подбирает файлы под версию игры и загрузчик. Моды и шейдеры можно искать по названию.",
  "У каждой сборки свои миры, моды и настройки. Поделись готовой сборкой с другом в ZIP.",
  "Загружай свои скины или выбирай из каталога Ely.by. Чтобы рассмотреть скин, поверни модель мышью.",
  "Переключай локальные профили. Выбранный ник появится в игре и на серверах с поддержкой таких профилей.",
  "Настраивай громкость музыки и звуков интерфейса отдельно. Пока идёт игра, музыка в лаунчере на паузе.",
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
// This URL opt-in affects only the current page. It never writes a system or browser preference.
const fullMotion = new URLSearchParams(location.search).get("motion") === "on";
root.classList.toggle("full-motion", fullMotion);
const fadesOnly = () => reduced.matches && !fullMotion;
// Move just the rim reflection. Never transform or crop screenshot pixels.
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  for (const pane of document.querySelectorAll(".bar, .monitor, .preview")) {
    let frame;
    pane.addEventListener("pointermove", (event) => {
      if (fadesOnly()) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bounds = pane.getBoundingClientRect();
        pane.style.setProperty("--light-x", Math.round(event.clientX - bounds.left) + "px");
        pane.style.setProperty("--light-y", Math.round(event.clientY - bounds.top) + "px");
      });
    });
    pane.addEventListener("pointerleave", () => {
      cancelAnimationFrame(frame);
      pane.style.removeProperty("--light-x");
      pane.style.removeProperty("--light-y");
    });
  }
}
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const screenImage = document.querySelector("#screen");
const panel = document.querySelector("#screen-panel");
const track = tabs[0].parentElement;
const nav = document.querySelector("nav");
const examples = document.querySelector(".assistant-mode");
const exampleButtons = Array.from(examples.querySelectorAll("button"));
const menu = document.querySelector(".menu");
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
  container.style.setProperty("--marker-y", item.offsetTop + "px");
  container.style.setProperty("--marker-height", item.offsetHeight + "px");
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
const galleryQuery = new URL(document.getElementById("screen").src).search;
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
  image.src = "assets/screen-" + n + ".png" + galleryQuery;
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
menu.hidden = false;
function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  if (open && canAnimate())
    transition(
      nav,
      [
        { opacity: 0, translate: "0 -6px", scale: ".98" },
        { opacity: 1, translate: "none", scale: "1" },
      ],
      260,
    );
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target) && menu.getAttribute("aria-expanded") === "true") setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus({ preventScroll: true });
  }
});
document.addEventListener("focusin", (event) => {
  if (!event.target.closest(".bar") && menu.getAttribute("aria-expanded") === "true") setMenu(false);
});
matchMedia("(max-width:740px)").addEventListener?.("change", () => setMenu(false));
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
  marker(
    examples,
    exampleButtons.find((el) => el.getAttribute("aria-pressed") === "true"),
  );
}
alignMarkers();
if ("ResizeObserver" in window) {
  const sizing = new ResizeObserver(alignMarkers);
  for (const item of [nav, track, ...tabs, ...navlinks, ...exampleButtons]) sizing.observe(item);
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
function showExample(key) {
  for (const button of exampleButtons)
    button.setAttribute("aria-pressed", String(button.dataset.example === key));
  alignMarkers();
  if (canAnimate()) {
    transition(
      document.querySelector(".robot"),
      [
        { opacity: 1, rotate: "0deg" },
        { opacity: 1, rotate: key === "log" ? "12deg" : "-8deg", offset: 0.42 },
        { opacity: 1, rotate: "0deg" },
      ],
      450,
    );
  }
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
alignMarkers();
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

// Enlarge the currently visible image only. The gallery stays on its selected tab.
const viewer = document.querySelector("#viewer");
const stage = viewer.querySelector(".viewer-image");
const zoom = viewer.querySelector("[data-zoom]");
function setZoom(large) {
  stage.classList.toggle("zoomed", large);
  zoom.setAttribute("aria-pressed", String(large));
  zoom.setAttribute("aria-label", large ? "Уместить в окне" : "Увеличить");
  zoom.querySelector("use").setAttribute("href", large ? "#fit" : "#zoom");
  stage.scrollTo((stage.scrollWidth - stage.clientWidth) / 2, (stage.scrollHeight - stage.clientHeight) / 2);
}
if (typeof viewer.showModal === "function") {
  for (const frame of document.querySelectorAll(".monitor,.preview")) {
    const enlarge = document.createElement("button");
    enlarge.className = "expand-shot pane";
    enlarge.type = "button";
    enlarge.setAttribute("aria-label", "Открыть скриншот");
    enlarge.setAttribute("aria-haspopup", "dialog");
    enlarge.innerHTML = '<svg aria-hidden="true"><use href="#expand" /></svg>';
    frame.append(enlarge);
    frame.classList.add("enlargeable");
    frame.addEventListener("click", (event) => {
      if (event.target !== frame && !enlarge.contains(event.target) && !event.target.matches("img")) return;
      const current = frame.querySelector("img:not([hidden]):not(.leaving)");
      if (!current?.naturalWidth) return;
      const img = new Image();
      img.src = current.currentSrc;
      img.alt = current.alt;
      viewer.querySelector("#viewer-label").textContent = img.alt;
      stage.replaceChildren(img);
      viewer.showModal();
      setZoom(false);
      if (canAnimate())
        transition(
          stage,
          [
            { opacity: 0, scale: ".975" },
            { opacity: 1, scale: "1" },
          ],
          300,
        );
    });
  }
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer || event.target === stage || event.target.closest("[data-dismiss]"))
      viewer.close();
    else if (event.target.closest("img,[data-zoom]")) setZoom(!stage.classList.contains("zoomed"));
  });
  viewer.addEventListener("close", () => stage.replaceChildren());
}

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
