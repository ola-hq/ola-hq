const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../studio/pnut/app.js'),'utf8');
test('Labs entry is appended without changing any existing parent content',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../studio/index.html'),'utf8');const matches=[...html.matchAll(/<article class="project"[^>]*data-pnut-portal[\s\S]*?<\/article>/g)];assert.equal(matches.length,1);const card=matches[0][0];assert.match(card,/href="pnut\/"/);assert.match(card,/pnut-horizontal-cream\.svg/);assert.match(card,/Device-local preview/);assert.equal(new URL('pnut/','https://ola-hq.com/lab/').href,'https://ola-hq.com/lab/pnut/');const binhola=[...html.matchAll(/<article class="project" data-experiment="experience" aria-labelledby="binhola-title">[\s\S]*?<\/article>/g)];assert.equal(binhola.length,1);assert.match(binhola[0][0],/href="binhola\/"/);assert.match(binhola[0][0],/id="binhola-title">BIÑHOLA/);const inverse=html.replace(card+'\n','').replace(binhola[0][0]+'\n','');assert.equal(require('node:crypto').createHash('sha256').update(inverse).digest('hex'),'a89f320546d53c483dc0dbdae6ff08498ed82475435b87abaf57ba73e317fb20');
});
test('PNUT retains an explicit parent return at narrow widths',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../studio/pnut/index.html'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../studio/pnut/style.css'),'utf8');assert.match(html,/class="labs-return" href="\.\.\/">OLA Labs<\/a>/);assert.doesNotMatch(css,/\.labs-return\s*\{[^}]*display\s*:\s*none/);assert.match(css,/\.labs-return\s*\{[^}]*min-height:44px/);
});
class El{
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.value='';this.hidden=false;this.files=[];const classes=new Set();this.classList={add(...v){v.forEach(x=>classes.add(x))},remove(...v){v.forEach(x=>classes.delete(x))},toggle(v){if(classes.has(v)){classes.delete(v);return false}classes.add(v);return true},contains(v){return classes.has(v)}};}
 appendChild(x){this.children.push(x);x.parentNode=this;return x}removeChild(x){this.children=this.children.filter(n=>n!==x);x.parentNode=null}remove(){this.parentNode?.removeChild(this)}setAttribute(k,v){this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]??null}removeAttribute(k){delete this.attrs[k]}focus(){this.ownerDocument.activeElement=this}click(){if(this.onclick)this.onclick()}addEventListener(){}querySelectorAll(){return []}scrollIntoView(){}get lastChild(){return this.children.at(-1)}set innerHTML(v){this.children=[]}get innerHTML(){return ''}
}
function boot(initial={},options={}){
 const elements={},stored={...initial},writes=[],permissions=[];
 const doc={body:new El('body'),head:new El('head'),createElement(t){const el=new El(t);el.ownerDocument=doc;return el},getElementById(id){if(!elements[id])elements[id]=this.createElement('div');return elements[id]},addEventListener(){}};
 doc.getElementById('room').hidden=true;doc.getElementById('drawer').hidden=true;
 const context={document:doc,window:{scrollY:0,scrollTo(x,y){this.scrollY=y},open(){throw Error('Unexpected external navigation')}},localStorage:{getItem(k){if(options.readDenied)throw Error('Unavailable');return stored[k]??null},setItem(k,v){writes.push(k);if(options.quotaDenied)throw Error('Quota');stored[k]=v}},navigator:{mediaDevices:{getUserMedia(){permissions.push('requested');return Promise.reject(Error('Mock denial'))}}},URL,Blob,setTimeout:()=>0,clearTimeout(){},console,Date,Math};
 vm.runInNewContext(source,context);return{p:context.window.PNUTTest,e:elements,stored,writes,permissions,doc,w:context.window};
}
function walk(el){return [el,...el.children.flatMap(walk)]}
function submitNote(b){b.e.submit.onclick();for(const n of walk(b.e.drawerBody)){if(n.tag==='input'&&n.placeholder==='What should we call it?')n.value='Fixture note';if(n.tag==='textarea')n.value='An isolated source-test note';}b.e.drawerBody.lastChild.onclick();}
test('public bootstrap is empty, requests no device permission and performs no passive storage writes',()=>{
 const b=boot();assert.equal(b.p.results(null).length,0);assert.equal(b.writes.length,0);assert.equal(b.permissions.length,0);assert.equal(b.e.hotspots.children.length,6);assert.equal(b.e.roomDock.children.length,6);
 for(const marker of ['PNUTPrivateCatalog','PNUTPrivateQueue','PNUTPrivateAudio','PNUTLoadedAudio','audio-cache','pnut.private.catalog','pnut.tonight.seeded'])assert(!source.includes(marker),marker);
});
test('all six existing rooms open and return without requesting camera or microphone',()=>{
 const b=boot();for(const button of b.e.roomDock.children){button.onclick();assert.equal(b.e.room.hidden,true);b.e.gatewayEnter.onclick();assert.equal(b.e.room.hidden,false);assert(b.e.roomContent.children.length>0);b.e.back.onclick();assert.equal(b.e.clubhouse.hidden,false);}assert.equal(b.permissions.length,0);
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
 const raw='{broken',b=boot({'pnut.private.journal.v1':raw});b.e.roomDock.children[4].onclick();b.e.gatewayEnter.onclick();const save=walk(b.e.roomContent).find(n=>n.textContent==='Save private note');assert(save);save.onclick();assert.equal(b.stored['pnut.private.journal.v1'],raw);assert(!b.writes.includes('pnut.private.journal.v1'));
});

