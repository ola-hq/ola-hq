import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import delivery from '../collectibles/card-delivery.js';
import {validatePublicCatalog} from './verify-collectibles-archive.mjs';

const read=p=>readFileSync(p,'utf8');
const clone=x=>JSON.parse(JSON.stringify(x));
const contractContext=vm.createContext({window:{}});vm.runInContext(read('collectibles/card-delivery-contract.js'),contractContext);
const contract=JSON.parse(JSON.stringify(contractContext.window.OLAReviewedCardContract));
const catalog=JSON.parse(read('collectibles/catalog.json'));
const policy=JSON.parse(read('collectibles/catalog-policy.json'));
const source=read('collectibles/archive-visual.js');
const local=delivery.create(contract);
const remote=delivery.create(contract,{enabled:true,origin:delivery.ORIGIN});
const rows=contract.records;
const crops=rows.filter(r=>Object.hasOwn(r.image,'crop_viewport_xywh'));
function visual(resolver){
 const context=vm.createContext({module:{exports:{}},OLACardDelivery:resolver});
 vm.runInContext(read('collectibles/archive-visual.js'),context);
 return context.module.exports;
}
const lv=visual(local),rv=visual(remote);
const card=r=>catalog.items.find(x=>x.public_id===r.public_id);

test('published card identities stay relative and satisfy the unchanged public validator',()=>{
 assert.equal(createHash('sha256').update(readFileSync('collectibles/catalog.json')).digest('hex'),delivery.CATALOG_SHA);
 assert.equal(validatePublicCatalog(catalog,policy),true);
 assert.equal(catalog.items.length,1782);assert.equal(rows.length,816);assert.equal(contract.assets.length,711);
});

test('all711 assets and816 associations preserve canonical URL, exact metadata and input objects',()=>{
 const before=JSON.stringify({contract,catalog});const seen=new Set();
 for(const r of rows){
  assert.deepEqual(card(r).images[0],r.image);
  assert.equal(local.resolve(r.public_id,r.image),r.image.url);
  const d=remote.describe(r.public_id,r.image),asset=contract.assets.find(a=>a.url===r.image.url);
  assert.equal(d.url,delivery.ORIGIN+'/site-media/v1/collectibles/'+r.image.url);
  assert.equal(new URL(d.url).origin,delivery.ORIGIN);
  assert.equal(d.canonical_url,r.image.url);assert.equal(d.sha256,r.image.sha256);
  assert.equal(d.bytes,asset.bytes);assert.deepEqual(d.source_dimensions,[r.image.width,r.image.height]);
  seen.add(d.url);
 }
 assert.equal(seen.size,711);assert.equal(rows.length,816);
 assert.equal(JSON.stringify({contract,catalog}),before);
});

test('default and explicit disabled configuration stay local; later caller mutations cannot activate mapping',()=>{
 const c=clone(contract),cfg={enabled:false,origin:null};const bound=delivery.create(c,cfg);const r=rows[0];
 cfg.enabled=true;cfg.origin=delivery.ORIGIN;c.records[0].image.url='https://evil.test/wrong.jpg';
 assert.equal(bound.resolve(r.public_id,r.image),r.image.url);
 assert.equal(bound.mode,'existing-relative-delivery');assert.ok(Object.isFrozen(bound));
});

test('host configuration rejects arbitrary hosts, subdomains, ports, userinfo, queries and ambiguous types',()=>{
 const origins=['http://media.ola-hq.com','https://media.ola-hq.com/','https://media.ola-hq.com:443','https://media.ola-hq.com:8443','https://media.ola-hq.com.evil.test','https://sub.media.ola-hq.com','https://user@media.ola-hq.com','https://media.ola-hq.com?x=1','https://media.ola-hq.com#x','//media.ola-hq.com',' https://media.ola-hq.com','https://MEDIA.OLA-HQ.COM','https://media.ola-hq.com\n',null,true,{}];
 for(const origin of origins)assert.throws(()=>delivery.create(contract,{enabled:true,origin}),/configuration/);
 for(const cfg of [{enabled:'true',origin:delivery.ORIGIN},{enabled:false,origin:delivery.ORIGIN},{enabled:true,origin:delivery.ORIGIN,namespace:'/other/'},{},null])assert.throws(()=>delivery.create(contract,cfg),/configuration/);
});

