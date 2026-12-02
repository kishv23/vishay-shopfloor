/* sw.js — minimal offline cache for the MES shell. */
const CACHE = "shopfloor-v1";
const ASSETS = [
  "./", "./index.html", "./css/styles.css",
  "./js/app.js",
  "./js/lib/db.js", "./js/lib/bus.js", "./js/lib/format.js",
  "./js/lib/qr.js", "./js/lib/scan.js", "./js/lib/xlsx.js",
  "./js/data/tension.js", "./js/data/seed.js", "./js/data/actions.js",
  "./js/views/dashboard.js", "./js/views/winding.js", "./js/views/scanview.js",
  "./js/views/inventory.js", "./js/views/labels.js", "./js/views/outbox.js",
  "./manifest.webmanifest"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // let CDN libs hit the network
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
    return res;
  }).catch(() => caches.match("./index.html"))));
});
