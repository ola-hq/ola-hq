/* A lazy, full-view entrance to the existing hidden cabin. No progress writes. */
(()=>{'use strict';
 const base=new URL('.',document.currentScript.src),origin=location.origin;
 let scene=null,frame=null,trigger=null,timer=0;
 const notify=open=>window.dispatchEvent(new CustomEvent('ola-passage-state',{detail:{open}}));
 function close(){
  if(!scene)return;clearTimeout(timer);const previous=trigger;
  scene.remove();scene=frame=trigger=null;
  document.documentElement.classList.remove('hq-passage-open');notify(false);
  if(previous?.isConnected)previous.focus({preventScroll:true});
 }
 function open(source){
  if(scene)return;trigger=source;scene=document.createElement('dialog');
  scene.className='hq-passage-shell';scene.setAttribute('aria-label','A passage between worlds');scene.setAttribute('data-analytics-ignore','');
  const exit=document.createElement('button');exit.type='button';exit.className='hq-passage-exit';exit.textContent='×';exit.setAttribute('aria-label','Return to sky');exit.addEventListener('click',close);
  const status=document.createElement('p');status.className='hq-passage-status';status.setAttribute('role','status');status.textContent='A passage between worlds…';
  frame=document.createElement('iframe');frame.title='The OLA vessel and its hidden rooms';frame.referrerPolicy='no-referrer';
  const url=new URL('labs/lore-preview/passage.html',base);url.searchParams.set('v','20261129-passage2');frame.src=url.href;
  frame.addEventListener('error',()=>{status.textContent='The passage could not open. Return to the sky and try again.'});
  scene.append(status,frame,exit);scene.addEventListener('cancel',e=>{e.preventDefault();close()});
  document.body.append(scene);document.documentElement.classList.add('hq-passage-open');notify(true);scene.showModal();
  timer=setTimeout(()=>{if(scene)status.textContent='The passage is taking a little longer. You can return to the sky and try again.'},15000);
 }
 window.addEventListener('message',e=>{
  if(!scene||e.origin!==origin||e.source!==frame.contentWindow)return;
  if(e.data?.type==='ola-passage-close')close();
  else if(e.data?.type==='ola-passage-ready'){clearTimeout(timer);scene.classList.add('is-ready');frame.focus();}
 });
 window.addEventListener('pagehide',close);
 window.OLAPassage=Object.freeze({open,close});
})();
