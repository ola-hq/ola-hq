import {initArchiveBoard} from './archive-board.js?v=20261130-90';
const base=new URL('../',import.meta.url);
const filmScreenings={'cinema2025-56':'wicked','cinema2025-207':'weapons','cinema2025-212':'caught-stealing','cinema2025-232':'lurker','cinema2025-208':'relay','cinema2025-51':'y2k','cinema2025-202':'fantastic-four','cinema2025-206':'freakier-friday','cinema2025-209':'the-knife'};
export const screeningForFilm=id=>filmScreenings[id]||null;
let catalogPromise,dialog,video,opener;
const catalog=()=>catalogPromise||(catalogPromise=fetch(new URL('data/screenings.json?v=20261130-90',base)).then(r=>{if(!r.ok)throw Error('Screenings are unavailable');return r.json();}));
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
function ensureStyle(){if(document.querySelector('[data-screenings-style]'))return;const css=node('link');css.rel='stylesheet';css.href=new URL('assets/screenings.css?v=20261130-90',base);css.dataset.screeningsStyle='';document.head.append(css);}
function createPlayer(){
 dialog=node('dialog','screening-dialog');dialog.setAttribute('aria-labelledby','screening-title');
 const shell=node('div','screening-shell'),head=node('div','screening-player-header'),brand=node('p',null,'LA OLA · THE EXPERIMENTAL ARCHIVE'),close=node('button','screening-close','Close screening');close.type='button';close.addEventListener('click',()=>dialog.close());head.append(brand,close);
 const stage=node('div','screening-player-stage');video=node('video');video.controls=true;video.playsInline=true;video.preload='none';video.setAttribute('aria-label','Selected Club short');stage.append(video);
 const copy=node('div','screening-player-copy'),eyebrow=node('p','eyebrow'),title=node('h2');title.id='screening-title';const description=node('p'),notice=node('p','screening-notice'),link=node('a','button secondary');copy.append(eyebrow,title,description,notice,link);shell.append(head,stage,copy);dialog.append(shell);document.body.append(dialog);
 dialog.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();document.documentElement.style.overflow=dialog.dataset.oldOverflow||'';if(opener?.isConnected)opener.focus();});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
 video.addEventListener('error',()=>{notice.textContent='This clip could not load. You can still explore its written companion below.';});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();});
 return {eyebrow,title,description,notice,link};
}
let fields;
export async function openScreening(id,trigger=document.activeElement){
 ensureStyle();try{const data=await catalog(),item=data.items.find(x=>x.id===id);if(!item)return;opener=trigger;if(!dialog)fields=createPlayer();video.pause();fields.eyebrow.textContent=item.kind+' · '+item.durationLabel;fields.title.textContent=item.title;fields.description.textContent=item.description;fields.notice.textContent=data.notice;fields.link.href=new URL(item.companion,base);fields.link.textContent=item.companionLabel;video.poster=new URL(item.poster,base);video.src=new URL(item.src,base);video.setAttribute('aria-label',item.title+' — original archive clip');if(!dialog.open){dialog.dataset.oldOverflow=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';dialog.showModal();}video.play().catch(()=>{});
 }catch{location.assign(new URL('screenings/',base));}
}
export function initScreenings(){
 ensureStyle();initArchiveBoard();
 const dropdown=document.querySelector('.nav-dropdown');if(dropdown&&!dropdown.querySelector('[data-screenings-nav]')){const a=node('a',null,'Screenings');a.href=new URL('screenings/',base);a.dataset.screeningsNav='';if(location.pathname===a.pathname){a.setAttribute('aria-current','page');dropdown.closest('details').dataset.current='true';}dropdown.append(a);}
 document.addEventListener('click',e=>{const target=e.target.closest('[data-screening-id]');if(!target)return;e.preventDefault();openScreening(target.dataset.screeningId,target);});
 catalog().then(data=>{
  const current=document.body.dataset.filmId,item=data.items.find(x=>x.filmID===current&&x.kind==='Review edit');
  if(item){const host=document.querySelector('.film-art-column');if(host&&!host.querySelector('[data-film-screening]')){const block=node('aside','film-screening');block.dataset.filmScreening='';const label=node('p','eyebrow','From the archive'),title=node('h2',null,'This review, on screen.'),button=node('button','button secondary','Watch the original edit · '+item.durationLabel);button.type='button';button.dataset.screeningId=item.id;const note=node('p','screening-notice','An AI-assisted edit from our Blockbuster Wave beginnings.');block.append(label,title,button,note);host.append(block);}}
  for(const panel of document.querySelectorAll('[data-edition-panel]')){const matches=data.items.filter(x=>x.filmID&&x.kind==='Review edit'&&[...panel.querySelectorAll("a[href]")].some(a=>new URL(a.href).pathname===new URL(x.companion,base).pathname));if(!matches.length)continue;const block=node('div','edition-screenings');block.append(node('p','eyebrow','From this edition, on screen'));for(const x of matches){const a=node('button','button secondary','Watch '+x.title+' · '+x.durationLabel);a.type='button';a.dataset.screeningId=x.id;block.append(a);}panel.querySelector('.chapter-intro')?.after(block);}
 }).catch(()=>{});
}
