const CACHE_VERSION = "royal-arena-shell-v3";
const SHELL_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./firebase.js",
  "./engines.js",
  "./audio.js",
  "./voice-calls.js"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(SHELL_FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("royal-arena-") && key !== CACHE_VERSION).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.includes("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh.ok) {
          const cache = await caches.open(CACHE_VERSION);
          await cache.put("./index.html", fresh.clone());
        }
        return fresh;
      } catch {
        return (await caches.match("./index.html")) || (await caches.match("./"));
      }
    })());
    return;
  }

  if (!/\.(?:css|js|mjs|png|jpe?g|webp|svg|woff2?|ttf|ico|json)$/i.test(url.pathname)) return;

  const cachePromise = caches.open(CACHE_VERSION);
  const networkUpdate = fetch(request).then(response => {
    if (response.ok && response.type === "basic") {
      return cachePromise.then(cache => cache.put(request, response.clone())).then(() => response);
    }
    return response;
  });

  event.waitUntil(networkUpdate.then(() => undefined).catch(() => undefined));
  event.respondWith(cachePromise.then(cache => cache.match(request)).then(cached => {
    if (cached) return cached;
    return networkUpdate;
  }));
});
