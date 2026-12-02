// Cinema-owned screen-space rules. A quiet center keeps positioning and wiggles usable.
export function cinemaVerticalAction({dx=0,dy=0,y=0,stageTop=0,stageHeight=0,multi=false,positionOnly=false,cancelled=false,phase='release'}={}){
 if(phase!=='release'||multi||positionOnly||cancelled||stageHeight<=0)return 'pose';
 const threshold=Math.max(80,Math.min(120,stageHeight*.1));
 if(Math.abs(dy)<threshold||Math.abs(dy)<=Math.abs(dx)*2)return 'pose';
 if(dy<0&&y<=stageTop+stageHeight*.48)return 'return';
 if(dy>0&&phase==='release'&&Math.abs(dy)>=Math.max(96,stageHeight*.13)&&y>=stageTop+stageHeight*.6)return 'exit';
 return 'pose';
}
export function cinemaSideAction({dx=0,dy=0,x=0,stageLeft=0,stageWidth=0,multi=false,positionOnly=false,cancelled=false,scale=1,reversals=0}={}){
 if(multi||positionOnly||cancelled||stageWidth<=0||reversals>0)return 'pose';
 const threshold=Math.max(88,Math.min(180,stageWidth*.23));
 if(Math.abs(dx)<threshold||Math.abs(dx)<=Math.abs(dy)*1.6)return 'pose';
 const edge=scale>1.01?.18:.30;
 if(dx<0&&x<=stageLeft+stageWidth*edge)return 'next';
 if(dx>0&&x>=stageLeft+stageWidth*(1-edge))return 'previous';
 return 'pose';
}
export function newWiggle(x,y,time){return{x,y,time,lastX:x,minX:x,maxX:x,extreme:x,direction:0,reversals:0,travel:0,vertical:0,points:[{x,y,time}]};}
export function trackWiggle(s,x,y,time){if(!s)return;const previous=s.points?.at(-1);if(previous&&Math.hypot(x-previous.x,y-previous.y)>=6&&s.points.length<180)s.points.push({x,y,time});s.travel+=Math.abs(x-s.lastX);s.lastX=x;s.minX=Math.min(s.minX,x);s.maxX=Math.max(s.maxX,x);s.vertical=Math.max(s.vertical,Math.abs(y-s.y));s.elapsed=Math.max(0,time-s.time);if(!s.direction){if(Math.abs(x-s.x)>=24){s.direction=Math.sign(x-s.x);s.extreme=x;}}else if((x-s.extreme)*s.direction>=0)s.extreme=x;else if(Math.abs(x-s.extreme)>=24){s.reversals++;s.direction*=-1;s.extreme=x;}}
export function deliberateWiggle(s){return Boolean(s&&s.reversals>=4&&s.travel>=200&&s.maxX-s.minX>=60&&s.vertical<=70&&s.elapsed>=250&&s.elapsed<=2000);}
export function randomOtherIndex(length,current,value=Math.random()){if(length<2)return current;const pick=Math.min(length-2,Math.floor(Math.max(0,Math.min(.999999999,value))*(length-1)));return pick>=current?pick+1:pick;}

export function deliberateCircle(s){const p=s?.points;if(!p||p.length<10||s.elapsed<300||s.elapsed>3500)return false;const xs=p.map(v=>v.x),ys=p.map(v=>v.y),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);if(w<70||h<70||w/h<.5||w/h>2||p.reduce((n,v,i)=>n+(i?Math.hypot(v.x-p[i-1].x,v.y-p[i-1].y):0),0)<230)return false;const first=p[0],last=p.at(-1);if(Math.hypot(last.x-first.x,last.y-first.y)>Math.max(36,Math.hypot(w,h)*.35))return false;const cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2,angles=p.filter(v=>Math.hypot(v.x-cx,v.y-cy)>Math.min(w,h)*.25).map(v=>Math.atan2(v.y-cy,v.x-cx));let net=0,total=0;for(let i=1;i<angles.length;i++){const d=Math.atan2(Math.sin(angles[i]-angles[i-1]),Math.cos(angles[i]-angles[i-1]));net+=d;total+=Math.abs(d);}return Math.abs(net)>Math.PI*1.6&&Math.abs(net)/Math.max(.001,total)>.72;}
