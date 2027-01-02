import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
export function canonicalDocument(value,base,site,routes){
 const url=new URL(value,base),root=new URL(site),old=new URL(routes.legacy,root),next=new URL(routes.canonical,root);
 if(url.origin!==old.origin||!url.pathname.startsWith(old.pathname))return url;
 const tail=url.pathname.slice(old.pathname.length),file=tail.endsWith('/')?tail+'index.html':tail||'index.html';
 if(routes.documents.includes(file))url.pathname=next.pathname+tail;
 return url;
}
export function withPolaroidCanonical(html,url){
 const clean=html.replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi,''),tag=`<link rel="canonical" href="${url}">`;
 if(/<\/head\s*>/i.test(clean))return clean.replace(/<\/head\s*>/i,tag+'</head>');
 if(/<title\b/i.test(clean))return clean.replace(/<title\b/i,tag+'<title');
 throw Error('Polaroid document has no metadata insertion point');
}
export function projectPolaroidHTML(html,document,site,routes){
 const base=new URL(routes.legacy+document,site),here=canonicalDocument(base,base,site,routes);
 here.pathname=here.pathname.replace(/\/index\.html$/,'/');
 const local=value=>{if(!value||/^(?:data:|blob:|mailto:|tel:|javascript:)/i.test(value))return value;const url=new URL(value,base);return url.origin===base.origin?url.pathname+url.search+url.hash:url.href;};
 const doc=value=>{if(!value||/^(?:mailto:|tel:|javascript:)/i.test(value))return value;const url=canonicalDocument(value,base,site,routes);return url.origin===base.origin?url.pathname+url.search+url.hash:url.href;};
 const rewriteTag=tag=>{
  const isAnchor=/^<a\b/i.test(tag),isMeta=/^<meta\b/i.test(tag),property=tag.match(/\s(?:property|name)=["']([^"']+)/i)?.[1];
  return tag.replace(/(\s)(href|src|poster|action|data-src|data-poster|srcset|content)(\s*=\s*)(["'])(.*?)\4/gi,(all,space,key,equal,quote,value)=>{
   let next=value;
   if(key.toLowerCase()==='content'){
    if(isMeta&&/^(?:og|twitter):url$/.test(property||''))next=doc(value);
    else if(isMeta&&/^(?:og|twitter):image$/.test(property||''))next=local(value);
    else if(isMeta&&/http-equiv=["']refresh/i.test(tag))next=value.replace(/(url\s*=\s*)(.+)$/i,(_,prefix,url)=>prefix+doc(url));
   }else if(key.toLowerCase()==='srcset'&&!value.includes('data:'))next=value.split(',').map(row=>row.replace(/^(\s*)(\S+)/,(_,pad,url)=>pad+local(url))).join(',');
   else next=isAnchor&&key.toLowerCase()==='href'?doc(value):local(value);
   return space+key+equal+quote+next+quote;
  });
 };
 // Parse tags while leaving script/style bodies and original prose untouched.
 let result=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<[^>]+>/gi,(chunk,raw)=>{
  if(chunk.startsWith('<!--'))return chunk;
  if(raw){const end=chunk.indexOf('>')+1;return rewriteTag(chunk.slice(0,end))+chunk.slice(end);}
  return rewriteTag(chunk);
 });
 return withPolaroidCanonical(result,here.href);
}
export function projectPolaroidDocuments(output,site){
 const routes=JSON.parse(readFileSync(join(output,'our-polaroid-project/document-routes.json'),'utf8'));
 for(const path of routes.documents){
  const original=join(output,routes.legacy,path),alias=join(output,routes.canonical,path),html=readFileSync(original,'utf8');
  mkdirSync(dirname(alias),{recursive:true});writeFileSync(alias,projectPolaroidHTML(html,path,site,routes));
  // Legacy document stays functional, with only an explicit canonical metadata link.
  const canonical=new URL(routes.canonical+path.replace(/index\.html$/,''),site).href;
  writeFileSync(original,withPolaroidCanonical(html,canonical));
 }
 return routes.documents.map(path=>routes.canonical+path);
}
