import test from 'node:test'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const h=b=>createHash('sha256').update(b).digest('hex')
const read=p=>readFileSync(new URL('../studio/'+p.replace(/^arcade\//,'games/'),import.meta.url))
const files=['arcade/index.html','arcade/cabinet.js','arcade/hq.webp','wave-relay/index.html','flight/index.html']
const hashes=Object.fromEntries(files.map(p=>[p,h(read(p))]))
test('Five original games and session scores work while the current Classic and Flight keys remain untouched',()=>{
const report={hashes}
let store={'ola.wave.relay.v3':'2500','ola.wave.relay.classic2.best5':'[{"score":4000,"world":1,"hard":false,"won":false}]','ola.wave.relay.circuit.v5':'untouched'}
function run(script,blocked=false){
 const canvas=new Proxy({},{get:()=>()=>canvas}),els={}
 function el(id){return els[id]??={style:canvas,children:[{style:canvas},{style:canvas},{style:canvas}],getContext:()=>canvas,getBoundingClientRect:()=>({width:1280,height:720}),clientHeight:720,offsetHeight:80,
 classList:canvas,addEventListener(){},setAttribute(){},append(){},appendChild(){},replaceChildren(){},focus(){},firstChild:{getContext:()=>canvas}}}
 const env=vm.createContext({URL,performance:{now:()=>0},location:{pathname:'/lab/games/',href:'https://ola-hq.com/lab/games/'},requestAnimationFrame(){},document:{getElementById:el,createElement:el,querySelector:el,addEventListener(){}},HTMLButtonElement:class{},matchMedia:()=>({matches:false}),addEventListener(){},console,assert,innerWidth:1280,localStorage:{getItem(k){if(blocked===true||blocked.read)throw Error('no storage');return Object.hasOwn(store,k)?store[k]:null},setItem(k,v){if(blocked===true||blocked.write)throw Error('no storage');store[k]=v}}})
 env.window=env;env.globalThis=env;vm.runInContext(script,env)
 return s=>vm.runInContext(s,env,{timeout:14000})
}
const cab=read('arcade/cabinet.js').toString()
assert.ok(cab.includes('g.addColorStop(')&&cab.includes('osc.stop('))
assert.doesNotMatch(cab,/\.\w*bestScores/)
const play=run(cab)
assert.equal(play('bestScores(-1)[0]'),4000)
report.rounds=play(`
let results=[];
for(let i=0;i<5;i++){
 openGame(i);render();begin();step(1/120);pause();const t=s.time;step(.05);assert.equal(s.time,t);pause();assert.equal(mode,'play');
 let ticks=0;
 while(mode==='play'&&ticks++<120*360){
 if(i===0)s.goal=s.bx;
 if(i===1)s.goal=s.gates.find(g=>!g.done)?.x||320;
 if(i===2){
 let k=s.deck.findIndex((v,j)=>!s.matched.has(j));flip(k);flip(s.deck.findIndex((v,j)=>v===s.deck[k]&&j!==k))
 }
 if(i===3&&!s.flying)action(Math.sin((s.time+.4)*2.8+s.shots*.04)>0?0:2);
 if(i===4)for(let n of s.notes)if(!n.done&&n.t<=s.time)action(n.lane);
 step(1/120);if(ticks%64===0)render()
 }
 render();assert.equal(mode,'end');assert.ok(s.points>0);assert.equal(bestScores(i)[0],s.points);
 results.push({game:games[i][0],points:s.points,result:s.result,seconds:s.time});begin();assert.equal(s.points,0);lobby();assert.equal(mode,'lobby')
}
results
`)
assert.equal(run(cab)('bestScores(0)[0]'),report.rounds[0].points)
assert.ok(run(cab,true)("openGame(4);begin();s.points=150;end('done');bestScores(4)[0]===150"))
// Browsers may allow reads while quota/privacy policy rejects writes.
delete store['ola.arcade.six.v1.0'];
const emptyWriteFailure=run(cab,{write:true});
emptyWriteFailure("openGame(0);begin();s.points=150;end('done');assert.deepEqual(bestScores(0),[150]);assert.equal(saved,false);begin();s.points=220;end('done');assert.deepEqual(bestScores(0),[220,150]);");
assert.equal(store['ola.arcade.six.v1.0'],undefined);
store['ola.arcade.six.v1.2']='[900,600,300]';
const classicBefore=store['ola.wave.relay.v3'],policy={write:true};
const existingWriteFailure=run(cab,policy);
existingWriteFailure("openGame(2);begin();s.points=700;end('done');assert.deepEqual(bestScores(2),[900,700,600,300]);begin();s.points=950;end('done');assert.deepEqual(bestScores(2),[950,900,700,600,300]);");
assert.equal(store['ola.arcade.six.v1.2'],'[900,600,300]');
assert.equal(store['ola.wave.relay.v3'],classicBefore);
policy.write=false;
existingWriteFailure("begin();s.points=960;end('done');assert.deepEqual(bestScores(2),[960,950,900,700,600]);");
assert.deepEqual(JSON.parse(store['ola.arcade.six.v1.2']),[960,950,900,700,600]);
store['ola.arcade.six.v1.2']='[9999]';
assert.equal(existingWriteFailure('bestScores(2)[0]'),9999);
assert.equal(store['ola.wave.relay.v3'],'2500');assert.equal(store['ola.wave.relay.circuit.v5'],'untouched');
for(const p of files.filter(x=>!x.endsWith('webp')))assert.doesNotMatch(read(p).toString(),/\/Users\/|\/Volumes\/|file:\/\/|\b(fetch|XMLHttpRequest|sendBeacon|serviceWorker|indexedDB|WebSocket)\b/)
})

