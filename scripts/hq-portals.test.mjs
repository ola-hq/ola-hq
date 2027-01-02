import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {targetHTML} from './frontend-domain-projection.mjs';
const read = p => readFileSync(new URL('../'+p, import.meta.url),'utf8');

test('Labs is a real same-origin app destination and discovery is the last entrance', () => {
  const js=read('app/app.js'), html=read('app/index.html');
  const registry=js.slice(js.indexOf('const worlds ='),js.indexOf('const rootPath'));
  const functions=js.slice(js.indexOf('const urlFor ='),js.indexOf('function isWorldHome'));
  for(const root of ['https://ola-hq.com/','https://ola-hq.github.io/ola-hq/']) {
    const api=new Function('location',"const ROOT=new URL('../',location.href);let current=null;"+registry+"const rootPath=ROOT.pathname;"+functions+'return {isAllowed,matchWorld,urlFor};')({href:root+'app/'});
    assert.equal(api.urlFor('labs').href,root+'lab/');
    assert.equal(api.matchWorld(root+'studio/001/#threshold'),'labs');
    assert.equal(api.isAllowed('https://elsewhere.example/studio/'),false);
  }
  const entrances=[...html.matchAll(/<(?:button|a) class="world-card[^>]*>[\s\S]*?<\/(?:button|a)>/g)].map(m=>m[0]);
  assert.match(entrances.at(-1),/data-world="what-wave"/);
  assert.equal(entrances.filter(card=>card.includes('data-world="what-wave"')).length,1);
  assert.equal(entrances.filter(card=>card.includes('data-world="labs"')).length,1);
  assert.ok(html.includes('<strong>OLA Labs Beta</strong>'));
});

test('core banners keep authored identities and a single semantic name; Wave26 uses its current raised26 name', () => {
  for(const [path,tag] of [['index.html','h2'],['app/index.html','strong']]) {
    const html=read(path);
    const headings=[...html.matchAll(new RegExp('<'+tag+' class="launcher-brand-title(?: [^"]*)?">([\\s\\S]*?)</'+tag+'>','g'))];
    assert.equal(headings.length,path==='index.html'?5:6);
    for(const [,body] of headings) {
      if(body.includes('wave26-brand-name')){assert.equal(body,'<span class="wave26-brand-name" aria-hidden="true"><span data-wave26-word="WAVE"><sup data-wave26-number="26"></sup></span></span><span class="launcher-brand-name">Wave26</span>');continue;}if(body.includes('launcher-brand-mark--amor')){assert.equal((body.match(/<img\b/g)||[]).length,1);assert.match(body,/amor-05(?:-light)?-[a-f0-9]{12}\.webp/);assert.match(body,/width="1800" height="500"/);}else if(body.includes('launcher-brand-mark--collectibles')){assert.equal((body.match(/<img\b/g)||[]).length,1);assert.equal((body.match(/class="launcher-brand-emblem(?: [^"]*)?"/g)||[]).length,0);assert.match(body,new RegExp('collectibles-horizontal-'+(path==='index.html'?'on-light':'on-dark')+'-[a-f0-9]{12}\\.png'));assert.match(body,/width="1800" height="800"/);}else if(body.includes('launcher-brand-mark--gdb')){assert.equal((body.match(/<img\b/g)||[]).length,1);assert.match(body,/gdb-university\/assets\/gdb-polish\/gdb-wordmark\.webp/);assert.match(body,/width="1200" height="400"/);}else assert.equal((body.match(/class="launcher-brand-emblem(?: [^"]*)?"/g)||[]).length,1);
      assert.equal((body.match(/class="launcher-brand-name"/g)||[]).length,1);
      for(const image of body.matchAll(/<img[^>]*>/g))assert.match(image[0],/alt="" aria-hidden="true"/);
    }
    const fc=html.match(new RegExp('<'+tag+' class="club-cover-name">([\\s\\S]*?)</'+tag+'>'))[1];
    assert.equal((fc.match(/<img\b/g)||[]).length,1);assert.match(fc,/fc-05(?:-light)?-[a-f0-9]{12}\.webp/);assert.match(fc,/width="1600" height="430"/);
    assert.equal(fc.replace(/<[^>]+>/g,''),'LA OLA FC');
    assert.ok(!html.includes('la-ola-fc-crest-transparent.png'));
  }
  assert.match(read('app/style.css'),/active-world-brand-mark--blockbuster\{filter:brightness\(0\) invert\(1\);background:none/);assert.doesNotMatch(read('app/style.css'),/launcher-brand-emblem\{[^}]*filter:brightness/);
  assert.ok(read('app/index.html').includes('src="../la-ola-cinema-club/assets/brand/la-ola-emblem-v2.webp"'));
  assert.ok(!read('app/style.css').includes('padding:5px 8px;background:#F6EFE2'));
  assert.match(read('index.html'),/<source media="\(max-width:760px\)" srcset="assets\/brand\/approved-20261215\/hq-01-0a2b499f6500.webp">/);
  assert.match(read('index.html'),/<img src="assets\/brand\/hq-approved-20261215\/horizontal-cc708d747cc1\.webp" width="2526" height="680" alt="">/);
});

test('late old identity failure cannot erase a newer selection; current failure keeps its accessible name', () => {
  const js=read('app/app.js');
  const body=js.slice(js.indexOf('const WORLD_BRAND_MARKS'),js.indexOf('function renderNav'));
  const label={children:[],classList:{toggle(){},remove(){}},replaceChildren(...items){this.children.forEach(n=>n.parentNode=null);this.children=items;items.forEach(n=>n.parentNode=this)},set textContent(value){this.replaceChildren();this.text=value}};
  const document={createElement(tag){return {tag,parentNode:null,children:[],events:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},append(item){this.children.push(item);item.parentNode=this},set textContent(value){this.children.forEach(n=>n.parentNode=null);this.children=[];this.text=value},addEventListener(type,fn){this.events[type]=fn}}}};
  const render=new Function('label','document','ROOT','worlds','urlFor','openWorld',body+'return renderWorldIdentity;')(label,document,new URL('https://ola-hq.com/'),{polaroid:{name:'Our Polaroid Wave'},wave26:{name:'Wave26'},fpl:{name:'LA OLA FC'},blockbuster:{name:'La Ola Cinema Club'},'la-ola':{name:'La Ola de Amor'},collectibles:{name:'OLA Collectibles'}},()=>new URL('https://ola-hq.com/collectibles/'),()=>{});
  render('polaroid');const old=label.children[1];assert.equal(old.alt,'Our Polaroid Wave');
  render('wave26');assert.equal(label.children.length,1);const current=label.children[0];assert.equal(current.tag,'span');assert.equal(current.className,'wave26-brand-name');assert.deepEqual(current.attrs,{role:'img','aria-label':'Wave26'});assert.equal(current.children.length,1);assert.deepEqual(current.children[0].attrs,{'aria-hidden':'true'});assert.equal(current.children[0].text,'WAVE');assert.equal(current.children[0].children[0].tag,'sup');assert.equal(current.children[0].children[0].text,'26');old.events.error();assert.equal(label.children[0],current);
  render('fpl');const staleWhole=label.children[0];render('wave26');const newer=label.children[0];staleWhole.events.error();assert.equal(label.children[0],newer);render('fpl');label.children[0].events.error();assert.equal(label.text,'LA OLA FC');
  render('fpl');assert.equal(label.children.length,1);assert.equal(label.children[0].alt,'LA OLA FC');assert.match(label.children[0].src,/fc-05-c87e4a454338.webp$/);
  const oldFC=label.children[0];render('la-ola');assert.equal(label.children.length,1);const amor=label.children[0];assert.equal(amor.alt,'La Ola de Amor');assert.match(amor.src,/amor-05-8b8ee64874f5.webp$/);oldFC.events.error();assert.equal(label.children[0],amor);amor.events.error();assert.equal(label.text,'La Ola de Amor');
  render('collectibles');assert.equal(label.children.length,1);const home=label.children[0],collectibles=home.children[0];assert.equal(home.href,'https://ola-hq.com/collectibles/');assert.equal(collectibles.alt,'OLA Collectibles');assert.match(collectibles.src,/collectibles-horizontal-on-dark-79c74d7eff52\.png$/);assert.equal(collectibles.width,1800);assert.equal(collectibles.height,800);render('fpl');const selectedFC=label.children[0];collectibles.events.error();assert.equal(label.children[0],selectedFC);render('collectibles');const currentHome=label.children[0];currentHome.children[0].events.error();assert.equal(currentHome.text,'OLA Collectibles');assert.equal(currentHome.href,'https://ola-hq.com/collectibles/');
  render('blockbuster');assert.match(label.children[0].src,/la-ola-emblem-v2.webp$/);assert.equal(label.children[1].alt,'La Ola Cinema Club');
});

// Match each door as a unit. The category can precede a heading and
// data-hq-portal can sit between class and href on a room.
function portalAttribute(tag, name) {
  const values = [...tag.matchAll(new RegExp('\\s'+name+'\\s*=\\s*"([^"]*)"','gi'))];
  assert.ok(values.length <= 1, 'duplicate '+name);
  return values[0]?.[1];
}
function portalRows(html, app = false) {
  const rows = [];
  for (const [,tag,attrs,body] of html.matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const get = key => portalAttribute(attrs,key);
    const classes = (get('class') || '').split(/\s+/);
    if (app ? get('data-tier') !== 'main' : !classes.some(c=>c==='room'||c==='academy-card-door')) continue;
    assert.equal(tag, app?'button':'a');
    if (app) assert.ok(classes.includes('world-card') && classes.includes('portal-card'));
    const headings = [...body.matchAll(app?/<strong\b[^>]*>([\s\S]*?)<\/strong>/g:/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)];
    assert.equal(headings.length,1,'one title per room');
    const name = headings[0][1].replace(/<[^>]*>/g,'').trim();
    const art = body.match(/<img\b[^>]*>/)?.[0];
    assert.ok(art, name+' artwork');
    if (name==='OLA Arcade') {
      assert.equal(get('data-hq-portal'),'arcade');
      assert.match(body,/Open OLA Arcade/);
      assert.equal(portalAttribute(art,'width'),'1280');
      assert.equal(portalAttribute(art,'height'),'720');
      assert.match(portalAttribute(art,'alt'),/Wave Relay Classic gameplay/);
    }
    rows.push([name,get(app?'data-world':'href'),portalAttribute(art,'src')]);
  }
  return rows;
}
const arcadeRoom = ['OLA Arcade','lab/games/','lab/arcade/assets/wave-relay-classic.d2a1f73c836e.jpg'];
const homeRooms = [
  ['La Ola Cinema Club','la-ola-cinema-club/','assets/portals-20261124/cinema.jpg'],
  ['Our Polaroid Wave','our-polaroid-wave/','assets/portals-20261124/polaroid.jpg?v=cosmic49'],
  ['Wave26','wave-26.html','assets/portals-20261124/wave26-f7b12fafa8f2.webp'],
  ['GDB University','gdb-university/','gdb-university/assets/gdb-selected-20261205/academics-ayybo-ola-mural.webp'],
  ['La Ola de Amor','la-ola-de-amor/','assets/portals-20261124/la-ola.jpg'],
  ['LA OLA FC','fpl-wave.html','assets/la-ola-fc/clubhouse-entrance-20261202.jpg'],
  arcadeRoom
];
const deeperRooms = [
  ['Simulation Wave','simulation-wave/','assets/portals-20261124/simulation.jpg'],
  ['GDB Wave','gdb-wave.html','assets/portals-20261124/gdb.jpg'],
  ['Arsenal','arsenal-wave.html','assets/portals-20261124/arsenal.jpg'],
  ['Arsenal Academy Worlds','https://ola-hq.github.io/arsenal-academy-worlds/?v=presenter-entry-1','assets/entrances/arsenal-academy-clubhouse.jpg'],
  ['Offbrand Wave','offbrand-wave.html','assets/portals-20261124/offbrand.jpg'],
  ['Willpwr Wave','willpwr-wave.html','assets/portals-20261124/willpwr.jpg'],
  ['Wu Wei Wave','wu-wei-wave.html','assets/portals-20261124/wu-wei.jpg'],
  ['Purple Angels · HOME BASE','https://home-base-purple-angels.jonathanmlizardi.workers.dev/','assets/portals-20261124/homebase.jpg'],
  ['Capybara Wave','capybara-wave.html','assets/portals-20261124/capybara.jpg'],
  arcadeRoom,
  ['OLA WORLDS · Beta','worlds-beta/','assets/portals-20261124/worlds-doorway-20261202.webp']
];
const appRooms = [
  homeRooms[0],homeRooms[1],homeRooms[2],homeRooms[4],
  ['OLA Collectibles',null,'assets/portals-20261124/collectibles-storefront-20261129.jpg'],
  homeRooms[5],arcadeRoom
].map(([name,,art],i)=>[name,['blockbuster','polaroid','wave26','la-ola','collectibles','fpl','arcade'][i],'../'+art]);

test('Arcade and its peers retain their own names, routes and artwork regardless of attribute order',()=>{
  const deeper=read('more-waves.html');
  const home=read('index.html').match(/<section class="rooms world-entrances home-six-waves"[\s\S]*?<\/section>/)[0];
  const app=read('app/index.html');
  assert.deepEqual(portalRows(home),homeRooms);
  assert.deepEqual(portalRows(deeper),deeperRooms);
  assert.deepEqual(portalRows(app,true),appRooms);
  assert.equal((app.match(/class="world-card portal-card"/g)||[]).length,18);
  assert.equal((deeper.match(/<h2(?: id="academy-card-title")?>/g)||[]).length,11);
});


test('all existing worlds retain matching artwork in website and app without losing community', () => {
  const home=read('index.html'), deeper=read('more-waves.html'), app=read('app/index.html');
  assert.equal(portalRows(home.match(/<section class="rooms world-entrances home-six-waves"[\s\S]*?<\/section>/)[0]).length,7);
  const headingText = html => [...html.matchAll(/<(?:h2|strong) class="launcher-brand-title(?: [^"]*)?">([\s\S]*?)<\/(?:h2|strong)>/g)].map(m => m[1].replace(/<[^>]+>/g,''));
  const identities=['La Ola Cinema Club','Our Polaroid Wave','Wave26','La Ola de Amor','OLA Collectibles'];
  assert.deepEqual(headingText(home),['La Ola Cinema Club','Our Polaroid Wave','Wave26','GDB University','La Ola de Amor'],'homepage entrance labels follow the current selected worlds');
  assert.deepEqual(headingText(app),[...identities,'GDB University'],'app entrance labels keep their world names');
  for(const key of ['la-ola','cinema','polaroid','wave26','fpl','collectibles','simulation','gdb','arsenal','offbrand','willpwr','wu-wei','homebase','capybara']) {
    const path=key==='gdb'?'gdb-university/assets/gdb-selected-20261205/academics-ayybo-ola-mural.webp':key==='fpl'?'assets/la-ola-fc/clubhouse-entrance-20261202.jpg':key==='wave26'?'assets/portals-20261124/wave26-f7b12fafa8f2.webp':'assets/portals-20261124/'+(key==='collectibles'?'collectibles-storefront-20261129':key)+'.jpg';
    if(key==='collectibles')assert.ok(read('collectibles/index.html').includes('OLA Collectibles'),'Collectibles destination remains');else assert.ok((home+deeper).includes(path),key+' website art'); assert.ok(app.includes('../'+path),key+' app art');
    assert.ok(existsSync(new URL('../'+path,import.meta.url)),key+' local asset');
  }
  assert.ok(deeper.includes('assets/portals-20261124/worlds-doorway-20261202.webp'));
  assert.ok(app.includes('../assets/portals-20261124/worlds-doorway-20261202.webp'));
  assert.ok(deeper.includes('assets/entrances/arsenal-academy-clubhouse.jpg'));
  assert.ok(app.includes('../assets/entrances/arsenal-academy-clubhouse.jpg'));
  const firstHome=[...home.matchAll(/<a class="room" href="([^"]+)"/g)].slice(0,3).map(x=>x[1]);assert.deepEqual(firstHome,['la-ola-cinema-club/','our-polaroid-wave/','wave-26.html']);
  const firstApp=[...app.matchAll(/class="world-card portal-card" data-world="([^"]+)"/g)].slice(0,3).map(x=>x[1]);assert.deepEqual(firstApp,['blockbuster','polaroid','wave26']);
  assert.ok(app.includes('data-world="what-wave"'));
  assert.ok(app.includes('Private beta · Pass required · Unofficial'));
});
test('app routes Cinema to the current Club and keeps gated worlds as direct external doors', () => {
  const js=read('app/app.js'), html=read('app/index.html');
  assert.match(js,/blockbuster: \{ name: 'La Ola Cinema Club', path: 'la-ola-cinema-club\/'/);
  assert.ok(js.includes("if (/^la-ola-cinema-club\\//.test(path)) return 'blockbuster';"));
  assert.ok(html.includes('href="https://home-base-purple-angels.jonathanmlizardi.workers.dev/" target="_blank"'));
  assert.ok(html.includes('href="https://ola-hq.github.io/arsenal-academy-worlds/?v=presenter-entry-1" target="_blank"'));
  assert.ok(read('index.html').includes('class="portal-globe-door" href="#waves"'));
  assert.match(read('index.html').match(/<header[\s\S]*?<\/header>/)[0], /href="app\/"/);
});
test('main entrances follow the selected world order and Simulation remains in Deeper Waves', () => {
  const home=read('index.html'), deeper=read('more-waves.html'), app=read('app/index.html');
  const main=home.match(/<section class="rooms world-entrances home-six-waves"[\s\S]*?<\/section>/)[0];
  const mainApp=portalRows(app,true).map(([,key])=>key);
  assert.deepEqual(mainApp,['blockbuster','polaroid','wave26','la-ola','collectibles','fpl','arcade']);
  assert.deepEqual(portalRows(main),homeRooms);
  assert.ok(!main.includes('simulation-wave/'));
  assert.equal((deeper.match(/href="simulation-wave\/"/g)||[]).length,1);
  assert.ok(app.indexOf('data-world="simulation"')>app.indexOf('app-deeper-heading'));
  assert.ok(app.includes('data-world="simulation" type="button"'));
});
test('Collectibles app routes and nested navigation remain same-origin public rooms', () => {
  const js=read('app/app.js');
  const registry=js.slice(js.indexOf('const worlds ='),js.indexOf('const rootPath'));
  const functions=js.slice(js.indexOf('const urlFor ='),js.indexOf('function isWorldHome'));
  const api=new Function('location',"const ROOT=new URL('../',location.href);let current=null;"+registry+"const rootPath=ROOT.pathname;"+functions+'return {isAllowed,matchWorld,urlFor};')({href:'https://example.test/ola-hq/app/'});
  assert.equal(api.urlFor('collectibles').pathname,'/ola-hq/collectibles/');
  assert.equal(api.matchWorld('https://example.test/ola-hq/collectibles/'),'collectibles');
  assert.equal(api.matchWorld('https://example.test/ola-hq/collectibles/future-public-page'),'collectibles');
  assert.equal(api.matchWorld('https://example.test/ola-hq/simulation-wave/'),'simulation');
  assert.equal(api.urlFor('worlds').pathname,'/ola-hq/worlds-beta/');
  assert.equal(api.matchWorld('https://example.test/ola-hq/worlds-beta/index.html'),'worlds');
  assert.equal(api.isAllowed('https://private.example/'),false);
});
test('public Collectibles retains the full original Archive design and separate public data adapter', () => {
  const page=read('collectibles/index.html'), js=read('collectibles/showroom.js');
  assert.ok(page.includes('https://www.ebay.com/usr/olacollectibles'));
  assert.ok(page.includes('../app/?path=collectibles%2F'));
  for(const label of ['Discover','Collection Archive','Nations','Lounge','Featured','Shop'])assert.ok(page.includes(label));
  for(const file of ['public-core.js','archive-visual.js','showroom.js','brand-wave.css'])assert.ok(page.includes(file));
  assert.ok(js.includes('collection-entry-title')&&js.includes('Open Collection Archive')&&js.includes('function lounge()'));
  for(const marker of ['.ts.net','127.0.0.1','localhost','sqlite','docs.google.com','/api/','type="password"','<iframe','consumer-preview.js'])assert.ok(!page.toLowerCase().includes(marker.toLowerCase()),marker+' must stay out of public entry');
  assert.equal(JSON.parse(read('collectibles/catalog.json')).items.length,1782);
  assert.ok(read('collectibles/showroom.css').includes('prefers-reduced-motion'));
  assert.ok(!page.includes('LOCAL PREVIEW')&&!page.includes('QUALITY-RECOVERY-01'));
  const ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
});

function atmosphere(reduced=false) {
  const tasks=[], raf=[], overlays=[]; let moved=0;
  const node=()=>({className:'',classList:{add(){},remove(){}},setAttribute(){},append(){},remove(){moved++}});
  const document={hidden:false,body:{prepend(){},append(n){overlays.push(n)}},createElement(tag){if(tag==='canvas')return {...node(),getContext:()=>null};return node()},querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){}};
  const context={document,window:{},matchMedia:()=>({matches:reduced,addEventListener(){}}),innerWidth:1200,innerHeight:800,Math,
    setTimeout(fn){tasks.push(fn);return tasks.length},clearTimeout(){},requestAnimationFrame(fn){raf.push(fn);return raf.length},cancelAnimationFrame(){},addEventListener(){}};
  vm.runInNewContext(read('hq-portals.js'),context);
  return {api:context.window.OLAPortals,tasks,overlays,get removed(){return moved}};
}
test('reduced motion enters immediately and never creates a zoom overlay', () => {
  const a=atmosphere(true);let entries=0;a.api.enter({},()=>entries++);assert.equal(entries,1);assert.equal(a.overlays.length,0);assert.equal(a.tasks.length,0);
});
test('animated entry navigates exactly once despite rapid repeat taps, then resets', () => {
  const a=atmosphere();let entries=0;const card={querySelector:()=>null};
  a.api.enter(card,()=>entries++);a.api.enter(card,()=>entries++);
  assert.equal(entries,0);assert.equal(a.overlays.length,1);a.tasks[0]();assert.equal(entries,1);assert.equal(a.removed,1);
  a.api.enter(card,()=>entries++);assert.equal(a.overlays.length,2);a.tasks[1]();assert.equal(entries,2);
});

function starScene({fine=true,reduced=false,width=1920,height=1080,app=false,home=false,random=()=>.5}={}){
 const listeners={},docListeners={},frames=new Map(),nodes=[];let next=0,arcs=[],observer;
 const style=()=>({values:{},setProperty(k,v){this.values[k]=v}});
 const ctx={setTransform(){},clearRect(){arcs=[]},beginPath(){},arc(x,y,r){arcs.push({x,y,r})},fill(){},moveTo(){},lineTo(){},stroke(){}};
 const section={box:{top:height*2,bottom:height*4},getBoundingClientRect(){return this.box}};
 const universe={hidden:false},spin={energy:0,phase:0,x:0,y:0};
 const node=tag=>({tag,style:style(),classList:{add(){},remove(){}},setAttribute(){},getContext:()=>ctx});
 const doc={hidden:false,body:{prepend(...n){nodes.push(...n)},append(){}},createElement:node,
  getElementById:id=>id==='universe'&&app?universe:id==='worlds'&&app?section:null,
  querySelector:selector=>selector==='.portal-globe-door,#hero-world-jump'&&home?{}:selector==='.home-six-waves,.deeper-entrances'&&!app?section:null,
  querySelectorAll:()=>[],addEventListener(k,fn){docListeners[k]=fn}};
 const media={matches:reduced,addEventListener(k,fn){this.changed=fn}};
 const math=Object.create(Math);math.random=random;
 const context={document:doc,window:home?{OLACosmos:{scene:()=>spin}}:{},matchMedia:q=>q.includes('prefers-reduced')?media:{matches:fine},innerWidth:width,innerHeight:height,devicePixelRatio:2,Math:math,
  MutationObserver:class{constructor(fn){observer=fn}observe(){}},setTimeout(){},clearTimeout(){},
  requestAnimationFrame(fn){frames.set(++next,fn);return next},cancelAnimationFrame(id){frames.delete(id)},addEventListener(k,fn){listeners[k]=fn}};
 vm.runInNewContext(read('hq-portals.js'),context);
 return {listeners,docListeners,doc,media,section,universe,frames,spin,canvas:nodes.find(n=>n.className==='portal-stars'),wave:nodes.find(n=>n.className==='portal-wave-backdrop'),get arcs(){return arcs},frame(t){const [id,fn]=frames.entries().next().value;frames.delete(id);fn(t)},mutate(){observer()}};
}
test('denser desktop stars retain bounded mobile and retina rendering budgets',()=>{
 const desktop=starScene();assert.equal(desktop.arcs.length,1400);assert.equal(desktop.canvas.width,2880);
 const mobile=starScene({fine:false,width:390,height:844});assert.equal(mobile.arcs.length,274);assert.ok(mobile.arcs.length<=320);
});
test('homepage spin brightens stars with only a bounded tiny drift and no field rotation',()=>{
 let i=0;const values=[.75,.3,.5,.5,.9],s=starScene({width:1200,height:800,home:true,random:()=>values[i++%values.length]}),initial={...s.arcs[0]};
 s.spin.energy=1;s.spin.phase=.5;s.frame(40);const moved={...s.arcs[0]};
 assert.ok(Math.hypot(moved.x-initial.x,moved.y-initial.y)<3);
 assert.ok(moved.r>initial.r);
 s.spin.energy=0;for(let frame=2;frame<80;frame++)s.frame(frame*40);
 assert.ok(Math.hypot(s.arcs[0].x-initial.x,s.arcs[0].y-initial.y)<3);
});
test('cursor moves nearby stars away and leaving allows them to settle back',()=>{
 const s=starScene({width:1200,height:800}),initial=s.arcs[0].x;
 s.listeners.pointermove({clientX:620,clientY:400,pointerType:'mouse'});
 for(let i=1;i<=20;i++)s.frame(i*33);
 const displaced=s.arcs[0].x;assert.ok(displaced<initial-20);
 s.docListeners.pointerleave();for(let i=21;i<=80;i++)s.frame(i*33);
 assert.ok(Math.abs(s.arcs[0].x-initial)<Math.abs(displaced-initial)/5);
});
test('Great Wave is absent at the globe and enters behind the Waves selector',()=>{
 const s=starScene();assert.equal(s.wave.style.values['--wave-presence'],'0.000');
 s.section.box={top:80,bottom:2400};s.listeners.scroll();assert.equal(s.wave.style.values['--wave-presence'],'0.820');
 s.section.box={top:-2200,bottom:-50};s.listeners.scroll();assert.equal(s.wave.style.values['--wave-presence'],'0.000');
});
test('reduced motion keeps static stars and an accessible static Waves background',()=>{
 const s=starScene({reduced:true});assert.equal(s.frames.size,0);
 s.section.box={top:50,bottom:2400};s.listeners.scroll();assert.equal(s.wave.style.values['--wave-presence'],'0.820');
 assert.equal(s.wave.style.values['--wave-x'],'0.00px');
});
test('app experience hides the HQ ocean backdrop and restores it on return',()=>{
 const s=starScene({app:true});s.section.box={top:50,bottom:2400};s.listeners.scroll();
 assert.equal(s.wave.style.values['--wave-presence'],'0.820');s.universe.hidden=true;s.mutate();assert.equal(s.wave.style.values['--wave-presence'],'0.000');
 s.universe.hidden=false;s.mutate();assert.equal(s.wave.style.values['--wave-presence'],'0.820');
});


test('WORLDS stays last in Deeper Waves; app discovery follows all doors and retains the dedicated banner',()=>{
 const deeper=read('more-waves.html'), app=read('app/index.html');
 const titles=[...deeper.matchAll(/<h2(?: id="academy-card-title")?>([^<]+)<\/h2>/g)].map(m=>m[1]);
 assert.deepEqual(titles,['Simulation Wave','GDB Wave','Arsenal','Arsenal Academy Worlds','Offbrand Wave','Willpwr Wave','Wu Wei Wave','Purple Angels · HOME BASE','Capybara Wave','OLA Arcade','OLA WORLDS · Beta']);
 const worlds=[...app.matchAll(/data-world="([^"]+)"/g)].map(m=>m[1]);assert.deepEqual(worlds.slice(-2),['worlds','what-wave']);
 assert.equal((app.match(/data-world="worlds"/g)||[]).length,1);assert.match(app,/data-hq-portal="worlds"/);
 const banner=readFileSync(new URL('../assets/portals-20261124/worlds-doorway-20261202.webp',import.meta.url));
 assert.equal(banner.subarray(0,4).toString(),'RIFF');assert.equal(banner.subarray(8,12).toString(),'WEBP');assert.ok(banner.length<1024*1024);
});

test('homepage pointer movement cannot push stars away even during globe spin',()=>{
 const s=starScene({width:1200,height:800,home:true}),initial={...s.arcs[0]};
 s.listeners.pointermove({clientX:620,clientY:400,pointerType:'mouse'});
 for(let i=1;i<=20;i++)s.frame(i*33);assert.equal(s.arcs[0].x,initial.x);assert.equal(s.arcs[0].y,initial.y);
 s.spin.energy=1;s.spin.phase=.3;s.spin.x=12;for(let i=21;i<=40;i++)s.frame(i*33);assert.ok(Math.abs(s.arcs[0].x-initial.x)<3);assert.equal(s.arcs[0].y,initial.y);assert.ok(s.arcs[0].r>initial.r);
});

// A fixed same-origin shortcut must preserve callers' collection anchors, never use a caller-supplied destination.
test('Polaroid pretty shortcut preserves query and fragment on the canonical document family',()=>{
 const html=read('polaroid/index.html'),script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 const cases=[
  ['https://ola-hq.com/polaroid/','https://ola-hq.com/our-polaroid-wave/'],
  ['https://ola-hq.com/polaroid/index.html?photo=A%2FB&x=1#moments','https://ola-hq.com/our-polaroid-wave/?photo=A%2FB&x=1#moments'],
  ['https://ola-hq.github.io/ola-hq/polaroid/?x=1#photo=abc','https://ola-hq.github.io/ola-hq/our-polaroid-wave/?x=1#photo=abc'],
  ['https://ola-hq.com/polaroid/?next=https%3A%2F%2Fevil.test%2F#return','https://ola-hq.com/our-polaroid-wave/?next=https%3A%2F%2Fevil.test%2F#return'],
  ['http://127.0.0.1:8769/ola-hq/polaroid/index.html?x=%26#photo=a%2Fb','http://127.0.0.1:8769/ola-hq/our-polaroid-wave/?x=%26#photo=a%2Fb']
 ];
 for(const[start,expected]of cases){const u=new URL(start),replaced=[];vm.runInNewContext(script,{URL,location:{href:u.href,search:u.search,hash:u.hash,replace:value=>replaced.push(value)}});assert.deepEqual(replaced,[expected]);assert.equal(new URL(replaced[0]).origin,u.origin);}
 assert.match(targetHTML(html,'custom-root'),/rel="canonical" href="https:\/\/ola-hq\.com\/our-polaroid-wave\/"/);
 assert.match(html,/<meta http-equiv="refresh" content="0; url=\.\.\/our-polaroid-wave\/">/);
 assert.match(html,/<a href="\.\.\/our-polaroid-wave\/">Our Polaroid Wave<\/a>/);
});

test('AYYBO branded shortcut retains the old entrance, platform fallback and query/hash',()=>{
 const html=read('wheres-ayybo/index.html'),target='https://wheres-ayybo.ola-hq.com/';
 assert(html.includes('http-equiv="refresh" content="0;url='+target+'"'));
 assert(html.includes('rel="canonical" href="'+target+'"'));
 assert(html.includes('property="og:url" content="'+target+'"'));
 assert(html.includes('href="https://wheres-ayybo.ola-hq.chatgpt.site/"'));
 assert(html.includes('https://ola-hq.com/wheres-ayybo/assets/where-ayybo-share-20261217-v2.png'));
 for(const [name,w,h]of [['where-ayybo-share-20261217-v2.png',1200,630],['where-ayybo-icon-20261217.png',180,180],['where-ayybo-favicon-20261217.png',32,32]]){const b=readFileSync(new URL('../wheres-ayybo/assets/'+name,import.meta.url));assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);}
 assert.equal([...html.matchAll(/property="og:image"/g)].length,1);
 assert(html.includes('sizes="32x32"')&&html.includes('sizes="180x180"'));
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];assert(script);
 for(const start of ['https://ola-hq.com/wheres-ayybo/','https://ola-hq.com/wheres-ayybo/?month=all&stop=basel-1203#room/listen','https://ola-hq.github.io/ola-hq/wheres-ayybo/?next=https%3A%2F%2Fevil.invalid#return']){
  const u=new URL(start),replaced=[];vm.runInNewContext(script,{URL,location:{search:u.search,hash:u.hash,replace:v=>replaced.push(v)}});
  assert.deepEqual(replaced,[target+u.search+u.hash]);assert.equal(new URL(replaced[0]).origin,'https://wheres-ayybo.ola-hq.com');
 }
});
