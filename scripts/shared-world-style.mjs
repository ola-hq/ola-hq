import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { createRequire } from 'node:module';
const {familyForPath}=createRequire(import.meta.url)('../assets/shared/world-cursor.js');

// All public HTML worlds, including nested albums/reviews and the app's own
// iframe documents, receive the same assets. Redirects and analytics do not.
// The owner-approved My Tools shell opts in; its embedded private documents do not.
export function withWorldCursor(html, path, revision) {
  if (path==='studio/arcade/index.html' || /^analytics\//.test(path) || (path.startsWith('private-tools/')&&path!=='private-tools/index.html') ||
      /http-equiv\s*=\s*["']refresh["']/i.test(html) ||
      !/<\/head\s*>/i.test(html) || html.includes('data-ola-world-cursor')) return html;
  const href = relative(dirname(path), 'assets/shared/world-cursor.css').split('\\').join('/');
  const script = relative(dirname(path), 'assets/shared/world-cursor.js').split('\\').join('/');
  return html.replace(/<html(?=\s|>)/i,`<html data-ola-cursor-family="${familyForPath(path)}"`).replace(/<\/head\s*>/i, `<link rel="stylesheet" data-ola-world-cursor href="${href}?v=${revision.slice(0,12)}"><script defer data-ola-world-cursor-runtime src="${script}?v=${revision.slice(0,12)}"></script></head>`);
}

export function addSharedWorldStyle(output, revision) {
  let count = 0;
  function visit(folder) {
    for (const entry of readdirSync(folder, {withFileTypes:true})) {
      const file = join(folder, entry.name);
      if (entry.isDirectory()) { visit(file); continue; }
      if (!entry.name.endsWith('.html')) continue;
      const html = readFileSync(file, 'utf8');
      const path=relative(output,file).split('\\').join('/');
      const next = withHQReturn(withWorldCursor(html,path,revision),path,revision);
      if (next !== html) { writeFileSync(file, next); count++; }
    }
  }
  visit(output);
  return count;
}

export function withHQReturn(html,path,revision){
  if(path==='studio/arcade/index.html'||path==='index.html'||/^analytics\//.test(path)||path.startsWith('private-tools/')||
    /http-equiv\s*=\s*["']refresh["']/i.test(html)||!/<\/head\s*>/i.test(html)||!/<body\b/i.test(html)||html.includes('data-ola-hq-return-runtime'))return html;
  const asset=name=>relative(dirname(path),'assets/shared/hq-return.'+name).split('\\').join('/');
  return html.replace(/<\/head\s*>/i,`<link rel="stylesheet" data-ola-hq-return-style href="${asset('css')}?v=${revision.slice(0,12)}"><script defer data-ola-hq-return-runtime src="${asset('js')}?v=${revision.slice(0,12)}"></script></head>`);
}
