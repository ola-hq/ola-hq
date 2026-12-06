import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRecovery} from '../analytics/recovery/state-recovery.mjs';
import {LEGACY_ORIGIN as OLD,TARGET_ORIGIN as NEW,firstPartyURL,legacyAlias,projectManifest,pathFor} from '../analytics/recovery/domain-base.mjs';
const policy=JSON.parse(readFileSync(new URL('../analytics/recovery/public-state-policy.json',import.meta.url),'utf8'));
const recovery=createRecovery(policy),keys=recovery.keys,id1=policy.cinemaIds[0],id2=policy.cinemaIds[1],photo1=policy.photoPaths[0],photo2=policy.photoPaths[1],time='2026-12-05T20:00:00.000Z';
class Storage{
 constructor(values={}){this.data=new Map(Object.entries(values));this.reads=[];this.writes=[];}
 getItem(k){this.reads.push(k);return this.data.get(k)??null;}
 setItem(k,v){this.writes.push([k,v]);this.data.set(k,v);}
 removeItem(k){this.writes.push([k,null]);this.data.delete(k);}
}
const json=JSON.stringify;
const photo=(src,id='PUBLIC-PHOTO-ID')=>({key:src,id,src,title:'PRIVATE TITLE',alt:'PRIVATE ALT',collection:'PRIVATE COLLECTION',fields:{story:'PRIVATE STORY'},savedAt:time});
function oldStorage(){return new Storage({[keys.optout]:'true',[keys.orbit]:json({radians:50,seconds:80}),[keys.cinema]:json([id1]),[keys.polaroid]:json({photos:[photo(photo1)],pending:[{name:'PRIVATE PENDING',requestId:'PRIVATE REQUEST'}]}),'sb-auth-token':'PRIVATE AUTH','our-polaroid-wave:favorite-profile:v1':json({name:'PRIVATE NAME',consentVersion:1,visitor:'PRIVATE ID'}),'olaAnalyticsVisitor':'PRIVATE ANALYTICS ID'});}
const exported=()=>recovery.exportState(oldStorage(),OLD,time);

