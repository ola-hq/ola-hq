"""Bounded authentic normal Arcade capture PROPOSAL. No top-level source/app/network execution."""
import argparse,base64,hashlib,json,os,posixpath,re,stat,struct,subprocess,urllib.parse
from html.parser import HTMLParser
from pathlib import Path,PurePosixPath
MAX_BODY=2097152
MAX_URLS=1400
def digest(b):return hashlib.sha256(b).hexdigest()

def safe_path(value):
 if not isinstance(value,str)or not re.fullmatch(r'[A-Za-z0-9_./-]+',value)or value.startswith('/')or any(x in ('','..','.')for x in value.split('/')):raise ValueError('Unsafe relative path')
 return value

def read_regular(root,relative,cap=MAX_BODY):
 relative=safe_path(relative);root=Path(root).resolve();parts=PurePosixPath(relative).parts
 current=root
 for part in parts:
  current=current/part
  if current.is_symlink():raise ValueError('Symlink rejected')
 if current.resolve().parent!=root and root not in current.resolve().parents:raise ValueError('Path outside root')
 st=current.lstat()
 if not stat.S_ISREG(st.st_mode)or st.st_size>cap:raise ValueError('Member size/type bound')
 fd=os.open(current,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
 try:
  st=os.fstat(fd)
  if not stat.S_ISREG(st.st_mode)or st.st_size>cap:raise ValueError('Member size/type bound')
  parts=[];n=0
  while True:
   b=os.read(fd,65536)
   if not b:break
   n+=len(b)
   if n>cap:raise ValueError('Growing member')
   parts.append(b)
  if n!=st.st_size:raise ValueError('Changed/oversize member')
  return b''.join(parts)
 finally:os.close(fd)

def css_references(text):
 text=re.sub(r'/\*.*?\*/','',text,flags=re.S)
 refs=[a or b for a,b in re.findall(r'url\(\s*(?:["\']([^"\']*)["\']|([^\s)]+))\s*\)',text)]
 refs+=re.findall(r'@import\s+["\']([^"\']+)["\']',text,flags=re.I)
 return refs

def js_code_mask(text):
 # Preserve offsets while excluding comments and quoted/template text from code-token searches.
 out=list(text);i=0
 while i<len(text):
  start=i
  if text.startswith('//',i):
   end=text.find('\n',i);i=len(text)if end<0 else end
  elif text.startswith('/*',i):
   end=text.find('*/',i+2)
   if end<0:raise ValueError('Unterminated module comment')
   i=end+2
  elif text[i]in "\"'`":
   quote=text[i];i+=1
   while i<len(text):
    if text[i]=='\\':i+=2;continue
    if text[i]==quote:i+=1;break
    i+=1
   if quote=='`'and '${'in text[start:i]and re.search(r'\bimport\s*\(',text[start:i]):raise ValueError('Template-expression module dependency requires explicit review')
  else:i+=1;continue
  out[start:i]=' '*(i-start)
 return ''.join(out)

def module_references(text):
 # V8 parses static import/export syntax only: no link, evaluate, application globals or network.
 parser="const fs=require('node:fs'),vm=require('node:vm');const s=fs.readFileSync(0,'utf8');const m=new vm.SourceTextModule(s);process.stdout.write(JSON.stringify(m.dependencySpecifiers));"
 result=subprocess.run(['node','--experimental-vm-modules','--max-old-space-size=64','-e',parser],input=text,text=True,capture_output=True,timeout=5)
 if result.returncode or len(result.stdout)>65536:raise ValueError('Bounded static module parse failed')
 refs=json.loads(result.stdout)
 if not isinstance(refs,list)or len(refs)>MAX_URLS or any(not isinstance(x,str)or len(x.encode())>2048 for x in refs):raise ValueError('Module reference bound')
 mask=js_code_mask(text)
 for match in re.finditer(r'\bimport\s*\(',mask):
  i=match.end()
  # The code mask blanks string tokens; find the literal in the original at the same offset.
  i=match.end()
  while i<len(text)and text[i].isspace():i+=1
  if i>=len(text)or text[i]not in "\"'":raise ValueError('Nonliteral dynamic module dependency requires explicit review')
  quote=text[i];end=text.find(quote,i+1)
  if end<0 or '\\'in text[i+1:end]:raise ValueError('Escaped dynamic module dependency requires explicit review')
  after=end+1
  while after<len(text)and text[after].isspace():after+=1
  if after>=len(text)or text[after]!=')':raise ValueError('Dynamic module options require explicit review')
  refs.append(text[i+1:end])
 return refs

class Resources(HTMLParser):
 def __init__(self):super().__init__();self.refs=[];self.inline=[];self.script=None;self.style=None
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag in ('img','source','video','audio','iframe','track','embed')and a.get('src'):self.refs.append(a['src'])
  if tag=='video'and a.get('poster'):self.refs.append(a['poster'])
  if tag=='object'and a.get('data'):self.refs.append(a['data'])
  if tag in ('image','use')and(a.get('href')or a.get('xlink:href')):self.refs.append(a.get('href')or a['xlink:href'])
  if tag in ('img','source')and a.get('srcset'):
   if 'data:'in a['srcset']:raise ValueError('Complex data srcset requires explicit review')
   self.refs.extend(part.strip().split()[0]for part in a['srcset'].split(',')if part.strip())
  if a.get('style'):self.refs.extend(css_references(a['style']))
  if tag=='style':self.style=[]
  if tag=='script':
   if a.get('src'):self.refs.append(a['src'])
   elif a.get('type','').lower()not in ('application/json','application/ld+json'):self.script=[]
  if tag=='link'and set(a.get('rel','').lower().split())&{'stylesheet','icon','preload','modulepreload'}and a.get('href'):self.refs.append(a['href'])
 def handle_data(self,data):
  if self.script is not None:self.script.append(data)
  if self.style is not None:self.style.append(data)
 def handle_endtag(self,tag):
  if tag=='script'and self.script is not None:self.inline.append(''.join(self.script));self.script=None
  if tag=='style'and self.style is not None:self.refs.extend(css_references(''.join(self.style)));self.style=None

def resource_sink_inventory(text):
 # Full code SHA is mandatory too. Markers record reviewed construction classes,
 # including computed URL callers; this is not arbitrary symbolic evaluation.
 mask=js_code_mask(text)
 patterns={'URL-construction':r'\bnew\s+URL\s*\(','fetch':r'\bfetch\s*\(','dynamic-import':r'\bimport\s*\(','worker':r'\b(?:Worker|SharedWorker|importScripts)\s*\(','source-assignment':r'\.src\s*=','href-assignment':r'\.href\s*='}
 return {key:len(re.findall(pattern,mask))for key,pattern in patterns.items()}
BaseResources=Resources
class Resources(BaseResources):
 def handle_starttag(self,tag,attrs):
  super().handle_starttag(tag,attrs);a=dict(attrs)
  if tag=="link"and a.get("rel","").lower()=="manifest"and a.get("href"):self.refs.append(a["href"])

TEXT={'.html','.svg','.css','.js','.mjs','.webmanifest'}
EXCEPTIONS={
 'assets/brand-entries/polaroid-cutout-5817e84d33f7.png':(3532355,'5817e84d33f7fce34ac36a7a0068ea0e3ac5123771d8bca3afc5573f90ad7c64'),
 'assets/models/ola-hq-sculpted-globe-v7.glb':(2958152,'6bc065b7b3cbfb26a0dd2e5e7cd41c4686f212e4b2fd1c297d52bc0040a1ad80')}
def gitblob(data):return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
def resource_literals(text):
 return sorted(set(m.group(2)for m in re.finditer(r'''(?=(["'`])([^"'`\n]{1,2048})\1)''',text)if re.search(r'\.(?:css|m?js|json|webmanifest|png|webp|jpe?g|svg|woff2?|ttf|otf|ico|glb|gltf|mp[34]|wav|ogg|webm)(?:[?#].*)?$',m.group(2))and not m.group(2).startswith('data:')))
def model_embedded(data):
 if len(data)<28 or struct.unpack_from('<III',data)!=(0x46546c67,2,len(data)):raise ValueError('GLB header')
 n,kind=struct.unpack_from('<II',data,12)
 if kind!=0x4e4f534a or n>1024*1024 or n+28>len(data):raise ValueError('GLB JSON bound')
 doc=json.loads(data[20:20+n]);binbytes,bintype=struct.unpack_from('<II',data,20+n)
 if bintype!=0x004e4942 or 28+n+binbytes!=len(data):raise ValueError('GLB BIN bound')
 def walk(value):
  if isinstance(value,dict):
   if 'uri'in value:raise ValueError('External/URI GLB dependency is not allowed')
   for x in value.values():walk(x)
  elif isinstance(value,list):
   for x in value:walk(x)
 walk(doc)
 for view in doc.get('bufferViews',[]):
  if view.get('buffer')!=0 or not 0<=view.get('byteOffset',0)<=binbytes or not 0<=view.get('byteLength',-1)<=binbytes-view.get('byteOffset',0):raise ValueError('GLB buffer range')
 return doc
def member_cap(path,spec):
 row=spec['exactMemberExceptions'].get(path)
 if row:
  if path not in EXCEPTIONS or (row.get('bytes'),row.get('sha256'))!=EXCEPTIONS[path]:raise ValueError('Unknown/changed member exception')
  return row['bytes']
 return MAX_BODY
def verify_source_row(data,row):
 if len(data)!=row['sourceBytes']or digest(data)!=row['sourceSHA256']or gitblob(data)!=row['sourceGitBlob']:raise ValueError('Maintained source body identity')
def verify_member(path,data,spec,protected=None,binding=None,fallback=False):
 if len(data)>member_cap(path,spec):raise ValueError('Member bound')
 if path in EXCEPTIONS and (len(data),digest(data))!=EXCEPTIONS[path]:raise ValueError('Exact member exception bytes')
 if protected is not None and protected!=digest(data):raise ValueError('Supplied normal protected hash mismatch')
 if fallback and (not binding or binding['bytes']!=len(data)or binding['sha256']!=digest(data)or not binding['mime'].startswith(('image/','font/'))):raise ValueError('Normal release fallback proof')
 if path.endswith('.glb'):model_embedded(data)
 return digest(data)
def validate_spec(spec):
 limits=spec['limits']
 if limits!={'defaultMemberBytes':2097152,'bodyBytes':56*1024*1024,'artifactBytes':64*1024*1024,'bodyFiles':320,'urls':1400,'localReleaseMetadataBytes':16*1024*1024,'artifactRetentionDays':1,'workflowMinutes':15}:raise ValueError('Unreviewed limits')
 if spec['repository']!='ola-hq/ola-hq'or spec['reviewedHead']!='154e113184cf5f7d2d91876260a290789e29213a'or spec['reviewedTree']!='730fe73e52194da7c38c6715cda951573c79f76e'or spec['compiledCommit']!='0756b31362c1452aa946764c0d99df0b0276b216':raise ValueError('Fixed source/ref identity')
 if set(spec['exactMemberExceptions'])!=set(EXCEPTIONS):raise ValueError('Exception set')
 for p in EXCEPTIONS:member_cap(p,spec)
 seeds={r['path']:r for r in spec['inputs']}
 if len(seeds)!=len(spec['inputs'])or len(seeds)>320:raise ValueError('Input count/duplicates')
 for path,row in seeds.items():
  safe_path(path);safe_path(row['sourcePath'])
  if Path(path).suffix.lower()not in TEXT|{'.png','.webp','.jpg','.jpeg','.ico','.woff','.woff2','.ttf','.otf','.glb'}or any(x in {'private','vault','visitor','tests','test','docs','outputs'}for x in path.lower().split('/')):raise ValueError('Public body classification')
  if not isinstance(row['sourceBytes'],int)or not 0<row['sourceBytes']<=member_cap(path,spec)or not re.fullmatch('[a-f0-9]{64}',row['sourceSHA256'])or not re.fullmatch('[a-f0-9]{40}',row['sourceGitBlob']):raise ValueError('Source pin schema')
 if sum(r['sourceBytes']for r in seeds.values())>limits['bodyBytes']:raise ValueError('Source aggregate')
 if len(spec['documentFiles'])!=13 or any(p not in seeds for p in spec['documentFiles']):raise ValueError('Document closure')
 return seeds
def verify_source(source,spec):
 seeds=validate_spec(spec);source=Path(source)
 for row in seeds.values():
  data=read_regular(source,row['sourcePath'],member_cap(row['path'],spec));verify_source_row(data,row)
  if row['path'].endswith('.glb'):model_embedded(data)
 for row in spec['producerSourcePins']:
  data=read_regular(source,row['path'])
  if (len(data),digest(data),gitblob(data))!=(row['bytes'],row['sha256'],row['gitBlob']):raise ValueError('Normal producer identity')
 registry=read_regular(source,'scripts/lab-routes.json')
 if digest(registry)!=spec['labRegistrySHA256']:raise ValueError('Lab registry pin')
 return {'sourcePaths':len(seeds),'sourceBytes':sum(r['sourceBytes']for r in seeds.values()),'normalCompiledOutputPresent':False}
def source_script(source,key,spec):
 row=spec['sourceScripts'].get(key)
 if not row:raise ValueError('Unreviewed compiled script/inline identity: '+key)
 data=read_regular(source,row['sourcePath'])
 if '#inline:'in key:
  parser=Resources();parser.feed(data.decode());text=parser.inline[int(key.rsplit(':',1)[1])]
 else:text=data.decode()
 if digest(text.encode())!=row['sourceSHA256']or resource_sink_inventory(text)!=row['sinkInventory']:raise ValueError('Script construction class/source pin')
 modules=module_references(text)
 expected=sorted({r['reference']for r in row['literals']if r['kind']=='runtime-candidate'})
 if modules!=row['modules']or [x for x in resource_literals(text)if x not in modules]!=expected:raise ValueError('Unreviewed source resource literal')
 return text,row
def compiled_script(source,key,data,spec):
 text,row=source_script(source,key,spec)
 # These selected source consumers have no normal inline data transformation.
 # Do not accept a new transformation by merely copying source bytes over it.
 if data!=text.encode():raise ValueError('Unreviewed normal compiled script transformation: '+key)
 for target in row['requiredURLs']:
  path=urllib.parse.unquote(urllib.parse.urlsplit(target).path.lstrip('/'))
  if path not in {x['path']for x in spec['inputs']}:raise ValueError('Unpinned dynamic resource')
 return list(row['requiredURLs'])
def legacy_document(path,spec):
 if path not in ['studio/'+n+'/index.html'for n in ['games','wave-relay-pocket','wave-relay','flight']]:return None
 target='lab/'+path.split('/')[1]+'/'
 href=posixpath.relpath(target.rstrip('/'),posixpath.dirname(path))+'/'
 canonical=spec['frontendSite']+target
 return ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OLA Labs</title><link rel="canonical" href="'+canonical+'"><meta http-equiv="refresh" content="0; url='+href+'"><script>const target=new URL('+json.dumps(href)+',location.href);target.search=location.search;target.hash=location.hash;location.replace(target.href);</script></head><body><a href="'+href+'">Continue to OLA Labs</a></body></html>\n').encode()
def compiled_references(source,path,data,spec):
 if path.endswith(('.html','.svg')):
  parser=Resources();parser.feed(data.decode());refs=list(parser.refs)
  expected=legacy_document(path,spec)
  if expected is not None:
   if data!=expected:raise ValueError('Normal legacy redirect producer mismatch')
  else:
   for i,code in enumerate(parser.inline):refs+=compiled_script(source,path+'#inline:'+str(i),code.encode(),spec)
  return refs,parser.inline
 if path.endswith('.css'):return css_references(data.decode()),[]
 if path.endswith(('.js','.mjs')):return module_references(data.decode())+compiled_script(source,path,data,spec),[]
 if path.endswith('.webmanifest'):
  doc=json.loads(data);return [r['src']for r in doc.get('icons',[])+doc.get('screenshots',[])],[]
 return [],[]
def resource_identity(value,base,spec,reverse):
 if not value or value.startswith(('#','data:','blob:')):return None,None,None
 u=urllib.parse.urlsplit(urllib.parse.urljoin(spec['origin']+'/'+base,value))
 if u.scheme!='https'or u.username or u.password:raise ValueError('Automatic resource scheme/credentials')
 normal=urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,'',''));absolute=urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,u.query,''))
 if any(r['base']==base and r['url']==absolute for r in spec['externalDependencies']):return 'external',None,absolute
 path=reverse.get(normal)
 if path is None:
  if u.netloc not in (urllib.parse.urlsplit(spec['origin']).netloc,'ola-hq.com','ola-hq.github.io'):raise ValueError('Unapproved automatic origin: '+base+' '+value)
  path=urllib.parse.unquote(u.path.lstrip('/'))
  if u.netloc=='ola-hq.github.io'and path.startswith('ola-hq/'):path=path[7:]
  if path.endswith('/'):path+='index.html'
 safe_path(path)
 if path not in {row['path']for row in spec['inputs']}:raise ValueError('Unpinned automatic dependency: '+base+' '+value+' -> '+path)
 return 'resident',path,absolute
