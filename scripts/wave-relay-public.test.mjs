import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {LAB_ROUTES,canonicalLabHref} from './lab-document-projection.mjs';
const bytes=readFileSync(new URL('../studio/wave-relay/index.html',import.meta.url)),html=bytes.toString(),sha=b=>createHash('sha256').update(b).digest('hex');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
test('public game is the exact reviewed one-file child with the exact complete HQ image',()=>{
 assert.equal(bytes.length,78937);assert.equal(sha(bytes),'26b25f084cd7bee767259838e8b256b2e63dc716c9014c7fd30d4e7bfaa25c02');
 const binding=LAB_ROUTES.publicGames['lab/wave-relay/index.html'];assert.equal(binding.source,'wave-relay/index.html');assert.equal(binding.bytes,bytes.length);assert.equal(binding.sha256,sha(bytes));
 const match=html.match(/<img src="data:image\/webp;base64,([A-Za-z0-9+/=]+)" width="600" height="170" alt="OLA HQ">/);assert(match);assert.equal(sha(Buffer.from(match[1],'base64')),'9e9211ae87e401588e2afdccecb2a5ea817d268efef70a1efe7887bc768128eb');
 assert.equal([...html.matchAll(/<script\b/g)].length,1);assert.equal([...html.matchAll(/<style\b/g)].length,1);assert.doesNotMatch(html,/<(?:script|link|iframe|form)\b[^>]*(?:src|href|action)=/i);assert.doesNotThrow(()=>new vm.Script(script));
});
test('producer WR4 source binds mandatory ordered worlds and level checkpoint starts',()=>{
 assert.equal(sha(script),'213ef236e9004d00331e5e41e8e7aed6a1cc76e839a7627ba014a728f0f4733e');
 assert.doesNotMatch(script,/\b(?:selected|choose)\b/);assert.doesNotMatch(html,/id="(?:picker|prev|next)"/);
 assert.match(script,/index=stage;lane=position=tick=0/);
 assert.match(script,/if\(state==='menu'\)\{stage=0;enter\(1\)\}/);
 assert.match(script,/else if\(state==='lost'\)\{stage=checkpoint;enter\(2\)\}/);
 assert.match(script,/r\.version!=='WR4' \|\| r\.start!==0/);
 assert.match(script,/LEVEL '\+\(1\+\(shown>>2\)\)\+'\/4   WORLD '\+\(1\+shown%4\)\+'\/4/);
 const worlds=vm.runInNewContext(script.match(/const worlds=(\[[^;]+\]);/)[1]);
 assert.equal(worlds.length,16);assert.equal(new Set(worlds).size,16);
 assert.equal(worlds[4],'LA OLA FC');assert.equal(worlds[7],'GDB University');assert.equal(worlds[3],'WAVE26');
});
test('public game has local-score/digital-download semantics and no journal, service or private payload',()=>{
 assert.doesNotMatch(script,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|indexedDB|serviceWorker)\b/);assert.deepEqual([...script.matchAll(/localStorage\.(?:getItem|setItem)\('([^']+)'/g)].map(m=>m[1]),['ola.wave.relay.v3','ola.wave.relay.v3']);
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
