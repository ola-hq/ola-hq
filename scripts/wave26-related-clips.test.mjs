import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog} from '../assets/wave26/catalog.js';
import {relatedClipsFor,filmKindLabel,filmPlaybackDescription,filterFilms} from '../assets/wave26/library.js';
test('updated player and audio session resolve the same current catalog without a stale parent import',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const player=read('assets/wave26/player.js'),session=read('assets/wave26/audio-session.js');
 const imported=(s,file)=>new URL(s.match(new RegExp("from './"+file.replaceAll('.','\\.')+"(\\?[^']*)'"))[0].slice(6,-1),'https://example.test/assets/wave26/');
 const current=imported(player,'catalog.js');assert.equal(current.href,imported(session,'catalog.js').href);assert.equal(imported(player,'audio-session.js').search,current.search);
});
test('I Accept retains its full film and gains three separately identified source studies',()=>{
 const recording=catalog.tracks.find(t=>t.id==='i-accept-443d97e9');
 assert.equal(recording.filmId,'i-accept-3c0f93f6');assert.equal(catalog.tracks.length,118);assert.equal(catalog.films.length,37);
 const clips=relatedClipsFor(catalog,recording.id);assert.equal(clips.length,3);assert.equal(new Set(clips.map(c=>c.id)).size,3);
 for(const clip of clips){assert.equal(clip.kind,'source');assert.equal(clip.duration,10);assert.equal(clip.silent,false);assert.equal(clip.width,512);assert.equal(clip.height,910);assert(!catalog.films.some(f=>f.id===clip.id));const bytes=readFileSync(new URL('../'+clip.src,import.meta.url));assert.equal(bytes.subarray(4,8).toString(),'ftyp');assert(readFileSync(new URL('../'+clip.poster,import.meta.url)).length>1000)}
 assert.deepEqual(relatedClipsFor(catalog,'another-recording'),[]);
});
test('source studies are searchable and never described as finished song films',()=>{
 const all=[...catalog.films,...catalog.relatedClips];assert.equal(filterFilms(all,'source').length,3);assert.equal(filterFilms(all,'source','contract').length,1);assert.equal(filmKindLabel('source'),'Visual study');
 for(const clip of catalog.relatedClips){const text=filmPlaybackDescription(clip);assert.match(text,/Original clip audio/);assert.match(text,/not a finished song-synced video/)}
 assert.equal(filmPlaybackDescription({silent:false,kind:'song'}),'The original finished visualizer cut, with its own audio.');assert.equal(filmPlaybackDescription({silent:true,kind:'moment'}),'A silent visual loop from the show.');
});

import {createHash} from 'node:crypto';
import {sharedPosterFamilies,featuredArtworkRecordings,buildVisualEntries,visualGroups,relatedVisuals,filmRoute,filmHash,createVisualRoom} from '../assets/wave26/visual-room.js';
test('Visual Vault curates by exact shared artwork without deleting films or changing recording URLs',()=>{
 const entries=buildVisualEntries(catalog),groups=visualGroups(entries);
 assert.equal(entries.length,47);assert.equal(groups.length,37);
 assert.equal(new Set(groups.flatMap(g=>g.entries.map(e=>e.id))).size,entries.length);
 assert.deepEqual(groups.filter(g=>g.entries.length>1).map(g=>g.entries.length),[6,2,4,2]);
 for(const [expected,rows] of sharedPosterFamilies){
  for(const row of rows){const bytes=readFileSync(new URL('../'+row.poster,import.meta.url));assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),expected,row.poster);}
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
