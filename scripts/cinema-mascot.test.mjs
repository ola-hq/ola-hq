import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {mascotBreakOffset,mascotTiming,hasUpcomingDuneShow,upcomingElfShows,viewingReels} from '../la-ola-cinema-club/assets/cinema-mascot.js';

test('Pip takes one variable 20-second break in each active minute',()=>{
  assert.deepEqual(mascotTiming,{first:5000,visible:40000,quiet:20000,interval:60000});
  const starts = [0, .5, .99999].map(mascotBreakOffset);
  assert.deepEqual(starts,[8000,20000,31999]);
  for(const start of starts){
    const tail = mascotTiming.visible-start;
    assert.ok(tail>=8000);
    assert.equal(start+tail,40000);
    assert.equal(start+mascotTiming.quiet+tail,60000);
  }
});
test('the Dune secret expires at December 20 Pacific showtime',()=>{
  const showtime=Date.parse('2026-12-20T19:00:00-08:00');
  assert.equal(hasUpcomingDuneShow(showtime-1),true);
  assert.equal(hasUpcomingDuneShow(showtime),false);
});
test('the two Elf ticket links expire independently at Pacific showtime',()=>{
  const at = value => upcomingElfShows(Date.parse(value)).map(([,url])=>new URL(url).pathname);
  assert.deepEqual(at('2026-12-12T13:59:59-08:00'),['/purchase/5156','/purchase/5157']);
  assert.deepEqual(at('2026-12-12T14:00:00-08:00'),['/purchase/5157']);
  assert.deepEqual(at('2026-12-13T14:00:00-08:00'),[]);
});
test('the viewing room uses authorized reviews and verified watched dates',()=>{
  const ledger = JSON.parse(readFileSync(new URL('../la-ola-cinema-club/data/films.json',import.meta.url)));
  const latest = viewingReels(ledger);
  assert.ok(latest.length>1);
  assert.ok(latest.every(x=>x.reviewPublication.status==='owner-authorized-website'));
  const valid={...latest[0],dates:{watched:{value:'2026-12-01',verified:true}}};
  assert.deepEqual(viewingReels([{...valid,dates:{watched:{value:'2026-12-10',verified:true,kind:'reservation'}}},valid]),[valid]);
});
test('only the Cinema home and Elf review load the scoped script',()=>{
  for (const page of ['index.html','films/elf-cinema2025-284/index.html']) {
    const html=readFileSync(new URL('../la-ola-cinema-club/'+page,import.meta.url),'utf8');
    assert.equal((html.match(/cinema-mascot\.js/g)??[]).length,1);
    assert.doesNotMatch(html,/veezi\.com/);
  }
});

test('public role wording leaves original film data, scores, and film credits intact',async()=>{
  const {cpSync,mkdirSync,mkdtempSync,rmSync} = await import('node:fs');
  const {join,dirname} = await import('node:path');
  const {tmpdir} = await import('node:os');
  const {projectCinemaVoices} = await import('./public-cinema-voices.mjs');
  const dir=mkdtempSync(join(tmpdir(),'cinema-voices-test-'));
  try{
    const files=['data/films.json','films/the-knife-cinema2025-209/index.html','films/behemoth-club-behemoth/index.html'];
    for(const file of files){
      const dest=join(dir,'la-ola-cinema-club',file);mkdirSync(dirname(dest),{recursive:true});
      cpSync(new URL('../la-ola-cinema-club/'+file,import.meta.url),dest);
    }
    const data=join(dir,'la-ola-cinema-club',files[0]);
    const before=readFileSync(data,'utf8');
    projectCinemaVoices(dir);
    const after=readFileSync(data,'utf8');
    const scores=json=>JSON.parse(json).map(({id,brain,heart,clubScore})=>[id,brain,heart,clubScore]);
    assert.deepEqual(scores(after),scores(before));
    assert.match(before,/Brianna pointed out/);
    assert.match(after,/The Brain pointed out/);
    assert.doesNotMatch(after,/Brianna|For Jonathan/);
    assert.match(after,/Jonathan Majors/);
    for(const file of files.slice(1))assert.doesNotMatch(readFileSync(join(dir,'la-ola-cinema-club',file),'utf8'),/Brianna|For Jonathan/);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
