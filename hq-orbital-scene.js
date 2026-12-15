/* Local orbital flight study. Procedural 3D geometry; no progress, storage or network writes. */
(function(root){'use strict';
 const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const RING_RADII=Object.freeze([1.45,1.67,1.88]),GLOBE_MASK_RADIUS=.87/.77;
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
 const vertex=`attribute vec3 position;attribute vec3 normal;attribute float along;uniform mat3 basis;uniform vec3 origin;uniform vec2 viewport;uniform vec2 center;uniform float radius;uniform float expand;uniform float perspective;uniform float mode;varying vec3 N;varying float U;varying vec3 P;varying vec2 RefUV;
 void main(){vec3 p=origin+basis*(position+normal*expand);N=basis*normal;U=along;P=p;RefUV=mode>5.5?vec2((1300.+clamp((position.x-.05)/1.46,0.,1.)*680.)/2172.,(315.-(position.y-.07)*220.)/724.):vec2((position.x*650.+1100.)/2172.,(360.-position.y*650.)/724.);float lens=1./(1.-p.z*perspective);vec2 pixel=center+vec2(p.x,-p.y)*radius*lens;gl_Position=vec4(pixel.x/viewport.x*2.-1.,1.-pixel.y/viewport.y*2.,-p.z*.12,1.);}`;
 const fragment=`precision highp float;uniform vec3 color;uniform float opacity;uniform float mode;uniform float phase;uniform float reveal;uniform float energy;uniform sampler2D referenceMap;varying vec3 N;varying float U;varying vec3 P;varying vec2 RefUV;
 void main(){vec3 n=normalize(N);if(mode>.5&&mode<1.5){if(U>reveal)discard;float light=.35+.65*abs(dot(n,normalize(vec3(-.3,.65,1.))));float shine=pow(max(dot(n,normalize(vec3(-.25,.75,1.))),0.),28.);float pulse=pow(max(0.,1.-fract(U-phase*.46)),12.);float led=.9+pulse*(2.+energy*2.);gl_FragColor=vec4(color*light*led+vec3(1.,.89,.65)*shine*.5,opacity);return;}
 if(mode>2.5&&mode<3.5){gl_FragColor=vec4(color*1.45,opacity);return;}
 vec3 light=normalize(vec3(-.25,.65,1.)),view=normalize(vec3(-P.x*.1,-P.y*.1,5.-P.z));float diffuse=max(dot(n,light),0.),fresnel=pow(1.-abs(dot(n,view)),3.),spec=pow(max(dot(reflect(-light,n),view),0.),70.);vec3 env=mix(vec3(.045,.11,.19),vec3(.9,.77,.53),smoothstep(-.2,.85,n.y));vec3 rgb=color*(.24+diffuse*.62)+env*color*(.20+fresnel*.8)+vec3(1.,.91,.73)*spec*.95;
 if(mode>4.5){vec3 albedo=texture2D(referenceMap,clamp(RefUV,0.,1.)).rgb;rgb=albedo*(.86+diffuse*.18)+vec3(.85,.91,1.)*spec*.15+albedo*fresnel*.08;}
 else if(mode>3.5){float ribbon=pow(max(0.,sin(n.x*4.+n.y*3.+n.z*2.)),18.);rgb=mix(color*.45,vec3(.28,.54,.75),fresnel*.65)+vec3(.6,.35,.95)*ribbon*.45+vec3(.7,.95,1.)*spec*1.3;}
 gl_FragColor=vec4(rgb,opacity);}`;
 function create(stage,anchor){
  const doc=stage.ownerDocument,canvas=doc.createElement('canvas');canvas.className='hq-orbital-space';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:false});if(!gl){stage.dataset.orbitalState='unavailable';return null}
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Orbital shader: '+gl.getShaderInfoLog(s));return s}
  let program,uniforms,attributes,mask,rings,ship,referenceTexture,lost=false,lastRender=null,latestOptions=null,referenceReady=false,referenceLoaded=false;
  function mesh(g,color,mode=0,alpha=1){const buffers={};for(const[n,data,width]of [['position',g.positions,3],['normal',g.normals,3],['along',g.along,1]]){const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);buffers[n]={buffer,width}}return {buffers,color,mode,alpha,count:g.along.length}}
  const maskGeometry=sphere(GLOBE_MASK_RADIUS,GLOBE_MASK_RADIUS,GLOBE_MASK_RADIUS),ringGeometry=RING_RADII.map(r=>torus(r,.012));
  const shipParts=root.OLAOrbitalShip.build(),groups=new Map();for(const g of shipParts){const key=[...g.color,g.kind,g.alpha].join(',');if(!groups.has(key))groups.set(key,{positions:[],normals:[],along:[],color:g.color,kind:g.kind,alpha:g.alpha});const m=groups.get(key);for(const k of ['positions','normals','along'])for(const value of g[k])m[k].push(value)}
  const reference=new root.Image();
  function uploadReference(){
   gl.bindTexture(gl.TEXTURE_2D,referenceTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,reference);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);referenceReady=true;
  }
  function initialize(){
   program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Orbital program: '+gl.getProgramInfoLog(program));gl.useProgram(program);
   uniforms={};for(const n of ['basis','origin','viewport','center','radius','expand','perspective','color','opacity','mode','phase','reveal','energy','referenceMap'])uniforms[n]=gl.getUniformLocation(program,n);
   attributes={};for(const n of ['position','normal','along'])attributes[n]=gl.getAttribLocation(program,n);
   mask=mesh(maskGeometry,[0,0,0]);rings=ringGeometry.map((g,i)=>mesh(g,[[.25,.93,.86],[.92,.69,.30],[.48,.65,1.]][i],1));ship=[...groups.values()].map(g=>mesh(g,g.color,g.kind,g.alpha));
   referenceReady=false;referenceTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,referenceTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([5,29,33,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);if(referenceLoaded)uploadReference();
   gl.clearColor(0,0,0,0);gl.colorMask(true,true,true,true);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);lastRender=null;
  }
  initialize();stage.append(canvas);stage.dataset.orbitalState='ready';
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;lastRender=null;canvas.hidden=true;stage.dataset.orbitalState='lost';stage.classList.remove('has-orbital-space')});
  canvas.addEventListener('webglcontextrestored',()=>{
   try{initialize();lost=false;canvas.hidden=false;stage.dataset.orbitalState='ready';delete stage.dataset.orbitalFallback;if(latestOptions)renderer.render(latestOptions)}
   catch(error){lost=true;canvas.hidden=true;stage.dataset.orbitalState='error';stage.dataset.orbitalFallback=String(error.message);stage.classList.remove('has-orbital-space')}
  });
  reference.onload=()=>{referenceLoaded=true;if(lost)return;uploadReference();if(latestOptions)renderer.render(latestOptions)};
  reference.src=new URL('assets/models/ola-vessel-reference-material-v2.png?v=20261204-reference2',doc.querySelector('script[src*="hq-orbital-scene.js"]').src).href;
  function draw(m,basis,origin,opacity=1,expand=0){gl.uniformMatrix3fv(uniforms.basis,false,basis);gl.uniform3fv(uniforms.origin,origin);gl.uniform3fv(uniforms.color,m.color);gl.uniform1f(uniforms.mode,m.mode);gl.uniform1f(uniforms.opacity,opacity);gl.uniform1f(uniforms.expand,expand);for(const[n,b]of Object.entries(m.buffers)){gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);gl.enableVertexAttribArray(attributes[n]);gl.vertexAttribPointer(attributes[n],b.width,gl.FLOAT,false,0,0)}gl.drawArrays(gl.TRIANGLES,0,m.count)}
  const renderer={canvas,render(options){
   latestOptions=options;const {width,height,phase=0,energy=0,reduced=false,inspect=false,viewYaw=0,viewPitch=0,interactionPhase=0}=options;
   // Reduced Motion keeps ambient travel and LED chase still; only deliberate
   // globe rotation supplies this separate pose, which freezes when input stops.
   const posePhase=reduced?(Number.isFinite(interactionPhase)?interactionPhase:0):phase;
   if(lost||!width||!height)return false;const stageRect=stage.getBoundingClientRect(),r=anchor.getBoundingClientRect(),globe=anchor.querySelector('canvas'),c=globe?.getBoundingClientRect()||r,px=Math.min(root.devicePixelRatio||1,1.5),radius=inspect?Math.min(width*.23,height*.34):c.width*.80*.77/2;
   if(!radius)return false;const signature=[width,height,c.width,c.left,c.top,phase,energy,reduced,inspect,viewYaw,viewPitch,posePhase,referenceReady].join(',');if(signature===lastRender)return true;lastRender=signature;const w=Math.round(width*px),h=Math.round(height*px);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(uniforms.viewport,width,height);gl.uniform2f(uniforms.center,inspect?width/2:c.left+c.width/2-stageRect.left,inspect?height/2:c.top+c.height/2-stageRect.top);gl.uniform1f(uniforms.radius,radius);gl.uniform1f(uniforms.phase,reduced?0:phase);gl.uniform1f(uniforms.energy,reduced?0:energy);gl.uniform1f(uniforms.perspective,0);
   if(!inspect){gl.colorMask(false,false,false,false);draw(mask,IDENTITY,[0,0,0]);gl.colorMask(true,true,true,true)}gl.uniform1f(uniforms.perspective,.07);
   if(!inspect)for(let i=0;i<3;i++){gl.uniform1f(uniforms.reveal,growth(i,phase,reduced));const b=ringBasis(i,posePhase);draw(rings[i],b,[0,0,0],.88+energy*.1);gl.depthMask(false);draw(rings[i],b,[0,0,0],.12+energy*.13,.028);gl.depthMask(true)}
   const f=inspect?{position:[0,0,0],basis:root.OLAOrbitalShip.viewBasis(viewYaw,viewPitch)}:flight(posePhase,clamp((width/2-45)/(radius*2.35),.45,1)),scale=inspect?(width<700?1.15:1.35):.52;const basis=f.basis.map(x=>x*scale);gl.uniform1f(uniforms.reveal,1);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,referenceTexture);gl.uniform1i(uniforms.referenceMap,0);
   for(const m of ship){if(m.alpha<1){gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE)}draw(m,basis,f.position,m.alpha);if(m.alpha<1){gl.depthMask(true);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}}
   stage.classList.add('has-orbital-space');canvas.dataset.shipAppearance='reference-textured-volume';canvas.dataset.materialReady=String(referenceReady);canvas.dataset.shipParts=String(shipParts.length);canvas.dataset.shipDrawCalls=String(ship.length);canvas.dataset.phase=posePhase.toFixed(4);canvas.dataset.reducedMotion=String(reduced);canvas.dataset.shipPosition=f.position.map(x=>x.toFixed(3)).join(',');canvas.dataset.rings=rings.map((_,i)=>growth(i,phase,reduced).toFixed(3)).join(',');return true;
  }};return renderer;
 }
 const api={flight,ringBasis,growth,create,ringRadii:RING_RADII,globeMaskRadius:GLOBE_MASK_RADIUS};root.OLAOrbitalScene=Object.freeze(api);if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
