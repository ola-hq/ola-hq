import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='la-ola-cinema-club/',read=p=>readFileSync(root+p,'utf8');
const intro=JSON.parse(read('data/club-introduction.json')),item=intro.items[0];
test('Cinema introduction binds the exact approved seventeen-second portrait film',()=>{
 assert.equal(intro.items.length,1);assert.equal(item.id,'club-introduction');
 assert.equal(item.duration,17);assert.deepEqual(item.dimensions,[720,1280]);assert.equal(item.silent,false);
 assert.equal(createHash('sha256').update(readFileSync(root+item.src)).digest('hex'),'f07b78aa23688e393edfd85b14265ceda4e547ef2a71e77b0a6ee91ba923bc91');
 assert.equal(item.sha256,'f07b78aa23688e393edfd85b14265ceda4e547ef2a71e77b0a6ee91ba923bc91');
 assert.equal(createHash('sha256').update(readFileSync(root+item.poster)).digest('hex'),item.posterSha256);
 assert.deepEqual(intro.programme.introduction,[item.id]);
});
test('Home and About offer playback on demand with an accessible text and file fallback',()=>{
 const home=read('index.html'),about=read('about/index.html');
 for(const page of [home,about]){assert.equal(page.split('data-screening-id="club-introduction"').length-1,1);assert.ok(page.includes('Watch our introduction · 17 sec'));assert.ok(!page.includes('<video'));assert.ok(page.includes('assets/club.js?v=20261206-134'));}
 assert.ok(about.includes('id="club-introduction"'));assert.ok(about.includes('download="La-Ola-Cinema-Club-Introduction.mp4"'));assert.ok(about.includes('Read the introduction text'));assert.ok(about.includes('Club 9.5/10'));
});
test('the current introduction shares the existing room owner without altering the archive or playback lifecycle',()=>{
 const js=read('assets/screenings.js');assert.ok(js.includes("id==='club-introduction'?introduction():catalog()"));assert.equal(js.split('new CinemaScreeningViewer()').length-1,1);assert.ok(js.includes('if(request!==openRequest)return'));
 // Card gestures evolve independently; freeze the archive and clip lifecycle, normalizing only its adapter import pin.
 for(const path of ['data/screenings.json','assets/cinema-screening-viewer.js','assets/cinema-trackpad.js'])assert.equal(read(path).replace('./cinema-card-viewer.js?v=20261206-135','./cinema-card-viewer.js?v=20261201-104'),execFileSync('git',['show','a4b9abcfbff500fbfc96f719b2b7478ebcdafe46:'+root+path],{encoding:'utf8'}));
 assert.equal(JSON.parse(read('data/screenings.json')).items.length,20);
});
