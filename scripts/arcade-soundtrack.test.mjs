import test from 'node:test';
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import assert from 'node:assert/strict';import {fileURLToPath}from'node:url';import {createHash}from'node:crypto';
const C=fileURLToPath(new URL('../',import.meta.url)),read=n=>fs.readFileSync(path.join(C,n),'utf8'),routes=JSON.parse(read('scripts/lab-routes.json'));
const gameSources=Object.values(routes.publicGames).map(b=>'studio/'+b.source);
async function check(name,fn){return test(name,fn)}
const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve()};
function harness(script,mime){
 const handlers={},docHandlers={},buttons={},events={contexts:0,fetches:0,bodyReads:0,decodes:0,starts:0,stops:0,closes:0,storageWrites:[]};
 let lastMix;
 const mixes=JSON.parse(script.match(/const mixes=(\[[^\n]+\]);/)[1]);
 const el=id=>buttons[id]??=( {title:'',textContent:'',classList:{contains:()=>false},setAttribute(){},addEventListener(t,f){this[t]=f},blur(){}} );
 class Context{
  constructor(){events.contexts++;this.state='running';this.currentTime=0;this.destination={}}
  async resume(){this.state='running'}async close(){events.closes++}
  async decodeAudioData(){events.decodes++;return{sampleRate:48000,length:lastMix.frames+2*lastMix.guard,numberOfChannels:2,getChannelData:()=>new Proxy({},{get:()=>0,set:()=>true})}}
  createBufferSource(){return{connect(){},disconnect(){},start(){events.starts++},stop(){events.stops++}}}
  createGain(){return{gain:{cancelAndHoldAtTime(){},linearRampToValueAtTime(){},setValueAtTime(){}},connect(){},disconnect(){}}}
 }
 const context={URL,AbortController,AudioContext:Context,document:{hidden:false,getElementById:el,addEventListener(t,f){docHandlers[t]=f}},location:{href:'https://ola-hq.com/lab/games/',origin:'https://ola-hq.com'},localStorage:{getItem:()=>null,setItem:(k,v)=>events.storageWrites.push([k,v])},setTimeout:()=>1,clearTimeout(){},fetch:async(url,options)=>{events.fetches++;assert.equal(url.origin,context.location.origin);assert.equal(options.redirect,'error');assert.equal(options.credentials,'omit');lastMix=mixes.find(x=>new URL(x.src,context.location.href).href===url.href);assert.ok(lastMix);return{ok:true,status:200,headers:{get:()=>mime},arrayBuffer:async()=>{events.bodyReads++;return new ArrayBuffer(lastMix.bytes)}}}};
 context.window={AudioContext:Context,addEventListener(t,f){handlers[t]=f}};vm.runInNewContext(script,context);docHandlers.DOMContentLoaded();
 return{context,handlers,buttons,events,cue:context.window.olaScore};
}
for(const n of gameSources){
 const script=[...read(n).matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(x=>x.includes('four supplied game mixes'));assert.ok(script,n);
 await check(n+' actual player no-gesture/menu gating and valid MIME start/mute',async()=>{
  const h=harness(script,'Audio/MP4; codecs="mp4a.40.2"');assert.equal(h.events.fetches,0);h.cue(0,false);await flush();assert.equal(h.events.contexts,0);
  h.handlers.click({isTrusted:false});await flush();assert.equal(h.events.fetches,0);
  h.handlers.click({isTrusted:true});await flush();assert.equal(h.events.starts,1);assert.equal(h.events.decodes,1);
  h.buttons['ola-music'].click({isTrusted:true});await flush();assert.ok(h.events.stops>=1);assert.deepEqual(h.events.storageWrites,[['ola.arcade.music.v1','off']]);
  h.cue();await flush();assert.equal(h.events.fetches,1);
 });
 for(const bad of [null,'text/html'])await check(n+' missing/wrong MIME prevents body/decode and remains retryable',async()=>{
  const h=harness(script,bad);h.cue(0,false);h.handlers.click({isTrusted:true});await flush();assert.equal(h.events.fetches,1);assert.equal(h.events.bodyReads,0);assert.equal(h.events.decodes,0);assert.equal(h.events.starts,0);assert.match(h.buttons['ola-music'].title,/Retry music/);h.cue();await flush();assert.equal(h.events.fetches,1);
 });
}
await check('four exact supplied-loop bodies and paths are content-bound with no private source material',()=>{
 const entries=Object.entries(routes.publicAudio);assert.equal(entries.length,4);
 for(const [canonical,b]of entries){const bytes=fs.readFileSync(path.join(C,'studio',b.source));assert.equal(canonical,'lab/'+b.source);assert.equal(b.mime,'audio/mp4');assert.equal(bytes.length,b.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),b.sha256);assert.match(b.source,/^games\/music\/[a-z-]+-[a-f0-9]{12}\.m4a$/)}
 for(const n of gameSources)assert.doesNotMatch(read(n),/\/Users\/|localhost|127\.0\.0\.1|file:\/\/|\.gbc?\b|\.wav\b/);
});
