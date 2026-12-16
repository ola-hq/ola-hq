import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(p,'utf8');
const controller=read('collectibles/showroom.js');
const start=controller.indexOf('const normalHash=');
const end=controller.indexOf('async function publicCatalog()');
assert.ok(start>0&&end>start);
class Element{
 constructor(tag='a'){this.tag=tag;this.attrs={};this.children=[];this.handlers={};this.hidden=false;this.classes=new Set();this.classList={add:k=>this.classes.add(k),toggle:(k,on)=>on?this.classes.add(k):this.classes.delete(k)};}
 set href(v){this.attrs.href=v;}get href(){return this.attrs.href;}
 setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k]??null;}removeAttribute(k){delete this.attrs[k];}
 append(...nodes){this.children.push(...nodes);}
 contains(target){return this===target||this.children.some(n=>n.contains(target));}
 querySelector(s){
  if(s==='a')return this.children.find(n=>n.tag==='a');
  if(s==='[aria-current="page"]')return this.children.find(n=>n.attrs['aria-current']==='page');
  throw Error('Unexpected selector '+s);
 }
 addEventListener(k,fn){this.handlers[k]=fn;}closest(){return this.tag==='a'?this:null;}
 focus(){this.focused=true;}
}
function setup({owner=false,hash='',body=true}={}){
 const b=new Element('body'),header=['discover','explore','nations','lounge','featured','shop'].map(route=>{const a=new Element();a.href='#'+route;return a;});
 const main=new Element('main'),prior=new Element();main.querySelectorAll=()=>[prior];let dialog=false,observer,observations=0;const scrolls=[];
 const nav=()=>b.children.find(n=>n.className==='collectibles-mobile-nav');
 const more=()=>nav()?.children.find(n=>n.tag==='button');
 const extra=()=>nav()?.children.find(n=>n.id==='collectibles-extra');
 const links=()=>[...(nav()?.children.filter(n=>n.tag==='a')||[]),...(extra()?.children||[])];
 const doc=new Element('document'),win=new Element('window'),viewport=new Element('media-query');
 doc.body=body?b:null;doc.createElement=t=>new Element(t);
 doc.querySelector=s=>{
  if(s==='.collectibles-mobile-nav')return nav()||null;
  if(s==='.collectibles-more')return more()||null;
  if(s==='#collectibles-extra a[aria-current="page"]')return extra()?.querySelector('[aria-current="page"]')||null;
  if(s==='#main')return main;
  if(s.startsWith('dialog[open]'))return dialog?{}:null;
  throw Error('Unexpected selector '+s);
 };
 doc.querySelectorAll=s=>{assert.equal(s,'.site-head nav a,.collectibles-mobile-nav a');return [...header,...links()];};
 win.matchMedia=q=>{assert.equal(q,'(max-width:760px)');return viewport;};
 const location={hash};const context=vm.createContext({window:win,document:doc,location,URLSearchParams,console,MutationObserver:class{constructor(fn){observer=fn;}observe(){observations++;}}});
 vm.runInContext(read('collectibles/public-core.js'),context);context.C=context.window.OLAPublic;context.A={owner};context.$=s=>doc.querySelector(s);context.window.requestAnimationFrame=fn=>fn();context.window.scrollTo=v=>scrolls.push(v);
 vm.runInContext(`const returnRoutes=new Map(),pagePositions=new Map();let displayedHash='',rendering=false,generation=0;const link=C.link;${controller.slice(start,end)};globalThis.api={navigationGroup,updateNavigation,initMobileNavigation,rememberJourney,journeyReturn,cardPlayerReturn,collectionReturn,restoreJourney};`,context);
 return {api:context.api,context,header,body:b,main,prior,location,scrolls,nav,more,extra,links,doc,win,viewport,setDialog:v=>{dialog=v;observer?.();},observations:()=>observations};
}
const current=links=>links.filter(a=>a.getAttribute('aria-current')==='page').map(a=>a.href);
test('real route parser groups nested and direct links without changing URLs or header destinations',()=>{
 const f=setup();f.api.initMobileNavigation();
 for(const [hash,header,dock]of [['','#discover','#discover'],['#discover','#discover','#discover'],['#explore?sport=Soccer&page=3','#explore','#explore'],['#card/TEST?club=Arsenal','#explore','#explore'],['#player/Fixture%20Player?sport=Soccer','#explore','#explore'],['#sport/Soccer','#explore','#explore'],['#country/England','#explore','#explore'],['#league/Premier%20League','#explore','#explore'],['#club/Arsenal','#explore','#explore'],['#competition/World%20Cup','#explore','#explore'],['#sports','#lounge','#lounge'],['#radio','#lounge','#lounge'],['#nations','#nations','#nations'],['#lounge','#lounge','#lounge'],['#featured','#featured','#featured'],['#shop','#shop','#shop']]){
  f.location.hash=hash;f.api.updateNavigation(f.context.C.parse(hash).route);assert.deepEqual(current(f.header),[header],hash);assert.deepEqual(current(f.links()),[dock],hash);assert.equal(f.location.hash,hash);
  const nested=['#lounge','#featured'].includes(dock);
  assert.equal(f.more().classes.has('has-current'),nested,hash);
  assert.equal(f.more().textContent,nested?(dock==='#lounge'?'Lounge':'Featured'):'More',hash);
 }
 assert.deepEqual(f.header.map(a=>a.href),['#discover','#explore','#nations','#lounge','#featured','#shop']);
});
test('dock mounts once, has five controls with six native destinations and never mounts on the owner adapter',()=>{
 const f=setup();f.api.initMobileNavigation();f.api.initMobileNavigation();assert.equal(f.body.children.length,1);assert.equal(f.observations(),1);assert.deepEqual(f.nav().children.filter(n=>!n.hidden).map(n=>n.textContent),['Discover','Archive','Nations','Shop','More']);
 assert.deepEqual(f.links().map(a=>a.href),['#discover','#explore','#nations','#shop','#lounge','#featured']);
 assert.deepEqual(f.links().map(a=>a.href).sort(),f.header.map(a=>a.href).sort());
 assert.equal(f.links()[1].attrs['aria-label'],'Collection Archive');
 assert.equal(f.more().type,'button');assert.equal(f.more().attrs['aria-controls'],f.extra().id);
 assert.equal(f.more().attrs['aria-expanded'],'false');assert.equal(f.extra().hidden,true);
 assert.equal(f.nav().attrs['aria-label'],'Collectibles navigation');
 const owner=setup({owner:true});owner.api.initMobileNavigation();assert.equal(owner.body.children.length,0);assert.equal(owner.observations(),0);
 const noBody=setup({body:false});assert.doesNotThrow(()=>noBody.api.initMobileNavigation());
});
test('More opens on the current child, supports Escape, and closes on navigation and focus changes',()=>{
 const f=setup({hash:'#featured'});f.api.initMobileNavigation();
 const more=f.more(),panel=f.extra(),[lounge,featured]=panel.children;
 const open=()=>{more.handlers.click();assert.equal(panel.hidden,false);assert.equal(more.attrs['aria-expanded'],'true');};
 const closed=()=>{assert.equal(panel.hidden,true);assert.equal(more.attrs['aria-expanded'],'false');};
 assert.equal(more.attrs['aria-label'],'Featured selected, more destinations');
 open();assert.equal(featured.focused,true);
 let prevented=false;
 f.nav().handlers.keydown({target:featured,key:'Escape',preventDefault(){prevented=true;}});
 closed();assert.ok(prevented&&more.focused);
 open();f.nav().handlers.click({target:lounge,button:0,preventDefault(){assert.fail('A different destination must stay native');}});closed();
 open();f.location.hash='#shop';f.win.handlers.hashchange();closed();
 assert.deepEqual(current(f.links()),['#shop']);assert.equal(more.textContent,'More');
 open();f.doc.handlers.focusin({target:lounge});assert.equal(panel.hidden,false);f.doc.handlers.focusin({target:f.main});closed();
 open();f.doc.handlers.click({target:f.main});closed();
 open();f.viewport.handlers.change();closed();open();f.win.handlers.blur();closed();
 open();f.setDialog(true);closed();assert.equal(f.nav().hidden,true);
});
test('closed More excludes hidden links from arrow and Home/End traversal',()=>{
 const f=setup();f.api.initMobileNavigation();const row=f.nav().children.slice(0,5);
 for(const [at,key,next] of [[0,'ArrowLeft',4],[4,'ArrowRight',0],[2,'End',4],[3,'Home',0]]){
  let stopped=false,cancelled=false;row[next].focused=false;
  f.nav().handlers.keydown({target:row[at],key,preventDefault(){cancelled=true;},stopPropagation(){stopped=true;}});
  assert.ok(stopped&&cancelled&&row[next].focused);
  assert.ok(f.extra().children.every(a=>!a.focused));
 }
});
test('initial and later dialogs suppress the dock and restore it after closing without a second mount',()=>{
 const initial=setup();initial.setDialog(true);initial.api.initMobileNavigation();assert.equal(initial.nav().hidden,true);
 const f=setup();f.api.initMobileNavigation();assert.equal(f.nav().hidden,false);f.setDialog(true);assert.equal(f.nav().hidden,true);assert.ok(f.body.classes.has('collectibles-dialog-open'));f.setDialog(false);assert.equal(f.nav().hidden,false);assert.ok(!f.body.classes.has('collectibles-dialog-open'));assert.equal(f.body.children.length,1);
});
test('same-destination taps prevent duplicate root history; modified clicks and filtered navigation stay native',()=>{
 const f=setup();f.api.initMobileNavigation();const click=(hash,target,extra={})=>{f.location.hash=hash;let prevented=false;f.nav().handlers.click({target,button:0,preventDefault(){prevented=true;},...extra});return prevented;};
 assert.equal(click('',f.nav().children[0]),true);assert.equal(click('#explore',f.nav().children[1]),true);assert.equal(click('#explore?page=2',f.nav().children[1]),false);assert.equal(click('#explore',f.nav().children[1],{ctrlKey:true}),false);assert.equal(click('#explore',f.nav().children[1],{button:1}),false);
});
test('actual journey helpers preserve filtered back/forward contexts and restore saved card-link focus and scroll',()=>{
 const f=setup({hash:'#explore?sport=Soccer&view=players&page=3'});const from=f.location.hash,player='#player/Fixture%20Player?sport=Soccer',card='#card/TEST?sport=Soccer';
 f.api.rememberJourney(from,player,612);f.location.hash=player;assert.equal(f.api.journeyReturn('wrong'),from);f.api.rememberJourney(player,card,245);f.location.hash=card;assert.equal(f.api.journeyReturn('wrong'),player);assert.equal(f.api.cardPlayerReturn('Fixture Player',{}),player);
 f.location.hash=from;f.prior.href=player;f.api.restoreJourney(0);assert.equal(f.scrolls.at(-1).top,612);assert.equal(f.prior.focused,true);assert.equal(f.main.focused,true);
 // A later forward traversal keeps the same parent and saved position.
 f.location.hash=player;f.prior.href=card;f.api.restoreJourney(0);assert.equal(f.scrolls.at(-1).top,245);assert.equal(f.api.journeyReturn('wrong'),from);
});
test('stale render ticket cannot move focus/scroll and mobile insets are scoped with no desktop dock',()=>{
 const f=setup();f.api.restoreJourney(99);assert.equal(f.scrolls.length,0);assert.ok(!f.main.focused);
 const css=read('collectibles/brand-wave.css'),html=read('collectibles/index.html');const shared=read('assets/shared/mobile-world-nav.css');
 assert.match(css,/\.collectibles-mobile-nav\{display:none;--ola-world-nav-count:5\}/);
 assert.match(css,/@media\(max-width:760px\)\{\s*html\[data-ola-app-frame="owned"\][^{}]*\.site-head\{display:none\}\s*body\.collectibles-has-mobile-nav\{padding-bottom:calc\(80px \+ env\(safe-area-inset-bottom,0px\)\)\}/);
 assert.match(css,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
 assert.match(css,/\.collectibles-mobile-nav :is\(a,button\)\{[^}]*min-height:48px/);
 assert.match(css,/safe-area-inset-left/);assert.match(css,/safe-area-inset-right/);
 assert.match(css,/\.collectibles-mobile-nav\[hidden\]\{display:none\}/);
 assert.match(css,/\.collectibles-mobile-nav :is\(a,button\):focus-visible/);
 assert.match(shared,/repeat\(var\(--ola-world-nav-count,4\),minmax\(0,1fr\)\)/);
 for(const attr of ['dialog-open','editing'])assert.ok(shared.includes('body[data-ola-world-'+attr+'] .collectibles-mobile-nav'));
 for(const p of ['showroom.js','brand-wave.css'])assert.ok(html.includes(p+'?v='+createHash('sha256').update(read('collectibles/'+p)).digest('hex').slice(0,12)));
 assert.ok(html.includes('>Featured</a>')&&html.includes('>Shop</a>'));
});
