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
 const html=read('index.html');for(const name of ['showroom.js','public-core.js','archive-visual.js','archive-visual.css'])assert.ok(html.includes(name+'?v='+createHash('sha256').update(read(name)).digest('hex').slice(0,12)));
 assert.ok(read('showroom.js').includes('catalog.json?v='+createHash('sha256').update(read('catalog.json')).digest('hex').slice(0,12)));
 assert.ok(read('showroom.js').includes("cache:'no-cache'"));
});

test('reviewed image batches are discoverable and preserve the public1782record archive',async()=>{
 const items=JSON.parse(read('catalog.json')).items;
 const pictured=items.filter(x=>x.images.length);assert.equal(pictured.length,778);
 assert.equal(new Set(pictured.flatMap(x=>x.images.map(im=>im.sha256))).size,678);
 const r=await runtime(items);assert.match(r.main.innerHTML,/Browse 778 card-image references/);
 const html=await r.route('#explore?view=cards&has_image=1');
 assert.match(html,/778 card records/);
 const design=await r.route('#explore?view=cards&image_verification=design_reference_not_owned_copy');assert.match(design,/Card design reference · different copy/);
 assert.doesNotMatch(html,/Licensed exact-card reference|Reviewed owner photograph/);
});

test('reference detail credits its source without claiming license, stock, serial or condition verification',async()=>{
 const items=JSON.parse(read('catalog.json')).items,x=items.find(x=>x.images[0]?.source_type==='design_reference');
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

test('product-page credit is truthful and limited to design references with a safe homepage',async()=>{
 const catalog=JSON.parse(read('catalog.json')),policy=JSON.parse(read('catalog-policy.json'));
 const item=catalog.items.find(x=>x.images[0]?.source_name==='eBay product-page reference');
 assert.ok(item);assert.equal(item.images[0].source_type,'design_reference');
 assert.equal(validatePublicCatalog(catalog,policy),true);
 const r=await runtime([item],'#card/'+item.public_id);
 assert.match(r.main.innerHTML,/eBay product-page reference/);
 assert.doesNotMatch(r.main.innerHTML,/eBay listing photograph/);
 for(const url of ['https://www.ebay.com/p/27055879928','https://example.test/']){
  const copy=structuredClone(catalog);copy.items.find(x=>x.public_id===item.public_id).images[0].source_url=url;
  assert.throws(()=>validatePublicCatalog(copy,policy));
 }
 const fixture=listingReferenceFixture();fixture.item.images[0].source_name='eBay product-page reference';
 assert.throws(()=>validatePublicCatalog(fixture.catalog,fixture.policy));
});

test('Sammelgeist design credit permits only its exact public homepage and never a purchase listing class',async()=>{
 const catalog=JSON.parse(read('catalog.json')),policy=JSON.parse(read('catalog-policy.json'));
 const item=catalog.items.find(x=>x.images[0]?.source_name==='Sammelgeist card reference');
 assert.ok(item);assert.equal(item.images[0].source_type,'design_reference');
 assert.equal(validatePublicCatalog(catalog,policy),true);
 const r=await runtime([item],'#card/'+item.public_id);
 assert.match(r.main.innerHTML,/Sammelgeist card reference/);
 assert.match(r.main.innerHTML,/Card design reference · different copy/);
 for(const url of ['https://sammelgeist.de/private-order/123','https://sammelgeist.de/?email=private','https://www.sammelgeist.de/','https://example.test/']){
  const copy=structuredClone(catalog);copy.items.find(x=>x.public_id===item.public_id).images[0].source_url=url;
  assert.throws(()=>validatePublicCatalog(copy,policy));
 }
 const fixture=listingReferenceFixture();Object.assign(fixture.item.images[0],{source_name:'Sammelgeist card reference',source_url:'https://sammelgeist.de/'});
 assert.throws(()=>validatePublicCatalog(fixture.catalog,fixture.policy));
});

test('Refractor design credit permits only its exact public homepage and never a purchase listing class',async()=>{
 const catalog=JSON.parse(read('catalog.json')),policy=JSON.parse(read('catalog-policy.json'));
 const item=catalog.items.find(x=>x.images[0]?.source_name==='Refractor card reference');
 assert.ok(item);assert.equal(item.images[0].source_type,'design_reference');
 assert.equal(validatePublicCatalog(catalog,policy),true);
 const r=await runtime([item],'#card/'+item.public_id);
 assert.match(r.main.innerHTML,/Refractor card reference/);
 assert.match(r.main.innerHTML,/Card design reference · different copy/);
 for(const url of ['https://refractor.cards/private-order/123','https://refractor.cards/?email=private','https://www.refractor.cards/','https://example.test/']){
  const copy=structuredClone(catalog);copy.items.find(x=>x.public_id===item.public_id).images[0].source_url=url;
  assert.throws(()=>validatePublicCatalog(copy,policy));
 }
 const fixture=listingReferenceFixture();Object.assign(fixture.item.images[0],{source_name:'Refractor card reference',source_url:'https://refractor.cards/'});
 assert.throws(()=>validatePublicCatalog(fixture.catalog,fixture.policy));
});

test('Harbour design credit permits only its exact public homepage and never a purchase listing class',async()=>{
 const catalog=JSON.parse(read('catalog.json')),policy=JSON.parse(read('catalog-policy.json'));
 const item=catalog.items.find(x=>x.images[0]?.source_name==='Harbour Collectables card reference');
 assert.ok(item);assert.equal(item.images[0].source_type,'design_reference');
 assert.equal(validatePublicCatalog(catalog,policy),true);
 const r=await runtime([item],'#card/'+item.public_id);
 assert.match(r.main.innerHTML,/Harbour Collectables card reference/);
 assert.match(r.main.innerHTML,/Card design reference · different copy/);
 for(const url of ['https://harbourcollectables.com.au/products/card','https://harbourcollectables.com.au/?email=private','https://www.harbourcollectables.com.au/','https://harbourcollectables.com.au:443/','http://harbourcollectables.com.au/','https://harbourcollectables.com.au.evil.test/','https://name@harbourcollectables.com.au/','https://example.test/']){
  const copy=structuredClone(catalog);copy.items.find(x=>x.public_id===item.public_id).images[0].source_url=url;
  assert.throws(()=>validatePublicCatalog(copy,policy));
 }
 const fixture=listingReferenceFixture();Object.assign(fixture.item.images[0],{source_name:'Harbour Collectables card reference',source_url:'https://harbourcollectables.com.au/'});
 assert.throws(()=>validatePublicCatalog(fixture.catalog,fixture.policy));
});

test('Euro Soccer Cards sticker credit is exact-homepage design-only and preserves scan uncertainty',async()=>{
 const catalog=JSON.parse(read('catalog.json')),policy=JSON.parse(read('catalog-policy.json'));
 const item=catalog.items.find(x=>x.images[0]?.source_name==='Euro Soccer Cards sticker reference');
 assert.ok(item);assert.equal(item.images[0].source_type,'design_reference');
 assert.equal(validatePublicCatalog(catalog,policy),true);
 const r=await runtime([item],'#card/'+item.public_id);
 assert.match(r.main.innerHTML,/Euro Soccer Cards sticker reference/);
 assert.match(r.main.innerHTML,/Card design reference · different copy/);
 assert.match(r.main.innerHTML,/finish and condition unverified/);
 for(const url of ['https://www.euro-soccer-cards.com/gb/private-order/123','https://www.euro-soccer-cards.com/?email=private','https://euro-soccer-cards.com/','https://www.euro-soccer-cards.com:443/','http://www.euro-soccer-cards.com/','https://www.euro-soccer-cards.com.evil.test/','https://name@www.euro-soccer-cards.com/','https://example.test/']){
  const copy=structuredClone(catalog);copy.items.find(x=>x.public_id===item.public_id).images[0].source_url=url;
  assert.throws(()=>validatePublicCatalog(copy,policy));
 }
 const fixture=listingReferenceFixture();Object.assign(fixture.item.images[0],{source_name:'Euro Soccer Cards sticker reference',source_url:'https://www.euro-soccer-cards.com/'});
 assert.throws(()=>validatePublicCatalog(fixture.catalog,fixture.policy));
});

test('image failure restores original branded placeholder without substituting an athlete portrait',()=>{
 const handlers=[];const ctx=vm.createContext({window:{},document:{addEventListener:(type,fn)=>{if(type==='error')handlers.push(fn);}}});
 vm.runInContext(read('archive-visual.js'),ctx);let fallback='',removed=false;
 const figure={dataset:{archiveFallback:JSON.stringify({player:'Reference Player',product:'Recorded Product',sport:'Soccer'})},insertAdjacentHTML:(where,html)=>fallback=html,remove:()=>removed=true};
 for(const handler of handlers)handler({target:{tagName:'IMG',closest:selector=>selector==='.av-photo[data-archive-fallback]'?figure:null}});
 assert.equal(removed,true);assert.match(fallback,/EXACT PHOTO AWAITING REVIEW/);assert.match(fallback,/Recorded Product/);
 assert.doesNotMatch(fallback,/assets\/athletes|assets\/cards/);
});

function listingReferenceFixture(){
 const catalog=JSON.parse(read('catalog.json')),policy=JSON.parse(read('catalog-policy.json'));
 const item=catalog.items.find(x=>x.images.length&&!Object.hasOwn(x.images[0],'crop_viewport_xywh')),im=item.images[0];
 delete im.not_owned_copy;
 Object.assign(im,{source_type:'listing_reference',display_label:'Listing photo reference · physical copy unverified',copy_identity_unverified:true,grade_not_certified:true,physical_receipt_not_certified:true,stock_not_certified:true,source_name:'eBay listing photograph',source_url:'https://www.ebay.com/'});
 item.image_verification='listing_reference_copy_unverified';
 Object.assign(policy.card_image_publication,{source_type:'reviewed_references',source_types:['design_reference','listing_reference']});
 policy.card_image_publication.approved_records.find(x=>x.public_id===item.public_id).source_type='listing_reference';
 return {catalog,policy,item};
}

test('listing reference preserves unknown copy identity without weakening design references',()=>{
 const {catalog,policy,item}=listingReferenceFixture();assert.equal(validatePublicCatalog(catalog,policy),true);
 assert.equal('not_owned_copy' in item.images[0],false);
 for(const mutate of [im=>im.copy_identity_unverified=false,im=>im.grade_not_certified=false,im=>im.physical_receipt_not_certified=false,im=>im.stock_not_certified=false,im=>im.finish_not_certified=false,im=>im.condition_not_certified=false,im=>im.not_owned_copy=true,im=>im.display_label='Card design reference · different copy',im=>im.source_url='https://www.ebay.com/ord/private',im=>im.certified_owner_photo=true]){
  const copy=structuredClone(catalog);mutate(copy.items.find(x=>x.public_id===item.public_id).images[0]);assert.throws(()=>validatePublicCatalog(copy,policy));
 }
 const unapproved=structuredClone(policy);delete unapproved.card_image_publication.approved_records.find(x=>x.public_id===item.public_id).source_type;assert.throws(()=>validatePublicCatalog(catalog,unapproved));
 const legacy=structuredClone(policy);legacy.card_image_publication.source_type='design_reference';assert.throws(()=>validatePublicCatalog(catalog,legacy));
 const untouched=JSON.parse(read('catalog.json')),baseline=JSON.parse(read('catalog-policy.json'));untouched.items.find(x=>x.images.length).images[0].not_owned_copy=false;assert.throws(()=>validatePublicCatalog(untouched,baseline));
});

test('listing reference gallery and detail state uncertainty without a false different-copy or receipt claim',async()=>{
 const {item}=listingReferenceFixture(),r=await runtime([item],'#card/'+item.public_id);let html=r.main.innerHTML;
 assert.match(html,/Listing photo reference · physical copy unverified/);assert.match(html,/Physical copy, receipt, stock, grade, finish and condition unverified/);
 assert.match(html,/eBay listing photograph/);assert.match(html,/no image-license or exact-owned-copy certification/);assert.match(html,/Archive display only · not offered for sale/);
 assert.doesNotMatch(html,/different copy|Different-copy|Not this physical copy|Reviewed owner photograph|owner_id|order_number|Review private cost/);
 html=await r.route('#explore?view=cards&has_image=1');assert.match(html,/1 card records/);assert.match(html,/Card images available/);assert.doesNotMatch(html,/Has Image: 1/);assert.match(html,/physical copy unverified/);assert.doesNotMatch(html,/Not this physical copy|different copy/);
});

test('all-image browse includes both reference classes and excludes unpictured records',()=>{
 const ctx=vm.createContext({window:{},URLSearchParams});vm.runInContext(read('public-core.js'),ctx);const C=ctx.window.OLAPublic;
 const fixtures=[{public_id:'DESIGN',player:'A',images:[{source_type:'design_reference'}],image_verification:'design_reference_not_owned_copy'},{public_id:'LISTING',player:'B',images:[{source_type:'listing_reference'}],image_verification:'listing_reference_copy_unverified'},{public_id:'EMPTY',player:'C',images:[]}];
 assert.deepEqual([...C.filter(fixtures,{has_image:'1'})].map(x=>x.public_id),['DESIGN','LISTING']);
 assert.deepEqual([...C.filter(fixtures,{image_verification:'design_reference_not_owned_copy'})].map(x=>x.public_id),['DESIGN']);
 assert.equal(C.parse('#explore?has_image=1').query.has_image,'1');
});

function cropFixture(){
 const catalog=JSON.parse(read('catalog.json')),policy=JSON.parse(read('catalog-policy.json'));
 const item=catalog.items.find(x=>Object.hasOwn(x.images[0]||{},'crop_viewport_xywh'));
 return {catalog,policy,item,approved:policy.card_image_publication.approved_records.find(x=>x.public_id===item.public_id)};
}

test('lot viewport rejects malformed geometry even if repeated in policy',()=>{
 const valid=cropFixture();assert.equal(validatePublicCatalog(valid.catalog,valid.policy),true);
 for(const rect of [null,'0 0 300 400',{},[0,0,300],[0,0,300,400,5],[true,0,300,400],[0.1,0,300,400],['0',0,300,400],[-1,0,300,400],[0,-1,300,400],[0,0,0,400],[0,0,139,400],[0,0,150,199],[0,0,99999,400],[9999,0,300,400],[0,9999,300,400]]){
  const {catalog,policy,item,approved}=cropFixture();item.images[0].crop_viewport_xywh=rect;approved.crop_viewport_xywh=rect;
  assert.throws(()=>validatePublicCatalog(catalog,policy));
 }
});

test('lot geometry is bound to its reviewed listing assignment without weakening design references',()=>{
 const {catalog,policy,item,approved}=cropFixture();approved.crop_viewport_xywh=[0,0,300,400];assert.throws(()=>validatePublicCatalog(catalog,policy),/not in reviewed assignment/);
 const plainCatalog=JSON.parse(read('catalog.json')),plainPolicy=JSON.parse(read('catalog-policy.json')),plain=plainCatalog.items.find(x=>x.images.length&&!Object.hasOwn(x.images[0],'crop_viewport_xywh'));
 plainPolicy.card_image_publication.approved_records.find(x=>x.public_id===plain.public_id).crop_viewport_xywh=null;assert.throws(()=>validatePublicCatalog(plainCatalog,plainPolicy),/not in reviewed assignment/);
 const next=cropFixture(),im=next.item.images[0];im.source_type='design_reference';im.not_owned_copy=true;im.display_label='Card design reference · different copy';next.approved.source_type='design_reference';
 assert.throws(()=>validatePublicCatalog(next.catalog,next.policy),/lot viewport requires listing/);
 for(const key of ['copy_identity_unverified','physical_receipt_not_certified','stock_not_certified','grade_not_certified','finish_not_certified','condition_not_certified']){
  const x=cropFixture();x.item.images[0][key]=false;assert.throws(()=>validatePublicCatalog(x.catalog,x.policy));
 }
});

test('actual lot renderer uses only fixed clipped original bitmap geometry and honest accessible labels',async()=>{
 const all=JSON.parse(read('catalog.json')).items.filter(x=>x.images[0]?.crop_viewport_xywh),a=all[0],b=all.find(x=>x.public_id!==a.public_id&&x.images[0].sha256===a.images[0].sha256);
 assert.ok(b);assert.notDeepEqual(a.images[0].crop_viewport_xywh,b.images[0].crop_viewport_xywh);
 const r=await runtime([a,b],'#explore?view=cards&has_image=1');let html=r.main.innerHTML;
 assert.match(html,/2 card records/);assert.match(html,/Listing lot-photo crop reference · physical copy unverified/);assert.match(html,/no reconstructed pixels/);
 for(const item of [a,b]){assert.ok(html.includes('viewBox="'+item.images[0].crop_viewport_xywh.join(' ')+'"'));assert.ok(html.includes('href="'+item.images[0].url+'"'));}
 assert.match(html,/overflow="hidden" role="img" aria-label=/);assert.match(html,/Physical copy, receipt, stock, grade, finish and condition unverified/);
 assert.doesNotMatch(html,/Not this physical copy|different copy|Reviewed owner photograph|<foreignObject|<iframe|<script|data:image/);
 html=await r.route('#card/'+a.public_id);assert.match(html,/eBay listing photograph/);assert.match(html,/no image-license or exact-owned-copy certification/);
});

test('invalid runtime viewport shows original branded placeholder rather than a full lot or another card',async()=>{
 for(const rect of [[-1,0,300,400],[0,0,0,400],[0,0,100,130],[0,0,99999,400],['0',0,300,400]]){
  const {item}=cropFixture();item.images[0].crop_viewport_xywh=rect;const url=item.images[0].url;
  const r=await runtime([item],'#card/'+item.public_id);assert.match(r.main.innerHTML,/EXACT PHOTO AWAITING REVIEW/);assert.ok(!r.main.innerHTML.includes(url));assert.doesNotMatch(r.main.innerHTML,/<image href=/);
 }
 const {item}=cropFixture();item.images[0].url='https://example.invalid/untrusted.svg';const r=await runtime([item],'#card/'+item.public_id);assert.match(r.main.innerHTML,/EXACT PHOTO AWAITING REVIEW/);assert.doesNotMatch(r.main.innerHTML,/untrusted\.svg/);
});

test('SVG bitmap errors restore the same safe archive placeholder',()=>{
 const handlers=[],context=vm.createContext({window:{},document:{addEventListener:(type,fn)=>{if(type==='error')handlers.push(fn);}}});vm.runInContext(read('archive-visual.js'),context);
 let fallback='',removed=false;const figure={dataset:{archiveFallback:JSON.stringify({player:'Known recorded player',product:'Recorded set',sport:'Soccer'})},insertAdjacentHTML:(where,html)=>fallback=html,remove:()=>removed=true};
 for(const handler of handlers)handler({target:{tagName:'image',closest:selector=>selector==='.av-photo[data-archive-fallback]'?figure:null}});
 assert.equal(removed,true);assert.match(fallback,/EXACT PHOTO AWAITING REVIEW/);assert.doesNotMatch(fallback,/assets\/cards|assets\/athletes/);
});

test('the prior precautionary withdrawal remains held through the next image-only batch',()=>{
 const catalog=JSON.parse(read('catalog.json')),policy=JSON.parse(read('catalog-policy.json')),batch=policy.card_image_publication;
 assert.equal(batch.latest_batch_size,62);assert.equal(batch.previous_published_image_records,716);assert.equal(batch.record_count,778);assert.equal(batch.latest_batch_withdrawn_public_ids,undefined);
 const saliba=catalog.items.find(x=>x.public_id==='COL-22F122F634E79F1D');assert.equal(saliba.season,'2025-26');assert.equal(saliba.card_number,'113');assert.deepEqual(saliba.images,[]);
 assert.equal(existsSync('collectibles/assets/cards/46622c8344658b9076c3460707f3f681d18c31a46fee3852dc76c4c625a5917a.jpg'),false);
 for(const ids of [['COL-22F122F634E79F1D','COL-22F122F634E79F1D'],['PRIVATE-OWNER-ID'],[catalog.items.find(x=>x.images.length).public_id]]){
  const copy=structuredClone(policy);copy.card_image_publication.latest_batch_withdrawn_public_ids=ids;assert.throws(()=>validatePublicCatalog(catalog,copy));
 }
});

test('unresolved reportedBlue and originalGordon correction records receive no automatic source image',()=>{
 const catalog=JSON.parse(read('catalog.json'));
 for(const id of ["COL-F61F96EEA89EEE3C", "COL-FD51C8D77DDDAC84", "COL-FA1F337D525E2C8E"])assert.deepEqual(catalog.items.find(x=>x.public_id===id).images,[]);
});
