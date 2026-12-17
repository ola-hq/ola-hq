const toggle=document.querySelector('.menu'),nav=document.querySelector('.nav');
const closeMenu=()=>{nav?.classList.remove('open');toggle?.setAttribute('aria-expanded','false')};
toggle?.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open))});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav?.classList.contains('open')){closeMenu();toggle.focus()}});
nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));

// GDB-only progressive enhancement. Existing images / native players remain if loading fails.
import('./assets/gdb-viewing-room.js?v=20261216-room-design1').then(({initGDBRoom})=>initGDBRoom()).catch(()=>{
 const status=document.createElement('p');status.className='gdb-room-load-status';status.setAttribute('role','status');status.textContent='The viewing classroom could not load. Images and page players are still available.';document.querySelector('main')?.prepend(status);
});
