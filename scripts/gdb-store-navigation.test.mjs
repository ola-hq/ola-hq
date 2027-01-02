import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {GDBClassroom} from '../gdb-university/assets/gdb-viewing-room.js';
import {Element,dispatch,globals} from './fixtures/gdb-classroom-dom.mjs';
const root=new URL('../',import.meta.url).pathname.replace(/\/$/,'');
test('Store discovery returns its resident albums without touching the remote programme',async()=>{
 const room=Object.create(GDBClassroom.prototype);room.merchOnly=true;room.groups=[{title:'After Hours',items:[{type:'image',src:'tee'}]},{title:'Roots',items:[{type:'image',src:'archive'}]}];
 Object.defineProperty(room,'programmeLink',{get(){throw Error('Merch must not discover film programme');}});
 assert.equal(await room.ensureProjects(),room.groups);assert.equal(await room.ensureProjects(),room.groups);
});
test('Store constructor exposes merch-only albums and closes back to the actual store',()=>{
 const document=new Element();Object.assign(document,{createElement:tag=>new Element(tag),querySelector:()=>({sheet:{}}),head:new Element('head'),body:new Element('body'),documentElement:new Element('html')});
 return globals({document,window:new EventTarget(),matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}disconnect(){}}},()=>{
  const room=new GDBClassroom([{title:'After Hours',items:[{type:'image'}]}],{merchOnly:true});let closed=0;room.close=()=>closed++;
  assert.equal(room.projectsButton.textContent,'Merch photos');assert.equal(room.backButton.textContent,'Back to store');assert.match(String(room.programmeLink.href),/\/store.html$/);assert.equal(room.programmeLink.textContent,'Back to Campus Store');
  room.renderProjects();assert.equal(room.drawer.children[0].textContent,'Merch photo collections');const link=room.drawer.children.at(-1);assert.equal(link.textContent,'Back to Campus Store');dispatch(link,'click');assert.equal(closed,1);room.trackpad.destroy();room.releaseControlGuard();
 });
});
test('Homepage store photo is real navigation and shared imports have a single version',()=>{
 const home=readFileSync(root+'/gdb-university/index.html','utf8');assert.match(home,/<a href="store.html" aria-label="Open Campus Store"><img class="gdb-home-original-art gdb-home-store"/);
 assert.match(home,/<a class="cardlink" href="store.html">Explore the store/);
 const g=readFileSync(root+'/gdb-university/gdbu.js','utf8'),s=readFileSync(root+'/gdb-university/store.html','utf8');
 const version=g.match(/gdb-viewing-room.js\?v=([^']+)/)[1];assert.ok(s.includes('gdb-viewing-room.js?v='+version));
 for(const name of readdirSync(root+'/gdb-university').filter(n=>n.endsWith('.html'))){const h=readFileSync(root+'/gdb-university/'+name,'utf8');if(h.includes('gdbu.js?v='))assert.ok(h.includes('gdbu.js?v='+version),name);}
});
