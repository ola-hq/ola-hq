// Ola Arcade static shell only. Never cache exports, user records, or prize photos.
const scopeURL = new URL(self.registration.scope);
const scopeAllowed = scopeURL.pathname === '/studio/arcade/' || ['localhost', '127.0.0.1'].includes(scopeURL.hostname);
const CACHE = 'ola-arcade-shell-20261212-r6-hq';
const ASSETS = ['./', './index.html', './arcade.css', './arcade.mjs', './arcade-core.mjs', './icon.svg', './icon-192.png', './icon-512.png', './manifest.webmanifest', './assets/ola-globe.webp', './assets/ola-touch-icon.png', './assets/ola-favicon.png', './assets/ola-hq-lockup.png'];
const urls = new Set(ASSETS.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', event => { if (!scopeAllowed) { event.waitUntil(self.registration.unregister()); return; } event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...urls])).then(() => self.skipWaiting())); });
self.addEventListener('activate', event => { if (!scopeAllowed) return; event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ola-arcade-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', event => {
 if (!scopeAllowed) return;
 // Fragments are client-side anchors, not distinct static resources. Keep queries strict.
 const resourceURL = new URL(event.request.url);
 resourceURL.hash = '';
 if (event.request.method !== 'GET' || !urls.has(resourceURL.href)) return;
 event.respondWith(fetch(event.request).then(response => {
  if (response.ok) { const copy = response.clone(); event.waitUntil(caches.open(CACHE).then(cache => cache.put(resourceURL.href, copy))); return response; }
  return caches.match(resourceURL.href).then(cached => cached || response);
 }).catch(() => caches.match(resourceURL.href)));
});
