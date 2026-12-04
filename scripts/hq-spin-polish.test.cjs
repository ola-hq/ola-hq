const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Sky=require('../hq-sky-events.js'),Model=require('../hq-globe-model.js');
test('courier stays below90 screen pixels per second during its finite pass',()=>{
 for(const [w,h]of [[320,568],[390,844],[1440,1000],[1920,1080]])for(const arrival of [0,.25,.7]){
  for(let i=0;i<100;i++){const a=Sky.courierPose(w,h,i/100,0,arrival),b=Sky.courierPose(w,h,(i+1)/100,0,arrival);assert.ok(Math.hypot(b.x-a.x,b.y-a.y)/.16<=90.01)}
 }
});
test('the public globe restores the original sculpted 3D model without replacing either historical asset',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../hq-globe.js'),'utf8');
 assert.match(source,/assets\/models\/ola-hq-sculpted-globe-v7\.glb\?v=20261203-restored1/);
 assert.doesNotMatch(source,/fictional-globe-v8/);
});
test('resident glides below50 pixels per second and holds its landing after the coast',()=>{
 for(const [w,h] of [[390,844],[1280,720]]){
  const scene=Sky.createSpinScene(),idle=Sky.spinVesselPose(w,h,0,0,.5);
  let previous=idle;
  for(let i=0;i<120;i++){scene.travel(10,.11,.11);const s=scene.step(16),moving=Sky.spinVesselPose(w,h,s.phase,s.energy,.5);assert.ok(Math.hypot(moving.x-previous.x,moving.y-previous.y)/.016<=50);assert.equal(moving.y,idle.y);assert.equal(moving.angle,0);previous=moving}
  assert.ok(Math.abs(previous.x-idle.x)>w*.02);
  for(let i=0;i<60;i++)scene.step(40);const stopped=scene.snapshot();
  const landing=Sky.spinVesselPose(w,h,stopped.phase,stopped.energy,.5);assert.notEqual(landing.x,idle.x);scene.step(100);assert.deepEqual(Sky.spinVesselPose(w,h,scene.snapshot().phase,0,.5),landing);
 }
});
test('idle adds no decorative phase; real travel reacts and settles without more travel',()=>{
 const s=Sky.createSpinScene();for(let i=0;i<100;i++)s.step(40);assert.deepEqual(s.snapshot(),{energy:0,phase:0,x:0,y:0});
 s.travel(.3,.1,-.1);const active=s.step(16);assert.ok(active.energy>.5&&active.x>0&&active.y<0);const phase=active.phase;
 for(let i=0;i<60;i++)s.step(40);assert.equal(s.snapshot().energy,0);assert.ok(s.snapshot().phase>phase);assert.equal(s.snapshot().x,0);const settled=s.snapshot().phase;for(let i=0;i<60;i++)s.step(40);assert.equal(s.snapshot().phase,settled);
 s.travel(.2);assert.ok(s.step(16,true).energy===0);s.stop();assert.equal(s.snapshot().energy,0);
});
test('resident has different safe landing spots; only spin adds movement; reduced arrival stays still',()=>{
 for(const [w,h] of [[288,568],[320,568],[390,844],[1440,1000]]){
  const a=Sky.spinVesselPose(w,h,0,0,0),b=Sky.spinVesselPose(w,h,0,0,1);assert.notEqual(a.x,b.x);assert.ok(a.x>40&&b.x<w-40);
  assert.deepEqual(Sky.spinVesselPose(w,h,1,0,.5),Sky.spinVesselPose(w,h,1,1,.5));assert.notDeepEqual(Sky.spinVesselPose(w,h,0,1,.5),Sky.spinVesselPose(w,h,1,1,.5));for(const landing of [0,1])for(const phase of [0,2,5,8]){const p=Sky.spinVesselPose(w,h,phase,1,landing),half=w<600?85:110;assert.ok(p.x-half>=0&&p.x+half<=w)}
 }
});
test('courier arrival changes its spot without changing the finite encounter schedule or phone bounds',()=>{
 for(const landing of [0,.2,.6,.99])for(let i=0;i<=40;i++){
  const p=Sky.courierPose(320,568,i/40,0,landing);assert.ok(p.x>=40&&p.x<=280&&p.y>=40&&p.y<=528);
 }
 assert.notDeepEqual(Sky.courierPose(390,844,0,0,.2),Sky.courierPose(390,844,0,0,.8));
});
test('new 4K model has fictional geography, finite geometry and compact per-mesh indices',()=>{
 const b=fs.readFileSync(path.join(__dirname,'../assets/models/ola-hq-fictional-globe-v8.glb'));assert.ok(b.length<5e6);const m=Model.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 assert.equal(m.primitives.length,4);assert.equal(m.json.extras.noEarthMap,true);assert.deepEqual(m.json.extras.textureSize,[4096,2048]);
 for(const p of m.primitives){assert.ok(p.positions.length/3<65536);for(const i of p.indices)assert.ok(i<p.positions.length/3);for(const n of p.positions)assert.ok(Number.isFinite(n));for(let i=0;i<p.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(...p.normals.slice(i,i+3))-1)<.02)}
 const old=fs.readFileSync(path.join(__dirname,'../assets/models/ola-hq-sculpted-globe-v7.glb'));assert.equal(m.json.extras.sourceModelSHA256,require('node:crypto').createHash('sha256').update(old).digest('hex'));
});
test('fictional globe remains opaque through every bearing and pole in the software fallback',()=>{
 const b=fs.readFileSync(path.join(__dirname,'../assets/models/ola-hq-fictional-globe-v8.glb')),m=Model.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 const tex=m.images.map(()=>({width:1,height:1,data:new Uint8ClampedArray([40,90,110,255])})),r=Model.software(m,tex),size=48;
 for(const yaw of [0,.7,1.6,3.1,4.7,6.2])for(const pitch of [-1.57,0,1.57]){const pixels=r(size,yaw,pitch);for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(Math.hypot(x+.5-size/2,y+.5-size/2)<size*.30)assert.equal(pixels[(y*size+x)*4+3],255)}
});
