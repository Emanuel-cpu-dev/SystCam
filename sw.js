/* SystCam — Service Worker (offline, red primero para no quedar desactualizado) */
const CACHE = 'systcam-v7';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './js/store.js',
  './js/auth.js',
  './js/files.js',
  './js/calc.js',
  './js/data.js',
  './js/ai.js',
  './js/ui.js',
  './js/views.js',
  './js/project.js',
  './js/app.js',
  './vendor/pdf.min.js',
  './vendor/pdf.worker.min.js',
  './assets/img/login-camaras.jpg',
  './assets/img/login-fibra.jpg',
  './assets/img/login-domo.jpg',
  './assets/img/login-rack.jpg',
  './assets/img/login-red.jpg',
  './assets/img/login-proyecto.jpg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Red primero (para recibir actualizaciones); si falla, cache (offline)
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => cached || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))
      )
  );
});
