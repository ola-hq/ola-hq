import test from 'node:test';import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {withHQReturn,withWorldCursor,withWorldTopBar} from './shared-world-style.mjs';
import {targetHTML} from './frontend-domain-projection.mjs';
const {homeURL,decorate,mount,MARK,DISPLAY_MARK}=createRequire(import.meta.url)('../assets/shared/hq-return.js');
const script='https://ola-hq.github.io/ola-hq/assets/shared/hq-return.js?v=revision';
class E{
 constructor(tag='a',attrs={},text=''){this.tagName=tag.toUpperCase();this.nodeType=1;this.attrs={...attrs};this.textContent=text;this.children=[];this.listeners=[];}
 getAttribute(k){return this.attrs[k]??null;}hasAttribute(k){return Object.hasOwn(this.attrs,k);}setAttribute(k,v){this.attrs[k]=v;}
 closest(){return this.excluded?this:null;}querySelector(){return this.artNodes?.[0]||(this.hasMark?{}:null);}querySelectorAll(selector){return selector==='img,svg,picture'?(this.artNodes||[]):(this.links||[]);}
 replaceChildren(...children){this.children=children;}addEventListener(...args){this.listeners.push(args);}
}
const documentFor=(links=[],baseURI='https://ola-hq.github.io/ola-hq/our-polaroid-project/evo/')=>({baseURI,body:new E('body'),querySelectorAll:()=>links,createElement:tag=>new E(tag)});
test('only exact published HQ home destinations qualify; siblings, external, query, hash, credentials and insecure URLs do not',()=>{
 for(const u of ['https://ola-hq.github.io/ola-hq/','https://ola-hq.github.io/ola-hq/index.html','https://ola-hq.com/','https://ola-hq.com/index.html'])assert.equal(homeURL(u,script),true,u);
 for(const u of ['https://ola-hq.github.io/other/','https://ola-hq.github.io/ola-hq/app/','https://ola-hq.com.evil.test/','https://evil.test/','https://ola-hq.com/?admin=1','https://ola-hq.com/#private','https://name@ola-hq.com/','http://ola-hq.com/','javascript:alert(1)'])assert.equal(homeURL(u,script),false,u);
});
test('branding retains the original relative href, accessible name, target, rel and anchor handler',()=>{
 const a=new E('a',{href:'../../','aria-label':'Return to OLA HQ',target:'_blank',rel:'noopener'},'Return to OLA HQ'),doc=documentFor([a]);const handler=()=>{};a.onclick=handler;
 assert.equal(decorate(a,doc,script),true);assert.equal(a.getAttribute('href'),'../../');assert.equal(a.getAttribute('aria-label'),'Return to OLA HQ');assert.equal(a.getAttribute('target'),'_blank');assert.equal(a.getAttribute('rel'),'noopener');assert.equal(a.onclick,handler);
 assert.equal(a.children[0].src,'https://ola-hq.github.io/ola-hq/'+DISPLAY_MARK);assert.equal(a.children[0].alt,'');assert.equal(a.children.length,1);assert.equal(a.children[0].width,2526);assert.equal(a.children[0].height,680);assert.equal(a.children[0].getAttribute('aria-hidden'),'true');assert.equal(DISPLAY_MARK,'assets/brand/hq-approved-20261215/horizontal-cc708d747cc1.webp');assert.equal(decorate(a,doc,script),false);
});
test('foreign links, download actions, existing marks, viewer/dialog controls and explicit opt-outs remain byte-equivalent objects',()=>{
 const rows=[new E('a',{href:'https://evil.test/'},'OLA HQ'),new E('a',{href:'../../',download:''},'OLA HQ'),new E('a',{href:'../../'},'Open image'),new E('a',{href:'../../','data-ola-hq-return':'off'},'OLA HQ')];
 const logo=new E('a',{href:'../../'},'OLA HQ');logo.hasMark=true;const dialog=new E('a',{href:'../../'},'OLA HQ');dialog.excluded=true;rows.push(logo,dialog);
 for(const a of rows){const before=JSON.stringify(a);assert.equal(decorate(a,documentFor(),script),false);assert.equal(JSON.stringify(a),before);}
});
test('late world-navigation insertion is enhanced once, own mutations do not loop, destroy disconnects',()=>{
 let callback,disconnected=false;class Observer{constructor(fn){callback=fn;}observe(_node,opts){assert.deepEqual(opts,{childList:true,subtree:true});}disconnect(){disconnected=true;}}
 const first=new E('a',{href:'../../'},'← Return to OLA HQ'),doc=documentFor([first]),instance=mount(doc,script,Observer);assert.equal(first.children.length,1);
 const late=new E('a',{href:'../../'},'OLA HQ'),wrapper=new E('nav');wrapper.links=[late];callback([{addedNodes:[{nodeType:3},wrapper]}]);assert.equal(late.children.length,1);const mark=late.children[0];callback([{addedNodes:late.children}]);assert.equal(late.children[0],mark);instance.destroy();assert.equal(disconnected,true);
});
test('HQ app iframe base URI and later custom-root publication resolve the same existing mark',()=>{
 const a=new E('a',{href:'../index.html'},'OLA HQ'),doc=documentFor([a],'https://ola-hq.com/gdb-university/media.html'),rootScript='https://ola-hq.com/assets/shared/hq-return.js?v=x';assert.equal(decorate(a,doc,rootScript),true);assert.equal(a.children[0].src,'https://ola-hq.com/'+DISPLAY_MARK);assert.equal(a.getAttribute('href'),'../index.html');
});
test('public entry injection preserves all authored content, is idempotent, and keeps nested asset paths valid in either target',()=>{
 const source='<!doctype html><html><head><title>Original world</title></head><body><a href="../../">Return to OLA HQ</a><script>const text="OLA HQ";</script></body></html>';
 const path='our-polaroid-project/events/day-trip-2022/index.html',revision='1234567890abcdef';const actual=withHQReturn(source,path,revision);
 const addition='<link rel="stylesheet" data-ola-hq-return-style href="../../../assets/shared/hq-return.css?v=1234567890ab"><script defer data-ola-hq-return-runtime src="../../../assets/shared/hq-return.js?v=1234567890ab"></script>';
 assert.equal(actual.replace(addition,''),source);assert.equal(withHQReturn(actual,path,revision),actual);assert.ok(withHQReturn(withWorldCursor(source,path,revision),path,revision).includes('data-ola-hq-return-runtime'));assert.equal(targetHTML(actual,'custom-root'),actual);
});
test('redirects, analytics, private Tools documents and existing HQ home identity receive no return runtime',()=>{
 const html='<html><head></head><body>Original</body></html>';for(const path of ['index.html','analytics/index.html','private-tools/index.html','private-tools/documents/book.html'])assert.equal(withHQReturn(html,path,'rev'),html);
 assert.equal(withHQReturn('<html><head><meta http-equiv="refresh" content="0;url=other/"></head><body></body></html>','legacy.html','rev'),'<html><head><meta http-equiv="refresh" content="0;url=other/"></head><body></body></html>');
});