test('canonical path attacks fail closed and never return a URL',()=>{
 const r=rows[0],hash=r.image.sha256;
 const paths=['https://media.ola-hq.com/site-media/v1/collectibles/'+r.image.url,'http://evil.test/x.jpg','//evil.test/x.jpg','../'+r.image.url,'assets/cards/../'+hash+'.jpg','assets/cards/%2e%2e/'+hash+'.jpg','assets\\cards\\'+hash+'.jpg',r.image.url+'?download=1',r.image.url+'#x',' '+r.image.url,r.image.url+'\n','assets//cards/'+hash+'.jpg','assets/cards/'+hash+'.svg','assets/cards/'+hash.toUpperCase()+'.jpg','data:image/jpeg;base64,x','javascript:alert(1)'];
 for(const url of paths){const im={...r.image,url};assert.throws(()=>remote.resolve(r.public_id,im));assert.equal(remote.forRender(r.public_id,im).kind,'placeholder');assert.equal(remote.forRender(r.public_id,im).url,null);}
});

test('unmanifested hashes, wrong record, tampered class/source/qualification/geometry and extra fields reject',()=>{
 const r=rows[0];
 assert.throws(()=>remote.resolve('COL-0000000000000000',r.image),/approved/);
 for(const im of [{...r.image,url:'assets/cards/'+'0'.repeat(64)+'.jpg',sha256:'0'.repeat(64)},{...r.image,sha256:'0'.repeat(64)},{...r.image,source_type:'owner_photo'},{...r.image,source_url:'https://evil.test/'},{...r.image,condition_not_certified:false},{...r.image,width:r.image.width+1},{...r.image,private_note:'x'}]){
  assert.equal(remote.forRender(r.public_id,im).kind,'placeholder');
  assert.match(rv.render({...card(r),images:[im]}),/EXACT PHOTO AWAITING REVIEW/);
 }
});

test('all11 reviewed lot viewports retain integer coordinates, source pixels, aspect and accessible qualifiers',()=>{
 assert.equal(crops.length,11);
 for(const r of crops){
  const d=remote.describe(r.public_id,r.image);assert.deepEqual(d.crop_viewport_xywh,r.image.crop_viewport_xywh);
  assert.deepEqual(d.native_dimensions,r.image.crop_viewport_xywh.slice(2));
  const html=rv.render(card(r));assert.match(html,/<svg class="av-lot-viewport"/);
  assert.ok(html.includes('viewBox="'+r.image.crop_viewport_xywh.join(' ')+'"'));
  assert.ok(html.includes('href="'+d.url+'"'));assert.match(html,/Listing lot-photo crop reference · physical copy unverified/);
  assert.match(html,/no reconstructed pixels/);assert.equal((html.match(/<image /g)||[]).length,1);
 }
});

test('bad lot geometry fails to existing placeholder, never to a whole lot or another card',()=>{
 const r=crops[0];const invalid=[null,{},'0 0 300 400',[0,0,300],[0,0,300,400,5],[true,0,300,400],['0',0,300,400],[.1,0,300,400],[-1,0,300,400],[0,-1,300,400],[0,0,0,400],[0,0,139,400],[0,0,150,199],[999999,0,300,400],[0,0,999999,400],[NaN,0,300,400],[Infinity,0,300,400]];
 for(const crop_viewport_xywh of invalid){const im={...r.image,crop_viewport_xywh};const html=rv.render({...card(r),images:[im]});assert.equal(remote.forRender(r.public_id,im).kind,'placeholder');assert.doesNotMatch(html,/<svg class="av-lot-viewport"|<image /);assert.match(html,/EXACT PHOTO AWAITING REVIEW/);}
 const design=rows.find(r=>r.image.source_type==='design_reference');assert.equal(remote.forRender(design.public_id,{...design.image,crop_viewport_xywh:[0,0,200,300]}).kind,'placeholder');
});

