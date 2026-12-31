"""Capture only the reviewed public Cinema action closure after the unchanged normal build.
No network client; no source reconstruction; this module has no top-level Git or capture action.
"""
import argparse,hashlib,json,os,re,stat,subprocess,urllib.parse
from html.parser import HTMLParser
from pathlib import Path,PurePosixPath
MAX_BODY=2097152
MAX_PAYLOAD=60*1024*1024
MAX_FILES=320
MAX_URLS=2000
EXACT_FONT='assets/brand/hq-approved-20261213/tide-display05-908a9f4f5377.woff'
TEXT={'.html','.css','.js','.mjs','.json','.svg'}
KINDS={'.html','.css','.js','.mjs','.json','.svg','.png','.jpg','.jpeg','.webp','.woff','.woff2','.ttf','.otf'}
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
def public_allowed(path,seeds,documents,exact=()):
 safe_path(path);ext=PurePosixPath(path).suffix.lower()
 if ext not in KINDS:return False
 legacy={'blockbuster-wave/blockbuster-wave-full-art/2025/258.webp','blockbuster-wave/blockbuster-wave-thumbs/cinema2025-258.jpg','blockbuster-wave/blockbuster-wave-100-art/71.webp','blockbuster-wave/blockbuster-wave-thumbs/cinema2025-71.jpg'}
 if not (path.startswith(('la-ola-cinema-club/','assets/shared/','assets/ola-worlds/'))or path=='analytics.js'or path in legacy or path==EXACT_FONT or path in exact):return False
 if any(x in {'private','draft','embed'}for x in path.split('/')):return False
 if ext=='.html':return path in documents
 if path in seeds:return True
 return path=='analytics.js' or path.startswith(('assets/shared/','assets/ola-worlds/','la-ola-cinema-club/assets/'))
def validate_exact_font(data,row):
 if not row or row.get('sourceBytes')!=len(data)or row.get('sourceSHA256')!=digest(data)or row.get('sourceGitBlob')!=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest():raise ValueError('Exact approved font identity mismatch')
def validate_exact_dependency(data,row):
 if not row or row.get('sourceBytes')!=len(data)or row.get('sourceSHA256')!=digest(data)or row.get('sourceGitBlob')!=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest():raise ValueError('Exact approved public dependency identity mismatch')
def validate_body(data,binding,protected=None):
 h=digest(data)
 if len(data)>MAX_BODY:raise ValueError('Single body bound')
 if binding is not None and (binding['bytes']!=len(data)or binding['sha256']!=h):raise ValueError('Normal media/source identity mismatch')
 if protected is not None and protected!=h:raise ValueError('Protected compiled body mismatch')
 return h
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
def asset_literals(text):
 # Conservative lexical inventory, not application execution or symbolic evaluation.
 # Whole-script SHA pins bind comments/strings as well; no token is an automatic admission.
 if len(text.encode())>MAX_BODY:raise ValueError('Dynamic script size bound')
 values=sorted(set(value for _,value in re.findall(r'''(["'])([^"'\n]{1,2048})\1''',text)if '/'in value and not value.startswith('data:')and re.search(r'\.(?:webp|png|jpe?g|svg|woff2?|ttf|otf)(?:[?#].*)?$',value)))
 if len(values)>12000:raise ValueError('Dynamic literal inventory bound')
 return values
def dynamic_asset_references(path,data,spec,phase='compiled'):
 reviews=spec.get('dynamicScriptReviews',{})
 row=reviews.get(path,{}).get(phase)
 if not row or row.get('sha256')!=digest(data):raise ValueError('Unreviewed dynamic script identity: '+path+' phase='+phase)
 values=asset_literals(data.decode('utf8'))
 if len(values)!=row.get('literalCount')or digest(json.dumps(values,separators=(',',':'),ensure_ascii=False).encode())!=row.get('literalSetSHA256'):raise ValueError('Unreviewed dynamic asset literal: '+path)
 targets=row.get('requiredPaths',[]);seeds={r['path']:r for r in spec['inputs']}
 if len(targets)!=len(set(targets))or len(targets)>MAX_URLS:raise ValueError('Dynamic dependency target bound')
 for target in targets:
  if target not in seeds or not public_allowed(target,seeds,spec['documentFiles'],spec.get('exactPublicDependencies',[])):raise ValueError('Unpinned dynamic asset dependency: script='+path+' target='+target)
 # Exact reviewed lookup/legacy-comparison strings are recorded but are not fetched.
 # A changed script, inline block or literal inventory fails before capture/export.
 return ['/'+target for target in targets]

