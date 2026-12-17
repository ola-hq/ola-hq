import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {webcrypto,createHash} from 'node:crypto';
const root=new URL('../',import.meta.url), file='scripts/supabase/ola-analytics/index.ts';
const after=readFileSync(new URL(file,root),'utf8');
const ORIGINS=['https://ola-hq.github.io','https://ola-hq.com'],TOKEN='a'.repeat(64),P='/ola-hq/la-ola-cinema-club/';
const row=(id,event_name='page_view',extra={})=>({visitor_id:id,session_id:'session-'+id,event_name,path:P+'reviews/',occurred_at:'2026-12-08T06:01:00Z',mode:'browser',surface:'hq_site',target:'button:open',label:'cinema:open',referrer_host:'',...extra});
function server(rows,source=after,{rpcError=false,detailError=false}={}){
 let handler;const operations=[];const hash=createHash('sha256').update(TOKEN).digest('hex');
 const rpcData={summary:{visitors:71,visits:72,page_views:73,clicks:74},days:[{day:'rpc-sentinel',views:73}],tracking_started:'2026-10-01T00:00:00Z',pages:[],clicks:[],sources:[],surfaces:[]};
 class Query{
  constructor(table){this.table=table;this.filters=[];this.max=Infinity;operations.push({table});}
  select(){return this} eq(k,v){this.filters.push([k,v]);return this} gte(){return this} order(){return this} limit(n){this.max=n;return this} like(k,p){this.prefix=[k,p.slice(0,-1)];return this} or(){this.photoPaths=true;return this}
  async maybeSingle(){return {data:this.filters.some(([k,v])=>k==='token_hash'&&v===hash)&&this.filters.some(([k,v])=>k==='is_active'&&v===true)?{id:'synthetic-owner'}:null,error:null}}
  then(resolve){const selected=rows.filter(x=>(!this.photoPaths||['/ola-hq/our-polaroid-project/','/ola-hq/our-polaroid-wave/'].some(p=>x.path.startsWith(p)))&&(!this.prefix||String(x[this.prefix[0]]).startsWith(this.prefix[1]))&&this.filters.every(([k,v])=>k==='is_test'?v===false&&!x.is_test:x[k]===v)).slice(0,this.max);return Promise.resolve({data:selected,error:detailError?{message:'SYNTHETIC_INTERNAL_DB_ERROR'}:null}).then(resolve)}
 }
 const db={from:t=>new Query(t),rpc:async(name,args)=>{operations.push({rpc:name,args});return {data:rpcData,error:rpcError?{message:'SYNTHETIC_INTERNAL_RPC_ERROR'}:null}}};
 runInNewContext(stripTypeScriptTypes(source.replace(/^import[^\n]+\n/,'')),{createClient:()=>db,Deno:{env:{get:()=>''},serve:h=>handler=h},Response,Date,JSON,Array,Number,Intl,crypto:webcrypto,TextEncoder,fetch:()=>{throw Error('NETWORK_FORBIDDEN')}});
 const request=(scope='cinema',origin=ORIGINS[1],token=TOKEN,audience)=>handler(new Request('https://offline.invalid/',{method:'POST',headers:{origin,'content-type':'application/json',...(token?{'x-loda-moderator-token':token}:{})},body:JSON.stringify({action:'report',scope,days:90,...(audience?{audience}:{})})}));
 return {request,operations,rpcData};
}
test('project summary and world visitor/session counts use page views, retaining all event and install counts',async()=>{
 const rows=[row('page'),row('engagement','engagement',{mode:'standalone'}),row('install','app_install'),row('click','click')];
 const d=await (await server(rows).request()).json();assert.equal(d.summary.visitors,1);assert.equal(d.summary.visits,1);assert.equal(d.summary.installed_app_visits,0);assert.equal(d.summary.observed_installs,1);assert.equal(d.summary.clicks,1);const w=d.worlds.find(x=>x.id==='cinema');assert.equal(w.events,4);assert.equal(w.visitors,1);assert.equal(w.sessions,1);
});
test('app visitors and standalone visits require an app page view, not engagement alone',async()=>{
 const d=await (await server([row('app','page_view',{surface:'hq_app',path:'/ola-hq/app/',mode:'standalone'}),row('only-engagement','engagement',{surface:'hq_app',path:'/ola-hq/app/',mode:'standalone'})]).request('hq_app')).json();assert.equal(d.summary.app_visitors,1);assert.equal(d.summary.installed_app_visits,1);
});
test('daily project groups use Mexico City midnight, chronological order and page-view visitor definitions',async()=>{
 const rows=[row('new','page_view',{occurred_at:'2026-12-08T06:01:00Z'}),row('early','page_view',{occurred_at:'2026-12-08T05:59:00Z'}),row('only-click','click',{occurred_at:'2026-12-08T05:59:00Z'})];
 const d=await (await server(rows).request()).json();assert.deepEqual(d.days,[{day:'2026-12-07',visitors:1,views:1,clicks:1},{day:'2026-12-08',visitors:1,views:1,clicks:0}]);
});
test('daily chart retains every populated day in a 90-day window rather than a top-50 chart',async()=>{
 const rows=Array.from({length:90},(_,i)=>row('v'+i,'page_view',{occurred_at:new Date(Date.UTC(2026,8,10+i,12)).toISOString()}));const d=await (await server(rows).request()).json();assert.equal(d.days.length,90);
});
test('same destination clicks retain independent source path and static label groups; referrers use page views',async()=>{
 const rows=[row('a','click',{path:P+'a/',label:'first'}),row('a','click',{path:P+'b/',label:'first'}),row('a','click',{path:P+'b/',label:'second'}),row('a','page_view',{referrer_host:'source.invalid'}),row('b','engagement',{referrer_host:'source.invalid'})];
 const d=await (await server(rows).request()).json();assert.equal(d.clicks.length,3);assert(d.clicks.every(x=>x.clicks===1));assert.deepEqual(d.sources,[{referrer_host:'source.invalid',visitors:1}]);
});
test('all-scope RPC aggregates remain authoritative; detail cap and scoped first-event meaning are explicit',async()=>{
 const h=server([row('one')]);const all=await (await h.request('all')).json();assert.deepEqual(all.summary,h.rpcData.summary);assert.deepEqual(all.days,h.rpcData.days);assert.equal(all.report_metadata.summary_basis,'rpc_period');assert.equal(all.report_metadata.tracking_started_is_window,false);
 const capped=await (await server(Array.from({length:10000},(_,i)=>row('private-id-'+i))).request()).json();assert.equal(capped.extended.sampled,true);assert.equal(capped.report_metadata.detail_limit_reached,true);assert.equal(capped.report_metadata.tracking_started_is_window,true);assert.equal(capped.report_metadata.detail_limit,10000);assert(!JSON.stringify(capped).includes('private-id-'));assert(!JSON.stringify(capped).includes('session-private-id-'));assert(!('online_now' in capped));
});
test('both exact origins retain request-local CORS/no-store, while foreign origins and invalid hosts stay denied',async()=>{
 for(const origin of ORIGINS){const h=server([]);let r=await h.request('cinema',origin,'');assert.equal(r.status,401);assert.equal(h.operations.length,0);r=await h.request('cinema',origin,'b'.repeat(64));assert.equal(r.status,401);assert(!h.operations.some(x=>x.rpc));r=await h.request('cinema',origin);assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),origin);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('vary'),'Origin');assert.equal(r.headers.get('access-control-allow-credentials'),null)}
 const h=server([]);assert.equal((await h.request('cinema','https://ola-hq.com.evil.invalid')).status,403);assert.equal(h.operations.length,0);
});
test('RPC or extended-schema errors fail closed without returning internal errors or any report data',async()=>{
 for(const options of [{rpcError:true},{detailError:true}]){const r=await server([row('private-id')],after,options).request();assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:'REPORT_UNAVAILABLE'})}
});
test('frontend labels the scoped earliest row as loaded-period activity, not lifetime tracking start',async()=>{
 const code=readFileSync(new URL('analytics/report.js',root),'utf8');
 class Element{constructor(){this.children=[];this.listeners={};this.hidden=false;this.value='';this.textContent='';this.attrs={};this.scrollHeight=0}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.listeners[k]=v}}
 const nodes=new Map(),by=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id)};by('scope').value='cinema';by('days').value='7';by('host').value='Jon';by('password').value='synthetic-only-not-a-credential';
 let response=await (await server([row('fixture')]).request()).json();let requests=0;
 runInNewContext(code,{document:{getElementById:by,createElement:()=>new Element(),querySelectorAll:()=>[]},crypto:webcrypto,TextEncoder,Uint8Array,localStorage:{getItem:()=>null,setItem(){},removeItem(){}},fetch:async()=>{requests++;return {ok:true,json:async()=>structuredClone(response)}}});
 assert.equal(requests,0);await by('login-form').listeners.submit({preventDefault(){}});assert.match(by('started').textContent,/Earliest activity in the loaded report period/);assert.doesNotMatch(by('started').textContent,/First recorded visit/);assert.equal(by('password').value,'');
 response={...response,tracking_started:null};by('refresh').listeners.click();await new Promise(r=>setImmediate(r));assert.equal(by('started').textContent,'No visits recorded in this report period.');by('lock').listeners.click();assert.equal(by('report').hidden,true);assert.equal(by('login').hidden,false);
});


