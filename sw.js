// Keeps a copy of the app's own files so it opens on a weak connection.
// The list itself is never stored here.
const PREFIX = 'printlist-';
const CACHE = PREFIX + 'v10';
const FILES = ['./', 'style.css', 'app.js', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const KNOWN = new Set(FILES.map((f) => new URL(f, self.registration.scope).pathname));

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // Only this app's old copies: other projects on the same github.io address share this storage.
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !KNOWN.has(url.pathname)) return;
  const key = url.origin + url.pathname; // drop anything shared in the address
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy)));
    }
    return res;
  }).catch(async () => (await caches.match(key)) || Response.error()));
});
