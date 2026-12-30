// Album-specific atmosphere. The cover is sampled only when an album is opened;
// inaccessible or monochrome artwork uses a deterministic, readable fallback.
const fallbackHues={
 'christmas-sessions-2026':[151,26],laola:[165,38],oui:[190,38],ai:[220,274],
 lore:[338,35],'ground-control':[270,214],'too-much-lore':[20,303],
 'lore-runs-deep':[207,265],'la-ola-archive':[204,31],singles:[42,194]
};
const hueDistance=(a,b)=>Math.min(Math.abs(a-b),360-Math.abs(a-b));
const hsl=(h,s,l)=>`hsl(${Math.round(h)%360} ${s}% ${l}%)`;
function fallback(id){return Object.hasOwn(fallbackHues,id)?fallbackHues[id]:[212,39];}
function artworkHues(pixels,id){
 const defaults=fallback(id);
 if(!pixels||pixels.length<4)return defaults;
 const weights=new Float64Array(24);
 for(let i=0;i+3<pixels.length;i+=4){
  const r=pixels[i]/255,g=pixels[i+1]/255,b=pixels[i+2]/255;
  if(pixels[i+3]<160)continue;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),chroma=max-min,light=(max+min)/2;
  if(chroma<.09||light<.035||light>.94)continue;
  let h=max===r?(g-b)/chroma:max===g?(b-r)/chroma+2:(r-g)/chroma+4;
  h=(h*60+360)%360;
  const saturation=chroma/(1-Math.abs(2*light-1));
  const weight=chroma*(.5+.5*saturation)*(light<.52?1.25:.8);
  weights[Math.floor(h/15)]+=weight;
 }
 // Smooth neighboring bins, so a single hue spanning a bin edge is not split.
 const bins=Array.from(weights,(_,i)=>({h:i*15+7.5,w:weights[i]+.4*(weights[(i+23)%24]+weights[(i+1)%24])}))
   .sort((a,b)=>b.w-a.w);
 const primary=bins[0];
 if(!primary||primary.w<.5)return defaults;
 const second=bins.find(b=>hueDistance(b.h,primary.h)>=55&&b.w>=primary.w*.15);
 const alternate=hueDistance(defaults[1],primary.h)>=55?defaults[1]:(primary.h+52)%360;
 return [primary.h,second?.h??alternate];
}
export function albumPalette(pixels,id){
 const [h,k]=artworkHues(pixels,id);
 // Keep backgrounds dark, typography light, and interaction accents bright.
 // These lightness bands do not depend on the cover's brightness.
 return {
  '--album-bg':hsl(h,39,12),'--album-deep':hsl(h,32,8),
  '--album-glow':hsl(k,56,25),'--album-wash':hsl(h,55,24),
  '--album-surface':hsl(h,30,15),'--album-raised':hsl(h,28,21),
  '--album-line':hsl(h,26,50),'--album-accent':hsl(k,65,78),
  '--album-secondary':hsl(h,52,74)
 };
}
export function loadArtworkPixels(src,{doc=globalThis.document,ImageClass=globalThis.Image}={}){
 if(!src||!doc||!ImageClass)return Promise.resolve(null);
 return new Promise(resolve=>{
  const img=new ImageClass();
  img.crossOrigin='anonymous'; // R2 artwork supports anonymous CORS. Never alter the visible sleeve.
  img.onload=()=>{
   try{
    const canvas=doc.createElement('canvas');canvas.width=canvas.height=36;
    const context=canvas.getContext('2d',{willReadFrequently:true});
    if(!context)return resolve(null);
    context.drawImage(img,0,0,36,36);
    resolve(context.getImageData(0,0,36,36).data);
   }catch{resolve(null);}
  };
  img.onerror=()=>resolve(null);
  img.src=src;
 });
}
export function createAlbumTheme({root=globalThis.document?.body,loadPixels=loadArtworkPixels,saveData=()=>!!globalThis.navigator?.connection?.saveData}={}){
 let revision=0;const cache=new Map(),properties=Object.keys(albumPalette(null,''));
 function paint(id,palette){
  for(const [name,value] of Object.entries(palette))root.style.setProperty(name,value);
  root.dataset.albumTheme=id;
 }
 function reset(){
  revision++;if(!root)return;
  delete root.dataset.albumTheme;for(const name of properties)root.style.removeProperty(name);
 }
 async function open(album){
  if(!root||!album?.id){reset();return;}
  const token=++revision,key=album.id+'|'+album.art;
  const cached=cache.get(key);
  paint(album.id,cached||albumPalette(null,album.id));
  if(cached||!album.art||saveData())return;
  try{
   const pixels=await loadPixels(album.art);
   if(!pixels)return;
   const palette=albumPalette(pixels,album.id);cache.set(key,palette);
   if(revision===token)paint(album.id,palette);
  }catch{/* An unavailable image never blocks navigation or changes playback. */}
 }
 return {open,reset};
}
