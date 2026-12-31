import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
import { webcrypto, createHash } from 'node:crypto';

function browser({saved={},dnt='0',standalone=false,online=true,preview=false,framePreview=false,url}={}){
 const storage=new Map(Object.entries(saved)),events={},requests=[];
 const listen=(name,fn)=>{const prev=events[name];events[name]=prev?(event=>{prev(event);fn(event)}):fn};
 class Element{constructor(tag='A',href='/ola-hq/la-ola-de-amor/scan/guide/?secret=nope#music'){this.tagName=tag;this.href=href;this.id='music-link';this.dataset={}}closest(selector){if(selector==='a,button,[role="button"],summary')return this;if(selector==='a[download]')return null;return this.private?this:null}getAttribute(){return this.href}}
 const context={crypto:webcrypto,URL,URLSearchParams,innerWidth:1200,innerHeight:800,scrollY:0,Element,Date,Set,JSON,Math,location:new URL(url||'https://ola-hq.github.io/ola-hq/la-ola-de-amor/'+(preview?'?olaPortalPreview=1':'')+'#/home?private=hello'),navigator:{doNotTrack:dnt,onLine:online,standalone},matchMedia:()=>({matches:false}),localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},document:{createElement:()=>({}),head:{append:()=>{}},referrer:'https://example.com/private?email=person',documentElement:{lang:'en'},addEventListener:listen},setInterval:()=>{},fetch:async(url,options)=>{requests.push(JSON.parse(options.body));return {ok:true}}};
 context.window=context;context.top=context;if(framePreview)context.frameElement={dataset:{olaPortalPreview:'true'}};context.addEventListener=listen;
 runInNewContext(readFileSync('analytics.js','utf8'),context);
 return {context,events,requests,storage,Element};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('page views omit queries, preserve browser ID and count standalone mode',async()=>{
 const b=browser({standalone:true});await tick();const e=b.requests[0].events[0];
 assert.equal(e.path,'/ola-hq/la-ola-de-amor/');assert.equal(e.referrer_host,'example.com');assert.equal(e.mode,'standalone');
 const saved=Object.fromEntries(b.storage),again=browser({saved});await tick();assert.equal(again.requests[0].events[0].visitor_id,e.visitor_id);assert.equal(again.requests[0].events[0].session_id,e.session_id);
});
test('hash navigation and clicks track paths without secret query strings',async()=>{
 const b=browser();await tick();b.context.location.hash='#/chapter/paris';b.events.hashchange();await tick();b.events.click({target:new b.Element()});await tick();
 assert.equal(b.requests[1].events[0].path,'/ola-hq/la-ola-de-amor/#/chapter/paris');assert.equal(b.requests[2].events[0].target,'/ola-hq/la-ola-de-amor/scan/guide/#music');assert(!JSON.stringify(b.requests).includes('nope'));
});
test('forms, guest messages, opt-outs and Do Not Track are excluded',async()=>{
 const b=browser();await tick();const el=new b.Element('BUTTON');el.private=true;b.events.click({target:el});await tick();assert.equal(b.requests.length,1);
 assert.equal(browser({dnt:'1'}).requests.length,0);assert.equal(browser({saved:{olaAnalyticsDisabled:'true'}}).requests.length,0);
});
test('offline events replay once with their original IDs and expire sessions',async()=>{
 const b=browser({online:false,saved:{olaAnalyticsSession:JSON.stringify({id:webcrypto.randomUUID(),at:0})}});assert.equal(b.requests.length,0);
 const q=JSON.parse(b.storage.get('olaAnalyticsQueue'));b.context.navigator.onLine=true;b.events.online();await tick();assert.equal(b.requests[0].events[0].id,q[0].id);assert.equal(JSON.parse(b.storage.get('olaAnalyticsQueue')).length,0);
});

