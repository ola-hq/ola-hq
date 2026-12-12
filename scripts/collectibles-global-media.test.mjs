import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {compileMediaProjection,validateConfig,verifyRemoteBindings,assertProjectionBudget} from './media-delivery-projection.mjs';
import {MEDIA_ORIGIN} from '../assets/shared/media-delivery-core.js';
import {frontendOrigin as validateFrontendOrigin} from './pages-frontend-target.mjs';
import {selectReviewedCards,CARD_SOURCE_HASHES} from './collectibles-media-projection.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),clone=x=>JSON.parse(JSON.stringify(x));
const entries=JSON.parse(read('data/media-delivery-manifest.json')).files;
const paths=[...Object.keys(CARD_SOURCE_HASHES),'collectibles/index.html','analytics/recovery/public-state-policy.json'];
const fixture=()=>new Map(paths.map(p=>[p,read(p)]));
const cards=entries.filter(r=>r.path.startsWith('collectibles/assets/cards/'));
const sha=(text,alg='sha256',format='hex')=>createHash(alg).update(text).digest(format);
test('compiler default and explicit OFF mode retain all711 copies while global R2 stays active',()=>{
 const sourceConfig=JSON.parse(read('data/media-delivery-config.json'));validateConfig(sourceConfig);assert.equal(sourceConfig.enabled,true);const config={...sourceConfig,cardDelivery:false};validateConfig(config);
 const files=fixture(),a=compileMediaProjection(files,entries),b=compileMediaProjection(files,entries,{cardDelivery:false});
 assert.deepEqual(a.excluded,b.excluded);assert.deepEqual([...a.writes],[...b.writes]);assert.ok(cards.every(row=>a.retained.some(r=>r.path===row.path)));assert.equal(a.excluded.some(r=>r.path.startsWith('collectibles/')),false);
 assert.equal(a.writes.has('collectibles/card-delivery-config.js'),false);assert.equal(selectReviewedCards(new Map(),[],false),null);
 for(const cardDelivery of ['true',1,null,{},[]])assert.throws(()=>validateConfig({...config,cardDelivery}),/card delivery flag/);
 assert.throws(()=>validateConfig({...config,enabled:false,cardDelivery:true}),/card delivery flag/);assert.throws(()=>validateConfig({...config,origin:'https://elsewhere.invalid/',cardDelivery:true}),/configuration/);
 const inherited=Object.assign(Object.create({cardDelivery:true}),config);delete inherited.cardDelivery;assert.throws(()=>validateConfig(inherited),/card delivery flag/);
});
test('exact711 active compiler preserves canonical catalog/policy/contract and all816 approvals/11 SVG crops',()=>{
 assert.equal(cards.length,711);assert.equal(cards.reduce((n,r)=>n+r.bytes,0),138_026_832);
 const files=fixture(),saved=new Map(files),plan=compileMediaProjection(files,entries,{cardDelivery:true});
 assert.equal(plan.excluded.filter(r=>r.path.startsWith('collectibles/')).length,711);assert.equal(plan.downloads.size,0);assert.deepEqual(plan.unresolvedLocal,[]);
 for(const p of ['collectibles/catalog.json','collectibles/catalog-policy.json','collectibles/card-delivery-contract.js'])assert.equal(plan.writes.has(p),false);
 assert.deepEqual(files,saved);assert.equal(plan.writes.has('collectibles/card-delivery-config.js'),false);
 const context={window:{}};vm.runInNewContext(files.get('collectibles/card-delivery-contract.js')+'\n'+files.get('collectibles/card-delivery.js'),context);
 const contract=context.window.OLAReviewedCardContract;assert.equal(contract.records.length,816);assert.equal(contract.records.filter(r=>r.image.crop_viewport_xywh).length,11);
 assert.equal(cards.find(r=>r.path.endsWith('c73bc066cd7305b2c11adc767ed575122512e2caa552031c1d74a6cc8a487b49.png')).mime,'image/jpeg');
});
test('corrupt identity bytes/schema/runtime/config or media metadata stop exact card activation',()=>{
 assert.ok(Object.isFrozen(CARD_SOURCE_HASHES));assert.throws(()=>{CARD_SOURCE_HASHES['collectibles/catalog.json']='0'.repeat(64);},TypeError);
 for(const path of Object.keys(CARD_SOURCE_HASHES)){const f=fixture();f.set(path,f.get(path)+' ');assert.throws(()=>compileMediaProjection(f,entries,{cardDelivery:true}),/Unreviewed card/);}
 const f=fixture(),catalog=JSON.parse(f.get('collectibles/catalog.json'));catalog.items[0].unreviewedURL='https://evil.invalid/a.jpg';f.set('collectibles/catalog.json',JSON.stringify(catalog));assert.throws(()=>compileMediaProjection(f,entries,{cardDelivery:true}),/Unreviewed card/);
 for(const update of [{mime:'image/png'},{bytes:0},{sha256:'0'.repeat(64)},{gitBlob:'bad'}]){const changed=clone(entries),r=changed.find(r=>r.path===cards[0].path);Object.assign(r,update);assert.throws(()=>compileMediaProjection(fixture(),changed,{cardDelivery:true}),/Unbound exact card/);}
 assert.throws(()=>compileMediaProjection(fixture(),entries.filter(r=>r.path!==cards[0].path),{cardDelivery:true}),/Unbound exact card/);
});
test('a second actual local consumer fails exact711 cutover; unknown cards/brand/cursors/models stay local',()=>{
 for(const [path,body]of [['second.js',`const image="${cards[0].path}";`],['second.json',JSON.stringify({src:cards[0].path})],['second.html',`<img src="${cards[0].path}">`],['collectibles/other-contract.js',`const canonical="assets/cards/${cards[0].path.split('/').at(-1)}";`]]){
  const f=fixture();f.set(path,body);assert.throws(()=>compileMediaProjection(f,entries,{cardDelivery:true}),/second\/unresolved card consumer/);
 }
 const held=['collectibles/assets/cards/'+('0'.repeat(64))+'.jpg','collectibles/assets/brand/kept.png','assets/shared/cursor-charms-v13/heart.png','assets/models/kept.glb'];
 const extra=held.map(path=>({path,key:'site-media/v1/'+path,bytes:3,sha256:sha('abc'),mime:path.endsWith('.glb')?'model/gltf-binary':'image/jpeg',gitBlob:'0'.repeat(40)})),f=fixture();f.set('other.html',held.map(path=>`<img src="${path}">`).join(''));
 const plan=compileMediaProjection(f,[...entries,...extra],{cardDelivery:true});for(const path of held)assert.ok(!plan.excluded.some(r=>r.path===path));
});
test('enabled config generation waits for verification count and replaces only its matching12pin/SHA384 tag',()=>{
 const files=fixture(),plan=compileMediaProjection(files,entries,{cardDelivery:true}),old=files.get('collectibles/index.html');assert.throws(()=>plan.finishCards(),/verification is incomplete/);assert.throws(()=>plan.finishCards(710),/verification is incomplete/);assert.equal(plan.writes.has('collectibles/card-delivery-config.js'),false);
 plan.finishCards(plan.excluded.length);const config=plan.writes.get('collectibles/card-delivery-config.js'),html=plan.writes.get('collectibles/index.html');assert.ok(config.includes('"enabled":true,"origin":"https://media.ola-hq.com"'));
 const before=files.get('collectibles/card-delivery-config.js');assert.equal(html.replace(sha(config).slice(0,12),sha(before).slice(0,12)).replace(sha(config,'sha384','base64'),sha(before,'sha384','base64')),old);assert.ok(html.includes('showroom.js?v=0815875dfab4'));
 for(const replace of [text=>text.replace('card-delivery-config.js?v=','card-delivery-config.js?v=stale'),text=>text.replace('integrity="sha384-','integrity="sha384-bad'),text=>text.replace(/(<script defer src="card-delivery-contract[^>]+><\/script>)/,'$1$1'),text=>text+'<script src="https://evil.invalid/card-delivery.js"></script>']){const f=fixture();f.set('collectibles/index.html',replace(f.get('collectibles/index.html')));assert.throws(()=>compileMediaProjection(f,entries,{cardDelivery:true}),/closure mismatch/);}
});
test('actual prepare sequence verifies remote bindings before generating card config or applying exclusions',async()=>{
 const source=read('scripts/media-delivery-projection.mjs'),body=source.slice(source.indexOf('export async function prepareMediaProjection(')).replace(/^export async function prepareMediaProjection\(output,source,\{frontendOrigin=MEDIA_REQUEST_ORIGIN\}=\{\}\)\{/,'').replace(/\}\s*$/,'');
 const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor,files=fixture(),config={...JSON.parse(read('data/media-delivery-config.json')),cardDelivery:true};let plan,checked=false;
 const prepare=new AsyncFunction('output','source','readFileSync','join','validateConfig','execFileSync','textFiles','compileMediaProjection','totalBytes','assertProjectionBudget','verifyRemoteBindings','MEDIA_ORIGIN','writeFileSync','rmSync','frontendOrigin','validateFrontendOrigin',body);
 const invoke=verify=>prepare('fixture','reviewed',p=>p.endsWith('media-delivery-config.json')?JSON.stringify(config):p.endsWith('media-delivery-manifest.json')?JSON.stringify({files:entries}):'{"albums":[]}',(...a)=>a.join('/'),validateConfig,()=>entries.map(r=>'100644 blob '+r.gitBlob+'\t'+r.path).join('\n'),()=>files,(...args)=>(plan=compileMediaProjection(...args)),()=>150_000_000,assertProjectionBudget,verify,MEDIA_ORIGIN,()=>{assert.equal(checked,true);},()=>{assert.equal(checked,true);},'https://ola-hq.github.io',validateFrontendOrigin);
 await assert.rejects(invoke(async()=>{assert.equal(plan.writes.has('collectibles/card-delivery-config.js'),false);throw Error('controlled verification failure');}),/controlled verification failure/);assert.equal(plan.writes.has('collectibles/card-delivery-config.js'),false);
 const result=await invoke(async rows=>{assert.equal(plan.writes.has('collectibles/card-delivery-config.js'),false);assert.equal(rows.filter(r=>r.path.startsWith('collectibles/')).length,711);checked=true;return rows.length;});assert.ok(plan.writes.get('collectibles/card-delivery-config.js').includes('"enabled":true'));result.apply();
});
test('real single additive card bytes use unchanged conditional-Origin MIME/body verification offline',async()=>{
 const path='collectibles/assets/cards/5219028e36ca6a3a2c68443dbf84a0507e00bebede0c9b4727747616c1d9595e.jpg',row=cards.find(r=>r.path===path),bytes=readFileSync(new URL('../'+path,import.meta.url));let calls=0;
 const fetcher=async(url,options)=>{calls++;assert.equal(options.headers.Origin,'https://ola-hq.github.io');assert.equal(options.redirect,'error');return {ok:true,url,headers:new Headers({'content-type':row.mime,...(options.headers.Origin?{'access-control-allow-origin':options.headers.Origin}:{})}),body:(async function*(){yield bytes;})()};};
 assert.equal(await verifyRemoteBindings([row],{fetcher}),1);assert.equal(calls,1);await assert.rejects(verifyRemoteBindings([{...row,mime:'image/png'}],{fetcher}),/MIME\/CORS/);
});
