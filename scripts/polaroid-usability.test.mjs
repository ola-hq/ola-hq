import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {targetHTML} from './frontend-domain-projection.mjs';
import {projectPolaroidHTML,canonicalDocument,projectPolaroidDocuments} from './polaroid-document-projection.mjs';
import {rapidShake,motionShake} from '../our-polaroid-project/polaroid-shake.js';
import {requestFilmPlay,cancelFilmPlay} from '../our-polaroid-project/film-play-request.js';
import {PolaroidCardViewer} from '../our-polaroid-project/memory-viewer.js';
const routes=JSON.parse(readFileSync('our-polaroid-project/document-routes.json'));
const read=p=>readFileSync(p,'utf8');
test('every new document keeps scripts, images and media on existing paths, while document anchors use the new name',()=>{
 for(const site of ['https://ola-hq.com/','https://ola-hq.github.io/ola-hq/'])for(const file of routes.documents){
  const html=projectPolaroidHTML(targetHTML(read('our-polaroid-project/'+file),site.includes('github.io')?'github-project':'custom-root'),file,site,routes),base=new URL(routes.canonical+file,site);
  assert.ok(!/<base\b/i.test(html));assert.match(html,/rel="canonical"/);
  for(const [,attr,value]of html.matchAll(/\b(src|poster|href)="([^"]+)"/g)){
   if(/^(?:data:|mailto:|tel:|javascript:)/.test(value))continue;
   const url=new URL(value,base);if(url.origin!==base.origin)continue;
   const prefix=new URL(site).pathname;if(!url.pathname.startsWith(prefix))continue;
   const path=decodeURI(url.pathname.slice(prefix.length));
   if(path.startsWith(routes.canonical)){const tail=path.slice(routes.canonical.length);assert.ok(routes.documents.includes(tail.endsWith('/')?tail+'index.html':tail||'index.html'),file+' invalid doc '+value);}
   else assert.ok(existsSync(path)||existsSync(path+'index.html'),file+' lost '+attr+' '+value);
  }
 }
});
test('old/new document mapping preserves query and fragment; assets, R2, lookalikes and unrelated worlds stay exact',()=>{
 const site='https://ola-hq.com/',base=site+routes.legacy+'events/day-trip-2022/';
 assert.equal(canonicalDocument('../lib-2026/?view=film#photo=abc',base,site,routes).href,site+routes.canonical+'events/lib-2026/?view=film#photo=abc');
 for(const value of [site+routes.legacy+'films/media/lib-2026.mp4?v=voyage63#t=2','https://media.ola-hq.com/site-media/v1/our-polaroid-project/films/media/lib-2026.mp4','https://example.test/our-polaroid-project/','https://ola-hq.com/la-ola-cinema-club/'])assert.equal(canonicalDocument(value,base,site,routes).href,value);
});
const line=(axis,step=55,dt=60)=>[0,1,0,1,0,1,0].map((n,i)=>({x:axis==='y'?0:n*step,y:axis==='x'?0:n*step,t:i*dt}));
test('rapid shake recognizes horizontal, vertical, diagonal and circular motion, rejecting normal gestures',()=>{
 for(const axis of ['x','y','xy'])assert.equal(rapidShake(line(axis)),true,axis);
 assert.equal(rapidShake(Array.from({length:13},(_,i)=>({x:40*Math.cos(i*Math.PI/6),y:40*Math.sin(i*Math.PI/6),t:i*35}))),true);
 for(const path of [line('x',4),line('y',55,400),Array.from({length:8},(_,i)=>({x:i*30,y:i*4,t:i*50})),[{x:0,y:0,t:0},{x:80,y:0,t:150},{x:0,y:0,t:300}]])assert.equal(rapidShake(path),false);
});
test('physical motion needs repeated acceleration changes; a single movement and missing sensors do nothing',()=>{
 let state;const feed=(x,t)=>{const result=motionShake(state,{acceleration:{x,y:0,z:0}},t);state=result.state;return result.shake;};
 assert.equal(feed(0,0),false);assert.equal(feed(20,100),false);assert.equal(feed(-20,200),false);assert.equal(feed(20,300),true);
 assert.equal(motionShake(null,{acceleration:null},0).shake,false);
});
test('manual Play requests activation immediately, retries a loading source once, and cancellation prevents deferred retry',async()=>{
 let ready,plays=0;const v={paused:true,isConnected:true,play(){plays++;if(plays===1)return Promise.reject(Error('loading'));this.paused=false;return Promise.resolve();}};
 const pending=requestFilmPlay(v,new Promise(r=>ready=r),()=>{},{directGesture:true});assert.equal(plays,1);ready();assert.equal(await pending,true);assert.equal(plays,2);
 plays=0;v.paused=true;const cancelled=requestFilmPlay(v,new Promise(r=>ready=r),()=>{},{directGesture:true});cancelFilmPlay(v);ready();assert.equal(await cancelled,false);assert.equal(plays,1);
});
const fixture=read('scripts/cinema-living.test.mjs');
const {environment}=new Function(fixture.slice(fixture.indexOf('class Element{'),fixture.indexOf("test('shared Cinema/Polaroid"))+';return {environment};')();
const point=(x,y,t=1000,id=1)=>({clientX:x,clientY:y,timeStamp:t,pointerId:id,pointerType:'native-touch',preventDefault(){}});
function viewer(){environment();const v=new PolaroidCardViewer({immersive:true,physicalCard:true,paperBack:false,sound:false});v.stage.getBoundingClientRect=()=>({left:0,right:400,top:0,width:400,height:600});v.open([{id:'a',src:'a.jpg'},{id:'b',src:'b.jpg'},{id:'c',src:'c.jpg'}],1);return v;}
test('actual Polaroid adapter randomizes once on release and never calls Favorite; cancel and multitouch are excluded',async()=>{
 for(const kind of ['release','cancel','multi']){const v=viewer();let saves=0;v.favorite=()=>{saves++;throw Error('shake wrote Favorite');};
 try{v.down({...point(200,300),target:v.image});if(kind==='multi')v.down({...point(210,300,1010,2),target:v.image});
 for(const p of line('y'))v.drag(point(200,300+p.y,1000+p.t));
 v.up(point(200,300,1400),kind!=='cancel');if(kind==='multi')v.up(point(210,300,1410,2),true);await new Promise(setImmediate);
 assert.equal(saves,0);assert.equal(v.index===1,kind!=='release');assert.ok(!v.randomizing);
 }finally{v.destroy();delete globalThis.document;delete globalThis.matchMedia;}}
});