function server(){
 let handler;const inserted=[],reports=[],acceptedHash=createHash('sha256').update('a'.repeat(64)).digest('hex');
 const db={from:()=>{const filters={};return {select(){return this},eq(k,v){filters[k]=v;return this},gte(){return this},order(){return this},limit(){return this},like(){return this},or(){return this},then(resolve){return Promise.resolve({count:0,data:[],error:null}).then(resolve)},async maybeSingle(){return {data:filters.token_hash===acceptedHash?{id:'owner'}:null}},async upsert(rows){inserted.push(...rows);return {error:null}}}},async rpc(name,args){reports.push({name,args});return {data:{summary:{visitors:0}},error:null}}};
 const code=stripTypeScriptTypes(readFileSync('scripts/supabase/ola-analytics/index.ts','utf8').replace(/^import[^\n]+\n/,''));
 runInNewContext(code,{createClient:()=>db,Deno:{env:{get:k=>k==='SUPABASE_URL'?'https://example.supabase.co':'test-server-secret'},serve:fn=>handler=fn},Response,Date,JSON,Array,Number,crypto:webcrypto,TextEncoder});
 const request=(body,extra={})=>handler(new Request('https://example.com',{method:'POST',headers:{origin:'https://ola-hq.github.io','content-type':'application/json','user-agent':'OLA verification',...extra},body:JSON.stringify(body)}));
 return {request,inserted,reports};
}
const sample=()=>({id:webcrypto.randomUUID(),visitor_id:webcrypto.randomUUID(),session_id:webcrypto.randomUUID(),event_name:'page_view',path:'/ola-hq/la-ola-de-amor/scan/guide/#music',mode:'standalone',occurred_at:new Date().toISOString()});
test('collector validates input, derives app surface and never stores raw IP',async()=>{
 const s=server(),event=sample();assert.equal((await s.request({action:'collect',events:[event]},{'x-forwarded-for':'192.0.2.4'})).status,200);
 assert.equal(s.inserted[0].surface,'loda_app');assert.match(s.inserted[0].source_hash,/^[a-f0-9]{64}$/);assert(!JSON.stringify(s.inserted).includes('192.0.2.4'));
 assert.equal((await s.request({action:'collect',events:[{...event,path:event.path+'?password=oops'}]})).status,400);
 assert.equal((await s.request({action:'collect',events:[{...event,event_name:'anything'}]})).status,400);
 assert.equal((await s.request({action:'collect',events:[{...event,target:'https://x.com/?secret=x'}]})).status,400);
});
test('report requires an active host token and rejects foreign origins',async()=>{
 const s=server();assert.equal((await s.request({action:'report'})).status,401);
 assert.equal((await s.request({action:'report'},{'x-loda-moderator-token':'b'.repeat(64)})).status,401);
 assert.equal((await s.request({action:'report',days:7,scope:'loda'},{'x-loda-moderator-token':'a'.repeat(64)})).status,200);
 assert.equal(s.reports[0].args.report_days,7);assert.equal((await s.request({action:'report'},{origin:'https://untrusted.example'})).status,403);
});

test('Cinema custom actions use bounded labels without typed searches and respect opt-out',async()=>{
 const b=browser();b.context.location=new URL('https://ola-hq.github.io/ola-hq/la-ola-cinema-club/reviews/');await tick();b.events['ola:cinema']({detail:{action:'search_used',value:'nonempty'}});await tick();assert.equal(b.requests.at(-1).events[0].label,'cinema:search_used:nonempty');assert.equal(b.requests.at(-1).events[0].event_name,'engagement');assert.equal(b.requests.at(-1).events[0].duration_seconds,0);const count=b.requests.length;b.events['ola:cinema']({detail:{action:'not_allowed',value:'private'}});await tick();assert.equal(b.requests.length,count);b.context.location=new URL('https://ola-hq.github.io/ola-hq/our-polaroid-project/');b.events['ola:cinema']({detail:{action:'search_used',value:'private'}});await tick();assert.equal(b.requests.length,count);
});

test('decorative portal previews do not create visits, sessions, storage or collector requests',()=>{for(const options of [{preview:true},{framePreview:true}]){const b=browser(options);assert.equal(b.requests.length,0);assert.equal(b.storage.size,0);assert.deepEqual(Object.keys(b.events),[])}});

test('a historical cached duplicate stays silent after either preview guard, while normal visits still track',async()=>{const historical=readFileSync('scripts/fixtures/analytics-before-portal-preview.js','utf8');for(const options of [{preview:true},{framePreview:true}]){const b=browser(options);assert.equal(b.context.__olaAnalyticsLoaded,true);runInNewContext(historical,b.context);await tick();assert.equal(b.requests.length,0);assert.equal(b.storage.size,0);assert.deepEqual(Object.keys(b.events),[])}const normal=browser();await tick();const requests=normal.requests.length;runInNewContext(historical,normal.context);await tick();assert.equal(normal.requests.length,requests);assert.equal(requests,1)});


