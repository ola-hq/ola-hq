// Screen-space motion only. No browser permission or Favorite writes belong to this recognizer.
export function rapidShake(points){
 if(points.length<5)return false;
 const end=points.at(-1).t,recent=points.filter(p=>end-p.t<=900),p=[];
 for(const q of recent)if(!p.length||Math.hypot(q.x-p.at(-1).x,q.y-p.at(-1).y)>=8)p.push(q);
 if(p.length<5)return false;
 const duration=p.at(-1).t-p[0].t;if(duration<120||duration>900)return false;
 let path=0,turn=0,changes=0,last;
 for(let i=1;i<p.length;i++){
  const dx=p[i].x-p[i-1].x,dy=p[i].y-p[i-1].y;path+=Math.hypot(dx,dy);const angle=Math.atan2(dy,dx);
  if(last!==undefined){const delta=Math.abs(Math.atan2(Math.sin(angle-last),Math.cos(angle-last)));turn+=delta;if(delta>=Math.PI/3)changes++;}last=angle;
 }
 const span=Math.hypot(Math.max(...p.map(q=>q.x))-Math.min(...p.map(q=>q.x)),Math.max(...p.map(q=>q.y))-Math.min(...p.map(q=>q.y)));
 return path>=140&&span>=40&&path/duration>=.28&&Math.hypot(p.at(-1).x-p[0].x,p.at(-1).y-p[0].y)/path<=.6&&turn>=1.4*Math.PI&&(changes>=3||p.length>=9&&turn>=1.6*Math.PI);
}
// High-pass acceleration accepts repeated impacts, not gravity/orientation or a single movement.
export function motionShake(previous,event,time){
 const a=[event.acceleration,event.accelerationIncludingGravity].find(a=>a&&[a.x,a.y,a.z].every(Number.isFinite));if(!a)return {state:null,shake:false};
 const vector=[a.x,a.y,a.z],state={vector,time,hits:(previous?.hits||[]).filter(t=>time-t<=650)};
 if(previous&&time-previous.time<300&&Math.hypot(...vector.map((x,i)=>x-previous.vector[i]))>=15)state.hits.push(time);
 return {state,shake:state.hits.length>=3};
}
