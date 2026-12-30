import {filmKindLabel,filmPlaybackDescription} from './library.js?v=wave26-source-clips-20261203';
import {musicClock as clock} from './utils.js?v=wave26-show-20261126';

// Exact Git blob identities of shared posters; group the cards, not the
// finished cuts. Their recordings, URLs and direct routes remain independent.
export const sharedPosterFamilies=[
 [
  "963f5e06877aa4905737b49334885896f42cbba8",
  [
   {
    "id": "oui-si-yes-cf755866",
    "poster": "assets/wave26/films/oui-si-yes-cf755866.jpg"
   },
   {
    "id": "encore-une-fois-f91ddc84",
    "poster": "assets/wave26/films/encore-une-fois-f91ddc84.jpg"
   },
   {
    "id": "say-it-again-b1423b47",
    "poster": "assets/wave26/films/say-it-again-b1423b47.jpg"
   },
   {
    "id": "ya-se-e67c453d",
    "poster": "assets/wave26/films/ya-se-e67c453d.jpg"
   },
   {
    "id": "perdon-pardon-sorry-c2b61eaa",
    "poster": "assets/wave26/films/perdon-pardon-sorry-c2b61eaa.jpg"
   },
   {
    "id": "same-babe-different-country-44c271b1",
    "poster": "assets/wave26/films/same-babe-different-country-44c271b1.jpg"
   }
  ]
 ],
 [
  "a9a7a40717b3159d295b70c21fe569525fda0ab8",
  [
   {
    "id": "i-accept-3c0f93f6",
    "poster": "assets/wave26/films/i-accept-3c0f93f6.jpg"
   },
   {
    "id": "no-subtitles-f1caaa43",
    "poster": "assets/wave26/films/no-subtitles-f1caaa43.jpg"
   }
  ]
 ],
 [
  "318eaae310b7a1a5ce89bc2d90179ce0ff43051d",
  [
   {
    "id": "they-used-to-be-thoughts-5682fa02",
    "poster": "assets/wave26/films/they-used-to-be-thoughts-5682fa02.jpg"
   },
   {
    "id": "we-made-a-better-calculator-986de936",
    "poster": "assets/wave26/films/we-made-a-better-calculator-986de936.jpg"
   },
   {
    "id": "do-it-by-hand-35d6d262",
    "poster": "assets/wave26/films/do-it-by-hand-35d6d262.jpg"
   },
   {
    "id": "i-got-another-idea-70ea10a3",
    "poster": "assets/wave26/films/i-got-another-idea-70ea10a3.jpg"
   }
  ]
 ],
 [
  "01e06924dbafc4acac51bdd589b5112d07ca9b74",
  [
   {
    "id": "the-shape-of-fire-f9fcfdb5",
    "poster": "assets/wave26/films/the-shape-of-fire-f9fcfdb5.jpg"
   },
   {
    "id": "until-it-sounds-like-us-7d15a5a2",
    "poster": "assets/wave26/films/until-it-sounds-like-us-7d15a5a2.jpg"
   }
  ]
 ]
];
const posterFamilies=new Map(sharedPosterFamilies.flatMap(([sha,items])=>items.map(f=>[f.id,{sha,poster:f.poster}])));
export const featuredArtworkRecordings=[
 [
  "christmas-sessions-2026",
  "everybodys-glowing-christmas-funk-87a9fbf5"
 ],
 [
  "laola",
  "welcome-to-la-ola-de-amor-original-c6c71710"
 ],
 [
  "ground-control",
  "mommy-daddy-ground-control-240ecd78"
 ],
 [
  "too-much-lore",
  "the-spreadsheet-says-yes-f3155dfa"
 ],
 [
  "lore-runs-deep",
  "when-the-house-is-ours-e329dd01"
 ],
 [
  "la-ola-archive",
  "vuelta-y-candela-49399e3d"
 ],
 [
  "singles",
  "bri-throw-a8066010"
 ]
];
const norm=s=>String(s||'').toLocaleLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
export const visualKindLabel=kind=>kind==='artwork'?'Album artwork session':filmKindLabel(kind);
export function buildVisualEntries(catalog){
 const albums=new Map(catalog.albums.map(a=>[a.id,a])),tracks=new Map(catalog.tracks.map(t=>[t.id,t]));
 const filmTracks=new Map(catalog.tracks.filter(t=>t.filmId).map(t=>[t.filmId,t]));
 const originals=[...catalog.films,...(catalog.relatedClips||[])].map(f=>{
  const recording=tracks.get(f.recordingId)||filmTracks.get(f.id);
  const albumId=f.albumId||recording?.albumId;
  return {...f,albumId,albumTitle:albums.get(albumId)?.title||'',recordingTitle:recording?.title||''};
 });
 const featured=featuredArtworkRecordings.flatMap(([albumId,recordingId])=>{
  const album=albums.get(albumId),track=tracks.get(recordingId);
  if(!album?.art||!track?.src||!album.trackEntries.some(t=>t.recordingId===recordingId))return [];
  return [{id:'artwork-'+albumId,kind:'artwork',title:album.title,albumId,albumTitle:album.title,recordingId,recordingTitle:track.title,poster:album.art,duration:track.duration}];
 });
 return [...featured,...originals];
}
export function visualGroups(entries,{kind='all',albumId='all',query=''}={}){
 const grouped=new Map();
 for(const entry of entries){
  if(kind!=='all'&&entry.kind!==kind)continue;
  if(albumId!=='all'&&entry.albumId!==albumId)continue;
  const family=posterFamilies.get(entry.id);
  const key=entry.kind==='song'&&family&&(entry.poster===family.poster||entry.poster.endsWith('/'+family.poster))?'poster-'+family.sha:entry.id;
  if(!grouped.has(key))grouped.set(key,[]);
  grouped.get(key).push(entry);
 }
 const q=norm(query.trim()),matches=e=>!q||[e.title,e.albumTitle,e.recordingTitle,visualKindLabel(e.kind)].some(s=>norm(s).includes(q));
 return [...grouped].flatMap(([key,entries])=>{
  const representative=entries.find(matches);
  return representative?[{key,representative,entries}]:[];
 });
}
export const filmHash=id=>'#film-'+id;
export function filmRoute(hash,byId){
 const id=hash.startsWith('#film-')?hash.slice(6):'';
 return id&&byId.has(id)?id:null;
}
export function relatedVisuals(entries,id){
 const groups=visualGroups(entries),group=groups.find(g=>g.entries.some(e=>e.id===id));
 const selected=group?.entries.find(e=>e.id===id);
 if(!selected)return {alternates:[],suggestions:[],previous:null,next:null};
 const index=groups.indexOf(group),adjacent=(step)=>groups.length>1?groups[(index+step+groups.length)%groups.length].representative:null;
 const alternatives=groups.filter(g=>g!==group).map(g=>g.representative);
 const ranked=[...alternatives.filter(e=>selected.albumId&&e.albumId===selected.albumId),...alternatives.filter(e=>e.kind===selected.kind&&(!selected.albumId||e.albumId!==selected.albumId)),...alternatives.filter(e=>e.kind!==selected.kind&&(!selected.albumId||e.albumId!==selected.albumId))];
 return {alternates:group.entries.filter(e=>e.id!==id),suggestions:ranked.slice(0,4),previous:adjacent(-1),next:adjacent(1)};
}

