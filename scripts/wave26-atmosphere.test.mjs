import test from 'node:test';
import assert from 'node:assert/strict';
import {initNightSea} from '../assets/wave26/night-sea.js';
function room(){const scope=new EventTarget(),doc=new EventTarget(),motion=new EventTarget(),contrast=new EventTarget(),connection=new EventTarget(),styles=new Map(),pending=new Map();let next=0;Object.assign(scope,{innerHeight:1000,scrollY:1000,requestAnimationFrame:f=>{pending.set(++next,f);return next},cancelAnimationFrame:id=>pending.delete(id)});Object.assign(doc,{hidden:false,documentElement:{scrollHeight:3000}});motion.matches=contrast.matches=connection.saveData=false;const sea={dataset:{},style:{setProperty:(k,v)=>styles.set(k,v),removeProperty:k=>styles.delete(k)}};const module=initNightSea({sea,scope,doc,motion,contrast,connection});return{scope,doc,motion,contrast,connection,sea,styles,pending,module,draw(){const fs=[...pending.values()];pending.clear();fs.forEach(f=>f())}};}
test('Background scrolling is coalesced and bounded, with no continuous render loop',()=>{const r=room();assert.equal(r.sea.dataset.motion,'flow');for(let i=0;i<20;i++)r.scope.dispatchEvent(new Event('scroll'));assert.equal(r.pending.size,1);r.draw();assert.equal(r.styles.get('--sea-offset'),'-10.00px');assert.equal(r.pending.size,0);r.scope.scrollY=90000;r.scope.dispatchEvent(new Event('scroll'));r.draw();assert.equal(r.styles.get('--sea-offset'),'-20.00px');r.module.dispose();r.scope.dispatchEvent(new Event('scroll'));assert.equal(r.pending.size,0);assert.equal(r.sea.dataset.motion,'still');});
test('Reduced motion, high contrast, hidden pages and data saving stop background movement',()=>{for(const key of ['motion','contrast','doc','connection']){const r=room(),target=r[key],flag=key==='doc'?'hidden':key==='connection'?'saveData':'matches',event=key==='doc'?'visibilitychange':'change';r.draw();target[flag]=true;target.dispatchEvent(new Event(event));assert.equal(r.sea.dataset.motion,'still',key);assert.equal(r.styles.has('--sea-offset'),false,key);r.scope.dispatchEvent(new Event('scroll'));assert.equal(r.pending.size,0,key);target[flag]=false;target.dispatchEvent(new Event(event));assert.equal(r.pending.size,1,key);r.module.dispose();assert.equal(r.pending.size,0);}});

import {readFileSync} from 'node:fs';
import {albumPalette,createAlbumTheme,loadArtworkPixels} from '../assets/wave26/album-theme.js';

