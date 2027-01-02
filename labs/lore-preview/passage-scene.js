/* Production cabin reuses the reviewed artwork, regions and camera behavior. No orbit writes. */
(()=>{'use strict';
const C=window.OLALoreCore,motion=matchMedia('(prefers-reduced-motion: reduce)'),$=s=>document.querySelector(s);
const cabin=$('#cabin'),secret=$('#secret-room'),cabinScene=$('#cabin-scene'),secretImage=$('#secret-image'),secretTitle=$('#secret-title'),secretText=$('#secret-text'),worldDialog=$('#world-visit');
let toastTimer=0,visitRevision=0,worldTrigger=null,visit=null,visitAbort=null,visitTimer=0;
const greeted=new Set();
function toast(text,color='#cde9de'){const el=$('#return-greeting');clearTimeout(toastTimer);el.style.setProperty('--greeting-color',color);el.textContent=text;el.classList.add('is-visible');toastTimer=setTimeout(()=>el.classList.remove('is-visible'),6500)}
function openDialog(dialog){document.documentElement.classList.add('scene-open');dialog.showModal()}
function leave(){if(parent!==window)parent.postMessage({type:'ola-passage-close'},location.origin);else location.href=new URL('../../',location.href).href}
let revealTimer=0,sceneRevision=0,artPromise=null,artReady=false;
const artFiles=['assets/cabin-passage.jpg','assets/secret-rooms-passage.jpg'];
function loadImage(src){return new Promise((resolve,reject)=>{
 const image=new Image();let done=false;
 const finish=error=>{if(done)return;done=true;clearTimeout(timer);image.onload=image.onerror=null;error?reject(error):resolve(image)};
 const timer=setTimeout(()=>finish(new Error('Image load timed out')),12000);
 image.onload=()=>{if(image.decode)image.decode().then(()=>finish(),()=>finish());else finish()};
 image.onerror=()=>finish(new Error('Image did not load'));image.src=src;
})}
function prepareArt(){
 if(artReady)return Promise.resolve(true);
 if(!artPromise)artPromise=Promise.all(artFiles.map(loadImage)).then(()=>{artReady=true;return true}).catch(()=>{artPromise=null;return false});
 return artPromise;
}
let subtitleTimer=0,lastSecret='chair';
function subtitle(title,text=''){
 clearTimeout(subtitleTimer);secretTitle.textContent=title;secretText.textContent=text;
 cabin.classList.remove('has-subtitle');void secretTitle.offsetWidth;cabin.classList.add('has-subtitle');
 subtitleTimer=setTimeout(()=>cabin.classList.remove('has-subtitle'),4200);
}
function layoutCabin(focus){
 const stack=$('.scene-stack'),w=stack.clientWidth,h=stack.clientHeight;if(!w||!h)return;
 const board=$('.cabin-artboard'),fit=C.fitPanorama(w,h,focus??.36);
 board.style.width=fit.width+'px';board.style.height=fit.height+'px';board.style.top=fit.top+'px';
 if(typeof focus==='number')cabinScene.scrollTo({left:fit.scroll,behavior:motion.matches?'auto':'smooth'});
}

function sceneStatus(text){$('#scene-load-status').textContent=text}
function closeScene(){
 sceneRevision++;clearTimeout(revealTimer);secret.hidden=true;cabinScene.hidden=false;
 cabin.classList.remove('is-revealing');cabinScene.classList.remove('is-returning');
 void cabinScene.offsetWidth;cabinScene.classList.add('is-returning');
 $('#back-to-cabin').hidden=true;cabin.scrollTop=0;sceneStatus('');cabin.classList.remove('has-subtitle');layoutCabin({chair:.36,bar:.08,window:.75}[lastSecret]);
}
async function openCabin(){
 closeScene();if(!cabin.open)openDialog(cabin);layoutCabin({chair:.36,bar:.08,window:.75}[lastSecret]);
 const revision=sceneRevision;sceneStatus(artReady?'':'Preparing the cabin…');
 const ready=await prepareArt();if(revision!==sceneRevision||!cabin.open)return;
 sceneStatus(ready?'':'The cabin artwork could not load. Return to the sky and try again.');if(ready)subtitle('Every world leaves a little of itself behind.','Swipe or drag to explore. Select an object to look closer.');
}

function openStar(){if(cabin.open){subtitle('26','Some numbers keep bringing us home.');$('#map-star').classList.add('is-noticed');setTimeout(()=>$('#map-star').classList.remove('is-noticed'),2200)}else toast('26 — Some numbers keep bringing us home.','#d6eee5')}

async function showSecret(key){
 const data={
 chair:{cell:0,origin:'36% 48%',title:'A moment, still travelling.',text:'',world:'polaroid'},
 bar:{cell:1,origin:'8% 45%',title:'Some songs travel with us.',text:'',world:'wave26'},
 window:{cell:2,origin:'75% 23%',title:'A route still being drawn.',text:'',world:'simulation'}
 }[key];
 if(!data)return false;
 const revision=++sceneRevision;clearTimeout(revealTimer);sceneStatus(artReady?'':'Opening the hidden room…');
 const ready=await prepareArt();if(revision!==sceneRevision||!cabin.open)return false;
 if(!ready){sceneStatus('The hidden room could not load. Tap the object to try again.');return false}
 sceneStatus('');lastSecret=key;layoutCabin({chair:.36,bar:.08,window:.75}[key]);await new Promise(resolve=>setTimeout(resolve,motion.matches?0:340));if(revision!==sceneRevision||!cabin.open)return false;cabin.scrollTop=0;cabinScene.hidden=false;secret.hidden=false;secret.scrollLeft=(Math.max($('.scene-stack').clientWidth,$('.scene-stack').clientHeight)-$('.scene-stack').clientWidth)/2;
 $('#back-to-cabin').hidden=false;secretImage.dataset.cell=data.cell;secretImage.setAttribute('aria-label',key==='chair'?'A secret pool deck inside the vessel':key==='bar'?'A hidden vinyl listening room':'The celestial navigation room');
 subtitle(data.title,data.text);$('#follow-current').dataset.world=data.world;$('#follow-current').setAttribute('aria-label',key==='chair'?'Follow the photograph to Our Polaroid Wave':key==='bar'?'Follow the record to Wave26':'Follow the celestial route to Simulation Wave');$('#map-star').hidden=key!=='window';
 cabin.classList.remove('is-revealing');void secret.offsetWidth;cabin.classList.add('is-revealing');
 $('#back-to-cabin').focus({preventScroll:true});
 revealTimer=setTimeout(()=>{if(revision!==sceneRevision)return;cabinScene.hidden=true;cabin.classList.remove('is-revealing')},motion.matches?0:1050);
 return true;
}

function installPan(view){
 let dragStart=null,suppressClick=false;
 view.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')dragStart={x:e.clientX,scroll:view.scrollLeft,id:e.pointerId,moved:false}});
 view.addEventListener('pointermove',e=>{if(!dragStart||e.pointerId!==dragStart.id)return;const dx=e.clientX-dragStart.x;if(Math.abs(dx)>5&&!dragStart.moved){dragStart.moved=true;view.setPointerCapture(e.pointerId)}if(dragStart.moved){e.preventDefault();view.scrollLeft=dragStart.scroll-dx}});
 const end=()=>{if(dragStart?.moved){suppressClick=true;setTimeout(()=>suppressClick=false,100)}dragStart=null};
 view.addEventListener('pointerup',end);view.addEventListener('pointercancel',end);
 view.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopImmediatePropagation()}},true);
}
installPan(cabinScene);installPan(secret);

