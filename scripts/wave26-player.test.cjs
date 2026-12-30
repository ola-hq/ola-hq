// Public listening contracts. Controlled media, not a browser or listening test.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
// Exact seven owner-requested visualizer-derived additions; all old118 recordings stay distinct.
const originalAudio=new Map(Object.entries({
  "welcome-to-la-ola-de-amor-original-c6c71710": {
    "src": "assets/wave26/audio/laola-original-01-welcome-to-la-ola-de-amor-c6c71710e395.m4a",
    "sha256": "c170c973b45a0c8cd01a82a0b15a0e4854d7c6ce14a6c98d0b8202181176b107",
    "sourceSHA256": "c6c71710e395e956873808690262256aa920d13175a99ad68c5002982baf7bfc",
    "position": 1
  },
  "come-as-you-are-original-6ee98912": {
    "src": "assets/wave26/audio/laola-original-02-come-as-you-are-6ee98912d313.m4a",
    "sha256": "83164b89dec233a97b1648892242e40daf619f3c1ee032f51bddc9d7e4320a52",
    "sourceSHA256": "6ee98912d3132149fd238b2e99fa8f2ea1bea9297c20f1b2b598e094f9a77a2c",
    "position": 2
  },
  "gates-open-original-6a49e692": {
    "src": "assets/wave26/audio/laola-original-04-gates-open-6a49e6927cc1.m4a",
    "sha256": "b39e20e63a67529430d4e832acbbf1b91ffeab7baac832ec4d28530f017c687b",
    "sourceSHA256": "6a49e6927cc137a257b5141fa20c6a633602afa09b798f4e3a2325124681a70f",
    "position": 4
  },
  "la-ola-original-24665eb7": {
    "src": "assets/wave26/audio/laola-original-06-la-ola-24665eb7adeb.m4a",
    "sha256": "b6194feb6da4e71eac72abb71a8729c8813cf38d729b5138507c5d624596dd12",
    "sourceSHA256": "24665eb7adeb0d86a7b98309788c78ec827946ef47aa013fd1891555fa01f585",
    "position": 6
  },
  "o-l-a-original-eb941cf3": {
    "src": "assets/wave26/audio/laola-original-08-o-l-a-eb941cf3f5cf.m4a",
    "sha256": "1014cf45750e0fc711bee9c23846763f31b40e551d7f6b977f5e2022850a2ad7",
    "sourceSHA256": "eb941cf3f5cff07703ec876a40092bf21950eed7268bec05155ece20b7fb29b4",
    "position": 8
  },
  "leavin-original-82e26c05": {
    "src": "assets/wave26/audio/laola-original-10-leavin-82e26c05c1d2.m4a",
    "sha256": "1b354702a75a8781ee56d99c6ea700eac40bc9fe4d56656f031c8b617259a78f",
    "sourceSHA256": "82e26c05c1d2f2cf398ba672c59b5899a48438a91857c4a1b5f95c4746fe27fc",
    "position": 10
  },
  "love-you-goodnight-original-f47b1a3a": {
    "src": "assets/wave26/audio/laola-original-11-love-you-goodnight-f47b1a3a2a1f.m4a",
    "sha256": "657ba7b6fcfe50b7abe16efbb0d8ad344b21bf49a4201e2a966c64a3b003bba1",
    "sourceSHA256": "f47b1a3a2a1f11b48d6fb94a555346de382605e7d01b7f7895683fab7f6a9329",
    "position": 11
  }
}));
const christmasAlbum='christmas-sessions-2026',christmasTrack=t=>t.albumId===christmasAlbum;
const root=path.resolve(__dirname,'..'),assets=path.join(root,'assets/wave26');
const code=n=>fs.readFileSync(path.join(assets,n),'utf8').replace(/^import .*\n/gm,'').replace(/export /g,'');
// Dec15 owner-approved public recording cover assignments. Exact IDs, never title aliases.
const approvedRecordingCovers=new Map(Object.entries({
  "a8d7c279-22b2-4019-bff2-990fee3f0eef": "assets/wave26/covers/lore-8d837032467b.webp",
  "9f746871-6495-4d79-b289-d0b7742fcd77": "assets/wave26/covers/lore-8d837032467b.webp",
  "2b4dc22a-e40d-446b-b44f-757960b891f3": "assets/wave26/covers/lore-8d837032467b.webp",
  "59cfe294-5e38-4987-81c0-49d3ff205bb2": "assets/wave26/covers/lore-8d837032467b.webp",
  "a9179825-33ef-4675-80fb-e920c85ea689": "assets/wave26/covers/ai-f3069823fd70.webp",
  "b4960d6d-7c29-438e-b872-66e26f3bd088": "assets/wave26/covers/ai-f3069823fd70.webp",
  "8fcc9fcc-75c0-46dd-b244-165182fe65c0": "assets/wave26/covers/oui-3754d5dc2c24.webp",
  "a04711b3-de24-4443-91a4-e06b078056bc": "assets/wave26/covers/oui-3754d5dc2c24.webp",
  "97415e3e-a63f-44c8-a17a-e91167c27a58": "assets/wave26/covers/oui-3754d5dc2c24.webp",
  "6dc5ef78-e8f5-4a79-9857-9c5043273939": "assets/wave26/covers/ground-control-2718e036b627.webp",
  "80089a0d-7dad-4f57-957a-1e3924514d74": "assets/wave26/covers/ground-control-2718e036b627.webp",
  "929f85a1-8217-4c4e-8693-5c9b9f17ae5a": "assets/wave26/covers/ground-control-2718e036b627.webp",
  "32db7fe1-2a47-423a-a166-3718770a30c6": "assets/wave26/covers/ground-control-2718e036b627.webp",
  "cfa31177-8097-40ad-b738-e194c41ed33d": "assets/wave26/covers/lore-runs-deep-2a46386b3218.webp",
  "19823bbe-294d-4940-9952-694b012348f1": "assets/wave26/covers/lore-runs-deep-2a46386b3218.webp",
  "5a518304-3ddc-414a-9429-cd1415932b68": "assets/wave26/covers/lore-runs-deep-2a46386b3218.webp",
  "22737265-7e32-4355-aa0d-f62585092794": "assets/wave26/covers/lore-runs-deep-2a46386b3218.webp",
  "248882f4-f44b-4c3d-8192-75ef999e1e92": "assets/wave26/covers/lore-runs-deep-2a46386b3218.webp",
  "9d210a85-7501-4db0-bed8-2db7ca15358b": "assets/wave26/covers/lore-runs-deep-2a46386b3218.webp",
  "add697c9-15e2-4bee-8ab1-6d7cb4410c01": "assets/wave26/covers/too-much-lore-85ca4d49df9e.webp",
  "f9b499a6-54d0-4f86-8e10-2ea293cf6092": "assets/wave26/covers/too-much-lore-85ca4d49df9e.webp",
  "24287bdf-c273-4246-9570-a3941045a188": "assets/wave26/covers/too-much-lore-85ca4d49df9e.webp"
}));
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
 const {catalog,s}=harness();assert.equal(catalog.tracks.length,129);assert.equal(new Set(catalog.tracks.map(t=>t.id)).size,129);assert.equal(new Set(catalog.tracks.map(t=>t.src)).size,129);assert.equal(catalog.tracks.filter(t=>!christmasTrack(t)).length,125);assert.equal(catalog.tracks.filter(t=>!christmasTrack(t)&&!originalAudio.has(t.id)).length,118);
 for(const t of catalog.tracks){assert(t.duration>0);assert(t.src.startsWith(christmasTrack(t)?'assets/wave26/christmas-2026/audio/':'assets/wave26/audio/'));const p=path.join(root,t.src),data=fs.readFileSync(p);assert(data.length>100000);assert(data.length<32*1024*1024);const original=originalAudio.get(t.id);if(original){assert.equal(t.src,original.src);assert.equal(t.sourceSHA256,original.sourceSHA256);assert.equal(t.sourceFormat,'Visualizer-derived WAV');assert.equal(t.trackNumber,original.position);assert.equal(createHash('sha256').update(data).digest('hex'),original.sha256);assert.equal(data.subarray(4,8).toString(),'ftyp');assert(data.includes(Buffer.from('moov'))&&data.includes(Buffer.from('mdat')));}else assert(data.subarray(0,3).toString()==='ID3'||(data[0]===255&&(data[1]&224)===224));}
 s.dispose();
});
test('Albums retain complete track order and only real recording associations',()=>{
 const {catalog,s}=harness();assert.deepEqual(Array.from(catalog.albums.slice(0,5),a=>a.tracks.length),[4,13,8,12,6]);assert.equal(catalog.albums[0].id,christmasAlbum);let ready=0;
 for(const a of catalog.albums.slice(0,5)){assert.equal(a.trackEntries.length,a.tracks.length);a.trackEntries.forEach((t,i)=>{assert.equal(t.title,a.tracks[i]);if(t.recordingId){ready++;assert(catalog.tracks.some(r=>r.id===t.recordingId))}})}
 assert.equal(ready,43);assert.equal(catalog.showAudio.filter(t=>t.recordingId).length,5);assert.equal(catalog.showAudio.find(t=>t.title==='Night Frequency').title,'Night Frequency');assert(catalog.tracks.filter(t=>t.variant).length>=5);s.dispose();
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
 const {catalog,s}=harness();const oui=catalog.albums.find(a=>a.id==='oui'),love=catalog.albums.find(a=>a.id==='laola');assert(!oui.tracks.includes('Same Bed, Different Country'));assert(oui.trackEntries.find(t=>t.title==='Same Babe, Different Country').recordingId);assert.equal(oui.tracks[3],'Ya Sé');assert.equal(oui.tracks[6],'No Subtitles');assert.equal(love.trackEntries.find(t=>t.title==='Welcome to La Ola de Amor').recordingId,'welcome-to-la-ola-de-amor-original-c6c71710');for(const[id,binding]of originalAudio){const slot=love.trackEntries.find(t=>t.recordingId===id);assert(slot);assert.equal(slot.originalTrackNumber,binding.position);}s.dispose();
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
 assert.deepEqual(Array.from(catalog.albums.find(a=>a.id==='laola').trackEntries,t=>t.originalTrackNumber),[1,2,3,4,5,6,7,8,9,10,11,12,13]);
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
 const ui=fs.readFileSync(path.join(assets,'player.js'),'utf8');assert(ui.includes('class="song-notes"'));const room=fs.readFileSync(path.join(assets,'visual-room.js'),'utf8');assert(room.includes('filmDialog.showModal()'));assert(room.includes("filmVideo.addEventListener('play',()=>{if(current&&current.kind!=='artwork')session.pause();})"));assert(room.includes('filmVideo.removeAttribute(\'src\')'));assert(room.includes('playsinline preload="none"'));s.dispose();
});


