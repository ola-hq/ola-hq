import {createClient} from 'npm:@supabase/supabase-js@2.95.3';
const SITE='https://ola-hq.github.io',secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
const db=createClient(Deno.env.get('SUPABASE_URL')||'',secret,{auth:{persistSession:false,autoRefreshToken:false}});
const headers={'content-type':'application/json','cache-control':'no-store','access-control-allow-origin':SITE,'vary':'Origin','access-control-allow-methods':'POST,OPTIONS','access-control-allow-headers':'apikey,authorization,content-type'};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const track=/^[a-z0-9][a-z0-9-]{1,100}$/;
async function digest(value:string){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(value)))].map(x=>x.toString(16).padStart(2,'0')).join('');}
Deno.serve(async req=>{try{
 if(req.headers.get('origin')!==SITE)return reply({error:'ORIGIN_NOT_ALLOWED'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply({error:'METHOD_NOT_ALLOWED'},405);
 if(!req.headers.get('content-type')?.includes('application/json'))return reply({error:'JSON_REQUIRED'},415);
 const raw=await req.text();if(raw.length>24000)return reply({error:'TOO_LARGE'},413);
 let body;try{body=JSON.parse(raw)}catch{return reply({error:'INVALID_JSON'},400)}
 if(!body||!['summary','react','start','qualify'].includes(body.action)||body.website)return reply({error:'INVALID_INPUT'},400);
 if(body.voter!==undefined&&!uuid.test(body.voter))return reply({error:'INVALID_VISITOR'},400);
 const voter=body.voter?await digest('wave26-listener-v1:'+body.voter):null;
 if(body.action==='summary'){
  if(!Array.isArray(body.tracks)||!body.tracks.length||body.tracks.length>150||body.tracks.some((id:unknown)=>typeof id!=='string'||!track.test(id)))return reply({error:'INVALID_TRACKS'},400);
  const {data,error}=await db.rpc('wave26_summary',{p_tracks:[...new Set(body.tracks)],p_voter:voter});return error?reply({error:'UNAVAILABLE'},503):reply({totals:data});
 }
 if(!voter||typeof body.track!=='string'||!track.test(body.track)||/bot|crawler|spider|headless|preview/i.test(req.headers.get('user-agent')||''))return reply({error:'INVALID_INPUT'},400);
 if(body.action==='react'&&![null,-1,1].includes(body.reaction))return reply({error:'INVALID_REACTION'},400);
 if(body.action!=='react'&&!uuid.test(body.listen||''))return reply({error:'INVALID_LISTEN'},400);
 if(body.action==='qualify'&&(!Number.isFinite(body.seconds)||body.seconds<0||body.seconds>7200))return reply({error:'INVALID_SECONDS'},400);
 const ip=(req.headers.get('x-forwarded-for')||req.headers.get('cf-connecting-ip')||'unknown').split(',')[0].trim();
 const source=await digest('wave26-source-v1:'+new Date().toISOString().slice(0,10)+':'+ip);
 const {data,error}=await db.rpc('wave26_respond',{p_action:body.action,p_track:body.track,p_voter:voter,p_source:source,p_listen:body.action==='react'?null:body.listen,p_reaction:body.action==='react'?body.reaction:null,p_seconds:body.action==='qualify'?body.seconds:null});
 if(error){const message=error.message||'';return reply({error:/RATE_LIMIT|SLOW_DOWN/.test(message)?'TRY_LATER':/INVALID|INSUFFICIENT|EXPIRED/.test(message)?'INVALID_INPUT':'UNAVAILABLE'},/RATE_LIMIT|SLOW_DOWN/.test(message)?429:/INVALID|INSUFFICIENT|EXPIRED/.test(message)?400:503)}
 return reply(data);
 }catch{return reply({error:'UNAVAILABLE'},503)}});
