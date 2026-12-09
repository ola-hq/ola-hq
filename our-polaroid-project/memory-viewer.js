import {rapidShake,motionShake} from './polaroid-shake.js?v=usability87';
import {documentURL} from './document-root.js?v=usability87';
import {mediaDelivery} from '../assets/shared/media-delivery.js?v=r2-inactive1';
import {favorites, saveFavorite, watchFavorites} from './favorites.js?v=favorites68';
import {CardViewer} from '../assets/ola-worlds/card-viewer.js?v=20261125-physical45';
import {PaperSound} from './paper-sound.js?v=20261125-polaroid45';
import {PolaroidTrackpad} from './trackpad.js?v=20261127-trackpad52';

import {createPhotoViewTracker} from '../assets/shared/photo-view.js?v=photo1';

const PHOTO_ROOT=new URL('./',import.meta.url);

// Reuse every shared gesture; only Polaroid's sound backend differs from Cinema.
export class PolaroidCardViewer extends CardViewer {
  constructor(options) { super(options); this.photoViews=createPhotoViewTracker(); this.loopPhotos = options.loop !== false; this.trackpad = new PolaroidTrackpad(this);
    this.favoriteButton=this.button('Favorite photograph',()=>void this.favorite(!this.isFavorite()));
    this.favoritesLink=document.createElement('a');this.favoritesLink.href=documentURL('favorites/');this.favoritesLink.textContent='My favorites';
    this.tools.append(this.favoriteButton,this.favoritesLink);
    this.randomButton=this.button('Random photograph',()=>void this.randomPhoto());this.tools.append(this.randomButton);
    if(typeof window!=='undefined'&&window.DeviceMotionEvent){this.motionButton=this.button('Enable phone shake',()=>void this.enablePhoneShake());this.tools.append(this.motionButton);}
    this.motionListener=e=>{if(!this.dialog.open||document.hidden||this.video||this.pointers.size){this.motionState=null;return;}const result=motionShake(this.motionState,e,performance.now());this.motionState=result.state;if(result.shake){this.motionState=null;void this.randomPhoto();}};
    this.dialog.addEventListener('close',()=>{this.photoViews.cancel();this.shakeTrace=null;this.disablePhoneShake();});
    this.favoriteStatus=document.createElement('p');this.favoriteStatus.className='polaroid-favorite-status';this.favoriteStatus.setAttribute('role','status');this.favoriteStatus.dataset.analyticsIgnore='';this.dialog.append(this.favoriteStatus);
    this.stopFavorites=watchFavorites(()=>{this.refreshFavorite();try{if(!favorites().pending().length)this.favoriteStatus.textContent=this.favoriteStatus.textContent.replace(' · Saved on this device; private log update pending.','');}catch{}});
  }
  isFavorite() { try{return favorites().has(this.items[this.index]);}catch{return false;} }
  refreshFavorite() { if(!this.favoriteButton)return;const saved=this.isFavorite();this.favoriteButton.textContent=saved?'♥ Favorited':'♡ Favorite photograph';this.favoriteButton.setAttribute('aria-pressed',String(saved));this.favoriteButton.setAttribute('aria-label',saved?'Remove from Favorites':'Add to Favorites');if(this.returnButton){this.returnButton.textContent=saved?'Unfavorite and toss':'Favorite and toss';this.returnButton.title='Fling up to add or remove this photograph from Favorites, with a spin and return.';} }
  async favorite(value=true) {
    const item=this.items[this.index];if(!item||this.favoriteSaving)return false;
    this.favoriteSaving=true;this.favoriteButton.disabled=true;
    try{const result=await saveFavorite(item,value);if(this.items[this.index]===item&&this.dialog.open)this.favoriteStatus.textContent=result.saved?(result.already?'Already in Favorites':value?'Added to Favorites':'Removed from Favorites')+(result.saved&&!result.synced&&favorites().pending().length?' · Saved on this device; private log update pending.':''):'';this.refreshFavorite();return result.saved;}
    catch{if(this.dialog.open)this.favoriteStatus.textContent='This browser could not save Favorites. Please try again.';return false;}
    finally{this.favoriteSaving=false;this.favoriteButton.disabled=false;}
  }
  reset() { this.trackpad?.cancel(); return super.reset(); }
  rotate(degrees) { this.trackpad?.cancel(); return super.rotate(degrees); }
  zoom(scale, options) { if (!options?.keepPan) this.trackpad?.cancel(); return super.zoom(scale, options); }
  down(event) { this.trackpad?.cancel();const result=super.down(event);
    if(this.pointers.size===1&&!this.video&&!event.shiftKey&&!event.altKey&&this.card.contains(event.target))this.shakeTrace={item:this.items[this.index],points:[{x:event.clientX,y:event.clientY,t:event.timeStamp||performance.now()}]};else this.shakeTrace=null;
    return result;
  }
  async randomPhoto(){
    if(!this.dialog.open||document.hidden||this.video||this.items.length<2||this.pointers.size||this.turning||this.browsing||this.favoriteSaving||this.randomizing||performance.now()-(this.lastRandom||-Infinity)<900)return false;
    this.lastRandom=performance.now();this.randomizing=true;this.trackpad?.cancel();this.clearPhotoTap();
    const next=(this.index+1+Math.floor(Math.random()*(this.items.length-1)))%this.items.length;
    try{await this.toss(next-this.index);return true;}finally{this.randomizing=false;}
  }
  finishPhysicalGesture(event,commit){
    const trace=this.shakeTrace;this.shakeTrace=null;
    if(commit&&trace&&trace.item===this.items[this.index]&&!this.multi&&!event.shiftKey&&!event.altKey&&rapidShake(trace.points)){
      this.dialog.dataset.dragging='false';this.suppressTap=true;this.clearPhotoTap();void this.randomPhoto();return;
    }
    return super.finishPhysicalGesture(event,commit);
  }
  async enablePhoneShake(){
    if(this.motionEnabled){this.disablePhoneShake();return;}
    const generation=this.motionGeneration=(this.motionGeneration||0)+1;const request=window.DeviceMotionEvent?.requestPermission;
    try{const granted=typeof request==='function'?await request.call(window.DeviceMotionEvent):'granted';
      if(generation!==this.motionGeneration)return;
      if(granted!=='granted'||!this.dialog.open){this.favoriteStatus.textContent='Phone motion is unavailable. Shake the print with your finger or choose Random photograph.';return;}
      this.motionEnabled=true;window.addEventListener('devicemotion',this.motionListener);this.motionButton.textContent='Disable phone shake';this.motionButton.setAttribute('aria-pressed','true');
    }catch{if(generation!==this.motionGeneration)return;this.favoriteStatus.textContent='Phone motion is unavailable. Shake the print with your finger or choose Random photograph.';}
  }
  disablePhoneShake(){this.motionGeneration=(this.motionGeneration||0)+1;if(typeof window!=='undefined')window.removeEventListener?.('devicemotion',this.motionListener);this.motionEnabled=false;this.motionState=null;if(this.motionButton){this.motionButton.textContent='Enable phone shake';this.motionButton.setAttribute('aria-pressed','false');}}
  destroy() { this.photoViews.cancel();this.disablePhoneShake(); this.stopFavorites?.(); this.trackpad.destroy(); return super.destroy(); }
  drag(event) {
    if(this.shakeTrace){if(this.pointers.size!==1||this.multi||event.shiftKey||event.altKey)this.shakeTrace=null;else this.shakeTrace.points.push({x:event.clientX,y:event.clientY,t:event.timeStamp||performance.now()});}
    const start=this.start,tracked=this.pointers.has(event.pointerId),single=tracked&&this.pointers.size===1&&!this.multi;
    if(single&&start&&!this.turning&&!this.flipped){
      const dx=event.clientX-start.x,dy=event.clientY-start.y,box=this.stage.getBoundingClientRect();
      const band=Math.max(18,Math.min(32,box.width*.05));
      const direction=dx<0?-1:1;
      const edge=direction<0?event.clientX<=box.left+band:event.clientX>=box.right-band;
      if(edge&&Math.abs(dx)>=48&&Math.abs(dx)>Math.abs(dy)*1.2){
        const delta=direction<0?1:-1;
        if(this.loopPhotos||this.index+delta>=0&&this.index+delta<this.items.length){
          this.pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
          this.panX=start.panX+dx*.85;this.panY=start.panY+dy*.85;this.paint();
          this.suppressTap=true;this.clearPhotoTap();this.consumedPointers=new Set(this.pointers.keys());this.pointers.clear();this.dialog.dataset.dragging='false';
          void this.toss(delta);return;
        }
      }
    }
    return super.drag(event);
  }
  // A deliberate Polaroid fling requests its one-shot motion without changing the system preference.
  async loft(options = {}) {
    if(this.turning||this.pointers.size||this.favoriteSaving)return;
    this.trackpad?.cancel();
    // The photograph is captured by favorite() before another item can be shown.
    const saved=this.favorite(!this.isFavorite());
    await Promise.all([saved,super.loft({playMotion:true,...options})]);
  }
  // Keep the reduced-motion exit still while its short sound finishes, then close normally.
  dismiss() { this.trackpad?.cancel(); return super.dismiss({feedbackDelay:260}); }
  show() {
    this.shakeTrace=null;this.motionState=null;super.show();
    const item=this.items[this.index];
    this.photoViews?.begin(this.image,{photoId:item.analyticsPhotoId,collectionId:item.analyticsCollectionId,dialog:this.dialog,ready:()=>!this.turning&&!this.browsing});
    if(this.randomButton)this.randomButton.hidden=!!this.video;if(this.motionButton)this.motionButton.hidden=!!this.video;
    this.refreshFavorite();if(this.favoriteStatus)this.favoriteStatus.textContent='';
    if (!this.loopPhotos) {
      this.prev.disabled = this.index === 0;
      this.next.disabled = this.index === this.items.length - 1;
    }
  }
  async toss(delta, options) {
    this.trackpad?.cancel();
    if (!this.loopPhotos && (this.index + delta < 0 || this.index + delta >= this.items.length)) return;
    return super.toss(delta, {paperFlip:true, playMotion:true, ...options});
  }
  unlockAudio() { if (this.sound) { const audio = this.projector || (this.projector = new PaperSound()); const ctx = audio.unlock(); audio.prepareExit(ctx); } }
  reelSound(action) { if (this.sound) (this.projector || (this.projector = new PaperSound())).burst(action); }
}

