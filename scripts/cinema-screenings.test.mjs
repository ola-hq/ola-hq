import{createHash}from'node:crypto';
import{execFileSync}from'node:child_process';
import{test}from'node:test';import assert from'node:assert/strict';import{readFileSync,existsSync,statSync}from'node:fs';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8'),catalog=JSON.parse(read('la-ola-cinema-club/data/screenings.json')),films=JSON.parse(read('la-ola-cinema-club/data/films.json'));
test('Cinema screenings use twenty distinct archive edits and animations and real existing review companions',()=>{
 assert.equal(catalog.items.length,20);assert.equal(new Set(catalog.items.map(x=>x.id)).size,20);assert.ok(catalog.notice.includes('AI-assisted'));assert.ok(catalog.notice.includes('Earlier names'));
 for(const item of catalog.items){assert.equal(item.era,'La Ola Cinema Club archive');assert.equal(item.aiAssisted,true);for(const key of['src','poster']){assert.ok(item[key].startsWith('assets/screenings/'));assert.ok(existsSync(new URL('la-ola-cinema-club/'+item[key],root)));}assert.ok(statSync(new URL('la-ola-cinema-club/'+item.src,root)).size<12_000_000);assert.ok(!item.src.includes('youtube'));if(item.filmID){const f=films.find(x=>x.id===item.filmID);assert.ok(f);assert.equal(item.title,f.title);assert.equal(item.companion,'films/'+f.slug+'/?details=1');}}
 assert.equal(catalog.items.filter(x=>x.filmID).length,18);assert.equal(catalog.items.filter(x=>x.kind==='Review edit').length,9);assert.equal(catalog.items.filter(x=>x.kind==='Poster animation').length,9);assert.equal(catalog.items.filter(x=>x.kind==='Brand experiment').length,2);
});
test('screening room keeps playback on demand and uses the existing physical room with independent playback and cleanup',()=>{
 const js=read('la-ola-cinema-club/assets/screenings.js'),viewer=read('la-ola-cinema-club/assets/cinema-screening-viewer.js'),html=read('la-ola-cinema-club/screenings/index.html');assert.ok(!html.includes('<video'));assert.ok(viewer.includes("this.video.preload='none'"));assert.ok(viewer.includes('extends CinemaCardViewer'));assert.ok(viewer.includes("this.seek.setAttribute('aria-label','Playback position')"));assert.ok(viewer.includes('video.playsInline=true'));assert.ok(viewer.includes("video.removeAttribute('src')"));assert.ok(viewer.includes("dialog.addEventListener('close'"));assert.ok(!js.includes('iframe'));assert.ok(read('la-ola-cinema-club/index.html').includes('Enter the screening room'));assert.ok(html.includes('Original AI-assisted La Ola Cinema Club edits and animations'));assert.ok(html.includes('la-ola-cinema-club/screenings/'));
});

test('one published video and one programme position per film, with no identical media',()=>{
 const ids=Object.values(catalog.programme).flat();assert.equal(ids.length,catalog.items.length);assert.equal(new Set(ids).size,ids.length);assert.deepEqual(new Set(ids),new Set(catalog.items.map(x=>x.id)));
 const hashes=catalog.items.map(x=>createHash('sha256').update(readFileSync(new URL('la-ola-cinema-club/'+x.src,root))).digest('hex'));assert.equal(new Set(hashes).size,hashes.length,'identical video bytes must not appear twice');
 const films=catalog.items.filter(x=>x.filmID).map(x=>x.filmID+':'+x.kind);assert.equal(new Set(films).size,films.length,'one clip per movie and format');
 const html=read('la-ola-cinema-club/screenings/index.html');for(const id of ids)assert.equal(html.split('data-screening-id="'+id+'"').length-1,1,'each short appears once: '+id);
 execFileSync(process.execPath,[new URL('scripts/build-cinema-screenings.mjs',root).pathname,'--check']);
});
