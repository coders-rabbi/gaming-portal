/* মজার শব্দ, সব Web Audio দিয়ে বানানো — কোনো ফাইল নামাতে হয় না */
(function (root) {
  'use strict';
  let ac = null, noise = null, master = null, muted = false, pack = 'twang';

  function ctx() {
    if (muted) return null;
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  /* একটা সুর: f0 থেকে f1, type, vibrato = [গতি, গভীরতা], filter = [ধরন, কম্পাঙ্ক, Q] */
  function tone(o) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + (o.at || 0), d = o.dur || 0.2, osc = a.createOscillator(), g = a.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t);
    if (o.mid) osc.frequency.exponentialRampToValueAtTime(o.mid, t + d * 0.35);
    osc.frequency.exponentialRampToValueAtTime(o.f1 || o.f0, t + d);
    let node = osc;
    if (o.vib) {
      const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = o.vib[0]; lg.gain.setValueAtTime(o.vib[1], t); lg.gain.exponentialRampToValueAtTime(0.01, t + d); l.connect(lg).connect(osc.frequency); l.start(t); l.stop(t + d);
    }
    if (o.filter) { const f = a.createBiquadFilter(); f.type = o.filter[0]; f.frequency.setValueAtTime(o.filter[1], t); if (o.filter[3]) f.frequency.exponentialRampToValueAtTime(o.filter[3], t + d); f.Q.value = o.filter[2] || 1; node.connect(f); node = f; }
    const v = o.vol || 0.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.015, d / 4)); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    node.connect(g).connect(master); osc.start(t); osc.stop(t + d + 0.02);
  }
  /* শব্দের ঝাপটা (টক, ছলাৎ) */
  function hiss(o) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + (o.at || 0), d = o.dur || 0.08, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noise; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f0, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + d); f.Q.value = o.q || 2;
    g.gain.setValueAtTime(o.vol || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + d + 0.02);
  }
  const quack = (f, at, vol) => { tone({ f0: f, mid: f * 1.15, f1: f * 0.7, dur: 0.16, type: 'sawtooth', filter: ['bandpass', 1100, 3], vol: vol || 0.3, at }); tone({ f0: f * 2, f1: f * 1.4, dur: 0.14, type: 'square', filter: ['bandpass', 2400, 6], vol: 0.06, at }); };
  const notes = (list, type, step, vol, at) => list.forEach((f, i) => tone({ f0: f, dur: step * 1.6, type, vol, at: (at || 0) + i * step }));

  /* টোকা, ধাক্কা আর জেতা প্যাক ভেদে আলাদা */
  const PACKS = {
    twang: {
      flick: (p) => { tone({ f0: 130 + p * 70, f1: 70, dur: 0.38, type: 'sawtooth', vib: [32, 26], filter: ['lowpass', 1600, 4, 300], vol: 0.22 }); hiss({ f0: 2500, dur: 0.04, vol: 0.35 }); },
      cap: (n) => { tone({ f0: 300, mid: 900, f1: 600, dur: 0.22, type: 'triangle', vol: 0.22 }); notes([659, 784, 1047, 1319].slice(0, 2 + n), 'triangle', 0.08, 0.15, 0.12); },
    },
    quack: {
      flick: (p) => quack(260 + p * 60),
      cap: (n) => { for (let i = 0; i < n + 1; i++) quack(380 + i * 60, i * 0.15, 0.3); },
    },
    boing: {
      flick: (p) => tone({ f0: 160, mid: 520 + p * 300, f1: 300, dur: 0.5, type: 'sine', vib: [14, 90], vol: 0.3 }),
      cap: (n) => { tone({ f0: 300, f1: 1800, dur: 0.45, type: 'sine', vib: [7, 30], vol: 0.2 }); tone({ f0: 1800, f1: 1800, dur: 0.12, type: 'triangle', vol: 0.12, at: 0.45 + n * 0.02 }); },
    },
    chip: {
      flick: (p) => tone({ f0: 220 + p * 200, f1: 880 + p * 400, dur: 0.12, type: 'square', vol: 0.1 }),
      cap: (n) => notes([523, 659, 784, 1047, 1319].slice(0, 3 + Math.min(2, n)), 'square', 0.06, 0.09),
    },
  };

  const sfx = {
    flick: (p) => PACKS[pack].flick(p),
    capture: (n) => PACKS[pack].cap(n),
    stretch: (p) => tone({ f0: 300 + p * 500, f1: 320 + p * 520, dur: 0.05, type: 'triangle', vol: 0.035 }),
    hit: (k, wall) => { hiss({ f0: wall ? 900 : 1700, dur: 0.05, vol: 0.25 + k * 0.4 }); tone({ f0: wall ? 180 : 420, f1: wall ? 120 : 260, dur: 0.07, type: 'triangle', vol: 0.1 + k * 0.15 }); },
    splash: () => { hiss({ f0: 600, f1: 2600, dur: 0.3, vol: 0.28, q: 1 }); tone({ f0: 900, f1: 300, dur: 0.12, type: 'sine', vol: 0.12, at: 0.05 }); },
    squelch: () => tone({ f0: 140, mid: 90, f1: 60, dur: 0.25, type: 'sawtooth', filter: ['lowpass', 500, 8, 200], vol: 0.2 }),
    fall: () => { [392, 370, 349, 294].forEach((f, i) => tone({ f0: f, f1: f * (i === 3 ? 0.9 : 0.98), dur: i === 3 ? 0.7 : 0.26, type: 'sawtooth', vib: i === 3 ? [6, 10] : null, filter: ['lowpass', 900, 2], vol: 0.13, at: i * 0.24 })); },
    plop: () => tone({ f0: 600, f1: 180, dur: 0.1, type: 'sine', vol: 0.2 }),
    win: () => { notes([523, 659, 784, 1047], 'triangle', 0.11, 0.17); notes([1047, 1319, 1568], 'square', 0.08, 0.05, 0.45); },
    lose: () => notes([392, 330, 262, 196], 'triangle', 0.18, 0.14),
    coin: () => { tone({ f0: 988, f1: 988, dur: 0.07, type: 'square', vol: 0.07 }); tone({ f0: 1319, f1: 1319, dur: 0.2, type: 'square', vol: 0.07, at: 0.07 }); },
    ach: () => notes([784, 988, 1175, 1568], 'triangle', 0.07, 0.13),
    ui: () => tone({ f0: 700, f1: 500, dur: 0.05, type: 'triangle', vol: 0.08 }),
    nope: () => tone({ f0: 200, f1: 150, dur: 0.18, type: 'square', vol: 0.06 }),
  };

  const api = { sfx, ctx, setMuted: (m) => { muted = m; }, setPack: (p) => { if (PACKS[p]) pack = p; }, preview: (p) => { const was = pack; pack = p; sfx.flick(0.6); sfx.capture(1); pack = was; } };
  root.Sound = api;
})(this);
