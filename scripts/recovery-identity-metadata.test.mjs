import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileMediaProjection,validateRecoveryIdentityPolicy,validateRecoveryIdentityPolicySchema,RECOVERY_IDENTITY_POLICY_PATH as PATH,RECOVERY_IDENTITY_POLICY_SHA256 as SHA} from './media-delivery-projection.mjs';
const text=readFileSync(PATH,'utf8'),policy=JSON.parse(text),entries=JSON.parse(readFileSync('data/media-delivery-manifest.json','utf8')).files;
const row=entries.find(x=>x.path==='our-polaroid-project/evo/photos/evo-6a27c86de108.jpg'),canonical='/ola-hq/'+row.path;
const html='<html><head></head><body><img src="'+canonical+'"></body></html>';

test('exact identity metadata binds fixedSHA/full schema/counts and every3498 path to approved public image registry',()=>{
 assert.equal(createHash('sha256').update(text).digest('hex'),SHA);assert.equal(policy.photoPaths.length,3498);assert.equal(policy.cinemaIds.length,238);assert(policy.cinemaIds.includes('club-behemoth'));assert(!policy.cinemaIds.includes('club-behem0th'));validateRecoveryIdentityPolicy(text,entries);
 const byPath=new Map(entries.map(x=>[x.path,x]));for(const path of policy.photoPaths)assert(byPath.get(path.slice('/ola-hq/'.length)).mime.startsWith('image/'));
});
test('metadata-only guard permits real offload while keeping the exact public policy text unchanged',()=>{
 const files=new Map([['fixture.html',html],[PATH,text]]),plan=compileMediaProjection(files,entries);assert.deepEqual(plan.excluded,[row]);assert(!plan.writes.has(PATH));assert(plan.writes.get('fixture.html').includes('https://media.ola-hq.com/site-media/v1/'+row.path));
});
test('any changed hash/extra URL field/schema/count/unknown path fails closed',()=>{
 assert.throws(()=>validateRecoveryIdentityPolicy(text+' ',entries),/Unreviewed/);
 const mutations=[p=>p.extraURL=canonical,p=>p.version=2,p=>p.photoPaths.pop(),p=>p.cinemaIds.pop(),p=>p.photoPaths[0]='/ola-hq/our-polaroid-project/unknown.jpg',p=>p.photoPaths[0]='/ola-hq/private/secret.jpg',p=>p.photoPaths[0]=p.photoPaths[1]];
 for(const mutate of mutations){const data=structuredClone(policy);mutate(data);assert.throws(()=>validateRecoveryIdentityPolicySchema(data,entries));assert.throws(()=>compileMediaProjection(new Map([['fixture.html',html],[PATH,JSON.stringify(data)]]),entries),/Unreviewed/);}
 assert.throws(()=>validateRecoveryIdentityPolicySchema(policy,[]),/outside approved/);
});
test('every other HTML/JS/JSON literal consumer still retains the same photo, including lookalike policy files',()=>{
 for(const [path,body]of [['second.html','<div data-original="'+canonical+'"></div>'],['second.js','const original='+JSON.stringify(canonical)+';'],['second.json',JSON.stringify({original:canonical})],['analytics/recovery/other-policy.json',text]]){
  const plan=compileMediaProjection(new Map([['fixture.html',html],[PATH,text],[path,body]]),entries);assert(!plan.excluded.some(x=>x.path===row.path),path);assert(plan.unresolvedLocal.includes(row.path),path);assert(!plan.writes.get('fixture.html')?.includes('media.ola-hq.com'));
 }
});
test('actual recovery consumer is identity-only; no image/resource loading or backend upload is introduced',()=>{
 const model=readFileSync('analytics/recovery/state-recovery.mjs','utf8'),ui=readFileSync('analytics/recovery/recovery-ui.mjs','utf8');
 assert(!/\bfetch\s*\(|new\s+Image\b|createElement\s*\(\s*['"](?:img|video|audio)['"]|\.src\s*=/.test(model));
 assert.equal((ui.match(/\bfetch\s*\(/g)||[]).length,1);assert(ui.includes("fetch('./public-state-policy.json'"));assert(!ui.includes('supabase'));assert(!ui.includes('new Image'));
});
