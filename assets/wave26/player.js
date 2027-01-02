import {chooseAlbum,filterFilms,filmKindLabel,relatedClipsFor,filmPlaybackDescription} from './library.js?v=wave26-source-clips-20261203';
import {initTrackEngagement} from './engagement.js?v=wave26-refinement-20261201';
import {catalog} from './catalog.js?v=8982d83cf1ff';
import {soundtrack as session} from './audio-session.js?v=88ad4077406b';
import {initDJStudio} from './dj-studio.js?v=wave26-show-20261126';
import {createBoomboxVisualizer} from './boombox-visualizer.js?v=wave26-show-20261126';
import {deviceIcon,setDeviceIcon} from './device-icons.js?v=wave26-show-20261126';
import {esc,musicClock as clock} from './utils.js?v=wave26-show-20261126';
import {createAlbumTheme} from './album-theme.js?v=b4eb95265174';
import {buildVisualEntries,visualGroups,visualKindLabel,filmHash,filmRoute,createVisualRoom} from './visual-room.js?v=5d935191edc3';

const isShowAudio=t=>t.collection==='Show Audio';
const songTracks=catalog.tracks.filter(t=>!isShowAudio(t));
const $=id=>document.getElementById(id),allIds=songTracks.map(t=>t.id);
const trackById=new Map(catalog.tracks.map(t=>[t.id,t]));
const engagement=initTrackEngagement({session,tracks:catalog.tracks});
const albums=catalog.albums,albumById=new Map(albums.map(a=>[a.id,a]));
const albumTheme=createAlbumTheme();
const albumQueue=a=>a.trackEntries.map(e=>e.recordingId).filter(id=>trackById.has(id));
const presetAlbums=catalog.presets.map(id=>albumById.get(id));
let activeQueue=[...allIds];
const songCover=t=>t.songArt||t.cover;
const songThumb=t=>`<img class="song-thumb" data-fallback-src="${esc(t.cover)}" src="${esc(t.songThumbnail||songCover(t))}" width="48" height="48" alt="" loading="lazy" decoding="async">`;
const relatedClipMarkup=t=>{const clips=relatedClipsFor(catalog,t.id);return clips.length?`<section class="related-clips" aria-label="${esc(t.title)} visual studies"><h4>Related visual studies</h4><p>Early 10-second clips, with their original clip audio. These are separate from the full song visualizer.</p><div class="related-clips-grid">${clips.map(f=>`<button type="button" class="related-clip" data-film="${esc(f.id)}"><img src="${esc(f.poster)}" width="512" height="910" alt="" loading="lazy"><span>${esc(f.title)}</span></button>`).join('')}</div></section>`:'';};
const noteMarkup=t=>`<details class="song-notes"><summary>${songThumb(t)}<span class="song-note-title">${esc(t.title)}</span></summary><div class="song-note-body">${t.about?`<p>${esc(t.about)}</p>`:''}${relatedClipMarkup(t)}${t.lyrics?`<h4>${t.lyricsExcerpt?'Lyrics excerpt':'Lyrics'}</h4><p class="song-lyrics">${esc(t.lyrics)}</p>`:''}<p class="recording-origin">${t.variant?esc(t.variant)+' · ':''}${t.sourceFormat==='WAV'?'From the saved WAV master.':'Saved recording.'}${t.lyrics?' Lyrics from the original Suno song page.':''}</p>${t.sourceUrl?`<a href="${esc(t.sourceUrl)}" target="_blank" rel="noopener" data-external-listen>Original song on Suno</a>`:''}${t.filmId?`<button type="button" class="watch-film" data-film="${esc(t.filmId)}">Watch visualizer</button>`:''}</div></details>`;
// A failed new image falls back once to its existing album artwork.
document.addEventListener('error',event=>{const image=event.target;if(image?.tagName!=='IMG'||!image.dataset.fallbackSrc)return;const fallback=image.dataset.fallbackSrc;if(image.getAttribute('src')!==fallback){image.dataset.failedArt=image.getAttribute('src');image.src=fallback;}},true);
const normal=s=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const label=t=>t.title+(t.variant?' · '+t.variant:'');
let albumId=null,queueLabel='All songs',started=false,uiReady=false;
session.setQueue(allIds);
const deck=$('wave26-player');
deck.innerHTML=`<div class="deck-heading"><div><p class="deck-eyebrow">WAVE26 · THE LISTENING ROOM</p><p>Choose a song. Stay for a while.</p></div><div class="deck-view-options"><span>${songTracks.length} songs</span><button type="button" id="player-view-toggle" aria-expanded="false" aria-controls="wave26-studio" title="Show tempo, effects, sound pads and loops">Extended view</button></div></div>
 <div class="boombox-viewport"><div class="boombox-stage music-scene"><img class="boombox-art" src="assets/wave26/wave26-boombox-21375a4ef4e4.webp" width="1672" height="941" alt="Wave26 boombox: engraved ocean waves, navy enamel and warm brass, with a live music display">
 <div class="boombox-display" aria-hidden="true"><img id="face-cover" alt=""><div><small>WAVE26 · NOW ON THE DECK</small><strong id="face-title"></strong><span id="face-state">Ready when you are</span><canvas id="equalizer"></canvas><span id="face-time"></span></div></div>
 <div id="left-speaker" class="speaker-visualizer left-speaker" aria-hidden="true"><canvas></canvas></div><div id="right-speaker" class="speaker-visualizer right-speaker" aria-hidden="true"><canvas></canvas></div>
 <div class="boombox-presets" id="face-presets" aria-label="Album presets">${presetAlbums.map((a,i)=>`<button type="button" data-preset="${a.id}" title="${esc(a.title)}" aria-label="Play album ${i+1}: ${esc(a.title)}">${i+1}</button>`).join('')}</div>
 <div class="boombox-keys" aria-label="Illustrated playback controls">${[['prev','Previous track'],['play','Play'],['pause','Pause'],['stop','Stop and rewind'],['next','Next track']].map(([k,n])=>`<button data-face="${k}" aria-label="${n}" title="${n}"><span class="sr-only">${n}</span></button>`).join('')}</div></div></div>
 <div class="album-presets" aria-label="Choose an album">${presetAlbums.map((a,i)=>`<button type="button" data-preset="${a.id}" aria-pressed="false"><b>${i+1}</b><span>${esc(a.title)}</span></button>`).join('')}<button type="button" data-random-album aria-label="8: Surprise me. Choose an album at random"><b>8</b><span>Surprise me</span></button></div>
 <div class="music-console" id="wave26-studio"><div class="track-heading"><div class="track-art-reserved"><img id="track-cover" width="72" height="72" alt=""></div><div class="track-readout"><span id="track-counter"></span><h2 id="track-title"></h2><p id="audio-state" role="status"></p><div id="deck-track-engagement"></div></div></div>
 <label class="sr-only" for="seek">Track progress</label><input id="seek" type="range" min="0" max="100" value="0" step=".1"><div class="tape-time"><span id="elapsed">0:00</span><span id="duration">—</span></div>
 <div class="playlist-selector"><label class="sr-only" for="track-select">Choose a recording</label><select id="track-select">${catalog.tracks.map(t=>`<option value="${esc(t.id)}">${esc(label(t))}</option>`).join('')}</select></div><div id="tape-slots" class="tape-slots"></div>
 <button id="music-tray-toggle" type="button" aria-expanded="false" aria-controls="music-tray">More listening controls</button><div id="music-tray" class="deck-bottom" hidden><button id="all-recordings" type="button" class="small-key">All recordings</button><button id="visuals-toggle" type="button" class="small-key" aria-pressed="true">Visuals on</button></div>
 <div class="transport" aria-label="Playback controls">${[['prev','Previous track','previous'],['toggle','Play','play'],['stop','Stop and rewind','stop'],['next','Next track','next'],['mute','Mute','volume']].map(([k,n,icon])=>`<button type="button" data-audio="${k}" aria-label="${n}" ${k==='mute'?'aria-pressed="false"':''}>${deviceIcon(icon)}</button>`).join('')}</div>
 <div class="volume-control"><label class="sr-only" for="volume">Volume</label><input id="volume" type="range" min="0" max="1" step=".01" value=".65"><output id="volume-value" for="volume">65%</output></div></div>
 <p id="audio-error" class="deck-error" role="alert"></p><p class="deck-note">Original recordings, ready to play here. Speed, loops and effects change your listening session only.</p>`;

