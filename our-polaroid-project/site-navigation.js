import './film-room.js?v=keepsakes16';
import './keepsake-visitors.js?v=visitors67';
const root=new URL('./',import.meta.url);const link=(path,label)=>{const a=document.createElement('a');a.href=new URL(path,root);a.textContent=label;return a;};
for(const nav of document.querySelectorAll('header nav,nav.opw-site-navigation')){nav.closest('header')?.classList.add('opw-shell-header');nav.setAttribute('aria-label','Our Polaroid Wave navigation');nav.replaceChildren(link('#portfolio','Portfolio'),link('events/','Events'));
 for(const[label,items]of [['Explore',[['evo/','EVO moments'],['films/','Films']]],['Our story',[['#about','About Bri & John'],['#journal','Journal'],['#contact','Contact'],['https://www.instagram.com/ourpolaroidwave/','Instagram ↗']]]]){const details=document.createElement('details'),summary=document.createElement('summary'),menu=document.createElement('div');summary.textContent=label;menu.className='opw-nav-menu';for(const[path,text]of items)menu.append(link(path,text));details.append(summary,menu);nav.append(details);details.addEventListener('toggle',()=>{if(details.open)for(const other of nav.querySelectorAll('details'))if(other!==details)other.open=false;});}
 nav.append(link('favorites/','Favorites'));nav.addEventListener('click',event=>{if(event.target.closest('a'))for(const d of nav.querySelectorAll('details'))d.open=false;});
 nav.addEventListener('keydown',event=>{if(event.key==='Escape')for(const d of nav.querySelectorAll('details'))if(d.open){d.open=false;d.querySelector('summary').focus();}});
 document.addEventListener('click',event=>{if(!nav.contains(event.target))for(const d of nav.querySelectorAll('details'))d.open=false;});
 const mark=()=>{for(const a of nav.querySelectorAll('a')){const u=new URL(a.href);const active=u.pathname===location.pathname&&u.hash===location.hash;a.toggleAttribute('aria-current',active);if(active)a.setAttribute('aria-current','page');}};mark();window.addEventListener('hashchange',mark);
}

for(const header of document.querySelectorAll('header.opw-shell-header')){const brand=header.querySelector('.brand,.og-brand')||header.querySelector('a');if(brand&&!brand.querySelector('.opw-brand-credit')){const credit=document.createElement('small');credit.className='opw-brand-credit';credit.textContent='Brianna & Jonathan';brand.append(credit);}}
