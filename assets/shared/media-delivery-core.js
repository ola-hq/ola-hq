// Exact logical identities remain on the site; only reviewed delivery URLs move.
export const MEDIA_ORIGIN='https://media.ola-hq.com/site-media/v1/';
export function createMediaDelivery({enabled=false,root,entries=[],origin=MEDIA_ORIGIN}={}){
 if(origin!==MEDIA_ORIGIN)throw Error('Unapproved media origin');
 const site=new URL(root),remote=new URL(origin),byPath=new Map();
 const validPath=p=>typeof p==='string'&&!p.startsWith('/')&&!/[\\%?#]/.test(p)&&!p.split('/').some(x=>!x||x==='.'||x==='..');
 for(const row of entries){
  if(!validPath(row.path)||row.key!=='site-media/v1/'+row.path||!/^[a-f0-9]{64}$/.test(row.sha256)||!Number.isSafeInteger(row.bytes)||row.bytes<=0||!/^[-\w.+]+\/[-\w.+]+$/.test(row.mime)||byPath.has(row.path))throw Error('Invalid public media binding');
  byPath.set(row.path,Object.freeze({...row}));
 }
 function resolve(value,base=site){
  const url=new URL(value,base);if(url.username||url.password)return null;
  // Encoded separators/dot segments and lookalike origins are never aliases.
  const spelling=String(value);if(/%(?:2e|2f|5c|25)/i.test(spelling)||spelling.includes('\\'))return null;
  if(url.origin===site.origin&&url.pathname.startsWith(site.pathname)){
   const path=decodeURIComponent(url.pathname.slice(site.pathname.length));
   return byPath.has(path)?{row:byPath.get(path),url,remote:false}:null;
  }
  if(enabled&&url.origin===remote.origin&&url.pathname.startsWith(remote.pathname)){
   const path=decodeURIComponent(url.pathname.slice(remote.pathname.length));
   return byPath.has(path)?{row:byPath.get(path),url,remote:true}:null;
  }
  return null;
 }
 function url(value,base=site){
  if(!enabled)return value;
  const binding=resolve(value,base);if(!binding)return value;
  const result=new URL(binding.row.path,remote);result.search=binding.url.search;result.hash=binding.url.hash;return result.href;
 }
 function canonical(value,base=site){
  const binding=resolve(value,base);if(!binding?.remote)return new URL(value,base).href;
  const result=new URL(binding.row.path,site);result.search=binding.url.search;result.hash=binding.url.hash;return result.href;
 }
 function isRemote(value,base=site){return !!resolve(value,base)?.remote;}
 function allowed(value,base=site){const target=new URL(value,base);return target.origin===site.origin||isRemote(value,base);}
 function setSource(element,value,base=site){
  const target=url(value,base);
  if(enabled&&!allowed(target,base))throw Error('Unapproved media source');
  // Required before src/load for Web Audio and canvas/WebGL uploads.
  if(isRemote(target,base))element.crossOrigin='anonymous';
  else if(element.crossOrigin==='anonymous')element.removeAttribute('crossorigin');
  element.src=target;return target;
 }
 return Object.freeze({enabled,url,canonical,isRemote,allowed,setSource,resolve});
}
