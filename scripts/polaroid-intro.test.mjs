import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('our-polaroid-project/intro.js','utf8').replace("new URL('./',import.meta.url)","new URL('https://example.test/our-polaroid-project/')");
function fixture({hash='',seen=false,path='',reduced=false,saveData=false,denied=false,pending=false}={}){
 const created=[],storage=new Map(seen?[['our-polaroid-wave:intro:v1','seen']]:[]),events=new Map(),timers=new Map();let tid=0,plays=0,reject;
 const listen=(target,type,fn)=>{const k=target+':'+type;events.set(k,[...(events.get(k)||[]),fn]);};
 class Element{constructor(tag){this.tagName=tag;this.open=false;this.hidden=false;this.children=[];this.isConnected=true;this.currentTime=0;this.readyState=0;this.paused=true;this.events=new Map();}append(...n){this.children.push(...n);}querySelector(){return this.children.find(n=>n.className==='opw-replay-intro')||null;}setAttribute(){}removeAttribute(n){delete this[n];}addEventListener(t,f){this.events.set(t,[...(this.events.get(t)||[]),f]);}emit(t){for(const f of this.events.get(t)||[])f({preventDefault(){}});}showModal(){this.open=true;}close(){this.open=false;}focus(){}pause(){this.paused=true;}load(){}play(){plays++;if(pending)return new Promise((_,r)=>reject=r);if(denied)return Promise.reject(Error('denied'));this.paused=false;return Promise.resolve();}}
 const main=new Element('main'),hero=new Element('div'),location={href:'https://example.test/our-polaroid-project/'+path+hash,hash};
 const document={body:new Element('body'),activeElement:new Element('a'),hidden:false,querySelector(s){if(s==='main')return main;if(s==='.hero>div')return hero;if(s==='dialog[open]')return created.find(n=>n.tagName==='dialog'&&n.open)||null;return null;},createElement(tag){const n=new Element(tag);created.push(n);return n;},addEventListener(t,f){listen('document',t,f);}};
 const context={URL,document,location,history:{state:null,replaceState(_,__,h){location.hash=h;}},window:{frameElement:null,addEventListener(t,f){listen('window',t,f);}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},navigator:{connection:{saveData}},matchMedia:q=>({matches:q.includes('reduced')?reduced:false,addEventListener(){}}),MutationObserver:class{observe(){}},setTimeout(f){timers.set(++tid,f);return tid;},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(source,context);
 return {created,storage,location,hero,get dialog(){return created.find(n=>n.tagName==='dialog');},get video(){return created.find(n=>n.tagName==='video');},get plays(){return plays;},reject:()=>reject?.(Error('late denial')),emit:(target,type)=>{for(const f of events.get(target+':'+type)||[])f();}};
}
const flush=async()=>{await Promise.resolve();await Promise.resolve();};
test('seen home visits stay quiet, while explicit opening links replay with motion/data-saving preferences',()=>{
 const ordinary=fixture({seen:true});assert.equal(ordinary.dialog,undefined);
 const replay=fixture({seen:true,hash:'#opening',reduced:true,saveData:true});assert.equal(replay.dialog.open,true);assert.equal(replay.plays,1);assert.equal(replay.video.controls,true);
 replay.created.find(n=>n.className==='opw-intro-skip').onclick();assert.equal(replay.dialog.open,false);assert.equal(replay.location.hash,'#home');assert.equal(replay.video.src,undefined);
});
test('an opening is remembered after visible progress, not merely a playing event',()=>{
 const f=fixture();f.video.emit('playing');assert.equal(f.storage.size,0);f.video.currentTime=.5;f.video.emit('timeupdate');assert.equal(f.storage.size,0);f.video.currentTime=1;f.video.emit('timeupdate');assert.equal(f.storage.get('our-polaroid-wave:intro:v1'),'seen');
});
test('autoplay denial exposes a manual play button and stale denials cannot alter a closed opening',async()=>{
 const f=fixture({denied:true});await flush();assert.equal(f.created.find(n=>n.className==='opw-intro-play').hidden,false);
 const pending=fixture({pending:true});pending.emit('window','pagehide');pending.reject();await flush();assert.equal(pending.dialog.open,false);assert.equal(pending.video.src,undefined);
});
test('automatic opening stays on the actual home route and respects reduced motion and data saving',()=>{
 for(const options of [{path:'events/'},{hash:'#portfolio'},{reduced:true},{saveData:true}])assert.equal(fixture(options).dialog,undefined);
 const f=fixture({seen:true});f.hero.children[0].onclick();assert.equal(f.dialog.open,true);
});
