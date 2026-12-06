import {CardViewer} from '../../assets/ola-worlds/card-viewer.js?v=20261205-gdb-room1';
import {clamp,fitMedia,navigationIndex,swipeDirection,safeTime,videoIdFromSource,VideoOwner} from './gdb-room-core.js?v=20261205-gdb-room1';
const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const absolute=src=>new URL(src,document.baseURI).href;
const GROUPS=[['Orientation',['orientation-short','orientation-film']],['AYYBO Matrix',['ayybo-matrix']],['The Portal Story',['portal-story']],['4 YA MIND',['four-ya-mind-film','four-ya-mind-artwork']],['DIVA',['diva-film','diva-artwork']],['NEW DANCE',['new-dance-film','new-dance-artwork']],['Play Some Records',['play-some-records-science-film','play-some-records-science-artwork']]];
let stylesPromise,initialization;
function stylesheet(url,attribute){
 return new Promise((resolve,reject)=>{let link=document.querySelector(`link[${attribute}]`);if(link?.sheet){resolve();return;}if(!link){link=node('link');link.rel='stylesheet';link.href=url;link.setAttribute(attribute,'');document.head.append(link);}const done=()=>{cleanup();resolve();},fail=()=>{cleanup();reject(new Error('Room stylesheet unavailable'));},timer=setTimeout(fail,10000),cleanup=()=>{clearTimeout(timer);link.removeEventListener('load',done);link.removeEventListener('error',fail);};link.addEventListener('load',done,{once:true});link.addEventListener('error',fail,{once:true});if(link.sheet)done();});
}
export function roomStyles(){return stylesPromise??=Promise.all([stylesheet(new URL('../../assets/ola-worlds/card-viewer.css?v=20261205-gdb-room1',import.meta.url),'data-ola-viewer'),stylesheet(new URL('./gdb-viewing-room.css?v=20261205-gdb-room1',import.meta.url),'data-gdb-classroom-css')]);}

