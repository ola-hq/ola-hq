import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('our-polaroid-project/intro.js','utf8').replace("new URL('./',import.meta.url)","new URL('https://example.test/our-polaroid-project/')");
const KEY='our-polaroid-wave:intro:approved80:v1',LEGACY='our-polaroid-wave:intro:v1';
function fixture({hash='',seen=false,legacySeen=false,path='',reduced=false,saveData=false,denied=false,pending=false,width=1280,height=720}={}){
 const created=[],storage=new Map(),events=new Map(),timers=new Map();let tid=0,plays=0,reject;
 if(seen)storage.set(KEY,'seen');if(legacySeen)storage.set(LEGACY,'seen');
 const listen=(target,type,fn)=>{const k=target+':'+type;events.set(k,[...(events.get(k)||[]),fn]);};
 class Element{
  constructor(tag){this.tagName=tag;this.open=false;this.hidden=false;this.children=[];this.isConnected=true;this.currentTime=0;this.readyState=0;this.paused=true;this.events=new Map();this.style={};const classes=new Set();this.classList={add:n=>classes.add(n),remove:n=>classes.delete(n),contains:n=>classes.has(n)};this.clientWidth=width;this.clientHeight=height;}
  append(...n){this.children.push(...n);}querySelector(){return this.children.find(n=>n.className==='opw-replay-intro')||null;}setAttribute(){}removeAttribute(n){delete this[n];}
  addEventListener(t,f){this.events.set(t,[...(this.events.get(t)||[]),f]);}emit(t){for(const f of this.events.get(t)||[])f({preventDefault(){}});}
  showModal(){this.open=true;}close(){this.open=false;}focus(){}pause(){this.paused=true;this.emit('pause');}load(){}
  play(){plays++;if(pending)return new Promise((_,r)=>reject=r);if(denied)return Promise.reject(Error('denied'));this.paused=false;return Promise.resolve();}
 }
 const main=new Element('main'),hero=new Element('div'),location={href:'https://example.test/our-polaroid-project/'+path+hash,hash};
 const document={body:new Element('body'),activeElement:new Element('a'),hidden:false,querySelector(s){if(s==='main')return main;if(s==='.hero>div')return hero;if(s==='dialog[open]')return created.find(n=>n.tagName==='dialog'&&n.open)||null;return null;},createElement(tag){const n=new Element(tag);created.push(n);return n;},addEventListener(t,f){listen('document',t,f);}};
 const reducedMedia={matches:reduced,addEventListener(t,f){listen('reduced',t,f);}};
 const context={URL,document,location,history:{state:null,replaceState(_,__,h){location.hash=h;}},window:{innerWidth:width,innerHeight:height,frameElement:null,addEventListener(t,f){listen('window',t,f);}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},navigator:{connection:{saveData}},matchMedia:q=>q.includes('reduced')?reducedMedia:({matches:q.includes('max-width')?width<=700:false,addEventListener(){}}),MutationObserver:class{observe(){}},setTimeout(f,delay){timers.set(++tid,{f,delay});return tid;},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(source,context);
 const result={created,storage,location,hero,document,timers,setReduced(matches){reducedMedia.matches=matches;result.emit('reduced','change');},get dialog(){return created.find(n=>n.tagName==='dialog');},get video(){return created.find(n=>n.tagName==='video');},get plays(){return plays;},button:name=>created.find(n=>n.className===name),reject:()=>reject?.(Error('late denial')),emit:(target,type)=>{for(const f of events.get(target+':'+type)||[])f();},resize(w,h){width=w;height=h;result.dialog.clientWidth=w;result.dialog.clientHeight=h;result.emit('window','resize');}};
 return result;
}
const flush=async()=>{await Promise.resolve();await Promise.resolve();};
test('seen home visits stay quiet, while explicit opening links replay with motion/data-saving preferences',()=>{
 const ordinary=fixture({seen:true});assert.equal(ordinary.dialog,undefined);
 const replay=fixture({seen:true,hash:'#opening',reduced:true,saveData:true});assert.equal(replay.dialog.open,true);assert.equal(replay.plays,1);assert.equal(replay.video.controls,false);assert.ok(replay.button('opw-intro-pause'));
 replay.button('opw-intro-skip').onclick();assert.equal(replay.dialog.open,false);assert.equal(replay.location.hash,'#home');assert.equal(replay.video.src,undefined);
});
test('an opening is remembered after visible progress, not merely a playing event',()=>{
 const f=fixture();f.video.emit('playing');assert.equal(f.storage.size,0);f.video.currentTime=.5;f.video.emit('timeupdate');assert.equal(f.storage.size,0);f.video.currentTime=1;f.video.emit('timeupdate');assert.equal(f.storage.get(KEY),'seen');
});
test('the old opening seen marker does not suppress the newly approved opening or get erased',()=>{
 const f=fixture({legacySeen:true,width:390,height:844});assert.equal(f.dialog.open,true);assert.match(f.video.src,/approved-opening80-2560\.mp4$/);assert.equal(f.storage.get(LEGACY),'seen');assert.equal(f.storage.has(KEY),false);
 f.video.currentTime=1.1;f.video.emit('timeupdate');assert.equal(f.storage.get(KEY),'seen');assert.equal(f.storage.get(LEGACY),'seen');
});
test('autoplay denial exposes a manual play button and stale denials cannot alter a closed opening',async()=>{
 const f=fixture({denied:true});await flush();assert.equal(f.button('opw-intro-play').hidden,false);assert.equal(f.button('opw-intro-pause').hidden,true);
 const pending=fixture({pending:true});pending.emit('window','pagehide');pending.reject();await flush();assert.equal(pending.dialog.open,false);assert.equal(pending.video.src,undefined);
});
test('automatic opening stays on the actual home route and respects reduced motion and data saving',()=>{
 for(const options of [{path:'events/'},{hash:'#portfolio'},{reduced:true},{saveData:true}])assert.equal(fixture(options).dialog,undefined);
 const f=fixture({seen:true});f.hero.children[0].onclick();assert.equal(f.dialog.open,true);
});
test('full-bleed layout keeps the approved center in frame across phones, tablets and wide screens',()=>{
 for(const [width,height]of [[320,693],[390,844],[720,1280],[960,540],[1024,768],[1440,900],[2560,1080],[844,390]]){
  const f=fixture({width,height});const vw=parseFloat(f.video.style.width),vh=parseFloat(f.video.style.height),scale=vw/3840;
  assert.ok(vw>=width-0.001&&vh>=height-0.001);const left=(width-vw)/2+1560*scale,top=(height-vh)/2+260*scale;
  assert.ok(left>=-.001&&top>=-.001);assert.ok(left+720*scale<=width+.001&&top+1280*scale<=height+.001);
  assert.match(f.video.src,width<=700?/2560\.mp4$/:/3072\.mp4$/);
 }
 const f=fixture({width:390,height:844});f.video.currentTime=2;const src=f.video.src;f.resize(844,390);assert.equal(f.video.currentTime,2);assert.equal(f.video.src,src);assert.ok(parseFloat(f.video.style.width)>=844);
});
test('pause and resume remain reachable while the oversize video is clipped; leaving unloads it',async()=>{
 const f=fixture();f.video.emit('playing');const pause=f.button('opw-intro-pause');assert.equal(pause.hidden,false);assert.equal(pause.textContent,'Pause intro');pause.onclick();assert.equal(f.video.paused,true);assert.equal(pause.textContent,'Resume intro');pause.onclick();await flush();f.video.emit('playing');assert.equal(f.video.paused,false);assert.equal(pause.textContent,'Pause intro');
 f.emit('window','pagehide');assert.equal(f.dialog.open,false);assert.equal(f.video.src,undefined);assert.equal(pause.hidden,true);
});
test('natural ending fades both the film and its backdrop before closing and unloading',()=>{
 const f=fixture();f.video.emit('playing');f.video.currentTime=5;f.video.emit('ended');
 assert.equal(f.storage.get(KEY),'seen');assert.equal(f.dialog.open,true);assert.equal(f.video.paused,true);assert.equal(f.dialog.classList.contains('is-leaving'),true);assert.ok(f.video.src);assert.equal(f.button('opw-intro-pause').hidden,true);
 const exits=[...f.timers.values()];assert.equal(exits.length,1);assert.equal(exits[0].delay,300);
 f.video.emit('ended');assert.equal(f.timers.size,1);exits[0].f();assert.equal(f.dialog.open,false);assert.equal(f.video.src,undefined);assert.equal(f.dialog.classList.contains('is-leaving'),false);assert.equal(f.timers.size,0);
});
test('skip and Escape dismiss immediately during a fade, and stale fade timers cannot close a replay',()=>{
 for(const action of ['skip','escape']){
  const f=fixture();f.video.emit('ended');const stale=[...f.timers.values()][0].f;
  if(action==='skip')f.button('opw-intro-skip').onclick();else f.dialog.emit('cancel');
  assert.equal(f.dialog.open,false);assert.equal(f.video.src,undefined);assert.equal(f.timers.size,0);
  f.hero.children[0].onclick();const src=f.video.src;assert.equal(f.dialog.open,true);stale();assert.equal(f.dialog.open,true);assert.equal(f.video.src,src);assert.equal(f.dialog.classList.contains('is-leaving'),false);
 }
});
test('navigation, hidden pages and pagehide cancel an in-progress exit without waiting for its animation',()=>{
 for(const action of ['hashchange','hidden','pagehide']){
  const f=fixture();f.video.emit('ended');
  if(action==='hashchange'){f.location.hash='#portfolio';f.emit('window','hashchange');}
  if(action==='hidden'){f.document.hidden=true;f.emit('document','visibilitychange');}
  if(action==='pagehide')f.emit('window','pagehide');
  assert.equal(f.dialog.open,false);assert.equal(f.video.src,undefined);assert.equal(f.timers.size,0);assert.equal(f.dialog.classList.contains('is-leaving'),false);
 }
});
test('reduced motion bypasses the exit fade and enabling it cancels an already-running fade',()=>{
 const f=fixture({hash:'#opening',reduced:true});f.video.emit('ended');assert.equal(f.dialog.open,false);assert.equal(f.video.src,undefined);assert.equal(f.timers.size,0);
 const changing=fixture({hash:'#opening'});changing.video.emit('ended');assert.equal(changing.dialog.open,true);changing.setReduced(true);assert.equal(changing.dialog.open,false);assert.equal(changing.video.src,undefined);assert.equal(changing.timers.size,0);
});
test('the approved seal joins only the final reveal and resets on replay without altering the film or seen policy',()=>{
 const f=fixture(),seal=f.button('opw-intro-seal'),src=f.video.src;
 assert.match(seal.src,/assets\/brand16\/circle-512\.png$/);assert.equal(seal.classList.contains('is-visible'),false);
 f.video.currentTime=3.6;f.video.emit('timeupdate');assert.equal(seal.classList.contains('is-visible'),false);
 f.video.currentTime=3.8;f.video.emit('timeupdate');assert.equal(seal.classList.contains('is-visible'),true);assert.equal(f.video.src,src);
 f.button('opw-intro-skip').onclick();assert.equal(seal.classList.contains('is-visible'),false);
 f.hero.children[0].onclick();assert.equal(seal.classList.contains('is-visible'),false);assert.equal(f.video.src,src);
});
test('the separate seal stays above the existing centered title through portrait and short landscape fits',()=>{
 for(const [width,height]of [[320,693],[390,844],[1280,720],[844,390]]){
  const f=fixture({width,height}),seal=f.button('opw-intro-seal'),size=parseFloat(seal.style.width),top=parseFloat(seal.style.top);
  assert.ok(size>0&&size<=180);assert.ok(top>=0);assert.ok(top+size<height/2);assert.ok(size<=width);
 }
});
