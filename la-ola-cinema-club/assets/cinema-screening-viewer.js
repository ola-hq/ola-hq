import {mediaDelivery} from '../../assets/shared/media-delivery.js';
import {CinemaCardViewer} from './cinema-card-viewer.js?v=20261201-104';
const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
export const clipTime=seconds=>{const n=Math.max(0,Math.floor(Number.isFinite(seconds)?seconds:0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');};
// Video travels on the same physical card as the reviews. Playback controls stay outside its gesture plane.
export class CinemaScreeningViewer extends CinemaCardViewer{
 constructor(){
  super({sound:false,label:'Cinema experimental archive viewing room'});
  this.dialog.classList.add('screening-dialog','screening-room');
  this.stage.setAttribute('aria-label','Drag or swipe the clip card to browse. Pinch to zoom and twist to rotate. Desktop two-finger horizontal swipes browse. Double-tap the card or press Space to play or pause. Tap the surrounding space for playback controls; Hide controls puts them away. Escape closes the room.');
  this.closeButton.textContent='Close screening';this.closeButton.onclick=()=>this.close();
  const returnButton=this.dialog.querySelector('.cinema-stage-return');returnButton.textContent='Close screening';
  this.video=node('video','screening-card-video');this.video.playsInline=true;this.video.preload='none';this.video.tabIndex=-1;this.front.append(this.video);
  this.head=node('header','screening-room-head');const copy=node('div'),title=this.title=node('h2');title.id='screening-title';this.meta=node('p');copy.append(title,this.meta);this.position=node('span');this.head.append(copy,this.position);this.dialog.setAttribute('aria-labelledby',title.id);
  this.playButton=this.flipButton;this.playButton.hidden=false;this.playButton.disabled=false;this.muteButton=this.button('Mute',()=>{this.video.muted=!this.video.muted;this.syncPlayback();});
  this.seek=node('input','screening-room-seek');this.seek.type='range';this.seek.min='0';this.seek.max='100';this.seek.step='.1';this.seek.value='0';this.seek.setAttribute('aria-label','Playback position');this.seek.disabled=true;this.seek.addEventListener('input',()=>{if(Number.isFinite(this.video.duration))this.video.currentTime=Number(this.seek.value);});
  this.clock=node('span','screening-room-clock','0:00');const timeline=node('div','screening-room-timeline');timeline.append(this.seek,this.clock);
  this.fullscreenButton=this.button('Full screen',()=>this.fullscreen());this.fullscreenButton.hidden=!document.documentElement.requestFullscreen;
  this.previousClip=this.prev;this.nextClip=this.next;this.prev.textContent='Previous clip';this.next.textContent='Next clip';
  const controls=node('div','screening-room-actions');controls.append(this.closeButton,this.prev,this.next,this.playButton,this.muteButton,this.zoomButton,this.resetButton,this.fullscreenButton);
  this.companion=node('a','screening-room-companion');this.status=node('p','screening-room-status');this.status.setAttribute('role','status');
  const hide=this.button('Hide controls',()=>this.setControls(false));hide.className='screening-hide-controls';this.tools.classList.add('screening-room-panel');this.tools.replaceChildren(this.head,timeline,controls,this.companion,this.status,hide);
  for(const event of ['play','pause','ended','volumechange','timeupdate','loadedmetadata','durationchange'])this.video.addEventListener(event,()=>this.syncPlayback());
  this.video.addEventListener('error',()=>{this.status.textContent='This clip could not load. Try another clip or open its companion link.';});
  this.dialog.addEventListener('close',()=>{this.releaseMedia();if(this.ownsFullscreen&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});this.ownsFullscreen=false;});
  this.pauseHidden=()=>{if(document.hidden)this.video.pause();};document.addEventListener('visibilitychange',this.pauseHidden);
  this.fullscreenChanged=()=>{this.fullscreenButton.textContent=document.fullscreenElement?'Exit full screen':'Full screen';this.paint();};document.addEventListener('fullscreenchange',this.fullscreenChanged);
 }
 openArchive(items,index,trigger){this.open(items,index,trigger);}
 show(){
  this.releaseMedia();super.show();const item=this.items[this.index];this.dialog.dataset.clipId=item.id;
  this.title.textContent=item.title;this.meta.textContent=item.kind+' · '+item.durationLabel+(item.silent?' · Silent animation':'');this.position.textContent=(this.index+1)+' / '+this.items.length;this.status.textContent='';
  this.companion.href=item.companionURL;this.companion.textContent=item.companionLabel;this.video.poster=item.src;mediaDelivery.setSource(this.video,item.mediaSrc);this.video.setAttribute('aria-label',item.title+' · '+item.kind);this.seek.disabled=true;this.seek.value='0';this.syncPlayback();this.startPlayback();
 }
 updateFace(){super.updateFace();this.flipButton.textContent='Play / pause';}
 flip(){this.togglePlayback();}
 activate(){this.clearPhotoTap();if(!this.turning&&!this.pointers.size)this.togglePlayback();}
 toss(delta,options={}){if(!this.turning&&this.items.length>1)this.video.pause();return super.toss(delta,options);}
 async startPlayback(){const source=this.video.src;try{await this.video.play();}catch{if(this.video.src===source&&this.dialog.open)this.status.textContent='Press Play to start the clip.';}}
 togglePlayback(){if(!this.video.src)return;if(this.video.paused||this.video.ended){if(this.video.ended)this.video.currentTime=0;this.status.textContent='';this.startPlayback();}else this.video.pause();}
 syncPlayback(){if(!this.video)return;const v=this.video,item=this.items[this.index],duration=Number.isFinite(v.duration)?v.duration:0;this.playButton.textContent=v.ended?'Replay':v.paused?'Play':'Pause';this.playButton.setAttribute('aria-label',this.playButton.textContent+' clip');this.muteButton.disabled=Boolean(item?.silent);this.muteButton.textContent=item?.silent?'Silent':v.muted?'Unmute':'Mute';this.muteButton.setAttribute('aria-pressed',String(v.muted));this.seek.disabled=!duration;this.seek.max=String(duration||100);this.seek.value=String(v.currentTime||0);this.seek.setAttribute('aria-valuetext',clipTime(v.currentTime)+' of '+clipTime(duration));this.clock.textContent=clipTime(v.currentTime)+' / '+(duration?clipTime(duration):item?.durationLabel||'0:00');}
 releaseMedia(){if(!this.video)return;this.video.pause();this.video.removeAttribute('src');this.video.load();}
 async fullscreen(){try{if(document.fullscreenElement){await document.exitFullscreen();this.ownsFullscreen=false;}else{this.ownsFullscreen=true;await document.documentElement.requestFullscreen();if(!this.dialog.open)await document.exitFullscreen();}this.fullscreenChanged();}catch{this.ownsFullscreen=false;this.status.textContent='The room is already using the available screen. You can keep watching here.';}}
 destroy(){this.releaseMedia();document.removeEventListener('visibilitychange',this.pauseHidden);document.removeEventListener('fullscreenchange',this.fullscreenChanged);super.destroy();}
}
