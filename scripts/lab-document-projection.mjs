import {readFileSync,writeFileSync,readdirSync,lstatSync,mkdirSync,renameSync,copyFileSync,existsSync} from 'node:fs';
import {join,dirname,relative,posix} from 'node:path';
import {createHash} from 'node:crypto';
const routeMap=JSON.parse(readFileSync(new URL('./lab-routes.json',import.meta.url),'utf8'));
if(routeMap.canonical!=='lab/'||routeMap.legacy!=='studio/')throw Error('Unexpected Lab route family');
export const LAB_ROUTES=Object.freeze(routeMap);
const documents=new Map(routeMap.documents.flatMap(name=>{
 const old='studio/'+name,folder=old.replace(/index\.html$/,'');
 const target='lab/'+name.replace(/index\.html$/,'');
 return [[old,target],[folder,target],[folder.replace(/\/$/,''),target]];
}));
const standalone=new Set(['studio/arcade/index.html','lab/arcade/index.html','lab/musica-axolotl/index.html','lab/musica-axolotl/press.html']);
const publicGames=routeMap.publicGames??{};
const publicAudio=routeMap.publicAudio??{};
const audioEntries=Object.entries(publicAudio);
if(audioEntries.length!==0&&audioEntries.length!==4)throw Error('Unexpected public game audio count');
for(const [canonical,binding]of audioEntries){
 if(canonical!=='lab/'+binding.source||!/^games\/music\/[a-z]+(?:-[a-z]+)*-[a-f0-9]{12}\.m4a$/.test(binding.source)||binding.mime!=='audio/mp4'||!Number.isSafeInteger(binding.bytes)||binding.bytes<=0||!/^[a-f0-9]{64}$/.test(binding.sha256)||!binding.source.endsWith('-'+binding.sha256.slice(0,12)+'.m4a'))throw Error('Unbound public game audio declaration');
}
const audioSources=new Set(audioEntries.map(([,binding])=>binding.source));
for(const name of routeMap.publicFiles)if(/\.(?:m4a|mp3|ogg|wav)$/i.test(name)&&!audioSources.has(name))throw Error('Unmapped public game audio source');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export function verifyLabStandalone(output,expected){
 for(const [name,sha]of Object.entries(expected))if(digest(readFileSync(join(output,name)))!==sha)throw Error('Standalone Lab bytes changed: '+name);
 return Object.keys(expected).length;
}
export function canonicalLabHref(value,sourcePath){
 if(typeof value!=='string'||!value||value.startsWith('#'))return value;
 const at=value.search(/[?#]/),path=at<0?value:value.slice(0,at),tail=at<0?'':value.slice(at);
 let url;try{url=new URL(path,'https://projection.invalid/'+sourcePath);}catch{return value;}
 if(url.protocol!=='https:')return value;
 let prefix='',local;
 if(url.origin==='https://projection.invalid'){
  prefix=url.pathname.startsWith('/ola-hq/')?'/ola-hq/':'/';local=url.pathname.slice(prefix.length);
 }else if(url.origin==='https://ola-hq.com'){prefix='/';local=url.pathname.slice(1);}
 else if(url.origin==='https://ola-hq.github.io'&&url.pathname.startsWith('/ola-hq/')){prefix='/ola-hq/';local=url.pathname.slice(prefix.length);}
 else return value;
 const target=documents.get(local);if(!target)return value;
 if(path.startsWith('//'))return '//'+url.host+prefix+target+tail;
 if(/^https:\/\//i.test(path))return url.origin+prefix+target+tail;
 if(path.startsWith('/'))return prefix+target+tail;
 let next=posix.relative(posix.dirname(sourcePath),target.replace(/\/$/,''));
 if(!next)next='.';return next+'/'+tail;
}
export function rewriteLabLinks(html,sourcePath){
 if(standalone.has(sourcePath)||Object.hasOwn(publicGames,sourcePath)||sourcePath.startsWith('private-tools/'))return html;
 return html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<(?:[^>"']|"[^"]*"|'[^']*')+>/gi,(chunk,raw)=>{
  if(raw||chunk.startsWith('<!--'))return chunk;
  const anchor=/^<a\b/i.test(chunk);if(anchor&&/\sdownload(?:\s|=|>)/i.test(chunk))return chunk;
  return chunk.replace(/(\s)([A-Za-z_:][-A-Za-z0-9_:.]*)(\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g,(all,space,name,equal,double,single,bare)=>{
   const key=name.toLowerCase();if(!(anchor&&key==='href')&&key!=='data-hq-href')return all;
   const value=double??single??bare,next=canonicalLabHref(value,sourcePath);if(next===value)return all;
   const quote=double!==undefined?'"':single!==undefined?"'":'';return space+name+equal+quote+next+quote;
  });
 });
}
function canonicalTag(html,url){
 const tag='<link rel="canonical" href="'+url+'">';
 return /<link\b[^>]*\brel=["']canonical["'][^>]*>/i.test(html)?html.replace(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i,tag):html.replace(/<\/head\s*>/i,tag+'</head>');
}
export function legacyLabRedirect(sourcePath,site){
 const target=documents.get(sourcePath);if(!target||sourcePath==='studio/arcade/index.html')throw Error('Not a redirect-only Lab document');
 let href=posix.relative(posix.dirname(sourcePath),target.replace(/\/$/,''))+'/';
 const canonical=new URL(target,site).href;
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OLA Labs</title><link rel="canonical" href="'+canonical+'"><meta http-equiv="refresh" content="0; url='+href+'"><script>const target=new URL('+JSON.stringify(href)+',location.href);target.search=location.search;target.hash=location.hash;location.replace(target.href);</script></head><body><a href="'+href+'">Continue to OLA Labs</a></body></html>\n';
}
export function projectLabDocuments(output,site='https://ola-hq.com/'){
 if(!['https://ola-hq.com/','https://ola-hq.github.io/ola-hq/'].includes(site))throw Error('Unsupported Lab frontend site');
 const canonicalRoot=join(output,'lab');if(existsSync(canonicalRoot))throw Error('Lab output collision');
 const expected=new Set(routeMap.publicFiles),actual=[];
 function collect(folder){for(const item of readdirSync(folder,{withFileTypes:true})){
  const file=join(folder,item.name),stat=lstatSync(file);if(stat.isSymbolicLink())throw Error('Lab source symlink');
  if(stat.isDirectory())collect(file);else if(stat.isFile())actual.push(relative(join(output,'studio'),file).split('\\').join('/'));else throw Error('Unsupported Lab source type');
 }}
 collect(join(output,'studio'));
 if(actual.length!==expected.size||actual.some(name=>!expected.has(name)))throw Error('Unmapped or missing public Lab source file');
 // This new release has no Studio alias. Move only the validated package
 // in the build output, preserving the literal press.html filename.
 const standaloneHashes={},gameHashes={};
 mkdirSync(canonicalRoot);
 renameSync(join(output,'studio/musica-axolotl'),join(canonicalRoot,'musica-axolotl'));
 // PNUT is a newly introduced canonical package: move its validated output once.
 // Its tracked source remains unchanged; only the legacy HTML doorway is recreated.
 if(expected.has('pnut/index.html'))renameSync(join(output,'studio/pnut'),join(canonicalRoot,'pnut'));
 for(const name of expected){
  if(name.startsWith('/')||name.split('/').includes('..')||/(?:^|\/)(?:private|tests?|docs?|outputs?)(?:\/|$)/i.test(name))throw Error('Unsafe Lab public source');
  const target=join(canonicalRoot,name);
  if(name.startsWith('pnut/'))continue;
  if(name.startsWith('musica-axolotl/')){
   standaloneHashes['lab/'+name]=digest(readFileSync(target));
   continue;
  }
  mkdirSync(dirname(target),{recursive:true});
  if(audioSources.has(name))renameSync(join(output,'studio',name),target);else copyFileSync(join(output,'studio',name),target);
  if(name.startsWith('arcade/')){const sha=digest(readFileSync(target));standaloneHashes['studio/'+name]=sha;standaloneHashes['lab/'+name]=sha;}
 }
 for(const [canonical,binding]of Object.entries(publicGames)){
  const bytes=readFileSync(join(output,canonical));if(canonical!=='lab/'+binding.source||bytes.length!==binding.bytes||digest(bytes)!==binding.sha256)throw Error('Unbound public game bytes: '+canonical);gameHashes[canonical]=binding.sha256;
  for(const [name,asset]of Object.entries(binding.assets??{})){if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name))throw Error('Unsafe public game asset');const relative=posix.dirname(binding.source)+'/'+name;if(!expected.has(relative))throw Error('Unmapped public game asset');const canonicalAsset='lab/'+relative,body=readFileSync(join(output,canonicalAsset));if(body.length!==asset.bytes||digest(body)!==asset.sha256)throw Error('Unbound public game asset: '+canonicalAsset);gameHashes[canonicalAsset]=asset.sha256;}
 }
 for(const [canonical,binding]of audioEntries){
  if(!expected.has(binding.source))throw Error('Unmapped public game audio');
  const body=readFileSync(join(output,canonical));if(body.length!==binding.bytes||digest(body)!==binding.sha256)throw Error('Unbound public game audio bytes: '+canonical);
  gameHashes[canonical]=binding.sha256;
 }
 for(const name of routeMap.documents){
  const canonical='lab/'+name,file=join(output,canonical);
  if(!standalone.has(canonical)&&!Object.hasOwn(publicGames,canonical))writeFileSync(file,canonicalTag(readFileSync(file,'utf8'),new URL(canonical.replace(/index\.html$/,''),site).href));
  if(name!=='arcade/index.html'){mkdirSync(dirname(join(output,'studio',name)),{recursive:true});writeFileSync(join(output,'studio',name),legacyLabRedirect('studio/'+name,site));}
 }
 let changed=0;
 function rewrite(folder){for(const item of readdirSync(folder,{withFileTypes:true})){
  const file=join(folder,item.name);if(item.isDirectory()){rewrite(file);continue;}if(!item.name.endsWith('.html'))continue;
  const path=relative(output,file).split('\\').join('/'),before=readFileSync(file,'utf8'),after=rewriteLabLinks(before,path);
  if(after!==before){writeFileSync(file,after);changed++;}
 }}rewrite(output);
 return {canonical:'lab/',legacy:'studio/',documents:routeMap.documents.length,rewrittenHTML:changed,publicPaths:[...expected].map(name=>'lab/'+name),standaloneHashes,gameHashes};
}

export function verifyLabNavigation(output){
 let checked=0;
 function visit(folder){for(const item of readdirSync(folder,{withFileTypes:true})){
  const file=join(folder,item.name);if(item.isDirectory()){visit(file);continue;}if(!item.name.endsWith('.html'))continue;
  const path=relative(output,file).split('\\').join('/'),html=readFileSync(file,'utf8');
  if(rewriteLabLinks(html,path)!==html)throw Error('Legacy Studio navigation in compiled document: '+path);checked++;
 }}visit(output);return checked;
}

export function verifyPublicGames(output,expected){
 for(const [name,sha]of Object.entries(expected))if(digest(readFileSync(join(output,name)))!==sha)throw Error('Public game bytes changed: '+name);
 return Object.keys(expected).length;
}