const studio=initDJStudio({root:deck,session});
const extendedControls=[...deck.querySelectorAll('.dj-header,.dj-scope,.dj-speed,.dj-tools,.dj-sounds,.dj-lab,.dj-loop,.deck-note')];
function setExtended(open){
 deck.dataset.playerMode=open?'extended':'compact';
 for(const node of extendedControls){node.hidden=!open;node.inert=!open;}
 $('player-view-toggle').setAttribute('aria-expanded',String(open));
 $('player-view-toggle').textContent=open?'Compact view':'Extended view';
 window.dispatchEvent(new Event('wave26:layout'));
 window.dispatchEvent(new Event('resize'));
}
$('player-view-toggle').onclick=()=>setExtended(deck.dataset.playerMode!=='extended');
setExtended(false);
// The original studio provides an eight-preset grid. Wave26 has an open catalogue instead.
deck.querySelector('.dj-library .dj-section-label span:last-child').textContent=`${songTracks.length} SONGS`;
const visualizer=createBoomboxVisualizer({session,scene:deck.querySelector('.music-scene'),canvases:[$('left-speaker').querySelector('canvas'),$('right-speaker').querySelector('canvas'),$('equalizer')]});
const narrow=matchMedia('(max-width:620px)');
function artTargets(){for(const n of deck.querySelectorAll('.boombox-presets,.boombox-keys')){n.inert=narrow.matches;n.setAttribute('aria-hidden',String(narrow.matches));}}
narrow.addEventListener('change',artTargets);artTargets();

