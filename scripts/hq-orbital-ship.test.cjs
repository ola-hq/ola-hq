const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {build,viewBasis}=require('../hq-orbital-ship.js'),parts=build();
test('the ship is finite normal-bearing 3D geometry, with a hull, canopy, swept blades and annular engine',()=>{
 for(const p of parts){assert.equal(p.positions.length,p.normals.length);assert.equal(p.positions.length,p.along.length*3);assert.equal(p.along.length%3,0);for(const n of p.positions)assert.ok(Number.isFinite(n));for(let i=0;i<p.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(...p.normals.slice(i,i+3))-1)<1e-6)}
 const hull=parts.find(p=>p.name==='Deep teal continuous hull'),span=k=>{const a=hull.positions.filter((_,i)=>i%3===k);return Math.max(...a)-Math.min(...a)};assert.ok(span(0)>1.6&&span(1)>.29&&span(2)>.48);assert.ok(parts.find(p=>p.name==='Violet wraparound cockpit'));assert.equal(parts.filter(p=>p.name.includes(' swept blade')).length,4);assert.ok(parts.find(p=>p.name==='Cyan reactor torus'));
});
test('the hull closes at both ends and every welded surface edge has two adjacent triangles',()=>{
 const p=parts.find(p=>p.name==='Deep teal continuous hull'),ids=new Map(),edges=new Map();function id(i){const k=p.positions.slice(i*3,i*3+3).map(x=>Math.round(x*1e6)).join(',');if(!ids.has(k))ids.set(k,ids.size);return ids.get(k)}
 for(let i=0;i<p.along.length;i+=3){const face=[id(i),id(i+1),id(i+2)];if(new Set(face).size<3)continue;for(let e=0;e<3;e++){const a=face[e],b=face[(e+1)%3],key=a<b?a+':'+b:b+':'+a;edges.set(key,(edges.get(key)||0)+1)}}for(const n of edges.values())assert.equal(n,2);
});
test('front, rear, top and arbitrary inspection bearings are orthonormal',()=>{for(const yaw of[0,Math.PI/2,-Math.PI/2,Math.PI,.6])for(const pitch of[0,.45,1.45]){const m=viewBasis(yaw,pitch);for(let i=0;i<3;i++){assert.ok(Math.abs(Math.hypot(...m.slice(i*3,i*3+3))-1)<1e-9);for(let j=i+1;j<3;j++)assert.ok(Math.abs(m.slice(i*3,i*3+3).reduce((s,x,k)=>s+x*m[j*3+k],0))<1e-9)}}});
test('standalone GLB is the same complete mesh model without any image-plane texture',()=>{
 const b=fs.readFileSync('assets/models/ola-orbital-vessel-v1.glb');assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);const n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n).toString());assert.equal(j.meshes.length,parts.length);assert.equal(j.images,undefined);assert.equal(j.textures,undefined);assert.ok(b.length<4e6);const start=28+n;
 j.meshes.forEach((m,i)=>{const a=j.accessors[m.primitives[0].attributes.POSITION],v=j.bufferViews[a.bufferView];assert.equal(a.count,parts[i].along.length);for(let k=0;k<parts[i].positions.length;k++)assert.ok(Math.abs(b.readFloatLE(start+v.byteOffset+k*4)-parts[i].positions[k])<1e-6)});
});
test('both entrances load ship geometry before the renderer',()=>{for(const name of['index.html','app/index.html']){const s=fs.readFileSync(name,'utf8');assert.ok(s.indexOf('hq-orbital-ship.js?v=20261204-solid1')<s.indexOf('hq-orbital-scene.js?v=20261204-solid1'))}});
test('the model has a substantial silhouette from every direction, including the old edge-on failure',()=>{
 const bounds=m=>{const lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];for(const g of parts)for(let i=0;i<g.positions.length;i+=3){const p=g.positions.slice(i,i+3);for(let axis=0;axis<2;axis++){const v=m[axis]*p[0]+m[axis+3]*p[1]+m[axis+6]*p[2];lo[axis]=Math.min(lo[axis],v);hi[axis]=Math.max(hi[axis],v)}}return hi.map((x,i)=>x-lo[i])};
 for(const yaw of[0,Math.PI/2,-Math.PI/2,Math.PI])for(const pitch of[0,.7,1.45]){const span=bounds(viewBasis(yaw,pitch));assert.ok(span[0]>.5&&span[1]>.5)}
});
