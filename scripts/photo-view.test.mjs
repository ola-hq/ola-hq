import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhotoViewTracker} from '../assets/shared/photo-view.js';
class Target {
 constructor(){this.listeners=new Map();this.open=true;this.hidden=false;this.complete=false;this.naturalWidth=0;this.src='https://public.invalid/a.jpg';this.rects=[{}];}
 addEventListener(k,fn){if(!this.listeners.has(k))this.listeners.set(k,new Set());this.listeners.get(k).add(fn);}
 removeEventListener(k,fn){this.listeners.get(k)?.delete(fn);}
 fire(k){for(const fn of [...this.listeners.get(k)||[]])fn();}
 getClientRects(){return this.rects;}
}
function fixture(){const image=new Target(),dialog=new Target(),doc={visibilityState:'visible'},frames=new Map(),views=[];let next=0;
 const tracker=createPhotoViewTracker({doc,emit:x=>views.push(x),frame:fn=>{frames.set(++next,fn);return next;},cancelFrame:n=>frames.delete(n)});
 const begin=(extra={})=>tracker.begin(image,{photoId:'scan_01',collectionId:'favorites',dialog,...extra});
 const frame=()=>{const todo=[...frames.values()];frames.clear();todo.forEach(fn=>fn());};
 const load=()=>{image.complete=true;image.naturalWidth=400;image.fire('load');};
 return {image,dialog,doc,frames,views,tracker,begin,frame,load};
}
test('no thumbnail/preload counts; a loaded visible deliberate display counts once despite duplicate load/render callbacks',()=>{
 const f=fixture();f.load();f.frame();assert.equal(f.views.length,0);f.begin();f.frame();assert.deepEqual(f.views,[{photoId:'scan_01',collectionId:'favorites'}]);
 f.image.fire('load');f.frame();f.begin();f.frame();assert.equal(f.views.length,1);
});
test('next/previous and explicit reopens count displays while same-item rerenders do not',()=>{
 const f=fixture();f.begin();f.load();f.frame();f.image.src='https://public.invalid/b.jpg';f.begin({photoId:'scan_02'});f.frame();f.begin({photoId:'scan_01'});f.frame();assert.equal(f.views.length,3);
 f.dialog.open=false;f.dialog.fire('close');f.dialog.open=true;f.begin();f.frame();assert.equal(f.views.length,4);
});
test('hidden page, closed dialog, hidden/failed/zero-size images and unavailable catalog IDs count zero',()=>{
 for(const mode of ['page','closed','hidden','rect','failed','invalid']){const f=fixture();f.begin(mode==='invalid'?{photoId:'a private caption?'}:{});f.load();if(mode==='page')f.doc.visibilityState='hidden';if(mode==='closed')f.dialog.open=false;if(mode==='hidden')f.image.hidden=true;if(mode==='rect')f.image.rects=[];if(mode==='failed')f.image.fire('error');f.frame();assert.equal(f.views.length,0,mode);}
});
test('stale asynchronous image decodes cannot count a photo already navigated away or closed',async()=>{
 const f=fixture();let resolveOld;f.image.decode=()=>new Promise(r=>resolveOld=r);f.begin();f.load();
 f.image.src='https://public.invalid/b.jpg';f.image.decode=()=>Promise.resolve();f.begin({photoId:'scan_02'});resolveOld();await Promise.resolve();f.frame();assert.deepEqual(f.views,[{photoId:'scan_02',collectionId:'favorites'}]);
 f.image.src='https://public.invalid/c.jpg';let resolveNew;f.image.decode=()=>new Promise(r=>resolveNew=r);f.begin({photoId:'scan_03'});f.dialog.open=false;f.dialog.fire('close');resolveNew();await Promise.resolve();f.frame();assert.equal(f.views.length,1);
});
test('failed decode is not a view; animation completion counts exactly once without observer inflation',async()=>{
 const f=fixture();f.image.decode=()=>Promise.reject(new Error('unavailable'));f.begin();f.load();await Promise.resolve();f.frame();assert.equal(f.views.length,0);
 f.image.decode=()=>Promise.resolve();let ready=false;f.begin({ready:()=>ready});await Promise.resolve();f.frame();assert.equal(f.views.length,0);ready=true;f.frame();f.frame();assert.equal(f.views.length,1);
});
