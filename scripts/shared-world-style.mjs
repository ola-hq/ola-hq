import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

// All public HTML worlds, including nested albums/reviews and the app's own
// iframe documents, receive the same asset. Redirects and admin screens do not.
export function withWorldCursor(html, path, revision) {
  if (/^(?:analytics|private-tools)\//.test(path) ||
      /http-equiv\s*=\s*["']refresh["']/i.test(html) ||
      !/<\/head\s*>/i.test(html) || html.includes('data-ola-world-cursor')) return html;
  const href = relative(dirname(path), 'assets/shared/world-cursor.css').split('\\').join('/');
  return html.replace(/<\/head\s*>/i, `<link rel="stylesheet" data-ola-world-cursor href="${href}?v=${revision.slice(0,12)}"></head>`);
}

export function addSharedWorldStyle(output, revision) {
  let count = 0;
  function visit(folder) {
    for (const entry of readdirSync(folder, {withFileTypes:true})) {
      const file = join(folder, entry.name);
      if (entry.isDirectory()) { visit(file); continue; }
      if (!entry.name.endsWith('.html')) continue;
      const html = readFileSync(file, 'utf8');
      const next = withWorldCursor(html, relative(output,file).split('\\').join('/'), revision);
      if (next !== html) { writeFileSync(file, next); count++; }
    }
  }
  visit(output);
  return count;
}
