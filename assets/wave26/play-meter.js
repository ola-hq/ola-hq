// Audible wall time AND distinct heard media ranges; seeking and short loops add no skipped content.
export function mergeHeard(ranges,start,end){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return ranges;
 const next=[];let a=start,b=end,placed=false;
 for(const [x,y] of ranges){if(y<a)next.push([x,y]);else if(b<x){if(!placed){next.push([a,b]);placed=true;}next.push([x,y]);}else{a=Math.min(a,x);b=Math.max(b,y);}}
 if(!placed)next.push([a,b]);return next;
}
export function createPlayMeter(duration){
 const threshold=Math.min(30,duration/2);let previous=null,seconds=0,ranges=[],qualified=false;
 return {sample(s,now){
  const eligible=!!s.playing&&!s.waiting&&!s.seeking&&!s.muted&&s.volume>0&&!s.error&&s.ready>=3&&Number.isFinite(s.time);
  if(previous&&previous.eligible&&eligible&&!qualified){const wall=(now-previous.now)/1000,media=s.time-previous.time,rate=Number.isFinite(s.rate)?s.rate:1;
   if(wall>0&&wall<=2.5&&media>0&&media<=wall*rate+.4){seconds+=wall;ranges=mergeHeard(ranges,Math.max(0,previous.time),Math.min(duration,s.time));}
  }
  previous={eligible,now,time:s.time};const heard=ranges.reduce((n,[a,b])=>n+b-a,0);qualified=qualified||(seconds+1e-6>=threshold&&heard+1e-6>=threshold);
  return {qualified,seconds,heard,threshold};
 },state(){return {qualified,seconds,heard:ranges.reduce((n,[a,b])=>n+b-a,0),threshold};}};
}
