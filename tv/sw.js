/* Offline cache so the TV keeps running if Wi-Fi drops.
   Page/code/menu: network first (edits show up on next load). Images/fonts: cache first. */
const CACHE = '1more-tv-v1';
const ASSETS = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "menu.js",
  "manifest.webmanifest",
  "fonts/fonts.css",
  "fonts/fredoka-latin-ext.woff2",
  "fonts/fredoka-latin.woff2",
  "fonts/outfit-latin-ext.woff2",
  "fonts/outfit-latin.woff2",
  "img/chicken-cheesy-cones-t.webp",
  "img/chicken-cheesy-cones.webp",
  "img/chicken-hyderabadi-biryani-t.webp",
  "img/chicken-hyderabadi-biryani.webp",
  "img/chicken-hyderabadi-haleem-t.webp",
  "img/chicken-hyderabadi-haleem.webp",
  "img/chicken-keema-pao-t.webp",
  "img/chicken-keema-pao.webp",
  "img/chicken-keema-pizza-t.webp",
  "img/chicken-keema-pizza.webp",
  "img/chicken-momo-t.webp",
  "img/chicken-momo.webp",
  "img/chicken-nuggets-t.webp",
  "img/chicken-nuggets.webp",
  "img/chicken-tikka-pizza-t.webp",
  "img/chicken-tikka-pizza.webp",
  "img/chicken-tikka-wrap-t.webp",
  "img/chicken-tikka-wrap.webp",
  "img/crunchy-chicken-roll-t.webp",
  "img/crunchy-chicken-roll.webp",
  "img/fiery-lollypops-t.webp",
  "img/fiery-lollypops.webp",
  "img/fries-masala-chat-t.webp",
  "img/fries-masala-chat.webp",
  "img/icon-192.png",
  "img/icon-512.png",
  "img/logo-0.webp",
  "img/logo-1.webp",
  "img/logo-2.webp",
  "img/logo-3.webp",
  "img/logo-4.webp",
  "img/logo.webp",
  "img/mutton-bihari-kebabs-t.webp",
  "img/mutton-bihari-kebabs.webp",
  "img/mutton-hyderabadi-haleem-t.webp",
  "img/mutton-hyderabadi-haleem.webp",
  "img/mutton-kebab-pizza-t.webp",
  "img/mutton-kebab-pizza.webp",
  "img/mutton-kebab-wrap-t.webp",
  "img/mutton-kebab-wrap.webp",
  "img/mutton-keema-pao-t.webp",
  "img/mutton-keema-pao.webp",
  "img/mutton-keema-pizza-t.webp",
  "img/mutton-keema-pizza.webp",
  "img/mutton-momo-with-mutton-soup-t.webp",
  "img/mutton-momo-with-mutton-soup.webp",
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
  const isStatic = /\/(img|fonts)\//.test(req.url);
  if (isStatic) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res;
    })));
  } else {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => {
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
  }
});