// Public photographs only. Album membership is supplied by its approved renderer.
export function publicMemoryTitle(photo, position, collection = '') {
  const alt = typeof photo.alt === 'string' ? photo.alt.trim() : '';
  const filename = /^(?:img|dsc|pxl)[-_]?\d[\w.-]*$/i.test(alt);
  return !alt || alt === 'Instant film photograph' || filename
    ? `${collection || photo.collection || 'Our Polaroid Wave'} · Frame ${position + 1}` : alt;
}

export function publicMemoryItems(photos, context = {}) {
  return photos.flatMap((photo, position) => {
    if (!photo?.src) return [];
    const fields = {};
    // Read only published, explicit photo fields. Never infer dates from a scan name.
    for (const key of ['date', 'location', 'story']) {
      if (typeof photo[key] === 'string' && photo[key].trim()) fields[key] = photo[key];
    }
    const title = publicMemoryTitle(photo, position, context.collection);
    return [{analyticsPhotoId:photo.sourceId,analyticsCollectionId:context.collectionId, id:photo.sourceId || photo.src, src:mediaDelivery.url(photo.src,PHOTO_ROOT), title, alt:title,
      position, collection:context.collection || photo.collection || '',
      description:context.description || '', fields,
      download:mediaDelivery.url(photo.download || photo.src,PHOTO_ROOT), filename:photo.filename || '',
      downloadLabel:photo.downloadLabel || 'Open image to save',
      inline:photo.inline ? mediaDelivery.url(photo.inline,PHOTO_ROOT) : '', inlineLabel:photo.inlineLabel || 'Open original to save',
      downloadNote:photo.downloadNote || '', downloadAvailable:photo.downloadAvailable !== false}];
  });
}