function playTrack(id,ids=allIds,context='All songs'){
 if(!trackById.has(id))return;
 started=true;queueLabel=context;setQueueMenu(ids);
 document.querySelectorAll('.film-dialog video').forEach(video=>video.pause());
 return session.playTrack(id,ids);
}
function act(action){
 if(action==='play'){started=true;return session.play();}
 if(action==='toggle'){started=true;return session.toggle();}
 if(action==='pause')return session.pause();
 if(action==='stop')return session.stop();
 if(action==='mute')return session.toggleMute();
 return session.step(action==='next'?1:-1);
}
deck.querySelectorAll('[data-audio]').forEach(b=>b.onclick=()=>act(b.dataset.audio));
deck.querySelectorAll('[data-face]').forEach(b=>b.onclick=()=>act(b.dataset.face));
$('track-select').onchange=e=>playTrack(e.target.value);
$('all-recordings').textContent='All songs';
$('all-recordings').onclick=()=>{session.setQueue(allIds);queueLabel='All songs';setQueueMenu(allIds);update(session.state());};
$('visuals-toggle').onclick=()=>session.setVisuals(!session.state().visuals);
$('music-tray-toggle').onclick=()=>{const open=$('music-tray').hidden;$('music-tray').hidden=!open;$('music-tray-toggle').setAttribute('aria-expanded',String(open));};
$('volume').oninput=e=>session.setVolume(+e.target.value);
let scrubbing=false,pointer=null;
const seek=$('seek');
const seekAt=e=>{const r=seek.getBoundingClientRect();if(r.width)session.seek(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)));};
const endScrub=()=>{scrubbing=false;pointer=null;};
seek.onpointerdown=e=>{if(e.button!==0||seek.disabled)return;e.preventDefault();scrubbing=true;pointer=e.pointerId;seek.focus({preventScroll:true});seek.setPointerCapture?.(pointer);seekAt(e);};
seek.onpointermove=e=>{if(scrubbing&&pointer===e.pointerId){e.preventDefault();seekAt(e);}};
seek.onpointerup=e=>{if(pointer===e.pointerId){seekAt(e);seek.releasePointerCapture?.(pointer);endScrub();}};
seek.onpointercancel=seek.onblur=endScrub;seek.oninput=e=>session.seek(+e.target.value/100);seek.onchange=endScrub;
window.addEventListener('pointerup',endScrub);window.addEventListener('pointercancel',endScrub);

function navigate(view,album=null,{replace=false,preserveHash=false}={}){
 // Only an open, valid album owns the page atmosphere; any other route restores the world.
 const selectedAlbum=view==='albums'?albumById.get(album):null;
 album=selectedAlbum?.id??null;
 if(!selectedAlbum)albumTheme.reset();else void albumTheme.open(selectedAlbum);
 document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===view));
 if(view==='albums'){
  if(album)openAlbum(album);else{$('albumGrid').style.display='grid';$('albumDetail').classList.remove('active');$('albumDetail').innerHTML='';albumId=null;}
 }
 const hash=album?'#album-'+album:view==='landing'?'':'#'+view;
 if(!preserveHash&&location.hash!==hash)history[replace?'replaceState':'pushState'](null,'',location.pathname+location.search+hash);
 window.scrollTo({top:0,behavior:'instant'});
 update(session.state());window.dispatchEvent(new Event('wave26:layout'));
}
function restore(){
 const route=filmRoute(location.hash,visualRoom.byId);
 if(route){
  if(!visualRoom.isOpen()){
   const origin=history.state?.wave26FilmOrigin;roomOrigin=origin||null;
   restoreBase(origin?.hash||'#visuals',true);
   if(origin)window.scrollTo({top:origin.y||0,behavior:'instant'});
  }
  watchFilm(route,{fromRoute:true});return;
 }
 const origin=roomOrigin;roomOrigin=null;
 if(visualRoom.isOpen())closeFilm();
 if(origin&&location.hash===origin.hash){window.scrollTo({top:origin.y||0,behavior:'instant'});window.dispatchEvent(new Event('wave26:layout'));return;}
 restoreBase(location.hash);
}
function restoreBase(value,preserveHash=false){
 const hash=value.slice(1),options={replace:true,preserveHash};
 if(hash.startsWith('album-'))navigate('albums',hash.slice(6),options);
 else navigate(hash.startsWith('film-')?'visuals':['albums','library','visuals'].includes(hash)?hash:'landing',null,options);
}
window.addEventListener('popstate',restore);
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>navigate(b.dataset.open));
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>navigate(b.dataset.back));
$('albumGrid').innerHTML=catalog.albums.map(a=>`<button type="button" class="album-card" data-album="${a.id}"><img src="${a.art}" alt="${esc(a.title)} artwork" loading="lazy"><div class="album-copy"><h2>${esc(a.title)}</h2><p>${a.trackEntries.length} recordings</p><span class="open-line">Open album</span></div></button>`).join('');

