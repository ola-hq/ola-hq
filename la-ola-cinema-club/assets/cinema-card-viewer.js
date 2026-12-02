import {cinemaVerticalAction,newWiggle,trackWiggle,deliberateWiggle,randomOtherIndex} from './cinema-gestures.js?v=20261201-102b';
import {isSaved,setSaved,watchSaved} from './favorites-store.js?v=20261201-101';
import {CardViewer} from '../../assets/ola-worlds/card-viewer.js?v=20261126-cinema49';
import {CardFlickSound} from '../../assets/ola-worlds/card-sound.js?v=20261125-worlds33';
import {CinemaRoomScene} from './cinema-room-scene.js?v=20261201-102b';
import {CinemaTrackpad} from './cinema-trackpad.js?v=20261201-102b';

// Cinema opts into the published physical viewer, retaining its own sound backend and review routes.
export class CinemaCardViewer extends CardViewer {
 constructor(options={}) {
  super({...options,theme:'cinema',immersive:true,physicalCard:true,paperBack:false,backgroundNavigation:true,doubleTapDetails:true,intensity:18});
  let css=document.querySelector('link[data-cinema-stage]');if(!css){css=document.createElement('link');css.rel='stylesheet';css.dataset.cinemaStage='';document.head.append(css);}const stylesheet=new URL('./cinema-card-viewer.css?v=20261201-102b',import.meta.url).href;if(css.href!==stylesheet)css.href=stylesheet;
  this.closeButton.textContent='Review details';
  this.stage.setAttribute('aria-label','Move and tilt the card. Pinch and twist with two fingers. Flick sideways to flip to another review. Fling upward to add or remove this review from Saved by you, then return centered, or pull downward past the middle to leave. Wiggle the card deliberately for a random review. Double-tap the card for review details. Tap empty space for controls. Arrow keys browse, R rotates, Up toggles Saved by you and tosses, and Escape returns to the collection. On a desktop trackpad, swipe two fingers horizontally to browse, vertically up to save or down to exit; hold Shift to position, pinch to zoom, and hold Option while sliding to rotate. Reset view centers it again.');
  const back=this.button('Back to collection',()=>this.exit());back.className='cinema-stage-return';
  this.controlsToggle=this.button('Card controls',()=>this.setControls(this.dialog.dataset.controls!=='true'));this.controlsToggle.className='cinema-stage-controls';this.controlsToggle.setAttribute('aria-expanded','false');
  const mark=document.createElement('div');mark.className='cinema-stage-mark';mark.setAttribute('aria-hidden','true');
  const emblem=document.createElement('img');emblem.src=new URL('./brand/la-ola-emblem-v2.webp',import.meta.url);emblem.alt='';
  const name=document.createElement('img');name.className='cinema-stage-wordmark';name.src=new URL('./brand/la-ola-wordmark-official-v2.webp',import.meta.url);name.alt='';mark.append(emblem,name);
  this.dialog.append(mark,back,this.controlsToggle);
  // The existing cinema interior surrounds the same gesture plane used by every card.
  this.room=document.createElement('div');this.room.className='cinema-viewing-room';
  this.room.setAttribute('aria-hidden','true');this.room.inert=true;
  const scene=document.createElement('div');scene.className='cinema-room-scene';
  for(const face of ['back','left','right','floor','ceiling']){
   const wall=document.createElement('div');wall.className='cinema-room-wall cinema-room-wall--'+face;scene.append(wall);
  }
  const light=document.createElement('div');light.className='cinema-room-projector';
  this.room.append(scene,light);this.dialog.append(this.room);
  this.roomScene=new CinemaRoomScene(this.room,this.stage,{imageURL:new URL('../../assets/portal-interiors-20261125/cinema-interior.webp',import.meta.url).href});
  this.roomVisibility=()=>{this.room.style.setProperty('--cinema-room-motion',document.hidden?'paused':'running');this.roomScene.refresh();};
  this.roomVisibility();document.addEventListener('visibilitychange',this.roomVisibility);
  this.trackpad=new CinemaTrackpad(this);
  this.favoriteButton=this.button('Save card',()=>this.toggleFavorite());this.favoriteButton.dataset.cinemaFavorite='';this.favoriteButton.dataset.analyticsIgnore='';
  this.savedLink=document.createElement('a');this.savedLink.href=new URL('../reviews/?view=saved',import.meta.url);this.savedLink.textContent='Saved by you';this.savedLink.className='cinema-saved-link';this.savedLink.dataset.analyticsIgnore='';this.tools.append(this.favoriteButton,this.savedLink);
  this.favoriteStatus=document.createElement('p');this.favoriteStatus.className='cinema-favorite-status';this.favoriteStatus.setAttribute('role','status');this.favoriteStatus.setAttribute('aria-live','polite');this.dialog.append(this.favoriteStatus);
  this.randomSource=options.randomItems;this.randomButton=this.button('Surprise me',()=>this.randomCard());this.randomButton.title='Wiggle a card left and right deliberately to reveal a random review';this.tools.append(this.randomButton);
  this.cancelCinemaMotion=()=>{this.exitAnimation?.cancel();this.exitAnimation=null;this.cinemaGesture=null;};this.dialog.addEventListener('close',this.cancelCinemaMotion);
  this.stopFavorites=watchSaved(()=>this.refreshFavorite());
  this.suppressRepeat=e=>{if(e.target===this.stage&&e.key==='ArrowUp'&&e.repeat){e.preventDefault();e.stopImmediatePropagation();}};
  this.dialog.addEventListener('keydown',this.suppressRepeat,true);
  this.restoreSavedFocus=()=>{if(this.opener&&!this.opener.isConnected)document.querySelector('[data-view=saved]')?.focus({preventScroll:true});};this.dialog.addEventListener('close',this.restoreSavedFocus);

 }
 show(){super.show();this.dialog.dataset.perfect=String(this.items[this.index]?.film?.clubScore===10);this.refreshFavorite();if(this.favoriteStatus)this.favoriteStatus.textContent='';}
 refreshFavorite(){if(!this.favoriteButton)return;const film=this.items[this.index]?.film,saved=Boolean(film&&isSaved(film.id));this.favoriteButton.hidden=this.savedLink.hidden=!film;if(this.randomButton){this.randomButton.hidden=!film;this.randomButton.disabled=Boolean(this.randomizing||this.turning);}this.favoriteButton.disabled=Boolean(this.favoriteBusy);this.favoriteButton.textContent=saved?'♥ Saved':'♡ Save card';this.favoriteButton.setAttribute('aria-pressed',String(saved));this.favoriteButton.setAttribute('aria-label',saved?'Remove this review from Saved by you':'Add this review to Saved by you');if(this.returnButton){if(film)this.returnButton.dataset.analyticsIgnore='';else delete this.returnButton.dataset.analyticsIgnore;this.returnButton.textContent=film?(saved?'Remove & toss':'Save & toss'):'Toss and return';this.returnButton.title=film?'Fling upward to add or remove this review from Saved by you. Saved privately on this browser.':'Toss and return centered';}}
 saveFavorite(film,value){if(!film?.id)return false;const ok=setSaved(film.id,value);if(this.dialog.open&&this.items[this.index]?.film?.id===film.id)this.favoriteStatus.textContent=ok?(value?'Added to Saved by you':'Removed from Saved by you'):'This browser could not save your choice. Please try again.';this.refreshFavorite();return ok;}
 toggleFavorite(){if(this.turning||this.browsing||this.exitWaiting||this.pointers.size||this.favoriteBusy)return false;const film=this.items[this.index]?.film;return film?this.saveFavorite(film,!isSaved(film.id)):false;}