const element = (tag, className, text) => {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
};

function renderPublicMemory(target, item) {
  target.append(element('p', 'memory-eyebrow', item.collection || 'Our Polaroid Wave'));
  target.append(element('h2', '', item.title));
  let recorded = false;
  for (const [key, label] of [['date', 'Date'], ['location', 'Location'], ['story', 'Story']]) {
    if (!item.fields[key]) continue;
    const section = element('section', 'memory-field');
    section.append(element('h3', '', label), element('p', '', item.fields[key]));
    target.append(section); recorded = true;
  }
  if (!recorded) target.append(element('p', 'memory-unrecorded',
    'No additional memory details are published for this photograph.'));
  if (item.description) {
    const section = element('details', 'memory-collection-context');
    section.append(element('summary', '', 'About this collection'), element('p', '', item.description));
    target.append(section);
  }
}

export function stylesheetReady(link) {
  if (link.sheet) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const done = (error) => {
      clearTimeout(timer);
      link.removeEventListener('load', loaded); link.removeEventListener('error', failed);
      error ? reject(error) : resolve();
    };
    const loaded = () => done();
    const failed = () => done(new Error('Photograph viewer stylesheet unavailable'));
    const timer = setTimeout(failed, 5000);
    link.addEventListener('load', loaded, {once:true});
    link.addEventListener('error', failed, {once:true});
    if (link.sheet) loaded();
  });
}

