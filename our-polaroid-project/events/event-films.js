// Polaroid event entrances share the public film files; originals and photo membership stay separate.
export function resolveEventFilm(entry, libraryURL) {
  if (!entry || typeof entry.title !== 'string' || !entry.title.trim() || typeof entry.slug !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(entry.slug)) return null;
  const library = new URL(libraryURL);
  const weddingBase = 'https://loda-wedding-media.jonathanmlizardi.workers.dev/events/la-ola-de-amor-2026/film/la-ola-de-amor-wedding-film-guest-safe-review-v1';
  const resolve = (value, extension) => {
    if (typeof value !== 'string') return null;
    const target = new URL(value, library);
    const folder = new URL('media/', library);
    const filename = target.pathname.slice(folder.pathname.length);
    if (target.origin !== folder.origin || !target.pathname.startsWith(folder.pathname) || !new RegExp('^[a-z0-9][a-z0-9-]*\\.' + extension + '$').test(filename)) return null;
    if (target.username || target.password || target.hash || !/^(?:\?v=[a-zA-Z0-9-]+)?$/.test(target.search)) return null;
    return target.href;
  };
  try {
    if (entry.slug === 'la-ola-de-amor-2026' && entry.src === weddingBase + '.mp4' && entry.poster === weddingBase + '-poster.jpg') {
      return {title: entry.title, src: entry.src, poster: entry.poster, library: new URL('../../la-ola-de-amor/behind-the-wave/', library).href, libraryLabel: 'More from this world', relocatedExistingFilm: true};
    }
    const src = resolve(entry.src, 'mp4'), poster = resolve(entry.poster, 'jpg');
    return src && poster ? {title: entry.title, src, poster, webEdit: entry.webEdit === true, library: library.href + '#' + encodeURIComponent(entry.slug)} : null;
  } catch { return null; }
}

export function createFilmPlayer(doc, film, cover = false) {
  const figure = doc.createElement('figure');
  figure.className = 'opw-event-film' + (cover ? ' opw-event-film-cover' : '');
  const video = doc.createElement('video');
  video.controls = true; video.playsInline = true; video.preload = 'none';
  video.width = 720; video.height = 1280; video.poster = film.poster;
  video.setAttribute('aria-label', film.title + ' event film');
  const source = doc.createElement('source'); source.src = film.src; source.type = 'video/mp4';
  video.append(source);
  const fallback = doc.createElement('a'); fallback.href = film.src; fallback.textContent = 'Open the film';
  video.append(fallback);
  const caption = doc.createElement('figcaption');
  caption.textContent = film.webEdit ? 'Selected web edit. Press play.' : cover ? 'A photograph that moves. Press play.' : 'Stay for one more frame.';
  figure.append(video, caption);
  return figure;
}

export function bindFilmPlayback(doc, win) {
  const pause = except => doc.querySelectorAll('video').forEach(video => { if (video !== except) video.pause(); });
  const onPlay = event => { if (event.target?.tagName === 'VIDEO') pause(event.target); };
  const onHide = () => pause();
  // Window capture runs before the curated album's document capture handler stops propagation.
  const onPhotoEntry = event => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.target?.closest?.('ola-gallery[brand="polaroid"] [data-photo], a[data-photo][data-group]')) pause();
  };
  const onHash = () => { if (win.location?.hash && win.location.hash !== '#photographs') pause(); };
  const onVisibility = () => { if (doc.hidden) pause(); };
  doc.addEventListener('play', onPlay, true);
  doc.addEventListener('visibilitychange', onVisibility);
  win.addEventListener('pagehide', onHide); win.addEventListener('hashchange', onHash); win.addEventListener('click', onPhotoEntry, true);
  return () => {
    pause(); doc.removeEventListener('play', onPlay, true);
    doc.removeEventListener('visibilitychange', onVisibility); win.removeEventListener('pagehide', onHide); win.removeEventListener('hashchange', onHash); win.removeEventListener('click', onPhotoEntry, true);
  };
}

export function mountEventFilm(doc, film) {
  const host = doc.querySelector('ola-gallery[brand="polaroid"]') || doc.querySelector('main');
  const cover = host?.querySelector('.og-cover-stack, .album-cover');
  if (!host || !cover || host.dataset.eventFilmMounted) return false;
  const oldCover = cover.querySelector('figure:last-child, .cover-image:last-child');
  if (!oldCover) return false;
  const top = createFilmPlayer(doc, film, true);
  oldCover.replaceWith(top); cover.removeAttribute('aria-hidden');
  cover.classList.add('opw-cover-with-film');
  host.dataset.eventFilmMounted = 'true';
  if (film.relocatedExistingFilm) {
    const previous = host.querySelector('.opw-love-world .opw-film');
    if (previous) { previous.closest('.opw-love-world').classList.add('opw-love-world--film-at-entrance'); previous.remove(); }
  }
  doc.querySelectorAll('p.event-film-link').forEach(link => link.remove());
  const reprise = doc.createElement('section'); reprise.className = 'opw-event-film-reprise';
  reprise.setAttribute('aria-labelledby', 'opw-event-film-title');
  const copy = doc.createElement('div'), eyebrow = doc.createElement('p'), heading = doc.createElement('h2'), text = doc.createElement('p'), link = doc.createElement('a');
  eyebrow.className = 'og-eyebrow'; eyebrow.textContent = 'THE MEMORY, IN MOTION';
  heading.id = 'opw-event-film-title'; heading.textContent = 'Come back for a little while.';
  text.textContent = film.webEdit ? 'A new web edit from the photographs in this collection, with a little of the original soundtrack.' : 'The same people. The same feeling. Press play and let the photographs take you back.';
  link.href = film.library; link.textContent = film.libraryLabel || 'Find this film in the collection';
  copy.append(eyebrow, heading, text, link); reprise.append(copy, createFilmPlayer(doc, film));
  const end = host.querySelector('.og-related, dialog');
  if (end) end.before(reprise); else host.append(reprise);
  return true;
}

async function start() {
  const moduleURL = new URL(import.meta.url), eventsURL = new URL('./', moduleURL);
  if (!location.pathname.startsWith(eventsURL.pathname)) return;
  const segments = location.pathname.slice(eventsURL.pathname.length).split('/').filter(Boolean);
  if (segments.length !== 1 && !(segments.length === 2 && segments[1] === 'index.html')) return;
  try {
    const response = await fetch(new URL('event-films.json?v=voyage63', eventsURL));
    if (!response.ok) return;
    const registry = await response.json();
    const film = resolveEventFilm(registry.events?.[segments[0]], new URL('../films/', eventsURL));
    if (!film) return;
    bindFilmPlayback(document, window);
    let observer;
    const mount = () => { if (mountEventFilm(document, film)) observer?.disconnect(); };
    observer = new MutationObserver(mount);
    observer.observe(document.querySelector('main') || document.body, {childList: true, subtree: true});
    mount();
    window.addEventListener('pagehide', () => observer.disconnect());
    window.addEventListener('pageshow', event => {
      if (event.persisted && !document.querySelector('[data-event-film-mounted]')) {
        observer.observe(document.querySelector('main') || document.body, {childList: true, subtree: true});
        mount();
      }
    });
  } catch { /* A film enhancement must never prevent the photographs or downloads from loading. */ }
}
if (typeof document !== 'undefined') start();
