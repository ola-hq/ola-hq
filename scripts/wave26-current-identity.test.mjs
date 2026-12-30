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
 const authored=read('wave-26.html'),compiled=withWorldTopBar(withHQReturn(authored,route,'a'.repeat(40)),route);assert.equal((compiled.match(/data-wave26-current-type/g)||[]).length,1);
});
test('all unrelated shared world headers remain byte-exact and PNUT remains exempt',()=>{
 const expected={'collectibles/index.html':'9128b9fe4a28ab42fe50c3fb8a3d11ea02571438122743bea96a4f418023d974','simulation-wave/index.html':'be3d4bd41a690ce49680107fc759197037dcad548186f4edeafd0c725f2f0737','gdb-university/index.html':'5fbc6c00a3b82cbd46f0a00a7af54e4f93f2f3f5f05b49f674ca4770e415d2c2','gdb-university/faculty.html':'5fbc6c00a3b82cbd46f0a00a7af54e4f93f2f3f5f05b49f674ca4770e415d2c2','la-ola-cinema-club/films/example/index.html':'9c8200e2542654844d87ad1cc1fd683116da9d90e46350657d0234d8b7e782c4','lab/pnut/index.html':'5fbc6c00a3b82cbd46f0a00a7af54e4f93f2f3f5f05b49f674ca4770e415d2c2','la-ola-de-amor/index.html':'abb90fe38ee5a85e346e5366e205b377d48867cdd283da9a8a6d6f6d3a16f3de','fpl-wave.html':'de4071341a96b923c987198f725b2919d1d0a8e2de7de7ae07c172862b2633f9'};
 for(const[p,h]of Object.entries(expected))assert.equal(sha(withWorldTopBar(sample,p)),h,p);
 assert.equal(withHQReturn(sample,'lab/pnut/index.html','a'.repeat(40)),sample);assert.equal(withWorldCursor(sample,'lab/pnut/index.html','a'.repeat(40)),sample);
});
test('music art, scripts, view controls and unrelated links retain their accepted source contract',()=>{
 const html=read('wave-26.html');
 const preserved=[...html.matchAll(/<img\b[^>]+>|<source\b[^>]+>|<script\b[^>]*>[\s\S]*?<\/script>|\b(?:data-open|data-back|id|href)="[^"]*"/g)].map(m=>m[0]).filter(t=>!t.includes('/brand/family03/')&&!t.includes('/brand/current/')&&!/https:\/\/suno.com\/@(?:ola_hq|wave26)/.test(t));
 assert.equal(sha(JSON.stringify(preserved)),'ae3dae953f4558091de4eb43a602c4a936936cbe89f9361f7b2cf49da1de312a');
 assert.match(html,/<button class="hero-story-btn" id="openWaveStory" aria-haspopup="dialog"/);assert.match(html,/<dialog class="story-dialog" id="waveStory">/);
 assert.match(read(css),/BodoniModa-Italic.ttf/);assert.match(read(css),/original raster lettering's font remains unidentified/);assert(!read(css).includes('Tide Display02'));
});

function projectionFixture(){const root=mkdtempSync(join(tmpdir(),'wave26-identity-'));for(const row of Object.values(wave26Identity)){const target=join(root,row.path);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,readFileSync(new URL('../'+row.path,import.meta.url)));}writeFileSync(join(root,'wave-26.html'),read('wave-26.html'));writeFileSync(join(root,'legacy-unrelated.svg'),'existing original');return root;}
test('new identity projection retains exact source in Git and removes only its unneeded full-size output copy',()=>{const root=projectionFixture();try{const r=projectCurrentWave26Identity(root);assert.equal(r.sourceOnly,image);assert(!existsSync(join(root,image)));for(const row of [wave26Identity.delivery,wave26Identity.icon])assert.equal(sha(readFileSync(join(root,row.path))),row.sha256);assert.equal(readFileSync(join(root,'legacy-unrelated.svg'),'utf8'),'existing original');assert.equal(sha(readFileSync(new URL('../'+image,import.meta.url))),wave26Identity.source.sha256);}finally{rmSync(root,{recursive:true,force:true});}});
test('identity projection rejects a changed delivery body before removing its original output copy',()=>{const root=projectionFixture();try{writeFileSync(join(root,delivery),'changed');assert.throws(()=>projectCurrentWave26Identity(root),/Unreviewed Wave26 identity body/);assert(existsSync(join(root,image)));}finally{rmSync(root,{recursive:true,force:true});}});
test('identity projection rejects dangling original references before output removal',()=>{const root=projectionFixture();try{writeFileSync(join(root,'wave-26.html'),read('wave-26.html')+'<img src="'+image+'">');assert.throws(()=>projectCurrentWave26Identity(root),/Unbound Wave26 identity delivery references/);assert(existsSync(join(root,image)));}finally{rmSync(root,{recursive:true,force:true});}});