export async function createPolaroidMemoryViewer({mountFeedback, onNavigate, onClose, onShare, loop = true} = {}) {
  let items = [], index = 0, opener = null, pendingMemory = null, reopen = false, destroyed = false;
  const details = element('dialog', 'polaroid-memory-dialog');
  details.setAttribute('aria-labelledby', 'polaroid-memory-title');
  const top = element('div', 'memory-toolbar');
  const back = element('button', '', 'Back to photograph'); back.type = 'button';
  const close = element('button', '', 'Back to collection'); close.type = 'button';
  top.append(back, close);
  const title = element('h1', '', 'Memory details'); title.id = 'polaroid-memory-title';
  const body = element('div', 'memory-body');
  const browse = element('div', 'memory-browse');
  const previous = element('button', '', 'Previous memory'); previous.type = 'button';
  const next = element('button', '', 'Next memory'); next.type = 'button';
  const position = element('span', 'memory-position'); position.setAttribute('role', 'status');
  browse.append(previous, position, next);
  const feedback = element('section', 'memory-feedback');
  feedback.setAttribute('aria-label', 'Photograph likes and notes');
  const original = element('a', 'memory-original', 'Open image to save');
  original.target = '_blank'; original.rel = 'noopener';
  const inline = element('a', 'memory-inline'); inline.target = '_blank'; inline.rel = 'noopener';
  const share = element('button', 'memory-share', 'Share photograph'); share.type = 'button'; share.hidden = !onShare;
  const status = element('p', 'memory-status'); status.setAttribute('role', 'status');
  const downloadNote = element('p', 'memory-download-note');
  details.append(top, title, body, original, inline, share, downloadNote, status, browse, feedback); document.body.append(details);

  const viewer = new PolaroidCardViewer({theme:'polaroid', immersive:true, physicalCard:true, paperBack:false, backgroundNavigation:true, doubleTapDetails:true, intensity:18, loop,
    onDismiss:() => { pendingMemory = null; onClose?.(); },
    label:'Polaroid Wave photograph viewer', renderBack:renderPublicMemory,
    onNavigate:item => { index = items.indexOf(item); onNavigate?.(item); },
    // A double tap opens real public memory details; a single tap leaves the card alone.
    // Escape and the deliberate bottom-edge drag return to the collection.
    onActivate:item => { pendingMemory = item; }
  });
  // A separate, non-interactive room surrounds the card without changing its gesture plane.
  const {room,roomVisibility}=mountPolaroidRoom(viewer);
  // The owner requested front-only browsing until a meaningful paper back is available.
  viewer.flipButton.hidden = true;
  viewer.flipButton.disabled = true;
  viewer.closeButton.textContent = 'Memory details';
  viewer.stage.setAttribute('aria-label', 'Photograph. Drag to move and tilt. Pinch and twist with two fingers. Flick sideways to browse, up to add or remove a favorite and return, or pull all the way down and release to leave. Double-tap the photograph for memory details or empty space for controls. Tab reveals controls. R rotates, Shift R rotates left, Up toggles Favorites, arrows browse, Escape returns to collection.');

  const toGrid = viewer.button('Back to collection', () => { pendingMemory = null; viewer.close(); onClose?.(); });
  toGrid.className = 'polaroid-stage-return';
  const controls = viewer.button('Photo controls', () => {
    const expanded = viewer.dialog.dataset.controls !== 'true';
    viewer.setControls(expanded);
    controls.setAttribute('aria-expanded', String(expanded));
    if (expanded) viewer.closeButton.focus();
  });
  controls.className = 'polaroid-stage-controls'; controls.setAttribute('aria-expanded', 'false');
  const stageMark = element('div', 'polaroid-stage-mark');
  stageMark.setAttribute('aria-hidden', 'true');
  stageMark.append(element('span', 'polaroid-stage-wave', '≈'), element('span', '', 'OUR POLAROID WAVE'));
  viewer.dialog.append(stageMark, toGrid, controls);
  viewer.returnButton.textContent='Favorite and toss';viewer.returnButton.title='Fling up to add or remove this photograph from Favorites, with a spin and return.';
  viewer.stage.setAttribute('aria-label', 'Move and twist the photograph. Flick sideways to browse. Slide into the top quarter to add or remove a favorite, spin and return centered; slide into the bottom quarter to return to the collection. Double-tap the photograph for memory details. Tap surrounding space for controls.');
  const trackpadHelp = element('p', 'polaroid-trackpad-help', 'Trackpad: swipe sideways for another photograph. Move slowly or hold Shift to position. Pinch to zoom. Hold Option (Alt) and slide to rotate; twist directly where supported.');
  viewer.tools.append(trackpadHelp);
  viewer.stage.setAttribute('aria-description', trackpadHelp.textContent);
  const controlsObserver = new MutationObserver(() => controls.setAttribute('aria-expanded', viewer.dialog.dataset.controls));
  controlsObserver.observe(viewer.dialog, {attributes:true, attributeFilter:['data-controls']});
  const audioLabel = () => {
    viewer.soundButton.textContent = viewer.sound ? 'Photo sound on' : 'Photo sound off';
    viewer.soundButton.title = 'Camera eject for photo changes; return swoosh upward and a short exit whoosh downward. Turn off for silent browsing.';
    viewer.soundButton.dataset.audioStatus = 'camera-return-exit';
  };
  audioLabel(); viewer.soundButton.addEventListener('click', audioLabel);

  const focusGrid = () => {
    const target = opener?.isConnected ? opener : document.querySelector('main');
    target?.focus({preventScroll:true});
  };
  const renderDetails = item => {
    index = items.indexOf(item);
    details.dataset.photoId = item.id;
    title.textContent = item.title; body.replaceChildren(); renderPublicMemory(body, item);
    original.href = item.download; original.hidden = !item.downloadAvailable;
    original.textContent = item.downloadLabel;
    if (item.filename) original.download = item.filename; else original.removeAttribute('download');
    inline.hidden = !item.inline || !item.downloadAvailable; inline.href = item.inline; inline.textContent = item.inlineLabel;
    downloadNote.textContent = item.downloadNote; status.textContent = '';
    position.textContent = `${index + 1} of ${items.length}`;
    previous.disabled = items.length < 2 || (!loop && index === 0);
    next.disabled = items.length < 2 || (!loop && index === items.length - 1);
    // Retain the exact existing feedback identity and its device-local drafts.
    feedback.hidden = !mountFeedback;
    mountFeedback?.(feedback, {id:'photo:' + item.src, title:item.title, url:location.href});
  };
  const moveDetails = delta => {
    if (items.length < 2 || (!loop && (index + delta < 0 || index + delta >= items.length))) return;
    renderDetails(items[(index + delta + items.length) % items.length]); onNavigate?.(items[index]);
  };
  share.addEventListener('click', () => onShare?.(items[index], status));
  previous.addEventListener('click', () => moveDetails(-1));
  next.addEventListener('click', () => moveDetails(1));
  viewer.dialog.addEventListener('close', () => {
    if (!pendingMemory || destroyed) return;
    const item = pendingMemory; pendingMemory = null;
    renderDetails(item);
    details.showModal(); back.focus();
  });
  back.addEventListener('click', () => { reopen = true; details.close(); });
  close.addEventListener('click', () => { reopen = false; details.close(); });
  details.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); reopen = false; details.close(); }
    if (!e.target.matches('input,textarea,select') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault(); e.stopPropagation(); moveDetails(e.key === 'ArrowRight' ? 1 : -1);
    }
    if (e.key === 'Tab') {
      const list = [...details.querySelectorAll('button:not(:disabled),a[href],textarea,input,[tabindex="0"]')]
        .filter(n => n.getClientRects().length);
      if (e.shiftKey && document.activeElement === list[0]) { e.preventDefault(); list.at(-1)?.focus(); }
      else if (!e.shiftKey && document.activeElement === list.at(-1)) { e.preventDefault(); list[0]?.focus(); }
    }
  });
  details.addEventListener('cancel', e => { e.preventDefault(); e.stopPropagation(); reopen = false; details.close(); });
  details.addEventListener('close', () => {
    if (reopen && !destroyed) { reopen = false; viewer.open(items, index, opener); }
    else { focusGrid(); onClose?.(); }
  });

  let css = document.querySelector('link[data-polaroid-memory]');
  if (!css) {
    css = element('link'); css.rel = 'stylesheet';
    css.href = new URL('./memory-viewer.css?v=favorites68', import.meta.url);
    css.dataset.polaroidMemory = ''; document.head.append(css);
  }
  try { await Promise.all([stylesheetReady(css), stylesheetReady(document.querySelector('link[data-ola-viewer]'))]); }
  catch (error) { document.removeEventListener('visibilitychange', roomVisibility); controlsObserver.disconnect(); viewer.destroy(); details.remove(); throw error; }

  return {
    open(photos, position, sourceOpener, context) {
      if (destroyed) return;
      pendingMemory = null; reopen = false;
      if (details.open) details.close();
      items = publicMemoryItems(photos, context); index = items.findIndex(item => item.position === position);
      if (index < 0) return;
      opener = sourceOpener; controls.setAttribute('aria-expanded', 'false');
      viewer.dialog.dataset.controls = 'false';
      viewer.open(items, index, opener); return true;
    },
    close() { pendingMemory = null; reopen = false; if (details.open) details.close(); viewer.close(); },
    destroy() { destroyed = true; pendingMemory = null; reopen = false;
      document.removeEventListener('visibilitychange', roomVisibility); controlsObserver.disconnect(); viewer.soundButton.removeEventListener('click', audioLabel); viewer.destroy(); details.remove(); }
  };
}

export function mountPolaroidRoom(viewer){
  const room = element('div', 'polaroid-cosmic-room');
  room.setAttribute('aria-hidden', 'true'); room.inert = true;
  const scene = element('div', 'polaroid-cosmic-room-scene');
  for (const face of ['back', 'left', 'right', 'floor', 'ceiling']) {
    scene.append(element('div', `polaroid-cosmic-wall polaroid-cosmic-wall--${face}`));
  }
  room.append(scene); viewer.dialog.append(room);
  const roomVisibility = () => room.style.setProperty('--room-motion-state', document.hidden ? 'paused' : 'running');
  roomVisibility(); document.addEventListener('visibilitychange', roomVisibility);
  return {room,roomVisibility};
}

