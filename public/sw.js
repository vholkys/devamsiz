// The production export injects a version and its exact asset list.
const CACHE_NAME = 'devamsiz-__BUILD_ID__';
const ASSETS = /* precache */ [];
const scoped = path => new URL(path, self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    if (!ASSETS.length) throw new Error('Use npm run export:web to prepare the offline cache.');
    const cache = await caches.open(CACHE_NAME);
    // A failure must reject installation. The last working worker stays active.
    await cache.addAll(ASSETS.map(path => new Request(scoped(path), { cache: 'reload' })));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('devamsiz-') && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const url = new URL(request.url);
  // Never cache callback parameters, tokens or API responses.
  const path = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  const page = path.replace(/\.html$/, '').replace(/\/$/, '');
  const asset = request.mode === 'navigate' ? (page === 'index' || !page ? './' : page) : path;
  if (!ASSETS.includes(asset)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(scoped(asset))) || fetch(request);
  })());
});