 // Motion comes from the shared engine. No Polaroid sound module or recording is imported.
 async loft(options={}) {if(this.turning||this.browsing||this.exitWaiting||this.pointers.size||this.favoriteBusy)return;const film=this.items[this.index]?.film;this.trackpad?.cancel();this.favoriteBusy=true;try{if(film)this.saveFavorite(film,!isSaved(film.id));await super.loft({...options,playMotion:!this.reduced.matches});}finally{this.favoriteBusy=false;this.refreshFavorite();}}
 async toss(delta,options={}) {this.trackpad?.cancel();try{return await super.toss(delta,{paperFlip:true,playMotion:true,...options});}finally{this.refreshFavorite();}}
 async dismiss(){this.trackpad?.cancel();if(this.turning||this.pointers.size)return;this.clearPhotoTap();this.turning=this.exitWaiting=true;const token=++this.turn;this.dialog.dataset.dragging='false';this.reelSound('exit');if(!this.reduced.matches&&this.card.animate){const animation=this.exitAnimation=this.card.animate([{transform:this.card.style.transform,opacity:1},{transform:`translate(${this.panX*.4}px,${this.stage.clientHeight*.42}px) rotateX(-65deg) rotateZ(${(this.rotZ||0)*.3}deg) scale(.82)`,opacity:.85,offset:.5},{transform:`translate(0px,${this.stage.clientHeight*1.35}px) rotateX(-155deg) rotateZ(8deg) scale(.55)`,opacity:0}],{duration:480,easing:'cubic-bezier(.4,0,.7,.25)',fill:'none'});try{await animation.finished;}catch{}}else if(this.sound)await new Promise(r=>setTimeout(r,380));if(token!==this.turn)return;this.exitAnimation=null;this.exitWaiting=this.turning=false;this.exit();}
 reset(){this.trackpad?.cancel();this.exitAnimation?.cancel();this.exitAnimation=null;this.cinemaGesture=null;return super.reset();}
 down(event){this.trackpad?.cancel();super.down(event);if(!this.pointers.has(event.pointerId))return;if(this.pointers.size>1){if(this.cinemaGesture)this.cinemaGesture.multi=true;return;}this.cinemaGesture={item:this.items[this.index],id:event.pointerId,multi:false,positionOnly:Boolean(event.shiftKey||event.altKey),wiggle:newWiggle(event.clientX,event.clientY,event.timeStamp)};}
 drag(event){const gesture=this.cinemaGesture;if(gesture&&this.pointers.has(event.pointerId)){gesture.multi ||= this.multi||this.pointers.size>1;gesture.positionOnly ||= Boolean(event.shiftKey||event.altKey);trackWiggle(gesture.wiggle,event.clientX,event.clientY,event.timeStamp);}const multi=this.multi;this.multi=true;try{super.drag(event);}finally{this.multi=multi;}if(!gesture||gesture.item!==this.items[this.index]||!this.pointers.has(event.pointerId))return;const box=this.stage.getBoundingClientRect(),action=cinemaVerticalAction({dx:event.clientX-this.start.x,dy:event.clientY-this.start.y,y:event.clientY,stageTop:box.top,stageHeight:box.height,multi:gesture.multi||this.multi,positionOnly:gesture.positionOnly,phase:'edge'});if(action!=='pose')this.commitVertical(action);}
 up(event,commit){if(!commit&&this.cinemaGesture)this.cinemaGesture.cancelled=true;super.up(event,commit);if(!this.pointers.size)this.cinemaGesture=null;}
 commitVertical(action){this.clearPhotoTap();this.suppressTap=true;this.consumedPointers=new Set(this.pointers.keys());this.pointers.clear();this.cinemaGesture=null;this.dialog.dataset.dragging='false';if(action==='return')void this.loft();else void this.dismiss();}
 finishPhysicalGesture(event,commit){const gesture=this.cinemaGesture;if(commit&&gesture&&gesture.item===this.items[this.index]&&!gesture.multi&&!this.multi&&!gesture.cancelled){if(!gesture.positionOnly&&deliberateWiggle(gesture.wiggle)){this.clearPhotoTap();this.suppressTap=true;this.dialog.dataset.dragging='false';void this.randomCard();return;}const box=this.stage.getBoundingClientRect(),dx=event.clientX-this.start.x,dy=event.clientY-this.start.y,action=cinemaVerticalAction({dx,dy,y:event.clientY,stageTop:box.top,stageHeight:box.height,positionOnly:gesture.positionOnly});if(action!=='pose'){this.commitVertical(action);return;}if(gesture.positionOnly||(Math.abs(dy)>=32&&Math.abs(dy)>Math.abs(dx)*1.2)){this.dialog.dataset.dragging='false';this.paint();return;}}return super.finishPhysicalGesture(event,commit);}
 async randomCard(){if(this.turning||this.browsing||this.exitWaiting||this.pointers.size||this.favoriteBusy||this.randomizing||!this.items[this.index]?.film)return;const current=this.items[this.index],source=this.randomSource?.()||this.items;if(source.length<2)return;this.randomizing=true;try{const index=source.findIndex(item=>item.id===current.id);if(index<0)return;this.setCollection(source);this.index=index;const target=randomOtherIndex(this.items.length,index);await this.toss(target-index,{playMotion:!this.reduced.matches});if(this.dialog.open)this.favoriteStatus.textContent='Surprise pick: '+this.items[this.index].title;}finally{this.randomizing=false;this.refreshFavorite();}}

 unlockAudio() {if(this.sound)(this.projector||(this.projector=new CardFlickSound())).unlock();}
 reelSound(action='browse') {if(this.sound)(this.projector||(this.projector=new CardFlickSound())).burst(action);}
 setControls(show) {super.setControls(show);this.controlsToggle?.setAttribute('aria-expanded',String(show));}
 updateFace() {
  super.updateFace();
  this.reverse.hidden=true;
  this.flipButton.hidden=false;this.flipButton.disabled=false;this.flipButton.textContent='Read the back';
 }
 // Cinema's real back is the published review, not Polaroid's unused paper reverse.
 flip() {if(!this.pointers.size&&!this.turning)this.activate();}
 destroy() {this.stopFavorites?.();this.cancelCinemaMotion?.();this.dialog.removeEventListener('close',this.cancelCinemaMotion);this.dialog.removeEventListener('keydown',this.suppressRepeat,true);this.dialog.removeEventListener('close',this.restoreSavedFocus);this.trackpad.destroy();document.removeEventListener('visibilitychange',this.roomVisibility);this.roomScene.destroy();super.destroy();}
}
