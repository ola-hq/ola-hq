import {createClient} from 'npm:@supabase/supabase-js@2.95.3';
const SITE='https://ola-hq.github.io';
const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
const db=createClient(Deno.env.get('SUPABASE_URL')||'',secret,{auth:{persistSession:false,autoRefreshToken:false}});
const headers={'content-type':'application/json','cache-control':'no-store','access-control-allow-origin':SITE,'vary':'Origin','access-control-allow-methods':'POST,OPTIONS','access-control-allow-headers':'apikey,authorization,content-type'};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export function validFavorite(body:any){return body?.action==='favorite'&&uuid.test(body.visitor||'')&&uuid.test(body.requestId||'')&&typeof body.photo==='string'&&/^our-polaroid-project\/[a-zA-Z0-9_./%-]+\.(jpe?g|png|webp)$/.test(body.photo)&&!body.photo.includes('..')&&typeof body.favorite==='boolean'&&typeof body.name==='string'&&body.name.length<=60&&!/[\u0000-\u001f\u007f]/.test(body.name)&&body.consentVersion===1;}
async function hash(value:string){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(value)))].map(x=>x.toString(16).padStart(2,'0')).join('');}
Deno.serve(async req=>{try{
 if(req.headers.get('origin')!==SITE)return reply({error:'ORIGIN_NOT_ALLOWED'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply({error:'METHOD_NOT_ALLOWED'},405);
 if(!req.headers.get('content-type')?.includes('application/json'))return reply({error:'JSON_REQUIRED'},415);
 const raw=await req.text();if(raw.length>2200)return reply({error:'TOO_LARGE'},413);
 let body;try{body=JSON.parse(raw)}catch{return reply({error:'INVALID_JSON'},400);}
 if(!validFavorite(body))return reply({error:'INVALID_INPUT'},400);
 const ip=(req.headers.get('x-forwarded-for')||req.headers.get('cf-connecting-ip')||'unknown').split(',')[0].trim();
 // Distinct from site analytics: no raw visitor UUID or IP is stored or returned.
 const visitor=await hash('polaroid-favorites-visitor-v1:'+body.visitor),source=await hash('polaroid-favorites-source-v1:'+new Date().toISOString().slice(0,10)+':'+ip);
 const {data,error}=await db.rpc('polaroid_save_favorite',{p_request:body.requestId,p_visitor:visitor,p_source:source,p_photo:body.photo,p_name:body.name.trim(),p_favorite:body.favorite,p_consent:1});
 if(error){const limited=/RATE_LIMIT/.test(error.message||''),invalid=/INVALID_INPUT|INVALID_RETRY/.test(error.message||'');return reply({error:limited?'TRY_LATER':invalid?'INVALID_INPUT':'UNAVAILABLE'},limited?429:invalid?400:503);}
 return reply(data);
 }catch{return reply({error:'UNAVAILABLE'},503);}});