test('portfolio remains a parseable classic script while resolving pictures from its physical script URL',()=>{new vm.Script(read('our-polaroid-project/portfolio.js'));});
test('a closed motion-permission session cannot enable itself after the same viewer reopens',async()=>{
 const v=viewer(),prior=globalThis.window;let resolve,adds=0;
 globalThis.window={DeviceMotionEvent:{requestPermission:()=>new Promise(r=>resolve=r)},addEventListener(){adds++;},removeEventListener(){}};
 try{const pending=v.enablePhoneShake();v.disablePhoneShake();v.dialog.open=false;v.dialog.open=true;resolve('granted');await pending;assert.equal(adds,0);assert.equal(v.motionEnabled,false);}
 finally{globalThis.window=prior;v.destroy();delete globalThis.document;delete globalThis.matchMedia;}
});

test('actual film-room source changes invalidate a pending manual Play before it can start the next film',async()=>{
 const source=read('our-polaroid-project/film-room.js'),body=source.slice(source.indexOf('class FilmCardRoom'),source.indexOf('async function open('));
 const Room=new Function('PolaroidCardViewer','requestFilmPlay','cancelFilmPlay','releaseFilmSource','prepareFilmSource','resumeFilmSource','return '+body)(class{show(){}},requestFilmPlay,cancelFilmPlay,()=>{},()=>Promise.resolve('standard'),()=>{});
 const room=Object.create(Room.prototype),plays=[];let resolve;
 room.dialog={open:true};room.video={src:'old.mp4',dataset:{},paused:true,readyState:0,isConnected:true,pause(){this.paused=true;},setAttribute(){},play(){plays.push(this.src);this.paused=false;return Promise.resolve();}};
 room.playback={load(src){room.video.src=src;room.video.paused=true;}};room.items=[{video:'new.mp4',src:'poster.jpg',title:'New'}];room.index=0;room.seek={};room.sourceReady=new Promise(r=>resolve=r);
 const pending=room.togglePlayback();assert.deepEqual(plays,['old.mp4']);room.show();resolve('cancelled');await pending;await Promise.resolve();assert.deepEqual(plays,['old.mp4']);
});

