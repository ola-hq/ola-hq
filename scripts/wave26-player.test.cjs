// Public listening contracts. Controlled media, not a browser or listening test.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),assets=path.join(root,'assets/wave26');
const code=n=>fs.readFileSync(path.join(assets,n),'utf8').replace(/^import .*\n/gm,'').replace(/export /g,'');
function harness(){
 let created=0,serial=0;const timers=new Map(),handlers={};
 class Audio{constructor(){this.listeners={};this.paused=true;this.ended=false;this.duration=NaN;this.currentTime=0;this.readyState=0;this.seekable={length:0,start:()=>0,end:()=>this.duration};}addEventListener(k,f){this.listeners[k]=f}removeEventListener(k){delete this.listeners[k]}emit(type){this.listeners[type]?.({type})}set src(v){this._src=v;this.duration=NaN;this.currentTime=0;this.readyState=0;this.ended=false}get src(){return this._src}getAttribute(k){return k==='src'?this._src:null}load(){}play(){this.paused=false;this.ended=false;this.emit('play');return Promise.resolve()}pause(){this.paused=true;this.emit('pause')}removeAttribute(){}remove(){}}
 const audio=new Audio(),ctx={document:{createElement(){created++;return audio},body:{append(){}}},window:{addEventListener(k,f){handlers[k]=f},removeEventListener(){}},URL:class extends URL{static createObjectURL(){return 'blob:test'}static revokeObjectURL(){}},Blob,AbortController,console,queueMicrotask,Float32Array,Uint8Array,location:{href:'https://wave26.test/ola-hq/wave-26.html',origin:'https://wave26.test'},setTimeout(f){timers.set(++serial,f);return serial},clearTimeout(id){timers.delete(id)}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'assets/shared/media-delivery-core.js'),'utf8').replace(/export /g,'')+";const mediaDelivery=createMediaDelivery({root:'https://wave26.test/ola-hq/',enabled:false});",ctx);for(const file of['catalog.js','audio-effects.js','sound-pads.js','audio-session.js'])vm.runInContext(code(file),ctx,{filename:file});
 const s=vm.runInContext('soundtrack',ctx),catalog=vm.runInContext('catalog',ctx);
 const ready=(duration=120)=>{audio.duration=duration;audio.readyState=4;audio.seekable.length=1;audio.emit('loadedmetadata');audio.emit('seeked')};
 return{s,audio,catalog,ready,created:()=>created,handlers};
}
test('Every supplied recording has a unique real media file',()=>{
 const {catalog,s}=harness();assert.equal(catalog.tracks.length,118);assert.equal(new Set(catalog.tracks.map(t=>t.id)).size,118);assert.equal(new Set(catalog.tracks.map(t=>t.src)).size,118);
 for(const t of catalog.tracks){assert(t.duration>0);assert(t.src.startsWith('assets/wave26/audio/'));const p=path.join(root,t.src),data=fs.readFileSync(p);assert(data.length>100000);assert(data.length<32*1024*1024);assert(data.subarray(0,3).toString()==='ID3'||(data[0]===255&&(data[1]&224)===224));}
 s.dispose();
});
test('Albums retain complete track order and only real recording associations',()=>{
 const {catalog,s}=harness();assert.deepEqual(Array.from(catalog.albums.slice(0,4),a=>a.tracks.length),[6,8,12,6]);let ready=0;
 for(const a of catalog.albums.slice(0,4)){assert.equal(a.trackEntries.length,a.tracks.length);a.trackEntries.forEach((t,i)=>{assert.equal(t.title,a.tracks[i]);if(t.recordingId){ready++;assert(catalog.tracks.some(r=>r.id===t.recordingId))}})}
 assert.equal(ready,32);assert.equal(catalog.showAudio.filter(t=>t.recordingId).length,5);assert.equal(catalog.showAudio.find(t=>t.title==='Night Frequency').title,'Night Frequency');assert(catalog.tracks.filter(t=>t.variant).length>=5);s.dispose();
});
test('To AI or Not is complete using existing official WAV masters',()=>{
 const {catalog,s}=harness(),album=catalog.albums.find(a=>a.id==='ai');
 assert.equal(album.trackEntries.length,12);assert(album.trackEntries.every(t=>t.recordingId));
 const recovered=catalog.tracks.filter(t=>t.sourceCollection==='TO AI OR NOT — OLA — OFFICIAL ALBUM (WAV)');
 assert.equal(recovered.length,11);
 for(const t of recovered){if(t.sourceUrl)assert.equal(t.sourceUrl,'https://suno.com/song/'+t.sunoId);assert.equal(t.sourceFormat,'WAV');assert.match(t.sourceSHA256,/^[0-9a-f]{64}$/);assert(t.id.endsWith(t.sourceSHA256.slice(0,8)));const slot=album.trackEntries.find(e=>e.recordingId===t.id);assert(slot);assert.equal(slot.title,t.title);assert.equal(album.tracks[t.trackNumber-1],t.title);}
 s.dispose();
});
test('Title similarities never substitute a different song',()=>{
 const {catalog,s}=harness();const oui=catalog.albums.find(a=>a.id==='oui'),love=catalog.albums.find(a=>a.id==='laola');assert(!oui.tracks.includes('Same Bed, Different Country'));assert(oui.trackEntries.find(t=>t.title==='Same Babe, Different Country').recordingId);assert.equal(oui.tracks[3],'Ya Sé');assert.equal(oui.tracks[6],'No Subtitles');assert(!love.trackEntries.some(t=>t.title==='Welcome to La Ola de Amor'));s.dispose();
});
test('One quiet audio element serves every source selection',async()=>{
 const {s,audio,ready,created}=harness();assert(audio.paused);assert(!s.state().wantPlaying);
 for(const t of s.state().tracks){await s.playTrack(t.id);ready();assert.equal(s.state().track.id,t.id);assert.equal(audio.src,t.src);assert(!audio.paused);s.pause();assert(audio.paused)}assert.equal(created(),1);s.dispose();
});
test('Album next, previous and natural completion stay within its queue',async()=>{
 const {s,audio,ready}=harness(),ids=s.state().tracks.slice(4,7).map(t=>t.id);await s.playTrack(ids[0],ids);ready();s.step(1);assert.equal(s.state().track.id,ids[1]);s.step(-1);assert.equal(s.state().track.id,ids[0]);s.step(-1);assert.equal(s.state().track.id,ids[2]);audio.emit('ended');assert.equal(s.state().track.id,ids[0]);s.dispose();
});
test('A single available album track stops at its end',async()=>{
 const {s,audio,ready}=harness(),id=s.state().tracks[2].id;await s.playTrack(id,[id]);ready();audio.emit('ended');assert.equal(s.state().track.id,id);assert(audio.paused);assert(!s.state().wantPlaying);s.dispose();
});
test('A seek waits for metadata and keeps the latest target',async()=>{
 const {s,audio,ready}=harness();await s.playTrack(s.state().tracks[0].id);s.seek(.2);s.seek(.8);assert(s.state().pendingSeek);ready(200);assert.equal(audio.currentTime,160);assert(!s.state().pendingSeek);s.pause();s.seek(.3);audio.emit('seeked');assert.equal(audio.currentTime,60);assert(audio.paused);s.dispose();
});
test('Mute, speed, media failure and page exit retain safe transport state',async()=>{
 const {s,audio,ready,handlers}=harness();s.setRate(1.13);assert.equal(audio.playbackRate,1.13);s.setRate(9);assert.equal(audio.playbackRate,1.13);s.setVolume(.23);s.toggleMute();assert(s.state().muted);s.toggleMute();assert.equal(s.state().volume,.23);await s.play();ready();audio.emit('error');assert(audio.paused);assert(s.state().error.includes('could not load'));await s.play();handlers.pagehide();assert(audio.paused);s.dispose();
});
test('The world has a native player, album mini players and stable app route',()=>{
 const page=fs.readFileSync(path.join(root,'wave-26.html'),'utf8'),ui=fs.readFileSync(path.join(assets,'player.js'),'utf8');assert(page.indexOf('<h2>Albums</h2>')>page.indexOf('<h2>Songbook</h2>'));assert(page.indexOf('<h2>Albums</h2>')<page.indexOf('<h2>Show Audio &amp; Visuals</h2>'));assert(page.indexOf('id="wave26-player"')<page.indexOf('<h2>Songbook</h2>'));assert(ui.includes('data-mini-album'));assert(ui.includes('data-queue-album'));assert(ui.includes('data-external-listen'));assert(!ui.includes("['missing','Audio still to add']"));assert(!page.includes('youtube.com/embed'));assert(fs.readFileSync(path.join(root,'app/app.js'),'utf8').includes("wave26: { name: 'Wave26', path: 'wave-26.html'"));
});

