/* Local, fictional space mileage. Measures real rotation and supplies a bounded release boost. */
(function(root){'use strict';
 const assetBase=new URL('.',typeof document!=='undefined'?document.currentScript.src:'https://test.invalid/');
 const {progress}=typeof module!=='undefined'?require('./hq-orbit-progress.js'):root.OLAOrbitProgress;
 const Sky=typeof module!=='undefined'?require('./hq-sky-events.js'):root.OLASkyEvents;
 const TAU=Math.PI*2,KEY='ola-hq-orbit-v1';
 const rewards=[
  {id:'first-orbit',seconds:26,constellation:0,title:'The Threshold',note:'Twenty-six seconds in motion. The Threshold finds its place.'},
  {id:'stargazer',seconds:86,constellation:1,title:'The First Wave',note:'One minute and twenty-six seconds in motion. The First Wave comes home.'},
  {id:'wave-rider',seconds:146,constellation:2,title:'Two Currents',note:'Two minutes and twenty-six seconds in motion. Two Currents find their balance.'},
  {id:'deep-space',seconds:206,constellation:3,title:'Homeward',note:'Three minutes and twenty-six seconds in motion. The four corners are complete.'},
  {id:'convergence',seconds:616,title:'The Home Current',note:'Ten minutes and sixteen seconds. Every wave finds its way home.'},
  {id:'big-bang',miles:1e9,title:'And then, everything',note:'A billion miles. Every world begins again.'}
 ];
 function clean(raw){const n=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,v)):0;return {radians:n(raw?.radians,1e10),seconds:n(raw?.seconds,1e9)}}
 function distance(a,b){if(!Array.isArray(a)||!Array.isArray(b)||a.length!==4||b.length!==4||![...a,...b].every(Number.isFinite))return 0;const na=Math.hypot(...a),nb=Math.hypot(...b);if(!na||!nb)return 0;return 2*Math.acos(Math.min(1,Math.abs(a.reduce((s,v,i)=>s+v*b[i],0)/(na*nb))))}
 function unlocked(state){const s=clean(state);return rewards.filter(r=>r.miles?progress(s).miles>=r.miles:r.turns?s.radians/TAU+1e-8>=r.turns:s.seconds>=r.seconds)}
 function create(raw){let state=clean(raw);return {add(a,b,ms){const angle=distance(a,b);if(angle<1e-6)return 0;state.radians+=angle;state.seconds+=Math.max(0,Math.min(80,Number(ms)||0))/1000;return angle},snapshot:()=>({...state}),replace(raw){state=clean(raw)}}}
 const novaPhase=(now,began)=>Math.max(0,Math.min(1,(now-began)/Sky.NOVA_DURATION));
 const skyLevel=raw=>{const seconds=clean(raw).seconds;return rewards.filter(r=>Number.isInteger(r.constellation)&&seconds>=r.seconds).length};
 const clock=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
 const api={create,clean,distance,unlocked,rewards,KEY,TAU,novaPhase,progress,skyLevel,clock};if(typeof module!=='undefined')module.exports=api;
 if(!root.document)return;
 const doc=root.document,anchor=doc.querySelector('.portal-globe-door,#hero-world-jump'),stage=anchor?.closest('.globe-stage');if(!stage)return;
 let memory=clean(null);
 const motion=root.matchMedia('(prefers-reduced-motion: reduce)'),ledger=create(read()),seen=new Set(unlocked(ledger.snapshot()).map(r=>r.id));
 const moments=root.OLAJourney?.create(stage,{reduced:()=>motion.matches});
 let pending={radians:0,seconds:0},saved=ledger.snapshot(),saveTimer=0,paintTimer=0,noticeTimer=0,raf=0,lastFrame=0,visible=true,energy=0,lastTravel=0,nextMeteor=0,meteor=null,fieldTurn=0,passageOpen=false,lastSkyFrame=0,skyTime=0,novaOpen=false,eventQueue=[];
 const courier=Sky.createCourier(),space=Sky.createSpinScene(),residentLanding=Math.random();let courierEncounter=-1,courierArrival=0;
 function read(){try{const raw=root.localStorage.getItem(KEY);if(raw!==null)memory=clean(JSON.parse(raw))}catch{}return {...memory}}
 function flush(){clearTimeout(saveTimer);saveTimer=0;if(!pending.radians&&!pending.seconds)return;const latest=read();const merged={radians:Math.min(1e10,latest.radians+pending.radians),seconds:Math.min(1e9,latest.seconds+pending.seconds)};try{root.localStorage.setItem(KEY,JSON.stringify(merged))}catch{}memory=merged;pending={radians:0,seconds:0};saved=merged;ledger.replace(merged)}
 const canvas=doc.createElement('canvas');canvas.className='hq-cosmos-sky';canvas.setAttribute('aria-hidden','true');stage.prepend(canvas);const ctx=canvas.getContext('2d');
 const panel=doc.createElement('details');panel.className='hq-orbit-log';panel.setAttribute('data-analytics-ignore','');panel.innerHTML='<summary><span class="hq-orbit-dot" aria-hidden="true">✦</span> Your passage <span class="hq-orbit-mileage">0 space mi</span></summary><div class="hq-orbit-body"><p class="hq-orbit-heading">A little further from ordinary.</p><div class="hq-orbit-stats"><span><strong data-orbit="turns">0</strong>orbits</span><span><strong data-orbit="time">0:00</strong>in motion</span></div><p class="hq-orbit-next"></p><ul class="hq-orbit-badges"></ul><p class="hq-orbit-footnote">Space miles are a measure of curiosity. Start at 1,000 per orbit; the rate doubles every 2,260 orbits, up to 67,108,864×. Completed orbits also build a gentle flick boost. Your turns and their coast count in any direction; waiting earns nothing. Constellations arrive at 0:26, 1:26, 2:26 and 3:26 of actual motion. The Home Current opens at 10:16; the billion-mile supernova is a separate distance milestone. Coasting counts; idle time does not. Earlier motion stays with you. Saved in this browser on this device.</p></div>';
 stage.append(panel);const mileage=panel.querySelector('.hq-orbit-mileage'),turns=panel.querySelector('[data-orbit="turns"]'),time=panel.querySelector('[data-orbit="time"]'),next=panel.querySelector('.hq-orbit-next'),badges=panel.querySelector('.hq-orbit-badges');
 const notice=doc.createElement('div');notice.className='hq-orbit-notice';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');notice.setAttribute('aria-atomic','true');stage.append(notice);
 const vessel=doc.createElement('div');vessel.className='hq-transit-vessel';vessel.setAttribute('aria-hidden','true');
 const vesselArt=doc.createElement('img');vesselArt.src=new URL('assets/living-sky-20261127/ola-passage-vessel.webp',assetBase).href;vesselArt.alt='';vesselArt.width=2172;vesselArt.height=724;vessel.append(vesselArt);
 const ship=doc.createElement('button');ship.type='button';ship.className='hq-orbit-courier';ship.setAttribute('aria-label','Catch the orbiting courier');ship.setAttribute('data-analytics-ignore','');ship.hidden=true;ship.dataset.courierVariant='0';
 const courierArt=doc.createElement('img');courierArt.src=new URL('assets/living-sky-20261127/ola-passage-vessel.webp',assetBase).href;courierArt.alt='';courierArt.width=2172;courierArt.height=724;ship.append(courierArt);
 const aurora=doc.createElement('div');aurora.className='hq-cosmos-aurora';aurora.setAttribute('aria-hidden','true');stage.prepend(aurora);
 const board=doc.createElement('div');board.className='hq-leaderboard';panel.querySelector('.hq-orbit-body').append(board);const boardScript=doc.createElement('script');boardScript.src=new URL('hq-orbit-board.js?v=20261129-current1',assetBase).href;doc.head.append(boardScript);
 const replay=doc.createElement('button');replay.type='button';replay.className='hq-supernova-replay';replay.textContent='Replay supernova';replay.hidden=true;replay.addEventListener('click',supernova);panel.querySelector('.hq-orbit-body').append(replay);
 stage.append(vessel,ship);
 function catchCourier(){
  if(!visible||doc.hidden||passageOpen||novaOpen||!courier.catch())return;
  ship.hidden=true;panel.open=false;moments?.dismiss();flush();root.OLAPassage?.open(anchor);
 }
 ship.addEventListener('click',catchCourier);
 root.addEventListener('ola-passage-state',e=>{passageOpen=e.detail?.open===true;if(passageOpen)pause();else{lastSkyFrame=0;start();paint()}});
 function announce(title,note){if(moments){moments.show({title,note,kicker:'OLA HQ / OUR WAVES, ONE HOME',tone:'sea'});return}notice.replaceChildren();const strong=doc.createElement('strong'),span=doc.createElement('span');strong.textContent=title;span.textContent=note;notice.append(strong,span);notice.classList.add('is-visible');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.classList.remove('is-visible'),6500)}
 let revealTimer=0,renderedMoments='';
 function revealLog(){panel.classList.add('is-active');if(!revealTimer)revealTimer=setTimeout(concealLog,1000)}
 function concealLog(){revealTimer=0;if(root.performance.now()-lastTravel<5000)revealTimer=setTimeout(concealLog,1000);else panel.classList.remove('is-active')}
 function paint(){paintTimer=0;const s=ledger.snapshot(),earned=unlocked(s),ids=new Set(earned.map(r=>r.id));mileage.textContent=Math.floor(progress(s).miles).toLocaleString()+' space mi';turns.textContent=(s.radians/TAU).toFixed(1);panel.dataset.orbitMultiplier=String(progress(s).multiplier);panel.dataset.flickBoost=progress(s).boost.toFixed(3);const sec=Math.floor(s.seconds);time.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  const target=rewards.find(r=>!ids.has(r.id));next.textContent=target?(target.miles?(target.miles-Math.floor(progress(s).miles)).toLocaleString()+' space miles':target.turns?Math.max(0,target.turns-s.radians/TAU).toFixed(1)+' orbits':clock(Math.max(0,Math.ceil(target.seconds-s.seconds)))+' in motion')+' until '+target.title+'.':'Every passage leaves a little light. All six discoveries are yours.';
  const momentSignature=rewards.map(r=>ids.has(r.id)?'1':'0').join('');if(momentSignature!==renderedMoments){renderedMoments=momentSignature;badges.replaceChildren();for(const r of rewards){const li=doc.createElement('li');li.classList.toggle('is-earned',ids.has(r.id));if(ids.has(r.id)&&r.id!=='big-bang'){const b=doc.createElement('button');b.type='button';b.textContent=r.title+(r.seconds?' · '+clock(r.seconds):'');b.setAttribute('aria-label','Revisit '+r.title);b.addEventListener('click',()=>{panel.open=false;if(r.id==='convergence')homeCurrent();else moments?.show(r.id)});li.append(b)}else li.textContent=r.title+(r.seconds?' · '+clock(r.seconds):'');badges.append(li)}}
  const fresh=earned.filter(r=>!seen.has(r.id));for(const r of fresh)seen.add(r.id);
  for(const r of fresh){if(r.id==='big-bang'||r.id==='convergence'){if(!eventQueue.includes(r.id))eventQueue.push(r.id)}else if(moments)moments.show(r.id);else announce(r.title,r.note)}
  replay.hidden=!ids.has('big-bang');
  stage.dataset.orbitLevel=ids.has('deep-space')?'deep':ids.has('stargazer')?'stars':ids.has('first-orbit')?'first':'new';stage.classList.toggle('has-golden-orbit',ids.has('wave-rider'));
  stage.dataset.skyCount=String(skyLevel(s));
  if(motion.matches)draw(root.performance.now());playNextEvent();
 }
 // Deliberate rotation only: reset, idle time, hidden time and merely opening the log earn nothing.
 function travel(a,b,ms){if(doc.hidden||!visible||passageOpen||novaOpen||stage.closest('[hidden]'))return;const before=ledger.snapshot(),angle=ledger.add(a,b,ms);if(!angle)return;const s=ledger.snapshot();pending.radians+=s.radians-before.radians;pending.seconds+=s.seconds-before.seconds;lastTravel=root.performance.now();revealLog();energy=Math.min(1,energy+angle*1.8);fieldTurn+=angle;space.travel(angle,b[1]-a[1],b[0]-a[0]);if(!saveTimer)saveTimer=setTimeout(flush,3000);if(!paintTimer)paintTimer=setTimeout(paint,200);start()}
 root.OLACosmos=Object.freeze({travel,save:flush,boost:()=>progress(ledger.snapshot()).boost,scene:()=>motion.matches?{energy:0,phase:0,x:0,y:0}:space.snapshot()});
 let w=0,h=0,stars=[];
 function resize(){const r=stage.getBoundingClientRect();w=r.width;h=r.height;const d=Math.min(root.devicePixelRatio||1,1.5);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx?.setTransform(d,0,0,d,0,0);stars=Array.from({length:Math.min(240,Math.round(w*h/4500))},()=>({x:Math.random()*w,y:Math.random()*h,r:.4+Math.random()*1.1,p:Math.random()*TAU}));if(ctx)draw(root.performance.now())}
 function draw(now){if(!ctx||!w||!h)return;ctx.clearRect(0,0,w,h);const dt=lastSkyFrame?Math.max(0,Math.min(250,now-lastSkyFrame)):0;lastSkyFrame=now;const scene=space.step(dt,motion.matches),liveEnergy=scene.energy,cx=w/2,cy=h/2;skyTime+=dt*liveEnergy;stage.style.setProperty('--cosmic-energy',liveEnergy.toFixed(3));stage.style.setProperty('--cosmic-breath',(liveEnergy*(.5+.5*Math.sin(skyTime/1600))).toFixed(3));
  if(!motion.matches){ctx.save();ctx.globalCompositeOperation='screen';for(let lane=0;lane<3;lane++){const a=skyTime/13000+lane*2.1,r=Math.min(w*.38,280)+lane*24;ctx.strokeStyle=['#74e8dc','#dcc08c','#8eb8d4'][lane];ctx.globalAlpha=.012+liveEnergy*.24;ctx.lineWidth=1+liveEnergy*2;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=12;ctx.beginPath();ctx.ellipse(cx+Math.sin(a)*15,cy,r,r*.35,a*.2,0,Math.PI*1.7);ctx.stroke()}ctx.restore()}
  for(const s of stars){const dx=s.x-cx,dy=s.y-cy,near=Math.max(0,1-Math.hypot(dx,dy)/Math.max(w,h)*1.5),angle=liveEnergy*near*.2*Math.sin(fieldTurn*.25),x=cx+dx*Math.cos(angle)-dy*Math.sin(angle),y=cy+dx*Math.sin(angle)+dy*Math.cos(angle);ctx.fillStyle='rgba(207,229,246,'+(motion.matches?.45:.3+Math.sin(skyTime/2200+s.p)*.18)+')';ctx.beginPath();ctx.arc(x,y,s.r,0,TAU);ctx.fill();if(liveEnergy>.08){ctx.strokeStyle=s.p>3?'rgba(111,244,242,'+liveEnergy*near*.8+')':'rgba(205,145,255,'+liveEnergy*near*.7+')';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-dy*.22*liveEnergy*near,y+dx*.22*liveEnergy*near);ctx.stroke()}}
  root.OLAJourney?.sky(ctx,{width:w,height:h,level:Number(stage.dataset.skyCount||0),now:skyTime,reduced:motion.matches,energy:liveEnergy});
  if(!motion.matches){if(!nextMeteor)nextMeteor=skyTime+5000+Math.random()*8000;if(liveEnergy>.06&&skyTime>nextMeteor){meteor={at:skyTime,x:w*(.2+Math.random()*.55),y:h*.12};nextMeteor=skyTime+16000+Math.random()*16000}if(meteor){const t=(skyTime-meteor.at)/1000;if(t<1){const x=meteor.x+t*300,y=meteor.y+t*150;ctx.save();const trail=ctx.createLinearGradient(x,y,x-110,y-55);trail.addColorStop(0,'#d9ffff');trail.addColorStop(.35,'#7ff4f0');trail.addColorStop(1,'#bb6fff00');ctx.globalAlpha=Math.sin(t*Math.PI)*.85;ctx.strokeStyle=trail;ctx.shadowColor='#8ce6ff';ctx.shadowBlur=14;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-110,y-55);ctx.stroke();ctx.restore()}else meteor=null}
  }
  const v=Sky.spinVesselPose(w,h,scene.phase,liveEnergy,residentLanding);vessel.style.left=v.x+'px';vessel.style.top=v.y+'px';vessel.style.transform='translate(-50%,-50%) rotate('+v.angle+'deg)';
  const f=courier.step(dt,!passageOpen&&!novaOpen&&!doc.hidden&&visible);ship.hidden=!f.visible;stage.dataset.courierWindow=f.visible?'open':'waiting';
  if(f.visible){if(courierEncounter!==f.encounter){courierEncounter=f.encounter;courierArrival=Math.random();ship.dataset.courierVariant=String(f.variant)}const p=Sky.courierPose(w,h,motion.matches?.25:f.progress,f.variant,courierArrival);ship.style.left=p.x+'px';ship.style.top=p.y+'px';ship.style.transform='translate(-50%,-50%) rotate('+(motion.matches?0:p.angle)+'deg)';courierArt.style.transform='scale('+p.scale+')'}
  else if(doc.activeElement===ship)anchor.focus({preventScroll:true});
  energy=liveEnergy;
 }
 function finishEvent(kind){novaOpen=false;announce(kind==='convergence'?'Every wave. One home.':'Still finding our way home.',kind==='convergence'?'Some dates keep bringing us home.':'A billion miles. Every world carries a little of your light.');paint();start()}
 const nova=Sky.createNova(root,{reduced:()=>motion.matches,onClose:()=>finishEvent('nova')});
 const convergence=Sky.createNova(root,{kind:'convergence',reduced:()=>motion.matches,onClose:()=>finishEvent('convergence')});
 function playNextEvent(){if(novaOpen||passageOpen||doc.hidden||!visible||stage.closest('[hidden]')||!eventQueue.length)return;const id=eventQueue.shift();moments?.dismiss();panel.open=false;novaOpen=true;pause();(id==='convergence'?convergence:nova).open()}
 function supernova(){if(novaOpen)return;if(!eventQueue.includes('big-bang'))eventQueue.push('big-bang');playNextEvent()}
 function homeCurrent(){if(novaOpen)return;if(!eventQueue.includes('convergence'))eventQueue.push('convergence');playNextEvent()}
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!nova.active&&!convergence.active)moments?.dismiss()});
 function tick(now){raf=0;if(!visible||doc.hidden||passageOpen||novaOpen||stage.closest('[hidden]'))return;if(now-lastFrame>=(motion.matches?200:40)){lastFrame=now;draw(now)}raf=root.requestAnimationFrame(tick)}
 function start(){if(!raf&&visible&&!doc.hidden&&!passageOpen&&!novaOpen&&!stage.closest('[hidden]'))raf=root.requestAnimationFrame(tick)}
 function pause(){moments?.dismiss();root.cancelAnimationFrame(raf);raf=0;energy=0;space.stop();stage.style.setProperty('--cosmic-energy','0');stage.style.setProperty('--cosmic-breath','0');meteor=null;lastSkyFrame=0;flush()}
 if(typeof IntersectionObserver!=='undefined')new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){start();paint()}else pause()}).observe(stage);
 if(typeof MutationObserver!=='undefined'){const universe=doc.getElementById('universe');if(universe)new MutationObserver(()=>{if(universe.hidden)pause();else start()}).observe(universe,{attributes:true,attributeFilter:['hidden']})}
 root.addEventListener('resize',resize,{passive:true});root.addEventListener('pagehide',pause);root.addEventListener('pageshow',start);doc.addEventListener('visibilitychange',()=>{if(doc.hidden)pause();else start()});motion.addEventListener('change',()=>{pause();paint();start()});root.addEventListener('storage',e=>{if(e.key===KEY){flush();saved=read();ledger.replace(saved);paint()}});panel.addEventListener('toggle',paint);
 resize();root.OLAJourney?.load(()=>draw(root.performance.now()));paint();start();
})(typeof window!=='undefined'?window:globalThis);
