/* Fictional distance comes from actual travel, never elapsed idle time.
 * Saved radians remain the source of truth, including all existing journeys. */
(function(root){'use strict';
 const TAU=Math.PI*2,MAX_MILES=1e15,STAGE_ORBITS=2260,MAX_STAGE=26;
 const turns=raw=>Number.isFinite(raw?.radians)?Math.max(0,Math.min(1e10,raw.radians))/TAU:0;
 function progress(raw){
  const orbits=turns(raw),stage=Math.min(MAX_STAGE,Math.floor(orbits/STAGE_ORBITS)),multiplier=2**stage;
  // Sum completed tiers plus the fractional current tier. This is independent
  // of frame rate, direction, storage flushes and how gestures are split.
  const miles=Math.min(MAX_MILES,1000*(STAGE_ORBITS*(multiplier-1)+(orbits-stage*STAGE_ORBITS)*multiplier));
  return {orbits,miles,multiplier,boost:1+Math.min(104,Math.floor(orbits))/104};
 }
 const api=Object.freeze({progress,TAU,MAX_MILES,STAGE_ORBITS,MAX_STAGE});
 root.OLAOrbitProgress=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
