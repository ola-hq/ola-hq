const ROOT=new URL('./',import.meta.url),KEY='our-polaroid-wave:intro:approved80:v1',reduced=matchMedia('(prefers-reduced-motion: reduce)');
const FRAME={width:3840,height:1800,coreWidth:720,coreHeight:1280};
let dialog,video,seal,skip,play,pause,fallback,exitTimer,opener,automatic=false,attempted=false,disposed=false,exiting=false,turn=0;
function decorativePreview(){try{if(new URL(location.href).searchParams.get('olaPortalPreview')==='1')return true;}catch{}try{return window.frameElement?.dataset.olaPortalPreview==='true';}catch{return false;}}
function homePage(){const p=new URL(location.href).pathname;const canonical=new URL('../our-polaroid-wave/',ROOT).pathname;return p===ROOT.pathname||p===ROOT.pathname+'index.html'||p===canonical||p===canonical+'index.html';}
function home(){return homePage()&&(!location.hash||location.hash==='#home');}
function seen(){try{return localStorage.getItem(KEY)==='seen';}catch{return attempted;}}
function mark(){attempted=true;try{localStorage.setItem(KEY,'seen');}catch{}}
function fit(){
 if(!dialog?.open)return;
 const width=dialog.clientWidth||window.innerWidth||720,height=dialog.clientHeight||window.innerHeight||1280;
 const scale=Math.max(Math.min(width/FRAME.coreWidth,height/FRAME.coreHeight),width/FRAME.width,height/FRAME.height);
 video.style.width=FRAME.width*scale+'px';video.style.height=FRAME.height*scale+'px';
 const size=Math.min(180,FRAME.coreHeight*scale*.26);seal.style.width=size+'px';seal.style.height=size+'px';seal.style.top=height/2-FRAME.coreHeight*scale*.10-size+'px';
}
function finish(){
 ++turn;clearTimeout(fallback);clearTimeout(exitTimer);fallback=exitTimer=null;exiting=false;
 dialog?.classList.remove('is-leaving');seal?.classList.remove('is-visible');
 if(!dialog?.open)return;
 video.pause();pause.hidden=true;video.removeAttribute('src');video.load();dialog.close();
 if(homePage()&&location.hash==='#opening')history.replaceState(history.state,'','#home');
 if(opener?.isConnected)opener.focus({preventScroll:true});
}
function fadeOut(){
 if(!dialog?.open||exiting)return;
 if(reduced.matches){finish();return;}
 exiting=true;const token=++turn;clearTimeout(fallback);fallback=null;
 video.pause();pause.hidden=true;play.hidden=true;dialog.classList.add('is-leaving');
 exitTimer=setTimeout(()=>{if(token===turn)finish();},300);
}
function startPlay(){
 if(exiting)return;
 const token=turn;play.hidden=true;
 void video.play().catch(()=>{if(token!==turn||!dialog.open)return;pause.hidden=true;play.hidden=false;play.textContent='Try play again, or skip';});
}
function show(manual=false,button){
 if(disposed||decorativePreview()||dialog?.open||document.querySelector('dialog[open]'))return;
 if(!manual&&(!home()||seen()||reduced.matches||navigator.connection?.saveData))return;
 automatic=!manual;attempted=true;const token=++turn;opener=button||document.activeElement;
 if(!dialog){
  dialog=document.createElement('dialog');dialog.className='opw-intro-dialog';dialog.setAttribute('aria-label','Our Polaroid Wave opening film');
  video=document.createElement('video');video.muted=true;video.defaultMuted=true;video.playsInline=true;
  video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('aria-label','A wave of memories. Our Polaroid Wave opening.');
  video.controls=false;video.preload='auto';
  seal=document.createElement('img');seal.className='opw-intro-seal';seal.src=new URL('assets/brand16/crest-512.png',ROOT).href;seal.alt='';seal.setAttribute('aria-hidden','true');seal.width=180;seal.height=180;
  skip=document.createElement('button');skip.textContent='Skip intro';skip.className='opw-intro-skip';skip.type='button';skip.onclick=()=>{mark();finish();};
  play=document.createElement('button');play.textContent='Play the opening';play.className='opw-intro-play';play.type='button';play.hidden=true;play.onclick=startPlay;
  pause=document.createElement('button');pause.textContent='Pause intro';pause.className='opw-intro-pause';pause.type='button';pause.hidden=true;
  pause.onclick=()=>{if(video.paused)startPlay();else video.pause();};
  dialog.append(video,seal,skip,play,pause);document.body.append(dialog);
  video.addEventListener('playing',()=>{clearTimeout(fallback);play.hidden=true;pause.hidden=false;pause.textContent='Pause intro';});
  video.addEventListener('pause',()=>{if(dialog.open)pause.textContent='Resume intro';});
  video.addEventListener('timeupdate',()=>{if(!dialog.open)return;if(video.currentTime>=1)mark();if(video.currentTime>=3.7)seal.classList.add('is-visible');else seal.classList.remove('is-visible');});
  video.addEventListener('ended',()=>{mark();fadeOut();});
  video.addEventListener('error',()=>{clearTimeout(fallback);pause.hidden=true;play.hidden=false;play.textContent='The opening couldn’t load. Skip to the photographs.';});
  dialog.addEventListener('cancel',e=>{e.preventDefault();mark();finish();});
 }
 seal.classList.remove('is-visible');video.muted=true;video.defaultMuted=true;video.playsInline=true;pause.hidden=true;play.hidden=false;play.textContent='Play the opening';
 video.poster=new URL('assets/intro/approved-opening80-poster.jpg',ROOT).href;
 dialog.showModal();fit();skip.focus({preventScroll:true});
 video.src=new URL(matchMedia('(max-width:700px)').matches?'assets/intro/approved-opening80-2560.mp4':'assets/intro/approved-opening80-3072.mp4',ROOT).href;
 fallback=setTimeout(()=>{if(dialog.open&&token===turn&&(video.paused||video.readyState<3||video.currentTime<.1)){pause.hidden=true;play.hidden=false;}},5000);
 void video.play().catch(()=>{if(token!==turn||!dialog.open)return;clearTimeout(fallback);pause.hidden=true;play.hidden=false;});
}
function mount(){
 if(disposed||decorativePreview())return;
 const hero=document.querySelector('.hero>div');
 if(hero&&!hero.querySelector('.opw-replay-intro')){const b=document.createElement('button');b.type='button';b.className='opw-replay-intro';b.textContent='Watch the opening ↗';b.setAttribute('aria-label','Watch the opening');b.onclick=()=>show(true,b);hero.append(b);}
 if(homePage()&&location.hash==='#opening')show(true);else if(home()&&!attempted&&!seen())show(false);
}
new MutationObserver(mount).observe(document.querySelector('main'),{childList:true,subtree:true});
window.addEventListener('hashchange',()=>{if(!home()&&location.hash!=='#opening'&&dialog?.open)finish();mount();});
window.addEventListener('resize',fit);
window.visualViewport?.addEventListener('resize',fit);
window.addEventListener('pagehide',()=>{disposed=true;finish();});
window.addEventListener('pageshow',()=>{disposed=false;mount();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dialog?.open)finish();});
reduced.addEventListener?.('change',()=>{if(reduced.matches&&(automatic||exiting)&&dialog?.open)finish();});
mount();
