import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const path='la-ola-cinema-club/data/films.json';
const films=JSON.parse(readFileSync(path,'utf8'));
// Existing frozen records remain historical. New or changed current cards must
// resolve both genres before becoming production-ready.
const prior=JSON.parse(execFileSync('git',['show','5fbb65b985e87ba675ad59623d1f81b9fe0c7a70:'+path],{encoding:'utf8'}));
const palette=JSON.parse(readFileSync('la-ola-cinema-club/data/guide.json','utf8')).genres;
const fields=['image','thumbnail','brain','heart','clubScore','genre','secondaryGenre','primaryColor','secondaryColor'];
test('new or changed current review cards require two verified distinct palette genres',()=>{
 for(const film of films.filter(f=>f.currentClubCard)){
  const old=prior.find(f=>f.id===film.id);
  if(old&&fields.every(key=>JSON.stringify(old[key])===JSON.stringify(film[key])))continue;
  assert.ok(film.genre&&film.secondaryGenre,film.id+': both genres required');
  assert.notEqual(film.genre,film.secondaryGenre,film.id+': genres must differ');
  assert.ok(Object.hasOwn(palette,film.genre)&&Object.hasOwn(palette,film.secondaryGenre),film.id+': canonical genre keys required');
  assert.equal(film.primaryColor?.toLowerCase(),palette[film.genre]?.toLowerCase(),film.id+': primary palette');
  assert.equal(film.secondaryColor?.toLowerCase(),palette[film.secondaryGenre]?.toLowerCase(),film.id+': secondary palette');
  assert.equal(film.genreConfirmed,true,film.id+': genre confirmation required');
  assert.match(film.genreEvidence?.source||'',/^https:\/\//,film.id+': verification source required');
  assert.deepEqual(film.genreEvidence?.clubGenres,[film.genre,film.secondaryGenre]);
  assert.equal(new Set(film.genreEvidence?.sourceGenres).size,2,film.id+': two verified source genres required');
 }
});
