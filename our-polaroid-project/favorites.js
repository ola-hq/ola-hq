import {createFavoriteStore} from './favorites-model.js?v=favorites61';
const ROOT=new URL('./',import.meta.url);
const API='https://fgtowzonkmirmugnzlsf.supabase.co/functions/v1/polaroid-favorites';
const ANON='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZndG93em9ua21pcm11Z256bHNmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE1MTk5MDIsImV4cCI6MjEwNzA5NTkwMn0.XgVqz_1hvkHv-TptiAXou5RTQMCi8kkJUQjJ6wS3gQc';
let currentStore,busy=false,consentRequest;
export const FAVORITES_EVENT='polaroid:favorites-changed';
export function favorites(){
 if(!currentStore)currentStore=createFavoriteStore({storage:localStorage,base:ROOT.href,changed:()=>window.dispatchEvent(new Event(FAVORITES_EVENT))});return currentStore;
}
export function requestFavoriteConsent(){
 const store=favorites();if(store.profile())return Promise.resolve(true);if(consentRequest)return consentRequest;
 consentRequest=new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.className='polaroid-favorite-consent';dialog.setAttribute('aria-labelledby','favorite-privacy-title');dialog.dataset.analyticsIgnore='';
  dialog.innerHTML='<form method="dialog"><button type="submit" value="cancel" class="favorite-consent-close" aria-label="Close without saving">×</button><p class="favorite-consent-eyebrow">OUR POLAROID WAVE</p><h2 id="favorite-privacy-title">A memory worth keeping.</h2><p>Your favorites stay on this device and are private from other visitors. Our Polaroid Wave can see which photographs you favorite or remove in their private activity log.</p><label>Your name <span>(optional)</span><input name="name" maxlength="60" autocomplete="nickname" placeholder="Or continue as an unnamed visitor"></label><p class="favorite-small">Names are self-reported. We don’t create an account, publish a list, or identify you from your browsing. Sharing a collection with others is a separate choice.</p><p class="favorite-consent-error" role="status"></p><div class="favorite-consent-actions"><button value="cancel">Not now</button><button value="save">Agree and save favorite</button></div></form>';
  const form=dialog.querySelector('form');form.addEventListener('submit',event=>{if(event.submitter?.value!=='save')return;try{store.consent(form.elements.name.value);}catch{event.preventDefault();dialog.querySelector('[role="status"]').textContent='This browser could not save Favorites. Nothing has been sent.';}});
  dialog.addEventListener('close',()=>{const accepted=dialog.returnValue==='save'&&Boolean(store.profile());dialog.remove();consentRequest=null;resolve(accepted);},{once:true});document.body.append(dialog);dialog.showModal();dialog.querySelector('.favorite-consent-close').focus({preventScroll:true});
 });return consentRequest;
}
export async function syncFavorites(){
 const store=favorites(),profile=store.profile();
 // Never send local previews, decorative portals, or a collection without explicit disclosure/consent.
 if(busy||!profile||!['https://ola-hq.github.io','https://ola-hq.com'].includes(location.origin)||navigator.onLine===false)return false;
 try{if(new URL(location.href).searchParams.get('olaPortalPreview')==='1'||window.frameElement?.dataset.olaPortalPreview==='true')return false;}catch{}
 busy=true;
 try{while(store.pending().length){const pending=store.pending()[0];
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);let response;
   try{response=await fetch(API,{signal:controller.signal,method:'POST',headers:{'content-type':'application/json',apikey:ANON,authorization:'Bearer '+ANON},body:JSON.stringify({action:'favorite',visitor:profile.visitor,name:profile.name,consentVersion:profile.consentVersion,...pending,photo:pending.photo.startsWith(new URL('../',ROOT).pathname)?pending.photo.slice(new URL('../',ROOT).pathname.length):pending.photo}),keepalive:true});}finally{clearTimeout(timer);}
   if(!response.ok)return false;const receipt=await response.json();if(receipt.saved!==true||receipt.favorite!==pending.favorite)return false;store.acknowledge(pending.requestId);
  }return true;
 }catch{return false;}finally{busy=false;}
}
export async function saveFavorite(item,value=true){
 const store=favorites();if(value&&store.has(item))return{saved:true,already:true,synced:store.pending().length===0};
 if(!await requestFavoriteConsent())return{saved:false};
 store.set(item,value);void syncFavorites();return{saved:true,synced:store.pending().length===0};
}
export function watchFavorites(listener){if(typeof window==='undefined')return()=>{};window.addEventListener(FAVORITES_EVENT,listener);const storage=event=>{if(!event.key||event.key.startsWith('our-polaroid-wave:favorite'))listener();};window.addEventListener('storage',storage);return()=>{window.removeEventListener(FAVORITES_EVENT,listener);window.removeEventListener('storage',storage);};}
if(typeof window!=='undefined')window.addEventListener('online',()=>{if(currentStore)void syncFavorites();});
