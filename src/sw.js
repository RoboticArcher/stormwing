// cacheName and shell are supplied by cache-shell.mjs after Vite emits the build.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          shell.map((path) => new Request(path, { cache: 'reload' })),
        ),
      ),
  )
})
self.addEventListener('message', (event) => {
  if (event.data === 'activate') event.waitUntil(self.skipWaiting())
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((k) => k.startsWith('stormwing-') && k !== cacheName)
          .map((k) => caches.delete(k)),
      )
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== location.origin) return
  const path = url.pathname === '/' ? '/index.html' : url.pathname
  if (shell.includes(path))
    event.respondWith(
      caches
        .open(cacheName)
        .then((cache) => cache.match(path))
        .then((hit) => hit || fetch(event.request)),
    )
})
