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
 ['arcade-core.e6b254a63eaf.mjs','e6b254a63eaf125bcb159e64c4beda7a241813b39443779e8c57c200038c1e39'],
 ['arcade-core.mjs','e6b254a63eaf125bcb159e64c4beda7a241813b39443779e8c57c200038c1e39'],
 ['arcade.01838a7e1968.mjs','01838a7e19681a6e443042390bcce592a0152bf576a48289187ca33f7041c0a6'],
 ['arcade.c04f33c6c83a.css','c04f33c6c83a1e8e8c4987e581f73168c87743a70b057a5ce4cc67b11a7fbec9'],
 ['arcade.css','c04f33c6c83a1e8e8c4987e581f73168c87743a70b057a5ce4cc67b11a7fbec9'],
 ['arcade.mjs','01838a7e19681a6e443042390bcce592a0152bf576a48289187ca33f7041c0a6'],
 ['assets/ola-favicon.png','1f9757f4f69c1763b742468528bd648a1ea93a52bd6810ee642f25f993ef630e'],
 ['assets/ola-globe.webp','110b14d7a2f8dfaf16e7fd64028bbf03494a3e2a9b7e303bce45ac43c2d91f7f'],
 ['assets/ola-hq-lockup.png','3236ba05c413261c2e8701870bdbf8cb8a956ee9c3e96880debca5373891e6af'],
 ['assets/ola-touch-icon.png','d17ac96451ddc2a1a35ef31d5d5d6e94075cd80688f1cd0326df3cc6a9cc7fcc'],
 ['icon-192.png','9a03376c553ac3dfa119f676d00a88e6ecdf4ede7c173d502788d40e4331f144'],
 ['icon-512.png','72ab6b30e61d47301e22dacc3a3574266b4140438c6321dbaeca19092a8cd402'],
 ['icon.svg','826d325c9314129f87fa8d20fa9fa31e10d9a606e62d9e4e7489fb64c654e4dd'],
 ['index.html','4cd538325cb2bd0404a860e225cad9ec290bbc9546f83b24c599771f3926e232'],
 ['manifest.webmanifest','dbce79b0f6555688dd93377effcf3e66a8c3e2d422b89390fd8ab4e2f024fffa'],
 ['sw.js','5fbda85859da8e77438ddbbbc8c6a7f32977eff297a8d1377c9b1eaf4d94c9cf']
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
test('sixteen frozen upgrade-safe runtime files and native relative closure contain no public records or extra package files',()=>{
 const list=(url,prefix='')=>readdirSync(url,{withFileTypes:true}).flatMap(e=>e.isDirectory()?list(new URL(e.name+'/',url),prefix+e.name+'/'):[prefix+e.name]);const names=list(new URL('studio/arcade/',root)).sort();assert.deepEqual(names,frozen.map(x=>x[0]).sort());
 for(const [name,hash]of frozen)assert.equal(digest(bytes(name)),hash,name);
 const html=bytes('index.html').toString();for(const [,url]of html.matchAll(/(?:href|src)="([^"]+)"/g)){if(url.startsWith('#')||url==='./'||url==='../'||url==='https://ola-hq.com/')continue;assert.ok(names.includes(url),url);}
 const code=bytes('arcade.mjs').toString();assert.match(code,/indexedDB\.open\('ola-arcade', 1\)/);assert.doesNotMatch(code,/\bfetch\s*\(|https?:\/\/|sendBeacon|XMLHttpRequest|analytics/i);
 assert.doesNotMatch(html,/analytics|assets\/shared|<(?:script|iframe)[^>]+https?:/i);
 const external=[...html.matchAll(/(?:href|src)="(https?:[^"]+)"/g)].map(x=>x[1]);assert.deepEqual(external,['https://ola-hq.com/']);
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
  const listeners={},network=[],puts=[];let unregistered=false;const cache={addAll:async x=>puts.push(...x),put:async()=>{},match:async()=>undefined};
  const ctx={URL,Set,Promise,Request,self:{registration:{scope,unregister:async()=>{unregistered=true;}},addEventListener:(n,fn)=>listeners[n]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}},caches:{open:async()=>cache,keys:async()=>[],match:async()=>undefined,delete:async()=>true},fetch:async (req,options)=>{assert.equal(options.cache,'reload');network.push(req.url);return {ok:true,clone(){return this;}}}};
  vm.createContext(ctx);vm.runInContext(worker,ctx);let waits=[];listeners.install({waitUntil:x=>waits.push(x)});await Promise.all(waits);
  const allowed=scope==='https://ola-hq.com/studio/arcade/';assert.equal(unregistered,!allowed);assert.equal(puts.length,allowed?16:0);if(allowed)assert.ok(puts.every(x=>x instanceof Request&&x.url.startsWith(scope)&&x.cache==='reload'));
  for(const [method,url,should]of [['GET',scope+'arcade.css',allowed],['GET',scope+'index.html',allowed],['GET',scope+'index.html#main',allowed],['GET',scope+'assets/ola-globe.webp',allowed],['GET',scope+'assets/ola-touch-icon.png',allowed],['GET',scope+'assets/ola-favicon.png',allowed],['GET',scope+'assets/ola-hq-lockup.png',allowed],['GET',scope+'arcade.c04f33c6c83a.css',allowed],['GET',scope+'arcade.01838a7e1968.mjs',allowed],['GET',scope+'arcade-core.e6b254a63eaf.mjs',allowed],['GET',scope+'arcade.css?private=x',false],['POST',scope+'index.html',false],['GET',new URL('../../analytics/',scope).href,false],['GET',scope+'photos/user.png',false],['GET','https://api.example.test/records',false]]){let handled=false;const pending=[];listeners.fetch({request:{method,url},respondWith:p=>{handled=true;pending.push(p);},waitUntil:p=>pending.push(p)});await Promise.all(pending);assert.equal(handled,should,method+' '+url);}
 }
});
