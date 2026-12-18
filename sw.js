// Offline-Cache. Bei Änderungen an Dateien VERSION erhöhen.
const VERSION = 'waehlscheibe-v4';
const DATEIEN = [
  './', 'index.html', 'manifest.webmanifest', 'css/stil.css',
  'js/app.js', 'js/geometrie.js', 'js/klang.js', 'js/vibration.js',
  'js/fotoscheibe.js', 'js/anruf.js', 'js/einstellungen.js',
  ...['w48s', 'fetap61', 'gpo746', 'detewe'].flatMap((m) =>
    ['modell.json', 'foto.jpg', 'ring.webp', 'scheibe.webp', 'ziffern.webp', 'anschlag.webp'].map((d) => `modelle/${m}/${d}`)),
  'sounds/anschlag.wav', 'sounds/ruhe.wav', 'sounds/impuls_a.wav', 'sounds/impuls_b.wav',
  'sounds/ratsche_a.wav', 'sounds/ratsche_b.wav', 'sounds/klingel.mp3',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png', 'icons/icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Netz zuerst (immer aktuell), ohne Netz aus dem Cache
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request)
    .then((antwort) => {
      if (antwort.ok && new URL(e.request.url).origin === location.origin) {
        const kopie = antwort.clone();
        caches.open(VERSION).then((c) => c.put(e.request, kopie));
      }
      return antwort;
    })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
