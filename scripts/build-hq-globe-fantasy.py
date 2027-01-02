"""Native 4K fictional-ocean material and clean vector-extruded OLA typography.

Reuses the original closed sphere, orbit and wave sculpture; no Earth map is
sampled. Original v7 artwork/model remains untouched. Run with Pillow, NumPy,
Shapely, fonttools and mapbox-earcut in the local graphics environment.
"""
import io, json, math, pathlib, struct, hashlib
import numpy as np
from PIL import Image
from shapely.geometry import Polygon
from shapely.ops import unary_union
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.basePen import BasePen
import mapbox_earcut

ROOT = pathlib.Path(__file__).resolve().parents[1]
SOURCE = ROOT/'assets/models/ola-hq-sculpted-globe-v7.glb'
FONT = ROOT/'collectibles/assets/brand/current/fonts/Cinzel[wght].ttf'
OUT = ROOT/'assets/models/ola-hq-fictional-globe-v8.glb'
raw_old = SOURCE.read_bytes()
json_len = struct.unpack_from('<I', raw_old, 12)[0]
old = json.loads(raw_old[20:20+json_len]); binary = raw_old[28+json_len:]
def accessor(i):
    a=old['accessors'][i]; v=old['bufferViews'][a['bufferView']]
    components={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    dtype='<f4' if a['componentType']==5126 else '<u2'; size=np.dtype(dtype).itemsize
    return np.ndarray((a['count'],components),dtype=dtype,buffer=binary,
        offset=v.get('byteOffset',0)+a.get('byteOffset',0),
        strides=(v.get('byteStride',components*size),size)).copy()
def old_mesh(i,filter_indices=None):
    p=old['meshes'][0]['primitives'][i]; ids=accessor(p['indices']).ravel()
    if filter_indices:
        wave=old['meshes'][0]['primitives'][3];wave_start=int(accessor(wave['indices']).min())
        triangles=ids.reshape(-1,3);ids=triangles[np.all(triangles<filter_indices,axis=1)|np.all(triangles>=wave_start,axis=1)].ravel()
    used=np.unique(ids); remap=np.zeros(int(used.max())+1,dtype=np.uint16); remap[used]=np.arange(len(used))
    attrs=[accessor(p['attributes'][n])[used] for n in ['POSITION','NORMAL','TEXCOORD_0']]
    lowids=accessor(p['extras']['softwareIndices']).ravel() if filter_indices is None else ids
    return {'v':np.concatenate(attrs,axis=1).tolist(),'i':remap[ids].tolist(),'low':remap[lowids].tolist()}

# A seamless 4096x2048 atlas computed on the sphere, including both poles.
# These are invented archipelagos and sweeping sea currents, never geography.
W,H=4096,2048
u,v=np.meshgrid(np.linspace(0,2*np.pi,W,dtype=np.float32),np.linspace(0,np.pi,H,dtype=np.float32))
x=np.sin(v)*np.sin(u); y=np.cos(v); z=np.sin(v)*np.cos(u)
field=(np.sin(3.2*x+2.7*y-1.4*z)+.52*np.sin(5.9*z-2.3*x+1.1*y)+.23*np.sin(10.1*x+7.7*y+4.4*z)+.09*np.sin(21*x-17*y+13*z))/1.84
land=np.clip((field-.40)*22,0,1)
flow=np.sin(22*y+4*np.sin(3*x+2*z)+3*np.cos(4*z-x))
grain=(np.sin(193*x+71*y-89*z)*np.sin(113*z-97*y+43*x))*.5+.5
water=np.clip(.32+.28*flow+.13*field,0,1)
navy=np.array([4,35,49]); teal=np.array([15,112,116]); color=navy+(teal-navy)*water[...,None]
islands=np.array([27,75,73])+(np.array([83,128,102])-np.array([27,75,73]))*(.45+.2*np.sin(7*x+3*y-4*z))[...,None]
color=color*(1-land[...,None])+islands*land[...,None]
shore=np.exp(-((field-.405)/.010)**2)
color=color*(1-shore[...,None]*.68)+np.array([233,211,159])*shore[...,None]*.68
# Fine engraved current contours with restrained gold, rather than noisy foam.
filigree=np.exp(-((flow-.88)/.035)**2)*(1-land)*.22
color=color*(1-filigree[...,None])+np.array([178,183,134])*filigree[...,None]
color+=grain[...,None]*2
color[:,-1]=color[:,0];color[0]=color[0].mean(axis=0);color[-1]=color[-1].mean(axis=0)
atlas=io.BytesIO();Image.fromarray(np.uint8(np.clip(color,0,255))).save(atlas,format='WEBP',quality=95,method=6)

meshes=[old_mesh(0),old_mesh(1,12511),{'v':[],'i':[],'low':[]},old_mesh(3)]
def vertex(mesh,xyz,normal=(0,0,1)):
    n=len(mesh['v']);mesh['v'].append([*xyz,*normal,0,0]);return n
def face(poly,mesh,z,back=False):
    for part in getattr(poly,'geoms',[poly]):
        if part.is_empty or part.area<1e-10:continue
        rings=[np.asarray(part.exterior.coords)[:-1]]+[np.asarray(r.coords)[:-1] for r in part.interiors]
        pts=np.concatenate(rings);ends=np.cumsum([len(r) for r in rings]).astype(np.uint32)
        tris=mapbox_earcut.triangulate_float64(pts,ends);start=len(mesh['v'])
        for px,py in pts:vertex(mesh,(px,py,z),(0,0,-1) if back else (0,0,1))
        for a,b,c in tris.reshape(-1,3):
            delta1=pts[b]-pts[a];delta2=pts[c]-pts[a]
            if (delta1[0]*delta2[1]-delta1[1]*delta2[0]<0)!=back:b,c=c,b
            mesh['i'].extend([start+int(a),start+int(b),start+int(c)])
def solid(poly):
    inset=poly.buffer(-.0025,join_style=1)
    face(inset,meshes[2],1.01);face(poly.difference(inset),meshes[1],1.01);face(poly,meshes[1],.935,back=True)
    for part in getattr(poly,'geoms',[poly]):
        for ring in [part.exterior,*part.interiors]:
            coords=list(ring.coords)
            for a,b in zip(coords,coords[1:]):
                dx,dy=b[0]-a[0],b[1]-a[1];length=math.hypot(dx,dy)
                if not length:continue
                n=(dy/length,-dx/length,0);m=meshes[1];start=len(m['v'])
                for p in [(*a,.935),(*b,.935),(*a,1.01),(*b,1.01)]:vertex(m,p,n)
                m['i'].extend([start,start+1,start+2,start+1,start+3,start+2])

font=instantiateVariableFont(TTFont(FONT),{'wght':650},inplace=False)
glyphs=font.getGlyphSet();cmap=font.getBestCmap()
class Outline(BasePen):
    def __init__(self):super().__init__(glyphs);self.rings=[];self.points=[]
    def _moveTo(self,p):self.points=[p]
    def _lineTo(self,p):self.points.append(p)
    def _curveToOne(self,a,b,c):
        p=self._getCurrentPoint()
        for t in np.linspace(0,1,17)[1:]:self.points.append(tuple((1-t)**3*p[k]+3*(1-t)**2*t*a[k]+3*(1-t)*t*t*b[k]+t**3*c[k] for k in (0,1)))
    def _qCurveToOne(self,a,b):
        p=self._getCurrentPoint()
        for t in np.linspace(0,1,17)[1:]:self.points.append(tuple((1-t)**2*p[k]+2*(1-t)*t*a[k]+t*t*b[k] for k in (0,1)))
    def _closePath(self):
        if len(self.points)>2:self.rings.append(self.points)
    def _endPath(self):self._closePath()
def text(word,width,baseline):
    names=[cmap.get(ord(c),'space') for c in word];advance=sum(glyphs[n].width for n in names)
    scale=width/advance;cursor=-width/2
    for name in names:
        pen=Outline();glyphs[name].draw(pen);shape=Polygon()
        contours=[]
        for ring in pen.rings:
            points=[(cursor+px*scale,baseline+py*scale) for px,py in ring]
            area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(points,points[1:]+points[:1]))
            contours.append((Polygon(points).buffer(0),area))
        if contours:
            outer_sign=max(contours,key=lambda item:abs(item[1]))[1]>0
            solid_rings=[p for p,a in contours if (a>0)==outer_sign]
            holes=[p for p,a in contours if (a>0)!=outer_sign]
            shape=unary_union(solid_rings).difference(unary_union(holes))
        if not shape.is_empty:solid(shape)
        cursor+=glyphs[name].width*scale
