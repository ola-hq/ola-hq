// A scroll-driven background only: no timers, audio graph, media requests or pointer gestures.
export function initNightSea({sea=document.querySelector('.wave26-night-sea'),scope=window,doc=document,motion=matchMedia('(prefers-reduced-motion: reduce)'),contrast=matchMedia('(prefers-contrast: more)'),connection=navigator.connection}={}){
 if(!sea)return {dispose(){}};
 let frame=0,disposed=false,quiet=true;
 const cancel=()=>{if(frame)scope.cancelAnimationFrame(frame);frame=0;};
 function paint(){frame=0;if(disposed||quiet)return;const available=Math.max(1,doc.documentElement.scrollHeight-scope.innerHeight),progress=Math.max(0,Math.min(1,scope.scrollY/available));sea.style.setProperty('--sea-offset',(-20*progress).toFixed(2)+'px');}
 function schedule(){if(!disposed&&!quiet&&!frame)frame=scope.requestAnimationFrame(paint);}
 function refresh(){quiet=motion.matches||contrast.matches||doc.hidden||!!connection?.saveData;sea.dataset.motion=quiet?'still':'flow';if(quiet){cancel();sea.style.removeProperty('--sea-offset');}else schedule();}
 scope.addEventListener('scroll',schedule,{passive:true});scope.addEventListener('resize',schedule);scope.addEventListener('wave26:layout',schedule);doc.addEventListener('visibilitychange',refresh);motion.addEventListener('change',refresh);contrast.addEventListener('change',refresh);connection?.addEventListener?.('change',refresh);refresh();
 return {dispose(){disposed=true;cancel();sea.dataset.motion='still';scope.removeEventListener('scroll',schedule);scope.removeEventListener('resize',schedule);scope.removeEventListener('wave26:layout',schedule);doc.removeEventListener('visibilitychange',refresh);motion.removeEventListener('change',refresh);contrast.removeEventListener('change',refresh);connection?.removeEventListener?.('change',refresh);}};
}
if(typeof document!=='undefined')initNightSea();