def runtime_resource_literals(text):
 # Overlapping conservative lexical candidates, not JS evaluation. Non-overlapping
 # quote regexes can consume a preceding comment/quote and miss a later URL.
 # Every candidate requires an exact disposition; none is admitted by suffix.
 if len(text.encode())>MAX_BODY:raise ValueError('Runtime resource script size bound')
 values=sorted(set(m.group(2)for m in re.finditer(r'''(?=(["'`])([^"'`\n]{1,2048})\1)''',text)if re.search(r'\.(?:css|m?js|json)(?:[?#].*)?$',m.group(2))))
 if len(values)>12000:raise ValueError('Runtime resource literal bound')
 return values

def resource_sink_inventory(text):
 # Full code SHA is mandatory too. Markers record reviewed construction classes,
 # including computed URL callers; this is not arbitrary symbolic evaluation.
 mask=js_code_mask(text)
 patterns={'URL-construction':r'\bnew\s+URL\s*\(','fetch':r'\bfetch\s*\(','dynamic-import':r'\bimport\s*\(','worker':r'\b(?:Worker|SharedWorker|importScripts)\s*\(','source-assignment':r'\.src\s*=','href-assignment':r'\.href\s*='}
 return {key:len(re.findall(pattern,mask))for key,pattern in patterns.items()}

EXCLUDED_RESOURCE_LITERALS={
 ('analytics.js','assets/shared/gdb-engagement.js?v=20261217-1'):'Exact GDB-only engagement branch; seven Cinema documents do not enter GDB and reviewed DNT/GPC startup suppresses analytics. No provider/API/body export.',
 ('assets/shared/hq-return.js','assets/shared/mobile-world-nav.js'):'Selector/Polaroid-only mobile dock branch; exact source requires our-polaroid route and no query. None of seven Cinema documents qualifies.'
}
def reviewed_runtime_resources(path,data,spec,phase,modules):
 row=spec.get('runtimeResourceReviews',{}).get(path,{}).get(phase)
 if not row or row.get('sha256')!=digest(data):raise ValueError('Unreviewed runtime-resource script: '+path+' phase='+phase)
 text=data.decode('utf8');values=runtime_resource_literals(text)
 if row.get('sinkInventory')!=resource_sink_inventory(text):raise ValueError('Unreviewed runtime resource construction class: '+path)
 decisions=row.get('literals',[])
 if [r.get('literal')for r in decisions]!=values:raise ValueError('Unreviewed stylesheet/module/data literal: '+path)
 seeds={r['path']:r for r in spec['inputs']};result=[]
 for item in decisions:
  literal=item['literal'];mode=item.get('disposition')
  if mode=='static-module-parser':
   if literal not in modules:raise ValueError('False static module disposition: '+path+' literal='+literal)
   continue
  if mode=='excluded-exact-branch':
   if EXCLUDED_RESOURCE_LITERALS.get((path,literal))!=item.get('reason'):raise ValueError('Unknown runtime resource exclusion: '+path)
   continue
  if mode!='required-exact-public-resource':raise ValueError('Missing runtime resource disposition: '+path)
  if '${'in literal or '\\'in literal:raise ValueError('Computed/escaped resource needs a separate exact contract')
  base=item.get('base')
  if base not in (path.split('#inline:')[0],'la-ola-cinema-club/index.html'):raise ValueError('Unreviewed runtime resource base')
  u=urllib.parse.urlsplit(urllib.parse.urljoin(spec['origin']+'/'+base,literal))
  if u.scheme!='https'or u.netloc!=urllib.parse.urlsplit(spec['origin']).netloc or u.username or u.password or u.fragment:raise ValueError('Runtime resource origin outside exact resident scope')
  target=urllib.parse.unquote(u.path.lstrip('/'));safe_path(target)
  if target!=item.get('path')or target not in seeds or not public_allowed(target,seeds,spec['documentFiles'],spec.get('exactPublicDependencies',[])):raise ValueError('Unpinned runtime stylesheet/module/data target: script='+path+' literal='+literal+' target='+target)
  kind={'.css':'stylesheet','.js':'module','.mjs':'module','.json':'data'}.get(PurePosixPath(target).suffix.lower())
  if not kind or item.get('kind')!=kind:raise ValueError('Runtime resource kind mismatch')
  result.append('/'+target+('?' +u.query if u.query else ''))
 return result

