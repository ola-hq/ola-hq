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
