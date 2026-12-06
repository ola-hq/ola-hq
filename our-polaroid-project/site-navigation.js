import './film-room.js?v=opening70';
import './keepsake-visitors.js?v=visitors67';
const root=new URL('./',import.meta.url);const link=(path,label)=>{const a=document.createElement('a');a.href=new URL(path,root);a.textContent=label;return a;};
for(const nav of document.querySelectorAll('header nav,nav.opw-site-navigation')){nav.closest('header')?.classList.add('opw-shell-header');nav.setAttribute('aria-label','Our Polaroid Wave navigation');nav.replaceChildren(link('#portfolio','Portfolio'),link('events/','Events'));
 for(const[label,items]of [['Explore',[['evo/','EVO moments'],['films/','Films']]],['Our story',[['#opening','Watch the opening'],['#about','About Bri & Jon'],['#journal','Journal'],['#contact','Contact'],['https://www.instagram.com/ourpolaroidwave/','Instagram ↗']]]]){const details=document.createElement('details'),summary=document.createElement('summary'),menu=document.createElement('div');summary.textContent=label;menu.className='opw-nav-menu';for(const[path,text]of items)menu.append(link(path,text));details.append(summary,menu);nav.append(details);details.addEventListener('toggle',()=>{if(details.open)for(const other of nav.querySelectorAll('details'))if(other!==details)other.open=false;});}
 nav.append(link('favorites/','Favorites'));nav.addEventListener('click',event=>{if(event.target.closest('a'))for(const d of nav.querySelectorAll('details'))d.open=false;});
 nav.addEventListener('keydown',event=>{if(event.key==='Escape')for(const d of nav.querySelectorAll('details'))if(d.open){d.open=false;d.querySelector('summary').focus();}});
 document.addEventListener('click',event=>{if(!nav.contains(event.target))for(const d of nav.querySelectorAll('details'))d.open=false;});
 const mark=()=>{for(const a of nav.querySelectorAll('a')){const u=new URL(a.href);const active=u.pathname===location.pathname&&u.hash===location.hash;a.toggleAttribute('aria-current',active);if(active)a.setAttribute('aria-current','page');}};mark();window.addEventListener('hashchange',mark);
}


// Use the supplied identity assets without changing navigation or viewer behavior.
for(const brand of document.querySelectorAll('header.opw-shell-header a.brand,header.opw-shell-header a.og-brand')){
 brand.classList.add('opw-brand-link');const crest=document.createElement('img');crest.src=new URL('assets/brand16/crest-512.png',root).href;crest.alt='';crest.setAttribute('aria-hidden','true');crest.className='opw-brand-crest';crest.width=96;crest.height=96;const image=document.createElement('img');image.src=new URL('assets/brand16/wordmark.svg',root).href;image.alt='Our Polaroid Wave';image.className='opw-brand-wordmark';image.width=640;brand.replaceChildren(crest,image);
}
const footerArt=[];
for(const identity of document.querySelectorAll('footer > span')){
 if(!/^Our Polaroid Wave\s*[·•]/.test(identity.textContent.trim()))continue;
 const seal=link('#home','');seal.className='opw-brand-seal';
 const picture=document.createElement('picture'),narrow=document.createElement('source'),image=document.createElement('img');
 narrow.media='(max-width:700px)';narrow.srcset=new URL('assets/brand16/footer-stacked.svg',root).href;
 image.alt='Our Polaroid Wave';image.loading='lazy';image.decoding='async';picture.append(narrow,image);seal.append(picture);identity.replaceWith(seal);footerArt.push({seal,image});
}
function placeFooterArt(){
 const page=new URL(location.href),main=page.pathname===root.pathname||page.pathname===root.pathname+'index.html';
 const stacked=main&&page.hash&& !['#home','#opening','#contact'].includes(page.hash)||!main&&!page.pathname.includes('/films/');
 for(const {seal,image}of footerArt){
  const name=stacked?'footer-stacked.svg':'footer-horizontal.png';image.src=new URL('assets/brand16/'+name,root).href;
  image.width=stacked?360:640;image.height=stacked?410:200;seal.classList.remove('is-stacked','is-horizontal');seal.classList.add(stacked?'is-stacked':'is-horizontal');
 }
}
placeFooterArt();window.addEventListener('hashchange',placeFooterArt);
