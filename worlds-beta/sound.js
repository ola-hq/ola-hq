/* Shared local sound owner. No autoplay bypass, provider API or device commands. */
(() => {
  'use strict';
  let context, bus, timer, owner = 'off', generation = 0, volume = .22;
  const nodes = new Set(), cleaners = new Set(), players = new Set();
  const notify = () => window.dispatchEvent(new CustomEvent('ola-sound-change', {detail: {owner}}));
  function stop() {
    generation++;
    clearInterval(timer); timer = null;
    for (const node of nodes) { try { node.stop(); node.disconnect(); } catch {} }
    nodes.clear();
    for (const player of players) { player.pause(); try { player.currentTime = 0; } catch {} }
    for (const clean of cleaners) clean();
    if (bus) bus.gain.value = 0;
    if (context?.state === 'running') context.suspend().catch(() => {});
    owner = 'off'; notify();
  }
  function ensure() {
    if (!context) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw Error('Web Audio is unavailable');
      context = new AC(); bus = context.createGain(); bus.gain.value = 0; bus.connect(context.destination);
    }
    return context;
  }
  async function begin(kind) {
    stop(); const token = generation;
    try {
      const ctx = ensure();
      // Called synchronously from a real click handler. Respect rejection/suspension.
      await ctx.resume();
      if (token !== generation || document.hidden || ctx.state !== 'running') {
        if (token === generation) stop();
        else if (owner === 'off' && ctx.state === 'running') ctx.suspend().catch(() => {});
        return false;
      }
      owner = kind; bus.gain.value = kind === 'ambient' ? .016 : volume;
      notify(); return true;
    } catch (error) {
      if (token === generation) stop();
      return false;
    }
  }
  function tone(freq, when, duration, level, type = 'sine') {
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(.0001, when);
    gain.gain.exponentialRampToValueAtTime(level, when + .04);
    gain.gain.exponentialRampToValueAtTime(.0001, when + duration);
    osc.connect(gain); gain.connect(bus); nodes.add(osc);
    osc.onended = () => { nodes.delete(osc); osc.disconnect(); gain.disconnect(); };
    osc.start(when); osc.stop(when + duration + .02);
  }
  async function ambient() {
    if (owner === 'ambient') return true;
    if (!await begin('ambient')) return false;
    for (const [i, freq] of [146.8, 196, 293.66].entries()) {
      const osc = context.createOscillator(), gain = context.createGain();
      osc.frequency.value = freq; gain.gain.value = i === 0 ? .6 : .21;
      osc.connect(gain); gain.connect(bus); nodes.add(osc);
      osc.onended = () => { nodes.delete(osc); osc.disconnect(); gain.disconnect(); }; osc.start();
    }
    return true;
  }
  async function demo({bpm = 112, mode = 'rave', identity = 'sunset', level = .22} = {}) {
    volume = Math.min(.8, Math.max(0, level));
    if (!await begin('demo')) return false;
    let step = 0, next = context.currentTime + .08;
    const token = generation, unit = 60 / bpm;
    const progressions = [[50,57,60,64],[46,53,57,62],[43,50,55,59],[48,55,59,62]];
    const hz = n => 440 * 2 ** ((n - 69) / 12);
    timer = setInterval(() => {
      if (token !== generation) return;
      while (next < context.currentTime + .2) {
        const chord = progressions[Math.floor(step / 8) % 4];
        if (step % 8 === 0) chord.forEach(n => tone(hz(n + 12), next, unit * 7.5, .024));
        if (mode !== 'calm' && step % 2 === 0) tone(hz(chord[0] - 12), next, unit * .7, .105);
        if (mode === 'rave') {
          tone(55, next, .20, .1);
          if (identity === 'latin' && step % 8 === 3) tone(hz(chord[1] + 24), next, unit * .17, .035, 'triangle');
          if (identity === 'time' && step % 4 === 2) tone(hz(chord[2] + 24), next, unit * .18, .027, 'triangle');
        }
        step++; next += unit;
      }
    }, 65);
    return true;
  }
  async function file(player) {
    stop(); players.add(player); const token = generation;
    try {
      await player.play();
      if (token !== generation || document.hidden) { player.pause(); return false; }
      owner = 'file'; notify(); return true;
    } catch { if (token === generation) stop(); return false; }
  }
  function embed(start) { stop(); owner = 'embed'; start(); notify(); }
  window.olaSound = Object.freeze({ambient, demo, file, embed, stop,
    registerCleanup: fn => cleaners.add(fn),
    setVolume: value => { volume = Math.min(.8, Math.max(0, value)); if (bus && owner === 'demo') bus.gain.value = volume; },
    get state() { return {owner, context: context?.state || 'uninitialized', scheduledSources: nodes.size}; }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
})();
