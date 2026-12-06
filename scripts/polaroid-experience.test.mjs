import './polaroid-intro.test.mjs';
import './polaroid-ocean.test.mjs';
import './polaroid-visitors.test.mjs';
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

test('closing or replacing a film cancels queued same-URL metadata restoration',async()=>{
 const {FilmPlayback}=await import('../our-polaroid-project/film-playback.js');const listeners=new Set();const video={currentTime:0,duration:100,readyState:0,pause(){},load(){},removeAttribute(){this.src='';},addEventListener(t,f){listeners.add(f);},removeEventListener(t,f){listeners.delete(f);}};const playback=new FilmPlayback(video);
 playback.load('a',20);const old=[...listeners][0];playback.close();playback.load('a',0);old();assert.equal(video.currentTime,0);assert.equal(listeners.size,0);
 playback.load('a',20);const old2=[...listeners][0];playback.load('a',5);old2();for(const f of [...listeners])f();assert.equal(video.currentTime,5);assert.equal(listeners.size,0);
});
test('decorative portal query and redirect-safe frame marker each suppress the whole intro and replay mount',async()=>{
 const source=readFileSync('our-polaroid-project/intro.js','utf8').replace("new URL('./',import.meta.url)","new URL('https://example.test/our-polaroid-project/')");
 for(const [query,marker,expected]of [['?olaPortalPreview=1',false,0],['',true,0],['',false,1]]){
  const created=[];let playCalls=0,storageReads=0;
  class Element{constructor(tag){this.tagName=tag;this.open=false;this.hidden=false;this.children=[];this.isConnected=true;this.style={};this.classList={add(){},remove(){}};}append(...n){this.children.push(...n);}querySelector(){return null;}setAttribute(){}removeAttribute(){}addEventListener(){}showModal(){this.open=true;}close(){this.open=false;}focus(){}pause(){}load(){}play(){playCalls++;return Promise.reject(Error('autoplay denied'));}}
  const main=new Element('main'),hero=new Element('div');
  const document={body:new Element('body'),activeElement:new Element('a'),hidden:false,querySelector(s){if(s==='main')return main;if(s==='.hero>div')return hero;if(s==='dialog[open]')return created.find(n=>n.tagName==='dialog'&&n.open)||null;return null;},createElement(tag){const n=new Element(tag);created.push(n);return n;},addEventListener(){}};
  vm.runInNewContext(source,{URL,document,location:{href:'https://example.test/our-polaroid-project/'+query,hash:''},window:{frameElement:marker?{dataset:{olaPortalPreview:'true'}}:null,addEventListener(){}},localStorage:{getItem(){storageReads++;return null;},setItem(){}},navigator:{connection:{saveData:false}},matchMedia:()=>({matches:false,addEventListener(){}}),MutationObserver:class{observe(){}},setTimeout:()=>1,clearTimeout(){}});
  await Promise.resolve();assert.equal(created.filter(n=>n.tagName==='dialog'&&n.open).length,expected);assert.equal(hero.children.length,expected);assert.equal(playCalls,expected);if(!expected)assert.equal(storageReads,0);
 }
});
test('film card can shrink below full size, pinch and twist, and close without keeping media loaded',async()=>{
 const {CardViewer}=await import('../assets/ola-worlds/card-viewer.js');const {FilmPlayback}=await import('../our-polaroid-project/film-playback.js');const doc=environment(),create=doc.createElement;
 doc.createElement=tag=>{const n=create(tag);n.classList={add(){}};n.getAttribute=k=>n.attributes[k]??null;n.removeAttribute=k=>{delete n.attributes[k];if(k==='src')n.src='';};if(tag==='video'){n.readyState=0;n.currentTime=0;n.duration=60;n.paused=true;n.pause=()=>{n.paused=true;};n.play=()=>{n.paused=false;return Promise.resolve();};n.load=()=>{n.readyState=0;};}return n;};
 const source=readFileSync('our-polaroid-project/film-room.js','utf8');const body=source.slice(source.indexOf('class FilmCardRoom'),source.indexOf('async function open('));
 const element=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const FilmRoom=new Function('PolaroidCardViewer','CardViewer','element','mountPolaroidRoom','attachVoyage','FilmPlayback','prepareFilmSource','releaseFilmSource','resumeFilmSource','cancelFilmPlay','return '+body)(PolaroidCardViewer,CardViewer,element,()=>({roomVisibility(){}}),()=>()=>{},FilmPlayback,()=>Promise.resolve('standard'),()=>{},()=>{},()=>{});
 const v=new FilmRoom();try{v.stage.getBoundingClientRect=()=>({left:0,right:400,top:0,width:400,height:600});await v.openFilms([{src:'poster.jpg',video:'a.mp4',title:'A'},{src:'b.jpg',video:'b.mp4',title:'B'}],0,null,0);v.zoom(.45);assert.equal(v.scale,.45);v.down({...point(150,300),target:v.image});v.down({...point(250,300,2),target:v.image});v.drag(point(200,330,2,2000));assert.ok(v.scale<.45);assert.ok(v.rotZ>20);assert.equal(v.index,0);v.up(point(150,300,1,2100),true);v.up(point(200,330,2,2100),true);v.close();assert.equal(v.video.paused,true);assert.equal(v.video.src,'');}finally{cleanup(v);}
});
test('higher-detail loader skips ordinary films, cancels stale imports and falls back safely on fatal stream failure',async()=>{
 const {FilmPlayback}=await import('../our-polaroid-project/film-playback.js');const {prepareFilmSource,releaseFilmSource}=await import('../our-polaroid-project/film-source.js');const prior=globalThis.location;globalThis.location={href:'https://example.test/our-polaroid-project/films/',origin:'https://example.test'};
 const make=()=>{const listeners=new Map();return{dataset:{},currentTime:0,readyState:0,duration:60,paused:true,canPlayType:()=>'',pause(){this.paused=true;},play(){this.paused=false;return Promise.resolve();},load(){this.readyState=0;},removeAttribute(){this.src='';},addEventListener(t,f){const set=listeners.get(t)||new Set();set.add(f);listeners.set(t,set);},removeEventListener(t,f){listeners.get(t)?.delete(f);},emit(t){for(const f of [...(listeners.get(t)||[])])f();}};};
 try{let imported=0;const v=make(),p=new FilmPlayback(v),url='https://example.test/our-polaroid-project/films/media/the-long-show-clean.mp4';assert.equal(await prepareFilmSource(v,'https://example.test/other.mp4',p,()=>{imported++;}), 'standard');assert.equal(imported,0);
 let resolve;const pending=prepareFilmSource(v,url,p,()=>new Promise(r=>resolve=r));releaseFilmSource(v);resolve({default:class{static isSupported(){throw Error('stale import ran');}}});assert.equal(await pending,'cancelled');
 let hls;class Hls{static Events={MEDIA_ATTACHED:'attached',MANIFEST_PARSED:'parsed',ERROR:'error'};static isSupported(){return true;}constructor(){hls=this;this.events={};}on(t,f){this.events[t]=f;}attachMedia(){this.events.attached();}loadSource(){this.events.parsed();}destroy(){this.destroyed=true;}}
 assert.equal(await prepareFilmSource(v,url,p,()=>Promise.resolve({default:Hls})),'higher-detail-hls');v.currentTime=12;v.paused=false;hls.events.error(null,{fatal:true});assert.equal(v.src,url);assert.equal(v.dataset.streamMode,'standard-fallback');v.emit('loadedmetadata');assert.equal(v.currentTime,12);assert.equal(hls.destroyed,true);releaseFilmSource(v);
 const native=make();native.canPlayType=()=> 'maybe';const np=new FilmPlayback(native);assert.equal(await prepareFilmSource(native,url,np),'higher-detail');native.currentTime=8;native.emit('error');assert.equal(native.src,url);native.emit('loadedmetadata');assert.equal(native.currentTime,8);releaseFilmSource(native);
 }finally{globalThis.location=prior;}
});

