const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),cp=require('node:child_process');
const dir=__dirname,mod={exports:{}};vm.runInNewContext(fs.readFileSync(path.join(dir,'lore-core.js'),'utf8'),{module:mod,URL});const C=mod.exports;
test('random starts remain within 10–40 seconds, including hostile random values',()=>{assert.equal(C.delay(()=>0),10000);assert.equal(C.delay(()=>1),40000);assert.equal(C.delay(()=>NaN),10000);for(let i=-10;i<110;i++)assert.ok(C.delay(()=>i/100)>=10000&&C.delay(()=>i/100)<=40000)});
test('a pass lasts two active seconds and the next start is spaced from its start',()=>{const f=C.createFlyby(()=>0);for(let i=0;i<9;i++)f.step(1000);assert.equal(f.state().visible,false);f.step(1000);assert.equal(f.state().progress,0);f.step(1000);assert.equal(f.state().progress,.5);f.step(1000);assert.equal(f.state().visible,false);for(let i=0;i<8;i++)f.step(1000);assert.equal(f.state().visible,true)});
test('hidden and held time never advances the vessel',()=>{const f=C.createFlyby(()=>0);const before=JSON.stringify(f.state());for(let i=0;i<100;i++)f.step(1000,false);assert.equal(JSON.stringify(f.state()),before);f.summon();f.step(400);f.hold(true);const held=JSON.stringify(f.state());f.step(1000);assert.equal(JSON.stringify(f.state()),held);f.hold(false);f.step(400);assert.equal(f.state().progress,.4)});
test('preview summon is local and does not create any progress ledger',()=>{const f=C.createFlyby(()=>.5);assert.equal(f.summon().visible,true);assert.equal(Object.hasOwn(C,'localStorage'),false);assert.equal(Object.hasOwn(C,'mileage'),false)});
test('constellations fade on separate slow cycles and remain fully still in reduced motion',()=>{const seen=new Set();for(let i=0;i<4;i++){seen.add(C.constellationOpacity(12000,i));for(let t=0;t<100000;t+=317){const n=C.constellationOpacity(t,i);assert.ok(n>=.045&&n<=.9550001);assert.equal(C.constellationOpacity(t,i,true),1)}}assert.equal(seen.size,4)});
test('return greetings require both page verification and the frame load, plus dwell',()=>{for(const loaded of [false,true])for(const verified of [false,true]){const v=C.createVisits(),id=v.begin('cinema',0);if(loaded)v.loaded(id);if(verified)v.verified(id,C.ORIGIN+C.worlds.cinema.path);assert.equal(!!v.finish(1200),loaded&&verified)}const v=C.createVisits(),id=v.begin('polaroid',0);v.loaded(id);v.verified(id,C.ORIGIN+C.worlds.polaroid.path);assert.equal(v.finish(999),null)});
test('a failed or redirected page cannot earn a return greeting',()=>{for(const url of ['https://example.com/ola-hq/wave-26.html','https://ola-hq.github.io/ola-hq/not-a-world/','bad']){const v=C.createVisits(),id=v.begin('wave26',0);v.loaded(id);v.verified(id,url);assert.equal(v.finish(2000),null)}});
test('stale frame/network completions cannot bless a newer world visit',()=>{const v=C.createVisits(),first=v.begin('cinema',0);v.begin('polaroid',10);v.loaded(first);v.verified(first,C.ORIGIN+C.worlds.cinema.path);assert.equal(v.finish(3000),null)});
test('cancellation and empty return do not manufacture a greeting',()=>{const v=C.createVisits();assert.equal(v.begin('constructor',0),null);assert.equal(v.finish(2000),null);const id=v.begin('amor',0);v.loaded(id);v.verified(id,C.ORIGIN+C.worlds.amor.path);v.cancel();assert.equal(v.finish(5000),null)});
test('each world greeting is specific and appears once per sample session',()=>{const v=C.createVisits();for(const [key,w]of Object.entries(C.worlds)){let id=v.begin(key,0);v.loaded(id);v.verified(id,C.ORIGIN+w.path);const result=v.finish(2000);assert.equal(result.key,key);assert.equal(result.greeting,w.greeting);id=v.begin(key,3000);v.loaded(id);v.verified(id,C.ORIGIN+w.path);assert.equal(v.finish(5000),null)}assert.equal(new Set(Object.values(C.worlds).map(w=>w.greeting)).size,6)});
test('the cabin has three unmarked natural regions, not exposed collectible menus',()=>{const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');for(const key of ['chair','bar','window'])assert.ok(html.includes('data-secret="'+key+'"'));assert.ok(!html.includes('data-secret="ticket"'));assert.ok(!html.includes('data-secret="record"'));assert.ok(html.includes('Preview controls and notes'));assert.ok(html.includes('data-analytics-ignore'))});
test('controller does not persist progress or invoke pilot/backend/sound systems',()=>{const js=fs.readFileSync(path.join(dir,'lore-preview.js'),'utf8');assert.doesNotMatch(js,/localStorage|sessionStorage|supabase|hq-orbit-board|AudioContext|new Audio/);assert.ok(js.includes("method:'HEAD'"));assert.ok(js.includes("credentials:'omit'"));assert.ok(js.includes("once:true"));assert.ok(js.includes('requestAnimationFrame'));new vm.Script(js)});
test('both preview images decode as real PNG headers, not incomplete uploads',()=>{for(const [name,width,height]of [['cabin.png',1672,941],['secret-rooms.png',2172,724]]){const b=fs.readFileSync(path.join(dir,'assets',name));assert.equal(b.subarray(1,4).toString(),'PNG');assert.equal(b.readUInt32BE(16),width);assert.equal(b.readUInt32BE(20),height);assert.ok(b.length>100000)}});
test('the bundle contains no external scripts or styles, and no production tracking',()=>{cp.execFileSync(process.execPath,[path.join(dir,'build-preview.cjs')],{cwd:path.resolve(dir,'../..'),stdio:'pipe'});const html=fs.readFileSync(path.resolve(dir,'../../preview-dist/OLA-HQ-hidden-currents-preview.html'),'utf8');assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"/);assert.ok(html.includes('data:image/png;base64,'));assert.doesNotMatch(html,/analytics\.js|hq-orbit-board\.js|hq-cosmos\.js/);const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,7);for(const s of scripts)new vm.Script(s[1]);assert.ok(html.includes("globeMomentum='gesture'"))});
test('lore integration stays within landing, artwork and scene files',{skip:!process.env.LORE_HEAD_SHA},()=>{const files=cp.execFileSync('git',['diff','--name-only',(process.env.LORE_BASE_SHA||'e85f2e040553b3039795d4644f6902f47de4f08d')+'...'+process.env.LORE_HEAD_SHA],{cwd:path.resolve(dir,'../..'),encoding:'utf8'}).trim().split('\n');for(const f of files)assert.ok(f.startsWith('labs/lore-preview/')||f.startsWith('assets/portals-20261124/collectibles-')||f==='assets/living-sky-20261127/ola-orbit-courier-violet.svg'||f==='assets/living-sky-20261127/ola-orbit-courier.svg'||['.github/workflows/lore-preview.yml','.github/workflows/publish-site.yml','scripts/hq-passage.test.cjs','scripts/hq-portals.test.mjs','scripts/hq-cosmos.test.cjs','scripts/hq-journey.test.cjs','scripts/hq-world-portals.test.mjs','scripts/build-public-site.mjs','index.html','app/index.html','hq-cosmos.css','hq-cosmos.js','hq-globe.js','hq-journey.js','hq-orbit-progress.js','hq-world-portals.js','hq-passage.js','hq-sky-events.js','scripts/hq-sky-events.test.cjs','more-waves.html','orbit/index.html','docs/LANDING_RECOVERY_2026-11-29.md'].includes(f),f)});

test('walkthrough visits every hidden room and ends without an endless replay',()=>{
 const t=C.createWalkthrough(),seen=new Set();t.start();let count=0;
 while(t.state().running&&count++<100){seen.add(t.state().step.scene);t.step(1000)}
 assert.ok(count<100);assert.deepEqual([...seen],['ship','cabin','chair','bar','window','star']);assert.equal(t.state().running,false);assert.equal(t.state().index,-1)
});
test('paused or hidden walkthroughs retain their exact point; stopping cancels future scenes',()=>{
 const t=C.createWalkthrough();t.start();t.step(700);t.pause(true);const paused=t.state();
 for(let i=0;i<80;i++)t.step(1000);assert.deepEqual(t.state(),paused);
 t.pause(false);const visible=t.state();for(let i=0;i<80;i++)t.step(1000,false);assert.deepEqual(t.state(),visible);
 t.step(700);assert.equal(t.state().elapsed,1400);t.stop();for(let i=0;i<80;i++)t.step(1000);assert.equal(t.state().running,false);assert.equal(t.state().index,-1);
 t.start();assert.equal(t.state().index,0);assert.equal(t.state().elapsed,0)
});
test('walkthrough tolerates invalid clock input and bounds one frame of delayed time',()=>{
 const t=C.createWalkthrough();t.start();t.step(NaN);t.step(-100);assert.equal(t.state().elapsed,0);t.step(100000);assert.equal(t.state().elapsed,1000)
});
test('preview keeps replay explicit, loads rooms before reveal, and retains escape routes',()=>{
 const html=fs.readFileSync(path.join(dir,'index.html'),'utf8'),js=fs.readFileSync(path.join(dir,'lore-preview.js'),'utf8'),css=fs.readFileSync(path.join(dir,'lore-preview.css'),'utf8');
 assert.ok(html.includes('id="watch-walkthrough"'));assert.ok(html.includes('data-tour-stop'));assert.ok(html.includes('data-tour-pause'));
 assert.ok(js.includes('await prepareArt()'));assert.ok(js.includes('sceneRevision'));assert.ok(js.includes('tourRevision'));assert.ok(js.includes('visibilitychange'));
 assert.ok(html.includes('aria-label="Passage"'));assert.ok(css.includes('prefers-reduced-motion:reduce'));assert.ok(js.includes('C.fitPanorama'));
 assert.ok(!js.includes('startWalkthrough();'));assert.ok(js.includes('fly.step(1000)'))
});

test('sky paint clock keeps a steady 30 paints over 60Hz and 120Hz displays',()=>{
 for(const hz of [60,120]){const clock=C.createPaintClock(30);clock.step(0);let count=0;for(let i=0;i<hz;i++)if(clock.step(1000/hz))count++;assert.equal(count,30)}
});
test('sky paint clock recovers after invalid times and reset',()=>{
 const clock=C.createPaintClock(30);clock.step(0);assert.equal(clock.step(NaN),false);assert.equal(clock.step(Infinity),false);assert.equal(clock.step(-100),false);assert.equal(clock.step(1000/30),true);clock.reset();assert.equal(clock.step(0),true)
});
test('stable scene frame and independent vessel motion replace resize/mask animation',()=>{
 const js=fs.readFileSync(path.join(dir,'lore-preview.js'),'utf8'),css=fs.readFileSync(path.join(dir,'lore-preview.css'),'utf8'),html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 assert.ok(html.includes('class="cabin-artboard"'));assert.ok(css.includes('height:100svh;max-width:none;max-height:none'));assert.ok(css.includes('.secret-room{position:absolute;inset:0'));
 assert.ok(css.includes('backdrop-filter:none'));assert.ok(js.includes('function renderVessel()'));assert.ok(js.includes('translate3d('));assert.ok(js.includes('skyClock.step(dt)'));assert.doesNotMatch(js,/now-last>=40/)
});

test('panorama fitting preserves artwork ratio and covers portrait and landscape viewports',()=>{
 for(const [w,h] of [[390,844],[844,390],[1476,794],[320,568]]){const r=C.fitPanorama(w,h);assert.ok(r.width>=w-1e-6&&r.height>=h-1e-6);assert.ok(Math.abs(r.width/r.height-1672/941)<1e-8);assert.ok(r.scroll>=0&&r.scroll<=r.width-w+1e-6)}
});
test('natural cabin discoveries can pan into view without moving the scene frame',()=>{
 for(const x of [.08,.36,.75]){const r=C.fitPanorama(390,844,x),object=r.width*x-r.scroll;assert.ok(object>=0&&object<=390)}
});

test('production pass begins after four active seconds, lasts ten and holds on contact',()=>{const f=C.createFlyby(()=>.5,{duration:10000,initialDelay:4000});for(let i=0;i<3;i++)f.step(1000);assert.equal(f.state().visible,false);f.step(1000);assert.equal(f.state().visible,true);for(let i=0;i<5;i++)f.step(1000);assert.equal(f.state().progress,.5);f.hold(true);f.step(1000);assert.equal(f.state().progress,.5);f.hold(false);for(let i=0;i<5;i++)f.step(1000);assert.equal(f.state().visible,false)});