test('export reads only four exact keys, writes nothing, excludes all private values and profile/log/identity',()=>{
 const source=oldStorage(),before=json([...source.data]);const result=recovery.exportState(source,OLD,time);const text=json(result.file);
 assert.deepEqual(source.reads,Object.values(keys));assert.equal(source.writes.length,0);assert.equal(json([...source.data]),before);
 for(const forbidden of ['PRIVATE','PUBLIC-PHOTO-ID','pending','visitor','consentVersion','sb-auth-token','fields'])assert(!text.includes(forbidden),forbidden);
 assert.equal(result.file.state.polaroid[0].path,photo1.slice('/ola-hq/'.length));assert(result.warnings.length>=2);
});
test('GPC or DNT exports opt-out=true; false/absent preference never exports opt-in',()=>{
 for(const signals of [{globalPrivacyControl:true},{doNotTrack:'1'}])assert.equal(recovery.exportState(new Storage(),OLD,time,signals).file.state.optout,true);
 assert(!('optout'in recovery.exportState(new Storage({[keys.optout]:'false'}),OLD,time).file.state));
});
test('import is preview-only until explicit confirmation and requires a locally minted plan',()=>{
 const target=new Storage(),plan=recovery.planImport(json(exported().file),target,NEW);
 assert.equal(target.writes.length,0);assert.equal(plan.summary.cinema,1);assert.equal(plan.summary.polaroid,1);assert(!('changes'in plan));
 assert.throws(()=>recovery.commitImport(plan,target,false));assert.throws(()=>recovery.commitImport({...plan},target,true));assert.throws(()=>recovery.commitImport(plan,new Storage(),true));assert.equal(target.writes.length,0);
 recovery.commitImport(plan,target,true);assert.throws(()=>recovery.commitImport(plan,target,true));
});
test('merge is union/max, preserves target private state/pending entries and stricter privacy',()=>{
 const targetPhoto=photo(photo2.replace('/ola-hq/','/'),'EXISTING-ID');
 const pending=[{photo:'EXISTING-PENDING',requestId:'EXISTING-REQUEST'}];
 const target=new Storage({[keys.optout]:'true',[keys.orbit]:json({radians:100,seconds:10}),[keys.cinema]:json([id2]),[keys.polaroid]:json({photos:[targetPhoto],pending}),profile:'PRESERVE PRIVATE TARGET'});
 const plan=recovery.planImport(json(exported().file),target,NEW);recovery.commitImport(plan,target,true);
 assert.deepEqual(JSON.parse(target.data.get(keys.orbit)),{radians:100,seconds:80});assert.deepEqual(JSON.parse(target.data.get(keys.cinema)),[id2,id1]);
 const shelf=JSON.parse(target.data.get(keys.polaroid));assert.deepEqual(shelf.photos[0],targetPhoto);assert.deepEqual(shelf.pending,pending);assert.equal(shelf.photos.length,2);assert.equal(shelf.photos[1].src,photo1.replace('/ola-hq/','/'));assert.equal(shelf.photos[1].key,shelf.photos[1].src);
 assert.equal(target.data.get('profile'),'PRESERVE PRIVATE TARGET');assert.equal(target.data.get(keys.optout),'true');
});
test('incoming lack of opt-out never turns off target opt-out',()=>{
 const file=recovery.exportState(new Storage(),OLD,time).file,target=new Storage({[keys.optout]:'true'});const plan=recovery.planImport(json(file),target,NEW);recovery.commitImport(plan,target,true);assert.equal(target.data.get(keys.optout),'true');
});
test('unknown films/photos, extra auth fields, traversal, opt-in and invalid progress reject without writing',()=>{
 const variants=[x=>x.state.cinema.push('UNKNOWN'),x=>x.state.polaroid[0].path='private/photo.jpg',x=>x.state.profile={token:'secret'},x=>x.state.optout=false,x=>x.state.orbit.seconds=-1,x=>x.state.orbit.radians=1e11,x=>x.state.polaroid[0].path='../private.jpg',x=>x.state.polaroid[0].name='PRIVATE'];
 for(const mutate of variants){const file=structuredClone(exported().file);mutate(file);const target=new Storage();assert.throws(()=>recovery.planImport(json(file),target,NEW));assert.equal(target.writes.length,0);}
});
test('invalid source state is not overwritten or silently discarded',()=>{
 for(const [k,v] of [[keys.orbit,'{bad'],[keys.cinema,json(['UNKNOWN'])],[keys.polaroid,json({photos:[],pending:'bad'})]]){const source=new Storage({[k]:v});assert.throws(()=>recovery.exportState(source,OLD,time));assert.equal(source.writes.length,0);}
});
test('malformed/oversized files and bad existing destination state block merge',()=>{
 const target=new Storage();assert.throws(()=>recovery.planImport('{bad',target,NEW));assert.throws(()=>recovery.planImport('x'.repeat(1000001),target,NEW));
 const bad=new Storage({[keys.cinema]:'{bad'});assert.throws(()=>recovery.planImport(json(exported().file),bad,NEW));assert.equal(bad.writes.length,0);
});
test('changed destination after preview refuses all writes before commit',()=>{
 const target=new Storage(),plan=recovery.planImport(json(exported().file),target,NEW);target.data.set(keys.cinema,json([id2]));assert.throws(()=>recovery.commitImport(plan,target,true),/changed/);assert.equal(target.writes.length,0);
});
test('storage failure attempts rollback of already-written keys',()=>{
 const target=new Storage({[keys.optout]:'false'}),original=new Map(target.data),normal=target.setItem.bind(target);let count=0;
 target.setItem=(k,v)=>{if(++count===2)throw Error('Quota');return normal(k,v)};
 const plan=recovery.planImport(json(exported().file),target,NEW);assert.throws(()=>recovery.commitImport(plan,target,true),/could not complete/);assert.deepEqual(target.data,original);
});
test('wrong origin fails closed for export/import; empty source remains a no-op merge',()=>{
 assert.throws(()=>recovery.exportState(oldStorage(),NEW,time));assert.throws(()=>recovery.planImport(json(exported().file),new Storage(),OLD));
 const target=new Storage(),plan=recovery.planImport(json(recovery.exportState(new Storage(),OLD,time).file),target,NEW);assert.equal(plan.summary.keys,0);recovery.commitImport(plan,target,true);assert.equal(target.writes.length,0);
});
test('root-base URL adapter preserves query/hash and maps only the exact owned old prefix',()=>{
 for(const path of ['','app/','la-ola-cinema-club/reviews/','our-polaroid-project/events/aliyah-martin-wedding/','gdb-university/media.html','la-ola-de-amor/scan/guide/'])assert.equal(firstPartyURL(OLD+'/ola-hq/'+path+'?v=1#room',OLD,NEW),NEW+'/'+path+'?v=1#room');
 assert.throws(()=>firstPartyURL(OLD+'/arsenal-academy-worlds/',OLD,NEW));assert.throws(()=>firstPartyURL('https://private.invalid/ola-hq/',OLD,NEW));assert.throws(()=>firstPartyURL(OLD+'/ola-hq/%2e%2e/private',OLD,NEW));assert.throws(()=>firstPartyURL('//evil.invalid/ola-hq/',OLD,NEW));
});
test('representative relative app/module URLs resolve under old and root preview without global rewriting',()=>{
 for(const origin of [OLD,NEW]){const app=origin+pathFor('app/index.html',origin),root=new URL('../',app);assert.equal(root.href,origin+pathFor('',origin));assert.equal(new URL('our-polaroid-project/film-room.js',root).href,origin+pathFor('our-polaroid-project/film-room.js',origin));}
});
test('manifest projection alters only id/start_url/scope and is explicit about distinct origin identity',()=>{
 const old=JSON.parse(readFileSync(new URL('../app/manifest.webmanifest',import.meta.url),'utf8')),next=projectManifest(old,NEW);
 assert.equal(next.id,'/app/');assert.equal(next.start_url,'/app/');assert.equal(next.scope,'/');assert.deepEqual({...next,id:old.id,start_url:old.start_url,scope:old.scope},old);assert.deepEqual(projectManifest(old,OLD),old);
 assert.notEqual(new URL(next.id,NEW).href,new URL(old.id,OLD).href);
});
test('legacy root aliases require final public route allowlist and preserve query/hash',()=>{
 const routes=new Set(['','app/','la-ola-cinema-club/reviews/']);assert.equal(legacyAlias(NEW+'/ola-hq/app/?path=x#room',routes),NEW+'/app/?path=x#room');assert.equal(legacyAlias(NEW+'/ola-hq/private.txt',routes),null);assert.equal(legacyAlias(NEW+'/app/',routes),null);assert.throws(()=>legacyAlias('https://evil.invalid/ola-hq/app/',routes));
});
test('restored source paths satisfy the existing Polaroid favoriteKey at new root',async()=>{
 const {favoriteKey}=await import('../our-polaroid-project/favorites-model.js');
 const target=new Storage();recovery.commitImport(recovery.planImport(json(exported().file),target,NEW),target,true);const restored=JSON.parse(target.data.get(keys.polaroid)).photos[0];assert.equal(favoriteKey(restored.src,NEW+'/our-polaroid-project/'),restored.key);
});

