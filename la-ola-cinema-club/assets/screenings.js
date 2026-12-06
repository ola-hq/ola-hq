import {initArchiveBoard} from './archive-board.js?v=20261130-92';
const base=new URL('../',import.meta.url);
const filmScreenings={'cinema2025-56':'wicked','cinema2025-207':'weapons','cinema2025-212':'caught-stealing','cinema2025-232':'lurker','cinema2025-208':'relay','cinema2025-51':'y2k','cinema2025-202':'fantastic-four','cinema2025-206':'freakier-friday','cinema2025-209':'the-knife'};
export const screeningForFilm=id=>filmScreenings[id]||null;
let catalogPromise,introductionPromise,playerPromise,openRequest=0;
const catalog=()=>catalogPromise||(catalogPromise=fetch(new URL('data/screenings.json?v=20261205-131',base)).then(r=>{if(!r.ok)throw Error('Screenings are unavailable');return r.json();}));
const introduction=()=>introductionPromise||(introductionPromise=fetch(new URL('data/club-introduction.json?v=20261206-134',base),{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Introduction is unavailable');return r.json();}).catch(error=>{introductionPromise=null;throw error;}));
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
function ensureStyle(){if(document.querySelector('[data-screenings-style]'))return;const css=node('link');css.rel='stylesheet';css.href=new URL('assets/screenings.css?v=20261201-98',base);css.dataset.screeningsStyle='';document.head.append(css);}
export async function openScreening(id,trigger=document.activeElement){
 ensureStyle();const request=++openRequest;try{const data=await(id==='club-introduction'?introduction():catalog());const ordered=Object.values(data.programme).flat().map(id=>data.items.find(x=>x.id===id)).filter(Boolean),index=ordered.findIndex(x=>x.id===id);if(index<0)return;
 const player=await(playerPromise||(playerPromise=import('./cinema-screening-viewer.js?v=20261202-106').then(({CinemaScreeningViewer})=>new CinemaScreeningViewer())));if(request!==openRequest)return;
 player.openArchive(ordered.map(item=>({...item,src:new URL(item.poster,base).href,mediaSrc:new URL(item.src,base).href,companionURL:new URL(item.companion,base).href})),index,trigger);
 }catch{location.assign(new URL(id==='club-introduction'?'about/#club-introduction':'screenings/',base));}
}
function mountFilmArchive(data){
 const current=document.body.dataset.filmId,item=data.items.find(x=>x.filmID===current&&x.kind==='Review edit');
 const column=document.querySelector('.film-art-column'),host=column?.nextElementSibling;
 if(!item||!host)return;const existing=host.querySelector('[data-film-screening]');if(existing){host.append(existing);return;}
 const block=node('aside','film-screening');block.dataset.filmScreening=item.id;
 const label=node('p','eyebrow','From the archive'),title=node('h2',null,'One more thing before you go.'),button=node('button','button secondary','Watch the original edit · '+item.durationLabel);
 button.type='button';button.dataset.screeningId=item.id;
 const note=node('p','screening-notice','An AI-assisted edit from our La Ola Cinema Club beginnings.');
 block.append(label,title,note,button);host.append(block);
}
export function initScreenings(){
 ensureStyle();initArchiveBoard();
 document.addEventListener('club-collection',()=>catalog().then(mountFilmArchive).catch(()=>{}));
 const dropdown=document.querySelector('.nav-dropdown');if(dropdown&&!dropdown.querySelector('[data-screenings-nav]')){const a=node('a',null,'Screenings');a.href=new URL('screenings/',base);a.dataset.screeningsNav='';if(location.pathname===a.pathname){a.setAttribute('aria-current','page');dropdown.closest('details').dataset.current='true';}dropdown.append(a);}
 document.addEventListener('click',e=>{const target=e.target.closest('[data-screening-id]');if(!target)return;e.preventDefault();openScreening(target.dataset.screeningId,target);});
 catalog().then(data=>{
  mountFilmArchive(data);
  for(const panel of document.querySelectorAll('[data-edition-panel]')){const matches=data.items.filter(x=>x.filmID&&x.kind==='Review edit'&&[...panel.querySelectorAll("a[href]")].some(a=>new URL(a.href).pathname===new URL(x.companion,base).pathname));if(!matches.length)continue;const block=node('div','edition-screenings');block.append(node('p','eyebrow','From this edition, on screen'));for(const x of matches){const a=node('button','button secondary','Watch '+x.title+' · '+x.durationLabel);a.type='button';a.dataset.screeningId=x.id;block.append(a);}panel.querySelector('.chapter-intro')?.after(block);}
 }).catch(()=>{});
}
