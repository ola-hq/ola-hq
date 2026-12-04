import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';

function fixture(options={}){
 let now=100000,id=0;const timers=new Map(),events=new Map(),nodes=[],requests=[],mutations=[];
 const on=(target,type,fn)=>{const key=target+':'+type;events.set(key,[...(events.get(key)||[]),fn]);};
 const reduced={matches:!!options.reduced,addEventListener(type,fn){on('reduced',type,fn);}};
 const state={modal:false,playing:false,occupied:false,focused:false,textBlock:false,decorative:false};
 const document={hidden:false,fullscreenElement:null,activeElement:{matches:()=>state.focused},documentElement:{},createRange:()=>({selectNodeContents(){},getClientRects:()=>[{left:0,top:0,right:400,bottom:1000,width:400,height:1000}]}),body:{append:n=>{nodes.push(n);}},createElement(){return{style:{},attributes:{},setAttribute(k,v){this.attributes[k]=v;},remove(){this.removed=true;},set src(v){requests.push(String(v));this.url=String(v);},animate(frames,config){this.frames=frames;this.config=config;this.animation={cancel(){this.cancelled=true;}};return this.animation;}};},querySelector:()=>state.modal?{}:null,querySelectorAll(selector){if(selector==='video')return state.playing?[{paused:false,ended:false}]:[];return state.occupied?[{matches:()=>state.textBlock,closest:()=>state.decorative?{}:null,getClientRects:()=>[{left:0,top:0,right:1440,bottom:1000,width:1440,height:1000}]}]:[];},addEventListener(t,f){on('document',t,f);}};
 const storage=new Map();const source=readFileSync('our-polaroid-project/keepsake-visitors.js','utf8').replace("new URL('./',import.meta.url)","new URL('https://example.test/our-polaroid-project/')");
 const context={URL,Math:Object.assign(Object.create(Math),{random:()=>.4}),Date:{now:()=>now},performance:{now:()=>now},innerWidth:options.mobile?390:1440,innerHeight:options.mobile?844:900,document,navigator:{connection:{saveData:!!options.saveData}},location:{href:'https://example.test/our-polaroid-project/'+(options.query?'?olaPortalPreview=1':'')},window:{frameElement:options.marker?{dataset:{olaPortalPreview:'true'}}:null,addEventListener(t,f){on('window',t,f);}},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},matchMedia:()=>reduced,MutationObserver:class{constructor(f){mutations.push(f);}observe(){}},setTimeout(f,delay){timers.set(++id,{f,at:now+delay});return id;},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(source,context);
 const emit=(target,type)=>{for(const f of events.get(target+':'+type)||[])f();};
 const advance=ms=>{const end=now+ms;let guard=0;while(timers.size){const [key,t]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(t.at>end)break;assert.ok(++guard<100,'bounded timer queue');timers.delete(key);now=t.at;t.f();}now=end;};
 return{requests,nodes,state,document,reduced,emit,advance,mutations,timers,next(){advance(Math.min(...[...timers.values()].map(t=>t.at))-now);}};
}
test('visits request no art at import, rotate through all sixteen, and remain click-through inside the viewport',()=>{
 const f=fixture({mobile:true});assert.equal(f.requests.length,0);
 for(let i=0;i<16;i++){
  f.next();const image=f.nodes.at(-1);assert.ok(image&&!image.removed);image.onload();
  assert.equal(image.style.pointerEvents,'none');assert.equal(image.attributes['aria-hidden'],'true');assert.equal(image.config.duration,7500);
  assert.ok(parseFloat(image.style.left)>=0&&parseFloat(image.style.left)+parseFloat(image.style.width)<=390);
  assert.ok(parseFloat(image.style.top)>=0&&parseFloat(image.style.top)+parseFloat(image.style.height)<=844);
  assert.ok(existsSync(new URL(image.url).pathname.slice(1)));f.advance(10000);assert.equal(image.removed,true);
 }
 assert.equal(new Set(f.requests).size,16);assert.equal(f.requests.length,16);
});
test('motion preferences, data saving and each portal-preview signal prevent artwork requests',()=>{
 for(const options of [{reduced:true},{saveData:true},{query:true},{marker:true}]){const f=fixture(options);f.advance(300000);assert.equal(f.requests.length,0);assert.equal(f.nodes.length,0);}
});
test('busy pages, video playback, dialogs and focused fields skip visits without downloading art',()=>{
 for(const key of ['occupied','playing','modal','focused']){const f=fixture();f.state[key]=true;f.advance(300000);assert.equal(f.requests.length,0,key);}
 const f=fixture();f.advance(31000);const image=f.nodes.at(-1);f.state.occupied=true;image.onload();assert.equal(image.removed,true,'layout rechecked after image loading');assert.equal(image.animation,undefined);
});
test('interaction, modal entry and page lifecycle cancel visits, including delayed image callbacks',()=>{
 for(const action of ['scroll','pointerdown','keydown','resize']){const f=fixture();f.advance(31000);const image=f.nodes.at(-1),late=image.onload;f.emit('window',action);late();assert.equal(image.removed,true);assert.equal(image.animation,undefined);}
 let f=fixture();f.advance(31000);let image=f.nodes.at(-1);image.onload();f.state.modal=true;f.mutations[0]();assert.equal(image.removed,true);assert.equal(image.animation.cancelled,true);
 f=fixture();f.advance(31000);image=f.nodes.at(-1);image.onload();f.emit('document','play');assert.equal(image.removed,true);
 f.emit('window','pagehide');assert.equal(f.timers.size,0);f.advance(300000);assert.equal(f.requests.length,1);f.emit('window','pageshow');f.advance(31000);assert.equal(f.requests.length,2,'BFCache resume schedules another eligible visit');
 f.document.hidden=true;f.emit('document','visibilitychange');assert.equal(f.nodes.at(-1).removed,true);assert.equal(f.timers.size,0);
});

test('full-width heading blocks reserve their actual text rather than the blank space beside it',()=>{const f=fixture();f.state.occupied=true;f.state.textBlock=true;f.advance(31000);const image=f.nodes.at(-1);assert.ok(image);image.onload();assert.ok(parseFloat(image.style.left)>408);assert.equal(image.config.duration,7500);});

test('decorative inert ocean canvas does not reserve the whole screen, while real content remains protected',()=>{const f=fixture();f.state.occupied=true;f.state.decorative=true;f.advance(31000);const image=f.nodes.at(-1);assert.ok(image);image.onload();assert.equal(image.config.duration,7500);f.state.decorative=false;f.emit('window','scroll');f.advance(120000);assert.equal(f.requests.length,1);});
