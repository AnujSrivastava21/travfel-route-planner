// Offline support for the Route Planner.
// The app itself (its code, styles and page) is kept on the device after the first online visit,
// so the app opens without a connection. Live data (/api/...) is never cached: it needs the internet.
// Map tiles and fonts come from other websites, so they are not cached here.

const CACHE = 'route-planner-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // other websites: let the browser handle them
  if (url.pathname.startsWith('/api/')) return; // live route and place data: always from the network

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        // Online: use the newest copy, and keep a copy for when there is no connection.
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      } catch {
        // Offline: use the saved copy of the page or file.
        const saved = (await cache.match(request)) || (await cache.match('/'));
        return saved || Response.error();
      }
    })()
  );
});
