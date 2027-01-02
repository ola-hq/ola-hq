// Inactive-by-default public media projection. Source media remains tracked in Git.
import {readFileSync,readdirSync,writeFileSync,rmSync,statSync} from 'node:fs';
import {join,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createMediaDelivery,MEDIA_ORIGIN} from '../assets/shared/media-delivery-core.js';
import {selectReviewedCards,finishReviewedCards} from './collectibles-media-projection.mjs';
import {frontendOrigin as validateFrontendOrigin} from './pages-frontend-target.mjs';

export const SITE='https://ola-hq.github.io/ola-hq/';
export const MEDIA_REQUEST_ORIGIN=new URL(SITE).origin;
export const RECOVERY_IDENTITY_POLICY_PATH='analytics/recovery/public-state-policy.json';
export const RECOVERY_IDENTITY_POLICY_SHA256='006b4ad29a1d7603223eefbbfd27a76939b2caf77f25f49adcbfdb4c83a3a492';
export function validateRecoveryIdentityPolicySchema(data,entries){
 const fields=['cinemaIds','notes','photoPaths','source','version'];
 if(!data||typeof data!=='object'||Array.isArray(data)||JSON.stringify(Object.keys(data).sort())!==JSON.stringify(fields)||data.version!==1||data.source!=='fcdfcff6c67229b0aed2d527a39cb2aea26bbbbb'||typeof data.notes!=='string'||
    !Array.isArray(data.cinemaIds)||data.cinemaIds.length!==238||new Set(data.cinemaIds).size!==238||data.cinemaIds.some(id=>typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,160}$/.test(id))||
    !Array.isArray(data.photoPaths)||data.photoPaths.length!==3498||new Set(data.photoPaths).size!==3498)throw Error('Invalid recovery identity metadata schema');
 const registry=new Map(entries.map(row=>[row.path,row]));
 for(const path of data.photoPaths){
  if(typeof path!=='string'||!/^\/ola-hq\/our-polaroid-project\/[a-zA-Z0-9_./-]+\.(?:jpe?g|png|webp)$/.test(path)||path.includes('..'))throw Error('Invalid recovery identity path');
  const row=registry.get(path.slice('/ola-hq/'.length));if(!row||!row.mime.startsWith('image/'))throw Error('Recovery identity is outside approved public media registry');
 }
}
export function validateRecoveryIdentityPolicy(text,entries){
 if(typeof text!=='string'||createHash('sha256').update(text).digest('hex')!==RECOVERY_IDENTITY_POLICY_SHA256)throw Error('Unreviewed recovery identity policy');
 validateRecoveryIdentityPolicySchema(JSON.parse(text),entries);
}
const CINEMA_ROOT=new URL('la-ola-cinema-club/',SITE);
const BLOCKBUSTER_ROOT=new URL('blockbuster-wave/',SITE);
const cinemaDataFiles=new Set(['films','archives','artwork','recaps-2026','recaps-history','guide'].map(name=>'la-ola-cinema-club/data/'+name+'.json'));
const cinemaDataConsumers=new Set(['club.js','stats.js','genre-page.js','cinema-mascot.js','journal-comparison.js'].map(name=>'la-ola-cinema-club/assets/'+name));
const runtimeFiles=new Set(['our-polaroid-project/intro.js','la-ola-cinema-club/assets/living-world.js',...cinemaDataFiles,...cinemaDataConsumers,'tools.js','la-ola-cinema-club/assets/club.js','la-ola-cinema-club/assets/screenings.js','la-ola-cinema-club/assets/cinema-screening-viewer.js','la-ola-cinema-club/data/screenings.json','assets/shared/media-delivery.js','assets/shared/media-delivery-core.js','assets/wave26/catalog.js','assets/wave26/audio-session.js','assets/wave26/sound-pads.js','assets/wave26/player.js','our-polaroid-project/film-source.js','our-polaroid-project/film-playback.js','our-polaroid-project/film-room.js','our-polaroid-project/evo/evo-model.js','our-polaroid-project/evo/evo.js','our-polaroid-project/favorites-model.js','our-polaroid-project/favorites.js','our-polaroid-project/memory-viewer.js','our-polaroid-project/favorites/favorites-page.js','our-polaroid-project/events/memory-gallery.js','our-polaroid-project/portfolio.js','our-polaroid-project/site-navigation.js','shared/gallery/gallery.js','simulation-wave/app.js','simulation-wave/catalog.json']);
const immutableLocal=path=>path.startsWith('collectibles/')||path.startsWith('assets/shared/cursor-charms-')||path.startsWith('assets/models/')||path.startsWith('assets/living-sky-')||path.startsWith('labs/lore-preview/')||path.startsWith('worlds-beta/');
export function validateConfig(config){
 if(config?.schema!=='ola-public-media-delivery-v1'||typeof config.enabled!=='boolean'||config.origin!==MEDIA_ORIGIN)throw Error('Invalid media delivery configuration');
 if(('cardDelivery'in config&&!Object.hasOwn(config,'cardDelivery'))||Object.hasOwn(config,'cardDelivery')&&typeof config.cardDelivery!=='boolean'||config.cardDelivery===true&&!config.enabled)throw Error('Invalid exact card delivery flag');
 if(config.enabled&&(config.access!=='APPROVED_PRODUCTION_ORIGIN'||config.legacyBinaryURLs!=='EXPLICIT_BREAKING_BINARY_URL_CUTOVER'))throw Error('Media origin/access and legacy binary URL cutover are not approved');
}
const decode=value=>value.replaceAll('&amp;','&');
const encode=value=>value.replaceAll('&','&amp;');