export function createVisualRoom({entries,session,playTrack,onSelect,onExit,onArtworkRelease=()=>{},doc=document}){
 const byId=new Map(entries.map(e=>[e.id,e]));
 const filmDialog=doc.createElement('dialog');filmDialog.className='film-dialog visual-room';filmDialog.setAttribute('aria-labelledby','film-title');
 filmDialog.innerHTML=`<div class="visual-room-toolbar"><span class="visual-room-brand">WΛVE²⁶ <span>· Visual Vault</span></span><button type="button" data-close-film>Back to visuals</button></div>
 <div class="visual-room-layout"><section class="visual-room-stage" aria-label="Viewing stage">
 <video controls playsinline preload="none"></video>
 <div class="visual-room-artwork" hidden><img alt="" decoding="async"><div class="visual-room-art-controls"><button type="button" data-art-play>Play recording</button><label class="sr-only" for="visual-room-seek">Recording position</label><input id="visual-room-seek" type="range" min="0" max="100" step=".1" value="0" disabled><span data-art-time>0:00</span></div></div>
 <button type="button" data-visual-fullscreen hidden>Fullscreen</button></section>
 <aside class="visual-room-info"><p data-visual-meta></p><h2 id="film-title"></h2><p data-visual-recording></p><p id="film-status" role="status"></p>
 <div class="visual-room-navigation"><button type="button" data-film-prev>Previous visual</button><button type="button" data-film-next>Next visual</button></div>
 <section data-visual-alternates hidden><h3>More recordings with this cover</h3><div data-alternate-list></div></section>
 <section data-visual-suggestions hidden><h3>Explore more</h3><div data-suggested-list></div></section></aside></div>`;
 doc.body.append(filmDialog);
 const el=selector=>filmDialog.querySelector(selector),filmVideo=el('video'),artwork=el('.visual-room-artwork'),art=artwork.querySelector('img'),play=el('[data-art-play]'),seek=el('#visual-room-seek'),status=el('#film-status'),stage=el('.visual-room-stage');
 let current=null,description='',previous=null,next=null,artworkPlayed=false;
 const section=(selector,list,items)=>{
  const container=el(selector),target=el(list);target.replaceChildren();container.hidden=!items.length;
  for(const entry of items){const button=doc.createElement('button');button.type='button';button.className='visual-room-related';button.textContent=entry.title;button.onclick=()=>onSelect(entry.id);target.append(button);}
 };
 function release(){
  const old=current;current=null;filmDialog.dataset.state='idle';
  if(old?.kind==='artwork'&&session.state().track?.id===old.recordingId)session.pause();
  if(artworkPlayed){artworkPlayed=false;onArtworkRelease();}
  filmVideo.pause();filmVideo.removeAttribute('src');filmVideo.removeAttribute('poster');filmVideo.load();
  art.removeAttribute('src');artwork.dataset.playing='false';
 }
 function open(id){
  const entry=byId.get(id);if(!entry)return false;
  release();session.pause();current=entry;filmDialog.dataset.kind=entry.kind;filmDialog.dataset.state='ready';
  el('#film-title').textContent=entry.title;el('[data-visual-meta]').textContent=[visualKindLabel(entry.kind),entry.albumTitle,clock(entry.duration)].filter(Boolean).join(' · ');
  el('[data-visual-recording]').textContent=entry.kind==='artwork'?'Recording: '+entry.recordingTitle:'';
  el('[data-visual-recording]').hidden=entry.kind!=='artwork';
  const isArt=entry.kind==='artwork';filmVideo.hidden=isArt;artwork.hidden=!isArt;
  if(isArt){art.src=entry.poster;art.alt=entry.albumTitle+' cover artwork';description='Original album artwork with gentle motion and the selected published recording. Not a finished music video.';}
  else{filmVideo.src=entry.src;filmVideo.poster=entry.poster;filmVideo.loop=!!entry.silent;filmVideo.muted=!!entry.silent;filmVideo.setAttribute('aria-label',entry.title);description=filmPlaybackDescription(entry);}
  status.textContent=description;
  const related=relatedVisuals(entries,id);previous=related.previous;next=related.next;
  el('[data-film-prev]').disabled=!previous;el('[data-film-next]').disabled=!next;
  section('[data-visual-alternates]','[data-alternate-list]',related.alternates);
  section('[data-visual-suggestions]','[data-suggested-list]',related.suggestions);
  if(!filmDialog.open)filmDialog.showModal();
  if(isArt)update(session.state());return true;
 }
 function dismiss(){release();if(doc.fullscreenElement===stage)void doc.exitFullscreen?.().catch(()=>{});if(filmDialog.open)filmDialog.close();}
 function update(state){
  if(current?.kind!=='artwork')return;
  const same=state.track?.id===current.recordingId,playing=same&&state.wantPlaying;
  play.textContent=playing?'Pause recording':'Play recording';play.setAttribute('aria-pressed',String(playing));artwork.dataset.playing=String(same&&state.playing);
  seek.disabled=!same||!state.seekable;seek.value=same&&state.duration?String(state.displayTime/state.duration*100):'0';
  el('[data-art-time]').textContent=clock(same?state.displayTime:0)+' / '+clock(current.duration);
  status.textContent=same&&state.error?'Playback could not start. Try Play again.':description;
 }
 play.onclick=()=>{if(current?.kind!=='artwork')return;const s=session.state();if(s.track?.id===current.recordingId&&s.wantPlaying)session.pause();else{artworkPlayed=true;playTrack(current.recordingId,[current.recordingId],current.albumTitle);}};
 seek.oninput=()=>{if(current?.kind==='artwork'&&session.state().track?.id===current.recordingId)session.seek(+seek.value/100);};
 el('[data-close-film]').onclick=()=>onExit();filmDialog.addEventListener('cancel',event=>{event.preventDefault();onExit();});
 // Closing outside our explicit navigation still releases media; do not change history twice.
 filmDialog.addEventListener('close',()=>{if(!filmDialog.open&&current)release();});
 el('[data-film-prev]').onclick=()=>{if(previous)onSelect(previous.id);};el('[data-film-next]').onclick=()=>{if(next)onSelect(next.id);};
 const full=el('[data-visual-fullscreen]');full.hidden=!(doc.fullscreenEnabled&&stage.requestFullscreen);
 full.onclick=()=>{if(doc.fullscreenElement===stage)void doc.exitFullscreen().catch(()=>{});else void stage.requestFullscreen().catch(()=>{status.textContent='Fullscreen is unavailable here. The viewing room is still open.';});};
 doc.addEventListener('fullscreenchange',()=>{full.textContent=doc.fullscreenElement===stage?'Exit fullscreen':'Fullscreen';});
 filmVideo.addEventListener('play',()=>{if(current&&current.kind!=='artwork')session.pause();});
 filmVideo.addEventListener('waiting',()=>{if(current&&current.kind!=='artwork'){filmDialog.dataset.state='loading';status.textContent='Loading video…';}});
 filmVideo.addEventListener('playing',()=>{if(current&&current.kind!=='artwork'){filmDialog.dataset.state='playing';status.textContent=description;}});
 filmVideo.addEventListener('pause',()=>{if(current&&current.kind!=='artwork'&&filmDialog.dataset.state!=='error'){filmDialog.dataset.state='paused';status.textContent=description;}});
 filmVideo.addEventListener('error',()=>{if(current&&current.kind!=='artwork'){filmDialog.dataset.state='error';status.textContent='This visual could not load. Choose another visual or reopen it to retry.';}});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden&&current){filmVideo.pause();if(current.kind==='artwork'&&session.state().track?.id===current.recordingId)session.pause();}});
 return {dialog:filmDialog,video:filmVideo,open,dismiss,update,isOpen:()=>filmDialog.open,currentId:()=>current?.id||null,byId};
}
