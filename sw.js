const CACHE = 'family-tree-v1';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(
    ['./', 'gate.js', 'key.json', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'].map(u => c.add(u)))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const skip = u => !u.startsWith('http') || new URL(u).hostname === 'api.github.com';
self.addEventListener('message', e => e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(
  e.data.filter(u => !skip(u)).map(async u => c.put(u, await fetch(u, { mode: u.startsWith(self.location.origin) ? 'cors' : 'no-cors' })))))));
// الإنترنت أولاً حتى تصل التحديثات، والنسخة المحفوظة عند الانقطاع
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || skip(req.url)) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)));
    }
    return res;
  }).catch(async () => (await caches.match(req, { ignoreSearch: true })) ||
    (req.mode === 'navigate' ? caches.match('./') : Response.error())));
});
