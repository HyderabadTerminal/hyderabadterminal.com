/* Offline cache so the TV keeps running if Wi-Fi drops.
   Page/code/menu: network first (edits show up on next load). Images/fonts: cache first. */
const CACHE = '1more-tv-v5'; // keep in step with CACHE_NAME in app.js
// Only the essentials up front; dish photos are cached the first time they are shown.
const ASSETS = [
  "./",
  "index.html",
  "intro.html",
  "style.css",
  "app.js",
  "menu.js",
  "manifest.webmanifest",
  "fonts/fonts.css",
  "fonts/fredoka-latin-ext.woff2",
  "fonts/fredoka-latin.woff2",
  "fonts/outfit-latin-ext.woff2",
  "fonts/outfit-latin.woff2",
  "img/logo-0.webp",
  "img/logo-1.webp",
  "img/logo-2.webp",
  "img/logo-3.webp",
  "img/logo-4.webp",
  "img/logo.webp",
  "img/sticker.webp"
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (/\.mp4(\?|$)/.test(req.url)) return;   // video: let the browser stream it (range requests)
  const isStatic = /\/(img|fonts)\//.test(req.url);
  if (isStatic) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })));
  } else {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => {
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
  }
});