test('new report runtime renders legacy cached markup without optional project containers',()=>{
 class Node{constructor(){this.children=[];this.listeners={};this.value='';this.textContent='';this.attrs={}}append(...items){this.children.push(...items)}replaceChildren(...items){this.children=items}setAttribute(key,value){this.attrs[key]=value}addEventListener(key,fn){this.listeners[key]=fn}}
 const ids=[...readFileSync('analytics/index.html','utf8').matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
 const code=readFileSync('analytics/report.js','utf8').replace(/\}\)\(\);\s*$/,'globalThis.__testRender=render;})();');
 for(const absent of [['focus-tabs','data-limit'],['focus-tabs'],['data-limit'],[]]){
  const nodes=new Map(ids.filter(id=>!absent.includes(id)).map(id=>[id,new Node()]));nodes.get('scope').value='all';
  let requests=0;const context={document:{getElementById:id=>nodes.get(id)||null,createElement:()=>new Node(),querySelectorAll:()=>[]},localStorage:{getItem:()=>null},fetch:()=>{requests++;throw Error('No account request expected')}};
  runInNewContext(code,context);context.__testRender({summary:{visitors:2,visits:3,page_views:4,clicks:1},pages:[],clicks:[],surfaces:[],days:[],sources:[],worlds:[],extended:{sampled:true}});
  assert.equal(nodes.get('cards').children.length,9);assert.equal(nodes.get('site-tabs').children.length,6);assert.equal(nodes.get('world-breakdown').children.length,16);assert.equal(requests,0);
  if(nodes.has('focus-tabs'))assert.equal(nodes.get('focus-tabs').children.length,4);
  if(nodes.has('data-limit'))assert.equal(nodes.get('data-limit').hidden,false);
 }
});


test('photo displays use static IDs only, preserve test flag and respect optout, DNT and GPC',async()=>{
 const b=browser();await tick();b.context.location=new URL('https://ola-hq.github.io/ola-hq/our-polaroid-project/');
 b.events['ola:photo-view']({detail:{photoId:'scan_01',collectionId:'favorites',caption:'NEVER_SEND_THIS'}});await tick();let e=b.requests.at(-1).events[0];assert.equal(e.event_name,'photo_view');assert.equal(e.target,'button:photo:favorites');assert.equal(e.label,'scan_01');assert(!JSON.stringify(b.requests).includes('NEVER_SEND_THIS'));
 const before=b.requests.length;for(const detail of [{photoId:'https://private.invalid/x',collectionId:'favorites'},{photoId:'scan_01',collectionId:'Name / private text'}])b.events['ola:photo-view']({detail});await tick();assert.equal(b.requests.length,before);
 b.storage.set('olaAnalyticsDisabled','true');b.events['ola:photo-view']({detail:{photoId:'scan_01',collectionId:'favorites'}});await tick();assert.equal(b.requests.length,before);
 for(const privacy of ['doNotTrack','globalPrivacyControl']){const f=browser();await tick();const n=f.requests.length;f.context.location=new URL('https://ola-hq.github.io/ola-hq/our-polaroid-project/');f.context.navigator[privacy]=privacy==='globalPrivacyControl'?true:'1';f.events['ola:photo-view']({detail:{photoId:'scan_01',collectionId:'favorites'}});await tick();assert.equal(f.requests.length,n);}
 const t=browser({saved:{olaAnalyticsTest:'true'}});await tick();t.context.location=new URL('https://ola-hq.github.io/ola-hq/our-polaroid-project/');t.events['ola:photo-view']({detail:{photoId:'scan_01',collectionId:'favorites'}});await tick();assert.equal(t.requests.at(-1).events[0].is_test,true);
});
test('photo collector rejects URL/caption identifiers and unrelated surfaces; supplied owner category never enters stored rows',async()=>{
 const s=server();const event={...sample(),event_name:'photo_view',path:'/ola-hq/our-polaroid-project/',target:'button:photo:favorites',label:'scan_01',traffic_category:'owner'};
 assert.equal((await s.request({action:'collect',events:[event]})).status,200);assert.equal(s.inserted.length,1);assert(!('traffic_category' in s.inserted[0]));
 for(const extra of [{label:'A name and caption'},{target:'https://public.invalid/photo.jpg'},{path:'/ola-hq/la-ola-cinema-club/'}])assert.equal((await s.request({action:'collect',events:[{...event,...extra}]})).status,400);
 assert.equal(s.inserted.length,1);
});
import './photo-view.test.mjs';
import './photo-view-projection.test.mjs';

