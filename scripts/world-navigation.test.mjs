import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import assert from 'node:assert/strict';import test from 'node:test';import {fileURLToPath} from 'node:url';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),text=f=>fs.readFileSync(path.join(repo,f),'utf8');
test('App frame ownership, native world navigation and spatial orbital clearance',()=>{const groups=[];
function load(source,extras={}){const ctx={module:{exports:{}},URL,Math,queueMicrotask:f=>f(),...extras};vm.runInNewContext(source,ctx);return{api:ctx.module.exports,ctx}}
class Node{constructor(tag,attrs={}){this.tagName=tag.toUpperCase();this.attrs={...attrs};this.children=[];this.textContent='';this.hidden=false;this.dataset={};this.style={setProperty:(n,v)=>{this.attrs[n]=v}};this.outside=false;this.classList={contains:x=>(this.attrs.class||'').split(/\s/).includes(x)};}hasAttribute(n){return Object.hasOwn(this.attrs,n)}getAttribute(n){return this.attrs[n]??null}setAttribute(n,v){this.attrs[n]=v}removeAttribute(n){delete this.attrs[n]}toggleAttribute(n,v){if(v)this.attrs[n]='';else delete this.attrs[n]}closest(){return this.outside?{}:null}append(...nodes){for(const n of nodes){this.children.push(n);n.parent=this}}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}querySelectorAll(){return this.children}focus(){this.focused=true}}
let disconnected=0;class Observer{constructor(cb){this.cb=cb}observe(){}disconnect(){disconnected++}}
const frame=load(text('app/frame-navigation.js'),{MutationObserver:Observer}).api,doc={baseURI:'https://site.test/fpl-wave.html',head:new Node('head'),body:new Node('body'),documentElement:new Node('html'),createElement:t=>new Node(t)},home='https://site.test/';
const make=(href='index.html',label='OLA HQ')=>{const a=new Node('a',{href});a.textContent=label;return a};const cases=[];const add=(name,a,ok)=>cases.push({name,a,ok});add('canonical home',make(),true);add('accessible decorated home',new Node('a',{href:'/', 'aria-label':'Return to OLA HQ'}),true);add('native Arsenal',make('arsenal-wave.html','Arsenal'),false);add('club local',make('#club','LA OLA FC home'),false);add('unrelatedhome',make('index.html','Contact'),false);add('query',make('index.html?q=1'),false);add('fragment',make('index.html#worlds'),false);add('crossorigin',make('https://else.test/'),false);add('credentials',make('https://x:y@site.test/'),false);let a=make();a.attrs.download='';add('download',a,false);a=make();a.outside=true;add('dialog or optout',a,false);for(const t of cases)assert.equal(frame.isParentReturn(t.a,doc,home),t.ok,t.name);
const attrs=cases.map(x=>JSON.stringify(x.a.attrs));doc.querySelectorAll=s=>s.startsWith('[data-ola-app')?cases.map(x=>x.a).filter(x=>x.hasAttribute('data-ola-app-parent-return')):cases.map(x=>x.a);const bridge=frame.install(doc,home);assert.equal(doc.documentElement.getAttribute('data-ola-app-frame'),'owned');assert.equal(cases.filter(x=>x.a.hasAttribute('data-ola-app-parent-return')).length,2);assert.equal(doc.head.children.length,1);assert(doc.head.children[0].textContent.includes('html[data-ola-app-frame]'));bridge.destroy();assert(!doc.documentElement.hasAttribute('data-ola-app-frame'));assert.equal(doc.head.children.length,0);cases.forEach((x,i)=>assert.equal(JSON.stringify(x.a.attrs),attrs[i]));assert.equal(disconnected,1);groups.push({name:'Actual app-frame ownership predicates,11cases plus install/destroy preserve standalone/nativeArsenal/optouts/hrefs',status:'PASS'});
const rootListeners=new Map();const {api:mobile}=load(text('assets/shared/mobile-world-nav.js'),{MutationObserver:Observer,addEventListener:(n,f)=>rootListeners.set(n,f),removeEventListener:(n,f)=>{if(rootListeners.get(n)===f)rootListeners.delete(n)}});
const loc={href:'https://site.test/la-ola-de-amor/#/chapter/paris'};assert(mobile.activeLink('#/journey',loc,'#/chapter/'));assert(!mobile.activeLink('#/home',loc));assert(!mobile.activeLink('https://else.test/la-ola-de-amor/#/chapter/paris',loc));assert(!mobile.activeLink('../other/',loc));assert(mobile.activeLink('https://site.test/x/#a',{href:'https://site.test/x/#a'}));
for(const type of ['text','search','email','number','date'])assert(mobile.isTextEntry({tagName:'INPUT',type}));for(const type of ['range','checkbox','radio','button','submit'])assert(!mobile.isTextEntry({tagName:'INPUT',type}));assert(mobile.isTextEntry({tagName:'DIV',isContentEditable:true}));groups.push({name:'Mobile route/current-state and text-entry guards preserve native routes and audio range controls',status:'PASS'});
const nav=new Node('nav',{class:'ola-world-mobile-nav'}),buttons=['landing','albums','library','visuals'].map(x=>{const b=new Node('button');b.dataset.open=x;return b});nav.children=buttons;let modal=false,view='albums';const listeners=new Map();const page={documentElement:new Node('html'),body:new Node('body',{'data-ola-mobile-world':'wave26'}),activeElement:new Node('button'),querySelector:s=>s.startsWith('dialog')?(modal?{}:null):{id:view},querySelectorAll:()=>[nav],addEventListener:(n,f)=>listeners.set(n,f),removeEventListener:(n,f)=>{if(listeners.get(n)===f)listeners.delete(n)}};
mobile.sync(page,{href:'https://site.test/wave-26.html'});assert.equal(buttons[1].getAttribute('aria-current'),'page');assert(!nav.hidden);modal=true;mobile.sync(page,{href:'https://site.test/wave-26.html'});assert(nav.hidden);assert(page.body.hasAttribute('data-ola-world-dialog-open'));modal=false;page.activeElement={tagName:'INPUT',type:'search'};mobile.sync(page,{href:'https://site.test/wave-26.html'});assert(nav.hidden);assert(page.body.hasAttribute('data-ola-world-editing'));page.activeElement={tagName:'INPUT',type:'range'};view='library';mobile.sync(page,{href:'https://site.test/wave-26.html'});assert(!nav.hidden);assert.equal(buttons[2].getAttribute('aria-current'),'page');assert.equal(buttons[1].getAttribute('aria-current'),null);const handle=mobile.mount(page,{href:'https://site.test/wave-26.html'});assert.equal(listeners.size,3);assert.equal(mobile.mount(page,{href:'https://site.test/wave-26.html'}),null);assert.equal(listeners.size,3);handle.destroy();assert.equal(listeners.size,0);assert.equal(rootListeners.size,0);groups.push({name:'Actual mobile dock hides for modal/text entry, follows existing Wave view, preserves range controls and cleans listeners',status:'PASS'});

// The actual frame URL, rather than its fallback world label, controls chrome ownership.
for(const [url,world,expected]of [['https://site.test/fpl-wave.html','fpl',true],['https://site.test/our-polaroid-project/favorites/','polaroid',true],['https://site.test/our-polaroid-project/events/index.html','polaroid',true],['https://site.test/private-tools/index.html','fpl',false],['https://site.test/studio/arcade/','polaroid',false],['https://site.test/our-polaroid-project/private/','polaroid',false],['https://site.test/fpl-wave.html?q=1','fpl',false],['https://other.test/fpl-wave.html','fpl',false],['https://site.test/our-polaroid-project-lookalike/','polaroid',false],['https://site.test/collectibles/','fpl',false]])assert.equal(frame.canOwnDocument(url,home,world),expected,url);
assert(frame.canOwnDocument('https://site.test/repo/fpl-wave.html','https://site.test/repo/','fpl'));assert(!frame.canOwnDocument('https://site.test/repo2/fpl-wave.html','https://site.test/repo/','fpl'));
const shared=load(text('assets/shared/hq-return.js')).api;
const makePage=(url,off=false)=>{const head=new Node('head'),body=new Node('body',off?{'data-ola-mobile-nav':'off'}:{});return {baseURI:url,head,body,documentElement:new Node('html'),createElement:t=>new Node(t),querySelector(selector){if(selector.startsWith('script'))return head.children.find(x=>x.tagName==='SCRIPT'&&(x.hasAttribute('data-ola-mobile-nav-runtime')||x.src?.includes('assets/shared/mobile-world-nav.js')))||null;return body.children.find(x=>x.className==='ola-world-mobile-nav')||null;}};};
for(const suffix of ['','index.html','favorites/','favorites/index.html','events/','events/index.html']){const page=makePage('https://site.test/our-polaroid-project/'+suffix);assert(shared.mobileNavigation(page,'https://site.test/assets/shared/hq-return.js?v=abc123'));assert.equal(page.head.children.length,2);assert.equal(page.head.children[0].href,'https://site.test/assets/shared/mobile-world-nav.css?v=abc123');assert.equal(page.head.children[1].src,'https://site.test/assets/shared/mobile-world-nav.js?v=abc123');assert.equal(page.head.children[1].dataset.olaNavRoot,home);assert.equal(shared.mobileNavigation(page,'https://site.test/assets/shared/hq-return.js?v=abc123'),false);assert(mobile.ensurePolaroidDock(page,home));assert.equal(page.body.children.length,1);const dock=page.body.children[0];assert.equal(dock.children.length,5);assert.equal(dock.getAttribute('aria-label'),'Polaroid navigation');assert.deepEqual(dock.children.map(x=>x.href),['https://site.test/our-polaroid-project/#home','https://site.test/our-polaroid-project/#portfolio','https://site.test/our-polaroid-project/favorites/','https://site.test/our-polaroid-project/events/','https://site.test/our-polaroid-project/#about']);assert.equal(mobile.ensurePolaroidDock(page,home),false);}
for(const url of ['https://site.test/our-polaroid-project/private/','https://site.test/our-polaroid-project/favorites/?private=1','https://site.test/our-polaroid-project-lookalike/','https://site.test/studio/arcade/','https://site.test/private-tools/','https://other.test/our-polaroid-project/']){const page=makePage(url);assert.equal(shared.mobileNavigation(page,'https://site.test/assets/shared/hq-return.js?v=abc123'),false,url);assert.equal(mobile.ensurePolaroidDock(page,home),false,url);assert.equal(page.head.children.length+page.body.children.length,0);}
const opted=makePage('https://site.test/our-polaroid-project/favorites/',true);assert.equal(shared.mobileNavigation(opted,'https://site.test/assets/shared/hq-return.js'),false);assert.equal(mobile.ensurePolaroidDock(opted,home),false);
const staticPage=makePage('https://site.test/our-polaroid-project/');const existing=new Node('script');existing.src='https://site.test/assets/shared/mobile-world-nav.js?v=old';staticPage.head.append(existing);assert.equal(shared.mobileNavigation(staticPage,'https://site.test/assets/shared/hq-return.js?v=abc123'),false);assert.equal(staticPage.head.children.length,1);
const repoPage=makePage('https://site.test/repo/our-polaroid-project/events/');assert(shared.mobileNavigation(repoPage,'https://site.test/repo/assets/shared/hq-return.js?v=def'));assert(mobile.ensurePolaroidDock(repoPage,'https://site.test/repo/'));assert.equal(repoPage.body.children[0].children[2].href,'https://site.test/repo/our-polaroid-project/favorites/');
groups.push({name:'Actual public Polaroid multi-document loader/dock destinations, revision propagation, subpath deployment, optout/idempotence and unrelated/private-route refusals; actual frame-document guard',status:'PASS'});

// Tilted rings cross the globe in projection. Clearance belongs in 3D;
// requiring every projected point outside the globe flattens the atom silhouette.
const orbit=load(text('hq-orbital-scene.js')).api;
assert(orbit.flight(0).position.every(Number.isFinite));
const modelBytes=fs.readFileSync(path.join(repo,'assets/models/ola-hq-sculpted-globe-v7.glb'));
const model=load(text('hq-globe-model.js'),{TextDecoder}).api.decode(modelBytes.buffer.slice(modelBytes.byteOffset,modelBytes.byteOffset+modelBytes.byteLength));
assert.equal(model.json.extras.radius,.87);
assert(Math.abs(orbit.globeMaskRadius*.77-model.json.extras.radius)<1e-12,'Depth mask matches the rendered solid-body scale');
const body=model.primitives.find(p=>p.material===0);assert(body);
for(const n of new Set(body.indices))assert(Math.abs(Math.hypot(...body.positions.slice(n*3,n*3+3))-.87)<1e-6,'Use indexed solid-body vertices, not shared decorative vertex bounds');
let maxOrthError=0,totalNear=0,totalFar=0;
for(let i=0;i<3;i++){
 const R=orbit.ringRadii[i];let near=0,far=0;
 assert(R-.04>orbit.globeMaskRadius+.08,'Solid tube plus glow clears the globe in 3D');
 for(let phase=0;phase<=Math.PI*2/.58;phase+=.09){
  const basis=orbit.ringBasis(i,phase);
  for(let k=0;k<3;k++)maxOrthError=Math.max(maxOrthError,Math.abs(Math.hypot(...basis.slice(k*3,k*3+3))-1));
  for(let u=0;u<Math.PI*2;u+=.04)for(let v=0;v<Math.PI*2;v+=Math.PI/4){
   const r=R+Math.cos(v)*.04,p=[Math.cos(u)*r,Math.sin(u)*r,Math.sin(v)*.04];
   const q=[0,1,2].map(k=>basis[k]*p[0]+basis[k+3]*p[1]+basis[k+6]*p[2]);
   assert(Math.hypot(...q)>orbit.globeMaskRadius+.08);
   const distance=Math.hypot(q[0],q[1])/(1-q[2]*.07);
   if(distance<orbit.globeMaskRadius){
    const maskDepth=Math.sqrt(orbit.globeMaskRadius**2-distance**2);
    if(q[2]>0){assert(q[2]>maskDepth,'Near crossing remains ahead of the corrected depth mask');near++;}
    else{assert(q[2]<maskDepth,'Far crossing is occluded by the globe');far++;}
   }
  }
 }
 totalNear+=near;totalFar+=far; // Outer planes may legitimately clear the body in projection.
}
assert(totalNear>0&&totalFar>0,'Tilted system includes both visible near and occluded far crossings');
assert(maxOrthError<1e-12);assert.equal(orbit.growth(0,7,true),1);
groups.push({name:'Full precession/tube/glow 3D clearance with near-visible/far-occluded crossings and reduced motion',status:'PASS'});

assert.equal(groups.length,5);
});

