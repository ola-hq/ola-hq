import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';
import {createPlayMeter} from '../assets/wave26/play-meter.js';
import {validTotals,automaticPlaysAllowed,initTrackEngagement} from '../assets/wave26/engagement.js';
import {chooseAlbum,filterFilms} from '../assets/wave26/library.js';
import {catalog} from '../assets/wave26/catalog.js';
const audible={playing:true,waiting:false,seeking:false,muted:false,volume:.65,error:'',ready:4,rate:1};
function advance(m,from,to,start=0,extra={}){for(let t=from;t<=to;t++)m.sample({...audible,...extra,time:t},start+(t-from)*1000);return m.state();}
test('A meaningful play needs thirty seconds of audible time and distinct audio',()=>{const m=createPlayMeter(300);assert(!advance(m,0,29).qualified);assert(advance(m,30,31,30000).qualified);});
test('Pause, muted playback, buffering, failure and interrupted clock gaps earn no credit',()=>{for(const state of [{playing:false},{muted:true},{volume:0},{waiting:true},{ready:2},{seeking:true},{error:'decode'}]){const m=createPlayMeter(300);assert.equal(advance(m,0,35,0,state).seconds,0);}const m=createPlayMeter(300);m.sample({...audible,time:0},0);assert.equal(m.sample({...audible,time:30},30000).seconds,0);});
test('Seek jumps do not turn progress or elapsed paused time into plays',()=>{const m=createPlayMeter(300);advance(m,0,10);m.sample({...audible,time:250,seeking:true},11000);m.sample({...audible,time:250,playing:false},21000);assert(!m.state().qualified);advance(m,250,270,22000);assert(m.state().qualified);assert(m.state().heard<=30.01);});
test('Repeated short loops and duplicate samples do not accumulate distinct heard content',()=>{const m=createPlayMeter(300);let now=0;for(let i=0;i<25;i++)for(const time of [0,1,2])m.sample({...audible,time},now+=1000);assert(m.state().seconds>=30);assert.equal(m.state().heard,2);assert(!m.state().qualified);m.sample({...audible,time:2},now);assert(!m.state().qualified);});
test('Fast tempo still needs wall time, while short recordings use half their duration',()=>{const fast=createPlayMeter(300);for(let i=0;i<=20;i++)fast.sample({...audible,rate:1.5,time:i*1.5},i*1000);assert(!fast.state().qualified);const short=createPlayMeter(20);assert(advance(short,0,10).qualified);});
test('Only real nonnegative shared totals and mutually exclusive choices render',()=>{assert(validTotals({likes:0,dislikes:0,plays:0,mine:null}));for(const r of [{likes:-1,dislikes:0,plays:0,mine:null},{likes:0,dislikes:0,plays:'1',mine:null},{likes:0,dislikes:0,plays:0,mine:2}])assert(!validTotals(r));});
function server(){let handler;const calls=[];const code=stripTypeScriptTypes(readFileSync('scripts/supabase/wave26-engagement/index.ts','utf8').replace(/^import[^\n]+\n/,''));runInNewContext(code,{createClient:()=>({async rpc(name,args){calls.push({name,args});return {data:name==='wave26_summary'?{}:{qualified:true,totals:{}}};}}),Deno:{env:{get:()=> 'test-only-secret'},serve:f=>handler=f},Response,Date,crypto:webcrypto,TextEncoder,JSON});return{calls,request:(body,headers={})=>handler(new Request('https://example.invalid',{method:'POST',headers:{origin:'https://ola-hq.github.io','content-type':'application/json','user-agent':'Mozilla/5.0',...headers},body:JSON.stringify(body)}))};}
test('The gateway rejects wrong origins, bad inputs, automation and forged elapsed seconds',async()=>{const s=server(),base={action:'qualify',track:'they-used-to-be-thoughts-94d1d3c6',voter:webcrypto.randomUUID(),listen:webcrypto.randomUUID(),seconds:30};assert.equal((await s.request(base,{origin:'https://bad.example'})).status,403);for(const x of [{voter:'bad'},{seconds:'30'},{seconds:-1},{seconds:7201},{listen:'bad'},{track:'../private'},{action:'react',reaction:2},{website:'spam'}])assert.equal((await s.request({...base,...x})).status,400);assert.equal((await s.request(base,{'user-agent':'HeadlessChrome'})).status,400);assert.equal(s.calls.length,0);});
test('Only keyed visitor/source hashes reach SQL; summary and mutation use separate RPCs',async()=>{const s=server(),voter=webcrypto.randomUUID(),track='they-used-to-be-thoughts-94d1d3c6';assert.equal((await s.request({action:'summary',tracks:[track],voter})).status,200);assert.equal((await s.request({action:'react',track,voter,reaction:1},{'x-forwarded-for':'192.0.2.22'})).status,200);assert.equal(s.calls[0].name,'wave26_summary');assert.equal(s.calls[1].name,'wave26_respond');assert.match(s.calls[1].args.p_voter,/^[a-f0-9]{64}$/);assert.match(s.calls[1].args.p_source,/^[a-f0-9]{64}$/);assert(!JSON.stringify(s.calls).includes(voter));assert(!JSON.stringify(s.calls).includes('192.0.2.22'));});

