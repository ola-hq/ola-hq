/* Reference-led OLA vessel geometry. Every visible part has depth, including the engine and swept blades. */
(function(root){'use strict';
 const TAU=Math.PI*2,EPS=.0001,clamp=x=>Math.max(0,Math.min(1,x));
 const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function surface(name,point,center,color,{columns=64,rows=12,kind=0,alpha=1}={}){
  const positions=[],normals=[],along=[];
  function vertex(u,v){const p=point(u,v),a=point(clamp(u+EPS),v),b=point(clamp(u-EPS),v),c=point(u,v+EPS),d=point(u,v-EPS);let n=unit(cross(a.map((x,i)=>x-b[i]),c.map((x,i)=>x-d[i])));const ref=center(u,v);if(Math.hypot(...n)<.5)n=unit(a.map((x,i)=>(u<.5?-1:1)*(x-b[i])));if(n.reduce((sum,x,i)=>sum+x*(p[i]-ref[i]),0)<0)n=n.map(x=>-x);positions.push(...p);normals.push(...n);along.push(u)}
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++)for(const[a,b]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])vertex((i+a)/columns,(j+b)/rows);
  return {name,positions,normals,along,color,kind,alpha};
 }
 const gold=[.68,.49,.25],paleGold=[.93,.81,.57],teal=[.015,.16,.19],dark=[.018,.055,.075],cyan=[.10,.94,.83],glass=[.13,.12,.36];
 function ellipsoid(name,center,radii,color,options={}){return surface(name,(u,v)=>{const lat=(u-.5)*Math.PI,a=v*TAU;return [center[0]+Math.sin(lat)*radii[0],center[1]+Math.cos(lat)*Math.cos(a)*radii[1],center[2]+Math.cos(lat)*Math.sin(a)*radii[2]]},()=>center,color,{columns:40,rows:20,...options})}
 function tube(name,path,radius,color,{columns=64,rows=8,...options}={}){
  return surface(name,(u,v)=>{const p=path(u),a=path(clamp(u+EPS)),b=path(clamp(u-EPS)),t=unit(a.map((x,i)=>x-b[i])),ref=Math.abs(t[1])>.92?[0,0,1]:[0,1,0],n=unit(cross(t,ref)),q=unit(cross(t,n)),r=typeof radius==='function'?radius(u):radius,angle=v*TAU;return p.map((x,i)=>x+r*(n[i]*Math.cos(angle)+q[i]*Math.sin(angle)))},u=>path(u),color,{columns,rows,...options});
 }
 function ring(name,x,radius,thickness,color,options={}){return tube(name,u=>[x,Math.cos(u*TAU)*radius,Math.sin(u*TAU)*radius],thickness,color,{columns:64,rows:10,...options})}
 function bezier(p,u){const v=1-u;return[0,1,2].map(i=>v*v*v*p[0][i]+3*v*v*u*p[1][i]+3*v*u*u*p[2][i]+u*u*u*p[3][i])}
 function tiltedRing(name,x,y,radius,thickness,color,options={}){const tilt=.80;return tube(name,u=>{const a=u*TAU;return[x+Math.sin(tilt)*Math.sin(a)*radius,y+Math.cos(a)*radius,Math.cos(tilt)*Math.sin(a)*radius]},thickness,color,{columns:72,rows:10,...options})}
 function build(){
  const parts=[],hullAxis=u=>[-1.13+2.64*u,-.10+.17*u+.025*Math.sin(Math.PI*u),0];
  parts.push(surface('Deep teal continuous hull',(u,v)=>{const c=hullAxis(u),r=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.72),a=v*TAU;return[c[0],c[1]+r*.20*Math.cos(a),r*.235*Math.sin(a)]},u=>hullAxis(u),[1,1,1],{columns:96,rows:32,kind:5}));
  // Reference fins are slender, rear-curling flame shapes, not the broad open hoops of the rejected study.
  for(const side of[-1,1])for(const top of[-1,1]){
   const points=top>0?[[.65,.08,.10*side],[.08,.18,.21*side],[-.55,.60,.11*side],[-1.28,.39,.03*side]]:[[.78,-.06,.12*side],[.05,-.18,.22*side],[-.65,-.54,.13*side],[-1.34,-.44,.025*side]];
   const axis=u=>bezier(points,u),width=u=>.065*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.65),thick=u=>.014*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.55);
   parts.push(surface((top>0?'Upper':'Lower')+' '+side+' swept blade',(u,v)=>{const c=axis(u),a=v*TAU;return[c[0],c[1]+width(u)*Math.cos(a),c[2]+thick(u)*Math.sin(a)]},u=>axis(u),[1,1,1],{columns:72,rows:12,kind:5}));
   for(const edge of[-1,1])parts.push(tube('Fine polished fin edge '+side+top+edge,u=>{const c=axis(u);return[c[0],c[1]+width(u)*edge,c[2]]},u=>.002+.004*Math.sin(Math.PI*u),gold,{columns:64,rows:6}));
   const curl=u=>bezier([[-.08,top*.03,side*.17],[-.5,top*.23,side*.19],[-.98,top*.28,side*.09],[-1.19,top*.18,side*.025]],u);
   parts.push(tube('Layered rear curl '+side+top,curl,u=>.003+.013*Math.sin(Math.PI*u),dark,{columns:56,rows:10}));
   parts.push(tube('Rear curl gold ridge '+side+top,u=>{const c=curl(u);return[c[0],c[1]+top*.01,c[2]]},.0035,paleGold,{columns:56,rows:6}));
  }
  parts.push(ellipsoid('Violet wraparound cockpit',[.78,.07,0],[.73,.19,.19],[1,1,1],{columns:64,rows:28,kind:6}));
  parts.push(tube('Fine cockpit gold bezel',u=>[.78+.73*Math.cos(TAU*u),.07,.19*Math.sin(TAU*u)],.006,paleGold,{columns:96,rows:8}));
  for(const x of[-.75,-.35,.1,.5,.8]){const r=Math.sqrt(1-x*x);parts.push(tube('Canopy arch '+x,u=>{const a=(u-.5)*Math.PI;return[.78+.73*x,.07+.19*r*Math.cos(a),.19*r*Math.sin(a)]},.003,gold,{columns:32,rows:6}))}
  for(const side of[-1,1]){
   parts.push(tube('Hull wave rail '+side,u=>[-1.04+2.53*u,-.06+.075*Math.sin(u*TAU),side*(.015+.23*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.72))],.0055,paleGold,{columns:96,rows:6}));
   parts.push(tube('Lower gold filigree '+side,u=>[-.94+2.35*u,-.105-.10*Math.sin(Math.PI*u),side*(.02+.16*Math.sin(Math.PI*u))],.004,gold,{columns:80,rows:6}));
   for(let i=0;i<10;i++)parts.push(ellipsoid('Warm hull running light '+side+' '+i,[-.62+i*.15,-.09,side*(.15-.006*i)],[.009,.003,.004],[1.,.63,.22],{columns:8,rows:6,kind:3}));
  }
  // The reference's visible annulus is slightly gimballed toward the side, rather than disappearing edge-on.
  const x=-1.04,y=-.075;
  parts.push(tiltedRing('Engine dark housing',x,y,.25,.026,teal));
  parts.push(tiltedRing('Engine front gold rim',x+.016,y,.277,.009,paleGold));
  parts.push(tiltedRing('Engine rear gold rim',x-.025,y,.266,.008,gold));
  parts.push(tiltedRing('Cyan reactor torus',x-.03,y,.228,.024,cyan,{kind:3}));
  parts.push(tiltedRing('Engine inner wall',x-.01,y,.192,.013,dark));
  for(let i=0;i<24;i++){const a=i*TAU/24;parts.push(tube('Engine radial band '+i,u=>[x-.045+u*.065+Math.sin(.8)*Math.sin(a)*.249,y+Math.cos(a)*.249,Math.cos(.8)*Math.sin(a)*.249],.0035,paleGold,{columns:4,rows:6}))}
  parts.push(surface('Ion exhaust',(u,v)=>{const a=v*TAU,r=.12*Math.pow(1-u,1.4);return[x-.05-u*.30,y+Math.cos(a)*r,Math.sin(a)*r+u*.12]},u=>[x-.05-u*.30,y,u*.12],cyan,{columns:20,rows:20,kind:3,alpha:.11}));
  parts.push(tiltedRing('Soft engine bloom',x-.035,y,.228,.043,cyan,{kind:3,alpha:.11}));
  return parts;
 }
 function viewBasis(yaw=0,pitch=0){const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);return[c,b*s,-a*s,0,a,b,s,-b*c,a*c]}
 const api={build,viewBasis};root.OLAOrbitalShip=Object.freeze(api);if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
