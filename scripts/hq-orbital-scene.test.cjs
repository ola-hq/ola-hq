const {test}=require('node:test'),assert=require('node:assert/strict');
const {flight,ringBasis,growth}=require('../hq-orbital-scene.js'),Sky=require('../hq-sky-events.js');
test('flight traverses depth and height with its nose aligned to actual travel',()=>{
 let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,zmin=Infinity,zmax=-Infinity;
 for(let p=0;p<14;p+=.02){const a=flight(p),b=flight(p+.0001),v=b.position.map((n,i)=>n-a.position[i]),f=a.basis.slice(0,3);assert.ok(v.reduce((n,x,i)=>n+x*f[i],0)/Math.hypot(...v)>.999);const[x,y,z]=a.position;xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);for(let i=0;i<3;i++)assert.ok(Math.abs(Math.hypot(...a.basis.slice(i*3,i*3+3))-1)<1e-9)}
 assert.ok(xmax-xmin>4&&ymax-ymin>2.7&&zmax-zmin>2.8);
});
test('ring planes precess clockwise and reveal in order rather than all appearing at once',()=>{
 assert.equal(growth(0,0),0);assert.ok(growth(0,.5)>0);assert.equal(growth(1,.5),0);assert.equal(growth(2,.5),0);assert.equal(growth(0,3),1);assert.equal(growth(2,3),1);
 const a=ringBasis(0,0),b=ringBasis(0,.1);assert.ok(Math.atan2(b[1],b[0])<Math.atan2(a[1],a[0]));assert.notDeepEqual(ringBasis(0,1),ringBasis(1,1));
});
test('the existing real-travel clock freezes both flight and rings after coasting',()=>{
 const s=Sky.createSpinScene();s.travel(.3);for(let i=0;i<90;i++)s.step(40);const p=s.snapshot().phase,a=flight(p),r=ringBasis(1,p);for(let i=0;i<100;i++)s.step(40);assert.deepEqual(flight(s.snapshot().phase),a);assert.deepEqual(ringBasis(1,s.snapshot().phase),r);
});
test('reduced motion shows complete static rings without inventing progress',()=>{for(let i=0;i<3;i++)assert.equal(growth(i,0,true),1);const s=Sky.createSpinScene();s.travel(.5);for(let i=0;i<50;i++)s.step(40,true);assert.equal(s.snapshot().phase,0)});
test('narrow-phone flight keeps its original-art surface within the viewport',()=>{
 for(const width of [320,390]){const radius=65,span=Math.max(.45,Math.min(1,(width/2-45)/(radius*2.35)));for(let p=0;p<14;p+=.01){const f=flight(p,span),lens=1/(1-f.position[2]*.07),x=width/2+f.position[0]*radius*lens;assert.ok(x>32&&x<width-32)}}
});
