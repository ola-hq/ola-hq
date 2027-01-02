import './recovery-identity-metadata.test.mjs';
import './frontend-recovery.test.mjs';
import './frontend-recovery-ui.test.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';
import {initTrackEngagement,validTotals} from '../assets/wave26/engagement.js';
import {compileMediaProjection} from './media-delivery-projection.mjs';
import {createMediaDelivery,MEDIA_ORIGIN} from '../assets/shared/media-delivery-core.js';
import {siteTarget,targetURL,targetHTML,targetCSS,targetHQManifest,finishFrontendTarget} from './frontend-domain-projection.mjs';
const OLD='https://ola-hq.github.io',NEW='https://ola-hq.com';

test('target selection fails closed, default github projection is byte-exact no-op',()=>{
 assert.equal(siteTarget(),'github-project');assert.throws(()=>siteTarget('arbitrary'));
 const html=readFileSync('our-polaroid-project/events/aliyah-martin-wedding/index.html','utf8');assert.equal(targetHTML(html,'github-project'),html);assert.equal(targetCSS('url(/ola-hq/a.png)','github-project'),'url(/ola-hq/a.png)');
});
test('root projection changes URL-bearing attrs/meta/CSS and preserves prose, scripts, thirdparty/sibling credits',()=>{
 const html=`<html><head><link rel="canonical" href="https://ola-hq.github.io/ola-hq/gdb-university/"><meta property="og:image" content="/ola-hq/assets/a.webp"><style>.x{background:url('/ola-hq/assets/a.webp')}</style><script src="/ola-hq/ui-arrows.js?v=1">const identity='/ola-hq/source-credit';</script></head><body><p>Credit /ola-hq/source-credit</p><a href="https://ola-hq.github.io/arsenal-academy-worlds/">Sibling</a><a href="https://artist.invalid/original">Artist</a><img src=/ola-hq/assets/a.webp srcset="/ola-hq/a.webp 1x, /ola-hq/b.webp 2x"></body></html>`;
 const root=targetHTML(html,'custom-root');assert(root.includes('href="https://ola-hq.com/gdb-university/"'));assert(root.includes('content="/assets/a.webp"'));assert(root.includes("url('/assets/a.webp')"));assert(root.includes('src="/ui-arrows.js?v=1"'));assert(root.includes("const identity='/ola-hq/source-credit'"));assert(root.includes('<p>Credit /ola-hq/source-credit</p>'));assert(root.includes('https://ola-hq.github.io/arsenal-academy-worlds/'));assert(root.includes('https://artist.invalid/original'));assert(root.includes('src=/assets/a.webp'));assert(root.includes('srcset="/a.webp 1x, /b.webp 2x"'));assert.equal(targetHTML(root,'custom-root'),root);
 assert.throws(()=>targetURL('/ola-hq//foreign.invalid/path','custom-root'));
});
test('actual nested public pages keep source body/content/module imports; mapped same-site resources resolve to same local file',()=>{
 const pages=['index.html','app/index.html','collectibles/index.html','la-ola-cinema-club/index.html','our-polaroid-project/events/aliyah-martin-wedding/index.html','la-ola-de-amor/scan/guide/index.html','gdb-university/media.html'];let checks=0;
 for(const path of pages){const html=readFileSync(path,'utf8'),root=targetHTML(html,'custom-root');
  const oldRefs=[...html.matchAll(/(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi)].map(m=>m[1]);
  const newRefs=[...root.matchAll(/(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi)].map(m=>m[1]);assert.equal(newRefs.length,oldRefs.length);
  for(let i=0;i<oldRefs.length;i++){let before,after;try{before=new URL(oldRefs[i],OLD+'/ola-hq/'+path);after=new URL(newRefs[i],NEW+'/'+path);}catch{continue;}
   if(before.origin!==OLD||!before.pathname.startsWith('/ola-hq/'))continue;
   const logical=before.pathname.slice('/ola-hq/'.length);if(!existsSync(logical||'index.html'))continue;
   assert.equal(after.origin,NEW,path+':'+oldRefs[i]);assert.equal(after.pathname,'/'+logical);assert.equal(after.search,before.search);assert.equal(after.hash,before.hash);checks++;
  }
  const scripts=body=>[...body.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);assert.deepEqual(scripts(root),scripts(html),'inline logic/source IDs exact');
 }assert(checks>100,'representative actual nested resources checked');
});
test('target folder projection rewrites only declared text fields and HQ manifest; private wrappers/media untouched',()=>{
 const root=mkdtempSync(join(tmpdir(),'ola-domain-'));try{
  const samples={'index.html':'<html><head></head><body><img src="/ola-hq/a.webp"></body></html>','a.css':'a{background:url(/ola-hq/a.webp)}','private-tools/admin.html':'<a href="/ola-hq/">private</a>','a.webp':'unchanged fixture bytes'};
  for(const [path,body]of Object.entries(samples)){mkdirSync(dirname(join(root,path)),{recursive:true});writeFileSync(join(root,path),body);}
  mkdirSync(join(root,'app'));const original=JSON.parse(readFileSync('app/manifest.webmanifest','utf8'));writeFileSync(join(root,'app/manifest.webmanifest'),JSON.stringify(original));
  assert.deepEqual(finishFrontendTarget(root),{target:'github-project',html:0,css:0,manifests:0});
  const result=finishFrontendTarget(root,'custom-root');assert.deepEqual(result,{target:'custom-root',html:1,css:1,manifests:1});
  assert.equal(readFileSync(join(root,'a.webp'),'utf8'),samples['a.webp']);assert.equal(readFileSync(join(root,'private-tools/admin.html'),'utf8'),samples['private-tools/admin.html']);assert.deepEqual(JSON.parse(readFileSync(join(root,'app/manifest.webmanifest'),'utf8')),targetHQManifest(original,'custom-root'));
 }finally{rmSync(root,{recursive:true,force:true});}
});

function collector(origin,path,{disabled=false,preview=false}={}){
 const requests=[],storage=new Map(disabled?[['olaAnalyticsDisabled','true']]:[]),events={};
 class Element{constructor(){this.tagName='A';this.id='static-link';this.dataset={};}closest(selector){return selector==='a,button,[role="button"],summary'?this:null;}getAttribute(){return origin+(origin===OLD?'/ola-hq/':'/')+'our-polaroid-project/?secret=excluded#photo';}}
 const listen=(name,fn)=>{const previous=events[name];events[name]=previous?(event=>{previous(event);fn(event)}):fn;};
 const context={URL,URLSearchParams,crypto:webcrypto,Date,Math,Set,JSON,Element,innerWidth:390,innerHeight:800,scrollY:0,location:new URL(origin+path+(preview?'?olaPortalPreview=1':'')),navigator:{onLine:true,userAgent:'Safari',doNotTrack:'0'},matchMedia:()=>({matches:false}),localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},document:{documentElement:{lang:'en'},referrer:'',addEventListener:listen},addEventListener:listen,setInterval:()=>0,fetch:async(_url,options)=>{requests.push(JSON.parse(options.body));return {ok:true};}};
 context.window=context;context.top=context;runInNewContext(readFileSync('analytics.js','utf8'),context);return {requests,events,Element,storage};
}
test('actual collector old/root gates send identical canonical backend paths, stripped queries and bounded Cinema events',async()=>{
 for(const [origin,base]of [[OLD,'/ola-hq/'],[NEW,'/']]){const b=collector(origin,base+'la-ola-cinema-club/');await new Promise(setImmediate);assert.equal(b.requests[0].events[0].path,'/ola-hq/la-ola-cinema-club/');b.events.click({target:new b.Element()});await new Promise(setImmediate);assert.equal(b.requests.at(-1).events[0].target,'/ola-hq/our-polaroid-project/#photo');assert(!JSON.stringify(b.requests).includes('excluded'));b.events['ola:cinema']({detail:{action:'search_used',value:'nonempty'}});await new Promise(setImmediate);assert.equal(b.requests.at(-1).events[0].label,'cinema:search_used:nonempty');}
});
test('collector rejects foreign/www/http/legacy-alias root and preserves privacy/preview/recovery exclusions',()=>{
 for(const [origin,path]of [['https://evil.invalid','/'],['https://www.ola-hq.com','/'],['http://ola-hq.com','/'],[NEW,'/ola-hq/'],[NEW,'/analytics/recovery/']])assert.equal(collector(origin,path).requests.length,0);
 assert.equal(collector(NEW,'/',{disabled:true}).requests.length,0);const preview=collector(NEW,'/',{preview:true});assert.equal(preview.requests.length,0);assert.equal(preview.storage.size,0);
});
test('actual ui-arrows bootstrap loads correct collector base only on exact supported sites and excludes recovery',()=>{
 const code=readFileSync('ui-arrows.js','utf8').split('/* Shared OLA site analytics loader:')[1];
 for(const [origin,path,wanted]of [[OLD,'/ola-hq/','/ola-hq/analytics.js'],[NEW,'/','/analytics.js'],[NEW,'/analytics/recovery/',null],['https://evil.invalid','/ola-hq/',null]]){
  const inserted=[],doc={querySelector:()=>null,createElement:()=>({dataset:{}}),head:{append:x=>inserted.push(x)}};runInNewContext(code.slice(code.indexOf('*/')+2),{location:{origin,pathname:path},document:doc});assert.equal(inserted.length,wanted?1:0);if(wanted)assert(inserted[0].src.startsWith(wanted+'?'));
 }
});
test('actual Polaroid sync old/root callers keep same backend photo identity and consent/preview/foreign guards',async()=>{
 const code=readFileSync('our-polaroid-project/favorites.js','utf8').replace(/^import[^\n]*\n/,'').replaceAll('export ','');
 for(const [origin,base]of [[OLD,'/ola-hq/'],[NEW,'/']]){
  let consent=false,pending=[{photo:base+'our-polaroid-project/assets/a.jpg',favorite:true,requestId:'synthetic'}];const requests=[];
  const store={profile:()=>consent?{visitor:'synthetic-visitor',name:'',consentVersion:1}:null,pending:()=>pending,acknowledge:()=>pending=[]};
  const context={URL,location:new URL(origin+base+'our-polaroid-project/'),localStorage:{},navigator:{onLine:true},window:{addEventListener(){},dispatchEvent(){}},createFavoriteStore:()=>store,Event,AbortController,setTimeout:()=>0,clearTimeout(){},fetch:async(_url,options)=>{requests.push(JSON.parse(options.body));return {ok:true,json:async()=>({saved:true,favorite:true})};}};
  const root=origin+base+'our-polaroid-project/';const api=runInNewContext(code.replace("const ROOT=new URL('./',import.meta.url);",'const ROOT=new URL('+JSON.stringify(root)+');')+'\n({syncFavorites});',context);
  assert.equal(await api.syncFavorites(),false);assert.equal(requests.length,0);consent=true;context.location=new URL(root+'?olaPortalPreview=1');assert.equal(await api.syncFavorites(),false);context.location=new URL('https://evil.invalid/');assert.equal(await api.syncFavorites(),false);context.location=new URL(root);assert.equal(await api.syncFavorites(),true);assert.equal(requests[0].photo,'our-polaroid-project/assets/a.jpg');assert.equal(pending.length,0);
 }
});
test('four explicit generated link contracts now derive own site base; source identities/remote wedding media remain',()=>{
 const album=readFileSync('la-ola-de-amor/photos/album.js','utf8');assert(album.includes("${url('la-ola-de-amor/scan/guide/art/identity-01.webp')}"));assert(album.includes('https://loda-wedding-media.jonathanmlizardi.workers.dev/'));
 const club=readFileSync('worlds-beta/club006.js','utf8');assert(club.includes("${new URL('../',document.currentScript.src).href}"));
 const showroom=readFileSync('collectibles/showroom.js','utf8');for(const name of ['arsenal-wave.html','fpl-wave.html','wave-26.html'])assert(showroom.includes("${publicWorld('"+name+"')}"));
 const module={exports:{}};runInNewContext(readFileSync('labs/lore-preview/lore-core.js','utf8'),{module,URL});const lore=module.exports;assert(lore.matchesWorld('cinema',NEW+'/la-ola-cinema-club/'));assert(lore.matchesWorld('cinema',OLD+'/ola-hq/la-ola-cinema-club/'));assert(!lore.matchesWorld('cinema','https://evil.invalid/la-ola-cinema-club/'));
});

test('actual Wave engagement production gate allows only old/new exact origins without altering request data',async()=>{
 for(const [origin,expected]of [[OLD,1],[NEW,1],['https://www.ola-hq.com',0],['https://evil.invalid',0],['http://ola-hq.com',0]]){
  const requests=[],storage=new Map();const context={location:{origin},document:{querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},crypto:webcrypto,Date,automaticPlaysAllowed:()=>true,validUUID:x=>!!x,VISITOR:'test-only',COOLDOWN:1800000,validTotals,setInterval:()=>0,clearInterval(){},queueMicrotask(){},options:{session:{},tracks:[{id:'test-song',title:'Synthetic recording'}],request:async body=>{requests.push(body);return {totals:{}};}}};
  const api=runInNewContext('('+initTrackEngagement.toString()+')(options)',context);await api.refresh(true);assert.equal(requests.length,expected);if(expected){assert.equal(requests[0].action,'summary');assert.deepEqual([...requests[0].tracks],['test-song']);}api.dispose();
 }
});
test('composed source orders active R2 compilation/exclusion before root projection and final release hashes',()=>{
 const builder=readFileSync('scripts/build-public-site.mjs','utf8');assert(builder.indexOf('const mediaProjection=await prepareMediaProjection')<builder.indexOf('finishFrontendTarget(output,frontendTarget)'));assert(builder.indexOf('mediaProjection.apply()')<builder.indexOf('finishFrontendTarget(output,frontendTarget)'));assert(builder.indexOf('finishFrontendTarget(output,frontendTarget)')<builder.indexOf('const hashes ='));
 assert.equal(JSON.parse(readFileSync('data/media-delivery-config.json','utf8')).enabled,true);
});
test('actual R2 image alias plus root-target HTML/Polaroid favorite identity compose offline without changing media bindings',()=>{
 const entries=JSON.parse(readFileSync('data/media-delivery-manifest.json','utf8')).files;
 const row=entries.find(r=>r.path==='our-polaroid-project/evo/photos/evo-6a27c86de108.jpg');assert(row);
 const files=new Map([['our-polaroid-project/fixture.html','<html><head></head><body><a href="/ola-hq/our-polaroid-project/"><img src="/ola-hq/'+row.path+'"></a></body></html>']]);
 const plan=compileMediaProjection(files,[row]),projected=plan.writes.get('our-polaroid-project/fixture.html');assert.deepEqual(plan.excluded,[row]);assert(projected.includes(MEDIA_ORIGIN+row.path));
 const root=targetHTML(projected,'custom-root');assert(root.includes('href="/our-polaroid-project/"'));assert(root.includes(MEDIA_ORIGIN+row.path));assert(root.includes('crossorigin="anonymous"'));
 const model=readFileSync('our-polaroid-project/favorites-model.js','utf8').replace(/^import[^\n]*\n/,'').replaceAll('export ',''),mediaDelivery=createMediaDelivery({root:NEW+'/',enabled:true,entries:[row]});
 const api=runInNewContext(model+'\n({favoriteKey});',{mediaDelivery,URL});assert.equal(api.favoriteKey(MEDIA_ORIGIN+row.path,NEW+'/our-polaroid-project/'),'/'+row.path);
 const deliveryOld=createMediaDelivery({root:OLD+'/ola-hq/',enabled:true,entries:[row]});assert.equal(new URL(deliveryOld.canonical(MEDIA_ORIGIN+row.path)).pathname,'/ola-hq/'+row.path);
});