def references(path,data,spec=None,phase='compiled'):
 text=data.decode('utf8')
 if path.endswith(('.html','.svg')):
  h=Resources();h.feed(text)
  for i,script in enumerate(h.inline):
   modules=module_references(script);h.refs.extend(modules)
   if spec is not None:
    key=path+'#inline:'+str(i);h.refs.extend(dynamic_asset_references(key,script.encode(),spec,phase));h.refs.extend(reviewed_runtime_resources(key,script.encode(),spec,phase,modules))
  return h.refs,h.inline
 if path.endswith('.css'):return css_references(text),[]
 if path.endswith(('.js','.mjs')):
  modules=module_references(text)
  return modules+(dynamic_asset_references(path,data,spec,phase)+reviewed_runtime_resources(path,data,spec,phase,modules)if spec is not None else[]),[]
 return [],[]
def git(root,*args):
 return subprocess.run(['git',*args],cwd=root,check=True,text=True,capture_output=True).stdout.strip()
def capture(source,out,spec,context):
 source=Path(source).resolve();site=source/'.site';out=Path(out)
 if out.exists():raise ValueError('Output already exists; no overwrite/retry')
 seeds={x['path']:x for x in spec['inputs']};documents=spec['documentFiles'];origin=spec['origin']
 exact=spec.get('exactPublicDependencies',[])
 if len(exact)!=len(set(exact))or any(path not in seeds or not seeds[path].get('sourceMIME','').startswith(('image/','font/'))or not isinstance(seeds[path].get('sourceBytes'),int)or not 0<seeds[path]['sourceBytes']<=MAX_BODY or not re.fullmatch('[a-f0-9]{64}',seeds[path].get('sourceSHA256',''))or not re.fullmatch('[a-f0-9]{40}',seeds[path].get('sourceGitBlob',''))for path in exact):raise ValueError('Exact dependency source-pin contract')
 release_raw=read_regular(site,'release.json',16*1024*1024);release=json.loads(release_raw)
 if release.get('source_sha')!=spec['compiledCommit']or str(release.get('workflow_run_id'))!=context['run']:raise ValueError('Normal build/run identity mismatch')
 if 'media_delivery'not in release:raise ValueError('Expected normal enabled media/budget pipeline')
 delivery=release['media_delivery'];protected=release['protected_sha256']
 reverse={row['url']:path for path,row in delivery.items()}
 paths=set(seeds)|set(spec['additionalPaths']);pending=list(sorted(paths));bodies={};folded={};urls={};inline=set();media_origins=set();total=0
 def add_url(url,path):
  u=urllib.parse.urlsplit(url)
  if u.scheme!='https'or u.username or u.password:raise ValueError('Unsafe captured URL')
  url=urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,u.query,''))
  if len(url.encode())>2048 or (len(urls)>=MAX_URLS and url not in urls):raise ValueError('URL bound')
  old=urls.setdefault(url,path)
  if old!=path:raise ValueError('Ambiguous URL mapping')
 def resolve(value,base):
  if not value or value.startswith(('#','data:')):return None
  u=urllib.parse.urlsplit(urllib.parse.urljoin(origin+'/'+base,value));absolute=urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,u.query,''))
  normal=urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,'',''))
  if normal in reverse:
   path=reverse[normal]
   if path in seeds:
    add_url(absolute,path);media_origins.add(u.scheme+'://'+u.netloc);return path
   raise ValueError('Unpinned automatic normal media dependency: base='+base+' reference='+value+' path='+path)
  if u.netloc in (urllib.parse.urlsplit(origin).netloc,'ola-hq.com','ola-hq.github.io'):
   path=urllib.parse.unquote(u.path.lstrip('/'))
   if u.netloc=='ola-hq.github.io'and path.startswith('ola-hq/'):path=path[7:]
   if path.endswith('/'):path+='index.html'
   if public_allowed(path,seeds,documents,exact):
    if path not in seeds:raise ValueError('Unpinned automatic public dependency: base='+base+' reference='+value+' path='+path)
    add_url(origin+'/'+path+('?' +u.query if u.query else ''),path)
    if u.netloc==urllib.parse.urlsplit(origin).netloc:return path
    add_url(absolute,path);return path
  raise ValueError('Automatic dependency outside approved public closure: base='+base+' reference='+value)
 try:
  out.mkdir(parents=True)
  while pending:
   path=pending.pop(0)
   if path in bodies:continue
   if not public_allowed(path,seeds,documents,exact):raise ValueError('Path outside public scope')
   if path.casefold()in folded and folded[path.casefold()]!=path:raise ValueError('Casefold collision')
   folded[path.casefold()]=path
   binding=delivery.get(path);fallback=False
   try:data=read_regular(site,path)
   except FileNotFoundError:
    if path not in seeds or binding is None or not binding['mime'].startswith(('image/','font/')):raise ValueError('Missing compiled dependency, no approved source-image/font binding')
    data=read_regular(source,path);validate_body(data,binding);fallback=True
    row=seeds[path]
    blob=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
    if blob!=row['sourceGitBlob']:raise ValueError('Source fallback not exact reviewed Git blob')
   if path==EXACT_FONT:validate_exact_font(data,seeds.get(path))
   if path in exact:validate_exact_dependency(data,seeds.get(path))
   h=validate_body(data,binding if fallback else None,protected.get(path))
   total+=len(data)
   if total>MAX_PAYLOAD or len(bodies)>=MAX_FILES:raise ValueError('Total closure bound')
   file='body/'+path;target=out/file;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
   bodies[path]={'path':path,'file':file,'bytes':len(data),'sha256':h,'origin':'normal-source-image-proven-by-release-binding'if fallback else'normal-compiled-output'}
   add_url(origin+'/'+path,path)
   if binding:
    add_url(binding['url'],path);u=urllib.parse.urlsplit(binding['url']);media_origins.add(u.scheme+'://'+u.netloc)
   if PurePosixPath(path).suffix.lower()in TEXT:
    refs,scripts=references(path,data,spec)
    for raw in scripts:
     if raw.strip():inline.add(__import__('base64').b64encode(hashlib.sha256(raw.encode()).digest()).decode())
    for value in refs:
     resolved=resolve(value,path)
     if resolved and resolved not in bodies:pending.append(resolved)
    # Literal Cinema-root data fetch URLs/cache pins (never arbitrary JSON media enumeration).
    if path.endswith(('.js','.mjs')):
     for value in re.findall(r'["\'](data/[^"\'\n]+\.json(?:\?[^"\']*)?)["\']',data.decode()):
      resolved=resolve(value,'la-ola-cinema-club/index.html')
      if resolved and resolved not in bodies:pending.append(resolved)
  for route,path in zip(spec['documentRoutes'],documents):add_url(origin+route,path)
  # Reproduce only the normal artwork revision query for already captured/allowlisted art.
  artpath='la-ola-cinema-club/data/artwork.json'
  art=json.loads(read_regular(out,bodies[artpath]['file']))
  for row in art['films'].values():
   for field in ('image','thumbnail'):
    value=row.get(field)
    if not isinstance(value,str):continue
    u=urllib.parse.urlsplit(urllib.parse.urljoin(origin+'/la-ola-cinema-club/',value))
    key=urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,'',''))
    path=reverse.get(key)or urllib.parse.unquote(u.path.lstrip('/'))
    if path not in bodies:continue
    pairs=urllib.parse.parse_qsl(u.query,keep_blank_values=True);pairs=[(k,v)for k,v in pairs if k!='art'];pairs.append(('art',str(row['revision'])))
    add_url(urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,urllib.parse.urlencode(pairs),'')),path)
  if len(bodies)>MAX_FILES or len(urls)>MAX_URLS:raise ValueError('Final closure bound')
  closure={'schema':'normal-cinema464-capture-v1','complete':not context.get('synthetic',False),'fullProjectionVerified':not context.get('synthetic',False),'classification':'FULL_NORMAL_CHANGED_SURFACE_OFFLINE_PROJECTION','head':spec['reviewedHead'],'tree':spec['reviewedTree'],'compiledMergeRef':spec['compiledCommit'],'documents':spec['documentRoutes'],'files':list(bodies.values()),'urls':[{'url':u,'file':bodies[p]['file']}for u,p in sorted(urls.items())],'mediaOrigins':sorted(media_origins),'inlineScriptHashes':sorted(inline),'bytes':total}
  put=lambda name,obj:(out/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
  put('CLOSURE.json',closure)
  evidence={'source_sha':release['source_sha'],'workflow_run_id':release['workflow_run_id'],'built_at':release.get('built_at'),'releaseSHA256':digest(release_raw),'releaseMetadataBytes':len(release_raw),'localMetadataReadCapBytes':16*1024*1024,'protectedTotalInBuild':len(protected),'protected':{p:protected[p]for p in bodies if p in protected},'mediaDelivery':{p:delivery[p]for p in bodies if p in delivery},'budget':'Unchanged normal enabled media/budget build completed; exact margin not separately logged','notServedVerification':True}
  put('RELEVANT-RELEASE-EVIDENCE.json',evidence)
  receipt={'source':spec['reviewedHead'],'sourceTree':spec['reviewedTree'],'compiledMergeRef':spec['compiledCommit'],'normalProjectionParity':not context.get('synthetic',False),'syntheticFixture':context.get('synthetic',False),'mode':'NEW_NORMAL_REBUILD_OF_FIXED_REF_NOT_ORIGINAL3675_ARTIFACT','referenceCIRun':52912957188,'captureRun':context['run'],'workflowHead':context['workflowHead'],'workflowRef':context['workflowRef'],'helperSHA256':context['helperSHA256'],'specSHA256':context['specSHA256'],'releaseSHA256':digest(release_raw),'closureSHA256':digest((out/'CLOSURE.json').read_bytes()),'frontend':'custom-root https://ola-hq.com/','bodyFiles':len(bodies),'bodyBytes':total,'noProviderResponseDump':True,'noPrivateProducerBodies':True}
  put('CAPTURE-RECEIPT.json',receipt)
  records=[]
  for f in sorted(out.rglob('*')):
   if f.is_symlink():raise ValueError('Unexpected output symlink')
   if f.is_file():
    if f.stat().st_size>MAX_BODY:raise ValueError('Artifact metadata/member exceeds2MiB')
    records.append({'path':str(f.relative_to(out)),'bytes':f.stat().st_size,'sha256':digest(f.read_bytes())})
  put('ARTIFACT-CONTENTS.json',{'members':records,'uncompressedBytes':sum(x['bytes']for x in records),'limits':{'memberBytes':MAX_BODY,'payloadBytes':MAX_PAYLOAD,'files':MAX_FILES+4,'downloadZIPBytes':64*1024*1024},'notPublicDeployment':True})
  if sum(f.stat().st_size for f in out.rglob('*')if f.is_file())>64*1024*1024:raise ValueError('Artifact64MiB bound')
  return {'files':len(bodies),'bodyBytes':total,'urls':len(urls),'closureSHA256':receipt['closureSHA256']}
 except Exception:
  # Fail closed: no upload step runs after failure; do not delete/retry or widen.
  raise
def main():
 a=argparse.ArgumentParser();a.add_argument('--source',required=True);a.add_argument('--output',required=True);a.add_argument('--spec',required=True);x=a.parse_args()
 if os.environ.get('GITHUB_ACTIONS')!='true'or os.environ.get('GITHUB_REPOSITORY')!='ola-hq/ola-hq'or os.environ.get('GITHUB_REF')!='refs/heads/capture/cinema464-7cb63d2df528':raise ValueError('Only the reviewed artifact-only workflow context')
 spec_raw=Path(x.spec).read_bytes();spec=json.loads(spec_raw)
 if git(x.source,'rev-parse','HEAD')!=spec['compiledCommit']or git(x.source,'rev-parse','HEAD^{tree}')!=spec['reviewedTree']:raise ValueError('Exact complete source/ref guard')
 if git(x.source,'status','--porcelain','--untracked-files=no'):raise ValueError('Tracked source changed')
 context={'run':os.environ['GITHUB_RUN_ID'],'workflowHead':os.environ['GITHUB_SHA'],'workflowRef':os.environ['GITHUB_WORKFLOW_REF'],'helperSHA256':digest(Path(__file__).read_bytes()),'specSHA256':digest(spec_raw)}
 print(json.dumps(capture(x.source,x.output,spec,context)))
if __name__=='__main__':main()
