// Exact reviewed card identities; no general Collectibles/media URL exemption.
import {createHash} from 'node:crypto';
import vm from 'node:vm';
export const CARD_IDENTITY_PATHS=Object.freeze(['collectibles/catalog.json','collectibles/catalog-policy.json','collectibles/card-delivery-contract.js']);
export const CARD_SOURCE_HASHES=Object.freeze({
 'collectibles/showroom.js':'0815875dfab4b2cf27c47272463238a3c8ec4703212528e8eafe1b16b80ceece',
 'collectibles/catalog.json':'5844fe166501bd533fd80df4a0bdcfc84350fa0b91843d616a5500d50e0ddd9f',
 'collectibles/catalog-policy.json':'a93b425d916c5970542ffb050740563525ccbdad1bf20c85cbfe551745743c0e',
 'collectibles/card-delivery-contract.js':'eecb669e599b144898027774938bcd322ca11369a3084b355b02da349aa881ec',
 'collectibles/card-delivery.js':'7c8a522947b7f617a4fc2749c1e2d0e131962783de6469616e67754b2a32b877',
 'collectibles/card-delivery-config.js':'c5332d8f2a3063fd5548f4696f9d0dee53a6616689fa1e28a94b578f55330e98',
 'collectibles/archive-visual.js':'24ae55408dce0868022866f501179809c5f55259c3cfa27b38cb6239c4649b3f'
});
const digest=(text,algorithm='sha256',format='hex')=>createHash(algorithm).update(text).digest(format);
function scriptTag(path,text){return `<script defer src="${path}?v=${digest(text).slice(0,12)}" integrity="sha384-${digest(text,'sha384','base64')}" crossorigin="anonymous"></script>`;}
function cardTags(files){
 const names=['card-delivery-contract.js','card-delivery-config.js','card-delivery.js'];
 const html=files.get('collectibles/index.html');if(typeof html!=='string')throw Error('Missing card entrypoint');let previous=-1;
 for(const name of names){const tag=scriptTag(name,files.get('collectibles/'+name)),at=html.indexOf(tag);
  const refs=[...html.matchAll(/\bsrc=["']([^"']+)["']/g)].filter(match=>{try{return decodeURIComponent(new URL(match[1],'https://ola-hq.github.io/ola-hq/collectibles/').pathname.split('/').at(-1))===name;}catch{return false;}});
  if(at<0||at<=previous||html.indexOf(tag,at+1)>=0||refs.length!==1)throw Error('Card cache/SRI/order closure mismatch: '+name);
  previous=at;
 }
 for(const name of ['archive-visual.js','showroom.js']){const tag=`<script defer src="${name}?v=${digest(files.get('collectibles/'+name)).slice(0,12)}"></script>`,at=html.indexOf(tag);if(at<=previous||html.indexOf(tag,at+1)>=0)throw Error('Card renderer cache/order closure mismatch: '+name);previous=at;}
}
export function selectReviewedCards(files,entries,enabled=false){
 if(typeof enabled!=='boolean')throw Error('Invalid exact card delivery flag');if(!enabled)return null;
 for(const [path,sha]of Object.entries(CARD_SOURCE_HASHES))if(typeof files.get(path)!=='string'||digest(files.get(path))!==sha)throw Error('Unreviewed card identity/runtime: '+path);
 cardTags(files);
 // Execute only the exact reviewed C1 factory and contract, in one realm, using its actual API.
 const context={window:{},catalogText:files.get('collectibles/catalog.json')};
 const serialized=vm.runInNewContext(files.get('collectibles/card-delivery-contract.js')+'\n'+files.get('collectibles/card-delivery.js')+`\nconst catalog=JSON.parse(catalogText),contract=window.OLAReviewedCardContract,resolver=window.OLACardDeliveryFactory.create(contract,{enabled:false,origin:null});
 if(catalog.items.length!==1782)throw Error('Card catalogue count');let pictured=0;
 for(const item of catalog.items){if(item.images.length)pictured++;for(const image of item.images)resolver.describe(item.public_id,image);}
 if(pictured!==816)throw Error('Card pictured count');JSON.stringify(contract);`,context,{timeout:2000});
 const contract=JSON.parse(serialized),registry=new Map(entries.map(row=>[row.path,row])),rows=[];
 for(const asset of contract.assets){const path='collectibles/'+asset.url,row=registry.get(path);
  if(!row||row.key!=='site-media/v1/'+path||row.sha256!==asset.sha256||row.bytes!==asset.bytes||row.mime!==asset.content_type||!/^([a-f0-9]{40})$/.test(row.gitBlob))throw Error('Unbound exact card media: '+path);
  rows.push(row);
 }
 if(rows.length!==711||new Set(rows.map(row=>row.path)).size!==711)throw Error('Exact card media count');
 return {rows,paths:new Set(rows.map(row=>row.path)),identityPaths:new Set(CARD_IDENTITY_PATHS)};
}
export function finishReviewedCards(plan,files,selection,verifiedRows){
 if(!selection)return;
 if(verifiedRows!==plan.excluded.length)throw Error('Card remote verification is incomplete');
 // Called by prepareMediaProjection only after the unchanged remote body/header verifier succeeds.
 if(selection.rows.some(row=>!plan.excluded.some(excluded=>excluded.path===row.path)))throw Error('Incomplete exact card projection');
 const path='collectibles/card-delivery-config.js',original=files.get(path);
 if(digest(original)!==CARD_SOURCE_HASHES[path])throw Error('Card source config advanced');
 const active=original.replace('{"enabled":false,"origin":null}','{"enabled":true,"origin":"https://media.ola-hq.com"}');
 if(active===original)throw Error('Card config format changed');
 const before=scriptTag('card-delivery-config.js',original),after=scriptTag('card-delivery-config.js',active),html=plan.writes.get('collectibles/index.html')||files.get('collectibles/index.html');
 if(html.split(before).length!==2)throw Error('Card config cache/SRI closure changed');
 plan.writes.set(path,active);plan.writes.set('collectibles/index.html',html.replace(before,after));
}