export class GDBClassroom extends CardViewer{
 constructor(groups){
  super({theme:'gdb',label:'GDB University viewing classroom',immersive:true,sound:false,physicalCard:false});
  this.groups=groups;this.states=new Map();this.zoomLevel=1;this.angle=0;this.offsetX=this.offsetY=0;this.itemEpoch=0;
  this.dialog.classList.add('gdb-classroom');this.dialog.dataset.controls='true';this.dialog.setAttribute('aria-labelledby','gdb-room-heading');
  this.scene=node('div','gdb-room-scene');this.scene.setAttribute('aria-hidden','true');
  const wall=node('div','gdb-room-wall'),wordmark=node('div','gdb-room-wordmark'),crest=node('img');crest.src=new URL('./gdb-polish/crest.png',import.meta.url);crest.alt='';wordmark.append(crest,node('span',null,'GDB UNIVERSITY'),node('small',null,'THE VIEWING CLASSROOM'));
  const board=node('div','gdb-room-whiteboard');board.append(node('strong',null,'PHRASING LAB'),node('span',null,'4 beats = 1 bar'),node('span',null,'CUE → MATCH → BLEND'));
  wall.append(wordmark,board,node('div','gdb-room-window'),node('div','gdb-room-door','OLA HQ'));
  const desk=node('div','gdb-room-desk');desk.append(node('i','gdb-room-monitor left'),node('i','gdb-room-monitor right'),node('span','gdb-room-radio','W26'));
  this.scene.append(wall,node('div','gdb-room-floor'),desk);this.dialog.prepend(this.scene);
  this.heading=node('h2',null,'GDB University');this.heading.id='gdb-room-heading';
  this.header=node('header','gdb-room-header');this.backButton=this.button('Back',()=>this.close());this.backButton.className='gdb-room-back';
  this.projectsButton=this.button('Projects',()=>this.toggleProjects());this.controlsButton=this.button('Hide controls',()=>this.setControls(this.dialog.dataset.controls!=='true'));
  this.header.append(this.backButton,this.heading,this.projectsButton,this.controlsButton);this.dialog.prepend(this.header);
  this.drawer=node('section','gdb-room-projects');this.drawer.hidden=true;this.drawer.setAttribute('aria-label','Choose a project or image collection');this.drawer.id='gdb-room-projects';this.projectsButton.setAttribute('aria-controls',this.drawer.id);this.projectsButton.setAttribute('aria-expanded','false');this.dialog.append(this.drawer);
  this.video=node('video','gdb-room-video');this.video.playsInline=true;this.video.preload='metadata';this.video.controls=false;this.video.setAttribute('playsinline','');this.front.append(this.video);
  this.owner=new VideoOwner(this.video,event=>this.videoState(event));
  this.playButton=this.button('Play',()=>this.owner.toggle());this.muteButton=this.button('Mute',()=>{if(!this.active?.silent)this.video.muted=!this.video.muted;});
  this.seek=node('input');this.seek.type='range';this.seek.min='0';this.seek.max='0';this.seek.step='.1';this.seek.value='0';this.seek.setAttribute('aria-label','Playback position');this.seek.addEventListener('input',()=>{try{this.video.currentTime=safeTime(Number(this.seek.value),this.video.duration,this.video.seekable);}catch{}});
  this.time=node('span','gdb-room-time','0:00 / 0:00');this.time.setAttribute('aria-live','off');
  this.transport=node('div','gdb-room-transport');this.transport.append(this.playButton,this.seek,this.time,this.muteButton);
  this.prev=this.button('Previous',()=>this.navigate(-1));this.next=this.button('Next',()=>this.navigate(1));this.fitButton=this.button('Fit / Center',()=>this.reset());
  this.moreButton=this.button('More',()=>{this.more.hidden=!this.more.hidden;this.moreButton.setAttribute('aria-expanded',String(!this.more.hidden));this.paint();});this.moreButton.setAttribute('aria-expanded','false');
  this.actions=node('div','gdb-room-actions');this.actions.append(this.prev,this.next,this.fitButton,this.moreButton);
  this.more=node('div','gdb-room-more');this.more.hidden=true;this.more.id='gdb-room-more';this.moreButton.setAttribute('aria-controls',this.more.id);
  this.fullButton=this.button('Full screen',()=>this.fullscreen());this.fullButton.hidden=!(document.documentElement.requestFullscreen||this.video.webkitEnterFullscreen);
  this.more.append(this.button('Zoom out',()=>this.zoomBy(1/1.25)),this.button('Zoom in',()=>this.zoomBy(1.25)),this.button('Rotate left',()=>this.rotate(-90)),this.button('Rotate right',()=>this.rotate(90)),this.fullButton);
  this.status=node('p','gdb-room-status');this.status.setAttribute('role','status');
  this.info=node('details','gdb-room-info');this.info.append(node('summary',null,'Caption / source'));this.credit=node('p');this.original=node('a',null,'Open original');this.original.target='_blank';this.original.rel='noopener';this.info.append(this.credit,this.original);this.info.addEventListener('toggle',()=>this.paint());
  this.tools.replaceChildren(this.transport,this.actions,this.more,this.status,this.info);
  this.caption.hidden=true;this.source.hidden=true;this.stage.setAttribute('aria-label','Artwork stage. Space plays or pauses video. Left and right browse within this project. Pinch to zoom; drag to position. Escape returns to the page.');
  this.dialog.addEventListener('keydown',e=>this.key(e),true);
  this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.close();});
  this.dialog.addEventListener('close',()=>this.finishClose());
  this.stage.addEventListener('wheel',e=>this.wheel(e),{passive:false});
  this.image.addEventListener('load',()=>this.paint());
  this.resize=()=>{if(this.dialog.open)this.paint();};this.observer=new ResizeObserver(this.resize);this.observer.observe(this.stage);this.observer.observe(this.tools);
  window.addEventListener('resize',this.resize);window.visualViewport?.addEventListener('resize',this.resize);
  this.visibility=()=>{if(document.hidden)this.owner.pause();};document.addEventListener('visibilitychange',this.visibility);
  this.pagehide=()=>{this.close();for(const group of this.groups)for(const item of group.items)item.releaseNative?.();};window.addEventListener('pagehide',this.pagehide);
 }
 open(items,index=0,opener=document.activeElement){
  if(!items.length)return;
  // Capture the actual trigger and native state before pausing / releasing anything.
  this.requested=items[index]||items[0];const nativeState=this.requested.captureNative?.();
  if(nativeState?.src===this.requested.src)this.owner.states.set(this.requested.id,nativeState);
  for(const group of this.groups)for(const item of group.items)item.releaseNative?.();
  if(!this.dialog.open){this.scroll={x:window.scrollX,y:window.scrollY};this.oldBodyOverflow=document.body.style.overflow;document.body.style.overflow='hidden';}
  try{super.open(items,index,opener);this.setControls(true);requestAnimationFrame(()=>{if(this.dialog.open)this.paint();});if(this.active?.type==='video')void this.owner.play();}
  catch(error){this.close();this.finishClose();throw error;}
 }
 show(){
  this.itemEpoch++;this.owner.release();this.cancelInput();this.image.removeAttribute('src');this.reset();
  const item=this.active=this.items[this.index];if(!item)return;
  this.heading.textContent=item.title;this.prev.disabled=this.index===0;this.next.disabled=this.index===this.items.length-1;
  this.credit.textContent=item.credit||item.title;this.original.href=item.src;this.original.textContent=item.type==='video'?'Open original video':'Open original image';
  this.transport.hidden=item.type!=='video';this.image.hidden=item.type==='video';this.video.hidden=item.type!=='video';this.dialog.dataset.media=item.type;
  this.status.textContent=`${this.index+1} of ${this.items.length} · ${item.groupTitle||'GDB University'}`;
  if(item.type==='video'){this.owner.load(item,item.nativeState);this.video.setAttribute('aria-label',item.title);}
  else{const token=this.itemEpoch,previous=this.image;this.image=node('img');this.image.draggable=false;this.image.decoding='async';previous.replaceWith(this.image);this.image.alt=item.title;this.image.onload=()=>{if(token===this.itemEpoch&&this.active===item)this.paint();};this.image.onerror=()=>{if(token===this.itemEpoch)this.status.textContent='Image unavailable. Open the original or choose another item.';};this.image.src=item.src;}
  this.drawer.hidden=true;this.projectsButton.setAttribute('aria-expanded','false');this.paint();
 }
 navigate(delta){const next=navigationIndex(this.index,delta,this.items.length);if(next===this.index)return;this.index=next;this.show();if(this.active.type==='video')void this.owner.play();}
 move(delta){this.navigate(delta);}forward(){this.navigate(1);}toss(delta){this.navigate(delta);}
 activate(){this.photoTap();}photoTap(){if(this.active?.type==='video')this.owner.toggle();else this.setControls(this.dialog.dataset.controls!=='true');}
 flip(){}loft(){}dismiss(){this.close();}exit(){this.close();}
 setControls(show){
  if(!this.tools)return;this.dialog.dataset.controls=String(show);this.tools.hidden=!show;
  if(this.controlsButton){this.controlsButton.textContent=show?'Hide controls':'Show controls';this.controlsButton.setAttribute('aria-expanded',String(show));}
  if(!show&&this.tools.contains(document.activeElement))this.stage.focus({preventScroll:true});this.paint();
 }
 reset(){this.zoomLevel=1;this.angle=0;this.offsetX=this.offsetY=this.tiltX=this.tiltY=0;this.paint();}
 zoomBy(factor){this.zoomLevel=clamp(this.zoomLevel*factor,1,4);if(this.zoomLevel===1)this.offsetX=this.offsetY=0;this.paint();}
 rotate(degrees){this.angle=(this.angle+degrees)%360;this.offsetX=this.offsetY=0;this.paint();}
 paint(){
  if(!this.stage||!this.card)return;if(this.header)this.dialog.style.setProperty('--gdb-room-header-bottom',this.header.offsetHeight+'px');const item=this.active,w=this.stage.clientWidth,h=this.stage.clientHeight;if(!w||!h)return;
  const iw=item?.type==='video'?(this.video?.videoWidth||9):(this.image.naturalWidth||16),ih=item?.type==='video'?(this.video?.videoHeight||16):(this.image.naturalHeight||10);
  const fit=fitMedia(iw,ih,w,h,this.angle||0),z=this.zoomLevel||1;
  const boundX=Math.max(0,(fit.boundsWidth*z-w*.9)/2),boundY=Math.max(0,(fit.boundsHeight*z-h*.9)/2);
  this.offsetX=clamp(this.offsetX||0,-boundX,boundX);this.offsetY=clamp(this.offsetY||0,-boundY,boundY);
  this.card.style.width=fit.width+'px';this.card.style.height=fit.height+'px';
  this.card.style.transform=`translate(-50%,-50%) translate(${this.offsetX}px,${this.offsetY}px) scale(${z}) rotateX(${this.reduced.matches?0:this.tiltX||0}deg) rotateY(${this.reduced.matches?0:this.tiltY||0}deg) rotateZ(${this.angle||0}deg)`;
 }
 key(e){
  const form=e.target.closest('input,textarea,select,video');
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();this.close();return;}
  if(['ArrowLeft','ArrowRight'].includes(e.key)){if(!form&&e.target===this.stage){e.preventDefault();this.navigate(e.key==='ArrowRight'?1:-1);}e.stopImmediatePropagation();return;}
  if((e.key===' '||e.key==='Enter')&&e.target===this.stage){e.preventDefault();e.stopImmediatePropagation();this.photoTap();return;}
  if(e.target===this.stage&&['ArrowUp','ArrowDown','f','F','r','R'].includes(e.key)){e.stopImmediatePropagation();return;}
 }
 videoState(event){
  if(!this.owner||!this.active||this.active.type!=='video')return;
  const v=this.video;this.playButton.textContent=v.ended?'Replay':v.paused?'Play':'Pause';this.muteButton.textContent=this.active.silent?'Silent':v.muted?'Unmute':'Mute';this.muteButton.disabled=Boolean(this.active.silent);this.muteButton.setAttribute('aria-pressed',String(v.muted));
  const duration=Number.isFinite(v.duration)?v.duration:0;this.seek.max=String(duration);this.seek.disabled=duration<=0;this.seek.value=String(v.currentTime||0);this.time.textContent=`${clock(v.currentTime)} / ${clock(duration)}`;
  if(event==='metadata')this.paint();if(event==='blocked')this.status.textContent='Press Play to start the clip.';if(event==='error')this.status.textContent='Video unavailable here. Use Open original or the page’s Play here fallback.';
 }
 toggleProjects(){
  const show=this.drawer.hidden;this.drawer.hidden=!show;this.projectsButton.setAttribute('aria-expanded',String(show));if(!show){this.projectsButton.focus();return;}
  this.drawer.replaceChildren(node('h3',null,'Choose a project'));
  for(const group of this.groups){if(!group.items.length)continue;const b=this.button(`${group.title} · ${group.items.length}`,()=>{this.setCollection(group.items);this.index=0;this.show();this.stage.focus();if(this.active.type==='video')void this.owner.play();});this.drawer.append(b);}
  this.drawer.querySelector('button')?.focus();
 }
 down(e){
  if(e.target.closest?.('button,a,input,select,summary'))return;e.preventDefault();if(e.pointerType!=='native-touch')try{this.stage.setPointerCapture(e.pointerId);}catch{}
  this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});this.dialog.dataset.dragging='true';
  if(this.pointers.size===1){this.multiEver=false;this.suppressTap=false;this.travel=0;this.startPoint={x:e.clientX,y:e.clientY,panX:this.offsetX,panY:this.offsetY,zoom:this.zoomLevel,angle:this.angle};}
  else{this.multiEver=true;this.suppressTap=true;const [a,b]=[...this.pointers.values()];this.pinchState={distance:Math.hypot(a.x-b.x,a.y-b.y),angle:Math.atan2(b.y-a.y,b.x-a.x),x:(a.x+b.x)/2,y:(a.y+b.y)/2,zoom:this.zoomLevel,rotation:this.angle,panX:this.offsetX,panY:this.offsetY};}
 }
 drag(e){
  if(!this.pointers.has(e.pointerId))return;e.preventDefault();this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(this.pointers.size>1){const [a,b]=[...this.pointers.values()],p=this.pinchState,angle=Math.atan2(b.y-a.y,b.x-a.x)-p.angle;this.zoomLevel=clamp(p.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,p.distance),1,4);this.angle=p.rotation+Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI;this.offsetX=p.panX+(a.x+b.x)/2-p.x;this.offsetY=p.panY+(a.y+b.y)/2-p.y;this.suppressTap=true;}
  else if(this.startPoint){const dx=e.clientX-this.startPoint.x,dy=e.clientY-this.startPoint.y;this.travel=Math.max(this.travel,Math.hypot(dx,dy));if(this.travel>8)this.suppressTap=true;if(this.zoomLevel>1.02){this.offsetX=this.startPoint.panX+dx;this.offsetY=this.startPoint.panY+dy;}else{this.tiltX=clamp(-dy/25,-5,5);this.tiltY=clamp(dx/25,-5,5);}}
  this.paint();
 }
 up(e,commit){
  if(!this.pointers.has(e.pointerId))return;const start=this.startPoint;this.pointers.delete(e.pointerId);
  if(this.pointers.size){this.multiEver=true;const p=[...this.pointers.values()][0];this.startPoint={x:p.x,y:p.y,panX:this.offsetX,panY:this.offsetY,zoom:this.zoomLevel,angle:this.angle};return;}
  const rect=this.stage.getBoundingClientRect();const delta=start?swipeDirection({dx:e.clientX-start.x,dy:e.clientY-start.y,width:rect.width,multi:this.multiEver,zoom:start.zoom,angle:start.angle,cancelled:!commit,releaseX:e.clientX-rect.left}):0;
  this.dialog.dataset.dragging='false';this.tiltX=this.tiltY=0;if(delta){this.suppressTap=true;this.navigate(delta);}else this.paint();
  if(e.pointerType==='native-touch'&&commit&&!this.multiEver&&this.travel<8){this.suppressTap=true;this.photoTap();}
 }
 wheel(e){
  e.preventDefault();if(this.pointers.size)return;const unit=e.deltaMode===1?16:e.deltaMode===2?this.stage.clientHeight:1,dx=e.deltaX*unit,dy=e.deltaY*unit;
  if(e.ctrlKey){this.zoomBy(Math.exp(-dy*.002));return;}if(e.altKey){this.angle+=dy*.12;this.paint();return;}if(e.shiftKey||this.zoomLevel>1.02||Math.abs(this.angle%360)>.5){this.offsetX-=e.shiftKey?(dx||dy):dx;this.offsetY-=e.shiftKey?0:dy;this.paint();return;}
  const now=performance.now();if(Math.abs(dx)<Math.abs(dy)*1.5||now<(this.wheelBlockedUntil||0))return;
  if(now-(this.wheelLast||0)>180||Math.sign(dx)!==Math.sign(this.wheelTotal||dx))this.wheelTotal=0;this.wheelLast=now;this.wheelTotal=(this.wheelTotal||0)+dx;
  if(Math.abs(this.wheelTotal)>=96){this.wheelBlockedUntil=now+260;this.navigate(this.wheelTotal>0?1:-1);this.wheelTotal=0;}
 }
 cancelInput(){const held=[...this.pointers.keys()];this.pointers.clear();for(const id of held)try{if(this.stage.hasPointerCapture?.(id))this.stage.releasePointerCapture(id);}catch{}this.startPoint=this.pinchState=null;this.multiEver=false;this.wheelTotal=0;this.wheelBlockedUntil=Math.max(this.wheelBlockedUntil||0,performance.now()+180);this.tiltX=this.tiltY=0;this.card.getAnimations?.().forEach(a=>a.cancel());this.dialog.dataset.dragging='false';}
 async fullscreen(){
  if(document.fullscreenElement){if(document.fullscreenElement===this.fullscreenOwner)try{await document.exitFullscreen();}catch{}return;}
  if(!document.documentElement.requestFullscreen){if(this.active?.type==='video'&&this.video.webkitEnterFullscreen){try{this.video.webkitEnterFullscreen();}catch{this.status.textContent='Full screen is unavailable. The classroom already fills the window.';}}return;}
  const token=this.itemEpoch,owner=document.documentElement;this.fullscreenOwner=owner;
  try{await owner.requestFullscreen();if(!this.dialog.open||token!==this.itemEpoch){if(document.fullscreenElement===owner&&(!this.dialog.open||this.fullscreenOwner!==owner))await document.exitFullscreen();}}
  catch{if(this.dialog.open)this.status.textContent='Full screen is unavailable. The classroom already fills the window.';this.fullscreenOwner=null;}
 }
 close(){this.itemEpoch++;this.owner?.release();this.image.removeAttribute('src');this.cancelInput();if(this.dialog.open)super.close();else this.finishClose();if(this.fullscreenOwner&&document.fullscreenElement===this.fullscreenOwner)document.exitFullscreen?.().catch(()=>{});this.fullscreenOwner=null;}
 finishClose(){
  this.owner?.release();this.drawer.hidden=true;this.projectsButton.setAttribute('aria-expanded','false');
  if(this.oldBodyOverflow!==undefined){document.body.style.overflow=this.oldBodyOverflow;this.oldBodyOverflow=undefined;}
  if(this.scroll){window.scrollTo(this.scroll.x,this.scroll.y);this.scroll=null;}
  this.active?.restoreNative?.(this.owner.states.get(this.active.id));
 }
 destroy(){this.close();this.owner.destroy();this.observer.disconnect();window.removeEventListener('resize',this.resize);window.visualViewport?.removeEventListener('resize',this.resize);document.removeEventListener('visibilitychange',this.visibility);window.removeEventListener('pagehide',this.pagehide);this.dialog.remove();}
}
const clock=n=>{n=Math.max(0,Number.isFinite(n)?Math.floor(n):0);return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;};

