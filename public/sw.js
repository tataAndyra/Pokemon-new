/* PokeEevee service worker: network-first, sem cache de jogo (nunca fica velho). */
const CACHE = 'pokeeevee-pwa-v2-eevee-icon';
const PRECACHE = ['/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png', '/favicon-32.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  // Navegação e API sempre da rede (jogo sempre atualizado); assets estáticos
  // idênticos ao precache caem para o cache se a rede falhar.
  event.respondWith(
    fetch(request).catch(async () => {
      const cached = await caches.match(request, { ignoreSearch: true });
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const index = await caches.match('/', { ignoreSearch: true });
        if (index) return index;
      }
      throw new Error('offline');
    })
  );
});
