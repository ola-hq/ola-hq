import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {createMediaDelivery,MEDIA_ORIGIN} from '../assets/shared/media-delivery-core.js';
import {compileMediaProjection,verifyRemoteBindings,validateConfig,prepareMediaProjection,assertProjectionBudget,SITE,MEDIA_REQUEST_ORIGIN} from './media-delivery-projection.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const row=(path,body='abc',mime='image/jpeg')=>({path,key:'site-media/v1/'+path,bytes:Buffer.byteLength(body),sha256:createHash('sha256').update(body).digest('hex'),mime,gitBlob:'0'.repeat(40)});
const config=JSON.parse(read('data/media-delivery-config.json'));
test('inactive configuration preserves local URL spellings and performs no remote preparation',async()=>{
 const inactiveConfig={...config,enabled:false,cardDelivery:false};validateConfig(inactiveConfig);
 const delivery=createMediaDelivery({root:SITE,enabled:false,entries:[row('photo.jpg')]});
 for(const value of ['photo.jpg?x=1&y=2#view','../photo.jpg','blob:https://ola-hq.github.io/local'])assert.equal(delivery.url(value),value);
 const calls=[],media={set src(value){calls.push(['src',value]);},set crossOrigin(value){calls.push(['cors',value]);}};
 delivery.setSource(media,'photo.jpg');assert.deepEqual(calls,[['src','photo.jpg']]);
 const root=mkdtempSync(join(tmpdir(),'ola-media-off-'));
 try{mkdirSync(join(root,'data'));writeFileSync(join(root,'data/media-delivery-config.json'),JSON.stringify(inactiveConfig));const plan=await prepareMediaProjection(root,'unused');assert.equal(plan.enabled,false);assert.deepEqual(plan.bindings,{});plan.apply();}finally{rmSync(root,{recursive:true,force:true});}
});
test('production origin and explicit legacy cutover are required before activation',()=>{
 assert.equal(config.enabled,true);validateConfig(config);
 assert.throws(()=>validateConfig({...config,enabled:true,access:'NOT_AUTHORIZED_NOT_REMOTE_VERIFIED'}),/not approved/);
 assert.throws(()=>validateConfig({...config,enabled:true,legacyBinaryURLs:'UNRESOLVED_RETAIN_LOCAL_UNTIL_EXPLICIT_CUTOVER'}),/not approved/);
 assert.throws(()=>validateConfig({...config,origin:'https://elsewhere.invalid/'}),/configuration/);
 validateConfig({...config,enabled:true,access:'APPROVED_PRODUCTION_ORIGIN',legacyBinaryURLs:'EXPLICIT_BREAKING_BINARY_URL_CUTOVER'});
});
test('exact approved logical and delivery identities preserve query/hash and reject host/path tricks',()=>{
 const delivery=createMediaDelivery({root:SITE,enabled:true,entries:[row('assets/test.jpg')]});
 const local=SITE+'assets/test.jpg?v=one&mode=two#detail',remote=MEDIA_ORIGIN+'assets/test.jpg?v=one&mode=two#detail';
 assert.equal(delivery.url(local),remote);assert.equal(delivery.canonical(remote),local);
 for(const value of ['https://media.ola-hq.com.evil.invalid/site-media/v1/assets/test.jpg',MEDIA_ORIGIN+'other.jpg',MEDIA_ORIGIN+'assets/%2e%2e/assets/test.jpg',MEDIA_ORIGIN+'assets%2ftest.jpg','https://user@media.ola-hq.com/site-media/v1/assets/test.jpg','http://media.ola-hq.com/site-media/v1/assets/test.jpg']){
  assert.equal(delivery.isRemote(value),false,value);assert.throws(()=>delivery.setSource({},value),/Unapproved/,value);
 }
 assert.throws(()=>createMediaDelivery({root:SITE,entries:[row('../private.jpg')]}),/binding/);
 assert.throws(()=>createMediaDelivery({root:SITE,entries:[row('a.jpg'),row('a.jpg')]}),/binding/);
});
test('anonymous CORS is assigned before a remote media/image source; local blobs stay local',()=>{
 const delivery=createMediaDelivery({root:SITE,enabled:true,entries:[row('photo.jpg')]});const calls=[];
 const image={get crossOrigin(){return this.cors;},set crossOrigin(value){this.cors=value;calls.push(['cors',value]);},set src(value){calls.push(['src',value]);},removeAttribute(key){delete this.cors;calls.push(['remove',key]);}};
 delivery.setSource(image,'photo.jpg');assert.deepEqual(calls,[['cors','anonymous'],['src',MEDIA_ORIGIN+'photo.jpg']]);
 calls.length=0;delivery.setSource(image,'blob:https://ola-hq.github.io/local');assert.deepEqual(calls,[['remove','crossorigin'],['src','blob:https://ola-hq.github.io/local']]);
});
test('markup/CSS projection rewrites exact media values, preserves script strings and pins shared catalog identity',()=>{
 const entry=row('gdb-university/photo.jpg'),files=new Map([
  ['gdb-university/index.html','<html><head></head><body><img src="photo.jpg?x=1&amp;y=2" srcset="photo.jpg 1x, other.jpg 2x"><script>const credit="photo.jpg";</script><video><source src="photo.jpg"></video></body></html>'],
  ['gdb-university/style.css','/* url(photo.jpg) is a comment */ .hero{background:url("photo.jpg")}'],
  ['assets/wave26/player.js',"import {catalog} from './catalog.js?v=old';"],
  ['assets/wave26/audio-session.js',"import {approvedTracks} from './catalog.js?v=old';"]
 ]);
 // The script's unresolved local string intentionally keeps this asset local.
 const blocked=compileMediaProjection(files,[entry],{revision:'revision'});assert.equal(blocked.excluded.length,0);assert.deepEqual(blocked.unresolvedLocal,[entry.path]);
 files.set('gdb-university/index.html',files.get('gdb-university/index.html').replace('<script>const credit="photo.jpg";</script>','<script>const credit="source untouched";</script>'));
 const plan=compileMediaProjection(files,[entry],{revision:'revision'}),html=plan.writes.get('gdb-university/index.html');assert.equal(plan.excluded.length,1);
 assert.ok(html.includes(MEDIA_ORIGIN+'gdb-university/photo.jpg?x=1&amp;y=2'));assert.match(html,/crossorigin="anonymous"/);assert.ok(html.includes('other.jpg 2x'));assert.ok(html.includes('const credit="source untouched"'));
 assert.ok(plan.writes.get('gdb-university/style.css').includes('/* url(photo.jpg) is a comment */'));
 for(const path of ['assets/wave26/player.js','assets/wave26/audio-session.js'])assert.match(plan.writes.get(path),/catalog\.js\?v=revision/);
});
test('structured Wave/EVO/event fields change delivery only, with IDs/lyrics/credits and private states preserved',()=>{
 const entry=row('assets/wave26/audio/a.mp3','abc','audio/mpeg'),photo=row('our-polaroid-project/evo/photos/evo-123456abcdef.jpg');
 const catalog={tracks:[{id:'stable',src:entry.path,lyrics:'Never rewritten',sourceUrl:'https://suno.com/song/stable',variant:'Original'}],films:[],relatedClips:[]};
 const data={photos:[{id:'stable-photo',src:'photos/evo-123456abcdef.jpg',date:'Recorded date'}],moments:[]};
 const files=new Map([['assets/wave26/catalog.js','export const catalog = '+JSON.stringify(catalog)+';\nexport const approvedTracks=catalog.tracks;'],['our-polaroid-project/evo/collection.json',JSON.stringify(data)],['data/events/pending.json',JSON.stringify({events:[{publicationStatus:'pending',photos:[{publicationStatus:'approved',display:photo.path}]}]})]]);
 const plan=compileMediaProjection(files,[entry,photo]);
 const result=plan.writes.get('assets/wave26/catalog.js');assert.ok(result.includes(MEDIA_ORIGIN+entry.path));assert.ok(result.includes('Never rewritten'));assert.ok(result.includes('https://suno.com/song/stable'));assert.ok(result.includes('"id": "stable"'));
 assert.equal(plan.writes.has('data/events/pending.json'),false);assert.ok(plan.retained.some(r=>r.path===photo.path),'unhandled pending reference forces local retention');
});
test('cards, all versioned cursor assets, HQ models and exclusion-policy photos stay local',()=>{
 const paths=['collectibles/assets/cards/hash.png','assets/shared/cursor-charms-v10/heart.png','assets/shared/cursor-charms-v12/heart.png','assets/shared/cursor-charms-v13/heart.png','assets/models/vessel.glb','our-polaroid-project/events/held/photos/retained.jpg'];
 const entries=paths.map(p=>row(p)),files=new Map([['index.html',paths.map(p=>'<img src="'+p+'">').join('')]]);
 const plan=compileMediaProjection(files,entries,{protectedLocal:[paths.at(-1)]});assert.equal(plan.excluded.length,0);assert.equal(plan.writes.has('index.html'),false);
});
test('four selected GDB images offload through actual static image consumers without changing the selected layout or content',()=>{
 const entries=JSON.parse(read('data/media-delivery-manifest.json')).files.filter(row=>row.path.startsWith('gdb-university/assets/gdb-selected-20261205/'));
 assert.equal(entries.length,4);assert.equal(entries.reduce((n,row)=>n+row.bytes,0),1_628_254);
 const pages=['gdb-university/index.html','gdb-university/academics.html','gdb-university/campus-life.html','gdb-university/faculty.html','gdb-university/media.html'];
 const files=new Map(pages.map(path=>[path,read(path)])),plan=compileMediaProjection(files,entries);
 assert.deepEqual(plan.excluded,entries);assert.deepEqual(plan.unresolvedLocal,[]);assert.equal(plan.downloads.size,0);
 for(const [path,original] of files){
  let projected=plan.writes.get(path);assert.ok(projected,path);
  for(const row of entries){
   const relative=row.path.replace('gdb-university/','');
   projected=projected.replaceAll(MEDIA_ORIGIN+row.path,relative);
  }
  assert.equal(projected.replaceAll(' crossorigin="anonymous"',''),original,path+' changes only reviewed delivery URLs and anonymous image fetch mode');
 }
 for(const entry of entries)assert.ok(pages.some(path=>files.get(path).includes(entry.path.replace('gdb-university/',''))));
});
test('actual HLS playlist and all 200 relative siblings map as one complete bundle',()=>{
 const manifest=JSON.parse(read('data/media-delivery-manifest.json')).files;
 const long='our-polaroid-project/films/media/the-long-show-clean.mp4',playlist='our-polaroid-project/films/media/long-hd/index.m3u8';
 const entries=manifest.filter(r=>r.path===long||r.path.startsWith('our-polaroid-project/films/media/long-hd/'));
 const body=read(playlist),files=new Map([['our-polaroid-project/films/index.html','<video><source src="media/the-long-show-clean.mp4"></video>'],[playlist,body]]);
 const plan=compileMediaProjection(files,entries);assert.equal(plan.excluded.length,202);assert.equal(plan.excluded.filter(r=>r.path.endsWith('.ts')).length,200);
 for(const line of body.split('\n').filter(line=>line&&!line.startsWith('#'))){const target=new URL(line,new URL(playlist,MEDIA_ORIGIN));assert.ok(plan.excluded.some(r=>target.href===MEDIA_ORIGIN+r.path));}
 assert.throws(()=>compileMediaProjection(new Map([...files].filter(([p])=>p!==playlist)),entries),/Missing reviewed HLS/);
 assert.throws(()=>compileMediaProjection(files,entries.filter(r=>!r.path.endsWith('part_0000.ts'))),/Unbound HLS/);
});
test('actual Cinema screening catalogue offloads only twenty bound videos, preserving poster art, programme and companion identities',async()=>{
 const path='la-ola-cinema-club/data/screenings.json',original=JSON.parse(read(path)),entries=JSON.parse(read('data/media-delivery-manifest.json')).files.filter(row=>row.path.startsWith('la-ola-cinema-club/assets/screenings/')&&row.path.endsWith('.mp4'));
 assert.equal(entries.length,20);assert.equal(entries.reduce((n,row)=>n+row.bytes,0),107_339_579);
 const paths=[path,'la-ola-cinema-club/index.html','la-ola-cinema-club/screenings/index.html','la-ola-cinema-club/assets/club.js','la-ola-cinema-club/assets/screenings.js','la-ola-cinema-club/assets/cinema-screening-viewer.js'];
 const files=new Map(paths.map(p=>[p,read(p)])),plan=compileMediaProjection(files,entries,{revision:'screening-contract'}),projected=JSON.parse(plan.writes.get(path));
 assert.deepEqual(plan.excluded,entries);assert.deepEqual(plan.unresolvedLocal,[]);assert.equal(plan.downloads.size,0);const remoteCatalog=structuredClone(projected);
 for(const item of projected.items){const old=original.items.find(row=>row.id===item.id);assert.equal(item.src,MEDIA_ORIGIN+'la-ola-cinema-club/'+old.src);item.src=old.src;}
 assert.deepEqual(projected,original,'all descriptions, local posters, IDs, programme order and review destinations remain exact');
 for(const p of paths.slice(1))assert.ok(plan.writes.get(p),p+' participates in the same active cache revision');
 assert.match(plan.writes.get(paths[1]),/assets\/club\.js\?v=screening-contract/);
 assert.match(plan.writes.get(paths[3]),/screenings\.js\?v=screening-contract/);
 assert.match(plan.writes.get(paths[4]),/data\/screenings\.json\?v=screening-contract/);
 assert.match(plan.writes.get(paths[4]),/cinema-screening-viewer\.js\?v=screening-contract/);
 assert.match(plan.writes.get(paths[5]),/media-delivery\.js\?v=screening-contract/);
 let opened,requested,failed=false;const trigger={},sandbox={URL,document:{querySelector:()=>({})},location:{assign(){failed=true;}},fetch:async url=>{requested=url.href;return {ok:true,json:async()=>remoteCatalog};},CinemaScreeningViewer:class{openArchive(items,index,opener){opened={items,index,opener};}}};
 const consumer=plan.writes.get(paths[4]).replace(/^import .*;\n/gm,'').replaceAll('export ','').replaceAll('import.meta.url',JSON.stringify(SITE+paths[4])).replace(/import\('\.\/cinema-screening-viewer\.js\?[^']+'\)/,"Promise.resolve({CinemaScreeningViewer})");
 vm.runInNewContext(consumer+';globalThis.openActual=openScreening;',sandbox);await sandbox.openActual(original.items[0].id,trigger);
 assert.equal(failed,false);assert.equal(requested,SITE+'la-ola-cinema-club/data/screenings.json?v=screening-contract');assert.equal(opened.opener,trigger);
 const expected=Object.values(original.programme).flat();assert.deepEqual(Array.from(opened.items,item=>item.id),expected);
 for(const item of opened.items){const old=original.items.find(row=>row.id===item.id);assert.equal(item.mediaSrc,MEDIA_ORIGIN+'la-ola-cinema-club/'+old.src);assert.equal(item.src,new URL(old.poster,SITE+'la-ola-cinema-club/').href);assert.equal(item.companionURL,new URL(old.companion,SITE+'la-ola-cinema-club/').href);}
});
test('actual screening viewer assigns anonymous CORS before approved video delivery, preserves controls, and releases on close',()=>{
 const entries=JSON.parse(read('data/media-delivery-manifest.json')).files.filter(row=>row.path.startsWith('la-ola-cinema-club/assets/screenings/')&&row.path.endsWith('.mp4'));
 const original=JSON.parse(read('la-ola-cinema-club/data/screenings.json')).items[0],base=SITE+'la-ola-cinema-club/';
 const source=read('la-ola-cinema-club/assets/cinema-screening-viewer.js').replace(/^import .*;\n/gm,'').replaceAll('export ','');
 function fixture(enabled,value=new URL(original.src,base).href){
  const delivery=createMediaDelivery({root:SITE,enabled,entries}),context={CinemaCardViewer:class{show(){}},mediaDelivery:delivery};vm.runInNewContext(source+';globalThis.Viewer= CinemaScreeningViewer;',context);
  const log=[],video={cors:null,currentTime:13,paused:true,pause(){log.push(['pause']);},load(){log.push(['load']);},setAttribute(){},get crossOrigin(){return this.cors;},set crossOrigin(value){this.cors=value;log.push(['cors',value]);},set src(value){this.source=value;log.push(['src',value]);},get src(){return this.source;},removeAttribute(key){if(key==='src')delete this.source;if(key==='crossorigin')this.cors=null;log.push(['remove',key]);}};
  const viewer=Object.create(context.Viewer.prototype);Object.assign(viewer,{video,index:0,items:[{...original,src:new URL(original.poster,base).href,mediaSrc:value,companionURL:new URL(original.companion,base).href}],dialog:{dataset:{},open:true},title:{},meta:{},position:{},status:{},companion:{},seek:{},syncPlayback(){log.push(['sync']);},startPlayback(){log.push(['play']);}});
  return {viewer,video,log};
 }
 const active=fixture(true);active.viewer.show();const writes=active.log.filter(([key])=>['cors','src'].includes(key));assert.deepEqual(writes,[['cors','anonymous'],['src',MEDIA_ORIGIN+'la-ola-cinema-club/'+original.src]]);
 assert.equal(active.video.poster,SITE+'la-ola-cinema-club/'+original.poster);assert.equal(active.video.currentTime,13);assert.equal(active.viewer.items[0].id,original.id);assert.equal(active.viewer.companion.href,new URL(original.companion,base).href);assert.equal(active.log.at(-1)[0],'play');
 active.viewer.releaseMedia();assert.equal(active.video.src,undefined);assert.deepEqual(active.log.slice(-3),[['pause'],['remove','src'],['load']]);
 const local=fixture(false);local.viewer.show();assert.deepEqual(local.log.filter(([key])=>['cors','src'].includes(key)),[['src',new URL(original.src,base).href]]);
 for(const value of ['https://media.ola-hq.com.evil.invalid/site-media/v1/'+original.src,MEDIA_ORIGIN+'la-ola-cinema-club/assets/screenings/not-approved.mp4']){const bad=fixture(true,value);assert.throws(()=>bad.viewer.show(),/Unapproved media source/);assert.ok(!bad.log.some(([key])=>key==='src'));}
});
function response(body,headers={},url='',status=200){return {ok:true,url,status,headers:new Headers({'content-type':'image/jpeg','access-control-allow-origin':'*',...headers}),body:(async function*(){yield Buffer.from(body);})(),arrayBuffer:async()=>Buffer.from(body)};}
const verifierTick=()=>new Promise(resolve=>setImmediate(resolve));
async function verifierUntil(condition){for(let i=0;i<100;i++){if(condition())return;await verifierTick();}assert.fail('Verifier did not reach its bounded fixture checkpoint');}
function heldVerifierResponse(url,headers,onFinish){
 let release,finished=false;const gate=new Promise(resolve=>{release=resolve;}),finish=()=>{if(!finished){finished=true;onFinish();}};
 return {release,response:{ok:true,url,headers:new Headers({'content-type':'image/jpeg',...headers}),body:{async *[Symbol.asyncIterator](){try{await gate;yield Buffer.from('abc');}finally{finish();}},async cancel(){finish();}}}};
}
test('remote body verification runs no more than four requests at once and fills available slots',async()=>{
 const entries=Array.from({length:11},(_,i)=>row('parallel-'+i+'.jpg')),held=[],requests=[];let active=0,peak=0;
 const pending=verifyRemoteBindings(entries,{fetcher:async(url,options)=>{
  assert.equal(options.headers.Origin,MEDIA_REQUEST_ORIGIN);assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.ok(options.signal instanceof AbortSignal);
  requests.push(url);active++;peak=Math.max(peak,active);const current=heldVerifierResponse(url,{'access-control-allow-origin':options.headers.Origin},()=>active--);held.push(current);return current.response;
 }});
 await verifierUntil(()=>requests.length===4);assert.equal(active,4);assert.equal(peak,4);
 held[0].release();await verifierUntil(()=>requests.length===5);assert.equal(active,4,'one completed body frees exactly one request slot');
 while(requests.length<entries.length){for(const current of held)current.release();await verifierTick();}
 for(const current of held)current.release();assert.equal(await pending,entries.length);assert.equal(active,0);assert.equal(peak,4);assert.equal(new Set(requests).size,entries.length);
});
test('first verification failure stops new assignments and waits for all active bodies before rejecting',async()=>{
 const entries=Array.from({length:10},(_,i)=>row('failure-'+i+'.jpg')),held=[];let requests=0,active=0,settled=false,cancelledBadBody=false;
 const pending=verifyRemoteBindings(entries,{fetcher:async(url,options)=>{
  const first=requests++===0;active++;const current=heldVerifierResponse(url,{'content-type':first?'image/png':'image/jpeg',...(options.headers.Origin?{'access-control-allow-origin':options.headers.Origin}:{})},()=>{active--;if(first)cancelledBadBody=true;});held.push(current);return current.response;
 }});const observed=pending.then(()=>{settled=true;return null;},error=>{settled=true;return error;});
 await verifierUntil(()=>requests===4&&cancelledBadBody);await verifierTick();assert.equal(requests,4);assert.equal(active,3);assert.equal(settled,false,'already-active bodies remain awaited after the first header failure');
 for(const current of held)current.release();const error=await observed;assert.match(error.message,/Remote media MIME\/CORS/);assert.equal(requests,4);assert.equal(active,0);assert.equal(settled,true);
});
test('known verification failure stops assignment while its body cancellation is still pending',async()=>{
 const entries=Array.from({length:10},(_,i)=>row('cancel-pending-'+i+'.jpg'));let requests=0,cancelStarted=false,cancelFinished=false,settled=false,finishCancel;
 const cancellation=new Promise(resolve=>{finishCancel=()=>{cancelFinished=true;resolve();};});
 const pending=verifyRemoteBindings(entries,{fetcher:async(url,options)=>{
  const first=requests++===0;const result=response('abc',{'content-type':first?'image/png':'image/jpeg','access-control-allow-origin':options.headers.Origin},url);
  if(first)result.body={async cancel(){cancelStarted=true;await cancellation;}};
  return result;
 }});const observed=pending.then(()=>{settled=true;return null;},error=>{settled=true;return error;});
 await verifierUntil(()=>cancelStarted);for(let i=0;i<5;i++)await verifierTick();
 assert.equal(requests,4,'the three good initial rows cannot assign more work while known-failed cleanup is pending');assert.equal(cancelFinished,false);assert.equal(settled,false);
 finishCancel();const error=await observed;assert.match(error.message,/Remote media MIME\/CORS/);assert.equal(requests,4);assert.equal(cancelFinished,true);assert.equal(settled,true);
});
test('build verifier checks remote body SHA, MIME, CORS, redirects and attachment filenames without network',async()=>{
 const entry=row('photo.jpg'),requests=[];
 await verifyRemoteBindings([entry],{fetcher:async(url,options)=>{requests.push({url,options});return response('abc',{},url);}});assert.equal(requests[0].url,MEDIA_ORIGIN+'photo.jpg');assert.equal(requests[0].options.credentials,'omit');assert.equal(requests[0].options.redirect,'error');
 for(const fixture of [response('wrong'),response('abc',{'content-type':'image/png'}),response('abc',{'access-control-allow-origin':'https://other.invalid'}),response('abc',{},'https://other.invalid/photo.jpg')])await assert.rejects(verifyRemoteBindings([entry],{fetcher:async()=>fixture}),/Remote media/);
 await assert.rejects(verifyRemoteBindings([entry],{fetcher:async()=>response('abc'),downloads:new Map([['photo.jpg','original.jpg']])}),/disposition/);
 await assert.rejects(verifyRemoteBindings([entry],{fetcher:async()=>response('abc',{'content-disposition':'attachment; filename="wrong.jpg"'}),downloads:new Map([['photo.jpg','original.jpg']])}),/filename/);
});
test('remote audio/video also require a real matching 206 Range response',async()=>{
 const entry=row('audio.mp3','abc','audio/mpeg'),calls=[];
 const fetcher=async(url,options)=>{calls.push(options);return options.headers?.Range?response('ab',{'content-range':'bytes 0-1/3'},url,206):response('abc',{'content-type':'audio/mpeg'},url);};
 await verifyRemoteBindings([entry],{fetcher});assert.equal(calls[1].headers.Range,'bytes=0-1');
 await assert.rejects(verifyRemoteBindings([entry],{fetcher:async(url,options)=>options.headers?.Range?response('abc',{},url):response('abc',{'content-type':'audio/mpeg'},url)}),/Range/);
});
test('public mapping contains only source-bound public fields and no private wrappers',()=>{
 const manifest=JSON.parse(read('data/media-delivery-manifest.json'));assert.equal(manifest.schema,'ola-public-media-bindings-v1');assert.ok(manifest.files.length>3900);
 for(const entry of manifest.files){assert.deepEqual(Object.keys(entry).sort(),['bytes','gitBlob','key','mime','path','sha256']);assert.equal(entry.key,'site-media/v1/'+entry.path);assert.match(entry.gitBlob,/^[a-f0-9]{40}$/);assert.ok(!entry.path.includes('cursor-charms'));}
 assert.doesNotMatch(JSON.stringify(manifest),/\/Users\/|account_id|bucket|Source Bindings|api[_-]?key|credential/i);
});
test('an oversized prepared projection fails closed instead of activating under a GiB assumption',()=>{
 const plan={excluded:[],writes:new Map()};
 assert.throws(()=>assertProjectionBudget(1_040_622_221,plan,new Map()),/exceeds conservative 1 GB/);
 assert.equal(assertProjectionBudget(990_000_000,plan,new Map()),990_000_000);
});
test('actual EVO validator accepts only its own mapped media and keeps identity/name restrictions',()=>{
 const path='our-polaroid-project/evo/photos/evo-123456abcdef.jpg',delivery=createMediaDelivery({root:SITE,enabled:true,entries:[row(path),row('gdb-university/photos/evo-123456abcdef.jpg')]});
 const source=read('our-polaroid-project/evo/evo-model.js').replace(/^import .*;\n/gm,'').replace(/export /g,'');
 const {mediaURL}=new Function('mediaDelivery',source+';return {mediaURL};')(delivery),base=SITE+'our-polaroid-project/evo/';
 assert.equal(mediaURL('photos/evo-123456abcdef.jpg',base),MEDIA_ORIGIN+path);
 assert.equal(mediaURL(MEDIA_ORIGIN+path,base),MEDIA_ORIGIN+path);
 for(const value of [MEDIA_ORIGIN+'gdb-university/photos/evo-123456abcdef.jpg',MEDIA_ORIGIN+'our-polaroid-project/evo/photos/private.jpg','https://unapproved.invalid/photos/evo-123456abcdef.jpg'])assert.throws(()=>mediaURL(value,base),/Invalid collection media/);
});
test('actual higher-detail loader keeps native HLS, MP4 fallback and cancellation on approved remote identity',async()=>{
 const path='our-polaroid-project/films/media/the-long-show-clean.mp4',playlist='our-polaroid-project/films/media/long-hd/index.m3u8';
 const delivery=createMediaDelivery({root:SITE,enabled:true,entries:[row(path,'abc','video/mp4'),row(playlist,'abc','application/vnd.apple.mpegurl')]});
 const source=read('our-polaroid-project/film-source.js').replace(/^import .*;\n/gm,'').replaceAll('import.meta.url',JSON.stringify(SITE+'our-polaroid-project/film-source.js')).replace(/export /g,'');
 const loader=new Function('mediaDelivery','location',source+';return {prepareFilmSource,releaseFilmSource};')(delivery,new URL(SITE));
 const handlers=new Map(),calls=[],video={dataset:{},paused:true,currentTime:7,canPlayType:()=>true,addEventListener:(n,f)=>handlers.set(n,f),removeEventListener:n=>handlers.delete(n),set crossOrigin(value){calls.push(['cors',value]);},set src(value){calls.push(['src',value]);},pause(){},load(){}};
 const playback={desiredTime:3,load:(value,time)=>{delivery.setSource(video,value);calls.push(['time',time]);}};
 assert.equal(await loader.prepareFilmSource(video,MEDIA_ORIGIN+path,playback),'higher-detail');
 assert.deepEqual(calls.slice(0,2),[['cors','anonymous'],['src',MEDIA_ORIGIN+playlist+'?v=living64']]);
 handlers.get('error')();assert.ok(calls.some(([kind,value])=>kind==='src'&&value===MEDIA_ORIGIN+path));assert.ok(calls.some(([kind,value])=>kind==='time'&&value===7));
 loader.releaseFilmSource(video);assert.equal(handlers.size,0);
 assert.equal(await loader.prepareFilmSource(video,'https://other.invalid/the-long-show-clean.mp4',playback),'standard');
});
test('actual soundtrack remote load sets anonymous CORS before src, permits bounded seek copy and aborts it on disposal',async()=>{
 const path='assets/wave26/audio/fixture.mp3',delivery=createMediaDelivery({root:SITE,enabled:true,entries:[row(path,'abc','audio/mpeg')]}),calls=[],handlers=new Map(),timers=[];
 const audio={paused:true,duration:120,currentTime:0,readyState:1,seekable:{length:0},addEventListener:(n,f)=>handlers.set(n,f),removeEventListener:n=>handlers.delete(n),pause(){this.paused=true;},play(){this.paused=false;return Promise.resolve();},load(){},getAttribute(){return this._src;},removeAttribute(){},remove(){},set crossOrigin(value){calls.push(['cors',value]);},set src(value){this._src=value;calls.push(['src',value]);}};
 let fetchOptions;
 const context={mediaDelivery:delivery,document:{createElement:()=>audio,body:{append(){}}},window:{addEventListener(){},removeEventListener(){}},location:new URL(SITE),URL,Blob,AbortController,queueMicrotask,setTimeout(fn){timers.push(fn);return timers.length;},clearTimeout(){},fetch:async(url,options)=>{calls.push(['fetch',url]);fetchOptions=options;return new Promise(()=>{});},effectDefaults:()=>({}),approvedTracks:[{id:'stable',src:MEDIA_ORIGIN+path,duration:120}],bonusTrack:null,soundPadNames:[],sampleVersion:'fixture',recordedHorn:{version:'fixture'}};
 const source=read('assets/wave26/audio-session.js').replace(/^import .*;\n/gm,'').replace(/export /g,'');vm.createContext(context);vm.runInContext(source,context);
 const session=vm.runInContext('soundtrack',context);assert.deepEqual(calls.slice(0,2),[['cors','anonymous'],['src',MEDIA_ORIGIN+path]]);
 session.seek(.5);timers.at(-1)();await Promise.resolve();assert.equal(fetchOptions.credentials,'omit');assert.equal(calls.find(([kind])=>kind==='fetch')[1],MEDIA_ORIGIN+path);
 assert.equal(fetchOptions.signal.aborted,false);session.dispose();assert.equal(fetchOptions.signal.aborted,true);
});
test('remote full GET and Range explicitly send browser Origin; R2-style conditional CORS responses are checked',async()=>{
 const entry=row('audio.mp3','abc','audio/mpeg'),requests=[];
 const conditional=async(url,options)=>{
  requests.push(options);const partial=!!options.headers?.Range,origin=options.headers?.Origin;
  const result=response(partial?'ab':'abc',{'content-type':'audio/mpeg','content-range':'bytes 0-1/3'},url,partial?206:200);
  result.headers.delete('access-control-allow-origin');if(origin)result.headers.set('access-control-allow-origin',origin);
  return result;
 };
 await verifyRemoteBindings([entry],{fetcher:conditional});
 assert.equal(requests.length,2);for(const options of requests)assert.equal(options.headers.Origin,MEDIA_REQUEST_ORIGIN);
 await assert.rejects(verifyRemoteBindings([entry],{fetcher:async(url,options)=>{
  const result=await conditional(url,options);if(options.headers.Range)result.headers.delete('access-control-allow-origin');return result;
 }}),/Range/);
});
const staticVideos=[
 ['assets/deeper/fpl-club-drop.mp4','fpl-wave.html'],
 ['assets/deeper/fpl-salah-study.mp4','fpl-wave.html'],
 ['assets/deeper/offbrand-drifting.mp4','offbrand-wave.html'],
 ['assets/deeper/offbrand-lotus-groove.mp4','offbrand-wave.html'],
 ['assets/deeper/wu-wei-tank-thread-trust.mp4','wu-wei-wave.html'],
 ['assets/job2/capybri.mp4','capybara-wave.html'],
 ['assets/job2/indy-capy-eurotrip.mp4','capybara-wave.html']
];
test('seven source-bound native videos move only exact SOURCE/Open-film URLs; controls, posters, IDs and page content stay exact',()=>{
 const manifest=JSON.parse(read('data/media-delivery-manifest.json')).files,entries=staticVideos.map(([path])=>manifest.find(row=>row.path===path));
 assert.ok(entries.every(Boolean));assert.equal(entries.reduce((n,row)=>n+row.bytes,0),47_151_059);
 const pages=[...new Set(staticVideos.map(([,page])=>page))],files=new Map(pages.map(page=>[page,read(page)]));
 for(const [path,page] of staticVideos){
  const videos=read(page).match(/<video\b[\s\S]*?<\/video>/g)||[];
  const target=videos.filter(html=>html.includes('src="'+path+'"'));assert.equal(target.length,1,path);
  assert.match(target[0],/\bcontrols\b/);assert.match(target[0],/\bplaysinline\b/);assert.match(target[0],/preload="none"/);assert.match(target[0],/type="video\/mp4"/);assert.match(target[0],/poster="assets\//);
 }
 files.set('world-depth.js',read('world-depth.js'));files.set('fpl-home.js',read('fpl-home.js'));
 const plan=compileMediaProjection(files,entries);assert.equal(plan.excluded.length,7);assert.deepEqual(plan.unresolvedLocal,[]);
 for(const page of pages){let result=plan.writes.get(page);assert.ok(result);
  for(const [path] of staticVideos)result=result.replaceAll(MEDIA_ORIGIN+path,path);
  result=result.replaceAll(' crossorigin="anonymous"','');assert.equal(result,files.get(page),'all non-delivery HTML remains exact: '+page);
 }
 assert.equal(plan.writes.has('world-depth.js'),false);assert.equal(plan.writes.has('fpl-home.js'),false);
});
test('actual world-depth button controller plays remote native videos without reading or changing their URLs',async()=>{
 const events={},calls=[],video={paused:true,getAttribute:()=> 'Approved film',addEventListener(name,fn){events[name]=fn;},pause(){this.paused=true;events.pause?.();calls.push('pause');},async play(){this.paused=false;events.play?.();calls.push('play');}};
 Object.defineProperty(video,'src',{get(){throw Error('Controller must not reinterpret source URLs');},set(){throw Error('Controller must not rewrite source URLs');}});
 const other={pause(){calls.push('other-pause');}},button={dataset:{play:'actual-native-video'},addEventListener(name,fn){this[name]=fn;}};
 const document={querySelectorAll(selector){if(selector==='[data-play]')return [button];if(selector==='video')return [video,other];throw Error('Unexpected selector '+selector);},getElementById(id){assert.equal(id,'actual-native-video');return video;}};
 vm.runInNewContext(read('world-depth.js'),{document});await button.click();assert.deepEqual(calls,['other-pause','play']);assert.equal(button.textContent,'Pause Approved film');
 await button.click();assert.equal(calls.at(-1),'pause');assert.equal(button.textContent,'Play Approved film');
});
test('conflicting download filenames retain the shared object locally and preserve both anchors',()=>{
 const entry=row('shared-photo.jpg'),source='<a href="shared-photo.jpg" download="original-one.jpg">One</a><a href="shared-photo.jpg" download="original-two.jpg">Two</a>';
 const files=new Map([['index.html',source]]),plan=compileMediaProjection(files,[entry]);
 assert.equal(plan.excluded.length,0);assert.deepEqual(plan.unresolvedLocal,[entry.path]);assert.equal(plan.writes.has('index.html'),false);assert.equal(files.get('index.html'),source);assert.equal(plan.downloads.size,0);
 const same=compileMediaProjection(new Map([['index.html',source.replace('original-two.jpg','original-one.jpg')]]),[entry]);
 assert.equal(same.excluded.length,1);assert.equal(same.downloads.get(entry.path),'original-one.jpg');assert.deepEqual(same.unresolvedLocal,[]);
});
function favoritePipeline(){
 const detail='data/events/aliyah-martin-wedding.json',original=JSON.parse(read(detail)),entries=JSON.parse(read('data/media-delivery-manifest.json')).files;
 const photo=original.events[0].photos.find(p=>entries.some(row=>row.path===p.display));assert.ok(photo);
 const plan=compileMediaProjection(new Map([[detail,read(detail)]]),entries,{revision:'favorite-fixture'});
 assert.ok(plan.excluded.some(row=>row.path===photo.display));
 const runtime=plan.writes.get('assets/shared/media-delivery.js').replace(/^import .*;\n/gm,'').replaceAll('export ','').replaceAll('import.meta.url',JSON.stringify(SITE+'assets/shared/media-delivery.js'));
 const delivery=new Function('createMediaDelivery',runtime+';return mediaDelivery;')(createMediaDelivery);
 const gallery=read('shared/gallery/gallery.js'),resolve=new Function('ROOT',gallery.slice(gallery.indexOf('const url = value =>'),gallery.indexOf('const registries='))+';return url;')(new URL(SITE));
 const event=read('our-polaroid-project/events/memory-gallery.js'),eventMemoryPhotos=new Function(event.slice(event.indexOf('export function eventMemoryPhotos'),event.indexOf('export async function createEventMemoryViewer')).replace('export ','')+';return eventMemoryPhotos;')();
 const memory=read('our-polaroid-project/memory-viewer.js'),publicMemoryItems=new Function('mediaDelivery','PHOTO_ROOT',memory.slice(memory.indexOf('export function publicMemoryTitle'),memory.indexOf('const element =')).replaceAll('export ','')+';return publicMemoryItems;')(delivery,new URL(SITE+'our-polaroid-project/'));
 const model=read('our-polaroid-project/favorites-model.js').replace(/^import .*;\n/gm,'').replaceAll('export ','');
 const api=new Function('mediaDelivery',model+';return {favoriteKey,createFavoriteStore,FAVORITES_KEY,PROFILE_KEY};')(delivery);
 const projectedPhoto=JSON.parse(plan.writes.get(detail)).events[0].photos.find(p=>p.id===photo.id);
 const item=publicMemoryItems(eventMemoryPhotos([projectedPhoto],resolve),{collection:'Reviewed public fixture'})[0];
 const values=new Map(),storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
 const base=SITE+'our-polaroid-project/',store=api.createFavoriteStore({base,storage,uuid:()=> '00000000-0000-4000-8000-000000000000'});
 return {api,delivery,store,storage,values,item,photo,projectedPhoto,base,publicMemoryItems};
}
test('actual approved-event projection flows into Favorites with canonical keys, unchanged IDs/fields and no duplicate or consent rewrite',()=>{
 const f=favoritePipeline(),key=new URL(f.photo.display,SITE).pathname;
 assert.equal(f.item.src,MEDIA_ORIGIN+f.photo.display);assert.equal(f.item.id,f.photo.id);assert.equal(f.api.favoriteKey(f.item.src,f.base),key);
 f.values.set(f.api.PROFILE_KEY,JSON.stringify({visitor:'00000000-0000-4000-8000-000000000000',name:'Local fixture',consentVersion:1}));const profile=f.values.get(f.api.PROFILE_KEY);
 assert.equal(f.store.set({...f.item,src:new URL(f.photo.display,SITE).href},true),true);const before=f.values.get(f.api.FAVORITES_KEY),old=f.store.list()[0];
 assert.equal(old.key,key);assert.equal(old.src,key);assert.equal(old.id,f.photo.id);assert.deepEqual(old.fields,f.item.fields);
 assert.equal(f.store.has(f.item),true);assert.equal(f.store.set(f.item,true),false);assert.equal(f.values.get(f.api.FAVORITES_KEY),before);assert.equal(f.values.get(f.api.PROFILE_KEY),profile);
 const shown=f.publicMemoryItems([{...old,download:old.src}],{collection:'My favorites'})[0];assert.equal(shown.src,f.item.src);assert.equal(shown.download,f.item.src);assert.equal(shown.id,key,'saved-row fallback identity remains its original logical key');
 assert.equal(f.store.set(f.item,false),true);assert.equal(f.store.list().length,0);assert.equal(f.store.pending()[0].photo,key);assert.equal(f.values.get(f.api.PROFILE_KEY),profile);
});
test('Favorites exact-alias normalization preserves strict owned path/image rules and rejects unapproved foreign URLs',()=>{
 const f=favoritePipeline();
 for(const value of ['https://evil.invalid/'+f.photo.display,MEDIA_ORIGIN+'our-polaroid-project/private/unknown.jpg',MEDIA_ORIGIN+f.photo.display.replace('/photos/','/%2e%2e/'),MEDIA_ORIGIN.replace('https://','http://')+f.photo.display,'https://user@media.ola-hq.com/site-media/v1/'+f.photo.display,MEDIA_ORIGIN+'assets/wave26/audio/13-years-6dee29b5.mp3'])assert.equal(f.api.favoriteKey(value,f.base),null,value);
 const other=createMediaDelivery({root:SITE,enabled:true,entries:[row('assets/wave26/cover.jpg')]});
 const source=read('our-polaroid-project/favorites-model.js').replace(/^import .*;\n/gm,'').replaceAll('export ','');const key=new Function('mediaDelivery',source+';return favoriteKey;')(other);
 assert.equal(key(MEDIA_ORIGIN+'assets/wave26/cover.jpg',f.base),null,'approved media outside Polaroid is still outside Favorites');
});
test('inactive Favorites keep original local rows/profile/pending state byte-for-byte and reject even a proposed remote alias',()=>{
 const f=favoritePipeline(),disabled=createMediaDelivery({root:SITE,enabled:false,entries:JSON.parse(read('data/media-delivery-manifest.json')).files});
 const source=read('our-polaroid-project/favorites-model.js').replace(/^import .*;\n/gm,'').replaceAll('export ','');const api=new Function('mediaDelivery',source+';return {favoriteKey,createFavoriteStore,FAVORITES_KEY};')(disabled);
 const key=new URL(f.photo.display,SITE).pathname,old={photos:[{key,src:key,id:f.photo.id,title:'Saved title',alt:'Saved title',collection:'Saved collection',fields:{date:'Recorded collection date'},savedAt:'2026-12-01T00:00:00.000Z'}],pending:[{photo:key,favorite:true,requestId:'old-request'}]};
 f.values.set(api.FAVORITES_KEY,JSON.stringify(old));const before=f.values.get(api.FAVORITES_KEY),store=api.createFavoriteStore({base:f.base,storage:f.storage});
 assert.equal(store.list()[0].key,key);assert.equal(store.list()[0].src,key);assert.equal(store.list()[0].id,f.photo.id);assert.equal(store.list()[0].savedAt,old.photos[0].savedAt);assert.deepEqual(store.pending(),old.pending);assert.equal(f.values.get(api.FAVORITES_KEY),before);
 assert.equal(api.favoriteKey(f.item.src,f.base),null);assert.equal(api.favoriteKey(key,f.base),key);
});
test('actual Favorites page maps old saved thumbnails and copied links to reviewed delivery without changing stored rows',async()=>{
 const f=favoritePipeline();f.store.set(f.item,true);const before=f.values.get(f.api.FAVORITES_KEY),controls=new Map(),copied=[];
 const node=()=>({children:[],hidden:false,setAttribute(k,v){this[k]=v;},append(...children){this.children.push(...children);},replaceChildren(fragment){this.children=fragment.children||[];},focus(){},select(){}});
 for(const name of ['favorite-wall','favorite-error','total','empty','more','copy','copy-status','copy-fallback-label','copy-fallback'])controls.set(name,node());
 const document={getElementById:id=>controls.get(id),createElement:()=>node(),createDocumentFragment:()=>node()};
 const source=read('our-polaroid-project/favorites/favorites-page.js').replace(/^import .*;\n/gm,'').replaceAll('import.meta.url',JSON.stringify(SITE+'our-polaroid-project/favorites/favorites-page.js'));
 vm.runInNewContext(source,{mediaDelivery:f.delivery,document,URL,location:new URL(SITE+'our-polaroid-project/favorites/'),window:{addEventListener(){}},favorites:()=>f.store,watchFavorites:()=>()=>{},syncFavorites:async()=>false,saveFavorite(){throw Error('No favorite mutation expected');},createPolaroidMemoryViewer(){throw Error('No viewer open expected');},navigator:{clipboard:{async writeText(value){copied.push(value);}}}});
 const image=controls.get('favorite-wall').children[0].children[0].children[0];assert.equal(image.src,f.item.src);assert.equal(image.crossOrigin,'anonymous');
 await controls.get('copy').onclick();assert.ok(copied[0].includes(f.item.src));assert.ok(!copied[0].includes(SITE+f.photo.display));assert.equal(f.values.get(f.api.FAVORITES_KEY),before);
});
test('actual Polaroid entry/parent/module pins resolve one active Favorites graph, including its ROOT-based classic-gallery import',()=>{
 const paths=['our-polaroid-project/index.html','our-polaroid-project/events/index.html','our-polaroid-project/evo/index.html','our-polaroid-project/favorites/index.html','our-polaroid-project/portfolio.js','our-polaroid-project/site-navigation.js','our-polaroid-project/events/memory-gallery.js','our-polaroid-project/memory-viewer.js','our-polaroid-project/favorites.js','our-polaroid-project/favorites-model.js','our-polaroid-project/favorites/favorites-page.js','shared/gallery/gallery.js'];
 const files=new Map(paths.map(path=>[path,read(path)])),plan=compileMediaProjection(files,[],{revision:'same-active-revision'});
 const projected=path=>plan.writes.get(path)||files.get(path);
 for(const [parent,child] of [['our-polaroid-project/portfolio.js','memory-viewer.js'],['our-polaroid-project/events/memory-gallery.js','memory-viewer.js'],['our-polaroid-project/memory-viewer.js','favorites.js'],['our-polaroid-project/favorites.js','favorites-model.js'],['our-polaroid-project/favorites-model.js','media-delivery.js'],['our-polaroid-project/favorites/favorites-page.js','favorites.js'],['our-polaroid-project/site-navigation.js','film-room.js']])assert.ok(projected(parent).includes(child+'?v=same-active-revision'),parent+' -> '+child);
 assert.ok(projected('shared/gallery/gallery.js').includes("import(new URL('our-polaroid-project/events/memory-gallery.js?v=same-active-revision',ROOT))"));
 for(const [page,entry] of [['our-polaroid-project/index.html','portfolio.js'],['our-polaroid-project/events/index.html','gallery.js'],['our-polaroid-project/evo/index.html','evo.js'],['our-polaroid-project/favorites/index.html','favorites-page.js']])assert.ok(projected(page).includes(entry+'?v=same-active-revision'),page);
 assert.ok(projected('shared/gallery/gallery.js').includes('event.publicationStatus===\'approved\'&& p.publicationStatus===\'approved\'')||projected('shared/gallery/gallery.js').includes("this.event.publicationStatus==='approved' && p.publicationStatus==='approved'"));
});

test('Simulation Wave preserves art identities, atlas coordinates, navigation and cache pinning while delivering reviewed R2 media',()=>{
 const paths=['simulation-wave/app.js','simulation-wave/index.html','simulation-wave/catalog.json'];
 const files=new Map(paths.map(p=>[p,read(p)]));
 const entries=JSON.parse(read('data/media-delivery-manifest.json')).files.filter(r=>/^simulation-wave\/assets\/(?:art|covers)\//.test(r.path));
 const plan=compileMediaProjection(files,entries,{revision:'simulation-r2-verified'});
 const source=JSON.parse(files.get(paths[2])),projected=JSON.parse(plan.writes.get(paths[2]));
 assert.equal(plan.excluded.length,132);assert.equal(plan.unresolvedLocal.length,0);
 assert.equal(Object.keys(projected.assets).length,1933);assert.deepEqual(Object.keys(projected.assets),Object.keys(source.assets));assert.deepEqual(projected.groups,source.groups);assert.deepEqual(projected.nodes,source.nodes);assert.deepEqual(projected.counts,source.counts);
 for(const [id,a] of Object.entries(projected.assets)){const b=source.assets[id],key=a.image.atlas?'atlas':'uri';assert.equal(a.image[key],MEDIA_ORIGIN+'simulation-wave/'+b.image[key]);assert.deepEqual({...a.image,[key]:b.image[key]},b.image);}
 for(const k of ['worlds','projects'])for(let i=0;i<source[k].length;i++){const a=source[k][i],b=projected[k][i];assert.equal(b.cover,MEDIA_ORIGIN+'simulation-wave/'+a.cover);assert.deepEqual({...b,cover:a.cover},a);}
 assert.match(plan.writes.get(paths[0]),/fetch\('catalog\.json\?v=simulation-r2-verified'\)/);assert.match(plan.writes.get(paths[1]),/app\.js\?v=simulation-r2-verified/);
 assert.match(files.get(paths[0]),/if\(new URL\(uri,location\.href\)\.origin==='https:\/\/media\.ola-hq\.com'\)i\.crossOrigin='anonymous';i\.onload=.*?i\.src=uri/); // Canvas readback remains untainted.
});
test('approved original Wave26 M4A recordings and Dean video use exact R2 bindings, with local source identities intact',()=>{
 const paths=['assets/wave26/catalog.js','gdb-university/index.html'];const files=new Map(paths.map(p=>[p,read(p)]));
 const entries=JSON.parse(read('data/media-delivery-manifest.json')).files.filter(r=>/^assets\/wave26\/audio\/laola-original-.*\.m4a$/.test(r.path)||r.path==='gdb-university/assets/pop-quiz/pop-quiz-dean.mp4');
 assert.equal(entries.length,8);assert.ok(entries.filter(r=>r.path.endsWith('.m4a')).every(r=>r.mime==='audio/x-m4a'));
 const plan=compileMediaProjection(files,entries,{revision:'legacy-r2-verified'});assert.equal(plan.excluded.length,8);assert.equal(plan.unresolvedLocal.length,0);
 for(const r of entries){assert.ok([...plan.writes.values()].some(t=>t.includes(MEDIA_ORIGIN+r.path)));}
 assert.match(plan.writes.get('gdb-university/index.html'),/<video\b[^>]*crossorigin="anonymous"/i);
});

test('current Wave26 artwork uses exact approved bindings without changing album identity, titles or unbound art',()=>{
 const path='assets/wave26/catalog.js',approved='assets/wave26/song-art/owned.webp',unbound='assets/wave26/song-art/new.webp',cover='assets/wave26/covers/owned.png';
 const catalog={tracks:[{id:'track1',albumId:'other-album',title:'Original',cover, songArt:approved,songThumbnail:unbound}],albums:[{id:'other-album',title:'Original Album',art:cover}]};
 const source='export const catalog = '+JSON.stringify(catalog)+';\nexport const approvedTracks=catalog.tracks;';
 const plan=compileMediaProjection(new Map([[path,source]]),[row(approved,'one','image/webp'),row(cover,'two','image/png')]);
 assert.equal(plan.excluded.length,2);const output=plan.writes.get(path),out=JSON.parse(output.slice(output.indexOf('{'),output.lastIndexOf('};')+1));
 assert.deepEqual(out,{tracks:[{...catalog.tracks[0],cover:MEDIA_ORIGIN+cover,songArt:MEDIA_ORIGIN+approved}],albums:[{...catalog.albums[0],art:MEDIA_ORIGIN+cover}]});
});