test('Extended controls are optional and Songbook has a collection filter',()=>{const page=fs.readFileSync(path.join(root,'wave-26.html'),'utf8'),ui=fs.readFileSync(path.join(assets,'player.js'),'utf8'),css=fs.readFileSync(path.join(assets,'player.css'),'utf8');assert(page.includes('id="songCollection"'));assert(ui.includes('Extended view'));assert(ui.includes('setExtended(false)'));assert(ui.includes('data-songbook'));assert(css.includes('.songbook .song button .device-icon{width:16px;height:16px'));});

test('Show-only recordings remain preserved while their presentation is scoped',()=>{const {catalog,s}=harness();assert.equal(catalog.tracks.filter(t=>t.collection==='Show Audio').length,6);const ui=fs.readFileSync(path.join(assets,'player.js'),'utf8');assert(ui.includes('catalog.tracks.filter(t=>!isShowAudio(t))'));assert(ui.includes('const showQueue='));assert(ui.includes('class="show-copy"'));assert(ui.includes('class="show-action"'));assert(ui.includes('portalCuts'));s.dispose();});
test('Project Suno destinations match the owner supplied URLs',()=>{const {catalog,s}=harness();assert.equal(catalog.projects.find(p=>p.title==='Purple Wings').suno,'https://suno.com/playlist/7cf74bb4-e5c2-45ed-9408-8760346c58da');assert.equal(catalog.projects.find(p=>p.title==='Love Lore').suno,'https://suno.com/playlist/b31ffd75-4492-4300-89c5-c2428973f640');s.dispose();});

