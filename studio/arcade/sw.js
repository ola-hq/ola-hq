// Ola Arcade static shell only. Never cache exports, user records, or prize photos.
const scopeURL = new URL(self.registration.scope);
const scopeAllowed = scopeURL.pathname === '/studio/arcade/' || ['localhost', '127.0.0.1'].includes(scopeURL.hostname);
// Versioned resource URLs keep older HTTP caches from mixing code and styles.
// Fresh entry and mutable shell discover updates. Only pinned immutable assets use cache-first.
// Pins bind both the filename and actual bytes; user data is never fetched.
const CACHE = 'ola-arcade-shell-20261213-r9-02';
const ASSETS = ["./", "./arcade-core.97579da5062b.mjs", "./arcade-core.e29c7f3a15a2.mjs", "./arcade-core.e6b254a63eaf.mjs", "./arcade-core.mjs", "./arcade-views.8aacb7a265b4.mjs", "./arcade-views.d8bb8b6e4e9c.mjs", "./arcade-views.mjs", "./arcade.01838a7e1968.mjs", "./arcade.3027f9ac1f07.mjs", "./arcade.6b43c4daa176.css", "./arcade.c04f33c6c83a.css", "./arcade.css", "./arcade.d1cf4335f7cd.css", "./arcade.d3d90300dbf5.mjs", "./arcade.mjs", "./assets/arcade-night.e21282f2fa24.jpg", "./assets/hq-horizontal.9e9211ae87e4.webp", "./assets/ola-favicon.png", "./assets/ola-globe.webp", "./assets/ola-hq-lockup.png", "./assets/ola-touch-icon.png", "./icon-192.png", "./icon-512.png", "./icon.svg", "./index.html", "./manifest.webmanifest"];
const IMMUTABLE = new Map(Object.entries({"./arcade-core.97579da5062b.mjs": "97579da5062b4917eefa2079f36022a741c48ff95a1f439e9848adf457141738", "./arcade-core.e6b254a63eaf.mjs": "e6b254a63eaf125bcb159e64c4beda7a241813b39443779e8c57c200038c1e39", "./arcade-views.d8bb8b6e4e9c.mjs": "d8bb8b6e4e9c33203c520c0f0ad8fa2e2c1de523f827be325b9f6182e4627d11", "./arcade.01838a7e1968.mjs": "01838a7e19681a6e443042390bcce592a0152bf576a48289187ca33f7041c0a6", "./arcade.d3d90300dbf5.mjs": "d3d90300dbf52d9be6fcbc07c5007f3a549d95cd85788ef31e44eed15b1d745b", "./arcade.c04f33c6c83a.css": "c04f33c6c83a1e8e8c4987e581f73168c87743a70b057a5ce4cc67b11a7fbec9", "./arcade.d1cf4335f7cd.css": "d1cf4335f7cd1613616c33e020591025c00d8778bc76c2e22c5226b7679bccbd", "./assets/hq-horizontal.9e9211ae87e4.webp": "9e9211ae87e401588e2afdccecb2a5ea817d268efef70a1efe7887bc768128eb", "./arcade-core.e29c7f3a15a2.mjs": "e29c7f3a15a27ec61142f290a22a3e854b9bc3d6bf6d1021ba23e1e6afc4de4e", "./arcade-views.8aacb7a265b4.mjs": "8aacb7a265b419f9e762ca9f922665b0e47cf5634d08bf9082960e9ac8dc6d5d", "./arcade.6b43c4daa176.css": "6b43c4daa176801571998700d933c44bf674a4ce6308eaf2364697e88a82c46f", "./arcade.3027f9ac1f07.mjs": "3027f9ac1f072d60b0031be5875d867c071ac8353a7120f9218c485600b1fadf", "./assets/arcade-night.e21282f2fa24.jpg": "e21282f2fa2484ba5999c0fdcaa2309c1fa2311fef43a864bb59e5cde0b64fff"}).map(([path,sha]) => [new URL(path, self.registration.scope).href,sha]));
const urls = new Set(ASSETS.map(path => new URL(path, self.registration.scope).href));
// Older tabs can finish requests after activation; never read their stale cache.
const cachedResponse = url => caches.open(CACHE).then(cache => cache.match(url));
async function verifyResponse(url,response) {
 const expected=IMMUTABLE.get(url);if(!expected||!response.ok)return response;
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==expected)throw new Error('Static asset hash mismatch');return response;
}
async function fetchFresh(request,url,event) {
 const response=await verifyResponse(url,await fetch(request,{cache:'reload'}));
 if(response.ok){const put=caches.open(CACHE).then(cache=>cache.put(url,response.clone()));event.waitUntil(put);await put;return response;}
 return await cachedResponse(url)||response;
}
self.addEventListener('install',event=>{
 if(!scopeAllowed){event.waitUntil(self.registration.unregister());return;}
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.all([...urls].map(async url=>{
   const response=await verifyResponse(url,await fetch(new Request(url,{cache:'reload'})));
   if(!response.ok)throw new Error('Static shell unavailable');
   await cache.put(url,response);
  }));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate', event => { if (!scopeAllowed) return; event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ola-arcade-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', event => {
 if (!scopeAllowed) return;
 // Fragments are client-side anchors, not distinct static resources. Keep queries strict.
 const resourceURL = new URL(event.request.url);
 resourceURL.hash = '';
 if (event.request.method !== 'GET' || !urls.has(resourceURL.href)) return;
 event.respondWith((async()=>{
  if(IMMUTABLE.has(resourceURL.href)){const cached=await cachedResponse(resourceURL.href);if(cached)return cached;}
  try{return await fetchFresh(event.request,resourceURL.href,event);}
  catch(error){const cached=await cachedResponse(resourceURL.href);if(cached)return cached;throw error;}
 })());
});