test('Wave26 Gifts retains one live banner and the same persistent native mobile destinations',async()=>{
 const {withWorldTopBar,withHQReturn}=await import('./shared-world-style.mjs');
 const {createHash}=await import('node:crypto');
 const pin=file=>createHash('sha256').update(text(file)).digest('hex').slice(0,12);
 const gifts=text('wave-26-gifts.html'),style=text('assets/wave26/gifts/gifts.css'),shared=text('assets/shared/mobile-world-nav.css');
 const compiled=withWorldTopBar(withHQReturn(gifts,'wave-26-gifts.html','a'.repeat(40)),'wave-26-gifts.html');
 assert.equal((compiled.match(/data-ola-world-top /g)||[]).length,1);
 assert.match(compiled,/<\/nav><header class="w26-gift-header">/);
 assert.match(style,/nav\.ola-world-top\[data-ola-world-top\]\+\.w26-gift-header\{display:none\}/);
 assert.match(gifts,/<a class="w26-gift-brand" href="#w26-gift-top" aria-label="WAVE26 song gifts">/);
 assert.match(gifts,/<body[^>]*data-ola-mobile-world="wave26">/);
 assert(gifts.includes('assets/wave26/gifts/gifts.css?v='+pin('assets/wave26/gifts/gifts.css')));
 assert(gifts.includes('assets/shared/mobile-world-nav.css?v='+pin('assets/shared/mobile-world-nav.css')));
 assert.match(style,/\.w26-gift-page \.ola-world-mobile-nav\{--ola-world-nav-count:5\}/);
 assert.match(shared,/@media\(max-width:760px\)/);
 assert.match(shared,/body\[data-ola-mobile-world\] \.ola-world-mobile-nav,body\[data-ola-mobile-world\] \.collectibles-mobile-nav\{position:fixed/);
 assert.match(shared,/body\[data-ola-mobile-world\]\{--ola-world-dock-space:calc\(80px \+ env\(safe-area-inset-bottom,0px\)\);padding-bottom:var\(--ola-world-dock-space\)/);
 assert.match(gifts,/Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; font-src 'self'; style-src 'self'; script-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'"/);
 const docks=[...gifts.matchAll(/<nav class="ola-world-mobile-nav"[^>]*>[\s\S]*?<\/nav>/g)];
 assert.equal(docks.length,1);
 const dock=docks[0][0];
 assert(!dock.includes('style='));
 assert.deepEqual([...dock.matchAll(/<a href="([^"]+)"[^>]*><span aria-hidden="true">[^<]*<\/span><span>([^<]+)<\/span><\/a>/g)].map(m=>m.slice(1)),[
  ['wave-26.html','Home'],['wave-26.html#albums','Albums'],['wave-26.html#library','Library'],['wave-26.html#visuals','Films'],['wave-26-gifts.html','Gifts']
 ]);
 assert.match(dock,/<a href="wave-26-gifts\.html" aria-current="page">/);
 assert.equal((dock.match(/aria-current="page"/g)||[]).length,1);
 assert.match(gifts,/<a class="w26-gift-button" href="contact\.html#hq">Discuss a song gift<\/a>/);
 assert.match(gifts,/<a class="w26-gift-button w26-gift-button-dark" href="contact\.html#hq">Discuss a song gift<\/a>/);
 const appIndex=text('app/index.html'),appSource=text('app/app.js'),frameSource=text('app/frame-navigation.js');
 assert(appIndex.includes('frame-navigation.js?v='+pin('app/frame-navigation.js')));
 assert(appIndex.includes('app.js?v='+pin('app/app.js')));
 // The embedding shell must own chrome on the same exact Gifts document, including its anchor links.
 const frameContext={module:{exports:{}},URL};
 vm.runInNewContext(frameSource,frameContext);
 const {canOwnDocument}=frameContext.module.exports;
 const home='https://site.test/';
 for(const [url,world,expected]of [
  ['https://site.test/wave-26.html','wave26',true],
  ['https://site.test/wave-26-gifts.html','wave26',true],
  ['https://site.test/wave-26-gifts.html#w26-gift-idea','wave26',true],
  ['https://site.test/wave-26-gifts.html?draft=1','wave26',false],
  ['https://site.test/wave-26-gifts-preview.html','wave26',false],
  ['https://other.test/wave-26-gifts.html','wave26',false],
  ['https://site.test/wave-26-gifts.html','polaroid',false]
 ])assert.equal(canOwnDocument(url,home,world),expected,url);
 assert(canOwnDocument('https://site.test/repo/wave-26-gifts.html','https://site.test/repo/','wave26'));
 assert.match(text('assets/shared/hq-return.css'),/html\[data-ola-app-frame="owned"\] nav\.ola-world-top\[data-ola-world-top\]\{display:none\}/);
 // Execute the actual app route classifier without requiring an existing selected world.
 const start=appSource.indexOf('function isAllowed('),end=appSource.indexOf('function isWorldHome(',start);
 assert(start!==-1&&end>start);
 const classifier={URL,ROOT:new URL(home),rootPath:'/',worlds:{wave26:{path:'wave-26.html'}},current:null};
 vm.runInNewContext(appSource.slice(start,end),classifier);
 assert.equal(classifier.matchWorld(home+'wave-26-gifts.html'),'wave26');
 assert.equal(classifier.matchWorld(home+'wave-26.html#albums'),'wave26');
 assert.equal(classifier.matchWorld(home+'wave-26-gifts-preview.html'),null);
 assert.equal(classifier.matchWorld('https://other.test/wave-26-gifts.html'),null);
});

test('Audited native and shared world chrome plus League mobile destinations',async()=>{
 const {withWorldTopBar,withHQReturn}=await import('./shared-world-style.mjs');
 const {createHash}=await import('node:crypto');
 const pin=p=>createHash('sha256').update(text(p)).digest('hex').slice(0,12);
 const build=(p,s=text(p))=>withWorldTopBar(withHQReturn(s,p,'a'.repeat(40)),p);
 for(const p of ['wu-wei-wave.html','willpwr-wave.html','offbrand-wave.html','capybara-wave.html','our-polaroid-project/index.html','our-polaroid-project/favorites/index.html']){
  const s=text(p),strip=s.match(/<div class="hq-return">[\s\S]*?<\/div>/)?.[0];assert(strip,p);assert.equal(build(p),withHQReturn(s,p,'a'.repeat(40)),p);assert.equal((build(p,s.replace(strip,'')).match(/data-ola-world-top /g)||[]).length,1,p);
 }
 for(const p of ['la-ola-cinema-club/stats/index.html','la-ola-cinema-club/guide/index.html','la-ola-cinema-club/what-if/index.html']){
  const strip='<div class="cinema-entry-links"><a class="hq-return" href="../../">OLA HQ</a><a class="cinema-home-return" href="../">Cinema Home</a></div>',s=text(p),out=build(p),header=s.match(/<header\b[^>]*>[\s\S]*?<\/header>/)?.[0];assert(s.includes(strip));assert(!out.includes(strip));assert.equal((out.match(/data-ola-world-top /g)||[]).length,1);assert(out.includes(header));const extra=strip.replace('</div>','<a href="#extra">More</a></div>');assert(build(p,s.replace(strip,extra)).includes(extra));
 }
 for(const p of ['our-polaroid-project/events/index.html','wave-26.html','wave-26-gifts.html','collectibles/index.html','simulation-wave/index.html','fpl-wave.html','fpl-league-hq.html','arsenal-wave.html'])assert.equal((build(p).match(/data-ola-world-top /g)||[]).length,1,p);
 const league=text('fpl-league-hq.html'),dock=league.match(/<nav class="ola-world-mobile-nav"[^>]*>[\s\S]*?<\/nav>/)?.[0];assert(dock);assert(league.includes('assets/shared/mobile-world-nav.css?v='+pin('assets/shared/mobile-world-nav.css')));assert(league.includes('data-ola-mobile-world="lofc"'));assert(league.includes('class="league-side-nav"'));assert.deepEqual([...dock.matchAll(/<a href="([^"]+)"/g)].map(m=>m[1]),['fpl-wave.html#club','fpl-wave.html#season-2026','fpl-league-hq.html','fpl-wave.html#squad','arsenal-wave.html']);assert.match(dock,/<a href="fpl-league-hq\.html" aria-current="page">/);assert(text('app/index.html').includes('frame-navigation.js?v='+pin('app/frame-navigation.js')));assert(text('app/index.html').includes('app.js?v='+pin('app/app.js')));
 const frameCtx={module:{exports:{}},URL};vm.runInNewContext(text('app/frame-navigation.js'),frameCtx);const {canOwnDocument}=frameCtx.module.exports,home='https://site.test/';for(const [p,w]of [['fpl-league-hq.html','fpl'],['wu-wei-wave.html','wu-wei'],['willpwr-wave.html','willpwr'],['offbrand-wave.html','offbrand'],['capybara-wave.html','capybara']]){assert(canOwnDocument(home+p,home,w));assert(canOwnDocument(home+p+'#section',home,w));assert(!canOwnDocument(home+p+'?draft=1',home,w));assert(!canOwnDocument('https://else.test/'+p,home,w));assert(!canOwnDocument(home+p,home,'polaroid'));}
 assert(!canOwnDocument(home+'fpl-publication.html?issue=fantasy2026',home,'fpl'));assert(!canOwnDocument(home+'arsenal-wave.html',home,'arsenal'));
});