test('default-local rendering keeps every approved canonical bitmap path',()=>{
 for(const r of rows){const html=lv.render(card(r));assert.ok(html.includes(r.image.url));assert.ok(!html.includes(delivery.ORIGIN));}
});

test('actual renderer remote variation changes only delivery URL across all816 records',()=>{
 for(const r of rows){const expected=lv.render(card(r)).split(r.image.url).join(remote.resolve(r.public_id,r.image));assert.equal(rv.render(card(r)),expected);}
});

test('small scans remain native sized and keep source classes and qualification labels',()=>{
 const small=rows.filter(r=>remote.describe(r.public_id,r.image).small_scan);assert.ok(small.length>0);
 for(const r of small){const d=remote.describe(r.public_id,r.image),html=rv.render(card(r));assert.match(html,/Small source scan/);if(!d.crop_viewport_xywh){assert.ok(html.includes('width="'+r.image.width+'"'));assert.ok(html.includes('height="'+r.image.height+'"'));}assert.ok(html.includes(r.image.display_label));}
 const css=read('collectibles/archive-visual.css');assert.match(css,/\.av-design-reference img\{width:auto;height:auto;max-width:100%;max-height:78%/);
});

test('one exact JPEG-in-PNG MIME exception keeps its original path/hash/size and record identity',()=>{
 const url='assets/cards/c73bc066cd7305b2c11adc767ed575122512e2caa552031c1d74a6cc8a487b49.png';const r=rows.find(r=>r.image.url===url);assert.equal(r.public_id,'COL-3447503BF773ACFD');const d=remote.describe(r.public_id,r.image);assert.equal(d.content_type,'image/jpeg');assert.equal(d.bytes,58333);assert.ok(d.url.endsWith('.png'));assert.equal(d.sha256,url.split('/').at(-1).split('.')[0]);
});

test('existing validator continues rejecting remote catalog URLs and unchanged disclosure is never removed',()=>{
 const c=clone(catalog),p=clone(policy);const item=c.items.find(x=>x.images.length);item.images[0].url=remote.resolve(item.public_id,item.images[0]);assert.throws(()=>validatePublicCatalog(c,p),/private\/external or unhashed/);
 for(const r of rows){const html=rv.render(card(r));assert.ok(html.includes(r.image.display_label));assert.match(html,/finish and condition unverified/);if(r.image.source_type==='listing_reference')assert.match(html,/Physical copy, receipt, stock, grade/);else assert.match(html,/Not this physical copy/);}
 assert.deepEqual(catalog,JSON.parse(read('collectibles/catalog.json')));
});

test('missing resolver and actual image/SVG load errors select original honest placeholder',()=>{
 for(const r of [rows[0],crops[0]])assert.match(visual(undefined).render(card(r)),/EXACT PHOTO AWAITING REVIEW/);
 const handlers=[];let replacement='',removed=false;const figure={dataset:{archiveFallback:JSON.stringify({player:'Test',sport:'Soccer'})},insertAdjacentHTML:(_,html)=>replacement=html,remove:()=>removed=true};
 const ctx=vm.createContext({module:{exports:{}},OLACardDelivery:remote,document:{addEventListener:(type,fn)=>{if(type==='error')handlers.push(fn);}}});vm.runInContext(read('collectibles/archive-visual.js'),ctx);
 for(const tagName of ['IMG','image']){replacement='';removed=false;for(const fn of handlers)fn({target:{tagName,closest:s=>s==='.av-photo[data-archive-fallback]'?figure:null}});assert.equal(removed,true);assert.match(replacement,/EXACT PHOTO AWAITING REVIEW/);assert.doesNotMatch(replacement,/<svg class="av-lot-viewport"/);}
});

test('the real deferred bootstrap installs local delivery without network or visitor configuration',()=>{
 const context=vm.createContext({window:{}});
 for(const name of ['card-delivery-contract.js','card-delivery-config.js','card-delivery.js'])vm.runInContext(read('collectibles/'+name),context);
 const r=rows[0];const result=vm.runInContext('window.OLACardDelivery.describe('+JSON.stringify(r.public_id)+','+JSON.stringify(r.image)+')',context);
 assert.equal(result.url,r.image.url);assert.equal(context.window.OLACardDelivery.mode,'existing-relative-delivery');
 assert.equal(typeof context.fetch,'undefined');assert.equal(typeof context.document,'undefined');
 for(const names of [['card-delivery-config.js','card-delivery.js'],['card-delivery-contract.js','card-delivery.js']]){
  const missing=vm.createContext({window:{}});for(const name of names)vm.runInContext(read('collectibles/'+name),missing);
  assert.equal(missing.window.OLACardDelivery.mode,'unavailable');
  const result=vm.runInContext('window.OLACardDelivery.forRender('+JSON.stringify(r.public_id)+','+JSON.stringify(r.image)+')',missing);
  assert.equal(result.kind,'placeholder');
 }
});

test('corrupt trusted-contract structure, mismatched assets and altered listing geometry reject before use',()=>{
 for(const change of [c=>c.asset_count=688,c=>c.record_count=789,c=>c.catalog_sha256='0'.repeat(64),c=>c.assets[0].sha256='0'.repeat(64),c=>c.assets[0].bytes=0,c=>c.assets[0].width='200',c=>c.records[0].image.width+=1,c=>c.records[1].public_id=c.records[0].public_id,c=>c.assets[0].url='https://evil.test/x.jpg',c=>c.records.find(r=>r.image.crop_viewport_xywh).image.crop_viewport_xywh[0]=-1]){
  const c=clone(contract);change(c);assert.throws(()=>delivery.create(c));
 }
});

test('deferred dependencies carry exact byte pins and integrity before the renderer',()=>{
 const html=read('collectibles/index.html');let previous=-1;
 for(const name of ['card-delivery-contract.js','card-delivery-config.js','card-delivery.js']){
  const data=readFileSync('collectibles/'+name),digest=createHash('sha256').update(data).digest('hex').slice(0,12),sri=createHash('sha384').update(data).digest('base64');
  const tag='<script defer src="'+name+'?v='+digest+'" integrity="sha384-'+sri+'" crossorigin="anonymous"></script>';
  const at=html.indexOf(tag);assert.ok(at>previous);previous=at;
 }
 assert.ok(previous<html.indexOf('<script defer src="archive-visual.js?'));
});

+test('browser bootstrap rejects explicit undefined, inherited and malformed configuration in the page realm',()=>{
 const r=rows[0];
 for(const setup of ["window.OLACardDeliveryConfig=undefined", "Object.setPrototypeOf(window,{OLACardDeliveryConfig:{enabled:false,origin:null}})", "window.OLACardDeliveryConfig={}", "window.OLACardDeliveryConfig={enabled:false,origin:'https://media.ola-hq.com'}"]){
  const page=vm.createContext({window:{}});vm.runInContext(read('collectibles/card-delivery-contract.js'),page);vm.runInContext(setup,page);vm.runInContext(read('collectibles/card-delivery.js'),page);
  assert.equal(page.window.OLACardDelivery.mode,'unavailable');
  const result=vm.runInContext('window.OLACardDelivery.forRender('+JSON.stringify(r.public_id)+','+JSON.stringify(r.image)+')',page);assert.equal(result.kind,'placeholder');
 }
});
