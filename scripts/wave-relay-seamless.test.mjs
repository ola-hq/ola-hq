import {readFileSync,writeFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const h=b=>createHash('sha256').update(b).digest('hex')
const read=p=>readFileSync('./'+p)
const files=['studio/wave-relay/index.html']
const hashes=Object.fromEntries(files.map(p=>[p,h(read(p))]))
const report={hashes}
const racer=read('studio/wave-relay/index.html').toString().split('<script>')[1].split('</script>')[0]
let store={'ola.wave.relay.v3':'2500','ola.wave.relay.circuit.v5':'untouched'}
function run(script,blocked=false){
 const canvas=new Proxy({},{get:()=>()=>canvas}),els={}
 function el(id){return els[id]??={showModal(){this.open=true},close(){this.open=false},complete:true,naturalWidth:896,style:canvas,children:[{style:canvas},{style:canvas},{style:canvas}],getContext:()=>canvas,getBoundingClientRect:()=>({width:1280,height:720}),clientHeight:720,offsetHeight:80,
 classList:canvas,addEventListener(){},setAttribute(){},append(){},appendChild(){},replaceChildren(){},focus(){},firstChild:{getContext:()=>canvas}}}
 const env=vm.createContext({performance:{now:()=>0},requestAnimationFrame(){},document:{getElementById:el,createElement:el,querySelector:el,addEventListener(){}},HTMLButtonElement:class{},matchMedia:()=>({matches:false}),addEventListener(){},console,assert,innerWidth:1280,localStorage:{getItem(k){if(blocked)throw Error('no storage');return store[k]},setItem(k,v){if(blocked)throw Error('no storage');store[k]=v}}})
 env.window=env;env.globalThis=env;vm.runInContext(script,env)
 return s=>vm.runInContext(s,env,{timeout:14000})
}
const r=run(racer)
r(`
assert.equal(state,'menu');act();assert.equal(picked,0);assert.equal(setCourse(1),false);assert.equal(begin(1,0),false);
assert.equal(begin(0,4),false);assert.equal(begin(0,0),true);
draw();steer(-1);fire();assert.equal(power,0);pause();update(1/60);assert.equal(tick,0);act();
for(let i=0;i<5000&&state==='race';i++)update(1/60);
assert.equal(state,'lost');act();assert.equal(stage,0);assert.equal(points,0);
assert.equal(new Set(foes).size,16);
function runWorld(slot,mistake=false){
 const w=course,old=stage;let i=0,min=3,used=false,hp=0;
 assert.equal(course,slot);assert.equal(index,themeOrder[slot]);assert.equal(state,'race');
 const before=events;
 while(state==='race'&&stage===old&&i++<5000){
  const g=before.find(e=>!e.done);
  if(g&&g.frame-tick<=28){
   const l=mistake&&g===before[1]?g.blocked[0]:g.safe;
   if(l!==lane)steer(Math.sign(l-lane))
  }
  if(old===0&&tick===165){fire();used=true}
  let prev=lives;update(1/60);
  if(lives>prev&&stage===old)hp++;
  min=Math.min(min,lives);
  if(i%311===0)draw()
 }
 assert.ok(before.every(e=>e.done));assert.equal(stage,old+1);assert.equal(state,stage===16?'win':'race');
 assert.ok(i/60>30&&i/60<50);
 return {course:w,frames:i,lives,min,hp,used}
}
const runs=[];
for(let h of [false,true]){
 menu();act();difficulty(h);setCourse(0);begin(0,2);let list=[];
 for(let j=0;j<16;j++){
  let slot=j<4?(j+2)%4:j;
  let rec=runWorld(slot,j===0);
  if(j===0){assert.equal(rec.min,2);assert.equal(rec.hp,h?0:1)}
  list.push(rec);
  assert.equal(openLevels,h?4:Math.min(4,1+Math.floor((j+1)/4)))
 }
 const receipt=receiptForRun();
 assert.equal(review(receipt).gates,438);assert.equal(state,'win');
 for(let invalid of [{start:9},{score:points+1},{runs:tape.slice(1)},{base:1},{hard:1}]){
  assert.throws(()=>review({...receipt,...invalid}))
 }
 runs.push({hard:h,points,list});
}
for(let l=0;l<4;l++)for(let i=0;i<4;i++){
 choose();assert.ok(setCourse(l));assert.ok(begin(l,i));
 for(let j=0;j<4;j++)runWorld(l*4+(i+j)%4);
 if(l<3){assert.equal(course,4*(l+1));assert.equal(checkpoint,stage)}
 else assert.equal(review(receiptForRun()).worlds,4)
}
choose();setCourse(0);begin(0,1);
for(let j=0;j<4;j++)runWorld((j+1)%4);
const bank=points;
for(let i=0;i<5000&&state==='race';i++)update(1/60);
assert.equal(state,'lost');act();assert.equal(stage,4);assert.equal(points,bank);assert.equal(course,4);
assert.equal(scores.length,5);
`)
report.race=r('({runs,gateCount,openLevels,best,order:themeOrder.map(n=>[worlds[n],foes[n]])})')
assert.equal(run(racer)('openLevels'),4);assert.equal(run(racer)('best'),report.race.best)
assert.equal(run(racer,true)('retained'),false)
assert.equal(store['ola.wave.relay.v3'],'2500')
assert.equal(store['ola.wave.relay.circuit.v5'],'untouched')
store['ola.wave.relay.classic3.level']='5'
assert.equal(run(racer)('openLevels'),1)
assert.doesNotMatch(racer,/\/Users\/|\/Volumes\/|file:\/\/|\b(fetch|XMLHttpRequest|sendBeacon|serviceWorker|indexedDB|WebSocket)\b|CONTINUE|state='between'/)
console.log(report.hashes,report.race.runs.map(r=>[r.hard,r.points,r.list[0]]))
