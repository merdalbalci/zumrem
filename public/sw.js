// Zümrem service worker: uygulamanın kurulabilmesi ve internet yokken nazik bir sayfa göstermek için.
// Sayfaları önbelleğe ALMAZ; her zaman en güncel içerik sunucudan gelir.
const OFFLINE = "/offline.html";
const CACHE = "zumrem-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([OFFLINE, "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return; // yalnızca sayfa açılışlarına karış
  e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE)));
});
