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
 append(n){this.children.push(n);}addEventListener(k,fn){this.handlers[k]=fn;}closest(){return this;}
 focus(){this.focused=true;}
}
function setup({owner=false,hash='',body=true}={}){
 const b=new Element('body'),header=['discover','explore','nations','lounge','featured','shop'].map(route=>{const a=new Element();a.href='#'+route;return a;});
 const main=new Element('main'),prior=new Element();main.querySelectorAll=()=>[prior];let dialog=false,observer,observations=0;const scrolls=[];
 const doc={body:body?b:null,createElement:t=>new Element(t),querySelector:s=>s==='.collectibles-mobile-nav'?b.children.find(n=>n.className==='collectibles-mobile-nav')||null:s==='#main'?main:s.startsWith('dialog[open]')?(dialog?{}:null):null,querySelectorAll:s=>s==='.site-head nav a'?header:s==='.collectibles-mobile-nav a'?(b.children[0]?.children||[]):[]};
 const location={hash};const context=vm.createContext({window:{},document:doc,location,URLSearchParams,console,MutationObserver:class{constructor(fn){observer=fn;}observe(){observations++;}}});
 vm.runInContext(read('collectibles/public-core.js'),context);context.C=context.window.OLAPublic;context.A={owner};context.$=s=>doc.querySelector(s);context.window.requestAnimationFrame=fn=>fn();context.window.scrollTo=v=>scrolls.push(v);
 vm.runInContext(`const returnRoutes=new Map(),pagePositions=new Map();let displayedHash='',rendering=false,generation=0;const link=C.link;${controller.slice(start,end)};globalThis.api={navigationGroup,updateNavigation,initMobileNavigation,rememberJourney,journeyReturn,cardPlayerReturn,collectionReturn,restoreJourney};`,context);
 return {api:context.api,context,header,body:b,main,prior,location,scrolls,nav:()=>b.children[0],setDialog:v=>{dialog=v;observer?.();},observations:()=>observations};
}
const current=links=>links.filter(a=>a.getAttribute('aria-current')==='page').map(a=>a.href);
test('real route parser groups nested and direct links without changing URLs or header destinations',()=>{
 const f=setup();f.api.initMobileNavigation();
 for(const [hash,header,dock]of [['','#discover','#discover'],['#discover','#discover','#discover'],['#explore?sport=Soccer&page=3','#explore','#explore'],['#card/TEST?club=Arsenal','#explore','#explore'],['#player/Fixture%20Player?sport=Soccer','#explore','#explore'],['#sport/Soccer','#explore','#explore'],['#country/England','#explore','#explore'],['#league/Premier%20League','#explore','#explore'],['#club/Arsenal','#explore','#explore'],['#competition/World%20Cup','#explore','#explore'],['#sports','#lounge','#lounge'],['#radio','#lounge','#lounge'],['#nations','#nations','#nations'],['#featured','#featured','#explore'],['#shop','#shop',null]]){
  f.location.hash=hash;f.api.updateNavigation(f.context.C.parse(hash).route);assert.deepEqual(current(f.header),[header],hash);assert.deepEqual(current(f.nav().children),dock?[dock]:[],hash);assert.equal(f.location.hash,hash);
 }
 assert.deepEqual(f.header.map(a=>a.href),['#discover','#explore','#nations','#lounge','#featured','#shop']);
});
test('dock mounts once, uses four existing anchors and never mounts on the owner adapter',()=>{
 const f=setup();f.api.initMobileNavigation();f.api.initMobileNavigation();assert.equal(f.body.children.length,1);assert.equal(f.observations(),1);assert.deepEqual(f.nav().children.map(a=>a.href),['#discover','#explore','#nations','#lounge']);assert.equal(f.nav().attrs['aria-label'],'Collectibles navigation');
 const owner=setup({owner:true});owner.api.initMobileNavigation();assert.equal(owner.body.children.length,0);assert.equal(owner.observations(),0);
 const noBody=setup({body:false});assert.doesNotThrow(()=>noBody.api.initMobileNavigation());
});
test('initial and later dialogs suppress the dock and restore it after closing without a second mount',()=>{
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
 const css=read('collectibles/brand-wave.css'),html=read('collectibles/index.html');assert.match(css,/\.collectibles-mobile-nav\{display:none\}/);assert.match(css,/@media\(max-width:700px\)\{\s*body\.collectibles-has-mobile-nav\{padding-bottom:calc\(80px \+ env\(safe-area-inset-bottom,0px\)\)\}/);assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);assert.match(css,/min-height:48px/);assert.match(css,/safe-area-inset-left/);assert.match(css,/safe-area-inset-right/);assert.match(css,/\.collectibles-mobile-nav\[hidden\],\.collectibles-dialog-open \.collectibles-mobile-nav\{display:none\}/);
 for(const p of ['showroom.js','brand-wave.css'])assert.ok(html.includes(p+'?v='+createHash('sha256').update(read('collectibles/'+p)).digest('hex').slice(0,12)));
 assert.ok(html.includes('>Featured</a>')&&html.includes('>Shop</a>'));
});
