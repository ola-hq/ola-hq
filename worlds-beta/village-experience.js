/* Shared Village navigation, truthful previews and local creator operations. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const read = (key, fallback) => { try { const v=localStorage.getItem(key);return v===null?fallback:JSON.parse(v); } catch {return fallback;} };
  const write = (key, value) => {try {localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
  const scenes = {cinematic:$('cinematicVillage'),illustrated:$('illustratedVillage')};
  let view=read('ola-village-view-v1','cinematic');
  function setView(next){view=next==='illustrated'?'illustrated':'cinematic';Object.entries(scenes).forEach(([name,el])=>el.hidden=name!==view);$('villageView').textContent=view==='cinematic'?'Illustrated map':'Cinematic Village';$('villageView').setAttribute('aria-pressed',String(view==='illustrated'));write('ola-village-view-v1',view);}
  setView(view);
  $('villageView').addEventListener('click',()=>setView(view==='cinematic'?'illustrated':'cinematic'));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let life=read('ola-village-life-v1',true)!==false;
  function paintLife(){document.body.classList.toggle('ola-life-paused',!life||reduced.matches);$('villageMotion').textContent=reduced.matches?'Life: Reduced':life?'Life: On':'Life: Paused';$('villageMotion').disabled=reduced.matches;$('villageMotion').setAttribute('aria-pressed',String(life&&!reduced.matches));}
  paintLife();reduced.addEventListener('change',paintLife);
  $('villageMotion').addEventListener('click',()=>{life=!life;write('ola-village-life-v1',life);paintLife();});
  const places={
    plaza:['OUR ORIGIN','Plaza San Roberto','The heart of the Village, rooted in La Tijera, Jalisco. Read the founding story.'],
    work:['CREATE · FOCUS · BELONG','OLA HQ','Enter the creative campus. Open the Observatory workspace, capture an idea, or settle into the Lounge.'],
    rave:['MUSIC · LIGHT · PLAY','Club OLA','Enter the DJ Booth, simulated Light Lab, Visual Wall or Game Corner. Arrive in neutral light; choose when to play.'],
    sub:['TEACH · PREPARE · ENCOURAGE','Study Hall / Sub Lab','Classroom stations for welcoming a class, creating activities and projecting student directions.'],
    calm:['UNWIND · REFLECT · RETURN','Chill Gardens / Afterhours','Find the Still Room, Treehouse journal, optional breathing guide and deliberate listening controls.'],
    ops:['PLAN · BUILD · CARE','Creator desk','Your local project desk for OLA HQ operations. No accounts or creator permissions are managed here.']
  };
  function preview(key){const data=places[key]||places.plaza;$('villagePreviewTag').textContent=data[0];$('villagePreviewName').textContent=data[1];$('villagePreviewText').textContent=data[2];}
  document.querySelectorAll('#mapShell [data-enter],#mapShell [data-future],#villageOps').forEach(button=>{
    const key=button.id==='villageOps'?'ops':button.dataset.enter||button.dataset.future;
    button.setAttribute('aria-describedby','villagePreviewText');
    button.addEventListener('pointerenter',()=>preview(key));button.addEventListener('focus',()=>preview(key));
  });
  // Entered-Village world disclosures; reuse existing station buttons/handlers.
  function bindVillageCard(card){
    const toggle=card.querySelector('[data-village-expand]'),menu=$(toggle.getAttribute('aria-controls'));
    const hover=matchMedia('(hover: hover) and (pointer: fine)');
    let input='keyboard',pinned=false,hovered=false,focused=false,suppressed=false;
    function paint(){const open=!suppressed&&(pinned||hovered||focused);menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));card.classList.toggle('is-expanded',open);}
    card.addEventListener('pointerdown',event=>{input=event.pointerType==='mouse'?'pointer':'touch';},true);
    document.addEventListener('keydown',()=>{input='keyboard';},true);
    card.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'&&hover.matches){hovered=true;suppressed=false;paint();}});
    card.addEventListener('pointerleave',()=>{hovered=false;if(!focused)suppressed=false;paint();});
    card.addEventListener('focusin',()=>{if(input!=='touch'){focused=true;suppressed=false;paint();}});
    card.addEventListener('focusout',event=>{if(!card.contains(event.relatedTarget)){focused=false;if(!hovered)suppressed=false;paint();}});
    toggle.addEventListener('click',()=>{pinned=menu.hidden;suppressed=!pinned;paint();});
    card.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden){event.preventDefault();toggle.focus({preventScroll:true});pinned=false;suppressed=true;paint();}});
    paint();
  }
  document.querySelectorAll('#mapShell .village-world-card').forEach(bindVillageCard);
  // One scene, two control layouts: desktop presentation and a phone bottom sheet.
  const map=$('mapShell'), directory=map.querySelector('.village-directory');
  directory.id='villageDirectory';
  const phone=matchMedia('(max-width: 800px)');
  const dock=document.createElement('nav');
  dock.className='village-dock';dock.setAttribute('aria-label','Village display controls');
  dock.innerHTML='<button type="button" id="villageDirectoryToggle" aria-controls="villageDirectory" aria-expanded="false">Worlds &amp; controls</button><button type="button" id="villagePresent">Present scene</button><button type="button" id="villageDockStop">Stop All Sound</button>';
  map.append(dock);
  const close=document.createElement('button');close.type='button';close.className='village-directory-close';close.textContent='Close menu';directory.prepend(close);
  const controls=map.querySelector('.village-controls'), heading=map.querySelector('.village-heading');
  const controlsHome=controls.parentNode;
  let presenting=false,menuOpen=false,menuTrigger=null,returnMenu=false;
  const compact=()=>phone.matches||presenting;
  function paintDirectory(){
    const modal=compact()&&menuOpen;
    directory.hidden=compact()&&!menuOpen;
    directory.classList.toggle('is-sheet',compact());
    directory.toggleAttribute('aria-modal',modal);
    if(modal){directory.setAttribute('aria-modal','true');directory.setAttribute('role','dialog');}
    else directory.removeAttribute('role');
    directory.setAttribute('aria-label','Worlds and Village controls');
    $('villageDirectoryToggle').setAttribute('aria-expanded',String(menuOpen));
    close.hidden=!compact();
    map.querySelector('.village-canvas').inert=modal;
    heading.inert=modal;
    document.querySelector('#app .top').inert=modal;
    dock.inert=modal;
    const footer=document.querySelector('#app .footer');if(footer)footer.inert=modal;
    if(compact())directory.insertBefore(controls,directory.querySelector('.eyebrow'));
    else controlsHome.append(controls);
  }
  function setMenu(open,restore=true){
    if(open)menuTrigger=document.activeElement;
    menuOpen=open;paintDirectory();
    if(open)close.focus({preventScroll:true});
    else if(restore&&menuTrigger?.getClientRects().length)menuTrigger.focus({preventScroll:true});
  }
  function setPresentation(on){
    presenting=on;map.classList.toggle('is-presenting',on);
    document.body.classList.toggle('village-presenting',on);
    $('villagePresent').textContent=on?'Exit presentation':'Present scene';
    menuOpen=false;paintDirectory();
  }
  $('villageDirectoryToggle').addEventListener('click',()=>setMenu(!menuOpen));
  close.addEventListener('click',()=>setMenu(false));
  $('villageDockStop').addEventListener('click',()=>$('mapStopAll').click());
  $('villagePresent').addEventListener('click',()=>{
    if(presenting){setPresentation(false);if(document.fullscreenElement===$('app'))document.exitFullscreen?.().catch(()=>{});}
    else {setPresentation(true);$('app').requestFullscreen?.().catch(()=>{});}
  });
  // The existing global Full screen control uses the same scene-first layout in Village.
  $('fullscreen').addEventListener('click',event=>{
    if(map.hidden)return;event.stopImmediatePropagation();$('villagePresent').click();
  },true);
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&presenting)setPresentation(false);});
  document.addEventListener('keydown',event=>{
    if(map.hidden||event.key!=='Escape'||event.defaultPrevented)return;
    if(menuOpen){event.preventDefault();setMenu(false);}
    else if(presenting){event.preventDefault();$('villagePresent').click();$('fullscreen').focus();}
  });
  document.addEventListener('click',event=>{
    if(!map.hidden&&event.target.closest('#mapShell [data-enter],#mapShell [data-club-station]')&&presenting){
      setPresentation(false);
      // Club owns a sibling root outside #app, so release native fullscreen too.
      if(document.fullscreenElement===$('app'))document.exitFullscreen?.().catch(()=>{});
    }
  },true);
  directory.addEventListener('click',event=>{
    if(event.target.closest('[data-enter],[data-club-station],[data-future],#villageOps')){
      returnMenu=compact();if(menuOpen)setMenu(false,false);
    }
  },true);
  phone.addEventListener('change',()=>{const focusInside=directory.contains(document.activeElement);menuOpen=false;paintDirectory();if(focusInside&&compact())$('villageDirectoryToggle').focus();});
  new MutationObserver(()=>{
    if(map.hidden){if(presenting)setPresentation(false);setMenu(false,false);}
    else if(returnMenu){returnMenu=false;if(compact()){setMenu(true);menuTrigger=$('villageDirectoryToggle');}}
  }).observe(map,{attributes:true,attributeFilter:['hidden']});
  // The founding-story dialog does not change screens; restore its hidden sheet too.
  new MutationObserver(()=>{
    if($('olaMapDialog').hidden&&returnMenu&&!map.hidden&&compact()){
      returnMenu=false;setMenu(true);menuTrigger=$('villageDirectoryToggle');
      directory.querySelector('[data-future="plaza"]')?.focus({preventScroll:true});
    }
  }).observe($('olaMapDialog'),{attributes:true,attributeFilter:['hidden']});
  paintDirectory();
  let lastTrigger=null,scrollPositions={};
  document.addEventListener('click',event=>{const trigger=event.target.closest('#mapShell button');if(trigger){lastTrigger=trigger;Object.entries(scenes).forEach(([name,el])=>scrollPositions[name]=el.scrollLeft);}},true);
  function restoreVillageContext(){if($('mapShell').hidden)return;requestAnimationFrame(()=>{Object.entries(scenes).forEach(([name,el])=>el.scrollLeft=scrollPositions[name]??(innerWidth<=800?Math.max(0,(el.scrollWidth-el.clientWidth)/2):0));const returnTarget=lastTrigger?.getClientRects().length?lastTrigger:lastTrigger?.closest('.village-world-card')?.querySelector('[data-village-expand]');if(returnTarget?.isConnected&&returnTarget.getClientRects().length)returnTarget.focus({preventScroll:true});});}
  new MutationObserver(restoreVillageContext).observe($('mapShell'),{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('click',event=>{if(event.target.closest('#club006 [data-club-action="map"]'))restoreVillageContext();});
  document.querySelectorAll('[data-club-station]').forEach(button=>button.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('ola-club-station',{detail:{station:button.dataset.clubStation}}))));
  const image=$('cinematicVillageImage');
  function imageFallback(){document.body.classList.add('village-image-failed');setView('illustrated');$('villagePreviewText').textContent='The cinematic image could not load. The illustrated map and all working entrances remain available.';}
  image.addEventListener('error',imageFallback);if(image.complete&&!image.naturalWidth)imageFallback();
  // The current founder naming supersedes painted historical campus lettering.
  const campus=document.querySelector('.ola-hq-stage');
  const campusName=document.createElement('div');campusName.className='commons-art-name';campusName.setAttribute('aria-hidden','true');campusName.innerHTML='<b>OLA HQ</b><small>THINK · CREATE · BELONG</small>';campus.append(campusName);
  const mapName=document.createElement('span');mapName.className='ola-map-art-label ola-map-art-label--commons';mapName.setAttribute('aria-hidden','true');mapName.textContent='OLA HQ';document.querySelector('.ola-village-scene').append(mapName);
  const classroomName=document.createElement('div');classroomName.className='study-hall-art-name';classroomName.setAttribute('aria-hidden','true');classroomName.textContent='STUDY HALL';document.querySelector('.homeroom-stage').append(classroomName);
  // A real local operations surface; no claim of accounts, publishing or remote administration.
  const ops=document.createElement('section');ops.id='olaOpsDialog';ops.className='ola-ops-dialog';ops.hidden=true;ops.setAttribute('role','dialog');ops.setAttribute('aria-modal','true');ops.setAttribute('aria-labelledby','olaOpsTitle');
  ops.innerHTML='<header class="ola-room-top"><div><span class="eyebrow">OLA HQ · LOCAL OPERATIONS</span><h2 id="olaOpsTitle">Make the next move.</h2></div><button id="olaOpsClose" type="button">← Back to Village</button></header><div class="ola-ops-body"><p>Track a project and its next step. This desk stays in this browser. It does not publish projects, manage creator accounts or change anyone’s access.</p><form id="olaProjectForm"><label>Project name<input id="olaProjectName" maxlength="100" required placeholder="What are you building?"></label><label>Next step<input id="olaProjectNext" maxlength="180" required placeholder="One concrete next move"></label><button type="submit">＋ Add project</button></form><p id="olaOpsStatus" role="status">Saved locally. Export a copy for a backup.</p><ul id="olaProjectList" class="ola-project-list"></ul><button id="olaProjectExport" type="button">Export project desk</button></div>';
  document.body.append(ops);
  let opsTrigger=null;let projects=read('ola-hq-projects-v1',[]);
  if(!Array.isArray(projects))projects=[];
  projects=projects.filter(p=>p&&typeof p.name==='string'&&typeof p.next==='string').map(p=>({...p,status:['Planned','In progress','Ready'].includes(p.status)?p.status:'Planned'}));
  function saveProjects(){const ok=write('ola-hq-projects-v1',projects);$('olaOpsStatus').textContent=ok?'Saved in this browser.':'Session only: storage is unavailable. Export a backup.';}
  function renderProjects(){const list=$('olaProjectList');list.replaceChildren();if(!projects.length){const empty=document.createElement('li');empty.textContent='A clear desk. Add a project when you are ready.';list.append(empty);return;}projects.forEach((project,index)=>{const row=document.createElement('li');const text=document.createElement('span');const title=document.createElement('b');title.textContent=project.name;const next=document.createElement('p');next.textContent=project.next;text.append(title,next);const select=document.createElement('select');select.setAttribute('aria-label','Status for '+project.name);['Planned','In progress','Ready'].forEach(status=>{const option=document.createElement('option');option.value=status;option.textContent=status;select.append(option);});select.value=project.status;select.addEventListener('change',()=>{project.status=select.value;saveProjects();});const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove project '+project.name);remove.addEventListener('click',()=>{projects.splice(index,1);saveProjects();renderProjects();});row.append(text,select,remove);list.append(row);});}
  renderProjects();
  $('olaProjectForm').addEventListener('submit',event=>{event.preventDefault();const name=$('olaProjectName').value.trim(),next=$('olaProjectNext').value.trim();if(!name||!next)return;projects.push({name,next,status:'Planned'});saveProjects();renderProjects();event.target.reset();$('olaProjectName').focus();});
  $('villageOps').addEventListener('click',()=>{opsTrigger=document.activeElement;ops.hidden=false;document.body.classList.add('ola-room-open');window.olaSound.stop();$('olaOpsClose').focus();});
  function closeOps(){ops.hidden=true;document.body.classList.remove('ola-room-open');if(compact()){returnMenu=false;setMenu(true);menuTrigger=$('villageDirectoryToggle');}opsTrigger?.focus();}
  $('olaOpsClose').addEventListener('click',closeOps);document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!ops.hidden){event.preventDefault();closeOps();}});
  $('olaProjectExport').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({format:'OLA_HQ_LOCAL_PROJECTS_V1',projects},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='ola-hq-project-desk.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
})();
