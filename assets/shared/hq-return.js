/* Shared parent identity only: existing links retain their destinations and handlers. */
(function(root){'use strict';
 const MARK='assets/entrances/ola-hq-globe-only-header-20261007.webp';
 const DISPLAY_MARK='assets/brand/hq-approved-20261215/horizontal-cc708d747cc1.webp';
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
  const mark=doc.createElement('img');mark.className='ola-hq-return-mark';mark.src=new URL('../../'+DISPLAY_MARK,scriptURL).href;mark.alt='';mark.width=2526;mark.height=680;mark.setAttribute('aria-hidden','true');mark.addEventListener('error',()=>{mark.hidden=true;const fallback=doc.createElement('span');fallback.className='ola-hq-return-fallback';fallback.textContent='Home';a.append(fallback);},{once:true});
  a.setAttribute('data-ola-hq-return','branded');a.setAttribute('aria-label',label);a.replaceChildren(mark);return true;
 }
 // Only these existing public Polaroid entries share the five-action dock.
 function mobileNavigation(doc,scriptURL){
  try{const script=new URL(scriptURL),home=new URL('../../',script),page=new URL(doc.URL||doc.baseURI),path=page.pathname.slice(home.pathname.length);
   if(page.origin!==home.origin||!page.pathname.startsWith(home.pathname)||page.username||page.password||page.search||!/^our-polaroid-(?:project|wave)\/(?:index\.html|(?:favorites|events)\/(?:index\.html)?)?$/.test(path)||!doc.body||doc.body.getAttribute('data-ola-mobile-nav')==='off'||doc.querySelector('script[data-ola-mobile-nav-runtime],script[src*="assets/shared/mobile-world-nav.js"]'))return false;
   const version=script.searchParams.get('v');const asset=name=>{const u=new URL('assets/shared/mobile-world-nav.'+name,home);if(version)u.searchParams.set('v',version);return u.href;};
   const css=doc.createElement('link');css.rel='stylesheet';css.href=asset('css');css.setAttribute('data-ola-mobile-nav-style','');
   const js=doc.createElement('script');js.src=asset('js');js.defer=true;js.setAttribute('data-ola-mobile-nav-runtime','');js.dataset.olaNavRoot=home.href;js.dataset.olaNavPolaroid='true';doc.head.append(css,js);return true;
  }catch{return false;}
 }
 function mount(doc,scriptURL,Observer=root.MutationObserver){
  mobileNavigation(doc,scriptURL);
  const scan=node=>{if(node.nodeType!==1&&node!==doc)return;if(node.tagName==='A')decorate(node,doc,scriptURL);for(const a of node.querySelectorAll('a[href]'))decorate(a,doc,scriptURL);};
  scan(doc);
  if(doc.querySelector?.('[data-ola-world-top]'))for(const a of doc.querySelectorAll('header a[href]')){
   try{if(!a.hasAttribute('download')&&!a.closest(EXCLUDED)&&homeURL(new URL(a.getAttribute('href'),doc.baseURI).href,scriptURL))a.setAttribute('data-ola-duplicate-top-return','');}catch{}
  }
  const observer=Observer?new Observer(records=>{for(const r of records)for(const node of r.addedNodes)scan(node);}):null;
  observer?.observe(doc.body,{childList:true,subtree:true});return {destroy(){observer?.disconnect();}};
 }
 const api=Object.freeze({MARK,DISPLAY_MARK,homeURL,eligible,decorate,mobileNavigation,mount});if(typeof module!=='undefined')module.exports=api;
 const script=root.document?.currentScript;if(script?.src)mount(root.document,script.src);
})(typeof window!=='undefined'?window:globalThis);
