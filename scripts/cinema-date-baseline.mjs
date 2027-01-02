import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const reconciliation=JSON.parse(readFileSync(new URL('../la-ola-cinema-club/data/date-reconciliation-20261129.json',import.meta.url)));
// Legacy review-preservation checks still compare the exact original date state.
// Every permitted refinement is separately checked against its preserved diary row.
export function beforeDateRefinement(film){
 const row=[...reconciliation.changes,...(reconciliation.ownerResolutions||[])].find(r=>r.id===film.id);if(!row)return film;
 assert.deepEqual(film.dates,row.afterDates,film.title+' exact supported date refinement');
 const prior={...film};if(row.hadDates)prior.dates=row.beforeDates;else delete prior.dates;return prior;
}
