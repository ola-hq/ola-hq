const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{createHash}=require('node:crypto');
const cursor=require('../assets/shared/world-cursor.js');
const expectedLegacyAssets={
  "trophy.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "54f999d2bc7e671ef1e514a4b25fa80d7b5e0bdebd6c8884c08e1cc97700d18c"
  },
  "note.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      14,
      3
    ],
    "sha256": "f7ebff06511954d8a169a3cb6db0bbf12c96f74a71fb6dd99d5e46159d9de914"
  },
  "cinema.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "8f6bcb009c6fbe362f947bc3c3c505e41c609e17b89fa7acc5aca9bf945c93ff"
  },
  "note-key.png": {
    "size": [
      48,
      40
    ],
    "hotspot": [
      14,
      3
    ],
    "sha256": "a246665073c7694a66a8b75f5c2fa1f1575b6d19a0cb351d08b2d12b110cdd5e"
  },
  "hq-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "981b8a30ef6aaf33c620e01b806a6fbba9afc29b729eeae89c57ff4624d8f248"
  },
  "key.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "67712de873be16ccbf5c4f5d2901a1950b6ff7122f20281cc62a1f1b87ad7d8b"
  },
  "wave-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "1030358a0d08afcf7d37ead97267d244ae452af0ee4740a0b02cddfe9cbd47ef"
  },
  "cinema-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "071f738535957df4715fd1096d43bd288ce17f52724aad1177404e68ce73372c"
  },
  "note-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      14,
      3
    ],
    "sha256": "0f88630a85485502c76bf6bb2692c7203cbc8eebfc70e0f05967323187d20a45"
  },
  "wave.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "bdcec6788a4f59afffec2fa8d6d14ae35265ad223a54fdc891df33770f955c41"
  },
  "polaroid-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "f501f58dad2e6ed68e75080b48cdf69850abb889e07c733b31245d0575a6ec53"
  },
  "hq.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "3e5745e764bc53e008c38ba582770da72b42350eab799ac1fe99d14cd15b2165"
  },
  "trophy-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "ee70fd4854463250404f3282aedb081b372869a3c88544594408d5334a5a3ca8"
  },
  "polaroid.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "030696b0c96d48ab1cf75fddd3ec4ae93804964361a9dcde4a5c2f4e22d52aa9"
  },
  "heart.png": {
    "size": [
      40,
      40
    ],
    "hotspot": [
      3,
      5
    ],
    "sha256": "2de52a6b95499185d7793d189a3d0ea02c848ada1c4fa989426b84a4ca7a51d1"
  },
  "heart-active.png": {
    "size": [
      40,
      40
    ],
    "hotspot": [
      3,
      5
    ],
    "sha256": "f62b5a45ed6006f77169d8a50f7c2cc8284555f4cc3fb4235e7de9358a0fbc27"
  },
  "heart-key.png": {
    "size": [
      36,
      42
    ],
    "hotspot": [
      3,
      5
    ],
    "sha256": "cda7aab77ea017d593772565c925747f6053f82445039af8ee6f6bbe82f1acc5"
  }
};
const expectedV12Assets={
  "cinema-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "071f738535957df4715fd1096d43bd288ce17f52724aad1177404e68ce73372c"
  },
  "cinema.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "8f6bcb009c6fbe362f947bc3c3c505e41c609e17b89fa7acc5aca9bf945c93ff"
  },
  "heart-active.png": {
    "size": [
      40,
      40
    ],
    "hotspot": [
      3,
      5
    ],
    "sha256": "f62b5a45ed6006f77169d8a50f7c2cc8284555f4cc3fb4235e7de9358a0fbc27"
  },
  "heart-key.png": {
    "size": [
      36,
      42
    ],
    "hotspot": [
      3,
      5
    ],
    "sha256": "cda7aab77ea017d593772565c925747f6053f82445039af8ee6f6bbe82f1acc5"
  },
  "heart.png": {
    "size": [
      40,
      40
    ],
    "hotspot": [
      3,
      5
    ],
    "sha256": "2de52a6b95499185d7793d189a3d0ea02c848ada1c4fa989426b84a4ca7a51d1"
  },
  "hq-active.png": {
    "size": [
      44,
      38
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "116b920414d820e982e841d592ab2b381371b480b69bb8557c8c2af5391ef84b"
  },
  "hq.png": {
    "size": [
      44,
      38
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "b6b1054682da0c196bb678b7845695bed3ed43c00eeb9439c0a066dbe7637ebf"
  },
  "key.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "67712de873be16ccbf5c4f5d2901a1950b6ff7122f20281cc62a1f1b87ad7d8b"
  },
  "note-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      14,
      3
    ],
    "sha256": "0f88630a85485502c76bf6bb2692c7203cbc8eebfc70e0f05967323187d20a45"
  },
  "note-key.png": {
    "size": [
      48,
      40
    ],
    "hotspot": [
      14,
      3
    ],
    "sha256": "a246665073c7694a66a8b75f5c2fa1f1575b6d19a0cb351d08b2d12b110cdd5e"
  },
  "note.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      14,
      3
    ],
    "sha256": "f7ebff06511954d8a169a3cb6db0bbf12c96f74a71fb6dd99d5e46159d9de914"
  },
  "polaroid-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "ddccf16628f11f916cead8639db806832ac82012e7ff4aea42c6a3275c761c88"
  },
  "polaroid.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "9250fb2fffa61a0aae6c89bd798374e6d6f918554542773eff0dc433b0e3be6f"
  },
  "trophy-active.png": {
    "size": [
      39,
      38
    ],
    "hotspot": [
      6,
      4
    ],
    "sha256": "1be84e287040b887096d8a5a7217022066e0e3c8e2a427e51344e85056998195"
  },
  "trophy-key.png": {
    "size": [
      39,
      41
    ],
    "hotspot": [
      6,
      4
    ],
    "sha256": "6a52ce237bc917ede116046daa26dc3e62fc3ccd2aefb0aa5def3ee442b8f79c"
  },
  "trophy.png": {
    "size": [
      39,
      38
    ],
    "hotspot": [
      6,
      4
    ],
    "sha256": "3ad4b009b89651bc254722279f573e226de8512847d7d120554f20f4b83d536d"
  },
  "wave-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "a91001ebd9f121218f0041db1de68e0e20bcdf925d823f23eade16a25c4304a7"
  },
  "wave.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "1151adf7977de96d7cd5d83eccde0401fdf3f8d31c4b025ccd1bcbd3666870c8"
  }
};