test('audience filtering is applied in the private query before the detail cap and preserves full-period RPC aggregates',async()=>{
 const rows=[row('private-owner','page_view',{traffic_category:'owner'}),row('private-unknown','page_view',{traffic_category:'unclassified'})];
 const h=server(rows);const d=await(await h.request('polaroid',ORIGINS[1],TOKEN,'unclassified')).json();
 assert(h.operations.some(x=>x.table==='ola_analytics_classified_events'));const rpc=h.operations.find(x=>x.rpc);assert.equal(rpc.rpc,'ola_analytics_audience_report');assert.equal(rpc.args.report_audience,'unclassified');assert.equal(rpc.args.report_scope,'polaroid');assert.deepEqual(d.summary,h.rpcData.summary);assert.equal(d.report_metadata.summary_basis,'rpc_period');assert.equal(d.report_metadata.audience,'unclassified');assert(!JSON.stringify(d).includes('private-owner'));
 const denied=server(rows);assert.equal((await denied.request('all',ORIGINS[1],'','owner')).status,401);assert.equal(denied.operations.length,0);
});
test('this-browser identification is local, explicit, preserves exclusion and creates no ID or network request',()=>{
 const code=readFileSync(new URL('analytics/report.js',root),'utf8');
 class Element{constructor(){this.listeners={};this.children=[];this.value='unclassified';this.textContent=''}addEventListener(k,fn){this.listeners[k]=fn}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}setAttribute(){}}
 const nodes=new Map(),by=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id)};
 const id='12345678-1234-4234-8234-123456789012',storage=new Map([['olaAnalyticsVisitor',JSON.stringify(id)],['olaAnalyticsDisabled','true']]);let writes=0,requests=0;
 runInNewContext(code,{document:{getElementById:by,querySelectorAll:()=>[]},localStorage:{getItem:k=>storage.get(k)||null,setItem(){writes++},removeItem(){writes++}},fetch(){requests++}});
 assert.equal(by('browser-identity').textContent,'');by('identify-browser').listeners.click();assert(by('browser-identity').textContent.includes(id));assert.equal(by('exclude').checked,true);assert.equal(requests,0);assert.equal(writes,0);
 storage.delete('olaAnalyticsVisitor');by('identify-browser').listeners.click();assert.match(by('browser-identity').textContent,/Nothing was created or sent/);assert.equal(writes,0);
});

