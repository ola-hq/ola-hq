/* Treehouse B1: existing media/breathing tools inside the approved room. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const room=document.querySelector('.ola-treehouse-room'),overlay=$('gardenRoomOverlay');
  if(!room||!overlay)return;
  const menu=document.createElement('nav');menu.id='treehouseActivities';menu.className='treehouse-activities';menu.setAttribute('aria-label','Choose how to unwind');
  menu.innerHTML='<span>Make yourself comfortable.</span><button id="treehouseListenEntry" type="button" data-retreat="listen" aria-controls="treehouseListen" aria-expanded="false">Listen</button><button type="button" data-retreat="watch" aria-controls="treehouseWatch" aria-expanded="false">Watch</button><button type="button" data-retreat="breathe" aria-controls="treehouseBreathe" aria-expanded="false">Breathe</button><button type="button" id="treehouseCapture">Journal</button><button type="button" id="treehouseJustBe" aria-pressed="false">Just Be</button>';
  const activities=document.createElement('div');activities.className='treehouse-activity-disclosure';
  const activityToggle=document.createElement('button');activityToggle.id='treehouseActivitiesToggle';activityToggle.type='button';activityToggle.textContent='Things to do';activityToggle.setAttribute('aria-controls','treehouseActivities');activityToggle.setAttribute('aria-expanded','false');
  activities.append(activityToggle,menu);room.prepend(activities);menu.hidden=true;
  function setMenu(open){menu.hidden=!open;activityToggle.setAttribute('aria-expanded',String(open));}
  activityToggle.addEventListener('click',()=>setMenu(menu.hidden));
  const lounge=document.createElement('button');lounge.type='button';lounge.className='treehouse-lounge-entry';lounge.textContent='♫ Listen';lounge.setAttribute('aria-label','Settle into the lounge · Listen');lounge.setAttribute('aria-controls','treehouseListen');lounge.setAttribute('aria-expanded','false');room.querySelector('.ola-treehouse-canvas').append(lounge);
  const viewEntry=document.createElement('button');viewEntry.type='button';viewEntry.className='treehouse-view-entry';viewEntry.textContent='The view · Watch';viewEntry.setAttribute('aria-label','Explore the open view · Watch');viewEntry.setAttribute('aria-controls','treehouseWatch');viewEntry.setAttribute('aria-expanded','false');room.querySelector('.ola-treehouse-canvas').append(viewEntry);
  const panels=document.createElement('div');panels.className='treehouse-retreat-panels';
  panels.innerHTML='<section id="treehouseListen" class="treehouse-activity" aria-labelledby="treehouseListenTitle" hidden><header><h3 id="treehouseListenTitle" tabindex="-1">A softer soundtrack</h3><button type="button" data-retreat-close>Minimize</button></header><p>Play the existing original browser synth, or choose your own local audio file. Loading a file does not start playback. No streaming subscription is connected.</p><div class="treehouse-audio-choices"><h4>In the room</h4><p>Original calm synth · instrumental browser demo. Or load your own audio using the existing file picker. Your selection stays with this player during this visit.</p></div><div id="treehouseListenMount"></div><p class="small">Playback uses the shared sound owner. Stop All Sound stops audio inside OLA WORLDS; it cannot stop another app or browser tab.</p></section><section id="treehouseWatch" class="treehouse-activity" aria-labelledby="treehouseWatchTitle" hidden><header><h3 id="treehouseWatchTitle" tabindex="-1">The comfort shelf</h3><button type="button" data-retreat-close>Minimize</button></header><div class="treehouse-inroom-visual"><h4>Inside the Treehouse</h4><p>The open view is your still backdrop. For a gentle visual activity, use the existing breathing guide; a still alternative is included.</p><button id="treehouseWatchBreathing" type="button">Open breathing visual</button></div><p class="small">Approved external viewing · opens at the source</p><ul class="treehouse-source-list"><li><h4>Unwind · Garden Creek</h4><p>Flowing creek scenery · 1 min 30 sec.</p><p class="small">Rader Lane · Grand Canyon National Park / NPS</p><a data-retreat-source href="https://www.nps.gov/media/video/view.htm?id=7293F380-3813-4BFA-9830-4FFC0ABD7850" target="_blank" rel="noopener noreferrer" aria-label="Open at source: Garden Creek (new tab)" aria-describedby="treehouseWatchSourceNote">Open at source ↗</a></li><li><h4>Drift · Moon Jelly Cam</h4><p>Jellies drifting with the current · live cam / off-hours recording; no fixed duration.</p><p class="small">Monterey Bay Aquarium</p><a data-retreat-source href="https://www.montereybayaquarium.org/cams-videos/live-cams/moon-jelly-cam" target="_blank" rel="noopener noreferrer" aria-label="Open at source: Moon Jelly Cam (new tab)" aria-describedby="treehouseWatchSourceNote">Open at source ↗</a></li></ul><p class="small" id="treehouseWatchSourceNote">Opens in a new tab and stops OLA audio first. Stop All Sound cannot control playback in another tab. Media plays only at the source, not inside the Treehouse.</p></section><section id="treehouseBreathe" class="treehouse-activity" aria-labelledby="treehouseBreatheTitle" hidden><header><h3 id="treehouseBreatheTitle" tabindex="-1">A little room to breathe</h3><button type="button" data-retreat-close>Minimize</button></header><p>Follow your own comfortable rhythm. No holding, goal or required completion. Stop or leave whenever you like.</p><label class="treehouse-still-option"><input type="checkbox" id="treehouseStillBreath" aria-describedby="treehouseMotionNote"> Use still instructions instead of the animated guide</label><p id="treehouseMotionNote" class="small" hidden>Your reduced-motion preference keeps this guide still.</p><div id="treehouseBreathMount"></div><p id="treehouseBreathStill">Let your breath come and go naturally. Notice the support beneath you. You can simply sit quietly; there is nothing to finish.</p><div class="treehouse-guided-source"><h4>Reset · UCLA Breathing Meditation</h4><p>Optional guided audio · about 5 minutes, with a transcript. On the source page, choose Breathing Meditation.</p><p class="small">Diana Winston · UCLA Mindful</p><a data-retreat-source href="https://www.uclahealth.org/uclamindful/guided-meditations" target="_blank" rel="noopener noreferrer" aria-label="Open at source: UCLA Breathing Meditation (new tab)" aria-describedby="treehouseBreatheSourceNote">Open at source ↗</a><p class="small" id="treehouseBreatheSourceNote">Opens in a new tab and stops OLA audio and the breathing guide first. Stop All Sound cannot control playback in another tab.</p></div></section>';
  room.append(panels);
  const quietBar=document.createElement('div');quietBar.id='treehouseQuietBar';quietBar.className='treehouse-quiet-bar';quietBar.hidden=true;quietBar.innerHTML='<button type="button" id="treehouseQuietExit">Exit Just Be</button><button type="button" id="treehouseQuietStop">Stop All Sound</button>';room.append(quietBar);
  const soundtrack=$('playAudio').closest('.toolbar'),soundtrackHome=soundtrack.parentNode,soundtrackAnchor=document.createComment('Original soundtrack position');soundtrackHome.insertBefore(soundtrackAnchor,soundtrack);
  const dock=document.createElement('section');dock.id='treehouseAudioDock';dock.className='treehouse-audio-dock';dock.hidden=true;dock.setAttribute('aria-label','Treehouse audio player');room.append(dock);
  const headerActions=overlay.querySelector('.ola-room-actions'),originalHeaderOrder=[...headerActions.children];
  function orderHeader(treehouse){if(treehouse)headerActions.append(overlay.querySelector('.ola-room-return'),overlay.querySelector('.ola-room-village'),overlay.querySelector('.ola-treehouse-quick'),overlay.querySelector('.ola-room-stop'));else headerActions.append(...originalHeaderOrder);}
  const breathHome=$('breathOrb').parentNode,breathAnchor=document.createComment('Original breathing position');breathHome.insertBefore(breathAnchor,$('breathOrb'));
  const breathNodes=[$('breathOrb'),$('breathOrb').nextElementSibling,$('breathStart').closest('.btnrow')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let activity=null,activityTrigger=null,quiet=false,inTreehouse=false,playerEngaged=false;
  $('treehouseStillBreath').checked=reduced.matches;$('treehouseStillBreath').disabled=reduced.matches;$('treehouseMotionNote').hidden=!reduced.matches;
  function restoreTools(){
    if(inTreehouse)dock.append(soundtrack);else soundtrackHome.insertBefore(soundtrack,soundtrackAnchor);
    $('breathStop').click();
    for(const node of breathNodes){node.hidden=false;breathHome.insertBefore(node,breathAnchor);}
  }
  function closeActivity(restoreFocus=true){
    restoreTools();
    for(const key of ['listen','watch','breathe'])$('treehouse'+key[0].toUpperCase()+key.slice(1)).hidden=true;
    menu.querySelectorAll('[data-retreat]').forEach(button=>button.setAttribute('aria-expanded','false'));lounge.setAttribute('aria-expanded','false');viewEntry.setAttribute('aria-expanded','false');
    const trigger=activityTrigger;activity=null;activityTrigger=null;
    paintDock();
    if(restoreFocus&&trigger?.isConnected){if(menu.contains(trigger))setMenu(true);trigger.focus({preventScroll:true});}
  }
  function setStillBreath(){
    const still=$('treehouseStillBreath').checked||reduced.matches;
    $('breathStop').click();
    for(const node of breathNodes)node.hidden=still;
    $('treehouseBreathStill').hidden=!still;
  }
  function chooseActivity(next,trigger){
    setQuiet(false,false);closeActivity(false);
    if(!$('treehouseJournal').hidden)$('treehouseJournalClose').click();
    activity=next;activityTrigger=trigger;
    const panel=$('treehouse'+next[0].toUpperCase()+next.slice(1));panel.hidden=false;
    menu.querySelectorAll('[data-retreat]').forEach(button=>button.setAttribute('aria-expanded',String(button.dataset.retreat===next)));lounge.setAttribute('aria-expanded',String(next==='listen'));
    if(next==='listen')$('treehouseListenMount').append(soundtrack);
    if(next==='breathe'){$('treehouseBreathMount').append(...breathNodes);setStillBreath();}
    viewEntry.setAttribute('aria-expanded',String(next==='watch'));setMenu(false);paintDock();panel.querySelector('h3').focus({preventScroll:true});
  }
  function setQuiet(on,restoreFocus=true){
    if(on){closeActivity(false);if(!$('treehouseJournal').hidden)$('treehouseJournalClose').click();room.querySelector('.ola-treehouse-atmosphere').open=false;}
    quiet=on;overlay.toggleAttribute('data-treehouse-quiet',on);quietBar.hidden=!on;
    activities.hidden=on;if(on)setMenu(false);lounge.hidden=on;viewEntry.hidden=on;$('treehouseDeskOpen').hidden=on;room.querySelector('.ola-treehouse-atmosphere').hidden=on;room.querySelector('.ola-treehouse-pan-hint').hidden=on;
    $('treehouseJustBe').setAttribute('aria-pressed',String(on));
    if(on)$('treehouseQuietExit').focus({preventScroll:true});else if(restoreFocus){setMenu(true);$('treehouseJustBe').focus({preventScroll:true});}
  }
  menu.querySelectorAll('[data-retreat]').forEach(button=>button.addEventListener('click',()=>chooseActivity(button.dataset.retreat,button)));
  lounge.addEventListener('click',()=>chooseActivity('listen',lounge));
  viewEntry.addEventListener('click',()=>chooseActivity('watch',viewEntry));
  $('treehouseWatchBreathing').addEventListener('click',()=>chooseActivity('breathe',viewEntry));
  panels.querySelectorAll('[data-retreat-close]').forEach(button=>button.addEventListener('click',()=>closeActivity()));
  // Native links retain keyboard, modifier and popup-blocker behavior; no media is embedded.
  panels.querySelectorAll('[data-retreat-source]').forEach(link=>{
    const stopForSource=()=>{window.olaSound.stop();$('breathStop').click();};
    link.addEventListener('click',stopForSource);
    link.addEventListener('auxclick',event=>{if(event.button===1)stopForSource();});
    link.addEventListener('contextmenu',stopForSource);
  });
  $('treehouseCapture').addEventListener('click',()=>$('treehouseDeskOpen').click());
  $('treehouseDeskOpen').addEventListener('click',()=>{setQuiet(false,false);closeActivity(false);},true);
  $('treehouseJustBe').addEventListener('click',()=>setQuiet(true));$('treehouseQuietExit').addEventListener('click',()=>setQuiet(false));$('treehouseQuietStop').addEventListener('click',()=>window.olaSound.stop());
  $('treehouseStillBreath').addEventListener('change',setStillBreath);
  reduced.addEventListener('change',()=>{$('treehouseStillBreath').disabled=reduced.matches;$('treehouseMotionNote').hidden=!reduced.matches;if(reduced.matches){$('treehouseStillBreath').checked=true;if(activity==='breathe')setStillBreath();}});
  function measureDock(){overlay.style.setProperty('--treehouse-player-clearance',(dock.hidden?28:Math.ceil(dock.getBoundingClientRect().height)+22)+'px');}
  function paintDock(){if(inTreehouse&&window.olaSound.state.owner!=='off')playerEngaged=true;dock.hidden=!inTreehouse||activity==='listen'||!playerEngaged;measureDock();}
  new ResizeObserver(measureDock).observe(dock);
  window.addEventListener('ola-sound-change',paintDock);
  document.addEventListener('keydown',event=>{if(event.key!=='Escape'||!inTreehouse)return;if(quiet||activity||!menu.hidden){event.preventDefault();event.stopImmediatePropagation();if(quiet)setQuiet(false);else if(activity)closeActivity();else{setMenu(false);activityToggle.focus({preventScroll:true});}}},true);
  window.addEventListener('ola-treehouse-room-change',event=>{
    const wasTreehouse=inTreehouse;inTreehouse=event.detail.focused;if(!inTreehouse)playerEngaged=false;
    if(wasTreehouse){closeActivity(false);setQuiet(false,false);window.olaSound.stop();}
    if(inTreehouse)dock.append(soundtrack);else if(wasTreehouse)soundtrackHome.insertBefore(soundtrack,soundtrackAnchor);
    setMenu(false);orderHeader(inTreehouse);paintDock();
  });
  window.addEventListener('pagehide',()=>{if(inTreehouse)closeActivity(false);});
})();