const expectedAssets={
  "cinema-active.png": {
    "size": [
      36,
      46
    ],
    "hotspot": [
      5,
      3
    ],
    "sha256": "a788a30ec8a85f57853851780d4c65d0d8c12da47b561e1fc9143054ec656f1a"
  },
  "cinema-key.png": {
    "size": [
      38,
      40
    ],
    "hotspot": [
      5,
      3
    ],
    "sha256": "7b55a0430761d9a5a6442baa37b000782ca8d05dfb0643d58eec8446d744f910"
  },
  "cinema.png": {
    "size": [
      36,
      46
    ],
    "hotspot": [
      5,
      3
    ],
    "sha256": "9cd41676bcf95a76472756ed2a3e6c311ad7c6f91e2d02f8d62de62faf2a3bb1"
  },
  "heart-active.png": {
    "size": [
      40,
      40
    ],
    "hotspot": [
      3,
      5
    ],
    "sha256": "f62b5a45ed6006f77169d8a50f7c2cc8284555f4cc3fb4235e7de9358a0fbc27"
  },
  "heart-key.png": {
    "size": [
      36,
      42
    ],
    "hotspot": [
      3,
      5
    ],
    "sha256": "cda7aab77ea017d593772565c925747f6053f82445039af8ee6f6bbe82f1acc5"
  },
  "heart.png": {
    "size": [
      40,
      40
    ],
    "hotspot": [
      3,
      5
    ],
    "sha256": "2de52a6b95499185d7793d189a3d0ea02c848ada1c4fa989426b84a4ca7a51d1"
  },
  "hq-active.png": {
    "size": [
      38,
      49
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "866541476b1a52ad2c697bc5abb7ed268e5d25eee2b2c5f05c204024f31ff17e"
  },
  "hq.png": {
    "size": [
      38,
      49
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "bacbfeb3e47ba11d4609a3c5ae6bb51822e57e82d92e14fe8fca9b0196868904"
  },
  "key.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "67712de873be16ccbf5c4f5d2901a1950b6ff7122f20281cc62a1f1b87ad7d8b"
  },
  "note-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      14,
      3
    ],
    "sha256": "0f88630a85485502c76bf6bb2692c7203cbc8eebfc70e0f05967323187d20a45"
  },
  "note-key.png": {
    "size": [
      48,
      40
    ],
    "hotspot": [
      14,
      3
    ],
    "sha256": "a246665073c7694a66a8b75f5c2fa1f1575b6d19a0cb351d08b2d12b110cdd5e"
  },
  "note.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      14,
      3
    ],
    "sha256": "f7ebff06511954d8a169a3cb6db0bbf12c96f74a71fb6dd99d5e46159d9de914"
  },
  "polaroid-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "ddccf16628f11f916cead8639db806832ac82012e7ff4aea42c6a3275c761c88"
  },
  "polaroid.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "9250fb2fffa61a0aae6c89bd798374e6d6f918554542773eff0dc433b0e3be6f"
  },
  "trophy-active.png": {
    "size": [
      39,
      38
    ],
    "hotspot": [
      6,
      4
    ],
    "sha256": "1be84e287040b887096d8a5a7217022066e0e3c8e2a427e51344e85056998195"
  },
  "trophy-key.png": {
    "size": [
      39,
      41
    ],
    "hotspot": [
      6,
      4
    ],
    "sha256": "6a52ce237bc917ede116046daa26dc3e62fc3ccd2aefb0aa5def3ee442b8f79c"
  },
  "trophy.png": {
    "size": [
      39,
      38
    ],
    "hotspot": [
      6,
      4
    ],
    "sha256": "3ad4b009b89651bc254722279f573e226de8512847d7d120554f20f4b83d536d"
  },
  "wave-active.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "a91001ebd9f121218f0041db1de68e0e20bcdf925d823f23eade16a25c4304a7"
  },
  "wave.png": {
    "size": [
      36,
      40
    ],
    "hotspot": [
      3,
      3
    ],
    "sha256": "1151adf7977de96d7cd5d83eccde0401fdf3f8d31c4b025ccd1bcbd3666870c8"
  }
};

