import{test}from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{execFileSync}from'node:child_process';import{usableRating,comparisonURL,checkedDate}from'../la-ola-cinema-club/assets/rating-comparison.js';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
test('outside snapshots preserve source-specific scales, verified film identities and population counts',()=>{const d=JSON.parse(read('la-ola-cinema-club/data/external-ratings.json')),films=JSON.parse(read('la-ola-cinema-club/data/films.json'));assert.equal(d.coverage.collection,246);assert.equal(d.coverage.withRatings,242);assert.equal(Object.keys(d.films).length,242);assert.ok(!d.films['cinema2025-258']);for(const[id,e]of Object.entries(d.films)){assert.ok(films.some(f=>f.id===id));assert.equal(e.identityConfirmed,true);assert.equal(typeof e.clubScore,'undefined','outside snapshots must not freeze or replace the Club score');for(const[key,r]of Object.entries(e.ratings))assert.ok(usableRating(key,r),id+' '+key);}execFileSync(process.execPath,[new URL('scripts/build-cinema-rating-comparison.mjs',root).pathname,'--check']);});
test('comparison guards reject unsafe links, wrong-source rows, missing scores and invalid ranges without erasing genuine zeroes',()=>{const valid={url:'https://www.rottentomatoes.com/m/example',value:0,count:12,checkedAt:'2026-12-01T02:00:00Z'};assert.equal(usableRating('rtCritics',valid),true);for(const value of[-1,101,null,'88',NaN])assert.equal(usableRating('rtCritics',{...valid,value}),false);assert.equal(usableRating('letterboxd',valid),false);assert.equal(usableRating('invented',valid),false);assert.equal(usableRating('rtAudience',{...valid,checkedAt:'unknown'}),false);for(const link of['javascript:alert(1)','http://letterboxd.com/film/example/','https://attacker.test/','https://user:secret@letterboxd.com/film/example/'])assert.equal(comparisonURL(link),null);assert.equal(checkedDate('2026-12-01T02:00:00Z'),'Nov 30, 2026');});

test('common /10 display rescales averages and approval without changing saved snapshots',async()=>{const{scoreOutOfTen,nativeScore,scoreExplanation}=await import('../la-ola-cinema-club/assets/rating-comparison.js');assert.equal(scoreOutOfTen('letterboxd',3.75),7.5);assert.equal(scoreOutOfTen('letterboxd',3.73),7.46);assert.equal(scoreOutOfTen('rtAudience',95),9.5);assert.equal(scoreOutOfTen('rtCritics',88),8.8);assert.equal(scoreOutOfTen('metacritic',73),7.3);assert.equal(scoreOutOfTen('rtCritics',0),0);assert.equal(scoreOutOfTen('letterboxd',5),10);for(const value of[-1,101,null,NaN])assert.equal(scoreOutOfTen('rtCritics',value),null);assert.equal(nativeScore('rtCritics',88),'88%');assert.equal(nativeScore('letterboxd',3.73),'3.73/5');assert.match(scoreExplanation('rtCritics',88),/positive critic reviews/);assert.match(scoreExplanation('rtAudience',95),/not their average rating/);});

test('comparison chart ranks only usable snapshots, preserves genuine zero and source order, without hiding individual source methods',async()=>{
 const {comparisonScores}=await import('../la-ola-cinema-club/assets/rating-comparison.js');
 const film={clubScore:7.75},entry={ratings:{letterboxd:{value:3.07,url:'https://letterboxd.com/film/example/',checkedAt:'2026-12-01'},rtAudience:{value:87,url:'https://www.rottentomatoes.com/m/example',checkedAt:'2026-12-01'},rtCritics:{value:0,url:'https://www.rottentomatoes.com/m/example',checkedAt:'2026-12-01'},metacritic:{value:99,url:'https://invalid.test/',checkedAt:'2026-12-01'}}};
 const before=JSON.stringify(entry);
 assert.deepEqual(comparisonScores(film,entry).map(x=>[x.key,x.score]),[['rtAudience',8.7],['club',7.75],['letterboxd',6.14],['rtCritics',0]]);
 assert.deepEqual(comparisonScores(film,entry,'source').map(x=>x.key),['club','letterboxd','rtAudience','rtCritics']);
 assert.equal(comparisonScores(null,null).length,0);assert.equal(comparisonScores({clubScore:null},null).length,0);
 assert.equal(JSON.stringify(entry),before);
});


