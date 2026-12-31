'use strict';
const $=id=>document.getElementById(id),board=$('board'),tau=2*Math.PI;
let c=board.getContext('2d');
const mint='#72ffdf',pink='#ff6d96',gold='#ffda70',cream='#fff5da',sky='#75cfff',lilac='#bc93ff',ink='#0c1430';
const colors=[mint,pink,gold,sky,lilac,'#ff9056'];
const games=[
 ['Sun Break','Breakout','Bounce the ball through a sunset.','Drag the paddle or use ← →. Clear every block in three lives.'],
 ['Orbit Run','Slalom','Slip through 24 star gates.','Hold ← → or drag to fly through the glowing gaps. Miss three and it’s over.'],
 ['Twin Prints','Memory','Find all eight matching pairs.','Flip two photos at a time. Match all eight pairs in 60 seconds. Use arrows and Enter or tap.'],
 ['La Ola FC','Penalties','Beat the keeper in ten shots.','Tap a third of the goal or use 1, 2, 3. Score six out of ten. Watch where the keeper is headed.'],
 ['Night Beat','Rhythm','Catch the beat in three lanes.','Tap a lane as a note crosses its ring. Use A S D or 1 2 3. Hit 20 of 32. Sound is optional.']
];
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
function rect(x,y,w,h,color,r=0){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()}
function line(x,y,X,Y,color,w=2){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function poly(pts,color){c.beginPath();for(let [x,y] of pts)c.lineTo(x,y);c.closePath();c.fillStyle=color;c.fill()}
function label(v,x,y,size,color=cream){c.font='900 '+size+'px system-ui';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(v,x,y)}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function stars(w,h,n=65){for(let i=1;i<=n;i++){const x=i*431.621%w,y=i*i*71.43%h;dot(x,y,i%7?1.2:2,'#fff5daac');if(i%9===0){line(x-5,y,x+5,y,cream);line(x,y-5,x,y+5,cream)}}}
function ship(x,y,k){c.save();c.translate(x,y);c.scale(k,k);poly([[-14,15],[0,65],[14,15]],sky);poly([[-7,12],[0,48],[7,12]],cream);poly([[0,-35],[42,23],[12,15],[0,26],[-12,15],[-42,23]],cream);poly([[0,-35],[0,24],[12,13],[42,23]],'#7da9db');poly([[0,-19],[12,10],[0,6],[-12,10]],ink);dot(0,-2,5,mint);c.restore()}
function hero(){
 c=$('cover').getContext('2d');rect(0,0,1200,336,grad(0,250,'#161137','#622a80','#ff6968'));stars(1200,175,120);
 dot(865,156,125,grad(30,250,'#fff397','#ff9468','#ff4b81'));
 for(let y=120;y<243;y+=14){let w=Math.sqrt(125**2-(y-156)**2);rect(865-w,y,2*w,(y-107)/17,'#ba416c')}
 for(let i=0;i<120;i++){let h=(i*19)%63+12;rect(i*11,229-h,12,h,'#281445');if(i%2)rect(i*11+4,234-h,3,5,pink)}
 rect(0,225,1200,111,'#271448');
 for(let i=-8;i<=8;i++)line(865+i*18,224,865+i*160,340,i===-2||i===2?mint:'#b750ce',3);
 for(let i=0;i<8;i++)rect(0,224+2*i*i,1200,2,'#f99dff66');
 for(let x of [725,1005]){dot(x,223,23,ink);dot(x,223,18,gold);label('ϟ',x,222,31,ink)}
 ship(865,242,1.62);
}
function ball(x,y,r){dot(x,y,r,cream);for(let i=0;i<5;i++)dot(x+Math.cos(tau*i/5)*r*.83,y+Math.sin(tau*i/5)*r*.83,r*.17,ink);dot(x,y,r*.34,ink)}
function photo(i,x,y,s,up=true){
 rect(x-s/2,y-s/2,s,s,up?cream:'#394c81',10);rect(x-s*.43,y-s*.43,s*.86,s*.73,up?ink:'#243667',6);
 if(up){label(['☀','✿','☂','♥','♫','★','☾','◆'][i],x,y-s*.055,s*.49,colors[i%6])}
 else {label('✦',x,y-s*.06,s*.31,'#839cdc')}
}
function cover(i,canvas){
 c=canvas.getContext('2d');rect(0,0,420,300,grad(0,300,...[['#451e63','#ef6059'],['#122651','#5647b3'],['#8b3967','#ee9878'],['#144d55','#4ed8ac'],['#43105b','#b249ba']][i]));stars(420,300);
 if(i===0){dot(210,152,105,gold);for(let j=0;j<5;j++)for(let n=0;n<3;n++)rect(37+j*70,63+n*34,64,28,[pink,cream,mint][n],5);line(107,245,198,155,cream,4);dot(153,197,15,cream);rect(69,240,164,20,ink,10)}
 if(i===1){dot(106,71,45,'#f39e72');line(39,95,175,45,gold,9);for(let n of [0,1,2]){c.beginPath();c.ellipse(232,145,n*47+43,n*34+32,0,0,tau);c.lineWidth=9;c.strokeStyle=[sky,mint,cream][n];c.stroke()}ship(213,190,1.8)}
 if(i===2){for(let n=0;n<2;n++){c.save();c.translate(128+n*150,146);c.rotate(n?.18:-.18);photo(3,0,0,157);c.restore()}}
 if(i===3){for(let j=0;j<15;j++)line(35+j*25,65,35+j*25,215,'#ffffff70');for(let j=0;j<7;j++)line(35,65+j*25,385,65+j*25,'#ffffff70');rect(28,55,364,11,cream);for(let x of [28,381])rect(x,55,11,170,cream);ball(209,158,72)}
 if(i===4){for(let j=0;j<17;j++){let h=42+120*Math.abs(Math.sin(j*.71));rect(13+j*24,150-h/2,11,h,'#ffbbfd77',6)}dot(210,150,99,ink);dot(210,150,86,'#291736');label('♫',210,137,152,mint)}
}
let id=-1,s,mode='lobby',keys=new Set(),audio,sound=false,temp={},saved=true;
function tone(freq=440){if(!sound||!audio)return;let osc=audio.createOscillator(),g=audio.createGain();osc.type='triangle';g.gain.value=.095;osc.frequency.value=freq;g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.16);osc.connect(g);g.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.17)}
const failedWrites=new Set();
function read(k){if(failedWrites.has(k)&&Object.hasOwn(temp,k))return temp[k];try{return JSON.parse(localStorage.getItem(k)||'[]')}catch{saved=false;return temp[k]||[]}}
function bestScores(i){
 if(i<0){const v=read('ola.wave.relay.classic2.best5');return Array.isArray(v)?v.filter(x=>x&&Number.isSafeInteger(x.score)&&x.score>0&&x.score<500000&&Number.isInteger(x.world)&&x.world>=1&&x.world<=16).map(x=>x.score).sort((a,b)=>b-a).slice(0,5):[]}
 const v=read('ola.arcade.six.v1.'+i);
 return Array.isArray(v)?v.filter(x=>Number.isSafeInteger(x)&&x>0&&x<1000000).sort((a,b)=>b-a).slice(0,5):[]
}
function save(){
 let k='ola.arcade.six.v1.'+id;
 const v=bestScores(id).concat(s.points).filter(x=>x>0).sort((a,b)=>b-a).slice(0,5);
 temp[k]=v;try{localStorage.setItem(k,JSON.stringify(v));failedWrites.delete(k)}catch{saved=false;failedWrites.add(k)}
}
function button(parent,title,fn,cls=''){let b=document.createElement('button');b.textContent=title;b.className=cls;b.onclick=fn;parent.append(b);return b}
const quickMusic=[0,3,0,2,1];
function quickCue(){window.olaScore(mode==='play'||mode==='paused'?quickMusic[id]:-1,mode==='paused')}
function lobby(){window.olaScore();
 mode='lobby';id=-1;keys.clear();$('arena').hidden=true;document.querySelector('header').hidden=$('lobby').hidden=false;
 $('cards').replaceChildren();hero();
 games.forEach(([name,genre,desc],i)=>{
 const pick=button($('cards'),'',null,'card');shelf.bind(pick,i);
 pick.innerHTML='<canvas width="420" height="300" aria-hidden="true"></canvas><div><small>0'+(i+2)+' / '+genre+'</small><h3>'+name+'</h3><p>'+desc+'</p></div><b>Preview'+(bestScores(i).length?' · '+bestScores(i)[0]+' pts':'')+'</b>';
 cover(i,pick.firstChild)
 });c=board.getContext('2d')
}
$('scores').onclick=()=>{
 $('rows').replaceChildren();
 ['Wave Relay',...games.map(x=>x[0])].forEach((v,i)=>{const row=document.createElement('li');row.className='line';row.textContent=v;let val=document.createElement('b');val.textContent=bestScores(i-1)[0]?.toLocaleString()||'—';row.appendChild(val);$('rows').appendChild(row)});
 $('savehint').textContent=saved?'Only scores saved in this browser appear here.':'Storage unavailable. Scores last for this session.';
 $('scoresheet').showModal()
};
$('done').onclick=()=>$('scoresheet').close();
$('sound').onclick=()=>{try{audio=audio||new AudioContext();audio.resume();sound=!sound;tone();$('sound').textContent=sound?'FX on':'FX off';$('sound').setAttribute('aria-pressed',sound)}catch{$('sound').textContent='Silent'}};
// Shelf navigation only. The journal, game engines and score keys own their own state.
// Shared, UI-only return contract. Embedded identically to keep Pocket self-contained.
function arcadeReturnNavigation(href, storage, clock=()=>Date.now()){
 const url=new URL(href),owned=/^(\/ola-hq)?\/(?:lab|studio)\/(games|wave-relay-pocket|homeward)\/(?:index\.html)?$/;
 const match=owned.exec(url.pathname),prefix=match?.[1]||'',scope=match?prefix+'/lab/games/':url.pathname.replace(/index\.html$/,'');
 const key='ola.arcade.shelf-return.v1:'+scope,hintKey='ola.arcade.shelf-return-hint.v1:'+scope;
 const editions=['original','ordered','link'];
 const launch=item=>item==='homeward'?prefix+'/lab/homeward/':editions.includes(item)?prefix+'/lab/wave-relay-pocket/?edition='+item:null;
 const valid=s=>!!s&&s.v===1&&s.scope===scope&&(editions.includes(s.item)||s.item==='homeward')&&s.launch===launch(s.item)&&Number.isInteger(s.y)&&s.y>=0&&s.y<=1000000&&Number.isSafeInteger(s.at)&&s.at<=clock()&&clock()-s.at<7200000;
 const read=k=>{try{const text=storage().getItem(k);return typeof text==='string'&&text.length<=512?JSON.parse(text):null}catch{return null}};
 const remove=k=>{try{storage().removeItem(k)}catch{}};
 const values=[...url.searchParams];
 const entry=match?.[2]==='homeward'&&/^https?:$/.test(url.protocol)&&!url.search&&!url.hash?'homeward':
  match?.[2]==='wave-relay-pocket'&&/^https?:$/.test(url.protocol)&&!url.hash&&values.length===1&&values[0][0]==='edition'&&editions.includes(values[0][1])?values[0][1]:null;
 function markReturn(e){
  // Native modified-click/new-tab behavior never carries a same-tab return hint.
  if(!entry||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const s=read(key);if(!valid(s)||s.item!==entry||s.launch!==launch(entry))return;
  const hint={v:1,scope,item:s.item,launch:s.launch,recordAt:s.at,at:clock()};
  try{storage().setItem(hintKey,JSON.stringify(hint))}catch{}
 }
 function takeHint(s){
  const h=read(hintKey);remove(hintKey);
  return valid(s)&&!!h&&h.v===1&&h.scope===scope&&h.item===s.item&&h.launch===s.launch&&h.recordAt===s.at&&Number.isSafeInteger(h.at)&&h.at>=s.at&&h.at<=clock()&&clock()-h.at<60000;
 }
 return {scope,key,launch,markReturn,takeHint,dropHint:()=>remove(hintKey),destination:match&&/^https?:$/.test(url.protocol)?scope:null};
}

function makeShelf(){
 const navigation=arcadeReturnNavigation(location.href,()=>sessionStorage);
 const scope=navigation.scope,key=navigation.key;
 const ids=['sun-break','orbit-run','twin-prints','la-ola-fc','night-beat'];
 const pocket=['original','ordered','link'];
 const external={
  homeward:['Homeward · Flight 26','3D story flight','Pilot the last ferry through five night skies. Press A to leave the cabin, read your route, then launch. Steer with the arrows and shield with A. Your flight log stays in this tab.','../homeward/'],
  original:['Wave Relay Original','Pocket · Browser adaptation','Choose a starting world and clear 48 gates. Steer with the arrows or tap a lane. Collect gold bolts to recharge Burst.','../wave-relay-pocket/?edition=original'],
  ordered:['Ordered Campaign','Pocket · Browser adaptation','Dodge obstacles on your board. Each set of 12 gates locks in your score. Retry from the last checkpoint.','../wave-relay-pocket/?edition=ordered'],
  link:['Link Run','Pocket · Browser adaptation','Bring a blue diamond to the green ring. Three deliveries restore each world. Choose Score Rush for a short run.','../wave-relay-pocket/?edition=link'],
  classic:['Wave Relay','Browser Classic','Switch lanes, dodge drones and collect lightning to power your shield.','../wave-relay/index.html'],
  flight:['Flight','Experimental','A separate flight experiment. Work in progress.','../flight/']
 };
 const preview=$('preview'),more=$('preview-art'),launch=$('preview-launch'),go=$('preview-route');
 let chosen=null,inArena=null,serial=0;
 const nodeOf=k=>$(k==='homeward'?'homeward-link':pocket.includes(k)?'pocket-'+k:k==='classic'?'classic-link':k==='flight'?'flight-bonus':'pick-'+k);
 function valid(s){
  return !!s && s.v===1 && s.scope===scope && typeof s.item==='string' &&
   (ids.includes(s.item)||Object.hasOwn(external,s.item)) && (!(pocket.includes(s.item)||s.item==='homeward')||s.launch===navigation.launch(s.item)) &&
   Number.isInteger(s.y) && s.y>=0 && s.y<=1000000 && Number.isSafeInteger(s.at) &&
   s.at<=Date.now() && Date.now()-s.at<7200000;
 }
 function remember(item){
  return {v:1,scope,item,y:Math.max(0,Math.min(1000000,Math.round(window.scrollY))),at:Date.now(),...((pocket.includes(item)||item==='homeward')?{launch:navigation.launch(item)}:{})};
 }
 function mark(item){
  for(const k of [...ids,'classic','flight','homeward',...pocket]){
   const el=nodeOf(k);
   if(el)el.classList.toggle('previewed',k===item);
  }
 }
 function restore(s){
  if(!valid(s))return;
  const node=nodeOf(s.item);
  if(!node)return;
  mark(s.item);
  const ticket=++serial;
  requestAnimationFrame(()=>{
   if(ticket!==serial||mode!=='lobby'||preview.open)return;
   node.focus({preventScroll:true});window.scrollTo(0,s.y);
  });
 }
 function discard(){try{sessionStorage.removeItem(key)}catch{}navigation.dropHint()}
 function resume(e){
  let saved;
  try{const text=sessionStorage.getItem(key);if(text&&text.length<=512)saved=JSON.parse(text)}catch{}
  const hinted=navigation.takeHint(saved);
  discard();
  if(!valid(saved)||!Object.hasOwn(external,saved.item))return;
  const href=new URL(external[saved.item][3],location.href);
  let fromGame=false;
  if(document.referrer){
   const from=new URL(document.referrer);
   const norm=p=>p.replace(/index\.html$/,'').replace(/^(\/ola-hq)?\/studio\//,'$1/lab/');
   fromGame=from.origin===href.origin&&norm(from.pathname)===norm(href.pathname)&&(saved.item!=='homeward'||(!from.search&&!from.hash))&&(!pocket.includes(saved.item)||!from.search||(from.searchParams.size===1&&from.searchParams.get('edition')===saved.item));
  }
  if(e.persisted||performance.getEntriesByType('navigation')[0]?.type==='back_forward'||fromGame||(!document.referrer&&hinted))restore(saved);
 }
 function select(item,source){
  if(mode!=='lobby'||preview.open)return;
  ++serial;discard();mark(item);chosen=remember(item);
  const i=ids.indexOf(item);
  const [title,tag,help,href]=i<0?external[item]:[games[i][0],games[i][1],games[i][3]];
  $('preview-title').textContent=title;
  $('preview-kind').textContent=tag+' • Online only';
  $('preview-copy').textContent=help;
  more.replaceChildren();
  if(pocket.includes(item)||item==='homeward'){
   const art=$('art-'+item);
   if(art?.cloneNode){const copy=art.cloneNode(true);copy.removeAttribute('id');more.append(copy)}
  }
  const canvas=i<0?(item==='classic'?$('cover'):null):source.firstChild;
  if(canvas){
   const art=document.createElement('canvas');art.width=canvas.width;art.height=canvas.height;
   art.setAttribute('aria-hidden','true');art.getContext('2d').drawImage(canvas,0,0);more.append(art);
  }
  launch.hidden=i<0;go.hidden=i>=0;
  if(i<0){go.href=href;go.textContent=pocket.includes(item)?'Open '+title:item==='homeward'?'Open Homeward':item==='classic'?'Open Classic':'Open Flight'}
  else{go.removeAttribute('href');launch.textContent='Open '+title}
  preview.showModal();$('preview-close').focus({preventScroll:true});
 }
 function close(){
  const s=chosen;chosen=null;preview.close();restore(s);
 }
 preview.oncancel=e=>{e.preventDefault();close()};
 $('preview-close').onclick=close;
 launch.onclick=()=>{
  if(!preview.open||!chosen||!ids.includes(chosen.item))return;
  const s=chosen;chosen=null;preview.close();
  inArena={s,back:false};
  try{
   history.pushState({olaShelf:s},'',location.href);inArena.back=true;
  }catch{}
  openGame(ids.indexOf(s.item));
  window.scrollTo(0,0);$('back').focus({preventScroll:true});
 };
 go.onclick=e=>{
  if(!preview.open||!chosen||!Object.hasOwn(external,chosen.item)){e.preventDefault();return}
  if(e.button||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  try{sessionStorage.setItem(key,JSON.stringify(chosen))}catch{}
  chosen=null;preview.close();
 };
 function returnHere(){
  const s=inArena?.s;inArena=null;lobby();if(s)restore({...s,at:Date.now()});
 }
 $('back').onclick=()=>{
  if(inArena?.back&&history.state?.olaShelf?.item===inArena.s.item){
   try{if(!inArena.leaving){inArena.leaving=true;history.back()}return}catch{}
  }
  returnHere();
 };
 window.addEventListener('popstate',e=>{
  if(inArena)returnHere();
  else if(mode==='lobby'&&valid(e.state?.olaShelf))restore(e.state.olaShelf);
 });
 window.addEventListener('pageshow',resume);
 function attach(el,item){
  if(!Object.hasOwn(external,item))el.id='pick-'+item;
  el.setAttribute('aria-haspopup','dialog');
  el.onclick=e=>{
   if(Object.hasOwn(external,item)&&(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey))return;
   e.preventDefault();select(item,el);
  };
 }
 for(const [target,item] of [['classic-link','classic'],['flight-bonus','flight']]){
  const el=$(target);
  el.textContent=item==='classic'?'Preview Classic':'Preview Flight';
  attach(el,item);
 }
 attach($('homeward-link'),'homeward');
 for(const item of pocket)attach(nodeOf(item),item);
 return {bind:(el,i)=>attach(el,ids[i])};
}
const shelf=makeShelf();

function openGame(i){
 id=i;mode='ready';$('arena').hidden=false;document.querySelector('header').hidden=$('lobby').hidden=true;
 $('name').textContent=games[i][0];$('help').textContent=games[i][3];board.setAttribute('aria-label',games[i][0]+' • '+games[i][3]);
 reset();controls();render()
}
function reset(){
 s={time:0,points:0,life:3,x:320,dir:0,goal:320,msg:'',flash:0};
 if(id===0)Object.assign(s,{bx:320,by:463,vx:174,vy:-348,blocks:Array.from({length:35},(_,j)=>({x:23+j%7*86,y:48+Math.floor(j/7)*46,live:true}))});
 if(id===1)Object.assign(s,{passed:0,gates:Array.from({length:24},(_,i)=>({x:320+190*Math.sin(i*1.78),y:-i*286-4,w:228-3*i}))});
 if(id===2){let deck=Array.from({length:16},(_,i)=>i%8);for(let i=15;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}Object.assign(s,{deck,matched:new Set(),turned:[],pick:0,wait:0})}
 if(id===3)Object.assign(s,{shots:0,goals:0,flying:0,target:320,keeper:320});
 if(id===4)Object.assign(s,{hits:0,notes:Array.from({length:32},(_,i)=>({lane:[1,0,2,1,1,2,0,1,2,0,1,0,2,2,1,0][i%16],t:1.9+i*.55,done:false}))})
}
function controls(){
 keys.clear();$('hold').disabled=mode!=='play'&&mode!=='paused';$('hold').textContent=mode==='paused'?'Resume':'Pause';
 const bar=$('controls');bar.replaceChildren();
 if(mode!=='play'){button(bar,mode==='paused'?'Resume':mode==='end'?'Play again':'Start',begin,'gold');return}
 if(id===2){button(bar,'Flip selection',()=>flip(s.pick));return}
 const labels=id<2?['◀ Left','Right ▶']:id===3?['1  Left','2  Center','3  Right']:['A','S','D'];
 labels.forEach((v,i)=>{
 let btn=button(bar,v,()=>{if(id>=3)action(i)});
 if(id<2){
 const key=i?'arrowright':'arrowleft';
 btn.onclick=e=>{if(!e.detail)s.goal=clamp(s.x+(i?75:-75),0,640)};
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(key);s.goal=clamp(s.x+(i?60:-60),0,640)};
 btn.onpointercancel=btn.onlostpointercapture=btn.onpointerup=()=>keys.delete(key)
 }
 })
}
function begin(){if(mode==='end')reset();mode='play';quickCue();controls();board.focus({preventScroll:true});tone(660)}
function pause(){if(mode==='play'){mode='paused';quickCue();controls();render()}else if(mode==='paused')begin()}
$('hold').onclick=pause;
window.addEventListener('blur',()=>{if(mode==='play')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause()});
function end(reason){if(mode!=='play')return;s.result=reason;mode='end';quickCue();save();tone(330);controls()}
function feedback(msg,hz){s.msg=msg;s.flash=.52;tone(hz)}
function flip(i){
 if(mode!=='play'||s.wait>0||s.matched.has(i)||s.turned.includes(i)||i<0||i>15)return;
 s.turned.push(i);s.pick=i;tone(330+s.deck[i]*50);
 if(s.turned.length!==2)return;
 const [a,b]=s.turned;
 if(s.deck[a]===s.deck[b]){s.matched.add(a);s.matched.add(b);s.turned=[];s.points+=150;feedback('Match!',780);if(s.matched.size===16){s.points+=Math.ceil(60-s.time)*10;end('Album complete')}}
 else s.wait=.72
}
function action(lane){
 if(mode!=='play')return;
 if(id===3&&!s.flying&&s.shots<10){s.target=146+lane*174;s.flying=.4;s.shots++;s.msg='';tone(175)}
 if(id===4){
 const note=s.notes.find(n=>!n.done&&n.lane===lane&&Math.abs(n.t-s.time)<.2);
 if(!note){s.points=Math.max(0,s.points-20);feedback('Off beat',155);return}
 note.done=true;s.hits++;const perfect=Math.abs(note.t-s.time)<.085;s.points+=perfect?150:80;feedback(perfect?'Perfect':'Good',[392,494,587][lane])
 }
}
function pointer(e){
 const b=board.getBoundingClientRect(),x=(e.clientX-b.left)*640/b.width,y=(e.clientY-b.top)*640/b.height;
 if(mode!=='play')return;
 if(id<2)s.goal=x;
 else if(e.type==='pointerdown'){
 if(id===2){const a=Math.floor((x-20)/150),b=Math.floor((y-20)/150);if(a>=0&&a<4&&b>=0&&b<4)flip(4*b+a)}
 else action(clamp(Math.floor(x*3/640),0,2))
 }
}
board.onpointerdown=e=>{board.setPointerCapture(e.pointerId);pointer(e)};board.onpointermove=e=>{if(e.buttons||e.pointerType==='mouse')pointer(e)};
onkeydown=e=>{
 if(id<0||e.ctrlKey||e.altKey||e.metaKey||e.target instanceof HTMLButtonElement&&['Enter',' '].includes(e.key))return;
 const k=e.key.toLowerCase();
 if(k.startsWith('arrow')||k===' ')e.preventDefault();
 if(e.repeat)return;
 if(k==='p'||k==='escape'){pause();return}
 if(mode!=='play'){if(k==='enter'||k===' ')begin();return}
 keys.add(k);
 if(id===2){let off={arrowleft:-1,arrowright:1,arrowdown:4,arrowup:-4}[k];if(off)s.pick=clamp(s.pick+off,0,15);if(k===' '||k==='enter')flip(s.pick)}
 if(id===3||id===4){let n='123'.indexOf(k);if(n<0)n='asd'.indexOf(k);if(n>=0)action(n)}
};
onkeyup=e=>keys.delete(e.key.toLowerCase());
function step(dt){
 if(mode!=='play')return;
 s.time+=dt;s.flash=Math.max(0,s.flash-dt);
 if(id<2){
 let direction=Number(keys.has('arrowright')||keys.has('d'))-Number(keys.has('arrowleft')||keys.has('a'));
 if(direction)s.goal=s.x+direction*700*dt;
 const pad=id?27:73;s.x=clamp(s.x+clamp(s.goal-s.x,-850*dt,850*dt),pad,640-pad)
 }
 if(id===0){
 let prev=s.by;s.bx+=s.vx*dt;s.by+=s.vy*dt;
 if(s.bx<12||s.bx>628){s.bx=clamp(s.bx,12,628);s.vx=-s.vx}
 if(s.by<12){s.vy=Math.abs(s.vy);s.by=12}
 for(const b of s.blocks){
 if(!b.live||s.bx<b.x-12||s.bx>b.x+90||s.by<b.y-12||s.by>b.y+47)continue;
 b.live=false;s.points+=60;tone(410+s.points/4);
 if(prev<=b.y-12||prev>=b.y+47)s.vy=-s.vy;else s.vx=-s.vx;
 if(s.points===2100)end('Sunset cleared');break
 }
 if(s.vy>0&&prev<544&&s.by>=544&&Math.abs(s.bx-s.x)<83){
 let angle=clamp((s.bx-s.x)/80,-1,1)*1.08;
 if(Math.abs(angle)<.11)angle=s.vx>0?.13:-.13;
 const speed=410+s.points*.047;
 s.vx=speed*Math.sin(angle);s.vy=-speed*Math.cos(angle);s.by=543;tone(255)
 }
 if(s.by>655){if(--s.life===0)end('Out of balls');else Object.assign(s,{bx:s.x,by:425,vy:-355,vx:s.x>320?-170:170})}
 }else if(id===1){
 for(const g of s.gates){
 g.y+=(251+s.time*4.3)*dt;
 if(g.y>=526&&!g.done){
 g.done=true;s.passed++;
 if(Math.abs(g.x-s.x)<g.w/2-17){s.points+=100;feedback('Clear!',620)}
 else{feedback('Miss',180);if(--s.life===0){end('Signal lost');break}}
 if(s.passed===24)end('Orbit complete')
 }
 }
 }else if(id===2){
 if(s.wait>0&&(s.wait-=dt)<=0)s.turned=[];
 if(s.time>=60)end('Time’s up')
 }else if(id===3){
 s.keeper=320+188*Math.sin(s.time*2.8+s.shots*.04);
 if(s.flying>0&&(s.flying-=dt)<=0){
 s.flying=0;let goal=Math.abs(s.target-s.keeper)>111;
 if(goal){s.goals++;s.points+=150}
 feedback(goal?'GOAL!':'Saved',goal?720:185);
 if(s.shots===10)end(s.goals>=6?'Cup winner':'Try for six')
 }
 }else{
 for(const n of s.notes)if(!n.done&&s.time>n.t+.2){n.done=true;feedback('Miss',140)}
 if(s.time>=s.notes.at(-1).t+.65)end(s.hits>=20?'Encore!':'Keep practicing')
 }
}
function render(){
 if(id<0)return;
 let info='';
 if(id===0){
 rect(0,0,640,640,grad(0,640,'#141635','#59245c','#fb7366'));
 stars(640,330);dot(320,403,111,grad(290,222,'#ffea70','#ed5050'));
 for(let i=0;i<6;i++)rect(185,379+i*21,270,3+2*i,'#bd4c6244');
 for(let i=0;i<33;i++){let h=22+Math.cos(i*5)*30+42;rect(i*20,552-h,22,160,'#1a133e');rect(i*20+6,561-h,4,5,'#ff98af')}
 for(const b of s.blocks)if(b.live){rect(b.x,b.y,78,35,colors[(b.y-48)/46],6);rect(b.x+5,b.y+4,68,5,'#ffffff78',3)}
 rect(s.x-73,556,146,20,mint,10);rect(s.x-51,556,102,20,cream,8);dot(s.bx,s.by,12,cream);
 info='♥ '.repeat(s.life)+s.points/60+' / 35'
 }else if(id===1){
 rect(0,0,640,640,grad(0,640,'#0d1c48','#593382'));stars(640,640,120);
 dot(117,103,71,'#ffad72');line(22,141,221,61,gold,12);
 for(let i=0;i<22;i++){let x=(i*393)%645,y=(i*231+s.time*143)%640;line(x,y,x,y+16,'#b0ccff77')}
 for(const g of s.gates)if(g.y>-30&&g.y<660){
 const a=g.x-g.w/2,b=g.x+g.w/2;
 rect(-30,g.y-12,a+30,24,pink,8);rect(b,g.y-12,680-b,24,pink,8);
 rect(a-10,g.y-25,15,50,mint,7);rect(b-5,g.y-25,15,50,mint,7);
 for(let x=a+22;x<b-15;x+=17)dot(x,g.y,3,mint)
 }
 ship(s.x,526,.78);info='♥ '.repeat(s.life)+s.passed+' / 24'
 }else if(id===2){
 rect(0,0,640,640,grad(0,640,'#501d52','#ba5964'));
 for(let i=0;i<16;i++){const x=95+(i%4)*150,y=95+Math.floor(i/4)*150;
 if(i===s.pick)rect(x-73,y-73,146,146,gold,12);
 photo(s.deck[i],x,y,133,s.matched.has(i)||s.turned.includes(i));if(s.matched.has(i))dot(x+49,y+49,8,'#09a583')}
 info=s.matched.size/2+' / 8 • '+Math.max(0,Math.ceil(60-s.time))+'s'
 }else if(id===3){
 rect(0,0,640,640,grad(0,360,'#07243a','#1e615f'));for(let i=0;i<420;i++)dot(i*51.3%640,12+i*i*1.49%118,3,colors[i%6]);
 for(let j=0;j<7;j++)rect(0,120+j*76,640,77,j%2?'#107366':'#11826f');
 rect(50,125,540,219,'#113149bb');for(let i=0;i<=27;i++)line(50+20*i,125,50+20*i,344,'#d7fff455',1);
 for(let j=0;j<12;j++)line(50,125+20*j,590,125+20*j,'#d7fff455',1);
 for(let x of [50,590])rect(x-6,120,12,233,cream);
 rect(44,114,552,14,cream);line(0,354,640,354,cream,5);
 for(let i=0;i<3;i++)label(['1','2','3'][i],146+174*i,164,29,cream);
 let x=s.keeper;
 line(x-23,272,x-36,331,ink,20);line(x+23,272,x+36,331,ink,20);
 line(x-85,208,x,259,gold,19);line(x,259,x+85,208,gold,19);
 rect(x-37,223,74,70,gold,14);dot(x,208,27,'#d8875c');rect(x-25,181,50,13,ink,6);
 for(let k of [-1,1])dot(x+85*k,208,16,cream);
 const p=s.flying?1-s.flying/.4:0;
 dot(320,542,15,cream);ball(320+(s.target-320)*p,522-p*273-52*Math.sin(Math.PI*p),37-21*p);
 info=s.goals+' GOALS • '+s.shots+' / 10'
 }else{
 rect(0,0,640,640,grad(0,640,'#210d46','#842d72'));stars(640,640);
 for(let n=0;n<3;n++){
 let x=115+n*205;
 rect(x-90,0,180,640,'#110f36b0');rect(x-88,0,2,640,colors[n]+'88');
 dot(x,526,48,colors[n]);dot(x,526,42,ink);label('ASD'[n],x,526,30)
 }
 for(let n of s.notes)if(!n.done){
 let y=526-(n.t-s.time)*360;if(y< -40)continue;let x=115+n.lane*205;
 rect(x-61,y-22,122,44,colors[n.lane],20);label('♪',x,y,28,ink)
 }
 info=s.hits+' / 32'
 }
 $('info').textContent=s.points+' PTS  •  '+info;
 if(s.flash>0&&id!==2)label(s.msg,320,id===3?414:386,37,cream);
 if(mode!=='play'){
 rect(0,0,640,640,'#050a2280');
 rect(48,235,544,161,'#0a1029f2',24);
 label(mode==='paused'?'Paused':mode==='end'?s.result:'Ready?',320,287,47);
 label(mode==='end'?s.points+' PTS   /   BEST '+(bestScores(id)[0]||0):mode==='ready'?'Press Start below':'Tap Resume to return',320,351,25,mint)
 }
}
let last=performance.now();
function loop(now){
 let dt=Math.min(.06,(now-last)/1000);last=now;
 if(mode==='play'){while(dt>0){let n=Math.min(dt,1/120);step(n);dt-=n}render()}
 requestAnimationFrame(loop)
}
lobby();requestAnimationFrame(loop);