test('every declared native asset is approved exact bytes with a valid matching CSS hotspot',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../assets/shared/world-cursor.css'),'utf8');
 const actual=[...css.matchAll(/url\("cursor-charms-v13\/([^"]+)"\) (\d+) (\d+), (auto|pointer)/g)];
 assert.equal(actual.length,19);assert.equal(new Set(actual.map(m=>m[1])).size,19);
 assert.deepEqual([...cursor.legacyAssets].sort(),Object.keys(expectedLegacyAssets).map(n=>'assets/shared/cursor-charms-v10/'+n).concat(Object.keys(expectedV12Assets).map(n=>'assets/shared/cursor-charms-v12/'+n)).sort());
 for(const [name,e]of Object.entries(expectedLegacyAssets)){const b=fs.readFileSync(path.join(__dirname,'../assets/shared/cursor-charms-v10',name));assert.equal(createHash('sha256').update(b).digest('hex'),e.sha256,'legacy '+name)}
 for(const [name,e]of Object.entries(expectedV12Assets)){const b=fs.readFileSync(path.join(__dirname,'../assets/shared/cursor-charms-v12',name));assert.equal(createHash('sha256').update(b).digest('hex'),e.sha256,'legacy v12 '+name)}
 assert.equal(cursor.legacyAssets.length,35);
 assert.deepEqual([...cursor.assets].sort(),Object.keys(expectedAssets).map(n=>'assets/shared/cursor-charms-v13/'+n).sort());
 for(const [,name,x,y]of actual){
  const expected=expectedAssets[name],data=fs.readFileSync(path.join(__dirname,'../assets/shared/cursor-charms-v13',name));
  assert.equal(createHash('sha256').update(data).digest('hex'),expected.sha256,name);
  assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],expected.size);
  assert.deepEqual([Number(x),Number(y)],expected.hotspot,name);
  assert.ok(Number(x)<expected.size[0]&&Number(y)<expected.size[1]);
 }
});

