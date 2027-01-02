import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

export const cinemaVoiceEdits = Object.freeze([
  ['Brianna pointed out','The Brain pointed out'],
  ['Brianna found it','The Brain found it'],
  ['For Jonathan, it took','For the Heart, it took'],
  ['reported directly by Jonathan and Brianna','reported directly by the Cinema Club'],
].map(pair=>Object.freeze(pair)));
const files=[
  'data/films.json',
  'films/the-knife-cinema2025-209/index.html',
  'films/behemoth-club-behemoth/index.html',
];
// The signed-off reviews and their historical hashes remain exact in source.
// Change the public copy only, including the review feed used by the Viewing Room.
export function projectCinemaVoices(output){
  for(const file of files){
    const path=join(output,'la-ola-cinema-club',file);
    const original=readFileSync(path,'utf8');
    const rendered=cinemaVoiceEdits.reduce((text,[from,to])=>text.replaceAll(from,to),original);
    if(rendered!==original)writeFileSync(path,rendered);
  }
}
