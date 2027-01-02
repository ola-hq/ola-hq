import './collectibles-card-delivery.test.mjs';
import './collectibles-global-media.test.mjs';
import './media-delivery.test.mjs';
import './frontend-domain.test.mjs';
// Run the new route/native-control regressions in the existing hosted CI entry.
import './world-cursor-v10.test.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { finishPublicProjection } from './public-projection.mjs';
import { addSharedWorldStyle, withWorldCursor } from './shared-world-style.mjs';

test('public build retains the real cabin and visitor pages while retiring review entrypoints and source notes',()=>{
 const root=mkdtempSync(join(tmpdir(),'ola-public-audit-'));
 try{
  const kept=['index.html','tools.html','ai/index.html','ai/operator-installer.txt','labs/lore-preview/passage.html','labs/lore-preview/passage-scene.js','labs/lore-preview/lore-core.js','labs/lore-preview/lore-preview.css','labs/lore-preview/assets/cabin-passage.jpg'];
  const hidden=['docs/receipt.md','reviews/notes.md','README.md','labs/lore-preview/README.md','labs/lore-preview/lore-core.test.cjs','labs/lore-preview/build-preview.cjs','labs/lore-preview/lore-preview.js','labs/lore-preview/sky-review.js','ai/dashboard.html'];
  for(const path of [...kept,...hidden,'labs/lore-preview/index.html','labs/lore-preview/sky-review.html']){const f=join(root,path);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,'original:'+path)}
  finishPublicProjection(root);
  for(const path of kept)assert.equal(readFileSync(join(root,path),'utf8'),'original:'+path);
  for(const path of hidden)assert.equal(existsSync(join(root,path)),false,path);
  for(const path of ['labs/lore-preview/index.html','labs/lore-preview/sky-review.html'])assert.match(readFileSync(join(root,path),'utf8'),/url=\.\.\/\.\.\//);
 }finally{rmSync(root,{recursive:true,force:true})}
});

test('shared cursor resolves to one asset from root, app, review and deeply nested event pages',()=>{
 const html='<!doctype html><html><head><title>World</title></head><body><a href="./">Home</a></body></html>';
 for(const path of ['index.html','wave-26.html','app/index.html','la-ola-cinema-club/reviews/film.html','our-polaroid-project/events/lib-2026/index.html','la-ola-de-amor/scan/guide/magic-mirror/index.html']) {
  const output=withWorldCursor(html,path,'123456789012abcdef');
  const href=output.match(/data-ola-world-cursor href="([^"]+)"/)[1];
  assert.equal(new URL(href,'https://ola-hq.github.io/ola-hq/'+path).pathname,'/ola-hq/assets/shared/world-cursor.css');
  assert.equal(new URL(href,'https://ola-hq.github.io/ola-hq/'+path).search,'?v=123456789012');
  assert.ok(output.endsWith('<body><a href="./">Home</a></body></html>'));
  assert.equal(withWorldCursor(output,path,'123456789012abcdef'),output);
 }
});

test('cursor projection skips redirects/admin/fragments and does not change source or script content',()=>{
 const root=mkdtempSync(join(tmpdir(),'ola-world-cursor-'));
 const source='<html><head><script>const keep="original";</script></head><body>World</body></html>';
 const skipped={
  'redirect.html':'<html><head><meta http-equiv = "refresh" content="0;url=./"></head></html>',
  'fragment.html':'<div>Fragment</div>',
  'analytics/index.html':source,
  'private-tools/admin.html':source,
  'app/app.js':'const keep="original";'
 };
 try {
  for(const [path,html] of Object.entries({'index.html':source,'app/index.html':source,...skipped})) {
   const file=join(root,path);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,html);
  }
  assert.equal(addSharedWorldStyle(root,'abcdef0123456789'),2);
  assert.equal(addSharedWorldStyle(root,'abcdef0123456789'),0);
  for(const [path,html] of Object.entries(skipped))assert.equal(readFileSync(join(root,path),'utf8'),html,path);
  assert.ok(readFileSync(join(root,'index.html'),'utf8').includes('<script>const keep="original";</script>'));
 } finally { rmSync(root,{recursive:true,force:true}); }
});
