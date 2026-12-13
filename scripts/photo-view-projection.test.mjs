import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,relative,dirname} from 'node:path';
import {runInNewContext} from 'node:vm';
test('published viewer entrypoints get a fresh cache pin while unrelated, private-report and redirect scripts retain their contract',()=>{
 const build=readFileSync('scripts/build-public-site.mjs','utf8');
 const fn=build.slice(build.indexOf('function addAnalytics(folder)'),build.indexOf('addAnalytics(output);'));
 const files=new Map([
  ['.site/index.html','<head></head><script src="hq-globe.js?v=keep"></script>'],
  ['.site/portfolio.html','<head></head><script src="our-polaroid-project/portfolio.js?v=old"></script>'],
  ['.site/event.html','<head></head><script src="/ola-hq/shared/gallery/gallery.js?v=old"></script>'],
  ['.site/analytics/test.html','<head></head><script src="/shared/gallery/gallery.js?v=keep"></script>'],
  ['.site/redirect.html','<head><meta http-equiv="refresh" content="0;url=/"></head>']
 ]),before=new Map(files);
 runInNewContext(fn+'addAnalytics(output);',{URL,source:'abcdef0123456789',output:'.site',join,relative,dirname,readdirSync:()=>[...files.keys()].map(p=>({name:p.slice(6),isDirectory:()=>false})),readFileSync:p=>files.get(p),writeFileSync:(p,s)=>files.set(p,s)});
 assert.match(files.get('.site/portfolio.html'),/portfolio\.js\?v=abcdef012345/);assert.match(files.get('.site/event.html'),/gallery\.js\?v=abcdef012345/);assert.match(files.get('.site/index.html'),/hq-globe\.js\?v=keep/);assert.equal(files.get('.site/analytics/test.html'),before.get('.site/analytics/test.html'));assert.equal(files.get('.site/redirect.html'),before.get('.site/redirect.html'));
});
