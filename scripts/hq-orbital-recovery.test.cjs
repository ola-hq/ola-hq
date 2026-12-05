const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

// Exercise the actual scene, including reinitialization. Every GPU handle is
// invalidated on restoration, so accidentally reusing old buffers/programs or
// textures fails at its first use rather than producing a false recovery PASS.
function fixture({available=true}={}){
 let generation=0,nextId=0,activeProgram=null,arrayBuffer=null,texture=null,failCompile=false;
 const resources=[],uploads=[],draws=[],images=[],enabled=new Set(),attributes=new Map(),uniforms=new Map();
 const blend=[];
 const constants=['VERTEX_SHADER','FRAGMENT_SHADER','COMPILE_STATUS','LINK_STATUS','ARRAY_BUFFER','STATIC_DRAW','TEXTURE_2D','RGBA','UNSIGNED_BYTE','TEXTURE_MIN_FILTER','TEXTURE_MAG_FILTER','LINEAR','TEXTURE_WRAP_S','TEXTURE_WRAP_T','CLAMP_TO_EDGE','DEPTH_TEST','BLEND','SRC_ALPHA','ONE_MINUS_SRC_ALPHA','ONE','COLOR_BUFFER_BIT','DEPTH_BUFFER_BIT','FLOAT','TRIANGLES','TEXTURE0','HIGH_FLOAT','MAX_TEXTURE_SIZE'];
 const gl=Object.fromEntries(constants.map((name,i)=>[name,i+1]));
 function make(kind){const value={kind,generation,id:++nextId};resources.push(value);return value}
 function valid(value,kind){assert.ok(value,kind+' must be allocated');assert.equal(value.kind,kind);assert.equal(value.generation,generation,'restored renderer used stale '+kind)}
 function uniform(location,value){valid(location,'uniform');valid(activeProgram,'program');assert.equal(location.program,activeProgram);uniforms.set(location.name,value)}
 Object.assign(gl,{
  createShader:()=>make('shader'),shaderSource:s=>valid(s,'shader'),compileShader:s=>valid(s,'shader'),getShaderParameter(){if(failCompile){failCompile=false;return false}return true},getShaderInfoLog:()=>'simulated shader failure',
  createProgram:()=>make('program'),attachShader:(p,s)=>{valid(p,'program');valid(s,'shader')},linkProgram:p=>valid(p,'program'),getProgramParameter:()=>true,getProgramInfoLog:()=>'',useProgram:p=>{valid(p,'program');activeProgram=p},
  getUniformLocation:(p,name)=>{valid(p,'program');return {...make('uniform'),name,program:p}},getAttribLocation:(p,name)=>{valid(p,'program');return ['position','normal','along'].indexOf(name)},
  createBuffer:()=>make('buffer'),bindBuffer:(target,b)=>{valid(b,'buffer');arrayBuffer=b},bufferData:(target,data)=>{valid(arrayBuffer,'buffer');assert.ok(data.length>0)},
  createTexture:()=>make('texture'),bindTexture:(target,t)=>{valid(t,'texture');texture=t},texImage2D:(...args)=>{valid(texture,'texture');uploads.push({generation,texture,source:args.at(-1),image:args.length===6})},texParameteri:()=>{},
  uniformMatrix3fv:(l,t,v)=>uniform(l,Array.from(v)),uniform3fv:(l,v)=>uniform(l,Array.from(v)),uniform2f:(l,a,b)=>uniform(l,[a,b]),uniform1f:uniform,uniform1i:uniform,
  enableVertexAttribArray:()=>{},vertexAttribPointer:(index)=>{valid(arrayBuffer,'buffer');attributes.set(index,arrayBuffer)},
  enable:k=>enabled.add(k),clearColor:()=>{},blendFunc:(a,b)=>{blend[0]=a;blend[1]=b},depthMask:()=>{},colorMask:()=>{},viewport:()=>{},clear:()=>{},activeTexture:()=>{},
  getShaderPrecisionFormat:()=>({precision:23}),getParameter:()=>8192,isContextLost:()=>false,
  deleteBuffer:()=>{},deleteTexture:()=>{},deleteShader:()=>{},deleteProgram:()=>{},
  drawArrays(){
   valid(activeProgram,'program');valid(texture,'texture');
   for(const b of attributes.values())valid(b,'buffer');
   assert.equal(attributes.size,3,'restoration must rebind every attribute');
   assert.ok(enabled.has(gl.DEPTH_TEST)&&enabled.has(gl.BLEND),'restoration must reapply GL state');
   draws.push({generation,program:activeProgram.id,mode:uniforms.get('mode'),origin:uniforms.get('origin'),basis:uniforms.get('basis'),phase:uniforms.get('phase'),energy:uniforms.get('energy'),reveal:uniforms.get('reveal')});
  }
 });
 const listeners=new Map(),classes=new Set();
 const canvas={className:'',dataset:{},hidden:false,width:0,height:0,setAttribute(){},getContext:()=>available?gl:null,
  addEventListener(name,fn){const list=listeners.get(name)||[];list.push(fn);listeners.set(name,list)}};
 const doc={createElement(name){assert.equal(name,'canvas');return canvas},querySelector:()=>({src:'https://test.invalid/hq-orbital-scene.js'})};
 const stage={ownerDocument:doc,dataset:{},children:[],append(node){this.children.push(node)},getBoundingClientRect:()=>({left:0,top:0}),classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}};
 const anchor={getBoundingClientRect:()=>({left:100,top:100,width:200,height:200}),querySelector:()=>null};
 const win={devicePixelRatio:1,Image:class{constructor(){images.push(this)}},
  OLAOrbitalShip:{build:()=>[{positions:[0,0,0,1,0,0,0,1,0],normals:[0,0,1,0,0,1,0,0,1],along:[0,.5,1],color:[1,1,1],kind:5,alpha:1}]},
  requestAnimationFrame(){throw Error('scene must not create a second animation loop')}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../hq-orbital-scene.js'),'utf8'),{window:win,URL});
 const renderer=win.OLAOrbitalScene.create(stage,anchor);
 function emit(name){let prevented=false;for(const fn of listeners.get(name)||[])fn({preventDefault(){prevented=true}});return prevented}
 return {renderer,api:win.OLAOrbitalScene,stage,canvas,classes,listeners,resources,uploads,draws,images,gl,
  loss(){return emit('webglcontextlost')},
  failNextCompile(){failCompile=true},
  restore(){generation++;activeProgram=arrayBuffer=texture=null;enabled.clear();attributes.clear();uniforms.clear();blend.length=0;emit('webglcontextrestored')},
  loadImage(){const img=images[0];assert.ok(img);img.complete=true;img.naturalWidth=img.width=2172;img.naturalHeight=img.height=724;img.onload()}
 };
}
const options={width:390,height:600,phase:.8,energy:.4};

