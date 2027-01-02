import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRoute, installRoutes } from '../world-routes.mjs';

function harness(hash = '') {
  const handlers = new Map(), frames = new Map(), trace = [];
  const skip = {href: '#main', setAttribute(name,value){this[name]=value}};
  let serial = 0;
  const nodes = Object.fromEntries(['practice','threshold','playground','work','about','experiments'].map(id => [id, {
    id, hidden: false,
    querySelector: () => ({ focus: opts => trace.push(['focus', id, opts]) }),
    scrollIntoView: opts => trace.push(['scroll', id, opts]),
  }]));
  const doc = { title: '', documentElement: {classList:{add:()=>{}}}, querySelector:selector=>selector==='.skip'?skip:null, querySelectorAll:()=>['practice','threshold','playground'].map(id=>nodes[id]),getElementById:id=>nodes[id] };
  const win = { location: {hash}, addEventListener:(n,fn)=>handlers.set(n,fn), removeEventListener:(n,fn)=>{if(handlers.get(n)===fn)handlers.delete(n)}, requestAnimationFrame:fn=>{frames.set(++serial,fn);return serial},cancelAnimationFrame:id=>frames.delete(id) };
  const fire = (name, data={}) => handlers.get(name)?.(data);
  const flush=()=>{const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn())};
  const active=()=>['practice','threshold','playground'].filter(id=>!nodes[id].hidden);
  return {win,doc,nodes,handlers,trace,fire,flush,active,frames,skip};
}

test('direct links and legacy subsection links resolve to the correct world; unknown hashes are safe',()=>{
  for(const [hash,world,target] of [['','practice','practice'],['#work','practice','work'],['#about','practice','about'],['#threshold','threshold','threshold'],['#playground','playground','playground'],['#experiments','playground','experiments'],['#constructor','practice','practice'],['#missing','practice','practice']]) assert.deepEqual(resolveRoute(hash),{world,target});
});
test('initial route exposes exactly one world, and ordinary entry does not steal focus',()=>{
 const h=harness();installRoutes(h.win,h.doc);h.flush();assert.deepEqual(h.active(),['practice']);assert.deepEqual(h.trace,[]);
});
test('direct experiment link opens the Playground and focuses its actual subsection',()=>{
 const h=harness('#experiments');installRoutes(h.win,h.doc);h.fire('pageshow',{persisted:false});h.flush();assert.deepEqual(h.active(),['playground']);assert.equal(h.trace.at(-1)[1],'experiments');
});
test('hash navigation and browser back restore the right world and keyboard reading position',()=>{
 const h=harness();installRoutes(h.win,h.doc);
 for(const hash of ['#threshold','#playground','#threshold','#practice']){h.win.location.hash=hash;h.fire('hashchange');h.flush();assert.deepEqual(h.active(),[resolveRoute(hash).world]);assert.equal(h.trace.at(-1)[1],resolveRoute(hash).target)}
});
test('rapid route changes cancel stale focus; pagehide cancels pending work; BFCache resumes current URL',()=>{
 const h=harness();installRoutes(h.win,h.doc);h.win.location.hash='#threshold';h.fire('hashchange');h.win.location.hash='#playground';h.fire('hashchange');h.flush();assert.deepEqual(h.trace.filter(x=>x[0]==='focus').map(x=>x[1]),['playground']);
 h.win.location.hash='#practice';h.fire('hashchange');h.fire('pagehide');h.flush();assert.equal(h.trace.at(-1)[1],'playground');h.win.location.hash='#threshold';h.fire('pageshow',{persisted:true});assert.deepEqual(h.active(),['threshold']);
});
test('destroy detaches all listeners and pending focus',()=>{
 const h=harness('#threshold');const destroy=installRoutes(h.win,h.doc);destroy();h.flush();assert.equal(h.handlers.size,0);assert.deepEqual(h.trace,[]);
});

test('skip link follows the active world instead of routing a hidden visitor to Practice',()=>{
 const h=harness('#threshold');installRoutes(h.win,h.doc);assert.equal(h.skip.href,'#threshold');h.win.location.hash='#playground';h.fire('hashchange');assert.equal(h.skip.href,'#playground');
});
