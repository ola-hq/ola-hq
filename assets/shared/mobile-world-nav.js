/* Local navigation state only. No storage, media controls, requests or route rewriting. */
(function(root){'use strict';
 function isTextEntry(el){if(!el)return false;if(el.isContentEditable)return true;const tag=el.tagName;return tag==='TEXTAREA'||tag==='SELECT'||tag==='INPUT'&&/^(text|search|email|url|tel|password|number|date|time|month|week|datetime-local)$/.test(el.type||'text');}
 function activeLink(href,location,prefix=''){
  try{const u=new URL(href,location.href),v=new URL(location.href);if(u.origin!==v.origin||u.pathname!==v.pathname)return false;return u.hash?v.hash===u.hash||Boolean(prefix&&v.hash.startsWith(prefix)):!v.hash;}catch{return false;}
 }
 function sync(doc,location){
  if(!doc.body?.hasAttribute('data-ola-mobile-world'))return;
  const modal=Boolean(doc.querySelector('dialog[open],[role="dialog"][aria-modal="true"]:not([hidden]):not([aria-hidden="true"])')),editing=isTextEntry(doc.activeElement);
  doc.body.toggleAttribute('data-ola-world-dialog-open',modal);doc.body.toggleAttribute('data-ola-world-editing',editing);
  const view=doc.querySelector('.view.active')?.id;
  for(const nav of doc.querySelectorAll('.ola-world-mobile-nav,.collectibles-mobile-nav')){
   if(nav.classList.contains('ola-world-mobile-nav')){if(nav.hidden!==(modal||editing))nav.hidden=modal||editing;
    for(const a of nav.querySelectorAll('a[href],button[data-open]')){const active=a.tagName==='BUTTON'?a.dataset.open===view:activeLink(a.getAttribute('href'),location,a.getAttribute('data-ola-nav-prefix')||'');if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
   }
  }
 }
 function ensurePolaroidDock(doc,home){
  if(!doc?.body||doc.body.getAttribute('data-ola-mobile-nav')==='off'||doc.querySelector('.ola-world-mobile-nav,.collectibles-mobile-nav'))return false;
  const page=new URL(doc.URL||doc.baseURI),rootURL=new URL(home),relative=page.pathname.startsWith(rootURL.pathname)?page.pathname.slice(rootURL.pathname.length):'',family=/^our-polaroid-(?:project|wave)\//.exec(relative)?.[0];if(!family)return false;const base=new URL(family,rootURL);
  if(page.origin!==base.origin||page.username||page.password||page.search||![base.pathname,base.pathname+'index.html',base.pathname+'favorites/',base.pathname+'favorites/index.html',base.pathname+'events/',base.pathname+'events/index.html'].includes(page.pathname))return false;
  const nav=doc.createElement('nav');nav.className='ola-world-mobile-nav';nav.setAttribute('aria-label','Polaroid navigation');nav.style.setProperty('--ola-world-nav-count','5');
  for(const [title,href]of [['Home','#home'],['Portfolio','#portfolio'],['Favorites','favorites/'],['Events','events/'],['About','#about']]){const a=doc.createElement('a');a.href=new URL(href,base).href;a.textContent=title;nav.append(a);}
  doc.body.setAttribute('data-ola-mobile-world','polaroid');doc.body.append(nav);return true;
 }
 function mount(doc=root.document,location=root.location){
  if(!doc?.body?.hasAttribute('data-ola-mobile-world')||doc.documentElement.hasAttribute('data-ola-mobile-nav-mounted'))return null;doc.documentElement.setAttribute('data-ola-mobile-nav-mounted','');const update=()=>sync(doc,location);update();doc.addEventListener('focusin',update);const focusOut=()=>queueMicrotask(update);doc.addEventListener('focusout',focusOut);root.addEventListener('hashchange',update);
  const onKey=event=>{const nav=event.target.closest?.('.ola-world-mobile-nav,.collectibles-mobile-nav');if(!nav||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;const links=[...nav.querySelectorAll('a[href],button:not([disabled])')],i=links.indexOf(doc.activeElement);if(i<0)return;const next=event.key==='Home'?0:event.key==='End'?links.length-1:(i+(event.key==='ArrowRight'?1:-1)+links.length)%links.length;event.preventDefault();links[next]?.focus();};doc.addEventListener('keydown',onKey);
  const observer=root.MutationObserver?new root.MutationObserver(update):null;observer?.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','open','hidden','aria-hidden','aria-modal']});return{destroy(){doc.documentElement.removeAttribute('data-ola-mobile-nav-mounted');observer?.disconnect();doc.removeEventListener('focusin',update);doc.removeEventListener('focusout',focusOut);doc.removeEventListener('keydown',onKey);root.removeEventListener('hashchange',update);}};
 }
 const api=Object.freeze({isTextEntry,activeLink,sync,ensurePolaroidDock,mount});root.OLAMobileWorldNav=api;if(typeof module!=='undefined')module.exports=api;if(root.document){const script=root.document.currentScript;const start=()=>{if(script?.dataset.olaNavPolaroid==='true')ensurePolaroidDock(root.document,script.dataset.olaNavRoot);mount();};if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',start,{once:true});else start();}
})(typeof window!=='undefined'?window:globalThis);
