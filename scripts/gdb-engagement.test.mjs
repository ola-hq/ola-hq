import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const source=readFileSync('assets/shared/gdb-engagement.js','utf8');
function bus(target={}){const listeners={};target.addEventListener=(name,fn)=>(listeners[name]??=[]).push(fn);target.dispatchEvent=e=>{for(const fn of listeners[e.type]||[])fn(e)};return target}
function fixture({video=true,youtube=false}={}){
 let now=0;const timers=[],events=[],frames=[],scripts=[];
 const media=bus({src:'https://media.example/film.mp4',currentTime:0,duration:120,paused:true,seeking:false,ended:false,readyState:4,isConnected:true,closest:()=>null,querySelector:()=>null});
 const section={id:'watch',getBoundingClientRect:()=>({top:0,bottom:600,left:0,right:800})};
 const document=bus({body:{},visibilityState:'visible',hasFocus:()=>true,getElementById:()=>null,querySelector:()=>null,createElement:()=>({}),head:{append:s=>scripts.push(s)},querySelectorAll:s=>s==='video,audio'?(video&&media.isConnected?[media]:[]):s==='iframe'?frames:[section]});
 let ytTime=0,ytState=1,options,players=0;
 if(youtube)frames.push({src:'https://www.youtube-nocookie.com/embed/yjHFbsmqpSU?enablejsapi=1',isConnected:true},{src:'https://evil.invalid/embed/yjHFbsmqpSU?enablejsapi=1',isConnected:true});
 const w=bus({document,location:new URL('https://ola-hq.com/gdb-university/media.html'),innerWidth:1000,innerHeight:700,URL,Date:{now:()=>now},MutationObserver:class{observe(){}},CustomEvent:class{constructor(type,{detail}){this.type=type;this.detail=detail}},setInterval:(fn,ms)=>timers.push({fn,ms}),YT:{Player:class{constructor(frame,o){players++;options=o;Promise.resolve().then(()=>o.events.onReady())}getCurrentTime(){return ytTime}getDuration(){return 120}getPlayerState(){return ytState}}}});w.window=w;
 w.addEventListener('ola:gdb',e=>events.push(e.detail));w.addEventListener('ola:gdb-media',e=>events.push(e.detail));runInNewContext(source,w);
 return {w,document,media,events,scripts,frames,timers,advance:(seconds=1)=>{now+=seconds*1000;for(const t of timers)if(t.ms===1000)t.fn()},sum:()=>events.filter(x=>x.action==='media_watch').reduce((n,x)=>n+x.seconds,0),yt:{get players(){return players},set time(t){ytTime=t},set state(s){ytState=s;options.events.onStateChange({data:s})}}};
}
test('native video credits advancing time, flushes pause and rejects seeking/hidden/buffering time',()=>{
 const f=fixture(),m=f.media;m.paused=false;m.dispatchEvent({type:'play'});
 for(let i=0;i<16;i++){m.currentTime++;f.advance()}assert.equal(f.sum(),15);
 m.seeking=true;m.currentTime=110;m.dispatchEvent({type:'seeking'});f.advance();m.seeking=false;m.dispatchEvent({type:'seeked'});f.advance();assert.equal(f.events.filter(e=>e.event==='media_progress').length,0);
 m.paused=true;m.dispatchEvent({type:'pause'});assert.equal(f.sum(),16);m.paused=false;m.dispatchEvent({type:'play'});f.document.visibilityState='hidden';f.document.dispatchEvent({type:'visibilitychange'});
 for(let i=0;i<20;i++){m.currentTime++;f.advance()}assert.equal(f.sum(),16);
 f.document.visibilityState='visible';f.document.dispatchEvent({type:'visibilitychange'});m.readyState=2;for(let i=0;i<20;i++)f.advance();assert.equal(f.sum(),16);
});
test('two-times playback cannot inflate elapsed viewing time and detached media stops reporting',()=>{
 const f=fixture(),m=f.media;m.paused=false;m.dispatchEvent({type:'play'});for(let i=0;i<20;i++){m.currentTime+=2;f.advance()}m.paused=true;m.dispatchEvent({type:'pause'});assert.equal(f.sum(),20);
 m.isConnected=false;f.advance();const n=f.events.length;f.advance();assert.equal(f.events.length,n);
});
test('official YouTube adapter attaches only supported embeds, counts real player state and flushes pause',async()=>{
 const f=fixture({video:false,youtube:true});await Promise.resolve();await Promise.resolve();assert.equal(f.yt.players,1);
 for(let i=0;i<17;i++){f.yt.time=i+1;f.advance()}assert.equal(f.sum(),15);f.yt.state=2;assert.equal(f.sum(),17);
 const n=f.events.length;f.w.dispatchEvent({type:'message',origin:'https://evil.invalid',data:{currentTime:999}});assert.equal(f.events.length,n);
});
test('section dwell is foreground only and resumes without duplicating meter registration after pagehide',()=>{
 const f=fixture();for(const t of f.timers)if(t.ms===5000){f.advance(5);t.fn();f.advance(5);t.fn();f.advance(5);t.fn()}
 assert(f.events.some(e=>e.action==='section_time'&&e.id==='watch'&&e.seconds===15));
 f.w.dispatchEvent({type:'pagehide'});f.media.paused=false;f.media.dispatchEvent({type:'play'});for(let i=0;i<16;i++){f.media.currentTime++;f.advance()}assert.equal(f.sum(),15);
});