function openAlbum(id){
 const a=catalog.albums.find(a=>a.id===id);if(!a){navigate('albums');return;}
 albumId=id;const playable=a.trackEntries.filter(t=>t.recordingId);
 $('albumGrid').style.display='none';$('albumDetail').classList.add('active');
 $('albumDetail').innerHTML=`<div class="album-detail-grid"><img src="${a.art}" alt="${esc(a.title)} artwork"><div><button type="button" class="back" data-all-albums>Albums</button><p class="album-kicker">OLA · ${a.trackEntries.length} ${a.availableSelection?'recordings':'tracks'}</p><h2>${esc(a.title)}</h2><p class="album-desc">${esc(a.desc)}</p>
 <div class="album-mini" data-mini-album="${id}"><div><span>THE ALBUM DECK</span><strong>${esc(a.title)}</strong><p class="mini-state">${playable.length?'Choose a recording below.':'The recordings are still being added. Listen through the original playlists below.'}</p><div class="mini-engagement"></div></div><div class="mini-controls"><button type="button" data-album-prev aria-label="Previous available album track" ${playable.length?'':'disabled'}>${deviceIcon('previous')}</button><button type="button" data-album-toggle ${playable.length?'':'disabled'} aria-label="Play ${esc(a.title)}">${deviceIcon('play')}</button><button type="button" data-album-next aria-label="Next available album track" ${playable.length?'':'disabled'}>${deviceIcon('next')}</button></div><label class="sr-only" for="album-seek">Album track progress</label><input id="album-seek" type="range" min="0" max="100" step=".1" value="0" ${playable.length?'':'disabled'}><div class="mini-time"><span data-mini-elapsed>0:00</span><span data-mini-duration>—</span></div></div>
 <div class="listen-links">${a.playlist?`<a class="listen-link" href="https://www.youtube.com/playlist?list=${encodeURIComponent(a.playlist)}" target="_blank" rel="noopener" data-external-listen>YouTube playlist</a>`:''}${a.suno?`<a class="listen-link" href="${a.suno}" target="_blank" rel="noopener" data-external-listen>${a.suno.startsWith('https://suno.com/album/')?'Suno album':'Suno playlist'}</a>`:''}</div>
 <ol class="tracklist playable-tracklist">${playable.map((t,i)=>`<li><span class="num">${String(t.originalTrackNumber||i+1).padStart(2,'0')}</span>${noteMarkup(trackById.get(t.recordingId))}<button type="button" data-play="${t.recordingId}" data-queue-album="${id}" aria-label="Play ${esc(t.title)}">Play</button>${engagement.markup(t.recordingId)}</li>`).join('')}</ol></div></div>`;
 $('albumDetail').querySelector('[data-all-albums]').onclick=()=>navigate('albums');
 const ids=playable.map(t=>t.recordingId),belongs=()=>ids.includes(session.state().track.id);
 const albumPlay=()=>{if(!ids.length)return;if(belongs()){session.setQueue(ids);queueLabel=a.title;setQueueMenu(ids);started=true;session.toggle();}else playTrack(ids[0],ids,a.title);};
 $('albumDetail').querySelector('[data-album-toggle]').onclick=albumPlay;
 for(const [attr,delta] of [['data-album-prev',-1],['data-album-next',1]])$('albumDetail').querySelector('['+attr+']').onclick=()=>{if(!ids.length)return;session.setQueue(ids);queueLabel=a.title;setQueueMenu(ids);if(!belongs())playTrack(ids[0],ids,a.title);else session.step(delta);};
 $('album-seek').oninput=e=>{if(belongs())session.seek(+e.target.value/100);};
 engagement.mount();updateMini(session.state());
}