// Compile only known URL-bearing syntax and explicit registry fields. IDs, credit
// URLs, strings in scripts, privacy decisions and unknown formats are not rewritten.
export function compileMediaProjection(files,entries,{revision='local',protectedLocal=[],unresolvedLocal=[],cardDelivery=false}={}){
 // This exact reviewed file validates identities for local saved-state recovery;
 // it never loads an image. No other JSON/HTML/JS consumer gets this treatment.
 if(files.has(RECOVERY_IDENTITY_POLICY_PATH))validateRecoveryIdentityPolicy(files.get(RECOVERY_IDENTITY_POLICY_PATH),entries);
 const cards=selectReviewedCards(files,entries,cardDelivery);
 const protectedSet=new Set([...protectedLocal,...unresolvedLocal]);
 if(cards&&cards.rows.some(row=>protectedSet.has(row.path)))throw Error('A second/unresolved card consumer prevents exact689 cutover');
 const usable=entries.filter(row=>(!immutableLocal(row.path)||cards?.paths.has(row.path))&&!protectedSet.has(row.path));
 const delivery=createMediaDelivery({enabled:true,root:SITE,entries:usable});
 const used=new Set(cards?cards.paths:[]),downloads=new Map(),downloadConflicts=new Set(),writes=new Map();
 const map=(value,base,download)=>{
  if(typeof value!=='string')return value;
  let binding;try{binding=delivery.resolve(decode(value),base);}catch{return value;}
  if(!binding||cards?.paths.has(binding.row.path))return value; // Only the reviewed C1 resolver delivers card images.
  used.add(binding.row.path);if(download!==undefined){
   const filename=download||binding.row.path.split('/').at(-1);
   if(downloads.has(binding.row.path)&&downloads.get(binding.row.path)!==filename)downloadConflicts.add(binding.row.path);
   else downloads.set(binding.row.path,filename);
  }
  return delivery.url(decode(value),base);
 };
 const pin=(value,base)=>{
  let url;try{url=new URL(value,base);}catch{return value;}
  if(url.origin!==new URL(SITE).origin||!url.pathname.startsWith(new URL(SITE).pathname))return value;
  const path=url.pathname.slice(new URL(SITE).pathname.length);
  if(!runtimeFiles.has(path))return value;
  const hash=value.indexOf('#'),fragment=hash>=0?value.slice(hash):'',raw=hash>=0?value.slice(0,hash):value;
  const q=raw.indexOf('?'),params=new URLSearchParams(q>=0?raw.slice(q+1):'');params.set('v',revision);
  return (q>=0?raw.slice(0,q):raw)+'?'+params+fragment;
 };
 const css=(text,base)=>text.replace(/\/\*[\s\S]*?\*\/|url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)'";]+))\s*\)/gi,(whole,a,b,c)=>{
  if(whole.startsWith('/*'))return whole;
  const value=a??b??c,next=map(value,base);return next===value?whole:whole.replace(value,next);
 });
 function html(text,base){
  let documentBase=base;const baseTag=text.match(/<base\b[^>]*\bhref=["']([^"']+)["']/i);
  if(baseTag){try{documentBase=new URL(decode(baseTag[1]),base).href;}catch{return text;}}
  const result=text.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<[a-z][^>]*>/gi,whole=>{
   if(whole.startsWith('<!--'))return whole;
   const tag=whole.match(/^<([a-z][\w-]*)/i)?.[1]?.toLowerCase();if(!tag)return whole;
   if(tag==='style')return whole.replace(/(>)([\s\S]*)(<\/style\s*>)/i,(all,a,b,c)=>a+css(b,documentBase)+c);
   const attrs=[...whole.slice(0,whole.indexOf('>')+1).matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g)];
   const values=Object.fromEntries(attrs.map(m=>[m[1].toLowerCase(),m[2]??m[3]??m[4]]));let remote=false;
   let next=whole.replace(/^<[^>]+>/,open=>open.replace(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g,(attribute,name,a,b,c)=>{
    const key=name.toLowerCase(),value=a??b??c;let result=value;
    if(key==='style')result=css(value,documentBase);
    else if(key==='src'&&tag==='script')result=pin(value,documentBase);
    else if(key==='src'&&['img','source','video','audio','track','input'].includes(tag)||key==='poster'&&tag==='video'||key==='href'&&tag==='a'||key==='href'&&tag==='link'&&/icon|preload/i.test(values.rel||'')||key==='content'&&tag==='meta'&&/^(?:og:image|og:video|twitter:image)$/.test(values.property||values.name||''))result=map(value,documentBase,tag==='a'&&(/\bdownload(?:\s|=|>)/i.test(whole)||/\.zip(?:[?#]|$)/i.test(value))?(values.download||''):undefined);
    else if(key==='srcset'&&['img','source'].includes(tag)&&!value.includes('data:'))result=value.split(',').map(candidate=>candidate.replace(/^(\s*)(\S+)/,(all,space,url)=>space+map(url,documentBase))).join(',');
    if(result!==value&&result.includes(MEDIA_ORIGIN))remote=true;
    return result===value?attribute:attribute.replace(value,encode(decode(result)));
   }));
   if(remote&&['img','audio','video'].includes(tag)&&!Object.hasOwn(values,'crossorigin'))next=next.replace('>',' crossorigin="anonymous">');
   return next;
  });
  // A nested SOURCE belongs to the VIDEO/AUDIO fetch mode from initial parsing.
  return result.replace(/<(video|audio)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi,(whole,tag,attrs,body)=>body.includes(MEDIA_ORIGIN)&&!/\bcrossorigin\s*=/i.test(attrs)?`<${tag}${attrs} crossorigin="anonymous">${body}</${tag}>`:whole);
 }
 function jsonFields(path,data){
  const base=new URL(path,SITE),root=new URL(SITE);
  const fields=(record,names,baseURL=root)=>{for(const name of names)if(typeof record?.[name]==='string')record[name]=map(record[name],baseURL);};
  // Current public Cinema artwork URLs are document-root-relative, never data-folder-relative.
  if(path==='la-ola-cinema-club/data/films.json'||path==='la-ola-cinema-club/data/archives.json'){
   if(!Array.isArray(data))throw Error('Unexpected Cinema collection schema');
   for(const row of data)fields(row,['image','thumbnail'],CINEMA_ROOT);
  }else if(path==='la-ola-cinema-club/data/artwork.json'){
   for(const row of [...Object.values(data.films||{}),...Object.values(data.features||{})]){
    fields(row,['image','thumbnail'],CINEMA_ROOT);
    // Historical artwork references remain tied to the same logical bytes; preserve all other provenance.
    for(const previous of row.previousRevisions||[])fields(previous.artwork,['image','thumbnail'],CINEMA_ROOT);
   }
  }else if(path==='la-ola-cinema-club/data/recaps-2026.json'||path==='la-ola-cinema-club/data/recaps-history.json'||path==='la-ola-cinema-club/data/recaps-snapshots/2026-11-27.json'||path==='la-ola-cinema-club/data/recaps-snapshots/history-2026-11-27.json'){
   for(const row of (data.quarters||data.editions)||[])if(Array.isArray(row.gallery))row.gallery=row.gallery.map(value=>map(value,CINEMA_ROOT));
  }else if(path==='la-ola-cinema-club/data/guide.json'){
   for(const row of data.stamps||[])fields(row,['image'],CINEMA_ROOT);
  }else if(path==='la-ola-cinema-club/data/screenings.json'){
   const cinemaBase=new URL('la-ola-cinema-club/',SITE);for(const item of data.items||[])fields(item,['src','poster'],cinemaBase);
  }else if(path==='simulation-wave/catalog.json'){
   // Reviewed catalog delivery fields; logical asset/family IDs remain unchanged.
   for(const row of Object.values(data.assets||{}))fields(row.image,['atlas','uri'],base);
   for(const row of [...(data.worlds||[]),...(data.projects||[])])fields(row,['cover'],base);
  }else if(path==='our-polaroid-project/evo/collection.json'){
   for(const row of data.photos||[]){fields(row,['thumbnail'],base);if(typeof row.src==='string')row.src=map(row.src,base,row.filename);}
   for(const row of data.moments||[])fields(row,['cover'],base);
  }else if(path==='our-polaroid-project/events/event-films.json'){
   const filmBase=new URL('our-polaroid-project/films/',SITE);for(const row of Object.values(data.events||{}))fields(row,['src','poster'],filmBase);
  }else if(path==='data/events/portrait-covers.json'){
   for(const row of Object.values(data.covers||{}))fields(row,['thumbnail']);
  }else if(/^data\/events\/[^/]+\.json$/.test(path)&&Array.isArray(data.events)){
   for(const event of data.events){if(event.publicationStatus!=='approved')continue;
    for(const photo of event.photos||[])if(photo.publicationStatus==='approved'){
     fields(photo,['thumbnail','display']);if(typeof photo.download==='string')photo.download=map(photo.download,root,photo.originalFilename);
    }
    for(const pack of event.packages||[])if(pack.publicationStatus==='approved'&&typeof pack.url==='string')pack.url=map(pack.url,root,pack.filename);
   }
  }
  return data;
 }
 for(const [path,text] of files){let result=text;const base=new URL(path,SITE);
  if(path.endsWith('.html'))result=html(text,base);
  else if(path.endsWith('.css'))result=css(text,base);
  else if(path.endsWith('.json')){const data=JSON.parse(text);jsonFields(path,data);const original=JSON.parse(text);if(JSON.stringify(data)!==JSON.stringify(original))result=JSON.stringify(data,null,2)+'\n';}
  else if(path==='assets/wave26/catalog.js'){
   const start=text.indexOf('{'),end=text.lastIndexOf('};');const catalog=JSON.parse(text.slice(start,end+1));
   for(const row of catalog.tracks||[]){
    if(typeof row.src==='string')row.src=map(row.src,SITE);
    // Project only exact approved delivery bindings for current artwork fields; unknown or unbound paths stay local.
    for(const field of ['cover','songArt','songThumbnail'])if(typeof row[field]==='string')row[field]=map(row[field],SITE);
   }
   for(const row of catalog.albums||[])if(typeof row.art==='string')row.art=map(row.art,SITE);
   for(const list of ['films','relatedClips','rawVersions'])for(const row of catalog[list]||[])for(const field of ['src','poster'])if(typeof row[field]==='string')row[field]=map(row[field],SITE);
   result=text.slice(0,start)+JSON.stringify(catalog,null,2)+text.slice(end+1);
  }
  // Exact redirect-page snapshots contain inert, public JSON. Only reviewed delivery fields are projected.
  if(path==='blockbuster-wave/blockbuster-wave-complete-gallery.html'){
   result=result.replace(/(<script type="application\/json" id="(?:data|archives)">)([\s\S]*?)(<\/script>)/g,(whole,open,raw,close)=>{
    const list=JSON.parse(raw);if(!Array.isArray(list))throw Error('Unexpected legacy Cinema snapshot schema');
    for(const row of list)for(const field of ['image','thumbnail'])if(typeof row[field]==='string')row[field]=map(row[field],BLOCKBUSTER_ROOT);
    return open+JSON.stringify(list).replaceAll('<','\\u003c')+close;
   });
  }
  // Tools' exact historical ranking is data, not a generic JavaScript replacement.
  if(path==='tools.js'){
   const anchor=/const blockbusterTop5=(\[[^\n]+\]);/;
   const source=result.match(anchor);
   if(source){
    const list=JSON.parse(source[1]);
    if(!Array.isArray(list))throw Error('Unexpected Tools Cinema ranking schema');
    const before=JSON.stringify(list);
    for(const row of list)if(typeof row.thumb==='string')row.thumb=map(row.thumb,BLOCKBUSTER_ROOT);
    if(JSON.stringify(list)!==before){
     const assignment="img.src='blockbuster-wave/'+movie.thumb;";
     if(result.split(assignment).length!==2)throw Error('Unreviewed Tools Cinema thumbnail consumer');
     result=result.replace(anchor,()=> 'const blockbusterTop5='+JSON.stringify(list)+';').replace(assignment,"img.src=new URL(movie.thumb,new URL('blockbuster-wave/',document.baseURI)).href;");
    }
   }
  }
  // Cache pins use each known consumer's actual Cinema document root.
  if(cinemaDataConsumers.has(path))result=result.replace(/(['"])(data\/(?:films|archives|artwork|recaps-2026|recaps-history|guide)\.json(?:\?[^'"]*)?)\1/g,(_whole,quote,value)=>quote+pin(value,CINEMA_ROOT)+quote);

  // These two public entrances assemble media URLs at runtime. Enumerate only
  // the reviewed variants, resolve them against their actual document roots,
  // and require exact source anchors before selecting any remote bytes.
  const exactRuntime=(value,anchor,replacement,label)=>{
   if(value.split(anchor).length!==2)throw Error('Unreviewed runtime media consumer: '+label);
   return value.replace(anchor,replacement);
  };
  const projected=(value,root)=>map(value,root);
  if(path==='our-polaroid-project/intro.js'){
   const introBase=new URL('our-polaroid-project/',SITE);
   const mobile=projected('assets/intro/approved-opening80-2560.mp4',introBase),desktop=projected('assets/intro/approved-opening80-3072.mp4',introBase),poster=projected('assets/intro/approved-opening80-poster.jpg',introBase);
   if([mobile,desktop,poster].some(value=>value.startsWith(MEDIA_ORIGIN))){
    result=exactRuntime(result,"video.poster=new URL('assets/intro/approved-opening80-poster.jpg',ROOT).href;",'video.poster=new URL('+JSON.stringify(poster)+',ROOT).href;',path+' poster');
    result=exactRuntime(result,"video.src=new URL(matchMedia('(max-width:700px)').matches?'assets/intro/approved-opening80-2560.mp4':'assets/intro/approved-opening80-3072.mp4',ROOT).href;","video.src=new URL(matchMedia('(max-width:700px)').matches?"+JSON.stringify(mobile)+':'+JSON.stringify(desktop)+',ROOT).href;',path+' responsive source');
    result=exactRuntime(result,"video=document.createElement('video');","video=document.createElement('video');video.crossOrigin='anonymous';",path+' CORS before source');
   }
  }
  if(path==='la-ola-cinema-club/assets/living-world.js'){
   const oceanBase=new URL('la-ola-cinema-club/',SITE);
   const vmobile=projected('assets/living-world/ocean-mobile.mp4',oceanBase),vdesktop=projected('assets/living-world/ocean-desktop.mp4',oceanBase),imobile=projected('assets/living-world/ocean-mobile.jpg',oceanBase),idesktop=projected('assets/living-world/ocean-desktop.jpg',oceanBase),banner=projected('assets/la-ola-wave-banner-v3.webp',oceanBase);
   if([vmobile,vdesktop,imobile,idesktop,banner].some(value=>value.startsWith(MEDIA_ORIGIN))){
    const pickJpg="variant==='mobile'?"+JSON.stringify(imobile)+':'+JSON.stringify(idesktop),pickMp4="variant==='mobile'?"+JSON.stringify(vmobile)+':'+JSON.stringify(vdesktop);
    result=exactRuntime(result,"source=new URL('assets/living-world/ocean-'+variant+'.mp4',base).href;",'source=new URL('+pickMp4+',base).href;',path+' responsive motion source');
    result=exactRuntime(result,"still.src=new URL(originalWallpaper?'assets/la-ola-wave-banner-v3.webp':'assets/living-world/ocean-'+variant+'.jpg',base);",'still.src=new URL(originalWallpaper?'+JSON.stringify(banner)+':('+pickJpg+'),base);',path+' responsive still');
    result=exactRuntime(result,"video.poster=new URL('assets/living-world/ocean-'+variant+'.jpg',base).href;",'video.poster=new URL('+pickJpg+',base).href;',path+' video poster');
    result=exactRuntime(result,"scene.poster=new URL('assets/living-world/ocean-'+(innerWidth<=700?'mobile':'desktop')+'.jpg',base).href;",'scene.poster=new URL(innerWidth<=700?'+JSON.stringify(imobile)+':'+JSON.stringify(idesktop)+',base).href;',path+' entrance poster');
    result=exactRuntime(result,"const video=document.createElement('video');","const video=document.createElement('video');video.crossOrigin='anonymous';",path+' video CORS');
    result=exactRuntime(result,"const scene=document.createElement('video');","const scene=document.createElement('video');scene.crossOrigin='anonymous';",path+' entrance video CORS');
    result=exactRuntime(result,"const still=document.createElement('img');","const still=document.createElement('img');still.crossOrigin='anonymous';",path+' still CORS');
   }
  }
  if(path.endsWith('.js'))result=result.replace(/\b(from\s*|import\s*\(\s*|import\s+)(["'])([^"']+)\2/g,(whole,prefix,quote,value)=>prefix+quote+pin(value,base)+quote);
  // This actual classic-gallery call resolves from ROOT (the site), not its JS folder.
  if(path==='shared/gallery/gallery.js')result=result.replace(/(import\(new URL\()(['"])(our-polaroid-project\/events\/memory-gallery\.js(?:\?[^'"]*)?)\2(?=,ROOT\)\))/,(_whole,prefix,quote,value)=>prefix+quote+pin(value,SITE)+quote);
  // This catalog fetch resolves from the Cinema root; keep cached consumers on its exact projection revision.
  if(path==='la-ola-cinema-club/assets/screenings.js')result=result.replace(/(fetch\(new URL\()(['"])(data\/screenings\.json(?:\?[^'"]*)?)\2(?=,base\))/,(_whole,prefix,quote,value)=>prefix+quote+pin(value,new URL('la-ola-cinema-club/',SITE))+quote);
  // Keep the Simulation app and its catalog on the same projected revision.
  if(path==='simulation-wave/app.js')result=result.replace(/(fetch\()(["'])(catalog\.json(?:\?[^'"]*)?)\2(?=\))/,(_whole,prefix,quote,value)=>prefix+quote+pin(value,base)+quote);
  if(result!==text)writes.set(path,result);
 }
 // Known runtime fetch adapter, retaining the recorded SHA verification.
 const sounds=files.get('assets/wave26/sound-pads.js')?.match(/export const recordedSounds=(\{[^\n]+\});/);
 if(sounds)for(const row of Object.values(JSON.parse(sounds[1])))map(row.src,SITE);
 // One existing HLS contract: all relative segment siblings move together.
 const long='our-polaroid-project/films/media/the-long-show-clean.mp4',playlist='our-polaroid-project/films/media/long-hd/index.m3u8';
 if(used.has(long)){
  map(playlist,SITE);
  const source=files.get(playlist);if(!source)throw Error('Missing reviewed HLS playlist');
  for(const line of source.split(/\r?\n/)){if(!line.trim()||line.startsWith('#'))continue;
   if(!/^part_\d+\.ts$/.test(line.trim()))throw Error('Unexpected HLS dependency');
   const child=new URL(line.trim(),new URL(playlist,SITE));if(!delivery.resolve(child.href))throw Error('Unbound HLS dependency');map(child.href,SITE);
  }
 }
 // A remaining literal reference is a reason to RETAIN, never a reason to do a
 // wider replacement. Dynamic folder assembly is separately retained upstream.
 const unresolved=new Set([...unresolvedLocal,...downloadConflicts]);
 for(const [path,original] of files){
  if(path==='data/media-delivery-manifest.json')continue; // Binding metadata is not a delivery consumer.
  if(cards?.identityPaths.has(path))continue; // Fixed hash/schema/actual C1 API validated; identities never load media.
  if(path===RECOVERY_IDENTITY_POLICY_PATH)continue; // Exact hash/schema/registry validated above; identity lookup only.
  if(!/\.(?:js|json|css|html)$/.test(path))continue;
  const text=writes.get(path)||original;
  // Extra bases are for conservative unresolved protection, never broad URL rewriting.
  const consumerBases=[SITE,new URL(path,SITE)];
  if(path.startsWith('la-ola-cinema-club/'))consumerBases.push(CINEMA_ROOT);
  if(path==='tools.js')consumerBases.push(BLOCKBUSTER_ROOT);
  for(const token of text.matchAll(/(["'])([^"'\n]+)\1/g))for(const base of consumerBases){
   let binding;try{binding=delivery.resolve(decode(token[2]),base);}catch{continue;}
   if(!binding||binding.remote||!used.has(binding.row.path))continue;
   if(path==='our-polaroid-project/film-source.js'&&binding.row.path===playlist||path==='assets/wave26/sound-pads.js'&&binding.row.path.startsWith('assets/wave26/sounds/'))continue;
   unresolved.add(binding.row.path);
  }
 }
 if(unresolved.size>unresolvedLocal.length)return compileMediaProjection(files,entries,{revision,protectedLocal,unresolvedLocal:[...unresolved],cardDelivery});
 const excluded=usable.filter(row=>used.has(row.path));
 // Runtime aliases are exact members of the actual excluded set, never every file.
 const runtime=`import {createMediaDelivery} from './media-delivery-core.js?v=${revision}';\nexport const mediaDelivery=createMediaDelivery({root:new URL('../../',import.meta.url),enabled:true,entries:${JSON.stringify(excluded)}});\n`;
 writes.set('assets/shared/media-delivery.js',runtime);
 return {writes,excluded,downloads,unresolvedLocal,retained:entries.filter(row=>!used.has(row.path)),finishCards(verifiedRows){finishReviewedCards(this,files,cards,verifiedRows);}};
}

export async function verifyRemoteBindings(rows,{fetcher=fetch,downloads=new Map(),frontendOrigin=MEDIA_REQUEST_ORIGIN}={}){
 const requestOrigin=validateFrontendOrigin(frontendOrigin);
 createMediaDelivery({root:SITE,enabled:true,entries:rows}); // Validate before any request.
 async function verifyRow(row){
  let response,range;try{
  const url=MEDIA_ORIGIN+row.path;response=await fetcher(url,{credentials:'omit',redirect:'error',headers:{Origin:requestOrigin},signal:AbortSignal.timeout(120000)});
  if(!response.ok||response.url&&response.url!==url)throw Error('Remote media response: '+row.path);
  if(response.headers.get('content-type')?.split(';')[0].trim()!==row.mime||!['*',requestOrigin].includes(response.headers.get('access-control-allow-origin')))throw Error('Remote media MIME/CORS: '+row.path);
  if(downloads.has(row.path)){
   const disposition=response.headers.get('content-disposition')||'';
   if(!/^attachment(?:;|$)/i.test(disposition))throw Error('Remote download disposition: '+row.path);
   const encoded=disposition.match(/filename\*=UTF-8''([^;\s]+)/i)?.[1];
   const filename=encoded?decodeURIComponent(encoded):disposition.match(/filename="([^"]+)"/i)?.[1]||disposition.match(/filename=([^;\s]+)/i)?.[1]||row.path.split('/').at(-1);
   if(filename!==downloads.get(row.path))throw Error('Remote download filename: '+row.path);
  }
  const hash=createHash('sha256');let size=0,first=Buffer.alloc(0);
  for await(const bytes of response.body){size+=bytes.length;if(size>row.bytes)throw Error('Remote media length: '+row.path);if(first.length<2)first=Buffer.concat([first,Buffer.from(bytes)]).subarray(0,2);hash.update(bytes);}
  if(size!==row.bytes||hash.digest('hex')!==row.sha256)throw Error('Remote media bytes: '+row.path);
  if(/^audio\//.test(row.mime)||row.mime==='video/mp4'){
   range=await fetcher(url,{credentials:'omit',redirect:'error',headers:{Origin:requestOrigin,Range:'bytes=0-1'},signal:AbortSignal.timeout(30000)});
   if(range.status!==206||range.url&&range.url!==url||!['*',requestOrigin].includes(range.headers.get('access-control-allow-origin'))||range.headers.get('content-range')!==`bytes 0-1/${row.bytes}`||!Buffer.from(await range.arrayBuffer()).equals(first))throw Error('Remote media Range: '+row.path);
  }
  }catch(error){
   // Stop assignment at the observed failure, before an asynchronous body cancellation can finish.
   if(!failed){failed=true;failure=error;}throw error;
  }finally{
   // Release responses rejected before their body was consumed (including bad Range headers).
   await Promise.all([response,range].map(async result=>{try{await result?.body?.cancel?.();}catch{}}));
  }
 }
 let next=0,failed=false,failure;
 await Promise.all(Array.from({length:Math.min(4,rows.length)},async()=>{
  while(!failed&&next<rows.length){
   const row=rows[next++];try{await verifyRow(row);}catch(error){if(!failed){failed=true;failure=error;}}
  }
 }));
 // Finish already active reads before returning the first failure; no orphan worker promises.
 if(failed)throw failure;
 return rows.length;
}
function textFiles(folder){const files=new Map();function visit(dir){for(const entry of readdirSync(dir,{withFileTypes:true})){const file=join(dir,entry.name),path=relative(folder,file).split('\\').join('/');if(entry.isDirectory())visit(file);else if(/\.(?:html|css|js|json|m3u8)$/.test(path))files.set(path,readFileSync(file,'utf8'));}}visit(folder);return files;}
export function assertProjectionBudget(currentBytes,plan,currentFiles,{reserve=5_000_000,limit=1_000_000_000}={}){
 let projected=currentBytes-plan.excluded.reduce((n,row)=>n+row.bytes,0);
 for(const [path,text] of plan.writes)projected+=Buffer.byteLength(text)-Buffer.byteLength(currentFiles.get(path)||'');
 if(projected+reserve>limit)throw Error(`Media projection still exceeds conservative 1 GB budget: ${projected} + ${reserve} release reserve`);
 return projected;
}
function totalBytes(folder){let bytes=0;for(const entry of readdirSync(folder,{withFileTypes:true})){const file=join(folder,entry.name);bytes+=entry.isDirectory()?totalBytes(file):statSync(file).size;}return bytes;}
export async function prepareMediaProjection(output,source,{frontendOrigin=MEDIA_REQUEST_ORIGIN}={}){
 validateFrontendOrigin(frontendOrigin);
 const config=JSON.parse(readFileSync(join(output,'data/media-delivery-config.json'),'utf8'));validateConfig(config);
 if(!config.enabled)return {enabled:false,apply(){},bindings:{},hashes:{}};
 const entries=JSON.parse(readFileSync(join(output,'data/media-delivery-manifest.json'),'utf8')).files;
 const tree=new Map(execFileSync('git',['ls-tree','-r',source],{encoding:'utf8'}).trim().split('\n').map(line=>{const [meta,path]=line.split('\t');return [path,meta.split(' ')[2]];}));
 for(const row of entries)if(tree.get(row.path)!==row.gitBlob)throw Error('Media source advanced outside reviewed binding: '+row.path);
 const policy=JSON.parse(readFileSync('scripts/events-public-exclusions.json','utf8'));
 const protectedLocal=(policy.albums||[]).flatMap(album=>[album.packagePath,...album.retainedPhotos.map(photo=>`our-polaroid-project/events/${album.eventId}/photos/${photo.filename}`),album.directoryCover?.thumbnail].filter(Boolean));
 const files=textFiles(output),plan=compileMediaProjection(files,entries,{revision:source,protectedLocal,cardDelivery:config.cardDelivery??false});
 // A default-OFF preparation is not allowed to activate a still-oversized build.
 let projectedBytes=assertProjectionBudget(totalBytes(output),plan,files);
 const verifiedRows=await verifyRemoteBindings(plan.excluded,{downloads:plan.downloads,frontendOrigin});
 plan.finishCards(verifiedRows); // Enabled card config + its exact query/SRI are generated only after verified remote reads.
 projectedBytes=assertProjectionBudget(totalBytes(output),plan,files);
 const bindings=Object.fromEntries(plan.excluded.map(row=>[row.path,{url:MEDIA_ORIGIN+row.path,sha256:row.sha256,bytes:row.bytes,mime:row.mime,...(plan.downloads.has(row.path)?{downloadFilename:plan.downloads.get(row.path)}:{})}]));
 return {enabled:true,bindings,projectedBytes,hashes:Object.fromEntries(plan.excluded.map(row=>[row.path,row.sha256])),plan,apply(){
  for(const [path,text] of plan.writes)writeFileSync(join(output,path),text);
  for(const row of plan.excluded)rmSync(join(output,row.path));
 }};
}
