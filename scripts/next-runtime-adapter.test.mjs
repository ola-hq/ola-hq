import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileMediaProjection} from './media-delivery-projection.mjs';
import {MEDIA_ORIGIN} from '../assets/shared/media-delivery-core.js';
const root=new URL('../',import.meta.url);
const exactPaths = [
  "our-polaroid-project/assets/intro/approved-opening80-3072.mp4",
  "our-polaroid-project/assets/intro/approved-opening80-2560.mp4",
  "our-polaroid-project/assets/intro/approved-opening80-poster.jpg",
  "la-ola-cinema-club/assets/living-world/ocean-desktop.mp4",
  "la-ola-cinema-club/assets/living-world/ocean-mobile.mp4",
  "la-ola-cinema-club/assets/living-world/ocean-desktop.jpg",
  "la-ola-cinema-club/assets/living-world/ocean-mobile.jpg",
  "la-ola-cinema-club/assets/la-ola-wave-banner-v3.webp"
];
const rows=JSON.parse(readFileSync(new URL('data/media-delivery-manifest.json',root),'utf8')).files.filter(row=>exactPaths.includes(row.path));
assert.equal(rows.length,exactPaths.length);
const intro='our-polaroid-project/intro.js',cinema='la-ola-cinema-club/assets/living-world.js',ip='our-polaroid-project/index.html',cp='la-ola-cinema-club/index.html';
const data=()=>new Map([intro,cinema,ip,cp].map(p=>[p,readFileSync(new URL(p,root),'utf8')]));
const revision='exact-runtime-8';
test('actual public runtime source: all eight exact variants resolve, CORS precedes assignment, revision pins match',()=>{
 const files=data(),p=compileMediaProjection(files,rows,{revision});
 assert.deepEqual(p.excluded.map(r=>r.path).sort(),rows.map(r=>r.path).sort());assert.equal(p.unresolvedLocal.length,0);
 const introOut=p.writes.get(intro),cinemaOut=p.writes.get(cinema);
 for(const row of rows)assert((row.path.startsWith('our-polaroid-project/')?introOut:cinemaOut).includes(MEDIA_ORIGIN+row.path));
 assert(introOut.indexOf("video.crossOrigin='anonymous'")<introOut.indexOf('video.src=new URL'));
 assert(cinemaOut.indexOf("video.crossOrigin='anonymous'")<cinemaOut.indexOf('video.poster=new URL'));
 assert(cinemaOut.indexOf("still.crossOrigin='anonymous'")<cinemaOut.indexOf('still.src=new URL'));
 assert(cinemaOut.indexOf("scene.crossOrigin='anonymous'")<cinemaOut.indexOf('scene.poster=new URL'));
 assert.match(introOut,/matchMedia\('\(max-width:700px\)'\)\.matches\?"https:/);
 assert.match(cinemaOut,/source=new URL\(variant==='mobile'\?"https:/);
 assert.match(cinemaOut,/still\.src=new URL\(originalWallpaper\?"https:/);
 assert.match(cinemaOut,/scene\.poster=new URL\(innerWidth<=700\?"https:/);
 assert.match(p.writes.get(ip),/intro\.js\?v=exact-runtime-8/);
 assert.match(p.writes.get(cp),/living-world\.js\?v=exact-runtime-8/);
 assert.equal(p.downloads.size,0);
});
test('no approved bindings never rewrites runtime media URLs',()=>{
 const files=data(),p=compileMediaProjection(files,[],{revision});
 for(const path of [intro,cinema])assert.equal(p.writes.get(path)||files.get(path),files.get(path));
 assert.equal(p.excluded.length,0);
});
test('selective bindings maintain local fallback variants and do not widen scope',()=>{
 const files=data(),chosen=rows.filter(r=>r.path.endsWith('ocean-desktop.mp4')||r.path.endsWith('approved-opening80-2560.mp4'));
 const p=compileMediaProjection(files,chosen,{revision});
 assert.deepEqual(p.excluded.map(r=>r.path).sort(),chosen.map(r=>r.path).sort());
 assert.match(p.writes.get(intro),/assets\/intro\/approved-opening80-3072\.mp4/);assert.match(p.writes.get(cinema),/assets\/living-world\/ocean-mobile\.mp4/);
 assert(!p.writes.get(intro).includes(MEDIA_ORIGIN+'our-polaroid-project/assets/intro/approved-opening80-3072.mp4'));
 assert(!p.writes.get(cinema).includes(MEDIA_ORIGIN+'la-ola-cinema-club/assets/living-world/ocean-mobile.mp4'));
});
test('future unreviewed runtime change fails closed rather than silently omitting binary',()=>{
 const files=data(),src=files.get(cinema);files.set(cinema,src.replace("source=new URL('assets/living-world/ocean-'+variant+'.mp4',base).href;","source=new URL('assets/living-world/ocean-'+variant+'.mp4',base).toString();"));
 assert.throws(()=>compileMediaProjection(files,rows,{revision}),/Unreviewed runtime media consumer.*responsive motion source/);
});
test('a newly recognized unresolved literal in another consumer retains affected binary',()=>{
 const files=data(),row=rows.find(r=>r.path.endsWith('approved-opening80-3072.mp4'));files.set('our-polaroid-project/unreviewed.js',"const path='assets/intro/approved-opening80-3072.mp4';");
 const p=compileMediaProjection(files,rows,{revision});
 assert(!p.excluded.some(r=>r.path===row.path));assert(p.unresolvedLocal.includes(row.path));assert(p.writes.get(intro).includes('assets/intro/approved-opening80-3072.mp4'));
});
