'use strict';
/*
 * OLA HQ App Prototype 01: additive, public-world-only launcher.
 * No root service worker and no writes to the Festival Guide.
 * The header OLA HQ link returns to the website; contextual "Up" follows hierarchy.
 */
const ROOT = new URL('../', location.href);
const worlds = {
  hq: { name: 'OLA HQ', path: '', parent: null },
  'la-ola': { name: 'La Ola de Amor', path: 'la-ola-de-amor/', parent: null },
  wave26: { name: 'Wave26', path: 'wave-26.html', parent: null },
  polaroid: { name: 'Our Polaroid Wave', path: 'our-polaroid-wave/', parent: null },
  blockbuster: { name: 'La Ola Cinema Club', path: 'la-ola-cinema-club/', parent: null },
  fpl: { name: 'LA OLA FC', path: 'fpl-wave.html', parent: null },
  collectibles: { name: 'OLA Collectibles', path: 'collectibles/', parent: null },
  worlds: { name: 'OLA WORLDS · Beta', path: 'worlds-beta/', parent: null },
  simulation: { name: 'Simulation Wave', path: 'simulation-wave/', parent: null },
  gdb: { name: 'GDB Wave', path: 'gdb-university/', parent: null },
  arsenal: { name: 'Arsenal Wave', path: 'arsenal-wave.html', parent: 'fpl' },
  'wu-wei': { name: 'Wu Wei Wave', path: 'wu-wei-wave.html', parent: null },
  willpwr: { name: 'Willpwr Wave', path: 'willpwr-wave.html', parent: null },
  offbrand: { name: 'Offbrand Wave', path: 'offbrand-wave.html', parent: null },
  capybara: { name: 'Capybara Wave', path: 'capybara-wave.html', parent: null },
  arcade: { name: 'OLA Arcade', path: 'lab/games/', parent: null },
  labs: { name: 'OLA Labs Beta', path: 'lab/', parent: null },
  'what-wave': { name: "What's Your Wave?", path: 'what-wave.html', parent: null }
};
const rootPath = ROOT.pathname;
const universe = document.querySelector('#universe');
const experience = document.querySelector('#experience');
const frame = document.querySelector('#world-frame');
const up = document.querySelector('#up');
const upLabel = document.querySelector('#up-label');
const label = document.querySelector('#world-label');
const openAlone = document.querySelector('#open-alone');
const heroWorldJump = document.querySelector('#hero-world-jump');
let current = null;
let deferredInstall = null;
let frameNavBridge = null;
function bindFrameChrome(){frameNavBridge?.destroy();frameNavBridge=null;if(!current||experience.hidden||!['fpl','polaroid','wave26','la-ola','collectibles','wu-wei','willpwr','offbrand','capybara'].includes(current.world))return;try{const doc=frame.contentDocument,nav=window.OLAAppFrameNavigation;if(nav?.canOwnDocument(doc?.URL,ROOT.href,current.world))frameNavBridge=nav.install(doc,ROOT.href);}catch{}}
let frameTimer = null;
let frameNavigating = false;

