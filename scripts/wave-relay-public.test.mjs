import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {LAB_ROUTES,canonicalLabHref} from './lab-document-projection.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const bytes=read('studio/wave-relay/index.html'),html=bytes.toString(),script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
test('the next Classic is the exact seamless producer revision',()=>{
 assert.equal(bytes.length,1188302);assert.equal(sha(bytes),'4cbe1e7ebb30e5f19ff731f66c5c505636f515bf7076168e89961ee39a1c7319');
 const binding=LAB_ROUTES.publicGames['lab/wave-relay/index.html'];assert.equal(binding.bytes,bytes.length);assert.equal(binding.sha256,sha(bytes));assert.equal(binding.source,'wave-relay/index.html');
 const images=[...html.matchAll(/<img\b[^>]+>/g)];assert.equal(images.length,2);assert.equal(sha(Buffer.from(images.find(x=>x[0].includes('data:image/webp'))[0].match(/data:image\/webp;base64,([^"\s]+)/)[1],'base64')),'cc708d747cc1d82c9ee50ccb4f3b0dbb96e6da5802f9c50e3b86439f4ec4cfee');
 assert.equal(sha(script),'b2af64e696aa7bceb8ec6cc97fe7cae55e7c7c8adf19e7c0f93872669c77042e');assert.doesNotThrow(()=>new vm.Script(script));
 const worlds=vm.runInNewContext(script.match(/const worlds=(\[[^;]+\]);/)[1]);assert.equal(worlds.length,16);assert.equal(new Set(worlds).size,16);
});
test('the cabinet uses only the current Classic best key and exact original mini-game assets',()=>{
 const cab=read('studio/games/cabinet.js').toString(),binding=LAB_ROUTES.publicGames['lab/games/index.html'];
 assert.equal(sha(Buffer.from(cab)),binding.assets['cabinet.js'].sha256);assert.equal(sha(read('studio/games/hq.webp')),'cc708d747cc1d82c9ee50ccb4f3b0dbb96e6da5802f9c50e3b86439f4ec4cfee');
 assert.match(cab,/read\('ola\.wave\.relay\.classic2\.best5'\)/);assert.doesNotMatch(cab,/localStorage\.(?:setItem|removeItem)\('ola\.wave\.relay\.v3'/);
 const cabinet=read('studio/games/index.html').toString();assert(cabinet.includes('cabinet.js?v='+binding.assets['cabinet.js'].sha256.slice(0,12)));assert.match(cabinet,/Scores stay in this browser/);
});
test('Flight is an exact separate experimental body and game runtimes do not access journal or remote services',()=>{
 const flight=read('studio/flight/index.html').toString(),binding=LAB_ROUTES.publicGames['lab/flight/index.html'];assert.equal(Buffer.byteLength(flight),1192382);assert.equal(sha(Buffer.from(flight)),'65f93e7559b0dd5760ed6b97bbc6478d012299a6c94cb88a91267a0fe415937b');assert.equal(binding.sha256,sha(Buffer.from(flight)));
 assert.match(flight,/Flight/);assert.match(flight,/Experimental/);assert.match(flight,/href="\.\.\/games\/"/);assert.match(flight,/ola\.wave\.relay\.circuit\.v5/);
 const flightScript=flight.match(/<script>([\s\S]*?)<\/script>/)[1];assert.doesNotThrow(()=>new vm.Script(flightScript));
 for(const source of [script,flightScript,read('studio/games/cabinet.js').toString()]){assert.doesNotMatch(source,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|indexedDB|serviceWorker)\b/);assert.doesNotMatch(source,/\/Users\/|\/Volumes\/|file:\/\/|owner-test|intake\.json|PUBLIC-MANIFEST/);}
});
test('native Games, tracker, Classic and experimental Flight links close the navigation loop on both hosts',()=>{
 const cabinet=read('studio/games/index.html').toString();assert.match(cabinet,/href="\.\.\/arcade\/">Round One tracker/);assert.match(cabinet,/href="\.\.\/wave-relay\/index\.html"/);assert.match(cabinet,/id="flight-bonus" href="\.\.\/flight\/"/);assert.match(html,/<a class="back-arcade" href="\.\.\/games\/"/);
 for(const root of ['https://ola-hq.com/','https://ola-hq.github.io/ola-hq/']){
  for(const app of ['lab/arcade/','studio/arcade/','lab/arcade/index.html','studio/arcade/index.html'])assert.equal(new URL('../../lab/games/',root+app).href,root+'lab/games/');
  assert.equal(new URL('../arcade/',root+'lab/games/').href,root+'lab/arcade/');assert.equal(new URL('../wave-relay/index.html',root+'lab/games/').href,root+'lab/wave-relay/index.html');assert.equal(new URL('../games/',root+'lab/flight/').href,root+'lab/games/');assert.equal(canonicalLabHref(root+'studio/flight/?x=1#main','index.html'),root+'lab/flight/?x=1#main');
 }
 const worker=read('studio/arcade/sw.js').toString(),assets=JSON.parse(worker.match(/const ASSETS = (\[[^\n]+\]);/)[1]);for(const scope of ['https://ola-hq.com/lab/arcade/','https://ola-hq.com/studio/arcade/'])for(const item of assets)assert(new URL(item,scope).href.startsWith(scope));assert(!Object.hasOwn(LAB_ROUTES.publicGames,'lab/arcade/index.html'));
});
