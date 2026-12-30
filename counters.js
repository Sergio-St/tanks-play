// Счётчики: помогают увидеть, где игроки бросают игру. Подробно в README, раздел «Счётчики».
// Имён, почты и адресов здесь нет: только случайный номер этого браузера. Адрес из сети Amplitude не хранит, пока мы сами об этом не попросим.
// Пока ключ пустой, ничего не собирается и не отправляется, и уведомления нет.
(function () {
  // Ключ проекта Amplitude. Он не секретный: с ним можно только присылать события, а читать их нельзя.
  var KEY = "";
  var ADDRESS = "https://api2.amplitude.com/2/httpapi";

  var STORE = "tanks-revival.counters";
  var SAVE = "tanks-revival.progress";
  var SEND_AFTER = 3000;
  var RETRY_AFTER = 20000;
  var MOST_AT_ONCE = 50;
  var MOST_WAITING = 300;
  var NEW_VISIT_AFTER = 30 * 60 * 1000;
  var DAY = 24 * 60 * 60 * 1000;
  // Уведомление считается увиденным, если простояло на экране столько.
  var NOTICE_TIME = 3000;

  // С компьютера разработчика ничего не шлём.
  var home = !/^https?:$/.test(location.protocol) || /^(localhost|127\.|\[::1\])/.test(location.hostname);
  var ready = KEY !== "" && !home;

  var memory = null;
  var queue = [];
  var flying = [];
  var timer = 0;
  var opened = Date.now();
  var visit = opened;
  var hiddenAt = 0;
  var number = 0;
  var place = "loading";
  var version = "";

  function read() {
    if (memory)
      return memory;
    try {
      memory = JSON.parse(localStorage.getItem(STORE));
    } catch (error) {
      memory = null;
    }
    if (!memory || typeof memory !== "object")
      memory = {};
    return memory;
  }

  function write() {
    try {
      localStorage.setItem(STORE, JSON.stringify(memory));
    } catch (error) {
      // Хранилище закрыто: номер проживёт до закрытия вкладки.
    }
  }

  // Браузер сам просит не следить за игроком: считаем это отказом, пока игрок не включит счётчики сам.
  function refused() {
    var state = read();
    return state.off === undefined ? navigator.globalPrivacyControl === true : state.off;
  }

  function on() {
    return ready && !refused();
  }

  function random() {
    var bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.prototype.map.call(bytes, function (part) { return (part + 256).toString(16).slice(1); }).join("");
  }

  function player() {
    var state = read();
    if (state.id)
      return state;
    var old = false;
    try {
      old = localStorage.getItem(SAVE) !== null;
    } catch (error) { }
    state.id = random();
    state.first = Date.now();
    state.visits = 0;
    // Играл ещё до счётчиков: в воронку новичков такой не годится.
    state.old = old;
    write();
    return state;
  }

  function count(name, details) {
    if (!on())
      return;
    var state = player();
    var now = Date.now();
    var all = {
      place: place,
      seconds: Math.round((now - visit) / 1000),
      day: Math.max(0, Math.floor(now / DAY) - Math.floor(state.first / DAY)),
      visit: state.visits,
      newcomer: !state.old,
      device: navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 500 ? "phone" : navigator.maxTouchPoints > 0 ? "touch" : "computer",
      host: location.hostname
    };
    for (var key in details)
      all[key] = details[key];
    number++;
    queue.push({ event_type: name, time: now, session_id: visit, device_id: state.id, insert_id: state.id.slice(0, 12) + "-" + visit + "-" + number,
      app_version: version, platform: "Web", event_properties: all });
    if (queue.length > MOST_WAITING)
      queue.splice(0, queue.length - MOST_WAITING);
    plan(SEND_AFTER);
  }

  function plan(wait) {
    if (!timer)
      timer = setTimeout(send, wait);
  }

  function letter(events) {
    return JSON.stringify({ api_key: KEY, events: events });
  }

  function send() {
    timer = 0;
    if (!on() || flying.length > 0 || queue.length === 0)
      return;
    flying = queue.splice(0, MOST_AT_ONCE);
    fetch(ADDRESS, { method: "POST", headers: { "Content-Type": "application/json" }, body: letter(flying) }).then(function (answer) {
      // Ошибка в самом письме не исправится от повтора, а перегрузка пройдёт.
      return answer.status === 429 || answer.status >= 500;
    }, function () {
      return true;
    }).then(function (again) {
      if (again)
        queue = flying.concat(queue);
      flying = [];
      if (queue.length > 0)
        plan(again ? RETRY_AFTER : SEND_AFTER);
    });
  }

  // Страницу могут закрыть в любой миг, поэтому последнее письмо отдаём браузеру: он дошлёт его сам.
  // Письмо, которое ещё в пути, повторяем: двойники Amplitude отсеивает по insert_id.
  function sendLast() {
    if (!on() || !navigator.sendBeacon)
      return;
    if (flying.length > 0)
      navigator.sendBeacon(ADDRESS, letter(flying));
    while (queue.length > 0 && navigator.sendBeacon(ADDRESS, letter(queue.slice(0, MOST_AT_ONCE))))
      queue.splice(0, MOST_AT_ONCE);
  }

  function startVisit(name) {
    if (!on())
      return;
    var state = player();
    state.visits++;
    write();
    count(name);
  }

  function hide() {
    if (hiddenAt)
      return;
    hiddenAt = Date.now();
    count("game_hidden");
    sendLast();
  }

  function show() {
    if (!hiddenAt)
      return;
    var away = Date.now() - hiddenAt;
    hiddenAt = 0;
    if (away > NEW_VISIT_AFTER) {
      visit = Date.now();
      startVisit("game_open");
      return;
    }
    count("game_back", { away: Math.round(away / 1000) });
  }

  function turn(enabled) {
    var state = read();
    queue = [];
    // При отказе стираем и номер: если игрок включит счётчики снова, он будет для нас новым.
    memory = enabled ? { id: state.id, first: state.first, visits: state.visits, old: state.old, off: false } : { off: true };
    memory.seen = true;
    write();
    if (enabled)
      startVisit("game_open");
  }

  function notice() {
    var box = document.getElementById("counters");
    if (!box || !on() || read().seen)
      return;
    box.style.display = "block";
    var shown = Date.now();
    document.getElementById("counters-off").onclick = function () {
      turn(false);
      box.textContent = "Usage data is off. You can turn it on in Statistics.";
    };
    api.noticeTime = function () { return Date.now() - shown; };
  }

  var api = window.tanksCounters = {
    count: count,
    // Что сейчас на экране. Уходит с каждым событием: по последнему видно, где игрок закрыл игру.
    setPlace: function (name) { place = name; },
    available: function () { return ready; },
    on: on,
    turn: turn,
    noticeTime: function () { return 0; },

    /** Страница открылась. Вызывается один раз, до загрузки игры. */
    open: function (gameVersion) {
      version = gameVersion;
      startVisit("game_open");
      notice();
    },

    /** Игра загрузилась, экран загрузки сейчас исчезнет. */
    loaded: function (started) {
      count("load_done", { load_seconds: Math.round((Date.now() - started) / 1000) });
      if (on() && api.noticeTime() >= NOTICE_TIME) {
        read().seen = true;
        write();
      }
    },

    failed: function (reason) {
      count("load_failed", { reason: String(reason).slice(0, 120) });
    }
  };

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden")
      hide();
    else
      show();
  });
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", show);
})();
