// Faz o app abrir sem internet. Com internet, a versão mais nova sempre vem primeiro.
const CACHE = 'placar-de-bisca';
const APP = new URL('./', self.registration.scope).href;
const FILES = [APP, 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const SLOW_MS = 3000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(APP)) return;

  const network = fetch(request).then(async (response) => {
    if (response.ok) {
      const cache = await caches.open(CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  });
  event.waitUntil(network.catch(() => {}));

  event.respondWith(
    (async () => {
      const saved = await caches.match(request, { ignoreSearch: true, cacheName: CACHE });
      if (!saved) return network;
      // Sem sinal ou com sinal fraco, usa a cópia guardada.
      const slow = new Promise((resolve) => setTimeout(() => resolve(saved), SLOW_MS));
      return Promise.race([network.catch(() => saved), slow]);
    })(),
  );
});
