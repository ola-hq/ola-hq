// Only deliberate viewer displays call begin(). No grid, preload or observer counting.
const staticId=value=>typeof value==='string'&&/^[a-z0-9_.-]{1,80}$/i.test(value);
export function createPhotoViewTracker({doc=document,emit=detail=>window.dispatchEvent(new CustomEvent('ola:photo-view',{detail})),frame=fn=>requestAnimationFrame(fn),cancelFrame=id=>cancelAnimationFrame(id)}={}){
 let active=null,generation=0;
 function cancel(){generation++;if(active){active.image.removeEventListener('load',active.load);active.image.removeEventListener('error',active.fail);active.dialog.removeEventListener('close',cancel);if(active.frame)cancelFrame(active.frame);}active=null;}
 function begin(image,{photoId,collectionId,dialog,ready=()=>true}={}){
  if(!image||!dialog||!staticId(photoId)||!staticId(collectionId)){cancel();return false;}
  const key=collectionId+':'+photoId;
  if(active?.key===key&&active.dialog===dialog&&dialog.open)return false;
  cancel();const token=generation,src=image.src;
  const state=active={key,image,dialog,frame:0,load:null,fail:null,counted:false};
  const current=()=>active===state&&token===generation&&image.src===src;
  const visible=()=>dialog.open&&!dialog.hidden&&!image.hidden&&doc.visibilityState==='visible'&&image.naturalWidth>0&&image.getClientRects().length>0;
  state.fail=()=>{if(current())cancel();};
  const finish=()=>{
   let attempts=0;
   const check=()=>{if(!current()||state.counted)return;if(!visible()){cancel();return;}
    if(!ready()){if(++attempts<180)state.frame=frame(check);else cancel();return;}
    state.counted=true;emit({photoId,collectionId});
   };
   state.frame=frame(check);
  };
  state.load=()=>{
   if(!current())return;
   if(typeof image.decode==='function'){let result;try{result=image.decode();}catch{state.fail();return;}Promise.resolve(result).then(()=>{if(current())finish();},state.fail);}
   else finish();
  };
  image.addEventListener('load',state.load);image.addEventListener('error',state.fail);dialog.addEventListener('close',cancel);
  if(image.complete){if(image.naturalWidth>0)state.load();else state.fail();}
  return true;
 }
 return {begin,cancel};
}
