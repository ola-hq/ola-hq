(() => {
'use strict';
function computeHalfway(snapshot){
  const d=snapshot?.details;
  if(Number(d?.league?.id)!==18767||d?.league_entries?.length!==12||!Array.isArray(d?.matches))throw Error("Invalid league snapshot");
  const clubs=new Map(d.league_entries.map(e=>[Number(e.id),{id:Number(e.id),name:String(e.entry_name),w:0,d:0,l:0,pf:0,pa:0,lp:0}]));
  if(clubs.size!==12)throw Error("Duplicate entries");
  let through=0; const history=[];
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
    const weekly=[...clubs.values()].map(c=>({...c})).sort((a,b)=>b.lp-a.lp||b.pf-a.pf||a.name.localeCompare(b.name));
    weekly.forEach((c,i)=>{c.rank=i>0&&c.lp===weekly[i-1].lp&&c.pf===weekly[i-1].pf?weekly[i-1].rank:i+1;});
    history.push({gw,table:weekly});
  }
  const table=[...clubs.values()].sort((a,b)=>b.lp-a.lp||b.pf-a.pf||a.name.localeCompare(b.name));
  table.forEach((c,i)=>{c.rank=i>0&&c.lp===table[i-1].lp&&c.pf===table[i-1].pf?table[i-1].rank:i+1;});
  return {through,table,history,stamp:snapshot.meta?.fetched_at||null};
}
const predictions=[["La Ola FC",1,1,1,6],["Bruno Bonito FC",2,2,4,4],["Red Devils of SD",5,6,3,2],["Le Fée Fi Fo Fum",3,10,2,9],["Micky & Friends",4,7,5,12],["BBC_CTE",9,3,6,8],["Futbol Not Saka",6,5,9,3],["Crack FC",8,4,8,1],["Atzenal",7,8,10,5],["Saka mis chichis",11,11,7,10],["Earth Wind & Maguire",10,9,11,11],["Los Bomberos",12,12,12,7]];
const $=id=>document.getElementById(id);
const key=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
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
 for(const [name,a,b,c,m] of predictions){const tr=document.createElement("tr"), match=r.table.find(c=>key(c.name)===key(name));cell(tr,name);cell(tr,((a+b+c)/3).toFixed(2));cell(tr,m);cell(tr,((a+b+c+m)/4).toFixed(2));cell(tr,r.through&&match?"#"+match.rank:"—");cell(tr,match?"Normalized name match":"Alias not verified");pbody.append(tr);}
 const hist=$("halfway-history");hist.replaceChildren();
 const head=$("halfway-history-head");head.replaceChildren();const hr=document.createElement("tr");cell(hr,"Club","th");for(let gw=1;gw<=19;gw++)cell(hr,"GW"+gw,"th");head.append(hr);
 for(const c of r.table){const tr=document.createElement("tr");if(c.id===95304)tr.className="is-laola";cell(tr,c.name);for(let gw=1;gw<=19;gw++){const rank=r.history[gw-1]?.table.find(x=>x.id===c.id)?.rank;const td=cell(tr,rank??"—");if(rank===1)td.style.background="#346855";else if(rank>=10)td.style.background="#603b43";}hist.append(tr);}
 const select=$("halfway-club-select");const selected=select.value||"95304";select.replaceChildren();for(const c of r.table){const o=document.createElement("option");o.value=c.id;o.textContent=c.name;select.append(o);}select.value=selected;
 function draw(){const id=Number(select.value), svg=$("halfway-chart"), ns="http://www.w3.org/2000/svg";svg.replaceChildren();const el=(tag,attrs,label)=>{const x=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v);if(label)x.textContent=label;svg.append(x);return x;};const xx=g=>40+(g-1)*34, yy=k=>20+(k-1)*18;
 for(let rank=1;rank<=12;rank++){el("line",{x1:40,x2:652,y1:yy(rank),y2:yy(rank),stroke:"#446071","stroke-width":.7});el("text",{x:30,y:yy(rank)+4,fill:"#e2c58a","font-size":10,"text-anchor":"end"},String(rank));}
 for(let g=1;g<=19;g++){el("text",{x:xx(g),y:236,fill:"#f7f5ed","font-size":9,"text-anchor":"middle"},String(g));}
 const pts=r.history.map(h=>[xx(h.gw),yy(h.table.find(x=>x.id===id).rank)]);if(pts.length)el("polyline",{points:pts.map(p=>p.join(",")).join(" "),stroke:"#e2c58a",fill:"none","stroke-width":2.8,"stroke-linejoin":"round"});
 for(const [x,y] of pts)el("circle",{cx:x,cy:y,r:3.4,fill:"#e2c58a"});
 svg.setAttribute("aria-label",(r.table.find(x=>x.id===id)?.name||"Club")+" rank trajectory through GW"+r.through); }
 select.onchange=draw;draw();
 $("halfway-table-caption").textContent=final?"GW19 • reconstructed halfway table":r.through?"Historical table • through GW"+r.through:"Historical table unavailable";
 $("halfway-prediction-caption").textContent=final?"Preseason consensus vs GW19":"Preseason consensus vs latest verified checkpoint (not GW19)";
}
async function load(){try{const response=await fetch("data/fpl/league-18767.json?v="+Date.now(),{cache:"no-store",signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error("Snapshot unavailable");show(computeHalfway(await response.json()));}catch(e){$("halfway-status").textContent="Source unavailable • report not verified";$("halfway-date").textContent="No new data loaded. Use the owner update control and retry. Any previously shown table is historical.";}}
$("halfway-reload")?.addEventListener("click",load);
$("fpl-reload-snapshot")?.addEventListener("click",load);
load();
})();