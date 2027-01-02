import {CardFlickSound} from '../../assets/ola-worlds/card-sound.js?v=20261125-worlds33';
// Cinema-only soft air sweeps; generated in the existing audio context after a trusted gesture.
export class CinemaMotionSound extends CardFlickSound{
 burst(action='browse'){
  const ctx=this.unlock();if(!ctx)return;const request=++this.request;
  Promise.resolve(this.resuming).then(()=>{if(request!==this.request||ctx.state!=='running')return;try{
   this.halt();const arriving=action==='arrive',duration=arriving?.32:action==='exit'?.42:.28;
   if(!this.air){this.air=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.5),ctx.sampleRate);const data=this.air.getChannelData(0);let smooth=0;for(let i=0;i<data.length;i++){smooth=.7*smooth+.3*(Math.random()*2-1);data[i]=smooth;}}
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),t=ctx.currentTime;source.buffer=this.air;filter.type='bandpass';filter.Q.value=.55;filter.frequency.setValueAtTime(arriving?450:1100,t);filter.frequency.exponentialRampToValueAtTime(arriving?1400:300,t+duration);source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.23,t+duration*.3);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();if(this.source===source)this.source=null;};this.source=source;this.gain=gain;source.start(t);source.stop(t+duration);this.until=t+duration;this.timer=setTimeout(()=>this.stop(),Math.ceil(duration*1000)+80);
  }catch{}}).catch(()=>{});
 }
}
