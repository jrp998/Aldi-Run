const PREFIX = "aldirun-mk-shell-";
const CACHE_VERSION = PREFIX + "5";
const scope = self.registration.scope;
const index = new URL("index.html", scope).href;
const shell = [
  "./", "index.html", "manifest.webmanifest", "../icon-192.png", "../icon-512.png",
  "../icon-maskable-512.png", "../apple-touch-icon.png", "../favicon-32.png"
].map(path => new URL(path, scope).href);
const shellURLs = new Set(shell);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_VERSION)
    .then(cache => cache.addAll(shell.map(url => new Request(url,{cache:"reload"}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(PREFIX) && key !== CACHE_VERSION).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const {request} = event;
  if (request.method !== "GET") return;
  const page = request.mode === "navigate" && request.url.startsWith(scope);
  if (!page && !shellURLs.has(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    try {
      const response = await (page ? fetch(request, {cache:"no-cache"}) : fetch(request));
      if (response.ok) await cache.put(page ? index : request, response.clone()).catch(() => {});
      return response;
    } catch (error) {
      const cached = await cache.match(page ? index : request);
      if (cached) return cached;
      throw error;
    }
  })());
});
