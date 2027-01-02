// Editorial chapters move the existing buttons; photo IDs, viewer order and click handlers stay intact.
export function validateMoments(groups, photoIds) {
  if (!Array.isArray(groups) || groups.length < 2 || !Array.isArray(photoIds)) return null;
  const ids = [];
  for (const group of groups) {
    if (!group || typeof group.title !== 'string' || !group.title.trim() || group.title.length > 90 || !Array.isArray(group.photoIds) || !group.photoIds.length) return null;
    if (!group.photoIds.every(id => typeof id === 'string' && /^[a-z0-9-]+$/.test(id))) return null;
    ids.push(...group.photoIds);
  }
  if (new Set(ids).size !== ids.length || ids.length !== photoIds.length || ids.some((id, i) => id !== photoIds[i])) return null;
  return groups;
}
export function mountMoments(doc, groups) {
  const host = doc.querySelector('ola-gallery[brand="polaroid"]');
  const grid = host?.querySelector('.og-grid');
  if (!grid || grid.dataset.momentsMounted) return false;
  const buttons = [...grid.children];
  const ids = buttons.map(button => button.dataset.photo);
  if (!buttons.every(button => button.tagName === 'BUTTON') || !validateMoments(groups, ids)) return false;
  const fragment = doc.createDocumentFragment(); let position = 0;
  groups.forEach((group, i) => {
    const section = doc.createElement('section'), heading = doc.createElement('h3'), frames = doc.createElement('div');
    section.className = 'opw-moment'; heading.id = 'opw-moment-' + (i + 1); heading.textContent = group.title;
    section.setAttribute('aria-labelledby', heading.id); frames.className = 'opw-moment-grid';
    group.photoIds.forEach(() => frames.append(buttons[position++])); section.append(heading, frames); fragment.append(section);
  });
  grid.replaceChildren(fragment); grid.dataset.momentsMounted = 'true'; grid.classList.add('opw-moments'); return true;
}
async function start() {
  const eventsURL = new URL('./', import.meta.url);
  if (!location.pathname.startsWith(eventsURL.pathname)) return;
  const parts = location.pathname.slice(eventsURL.pathname.length).split('/').filter(Boolean);
  if (parts.length !== 1 && !(parts.length === 2 && parts[1] === 'index.html')) return;
  try {
    const response = await fetch(new URL('gallery-moments.json?v=event58', eventsURL)); if (!response.ok) return;
    const data = await response.json(), groups = data.events?.[parts[0]]; if (!groups) return;
    const observer = new MutationObserver(() => { if (mountMoments(document, groups)) observer.disconnect(); });
    const watch = () => { observer.observe(document.querySelector('main') || document.body, {childList:true, subtree:true}); if (mountMoments(document, groups)) observer.disconnect(); };
    watch(); window.addEventListener('pagehide', () => observer.disconnect());
    window.addEventListener('pageshow', event => { if (event.persisted && !document.querySelector('[data-moments-mounted]')) watch(); });
  } catch { /* Keep the complete original grid when an editorial enhancement is unavailable. */ }
}
if (typeof document !== 'undefined') start();
