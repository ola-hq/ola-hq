// Collection choices are shared by the deck and the Visual Vault.
export function chooseAlbum(albums, currentTitle, random=Math.random){
 const playable=albums.filter(a=>a.trackEntries.some(t=>t.recordingId));
 const alternatives=playable.filter(a=>a.title!==currentTitle);
 const choices=alternatives.length?alternatives:playable;
 return choices.length?choices[Math.min(choices.length-1,Math.max(0,Math.floor(random()*choices.length)))]:null;
}
export const filmKindLabel=kind=>({song:'Song visualizer',show:'Show chapter',moment:'From the night'}[kind]||'Film');
export function filterFilms(films,kind='all',query=''){
 const normalize=s=>s.toLocaleLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
 const q=normalize(query.trim());
 return films.filter(f=>(kind==='all'||f.kind===kind)&&(!q||normalize(f.title).includes(q)));
}
