import {initJournalComparison} from './journal-comparison.js?v=20261213-voices1';
let journalRoom,roomPromise;
const panels=[...document.querySelectorAll('[data-edition-panel]')];
const choices=[...document.querySelectorAll('[data-edition]')];
function selectEdition(scroll=true){
 const old=location.hash.match(/^#q([1-4])$/),match=location.hash.match(/^#(202[4-6])(?:-q([1-4]))?$/);
 const year=location.hash==='#all'?'all':old?'2026':match?match[1]:'2026',inYear=panels.filter(p=>p.dataset.editionYear===year);
 const requested=old?`2026-q${old[1]}`:match?.[2]?`${year}-q${match[2]}`:null;
 const selected=inYear.find(p=>p.id===requested)||inYear.at(-1);
 for(const panel of panels)panel.hidden=panel!==selected;
 for(const choice of choices){if(choice.dataset.edition===selected?.id)choice.setAttribute('aria-current','true');else choice.removeAttribute('aria-current');}
 for(const node of document.querySelectorAll('[data-year-section]'))node.hidden=node.dataset.yearSection!==year;
 for(const node of document.querySelectorAll('[data-feature-year]'))node.hidden=node.dataset.featureYear!==(year==='all'?'2026':year);
 for(const node of document.querySelectorAll('[data-journal-year]')){if(node.dataset.journalYear===year)node.setAttribute('aria-current','true');else node.removeAttribute('aria-current');}
 if(scroll&&(old||match||year==='all'))requestAnimationFrame(()=>{const target=requested&&selected?selected:document.querySelector(`[data-year-section="${year}"]`);target?.scrollIntoView({block:'start',behavior:'instant'});});
}
if(panels.length){selectEdition();addEventListener('hashchange',()=>{journalRoom?.close();selectEdition();});}
for(const gallery of document.querySelectorAll('.recap-gallery')){
 const track=gallery.querySelector('.recap-track'),slides=[...track.children],status=gallery.querySelector('[data-slide-count]'),buttons=[...gallery.querySelectorAll('[data-slide-step]')];
 const index=()=>Math.max(0,Math.min(slides.length-1,Math.round(track.scrollLeft/Math.max(1,track.clientWidth))));
 const update=()=>{const i=index();status.textContent=(i+1)+' / '+slides.length;buttons.forEach(b=>b.disabled=Number(b.dataset.slideStep)<0?i===0:i===slides.length-1);};
 const move=step=>{const i=Math.max(0,Math.min(slides.length-1,index()+step));track.scrollTo({left:i*track.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});};
 buttons.forEach(b=>b.addEventListener('click',()=>move(Number(b.dataset.slideStep))));
 track.addEventListener('scroll',update,{passive:true});track.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}});
 new ResizeObserver(update).observe(track);update();
}

// Compare the same approved ratings across editions without changing the shelf order.
for(const year of document.querySelectorAll('[data-year-section]')){
 const buttons=[...year.querySelectorAll('[data-journal-score]')],average=year.querySelector('[data-year-average]');
 for(const button of buttons)button.addEventListener('click',()=>{
  const perspective=button.dataset.journalScore,scale=perspective==='club'?10:5,label=perspective[0].toUpperCase()+perspective.slice(1);
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  for(const node of year.querySelectorAll('[data-edition-score]')){
   node.querySelector('b').textContent=node.dataset[perspective+'Score'];
   node.querySelector('small').textContent=`/${scale} average`;
  }
  if(average){average.querySelector('strong').textContent=average.dataset[perspective+'Score'];average.querySelector('span').textContent=`/${scale} ${label} average`;}
 });
}

// The inline edition remains scrollable; opening it uses the existing Cinema card room.
const editions=panels.map(panel=>({id:panel.id,label:panel.querySelector('.eyebrow').textContent,pages:[...panel.querySelectorAll('.recap-track img')].map((img,index)=>({id:panel.id+'-'+index,src:img.src,title:img.alt}))})).sort((a,b)=>a.id.localeCompare(b.id));
async function openJournal(id,page=0,trigger=document.activeElement){const which=editions.findIndex(e=>e.id===id);if(which<0)return;try{journalRoom=await(roomPromise||(roomPromise=import('./journal-viewer.js?v=20261206-135').then(({JournalViewer})=>new JournalViewer(editions,id=>{history.replaceState(null,'','#'+id);selectEdition(false);},(id,index)=>{const track=document.getElementById(id)?.querySelector('.recap-track');if(track)track.scrollTo({left:index*track.clientWidth,behavior:'instant'});})))) ;journalRoom.openEdition(which,page,trigger);}catch{document.getElementById(id)?.scrollIntoView({block:'start'});}}
for(const link of document.querySelectorAll('a[href]')){const id=link.hash.slice(1);if(!editions.some(e=>e.id===id))continue;link.addEventListener('click',event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();openJournal(id,0,link);});}
for(const panel of panels){const gallery=panel.querySelector('.recap-gallery'),track=gallery?.querySelector('.recap-track');if(!track)continue;let start,moved=false,lastTouchOpen=-1000;const page=()=>Math.max(0,Math.min(track.children.length-1,Math.round(track.scrollLeft/Math.max(1,track.clientWidth))));
 track.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY};moved=false;});track.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)moved=true;});
 track.addEventListener('pointercancel',()=>moved=true);track.addEventListener('pointerup',e=>{if(e.pointerType==='touch'&&!moved&&start){lastTouchOpen=performance.now();openJournal(panel.id,page(),track);}});
 track.addEventListener('dblclick',e=>{if(matchMedia('(pointer:coarse)').matches)return;e.preventDefault();openJournal(panel.id,page(),track);});track.addEventListener('click',e=>{if(matchMedia('(pointer:coarse)').matches&&!moved&&performance.now()-lastTouchOpen>500){e.preventDefault();openJournal(panel.id,page(),track);}});track.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();openJournal(panel.id,page(),track);}});
 const b=document.createElement('button');b.type='button';b.className='journal-open-room';b.textContent='Open in cinema';b.addEventListener('click',()=>openJournal(panel.id,page(),b));gallery.append(b);
}
for(const a of document.querySelectorAll('a[href="#journal-method"]'))a.addEventListener('click',e=>{e.preventDefault();const method=document.querySelector('#journal-method');method.open=true;method.scrollIntoView({block:'start',behavior:'smooth'});});

initJournalComparison();
