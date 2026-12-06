import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rapidShake,motionShake,newWiggle,trackWiggle} from '../la-ola-cinema-club/assets/cinema-gestures.js';
import {CinemaCardViewer} from '../la-ola-cinema-club/assets/cinema-card-viewer.js';
const line=(axis,step=55,dt=60)=>[0,1,0,1,0,1,0].map((n,i)=>({x:axis==='y'?0:n*step,y:axis==='x'?0:n*step,time:i*dt}));
const circle=sign=>Array.from({length:13},(_,i)=>({x:40*Math.cos(sign*i*Math.PI/6),y:40*Math.sin(sign*i*Math.PI/6),time:i*35}));
test('rapid finger motion accepts every axis and circles without a special finishing position',()=>{
 for(const axis of ['x','y','xy'])assert.equal(rapidShake(line(axis)),true,axis);
 for(const sign of [-1,1])assert.equal(rapidShake(circle(sign)),true);assert.equal(rapidShake(line('x'),1200),false,'old motion held stationary must not commit later');
});
test('ordinary swipe, one reversal, slow positioning and tiny jitter stay quiet',()=>{
 for(const path of [line('x',4),line('y',55,400),Array.from({length:8},(_,i)=>({x:i*30,y:i*4,time:i*50})),[{x:0,y:0,time:0},{x:80,y:0,time:150},{x:0,y:0,time:300}]])assert.equal(rapidShake(path),false);
});
test('a long held card still recognizes a recent rapid movement, with bounded samples',()=>{
 const s=newWiggle(0,0,0);for(let i=1;i<=220;i++)trackWiggle(s,i*8,0,i*30);
 for(const p of line('y'))trackWiggle(s,1760,p.y,7000+p.time);
 assert.ok(s.points.length<=180);assert.equal(rapidShake(s.points),true);
});
test('phone motion needs spaced repeated impacts, not gravity, a single bump or dense duplicate peaks',()=>{
 for(const axis of ['x','y','z']){let state;const feed=(n,time)=>{const a={x:0,y:0,z:0,[axis]:n},r=motionShake(state,{acceleration:a},time);state=r.state;return r.shake;};assert.equal(feed(0,0),false);assert.equal(feed(20,100),false);assert.equal(feed(-20,200),false);assert.equal(feed(20,300),true);}
 let state;for(let i=0;i<4;i++){const r=motionShake(state,{accelerationIncludingGravity:{x:i%2?20:-20,y:0,z:9.8}},i*10);state=r.state;assert.equal(r.shake,false);}
 assert.equal(motionShake(null,{acceleration:null},0).shake,false);
});
const fixture=readFileSync('scripts/cinema-living.test.mjs','utf8');
const {environment}=new Function(fixture.slice(fixture.indexOf('class Element{'),fixture.indexOf("test('shared Cinema/Polaroid"))+';return {environment};')();
const point=(x,y,time=1000,id=1)=>({clientX:x,clientY:y,timeStamp:time,pointerId:id,pointerType:'native-touch',preventDefault(){}});
function viewer(){environment();const v=new CinemaCardViewer({sound:false});v.motionOverride=false;v.open([{id:'a',src:'a.jpg',film:{id:'a'}},{id:'b',src:'b.jpg',film:{id:'b'}},{id:'c',src:'c.jpg',film:{id:'c'}}],1);return v;}
function cleanup(v){v.destroy();delete globalThis.document;delete globalThis.matchMedia;}
test('actual Cinema adapter commits one random pick on release; cancel, multi and positioning never pick or save',async()=>{
 for(const mode of ['x','y','xy','circle','cancel','multi','shift']){const v=viewer();let saves=0;v.saveFavorite=()=>{saves++;return true;};try{
  const path=mode==='circle'?circle(1):line(['x','y','xy'].includes(mode)?mode:'y');
  v.down({...point(200+path[0].x,250+path[0].y),target:v.image,shiftKey:mode==='shift'});if(mode==='multi')v.down({...point(210,260,1010,2),target:v.image});
  for(const p of path)v.drag({...point(200+p.x,250+p.y,1000+p.time),shiftKey:mode==='shift'});
  assert.equal(v.index,1,'never change card while the finger is down');
  const last=path.at(-1);v.up(point(200+last.x,250+last.y,1450),mode!=='cancel');if(mode==='multi')v.up(point(210,260,1460,2),true);await new Promise(setImmediate);
  assert.equal(v.index===1,['cancel','multi','shift'].includes(mode),mode);assert.equal(saves,0,mode+' never writes Saved');
  if(!['cancel','multi','shift'].includes(mode)){const picked=v.index;await v.randomCard();assert.equal(v.index,picked,'cooldown prevents a duplicate random pick');}
 }finally{cleanup(v);}}
});
test('physical motion is explicitly enabled, denied permission stays off, and close removes the listener',async()=>{
 const saved=Object.fromEntries(['DeviceMotionEvent','isSecureContext','addEventListener','removeEventListener'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));const listeners=new Map();let permission='denied',requests=0,resolvePermission;
 Object.defineProperty(globalThis,'isSecureContext',{configurable:true,value:true});globalThis.DeviceMotionEvent=class{static async requestPermission(){requests++;return permission==='pending'?new Promise(resolve=>resolvePermission=resolve):permission;}};globalThis.addEventListener=(name,fn)=>listeners.set(name,fn);globalThis.removeEventListener=(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name);};
 const v=viewer();try{assert.equal(requests,0);await v.enablePhoneShake();assert.equal(requests,1);assert.equal(listeners.has('devicemotion'),false);permission='granted';await v.enablePhoneShake();assert.equal(requests,2);assert.equal(listeners.has('devicemotion'),true);let picks=0;v.randomCard=async()=>{picks++;};for(const [x,timeStamp] of [[0,0],[20,100],[-20,200],[20,300]])listeners.get('devicemotion')({acceleration:{x,y:0,z:0},timeStamp});assert.equal(picks,1);v.close();assert.equal(listeners.has('devicemotion'),false);assert.equal(v.phoneShakeEnabled,false);v.open([{id:'a',src:'a.jpg',film:{id:'a'}},{id:'b',src:'b.jpg',film:{id:'b'}}]);permission='pending';const pending=v.enablePhoneShake();v.close();v.open([{id:'b',src:'b.jpg',film:{id:'b'}}]);resolvePermission('granted');await pending;assert.equal(listeners.has('devicemotion'),false,'a stale permission result cannot attach to a later room');}finally{cleanup(v);for(const [k,d] of Object.entries(saved))if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
});
