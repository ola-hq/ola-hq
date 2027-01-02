import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync('our-polaroid-project/events/gallery-moments.js','utf8');
const {validateMoments,mountMoments}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const groups=[{title:'Daylight',photoIds:['a','b']},{title:'After dark',photoIds:['c']}];
test('moments require a complete ordered partition; no dropped/repeated/reordered photographs',()=>{
 assert.equal(validateMoments(groups,['a','b','c']),groups);
 for(const ids of [['a','c','b'],['a','b'],['a','b','c','d']])assert.equal(validateMoments(groups,ids),null);
 assert.equal(validateMoments([{title:'x',photoIds:['a']},{title:'y',photoIds:['a']}],['a','a']),null);
 assert.equal(validateMoments([{title:'',photoIds:['a']},{title:'x',photoIds:['b']}],['a','b']),null);
});
class Node{constructor(tag){this.tagName=tag.toUpperCase();this.dataset={};this.children=[];this.classList={add(){}};}append(...nodes){this.children.push(...nodes)}setAttribute(){}replaceChildren(fragment){this.children=fragment.children;}}
test('chaptering retains the actual original buttons and their click handlers and mounts once',()=>{
 const buttons=['a','b','c'].map(id=>{const n=new Node('button');n.dataset.photo=id;n.onclick=()=>id;return n}),grid=new Node('div');grid.children=buttons;
 const doc={querySelector:()=>({querySelector:()=>grid}),createElement:tag=>new Node(tag),createDocumentFragment:()=>new Node('fragment')};
 assert.equal(mountMoments(doc,groups),true);const actual=grid.children.flatMap(section=>section.children[1].children);assert.deepEqual(actual,buttons);assert.equal(actual[2].onclick(),'c');assert.equal(mountMoments(doc,groups),false);
});
test('all six new chapter sets match complete real gallery membership and preserve source order',()=>{
 const data=JSON.parse(readFileSync('our-polaroid-project/events/gallery-moments.json'));
 assert.equal(Object.keys(data.events).length,6);
 for(const [id,groups]of Object.entries(data.events)){const event=JSON.parse(readFileSync('data/events/'+id+'.json')).events[0];assert.ok(event.photos.length<=36);assert.ok(validateMoments(groups,event.photos.map(p=>p.id)),id);const page=readFileSync('our-polaroid-project/events/'+id+'/index.html','utf8');assert.equal((page.match(/gallery-moments\.js/g)||[]).length,1);}
});
