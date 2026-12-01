// Cinema's existing device-local saved shelf. No account, server or visitor log.
export const SAVED_KEY='la-ola-cinema-club-favorites-v1';
const validID=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,160}$/.test(id);
function read(){const value=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');return Array.isArray(value)?[...new Set(value.filter(validID))]:[];}
export function readSaved(){try{return read();}catch{return [];}}
export function isSaved(id){return readSaved().includes(id);}
export function setSaved(id,value){if(!validID(id))return false;try{const ids=new Set(read());value?ids.add(id):ids.delete(id);localStorage.setItem(SAVED_KEY,JSON.stringify([...ids]));if(typeof document!=='undefined')document.dispatchEvent(new Event('club-saved-change'));return true;}catch{return false;}}
let storageObserved=false;
export function watchSaved(callback){if(typeof document==='undefined')return()=>{};document.addEventListener('club-saved-change',callback);if(!storageObserved&&typeof window!=='undefined'){storageObserved=true;window.addEventListener('storage',e=>{if(e.key===SAVED_KEY||e.key===null)document.dispatchEvent(new Event('club-saved-change'));});}return()=>document.removeEventListener('club-saved-change',callback);}