// Execute focused project-report regression cases in the existing analytics CI suite.
import './analytics-report.test.mjs';


test('canonical Polaroid document aliases produce the same safe photo event path as legacy documents',async()=>{
 const b=browser();await tick();b.context.location=new URL('https://ola-hq.github.io/ola-hq/our-polaroid-wave/events/lib-2026/?private=omit');b.events['ola:photo-view']({detail:{photoId:'frame-01',collectionId:'lib-2026'}});await tick();const e=b.requests.at(-1).events[0];assert.equal(e.event_name,'photo_view');assert.equal(e.path,'/ola-hq/our-polaroid-project/events/lib-2026/');assert(!JSON.stringify(e).includes('private'));
});

test('AYYBO collector accepts only its own canonical namespace and never serves reports to the portal',async()=>{
 const s=server(),origin='https://wheres-ayybo.ola-hq.chatgpt.site';
 const e={...sample(),path:'/ola-hq/gdb-tracker/rooms.html'};
 let r=await s.request({action:'collect',events:[e]},{origin});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),origin);assert.equal(s.inserted.at(-1).path,e.path);
 assert.equal((await s.request({action:'collect',events:[sample()]},{origin})).status,400);
 assert.equal((await s.request({action:'report'},{origin,'x-loda-moderator-token':'a'.repeat(64)})).status,403);
 assert.equal((await s.request({action:'collect',events:[e]},{origin:origin+'.evil.invalid'})).status,403);
});

// The scoped runtime is part of the required collector regression job.
import './gdb-engagement.test.mjs';

 test('managed rooms redirects and room tabs keep canonical identities without collecting queries',async()=>{
  for(const route of ['rooms','rooms.html']){
   const b=browser({url:'https://wheres-ayybo.ola-hq.chatgpt.site/'+route+'?room=view&email=PRIVATE'});await tick();assert.equal(b.requests[0].events[0].path,'/ola-hq/gdb-tracker/rooms.html#room/view');
   b.context.location=new URL('https://wheres-ayybo.ola-hq.chatgpt.site/'+route+'?room=listen&listen=sets&email=PRIVATE');b.events['ola:gdb-route']();await tick();assert.equal(b.requests.at(-1).events[0].path,'/ola-hq/gdb-tracker/rooms.html#room/listen/sets');assert(!JSON.stringify(b.requests).includes('PRIVATE'));
  }
 });

 test('bound AYYBO custom hosts keep the same namespace, privacy and report boundaries',async()=>{
  for(const origin of ['https://wheresayybo.ola-hq.com','https://wheres-ayybo.ola-hq.com']){
   const b=browser({url:origin+'/rooms?room=listen&listen=sets&email=PRIVATE'});await tick();assert.equal(b.requests[0].events[0].path,'/ola-hq/gdb-tracker/rooms.html#room/listen/sets');assert(!JSON.stringify(b.requests).includes('PRIVATE'));
   assert.equal(browser({url:origin+'/',dnt:'1'}).storage.size,0);assert.equal(browser({url:origin+'/',saved:{olaAnalyticsDisabled:'true'}}).requests.length,0);
   const s=server(),e={...sample(),path:'/ola-hq/gdb-tracker/rooms.html#room/view'};
   assert.equal((await s.request({action:'collect',events:[e]},{origin})).status,200);
   assert.equal((await s.request({action:'collect',events:[sample()]},{origin})).status,400);
   assert.equal((await s.request({action:'report'},{origin,'x-loda-moderator-token':'a'.repeat(64)})).status,403);
   assert.equal((await s.request({action:'collect',events:[e]},{origin:origin+'.evil.invalid'})).status,403);
   assert.equal(browser({url:origin+'.evil.invalid/'}).storage.size,0);
  }
 });
