import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createFavoriteStore,favoriteKey,FAVORITES_KEY,PROFILE_KEY} from '../our-polaroid-project/favorites-model.js';
const base='https://ola-hq.github.io/ola-hq/our-polaroid-project/';
const photo={id:'frame-a',src:base+'assets/test.jpg?v=1',title:'A real memory',collection:'An evening',fields:{date:'Collection year: 2024'}};
function store(){const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};let n=0;return{data,storage,f:createFavoriteStore({storage,base,uuid:()=>`00000000-0000-4000-8000-${String(++n).padStart(12,'0')}`})};}
test('one photograph is saved once across cache queries and reload, and removing it persists without erasing old feedback drafts',()=>{
 const {data,storage,f}=store();data.set('our-polaroid-wave:feedback:v1:photo:a','retained note');assert.equal(f.set(photo,true),true);assert.equal(f.set({...photo,src:photo.src.replace('v=1','v=2')},true),false);assert.equal(f.list().length,1);const reload=createFavoriteStore({storage,base});assert.equal(reload.has(photo),true);assert.equal(reload.list()[0].fields.date,'Collection year: 2024');assert.equal(f.set(photo,false),true);assert.equal(reload.list().length,0);assert.equal(data.get('our-polaroid-wave:feedback:v1:photo:a'),'retained note');
});
test('private storage is read without generating an identity; consent is separate and names are optional/self-reported',()=>{
 const {data,f}=store();assert.equal(f.profile(),null);assert.deepEqual(f.list(),[]);assert.equal(data.size,0);const p=f.consent('  A friend  ');assert.equal(p.name,'A friend');assert.equal(p.consentVersion,1);assert.equal(f.profile().visitor,p.visitor);assert.ok(data.has(PROFILE_KEY));assert.equal(f.consent('').visitor,p.visitor);assert.equal(f.profile().name,'');
});
test('local persistence failure never claims success and corrupt data is retained instead of reset',()=>{
 const f=createFavoriteStore({base,storage:{getItem:()=>null,setItem(){throw Error('full')}}});assert.throws(()=>f.set(photo,true));assert.throws(()=>f.consent('name'));const {f:g,data}=store();data.set(FAVORITES_KEY,'broken json');assert.throws(()=>g.set(photo,true));assert.equal(data.get(FAVORITES_KEY),'broken json');
});
test('queued latest state survives a stale in-flight acknowledgement, and stores no visitor fingerprint or private draft',()=>{
 const {f,data}=store();f.set({...photo,privateNote:'do not store'},true);const first=f.pending()[0].requestId;f.set(photo,false);assert.equal(f.pending().length,1);f.acknowledge(first);assert.equal(f.pending().length,1);assert.equal(f.pending()[0].favorite,false);f.acknowledge(f.pending()[0].requestId);assert.equal(f.pending().length,0);assert.doesNotMatch(data.get(FAVORITES_KEY),/privateNote|userAgent|email|ipAddress|do not store/);
});
test('favorites reject off-site and executable URLs and retain only same-world image paths',()=>{
 for(const src of ['javascript:alert(1)','https://other.example/a.jpg',base+'../la-ola-de-amor/a.jpg',base+'thing.html','data:image/png,x'])assert.equal(favoriteKey(src,base),null,src);assert.equal(favoriteKey(photo.src+'#x',base),'/ola-hq/our-polaroid-project/assets/test.jpg');
});
test('actual Polaroid upward action captures the current photo once, keeps the existing return motion, and busy/multitouch gestures save nothing',async()=>{
 const source=readFileSync('our-polaroid-project/memory-viewer.js','utf8'),classText=source.slice(source.indexOf('export class PolaroidCardViewer'),source.indexOf('// Public photographs')).replace('export class','class').replaceAll('import.meta.url',JSON.stringify(base+'memory-viewer.js'));const saved=[],motions=[];
 const node=()=>({setAttribute(){},append(){},dataset:{}});const context={document:{createElement:node},favorites:()=>({has:()=>false}),saveFavorite:async(item,value)=>{saved.push({item,value});return{saved:true,synced:true}},watchFavorites:()=>()=>{},PolaroidTrackpad:class{cancel(){}destroy(){}},CardViewer:class{constructor(){this.items=[{id:'a',src:photo.src},{id:'b',src:photo.src}];this.index=0;this.tools=node();this.dialog={...node(),open:true};this.pointers=new Map();}button(){return node()}async loft(options){motions.push(options)}destroy(){}},URL};
 vm.runInNewContext(classText+'; globalThis.Viewer=PolaroidCardViewer;',context);const v=new context.Viewer({});await v.loft();assert.equal(saved.length,1);assert.equal(saved[0].item.id,'a');assert.equal(saved[0].value,true);assert.equal(motions.length,1);assert.equal(motions[0].playMotion,true);v.turning=true;await v.loft();v.turning=false;v.pointers.set(1,{});await v.loft();assert.equal(saved.length,1);
});
test('backend validator requires explicit consent and valid photo, identity and idempotency inputs; no public read action exists',()=>{
 const source=readFileSync('scripts/supabase/polaroid-favorites/index.ts','utf8'),validator=source.match(/export function validFavorite\(body:any\)\{(.+)\}\n/)[1];const uuid='00000000-0000-4000-8000-000000000001',valid=vm.runInNewContext('(body)=>{'+validator+'}',{uuid:/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i});const data={action:'favorite',visitor:uuid,requestId:uuid,photo:'our-polaroid-project/assets/a.jpg',favorite:true,name:'',consentVersion:1};assert.equal(valid(data),true);for(const patch of [{action:'list'},{consentVersion:0},{photo:'our-polaroid-project/../private/a.jpg'},{visitor:'friend'},{requestId:''},{favorite:'yes'},{name:'x'.repeat(61)},{name:'bad\nname'}])assert.equal(valid({...data,...patch}),false);assert.match(source,/req.headers.get\('origin'\)!==SITE/);
});
test('actual sync sends nothing before consent or from previews, and a valid receipt is required before dropping a queued save',async()=>{
 const names=['window','localStorage','location','navigator','fetch'],old=Object.fromEntries(names.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));const {storage}=store();let calls=0,valid=false;
 try{
  Object.defineProperty(globalThis,'window',{configurable:true,value:new EventTarget()});Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});Object.defineProperty(globalThis,'location',{configurable:true,value:{hostname:'ola-hq.github.io',href:base}});Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});Object.defineProperty(globalThis,'fetch',{configurable:true,value:async()=>{calls++;return{ok:true,json:async()=>valid?{saved:true,favorite:true}:{saved:false}};}});
  const source=readFileSync('our-polaroid-project/favorites.js','utf8').replace("'./favorites-model.js?v=favorites61'",JSON.stringify(new URL('../our-polaroid-project/favorites-model.js',import.meta.url).href)).replace("const ROOT=new URL('./',import.meta.url);",'const ROOT=new URL('+JSON.stringify(base)+');');const module=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  const f=module.favorites();f.set(photo,true);assert.equal(await module.syncFavorites(),false);assert.equal(calls,0);f.consent('');location.hostname='127.0.0.1';assert.equal(await module.syncFavorites(),false);assert.equal(calls,0);location.hostname='ola-hq.github.io';location.href=base+'?olaPortalPreview=1';assert.equal(await module.syncFavorites(),false);assert.equal(calls,0);location.href=base;await module.syncFavorites();assert.equal(calls,1);assert.equal(f.pending().length,1);valid=true;assert.equal(await module.syncFavorites(),true);assert.equal(f.pending().length,0);
 }finally{for(const n of names)if(old[n])Object.defineProperty(globalThis,n,old[n]);else delete globalThis[n];}
});
