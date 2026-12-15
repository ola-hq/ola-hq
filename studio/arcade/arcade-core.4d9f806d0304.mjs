// Version 3 adds partial historical batches, separate cards, free/cash/ticket play and portable shelves.
// V1/V2 backups remain readable. Prior versions reject V3 instead of dropping new fields.
// IndexedDB's origin, database, store and key do not change. Old v1-only clients reject
// a v2 record instead of silently discarding its new fields.
export const VERSION = 3;
export const PURPOSES = [['fun','Fun money'],['strategy','Strategy'],['winning','Playing to win'],['friends','With friends']];
export const METRICS = [['prizes','Prizes'],['visits','Visits'],['photos','Photos'],['gifted','Gifted'],['played','Recorded play'],['balance','Card value']];
const purposeKeys = new Set(PURPOSES.map(([key])=>key)), metricKeys = new Set(METRICS.map(([key])=>key));
const defaults = () => ({ hideMoney:false, dashboard:['prizes','visits','photos'] });
export const freshState = () => ({ version:VERSION, arcades:[], events:[], friends:[], preferences:defaults() });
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
const optionalAmount = (v,label) => v===''||v==null?null:number(v,label);
function openingFields(input){const balance=number(input.balance,'opening balance'),value=optionalAmount(input.value,'opening value');if(balance===0&&value>0)fail('An empty credit card cannot have a positive remaining credit value.');return {balance,value:balance===0?0:value};}
const activeVisit = (state,arcadeId) => summarize(state).arcades.find(a=>a.id===arcadeId)?.activeVisitId??null;
function contextFields(state,arcadeId,input={}) {
 if(arcadeId!=null&&!state.arcades.some(a=>a.id===arcadeId))fail('Choose an arcade that exists in your log.');
 const visitId=arcadeId==null?null:activeVisit(state,arcadeId),visit=state.events.find(e=>e.id===visitId);
 return {arcadeId:arcadeId??null,visitId,tags:tags(input.tags??visit?.tags??[]),note:title(input.note),machine:title(input.machine),tickets:input.tickets===''||input.tickets==null?0:whole(input.tickets,'Tickets'),...attemptFields(input)};
}
export function summarize(state) {
 const cards=new Map(state.arcades.map(a=>[a.id,{...a,balance:0,value:0,paid:0,played:0,spentCredits:0,tickets:0,prizeCount:0,activeVisitId:null,hasFunding:false,balanceConfirmed:false,unknownFunding:false,historyUnknown:false,hasCashRecords:false,unknownPlayed:false,venueId:a.venueId??a.id,cardName:a.cardName||'Main card',playMode:a.playMode||'credits'}]));
 const visits=new Map(),entries=[],trophies=[],activities=[],histories=[];let directSpent=0,directTickets=0,historyPaid=0,historyPlayed=0;
 const visitFor=e=>{const v=visits.get(e.visitId);if(e.visitId!=null&&(!v||v.arcadeId!==e.arcadeId||cards.get(e.arcadeId)?.activeVisitId!==v.id))fail('This entry needs an open visit at the same arcade.');return v;};
 const trophy=(p,e,v)=>({ ...p,arcadeId:e.arcadeId,visitId:e.visitId??null,entryId:e.id,at:e.at,historyId:e.type==='history'?e.id:null,playMode:e.playMode??null,tags:e.tags??v?.tags??[],machine:e.machine||'',cost:p.reportedCost==null?null:p.reportedCost/p.qty,totalCost:p.reportedCost,allocation:p.reportedCost==null?'Cost not recorded':p.separatePayment?'Paid separately':'Reported prize cost',intervalCost:null,intervalCredits:null,intervalStart:null,batchCount:e.prizes.reduce((n,p)=>n+p.qty,0),kept:p.qty-p.gifted-p.sold-p.passedOn});
 for(const e of state.events) {
  const card=e.arcadeId==null?null:cards.get(e.arcadeId);if(e.arcadeId!=null&&!card)fail('An entry refers to an arcade that is missing.');
  if(e.type==='opening') {
   if(!card||card.activeVisitId)fail('Opening balances need a card without an open visit.');if(card.hasFunding)fail('Opening balance is only for a card without earlier credit records.');
   entries.push({...e,cost:null,prizeCount:0,source:'opening balance'});const opening=openingFields(e);card.balance=opening.balance;card.value=opening.value;card.hasFunding=true;card.balanceConfirmed=true;card.unknownFunding=opening.value==null;
  } else if(e.type==='history') {
   if(e.visitId)fail('Earlier history cannot belong to a current visit.');const batch=e.prizes.map(p=>trophy(p,e,null)),qty=batch.reduce((n,p)=>n+p.qty,0);
   for(const p of batch){if(p.separatePayment||p.reportedCost!=null)fail('Historical prize costs are shared from their batch; do not add a second charge.');if(e.spendComplete&&e.played!=null&&qty)Object.assign(p,{cost:e.played/qty,totalCost:e.played*p.qty/qty,allocation:'Shared historical batch average',batchCount:qty});trophies.push(p);if(card)card.prizeCount+=p.qty;}
   if(card)card.tickets+=e.tickets;else directTickets+=e.tickets;const cost=e.played;historyPaid+=e.paid??0;historyPlayed+=cost??0;if(card)card.historyUnknown ||= !e.cashComplete||!e.spendComplete;
   const row={...e,cost,prizeCount:qty,source:'earlier history',prizes:e.prizes};histories.push(row);entries.push(row);
  } else if(e.type==='play') {
   const v=visitFor(e),cost=e.playMode==='free'?0:e.playMode==='cash'?e.paid:null,batch=e.prizes.map(p=>trophy(p,e,v)),qty=batch.reduce((n,p)=>n+p.qty,0);
   if(e.playMode==='cash')directSpent+=cost;if(v){v.tickets+=e.tickets;v.directCost+=cost??0;v.cost+=cost??0;if(cost==null)v.unreconciled=true;}if(card)card.tickets+=e.tickets;else directTickets+=e.tickets;
   for(const p of batch){if(p.reportedCost!=null||p.separatePayment)fail('This play already records its payment.');Object.assign(p,{cost:cost==null?null:cost/qty,totalCost:cost==null?null:cost*p.qty/qty,allocation:e.playMode==='free'?'Free play · no money paid':e.playMode==='cash'?'Direct game payment':'Ticket redemption · money cost unknown',batchCount:qty});trophies.push(p);if(card)card.prizeCount+=p.qty;if(v)v.prizeCount+=p.qty;}
   const entry={...e,cost,prizeCount:qty,source:e.playMode==='free'?'free play':e.playMode==='cash'?'cash play':'ticket redemption'};entries.push(entry);if(e.playMode!=='tickets')activities.push(entry);
  } else if(e.type==='load') {
   if(!card)fail('A refill needs an arcade.');card.balance+=e.credits;card.value=card.value==null?null:card.value+e.paid;card.paid+=e.paid;card.hasCashRecords=true;card.balanceConfirmed=!card.hasFunding||card.balanceConfirmed;card.hasFunding=true;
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
   const v=visitFor(e);if(!v||!card)fail('Start a visit before finishing it.');const recordedPlays=entries.filter(row=>row.visitId===v.id&&row.source!=='funding'),knownDirectOnly=recordedPlays.length>0&&recordedPlays.every(row=>row.type==='play'&&['free','cash'].includes(row.playMode)&&row.cost!=null);v.endedAt=e.at;v.unreconciled=!knownDirectOnly;v.completeAttempts=!!e.completeAttempts;v.endNote=e.note||'';v.tickets+=e.tickets??0;card.tickets+=e.tickets??0;card.activeVisitId=null;if(!knownDirectOnly)card.balanceConfirmed=false;entries.push({...e,tags:v.tags,cost:knownDirectOnly?0:null,credits:null,prizeCount:0,source:knownDirectOnly?'visit end':'unreconciled end'});
  } else if(e.type==='checkpoint') {
   const v=visitFor(e);if(!v||!card)fail('This entry needs an open visit at the same arcade.');if(!card.hasFunding)fail('Set an opening balance or add credits before reconciling this card.');
   if(e.balance>card.balance+epsilon)fail('The balance is higher than your last entry. Add a refill first.');
   const credits=clean(card.balance-e.balance),cost=credits===0?0:card.value==null?null:credits*(card.balance?card.value/card.balance:0),baselineCost=e.baselineRate==null?null:credits*e.baselineRate;
   card.balance=e.balance;card.value=e.balance===0?0:card.value==null?null:clean(card.value-cost);card.played+=cost??0;card.unknownPlayed ||= cost==null;card.unknownFunding=card.value==null;card.spentCredits+=credits;card.tickets+=e.tickets;card.balanceConfirmed=true;
   v.cost+=cost??0;v.creditCost+=cost??0;v.creditsSpent+=credits;v.endBalance=e.balance;v.tickets+=e.tickets;v.pendingCost=cost==null||v.pendingCost==null?null:v.pendingCost+cost;v.pendingCredits+=credits;v.unreconciled=false;v.unknownCost ||= cost==null;
   if(baselineCost!=null)v.baselineCost+=baselineCost;
   const newPrizes=e.prizes.map(p=>{if(p.separatePayment)fail('A credit-balance prize cannot also add a separate payment.');return trophy(p,e,v);});
   for(const p of newPrizes){trophies.push(p);card.prizeCount+=p.qty;v.prizeCount+=p.qty;}
   const pending=[...v.pendingTrophies,...newPrizes],qty=pending.reduce((n,p)=>n+p.qty,0);
   if(qty){for(const p of pending)Object.assign(p,{cost:v.pendingCost==null?null:v.pendingCost/qty,totalCost:v.pendingCost==null?null:v.pendingCost*p.qty/qty,allocation:v.pendingCost==null?'Credit price unknown':v.pendingTrophies.length?'Shared through balance update':qty>1?'Shared average':'Since last win',intervalCost:v.pendingCost,intervalCredits:v.pendingCredits,intervalStart:v.lastWinAt,batchCount:qty});v.pendingTrophies=[];v.pendingCost=0;v.pendingCredits=0;v.lastWinAt=e.at;}
   entries.push({...e,credits,cost,baselineCost,prizeCount:newPrizes.reduce((n,p)=>n+p.qty,0),source:'card'});if(e.kind==='game'||e.kind==='win'||e.attempts!=null)activities.push({...e,cost});
   if(e.close){v.endedAt=e.at;v.completeAttempts=!!e.completeAttempts;card.activeVisitId=null;}
  } else fail('Unknown log entry.');
 }
 const arcades=[...cards.values()].map(c=>({...c,rate:c.balance&&c.value!=null?c.value/c.balance:null}));
 const totals=arcades.reduce((t,a)=>({...t,paid:t.paid+a.paid,creditPlayed:t.creditPlayed+a.played,remaining:t.remaining+(a.value??0),tickets:t.tickets+a.tickets}),{paid:directSpent+historyPaid,creditPlayed:0,remaining:0,tickets:directTickets});
 Object.assign(totals,{played:totals.creditPlayed+directSpent+historyPlayed,directSpent,historyPaid,historyPlayed,unknownBalance:arcades.some(a=>a.value==null),historyIncomplete:histories.some(h=>!h.cashComplete||!h.spendComplete),prizeCount:trophies.reduce((n,p)=>n+p.qty,0),unpricedPrizes:trophies.filter(p=>p.cost==null).reduce((n,p)=>n+p.qty,0),gifted:trophies.reduce((n,p)=>n+p.gifted,0),sold:trophies.reduce((n,p)=>n+p.sold,0),photos:trophies.filter(p=>p.photo).length,visits:visits.size});
 for(const row of [...arcades,...visits.values(),...trophies,totals])for(const value of Object.values(row))if(typeof value==='number'&&!Number.isFinite(value))fail('These amounts are too large to calculate safely.');
 if(!Number.isSafeInteger(totals.prizeCount)||!Number.isSafeInteger(totals.tickets))fail('These counts are too large to calculate safely.');
 return {arcades,histories,friends:state.friends??[],visits:[...visits.values()].map(({pendingTrophies,...v})=>({...v,pendingPrizeCount:pendingTrophies.reduce((n,p)=>n+p.qty,0)})),entries,trophies,activities,totals,preferences:prefs(state.preferences)};
}
function recordEarlierPlay(state,arcadeId,balance) {
 const c=summarize(state).arcades.find(a=>a.id===arcadeId);if(!c)fail('Choose an arcade first.');if(c.activeVisitId)fail('Finish the current visit at this arcade first.');balance=number(balance,'starting balance');if(!c.hasFunding){state.events.push({id:id(),arcadeId,type:'opening',at:now(),balance,value:null});return;}if(balance>c.balance+epsilon)fail('Your starting balance is higher than the recorded balance. Add the missing refill first.');if(Math.abs(balance-c.balance)<=epsilon)return;
 const visitId=id(),at=now();state.events.push({id:visitId,arcadeId,type:'start',at,name:'Earlier play · balance catch-up',budget:null,tags:[]});state.events.push({id:id(),arcadeId,type:'checkpoint',visitId,at,kind:'checkpoint',balance,baselineRate:c.baselineRate,note:'Earlier play before this starting balance.',tickets:0,prizes:[],tags:[],attempts:null,winningAttempts:null,close:true});
}
export function addArcade(state,input) {
 const next=copy(state),name=title(input.name);if(!name)fail('Give this arcade a name.');
 const baselineRate=input.baselinePaid===''||input.baselinePaid==null?null:number(input.baselinePaid,'basic offer price')/number(input.baselineCredits,'basic offer credits',true),arcadeId=id();const venueId=input.venueId??arcadeId;if(venueId!==arcadeId&&!next.arcades.some(a=>(a.venueId??a.id)===venueId))fail('Choose an existing venue.');next.arcades.push({id:arcadeId,name,baselineRate,venueId,cardName:title(input.cardName,'Main card'),playMode:['credits','cash','free','tickets'].includes(input.playMode)?input.playMode:'credits'});
 const funding=input.paid!==''&&input.paid!=null||input.credits!==''&&input.credits!=null;
 if(funding)next.events.push({id:id(),arcadeId,type:'load',at:now(),paid:number(input.paid,'dollar amount'),credits:number(input.credits,'credit amount',true)});
 if(input.currentBalance!==''&&input.currentBalance!=null){if(funding)recordEarlierPlay(next,arcadeId,input.currentBalance);else next.events.push({id:id(),arcadeId,type:'opening',at:now(),balance:number(input.currentBalance,'opening balance'),value:optionalAmount(input.openingValue,'opening value')});}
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
export function updateArcade(state,arcadeId,input) { const next=copy(state),c=next.arcades.find(a=>a.id===arcadeId);if(!c)fail('Arcade not found.');if(!title(input.name))fail('Give this arcade a name.');for(const sibling of next.arcades)if(sibling.venueId===c.venueId)sibling.name=title(input.name);c.cardName=title(input.cardName,c.cardName||'Main card');c.playMode=['credits','cash','free','tickets'].includes(input.playMode)?input.playMode:c.playMode;c.baselineRate=input.baselinePaid===''||input.baselinePaid==null?null:number(input.baselinePaid,'basic offer price')/number(input.baselineCredits,'basic offer credits',true);return validateState(next); }
export function updatePrize(state,prizeId,input) { const next=copy(state),e=next.events.find(e=>e.prizes?.some(p=>p.id===prizeId)),p=e?.prizes.find(p=>p.id===prizeId);if(!p)fail('Prize not found.');if(input.name!=null&&!title(input.name))fail('Give this prize a name.');const changed=prize({...p,...input,history:p.history},false);if(['qty','gifted','sold','passedOn'].some(k=>changed[k]!==p[k]))changed.history.push({at:now(),qty:changed.qty,gifted:changed.gifted,sold:changed.sold,passedOn:changed.passedOn});Object.assign(p,{...changed,id:p.id});return validateState(next); }
export function updatePreferences(state,input) { const next=copy(state);next.preferences=prefs({...next.preferences,...input});return validateState(next); }
export function undoLast(state,arcadeId) { const next=copy(state),index=next.events.findLastIndex(e=>e.arcadeId===arcadeId);if(index<0)fail('There is no entry to undo.');if(next.events[index].type==='load'&&!next.events.slice(0,index).some(e=>e.arcadeId===arcadeId))fail('The opening load is kept. Restore a backup to replace it.');next.events.splice(index,1);return validateState(next); }
export function validateState(value) {
 if(!value||![1,2,3].includes(value.version)||!Array.isArray(value.arcades)||!Array.isArray(value.events))fail('This backup format is not supported. Your existing log has not been changed.');
 if(value.arcades.length>200||value.events.length>100000)fail('This backup is too large.');
 const ids=new Set(),unique=v=>{if(typeof v!=='string'||!v||ids.has(v))fail('The backup has a missing or duplicate ID.');ids.add(v);return v;};
 const state={version:VERSION,arcades:value.arcades.map(a=>({id:unique(a.id),name:title(a.name)||'Arcade',baselineRate:a.baselineRate==null?null:number(a.baselineRate,'baseline rate'),venueId:a.venueId??a.id,cardName:title(a.cardName,'Main card'),playMode:['credits','cash','free','tickets'].includes(a.playMode)?a.playMode:'credits'})),events:[],friends:[],preferences:prefs(value.preferences)};
 for(const a of state.arcades){if(!state.arcades.some(root=>root.id===a.venueId&&root.venueId===root.id))fail('A card has a missing venue.');}
 for(const f of value.friends??[]){const friend=validateShelfSnapshot(f.snapshot);state.friends.push({id:unique(f.id),name:title(f.name,friend.name),snapshot:friend,importedAt:validDate(f.importedAt)});if(state.friends.length>100)fail('Too many friend shelves.');}
 for(const e of value.events) {
  const base={id:unique(e.id),arcadeId:e.arcadeId??null,type:e.type,at:e.at};if(typeof e.at!=='string'||!Number.isFinite(Date.parse(e.at)))fail('An entry has an invalid date.');
  if(e.type==='opening')state.events.push({...base,...openingFields(e)});
  else if(e.type==='history') {if(!Array.isArray(e.prizes)||e.prizes.length>200)fail('Invalid historical prizes.');const prizes=e.prizes.map(p=>{const result=prize(p,false);result.id=unique(p.id);return result;});const cardsMin=optionalAmount(e.cardsMin,'minimum cards'),cardsMax=optionalAmount(e.cardsMax,'maximum cards');if(cardsMin!=null&&cardsMax!=null&&cardsMin>cardsMax)fail('Check the card range.');const paid=optionalAmount(e.paid,'known cash paid'),played=optionalAmount(e.played,'known play cost');if(e.cashComplete&&paid==null||e.spendComplete&&played==null)fail('A complete amount needs a recorded value.');state.events.push({...base,name:title(e.name,'Earlier arcade memories'),cardsMin,cardsMax,paid,played,cashComplete:e.cashComplete===true,spendComplete:e.spendComplete===true,notes:title(e.notes),tickets:whole(e.tickets??0,'Tickets'),prizes});}
  else if(e.type==='play') {if(!['free','cash','tickets'].includes(e.playMode)||!Array.isArray(e.prizes)||e.prizes.length>200)fail('Invalid play record.');state.events.push({...base,visitId:e.visitId??null,playMode:e.playMode,paid:e.playMode==='cash'?number(e.paid,'game payment'):null,redeemedTickets:e.playMode==='tickets'?whole(e.redeemedTickets,'Redeemed tickets',true):0,tags:tags(e.tags??[]),note:title(e.note),machine:title(e.machine),tickets:whole(e.tickets??0,'Tickets'),...attemptFields(e),prizes:e.prizes.map(p=>{const result=prize(p,false);result.id=unique(p.id);return result;})});}
  else if(e.type==='load')state.events.push({...base,paid:number(e.paid,'load price'),credits:number(e.credits,'load credits',true)});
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
 const matches=x=>(filter.arcadeId===undefined||x.arcadeId===filter.arcadeId)&&(!filter.venueId||s.arcades.find(a=>a.id===x.arcadeId)?.venueId===filter.venueId)&&(!filter.year||String(new Date(x.at).getFullYear())===filter.year)&&(!filter.purposes?.length||filter.purposes.some(tag=>tag==='unclassified'?!(x.tags??[]).length:(x.tags??[]).includes(tag)));
 const trophies=s.trophies.filter(matches),visits=s.visits.filter(matches),entries=s.entries.filter(matches),activities=s.activities.filter(matches),paid=s.arcades.filter(a=>filter.arcadeId===undefined||a.id===filter.arcadeId).filter(a=>!filter.venueId||a.venueId===filter.venueId).reduce((n,a)=>n+a.paid,0);
 const priced=trophies.filter(p=>p.cost!=null),known=activities.filter(e=>e.attempts!=null&&e.winningAttempts!=null),attempts=known.reduce((n,e)=>n+e.attempts,0),wins=known.reduce((n,e)=>n+e.winningAttempts,0);
 const full=!entries.some(e=>e.type==='history')&&activities.length>0&&known.length===activities.length&&activities.every(e=>e.visitId&&visits.find(v=>v.id===e.visitId)?.completeAttempts)&&visits.every(v=>v.endedAt&&v.completeAttempts);
 const played=entries.reduce((n,e)=>n+(e.cost??0),0),unpriced=trophies.filter(p=>p.cost==null).reduce((n,p)=>n+p.qty,0),prizeCount=trophies.reduce((n,p)=>n+p.qty,0);
 const months=new Map();for(const e of entries){if(e.cost==null)continue;const at=new Date(e.at),key=`${at.getFullYear()}-${String(at.getMonth()+1).padStart(2,'0')}`;months.set(key,(months.get(key)??0)+e.cost);}
 const cash=entries.reduce((n,e)=>n+(e.type==='history'?e.paid??0:['memory','cash play'].includes(e.source)?e.cost??0:0),0),incompleteCosts=unpriced+entries.filter(e=>e.type==='history'&&!e.spendComplete||e.type==='checkpoint'&&e.cost==null||e.type==='play'&&e.cost==null).length+visits.filter(v=>v.unreconciled||v.unknownCost).length+entries.filter(e=>!e.visitId&&(e.type==='activity'||e.type==='win'&&e.prizes.some(p=>!p.separatePayment))).length;
 const cashPartial=entries.some(e=>e.type==='history'&&!e.cashComplete||e.type==='opening'||['win','activity'].includes(e.type)&&!s.arcades.find(a=>a.id===e.arcadeId)?.hasCashRecords);const cashKnown=s.arcades.some(a=>(filter.arcadeId===undefined||a.id===filter.arcadeId)&&(!filter.venueId||a.venueId===filter.venueId)&&a.hasCashRecords)||entries.some(e=>e.type==='history'&&e.paid!=null||e.type==='play'&&['cash','free'].includes(e.playMode)||e.type==='win'&&e.prizes.some(p=>p.separatePayment));
 return {trophies,visits,entries,activities,paid:filter.purposes?.length||filter.year||cashPartial&&!cashKnown?null:paid+cash,paidFiltered:!!(filter.purposes?.length||filter.year),cashKnown,played,prizeCount,unpriced,incompleteCosts,freePlays:activities.filter(e=>e.playMode==='free').length,freePrizes:trophies.filter(e=>e.playMode==='free').reduce((n,p)=>n+p.qty,0),historyPartial:entries.some(e=>e.type==='history'&&!e.spendComplete),cashPartial,redeemedTickets:entries.reduce((n,e)=>n+(e.redeemedTickets??0),0),unknownTicketRedemptions:entries.filter(e=>e.type==='play'&&e.playMode==='tickets'&&e.redeemedTickets==null).length,knownTicketRedemptions:entries.filter(e=>e.type==='play'&&e.playMode==='tickets'&&e.redeemedTickets!=null).length,tickets:entries.filter(e=>e.source!=='funding').reduce((n,e)=>n+(e.tickets??0),0),pricedQty:priced.reduce((n,p)=>n+p.qty,0),pricedTotal:priced.reduce((n,p)=>n+p.totalCost,0),photos:trophies.filter(p=>p.photo).length,gifted:trophies.reduce((n,p)=>n+p.gifted,0),sold:trophies.reduce((n,p)=>n+p.sold,0),kept:trophies.reduce((n,p)=>n+p.kept,0),passedOn:trophies.reduce((n,p)=>n+p.passedOn,0),attempts,winningAttempts:wins,winRate:full&&attempts?wins/attempts:null,attemptCoverage:full?'complete':'partial',months:[...months].sort().slice(-8)};
}
export function achievements(s) {
 const activeArcades=new Set([...s.visits,...s.trophies].map(x=>s.arcades.find(a=>a.id===x.arcadeId)?.venueId??x.arcadeId).filter(x=>x!=null)),years=new Set([...s.visits,...s.trophies].map(x=>new Date(x.at).getFullYear()));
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

// Additive V3 helpers: earlier piles, explicit play modes and portable friend shelves.
function validDate(value){if(typeof value!=='string'||!Number.isFinite(Date.parse(value)))fail('Invalid date.');return value;}
export function addOpening(state,arcadeId,input){const next=copy(state);next.events.push({id:id(),arcadeId,type:'opening',at:now(),balance:number(input.balance,'opening credits'),value:optionalAmount(input.value,'remaining credit value')});return validateState(next);}
export function saveHistory(state,arcadeId,input){
 const next=copy(state),old=input.historyId?next.events.find(e=>e.id===input.historyId&&e.type==='history'):null;
 if(input.historyId&&!old)fail('Historical batch not found.');if(old&&old.arcadeId!==arcadeId)fail('Keep this batch at its original arcade.');
 const prizes=(input.prizes??[]).map(p=>{const existing=old?.prizes.find(x=>x.id===p.id);return existing?prize({...existing,...p,photo:p.photo??existing.photo},false):prize(p);});
 const row={id:old?.id??id(),type:'history',at:old?.at??now(),arcadeId:arcadeId??null,name:input.name,cardsMin:input.cardsMin,cardsMax:input.cardsMax,paid:input.paid,played:input.played,cashComplete:!!input.cashComplete,spendComplete:!!input.spendComplete,notes:input.notes,tickets:input.tickets??0,prizes};
 if(old)next.events[next.events.indexOf(old)]=row;else next.events.push(row);return validateState(next);
}
export function addFlexiblePlay(state,arcadeId,input){
 if((input.prizes??[]).some(p=>p.reportedCost!==''&&p.reportedCost!=null||p.separatePayment))fail('Use the play payment field once; leave individual prize costs blank for this mode.');if(!['free','cash','tickets'].includes(input.playMode))fail('Choose free, cash or ticket play.');const next=copy(state);
 next.events.push({id:id(),at:now(),type:'play',...contextFields(state,arcadeId,input),playMode:input.playMode,paid:input.playMode==='cash'?number(input.cashPaid,'cash paid for this play'):null,redeemedTickets:input.playMode==='tickets'?whole(input.redeemedTickets,'Redeemed tickets',true):0,prizes:(input.prizes??[]).map(p=>prize({...p,reportedCost:null,separatePayment:false}))});return validateState(next);
}
export function makeShelfSnapshot(state,input={}){
 const s=summarize(state),selected=new Set(input.prizeIds??[]);if(!selected.size)fail('Choose at least one prize to share.');
 return validateShelfSnapshot({format:'ola-arcade-shelf',version:1,name:title(input.name,'An arcade friend'),createdAt:now(),photosIncluded:input.photos===true,prizes:s.trophies.filter(p=>selected.has(p.id)).map(p=>({id:p.id,name:p.name,qty:p.qty,at:p.at,venue:s.arcades.find(a=>a.id===p.arcadeId)?.name??'Arcade',photo:input.photos===true?p.photo:null,gifted:p.gifted,sold:p.sold,passedOn:p.passedOn}))});
}
export function validateShelfSnapshot(v){
 if(!v||v.format!=='ola-arcade-shelf'||v.version!==1||!Array.isArray(v.prizes)||!v.prizes.length||v.prizes.length>500)fail('Choose an Ola Arcade shelf file.');const seen=new Set();
 return {format:'ola-arcade-shelf',version:1,name:title(v.name,'An arcade friend'),createdAt:validDate(v.createdAt),photosIncluded:v.photosIncluded===true,prizes:v.prizes.map(p=>{if(typeof p.id!=='string'||!p.id||seen.has(p.id))fail('Invalid shelf prize IDs.');seen.add(p.id);const row=prize({...p,reportedCost:null,separatePayment:false,history:[],memory:''},false);return {id:row.id,name:row.name,qty:row.qty,at:validDate(p.at),venue:title(p.venue,'Arcade'),photo:v.photosIncluded===true?row.photo:null,gifted:row.gifted,sold:row.sold,passedOn:row.passedOn};})};
}
export function addFriendShelf(state,input){const next=copy(state),snapshot=validateShelfSnapshot(input.snapshot);const friend=input.friendId?next.friends.find(f=>f.id===input.friendId):null;if(input.friendId&&!friend)fail('Friend shelf not found.');if(friend)Object.assign(friend,{name:title(input.name,snapshot.name),snapshot,importedAt:now()});else next.friends.push({id:id(),name:title(input.name,snapshot.name),snapshot,importedAt:now()});return validateState(next);}
export function removeFriendShelf(state,friendId){const next=copy(state);next.friends=next.friends.filter(f=>f.id!==friendId);return validateState(next);}
export function patterns(s,filter={}){const r=selectStatistics(s,filter),result=[];if(r.freePrizes)result.push({title:'Found a little free fun',text:`${r.freePrizes} prizes from ${r.freePlays} explicitly free play records. No payment has been inferred.`});if(r.historyPartial||r.cashPartial)result.push({title:'Your past can stay approximate',text:'Earlier totals are incomplete. Keep adding memories; start exact tracking from a known balance without inventing old spending.'});const groups=new Map();for(const e of r.activities){if(!e.machine||e.cost==null||e.type==='history')continue;const key=JSON.stringify([e.arcadeId,e.machine,e.playMode??'credits']);const g=groups.get(key)??{name:e.machine,total:0,n:0};g.total+=e.cost;g.n++;groups.set(key,g);}for(const g of groups.values())if(g.n>=3)result.push({title:g.name,text:`${g.n} priced play records average $${(g.total/g.n).toFixed(2)} per recorded entry. Entry sizes may differ; this is not a prediction of winning.`,financial:true});if(!result.length)result.push({title:'Your pace. Your level of detail.',text:'Log only wins, or add games, tickets and visits. Patterns appear only when your records support them; a machine is never “due” for a win.'});return result.slice(0,4);}
