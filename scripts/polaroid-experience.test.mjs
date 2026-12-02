import './polaroid-evo.test.mjs';
import './polaroid-favorites.test.mjs';
import test from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PolaroidCardViewer} from '../our-polaroid-project/memory-viewer.js';
// Reuse the existing native-touch DOM fixture without importing/rerunning Cinema's tests.
const fixture=readFileSync('scripts/cinema-living.test.mjs','utf8');
const {environment}=new Function(fixture.slice(fixture.indexOf('class Element{'),fixture.indexOf("test('shared Cinema/Polaroid"))+';return {environment};')();
const point=(x,y,id=1,time=1000)=>({clientX:x,clientY:y,pointerId:id,timeStamp:time,pointerType:'native-touch',target:undefined,preventDefault(){}});
const flush=()=>new Promise(setImmediate);
function viewer(options={}){environment();const v=new PolaroidCardViewer({immersive:true,physicalCard:true,paperBack:false,sound:false,...options});v.stage.getBoundingClientRect=()=>({left:0,right:400,top:0,width:400,height:600});v.open([{id:'a',src:'a.jpg'},{id:'b',src:'b.jpg'},{id:'c',src:'c.jpg'}],1);return v;}
function cleanup(v){v.destroy();delete globalThis.document;delete globalThis.matchMedia;}
test('slow left and right stage-edge drags commit before leaving the screen, and terminal release cannot repeat',async()=>{
 for(const [x,delta]of [[18,1],[382,-1]]){const v=viewer();try{const nav=[];v.onNavigate=item=>nav.push(item.id);v.down({...point(200,300),target:v.image});v.drag(point(x,300,1,2000));assert.equal(v.pointers.size,0);assert.ok(v.consumedPointers.has(1));v.up(point(x,300,1,2100),true);await flush();assert.equal(v.index,1+delta);assert.equal(nav.length,1);assert.equal(v.panX,0);assert.equal(v.scale,1);}finally{cleanup(v);}}
});
test('zoomed and rotated cards still commit screen-space edges, while multitouch and canceled releases never browse',async()=>{
 let v=viewer();try{v.zoom(2);v.rotate(90);v.down({...point(200,300),target:v.image});v.drag(point(18,300,1,2000));await flush();assert.equal(v.index,2);}finally{cleanup(v);}
 v=viewer();try{v.down({...point(200,300),target:v.image});v.down({...point(220,300,2),target:v.image});v.drag(point(18,300,1,2000));v.up(point(18,300,1,2100),true);v.up(point(220,300,2,2100),true);await flush();assert.equal(v.index,1);v.down({...point(200,300),target:v.image});v.up(point(18,300,1,2500),false);await flush();assert.equal(v.index,1);}finally{cleanup(v);}
});
test('native touch listeners consume an accepted edge stroke exactly once',async()=>{const v=viewer();try{const touch=x=>({identifier:4,clientX:x,clientY:300,target:v.image});v.stage.emit('touchstart',{changedTouches:[touch(200)],timeStamp:1000});v.stage.emit('touchmove',{changedTouches:[touch(18)],timeStamp:2000});v.stage.emit('touchend',{changedTouches:[touch(18)],timeStamp:2200});await flush();assert.equal(v.index,2);assert.equal(v.pointers.size,0);assert.equal(v.consumedPointers.size,0);}finally{cleanup(v);}});
test('bounded event collections keep their endpoints and explicit quality removals stay absent',async()=>{const v=viewer({loop:false});try{v.index=0;v.show();v.down({...point(200,300),target:v.image});v.drag(point(382,300,1,2000));v.up(point(382,300,1,2100),true);await flush();assert.equal(v.index,0);}finally{cleanup(v);}const c=JSON.parse(readFileSync('our-polaroid-project/evo/collection.json'));assert.equal(c.photos.length,553);assert.equal(c.photos.some(p=>p.id==='EVO-037b352d274d'),false);});

// Exercise the actual room load/close functions with delayed native metadata events.
test('closing or replacing a film cancels its pending resume even when the same URL reopens',()=>{
 const source=readFileSync('our-polaroid-project/film-room.js','utf8');
 const functions=['clearResume','load','finish'].map(name=>source.split('\n').find(line=>line.startsWith('function '+name+'('))).join('\n');
 const exercise=new Function('URL',`
  const listeners=new Set();let resumeMetadata=null;
  const video={src:'',currentTime:0,duration:100,poster:'',pause(){},load(){},setAttribute(){},removeAttribute(){this.src='';},addEventListener(type,fn){listeners.add(fn);},removeEventListener(type,fn){listeners.delete(fn);}};
  const identity=src=>new URL(src,'https://example.test/').pathname;
  const title={},position={},previous={},next={},status={},document={documentElement:{style:{}}};
  const stopMotion=()=>{},notify=()=>{};
  let items=[{src:'https://example.test/a.mp4',title:'A'}],index=0,turn=1,busy=false,gesture=null,oldOverflow='',opener=null;
  ${functions}
  load(items[0],20);const obsolete=[...listeners][0];finish();video.currentTime=0;load(items[0],0);obsolete();for(const fn of [...listeners])fn();
  const afterCloseReopen={time:video.currentTime,pending:listeners.size};
  load(items[0],20);const replaced=[...listeners][0];load(items[0],5);replaced();for(const fn of [...listeners])fn();
  return {afterCloseReopen,afterReplacement:{time:video.currentTime,pending:listeners.size}};
 `);
 assert.deepEqual(exercise(URL),{afterCloseReopen:{time:0,pending:0},afterReplacement:{time:5,pending:0}});
});

test('decorative portal query and redirect-safe frame marker each suppress the whole intro and replay mount',async()=>{
 const source=readFileSync('our-polaroid-project/intro.js','utf8').replace("new URL('./',import.meta.url)","new URL('https://example.test/our-polaroid-project/')");
 for(const [query,marker,expected]of [['?olaPortalPreview=1',false,0],['',true,0],['',false,1]]){
  const created=[];let playCalls=0,storageReads=0;
  class Element{constructor(tag){this.tagName=tag;this.open=false;this.hidden=false;this.children=[];this.isConnected=true;}append(...n){this.children.push(...n);}querySelector(){return null;}setAttribute(){}removeAttribute(){}addEventListener(){}showModal(){this.open=true;}close(){this.open=false;}focus(){}pause(){}load(){}play(){playCalls++;return Promise.reject(Error('autoplay denied'));}}
  const main=new Element('main'),hero=new Element('div');
  const document={body:new Element('body'),activeElement:new Element('a'),hidden:false,querySelector(s){if(s==='main')return main;if(s==='.hero>div')return hero;if(s==='dialog[open]')return created.find(n=>n.tagName==='dialog'&&n.open)||null;return null;},createElement(tag){const n=new Element(tag);created.push(n);return n;},addEventListener(){}};
  vm.runInNewContext(source,{URL,document,location:{href:'https://example.test/our-polaroid-project/'+query,hash:''},window:{frameElement:marker?{dataset:{olaPortalPreview:'true'}}:null,addEventListener(){}},localStorage:{getItem(){storageReads++;return null;},setItem(){}},navigator:{connection:{saveData:false}},matchMedia:()=>({matches:false,addEventListener(){}}),MutationObserver:class{observe(){}},setTimeout:()=>1,clearTimeout(){}});
  await Promise.resolve();assert.equal(created.filter(n=>n.tagName==='dialog'&&n.open).length,expected);assert.equal(hero.children.length,expected);assert.equal(playCalls,expected);if(!expected)assert.equal(storageReads,0);
 }
});
