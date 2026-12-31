import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('./verify-hq-release.mjs',import.meta.url),'utf8');
const fragment=source.slice(source.indexOf('// HOME_WORLD_CONTRACT_BEGIN'),source.indexOf('// HOME_WORLD_CONTRACT_END'));
assert(fragment.includes('function checkHomepageWorlds('));
const check=new Function(fragment+';return checkHomepageWorlds;')();
const home=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cards=[...check(home).worldSection.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map(m=>m[0]);
const mutate=(i,fn)=>home.replace(cards[i],fn(cards[i]));
test('actual maintained complete seven-card model retains exact ordered peers and Arcade',()=>{
 const result=check(home);assert.deepEqual(result.failures,[]);assert.equal(result.namedWorldCards.length,7);
 assert.equal(result.namedWorldCards[5].name,'LA OLA FC');assert.equal(result.namedWorldCards[6].name,'OLA Arcade');
});
test('attribute order, category before h2 and quoted attributes cannot silently hide Arcade',()=>{
 const html=mutate(6,s=>s.replace('class="room arcade-entrance" data-hq-portal="arcade" href="lab/games/"',"href='lab/games/' data-hq-portal='arcade' class='room arcade-entrance'"));
 assert.deepEqual(check(html).failures,[]);assert.equal(check(html).namedWorldCards[6].href,'lab/games/');
});
for(let i=0;i<7;i++)test('missing complete card is rejected: '+i,()=>assert(check(home.replace(cards[i],'')).failures.length>0));
test('an extra card or duplicate wave section is rejected',()=>{
 assert(check(home.replace(cards[6],cards[6]+cards[6])).failures.length>0);
 assert(check(home+check(home).worldSection).failures.length>0);
});
test('FC sixth and Arcade seventh order is mandatory',()=>{
 assert(check(home.replace(cards[5]+cards[6],cards[6]+cards[5])).failures.length>0);
 assert(check(home.replace(cards[1],cards[0]).replace(cards[0],cards[1])).failures.length>0);
});
test('each existing canonical target, name and banner label stays bound to its own card',()=>{
 for(let i=0;i<7;i++){
  const row=check(home).namedWorldCards[i];
  for(const [a,b]of [[row.href,'unavailable/'],[row.label,'WRONG LABEL']])assert(check(mutate(i,s=>s.replace(a,b))).failures.length>0,i+':'+a);
  const wrongName=mutate(i,s=>s.replace(/(<h2\b[^>]*>)([\s\S]*?)(<\/h2>)/,(whole,open,body,close)=>open+body.replace(row.name,'Wrong world')+close));
  assert(check(wrongName).failures.length>0,i+': heading name');
 }
});
test('Arcade exact art, native aspect, truthful alt and portal identity are mandatory',()=>{
 for(const [a,b]of [['wave-relay-classic.d2a1f73c836e.jpg','unreviewed.jpg'],['width="1280"','width="1"'],['height="720"','height="1"'],['one of OLA Arcade’s browser games','a handheld game'],['data-hq-portal="arcade"','data-hq-portal="worlds"']])assert(check(mutate(6,s=>s.replace(a,b))).failures.length>0,a);
 assert(check(mutate(6,s=>s.replace('href="lab/games/"','href="lab/games/" href="foreign/"'))).failures.length>0);
});
test('stray, duplicated or moved labels and headings cannot satisfy another card',()=>{
 assert(check(mutate(6,s=>s.replace('<h2>OLA Arcade</h2>','<h2>OLA Arcade</h2><h2>OLA Arcade</h2>'))).failures.length>0);
 assert(check(mutate(6,s=>s.replace('OLA ORIGINALS · BROWSER PLAY</span>','OLA ORIGINALS · BROWSER PLAY</span><span class="portal-label">EXTRA</span>'))).failures.length>0);
 const without=mutate(6,s=>s.replace('<span class="portal-label">OLA ORIGINALS · BROWSER PLAY</span>',''));assert(check(without.replace('</section>','<span class="portal-label">OLA ORIGINALS · BROWSER PLAY</span></section>')).failures.length>0);
});