test('canonical nested and app-world routes select the approved families without query leakage',()=>{
 const groups={hq:['','index.html','app/index.html','simulation-wave/index.html','more-waves.html','tools.html','private-tools/index.html','orientation.html','publish.html','archive.html','what-wave.html','worlds-beta/index.html'],heart:['la-ola-de-amor/index.html','la-ola-de-amor/scan/guide/magic-mirror/index.html'],polaroid:['our-polaroid-project/events/lib-2026/index.html'],cinema:['la-ola-cinema-club/films/film/index.html','blockbuster-wave/index.html'],music:['wave-26.html','gdb-university/media.html','gdb-wave.html'],football:['fpl-wave.html','fpl-league-hq.html','football-wave.html','arsenal-wave.html','collectibles/index.html'],calm:['willpwr-wave.html','wu-wei-wave.html','offbrand-wave.html','capybara-wave.html']};
 for(const [family,paths]of Object.entries(groups))for(const p of paths){assert.equal(cursor.familyForPath(p),family,p);assert.equal(cursor.familyForPath('./'+p+'?v=12#room'),family,p)}
});

function worldFixture(missing=[]){
 const elements={},attrs={},classes=new Set(),observed=[];let callback,writes=0,disconnects=0;
 for(const id of ['app','club006','gardenRoomOverlay','hqRoomOverlay','roomShell','mapShell','welcomeShell'])if(!missing.includes(id))elements[id]={hidden:true,dataset:{},closest(){return this.hidden?this:null}};
 const html={classList:{contains:k=>classes.has(k)},getAttribute:k=>attrs[k],setAttribute(k,v){attrs[k]=v;writes++}};
 const doc={documentElement:html,body:{},getElementById:id=>elements[id]};
 class Observer{constructor(fn){callback=fn}observe(target,options){observed.push({target,options})}disconnect(){disconnects++}}
 const mounted=cursor.mount(doc,'worlds-beta/index.html',Observer);
 return {elements,classes,attrs,mounted,paint:()=>callback([{type:'attributes',target:elements.app}]),insert:()=>callback([{type:'childList',target:doc.body}]),writes:()=>writes,disconnected:()=>disconnects,observed,html,doc};
}

test('actual DOM observer respects Club, garden, active room and Village precedence including stale state',()=>{
 const f=worldFixture(),e=f.elements;
 e.app.dataset.world='calm';e.mapShell.hidden=false;f.paint();assert.equal(f.attrs['data-ola-cursor-family'],'hq');
 e.mapShell.hidden=true;e.roomShell.hidden=false;f.paint();assert.equal(f.attrs['data-ola-cursor-family'],'calm');
 e.app.dataset.world='sub';f.paint();assert.equal(f.attrs['data-ola-cursor-family'],'hq');
 e.app.dataset.world='work';f.paint();assert.equal(f.attrs['data-ola-cursor-family'],'hq');
 e.gardenRoomOverlay.hidden=false;f.paint();assert.equal(f.attrs['data-ola-cursor-family'],'calm');
 e.club006.hidden=false;f.paint();assert.equal(f.attrs['data-ola-cursor-family'],'music');
 e.club006.hidden=true;f.classes.add('club-active');f.paint();assert.equal(f.attrs['data-ola-cursor-family'],'music');
 f.classes.delete('club-active');e.gardenRoomOverlay.hidden=true;e.hqRoomOverlay.hidden=false;f.paint();assert.equal(f.attrs['data-ola-cursor-family'],'hq');
 e.hqRoomOverlay.hidden=true;e.roomShell.hidden=true;e.welcomeShell.hidden=false;e.app.dataset.world='calm';f.paint();assert.equal(f.attrs['data-ola-cursor-family'],'hq');
 const before=f.writes();f.paint();assert.equal(f.writes(),before,'no self-triggering mutation writes');
 const htmlWatch=f.observed.find(r=>r.target===f.html),appWatch=f.observed.find(r=>r.target===e.app),bodyWatch=f.observed.find(r=>r.target===f.doc.body);
 assert.deepEqual(htmlWatch.options,{attributes:true,attributeFilter:['class']});
 assert.deepEqual(appWatch.options.attributeFilter,['hidden','class','aria-hidden','data-world']);
 assert.deepEqual(bodyWatch.options,{childList:true,subtree:true});assert.ok(f.observed.every(r=>!r.options.attributes||!r.options.subtree));
 const inserted=f.writes();f.insert();assert.equal(f.writes(),inserted,'ordinary added control nodes do not reroute');
 f.mounted.destroy();assert.equal(f.disconnected(),1);
});

