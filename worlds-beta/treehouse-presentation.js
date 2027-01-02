/* Optional Treehouse-only presentation. Reuses the existing room, tools and sound owner. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id),overlay=$('gardenRoomOverlay'),room=document.querySelector('.ola-treehouse-room');
  if(!room||!overlay)return;
  const scene=room.querySelector('.ola-treehouse-canvas'),view=$('treehouseView'),app=$('app'),menu=$('treehouseActivities'),toggle=$('treehouseActivitiesToggle');
  const entry=document.createElement('button');entry.id='treehousePresent';entry.type='button';entry.textContent='Present Treehouse';entry.setAttribute('aria-pressed','false');menu.append(entry);
  const bar=document.createElement('section');bar.id='treehousePresentationBar';bar.hidden=true;bar.setAttribute('aria-label','Presentation safety controls');
  bar.innerHTML='<div class="tp-safety"><button type="button" id="treehousePresentationExit">Exit presentation</button><button type="button" id="treehousePresentationStop">Stop All Sound</button><button type="button" id="treehousePresentationControls" aria-expanded="true" aria-controls="treehousePresentationOptions">Hide controls</button></div><div id="treehousePresentationOptions"><button type="button" id="treehousePresentationFullscreen">Enter fullscreen</button><label><input type="checkbox" id="treehousePresentationLarge" checked> Large display text</label><label><input type="checkbox" id="treehousePresentationKeep"> Keep controls visible</label></div><p id="treehousePresentationStatus" role="status"></p>';
  overlay.append(bar);
  let active=false,shown=true,idleTimer=null,keyboard=true,savedPan=0,ownedFullscreen=false,fullscreenTicket=0,controlsPointerState=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function fitScene(){
    if(!active)return;
    const width=overlay.clientWidth,height=overlay.clientHeight,scale=Math.min(width/1672,height/941);
    const sw=1672*scale,sh=941*scale;
    overlay.style.setProperty('--tp-scene-width',sw+'px');overlay.style.setProperty('--tp-scene-height',sh+'px');
    overlay.style.setProperty('--tp-scene-left',(width-sw)/2+'px');overlay.style.setProperty('--tp-scene-top',(height-sh)/2+'px');
  }
  function toolsOpen(){return !$('treehouseJournal').hidden||['treehouseListen','treehouseWatch','treehouseBreathe'].some(id=>!$(id).hidden)||!menu.hidden||room.querySelector('.ola-treehouse-atmosphere').open;}
  function reveal(show){
    if(!active)return;
    // Never remove an active editor, open catalog, keyboard focus or pointer-hovered control.
    if(!show&&(toolsOpen()||keyboard||$('treehousePresentationKeep').checked))return;
    shown=show;overlay.dataset.presentationControls=show?'shown':'hidden';
    $('treehousePresentationOptions').hidden=!show;
    $('treehousePresentationControls').textContent=show?'Hide controls':'Show controls';
    $('treehousePresentationControls').setAttribute('aria-expanded',String(show));
    if(show)overlay.removeAttribute('data-presentation-cursor');
  }
  function clearIdle(){clearTimeout(idleTimer);idleTimer=null;}
  function armIdle(){
    clearIdle();if(!active||keyboard||toolsOpen()||$('treehousePresentationKeep').checked)return;
    idleTimer=setTimeout(()=>{
      if(!active||keyboard||toolsOpen()||$('treehousePresentationKeep').checked)return;
      const focus=document.activeElement;
      if(focus!==view&&focus!==overlay)return;
      reveal(false);overlay.setAttribute('data-presentation-cursor','hidden');
    },6000);
  }
  function fullState(){
    const full=document.fullscreenElement===app;
    $('treehousePresentationFullscreen').textContent=full?'Leave fullscreen':'Enter fullscreen';
    if(!document.fullscreenElement)ownedFullscreen=false;
    if(active){fitScene();reveal(true);}
  }
  async function fullscreen(){
    const ticket=++fullscreenTicket;
    if(document.fullscreenElement){
      if(document.fullscreenElement!==app){$('treehousePresentationStatus').textContent='Leave the current fullscreen view first. In-window presentation remains available.';return;}
      try{await document.exitFullscreen();}catch{$('treehousePresentationStatus').textContent='Use your browser’s fullscreen exit. The presentation controls remain available.';}
      return;
    }
    if(!app.requestFullscreen){$('treehousePresentationStatus').textContent='Fullscreen is unavailable here. In-window presentation is ready.';return;}
    try{
      await app.requestFullscreen();
      if(!active||ticket!==fullscreenTicket){if(document.fullscreenElement===app)await document.exitFullscreen();return;}
      ownedFullscreen=true;$('treehousePresentationStatus').textContent='Fullscreen presentation. Exit presentation returns to the room.';fullState();
    }catch{if(active)$('treehousePresentationStatus').textContent='Fullscreen was unavailable or declined. You can keep using in-window presentation.';}
  }
  function enter(){
    if(active||overlay.hidden||overlay.dataset.room!=='treehouse')return;
    savedPan=view.scrollLeft;active=true;keyboard=true;
    if(!menu.hidden)toggle.click();
    overlay.setAttribute('data-treehouse-presentation','');overlay.dataset.presentationText=$('treehousePresentationLarge').checked?'large':'normal';
    bar.hidden=false;entry.setAttribute('aria-pressed','true');$('treehousePresentationStatus').textContent='Presentation ready. Sound stays your choice.';
    fitScene();view.scrollLeft=0;reveal(true);$('treehousePresentationExit').focus({preventScroll:true});fullState();
  }
  function exit(restoreFocus=true){
    if(!active)return;active=false;fullscreenTicket++;clearIdle();
    const leaveFullscreen=ownedFullscreen&&document.fullscreenElement===app;ownedFullscreen=false;
    overlay.removeAttribute('data-treehouse-presentation');overlay.removeAttribute('data-presentation-controls');overlay.removeAttribute('data-presentation-cursor');overlay.removeAttribute('data-presentation-text');
    bar.hidden=true;entry.setAttribute('aria-pressed','false');view.scrollLeft=savedPan;
    if(leaveFullscreen)document.exitFullscreen().catch(()=>{});
    if(restoreFocus&&!overlay.hidden&&overlay.dataset.room==='treehouse'){
      if(!$('treehouseJournal').hidden)$('reflection').focus({preventScroll:true});
      else if(overlay.hasAttribute('data-treehouse-quiet'))$('treehouseQuietExit').focus({preventScroll:true});
      else{if(menu.hidden)toggle.click();entry.focus({preventScroll:true});}
    }
  }
  entry.addEventListener('click',enter);$('treehousePresentationExit').addEventListener('click',()=>exit());
  $('treehousePresentationStop').addEventListener('click',()=>window.olaSound.stop());$('treehousePresentationFullscreen').addEventListener('click',fullscreen);
  $('treehousePresentationControls').addEventListener('pointerdown',()=>{controlsPointerState=shown;});
  $('treehousePresentationControls').addEventListener('click',()=>{
    const hide=controlsPointerState??shown;controlsPointerState=null;
    if(hide){keyboard=false;if(toolsOpen()){if(!menu.hidden)toggle.click();if(toolsOpen()){$('treehousePresentationStatus').textContent='Close the open tool before hiding scene controls.';return;}}view.focus({preventScroll:true});reveal(false);}
    else{reveal(true);clearIdle();}
  });
  $('treehousePresentationLarge').addEventListener('change',()=>{overlay.dataset.presentationText=$('treehousePresentationLarge').checked?'large':'normal';});
  $('treehousePresentationKeep').addEventListener('change',()=>{reveal(true);armIdle();});
  overlay.addEventListener('pointermove',event=>{if(!active||event.pointerType!=='mouse')return;if(event.target.closest('#treehousePresentationBar')){clearIdle();return;}reveal(true);if(event.target.closest('button,a,input,textarea,select,summary'))clearIdle();else armIdle();});
  overlay.addEventListener('pointerdown',event=>{if(!active)return;keyboard=event.pointerType!=='mouse';clearIdle();if(!event.target.closest('button,a,input,textarea,select,summary')){view.focus({preventScroll:true});armIdle();}},true);
  overlay.addEventListener('focusin',()=>{if(active){if(keyboard||!bar.contains(document.activeElement))reveal(true);clearIdle();}});
  window.addEventListener('keydown',event=>{
    if(!active)return;
    keyboard=true;clearIdle();reveal(true);
    if(event.key==='Escape'&&!toolsOpen()&&!overlay.hasAttribute('data-treehouse-quiet')){event.preventDefault();event.stopImmediatePropagation();exit();}
  },true);
  // Window capture precedes existing document handlers; open-tool Escape remains with its original owner.
  window.addEventListener('ola-treehouse-room-change',()=>exit(false));
  document.addEventListener('fullscreenchange',fullState);
  window.addEventListener('resize',fitScene);new ResizeObserver(fitScene).observe(overlay);
  reduced.addEventListener('change',()=>{if(active){reveal(true);clearIdle();}});
})();
