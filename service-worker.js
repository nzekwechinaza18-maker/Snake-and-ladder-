/* Royal Arena service worker.
   Cache only the app shell and same-origin static assets.
   Firebase, WebRTC, calls, chat, presence and multiplayer data remain network-only. */
/* Firebase Messaging shares this worker with the app-shell cache worker. */
try {
  importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
  firebase.initializeApp({
    apiKey: "AIzaSyDYc10RtyuCPtsDAXDNaaByvci2ng6DVOc",
    authDomain: "snakes-3eed9.firebaseapp.com",
    projectId: "snakes-3eed9",
    messagingSenderId: "981267337532",
    appId: "1:981267337532:web:b35f20b35f6326c9a70e39"
  });
  firebase.messaging().onBackgroundMessage(payload => {
    const title = payload.notification?.title || payload.data?.title || "Royal Arena";
    const body = payload.notification?.body || payload.data?.body || "You have a new update.";
    self.registration.showNotification(title, {
      body, icon: "./favicon.ico",
      tag: payload.data?.eventId || "royal-arena",
      data: payload.data || {}
    });
  });
} catch (error) {
  console.warn("[Royal Arena] Background push notifications are unavailable:", error);
}

const CACHE_VERSION = 'royal-arena-shell-v11';
const APP_SHELL = [
  './index.html',
  './assets/royal-arena-worlds.css',
  './assets/royal-arena-mobile.css',
  './js/mobile-screen-templates.js',
  './js/auth-ui.js',
  './js/3d-board.js',
  './js/firebase-core.js',
  './js/voice-calls.js',
  './js/music-player.js',
  './js/cache-manager.js',
  './js/graphics-manager.js',
  './js/royal-delight.js',
  './js/royal-sparkle.js',
  './js/update-manager.js',
  './games/chess-uno.js'
];
const SCOPE_URL = new URL(self.registration.scope);
const isAppUrl = url => url.origin === SCOPE_URL.origin && url.pathname.startsWith(SCOPE_URL.pathname);
const isScript = url => /\.(?:js|mjs)$/i.test(url.pathname);
const isStaticAsset = url => /\.(?:css|png|jpe?g|webp|svg|woff2?|ttf|ico)$/i.test(url.pathname);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(APP_SHELL.map(path => new URL(path, SCOPE_URL).toString()));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('royal-arena-shell-') && key !== CACHE_VERSION).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!isAppUrl(url)) return; // Do not intercept Firebase, CDN modules, WebRTC or other remote services.

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_VERSION);
          await cache.put(new URL('./index.html', SCOPE_URL).toString(), response.clone());
        }
        return response;
      } catch {
        return (await caches.match(request)) ||
          (await caches.match(new URL('./index.html', SCOPE_URL).toString())) ||
          new Response('Royal Arena is offline. Connect to the internet and reload.', {
            status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
      }
    })());
    return;
  }

  if (isScript(url)) {
    // Always prefer current code; use the cached copy only when offline.
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_VERSION);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(request)) || Response.error();
      }
    })());
    return;
  }

  if (isStaticAsset(url)) {
    // Return a cached image/font immediately, while refreshing it in the background.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_VERSION);
      const cached = await cache.match(request);
      const refresh = fetch(request).then(response => {
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      }).catch(() => cached);
      return cached || await refresh || Response.error();
    })());
  }
});
