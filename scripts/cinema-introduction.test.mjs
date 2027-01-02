import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='la-ola-cinema-club/',read=p=>readFileSync(root+p,'utf8');
const intro=JSON.parse(read('data/club-introduction.json')),item=intro.items[0];
test('Cinema introduction binds the exact owner-corrected twenty-second portrait teaser',()=>{
 assert.equal(intro.items.length,1);assert.equal(item.id,'club-introduction');
 assert.equal(item.duration,20.3079);assert.deepEqual(item.dimensions,[720,1280]);assert.equal(item.silent,false);
 assert.equal(createHash('sha256').update(readFileSync(root+item.src)).digest('hex'),'b4164c156cbea37589a215e1ab2efc56ae800d4f87b2276e01bc754e6a6ef899');
 assert.equal(item.sha256,'b4164c156cbea37589a215e1ab2efc56ae800d4f87b2276e01bc754e6a6ef899');
 assert.equal(item.sourceSha256,'596f6e43b593c9b1f8df6875db54e8a60c282a16b315a6c1c22ce5e6e0063903');assert.equal(item.durationLabel,'0:20');
 assert.equal(createHash('sha256').update(readFileSync(root+item.poster)).digest('hex'),item.posterSha256);
 assert.deepEqual(intro.programme.introduction,[item.id]);
});
test('Home links to About; only About plays the named introduction',()=>{
 const home=read('index.html'),about=read('about/index.html');
 assert.match(home,/href="about\/#club-introduction"/);
 assert.doesNotMatch(home,/data-screening-id="club-introduction"/);
 assert.equal(about.split('data-screening-id="club-introduction"').length-1,1);
 for(const page of [home,about]){assert.ok(page.includes('Watch our introduction · 20 sec'));assert.ok(!page.includes('<video'));assert.ok(page.includes('assets/club.js?v=20261213-voices1'));}
 assert.ok(about.includes('id="club-introduction"'));assert.ok(about.includes('download="La-Ola-Cinema-Club-Introduction.mp4"'));assert.ok(about.includes('Read the introduction text'));assert.ok(about.includes('Club 9.5/10'));
});
test('the current introduction shares the existing room owner without altering the archive or playback lifecycle',()=>{
 const js=read('assets/screenings.js');assert.ok(js.includes("id==='club-introduction'?introduction():catalog()"));assert.equal(js.split('new CinemaScreeningViewer()').length-1,1);assert.ok(js.includes('if(request!==openRequest)return'));
 // Card gestures evolve independently; freeze the archive and clip lifecycle, normalizing only its adapter import pin.
 for(const path of ['data/screenings.json','assets/cinema-screening-viewer.js','assets/cinema-trackpad.js'])assert.equal(read(path).replace('./cinema-card-viewer.js?v=20261206-135','./cinema-card-viewer.js?v=20261201-104'),execFileSync('git',['show','a4b9abcfbff500fbfc96f719b2b7478ebcdafe46:'+root+path],{encoding:'utf8'}));
 assert.equal(JSON.parse(read('data/screenings.json')).items.length,20);
});
