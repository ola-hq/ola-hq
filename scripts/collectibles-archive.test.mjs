import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {readFileSync, existsSync} from 'node:fs';
import {verifyCollectiblesArchive,validatePublicCatalog} from './verify-collectibles-archive.mjs';

const read = p => readFileSync('collectibles/'+p,'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
async function runtime(items = [], hash = '#discover') {
  const main = {innerHTML:'', focus(){}, querySelectorAll(){return [];}}, events = {}, requests = [];
  const document = {baseURI:'https://example.test/ola-hq/collectibles/', documentElement:{dataset:{hqHref:'https://ola-hq.github.io/ola-hq/'}},
    querySelector:s => s === '#main' ? main : null, querySelectorAll:() => [],
    addEventListener(type, fn){(events[type] ??= []).push(fn);}};
  const location = {hash}, windowEvents = {};
  const context = vm.createContext({document, location, URL, URLSearchParams, Intl, console, matchMedia:()=>({matches:false}),
    fetch:async url => { requests.push(String(url)); assert.equal(new URL(url).origin,'https://example.test');assert.equal(new URL(url).pathname,'/ola-hq/collectibles/catalog.json');assert.match(new URL(url).searchParams.get('v'),/^[a-f0-9]{12}$/);return {ok:true,json:async()=>({schema:'ola-public-collection-v1',mode:'public',items})}; },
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
  assert.equal(r.requests.length,1);assert.equal(new URL(r.requests[0]).pathname,'/ola-hq/collectibles/catalog.json');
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

test('real public catalog supports1782records, Ramsdale Arsenal identity and explicit photo credit',async()=>{
 const items=JSON.parse(read('catalog.json')).items;assert.equal(items.length,1782);const r=await runtime(items);assert.match(r.main.innerHTML,/1,782/);assert.doesNotMatch(r.main.innerHTML,/No public exhibits are approved/);
 let html=await r.route('#player/Aaron%20Ramsdale?sport=Soccer');assert.match(html,/Arsenal/);assert.match(html,/Photo credit: AFC Bournemouth/);assert.match(html,/1 card record/);assert.doesNotMatch(html,/Owner Desk|Review private cost/);
 const card=items.find(x=>x.player==='Aaron Ramsdale');html=await r.route('#card/'+card.public_id);assert.match(html,/2021-22/);assert.match(html,/Men of Mastery/);assert.match(html,/TBD/);
 html=await r.route('#shop');assert.match(html,/https:\/\/www.ebay.com\/usr\/olacollectibles/);assert.doesNotMatch(html,/COMING SOON|NO SALES ACTIVE/);
});
test('catalog boundary rejects private and nested financial fields or duplicate cards',()=>{
 const original=JSON.parse(read('catalog.json')),policy=JSON.parse(read('catalog-policy.json'));assert.equal(validatePublicCatalog(original,policy),true);
 for(const mutate of [x=>x.items[0].cost_minor=123,x=>x.items[0].parallel_context.receipt='private',x=>x.items[0].attribute_states.seller='private',x=>x.items[0].commerce={asking_price:1},x=>x.items[1].public_id=x.items[0].public_id,x=>x.items[0].athlete_portrait={url:'/api/private'}]){
  const copy=structuredClone(original);mutate(copy);assert.throws(()=>validatePublicCatalog(copy,policy));
 }
});
test('unidentified records stay distinct while named player copies remain separate cards',()=>{
 const ctx=vm.createContext({window:{}});vm.runInContext(read('public-core.js'),ctx);const all=[{public_id:'A',player:'Unknown',sport:'Soccer'},{public_id:'B',player:'Unknown',sport:'Soccer'},{public_id:'C',player:'Named Player',sport:'Soccer'},{public_id:'D',player:'Named Player',sport:'Soccer'}];const groups=ctx.window.OLAPublic.playerGroups(all,all);assert.equal(groups.length,3);assert.equal(groups.find(x=>x.player==='Named Player').all_card_count,2);
});

test('changed public runtimes and catalog have exact current byte pins for earlier visitors',()=>{
 const html=read('index.html');for(const name of ['showroom.js','public-core.js','archive-visual.js'])assert.ok(html.includes(name+'?v='+createHash('sha256').update(read(name)).digest('hex').slice(0,12)));
 assert.ok(read('showroom.js').includes('catalog.json?v='+createHash('sha256').update(read('catalog.json')).digest('hex').slice(0,12)));
 assert.ok(read('showroom.js').includes("cache:'no-cache'"));
});

test('reviewed image batches are discoverable and preserve the public1782record archive',async()=>{
 const items=JSON.parse(read('catalog.json')).items;
 const pictured=items.filter(x=>x.images.length);assert.equal(pictured.length,200);
 assert.equal(new Set(pictured.flatMap(x=>x.images.map(im=>im.sha256))).size,184);
 const r=await runtime(items);assert.match(r.main.innerHTML,/Browse 200 card-image references/);
 const html=await r.route('#explore?view=cards&image_verification=design_reference_not_owned_copy');
 assert.match(html,/200 card records/);assert.match(html,/Card design reference · different copy/);
 assert.doesNotMatch(html,/Licensed exact-card reference|Reviewed owner photograph/);
});

test('reference detail credits its source without claiming license, stock, serial or condition verification',async()=>{
 const items=JSON.parse(read('catalog.json')).items,x=items.find(x=>x.images.length);
 const r=await runtime(items,'#card/'+x.public_id);const html=r.main.innerHTML;
 assert.match(html,/Reference image only/);assert.match(html,/no image-license or exact-owned-copy certification/);
 assert.match(html,/Archive display only · not offered for sale/);
 assert.match(html,/Not this physical copy; finish and condition unverified/);
 assert.match(html,/noopener noreferrer/);assert.doesNotMatch(html,/Review private cost|owner_id|receipt|order_number/);
});

test('card-image contract rejects forged copy claims, external paths, private provenance and changed scope',()=>{
 const original=JSON.parse(read('catalog.json')),policy=JSON.parse(read('catalog-policy.json'));
 const index=original.items.findIndex(x=>x.images.length);
 for(const mutate of [
  x=>x.items[index].images[0].not_owned_copy=false,
  x=>x.items[index].images[0].source_type='owner_photo',
  x=>x.items[index].images[0].url='../private.jpg',
  x=>x.items[index].images[0].url='https://example.test/image.jpg',
  x=>x.items[index].images[0].receipt='private',
  x=>x.items[index].images[0].source_url='https://www.ebay.com/ord/private',
  x=>x.items[index].images[0].sha256='0'.repeat(64),
  x=>x.items[index].images[0].source_name='Licensed owner image',
  x=>x.items[index].image_verification='verified',
  x=>x.items[index].images=[],
 ]){const copy=structuredClone(original);mutate(copy);assert.throws(()=>validatePublicCatalog(copy,policy));}
});

test('image failure restores original branded placeholder without substituting an athlete portrait',()=>{
 const handlers=[];const ctx=vm.createContext({window:{},document:{addEventListener:(type,fn)=>{if(type==='error')handlers.push(fn);}}});
 vm.runInContext(read('archive-visual.js'),ctx);let fallback='',removed=false;
 const figure={dataset:{archiveFallback:JSON.stringify({player:'Reference Player',product:'Recorded Product',sport:'Soccer'})},insertAdjacentHTML:(where,html)=>fallback=html,remove:()=>removed=true};
 for(const handler of handlers)handler({target:{tagName:'IMG',closest:selector=>selector==='.av-photo[data-archive-fallback]'?figure:null}});
 assert.equal(removed,true);assert.match(fallback,/EXACT PHOTO AWAITING REVIEW/);assert.match(fallback,/Recorded Product/);
 assert.doesNotMatch(fallback,/assets\/athletes|assets\/cards/);
});
