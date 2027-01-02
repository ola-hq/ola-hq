export const filters = Object.freeze(['all', 'experience', 'developing']);

export function filterFrom(search) {
  const value = new URLSearchParams(search).get('show');
  return filters.includes(value) ? value : 'all';
}

export function filterURL(href, filter) {
  if (!filters.includes(filter)) throw new TypeError('Unknown experiment filter');
  const url = new URL(href);
  if (filter === 'all') url.searchParams.delete('show');
  else url.searchParams.set('show', filter);
  return url.pathname + url.search + url.hash;
}

export function installHub(win, doc) {
  const toolbar = doc.querySelector('[data-filters]');
  const status = doc.getElementById('experiment-status');
  if (!toolbar || !status) return () => {};
  const buttons = [...toolbar.querySelectorAll('[data-filter]')];
  const cards = [...doc.querySelectorAll('[data-experiment]')];
  const sync = () => {
    const active = filterFrom(win.location.search);
    let count = 0;
    for (const card of cards) {
      card.hidden = active !== 'all' && card.dataset.experiment !== active;
      if (!card.hidden) count++;
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.filter === active));
    status.textContent = `${count} ${count === 1 ? 'experiment' : 'experiments'} shown.`;
  };
  const handlers = buttons.map(button => {
    const click = () => {
      const next = button.dataset.filter;
      if (!filters.includes(next) || next === filterFrom(win.location.search)) return;
      win.history.pushState(null, '', filterURL(win.location.href, next));
      sync();
    };
    button.addEventListener('click', click);
    return [button, click];
  });
  toolbar.hidden = false;
  win.addEventListener('popstate', sync);
  sync();
  return () => {
    win.removeEventListener('popstate', sync);
    for (const [button, handler] of handlers) button.removeEventListener('click', handler);
    toolbar.hidden = true;
    for (const card of cards) card.hidden = false;
    status.textContent = '';
  };
}

if (typeof document !== 'undefined') installHub(window, document);