test('invalid audience/scope cannot silently widen a filtered report',async()=>{
 const h=server([]);let r=await h.request('all',ORIGINS[1],TOKEN,'invalid');assert.equal(r.status,400);assert.deepEqual(await r.json(),{error:'INVALID_AUDIENCE'});assert(!h.operations.some(x=>x.rpc));
 const s=server([]);r=await s.request('invalid-scope',ORIGINS[1],TOKEN,'unclassified');assert.equal(r.status,400);assert.deepEqual(await r.json(),{error:'INVALID_SCOPE'});assert(!s.operations.some(x=>x.rpc));
});
test('the top-100 photo-pair boundary is disclosed independently of the extended detail cap',async()=>{
 const h=server([]);h.rpcData.photos=Array.from({length:100},(_,i)=>({photo_id:'static-'+i,collection_id:'button:photo:favorites',views:1,browser_reach:1}));
 const d=await(await h.request('polaroid',ORIGINS[1],TOKEN,'unclassified')).json();assert.equal(d.photos.length,100);assert.equal(d.report_metadata.photo_rows_limit_reached,true);assert.equal(d.report_metadata.detail_limit_reached,false);assert.deepEqual(d.summary,h.rpcData.summary);
});

test('GDB report includes University and tracker in both audience modes, and never double-counts section/media time as page active time',async()=>{
 const rows=[row('a','page_view',{path:'/ola-hq/gdb-university/'}),row('b','page_view',{path:'/ola-hq/gdb-tracker/rooms.html'}),row('a','engagement',{path:'/ola-hq/gdb-university/',label:'active_seconds',duration_seconds:15}),row('a','engagement',{path:'/ola-hq/gdb-tracker/rooms.html',label:'gdb:media_watch',duration_seconds:15}),row('a','engagement',{path:'/ola-hq/gdb-tracker/rooms.html',label:'gdb:section_time',duration_seconds:15}),row('c')];
 for(const audience of [undefined,'all']){const d=await(await server(rows).request('gdb',ORIGINS[1],TOKEN,audience)).json();assert.equal(d.summary.page_views,2);assert.equal(d.extended.active_seconds,15);assert.equal(d.report_metadata.summary_basis,'newest_detail_window_page_views')}
});
