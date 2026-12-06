// Original approved1920x1200 board placement; no regenerated art or media host map.
import {videoIdFromSource} from './gdb-room-core.js?v=20261205-gdb-room2';
import {MEDIA_ORIGIN} from '../../assets/shared/media-delivery-core.js';
export const BOARD_SIZE=Object.freeze({width:1920,height:1200});
export const BOARD_TARGETS=Object.freeze([{"project":"NEW DANCE","x":110,"y":266,"width":315,"height":620,"css_rotation_degrees":-4,"default_cut":"new-dance-film","cuts":["new-dance-film","new-dance-artwork"]},{"project":"Play Some Records","x":470,"y":245,"width":315,"height":620,"css_rotation_degrees":3,"default_cut":"play-some-records-science-film","cuts":["play-some-records-science-film","play-some-records-science-artwork"]},{"project":"DIVA","x":835,"y":280,"width":290,"height":510,"css_rotation_degrees":-2,"default_cut":"diva-film","cuts":["diva-film","diva-artwork"]},{"project":"4 YA MIND","x":1180,"y":261,"width":290,"height":510,"css_rotation_degrees":4,"default_cut":"four-ya-mind-film","cuts":["four-ya-mind-film","four-ya-mind-artwork"]},{"project":"Orientation","x":101,"y":865,"width":285,"height":300,"css_rotation_degrees":2,"default_cut":"orientation-short","cuts":["orientation-short","orientation-film"]},{"project":"The Portal Story","x":433,"y":869,"width":285,"height":300,"css_rotation_degrees":-3,"default_cut":"portal-story","cuts":["portal-story"]},{"project":"AYYBO Matrix","x":1515,"y":272,"width":275,"height":350,"css_rotation_degrees":-3,"default_cut":"ayybo-matrix","cuts":["ayybo-matrix"]}].map(row=>Object.freeze({...row,cuts:Object.freeze(row.cuts)})));
export const isProjectBoard=src=>{try{return new URL(src).pathname.split('/').at(-1)==='campus-media-bulletin-board.webp';}catch{return false;}};
export function projectGroups(current,discovered,canonicalURL){
 const known=new Set(BOARD_TARGETS.flatMap(row=>row.cuts)),byId=new Map();
 for(const group of discovered)for(const item of group.items){
  const src=new URL(item.src,canonicalURL),page=new URL(canonicalURL);
  if(!known.has(item.id)||byId.has(item.id)||videoIdFromSource(src.href)!==item.id||!(src.origin===page.origin||src.href.startsWith(MEDIA_ORIGIN)))throw Error('Project source is not in the known GDB programme');
  byId.set(item.id,{...item,src:src.href});
 }
 if(byId.size!==12)throw Error('The complete GDB programme is unavailable');
 const resident=new Map(current.flatMap(group=>group.items).filter(item=>item.type==='video').map(item=>[item.id,item]));
 const groups=BOARD_TARGETS.map(row=>({title:row.project,items:row.cuts.map(id=>resident.get(id)||byId.get(id))}));
 for(const group of groups)for(const item of group.items)item.groupTitle=group.title;
 return [...groups,...current.filter(group=>group.items.some(item=>item.type!=='video'))];
}
// Read canonical public HTML lazily; inert parsing does not execute its scripts.
// Caller owns one AbortController/generation and all UI/play/focus decisions.
export async function discoverProjects({url,current,signal,fetcher=fetch,parse=(html)=>new DOMParser().parseFromString(html,'text/html'),collect}){
 const target=new URL(url),here=new URL(location.href);
 if(target.origin!==here.origin||!['/ola-hq/gdb-university/media.html','/gdb-university/media.html'].includes(target.pathname)||target.username||target.password)throw Error('Unknown GDB programme page');
 const response=await fetcher(target.href,{credentials:'omit',redirect:'error',signal});
 if(!response.ok||response.url&&response.url!==target.href)throw Error('GDB programme is unavailable');
 const html=await response.text();if(signal?.aborted)throw Error('GDB programme request cancelled');
 const registry=collect(parse(html),target.href,false);
 return projectGroups(current,registry.groups,target.href);
}
