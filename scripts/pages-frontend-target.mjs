// Read-only, exact two-address Pages build contract; no enablement or account writes.
import {pathToFileURL} from 'node:url';
const targets=Object.freeze({
 'github-project':Object.freeze({target:'github-project',origin:'https://ola-hq.github.io',site:'https://ola-hq.github.io/ola-hq/'}),
 'custom-root':Object.freeze({target:'custom-root',origin:'https://ola-hq.com',site:'https://ola-hq.com/'})
});
export function frontendOrigin(value){
 if(!Object.values(targets).some(row=>row.origin===value))throw Error('Unsupported frontend Origin');
 return value;
}
export function pagesFrontendTarget(pages){
 if(pages?.build_type!=='workflow')throw Error('Pages must use the existing workflow publisher');
 const target=pages.cname===null||pages.cname===''?'github-project':pages.cname==='ola-hq.com'?'custom-root':null;
 const row=targets[target];
 if(!row||![row.site,row.site.slice(0,-1)].includes(pages.html_url))throw Error('Unsupported or inconsistent Pages address');
 return row;
}
export function frontendBuildTarget(env={}){
 const target=env.OLA_FRONTEND_TARGET||'github-project',row=targets[target];
 if(!row)throw Error('Unsupported frontend target');
 // A lone root flag is not a supported activation method. Workflow supplies both
 // values from exact Pages metadata; local root previews must supply both too.
 if(target==='custom-root'&&env.OLA_FRONTEND_SITE_URL!==row.site)throw Error('Root projection requires the matching explicit site');
 if(env.OLA_FRONTEND_SITE_URL!==undefined&&env.OLA_FRONTEND_SITE_URL!==row.site)throw Error('Frontend site/target mismatch');
 return row;
}
export async function readPublicPagesTarget({repository,token,fetcher=fetch}={}){
 if(repository!=='ola-hq/ola-hq')throw Error('Unexpected Pages repository');
 if(typeof token!=='string'||!/^[-A-Za-z0-9_.]{20,4096}$/.test(token))throw Error('Missing or invalid managed Pages metadata token');
 const url='https://api.github.com/repos/ola-hq/ola-hq/pages';
 // Existing workflow-managed token is scoped to this exact read-only API request.
 // Never follow redirects, enable Pages, log the token or reuse it for other hosts.
 let response;
 try{response=await fetcher(url,{credentials:'omit',redirect:'error',headers:{Accept:'application/vnd.github+json','User-Agent':'OLA-HQ-FrontendMetadata/1.0',Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)});}
 catch{throw Error('Managed Pages metadata request failed; refusing to guess a target');}
 if(!response.ok||response.url!==url)throw Error('Managed Pages metadata unavailable; refusing to guess a target');
 let pages;try{pages=await response.json();}catch{throw Error('Invalid managed Pages metadata response');}
 return pagesFrontendTarget(pages);
}
export const BACKEND_ORIGIN_FUNCTIONS=Object.freeze(['ola-analytics','polaroid-favorites','wave26-engagement','cinema-community','hq-orbit','loda-guest-wall','loda-one-more-wave','loda-festival-push','gdb-midnight-wall']);
export async function assertRootBackendOrigins(target,{fetcher=fetch}={}){
 if(!targets[target])throw Error('Unsupported frontend target');
 if(target!=='custom-root')return 0; // No new backend dependency for existing-origin releases.
 let checks=0;
 for(const name of BACKEND_ORIGIN_FUNCTIONS)for(const origin of ['https://ola-hq.github.io','https://ola-hq.com']){
  const url='https://fgtowzonkmirmugnzlsf.supabase.co/functions/v1/'+name;
  const response=await fetcher(url,{method:'OPTIONS',credentials:'omit',redirect:'error',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'},signal:AbortSignal.timeout(30000)});
  try{
   if(!response.ok||response.url!==url||response.headers.get('access-control-allow-origin')!==origin||response.headers.get('access-control-allow-credentials')==='true')throw Error('Root backend Origin is not ready: '+name);
   const tokens=name=>new Set((response.headers.get(name)||'').toLowerCase().split(',').map(value=>value.trim()));
   if(!tokens('access-control-allow-methods').has('post')||!tokens('access-control-allow-headers').has('content-type'))throw Error('Root backend preflight contract is not ready: '+name);
   checks++;
  }finally{try{await response.body?.cancel?.();}catch{}}
 }
 return checks; // Preflight headers only: no invocation, payload, credentials, DB or notifications.
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const token=process.env.PAGES_METADATA_TOKEN;
 delete process.env.PAGES_METADATA_TOKEN; // Child process only; never pass it to later public preflights.
 const result=await readPublicPagesTarget({repository:process.env.GITHUB_REPOSITORY,token});
 await assertRootBackendOrigins(result.target);
 for(const [key,value] of Object.entries(result))console.log(`${key}=${value}`);
}
