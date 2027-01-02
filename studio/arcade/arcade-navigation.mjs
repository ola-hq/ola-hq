// UI return state only. Never read/write the journal database or game saves.
const VIEWS = new Set(['play', 'shelf', 'stats', 'yearbook']);
const ENTRIES = new Set(['games-tab', 'games-preview']);
const MAX_AGE = 2 * 60 * 60 * 1000;
export const RETURN_KEY = 'ola.arcade.journal-return.v1';
export function returnKey(scope) { return `${RETURN_KEY}:${scope}`; }
export function makeReturnState({view, entry, scrollY, now, scope}) {
  if (!VIEWS.has(view) || !ENTRIES.has(entry) || !Number.isFinite(now) || now < 0 ||
      !Number.isFinite(scrollY) || scrollY < 0 || typeof scope !== 'string' ||
      !/^\/(?:[^/?#]+\/)*(?:lab|studio)\/arcade\/$/.test(scope)) return null;
  return {version: 1, scope, view, entry, scrollY: Math.min(1000000, Math.round(scrollY)), at: now};
}
export function validateReturnState(value, {scope, now}) {
  if (!value || Object.getPrototypeOf(value) !== Object.prototype || value.version !== 1 ||
      Object.keys(value).sort().join(',') !== 'at,entry,scope,scrollY,version,view' ||
      value.scope !== scope || !Number.isFinite(now) || now < value.at || now - value.at > MAX_AGE)
    return null;
  const clean = makeReturnState({...value, now: value.at});
  return clean && clean.scrollY === value.scrollY ? clean : null;
}
export function saveReturnState(storage, input) {
  const value = makeReturnState(input);
  if (!value) return false;
  try { storage.setItem(returnKey(input.scope), JSON.stringify(value)); return true; }
  catch { return false; } // Blocked/quota-limited session storage never prevents navigation.
}
export function takeReturnState(storage, {scope, now, returning}) {
  try {
    const raw = storage.getItem(returnKey(scope));
    storage.removeItem(returnKey(scope)); // One departure, one restoration; direct visits discard it.
    if (!returning || !raw || raw.length > 512) return null;
    return validateReturnState(JSON.parse(raw), {scope, now});
  } catch { return null; }
}
export function isReturnJourney({navigationType, referrer, origin, scope}) {
  if (navigationType === 'back_forward') return true;
  if (!referrer) return false;
  try {
    const from = new URL(referrer), base = new URL(scope, origin);
    const destinations = ['../../lab/games/', '../../lab/wave-relay/', '../../lab/flight/']
      .map(path => new URL(path, base).pathname);
    return from.origin === base.origin && destinations.some(path =>
      from.pathname === path || from.pathname === `${path}index.html`);
  } catch { return false; }
}
export function trackerStatus({loaded, offlineReady}) {
  if (!loaded) return 'Storage unavailable · No changes saved';
  return `${offlineReady ? 'Tracker ready offline' : 'Tracker saved in this browser · Offline setup not confirmed'} · Games need internet · Back up in My data`;
}