test('canonical metadata converges on directory URLs while standalone HTML shortcuts remain distinct',()=>{
 const site='https://ola-hq.com/';for(const file of ['index.html','events/day-trip-2022/index.html','about.html']){
 const html=projectPolaroidHTML(targetHTML(read('our-polaroid-project/'+file),'custom-root'),file,site,routes);
 const expected=new URL(routes.canonical+file.replace(/(?:^|\/)index\.html$/,m=>m.startsWith('/')?'/':''),site).href;
 assert.equal(html.match(/rel="canonical" href="([^"]+)"/)[1],expected);
 }
});

test('actual document projection gives legacy and new folder/headless documents the same canonical URL',()=>{
 const output=mkdtempSync(join(tmpdir(),'opw-documents-'));
 try{const limited={...routes,documents:['events/day-trip-2022/index.html','about.html']};mkdirSync(join(output,routes.legacy,'events/day-trip-2022'),{recursive:true});writeFileSync(join(output,routes.legacy,'document-routes.json'),JSON.stringify(limited));
 for(const file of limited.documents)writeFileSync(join(output,routes.legacy,file),targetHTML(read(routes.legacy+file),'custom-root'));
 projectPolaroidDocuments(output,'https://ola-hq.com/');
 for(const file of limited.documents){const old=read(join(output,routes.legacy,file)),next=read(join(output,routes.canonical,file)),pattern=/rel="canonical" href="([^"]+)"/;assert.ok(pattern.test(old));assert.equal(old.match(pattern)[1],next.match(pattern)[1]);}
 }finally{rmSync(output,{recursive:true,force:true});}
});

test('actual inline-video click shortcut yields to native fallback controls',()=>{
 const source=read('our-polaroid-project/film-room.js'),body=source.match(/const clickToPlay=(\(\)=>\{[^}]+\});/)[1];let plays=0;const v={controls:false},handler=new Function('v','play','return '+body)(v,{onclick(){plays++;}});
 handler();assert.equal(plays,1);v.controls=true;handler();assert.equal(plays,1);
});

test('native film-room controls keep their own touch/click/seek keys while Escape and Tab retain dialog behavior',()=>{
 const source=read('our-polaroid-project/film-room.js'),body=source.match(/function nativeFilmInput\(video,event\)\{[^\n]+\}/)[0],input=new Function(body+';return nativeFilmInput;')();let stops=0;
 const event=(type,key)=>({type,key,stopPropagation(){stops++;}});
 input({controls:false},event('touchstart'));assert.equal(stops,0);
 for(const type of ['touchstart','pointerdown','click'])input({controls:true},event(type));input({controls:true},event('keydown','ArrowRight'));assert.equal(stops,4);
 input({controls:true},event('keydown','Escape'));input({controls:true},event('keydown','Tab'));assert.equal(stops,4);
});

test('actual inline double-click yields native fullscreen without opening the card room',()=>{
 const source=read('our-polaroid-project/film-room.js'),body=source.match(/v\.addEventListener\('dblclick',(e=>\{[^}]+\})\);/)[1];let opens=0,prevents=0;const v={controls:false},handler=new Function('v','button','open','return '+body)(v,{},()=>{opens++;});
 handler({preventDefault(){prevents++;}});assert.deepEqual([opens,prevents],[1,1]);v.controls=true;handler({preventDefault(){prevents++;}});assert.deepEqual([opens,prevents],[1,1]);
});


test('static footer uses existing Contact route without exposing an edge-rewritten email anchor',()=>{
 const source=read('our-polaroid-project/index.html'),footer=source.match(/<footer>[\s\S]*?<\/footer>/)[0];
 assert.match(footer,/<a href="\/ola-hq\/our-polaroid-project\/#contact">Contact<\/a>/);assert.doesNotMatch(footer,/mailto:|Thewavehub26@gmail\.com/);
 const projected=projectPolaroidHTML(targetHTML(source,'custom-root'),'index.html','https://ola-hq.com/',routes);
 assert.match(projected,/<a href="\/our-polaroid-wave\/#contact">Contact<\/a>/);
 assert.match(read('our-polaroid-project/portfolio.js'),/mailto:Thewavehub26@gmail\.com/);
});
