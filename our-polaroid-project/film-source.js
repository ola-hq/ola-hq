import {mediaDelivery} from '../assets/shared/media-delivery.js?v=r2-inactive1';
// Only the approved clean long film has a higher-detail rendition.
const ROOT=new URL('./',import.meta.url),sessions=new WeakMap();
export function releaseFilmSource(video){const session=sessions.get(video);if(!session)return;sessions.delete(video);session.cancel?.();session.hls?.destroy();}
export async function prepareFilmSource(video,canonical,playback,importHls=()=>import('./vendor/hls-1.7.4.light.mjs')){
 const url=new URL(mediaDelivery.canonical(canonical,location.href));if(url.origin!==location.origin||!url.pathname.endsWith('/the-long-show-clean.mp4'))return 'standard';
 releaseFilmSource(video);const session={};sessions.set(video,session);const active=()=>sessions.get(video)===session;
 const manifest=mediaDelivery.url(new URL('films/media/long-hd/index.m3u8?v=living64',ROOT).href);
 video.dataset.streamMode='loading-higher-detail';
 if(video.canPlayType('application/vnd.apple.mpegurl')){if(!active())return 'cancelled';const fallback=()=>{if(!active())return;video.removeEventListener('error',fallback);const t=video.currentTime||playback.desiredTime||0,playing=!video.paused;playback.load(canonical,t);video.dataset.streamMode='standard-fallback';if(playing)void video.play().catch(()=>{});};session.cancel=()=>video.removeEventListener('error',fallback);video.addEventListener('error',fallback,{once:true});playback.load(manifest);video.dataset.streamMode='higher-detail-native';return 'higher-detail';}
 let Hls;try{Hls=(await importHls()).default;}catch{}
 if(!active())return 'cancelled';if(!Hls?.isSupported()){video.dataset.streamMode='standard';return 'standard';}
 return new Promise(resolve=>{
  let settled=false;const finish=mode=>{if(settled)return;settled=true;clearTimeout(timer);session.cancel=null;if(active())video.dataset.streamMode=mode;resolve(mode);};
  const fallback=()=>{if(!active())return;const time=video.currentTime||playback.desiredTime||0,playing=!video.paused;session.hls?.destroy();session.hls=null;playback.load(canonical,time);finish('standard-fallback');video.dataset.streamMode='standard-fallback';if(playing)void video.play().catch(()=>{});};
  const timer=setTimeout(fallback,12000);session.cancel=()=>finish('cancelled');
  const hls=session.hls=new Hls({enableWorker:false,maxBufferLength:20,maxMaxBufferLength:30,backBufferLength:10});
  playback.clear();video.pause();video.removeAttribute('src');video.load();
  hls.on(Hls.Events.MEDIA_ATTACHED,()=>{if(active())hls.loadSource(manifest);});
  hls.on(Hls.Events.MANIFEST_PARSED,()=>{if(active())finish('higher-detail-hls');});
  hls.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)fallback();});hls.attachMedia(video);
 });
}

export function pauseFilmSource(video){sessions.get(video)?.hls?.stopLoad?.();}
export function resumeFilmSource(video){sessions.get(video)?.hls?.startLoad?.(video.currentTime||0);}