test('selection and keyboard navigation preview a room without entering or changing storage',()=>{
 const b=boot(),buttons=b.e.roomDock.children;
 buttons[1].onclick();assert.equal(b.e.room.hidden,true);assert.equal(b.e.gatewayTitle.textContent,'Cinema');assert.equal(buttons[1].attrs['aria-pressed'],'true');assert.equal(buttons[0].attrs['aria-pressed'],'false');
 buttons[1].onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(b.doc.activeElement,buttons[2]);assert.equal(b.e.gatewayTitle.textContent,'Arcade');assert.equal(b.e.room.hidden,true);
 buttons[0].onkeydown({key:'ArrowLeft',preventDefault(){}});assert.equal(b.doc.activeElement,buttons[5]);assert.equal(buttons[5].attrs['aria-pressed'],'true');assert.equal(b.writes.length,0);assert.equal(b.permissions.length,0);
});
test('explicit entry and Back preserve room, opener, clubhouse and room scroll without vault writes',()=>{
 const b=boot();b.e.roomDock.children[1].onclick();b.w.scrollY=211;b.e.gatewayEnter.onclick();assert.equal(b.doc.activeElement,b.e.back);assert.equal(b.e.clubhouse.inert,true);assert.equal(b.doc.body.dataset.activeRoom,'screen');
 b.e.room.scrollTop=87;b.e.back.onclick();assert.equal(b.doc.activeElement,b.e.gatewayEnter);assert.equal(b.w.scrollY,211);assert.equal(b.e.clubhouse.inert,false);assert.equal(b.e.room.hidden,true);assert.equal(b.doc.body.dataset.selectedRoom,'screen');
 b.e.gatewayEnter.onclick();assert.equal(b.e.room.scrollTop,87);b.e.back.onclick();assert.equal(b.writes.length,0);
});
test('same-room Sound retains the actual deck node on Back and re-entry; another room replaces it',()=>{
 const b=boot();b.e.hotspots.children[0].onclick();const deck=walk(b.e.roomContent).find(x=>x.id==='waveAudio');assert(deck);b.e.room.scrollTop=123;
 b.e.back.onclick();assert.equal(b.doc.activeElement,b.e.hotspots.children[0]);assert.equal(walk(b.e.roomContent).find(x=>x.id==='waveAudio'),deck);
 b.e.hotspots.children[0].onclick();assert.equal(walk(b.e.roomContent).find(x=>x.id==='waveAudio'),deck);assert.equal(b.e.room.scrollTop,123);b.e.back.onclick();
 b.e.hotspots.children[1].onclick();assert(!walk(b.e.roomContent).includes(deck));b.e.back.onclick();b.e.hotspots.children[0].onclick();assert.notEqual(walk(b.e.roomContent).find(x=>x.id==='waveAudio'),deck);assert.equal(b.writes.length,0);assert.equal(b.permissions.length,0);
});
test('a successful new contribution invalidates retained Sound DOM without weakening vault save checks',()=>{
 const b=boot();b.e.hotspots.children[0].onclick();const deck=walk(b.e.roomContent).find(x=>x.id==='waveAudio');b.e.back.onclick();submitNote(b);assert(b.writes.includes('pnut.vault.v1'));b.e.hotspots.children[0].onclick();assert.notEqual(walk(b.e.roomContent).find(x=>x.id==='waveAudio'),deck);
});
test('twelve optional experiences use distinct explicit secure provider links across five rooms',()=>{
 const b=boot(),seen=new Set(),counts=[3,2,3,1,3,0];
 for(let i=0;i<6;i++){b.e.roomDock.children[i].onclick();b.e.gatewayEnter.onclick();const shelf=b.e.roomContent.children.find(x=>x.className==='pn-experiences');if(counts[i]){assert(shelf);const cards=shelf.children[1].children;assert.equal(cards.length,counts[i]);for(const a of cards){assert.equal(a.tag,'a');assert.equal(a.target,'_blank');assert.equal(a.rel,'noopener noreferrer');assert.equal(new URL(a.href).protocol,'https:');assert(!seen.has(a.href));seen.add(a.href);}}else assert.equal(shelf,undefined);b.e.back.onclick();}
 assert.equal(seen.size,12);assert.equal(b.writes.length,0);assert.equal(b.permissions.length,0);
});
test('child artwork uses approved existing whole assets and the new bounded Cinema delivery image',()=>{
 const b=boot(),paths=['../../assets/wave26/brand/current/main06-d55cdd38d937.webp','assets/gateway/cinema-scene-717d81a8-360.webp',null,'../../assets/brand-entries/polaroid-cutout-5817e84d33f7.png'];
 for(const i of [0,1,3]){b.e.roomDock.children[i].onclick();b.e.gatewayEnter.onclick();assert.equal(walk(b.e.roomContent).find(x=>x.className==='gateway-child-art').src,paths[i]);b.e.back.onclick();}
 assert(!source.includes('main06-b589218e7875.png'));assert(!source.includes('assets/gateway/wave_current_main.png'));assert(!source.includes('assets/gateway/polaroid_cutout.png'));assert.equal(b.writes.length,0);
});
test('Arcade links distinguish tracker, browser Classic and experimental Flight from native editions',()=>{
 const b=boot();b.e.roomDock.children[2].onclick();b.e.gatewayEnter.onclick();const our=walk(b.e.roomContent).find(x=>x.tag==='button'&&x.textContent==='Our games');assert(our);our.onclick();
 for(const href of ['https://ola-hq.com/lab/games/','https://ola-hq.com/lab/arcade/','https://ola-hq.com/lab/wave-relay/','https://ola-hq.com/lab/flight/'])assert(walk(b.e.roomContent).some(x=>x.href===href));
 assert(walk(b.e.roomContent).some(x=>/Native Original and Ordered GBC are separate editions/.test(x.textContent)));assert.equal(b.writes.length,0);
});
test('ambient room chooser remains reversible without exiting the selected room on preview',()=>{
 const b=boot();b.e.ambient.onclick();b.e.gatewayToggle.onclick();assert.equal(b.e.gatewayToggle.attrs['aria-expanded'],'true');assert(b.doc.body.classList.contains('gateway-expanded'));b.e.roomDock.children[1].onclick();assert.equal(b.e.room.hidden,true);b.e.gatewayEnter.onclick();b.e.back.onclick();assert(b.doc.body.classList.contains('ambient'));b.e.ambient.onclick();assert.equal(b.e.gatewayToggle.attrs['aria-expanded'],'false');assert(!b.doc.body.classList.contains('gateway-expanded'));assert.equal(b.writes.length,0);
});
