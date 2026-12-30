/* Same-origin app frame chrome ownership; never touches page data or destinations. */
(function(root){'use strict';
 const STYLE='html[data-ola-app-frame] [data-ola-app-parent-return]{display:none!important}';
 function isParentReturn(a,doc,home){
  try{if(a.tagName!=='A'||!a.hasAttribute('href')||a.hasAttribute('download')||a.closest('dialog,[role="dialog"],[data-ola-hq-return="off"]'))return false;const u=new URL(a.getAttribute('href'),doc.baseURI),h=new URL(home);return !u.username&&!u.password&&!u.search&&!u.hash&&u.origin===h.origin&&(u.pathname===h.pathname||u.pathname===h.pathname+'index.html')&&/\bOLA\s+HQ\b/i.test(a.getAttribute('aria-label')||a.textContent||'');}catch{return false;}
 }
 function canOwnDocument(value,home,world){
  try{const u=new URL(value),h=new URL(home);if(u.origin!==h.origin||u.username||u.password||u.search||!u.pathname.startsWith(h.pathname))return false;const path=u.pathname.slice(h.pathname.length);const routes={fpl:/^fpl-(?:wave|league-hq)\.html$/,wave26:/^wave-26(?:-gifts)?\.html$/,polaroid:/^our-polaroid-(?:project|wave)\/(?:index\.html|(?:favorites|events)\/(?:index\.html)?)?$/, 'la-ola':/^la-ola-de-amor\/(?:index\.html)?$/,collectibles:/^collectibles\/(?:index\.html)?$/, 'wu-wei':/^wu-wei-wave\.html$/,willpwr:/^willpwr-wave\.html$/,offbrand:/^offbrand-wave\.html$/,capybara:/^capybara-wave\.html$/};return Boolean(routes[world]?.test(path));}catch{return false;}
 }
 function install(doc,home,Observer=root.MutationObserver){
  if(!doc?.head||!doc.body)return null;
  const scan=()=>{for(const a of doc.querySelectorAll('header a[href],div.hq-return>a[href]'))if(isParentReturn(a,doc,home))a.setAttribute('data-ola-app-parent-return','owned');};
  doc.documentElement.setAttribute('data-ola-app-frame','owned');const style=doc.createElement('style');style.setAttribute('data-ola-app-frame-style','');style.textContent=STYLE;doc.head.append(style);scan();
  const observer=Observer?new Observer(scan):null;observer?.observe(doc.body,{childList:true,subtree:true});
  return{destroy(){observer?.disconnect();style.remove();doc.documentElement.removeAttribute('data-ola-app-frame');for(const a of doc.querySelectorAll('[data-ola-app-parent-return]'))a.removeAttribute('data-ola-app-parent-return');}};
 }
 const api=Object.freeze({isParentReturn,canOwnDocument,install});root.OLAAppFrameNavigation=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
