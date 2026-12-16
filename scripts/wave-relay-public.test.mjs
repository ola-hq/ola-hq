import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {LAB_ROUTES,canonicalLabHref} from './lab-document-projection.mjs';
const bytes=readFileSync(new URL('../studio/wave-relay/index.html',import.meta.url)),html=bytes.toString(),sha=b=>createHash('sha256').update(b).digest('hex');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
test('public game is the exact reviewed one-file child with the exact complete HQ image',()=>{
 assert.equal(bytes.length,1192183);assert.equal(sha(bytes),'40a5b3b64846732d55e49ae32b3167ebea6f1b1f89e6daf7c66430d6eeb17d50');
 const binding=LAB_ROUTES.publicGames['lab/wave-relay/index.html'];assert.equal(binding.source,'wave-relay/index.html');assert.equal(binding.bytes,bytes.length);assert.equal(binding.sha256,sha(bytes));
 const match=html.match(/<img src="data:image\/webp;base64,([A-Za-z0-9+/=]+)" width="2526" height="680" alt="OLA HQ">/);assert(match);assert.equal(sha(Buffer.from(match[1],'base64')),'cc708d747cc1d82c9ee50ccb4f3b0dbb96e6da5802f9c50e3b86439f4ec4cfee');
 assert.equal([...html.matchAll(/<script\b/g)].length,1);assert.equal([...html.matchAll(/<style\b/g)].length,1);assert.doesNotMatch(html,/<(?:script|link|iframe|form)\b[^>]*(?:src|href|action)=/i);assert.doesNotThrow(()=>new vm.Script(script));
});
test('WR5 binds four starts per level, checkpoint retries and complete replay receipts',()=>{
 assert.equal(sha(script),'e1790b138f36fb3f41ec680d166b3001e8ab70b4931be58c3d5719838b797e2c');
 assert.deepEqual([...html.matchAll(/id="pick(\d+)"/g)].map(m=>m[1]),['0','1','2','3']);
 assert.match(script,/if\(state==='menu'\)chooseLevel\(\)/);
 assert.match(script,/l>available\(\)\|\|state!=='choose'\|\|l!==level/);
 assert.match(script,/index=route\[stage%4\]/);
 assert.match(script,/else if\(state==='lost'\)enter\(true\)/);
 assert.match(script,/if\(retry\)points=scoreAtGate/);
 assert.match(script,/r\.version!=='WR5'/);
 assert.match(script,/r\.levels\.length!==4/);
 assert.match(script,/complete\?leg\.runs\.length!==4:leg\.runs\.length>=4/);
 assert.ok(script.includes("'LEVEL '+(level+1)+'/4   • WORLD '+(stage%4+1)+'/4'"));
 const routes=vm.runInNewContext(script.match(/const routes=(\[[^;]+\]);/)[1]);
 assert.deepEqual(Array.from(routes).slice(-4),['LCC','RCR','CLC','LCR']);
 const worlds=vm.runInNewContext(script.match(/const worlds=(\[[^;]+\]);/)[1]);
 assert.equal(worlds.length,16);assert.equal(new Set(worlds).size,16);
 assert.equal(worlds[4],'LA OLA FC');assert.equal(worlds[7],'GDB University');assert.equal(worlds[3],'WAVE26');
});
test('public game has local progress and user-initiated downloads and no journal, service or private payload',()=>{
 assert.doesNotMatch(script,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|indexedDB|serviceWorker)\b/);
 assert.match(script,/const KEY5='ola\.wave\.relay\.circuit\.v5'/);
 assert.equal([...script.matchAll(/\blocalStorage\b/g)].length,2);
 assert.deepEqual([...script.matchAll(/localStorage\.(getItem|setItem)\(KEY5\b/g)].map(m=>m[1]),['getItem','setItem']);
 assert.match(script,/URL\.createObjectURL\(new Blob/);assert.match(script,/URL\.revokeObjectURL/);assert.match(html,/Digital keepsake only · No prize claim or upload/);assert.doesNotMatch(html,/\/Users\/|file:\/\/|mailto:|owner-test|intake\.json|PUBLIC-MANIFEST/);
 assert.doesNotMatch(html,/user-scalable\s*=\s*no/);assert.match(html,/button,\.back-arcade\{min-width:44px;min-height:44px\}/);assert.match(html,/body\{touch-action:auto\}#c\{touch-action:none\}/);
});
test('game native return and Arcade launch destinations resolve at both public app routes and project bases',()=>{
 assert.match(html,/<a class="back-arcade" href="\.\.\/arcade\/" aria-label="Back to OLA Arcade">/);
 for(const root of ['https://ola-hq.com/','https://ola-hq.github.io/ola-hq/']){
  for(const app of ['lab/arcade/','studio/arcade/','lab/arcade/index.html','studio/arcade/index.html'])assert.equal(new URL('../../lab/wave-relay/',root+app).href,root+'lab/wave-relay/');
  assert.equal(new URL('../arcade/',root+'lab/wave-relay/').href,root+'lab/arcade/');assert.equal(canonicalLabHref(root+'studio/wave-relay/?x=1#main','index.html'),root+'lab/wave-relay/?x=1#main');
 }
 const worker=readFileSync(new URL('../studio/arcade/sw.js',import.meta.url),'utf8');assert.doesNotMatch(worker,/wave-relay/);const view=readFileSync(new URL('../studio/arcade/arcade-views.mjs',import.meta.url),'utf8');assert.equal([...view.matchAll(/href="\.\.\/\.\.\/lab\/wave-relay\/"/g)].length,1);assert.match(view,/Play Wave Relay/);
});
