/* মজার শব্দ, সব Web Audio দিয়ে বানানো: টোকা, কাগজ ঘষা, বাঁশি, দর্শকের চিৎকার, হর্ন */
(function (root) {
  'use strict';
  let ac = null, noise = null, master = null, muted = false, slide = null;

  function ctx() {
    if (muted) return null;
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      master = ac.createGain(); master.gain.value = 0.85; master.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(o) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + (o.at || 0), d = o.dur || 0.2, osc = a.createOscillator(), g = a.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f0, t);
    if (o.mid) osc.frequency.exponentialRampToValueAtTime(o.mid, t + d * 0.35);
    osc.frequency.exponentialRampToValueAtTime(o.f1 || o.f0, t + d);
    if (o.vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg).connect(osc.frequency); l.start(t); l.stop(t + d); }
    let node = osc;
    if (o.filter) { const f = a.createBiquadFilter(); f.type = o.filter[0]; f.frequency.value = o.filter[1]; f.Q.value = o.filter[2] || 1; node.connect(f); node = f; }
    const v = o.vol || 0.2, atk = o.atk || Math.min(0.015, d / 4);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + atk); if (o.hold) g.gain.setValueAtTime(v, t + d - 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    node.connect(g).connect(master); osc.start(t); osc.stop(t + d + 0.02);
  }
  function hiss(o) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + (o.at || 0), d = o.dur || 0.08, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noise; s.loop = true; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f0, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + d); f.Q.value = o.q || 1.5;
    const v = o.vol || 0.3, atk = o.atk || 0.005;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + d + 0.02);
  }
  const notes = (list, type, step, vol, at) => list.forEach((f, i) => tone({ f0: f, dur: step * 1.7, type, vol, at: (at || 0) + i * step }));

  const sfx = {
    flick: (p) => { hiss({ f0: 3200, dur: 0.05, vol: 0.5, q: 0.8 }); tone({ f0: 160 + p * 60, f1: 70, dur: 0.09, type: 'sine', vol: 0.3 }); hiss({ f0: 1200, f1: 500, dur: 0.12, vol: 0.12 * p, at: 0.02 }); },
    post: () => { tone({ f0: 520, mid: 900, f1: 420, dur: 0.35, type: 'sine', vib: [18, 40], vol: 0.22 }); hiss({ f0: 2200, dur: 0.04, vol: 0.2 }); },
    keeper: () => { tone({ f0: 140, f1: 70, dur: 0.12, type: 'triangle', vol: 0.3 }); hiss({ f0: 700, dur: 0.06, vol: 0.25 }); },
    tok: (k) => { hiss({ f0: 1800, dur: 0.04, vol: 0.2 + k * 0.3 }); tone({ f0: 420, f1: 260, dur: 0.06, type: 'triangle', vol: 0.08 + k * 0.12 }); },
    whistle: (n) => { for (let i = 0; i < (n || 1); i++) tone({ f0: 2750, f1: 2700, dur: i === (n || 1) - 1 ? 0.55 : 0.18, type: 'sine', vib: [32, 140], vol: 0.11, atk: 0.01, hold: true, at: i * 0.26 }); },
    roar: (dur) => { const d = dur || 2.2; hiss({ type: 'lowpass', f0: 900, dur: d, vol: 0.35, atk: 0.25 }); hiss({ f0: 500, f1: 700, dur: d * 0.9, vol: 0.18, q: 3, atk: 0.3 }); [0, 0.15, 0.3].forEach((w) => tone({ f0: 330 + w * 200, f1: 420 + w * 100, dur: 0.9, type: 'sawtooth', filter: ['bandpass', 800, 4], vol: 0.04, at: w })); },
    aww: () => { hiss({ f0: 700, f1: 300, dur: 0.9, vol: 0.22, q: 2, atk: 0.1 }); tone({ f0: 330, f1: 220, dur: 0.8, type: 'sawtooth', filter: ['lowpass', 700, 2], vol: 0.06 }); },
    horn: () => [220, 277, 330].forEach((f) => tone({ f0: f, f1: f * 1.01, dur: 0.9, type: 'sawtooth', filter: ['lowpass', 1800, 1], vol: 0.07, atk: 0.04, hold: true })),
    win: () => { notes([523, 659, 784, 1047], 'triangle', 0.12, 0.17); notes([784, 1047, 1319, 1568], 'square', 0.1, 0.05, 0.5); },
    lose: () => notes([392, 330, 262, 196], 'triangle', 0.2, 0.14),
    ui: () => tone({ f0: 700, f1: 500, dur: 0.05, type: 'triangle', vol: 0.08 }),
    unlock: () => notes([784, 988, 1175, 1568], 'triangle', 0.07, 0.13),
    /* কাগজ টেবিলে ঘষার শব্দ: চলার সময় জোর বাড়ে-কমে */
    slide: (speed) => {
      const a = ctx(); if (!a) return;
      if (!slide) { const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.7; g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(); slide = { s, f, g }; }
      const v = Math.min(0.16, speed * 0.008); slide.g.gain.setTargetAtTime(v, a.currentTime, 0.04); slide.f.frequency.setTargetAtTime(1600 + speed * 60, a.currentTime, 0.05);
    },
  };
  root.Sound = { sfx, ctx, setMuted: (m) => { muted = m; if (m && slide) { slide.g.gain.value = 0; } } };
})(this);
