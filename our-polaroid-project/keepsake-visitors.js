// Quiet, decorative visits. No interaction, tracking, or extra requests until a visit fits.
const ROOT=new URL('./',import.meta.url),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const subjects=[['ocean-collection-two','ola-sailboat'],['ocean65','rave-duck-trio'],['ocean-collection-two','ola-party-orb'],['ocean65','instant-camera'],['ocean-collection-two','ola-collectibles-hobby-box'],['ocean65','capybara'],['ocean-collection-two','raver-raft'],['ocean65','cinema-ticket'],['ocean-collection-two','wedding-fugglers'],['ocean65','ola-explorer-ship'],['ocean-collection-two','festival-wristband'],['ocean65','cinema-film-strip'],['ocean-collection-two','ola-soccer-ball'],['ocean-collection-two','ola-card-pack'],['ocean65','wave-record'],['ocean-collection-two','wave-parasol']];
const protectedContent='a,button,input,select,textarea,summary,label,img,video,canvas,.polaroid-inline-film,p,h1,h2,h3,h4,h5,h6,li,[contenteditable="true"],[role="button"]';
let timer=0,active=null,animation=null,expiry=0,disposed=false,lastInput=0,bag=[];
function preview(){try{if(new URL(location.href).searchParams.get('olaPortalPreview')==='1')return true;}catch{}try{return window.frameElement?.dataset.olaPortalPreview==='true';}catch{return false;}}
function blocked(){return disposed||preview()||document.hidden||reduced.matches||navigator.connection?.saveData||document.fullscreenElement||document.querySelector('dialog[open],[aria-modal="true"]')||[...document.querySelectorAll('video')].some(v=>!v.paused&&!v.ended)||document.activeElement?.matches('input,select,textarea,[contenteditable="true"]');}
function lastVisit(){try{return Number(sessionStorage.getItem('opw-keepsake-last-visit'))||0;}catch{return 0;}}
function remember(){try{sessionStorage.setItem('opw-keepsake-last-visit',String(Date.now()));}catch{}}
function clearVisit(){clearTimeout(expiry);expiry=0;if(active){active.onload=active.onerror=null;active.remove();active=null;}const old=animation;animation=null;old?.cancel();}
function schedule(delay=65000+Math.random()*40000){clearTimeout(timer);timer=0;if(disposed||preview()||reduced.matches||navigator.connection?.saveData||document.hidden)return;timer=setTimeout(visit,Math.max(delay,65000-(Date.now()-lastVisit())));}
function roomForVisit(){
 const width=innerWidth<600?104:144,height=innerWidth<600?96:120,margin=12;
 if(innerWidth<300||innerHeight<360)return null;
 const occupied=[...document.querySelectorAll(protectedContent)].filter(el=>el!==active&&!el.closest('[aria-hidden="true"],[inert]')).flatMap(el=>{if(el.matches('p,h1,h2,h3,h4,h5,h6,label')){const range=document.createRange();range.selectNodeContents(el);return [...range.getClientRects()];}return [...el.getClientRects()];}).filter(r=>r.width&&r.height&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth);
 const candidates=[];for(const y of [.78,.58,.38])for(const x of [margin,innerWidth-width-margin])candidates.push({left:x,top:Math.min(innerHeight-height-32,Math.max(100,innerHeight*y-height/2)),width,height});
 for(let i=candidates.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}
 return candidates.find(b=>!occupied.some(r=>r.left<b.left+b.width+8&&r.right>b.left-8&&r.top<b.top+b.height+8&&r.bottom>b.top-8));
}
function nextSubject(){if(!bag.length){bag=subjects.slice();for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}}return bag.pop();}
function visit(){
 timer=0;if(blocked()||performance.now()-lastInput<1500){schedule();return;}const box=roomForVisit();if(!box){schedule();return;}
 const [folder,name]=nextSubject(),image=document.createElement('img');active=image;image.alt='';image.setAttribute('aria-hidden','true');image.draggable=false;image.className='opw-keepsake-visitor';
 Object.assign(image.style,{position:'fixed',left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',boxSizing:'border-box',padding:'12px',objectFit:'contain',pointerEvents:'none',userSelect:'none',zIndex:'5',opacity:'0',filter:'drop-shadow(0 5px 8px #0005)'});
 image.onload=()=>{if(active!==image)return;const settledBox=roomForVisit();if(blocked()||performance.now()-lastInput<1500||!image.animate||!settledBox){clearVisit();return;}image.style.left=settledBox.left+'px';image.style.top=settledBox.top+'px';remember();animation=image.animate([{opacity:0,transform:'translateY(10px) rotate(-4deg)',offset:0},{opacity:1,transform:'translateY(0) rotate(0deg)',offset:.18},{opacity:1,transform:'translateY(-3px) rotate(2deg)',offset:.68},{opacity:0,transform:'translateY(10px) rotate(4deg)',offset:1}],{duration:7500,easing:'ease-in-out',fill:'both'});animation.onfinish=()=>{if(active===image)clearVisit();};clearTimeout(expiry);expiry=setTimeout(()=>{if(active===image)clearVisit();},8000);};
 image.onerror=()=>{if(active===image)clearVisit();};document.body.append(image);expiry=setTimeout(()=>{if(active===image)clearVisit();},10000);image.src=new URL('assets/'+folder+'/'+name+'.webp',ROOT).href;schedule();
}
function interrupt(){lastInput=performance.now();clearVisit();}
for(const event of ['scroll','pointerdown','keydown'])window.addEventListener(event,interrupt,{passive:true,capture:true});
window.addEventListener('resize',interrupt);window.addEventListener('hashchange',interrupt);
document.addEventListener('play',()=>{clearVisit();},{capture:true});
new MutationObserver(()=>{if(active&&blocked())clearVisit();}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open','aria-modal']});
document.addEventListener('visibilitychange',()=>{clearVisit();if(document.hidden){clearTimeout(timer);timer=0;}else schedule();});
window.addEventListener('pagehide',()=>{disposed=true;clearTimeout(timer);timer=0;clearVisit();});
window.addEventListener('pageshow',()=>{disposed=false;schedule(18000+Math.random()*12000);});
reduced.addEventListener?.('change',()=>{clearVisit();schedule();});
schedule(18000+Math.random()*12000);