test('only the one exact official HQ image may become the approved complete lockup; world marks, wrappers, extra art and foreign destinations stay untouched',()=>{
 const doc=documentFor([], 'https://ola-hq.github.io/ola-hq/app/');
 const a=new E('a',{href:'../index.html','aria-label':'Return to the OLA HQ website',class:'brand-globe'},'OLA HQ');
 a.artNodes=[new E('img',{src:'../assets/entrances/ola-hq-globe-only-header-20261007.webp'})];const handler=()=>{};a.onclick=handler;
 assert.equal(decorate(a,doc,script),true);assert.equal(a.getAttribute('href'),'../index.html');assert.equal(a.getAttribute('aria-label'),'Return to the OLA HQ website');assert.equal(a.onclick,handler);assert.equal(a.children.length,1);assert.equal(a.children[0].width,2526);assert.equal(a.children[0].height,680);
 const rows=[
  [new E('img',{src:'../assets/other-brand.webp'})],
  [new E('img',{src:'https://other.test/ola-hq-globe-only-header-20261007.webp'})],
  [new E('img',{src:'../assets/entrances/ola-hq-globe-only-header-20261007.webp?v=other'})],
  [new E('picture')],
  [new E('svg')],
  [new E('img',{src:'../assets/entrances/ola-hq-globe-only-header-20261007.webp'}),new E('img',{src:'../other.webp'})],
  [new E('picture'),new E('img',{src:'../assets/entrances/ola-hq-globe-only-header-20261007.webp'})]
 ];
 for(const artNodes of rows){const link=new E('a',{href:'../index.html'},'OLA HQ');link.artNodes=artNodes;const before=JSON.stringify(link);assert.equal(decorate(link,doc,script),false);assert.equal(JSON.stringify(link),before);}
 for(const attrs of [{href:'../our-polaroid-project/'},{href:'../index.html',download:''},{href:'../index.html','data-ola-hq-return':'off'}]){const link=new E('a',attrs,'OLA HQ');link.artNodes=[new E('img',{src:'../assets/entrances/ola-hq-globe-only-header-20261007.webp'})];assert.equal(decorate(link,doc,script),false);}
});
test('official-mark exception resolves nested and custom-root links without changing root homepage injection exclusion',()=>{
 for(const row of [
  {base:'https://ola-hq.github.io/ola-hq/our-polaroid-project/events/day-trip-2022/',href:'../../../',image:'../../../assets/entrances/ola-hq-globe-only-header-20261007.webp',runtime:script},
  {base:'https://ola-hq.com/gdb-university/media.html',href:'../',image:'../assets/entrances/ola-hq-globe-only-header-20261007.webp',runtime:'https://ola-hq.com/assets/shared/hq-return.js?v=x'}
 ]){const link=new E('a',{href:row.href,class:'wordmark globe-lockup'},'OLA HQ');link.artNodes=[new E('img',{src:row.image})];assert.equal(decorate(link,documentFor([],row.base),row.runtime),true);assert.equal(link.getAttribute('href'),row.href);}
 const html='<html><head></head><body><a class="wordmark globe-lockup" href="index.html">OLA HQ</a></body></html>';assert.equal(withHQReturn(html,'index.html','rev'),html);
});