const ground=albumQueue(albumById.get('ground-control')).map(id=>trackById.get(id));
$('projectShelf').innerHTML=albums.map(a=>`<button type="button" class="collection-card" data-album="${a.id}"><img src="${a.art}" alt="" loading="lazy"><span><strong>${esc(a.title)}</strong><small>${esc(a.kind||'Album')}</small><span>Open album</span></span></button>`).join('');
const songbook=$('songbook'),search=$('songSearch'),collection=$('songCollection');
const sortSongs=(a,b)=>a.title.localeCompare(b.title,undefined,{sensitivity:'base',numeric:true})||Number(!!a.variant)-Number(!!b.variant)||(a.variant||'').localeCompare(b.variant||'');
const collectionOptions=[['all','All songs'],['latest','Latest additions'],['recovered','Found in saved WAVs'],...albums.map(a=>['album-'+a.id,a.title])];
collection.innerHTML=collectionOptions.map(([id,title])=>`<option value="${id}">${esc(title)}</option>`).join('');
function collectionIds(group){if(group==='all')return allIds;if(group==='latest')return songTracks.filter(t=>t.selectionBatch==='published-20261130').map(t=>t.id);if(group==='recovered')return songTracks.filter(t=>t.selectionBatch==='desktop-recovery-20261130').map(t=>t.id);return albumQueue(albumById.get(group.slice(6)));}
function collectionSort(group){const order=collectionIds(group);return group.startsWith('album-')?(a,b)=>order.indexOf(a.id)-order.indexOf(b.id):sortSongs;}
function setQueueMenu(ids){activeQueue=[...new Set(ids)];$('track-select').innerHTML=activeQueue.map(id=>`<option value="${esc(id)}">${esc(label(trackById.get(id)))}</option>`).join('');}
setQueueMenu(allIds);
$('track-select').onchange=e=>playTrack(e.target.value,activeQueue,queueLabel);
let songQueue=allIds;
function renderSongs(){
 const q=normal(search.value),group=collection.value;
 const allowed=new Set(collectionIds(group));
 const recordings=songTracks.filter(t=>allowed.has(t.id)&&(!q||normal(label(t)).includes(q)||normal((t.aliases||[]).join(' ')).includes(q))).sort(collectionSort(group));
 songQueue=recordings.map(t=>t.id);
 const portalCuts=recordings.filter(t=>normal(t.title)==='pictureportal');
 const portalLead=portalCuts.find(t=>t.variant==='WAV source cut')||portalCuts[0];
 const listed=recordings.filter(t=>normal(t.title)!=='pictureportal'||t.id===portalLead?.id);
 const items=listed;
 songbook.innerHTML=items.map(t=>t.id?`<article class="song song-ready"><div class="song-copy">${noteMarkup(t)}${normal(t.title)==='pictureportal'&&portalCuts.length>1?`<details class="song-cuts"><summary>${portalCuts.length} source cuts</summary>${portalCuts.map(c=>`<div class="cut-option"><span>${esc(c.variant)} · ${clock(c.duration)}</span><button type="button" data-play="${c.id}" data-songbook aria-label="Play ${esc(label(c))}">${deviceIcon('play')}</button></div>`).join('')}</details>`:t.variant?`<span class="song-detail">${esc(t.variant)}</span>`:t.collection!=='Music Library'?`<span class="song-detail">${esc(t.collection)}</span>`:''}</div><div class="song-action"><span class="song-time">${clock(t.duration)}</span><button type="button" data-play="${t.id}" data-songbook aria-label="Play ${esc(label(t))}" title="Play ${esc(label(t))}">${deviceIcon('play')}</button></div>${engagement.markup(t.id)}</article>`:`<article class="song"><div class="song-copy"><h3>${esc(t.title)}</h3></div><span class="audio-needed">Audio to add</span></article>`).join('');
 $('songEmpty').style.display=items.length?'none':'block';
 $('songResults').textContent=`${recordings.length} ready to play`;
 engagement.mount();if(uiReady)update(session.state());
}
search.addEventListener('input',renderSongs);collection.addEventListener('change',renderSongs);renderSongs();
const showCuts=t=>catalog.tracks.filter(c=>isShowAudio(c)&&normal(c.title)===normal(t.title)).sort((a,b)=>Number(b.id===t.recordingId)-Number(a.id===t.recordingId));
const showQueue=catalog.showAudio.flatMap(t=>showCuts(t).map(c=>c.id));
$('showGrid').innerHTML=catalog.showAudio.map(t=>{const primary=trackById.get(t.recordingId),alternates=showCuts(t).filter(c=>c.id!==t.recordingId);return `<article class="show-card"><div class="show-copy">${primary?songThumb(primary):''}<h3>${esc(t.title)}</h3>${primary?.variant?`<p class="show-cut">${esc(primary.variant)}</p>`:''}${alternates.length?`<details class="show-cuts"><summary>${alternates.length} alternate cut</summary>${alternates.map(c=>`<div class="cut-option"><span>${esc(c.variant)} · ${clock(c.duration)}</span><button type="button" data-play="${c.id}" data-show-audio aria-label="Play ${esc(label(c))}">${deviceIcon('play')}</button></div>${engagement.markup(c.id)}`).join('')}</details>`:''}</div><div class="show-action">${primary?`<span class="show-time">${clock(primary.duration)}</span><button type="button" data-play="${primary.id}" data-show-audio aria-label="Play ${esc(label(primary))}">${deviceIcon('play')}</button>`:'<span class="audio-needed">Recording to add</span>'}</div>${primary?engagement.markup(primary.id):''}</article>`;}).join('');
const allVisuals=buildVisualEntries(catalog);
const filmsById=new Map(allVisuals.map(f=>[f.id,f]));
for(const row of catalog.showAudio){const film=filmsById.get(row.filmId);if(!film)continue;const card=[...$('showGrid').children].find(card=>card.querySelector('h3')?.textContent===row.title);card?.insertAdjacentHTML('beforeend',`<div class="show-visual"><button type="button" class="watch-film" data-film="${esc(film.id)}"><img src="${esc(film.poster)}" alt="" loading="lazy"><span>Watch the finished intro</span></button></div>`);}
const vaultSearch=$('visualSearch'),vaultKind=$('visualKind'),vaultAlbum=$('visualAlbum');
for(const a of albums){const option=document.createElement('option');option.value=a.id;option.textContent=a.title;vaultAlbum.append(option);}
function renderVisualVault(){
 const groups=visualGroups(allVisuals,{kind:vaultKind.value||'all',albumId:vaultAlbum.value||'all',query:vaultSearch.value});
 const count=groups.reduce((n,g)=>n+g.entries.length,0);
 $('visualResults').textContent=groups.length+' '+(groups.length===1?'visual':'visuals')+(count>groups.length?' · '+count+' recordings and studies':'');
 $('visualGrid').innerHTML=groups.map(({representative:f,entries})=>`<article class="film-card${f.kind==='artwork'?' visual-art-card':''}"><button type="button" class="visual-cover" data-film="${esc(f.id)}" aria-label="Open ${esc(f.title)} in the viewing room"><img src="${esc(f.poster)}" alt="" loading="lazy" width="640" height="360"><span aria-hidden="true">${deviceIcon('play')}</span></button><div class="visual-copy"><small>${esc(visualKindLabel(f.kind))} · ${clock(f.duration)}${f.silent?' · Silent loop':''}</small><h2>${esc(f.title)}</h2>${f.kind==='artwork'?'<p>'+esc(f.recordingTitle)+'</p>':f.albumTitle?'<p>'+esc(f.albumTitle)+'</p>':''}${entries.length>1?'<p class="visual-shared-cover">'+entries.length+' recordings sharing this cover</p>':''}<button type="button" class="watch-film" data-film="${esc(f.id)}">Open viewing room</button></div></article>`).join('');
 $('visualEmpty').hidden=!!groups.length;
}
vaultSearch.addEventListener('input',renderVisualVault);vaultKind.addEventListener('change',renderVisualVault);vaultAlbum.addEventListener('change',renderVisualVault);renderVisualVault();
const moments=catalog.films.filter(f=>f.kind==='moment').sort((a,b)=>a.order-b.order);
$('showGrid').insertAdjacentHTML('afterend',`<h3 class="show-moments-heading">Moments from the night</h3><div class="show-film-grid">${moments.map(f=>`<article class="film-card"><img src="${f.poster}" alt="${esc(f.title)} visual" loading="lazy"><h3>${esc(f.title)}</h3><button type="button" class="watch-film" data-film="${f.id}">${f.silent?'Watch silent loop':'Watch film'}</button></article>`).join('')}</div>`);
let roomOrigin=null,artworkQueue=null;
const visualRoom=createVisualRoom({entries:allVisuals,session,
 playTrack:(id,ids,title)=>{if(!artworkQueue)artworkQueue={ids:[...activeQueue],label:queueLabel};playTrack(id,ids,title);},
 onArtworkRelease:()=>{if(!artworkQueue)return;const previous=artworkQueue;artworkQueue=null;const selected=session.state().track?.id;const ids=[...new Set([...previous.ids,...(trackById.has(selected)?[selected]:[])])];queueLabel=previous.label;session.setQueue(ids);setQueueMenu(ids);update(session.state());},
 onSelect:id=>watchFilm(id),onExit:exitFilm});
