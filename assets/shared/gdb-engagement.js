/* GDB public catalog interactions. No form values, captions, or typed searches. */
(()=>{
 'use strict';
 if(window.__gdbEngagementLoaded)return;window.__gdbEngagementLoaded=true;
 const safe=s=>String(s||'').replace(/[^a-z0-9_.:-]/gi,'-').slice(0,80);
 const emit=(action,id,seconds=0)=>window.dispatchEvent(new CustomEvent('ola:gdb',{detail:{action,id:safe(id),seconds}}));
 const mediaEvent=(event,id,percent)=>window.dispatchEvent(new CustomEvent('ola:gdb-media',{detail:{event,id:safe(id),percent}}));
 const visible=()=>document.visibilityState==='visible';
 const meters=new Map();
 // Credit actual advancing playback only. Seeking, buffering and hidden tabs earn no watch time.
 function meter(key,id,read){
  let last=Date.now(),position=0,ready=false,total=0,sent=0,mark=0,wasPlaying=false;
  const flush=()=>{const seconds=Math.floor(total)-sent;if(seconds>0){sent+=seconds;emit('media_watch',id,seconds)}};
  const sample=()=>{
   const now=Date.now(),wall=(now-last)/1000;last=now;const s=read(),delta=s.time-position;position=s.time;
   if(ready&&wasPlaying&&s.playing&&visible()&&delta>0&&delta<=Math.min(5,wall*2.5+.5))total+=Math.min(delta,wall);
   ready=true;if(s.playing&&!wasPlaying)mediaEvent('media_play',id);
   if(!s.playing&&wasPlaying){emit('media_pause',id);flush()}
   wasPlaying=s.playing;
   if(s.duration>0)for(const q of [25,50,75,100])if(total/s.duration*100>=q&&mark<q){mark=q;mediaEvent('media_progress',id,q)}
   if(Math.floor(total)-sent>=15)flush();
  };
  const reset=()=>{last=Date.now();position=read().time;ready=false;};
  const finish=()=>{sample();mediaEvent('media_complete',id);flush()};
  const close=()=>{sample();flush();meters.delete(key)};
  const result={sample,flush,reset,finish,close};meters.set(key,result);return result;
 }
 const native=new WeakMap();
 function scanNative(){for(const m of document.querySelectorAll('video,audio')){
  const raw=m.currentSrc||m.src||m.querySelector('source')?.src;if(!raw||m.closest('[data-analytics-ignore]'))continue;
  let url;try{url=new URL(raw,location.href)}catch{continue}
  const id='native:'+safe(url.pathname.split('/').pop());if(native.get(m)?.id===id&&meters.has(m))continue;
  native.get(m)?.tracker.close();
  const tracker=meter(m,id,()=>({time:Number(m.currentTime)||0,duration:Number(m.duration)||0,playing:!m.paused&&!m.ended&&!m.seeking&&m.readyState>=3}));
  native.set(m,{id,tracker});
  for(const name of ['play','playing','pause','waiting','timeupdate'])m.addEventListener(name,()=>{if(native.get(m)?.tracker===tracker)tracker.sample()});
  for(const name of ['seeking','seeked'])m.addEventListener(name,()=>{if(native.get(m)?.tracker===tracker)tracker.reset()});
  m.addEventListener('ended',()=>{if(native.get(m)?.tracker===tracker)tracker.finish()});
 }}
 // Official YouTube IFrame API attaches to already user-opened players; it never opens a video.
 let api;
 function youtubeAPI(){return api??=new Promise(resolve=>{
  if(window.YT?.Player){resolve();return}
  const previous=window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady=()=>{try{previous?.()}finally{resolve()}};
  if(!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')){const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.append(s)}
 });}
 const youtube=new WeakSet();
 function scanYouTube(){for(const frame of document.querySelectorAll('iframe')){
  let url;try{url=new URL(frame.src)}catch{continue}
  if(!['https://www.youtube.com','https://www.youtube-nocookie.com'].includes(url.origin)||!/^\/embed\/[-\w]{11}$/.test(url.pathname)||url.searchParams.get('enablejsapi')!=='1'||youtube.has(frame))continue;
  youtube.add(frame);const id='youtube:'+url.pathname.split('/').pop();emit('media_open',id);
  youtubeAPI().then(()=>{if(!frame.isConnected)return;let player,tracker;
   try{player=new window.YT.Player(frame,{events:{onReady:()=>{
    if(!frame.isConnected)return;
    tracker=meter(frame,id,()=>({time:player.getCurrentTime()||0,duration:player.getDuration()||0,playing:player.getPlayerState()===1}));tracker.sample();
   },onStateChange:e=>{if(!tracker)return;tracker.sample();if(e.data===0)tracker.finish()},onError:()=>tracker?.close()}})}catch{}
  });
 }}
 let section='',sectionTime=0,lastSectionTick=Date.now();
 function sectionTick(){
  const now=Date.now(),delta=Math.min(5,(now-lastSectionTick)/1000);lastSectionTick=now;
  if(visible()&&document.hasFocus()&&section)sectionTime+=delta;
  let next='',area=0;
  if(visible())for(const el of document.querySelectorAll('main section[id],main aside[id],main > [role="region"][id]')){
   const r=el.getBoundingClientRect(),a=Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))*Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left));
   if(a>area){area=a;next=el.id}
  }
  if(next!==section){sectionFlush();section=next;if(section)emit('section_view',section)}
  if(sectionTime>=15)sectionFlush();
 }
 function sectionFlush(){const seconds=Math.floor(sectionTime);if(section&&seconds>0){emit('section_time',section,seconds);sectionTime-=seconds}}
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[href]');if(!a)return;let u;try{u=new URL(a.href,location.href)}catch{return}
  const forms={'263498807281065':'tour-signals','263498214609061':'monthly','263497892210060':'merch-interest'};
  const form=forms[u.pathname.slice(1)];if(u.hostname==='form.jotform.com'&&form)emit('signup_intent',form);
  if(a.id==='gdb-cart-copy')emit('cart_copy','campus-store');
 },true);
 document.getElementById('gdb-cart-view')?.addEventListener('click',()=>emit('cart_open','campus-store'));
 document.getElementById('gdb-cart-copy')?.addEventListener('click',()=>emit('cart_copy','campus-store'));
 const scan=()=>{if(typeof document==='undefined'||!document.body)return;scanNative();scanYouTube();for(const [el,m]of meters)if(!el.isConnected)m.close()};
 new MutationObserver(scan).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
 setInterval(()=>{scan();for(const m of meters.values())m.sample()},1000);
 setInterval(sectionTick,5000);
 document.addEventListener('visibilitychange',()=>{for(const m of meters.values()){m.reset();m.flush()}sectionTick();sectionFlush()});
 window.addEventListener('pagehide',()=>{for(const m of meters.values()){m.reset();m.flush()}sectionTick();sectionFlush()});
 scan();sectionTick();
})();
