const panels=[...document.querySelectorAll('[data-edition-panel]')];
const choices=[...document.querySelectorAll('[data-edition]')];
function selectEdition(){
 const old=location.hash.match(/^#q([1-4])$/),match=location.hash.match(/^#(202[4-6])(?:-q([1-4]))?$/);
 const year=old?'2026':match?match[1]:'2026',inYear=panels.filter(p=>p.dataset.editionYear===year);
 const requested=old?`2026-q${old[1]}`:match?.[2]?`${year}-q${match[2]}`:null;
 const selected=inYear.find(p=>p.id===requested)||inYear.at(-1);
 for(const panel of panels)panel.hidden=panel!==selected;
 for(const choice of choices){if(choice.dataset.edition===selected?.id)choice.setAttribute('aria-current','true');else choice.removeAttribute('aria-current');}
 for(const node of document.querySelectorAll('[data-year-section]'))node.hidden=node.dataset.yearSection!==year;
 for(const node of document.querySelectorAll('[data-feature-year]'))node.hidden=node.dataset.featureYear!==year;
 for(const node of document.querySelectorAll('[data-journal-year]')){if(node.dataset.journalYear===year)node.setAttribute('aria-current','true');else node.removeAttribute('aria-current');}
 if(old||match)requestAnimationFrame(()=>{const target=requested&&selected?selected:document.querySelector(`[data-year-section="${year}"]`);target?.scrollIntoView({block:'start',behavior:'instant'});});
}
if(panels.length){selectEdition();addEventListener('hashchange',selectEdition);}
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
