/* معلّم — بيشتغل من غير نت بعد أول فتح */
const V = "moallem-v9";
const ASSETS = ["./", "index.html", "style.css", "app.js", "manifest.webmanifest", "icons/icon.svg",
  "fonts/cairo-arabic-400.woff2", "fonts/baloo-arabic-700.woff2"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.location.origin)) return;
  e.respondWith((async () => {
    const cache = await caches.open(V);
    try {
      const res = await fetch(req);
      if (res && res.status === 200) cache.put(req, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === "navigate") { const idx = await cache.match("index.html"); if (idx) return idx; }
      throw err;
    }
  })());
});
