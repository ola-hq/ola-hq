/* Local orbital flight study. Procedural 3D geometry; no progress, storage or network writes. */
(function(root){'use strict';
 const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function flight(phase=0,span=1){
  const t=phase*.9-2.3,position=[2.05*span*Math.cos(t),.45-1.4*Math.sin(t),1.45*Math.sin(t+.7)];
  const forward=norm([-2.05*span*Math.sin(t),-1.4*Math.cos(t),1.45*Math.cos(t+.7)]),side=norm(cross(forward,[0,1,0])),up=norm(cross(side,forward)),bank=Math.sin(t*2)*.22;
  const u=up.map((v,i)=>v*Math.cos(bank)+side[i]*Math.sin(bank)),s=side.map((v,i)=>v*Math.cos(bank)-up[i]*Math.sin(bank));
  return {position,basis:[...forward,...u,...s]};
 }
 function ringBasis(index,phase){
  const tilt=[.62,1.12,-.92][index],azimuth=-phase*.58+index*TAU/3,c=Math.cos(azimuth),s=Math.sin(azimuth),ct=Math.cos(tilt),st=Math.sin(tilt);
  return [c,s,0,-s*ct,c*ct,st,s*st,-c*st,ct];
 }
 function growth(index,phase,reduced=false){return reduced?1:clamp(phase*1.35-index*.78)}
 function geometry(surface,columns=64,rows=8){
  const positions=[],normals=[],along=[];
  function vertex(u,v){const p=surface(u,v),du=surface(u+.0001,v),dv=surface(u,v+.0001),n=norm(cross(du.map((x,i)=>x-p[i]),dv.map((x,i)=>x-p[i])));positions.push(...p);normals.push(...n);along.push(u)}
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++)for(const [a,b]of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])vertex((i+a)/columns,(j+b)/rows);
  return {positions,normals,along};
 }
 const sphere=(rx,ry,rz,center=[0,0,0])=>geometry((u,v)=>{const a=u*TAU,b=(v-.5)*Math.PI;return [center[0]+Math.cos(a)*Math.cos(b)*rx,center[1]+Math.sin(b)*ry,center[2]+Math.sin(a)*Math.cos(b)*rz]},40,18);
 function torus(radius,tube,axis='z',center=[0,0,0]){return geometry((u,v)=>{const a=u*TAU,b=v*TAU,r=radius+Math.cos(b)*tube,p=[Math.cos(a)*r,Math.sin(a)*r,Math.sin(b)*tube];return (axis==='x'?[p[2],p[0],p[1]]:p).map((x,i)=>x+center[i])},112,6)}
 const IDENTITY=[1,0,0,0,1,0,0,0,1];
 const vertex=`attribute vec3 position;attribute vec3 normal;attribute float along;uniform mat3 basis;uniform vec3 origin;uniform vec2 viewport;uniform vec2 center;uniform float radius;uniform float expand;uniform float perspective;varying vec3 N;varying float U;varying float Z;varying vec2 T;
 void main(){vec3 p=origin+basis*(position+normal*expand);N=basis*normal;U=along;Z=p.z;T=vec2(position.x/1.9+.5,.5-position.y/.634);float lens=1./(1.-p.z*perspective);vec2 pixel=center+vec2(p.x,-p.y)*radius*lens;gl_Position=vec4(pixel.x/viewport.x*2.-1.,1.-pixel.y/viewport.y*2.,-p.z*.12,1.);}`;
 const fragment=`precision highp float;uniform vec3 color;uniform float opacity;uniform float mode;uniform float phase;uniform float reveal;uniform float energy;uniform sampler2D artwork;varying vec3 N;varying float U;varying float Z;varying vec2 T;
 void main(){if(mode>1.5){vec4 tex=texture2D(artwork,T);if(tex.a<.08)discard;gl_FragColor=vec4(tex.rgb,tex.a*opacity);return;}if(mode>0.5&&mode<1.5&&U>reveal)discard;vec3 n=normalize(N);float light=.35+.65*abs(dot(n,normalize(vec3(-.3,.65,1.))));float shine=pow(max(dot(n,normalize(vec3(-.25,.75,1.))),0.),28.);float pulse=pow(max(0.,1.-fract(U-phase*.46)),12.);float led=mode>0.5&&mode<1.5?(.9+pulse*(2.+energy*2.)):1.;float rim=pow(1.-abs(n.z),2.);vec3 rgb=color*light*led+vec3(1.,.89,.65)*shine*.5;gl_FragColor=vec4(rgb,opacity);}`;
 function create(stage,anchor){
  const doc=stage.ownerDocument,canvas=doc.createElement('canvas');canvas.className='hq-orbital-space';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:false});if(!gl)return null;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Orbital shader: '+gl.getShaderInfoLog(s));return s}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;gl.useProgram(program);
  const uniforms={};for(const n of ['basis','origin','viewport','center','radius','expand','perspective','color','opacity','mode','phase','reveal','energy','artwork'])uniforms[n]=gl.getUniformLocation(program,n);
  const attributes={};for(const n of ['position','normal','along'])attributes[n]=gl.getAttribLocation(program,n);
  function mesh(g,color,mode=0){const buffers={};for(const[n,data,width]of [['position',g.positions,3],['normal',g.normals,3],['along',g.along,1]]){const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);buffers[n]={buffer,width}}return {buffers,color,mode,count:g.along.length}}
  const mask=mesh(sphere(1,1,1),[0,0,0]),rings=[1.45,1.67,1.88].map((r,i)=>mesh(torus(r,.012),[[.25,.93,.86],[.92,.69,.30],[.48,.65,1.]][i],1));
  const skin=mesh(geometry((u,v)=>[(u-.5)*1.9,(v-.5)*.634,.05+Math.cos((u-.5)*Math.PI)*.055],24,8),[1,1,1],2),texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);let artworkReady=false;
  const art=new root.Image();art.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);artworkReady=true};art.src=new URL('assets/living-sky-20261127/ola-passage-vessel.webp',doc.querySelector('script[src*="hq-orbital-scene.js"]').src).href;
  let lost=false,lastRender=null;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.hidden=true;stage.classList.remove('has-orbital-space')});stage.append(canvas);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  function draw(m,basis,origin,opacity=1,expand=0){gl.uniformMatrix3fv(uniforms.basis,false,basis);gl.uniform3fv(uniforms.origin,origin);gl.uniform3fv(uniforms.color,m.color);gl.uniform1f(uniforms.mode,m.mode);gl.uniform1f(uniforms.opacity,opacity);gl.uniform1f(uniforms.expand,expand);for(const[n,b]of Object.entries(m.buffers)){gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);gl.enableVertexAttribArray(attributes[n]);gl.vertexAttribPointer(attributes[n],b.width,gl.FLOAT,false,0,0)}gl.drawArrays(gl.TRIANGLES,0,m.count)}
  return {canvas,render({width,height,phase=0,energy=0,reduced=false}){
   if(lost||!artworkReady||!width||!height)return false;const stageRect=stage.getBoundingClientRect(),r=anchor.getBoundingClientRect(),globe=anchor.querySelector('canvas'),c=globe?.getBoundingClientRect()||r,px=Math.min(root.devicePixelRatio||1,1.5),radius=c.width*.80*.77/2;
   if(!radius)return false;const signature=[width,height,c.width,c.left,c.top,phase,energy,reduced].join(',');if(signature===lastRender)return true;lastRender=signature;const w=Math.round(width*px),h=Math.round(height*px);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(uniforms.viewport,width,height);gl.uniform2f(uniforms.center,c.left+c.width/2-stageRect.left,c.top+c.height/2-stageRect.top);gl.uniform1f(uniforms.radius,radius);gl.uniform1f(uniforms.phase,phase);gl.uniform1f(uniforms.energy,energy);gl.uniform1f(uniforms.perspective,0);
   gl.colorMask(false,false,false,false);draw(mask,IDENTITY,[0,0,0]);gl.colorMask(true,true,true,true);gl.uniform1f(uniforms.perspective,.07);
   for(let i=0;i<3;i++){gl.uniform1f(uniforms.reveal,growth(i,phase,reduced));const b=ringBasis(i,phase);draw(rings[i],b,[0,0,0],.88+energy*.1);gl.depthMask(false);draw(rings[i],b,[0,0,0],.12+energy*.13,.028);gl.depthMask(true)}
   const f=flight(reduced?0:phase,clamp((width/2-45)/(radius*2.35),.45,1)),scale=.72;const basis=f.basis.map(x=>x*scale);gl.uniform1f(uniforms.reveal,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(uniforms.artwork,0);draw(skin,basis,f.position);
   stage.classList.add('has-orbital-space');canvas.dataset.shipAppearance='original-textured-surface';canvas.dataset.phase=phase.toFixed(4);canvas.dataset.shipPosition=f.position.map(x=>x.toFixed(3)).join(',');canvas.dataset.rings=rings.map((_,i)=>growth(i,phase,reduced).toFixed(3)).join(',');return true;
  }};
 }
 const api={flight,ringBasis,growth,create};root.OLAOrbitalScene=Object.freeze(api);if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