const filmVideo=visualRoom.video;
function closeFilm(){visualRoom.dismiss();}
function exitFilm(){
 const origin=roomOrigin;closeFilm();
 if(origin&&history.state?.wave26FilmOrigin){history.back();return;}
 roomOrigin=null;navigate('visuals',null,{replace:true});
}
function watchFilm(id,{fromRoute=false}={}){
 if(!filmsById.has(id))return false;
 if(!visualRoom.isOpen()||visualRoom.currentId()!==id){
  if(!visualRoom.open(id))return false;
 }
 if(!fromRoute){
  const hash=filmHash(id);
  if(location.hash!==hash){
   if(location.hash.startsWith('#film-'))history.replaceState(history.state,'',location.pathname+location.search+hash);
   else{roomOrigin={hash:location.hash,y:window.scrollY||0};history.pushState({wave26FilmOrigin:roomOrigin},'',location.pathname+location.search+hash);}
  }
 }
 return true;
}

const versions=songTracks.filter(t=>t.variant&&normal(t.title)!=='pictureportal');
$('versionGrid').innerHTML=versions.map(t=>`<div class="version-family">${songThumb(t)}<b>${esc(t.title)}</b><span>${esc(t.variant)}</span><button type="button" data-play="${t.id}" aria-label="Play ${esc(label(t))}">Play cut</button></div>`).join('')+`<p class="version-note">Different cuts are kept separate; no version is silently promoted to a final master.</p>`;

