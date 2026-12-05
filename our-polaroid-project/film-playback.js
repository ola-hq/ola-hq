import {mediaDelivery} from '../assets/shared/media-delivery.js?v=r2-inactive1';
// One metadata restoration belongs to one load. Closing invalidates queued callbacks too.
export class FilmPlayback{
 constructor(video){this.video=video;this.generation=0;this.pending=null;this.desiredTime=0;}
 clear(){this.generation++;if(this.pending)this.video.removeEventListener('loadedmetadata',this.pending);this.pending=null;}
 restore(time){this.clear();this.desiredTime=time>0?time:0;if(!(time>0))return;const token=this.generation,video=this.video,apply=()=>{if(token!==this.generation||this.pending!==apply)return;this.clear();video.currentTime=Math.min(time,Number.isFinite(video.duration)?video.duration:time);};this.pending=apply;if(video.readyState>=1)apply();else video.addEventListener('loadedmetadata',apply,{once:true});}
 load(src,time=0){this.clear();this.video.pause();mediaDelivery.setSource(this.video,src,typeof location==='undefined'?import.meta.url:location.href);this.video.load();this.restore(time);}
 close(){this.clear();this.desiredTime=0;this.video.pause();this.video.removeAttribute('src');this.video.load();}
}