test('Play counting respects site opt-out, browser privacy signals and unavailable storage',()=>{const source='('+automaticPlaysAllowed.toString()+')()',base={localStorage:{getItem:()=>null},navigator:{},window:{}};assert.equal(runInNewContext(source,base),true);for(const context of [{...base,localStorage:{getItem:()=> 'true'}},{...base,navigator:{doNotTrack:'1'}},{...base,window:{doNotTrack:'1'}},{...base,navigator:{globalPrivacyControl:true}},{...base,localStorage:{getItem(){throw Error('unavailable')}}}])assert.equal(runInNewContext(source,context),false);});

test('Surprise me selects a playable preset, avoids the current album and handles an empty shelf',()=>{
 const albums=catalog.presets.map(id=>catalog.albums.find(a=>a.id===id));
 for(const current of albums)for(const value of [0,.2,.5,.999999,1]){
  const picked=chooseAlbum(albums,current.title,()=>value);
  assert(albums.includes(picked));assert.notEqual(picked.id,current.id);assert(picked.trackEntries.every(e=>catalog.tracks.some(t=>t.id===e.recordingId)));
 }
 assert.equal(chooseAlbum([],''),null);assert.equal(chooseAlbum([albums[0]],albums[0].title),albums[0]);
});
test('Visual Vault filters finished films by type and title without losing accented titles',()=>{
 assert.equal(filterFilms(catalog.films).length,37);
 assert.equal(filterFilms(catalog.films,'song').length,26);
 assert.equal(filterFilms(catalog.films,'show').length,5);
 assert.equal(filterFilms(catalog.films,'moment').length,6);
 assert(filterFilms(catalog.films,'song','oui si yes').some(f=>f.title==='Oui Sí Yes'));
 assert.equal(filterFilms(catalog.films,'all','not an actual film title').length,0);
});
test('Reaction controls retain changeable shared choices without exposing numeric totals',async()=>{
 const events={},attrs=[{},{}],status={textContent:''},requests=[],storage=new Map();let mine=null;
 const buttons=[1,-1].map((n,i)=>({dataset:{trackReaction:String(n)},setAttribute:(k,v)=>attrs[i][k]=v,closest:()=>bar}));
 const bar={dataset:{trackEngagement:'test-song'},querySelectorAll:()=>buttons,querySelector:selector=>{assert.equal(selector,'[data-engagement-status]');return status},closest:()=>null};
 const context={location:{hostname:'ola-hq.github.io',origin:'https://ola-hq.github.io'},document:{querySelectorAll:()=>[bar],addEventListener:(name,handler)=>events[name]=handler},window:{addEventListener(){}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},crypto:webcrypto,Date,esc:s=>s,validUUID:x=>!!x,VISITOR:'test-visitor',COOLDOWN:1800000,automaticPlaysAllowed:()=>true,setInterval:()=>1,clearInterval(){},queueMicrotask(){},options:{session:{},tracks:[{id:'test-song',title:'A real recording'}],request:async body=>{requests.push(body);if(body.action==='react')mine=body.reaction;return {totals:{'test-song':{likes:mine===1?1:0,dislikes:mine===-1?1:0,plays:123,mine}}}}},validTotals};
 const ui=runInNewContext('('+initTrackEngagement.toString()+')(options)',context);
 const markup=ui.markup('test-song');assert(!markup.includes('data-reaction-count'));assert(!markup.includes('data-track-plays'));assert(!markup.includes('123'));assert(markup.includes('Like'));assert(markup.includes('Dislike'));
 await ui.refresh();
 for(const [index,expected] of [[0,'true'],[1,'true'],[1,'false']]){await events.click({target:{closest:()=>buttons[index]}});assert.equal(attrs[index]['aria-pressed'],expected);assert.equal(attrs[1-index]['aria-pressed'],'false');}
 assert.deepEqual(requests.filter(r=>r.action==='react').map(r=>r.reaction),[1,-1,null]);ui.dispose();
});
