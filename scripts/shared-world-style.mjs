import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { createRequire } from 'node:module';
const {familyForPath}=createRequire(import.meta.url)('../assets/shared/world-cursor.js');

// All public HTML worlds, including nested albums/reviews and the app's own
// iframe documents, receive the same assets. Redirects and analytics do not.
// The owner-approved My Tools shell opts in; its embedded private documents do not.
export function withWorldCursor(html, path, revision) {
  if (['studio/arcade/index.html','lab/arcade/index.html','lab/musica-axolotl/index.html','lab/musica-axolotl/press.html'].includes(path)||(path==='lab/wave-relay/index.html'||path==='lab/games/index.html'||path==='lab/flight/index.html'||path==='lab/wave-relay-pocket/index.html'||path==='lab/homeward/index.html'||path==='lab/pnut/index.html') || /^analytics\//.test(path) || (path.startsWith('private-tools/')&&path!=='private-tools/index.html') ||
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
      const next = withWorldTopBar(withHQReturn(withWorldCursor(html,path,revision),path,revision),path);
      if (next !== html) { writeFileSync(file, next); count++; }
    }
  }
  visit(output);
  return count;
}

export function withHQReturn(html,path,revision){
  if(['studio/arcade/index.html','lab/arcade/index.html','lab/musica-axolotl/index.html','lab/musica-axolotl/press.html'].includes(path)||(path==='lab/wave-relay/index.html'||path==='lab/games/index.html'||path==='lab/flight/index.html'||path==='lab/wave-relay-pocket/index.html'||path==='lab/homeward/index.html'||path==='lab/pnut/index.html')||path==='index.html'||/^analytics\//.test(path)||path.startsWith('private-tools/')||
    /http-equiv\s*=\s*["']refresh["']/i.test(html)||!/<\/head\s*>/i.test(html)||!/<body\b/i.test(html)||html.includes('data-ola-hq-return-runtime'))return html;
  const asset=name=>relative(dirname(path),'assets/shared/hq-return.'+name).split('\\').join('/');
  return html.replace(/<\/head\s*>/i,`<link rel="stylesheet" data-ola-hq-return-style href="${asset('css')}?v=${revision.slice(0,12)}"><script defer data-ola-hq-return-runtime src="${asset('js')}?v=${revision.slice(0,12)}"></script></head>`);
}

// A world can have its own menus and mobile dock. This row only navigates
// between the parent HQ and the current world's front door.
const worldDoors = [
  [/^la-ola-cinema-club\//,'La Ola Cinema Club','la-ola-cinema-club/index.html'],
  [/^wave-26(?:-gifts)?\.html$/,'WAVE26','wave-26.html'],
  [/^our-polaroid-project\//,'Our Polaroid Wave','our-polaroid-project/index.html'],
  [/^la-ola-de-amor\//,'La Ola de Amor','la-ola-de-amor/index.html'],
  [/^collectibles\//,'OLA Collectibles','collectibles/index.html'],
  [/^fpl-(?:wave|league-hq|publication)\.html$/,'LA OLA FC','fpl-wave.html#club'],
  [/^arsenal-wave\.html$/,'Arsenal','arsenal-wave.html'],
  [/^gdb-university\//,'GDB University','gdb-university/index.html'],
  [/^simulation-wave\//,'Simulation Wave','simulation-wave/index.html'],
  [/^blockbuster-wave\//,'Blockbuster Wave','blockbuster-wave/index.html'],
  [/^(?:lab|studio)\/index\.html$/,'OLA Labs','lab/index.html'],
  [/^capybara-wave\.html$/,'Capybara Wave','capybara-wave.html'],
  [/^offbrand-wave\.html$/,'Offbrand Wave','offbrand-wave.html'],
  [/^wu-wei-wave\.html$/,'Wu Wei Wave','wu-wei-wave.html'],
  [/^willpwr-wave\.html$/,'Willpwr Wave','willpwr-wave.html'],
  [/^what-wave\.html$/,'What’s Your Wave?','what-wave.html']
];
export function withWorldTopBar(html,path) {
  // These five Cinema doors own a complete compact brand/HQ/section header.
  // Deep film and archive pages retain the shared world bar.
  if (/^la-ola-cinema-club\/(?:index\.html|(?:reviews|find-your-next-watch|recaps|about)\/index\.html)$/.test(path) &&
      html.includes('data-cinema-header="compact"')) return html;
  const door=worldDoors.find(([pattern])=>pattern.test(path));
  if(!door || !html.includes('data-ola-hq-return-style') || html.includes('data-ola-world-top') ||
     /(?:^|\/)(?:scan|private|embed|draft|preview|screenings)(?:\/|$)|pdf-viewer\.html$/.test(path) ||
     !/<header\b/i.test(html))return html;
  // These exact routes already provide both parent/world identity and section navigation.
  // Fall back to the shared row if an authored parent link or native menu disappears.
  const depthShell=/^(?:wu-wei|willpwr|offbrand|capybara)-wave\.html$/.test(path);
  const polaroidShell=/^our-polaroid-project\/(?:index\.html|favorites\/index\.html)$/.test(path);
  if(depthShell||polaroidShell){
    const parent=html.match(/<div class="hq-return">[\s\S]*?<\/div>/)?.[0]||'';
    if(depthShell){
      const header=html.match(/<header class="world-head">[\s\S]*?<\/header>/)?.[0]||'';
      if(parent.includes('href="index.html"')&&parent.includes('href="more-waves.html"')&&
         header.includes('class="world-name" href="'+path+'"')&&/<nav\b[^>]*>[\s\S]*?<a\b[^>]*href=/i.test(header))return html;
    }else{
      const header=html.match(/<header>[\s\S]*?<\/header>/)?.[0]||'';
      const parentHref=path.endsWith('favorites/index.html')?'../../':'../';
      const localHref=path.endsWith('favorites/index.html')?'../':'#home';
      if(parent.includes('href="'+parentHref+'"')&&/\bOLA HQ\b/.test(parent)&&
         header.includes('class="brand" href="'+localHref+'"')&&header.includes('class="opw-site-navigation"'))return html;
    }
  }
  // The campus homepage has its own announcement, menu and footer return.
  if(path.startsWith('gdb-university/')){
    if(path==='gdb-university/index.html')return html;
    // Every campus page already owns its navigation. Do not insert another bar.
    const strip=/<div class="parentbar">(<a\b[^>]*>[\s\S]*?<\/a>)(<span>[\s\S]*?<\/span>)<\/div>/;
    return html.replace(strip,(_,home,status)=>'<div class="parentbar" data-gdb-campus-header>'+status.replace('<span>','<span style="text-align:left">')+home+'</div>');
  }
  const [,name,target]=door;
  const at=where=>relative(dirname(path),where).split('\\').join('/');
  const home=at(target);
  const isHome=path===target.split('#')[0]&&!target.includes('#');
  const cinemaHome=path==='la-ola-cinema-club/index.html';
  let brand=name;
  if(cinemaHome){
    brand='<picture><img src="assets/brand/la-ola-wordmark-official-v2.webp" width="320" height="107" alt="La Ola Cinema Club"></picture>';
    // Replace the previous Home/HQ utility row, not the club's section menu.
    html=html.replace(/<nav class="cinema-home-links"[^>]*>[\s\S]*?<\/nav>/,'');
    html=html.replace(/(<header class="site-header">)<a class="brand"[^>]*>[\s\S]*?<\/a>/,'$1');
  }
  if(name==='OLA Collectibles') brand=`<img class="ola-world-top-brand-image" data-ola-brand="collectibles" src="${at('assets/brand/collectibles-horizontal-20261215/collectibles-horizontal-on-dark-79c74d7eff52.png')}" width="1800" height="800" alt="OLA Collectibles">`;
  if(name==='WAVE26'){
    brand='<span class="wave26-brand-name" role="img" aria-label="Wave26"><span aria-hidden="true">WAVE<sup>26</sup></span></span>';
    if(!html.includes('data-wave26-current-type')) html=html.replace(/<\/head\s*>/i,`<link rel="stylesheet" data-wave26-current-type href="${at('assets/wave26/brand/current/identity.css')}?v=5316986ce4ba"></head>`);
  }
  // On these three audited Cinema pages, the legacy utility strip is exactly
  // the two links supplied by the shared row. Preserve any altered/richer strip.
  if(/^la-ola-cinema-club\/(?:stats|guide|what-if)\/index\.html$/.test(path)){
    const oldStrip='<div class="cinema-entry-links"><a class="hq-return" href="../../">OLA HQ</a><a class="cinema-home-return" href="../">Cinema Home</a></div>';
    html=html.replace(oldStrip,'');
  }
  const bar=`<nav class="ola-world-top" data-ola-world-top aria-label="World navigation"><a class="ola-world-top-parent" href="${at('index.html')}" aria-label="Back to OLA HQ">OLA HQ</a><a class="ola-world-top-home" href="${home}"${isHome?' aria-current="page"':''}>Home</a><a class="ola-world-top-brand" href="${home}" aria-label="${name} home">${brand}</a></nav>`;
  // Keep any skip link first in the focus order.
  return html.replace(/<header\b/i,bar+'<header');
}
