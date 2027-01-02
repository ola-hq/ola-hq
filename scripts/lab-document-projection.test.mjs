import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,readdirSync} from 'node:fs';
import {join,dirname,relative} from 'node:path';
import {tmpdir} from 'node:os';
import {LAB_ROUTES,canonicalLabHref,rewriteLabLinks,projectLabDocuments,verifyLabStandalone,verifyPublicGames,legacyLabRedirect,verifyLabNavigation} from './lab-document-projection.mjs';
import {withWorldCursor,withHQReturn} from './shared-world-style.mjs';
import {finishFrontendTarget} from './frontend-domain-projection.mjs';
const game=readFileSync(new URL('../studio/wave-relay/index.html',import.meta.url));
const gameSources=new Map();for(const binding of Object.values(LAB_ROUTES.publicGames)){gameSources.set(binding.source,readFileSync(new URL('../studio/'+binding.source,import.meta.url)));for(const name of Object.keys(binding.assets??{})){const file=binding.source.slice(0,binding.source.lastIndexOf('/')+1)+name;gameSources.set(file,readFileSync(new URL('../studio/'+file,import.meta.url)));}}
const html='<html><head></head><body><a href="../studio/">Labs</a></body></html>';
function fixture(){const root=mkdtempSync(join(tmpdir(),'ola-lab-routes-'));for(const name of LAB_ROUTES.publicFiles){const p=join(root,'studio',name);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,gameSources.get(name)??(name.endsWith('.html')?html:'public '+name));}return root;}
test('known public Lab URLs canonicalize with exact query/hash and origin boundaries',()=>{
 const cases=[['studio/','index.html','lab/'],['studio','index.html','lab/'],['studio/index.html?show=experience#experiments','index.html','lab/?show=experience#experiments'],['../studio/001/#threshold','deep/index.html','../lab/001/#threshold'],['/studio/arcade/index.html?x=1&x=2#main','index.html','/lab/arcade/?x=1&x=2#main'],['https://ola-hq.github.io/ola-hq/studio/?a=1&amp;b=2#x','x.html','https://ola-hq.github.io/ola-hq/lab/?a=1&amp;b=2#x'],['/ola-hq/studio/001/','index.html','/ola-hq/lab/001/']];
 for(const [value,path,want]of cases)assert.equal(canonicalLabHref(value,path),want);
 for(const value of ['#studio','https://foreign.invalid/studio/','https://ola-hq.github.io/other/studio/','studio/private/','studio/assets/file.webp','studio/arcade/api/','studio/arcade/backup.json','javascript:alert(1)','mailto:studio@example.test'])assert.equal(canonicalLabHref(value,'index.html'),value);
});
test('HTML projection changes only navigation attributes, preserving scripts, private wrappers and app bytes',()=>{
 const before='<!-- <a href="studio/">old</a> --><script>const x="<a href=studio/>";</script><style>.x{background:url(studio/a.png)}</style><a href="studio/?q=>&amp;x=1#h" aria-label="Labs" target="_blank">Labs</a><a href="studio/" download>File</a><img src="studio/assets/x.png"><button data-hq-href="studio/001/">Open</button>';
 const after=rewriteLabLinks(before,'index.html');assert(after.includes('href="lab/?q=>&amp;x=1#h"'));assert(after.includes('data-hq-href="lab/001/"'));assert(after.includes('<a href="studio/" download>'));assert(after.includes('src="studio/assets/x.png"'));assert(after.includes('<script>const x="<a href=studio/>";</script>'));assert(after.includes('<!-- <a href="studio/">old</a> -->'));
 for(const path of ['private-tools/index.html','studio/arcade/index.html','lab/arcade/index.html'])assert.equal(rewriteLabLinks(before,path),before);
});
test('closed public projection creates real Lab documents, exact app/game closure and legacy redirects',()=>{
 for(const site of ['https://ola-hq.com/','https://ola-hq.github.io/ola-hq/']){const root=fixture();try{
  const app=readFileSync(join(root,'studio/arcade/index.html'));const result=projectLabDocuments(root,site);assert.equal(result.publicPaths.length,LAB_ROUTES.publicFiles.length);assert.equal(result.documents,8);assert(result.publicPaths.includes('lab/pnut/index.html'));assert.match(readFileSync(join(root,'lab/pnut/index.html'),'utf8'),/rel="canonical"/);assert.match(readFileSync(join(root,'studio/pnut/index.html'),'utf8'),/http-equiv="refresh"/);
  assert.deepEqual(readFileSync(join(root,'lab/arcade/index.html')),app);assert.deepEqual(readFileSync(join(root,'studio/arcade/index.html')),app);assert.equal(verifyLabStandalone(root,result.standaloneHashes),152);
  assert.equal(Object.keys(result.standaloneHashes).filter(p=>p.includes('/arcade/')).length,110);
  assert.equal(result.publicPaths.filter(p=>p.startsWith('lab/musica-axolotl/')).length,42);
  assert(!readdirSync(join(root,'studio')).includes('musica-axolotl'));
  for(const doc of ['index.html','press.html'])assert.equal(readFileSync(join(root,'lab/musica-axolotl',doc),'utf8'),html);
  assert.deepEqual(readFileSync(join(root,'lab/wave-relay/index.html')),game);assert.deepEqual(readFileSync(join(root,'lab/binhola/index.html')),gameSources.get('binhola/index.html'));assert.equal(verifyPublicGames(root,result.gameHashes),6);
  assert.match(readFileSync(join(root,'lab/index.html'),'utf8'),/rel="canonical"/);assert.match(readFileSync(join(root,'studio/index.html'),'utf8'),/http-equiv="refresh"/);assert.match(readFileSync(join(root,'studio/001/index.html'),'utf8'),/location\.replace/);
  for(const file of ['studio/index.html','studio/001/index.html','studio/wave-relay/index.html','studio/binhola/index.html'])for(const origin of ['https://ola-hq.com/','https://ola-hq.github.io/ola-hq/','http://127.0.0.1:8769/']){
   const source=legacyLabRedirect(file,site),script=source.match(/<script>([\s\S]*?)<\/script>/)[1],u=new URL(file,origin);u.search='?show=experience&next=https%3A%2F%2Fforeign.invalid';u.hash='#threshold';let target;vm.runInNewContext(script,{URL,location:{href:u.href,search:u.search,hash:u.hash,replace:v=>{target=new URL(v);}}});assert.equal(target.origin,u.origin);assert.equal(target.search,u.search);assert.equal(target.hash,u.hash);assert(target.pathname.includes('/lab/'));assert(!target.pathname.includes('/studio/'));
  }
  assert(verifyLabNavigation(root)>0);writeFileSync(join(root,'rogue.html'),'<a href="/studio/001/#work">Old</a>');assert.throws(()=>verifyLabNavigation(root),/Legacy Studio navigation/);rmSync(join(root,'rogue.html'));
  writeFileSync(join(root,'lab/games/cabinet.js'),'changed');assert.throws(()=>verifyPublicGames(root,result.gameHashes),/Public game bytes changed/);writeFileSync(join(root,'lab/games/cabinet.js'),gameSources.get('games/cabinet.js'));
  writeFileSync(join(root,'lab/wave-relay/index.html'),'changed');assert.throws(()=>verifyPublicGames(root,result.gameHashes),/Public game bytes changed/);
  writeFileSync(join(root,'lab/arcade/index.html'),'changed');assert.throws(()=>verifyLabStandalone(root,result.standaloneHashes),/Standalone Lab bytes changed/);
 }finally{rmSync(root,{recursive:true,force:true});}}
});
test('unknown source, destination collisions and unsupported origins fail closed',()=>{
 const root=fixture();try{writeFileSync(join(root,'studio/unmapped.html'),html);assert.throws(()=>projectLabDocuments(root),/Unmapped/);rmSync(join(root,'studio/unmapped.html'));mkdirSync(join(root,'lab'));assert.throws(()=>projectLabDocuments(root),/collision/);rmSync(join(root,'lab'),{recursive:true});assert.throws(()=>projectLabDocuments(root,'https://foreign.invalid/'),/Unsupported/);assert.throws(()=>legacyLabRedirect('studio/arcade/index.html','https://ola-hq.com/'),/Not a redirect/);}finally{rmSync(root,{recursive:true,force:true});}
});
test('actual compiler preserves exact Arcade, artist documents and isolated game while lookalikes get ordinary transforms',()=>{
 const root=mkdtempSync(join(tmpdir(),'ola-lab-privacy-')),body='<html><head><link rel="canonical" href="https://ola-hq.github.io/ola-hq/studio/"></head><body>Fixture</body></html>';
 const entries=['studio/arcade/index.html','lab/arcade/index.html','lab/musica-axolotl/index.html','lab/musica-axolotl/press.html','lab/wave-relay/index.html','lab/games/index.html','lab/flight/index.html','lab/pnut/index.html','lab/binhola/index.html'],others=['lab/musica-axolotl/other.html','lab/musica-axolotl-extra/index.html','lab/index.html','lab/arcade-extra/index.html','lab/arcade/nested/index.html','lab/arcade/index.html.html','lab/wave-relay-extra/index.html','lab/wave-relay/nested/index.html','lab/wave-relay/index.html.html','lab/games-extra/index.html','lab/games/nested/index.html','lab/games/index.html.html','lab/flight-extra/index.html','lab/flight/nested/index.html','lab/flight/index.html.html','lab/pnut-lookalike/index.html','lab/pnut/nested/index.html','lab/binhola-extra/index.html','lab/binhola/nested/index.html'];
 assert.match(withHQReturn(withWorldCursor(body,'lab/Arcade/index.html','a'.repeat(40)),'lab/Arcade/index.html','a'.repeat(40)),/data-ola-hq-return-runtime/);
 assert.match(withHQReturn(withWorldCursor(body,'lab/Wave-Relay/index.html','a'.repeat(40)),'lab/Wave-Relay/index.html','a'.repeat(40)),/data-ola-hq-return-runtime/);
 try{for(const p of [...entries,...others]){mkdirSync(dirname(join(root,p)),{recursive:true});writeFileSync(join(root,p),withHQReturn(withWorldCursor(body,p,'a'.repeat(40)),p,'a'.repeat(40)));}
  const source=readFileSync(new URL('./build-public-site.mjs',import.meta.url),'utf8'),fn=source.slice(source.indexOf('function addAnalytics('),source.indexOf('\naddAnalytics(output);'));
  const ctx={readFileSync,writeFileSync,readdirSync,join,dirname,relative,source:'a'.repeat(40),URL,output:root};vm.runInNewContext(fn+';this.addAnalytics=addAnalytics;',ctx);ctx.addAnalytics(root);finishFrontendTarget(root,'custom-root');
  for(const p of entries)assert.equal(readFileSync(join(root,p),'utf8'),body);
  for(const p of others){const s=readFileSync(join(root,p),'utf8');assert.match(s,/data-ola-world-cursor/);assert.match(s,/data-ola-hq-return-runtime/);assert.match(s,/analytics\.js/);assert(s.includes('https://ola-hq.com/studio/'));}
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('actual launcher registry and URL helper preserve old hub links without widening origins or changing child routes',()=>{
 const source=readFileSync(new URL('../app/app.js',import.meta.url),'utf8');
 const registry=source.slice(source.indexOf('const worlds ='),source.indexOf('const rootPath'));
 const functions=source.slice(source.indexOf('const urlFor ='),source.indexOf('function isWorldHome'));
 const helper=source.slice(source.indexOf('function canonicalWorldURL('),source.indexOf('function openWorld('));
 for(const base of ['https://ola-hq.com/','https://ola-hq.github.io/ola-hq/']){
  const api=new Function('URL','ROOT',registry+'const rootPath=ROOT.pathname;let current=null;'+functions+helper+'return {urlFor,matchWorld,canonicalWorldURL,isAllowed};')(URL,new URL(base));
  assert.equal(api.urlFor('labs').href,base+'lab/');
  for(const path of ['studio','studio/','studio/index.html','lab','lab/','lab/index.html']){
   assert.equal(api.matchWorld(base+path+'?show=experience#experiments'),'labs');
   const target=new URL(api.canonicalWorldURL('labs',base+path+'?show=experience#experiments'));
   assert.equal(target.pathname,new URL(base+(path.startsWith('studio')?'lab/':path)).pathname);assert.equal(target.search,'?show=experience');assert.equal(target.hash,'#experiments');
  }
  for(const path of ['studio/001/','studio/arcade/','lab/001/','lab/arcade/'])assert.equal(api.canonicalWorldURL('labs',base+path),base+path);
  for(const url of ['https://foreign.invalid/studio/','https://ola-hq.com/other/studio/']){assert.equal(api.canonicalWorldURL('labs',url),url);if(!url.startsWith(base))assert.equal(api.matchWorld(url),null);}
  assert.equal(api.matchWorld(base+'studio-lookalike/'),null);assert.equal(api.matchWorld(base+'lab-lookalike/'),null);
 }
});