test('world top bar orders HQ, world Home, and world identity; deep routes stay relative',()=>{
 const rev='1234567890ab';
 const chrome='<html><head></head><body><a class="skip" href="#main">Skip</a><header><nav><a href="#section">A section</a></nav></header></body></html>';
 for(const [path,back,home,label] of [
  ['la-ola-cinema-club/films/primate/index.html','../../../index.html','../../index.html','La Ola Cinema Club'],
  ['wave-26-gifts.html','index.html','wave-26.html','WAVE26'],
  ['our-polaroid-project/events/index.html','../../index.html','../index.html','Our Polaroid Wave'],
  ['la-ola-de-amor/index.html','../index.html','index.html','La Ola de Amor'],
  ['collectibles/index.html','../index.html','index.html','OLA Collectibles']]){
  const out=withWorldTopBar(withHQReturn(chrome,path,rev),path);
  const links=[...out.matchAll(/class="ola-world-top-(parent|home|brand)" href="([^"]+)"/g)].map(m=>m.slice(1));
  assert.deepEqual(links,[['parent',back],['home',home],['brand',home]]);
  assert.ok(out.includes('aria-label="'+label+' home"'));
  assert.ok(out.indexOf('class="skip"')<out.indexOf('data-ola-world-top'));
  assert.ok(out.includes('<header><nav><a href="#section">A section</a>'));
  assert.equal(withWorldTopBar(out,path),out);
 }
 for(const path of ['index.html','studio/arcade/index.html','private-tools/index.html','la-ola-de-amor/scan/app/index.html','la-ola-cinema-club/screenings/index.html']){
  const out=withHQReturn(chrome,path,rev);assert.equal(withWorldTopBar(out,path),out);
 }
});

test('GDB home keeps the centered campus announcement and returns to HQ only in the footer',()=>{
 const path='gdb-university/index.html';
 const source=readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const prepared=withHQReturn(withWorldCursor(source,path,'header-check'),path,'header-check');
 const actual=withWorldTopBar(prepared,path);
 assert.equal(actual,prepared);
 assert.doesNotMatch(actual,/data-ola-world-top|data-ola-duplicate-top-return/);
 const [top,body]=actual.split('<main id="main">');
 assert.match(top,/<html[^>]* data-gdb-home\b/);
 assert.match(top,/<div class="parentbar" data-gdb-campus-header><span>GDB WAVE · CAMPUS IS OPEN<\/span><\/div><header class="sitehead">/);
 assert.doesNotMatch(top,/OLA HQ|href="\.\.\/index\.html"/);
 assert.ok(top.includes('href="#main"')&&top.includes('aria-controls="campus-nav"')&&top.includes('id="campus-nav"'));
 assert.equal((body.match(/href="\.\.\/index\.html"/g)||[]).length,1);
 assert.match(body,/<footer\b[\s\S]*?<a href="\.\.\/index\.html">OLA HQ<\/a>[\s\S]*?<\/footer>/);
 const css=readFileSync(new URL('../gdb-university/gdbu.css',import.meta.url),'utf8');
 assert.match(css,/html\[data-gdb-home\] \.parentbar\{[^}]*justify-content:center/);
 assert.match(css,/html\[data-gdb-home\] \.sitehead\{[^}]*backdrop-filter:none/);
});

 test('all campus subpages retain their own header without a duplicate world-navigation bar',()=>{
  for(const name of ['academics','archives','campus-life','faculty','media','store','records','orientation','low-end-studies','dancefloor-physics','club-science']){
   const path='gdb-university/'+name+'.html',source=readFileSync(new URL('../'+path,import.meta.url),'utf8'),prepared=withHQReturn(source,path,'campus-pages'),out=withWorldTopBar(prepared,path);
   assert.doesNotMatch(out,/data-ola-world-top/);assert.match(out,/<header class="sitehead">/);assert.ok(out.includes('id="campus-nav"'));
   assert.equal(withWorldTopBar(out,path),out);
   const originalMain=source.slice(source.indexOf('<main')),projectedMain=out.slice(out.indexOf('<main'));assert.equal(projectedMain,originalMain);
   if(source.includes('<div class="parentbar">'))assert.match(out,/<div class="parentbar" data-gdb-campus-header><span style="text-align:left">/);
  }
 });
