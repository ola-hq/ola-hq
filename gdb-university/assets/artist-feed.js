(() => {
  const root = document.querySelector('[data-artist-feed]');
  if (!root) return;
  const grid = root.querySelector('.artist-feed-grid');
  const count = root.querySelector('.artist-feed-count');
  const search = root.querySelector('input');
  const more = root.querySelector('.artist-feed-more');
  const filters = [...root.querySelectorAll('[data-feed-filter]')];
  const dialog = document.querySelector('.artist-feed-player');
  const screen = dialog.querySelector('.artist-feed-screen');
  const title = dialog.querySelector('h3');
  const original = dialog.querySelector('.artist-feed-player-original');
  let catalog = [], platform = 'all', limit = 12, opener = null;
  const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const node = (tag, cls, text) => {
    const element = document.createElement(tag);
    if (cls) element.className = cls;
    if (text) element.textContent = text;
    return element;
  };
  function stop() { screen.replaceChildren(); }
  function play(item, button) {
    stop(); opener = button;
    document.querySelectorAll('video,audio').forEach(media => media.pause());
    title.textContent = item.title; original.href = item.source;
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${item.id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    frame.title = `AYYBO · ${item.title}`;
    frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    frame.allowFullscreen = true; screen.append(frame); dialog.showModal();
  }
  function card(item) {
    const article = node('article', 'artist-feed-card');
    const youtube = item.platform === 'youtube';
    const cover = node(youtube ? 'button' : 'a', 'artist-feed-cover');
    if (youtube) {
      cover.type = 'button'; cover.setAttribute('aria-label', `Play Short: ${item.title}`);
      cover.addEventListener('click', () => play(item, cover));
    } else {
      cover.href = item.source; cover.target = '_blank'; cover.rel = 'noopener noreferrer';
      cover.setAttribute('aria-label', `Watch AYYBO’s Reel: ${item.title}`);
    }
    const image = node('img'); image.src = item.thumbnail; image.alt = '';
    image.loading = 'lazy'; image.width = 360; image.height = 640;
    cover.append(image, node('span', '', youtube ? 'PLAY SHORT' : 'WATCH REEL'));
    const source = node('a', 'artist-feed-original', youtube ? 'Original on YouTube' : 'Original on Instagram');
    source.href = item.source; source.target = '_blank'; source.rel = 'noopener noreferrer';
    const date = new Intl.DateTimeFormat('en', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(`${item.published}T12:00:00Z`));
    article.append(cover, node('small', '', `${youtube ? 'YouTube Short' : 'Instagram Reel'} · ${date}`), node('h3', '', item.title), source);
    return article;
  }
  function render() {
    const terms = fold(search.value).split(/\s+/).filter(Boolean);
    const rows = catalog.filter(item => (platform === 'all' || item.platform === platform) && terms.every(term => fold(`${item.title} ${item.published}`).includes(term)));
    grid.replaceChildren(...rows.slice(0, limit).map(card));
    if (!rows.length) grid.append(node('p', 'artist-feed-empty', 'No clips match that search. Try a track, a place, or a year.'));
    count.textContent = `${rows.length} ${rows.length === 1 ? 'clip' : 'clips'} · Showing ${Math.min(limit, rows.length)}`;
    more.hidden = limit >= rows.length;
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.feedFilter === platform)));
  }
  search.addEventListener('input', () => { limit = 12; render(); });
  filters.forEach(button => button.addEventListener('click', () => { platform = button.dataset.feedFilter; limit = 12; render(); }));
  more.addEventListener('click', () => { limit += 12; render(); });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { stop(); if (opener?.isConnected) opener.focus(); });
  dialog.addEventListener('cancel', stop);
  dialog.addEventListener('click', event => { if (event.target === dialog) { const r=dialog.getBoundingClientRect(); if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close(); } });
  window.addEventListener('pagehide', () => { stop(); if(dialog.open)dialog.close(); });
  fetch(root.dataset.catalog, {credentials:'omit'}).then(response => {
    if (!response.ok) throw new Error('Catalog unavailable');
    return response.json();
  }).then(data => {
    catalog = data.items.filter(item => /^[\w-]+$/.test(item.id) && /^\d{4}-\d{2}-\d{2}$/.test(item.published) && typeof item.title === 'string' && item.thumbnail === `assets/artist-feed/${item.platform === 'youtube' ? 'yt' : 'ig'}-${item.id}.jpg` && (item.platform === 'youtube' ? item.source === `https://www.youtube.com/shorts/${item.id}` : item.platform === 'instagram' && item.source === `https://www.instagram.com/reel/${item.id}/`));
    search.disabled = false; filters.forEach(button => button.disabled = false); render();
  }).catch(() => { count.textContent = 'The clip archive couldn’t load. You can still browse AYYBO’s original feeds below.'; more.hidden = true; });
})();
