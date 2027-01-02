// Version 2 adds optional memories and display preferences. V1 backups remain readable.
// IndexedDB's origin, database, store and key do not change. Old v1-only clients reject
// a v2 record instead of silently discarding its new fields.
export const VERSION = 2;
export const PURPOSES = [['fun','Fun money'],['strategy','Strategy'],['winning','Playing to win'],['friends','With friends']];
export const METRICS = [['prizes','Prizes'],['visits','Visits'],['photos','Photos'],['gifted','Gifted'],['played','Recorded play'],['balance','Card value']];
const purposeKeys = new Set(PURPOSES.map(([key])=>key)), metricKeys = new Set(METRICS.map(([key])=>key));
const defaults = () => ({ hideMoney:false, dashboard:['prizes','visits','photos'] });
export const freshState = () => ({ version:VERSION, arcades:[], events:[], preferences:defaults() });
const copy = value => JSON.parse(JSON.stringify(value));
const epsilon = 1e-7, clean = n => Math.abs(n)<epsilon ? 0 : n;
const id = () => globalThis.crypto.randomUUID(), now = () => new Date().toISOString();
const fail = message => { throw new Error(message); };
function number(value,label,positive=false) {
 if(value===''||value==null||!['number','string'].includes(typeof value)||typeof value==='string'&&!value.trim()||!Number.isFinite(Number(value))||Number(value)<0||positive&&Number(value)===0) fail(`Enter ${positive?'a positive':'a valid'} ${label}.`);
 return Number(value);
}
function whole(value,label,optional=false) { if(optional&&(value===''||value==null))return null; const n=number(value,label);if(!Number.isSafeInteger(n))fail(`${label} must be a whole number.`);return n; }
const title = (value,fallback='') => String(value||fallback).trim().slice(0,160);
function tags(value=[]) { if(!Array.isArray(value)||value.length>4||value.some(x=>!purposeKeys.has(x)))fail('Choose one of the available purposes.');return [...new Set(value)]; }
function prefs(value={}) { if(!value||typeof value!=='object'||Array.isArray(value))fail('Invalid display preferences.');const dashboard=value.dashboard??defaults().dashboard;if(!Array.isArray(dashboard)||!dashboard.length||dashboard.length>4||dashboard.some(x=>!metricKeys.has(x)))fail('Choose one to four dashboard cards.');if(value.hideMoney!=null&&typeof value.hideMoney!=='boolean')fail('Financial visibility must be on or off.');return {hideMoney:value.hideMoney??false,dashboard:[...new Set(dashboard)]}; }
function attemptFields(value) {
 const attempts=whole(value.attempts,'Attempts',true), winningAttempts=whole(value.winningAttempts,'Successful attempts',true);
 if(winningAttempts!=null&&(attempts==null||winningAttempts>attempts))fail('Successful attempts need a total attempt count and cannot exceed it.');
 if(attempts===0&&winningAttempts!==0&&winningAttempts!=null)fail('Check your attempt counts.');
 return {attempts,winningAttempts};
}
function prize(value,makeId=true) {
 const qty=whole(value.qty??1,'Prize quantity');if(qty<1)fail('Prize quantity must be at least one.');
 const gifted=whole(value.gifted??0,'Gifted quantity'),sold=whole(value.sold??0,'Sold quantity'),passedOn=whole(value.passedOn??0,'Other passed-on quantity');
 if(gifted+sold+passedOn>qty)fail('Gifted, sold and passed-on quantities cannot exceed the number won.');
 if(value.photo&&(typeof value.photo!=='string'||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value.photo)||value.photo.length>4000000))fail('Invalid prize photo.');
 const reportedCost=value.reportedCost===''||value.reportedCost==null?null:number(value.reportedCost,'reported prize cost');
 if(value.separatePayment!=null&&typeof value.separatePayment!=='boolean')fail('Check the separate payment setting.');
 if(value.separatePayment&&reportedCost==null)fail('Enter the amount paid separately.');
 const history=value.history??[];if(!Array.isArray(history)||history.length>2000)fail('Invalid prize history.');
 const trail=history.map(h=>{if(!h||typeof h.at!=='string'||!Number.isFinite(Date.parse(h.at)))fail('Invalid prize history date.');const counts={qty:whole(h.qty,'Historical quantity'),gifted:whole(h.gifted,'Historical gifted quantity'),sold:whole(h.sold,'Historical sold quantity'),passedOn:whole(h.passedOn,'Historical passed-on quantity')};if(counts.qty<1||counts.gifted+counts.sold+counts.passedOn>counts.qty)fail('Invalid prize history counts.');return {at:h.at,...counts};});
 return {id:makeId?id():value.id,name:title(value.name,'Arcade treasure'),qty,photo:value.photo||null,gifted,sold,passedOn,memory:title(value.memory),reportedCost,separatePayment:!!value.separatePayment,history:trail};
}
const activeVisit = (state,arcadeId) => summarize(state).arcades.find(a=>a.id===arcadeId)?.activeVisitId??null;
function contextFields(state,arcadeId,input={}) {
 if(arcadeId!=null&&!state.arcades.some(a=>a.id===arcadeId))fail('Choose an arcade that exists in your log.');
 const visitId=arcadeId==null?null:activeVisit(state,arcadeId),visit=state.events.find(e=>e.id===visitId);
 return {arcadeId:arcadeId??null,visitId,tags:tags(input.tags??visit?.tags??[]),note:title(input.note),machine:title(input.machine),tickets:input.tickets===''||input.tickets==null?0:whole(input.tickets,'Tickets'),...attemptFields(input)};
}
export function summarize(state) {
 const cards=new Map(state.arcades.map(a=>[a.id,{...a,balance:0,value:0,paid:0,played:0,spentCredits:0,tickets:0,prizeCount:0,activeVisitId:null,hasFunding:false,balanceConfirmed:false}]));
 const visits=new Map(),entries=[],trophies=[],activities=[];let directSpent=0,directTickets=0;
 const visitFor=e=>{const v=visits.get(e.visitId);if(e.visitId!=null&&(!v||v.arcadeId!==e.arcadeId||cards.get(e.arcadeId)?.activeVisitId!==v.id))fail('This entry needs an open visit at the same arcade.');return v;};
 const trophy=(p,e,v)=>({ ...p,arcadeId:e.arcadeId,visitId:e.visitId??null,entryId:e.id,at:e.at,tags:e.tags??v?.tags??[],machine:e.machine||'',cost:p.reportedCost==null?null:p.reportedCost/p.qty,totalCost:p.reportedCost,allocation:p.reportedCost==null?'Cost not recorded':p.separatePayment?'Paid separately':'Reported prize cost',intervalCost:null,intervalCredits:null,intervalStart:null,batchCount:e.prizes.reduce((n,p)=>n+p.qty,0),kept:p.qty-p.gifted-p.sold-p.passedOn});
 for(const e of state.events) {
  const card=e.arcadeId==null?null:cards.get(e.arcadeId);if(e.arcadeId!=null&&!card)fail('An entry refers to an arcade that is missing.');
  if(e.type==='load') {
   if(!card)fail('A refill needs an arcade.');card.balance+=e.credits;card.value+=e.paid;card.paid+=e.paid;card.balanceConfirmed=!card.hasFunding||card.balanceConfirmed;card.hasFunding=true;
   if(card.activeVisitId){const v=visits.get(card.activeVisitId);v.addedCredits+=e.credits;v.paid+=e.paid;entries.push({...e,visitId:v.id,tags:v.tags,cost:null,prizeCount:0,source:'funding'});}
  } else if(e.type==='start') {
   if(!card)fail('A visit needs an arcade.');if(card.activeVisitId)fail('Finish the current visit at this arcade first.');card.activeVisitId=e.id;
   visits.set(e.id,{id:e.id,arcadeId:e.arcadeId,name:e.name,at:e.at,endedAt:null,budget:e.budget,tags:e.tags??[],startBalance:card.balance,endBalance:card.balance,cost:0,creditCost:0,directCost:0,baselineCost:0,creditsSpent:0,addedCredits:0,paid:0,tickets:0,prizeCount:0,pendingCost:0,pendingCredits:0,pendingTrophies:[],lastWinAt:e.at,unreconciled:false,completeAttempts:false});
  } else if(e.type==='win') {
   const v=visitFor(e),batch=e.prizes.map(p=>trophy(p,e,v));if(card)card.tickets+=e.tickets??0;else directTickets+=e.tickets??0;if(v)v.tickets+=e.tickets??0;
   for(const p of batch){trophies.push(p);if(card)card.prizeCount+=p.qty;if(v)v.prizeCount+=p.qty;
    if(p.separatePayment){directSpent+=p.reportedCost;if(v){v.directCost+=p.reportedCost;v.cost+=p.reportedCost;}}
    else {if(v){v.pendingTrophies.push(p);v.unreconciled=true;}if(card)card.balanceConfirmed=false;}
   }
   const cash=batch.filter(p=>p.separatePayment).reduce((n,p)=>n+p.reportedCost,0);
   entries.push({...e,cost:batch.some(p=>p.separatePayment)?cash:null,credits:null,baselineCost:null,prizeCount:batch.reduce((n,p)=>n+p.qty,0),source:'memory'});activities.push(e);
  } else if(e.type==='activity') {
   const v=visitFor(e);if(v){v.unreconciled=true;v.tickets+=e.tickets??0;}if(card){card.balanceConfirmed=false;card.tickets+=e.tickets??0;}else directTickets+=e.tickets??0;activities.push(e);
   entries.push({...e,cost:null,credits:null,baselineCost:null,prizeCount:0,source:'unpriced play'});
  } else if(e.type==='end') {
   const v=visitFor(e);if(!v||!card)fail('Start a visit before finishing it.');v.endedAt=e.at;v.unreconciled=true;v.completeAttempts=!!e.completeAttempts;v.endNote=e.note||'';v.tickets+=e.tickets??0;card.tickets+=e.tickets??0;card.activeVisitId=null;card.balanceConfirmed=false;entries.push({...e,tags:v.tags,cost:null,credits:null,prizeCount:0,source:'unreconciled end'});
  } else if(e.type==='checkpoint') {
   const v=visitFor(e);if(!v||!card)fail('This entry needs an open visit at the same arcade.');if(!card.hasFunding)fail('Add a credit offer before reconciling a card balance. Unknown credit costs cannot be calculated yet.');
   if(e.balance>card.balance+epsilon)fail('The balance is higher than your last entry. Add a refill first.');
   const credits=clean(card.balance-e.balance),cost=credits*(card.balance?card.value/card.balance:0),baselineCost=e.baselineRate==null?null:credits*e.baselineRate;
   card.balance=e.balance;card.value=clean(card.value-cost);card.played+=cost;card.spentCredits+=credits;card.tickets+=e.tickets;card.balanceConfirmed=true;
   v.cost+=cost;v.creditCost+=cost;v.creditsSpent+=credits;v.endBalance=e.balance;v.tickets+=e.tickets;v.pendingCost+=cost;v.pendingCredits+=credits;v.unreconciled=false;
   if(baselineCost!=null)v.baselineCost+=baselineCost;
   const newPrizes=e.prizes.map(p=>{if(p.separatePayment)fail('A credit-balance prize cannot also add a separate payment.');return trophy(p,e,v);});
   for(const p of newPrizes){trophies.push(p);card.prizeCount+=p.qty;v.prizeCount+=p.qty;}
   const pending=[...v.pendingTrophies,...newPrizes],qty=pending.reduce((n,p)=>n+p.qty,0);
   if(qty){for(const p of pending)Object.assign(p,{cost:v.pendingCost/qty,totalCost:v.pendingCost*p.qty/qty,allocation:v.pendingTrophies.length?'Shared through balance update':qty>1?'Shared average':'Since last win',intervalCost:v.pendingCost,intervalCredits:v.pendingCredits,intervalStart:v.lastWinAt,batchCount:qty});v.pendingTrophies=[];v.pendingCost=0;v.pendingCredits=0;v.lastWinAt=e.at;}
   entries.push({...e,credits,cost,baselineCost,prizeCount:newPrizes.reduce((n,p)=>n+p.qty,0),source:'card'});if(e.kind==='game'||e.kind==='win'||e.attempts!=null)activities.push(e);
   if(e.close){v.endedAt=e.at;v.completeAttempts=!!e.completeAttempts;card.activeVisitId=null;}
  } else fail('Unknown log entry.');
 }
 const arcades=[...cards.values()].map(c=>({...c,rate:c.balance?c.value/c.balance:null}));
 const totals=arcades.reduce((t,a)=>({...t,paid:t.paid+a.paid,creditPlayed:t.creditPlayed+a.played,remaining:t.remaining+a.value,tickets:t.tickets+a.tickets}),{paid:directSpent,creditPlayed:0,remaining:0,tickets:directTickets});
 Object.assign(totals,{played:totals.creditPlayed+directSpent,directSpent,prizeCount:trophies.reduce((n,p)=>n+p.qty,0),unpricedPrizes:trophies.filter(p=>p.cost==null).reduce((n,p)=>n+p.qty,0),gifted:trophies.reduce((n,p)=>n+p.gifted,0),sold:trophies.reduce((n,p)=>n+p.sold,0),photos:trophies.filter(p=>p.photo).length,visits:visits.size});
 for(const row of [...arcades,...visits.values(),...trophies,totals])for(const value of Object.values(row))if(typeof value==='number'&&!Number.isFinite(value))fail('These amounts are too large to calculate safely.');
 if(!Number.isSafeInteger(totals.prizeCount)||!Number.isSafeInteger(totals.tickets))fail('These counts are too large to calculate safely.');
 return {arcades,visits:[...visits.values()].map(({pendingTrophies,...v})=>({...v,pendingPrizeCount:pendingTrophies.reduce((n,p)=>n+p.qty,0)})),entries,trophies,activities,totals,preferences:prefs(state.preferences)};
}
function recordEarlierPlay(state,arcadeId,balance) {
 const c=summarize(state).arcades.find(a=>a.id===arcadeId);if(!c)fail('Choose an arcade first.');if(c.activeVisitId)fail('Finish the current visit at this arcade first.');balance=number(balance,'starting balance');if(balance>c.balance+epsilon)fail('Your starting balance is higher than the recorded balance. Add the missing refill first.');if(Math.abs(balance-c.balance)<=epsilon)return;
 const visitId=id(),at=now();state.events.push({id:visitId,arcadeId,type:'start',at,name:'Earlier play · balance catch-up',budget:null,tags:[]});state.events.push({id:id(),arcadeId,type:'checkpoint',visitId,at,kind:'checkpoint',balance,baselineRate:c.baselineRate,note:'Earlier play before this starting balance.',tickets:0,prizes:[],tags:[],attempts:null,winningAttempts:null,close:true});
}
export function addArcade(state,input) {
 const next=copy(state),name=title(input.name);if(!name)fail('Give this arcade a name.');
 const baselineRate=input.baselinePaid===''||input.baselinePaid==null?null:number(input.baselinePaid,'basic offer price')/number(input.baselineCredits,'basic offer credits',true),arcadeId=id();next.arcades.push({id:arcadeId,name,baselineRate});
 const funding=input.paid!==''&&input.paid!=null||input.credits!==''&&input.credits!=null;
 if(funding)next.events.push({id:id(),arcadeId,type:'load',at:now(),paid:number(input.paid,'dollar amount'),credits:number(input.credits,'credit amount',true)});
 if(input.currentBalance!==''&&input.currentBalance!=null)recordEarlierPlay(next,arcadeId,input.currentBalance);
 return {state:validateState(next),arcadeId};
}
export function addLoad(state,arcadeId,input) { if(!state.arcades.some(a=>a.id===arcadeId))fail('Choose an arcade first.');const next=copy(state);next.events.push({id:id(),arcadeId,type:'load',at:now(),paid:number(input.paid,'dollar amount'),credits:number(input.credits,'credit amount',true)});return validateState(next); }
export function startVisit(state,arcadeId,input={}) { const next=copy(state);if(input.startingBalance!==''&&input.startingBalance!=null)recordEarlierPlay(next,arcadeId,input.startingBalance);next.events.push({id:id(),arcadeId,type:'start',at:now(),name:title(input.name,'Arcade day'),budget:input.budget===''||input.budget==null?null:number(input.budget,'visit budget'),tags:tags(input.tags??[])});return validateState(next); }
export function addWin(state,arcadeId,input) { const next=copy(state),context=contextFields(state,arcadeId,input),prizes=(input.prizes??[]).map(p=>prize(p));if(!prizes.length)fail('Add the prize you won.');next.events.push({id:id(),type:'win',at:now(),...context,prizes});return validateState(next); }
export function addActivity(state,arcadeId,input) { const next=copy(state);next.events.push({id:id(),type:'activity',at:now(),...contextFields(state,arcadeId,input)});return validateState(next); }
export function addCheckpoint(state,arcadeId,input) {
 const card=summarize(state).arcades.find(a=>a.id===arcadeId);if(!card?.activeVisitId)fail('Start a visit first.');let balance=number(input.amount,input.mode==='spent'?'credits spent':'remaining balance');if(input.mode==='spent')balance=clean(card.balance-balance);if(balance< -epsilon)fail('That is more credits than you have on the card.');balance=Math.max(0,balance);
 const next=copy(state);next.events.push({id:id(),type:'checkpoint',at:now(),...contextFields(state,arcadeId,input),kind:['game','win','checkpoint','visit','card'].includes(input.kind)?input.kind:'checkpoint',balance,baselineRate:card.baselineRate,tickets:input.tickets===''||input.tickets==null?0:whole(input.tickets,'Tickets'),prizes:(input.prizes??[]).map(p=>prize(p)),close:!!input.close,completeAttempts:!!input.completeAttempts});return validateState(next);
}
export function finishVisit(state,arcadeId,input={}) { if(input.amount!==''&&input.amount!=null)return addCheckpoint(state,arcadeId,{...input,kind:'visit',close:true});const next=copy(state),visitId=activeVisit(state,arcadeId);if(!visitId)fail('Start a visit first.');next.events.push({id:id(),type:'end',arcadeId,visitId,at:now(),completeAttempts:!!input.completeAttempts,tickets:input.tickets===''||input.tickets==null?0:whole(input.tickets,'Tickets'),note:title(input.note)});return validateState(next); }
export function updateArcade(state,arcadeId,input) { const next=copy(state),c=next.arcades.find(a=>a.id===arcadeId);if(!c)fail('Arcade not found.');if(!title(input.name))fail('Give this arcade a name.');c.name=title(input.name);c.baselineRate=input.baselinePaid===''||input.baselinePaid==null?null:number(input.baselinePaid,'basic offer price')/number(input.baselineCredits,'basic offer credits',true);return validateState(next); }
export function updatePrize(state,prizeId,input) { const next=copy(state),e=next.events.find(e=>e.prizes?.some(p=>p.id===prizeId)),p=e?.prizes.find(p=>p.id===prizeId);if(!p)fail('Prize not found.');if(input.name!=null&&!title(input.name))fail('Give this prize a name.');const changed=prize({...p,...input,history:p.history},false);if(['qty','gifted','sold','passedOn'].some(k=>changed[k]!==p[k]))changed.history.push({at:now(),qty:changed.qty,gifted:changed.gifted,sold:changed.sold,passedOn:changed.passedOn});Object.assign(p,{...changed,id:p.id});return validateState(next); }
export function updatePreferences(state,input) { const next=copy(state);next.preferences=prefs({...next.preferences,...input});return validateState(next); }
export function undoLast(state,arcadeId) { const next=copy(state),index=next.events.findLastIndex(e=>e.arcadeId===arcadeId);if(index<0)fail('There is no entry to undo.');if(next.events[index].type==='load'&&!next.events.slice(0,index).some(e=>e.arcadeId===arcadeId))fail('The opening load is kept. Restore a backup to replace it.');next.events.splice(index,1);return validateState(next); }
export function validateState(value) {
 if(!value||![1,2].includes(value.version)||!Array.isArray(value.arcades)||!Array.isArray(value.events))fail('This backup format is not supported. Your existing log has not been changed.');
 if(value.arcades.length>200||value.events.length>100000)fail('This backup is too large.');
 const ids=new Set(),unique=v=>{if(typeof v!=='string'||!v||ids.has(v))fail('The backup has a missing or duplicate ID.');ids.add(v);return v;};
 const state={version:VERSION,arcades:value.arcades.map(a=>({id:unique(a.id),name:title(a.name)||'Arcade',baselineRate:a.baselineRate==null?null:number(a.baselineRate,'baseline rate')})),events:[],preferences:prefs(value.preferences)};
 for(const e of value.events) {
  const base={id:unique(e.id),arcadeId:e.arcadeId??null,type:e.type,at:e.at};if(typeof e.at!=='string'||!Number.isFinite(Date.parse(e.at)))fail('An entry has an invalid date.');
  if(e.type==='load')state.events.push({...base,paid:number(e.paid,'load price'),credits:number(e.credits,'load credits',true)});
  else if(e.type==='start')state.events.push({...base,name:title(e.name,'Arcade day'),budget:e.budget==null?null:number(e.budget,'budget'),tags:tags(e.tags??[])});
  else if(e.type==='end')state.events.push({...base,visitId:e.visitId,completeAttempts:!!e.completeAttempts,tickets:whole(e.tickets??0,'Tickets'),note:title(e.note)});
  else if(['checkpoint','win','activity'].includes(e.type)) {
   const context={...base,visitId:e.visitId??null,tags:tags(e.tags??[]),note:title(e.note),machine:title(e.machine),tickets:whole(e.tickets??0,'Tickets'),...attemptFields(e)};
   if(e.type==='activity')state.events.push(context);
   else {if(!Array.isArray(e.prizes)||e.prizes.length>200)fail('Invalid prize list.');const prizes=e.prizes.map(p=>{const result=prize(p,false);result.id=unique(p.id);return result;});
    if(e.type==='win'){if(!prizes.length)fail('A win needs a prize.');state.events.push({...context,prizes});}
    else state.events.push({...context,kind:['game','win','checkpoint','visit','card'].includes(e.kind)?e.kind:'checkpoint',balance:number(e.balance,'balance'),baselineRate:e.baselineRate==null?null:number(e.baselineRate,'baseline rate'),tickets:whole(e.tickets??0,'Tickets'),prizes,close:!!e.close,completeAttempts:!!e.completeAttempts});
   }
  } else fail('Unknown entry in backup.');
 }
 summarize(state);return state;
}
export function selectStatistics(s,filter={}) {
 const matches=x=>(filter.arcadeId===undefined||x.arcadeId===filter.arcadeId)&&(!filter.year||String(new Date(x.at).getFullYear())===filter.year)&&(!filter.purposes?.length||filter.purposes.some(tag=>tag==='unclassified'?!(x.tags??[]).length:(x.tags??[]).includes(tag)));
 const trophies=s.trophies.filter(matches),visits=s.visits.filter(matches),entries=s.entries.filter(matches),activities=s.activities.filter(matches),paid=s.arcades.filter(a=>filter.arcadeId===undefined||a.id===filter.arcadeId).reduce((n,a)=>n+a.paid,0);
 const priced=trophies.filter(p=>p.cost!=null),known=activities.filter(e=>e.attempts!=null&&e.winningAttempts!=null),attempts=known.reduce((n,e)=>n+e.attempts,0),wins=known.reduce((n,e)=>n+e.winningAttempts,0);
 const full=activities.length>0&&known.length===activities.length&&activities.every(e=>e.visitId&&visits.find(v=>v.id===e.visitId)?.completeAttempts)&&visits.every(v=>v.endedAt&&v.completeAttempts);
 const played=entries.reduce((n,e)=>n+(e.cost??0),0),unpriced=trophies.filter(p=>p.cost==null).reduce((n,p)=>n+p.qty,0),prizeCount=trophies.reduce((n,p)=>n+p.qty,0);
 const months=new Map();for(const e of entries){if(e.cost==null)continue;const at=new Date(e.at),key=`${at.getFullYear()}-${String(at.getMonth()+1).padStart(2,'0')}`;months.set(key,(months.get(key)??0)+e.cost);}
 const cash=entries.filter(e=>e.source==='memory').reduce((n,e)=>n+(e.cost??0),0),incompleteCosts=unpriced+visits.filter(v=>v.unreconciled).length+entries.filter(e=>!e.visitId&&(e.type==='activity'||e.type==='win'&&e.prizes.some(p=>!p.separatePayment))).length;
 return {trophies,visits,entries,activities,paid:filter.purposes?.length||filter.year?null:paid+cash,played,prizeCount,unpriced,incompleteCosts,tickets:entries.filter(e=>e.source!=='funding').reduce((n,e)=>n+(e.tickets??0),0),pricedQty:priced.reduce((n,p)=>n+p.qty,0),pricedTotal:priced.reduce((n,p)=>n+p.totalCost,0),photos:trophies.filter(p=>p.photo).length,gifted:trophies.reduce((n,p)=>n+p.gifted,0),sold:trophies.reduce((n,p)=>n+p.sold,0),kept:trophies.reduce((n,p)=>n+p.kept,0),passedOn:trophies.reduce((n,p)=>n+p.passedOn,0),attempts,winningAttempts:wins,winRate:full&&attempts?wins/attempts:null,attemptCoverage:full?'complete':'partial',months:[...months].sort().slice(-8)};
}
export function achievements(s) {
 const activeArcades=new Set([...s.visits,...s.trophies].map(x=>x.arcadeId).filter(x=>x!=null)),years=new Set([...s.visits,...s.trophies].map(x=>new Date(x.at).getFullYear()));
 return [
  ['first','First little victory','Your first prize memory.','✦',s.totals.prizeCount,1],
  ['photo','Picture keeper','A win with a photo to remember it.','▧',s.totals.photos,1],
  ['gift','Pay it forward','A prize became someone else’s memory.','♡',s.totals.gifted,1],
  ['visit','A day to remember','A visit has a place in your yearbook.','▤',s.visits.filter(v=>v.endedAt).length,1],
  ['shelf','A shelf of stories','Ten little victories, kept in your story.','✧',s.totals.prizeCount,10],
  ['album','Photo album','Ten prize photos to look back on.','▧',s.totals.photos,10],
  ['explore','Out and about','Memories from three different arcades.','⌖',activeArcades.size,3],
  ['years','Another chapter','Arcade memories across two years.','◷',years.size,2]
 ].map(([id,name,description,icon,value,goal])=>({id,name,description,icon,value,goal,unlocked:value>=goal}));
}