const urlFor = key => new URL(worlds[key].path, ROOT);
function isAllowed(href) {
  try {
    const u = new URL(href, ROOT);
    return u.origin === ROOT.origin && u.pathname.startsWith(rootPath) && !u.pathname.startsWith(rootPath + 'app/');
  } catch { return false; }
}
function matchWorld(url) {
  if (!url || !isAllowed(url)) return null;
  const u = new URL(url, ROOT);
  const path = u.pathname.substring(rootPath.length);
  if (path === '' || path === 'index.html') return 'hq';
  if (path === 'wave-26-gifts.html') return 'wave26';
  if (/^la-ola-de-amor\/scan\//.test(path)) return 'la-ola';
  if (/^la-ola-de-amor\//.test(path)) return 'la-ola';
  if (/^la-ola-cinema-club\//.test(path)) return 'blockbuster';
  if (/^blockbuster-wave\//.test(path)) return 'blockbuster';
  if (/^our-polaroid-(?:project|wave)\//.test(path)) return 'polaroid';
  if (/^collectibles\//.test(path)) return 'collectibles';
  if (/^(?:lab|studio)\/(?:games|wave-relay|wave-relay-pocket|flight|homeward)(?:\/|$)/.test(path)) return 'arcade';
  if (/^(?:lab|studio)(?:\/|$)/.test(path)) return 'labs';
  if (/^worlds-beta\//.test(path)) return 'worlds';
  if (/^simulation-wave\//.test(path) || path === 'simulation-wave.html') return 'simulation';
  if (/^gdb-university\//.test(path) || path === 'gdb-wave.html') return 'gdb';
  if (path.startsWith('arsenal')) return 'arsenal';
  for (const [key, item] of Object.entries(worlds)) {
    if (path === item.path || path === item.path.replace(/\/$/, '')) return key;
  }
  if (path.includes('fpl-') || path.includes('football-')) return 'fpl';
  return current?.world ?? null;
}
function isWorldHome(url, world) {
  if (!world || !url) return false;
  const u = new URL(url, ROOT), canonical = urlFor(world);
  if (world === 'hq') return (u.pathname === rootPath || u.pathname === rootPath + 'index.html') && !u.search && !u.hash;
  if(world==='polaroid')return u.origin===canonical.origin&&['our-polaroid-project/','our-polaroid-wave/'].some(path=>u.pathname===rootPath+path||u.pathname===rootPath+path+'index.html')&&!u.search&&!u.hash;
  return u.pathname.replace(/\/$/, '') === canonical.pathname.replace(/\/$/, '') && !u.search && !u.hash;
}
function upTarget() {
  if (!current) return null;
  if (!isWorldHome(current.url, current.world)) return current.world;
  return worlds[current.world]?.parent || null;
}
const WORLD_BRAND_MARKS = Object.freeze({
  'blockbuster': { path: 'la-ola-cinema-club/assets/brand/la-ola-wordmark-official-v2.webp', width: 2087, height: 753, emblem: 'la-ola-cinema-club/assets/brand/la-ola-emblem-v2.webp', emblemWidth: 1254, emblemHeight: 1254 },
  'polaroid': { path: 'assets/brand-entries/polaroid-wordmark-white.svg', width: 718, height: 160, emblem: 'our-polaroid-project/assets/brand16/crest-512.png', emblemWidth: 512, emblemHeight: 512 },
  'la-ola': { path: 'assets/brand/approved-20261215/amor-05-8b8ee64874f5.webp', width: 1800, height: 500, whole: true },
  'collectibles': { path: 'assets/brand/collectibles-horizontal-20261215/collectibles-horizontal-on-dark-79c74d7eff52.png', width: 1800, height: 800, whole: true },
  fpl: { path: 'assets/brand/approved-20261215/fc-05-c87e4a454338.webp', width: 1600, height: 430, whole: true }
});
function renderWorldIdentity(world) {
  if (world === 'wave26') {
    label.classList.toggle('has-world-brand', true);
    const mark = document.createElement('span');
    mark.className = 'wave26-brand-name';
    mark.setAttribute('role', 'img');
    mark.setAttribute('aria-label', worlds[world].name);
    const lettering = document.createElement('span');
    lettering.setAttribute('aria-hidden', 'true');
    lettering.textContent = 'WAVE';
    const number = document.createElement('sup');
    number.textContent = '26';
    lettering.append(number);
    mark.append(lettering);
    label.replaceChildren(mark);
    return;
  }
  const brand = Object.prototype.hasOwnProperty.call(WORLD_BRAND_MARKS, world) ? WORLD_BRAND_MARKS[world] : null;
  label.classList.toggle('has-world-brand', Boolean(brand));
  if (!brand) { label.textContent = worlds[world].name; return; }
  if (brand.whole) {
    const image = document.createElement('img');
    image.className = 'active-world-brand-mark active-world-brand-mark--' + world;
    image.src = new URL(brand.path, ROOT).href;
    image.alt = worlds[world].name;
    image.width = brand.width;
    image.height = brand.height;
    if (world === 'collectibles') {
      const home = document.createElement('a');
      home.className = 'active-world-home';
      home.href = urlFor(world).href;
      home.setAttribute('aria-label', 'Collectibles home');
      home.append(image);
      home.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openWorld('collectibles');
      });
      image.addEventListener('error', () => {
        if (home.parentNode === label && image.parentNode === home) home.textContent = worlds[world].name;
      }, { once: true });
      label.replaceChildren(home);
    } else {
      image.addEventListener('error', () => {
        if (image.parentNode === label) { label.classList.remove('has-world-brand'); label.textContent = worlds[world].name; }
      }, { once: true });
      label.replaceChildren(image);
    }
    return;
  }
  const emblem = document.createElement('img');
  emblem.className = 'active-world-emblem';
  emblem.src = new URL(brand.emblem, ROOT).href;
  emblem.alt = '';
  emblem.setAttribute('aria-hidden', 'true');
  emblem.width = brand.emblemWidth;
  emblem.height = brand.emblemHeight;
  emblem.addEventListener('error', () => { emblem.hidden = true; }, { once: true });
  if (!brand.path) {
    const text = document.createElement('span');
    text.textContent = worlds[world].name;
    label.replaceChildren(emblem, text);
    return;
  }
  const image = document.createElement('img');
  image.className = 'active-world-brand-mark active-world-brand-mark--' + world;
  image.src = new URL(brand.path, ROOT).href;
  image.alt = worlds[world].name;
  image.width = brand.width;
  image.height = brand.height;
  image.addEventListener('error', () => {
    if (image.parentNode !== label) return;
    label.classList.remove('has-world-brand');
    label.textContent = worlds[world].name;
  }, { once: true });
  label.replaceChildren(emblem, image);
}
function renderNav() {
  const world = current?.world;
  if (!world) return;
  const target = world === 'collectibles' ? null : upTarget();
  upLabel.textContent = target ? worlds[target].name : 'OLA HQ';
  up.setAttribute('aria-label', target ? 'Return to ' + worlds[target].name + ' home' : 'Return to OLA HQ app home');
  renderWorldIdentity(world);
  label.dataset.world = world;
  document.title = worlds[world].name + ' · OLA HQ';
  frame.title = worlds[world].name + ' inside OLA HQ';
  openAlone.href = current.url;
}
function syncAddress(push = false) {
  const u = new URL(location.href);
  if (current) u.searchParams.set('path', new URL(current.url).href.replace(ROOT.href, '') || 'index.html');
  else u.searchParams.delete('path');
  u.hash = current ? '' : u.hash;
  if (!push && u.href === location.href) return;
  if (push) history.pushState({}, '', u);
  else history.replaceState({}, '', u);
}
function showHome(push = true) {
  frameNavBridge?.destroy();frameNavBridge=null;document.body.classList.remove('world-experience-active');
  document.body.classList.remove('cinema-card-stage');
  current = null;
  experience.hidden = true;
  universe.hidden = false;
  // Keep the hidden frame stable so App home adds only the shell history entry.
  // readFrame ignores it while current is null.
  if (push) syncAddress(true);
  document.title = 'OLA HQ · Our Waves, One Home';
  scrollTo({top:0,behavior:'instant'});
}
function canonicalWorldURL(world, href) {
  const destination = new URL(href, ROOT);
  if (world === 'labs' && isAllowed(destination.href) && /^studio(?:\/(?:index\.html)?)?$/.test(destination.pathname.substring(rootPath.length))) destination.pathname = rootPath + 'lab/';
  return destination.href;
}
function openWorld(world, href = urlFor(world).href, push = true) {
  if (!worlds[world] || !isAllowed(href)) return;
  document.body.classList.add('world-experience-active');
  document.body.classList.remove('cinema-card-stage');
  const absolute = canonicalWorldURL(world, href);
  current = {world, url:absolute};
  universe.hidden = true;
  experience.hidden = false;
  renderNav();
  let alreadyLoaded = false;
  try { alreadyLoaded = frame.contentWindow.location.href === absolute; } catch {}
  frameNavigating = !alreadyLoaded;
  // Shell-owned navigation adds one parent entry, replacing the child rather
  // than creating a second entry in the browser's joint session history.
  syncAddress(push);
  if (!alreadyLoaded) frame.contentWindow.location.replace(absolute);
  else bindFrameChrome();
  document.title = worlds[world].name + ' · OLA HQ';
  scrollTo({top:0,behavior:'instant'});
}
function readFrame() {
  if (!current || frameNavigating) return;
  try {
    const href = frame.contentWindow.location.href;
    if (!isAllowed(href)) return;
    const world = matchWorld(href) || current.world;
    if (href === current.url && world === current.world) {
      syncAddress(false);
      return;
    }
    current = {world, url:href};
    renderNav();
    // The iframe navigation already created the joint history entry. Mirroring
    // its URL must not push another shell entry or discard the Forward branch.
    syncAddress(false);
  } catch {
    // An external domain may open in-frame. The Open link remains available.
  }
}
function frameHistoryChanged() {
  frameNavigating = false;
  readFrame();
}
function followFrameLink(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = event.target.closest?.('a[href]');
  if (!anchor || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
  if (!isAllowed(anchor.href)) return;
  const world = matchWorld(anchor.href);
  if (!world) return;
  event.preventDefault();
  openWorld(world, anchor.href);
}
// Only the selected same-origin Cinema or Polaroid frame can request its temporary card-only stage.
window.addEventListener('message', event => {
  if(event.origin !== location.origin || event.source !== frame.contentWindow || !['blockbuster','polaroid'].includes(current?.world) || event.data?.type !== 'ola-cinema-card-stage') return;
  document.body.classList.toggle('cinema-card-stage', event.data.active === true);
});
frame.addEventListener('load', () => {
  let cardOpen = false;
  try { cardOpen = ['blockbuster','polaroid'].includes(current?.world) && Boolean(frame.contentDocument.querySelector('.ola-card-immersive[open]')); } catch {}
  document.body.classList.toggle('cinema-card-stage', cardOpen);
  frameNavigating = false;
  if (frameTimer) clearInterval(frameTimer);
  readFrame();
  // Hash-only navigation in some existing worlds does not fire iframe load.
  frameTimer = setInterval(readFrame, 500);
  try {
    frame.contentWindow.addEventListener('hashchange', frameHistoryChanged);
    frame.contentWindow.addEventListener('popstate', frameHistoryChanged);
    frame.contentDocument.addEventListener('click', followFrameLink);
    bindFrameChrome();
  } catch {}
});
document.querySelectorAll('[data-world]').forEach(button => button.addEventListener('click', () => {
  const navigate = () => openWorld(button.dataset.world);
  if (window.OLAPortals) window.OLAPortals.enter(button, navigate);
  else navigate();
}));
// The OLA HQ /app/ globe is a native anchor first, with an optional quick-glide enhancement.
let globeJumpAnimation = 0;
function quickScrollToWaves(event) {
  const target = document.querySelector('#worlds');
  if (!target) return; // Keep the native anchor fallback.
  event.preventDefault();
  const appbar = document.querySelector('.appbar');
  const offset = (appbar?.getBoundingClientRect().height || 67) + 10;
  const start = window.scrollY;
  const end = Math.max(0, target.getBoundingClientRect().top + start - offset);
  if (globeJumpAnimation) cancelAnimationFrame(globeJumpAnimation);

  // The site's html scroll-behavior:smooth previously fought each tween frame.
  // Temporarily disable it so iOS can actually complete the quick jump.
  const root = document.documentElement;
  const previousBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  const restore = () => { root.style.scrollBehavior = previousBehavior; globeJumpAnimation = 0; };
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo({top:end, behavior:'instant'});
    restore();
    return;
  }
  const started = performance.now();
  const duration = 220;
  const easeOut = t => 1 - (1 - t) ** 3;
  const step = now => {
    const t = Math.min(1, (now - started) / duration);
    window.scrollTo({top:start + (end - start) * easeOut(t), behavior:'instant'});
    if (t < 1) globeJumpAnimation = requestAnimationFrame(step);
    else restore();
  };
  globeJumpAnimation = requestAnimationFrame(step);
}
heroWorldJump?.addEventListener('click', quickScrollToWaves);
up.addEventListener('click', () => {
  if (current?.world === 'collectibles') return showHome();
  const target = upTarget();
  if (target) openWorld(target);
  else showHome();
});
window.addEventListener('popstate', () => {
  const path = new URL(location.href).searchParams.get('path');
  if (!path) return showHome(false);
  const resolved = new URL(path, ROOT).href;
  if (!isAllowed(resolved)) return showHome(false);
  const world = matchWorld(resolved);
  if (world) openWorld(world, resolved, false);
  else showHome(false);
});
const requested = new URL(location.href).searchParams.get('path');
if (requested && isAllowed(new URL(requested, ROOT).href)) {
  const href = new URL(requested, ROOT).href;
  const world = matchWorld(href);
  if (world) openWorld(world, href, false);
}
// Safari Home Screen web apps and installed PWAs should not show "Get the app".
const installMode = window.matchMedia('(display-mode: standalone)');
const getAppButton = document.querySelector('#install');
const isAppWindow = () => installMode.matches || window.navigator.standalone === true;
const syncInstallPresentation = () => {
  const installedWindow = isAppWindow();
  document.documentElement.classList.toggle('is-installed', installedWindow);
  getAppButton.hidden = installedWindow;
};
syncInstallPresentation();
if (installMode.addEventListener) installMode.addEventListener('change', syncInstallPresentation);
else if (installMode.addListener) installMode.addListener(syncInstallPresentation);
window.addEventListener('appinstalled', () => { getAppButton.hidden = true; });

const installDialog = document.querySelector('#install-info');
const nativeInstall = document.querySelector('#native-install');
document.querySelector('#install').addEventListener('click', () => installDialog.showModal());
document.querySelector('.close-install').addEventListener('click', () => installDialog.close());
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstall = event;
  nativeInstall.hidden = false;
});
nativeInstall.addEventListener('click', async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  nativeInstall.hidden = true;
  installDialog.close();
});
