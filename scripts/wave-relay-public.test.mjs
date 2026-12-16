import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {LAB_ROUTES,canonicalLabHref} from './lab-document-projection.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const bytes=read('studio/wave-relay/index.html'),html=bytes.toString(),sha=b=>createHash('sha256').update(b).digest('hex');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
test('Classic is the exact original-game derivative with the complete approved HQ image',()=>{
 assert.equal(bytes.length,952967);assert.equal(sha(bytes),'5296172633b1f1b1d7114103be791dc14e2c42e6b0cf1bcf0e967a6b987f9a96');
 const binding=LAB_ROUTES.publicGames['lab/wave-relay/index.html'];assert.equal(binding.source,'wave-relay/index.html');assert.equal(binding.bytes,bytes.length);assert.equal(binding.sha256,sha(bytes));
 const images=[...html.matchAll(/<img\b[^>]+>/g)];assert.equal(images.length,1);const data=images[0][0].match(/data:image\/webp;base64,([^"\s]+)/);assert(data);assert.equal(sha(Buffer.from(data[1],'base64')),'cc708d747cc1d82c9ee50ccb4f3b0dbb96e6da5802f9c50e3b86439f4ec4cfee');assert.match(images[0][0],/width="2526" height="680"/);
 assert.equal([...html.matchAll(/<script\b/g)].length,1);assert.equal([...html.matchAll(/<style\b/g)].length,1);assert.doesNotMatch(html,/<(?:script|link|iframe|form)\b[^>]*(?:src|href|action)=/i);assert.doesNotThrow(()=>new vm.Script(script));
});
test('the reviewed Classic campaign exposes bottom powers, deliberate progression and local personal bests',()=>{
 assert.equal(sha(script),'1b68b125d3bae1a09cc08d5327fb8db3d548c74943f5946087c83ff60978c97c');
 for(const id of ['go','scores','hearts','fire','burstLabel','cells','refill','west','east','hold','resume'])assert(html.includes('id="'+id+'"'));
 const order=vm.runInNewContext(script.match(/const themeOrder=(\[[^;]+\]);/)[1]);assert.equal(order.length,16);assert.equal(new Set(order).size,16);assert.equal(order[0],14);
 assert.match(script,/WR-Classic-2/);assert.match(script,/const scoreKey='ola\.wave\.relay\.classic2\.best5'/);assert.match(script,/function pause\(/);
});
test('Classic and the five original games keep browser-only scores and have no journal or remote code access',()=>{
 for(const s of [script,read('studio/games/cabinet.js').toString()]){
  assert.doesNotMatch(s,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|indexedDB|serviceWorker)\b/);
  assert.doesNotMatch(s,/\/Users\/|\/Volumes\/|file:\/\/|owner-test|intake\.json|PUBLIC-MANIFEST/);
 }
 assert.match(script,/URL\.createObjectURL\(new Blob/);assert.match(script,/URL\.revokeObjectURL/);assert.doesNotMatch(html,/user-scalable\s*=\s*no/);
 assert.equal(sha(read('studio/games/cabinet.js')),'f2a92732bf25109f4785a4600e11271ed9940d8e0d92db076434100d88cae97d');assert.equal(sha(read('studio/games/hq.webp')),'cc708d747cc1d82c9ee50ccb4f3b0dbb96e6da5802f9c50e3b86439f4ec4cfee');
 const cabinet=read('studio/games/index.html').toString();assert.match(cabinet,/src="cabinet\.js\?v=f2a92732bf25"/);assert.match(cabinet,/Scores stay in this browser/);
});
test('the cabinet, original Classic and preserved journal resolve independently on both public hosts',()=>{
 assert.match(html,/<a class="back-arcade" href="\.\.\/games\/" aria-label="Back to OLA Arcade">/);
 const cabinet=read('studio/games/index.html').toString();assert.match(cabinet,/href="\.\.\/wave-relay\/index\.html"/);assert.match(cabinet,/href="\.\.\/\.\.\/index\.html" aria-label="OLA HQ home"/);
 for(const root of ['https://ola-hq.com/','https://ola-hq.github.io/ola-hq/']){
  for(const app of ['lab/arcade/','studio/arcade/','lab/arcade/index.html','studio/arcade/index.html'])assert.equal(new URL('../../lab/games/',root+app).href,root+'lab/games/');
  assert.equal(new URL('../games/',root+'lab/wave-relay/').href,root+'lab/games/');assert.equal(new URL('../wave-relay/index.html',root+'lab/games/').href,root+'lab/wave-relay/index.html');assert.equal(canonicalLabHref(root+'studio/games/?x=1#main','index.html'),root+'lab/games/?x=1#main');
 }
 const worker=read('studio/arcade/sw.js').toString(),assets=JSON.parse(worker.match(/const ASSETS = (\[[^\n]+\]);/)[1]);for(const scope of ['https://ola-hq.com/lab/arcade/','https://ola-hq.com/studio/arcade/'])for(const item of assets)assert(new URL(item,scope).href.startsWith(scope),'The journal cache stays inside its own scope');assert(!Object.hasOwn(LAB_ROUTES.publicGames,'lab/arcade/index.html'));
});
