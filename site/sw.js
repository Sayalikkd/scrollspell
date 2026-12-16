// Keeps Scrollspell playable offline.
// The page itself is fetched fresh when there is a connection, so updates arrive on the next open.
// Everything else is served from the cache and refreshed in the background.
const CACHE = 'scrollspell-v1';
const FILES = ['./', 'feeds.json', 'words.txt', 'hints.txt', 'lilita.woff2', 'figtree.woff2', 'icon.svg', 'icon-192.png', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('scrollspell-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function save(request, response) {
  if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    if (url.pathname !== '/' && url.pathname !== '/index.html') return;
    const fresh = fetch(e.request).then(r => save('./', r));
    e.waitUntil(fresh.catch(() => {}));
    const slow = new Promise(done => setTimeout(done, 3000)).then(() => caches.match('./'));
    e.respondWith(Promise.race([fresh, slow]).catch(() => caches.match('./')).then(r => r || fresh));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => {
    const fresh = fetch(e.request).then(r => save(e.request, r));
    if (!hit) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return hit;
  }));
});
