// Ola Arcade static shell only. Never cache exports, user records, or prize photos.
const scopeURL = new URL(self.registration.scope);
const scopeAllowed = ['/lab/arcade/','/studio/arcade/'].includes(scopeURL.pathname) || ['localhost', '127.0.0.1'].includes(scopeURL.hostname);
// Versioned resource URLs keep older HTTP caches from mixing code and styles.
// Fresh entry and mutable shell discover updates. Only pinned immutable assets use cache-first.
// Pins bind both the filename and actual bytes; user data is never fetched.
const CACHE_PREFIX = scopeURL.pathname === '/lab/arcade/' ? 'ola-arcade-lab-shell-' : 'ola-arcade-shell-';
const CACHE = CACHE_PREFIX + '20261216-r9-18';
const ASSETS = ["./arcade-core.4d9f806d0304.mjs","./arcade-core.97579da5062b.mjs","./arcade-core.e6b254a63eaf.mjs","./arcade-core.mjs","./arcade-navigation.378d3b97d442.mjs","./arcade-navigation.mjs","./arcade-views.0a1c1c628d26.mjs","./arcade-views.102ef0a311aa.mjs","./arcade-views.197f16d4b79b.mjs","./arcade-views.8188cde8d4d7.mjs","./arcade-views.b4e3b6c086db.mjs","./arcade-views.c426cc20b655.mjs","./arcade-views.d8bb8b6e4e9c.mjs","./arcade-views.d95be7e33691.mjs","./arcade-views.ed92533ae15a.mjs","./arcade-views.f2fca1c7390e.mjs","./arcade-views.mjs","./arcade.01838a7e1968.mjs","./arcade.030614316cd2.css","./arcade.2c267e591368.css","./arcade.36300bce9858.mjs","./arcade.413c730d692e.mjs","./arcade.42da6e2ace44.mjs","./arcade.513e1321f2de.mjs","./arcade.5b50e33455ba.css","./arcade.5d6baaf63416.css","./arcade.5e9f3e8fb297.mjs","./arcade.918d4f685275.mjs","./arcade.ace41fa9212e.mjs","./arcade.b1b6d373b804.mjs","./arcade.c04f33c6c83a.css","./arcade.css","./arcade.d1cf4335f7cd.css","./arcade.d3d90300dbf5.mjs","./arcade.d77c0327c1b4.mjs","./arcade.e9576e5a83db.mjs","./arcade.eda61fad82cc.css","./arcade.f21e3febf4e7.css","./arcade.mjs","./assets/arcade-starter.b35891ac41c0.jpg","./assets/brand/approved-20261215/hq-icon-180-0d141cf9c553.png","./assets/brand/approved-20261215/hq-icon-192-fb3ef949e5fc.png","./assets/brand/approved-20261215/hq-icon-32-07cd9f415c5c.png","./assets/brand/approved-20261215/hq-icon-512-2a24195be17f.png","./assets/hq-horizontal.9e9211ae87e4.webp","./assets/hq-horizontal.cc708d747cc1.webp","./assets/ola-favicon.png","./assets/ola-globe.webp","./assets/ola-hq-lockup.png","./assets/ola-touch-icon.png","./assets/wave-relay-classic.d2a1f73c836e.jpg","./assets/wave-relay-gameplay.15c5e997e350.png","./assets/wave-relay-gameplay.93232963f854.png","./icon-192.png","./icon-512.png","./icon.svg","./index.html","./manifest.webmanifest","./sw.js"];
const IMMUTABLE = new Map(Object.entries({"./arcade-core.97579da5062b.mjs":"97579da5062b4917eefa2079f36022a741c48ff95a1f439e9848adf457141738","./arcade-core.e6b254a63eaf.mjs":"e6b254a63eaf125bcb159e64c4beda7a241813b39443779e8c57c200038c1e39","./arcade-views.d8bb8b6e4e9c.mjs":"d8bb8b6e4e9c33203c520c0f0ad8fa2e2c1de523f827be325b9f6182e4627d11","./arcade.01838a7e1968.mjs":"01838a7e19681a6e443042390bcce592a0152bf576a48289187ca33f7041c0a6","./arcade.d3d90300dbf5.mjs":"d3d90300dbf52d9be6fcbc07c5007f3a549d95cd85788ef31e44eed15b1d745b","./arcade.c04f33c6c83a.css":"c04f33c6c83a1e8e8c4987e581f73168c87743a70b057a5ce4cc67b11a7fbec9","./arcade.d1cf4335f7cd.css":"d1cf4335f7cd1613616c33e020591025c00d8778bc76c2e22c5226b7679bccbd","./assets/hq-horizontal.9e9211ae87e4.webp":"9e9211ae87e401588e2afdccecb2a5ea817d268efef70a1efe7887bc768128eb","./arcade-core.4d9f806d0304.mjs":"4d9f806d03046fe242d1ba1bf0b66ee149ff16a0c712233a7f90eda9aa0d9457","./arcade-views.f2fca1c7390e.mjs":"f2fca1c7390e96a96b09ab68cecc09c9d0ce7c3dd6701d3b1667810660c58e42","./arcade.2c267e591368.css":"2c267e59136813541f613810f45049b4f92d53c62e42391c368dbdf77f41c3e9","./arcade.413c730d692e.mjs":"413c730d692ecaf6b0cd18ded4f6fb81f7403335c77607d436e7a15d7a6b8f8f","./arcade-views.197f16d4b79b.mjs":"197f16d4b79bb86a78669d97b698975dac61c8c2e6d470bcb3dbcf063f7ea23e","./arcade.030614316cd2.css":"030614316cd233b50cdb07240aca321a53d6ffdbfde7c796b4b1d951c502e996","./arcade.b1b6d373b804.mjs":"b1b6d373b804bf40eeac209333a7001832b956a721e1bb24157346b13c129438","./assets/arcade-starter.b35891ac41c0.jpg":"b35891ac41c0394a4c63b6abe8a815a7d2f6b87acd33a6617120abcfb1abe0c0","./arcade.36300bce9858.mjs":"36300bce9858679b614bc31e32fb92934a3c76d890b171d81cb782b91552ca47","./arcade-views.102ef0a311aa.mjs":"102ef0a311aaab6ed298e810555c9f46364abaec26a740bc4a346a4b4c3bf67b","./arcade.ace41fa9212e.mjs":"ace41fa9212e7e75195a071bd53d6cc2d0cf7efdab60c1310304bc6eff332321","./assets/hq-horizontal.cc708d747cc1.webp":"cc708d747cc1d82c9ee50ccb4f3b0dbb96e6da5802f9c50e3b86439f4ec4cfee","./arcade-views.c426cc20b655.mjs":"c426cc20b65543d0a69755417796cdc3a4362ef89f10e1404742443b842d1f70","./arcade.918d4f685275.mjs":"918d4f685275b9f9f20805eac20faa474177d4469ee085bdbb82d2c0d3ebfc86","./assets/brand/approved-20261215/hq-icon-32-07cd9f415c5c.png":"07cd9f415c5c67a49b4f4a4a578a0e650b1aa6c257fe28119c1274a6aeb5e7e3","./assets/brand/approved-20261215/hq-icon-180-0d141cf9c553.png":"0d141cf9c5533ca2b70e3d1cb4664bc6102a7b97df3b6083f7404874d4ae5993","./assets/brand/approved-20261215/hq-icon-192-fb3ef949e5fc.png":"fb3ef949e5fc8133f2420f5c3228bd8f058cd9ade3b9a63f5a850a8b6e007db8","./assets/brand/approved-20261215/hq-icon-512-2a24195be17f.png":"2a24195be17f4c3ef25ab136c16502a731e108eb20527bda4fc7d06c6ab23adc","./arcade-views.0a1c1c628d26.mjs":"0a1c1c628d26043203aa7b2e6a521df56005b91bc9c2c4a9621a3108017a84f9","./arcade.5d6baaf63416.css":"5d6baaf6341650fd1e3cc9bebc8948cbf49506290dff6e62dba8ce1ea16c49a1","./arcade.d77c0327c1b4.mjs":"d77c0327c1b4e19aeab958055ff80d373f9a098557342d0536f7c621b9d8f837","./arcade-views.d95be7e33691.mjs":"d95be7e3369147db7dcb033d893f3134d6210faf6508b8a9047bd1ef7a90697d","./arcade.eda61fad82cc.css":"eda61fad82ccf0f02dee7d34d7c56fe6443eca685579e3d0234d6955d98c5f20","./arcade.5e9f3e8fb297.mjs":"5e9f3e8fb29771f64b12461444fc75828138ad619b89b005db665b140b839ab8","./assets/wave-relay-gameplay.15c5e997e350.png":"15c5e997e350361389577169eae4ba24a45ab52d7bd07e2fe3f83176603d7fc4","./arcade-views.8188cde8d4d7.mjs":"8188cde8d4d7b88c1bd7e8cccbf1a294bf669d7dda3cf1e5f619e33168c0f4cd","./arcade.5b50e33455ba.css":"5b50e33455ba180f2b399913afc91ca0645f20216005012659736ae6e57f8891","./arcade.e9576e5a83db.mjs":"e9576e5a83db8c367718c5733c2d93235c636793f7d0616faf52d1dc2e0f03d4","./assets/wave-relay-gameplay.93232963f854.png":"93232963f8549635d40bc13d76b3f3d1ceb5e3c7595a0a2302809929de0ed8ea","./assets/wave-relay-classic.d2a1f73c836e.jpg":"d2a1f73c836ee346c8943e3a4035aea375998d8f92c169aac613a77caf991496","./arcade-views.b4e3b6c086db.mjs":"b4e3b6c086db2c170f3387eaf92f3935cde99693aec614e9ed7f3f581301c2f9","./arcade.f21e3febf4e7.css":"f21e3febf4e7fd0329016564ae684faf43030a349f547fc03741e288349a3519","./arcade.513e1321f2de.mjs":"513e1321f2de27d894e75108567292ef519caca6c87a891d6b5d4e026c44c9ad","./arcade-navigation.378d3b97d442.mjs":"378d3b97d4426a094d60e499ef9d6d2fcc5c2e1bf0d666b12b3ee5ae6100f94d","./arcade-views.ed92533ae15a.mjs":"ed92533ae15a0d8fee873604d7764569a023b8c3513c8d2036eee4a79e9b406e","./arcade.42da6e2ace44.mjs":"42da6e2ace447cacfe6f931fa60f0f399130b6bd1110546a5aa7a40d2bc92f60"}).map(([path,sha]) => [new URL(path, self.registration.scope).href,sha]));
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
self.addEventListener('activate', event => { if (!scopeAllowed) return; event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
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
