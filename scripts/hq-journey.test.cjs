const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');const J=require('../hq-journey.js'),C=require('../hq-cosmos.js');
test('already earned constellations are visible on the first idle frame after reload',()=>{
 const vm=require('node:vm'),alphas=[];
 class Image{constructor(){this.complete=true;this.naturalWidth=2172;this.naturalHeight=724}set src(v){if(v.includes('homeward'))this.naturalWidth=this.naturalHeight=1254;this.onload()}}
 const w={Image};vm.runInNewContext(fs.readFileSync('hq-journey.js','utf8'),{window:w,document:{currentScript:{src:'https://example.org/hq-journey.js'}},URL});w.OLAJourney.load(()=>{});
 const ctx=new Proxy({drawImage(){alphas.push(this.globalAlpha)}},{get(o,k){return k in o?o[k]:()=>{}},set(o,k,v){o[k]=v;return true}});
 for(const width of [320,390,1440]){alphas.length=0;w.OLAJourney.sky(ctx,{width,height:844,level:4,now:0,energy:0});assert.equal(alphas.length,4);for(const opacity of alphas)assert.ok(opacity>=.5,'Saved artwork must not wait for more spinning to become visible')}
 alphas.length=0;w.OLAJourney.sky(ctx,{width:390,height:844,level:0,now:0,energy:0});assert.equal(alphas.length,0,'Unearned milestones stay hidden');
});
function fixture(reduced=false){let id=0;const timers=new Map();class Element{constructor(){this.children=[];this.attrs={};this.dataset={};this.style={setProperty(){}};this.ownerDocument=doc}setAttribute(k,v){this.attrs[k]=v}append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n)}}remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this)}}const doc={createElement:()=>new Element()},host=new Element(),api=J.create(host,{reduced:()=>reduced,timer:(fn,ms)=>{timers.set(++id,{fn,ms});return id},clear:id=>timers.delete(id)});return {api,host,timers,advance(){const [id,t]=[...timers][0];timers.delete(id);t.fn()}}}
test('moments queue cleanly and remove all visual layers when finished',()=>{const f=fixture();f.api.show('first-orbit');f.api.show('stargazer');assert.equal(f.host.children.length,2);assert.equal(f.api.active,true);f.advance();assert.equal(f.host.children.length,2);assert.ok(f.host.children[0].textContent.includes('current'));f.advance();assert.equal(f.api.active,false);assert.equal(f.host.children.length,1);assert.equal(f.host.children[0].textContent,'')});
test('hiding cancels the active moment and pending sequence; later discovery still works',()=>{const f=fixture();f.api.show('first-orbit');f.api.show('transit');f.api.dismiss();assert.equal(f.timers.size,0);assert.equal(f.host.children.length,1);f.api.show('deep-space');assert.equal(f.api.active,true);assert.equal(f.timers.size,1)});
test('reduced-motion moments are still, readable and finite with one live announcement',()=>{const f=fixture(true);f.api.show('transit');assert.equal(f.host.children[1].dataset.still,'true');assert.equal([...f.timers.values()][0].ms,5000);assert.equal(f.host.children.filter(e=>e.attrs.role==='status').length,1);assert.ok(f.host.children[0].textContent.includes('One day, between worlds.'));f.advance();assert.equal(f.api.active,false)});
test('all original sky paths reference finite bounded points and render without invalid geometry',()=>{const calls=[];const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get(o,k){if(k in o)return o[k];return (...a)=>{for(const v of a)if(typeof v==='number')assert.ok(Number.isFinite(v));if(k==='arc')assert.ok(a[2]>=0);calls.push([k,...a])}},set(o,k,v){o[k]=v;return true}});for(const f of J.formations){for(const p of f.points)assert.ok(p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));for(const path of f.paths)for(const i of path)assert.ok(f.points[i])}for(const width of [320,390,1440])J.sky(ctx,{width,height:844,level:4,now:2500,energy:.8});assert.ok(calls.some(c=>c[0]==='bezierCurveTo'));assert.ok(calls.filter(c=>c[0]==='arc').length>50)});
test('four motion milestones and the billion finale share the existing saved journey',()=>{assert.deepEqual(C.rewards.map(r=>r.id),['first-orbit','stargazer','wave-rider','deep-space','convergence','big-bang']);for(const r of C.rewards)assert.ok(J.moments[r.id]);assert.deepEqual(C.rewards.slice(0,4).map(r=>r.seconds),[26,86,146,206]);assert.equal(C.rewards[5].miles,1e9);assert.equal(C.KEY,'ola-hq-orbit-v1')});
test('both home shells load the journey renderer before its consumer',()=>{for(const file of ['index.html','app/index.html']){const s=fs.readFileSync(file,'utf8');assert.ok(s.indexOf('hq-journey.js?')<s.indexOf('hq-cosmos.js?'));assert.ok(s.includes('hq-journey.js?v=20261205-galaxy-fade1'))}});
test('all four loaded symbols use their own source region and remain inside responsive bounds',()=>{const vm=require('node:vm'),calls=[];class Image{constructor(){this.complete=true;this.naturalWidth=2172;this.naturalHeight=724}set src(v){this.url=v;if(v.includes('homeward'))this.naturalWidth=this.naturalHeight=1254;this.onload()}}const w={Image};vm.runInNewContext(fs.readFileSync('hq-journey.js','utf8'),{window:w,document:{currentScript:{src:'https://example.org/hq-journey.js'}},URL});let ready=0;w.OLAJourney.load(()=>ready++);assert.equal(ready,2);const ctx=new Proxy({drawImage:(...a)=>calls.push(a)},{get(o,k){return k in o?o[k]:()=>{}},set(o,k,v){o[k]=v;return true}});for(const width of [320,390,650,1440])for(const height of [568,844]){calls.length=0;w.OLAJourney.sky(ctx,{width,height,level:4,reduced:true});assert.equal(calls.length,4);assert.deepEqual(calls.map(a=>a[1]),[0,724,1448,0]);assert.equal(calls[3][3],1254);assert.equal(calls[3][4],1254);const layout=J.layout(width,height);for(const [x,y]of layout.poses){const extent=layout.size*.58;assert.ok(x-extent>=0&&y-extent>=0);assert.ok(x+extent<=width&&y+extent<=height)}}});
test('breathing evolves over time, spin strengthens it, and reduced motion stays identical',()=>{for(let i=0;i<4;i++){const a=J.motionState(1000,i,0),b=J.motionState(4500,i,.9);assert.notDeepEqual(a,b);assert.ok(b.energy>a.energy);for(const t of [0,1234,40000]){const m=J.motionState(t,i,100);assert.ok(m.scale>=.975&&m.scale<=1.045);assert.ok(Math.abs(m.tilt)<=.061);assert.ok(Object.values(m).every(Number.isFinite))}assert.deepEqual(J.motionState(0,i,0,true),J.motionState(99999,i,1,true))}assert.equal(J.motionState(NaN,0,NaN).energy,0)});
test('Homeward uses the existing deep-space discovery without replacing the accepted globe',()=>{const f=fixture();f.api.show('deep-space');assert.equal(f.host.children[1].children.find(e=>e.className==='journey-sigil').dataset.symbol,'3');assert.equal(J.formations.length,4);assert.equal(J.formations[3].name,'Homeward');assert.equal(C.rewards.find(r=>r.id==='deep-space').seconds,206)});

