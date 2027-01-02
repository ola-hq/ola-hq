export function initClubNavigation(){
 const groups=[...document.querySelectorAll('.nav-group')];
 for(const group of groups)group.addEventListener('toggle',()=>{if(group.open)for(const other of groups)if(other!==group)other.open=false;});
 document.addEventListener('click',event=>{for(const group of groups)if(!group.contains(event.target))group.open=false;});
 document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;const group=groups.find(g=>g.open);if(group){group.open=false;group.querySelector('summary').focus();event.preventDefault();}});
}
