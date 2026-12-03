// The ocean is drawn separately, so a new border never recompresses a photograph.
const ROOT=new URL('./',import.meta.url),ocean=new Image(),boat=new Image();
ocean.src=new URL('assets/space/milky-way-great-wave-landscape-v47.jpg',ROOT);boat.src=new URL('assets/voyage/sailboat.png',ROOT);
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),entries=new Set();let raf=0,last=0,artGeneration=0;
const hash=s=>[...s].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
const art=Object.fromEntries([
 ['camera','instant-camera'],['ducks','rave-duck-trio'],['capybara','capybara'],['ship','ola-explorer-ship'],['film','cinema-film-strip'],['ticket','cinema-ticket'],['record','wave-record']
].map(([key,file])=>{const image=new Image();image.assetURL=new URL('assets/ocean65/'+file+'.webp',ROOT).href;return [key,image];}));
const scenes=['boat','ducks','camera','capybara','ship','boat','film','ducks','ticket','record','capybara','boat'];
function visitor(c,kind,x,y,t){const image=kind==='boat'?boat:art[kind];if(image?.assetURL&&!image.src)image.src=image.assetURL;if(!image?.complete||!image.naturalWidth)return;
 const maxWidth=kind==='ducks'?202:kind==='ship'?194:180,maxHeight=kind==='boat'?112:116;
 const fit=Math.min(maxWidth/image.naturalWidth,maxHeight/image.naturalHeight),w=image.naturalWidth*fit,h=image.naturalHeight*fit;
 c.save();c.translate(x,y);c.rotate(Math.sin(t*(kind==='record'?.45:1.25))*(kind==='record'?.09:.04));c.drawImage(image,-w/2,-h/2,w,h);c.restore();
}
export function paintVoyage(c,t){const W=720,H=150;c.clearRect(0,0,W,H);c.fillStyle='#07243a';c.fillRect(0,0,W,H);
 // Larger travelling wave displacement, counter-moving water layers, and breaking foam.
 if(ocean.complete&&ocean.naturalWidth){for(let y=0;y<H;y+=3){const sx=65*Math.sin(t*.7+y*.035),sy=(y/H*.42+.35)*ocean.naturalHeight+28*Math.sin(t*.55+y*.06);c.drawImage(ocean,Math.max(0,80+sx),Math.max(0,sy),ocean.naturalWidth-220,Math.max(1,ocean.naturalHeight*.013),-18,y,756,4);}}
 c.fillStyle='#00395c35';c.fillRect(0,0,W,H);
 // The moving water is the path. No drawn guide lines cross the ocean.
 const i=Math.floor(t/15)%scenes.length,u=(t%15)/15,x=-140+u*1000,y=82+5*Math.sin(t*1.6);
 visitor(c,scenes[i],x,y,t);
 for(let k=0;k<24;k++){const px=(k*137+t*24)%W,py=120+12*Math.sin(k+t);c.fillStyle='#e0f8f377';c.beginPath();c.arc(px,py,k%3===0?1.5:.7,0,7);c.fill();}
}
function frame(now){raf=0;if(now-last>40){last=now;for(const e of entries){if(!e.canvas.isConnected){observer.unobserve(e.canvas);entries.delete(e);continue;}if(!e.visible)continue;const t=reduced.matches?12:(e.video.currentTime||0)+e.offset;if(e.lastTime===t&&e.lastArt===artGeneration)continue;e.lastTime=t;e.lastArt=artGeneration;e.canvas.getContext('2d')&&paintVoyage(e.canvas.getContext('2d'),t);}}if(!document.hidden&&[...entries].some(e=>e.visible&&!e.video.paused)&&!reduced.matches)raf=requestAnimationFrame(frame);}
function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame);}
const observer=new IntersectionObserver(rows=>{for(const row of rows){const e=[...entries].find(e=>e.canvas===row.target);if(e)e.visible=row.isIntersecting;}wake();});
export function attachVoyage(host,video){const canvas=document.createElement('canvas');canvas.width=720;canvas.height=150;canvas.className='polaroid-living-ocean';canvas.setAttribute('aria-hidden','true');host.append(canvas);const e={canvas,video,visible:false,offset:hash(video.getAttribute('aria-label')||video.poster||'wave')%180};entries.add(e);observer.observe(canvas);const update=()=>{e.offset=hash(video.currentSrc||video.poster||'wave')%180;wake();};for(const n of ['play','pause','seeked','loadedmetadata'])video.addEventListener(n,update);wake();return()=>{observer.unobserve(canvas);entries.delete(e);canvas.remove();for(const n of ['play','pause','seeked','loadedmetadata'])video.removeEventListener(n,update);};}
for(const image of [ocean,boat,...Object.values(art)])image.addEventListener('load',()=>{artGeneration++;wake();});document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else wake();});reduced.addEventListener?.('change',wake);
