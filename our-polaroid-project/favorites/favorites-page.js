import {mediaDelivery} from '../../assets/shared/media-delivery.js?v=r2-inactive1';
import {favorites,saveFavorite,syncFavorites,watchFavorites} from '../favorites.js?v=favorites68';
import {createPolaroidMemoryViewer} from '../memory-viewer.js?v=usability87';
const PHOTO_ROOT=new URL('../',import.meta.url);
const $=id=>document.getElementById(id);let shown=96,viewer,viewerPromise,sequence=0,disposed=false,unwatch;
const message=text=>$('favorite-error').textContent=text;
function draw(){try{
 const photos=favorites().list(),fragment=document.createDocumentFragment();
 for(const photo of photos.slice(0,shown)){
  const card=document.createElement('article');card.className='favorite-print';
  const open=document.createElement('button');open.className='favorite-open';open.type='button';open.setAttribute('aria-label','Open '+photo.title);open.onclick=()=>void show(photo.key,open);
  const img=document.createElement('img');mediaDelivery.setSource(img,photo.src,PHOTO_ROOT);img.alt='';img.loading='lazy';img.decoding='async';open.append(img);
  const label=document.createElement('p');label.textContent=photo.collection||photo.title;
  const remove=document.createElement('button');remove.className='favorite-remove';remove.type='button';remove.textContent='Remove favorite';remove.setAttribute('aria-label','Remove '+photo.title+' from Favorites');remove.onclick=async()=>{remove.disabled=true;try{await saveFavorite(photo,false);$('total').focus();}catch{message('This browser could not remove that favorite.');}finally{remove.disabled=false;}};
  card.append(open,label,remove);fragment.append(card);
 }
 $('favorite-wall').replaceChildren(fragment);$('total').textContent=photos.length+' favorite'+(photos.length===1?'':'s');$('total').tabIndex=-1;$('empty').hidden=photos.length>0;$('more').hidden=shown>=photos.length;$('copy').disabled=!photos.length;
 const pending=favorites().pending().length;message(pending?'Saved on this device. '+pending+' private log update'+(pending===1?' is':'s are')+' waiting to sync.':'');
 }catch{message('This browser could not read your favorites. Existing saved data has not been replaced.');}}
async function show(key,opener){const photos=favorites().list(),index=photos.findIndex(p=>p.key===key);if(index<0)return;const token=++sequence;
 try{viewerPromise??=createPolaroidMemoryViewer({loop:false}).catch(error=>{viewerPromise=null;throw error;});const ready=await viewerPromise;if(disposed||sequence!==token)return;viewer=ready;viewer.open(photos.map(p=>({...p,date:p.fields.date,location:p.fields.location,story:p.fields.story,download:p.src,downloadLabel:'Open photograph to save'})),index,opener,{collection:'My favorites'});}
 catch{if(!disposed)message('The photograph viewer could not open. Please reload and try again.');}}
$('more').onclick=()=>{shown+=96;draw();};
$('copy').onclick=async()=>{const photos=favorites().list();const text='My favorites · Our Polaroid Wave\n\n'+photos.map((p,i)=>`${i+1}. ${p.collection||p.title}\n${new URL(mediaDelivery.url(p.src,PHOTO_ROOT),location.origin).href}`).join('\n\n');
 try{await navigator.clipboard.writeText(text);$('copy-status').textContent='Collection copied. Review the links before sending them to anyone.';}
 catch{$('copy-fallback-label').hidden=false;$('copy-fallback').value=text;$('copy-fallback').focus();$('copy-fallback').select();$('copy-status').textContent='Select and copy these links. Nothing has been sent.';}};
function start(){disposed=false;if(!unwatch)unwatch=watchFavorites(draw);draw();void syncFavorites();}
window.addEventListener('pagehide',()=>{disposed=true;sequence++;unwatch?.();unwatch=null;viewer?.destroy();viewerPromise?.then(v=>{if(v!==viewer)v.destroy();}).catch(()=>{});viewer=null;viewerPromise=null;});window.addEventListener('pageshow',start);start();
