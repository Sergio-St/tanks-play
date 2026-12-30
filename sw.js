// Хранит игру на устройстве: второй запуск не качает её заново и работает без сети.
// Страница берётся из сети, а если сети нет, из запаса. У файлов игры в имени есть отпечаток содержимого,
// поэтому однажды скачанный файл не меняется и из сети больше не нужен.
const PAGE = "tanks-page";
const GAME = "tanks-game";
const SHELL = ["./", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(caches.open(PAGE).then(cache => cache.addAll(SHELL.map(path => new Request(path, { cache: "no-cache" })))));
});

self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || !url.href.startsWith(self.registration.scope))
    return;
  // Карточная игра лежит внутри этого же адреса и хранит себя сама.
  if (url.href.startsWith(self.registration.scope + "cards/"))
    return;
  if (url.pathname.includes("/game/") || url.pathname.includes("/StreamingAssets/"))
    event.respondWith(fromStore(event));
  else
    event.respondWith(fromNetwork(event));
});

async function fromStore(event) {
  const cache = await caches.open(GAME);
  const stored = await cache.match(event.request.url);
  if (stored)
    return stored;
  const response = await fetch(event.request);
  // На диске может не хватить места, тогда игра просто скачается в следующий раз ещё раз.
  if (response.status === 200)
    event.waitUntil(cache.put(event.request.url, response.clone()).catch(error => console.log("Not stored: " + error)));
  return response;
}

async function fromNetwork(event) {
  const cache = await caches.open(PAGE);
  const page = event.request.mode === "navigate";
  const key = page ? self.registration.scope : event.request.url;
  try {
    const response = await fetch(event.request.url, { cache: "no-cache", signal: AbortSignal.timeout(6000) });
    if (response.ok) {
      event.waitUntil(cache.put(key, response.clone()));
      return response;
    }
    return await cache.match(key) || response;
  } catch (error) {
    return await cache.match(key) || Response.error();
  }
}

self.addEventListener("message", event => {
  if (!event.data || !event.data.keep)
    return;
  const keep = event.data.keep.map(path => new URL(path, self.registration.scope).href);
  event.waitUntil(caches.open(GAME).then(async cache => {
    for (const request of await cache.keys())
      if (!keep.includes(request.url))
        await cache.delete(request);
  }));
});
