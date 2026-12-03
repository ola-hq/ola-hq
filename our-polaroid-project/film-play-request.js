const tickets=new WeakMap();
export function cancelFilmPlay(video){tickets.set(video,(tickets.get(video)||0)+1);}
export async function requestFilmPlay(video,ready,beforePlay=()=>{}){const ticket=(tickets.get(video)||0)+1;tickets.set(video,ticket);await ready;if(tickets.get(video)!==ticket||video.isConnected===false||globalThis.document?.hidden)return false;beforePlay();await video.play();return true;}
