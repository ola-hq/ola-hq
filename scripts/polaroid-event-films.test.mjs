import test from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const source=readFileSync('our-polaroid-project/events/event-films.js','utf8');
const {resolveEventFilm,createFilmPlayer,bindFilmPlayback}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const library='https://example.test/ola-hq/our-polaroid-project/films/';
const sample={slug:'europe-2024',title:'Europe · Summer 2024',src:'media/europe-2024.mp4?v=portrait57',poster:'media/europe-2024.jpg?v=portrait57'};
test('event films resolve only explicit public film files, with no arbitrary origin or traversal',()=>{
 assert.equal(resolveEventFilm(sample,library).src,library+sample.src);
 for(const src of ['https://other.test/media/a.mp4','javascript:alert(1)','../private.mp4','media/../private.mp4','media/a%2fprivate.mp4','media/a.mp4?token=secret','media/a.mp4#fragment'])assert.equal(resolveEventFilm({...sample,src},library),null,src);
 assert.equal(resolveEventFilm({...sample,poster:'media/a.svg'},library),null);
 assert.equal(resolveEventFilm({...sample,slug:undefined},library),null);
 assert.equal(resolveEventFilm({...sample,title:''},library),null);
});
test('existing guest-safe wedding film is the sole exact external-media exception',()=>{
 const prefix='https://loda-wedding-media.jonathanmlizardi.workers.dev/events/la-ola-de-amor-2026/film/la-ola-de-amor-wedding-film-guest-safe-review-v1';
 const entry={slug:'la-ola-de-amor-2026',title:'La Ola de Amor',src:prefix+'.mp4',poster:prefix+'-poster.jpg'};
 assert.equal(resolveEventFilm(entry,library).relocatedExistingFilm,true);
 assert.equal(resolveEventFilm({...entry,src:prefix+'-original.mp4'},library),null);
 assert.equal(resolveEventFilm({...entry,poster:prefix+'-private.jpg'},library),null);
});
class Element {constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};}append(...nodes){this.children.push(...nodes);}setAttribute(k,v){this.attributes[k]=v;}}
test('both event player positions use accessible native controls and never autoplay or eagerly preload',()=>{
 const doc={createElement:t=>new Element(t)},film=resolveEventFilm(sample,library);
 for(const cover of [true,false]){const figure=createFilmPlayer(doc,film,cover),video=figure.children[0];assert.equal(video.tagName,'VIDEO');assert.equal(video.controls,true);assert.equal(video.playsInline,true);assert.equal(video.preload,'none');assert.equal(video.autoplay,undefined);assert.equal(video.width,720);assert.equal(video.height,1280);assert.match(video.attributes['aria-label'],/Europe/);assert.equal(video.children[0].src,film.src);assert.equal(video.children[1].href,film.src);assert.equal(figure.children[1].tagName,'FIGCAPTION');}
});
function target(){const listeners=new Map();return{listeners,addEventListener(n,f){listeners.set(n,f)},removeEventListener(n){listeners.delete(n)},emit(n,event={}){listeners.get(n)?.(event)}};}
test('top/bottom films are mutually exclusive and pause on leaving, including after a cached return',()=>{
 const a={tagName:'VIDEO',paused:0,pause(){this.paused++}},b={...a,paused:0},doc=target(),win=target();doc.querySelectorAll=()=>[a,b];doc.hidden=false;
 const destroy=bindFilmPlayback(doc,win);doc.emit('play',{target:a});assert.equal(a.paused,0);assert.equal(b.paused,1);
 win.emit('pagehide');assert.equal(a.paused,1);assert.equal(b.paused,2);
 // Browser bfcache keeps the document: the play listener must still work after pagehide.
 doc.emit('play',{target:b});assert.equal(a.paused,2);assert.equal(b.paused,2);
 doc.hidden=true;doc.emit('visibilitychange');assert.equal(a.paused,3);assert.equal(b.paused,3);
 win.location={hash:'#photo=one'};win.emit('hashchange');assert.equal(a.paused,4);assert.equal(b.paused,4);
 destroy();assert.equal(doc.listeners.size,0);assert.equal(win.listeners.size,0);
});
test('event-film registry exposes only existing approved galleries and real public media',()=>{
 const catalog=JSON.parse(readFileSync('data/events/index.json')),registry=JSON.parse(readFileSync('our-polaroid-project/events/event-films.json'));
 for(const [id,entry] of Object.entries(registry.events)){assert.ok(catalog.events.some(e=>e.id===id&&e.publicationStatus==='approved'),id);assert.ok(resolveEventFilm(entry,library),id);if(entry.src.startsWith('media/'))for(const path of [entry.src,entry.poster])assert.ok(existsSync('our-polaroid-project/films/'+path.split('?')[0]),path);}
});
test('every leaf event entrance loads the Polaroid-only film enhancement without changing shared gallery code',()=>{
 const catalog=JSON.parse(readFileSync('data/events/index.json'));
 for(const event of catalog.events){const page=readFileSync(`our-polaroid-project/events/${event.id}/index.html`,'utf8');assert.equal((page.match(/event-films\.js\?v=memory60/g)||[]).length,1,event.id);assert.equal((page.match(/event-films\.css\?v=event58/g)||[]).length,1,event.id);}
 assert.match(source,/oldCover\.replaceWith\(top\)/);assert.match(source,/cover\.removeAttribute\('aria-hidden'\)/);assert.match(source,/if \(!film\) return/);
});

test('curated immersive and fallback photo entry pause films before document capture can stop propagation, without hash navigation',async()=>{
 const win=target(),doc=target(),a={pauseCount:0,pause(){this.pauseCount++}},b={...a,pauseCount:0};
 const image={src:'https://example.test/frame.jpg'},link={dataset:{photo:'L26-093',group:'lib-2026'},isConnected:true,querySelector:()=>image};
 let opened=0,stopped=false;
 doc.querySelectorAll=selector=>selector==='video'?[a,b]:[link];doc.querySelector=()=>({textContent:'LIB 2026'});win.location={hash:''};
 const cleanup=bindFilmPlayback(doc,win);
 const original=readFileSync('our-polaroid-project/events/curated-memory.js','utf8');
 const program=original.replace(/^import[^\n]+\n/,'const createPolaroidMemoryViewer=async()=>({open(){recordOpen()},destroy(){}});\n');
 vm.runInNewContext(program,{document:doc,addEventListener(){},recordOpen:()=>opened++},{filename:'actual-curated-memory.js'});
 // Mirror real event propagation: window capture precedes document capture. The real curated handler changes no hash.
 const event={target:{closest:()=>link},button:0,preventDefault(){this.defaultPrevented=true},stopImmediatePropagation(){stopped=true}};
 win.emit('click',event);assert.equal(a.pauseCount,1);assert.equal(b.pauseCount,1);doc.emit('click',event);
 await new Promise(resolve=>setImmediate(resolve));assert.equal(stopped,true);assert.equal(opened,1);assert.equal(win.location.hash,'');
 // The same ancestor match pauses a fallback click without requiring the immersive viewer or any hash handler.
 win.emit('click',{target:{closest:()=>link},button:0});assert.equal(a.pauseCount,2);assert.equal(b.pauseCount,2);
 win.emit('click',{target:{closest:()=>null},button:0});assert.equal(a.pauseCount,2);
 win.emit('click',{target:{closest:()=>link},button:0,ctrlKey:true});assert.equal(a.pauseCount,2);
 cleanup();assert.equal(win.listeners.has('click'),false);
});
