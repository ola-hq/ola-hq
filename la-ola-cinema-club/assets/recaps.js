const panels=[...document.querySelectorAll('[data-quarter-panel]')];
const choices=[...document.querySelectorAll('[data-quarter]')];
function selectQuarter(){
 const match=location.hash.match(/^#q([1-4])$/),quarter=match?match[1]:'4';
 for(const panel of panels)panel.hidden=panel.dataset.quarterPanel!==quarter;
 for(const choice of choices){if(choice.dataset.quarter===quarter)choice.setAttribute('aria-current','true');else choice.removeAttribute('aria-current');}
 if(match)requestAnimationFrame(()=>document.querySelector('#q'+quarter)?.scrollIntoView({block:'start',behavior:'instant'}));
}
if(panels.length){selectQuarter();addEventListener('hashchange',selectQuarter);}
for(const gallery of document.querySelectorAll('.recap-gallery')){
 const track=gallery.querySelector('.recap-track'),slides=[...track.children],status=gallery.querySelector('[data-slide-count]'),buttons=[...gallery.querySelectorAll('[data-slide-step]')];
 const index=()=>Math.max(0,Math.min(slides.length-1,Math.round(track.scrollLeft/Math.max(1,track.clientWidth))));
 const update=()=>{const i=index();status.textContent=(i+1)+' / '+slides.length;buttons.forEach(b=>b.disabled=Number(b.dataset.slideStep)<0?i===0:i===slides.length-1);};
 const move=step=>{const i=Math.max(0,Math.min(slides.length-1,index()+step));track.scrollTo({left:i*track.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});};
 buttons.forEach(b=>b.addEventListener('click',()=>move(Number(b.dataset.slideStep))));
 track.addEventListener('scroll',update,{passive:true});track.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}});
 new ResizeObserver(update).observe(track);update();
}
