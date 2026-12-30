/* WashGuide PWA — publicación manual en GitHub Pages. */
const CACHE_PREFIX = "washguide-shell-";
const CACHE_NAME = CACHE_PREFIX + "v5";
const BASE_URL = self.registration.scope;
const INDEX_URL = new URL("index.html", BASE_URL).href;
const APP_SHELL = [
  BASE_URL,
  INDEX_URL,
  new URL("washguide-logo.webp", BASE_URL).href,
  new URL("manifest.webmanifest", BASE_URL).href,
  new URL("icons/icon-192.png", BASE_URL).href,
  new URL("icons/icon-512.png", BASE_URL).href,
  new URL("icons/icon-maskable-512.png", BASE_URL).href,
  new URL("icons/apple-touch-icon.png", BASE_URL).href,
  new URL("icons/favicon-32.png", BASE_URL).href
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(BASE_URL)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(INDEX_URL, fresh.clone());
        }
        return fresh;
      } catch (_) {
        return (await caches.match(INDEX_URL)) ||
               (await caches.match(BASE_URL)) ||
               Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try { return await fetch(request); }
    catch (_) { return Response.error(); }
  })());
});
