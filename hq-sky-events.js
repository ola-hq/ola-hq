/* Finite sky encounters and the billion-mile event. No saved progress or network writes. */
(function(root){'use strict';
 const TAU=Math.PI*2,NOVA_DURATION=12000,CONVERGENCE_DURATION=16000,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 const smooth=n=>{n=clamp(n);return n*n*(3-2*n)},ease=n=>1-Math.pow(1-clamp(n),3),noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 function createCourier(random=Math.random){
  let time=0,began=null,next=12000,encounter=-1;
  const wait=()=>30000+clamp(Number(random())||0)*20000;
  const state=()=>({visible:began!==null,progress:began===null?0:clamp((time-began)/16000),nextIn:Math.max(0,next-time),encounter:Math.max(0,encounter),variant:Math.max(0,encounter)%2});
  return {state,step(ms,active=true){if(!active)return state();time+=Math.max(0,Math.min(250,Number(ms)||0));if(began!==null&&time-began>=16000){began=null;next=time+wait()}else if(began===null&&time>=next){began=time;encounter++}return state()},
   catch(){if(began===null)return false;began=null;next=time+wait();return true}};
 }
 function courierPose(width,height,progress,variant=0,arrival=0){
  const direction=variant%2?-1:1,rx=Math.max(20,width*.5-48),ry=Math.max(20,height*.5-65),arc=Math.min(Math.PI,1440/Math.max(rx,ry)),a=-Math.PI+clamp(arrival)*TAU+direction*clamp(progress)*arc;
  return {x:width/2+Math.cos(a)*rx,y:height/2+Math.sin(a)*ry,angle:Math.atan2(direction*ry*Math.cos(a),-direction*rx*Math.sin(a))*180/Math.PI,scale:.87+Math.sin(a)*.13};
 }
 // Real travel supplies energy, but elapsed frame time bounds decorative speed.
 // The clock holds its last position after the short coast instead of snapping home.
 function createSpinScene(){
  let energy=0,phase=0,interactionPhase=0,age=1000,x=0,y=0;
  return {travel(angle,dx=0,dy=0){if(!Number.isFinite(angle)||angle<=0)return;energy=Math.min(1,Math.max(.38+angle*2,energy+angle*3));age=0;x=Math.max(-6,Math.min(6,x+dx*6));y=Math.max(-4,Math.min(4,y+dy*4))},
   step(ms,reduced=false){const dt=Math.max(0,Math.min(100,Number(ms)||0));age+=dt;if(age>120)energy*=Math.exp(-dt/180);if(energy<.002)energy=0;if(!reduced)phase+=dt*.00022*energy;if(age<=120)interactionPhase+=dt*.00022*energy;return {energy:reduced?0:energy,phase,x:reduced?0:x*energy,y:reduced?0:y*energy}},
   snapshot(){return {energy,phase,x:x*energy,y:y*energy}},get interactionPhase(){return interactionPhase},stop(){energy=0;age=1000;x=y=0}};
 }
 const orbitalTempo=coarse=>coarse?0.65:1.2;
 function spinVesselPose(width,height,phase=0,energy=0,landing=.5){
  const margin=Math.min(width*.42,width<600?118:142),homeX=Math.max(margin,Math.min(width-margin,width*(.23+clamp(landing)*.54))),homeY=height*(.10+clamp(1-landing)*.07);
  return {x:clamp(homeX+Math.sin(phase)*Math.min(width*.22,220),margin,width-margin),y:homeY,angle:0};
 }
 function vesselPose(width,height,time,reduced=false){
  const t=Math.max(0,Number(time)||0)/1000,entry=ease(t/6),loop=smooth(((t-18)%42)/8),wandering=t>18&&((t-18)%42)<8;
  return {x:reduced?width/2:-160+(width/2+160)*entry+(wandering?Math.sin(loop*TAU)*Math.min(90,width*.16):0),y:height*.13+(reduced?0:Math.sin(t*.6)*3+(wandering?(1-Math.cos(loop*TAU))*12:0)),angle:reduced?0:Math.sin(t*.3)*2};
 }
 function novaState(elapsed,reduced=false){
  const t=clamp(Number(elapsed)||0,0,NOVA_DURATION),p=t/NOVA_DURATION;
  return {progress:p,phase:reduced?'still':t<2200?'gather':t<6000?'ignition':t<9500?'bloom':'homeward',collapse:smooth(t/2400),blast:ease((t-2400)/4300),nebula:smooth((t-3900)/3200),returning:smooth((t-8800)/2600),fade:1-smooth((t-11200)/800)};
 }
 const palette=['#85fff1','#b6a0ff','#ffbcdf','#f8d99a','#b5dfff'];
 function drawNova(ctx,{width:w,height:h,elapsed=0,reduced=false,atlas=null,homeward=null}){
  if(!ctx||w<=0||h<=0)return;
  const state=novaState(elapsed,reduced),t=reduced?9000:clamp(elapsed,0,NOVA_DURATION),cx=w/2,cy=h*.49,reach=Math.hypot(w,h)*.65;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#030b19';ctx.fillRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='screen';
  const cloud=reduced?1:state.nebula;
  // Large, soft nebula fields grow behind the stellar ejecta.
  for(let i=0;i<9;i++){
   const a=i*2.399963+(reduced?0:t*.000025),r=reach*(.15+i%3*.12),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.6;
   const radius=reach*(.26+i%2*.1),g=ctx.createRadialGradient(x,y,0,x,y,radius);g.addColorStop(0,palette[i%5]+'99');g.addColorStop(.4,palette[i%5]+'40');g.addColorStop(1,palette[i%5]+'00');
   ctx.globalAlpha=cloud*state.fade;ctx.fillStyle=g;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  // Stars first fall inward, then become a deep, expanding tunnel.
  for(let i=0;i<300;i++){
   const seed=noise(i),a=noise(i+1000)*TAU+(reduced?0:t*.000016),r=reach*(.08+seed);
   let radius=r;if(!reduced){radius=t<2400?r*(1-state.collapse)+8:((r+Math.max(0,t-2800)*(.015+seed*.05))%(reach*1.2))}
   const x=cx+Math.cos(a)*radius,y=cy+Math.sin(a)*radius*.8,tail=!reduced&&t>2800?Math.min(70,Math.max(0,t-2800)*.006)*(1-state.returning*.7):0;
   ctx.globalAlpha=(.22+seed*.65)*state.fade;ctx.strokeStyle=palette[i%5];ctx.fillStyle=i%5?'#cce8f5':'#fff1cf';ctx.lineWidth=.6+seed;
   if(tail){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.cos(a)*tail,y-Math.sin(a)*tail*.8);ctx.stroke()}
   ctx.beginPath();ctx.arc(x,y,.45+seed*1.4,0,TAU);ctx.fill();
  }
  if(!reduced){
   // Four familiar constellations spiral into one core, then return around it.
   for(let i=0;i<4;i++){
    const appear=t<2700?1-state.collapse:state.returning,angle=i*Math.PI/2-Math.PI*.75+(t<2700?state.collapse*1.8:0),r=Math.min(w*.34,h*.36)*appear,size=Math.min(210,w*.22)*(.35+appear*.65);
    const art=i===3?homeward:atlas;ctx.globalAlpha=appear*.8*state.fade;
    if(art?.complete&&art.naturalWidth){const cell=i===3?art.naturalWidth:art.naturalWidth/3;ctx.drawImage(art,i===3?0:i*cell,0,cell,art.naturalHeight,cx+Math.cos(angle)*r-size/2,cy+Math.sin(angle)*r-size/2,size,size)}
   }
   // Continuous ignition bloom: one rise and release, without repeated flashing.
   const ignite=Math.sin(clamp((t-1800)/4500)*Math.PI),core=reach*(.12+state.blast*.95);
   if(ignite>0){
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(1,core));g.addColorStop(0,'#fffdf4');g.addColorStop(.045,'#fff7df');g.addColorStop(.15,'#ffe4b7dd');g.addColorStop(.4,'#83fff08a');g.addColorStop(.72,'#b69aff38');g.addColorStop(1,'#c2a1ff00');ctx.globalAlpha=ignite;ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const flare=ctx.createLinearGradient(0,cy,w,cy);flare.addColorStop(0,'#8affef00');flare.addColorStop(.35,'#9dfff56a');flare.addColorStop(.5,'#fffdf5');flare.addColorStop(.65,'#b49aff6a');flare.addColorStop(1,'#b49aff00');ctx.fillStyle=flare;ctx.globalAlpha=ignite*.8;ctx.fillRect(0,cy-2,w,4);ctx.globalAlpha=ignite*.18;ctx.fillRect(0,cy-12,w,24);
    for(let i=0;i<56;i++){const a=noise(i+2000)*TAU,r=reach*(.14+state.blast*.85)*(.35+noise(i+3000)*.8);ctx.strokeStyle=palette[i%5];ctx.globalAlpha=ignite*(.08+noise(i+4000)*.25);ctx.lineWidth=.8+noise(i+5000)*2;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*25,cy+Math.sin(a)*25);ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.75);ctx.stroke()}
    // Separate expanding plumes give the blast volume rather than a flat particle ring.
    for(let i=0;i<14;i++){const a=noise(i+6000)*TAU,r=reach*state.blast*(.15+noise(i+7000)*.5),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.72,radius=reach*(.08+noise(i+8000)*.12);const plume=ctx.createRadialGradient(x,y,0,x,y,radius);plume.addColorStop(0,palette[i%5]+'c0');plume.addColorStop(.35,palette[i%5]+'70');plume.addColorStop(1,palette[i%5]+'00');ctx.globalAlpha=ignite*.5;ctx.fillStyle=plume;ctx.fillRect(x-radius,y-radius,radius*2,radius*2)}
   }
   // A hot accretion disc gathers before the detonation.
   for(let i=0;i<7;i++){const radius=26+i*15+(1-state.collapse)*Math.min(w,h)*.2;ctx.globalAlpha=(1-state.blast)*.5*state.fade;ctx.strokeStyle=palette[i%5];ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(cx,cy,radius,radius*.26,-.25,0,TAU);ctx.stroke()}
   if(t>2400){
    const burst=clamp((t-2400)/5800);
    for(let i=0;i<900;i++){
     const seed=noise(i+9000),a=noise(i+10000)*TAU,r=Math.pow(burst,.66)*reach*(.2+seed*1.5),warp=Math.sin(a*3+burst*2)*reach*.035*burst;
     const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.7+warp;
     ctx.globalAlpha=Math.sin(Math.PI*burst)*(.45+seed*.55)*state.fade;ctx.strokeStyle=palette[i%5];ctx.lineWidth=.7+(i%3)*.8;
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.cos(a)*(20+seed*95)*burst,y-Math.sin(a)*(20+seed*95)*burst*.7);ctx.stroke();
     if(i%7===0){ctx.fillStyle=palette[i%5];ctx.beginPath();ctx.arc(x,y,1+seed*2.5,0,TAU);ctx.fill()}
    }
    for(let ring=0;ring<5;ring++){const p=clamp((t-2600-ring*180)/5200),r=ease(p)*reach*1.4;ctx.globalAlpha=Math.sin(Math.PI*p)*(.8-ring*.09);ctx.strokeStyle=palette[ring];ctx.lineWidth=1+(1-p)*9;ctx.beginPath();ctx.ellipse(cx,cy,Math.max(.1,r),Math.max(.1,r*(.32+ring*.06)),-.18,0,TAU);ctx.stroke()}
   }
  }
  // A slow wave horizon remains after the shockwave clears.
  for(let band=0;band<8;band++){const r=Math.min(w,h)*(.16+band*.045);ctx.globalAlpha=cloud*(.2-band*.018)*state.fade;ctx.strokeStyle=palette[band%5];ctx.lineWidth=.8;ctx.beginPath();ctx.ellipse(cx,cy+h*.1,r*1.5,r*.32,-.13+(reduced?0:Math.sin(t*.00015)*.08),0,TAU);ctx.stroke()}
  ctx.restore();return state;
 }
 function convergenceState(elapsed,reduced=false){const t=clamp(Number(elapsed)||0,0,CONVERGENCE_DURATION);return {phase:reduced?'still':t<3500?'gather':t<7000?'ignition':t<12000?'bloom':'homeward',arrival:reduced?1:smooth(t/5000),light:reduced?1:smooth((t-2500)/4500),fade:reduced?1:1-smooth((t-14800)/1200)}}
 function drawConvergence(ctx,{width:w,height:h,elapsed=0,reduced=false,atlas=null,homeward=null}){
  if(!ctx||w<=0||h<=0)return;const state=convergenceState(elapsed,reduced),t=reduced?9000:elapsed,cx=w/2,cy=h*.39,r=Math.min(w*.32,h*.23),size=Math.min(160,w*.23,h*.2);
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#030b19';ctx.fillRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='screen';
  for(let i=0;i<180;i++){const x=noise(i)*w,y=noise(i+400)*h;ctx.globalAlpha=(.2+noise(i+600)*.5)*state.fade;ctx.fillStyle=palette[i%5];ctx.beginPath();ctx.arc(x,y,.5+noise(i+800),0,TAU);ctx.fill()}
  const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(1,r*2));glow.addColorStop(0,'#fff0bfbb');glow.addColorStop(.2,'#a8ffdf66');glow.addColorStop(.6,'#9d8fff25');glow.addColorStop(1,'#9d8fff00');ctx.fillStyle=glow;ctx.globalAlpha=state.light*state.fade;ctx.fillRect(0,0,w,h);
  for(let i=0;i<4;i++){const angle=i*TAU/4-Math.PI*.75+(1-state.arrival)*1.2,dist=r*(1+(1-state.arrival)*1.4),x=cx+Math.cos(angle)*dist,y=cy+Math.sin(angle)*dist,art=i===3?homeward:atlas;
   ctx.globalAlpha=state.arrival*state.fade;ctx.strokeStyle=palette[i];ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(cx+(x-cx)*.2,cy+(y-cy)*.7,cx,cy);ctx.stroke();
   if(art?.complete&&art.naturalWidth){const cell=i===3?art.naturalWidth:art.naturalWidth/3;ctx.drawImage(art,i===3?0:i*cell,0,cell,art.naturalHeight,x-size/2,y-size/2,size,size)}
  }
  for(let band=0;band<12;band++){const radius=r*(.22+band*.065),a=reduced?0:t*.00009;ctx.globalAlpha=state.light*(.7-band*.04)*state.fade;ctx.strokeStyle=palette[band%5];ctx.lineWidth=band%3===0?2:1;ctx.beginPath();ctx.ellipse(cx,cy,radius,radius*.38,Math.sin(a+band*.17)*.6,0,TAU);ctx.stroke()}
  // Visitors become a quiet procession through the shared home current.
  for(let i=0;i<8;i++){const a=i*TAU/8+(reduced?0:t*.00022),x=cx+Math.cos(a)*r*1.23,y=cy+Math.sin(a)*r*.9;ctx.globalAlpha=state.light*state.fade;ctx.fillStyle=palette[i%5];ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.restore()}
  ctx.restore();return state;
 }
 function createNova(win,{kind='nova',reduced=()=>false,onClose=()=>{}}={}){
  let scene=null,raf=0,timer=0,began=0,previous=null,atlas=null,homeward=null;
  const doc=win.document,home=kind==='convergence',duration=home?CONVERGENCE_DURATION:NOVA_DURATION,draw=home?drawConvergence:drawNova,stateAt=home?convergenceState:novaState;
  const notify=open=>{if(win.dispatchEvent&&typeof win.CustomEvent==='function')win.dispatchEvent(new win.CustomEvent('ola-stellar-state',{detail:{open}}))};
  function close(){if(!scene)return;win.cancelAnimationFrame(raf);win.clearTimeout(timer);scene.remove();scene=null;doc.body.classList.remove('hq-stellar-open');notify(false);if(previous?.isConnected)previous.focus({preventScroll:true});onClose()}
  function open(){
   if(scene)return;previous=doc.activeElement;const still=reduced();scene=doc.createElement('dialog');scene.className='hq-stellar-event';scene.dataset.kind=kind;scene.setAttribute('aria-labelledby','hq-stellar-title');scene.setAttribute('data-analytics-ignore','');
   scene.innerHTML='<canvas aria-hidden="true"></canvas><div class="stellar-copy"><p class="stellar-kicker">OLA UNIVERSE / ONE BILLION MILES</p><h2 id="hq-stellar-title">And then,<br>everything.</h2><p class="stellar-home">Still finding our way home.</p></div><button type="button" class="stellar-exit">Return to orbit</button>';
   if(home)scene.innerHTML='<canvas aria-hidden="true"></canvas><div class="stellar-copy"><p class="stellar-kicker">THE HOME CURRENT / 10:16</p><h2 id="hq-stellar-title">Every wave.<br>One home.</h2><p class="stellar-home">Some dates keep bringing us home.</p></div><button type="button" class="stellar-exit">Return to orbit</button>';
   scene.querySelector('button').addEventListener('click',close);scene.addEventListener('cancel',e=>{e.preventDefault();close()});doc.body.append(scene);scene.showModal();doc.body.classList.add('hq-stellar-open');notify(true);
   const canvas=scene.querySelector('canvas'),ctx=canvas.getContext('2d');
   function resize(){if(!scene)return;const d=Math.min(win.devicePixelRatio||1,1.5);canvas.width=win.innerWidth*d;canvas.height=win.innerHeight*d;ctx?.setTransform(d,0,0,d,0,0)}
   resize();began=win.performance.now();
   if(typeof win.Image==='function'){const base=new URL('.',doc.querySelector('script[src*="hq-sky-events.js"]').src);atlas=new win.Image();atlas.onload=()=>{if(scene&&still)draw(ctx,{width:win.innerWidth,height:win.innerHeight,reduced:true,atlas,homeward})};atlas.src=new URL('assets/living-sky-20261127/ola-constellations.webp',base).href;homeward=new win.Image();homeward.onload=()=>{if(scene&&still)draw(ctx,{width:win.innerWidth,height:win.innerHeight,reduced:true,atlas,homeward})};homeward.src=new URL('assets/living-sky-20261127/ola-homeward.webp',base).href}
   let last=0;function frame(now){if(!scene)return;if(doc.hidden){close();return}const elapsed=Math.max(0,now-began);if(now-last>=33){last=now;const state=stateAt(elapsed,still);scene.dataset.phase=state.phase;draw(ctx,{width:win.innerWidth,height:win.innerHeight,elapsed,reduced:still,atlas,homeward})}if(elapsed<duration&&!still)raf=win.requestAnimationFrame(frame);else if(!still)close()}
   scene.dataset.phase=still?'still':'gather';draw(ctx,{width:win.innerWidth,height:win.innerHeight,reduced:still,atlas,homeward});if(!still)raf=win.requestAnimationFrame(frame);timer=win.setTimeout(close,still?8000:duration+500);
  }
  win.addEventListener('pagehide',close);doc.addEventListener('visibilitychange',()=>{if(doc.hidden)close()});win.addEventListener('resize',()=>{if(scene){const canvas=scene.querySelector('canvas'),d=Math.min(win.devicePixelRatio||1,1.5),ctx=canvas.getContext('2d');canvas.width=win.innerWidth*d;canvas.height=win.innerHeight*d;ctx?.setTransform(d,0,0,d,0,0);draw(ctx,{width:win.innerWidth,height:win.innerHeight,elapsed:win.performance.now()-began,reduced:reduced(),atlas,homeward})}});
  return {open,close,get active(){return !!scene}};
 }
 const api={createCourier,courierPose,vesselPose,createSpinScene,orbitalTempo,spinVesselPose,novaState,drawNova,convergenceState,drawConvergence,createNova,NOVA_DURATION,CONVERGENCE_DURATION};root.OLASkyEvents=Object.freeze(api);if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
