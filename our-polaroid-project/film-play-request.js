const tickets=new WeakMap();
export function cancelFilmPlay(video){tickets.set(video,(tickets.get(video)||0)+1);}
export async function requestFilmPlay(video,ready,beforePlay=()=>{},{directGesture=false}={}){
 const ticket=(tickets.get(video)||0)+1;tickets.set(video,ticket);
 const current=()=>tickets.get(video)===ticket&&video.isConnected!==false&&!globalThis.document?.hidden;
 // The first request stays inside the actual click. A stricter mobile engine need not
 // carry activation across a source-loading await. Deferred/autoplay callers retain the old gate.
 let first;
 if(directGesture&&current()){beforePlay();try{first=Promise.resolve(video.play()).then(()=>true,()=>false);}catch{first=Promise.resolve(false);}}
 await ready;if(!current())return false;
 if(first&&await first){if(!current())return false;if(!video.paused)return true;}
 if(!current())return false;beforePlay();await video.play();return current();
}
