import test from 'node:test';
import assert from 'node:assert/strict';
import {initNightSea} from '../assets/wave26/night-sea.js';
function room(){const scope=new EventTarget(),doc=new EventTarget(),motion=new EventTarget(),contrast=new EventTarget(),connection=new EventTarget(),styles=new Map(),pending=new Map();let next=0;Object.assign(scope,{innerHeight:1000,scrollY:1000,requestAnimationFrame:f=>{pending.set(++next,f);return next},cancelAnimationFrame:id=>pending.delete(id)});Object.assign(doc,{hidden:false,documentElement:{scrollHeight:3000}});motion.matches=contrast.matches=connection.saveData=false;const sea={dataset:{},style:{setProperty:(k,v)=>styles.set(k,v),removeProperty:k=>styles.delete(k)}};const module=initNightSea({sea,scope,doc,motion,contrast,connection});return{scope,doc,motion,contrast,connection,sea,styles,pending,module,draw(){const fs=[...pending.values()];pending.clear();fs.forEach(f=>f())}};}
test('Background scrolling is coalesced and bounded, with no continuous render loop',()=>{const r=room();assert.equal(r.sea.dataset.motion,'flow');for(let i=0;i<20;i++)r.scope.dispatchEvent(new Event('scroll'));assert.equal(r.pending.size,1);r.draw();assert.equal(r.styles.get('--sea-offset'),'-10.00px');assert.equal(r.pending.size,0);r.scope.scrollY=90000;r.scope.dispatchEvent(new Event('scroll'));r.draw();assert.equal(r.styles.get('--sea-offset'),'-20.00px');r.module.dispose();r.scope.dispatchEvent(new Event('scroll'));assert.equal(r.pending.size,0);assert.equal(r.sea.dataset.motion,'still');});
test('Reduced motion, high contrast, hidden pages and data saving stop background movement',()=>{for(const key of ['motion','contrast','doc','connection']){const r=room(),target=r[key],flag=key==='doc'?'hidden':key==='connection'?'saveData':'matches',event=key==='doc'?'visibilitychange':'change';r.draw();target[flag]=true;target.dispatchEvent(new Event(event));assert.equal(r.sea.dataset.motion,'still',key);assert.equal(r.styles.has('--sea-offset'),false,key);r.scope.dispatchEvent(new Event('scroll'));assert.equal(r.pending.size,0,key);target[flag]=false;target.dispatchEvent(new Event(event));assert.equal(r.pending.size,1,key);r.module.dispose();assert.equal(r.pending.size,0);}});

import {readFileSync} from 'node:fs';
import {albumPalette,createAlbumTheme} from '../assets/wave26/album-theme.js';

const albumIds=['christmas-sessions-2026','laola','oui','ai','lore','ground-control','too-much-lore','lore-runs-deep','la-ola-archive','singles'];
function themeRoot(){
 const styles=new Map();
 return {dataset:{},style:{setProperty:(k,v)=>styles.set(k,v),removeProperty:k=>styles.delete(k)},styles};
}
const luminance=hex=>{
 const c=hex.slice(1,7).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*c[0]+.7152*c[1]+.0722*c[2];
};
const contrast=(a,b)=>{
 const [bright,dark]=[luminance(a),luminance(b)].sort((a,b)=>b-a);
 return (bright+.05)/(dark+.05);
};
test('the ten current album covers have distinct curated palettes, with a neutral future fallback',()=>{
 const backgrounds=albumIds.map(id=>albumPalette(id)['--album-bg']);
 assert.equal(new Set(backgrounds).size,albumIds.length);
 assert.equal(albumPalette('christmas-sessions-2026')['--album-bg'],'#123c34');
 assert.equal(albumPalette('laola')['--album-bg'],'#193e76');
 assert.equal(albumPalette('lore')['--album-bg'],'#dfcce9');
 assert.equal(albumPalette('lore-runs-deep')['--album-bg'],'#243a52');
 assert.equal(albumPalette('singles')['--album-bg'],'#d5eafb');
 assert.deepEqual(albumPalette('unlisted'),albumPalette('__proto__'));
 assert.equal(luminance(albumPalette('oui')['--album-bg'])>.65,true);
 assert.equal(luminance(albumPalette('oui')['--album-bg'])>luminance(albumPalette('ai')['--album-bg']),true);
 assert.notDeepEqual(albumPalette('oui'),albumPalette('ai'));
});
test('all album palettes meet 4.5:1 text and accent contrast on both panel and raised surfaces',()=>{
 for(const id of [...albumIds,'future']){
  const p=albumPalette(id);
  for(const value of Object.values(p))assert.match(value,/^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/);
  for(const fg of ['ink','muted','accent'])for(const bg of ['surface','raised']){
   assert(contrast(p['--album-'+fg],p['--album-'+bg])>=4.5,id+': '+fg+'/'+bg);
  }
  for(const bg of ['bg','deep','glow','wash'])assert(contrast(p['--album-ink'],p['--album-'+bg])>=4.5,id+': ink/'+bg);
  assert(contrast(p['--album-on-accent'],p['--album-accent'])>=4.5,id+': accent button');
  assert(contrast('#fff9eb',p['--album-header'])>=4.5,id+': header');
 }
});
test('opening each album applies its palette immediately, without sampling artwork or loading extra media',()=>{
 const root=themeRoot(),theme=createAlbumTheme({root});
 for(const id of albumIds){
  const a={id,get art(){throw Error('Must not sample or read cover artwork');}};
  theme.open(a);assert.equal(root.dataset.albumTheme,id);assert.deepEqual(Object.fromEntries(root.styles),albumPalette(id));
 }
 theme.reset();assert.equal(root.dataset.albumTheme,undefined);assert.equal(root.styles.size,0);
});
test('rapid album navigation and invalid album selections cannot retain the previous palette',()=>{
 const root=themeRoot(),theme=createAlbumTheme({root});
 theme.open({id:'ai'});theme.open({id:'oui'});assert.equal(root.dataset.albumTheme,'oui');
 assert.deepEqual(Object.fromEntries(root.styles),albumPalette('oui'));
 theme.open(null);assert.equal(root.dataset.albumTheme,undefined);assert.equal(root.styles.size,0);
 theme.open({id:'future'});assert.deepEqual(Object.fromEntries(root.styles),albumPalette('future'));theme.reset();
 assert.equal(root.styles.size,0);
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
