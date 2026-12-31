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
  "arcade-navigation.378d3b97d442.mjs",
  "378d3b97d4426a094d60e499ef9d6d2fcc5c2e1bf0d666b12b3ee5ae6100f94d"
 ],
 [
  "arcade-navigation.mjs",
  "378d3b97d4426a094d60e499ef9d6d2fcc5c2e1bf0d666b12b3ee5ae6100f94d"
 ],
 [
  "arcade-views.0a1c1c628d26.mjs",
  "0a1c1c628d26043203aa7b2e6a521df56005b91bc9c2c4a9621a3108017a84f9"
 ],
 [
  "arcade-views.102ef0a311aa.mjs",
  "102ef0a311aaab6ed298e810555c9f46364abaec26a740bc4a346a4b4c3bf67b"
 ],
 [
  "arcade-views.197f16d4b79b.mjs",
  "197f16d4b79bb86a78669d97b698975dac61c8c2e6d470bcb3dbcf063f7ea23e"
 ],
 [
  "arcade-views.8188cde8d4d7.mjs",
  "8188cde8d4d7b88c1bd7e8cccbf1a294bf669d7dda3cf1e5f619e33168c0f4cd"
 ],
 [
  "arcade-views.b4e3b6c086db.mjs",
  "b4e3b6c086db2c170f3387eaf92f3935cde99693aec614e9ed7f3f581301c2f9"
 ],
 [
  "arcade-views.c426cc20b655.mjs",
  "c426cc20b65543d0a69755417796cdc3a4362ef89f10e1404742443b842d1f70"
 ],
 [
  "arcade-views.d8bb8b6e4e9c.mjs",
  "d8bb8b6e4e9c33203c520c0f0ad8fa2e2c1de523f827be325b9f6182e4627d11"
 ],
 [
  "arcade-views.d95be7e33691.mjs",
  "d95be7e3369147db7dcb033d893f3134d6210faf6508b8a9047bd1ef7a90697d"
 ],
 [
  "arcade-views.ed92533ae15a.mjs",
  "ed92533ae15a0d8fee873604d7764569a023b8c3513c8d2036eee4a79e9b406e"
 ],
 [
  "arcade-views.f2fca1c7390e.mjs",
  "f2fca1c7390e96a96b09ab68cecc09c9d0ce7c3dd6701d3b1667810660c58e42"
 ],
 [
  "arcade-views.mjs",
  "ed92533ae15a0d8fee873604d7764569a023b8c3513c8d2036eee4a79e9b406e"
 ],
 [
  "arcade.01838a7e1968.mjs",
  "01838a7e19681a6e443042390bcce592a0152bf576a48289187ca33f7041c0a6"
 ],
 [
  "arcade.030614316cd2.css",
  "030614316cd233b50cdb07240aca321a53d6ffdbfde7c796b4b1d951c502e996"
 ],
 [
  "arcade.2c267e591368.css",
  "2c267e59136813541f613810f45049b4f92d53c62e42391c368dbdf77f41c3e9"
 ],
 [
  "arcade.36300bce9858.mjs",
  "36300bce9858679b614bc31e32fb92934a3c76d890b171d81cb782b91552ca47"
 ],
 [
  "arcade.413c730d692e.mjs",
  "413c730d692ecaf6b0cd18ded4f6fb81f7403335c77607d436e7a15d7a6b8f8f"
 ],
 [
  "arcade.42da6e2ace44.mjs",
  "42da6e2ace447cacfe6f931fa60f0f399130b6bd1110546a5aa7a40d2bc92f60"
 ],
 [
  "arcade.513e1321f2de.mjs",
  "513e1321f2de27d894e75108567292ef519caca6c87a891d6b5d4e026c44c9ad"
 ],
 [
  "arcade.5b50e33455ba.css",
  "5b50e33455ba180f2b399913afc91ca0645f20216005012659736ae6e57f8891"
 ],
 [
  "arcade.5d6baaf63416.css",
  "5d6baaf6341650fd1e3cc9bebc8948cbf49506290dff6e62dba8ce1ea16c49a1"
 ],
 [
  "arcade.5e9f3e8fb297.mjs",
  "5e9f3e8fb29771f64b12461444fc75828138ad619b89b005db665b140b839ab8"
 ],
 [
  "arcade.918d4f685275.mjs",
  "918d4f685275b9f9f20805eac20faa474177d4469ee085bdbb82d2c0d3ebfc86"
 ],
 [
  "arcade.ace41fa9212e.mjs",
  "ace41fa9212e7e75195a071bd53d6cc2d0cf7efdab60c1310304bc6eff332321"
 ],
 [
  "arcade.b1b6d373b804.mjs",
  "b1b6d373b804bf40eeac209333a7001832b956a721e1bb24157346b13c129438"
 ],
 [
  "arcade.c04f33c6c83a.css",
  "c04f33c6c83a1e8e8c4987e581f73168c87743a70b057a5ce4cc67b11a7fbec9"
 ],
 [
  "arcade.css",
  "f21e3febf4e7fd0329016564ae684faf43030a349f547fc03741e288349a3519"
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
  "arcade.d77c0327c1b4.mjs",
  "d77c0327c1b4e19aeab958055ff80d373f9a098557342d0536f7c621b9d8f837"
 ],
 [
  "arcade.e9576e5a83db.mjs",
  "e9576e5a83db8c367718c5733c2d93235c636793f7d0616faf52d1dc2e0f03d4"
 ],
 [
  "arcade.eda61fad82cc.css",
  "eda61fad82ccf0f02dee7d34d7c56fe6443eca685579e3d0234d6955d98c5f20"
 ],
 [
  "arcade.f21e3febf4e7.css",
  "f21e3febf4e7fd0329016564ae684faf43030a349f547fc03741e288349a3519"
 ],
 [
  "arcade.mjs",
  "42da6e2ace447cacfe6f931fa60f0f399130b6bd1110546a5aa7a40d2bc92f60"
 ],
 [
  "assets/arcade-starter.b35891ac41c0.jpg",
  "b35891ac41c0394a4c63b6abe8a815a7d2f6b87acd33a6617120abcfb1abe0c0"
 ],
 [
  "assets/brand/approved-20261215/hq-icon-180-0d141cf9c553.png",
  "0d141cf9c5533ca2b70e3d1cb4664bc6102a7b97df3b6083f7404874d4ae5993"
 ],
 [
  "assets/brand/approved-20261215/hq-icon-192-fb3ef949e5fc.png",
  "fb3ef949e5fc8133f2420f5c3228bd8f058cd9ade3b9a63f5a850a8b6e007db8"
 ],
 [
  "assets/brand/approved-20261215/hq-icon-32-07cd9f415c5c.png",
  "07cd9f415c5c67a49b4f4a4a578a0e650b1aa6c257fe28119c1274a6aeb5e7e3"
 ],
 [
  "assets/brand/approved-20261215/hq-icon-512-2a24195be17f.png",
  "2a24195be17f4c3ef25ab136c16502a731e108eb20527bda4fc7d06c6ab23adc"
 ],
 [
  "assets/hq-horizontal.9e9211ae87e4.webp",
  "9e9211ae87e401588e2afdccecb2a5ea817d268efef70a1efe7887bc768128eb"
 ],
 [
  "assets/hq-horizontal.cc708d747cc1.webp",
  "cc708d747cc1d82c9ee50ccb4f3b0dbb96e6da5802f9c50e3b86439f4ec4cfee"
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
  "assets/wave-relay-classic.d2a1f73c836e.jpg",
  "d2a1f73c836ee346c8943e3a4035aea375998d8f92c169aac613a77caf991496"
 ],
 [
  "assets/wave-relay-gameplay.15c5e997e350.png",
  "15c5e997e350361389577169eae4ba24a45ab52d7bd07e2fe3f83176603d7fc4"
 ],
 [
  "assets/wave-relay-gameplay.93232963f854.png",
  "93232963f8549635d40bc13d76b3f3d1ceb5e3c7595a0a2302809929de0ed8ea"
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
  "107a194e5da3f59f691b1f9659e8dea5ba4ea749734fdde0c0ccd940ac1da8eb"
 ],
 [
  "manifest.webmanifest",
  "dd5222023af9f178047e568fec5c2724d5e031e4e8d955c272e3928869f837a0"
 ],
 [
  "sw.js",
  "a8fe0aaa25f24ef1559b1ad7f2df4f724cbd5c5cdbc926174a634130b461a1f2"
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
test('fifty-nine reviewed upgrade-safe runtime files and native relative closure contain no public records or extra package files',()=>{
 const list=(url,prefix='')=>readdirSync(url,{withFileTypes:true}).flatMap(e=>e.isDirectory()?list(new URL(e.name+'/',url),prefix+e.name+'/'):[prefix+e.name]);const names=list(new URL('studio/arcade/',root)).sort();assert.deepEqual(names,frozen.map(x=>x[0]).sort());
 const routes=JSON.parse(readFileSync(new URL('./lab-routes.json',import.meta.url),'utf8'));assert.deepEqual(routes.publicFiles.filter(p=>p.startsWith('arcade/')).map(p=>p.slice(7)).sort(),names,'closed Lab export must contain the actual complete reviewed Arcade namespace');
 for(const [name,hash]of frozen)assert.equal(digest(bytes(name)),hash,name);
 const html=bytes('index.html').toString();for(const [,url]of html.matchAll(/(?:href|src)="([^"]+)"/g)){if(url.startsWith('#')||url==='./'||url==='../../lab/games/'||url==='../'||url==='https://ola-hq.com/'||url==='https://ola-hq.com/lab/arcade/'||url==='https://unsplash.com/photos/a-vending-machine-filled-with-lots-of-stuffed-animals-Jmrq81QJe18')continue;assert.ok(names.includes(url),url);}
 const code=bytes('arcade.mjs').toString();assert.match(code,/indexedDB\.open\('ola-arcade',\s*1\)/);assert.doesNotMatch(code,/\bfetch\s*\(|https?:\/\/|sendBeacon|XMLHttpRequest|analytics/i);
 assert.doesNotMatch(html,/analytics|assets\/shared|<(?:script|iframe)[^>]+https?:/i);
 const external=[...html.matchAll(/(?:href|src)="(https?:[^"]+)"/g)].map(x=>x[1]);assert.deepEqual(external,['https://ola-hq.com/lab/arcade/','https://ola-hq.com/','https://unsplash.com/photos/a-vending-machine-filled-with-lots-of-stuffed-animals-Jmrq81QJe18']);
 assert.doesNotMatch(html.replace('<link rel="canonical" href="https://ola-hq.com/lab/arcade/">',''),/<(?:img|source|link|script|iframe)\b[^>]+\b(?:href|src)="https?:/i);
 assert.match(html,/<a class="photo-credit"[^>]+target="_blank" rel="noopener noreferrer">Starter photo: Joshua Ferrer \/ Unsplash/);
 assert.match(source,/protectedPaths\.push\(\.\.\.labProjection\.publicPaths\.filter\(path=>path\.startsWith\('lab\/arcade\/'\)\)\.map\(path=>'studio\/'\+path\.slice\(4\)\)\)/); for(const name of frozen.map(x=>x[0]))assert(routes.publicFiles.includes("arcade/"+name),name);assert.match(source,/protectedPaths\.push\(\.\.\.\[.*\.map\(path=>'studio\/arcade\/'\+path\)\)/);
});
test('manifest paths resolve under canonical and project subpaths without claiming project-host offline support',()=>{
 const manifest=JSON.parse(bytes('manifest.webmanifest'));assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
 for(const base of ['https://ola-hq.com/studio/arcade/','https://ola-hq.github.io/ola-hq/studio/arcade/']){assert.equal(new URL(manifest.scope,base).href,base);for(const icon of manifest.icons){assert.ok(frozen.some(x=>x[0]===icon.src));assert.ok(new URL(icon.src,base).href.startsWith(base));}}
 const controller=bytes('arcade.mjs').toString();assert(controller.includes("'/lab/arcade/'")&&controller.includes("'/studio/arcade/'"));assert.match(controller,/register\('\.\/sw\.js',\s*\{\s*scope:\s*'\.\/'/);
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
 const e=environment();await e.lifecycle('install');await e.lifecycle('activate');const bucket=[...e.buckets.values()][0];assert.equal(bucket.size,59);for(const[url,response]of bucket)assert.equal(digest(Buffer.from(await response.clone().arrayBuffer())),digest(bodies.get(url)));assert(e.calls.every(c=>c.cache==='reload'));
 const pinned=scope+'arcade-core.97579da5062b.mjs',before=e.calls.length;assert.equal((await e.request(pinned)).response.status,200);assert.equal(e.calls.length,before,'immutable reads use current verified cache');await e.request(scope+'index.html');assert.equal(e.calls.length,before+1,'mutable entry still checks the network');
 e.setOffline(true);const result=await e.request(scope+'index.html#main');assert.deepEqual(Buffer.from(await result.response.arrayBuffer()),bytes('index.html'));e.setOffline(false);
 for(const url of [scope+'?x=1',scope+'index.html?x=1',scope+'photos/user.png',scope+'backup.json',scope+'api/',new URL('../',scope).href,'https://foreign.invalid/studio/arcade/','https://ola-hq.com/lab/wave-relay/','https://ola-hq.com/lab/wave-relay/index.html','https://ola-hq.com/studio/wave-relay/'])assert.equal((await e.request(url)).handled,false,url);
 assert.equal((await e.request(scope+'index.html','POST')).handled,false);
 for(const wrongScope of ['https://ola-hq.com/studio/other/','https://ola-hq.github.io/ola-hq/studio/arcade/']){const wrong=environment(wrongScope);await wrong.lifecycle('install');assert(wrong.unregistered);assert.equal((await wrong.request(scope)).handled,false);}
 const broken=environment();broken.setBad(true);await assert.rejects(broken.lifecycle('install'),/hash mismatch/);
});

// The normal Arcade verification job also checks its public peer entrances and return contract.
import './arcade-world.test.mjs';

import './arcade-release-contract.test.mjs';
