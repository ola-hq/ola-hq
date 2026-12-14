import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,writeFileSync,mkdirSync,rmSync,readdirSync,existsSync,mkdtempSync} from 'node:fs';
import {join,dirname,relative} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash,webcrypto} from 'node:crypto';
import {withWorldCursor,withHQReturn} from './shared-world-style.mjs';
import {finishFrontendTarget} from './frontend-domain-projection.mjs';
const source=readFileSync(new URL('./build-public-site.mjs',import.meta.url),'utf8');
const root=new URL('../',import.meta.url);
const entry='studio/arcade/index.html';
const frozen=[
 [
  "arcade-core.4d9f806d0304.mjs",
  "4d9f806d03046fe242d1ba1bf0b66ee149ff16a0c712233a7f90eda9aa0d9457"
 ],
 [
  "arcade-core.97579da5062b.mjs",
  "97579da5062b4917eefa2079f36022a741c48ff95a1f439e9848adf457141738"
 ],
 [
  "arcade-core.e6b254a63eaf.mjs",
  "e6b254a63eaf125bcb159e64c4beda7a241813b39443779e8c57c200038c1e39"
 ],
 [
  "arcade-core.mjs",
  "4d9f806d03046fe242d1ba1bf0b66ee149ff16a0c712233a7f90eda9aa0d9457"
 ],
 [
  "arcade-views.5be05ae7dfc8.mjs",
  "5be05ae7dfc8640f3bbeb1215fe5114ad1a3497dee589a190d7cd17666b3011a"
 ],
 [
  "arcade-views.d8bb8b6e4e9c.mjs",
  "d8bb8b6e4e9c33203c520c0f0ad8fa2e2c1de523f827be325b9f6182e4627d11"
 ],
 [
  "arcade-views.mjs",
  "5be05ae7dfc8640f3bbeb1215fe5114ad1a3497dee589a190d7cd17666b3011a"
 ],
 [
  "arcade.01838a7e1968.mjs",
  "01838a7e19681a6e443042390bcce592a0152bf576a48289187ca33f7041c0a6"
 ],
 [
  "arcade.6b43c4daa176.css",
  "6b43c4daa176801571998700d933c44bf674a4ce6308eaf2364697e88a82c46f"
 ],
 [
  "arcade.91a53b0d4d41.mjs",
  "91a53b0d4d41fcf5b78e6df083e71fd27480ceba6d6133f458d93d4848cb11ed"
 ],
 [
  "arcade.c04f33c6c83a.css",
  "c04f33c6c83a1e8e8c4987e581f73168c87743a70b057a5ce4cc67b11a7fbec9"
 ],
 [
  "arcade.css",
  "6b43c4daa176801571998700d933c44bf674a4ce6308eaf2364697e88a82c46f"
 ],
 [
  "arcade.d1cf4335f7cd.css",
  "d1cf4335f7cd1613616c33e020591025c00d8778bc76c2e22c5226b7679bccbd"
 ],
 [
  "arcade.d3d90300dbf5.mjs",
  "d3d90300dbf52d9be6fcbc07c5007f3a549d95cd85788ef31e44eed15b1d745b"
 ],
 [
  "arcade.mjs",
  "91a53b0d4d41fcf5b78e6df083e71fd27480ceba6d6133f458d93d4848cb11ed"
 ],
 [
  "assets/arcade-night.e21282f2fa24.jpg",
  "e21282f2fa2484ba5999c0fdcaa2309c1fa2311fef43a864bb59e5cde0b64fff"
 ],
 [
  "assets/hq-horizontal.9e9211ae87e4.webp",
  "9e9211ae87e401588e2afdccecb2a5ea817d268efef70a1efe7887bc768128eb"
 ],
 [
  "assets/ola-favicon.png",
  "1f9757f4f69c1763b742468528bd648a1ea93a52bd6810ee642f25f993ef630e"
 ],
 [
  "assets/ola-globe.webp",
  "110b14d7a2f8dfaf16e7fd64028bbf03494a3e2a9b7e303bce45ac43c2d91f7f"
 ],
 [
  "assets/ola-hq-lockup.png",
  "3236ba05c413261c2e8701870bdbf8cb8a956ee9c3e96880debca5373891e6af"
 ],
 [
  "assets/ola-touch-icon.png",
  "d17ac96451ddc2a1a35ef31d5d5d6e94075cd80688f1cd0326df3cc6a9cc7fcc"
 ],
 [
  "icon-192.png",
  "9a03376c553ac3dfa119f676d00a88e6ecdf4ede7c173d502788d40e4331f144"
 ],
 [
  "icon-512.png",
  "72ab6b30e61d47301e22dacc3a3574266b4140438c6321dbaeca19092a8cd402"
 ],
 [
  "icon.svg",
  "826d325c9314129f87fa8d20fa9fa31e10d9a606e62d9e4e7489fb64c654e4dd"
 ],
 [
  "index.html",
  "02f4916c059a5e178ebccdc4a2f8ca723a119b6763238046ecd5ade8c6e3d31d"
 ],
 [
  "manifest.webmanifest",
  "d492ff35a4192054cf9268bbf5eba80594d7dc3c91279ca118204a9207ea592b"
 ],
 [
  "sw.js",
  "f7e54adc411dcfe767e90067d6f46a83e0c819acd986a2ea004dffdf0b5abc2e"
 ]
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
test('twenty-seven reviewed upgrade-safe runtime files and native relative closure contain no public records or extra package files',()=>{
 const list=(url,prefix='')=>readdirSync(url,{withFileTypes:true}).flatMap(e=>e.isDirectory()?list(new URL(e.name+'/',url),prefix+e.name+'/'):[prefix+e.name]);const names=list(new URL('studio/arcade/',root)).sort();assert.deepEqual(names,frozen.map(x=>x[0]).sort());
 for(const [name,hash]of frozen)assert.equal(digest(bytes(name)),hash,name);
 const html=bytes('index.html').toString();for(const [,url]of html.matchAll(/(?:href|src)="([^"]+)"/g)){if(url.startsWith('#')||url==='./'||url==='../'||url==='https://ola-hq.com/')continue;assert.ok(names.includes(url),url);}
 const code=bytes('arcade.mjs').toString();assert.match(code,/indexedDB\.open\('ola-arcade',\s*1\)/);assert.doesNotMatch(code,/\bfetch\s*\(|https?:\/\/|sendBeacon|XMLHttpRequest|analytics/i);
 assert.doesNotMatch(html,/analytics|assets\/shared|<(?:script|iframe)[^>]+https?:/i);
 const external=[...html.matchAll(/(?:href|src)="(https?:[^"]+)"/g)].map(x=>x[1]);assert.deepEqual(external,['https://ola-hq.com/']);
 for(const name of frozen.map(x=>x[0]))assert.ok(source.includes("'"+name+"'"));assert.match(source,/protectedPaths\.push\(\.\.\.\[.*\.map\(path=>'studio\/arcade\/'\+path\)\)/);
});
test('manifest paths resolve under canonical and project subpaths without claiming project-host offline support',()=>{
 const manifest=JSON.parse(bytes('manifest.webmanifest'));assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
 for(const base of ['https://ola-hq.com/studio/arcade/','https://ola-hq.github.io/ola-hq/studio/arcade/']){assert.equal(new URL(manifest.scope,base).href,base);for(const icon of manifest.icons){assert.ok(frozen.some(x=>x[0]===icon.src));assert.ok(new URL(icon.src,base).href.startsWith(base));}}
 const controller=bytes('arcade.mjs').toString();assert.match(controller,/pathname\s*===\s*'\/studio\/arcade\/'/);assert.match(controller,/register\('\.\/sw\.js',\s*\{\s*scope:\s*'\.\/'/);
});
test('actual reviewed worker verifies immutable bytes and preserves exact scope, private-request and fresh-entry guards',async()=>{
 const source=bytes('sw.js').toString(),scope='https://ola-hq.com/studio/arcade/';
 const bodies=new Map(frozen.map(([p])=>[new URL(p,scope).href,bytes(p)]));bodies.set(scope,bytes('index.html'));
 function environment(registrationScope=scope){
  const handlers={},buckets=new Map(),calls=[];let offline=false,bad=false,unregistered=false;
  const caches={open:async key=>{if(!buckets.has(key))buckets.set(key,new Map());const b=buckets.get(key);return{match:async url=>b.get(url)?.clone(),put:async(url,response)=>b.set(url,response.clone())};},keys:async()=>[...buckets.keys()],delete:async key=>buckets.delete(key)};
  const ctx={URL,Request,Response,crypto:webcrypto,caches,self:{registration:{scope:registrationScope,unregister:async()=>{unregistered=true;}},skipWaiting:async()=>{},clients:{claim:async()=>{}},addEventListener:(n,f)=>handlers[n]=f},fetch:async(req,opts)=>{const url=typeof req==='string'?req:req.url;calls.push({url,cache:opts?.cache??req.cache});if(offline)throw Error('Offline fixture');return new Response(bad?'WRONG':bodies.get(url),{status:bodies.has(url)?200:404});}};
  vm.runInNewContext(source,ctx);
  const lifecycle=async name=>{const work=[];handlers[name]({waitUntil:p=>work.push(p)});await Promise.all(work);};
  const request=async(url,method='GET')=>{const work=[];let handled=false,response;handlers.fetch({request:new Request(url,{method}),respondWith:p=>{handled=true;response=p;},waitUntil:p=>work.push(p)});const r=handled?await response:undefined;await Promise.all(work);return{handled,response:r};};
  return{buckets,calls,lifecycle,request,setOffline:v=>offline=v,setBad:v=>bad=v,get unregistered(){return unregistered;}};
 }
 const e=environment();await e.lifecycle('install');await e.lifecycle('activate');const bucket=[...e.buckets.values()][0];assert.equal(bucket.size,27);for(const[url,response]of bucket)assert.equal(digest(Buffer.from(await response.clone().arrayBuffer())),digest(bodies.get(url)));assert(e.calls.every(c=>c.cache==='reload'));
 const pinned=scope+'arcade-core.97579da5062b.mjs',before=e.calls.length;assert.equal((await e.request(pinned)).response.status,200);assert.equal(e.calls.length,before,'immutable reads use current verified cache');await e.request(scope+'index.html');assert.equal(e.calls.length,before+1,'mutable entry still checks the network');
 e.setOffline(true);const result=await e.request(scope+'index.html#main');assert.deepEqual(Buffer.from(await result.response.arrayBuffer()),bytes('index.html'));e.setOffline(false);
 for(const url of [scope+'?x=1',scope+'index.html?x=1',scope+'photos/user.png',scope+'backup.json',scope+'api/',new URL('../',scope).href,'https://foreign.invalid/studio/arcade/'])assert.equal((await e.request(url)).handled,false,url);
 assert.equal((await e.request(scope+'index.html','POST')).handled,false);
 for(const wrongScope of ['https://ola-hq.com/studio/other/','https://ola-hq.github.io/ola-hq/studio/arcade/']){const wrong=environment(wrongScope);await wrong.lifecycle('install');assert(wrong.unregistered);assert.equal((await wrong.request(scope)).handled,false);}
 const broken=environment();broken.setBad(true);await assert.rejects(broken.lifecycle('install'),/hash mismatch/);
});
