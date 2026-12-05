import {usableRating,scoreOutOfTen} from './rating-comparison.js?v=20261205-115';
export const yearProviders=[
 {key:'letterboxd',name:'Letterboxd',group:'Audience',method:'Mean film rating',logo:'letterboxd.svg'},
 {key:'rtAudience',name:'Rotten Tomatoes audience',group:'Audience',method:'Mean audience approval',logo:'rotten-tomatoes.png'},
 {key:'rtCritics',name:'Rotten Tomatoes critics',group:'Critics',method:'Mean critic approval',logo:'rotten-tomatoes.png'},
 {key:'metacritic',name:'Metacritic',group:'Critics',method:'Mean film critic score',logo:'metacritic.svg'}
];
const mean=values=>values.length?values.reduce((sum,n)=>sum+n,0)/values.length:null;
export function journalYearFilms(films,year){
 const seen=new Set();return films.filter(f=>{const d=f.dates?.watched;if(!f.id||seen.has(f.id)||!d?.verified||typeof d.value!=='string'||d.value.slice(0,4)!==String(year))return false;seen.add(f.id);return true;});
}
export function compareJournalYear(films,catalog,year,perspective='club'){
 if(!['club','brain','heart'].includes(perspective))throw new Error('Unknown score perspective');
 const field=perspective==='club'?'clubScore':perspective,scale=perspective==='club'?10:5;
 const cohort=journalYearFilms(films,year),own=f=>Number.isFinite(f[field])&&f[field]>=0&&f[field]<=scale?f[field]*10/scale:null;
 const rated=cohort.filter(f=>own(f)!==null);
 const rows=yearProviders.map(p=>{
  const matched=rated.filter(f=>usableRating(p.key,catalog?.films?.[f.id]?.ratings?.[p.key]));
  const snapshots=matched.map(f=>catalog.films[f.id].ratings[p.key]);
  return{...p,count:matched.length,filmIDs:matched.map(f=>f.id),outsideAverage:mean(snapshots.map(r=>scoreOutOfTen(p.key,r.value))),ownAverage:mean(matched.map(own)),earliestChecked:snapshots.length?new Date(Math.min(...snapshots.map(r=>Date.parse(r.checkedAt)))).toISOString():null,latestChecked:snapshots.length?new Date(Math.max(...snapshots.map(r=>Date.parse(r.checkedAt)))).toISOString():null};
 });
 return{year:String(year),perspective,scale,filmCount:cohort.length,ratedCount:rated.length,ownAverage:mean(rated.map(own)),ownNativeAverage:mean(rated.map(f=>f[field])),rows,films:cohort.map(f=>({id:f.id,title:f.title,slug:f.slug,ownScore:own(f),ratings:Object.fromEntries(yearProviders.map(p=>{const r=catalog?.films?.[f.id]?.ratings?.[p.key];return[p.key,usableRating(p.key,r)?{score:scoreOutOfTen(p.key,r.value),url:r.url,checkedAt:r.checkedAt}:null];}))}))};
}
