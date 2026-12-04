const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../hq-cosmos.js'),M=require('../hq-globe-motion.js');
test('mileage follows actual quaternion travel across both axes, including coasting',()=>{const l=C.create(),b=M.create();let prev=b.orientation;b.rotate(80,25);l.add(prev,b.orientation,30);b.release(9,6);for(let i=0;i<150;i++){prev=b.orientation;b.step(16);l.add(prev,b.orientation,16)}assert.ok(l.snapshot().radians>8);assert.ok(l.snapshot().seconds>2)});
test('same orientation and opposite quaternion signs earn neither miles nor time',()=>{const l=C.create();for(let i=0;i<100;i++)l.add([0,0,0,1],[0,0,0,-1],80);assert.deepEqual(l.snapshot(),{radians:0,seconds:0})});
test('long frame gaps cannot inflate active time; malformed poses and storage are safe',()=>{const l=C.create({radians:Infinity,seconds:-1});l.add([0,0,0,1],[0,1,0,0],100000);assert.equal(l.snapshot().seconds,.08);assert.equal(C.distance([NaN,0,0,1],[0,0,0,1]),0);assert.equal(C.distance([0,0,0,0],[0,0,0,1]),0);assert.deepEqual(C.clean({radians:'12',seconds:Infinity}),{radians:0,seconds:0})});
test('four constellations use 26-second offsets; homecoming and mileage remain independent',()=>{
 const ids=['first-orbit','stargazer','wave-rider','deep-space'];
 const times=[0,26,86,146,206];for(let i=0;i<=4;i++){const raw={radians:1e5*C.TAU,seconds:times[i]};assert.equal(C.skyLevel(raw),i);assert.deepEqual(C.unlocked({radians:0,seconds:times[i]}).map(r=>r.id),ids.slice(0,i));if(i)assert.equal(C.skyLevel({seconds:times[i]-.001}),i-1)}
 assert.equal(C.skyLevel({radians:1e10,seconds:0}),0);assert.equal(C.unlocked({radians:0,seconds:25.999}).length,0);
 const raw={radians:15*C.TAU,seconds:205.75};assert.deepEqual(C.create(JSON.parse(JSON.stringify(raw))).snapshot(),raw);assert.equal(C.skyLevel(raw),3);
 assert.equal(C.unlocked({seconds:615.999}).some(r=>r.id==='convergence'),false);assert.equal(C.unlocked({seconds:616}).some(r=>r.id==='convergence'),true);assert.equal(C.skyLevel({seconds:616}),4);assert.equal(C.unlocked({seconds:616}).some(r=>r.id==='big-bang'),false);assert.equal(C.clock(86),'1:26');assert.equal(C.clock(616),'10:16');
});
test('both shells share one optional observer and keep sound absent',()=>{for(const p of ['index.html','app/index.html']){const s=fs.readFileSync(p,'utf8');assert.ok(s.includes('hq-cosmos.js?v=20261203-spin-response1'));assert.ok(s.indexOf('hq-cosmos.js')<s.indexOf('hq-globe.js?'));assert.ok(!s.includes('hq-sound.js'))}const s=fs.readFileSync('hq-globe.js','utf8');assert.ok(s.includes('window.OLACosmos?.travel'));assert.ok(s.includes('if(visible&&!document.hidden){ball.release(x,y,boost())'));assert.ok(s.includes('v7.glb?v=20261203-restored1'))});

for(const reduced of [false,true])test('actual globe runtime reports held and release rotation without changing momentum; reduced='+reduced,async()=>{const r=await require('./hq-globe-runtime-fixture.cjs').audit(reduced);assert.ok(r.rotatesWhileHeld);assert.ok(r.postReleaseContinues);assert.ok(r.travel.length>=3);const l=C.create();for(const e of r.travel)l.add(e.a,e.b,e.ms);assert.ok(l.snapshot().radians>0);assert.ok(l.snapshot().seconds>0)});

test('a broken optional mileage observer cannot stop the accepted globe bearing',async()=>{const r=await require('./hq-globe-runtime-fixture.cjs').audit(true,{telemetryThrows:true});assert.ok(r.rotatesWhileHeld);assert.ok(r.postReleaseContinues)});

test('billion-mile reward is reachable without resetting the saved rotations',()=>{const s={radians:19736*C.TAU,seconds:120};assert.ok(C.unlocked(s).some(r=>r.id==='big-bang'));assert.equal(C.clean(s).radians,s.radians);assert.equal(C.unlocked({radians:19735*C.TAU,seconds:0}).some(r=>r.id==='big-bang'),false)});

test('supernova starts safely even when the first RAF timestamp precedes its trigger',()=>{assert.equal(C.novaPhase(99,100),0);assert.equal(C.novaPhase(6100,100),.5);assert.equal(C.novaPhase(99999,100),1)});