text('OLA HQ',1.46,-.12)
text('OUR WAVES · ONE HOME',1.02,-.28)
for m in meshes:
    if not m['low']:m['low']=m['i'].copy()
    elif len(m['low'])!=len(m['i']) and m is meshes[1]:m['low']=m['i'].copy()
    assert len(m['v'])<65536

data=bytearray();views=[];accessors=[]
def view(blob,**extra):
    data.extend(b'\0'*(-len(data)%4));start=len(data);data.extend(blob)
    views.append(dict(buffer=0,byteOffset=start,byteLength=len(blob),**extra));return len(views)-1
def acc(blob,typ,component,count,**extra):
    accessors.append(dict(bufferView=blob,componentType=component,count=count,type=typ,**extra));return len(accessors)-1
primitives=[]
for mat,m in enumerate(meshes):
    a=np.asarray(m['v'],dtype='<f4');vb=view(a.tobytes(),byteStride=32,target=34962)
    attrs={'POSITION':acc(vb,'VEC3',5126,len(a),byteOffset=0,min=a[:,:3].min(axis=0).tolist(),max=a[:,:3].max(axis=0).tolist()),'NORMAL':acc(vb,'VEC3',5126,len(a),byteOffset=12),'TEXCOORD_0':acc(vb,'VEC2',5126,len(a),byteOffset=24)}
    indices=acc(view(np.asarray(m['i'],dtype='<u2').tobytes(),target=34963),'SCALAR',5123,len(m['i']))
    low=acc(view(np.asarray(m['low'],dtype='<u2').tobytes()),'SCALAR',5123,len(m['low']))
    primitives.append(dict(attributes=attrs,indices=indices,material=mat,extras={'softwareIndices':low}))
