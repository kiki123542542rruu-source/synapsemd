// Offline-first Service Worker for SynapseMD (relative paths for GitHub Pages)
const CACHE_NAME = 'synapsemd-v3';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './packs/index.json',
  './packs/cardio-pulm-renal.json',
  './packs/endo-gi-heme.json',
  './packs/neuro-id-ob-psych.json',
  './packs/pharm-biostats-ethics.json',
  './packs/micro-immuno-onc.json',
  './packs/renal-cardio-pulm-2.json',
  './packs/gi-endo-msk-derm.json',
  './packs/peds-ob-neuro-psych-2.json',
  './packs/micro-abx-2.json',
  './packs/biochem-genetics-path.json',
  './packs/ob-peds-surgery.json',
  './packs/neuro-psych-biostats-2.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && (res.type === 'basic' || res.type === 'cors')) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
