import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {mascotTiming,upcomingElfShows,viewingReels} from '../la-ola-cinema-club/assets/cinema-mascot.js';

test('mascot intro, quiet period, and recurring visits are independent',()=>{
  assert.deepEqual(mascotTiming,{first:5000,introVisible:2000,quiet:180000,visible:5000,interval:60000});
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
