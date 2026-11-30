import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { finishPublicProjection } from './public-projection.mjs';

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
