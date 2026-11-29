import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Protect the recovered product, not merely a responding doorway URL.
export function verifyCollectiblesArchive() {
  const read = p => readFileSync('collectibles/' + p, 'utf8');
  const html = read('index.html'), controller = read('showroom.js');
  const requireThat = (ok, message) => { if (!ok) throw Error('Collectibles Archive release gate: ' + message); };
  for (const name of ['Discover', 'Collection Archive', 'Nations', 'Lounge', 'Featured', 'Shop']) requireThat(html.includes(name), 'missing established navigation ' + name);
  for (const name of ['public-core.js', 'archive-visual.js', 'showroom.js', 'brand-wave.css']) requireThat(html.includes(name), 'missing original runtime ' + name);
  requireThat(controller.includes('collection-entry-title') && controller.includes('Open Collection Archive') && controller.includes('function lounge()'), 'full Archive-first experience replaced');
  requireThat(html.includes('https://ola-hq.github.io/ola-hq/'), 'canonical HQ return missing');
  for (const marker of ['consumer-preview.js', '.ts.net', 'localhost', '127.0.0.1', 'LOCAL PREVIEW']) requireThat(!html.includes(marker), 'private or retired entry marker ' + marker);
  const catalog = JSON.parse(read('catalog.json'));
  requireThat(catalog.schema === 'ola-public-collection-v1' && catalog.mode === 'public', 'public catalog contract changed');
  requireThat(Array.isArray(catalog.items) && catalog.items.length === 0, 'record publication needs its separate reviewed approval');
  for (const field of ['bundles', 'stories']) requireThat(Array.isArray(catalog[field]) && catalog[field].length === 0, 'unreviewed public content');
  const walk = folder => readdirSync(folder, {withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(join(folder,e.name)) : [join(folder,e.name)]);
  for (const file of walk('collectibles')) {
    requireThat(!/\.(?:sqlite3?|db|py|zip|csv)$/i.test(file), 'private source/export in public tree');
    if (/\.(?:html|js|json|css|svg|txt)$/i.test(file)) requireThat(!/tail1b5f63|\/Users\/jonathan|CAP-\d{8}-|CARD-[A-F0-9]{12,}/.test(readFileSync(file,'utf8')), 'private data or local path in public tree');
  }
  return true;
}
