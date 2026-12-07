import {documentRoot,canonicalDocumentURL} from './document-root.js?v=usability87';
import './film-room.js?v=usability87';
import './keepsake-visitors.js?v=visitors67';
const root=new URL('./',import.meta.url);const link=(path,label)=>{const a=document.createElement('a');a.href=new URL(path,documentRoot);a.textContent=label;return a;};
for(const nav of document.querySelectorAll('header nav,nav.opw-site-navigation')){nav.closest('header')?.classList.add('opw-shell-header');nav.setAttribute('aria-label','Our Polaroid Wave navigation');nav.replaceChildren(link('#portfolio','Portfolio'),link('events/','Events'));
 for(const[label,items]of [['Explore',[['evo/','EVO moments'],['films/','Films']]],['Our story',[['#opening','Watch the opening'],['#about','About Bri & Jon'],['#journal','Journal'],['#contact','Contact'],['https://www.instagram.com/ourpolaroidwave/','Instagram ↗']]]]){const details=document.createElement('details'),summary=document.createElement('summary'),menu=document.createElement('div');summary.textContent=label;menu.className='opw-nav-menu';for(const[path,text]of items)menu.append(link(path,text));details.append(summary,menu);nav.append(details);details.addEventListener('toggle',()=>{if(details.open)for(const other of nav.querySelectorAll('details'))if(other!==details)other.open=false;});}
 nav.append(link('favorites/','Favorites'));nav.addEventListener('click',event=>{if(event.target.closest('a'))for(const d of nav.querySelectorAll('details'))d.open=false;});
 nav.addEventListener('keydown',event=>{if(event.key==='Escape')for(const d of nav.querySelectorAll('details'))if(d.open){d.open=false;d.querySelector('summary').focus();}});
 document.addEventListener('click',event=>{if(!nav.contains(event.target))for(const d of nav.querySelectorAll('details'))d.open=false;});
 const mark=()=>{for(const a of nav.querySelectorAll('a')){const u=new URL(a.href);const active=u.pathname===location.pathname&&u.hash===location.hash;a.toggleAttribute('aria-current',active);if(active)a.setAttribute('aria-current','page');}};mark();window.addEventListener('hashchange',mark);
}


// Use the supplied identity assets without changing navigation or viewer behavior.
for(const brand of document.querySelectorAll('header.opw-shell-header a.brand,header.opw-shell-header a.og-brand')){
 brand.classList.add('opw-brand-link');const crest=document.createElement('img');crest.src=new URL('assets/brand16/header-open-art-64h.png',root).href;crest.alt='';crest.setAttribute('aria-hidden','true');crest.className='opw-brand-open-art';crest.width=45;crest.height=32;const image=document.createElement('img');image.src=new URL('assets/brand16/wordmark-white.svg',root).href;image.alt='Our Polaroid Wave';image.className='opw-brand-wordmark';image.width=640;brand.replaceChildren(crest,image);
}
for(const identity of document.querySelectorAll('footer > span')){
 if(!/^Our Polaroid Wave\s*[·•]/.test(identity.textContent.trim()))continue;
 const seal=link('#home','');seal.className='opw-brand-seal is-circle';
 const image=document.createElement('img');image.src=new URL('assets/brand16/circle-512.png',root).href;
 image.alt='Our Polaroid Wave';image.loading='lazy';image.decoding='async';image.width=180;image.height=180;
 seal.append(image);identity.replaceWith(seal);
}

for(const brand of document.querySelectorAll('header.opw-shell-header a.opw-brand-link'))brand.href=documentRoot.href;
document.addEventListener('click',event=>{
 const a=event.target.closest?.('a[href]');if(!a||a.hasAttribute('download'))return;
 const href=a.getAttribute('href');if(!href||href.startsWith('#'))return;
 const target=canonicalDocumentURL(a.href);
 // Only navigational documents qualify; extensions for images/modules/downloads retain their identity.
 if(target.pathname===documentRoot.pathname||target.pathname.startsWith(documentRoot.pathname)&&(/\/$|\.html$/.test(target.pathname)))a.href=target.href;
},{capture:true});