test('late-inserted Club and garden roots acquire only their own visibility observers',()=>{
 const f=worldFixture(['club006','gardenRoomOverlay']);
 f.elements.club006={hidden:false,dataset:{},closest(){return this.hidden?this:null}};f.insert();assert.equal(f.attrs['data-ola-cursor-family'],'music');
 f.elements.club006.hidden=true;f.elements.gardenRoomOverlay={hidden:false,dataset:{room:'treehouse'},closest(){return this.hidden?this:null}};f.insert();assert.equal(f.attrs['data-ola-cursor-family'],'calm');
 for(const id of ['club006','gardenRoomOverlay'])assert.equal(f.observed.filter(r=>r.target===f.elements[id]).length,1);
 f.insert();assert.equal(f.observed.filter(r=>r.target===f.elements.club006).length,1);
});

test('family bootstrap touches only document metadata and installs no pointer or control behavior',()=>{
 const file=fs.readFileSync(path.join(__dirname,'../assets/shared/world-cursor.js'),'utf8'),attrs={};
 const deny=()=>{throw Error('Cursor selection must not own input, storage, network or animation')};
 const win={location:{href:'https://ola-hq.github.io/ola-hq/our-polaroid-project/events/lib-2026/index.html'},document:{currentScript:{src:'https://ola-hq.github.io/ola-hq/assets/shared/world-cursor.js?v=123'},documentElement:{getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v},addEventListener:deny,createElement:deny},requestAnimationFrame:deny,setInterval:deny,fetch:deny,localStorage:new Proxy({},{get:deny})};
 vm.runInNewContext(file,{window:win,URL});assert.equal(attrs['data-ola-cursor-family'],'polaroid');
 assert.deepEqual(Object.keys(attrs),['data-ola-cursor-family']);
});

test('all cursor declarations are inside the fine-hover and forced-colors safety gate',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../assets/shared/world-cursor.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
 const gate=css.match(/@media\s*\(hover: hover\) and \(pointer: fine\) and \(forced-colors: none\)\s*\{/);assert.ok(gate);
 let depth=1,i=gate.index+gate[0].length;for(;i<css.length&&depth;i++){if(css[i]==='{')depth++;if(css[i]==='}')depth--}
 assert.equal(depth,0);assert.equal(css.slice(i).trim(),'','no cursor override outside the safety gate');
 assert.doesNotMatch(css,/animation\s*:|transition\s*:/);
 assert.match(css,/:is\(input, textarea, select, audio, video, iframe, object, embed\) \*\s*\{\s*cursor: auto !important/);
 assert.match(css,/contenteditable="plaintext-only"\]\) \*\s*\{\s*cursor: text !important/);
 assert.match(css,/:where\(:disabled, \[aria-disabled="true"\], \[inert\]\) \{ cursor: auto; \}/);
 assert.match(css,/:where\(:disabled, \[aria-disabled="true"\], \[inert\]\) \* \{ cursor: inherit; \}/);
 assert.equal((css.match(/:disabled \*,/g)||[]).length,4,"generic Clickable, Cinema deck hover/held, and Seeker exclude disabled ancestors");
 const authored=fs.readFileSync(path.join(__dirname,"../arsenal-scores.css"),"utf8");
 assert.match(authored,/\.ars-scores-date button:disabled\{[^}]*cursor:not-allowed/);
 assert.doesNotMatch(css,/cursor: auto !important;[^}]*\}\s*\/\* Exclude disabled/);
 assert.match(css,/:where\(\[draggable="true"\]\) \{ cursor: auto; \}/);
 assert.match(css,/\.has-3d-globe,[\s\S]*\.cabin-view,[\s\S]*\.stage-cards\[data-deck-ready\]/);
 assert.ok(css.includes('.stage-cards[data-deck-ready] *, [style*="cursor:"]'));
 assert.match(css,/:where\(html\) \{ cursor: var\(--ola-cursor-explorer\); \}/);
 assert.doesNotMatch(css,/:where\(html, body\)|:where\(body\)|body\s*\*/,'authored html cursors and child span resize/grab cursors must continue to inherit normally');
 // Seeker is restricted to three genuine, keyboard/touch-operable cabin buttons.
 const passage=fs.readFileSync(path.join(__dirname,'../labs/lore-preview/passage.html'),'utf8');
 for(const id of ['chair','bar','window']){assert.match(passage,new RegExp('<button[^>]*data-secret="'+id+'"'));assert.ok(css.includes('button.scene-region[data-secret="'+id+'"]'))}
 assert.doesNotMatch(css,/\[data-secret\](?!\s*=)/);
});

