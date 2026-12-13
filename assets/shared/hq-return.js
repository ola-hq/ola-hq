/* Shared parent identity only: existing links retain their destinations and handlers. */
(function(root){'use strict';
 const MARK='assets/entrances/ola-hq-globe-only-header-20261007.webp';
 const DISPLAY_MARK='assets/brand/hq-approved-20261213/globe-emblem-6617f3280cee.webp';
 const EXCLUDED='dialog,[role="dialog"],[data-ola-hq-return="off"]';
 function homeURL(value,base){
  try{const u=new URL(value,base),homes=[new URL('../../',base),new URL('https://ola-hq.github.io/ola-hq/'),new URL('https://ola-hq.com/')];
   return !u.username&&!u.password&&!u.search&&!u.hash&&homes.some(h=>u.origin===h.origin&&(u.pathname===h.pathname||u.pathname===h.pathname+'index.html'));
  }catch{return false;}
 }
 function eligible(a,doc,scriptURL){
  if(!(a.tagName==='A'&&a.hasAttribute('href')&&!a.hasAttribute('download')&&!a.hasAttribute('data-ola-hq-return')&&!a.closest(EXCLUDED)&&
   /\bOLA\s+HQ\b/i.test(a.getAttribute('aria-label')||a.textContent||'')&&homeURL(new URL(a.getAttribute('href'),doc.baseURI).href,scriptURL)))return false;
  if(a.querySelector('img,svg,picture')){
   const art=a.querySelectorAll('img,svg,picture');
   if(art.length!==1||art[0].tagName!=='IMG'||new URL(art[0].getAttribute('src'),doc.baseURI).href!==new URL('../../'+MARK,scriptURL).href)return false;
  }
  return true;
 }
 function decorate(a,doc,scriptURL){
  let ok=false;try{ok=eligible(a,doc,scriptURL);}catch{}if(!ok)return false;
  const label=a.getAttribute('aria-label')||a.textContent.trim().replace(/\s+/g,' ');
  const mark=doc.createElement('img');mark.className='ola-hq-return-mark';mark.src=new URL('../../'+DISPLAY_MARK,scriptURL).href;mark.alt='';mark.width=24;mark.height=24;mark.setAttribute('aria-hidden','true');mark.addEventListener('error',()=>{mark.hidden=true;},{once:true});
  const name=doc.createElement('strong');name.className='ola-hq-return-wordmark';name.textContent='OLA HQ';name.setAttribute('aria-hidden','true');
  a.setAttribute('data-ola-hq-return','branded');a.setAttribute('aria-label',label);a.replaceChildren(mark,name);return true;
 }
 function mount(doc,scriptURL,Observer=root.MutationObserver){
  const scan=node=>{if(node.nodeType!==1&&node!==doc)return;if(node.tagName==='A')decorate(node,doc,scriptURL);for(const a of node.querySelectorAll('a[href]'))decorate(a,doc,scriptURL);};
  scan(doc);const observer=Observer?new Observer(records=>{for(const r of records)for(const node of r.addedNodes)scan(node);}):null;
  observer?.observe(doc.body,{childList:true,subtree:true});return {destroy(){observer?.disconnect();}};
 }
 const api=Object.freeze({MARK,DISPLAY_MARK,homeURL,eligible,decorate,mount});if(typeof module!=='undefined')module.exports=api;
 const script=root.document?.currentScript;if(script?.src)mount(root.document,script.src);
})(typeof window!=='undefined'?window:globalThis);
