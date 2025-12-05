const CACHE_VERSION = 'v4';
const CACHE_NAME = 'psychosis-store-' + CACHE_VERSION;

const STATIC_ASSETS = [
  '/',
  '/css/global.css',
  '/manifest.json'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
      );
    })
  );
  return self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const request = e.request;
  
  if (request.method !== 'GET') return;
  if (request.url.includes('/admin')) return;
  if (request.url.includes('/login')) return;
  if (request.url.includes('/api')) return;
  
  e.respondWith(
    caches.match(request).then((cached) => {
      const fetched = fetch(request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          try {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, clone).catch(() => {});
            });
          } catch (err) {}
        }
        return response;
      }).catch(() => cached);
      
      return cached || fetched;
    })
  );
});
