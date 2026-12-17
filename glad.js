const descriptions = [
  "Выбирай сборку и запускай Minecraft. Во время игры кнопка «Играть» меняется на «Закрыть».",
  "Магазин подбирает файлы под версию игры и загрузчик. Моды и шейдеры можно искать по названию.",
  "Отдельная папка для каждого мира с его модами и настройками. Передай готовую сборку другу в ZIP.",
  "Загружай свои скины или выбирай из каталога Ely.by. Чтобы рассмотреть скин, поверни модель мышью.",
  "Переключай локальные профили. Выбранный ник появится в игре и на серверах с поддержкой таких профилей.",
  "Выбирай, сворачивать ли лаунчер при запуске Minecraft, и настраивай обновления и анимации.",
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const screenImage = document.querySelector("#screen");
const panel = document.querySelector("#screen-panel");
let slide = 0,
  request = 0;
const counter = document.querySelector("#counter"),
  caption = document.querySelector(".caption p");
async function display(index) {
  const n = (index + tabs.length) % tabs.length,
    serial = ++request;
  slide = n;
  const image = new Image();
  image.src = "assets/screen-" + n + ".png";
  try {
    await image.decode();
  } catch {
    if (serial === request) caption.textContent = "Скриншот не загрузился. Попробуй ещё раз.";
    return;
  }
  if (serial !== request) return;
  tabs.forEach((button, i) => {
    button.setAttribute("aria-selected", String(i === n));
    button.tabIndex = i === n ? 0 : -1;
  });
  panel.setAttribute("aria-labelledby", tabs[n].id);
  screenImage.src = image.src;
  screenImage.alt = tabs[n].textContent + " в GLaD Launcher";
  if (!reduced.matches)
    screenImage.animate(
      [
        { opacity: 0.45, transform: "translateY(4px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 270, easing: "ease-out" },
    );
  counter.textContent = "0" + (n + 1) + " / 06";
  caption.textContent = descriptions[n];
  const track = tabs[n].parentElement;
  track.scrollTo({
    left: tabs[n].offsetLeft - track.offsetLeft - track.clientWidth / 2 + tabs[n].offsetWidth / 2,
    behavior: reduced.matches ? "instant" : "smooth",
  });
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
function updateNav() {
  root.classList.toggle("scrolled", scrollY > 30);
  let current;
  for (const link of navlinks) {
    if (document.querySelector(link.hash).getBoundingClientRect().top < innerHeight * 0.43) current = link;
    link.removeAttribute("aria-current");
  }
  current?.setAttribute("aria-current", "location");
}
updateNav();
addEventListener("scroll", updateNav, { passive: true });
if ("IntersectionObserver" in window && !reduced.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          e.target.classList.add("shown");
          observer.unobserve(e.target);
        }
    },
    { threshold: 0.035, rootMargin: "0px 0px -32px" },
  );
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
  root.classList.add("motion");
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
