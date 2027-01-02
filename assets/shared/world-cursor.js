/* Native cursor family selection only. No pointer overlay, animation or storage. */
(function(root){'use strict';
 const v10Assets=['hq','hq-active','heart','heart-active','heart-key','polaroid','polaroid-active','cinema','cinema-active','note','note-active','note-key','trophy','trophy-active','wave','wave-active','key'].map(n=>'assets/shared/cursor-charms-v10/'+n+'.png');
 const v12Assets=v10Assets.map(p=>p.replace('cursor-charms-v10/','cursor-charms-v12/')).concat('assets/shared/cursor-charms-v12/trophy-key.png');
 const legacyAssets=v10Assets.concat(v12Assets);
 const assets=v12Assets.map(p=>p.replace('cursor-charms-v12/','cursor-charms-v13/')).concat('assets/shared/cursor-charms-v13/cinema-key.png');
 function familyForPath(path=''){
  const p=String(path).replace(/\\/g,'/').replace(/^(?:\.\/|\/)+/,'').split(/[?#]/)[0];
  if(/^la-ola-de-amor(?:\/|$)/.test(p))return 'heart';
  if(/^our-polaroid-(?:project|wave)(?:\/|$)/.test(p))return 'polaroid';
  if(/^(?:la-ola-cinema-club|blockbuster-wave)(?:\/|$)/.test(p))return 'cinema';
  if(p==='wave-26.html'||/^gdb-university(?:\/|$)/.test(p)||p==='gdb-wave.html')return 'music';
  if(/^collectibles(?:\/|$)/.test(p)||/^(?:fpl|football|arsenal)[^/]*\.html$/.test(p))return 'football';
  if(/^(?:willpwr|wu-wei|offbrand|capybara)-wave\.html$/.test(p))return 'calm';
  return 'hq';
 }
 function familyForWorlds(s){
  if(s.clubActive||s.clubVisible)return 'music';
  if(s.gardenVisible)return 'calm';
  if(s.hqVisible)return 'hq';
  if(s.roomVisible)return s.world==='calm'?'calm':'hq';
  // Village/Welcome deliberately ignore the previous room's data-world value.
  return 'hq';
 }
 function mount(doc,path,Observer=root.MutationObserver){
  const html=doc.documentElement,isWorlds=/^worlds-beta(?:\/|$)/.test(path);
  const visible=el=>!!el&&!el.hidden&&!el.closest('[hidden],.hidden,[aria-hidden="true"]');
  function paint(){
   const family=isWorlds?familyForWorlds({clubActive:html.classList.contains('club-active'),clubVisible:visible(doc.getElementById('club006')),gardenVisible:visible(doc.getElementById('gardenRoomOverlay')),hqVisible:visible(doc.getElementById('hqRoomOverlay')),roomVisible:visible(doc.getElementById('roomShell')),world:doc.getElementById('app')?.dataset.world}):familyForPath(path);
   if(html.getAttribute('data-ola-cursor-family')!==family)html.setAttribute('data-ola-cursor-family',family);
  }
  paint();let observer=null;
  if(isWorlds&&Observer){
   const watched=new WeakSet(),ids=['app','club006','gardenRoomOverlay','hqRoomOverlay','roomShell','mapShell','welcomeShell'];
   function watchRooms(){let added=false;for(const id of ids){const el=doc.getElementById(id);if(!el||watched.has(el))continue;watched.add(el);observer.observe(el,{attributes:true,attributeFilter:id==='app'?['hidden','class','aria-hidden','data-world']:id==='gardenRoomOverlay'?['hidden','class','aria-hidden','data-world','data-room']:['hidden','class','aria-hidden']});added=true}return added}
   observer=new Observer(records=>{let changed=false;for(const record of records){if(record.type==='childList'){if(watchRooms())changed=true}else changed=true}if(changed)paint()});
   observer.observe(html,{attributes:true,attributeFilter:['class']});watchRooms();
   // Club and working-room overlays are inserted later. Watch insertions only;
   // ordinary controls, canvases and animation styles do not trigger routing.
   observer.observe(doc.body||html,{childList:true,subtree:true});
  }
  return {refresh:paint,destroy(){observer?.disconnect()}};
 }
 const api=Object.freeze({assets,legacyAssets,familyForPath,familyForWorlds,mount});
 if(typeof module!=='undefined')module.exports=api;
 if(root.document){
  root.OLANativeCursor=api;
  const script=root.document.currentScript;
  if(script?.src){const base=new URL('../../',script.src),here=new URL(root.location.href);if(here.origin===base.origin&&here.pathname.startsWith(base.pathname))mount(root.document,decodeURI(here.pathname.slice(base.pathname.length)))}
 }
})(typeof window!=='undefined'?window:globalThis);
