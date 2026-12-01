import {filmDate} from './collection-data.js?v=20261125-worlds35';
const base=new URL('../',import.meta.url);
const marks={brain:'assets/review-header/brain-v97.webp',heart:'assets/review-header/heart-v97.webp',club:'assets/brand/la-ola-emblem-v2.webp'};
let listening=false;
export function scoreRole(label,total=false){if(total)return'club';const text=String(label).toLowerCase();return text.includes('brain')?'brain':text.includes('heart')?'heart':null;}
export function scoreLength(value){const match=String(value).trim().match(/^(?:\d+(?:\.\d+)?|[?—])/);return match?match[0].length:1;}
export function watchedHeaderLabel(film){const date=filmDate(film);if(!date?.verified)return null;if(date.value.length===4)return 'Watched in '+date.value;const value=new Date(date.value+(date.value.length===7?'-01T12:00:00Z':'T12:00:00Z'));return 'Watched '+new Intl.DateTimeFormat('en-US',{year:'numeric',month:'long',...(date.value.length===10?{day:'numeric'}:{}),timeZone:'UTC'}).format(value);}
export function renderReviewHeader(film){
 const article=document.querySelector('.film-layout'),heading=article?.querySelector('#review-details'),overview=article?.querySelector('#review-overview')||article?.querySelector('.film-art-column')?.nextElementSibling,ratings=article?.querySelector('.ratings');if(!film||!heading||!overview||!ratings||overview.dataset.reviewHeader===film.id)return;
 if(!document.querySelector('[data-review-header-style]')){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('assets/review-header.css?v=20261201-101',base);css.dataset.reviewHeaderStyle='';document.head.append(css);}
 overview.dataset.reviewHeader=film.id;overview.classList.add('cinema-review-header');
 for(const rating of ratings.querySelectorAll('.rating')){const label=rating.querySelector('dt'),value=rating.querySelector('dd'),role=scoreRole(label?.textContent,rating.classList.contains('total'));if(!role||!label||!value)continue;rating.dataset.scoreRole=role;rating.dataset.scoreLength=String(scoreLength(value.textContent));const mark=new Image();mark.src=new URL(marks[role],base).href;mark.alt='';mark.setAttribute('aria-hidden','true');mark.className='review-score-art';mark.width=role==='club'?1254:1312;mark.height=role==='club'?1254:1200;mark.draggable=false;const text=document.createElement('span');text.className='review-score-label';text.textContent=label.textContent;label.replaceChildren(mark,text);}
 // Reorder existing nodes, retaining the Club comparison button and its handlers.
 for(const role of['brain','heart','club']){const rating=ratings.querySelector('[data-score-role="'+role+'"]');if(rating)ratings.append(rating);}
 const row=heading.closest('.review-title-row');let watched=overview.querySelector('.watched-date');const date=filmDate(film),dateLabel=watchedHeaderLabel(film);if(!watched&&dateLabel){watched=document.createElement('p');watched.className='watched-date';const time=document.createElement('time');time.dateTime=date.value;time.textContent=dateLabel;watched.append(time);}if(row&&watched){const metadata=overview.querySelector('.film-detail-meta'),genres=overview.querySelector('.film-genres');(metadata||genres||row).after(watched);}
 heading.style.setProperty('--title-word-em',String(Math.max(1,...film.title.split(/\s+/).map(word=>word.length*.64))));heading.textContent=film.title;heading.dataset.titleSize=film.title.length<=12?'short':film.title.length<=26?'medium':film.title.length<=48?'long':'extended';
 delete heading.dataset.titleArt;delete heading.dataset.longTitle;
}
export function initReviewHeaders(){if(listening)return;listening=true;document.addEventListener('club-collection',event=>{const film=event.detail.films.find(f=>f.id===document.body.dataset.filmId);renderReviewHeader(film);});}
