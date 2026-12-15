const test=require('node:test'),assert=require('node:assert/strict');
const frame=require(process.cwd()+'/app/frame-navigation.js');
class Element{
 constructor(tag){this.tagName=tag.toUpperCase();this.attrs={};this.children=[];}
 setAttribute(k,v){this.attrs[k]=v;} getAttribute(k){return this.attrs[k]??null;}
 removeAttribute(k){delete this.attrs[k];}
 append(n){this.children.push(n);n.parent=this;}
 remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}
}
function documentFor(url){return{URL:url,baseURI:url,head:new Element('head'),body:new Element('body'),documentElement:new Element('html'),createElement:t=>new Element(t),querySelectorAll:()=>[]};}
test('Only the five public Cinema tab documents receive owned chrome, with root/subpath and query/hash preservation',()=>{
 for(const root of ['https://site.test/','https://site.test/repo/'])for(const path of ['','index.html','reviews/','reviews/index.html','find-your-next-watch/','recaps/','about/'])for(const suffix of ['','?basis=watched&year=2025#list']){
  const url=root+'la-ola-cinema-club/'+path+suffix;assert(frame.canOwnDocument(url,root,'blockbuster'),url);
  const doc=documentFor(url),before=doc.URL;let stopped=0;
  class Observer{observe(){} disconnect(){stopped++;}}
  const bridge=frame.install(doc,root,Observer,'blockbuster');
  assert.equal(doc.documentElement.getAttribute('data-ola-app-frame'),'owned');assert.equal(doc.head.children.length,2);
  const css=doc.head.children[1];assert.equal(css.rel,'stylesheet');assert.equal(css.href,root+'la-ola-cinema-club/assets/app-frame-navigation.css?v=017b095327b8');
  assert.equal(css.getAttribute('data-ola-cinema-app-frame-style'),'');assert.equal(doc.URL,before);
  bridge.destroy();assert.equal(stopped,1);assert.equal(doc.head.children.length,0);assert.equal(doc.documentElement.getAttribute('data-ola-app-frame'),null);assert.equal(doc.URL,before);
 }
 for(const path of ['la-ola-cinema-club/private/','la-ola-cinema-club/screenings/','la-ola-cinema-club/films/a/','la-ola-cinema-club/reviews/extra/','la-ola-cinema-club-lookalike/','private-tools/','studio/arcade/'])assert(!frame.canOwnDocument('https://site.test/'+path,'https://site.test/','blockbuster'),path);
 for(const url of ['https://other.test/la-ola-cinema-club/','https://user:pass@site.test/la-ola-cinema-club/','https://site.test/repo2/la-ola-cinema-club/'])assert(!frame.canOwnDocument(url,'https://site.test/repo/','blockbuster'),url);
 assert(!frame.canOwnDocument('https://site.test/fpl-wave.html?q=1','https://site.test/','fpl'));
});
test('Other worlds retain the existing one-style install and no Cinema link',()=>{
 const doc=documentFor('https://site.test/fpl-wave.html');const bridge=frame.install(doc,'https://site.test/',null,'fpl');assert.equal(doc.head.children.length,1);bridge.destroy();assert.equal(doc.head.children.length,0);
});
