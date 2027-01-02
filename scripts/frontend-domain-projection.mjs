import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,relative} from 'node:path';
const OLD='https://ola-hq.github.io/ola-hq',NEW='https://ola-hq.com';
export function siteTarget(value='github-project'){
 if(!['github-project','custom-root'].includes(value))throw Error('Unknown OLA frontend target');
 return value;
}
export function targetURL(value,target){
 siteTarget(target);if(target==='github-project'||typeof value!=='string')return value;
 // Prefix-bound URL fields only: never source prose, script literals, sibling repos or credits.
 for(const [from,to] of [[OLD,NEW],['/ola-hq','']]){
  if(value===from||value.startsWith(from+'/')||value.startsWith(from+'?')||value.startsWith(from+'#')){
   const suffix=value.slice(from.length);if(suffix.startsWith('//'))throw Error('Unsafe doubled frontend slash');return to+(suffix.startsWith('/')?suffix:'/'+suffix);
  }
 }
 return value;
}
export function targetCSS(css,target){
 siteTarget(target);if(target==='github-project')return css;
 return css.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s'"()]*))\s*\)/gi,(whole,double,single,bare)=>{
  const value=double??single??bare,next=targetURL(value,target);if(next===value)return whole;
  return whole.replace(value,next);
 });
}
function targetTag(tag,target){
 const meta=/^<meta\b/i.test(tag),property=tag.match(/\s(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
 const refresh=meta&&/\shttp-equiv\s*=\s*["']refresh["']/i.test(tag);
 return tag.replace(/(\s)([A-Za-z_:][-A-Za-z0-9_:.]*)(\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g,(whole,space,name,equal,double,single,bare)=>{
  const key=name.toLowerCase(),value=double??single??bare,quote=double!==undefined?'"':single!==undefined?"'":'';let next=value;
  if(['href','src','action','poster','data-src','data-poster','data-hq-href'].includes(key))next=targetURL(value,target);
  else if(key==='srcset'&&!/data:/i.test(value))next=value.split(',').map(part=>part.replace(/^(\s*)(\S+)/,(_all,padding,url)=>padding+targetURL(url,target))).join(',');
  else if(key==='style')next=targetCSS(value,target);
  else if(meta&&key==='content'&&['og:url','og:image','twitter:url','twitter:image'].includes(property))next=targetURL(value,target);
  else if(refresh&&key==='content')next=value.replace(/^(\s*\d+(?:\.\d+)?\s*;\s*url\s*=\s*)(.*)$/i,(_all,prefix,url)=>prefix+targetURL(url,target));
  return next===value?whole:space+name+equal+quote+next+quote;
 });
}
export function targetHTML(html,target){
 siteTarget(target);if(target==='github-project')return html;
 return html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<[^>]+>/gi,(chunk,raw)=>{
  if(chunk.startsWith('<!--'))return chunk;
  if(raw){const cut=chunk.indexOf('>')+1,closing=chunk.match(/<\/(?:script|style)\s*>$/i)[0];
   const body=chunk.slice(cut,-closing.length);return targetTag(chunk.slice(0,cut),target)+(raw.toLowerCase()==='style'?targetCSS(body,target):body)+closing;}
  return targetTag(chunk,target);
 });
}
export function targetHQManifest(manifest,target){
 siteTarget(target);if(target==='github-project')return manifest;
 if(manifest.id!=='/ola-hq/app/'||manifest.start_url!=='/ola-hq/app/'||manifest.scope!=='/ola-hq/')throw Error('Unexpected HQ app manifest base');
 return {...manifest,id:'/app/',start_url:'/app/',scope:'/'};
}
export function finishFrontendTarget(output,target='github-project'){
 siteTarget(target);const result={target,html:0,css:0,manifests:0};if(target==='github-project')return result;
 function visit(folder){for(const item of readdirSync(folder,{withFileTypes:true})){
  const file=join(folder,item.name);if(item.isDirectory()){visit(file);continue;}
  const path=relative(output,file).split('\\').join('/');
  // Embedded private documents and admin wrappers have independent routing contracts.
  if(['studio/arcade/index.html','lab/arcade/index.html','lab/musica-axolotl/index.html','lab/musica-axolotl/press.html'].includes(path)||(path==='lab/wave-relay/index.html'||path==='lab/games/index.html'||path==='lab/flight/index.html'||path==='lab/wave-relay-pocket/index.html'||path==='lab/pnut/index.html')||path.startsWith('private-tools/'))continue;
  const kind=item.name.endsWith('.html')?'html':item.name.endsWith('.css')?'css':null;
  if(kind){const before=readFileSync(file,'utf8'),after=kind==='html'?targetHTML(before,target):targetCSS(before,target);if(after!==before){writeFileSync(file,after);result[kind]++;}}
  else if(path==='app/manifest.webmanifest'){const before=JSON.parse(readFileSync(file,'utf8'));writeFileSync(file,JSON.stringify(targetHQManifest(before,target),null,2)+'\n');result.manifests++;}
 }}visit(output);return result;
}