test('explicit choices-and-labels backup reads only four keys, preserves display metadata and omits pending entries with count',()=>{
 const source=oldStorage(),original=json([...source.data]),result=recovery.exportChoicesBackup(source,OLD,time),values=result.file.values;
 assert.deepEqual(source.reads,Object.values(keys));assert.equal(source.writes.length,0);assert.equal(json([...source.data]),original);
 for(const key of [keys.optout,keys.orbit,keys.cinema])assert.equal(values[key],source.data.get(key));
 const saved=JSON.parse(values[keys.polaroid]);assert.deepEqual(saved.photos,JSON.parse(source.data.get(keys.polaroid)).photos);assert.deepEqual(saved.pending,[]);assert.equal(result.file.omissions.polaroid_pending_entries,1);
 const serialized=json(result.file);for(const excluded of ['PRIVATE PENDING','PRIVATE REQUEST','PRIVATE AUTH','PRIVATE NAME','PRIVATE ANALYTICS ID','favorite-profile'])assert(!serialized.includes(excluded),excluded);
 assert(serialized.includes('PRIVATE TITLE'));assert(serialized.includes('PRIVATE STORY'));assert(result.notice.includes('not a byte-exact'));
 assert.throws(()=>recovery.planImport(serialized,new Storage(),NEW));
});

test('personal display backup rejects unknown shapes/fields, malformed JSON and size excess without writing',()=>{
 const mutations=[data=>data.profile={token:'bad'},data=>data.photos[0].consentVersion=1,data=>data.photos[0].fields.token='bad',data=>data.pending='bad',data=>data.photos[0].src='/ola-hq/private/unapproved.jpg'];
 for(const mutate of mutations){const source=oldStorage(),shelf=JSON.parse(source.data.get(keys.polaroid));mutate(shelf);source.data.set(keys.polaroid,json(shelf));assert.throws(()=>recovery.exportChoicesBackup(source,OLD,time));assert.equal(source.writes.length,0);}
 for(const raw of ['{bad',' '.repeat(2000001)]){const source=new Storage({[keys.orbit]:raw});assert.throws(()=>recovery.exportChoicesBackup(source,OLD,time));assert.equal(source.writes.length,0);}
 assert.throws(()=>recovery.exportChoicesBackup(oldStorage(),NEW,time));
});
test('personal backup preserves old owned photo choices and valid retired Cinema IDs locally without weakening public safe import',()=>{
 const source=oldStorage(),shelf=JSON.parse(source.data.get(keys.polaroid)),old='/ola-hq/our-polaroid-project/old-removed/private-photo.jpg';shelf.photos[0].key=old;shelf.photos[0].src=old;source.data.set(keys.polaroid,json(shelf));source.data.set(keys.cinema,json(['retired-valid-film-id']));
 const result=recovery.exportChoicesBackup(source,OLD,time);assert.deepEqual(JSON.parse(result.file.values[keys.polaroid]).photos,shelf.photos);assert.equal(result.file.values[keys.cinema],json(['retired-valid-film-id']));assert.equal(result.file.limitations.not_in_current_public_recovery,1);assert.equal(source.writes.length,0);assert(result.warnings[0].includes('private-file only'));
 assert.throws(()=>recovery.exportState(source,OLD,time));assert.throws(()=>recovery.planImport(json(result.file),new Storage(),NEW));
});
