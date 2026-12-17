import {CardViewer} from '../../assets/ola-worlds/card-viewer.js?v=20261205-gdb-room2';
import {clamp,fitMedia,navigationIndex,safeTime,videoIdFromSource,VideoOwner} from './gdb-room-core.js?v=20261206-gdb-rate1';
import {GDBTrackpad,guardProjectControls,bindProjectControl} from './gdb-room-input.js?v=20261205-gdb-room2';
import {BOARD_SIZE,BOARD_TARGETS,isProjectBoard,discoverProjects} from './gdb-room-board.js?v=20261205-gdb-room2';
const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const absolute=src=>new URL(src,document.baseURI).href;
const GROUPS=[['Orientation',['orientation-short','orientation-film']],['AYYBO Matrix',['ayybo-matrix']],['The Portal Story',['portal-story']],['4 YA MIND',['four-ya-mind-film','four-ya-mind-artwork']],['DIVA',['diva-film','diva-artwork']],['NEW DANCE',['new-dance-film','new-dance-artwork']],['Play Some Records',['play-some-records-science-film','play-some-records-science-artwork']]];
let stylesPromise,initialization;
function stylesheet(url,attribute){
 return new Promise((resolve,reject)=>{let link=document.querySelector(`link[${attribute}]`);if(link?.sheet){resolve();return;}if(!link){link=node('link');link.rel='stylesheet';link.href=url;link.setAttribute(attribute,'');document.head.append(link);}const done=()=>{cleanup();resolve();},fail=()=>{cleanup();reject(new Error('Room stylesheet unavailable'));},timer=setTimeout(fail,10000),cleanup=()=>{clearTimeout(timer);link.removeEventListener('load',done);link.removeEventListener('error',fail);};link.addEventListener('load',done,{once:true});link.addEventListener('error',fail,{once:true});if(link.sheet)done();});
}
export function roomStyles(){return stylesPromise??=Promise.all([stylesheet(new URL('../../assets/ola-worlds/card-viewer.css?v=20261205-gdb-room2',import.meta.url),'data-ola-viewer'),stylesheet(new URL('./gdb-viewing-room.css?v=20261217-inline1',import.meta.url),'data-gdb-classroom-css')]);}

