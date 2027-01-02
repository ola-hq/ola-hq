// Pure geometry / input rules and one source-owning video lifecycle. No global listeners.
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const VIDEO_IDS={'gdb-orientation-short.mp4':'orientation-short','gdb-orientation-film.mp4':'orientation-film','gdb-ayybo-matrix.mp4':'ayybo-matrix','gdb-story-film.mp4':'portal-story','4-ya-mind-film.mp4':'four-ya-mind-film','4-ya-mind-artwork.mp4':'four-ya-mind-artwork','diva-film.mp4':'diva-film','diva-artwork.mp4':'diva-artwork','new-dance-film.mp4':'new-dance-film','new-dance-artwork.mp4':'new-dance-artwork','play-some-records-science-film.mp4':'play-some-records-science-film','play-some-records-science-artwork.mp4':'play-some-records-science-artwork'};
export function videoIdFromSource(src){try{return VIDEO_IDS[decodeURIComponent(new URL(src,'https://gdb.invalid/').pathname.split('/').at(-1))]||null;}catch{return null;}}
export function fitMedia(width,height,stageWidth,stageHeight,angle=0){
 const w=width>0?width:16,h=height>0?height:10,r=angle*Math.PI/180;
 const rw=Math.abs(Math.cos(r))*w+Math.abs(Math.sin(r))*h,rh=Math.abs(Math.sin(r))*w+Math.abs(Math.cos(r))*h;
 const ratio=Math.max(0,Math.min(stageWidth*.94/rw,stageHeight*.92/rh));
 return {width:w*ratio,height:h*ratio,boundsWidth:rw*ratio,boundsHeight:rh*ratio};
}
export function navigationIndex(index,delta,length){const n=index+Math.sign(delta);return delta&&n>=0&&n<length?n:index;}
export function swipeDirection({dx,dy,width,multi=false,zoom=1,angle=0,cancelled=false,releaseX}){
 if(cancelled||multi||zoom>1.02||Math.abs(angle%360)>.5||Math.abs(dx)<Math.max(80,width*.22)||Math.abs(dx)<Math.abs(dy)*1.5)return 0;
 const edge=dx<0?releaseX<=width*.28:releaseX>=width*.72;
 return edge||Math.abs(dx)>=width*.38?(dx<0?1:-1):0;
}
export function safeTime(time,duration,ranges){
 let t=Number.isFinite(time)?Math.max(0,time):0;
 if(Number.isFinite(duration))t=Math.min(t,Math.max(0,duration));
 if(ranges?.length){let best=ranges.start(0),distance=Infinity;for(let i=0;i<ranges.length;i++){const n=clamp(t,ranges.start(i),ranges.end(i));if(Math.abs(n-t)<distance){best=n;distance=Math.abs(n-t);}}t=best;}
 return t;
}
export class VideoOwner{
 constructor(video,onChange=()=>{}){
  this.video=video;this.onChange=onChange;this.epoch=0;this.current=null;this.states=new Map();this.cleanups=[];this.intent=false;this.preferences={muted:false,volume:1,rate:1};this.hasPreferences=false;this.metadataReady=false;this.pendingTime=0;
  this.listen('playing',()=>{if(!this.current||!this.intent){video.pause();return;}this.onChange('playing');});
  for(const event of ['pause','ended','timeupdate','durationchange','volumechange','ratechange'])this.listen(event,()=>this.onChange(event));
 }
 listen(type,fn){this.video.addEventListener(type,fn);this.cleanups.push(()=>this.video.removeEventListener(type,fn));}
 setPreferences(state){if(!state)return;this.preferences={muted:Boolean(state.muted),volume:clamp(state.volume??1,0,1),rate:clamp(state.rate??1,.5,2)};this.hasPreferences=true;}
 remember(){if(this.current){const v=this.video,state={src:this.current.src,time:this.metadataReady&&Number.isFinite(v.currentTime)?v.currentTime:this.pendingTime,muted:v.muted,volume:v.volume,rate:v.playbackRate};this.states.set(this.current.id,state);if(!this.current.silent)this.setPreferences(state);}}
 continueWhenReady(wantsPlay){
  const token=this.epoch;this.intent=Boolean(wantsPlay);if(!this.intent)return Promise.resolve(false);
  return this.ready.then(ready=>ready&&token===this.epoch&&this.current&&this.intent?this.play():false);
 }
 release(){
  this.remember();this.epoch++;this.intent=false;this.current=null;this.metadataReady=false;this.resolveReady?.(false);this.resolveReady=null;this.pendingCleanup?.();this.pendingCleanup=null;
  this.video.pause();this.video.removeAttribute('src');this.video.removeAttribute('poster');this.video.load();
 }
 load(item,initial){
  this.release();this.current=item;const token=this.epoch,v=this.video;
  const state=this.states.get(item.id)?.src===item.src?this.states.get(item.id):initial?.src===item.src?initial:null;
  this.pendingTime=Number.isFinite(state?.time)?state.time:0;this.metadataReady=false;
  if(!this.hasPreferences&&state&&!item.silent)this.setPreferences(state);
  const prefs=this.preferences;v.muted=item.silent?true:prefs.muted;v.volume=prefs.volume;v.defaultPlaybackRate=prefs.rate;v.playbackRate=prefs.rate;
  this.ready=new Promise(resolve=>{this.resolveReady=resolve;});
  if(item.poster)v.poster=item.poster;v.src=item.src;
  const valid=()=>token===this.epoch&&this.current===item&&(v.currentSrc||v.src)===item.src;
  const metadata=()=>{if(!valid())return;try{v.currentTime=safeTime(state?.time??0,v.duration,v.seekable);}catch{}this.metadataReady=true;this.resolveReady?.(true);this.resolveReady=null;this.onChange('metadata');};
  const error=()=>{if(valid()){this.intent=false;this.resolveReady?.(false);this.resolveReady=null;this.onChange('error');}};
  v.addEventListener('loadedmetadata',metadata);v.addEventListener('error',error);
  this.pendingCleanup=()=>{v.removeEventListener('loadedmetadata',metadata);v.removeEventListener('error',error);};
  v.load();return token;
 }
 async play(){
  if(!this.current)return false;const token=this.epoch;this.intent=true;
  if(this.video.ended)try{this.video.currentTime=0;}catch{}
  try{await this.video.play();if(token!==this.epoch||!this.current)return false;if(!this.intent){this.video.pause();return false;}this.onChange('playing');return true;}
  catch{if(token===this.epoch&&this.current){this.intent=false;this.onChange('blocked');}return false;}
 }
 pause(){this.intent=false;this.video.pause();this.remember();}
 toggle(){return this.video.paused||this.video.ended?this.play():this.pause();}
 destroy(){this.release();this.cleanups.forEach(fn=>fn());this.cleanups=[];}
}
