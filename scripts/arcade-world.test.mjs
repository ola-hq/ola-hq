import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const cab=read('studio/games/cabinet.js'),pocket=read('studio/wave-relay-pocket/index.html');
const start='function arcadeReturnNavigation(',end='\n}\n';
const fragment=s=>{const at=s.indexOf(start);assert(at>=0);return s.slice(at,s.indexOf(end,at)+end.length);};
const navSource=fragment(cab);
function harness(href,shared={},time={now:10000000},blocked=false){
 const writes=[],storage={getItem:k=>{if(blocked)throw Error('blocked');return shared[k]??null},setItem:(k,v)=>{if(blocked)throw Error('blocked');writes.push(k);shared[k]=v},removeItem:k=>{if(blocked)throw Error('blocked');delete shared[k]}};
 const factory=vm.runInNewContext('('+navSource+')',{URL});
 return {nav:factory(href,()=>storage,()=>time.now),shared,time,writes};
}
test('exact navigation fragment shared by the two self-contained public bodies',()=>{
 assert.equal(fragment(pocket),navSource);
 assert.match(pocket,/arcadeDoor\.addEventListener\('click',arcadeNavigation.markReturn\)/);
 assert(pocket.indexOf('const arcadeNavigation=')<pocket.indexOf('function shelf()'));
 assert.match(pocket,/u.searchParams.delete\('edition'\)/);
 assert.match(cab,/!document.referrer&&hinted/);
 assert.match(cab,/const hinted=navigation.takeHint\(saved\)/);
 assert.doesNotMatch(navSource,/localStorage|indexedDB|fetch|XMLHttpRequest|score|history\./);
});
for(const prefix of ['', '/ola-hq'])for(const alias of ['lab','studio'])for(const item of ['original','ordered','link']){
 test(`referrerless one-shot ${prefix||'root'}/${alias}/${item}, original launch retained after Editions clears query`,()=>{
  const s=harness('https://example.test'+prefix+'/'+alias+'/games/index.html');
  const saved={v:1,scope:s.nav.scope,item,y:613,at:s.time.now,launch:s.nav.launch(item)};
  s.shared[s.nav.key]=JSON.stringify(saved);
  const target=harness('https://example.test'+prefix+'/'+alias+'/wave-relay-pocket/?edition='+item,s.shared,s.time);
  assert.equal(target.nav.destination,prefix+'/lab/games/');
  target.nav.markReturn({button:0});assert.equal(target.writes.length,1);
  const returnTo=harness('https://example.test'+target.nav.destination,s.shared,s.time);
  assert.equal(returnTo.nav.takeHint(saved),true);assert.equal(returnTo.nav.takeHint(saved),false);
  assert.deepEqual(JSON.parse(s.shared[s.nav.key]),saved,'return hint cannot rewrite launch state/scroll');
 });
}
test('direct visits, duplicate/extra/bad queries and unowned paths never mint hints',()=>{
 const s=harness('https://example.test/lab/games/'),item='ordered';
 const saved={v:1,scope:s.nav.scope,item,y:0,at:s.time.now,launch:s.nav.launch(item)};s.shared[s.nav.key]=JSON.stringify(saved);
 for(const path of ['/lab/wave-relay-pocket/','/lab/wave-relay-pocket/?edition=unknown','/lab/wave-relay-pocket/?edition=ordered&edition=ordered','/lab/wave-relay-pocket/?edition=ordered&next=x','/lab/wave-relay-pocket/?edition=ordered#x','/other/lab/wave-relay-pocket/?edition=ordered','/lab/Wave-relay-pocket/?edition=ordered']){
  const x=harness('https://example.test'+path,s.shared,s.time);x.nav.markReturn({button:0});assert.equal(x.writes.length,0,path);
 }
});
test('modified/prevented clicks, blocked storage, expired/future/tampered launch or marker fail closed',()=>{
 const s=harness('https://example.test/lab/games/'),saved={v:1,scope:s.nav.scope,item:'link',y:408,at:s.time.now,launch:s.nav.launch('link')};
 const target=()=>harness('https://example.test/lab/wave-relay-pocket/?edition=link',s.shared,s.time);
 s.shared[s.nav.key]=JSON.stringify(saved);
 for(const e of [{button:1},{ctrlKey:true},{metaKey:true},{altKey:true},{shiftKey:true},{defaultPrevented:true}]){const x=target();x.nav.markReturn(e);assert.equal(x.writes.length,0)}
 const denied=harness('https://example.test/lab/wave-relay-pocket/?edition=link',s.shared,s.time,true);assert.doesNotThrow(()=>denied.nav.markReturn({}));assert.equal(denied.nav.destination,'/lab/games/');assert.equal(denied.nav.takeHint(saved),false);
 for(const delta of [{scope:'/other/'},{item:'original'},{launch:'/lab/wave-relay-pocket/?edition=original'},{y:-1},{y:1.5},{at:s.time.now+1},{at:s.time.now-7200000}]){
  s.shared[s.nav.key]=JSON.stringify({...saved,...delta});const x=target();x.nav.markReturn({});assert.equal(x.writes.length,0,JSON.stringify(delta));
 }
 s.shared[s.nav.key]=JSON.stringify(saved);
 for(const delta of [{scope:'/other/'},{item:'original'},{recordAt:saved.at-1},{launch:'https://foreign.invalid/'},{at:s.time.now+1},{at:s.time.now-60000}]){
  target().nav.markReturn({});const k=Object.keys(s.shared).find(x=>x.includes('return-hint'));s.shared[k]=JSON.stringify({...JSON.parse(s.shared[k]),...delta});assert.equal(s.nav.takeHint(saved),false,JSON.stringify(delta));assert(!Object.hasOwn(s.shared,k));
 }
 target().nav.markReturn({});s.time.now+=60000;assert.equal(s.nav.takeHint(saved),false);
});
test('Home, exact Deeper Waves placement and App each expose one Arcade door, preserving peers and whole art',()=>{
 for(const path of ['index.html','more-waves.html','app/index.html']){
  const s=read(path);assert.equal((s.match(/data-hq-portal="arcade"/g)||[]).length,1,path);
  assert.match(s,/wave-relay-classic\.d2a1f73c836e\.jpg/);assert.match(s,/width="1280" height="720"/);
  assert.match(s,/Wave Relay Classic gameplay, one of OLA Arcade’s browser games/);assert.match(s,/Open OLA Arcade/);
  const peers=path==='index.html'?['href="fpl-wave.html"','href="gdb-university/"','href="la-ola-cinema-club/"']:path==='more-waves.html'?['class="room capy-entrance"','class="room worlds-entrance"','href="lab/"','Private beta · Your Purple Angel Pass']:['data-world="fpl"','data-world="capybara"','data-world="gdb"','data-world="labs"'];
  for(const peer of peers)assert(s.includes(peer),path+' preserves '+peer);
 }
 const deeper=read('more-waves.html');assert(deeper.indexOf('class="room capy-entrance"')<deeper.indexOf('class="room arcade-entrance"'));assert(deeper.indexOf('class="room arcade-entrance"')<deeper.indexOf('class="room worlds-entrance"'));
 assert.match(deeper,/data-hq-portal="arcade" href="lab\/games\/"/);
 const app=read('app/index.html');assert.match(app,/data-world="arcade" data-tier="main"/);
 const globe=read('hq-globe.js');assert(globe.includes('.home-six-waves>a.room,.world-card[data-tier="main"]'));
 const portal=read('hq-world-portals.js');assert.match(portal,/'worlds','arcade'\]/);assert.doesNotMatch(portal,/publicPages=\{[^;]*arcade:/,'Arcade hover must use still artwork, not boot a game document');
 assert.match(portal,/keys\[i\]==='arcade'.*wave-relay-classic\.d2a1f73c836e\.jpg/);
});
test('actual App classifiers preserve query, Arcade Up and separate Labs tracker at both hosting roots',()=>{
 const source=read('app/app.js'),definitions=source.slice(source.indexOf('function isAllowed('),source.indexOf('const WORLD_BRAND_MARKS'));
 const worldLiteral=source.slice(source.indexOf('const worlds ='),source.indexOf('const rootPath'));
 for(const origin of ['https://ola-hq.com/','https://ola-hq.github.io/ola-hq/']){
  const ctx=vm.createContext({URL});vm.runInContext('const ROOT=new URL('+JSON.stringify(origin)+');'+worldLiteral+'const rootPath=ROOT.pathname;let current=null;const urlFor=key=>new URL(worlds[key].path,ROOT);'+definitions+';this.classify=matchWorld;this.home=isWorldHome;this.setCurrent=v=>current=v;this.up=upTarget;',ctx);
  for(const family of ['lab','studio'])for(const route of ['games/','wave-relay/','wave-relay-pocket/?edition=ordered','flight/','homeward/'])assert.equal(ctx.classify(new URL(family+'/'+route,origin).href),'arcade');
  for(const route of ['lab/arcade/','studio/arcade/','lab/games-extra/','lab/','lab/pnut/'])assert.equal(ctx.classify(new URL(route,origin).href),'labs');
  for(const route of ['capybara-wave.html','gdb-university/','fpl-wave.html'])assert.notEqual(ctx.classify(new URL(route,origin).href),'arcade');
  const requested=new URL('app/?path=lab%2Fwave-relay-pocket%2F%3Fedition%3Dordered',origin).searchParams.get('path'),url=new URL(requested,origin).href;assert.equal(new URL(url).search,'?edition=ordered');assert.equal(ctx.classify(url),'arcade');ctx.setCurrent({world:'arcade',url});assert.equal(ctx.up(),'arcade');ctx.setCurrent({world:'arcade',url:new URL('lab/games/',origin).href});assert.equal(ctx.up(),null);
  assert.equal(ctx.classify('https://foreign.invalid/lab/games/'),null);
 }
});
test('registry pins the complete public games, excludes private input and fingerprints current code',()=>{
 const routes=JSON.parse(read('scripts/lab-routes.json'));
 for(const [path,binding]of Object.entries(routes.publicGames)){
  const bytes=readFileSync(new URL('../studio/'+binding.source,import.meta.url));assert.equal(bytes.length,binding.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),binding.sha256,path);
 }
 const html=read('studio/games/index.html');assert(html.includes('cabinet.js?v='+createHash('sha256').update(cab).digest('hex').slice(0,12)));
 assert.deepEqual(routes.publicFiles.filter(p=>p.startsWith('wave-relay-pocket/')),['wave-relay-pocket/index.html']);
 assert.doesNotMatch(pocket,/\/Users\/|\/Volumes\/|Integration\.json|HANDOFF|\.gbc\b|\.wav\b/);
 assert.equal(Object.keys(routes.publicAudio).length,4);
 for(const [path,binding]of Object.entries(routes.publicAudio)){const bytes=readFileSync(new URL('../studio/'+binding.source,import.meta.url));assert.equal(bytes.length,binding.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),binding.sha256);assert.equal(binding.mime,'audio/mp4');assert.equal(path,'lab/'+binding.source);}
});