test('group indices use only their own valid sources, equal weight, explicit missing coverage and Club differences',async()=>{
 const{groupComparison}=await import('../la-ola-cinema-club/assets/rating-comparison.js');
 const row=(value,url)=>({value,url,checkedAt:'2026-12-01'}),entry={ratings:{letterboxd:row(3.5,'https://letterboxd.com/film/example/'),rtAudience:row(90,'https://www.rottentomatoes.com/m/example'),rtCritics:row(40,'https://www.rottentomatoes.com/m/example'),metacritic:row(60,'https://www.metacritic.com/movie/example/')}};
 const before=JSON.stringify(entry);
 assert.deepEqual(groupComparison({clubScore:8},entry,'Audience'),{group:'Audience',index:8,sources:['letterboxd','rtAudience'],available:2,total:2,difference:0,relation:'equal'});
 assert.equal(groupComparison({clubScore:8},entry,'Critics').index,5);
 assert.equal(groupComparison({clubScore:8},entry,'Critics').relation,'above');
 assert.equal(groupComparison({clubScore:4},entry,'Critics').difference,-1);
 entry.ratings.rtCritics.value=0;entry.ratings.metacritic.url='https://invalid.test/';
 const partial=groupComparison({clubScore:8},entry,'Critics');assert.equal(partial.index,0);assert.equal(partial.available,1);assert.equal(partial.total,2);
 assert.equal(groupComparison({clubScore:8},null,'Audience').index,null);
 assert.equal(groupComparison(null,entry,'Audience').relation,null);
 entry.ratings.rtCritics.value=40;entry.ratings.metacritic.url='https://www.metacritic.com/movie/example/';assert.equal(JSON.stringify(entry),before);
});
test('perfect score typography preserves the ordinary baseline and adds no star',()=>{
 const css=read('la-ola-cinema-club/assets/presentation.css');assert.ok(!css.includes('cinema-score-glint'));assert.ok(!css.includes('score-chip::after'));
 for(const match of css.matchAll(/\.film-card\.perfect-score \.film-summary \.score-chip\{([^}]+)\}/g))assert.ok(!/font-size|transform|padding|margin/.test(match[1]));
 assert.match(css,/\.film-card\.perfect-score/);
 const home=read('la-ola-cinema-club/assets/discovery-home.css');for(const match of home.matchAll(/\.cinema-home \.film-card\.perfect-score \.film-summary\{([^}]+)\}/g))assert.ok(!/padding|margin|transform/.test(match[1]),'perfect cards must share ordinary summary spacing');
});

test('every eligible review has dated comparison coverage and newly added sources preserve native approval metrics',async()=>{
 const {groupComparison}=await import('../la-ola-cinema-club/assets/rating-comparison.js');
 const d=JSON.parse(read('la-ola-cinema-club/data/external-ratings.json')),films=JSON.parse(read('la-ola-cinema-club/data/films.json'));
 const missing=['club-avengers-doomsday','club-pendulum','club-the-debut'];assert.equal(d.coverage.withoutRatings,missing.length);assert.deepEqual(d.coverage.withoutRatingsFilmIDs,missing);assert.equal(new Set(missing).size,missing.length);const eligible=films.filter(f=>f.id!=='cinema2025-258');assert.equal(d.coverage.eligibleMovieReviews,eligible.length);assert.equal(Object.keys(d.films).length+missing.length,eligible.length);for(const id of missing){assert.ok(eligible.some(f=>f.id===id));assert.ok(!d.films[id],id+' has no invented outside snapshot');}for(const film of eligible)assert.ok(d.films[film.id]||missing.includes(film.id),film.title+' missing explicit comparison coverage');
 for(const id of ['club-the-holiday','club-the-gallerist','club-november-1963','club-above-the-below','club-josephine','club-i-play-rocky','club-behemoth']){
  const entry=d.films[id];assert.deepEqual(Object.keys(entry.ratings).sort(),['rtAudience','rtCritics']);
  assert.match(entry.ratings.rtCritics.checkedAt,/^2026-12-29/);assert.ok(entry.ratings.rtCritics.count>0);
  for(const group of ['Audience','Critics'])assert.equal(groupComparison({clubScore:7},entry,group).available,1);
 }
 assert.equal(d.films['club-the-holiday'].ratings.rtCritics.value,51);assert.equal(d.films['club-the-holiday'].ratings.rtAudience.value,80);
 assert.equal(d.coverage.withoutRatings,3);assert.deepEqual(d.coverage.withoutRatingsFilmIDs,missing);
 const js=read('la-ola-cinema-club/assets/rating-comparison.js');assert.match(js,/cache:'no-cache'/);assert.ok(!js.includes('Outside scores are not available'));
});
test('Club taste headings are roles only and mobile Discover exposes the existing imagined-film route',()=>{
 const page=read('la-ola-cinema-club/about/index.html');
 assert.equal((page.match(/<h4>The Brain<\/h4>/g)||[]).length,10);assert.equal((page.match(/<h4>The Heart<\/h4>/g)||[]).length,10);
 assert.doesNotMatch(page,/<h4>(Brianna|Jonathan)/);
 const discover=read('la-ola-cinema-club/find-your-next-watch/index.html');assert.match(discover,/class="discovery-imagined-entry"/);assert.match(discover,/href="\.\.\/what-if\/">What If\?/);assert.match(discover,/original, imagined films/);
 assert.equal((discover.match(/data-quiz-mode=/g)||[]).length,3);
});
