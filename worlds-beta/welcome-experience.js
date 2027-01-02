/* Navigation is owned by the app; this layer provides entrance focus and a silent card disclosure. */
(()=>{
  const get=id=>document.getElementById(id);
  const artEntrance=get('welcomeArtEnter');let returnEntrance=get('exploreBtn'),enteringFromArt=false;
  for(const id of ['exploreBtn','exploreAgain'])get(id).addEventListener('click',()=>{returnEntrance=enteringFromArt?artEntrance:get(id);requestAnimationFrame(()=>get('mapTitle').focus({preventScroll:true}));});
  artEntrance.addEventListener('click',()=>{enteringFromArt=true;try{get('exploreBtn').click();}finally{enteringFromArt=false;}});
  for(const id of ['mapHome','homeNav'])get(id).addEventListener('click',()=>requestAnimationFrame(()=>{if(!get('welcomeShell').hidden)returnEntrance.focus({preventScroll:true});}));
  // Disclosure only: all station navigation remains in the existing Village handlers.
  const card=get('welcomeClubCard'),toggle=get('welcomeClubToggle'),stations=get('welcomeClubStations');
  const hover=matchMedia('(hover: hover) and (pointer: fine)');
  let input='keyboard',pinned=false,hovered=false,focused=false,suppressed=false;
  function paintStations(){const open=!suppressed&&(pinned||hovered||focused);stations.hidden=!open;toggle.setAttribute('aria-expanded',String(open));}
  document.addEventListener('pointerdown',event=>{input=event.pointerType==='mouse'?'pointer':'touch';},true);
  document.addEventListener('keydown',()=>{input='keyboard';},true);
  card.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'&&hover.matches){hovered=true;suppressed=false;paintStations();}});
  card.addEventListener('pointerleave',()=>{hovered=false;if(!focused)suppressed=false;paintStations();});
  card.addEventListener('focusin',()=>{if(input!=='touch'){focused=true;suppressed=false;paintStations();}});
  card.addEventListener('focusout',event=>{if(!card.contains(event.relatedTarget)){focused=false;if(!hovered)suppressed=false;paintStations();}});
  toggle.addEventListener('click',()=>{pinned=stations.hidden;suppressed=!pinned;paintStations();});
  card.addEventListener('keydown',event=>{if(event.key==='Escape'&&!stations.hidden){event.preventDefault();toggle.focus({preventScroll:true});pinned=false;suppressed=true;paintStations();}});
  card.addEventListener('click',event=>{if(event.target.closest('[data-enter],[data-club-station]')){pinned=hovered=focused=false;suppressed=true;paintStations();}});
  const image=document.querySelector('.welcome-picture img');
  const fallback=()=>{image.hidden=true;document.querySelector('.welcome-study-label').hidden=true;document.querySelector('.welcome-picture-sky').textContent='THE VILLAGE IS READY WHEN YOU ARE';};
  image.addEventListener('error',fallback);
  if(image.complete&&!image.naturalWidth)fallback();
})();