test('Every album has distinct approved artwork, preserving La Ola artwork and the original song title',()=>{
 const {catalog,s}=harness();assert.equal(new Set(catalog.albums.map(a=>a.art)).size,10);assert.equal(new Set(catalog.albums.filter(a=>a.id!==christmasAlbum).map(a=>a.art)).size,9);
 assert.deepEqual(Array.from(catalog.albums.slice(1,5),a=>a.art),['assets/worlds/la-ola-track-01.png','assets/wave26/covers/oui-3754d5dc2c24.webp','assets/wave26/covers/ai-f3069823fd70.webp','assets/wave26/covers/lore-8d837032467b.webp']);
 assert.equal(catalog.albums.find(a=>a.id==='oui').title,'Oui Sí Yes');assert(!JSON.stringify(catalog).includes('We See Yes'));assert.equal(catalog.albums.find(a=>a.id==='ground-control').title,'Purple Wings');assert(catalog.tracks.some(t=>t.title==='Mommy? Daddy? Ground Control.'));
 for(const a of catalog.albums.filter((a,i)=>i===0||i>=5)){const bytes=fs.readFileSync(path.join(root,a.art));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert(bytes.length<1024*1024)}s.dispose();
});


test('Existing custom images remain distinct; exact public recordings use approved album covers',()=>{
 const {catalog,s}=harness(),art=new Set(),thumbs=new Set();
 for(const t of catalog.tracks){if(originalAudio.has(t.id)){assert.equal(t.cover,'assets/worlds/la-ola-track-01.png');assert.equal(t.songArt,undefined);assert.equal(t.songThumbnail,undefined);const fallback=fs.readFileSync(path.join(root,t.cover));assert.equal(fallback.subarray(1,4).toString(),'PNG');continue;}if(approvedRecordingCovers.has(t.sunoId)){assert.equal(t.sourceUrl,'https://suno.com/song/'+t.sunoId);assert.equal(t.songArt,approvedRecordingCovers.get(t.sunoId));assert.equal(t.songThumbnail,t.songArt);}else if(t.title==='Obviously, I Do'){assert.equal(t.songArt,t.cover);}else{assert(t.songArt?.startsWith(christmasTrack(t)?'assets/wave26/christmas-2026/art/':'assets/wave26/song-art/'));assert.notEqual(t.songArt,t.cover);}assert(approvedRecordingCovers.has(t.sunoId)||t.songThumbnail?.startsWith(christmasTrack(t)?'assets/wave26/christmas-2026/art/':'assets/wave26/song-art/'));art.add(t.songArt);thumbs.add(t.songThumbnail);
  for(const [file,max] of [[t.songArt,t.title==='Obviously, I Do'?1000000:400000],[t.songThumbnail,approvedRecordingCovers.has(t.sunoId)?400000:65000]]){const bytes=fs.readFileSync(path.join(root,file));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert(bytes.length<max,file);}
 }
 assert.equal(art.size,106);assert.equal(thumbs.size,106);assert.equal([...art].filter(x=>!x.startsWith('assets/wave26/christmas-2026/')).length,102);assert.equal([...thumbs].filter(x=>!x.startsWith('assets/wave26/christmas-2026/')).length,102);
 const timeMachine=catalog.tracks.filter(t=>t.title==='La Máquina del Tiempo');assert.equal(timeMachine.length,2);assert.notEqual(timeMachine[0].songArt,timeMachine[1].songArt);assert.notEqual(timeMachine[0].id,timeMachine[1].id);
 assert.equal(new Set(catalog.albums.map(a=>a.art)).size,10);assert.equal(new Set(catalog.albums.filter(a=>a.id!==christmasAlbum).map(a=>a.art)).size,9);s.dispose();
});


