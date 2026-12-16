import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('app/app.js');
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.listeners={};this.dataset={};this.classList={toggle(){},remove(){}};}
 setAttribute(k,v){this.attrs[k]=v;}
 append(e){this.children.push(e);e.parentNode=this;}
 replaceChildren(...children){for(const e of this.children)e.parentNode=null;this.children=[];children.forEach(e=>this.append(e));}
 addEventListener(k,fn){this.listeners[k]=fn;}
 set textContent(v){this.replaceChildren();this.text=v;}
 get textContent(){return this.text||'';}
}
function fixture(world='collectibles'){
 const label=new Element('span'),up=new Element('button'),upLabel=new Element('span'),openAlone=new Element('a'),frame={};
 const worlds={collectibles:{name:'Collectibles',path:'collectibles/'},'la-ola':{name:'La Ola de Amor',path:'la-ola-de-amor/'},blockbuster:{name:'Cinema',path:'la-ola-cinema-club/'}};
 const actions=[],context={URL,ROOT:new URL('https://site.test/repo/'),worlds,label,up,upLabel,openAlone,frame,current:{world,url:'https://site.test/repo/'+worlds[world].path+'#explore'},document:{createElement:tag=>new Element(tag)},urlFor:key=>new URL(worlds[key].path,'https://site.test/repo/'),upTarget:()=>world,openWorld:(...args)=>actions.push(['world',...args]),showHome:()=>actions.push(['hq'])};
 vm.createContext(context);
 vm.runInContext(source.slice(source.indexOf('const WORLD_BRAND_MARKS'),source.indexOf('function syncAddress'))+'\nrenderNav();',context);
 const start=source.indexOf("up.addEventListener('click', () => {");const end=source.indexOf("window.addEventListener('popstate'",start);vm.runInContext(source.slice(start,end),context);
 return{...context,actions};
}
test('Collectibles identity is a native home link while HQ and current-world Open stay separate',()=>{
 const f=fixture(),home=f.label.children[0],image=home.children[0];
 assert.equal(home.tagName,'a');assert.equal(home.href,'https://site.test/repo/collectibles/');assert.equal(home.attrs['aria-label'],'Collectibles home');
 assert.equal(image.width,1800);assert.equal(image.height,600);assert.match(image.src,/collectibles-05-horizontal-on-dark-9dc653f165a38582\.svg$/);
 assert.equal(f.upLabel.textContent,'OLA HQ');assert.equal(f.up.attrs['aria-label'],'Return to OLA HQ app home');assert.equal(f.openAlone.href,f.current.url);
 for(const flags of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1},{defaultPrevented:true}])home.listeners.click({button:0,...flags,preventDefault(){assert.fail('Native modified navigation must remain');}});
 assert.equal(f.actions.length,0);let prevented=false;home.listeners.click({button:0,preventDefault(){prevented=true;}});assert(prevented);assert.deepEqual(f.actions,[['world','collectibles']]);
 f.up.listeners.click();assert.deepEqual(f.actions.at(-1),['hq']);image.listeners.error();assert.equal(home.textContent,'Collectibles');assert.equal(home.href,'https://site.test/repo/collectibles/');
});
test('Other world artwork, ancestor navigation and exact wrapper pins remain intact',()=>{
 const f=fixture('la-ola');assert.equal(f.label.children[0].tagName,'img');assert.equal(f.upLabel.textContent,'La Ola de Amor');f.up.listeners.click();assert.deepEqual(f.actions,[['world','la-ola']]);
 const cinema=fixture('blockbuster');assert.equal(cinema.label.children.length,2);assert(cinema.label.children.every(e=>e.tagName==='img'));
 const html=read('app/index.html');for(const name of ['app.js','style.css'])assert(html.includes(name+'?v='+createHash('sha256').update(read('app/'+name)).digest('hex').slice(0,12)));
 const css=read('app/style.css');assert.match(css,/#world-label\.has-world-brand\[data-world="collectibles"\]\{height:44px;/);assert.match(css,/active-world-home>img\.active-world-brand-mark\{[^}]*height:40px;object-fit:contain/);
});
