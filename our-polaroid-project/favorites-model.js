import {mediaDelivery} from '../assets/shared/media-delivery.js?v=r2-inactive1';
export const FAVORITES_KEY='our-polaroid-wave:favorites:v1';
export const PROFILE_KEY='our-polaroid-wave:favorite-profile:v1';
export const CONSENT_VERSION=1;
export function favoriteKey(value,base){
 try{const root=new URL('./',base),url=new URL(mediaDelivery.canonical(value,base));if(url.origin!==root.origin||!url.pathname.startsWith(root.pathname)||!/^https?:$/.test(url.protocol)||! /\.(?:jpe?g|png|webp)$/i.test(url.pathname))return null;return url.pathname;}catch{return null;}
}
const text=(value,max)=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,'').slice(0,max):'';
export function cleanFavorite(item,base,now=new Date().toISOString()){
 const key=favoriteKey(item?.src,base);if(!key)return null;
 const fields={};for(const field of ['date','location','story'])if(item.fields?.[field])fields[field]=text(item.fields[field],field==='story'?2000:200);
 return {key,id:text(item.id,500)||key,src:key,title:text(item.title||item.alt,200)||'A Polaroid memory',alt:text(item.alt||item.title,200)||'A Polaroid memory',collection:text(item.collection,200),fields,savedAt:now};
}
export function createFavoriteStore({storage,base,changed=()=>{},uuid=()=>crypto.randomUUID()}={}){
 const read=()=>{const raw=storage.getItem(FAVORITES_KEY);if(!raw)return{photos:[],pending:[]};let data;try{data=JSON.parse(raw)}catch{throw Error('The saved favorites could not be read. Your existing data has not been replaced.');}if(!Array.isArray(data.photos)||!Array.isArray(data.pending))throw Error('The saved favorites could not be read. Your existing data has not been replaced.');return data;};
 const write=data=>{storage.setItem(FAVORITES_KEY,JSON.stringify(data));changed();};
 const list=()=>{const unique=new Map();for(const p of read().photos){const clean=cleanFavorite(p,base,p.savedAt);if(clean)unique.set(clean.key,clean);}return [...unique.values()];};
 const has=item=>list().some(p=>p.key===favoriteKey(item?.src||item,base));
 const set=(item,favorite)=>{const photo=cleanFavorite(item,base);if(!photo)throw Error('This photograph cannot be added to Favorites.');const data=read(),key=photo.key;const existing=data.photos.find(p=>p.key===key);if(Boolean(existing)===favorite)return false;data.photos=data.photos.filter(p=>p.key!==key);if(favorite)data.photos.unshift(photo);data.pending=data.pending.filter(p=>p.photo!==key);data.pending.push({photo:key,favorite,requestId:uuid()});write(data);return true;};
 const pending=()=>read().pending;
 const acknowledge=id=>{const data=read();data.pending=data.pending.filter(p=>p.requestId!==id);write(data);};
 const profile=()=>{try{const value=JSON.parse(storage.getItem(PROFILE_KEY)||'null');return value?.consentVersion===CONSENT_VERSION&&/^[a-f0-9-]{36}$/i.test(value.visitor)?value:null;}catch{return null;}};
 const consent=name=>{const value={visitor:profile()?.visitor||uuid(),name:text(name,60).trim(),consentVersion:CONSENT_VERSION};storage.setItem(PROFILE_KEY,JSON.stringify(value));return value;};
 return{list,has,set,pending,acknowledge,profile,consent};
}
