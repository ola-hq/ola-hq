import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('new ocean artwork makes no import-time requests and only loads a needed scene once',()=>{
 const requests=[],images=[];
 class Image{constructor(){images.push(this);this.complete=false;this.naturalWidth=0;this.handlers={};}set src(v){this.url=String(v);requests.push(this.url);}get src(){return this.url||'';}addEventListener(t,f){this.handlers[t]=f;}}
 const source=readFileSync('our-polaroid-project/living-ocean.js','utf8').replace("new URL('./',import.meta.url)","new URL('https://example.test/our-polaroid-project/')").replaceAll('export ','');
 const context={URL,Image,matchMedia:()=>({matches:false,addEventListener(){}}),document:{hidden:false,addEventListener(){}},IntersectionObserver:class{observe(){}unobserve(){}},requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
 vm.createContext(context);vm.runInContext(source+';this.paint=paintVoyage;',context);
 assert.equal(requests.filter(p=>p.includes('/ocean65/')).length,0,'no seven-image download on unrelated page import');
 const c={clearRect(){},fillRect(){},beginPath(){},arc(){},fill(){},save(){},restore(){},translate(){},rotate(){},drawImage(){}};
 context.paint(c,22.5);assert.deepEqual(requests.filter(p=>p.includes('/ocean65/')).map(p=>p.split('/').pop()),['rave-duck-trio.webp']);
 context.paint(c,23);assert.equal(requests.filter(p=>p.includes('/ocean65/')).length,1,'pending image is not requested again');
 context.paint(c,37.5);assert.equal(requests.filter(p=>p.includes('/ocean65/')).length,2);assert.ok(requests.at(-1).endsWith('/instant-camera.webp'));
});
