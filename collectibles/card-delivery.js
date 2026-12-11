/* DEFAULT-LOCAL CARD DELIVERY. No network, DOM, storage or account actions.
 * The caller supplies the reviewed, hash-bound contract. This is not a loader
 * for untrusted policy files. Only the verified projection may enable delivery.
 */
(function(root){'use strict';
const ORIGIN='https://media.ola-hq.com';
const PREFIX='/site-media/v1/collectibles/';
const CATALOG_SHA='3b54244b8c0df79cf9811be35de77b1ec5135d0a58ec408c985317473e61c012';
const PATH=/^assets\/cards\/([a-f0-9]{64})\.(jpg|png|webp)$/;
const fail=message=>{throw new TypeError('Card delivery: '+message);};
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const keys=(x,allowed)=>plain(x)&&Object.keys(x).length===allowed.length&&Object.keys(x).every(k=>allowed.includes(k));
function stable(x){
 if(x===null||['string','boolean'].includes(typeof x))return JSON.stringify(x);
 if(typeof x==='number'&&Number.isFinite(x))return JSON.stringify(x);
 if(Array.isArray(x))return '['+x.map(stable).join(',')+']';
 if(plain(x))return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';
 return fail('non-JSON policy value');
}
function geometry(im){
 if(!Number.isSafeInteger(im.width)||!Number.isSafeInteger(im.height)||Math.min(im.width,im.height)<140||Math.max(im.width,im.height)<200)return fail('invalid source dimensions');
 if(!Object.hasOwn(im,'crop_viewport_xywh'))return null;
 const v=im.crop_viewport_xywh;
 if(im.source_type!=='listing_reference'||!Array.isArray(v)||v.length!==4||!v.every(Number.isSafeInteger))return fail('invalid listing viewport');
 const [x,y,w,h]=v;
 if(x<0||y<0||Math.min(w,h)<140||Math.max(w,h)<200||x+w>im.width||y+h>im.height)return fail('viewport bounds');
 return v.slice();
}
function create(contract,config={enabled:false,origin:null}){
 if(!keys(config,['enabled','origin'])||typeof config.enabled!=='boolean'||(config.enabled?config.origin!==ORIGIN:config.origin!==null))return fail('origin configuration not exact');
 if(!keys(contract,['schema','catalog_sha256','asset_count','record_count','assets','records'])||contract.schema!=='ola-card-delivery-v1'||contract.catalog_sha256!==CATALOG_SHA||contract.asset_count!==715||contract.record_count!==826||!Array.isArray(contract.assets)||!Array.isArray(contract.records)||contract.assets.length!==715||contract.records.length!==826)return fail('unreviewed card contract');
 const assets=new Map(),records=new Map();
 for(const input of contract.assets){
  if(!keys(input,['url','sha256','bytes','width','height','content_type']))return fail('asset policy fields');
  const match=typeof input.url==='string'&&input.url.match(PATH);
  if(!match||input.sha256!==match[1]||!Number.isSafeInteger(input.bytes)||input.bytes<=0||!['image/jpeg','image/png','image/webp'].includes(input.content_type)||assets.has(input.url))return fail('unmanifested or invalid asset');
  geometry(input);
  assets.set(input.url,Object.freeze({...input}));
 }
 const used=new Set();
 for(const input of contract.records){
  if(!keys(input,['public_id','image'])||!/^COL-[A-F0-9]{16}$/.test(input.public_id)||records.has(input.public_id)||!plain(input.image))return fail('invalid record approval');
  const im=JSON.parse(stable(input.image)),a=assets.get(im.url);
  if(!a||im.sha256!==a.sha256||im.width!==a.width||im.height!==a.height||im.side!=='front'||!['design_reference','listing_reference'].includes(im.source_type))return fail('record asset mismatch');
  geometry(im);
  records.set(input.public_id,{image:im,fingerprint:stable(im)});used.add(im.url);
 }
 if(used.size!==715)return fail('orphan contract asset');
 const remote=config.enabled; // Captured immutable primitive; later caller mutation cannot activate it.
 function describe(publicId,image){
  if(!plain(image)||typeof image.url!=='string'||!PATH.test(image.url))return fail('canonical URL must remain relative');
  geometry(image);
  const record=records.get(publicId),a=assets.get(image.url);
  if(!record||!a||stable(image)!==record.fingerprint)return fail('image not approved for this record');
  const crop=geometry(record.image),native=crop?crop.slice(2):[a.width,a.height];
  return Object.freeze({kind:'image',url:remote?ORIGIN+PREFIX+a.url:a.url,canonical_url:a.url,sha256:a.sha256,bytes:a.bytes,content_type:a.content_type,source_dimensions:Object.freeze([a.width,a.height]),native_dimensions:Object.freeze(native),small_scan:Math.max(...native)<=300,crop_viewport_xywh:crop?Object.freeze(crop):null});
 }
 function forRender(publicId,image){
  try{return describe(publicId,image);}catch(error){if(!(error instanceof TypeError))throw error;return Object.freeze({kind:'placeholder',url:null,reason:'Image delivery identity or policy unavailable'});}
 }
 return Object.freeze({mode:remote?'reviewed-r2-delivery':'existing-relative-delivery',describe,forRender,resolve:(id,image)=>describe(id,image).url});
}
const api=Object.freeze({create,geometry,ORIGIN,PREFIX,CATALOG_SHA});
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else {
 root.OLACardDeliveryFactory=api;
 try{if(!Object.hasOwn(root,'OLACardDeliveryConfig')||!keys(root.OLACardDeliveryConfig,['enabled','origin']))fail('explicit browser configuration required');root.OLACardDelivery=api.create(root.OLAReviewedCardContract,root.OLACardDeliveryConfig);}
 catch(error){root.OLACardDelivery=Object.freeze({mode:'unavailable',forRender:()=>Object.freeze({kind:'placeholder',url:null,reason:'Reviewed image delivery policy unavailable'})});}
}
})(typeof window!=='undefined'?window:this);
