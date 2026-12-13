import {filmDate} from './collection-data.js?v=20261125-worlds35';

const base = new URL('../', import.meta.url);
const review = slug => new URL('films/'+slug+'/?details=1', base);
const elf = review('elf-cinema2025-284');
const kid = review('club-kid-club-club-kid');
export const mascotTiming = Object.freeze({first:5000, visible:40000, quiet:20000, interval:60000});
// Keep a visible stretch at both ends so adjacent quiet windows cannot merge.
export const mascotBreakOffset = random => 8000+Math.floor(random*24000);
const elfTitle = 'Elf 35mm matinee';
const elfLine = 'One of our Christmas picks is back on the big screen.';
const shows = [
  ['Saturday, December 12 · 2:00 p.m.', 'https://ticketing.uswest.veezi.com/purchase/5156?siteToken=fmtswb0qqbym3de6c4bbsqj89m', Date.parse('2026-12-12T22:00:00Z')],
  ['Sunday, December 13 · 2:00 p.m.', 'https://ticketing.uswest.veezi.com/purchase/5157?siteToken=fmtswb0qqbym3de6c4bbsqj89m', Date.parse('2026-12-13T22:00:00Z')]
];
const duneShowtime = Date.parse('2026-12-21T03:00:00Z');
const duneTitle = 'Dune: Part Three in IMAX 70mm';
const duneTickets = 'https://www.fandango.com/regal-edwards-ontario-palace-aaedm/theater-page?date=2026-12-20&format=IMAX+70MM';
export const hasUpcomingDuneShow = now => now < duneShowtime;
export const upcomingElfShows = now => shows.filter(([, , time]) => now < time);
export function viewingReels(records) {
  return records.filter(f => f.review && /^[a-z0-9-]+$/.test(f.slug ?? '') &&
    f.reviewPublication?.status === 'owner-authorized-website' && filmDate(f)?.verified &&
    filmDate(f).value.length === 10)
    .sort((a,b) => filmDate(b).value.localeCompare(filmDate(a).value) || (b.order??0)-(a.order??0));
}
function node(tag, content = '') {
  const n = document.createElement(tag);
  n.textContent = content;
  return n;
}
function button(text, onClick) {
  const b = node('button',text);
  b.type='button';
  b.onclick=onClick;
  return b;
}
function link(text, href) {
  const a = node('a',text);
  a.href=href;
  return a;
}

function initElfReview() {
  const article = document.querySelector('main .film-layout');
  if (!article) return;
  const extra = node('aside');
  extra.className='cinema-mascot-tickets';
  extra.setAttribute('aria-label',elfTitle);
  const body = article.querySelector('.actions');
  if (body) body.before(extra); else article.after(extra);
  const refresh = () => {
    const upcoming=upcomingElfShows(Date.now());
    extra.hidden=!upcoming.length;
    extra.replaceChildren(...(upcoming.length ? [
      node('h2',elfTitle), node('p','New Beverly Cinema · Los Angeles'),
      ...upcoming.map(([label, url]) => link(label+' · Tickets',url))
    ] : []));
  };
  watchShowtimes(refresh);
}

function watchShowtimes(render, additionalDeadline = Infinity) {
  let timeout;
  function refresh() {
    clearTimeout(timeout);
    render();
    const [next] = upcomingElfShows(Date.now());
    const now=Date.now();
    const deadline=Math.min(next?.[2] ?? Infinity, additionalDeadline > now ? additionalDeadline : Infinity);
    if (Number.isFinite(deadline)) timeout=setTimeout(refresh,Math.max(1,Math.min(2147483647,deadline-now)));
  }
  refresh();
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) refresh();});
}