function dissolveFixture(loaded=true){
 const vm=require('node:vm');class Image{constructor(){this.complete=true;this.naturalWidth=2172;this.naturalHeight=724}set src(value){this.url=value;if(value.includes('homeward'))this.naturalWidth=this.naturalHeight=1254;this.onload?.()}}
 const w={Image},deny=()=>{throw Error('Sky rendering must not own loops, storage or progress')};
 vm.runInNewContext(fs.readFileSync('hq-journey.js','utf8'),{window:w,document:{currentScript:{src:'https://example.org/hq-journey.js'}},URL,requestAnimationFrame:deny,setInterval:deny,localStorage:new Proxy({},{get:deny})});
 if(loaded)w.OLAJourney.load(()=>{});
 function recorder(){
  let state={globalAlpha:1,x:0,y:0,angle:0,sx:1,sy:1},stack=[],arc;
  const calls={images:[],points:[],lines:[]},ctx={save(){stack.push({...state})},restore(){state=stack.pop()},translate(x,y){state.x+=x;state.y+=y},rotate(a){state.angle+=a},scale(x,y){state.sx*=x;state.sy*=y},beginPath(){},moveTo(){},bezierCurveTo(){},stroke(){calls.lines.push({alpha:state.globalAlpha})},arc(...args){assert.ok(args.every(Number.isFinite));arc=args},fill(){calls.points.push({alpha:state.globalAlpha,x:state.x,y:state.y,arc})},drawImage(image,...args){calls.images.push({alpha:state.globalAlpha,url:image.url,args,x:state.x,y:state.y,angle:state.angle,sx:state.sx,sy:state.sy})}};
  Object.defineProperty(ctx,'globalAlpha',{get:()=>state.globalAlpha,set:value=>{assert.ok(Number.isFinite(value)&&value>=0&&value<=1);state.globalAlpha=value;}});
  return {ctx,calls,draw(options){for(const list of Object.values(calls))list.length=0;w.OLAJourney.sky(ctx,{width:1280,height:844,level:4,...options});return JSON.parse(JSON.stringify(calls));}};
 }
 return {api:w.OLAJourney,recorder};
}
test('actual loaded sky artwork slowly dissolves and reforms in staggered passes while all existing star points remain',()=>{
 const f=dissolveFixture(),r=f.recorder(),minimum=[1,1,1,1],firstLow=[null,null,null,null],reformed=[false,false,false,false];let previous=[1,1,1,1];
 for(let now=0;now<=72000;now+=40){
  const frame=r.draw({now,energy:1,frameMs:40}),fresh=f.recorder().draw({now,energy:1,frameMs:40});
  assert.equal(frame.images.length,4);assert.equal(frame.points.length,72);assert.ok(frame.points.every(p=>p.alpha>=.35));
  const visibility=frame.images.map((image,j)=>image.alpha/fresh.images[j].alpha);
  for(let j=0;j<4;j++){
   assert.ok(visibility[j]>=0&&visibility[j]<=1);assert.ok(Math.abs(visibility[j]-previous[j])<=.0080000001,'at most .8% opacity change in a normal 40ms frame');
   minimum[j]=Math.min(minimum[j],visibility[j]);if(firstLow[j]===null&&visibility[j]<.01)firstLow[j]=now;if(firstLow[j]!==null&&now>firstLow[j]&&visibility[j]>.995)reformed[j]=true;
   assert.deepEqual({...frame.images[j],alpha:0},{...fresh.images[j],alpha:0},'source region, position, tilt and breathing geometry remain exact');
  }
  assert.ok(visibility.some(v=>v>.8),'earned sky does not blink out together');previous=visibility;
 }
 assert.ok(minimum.every(v=>v<.01));assert.ok(reformed.every(Boolean));for(let j=1;j<4;j++)assert.ok(firstLow[j]-firstLow[j-1]>5000,'each shape has its own slow pass');
});
test('idle recovery is finite, then actual image/star calls stay identical with the stopped travel clock',()=>{
 const f=dissolveFixture(),r=f.recorder();for(let now=0;now<=6800;now+=40)r.draw({now,energy:1,frameMs:40});
 const stopped=6800;for(let i=0;i<100;i++)r.draw({now:stopped,energy:0,frameMs:40});
 const settled=r.draw({now:stopped,energy:0,frameMs:40}),fresh=f.recorder().draw({now:stopped,energy:0,frameMs:40});assert.deepEqual(settled,fresh);
 for(let i=0;i<100;i++)assert.deepEqual(r.draw({now:stopped,energy:0,frameMs:40}),settled,'no ambient idle dissolve or drift');
});
test('fresh saved levels, newly earned shapes and reduced motion remain fully visible without another spin',()=>{
 const f=dissolveFixture();
 for(const width of [320,390,1280])for(const level of [0,1,2,3,4])for(const reduced of [false,true]){
  const r=f.recorder(),frame=r.draw({width,level,now:6400,energy:0,reduced,frameMs:40});assert.equal(frame.images.length,level);assert.equal(frame.points.length,18*level);assert.ok(frame.images.every(image=>image.alpha>=.5));
  if(reduced)for(const now of [0,8000,80000])assert.deepEqual(r.draw({width,level,now,energy:1,reduced:true,frameMs:40}),frame);
 }
 const r=f.recorder();for(let now=0;now<=6400;now+=40)r.draw({level:1,now,energy:1,frameMs:40});
 const earned=r.draw({level:4,now:6440,energy:1,frameMs:40}),fresh=f.recorder().draw({level:4,now:6440,energy:1,frameMs:40});for(let j=1;j<4;j++)assert.equal(earned.images[j].alpha,fresh.images[j].alpha);
 r.draw({level:0,now:6440,energy:0,frameMs:40});assert.deepEqual(r.draw({level:4,now:6440,energy:1,frameMs:40}),fresh);
});
test('zero-delta duplicate paints cannot reset a moving dissolve, and slow frames remain opacity-bounded',()=>{
 const f=dissolveFixture(),r=f.recorder();for(let now=0;now<=6200;now+=40)r.draw({now,energy:1,frameMs:40});
 const before=r.draw({now:6200,energy:1,frameMs:0});for(let i=0;i<5;i++)assert.deepEqual(r.draw({now:6200,energy:1,frameMs:0}),before);
 const fresh=f.recorder().draw({now:6200,energy:1,frameMs:40}),after=r.draw({now:6200,energy:1,frameMs:1000});for(let j=0;j<4;j++)assert.ok(Math.abs(after.images[j].alpha-before.images[j].alpha)/fresh.images[j].alpha<=.0200000001);
 const still=r.draw({now:6200,energy:1,frameMs:NaN});assert.deepEqual(still,after);
});
test('missing-image fallback curves dissolve too, without losing the existing star field or changing geometry',()=>{
 const f=dissolveFixture(false),r=f.recorder();let minimum=1;
 for(let now=0;now<=8000;now+=40){const frame=r.draw({level:1,now,energy:1,frameMs:40});assert.equal(frame.images.length,0);assert.equal(frame.lines.length,1);assert.equal(frame.points.length,18);minimum=Math.min(minimum,frame.lines[0].alpha);}
 assert.ok(minimum<.003);for(let i=0;i<100;i++)r.draw({level:1,now:8000,energy:0,frameMs:40});assert.equal(r.draw({level:1,now:8000,energy:0,frameMs:40}).lines[0].alpha,.3);
});
