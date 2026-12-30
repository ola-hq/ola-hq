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

import {catalog} from '../assets/wave26/catalog.js';
import {createHash} from 'node:crypto';
import {sharedPosterFamilies,featuredArtworkRecordings,buildVisualEntries,visualGroups,relatedVisuals,filmRoute,filmHash,createVisualRoom} from '../assets/wave26/visual-room.js';
test('Visual Vault curates by exact shared artwork without deleting films or changing recording URLs',()=>{
 const entries=buildVisualEntries(catalog),groups=visualGroups(entries);
 assert.equal(entries.length,47);assert.equal(groups.length,37);
 assert.equal(new Set(groups.flatMap(g=>g.entries.map(e=>e.id))).size,entries.length);
 assert.deepEqual(groups.filter(g=>g.entries.length>1).map(g=>g.entries.length),[6,2,4,2]);
 for(const [expected,rows] of sharedPosterFamilies){
  for(const row of rows){const film=catalog.films.find(f=>f.id===row.id);assert(film.poster.endsWith('/'+row.poster));const bytes=readFileSync(new URL('../'+film.poster,import.meta.url));assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),expected,row.poster);}
 }
 for(const original of [...catalog.films,...catalog.relatedClips]){
  const retained=entries.find(e=>e.id===original.id);assert(retained);assert.equal(retained.src,original.src);assert.equal(retained.poster,original.poster);
 }
 for(const [album,recording] of featuredArtworkRecordings){const selected=entries.find(e=>e.id==='artwork-'+album);assert.equal(selected.recordingId,recording);assert.equal(selected.poster,catalog.albums.find(a=>a.id===album).art);assert(catalog.tracks.find(t=>t.id===recording).src);assert.equal(selected.kind,'artwork');assert.equal(selected.src,undefined);}
 assert.deepEqual(new Set(entries.map(e=>e.albumId).filter(Boolean)),new Set(catalog.albums.map(a=>a.id)));
 assert.equal(visualGroups(entries,{kind:'artwork'}).length,7);assert.equal(visualGroups(entries,{kind:'source'}).length,3);
 const encore=visualGroups(entries,{query:'Encore Une Fois'});assert.equal(encore.length,1);assert.equal(encore[0].representative.id,'encore-une-fois-f91ddc84');assert.equal(encore[0].entries.length,6);
 assert.equal(visualGroups(entries,{albumId:'christmas-sessions-2026'})[0].representative.id,'artwork-christmas-sessions-2026');
 const related=relatedVisuals(entries,encore[0].representative.id);assert.equal(related.alternates.length,5);assert(related.suggestions.every(e=>!encore[0].entries.includes(e)));assert(related.previous&&related.next);
 const byId=new Map(entries.map(e=>[e.id,e]));for(const e of entries)assert.equal(filmRoute(filmHash(e.id),byId),e.id);assert.equal(filmRoute('#film-missing',byId),null);assert.equal(filmRoute('#album-oui',byId),null);
 const revised=entries.map(e=>e.id==='encore-une-fois-f91ddc84'?{...e,poster:'assets/replacement.jpg'}:e);assert.equal(visualGroups(revised).length,38);
 const projected=entries.map(e=>({...e,poster:'https://media.ola-hq.com/site-media/v1/'+e.poster}));assert.equal(visualGroups(projected).length,37);
});
test('viewing room uses one soundtrack session, pauses on exit and cleans the video source',()=>{
 class Element{
  constructor(){this.children=[];this.dataset={};this.attrs={};this.events={};this.nodes=new Map();this.open=false;this.paused=true;}
  setAttribute(k,v){this.attrs[k]=v;} removeAttribute(k){delete this.attrs[k];delete this[k];} querySelector(k){if(!this.nodes.has(k))this.nodes.set(k,new Element());return this.nodes.get(k);}
  addEventListener(k,f){this.events[k]=f;} append(child){this.children.push(child);} replaceChildren(){this.children=[];} pause(){this.paused=true;} load(){this.loaded=true;} showModal(){this.open=true;} close(){this.open=false;this.events.close?.();}
 }
 const doc=new Element();doc.body=new Element();doc.createElement=()=>new Element();
 const entries=buildVisualEntries(catalog),recording=entries[0],film=entries.find(e=>e.kind==='song');
 let calls=[],state={track:{id:'none'},wantPlaying:false,displayTime:0,duration:0};const session={state:()=>state,pause:()=>{calls.push('pause');state.wantPlaying=false;},seek:r=>calls.push(r)};
 const room=createVisualRoom({entries,session,doc,playTrack:(id,queue)=>{calls.push([id,queue]);state={...state,track:{id},wantPlaying:true,duration:recording.duration,displayTime:0};},onSelect:()=>{},onExit:()=>{},onArtworkRelease:()=>calls.push('restore')});
 assert(room.open(recording.id));assert(room.isOpen());assert.equal(room.currentId(),recording.id);assert.equal(room.video.hidden,true);assert.equal(calls.filter(c=>Array.isArray(c)).length,0);
 room.dialog.querySelector('[data-art-play]').onclick();assert.deepEqual(calls.at(-1),[recording.recordingId,[recording.recordingId]]);room.update(state);
 assert.equal(room.dialog.querySelector('[data-art-play]').textContent,'Pause recording');
 assert(room.open(film.id));assert(calls.includes('restore'));assert.equal(state.wantPlaying,false);assert.equal(room.video.src,film.src);assert.equal(room.video.hidden,false);
 room.video.events.play();assert.equal(calls.at(-1),'pause');room.dismiss();assert.equal(room.isOpen(),false);assert.equal(room.currentId(),null);assert.equal(room.video.src,undefined);assert.equal(room.video.loaded,true);
});