function initHome() {
  const launch=button('',open);
  launch.className='cinema-mascot-launch';
  launch.hidden=true;
  launch.setAttribute('aria-label','Ask Pip');
  launch.setAttribute('aria-haspopup','dialog');
  const mascot=node('img');
  mascot.alt='';
  mascot.src=new URL('./cinema-mascot.png',import.meta.url);
  mascot.width=37;
  mascot.height=61;
  launch.append(mascot);
  let last;
  try {last=sessionStorage.getItem('cinema-mascot-dock');} catch {}
  let presenceTimer, dueAt, remaining=mascotTiming.first, beforeBreak;
  let phase='start', intro=true, pastWindow=false, inVisibleWindow=false;
  function hideMascot(force=false) {
    if (!force && document.activeElement===launch) {pastWindow=true;return;}
    pastWindow=false;
    launch.hidden=true;
  }
  function takeSpot() {
    const spots=['left','middle','right'].filter(x=>x!==last);
    last=spots[Math.floor(Math.random()*spots.length)];
    launch.dataset.dock=last;
    try {sessionStorage.setItem('cinema-mascot-dock',last);} catch {}
  }
  function arm(delay) {
    remaining=delay;
    dueAt=performance.now()+delay;
    presenceTimer=setTimeout(advancePresence,delay);
  }
  function showIntroDock() {
    const headerBottom=document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
    const safeTop=Math.min(Math.max(12,headerBottom+8),Math.max(12,window.innerHeight-140));
    launch.style.setProperty('--cinema-pip-intro-top',safeTop+'px');
    launch.dataset.dock='intro';
  }
  function showMascot() {
    if (inVisibleWindow && !panel.open && !document.hidden) {
      pastWindow=false;
      launch.hidden=false;
    }
  }
  function advancePresence() {
    presenceTimer=undefined;
    remaining=0;
    if (document.hidden) return;
    if (phase==='start') {
      if (intro) { showIntroDock(); intro=false; }
      inVisibleWindow=true;
      showMascot();
      beforeBreak=mascotBreakOffset(Math.random());
      phase='break';
      arm(beforeBreak);
    } else if (phase==='break') {
      inVisibleWindow=false;
      hideMascot();
      phase='resume';
      arm(mascotTiming.quiet);
    } else {
      inVisibleWindow=true;
      if (document.activeElement!==launch) takeSpot();
      showMascot();
      phase='start';
      arm(mascotTiming.visible-beforeBreak);
    }
  }
  function pausePresence() {
    if (presenceTimer!==undefined) {
      remaining=Math.max(0,dueAt-performance.now());
      clearTimeout(presenceTimer);
      presenceTimer=undefined;
    }
    hideMascot(true);
  }
  function refreshPresence() {
    if (document.hidden) pausePresence();
    else {
      showMascot();
      if (presenceTimer===undefined) arm(remaining);
    }
  }
  const panel=node('dialog');
  panel.id='cinema-pip';
  panel.className='cinema-mascot-panel';
  panel.setAttribute('aria-labelledby','cinema-pip-title');
  launch.setAttribute('aria-controls',panel.id);
  const title=node('h2'), kicker=node('p','Ask Pip'), copy=node('div'), choices=node('div'), footer=node('div');
  title.id='cinema-pip-title';
  title.tabIndex=-1;
  kicker.className='cinema-mascot-kicker';
  choices.className='cinema-mascot-choices';
  footer.className='cinema-mascot-footer';
  const back=button('Back',()=>go(['elf','dune','club'].includes(step)?'secrets':'home'));
  footer.append(back,button('Close',()=>panel.close()));
  panel.append(kicker,title,copy,choices,footer);
  document.body.append(launch,panel);
  launch.addEventListener('blur',()=>{if (pastWindow) hideMascot(true);});
  panel.addEventListener('close',()=>{
    showMascot();
    const heading=document.querySelector('main h1');
    if (!heading) return;
    if (!heading.hasAttribute('tabindex')) {
      heading.tabIndex=-1;
      heading.addEventListener('blur',()=>heading.removeAttribute('tabindex'),{once:true});
    }
    heading.focus({preventScroll:true});
  });
  document.addEventListener('visibilitychange',refreshPresence);
  window.addEventListener('pagehide',pausePresence);
  window.addEventListener('pageshow',e=>{if(e.persisted)refreshPresence();});
  refreshPresence();
  let step='home', reels=null, selected=0, pending;
  function open() {
    step='home';
    render();
    panel.showModal();
    title.focus();
    hideMascot(true);
  }
  function go(next) {
    step=next;
    render();
    title.focus();
  }
  function showFilms() {
    selected=0;
    go('viewing');
    if (!pending) pending=fetch(new URL('data/films.json',base)).then(r=>{
      if (!r.ok) throw new Error('Unavailable');
      return r.json();
    }).then(list=>{reels=viewingReels(list);}).catch(()=>{reels=[];}).finally(()=>{if(step==='viewing')render();});
  }
  function render() {
    const hasElf=upcomingElfShows(Date.now()).length>0;
    const hasDune=hasUpcomingDuneShow(Date.now());
    if ((!hasElf && step==='elf') || (!hasDune && step==='dune')) {
      step='secrets';
      title.focus();
    }
    let heading, paragraphs=[], actions=[];
    if (step==='home') {
      heading='The lights are down. What are you looking for?';
      actions=[button('Film reviews',showFilms),button('Any secrets?',()=>go('secrets')),button('A change of scenery',()=>go('scenery'))];
    } else if (step==='secrets') {
      heading='Any secrets?';
      if (hasElf) actions.push(button('A 35mm Christmas matinee',()=>go('elf')));
      if (hasDune) actions.push(button(duneTitle,()=>go('dune')));
      actions.push(button('After the credits',()=>go('club')));
    } else if (step==='elf') {
      heading=elfTitle;
      paragraphs=[node('p',elfLine)];
      actions=[link('Check the Elf review',elf)];
    } else if (step==='dune') {
      heading=duneTitle;
      paragraphs=[
        node('p','Sunday, December 20 · 7:00 p.m. · Regal Edwards Ontario Palace, Ontario, CA'),
        node('p','See Arrakis projected on 70mm film. Here’s the extra: IMAX is giving away a collectible filmstrip with a ticket to this opening-weekend show, while supplies last.')
      ];
      actions=[link('Check tickets for December 20',duneTickets),link('Read the IMAX filmstrip details','https://www.imax.com/movie/dune-part-three')];
    } else if (step==='club') {
      heading='After the credits';
      paragraphs=[node('p','One film got a perfect score from both seats.')];
      actions=[link('Read the Club Kid review',kid), link('Read the filmmaker Q&A','https://nationalboardofreview.org/2026/11/qa-with-jordan-firstman-and-reggie-absolom/')];
    } else if (step==='scenery') {
      heading='Where to?';
      actions=[['Wave 26','../wave-26.html'],['Our Polaroid Project','../our-polaroid-project/'],['La Ola de Amor','../la-ola-de-amor/'],['Home Base','../']].map(([label,path])=>link(label,new URL(path,base)));
    } else {
      heading='The Viewing Room';
      const film=reels?.[selected];
      if (film) {
        paragraphs=[node('h3',film.title)];
        if (film.brainReaction) paragraphs.push(node('p','The Brain: '+film.brainReaction));
        if (film.heartReaction) paragraphs.push(node('p','The Heart: '+film.heartReaction));
        actions=[link('Read the full review',review(film.slug))];
        if (reels.length>1) actions.push(button('Shuffle a review',()=>{
          selected=(selected+1+Math.floor(Math.random()*(reels.length-1)))%reels.length;
          go('viewing');
        }));
        if (selected) actions.push(button('Back to latest',()=>{selected=0;go('viewing');}));
      } else if (reels) actions=[link('Open the latest review',review('focker-in-law-club-focker-in-law'))];
      else paragraphs=[node('p','Getting the latest review…')];
    }
    title.textContent=heading;
    copy.replaceChildren(...paragraphs);
    choices.replaceChildren(...actions);
    back.hidden=step==='home';
  }
  watchShowtimes(()=>{if(panel.open)render();},duneShowtime);
}

if (typeof document !== 'undefined') {
  if (document.body.classList.contains('cinema-home')) initHome();
  if (document.body.dataset.filmId==='cinema2025-284') initElfReview();
}
