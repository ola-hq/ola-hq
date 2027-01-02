import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { finishPublicProjection } from './public-projection.mjs';
import {projectLabDocuments,verifyLabStandalone,verifyLabNavigation,verifyPublicGames} from './lab-document-projection.mjs';
import { projectCinemaVoices } from './public-cinema-voices.mjs';
import {projectCurrentWave26Identity} from './wave26-brand-projection.mjs';
import {prepareMediaProjection} from './media-delivery-projection.mjs';
import { syncAnnouncements } from './festival-updates.mjs';
import { validateEventsPublicExclusions } from './events-public-exclusions.mjs';
import { addSharedWorldStyle } from './shared-world-style.mjs';
import { projectPolaroidDocuments } from './polaroid-document-projection.mjs';
import { finishFrontendTarget } from './frontend-domain-projection.mjs';
import {frontendBuildTarget} from './pages-frontend-target.mjs';
import { createRequire } from 'node:module';
const {assets:cursorCharmAssets,legacyAssets:legacyCursorCharmAssets}=createRequire(import.meta.url)('../assets/shared/world-cursor.js');

if (execFileSync('git', ['status','--porcelain','--untracked-files=no'], {encoding:'utf8'}).trim()) throw new Error('Refusing a projection from uncommitted tracked changes');
syncAnnouncements('.', {check:true});
validateEventsPublicExclusions('.');
const source = execFileSync('git', ['rev-parse','HEAD'], {encoding:'utf8'}).trim();
const output = '.site';
const frontend=frontendBuildTarget(process.env);
const frontendTarget=frontend.target;
rmSync(output, {recursive:true, force:true});
mkdirSync(output);
const archive = join(tmpdir(), 'ola-public-' + process.pid + '.tar');
try {
  // Export ONLY tracked files of the already-public repository, never private master/local copies.
  execFileSync('git', ['archive','--format=tar','-o',archive,source]);
  execFileSync('tar', ['--no-same-owner','-xf',archive,'-C',output,'--exclude=.github','--exclude=scripts']);
} finally { rmSync(archive, {force:true}); }
validateEventsPublicExclusions(output);
finishPublicProjection(output);
projectCurrentWave26Identity(output);
const labProjection=projectLabDocuments(output,frontend.site);
projectCinemaVoices(output);
const cursorPages = addSharedWorldStyle(output, source);
console.log('Shared world cursor stylesheet added to', cursorPages, 'public HTML pages');
// Add one shared collector to every published HTML entrypoint, including archival galleries.
// Source content stays unchanged; release hashes below cover the final published bytes.
function addAnalytics(folder) {
  for (const entry of readdirSync(folder, {withFileTypes:true})) {
    const file=join(folder,entry.name);
    if(entry.isDirectory()){addAnalytics(file);continue;}
    if(!entry.name.endsWith('.html'))continue;
    const path=relative(output,file).split('\\').join('/');
    if(['studio/arcade/index.html','lab/arcade/index.html','lab/musica-axolotl/index.html','lab/musica-axolotl/press.html'].includes(path)||(path==='lab/wave-relay/index.html'||path==='lab/games/index.html'||path==='lab/flight/index.html'||path==='lab/pnut/index.html'||path==='lab/binhola/index.html')||path.startsWith('analytics/')||path==='analytics-privacy.html')continue;
    const html=readFileSync(file,'utf8').replace(/(<script\b[^>]*\bsrc=["'])([^"']+)(["'])/gi,(full,prefix,value,quote)=>{
      let resolved;try{resolved=new URL(value,'https://projection.invalid/'+path).pathname.replace(/^\/ola-hq(?=\/)/,'');}catch{return full;}
      return ['/our-polaroid-project/portfolio.js','/shared/gallery/gallery.js','/our-polaroid-project/events/curated-memory.js'].includes(resolved)?prefix+value.split('?')[0]+'?v='+source.slice(0,12)+quote:full;
    });
    if(/http-equiv=["']refresh["']/i.test(html)||!html.includes('</head>'))continue;
    const script=relative(dirname(file),join(output,'analytics.js')).split('\\').join('/');
    writeFileSync(file,html.replace('</head>',`<script defer src="${script}?v=${source.slice(0,12)}"></script></head>`));
  }
}
addAnalytics(output);
const mediaProjection=await prepareMediaProjection(output,source,{frontendOrigin:frontend.origin});
mediaProjection.apply();
console.log('Frontend URL projection:',JSON.stringify(finishFrontendTarget(output,frontendTarget)));
const polaroidDocuments=projectPolaroidDocuments(output,frontend.site);
console.log('Canonical Polaroid document aliases:',polaroidDocuments.length);

const footballPolicy=JSON.parse(readFileSync(join(output,'data/football-refresh-policy.json'),'utf8'));
if(footballPolicy.mode!=='manual')throw new Error('Expected manual football refresh policy');
const protectedPaths = ['la-ola-cinema-club/assets/compact-header.css','studio/pnut/index.html','la-ola-cinema-club/index.html','la-ola-cinema-club/reviews/index.html','la-ola-cinema-club/find-your-next-watch/index.html','la-ola-cinema-club/recaps/index.html','la-ola-cinema-club/about/index.html','la-ola-cinema-club/assets/club.js','la-ola-cinema-club/assets/rating-comparison.js','la-ola-cinema-club/data/external-ratings.json','musica-axolotl/index.html','data/football-refresh-policy.json','arsenal-wave.html','arsenal.js','arsenal-scores.js','fpl-wave.html','fpl-league-hq.html','fpl-home.js','fpl-hub.js','football-live.mjs','football-refresh.css','shared/football-models.mjs','analytics.js','analytics/index.html','analytics/report.js','la-ola-de-amor/scan/sw.js','index.html','world-entrances.css','tools.html','tools.js','app/index.html','la-ola-de-amor/index.html','la-ola-de-amor/app.js','la-ola-de-amor/data/visitor-data.js','la-ola-de-amor/scan/guide/index.html','la-ola-de-amor/scan/guide/guide.css','la-ola-de-amor/scan/guide/guide.js','la-ola-de-amor/scan/guide/festival-updates.js','data/fpl/league-18767.json','data/letterboxd-recent.json','data/arsenal-2026.json','data/arsenal-scores.json'];
protectedPaths.push('our-polaroid-project/favorites.js','la-ola-de-amor/photos/album.js','ui-arrows.js','app/manifest.webmanifest','analytics/recovery/index.html','analytics/recovery/recovery-ui.mjs','analytics/recovery/state-recovery.mjs','analytics/recovery/domain-base.mjs','analytics/recovery/public-state-policy.json');
protectedPaths.push('hq-site.css','orientation.html','archive.html','publish.html','what-wave.html','wave-26-preview-v4.html','wave-26-preview-v5.html','wave-26-preview-v6.html','collectibles/index.html','collectibles/room.css','assets/portals-20261124/collectibles.jpg','assets/portals-20261124/collectibles-storefront-20261129.jpg','hq-passage.js','hq-cosmos.js','hq-sky-events.js','assets/living-sky-20261127/ola-orbit-courier-violet.svg','assets/living-sky-20261127/ola-orbit-courier.svg','hq-cosmos.css','hq-orbit-progress.js','hq-journey.js','hq-globe.js','labs/lore-preview/lore-core.js','labs/lore-preview/passage.html','labs/lore-preview/passage-scene.js','labs/lore-preview/lore-preview.css','labs/lore-preview/assets/cabin-passage.jpg','labs/lore-preview/assets/secret-rooms-passage.jpg','more-waves.html','app/app.js','hq-world-portals.js');
for (const name of ['catalog.json','catalog-policy.json','showroom.js','public-core.js','archive-visual.js','showroom.css','archive-visual.css','connected-archive.css','brand-wave.css','assets/brand/current/wave-cover.webp','assets/brand/current/wave-emblem.webp']) protectedPaths.push('collectibles/'+name);
// Bind the unchanged reviewed card resolver/config/identity contract on either delivery mode.
protectedPaths.push('collectibles/card-delivery-contract.js','collectibles/card-delivery-config.js','collectibles/card-delivery.js');
// Bind every reviewed card reference to the same source/publication receipt.
for (const url of new Set(JSON.parse(readFileSync(join(output,'collectibles/catalog.json'),'utf8')).items.flatMap(item=>item.images.map(image=>image.url)))) protectedPaths.push('collectibles/'+url);
protectedPaths.push('assets/wave26/great-wave-hokusai-20261130.webp','assets/wave26/great-wave-hokusai-mobile-20261130.webp','assets/wave26/ink-world-20261130.webp','assets/wave26/ink-world-mobile-20261130.webp');
protectedPaths.push('assets/wave26/night-sea.css','assets/wave26/night-sea.js','assets/wave26/night-sea-20261130.webp','assets/wave26/night-sea-mobile-20261130.webp');
protectedPaths.push('assets/shared/photo-view.js','our-polaroid-project/portfolio.js','our-polaroid-project/memory-viewer.js','our-polaroid-project/events/memory-gallery.js','shared/gallery/gallery.js','our-polaroid-project/events/curated-memory.js');
protectedPaths.push('assets/wave26/engagement.js','assets/wave26/play-meter.js','analytics-privacy.html');
protectedPaths.push('wave-26.html','assets/wave26/catalog.js','assets/wave26/player.js','assets/wave26/audio-session.js','assets/wave26/player.css');
protectedPaths.push('assets/wave26/album-theme.js');
protectedPaths.push('assets/wave26/visual-room.js');
protectedPaths.push('assets/wave26/brand/current/main06-d55cdd38d937.webp','assets/wave26/brand/current/main06-icon180-67044df0415c.png','assets/wave26/brand/current/identity.css');
protectedPaths.push('assets/wave26/brand/current/wordmark04-navy-cb4437ea53ac.png','assets/wave26/brand/current/wordmark04-white-3eb7d5714c18.png','assets/wave26/wave26-boombox-21375a4ef4e4.webp','assets/portals-20261124/wave26-f7b12fafa8f2.webp');
protectedPaths.push('assets/wave26/library.js',...['purple-wings','too-much-lore','lore-runs-deep','la-ola-archive','singles-side-roads'].map(name=>'assets/wave26/covers/'+name+'-20261201.webp'));
// Retain the prior recording images for already-open and cached listening pages.
const cachedWave26Artwork=[
  "assets/wave26/song-art/htfdydt-20261202-thumb.webp",
  "assets/wave26/song-art/htfdydt-20261202.webp",
  "assets/wave26/song-art/imfine-20261202-thumb.webp",
  "assets/wave26/song-art/imfine-20261202.webp",
  "assets/wave26/song-art/mommydaddygroundcontrol-20261202-thumb.webp",
  "assets/wave26/song-art/mommydaddygroundcontrol-20261202.webp",
  "assets/wave26/song-art/nosubtitles-20261202-thumb.webp",
  "assets/wave26/song-art/nosubtitles-20261202.webp",
  "assets/wave26/song-art/onemoreplacebeforehome-20261202-thumb.webp",
  "assets/wave26/song-art/onemoreplacebeforehome-20261202.webp",
  "assets/wave26/song-art/perdonpardonsorry-20261202-thumb.webp",
  "assets/wave26/song-art/perdonpardonsorry-20261202.webp",
  "assets/wave26/song-art/themusicthatraisedus-20261202-thumb.webp",
  "assets/wave26/song-art/themusicthatraisedus-20261202.webp",
  "assets/wave26/song-art/theshapeoffire-20261202-thumb.webp",
  "assets/wave26/song-art/theshapeoffire-20261202.webp",
  "assets/wave26/song-art/untilitsoundslikeus-20261202-thumb.webp",
  "assets/wave26/song-art/untilitsoundslikeus-20261202.webp",
  "assets/wave26/song-art/waitingforanadult-20261202-thumb.webp",
  "assets/wave26/song-art/waitingforanadult-20261202.webp",
  "assets/wave26/song-art/yase-20261202-thumb.webp",
  "assets/wave26/song-art/yase-20261202.webp",
  "assets/wave26/song-art/youwererighttowriteit-20261202-thumb.webp",
  "assets/wave26/song-art/youwererighttowriteit-20261202.webp"
];
protectedPaths.push(...cachedWave26Artwork);
// Song images are reviewed and bound to the same publication as their recording IDs.
const waveCatalogSource=readFileSync(join(output,'assets/wave26/catalog.js'),'utf8');
const waveCatalog=JSON.parse(waveCatalogSource.slice(waveCatalogSource.indexOf('{'),waveCatalogSource.lastIndexOf('};')+1));
const waveMediaLogicalByURL=new Map(Object.entries(mediaProjection.bindings||{}).map(([path,binding])=>[binding.url,path]));
const waveArtPaths=waveCatalog.tracks.flatMap(t=>[t.songArt,t.songThumbnail,t.albumId==='christmas-sessions-2026'?t.cover:null]);
const christmasAlbumArt=waveCatalog.albums.find(a=>a.id==='christmas-sessions-2026')?.art;
if(christmasAlbumArt)waveArtPaths.push(christmasAlbumArt);
for(const path of new Set(waveArtPaths.filter(Boolean).map(path=>waveMediaLogicalByURL.get(path)||path))) if(!protectedPaths.includes(path)) protectedPaths.push(path);
protectedPaths.push('assets/shared/world-cursor.css','assets/shared/wave-cursor.svg','assets/shared/la-ola-reel-cursor-20261201.png');
protectedPaths.push('assets/shared/hq-return.css','assets/shared/hq-return.js','assets/entrances/ola-hq-globe-only-header-20261007.webp');
// Exact approved HQ identity derivatives and the reviewed Wave26 album/brand assets.
protectedPaths.push(...["assets/brand/hq-approved-20261213/horizontal-37e3b472dfe7.webp","assets/brand/hq-approved-20261213/globe-emblem-6617f3280cee.webp","assets/brand/hq-approved-20261213/original-main-44eb710c181e.webp","assets/brand/hq-approved-20261213/hq-globe-587fa1c3f47a.webp","assets/brand/hq-approved-20261213/favicon-16-6617f3280cee.png","assets/brand/hq-approved-20261213/favicon-32-6617f3280cee.png","assets/brand/hq-approved-20261213/touch-180-587fa1c3f47a.png","assets/brand/hq-approved-20261213/icon-192-587fa1c3f47a.png","assets/brand/hq-approved-20261213/icon-512-587fa1c3f47a.png","assets/brand/hq-approved-20261213/tide-display05-908a9f4f5377.woff","assets/brand/hq-approved-20261213/OFL.txt","assets/shared/hq-identity.css","assets/wave26/covers/lore-8d837032467b.webp","assets/wave26/covers/ai-f3069823fd70.webp","assets/wave26/covers/oui-3754d5dc2c24.webp","assets/wave26/covers/ground-control-2718e036b627.webp","assets/wave26/covers/lore-runs-deep-2a46386b3218.webp","assets/wave26/covers/too-much-lore-85ca4d49df9e.webp","assets/wave26/brand/wave26-header-c5b327562cc7.webp","assets/wave26/brand/ola-profile-ae43b6f1cdee.webp"]);
// Bind the existing identity masters and their exact launcher/header placements.
protectedPaths.push('app/style.css','simulation-wave/index.html','simulation-wave/style.css','gdb-university/academics.html','gdb-university/archives.html','gdb-university/campus-life.html','gdb-university/faculty.html','gdb-university/index.html','gdb-university/gdbu.css','collectibles/assets/brand/collectibles-wordmark.svg','collectibles/assets/brand/current/ola-wordmark-light.svg','la-ola-cinema-club/assets/brand/la-ola-wordmark-official-v2.webp','la-ola-de-amor/assets/loda-wordmark-cream.svg','la-ola-de-amor/assets/loda-wordmark-navy.svg','our-polaroid-project/assets/brand16/wordmark.svg','gdb-university/assets/gdb-polish/gdb-wordmark.webp');
// Bind every approved native charm and its family router without weakening prior guards.
protectedPaths.push('assets/shared/world-cursor.js',...cursorCharmAssets);
// Keep the four selected GDB section images bound to this publication.
protectedPaths.push('gdb-university/assets/gdb-selected-20261205/faculty-gdb-campus.webp','gdb-university/assets/gdb-selected-20261205/campus-life-ayybo-knockdown-original.webp','gdb-university/assets/gdb-selected-20261205/campus-media-bulletin-board.webp','gdb-university/assets/gdb-selected-20261205/academics-ayybo-ola-mural.webp');
protectedPaths.push(...["ivory","warehouse","campus-mug","campus-cap","orientation-hoodie","campus-tote","les-hoodie","les-cap","les-tee","les-posters"].map(name=>'gdb-university/assets/campus-000/'+name+'.webp'));
protectedPaths.push('gdb-university/assets/atlas-brand/barlow-OFL.txt','gdb-university/assets/atlas-brand/barlow-condensed-900.ttf','gdb-university/assets/atlas-brand/gdb-label.jpg','gdb-university/assets/where-ayybo-tour-atlas.svg');
protectedPaths.push('gdb-university/gdbu.js','gdb-university/assets/gdb-viewing-room.js','gdb-university/assets/gdb-viewing-room.css','gdb-university/assets/gdb-room-core.js','gdb-university/assets/gdb-room-input.js','gdb-university/assets/gdb-room-board.js','our-polaroid-project/trackpad.js');
// Keep the previous version verified for already-open and cached pages.
protectedPaths.push(...legacyCursorCharmAssets);
protectedPaths.push('hq-globe.js','hq-globe-motion.js','hq-cosmos.js','hq-cosmos.css','hq-sky-events.js','hq-portals.js','assets/models/ola-hq-fictional-globe-v8.glb');
protectedPaths.push('assets/models/ola-hq-sculpted-globe-v7.glb');
// Keep the orbital scene paired with its two home entrances.
protectedPaths.push('hq-orbital-scene.js');
protectedPaths.push('hq-orbital-ship.js','assets/models/ola-orbital-vessel-v1.glb');
protectedPaths.push('assets/models/ola-orbital-vessel-v2.glb','assets/models/ola-vessel-reference-material-v2.png');
protectedPaths.push('assets/portals-20261124/worlds-doorway-20261202.webp');
// The public beta has a fixed, reviewed runtime boundary; bind every file to this release.
const worldsFiles=["assets/chill-gardens.webp", "assets/club-hq.webp", "assets/homeroom-hq.webp", "assets/light-lab-ui.webp", "assets/light-reference.webp", "assets/ola-hq-campus.webp", "assets/ola-village-map.webp", "assets/treehouse-room02-20261029-1000.webp", "assets/treehouse-room02-20261029-1672.webp", "assets/village-cinematic.webp", "club006.css", "club006.js", "dialog-keyboard.js", "index.html", "sound.js", "treehouse-presentation.css", "treehouse-presentation.js", "treehouse-retreat.css", "treehouse-retreat.js", "village-experience.css", "village-experience.js", "welcome-experience.css", "welcome-experience.js", "world-scenes.css", "world-scenes.js"];
protectedPaths.push(...worldsFiles.map(path=>'worlds-beta/'+path));
// Bind reviewed GDB project derivatives and their media page to the same release.
protectedPaths.push("gdb-university/assets/gdb-population-02/4-ya-mind-artwork.mp4","gdb-university/assets/gdb-population-02/4-ya-mind-film.mp4","gdb-university/assets/gdb-population-02/4-ya-mind-poster.jpg","gdb-university/assets/gdb-population-02/diva-artwork.mp4","gdb-university/assets/gdb-population-02/diva-film.mp4","gdb-university/assets/gdb-population-02/diva-poster.jpg","gdb-university/media.html");
// Bind the recovered short visual studies without replacing any full-song film.
protectedPaths.push("assets/wave26/clips/i-accept-psychedelic-drop-f9abacf6.mp4","assets/wave26/clips/i-accept-psychedelic-drop-f9abacf6.jpg","assets/wave26/clips/i-accept-wedding-festival-0b45cf66.mp4","assets/wave26/clips/i-accept-wedding-festival-0b45cf66.jpg","assets/wave26/clips/i-accept-the-fine-print-cb753e72.mp4","assets/wave26/clips/i-accept-the-fine-print-cb753e72.jpg");
// Bind the reviewed NEW DANCE and Play Some Records science media.
protectedPaths.push("gdb-university/assets/gdb-population-03/new-dance-artwork.mp4","gdb-university/assets/gdb-population-03/new-dance-film.mp4","gdb-university/assets/gdb-population-03/new-dance-poster.jpg","gdb-university/assets/gdb-population-03/play-some-records-science-artwork.mp4","gdb-university/assets/gdb-population-03/play-some-records-science-film.mp4","gdb-university/assets/gdb-population-03/play-some-records-science-poster.jpg");
// Existing logical protected paths retain exact expected bytes on either delivery origin.
protectedPaths.push('assets/shared/media-delivery.js','assets/shared/media-delivery-core.js','data/media-delivery-config.json','data/media-delivery-manifest.json');
protectedPaths.push('assets/wave26/lettering/wave26-inline-navy.svg','assets/wave26/lettering/wave26-inline-cream.svg','assets/wave26/lettering/BodoniModa-Italic.ttf','assets/wave26/lettering/OFL.txt','assets/wave26/lettering/lettering.css');
protectedPaths.push('la-ola-fc-cover.css','assets/la-ola-fc/clubhouse-entrance-20261202.jpg','assets/deeper/la-ola-fc-crest.png');
for(const path of [...polaroidDocuments,...['document-routes.json','document-root.js','polaroid-shake.js','site-navigation.js','site-navigation.css','portfolio.js','portfolio.css','film-room.js','film-room.css','film-play-request.js','memory-viewer.js','assets/brand16/wordmark-blue.svg'].map(path=>'our-polaroid-project/'+path)])if(!protectedPaths.includes(path))protectedPaths.push(path);
// Current owner-approved launcher identities and app surface styles.
protectedPaths.push('assets/brand-entries/cinema-emblem-white.png','our-polaroid-project/assets/brand16/wordmark-white.svg');
for(const path of ["assets/brand-entries/wave26-wave-only.png", "assets/brand-entries/amor-sunmoon.png", "assets/brand-entries/polaroid-wordmark-white.svg", "assets/brand-entries/la-ola-fc-crest-02.png", "assets/brand-entries/la-ola-fc-wordmark-navy.svg", "assets/brand-entries/la-ola-fc-wordmark-white.svg", "assets/wave26/lettering/wave26-inline-white.svg", "assets/entrances/ola-hq-floating-header-20261007.webp", "our-polaroid-project/assets/brand16/wordmark-blue.svg", "our-polaroid-project/assets/brand16/crest-512.png", "la-ola-cinema-club/assets/brand/la-ola-emblem-v2.webp", "la-ola-cinema-club/assets/brand/la-ola-wordmark-official-v2.webp", "collectibles/assets/brand/current/ola-wordmark-light.svg", "collectibles/assets/brand/current/ola-wordmark-dark.svg", "collectibles/assets/brand/current/wave-emblem.webp", "la-ola-de-amor/assets/loda-wordmark-navy.svg", "la-ola-de-amor/assets/loda-wordmark-cream.svg", "studio/assets/labs-workshop-wide.webp", "app/style.css"])if(!protectedPaths.includes(path))protectedPaths.push(path);
// Bind the standalone Arcade shell to the same normal release verification.
protectedPaths.push(...['arcade-core.4d9f806d0304.mjs','arcade-core.97579da5062b.mjs','arcade-core.e6b254a63eaf.mjs','arcade-core.mjs','arcade-views.102ef0a311aa.mjs','arcade-views.197f16d4b79b.mjs','arcade-views.d8bb8b6e4e9c.mjs','arcade-views.f2fca1c7390e.mjs','arcade-views.mjs','arcade.01838a7e1968.mjs','arcade.030614316cd2.css','arcade.2c267e591368.css','arcade.36300bce9858.mjs','arcade.413c730d692e.mjs','arcade.ace41fa9212e.mjs','arcade.b1b6d373b804.mjs','arcade.c04f33c6c83a.css','arcade.css','arcade.d1cf4335f7cd.css','arcade.d3d90300dbf5.mjs','arcade.mjs','assets/arcade-starter.b35891ac41c0.jpg','assets/hq-horizontal.9e9211ae87e4.webp','assets/ola-favicon.png','assets/ola-globe.webp','assets/ola-hq-lockup.png','assets/ola-touch-icon.png','icon-192.png','icon-512.png','icon.svg','index.html','manifest.webmanifest','sw.js'].map(path=>'studio/arcade/'+path));
protectedPaths.push('studio/index.html','studio/hub.css','studio/hub.mjs','studio/assets/ola-favicon.png','studio/assets/ola-globe.webp','studio/assets/ola-hq-lockup.png','studio/assets/ola-touch-icon.png');
// Bind the reviewed responsive navigation and approved Wave26 family assets.
protectedPaths.push('app/frame-navigation.js','assets/shared/mobile-world-nav.js','assets/shared/mobile-world-nav.css','assets/wave26/brand/family03/wave26-05-horizontal-navy.svg','assets/wave26/brand/family03/wave26-05-horizontal-white.svg','assets/wave26/brand/family03/wave26-01-compact-navy.svg','our-polaroid-project/index.html','assets/brand/type-approved-20261213/Wave26TideDisplay02-BlackItalic-9cbae9023d52.woff','assets/brand/type-approved-20261213/Wave26-OFL.txt','assets/shared/brand-display-type.css','assets/brand/type-approved-20261213/OLAHQTideDisplay08-Bold-3b6ab54be05a.woff','assets/brand/type-approved-20261213/HQ-OFL.txt');
protectedPaths.push('cinema/index.html','wave-26-gifts.html','assets/wave26/gifts/gifts.css','assets/wave26/brand/family03/wave26-01-compact-navy-bb4ebe37369f.png','assets/wave26/brand/family03/wave26-01-compact-white.svg');
protectedPaths.push('assets/wave26/audio/laola-original-01-welcome-to-la-ola-de-amor-c6c71710e395.m4a','assets/wave26/audio/laola-original-02-come-as-you-are-6ee98912d313.m4a','assets/wave26/audio/laola-original-04-gates-open-6a49e6927cc1.m4a','assets/wave26/audio/laola-original-06-la-ola-24665eb7adeb.m4a','assets/wave26/audio/laola-original-08-o-l-a-eb941cf3f5cf.m4a','assets/wave26/audio/laola-original-10-leavin-82e26c05c1d2.m4a','assets/wave26/audio/laola-original-11-love-you-goodnight-f47b1a3a2a1f.m4a');
protectedPaths.push('polaroid/index.html');
// Current app aliases/icons keep both published app route families covered.
protectedPaths.push(...['studio/arcade/arcade-views.c426cc20b655.mjs', 'studio/arcade/arcade.918d4f685275.mjs', 'studio/arcade/assets/brand/approved-20261215/hq-icon-180-0d141cf9c553.png', 'studio/arcade/assets/brand/approved-20261215/hq-icon-192-fb3ef949e5fc.png', 'studio/arcade/assets/brand/approved-20261215/hq-icon-32-07cd9f415c5c.png', 'studio/arcade/assets/brand/approved-20261215/hq-icon-512-2a24195be17f.png', 'studio/arcade/assets/hq-horizontal.cc708d747cc1.webp']);
// Current approved logo bodies; older published asset protections remain above.
protectedPaths.push(...["assets/brand/approved-20261215/amor-icon-32-a8347a80292d.png", "assets/brand/approved-20261215/amor-icon-180-68e2d1577bf1.png", "assets/brand/approved-20261215/fc-icon-32-8739f9b7f0b6.png"]);
protectedPaths.push(...["assets/brand/approved-20261215/hq-01-0a2b499f6500.webp", "assets/brand/approved-20261215/hq-06-3ab292d0fd81.webp", "assets/brand/hq-approved-20261215/horizontal-cc708d747cc1.webp",   "assets/brand/approved-20261215/fc-04-6d85396e399f.webp",  "assets/brand/approved-20261215/fc-05-c87e4a454338.webp", "assets/brand/approved-20261215/fc-05-light-75305ab4798c.webp", "assets/brand/approved-20261215/amor-01-9b05142ab9fc.webp",  "assets/brand/approved-20261215/amor-04-8a418b1acdbe.webp",  "assets/brand/approved-20261215/amor-05-8b8ee64874f5.webp", "assets/brand/approved-20261215/amor-05-light-46fc09f085bd.webp", "assets/brand/approved-20261215/hq-icon-16-9432a1e7f3ce.png", "assets/brand/approved-20261215/hq-icon-32-07cd9f415c5c.png", "assets/brand/approved-20261215/hq-icon-180-0d141cf9c553.png", "assets/brand/approved-20261215/hq-icon-192-fb3ef949e5fc.png", "assets/brand/approved-20261215/hq-icon-512-2a24195be17f.png", "fpl-publication.html", "la-ola-fc-cover.css", "la-ola-de-amor/photos/index.html", "la-ola-de-amor/behind-the-wave/index.html", "la-ola-de-amor/manifest.webmanifest", "la-ola-de-amor/scan/manifest.webmanifest"]);
// Every changed current-logo runtime surface joins exact protected HTTP verification.
protectedPaths.push(...["app/app.js", "app/index.html", "app/manifest.webmanifest", "app/style.css", "archive.html", "assets/brand/approved-20261215/amor-01-9b05142ab9fc.webp", "assets/brand/approved-20261215/amor-04-8a418b1acdbe.webp", "assets/brand/approved-20261215/amor-05-8b8ee64874f5.webp", "assets/brand/approved-20261215/amor-05-light-46fc09f085bd.webp", "assets/brand/approved-20261215/amor-icon-180-68e2d1577bf1.png", "assets/brand/approved-20261215/amor-icon-32-a8347a80292d.png", "assets/brand/approved-20261215/fc-04-6d85396e399f.webp", "assets/brand/approved-20261215/fc-05-c87e4a454338.webp", "assets/brand/approved-20261215/fc-05-light-75305ab4798c.webp", "assets/brand/approved-20261215/fc-icon-32-8739f9b7f0b6.png", "assets/brand/approved-20261215/hq-01-0a2b499f6500.webp", "assets/brand/approved-20261215/hq-06-3ab292d0fd81.webp", "assets/brand/approved-20261215/hq-icon-16-9432a1e7f3ce.png", "assets/brand/approved-20261215/hq-icon-180-0d141cf9c553.png", "assets/brand/approved-20261215/hq-icon-192-fb3ef949e5fc.png", "assets/brand/approved-20261215/hq-icon-32-07cd9f415c5c.png", "assets/brand/approved-20261215/hq-icon-512-2a24195be17f.png", "assets/brand/hq-approved-20261215/horizontal-cc708d747cc1.webp", "assets/shared/hq-identity.css", "assets/shared/hq-return.js", "capybara-wave.html", "contact.html", "fpl-league-hq.html", "fpl-publication.html", "fpl-wave.html", "index.html", "la-ola-de-amor/app.js", "la-ola-de-amor/behind-the-wave/index.html", "la-ola-de-amor/experience-v2.css", "la-ola-de-amor/index.html", "la-ola-de-amor/manifest.webmanifest", "la-ola-de-amor/photos/index.html", "la-ola-de-amor/scan/guide/index.html", "la-ola-de-amor/scan/index.html", "la-ola-de-amor/scan/manifest.webmanifest", "la-ola-de-amor/scan/sw.js", "la-ola-fc-cover.css", "lab/arcade/arcade-views.c426cc20b655.mjs", "lab/arcade/arcade-views.mjs", "lab/arcade/arcade.918d4f685275.mjs", "lab/arcade/arcade.mjs", "lab/arcade/assets/brand/approved-20261215/hq-icon-180-0d141cf9c553.png", "lab/arcade/assets/brand/approved-20261215/hq-icon-192-fb3ef949e5fc.png", "lab/arcade/assets/brand/approved-20261215/hq-icon-32-07cd9f415c5c.png", "lab/arcade/assets/brand/approved-20261215/hq-icon-512-2a24195be17f.png", "lab/arcade/assets/hq-horizontal.cc708d747cc1.webp", "lab/arcade/index.html", "lab/arcade/manifest.webmanifest", "lab/arcade/sw.js", "lab/index.html", "lab/wave-relay/index.html", "more-waves.html", "offbrand-wave.html", "orientation.html", "publish.html", "studio/arcade/arcade-views.c426cc20b655.mjs", "studio/arcade/arcade-views.mjs", "studio/arcade/arcade.918d4f685275.mjs", "studio/arcade/arcade.mjs", "studio/arcade/assets/brand/approved-20261215/hq-icon-180-0d141cf9c553.png", "studio/arcade/assets/brand/approved-20261215/hq-icon-192-fb3ef949e5fc.png", "studio/arcade/assets/brand/approved-20261215/hq-icon-32-07cd9f415c5c.png", "studio/arcade/assets/brand/approved-20261215/hq-icon-512-2a24195be17f.png", "studio/arcade/assets/hq-horizontal.cc708d747cc1.webp", "studio/arcade/index.html", "studio/arcade/manifest.webmanifest", "studio/arcade/sw.js", "studio/index.html", "studio/wave-relay/index.html", "wave-26.html", "what-wave.html", "willpwr-wave.html", "wu-wei-wave.html"]);
verifyLabStandalone(output,labProjection.standaloneHashes);
verifyPublicGames(output,labProjection.gameHashes);
console.log('Canonical Lab navigation checked in',verifyLabNavigation(output),'compiled HTML documents');
// Exact clean public exports of the newly approved Collectibles family.
protectedPaths.push(...["assets/brand/collectibles-approved-20261215/collectibles-01-compact-on-dark-a4898c9f9f3191af.svg", "assets/brand/collectibles-approved-20261215/collectibles-02-badge-on-dark-30e68101b7aa9f14.svg", "assets/brand/collectibles-approved-20261215/collectibles-03-stacked-on-dark-738865ca702d9c42.svg", "assets/brand/collectibles-approved-20261215/collectibles-04-wordmark-on-dark-1cadbfd21ccee5b1.svg", "assets/brand/collectibles-approved-20261215/collectibles-05-horizontal-on-dark-9dc653f165a38582.svg", "assets/brand/collectibles-approved-20261215/collectibles-06-main-on-dark-ce7c9e414c6fc8b0.svg", "assets/brand/collectibles-approved-20261215/collectibles-01-compact-on-light-a4898c9f9f3191af.svg", "assets/brand/collectibles-approved-20261215/collectibles-02-badge-on-light-86ff8f9600aabd1c.svg", "assets/brand/collectibles-approved-20261215/collectibles-03-stacked-on-light-c01eaf8cb92939fe.svg", "assets/brand/collectibles-approved-20261215/collectibles-04-wordmark-on-light-8171261fe8568d86.svg", "assets/brand/collectibles-approved-20261215/collectibles-05-horizontal-on-light-e500c31bc7853be0.svg", "assets/brand/collectibles-approved-20261215/collectibles-06-main-on-light-f5ca2131f4ed07b4.svg"]);
protectedPaths.push(...["assets/brand/collectibles-horizontal-20261215/collectibles-horizontal-on-dark-79c74d7eff52.png", "assets/brand/collectibles-horizontal-20261215/collectibles-horizontal-on-light-016d3fe880f9.png", "collectibles/assets/navigation/ola-blue-20261215/club-world-cup-2025-d5e70d7a4442.png", "collectibles/assets/navigation/ola-blue-20261215/fifa-world-cup-26-86ddb0c0f976.png"]);
// Exact accepted R9.13 gameplay-preview aliases; keep game HTML outside the app cache.
protectedPaths.push(...['studio/arcade/arcade-views.d95be7e33691.mjs', 'lab/arcade/arcade-views.d95be7e33691.mjs', 'studio/arcade/arcade.5e9f3e8fb297.mjs', 'lab/arcade/arcade.5e9f3e8fb297.mjs', 'studio/arcade/arcade.eda61fad82cc.css', 'lab/arcade/arcade.eda61fad82cc.css', 'studio/arcade/assets/wave-relay-gameplay.15c5e997e350.png', 'lab/arcade/assets/wave-relay-gameplay.15c5e997e350.png']);
// New immutable aliases of the exact reviewed R9.12 component; retain every older path.
protectedPaths.push(...['studio/arcade/arcade-views.0a1c1c628d26.mjs', 'lab/arcade/arcade-views.0a1c1c628d26.mjs', 'studio/arcade/arcade.5d6baaf63416.css', 'lab/arcade/arcade.5d6baaf63416.css', 'studio/arcade/arcade.d77c0327c1b4.mjs', 'lab/arcade/arcade.d77c0327c1b4.mjs']);
// Exact first-party sports category marks; retain all prior protected artwork.
protectedPaths.push(...[
 'collectibles/assets/navigation/organization/fifa-f946d8250871.png',
 'collectibles/assets/navigation/organization/golf-6b48599db057.svg',
 'collectibles/assets/navigation/organization/mlb-8eb13f1aee1e.svg',
 'collectibles/assets/navigation/organization/nfl-6b8162747a0a.png',
 'collectibles/assets/navigation/organization/premier-197e2195bb39.svg'
]);
// Exact reviewed all-14 category additions; preserve the five published sports marks.
protectedPaths.push(...[
 'collectibles/assets/navigation/ola-20261215/basketball-1fa48e0a2322.svg',
 'collectibles/assets/navigation/ola-20261215/club-world-cup-3d77f55744b6.jpg',
 'collectibles/assets/navigation/ola-20261215/world-cup-95ef95ab475b.svg'
]);
protectedPaths.push(...['studio/arcade/arcade-views.8188cde8d4d7.mjs', 'studio/arcade/arcade.5b50e33455ba.css', 'studio/arcade/arcade.e9576e5a83db.mjs', 'studio/arcade/assets/wave-relay-gameplay.93232963f854.png', 'lab/arcade/arcade-views.8188cde8d4d7.mjs', 'lab/arcade/arcade.5b50e33455ba.css', 'lab/arcade/arcade.e9576e5a83db.mjs', 'lab/arcade/assets/wave-relay-gameplay.93232963f854.png']);
protectedPaths.push('private-tools/index.html','private-tools/vault.json');
protectedPaths.push('gdb-university/index.html','gdb-university/gdbu.css','wheres-ayybo/index.html');
protectedPaths.push('wheres-ayybo/assets/where-ayybo-preview.png');
protectedPaths.push(...['where-ayybo-share-20261217-v2.png','where-ayybo-icon-20261217.png','where-ayybo-favicon-20261217.png'].map(name=>'wheres-ayybo/assets/'+name));
for(const name of ['index.html','faculty.html','club-science.html','dancefloor-physics.html','low-end-studies.html','academics.html']){const path='gdb-university/'+name;if(!protectedPaths.includes(path))protectedPaths.push(path);}
protectedPaths.push('assets/brand-entries/polaroid-cutout-5817e84d33f7.png');
protectedPaths.push(...['pop-quiz.mp4','pop-quiz.jpg','pop-quiz.en.vtt'].map(name=>'gdb-university/assets/pop-quiz/'+name));
protectedPaths.push(...['pop-quiz-dean.mp4','pop-quiz-dean.jpg','pop-quiz-dean.en.vtt'].map(name=>'gdb-university/assets/pop-quiz/'+name));
protectedPaths.push('gdb-university/store.html','assets/shared/gdb-engagement.js');
protectedPaths.push('gdb-university/records.html','gdb-university/records.css');
protectedPaths.push('gdb-university/faculty.css',...['ayybo','chris-lorenzo','chris-lake','pawsa','cloonee'].map(name=>'gdb-university/assets/faculty-202612/'+name+'.jpg'));
protectedPaths.push(...["warehouse-night","orientation-front","orientation-back","low-end-front","low-end-back","record-ring","folding-fan"].map(name=>'gdb-university/assets/after-hours/'+name+'.webp'));
protectedPaths.push(...['arcade-views.b4e3b6c086db.mjs','arcade.513e1321f2de.mjs','arcade.f21e3febf4e7.css','assets/wave-relay-classic.d2a1f73c836e.jpg'].flatMap(name=>['studio/arcade/'+name,'lab/arcade/'+name]));
protectedPaths.push(...labProjection.publicPaths,'studio/001/index.html','studio/wave-relay/index.html','studio/games/index.html','studio/flight/index.html','studio/binhola/index.html');
protectedPaths.push('gdb-university/assets/artist-feed.css','gdb-university/assets/artist-feed.js','gdb-university/assets/artist-feed.json');
protectedPaths.push(...JSON.parse(readFileSync('gdb-university/assets/artist-feed.json','utf8')).items.map(item=>'gdb-university/'+item.thumbnail));
protectedPaths.push('assets/shared/gdb-bulletin.css','assets/shared/gdb-bulletin.js',...['recap-tobehonest.png','recap-nights-that-traveled.png','recap-still-in-the-groove.png'].map(name=>'gdb-university/assets/bulletin-202611/'+name));
// Protect the exact approved three-review source, artwork and live journal additions.
for(const path of ["la-ola-cinema-club/data/films.json", "la-ola-cinema-club/data/artwork.json", "la-ola-cinema-club/data/review-coverage.json", "la-ola-cinema-club/data/recaps-2026.json", "la-ola-cinema-club/data/recaps-history.json", "la-ola-cinema-club/all-films.html", "la-ola-cinema-club/assets/cards/club-avengers-doomsday-approved-v20261231.png", "la-ola-cinema-club/films/avengers-doomsday-club-avengers-doomsday/index.html", "la-ola-cinema-club/assets/cards/club-pendulum-approved-v20261231.png", "la-ola-cinema-club/films/pendulum-club-pendulum/index.html", "la-ola-cinema-club/assets/cards/club-the-debut-approved-v20261231.png", "la-ola-cinema-club/films/the-debut-club-the-debut/index.html"])if(!protectedPaths.includes(path))protectedPaths.push(path);
const hashes = Object.fromEntries(protectedPaths.map(path => [path, mediaProjection.hashes[path] || createHash('sha256').update(readFileSync(join(output,path))).digest('hex')]));
Object.assign(hashes,mediaProjection.hashes);
const fpl = JSON.parse(readFileSync(join(output,'data/fpl/league-18767.json'),'utf8'));
const release = {schema:'ola-hq-release-v1', source_sha:source, workflow_run_id:process.env.GITHUB_RUN_ID || null, football_refresh_mode:footballPolicy.mode, built_at:new Date().toISOString(), fpl_fetched_at:fpl.meta.fetched_at, protected_sha256:hashes,...(mediaProjection.enabled?{media_delivery:mediaProjection.bindings}:{})};
writeFileSync(join(output,'release.json'), JSON.stringify(release,null,2)+'\n');
console.log('Public projection built from', source, 'with', protectedPaths.length, 'protected file hashes');