test('updated App Arcade classifier has exact source cache identity',()=>{const source=read('app/app.js'),html=read('app/index.html');assert(html.includes('app.js?v='+createHash('sha256').update(source).digest('hex').slice(0,12)));});

test('Homeward shares exact navigation helper and returns only from validated same-tab launch',()=>{
 assert.equal(fragment(read('studio/homeward/index.html')),navSource);
 for(const prefix of ['', '/ola-hq'])for(const family of ['lab','studio']){
  const s=harness('https://example.test'+prefix+'/'+family+'/games/'),saved={v:1,scope:s.nav.scope,item:'homeward',launch:prefix+'/lab/homeward/',y:440,at:s.time.now};s.shared[s.nav.key]=JSON.stringify(saved);
  const game=harness('https://example.test'+prefix+'/'+family+'/homeward/',s.shared,s.time);assert.equal(game.nav.destination,prefix+'/lab/games/');game.nav.markReturn({});assert.equal(s.nav.takeHint(saved),true);assert.equal(s.nav.takeHint(saved),false);
  for(const suffix of ['?edition=original','#x','extra/']){harness('https://example.test'+prefix+'/'+family+'/homeward/'+suffix,s.shared,s.time).nav.markReturn({});assert.equal(s.nav.takeHint(saved),false);}
  game.nav.markReturn({metaKey:true});assert.equal(s.nav.takeHint(saved),false);game.nav.markReturn({});s.time.now+=60000;assert.equal(s.nav.takeHint(saved),false);
 }
});