def capture(source,out,spec,context):
 source=Path(source);site=source/'.site';out=Path(out);seeds=validate_spec(spec)
 verify_source(source,spec)
 if out.exists()or out.is_symlink():raise ValueError('Exclusive output required')
 release_raw=read_regular(site,'release.json',spec['limits']['localReleaseMetadataBytes']);release=json.loads(release_raw)
 if release.get('source_sha')!=spec['compiledCommit']or str(release.get('workflow_run_id'))!=context['run']or not isinstance(release.get('protected_sha256'),dict)or not isinstance(release.get('media_delivery'),dict):raise ValueError('Normal enabled build/release/run identity')
 protected=release['protected_sha256'];delivery=release['media_delivery'];reverse={r['url']:p for p,r in delivery.items()};urls={};bodies={};folded={};total=0;inline=set();external=[]
 def add_url(value,path):
  u=urllib.parse.urlsplit(value)
  if u.scheme!='https'or u.username or u.password or len(value.encode())>2048:raise ValueError('URL schema')
  value=urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,u.query,''))
  if len(urls)>=1400 and value not in urls:raise ValueError('URL limit')
  if urls.setdefault(value,path)!=path:raise ValueError('URL mapping conflict')
 def resolve(value,base):
  kind,path,absolute=resource_identity(value,base,spec,reverse)
  if kind is None:return None
  if kind=='external':external.append({'base':base,'url':absolute,'resident':False});return None
  u=urllib.parse.urlsplit(absolute);add_url(absolute,path);add_url(spec['origin']+'/'+path+('?' +u.query if u.query else ''),path);return path
 out.mkdir(mode=0o700);pending=sorted(seeds)
 while pending:
  path=pending.pop(0)
  if path in bodies:continue
  safe_path(path)
  if folded.setdefault(path.casefold(),path)!=path:raise ValueError('Casefold collision')
  row=seeds[path];fallback=False;binding=delivery.get(path)
  try:data=read_regular(site,path,member_cap(path,spec))
  except FileNotFoundError:
   if binding is None or not row['sourceMIME'].startswith(('image/','font/')):raise ValueError('No normal compiled body / image-font fallback')
   data=read_regular(source,row['sourcePath'],member_cap(path,spec));verify_source_row(data,row);fallback=True
  h=verify_member(path,data,spec,protected.get(path),binding,fallback)
  if Path(path).suffix.lower()in {'.png','.jpg','.jpeg','.webp','.svg','.ico','.woff','.woff2','.ttf','.otf','.glb'}:verify_source_row(data,row)
  if path in spec['publicGames']and h!=spec['publicGames'][path]['sha256']:raise ValueError('Standalone game altered')
  if '/arcade/'in path and path.startswith(('lab/','studio/')):verify_source_row(data,row)
  total+=len(data)
  if total>spec['limits']['bodyBytes']or len(bodies)>=320:raise ValueError('Capture aggregate/file bound')
  target=out/'body'/path;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data);target.chmod(0o600)
  bodies[path]={'path':path,'file':'body/'+path,'bytes':len(data),'sha256':h,'mime':row['sourceMIME'],'origin':'normal-release-proven-source-image-font'if fallback else'normal-compiled-output'};add_url(spec['origin']+'/'+path,path)
  if binding:add_url(binding['url'],path)
  refs,scripts=compiled_references(source,path,data,spec)
  for code in scripts:
   if code.strip():inline.add(base64.b64encode(hashlib.sha256(code.encode()).digest()).decode())
  for value in refs:
   target=resolve(value,path)
   if target and target not in bodies:pending.append(target)
 for route,path in zip(spec['documentRoutes'],spec['documentFiles']):add_url(spec['origin']+route,path)
 for row in spec['extraURLs']:
  if row['path']not in bodies:raise ValueError('Action entry body absent')
  add_url(row['url'],row['path'])
 def put(name,obj):
  target=out/name;target.write_text(json.dumps(obj,indent=2)+'\n');target.chmod(0o600)
 closure={'schema':'normal-arcade463-capture-v1','normalCompiledBodiesVerified':True,'fullProjectionVerified':False,'completeOfflineActionClosure':False,'qualification':spec['scopeQualification'],'head':spec['reviewedHead'],'tree':spec['reviewedTree'],'compiledMergeRef':spec['compiledCommit'],'documents':spec['documentRoutes'],'files':list(bodies.values()),'urls':[{'url':u,'file':bodies[p]['file']}for u,p in sorted(urls.items())],'bytes':total,'inlineScriptHashes':sorted(inline),'mediaOrigins':sorted({urllib.parse.urlsplit(delivery[p]['url']).scheme+'://'+urllib.parse.urlsplit(delivery[p]['url']).netloc for p in bodies if p in delivery}),'externalDependencies':external,'excludedActionBranches':spec['excludedActionBranches']}
 put('CLOSURE.json',closure)
 put('RELEVANT-RELEASE-EVIDENCE.json',{'source_sha':release['source_sha'],'workflow_run_id':release['workflow_run_id'],'releaseSHA256':digest(release_raw),'releaseMetadataBytes':len(release_raw),'protectedTotalInNormalBuild':len(protected),'protected':{p:protected[p]for p in bodies if p in protected},'mediaDelivery':{p:delivery[p]for p in bodies if p in delivery},'budget':'Normal complete unchanged build guard passes; capture bounds are separate from production budget margin','notServedVerification':True})
 put('CAPTURE-RECEIPT.json',{'source':spec['reviewedHead'],'sourceTree':spec['reviewedTree'],'compiledMergeRef':spec['compiledCommit'],'captureRun':context['run'],'captureAttempt':context.get('attempt'),'workflowHead':context['workflowHead'],'workflowRef':context.get('workflowRef'),'helperSHA256':context['helperSHA256'],'specSHA256':context['specSHA256'],'closureSHA256':digest((out/'CLOSURE.json').read_bytes()),'bodyFiles':len(bodies),'bodyBytes':total,'mode':'NEW_NORMAL_REBUILD_NOT_ORIGINAL3679_ARTIFACT','normalCompiledBytesPreserved':True,'notFullOfflineVisualAcceptance':True,'noProviderResponseDump':True,'noPrivateProducerBodies':True})
 members=[]
 for file in sorted(out.rglob('*')):
  if file.is_symlink():raise ValueError('Output symlink')
  if file.is_file():
   rel=str(file.relative_to(out));data=file.read_bytes()
   if rel.startswith('body/'):verify_member(rel[5:],data,spec)
   elif len(data)>MAX_BODY:raise ValueError('Metadata member bound')
   members.append({'path':rel,'bytes':len(data),'sha256':digest(data)})
 put('ARTIFACT-CONTENTS.json',{'members':members,'self':'ARTIFACT-CONTENTS.json','uncompressedBytesWithoutSelf':sum(r['bytes']for r in members),'limits':spec['limits'],'exactMemberExceptions':spec['exactMemberExceptions'],'notPublicDeployment':True})
 if sum(f.stat().st_size for f in out.rglob('*')if f.is_file())>63*1024*1024:raise ValueError('64MiB artifact envelope includes 1MiB ZIP-overhead reserve')
 return {'files':len(bodies),'bodyBytes':total,'urls':len(urls),'externalDependencies':len(external),'fullProjectionVerified':False}
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--source',required=True);parser.add_argument('--output');parser.add_argument('--spec',required=True);parser.add_argument('--preflight-only',action='store_true');args=parser.parse_args()
 if os.environ.get('GITHUB_ACTIONS')!='true'or os.environ.get('GITHUB_REPOSITORY')!='ola-hq/ola-hq'or os.environ.get('GITHUB_REF')!='refs/heads/capture/arcade463-0756b31362c1':raise ValueError('Artifact-only workflow context required')
 raw=Path(args.spec).read_bytes();spec=json.loads(raw)
 if spec.get('approvedForExecution')is not True:raise ValueError('Proposal is not execution-activated')
 git=lambda *a:subprocess.run(['git',*a],cwd=args.source,check=True,capture_output=True,text=True).stdout.strip()
 if git('rev-parse','HEAD')!=spec['compiledCommit']or git('rev-parse','HEAD^{tree}')!=spec['reviewedTree']or git('status','--porcelain','--untracked-files=no'):raise ValueError('Fixed clean complete normal build source required')
 if args.preflight_only:print(json.dumps(verify_source(args.source,spec)));return
 if not args.output:raise ValueError('Output required')
 context={'run':os.environ['GITHUB_RUN_ID'],'attempt':os.environ['GITHUB_RUN_ATTEMPT'],'workflowHead':os.environ['GITHUB_SHA'],'workflowRef':os.environ['GITHUB_WORKFLOW_REF'],'helperSHA256':digest(Path(__file__).read_bytes()),'specSHA256':digest(raw)}
 print(json.dumps(capture(args.source,args.output,spec,context)))
if __name__=='__main__':main()
