import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync('gdb-university/media.html','utf8');
const script=readFileSync('gdb-university/assets/artist-feed.js','utf8');
const catalog=JSON.parse(readFileSync('gdb-university/assets/artist-feed.json','utf8'));
// Small DOM/event adapter for the actual feed script. Rendering is checked separately.
class Element extends EventTarget {
  constructor(tag='div',cls=''){super();this.tagName=tag.toUpperCase();this.className=cls;this.children=[];this.dataset={};this.attrs={};this.hidden=false;this.value='';this.textContent='';this.isConnected=true;}
  append(...children){children.forEach(x=>{x.parentElement=this;this.children.push(x);});}
  replaceChildren(...children){this.children.forEach(x=>{x.isConnected=false;});this.children=[];this.append(...children);}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return this.attrs[k]??null;}
  matches(s){if(s==='[data-artist-feed]')return this.feed; if(s.startsWith('[data-feed-filter'))return s==='[data-feed-filter]'?!!this.dataset.feedFilter:this.dataset.feedFilter===s.match(/=([^\]]+)/)[1];const m=s.match(/^(\w+)?(?:\.([\w-]+))?$/);return !!m&&(!m[1]||this.tagName===m[1].toUpperCase())&&(!m[2]||this.className.split(' ').includes(m[2]));}
  querySelectorAll(s){if(s==='video,audio')return this.querySelectorAll('video').concat(this.querySelectorAll('audio'));const parts=s.split(' ');if(parts.length>1)return this.querySelectorAll(parts[0]).flatMap(x=>x.querySelectorAll(parts.slice(1).join(' ')));return this.children.flatMap(x=>[...(x.matches(s)?[x]:[]),...x.querySelectorAll(s)]);}
  querySelector(s){return this.querySelectorAll(s)[0]||null;}
  click(){this.dispatchEvent(new Event('click'));}
  focus(){this.focused=true;}
  showModal(){this.open=true;}
  close(){this.open=false;this.dispatchEvent(new Event('close'));}
  pause(){this.dataset.pausedByFeed='true';}
}
async function page(data=catalog,offline=false){
  const d=new Element('document'),root=new Element('section'),grid=new Element('div','artist-feed-grid'),count=new Element('p','artist-feed-count'),input=new Element('input'),more=new Element('button','artist-feed-more');
  root.feed=true;root.dataset.catalog='assets/artist-feed.json';const label=new Element('label','artist-feed-search');label.append(input);root.append(grid,count,label,more);
  for(const value of ['all','youtube','instagram']){const b=new Element('button');b.dataset.feedFilter=value;root.append(b);}
  const dialog=new Element('dialog','artist-feed-player');dialog.append(new Element('button','artist-feed-close'),new Element('div','artist-feed-screen'),new Element('h3'),new Element('a','artist-feed-player-original'));d.append(root,dialog,new Element('video'));
  for(let i=0;i<2;i++)root.append(new Element('a','artist-feed-note-link'));
  d.createElement=tag=>new Element(tag);const w=new EventTarget();w.document=d;w.Event=Event;w.close=()=>{};
  vm.runInNewContext(script,{document:d,window:w,fetch:async()=>{if(offline)throw Error('offline');return {ok:true,json:async()=>data};},location:new URL('https://ola-hq.com/gdb-university/media.html'),Intl,Date,Error});
  await new Promise(resolve=>setTimeout(resolve,0));return {window:w};
}
test('catalog has 117 unique official sources and every real cover is present',()=>{
  assert.equal(catalog.items.length,117);assert.equal(new Set(catalog.items.map(x=>x.platform+':'+x.id)).size,117);
  assert.equal(catalog.items.filter(x=>x.platform==='youtube').length,13);
  assert.equal(catalog.items.filter(x=>x.platform==='instagram').length,104);
  for(const row of catalog.items){assert.ok(existsSync('gdb-university/'+row.thumbnail));assert.match(row.source,/^https:\/\/www\.(youtube\.com\/shorts|instagram\.com\/reel)\/[\w-]+\/?$/);}
  assert.equal(catalog.items[0].id,'DhBNkowRXbS');
});
test('initial view stays light, filters and search find real clips, more expands the results',async()=>{
  const dom=await page();const d=dom.window.document;
  assert.equal(d.querySelectorAll('.artist-feed-card').length,12);assert.equal(d.querySelectorAll('.artist-feed-screen iframe').length,0);
  d.querySelector('.artist-feed-more').click();assert.equal(d.querySelectorAll('.artist-feed-card').length,24);
  d.querySelector('[data-feed-filter=youtube]').click();assert.match(d.querySelector('.artist-feed-count').textContent,/13 clips/);
  assert.equal(d.querySelectorAll('.artist-feed-card').length,12);
  const input=d.querySelector('.artist-feed-search input');input.value='hypnosis';input.dispatchEvent(new dom.window.Event('input'));assert.equal(d.querySelectorAll('.artist-feed-card').length,3);
  input.value='no-such-clip';input.dispatchEvent(new dom.window.Event('input'));assert.match(d.querySelector('.artist-feed-empty').textContent,/No clips/);assert.ok(d.querySelector('.artist-feed-more').hidden);dom.window.close();
});
test('YouTube opens on explicit play, releases playback on close/pagehide, Reels keep their original links',async()=>{
  const dom=await page();const w=dom.window,d=w.document,dialog=d.querySelector('.artist-feed-player');
  const reel=d.querySelector('.artist-feed-cover');assert.equal(reel.tagName,'A');assert.match(reel.href,/instagram\.com\/reel\/DhBNkowRXbS/);assert.equal(reel.target,'_blank');
  d.querySelector('[data-feed-filter=youtube]').click();d.querySelector('button.artist-feed-cover').click();assert.ok(dialog.open);
  const frameURL=new URL(d.querySelector('.artist-feed-screen iframe').src);assert.match(frameURL.href,/youtube-nocookie\.com\/embed\/cvCh1GEac2A/);assert.equal(frameURL.searchParams.get('enablejsapi'),'1');assert.equal(frameURL.searchParams.get('origin'),'https://ola-hq.com');
  assert.equal(d.querySelector('video').dataset.pausedByFeed,'true');
  d.querySelector('.artist-feed-close').click();assert.equal(d.querySelectorAll('.artist-feed-screen iframe').length,0);
  d.querySelector('button.artist-feed-cover').click();w.dispatchEvent(new w.Event('pagehide'));assert.equal(d.querySelectorAll('.artist-feed-screen iframe').length,0);assert.equal(dialog.open,false);dom.window.close();
});
test('unknown hosts are excluded and a catalog failure leaves native source links available',async()=>{
  const bad=structuredClone(catalog);bad.items[0].source='https://example.invalid/';const dom=await page(bad);assert.match(dom.window.document.querySelector('.artist-feed-count').textContent,/116 clips/);dom.window.close();
  const failed=await page(catalog,true);assert.match(failed.window.document.querySelector('.artist-feed-count').textContent,/couldn’t load/);assert.match(html,/AYYBO on YouTube/);assert.match(html,/AYYBO on Instagram/);failed.window.close();
});
