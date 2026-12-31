(() => {
'use strict';
function computeHalfway(snapshot){
  const d=snapshot?.details;
  if(Number(d?.league?.id)!==18767||d?.league_entries?.length!==12||!Array.isArray(d?.matches))throw Error("Invalid league snapshot");
  const clubs=new Map(d.league_entries.map(e=>[Number(e.id),{id:Number(e.id),name:String(e.entry_name),w:0,d:0,l:0,pf:0,pa:0,lp:0}]));
  if(clubs.size!==12)throw Error("Duplicate entries");
  let through=0;
  for(let gw=1;gw<=19;gw++){
    const ms=d.matches.filter(m=>Number(m.event)===gw);
    const seen=new Set();
    if(ms.length!==6||!ms.every(m=>{
      const a=Number(m.league_entry_1),b=Number(m.league_entry_2),ap=m.league_entry_1_points,bp=m.league_entry_2_points;
      if(!(m.finished===true||m.finished===1)||a===b||!clubs.has(a)||!clubs.has(b)||seen.has(a)||seen.has(b)||!Number.isFinite(ap)||!Number.isFinite(bp))return false;
      seen.add(a);seen.add(b);return true;
    }))break;
    for(const m of ms){const a=clubs.get(Number(m.league_entry_1)),b=clubs.get(Number(m.league_entry_2)),ap=m.league_entry_1_points,bp=m.league_entry_2_points;for(const [c,pf,pa] of [[a,ap,bp],[b,bp,ap]]){c.pf+=pf;c.pa+=pa;if(pf>pa){c.w++;c.lp+=3}else if(pf===pa){c.d++;c.lp++}else c.l++;}}
    through=gw;
  }
  const table=[...clubs.values()].sort((a,b)=>b.lp-a.lp||b.pf-a.pf||a.name.localeCompare(b.name));
  table.forEach((c,i)=>{c.rank=i>0&&c.lp===table[i-1].lp&&c.pf===table[i-1].pf?table[i-1].rank:i+1;});
  return {through,table,stamp:snapshot.meta?.fetched_at||null};
}
const predictions=[["La Ola FC",1],["Warlock Warriors",2.7],["Red Devils of SD",4.7],["Diamond Dogs",5],["FSFC",5.3],["BBC_CTE",6],["🏆🥇",6.7],["Crack FC",6.7],["Chile FC",8.3],["C.D. Antofagasta",9.7],["Earth Wind & Maguire",10],["Los Bomberos",12]];
const $=id=>document.getElementById(id);
const key=s=>s.trim().toLowerCase();
function cell(tr,value,tag="td"){const el=document.createElement(tag);el.textContent=String(value);tr.appendChild(el);return el;}
function show(r){
 const final=r.through===19, ola=r.table.find(c=>c.id===95304), stamp=r.stamp&&Number.isFinite(Date.parse(r.stamp))?new Date(r.stamp).toLocaleString():"date unavailable";
 $("halfway-status").textContent=final?"GW19 complete • 114 verified fixtures":r.through?"Pending GW19 • complete through GW"+r.through:"Pending • no fully verified gameweeks";
 $("halfway-date").textContent="Source snapshot: "+stamp+". "+(final?"First-half record frozen at GW19.":"Not current GW19 standings; refresh the source to complete the report.");
 $("halfway-headline").textContent=final?(ola.rank===1?"The magazine would like a word.":"The receipts have arrived."):"The receipts are coming.";
 $("halfway-copy").textContent=final?(ola.rank===1?"Three models called La Ola FC #1. The halfway table agrees. No trophy awarded yet.":"Three models called La Ola FC #1. Halfway reality: #"+ola.rank+". Time to grade our own homework."):r.through?"At the last verified checkpoint, La Ola FC was #"+ola.rank+" with "+ola.lp+" league points and "+ola.pf+" fantasy points. This is historical, not a halfway result.":"Waiting for completed fixtures.";
 const body=$("halfway-table");body.replaceChildren();
 if(r.through)for(const c of r.table){const tr=document.createElement("tr");if(c.id===95304)tr.className="is-laola";cell(tr,c.rank);cell(tr,c.name);cell(tr,c.w+"–"+c.d+"–"+c.l);cell(tr,c.lp);cell(tr,c.pf);cell(tr,c.pa);body.append(tr);}
 const pbody=$("halfway-predictions");pbody.replaceChildren();
 for(const [name,rank] of predictions){const tr=document.createElement("tr"), match=r.table.find(c=>key(c.name)===key(name));cell(tr,name);cell(tr,rank.toFixed(1));cell(tr,r.through&&match?"#"+match.rank:"—");cell(tr,match?"Exact name match":"Alias not verified");pbody.append(tr);}
 $("halfway-table-caption").textContent=final?"GW19 • reconstructed halfway table":r.through?"Historical table • through GW"+r.through:"Historical table unavailable";
 $("halfway-prediction-caption").textContent=final?"Preseason consensus vs GW19":"Preseason consensus vs latest verified checkpoint (not GW19)";
}
async function load(){try{const response=await fetch("data/fpl/league-18767.json?v="+Date.now(),{cache:"no-store",signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error("Snapshot unavailable");show(computeHalfway(await response.json()));}catch(e){$("halfway-status").textContent="Source unavailable • report not verified";$("halfway-date").textContent="No new data loaded. Use the owner update control and retry. Any previously shown table is historical.";}}
$("halfway-reload")?.addEventListener("click",load);
$("fpl-reload-snapshot")?.addEventListener("click",load);
load();
})();