export class GDBClassroom extends CardViewer{
 constructor(groups,{merchOnly=false}={}){
  super({theme:'gdb',label:'GDB University viewing classroom',immersive:true,sound:false,physicalCard:true,paperBack:false,backgroundNavigation:true,doubleTapDetails:true});
  this.groups=groups;this.merchOnly=merchOnly;this.itemEpoch=0;this.scale=1;this.orientation=0;this.faceY=0;this.panX=this.panY=this.rotX=this.rotY=this.rotZ=0;this.boardDisposals=[];
  this.dialog.classList.add('gdb-classroom');this.dialog.dataset.controls='true';this.dialog.setAttribute('aria-labelledby','gdb-room-heading');
  this.scene=node('div','gdb-room-scene');this.scene.setAttribute('aria-hidden','true');
  const wall=node('div','gdb-room-wall'),wordmark=node('div','gdb-room-wordmark');wordmark.append(node('span',null,'THE VIEWING CLASSROOM'),node('small',null,'AFTER HOURS · GDB.000.26'));
  const board=node('div','gdb-room-whiteboard');board.append(node('strong',null,'PHRASING LAB'),node('span',null,'4 beats = 1 bar'),node('span',null,'CUE → MATCH → BLEND'));
  wall.append(wordmark,board,node('div','gdb-room-window'),node('div','gdb-room-door','STUDIO 000'));
  const desk=node('div','gdb-room-desk');desk.append(node('i','gdb-room-monitor left'),node('i','gdb-room-monitor right'),node('span','gdb-room-radio','BASSUS EST VITA'));
  this.scene.append(wall,node('div','gdb-room-floor'),desk);this.dialog.prepend(this.scene);
  this.heading=node('h2',null,'GDB University');this.heading.id='gdb-room-heading';
  this.header=node('header','gdb-room-header');this.backButton=this.button(this.merchOnly?'Back to store':'Back',()=>this.close());this.backButton.className='gdb-room-back';
  this.projectsButton=this.button(this.merchOnly?'Merch photos':'Projects',()=>this.toggleProjects());this.controlsButton=this.button('Hide controls',()=>this.setControls(this.dialog.dataset.controls!=='true'));
  this.brand=node('img','gdb-room-header-brand');this.brand.src=new URL('./gdb-polish/gdb-wordmark.webp',import.meta.url);this.brand.alt='GDB University';this.brand.width=144;this.brand.height=48;
  this.header.append(this.backButton,this.brand,this.heading,this.projectsButton,this.controlsButton);this.dialog.prepend(this.header);
  this.drawer=node('section','gdb-room-projects');this.drawer.hidden=true;this.drawer.setAttribute('aria-label','Choose a project or image collection');this.drawer.id='gdb-room-projects';this.projectsButton.setAttribute('aria-controls',this.drawer.id);this.projectsButton.setAttribute('aria-expanded','false');this.dialog.append(this.drawer);
  this.video=node('video','gdb-room-video');this.video.playsInline=true;this.video.preload='metadata';this.video.controls=false;this.video.setAttribute('playsinline','');this.front.append(this.video);
  this.reverse.hidden=true;this.boardLayer=node('div','gdb-board-targets');this.boardLayer.hidden=true;this.front.append(this.boardLayer);
  this.shelf=node('div','gdb-room-shelf');this.shelf.setAttribute('aria-hidden','true');this.stage.append(this.shelf);
  this.trackpad=new GDBTrackpad(this);this.releaseControlGuard=guardProjectControls(this.stage,()=>this.cancelInput());
  this.owner=new VideoOwner(this.video,event=>this.videoState(event));
  this.playButton=this.button('Play',()=>this.owner.toggle());this.muteButton=this.button('Mute',()=>{if(!this.active?.silent)this.video.muted=!this.video.muted;});
  this.seek=node('input');this.seek.type='range';this.seek.min='0';this.seek.max='0';this.seek.step='.1';this.seek.value='0';this.seek.setAttribute('aria-label','Playback position');this.seek.addEventListener('input',()=>{try{this.video.currentTime=safeTime(Number(this.seek.value),this.video.duration,this.video.seekable);}catch{}});
  this.time=node('span','gdb-room-time','0:00 / 0:00');this.time.setAttribute('aria-live','off');
  this.transport=node('div','gdb-room-transport');this.transport.append(this.playButton,this.seek,this.time,this.muteButton);
  this.prev=this.button('Previous',()=>this.navigate(-1));this.next=this.button('Next',()=>this.navigate(1));this.fitButton=this.button('Center card',()=>this.reset());
  this.moreButton=this.button('More',()=>{this.more.hidden=!this.more.hidden;this.moreButton.setAttribute('aria-expanded',String(!this.more.hidden));this.paint();});this.moreButton.setAttribute('aria-expanded','false');
  this.actions=node('div','gdb-room-actions');this.actions.append(this.prev,this.next,this.fitButton,this.moreButton);
  this.more=node('div','gdb-room-more');this.more.hidden=true;this.more.id='gdb-room-more';this.moreButton.setAttribute('aria-controls',this.more.id);
  this.fullButton=this.button('Full screen',()=>this.fullscreen());this.fullButton.hidden=!(document.documentElement.requestFullscreen||this.video.webkitEnterFullscreen);
  this.flipButton.onclick=()=>this.flip();
  this.more.append(this.button('Smaller',()=>this.zoom(this.scale/1.25)),this.button('Bigger',()=>this.zoom(this.scale*1.25)),this.button('Rotate left',()=>this.rotate(-90)),this.button('Rotate right',()=>this.rotate(90)),this.flipButton,this.button('Rest on shelf',()=>this.restOnShelf()),this.button('Spin and return',()=>this.loft({playMotion:true})),this.fullButton);
  this.volume=node('input');this.volume.type='range';this.volume.min='0';this.volume.max='1';this.volume.step='.05';this.volume.value='1';this.volume.setAttribute('aria-label','Video volume');this.volume.addEventListener('input',()=>{if(!this.active?.silent)this.video.volume=Number(this.volume.value);});
  this.speed=node('select');this.speed.setAttribute('aria-label','Playback speed');for(const rate of [.5,.75,1,1.25,1.5,2]){const option=node('option',null,rate+'×');option.value=String(rate);this.speed.append(option);}this.speed.value='1';this.speed.addEventListener('change',()=>{this.video.playbackRate=Number(this.speed.value);});this.more.append(this.volume,this.speed);
  this.status=node('p','gdb-room-status');this.status.setAttribute('role','status');
  this.info=node('details','gdb-room-info');this.info.append(node('summary',null,'Caption / source'));this.credit=node('p');this.original=node('a',null,'Open original');this.original.target='_blank';this.original.rel='noopener';this.info.append(this.credit,this.original);this.info.addEventListener('toggle',()=>this.paint());
  this.programmeLink=node('a','gdb-programme-fallback','Open the complete Media programme');this.programmeLink.href=new URL(this.merchOnly?'../store.html':'../media.html',import.meta.url);if(this.merchOnly){this.programmeLink.textContent='Back to Campus Store';this.programmeLink.addEventListener('click',event=>{event.preventDefault();this.close();});}
  this.boardCompanion=node('section','gdb-board-companion');this.boardCompanion.hidden=true;this.boardCompanion.setAttribute('aria-label','Noticeboard project list');
  this.tools.replaceChildren(this.transport,this.actions,this.more,this.status,this.boardCompanion,this.info,this.programmeLink);
  this.caption.hidden=true;this.source.hidden=true;this.stage.setAttribute('aria-label','Artwork stage. Space plays or pauses video. Left and right browse within this project. Pinch to zoom; drag to position. Escape returns to the page.');
  this.dialog.addEventListener('keydown',e=>this.key(e),true);
  this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.close();});
  this.dialog.addEventListener('close',()=>this.finishClose());
  this.modifier=e=>{if(['Shift','Alt','Control','Meta'].includes(e.key))this.trackpad.cancel();};this.dialog.addEventListener('keydown',this.modifier,true);this.dialog.addEventListener('keyup',this.modifier,true);
  this.blur=()=>this.cancelInput();window.addEventListener('blur',this.blur);
  this.image.addEventListener('load',()=>this.paint());
  this.resize=()=>{if(this.dialog.open)this.paint();};this.observer=new ResizeObserver(this.resize);this.observer.observe(this.stage);this.observer.observe(this.tools);
  window.addEventListener('resize',this.resize);window.visualViewport?.addEventListener('resize',this.resize);
  this.visibility=()=>{if(document.hidden){this.cancelInput();this.owner.pause();}};document.addEventListener('visibilitychange',this.visibility);
  this.pagehide=()=>{this.close();for(const group of this.groups)for(const item of group.items)item.releaseNative?.();};window.addEventListener('pagehide',this.pagehide);
 }
 open(items,index=0,opener=document.activeElement){
  if(!items.length)return;
  // Capture the actual trigger and native state before pausing / releasing anything.
  this.requested=items[index]||items[0];const nativeState=this.requested.captureNative?.();
  if(nativeState?.src===this.requested.src){this.owner.states.set(this.requested.id,nativeState);if(!this.requested.silent)this.owner.setPreferences(nativeState);}
  this.nextPlaybackIntent=false;
  for(const group of this.groups)for(const item of group.items)item.releaseNative?.();
  if(!this.dialog.open){this.scroll={x:window.scrollX,y:window.scrollY};this.oldBodyOverflow=document.body.style.overflow;document.body.style.overflow='hidden';}
  try{super.open(items,index,opener);this.setControls(true);requestAnimationFrame(()=>{if(this.dialog.open)this.paint();});if(this.active?.type==='video')void this.owner.play();}
  catch(error){this.close();this.finishClose();throw error;}
 }
 show(){
  const wantsPlay=this.nextPlaybackIntent??this.playbackIntent();this.nextPlaybackIntent=undefined;
  this.itemEpoch++;this.owner.release();this.cancelInput({motion:!this.browseCommitting});this.image.removeAttribute('src');this.reset();
  const item=this.active=this.items[this.index];if(!item)return;
  const singleFilm=item.type==='video'&&this.items.length===1;
  this.dialog.dataset.singleFilm=String(singleFilm);
  this.prev.hidden=this.next.hidden=singleFilm;
  this.heading.textContent=item.id==='pop-quiz'?item.title.replace(' — a GDB Wave fan film',''):item.title;
  this.heading.title=item.title;
  this.prev.disabled=this.index===0;this.next.disabled=this.index===this.items.length-1;
  this.credit.textContent=item.credit||item.title;this.original.href=item.src;this.original.textContent=item.type==='video'?'Open original video':'Open original image';
  this.stage.setAttribute('aria-label',item.type==='video'?'Film card. Space plays or pauses. Drag to position; pinch to resize; R rotates. Playback controls are separate below.':'Image card. Double-tap or F for information back. Drag to position; pinch to resize; R rotates. Projects and image controls are below.');
  this.transport.hidden=item.type!=='video';this.volume.hidden=this.speed.hidden=item.type!=='video';this.image.hidden=item.type==='video';this.video.hidden=item.type!=='video';this.dialog.dataset.media=item.type;
  this.flipButton.hidden=item.type==='video';this.flipButton.disabled=item.type==='video';this.updateFace();
  this.status.textContent=singleFilm?'':`${this.index+1} of ${this.items.length} · ${item.groupTitle||'GDB University'}`;
  this.back.replaceChildren(node('h2',null,item.title),node('p',null,'Information about this image — not an archival reverse scan.'),node('p',null,item.description||item.credit||item.title));const source=node('a',null,'Open original image');source.href=item.src;source.target='_blank';source.rel='noopener';this.back.append(source);
  if(item.type==='video'){this.owner.load(item,item.nativeState);this.video.setAttribute('aria-label',item.title);void this.owner.continueWhenReady(wantsPlay);}
  else{const token=this.itemEpoch,previous=this.image;this.image=node('img');this.image.draggable=false;this.image.decoding='async';previous.replaceWith(this.image);this.image.alt=item.title;this.image.onload=()=>{if(token===this.itemEpoch&&this.active===item)this.paint();};this.image.onerror=()=>{if(token===this.itemEpoch)this.status.textContent='Image unavailable. Open the original or choose another item.';};this.image.src=item.src;}
  this.drawer.hidden=true;this.projectsButton.setAttribute('aria-expanded','false');
  this.renderBoard();if(item.type==='image'&&isProjectBoard(item.src))void this.loadBoard(this.itemEpoch);this.paint();
 }
 playbackIntent(){return Boolean(this.owner.intent&&!this.video.ended);}
 trapFocus(event){const list=[...this.dialog.querySelectorAll('button:not(:disabled),a[href],textarea,input,select,[tabindex="0"]')].filter(node=>!node.closest('[inert],[hidden],[aria-hidden="true"]')&&node.getClientRects().length);const first=list[0],last=list.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}
 navigate(delta){return this.move(delta);}
 move(delta){
  if(this.turning||this.pointers.size||navigationIndex(this.index,delta,this.items.length)===this.index)return false;
  this.trackpad?.cancel();return CardViewer.prototype.toss.call(this,Math.sign(delta),{paperFlip:true});
 }
 forward(){return this.move(1);}toss(delta){return this.move(delta);}
 activate(){if(this.active?.type==='video')void this.owner.toggle();else this.flip();}
 photoTap(event){if(this.active?.type==='video')void this.owner.toggle();else if(event)CardViewer.prototype.photoTap.call(this,event);else this.flip();}
 flip(){if(this.active?.type!=='image'||this.turning||this.pointers.size)return;this.trackpad?.cancel();this.clearPhotoTap();this.flipped=!this.flipped;this.faceY=this.flipped?180:0;this.updateFace();this.paint();(this.flipped?this.back:this.stage).focus({preventScroll:true});}
 updateFace(){
  const face=Math.abs((this.faceY||0)%360),details=Boolean(this.active?.type==='image'&&face>90&&face<270);this.flipped=details;this.dialog.dataset.details=String(details);
  this.front.inert=details;this.back.inert=!details;this.front.setAttribute('aria-hidden',String(details));this.back.setAttribute('aria-hidden',String(!details));this.back.hidden=this.active?.type!=='image';
  this.caption.textContent=details?'Image information, not an archival reverse scan':this.active?.title||'GDB artwork';
  this.flipButton.textContent=details?'Return to image':'Flip / Details';this.flipButton.setAttribute('aria-pressed',String(details));this.stage.style.touchAction=details?'pan-y':'none';if(this.boardLayer)this.boardLayer.inert=details;
 }
 loft({playMotion=false}={}){this.trackpad?.cancel();this.shelved=false;return CardViewer.prototype.loft.call(this,{playMotion});}
 dismiss(){this.close();}exit(){this.close();}
 setControls(show){
  if(!this.tools)return;this.dialog.dataset.controls=String(show);this.tools.hidden=!show;
  if(this.controlsButton){this.controlsButton.textContent=show?'Hide controls':'Show controls';this.controlsButton.setAttribute('aria-expanded',String(show));}
  if(!show&&this.tools.contains(document.activeElement))this.stage.focus({preventScroll:true});this.paint();
 }
 reset(){this.trackpad?.cancel();this.shelved=false;return CardViewer.prototype.reset.call(this);}
 zoom(value,{keepPan=false}={}){if(!keepPan)this.trackpad?.cancel();this.clearPhotoTap();this.shelved=false;this.scale=clamp(value,.25,4);this.zoomButton.textContent=this.scale>1?'Zoom out':'Zoom in';this.paint();}
 zoomBy(factor){this.zoom(this.scale*factor);}
 rotate(degrees){this.trackpad?.cancel();this.shelved=false;return CardViewer.prototype.rotate.call(this,degrees);}
 restOnShelf(){this.cancelInput();this.shelved=true;this.faceY=0;this.updateFace();this.scale=.45;this.panX=this.panY=this.rotX=this.rotY=0;this.paint();}
 paint(){
  if(!this.stage||!this.card)return;if(this.header)this.dialog.style.setProperty('--gdb-room-header-bottom',this.header.offsetHeight+'px');const item=this.active,w=this.stage.clientWidth,h=this.stage.clientHeight;if(!w||!h)return;
  const iw=item?.type==='video'?(this.video?.videoWidth||9):(this.image.naturalWidth||16),ih=item?.type==='video'?(this.video?.videoHeight||16):(this.image.naturalHeight||10),angle=(this.orientation||0)+(this.rotZ||0);
  const fit=fitMedia(iw,ih,w,h,angle);this.card.style.width=fit.width+'px';this.card.style.height=fit.height+'px';
  // Shared physical plane is the sole transform owner, including flip/browse/return.
  CardViewer.prototype.paint.call(this);
  if(this.shelved&&this.shelf){const stage=this.stage.getBoundingClientRect(),shelf=this.shelf.getBoundingClientRect(),scale=Number(this.card.style.transform.match(/scale\(([^)]+)\)/)?.[1])||this.scale;this.panY=shelf.top-(stage.top+stage.height/2)-fit.boundsHeight*scale/2;CardViewer.prototype.paint.call(this);}
 }

 key(e){
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();this.close();return;}
  if(e.target.closest('[data-gdb-project-target]'))return;
  const form=e.target.closest('input,textarea,select,video,[contenteditable]');
  if(['ArrowLeft','ArrowRight'].includes(e.key)){if(!form&&e.target===this.stage){e.preventDefault();void this.move(e.key==='ArrowRight'?1:-1);}e.stopImmediatePropagation();return;}
  if((e.target!==this.stage&&e.target!==this.back)||form)return;
  if([' ','Enter','f','F','r','R','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();if(e.key===' '||e.key==='Enter')this.activate();else if(e.key.toLowerCase()==='r')this.rotate(e.shiftKey?-90:90);else if(e.key.toLowerCase()==='f')this.flip();else if(e.key==='ArrowUp')void this.loft({playMotion:true});}
 }

 videoState(event){
  if(!this.owner||!this.active||this.active.type!=='video')return;
  const v=this.video;if(this.volume){this.volume.value=String(v.volume);this.volume.disabled=Boolean(this.active.silent);this.speed.value=String(v.playbackRate);}this.playButton.textContent=v.ended?'Replay':v.paused?'Play':'Pause';this.muteButton.textContent=this.active.silent?'Silent':v.muted?'Unmute':'Mute';this.muteButton.disabled=Boolean(this.active.silent);this.muteButton.setAttribute('aria-pressed',String(v.muted));
  const duration=Number.isFinite(v.duration)?v.duration:0;this.seek.max=String(duration);this.seek.disabled=duration<=0;this.seek.value=String(v.currentTime||0);this.time.textContent=`${clock(v.currentTime)} / ${clock(duration)}`;
  if(event==='metadata')this.paint();if(event==='blocked')this.status.textContent='Press Play to start the clip.';if(event==='error')this.status.textContent=this.active.playInline?'Video unavailable here. Use Open original or play the film on the page.':'Video unavailable here. Use Open original or the page’s Play here fallback.';
 }
 async ensureProjects(){
  if(this.merchOnly)return this.groups;
  const ids=new Set(this.groups.flatMap(group=>group.items).filter(item=>item.type==='video').map(item=>item.id));if(BOARD_TARGETS.every(row=>row.cuts.every(id=>ids.has(id))))return this.groups;
  if(this.projectRequest&&!this.libraryController?.signal.aborted)return this.projectRequest;
  const controller=this.libraryController=new AbortController(),url=new URL(this.programmeLink.href);url.searchParams.set('v','20261205-gdb-room2');
  const request=discoverProjects({url,current:this.groups,signal:controller.signal,collect:collectVideos}).then(groups=>{if(controller.signal.aborted)throw Error('Programme cancelled');this.groups=groups;return groups;}).finally(()=>{if(this.projectRequest===request){this.projectRequest=null;this.libraryController=null;}});
  this.projectRequest=request;return request;
 }
 async selectProject(id){
  const token=this.itemEpoch,intent=this.playbackIntent(),selection=this.selectionEpoch=(this.selectionEpoch||0)+1;this.status.textContent='Opening project programme…';
  try{await this.ensureProjects();if(!this.dialog.open||token!==this.itemEpoch||selection!==this.selectionEpoch)return false;const group=this.groups.find(group=>group.items.some(item=>item.id===id));if(!group)return false;this.selectCollection(group,group.items.findIndex(item=>item.id===id),intent);return true;}
  catch{if(this.dialog.open&&token===this.itemEpoch)this.status.textContent='Project unavailable here. Open the complete Media programme below.';return false;}
 }
 selectCollection(group,index=0,intent=this.playbackIntent()){this.cancelInput();this.nextPlaybackIntent=intent;this.setCollection(group.items);this.index=index;this.show();this.stage.focus({preventScroll:true});}
 renderProjects(){
  this.drawer.replaceChildren(node('h3',null,this.merchOnly?'Merch photo collections':'Projects and image collections'));
  for(const group of this.groups){if(!group.items.length)continue;this.drawer.append(this.button(`${group.title} · ${group.items.length}`,()=>this.selectCollection(group)));}
  const link=node('a',null,this.merchOnly?'Back to Campus Store':'Open complete Media programme');link.href=this.programmeLink.href;if(this.merchOnly)link.addEventListener('click',event=>{event.preventDefault();this.close();});this.drawer.append(link);
 }
 toggleProjects(){
  const show=this.drawer.hidden;this.drawer.hidden=!show;this.projectsButton.setAttribute('aria-expanded',String(show));if(!show){this.projectsButton.focus();return;}
  const token=this.itemEpoch,shown=this.groups;
  this.renderProjects();this.drawer.querySelector('button')?.focus();
  void this.ensureProjects().then(()=>{
   if(!this.dialog.open||token!==this.itemEpoch||this.drawer.hidden||shown===this.groups)return;
   // Keep keyboard focus on the same choice when remote projects are added.
   const active=document.activeElement;
   const choice=this.drawer.contains(active)?active.textContent:null;
   this.renderProjects();
   if(choice!==null){
    const match=[...this.drawer.querySelectorAll('button,a')].find(el=>el.textContent===choice);
    (match||this.drawer.querySelector('button')||this.projectsButton).focus();
   }
  }).catch(()=>{if(this.dialog.open&&token===this.itemEpoch)this.status.textContent='Complete programme unavailable here. Use the Media programme link.';});
 }
 async loadBoard(token){try{await this.ensureProjects();if(this.dialog.open&&token===this.itemEpoch){this.renderBoard();this.status.textContent='7 projects / 12 cuts · Choose a poster or use the project list.';}}catch{if(this.dialog.open&&token===this.itemEpoch)this.status.textContent='Board art is available. Open the complete Media programme to choose a film.';}}
 renderBoard(){
  this.boardDisposals.forEach(dispose=>dispose());this.boardDisposals=[];this.boardLayer.replaceChildren();this.boardCompanion.replaceChildren();
  const board=this.active?.type==='image'&&isProjectBoard(this.active.src);this.boardLayer.hidden=this.boardCompanion.hidden=!board;if(!board)return;
  this.boardCompanion.append(node('h3',null,'7 projects / 12 cuts'));const artOnly=this.button('View board art only',()=>{this.boardLayer.hidden=!this.boardLayer.hidden;artOnly.textContent=this.boardLayer.hidden?'Show poster targets':'View board art only';});this.boardCompanion.append(artOnly);
  for(const target of BOARD_TARGETS){
   const available=this.groups.some(group=>group.items.some(item=>item.id===target.default_cut));
   const control=()=>{const button=this.button(target.project,()=>{});button.dataset.gdbProjectTarget=target.default_cut;button.setAttribute('aria-label',`Open ${target.project} project, ${target.cuts.length} cuts`);button.setAttribute('aria-busy',String(!available));this.boardDisposals.push(bindProjectControl(button,()=>void this.selectProject(target.default_cut)));return button;};
   const hotspot=control();hotspot.className='gdb-board-target';Object.assign(hotspot.style,{left:target.x/BOARD_SIZE.width*100+'%',top:target.y/BOARD_SIZE.height*100+'%',width:target.width/BOARD_SIZE.width*100+'%',height:target.height/BOARD_SIZE.height*100+'%',transform:`rotate(${target.css_rotation_degrees}deg)`});this.boardLayer.append(hotspot);
   this.boardCompanion.append(control());
  }
 }
 down(event){if(event.target.closest?.('button,a,input,select,summary,[data-gdb-project-target]'))return;this.trackpad?.cancel();this.shelved=false;return CardViewer.prototype.down.call(this,event);}
 cancelInput({motion=true}={}){
  this.trackpad?.cancel();const held=[...this.pointers.keys()];this.pointers.clear();for(const id of held)try{if(this.stage.hasPointerCapture?.(id))this.stage.releasePointerCapture(id);}catch{}
  this.consumedPointers?.clear();this.start=this.last=null;this.multi=false;this.clearPhotoTap();this.dialog.dataset.dragging='false';
  if(motion){this.cancelBrowse();this.turn++;this.turning=this.returning=false;this.returnAnimation?.cancel?.();this.returnAnimation=null;this.card.getAnimations?.().forEach(animation=>animation.cancel());}
 }

 async fullscreen(){
  if(document.fullscreenElement){if(document.fullscreenElement===this.fullscreenOwner)try{await document.exitFullscreen();}catch{}return;}
  if(!document.documentElement.requestFullscreen){if(this.active?.type==='video'&&this.video.webkitEnterFullscreen){try{this.video.webkitEnterFullscreen();}catch{this.status.textContent='Full screen is unavailable. The classroom already fills the window.';}}return;}
  const token=this.itemEpoch,owner=document.documentElement;this.fullscreenOwner=owner;
  try{await owner.requestFullscreen();if(!this.dialog.open||token!==this.itemEpoch){if(document.fullscreenElement===owner&&(!this.dialog.open||this.fullscreenOwner!==owner))await document.exitFullscreen();}}
  catch{if(this.dialog.open)this.status.textContent='Full screen is unavailable. The classroom already fills the window.';this.fullscreenOwner=null;}
 }
 close(){this.itemEpoch++;this.libraryController?.abort();this.owner?.release();this.image.removeAttribute('src');this.cancelInput();if(this.dialog.open)super.close();else this.finishClose();if(this.fullscreenOwner&&document.fullscreenElement===this.fullscreenOwner)document.exitFullscreen?.().catch(()=>{});this.fullscreenOwner=null;}
 finishClose(){
  this.owner?.release();this.drawer.hidden=true;this.projectsButton.setAttribute('aria-expanded','false');
  if(this.oldBodyOverflow!==undefined){document.body.style.overflow=this.oldBodyOverflow;this.oldBodyOverflow=undefined;}
  if(this.scroll){window.scrollTo(this.scroll.x,this.scroll.y);this.scroll=null;}
  this.active?.restoreNative?.(this.owner.states.get(this.active.id));
 }
 destroy(){this.close();this.releaseControlGuard?.();this.boardDisposals.forEach(dispose=>dispose());this.trackpad.destroy();window.removeEventListener('blur',this.blur);this.dialog.removeEventListener('keydown',this.modifier,true);this.dialog.removeEventListener('keyup',this.modifier,true);this.owner.destroy();this.observer.disconnect();window.removeEventListener('resize',this.resize);window.visualViewport?.removeEventListener('resize',this.resize);document.removeEventListener('visibilitychange',this.visibility);window.removeEventListener('pagehide',this.pagehide);this.dialog.remove();}
}
const clock=n=>{n=Math.max(0,Number.isFinite(n)?Math.floor(n):0);return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;};