test('projection opts in only the My Tools shell and preserves body/private embed and admin exclusions',async()=>{
 const {withWorldCursor}=await import('./shared-world-style.mjs');
 const body='<body><iframe id="private-frame" hidden></iframe><script>const existing="access unchanged";</script></body>';
 const source='<html lang="en"><head><title>Private tools</title></head>'+body+'</html>';
 const result=withWorldCursor(source,'private-tools/index.html','abcdef0123456789');
 assert.ok(result.includes('data-ola-cursor-family="hq"'));assert.ok(result.includes('../assets/shared/world-cursor.js?v=abcdef012345'));assert.ok(result.includes(body));
 assert.equal(withWorldCursor(result,'private-tools/index.html','another'),result);
 assert.equal(withWorldCursor(source,'private-tools/admin.html','123'),source);assert.equal(withWorldCursor(source,'analytics/index.html','123'),source);
});

test('unavailable Polaroid photographs retain Explorer without changing real controls or native cursors',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../assets/shared/world-cursor.css'),'utf8');
 const rules=[...css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)];
 const unavailable=rules.filter(r=>r[1].includes('div.photo:not([data-photo])'));
 assert.equal(unavailable.length,1);assert.ok(unavailable[0][1].trim().startsWith(':root[data-ola-cursor-family="polaroid"] :where(div.photo:not([data-photo])):not(:where('));
 for(const guard of ['[style*="cursor:"] *','[draggable="true"] *','[contenteditable] *','[aria-disabled="true"] *','[inert] *'])assert.ok(unavailable[0][1].includes(guard),guard);
 assert.equal(unavailable[0][2].trim(),'cursor: var(--ola-cursor-explorer);');
 assert.equal((css.match(/cursor:\s*inherit\s*!important/g)||[]).length,1,'only the bounded Cinema deck A inherits held-stage feedback');
 const portfolio=fs.readFileSync(path.join(__dirname,'../our-polaroid-project/portfolio.js'),'utf8'),portfolioCSS=fs.readFileSync(path.join(__dirname,'../our-polaroid-project/portfolio.css'),'utf8');
 assert.match(portfolio,/<button class="photo" data-photo=/);assert.match(portfolio,/<img loading="lazy" decoding="async"/);assert.match(portfolio,/<span>FRAME /);
 assert.match(portfolio,/<div class="photo"><div class="unavailable">Photograph not available yet/);assert.match(portfolio,/querySelectorAll\('\[data-photo\]'\)/);
 assert.match(portfolioCSS,/\.photo\{[^}]*cursor:pointer/);
 const gallery=fs.readFileSync(path.join(__dirname,'../shared/gallery/gallery.js'),'utf8');assert.match(gallery,/<button type="button" class="og-frame" data-photo=/);
 const cinema=fs.readFileSync(path.join(__dirname,'../la-ola-cinema-club/assets/contact-sheet.js'),'utf8');assert.match(cinema,/node\('button','contact-card'\)/);
 const deckCSS=fs.readFileSync(path.join(__dirname,'../la-ola-cinema-club/assets/recaps.css'),'utf8');assert.match(deckCSS,/\.stage-cards\[data-deck-ready\]\{[^}]*cursor:grab/);assert.match(deckCSS,/\.stage-cards\[data-deck-ready\]:active\{[^}]*cursor:grabbing/);
});