export function collectVideos(){
 const byId=new Map(),groups=[];let unnamed=0;
 for(const video of document.querySelectorAll('main video')){
  const article=video.closest('article,figure')||video.parentElement,raw=video.currentSrc||video.getAttribute('src')||video.querySelector('source[src]')?.getAttribute('src');if(!raw)continue;
  const id=article?.id||videoIdFromSource(raw)||`page-video:${location.pathname}:${++unnamed}`;
  const item={id,type:'video',src:absolute(raw),poster:video.poster||'',title:video.getAttribute('aria-label')||article.querySelector('h3')?.textContent?.trim()||'GDB film',credit:article.querySelector('.media-runtime')?.textContent?.trim()||article.querySelector('p')?.textContent?.trim()||'',silent:id==='ayybo-matrix'||/\bsilent\b/i.test(article.querySelector('.media-runtime')?.textContent||'')};
  const sources=[...video.querySelectorAll('source')].map(n=>[n,n.getAttribute('src')]),ownSrc=video.getAttribute('src');let nativeEpoch=0,restoreListener;
  item.captureNative=()=>{if(video.currentSrc||video.getAttribute('src')||video.querySelector('source[src]'))return item.nativeState={src:item.src,time:video.currentTime,muted:video.muted,volume:video.volume,rate:video.playbackRate};};
  item.releaseNative=()=>{item.captureNative();nativeEpoch++;if(restoreListener)video.removeEventListener('loadedmetadata',restoreListener);restoreListener=null;video.pause();video.removeAttribute('src');for(const [n]of sources)n.removeAttribute('src');video.load();};
  item.restoreNative=state=>{if(!item.fallback?.open)return;nativeEpoch++;const token=nativeEpoch;if(restoreListener)video.removeEventListener('loadedmetadata',restoreListener);video.pause();if(ownSrc)video.src=absolute(ownSrc);for(const [n,src]of sources)if(src)n.src=absolute(src);const s=state?.src===item.src?state:item.nativeState;video.muted=item.silent?true:s?.muted??false;video.volume=s?.volume??1;video.playbackRate=s?.rate??1;restoreListener=()=>{if(token!==nativeEpoch)return;try{video.currentTime=safeTime(s?.time||0,video.duration,video.seekable);}catch{}video.pause();};video.addEventListener('loadedmetadata',restoreListener,{once:true});video.load();};
  byId.set(id,item);item.native=video;
 }
 for(const [title,ids]of GROUPS){const items=ids.map(id=>byId.get(id)).filter(Boolean);if(items.length){items.forEach(x=>x.groupTitle=title);groups.push({title,items});}}
 // Future archive additions remain discoverable without being silently assigned to an old project.
 for(const item of byId.values())if(!groups.some(g=>g.items.includes(item))){item.groupTitle=item.title;groups.push({title:item.title,items:[item]});}
 return {byId,groups};
}
function enhanceVideos(viewer,registry){
 for(const item of registry.byId.values()){
  const v=item.native;item.captureNative();item.releaseNative();const launch=node('button','gdb-room-film-launch');launch.type='button';launch.setAttribute('aria-label','Watch '+item.title+' in the GDB classroom');
  if(item.poster){const img=node('img');img.src=item.poster;img.alt='';img.loading='lazy';img.dataset.noRoom='true';launch.append(img);}launch.append(node('span',null,'Watch in classroom'));
  v.before(launch);const fallback=node('details','gdb-room-native-fallback');fallback.append(node('summary',null,'Play here instead'));v.before(fallback);fallback.append(v);item.fallback=fallback;
  launch.addEventListener('click',()=>{const group=registry.groups.find(g=>g.items.includes(item));viewer.open(group.items,group.items.indexOf(item),launch);});
  fallback.addEventListener('toggle',()=>{if(fallback.open){for(const other of registry.byId.values())if(other!==item)other.releaseNative();item.restoreNative(viewer.owner.states.get(item.id));}else item.releaseNative();});
 }
 document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest('a[href]');if(!a||a.target==='_blank'||a.hasAttribute('download'))return;const url=new URL(a.href,document.baseURI);if(url.origin!==location.origin||url.pathname!==location.pathname)return;let id;try{id=decodeURIComponent(url.hash.slice(1));}catch{return;}const item=registry.byId.get(id);if(!item)return;e.preventDefault();const group=registry.groups.find(g=>g.items.includes(item));viewer.open(group.items,group.items.indexOf(item),a);});
}
function enhanceImages(viewer,groups){
 const collections=new Map();let count=0;
 for(const img of document.querySelectorAll('main img')){
  if(img.closest('header,nav,button,.gdb-room-native-fallback,.gdb-room-film-launch,[data-no-room]')||img.hasAttribute('data-no-room')||/-badge\.svg(?:\?|$)|favicon/i.test(img.getAttribute('src')||''))continue;
  const anchor=img.closest('a[href]');if(anchor&&!/\.(?:jpe?g|png|webp|gif|avif)(?:[?#]|$)/i.test(anchor.href))continue;
  const section=img.closest('section')||document.querySelector('main'),title=section.querySelector('h2')?.textContent?.trim()||'Campus images';let group=collections.get(section);if(!group){group={title,items:[]};collections.set(section,group);groups.push(group);}
  const imageTitle=img.alt||img.closest('.card,figure,article')?.querySelector('h3,figcaption')?.textContent?.trim()||'GDB artwork';
  const item={id:`image:${location.pathname}:${++count}`,type:'image',src:img.currentSrc||img.src,title:imageTitle,credit:img.closest('figure')?.querySelector('figcaption')?.textContent?.trim()||imageTitle,groupTitle:group.title};group.items.push(item);
  let trigger=anchor;if(!trigger){trigger=node('button','gdb-room-image-launch');trigger.type='button';trigger.setAttribute('aria-label','View '+item.title+' in the GDB classroom');img.before(trigger);trigger.append(img);}
  trigger.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();viewer.open(group.items,group.items.indexOf(item),trigger);});
 }
}
export function initGDBRoom(){
 return initialization??=(async()=>{if(typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return null;await roomStyles();const registry=collectVideos(),viewer=new GDBClassroom(registry.groups);enhanceVideos(viewer,registry);enhanceImages(viewer,registry.groups);document.documentElement.dataset.gdbViewingRoom='ready';return viewer;})();
}