document.addEventListener('click',e=>{
 const film=e.target.closest('button[data-film]');if(film)watchFilm(film.dataset.film);
 const target=e.target.closest('button[data-play]');
 if(target){
  let ids=allIds,context='All songs';
  if(target.dataset.queueAlbum){const a=catalog.albums.find(a=>a.id===target.dataset.queueAlbum);ids=a.trackEntries.flatMap(t=>t.recordingId?[t.recordingId]:[]);context=a.title;}
  if(target.hasAttribute('data-show-audio')){ids=showQueue;context='Show Audio';}
  if(target.dataset.project==='ground-control'){ids=ground.map(t=>t.id);context='Purple Wings';}
  if(target.hasAttribute('data-songbook')){ids=songQueue;context=collection.options[collection.selectedIndex].textContent;}
  if(target.dataset.play===session.state().track.id&&session.state().wantPlaying)session.pause();
  else playTrack(target.dataset.play,ids,context);
 }
 const preset=e.target.closest('[data-preset]'),surprise=e.target.closest('[data-random-album]');if(preset||surprise){const a=surprise?chooseAlbum(presetAlbums,queueLabel):albumById.get(preset.dataset.preset);if(a){const ids=albumQueue(a);collection.value='album-'+a.id;renderSongs();$('music-tray').hidden=false;$('music-tray-toggle').setAttribute('aria-expanded','true');playTrack(ids[0],ids,a.title);}}
 const album=e.target.closest('[data-album]');if(album)navigate('albums',album.dataset.album);
 if(e.target.closest('[data-external-listen]'))session.pause();
});

