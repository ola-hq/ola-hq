import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {filterPhotos,mediaURL} from '../our-polaroid-project/evo/evo-model.js';
const data=JSON.parse(readFileSync('our-polaroid-project/evo/collection.json','utf8'));
const catalog=JSON.parse(readFileSync('data/events/index.json','utf8'));
const loose=JSON.parse(readFileSync('data/events/loose-frames.json','utf8')).events[0];

test('EVO contains only the final curated set, unique IDs and existing local media with qualified camera dates',()=>{
 assert.equal(data.photos.length,553);assert.equal(new Set(data.photos.map(p=>p.id)).size,553);assert.equal(data.moments.length,16);assert.equal(data.moments.reduce((n,m)=>n+m.count,0),553);
 assert.doesNotMatch(JSON.stringify(data),/\/Users\/|Desktop|Downloads|sourceSHA|sha256|google\.com|cameraDateRaw|GPS/);
 for(const p of data.photos){assert.ok(data.moments.some(m=>m.id===p.moment));assert.match(p.date,/^Camera recorded \d{1,2} [A-Z][a-z]+ 202[45]$/);assert.ok(p.width<=1280&&p.height<=1280);for(const path of [p.src,p.thumbnail])assert.ok(existsSync('our-polaroid-project/evo/'+path));}
});
test('moment, year and search filters combine without changing source order or leaking other moments',()=>{
 const before=JSON.stringify(data);assert.equal(filterPhotos(data.photos,{moment:'friendsmas-dec27'}).length,data.moments.find(m=>m.id==='friendsmas-dec27').count);
 assert.ok(filterPhotos(data.photos,{year:'2024'}).every(p=>p.year===2024));assert.ok(filterPhotos(data.photos,{query:'VEGAS',year:'2024'}).every(p=>p.moment==='vegas-2024'));assert.equal(filterPhotos(data.photos,{year:'2025',query:'Vegas'}).length,0);assert.equal(filterPhotos(data.photos,{moment:'not-published'}).length,0);assert.equal(JSON.stringify(data),before);
});
test('EVO media resolver refuses outside origins, sibling collections and unsupported media names',()=>{
 const base='https://example.test/ola-hq/our-polaroid-project/evo/';assert.equal(mediaURL(data.photos[0].src,base),base+data.photos[0].src);
 for(const path of ['https://other.test/photos/evo-123456abcdef.jpg','../photos/evo-123456abcdef.jpg','javascript:alert(1)','photos/private.jpg','photos/evo-123456abcdef.jpg/../../../../private.json'])assert.throws(()=>mediaURL(path,base));
});
test('December27 and December28 remain one moment with their individual camera records',()=>{
 const p=filterPhotos(data.photos,{moment:'friendsmas-dec27'});assert.ok(p.some(p=>p.date.includes('27 December')));assert.ok(p.some(p=>p.date.includes('28 December')));assert.equal(new Set(p.map(p=>p.moment)).size,1);
});
test('Loose Frames extends one existing collection, keeps owner rejections out and qualifies source-label dates',()=>{
 assert.equal(catalog.events.find(e=>e.id==='loose-frames').manifest,'data/events/loose-frames.json');assert.equal(loose.photos.length,66);assert.equal(catalog.events.find(e=>e.id==='loose-frames').photoCount,66);assert.equal(new Set(loose.photos.map(p=>p.id)).size,66);
 const added=loose.photos.slice(20);assert.equal(added.length,46);for(const p of added){assert.equal(p.publicationStatus,'approved');assert.ok(p.story&&p.date&&p.category);assert.match(p.date,/\((?:album|folder) label\)$/);assert.ok(existsSync(p.display));}
 assert.equal(added.filter(p=>p.moment==='Guadalajara · Summer 2022').length,12);assert.equal(added.filter(p=>p.moment==='Oliver Heldens').length,2);assert.equal(added.some(p=>p.caption.includes('Coachella')),false);
 assert.equal(catalog.archivePublication.photoCount,catalog.events.reduce((n,e)=>n+(e.photoCount??e.photos.length),0));assert.equal(catalog.events.length,72);
});
test('new entrance keeps atmosphere, progressive loading, native controls and Polaroid-only viewer integration',()=>{
 const html=readFileSync('our-polaroid-project/evo/index.html','utf8'),js=readFileSync('our-polaroid-project/evo/evo.js','utf8'),css=readFileSync('our-polaroid-project/evo/evo.css','utf8');assert.match(html,/opw-space-page/);assert.match(html,/space-background\.js\?v=20261126-space47/);assert.match(js,/createPolaroidMemoryViewer/);assert.match(js,/image.loading='lazy'/);assert.match(js,/shown\+=96/);assert.match(js,/pagehide/);assert.match(css,/repeat\(4,minmax\(0,1fr\)\)/);assert.match(css,/prefers-reduced-motion/);assert.doesNotMatch(html,/<iframe|autoplay/);
});

