import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRecovery} from '../analytics/recovery/state-recovery.mjs';
import {LEGACY_ORIGIN,TARGET_ORIGIN} from '../analytics/recovery/domain-base.mjs';
const policy=JSON.parse(readFileSync(new URL('../analytics/recovery/public-state-policy.json',import.meta.url),'utf8'));
const original=readFileSync(new URL('../analytics/recovery/recovery-ui.mjs',import.meta.url),'utf8');
class Element{constructor(){this.disabled=true;this.textContent='';this.handlers={};this.files=[];}addEventListener(k,fn){this.handlers[k]=fn;}click(){this.clicked=true;}}
class FakeStorage{constructor(values={}){this.data=new Map(Object.entries(values));this.reads=[];this.writes=[];}getItem(k){this.reads.push(k);return this.data.get(k)??null;}setItem(k,v){this.writes.push(k);this.data.set(k,v);}removeItem(k){this.writes.push(k);this.data.delete(k);}}
async function launch(origin,pathname,storage){
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id)},requests=[],downloads=[];
 class LocalURL extends URL{static createObjectURL(blob){downloads.push(blob);return 'blob:synthetic';}static revokeObjectURL(){}}
 const context={createRecovery,LEGACY_ORIGIN,TARGET_ORIGIN,document:{getElementById:get,createElement:()=>new Element()},location:{origin,pathname},localStorage:storage,navigator:{globalPrivacyControl:false,doNotTrack:'0'},URL:LocalURL,Blob,Date,JSON,setTimeout:()=>0,
 fetch:async(url,options)=>{assert.equal(url,'./public-state-policy.json');assert.equal(options.credentials,'omit');requests.push(url);return {ok:true,json:async()=>policy};}};
 const code=original.replace(/^import[^\n]*\n/gm,'');await runInNewContext('(async()=>{'+code+'})()',context);
 return {nodes,get,requests,downloads};
}
test('unsupported/local preview reads no storage and makes no policy/account request',async()=>{
 const storage=new FakeStorage(),ui=await launch('http://localhost:8000','/recovery.html',storage);assert.equal(storage.reads.length,0);assert.equal(storage.writes.length,0);assert.equal(ui.requests.length,0);assert.equal(ui.get('export').disabled,true);await ui.get('export').handlers.click();assert.equal(storage.reads.length,0);
});
test('old-origin UI reads only after explicit download click, no state writes/account request',async()=>{
 const keys=createRecovery(policy).keys,storage=new FakeStorage({[keys.optout]:'true',[keys.orbit]:JSON.stringify({radians:26,seconds:86}),secret:'NEVER-EXPORTED'});
 const ui=await launch(LEGACY_ORIGIN,'/ola-hq/analytics/recovery/',storage);assert.equal(storage.reads.length,0);assert.equal(ui.get('export').disabled,false);await ui.get('export').handlers.click();assert.equal(ui.downloads.length,1);assert.equal(storage.writes.length,0);assert.deepEqual(storage.reads,Object.values(keys));assert(!(await ui.downloads[0].text()).includes('NEVER-EXPORTED'));assert.equal(ui.requests.length,1);
});
test('target UI previews selected file without writing, then writes only on confirmation',async()=>{
 const api=createRecovery(policy),source=new FakeStorage({[api.keys.cinema]:JSON.stringify([policy.cinemaIds[0]])});
 const file=api.exportState(source,LEGACY_ORIGIN,'2026-12-05T20:00:00Z').file;
 const target=new FakeStorage(),ui=await launch(TARGET_ORIGIN,'/analytics/recovery/',target);assert.equal(target.reads.length,0);assert.equal(target.writes.length,0);
 ui.get('file').files=[{size:1000,text:async()=>JSON.stringify(file)}];await ui.get('file').handlers.change();assert.equal(target.writes.length,0);assert.equal(ui.get('import').disabled,false);
 await ui.get('import').handlers.click();assert.deepEqual(target.writes,[api.keys.cinema]);assert.equal(ui.get('import').disabled,true);assert.equal(ui.requests.length,1);
});
test('choices-and-labels backup is explicit click only, local file, pending contents omitted and store untouched',async()=>{
 const api=createRecovery(policy),src=policy.photoPaths[0],shelf={photos:[{key:src,id:'source-display-id',src,title:'Original label',alt:'Original alt',collection:'Original collection',fields:{story:'Original display story'},savedAt:'2026-12-05T20:00:00Z'}],pending:[{requestId:'NEVER-EXPORT-PENDING',name:'NEVER-EXPORT-NAME'}]};
 const storage=new FakeStorage({[api.keys.polaroid]:JSON.stringify(shelf),'our-polaroid-wave:favorite-profile:v1':'NEVER-EXPORT-PROFILE'}),before=JSON.stringify([...storage.data]);
 const ui=await launch(LEGACY_ORIGIN,'/ola-hq/analytics/recovery/',storage);assert.equal(storage.reads.length,0);assert.equal(ui.downloads.length,0);assert.equal(ui.get('backup').disabled,false);
 await ui.get('backup').handlers.click();assert.deepEqual(storage.reads,Object.values(api.keys));assert.equal(storage.writes.length,0);assert.equal(JSON.stringify([...storage.data]),before);assert.equal(ui.downloads.length,1);
 const raw=await ui.downloads[0].text(),backup=JSON.parse(raw);assert(!raw.includes('NEVER-EXPORT'));assert.equal(backup.omissions.polaroid_pending_entries,1);assert.deepEqual(JSON.parse(backup.values[api.keys.polaroid]),{photos:shelf.photos,pending:[]});assert.equal(ui.requests.length,1);assert(ui.get('status').textContent.includes('not a byte-exact'));
});