export function collectVideos(root=document,baseURI=root.baseURI,native=true){
 const byId=new Map(),groups=[];let unnamed=0;
 for(const video of root.querySelectorAll('main video')){
  const article=video.closest('article,figure')||video.parentElement,raw=video.currentSrc||video.getAttribute('src')||video.querySelector('source[src]')?.getAttribute('src');if(!raw)continue;
  const id=article?.id||videoIdFromSource(raw)||`page-video:${location.pathname}:${++unnamed}`;
  const item={id,type:'video',src:new URL(raw,baseURI).href,poster:video.getAttribute('poster')?new URL(video.getAttribute('poster'),baseURI).href:'',title:video.getAttribute('aria-label')||article.querySelector('h3')?.textContent?.trim()||'GDB film',credit:article.querySelector('.media-runtime')?.textContent?.trim()||article.querySelector('p')?.textContent?.trim()||'',silent:id==='ayybo-matrix'||/\bsilent\b/i.test(article.querySelector('.media-runtime')?.textContent||'')};
  if(!native){byId.set(id,item);continue;}
  const sources=[...video.querySelectorAll('source')].map(n=>[n,n.getAttribute('src')]),ownSrc=video.getAttribute('src');let nativeEpoch=0,restoreListener;
  item.captureNative=()=>{if(!restoreListener&&video.readyState>=1&&(video.getAttribute('src')||video.querySelector('source[src]')))return item.nativeState={src:item.src,time:video.currentTime,muted:video.muted,volume:video.volume,rate:video.playbackRate};};
  item.releaseNative=()=>{item.captureNative();nativeEpoch++;if(restoreListener)video.removeEventListener('loadedmetadata',restoreListener);restoreListener=null;video.pause();video.removeAttribute('src');for(const [n]of sources)n.removeAttribute('src');video.load();};
  item.restoreNative=state=>{if(!item.fallback?.open)return;nativeEpoch++;const token=nativeEpoch;if(restoreListener)video.removeEventListener('loadedmetadata',restoreListener);video.pause();if(ownSrc)video.src=absolute(ownSrc);for(const [n,src]of sources)if(src)n.src=absolute(src);const s=state?.src===item.src?state:item.nativeState;video.muted=item.silent?true:s?.muted??false;video.volume=s?.volume??1;video.defaultPlaybackRate=s?.rate??1;video.playbackRate=s?.rate??1;restoreListener=()=>{if(token!==nativeEpoch)return;restoreListener=null;try{video.currentTime=safeTime(s?.time||0,video.duration,video.seekable);}catch{}video.pause();};video.addEventListener('loadedmetadata',restoreListener,{once:true});video.load();};
  byId.set(id,item);item.native=video;
 }
 for(const [title,ids]of GROUPS){const items=ids.map(id=>byId.get(id)).filter(Boolean);if(items.length){items.forEach(x=>x.groupTitle=title);groups.push({title,items});}}
 // Future archive additions remain discoverable without being silently assigned to an old project.
 for(const item of byId.values())if(!groups.some(g=>g.items.includes(item))){item.groupTitle=item.title;groups.push({title:item.title,items:[item]});}
 return {byId,groups};
}
// Keep the page player mounted. Only the explicitly labelled action opens the room.
function enhanceInlineFilm(viewer,item){
 const video=item.native, frame=video.closest('[data-inline-film]');
 const play=node('button','gdb-inline-play');
 play.type='button';
 play.setAttribute('aria-label','Play '+item.title+' on this page');
 const launch=node('button','gdb-inline-room','View in classroom');
 launch.type='button';
 launch.setAttribute('aria-haspopup','dialog');
 frame.append(play,launch);

 function showControls(){
  play.hidden=true;
  video.controls=true;
 }
 if(video.paused&&!video.currentTime&&!video.error)video.controls=false;
 else showControls();
 video.addEventListener('play',showControls);
 video.addEventListener('error',showControls);
 item.playInline=()=>{
  showControls();
  video.focus({preventScroll:true});
  // Preserve the tap's user activation. Native controls remain available if play is blocked.
  if(video.paused||video.ended)void video.play().catch(showControls);
 };
 play.addEventListener('click',item.playInline);
 launch.addEventListener('click',()=>viewer.open([item],0,launch));

 // The classroom has its own player. Pause this one, including when opening an image,
 // without detaching its sources or putting it inside a disclosure.
 item.releaseNative=()=>{video.pause();};
 item.restoreNative=state=>{
  if(!state||state.src!==item.src)return;
  video.pause();
  video.muted=state.muted;
  video.volume=state.volume;
  video.playbackRate=state.rate;
  if(state.time>0||video.currentTime>0){
   video.currentTime=safeTime(state.time,video.duration,video.seekable);
   showControls();
  }
 };
}
function enhanceVideos(viewer,registry){
 for(const item of registry.byId.values()){
  const v=item.native;
  if(v.closest('[data-inline-film]')){enhanceInlineFilm(viewer,item);continue;}
  item.captureNative();item.releaseNative();const launch=node('button','gdb-room-film-launch');launch.type='button';launch.setAttribute('aria-label','Watch '+item.title+' in the GDB classroom');
  if(item.poster){const img=node('img');img.src=item.poster;img.alt='';img.loading='lazy';img.dataset.noRoom='true';launch.append(img);}launch.append(node('span',null,'Watch in classroom'));
  v.before(launch);const fallback=node('details','gdb-room-native-fallback');fallback.append(node('summary',null,'Play here instead'));v.before(fallback);fallback.append(v);item.fallback=fallback;
  launch.addEventListener('click',()=>{const group=registry.groups.find(g=>g.items.includes(item));viewer.open(group.items,group.items.indexOf(item),launch);});
  fallback.addEventListener('toggle',()=>{if(fallback.open){for(const other of registry.byId.values())if(other!==item)other.releaseNative();item.restoreNative(viewer.owner.states.get(item.id));}else item.releaseNative();});
 }
 document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest('a[href]');if(!a||a.target==='_blank'||a.hasAttribute('download'))return;const url=new URL(a.href,document.baseURI);if(url.origin!==location.origin||url.pathname!==location.pathname)return;let id;try{id=decodeURIComponent(url.hash.slice(1));}catch{return;}const item=registry.byId.get(id);if(!item)return;
  if(item.playInline){
   // Let the real hash link scroll to the film. Never convert it into a dialog trigger.
   item.playInline();
   return;
  }
  e.preventDefault();const group=registry.groups.find(g=>g.items.includes(item));viewer.open(group.items,group.items.indexOf(item),a);});
}
function enhanceImages(viewer,groups){
 const collections=new Map();let count=0;
 for(const img of document.querySelectorAll('main img')){
  if(img.closest('header,nav,button,.gdb-room-native-fallback,.gdb-room-film-launch,[data-no-room]')||img.hasAttribute('data-no-room')||/-badge\.svg(?:\?|$)|favicon/i.test(img.getAttribute('src')||''))continue;
  const anchor=img.closest('a[href]');if(anchor&&!/\.(?:jpe?g|png|webp|gif|avif)(?:[?#]|$)/i.test(anchor.href))continue;
  const section=img.closest('section')||document.querySelector('main'),title=section.querySelector('h2')?.textContent?.trim()||'Campus images';let group=collections.get(section);if(!group){group={title,items:[]};collections.set(section,group);groups.push(group);}
  const imageTitle=img.alt||img.closest('.card,figure,article')?.querySelector('h3,figcaption')?.textContent?.trim()||'GDB artwork';
  const item={id:`image:${location.pathname}:${++count}`,type:'image',src:img.currentSrc||img.src,title:imageTitle,description:img.closest('.card,figure,article')?.querySelector('p')?.textContent?.trim()||'',credit:img.closest('figure')?.querySelector('figcaption')?.textContent?.trim()||imageTitle,groupTitle:group.title};group.items.push(item);
  let trigger=anchor;if(!trigger){trigger=node('button','gdb-room-image-launch');trigger.type='button';trigger.setAttribute('aria-label','View '+item.title+' in the GDB classroom');img.before(trigger);trigger.append(img);}
  trigger.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();viewer.open(group.items,group.items.indexOf(item),trigger);});
 }
}
export function initGDBRoom(){
 return initialization??=(async()=>{if(typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return null;await roomStyles();const registry=collectVideos(),viewer=new GDBClassroom(registry.groups,{merchOnly:new URL(document.baseURI).pathname.endsWith('/gdb-university/store.html')});enhanceVideos(viewer,registry);enhanceImages(viewer,registry.groups);document.documentElement.dataset.gdbViewingRoom='ready';return viewer;})();
}
