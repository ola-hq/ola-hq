export const VERSION = 1;
export const freshState = () => ({ version: VERSION, arcades: [], events: [] });
const copy = value => JSON.parse(JSON.stringify(value));
const epsilon = 1e-7;
const clean = n => Math.abs(n) < epsilon ? 0 : n;
const id = () => globalThis.crypto.randomUUID();
const now = () => new Date().toISOString();
const fail = message => { throw new Error(message); };
function number(value, label, positive = false) {
  if (value === '' || value == null || !['number', 'string'].includes(typeof value) || typeof value === 'string' && !value.trim() || !Number.isFinite(Number(value)) || Number(value) < 0 || (positive && Number(value) === 0)) fail(`Enter ${positive ? 'a positive' : 'a valid'} ${label}.`);
  return Number(value);
}
function tickets(value) {
  const n = value === '' || value == null ? 0 : number(value, 'tickets earned');
  if (!Number.isSafeInteger(n)) fail('Tickets must be a whole number.');
  return n;
}
function title(value, fallback) { return String(value || fallback || '').trim().slice(0, 160); }
function recordEarlierPlay(state, arcadeId, balance) {
  const card = summarize(state).arcades.find(a => a.id === arcadeId);
  if (!card) fail('Choose an arcade first.');
  if (card.activeVisitId) fail('Finish the current visit at this arcade first.');
  balance = number(balance, 'starting balance');
  if (balance > card.balance + epsilon) fail('Your starting balance is higher than the recorded card balance. Add the missing refill first.');
  if (Math.abs(balance - card.balance) <= epsilon) return;
  const visitId = id(), at = now();
  state.events.push({ id: visitId, arcadeId, type: 'start', at, name: 'Earlier play · balance catch-up', budget: null });
  state.events.push({ id: id(), arcadeId, type: 'checkpoint', visitId, at, kind: 'checkpoint', balance, baselineRate: card.baselineRate, note: 'Play before this starting balance was recorded. Prizes and tickets have not been entered.', tickets: 0, prizes: [], close: true });
}
export function summarize(state) {
  const cards = new Map(state.arcades.map(a => [a.id, { ...a, balance: 0, value: 0, paid: 0, played: 0, spentCredits: 0, tickets: 0, prizeCount: 0, activeVisitId: null }]));
  const visits = new Map(), entries = [], trophies = [];
  for (const e of state.events) {
    const card = cards.get(e.arcadeId);
    if (!card) fail('An entry refers to an arcade that is missing.');
    if (e.type === 'load') {
      card.balance += e.credits; card.value += e.paid; card.paid += e.paid;
      if (card.activeVisitId) { const v = visits.get(card.activeVisitId); v.addedCredits += e.credits; v.paid += e.paid; }
    } else if (e.type === 'start') {
      if (card.activeVisitId) fail('Finish the current visit at this arcade first.');
      card.activeVisitId = e.id;
      visits.set(e.id, { id: e.id, arcadeId: e.arcadeId, name: e.name, at: e.at, endedAt: null, budget: e.budget, startBalance: card.balance, endBalance: card.balance, cost: 0, baselineCost: 0, creditsSpent: 0, addedCredits: 0, paid: 0, tickets: 0, prizeCount: 0, pendingCost: 0, pendingCredits: 0, lastWinAt: e.at });
    } else if (e.type === 'checkpoint') {
      const visit = visits.get(e.visitId);
      if (!visit || card.activeVisitId !== visit.id) fail('This entry needs an open visit at the same arcade.');
      if (e.balance > card.balance + epsilon) fail('The balance is higher than your last entry. Add a refill first.');
      const credits = clean(card.balance - e.balance), cost = credits * (card.balance ? card.value / card.balance : 0);
      const baselineCost = e.baselineRate == null ? null : credits * e.baselineRate;
      card.balance = e.balance; card.value = clean(card.value - cost); card.played += cost; card.spentCredits += credits; card.tickets += e.tickets;
      visit.cost += cost; visit.creditsSpent += credits; visit.endBalance = e.balance; visit.tickets += e.tickets; visit.pendingCost += cost; visit.pendingCredits += credits;
      if (baselineCost != null) visit.baselineCost += baselineCost;
      const qty = e.prizes.reduce((sum, prize) => sum + prize.qty, 0);
      const entry = { ...e, credits, cost, baselineCost, prizeCount: qty };
      entries.push(entry);
      if (qty) {
        for (const prize of e.prizes) trophies.push({ ...prize, arcadeId: e.arcadeId, visitId: visit.id, entryId: e.id, at: e.at, cost: visit.pendingCost / qty, totalCost: visit.pendingCost * prize.qty / qty, intervalCost: visit.pendingCost, intervalCredits: visit.pendingCredits, intervalStart: visit.lastWinAt, allocation: qty > 1 ? 'Shared average' : 'Since last win', batchCount: qty });
        visit.prizeCount += qty; card.prizeCount += qty; visit.pendingCost = 0; visit.pendingCredits = 0; visit.lastWinAt = e.at;
      }
      if (e.close) { visit.endedAt = e.at; card.activeVisitId = null; }
    } else fail('Unknown log entry.');
  }
  const arcades = [...cards.values()].map(c => ({ ...c, rate: c.balance ? c.value / c.balance : null }));
  const totals = arcades.reduce((t, a) => ({ paid: t.paid + a.paid, played: t.played + a.played, remaining: t.remaining + a.value, prizeCount: t.prizeCount + a.prizeCount, tickets: t.tickets + a.tickets }), { paid: 0, played: 0, remaining: 0, prizeCount: 0, tickets: 0 });
  return { arcades, visits: [...visits.values()], entries, trophies, totals };
}
export function addArcade(state, input) {
  const next = copy(state), name = title(input.name);
  if (!name) fail('Give this arcade a name.');
  const paid = number(input.paid, 'dollar amount'), credits = number(input.credits, 'credit amount', true);
  const baselineRate = input.baselinePaid === '' || input.baselinePaid == null ? null : number(input.baselinePaid, 'basic offer price') / number(input.baselineCredits, 'basic offer credits', true);
  const arcadeId = id(); next.arcades.push({ id: arcadeId, name, baselineRate });
  next.events.push({ id: id(), arcadeId, type: 'load', at: now(), paid, credits });
  if (input.currentBalance !== '' && input.currentBalance != null) recordEarlierPlay(next, arcadeId, input.currentBalance);
  return { state: next, arcadeId };
}
export function addLoad(state, arcadeId, input) {
  if (!state.arcades.some(a => a.id === arcadeId)) fail('Choose an arcade first.');
  const next = copy(state); next.events.push({ id: id(), arcadeId, type: 'load', at: now(), paid: number(input.paid, 'dollar amount'), credits: number(input.credits, 'credit amount', true) });
  summarize(next); return next;
}
export function startVisit(state, arcadeId, input = {}) {
  const next = copy(state), budget = input.budget === '' || input.budget == null ? null : number(input.budget, 'visit budget');
  if (input.startingBalance !== '' && input.startingBalance != null) recordEarlierPlay(next, arcadeId, input.startingBalance);
  next.events.push({ id: id(), arcadeId, type: 'start', at: now(), name: title(input.name, 'Arcade day'), budget });
  summarize(next); return next;
}
export function addCheckpoint(state, arcadeId, input) {
  const summary = summarize(state), card = summary.arcades.find(a => a.id === arcadeId);
  if (!card?.activeVisitId) fail('Start a visit first.');
  let balance = number(input.amount, input.mode === 'spent' ? 'credits spent' : 'remaining balance');
  if (input.mode === 'spent') balance = clean(card.balance - balance);
  if (balance < -epsilon) fail('That is more credits than you have on the card.');
  balance = Math.max(0, balance);
  const prizes = (input.prizes || []).map(prize => {
    const qty = number(prize.qty, 'prize quantity', true);
    if (!Number.isSafeInteger(qty)) fail('Prize quantity must be a whole number.');
    return { id: id(), name: title(prize.name, 'Arcade treasure'), qty, photo: prize.photo || null };
  });
  const next = copy(state); next.events.push({ id: id(), type: 'checkpoint', arcadeId, visitId: card.activeVisitId, at: now(), kind: ['game', 'win', 'checkpoint', 'visit', 'card'].includes(input.kind) ? input.kind : 'checkpoint', balance, baselineRate: card.baselineRate, note: title(input.note), tickets: tickets(input.tickets), prizes, close: Boolean(input.close) });
  summarize(next); return next;
}
export function updateArcade(state, arcadeId, input) {
  const next = copy(state), card = next.arcades.find(a => a.id === arcadeId);
  if (!card) fail('Arcade not found.');
  if (!title(input.name)) fail('Give this arcade a name.');
  card.name = title(input.name);
  card.baselineRate = input.baselinePaid === '' || input.baselinePaid == null ? null : number(input.baselinePaid, 'basic offer price') / number(input.baselineCredits, 'basic offer credits', true);
  return next;
}
export function updatePrize(state, prizeId, input) {
  const next = copy(state), entry = next.events.find(e => e.prizes?.some(p => p.id === prizeId));
  const prize = entry?.prizes.find(p => p.id === prizeId);
  if (!prize) fail('That prize could not be found.');
  if (!title(input.name)) fail('Give this prize a name.');
  const qty = number(input.qty, 'prize quantity', true);
  if (!Number.isSafeInteger(qty)) fail('Prize quantity must be a whole number.');
  prize.name = title(input.name); prize.qty = qty;
  if (input.photo !== undefined) prize.photo = input.photo;
  return validateState(next);
}
export function undoLast(state, arcadeId) {
  const next = copy(state), index = next.events.findLastIndex(e => e.arcadeId === arcadeId);
  if (index < 0) fail('There is nothing to undo.');
  if (!next.events.slice(0, index).some(e => e.arcadeId === arcadeId)) fail('The opening load cannot be removed. You can edit the arcade name or restore a backup.');
  next.events.splice(index, 1); summarize(next); return next;
}
export function validateState(value) {
  if (!value || value.version !== VERSION || !Array.isArray(value.arcades) || !Array.isArray(value.events)) fail('This is not an Ola Arcade backup.');
  if (value.arcades.length > 200 || value.events.length > 100000) fail('This backup is too large.');
  const ids = new Set();
  const unique = value => { if (typeof value !== 'string' || !value || ids.has(value)) fail('The backup has a missing or duplicate ID.'); ids.add(value); return value; };
  const state = { version: VERSION, arcades: value.arcades.map(a => ({ id: unique(a.id), name: title(a.name) || 'Arcade', baselineRate: a.baselineRate == null ? null : number(a.baselineRate, 'baseline rate') })), events: [] };
  for (const e of value.events) {
    const base = { id: unique(e.id), arcadeId: e.arcadeId, type: e.type, at: e.at };
    if (typeof e.at !== 'string' || !Number.isFinite(Date.parse(e.at))) fail('An entry has an invalid date.');
    if (e.type === 'load') state.events.push({ ...base, paid: number(e.paid, 'load price'), credits: number(e.credits, 'load credits', true) });
    else if (e.type === 'start') state.events.push({ ...base, name: title(e.name, 'Arcade day'), budget: e.budget == null ? null : number(e.budget, 'budget') });
    else if (e.type === 'checkpoint') {
      if (!Array.isArray(e.prizes) || e.prizes.length > 200) fail('Invalid prize list.');
      const prizes = e.prizes.map(p => {
        const qty = number(p.qty, 'prize quantity', true); if (!Number.isSafeInteger(qty)) fail('Prize quantities must be whole numbers.');
        if (p.photo && (typeof p.photo !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.photo) || p.photo.length > 4000000)) fail('Invalid prize photo.');
        return { id: unique(p.id), name: title(p.name, 'Arcade treasure'), qty, photo: p.photo || null };
      });
      state.events.push({ ...base, visitId: e.visitId, kind: ['game', 'win', 'checkpoint', 'visit', 'card'].includes(e.kind) ? e.kind : 'checkpoint', balance: number(e.balance, 'balance'), baselineRate: e.baselineRate == null ? null : number(e.baselineRate, 'baseline rate'), tickets: tickets(e.tickets), note: title(e.note), close: Boolean(e.close), prizes });
    } else fail('Unknown entry in backup.');
  }
  summarize(state); return state;
}
