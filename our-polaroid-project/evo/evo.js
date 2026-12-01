import {createPolaroidMemoryViewer} from '../memory-viewer.js?v=20261127-desktop53';
import {filterPhotos,mediaURL} from './evo-model.js?v=curation59';

const $=id=>document.getElementById(id),base=new URL('./',import.meta.url);
let catalog,filtered=[],shown=96,viewer,viewerPromise,request=0,disposed=false;
const source=p=>({...p,sourceId:p.id,src:mediaURL(p.src,base),download:mediaURL(p.src,base),downloadLabel:'Download JPEG (up to 1280 px)',downloadNote:'A display copy, prepared from the preserved original.',alt:p.alt});
function state(){return{moment:$('moment').value,year:$('year').value,query:$('find').value};}
function photoId(){return new URLSearchParams(location.hash.slice(1)).get('photo');}
function clearPhoto(){if(photoId())history.replaceState(history.state,'',location.pathname+location.search);}
function draw(){
  const fragment=document.createDocumentFragment();
  for(const p of filtered.slice(0,shown)){
    const button=document.createElement('button');button.type='button';button.className='evo-print';button.dataset.photo=p.id;button.setAttribute('aria-label',`${p.alt} · ${p.date}`);
    const image=document.createElement('img');image.src=mediaURL(p.thumbnail,base);image.alt='';image.loading='lazy';image.decoding='async';image.width=p.width;image.height=p.height;button.append(image);fragment.append(button);
  }
  $('wall').replaceChildren(fragment);$('more').hidden=shown>=filtered.length;$('empty').hidden=filtered.length!==0;
  $('total').textContent=`${filtered.length} photographs${filtered.length===catalog.photos.length?' · '+catalog.moments.length+' moments · 2024–2025':''}`;
}
function apply(){if(!catalog)return;request++;viewer?.close();clearPhoto();shown=96;filtered=filterPhotos(catalog.photos,state());draw();const url=new URL(location.href);for(const[k,v]of Object.entries(state()))v?url.searchParams.set(k,v):url.searchParams.delete(k);history.replaceState(history.state,'',url.pathname+url.search);}
async function open(id,opener){
  const index=filtered.findIndex(p=>p.id===id);if(index<0)return;const token=++request;
  try{
    viewerPromise??=createPolaroidMemoryViewer({loop:false,onNavigate:item=>history.replaceState(history.state,'','#photo='+encodeURIComponent(item.id)),onClose:clearPhoto}).catch(error=>{viewerPromise=null;throw error;});
    const ready=await viewerPromise;
    if(disposed||token!==request){if(disposed)ready.destroy();return;}
    viewer=ready;const opened=viewer.open(filtered.map(source),index,opener,{collection:'EVO · Our Polaroid Wave',description:'Camera dates are preserved as camera records. They do not establish an independently confirmed event day.'});if(opened)history.replaceState(history.state,'','#photo='+encodeURIComponent(id));
  }catch{if(!disposed&&token===request)location.assign(mediaURL(filtered[index].src,base));}
}
function leave(){disposed=true;request++;viewer?.destroy();viewerPromise?.then(ready=>ready.destroy()).catch(()=>{});viewer=null;viewerPromise=null;}
window.addEventListener('pagehide',leave);
window.addEventListener('pageshow',()=>{disposed=false;});
window.addEventListener('hashchange',()=>{if(photoId())open(photoId(),document.activeElement);else{request++;viewer?.close();}});
$('wall').addEventListener('click',event=>{const button=event.target.closest('button[data-photo]');if(button)open(button.dataset.photo,button);});
$('more').addEventListener('click',()=>{shown+=96;draw();});
document.querySelector('.evo-filters').addEventListener('submit',event=>{event.preventDefault();apply();});
for(const id of ['moment','year'])$(id).addEventListener('change',apply);
$('find').addEventListener('input',()=>{if(catalog)apply();});
document.querySelector('.evo-filters').addEventListener('reset',event=>{
  event.preventDefault();for(const id of ['moment','year','find'])$(id).value='';apply();
});
try{
  const response=await fetch(new URL('collection.json?v=curation59',base));if(!response.ok)throw Error('Collection unavailable');catalog=await response.json();
  for(const moment of catalog.moments){const option=document.createElement('option');option.value=moment.id;option.textContent=moment.title;$('moment').append(option);}
  const params=new URLSearchParams(location.search);for(const id of ['moment','year'])$(id).value=params.get(id)||'';$('find').value=params.get('query')||'';
  filtered=filterPhotos(catalog.photos,state());draw();if(photoId())open(photoId(),null);
}catch{$('total').textContent='The collection couldn’t load. Please check your connection and reload.';}
