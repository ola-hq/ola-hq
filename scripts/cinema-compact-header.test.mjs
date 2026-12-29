import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withHQReturn,withWorldTopBar} from './shared-world-style.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const doors=['index.html','reviews/index.html','find-your-next-watch/index.html','recaps/index.html','about/index.html'];
test('five Cinema doors keep their native identity and HQ return without compiler duplication',()=>{
 for(const door of doors){
  const path='la-ola-cinema-club/'+door, html=read(path);
  const compiled=withWorldTopBar(withHQReturn(html,path,'revision'),path);
  assert.doesNotMatch(compiled,/data-ola-world-top/);
  assert.equal((compiled.match(/class="cinema-header-hq"/g)||[]).length,1);
  assert.match(compiled,/class="brand"/);assert.match(compiled,/la-ola-emblem-v2.webp/);
  assert.match(compiled,/data-cinema-compact-header/);assert.match(compiled,/class="site-nav"/);
  assert.match(compiled,/assets\/club.js/);
  assert.match(read('la-ola-cinema-club/assets/club.js'),/mobile-navigation.js/);
  assert.equal(withWorldTopBar(compiled,path),compiled);
  const href=compiled.match(/class="cinema-header-hq" href="([^"]+)"/)[1];
  for(const base of ['https://ola-hq.com/','https://ola-hq.github.io/ola-hq/'])
   assert.equal(new URL(href,new URL(path,base)).href,base);
 }
});
test('deep Cinema films retain the shared parent navigation and unmarked content cannot opt out',()=>{
 const html='<head data-ola-hq-return-style></head><body><header>Film</header></body>';
 for(const path of ['la-ola-cinema-club/films/primate/index.html','la-ola-cinema-club/stats/index.html','la-ola-cinema-club/reviews/index.html'])
  assert.match(withWorldTopBar(html,path),/data-ola-world-top/);
});
test('Home scenic dimensions and dock/dialog behavior remain owned by existing styles and modules',()=>{
 const css=read('la-ola-cinema-club/assets/compact-header.css');
 assert.doesNotMatch(css,/--home-|body[^{}]*::(?:before|after)|cinema-mobile-nav|cinema-room-open|\bheight:calc/);
 assert.match(css,/@media\(max-width:700px\)/);
 assert.match(css,/@media\(min-width:701px\) and \(max-width:1100px\)/);
 assert.match(css,/site-nav \{ display:none; \}/);
 assert.match(read('scripts/build-public-site.mjs'),/protectedPaths = \['la-ola-cinema-club\/assets\/compact-header.css'/);
});
