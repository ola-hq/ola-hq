import {LEGACY_ORIGIN,TARGET_ORIGIN,logicalPath,pathFor} from './domain-base.mjs?v=root-recovery-media30-v2';
const KEYS=Object.freeze({optout:'olaAnalyticsDisabled',orbit:'ola-hq-orbit-v1',cinema:'la-ola-cinema-club-favorites-v1',polaroid:'our-polaroid-wave:favorites:v1'});
const fail=message=>{throw Error(message)};
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
function exactKeys(x,allowed){if(!plain(x)||Object.keys(x).some(k=>!allowed.includes(k)))fail('Unexpected recovery fields');}
function orbit(x){exactKeys(x,['radians','seconds']);if(!Number.isFinite(x.radians)||x.radians<0||x.radians>1e10||!Number.isFinite(x.seconds)||x.seconds<0||x.seconds>1e9)fail('Invalid orbit progress');return {radians:x.radians,seconds:x.seconds};}
const read=(storage,key)=>{const raw=storage.getItem(key);return raw===null?null:JSON.parse(raw)};
function iso(value){if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT/.test(value)||!Number.isFinite(Date.parse(value)))fail('Invalid saved date');return new Date(value).toISOString();}

export function createRecovery(policy){
 exactKeys(policy,['version','source','cinemaIds','photoPaths','notes']);
 if(policy.version!==1||!Array.isArray(policy.cinemaIds)||!Array.isArray(policy.photoPaths))fail('Invalid public recovery policy');
 const plans=new WeakMap();
 const cinema=new Set(policy.cinemaIds),photos=new Set(policy.photoPaths.map(p=>logicalPath(p,LEGACY_ORIGIN)));
 const cleanCinema=xs=>{if(!Array.isArray(xs)||xs.length>1000)fail('Invalid Cinema shelf');for(const id of xs)if(typeof id!=='string'||!cinema.has(id))fail('Unknown Cinema film ID');return [...new Set(xs)];};
 const photoPath=(src,origin)=>{const logical=logicalPath(src,origin);if(!photos.has(logical))fail('Unknown Polaroid photograph');return logical;};
 function cleanExport(raw){
  exactKeys(raw,['format','version','sourceOrigin','createdAt','state']);
  if(raw.format!=='ola-local-state-recovery'||raw.version!==1||raw.sourceOrigin!==LEGACY_ORIGIN)fail('Unsupported recovery file');
  iso(raw.createdAt);exactKeys(raw.state,['optout','orbit','cinema','polaroid']);const state={};
  if('optout'in raw.state){if(raw.state.optout!==true)fail('Opt-in cannot be transferred');state.optout=true;}
  if('orbit'in raw.state)state.orbit=orbit(raw.state.orbit);
  if('cinema'in raw.state)state.cinema=cleanCinema(raw.state.cinema);
  if('polaroid'in raw.state){if(!Array.isArray(raw.state.polaroid)||raw.state.polaroid.length>5000)fail('Invalid Polaroid shelf');state.polaroid=raw.state.polaroid.map(p=>{exactKeys(p,['path','savedAt']);if(typeof p.path!=='string'||!photos.has(p.path))fail('Unknown Polaroid photograph');return {path:p.path,savedAt:iso(p.savedAt)};});}
  return {...raw,state};
 }
 function exportState(storage,origin,now=new Date().toISOString(),privacySignals={}){
  if(origin!==LEGACY_ORIGIN)fail('Export from the existing GitHub website first');
  const state={},warnings=[];
  const optout=read(storage,KEYS.optout);if(optout!==null&&typeof optout!=='boolean')fail('Invalid existing privacy preference');
  if(optout===true||privacySignals.globalPrivacyControl===true||privacySignals.doNotTrack==='1')state.optout=true;
  const progress=read(storage,KEYS.orbit);if(progress!==null)state.orbit=orbit(progress);
  const saved=read(storage,KEYS.cinema);if(saved!==null)state.cinema=cleanCinema(saved);
  const shelf=read(storage,KEYS.polaroid);
  if(shelf!==null){if(!plain(shelf)||!Array.isArray(shelf.photos)||!Array.isArray(shelf.pending)||shelf.photos.length>5000)fail('Invalid existing Polaroid shelf');
   const unique=new Map();for(const p of shelf.photos){if(!plain(p))fail('Invalid existing photograph');const path=photoPath(p.src,origin);unique.set(path,{path,savedAt:iso(p.savedAt)});}
   state.polaroid=[...unique.values()];
   if(shelf.pending.length)warnings.push('Pending private activity-log updates are not transferred or replayed. The old shelf is left intact.');
   if(shelf.photos.some(p=>p.id!==p.src&&p.id!==p.key))warnings.push('Photo selections retain stable source paths. Custom display IDs are not exported without a public-source binding.');
  }
  const file=cleanExport({format:'ola-local-state-recovery',version:1,sourceOrigin:origin,createdAt:iso(now),state});
  return {file,warnings,notice:'Contains your saved choices. Keep the downloaded file private. Names, stories, consent, pending logs, identity and authentication are excluded.'};
 }
 function exportChoicesBackup(storage,origin,now=new Date().toISOString()){
  if(origin!==LEGACY_ORIGIN)fail('Back up from the existing GitHub website first');
  const values={},omissions={polaroid_pending_entries:0},limitations={not_in_current_public_recovery:0};let total=0;
  const boundedText=(value,max)=>typeof value==='string'&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
  for(const key of Object.values(KEYS)){
   const raw=storage.getItem(key);values[key]=raw;if(raw===null)continue;
   if(typeof raw!=='string')fail('Invalid stored choices');
   const bytes=new TextEncoder().encode(raw).length;total+=bytes;
   if(bytes>2000000||total>4000000)fail('Personal choices backup is too large');
   let value;try{value=JSON.parse(raw)}catch{fail('Invalid stored choices');}
   if(key===KEYS.optout){if(typeof value!=='boolean')fail('Invalid existing privacy preference');}
   else if(key===KEYS.orbit)orbit(value);
   else if(key===KEYS.cinema){if(!Array.isArray(value)||value.length>1000||value.some(id=>typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,160}$/.test(id)))fail('Invalid Cinema shelf');}
   else{
    exactKeys(value,['photos','pending']);
    if(!Array.isArray(value.photos)||value.photos.length>5000||!Array.isArray(value.pending))fail('Invalid existing Polaroid shelf');
    for(const photo of value.photos){
     exactKeys(photo,['key','id','src','title','alt','collection','fields','savedAt']);
     if(photo.key!==photo.src)fail('Unrecognized photograph identity');
     const logical=logicalPath(photo.src,origin);if(!logical.startsWith('our-polaroid-project/')||!/\.(?:jpe?g|png|webp)$/i.test(logical))fail('Photograph is outside the owned repository');
     if(!photos.has(logical))limitations.not_in_current_public_recovery++;iso(photo.savedAt);
     for(const [field,max]of [['id',500],['title',200],['alt',200],['collection',200]])if(!boundedText(photo[field],max))fail('Invalid display metadata');
     exactKeys(photo.fields,['date','location','story']);
     for(const [field,text]of Object.entries(photo.fields))if(!boundedText(text,field==='story'?2000:200))fail('Invalid display metadata');
    }
    omissions.polaroid_pending_entries=value.pending.length;
    // Preserve all validated photo/label fields, but never serialize private pending entries.
    values[key]=JSON.stringify({photos:value.photos,pending:[]});
   }
  }
  const file={format:'ola-original-choices-labels-backup',version:1,sourceOrigin:origin,createdAt:iso(now),values,omissions,limitations};
  if(new TextEncoder().encode(JSON.stringify(file)).length>5000000)fail('Personal choices backup is too large');
  return {file,notice:'Private local file: includes your original saved photo IDs, labels and display stories. Keep it private. The Polaroid value is reserialized and pending activity entries are omitted; this is not a byte-exact full-storage backup.',warnings:[`${omissions.polaroid_pending_entries} pending activity entries omitted. No profile, consent, identity, authentication or other storage keys are copied. ${limitations.not_in_current_public_recovery} preserved photo choices are not in the current public recovery allowlist. This backup is private-file only and is not accepted by the safe recovery importer.`]};
 }
 function planImport(text,storage,origin){
  if(origin!==TARGET_ORIGIN)fail('Import only on the new OLA HQ website');
  if(typeof text!=='string'||text.length>1000000)fail('Recovery file is too large');
  const incoming=cleanExport(JSON.parse(text)),changes=[],warnings=[];
  function plan(key,value){const previous=storage.getItem(key);changes.push({key,previous,value:JSON.stringify(value)});}
  if(incoming.state.optout===true){const old=read(storage,KEYS.optout);if(old!==null&&typeof old!=='boolean')fail('Invalid existing privacy preference');plan(KEYS.optout,true);}
  if(incoming.state.orbit){const old=read(storage,KEYS.orbit),current=old===null?{radians:0,seconds:0}:orbit(old);plan(KEYS.orbit,{radians:Math.max(current.radians,incoming.state.orbit.radians),seconds:Math.max(current.seconds,incoming.state.orbit.seconds)});}
  if(incoming.state.cinema){const old=read(storage,KEYS.cinema);plan(KEYS.cinema,[...new Set([...(old===null?[]:cleanCinema(old)),...incoming.state.cinema])]);}
  if(incoming.state.polaroid){const old=read(storage,KEYS.polaroid),current=old===null?{photos:[],pending:[]}:old;
   if(!plain(current)||!Array.isArray(current.photos)||!Array.isArray(current.pending))fail('Invalid existing Polaroid shelf');
   const existing=new Set(),merged=[...current.photos];for(const p of current.photos){if(!plain(p))fail('Invalid existing photograph');existing.add(photoPath(p.src,origin));}
   for(const p of incoming.state.polaroid)if(!existing.has(p.path)){const src=pathFor(p.path,origin);existing.add(p.path);merged.push({key:src,id:src,src,title:'A Polaroid memory',alt:'A Polaroid memory',collection:'',fields:{},savedAt:p.savedAt});}
   plan(KEYS.polaroid,{...current,photos:merged,pending:current.pending});
   warnings.push('Restored photo choices stay on this device. No consent, identity or pending log entries are created; no sync is triggered. Display names/stories require a separate public-source lookup.');
  }
  const preview=Object.freeze({format:'ola-import-plan-v1',warnings:Object.freeze(warnings),summary:Object.freeze({keys:changes.length,cinema:incoming.state.cinema?.length||0,polaroid:incoming.state.polaroid?.length||0}),sourceUntouched:true});
  plans.set(preview,{storage,changes});return preview;
 }
 function commitImport(plan,storage,confirmed=false){
  const bound=plans.get(plan);
  if(!confirmed||!bound||bound.storage!==storage)fail('Explicit import confirmation required');
  const {changes}=bound,allowed=new Set(Object.values(KEYS)),seen=new Set();
  for(const c of changes){if(!allowed.has(c.key)||seen.has(c.key)||typeof c.value!=='string'||storage.getItem(c.key)!==c.previous)fail('Saved state changed; review import again');seen.add(c.key);}
  // Synchronous writes only. Keep exact previous values for a reversible rollback.
  const done=[];try{for(const c of changes){storage.setItem(c.key,c.value);done.push(c);}}
  catch(error){for(const c of done.reverse()){try{c.previous===null?storage.removeItem(c.key):storage.setItem(c.key,c.previous)}catch{}}fail('Import could not complete. Keep your recovery file and check current state; storage errors can also prevent rollback.');}
  plans.delete(plan);return {keys:changes.length,networkRequests:0,sourceUntouched:true};
 }
 return Object.freeze({exportState,exportChoicesBackup,planImport,commitImport,keys:KEYS});
}
