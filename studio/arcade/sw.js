// Ola Arcade static shell only. Never cache exports, user records, or prize photos.
const scopeURL = new URL(self.registration.scope);
const scopeAllowed = scopeURL.pathname === '/studio/arcade/' || ['localhost', '127.0.0.1'].includes(scopeURL.hostname);
// Versioned resource URLs keep older HTTP caches from mixing code and styles.
// Revalidate the exact shell at install and online fetch; user data is never fetched.
const CACHE = 'ola-arcade-shell-20261212-r7-upgrade';
const ASSETS = ['./', './index.html', './arcade.css', './arcade.mjs', './arcade-core.mjs', './icon.svg', './icon-192.png', './icon-512.png', './manifest.webmanifest', './assets/ola-globe.webp', './assets/ola-touch-icon.png', './assets/ola-favicon.png', './assets/ola-hq-lockup.png', './arcade.c04f33c6c83a.css', './arcade.01838a7e1968.mjs', './arcade-core.e6b254a63eaf.mjs'];
const urls = new Set(ASSETS.map(path => new URL(path, self.registration.scope).href));
// Older tabs can finish requests after activation; never read their stale cache.
const cachedResponse = url => caches.open(CACHE).then(cache => cache.match(url));
self.addEventListener('install', event => { if (!scopeAllowed) { event.waitUntil(self.registration.unregister()); return; } event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...urls].map(url => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', event => { if (!scopeAllowed) return; event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ola-arcade-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', event => {
 if (!scopeAllowed) return;
 // Fragments are client-side anchors, not distinct static resources. Keep queries strict.
 const resourceURL = new URL(event.request.url);
 resourceURL.hash = '';
 if (event.request.method !== 'GET' || !urls.has(resourceURL.href)) return;
 event.respondWith(fetch(event.request, { cache: 'reload' }).then(response => {
  if (response.ok) { const copy = response.clone(); event.waitUntil(caches.open(CACHE).then(cache => cache.put(resourceURL.href, copy))); return response; }
  return cachedResponse(resourceURL.href).then(cached => cached || response);
 }).catch(() => cachedResponse(resourceURL.href)));
});
