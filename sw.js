// Keeps a copy of the app's own files so it opens without a signal, and holds an update back until the person says yes.
// The list itself is never stored here. The version number comes from version.js.
importScripts('version.js');
const PREFIX = 'printlist-';
const CACHE = PREFIX + APP.version;
const FILES = ['./', 'style.css', 'kit.css', 'theme.js', 'version.js', 'working.js', 'working.css', 'vote.js', 'vote.css', 'kit.js', 'back.js', 'back.css', 'snapshot.js', 'google.js', 'guide.js', 'app.js', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon-180.png'];
const at = (f) => new URL(f, self.registration.scope).href;
const KNOWN = new Set(FILES.map(at));

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  // Only this app's old copies: other projects on the same github.io address share this storage.
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => {
  if (e.data === 'about' && e.ports[0]) e.ports[0].postMessage(APP);
  if (e.data === 'update') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  let key = url.origin + url.pathname; // drops anything shared in the address
  if (key === at('index.html')) key = at('./');
  if (e.request.method !== 'GET' || !KNOWN.has(key)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fresh = async () => {
      const res = await fetch(key, { cache: 'no-cache' });
      if (res.ok) await cache.put(key, res.clone());
      return res;
    };
    // config.js holds the Google address, which can change without an update, so the newest one wins.
    if (key === at('config.js')) {
      const res = await fresh().catch(() => null);
      return res && res.ok ? res : (await cache.match(key)) || res || Response.error();
    }
    return (await cache.match(key)) || fresh();
  })());
});
