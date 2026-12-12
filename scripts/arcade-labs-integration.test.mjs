import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,writeFileSync,mkdirSync,rmSync,readdirSync,existsSync,mkdtempSync} from 'node:fs';
import {join,dirname,relative} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {withWorldCursor,withHQReturn} from './shared-world-style.mjs';
import {finishFrontendTarget} from './frontend-domain-projection.mjs';
const source=readFileSync(new URL('./build-public-site.mjs',import.meta.url),'utf8');
const root=new URL('../',import.meta.url);
const entry='studio/arcade/index.html';
const frozen=[
 ['index.html','9dfb34cff2418a253d6ec4db48dc0ad0689c8adb952773e93a980af2ada4a52b'],
 ['arcade.css','cf6d4ba49e440fc1a77fe20774eb3681f8e4fa3d624b3612b12f99465e0ece52'],
 ['arcade.mjs','3e98469979b2768b7644ba1100cc0c9e2639788ace80aad4ecce7fbf3466f254'],
 ['arcade-core.mjs','e6b254a63eaf125bcb159e64c4beda7a241813b39443779e8c57c200038c1e39'],
 ['icon.svg','859dea53085d42480550835f87c4f16fb6e9a827782ae90df735df7bef3a8f12'],
 ['manifest.webmanifest','5c0de95318845188bee1715e877d737fa9faab8bea0a31270893c8c73e3881b7'],
 ['sw.js','e9c03d82d4c557811702349e27e8a98d9512b4eab66daff8f564d0514510dd4e'],
 ['icon-192.png','9a03376c553ac3dfa119f676d00a88e6ecdf4ede7c173d502788d40e4331f144'],
 ['icon-512.png','72ab6b30e61d47301e22dacc3a3574266b4140438c6321dbaeca19092a8cd402']
];
const bytes=name=>readFileSync(new URL('studio/arcade/'+name,root));
const digest=b=>createHash('sha256').update(b).digest('hex');
// Execute the actual compiler functions, not a duplicate route classifier/injector.
const analytics=source.slice(source.indexOf('function addAnalytics('),source.indexOf('\naddAnalytics(output);'));
function compilerFunctions(){const ctx={join,dirname,relative,readFileSync,writeFileSync,rmSync,readdirSync,existsSync,source:'a'.repeat(40),URL};vm.createContext(ctx);vm.runInContext(analytics,ctx);return ctx;}
function fixture(){const dir=mkdtempSync(join(tmpdir(),'ola-arcade-compiler-'));return {dir,put(path,data){mkdirSync(dirname(join(dir,path)),{recursive:true});writeFileSync(join(dir,path),data);},close(){rmSync(dir,{recursive:true,force:true});}};}
for(const target of ['custom-root','github-project'])test(`actual compiler exception preserves exact entry and normal neighbor transforms: ${target}`,()=>{
 const f=fixture(),ctx=compilerFunctions();try{
  const html='<!doctype html><html lang="en"><head><link rel="canonical" href="https://ola-hq.github.io/ola-hq/studio/"></head><body>Fixture</body></html>\n';
  const paths=[entry,'studio/index.html','studio/001/index.html','studio/arcade-extra/index.html','studio/arcade/nested/index.html','studio/arcade/index.html.html','studio/other/index.html'];
  // This Mac filesystem folds case; test case-only aliases directly, not as colliding fixture files.
  assert.match(withWorldCursor(html,'studio/Arcade/index.html','a'.repeat(40)),/data-ola-world-cursor/);
  for(const p of paths)f.put(p,p===entry?bytes('index.html'):html);
  ctx.output=f.dir;
  for(const p of paths){const before=readFileSync(join(f.dir,p),'utf8');writeFileSync(join(f.dir,p),withHQReturn(withWorldCursor(before,p,'a'.repeat(40)),p,'a'.repeat(40)));}
  ctx.addAnalytics(f.dir);finishFrontendTarget(f.dir,target);
  assert.deepEqual(readFileSync(join(f.dir,entry)),bytes('index.html'));
  for(const p of paths.filter(p=>p!==entry)){const actual=readFileSync(join(f.dir,p),'utf8');assert.match(actual,/data-ola-world-cursor/);assert.match(actual,/data-ola-hq-return-runtime/);assert.match(actual,/analytics\.js\?v=aaaaaaaaaaaa/);assert.match(actual,target==='custom-root'?/https:\/\/ola-hq\.com\/studio\//:/https:\/\/ola-hq\.github\.io\/ola-hq\/studio\//);}
 }finally{f.close();}
});
test('absent exact entry does not create one or exempt a lookalike',()=>{const f=fixture(),ctx=compilerFunctions();try{f.put('studio/arcade-extra/index.html','<html><head></head><body>Neighbor</body></html>');ctx.output=f.dir;ctx.addAnalytics(f.dir);assert.equal(existsSync(join(f.dir,entry)),false);assert.match(readFileSync(join(f.dir,'studio/arcade-extra/index.html'),'utf8'),/analytics\.js/);}finally{f.close();}});
test('nine frozen runtime files and native relative closure contain no public records or extra package files',()=>{
 const names=readdirSync(new URL('studio/arcade/',root)).sort();assert.deepEqual(names,frozen.map(x=>x[0]).sort());
 for(const [name,hash]of frozen)assert.equal(digest(bytes(name)),hash,name);
 const html=bytes('index.html').toString();for(const [,url]of html.matchAll(/(?:href|src)="([^"]+)"/g)){if(url.startsWith('#')||url==='./')continue;assert.ok(names.includes(url),url);}
 const code=bytes('arcade.mjs').toString();assert.match(code,/indexedDB\.open\('ola-arcade', 1\)/);assert.doesNotMatch(code,/\bfetch\s*\(|https?:\/\/|sendBeacon|XMLHttpRequest|analytics/i);
 assert.doesNotMatch(html,/analytics|assets\/shared|https?:\/\//i);
 for(const name of frozen.map(x=>x[0]))assert.ok(source.includes("'"+name+"'"));assert.match(source,/protectedPaths\.push\(\.\.\.\[.*\.map\(path=>'studio\/arcade\/'\+path\)\)/);
});
test('manifest paths resolve under canonical and project subpaths without claiming project-host offline support',()=>{
 const manifest=JSON.parse(bytes('manifest.webmanifest'));assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
 for(const base of ['https://ola-hq.com/studio/arcade/','https://ola-hq.github.io/ola-hq/studio/arcade/']){assert.equal(new URL(manifest.scope,base).href,base);for(const icon of manifest.icons){assert.ok(frozen.some(x=>x[0]===icon.src));assert.ok(new URL(icon.src,base).href.startsWith(base));}}
 const controller=bytes('arcade.mjs').toString();assert.match(controller,/pathname === '\/studio\/arcade\/'/);assert.match(controller,/register\('\.\/sw\.js', \{ scope: '\.\/'/);
});
test('actual worker serves only enumerated own GET requests; refuses APIs, query URLs, photos, parent paths and wrong production scope',async()=>{
 const worker=bytes('sw.js').toString();
 for(const scope of ['https://ola-hq.com/studio/arcade/','https://ola-hq.com/studio/other/','https://ola-hq.github.io/ola-hq/studio/arcade/']){
  const listeners={},network=[],puts=[];let unregistered=false;const cache={addAll:async x=>puts.push(...x),put:async()=>{}};
  const ctx={URL,Set,Promise,self:{registration:{scope,unregister:async()=>{unregistered=true;}},addEventListener:(n,fn)=>listeners[n]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}},caches:{open:async()=>cache,keys:async()=>[],match:async()=>undefined,delete:async()=>true},fetch:async req=>{network.push(req.url);return {ok:true,clone(){return this;}}}};
  vm.createContext(ctx);vm.runInContext(worker,ctx);let waits=[];listeners.install({waitUntil:x=>waits.push(x)});await Promise.all(waits);
  const allowed=scope==='https://ola-hq.com/studio/arcade/';assert.equal(unregistered,!allowed);assert.equal(puts.length,allowed?9:0);if(allowed)assert.ok(puts.every(x=>x.startsWith(scope)));
  for(const [method,url,should]of [['GET',scope+'arcade.css',allowed],['GET',scope+'index.html',allowed],['GET',scope+'arcade.css?private=x',false],['POST',scope+'index.html',false],['GET',new URL('../../analytics/',scope).href,false],['GET',scope+'photos/user.png',false],['GET','https://api.example.test/records',false]]){let handled=false;const pending=[];listeners.fetch({request:{method,url},respondWith:p=>{handled=true;pending.push(p);},waitUntil:p=>pending.push(p)});await Promise.all(pending);assert.equal(handled,should,method+' '+url);}
 }
});