// Unavailable plans stay in the owner's local recovery record, outside the public catalog.
test('Public songbook and album entries all have playable recordings',()=>{
 const {catalog,s}=harness();const normalize=x=>x.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
 const ready=new Set(catalog.tracks.flatMap(t=>[t.title,...(t.aliases||[])].map(normalize)));
 assert(catalog.songbook.every(title=>ready.has(normalize(title))));
 assert(catalog.albums.every(a=>a.trackEntries.every(t=>catalog.tracks.some(r=>r.id===t.recordingId))));
 assert.deepEqual(Array.from(catalog.albums.find(a=>a.id==='laola').trackEntries,t=>t.originalTrackNumber),[3,5,7,9,12,13]);
 assert.equal(catalog.rawVersions.length,0);s.dispose();
});
test('Latest additions contain fourteen distinct published Suno sources',()=>{
 const {catalog,s}=harness();const selected=catalog.tracks.filter(t=>t.selectionBatch==='published-20261130');
 assert.equal(selected.length,14);assert.equal(new Set(selected.map(t=>t.sunoId)).size,14);
 for(const t of selected){assert.equal(t.sourceUrl,'https://suno.com/song/'+t.sunoId);assert.equal(t.sourceFormat,'WAV');assert.match(t.sourceSHA256,/^[0-9a-f]{64}$/);assert(t.id.endsWith(t.sourceSHA256.slice(0,8)));}
 assert.equal(selected.find(t=>t.title==='La Máquina del Tiempo').variant,'Full song');assert(catalog.tracks.some(t=>t.title==='La Máquina del Tiempo'&&t.collection==='Show Audio'));s.dispose();
});