test('Dec15 artwork assignments require exact public recording identity and keep unmatched IDs absent',()=>{
 const context={};vm.createContext(context);vm.runInContext(code('catalog.js')+';globalThis.data=catalog',context);const data=context.data;let matched=0,gaps=0;
 for(const [id,art] of approvedRecordingCovers){const rows=data.tracks.filter(t=>t.sunoId===id);if(!rows.length){gaps++;continue;}assert.equal(rows.length,1);const t=rows[0];assert.equal(t.sourceUrl,'https://suno.com/song/'+id);assert.equal(t.songArt,art);assert.equal(t.songThumbnail,art);assert.equal(t.cover,art);const b=fs.readFileSync(path.join(root,art));assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');matched++;}
 assert.equal(matched,16);assert.equal(gaps,6);assert.equal(data.tracks.length,129);assert.equal(data.tracks.filter(t=>!christmasTrack(t)).length,125);
});


test('Previous recording artwork stays in the protected publication set for cached pages',()=>{
 const source=fs.readFileSync(path.join(root,'scripts/build-public-site.mjs'),'utf8');const block=source.match(/const cachedWave26Artwork=(\[[\s\S]*?\]);\nprotectedPaths\.push\(\.\.\.cachedWave26Artwork\);/);assert(block);const retained=JSON.parse(block[1]);assert.equal(retained.length,24);assert.equal(new Set(retained).size,24);
 const expectedStems=["htfdydt-20261202", "imfine-20261202", "mommydaddygroundcontrol-20261202", "nosubtitles-20261202", "onemoreplacebeforehome-20261202", "perdonpardonsorry-20261202", "themusicthatraisedus-20261202", "theshapeoffire-20261202", "untilitsoundslikeus-20261202", "waitingforanadult-20261202", "yase-20261202", "youwererighttowriteit-20261202"];
 for(const stem of expectedStems)for(const suffix of ['.webp','-thumb.webp'])assert(retained.includes('assets/wave26/song-art/'+stem+suffix));
 assert(source.includes("waveCatalog.tracks.flatMap(t=>[t.songArt,t.songThumbnail,t.albumId==='christmas-sessions-2026'?t.cover:null])"));
 assert(source.includes("waveCatalog.albums.find(a=>a.id==='christmas-sessions-2026')?.art"));
 assert(source.includes('waveMediaLogicalByURL.get(path)||path'));
 assert(source.includes('mediaProjection.hashes[path] || createHash'));
});

// Exact owner-selected Christmas EP source identities and R2 publication contract.
const christmasTracks=[
  {
    "id": "everybodys-glowing-christmas-funk-87a9fbf5",
    "title": "Everybody’s Glowing — Christmas Funk",
    "sunoId": "1a624ebc-117a-403a-8f69-ee098460706f",
    "sourceSHA256": "87a9fbf52a82c70f614dd1308fa6bdfcb5a8865acf17b31f6f50b587c8822afb",
    "src": "assets/wave26/christmas-2026/audio/01-everybodys-glowing-christmas-funk-87a9fbf5.mp3",
    "songArt": "assets/wave26/christmas-2026/art/01-everybodys-glowing-christmas-funk-25afc53c.webp",
    "songThumbnail": "assets/wave26/christmas-2026/art/01-everybodys-glowing-christmas-funk-6ca9e653-thumb.webp",
    "duration": 225.624,
    "trackNumber": 1,
    "cover": "assets/wave26/christmas-2026/art/00-album-dc873e6b.webp"
  },
  {
    "id": "santas-running-late-22703b63",
    "title": "Santa’s Running Late",
    "sunoId": "b8117786-622d-4829-afd4-beab91246715",
    "sourceSHA256": "22703b63a7ad939416edc154b46c9fb4762e87cd88ff41316c4eca4a368c658f",
    "src": "assets/wave26/christmas-2026/audio/02-santas-running-late-22703b63.mp3",
    "songArt": "assets/wave26/christmas-2026/art/02-santas-running-late-7cd74f1d.webp",
    "songThumbnail": "assets/wave26/christmas-2026/art/02-santas-running-late-43d4e6fe-thumb.webp",
    "duration": 200.712,
    "trackNumber": 2,
    "cover": "assets/wave26/christmas-2026/art/00-album-dc873e6b.webp"
  },
  {
    "id": "otra-otra-69ece90e",
    "title": "Otra, Otra!",
    "sunoId": "d5332c91-6326-4260-86a6-772bbf8e3b87",
    "sourceSHA256": "69ece90ec96838a604d9383228666385a0d62a1a5022d384e152713136b4287e",
    "src": "assets/wave26/christmas-2026/audio/03-otra-otra-69ece90e.mp3",
    "songArt": "assets/wave26/christmas-2026/art/03-otra-otra-25f23731.webp",
    "songThumbnail": "assets/wave26/christmas-2026/art/03-otra-otra-c1bcc8df-thumb.webp",
    "duration": 228.744,
    "trackNumber": 3,
    "cover": "assets/wave26/christmas-2026/art/00-album-dc873e6b.webp"
  },
  {
    "id": "dont-turn-the-lights-off-00779a7c",
    "title": "Don’t Turn the Lights Off",
    "sunoId": "34403973-83ca-483d-958b-7632359ee45d",
    "sourceSHA256": "00779a7cacd76e45697852548623852f638994f175afc78bae2be2cc65c81a81",
    "src": "assets/wave26/christmas-2026/audio/04-dont-turn-the-lights-off-00779a7c.mp3",
    "songArt": "assets/wave26/christmas-2026/art/04-dont-turn-the-lights-off-f81e41bc.webp",
    "songThumbnail": "assets/wave26/christmas-2026/art/04-dont-turn-the-lights-off-bf954f0a-thumb.webp",
    "duration": 187.344,
    "trackNumber": 4,
    "cover": "assets/wave26/christmas-2026/art/00-album-dc873e6b.webp"
  }
];
const christmasObjects=[
  {
    "path": "assets/wave26/christmas-2026/art/00-album-dc873e6b.webp",
    "sha256": "dc873e6b7c4404efea1081023534d9ca3b0ae802841303ce6fa778106d0db4b4",
    "bytes": 315364,
    "mime": "image/webp",
    "gitBlob": "ca352f3b11ec67875efa2e1883b37c66f34ae467",
    "key": "site-media/v1/assets/wave26/christmas-2026/art/00-album-dc873e6b.webp"
  },
  {
    "path": "assets/wave26/christmas-2026/audio/01-everybodys-glowing-christmas-funk-87a9fbf5.mp3",
    "sha256": "87a9fbf52a82c70f614dd1308fa6bdfcb5a8865acf17b31f6f50b587c8822afb",
    "bytes": 5280336,
    "mime": "audio/mpeg",
    "gitBlob": "cf98e2666ac7cccb7079d68bf83af074231225c5",
    "key": "site-media/v1/assets/wave26/christmas-2026/audio/01-everybodys-glowing-christmas-funk-87a9fbf5.mp3"
  },
  {
    "path": "assets/wave26/christmas-2026/art/01-everybodys-glowing-christmas-funk-25afc53c.webp",
    "sha256": "25afc53cc44daf195b598a64f65d61c9412884aeff3c4dbf2ce7dbbd0a285600",
    "bytes": 318944,
    "mime": "image/webp",
    "gitBlob": "d6f6e13f092ce22377c0f983cba6e9e1f13f60dd",
    "key": "site-media/v1/assets/wave26/christmas-2026/art/01-everybodys-glowing-christmas-funk-25afc53c.webp"
  },
  {
    "path": "assets/wave26/christmas-2026/art/01-everybodys-glowing-christmas-funk-6ca9e653-thumb.webp",
    "sha256": "6ca9e6532789186e1827352e2d49357e4468a1fa114a3d54e96bd675a6b2944c",
    "bytes": 16546,
    "mime": "image/webp",
    "gitBlob": "1a80a430c00b1a2927660ca530044dbe30ec78ed",
    "key": "site-media/v1/assets/wave26/christmas-2026/art/01-everybodys-glowing-christmas-funk-6ca9e653-thumb.webp"
  },
  {
    "path": "assets/wave26/christmas-2026/audio/02-santas-running-late-22703b63.mp3",
    "sha256": "22703b63a7ad939416edc154b46c9fb4762e87cd88ff41316c4eca4a368c658f",
    "bytes": 4866223,
    "mime": "audio/mpeg",
    "gitBlob": "7e16ca249c798d6d32f480ca39f155462e4795a1",
    "key": "site-media/v1/assets/wave26/christmas-2026/audio/02-santas-running-late-22703b63.mp3"
  },
  {
    "path": "assets/wave26/christmas-2026/art/02-santas-running-late-7cd74f1d.webp",
    "sha256": "7cd74f1d9fb92fbf59c133c268af55333bd00b57a3528ae838f45df8708ab0c0",
    "bytes": 313120,
    "mime": "image/webp",
    "gitBlob": "7f72332a220bcdd470cdbb1d7390541c371c2272",
    "key": "site-media/v1/assets/wave26/christmas-2026/art/02-santas-running-late-7cd74f1d.webp"
  },
  {
    "path": "assets/wave26/christmas-2026/art/02-santas-running-late-43d4e6fe-thumb.webp",
    "sha256": "43d4e6feaed8004b8b5f099e12cf8e6c99fc1e4ed2079107536e24d83cce5b73",
    "bytes": 16502,
    "mime": "image/webp",
    "gitBlob": "745d793095ab3a007da350633c2110c7d2e09b4c",
    "key": "site-media/v1/assets/wave26/christmas-2026/art/02-santas-running-late-43d4e6fe-thumb.webp"
  },
  {
    "path": "assets/wave26/christmas-2026/audio/03-otra-otra-69ece90e.mp3",
    "sha256": "69ece90ec96838a604d9383228666385a0d62a1a5022d384e152713136b4287e",
    "bytes": 5639910,
    "mime": "audio/mpeg",
    "gitBlob": "b6bd025bfb80ca044fa245464e6c34066b43381d",
    "key": "site-media/v1/assets/wave26/christmas-2026/audio/03-otra-otra-69ece90e.mp3"
  },
  {
    "path": "assets/wave26/christmas-2026/art/03-otra-otra-25f23731.webp",
    "sha256": "25f2373129d3514d44bc41c417dc68f01d3cacf2b258cf8f4df6d072a8a436b5",
    "bytes": 326962,
    "mime": "image/webp",
    "gitBlob": "4de08d6de7d174763657809d5e77c3223259fff9",
    "key": "site-media/v1/assets/wave26/christmas-2026/art/03-otra-otra-25f23731.webp"
  },
  {
    "path": "assets/wave26/christmas-2026/art/03-otra-otra-c1bcc8df-thumb.webp",
    "sha256": "c1bcc8dff0811be74d2f23b05f59284b0873b6ae94cfc89598dffa9a3ace0d99",
    "bytes": 16420,
    "mime": "image/webp",
    "gitBlob": "09b3cc7323eb0b6cb1cb7b2f76e6d0d41fb573a2",
    "key": "site-media/v1/assets/wave26/christmas-2026/art/03-otra-otra-c1bcc8df-thumb.webp"
  },
  {
    "path": "assets/wave26/christmas-2026/audio/04-dont-turn-the-lights-off-00779a7c.mp3",
    "sha256": "00779a7cacd76e45697852548623852f638994f175afc78bae2be2cc65c81a81",
    "bytes": 4487942,
    "mime": "audio/mpeg",
    "gitBlob": "7db1a94680a55093019f0bb6f09fea2cc5e8495d",
    "key": "site-media/v1/assets/wave26/christmas-2026/audio/04-dont-turn-the-lights-off-00779a7c.mp3"
  },
  {
    "path": "assets/wave26/christmas-2026/art/04-dont-turn-the-lights-off-f81e41bc.webp",
    "sha256": "f81e41bc2426f9ac60383573cd7e2a400362b77df778bdb6f5d3017102b83782",
    "bytes": 319650,
    "mime": "image/webp",
    "gitBlob": "5de65e8694aaf963df921cfe4f318983ab8588b2",
    "key": "site-media/v1/assets/wave26/christmas-2026/art/04-dont-turn-the-lights-off-f81e41bc.webp"
  },
  {
    "path": "assets/wave26/christmas-2026/art/04-dont-turn-the-lights-off-bf954f0a-thumb.webp",
    "sha256": "bf954f0a759521fbd257e405d21d32a9613640c5932a089f477e69112b49b5e2",
    "bytes": 15874,
    "mime": "image/webp",
    "gitBlob": "a786268699c9407d72f1c5ae7d57c5c590257a0b",
    "key": "site-media/v1/assets/wave26/christmas-2026/art/04-dont-turn-the-lights-off-bf954f0a-thumb.webp"
  }
];

test('Christmas EP has four exact approved audio recordings, matching distinct artwork and ordered album associations',async()=>{
 const {catalog,s,audio,ready}=harness(),album=catalog.albums.find(a=>a.id===christmasAlbum);
 assert.equal(album.kind,'EP');assert.equal(album.title,'Everybody’s Glowing — The Christmas Sessions 2026');assert.equal(album.suno,'https://suno.com/album/eb818287-0b7d-4578-8f78-a38578066134');
 assert.equal(album.art,christmasTracks[0].cover);assert.equal(album.trackEntries.length,4);
 const found=catalog.tracks.filter(christmasTrack);assert.equal(found.length,4);assert.deepEqual(Array.from(album.tracks),christmasTracks.map(t=>t.title));
 for(const [i,expected] of christmasTracks.entries()){
  const actual=found[i];for(const [key,value] of Object.entries(expected))assert.equal(actual[key],value,key);
  assert.equal(actual.sourceSha256,expected.sourceSHA256);assert.equal(actual.sourceFormat,'MP3');assert.equal(actual.sourceUrl,'https://suno.com/song/'+expected.sunoId);assert(catalog.songbook.includes(expected.title));
  const entry=album.trackEntries[i];assert.equal(entry.recordingId,expected.id);assert.equal(entry.title,expected.title);assert.equal(entry.originalTrackNumber,i+1);
 }
 const ids=christmasTracks.map(t=>t.id);for(const id of ids){await s.playTrack(id,ids);ready();assert.equal(s.state().track.id,id);assert(!audio.paused);}
 s.dispose();
});
test('Every Christmas media byte and binding is exact; source projection removes only the approved EP binary copies',async()=>{
 const registry=JSON.parse(fs.readFileSync(path.join(root,'data/media-delivery-manifest.json'),'utf8'));
 const rows=registry.files.filter(row=>row.path.startsWith('assets/wave26/christmas-2026/'));
 assert.equal(rows.length,13);assert.equal(rows.filter(r=>r.mime==='audio/mpeg').length,4);assert.equal(rows.filter(r=>r.mime==='image/webp').length,9);
 for(const expected of christmasObjects){
  const row=rows.find(r=>r.path===expected.path);assert.deepEqual(row,expected);
  const bytes=fs.readFileSync(path.join(root,row.path));assert.equal(bytes.length,expected.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected.sha256);
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),expected.gitBlob);
 }
 const catalogPath='assets/wave26/catalog.js',source=fs.readFileSync(path.join(root,catalogPath),'utf8');
 const {compileMediaProjection}=await import('./media-delivery-projection.mjs');
 const plan=compileMediaProjection(new Map([[catalogPath,source]]),rows,{revision:'christmas-test'});
 assert.equal(plan.excluded.length,13);assert.equal(plan.unresolvedLocal.length,0);
 const parse=text=>JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('};')+1));
 const projected=parse(plan.writes.get(catalogPath)),original=parse(source),remote='https://media.ola-hq.com/site-media/v1/';
 assert.deepEqual(projected.tracks.filter(t=>!christmasTrack(t)),original.tracks.filter(t=>!christmasTrack(t)));
 assert.deepEqual(projected.albums.slice(1),original.albums.slice(1));
 assert.equal(projected.albums[0].art,remote+christmasTracks[0].cover);
 for(const old of christmasTracks){const actual=projected.tracks.find(t=>t.id===old.id);for(const key of ['src','songArt','songThumbnail','cover'])assert.equal(actual[key],remote+old[key]);}
});