test('unavailable WebGL leaves the existing fallback in control',()=>{
 const f=fixture({available:false});
 assert.equal(f.renderer,null);assert.equal(f.stage.children.length,0);assert.equal(f.classes.has('has-orbital-space'),false);assert.equal(f.resources.length,0);
});

test('the same canvas restores fresh GPU resources and the latest held phase through repeated loss',()=>{
 const f=fixture(),canvas=f.renderer.canvas;
 assert.equal(f.renderer.render(options),true);f.loadImage();
 const initialPrograms=f.resources.filter(r=>r.kind==='program').length;
 assert.equal(f.uploads.filter(u=>u.image).length,1);
 for(let cycle=0;cycle<3;cycle++){
  assert.equal(f.loss(),true,'preventDefault permits a context restoration');
  assert.equal(f.stage.dataset.orbitalState,'lost');assert.equal(canvas.hidden,true);assert.equal(f.classes.has('has-orbital-space'),false);
  const latest={...options,phase:2.75+cycle};const before=f.draws.length;
  assert.equal(f.renderer.render(latest),false);assert.equal(f.draws.length,before,'lost GL must not draw');
  f.restore();
  assert.equal(f.renderer.canvas,canvas);assert.deepEqual(f.stage.children,[canvas]);assert.equal(canvas.hidden,false);assert.equal(f.stage.dataset.orbitalState,'ready');assert.equal(f.classes.has('has-orbital-space'),true);
  assert.ok(f.draws.length>before,'restoration must repaint without waiting for another drag');
  assert.equal(Number(canvas.dataset.phase),latest.phase);
  assert.equal(f.draws.at(-1).generation,cycle+1);
  assert.ok(f.uploads.some(u=>u.generation===cycle+1&&u.image&&u.source===f.images[0]),'the already-loaded material must be reuploaded');
  assert.equal(f.resources.filter(r=>r.kind==='program').length,initialPrograms+cycle+1);
  assert.equal(f.images.length,1,'restoration reuses the source image');
 }
 assert.equal(f.listeners.get('webglcontextlost').length,1);assert.equal(f.listeners.get('webglcontextrestored').length,1);
});

