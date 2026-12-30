const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../studio/pnut/app.js'),'utf8');
test('Labs entry is appended without changing any existing parent content',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../studio/index.html'),'utf8');const matches=[...html.matchAll(/<article class="project"[^>]*data-pnut-portal[\s\S]*?<\/article>/g)];assert.equal(matches.length,1);const card=matches[0][0];assert.match(card,/href="pnut\/"/);assert.match(card,/pnut-horizontal-cream\.svg/);assert.match(card,/Device-local preview/);assert.equal(new URL('pnut/','https://ola-hq.com/lab/').href,'https://ola-hq.com/lab/pnut/');const inverse=html.replace(card+'\n','');assert.equal(require('node:crypto').createHash('sha256').update(inverse).digest('hex'),'a89f320546d53c483dc0dbdae6ff08498ed82475435b87abaf57ba73e317fb20');
});
test('PNUT retains an explicit parent return at narrow widths',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../studio/pnut/index.html'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../studio/pnut/style.css'),'utf8');assert.match(html,/class="labs-return" href="\.\.\/">OLA Labs<\/a>/);assert.doesNotMatch(css,/\.labs-return\s*\{[^}]*display\s*:\s*none/);assert.match(css,/\.labs-return\s*\{[^}]*min-height:44px/);
});
class El{
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.value='';this.hidden=false;this.files=[];const classes=new Set();this.classList={add(...v){v.forEach(x=>classes.add(x))},remove(...v){v.forEach(x=>classes.delete(x))},toggle(v){if(classes.has(v)){classes.delete(v);return false}classes.add(v);return true},contains(v){return classes.has(v)}};}
 appendChild(x){this.children.push(x);x.parentNode=this;return x}removeChild(x){this.children=this.children.filter(n=>n!==x);x.parentNode=null}remove(){this.parentNode?.removeChild(this)}setAttribute(k,v){this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]??null}removeAttribute(k){delete this.attrs[k]}addEventListener(){}querySelectorAll(){return []}scrollIntoView(){}get lastChild(){return this.children.at(-1)}set innerHTML(v){this.children=[]}get innerHTML(){return ''}
}
function boot(initial={},options={}){
 const elements={},stored={...initial},writes=[],permissions=[];
 const doc={body:new El('body'),head:new El('head'),createElement:t=>new El(t),getElementById:id=>elements[id]||(elements[id]=new El('div')),addEventListener(){}};
 const context={document:doc,window:{open(){throw Error('Unexpected external navigation')}},localStorage:{getItem(k){if(options.readDenied)throw Error('Unavailable');return stored[k]??null},setItem(k,v){writes.push(k);if(options.quotaDenied)throw Error('Quota');stored[k]=v}},navigator:{mediaDevices:{getUserMedia(){permissions.push('requested');return Promise.reject(Error('Mock denial'))}}},URL,Blob,setTimeout:()=>0,clearTimeout(){},console,Date,Math};
 vm.runInNewContext(source,context);return{p:context.window.PNUTTest,e:elements,stored,writes,permissions,doc};
}
function walk(el){return [el,...el.children.flatMap(walk)]}
function submitNote(b){b.e.submit.onclick();for(const n of walk(b.e.drawerBody)){if(n.tag==='input'&&n.placeholder==='What should we call it?')n.value='Fixture note';if(n.tag==='textarea')n.value='An isolated source-test note';}b.e.drawerBody.lastChild.onclick();}
test('public bootstrap is empty, requests no device permission and performs no passive storage writes',()=>{
 const b=boot();assert.equal(b.p.results(null).length,0);assert.equal(b.writes.length,0);assert.equal(b.permissions.length,0);assert.equal(b.e.hotspots.children.length,6);assert.equal(b.e.roomDock.children.length,6);
 for(const marker of ['PNUTPrivateCatalog','PNUTPrivateQueue','PNUTPrivateAudio','PNUTLoadedAudio','audio-cache','pnut.private.catalog','pnut.tonight.seeded'])assert(!source.includes(marker),marker);
});
test('all six existing rooms open and return without requesting camera or microphone',()=>{
 const b=boot();for(const button of b.e.roomDock.children){button.onclick();assert.equal(b.e.room.hidden,false);assert(b.e.roomContent.children.length>0);b.e.back.onclick();assert.equal(b.e.clubhouse.hidden,false);}assert.equal(b.permissions.length,0);
});
test('source URL normalization, unsafe URL rejection and duplicate identity behavior remain intact',()=>{
 const b=boot(),p=b.p;assert.equal(p.canonical('https://youtu.be/abcdefghijk?si=fixture'),'https://www.youtube.com/watch?v=abcdefghijk');assert.equal(p.canonical('javascript:alert(1)'),'');assert.equal(p.canonical('https://user:secret@example.test/'),'');assert(p.add({title:'Fixture',url:'https://youtu.be/abcdefghijk',tags:['Test']}));assert.equal(p.add({title:'Duplicate',url:'https://www.youtube.com/watch?v=abcdefghijk'}),false);assert.equal(p.results(null).length,1);
});
test('Tonight preserves deduplication, removal and the existing nonrepeating relay activity',()=>{
 const b=boot();b.p.add({id:'fixture',title:'Fixture',type:'idea',tags:[]});assert.equal(b.p.enqueue('fixture'),true);assert.equal(b.p.enqueue('fixture'),false);assert.equal(b.p.queueItems().length,1);b.p.removeQueue('fixture');assert.equal(b.p.queueItems().length,0);const seen=new Set();for(let i=0;i<20;i++)seen.add(b.p.nextRelay());assert.equal(seen.size,20);
});
test('valid prior vault bytes remain unchanged on bootstrap',()=>{
 const raw=JSON.stringify([{id:'saved-fixture',title:'Saved fixture',url:'',type:'idea',tags:[],notes:''}]);const b=boot({'pnut.vault.v1':raw});assert.equal(b.p.results(null).length,1);assert.equal(b.stored['pnut.vault.v1'],raw);assert.equal(b.writes.length,0);
});
for(const raw of ['{broken','null','{}','[null]','[{"id":"fixture","tags":null}]','[{"id":"fixture","tags":[null]}]'])test('unreadable vault is preserved through a new contribution: '+raw,()=>{
 const b=boot({'pnut.vault.v1':raw});submitNote(b);assert.equal(b.stored['pnut.vault.v1'],raw);assert(!b.writes.includes('pnut.vault.v1'));assert.match(b.e.toast.textContent,/left unchanged/);assert.equal(b.e.drawer.hidden,false);
});
test('quota failure does not announce saved success or close the contribution form',()=>{
 const b=boot({}, {quotaDenied:true});submitNote(b);assert.equal(b.stored['pnut.vault.v1'],undefined);assert.match(b.e.toast.textContent,/Could not save/);assert.doesNotMatch(b.e.toast.textContent,/contributions? saved/);assert.equal(b.e.drawer.hidden,false);
});
test('unavailable storage is non-destructive and queue failure does not claim insertion',()=>{
 const b=boot({}, {readDenied:true});assert.equal(b.writes.length,0);b.p.add({id:'fixture',title:'Fixture',type:'idea',tags:[]});assert.equal(b.p.enqueue('fixture'),false);assert.equal(b.p.queueItems().length,0);assert.equal(b.writes.length,0);
});
test('malformed saved queue is not overwritten by enqueue',()=>{
 const raw='{"broken":true}',b=boot({'pnut.tonight.v1':raw});b.p.add({id:'fixture',title:'Fixture',type:'idea',tags:[]});assert.equal(b.p.enqueue('fixture'),false);assert.equal(b.stored['pnut.tonight.v1'],raw);assert(!b.writes.includes('pnut.tonight.v1'));
});
test('corrupt private journal stays unchanged after its explicit save action',()=>{
 const raw='{broken',b=boot({'pnut.private.journal.v1':raw});b.e.roomDock.children[4].onclick();const save=walk(b.e.roomContent).find(n=>n.textContent==='Save private note');assert(save);save.onclick();assert.equal(b.stored['pnut.private.journal.v1'],raw);assert(!b.writes.includes('pnut.private.journal.v1'));
});
