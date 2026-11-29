import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync, existsSync} from 'node:fs';
import {verifyCollectiblesArchive} from './verify-collectibles-archive.mjs';

const read = p => readFileSync('collectibles/'+p,'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
async function runtime(items = [], hash = '#discover') {
  const main = {innerHTML:'', focus(){}, querySelectorAll(){return [];}}, events = {}, requests = [];
  const document = {baseURI:'https://example.test/ola-hq/collectibles/', documentElement:{dataset:{hqHref:'https://ola-hq.github.io/ola-hq/'}},
    querySelector:s => s === '#main' ? main : null, querySelectorAll:() => [],
    addEventListener(type, fn){(events[type] ??= []).push(fn);}};
  const location = {hash}, windowEvents = {};
  const context = vm.createContext({document, location, URL, URLSearchParams, Intl, console, matchMedia:()=>({matches:false}),
    fetch:async url => { requests.push(String(url)); assert.equal(String(url),'https://example.test/ola-hq/collectibles/catalog.json');return {ok:true,json:async()=>({schema:'ola-public-collection-v1',mode:'public',items})}; },
    window:{scrollY:0,requestAnimationFrame:fn=>fn(),scrollTo(){},addEventListener:(type,fn)=>windowEvents[type]=fn}});
  for (const file of ['public-core.js','archive-visual.js']) vm.runInContext(read(file),context);
  context.OLAPublic=context.window.OLAPublic; context.OLAArchiveVisual=context.window.OLAArchiveVisual;
  vm.runInContext(read('showroom.js'),context);await tick();await tick();
  return {main,requests,async route(next){location.hash=next;await windowEvents.hashchange();await tick();return main.innerHTML;},
    async clickHash(next){const anchor={getAttribute:()=>next};for(const fn of events.click||[])await fn({target:{closest:s=>s==='a[href^="#"]'?anchor:null},button:0});return this.route(next);}};
}

test('release gate protects the original full Archive identity and public boundary',()=>assert.equal(verifyCollectiblesArchive(),true));
test('real controller renders the full Collection Archive home with original wave imagery',async()=>{
  const r=await runtime();assert.match(r.main.innerHTML,/COLLECTION.*ARCHIVE/s);assert.match(r.main.innerHTML,/Open Collection Archive/);assert.match(r.main.innerHTML,/wave-emblem.webp/);assert.match(r.main.innerHTML,/YOUR CLUB/);assert.match(r.main.innerHTML,/No public exhibits are approved yet/);assert.equal(r.requests.length,1);
});
test('empty approved catalog never falls back to private inventory on any public route',async()=>{
  const r=await runtime();for(const route of ['#explore?view=players','#nations','#featured','#player/Unpublished','#card/UNPUBLISHED']){const html=await r.route(route);assert.doesNotMatch(html,/THE ARCHIVE<br>IS RESTING|Owner Desk|Review private cost|1782|1,782/);assert.match(html,/CURATED|TAKING SHAPE/);}
  assert.deepEqual(r.requests,['https://example.test/ola-hq/collectibles/catalog.json']);
});
test('original lounge, sports wall and radio concept remain separate working routes',async()=>{
  const r=await runtime();assert.match(await r.route('#lounge'),/The Vault/);assert.match(r.main.innerHTML,/Sports Wall/);assert.match(r.main.innerHTML,/Club OLA Radio/);assert.match(await r.route('#sports'),/arsenal-wave.html/);assert.match(await r.route('#radio'),/no audio service connected/);
});
test('actual player/card controller retains filtered return journey with harmless unit data only',async()=>{
  // Fixture never enters catalog.json or public build artifacts.
  const fixture={public_id:'TEST-ONLY',player:'Fixture Player',sport:'Soccer',team:'Fixture Club',country:'Fixture Country',season:'TEST',manufacturer:'Fixture',product:'Test Product',card_number:'TEST',images:[],commerce:null};
  const r=await runtime([fixture],'#explore?sport=Soccer&view=players');assert.match(r.main.innerHTML,/Fixture Player/);
  let html=await r.clickHash('#player/Fixture%20Player?sport=Soccer');assert.match(html,/Back to players/);assert.match(html,/#explore\?sport=Soccer&amp;view=players/);
  html=await r.clickHash('#card/TEST-ONLY?sport=Soccer');assert.match(html,/Fixture Player/);assert.match(html,/Back to your selection/);assert.match(html,/#player\/Fixture%20Player\?sport=Soccer/);assert.doesNotMatch(html,/Review private cost|Owner Desk/);
});
test('all literal local HTML and CSS dependencies exist in the recovered public tree',()=>{
  for(const file of ['index.html','showroom.css','brand-wave.css','archive-visual.css','connected-archive.css']){
    const source=read(file);const refs=[...source.matchAll(/(?:src|href)="([^"#]+)"|url\(['"]?([^)'"\s]+)['"]?\)/g)].map(m=>m[1]||m[2]);
    for(const ref of refs){if(/^(?:https?:|data:|\.\.\/)/.test(ref))continue;assert.ok(existsSync('collectibles/'+ref.split('?')[0]),file+' dependency '+ref);}
  }
});