test('event details use explicit photo metadata first and label collection dates without inventing capture days',async()=>{
 const {eventMemoryPhotos}=await import('../our-polaroid-project/events/memory-gallery.js');
 const resolve=p=>new URL(p,'https://example.test/ola-hq/').href;
 const context={dateLabel:'Labelled 2023 · edition/date unconfirmed',location:'Public collection location',description:'Recorded collection story',privateStory:'NEVER EXPOSE'};
 const photos=[{id:'one',caption:'One',display:'one.jpg',download:'one.jpg',originalFilename:'img20261130_123456.jpg'},{id:'two',caption:'Two',display:'two.jpg',download:'two.jpg',date:'Camera recorded 14 December 2024',location:'Specific location',story:'Specific story'}];
 const p=eventMemoryPhotos(photos,resolve,context);assert.equal(p[0].date,'Collection date: Labelled 2023 · edition/date unconfirmed');assert.equal(p[0].location,'Public collection location');assert.equal(p[0].story,'Recorded collection story');assert.equal(p[1].date,photos[1].date);assert.equal(p[1].location,photos[1].location);assert.equal(p[1].story,photos[1].story);assert.doesNotMatch(JSON.stringify(p),/NEVER EXPOSE|Camera recorded 30 November/);
});

// Exercise the shipped page module through its actual event handlers, with only
// the DOM, network response and shared viewer boundary substituted.
async function pageHarness({deferViewer=false}={}){
 const vm=await import('node:vm'),events=new Map(),controls=new Map(),calls={open:[],destroy:0,close:0};
 const node=()=>({classList:{toggle(){}},value:'',dataset:{},children:[],hidden:false,handlers:new Map(),setAttribute(k,v){this[k]=v;},append(...items){this.children.push(...items);},replaceChildren(fragment){this.children=[...fragment.children];},addEventListener(k,fn){this.handlers.set(k,fn);}});
 for(const id of ['moment','year','find','wall','more','empty','total','group-back','group-details','group-title','group-date','group-count'])controls.set(id,node());const form=node();
 const location=new URL('https://example.test/ola-hq/our-polaroid-project/evo/');location.assign=value=>{location.href=value;};
 let complete;const ready=new Promise(resolve=>{complete=resolve;}),view={open(photos,index,opener,context){calls.open.push({photos,index,context});return true;},close(){calls.close++;},destroy(){calls.destroy++;}};
 if(!deferViewer)complete(view);
 const document={activeElement:null,getElementById:id=>controls.get(id),querySelector:()=>form,createElement:()=>node(),createDocumentFragment:()=>node()};
 let source=readFileSync('our-polaroid-project/evo/evo.js','utf8').replace(/^import .*;\n/gm,'').replaceAll('import.meta.url',JSON.stringify('https://example.test/ola-hq/our-polaroid-project/evo/evo.js'));
 const pending=vm.runInNewContext('(async()=>{'+source+'})()',{document,window:{addEventListener:(k,fn)=>events.set(k,fn)},location,history:{state:null,replaceState:(a,b,url)=>{location.href=new URL(url,location).href;}},URL,URLSearchParams,filterPhotos,mediaURL,createPolaroidMemoryViewer:()=>ready,fetch:async()=>({ok:true,json:async()=>data}),queueMicrotask});await pending;
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 return {controls,form,calls,location,flush,complete:()=>complete(view),event:k=>events.get(k)?.(),change:async(id,value)=>{controls.get(id).value=value;controls.get(id).handlers.get(id==='find'?'input':'change')?.();await flush();},open:async()=>{const button=controls.get('wall').children[0];controls.get('wall').handlers.get('click')({target:{closest:()=>button}});await flush();}};
}
test('EVO opens as sixteen meaningful group cards, year filters groups, and reset returns to all groups',async()=>{
 const p=await pageHarness();assert.equal(p.controls.get('wall').children.length,16);assert.match(p.controls.get('total').textContent,/16 moments/);
 await p.change('moment','vegas-2024');assert.equal(p.controls.get('wall').children.length,25);assert.match(p.location.search,/vegas-2024/);
 await p.change('year','2025');assert.equal(p.controls.get('wall').children.length,0);let prevented=false;p.form.handlers.get('reset')({preventDefault(){prevented=true;}});await p.flush();assert.equal(prevented,true);assert.equal(p.location.search,'');assert.equal(p.controls.get('wall').children.length,16);assert.match(p.controls.get('total').textContent,/553 photographs/);
});
test('late viewer load cannot reopen a photo after filters change and later opens use only the new filtered set',async()=>{
 const p=await pageHarness({deferViewer:true});await p.change('moment','everyday');await p.open();await p.change('moment','vegas-2024');p.complete();await p.flush();assert.equal(p.calls.open.length,0);await p.open();assert.equal(p.calls.open.length,1);assert.equal(p.calls.open[0].photos.length,25);assert.ok(p.calls.open[0].photos.every(photo=>photo.story==='Las Vegas · December 2024'));assert.match(p.location.hash,/^#photo=EVO-/);
});
test('a viewer resolving after pagehide is destroyed rather than reopening on a restored page',async()=>{
 const p=await pageHarness({deferViewer:true});await p.change('moment','everyday');await p.open();p.event('pagehide');p.event('pageshow');p.complete();await p.flush();assert.equal(p.calls.open.length,0);assert.ok(p.calls.destroy>=1);
});
