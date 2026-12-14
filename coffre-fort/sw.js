// Fonctionne hors connexion : les fichiers de l'appli sont gardés en cache.
// Les photos et vidéos, elles, ne passent jamais par ici (elles restent chiffrées dans IndexedDB).
const CACHE = 'coffre-v21';
const FILES = ['./', 'index.html', 'style.css', 'js/app.js', 'js/store.js', 'js/editor.js', 'js/colors.js', 'js/wheel.js', 'js/feed.js', 'js/vexport.js', 'js/vendor/mp4box.min.js', 'js/vendor/mp4-muxer.mjs', 'js/vendor/argon2.min.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
