// OLA HQ release gate: fail before GitHub Pages deployment if shared entrypoints regress.
// This protects known public promises, not the design of individual worlds.
// When the owner approves a content model change, update this check in that reviewed PR.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { verifyCollectiblesArchive } from './verify-collectibles-archive.mjs';
verifyCollectiblesArchive();

const home = readFileSync('index.html', 'utf8');
const tools = readFileSync('tools.html', 'utf8');
const app = readFileSync('app/index.html', 'utf8');
const styles = readFileSync('world-entrances.css', 'utf8');
const failures = [];
const requireThat = (ok, description) => { if (!ok) failures.push(description); };
const count = (source, pattern) => [...source.matchAll(pattern)].length;

// HOME_WORLD_CONTRACT_BEGIN
function checkHomepageWorlds(home){
 const attr=(tag,name)=>{
  const matches=[...tag.matchAll(/\s([-A-Za-z0-9_:]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g)].filter(m=>m[1].toLowerCase()===name);
  return matches.length===1?(matches[0][2]??matches[0][3]??matches[0][4]):null;
 };
 const hasClass=(tag,name)=>(attr(tag,'class')||'').split(/\s+/).includes(name);
 const text=s=>s.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
 const sections=[...home.matchAll(/(<section\b(?:[^>"']|"[^"]*"|'[^']*')*>)[\s\S]*?<\/section\s*>/gi)].filter(m=>['rooms','world-entrances','home-six-waves'].every(c=>hasClass(m[1],c)));
 const worldSection=sections.length===1?sections[0][0]:'';
 const rows=[...worldSection.matchAll(/(<a\b(?:[^>"']|"[^"]*"|'[^']*')*>)([\s\S]*?)<\/a\s*>/gi)].filter(m=>hasClass(m[1],'room')).map(m=>{
  const headings=[...m[2].matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2\s*>/gi)];
  const labels=[...m[2].matchAll(/(<span\b[^>]*>)([\s\S]*?)<\/span\s*>/gi)].filter(n=>hasClass(n[1],'portal-label'));
  const images=[...m[2].matchAll(/<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)].map(n=>n[0]);
  return {href:attr(m[1],'href'),name:headings.length===1?text(headings[0][1]):null,label:labels.length===1?text(labels[0][2]):null,tag:m[1],images};
 });
 const expected=[
  ['la-ola-cinema-club/','La Ola Cinema Club','CINEMA · REVIEWS · COLLECTION'],
  ['our-polaroid-wave/','Our Polaroid Wave','INSTANT FILM · REAL MOMENTS'],
  ['wave-26.html','Wave26','MUSIC · ALBUMS · EXPERIMENTS'],
  ['gdb-university/','GDB University','CAMPUS · SOUND · STUDIES'],
  ['la-ola-de-amor/','La Ola de Amor','LOVE · PLACES · MEMORIES'],
  ['fpl-wave.html','LA OLA FC','FANTASY FOOTBALL · THE CLUB'],
  ['lab/games/','OLA Arcade','OLA ORIGINALS · BROWSER PLAY']
 ];
 const failures=[];
 if(sections.length!==1)failures.push('Exactly one canonical homepage wave section must exist');
 if(rows.length!==7)failures.push('Homepage must contain exactly seven complete clickable world cards');
 if(JSON.stringify(rows.map(r=>[r.href,r.name,r.label]))!==JSON.stringify(expected))failures.push('Homepage seven-card canonical targets, names, labels or order changed (LA OLA FC sixth; OLA Arcade seventh)');
 const labels=[...worldSection.matchAll(/<span\b[^>]*>/gi)].filter(m=>hasClass(m[0],'portal-label'));
 if(labels.length!==7)failures.push('Exactly seven homepage banner labels must exist inside their own cards');
 const arcade=rows[6],art=arcade?.images[0];
 if(!arcade||!hasClass(arcade.tag,'arcade-entrance')||attr(arcade.tag,'data-hq-portal')!=='arcade'||arcade.images.length!==1||!art||attr(art,'src')!=='lab/arcade/assets/wave-relay-classic.d2a1f73c836e.jpg'||attr(art,'width')!=='1280'||attr(art,'height')!=='720'||attr(art,'alt')!=='Wave Relay Classic gameplay, one of OLA Arcade’s browser games')failures.push('Arcade seventh card must retain its canonical portal and exact whole Classic artwork role');
 return {worldSection,namedWorldCards:rows,failures};
}
// HOME_WORLD_CONTRACT_END

const {worldSection,namedWorldCards,failures:homeFailures}=checkHomepageWorlds(home);
for(const failure of homeFailures)requireThat(false,failure);
const arcadeArt='studio/arcade/assets/wave-relay-classic.d2a1f73c836e.jpg';
requireThat(createHash('sha256').update(readFileSync(arcadeArt)).digest('hex')==='d2a1f73c836ee346c8943e3a4035aea375998d8f92c169aac613a77caf991496','Arcade public Classic artwork bytes changed');
requireThat(namedWorldCards[5]?.name === 'LA OLA FC' && namedWorldCards[5]?.href === 'fpl-wave.html' && /<a class="room fc-entrance"[^>]*>[\s\S]*?<h2[^>]*>[\s\S]*?assets\/brand\/approved-20261215\/fc-05-light-75305ab4798c\.webp/.test(worldSection), 'The sixth homepage source label must be LA OLA FC (canonical fpl route retained)');
requireThat(styles.includes('home-six-waves') && styles.includes('aspect-ratio:16/9'), 'Homepage wave-card image treatment is missing');

requireThat(namedWorldCards[3]?.href === 'gdb-university/' && namedWorldCards[3]?.name === 'GDB University', 'GDB University must follow Wave26 in the main-wave entrance');

// Jonathan's selected HQ root/app roles, OWNER-SELECTION5c90f465, December16.
const selectedCardArt='gdb-university/assets/gdb-selected-20261205/academics-ayybo-ola-mural.webp';
const selectedWholeGDB='gdb-university/assets/gdb-polish/gdb-wordmark.webp';
const selectedPolaroid='assets/brand-entries/polaroid-cutout-5817e84d33f7.png';
for(const [path,sha] of [[selectedCardArt,'e95bb79d18f3034370b7e6884a3d8cd0c32eacc78c1eafa31e9c5e02e4150f85'],[selectedWholeGDB,'731248c8bca54b21c94c0245ccfdb97241327d433603c893dbe6ffdceb87b577'],[selectedPolaroid,'5817e84d33f7fce34ac36a7a0068ea0e3ac5123771d8bca3afc5573f90ad7c64']])requireThat(createHash('sha256').update(readFileSync(path)).digest('hex')===sha,'Selected HQ card native asset changed: '+path);
const rootGDB=worldSection.match(/<a class="room gdb-entrance"[\s\S]*?<\/a>/)?.[0]||'';
const appGDB=app.match(/<button[^>]*data-world="gdb"[^>]*>[\s\S]*?<\/button>/)?.[0]||'';
requireThat(/launcher-brand-mark--gdb\{[^}]*max-width:100%/.test(readFileSync('app/style.css','utf8')), 'Whole GDB app mark must not reserve a separate emblem track');
const rootPolaroid=[...worldSection.matchAll(/<a class="room(?: [^"]*)?"[\s\S]*?<\/a>/g)].map(m=>m[0]).find(card=>card.includes('launcher-brand-mark--polaroid'))||'';
const appPolaroid=app.match(/<button[^>]*data-world="polaroid"[^>]*>[\s\S]*?<\/button>/)?.[0]||'';
for(const [name,card] of [['root',rootGDB],['app',appGDB]])requireThat(card.includes(selectedCardArt)&&card.includes(selectedWholeGDB)&&card.includes('GDB University')&&!card.includes('assets/portals-20261124/gdb.jpg'),name+' GDB card must retain selected campus mural and whole official logo');
for(const [name,card] of [['root',rootPolaroid],['app',appPolaroid]])requireThat(card.includes(selectedPolaroid)&&card.includes('launcher-brand-emblem--polaroid-cutout')&&!card.includes('brand16/crest-512.png'),name+' Polaroid card must retain transparent selected cutout');
const appStyles=readFileSync('app/style.css','utf8');
for(const [name,css] of [['root',styles],['app',appStyles]])requireThat(css.includes('launcher-brand-emblem--polaroid-cutout')&&css.includes('clip-path:none;mask:none')&&css.includes('launcher-brand-title--gdb')&&css.includes('12px')&&css.includes('16px')&&css.includes('object-position:center top'),name+' selected card clearspace/full-art rules missing');
requireThat(home.includes('world-entrances.css?v='+createHash('sha256').update(styles).digest('hex').slice(0,12))&&app.includes('style.css?v='+createHash('sha256').update(appStyles).digest('hex').slice(0,12)),'Selected card styles need matching fresh source pins');

requireThat(!worldSection.includes('simulation-wave/'), 'Simulation Wave belongs in Deeper Waves, not the main seven');
requireThat(readFileSync('more-waves.html','utf8').includes('href="simulation-wave/"'), 'Simulation Wave must remain reachable in Deeper Waves');

const cards=[...tools.matchAll(/<button type="button" class="ai-lab-card" data-key="([^"]+)"/g)].map(m=>m[1]);
requireThat(JSON.stringify(cards)===JSON.stringify(['movie','handoff']), 'AI Toolbox must contain Movie Planner and AI Handoff only');
requireThat(!tools.includes('Showtime Challenge')&&!tools.includes('open-showtime-quiz')&&!tools.includes('id="tool-mode-quiz"'), 'The incorrect showtime trivia quiz has returned');
requireThat(!['quiz','router','graveyard','release','funnel','library'].some(k=>tools.includes('data-key="'+k+'"')), 'Unsupported Toolbox placeholder card present');
requireThat((tools.match(/id="wave-discovery"/g)||[]).length===1 && tools.includes('<details class="tool tool-pocket tool-discovery"'), 'Expandable OLA HQ world-finder rectangle missing');
requireThat((tools.match(/id="movie-top-five"/g)||[]).length===1 && tools.includes('<details class="tool tool-pocket tool-movie-pocket"'), 'Expandable film Top 5 rectangle missing');
requireThat(tools.includes('data-movie-source="letterboxd"')&&tools.includes('data-movie-source="blockbuster"'), 'Movie ranking must offer separate Letterboxd and Blockbuster tabs');
requireThat(tools.includes('https://letterboxd.com/ourpolaroidproj/diary/films/'), 'Our Polaroid PROJ original Letterboxd source link missing');
requireThat(tools.includes('id="letterboxd-files"')&&tools.includes('id="letterboxd-import-status"'), 'Real Letterboxd CSV import missing');
requireThat(tools.includes('id="top-movie-list"')&&tools.includes('data-top-period="overall"')&&tools.includes('data-top-period="recent"'), 'Movie Top 5 period filters missing');
requireThat(!tools.includes('OLA HQ palette')&&!tools.includes('data-color='), 'Old palette has returned');
requireThat(tools.includes('<h3>Timer</h3>')&&!tools.includes('<h3>Focus timer</h3>'), 'Timer title changed');
const duration=tools.match(/<select id="duration">([\s\S]*?)<\/select>/)?.[1]||'';
const options=[...duration.matchAll(/<option value="(\d+)"/g)].map(m=>Number(m[1]));
requireThat(options.length===30&&options.every((x,i)=>x===60*(i+1)), 'Timer must retain one-minute increments 1–30');
requireThat((tools.match(/class="timer-use" data-timer-use=/g)||[]).length===6, 'Timer must retain six suggestions');
requireThat(tools.includes('id="wave-note"')&&tools.includes('id="prompt-text"'), 'Grounded creative prompt area is missing');
requireThat(tools.includes('Protected Personal Tools')&&tools.includes('href="ai/"')&&tools.includes('id="start"'), 'Unrelated Tools content changed');
const ids=[...tools.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);requireThat(new Set(ids).size===ids.length, 'Duplicate HTML element IDs detected');
const prompts=[...tools.matchAll(/<template id="ai-prompt-source-([^"]+)"><pre>([\s\S]*?)<\/pre><\/template>/g)];
for(const id of ['movies','handoff'])requireThat((prompts.find(m=>m[1]===id)?.[2]||'').trim().length>=200,'Missing complete '+id+' prompt');
const inline=tools.match(/<script id="ai-toolbox-script">([\s\S]*?)<\/script>/)?.[1]||'';
requireThat(Boolean(inline)&&tools.includes('id="ai-tool-modal"'),'Toolbox modal missing');
if(inline){try{new Function(inline);}catch(e){failures.push('Toolbox script syntax failed: '+e.message)}}
// A versioned script URL prevents an old browser-cached tools.js from running against newer HTML.
requireThat(tools.includes('<script src="tools.js?v='), 'Tools external JS must have a fresh versioned URL');
const toolsJS=readFileSync('tools.js','utf8');
try{new Function(toolsJS)}catch(e){failures.push('Everyday tools JS syntax failed: '+e.message)}
requireThat(toolsJS.includes('const worldCatalog=')&&toolsJS.includes('const worldQuiz=')&&toolsJS.includes('function renderWorldQuiz('), 'World-discovery quiz logic missing');
for(const id of ['love','cinema','polaroid','music','fpl','collectibles','simulation','gdb','arsenal','offbrand','willpwr','wuwei','capybara'])requireThat(toolsJS.includes(id+":{name:"), 'World finder dropped a canonical world: '+id);
requireThat(toolsJS.includes('function csvEntries(')&&toolsJS.includes('function parseCSV(')&&toolsJS.includes('function renderTopFilms('), 'CSV-driven Letterboxd ranking logic missing');
requireThat(toolsJS.includes('movieSource=')&&toolsJS.includes('letterboxdEntries')&&toolsJS.includes('blockbusterTop5'), 'Independent film sources not implemented');
requireThat(toolsJS.includes('const records=letterboxdRecords()')&&toolsJS.includes('No verified ratings have synced yet'), 'Unsourced Letterboxd ratings must remain transparently empty');
requireThat(toolsJS.includes('No movies with verified viewing dates in the last 30 days in the La Ola Cinema Club archive'), 'Blockbuster last-30-days caveat missing');
requireThat(toolsJS.includes('const starts=')&&toolsJS.includes('renderCreative()')&&toolsJS.includes("querySelectorAll('[data-timer-use]')"), 'Creative or timer tools missing');
requireThat(app.includes('href="../tools.html"')&&app.includes('Visit OLA HQ'), 'App return link to Tools missing');
if(inline){
 const a=inline.indexOf('function clock('),b=inline.indexOf('function formatChain(',a);
 if(a<0||b<=a)failures.push('Movie marathon schedule calculation missing');
 else try{
 const {parseShowtimes,plan}=new Function(inline.slice(a,b)+'return {parseShowtimes,plan}')();
 const demo=parseShowtimes('Opening Wave | 12:00 PM | 1:40 PM\nSide Quest | 1:45 PM | 3:20 PM\nThe Detour | 1:50 PM | 3:15 PM\nMidnight Signal | 3:25 PM | 5:00 PM\nNeon Dreams | 5:10 PM | 6:45 PM\nLast Train | 7:05 PM | 8:40 PM');
 requireThat(plan(demo,0).combos[0]?.ids.length===5&&plan(demo,0).combos[0]?.idle===40, 'Marathon best-chain regression');
 }catch(e){failures.push('Marathon unit check: '+e.message)}
}


// October 9 user-approved polish: restore the surprise route, not new trivia.
requireThat(tools.includes('id="wave-random"') && tools.includes('id="wave-random-result"') && tools.includes('id="wave-random-again"'), 'Random Wave reveal controls are missing');
requireThat(toolsJS.includes('function revealRandomWave(') && toolsJS.includes("randomWorldKeys=Object.keys(worldCatalog)"), 'Random Wave logic is missing');
requireThat(tools.includes('<h3>Find Your Current</h3>') && !tools.includes('<h3>Creative Starting Points</h3>'), 'Grounding tool title has regressed');
requireThat(tools.includes('id="letterboxd-sync-state"'), 'Letterboxd RSS sync status is not visible');
requireThat(toolsJS.includes("letterboxdSyncURL='data/letterboxd-recent.json'") && toolsJS.includes('loadLetterboxdDiarySync()'), 'Public Letterboxd diary reader not wired');
requireThat(toolsJS.includes("not the complete all-time library") && toolsJS.includes('letterboxdRecords()'), 'Letterboxd limited-feed honesty or aggregation lost');
const pagesWorkflow=readFileSync('.github/workflows/pages.yml','utf8');
requireThat(pagesWorkflow.includes("python3 scripts/sync-letterboxd.py --self-test") && pagesWorkflow.includes("python3 scripts/sync-letterboxd.py") && pagesWorkflow.includes('schedule:'), 'Recurring Letterboxd RSS sync missing from Pages build');
const rssScript=readFileSync('scripts/sync-letterboxd.py','utf8');
requireThat(rssScript.includes('ACCOUNT="ourpolaroidproj"') && rssScript.includes('recent_public_diary_entries_not_complete_library') && rssScript.includes('status="ok"'), 'Letterboxd public RSS sync script is missing or no longer honest about scope');


// Strict Last 30 Days contract: use any rated film with a verified recent watch date;
// never populate with an older movie, even when no recent film exists.
requireThat(tools.includes('Overall: 4★+ · Last 30 days: any rating.'), 'The movie shelf must distinguish overall threshold and all-rated recent view');
requireThat(toolsJS.includes('const recent=movieRanking(records.filter(f=>within30(f.activityDate||f.watchedDate)),0.5);'), 'Recent Letterboxd filter must use rating activity dates and include sub-4-star films');
requireThat(toolsJS.includes("const ranking=(moviePeriod==='recent'?recent:overall).slice(0,5);"), 'Recent view cannot use overall ratings as fallback');
requireThat(toolsJS.includes('letterboxdEntries=movieRanking(letterboxdEntries.concat(imported),0.5)')&&toolsJS.includes("activityAt=index('Date')")&&toolsJS.includes('activityDate=activityAt>=0?isoDate(row[activityAt]):null'), 'CSV import must preserve all rating scores and their rating dates');
requireThat(toolsJS.includes("if(moviePeriod==='recent'){") && toolsJS.includes('La Ola Cinema Club archive. Its records do not contain exact viewing dates.'), 'Undated Blockbuster view must remain empty for Last 30 Days');
requireThat(!toolsJS.includes('Showing its overall Top 5 instead.')&&!toolsJS.includes('Showing this account’s best available rated entries instead.'), 'Old 30-day fallback copy is still present');
{
 const a=toolsJS.indexOf('function movieRanking('),b=toolsJS.indexOf('function renderTopFilms(',a);
 if(a<0||b<=a)failures.push('Cannot test independent film date ranking functions');
 else try{
  const {movieRanking,within30}=new Function(toolsJS.slice(a,b)+'return {movieRanking,within30};')();
  const now=new Date();
  const formatDate=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const old=new Date(now.getFullYear(),now.getMonth(),now.getDate()-40);
  const sample=[{title:'Recent Low',score:2.5,watchedDate:formatDate(old),activityDate:formatDate(now)},
   {title:'Old High',score:5,watchedDate:formatDate(old),activityDate:formatDate(old)},
   {title:'Undated High',score:4.5,watchedDate:null,activityDate:null}];
  const latest=movieRanking(sample.filter(x=>within30(x.activityDate||x.watchedDate)),0.5);
  const overall=movieRanking(sample,4);
  requireThat(latest.length===1&&latest[0].title==='Recent Low','Last 30 Days must show low ratings and exclude all older and undated titles');
  requireThat(overall.length===2,'All-time Top 5 threshold of 4+ should remain intact');
  requireThat(movieRanking(sample.filter(x=>within30('2001-01-01')&&within30(x.activityDate||x.watchedDate)),0.5).length===0,'Zero-date view must not backfill old records');
 }catch(e){failures.push('Recent film ranking test failed: '+e.message)}
}

if (failures.length) {
  console.error('OLA HQ PUBLIC RELEASE CHECK FAILED:\n' + failures.map(x => ' - ' + x).join('\n'));
  process.exit(1);
}
console.log('OLA HQ public release guard PASS: seven labeled wave cards; '+cards.length+' working Toolbox cards; app ↔ Tools entry intact.');
