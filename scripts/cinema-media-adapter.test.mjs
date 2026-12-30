import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileMediaProjection} from './media-delivery-projection.mjs';
import {MEDIA_ORIGIN} from '../assets/shared/media-delivery-core.js';
const CIN='la-ola-cinema-club/',B='blockbuster-wave/';
const imagePath=B+'blockbuster-wave-100-art/51.webp',thumbPath=B+'blockbuster-wave-thumbs/cinema2025-51.jpg',recapPath=CIN+'assets/recaps/example.jpg',posterPath=CIN+'assets/screenings/example.jpg';
const row=path=>({path,key:'site-media/v1/'+path,bytes:10,sha256:'a'.repeat(64),mime:path.endsWith('.webp')?'image/webp':'image/jpeg',gitBlob:'b'.repeat(40)});
const image='../'+imagePath,thumb='../'+thumbPath,recap='assets/recaps/example.jpg',poster='assets/screenings/example.jpg';
const J=JSON.stringify;
const revision='exact-proof';
test('all real document-root artwork consumers are projected, logical IDs/provenance retained, cache pins updated',()=>{
 const files=new Map([
  [CIN+'data/films.json',J([{id:'cinema2025-51',image,thumbnail:thumb,review:'unchanged text',sourceSHA:'unchanged'}])],
  [CIN+'data/archives.json',J([{id:'archive-1',image,thumbnail:thumb}])],
  [CIN+'data/artwork.json',J({films:{'cinema2025-51':{id:'cinema2025-51',image,thumbnail:thumb,revision:'rev',previousRevisions:[{artwork:{image,thumbnail:thumb,source:'historic'}}]}},features:{key:{image,thumbnail:thumb}}})],
  [CIN+'data/recaps-2026.json',J({sourceFilmSHA256:'x',quarters:[{gallery:[recap]}]})],
  [CIN+'data/recaps-history.json',J({sourceFilmSHA256:'y',editions:[{gallery:[recap]}]})],
  [CIN+'data/recaps-snapshots/2026-11-27.json',J({sourceFilmSHA256:'z',quarters:[{gallery:[recap]}]})],
  [CIN+'data/recaps-snapshots/history-2026-11-27.json',J({sourceFilmSHA256:'w',editions:[{gallery:[recap]}]})],
  [CIN+'data/screenings.json',J({items:[{id:'clip',src:'assets/screenings/example.mp4',poster}]})],
  [B+'blockbuster-wave-complete-gallery.html','<script type="application/json" id="data">'+J([{id:'cinema2025-51',image:imagePath.slice(B.length),thumbnail:thumbPath.slice(B.length),title:'<film>'}])+'</script><script type="application/json" id="archives">'+J([{image:imagePath.slice(B.length),thumbnail:thumbPath.slice(B.length)}])+'</script><script>location.replace("../la-ola-cinema-club/reviews/");</script>'],
  ['tools.js','const blockbusterTop5='+J([{id:'cinema2025-51',score:5,thumb:thumbPath.slice(B.length)}])+';\n'+"function f(){img.src='blockbuster-wave/'+movie.thumb;}"],
  ['tools.html','<script src="tools.js?v=old"></script>'],
  [CIN+'assets/club.js',"const x=load('data/films.json'); const y=load('data/artwork.json?v=old');"],
  [CIN+'assets/stats.js',"const x=read('data/archives.json')"],
  [CIN+'assets/cinema-mascot.js',"const x=fetch(new URL('data/films.json',base));"],
  [CIN+'assets/genre-page.js',"const x=fetch(new URL('data/films.json',base));"],
  [CIN+'assets/journal-comparison.js',"const x=fetch(new URL('data/films.json?v=old',base));"],
  [CIN+'index.html','<script type="module" src="assets/club.js?v=old"></script>']
 ]);
 const plan=compileMediaProjection(files,[imagePath,thumbPath,recapPath,posterPath].map(row),{revision});
 assert.deepEqual(plan.excluded.map(x=>x.path).sort(),[imagePath,thumbPath,recapPath,posterPath].sort());assert.equal(plan.unresolvedLocal.length,0);
 const output=path=>plan.writes.get(path)||files.get(path);
 const f=JSON.parse(output(CIN+'data/films.json'))[0];assert.equal(f.image,MEDIA_ORIGIN+imagePath);assert.equal(f.thumbnail,MEDIA_ORIGIN+thumbPath);assert.equal(f.id,'cinema2025-51');assert.equal(f.review,'unchanged text');assert.equal(f.sourceSHA,'unchanged');
 const a=JSON.parse(output(CIN+'data/artwork.json'));assert.equal(a.films['cinema2025-51'].revision,'rev');assert.equal(a.films['cinema2025-51'].previousRevisions[0].artwork.source,'historic');assert.equal(a.films['cinema2025-51'].previousRevisions[0].artwork.image,MEDIA_ORIGIN+imagePath);assert.equal(a.features.key.thumbnail,MEDIA_ORIGIN+thumbPath);
 for(const p of ['recaps-2026.json','recaps-history.json','recaps-snapshots/2026-11-27.json','recaps-snapshots/history-2026-11-27.json']){const d=JSON.parse(output(CIN+'data/'+p));assert.equal((d.quarters||d.editions)[0].gallery[0],MEDIA_ORIGIN+recapPath);assert.match(d.sourceFilmSHA256,/^[xyzw]$/);}
 assert.equal(JSON.parse(output(CIN+'data/screenings.json')).items[0].poster,MEDIA_ORIGIN+posterPath);
 const legacy=output(B+'blockbuster-wave-complete-gallery.html');
 const data=JSON.parse(legacy.match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1]);assert.equal(data[0].image,MEDIA_ORIGIN+imagePath);assert.equal(data[0].title,'<film>');assert.match(legacy,/location\.replace/);
 assert.match(output('tools.js'),/new URL\(movie.thumb,new URL\('blockbuster-wave\/',document.baseURI\)\)\.href/);
 const ranking=JSON.parse(output('tools.js').match(/const blockbusterTop5=(\[[^\n]+\]);/)[1]);assert.equal(ranking[0].thumb,MEDIA_ORIGIN+thumbPath);assert.equal(ranking[0].score,5);
 for(const p of ['tools.html',CIN+'index.html',...['club.js','stats.js','cinema-mascot.js','genre-page.js','journal-comparison.js'].map(n=>CIN+'assets/'+n)])assert.match(output(p),/v=exact-proof/);
 assert.equal(plan.downloads.size,0);
});
test('new unreviewed Cinema-root consumer retains the binary and never rewrites an unknown field',()=>{
 const files=new Map([[CIN+'data/films.json',J([{image,unknownField:image}])]]);
 const p=compileMediaProjection(files,[row(imagePath)],{revision});
 assert.deepEqual(p.excluded,[]);assert.deepEqual(p.unresolvedLocal,[imagePath]);assert.equal(p.writes.get(CIN+'data/films.json'),undefined);
});
test('unreviewed introduction and living-world dynamic consumers are retained',()=>{
 const future=CIN+'assets/introductions/clip.jpg',banner=CIN+'assets/living-world/banner.jpg';
 const files=new Map([[CIN+'index.html','<img src="assets/introductions/clip.jpg"><img src="assets/living-world/banner.jpg">'],[CIN+'data/club-introduction.json',J({items:[{poster:'assets/introductions/clip.jpg'}]})],[CIN+'assets/living-world.js',"let source='assets/living-world/banner.jpg';"]]);
 const p=compileMediaProjection(files,[row(future),row(banner)],{revision});
 assert.deepEqual(p.excluded,[]);assert.deepEqual(p.unresolvedLocal.sort(),[future,banner].sort());
});