function endWorld(){
 const completed=visit;visit=null;visitRevision++;visitAbort?.abort();clearTimeout(visitTimer);$('#world-frame-slot').replaceChildren();
 if(!cabin.open)cabin.showModal();(worldTrigger?.isConnected?worldTrigger:$('#back-to-cabin')).focus({preventScroll:true});
 if(completed?.verified&&performance.now()-completed.at>=1000&&!greeted.has(completed.key)){greeted.add(completed.key);const w=C.worlds[completed.key];toast(w.greeting,w.color)}
}
function visitWorld(key,source){
 const world=C.worlds[key];if(!Object.hasOwn(C.worlds,key))return;worldTrigger=source;const revision=++visitRevision,url=new URL('../..'+world.path.replace('/ola-hq',''),location.href).href;
 visitAbort?.abort();clearTimeout(visitTimer);visit={key,at:performance.now(),verified:false,loaded:false,confirmed:false};
 $('#world-heading').textContent=world.name;$('#world-status').textContent='Opening this world…';$('#world-open').href=url;
 const frame=document.createElement('iframe');frame.title=world.name;frame.referrerPolicy='no-referrer';frame.setAttribute('allow','web-share');frame.src=url;
 frame.addEventListener('load',()=>{if(visitRevision!==revision)return;let verified=false;try{const page=frame.contentWindow.location;verified=page.origin===location.origin&&page.pathname===new URL(url).pathname&&!!frame.contentDocument.body}catch{}
 if(visit){visit.loaded=verified;visit.verified=visit.loaded&&visit.confirmed}
 $('#world-status').textContent=verified?'Your world is open. Return when you are ready.':'You can open this world separately.';
 },{once:true});
 $('#world-frame-slot').replaceChildren(frame);cabin.close();openDialog(worldDialog);
 const abort=new AbortController();visitAbort=abort;visitTimer=setTimeout(()=>abort.abort(),8000);
 fetch(url,{method:'HEAD',credentials:'omit',signal:abort.signal}).then(response=>{
  if(visitRevision!==revision||!visit)return;
  visit.confirmed=response.ok&&response.url===url;visit.verified=visit.loaded&&visit.confirmed;
 }).catch(()=>{}).finally(()=>{if(visitRevision===revision)clearTimeout(visitTimer)});
}
document.querySelectorAll('[data-secret]').forEach(b=>b.addEventListener('click',()=>showSecret(b.dataset.secret)));
$('#follow-current').addEventListener('click',e=>visitWorld(e.currentTarget.dataset.world,e.currentTarget));
$('#map-star').addEventListener('click',openStar);
$('#back-to-cabin').addEventListener('click',()=>{closeScene();$('#'+lastSecret).focus({preventScroll:true})});
document.querySelector('[data-close="cabin"]').addEventListener('click',leave);
document.querySelector('[data-close="world-visit"]').addEventListener('click',()=>worldDialog.close());
worldDialog.addEventListener('close',endWorld);
cabin.addEventListener('cancel',e=>{e.preventDefault();if(!secret.hidden){closeScene();$('#'+lastSecret).focus({preventScroll:true})}else leave()});
addEventListener('resize',()=>layoutCabin());
if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>layoutCabin()).observe($('.scene-stack'));
addEventListener('pagehide',()=>{sceneRevision++;visitRevision++;visitAbort?.abort();clearTimeout(visitTimer);clearTimeout(revealTimer);clearTimeout(subtitleTimer);clearTimeout(toastTimer)});
openCabin().then(()=>{if(parent!==window)parent.postMessage({type:'ola-passage-ready'},location.origin)});
})();
