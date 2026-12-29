// Общее для всех экранов приложения: отступы от выреза камеры, игра без сети, подсказка для iPhone.
(() => {
  const root = document.documentElement, probe = document.createElement("div");
  probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
  root.appendChild(probe);
  const test = new URLSearchParams(location.search).get("safe");
  // Отступы экрана и те же отступы для боя, который на стоячем телефоне нарисован боком.
  window.SAFE = { t: 0, r: 0, b: 0, l: 0, left: 0, right: 0 };
  function measure() {
    const s = getComputedStyle(probe), q = test ? test.split(",").map(Number) : [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat);
    const [t, r, b, l] = q, turned = matchMedia("(pointer:coarse)").matches && innerHeight > innerWidth * 1.1;
    Object.assign(SAFE, { t, r, b, l, left: turned ? t : l, right: turned ? b : r });
    for (const k in SAFE) root.style.setProperty("--safe-" + k, SAFE[k] + "px");
  }
  measure();
  addEventListener("resize", measure);
  document.addEventListener("gesturestart", e => e.preventDefault());

  const home = document.currentScript.src.replace(/shell\.js.*$/, "");
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.register(home + "sw.js", { scope: home }).catch(e => console.log("Без сети не заработает: " + e));
  if (navigator.storage && navigator.storage.persist && matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches)
    navigator.storage.persist();

  // iOS иногда запускает приложение ниже экрана, полосу снизу убирает только поворот. https://bugs.webkit.org/show_bug.cgi?id=313800
  let seen = false, hint = null;
  function checkHeight() {
    const cut = navigator.standalone && innerWidth > innerHeight && innerHeight < Math.min(screen.width, screen.height) - 30;
    if (cut && !seen && !hint) {
      hint = document.createElement("div");
      hint.style.cssText = "position:fixed;z-index:99;left:50%;top:50%;transform:translate(-50%,-50%);width:330px;padding:18px;border:3px solid #f6e7c1;border-radius:16px;background:#1a0e12;color:#f6e7c1;font:18px/1.35 'Russo One',sans-serif;text-align:center";
      hint.innerHTML = "Игра заняла не весь экран. Поверните телефон вертикально и обратно.<br><button style=\"margin-top:14px;padding:12px 28px;border:0;border-radius:12px;background:#ffc62e;color:#1a0e12;font:inherit\">Играть так</button>";
      hint.querySelector("button").onclick = () => { seen = true; checkHeight(); };
      document.body.appendChild(hint);
    }
    if (hint && (!cut || seen)) { hint.remove(); hint = null; }
  }
  setTimeout(() => { checkHeight(); addEventListener("resize", checkHeight); }, 1500);
})();