test('opening a card or leaving cancels delayed inline playback before it can pause the room',async()=>{const {requestFilmPlay,cancelFilmPlay}=await import('../our-polaroid-project/film-play-request.js');let resolve,plays=0;const v={isConnected:true,play(){plays++;return Promise.resolve();}},ready=new Promise(r=>resolve=r);const pending=requestFilmPlay(v,ready);cancelFilmPlay(v);resolve();assert.equal(await pending,false);assert.equal(plays,0);assert.equal(await requestFilmPlay(v,Promise.resolve()),true);assert.equal(plays,1);});

test('overlapping first film-room openers both await shared styles and only the latest opens',async()=>{
 const source=readFileSync('our-polaroid-project/film-room.js','utf8');const open=source.split('\n').find(line=>line.startsWith('async function open(original,'));assert.ok(open);
 const result=await vm.runInNewContext(`(async()=>{
  let stylesReady=false,resolveStyles;const styleGate=new Promise(resolve=>resolveStyles=resolve),opens=[];
  let opening=0,room,roomReady,disposed=false;const ROOT=new URL('https://example.test/our-polaroid-project/');
  const identity=src=>new URL(src,ROOT).pathname,library=async()=>[{video:'https://example.test/film.mp4',src:'poster.jpg',title:'Film'}];
  const cancelFilmPlay=()=>{},pauseFilmSource=()=>{},element=()=>({});const document={head:{append(){}},querySelector(){return null;}};
  const stylesheetReady=()=>styleGate;class FilmCardRoom{constructor(){this.dialog={open:false};}destroy(){}openFilms(_items,_index,opener){opens.push({stylesReady,opener:opener.id});this.dialog.open=true;}}
  const original={dataset:{filmSource:'https://example.test/film.mp4'},poster:'poster.jpg',currentTime:0,getAttribute(){return 'Film';},pause(){}};
  ${open}
  const first=open(original,{id:'old'});await Promise.resolve();const second=open(original,{id:'new'});await Promise.resolve();
  const before=opens.length;stylesReady=true;resolveStyles();await Promise.all([first,second]);return {before,opens};
 })()`,{URL});
 assert.equal(result.before,0);assert.equal(result.opens.length,1);assert.equal(result.opens[0].stylesReady,true);assert.equal(result.opens[0].opener,'new');
});
