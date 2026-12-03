import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

function webpDimensions(url){
 const path=new URL(url).pathname.replace(/^\//,''),b=readFileSync(path);
 for(let p=12;p+8<b.length;p+=8+b.readUInt32LE(p+4)+(b.readUInt32LE(p+4)%2)){
  const type=b.toString('ascii',p,p+4);
  if(type==='VP8L'){assert.equal(b[p+8],0x2f);const bits=b.readUInt32LE(p+9);return [1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];}
  if(type==='VP8X')return [1+b.readUIntLE(p+12,3),1+b.readUIntLE(p+15,3)];
 }
 throw Error('Missing lossless artwork dimensions: '+path);
}
function fixture(decoded=false){
 const requests=[];
 class Image{constructor(){this.complete=false;this.naturalWidth=0;}set src(v){this.url=String(v);requests.push(this.url);if(decoded&&this.url.endsWith('.webp')){[this.naturalWidth,this.naturalHeight]=webpDimensions(this.url);this.complete=true;}}get src(){return this.url||'';}addEventListener(){}}
 const source=readFileSync('our-polaroid-project/living-ocean.js','utf8').replace("new URL('./',import.meta.url)","new URL('https://example.test/our-polaroid-project/')").replaceAll('export ','');
 const context={URL,Image,matchMedia:()=>({matches:false,addEventListener(){}}),document:{hidden:false,addEventListener(){}},IntersectionObserver:class{observe(){}unobserve(){}},requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
 vm.createContext(context);vm.runInContext(source+';this.paint=paintVoyage;',context);
 const c={clearRect(){},fillRect(){},beginPath(){},arc(){},fill(){},save(){this.angle=0;},restore(){},translate(x,y){this.y=y;},rotate(a){this.angle=a;},drawImage(...args){if(args.length===5)this.subject={y:this.y,angle:this.angle,w:args[3],h:args[4]};}};
 return {context,c,requests};
}
test('sixteen-scene voyage loads only selected keepsakes and reuses them on the next cycle',()=>{
 const {context,c,requests}=fixture();assert.equal(requests.length,2,'only existing water/boat foundations at import');
 context.paint(c,22.5);assert.ok(requests.at(-1).endsWith('/rave-duck-trio.webp'));
 context.paint(c,23);assert.equal(requests.length,3,'pending selected image requested once');
 for(let i=0;i<16;i++)context.paint(c,i*15+7.5);
 assert.equal(requests.length,17,'water, branded boat and fifteen other subjects');assert.equal(new Set(requests).size,17);
 for(let i=0;i<16;i++)context.paint(c,240+i*15+7.5);
 assert.equal(requests.length,17,'no new requests on repeated cycle');
});
test('enlarged boats and raft remain vertically inside the strip throughout their passes',()=>{
 const {context,c}=fixture(true);
 for(const [index,label,minHeight]of [[0,'branded sailboat',130],[9,'explorer boat',130],[6,'raver raft',120]]){
  for(let j=0;j<180;j++){
   context.paint(c,index*15+(j+.5)*15/180);const s=c.subject;assert.ok(s,label+' drawn');
   const half=(Math.abs(Math.cos(s.angle))*s.h+Math.abs(Math.sin(s.angle))*s.w)/2;
   assert.ok(s.y-half>=0&&s.y+half<=150,label+' rocking stays inside ocean');assert.ok(s.h>=minHeight,label+' uses larger presentation');
  }
 }
});
