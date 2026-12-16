import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const html = readFileSync(new URL('../studio/wave-relay/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const digest = data => createHash('sha256').update(data).digest('hex');
const key = 'ola.wave.relay.circuit.v5';

test('Flight ships only the reviewed game, HQ signature and vessel views', () => {
  assert.equal(digest(html), '40a5b3b64846732d55e49ae32b3167ebea6f1b1f89e6daf7c66430d6eeb17d50');
  const assets = [...html.matchAll(/ src="data:image\/(webp|png);base64,([^"]+)"/g)];
  assert.deepEqual(assets.map(([, format, data]) => [format, digest(Buffer.from(data,'base64'))]), [
    ['webp', 'cc708d747cc1d82c9ee50ccb4f3b0dbb96e6da5802f9c50e3b86439f4ec4cfee'],
    ['png', '2bfb851816bb211c2dede66dc82d52c4f1fd84e1c86268e91de48772be54db71']
  ]);
  assert.equal((html.match(/ src=/g) || []).length, 2);
  assert.deepEqual([...html.matchAll(/ href="([^"]+)"/g)].map(m=>m[1]), ['../arcade/']);
  assert.match(html, /aria-label="Back to OLA Arcade"/);
  assert.doesNotMatch(html, /user-scalable\s*=\s*no|<(?:iframe|form|link)\b/i);
  assert.match(html, /button,\.back-arcade\{min-width:44px;min-height:44px\}/);
  assert.doesNotMatch(script, /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|indexedDB|serviceWorker)\b/);
  assert.match(html, /Digital keepsake only · No prize claim or upload/);
});

// Run the actual game script with an inert canvas. All clock ticks come from the test.
function openGame(storage) {
  const noop = () => {};
  const canvas = new Proxy({}, {get: () => () => canvas});
  const elements = new Map();
  function element(id) {
    if (!elements.has(id)) elements.set(id, {
      style: {setProperty:noop}, classList:canvas, complete:true, naturalWidth:896,
      getContext:()=>canvas, addEventListener:noop, setAttribute:noop, focus:noop, blur:noop,
      getBoundingClientRect:()=>({width:1280, height:720})
    });
    return elements.get(id);
  }
  const context = vm.createContext({
    document:{getElementById:element, createElement:element, addEventListener:noop},
    HTMLButtonElement:class {}, addEventListener:noop, requestAnimationFrame:noop,
    performance:{now:()=>0}, matchMedia:()=>({matches:false}), localStorage:storage
  });
  context.window = context;
  const run = code => vm.runInContext(code, context, {timeout:10000});
  run(script);
  return run;
}

test('all starts wrap inside the level and locked worlds stay locked without storage', () => {
  const denied = () => {throw new Error('Unavailable');};
  const run = openGame({getItem:denied, setItem:denied});
  assert.equal(run('new Set(worlds).size'),16);
  assert.equal(run('act(); chooseLevel(1); level'),0);
  assert.equal(run('launch(1,0)'),false);
  assert.equal(run('launch(0,2,true)'),false);
  assert.equal(run('persist(); portable'),false);
  for (let level=0;level<4;level++) {
    for (let start=0;start<4;start++) {
      const route = Array.from(run('orderFor('+level+','+start+')'));
      assert.deepEqual(route,[0,1,2,3].map(i=>level*4+(start+i)%4));
    }
  }
});

function flyWorld() {
  const n = index, phases = new Set(), initial = points;
  for (let frame=0;state==='race' && frame<14400;frame++) {
    const p = craft, threat = enemy(p,n), goal = objective(p,n);
    // Steer toward the active chip or exit. Between phases, move clear of the threat.
    target = p.got<quota(n) || p.goal ? [goal.x,goal.y] :
      p.bonus ? [.11,.92] : [p.phase%2 ? .14 : .86,.84];
    const distance = dist(p,threat);
    const sweep = [false,Math.abs(p.x-threat.x)<.066,Math.abs(p.y-threat.y)<.075,
      Math.abs(distance-(p.t%240-158)/145)<.067][n%4];
    if (!p.boost && !p.stun && !p.grace && p.charges && (distance<.17 || (p.t%240>154 && sweep))) {
      burstNow();
    }
    phases.add(p.phase);
    update(1/60);
  }
  return craft.done && phases.size===7 && craft.total===quota(n)*6 && points>initial;
}

test('retry, resume, all sixteen flights, replay and rejection of altered results', () => {
  const data = new Map([['ola.wave.relay.v3','7654']]);
  const storage = {getItem:k=>data.get(k), setItem:(k,v)=>data.set(k,v)};
  let run = openGame(storage);
  function fly(expected) {
    assert.equal(run('index'),expected);
    assert.equal(run('('+flyWorld.toString()+')()'),true,'world '+(expected+1));
  }
  assert.equal(run('act(); launch(0,2)'),true);
  assert.equal(run('pause(); update(1/60); tick'),0);
  assert.equal(run('act(); burstNow(); update(1/60); craft.charges'),2);
  assert.equal(run("for(let i=0;i<14401 && state==='race';i++)update(1/60);state"),'lost');
  assert.equal(run('act(); points'),0);
  fly(2);
  run = openGame(storage);
  assert.equal(run('act(); launch(0,2,true)'),true);
  for (const [level,order] of [[3,0,1],[5,6,7,4],[9,10,11,8],[12,13,14,15]].entries()) {
    if (level) assert.equal(run('act();launch(level,'+order[0]%4+')'),true);
    for (const n of order) {
      assert.equal(run("if(state==='arrival')act();progress.cleared.length"),level);
      fly(n);
    }
    assert.equal(run('progress.cleared.length'),level+1);
  }
  assert.equal(run('state'),'win');
  assert.equal(run('review(makeReceipt()).worlds'),16);
  assert.throws(()=>run('const bad=JSON.parse(JSON.stringify(makeReceipt()));bad.levels[0].runs.pop();review(bad)'),/Level/);
  run = openGame(storage);
  assert.equal(run('chooseLevel(0);launch(0,1);index'),1);
  assert.equal(run('progress.cleared.length'),4);
  assert.deepEqual([...data.keys()],['ola.wave.relay.v3',key]);
  assert.equal(data.get('ola.wave.relay.v3'),'7654');
  const saved = JSON.parse(data.get(key));
  saved.cleared[1].score++;
  data.set(key,JSON.stringify(saved));
  assert.equal(openGame(storage)('available()'),1);
  data.set(key,'{');
  assert.equal(openGame(storage)('available()'),0);
});
