/* Same-origin app frame chrome ownership; never touches page data or destinations. */
(function(root){'use strict';
 const CINEMA_TABS=/^la-ola-cinema-club\/(?:index\.html|(?:reviews|find-your-next-watch|recaps|about)\/(?:index\.html)?)?$/;
 const CINEMA_STYLE='la-ola-cinema-club/assets/app-frame-navigation.css?v=08db1cbbf41d';
 const STYLE='html[data-ola-app-frame] [data-ola-app-parent-return]{display:none!important}';
 function isParentReturn(a,doc,home){
  try{if(a.tagName!=='A'||!a.hasAttribute('href')||a.hasAttribute('download')||a.closest('dialog,[role="dialog"],[data-ola-hq-return="off"]'))return false;const u=new URL(a.getAttribute('href'),doc.baseURI),h=new URL(home);return !u.username&&!u.password&&!u.search&&!u.hash&&u.origin===h.origin&&(u.pathname===h.pathname||u.pathname===h.pathname+'index.html')&&/\bOLA\s+HQ\b/i.test(a.getAttribute('aria-label')||a.textContent||'');}catch{return false;}
 }
 function canOwnDocument(value,home,world){
  try{const u=new URL(value),h=new URL(home);if(u.origin!==h.origin||u.username||u.password||!u.pathname.startsWith(h.pathname))return false;const path=u.pathname.slice(h.pathname.length);if(world==='blockbuster')return CINEMA_TABS.test(path);if(u.search)return false;const routes={fpl:/^fpl-wave\.html$/,wave26:/^wave-26\.html$/,polaroid:/^our-polaroid-(?:project|wave)\/(?:index\.html|(?:favorites|events)\/(?:index\.html)?)?$/, 'la-ola':/^la-ola-de-amor\/(?:index\.html)?$/,collectibles:/^collectibles\/(?:index\.html)?$/};return Boolean(routes[world]?.test(path));}catch{return false;}
 }
 function install(doc,home,Observer=root.MutationObserver,world){
  if(!doc?.head||!doc.body)return null;
  const scan=()=>{for(const a of doc.querySelectorAll('header a[href],div.hq-return>a[href]'))if(isParentReturn(a,doc,home))a.setAttribute('data-ola-app-parent-return','owned');};
  doc.documentElement.setAttribute('data-ola-app-frame','owned');const style=doc.createElement('style');style.setAttribute('data-ola-app-frame-style','');style.textContent=STYLE;doc.head.append(style);
  let cinemaStyle=null;
  if(world==='blockbuster'&&canOwnDocument(doc.URL,home,world)){cinemaStyle=doc.createElement('link');cinemaStyle.rel='stylesheet';cinemaStyle.href=new URL(CINEMA_STYLE,home).href;cinemaStyle.setAttribute('data-ola-cinema-app-frame-style','');doc.head.append(cinemaStyle);}
  scan();
  const observer=Observer?new Observer(scan):null;observer?.observe(doc.body,{childList:true,subtree:true});
  return{destroy(){observer?.disconnect();style.remove();cinemaStyle?.remove();doc.documentElement.removeAttribute('data-ola-app-frame');for(const a of doc.querySelectorAll('[data-ola-app-parent-return]'))a.removeAttribute('data-ola-app-parent-return');}};
 }
 const api=Object.freeze({isParentReturn,canOwnDocument,install});root.OLAAppFrameNavigation=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
