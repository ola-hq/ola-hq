import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const read=p=>readFileSync('la-ola-cinema-club/'+p),json=p=>JSON.parse(read(p)),hash=s=>createHash('sha256').update(s).digest('hex');
const base='239812f777dc4404c1f080440f9490775775e796',old=p=>JSON.parse(execFileSync('git',['show',base+':la-ola-cinema-club/'+p])),films=json('data/films.json'),art=json('data/artwork.json');
const approved=[{"id": "club-november-1963", "body": "622329cf813c9040391cca9dfcc49d6b92b779e0bebdb9ac2de25b9c0bd84b41", "art": "6fab676aec000fe3c562b9ef19299dab4f55a3cd184da4f5d53ac3c3327b3425", "scores": [3, 3.25, 6.25], "date": "2026-12-06"}, {"id": "club-above-the-below", "body": "9eefa87bde0caa35d64b3e19384fdf8dca33dae47466c0342ee698785fbece37", "art": "ffdcedc37e7e1fa18a905d7255382f6e4bda81e82a17006b709cdfba07d69b64", "scores": [2, 3, 5], "date": "2026-12-08"}, {"id": "club-the-gallerist", "body": "b1a7246ee7f4ed0107d4bb93ca876ca52c928206bfafa29cfeacc19e2e46f484", "art": "0c3f6595f9d26b2e2bfbf0829432b3cd5b0579e3ba1ccba87afcc7bfbdbd89d7", "scores": [3.5, 4, 7.5], "date": "2026-12-08"}, {"id": "club-josephine", "body": "f7ca4b6560f580b5cbf3c78d8bed359c26598c1c9b218ca0b25e657860e089a2", "art": "3ca921c4b1ffa31ad13c4a530019e2efb425e0c8870f994c67ad09dd65dca9a9", "scores": [3.5, 4.25, 7.75], "date": "2026-12-09"}, {"id": "club-the-holiday", "body": "b4d9a7ad2ca32a6b324aa721fa08483ce3f06d5c7bfb150455851c1704e4bcc3", "art": "c44ae7002dcaa924341a45820596e2e3040a69f3b2ca4fdb3f528512868396f1", "scores": [3.5, 4, 7.5], "date": "2026-12-11"}];
test('five approved December reviews append without changing any existing review or artwork',()=>{
 assert.equal(films.length,243);assert.deepEqual(films.slice(0,238),old('data/films.json'));
 assert.deepEqual(films.slice(238).map(f=>f.id),approved.map(f=>f.id));
 for(const [id,a]of Object.entries(old('data/artwork.json').films))assert.deepEqual(art.films[id],a);
 for(const expected of approved){const f=films.find(f=>f.id===expected.id),a=art.films[f.id],page=read('films/'+f.slug+'/index.html').toString();assert.equal(hash(f.review),expected.body);assert.equal(hash(read(a.image)),expected.art);assert.equal(a.sha256,expected.art);assert.deepEqual(a.dimensions,[1000,1500]);assert.deepEqual([f.brain,f.heart,f.clubScore],expected.scores);assert.equal(f.dates.watched.value,expected.date);assert.equal(a.masterTransferStatus.startsWith('Pending'),true);assert.ok(page.includes(f.image));assert.ok(page.includes('data-film-id="'+f.id+'"'));assert.ok(!page.includes('Behemoth'));for(const p of f.review.split('\n\n')){const esc=p.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;');assert.ok(page.includes('<p>'+esc+'</p>'),f.id);}}
});
test('viewing limitations and source provenance remain explicit, with no new outside ratings',()=>{
 const n=films.find(f=>f.id==='club-november-1963'),j=films.find(f=>f.id==='club-josephine'),h=films.find(f=>f.id==='club-the-holiday');
 assert.equal(n.dates.watched.independentlyVerified,false);assert.match(JSON.stringify(n),/recollection/i);assert.match(j.review,/5–10|five to ten|five or ten|5.to.10/i);assert.equal(h.year,2006);assert.equal(h.genre,'Romance');assert.equal(h.secondaryGenre,'Comedy');
 const outside=json('data/external-ratings.json');assert.deepEqual(outside.films,old('data/external-ratings.json').films);assert.equal(outside.coverage.collection,243);for(const f of approved)assert.ok(!outside.films[f.id]);
});
test('live journal adds five while frozen recap artwork and all earlier chapters stay exact',()=>{
 const now=json('data/recaps-2026.json'),before=old('data/recaps-2026.json'),history=json('data/recaps-history.json');assert.deepEqual(now.quarters.slice(0,3),before.quarters.slice(0,3));assert.deepEqual(now.quarters[3].gallery,before.quarters[3].gallery);assert.equal(now.quarters[3].count,25);assert.deepEqual(now.quarters[3].filmIDs.slice(-5),approved.map(f=>f.id));assert.equal(history.coverage['2026'].verifiedYearReviews,103);
 for(const name of ['recaps-2026.json','recaps-history.json'])assert.equal(json('data/'+name).sourceFilmSHA256,hash(read('data/films.json')));
});

test('live Q4 lowest highlights match its current scores, including Above the Below',()=>{const q=json('data/recaps-2026.json').quarters[3],s=read('recaps/index.html').toString().split('<section class="quarter-panel" id="2026-q4"')[1].split('Lowest-rated films · Club /10')[1].split('chapter-differences')[0];assert.deepEqual([...s.matchAll(/href="\.\.\/films\/([^"/]+)\//g)].map(m=>m[1]),q.bottom.map(id=>films.find(f=>f.id===id).slug));assert.deepEqual(q.bottom,['club-heart-of-the-beast','club-above-the-below','club-godzilla-minus-zero']);});