const swatch=(r,g,b)=>Uint8ClampedArray.from(Array.from({length:120},()=>[r,g,b,255]).flat());
function themeRoot(){
 const styles=new Map();
 return {dataset:{},style:{setProperty:(k,v)=>styles.set(k,v),removeProperty:k=>styles.delete(k)},styles};
}
test('actual cover colors influence the atmosphere; achromatic and missing art use distinct stable fallbacks',()=>{
 const warm=albumPalette(swatch(182,48,24),'laola'),cool=albumPalette(swatch(32,82,190),'laola');
 assert.notEqual(warm['--album-bg'],cool['--album-bg']);
 assert.notEqual(warm['--album-wash'],cool['--album-wash']);
 assert.deepEqual(albumPalette(swatch(120,120,120),'lore'),albumPalette(null,'lore'));
 assert.notDeepEqual(albumPalette(null,'ground-control'),albumPalette(null,'christmas-sessions-2026'));
 for(const palette of [warm,cool])for(const value of Object.values(palette))assert.match(value,/^hsl\(\d+ \d+% \d+%\)$/);
});
test('open album applies an instant theme, samples art once, and resets completely on leaving',async()=>{
 const root=themeRoot();let calls=0;
 const theme=createAlbumTheme({root,loadPixels:async src=>{calls++;assert.equal(src,'cover.webp');return swatch(185,75,38);},saveData:()=>false});
 const a={id:'ai',art:'cover.webp'};
 const pending=theme.open(a);assert.equal(root.dataset.albumTheme,'ai');assert.deepEqual(Object.fromEntries(root.styles),albumPalette(null,'ai'));
 await pending;assert.deepEqual(Object.fromEntries(root.styles),albumPalette(swatch(185,75,38),'ai'));
 await theme.open(a);assert.equal(calls,1);
 theme.reset();assert.equal(root.dataset.albumTheme,undefined);assert.equal(root.styles.size,0);
});
test('rapid album switches and browser navigation cannot repaint the wrong room',async()=>{
 const root=themeRoot(),pending=new Map();
 const theme=createAlbumTheme({root,loadPixels:src=>new Promise(resolve=>pending.set(src,resolve)),saveData:()=>false});
 const old=theme.open({id:'ai',art:'old.webp'}),current=theme.open({id:'oui',art:'new.webp'});
 pending.get('old.webp')(swatch(190,45,30));await old;
 assert.equal(root.dataset.albumTheme,'oui');assert.deepEqual(Object.fromEntries(root.styles),albumPalette(null,'oui'));
 theme.reset();pending.get('new.webp')(swatch(20,130,150));await current;
 assert.equal(root.dataset.albumTheme,undefined);assert.equal(root.styles.size,0);
});
test('palette errors and data-saving mode preserve the accessible fallback without blocking navigation',async()=>{
 const root=themeRoot(),a={id:'lore',art:'broken.webp'};
 let calls=0;const theme=createAlbumTheme({root,loadPixels:async()=>{calls++;throw Error('CORS');},saveData:()=>false});
 await theme.open(a);assert.deepEqual(Object.fromEntries(root.styles),albumPalette(null,'lore'));
 const saver=createAlbumTheme({root,loadPixels:()=>{calls++;},saveData:()=>true});
 await saver.open(a);assert.equal(calls,1);saver.reset();
});
test('art sampling requests anonymous CORS before src and reads only a small canvas',async()=>{
 const pixels=swatch(210,140,40);let sample;
 class Img{set src(value){assert.equal(this.crossOrigin,'anonymous');assert.equal(value,'https://media.ola-hq.com/site-media/v1/test.webp');this.onload();}}
 const canvas={getContext(){return {drawImage:(img,x,y,w,h)=>{sample=[x,y,w,h];},getImageData:()=>({data:pixels})};}};
 const actual=await loadArtworkPixels('https://media.ola-hq.com/site-media/v1/test.webp',{doc:{createElement:()=>canvas},ImageClass:Img});
 assert.equal(actual,pixels);assert.deepEqual(sample,[0,0,36,36]);assert.equal(canvas.width,36);assert.equal(canvas.height,36);
 class Bad{set src(value){this.onerror();}}
 assert.equal(await loadArtworkPixels('bad.webp',{doc:{},ImageClass:Bad}),null);
});
test('the real player route enters only a valid album and resets on grid, library, home or invalid deep link',()=>{
 const source=readFileSync(new URL('../assets/wave26/player.js',import.meta.url),'utf8'),css=readFileSync(new URL('../assets/wave26/night-sea.css',import.meta.url),'utf8');
 const start=source.indexOf('function navigate('),end=source.indexOf('function restore()',start);assert(start>=0&&end>start);
 const albums=new Map([['a',{id:'a',art:'a.webp'}]]),calls=[],nodes={albumGrid:{style:{}},albumDetail:{classList:{remove(){}}}};
 const location={hash:'',pathname:'/wave-26.html',search:''};
 const history={pushState:(s,t,url)=>{location.hash=url.includes('#')?'#'+url.split('#')[1]:'';},replaceState:(s,t,url)=>history.pushState(s,t,url)};
 const make=Function('albumById','albumTheme','document','$','openAlbum','location','history','window','update','session', 'let albumId=null;'+source.slice(start,end)+';return navigate;');
 const navigate=make(albums,{open:a=>calls.push(a.id),reset:()=>calls.push('reset')},{querySelectorAll:()=>[]},id=>nodes[id],()=>{},location,history,{scrollTo(){},dispatchEvent(){}},()=>{},{state:()=>({})});
 navigate('albums','a');assert.equal(location.hash,'#album-a');assert.equal(calls.at(-1),'a');
 for(const view of ['library','landing','visuals','albums']){navigate(view);assert.equal(calls.at(-1),'reset');}
 navigate('albums','missing',{replace:true});assert.equal(calls.at(-1),'reset');assert.equal(location.hash,'#albums');
 assert(css.includes('body.wave26-sea-page[data-album-theme] .wave26-night-sea'));
 const scoped=css.split('/* An open album is its own room.')[1];assert(scoped);assert(!scoped.includes('\n.wave26-sea-page'));
});
