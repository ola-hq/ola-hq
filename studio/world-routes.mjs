export function resolveRoute(hash = '') {
  const id = hash.replace(/^#/, '');
  const world = id === 'threshold' ? 'threshold' : ['playground', 'experiments'].includes(id) ? 'playground' : 'practice';
  return { world, target: ['work', 'about', 'experiments'].includes(id) ? id : world };
}

export function installRoutes(win, doc) {
  const worlds = [...doc.querySelectorAll('[data-world]')];
  let frame = 0;
  let disposed = false;
  const cancel = () => { if (frame) win.cancelAnimationFrame(frame); frame = 0; };
  const sync = (focus = false) => {
    cancel();
    const route = resolveRoute(win.location.hash);
    for (const world of worlds) world.hidden = world.id !== route.world;
    doc.documentElement.classList.add('routes-ready');
    doc.querySelector('.skip')?.setAttribute('href', `#${route.world}`);
    doc.title = `${({practice:'The Practice',threshold:'The Threshold',playground:'The Playground'})[route.world]} · Between Worlds · OLA Labs`;
    if (focus) frame = win.requestAnimationFrame(() => {
      frame = 0;
      if (disposed) return;
      const target = doc.getElementById(route.target);
      const heading = target?.querySelector('h1, h2');
      target?.scrollIntoView({ block: 'start', behavior: 'instant' });
      heading?.focus({ preventScroll: true });
    });
  };
  const changed = () => sync(true);
  const resumed = (event) => { if (event.persisted) sync(false); };
  win.addEventListener('hashchange', changed);
  win.addEventListener('pagehide', cancel);
  win.addEventListener('pageshow', resumed);
  sync(Boolean(win.location.hash));
  return () => {
    disposed = true;
    cancel();
    win.removeEventListener('hashchange', changed);
    win.removeEventListener('pagehide', cancel);
    win.removeEventListener('pageshow', resumed);
  };
}
if (typeof document !== 'undefined') installRoutes(window, document);
