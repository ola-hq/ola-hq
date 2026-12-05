/* Authored OLA toy-vessel geometry. Every visible part has depth, including the engine and swept blades. */
(function(root){'use strict';
 const TAU=Math.PI*2,EPS=.0001,clamp=x=>Math.max(0,Math.min(1,x));
 const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function surface(name,point,center,color,{columns=64,rows=12,kind=0,alpha=1}={}){
  const positions=[],normals=[],along=[];
  function vertex(u,v){const p=point(u,v),a=point(clamp(u+EPS),v),b=point(clamp(u-EPS),v),c=point(u,v+EPS),d=point(u,v-EPS);let n=unit(cross(a.map((x,i)=>x-b[i]),c.map((x,i)=>x-d[i])));const ref=center(u,v);if(Math.hypot(...n)<.5)n=unit(a.map((x,i)=>(u<.5?-1:1)*(x-b[i])));if(n.reduce((sum,x,i)=>sum+x*(p[i]-ref[i]),0)<0)n=n.map(x=>-x);positions.push(...p);normals.push(...n);along.push(u)}
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++)for(const[a,b]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])vertex((i+a)/columns,(j+b)/rows);
  return {name,positions,normals,along,color,kind,alpha};
 }
 const gold=[.91,.64,.25],paleGold=[1.,.83,.43],teal=[.015,.16,.19],dark=[.018,.055,.075],cyan=[.10,.94,.83],glass=[.13,.12,.36];
 function ellipsoid(name,center,radii,color,options={}){return surface(name,(u,v)=>{const lat=(u-.5)*Math.PI,a=v*TAU;return [center[0]+Math.sin(lat)*radii[0],center[1]+Math.cos(lat)*Math.cos(a)*radii[1],center[2]+Math.cos(lat)*Math.sin(a)*radii[2]]},()=>center,color,{columns:40,rows:20,...options})}
 function tube(name,path,radius,color,{columns=64,rows=8,...options}={}){
  return surface(name,(u,v)=>{const p=path(u),a=path(clamp(u+EPS)),b=path(clamp(u-EPS)),t=unit(a.map((x,i)=>x-b[i])),ref=Math.abs(t[1])>.92?[0,0,1]:[0,1,0],n=unit(cross(t,ref)),q=unit(cross(t,n)),r=typeof radius==='function'?radius(u):radius,angle=v*TAU;return p.map((x,i)=>x+r*(n[i]*Math.cos(angle)+q[i]*Math.sin(angle)))},u=>path(u),color,{columns,rows,...options});
 }
 function ring(name,x,radius,thickness,color,options={}){return tube(name,u=>[x,Math.cos(u*TAU)*radius,Math.sin(u*TAU)*radius],thickness,color,{columns:64,rows:10,...options})}
 function build(){
  const parts=[];
  const hullAxis=u=>[-.68+1.64*u,.018*Math.sin(Math.PI*u),0];
  parts.push(surface('Deep teal continuous hull',(u,v)=>{const c=hullAxis(u),r=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.66),a=v*TAU;return[c[0],c[1]+r*.15*Math.cos(a),r*.245*Math.sin(a)]},u=>hullAxis(u),teal,{columns:80,rows:28}));
  parts.push(ellipsoid('Gold lower keel',[.06,-.055,0],[.81,.105,.185],gold));
  // Four swept, tapered airfoils; gold edging follows the actual curved surfaces.
  for(const side of[-1,1])for(const top of[-1,1]){
   const axis=u=>[.55-1.53*u,top*(.015+.31*Math.pow(Math.sin(u*Math.PI*.82),1.4)),side*(.065+.34*Math.sin(u*Math.PI*.83))];
   const width=u=>.105*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.65);
   parts.push(surface((top>0?'Upper':'Lower')+' '+side+' swept blade',(u,v)=>{const p=axis(u),a=v*TAU,w=width(u);return[p[0]+w*.45*Math.cos(a),p[1]+(.014+.022*Math.sin(Math.PI*u))*Math.sin(a),p[2]+side*w*Math.cos(a)]},u=>axis(u),gold,{columns:64,rows:12}));
   for(const edge of[-1,1])parts.push(tube('Blade polished edge '+side+top+edge,u=>{const p=axis(u),w=width(u);return[p[0]+w*.45*edge,p[1]+top*.013,p[2]+side*w*edge]},u=>.004+.007*Math.sin(Math.PI*u),paleGold,{columns:48,rows:6}));
   parts.push(tube('Teal blade inlay '+side+top,u=>{const p=axis(u);return[p[0],p[1]+top*.024,p[2]]},u=>.003+.009*Math.sin(Math.PI*u),teal,{columns:48,rows:6}));
  }
  // Wraparound canopy with a gold bezel and real arch-shaped ribs.
  parts.push(ellipsoid('Violet wraparound cockpit',[.34,.125,0],[.435,.16,.195],glass,{kind:4}));
  parts.push(tube('Cockpit gold bezel',u=>[.34+.435*Math.cos(TAU*u),.125,.195*Math.sin(TAU*u)],.012,paleGold,{columns:80,rows:8}));
  for(const x of[-.7,-.25,.25,.67]){const r=Math.sqrt(1-x*x);parts.push(tube('Canopy arch '+x,u=>{const a=(u-.5)*Math.PI;return[.34+.435*x,.125+.16*r*Math.cos(a),.195*r*Math.sin(a)]},.006,gold,{columns:24,rows:6}))}
  // Gold hull filigree and luminous running lights are physical tubes.
  for(const side of[-1,1]){
   parts.push(tube('Hull wave rail '+side,u=>{const r=Math.sin(Math.PI*u);return[-.65+1.57*u,.018+.05*Math.sin(u*TAU),side*(.017+.225*Math.pow(Math.max(0,r),.66))]},.009,paleGold,{columns:72,rows:6}));
   parts.push(tube('Lower hull seam '+side,u=>[-.58+1.42*u,-.08+.04*Math.sin(Math.PI*u),side*(.04+.12*Math.sin(Math.PI*u))],.005,gold,{columns:48,rows:6}));
   for(let i=0;i<7;i++)parts.push(ellipsoid('Hull running light '+side+' '+i,[-.36+i*.11,-.018,side*(.19-.012*i)],[.012,.006,.006],cyan,{columns:8,rows:6,kind:3}));
  }
  // Raised gold OLA lettering on both sides, made from small tubes rather than decals.
  for(const side of[-1,1]){
   const at=(x,y)=>[-.025+side*x,.025+y,side*.243];
   parts.push(tube('Raised O '+side,u=>at(-.095+.026*Math.cos(u*TAU),.042*Math.sin(u*TAU)),.004,paleGold,{columns:24,rows:6}));
   const lines=[[[0,.042],[0,-.042]],[[0,-.042],[.04,-.042]],[[.065,-.042],[.09,.042]],[[.09,.042],[.117,-.042]],[[.077,-.008],[.105,-.008]]];
   lines.forEach((line,i)=>parts.push(tube('Raised LA '+side+' '+i,u=>at(line[0][0]+(line[1][0]-line[0][0])*u,line[0][1]+(line[1][1]-line[0][1])*u),.0035,paleGold,{columns:4,rows:6})));
  }
  // Open annular propulsion unit: rear-facing hole, outer housing, cyan torus and radial fittings.
  parts.push(ring('Engine dark housing',-.69,.225,.045,dark));
  parts.push(ring('Engine front gold rim',-.66,.255,.014,gold));
  parts.push(ring('Engine rear gold rim',-.735,.25,.012,paleGold));
  parts.push(ring('Cyan reactor torus',-.752,.208,.027,cyan,{kind:3}));
  parts.push(ring('Engine inner wall',-.72,.166,.017,teal));
  for(let i=0;i<16;i++){const a=i*TAU/16;parts.push(tube('Engine radial band '+i,u=>[-.77+u*.105,Math.cos(a)*.227,Math.sin(a)*.227],.006,paleGold,{columns:4,rows:6}))}
  parts.push(surface('Ion exhaust', (u,v)=>{const a=v*TAU,r=.145*Math.pow(1-u,1.4);return[-.77-u*.39,Math.cos(a)*r,Math.sin(a)*r]},u=>[-.77-u*.39,0,0],cyan,{columns:20,rows:20,kind:3,alpha:.12}));
  parts.push(ring('Soft engine bloom',-.765,.205,.05,cyan,{kind:3,alpha:.12}));
  return parts;
 }
 function viewBasis(yaw=0,pitch=0){const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);return[c,b*s,-a*s,0,a,b,s,-b*c,a*c]}
 const api={build,viewBasis};root.OLAOrbitalShip=Object.freeze(api);if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