// Exact owner-approved artwork objects, verified against the R2 public endpoint before cutover.
test('Wave26 twelve verified R2 artwork bindings preserve catalog and source bytes',async()=>{
 const expected=[{"path":"assets/wave26/covers/oui-3754d5dc2c24.webp","key":"site-media/v1/assets/wave26/covers/oui-3754d5dc2c24.webp","bytes":275706,"sha256":"6ded8e877b44b7fc228528d72c82ff32329cf04582d176836ad397f80e95365b","mime":"image/webp","gitBlob":"58a2a52cbcf9c14440ac91b1bf52a4f86ccc5c40"},{"path":"assets/wave26/covers/ai-f3069823fd70.webp","key":"site-media/v1/assets/wave26/covers/ai-f3069823fd70.webp","bytes":244840,"sha256":"c54689d7a4cae77e42b5a80224a3d8f36509209e470562cc33131b9391014d32","mime":"image/webp","gitBlob":"e79fbeac9dce1be3ae79f72d69992e79e32e134d"},{"path":"assets/wave26/covers/lore-8d837032467b.webp","key":"site-media/v1/assets/wave26/covers/lore-8d837032467b.webp","bytes":234896,"sha256":"d85ac0756e782edd454389e366b83195a97ad78fb09030a9c67f5b2fc4900616","mime":"image/webp","gitBlob":"c2d7305f2c2d15ddc6ecba1b877a6449e0e19555"},{"path":"assets/wave26/covers/too-much-lore-85ca4d49df9e.webp","key":"site-media/v1/assets/wave26/covers/too-much-lore-85ca4d49df9e.webp","bytes":227272,"sha256":"a2e55578ee50645d8d2cfa0ae31957598a95b1a89c967e6d351a16c55b5c4394","mime":"image/webp","gitBlob":"592e0af34e9bbca8aec8cbad38b8a08b54cfd687"},{"path":"assets/wave26/covers/lore-runs-deep-2a46386b3218.webp","key":"site-media/v1/assets/wave26/covers/lore-runs-deep-2a46386b3218.webp","bytes":226988,"sha256":"9dae44fc126c07c61c2089dab0cf9f3113bd8ff1e78410bde01c28989bda3393","mime":"image/webp","gitBlob":"b4e688cd4cfd4d46730f2753ef34810da4005004"},{"path":"assets/wave26/song-art/say-it-again-f03585eb-f73d48f8702f.webp","key":"site-media/v1/assets/wave26/song-art/say-it-again-f03585eb-f73d48f8702f.webp","bytes":211618,"sha256":"e5b6c13b12d6fcccbbc1db05dad4631653f0b7c3fa5764dc754b75c1e789f59d","mime":"image/webp","gitBlob":"03d522e0b9646c8485b4847124f62efde35fe806"},{"path":"assets/wave26/covers/ground-control-2718e036b627.webp","key":"site-media/v1/assets/wave26/covers/ground-control-2718e036b627.webp","bytes":200396,"sha256":"22bd4ba88d725d68893c2a281ca42d3296857dbe021ad359eebc8eb6c03ebdbe","mime":"image/webp","gitBlob":"50987ac66ec910a82b56a6496c229ea56241cb62"},{"path":"assets/wave26/song-art/i-accept-443d97e9-a0b2aa465fe5.webp","key":"site-media/v1/assets/wave26/song-art/i-accept-443d97e9-a0b2aa465fe5.webp","bytes":168748,"sha256":"71e29bcb3a3e493ab1e0f0bb55c88f88170b6ab0995ec264cb37a5db8a21de01","mime":"image/webp","gitBlob":"c1de4cd29564b5122670eee42aeeeefbc3e3c1ad"},{"path":"assets/wave26/song-art/oui-si-yes-a9d35216-f5892c5bb99e.webp","key":"site-media/v1/assets/wave26/song-art/oui-si-yes-a9d35216-f5892c5bb99e.webp","bytes":125866,"sha256":"ceceacbd71cb809174a3b1e4b8de676d5ff16ae66fd071a97711b8eb5070cf81","mime":"image/webp","gitBlob":"84dccfba0d9c3c90cd7b06199afb1257dc8f7cfa"},{"path":"assets/wave26/song-art/say-it-again-f03585eb-thumb-f73d48f8702f.webp","key":"site-media/v1/assets/wave26/song-art/say-it-again-f03585eb-thumb-f73d48f8702f.webp","bytes":4458,"sha256":"8d2b0a032fb317106402baf7299f5f966a7ff9540b04ebb62008da3f470961d5","mime":"image/webp","gitBlob":"06f1f0edce874e1b441a95c86474d877e7ceb40c"},{"path":"assets/wave26/song-art/i-accept-443d97e9-thumb-a0b2aa465fe5.webp","key":"site-media/v1/assets/wave26/song-art/i-accept-443d97e9-thumb-a0b2aa465fe5.webp","bytes":4278,"sha256":"8c7fec369b34eeb921d8dcc278b2c0b29761618d147c35b1d5a4ef52bdd88c88","mime":"image/webp","gitBlob":"2ff0b733ef9b5115335cdbee8f79400fe74cb448"},{"path":"assets/wave26/song-art/oui-si-yes-a9d35216-thumb-f5892c5bb99e.webp","key":"site-media/v1/assets/wave26/song-art/oui-si-yes-a9d35216-thumb-f5892c5bb99e.webp","bytes":3554,"sha256":"3d24961fb8bb65517bc59d2476a5c691e794eac770b075946c23046139586644","mime":"image/webp","gitBlob":"36e1febf26b2d4349c5e4ffa2198873292522096"}];
 const registry=JSON.parse(fs.readFileSync(path.join(root,'data/media-delivery-manifest.json'),'utf8'));
 const rows=expected.map(b=>{const r=registry.files.find(x=>x.path===b.path);assert.deepEqual(r,b);const bytes=fs.readFileSync(path.join(root,r.path));assert.equal(bytes.length,r.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256);assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),r.gitBlob);return r;});
 const catalogPath='assets/wave26/catalog.js',source=fs.readFileSync(path.join(root,catalogPath),'utf8');
 const {compileMediaProjection}=await import('./media-delivery-projection.mjs');
 const plan=compileMediaProjection(new Map([[catalogPath,source]]),rows,{revision:'wave26-art-cutover-test'});
 assert.equal(plan.excluded.length,12);assert.equal(plan.unresolvedLocal.length,0);
 const parse=text=>JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('};')+1));
 const original=parse(source),projected=parse(plan.writes.get(catalogPath));
 const remote=new Map(rows.map(r=>[r.path,'https://media.ola-hq.com/'+r.key]));
 const projectedExpected=JSON.parse(JSON.stringify(original,(key,value)=>['art','cover','songArt','songThumbnail'].includes(key)&&remote.has(value)?remote.get(value):value));
 assert.deepEqual(projected,projectedExpected);
 for(const r of rows)assert.ok(plan.writes.get(catalogPath).includes('https://media.ola-hq.com/'+r.key),r.path);
});