images=[]
for i,item in enumerate(old['images']):
    vv=old['bufferViews'][item['bufferView']];blob=atlas.getvalue() if i==0 else binary[vv['byteOffset']:vv['byteOffset']+vv['byteLength']]
    images.append({'bufferView':view(blob),'mimeType':'image/webp'})
model={k:old[k] for k in ['asset','extensionsUsed','extensionsRequired','scene','scenes','nodes','samplers','textures','materials']}
model.update(meshes=[{'primitives':primitives}],bufferViews=views,accessors=accessors,images=images,buffers=[{'byteLength':len(data)}],extras={'fictionalWorld':True,'textureSize':[W,H],'continuousBody':True,'originalWaveAndOrbitPreserved':True,'typography':'Cinzel vector outlines, weight650, closed solid extrusions with inset faces','noEarthMap':True,'sourceModelSHA256':hashlib.sha256(raw_old).hexdigest(),'fontSHA256':hashlib.sha256(FONT.read_bytes()).hexdigest()})
model['asset']={'version':'2.0','generator':'OLA HQ fictional ocean and vector marquee v8'}
model['materials'][0]['name']='Imaginary archipelagos and engraved sea currents'
model['materials'][2]['name']='Clean solid vector OLA HQ marquee'
encoded=json.dumps(model,separators=(',',':')).encode();encoded+=b' '*(-len(encoded)%4);data.extend(b'\0'*(-len(data)%4))
chunks=struct.pack('<II',len(encoded),0x4e4f534a)+encoded+struct.pack('<II',len(data),0x004e4942)+data
OUT.write_bytes(struct.pack('<III',0x46546c67,2,len(chunks)+12)+chunks)
print(json.dumps({'model':OUT.name,'bytes':OUT.stat().st_size,'vertices':[len(m['v']) for m in meshes],'triangles':[len(m['i'])//3 for m in meshes],'atlas':[W,H]}))