test('a failed restoration keeps fallback visible and a later valid restoration recovers',()=>{
 const f=fixture();f.renderer.render(options);f.loadImage();f.loss();f.failNextCompile();
 assert.doesNotThrow(()=>f.restore());assert.equal(f.stage.dataset.orbitalState,'error');assert.match(f.stage.dataset.orbitalFallback,/shader/i);
 assert.equal(f.canvas.hidden,true);assert.equal(f.classes.has('has-orbital-space'),false);
 const before=f.draws.length;assert.equal(f.renderer.render({...options,phase:3.5}),false);assert.equal(f.draws.length,before);
 f.loss();f.restore();assert.equal(f.stage.dataset.orbitalState,'ready');assert.equal(f.canvas.hidden,false);assert.equal(f.stage.dataset.orbitalFallback,undefined);assert.equal(Number(f.canvas.dataset.phase),3.5);assert.deepEqual(f.stage.children,[f.canvas]);
});

test('Reduced Motion preserves a still default and permits only explicit orbital interaction',()=>{
 const f=fixture();const initial={...options,reduced:true,phase:4,energy:1};
 assert.equal(f.renderer.render(initial),true);
 const pose0=f.draws.findLast(d=>d.mode===5).origin;
 const span=Math.max(.45,Math.min(1,(390/2-45)/(200*.80*.77/2*2.35)));
 assert.deepEqual(pose0,Array.from(f.api.flight(0,span).position));
 const stillRings=f.draws.filter(d=>d.mode===1);
 for(let i=0;i<3;i++)assert.deepEqual(stillRings[i*2].basis,Array.from(f.api.ringBasis(i,0)));
 const start=f.draws.length;assert.equal(f.renderer.render(initial),true);assert.equal(f.draws.length,start,'identical idle options do not animate');
 for(const phase of [1,2]){
  const before=f.draws.length;assert.equal(f.renderer.render({...initial,interactionPhase:phase}),true);
  const current=f.draws.slice(before),ship=current.findLast(d=>d.mode===5),rings=current.filter(d=>d.mode===1);
  assert.notDeepEqual(ship.origin,pose0);assert.deepEqual(ship.origin,Array.from(f.api.flight(phase,span).position));assert.ok(rings.length>=3);
  for(let i=0;i<3;i++)assert.deepEqual(rings[i*2].basis,Array.from(f.api.ringBasis(i,phase)));
  assert.equal(ship.phase,0,'LED shader phase stays still');assert.equal(ship.energy,0,'decorative energy stays off');
  const held=f.draws.length;f.renderer.render({...initial,interactionPhase:phase});assert.equal(f.draws.length,held,'held interaction has no independent clock');
 }
});