test('refined trophy keeps the same click point for Explorer, Clickable and genuine Seeker',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../assets/shared/world-cursor.css'),'utf8');
 const block=css.match(/:root\[data-ola-cursor-family="football"\]\s*\{([^}]+)\}/)[1];
 for(const name of ['trophy.png','trophy-active.png','trophy-key.png'])assert.ok(block.includes('url("cursor-charms-v13/'+name+'") 6 4, '),name);
 const build=fs.readFileSync(path.join(__dirname,'build-public-site.mjs'),'utf8');assert.ok(build.includes('protectedPaths.push(...legacyCursorCharmAssets)'));
});


test('Cinema Explorer, Clickable and genuine Seeker share the rotated art click point',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../assets/shared/world-cursor.css'),'utf8');
 const block=css.match(/:root\[data-ola-cursor-family="cinema"\]\s*\{([^}]+)\}/)[1];
 for(const name of ['cinema.png','cinema-active.png','cinema-key.png'])assert.ok(block.includes('url("cursor-charms-v13/'+name+'") 5 3, '),name);
 assert.equal(new Set([...cursor.assets,...cursor.legacyAssets]).size,54,'all current and cached version paths stay protected');
 const build=fs.readFileSync(path.join(__dirname,'build-public-site.mjs'),'utf8');
 assert.ok(build.includes("protectedPaths.push('assets/shared/world-cursor.js',...cursorCharmAssets)"));
 assert.ok(build.includes('protectedPaths.push(...legacyCursorCharmAssets)'));
});


test('Cinema Home real deck links use Clickable on hover and inherit native grabbing while held',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../assets/shared/world-cursor.css'),'utf8');
 const rules=[...css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)];
 const deck=rules.filter(r=>r[1].includes('> a[href]'));assert.equal(deck.length,2);
 const [hover,held]=deck;
 assert.ok(hover[1].trim().startsWith(':root[data-ola-cursor-family="cinema"] :where(.stage-cards[data-deck-ready]:not(:active) > a[href]):not(:where('));
 assert.ok(hover[1].trim().endsWith(')):hover'));assert.equal(hover[2].trim(),'cursor: var(--ola-cursor-clickable) !important;');
 assert.ok(held[1].trim().startsWith(':root[data-ola-cursor-family="cinema"] :where(.stage-cards[data-deck-ready]:active > a[href]):not(:where('));
 assert.equal(held[2].trim(),'cursor: inherit !important;');
 for(const r of deck){
  for(const guard of ['[style*="cursor:"] *','[draggable="true"] *','[contenteditable] *',':disabled *','[aria-disabled="true"] *','[inert] *'])assert.ok(r[1].includes(guard),guard);
  assert.doesNotMatch(r[1],/a\[href\]\s+\*|\bimg\b|\bspan\b/,'no descendant blanket override');
 }
 assert.ok(hover[1].includes('.stage-cards[data-deck-ready]:not(:active) > a[href]'),'hover charm cannot match a held deck regardless of selector specificity');
 assert.ok(held[1].includes('.stage-cards[data-deck-ready]:active > a[href]'),'held deck has its exclusive native inheritance rule');
 assert.ok(!hover[1].includes('.stage-cards[data-deck-ready] > a[href]'),'no ungated deck hover fallback remains');
 const authored=fs.readFileSync(path.join(__dirname,'../la-ola-cinema-club/assets/recaps.css'),'utf8');
 assert.match(authored,/\.stage-cards\[data-deck-ready\]\{cursor:grab\}/);
 assert.match(authored,/\.stage-cards\[data-deck-ready\]:active\{cursor:grabbing\}/);
 const deckJS=fs.readFileSync(path.join(__dirname,'../la-ola-cinema-club/assets/home-deck.js'),'utf8');
 assert.match(deckJS,/a=document.createElement\('a'\);const img=document.createElement\('img'\)/);
 assert.match(deckJS,/a.append\(img\)/);assert.match(deckJS,/phone.replaceChildren\(\.\.\.cards\)/);
 assert.doesNotMatch(deckJS,/style\.cursor|cursor:/,'gesture code does not supply a competing inline cursor');
});