test('distance rate doubles at 2,260-orbit crossings without changing actual orbit counts',()=>{
 const p=n=>C.progress({radians:n*C.TAU});
 for(const [turns,miles,rate]of [[0,0,1],[1,1000,1],[26,26000,1],[2260,2260000,2],[2261,2262000,2],[4520,6780000,4],[9040,33900000,16]]){
  assert.ok(Math.abs(p(turns).miles-miles)<1e-6);assert.equal(p(turns).multiplier,rate);assert.ok(Math.abs(p(turns).orbits-turns)<1e-10);
 }
 assert.ok(Math.abs(p(2260.5).miles-2261000)<1e-6);
});
test('saved journeys keep every rotation and earn the same accelerated distance after reload',()=>{
 const raw={radians:60*C.TAU,seconds:123},l=C.create(raw);
 assert.deepEqual(l.snapshot(),raw);assert.ok(Math.abs(C.progress(raw).miles-60000)<1e-6);
 assert.deepEqual(C.progress(l.snapshot()),C.progress(JSON.parse(JSON.stringify(raw))));
 // Splitting simultaneous device-local storage increments does not duplicate a tier bonus.
 const a=25.5*C.TAU,b=2.25*C.TAU,c=4.75*C.TAU;
 assert.equal(C.progress({radians:(a+b)+c}).miles,C.progress({radians:a+(b+c)}).miles);
});
test('a billion requires real rotation, reached between orbit 19735 and 19736 rather than idle time',()=>{
 assert.ok(C.progress({radians:19735*C.TAU}).miles<1e9);
 assert.ok(C.progress({radians:19736*C.TAU}).miles>=1e9);
 assert.equal(C.progress({radians:0,seconds:1e9}).miles,0);
 for(const r of [Infinity,NaN,-1,'100'])assert.equal(C.progress({radians:r}).miles,0);
 assert.equal(C.progress({radians:1e10}).miles,1e15);
});
test('flick gain rises with completed rotations only and tops out at two',()=>{
 assert.equal(C.progress({radians:0,seconds:1e9}).boost,1);
 assert.equal(C.progress({radians:.9*C.TAU}).boost,1);
 assert.equal(C.progress({radians:52*C.TAU}).boost,1.5);
 assert.equal(C.progress({radians:104*C.TAU}).boost,2);
 assert.equal(C.progress({radians:1e10}).boost,2);
});
test('all three entrypoints load one scoring source before consumers',()=>{
 for(const p of ['index.html','app/index.html','orbit/index.html']){
  const html=fs.readFileSync(p,'utf8'),helper=html.indexOf('hq-orbit-progress.js?v=20261129-current2');
  assert.ok(helper>=0);assert.ok(helper<html.indexOf(p.startsWith('orbit/')?'hq-orbit-board.js':'hq-cosmos.js'));
 }
 const board=fs.readFileSync('hq-orbit-board.js','utf8');
 assert.ok(board.includes('window.OLAOrbitProgress.progress(local).miles'));
 assert.ok(board.includes('consent:form.elements.consent.checked'));
});
test('faster release travels further while drag sensitivity and hard stop remain unchanged',()=>{
 const a=M.create(),b=M.create();a.rotate(10,12);b.rotate(10,12);assert.deepEqual(a.orientation,b.orientation);
 a.release(6,4,1);b.release(6,4,2);assert.ok(Math.abs(b.speed/a.speed-2)<1e-10);
 for(let i=0;i<60;i++){a.step(16);b.step(16)}assert.ok(b.yaw>a.yaw*1.7);
 b.stop();const q=b.orientation;b.step(80);assert.deepEqual(b.orientation,q);assert.equal(b.moving,false);
 b.reset();assert.deepEqual(b.orientation,[0,0,0,1]);
});
test('boosted diagonal coasts stay under the quaternion sampling limit, including slow frames',()=>{
 const b=M.create(),ledger=C.create();b.release(24,24,2);assert.ok(b.speed<=.036+1e-12);
 let expected=0;for(let i=0;i<80;i++){const q=b.orientation,y=b.yaw,p=b.pitch;b.step(80);expected+=Math.hypot(b.yaw-y,b.pitch-p);ledger.add(q,b.orientation,80)}
 assert.ok(Math.abs(ledger.snapshot().radians-expected)<1e-7);
});
test('boosted integration is independent of frame cadence and rejects unbounded boosts',()=>{
 const coast=dt=>{const b=M.create();b.release(8,5,2);for(let t=0;t<800;t+=dt)b.step(dt);return b};
 const a=coast(16),b=coast(40),c=coast(80);assert.ok(C.distance(a.orientation,b.orientation)<1e-7);assert.ok(C.distance(a.orientation,c.orientation)<1e-7);
 const normal=M.create(),invalid=M.create(),cap=M.create();normal.release(8,5);invalid.release(8,5,Infinity);cap.release(24,24,1e9);assert.equal(normal.speed,invalid.speed);assert.ok(cap.speed<=.036+1e-12);
});

for(const reduced of [false,true])test('native mobile flick uses progressive boost and still stops on contact; reduced='+reduced,async()=>{
 const {audit}=require('./hq-globe-runtime-fixture.cjs');
 const normal=await audit(reduced),fast=await audit(reduced,{boost:2}),stopped=await audit(reduced,{boost:2,stopAfterRelease:true}),broken=await audit(reduced,{boostThrows:true});
 const travel=r=>r.travel.reduce((n,e)=>n+C.distance(e.a,e.b),0);
 assert.ok(travel(fast)>travel(normal)*1.15);assert.ok(fast.postReleaseContinues);assert.equal(stopped.postReleaseContinues,false);assert.ok(broken.postReleaseContinues);
});