test('Seven album presets share playable collection queues and preserve distinct versions',()=>{
 const {catalog,s}=harness();assert.deepEqual(Array.from(catalog.presets),['laola','oui','ai','lore','ground-control','too-much-lore','singles']);
 for(const id of catalog.presets){const a=catalog.albums.find(a=>a.id===id);assert(a);const ids=a.trackEntries.map(e=>e.recordingId);assert.equal(new Set(ids).size,ids.length);assert(ids.length>0);assert(ids.every(id=>catalog.tracks.some(t=>t.id===id)));}
 assert.equal(catalog.albums.find(a=>a.id==='ground-control').trackEntries.length,12);assert.equal(catalog.albums.find(a=>a.id==='too-much-lore').trackEntries.length,7);
 const recovered=catalog.tracks.filter(t=>t.selectionBatch==='desktop-recovery-20261130');assert.equal(recovered.length,15);assert.equal(new Set(recovered.map(t=>t.sunoId)).size,15);assert(recovered.every(t=>t.sourceFormat==='WAV'));assert(recovered.some(t=>t.title==="I'm Fine"));assert(recovered.some(t=>t.title==='HTFDYDT?'));assert(!catalog.tracks.some(t=>t.id==='picture-portal-fa63cc46'));assert(catalog.tracks.some(t=>t.id==='picture-portal-7de3fcb4'));s.dispose();
});
test('Finished films are real on-demand MP4s with posters and exact song associations',()=>{
 const {catalog,s}=harness();assert.equal(catalog.films.length,37);assert.equal(catalog.films.filter(f=>f.kind==='show').length,5);assert.equal(catalog.films.filter(f=>f.kind==='song').length,26);assert.equal(catalog.films.filter(f=>f.kind==='moment').length,6);
 for(const f of catalog.films){const bytes=fs.readFileSync(path.join(root,f.src));assert(bytes.length>100000);assert(bytes.length<90*1024*1024);assert.equal(bytes.subarray(4,8).toString(),'ftyp');assert(bytes.indexOf(Buffer.from('moov'))<bytes.indexOf(Buffer.from('mdat')));assert(fs.statSync(path.join(root,f.poster)).size>1000);assert(f.duration>0);assert(!f.source);assert(!f.driveId);}
 assert.equal(catalog.tracks.filter(t=>t.filmId).length,26);assert(catalog.showAudio.every(t=>catalog.films.some(f=>f.id===t.filmId)));assert.equal(catalog.films.filter(f=>f.silent).length,2);s.dispose();
});
test('Song details use sourced lyrics and film playback remains separate from the shared deck',()=>{
 const {catalog,s}=harness();const lyrical=catalog.tracks.filter(t=>t.lyrics);assert.equal(lyrical.length,91);assert(lyrical.every(t=>t.sunoId&&t.lyricsSource==='Suno song lyrics'&&t.lyrics.length>100));
 const ui=fs.readFileSync(path.join(assets,'player.js'),'utf8');assert(ui.includes('class="song-notes"'));assert(ui.includes('filmDialog.showModal()'));assert(ui.includes("filmVideo.addEventListener('play',()=>session.pause())"));assert(ui.includes('filmVideo.removeAttribute(\'src\')'));assert(ui.includes('playsinline preload="none"'));s.dispose();
});


test('Every album has distinct approved artwork, preserving La Ola artwork and the original song title',()=>{
 const {catalog,s}=harness();assert.equal(new Set(catalog.albums.map(a=>a.art)).size,9);
 assert.deepEqual(Array.from(catalog.albums.slice(0,4),a=>a.art),['assets/worlds/la-ola-track-01.png','assets/wave26/covers/oui-3754d5dc2c24.webp','assets/wave26/covers/ai-f3069823fd70.webp','assets/wave26/covers/lore-8d837032467b.webp']);
 assert.equal(catalog.albums.find(a=>a.id==='oui').title,'Oui Sí Yes');assert(!JSON.stringify(catalog).includes('We See Yes'));assert.equal(catalog.albums.find(a=>a.id==='ground-control').title,'Purple Wings');assert(catalog.tracks.some(t=>t.title==='Mommy? Daddy? Ground Control.'));
 for(const a of catalog.albums.slice(4)){const bytes=fs.readFileSync(path.join(root,a.art));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert(bytes.length<1024*1024)}s.dispose();
});


test('Every recording has optimized song images while album artwork and version IDs remain separate',()=>{
 const {catalog,s}=harness(),art=new Set(),thumbs=new Set();
 for(const t of catalog.tracks){if(t.title==='Obviously, I Do'){assert.equal(t.songArt,t.cover);}else{assert(t.songArt?.startsWith('assets/wave26/song-art/'));assert.notEqual(t.songArt,t.cover);}assert(t.songThumbnail?.startsWith('assets/wave26/song-art/'));art.add(t.songArt);thumbs.add(t.songThumbnail);
  for(const [file,max] of [[t.songArt,t.title==='Obviously, I Do'?1000000:400000],[t.songThumbnail,65000]]){const bytes=fs.readFileSync(path.join(root,file));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert(bytes.length<max,file);}
 }
 assert.equal(art.size,109);assert.equal(thumbs.size,109);
 const timeMachine=catalog.tracks.filter(t=>t.title==='La Máquina del Tiempo');assert.equal(timeMachine.length,2);assert.notEqual(timeMachine[0].songArt,timeMachine[1].songArt);assert.notEqual(timeMachine[0].id,timeMachine[1].id);
 assert.equal(new Set(catalog.albums.map(a=>a.art)).size,9);s.dispose();
});