const floating=$('wave26-now-playing');
floating.innerHTML=`<div><span>WAVE26 · NOW PLAYING</span><strong id="floating-title"></strong></div><button type="button" data-floating-toggle aria-label="Pause music">${deviceIcon('pause')}</button><button type="button" data-open-listening>Open player</button>`;
floating.querySelector('[data-floating-toggle]').onclick=()=>act('toggle');
floating.querySelector('[data-open-listening]').onclick=()=>{navigate('library');deck.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});};
function updateMini(s){
 if(!albumId)return;const a=catalog.albums.find(a=>a.id===albumId),ids=a.trackEntries.flatMap(t=>t.recordingId?[t.recordingId]:[]),inside=ids.includes(s.track.id),mini=$('albumDetail').querySelector('.album-mini');if(!mini)return;
 const feedback=mini.querySelector('.mini-engagement');const feedbackId=inside?s.track.id:'';if(feedback.dataset.track!==feedbackId){feedback.dataset.track=feedbackId;feedback.innerHTML=inside?engagement.markup(s.track.id):'';engagement.mount();}
 if(inside){mini.querySelector('.mini-state').textContent=(s.error?'Playback needs another tap':s.playing?'Playing':'Paused')+' · '+label(s.track);setDeviceIcon(mini.querySelector('[data-album-toggle]'),s.wantPlaying?'pause':'play');mini.querySelector('[data-album-toggle]').setAttribute('aria-label',(s.wantPlaying?'Pause ':'Play ')+a.title);$('album-seek').disabled=!s.seekable;$('album-seek').value=s.duration?s.displayTime/s.duration*100:0;mini.querySelector('[data-mini-elapsed]').textContent=clock(s.displayTime);mini.querySelector('[data-mini-duration]').textContent=clock(s.duration);}else if(ids.length){mini.querySelector('.mini-state').textContent=ids.length+' recording'+(ids.length===1?'':'s')+' ready here.'+(a.trackEntries.some(t=>!t.recordingId)?' Other tracks remain on the original playlists.':'');setDeviceIcon(mini.querySelector('[data-album-toggle]'),'play');$('album-seek').disabled=true;}
}
function update(s){
 const t=s.track;if(!t)return;if(s.wantPlaying)filmVideo.pause();
 visualRoom.update(s);
 const message=s.error?'Tap Play to retry':s.interrupted?'Interrupted · tap Play':s.pendingSeek?'Seeking…':s.waiting?'Loading…':s.playing?'Playing':'Ready when you are';
 const activeEngagement=$('deck-track-engagement');if(activeEngagement.dataset.track!==t.id){activeEngagement.dataset.track=t.id;activeEngagement.innerHTML=engagement.markup(t.id);engagement.mount();}
 $('track-title').textContent=label(t);$('track-counter').textContent=queueLabel==='All songs'?queueLabel+' · '+t.collection:queueLabel;$('audio-state').textContent=message;
 const cover=songCover(t),coverTitle=t.songArt?t.title:t.collection;
 for(const id of ['track-cover','face-cover']){const image=$(id);const target=image.dataset.failedArt===cover?t.cover:cover;image.dataset.fallbackSrc=t.cover;if(image.getAttribute('src')!==target)image.src=target;image.alt=coverTitle+' artwork';}
 $('face-title').textContent=label(t);$('face-state').textContent=message;$('face-time').textContent=clock(s.displayTime)+' / '+clock(s.duration);
 if(!scrubbing)seek.value=s.duration?s.displayTime/s.duration*100:0;seek.disabled=!s.seekable;seek.setAttribute('aria-valuetext',clock(s.displayTime)+' of '+clock(s.duration));
 $('elapsed').textContent=clock(s.displayTime);$('duration').textContent=clock(s.duration);$('volume').value=s.volume;$('volume-value').textContent=Math.round(s.volume*100)+'%';
 const toggle=deck.querySelector('[data-audio=toggle]');setDeviceIcon(toggle,s.wantPlaying&&!s.interrupted?'pause':'play');toggle.setAttribute('aria-label',s.wantPlaying?'Pause':'Play');
 const mute=deck.querySelector('[data-audio=mute]');setDeviceIcon(mute,s.muted?'mute':'volume');mute.setAttribute('aria-label',s.muted?'Unmute':'Mute');mute.setAttribute('aria-pressed',String(s.muted));
 if(!activeQueue.includes(t.id))setQueueMenu(isShowAudio(t)?showQueue:allIds);
 $('track-select').value=t.id;document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(albumById.get(b.dataset.preset)?.title===queueLabel)));$('audio-error').textContent=s.error||s.warning;$('visuals-toggle').setAttribute('aria-pressed',String(s.visuals));$('visuals-toggle').textContent=s.visuals?'Visuals on':'Visuals off';
 floating.hidden=!started||$('library').classList.contains('active');$('floating-title').textContent=label(t);const f=floating.querySelector('[data-floating-toggle]');setDeviceIcon(f,s.wantPlaying?'pause':'play');f.setAttribute('aria-label',s.wantPlaying?'Pause music':'Play music');
 document.querySelectorAll('[data-play]').forEach(b=>{const current=b.dataset.play===t.id&&s.wantPlaying;b.classList.toggle('is-playing',current);b.setAttribute('aria-pressed',String(current));if(b.hasAttribute('data-songbook')||b.hasAttribute('data-show-audio')){const track=trackById.get(b.dataset.play),action=current?'Pause':'Play';setDeviceIcon(b,current?'pause':'play');b.setAttribute('aria-label',action+' '+label(track));b.title=action+' '+label(track);}});
 updateMini(s);
}
engagement.mount();
uiReady=true;
const unsubscribe=session.subscribe(update);
const story=$('waveStory');$('openWaveStory').onclick=()=>story.showModal();$('closeWaveStory').onclick=()=>story.close();story.addEventListener('click',e=>{if(e.target===story)story.close();});
restore();
window.addEventListener('pagehide',()=>{endScrub();session.pause();closeFilm();});
// The app hosts this same page; there is one audio element, never one per album.
export {session,navigate,playTrack};
