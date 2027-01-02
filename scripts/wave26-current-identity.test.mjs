import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {projectCurrentWave26Identity,wave26Identity} from './wave26-brand-projection.mjs';
import {createHash} from 'node:crypto';
import {withWorldTopBar,withHQReturn,withWorldCursor} from './shared-world-style.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sha=b=>createHash('sha256').update(b).digest('hex');
const image='assets/wave26/brand/current/main06-b589218e7875.png',delivery='assets/wave26/brand/current/main06-d55cdd38d937.webp',icon='assets/wave26/brand/current/main06-icon180-67044df0415c.png',css='assets/wave26/brand/current/identity.css';
const sample='<html><head><link data-ola-hq-return-style></head><body><header class="site-head"></header></body></html>';
test('owner-approved Main06 source is exact and complete while reviewed web delivery is protected',()=>{
 const b=readFileSync(new URL('../'+image,import.meta.url)),html=read('wave-26.html');
 assert.equal(b.length,1718653);assert.equal(sha(b),'b589218e78752295c808ee95a31cda006f8e3fae999d4c24c2763ed58bbb7732');
 assert.equal(b.readUInt32BE(16),1254);assert.equal(b.readUInt32BE(20),1254);assert.equal(b[24],8);assert.equal(b[25],6);
 const hero=html.match(/<img class="wave26-approved-hero wave26-current-main"[^>]+>/)?.[0];assert(hero);assert(hero.includes('src="'+delivery+'"'));assert(hero.includes('width="1254" height="1254"'));assert(hero.includes('fetchpriority="high"'));
 assert(!html.includes('/brand/family03/'));assert.equal((html.match(/https:\/\/suno.com\/@wave26/g)||[]).length,2);
 const build=read('scripts/build-public-site.mjs');assert(build.includes("protectedPaths.push('"+delivery+"','"+icon+"','"+css+"')"));
 const style=read(css);assert.match(style,/aspect-ratio:1;object-fit:contain/);assert.match(style,/clip-path:none;mask-image:none;border-radius:0/);assert(!style.includes('object-fit:cover'));
});
for(const route of ['wave-26.html','wave-26-gifts.html'])test('existing Wave navigation retains destinations and uses accessible raised26: '+route,()=>{
 const out=withWorldTopBar(sample,route);assert.equal((out.match(/data-ola-world-top /g)||[]).length,1);
 assert(out.includes('href="index.html" aria-label="Back to OLA HQ"'));assert(out.includes('href="wave-26.html"'));
 assert(out.includes('role="img" aria-label="Wave26"'));assert(out.includes('WAVE<sup>26</sup>'));
 assert.equal((out.match(/data-wave26-current-type/g)||[]).length,1);assert(out.includes(css+'?v='+sha(read(css)).slice(0,12)));
 assert.equal(withWorldTopBar(out,route),out);
 const authored=read(route),compiled=withWorldTopBar(withHQReturn(authored,route,'a'.repeat(40)),route);assert.equal((compiled.match(/data-wave26-current-type/g)||[]).length,1);
});
test('all unrelated shared world headers remain byte-exact and PNUT remains exempt',()=>{
 const expected={'collectibles/index.html':'9128b9fe4a28ab42fe50c3fb8a3d11ea02571438122743bea96a4f418023d974','simulation-wave/index.html':'be3d4bd41a690ce49680107fc759197037dcad548186f4edeafd0c725f2f0737','gdb-university/index.html':'5fbc6c00a3b82cbd46f0a00a7af54e4f93f2f3f5f05b49f674ca4770e415d2c2','gdb-university/faculty.html':'5fbc6c00a3b82cbd46f0a00a7af54e4f93f2f3f5f05b49f674ca4770e415d2c2','la-ola-cinema-club/films/example/index.html':'9c8200e2542654844d87ad1cc1fd683116da9d90e46350657d0234d8b7e782c4','lab/pnut/index.html':'5fbc6c00a3b82cbd46f0a00a7af54e4f93f2f3f5f05b49f674ca4770e415d2c2','la-ola-de-amor/index.html':'abb90fe38ee5a85e346e5366e205b377d48867cdd283da9a8a6d6f6d3a16f3de','fpl-wave.html':'de4071341a96b923c987198f725b2919d1d0a8e2de7de7ae07c172862b2633f9'};
 for(const[p,h]of Object.entries(expected))assert.equal(sha(withWorldTopBar(sample,p)),h,p);
 assert.equal(withHQReturn(sample,'lab/pnut/index.html','a'.repeat(40)),sample);assert.equal(withWorldCursor(sample,'lab/pnut/index.html','a'.repeat(40)),sample);
});
test('music art, scripts, view controls and unrelated links retain their accepted source contract',()=>{
 const html=read('wave-26.html'),player=read('assets/wave26/player.js'),sea=read('assets/wave26/night-sea.css');
 assert(html.includes('player.js?v='+sha(player).slice(0,12)));assert(html.includes('night-sea.css?v='+sha(sea).slice(0,12)));
 const playerStyle=read('assets/wave26/player.css'),albumFilter='<label for="visualAlbum">Album <select id="visualAlbum"><option value="all">All albums and shows</option></select></label>';
 assert(html.includes('player.css?v='+sha(playerStyle).slice(0,12)));assert(html.includes(albumFilter));
 const preservedHtml=html.replace('player.js?v='+sha(player).slice(0,12),'player.js?v=9f1a8a832145').replace('night-sea.css?v='+sha(sea).slice(0,12),"night-sea.css?v=c22b7af5a9a8").replace('player.css?v='+sha(playerStyle).slice(0,12),'player.css?v=wave26-source-clips-20261203').replace(albumFilter,'');
 const preserved=[...preservedHtml.matchAll(/<img\b[^>]+>|<source\b[^>]+>|<script\b[^>]*>[\s\S]*?<\/script>|\b(?:data-open|data-back|id|href)="[^"]*"/g)].map(m=>m[0]).filter(t=>!t.includes('/brand/family03/')&&!t.includes('/brand/current/')&&!/https:\/\/suno.com\/@(?:ola_hq|wave26)/.test(t));
 assert.equal(sha(JSON.stringify(preserved)),'ed9018c1b512832f552663e3699fef6c2207d70cdbd8ea7e9089467f1d46a70e');
 assert.match(html,/<button class="hero-story-btn" id="openWaveStory" aria-haspopup="dialog"/);assert.match(html,/<dialog class="story-dialog" id="waveStory">/);
 assert.match(read(css),/BodoniModa-Italic.ttf/);assert.match(read(css),/original raster lettering's font remains unidentified/);assert(!read(css).includes('Tide Display02'));
});

function projectionFixture(){const root=mkdtempSync(join(tmpdir(),'wave26-identity-'));for(const row of Object.values(wave26Identity)){const target=join(root,row.path);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,readFileSync(new URL('../'+row.path,import.meta.url)));}writeFileSync(join(root,'wave-26.html'),read('wave-26.html'));writeFileSync(join(root,'legacy-unrelated.svg'),'existing original');return root;}
test('new identity projection retains exact source in Git and removes only its unneeded full-size output copy',()=>{const root=projectionFixture();try{const r=projectCurrentWave26Identity(root);assert.equal(r.sourceOnly,image);assert(!existsSync(join(root,image)));for(const row of [wave26Identity.delivery,wave26Identity.icon])assert.equal(sha(readFileSync(join(root,row.path))),row.sha256);assert.equal(readFileSync(join(root,'legacy-unrelated.svg'),'utf8'),'existing original');assert.equal(sha(readFileSync(new URL('../'+image,import.meta.url))),wave26Identity.source.sha256);}finally{rmSync(root,{recursive:true,force:true});}});
test('identity projection rejects a changed delivery body before removing its original output copy',()=>{const root=projectionFixture();try{writeFileSync(join(root,delivery),'changed');assert.throws(()=>projectCurrentWave26Identity(root),/Unreviewed Wave26 identity body/);assert(existsSync(join(root,image)));}finally{rmSync(root,{recursive:true,force:true});}});
test('identity projection rejects dangling original references before output removal',()=>{const root=projectionFixture();try{writeFileSync(join(root,'wave-26.html'),read('wave-26.html')+'<img src="'+image+'">');assert.throws(()=>projectCurrentWave26Identity(root),/Unbound Wave26 identity delivery references/);assert(existsSync(join(root,image)));}finally{rmSync(root,{recursive:true,force:true});}});

test('active website, app and gifts placements use the current Wave26 identity without changing routes',()=>{
 const root=read('index.html'),app=read('app/index.html'),js=read('app/app.js'),gifts=read('wave-26-gifts.html'),style=read(css);
 const semantic='<span class="wave26-brand-name" aria-hidden="true"><span data-wave26-word="WAVE"><sup data-wave26-number="26"></sup></span></span><span class="launcher-brand-name">Wave26</span>';
 for(const [name,html,prefix] of [['root',root,''],['app',app,'../'],['gifts',gifts,'']]){
  assert.equal((html.match(/data-wave26-current-type/g)||[]).length,1,name);
  assert(html.includes('href="'+prefix+css+'?v='+sha(style).slice(0,12)+'"'),name);
  assert.doesNotMatch(html,/assets\/wave26\/brand\/family03\//,name);
 }
 assert(root.includes('<a class="room" href="wave-26.html">'));assert(root.includes('src="assets/portals-20261124/wave26-f7b12fafa8f2.webp"'));
 assert(root.includes('<h2 class="launcher-brand-title">'+semantic+'</h2>'));
 assert(app.includes('data-world="wave26" data-tier="main" type="button"'));assert(app.includes('src="../assets/portals-20261124/wave26-f7b12fafa8f2.webp"'));
 assert(app.includes('<strong class="launcher-brand-title">'+semantic+'</strong>'));
 assert(app.includes('app.js?v='+sha(js).slice(0,12)));assert.doesNotMatch(js,/assets\/wave26\/brand\/family03\//);
 assert.match(js,/wave26: \{ name: 'Wave26', path: 'wave-26\.html', parent: null \}/);
 assert(gifts.includes('href="#w26-gift-top" aria-label="WAVE26 song gifts"'));
 assert(gifts.includes('<span class="wave26-brand-name" aria-hidden="true"><span aria-hidden="true">WAVE<sup>26</sup></span></span>'));
 assert(gifts.includes('<link rel="icon" type="image/png" sizes="180x180" href="'+icon+'">'));
 assert(gifts.includes('<link rel="apple-touch-icon" sizes="180x180" href="'+icon+'">'));
 assert.match(style,/\.launcher-brand-title>\.wave26-brand-name\{[^}]*color:inherit/);
 assert.match(style,/\[data-wave26-word\]::before\{content:attr\(data-wave26-word\)\}/);
 assert.match(style,/\[data-wave26-number\]::before\{content:attr\(data-wave26-number\)\}/);
 assert.match(style,/#world-label\.has-world-brand>\.wave26-brand-name\{[^}]*white-space:nowrap/);
 assert.match(style,/\.w26-gift-brand>\.wave26-brand-name\{[^}]*font-size:/);
});

// Use the exact V2 raster glyphs rather than a visually similar typeface.
test('V2 Wordmark04 uses untouched transparent artwork on light and dark surfaces',()=>{
 const rows=[['assets/wave26/brand/current/wordmark04-navy-cb4437ea53ac.png','cb4437ea53ac52f4746b05470e1d45e6d813c198fb31301a2cd929bc95e8aff8',46058],['assets/wave26/brand/current/wordmark04-white-3eb7d5714c18.png','3eb7d5714c18a638e30f716df11133ec2a41ba64b5feb132813e771fc73f4882',32688]];
 for(const [path,hash,bytes] of rows){const b=readFileSync(new URL('../'+path,import.meta.url));assert.equal(b.length,bytes);assert.equal(sha(b),hash);assert.equal(b.readUInt32BE(16),1280);assert.equal(b.readUInt32BE(20),340);assert.equal(b[25],6);assert(read('scripts/build-public-site.mjs').includes(path));}
 const style=read(css);assert(style.includes('aspect-ratio:1280/340;background-image:url("./wordmark04-navy-cb4437ea53ac.png")'));assert(style.includes('background-image:url("./wordmark04-white-3eb7d5714c18.png")'));assert.match(style,/\.wave26-brand-name>span\{[^}]*clip-path:inset\(50%\)/);assert.match(style,/\.great-wave-banner h2>\.wave26-brand-name\{width:100%/);assert.match(style,/forced-colors:active/);assert(style.includes('.w26-gift-brand>.wave26-brand-name{background-image:url("./wordmark04-white-3eb7d5714c18.png")}'));
});
test('engraved listening-deck nameplate updated without modifying playback logic or geometry',()=>{
 const art='assets/wave26/wave26-boombox-21375a4ef4e4.webp',old='assets/wave26/wave26-boombox-20261126.webp',player=read('assets/wave26/player.js'),file=readFileSync(new URL('../'+art,import.meta.url));
 assert.equal(sha(file),'21375a4ef4e41bdc6dd09f49f9ec3fcc29d9b8c8d3139d903a95c3795c745052');assert.equal(file.length,658070);
 assert.match(player,/boombox-art" src="assets\/wave26\/wave26-boombox-21375a4ef4e4\.webp" width="1672" height="941"/);
 assert.equal(sha(readFileSync(new URL('../'+old,import.meta.url))),'b8c905dbef93efc8e7414766406887e41a481b670cf61df83e0315db94e83a94');
 assert(read('scripts/build-public-site.mjs').includes(art));assert(read('wave-26.html').includes('player.js?v='+sha(player).slice(0,12)));
 const additions=[
  `import {createAlbumTheme} from './album-theme.js?v=${sha(read('assets/wave26/album-theme.js')).slice(0,12)}';`,
  "const albumTheme=createAlbumTheme();",
  " // Only an open, valid album owns the page atmosphere; any other route restores the world.",
  " const selectedAlbum=view==='albums'?albumById.get(album):null;",
  " album=selectedAlbum?.id??null;",
  " if(!selectedAlbum)albumTheme.reset();else void albumTheme.open(selectedAlbum);"
 ];
 const lines=player.split('\n');for(const line of additions)assert.equal(lines.filter(x=>x===line).length,1,line);
 // The new Visual Vault owns only its old render/route regions. The accepted
 // deck, playback controls, song lists and event handlers stay byte-identical.
 assert(player.includes('visual-room.js?v='+sha(read('assets/wave26/visual-room.js')).slice(0,12)));
 assert(player.includes('catalog.js?v='+sha(read('assets/wave26/catalog.js')).slice(0,12)));assert(player.includes('audio-session.js?v='+sha(read('assets/wave26/audio-session.js')).slice(0,12)));
 assert(read('assets/wave26/catalog.js').includes('https://suno.com/album/eb818287-0b7d-4578-8f78-a38578066134'));
 const stable=[
  player.slice(0,player.indexOf('function navigate(')).replace(/^import \{buildVisualEntries,visualGroups,visualKindLabel,filmHash,filmRoute,createVisualRoom\} from '\.\/visual-room\.js\?v=[a-f0-9]+';\n/m,''),
  player.slice(player.indexOf("window.addEventListener('popstate',restore);"),player.indexOf('const allVisuals=')),
  player.slice(player.indexOf('const versions='),player.indexOf('function update(s){')),
  player.slice(player.indexOf('function update(s){')).replace('\n visualRoom.update(s);','')
 ];
 // Only the two version pins and the album/playlist label changed in these slices.
 const normalized=stable.map(s=>s.replace('catalog.js?v='+sha(read('assets/wave26/catalog.js')).slice(0,12),'catalog.js?v=0bf8c4dda8b3').replace('audio-session.js?v='+sha(read('assets/wave26/audio-session.js')).slice(0,12),'audio-session.js?v=7931499ebf0d').replace("data-external-listen>${a.suno.startsWith('https://suno.com/album/')?'Suno album':'Suno playlist'}</a>",'data-external-listen>Suno playlist</a>'));
 assert.deepEqual(normalized.map(sha),['1284dc0fe109d740a382b885dba95761b9d5fe0e918ab3167e4353d122b05f08','832911a25a73f024f48fc9b88543adb5b571eb68e26f0b2e7c5b4bded1bed941','e8605098b6870aa9baf9ebe931db4aa78320ca92ea3c3538771ba0f5f9d92f00','5eedad097a3a578ddb90cf2f0793ed27ebe5ab8990f1bcc59ff692e220f8fb85']);
 const route=player.slice(player.indexOf('function navigate('),player.indexOf('function restore(')).replace('replace=false,preserveHash=false','replace=false').replace('if(!preserveHash&&location.hash!==hash)','if(location.hash!==hash)');
 assert.equal(sha(route),'c2b7a0c3a4a189c179d613287aa5e04ee1631670dc60def0c732354c1693b1e0');
});

test('home and app share the refreshed illustrated world entrance and preserve the original entrance art',()=>{
 const art='assets/portals-20261124/wave26-f7b12fafa8f2.webp';assert.equal(sha(readFileSync(new URL('../'+art,import.meta.url))),'f7b12fafa8f239ef864d09b9d76984315f6969d10eebd6e8870811a5643a58ca');assert.equal(sha(readFileSync(new URL('../assets/portals-20261124/wave26.jpg',import.meta.url))),'4ec6e6bc1c1066cb71a35d2f4bfddda9e773f0d5b2dd2a7341151af5753b474d');assert(read('index.html').includes('src="'+art+'"'));assert(read('app/index.html').includes('src="../'+art+'"'));assert(read('scripts/build-public-site.mjs').includes(art));
});
