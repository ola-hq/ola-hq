// Cinema-owned screen-space rules. A quiet center keeps positioning and wiggles usable.
export function cinemaVerticalAction({dx=0,dy=0,y=0,stageTop=0,stageHeight=0,multi=false,positionOnly=false,cancelled=false,phase='release'}={}){
 if(multi||positionOnly||cancelled||stageHeight<=0)return 'pose';
 const threshold=Math.max(80,Math.min(120,stageHeight*.1));
 if(Math.abs(dy)<threshold||Math.abs(dy)<=Math.abs(dx)*2)return 'pose';
 if(dy<0&&y<=stageTop+stageHeight*.4)return 'return';
 if(dy>0&&phase==='release'&&Math.abs(dy)>=Math.max(96,stageHeight*.13)&&y>=stageTop+stageHeight*.6)return 'exit';
 return 'pose';
}
export function cinemaSideAction({dx=0,dy=0,x=0,stageLeft=0,stageWidth=0,multi=false,positionOnly=false,cancelled=false,scale=1,reversals=0}={}){
 if(multi||positionOnly||cancelled||stageWidth<=0||reversals>0)return 'pose';
 const threshold=Math.max(72,Math.min(160,stageWidth*.2));
 if(Math.abs(dx)<threshold||Math.abs(dx)<=Math.abs(dy)*1.6)return 'pose';
 const edge=scale>1.01?.18:.35;
 if(dx<0&&x<=stageLeft+stageWidth*edge)return 'next';
 if(dx>0&&x>=stageLeft+stageWidth*(1-edge))return 'previous';
 return 'pose';
}
export function newWiggle(x,y,time){return{x,y,time,lastX:x,minX:x,maxX:x,extreme:x,direction:0,reversals:0,travel:0,vertical:0};}
export function trackWiggle(s,x,y,time){if(!s)return;s.travel+=Math.abs(x-s.lastX);s.lastX=x;s.minX=Math.min(s.minX,x);s.maxX=Math.max(s.maxX,x);s.vertical=Math.max(s.vertical,Math.abs(y-s.y));s.elapsed=Math.max(0,time-s.time);if(!s.direction){if(Math.abs(x-s.x)>=24){s.direction=Math.sign(x-s.x);s.extreme=x;}}else if((x-s.extreme)*s.direction>=0)s.extreme=x;else if(Math.abs(x-s.extreme)>=24){s.reversals++;s.direction*=-1;s.extreme=x;}}
export function deliberateWiggle(s){return Boolean(s&&s.reversals>=4&&s.travel>=200&&s.maxX-s.minX>=60&&s.vertical<=70&&s.elapsed>=250&&s.elapsed<=2000);}
export function randomOtherIndex(length,current,value=Math.random()){if(length<2)return current;const pick=Math.min(length-2,Math.floor(Math.max(0,Math.min(.999999999,value))*(length-1)));return pick>=current?pick+1:pick;}
