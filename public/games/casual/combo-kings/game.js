// Combo Kings — এক বনাম এক কুংফু টুর্নামেন্ট: ঘুষি-লাথি জুড়ে কম্বো, শূন্যে তুলে মারা, স্পেশাল আর সুপার
// সব ছবি কোডে আঁকা: চরিত্রগুলো কঙ্কাল (হাড়-জোড়া) ধরে আঁকা হয়, তাই প্রতিটা নড়াচড়া আলাদা।
(() => {
  'use strict';

  /* ================================================================ বেসিক */
  const H = 540, GY0 = 324, GY1 = 522, GRAV = 1500;
  let W = 960; // ফোন খাড়া থাকলে ক্যামেরা কাছে আসে: দেখার অংশ সরু হয়, চরিত্র বড় দেখায়
  const cv = document.getElementById('c');
  const mainCtx = cv.getContext('2d');
  let g = mainCtx;
  let K = 1, HS = 1;
  let portrait = false, dprCap = 2;

  function resize() {
    // ফোন খাড়া থাকলে খেলার দৃশ্য উপরে, নিচের ফাঁকা জায়গায় কন্ট্রোল
    portrait = innerHeight > innerWidth * 1.05;
    W = portrait ? 560 : 960;
    document.body.classList.toggle('portrait', portrait);
    const r = portrait ? Math.min(innerWidth / W, (innerHeight * 0.56) / H) : Math.min(innerWidth / W, innerHeight / H);
    const cw = Math.max(1, Math.floor(W * r)), ch = Math.max(1, Math.floor(H * r));
    document.documentElement.style.setProperty('--gameH', ch + 'px');
    // ছোট পর্দায় স্কোর-লাইফের লেখা পড়া যায় না, তাই HUD আলাদা করে বড় করি
    HS = Math.min(1.9, Math.max(1, 0.7 / r));
    const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    K = cv.width / W;
  }
  addEventListener('resize', resize); resize();

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const bn = (n) => String(Math.max(0, Math.floor(n)));
  function mulberry(a) {
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const shadeCache = new Map();
  function shade(hex, amt) {
    const key = hex + amt;
    let v = shadeCache.get(key);
    if (v) return v;
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    if (amt < 0) { const k = Math.max(0, 1 + amt); r *= k; gg *= k; b *= k; }
    else { r += (255 - r) * amt; gg += (255 - gg) * amt; b += (255 - b) * amt; }
    v = `rgb(${r | 0},${gg | 0},${b | 0})`;
    shadeCache.set(key, v);
    return v;
  }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* ================================================================ শব্দ */
  let AC = null, master = null, noiseBuf = null, muted = false;
  function audio() {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        master = AC.createGain(); master.gain.value = 0.5;
        const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.16;
        master.connect(comp); comp.connect(AC.destination);
      } catch (e) { AC = null; }
    }
    if (AC && AC.state === 'suspended') AC.resume();
  }
  function noise() {
    if (!noiseBuf) {
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = AC.createBufferSource(); s.buffer = noiseBuf; return s;
  }
  function env(node, t, peak, dur, attack = 0.005) {
    const gn = AC.createGain();
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(peak, t + attack);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    node.connect(gn); gn.connect(master);
    return gn;
  }
  function tone(type, f0, f1, t, dur, peak) {
    const o = AC.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(o, t, peak, dur); o.start(t); o.stop(t + dur + 0.02);
  }
  function burst(t, dur, peak, type, f0, f1, q = 1) {
    const n = noise(), f = AC.createBiquadFilter();
    f.type = type; f.frequency.setValueAtTime(f0, t); f.Q.value = q;
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    n.connect(f); env(f, t, peak, dur); n.start(t); n.stop(t + dur + 0.02);
  }
  /* ঘুষির শব্দ: কয়েকটা স্তর একসাথে — চামড়ায় চটাস, মাংসে চাপড়, বুকে গমগমে ধাক্কা, ভারী মারে গুম, আর নীল শক্তির ফাটল।
     প্রতিবার সুর একটু আলাদা, কম্বোর প্রতিটা মারে একটু চড়া; সাথে ছোট একটা ঘরের প্রতিধ্বনি */
  let shaper = null, room = null;
  function punchBus() {
    if (shaper) return;
    shaper = AC.createWaveShaper(); const n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * 3.2);
    shaper.curve = c; const sg = AC.createGain(); sg.gain.value = 0.55; shaper.connect(sg); sg.connect(master);
    room = AC.createConvolver(); const len = (AC.sampleRate * 0.42) | 0, b = AC.createBuffer(2, len, AC.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    room.buffer = b; const rg = AC.createGain(); rg.gain.value = 0.3; room.connect(rg); rg.connect(master);
  }
  function layer(src, t, peak, dur, dest, wet, attack = 0.002) {
    const gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(peak, t + attack); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(gn); gn.connect(dest);
    if (wet) { const w = AC.createGain(); w.gain.value = wet; gn.connect(w); w.connect(room); }
  }
  function noiseAt(t, dur) { const n = noise(); n.start(t, Math.random() * 2.5); n.stop(t + dur); return n; }
  function hitSfx(o) {
    if (!AC || muted) return;
    punchBus();
    const t = AC.currentTime + 0.002, v = 1 + (Math.random() - 0.5) * 0.16, hv = o.heavy ? 1 : 0, up = 1 + Math.min(3, o.combo || 0) * 0.06;
    { const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600 * v * up; f.Q.value = 0.9; noiseAt(t, 0.06).connect(f); layer(f, t, 0.5 + hv * 0.2, 0.035, master, 0.12); }
    { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1900 * v, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.09); noiseAt(t, 0.2).connect(f); layer(f, t, 0.7, 0.1 + hv * 0.05, shaper, 0.2); }
    { const os = AC.createOscillator(); os.type = 'sine'; os.frequency.setValueAtTime((hv ? 150 : 190) * v * up, t); os.frequency.exponentialRampToValueAtTime(hv ? 38 : 55, t + 0.16 + hv * 0.12);
      layer(os, t, 0.85 + hv * 0.25, 0.2 + hv * 0.18, shaper, hv ? 0.35 : 0.15); os.start(t); os.stop(t + 0.45); }
    if (hv) {
      const os = AC.createOscillator(); os.type = 'triangle'; os.frequency.setValueAtTime(72, t); os.frequency.exponentialRampToValueAtTime(28, t + 0.42); layer(os, t + 0.01, 0.6, 0.45, master, 0.4); os.start(t); os.stop(t + 0.5);
      const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; noiseAt(t, 0.38).connect(f); layer(f, t + 0.012, 0.35, 0.3, master, 0.5, 0.01);
    }
    if (o.blue) {
      const sw = AC.createOscillator(), f = AC.createBiquadFilter(); sw.type = 'sawtooth'; sw.frequency.setValueAtTime(230 * v * up, t); sw.frequency.exponentialRampToValueAtTime(70, t + 0.22);
      f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(3800, t); f.frequency.exponentialRampToValueAtTime(600, t + 0.22); sw.connect(f);
      layer(f, t, 0.3 + hv * 0.12, 0.24 + hv * 0.1, master, 0.4); sw.start(t); sw.stop(t + 0.42);
      for (let i = 0; i < 3; i++) { const s2 = AC.createOscillator(), t2 = t + i * 0.025, f0 = (1800 + i * 700) * v * up; s2.type = 'sine'; s2.frequency.setValueAtTime(f0, t2); s2.frequency.exponentialRampToValueAtTime(f0 * 1.6, t2 + 0.12); layer(s2, t2, 0.06, 0.13, master, 0.5); s2.start(t2); s2.stop(t2 + 0.16); }
      const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000; noiseAt(t, 0.2).connect(hp); layer(hp, t, 0.16, 0.08 + hv * 0.08, master, 0.3);
    }
  }
  function sfx(type) {
    if (!AC || muted) return;
    const t = AC.currentTime;
    switch (type) {
      case 'step': burst(t, 0.07, 0.09, 'lowpass', 700, 200); break;
      case 'stepMud': burst(t, 0.11, 0.12, 'bandpass', 420, 900, 1.4); break;
      case 'stepWood': tone('sine', 120, 70, t, 0.07, 0.14); burst(t, 0.04, 0.07, 'lowpass', 1400, 500); break;
      case 'swing': { const v = rnd(0.85, 1.2); burst(t, 0.16, 0.28, 'bandpass', 420 * v, 2500 * v, 1.6); burst(t + 0.02, 0.1, 0.1, 'highpass', 3000 * v, 6500 * v, 0.7); break; }
      case 'charge': tone('sine', 320, 980, t, 0.12, 0.035); break;
      case 'hit': tone('sine', 150, 45, t, 0.13, 0.8); burst(t, 0.035, 0.6, 'bandpass', 1900, 900, 0.7); burst(t + 0.01, 0.1, 0.4, 'lowpass', 700, 200); break;
      case 'block': tone('triangle', 260, 120, t, 0.06, 0.4); burst(t, 0.03, 0.55, 'bandpass', 1300, 800, 1); burst(t + 0.012, 0.06, 0.3, 'lowpass', 900, 300); break;
      case 'heavy': tone('sine', 105, 34, t, 0.26, 1); burst(t, 0.04, 0.7, 'bandpass', 1500, 600, 0.7); burst(t + 0.01, 0.18, 0.6, 'lowpass', 600, 140); break;
      case 'blade': tone('triangle', 1800, 900, t, 0.12, 0.18); burst(t, 0.09, 0.4, 'highpass', 3000, 2000); tone('sine', 160, 50, t, 0.14, 0.6); break;
      case 'shot': burst(t, 0.3, 0.9, 'lowpass', 4000, 250); tone('sine', 110, 35, t, 0.2, 0.7); break;
      case 'pickup': tone('square', 660, 660, t, 0.07, 0.12); tone('square', 990, 990, t + 0.07, 0.1, 0.12); break;
      case 'eat': [520, 660, 880].forEach((f, i) => tone('triangle', f, f, t + i * 0.07, 0.1, 0.2)); break;
      case 'ko': tone('sawtooth', 260, 55, t, 0.45, 0.18); break;
      case 'crash': burst(t, 0.5, 0.8, 'lowpass', 900, 120); tone('sine', 80, 30, t, 0.3, 0.6); break;
      case 'hurt': tone('square', 220, 120, t, 0.14, 0.12); break;
      case 'go': [440, 660].forEach((f, i) => tone('triangle', f, f, t + i * 0.12, 0.14, 0.25)); break;
      case 'win': [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, t + i * 0.14, 0.22, 0.25)); break;
      case 'break': burst(t, 0.25, 0.6, 'bandpass', 900, 300, 0.8); break;
      case 'engine': tone('sawtooth', 70, 90, t, 0.3, 0.05); break;
      case 'gong': tone('sine', 196, 188, t, 1.4, 0.32); tone('sine', 394, 384, t, 0.9, 0.12); tone('triangle', 588, 560, t, 0.5, 0.05); burst(t, 0.06, 0.3, 'bandpass', 900, 600, 2); break;
      case 'drop': tone('sine', 92, 40, t, 0.2, 0.55); burst(t, 0.14, 0.35, 'lowpass', 800, 150); break;
      case 'zap': tone('sine', 1500, 260, t, 0.14, 0.1); tone('triangle', 2900, 1100, t, 0.07, 0.05); break;
    }
  }

  /* পরিবেশের শব্দ: নদীর স্রোত বা বাতাস, সাথে পাখি আর ঝিঁঝিঁ */
  let amb = null, chirpT = 2;
  const AMB = { temple: [700, 0.035], bamboo: [520, 0.045], beach: [360, 0.1], fair: [900, 0.03], roof: [260, 0.035], arena: [640, 0.045], dojo: [260, 0.03], river: [520, 0.05], jungle: [1500, 0.022], boat: [380, 0.09], ware: [170, 0.07], drive: [300, 0.07] };
  function ambience(kind, on, dt) {
    if (!AC) return;
    if (!amb) {
      const n = noise(); n.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass';
      const gn = AC.createGain(); gn.gain.value = 0; const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 0.17; lg.gain.value = 120;
      lfo.connect(lg); lg.connect(f.frequency); n.connect(f); f.connect(gn); gn.connect(master); n.start(); lfo.start(); amb = { f, gn };
    }
    const c = on && !muted && AMB[kind];
    amb.gn.gain.setTargetAtTime(c ? c[1] : 0, AC.currentTime, 0.4);
    if (!c) return;
    amb.f.frequency.setTargetAtTime(c[0], AC.currentTime, 0.4);
    chirpT -= dt;
    if (chirpT > 0 || (kind !== 'temple' && kind !== 'bamboo')) return;
    const t = AC.currentTime;
    if (kind === 'bamboo' && Math.random() < 0.5) for (let i = 0; i < 9; i++) tone('sine', 4300, 4100, t + i * 0.055, 0.035, 0.018);
    else { const b = rnd(1700, 2900), n = 2 + Math.floor(rnd(0, 3)); for (let i = 0; i < n; i++) tone('sine', b * rnd(0.95, 1.1), b * rnd(1.1, 1.35), t + i * 0.16, 0.11, 0.028); }
    chirpT = rnd(1.6, 4.5);
  }

  /* ================================================================ চরিত্র */
  // aura: মার লাগলে কোন রঙের আলো; launch / hammer: P P K আর K K P কম্বোর শেষ মার
  const HEROES = {
    rafi: {
      name: 'Rafi', role: 'Tiger Fist — Balanced', scale: 1.0, speed: 165, power: 1.1, reach: 4, atkSpeed: 1.05, maxHp: 120, style: 'tiger', special: 'tiger',
      combo: ['palm', 'rev', 'elbow', 'dpalm'], kicks: ['lowkick', 'sidekick', 'crescent', 'tornado'], kickPow: 1, launch: 'launch', hammer: 'hammer', aura: [255, 140, 50], stats: [0.75, 0.7, 0.65],
      look: { build: 0.98, skin: '#a8714c', shirt: '#c22a20', pants: '#1c1c22', boots: '#1a1410', sleeve: 'none', hair: '#140f0c', hairStyle: 'short', bandana: '#f2eee6', belt: '#111111' },
    },
    mitu: {
      name: 'Mitu', role: 'Crane Kick — Fast', scale: 0.93, speed: 195, power: 0.9, reach: 8, atkSpeed: 1.28, maxHp: 100, style: 'crane', special: 'crane',
      combo: ['chain', 'palm', 'spinfist', 'dragon'], kicks: ['lowkick', 'crescent', 'sidekick', 'tornado'], kickPow: 1.3, launch: 'launchkick', hammer: 'hammerkick', aura: [70, 220, 255], stats: [0.55, 1, 0.75],
      look: { build: 0.86, skin: '#c08a66', shirt: '#2f8fc0', pants: '#ece6d8', boots: '#e4ded2', sleeve: 'short', hair: '#1b1310', hairStyle: 'ponytail', belt: '#e0b030', stripe: '#ffffff' },
    },
    babul: {
      name: 'Babul', role: 'Bear Power — Heavy', scale: 1.12, speed: 130, power: 1.45, reach: 0, atkSpeed: 0.85, maxHp: 150, style: 'bear', special: 'bear',
      combo: ['rev', 'elbow', 'palm', 'dpalm'], kicks: ['lowkick', 'sidekick', 'crescent', 'tornado'], kickPow: 0.9, launch: 'launch', hammer: 'hammer', aura: [120, 230, 90], stats: [1, 0.4, 0.55],
      look: { build: 1.24, belly: 3, skin: '#8a5a3a', shirt: '#3f6a2a', pants: '#3a2a1e', boots: '#1d1916', sleeve: 'none', hair: '#111111', hairStyle: 'bald', beard: '#1b1612', mustache: '#1b1612', belt: '#c08a2a' },
    },
    shapla: {
      name: 'Shapla', role: 'Staff Master — Long Reach', scale: 0.97, speed: 160, power: 1.05, reach: 0, atkSpeed: 0.95, maxHp: 110, staff: true, style: 'staff', special: 'staff',
      combo: ['thrust', 'lift', 'whirl', 'swing'], kicks: ['lowkick', 'sidekick', 'crescent', 'tornado'], kickPow: 0.9, launch: 'launchstaff', hammer: 'hammerstaff', aura: [200, 110, 255], stats: [0.65, 0.6, 1],
      look: { build: 0.88, skin: '#b07a58', shirt: '#6a2a8a', pants: '#24202a', boots: '#18141a', sleeve: 'half', hair: '#120c0a', hairStyle: 'ponytail', gamchha: '#e0b030', belt: '#e0b030' },
    },
    joy: {
      name: 'Joy', role: 'Lightning Hands — Fastest', scale: 0.96, speed: 185, power: 0.95, reach: 4, atkSpeed: 1.35, maxHp: 105, style: 'brawler', special: 'thunder',
      combo: ['chain', 'rev', 'spinfist', 'dpalm'], kicks: ['lowkick', 'sidekick', 'crescent', 'tornado'], kickPow: 1, launch: 'launch', hammer: 'hammer', aura: [255, 228, 60], stats: [0.6, 0.9, 0.6],
      look: { build: 0.92, skin: '#9a6644', shirt: '#e8c020', pants: '#2a4a8a', boots: '#1d1a16', sleeve: 'short', hair: '#0e0b09', hairStyle: 'short', cap: '#d83a2a', belt: '#222222' },
    },
    toofan: {
      name: 'Master Toofan', role: 'Storm Master — Final Boss', scale: 1.08, speed: 172, power: 1.3, reach: 6, atkSpeed: 1.1, maxHp: 170, style: 'tiger', special: 'shadow', boss: true,
      combo: ['palm', 'rev', 'spinfist', 'dpalm'], kicks: ['lowkick', 'sidekick', 'crescent', 'tornado'], kickPow: 1.15, launch: 'launch', hammer: 'hammerkick', aura: [255, 60, 90], stats: [0.95, 0.75, 0.75],
      look: { build: 1.08, skin: '#7a4f33', shirt: '#16161c', pants: '#2a2a30', boots: '#0e0c0b', sleeve: 'long', longShirt: true, hair: '#d8d4cc', hairStyle: 'short', beard: '#e8e4dc', mustache: '#e8e4dc', gamchha: '#8a1a14', belt: '#c9a040' },
    },
  };
  // a0–a1: কখন আঘাত লাগে, step: আঘাতের সাথে কতটা এগোয়, h: শরীরের কোথায় লাগে, back: পেছনের হাত
  const ATK = {
    palm: { dur: 0.3, a0: 0.34, a1: 0.56, range: 62, dmg: 6, step: 14, h: 118 },
    rev: { dur: 0.32, a0: 0.34, a1: 0.56, range: 66, dmg: 8, step: 18, h: 112, back: true },
    elbow: { dur: 0.36, a0: 0.36, a1: 0.58, range: 56, dmg: 10, step: 26, h: 142 },
    dpalm: { dur: 0.5, a0: 0.4, a1: 0.6, range: 68, dmg: 13, step: 34, h: 114, knock: true, kb: 380, vz: 240 },
    chain: { dur: 0.42, a0: 0.16, a1: 0.8, range: 62, dmg: 3, step: 16, h: 120, multi: [0.38, 0.62] },
    spinfist: { dur: 0.42, a0: 0.5, a1: 0.7, range: 68, dmg: 10, step: 18, h: 148 },
    dragon: { dur: 0.52, a0: 0.38, a1: 0.62, range: 60, dmg: 13, step: 22, h: 148, knock: true, kb: 110, vz: 560 },
    lowkick: { dur: 0.32, a0: 0.36, a1: 0.58, range: 74, dmg: 6, h: 48, foot: true },
    sidekick: { dur: 0.42, a0: 0.38, a1: 0.6, range: 86, dmg: 10, step: 16, h: 104, foot: true },
    crescent: { dur: 0.44, a0: 0.34, a1: 0.58, range: 80, dmg: 11, step: 10, h: 150, foot: true },
    tornado: { dur: 0.58, a0: 0.5, a1: 0.74, range: 92, dmg: 15, step: 30, h: 146, knock: true, foot: true },
    sweep: { dur: 0.52, a0: 0.34, a1: 0.7, range: 84, dmg: 7, h: 30, knock: true, kb: 70, vz: 210, around: true, foot: true },
    airpunch: { dur: 0.6, a0: 0.05, a1: 0.95, range: 62, dmg: 12, h: 130, knock: true },
    jumpkick: { dur: 0.6, a0: 0.05, a1: 0.95, range: 74, dmg: 14, h: 130, knock: true, foot: true },
    swing: { dur: 0.46, a0: 0.34, a1: 0.6, range: 90, dmg: 15, step: 16, h: 136, blade: true },
    slash: { dur: 0.42, a0: 0.34, a1: 0.6, range: 88, dmg: 13, step: 16, h: 110, blade: true },
    spinslash: { dur: 0.54, a0: 0.42, a1: 0.72, range: 94, dmg: 17, step: 24, h: 120, blade: true, knock: true },
    thrust: { dur: 0.32, a0: 0.34, a1: 0.56, range: 104, dmg: 8, step: 12, h: 114 },
    lift: { dur: 0.38, a0: 0.32, a1: 0.58, range: 92, dmg: 9, step: 12, h: 120 },
    whirl: { dur: 0.46, a0: 0.25, a1: 0.75, range: 90, dmg: 10, h: 124 },
    spin: { dur: 0.72, a0: 0.12, a1: 0.86, range: 98, dmg: 14, h: 130, knock: true, around: true, foot: true },
    shoot: { dur: 0.32, a0: 0.05, a1: 0.1, shot: true },
    // ঝটকা সরে যাওয়ার পর ছুটে এসে মার। anim: কোন ভঙ্গি দেখাবে (সময়ের হিসাব সেই ভঙ্গির মতোই)
    dash: { dur: 0.5, a0: 0.4, a1: 0.62, range: 78, dmg: 15, step: 110, h: 114, knock: true, kb: 440, vz: 280, anim: 'dpalm' },
    dashstaff: { dur: 0.42, a0: 0.34, a1: 0.56, range: 122, dmg: 15, step: 100, h: 114, knock: true, kb: 420, vz: 260, anim: 'thrust' },
    dashkick: { dur: 0.58, a0: 0.5, a1: 0.74, range: 98, dmg: 17, step: 120, h: 146, knock: true, kb: 380, vz: 340, foot: true, anim: 'tornado' },
    superspin: { dur: 0.8, a0: 0.12, a1: 0.86, range: 155, dmg: 26, h: 130, knock: true, kb: 420, vz: 420, around: true, foot: true, anim: 'spin' },
    // কম্বোর শেষ মার: launch = শূন্যে তুলে দেয় (তারপর আবার মারা যায়), hammer = দূরে ছিটকে ফেলে
    launch: { dur: 0.42, a0: 0.36, a1: 0.6, range: 70, dmg: 11, step: 24, h: 146, knock: true, kb: 20, vz: 560, launch: true, anim: 'dragon' },
    launchkick: { dur: 0.42, a0: 0.34, a1: 0.58, range: 86, dmg: 11, step: 16, h: 150, knock: true, kb: 20, vz: 560, launch: true, foot: true, anim: 'crescent' },
    launchstaff: { dur: 0.4, a0: 0.32, a1: 0.58, range: 104, dmg: 11, step: 14, h: 130, knock: true, kb: 20, vz: 560, launch: true, anim: 'lift' },
    hammer: { dur: 0.52, a0: 0.4, a1: 0.6, range: 74, dmg: 16, step: 44, h: 116, knock: true, kb: 560, vz: 240, anim: 'dpalm' },
    hammerkick: { dur: 0.52, a0: 0.4, a1: 0.62, range: 94, dmg: 16, step: 30, h: 104, knock: true, kb: 540, vz: 240, foot: true, anim: 'sidekick' },
    hammerstaff: { dur: 0.5, a0: 0.34, a1: 0.6, range: 112, dmg: 16, step: 24, h: 136, knock: true, kb: 520, vz: 260, anim: 'swing' },
    // স্পেশাল (C / L): প্রতিটা চরিত্রের নিজের ধারার টানা মার। sp: স্পেশালের অংশ, মুঠি-পায়ে নীল আলো
    sp_jab: { dur: 0.22, a0: 0.34, a1: 0.56, range: 74, dmg: 7, step: 26, h: 118, anim: 'palm', sp: 1 },
    sp_jab2: { dur: 0.22, a0: 0.34, a1: 0.56, range: 76, dmg: 7, step: 26, h: 112, back: true, anim: 'rev', sp: 1 },
    sp_upper: { dur: 0.5, a0: 0.38, a1: 0.62, range: 74, dmg: 18, step: 34, h: 148, knock: true, kb: 150, vz: 640, anim: 'dragon', sp: 1 },
    sp_crescent: { dur: 0.36, a0: 0.34, a1: 0.58, range: 88, dmg: 9, step: 22, h: 150, foot: true, anim: 'crescent', sp: 1 },
    sp_side: { dur: 0.36, a0: 0.38, a1: 0.6, range: 94, dmg: 10, step: 30, h: 104, foot: true, anim: 'sidekick', sp: 1 },
    sp_tornado: { dur: 0.5, a0: 0.5, a1: 0.74, range: 98, dmg: 12, step: 40, h: 146, foot: true, anim: 'tornado', sp: 1 },
    sp_whirlkick: { dur: 0.62, a0: 0.12, a1: 0.86, range: 122, dmg: 16, h: 130, knock: true, kb: 360, vz: 460, around: true, foot: true, anim: 'spin', sp: 1 },
    sp_thrust: { dur: 0.28, a0: 0.34, a1: 0.56, range: 122, dmg: 9, step: 24, h: 114, anim: 'thrust', sp: 1 },
    sp_lift: { dur: 0.32, a0: 0.32, a1: 0.58, range: 106, dmg: 10, step: 20, h: 120, anim: 'lift', sp: 1 },
    sp_whirl: { dur: 0.42, a0: 0.25, a1: 0.75, range: 114, dmg: 10, h: 124, around: true, anim: 'whirl', sp: 1 },
    sp_staffsweep: { dur: 0.5, a0: 0.34, a1: 0.6, range: 126, dmg: 17, step: 24, h: 136, knock: true, kb: 380, vz: 360, around: true, anim: 'swing', sp: 1 },
    sp_elbow: { dur: 0.3, a0: 0.36, a1: 0.58, range: 66, dmg: 9, step: 30, h: 142, anim: 'elbow', sp: 1 },
    sp_dpalm: { dur: 0.34, a0: 0.4, a1: 0.6, range: 72, dmg: 11, step: 34, h: 114, anim: 'dpalm', sp: 1 },
    sp_quake: { dur: 0.56, a0: 0.34, a1: 0.7, range: 150, dmg: 18, h: 30, knock: true, kb: 300, vz: 520, around: true, foot: true, anim: 'sweep', sp: 1, quake: true },
    sp_chain: { dur: 0.3, a0: 0.16, a1: 0.8, range: 70, dmg: 4, step: 22, h: 120, multi: [0.38, 0.62], anim: 'chain', sp: 1 },
    sp_spinfist: { dur: 0.3, a0: 0.5, a1: 0.7, range: 74, dmg: 9, step: 26, h: 148, anim: 'spinfist', sp: 1 },
    sp_blast: { range: 210, dmg: 16, h: 110, knock: true, kb: 440, vz: 440, around: true, sp: 1 },
  };
  const SPECIALS = {
    tiger: { name: 'TIGER FURY!', seq: ['sp_jab', 'sp_jab2', 'sp_jab', 'sp_jab2', 'sp_upper'] }, // ঝড়ের মতো ঘুষি, শেষে উড়িয়ে দেওয়া আপারকাট
    crane: { name: 'CRANE STORM!', seq: ['sp_crescent', 'sp_side', 'sp_tornado', 'sp_whirlkick'] }, // টানা লাথি, শেষে ঘুরন্ত লাথি
    staff: { name: 'STAFF STORM!', seq: ['sp_thrust', 'sp_lift', 'sp_whirl', 'sp_staffsweep'] }, // খোঁচা, তোলা, ঘোরানো, শেষে চারপাশে ঝাড়ু
    bear: { name: 'BEAR QUAKE!', seq: ['sp_elbow', 'sp_dpalm', 'sp_elbow', 'sp_quake'] }, // ভারী কনুই-থাবা, শেষে মাটি কাঁপানো ঘূর্ণি
    thunder: { name: 'THUNDER RUSH!', seq: ['sp_chain', 'sp_chain', 'sp_spinfist', 'sp_upper'] }, // বিদ্যুতের মতো টানা ঘুষি
    shadow: { name: 'SHADOW STORM!', seq: ['sp_jab', 'sp_side', 'sp_jab2', 'sp_tornado', 'sp_upper'] }, // ঘুষি-লাথি মিশিয়ে ঝড়
  };
  const FINISHERS = { spin: 1, sweep: 1, dash: 1, dashstaff: 1, dashkick: 1, superspin: 1, launch: 1, launchkick: 1, launchstaff: 1, hammer: 1, hammerkick: 1, hammerstaff: 1 };
  Object.keys(ATK).forEach((k) => { if (ATK[k].sp) FINISHERS[k] = 1; });
  const WEAPON_INFO = { dao: { name: 'Machete', uses: 14 }, rifle: { name: 'Gun', uses: 6 }, lathi: { name: 'Stick', uses: 18 } };

  /* ================================================================ চরিত্র আঁকা */
  // কোণের নিয়ম: ০ = সোজা নিচে, ধনাত্মক = সামনের দিকে। চরিত্র সবসময় ডানমুখী ধরে আঁকা হয়, তারপর আয়না করা হয়।
  /* ---------------------------------------------------------------- আলো-ছায়া */
  // প্রতিটা পর্বের আলোর দিক, রং আর ছায়া। lx,ly = আলো যেদিক থেকে আসে; sk,sq = মাটিতে ছায়া কতটা হেলে ও লম্বা হয়
  const LIGHT = {
    river: { lx: 0.8, ly: -0.6, rim: '255,184,120', ra: 0.8, dark: '28,20,46', da: 0.42, amb: 'rgba(58,30,46,.24)', sk: 0.6, sq: 0.3, sa: 0.42, mud: '74,54,34' },
    jungle: { lx: -0.45, ly: -0.9, rim: '222,240,170', ra: 0.55, dark: '6,16,10', da: 0.5, amb: 'rgba(22,48,28,.2)', sk: -0.2, sq: 0.17, sa: 0.42, mud: '44,34,20' },
    boat: { lx: 0.55, ly: -0.83, rim: '255,250,232', ra: 0.6, dark: '18,36,58', da: 0.36, amb: 'rgba(120,160,190,.05)', sk: 0.35, sq: 0.22, sa: 0.4, mud: '80,54,32' },
    ware: { lx: 0.12, ly: -1, rim: '255,208,136', ra: 0.7, dark: '4,2,2', da: 0.52, amb: 'rgba(34,20,10,.2)', sk: 0.05, sq: 0.15, sa: 0.5, mud: '46,42,36' },
    drive: { lx: 0.8, ly: -0.6, rim: '255,180,116', ra: 0.75, dark: '30,18,34', da: 0.42, amb: 'rgba(74,38,28,.2)', sk: 0.55, sq: 0.24, sa: 0.42, mud: '110,84,56' },
    dojo: { lx: 0.25, ly: -0.97, rim: '255,186,120', ra: 0.75, dark: '10,4,2', da: 0.5, amb: 'rgba(70,26,8,.16)', sk: 0.1, sq: 0.15, sa: 0.5, mud: '60,40,24' },
    temple: { lx: 0.6, ly: -0.8, rim: '255,244,220', ra: 0.6, dark: '30,40,64', da: 0.36, amb: 'rgba(150,180,210,.06)', sk: 0.45, sq: 0.22, sa: 0.38, mud: '120,110,96' },
    bamboo: { lx: -0.4, ly: -0.9, rim: '230,250,190', ra: 0.55, dark: '8,22,12', da: 0.48, amb: 'rgba(30,60,30,.18)', sk: -0.2, sq: 0.17, sa: 0.42, mud: '60,46,28' },
    beach: { lx: 0.8, ly: -0.6, rim: '255,176,110', ra: 0.85, dark: '40,24,60', da: 0.42, amb: 'rgba(90,40,60,.2)', sk: 0.6, sq: 0.3, sa: 0.4, mud: '170,134,92' },
    fair: { lx: -0.3, ly: -0.95, rim: '255,204,150', ra: 0.75, dark: '24,10,40', da: 0.46, amb: 'rgba(70,30,80,.18)', sk: -0.1, sq: 0.15, sa: 0.46, mud: '80,56,36' },
    roof: { lx: -0.6, ly: -0.8, rim: '120,220,255', ra: 0.8, dark: '6,6,20', da: 0.52, amb: 'rgba(30,20,70,.2)', sk: -0.3, sq: 0.18, sa: 0.5, mud: '50,52,60' },
    arena: { lx: 0.1, ly: -1, rim: '255,236,200', ra: 0.8, dark: '6,4,10', da: 0.55, amb: 'rgba(40,10,20,.15)', sk: 0.05, sq: 0.14, sa: 0.55, mud: '60,30,30' },
    menu: { lx: 0.7, ly: -0.7, rim: '255,206,140', ra: 0.7, dark: '8,10,14', da: 0.45, amb: 'rgba(0,0,0,0)', sk: 0.4, sq: 0.1, sa: 0.4, mud: '60,46,32' },
  };
  let SC = LIGHT.menu;
  let LX = 0.7, LY = -0.7;      // আঁকার সময় চরিত্রের নিজের দিক ধরে আলো
  // মান: ০ = পুরো, ১ = একটু কম পিক্সেল, ২ = আলো-ছায়ার বাড়তি কাজও বন্ধ
  let LOWQ = false, level = 0;
  function setLevel(n) { level = n; LOWQ = n > 1; dprCap = [2, 1.25, 1][n]; resize(); }
  const bufA = mk(8, 8), bufB = mk(8, 8), bufC = mk(8, 8);
  const cxA = bufA.getContext('2d'), cxB = bufB.getContext('2d'), cxC = bufC.getContext('2d');
  const grainPat = (() => {
    const c = mk(128, 128), x = c.getContext('2d'), im = x.createImageData(128, 128), R = mulberry(99);
    for (let i = 0; i < im.data.length; i += 4) { const v = R(); im.data[i] = im.data[i + 1] = im.data[i + 2] = v < 0.5 ? 0 : 255; im.data[i + 3] = Math.abs(v - 0.5) * 22; }
    x.putImageData(im, 0, 0);
    return mainCtx.createPattern(c, 'repeat');
  })();
  function contactShadow(x, y, rx, a) {
    g.save(); g.translate(x, y); g.scale(1, 0.24);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.55, `rgba(0,0,0,${a * 0.55})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
  }
  // প্রতিটা জিনিস এক বড় ক্যানভাসে পাশাপাশি এঁকে, একবারেই সবার কিনারায় রোদ আর উল্টো দিকে ছায়া বানাই।
  // আলাদা আলাদা করলে ফ্রেমপ্রতি অনেকবার ক্যানভাস কপি হয়, খেলা আটকে যায়।
  const litQ = [];
  function lit(x, y, o, draw) {
    litQ.push({ x, y, o, draw });
  }
  // কম গ্রাফিক্স: আলোর বাড়তি কাজ ছাড়া সরাসরি আঁকা
  function plainDraw({ x, y, o, draw }) {
    const lift = o.lift || 0, alpha = o.alpha == null ? 1 : o.alpha;
    contactShadow(x + (o.cx || 0), y, (o.cr || 30) * Math.max(0.5, 1 - lift / 320), 0.55 * alpha);
    g.save(); g.globalAlpha = alpha; g.translate(x, y - lift); draw(); g.restore();
    if (o.after) o.after();
  }
  function flushLit(kk) {
    if (!litQ.length) return;
    if (LOWQ && !kk) {
      humanBatch(litQ, (q) => g.translate(q.x, q.y - (q.o.lift || 0))); const l = litQ.splice(0); l.forEach(plainDraw); humanDone(); return;
    }
    const k = kk || Math.min(1.6, K), PAD = 10, AW = 2048;
    let ax = 0, ay = 0, rowH = 0, uw = 0;
    for (const q of litQ) {
      q.w = Math.min(AW, Math.ceil(2 * q.o.hw * k)); q.h = Math.ceil((q.o.up + q.o.dn) * k);
      if (ax + q.w > AW) { ax = 0; ay += rowH + PAD; rowH = 0; }
      q.ax = ax; q.ay = ay; ax += q.w + PAD; rowH = Math.max(rowH, q.h); uw = Math.max(uw, ax);
    }
    const w = Math.min(AW, uw), h = ay + rowH;
    if (bufA.width < w || bufA.height < h) {
      const nw = Math.max(bufA.width, w), nh = Math.max(bufA.height, h);
      bufA.width = nw; bufA.height = nh; bufB.width = Math.ceil(nw / 2); bufB.height = Math.ceil(nh / 2);
      bufC.width = Math.ceil(nw / 5); bufC.height = Math.ceil(nh / 5);
    }
    const out = g;
    cxA.setTransform(1, 0, 0, 1, 0, 0); cxA.globalCompositeOperation = 'source-over'; cxA.globalAlpha = 1; cxA.clearRect(0, 0, w, h);
    g = cxA;
    humanBatch(litQ, (q) => g.setTransform(k, 0, 0, k, q.ax + q.o.hw * k, q.ay + q.o.up * k));
    for (const q of litQ) {
      g.save(); g.beginPath(); g.rect(q.ax, q.ay, q.w, q.h); g.clip();
      g.setTransform(k, 0, 0, k, q.ax + q.o.hw * k, q.ay + q.o.up * k); q.draw(); g.restore();
    }
    humanDone(); g = out;
    cxA.globalCompositeOperation = 'source-atop'; cxA.fillStyle = SC.amb; cxA.fillRect(0, 0, w, h);
    for (const q of litQ) {
      { // আলোর উল্টো পাশটা গাঢ়
        const cx = q.ax + (q.o.hw + (q.o.cx || 0)) * k, r = (q.o.cr || 30) * 0.9 * k, s = Math.sign(SC.lx), gr = cxA.createLinearGradient(cx - s * r, q.ay, cx + s * r * 0.6, q.ay - SC.ly * r * 0.5);
        gr.addColorStop(0, `rgba(${SC.dark},${SC.da})`); gr.addColorStop(1, `rgba(${SC.dark},0)`); cxA.fillStyle = gr; cxA.fillRect(q.ax, q.ay, q.w, q.h);
      }
      if (q.o.mud) {
        const y0 = q.ay + (q.o.up - q.o.mud) * k, y1 = q.ay + q.o.up * k, gr = cxA.createLinearGradient(0, y0, 0, y1);
        gr.addColorStop(0, `rgba(${SC.mud},0)`); gr.addColorStop(1, `rgba(${SC.mud},.5)`); cxA.fillStyle = gr; cxA.fillRect(q.ax, y0, q.w, q.ay + q.h - y0);
      }
      if (q.o.flash) { cxA.fillStyle = 'rgba(255,232,200,.5)'; cxA.fillRect(q.ax, q.ay, q.w, q.h); }
    }
    cxA.fillStyle = grainPat; cxA.fillRect(0, 0, w, h);
    // কিনারার রোদ: একই আকারের রোদ-রঙা ছায়াছবি শরীরের একটু পেছনে, আলোর দিকে সরিয়ে বসাই (আধা মাপে, তাই হালকা)
    cxB.globalCompositeOperation = 'source-over'; cxB.clearRect(0, 0, bufB.width, bufB.height); cxB.drawImage(bufA, 0, 0, w, h, 0, 0, w / 2, h / 2);
    cxB.globalCompositeOperation = 'source-in'; cxB.fillStyle = `rgb(${SC.rim})`; cxB.fillRect(0, 0, bufB.width, bufB.height);
    // মাটিতে পড়া ছায়া: ছোট ক্যানভাসে নিলে কিনারা নিজে থেকেই নরম হয়
    cxC.globalCompositeOperation = 'source-over'; cxC.clearRect(0, 0, bufC.width, bufC.height); cxC.drawImage(bufA, 0, 0, w, h, 0, 0, w / 5, h / 5);
    cxC.globalCompositeOperation = 'source-in'; cxC.fillStyle = '#000'; cxC.fillRect(0, 0, bufC.width, bufC.height);
    for (const q of litQ) {
      const o = q.o, lift = o.lift || 0, alpha = o.alpha == null ? 1 : o.alpha, dw = q.w / k, dh = q.h / k, x = q.x - o.hw, y = q.y - o.up - lift;
      contactShadow(q.x + (o.cx || 0), q.y, (o.cr || 30) * Math.max(0.5, 1 - lift / 320), 0.5 * alpha * Math.max(0.3, 1 - lift / 200));
      g.save(); g.globalAlpha = SC.sa * alpha; g.translate(q.x, q.y); g.transform(1, 0, SC.sk, -SC.sq, 0, 0);
      g.drawImage(bufC, q.ax / 5, q.ay / 5, q.w / 5, q.h / 5, -o.hw, -o.up - lift, dw, dh); g.restore();
      const ga = g.globalAlpha;
      if (alpha > 0.98) { g.globalAlpha = SC.ra; g.drawImage(bufB, q.ax / 2, q.ay / 2, q.w / 2, q.h / 2, x + SC.lx * 1.3, y + SC.ly * 1.2, dw, dh); }
      g.globalAlpha = alpha; g.drawImage(bufA, q.ax, q.ay, q.w, q.h, x, y, dw, dh);
      g.globalAlpha = ga;
      if (o.after) o.after();
    }
    litQ.length = 0;
  }

  // গোল অঙ্গের ছায়া: আলোর দিকে উজ্জ্বল, উল্টো দিকে অন্ধকার
  function roundFill(x0, y0, x1, y1, hex, d, k = 0.62) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
    const p = 0.5 + 0.34 * ((dx / L) * LX + (dy / L) * LY);
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i <= 4; i++) {
      const t = i / 4, a = d + 0.09 - k * Math.pow(Math.abs(t - p), 1.35);
      gr.addColorStop(t, shade(hex, Math.round(a * 40) / 40));
    }
    return gr;
  }
  // b = মাঝখানের পেশির ফোলা, bp = কোথায় ফোলা
  function limb(x1, y1, x2, y2, w1, w2, hex, d, b = 0, bp = 0.35) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 0.001, nx = -dy / L, ny = dx / L, th = Math.atan2(dy, dx);
    const mx = lerp(x1, x2, bp), my = lerp(y1, y2, bp), mw = lerp(w1, w2, bp) / 2 + b, w = Math.max(w1, w2) / 2 + b * 0.5;
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    g.beginPath();
    g.moveTo(x1 + (nx * w1) / 2, y1 + (ny * w1) / 2);
    g.quadraticCurveTo(mx + nx * mw, my + ny * mw, x2 + (nx * w2) / 2, y2 + (ny * w2) / 2);
    g.arc(x2, y2, w2 / 2, th + Math.PI / 2, th - Math.PI / 2, true);
    g.quadraticCurveTo(mx - nx * mw, my - ny * mw, x1 - (nx * w1) / 2, y1 - (ny * w1) / 2);
    g.arc(x1, y1, w1 / 2, th - Math.PI / 2, th - Math.PI * 1.5, true);
    g.closePath();
    g.fillStyle = roundFill(cx - nx * w, cy - ny * w, cx + nx * w, cy + ny * w, hex, d); g.fill();
  }
  function crease(x1, y1, cx, cy, x2, y2, col, w) {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
  }
  const plaidCache = {};
  function plaid(a, b) {
    const key = a + b;
    if (!plaidCache[key]) {
      const c = mk(16, 16), x = c.getContext('2d');
      x.fillStyle = a; x.fillRect(0, 0, 16, 16);
      x.fillStyle = b; x.globalAlpha = 0.55; x.fillRect(0, 5, 16, 3); x.fillRect(5, 0, 3, 16);
      x.globalAlpha = 0.25; x.fillStyle = '#fff'; x.fillRect(0, 12, 16, 1); x.fillRect(12, 0, 1, 16);
      x.globalAlpha = 0.12; x.fillStyle = '#000'; for (let i = 0; i < 16; i += 2) x.fillRect(0, i, 16, 1);
      plaidCache[key] = mainCtx.createPattern(c, 'repeat');
    }
    return plaidCache[key];
  }

  /* কুংফুর ভঙ্গি। এক সারি = [শরীরের ঝোঁক, মাথা, পেছনের হাত (বাহু, কনুই), সামনের হাত, পেছনের পা (ঊরু, হাঁটু), সামনের পা] */
  const STANCE = {
    tiger: [0.08, 0, 0.12, 2.05, 0.9, 0.82, -0.69, -0.1, 0.85, -0.94],   // নিচু ধনুক-পা, সামনে খোলা হাত
    crane: [-0.03, 0, 0.6, 1.95, 1.2, 0.62, 0.2, -0.62, 0.62, -0.4],    // বিড়াল-পা: ওজন পেছনে, সামনের পা হালকা
    staff: [0.06, 0, 0.3, 1.2, 0.5, 0.95, -0.59, -0.1, 0.71, -0.78],
    brawler: [0.12, -0.04, 0.5, 1.95, 0.8, 1.45, -0.48, -0.14, 0.6, -0.68],
    bear: [0.14, 0, 0.55, 1.1, 1, 0.95, -0.64, -0.1, 0.74, -0.74],
  };
  const HANDS = { tiger: ['fist', 'push'], crane: ['blade', 'blade'], bear: ['push', 'push'] };
  const styleOf = (e) => (e.hero ? e.hero.style : e.type === 'brute' ? 'bear' : 'brawler');
  const unpack = (a) => ({ lean: a[0], head: a[1], ua: [a[2], a[4]], ea: [a[3], a[5]], th: [a[6], a[8]], kn: [a[7], a[9]], wa: null, turn: 0, hop: 0 });
  // প্রতিটা মার: [সময়, ভঙ্গি, {turn: শরীর ঘোরা, hop: শূন্যে ওঠা, wa: অস্ত্রের কোণ}]
  // প্রথমে গুটিয়ে শক্তি জমায়, তারপর ঝটকায় ছাড়ে, এক মুহূর্ত থামে, শেষে ভঙ্গিতে ফেরে
  const MOVES = {
    palm: { hands: ['fist', 'push'], keys: [
      [0.2, [-0.02, 0, 0.75, 1.3, -1.0, 2.3, -0.56, -0.3, 0.71, -1.14]],
      [0.4, [0.16, -0.06, -0.75, 2.15, 1.42, 0.03, -0.87, -0.02, 0.97, -1.02]],
      [0.6, [0.15, -0.05, -0.72, 2.15, 1.4, 0.05, -0.87, -0.02, 0.97, -1.02]]] },
    rev: { hands: ['fist', 'fist'], keys: [
      [0.2, [-0.02, 0, -0.8, 2.2, 1.25, 0.4, -0.49, -0.35, 0.71, -0.99]],
      [0.4, [0.24, -0.1, 1.36, 0.02, -0.7, 2.2, -1, -0.02, 1.02, -1.14]],
      [0.6, [0.23, -0.1, 1.34, 0.04, -0.7, 2.2, -1, -0.02, 1.02, -1.14]]] },
    elbow: { hands: ['push', 'fist'], keys: [
      [0.22, [-0.08, 0, 1, 0.9, -0.2, 2.35, -0.3, -0.5, 0.5, -0.9]],
      [0.42, [0.26, -0.1, 0.95, 1.7, 1.24, 2.95, -1.06, -0.02, 1.08, -1.22]],
      [0.62, [0.25, -0.1, 0.95, 1.7, 1.22, 2.95, -1.06, -0.02, 1.08, -1.22]]] },
    dpalm: { hands: ['push', 'push'], keys: [
      [0.28, [-0.12, 0.05, -0.8, 2.3, -0.95, 2.35, 0.1, -0.85, 0.55, -1]],
      [0.46, [0.24, -0.1, 1.22, 0.12, 1.42, 0.06, -1.14, -0.01, 1.16, -1.33]],
      [0.68, [0.23, -0.1, 1.22, 0.14, 1.4, 0.08, -1.14, -0.01, 1.16, -1.33]]] },
    chain: { hands: ['fist', 'fist'], keys: [
      [0.08, [0.02, 0, 0.75, 1.75, 0.6, 1.9, -0.3, -0.35, 0.48, -0.6]],
      [0.22, [0.1, -0.03, 0.6, 1.85, 1.5, 0.05, -0.59, -0.2, 0.78, -0.88]],
      [0.46, [0.12, -0.03, 1.5, 0.05, 0.6, 1.9, -0.64, -0.16, 0.8, -0.91]],
      [0.7, [0.15, -0.04, 0.55, 1.9, 1.48, 0.03, -0.69, -0.1, 0.85, -0.94]]] },
    spinfist: { hands: ['blade', 'fist'], keys: [
      [0.2, [0.05, 0, 0.6, 1.9, 0.75, 2.4, -0.25, -0.5, 0.4, -0.7]],
      [0.42, [0.02, 0, 0.5, 2, 0.9, 2.2, -0.12, -0.4, 0.25, -0.55], { turn: 0.72 }],
      [0.56, [0.1, -0.05, -0.8, 1.4, 1.6, 0.02, -0.82, -0.04, 0.94, -0.99], { turn: 1 }],
      [0.72, [0.1, -0.05, -0.8, 1.4, 1.62, 0.06, -0.82, -0.04, 0.94, -0.99], { turn: 1 }]] },
    dragon: { hands: ['blade', 'fist'], keys: [
      [0.28, [0.42, -0.2, 0.6, 1.9, -0.35, 1.9, 0.35, -1.3, 1, -1.65]],
      [0.46, [-0.1, -0.15, -0.5, 2.1, 2.55, 0.42, -0.22, -0.05, 0.85, -1.5], { hop: 22 }],
      [0.64, [-0.12, -0.18, -0.55, 2.1, 2.75, 0.25, -0.2, -0.1, 0.7, -1.3], { hop: 26 }],
      [0.82, [0.1, 0, 0.5, 1.9, 1.3, 1, -0.63, -0.35, 0.85, -1.21]]] },
    lowkick: { hands: ['fist', 'blade'], keys: [
      [0.22, [-0.04, 0, 0.5, 1.9, 0.9, 1.1, -0.12, -0.3, 1.05, -1.75]],
      [0.42, [-0.14, 0.08, 0.35, 2, 0.95, 0.9, -0.16, -0.24, 0.8, -0.04]],
      [0.6, [-0.12, 0.08, 0.35, 2, 0.95, 0.9, -0.16, -0.24, 0.8, -0.08]],
      [0.8, [0, 0, 0.4, 2, 0.9, 1, -0.2, -0.24, 0.85, -1.2]]] },
    sidekick: { hands: ['fist', 'blade'], keys: [
      [0.26, [-0.16, 0.1, 0.5, 2, 0.85, 1.5, -0.08, -0.22, 1.75, -2.25]],
      [0.42, [-0.62, 0.45, -0.25, 2.1, 1.15, 0.55, -0.24, -0.04, 1.6, -0.01]],
      [0.62, [-0.6, 0.45, -0.25, 2.1, 1.15, 0.55, -0.24, -0.04, 1.58, -0.03]],
      [0.8, [-0.2, 0.15, 0.3, 2, 0.95, 1.1, -0.12, -0.2, 1.5, -1.9]]] },
    crescent: { hands: ['blade', 'blade'], keys: [
      [0.2, [0.1, -0.05, 0.9, 1.2, 0.5, 1.5, 0.1, -0.35, -0.35, -0.55]],
      [0.4, [-0.3, 0.2, -0.75, 0.6, 1.3, 0.5, -0.2, -0.06, 2.12, -0.12]],
      [0.56, [-0.34, 0.24, -0.95, 0.5, 1.45, 0.4, -0.2, -0.06, 2.02, -0.03]],
      [0.78, [0.02, 0, 0.2, 1.7, 1, 0.9, -0.3, -0.15, 0.95, -0.5]]] },
    tornado: { hands: ['blade', 'blade'], keys: [
      [0.18, [0.26, -0.1, -0.7, 0.8, 0.9, 0.9, 0.3, -1.05, 0.75, -1.3]],
      [0.4, [0, 0, 0.8, 1.2, 1.2, 0.9, 1.15, -1.7, 0.4, -1.1], { turn: 0.6, hop: 34 }],
      [0.56, [-0.4, 0.28, -0.9, 0.5, 1.35, 0.6, 0.35, -1.55, 1.98, -0.02], { turn: 1, hop: 44 }],
      [0.72, [-0.36, 0.25, -0.9, 0.6, 1.3, 0.6, 0.25, -1.2, 1.85, -0.1], { turn: 1, hop: 26 }],
      [0.86, [0.16, 0, 0.3, 1.8, 1, 0.9, -0.56, -0.55, 1.06, -1.49], { turn: 1 }]] },
    sweep: { hands: ['push', 'blade'], keys: [
      [0.22, [0.42, -0.2, 0.35, 0.5, 0.9, 1.1, 1.05, -2.15, 1, -1.6]],
      [0.42, [0.5, -0.3, -0.75, 0.25, 0.8, 1.2, 1.2, -2.35, 1.34, -0.04], { turn: 0.35 }],
      [0.7, [0.5, -0.3, -0.75, 0.25, 0.8, 1.2, 1.2, -2.35, 1.34, -0.04], { turn: 1 }],
      [0.84, [0.3, -0.1, 0.3, 1.5, 0.9, 1, 0.5, -1.4, 0.9, -1.5], { turn: 1 }]] },
    spin: { hands: ['blade', 'blade'], keys: [
      [0.12, [0.3, -0.1, -0.5, 0.8, 0.8, 0.9, 0.3, -1.1, 0.8, -1.4]],
      [0.28, [-0.2, 0.15, -1.2, 0.4, 1.4, 0.4, 0.3, -1.3, 1.62, -0.03], { turn: 0.6, hop: 30 }],
      [0.82, [-0.22, 0.16, -1.2, 0.4, 1.4, 0.4, 0.3, -1.3, 1.62, -0.03], { turn: 3, hop: 30 }],
      [0.92, [0.2, 0, 0.3, 1.6, 1, 0.9, -0.56, -0.6, 1.06, -1.49], { turn: 3 }]] },
    // অস্ত্রের মার
    swing: { keys: [
      [0.3, [-0.14, 0.05, 2.3, 0.7, 2.95, 0.3, -0.2, -0.4, 0.5, -0.85], { wa: 4.5 }],
      [0.5, [0.3, -0.12, 0.45, 0.9, 0.85, 0.22, -1, -0.02, 1.05, -1.19], { wa: 1.75 }],
      [0.66, [0.3, -0.12, 0.35, 1, 0.7, 0.25, -1, -0.02, 1.05, -1.19], { wa: 1.6 }]] },
    slash: { keys: [
      [0.28, [0.28, -0.1, 0.9, 1.5, -0.55, 0.35, -0.3, -0.5, 0.65, -1]],
      [0.48, [-0.02, 0, -0.5, 1.9, 1.75, 0.12, -0.79, -0.04, 0.88, -0.94]],
      [0.64, [-0.08, 0, -0.6, 1.9, 2.3, 0.15, -0.79, -0.04, 0.85, -0.88]]] },
    spinslash: { keys: [
      [0.2, [0.12, 0, 0.7, 1.6, 0.4, 1.5, -0.2, -0.6, 0.45, -0.8]],
      [0.42, [0.02, 0, -0.8, 0.6, 1.4, 0.3, -0.12, -0.35, 0.3, -0.5], { turn: 0.7 }],
      [0.6, [0.2, -0.08, -0.95, 0.6, 1.5, 0.04, -1, -0.02, 1.05, -1.19], { turn: 1 }],
      [0.74, [0.2, -0.08, -0.95, 0.6, 1.4, 0.1, -1, -0.02, 1.05, -1.19], { turn: 1 }]] },
    thrust: { keys: [
      [0.22, [-0.06, 0, -0.1, 1.5, 0.3, 1.3, -0.3, -0.35, 0.45, -0.7], { wa: 1.57 }],
      [0.4, [0.22, -0.08, 1.15, 0.35, 1.38, 0.08, -1.03, -0.02, 1.05, -1.19], { wa: 1.57 }],
      [0.6, [0.21, -0.08, 1.12, 0.38, 1.36, 0.1, -1.03, -0.02, 1.05, -1.19], { wa: 1.57 }]] },
    lift: { keys: [
      [0.24, [0.26, -0.08, 0.2, 1.1, 0.35, 0.5, -0.3, -0.5, 0.65, -1], { wa: 0.7 }],
      [0.46, [-0.02, 0, 0.9, 0.9, 1.55, 0.25, -0.82, -0.04, 0.88, -0.97], { wa: 2.35 }],
      [0.64, [-0.05, 0, 1, 0.9, 1.75, 0.3, -0.82, -0.04, 0.85, -0.94], { wa: 2.6 }]] },
    whirl: { keys: [
      [0.15, [0.02, 0, 0.9, 0.9, 1.1, 0.6, -0.3, -0.35, 0.48, -0.6], { wa: 1.6 }],
      [0.8, [0.14, -0.04, 1, 0.7, 1.35, 0.35, -0.73, -0.08, 0.88, -0.99], { wa: 14.2 }]] },
  };
  const strikePose = (e, t) => {
    const M = MOVES[e.anim], K = M.keys, st = STANCE[styleOf(e)];
    let t0 = 0, a = st, xa = {}, i = 0;
    while (i < K.length && t > K[i][0]) { t0 = K[i][0]; a = K[i][1]; xa = K[i][2] || {}; i++; }
    const last = K[K.length - 1][2] || {};
    const n = i < K.length ? K[i] : [1, st, { turn: last.turn }], xb = n[2] || {};
    let u = clamp((t - t0) / Math.max(0.01, n[0] - t0), 0, 1);
    u = i === 0 || i === K.length ? u * u * (3 - 2 * u) : 1 - (1 - u) * (1 - u); // ছাড়ার সময় ঝটকা
    const p = unpack(a.map((v, k) => lerp(v, n[1][k], u)));
    p.turn = lerp(xa.turn || 0, xb.turn || 0, i === K.length ? 1 : u); p.hop = lerp(xa.hop || 0, xb.hop || 0, u);
    if (e.weapon === 'lathi') { const w0 = xa.wa == null ? xb.wa : xa.wa, w1 = xb.wa == null ? w0 : xb.wa; p.wa = w0 == null ? 0.6 : lerp(w0, w1, u); }
    // দা মারার মুহূর্তে কবজি সোজা হয়ে ফলা সামনে যায়
    if (e.weapon === 'dao' && !ATK[e.anim].foot) p.wa = p.lean + p.ua[1] + p.ea[1] + (t > 0.36 && t < 0.72 ? 0.5 : 1.3);
    p.hands = M.hands;
    return p;
  };
  /* মানুষের হাঁটার মাপা কোণ (ডিগ্রি), এক চক্রে: গোড়ালি ঠেকা → ভর নেওয়া → আঙুলে ঠেলা → পা দোলানো */
  const GAIT = {
    hip: [[0, 28], [8, 26], [20, 17], [30, 7], [40, -3], [50, -10], [56, -8], [62, 0], [70, 13], [80, 26], [88, 31], [95, 30], [100, 28]],
    knee: [[0, 5], [8, 15], [15, 18], [25, 11], [36, 6], [44, 7], [50, 13], [57, 28], [63, 44], [70, 60], [76, 58], [84, 34], [91, 11], [96, 3], [100, 5]],
    ank: [[0, 0], [6, -7], [14, -1], [30, 6], [44, 10], [50, 8], [57, -7], [62, -17], [70, -9], [80, 0], [90, 2], [100, 0]],
  };
  const gaitAt = (T, f) => { f = (f - Math.floor(f)) * 100; let i = 0; while (i < T.length - 2 && f > T[i + 1][0]) i++; const n = T.length - 1, b = T[i], c = T[i + 1], a = i ? T[i - 1] : [T[n - 1][0] - 100, T[n - 1][1]], d = i + 2 <= n ? T[i + 2] : [T[1][0] + 100, T[1][1]], h = c[0] - b[0], u = (f - b[0]) / h, m0 = ((c[1] - a[1]) / (c[0] - a[0])) * h, m1 = ((d[1] - b[1]) / (d[0] - b[0])) * h, u2 = u * u, u3 = u2 * u; return ((2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[1] + (u3 - u2) * m1) * 0.0174533; };
  function basePose() {
    return { lean: 0.05, head: 0, ua: [0.22, 0.32], ea: [1.75, 1.95], th: [-0.16, 0.2], kn: [-0.12, -0.2], wa: null };
  }
  function poseFor(e) {
    const p = basePose();
    const t = e.at || 0;
    const k = t < 0.4 ? t / 0.4 : Math.max(0, 1 - (t - 0.4) / 0.6);
    const w = e.weapon;
    if (MOVES[e.anim]) return strikePose(e, t);
    // লড়াইয়ের সময় প্রত্যেকের নিজের কুংফু ভঙ্গি
    const ready = !e.calm && (e.anim === 'idle' || e.anim === 'walk');
    if (ready) { const q = unpack(STANCE[styleOf(e)]); p.lean = q.lean; p.head = q.head; p.ua = q.ua; p.ea = q.ea; p.th = q.th; p.kn = q.kn; p.hands = HANDS[styleOf(e)]; }
    switch (e.anim) {
      case 'idle': {
        const b = Math.sin(e.ph * 2.2) * 0.035;
        p.lean += b * 0.4; p.ua[1] += b; p.ua[0] -= b; p.kn[0] -= Math.abs(b); p.kn[1] -= Math.abs(b);
        if (ready && !w) { const r = Math.sin(e.ph * 1.1); p.ua[1] += r * 0.07; p.ea[1] -= r * 0.09; p.ea[0] += r * 0.06; p.lean += r * 0.015; }
        if (ready && w !== 'rifle') { const bb = Math.abs(Math.sin(e.ph * 2.7 + (e.idx || 0))); p.hop = (1 - bb) * 2.4; p.kn = [p.kn[0] - bb * 0.16, p.kn[1] - bb * 0.16]; p.th = [p.th[0] + bb * 0.08, p.th[1] + bb * 0.08]; }
        if (w === 'lathi') { p.ua = [0.3, 0.5]; p.ea = [1.2, 0.95]; p.wa = 0.18; }
        else if (w === 'rifle') { p.ua = [0.55, 0.25]; p.ea = [1.3, 1.5]; p.wa = 2.35; }
        else if (w === 'dao') { p.ua[1] = 0.35; p.ea[1] = 1.2; }
        else if (e.calm) { // আরাম করে দাঁড়ানো: ভর এক পায়ে, ধীরে এদিক-ওদিক তাকায়
          const k = Math.sin(e.ph * 0.23), n = Math.sin(e.ph * 0.31 + 1) * Math.sin(e.ph * 0.17);
          p.ua = [0.0 - b * 0.6, 0.05 + b * 0.6]; p.ea = [0.2, 0.26]; p.th = [-0.05, 0.12]; p.kn = [-0.03, -0.16]; p.pr = 0.035 + k * 0.02; p.lean = 0.01 + b * 0.25; p.hy = n * 0.45; p.head = 0.03 + k * 0.03; p.calm = true;
        }
        break;
      }
      case 'walk': {
        const f = e.ph / 6.28319, c = Math.cos(e.ph), c2 = Math.cos(e.ph * 2), low = ready ? 0.13 : 0; // লড়াইয়ের সময় হাঁটু একটু ভাঁজ করে চলে
        p.th = [0, 0.5].map((o) => (gaitAt(GAIT.hip, f + o) - 0.1) * (e.amp || 1) + 0.1 + low); p.kn = [0, 0.5].map((o) => -gaitAt(GAIT.knee, f + o) - low * 1.9); p.an = [0, 0.5].map((o) => gaitAt(GAIT.ank, f + o) + low * 0.9); p.aw = 1;
        p.pr = Math.sin(e.ph) * 0.05; p.lean = (ready ? 0.1 : 0.045) + c2 * 0.012; p.head = -0.03 - c2 * 0.012;
        if (ready) { p.ua[0] -= c * 0.14; p.ua[1] += c * 0.14; }
        else { p.ua = [-c, c].map((v) => -0.02 + v * 0.31); p.ea = [-Math.cos(e.ph - 0.35), Math.cos(e.ph - 0.35)].map((v) => 0.3 + Math.max(0, v) * 0.34); p.calm = true; }
        if (w === 'lathi') { p.ua = [0.3 - c * 0.12, 0.5 + c * 0.1]; p.ea = [1.2, 0.95]; p.wa = 0.2 + c * 0.06; p.calm = false; }
        else if (w === 'rifle') { p.ua = [0.55, 0.25]; p.ea = [1.3, 1.5]; p.wa = 2.35; p.calm = false; }
        break;
      }
      case 'run': {
        const s = Math.sin(e.ph), c = Math.cos(e.ph);
        p.th = [s * 0.8, -s * 0.8]; p.kn = [-0.2 - Math.max(0, c) * 1.4, -0.2 - Math.max(0, -c) * 1.4];
        p.ua = [0.4 - s * 0.7, 0.4 + s * 0.7]; p.ea = [1.6, 1.6]; p.lean = 0.3;
        break;
      }
      case 'airpunch':
        p.th = [0.45, 0.9]; p.kn = [-1.4, -1.5]; p.ua = [0.4, 1.15]; p.ea = [1.6, 0.05]; p.lean = 0.35;
        break;
      case 'shoot': case 'aim': {
        const r = e.anim === 'shoot' && t < 0.4 ? (0.4 - t) * 0.4 : 0;
        p.ua = [1.32, 1.5 - r]; p.ea = [0.4, 0.02]; p.lean = 0.02 - r; p.wa = 1.57 + r * 0.5;
        p.th = [-0.3, 0.3]; p.kn = [-0.05, -0.25];
        break;
      }
      case 'windup': { // মার শুরুর আগে গুটিয়ে নেওয়া, দেখে বোঝা যায় কী আসছে
        const M = MOVES[e.next || (e.def && e.def.atk)];
        if (M && !e.charging) { const q = unpack(M.keys[0][1]); q.hands = M.hands; q.lean += Math.sin(t * 40) * 0.008; return q; }
        p.ua = [0.6, w ? 2.9 : -0.35]; p.ea = [1.9, w ? 0.3 : 2.3]; p.lean = 0.3; p.th = [-0.5, 0.6]; p.kn = [-0.3, -0.9];
        break;
      }
      case 'guard': case 'block': {
        const q = unpack([-0.06, 0.04, 0.75, 1.75, 1.05, 1.5, -0.5, -0.16, 0.52, -0.66]);
        q.hands = ['blade', 'blade'];
        if (e.parry > 0) { q.ua[1] = 1.6; q.ea[1] = 0.75; q.lean = 0.06; } // হাত ঘুরিয়ে আঘাত সরিয়ে দেওয়া
        if (w === 'lathi') { q.ua = [0.9, 1.3]; q.ea = [0.9, 0.7]; q.wa = 0.35; }
        return q;
      }
      case 'jump':
        p.th = [0.35, 0.95]; p.kn = [-1.35, -1.5]; p.ua = [1.0, 1.25]; p.ea = [1.1, 1.0]; p.lean = 0.1;
        break;
      case 'jumpkick': // উড়ন্ত পাশ-লাথি
        p.th = [1.5, 1.72]; p.kn = [-2.3, -0.01]; p.ua = [-0.5, 1.1]; p.ea = [1.6, 0.7]; p.lean = -0.5; p.head = 0.35; p.hands = ['fist', 'blade'];
        break;
      case 'hurt': // কোথায় লেগেছে তার ওপর শরীরের সাড়া
        if (e.hurtAt === 'low') { p.lean = 0.3; p.head = 0.15; p.ua = [0.2, 0.75]; p.ea = [0.9, 0.7]; p.th = [-0.15, 0.55]; p.kn = [-0.35, -1.45]; }
        else if (e.hurtAt === 'mid') { p.lean = 0.42; p.head = 0.3; p.ua = [0.55, 0.45]; p.ea = [1.3, 1.5]; p.th = [0.05, 0.45]; p.kn = [-0.55, -0.75]; }
        else { p.lean = -0.36; p.head = -0.5; p.ua = [-0.6, 0.7]; p.ea = [0.7, 0.5]; p.th = [-0.1, 0.25]; p.kn = [-0.3, -0.4]; }
        { // প্রতিটা আঘাতে মাথা-হাত একটু আলাদা দিকে ঝাঁকি খায়; জোরে লাগলে হাঁটু ভেঙে আসে, তারপর ধীরে সামলে নেয়
          const v = e.hurtV || 0, rec = clamp((e.st - 0.08) / Math.max(0.1, (e.hurtDur || 0.3) - 0.08), 0, 1), f = 1 - rec * 0.55;
          p.head = (p.head + v * 0.16) * f; p.lean = (p.lean + v * 0.05) * f;
          if (v > 0.3) p.ua = [p.ua[1], p.ua[0]];
          if (e.heavyHurt) { p.kn = [p.kn[0] - 0.35, p.kn[1] - 0.3]; p.th = [p.th[0] + 0.2, p.th[1] + 0.15]; p.hop = -6 * f; }
        }
        break;
      case 'down':
        if (e.z > 2) { p.lean = 0.35; p.head = 0.3; p.ua = [1.5, 1.2]; p.ea = [0.4, 0.5]; p.th = [0.7, 0.35]; p.kn = [-0.4, -0.7]; } // শূন্যে ছিটকে যাওয়া
        else { p.lean = -0.03; p.head = -0.08; p.ua = [2.3, 0.5]; p.ea = [0.3, 0.7]; p.th = [0.06, 0.34]; p.kn = [-0.1, -0.75]; }
        break;
      case 'getup':
        p.th = [1.0, 1.25]; p.kn = [-1.9, -2.0]; p.lean = 0.55; p.ua = [0.4, 0.6]; p.ea = [0.4, 0.5];
        break;
      case 'victory':
        p.ua = [0.35, 2.95]; p.ea = [1.6, 0.15]; p.lean = -0.04; p.th = [-0.2, 0.22]; p.kn = [-0.05, -0.08];
        if (w === 'lathi') p.wa = 3.05;
        break;
      case 'ride':
        p.th = [1.35, 1.45]; p.kn = [-1.55, -1.6]; p.ua = [1.1, 1.2]; p.ea = [0.35, 0.3]; p.lean = 0.28;
        break;
    }
    return p;
  }

  // যে অংশের আকার বদলায় না (মাথা, ধড়, মুঠি, জুতা) তা একবার এঁকে জমা রাখি, প্রতি ফ্রেমে শুধু বসাই
  const spriteCache = new WeakMap(), SPR = 3;
  function sprite(look, name, x0, y0, x1, y1, draw) {
    let m = spriteCache.get(look);
    if (!m) spriteCache.set(look, (m = {}));
    const key = name + (LX > 0 ? '+' : '-') + SC.rim;
    let c = m[key];
    if (!c) {
      c = m[key] = mk((x1 - x0) * SPR, (y1 - y0) * SPR);
      const out = g, lx = LX, ly = LY;
      g = c.getContext('2d'); g.setTransform(SPR, 0, 0, SPR, -x0 * SPR, -y0 * SPR);
      LX = Math.abs(SC.lx) * (lx > 0 ? 1 : -1); LY = SC.ly;
      draw(); g = out; LX = lx; LY = ly;
    }
    g.drawImage(c, x0, y0, x1 - x0, y1 - y0);
  }
  function drawHead(look, fl, ph) {
    const hair = look.hair;
    if (look.hairStyle === 'ponytail') {
      const sw = Math.sin(ph * 1.7) * 2.5;
      const pony = () => { g.beginPath(); g.moveTo(-6, -11); g.bezierCurveTo(-15, -13, -20 + sw, -4, -18 + sw, 6);
        g.bezierCurveTo(-18 + sw, 13, -15 + sw, 17, -13 + sw, 20); g.bezierCurveTo(-13, 10, -12, 2, -7, -4); g.closePath(); };
      g.fillStyle = roundFill(-19, 0, -7, 0, hair, 0.06); pony(); g.fill();
      for (let i = 0; i < 4; i++) crease(-8 - i, -9 + i, -16 + i * 1.4 + sw, -2, -15 + i * 0.6 + sw, 13, 'rgba(255,220,180,.13)', 0.6);
    }
    sprite(look, 'head', -16, -24, 22, 22, () => headArt(look));
    if (look.bandana) {
      g.fillStyle = shade(look.bandana, -0.05);
      const fw = Math.sin(ph * 1.5) * 1.6;
      g.beginPath(); g.moveTo(-10.6, -7.5); g.quadraticCurveTo(-15, -6 + fw, -18.4, -1.6 + fw); g.lineTo(-16.6, 0.4 + fw); g.quadraticCurveTo(-13, -3, -10.4, -5); g.closePath(); g.fill();
    }
  }
  function headArt(look) {
    const C = (h, d = 0) => shade(h, d);
    const skin = look.skin, hair = look.hair;
    // পাশ থেকে দেখা মুখ: কপাল, ভ্রুর হাড়, নাক, ঠোঁট, থুতনি, চোয়াল
    const face = () => {
      g.beginPath(); g.moveTo(-7.8, 7);
      g.bezierCurveTo(-11.8, 1, -11.6, -14.6, 0, -15.4);
      g.bezierCurveTo(6, -15.6, 9, -12, 9.3, -7.4);
      g.quadraticCurveTo(10.4, -5, 9.5, -2.9); g.quadraticCurveTo(10.6, 0, 13, 2.7);
      g.quadraticCurveTo(13, 4.3, 10.4, 4.5); g.quadraticCurveTo(11.8, 5.8, 10.9, 6.9);
      g.lineTo(10, 7.2); g.quadraticCurveTo(11.5, 8.2, 10.1, 9.3); g.quadraticCurveTo(10.7, 11, 9.4, 12.7);
      g.quadraticCurveTo(6.8, 14.5, 3.4, 13.4); g.quadraticCurveTo(-1.6, 11.8, -3.6, 8.8); g.lineTo(-7.8, 7); g.closePath();
    };
    face(); g.fillStyle = roundFill(-11, 2, 12, -2, skin, 0.02, 0.5); g.fill();
    g.save(); face(); g.clip();
    let gr = g.createLinearGradient(0, 5, 0, 15); gr.addColorStop(0, 'rgba(20,8,4,0)'); gr.addColorStop(1, 'rgba(20,8,4,.42)');
    g.fillStyle = gr; g.fillRect(-14, 4, 28, 13);
    gr = g.createRadialGradient(6.6, -1.6, 0.5, 6.6, -1.6, 5); gr.addColorStop(0, 'rgba(40,16,8,.42)'); gr.addColorStop(1, 'rgba(40,16,8,0)');
    g.fillStyle = gr; g.fillRect(0, -8, 14, 13);
    gr = g.createRadialGradient(5.6, 3.8, 0.4, 5.6, 3.8, 4.2); gr.addColorStop(0, 'rgba(255,196,150,.26)'); gr.addColorStop(1, 'rgba(255,196,150,0)');
    g.fillStyle = gr; g.fillRect(0, -1, 12, 10);
    gr = g.createRadialGradient(3, 8.4, 0.4, 3, 8.4, 5); gr.addColorStop(0, 'rgba(30,12,6,.26)'); gr.addColorStop(1, 'rgba(30,12,6,0)');
    g.fillStyle = gr; g.fillRect(-4, 3, 14, 12);
    if (look.mustache || look.stubble) { g.fillStyle = 'rgba(20,14,12,.2)'; g.beginPath(); g.ellipse(5, 10.4, 7, 4.4, -0.2, 0, 7); g.fill(); }
    g.restore();
    // কান
    g.fillStyle = C(skin, -0.06); g.beginPath(); g.ellipse(-2.6, 1, 2.2, 3.6, -0.15, 0, 7); g.fill();
    g.strokeStyle = C(skin, -0.42); g.lineWidth = 0.7; g.beginPath(); g.ellipse(-2.4, 0.8, 1.2, 2.3, -0.15, 1.2, 5.6); g.stroke();
    // চোখ
    g.fillStyle = '#d9d0c4'; g.beginPath(); g.moveTo(4.9, -1.1); g.quadraticCurveTo(6.8, -2.8, 8.9, -1.4); g.quadraticCurveTo(7.2, -0.3, 4.9, -1.1); g.fill();
    g.fillStyle = '#24140c'; g.beginPath(); g.arc(7.4, -1.5, 0.95, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(7.7, -1.9, 0.3, 0, 7); g.fill();
    crease(4.5, -1.2, 6.8, -3.1, 9, -1.6, 'rgba(24,12,8,.9)', 0.75);
    crease(5.2, 0.4, 6.8, 1, 8.4, 0.2, 'rgba(50,20,10,.35)', 0.5);
    const brow = look.hairStyle === 'bald' && look.beard ? look.beard : hair;
    crease(3.6, -4, 6.4, -5.7, 9.6, -4, C(brow, -0.05), look.hairStyle === 'ponytail' ? 0.9 : 1.4);
    // নাকের পাশ, নাসারন্ধ্র, ঠোঁট
    crease(10, 2.4, 9, 3.4, 10.3, 4.4, C(skin, -0.38), 0.7);
    g.fillStyle = C(skin, -0.6); g.beginPath(); g.ellipse(11.3, 3.9, 0.8, 0.4, 0, 0, 7); g.fill();
    crease(7.2, 7.4, 8.8, 7.1, 10.4, 7.1, C(skin, -0.55), 0.8);
    crease(8.4, 8.6, 9.6, 9, 10.6, 8.5, 'rgba(150,60,50,.35)', 0.9);
    crease(7.6, 3.6, 6.4, 5.4, 6.8, 7.2, 'rgba(40,16,8,.24)', 0.6);
    if (look.beard) {
      g.fillStyle = roundFill(-4, 8, 11, 8, look.beard, 0, 0.45); g.beginPath();
      g.moveTo(-3.6, 1.6); g.bezierCurveTo(-5.4, 10, -1, 16.5, 5, 17.4); g.bezierCurveTo(10, 17.4, 12, 13, 11, 8.6);
      g.quadraticCurveTo(9.4, 9.8, 7.4, 8.4); g.bezierCurveTo(3, 9, 0, 6, -1.2, 1.4); g.closePath(); g.fill();
      for (let i = 0; i < 9; i++) crease(-2 + i * 1.3, 7 + Math.sin(i) * 1.2, -1 + i * 1.3, 11, 0.4 + i * 1.15, 15.6 - Math.abs(i - 4) * 0.5, i % 2 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.16)', 0.5);
    }
    if (look.mustache || look.beard) {
      g.fillStyle = C(look.mustache || look.beard); g.beginPath();
      g.moveTo(5.6, 7.2); g.quadraticCurveTo(7.6, 4.2, 11.4, 5.2); g.quadraticCurveTo(11.4, 6.6, 9.4, 6.7); g.quadraticCurveTo(7, 6.9, 5.6, 7.2); g.closePath(); g.fill();
    }
    // চুল
    if (look.hairStyle === 'short' || look.hairStyle === 'ponytail') {
      g.fillStyle = roundFill(-11, 0, 9, -12, hair, 0.05, 0.5);
      g.beginPath(); g.moveTo(-8.6, 6); g.bezierCurveTo(-13.4, -2, -12, -16.4, 0, -17);
      g.bezierCurveTo(7, -17.4, 10.4, -12.6, 9.6, -7.8); g.quadraticCurveTo(7.6, -11, 4, -10.8);
      g.quadraticCurveTo(0.4, -10, -0.2, -5); g.lineTo(-0.8, 0); g.lineTo(-2, -2.6); g.quadraticCurveTo(-5, -2, -4.6, 3); g.lineTo(-5.6, 7); g.closePath(); g.fill();
      for (let i = 0; i < 8; i++) crease(8 - i * 2, -13.4 + Math.abs(i - 2) * -0.3 + i * 0.35, 2 - i * 1.6, -15.5 + i * 1.3, -1.5 - i * 1.1, -8 + i * 1.3, i % 2 ? 'rgba(255,215,170,.13)' : 'rgba(0,0,0,.3)', 0.6);
    } else if (look.hairStyle === 'bald') {
      g.fillStyle = C(hair, -0.05); g.globalAlpha *= 0.85;
      g.beginPath(); g.moveTo(-8, 6.4); g.quadraticCurveTo(-11.6, -1, -8.6, -7); g.lineTo(-4, -5);
      g.quadraticCurveTo(-5.4, -1, -4.4, 5.4); g.closePath(); g.fill(); g.globalAlpha /= 0.85;
      gr = g.createRadialGradient(3, -12, 0.5, 3, -12, 6); gr.addColorStop(0, 'rgba(255,235,210,.4)'); gr.addColorStop(1, 'rgba(255,235,210,0)');
      if (!look.tupi) { g.fillStyle = gr; g.beginPath(); g.ellipse(2, -11, 6, 3.6, 0, 0, 7); g.fill(); }
    }
    if (look.tupi) {
      g.fillStyle = roundFill(-10, -8, 10, -12, look.tupi, 0, 0.4); g.beginPath(); g.moveTo(-10.6, -5); g.bezierCurveTo(-10.4, -19, 8.4, -21, 10, -8);
      g.quadraticCurveTo(0, -10, -10.6, -5); g.fill();
      crease(-10.2, -7.4, 0, -12.4, 9.8, -10.2, 'rgba(90,80,60,.4)', 0.6);
      for (let i = 0; i < 5; i++) crease(-7 + i * 3.6, -9.4 - i * 0.3, -5 + i * 2.8, -14, -2 + i * 1.6, -16.4, 'rgba(90,80,60,.18)', 0.5);
    }
    if (look.cap) {
      g.fillStyle = roundFill(-11, -8, 10, -13, look.cap, 0, 0.5); g.beginPath(); g.moveTo(-10.8, -4.6); g.bezierCurveTo(-11.6, -17, -4, -19.4, 2, -18.4);
      g.bezierCurveTo(8.6, -17.4, 10.6, -12, 10.4, -8); g.quadraticCurveTo(0, -9.4, -10.8, -4.6); g.fill();
      g.fillStyle = C(look.cap, -0.35); g.beginPath(); g.moveTo(3, -8.8); g.quadraticCurveTo(12, -10.4, 18.4, -6.2); g.quadraticCurveTo(12, -5.8, 4, -7); g.closePath(); g.fill();
      crease(-0.6, -18.4, -3, -13, -2, -8.4, 'rgba(0,0,0,.25)', 0.6);
      crease(-10.6, -6.4, 0, -11, 10.2, -9.6, 'rgba(0,0,0,.4)', 1);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(6.5, -4.6, 4.4, 1.8, 0, 0, 7); g.fill();
    }
    if (look.bandana) {
      g.fillStyle = roundFill(-10, -8, 10, -10, look.bandana, 0.05, 0.5);
      g.beginPath(); g.moveTo(-11.2, -9); g.quadraticCurveTo(0, -15.4, 9.6, -10.4); g.lineTo(9.9, -6.2);
      g.quadraticCurveTo(0, -9.6, -11, -4.4); g.closePath(); g.fill();
      crease(-10, -6.6, 0, -11.6, 9, -8, 'rgba(0,0,0,.25)', 0.7);
    }
  }

  function drawWeapon(type, hx, hy, a, s) {
    const dx = Math.sin(a), dy = Math.cos(a);
    if (type === 'dao') {
      const L = 40 * s;
      g.lineCap = 'round';
      g.strokeStyle = '#3c2413'; g.lineWidth = 4.4 * s;
      g.beginPath(); g.moveTo(hx - dx * 8 * s, hy - dy * 8 * s); g.lineTo(hx + dx * 5 * s, hy + dy * 5 * s); g.stroke();
      g.strokeStyle = 'rgba(230,180,120,.35)'; g.lineWidth = 1 * s; g.stroke();
      const px = -dy, py = dx; // ব্লেডের পাশের দিক
      const bx = hx + dx * 5 * s, by = hy + dy * 5 * s, tx = hx + dx * L, ty = hy + dy * L;
      const gr = g.createLinearGradient(bx + px * 4 * s, by + py * 4 * s, bx - px * 5 * s, by - py * 5 * s);
      gr.addColorStop(0, '#33373a'); gr.addColorStop(0.45, '#7c8285'); gr.addColorStop(0.62, '#565b5e'); gr.addColorStop(0.75, '#c4cacc'); gr.addColorStop(1, '#f4f7f7');
      g.fillStyle = gr; g.beginPath();
      g.moveTo(bx + px * 2.5 * s, by + py * 2.5 * s);
      g.quadraticCurveTo(bx + dx * L * 0.5 + px * 4 * s, by + dy * L * 0.5 + py * 4 * s, tx + px * 1 * s, ty + py * 1 * s);
      g.quadraticCurveTo(tx - px * 6 * s, ty - py * 6 * s, tx - dx * 6 * s - px * 7.5 * s, ty - dy * 6 * s - py * 7.5 * s);
      g.lineTo(bx - px * 3.5 * s, by - py * 3.5 * s); g.closePath(); g.fill();
    } else if (type === 'lathi') {
      const x1 = hx - dx * 36 * s, y1 = hy - dy * 36 * s, x2 = hx + dx * 82 * s, y2 = hy + dy * 82 * s;
      limb(x1, y1, x2, y2, 5.4 * s, 4.6 * s, '#8a6236', 0);
      // বাঁশের গাঁট
      for (let i = 1; i < 8; i++) { const f = i / 8, x = lerp(x1, x2, f), y = lerp(y1, y2, f);
        crease(x + dy * 2.8 * s, y - dx * 2.8 * s, x, y, x - dy * 2.8 * s, y + dx * 2.8 * s, 'rgba(40,22,8,.7)', 1.1 * s);
        crease(x + dx * 1.6 * s + dy * 2.4 * s, y + dy * 1.6 * s - dx * 2.4 * s, x + dx * 1.6 * s, y + dy * 1.6 * s, x + dx * 1.6 * s - dy * 2.4 * s, y + dy * 1.6 * s + dx * 2.4 * s, 'rgba(255,225,170,.3)', 0.8 * s); }
    } else if (type === 'rifle') {
      const px = -dy, py = dx;
      const sx = hx - dx * 28 * s, sy = hy - dy * 28 * s, mx = hx + dx * 8 * s, my = hy + dy * 8 * s;
      const ex = hx + dx * 56 * s, ey = hy + dy * 56 * s;
      limb(mx, my, sx + px * 2.5 * s, sy + py * 2.5 * s, 5.5 * s, 9 * s, '#5a3418', 0);
      limb(mx, my, mx + dx * 24 * s, my + dy * 24 * s, 6 * s, 5 * s, '#6a4020', 0);
      limb(mx - px * 1.6 * s, my - py * 1.6 * s, ex - px * 1.6 * s, ey - py * 1.6 * s, 3.4 * s, 2.8 * s, '#34383c', 0.05);
      g.lineCap = 'butt'; g.strokeStyle = '#1c1e20'; g.lineWidth = 2.4 * s; g.beginPath(); g.moveTo(mx - dx * 2 * s, my - dy * 2 * s);
      g.lineTo(mx - dx * 4 * s + px * 7 * s, my - dy * 4 * s + py * 7 * s); g.stroke();
    }
  }

  // বন্ধ মসৃণ আকার: বিন্দুগুলোর মাঝ দিয়ে বাঁকা রেখা
  function blob(p) {
    const n = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s0 = m(p[n - 1], p[0]);
    g.beginPath(); g.moveTo(s0[0], s0[1]);
    for (let i = 0; i < n; i++) { const q = m(p[i], p[(i + 1) % n]); g.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]); }
    g.closePath();
  }

  function footArt(L, d) {
        if (L.boots) {
          g.beginPath(); g.moveTo(-5.4, -9); g.lineTo(4.6, -9); g.quadraticCurveTo(5.4, -2.6, 11, -1.4);
          g.quadraticCurveTo(17.4, 0, 17.2, 4.6); g.lineTo(-6.6, 4.6); g.quadraticCurveTo(-7.6, -2, -5.4, -9); g.closePath();
          g.fillStyle = roundFill(-3, 5, 4, -9, L.boots, d + 0.08, 0.5); g.fill();
          g.fillStyle = shade(L.boots, d - 0.5); g.beginPath(); g.roundRect(-7, 4, 24.4, 2.6, 1); g.fill();
          for (let k = 0; k < 3; k++) crease(4.4 + k * 1.7, -6 + k * 2, 6 + k * 1.8, -5.6 + k * 2, 6.4 + k * 1.9, -3.6 + k * 1.7, 'rgba(210,195,165,.4)', 0.8);
        } else {
          g.beginPath(); g.moveTo(-3.6, -6); g.lineTo(3.4, -6); g.quadraticCurveTo(6, -0.6, 12, 0.6); g.quadraticCurveTo(16.4, 2, 15.4, 4);
          g.lineTo(-5, 4); g.quadraticCurveTo(-6.4, 0, -3.6, -6); g.closePath(); g.fillStyle = roundFill(-2, 5, 3, -7, L.skin, d, 0.5); g.fill();
          g.fillStyle = shade(L.sandal, d); g.beginPath(); g.roundRect(-6.4, 3.8, 23, 2.6, 1); g.fill();
          crease(3, 3.6, 5, -1.6, 9.4, 3.8, shade(L.sandal, d), 1.8);
        }
  }
  function handArt(L, d) {
    const s = 1;
      g.fillStyle = roundFill(0, 5, 0, -5, L.skin, d + 0.02, 0.5);
      g.beginPath(); g.moveTo(-5, -3); g.quadraticCurveTo(0, -5.4, 4.4, -4.2); g.quadraticCurveTo(6.6, -2, 6, 2.2); g.quadraticCurveTo(5, 5, 0.6, 4.8); g.quadraticCurveTo(-4, 4.6, -5, 3); g.closePath(); g.fill();
      for (let k = 0; k < 3; k++) crease(2.2, -2 + k * 2.1, 4, -2.2 + k * 2.1, 6, -1.8 + k * 2, shade(L.skin, d - 0.42), 0.6);
      crease(-2.6, -1.6, 0.6, -3.4, 3, -0.8, shade(L.skin, d + 0.1), 2.3); crease(-2.2, -0.2, 0.8, -1.8, 2.6, 0.5, shade(L.skin, d - 0.4), 0.5);
  }
  // খোলা হাত: 'push' = আঙুল উপরে, তালু সামনে; 'blade' = আঙুল সোজা (হাতের কিনারা)
  function openHand(L, d, kind) {
    const f = kind === 'push' ? -1.15 : -0.06, sk = shade(L.skin, d - 0.4);
    limb(-5, 0, 1.6, 0, 7, 9, L.skin, d + 0.02);
    for (let k = 3; k >= 0; k--) {
      const a = f + (k - 1.5) * 0.07, x = 2 + (kind === 'push' ? k * 0.8 - 1 : 0), y = kind === 'push' ? -1.4 : (k - 1.5) * 2, n = 8.4 - Math.abs(k - 1.4) * 0.8;
      limb(x, y, x + Math.cos(a) * n, y + Math.sin(a) * n, 2.9, 2.2, L.skin, d + 0.05 - k * 0.03);
      crease(x, y, x + Math.cos(a) * n * 0.5, y + Math.sin(a) * n * 0.5, x + Math.cos(a) * n, y + Math.sin(a) * n, sk, 0.35);
    }
    limb(-1, 1.6, 3.6, 5, 3.4, 2.6, L.skin, d - 0.05);
  }
  // ধড়: কোমর (০,০), কাঁধ উপরের দিকে; সামান্য ক্যামেরার দিকে ঘোরানো
  function torsoArt(L) {
    const s = 1, T = 52, B = L.build || 1, br = 0, pose = { lean: 0 };
    const at = (f, off) => [off, -T * f], nk = at(1.02, 1);
    // ৪. শরীর (কোমর থেকে কাঁধ): সামান্য ক্যামেরার দিকে ঘোরানো
    const belly = L.belly || 0, ex = L.longShirt ? 24 * s : 0;
    const dn = (p) => [p[0], p[1] + ex];
    if (!L.lungi) {
      blob([at(0.1, -13 * B), at(0.1, 13 * B), at(-0.12, 13.5), at(-0.2, 2), at(-0.14, -13)]);
      const a = at(0, -13), b = at(0, 13); g.fillStyle = roundFill(a[0], a[1], b[0], b[1], L.pants, -0.04); g.fill();
    }
    const body = () => blob([dn(at(-0.04, -13)), dn(at(-0.04, 13)), at(0.18, 12.5 + belly), at(0.42, 12 + belly), at(0.74, 18 * B + br), at(0.96, 16.5 * B), at(1.07, 5), at(1.07, -5),
      at(0.98, -15.5 * B), at(0.72, -16.5 * B), at(0.4, -11.5 * B), at(0.16, -12)]);
    const e0 = at(0.6, -16 * B), e1 = at(0.6, 17 * B);
    if (L.sleeve === 'none') { g.fillStyle = roundFill(e0[0], e0[1], e1[0], e1[1], L.skin, 0); body(); g.fill(); }
    g.save(); body(); g.clip();
    g.fillStyle = roundFill(e0[0], e0[1], e1[0], e1[1], L.shirt, 0, 0.7);
    if (L.sleeve === 'none') {
      const c1 = at(0.7, -20), c2 = at(0.72, 21), m1 = at(1.1, -7), m2 = at(1.1, 9), n0 = at(0.84, 3), h0 = dn(at(-0.2, -20)), h1 = dn(at(-0.2, 20));
      g.beginPath(); g.moveTo(h0[0], h0[1]); g.lineTo(c1[0], c1[1]); g.quadraticCurveTo(...at(0.82, -9), m1[0], m1[1]); g.quadraticCurveTo(n0[0], n0[1], m2[0], m2[1]);
      g.quadraticCurveTo(...at(0.84, 11), c2[0], c2[1]); g.lineTo(h1[0], h1[1]); g.closePath(); g.fill();
    } else { body(); g.fill(); }
    // বুকের নিচে, কোমরে আর বগলের কাছে কাপড়ের ভাঁজ
    const cr = (a, b, c, col, w) => crease(a[0], a[1], b[0], b[1], c[0], c[1], col, w * s);
    const twist = pose.lean * 6;
    cr(at(0.62, 15 * B), at(0.55, 8), at(0.6, 1), 'rgba(0,0,0,.15)', 2.4);
    cr(at(0.72, -12 * B), at(0.5, -5 + twist), at(0.34, 3), 'rgba(0,0,0,.2)', 1.5);
    cr(at(0.76, -10 * B), at(0.55, -2 + twist), at(0.42, 7), 'rgba(255,245,225,.09)', 1.6);
    cr(at(0.36, -12), at(0.26, -3), at(0.3, 9), 'rgba(0,0,0,.19)', 1.3);
    cr(at(0.24, -12), at(0.14, 0), at(0.2, 12), 'rgba(0,0,0,.16)', 1.4);
    cr(at(0.21, -10), at(0.11, 0), at(0.17, 11), 'rgba(255,245,225,.08)', 1.2);
    if (L.sleeve !== 'none') {
      // বোতামের পট্টি, পকেট
      const p1 = at(1.02, 7), p2 = at(0.5, 9.5 + belly * 0.7), p3 = dn(at(0, 7));
      cr(p1, p2, p3, 'rgba(0,0,0,.3)', 0.9);
      for (let k = 1; k < 5; k++) { const b = at(1 - k * 0.2, 9.4 + belly * 0.4); g.fillStyle = 'rgba(235,225,200,.6)'; g.beginPath(); g.arc(b[0], b[1], 0.8 * s, 0, 7); g.fill(); }
      const q = [at(0.76, -3), at(0.76, 4.5), at(0.58, 4.5), at(0.58, -3)];
      g.strokeStyle = 'rgba(0,0,0,.24)'; g.lineWidth = 0.8 * s; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.stroke();
    }
    if (L.stripe) {
      const a = at(0.5, -20), m = at(0.46, 0), b = at(0.51, 21);
      cr(a, m, b, L.stripe, 4); cr(a, m, b, 'rgba(255,255,240,.6)', 1.3);
    }
    g.restore();
    if (L.belt) {
      const f = L.longShirt ? 0.13 : 0.05, w = 12.8 + belly * 0.8, b1 = at(f, -w), b2 = at(f, w), m = at(f - 0.05, 0);
      g.lineCap = 'butt'; g.strokeStyle = L.belt; g.lineWidth = 4.4 * s; g.beginPath(); g.moveTo(b1[0], b1[1]); g.quadraticCurveTo(m[0], m[1], b2[0], b2[1]); g.stroke();
      g.strokeStyle = 'rgba(255,230,190,.16)'; g.lineWidth = 0.8 * s; g.stroke();
      const bk = at(f - 0.01, 7.5); g.strokeStyle = '#b39a5e'; g.lineWidth = 1.2 * s; g.strokeRect(bk[0] - 2.4 * s, bk[1] - 2.4 * s, 4.8 * s, 4.6 * s);
    }
    if (L.patch) { const a = at(0.8, 3); g.fillStyle = L.patch; g.beginPath(); g.moveTo(a[0] - 3 * s, a[1] - 3 * s); g.lineTo(a[0] + 3 * s, a[1] - 3 * s); g.lineTo(a[0] + 3 * s, a[1] + 1 * s); g.lineTo(a[0], a[1] + 4 * s); g.lineTo(a[0] - 3 * s, a[1] + 1 * s); g.closePath(); g.fill(); }
    // ৫. গলা ও মাথা
    const hang = 0;
    const n0 = at(0.92, 0);
    limb(n0[0], n0[1], nk[0] + Math.sin(hang) * 6 * s, nk[1] - Math.cos(hang) * 6 * s, 12 * s * B, 10 * s * Math.sqrt(B), L.skin, -0.16);
    if (L.sleeve !== 'none' && !L.gamchha) { // কলার
      const c1 = at(1.05, -7), c2 = at(1.12, -4), c3 = at(1.0, 8), c4 = at(0.9, 6.5);
      g.beginPath(); g.moveTo(c1[0], c1[1]); g.lineTo(c2[0], c2[1]); g.quadraticCurveTo(...at(1.0, 2), c3[0], c3[1]); g.lineTo(c4[0], c4[1]); g.quadraticCurveTo(...at(0.94, -3), c1[0], c1[1]); g.closePath();
      g.fillStyle = shade(L.shirt, 0.06); g.fill(); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 0.7 * s; g.stroke();
    }
    if (L.gamchha) {
      const sw = Math.sin(0 * 1.2) * 1.5;
      g.fillStyle = plaid(L.gamchha, '#e9e2cf');
      blob([at(1.1, -9), at(1.12, 3), at(1.0, 11), at(0.62, 12.5 + sw), at(0.3, 11 + sw), at(0.28, 5 + sw), at(0.62, 5), at(0.9, 3), at(0.96, -8)]); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.8 * s; g.stroke();
      cr(at(1.03, -7), at(1.0, 4), at(0.5, 8 + sw), 'rgba(0,0,0,.24)', 1.4);
    }
  }

  /* ================================================================ 3D মানুষ
     শরীরটা কোডে গড়া আসল 3D মডেল (হাড়, জোড়া, চামড়া, কাপড়), ছোট একটা WebGL ক্যানভাসে এঁকে দৃশ্যে বসানো হয়।
     মাপ: পায়ের তলা y=0, কোমর ৮৭, কাঁধ ১৩৩, থুতনি ১৪৭, মাথা ১৭১। x = সামনে, z = ক্যামেরার দিকে।
     WebGL না থাকলে নিচের পুরনো 2D আঁকা চলে। */
  const HB = { pel: 0, abd: 1, chest: 2, neck: 3, head: 4, up: 5, fore: 7, hand: 9, f1: 11, f2: 13, th: 15, sh: 17, foot: 19, toe: 21, wpn: 23 }, NB = 24;
  const m3 = (a, b) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return o; };
  const Rx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const Ry = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const Rz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const chain = (...m) => m.reduce(m3);
  const mv = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const gau = (x, s) => Math.exp(-(x * x) / (2 * s * s));

  /* ---------- গড়ন ---------- */
  function rowAt(rows, t) { // সারিগুলোর মাঝে মসৃণ বাঁক
    const n = rows.length; let i = 0; while (i < n - 2 && t > rows[i + 1][0]) i++;
    const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(n - 1, i + 2)], u = clamp((t - b[0]) / (c[0] - b[0]), 0, 1), o = [t];
    for (let k = 1; k < b.length; k++) { const h = c[0] - b[0], m0 = (c[k] - a[k]) / (c[0] - a[0]) * h, m1 = (d[k] - b[k]) / (d[0] - b[0]) * h, u2 = u * u, u3 = u2 * u; o.push((2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m1); }
    return o;
  }
  function newMesh() { return { v: [], i: [] }; }
  // pos(t, a) → [x,y,z]; w(t, a, p) → [হাড়১, হাড়২, ভাগ]
  function loft(M, t0, t1, nv, nu, pos, w, mat, side = 0) {
    const P = [], N = [], base = M.v.length / 11;
    for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { P.push(pos(lerp(t0, t1, j / nv), (i / nu) * 6.28319 - 3.14159)); N.push([0, 0, 0]); }
    const tri = (a, b, c) => { const A = P[a], B = P[b], C = P[c], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; [a, b, c].forEach((k) => { N[k][0] += n[0]; N[k][1] += n[1]; N[k][2] += n[2]; }); M.i.push(base + a, base + b, base + c); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + ((i + 1) % nu), c = a + nu, d = b + nu; tri(a, b, c); tri(b, d, c); }
    let sg = 0; for (let j = 0; j <= nv; j++) { let cx = 0, cy = 0, cz = 0; for (let i = 0; i < nu; i++) { const p = P[j * nu + i]; cx += p[0] / nu; cy += p[1] / nu; cz += p[2] / nu; } for (let i = 0; i < nu; i++) { const p = P[j * nu + i], n = N[j * nu + i]; sg += (p[0] - cx) * n[0] + (p[1] - cy) * n[1] + (p[2] - cz) * n[2]; } }
    sg = sg < 0 ? -1 : 1;
    P.forEach((p, k) => { const n = N[k], l = (Math.hypot(n[0], n[1], n[2]) || 1) * sg, b = w((k / nu | 0) / nv, p); M.v.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, b[0], b[1], b[2], mat, side); });
  }
  const spw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const tube = (M, rows, nv, nu, w, mat, side, o = {}) => loft(M, rows[0][0], rows[rows.length - 1][0], nv, nu, (t, a) => { const r = rowAt(rows, t), k = o.k || 1; return [(o.x || 0) + r[3] + Math.cos(a) * Math.max(0.02, r[1]) * k, t, (o.z || 0) + r[4] * (o.zs || 1) + Math.sin(a) * Math.max(0.02, r[2]) * k]; }, w, mat, side);

  // মাথা: পাশ, পেছন আর সামনের মাপ থেকে খুলি, তার ওপর নাক-চোখ-ঠোঁট-গাল-চোয়াল
  const HEAD_M = [[-0.6, 5.6, 0.5, 2.4], [0.8, 8.0, 2.6, 4.2], [2.8, 8.4, 5, 5.5], [5, 8.5, 6.8, 6.3], [7.5, 8.6, 8.4, 6.9], [10.5, 8.7, 9.7, 7.35], [12.5, 8.5, 10.3, 7.45], [14.5, 9.0, 10.8, 7.55], [17, 8.8, 11, 7.55], [19.8, 7.4, 9.8, 6.7], [21.8, 5.2, 7.6, 5.1], [23.2, 2.8, 4.4, 3], [23.8, 0.2, 0.8, 0.4]];
  const HAIRLINE = [[0, 18.9], [0.55, 18.7], [0.9, 16.8], [1.12, 14.6], [1.24, 9.2], [1.5, 9.8], [1.62, 13.4], [1.95, 9.5], [2.4, 5], [3.2, 4]];
  const hairLine = (a) => { a = Math.abs(a); let i = 0; while (i < HAIRLINE.length - 2 && a > HAIRLINE[i + 1][0]) i++; const p = HAIRLINE[i], q = HAIRLINE[i + 1]; return lerp(p[1], q[1], clamp((a - p[0]) / (q[0] - p[0]), 0, 1)); };
  function hairMask(L, a, y) {
    if (!L.hairStyle) return 0;
    if (L.hairStyle === 'bald') return Math.abs(a) > 1.18 ? sstep(-0.5, 0.7, y - hairLine(a)) * (1 - sstep(13.5, 16.5, y + Math.abs(a) * 0.4)) * 0.8 : 0;
    return sstep(-0.5, 0.6, y - hairLine(a) + (N1(a * 9 + 40, y * 0.7, 256) - 0.5) * 1.5);
  }
  function beardMask(L, a, y) {
    if (!L.beard) return 0; const b = Math.abs(a), top = 3.4 + Math.max(0, b - 0.34) * 6.6, lip = gau(b, 0.2) * sstep(2.6, 3.4, y) * (1 - sstep(6.2, 6.9, y));
    return b > 1.42 ? 0 : clamp(1 - sstep(top - 0.7, top + 0.7, y + (N2(a * 9 + 9, y, 256) - 0.5) * 1.2), 0, 1) * (1 - lip * 0.9);
  }
  function headR(L, a, y, extra = 0) {
    const fem = L.hairStyle === 'ponytail', r = rowAt(HEAD_M, y), c = Math.cos(a), s = Math.sin(a), b = Math.abs(a);
    let xf = r[1], zr = r[3]; const xb = r[2];
    if (fem) { zr *= lerp(0.92, 0.98, sstep(4, 11, y)); xf *= lerp(0.96, 1, sstep(1, 7, y)); } else zr *= lerp(1.04, 1, sstep(3, 9, y));
    let d = 0;
    const nose = clamp((13.4 - y) / 5.4, 0, 1); // নাকের সেতু থেকে ডগা
    if (y > 6.2 && y < 14) d += gau(a, 0.115 + nose * 0.05) * (0.6 + 2.2 * Math.pow(nose, 1.3)) * sstep(6.6, 8, y) * (fem ? 0.82 : 1) + gau(b - 0.2, 0.08) * gau(y - 8, 0.8) * 1.1;
    d -= gau(b - 0.4, 0.17) * gau(y - 12.7, 1.15) * 1.35; d += gau(b - 0.4, 0.1) * gau(y - 12.4, 0.6) * 0.55; // চোখের কোটর আর মণি
    d += gau(b - 0.38, 0.24) * gau(y - 14.7, 0.8) * (fem ? 0.2 : 0.65); d += gau(b - 0.78, 0.22) * gau(y - 10.2, 1.5) * 0.55; // ভ্রুর হাড়, গালের হাড়
    d -= gau(b - 0.72, 0.2) * gau(y - 5.6, 1.7) * (fem ? 0.2 : 0.55);
    d += gau(a, 0.24) * (gau(y - 5.75, 0.45) * 0.75 + gau(y - 4.25, 0.5) * 0.85 - gau(y - 5.05, 0.25) * 0.5 - gau(y - 3, 0.5) * 0.45); d += gau(a, 0.22) * gau(y - 1.3, 0.9) * 0.6; // ঠোঁট, থুতনি
    const hm = hairMask(L, a, y); d += hm * (L.hairStyle === 'bald' ? 0.3 : (0.35 + sstep(0, 4.5, y - hairLine(a)) * 0.95 + (N1(a * 7 + 30, y * 0.6, 256) - 0.5) * 0.7) * (1 - sstep(19, 23.6, y) * 0.75));
    const bm = beardMask(L, a, y); d += bm * (1.1 + (N1(a * 8 + 20, y, 256) - 0.5) * 0.9); if (L.mustache || L.beard) d += gau(a, 0.34) * gau(y - 6.6 + a * a * 4, 0.5) * 0.6;
    const f = c > 0 ? xf : xb, dx = f * spw(c, 0.92), dz = zr * spw(s, 0.9), l = Math.hypot(dx, dz) || 1, k = (l + d + extra) / l;
    return [1 + dx * k, y - (bm > 0 && y < 2 ? bm * 1.6 : 0) + (hm > 0 && y > 17 ? hm * 1.6 * sstep(17, 23, y) : 0), dz * k];
  }

  const meshCache = {};
  function bodyMesh(L) {
    const B = Math.round((L.build || 1) * 12) / 12, fem = L.hairStyle === 'ponytail', bel = L.belly || 0;
    const key = [B, fem, bel, L.sleeve, !!L.lungi, !!L.longShirt, !!L.gamchha, !!L.boots, L.hairStyle, !!L.cap, !!L.tupi, !!L.bandana, !!L.beard, !!L.mustache].join();
    if (meshCache[key]) return meshCache[key];
    const M = newMesh(), wide = 1 + (B - 1) * 0.9, shz = 16.2 * (fem ? 0.9 : 1) * wide, hz = fem ? 8.6 : 8, limbK = 1 + (B - 1) * 0.8;
    // ধড়
    const T = fem
      ? [[76, 6, 4, 5], [79, 14, 8, 9.5], [84, 16, 8.8, 11], [90, 14.8, 8.6, 9.4], [96, 12.4, 8.2, 7.4], [103, 12.2, 8.6, 7.2], [112, 14.2, 10.4, 8.4], [119, 15.4, 12.4, 9], [126, 16, 10.6, 9.4], [132, 15.4, 8.2, 9], [136.5, 11.4, 6.4, 7.6], [140, 6.4, 5, 6.2], [143, 5, 4.4, 5.2]]
      : [[76, 6, 4, 5], [79, 13.4, 8, 9], [84, 15, 9, 10.4], [90, 14.8, 9.2, 9.6], [96, 14.2, 9.6, 8.4], [103, 14.6, 10, 8.4], [112, 16.4, 11, 9.4], [120, 18, 11.8, 10.3], [127, 18.4, 10.8, 10.6], [132.5, 17.2, 8.8, 10], [136.5, 13.8, 7.2, 8.6], [140, 8.4, 6, 7.2], [143, 5.6, 5, 5.8]];
    const cloth = (y) => (y > 91 ? 0.7 + gau(y - 93, 2.6) * 1.1 : 0.4);
    loft(M, 76, 143, 46, 34, (y, a) => { const r = rowAt(T, y), up = sstep(95, 118, y), kz = lerp(1 + (wide - 1) * 0.5, wide, up), kx = lerp(1, 1 + (B - 1) * 0.7, up), c = Math.cos(a), s = Math.sin(a), k = L.sleeve === 'none' ? 0.2 : cloth(y);
      let xf = r[2] * kx + bel * gau(y - 100, 9) * 1.5; if (!fem && L.sleeve === 'none') xf += gau(Math.abs(a) - 0.55, 0.3) * gau(y - 121, 5) * 0.9;
      return [(c > 0 ? xf + k : r[3] * kx + k) * spw(c, 0.86), y, (r[1] * kz + k) * spw(s, 0.88)]; },
    (t, p) => { const y = p[1]; return y < 89 ? [0, 0, 0] : y < 103 ? [0, 1, sstep(89, 103, y)] : y < 116 ? [1, 2, sstep(103, 116, y)] : y < 137 ? [2, 2, 0] : [2, 3, sstep(137, 143, y) * 0.8]; }, 1);
    // গলা
    tube(M, [[133, 6.6, 6.6, -2.5, 0], [139, 5.6, 5.6, -1.6, 0], [145, 5.2, 5.1, -0.6, 0], [151, 5.4, 5.2, -0.4, 0]].map((r) => [r[0], r[1] * (fem ? 0.84 : Math.sqrt(B)), r[2] * (fem ? 0.84 : Math.sqrt(B)), r[3], r[4]]), 10, 18, (t, p) => (p[1] < 140 ? [2, 3, sstep(134, 140, p[1])] : [3, 4, sstep(141, 149, p[1])]), 0);
    // মাথা, কান
    loft(M, -0.6, 23.8, 54, 60, (y, a) => { const p = headR(L, a, y); return [p[0], p[1] + 147, p[2]]; }, () => [4, 4, 0], 5);
    [-1, 1].forEach((sd) => loft(M, -1, 1, 8, 12, (t, a) => { const r = Math.sqrt(Math.max(0, 1 - t * t)); return [-0.6 + Math.cos(a) * r * 1.9 - t * 0.5, 157.4 + t * 3.1, sd * (7.7 + Math.sin(a) * sd * r * 0.8 + Math.cos(a) * r * -0.5)]; }, () => [4, 4, 0], 0));
    // হাত
    const hem = { none: 200, short: 116, half: 104, long: 80 }[L.sleeve], ar = fem ? 0.82 : 1;
    [0, 1].forEach((i) => { const sd = i ? 1 : -1, z = sd * shz, up = HB.up + i, fo = HB.fore + i, S = sd;
      const rows = [[78.5, 2.9, 2.2, 0, 0], [82, 2.9, 2.4, 0, 0], [88, 3.6, 3.1, 0, 0], [95, 4.7, 4.1, 0.2, 0], [100, 5, 4.4, 0.2, 0], [105, 4.4, 4.3, 0, 0], [110, 4.7, 4.4, 0.1, 0], [117, 5.7, 5, 0.3, 0], [124, 5.8, 5.2, 0, 0.3], [129, 6.1, 5.5, -0.3, 0.2], [132.5, 5.8, 5.2, -0.6, -0.7], [135.6, 4.2, 4.2, -0.9, -2.4], [137.6, 0.6, 0.8, -1, -4]];
      const xt = (y) => (y > hem ? 1 + gau(y - hem, 3.5) * (L.sleeve === 'long' ? 0.2 : 0.8) : 0);
      loft(M, 78.5, 137.6, 46, 18, (y, a) => { const r = rowAt(rows, y), k = limbK * ar, e = xt(y); return [r[3] + Math.cos(a) * (r[1] * k + e), y, z + sd * r[4] + Math.sin(a) * (r[2] * k + e)]; },
        (t, p) => (p[1] > 132 ? [up, 2, sstep(133, 140, p[1]) * 0.6] : p[1] > 110 ? [up, up, 0] : [up, fo, sstep(109.5, 101.5, p[1])]), 2, S);
      // তালু, আঙুল, বুড়ো আঙুল
      const hd = HB.hand + i, f1 = HB.f1 + i, f2 = HB.f2 + i, hk = fem ? 0.84 : 0.98 * Math.sqrt(B), H = (x, y, zz) => [x * hk, 79 + (y - 79) * hk, z + zz * hk];
      loft(M, 80.5, 69, 9, 14, (y, a) => { const q = (80.5 - y) / 11.5, w = lerp(2.7, 4.5, sstep(0, 0.6, q)), th = lerp(2.2, 1.7, q), cap = q > 0.92 ? 0.7 : 1; return H(Math.cos(a) * w * cap + 0.2, y, Math.sin(a) * th * cap); }, (t, p) => [fo, hd, sstep(81, 77.5, p[1])], 0, S);
      for (let f = 0; f < 4; f++) { const fx = 3.3 - f * 2.15, len = [8.4, 9.2, 8.7, 7][f];
        loft(M, 0, 1, 9, 8, (t, a) => { const r = lerp(1.16, 0.86, t) * (t > 0.93 ? 0.55 : 1) * (1 + gau(t - 0.42, 0.07) * 0.1); return H(fx + Math.cos(a) * r, 70.4 - t * len, Math.sin(a) * r); }, (t) => (t < 0.14 ? [hd, f1, t / 0.14] : t < 0.4 ? [f1, f1, 0] : [f1, f2, sstep(0.4, 0.55, t)]), 0, S); }
      loft(M, 0, 1, 8, 8, (t, a) => { const r = lerp(1.7, 1, t) * (t > 0.92 ? 0.55 : 1); return H(2.6 + t * 3.6 + Math.cos(a) * r, 76.5 - t * 8.4, -sd * (0.8 + t * 1.6) + Math.sin(a) * r); }, () => [hd, hd, 0], 0, S);
    });
    // পা
    [0, 1].forEach((i) => { const sd = i ? 1 : -1, th = HB.th + i, sh = HB.sh + i, ft = HB.foot + i, to = HB.toe + i, bare = !!L.lungi;
      const rows = bare ? [[5, 3, 2.8, -0.4, 0], [9, 3.1, 2.8, -0.4, 0], [18, 4, 3.6, -0.8, 0], [30, 5.6, 5, -1.4, 0], [38, 5.3, 4.8, -0.8, 0], [46, 5.4, 4.9, 0.4, 0], [54, 6, 5.4, 0.3, 0], [70, 7.6, 7, 0.4, 0], [91, 8.4, 7.4, 0, 0]]
        : [[7.5, 6.1, 5.6, 0, 0], [12, 6, 5.5, -0.2, 0], [20, 6, 5.5, -0.5, 0], [30, 6.7, 6.1, -1, 0], [39, 6.6, 6, -0.5, 0], [46, 6.8, 6.2, 0.4, 0], [54, 7.2, 6.6, 0.5, 0], [66, 8.4, 7.6, 0.5, 0], [78, 9.6, 8.3, 0.2, 0], [86, 10, 8, -0.4, 0], [91, 9, 7, 0, 0]];
      tube(M, rows, 48, 20, (t, p) => { const y = p[1]; return y > 80 ? [th, 0, sstep(80, 92, y) * 0.7] : y > 53 ? [th, th, 0] : y > 39 ? [th, sh, sstep(53, 39, y)] : [sh, sh, 0]; }, 3, sd, { z: sd * hz, k: (fem ? 0.93 : 1) * lerp(1, limbK, 0.7) });
      const F = L.boots ? [[-7.6, 1.6, 4, 0], [-6.6, 3.2, 9, 0], [-4, 4, 13, 0], [0, 4.2, 13, 0], [3.4, 4.1, 10.6, 0], [6.5, 4.4, 7.4, 0], [10, 4.9, 5.6, 0], [13.5, 4.7, 4.7, 0], [16.4, 3.3, 3.6, 0], [17.8, 0.8, 1.6, 0]]
        : [[-6.4, 1.2, 3, 0], [-5.4, 2.7, 6.4, 0], [-3, 3.1, 8.6, 0], [0, 3.1, 8.6, 0], [3.4, 3.2, 7, 0], [6.5, 3.8, 5, 0], [10, 4.3, 3.6, 0], [13, 4, 2.9, 0], [15, 2.8, 2.2, 0], [16, 0.7, 1.2, 0]];
      loft(M, F[0][0], F[F.length - 1][0], 30, 16, (x, a) => { const r = rowAt(F, x), s = Math.sin(a), c = Math.cos(a); return [x, Math.max(0, r[2] / 2 + c * r[2] / 2 * (c < 0 ? 1.12 : 1)), sd * hz + sd * gau(x - 9, 5) * 0.4 + spw(s, 0.8) * r[1] * (c > 0 ? 1 - 0.32 * c : 1)]; },
        (t, p) => (p[0] > 6.5 ? [ft, to, sstep(6.5, 11, p[0])] : p[1] > 9 ? [ft, sh, sstep(8.6, 12, p[1])] : [ft, ft, 0]), L.boots ? 4 : 13, sd);
    });
    // কলার
    if (L.sleeve !== 'none' && !L.gamchha) loft(M, 0, 1, 6, 28, (t, a) => { const op = gau(a, 0.4), y = 137 + t * 5.4 - op * 4.2 - Math.cos(a) * 1.6, r = lerp(7.8, 6.3, t) * (fem ? 0.88 : 1); return [-1.6 + Math.cos(a) * (r + op * 1.2), y, Math.sin(a) * r * 1.05]; }, () => [2, 3, 0.25], 12);
    if (L.lungi) loft(M, 95, 27, 40, 40, (y, a) => { const q = (95 - y) / 68, c = Math.cos(a), s = Math.sin(a), f = Math.sin(a * 7 + q * 2) * q * 0.7; return [c * (10.4 + q * 1.4 + f + gau(a, 0.35) * 1.2) - 0.4, y - Math.sin(a * 3) * q, s * (15.6 + q * 1 + f)]; },
      (t, p) => [0, 0, sstep(-10, 10, p[2])], 7, 2);
    if (L.longShirt) loft(M, 95, 62, 20, 34, (y, a) => { const q = (95 - y) / 33, f = Math.sin(a * 6) * q * 0.7; return [Math.cos(a) * (11.4 + q * 2.4 + f + bel * 0.5) , y, Math.sin(a) * (16 + q * 2 + f) * lerp(1, wide, 0.5)]; }, (t, p) => [0, 0, sstep(-10, 10, p[2])], 12, 2);
    if (L.gamchha) {
      loft(M, -3.14159, 3.14159, 36, 12, (u, a) => { const R = 9 + Math.cos(a) * 2.7, fr = (1 + Math.cos(u)) / 2; return [-1.4 + Math.cos(u) * R, 141.5 - fr * 5 + Math.sin(a) * 3 + Math.sin(u * 5) * 0.4, Math.sin(u) * R * 1.12]; }, () => [2, 3, 0.15], 7);
      [[5.5, 104], [-6, 116]].forEach(([zz, lo]) => loft(M, 139.5, lo, 18, 12, (y, a) => { const r = rowAt(T, y); return [r[2] * (1 + (B - 1) * 0.8) + 1.9 + sstep(124, 137, y) * 2.4 - Math.abs(zz) * 0.1 + Math.cos(a) * 1.1 + bel * gau(y - 100, 9) * 1.4, y, zz + Math.sin(a) * 4 + Math.sin(y * 0.3) * 0.5]; }, (t, p) => (p[1] < 116 ? [1, 2, sstep(103, 116, p[1])] : [2, 2, 0]), 7));
    }
    const shell = (y0, y1, off, mat, tilt = 0, f) => loft(M, y0, y1, 14, 44, (y, a) => { const yy = y + Math.cos(a) * tilt, p = headR({}, a, Math.min(yy, 23.8), off); const q = f ? f(p, yy, a) : p; return [q[0], q[1] + 147, q[2]]; }, () => [4, 4, 0], mat);
    if (L.cap) { shell(16, 23.8, 3.1, 8, 0.8, (p, y) => [p[0] * 1.02, y + sstep(16, 22, y) * 1.9, p[2]]);
      loft(M, 0, 1, 10, 20, (t, a) => { const w = 7.4 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.6))), c = Math.cos(a); return [8.4 + t * 9.6, 164.2 - t * 1.8 - Math.pow(Math.sin(a), 2) * 1.5 + c * 0.45, Math.sin(a) * w]; }, () => [4, 4, 0], 8); }
    if (L.tupi) loft(M, 0, 1, 14, 40, (t, a) => { const h = Math.min(1, t / 0.72), top = t > 0.72 ? 1 - (t - 0.72) / 0.28 : 1, p = headR({}, a, 17.2, 2 - h * 0.7); return [(p[0] - 0.2) * top + 0.2 * (1 - top), 164 + h * 8.4 + (1 - top) * 0.7 - Math.cos(a) * 0.4, p[2] * top]; }, () => [4, 4, 0], 14);
    if (L.bandana) { shell(15.6, 19.4, 2.7, 9, 0.7); [[-1.2, 0], [1.4, 1]].forEach(([zz, k]) => loft(M, 0, 1, 8, 8, (t, a) => [-11.5 - t * (8 - k * 2), 164 - t * (4 + k * 5) + Math.cos(a) * (0.9 + t * 1.2), zz + Math.sin(a) * 0.5 + t * zz], () => [4, 4, 0], 9)); }
    if (fem) loft(M, 0, 1, 18, 14, (t, a) => { const r = 2.1 + Math.sin(Math.min(1, t * 1.1) * 3.1) * 1.9 - t * 1.6, x = -9.6 - Math.sin(t * 2.2) * 5.4, y = 163.5 - t * t * 19 + Math.sin(t * 3) * 1.4; return [x + Math.cos(a) * r * 0.9, y + Math.cos(a) * r * 0.5, Math.sin(a) * r]; }, (t) => [4, 3, sstep(0.4, 1, t) * 0.6], 6);
    return (meshCache[key] = upload(M));
  }
  function weaponMesh(t) {
    const k = 'w' + t; if (meshCache[k]) return meshCache[k]; const M = newMesh(), W = () => [HB.wpn, HB.wpn, 0];
    const rod = (y0, y1, r0, r1, mat, x = 0, n = 10, nv = 6, z = 0) => loft(M, y0, y1, nv, n, (y, a) => { const f = (y - y0) / (y1 - y0), r = lerp(r0, r1, f) * (f <= 0 || f >= 1 ? 0.3 : 1); return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }, W, mat);
    if (t.startsWith('lathi')) loft(M, 36, -82, 70, 10, (y, a) => { const n = Math.abs((((y + 200) / 14.75) % 1) - 0.5) * 2, r = 2.4 + sstep(0.86, 1, n) * 0.5 - (y < -81 || y > 35 ? 2 : 0); return [Math.cos(a) * r + Math.sin(y * 0.03) * 0.8, y, Math.sin(a) * r]; }, W, 10);
    else if (t === 'dao') { rod(8, -6, 2.2, 1.9, 10); loft(M, -5, -41, 20, 12, (y, a) => { const f = (-5 - y) / 36, fr = 2.8 + f * 5 - sstep(0.86, 1, f) * 4.4, bk = 2.6 - f * 0.6, c = Math.cos(a); return [c > 0 ? c * fr : c * bk, y, Math.sin(a) * 0.75 * (c > 0 ? 1 - c * 0.8 : 1)]; }, W, 11); }
    else { loft(M, 28, -8, 14, 12, (y, a) => { const f = (28 - y) / 36, h = lerp(5.4, 2.8, sstep(0, 0.7, f)); return [-2.4 * (1 - f) + Math.cos(a) * h * (f <= 0 ? 0.6 : 1), y, Math.sin(a) * 1.9]; }, W, 10); rod(-7, -32, 2.6, 2.1, 10); rod(-4, -57, 1.5, 1.2, 11, 2); loft(M, 4, -4, 6, 8, (y, a) => [-4 - Math.cos((y / 4) * 1.57) * 2.4 + Math.cos(a) * 0.5, y, Math.sin(a) * 0.5], W, 11); }
    return (meshCache[k] = upload(M));
  }

  /* ---------- মুখের ছবি: চামড়ার দাগছোপ, চোখ, ভ্রু, ঠোঁট, দাড়ির ছায়া ---------- */
  const faceCache = {};
  function faceTex(L) {
    const key = [L.skin, L.hair, L.hairStyle, L.beard, L.mustache, L.stubble].join(); if (faceCache[key]) return faceCache[key];
    const w = 288, h = 192, D = new Uint8Array(w * h * 4), sk = hexRGB(L.skin), hr = hexRGB(L.hair), bd = hexRGB(L.beard || L.mustache || L.hair), fem = L.hairStyle === 'ponytail', bw = L.hairStyle === 'bald' && L.beard ? bd : hr;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const a = (i / w) * 6.28319 - 3.14159, y = (j / h) * 24.4 - 0.7, b = Math.abs(a), k = (j * w + i) * 4, n = fbm(N1, a * 5 + 40, y * 0.8, 256, 3), fine = N2(i * 1.2, j * 1.2, 256), str = N1(a * 34 + 128, y * 0.35, 256);
      let c = [0, 1, 2].map((q) => sk[q] * (0.93 + n * 0.08 + (fine - 0.5) * 0.09)); const mix = (o, t) => { t = clamp(t, 0, 1); for (let q = 0; q < 3; q++) c[q] = lerp(c[q], o[q], t); };
      mix([sk[0] * 1.06, sk[1] * 0.72, sk[2] * 0.66], (gau(b - 0.72, 0.24) * gau(y - 9.4, 1.8) + gau(a, 0.2) * gau(y - 8, 1.1)) * 0.3); // গাল আর নাকের ডগার লালচে ভাব
      mix([sk[0] * 0.5, sk[1] * 0.42, sk[2] * 0.42], gau(b - 0.4, 0.17) * gau(y - 12.2, 1.1) * 0.55); // চোখের চারপাশ
      if (L.stubble || L.mustache) mix([hr[0] * 0.8 + 16, hr[1] * 0.8 + 16, hr[2] * 0.8 + 18], (1 - sstep(3.2, 5.6, y - Math.max(0, b - 0.4) * 5)) * (1 - sstep(0.75, 1.4, b)) * (0.24 + fine * 0.26) + gau(a, 0.26) * gau(y - 6.6, 0.5) * 0.3);
      const lip = gau(a, 0.17) * (gau(y - 5.6, 0.36) + gau(y - 4.4, 0.42)); mix(fem ? [150, 62, 58] : [sk[0] * 0.86, sk[1] * 0.62, sk[2] * 0.6], lip * 0.8);
      mix([sk[0] * 0.24, sk[1] * 0.16, sk[2] * 0.15], gau(y - 5.02 - b * b * 1.2, 0.17) * (1 - sstep(0.26, 0.4, b)) * 0.62); mix([30, 14, 10], gau(b - 0.12, 0.055) * gau(y - 7.35, 0.24) * 0.85); // মুখের রেখা, নাসারন্ধ্র
      const ex = (b - 0.4) / 0.165, ey = (y - 12.45) / 0.8, up = 1 - ex * ex; // চোখ
      if (up > 0) { const u = Math.sqrt(up); if (ey < u * 0.85 && ey > -u * 0.72) { mix([198, 188, 178], 1); const ir = Math.hypot((b - 0.41) * 9.2, y - 12.5); mix([46, 26, 16], 1 - sstep(0.6, 0.74, ir)); mix([8, 5, 4], 1 - sstep(0.26, 0.36, ir)); mix([60, 34, 28], sstep(0.35, 0.95, ey / u) * 0.7); } mix([20, 11, 9], gau(ey - u * 0.88, fem ? 0.3 : 0.2) * 0.95); mix([80, 40, 32], gau(ey + u * 0.78, 0.18) * 0.5); }
      const bt = (b - 0.16) / 0.52; if (bt > 0 && bt < 1) mix(bw, gau(y - (14.45 + Math.sin(bt * 2.5) * 0.75), (fem ? 0.26 : 0.44) * (1.15 - bt * 0.6)) * (0.75 + str * 0.4));
      const hm = hairMask(L, a, y), bm = beardMask(L, a, y), ms = L.mustache || L.beard ? gau(y - (6.75 - b * b * 4.4), 0.42) * (1 - sstep(0.46, 0.6, b)) * 1.5 : 0;
      mix([bd[0] * (0.7 + str * 0.6), bd[1] * (0.7 + str * 0.6), bd[2] * (0.7 + str * 0.6)], Math.max(bm, ms)); mix([hr[0] * (0.62 + str * 0.8), hr[1] * (0.62 + str * 0.8), hr[2] * (0.62 + str * 0.8)], hm);
      D[k] = clamp(c[0], 0, 255); D[k + 1] = clamp(c[1], 0, 255); D[k + 2] = clamp(c[2], 0, 255); D[k + 3] = 255 * (1 - clamp(Math.max(hm, bm, ms), 0, 1) * 0.9);
    }
    const G = hgl, t = G.createTexture(); G.bindTexture(G.TEXTURE_2D, t); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, w, h, 0, G.RGBA, G.UNSIGNED_BYTE, D);
    [[G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE], [G.TEXTURE_MIN_FILTER, G.LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR]].forEach(([q, v]) => G.texParameteri(G.TEXTURE_2D, q, v));
    return (faceCache[key] = t);
  }

  /* ---------- WebGL ---------- */
  let hgl, hcv, hp;
  function upload(M) {
    const G = hgl, vb = G.createBuffer(), ib = G.createBuffer(); G.bindBuffer(G.ARRAY_BUFFER, vb); G.bufferData(G.ARRAY_BUFFER, new Float32Array(M.v), G.STATIC_DRAW);
    G.bindBuffer(G.ELEMENT_ARRAY_BUFFER, ib); G.bufferData(G.ELEMENT_ARRAY_BUFFER, new Uint16Array(M.i), G.STATIC_DRAW); return { vb, ib, n: M.i.length };
  }
  function humanInit() {
    hcv = null; try { hcv = new OffscreenCanvas(1024, 256); if (!hcv.transferToImageBitmap || !hcv.getContext('webgl', { alpha: true, antialias: true, depth: true, powerPreference: 'high-performance' })) hcv = null; } catch (e) { hcv = null; }
    if (!hcv) { hcv = document.createElement('canvas'); hcv.width = 1024; hcv.height = 256; }
    const G = hgl = hcv.getContext('webgl', { alpha: true, antialias: true, depth: true, powerPreference: 'high-performance' }) || null; if (!G) return;
    const der = G.getExtension('OES_standard_derivatives');
    { // নয়েজের ছবি: G চ্যানেলে পরের স্তর, তাই এক পাঠেই 3D নয়েজ
      const r = new Uint8Array(65536), d = new Uint8Array(65536 * 4); for (let i = 0; i < 65536; i++) r[i] = Math.random() * 256; for (let i = 0; i < 65536; i++) { const x = i & 255, y = i >> 8; d[i * 4] = r[i]; d[i * 4 + 1] = r[(((y + 239) & 255) << 8) | ((x + 37) & 255)]; d[i * 4 + 3] = 255; }
      G.activeTexture(G.TEXTURE1); G.bindTexture(G.TEXTURE_2D, G.createTexture()); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, 256, 256, 0, G.RGBA, G.UNSIGNED_BYTE, d); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR); G.activeTexture(G.TEXTURE0);
    }
    hp = humanProg(G, der, 0); if (!hp) { hgl = null; return; }
    hp.v = [hp]; hp.get = (k) => hp0.v[k] || (hp0.v[k] = humanProg(G, der, k) || hp0); hp0 = hp;
    for (let i = 0; i < 4; i++) G.enableVertexAttribArray(i);
    G.enable(G.DEPTH_TEST); G.clearColor(0, 0, 0, 0); hcv.addEventListener('webglcontextlost', () => { hgl = null; }); warmLater();
  }
  let hp0;
  // kind: ১ = লুঙ্গি (ভেতরের উরু বাদ), ২ = কম গ্রাফিক্স
  function humanProg(G, der, kind) {
    const pr = G.createProgram(), sh = (t, s) => { const o = G.createShader(t); G.shaderSource(o, s); G.compileShader(o); G.attachShader(pr, o); }, low = kind & 2; if (low) der = null;
    sh(G.VERTEX_SHADER, `attribute vec3 p,n;attribute vec3 b;attribute vec2 m;uniform vec4 B[${NB * 3}];uniform vec4 V;uniform vec2 tilt;varying vec3 vB,vN,vP;varying vec2 vM;
      vec3 xf(int i,vec4 q){return vec3(dot(B[i],q),dot(B[i+1],q),dot(B[i+2],q));}
      void main(){int i=int(b.x+.5)*3,j=int(b.y+.5)*3;vec4 q=vec4(p,1.),r=vec4(n,0.);vec3 w=mix(xf(i,q),xf(j,q),b.z);vN=mix(xf(i,r),xf(j,r),b.z);
        if(m.y>1.5){float k=smoothstep(94.,66.,p.y),d=smoothstep(50.,34.,p.y)*.6;vec3 u=mix(xf(45,q),xf(48,q),b.z),v=mix(xf(51,q),xf(54,q),b.z);w=mix(xf(0,q),mix(u,v,d),k);
          u=mix(xf(45,r),xf(48,r),b.z);v=mix(xf(51,r),xf(54,r),b.z);vN=mix(xf(0,r),mix(u,v,d),k);}vP=w;vB=p;vM=m;
        gl_Position=vec4((w.x-V.x)*V.z,(w.y*tilt.x-w.z*tilt.y-V.y)*V.w,-w.z/260.,1.);}`);
    sh(G.FRAGMENT_SHADER, `${der ? '#extension GL_OES_standard_derivatives : enable\n' : ''}${kind & 1 ? '#define LUNGI\n' : ''}precision highp float;uniform sampler2D NT;varying vec3 vB,vN,vP;varying vec2 vM;uniform sampler2D T;uniform vec3 C[12];uniform vec4 F;uniform vec3 L,K;uniform vec3 O[9];
      float N(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 u=i.xy+vec2(37.,239.)*i.z+f.xy+.5;vec2 r=texture2D(NT,u/256.).xy;return mix(r.x,r.y,f.z);}
      float seg(vec3 p,vec3 a,vec3 b){vec3 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
      vec3 lin(vec3 c){return c*c;}
      void main(){
        vec3 b=vB,a=C[0],n=normalize(vN);float m=floor(vM.x+.5);
#ifdef LUNGI
if((m==3.&&b.y>36.)||(m==1.&&b.y<91.5))discard;
#endif
float sk=0.,sp=.05,cl=0.,h=0.,ao=1.;
        float g=N(b*.9),fr=step(0.,b.x);
        float f1=N(b*vec3(.21,.1,.21)+7.),f2=N(b*vec3(.13,.34,.13)+3.),rg=1.-abs(2.*f1-1.),rh=1.-abs(2.*f2-1.);
        if(m==0.){sk=1.;}
        else if(m==1.){cl=1.;if(b.y<89.){a=C[2];h=rh*.9*smoothstep(76.,84.,b.y);}else{a=C[1];float w=smoothstep(110.,93.,b.y);h=rg*1.2+rh*(.25+w*1.4);
            if(F.x>150.){float e=b.x>0.?abs(b.z)*1.05+122.+max(0.,abs(b.z)-7.)*-.2:133.;if((b.y>e+7.-abs(b.z)*.9&&abs(b.z)<6.5&&b.x>0.)||b.y>137.||(abs(b.z)>12.6-(b.y-122.)*.12&&b.y>112.)){sk=1.;cl=0.;a=C[0];h=0.;}else h*=.6;}
            else if(b.x>0.){float pz=abs(b.z);a*=1.-.45*smoothstep(.55,.2,abs(b.z-.9));if(pz<.75&&mod(b.y,8.)<1.3&&b.y<134.)a=vec3(.75,.7,.6);
              float q=max(abs(abs(b.z)-7.8)-3.4,abs(b.y-121.)-4.2);if(F.w<.5)a*=1.-.35*smoothstep(.45,.1,abs(q));if(abs(b.y-124.3)<.35&&abs(pz-7.8)<3.4)a*=.7;}
            if(F.y>.5&&abs(b.y-111.)<2.3){a=abs(b.y-111.)<.8?vec3(.85,.86,.78):C[9];sp=.3;h*=.4;}}
          if(abs(b.y-89.6)<1.9&&F.z<.5){a=C[8];sp=.25;h=0.;cl=.3;if(b.x>0.&&abs(b.z)<2.6){sp=.9;a=abs(b.z)<1.5&&abs(b.y-89.6)<1.1?C[8]:vec3(.62,.52,.32);}}
          ao*=1.-.4*smoothstep(12.,18.,abs(b.z))*smoothstep(131.,124.,b.y)*smoothstep(104.,116.,b.y);}
        else if(m==2.){if(b.y>F.x){cl=1.;a=C[1];h=rg*1.1+rh*.35+exp(-pow((b.y-107.)/7.,2.))*rh*.8;a*=1.-.35*smoothstep(1.3,.6,abs(b.y-F.x-1.6));if(F.x<90.&&b.y<86.)a*=.86;}else{sk=1.;h=0.;ao*=1.-.45*smoothstep(5.,0.,F.x-b.y);}}
        else if(m==3.){if(F.z>.5){sk=1.;}else{cl=1.;a=C[2];float kn=exp(-pow((b.y-45.)/9.,2.)),ft=smoothstep(24.,9.,b.y);h=rg*.8+rh*(.5+kn*1.4+ft*1.7);a*=1.-.3*smoothstep(.5,.15,abs(b.x+.4))*step(.5,abs(abs(b.z)-8.)/4.);}ao*=1.-.4*smoothstep(3.,0.,abs(b.z))*smoothstep(55.,80.,b.y);}
        else if(m==4.){a=C[3]*(.8+.4*g);sp=.35;h=N(b*.5)*.5;if(b.y<1.7){a*=.35;sp=.05;}if(b.x>1.&&b.x<9.&&abs(abs(b.z)-8.)<2.2&&b.y>5.&&mod(b.x+b.y*.6,2.4)<.7)a=vec3(.5,.45,.36);}
        else if(m==5.){vec2 u=vec2(atan(b.z,b.x-1.)/6.28319+.5,(b.y-147.+.7)/24.4);vec4 t=texture2D(T,u);a=t.rgb;sk=t.a;sp=mix(.09,.06,t.a);h=(1.-t.a)*N(vec3(u.x*190.,u.y*8.,1.))*.75;}
        else if(m==6.){a=C[4]*(.6+.8*N(vec3(b.z*3.,b.y*.25,b.x*2.)));sp=.2;h=N(vec3(b.z*2.4,b.y*.2,b.x*1.5))*1.6;}
        else if(m==7.){cl=1.;float an=b.y>100.?b.z*1.3+b.x*.5:atan(b.z,b.x)*13.;vec2 q=vec2(fract(an/7.),fract(b.y/7.));float s1=step(.62,q.x),s2=step(.62,q.y);a=mix(C[5],C[6],(s1+s2)*.5);a*=1.-.25*step(.9,max(q.x,q.y));h=rg*1.2+N(vec3(an*.5,b.y*.05,2.))*2.2;}
        else if(m==8.){cl=1.;a=C[7];h=rg*.4;if(b.x>8.3)a*=.8;}
        else if(m==9.){cl=1.;a=C[10];h=N(b*vec3(.3,1.1,.3))*1.4;}
        else if(m==10.){a=C[11]*(.65+.6*N(vec3(b.x*1.4,b.y*.12,b.z*1.4)));sp=.22;}
        else if(m==11.){a=vec3(.42,.44,.46)*(.7+.5*N(b*vec3(.5,.2,.5)));if(b.x>4.4&&b.y<-6.)a=vec3(.8,.82,.84);sp=1.4;}
        else if(m==12.){cl=1.;a=C[1]*1.04;h=rg*1.2+rh*.6;}
        else if(m==13.){sk=1.;if(b.y<1.6){sk=0.;a=C[3]*.7;}float st=abs(b.x-6.-abs(abs(b.z)-8.)*.8);if(st<1.3&&b.y>1.6){sk=0.;a=C[3];}}
        else{cl=1.;a=C[7];h=N(b*vec3(.9,.9,.9))*.5;}
        ${der ? 'vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,n),r2=cross(n,dx);float dt=dot(dx,r1);vec3 gd=sign(dt)*(clamp(dFdx(h),-.7,.7)*r1+clamp(dFdy(h),-.7,.7)*r2);n=normalize(max(abs(dt),.001)*n-gd*.95);' : ''}
        a=lin(a)*(.88+.24*g);if(cl>.5)a*=.9+.2*N(b*3.3);
        // শরীরের এক অংশের ছায়া আরেক অংশে
        float occ=1.;for(int i=0;i<4;i++){float sd=i<2?-1.:1.;if(abs(vM.y-sd)<.5&&(m==2.||m==0.))continue;float d=1e3;
          if(i==0)d=seg(vP+L*5.,O[0],O[1]);else if(i==1)d=seg(vP+L*5.,O[1],O[2]);else if(i==2)d=seg(vP+L*5.,O[3],O[4]);else d=seg(vP+L*5.,O[4],O[5]);occ*=mix(.5,1.,smoothstep(2.5,9.5,d));}
        if(m!=5.&&m!=6.&&m!=8.&&m!=9.&&m!=14.)occ*=mix(.42,1.,smoothstep(6.,14.,length((vP+L*4.-O[6])*vec3(1.,.8,1.))));
        if(m==3.||m==7.)occ*=.86;
        float nl=dot(n,L),df=mix(max(nl,0.),max((nl+.35)/1.35,0.),sk*.8+.15);vec3 V=vec3(0.,.12,.99),hv=normalize(L+V);
        vec3 key=K*df*occ*1.55,amb=mix(vec3(.2,.165,.14),vec3(.4,.43,.5),n.y*.5+.5)*(.55+.45*max(n.z,0.))*1.15*ao*mix(.7,1.,occ);
        vec3 c=a*(key*mix(.6,1.,ao)+amb);c+=sk*a*vec3(.5,.13,.06)*smoothstep(-.35,.1,nl)*smoothstep(.45,.05,nl)*.55;
        c+=K*occ*sp*pow(max(dot(n,hv),0.),mix(22.,48.,step(.8,sp)))*mix(.5,1.,step(0.,nl))*.55;
        float e=pow(1.-max(n.z,0.),3.);c+=K*e*max(dot(n.xy,normalize(L.xy)),0.)*(.12+a*.9)*.9;
        c=c/(1.+c*.22);gl_FragColor=vec4(sqrt(max(c,0.)),1.);}`);
    ['p', 'n', 'b', 'm'].forEach((n, i) => G.bindAttribLocation(pr, i, n)); G.linkProgram(pr);
    if (!G.getProgramParameter(pr, G.LINK_STATUS)) { console.warn('human shader', G.getProgramInfoLog(pr), G.getAttachedShaders(pr).map((s) => G.getShaderInfoLog(s))); return null; }
    pr.u = {}; ['B', 'V', 'tilt', 'C', 'F', 'L', 'K', 'O', 'NT'].forEach((n) => { pr.u[n] = G.getUniformLocation(pr, n); }); G.useProgram(pr); G.uniform1i(pr.u.NT, 1); return pr;
  }
  const lookU = new WeakMap(); // প্রতিটা চরিত্রের রং একবারই হিসাব হয়
  function lookUniforms(L) {
    let o = lookU.get(L); if (o) return o; const col = [L.skin, L.shirt, L.pants, L.boots || L.sandal || '#222222', L.hair, L.gamchha || L.lungi || '#888888', L.gamchha ? '#e9e2cf' : L.lungi2 || '#444444', L.cap || L.tupi || '#dddddd', L.longShirt ? L.shirt : L.belt || '#1a1512', L.stripe || '#d8862a', L.bandana || '#222222', '#8a6236'], C = new Float32Array(36);
    col.forEach((h, i) => hexRGB(h).forEach((v, k) => { C[i * 3 + k] = v / 255; }));
    o = { C, F: new Float32Array([{ none: 200, short: 116, half: 104, long: 80 }[L.sleeve], L.stripe ? 1 : 0, L.lungi ? 1 : 0, L.hairStyle === 'ponytail' ? 1 : 0]) }; lookU.set(L, o); return o;
  }

  // খেলার মাঝে যেন না আটকায়: মডেল, মুখ আর শেডার আগেই তৈরি রাখা
  function warmHumans(looks) { if (hgl === undefined) humanInit(); if (hgl) looks.forEach((L) => { bodyMesh(L); faceTex(L); }); }
  function warmLater() { // মেনুতে থাকতেই একটু একটু করে
    const jobs = [2, 1, 3].map((k) => () => hp0.get(k)), look = (L) => jobs.push(() => warmHumans([L]));
    Object.values(HEROES).forEach((h) => look(h.look)); jobs.push(() => weaponMesh('lathi'));
    const go = () => { if (!hgl) return; const t = performance.now(); while (jobs.length && performance.now() - t < 10) jobs.shift()(); if (jobs.length) setTimeout(go, 45); }; setTimeout(go, 400);
  }
  /* ---------- হাড়ের ভঙ্গি ---------- */
  const BM = new Float32Array(NB * 12), OC = new Float32Array(27), TILT = 0.13, CT = Math.cos(TILT), ST = Math.sin(TILT);
  function setBone(i, R, w, bx, by, bz) { const o = i * 12, t = mv(R, bx, by, bz); for (let r = 0; r < 3; r++) { BM[o + r * 4] = R[r * 3]; BM[o + r * 4 + 1] = R[r * 3 + 1]; BM[o + r * 4 + 2] = R[r * 3 + 2]; BM[o + r * 4 + 3] = w[r] - t[r]; } }
  function aim(d, fw) { // এমন ঘূর্ণন যাতে নিচমুখী হাড় d দিকে তাকায়
    const y = [-d[0], -d[1], -d[2]], k = fw[0] * y[0] + fw[1] * y[1] + fw[2] * y[2], x = [fw[0] - y[0] * k, fw[1] - y[1] * k, fw[2] - y[2] * k], l = Math.hypot(...x) || 1; x[0] /= l; x[1] /= l; x[2] /= l;
    const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
  }
  function rig(L, pose, o, s) {
    const B = Math.round((L.build || 1) * 12) / 12, fem = L.hairStyle === 'ponytail', shz = 16.2 * (fem ? 0.9 : 1) * (1 + (B - 1) * 0.9), hz = fem ? 8.6 : 8, yaw = (o.yaw || 0), RY = Ry(-yaw), lean = pose.lean, wp = o.weapon;
    const a1 = [0, 1].map((i) => pose.ua[i] + lean), a2 = [0, 1].map((i) => a1[i] + pose.ea[i]), reach = [0, 1].map((i) => Math.sin(a1[i]) + Math.sin(a2[i]) * 0.9);
    // এক হাত এগোলে সেই কাঁধও এগোয়, এক পা এগোলে সেই কোমরও
    const ct = clamp((reach[1] - reach[0]) * 0.3, -0.62, 0.62), py = clamp((Math.sin(pose.th[1]) - Math.sin(pose.th[0])) * 0.17, -0.3, 0.3), pr = pose.pr || 0;
    const Rp = chain(RY, Ry(py), Rx(pr), Rz(-lean * 0.4)), pts = [], foot = [];
    const legs = [0, 1].map((i) => {
      const sd = i ? 1 : -1, t1 = pose.th[i], t2 = t1 + pose.kn[i], sp = -sd * (o.hipY != null ? 0.1 : 0.045), hp0 = mv(Rp, 0, 0, sd * hz), Rt = chain(RY, Ry(py * 0.4), Rz(t1), Rx(sp)), kn = add3(hp0, mv(Rt, 0, -41, 0)), Rs = chain(RY, Ry(py * 0.2), Rz(t2), Rx(sp * 0.4)), an = add3(kn, mv(Rs, 0, -40, 0));
      return { sd, t2, hp0, Rt, kn, Rs, an };
    });
    const low = Math.min(legs[0].an[1], legs[1].an[1]), planted = !o.rot && !(o.z > 0) && o.hipY == null, aw = pose.aw || 0;
    let ground = 1e9;
    legs.forEach((g1, i) => {
      const flat = planted ? clamp(1 - (g1.an[1] - low) / 13, 0, 1) : 0, ph = lerp(clamp(g1.t2 * (1 - flat), -1.1, 1.7), g1.t2 + (pose.an ? pose.an[i] : 0), aw);
      g1.Rf = chain(RY, Ry(-g1.sd * 0.14), Rz(ph)); g1.Rto = chain(RY, Ry(-g1.sd * 0.14), Rz(ph < 0 ? ph * (planted ? 0.2 : 0.8) : ph)); g1.toe = add3(g1.an, mv(g1.Rf, 9, -4.5, 0));
      ground = Math.min(ground, add3(g1.an, mv(g1.Rf, -6, -6, 0))[1], add3(g1.toe, mv(g1.Rto, 0, -1.5, 0))[1], add3(g1.toe, mv(g1.Rto, 7, -1.5, 0))[1]);
    });
    const hy = o.hipY != null ? -o.hipY / s : -ground + (o.z || 0) / s, P = [0, hy, 0], up = (v) => { const q = add3(v, P); pts.push(q); return q; };
    setBone(HB.pel, Rp, up([0, 0, 0]), 0, 87, 0);
    legs.forEach((g1, i) => { const z = g1.sd * hz; setBone(HB.th + i, g1.Rt, up(g1.hp0), 0, 87, z); setBone(HB.sh + i, g1.Rs, up(g1.kn), 0, 46, z); setBone(HB.foot + i, g1.Rf, up(g1.an), 0, 6, z); setBone(HB.toe + i, g1.Rto, up(g1.toe), 9, 1.5, z); foot.push(up(add3(g1.toe, mv(g1.Rto, 8, 0, 0)))); });
    const br = 1 + Math.sin((o.ph || 0) * 1.1) * 0.012, Ra = chain(RY, Ry(ct * 0.4 + py * 0.4), Rx(pr * 0.3), Rz(-lean * 0.8)), Rc = chain(RY, Ry(ct), Rx(-pr * 0.7), Rz(-lean * 1.12)), Rb = Rc.map((v, i) => (i % 3 === 0 ? v * (1 + (br - 1) * 2.4) : v));
    setBone(HB.abd, Ra, P, 0, 87, 0); const Cj = add3(P, mv(Ra, 0, 20, 0)); setBone(HB.chest, Rb, Cj, 0, 107, 0);
    const hang = lean * 0.55 + pose.head, Nj = add3(Cj, mv(Rc, -1, 32, 0)), Rn = chain(RY, Ry(ct * 0.4), Rz(-(lean + hang) / 2)), Hj = add3(Nj, mv(Rn, 0.6, 8, 0)), Rh = chain(RY, Ry(ct * 0.12 + yaw * 0.28 + (pose.hy || 0)), Rz(-hang + 0.03));
    setBone(HB.neck, Rn, Nj, -1, 139, 0); setBone(HB.head, Rh, Hj, -0.4, 147, 0); const hc = add3(Hj, mv(Rh, 1, 12, 0)); pts.push(add3(hc, [0, 16, 0]), add3(hc, [14, 0, 0]), add3(hc, [-18, -6, 0]));
    // হাত
    const arms = [0, 1].map((i) => {
      const sd = i ? 1 : -1, bend = Math.sin(clamp(pose.ea[i], 0, 1.57)), ab = pose.calm ? 0.13 : lerp(0.05, 0.3, bend), S0 = add3(Cj, mv(Rc, -0.5 + Math.max(0, Math.sin(a1[i])) * 1.5, 26 + clamp(a1[i] - 1.5, 0, 1.5) * 3, sd * shz)), tw = ct * 0.35, inw = pose.calm ? 0.06 + bend * 0.35 : bend * 0.42 + (Math.sin(a1[i]) > 0.7 ? 0.14 : 0);
      const Ru = chain(RY, Ry(tw + (Math.sin(a1[i]) > 0.7 ? sd * 0.12 : 0)), Rz(a1[i]), Rx(-sd * ab)), E = add3(S0, mv(Ru, 0, -27.5, 0)), Rf = chain(RY, Ry(tw + sd * inw), Rz(a2[i]), Rx(-sd * ab * 0.3));
      return { sd, S0, Ru, E, Rf, W: add3(E, mv(Rf, 0, -26.5, 0)) };
    });
    const kind = (i) => (wp && (i || (wp !== 'dao' && wp !== 'lathi1')) ? 'grip' : pose.calm ? 'rest' : (pose.hands && pose.hands[i]) || 'fist');
    const handOf = (A, i) => { const k = kind(i), pro = k === 'push' || k === 'fist' || k === 'grip' ? A.sd * (k === 'grip' ? 0.5 : 1.5) : 0; A.Rh = chain(A.Rf, Rz(k === 'push' ? 1.25 : k === 'rest' ? 0.08 : 0), Ry(pro)); A.k = k; A.G = add3(A.W, mv(A.Rh, 0.6, -10, -A.sd * 1.6)); };
    arms.forEach(handOf); let tip = null;
    if (wp) {
      const A = arms[1], wa = pose.wa != null ? pose.wa : a2[1] + (wp === 'dao' ? 1.3 : wp === 'rifle' ? 0 : 1.45), Rw = m3(RY, Rz(wa)), wd = mv(Rw, 0, -1, 0); setBone(HB.wpn, Rw, A.G, 0, 0, 0); tip = [add3(A.G, wd.map((v) => v * (wp.startsWith('lathi') ? 84 : wp === 'rifle' ? 60 : 44))), add3(A.G, wd.map((v) => -v * (wp === 'dao' ? 8 : 36)))]; pts.push(...tip);
      if (wp !== 'dao' && wp !== 'lathi1') { // দ্বিতীয় হাতও অস্ত্র ধরে
        const Q = arms[0], tg = add3(A.G, wd.map((v) => v * (wp === 'rifle' ? 22 : -20))), D = [0, 1, 2].map((k) => tg[k] - Q.S0[k]), d0 = Math.hypot(...D), d = clamp(d0, 14, 60), u = D.map((v) => v / d0), a = (27.5 * 27.5 - 33 * 33 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, 27.5 * 27.5 - a * a)), po = [-0.25, -1, -0.55], dp = po[0] * u[0] + po[1] * u[1] + po[2] * u[2], pv = po.map((v, k) => v - u[k] * dp), pl = Math.hypot(...pv) || 1;
        Q.E = [0, 1, 2].map((k) => Q.S0[k] + u[k] * a + (pv[k] / pl) * h); const f = mv(RY, 1, 0, 0), d1 = [0, 1, 2].map((k) => (Q.E[k] - Q.S0[k]) / 27.5), en = [0, 1, 2].map((k) => Q.S0[k] + u[k] * d - Q.E[k]), l2 = Math.hypot(...en); Q.Ru = aim(d1, f); Q.Rf = aim(en.map((v) => v / l2), Math.abs(en[0] / l2) > 0.8 ? [0, 1, 0] : f); Q.W = add3(Q.E, mv(Q.Rf, 0, -26.5, 0)); handOf(Q, 0);
      }
    }
    arms.forEach((A, i) => { const z = A.sd * shz, cu = { fist: [1.5, 1.6], grip: [1.25, 1.5], push: [0.06, 0.12], blade: [0.08, 0.16], rest: [0.3, 0.45] }[A.k], hk = fem ? 0.84 : 0.98 * Math.sqrt(B);
      setBone(HB.up + i, A.Ru, A.S0, -0.5, 133, z); setBone(HB.fore + i, A.Rf, A.E, 0, 105.5, z); setBone(HB.hand + i, A.Rh, A.W, 0, 79, z);
      const y1 = 79 - 8.6 * hk, y2 = 79 - 12.6 * hk, k1 = add3(A.W, mv(A.Rh, 0, y1 - 79, 0)), R1 = m3(A.Rh, Rx(A.sd * cu[0])), k2 = add3(k1, mv(R1, 0, y2 - y1, 0)); setBone(HB.f1 + i, R1, k1, 0, y1, z); setBone(HB.f2 + i, m3(R1, Rx(A.sd * cu[1])), k2, 0, y2, z);
      pts.push(A.E, add3(A.W, mv(A.Rh, 0, -20, 0))); OC.set(A.S0, i * 9); OC.set(A.E, i * 9 + 3); OC.set(A.W, i * 9 + 6); });
    OC.set(hc, 18); return { hy, pts, arms, foot };
  }
  const hbind = (M) => { const G = hgl; G.bindBuffer(G.ARRAY_BUFFER, M.vb); G.bindBuffer(G.ELEMENT_ARRAY_BUFFER, M.ib); G.vertexAttribPointer(0, 3, G.FLOAT, false, 44, 0); G.vertexAttribPointer(1, 3, G.FLOAT, false, 44, 12); G.vertexAttribPointer(2, 3, G.FLOAT, false, 44, 24); G.vertexAttribPointer(3, 2, G.FLOAT, false, 44, 36); };
  // এক ফ্রেমের সব মানুষ আগে একটাই WebGL ছবিতে পাশাপাশি আঁকা হয়, তারপর একবারেই তুলে আনা হয় (আলাদা আলাদা আনলে অনেক ধীর)
  const HA = { mode: 0, recs: [], x: 0, y: 0, h: 0, over: false };
  function humanBatch(items, tf) {
    HA.recs.length = 0; HA.mode = 0; const list = items.filter((q) => q.o.pre); if (hgl === undefined && list.length) humanInit(); if (!hgl || !list.length) return;
    for (let tries = 0; tries < 4; tries++) {
      HA.mode = 1; HA.recs.length = HA.x = HA.y = HA.h = 0; HA.over = false; hgl.clear(hgl.COLOR_BUFFER_BIT | hgl.DEPTH_BUFFER_BIT);
      for (const q of list) { g.save(); tf(q); if (q.o.pre === true) q.draw(); else q.o.pre(); g.restore(); if (HA.over) break; }
      if (!HA.over) break;
    }
    HA.mode = 2; HA.bmp = hcv.transferToImageBitmap ? hcv.transferToImageBitmap() : hcv;
  }
  function humanDone() { if (HA.bmp && HA.bmp.close) HA.bmp.close(); HA.bmp = null; HA.mode = 0; }
  const blitHuman = (r) => { g.drawImage(HA.bmp || hcv, r.sx, hcv.height - r.sy - r.h, r.w, r.h, r.x, r.y, r.dw, r.dh); return { hipY: r.ret.hipY, h0: r.ret.h0.slice(), h1: r.ret.h1.slice(), foot: r.ret.foot.slice() }; };
  function person3D(L, pose, s, o) {
    if (HA.mode === 2 && HA.recs.length) return blitHuman(HA.recs.shift());
    const G = hgl, mesh = bodyMesh(L), wm = o.weapon && weaponMesh(o.weapon), tex = faceTex(L), U = lookUniforms(L), R = rig(L, pose, o, s), scr = (p) => [p[0] * s, -(p[1] * CT - p[2] * ST) * s];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of R.pts) { const y = p[1] * CT - p[2] * ST; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } x0 -= 20; x1 += 20; y0 -= 12; y1 += 12;
    const t = g.getTransform(), k = Math.min(o.hi || 3, Math.hypot(t.a, t.b)) * s, w = Math.ceil((x1 - x0) * k), h = Math.ceil((y1 - y0) * k), many = HA.mode === 1;
    if (many && HA.x + w > hcv.width) { HA.x = 0; HA.y += HA.h + 4; HA.h = 0; }
    const sx = many ? HA.x : 0, sy = many ? HA.y : 0;
    if (hcv.width < sx + w || hcv.height < sy + h) { hcv.width = Math.max(hcv.width, Math.ceil((sx + w) / 128) * 128); hcv.height = Math.max(hcv.height, Math.ceil((sy + h) / 128) * 128); if (many) HA.over = true; }
    if (many) { HA.x += w + 4; HA.h = Math.max(HA.h, h); }
    G.viewport(sx, sy, w, h); if (!many) G.clear(G.COLOR_BUFFER_BIT | G.DEPTH_BUFFER_BIT); G.bindTexture(G.TEXTURE_2D, tex);
    hp = hp0.get((L.lungi ? 1 : 0) | (LOWQ ? 2 : 0)); G.useProgram(hp);
    const u = hp.u, W0 = w / k, H0 = h / k, rim = SC.rim.split(',').map((v) => +v / 255), l = Math.hypot(LX, LY, 0.62);
    G.uniform4fv(u.B, BM); G.uniform4f(u.V, x0 + W0 / 2, y0 + H0 / 2, 2 / W0, 2 / H0); G.uniform2f(u.tilt, CT, ST); G.uniform3fv(u.C, U.C); G.uniform4fv(u.F, U.F); G.uniform3f(u.L, LX / l, -LY / l, 0.62 / l); G.uniform3f(u.K, lerp(1, rim[0], 0.55), lerp(1, rim[1], 0.55), lerp(1, rim[2], 0.55)); G.uniform3fv(u.O, OC);
    hbind(mesh); G.drawElements(G.TRIANGLES, mesh.n, G.UNSIGNED_SHORT, 0); if (wm) { hbind(wm); G.drawElements(G.TRIANGLES, wm.n, G.UNSIGNED_SHORT, 0); }
    const rec = { sx, sy, w, h, x: x0 * s, y: -(y0 + H0) * s, dw: W0 * s, dh: H0 * s, ret: { hipY: -R.hy * s, h0: scr(R.arms[0].G), h1: scr(R.arms[1].G), foot: scr(R.foot[1]) } };
    if (many) { HA.recs.push(rec); return rec.ret; }
    return blitHuman(rec);
  }

  // sx,sy = পায়ের নিচের মাটির বিন্দু (স্ক্রিনে)
  function drawPerson(sx, sy, L, pose, face, s, o) {
    o = o || {};
    const DK = -0.24, B = L.build || 1;
    const Lt = 41 * s, Ls = 40 * s, Lu = 28.5 * s, Lf = 26.5 * s, T = 52 * s;
    const px0 = LX, py0 = LY, rot = o.rot || 0;
    { // আলোর দিকটা চরিত্রের নিজের (আয়না করা, ঘোরানো) হিসাবে আনা
      const r = -rot * face, c = Math.cos(r), n = Math.sin(r), wx = SC.lx * c - SC.ly * n, wy = SC.lx * n + SC.ly * c;
      LX = wx * Math.sign(face || 1); LY = wy;
    }
    g.save();
    g.translate(sx, sy);
    if (rot) g.rotate(rot * face);
    g.scale(face, 1);
    if (hgl === undefined) humanInit();
    if (hgl) { const r = person3D(L, pose, s, o); g.restore(); LX = px0; LY = py0; r.h0[0] *= face; r.h1[0] *= face; r.foot[0] *= face; return r; }
    const th = pose.th, kn = pose.kn;
    const ext = (i) => Math.cos(th[i]) * Lt + Math.cos(th[i] + kn[i]) * Ls;
    const hipY = o.hipY != null ? o.hipY : -Math.max(ext(0), ext(1)) - 6 * s - (o.z || 0);
    const sdx = Math.sin(pose.lean), sdy = -Math.cos(pose.lean);
    const px = -sdy, py = sdx; // সামনের দিকে লম্ব
    const at = (f, off) => [sdx * T * f + px * off * s, hipY + sdy * T * f + py * off * s];
    const nk = at(1.02, 1);
    const br = Math.sin((o.ph || 0) * 1.1) * 0.7;

    const legPts = [0, 1].map((i) => {
      const hx = (i ? -3 : 4) * s, hy = hipY;
      const a1 = th[i], a2 = a1 + kn[i];
      const kx = hx + Math.sin(a1) * Lt, ky = hy + Math.cos(a1) * Lt;
      return { hx, hy, kx, ky, ax: kx + Math.sin(a2) * Ls, ay: ky + Math.cos(a2) * Ls, a1, a2 };
    });
    const lowest = Math.max(legPts[0].ay, legPts[1].ay);
    const planted = !rot && !(o.z > 0) && o.hipY == null;
    const drawLeg = (i) => {
      const P = legPts[i], d = i ? 0 : DK;
      const bare = !!L.lungi, col = bare ? L.skin : L.pants;
      // মাটিতে থাকা পা সমান থাকে, তোলা পা পায়ের গোছা ধরে ঘোরে
      const flat = planted ? clamp(1 - (lowest - P.ay) / (13 * s), 0, 1) : 0;
      const fa = lerp(P.a2 + 1.62, Math.PI / 2, flat);
      const foot = () => {
        g.save(); g.translate(P.ax, P.ay); g.rotate(Math.atan2(Math.cos(fa), Math.sin(fa))); g.scale(s, s);
        sprite(L, 'foot' + i, -10, -12, 21, 9, () => footArt(L, d));
        g.restore();
      };
      if (L.boots) foot();
      limb(P.hx, P.hy, P.kx, P.ky, (bare ? 15 : 19) * s * B, (bare ? 11 : 13.6) * s, col, d, 1.2 * s, 0.3);
      limb(P.kx, P.ky, P.ax, P.ay - (bare ? 0 : 3 * s), (bare ? 11 : 13.4) * s, (bare ? 6.6 : 10.4) * s, col, d, (bare ? 1.9 : 0.8) * s, 0.28);
      if (!bare) {
        // হাঁটু আর গোড়ালির ভাঁজ
        const bend = Math.min(1, Math.abs(kn[i]) / 1.2), dkC = 'rgba(0,0,0,.24)';
        crease(P.kx - 6 * s, P.ky - 2 * s, P.kx, P.ky + 1 * s, P.kx + 5 * s, P.ky - 3 * s, dkC, (0.8 + bend * 0.8) * s);
        const u = (f, off) => [lerp(P.kx, P.ax, f) + Math.cos(P.a2) * off * s, lerp(P.ky, P.ay, f) - Math.sin(P.a2) * off * s];
        [[0.84, 0.91]].forEach(([f1, f2]) => { const a = u(f1, -4.6), b = u(f2, 4.4), c = u(f2 + 0.03, 0); crease(a[0], a[1], c[0], c[1], b[0], b[1], dkC, 0.9 * s); });
        const h1 = lerp(P.hx, P.kx, 0.14), v1 = lerp(P.hy, P.ky, 0.14);
        crease(h1 + 7 * s, v1, lerp(h1, P.kx, 0.3), lerp(v1, P.ky, 0.3), lerp(h1, P.kx, 0.62) - 3 * s, lerp(v1, P.ky, 0.62), 'rgba(0,0,0,.13)', 1.2 * s);
      } else foot();
    };
    const drawArm = (i) => {
      const d = i ? 0.02 : DK;
      const b0 = at(0.9, i ? -7 * B : 9 * B), bx = b0[0], by = b0[1];
      const a1 = pose.ua[i] + pose.lean, a2 = a1 + pose.ea[i];
      const ex = bx + Math.sin(a1) * Lu, ey = by + Math.cos(a1) * Lu;
      const hx = ex + Math.sin(a2) * Lf, hy = ey + Math.cos(a2) * Lf;
      const longS = L.sleeve === 'long', up = longS ? L.shirt : L.skin;
      if (i) { // হাতের নিচে শরীরে হালকা ছায়া
        g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 15 * s * B; g.lineCap = 'round';
        g.beginPath(); g.moveTo(bx + 1 * s, by + 5 * s); g.lineTo(lerp(bx, ex, 0.7) - LX * 2 * s, lerp(by, ey, 0.7) + 2.5 * s); g.stroke();
      }
      limb(ex, ey, hx, hy, (longS ? 10.6 : 9.8) * s * B, (longS ? 8 : 6.4) * s, up, d, 1.3 * s, 0.24);
      limb(bx, by, ex, ey, 13.2 * s * B, 9.6 * s * B, up, d, 1.3 * s, 0.4);
      if (longS) {
        crease(ex - 4 * s, ey - 2 * s, ex, ey + 1.5 * s, ex + 4 * s, ey - 1 * s, 'rgba(0,0,0,.26)', 1 * s);
        crease(lerp(bx, ex, 0.3) - 4 * s, lerp(by, ey, 0.3), lerp(bx, ex, 0.45), lerp(by, ey, 0.45) + 2 * s, lerp(bx, ex, 0.4) + 5 * s, lerp(by, ey, 0.4) - 1 * s, 'rgba(0,0,0,.16)', 1 * s);
        limb(lerp(ex, hx, 0.88), lerp(ey, hy, 0.88), hx, hy, 8.8 * s, 8.6 * s, L.shirt, d - 0.12);
      } else {
        crease(lerp(ex, hx, 0.2) + 2 * s, lerp(ey, hy, 0.2), lerp(ex, hx, 0.5) + 2 * s, lerp(ey, hy, 0.5), lerp(ex, hx, 0.75), lerp(ey, hy, 0.75), 'rgba(40,14,6,.16)', 1 * s);
      }
      if (L.sleeve === 'short' || L.sleeve === 'half') {
        const f = L.sleeve === 'short' ? 0.52 : 0.85, qx = lerp(bx, ex, f), qy = lerp(by, ey, f);
        limb(bx, by, qx, qy, 14.6 * s * B, 13.2 * s * B, L.shirt, d);
        crease(qx - Math.cos(a1) * 6.4 * s, qy + Math.sin(a1) * 6.4 * s, qx + Math.sin(a1) * 5 * s, qy + Math.cos(a1) * 5 * s, qx + Math.cos(a1) * 6.4 * s, qy - Math.sin(a1) * 6.4 * s, 'rgba(0,0,0,.3)', 1.2 * s);
        crease(lerp(bx, qx, 0.4) - 4 * s, lerp(by, qy, 0.4), lerp(bx, qx, 0.6), lerp(by, qy, 0.6), lerp(bx, qx, 0.5) + 5 * s, lerp(by, qy, 0.5), 'rgba(0,0,0,.15)', 1 * s);
      }
      return { hx, hy, a2 };
    };
    // মুঠো করা হাত: আঙুলের ভাঁজ আর বুড়ো আঙুল
    const hand = (P, d, kind) => {
      g.save(); g.translate(P.hx + Math.sin(P.a2) * 3.4 * s, P.hy + Math.cos(P.a2) * 3.4 * s); g.rotate(Math.atan2(Math.cos(P.a2), Math.sin(P.a2))); g.scale(s * 0.95, s * 0.95);
      if (kind === 'push' || kind === 'blade') sprite(L, kind + (d ? 'B' : 'F'), -9, -13, 15, 9, () => openHand(L, d, kind));
      else sprite(L, d ? 'handB' : 'handF', -9, -9, 9, 9, () => handArt(L, d));
      g.restore();
    };

    // ১. পেছনের হাত
    const back = drawArm(0); hand(back, DK, pose.hands && o.weapon !== 'lathi' && o.weapon !== 'rifle' ? pose.hands[0] : 0);
    // ২. পা
    drawLeg(0); drawLeg(1);
    // ৩. লুঙ্গি
    if (L.lungi) {
      const k0 = legPts[0], k1 = legPts[1];
      const fx = Math.max(k0.kx, k1.kx), bxk = Math.min(k0.kx, k1.kx), ky = Math.max(k0.ky, k1.ky);
      const path = () => { g.beginPath(); g.moveTo(-14 * s, hipY - 7 * s); g.lineTo(14 * s, hipY - 7 * s);
        g.quadraticCurveTo(fx + 14 * s, (hipY + ky) / 2, fx + 10 * s, ky + 9 * s); g.quadraticCurveTo((fx + bxk) / 2, ky + 14 * s, bxk - 10 * s, ky + 8 * s);
        g.quadraticCurveTo(bxk - 12 * s, (hipY + ky) / 2, -14 * s, hipY - 7 * s); g.closePath(); };
      path(); g.fillStyle = plaid(L.lungi, L.lungi2); g.fill();
      const gr = g.createLinearGradient(bxk - 10 * s, 0, fx + 10 * s, 0), l = LX > 0;
      gr.addColorStop(0, l ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.08)'); gr.addColorStop(0.6, 'rgba(0,0,0,.14)'); gr.addColorStop(1, l ? 'rgba(0,0,0,.05)' : 'rgba(0,0,0,.45)');
      g.fillStyle = gr; g.fill();
      for (let i = 0; i < 5; i++) { const f = 0.14 + i * 0.18; crease(lerp(-9, 9, f) * s, hipY - 2 * s, lerp(-8, 10, f) * s, (hipY + ky) / 2, lerp(bxk - 6 * s, fx + 7 * s, f), ky + 9 * s, i % 2 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.26)', 1.4 * s); }
    }
    // ৪. শরীর (কোমর থেকে কাঁধ) ও গলা: জমা রাখা ছবি, শুধু ঝোঁক আর নিঃশ্বাস বদলায়
    g.save(); g.translate(0, hipY); g.rotate(pose.lean); g.scale(s * (1 + br * 0.012), s); sprite(L, 'torso', -28, -74, 30, 34, () => torsoArt(L)); g.restore();
    // ৫. মাথা
    const hang = pose.lean * 0.55 + pose.head;
    const hcx = nk[0] + Math.sin(hang) * 15 * s, hcy = nk[1] - Math.cos(hang) * 15 * s;
    g.save(); g.translate(hcx, hcy); g.rotate(hang); g.scale(s * 0.93, s * 0.93); drawHead(L, false, o.ph || 0); g.restore();
    // ৬. সামনের হাত ও অস্ত্র
    const front = drawArm(1);
    if (o.weapon) {
      let wa = pose.wa;
      if (wa == null) {
        if (o.weapon === 'dao') wa = front.a2 + 1.3;
        else if (o.weapon === 'rifle') wa = front.a2;
        else wa = front.a2 + 1.45;
      }
      drawWeapon(o.weapon, front.hx + Math.sin(front.a2) * 3 * s, front.hy + Math.cos(front.a2) * 3 * s, wa, s);
    }
    hand(front, 0, pose.hands && !o.weapon ? pose.hands[1] : 0);
    g.restore();
    LX = px0; LY = py0;
    return { hipY, h0: [back.hx * face, back.hy], h1: [front.hx * face, front.hy], foot: [legPts[1].ax * face, legPts[1].ay] };
  }

  /* ================================================================ পটভূমি */
  const LW = 1920;
  const RS = () => (K > 1.6 ? 1.5 : 1); // বড় পর্দায় ছবি একটু বেশি সূক্ষ্ম
  function pick2(a, R) { return a[Math.floor(R() * a.length)]; }
  const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function wrapDraw(fn, x, margin = 260) { fn(x); if (x < margin) fn(x + LW); if (x > LW - margin) fn(x - LW); }

  // ডানে-বাঁয়ে জোড়া মিলে যায় এমন নয়েজ; per = আড়াআড়ি কত ঘরে এক চক্কর
  function makeNoise(seed) {
    const T = new Float32Array(65536), R = mulberry(seed);
    for (let i = 0; i < 65536; i++) T[i] = R();
    const f = (x, y, per) => {
      let xi = Math.floor(x), yi = Math.floor(y); const fx = x - xi, fy = y - yi;
      xi = ((xi % per) + per) % per; const x1 = (xi + 1) % per; yi &= 255; const y1 = (yi + 1) & 255;
      const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const a = T[yi * 256 + (xi & 255)], b = T[yi * 256 + (x1 & 255)], c = T[y1 * 256 + (xi & 255)], d = T[y1 * 256 + (x1 & 255)];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    f.at = (i, j) => T[(j & 255) * 256 + (i & 255)];
    return f;
  }
  const N1 = makeNoise(11), N2 = makeNoise(23);
  const fbm = (n, x, y, per, oct) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < oct; i++) { s += n(x, y, per) * a; t += a; x *= 2; y *= 2; per *= 2; a *= 0.5; } return s / t; };

  // ময়লা, মরিচা, আঁচড়: সমতল রঙের উপর ছোপ বসায়
  let blotchPat = null;
  function weather(c, w, h, a = 1) {
    if (!blotchPat) {
      const m = mk(512, 512), x = m.getContext('2d'), im = x.createImageData(512, 512);
      for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
        const st = fbm(N1, i / 8, j / 128, 64, 4), sp = fbm(N2, i / 16, j / 16, 32, 5), k = (j * 512 + i) * 4, r = sstep(0.56, 0.72, st * 0.55 + sp * 0.45), rust = N1(i / 64, j / 64, 8) > 0.5;
        im.data[k] = rust ? 74 : 16; im.data[k + 1] = rust ? 38 : 13; im.data[k + 2] = rust ? 18 : 10; im.data[k + 3] = 150 * r + 46 * sstep(0.4, 0.62, st) + 30 * sp;
      }
      x.putImageData(im, 0, 0); blotchPat = mainCtx.createPattern(m, 'repeat');
    }
    c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = a; c.fillStyle = blotchPat; c.fillRect(0, 0, w, h);
    c.fillStyle = grainPat; c.fillRect(0, 0, w, h); c.restore();
  }
  function haze(c, w, h, rgb, a0, a1) {
    c.save(); c.globalCompositeOperation = 'source-atop'; const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, `rgba(${rgb},${a0})`); gr.addColorStop(1, `rgba(${rgb},${a1})`); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.restore();
  }

  /* গাছপালা: রঙের সিঁড়ি [ছায়া, মাঝারি, রোদ, পাতার ভেতর দিয়ে আসা আলো], প্রতিটা দৃশ্যের আলো অনুযায়ী আলাদা */
  const FL = {
    dusk: { l: [0.78, -0.62], leaf: ['#0d110d', '#262c18', '#665a28', '#e6a850'], bark: ['#14100e', '#7a5438'], bias: -0.02 },
    duskFar: { l: [0.7, -0.7], leaf: ['#2a2a2e', '#45443c', '#75654a', '#b98a5c'], bark: ['#2a2422', '#6a5444'], bias: -0.05 },
    near: { l: [-0.4, -0.9], leaf: ['#070d07', '#1a2c14', '#456628', '#b4c860'], bark: ['#0e0b08', '#54452f'], bias: -0.04 },
    mid: { l: [-0.4, -0.9], leaf: ['#16241a', '#2f4a2a', '#668444', '#bcd078'], bark: ['#1e1d17', '#6a604a'], bias: 0 },
    far: { l: [-0.4, -0.9], leaf: ['#3a4e3c', '#567050', '#88a06a', '#c4d490'], bark: ['#3c4638', '#7a8068'], bias: 0.05 },
    noon: { l: [0.5, -0.86], leaf: ['#16261c', '#30492c', '#5f7a40', '#9aa860'], bark: ['#2a2620', '#77695a'], bias: 0 },
    gold: { l: [0.78, -0.62], leaf: ['#10130b', '#30371a', '#77692c', '#e6b058'], bark: ['#17110d', '#7a563a'], bias: -0.06 },
    goldFar: { l: [0.78, -0.62], leaf: ['#33301f', '#5a5030', '#94763e', '#dca75c'], bark: ['#2e2620', '#80604a'], bias: 0 },
    temple: { l: [0.6, -0.8], leaf: ['#0e1a14', '#1e3a26', '#3e6a3a', '#9ab878'], bark: ['#1c1410', '#6a5240'], bias: -0.02 },
    blossom: { l: [0.6, -0.8], leaf: ['#4a2030', '#a8587a', '#f0a0bc', '#ffe6ee'], bark: ['#24160f', '#6a4a36'], bias: 0.06 },
    bam: { l: [-0.4, -0.9], leaf: ['#122412', '#2e5a22', '#6a9a3a', '#c8e080'], bark: ['#36561c', '#a6c25a'], bias: 0 },
    bamFar: { l: [-0.4, -0.9], leaf: ['#4a6a4a', '#6a8a5a', '#9ab478', '#d0e0a8'], bark: ['#7a9470', '#c0d4a8'], bias: 0.05 },
    front: { l: [0, -1], leaf: ['#050805', '#0d140a', '#1d2812', '#3a4a1e'], bark: ['#080605', '#1e1812'], bias: -0.1 },
  };
  const TONES = 12;
  function ramp(pal, t) {
    if (!pal.rc) { pal.rc = []; const L = pal.leaf.map(hexRGB), at = [0, 0.42, 0.78, 1];
      for (let k = 0; k < TONES; k++) { const v = k / (TONES - 1); let i = 0; while (i < 2 && v > at[i + 1]) i++; const u = (v - at[i]) / (at[i + 1] - at[i]); pal.rc.push([0, 1, 2].map((ch) => Math.round(lerp(L[i][ch], L[i + 1][ch], u)))); } }
    return pal.rc[Math.round(clamp(t, 0, 1) * (TONES - 1))];
  }
  const rampCss = (pal, t) => { const c = ramp(pal, t); return `rgb(${c[0]},${c[1]},${c[2]})`; };
  // ছোট ডালের আগা: কয়েকটা সরু পাতা। এগুলো হাজারে হাজারে বসে গাছ হয়
  function sprigs(pal) {
    if (pal.sp) return pal.sp;
    const R = mulberry(91); pal.sp = [];
    for (let k = 0; k < TONES; k++) { const row = [];
      for (let v = 0; v < 7; v++) {
        const c = mk(30, 30), x = c.getContext('2d'), a0 = R() * 6.283;
        for (let i = 0; i < 13; i++) {
          const a = a0 + (R() - 0.5) * 3.4, r = 2 + R() * 9.5, px = 15 + Math.cos(a) * r, py = 15 + Math.sin(a) * r * 0.85;
          x.fillStyle = rampCss(pal, k / (TONES - 1) + (R() - 0.5) * 0.24); x.beginPath(); x.ellipse(px, py, 2.6 + R() * 2.2, 0.9 + R() * 0.7, a + (R() - 0.5) * 1.6, 0, 7); x.fill();
        }
        row.push(c);
      } pal.sp.push(row); }
    return pal.sp;
  }
  function foliage(c, pal, cx, cy, rx, ry, n, size, R, bias = 0) {
    const sp = sprigs(pal), [lx, ly] = pal.l;
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283, r = Math.pow(R(), 0.6) * (R() < 0.12 ? 1.25 : 1), dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      const l = 0.36 + pal.bias + bias + (dx * lx + dy * ly) * 0.3 + (R() - 0.5) * 0.26 + (i / n - 0.5) * 0.22, s = size * (0.75 + R() * 0.6);
      c.drawImage(sp[Math.round(clamp(l, 0, 1) * (TONES - 1))][(R() * 7) | 0], cx + dx * rx - s / 2, cy + dy * ry - s / 2, s, s);
    }
  }
  // সত্যিকারের ডালপালা: গুঁড়ি থেকে ভাগ হতে হতে আগা, আগায় পাতা
  function mangrove(c, x, base, h, pal, R, o = {}) {
    const [b0, b1] = pal.bark, segs = [], tips = [], tw = Math.max(1.6, h * (o.thick || 0.021)), [lx, ly] = pal.l, trunk = o.trunk || 0.42;
    const grow = (px, py, a, len, w, d) => {
      const st = d > 2 ? 5 : 3;
      for (let i = 0; i < st; i++) {
        a += (R() - 0.5) * 0.3; a *= 0.97; const nx = px + Math.sin(a) * len / st, ny = py - Math.cos(a) * len / st, w1 = w * (1 - 0.34 / st);
        segs.push([px, py, nx, ny, w, w1]); px = nx; py = ny; w = w1;
        if (d > 0 && d < (o.depth || 4) && i > 0 && R() < 0.5) grow(px, py, a + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.5), len * (0.5 + R() * 0.2), w * 0.55, d - 1);
        if (d <= 1) tips.push([px, py]);
      }
      if (d > 0) { const n = R() < 0.35 ? 3 : 2; for (let k = 0; k < n; k++) grow(px, py, a + (n === 2 ? (k ? 1 : -1) * (0.28 + R() * 0.42) : (k - 1) * (0.5 + R() * 0.25)), len * (0.62 + R() * 0.2), w * (0.62 + R() * 0.12), d - 1); }
    };
    const rootTop = o.roots === false ? base : base - h * 0.1, lean = (R() - 0.5) * 0.16;
    let px = x, py = base + 3, a = lean, w = tw; const ts = 7;
    const trunkSeg = []; for (let i = 0; i < ts; i++) { a += (R() - 0.5) * 0.09; const len = (h * trunk) / ts, nx = px + Math.sin(a) * len, ny = py - Math.cos(a) * len; trunkSeg.push([px, py, nx, ny, w * (i ? 1 : 1.35), w * 0.95]); px = nx; py = ny; w *= 0.95; }
    grow(px, py, a * 0.5, h * (o.spread || 0.17), w * 0.86, o.depth || 4);
    // বেশি আগা মানে শুধু বেশি সময়, চোখে তফাত ধরা পড়ে না
    const cap = o.cap || 95; if (tips.length > cap) { for (let i = tips.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0, v = tips[i]; tips[i] = tips[j]; tips[j] = v; } tips.length = cap; }
    const ccx = px, ccy = base - h * 0.76, CR = h * 0.32, size = Math.max(o.size || 0, h * 0.042), n = o.n || 15;
    const tuft = ([tx, ty], f, bi) => { const r = h * (0.045 + R() * 0.035); foliage(c, pal, tx + (R() - 0.5) * r, ty + (R() - 0.5) * r * 0.6, r * 1.3, r * 0.85, Math.ceil(n * f * 1.25), size, R, bi + ((tx - ccx) * lx + (ty - ccy) * ly) / CR * 0.17); };
    tips.forEach((p, i) => { if (i % 2 === 0) tuft(p, 0.8, -0.24); });
    c.lineCap = 'round';
    const wood = (s, f) => { c.strokeStyle = shade(b0, 0); c.lineWidth = s[4] * 2; c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); c.stroke();
      if (s[4] > 0.8) { c.strokeStyle = b1; c.globalAlpha = f; c.lineWidth = s[4] * 0.6; c.beginPath(); c.moveTo(s[0] + lx * s[4] * 0.55, s[1]); c.lineTo(s[2] + lx * s[5] * 0.55, s[3]); c.stroke(); c.globalAlpha = 1; } };
    segs.forEach((s) => { if (s[4] > 0.45) wood(s, 0.6); });
    if (o.roots !== false) { // ঠেসমূল: একেকটা একেক উচ্চতা থেকে, কোনোটা মাঝপথে ভাগ হয়
      for (let i = 0; i < 15; i++) {
        const sd = R() < 0.5 ? -1 : 1, sy = rootTop - R() * R() * h * 0.13, reach = sd * h * (0.03 + R() * 0.16), ww = Math.max(0.9, tw * (0.16 + R() * 0.24)), ex = x + reach, kx = x + reach * (0.62 + R() * 0.3), ky = sy + (base - sy) * (0.05 + R() * 0.2);
        const one = (sx, syy, qx, qy, fx, w0) => { c.strokeStyle = b0; c.lineWidth = w0 * 2; c.beginPath(); c.moveTo(sx, syy); c.quadraticCurveTo(qx, qy, fx, base + 3); c.stroke(); c.globalAlpha = 0.5; c.strokeStyle = b1; c.lineWidth = w0 * 0.55; c.beginPath(); c.moveTo(sx + lx * w0 * 0.5, syy - w0 * 0.3); c.quadraticCurveTo(qx + lx * w0 * 0.6, qy - w0 * 0.3, fx + lx * w0 * 0.6, base + 2); c.stroke(); c.globalAlpha = 1; };
        one(x, sy, kx, ky, ex, ww); if (R() < 0.5) one(kx * 0.6 + x * 0.4, lerp(sy, ky, 0.75), ex + sd * h * 0.03, ky, ex + sd * h * 0.05, ww * 0.6);
      }
    }
    // গুঁড়ির বাকল
    trunkSeg.forEach((s) => { c.strokeStyle = b0; c.lineWidth = s[4] * 2; c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); c.stroke(); });
    const nb = Math.min(420, Math.round(h * tw * 0.16));
    for (let i = 0; i < nb; i++) { const s = trunkSeg[(R() * ts) | 0], f = R(), u = R() * 2 - 1, xx = lerp(s[0], s[2], f) + u * s[4] * 0.93, yy = lerp(s[1], s[3], f), l = clamp(0.25 + u * lx * 0.55 + (R() - 0.4) * 0.5, 0, 1);
      c.strokeStyle = R() < 0.3 ? shade(b0, -0.5) : b1; c.globalAlpha = R() < 0.3 ? 0.5 : l * 0.7; c.lineWidth = Math.max(0.5, tw * 0.09); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + (R() - 0.5) * 1.6, yy - 2 - R() * h * 0.022); c.stroke(); }
    c.globalAlpha = 1;
    tips.forEach((p, i) => { if (i % 2) tuft(p, 1, 0); });
  }
  // গোলপাতা: সোজা উঠে আগায় নুয়ে পড়া লম্বা পাতা, দুই পাশে সরু ফলক
  function golpata(c, x, base, h, pal, R) {
    const N = 10, [lx] = pal.l;
    for (let k = 0; k < N; k++) {
      const a = (((k * 7) % N) / (N - 1) - 0.5) * 1.75 + (R() - 0.5) * 0.25, L = h * (0.8 + R() * 0.35), tone = 0.16 + (k / N) * 0.3 + pal.bias;
      const tx = x + Math.sin(a) * L * 0.95, ty = base - Math.cos(a) * L * 0.92, cx = x + Math.sin(a) * L * 0.3, cy = base - L * 0.75;
      const at = (t) => { const u = 1 - t; return [u * u * x + 2 * u * t * cx + t * t * tx, u * u * base + 2 * u * t * cy + t * t * ty]; };
      const n = Math.round(clamp(h * 0.42, 16, 46));
      for (let i = Math.round(n * 0.16); i < n; i++) {
        const t = i / n, p = at(t), q = at(Math.min(1, t + 0.02)), d = Math.atan2(q[1] - p[1], q[0] - p[0]), l = h * 0.25 * Math.pow(Math.sin(Math.min(1, t * 0.86 + 0.14) * 3.05), 0.7) + 1;
        for (const s of [-1, 1]) { if (R() < 0.05) continue; const e = d + s * (0.62 - t * 0.2) + (R() - 0.5) * 0.12, ex = p[0] + Math.cos(e) * l, ey = p[1] + Math.sin(e) * l + l * 0.2, w = Math.max(0.6, h * 0.0085), mx = (p[0] + ex) / 2, my = (p[1] + ey) / 2 - l * 0.07;
          c.fillStyle = rampCss(pal, tone + Math.cos(e) * lx * 0.16 - Math.sin(e) * 0.1 + (R() - 0.5) * 0.2 + t * 0.12);
          c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(mx - Math.sin(e) * w * 1.6, my + Math.cos(e) * w * 1.6, ex, ey); c.quadraticCurveTo(mx + Math.sin(e) * w, my - Math.cos(e) * w, p[0], p[1]); c.fill(); }
      }
      c.lineCap = 'round'; c.strokeStyle = rampCss(pal, tone + 0.3); c.lineWidth = Math.max(0.7, h * 0.012); c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(cx, cy, tx, ty); c.stroke();
    }
  }
  function bush(c, x, base, w, h, pal, R, size) { for (let k = 0; k < 4; k++) foliage(c, pal, x + (k - 1.5) * w * 0.24, base - h * (0.32 + R() * 0.25), w * 0.28, h * 0.45, 26, size || Math.max(7, h * 0.3), R, k % 2 ? 0 : -0.12); }
  function spikes(c, x, y, n, pal, R, hmax = 14) { // শ্বাসমূল
    for (let i = 0; i < n; i++) {
      const xx = x + (R() - 0.5) * 80, hh = 3 + R() * hmax, w = 1 + R() * 1.3, yy = y + (R() - 0.5) * 9, tx = xx + (R() - 0.5) * 4;
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(xx - pal.l[0] * hh * 0.35, yy + 0.8, hh * 0.45 + 2, 1, 0, 0, 7); c.fill();
      c.fillStyle = shade(pal.bark[0], 0.05); c.beginPath(); c.moveTo(xx - w, yy); c.quadraticCurveTo(xx - w * 0.7, yy - hh * 0.8, tx, yy - hh); c.quadraticCurveTo(xx + w * 0.8, yy - hh * 0.8, xx + w, yy); c.fill();
      c.strokeStyle = pal.bark[1]; c.globalAlpha = 0.75; c.lineWidth = w * 0.45; c.beginPath(); c.moveTo(xx + w * 0.35 * Math.sign(pal.l[0]), yy - 1); c.lineTo(tx, yy - hh * 0.92); c.stroke(); c.globalAlpha = 1;
    }
  }
  function grass(c, x, y, n, h, pal, R) {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const a = (R() - 0.5) * 1.1 + 0.12, hh = h * (0.4 + R() * R() * 0.9), xx = x + (R() + R() - 1) * h * 0.9;
      c.strokeStyle = rampCss(pal, 0.12 + R() * 0.62 + pal.bias); c.lineWidth = 0.5 + R() * 0.75;
      c.beginPath(); c.moveTo(xx, y); c.quadraticCurveTo(xx + Math.sin(a) * hh * 0.25, y - hh * 0.75, xx + Math.sin(a) * hh * 0.9, y - hh * Math.cos(a)); c.stroke(); }
  }
  // দূরের বন: সমান উচ্চতার ঘন গাছের সারি, মাঝে মাঝে উঁচু মাথা
  function farForest(c, base, hgt, pal, R, size = 7) {
    c.fillStyle = rampCss(pal, 0.06); const ph = R() * 60, top = (x) => hgt * (0.5 + 0.55 * fbm(N1, (x / LW) * 40, ph, 40, 3));
    for (let x = 0; x < LW; x += 2) c.fillRect(x, base - top(x) * 0.9, 2, top(x) * 0.9);
    const step = size * 0.6, rows = Math.max(3, Math.round(hgt / (size * 0.55))), sp = sprigs(pal);
    for (let r = 0; r < rows; r++) for (let x = 0; x < LW; x += step) {
      const f = 1 - r / rows, t = top(x), cl = N2((x / LW) * 110, r * 0.9, 110), y = base - t * f * (0.8 + cl * 0.14) + (R() - 0.5) * size * 0.3, l = 0.1 + f * 0.34 + (cl - 0.5) * 0.7 + (R() - 0.5) * 0.18 + pal.bias, s = size * (1 + R() * 0.7), im = sp[Math.round(clamp(l, 0, 1) * (TONES - 1))][(R() * 7) | 0];
      wrapDraw((xx) => c.drawImage(im, xx - s / 2, y - s / 2, s, s), x, 12);
    }
  }

  /* মাটি: উচ্চতা থেকে আলো-ছায়া, নিচু জায়গায় পানি। ভেজা জায়গা আধা-স্বচ্ছ, নিচে দৃশ্যের উল্টো ছবি থাকে বলে সত্যিকারের প্রতিফলন হয় */
  function groundTile(kind) {
    const tw = 1024, th = H - GY0 + 30, q = RS(), w = tw * q, h = Math.round(th * q);
    const PLK = /^(boat|dojo|temple|fair|arena)$/.test(kind), TV = { temple: 0.5, arena: 0.3 }[kind] || 0, PP = { temple: [12, 1.13, 70, 60], arena: [22, 1.16, 150, 40] }[kind] || [8.5, 1.1, 210, 260], c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), D = im.data, R = mulberry(kind.length * 31 + 7);
    const P = {
      river: { a: '#1c1511', b: '#7d6650', rel: 3.4, pud: 0.4, wet: 0.2, spec: [255, 196, 146], ny: 1.5 },
      jungle: { a: '#120e09', b: '#554632', rel: 3.6, pud: 0.37, wet: 0.12, spec: [206, 224, 176], ny: 1.7 },
      ware: { a: '#2b2a28', b: '#716d64', rel: 1.5, pud: 0.42, wet: 0.16, spec: [255, 214, 150], ny: 1.5 },
      drive: { a: '#3f2c1d', b: '#a88460', rel: 3.2, pud: 0.27, wet: 0.08, spec: [255, 200, 140], ny: 2.2 },
      dojo: { a: '#24130a', b: '#b07a42', rel: 1.4, pud: 0.44, wet: 0.3, spec: [255, 196, 140], ny: 1 },
      temple: { a: '#4a463e', b: '#b8ae9c', rel: 1.6, pud: 0.32, wet: 0.12, spec: [255, 246, 226], ny: 1 },
      bamboo: { a: '#1a140c', b: '#6a5638', rel: 3.4, pud: 0.36, wet: 0.12, spec: [220, 236, 190], ny: 1.7 },
      beach: { a: '#7a5a3c', b: '#f0cc94', rel: 1.8, pud: 0.44, wet: 0.3, spec: [255, 196, 140], ny: 1.6 },
      fair: { a: '#2a160c', b: '#b07848', rel: 1.4, pud: 0.3, wet: 0.12, spec: [255, 190, 150], ny: 1 },
      roof: { a: '#16181e', b: '#62646c', rel: 1.4, pud: 0.44, wet: 0.34, spec: [140, 210, 255], ny: 1.4 },
      arena: { a: '#16080c', b: '#7a2830', rel: 1.2, pud: 0.5, wet: 0.36, spec: [255, 230, 210], ny: 1 },
      boat: { a: '#2c2018', b: '#8f785e', rel: 1.6, pud: 0.3, wet: 0.2, spec: [230, 240, 250], ny: 1 },
    }[kind], pal = { river: FL.dusk, jungle: FL.near, drive: FL.gold, bamboo: FL.bam }[kind];
    const A = hexRGB(P.a), B = hexRGB(P.b), Gd = pal ? hexRGB(pal.leaf[0]) : A, Gl = pal ? hexRGB(pal.leaf[1]) : B, lx = SCl(kind);
    const planks = [];
    if (PLK) { let y = 0, ph = PP[0]; while (y < th) { const j = []; let jx = R() * PP[3]; while (jx < tw - 60) { j.push(jx); jx += PP[2] + R() * PP[3]; } planks.push({ y0: y, y1: y + ph, t: R(), j, o: R() * 200 }); y += ph; ph *= PP[1]; } }
    const Hf = new Float32Array(w * h), pud = new Float32Array(w * h), mix = new Float32Array(w * h), gr = new Float32Array(w * h);
    let pi = 0;
    for (let j = 0; j < h; j++) {
      const y = j / q, v = y / th, Y = th * Math.log((0.38 + v) / 0.38) * P.ny;
      while (PLK && planks[pi + 1] && y >= planks[pi].y1) pi++;
      for (let i = 0; i < w; i++) {
        const u = i / w, k = j * w + i, low = fbm(N2, u * 7, Y / 95 + 9, 7, 4);
        if (PLK) {
          const p = planks[pi], f = (y - p.y0) / (p.y1 - p.y0), grain = fbm(N1, u * 14, p.o + f * 6, 14, 4), fine = N2(u * 90, p.o * 3 + f * 9, 90), wear = fbm(N1, u * 9, Y / 60 + 70, 9, 4);
          let gap = Math.min(f, 1 - f) * (p.y1 - p.y0), ti = 0; for (const jx of p.j) { gap = Math.min(gap, Math.abs(u * tw - jx) * 1.4); if (u * tw > jx) ti++; }
          Hf[k] = sstep(0, 1.3, gap) * 0.55 + fine * 0.1 + grain * 0.12; mix[k] = (0.06 + p.t * 0.16 + grain * 0.42 + fine * 0.12 + (wear - 0.5) * 0.9) * (0.3 + 0.7 * sstep(0.1, 1, gap)) + (TV ? (N1.at(ti * 7 + pi * 13, pi) - 0.5) * TV : 0); pud[k] = low - P.pud + (1 - sstep(0.12, 0.4, v)) * 0.25; continue;
        }
        const wx = N2(u * 16, Y / 60 + 30, 16) * 0.05, n1 = fbm(N1, (u + wx) * 12, Y / 85, 12, 4), n2 = fbm(N2, u * 48, Y / 24, 48, 2), n3 = N1(u * 230, Y / 5, 230), n4 = R();
        let hh = n1 * 0.62 + n2 * 0.26 + n3 * 0.085 + n4 * 0.035;
        if (kind === 'beach') hh = hh * 0.7 + Math.sin(Y * 0.45 + n1 * 14 + n2 * 4) * 0.022; // বাতাসে বালির ঢেউ
        if (kind === 'drive') {
          let rut = 0; [0.33, 0.41, 0.66, 0.75].forEach((r) => { const d = (v - r - Math.sin(u * 6.2832 * 3) * 0.008 - (n1 - 0.5) * 0.02) / 0.026; rut += Math.exp(-d * d); });
          hh -= rut * 0.13; const e = Math.min(v - 0.05, 0.96 - v) + (n1 - 0.5) * 0.14; gr[k] = 1 - sstep(0, 0.07, e); pud[k] = low - P.pud - rut * 0.055 + 0.03; Hf[k] = mix[k] = hh; continue;
        }
        if (pal) gr[k] = clamp((1 - sstep(0.02, kind === 'river' ? 0.18 : 0.12, v + (n1 - 0.5) * 0.3)) * 0.95 + sstep(0.58, 0.7, fbm(N2, u * 9, Y / 90 + 40, 9, 4)) * 0.75, 0, 1);
        pud[k] = low + (n1 - 0.5) * 0.12 + (n2 - 0.5) * 0.05 - P.pud + (kind === 'beach' ? sstep(0.04, 0.4, v) * 0.32 - 0.12 : 0); Hf[k] = hh; mix[k] = hh; // সৈকতে সাগরের দিকটা ভেজা
      }
    }
    for (let j = 0; j < h; j++) {
      const v = j / h, depth = 0.84 + 0.3 * (1 - v) - 0.3 * sstep(0.5, 1, v), fres = lerp(0.95, 0.72, v);
      for (let i = 0; i < w; i++) {
        const k = j * w + i, G = gr[k], wet = 1 - sstep(0, P.wet, pud[k]), water = 1 - sstep(-0.012, 0.008, pud[k]);
        const dx = Hf[k] - Hf[j * w + ((i + 1) % w)], dy = j ? Hf[k] - Hf[k - w] : 0, sl = dx * lx + dy * 0.9;
        const t = clamp(PLK ? mix[k] : (mix[k] - 0.26) * 1.9, 0, 1), l = clamp(1 + sl * P.rel * q * 2.4, 0.3, 1.9) * depth * (1 - wet * 0.45);
        // ভেজা মাটির চকচকে ভাব: আলোর দিকে মুখ করা ঢালে
        const sp = wet * (1 - water) * Math.pow(clamp(sl * P.rel * q * 3 + 0.18, 0, 1), 2.2) * (PLK ? 0.12 : 0.75) * (1 - G * 0.7);
        for (let ch = 0; ch < 3; ch++) {
          let col = A[ch] + (B[ch] - A[ch]) * t; if (G) col = lerp(col, lerp(Gd[ch], Gl[ch], t * 1.5), G * 0.85);
          col = col * l + P.spec[ch] * sp; if (water) col = lerp(col, A[ch] * 0.8, water * 0.6); D[k * 4 + ch] = col;
        }
        const refl = Math.max(water * fres * 0.84, wet * wet * 0.3 * (1 - G)); D[k * 4 + 3] = 255 * (1 - refl);
      }
    }
    x.putImageData(im, 0, 0); x.scale(q, q);
    const wr = (px, fn) => { fn(px); if (px < 60) fn(px + tw); if (px > tw - 60) fn(px - tw); };
    const at = (A2, px, py) => A2[clamp((py * q) | 0, 0, h - 1) * w + (((px * q) | 0) % w + w) % w];
    if (pal) { x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < tw; i += 1) x.fillRect(i, 0, 1, 2 + fbm(N1, (i / tw) * 20, 3, 20, 4) * 15); x.globalCompositeOperation = 'source-over'; }
    if (kind === 'river' || kind === 'jungle') {
      for (let i = 0; i < 260; i++) { const px = R() * tw, py = 24 + R() * (th - 30); if (at(pud, px, py) < 0.02) continue; const r = 0.7 + R() * 1.5; // কাঁকড়ার গর্ত আর ঢেলা
        x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.ellipse(px, py, r * 1.5, r * 0.7, 0, 0, 7); x.fill(); x.fillStyle = shade(P.b, -0.1); x.globalAlpha = 0.5; x.beginPath(); x.ellipse(px + r * lx, py - r * 0.6, r, r * 0.35, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
    }
    if (kind === 'jungle') for (let i = 0; i < 2100; i++) { // ঝরা পাতা: বেশির ভাগ পুরনো আর গাঢ়
      const py = R() * th, r = (1 + R() * 1.9) * (0.55 + (py / th) * 0.7), rot = (R() - 0.5) * 1.6, px = R() * tw, fresh = R(), hex = fresh > 0.93 ? '#a88238' : fresh > 0.8 ? '#73522c' : pick2(['#3a2a18', '#46331d', '#2c2114', '#514024', '#33331a'], R);
      x.globalAlpha = at(pud, px, py) < 0 ? 0.75 : 0.95; x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(px + 0.6, py + 0.9, r * 1.7, r * 0.6, rot, 0, 7); x.fill();
      x.fillStyle = shade(hex, Math.round((R() - 0.5) * 8) / 20); x.beginPath(); x.moveTo(px - Math.cos(rot) * r * 1.9, py - Math.sin(rot) * r * 1.2); x.quadraticCurveTo(px + Math.sin(rot) * r, py - r * 0.75, px + Math.cos(rot) * r * 1.9, py + Math.sin(rot) * r * 1.2); x.quadraticCurveTo(px - Math.sin(rot) * r, py + r * 0.6, px - Math.cos(rot) * r * 1.9, py - Math.sin(rot) * r * 1.2); x.fill();
    }
    x.globalAlpha = 1;
    if (kind === 'drive') for (let i = 0; i < 700; i++) { const px = R() * tw, py = 20 + R() * (th - 40), r = 0.5 + R() * R() * 2.4; x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(px - 0.8, py + 0.7, r * 1.4, r * 0.6, 0, 0, 7); x.fill(); x.fillStyle = shade('#8f7356', Math.round((R() - 0.6) * 10) / 20); x.beginPath(); x.ellipse(px, py, r * 1.1, r * 0.65, 0, 0, 7); x.fill(); }
    if (kind === 'beach') for (let i = 0; i < 60; i++) { // ঝিনুক
      const px = R() * tw, py = 10 + R() * (th - 16), r = 0.7 + R() * 1.3; if (at(pud, px, py) < 0.02) continue;
      x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(px + 0.6, py + 0.6, r * 1.3, r * 0.6, 0, 0, 7); x.fill();
      x.fillStyle = pick2(['#fff4e8', '#f4d0c0', '#e8d8b0', '#ffe0d8'], R); x.beginPath(); x.ellipse(px, py, r * 1.2, r * 0.7, R() * 3, 0, 7); x.fill();
    }
    if (kind === 'temple') for (let i = 0; i < 380; i++) { // ঝরা ফুলের পাপড়ি
      const px = R() * tw, py = R() * th, r = 0.9 + R() * 1.3; x.fillStyle = pick2(['#f4a8c0', '#ffd0dc', '#e88aa8'], R); x.globalAlpha = 0.85; x.beginPath(); x.ellipse(px, py, r * 1.4, r * 0.7, R() * 3, 0, 7); x.fill(); x.globalAlpha = 1;
    }
    if (pal) { // ঘাস: যেখানে ঘাসের জমি সেখানেই গোছা, দূর থেকে কাছে
      const list = []; for (let i = 0; i < 2600; i++) { const px = R() * tw, py = 4 + R() * (th - 6), G = at(gr, px, py); if (G > 0.3 && at(pud, px, py) > 0.01 && R() < G) list.push([px, py]); }
      list.sort((a, b) => a[1] - b[1]).forEach(([px, py]) => { const sd = (R() * 1e6) | 0; wr(px, (xx) => grass(x, xx, py, 5, 7 + (py / th) * 11, pal, mulberry(sd))); });
      if (kind === 'river' || kind === 'jungle') for (let i = 0; i < 60; i++) { const px = R() * tw, py = 16 + R() * (th - 26), sd = (R() * 1e6) | 0; wr(px, (xx) => spikes(x, xx, py, 6, pal, mulberry(sd), 6 + (py / th) * 10)); }
      for (let i = 0; i < 150; i++) { const px = R() * tw, sd = (R() * 1e6) | 0, hh = 9 + 26 * Math.pow(fbm(N2, (px / tw) * 14, 5, 14, 3), 1.6); wr(px, (xx) => grass(x, xx, 17 + (sd % 7), 9, hh, pal, mulberry(sd))); }
    } else if (kind === 'ware' || kind === 'roof') {
      for (let pass = 0; pass < 2; pass++) { x.strokeStyle = pass ? 'rgba(255,240,210,.07)' : 'rgba(0,0,0,.5)'; x.lineWidth = 1; const o = pass * 1.2;
        for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(i * 256 + 90 + o, 0); x.lineTo(i * 256 + 60 + o, th); x.stroke(); } x.beginPath(); x.moveTo(0, th * 0.42 + o); x.lineTo(tw, th * 0.42 + o); x.stroke(); }
      for (let i = 0; i < 22; i++) { let px = 40 + R() * (tw - 80), py = R() * th, a = R() * 6; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 0.5 + R() * 0.6; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 16; k++) { a += (R() - 0.5) * 1.1; px += Math.cos(a) * 7; py += Math.sin(a) * 3; x.lineTo(px, py); } x.stroke(); }
      if (kind === 'ware') for (let i = 0; i < 420; i++) { x.strokeStyle = pick2(['#7a6838', '#5a4c28', '#94814c'], R); x.globalAlpha = 0.55; x.lineWidth = 0.6; const px = R() * tw, py = R() * th, a = R() * 3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 7, py + Math.sin(a) * 2.4); x.stroke(); } x.globalAlpha = 1;
    } else if (PLK && !TV) planks.forEach((p) => p.j.forEach((jx) => [-3, 3].forEach((d) => [0.3, 0.7].forEach((f) => { x.fillStyle = 'rgba(20,10,6,.8)'; x.beginPath(); x.arc(jx + d, lerp(p.y0, p.y1, f), 0.7, 0, 7); x.fill(); }))));
    if (!pal && kind !== 'beach') { const sh = x.createLinearGradient(0, 0, 0, 54); sh.addColorStop(0, 'rgba(4,3,5,.72)'); sh.addColorStop(1, 'rgba(4,3,5,0)'); x.fillStyle = sh; x.fillRect(0, 0, tw, 54); }
    return c;
  }
  function SCl(kind) { return LIGHT[kind].lx; }

  function drawDeer(c, x, y, s) { // চিত্রা হরিণ
    c.save(); c.translate(x, y); c.scale(s, s);
    const leg = (lx, ly, k, d) => { c.strokeStyle = d; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + k, ly + 18); c.stroke(); c.lineWidth = 2.8; c.beginPath(); c.moveTo(lx + k, ly + 18); c.lineTo(lx + k * 0.3, -2); c.stroke(); };
    leg(-20, -40, -3, '#5e381c'); leg(18, -40, 3, '#5e381c');
    let gr = c.createLinearGradient(0, -68, 0, -32); gr.addColorStop(0, '#b87a44'); gr.addColorStop(0.6, '#94592c'); gr.addColorStop(1, '#d8bf9c'); c.fillStyle = gr;
    c.beginPath(); c.moveTo(-32, -56); c.bezierCurveTo(-26, -68, 4, -60, 18, -62); c.bezierCurveTo(26, -68, 30, -80, 35, -88); c.lineTo(45, -86); c.bezierCurveTo(42, -70, 36, -52, 26, -44); c.bezierCurveTo(10, -32, -14, -34, -24, -38); c.bezierCurveTo(-34, -42, -36, -50, -32, -56); c.fill();
    c.beginPath(); c.moveTo(34, -90); c.bezierCurveTo(38, -99, 48, -95, 57, -85); c.quadraticCurveTo(58, -81, 52, -81); c.quadraticCurveTo(42, -79, 36, -82); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(33, -93, 7, 2.8, -2.6, 0, 7); c.fill();
    c.fillStyle = '#120a06'; c.beginPath(); c.arc(45, -89, 1.5, 0, 7); c.arc(57, -84, 1.5, 0, 7); c.fill();
    c.fillStyle = 'rgba(250,238,215,.9)'; const R = mulberry(4); for (let i = 0; i < 30; i++) { c.beginPath(); c.ellipse(-28 + R() * 52, -60 + R() * 17, 1.5, 1, 0, 0, 7); c.fill(); }
    leg(-24, -44, -2, '#94592c'); leg(23, -42, 1, '#94592c');
    c.strokeStyle = '#5e4022'; c.lineWidth = 2; [[0, 0], [5, 1]].forEach(([o]) => { c.beginPath(); c.moveTo(39 + o, -95); c.quadraticCurveTo(26 + o, -108, 33 + o, -124); c.moveTo(32 + o, -107); c.lineTo(41 + o, -114); c.stroke(); });
    c.restore();
  }
  function drawTiger(c, x, y, s) { // রয়েল বেঙ্গল, শুয়ে আছে
    c.save(); c.translate(x, y); c.scale(s, s);
    const body = () => { c.beginPath(); c.moveTo(-46, -4); c.bezierCurveTo(-54, -30, -36, -44, -12, -40); c.bezierCurveTo(6, -46, 20, -46, 30, -38); c.lineTo(40, -14); c.quadraticCurveTo(44, -2, 60, -4); c.quadraticCurveTo(64, 0, 58, 2); c.lineTo(-40, 2); c.closePath(); };
    c.strokeStyle = '#b8661f'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-44, -4); c.quadraticCurveTo(-66, 0, -60, -18); c.stroke();
    const gr = c.createLinearGradient(0, -46, 0, 2); gr.addColorStop(0, '#d98634'); gr.addColorStop(0.6, '#b8601c'); gr.addColorStop(1, '#ead9bc'); c.fillStyle = gr; body(); c.fill();
    c.save(); body(); c.clip(); c.strokeStyle = '#1c0f07'; for (let i = 0; i < 12; i++) { const a = -44 + i * 7; c.lineWidth = 2 + (i % 3) * 0.7; c.beginPath(); c.moveTo(a, -46); c.quadraticCurveTo(a + 6, -32, a + (i % 2 ? -1 : 4), -16 - (i % 3) * 4); c.stroke(); } c.restore();
    c.fillStyle = '#cf7a2a'; [[28, -57], [48, -57]].forEach(([a, b]) => { c.beginPath(); c.ellipse(a, b + 2.4, 4.4, 4, 0, 0, 7); c.fill(); });
    c.fillStyle = '#1c0f07'; [[28, -57], [48, -57]].forEach(([a, b]) => { c.beginPath(); c.ellipse(a, b + 2.8, 2.2, 2, 0, 0, 7); c.fill(); });
    const h = c.createRadialGradient(40, -48, 2, 38, -43, 18); h.addColorStop(0, '#e8984a'); h.addColorStop(1, '#a85618'); c.fillStyle = h; c.beginPath(); c.ellipse(38, -43, 16, 15, 0, 0, 7); c.fill();
    c.fillStyle = '#f0e4cc'; c.beginPath(); c.ellipse(39, -35, 9, 6.5, 0, 0, 7); c.ellipse(31, -49, 3.6, 2.2, 0, 0, 7); c.ellipse(46, -49, 3.6, 2.2, 0, 0, 7); c.fill();
    c.fillStyle = '#d8c23a'; c.beginPath(); c.arc(32, -45, 2, 0, 7); c.arc(45, -45, 2, 0, 7); c.fill(); c.fillStyle = '#0a0503'; c.beginPath(); c.arc(32.2, -45, 1, 0, 7); c.arc(45.2, -45, 1, 0, 7); c.fill();
    c.fillStyle = '#9a4a3a'; c.beginPath(); c.moveTo(36, -39.5); c.lineTo(42, -39.5); c.lineTo(39, -36.5); c.fill();
    c.strokeStyle = '#1c0f07'; c.lineWidth = 1.4; [[33, -57, 36, -53], [38.5, -58, 38.5, -52], [44, -57, 41, -53], [23, -44, 28, -42], [24, -38, 29, -38], [54, -44, 49, -42], [53, -38, 48, -38], [39, -36, 39, -32]].forEach((l) => { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
    c.restore();
  }

  /* ---------------- Combo Kings-এর মাঠের জিনিস ---------------- */
  const ridgeY = (base, amp, per, seed, x) => base - amp * fbm(N1, (x / LW) * per, seed, per, 5);
  // পাহাড়ের সারি; lite = চূড়ায় রোদ পড়া কিনারা
  function ridge(c, base, amp, per, seed, col, lite) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, base + 400);
    for (let x = 0; x <= LW; x += 4) c.lineTo(x, ridgeY(base, amp, per, seed, x));
    c.lineTo(LW, base + 400); c.fill();
    if (lite) { c.strokeStyle = lite; c.lineWidth = 1.5; c.beginPath(); for (let x = 0; x <= LW; x += 4) { const y = ridgeY(base, amp, per, seed, x) + 1; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  }
  function pagoda(c, x, base, s, col) {
    c.fillStyle = col;
    for (let k = 0; k < 4; k++) { const y = base - k * 16 * s, w = (30 - k * 5) * s; c.fillRect(x - w * 0.55, y - 12 * s, w * 1.1, 12 * s + 1); c.beginPath(); c.moveTo(x - w - 6 * s, y - 9 * s); c.quadraticCurveTo(x, y - 20 * s, x + w + 6 * s, y - 9 * s); c.lineTo(x + w * 0.6, y - 15 * s); c.lineTo(x - w * 0.6, y - 15 * s); c.fill(); }
    c.fillRect(x - 1, base - 82 * s, 2, 22 * s);
  }
  // মন্দিরের ঘর: পাথরের ভিত, লাল খুঁটি, কাঠের জাফরি দরজা, কিনারা বাঁকা ছাদ
  function templeHall(c, x, base, w, hh) {
    let gr = c.createLinearGradient(0, base - 22, 0, base); gr.addColorStop(0, '#c0b8a8'); gr.addColorStop(1, '#6a6458'); c.fillStyle = gr; c.fillRect(x - 12, base - 22, w + 24, 22);
    for (let k = 1; k < 4; k++) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x - 12, base - 22 + k * 5.5, w + 24, 1); }
    const wy = base - 22 - hh;
    gr = c.createLinearGradient(0, wy, 0, base - 22); gr.addColorStop(0, '#3a1c14'); gr.addColorStop(1, '#6a3020'); c.fillStyle = gr; c.fillRect(x, wy, w, hh);
    const n = 4, dw = w / n;
    for (let k = 0; k < n; k++) {
      const dx = x + k * dw + 9, ww = dw - 18; c.fillStyle = '#dcbc7c'; c.fillRect(dx, wy + 16, ww, hh - 20);
      c.strokeStyle = '#5a2a18'; c.lineWidth = 1.6;
      for (let a = dx + 7; a < dx + ww - 2; a += 8) { c.beginPath(); c.moveTo(a, wy + 16); c.lineTo(a, base - 26); c.stroke(); }
      for (let b = wy + 24; b < base - 26; b += 10) { c.beginPath(); c.moveTo(dx, b); c.lineTo(dx + ww, b); c.stroke(); }
    }
    for (let k = 0; k <= n; k++) { const px = x + k * dw - 5; gr = c.createLinearGradient(px, 0, px + 10, 0); gr.addColorStop(0, '#5a0e08'); gr.addColorStop(0.45, '#d0381e'); gr.addColorStop(1, '#5a0e08'); c.fillStyle = gr; c.fillRect(px, wy, 10, hh); }
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, wy + 13, w, 10);
    c.fillStyle = '#c9a040'; c.fillRect(x - 6, wy, w + 12, 7); c.fillStyle = '#6a1a10'; c.fillRect(x - 6, wy + 7, w + 12, 6);
    const ov = 48, ry = wy - 2, rh = hh * 0.56;
    c.fillStyle = '#20252c'; c.beginPath(); c.moveTo(x - ov, ry - 16); c.quadraticCurveTo(x - ov * 0.4, ry + 4, x + w * 0.1, ry); c.lineTo(x + w * 0.9, ry); c.quadraticCurveTo(x + w + ov * 0.4, ry + 4, x + w + ov, ry - 16);
    c.quadraticCurveTo(x + w * 0.82, ry - rh * 0.45, x + w * 0.64, ry - rh); c.lineTo(x + w * 0.36, ry - rh); c.quadraticCurveTo(x + w * 0.18, ry - rh * 0.45, x - ov, ry - 16); c.fill();
    c.save(); c.clip();
    for (let a = x - ov; a < x + w + ov; a += 7) { c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2; c.beginPath(); c.moveTo(a, ry + 4); c.lineTo(lerp(a, x + w / 2, 0.3), ry - rh); c.stroke(); }
    const sh = c.createLinearGradient(x - ov, 0, x + w + ov, 0); sh.addColorStop(0, 'rgba(0,0,0,.3)'); sh.addColorStop(1, 'rgba(255,240,210,.22)'); c.fillStyle = sh; c.fillRect(x - ov, ry - rh, w + ov * 2, rh + 6);
    c.restore();
    c.fillStyle = '#c9a040'; c.fillRect(x + w * 0.36, ry - rh - 5, w * 0.28, 5); c.fillRect(x - ov, ry - 18, 8, 4); c.fillRect(x + w + ov - 8, ry - 18, 8, 4);
  }
  function stoneLantern(c, x, base, s) {
    c.save(); c.translate(x, base); c.scale(s, s);
    const st = (y, w, h, col) => { const gr = c.createLinearGradient(-w / 2, 0, w / 2, 0); gr.addColorStop(0, shade(col, -0.35)); gr.addColorStop(0.65, col); gr.addColorStop(1, shade(col, -0.15)); c.fillStyle = gr; c.fillRect(-w / 2, y, w, h); };
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(4, 0, 22, 4, 0, 0, 7); c.fill();
    st(-8, 30, 8, '#a09888'); st(-42, 10, 34, '#a8a090'); st(-50, 26, 8, '#b0a898'); st(-72, 20, 22, '#a8a090');
    c.fillStyle = 'rgba(255,226,160,.9)'; c.fillRect(-6, -68, 12, 12);
    c.fillStyle = '#9a9282'; c.beginPath(); c.moveTo(-23, -72); c.quadraticCurveTo(0, -88, 23, -72); c.fill(); c.fillRect(-3, -90, 6, 8);
    c.restore();
  }
  function rail(c, y, h, col) { // পাথরের রেলিং
    let gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, shade(col, 0.12)); gr.addColorStop(1, shade(col, -0.4));
    c.fillStyle = gr; c.fillRect(0, y + 6, LW, h - 6);
    for (let x = 22; x < LW; x += 64) for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(20,16,12,.45)'; c.fillRect(x + k * 10, y + 13, 5, h - 19); }
    c.fillStyle = shade(col, 0.25); c.fillRect(0, y, LW, 7); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, y + 7, LW, 2);
    for (let x = 0; x < LW; x += 64) { c.fillStyle = shade(col, -0.08); c.fillRect(x, y - 8, 14, h + 8); c.fillStyle = shade(col, 0.3); c.fillRect(x - 1, y - 11, 16, 4); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 11, y - 7, 3, h + 7); }
  }
  // বাঁশ: গাঁট, এক পাশে আলো, ওপরের দিকে সরু ডালে লম্বা পাতা
  function bambooStalk(c, x, base, top, w, pal, R, leafy) {
    const [b0, b1] = pal.bark, len = base - top, lean = (R() - 0.5) * 0.06;
    c.save(); c.translate(x, base); c.rotate(lean);
    const gr = c.createLinearGradient(-w / 2, 0, w / 2, 0); gr.addColorStop(0, shade(b0, -0.25)); gr.addColorStop(0.3, b0); gr.addColorStop(0.62, b1); gr.addColorStop(1, shade(b0, -0.1));
    c.fillStyle = gr; c.fillRect(-w / 2, -len, w, len);
    let y = -(14 + R() * 30);
    while (y > -len + 6) {
      c.fillStyle = 'rgba(0,0,0,.32)'; c.fillRect(-w / 2 - 0.6, y - 1.2, w + 1.2, 2.4);
      c.fillStyle = shade(b1, 0.3); c.globalAlpha = 0.55; c.fillRect(-w / 2, y + 1.3, w, 1); c.globalAlpha = 1;
      if (leafy && y < -len * 0.3 && R() < leafy) spray(c, R() < 0.5 ? -1 : 1, y, pal, R, w);
      y -= w * 3.2 + R() * w * 1.6;
    }
    c.restore();
  }
  function spray(c, sd, y, pal, R, w) {
    const tl = 16 + R() * 28, tx = sd * (w / 2 + tl), ty = y - tl * 0.45;
    c.strokeStyle = pal.bark[0]; c.lineWidth = Math.max(0.8, w * 0.1); c.beginPath(); c.moveTo(sd * w / 2, y); c.quadraticCurveTo(sd * (w / 2 + tl * 0.5), y - tl * 0.5, tx, ty); c.stroke();
    const n = 4 + ((R() * 4) | 0), sz = Math.max(8, w);
    for (let k = 0; k < n; k++) {
      const f = 0.35 + (k / n) * 0.65, px = lerp(sd * w / 2, tx, f), py = lerp(y, ty, f), a = -0.35 + R() * 1.25, L = (1.9 + R() * 1.4) * sz, dx = sd * Math.cos(a), dy = Math.sin(a), bw = L * 0.13;
      const mx = px + dx * L * 0.45, my = py + dy * L * 0.45;
      c.fillStyle = rampCss(pal, 0.3 + R() * 0.5 + (dy < 0.2 ? 0.12 : 0)); c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(mx - dy * bw, my + dx * bw, px + dx * L, py + dy * L); c.quadraticCurveTo(mx + dy * bw, my - dx * bw, px, py); c.fill();
    }
  }
  function palm(c, x, base, hh, R, col) {
    const lean = (R() < 0.5 ? -1 : 1) * (0.15 + R() * 0.25), seg = 16, pts = []; let px = x, py = base, a = lean * 0.3;
    for (let i = 0; i <= seg; i++) { pts.push([px, py]); a += lean * 0.06; px += Math.sin(a) * hh / seg; py -= Math.cos(a) * hh / seg; }
    c.lineCap = 'round';
    for (let i = 0; i < seg; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], w = lerp(8, 4.5, i / seg) * hh / 220; c.strokeStyle = i % 2 ? '#3a2818' : '#4a3420'; c.lineWidth = w * 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = 'rgba(255,160,100,.35)'; c.lineWidth = w * 0.55; c.beginPath(); c.moveTo(x0 + w * 0.5, y0); c.lineTo(x1 + w * 0.5, y1); c.stroke(); }
    const [tx, ty] = pts[seg];
    for (let k = 0; k < 10; k++) {
      const ang = -Math.PI / 2 + (k / 9 - 0.5) * 3.7 + (R() - 0.5) * 0.3, L = hh * (0.3 + R() * 0.12), droop = 0.45 + R() * 0.35;
      const ex = tx + Math.cos(ang) * L, ey = ty + Math.sin(ang) * L * 0.5 + L * droop * 0.65, mx = tx + Math.cos(ang) * L * 0.5, my = ty + Math.sin(ang) * L * 0.5 - L * 0.12;
      for (let i = 2; i < 22; i++) {
        const t = i / 22, u = 1 - t, bx = u * u * tx + 2 * u * t * mx + t * t * ex, by = u * u * ty + 2 * u * t * my + t * t * ey, l = L * 0.24 * Math.sin(t * Math.PI) + 3;
        for (const sd of [-1, 1]) { c.strokeStyle = col[(i + (sd > 0 ? 1 : 0)) % 2 ? 1 : 2]; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + sd * l * 0.4 + Math.cos(ang) * l * 0.25, by + l * 0.85); c.stroke(); }
      }
      c.strokeStyle = col[0]; c.lineWidth = 1.8; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    }
    c.fillStyle = '#2a1e10'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(tx + (k - 1) * 6, ty + 6 + (k % 2) * 3, 4.5, 0, 7); c.fill(); }
  }
  function fishBoat(c, x, base, s) { // রঙিন জেলে নৌকা, বালিতে তোলা
    c.save(); c.translate(x, base); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 0, 96, 7, 0, 0, 7); c.fill();
    c.fillStyle = '#4a3420'; c.fillRect(-6, -120, 4, 92); c.fillStyle = '#d8b080'; c.fillRect(-16, -108, 22, 9);
    const gr = c.createLinearGradient(0, -48, 0, 0); gr.addColorStop(0, '#2a6ab0'); gr.addColorStop(0.42, '#2a6ab0'); gr.addColorStop(0.44, '#f0c830'); gr.addColorStop(0.56, '#f0c830'); gr.addColorStop(0.58, '#c8302a'); gr.addColorStop(1, '#5a1a14');
    c.fillStyle = gr; c.beginPath(); c.moveTo(-92, -50); c.quadraticCurveTo(-72, 0, 0, 0); c.quadraticCurveTo(72, 0, 98, -56); c.lineTo(82, -42); c.quadraticCurveTo(0, -32, -78, -38); c.closePath(); c.fill();
    c.strokeStyle = '#f4ecd8'; c.lineWidth = 2; c.beginPath(); c.moveTo(-86, -42); c.quadraticCurveTo(0, -26, 90, -48); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(72, -32, 5, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(72, -32, 2.4, 0, 7); c.fill();
    c.restore();
  }
  function umbrella(c, x, base, col) { // সৈকতের ছাতা আর হেলান চেয়ার
    const cx = x + 6, cy = base - 94;
    c.strokeStyle = '#c8b898'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + 30, base); c.lineTo(x + 40, base - 22); c.lineTo(x + 78, base - 22); c.moveTo(x + 40, base - 22); c.lineTo(x + 30, base - 44); c.moveTo(x + 74, base - 22); c.lineTo(x + 80, base); c.stroke();
    c.strokeStyle = '#e8e0d0'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, base); c.lineTo(cx, cy); c.stroke();
    c.save(); c.beginPath(); c.moveTo(cx - 62, cy + 10); c.quadraticCurveTo(cx, cy - 42, cx + 62, cy + 10); c.closePath(); c.fillStyle = col; c.fill(); c.clip();
    c.fillStyle = '#f4efe4'; for (let k = -3; k < 3; k += 2) { c.beginPath(); c.moveTo(cx, cy - 34); c.lineTo(cx + k * 21, cy + 12); c.lineTo(cx + (k + 1) * 21, cy + 12); c.fill(); }
    const sh = c.createLinearGradient(cx - 62, 0, cx + 62, 0); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(255,190,140,.25)'); c.fillStyle = sh; c.fillRect(cx - 62, cy - 42, 124, 54); c.restore();
  }
  function stall(c, x, base, w, a, b, R) { // মেলার দোকান: ডোরাকাটা ছাউনি, ভেতরে আলো আর রঙিন জিনিস
    const hh = 70, roof = 26;
    c.fillStyle = '#2a1a14'; c.fillRect(x, base - hh, w, hh);
    const gr = c.createLinearGradient(0, base - hh, 0, base); gr.addColorStop(0, 'rgba(255,206,130,.6)'); gr.addColorStop(1, 'rgba(255,160,80,.12)'); c.fillStyle = gr; c.fillRect(x + 6, base - hh + 4, w - 12, hh - 20);
    for (let k = 0; k < 30; k++) { c.fillStyle = pick2(['#ff6a5a', '#ffd050', '#5ad0ff', '#a0ff7a', '#ff9ae0', '#ffffff'], R); c.beginPath(); c.arc(x + 10 + R() * (w - 20), base - hh + 14 + R() * (hh - 34), 2 + R() * 3, 0, 7); c.fill(); }
    c.fillStyle = '#6a3a1e'; c.fillRect(x, base - 18, w, 18); c.fillStyle = 'rgba(255,210,150,.3)'; c.fillRect(x, base - 18, w, 1.5);
    c.fillStyle = '#4a2a18'; c.fillRect(x - 2, base - hh, 4, hh); c.fillRect(x + w - 2, base - hh, 4, hh);
    for (let k = 0; k < w + 8; k += 16) { c.fillStyle = (k / 16) % 2 ? b : a; c.beginPath(); c.moveTo(x - 8 + k, base - hh - roof); c.lineTo(x + 8 + k, base - hh - roof); c.lineTo(x + 12 + k, base - hh + 4); c.lineTo(x - 4 + k, base - hh + 4); c.fill(); c.beginPath(); c.arc(x + 4 + k, base - hh + 4, 8, 0, Math.PI); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 8, base - hh - roof, w + 16, 4);
  }
  function balloons(c, x, y, R) {
    const cols = ['#ff4a4a', '#ffd23a', '#4ab4ff', '#7aff6a', '#ff7ae0', '#ffffff'];
    c.strokeStyle = 'rgba(230,230,230,.6)'; c.lineWidth = 0.7;
    for (let k = 0; k < 9; k++) {
      const bx = x + (R() - 0.5) * 34, by = y - 30 - R() * 34, col = pick2(cols, R); c.beginPath(); c.moveTo(x, y); c.lineTo(bx, by + 8); c.stroke();
      const gr = c.createRadialGradient(bx - 2.5, by - 3, 1, bx, by, 9); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, col); gr.addColorStop(1, shade(col, -0.4)); c.fillStyle = gr; c.beginPath(); c.ellipse(bx, by, 7, 8.5, 0, 0, 7); c.fill();
    }
  }
  function bunting(c, x0, x1, y, sag) { // রঙিন তেকোনা পতাকার মালা
    const cols = ['#e8402a', '#f4c020', '#2a8ad8', '#3ab05a', '#d050b0', '#f4ece0'];
    c.strokeStyle = 'rgba(30,20,20,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); c.stroke();
    for (let i = 1; i < 14; i++) { const u = i / 14, x = lerp(x0, x1, u), yy = y + 4 * sag * u * (1 - u); c.fillStyle = cols[i % cols.length]; c.beginPath(); c.moveTo(x - 7, yy); c.lineTo(x + 7, yy); c.lineTo(x, yy + 16); c.fill(); c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 7, yy); c.lineTo(x, yy + 16); c.fill(); }
  }
  function crowd(c, n, x0, x1, base, hmin, hmax, cols, R) { // দর্শকের ছায়ামূর্তি
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * (x1 - x0), hh = hmin + R() * (hmax - hmin), w = hh * 0.36, col = pick2(cols, R);
      c.fillStyle = col; c.beginPath(); c.moveTo(x - w * 0.62, base); c.quadraticCurveTo(x - w * 0.64, base - hh * 0.62, x, base - hh * 0.66); c.quadraticCurveTo(x + w * 0.64, base - hh * 0.62, x + w * 0.62, base); c.fill();
      c.fillStyle = shade(col, -0.3); c.beginPath(); c.ellipse(x, base - hh * 0.8, w * 0.3, w * 0.36, 0, 0, 7); c.fill();
    }
  }
  function skyline(c, h, wmin, wmax, hmin, hmax, col, win, R) { // শহরের দালান, জানালায় আলো
    let x = -20;
    while (x < LW) {
      const w = wmin + R() * (wmax - wmin), bh = hmin + R() * (hmax - hmin), top = h - bh;
      c.fillStyle = shade(col, (R() - 0.5) * 0.25); c.fillRect(x, top, w, bh);
      if (R() < 0.3) c.fillRect(x + w * 0.3, top - 14, w * 0.4, 15);
      if (R() < 0.3) c.fillRect(x + w * 0.55, top - 42, 2, 42);
      c.fillStyle = 'rgba(140,170,255,.08)'; c.fillRect(x, top, 1.5, bh);
      const ws = Math.max(4, w / 11);
      for (let wy = top + 8; wy < h - 6; wy += ws * 1.7) for (let wx = x + 4; wx < x + w - ws; wx += ws * 1.5) if (R() < win) { c.fillStyle = pick2(['rgba(255,214,130,.85)', 'rgba(255,240,200,.75)', 'rgba(150,210,255,.55)'], R); c.fillRect(wx, wy, ws * 0.7, ws * 0.9); }
      x += w + R() * 6;
    }
  }
  const NEON = [[230, 'CAFE', '#ff4aa0'], [720, 'NOODLES', '#4ae0ff'], [1180, 'HOTEL', '#ffd040'], [1590, 'OPEN 24/7', '#7aff6a']];
  function neonSign(c, x, y, text, col) {
    c.font = 'bold 20px Arial, sans-serif'; c.textAlign = 'center'; const w = c.measureText(text).width + 24;
    c.fillStyle = '#4a4c54'; c.fillRect(x - w / 2 + 8, y + 12, 3, 14); c.fillRect(x + w / 2 - 11, y + 12, 3, 14);
    c.fillStyle = '#07060c'; c.fillRect(x - w / 2, y - 18, w, 30); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.strokeRect(x - w / 2, y - 18, w, 30);
    c.save(); c.shadowColor = col; c.shadowBlur = 16; c.fillStyle = col; c.fillText(text, x, y + 4); c.shadowBlur = 4; c.fillStyle = '#ffffff'; c.globalAlpha = 0.65; c.fillText(text, x, y + 4); c.restore();
  }
  function tank(c, x, base, col) { // ছাদের পানির ট্যাংক
    c.strokeStyle = '#3a3c44'; c.lineWidth = 4; [-26, 26].forEach((dx) => { c.beginPath(); c.moveTo(x + dx, base); c.lineTo(x + dx * 0.8, base - 34); c.stroke(); });
    c.lineWidth = 2; c.beginPath(); c.moveTo(x - 25, base - 4); c.lineTo(x + 22, base - 30); c.moveTo(x + 25, base - 4); c.lineTo(x - 22, base - 30); c.stroke();
    c.fillStyle = '#2a2c34'; c.fillRect(x - 34, base - 38, 68, 5);
    const top = base - 130, gr = c.createLinearGradient(x - 32, 0, x + 32, 0); gr.addColorStop(0, shade(col, -0.5)); gr.addColorStop(0.35, col); gr.addColorStop(0.55, shade(col, 0.35)); gr.addColorStop(1, shade(col, -0.6));
    c.fillStyle = gr; c.fillRect(x - 32, top, 64, 92); c.beginPath(); c.ellipse(x, top + 92, 32, 6, 0, 0, Math.PI); c.fill();
    c.fillStyle = shade(col, 0.15); c.beginPath(); c.ellipse(x, top, 32, 7, 0, 0, 7); c.fill();
    c.fillStyle = shade(col, -0.3); c.beginPath(); c.ellipse(x, top - 3, 11, 3.5, 0, 0, 7); c.fill(); c.fillRect(x - 11, top - 3, 22, 3);
    for (let k = 1; k < 5; k++) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 32, top + k * 18, 64, 2); }
    c.strokeStyle = '#8a8c90'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 30, base - 48); c.lineTo(x + 46, base - 48); c.lineTo(x + 46, base); c.stroke();
  }
  function acUnit(c, x, base) {
    const w = 54, h = 40; let gr = c.createLinearGradient(0, base - h, 0, base); gr.addColorStop(0, '#b8bcc4'); gr.addColorStop(1, '#6a6e76'); c.fillStyle = gr; c.fillRect(x, base - h, w, h);
    c.fillStyle = '#2a2e36'; c.beginPath(); c.arc(x + 33, base - h / 2, 14, 0, 7); c.fill(); c.strokeStyle = '#8a9098'; c.lineWidth = 1; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + 33, base - h / 2, 4 + k * 3, 0, 7); c.stroke(); }
    for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 5, base - h + 6 + k * 5, 12, 1.5); }
    c.fillStyle = '#1a1c20'; c.fillRect(x + 4, base - 3, 6, 3); c.fillRect(x + w - 10, base - 3, 6, 3);
  }
  function dish(c, x, base) {
    c.strokeStyle = '#6a6e76'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, base); c.lineTo(x, base - 50); c.stroke();
    c.save(); c.translate(x - 4, base - 62); c.rotate(-0.5); const gr = c.createLinearGradient(-24, 0, 24, 0); gr.addColorStop(0, '#8a9098'); gr.addColorStop(1, '#dce0e6'); c.fillStyle = gr; c.beginPath(); c.ellipse(0, 0, 26, 10, 0, 0, 7); c.fill();
    c.strokeStyle = '#4a4e56'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -22); c.stroke(); c.restore();
  }
  function clothes(c, x0, x1, y, base, R) { // কাপড় শুকানোর দড়ি
    c.strokeStyle = '#4a4e56'; c.lineWidth = 3; [x0, x1].forEach((x) => { c.beginPath(); c.moveTo(x, base); c.lineTo(x, y - 4); c.stroke(); });
    c.strokeStyle = 'rgba(200,200,210,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + 14, x1, y); c.stroke();
    for (let x = x0 + 16; x < x1 - 24; x += 28 + R() * 10) {
      const u = (x - x0) / (x1 - x0), yy = y + 28 * u * (1 - u), w = 16 + R() * 8, hh = 22 + R() * 14, col = pick2(['#e8402a', '#f4c020', '#2a8ad8', '#f4ece0', '#3ab05a', '#d050b0'], R);
      c.fillStyle = shade(col, -0.35); c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.lineTo(x + w + 2, yy + hh); c.lineTo(x - 2, yy + hh); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 3, yy - 2, 2, 4); c.fillRect(x + w - 5, yy - 2, 2, 4);
    }
  }
  function parapet(c, top, bot) {
    const gr = c.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, '#4a4c56'); gr.addColorStop(1, '#202229'); c.fillStyle = gr; c.fillRect(0, top, LW, bot - top);
    c.fillStyle = '#62646e'; c.fillRect(0, top - 5, LW, 6); c.fillStyle = 'rgba(160,220,255,.3)'; c.fillRect(0, top - 5, LW, 1.2);
    for (let x = 0; x < LW; x += 120) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, top, 2, bot - top); }
  }
  const AURAS = ['#ff8c32', '#46dcff', '#78e65a', '#c86eff', '#ffe43c', '#ff3c5a'];

  let lastBg = null; // মেনু আর প্রথম পর্ব একই দৃশ্য: দ্বিতীয়বার বানাতে হয় না
  function buildLayers(kind) {
    if (lastBg && lastBg.kind === kind) return lastBg;
    const R = mulberry(kind.length * 977 + 13), q = RS();
    const layers = [];
    // blur: ছোট করে আবার বড় করলে ঝাপসা হয় — ক্যামেরার ফোকাসের বাইরে থাকার মতো
    const layer = (h, y, f, draw, blur, sway) => {
      const qq = blur ? q / Math.sqrt(blur) : q; let c = mk(Math.round(LW * qq), Math.round(h * qq)); const x = c.getContext('2d'); x.scale(qq, qq); draw(x, h);
      if (blur) { const b = mk(Math.round((LW * q) / blur), Math.round((h * q) / blur)), bx = b.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(c, 0, 0, b.width, b.height); c = b; }
      layers.push({ c, y, f, h, sway });
    };
    if (kind === 'river') {
      layer(140, 118, 0.1, (c, h) => {
        farForest(c, 98, 25, FL.duskFar, R, 5); haze(c, LW, h, '214,132,104', 0.42, 0.52);
        const c2 = mk(LW, h), x2 = c2.getContext('2d'); farForest(x2, 98, 17, FL.duskFar, R, 5); haze(x2, LW, h, '176,112,98', 0.16, 0.34); c.drawImage(c2, 0, 0);
      });
      layer(340, GY0 - 330, 0.85, (c, h) => {
        [[90, 300], [170, 190], [480, 255], [840, 315], [935, 170], [1210, 235], [1290, 285], [1590, 320], [1530, 180]].forEach(([x0, hh], i) => wrapDraw((xx) => mangrove(c, xx, h - 6, hh, FL.dusk, mulberry(i * 7 + 4), { trunk: 0.3, spread: 0.19, n: 17 }), x0 + R() * 30));
        [280, 350, 1000, 1060, 1420, 1770, 1830].forEach((x0, i) => { const hh = 70 + R() * 55; wrapDraw((xx) => golpata(c, xx, h - 2, hh, FL.dusk, mulberry(i + 60)), x0); });
        for (let i = 0; i < 26; i++) { const x0 = R() * LW, hh = 12 + R() * 26, s = (R() * 1e6) | 0; if (Math.abs(x0 - 720) < 80 || Math.abs(x0 - 1700) < 80) continue; wrapDraw((xx) => bush(c, xx, h - 1, 50 + hh * 1.6, hh, FL.dusk, mulberry(s), 9), x0, 90); }
        haze(c, LW, h, '196,96,66', 0.1, 0.05);
        [660, 1640].forEach((jx) => { // পুরনো কাঠের ঘাট
          for (let k = 0; k < 6; k++) { const px = jx + k * 23 + R() * 5, tp = 48 + R() * 16, gr = c.createLinearGradient(px, 0, px + 6, 0); gr.addColorStop(0, '#120c0a'); gr.addColorStop(0.7, '#38271c'); gr.addColorStop(1, '#a06c44'); c.fillStyle = gr; c.fillRect(px, h - tp, 5 + R() * 1.5, tp); c.fillStyle = 'rgba(10,14,8,.6)'; c.fillRect(px, h - 15, 6, 15); }
          for (let k = 0; k < 22; k++) { const yy = h - 47 + (R() - 0.5) * 2; c.fillStyle = shade('#5a4230', Math.round((R() - 0.6) * 10) / 20); c.fillRect(jx - 8 + k * 6.6, yy, 5.9, 4); c.fillStyle = 'rgba(255,190,130,.45)'; c.fillRect(jx - 8 + k * 6.6, yy, 5.9, 0.8); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(jx - 8 + k * 6.6, yy + 4, 5.9, 2.4); }
        });
      }, 0, 1);
      layer(70, H - 60, 1.25, (c, h) => { for (let i = 0; i < 30; i++) { const x0 = R() * LW, s = (R() * 1e6) | 0; wrapDraw((xx) => { spikes(c, xx, h, 5, FL.front, mulberry(s), 34); grass(c, xx + 30, h + 2, 26, 46, FL.front, mulberry(s + 1)); }, x0, 110); } }, 2.6);
    } else if (kind === 'jungle') {
      layer(330, 0, 0.12, (c, h) => {
        for (let i = 0; i < 26; i++) { const hh = 270 + R() * 90, s = i + 3; wrapDraw((xx) => mangrove(c, xx, 314, hh, FL.far, mulberry(s), { roots: false, depth: 3, n: 8, thick: 0.013, size: 17 }), (i / 26) * LW + R() * 50); }
        farForest(c, 322, 46, FL.far, R, 12); haze(c, LW, h, '198,216,170', 0.5, 0.74);
      }, 2.6);
      layer(340, 0, 0.42, (c, h) => {
        for (let i = 0; i < 13; i++) { const hh = 300 + R() * 90, s = i + 40; wrapDraw((xx) => mangrove(c, xx, 326, hh, FL.mid, mulberry(s), { depth: 3, n: 15, thick: 0.017, size: 17 }), (i / 13) * LW + R() * 90); }
        for (let i = 0; i < 12; i++) { const x0 = R() * LW, hh = 70 + R() * 60; wrapDraw((xx) => golpata(c, xx, 330, hh, FL.mid, mulberry(i + 20)), x0); }
        for (let i = 0; i < 26; i++) { const x0 = R() * LW, s = (R() * 1e6) | 0, hh = 24 + R() * 40; wrapDraw((xx) => bush(c, xx, 336, hh * 2, hh, FL.mid, mulberry(s), 12), x0, 100); }
        haze(c, LW, h, '168,194,140', 0.1, 0.48);
      }, 1.35);
      layer(420, GY0 - 410, 0.8, (c, h) => {
        for (let i = 0; i < 5; i++) { const hh = 420 + R() * 50, s = i + 90; wrapDraw((xx) => mangrove(c, xx, h - 6, hh, FL.near, mulberry(s), { trunk: 0.4, spread: 0.19, n: 17, thick: 0.022, size: 17 }), 150 + i * 390 + R() * 90); }
        for (let i = 0; i < 9; i++) { const x0 = 40 + i * 215 + R() * 110, hh = 75 + R() * 75; wrapDraw((xx) => golpata(c, xx, h - 1, hh, FL.near, mulberry(i + 120)), x0); }
        for (let i = 0; i < 34; i++) { const x0 = R() * LW, s = (R() * 1e6) | 0, hh = 12 + R() * 34; wrapDraw((xx) => bush(c, xx, h, 40 + hh * 1.7, hh, FL.near, mulberry(s), 10), x0, 100); }
        for (let i = 0; i < 12; i++) { const x0 = R() * LW, l = 130 + R() * 150; c.strokeStyle = '#141a0e'; c.lineWidth = 1 + R(); c.beginPath(); c.moveTo(x0, 0); c.bezierCurveTo(x0 + 16, l * 0.4, x0 - 14, l * 0.7, x0 + 5, l); c.stroke(); for (let k = 0; k < 9; k++) foliage(c, FL.near, x0 + (R() - 0.5) * 8, l * (0.35 + k * 0.07), 5, 7, 3, 9, R); } // লতা
      }, 0, 1);
      layer(110, H - 98, 1.3, (c, h) => { for (let i = 0; i < 13; i++) { const x0 = (i / 13) * LW + R() * 90, hh = 66 + R() * 46; wrapDraw((xx) => golpata(c, xx, h + 18, hh, FL.front, mulberry(i + 200)), x0); } }, 3);
    } else if (kind === 'boat') {
      layer(120, 150, 0.08, (c, h) => { farForest(c, 54, 22, FL.noon, R, 5); haze(c, LW, h, '188,208,216', 0.55, 0.66); const c2 = mk(LW, h), x2 = c2.getContext('2d'); farForest(x2, 54, 14, FL.noon, R, 5); haze(x2, LW, h, '160,186,192', 0.26, 0.4); c.drawImage(c2, 0, 0); });
      layer(GY0 - 74, 74, 1, (c, h) => {
        [320, 1240].forEach((cx) => { // কেবিন
          let gr = c.createLinearGradient(0, h - 150, 0, h - 24); gr.addColorStop(0, '#3f7f9c'); gr.addColorStop(1, '#1e465a'); c.fillStyle = gr; c.fillRect(cx, h - 150, 260, 128);
          for (let k = 0; k < 13; k++) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(cx + k * 20, h - 150, 1.4, 128); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(cx + k * 20 + 1.6, h - 150, 1.2, 128); }
          for (let k = 0; k < 4; k++) { const wx = cx + 18 + k * 60; c.fillStyle = '#cdbb8c'; c.fillRect(wx - 4, h - 132, 44, 48); gr = c.createLinearGradient(wx, h - 128, wx + 36, h - 88); gr.addColorStop(0, '#a8c4cc'); gr.addColorStop(0.35, '#3a5662'); gr.addColorStop(0.5, '#7e9ca6'); gr.addColorStop(0.6, '#1c323c'); gr.addColorStop(1, '#0e1e26'); c.fillStyle = gr; c.fillRect(wx, h - 128, 36, 40); c.fillStyle = '#cdbb8c'; c.fillRect(wx + 16.5, h - 128, 3, 40); }
          gr = c.createLinearGradient(0, h - 166, 0, h - 148); gr.addColorStop(0, '#f0e2b4'); gr.addColorStop(1, '#8a7c58'); c.fillStyle = gr; c.fillRect(cx - 12, h - 164, 284, 14); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(cx, h - 150, 260, 9);
          c.fillStyle = '#a8322a'; c.fillRect(cx, h - 50, 260, 7);
        });
        c.strokeStyle = '#2c2016'; c.lineWidth = 2; [120, 900, 1700].forEach((mx) => { const gr = c.createLinearGradient(mx, 0, mx + 11, 0); gr.addColorStop(0, '#3e2814'); gr.addColorStop(0.7, '#a07a4c'); gr.addColorStop(1, '#5e4024'); c.fillStyle = gr; c.fillRect(mx, 0, 11, h); c.beginPath(); c.moveTo(mx + 6, 6); c.quadraticCurveTo(mx + 90, h * 0.55, mx + 150, h - 62); c.stroke(); });
        for (let x = 0; x < LW; x += 60) { const gr = c.createLinearGradient(x, 0, x + 7, 0); gr.addColorStop(0, '#3c2614'); gr.addColorStop(0.7, '#94704a'); gr.addColorStop(1, '#5a3a22'); c.fillStyle = gr; c.fillRect(x, h - 66, 7, 44); }
        [h - 62, h - 44].forEach((y) => { const gr = c.createLinearGradient(0, y - 3, 0, y + 3); gr.addColorStop(0, '#e0c89a'); gr.addColorStop(1, '#6a4e30'); c.fillStyle = gr; c.fillRect(0, y - 2.5, LW, 5); });
        let gr = c.createLinearGradient(0, h - 26, 0, h); gr.addColorStop(0, '#94382c'); gr.addColorStop(1, '#3e140e'); c.fillStyle = gr; c.fillRect(0, h - 26, LW, 26); c.fillStyle = '#d8c694'; c.fillRect(0, h - 27, LW, 4);
        [700, 1020, 1840].forEach((rx) => { c.lineWidth = 8; c.strokeStyle = '#d0602a'; c.beginPath(); c.arc(rx, h - 48, 14, 0, 7); c.stroke(); c.strokeStyle = '#efe9da'; c.setLineDash([11, 11]); c.beginPath(); c.arc(rx, h - 48, 14, 0, 7); c.stroke(); c.setLineDash([]); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 2; c.beginPath(); c.arc(rx, h - 47, 11, 0.2, 2.9); c.stroke(); c.beginPath(); c.arc(rx, h - 47, 18, 0.2, 2.9); c.stroke(); });
        weather(c, LW, h, 0.8);
      });
    } else if (kind === 'ware') {
      layer(GY0 - 10, 0, 0.9, (c, h) => {
        // ইটের দেয়াল: প্রতিটা ইটের রং আলাদা, খসে পড়া পলেস্তারা, নিচে স্যাঁতসেঁতে দাগ
        { const ww = LW, im = c.createImageData(ww, h), D = im.data, Hh = new Float32Array(ww * h), C = new Float32Array(ww * h * 3);
          for (let y = 0; y < h; y++) for (let x = 0; x < ww; x++) {
            const k = y * ww + x, u = x / ww, n = fbm(N1, u * 60, y / 32, 60, 3), fine = N2(u * 640, y / 3, 640), row = Math.floor(y / 11), bx = (x + (row % 2) * 15) / 30, id = Math.floor(bx), e = Math.min((bx - id) * 30, (1 - bx + id) * 30, y - row * 11, (row + 1) * 11 - y) + (n - 0.5) * 1.8;
            const t = N1.at(id % 64, row), b = sstep(0.5, 1.5, e), pl = sstep(0.55, 0.57, fbm(N2, u * 11, y / 170 + 3, 11, 5) + (n - 0.5) * 0.05), damp = sstep(0.35, 1, y / h + (fbm(N2, u * 22, y / 190 + 60, 22, 4) - 0.5) * 0.9), v = 0.62 + n * 0.45 + fine * 0.22;
            const br = [lerp(74, 128, t), lerp(40, 62, t), lerp(31, 44, t)], mo = [82, 74, 66], ps = [142, 128, 106];
            Hh[k] = lerp(b * 0.8 + fine * 0.3, 1.5 + n * 0.5, pl);
            for (let ch = 0; ch < 3; ch++) C[k * 3 + ch] = lerp(lerp(mo[ch], br[ch], b), ps[ch], pl) * v * lerp(1, [0.42, 0.46, 0.4][ch], damp);
          }
          for (let y = 0; y < h; y++) for (let x = 0; x < ww; x++) { const k = y * ww + x, l = clamp(1 + (Hh[k] - (y ? Hh[k - ww] : Hh[k])) * 0.55 + (Hh[k] - (x ? Hh[k - 1] : Hh[k])) * 0.2, 0.35, 1.6); for (let ch = 0; ch < 3; ch++) D[k * 4 + ch] = C[k * 3 + ch] * l; D[k * 4 + 3] = 255; }
          const m = mk(ww, h); m.getContext('2d').putImageData(im, 0, 0); c.drawImage(m, 0, 0); }
        c.fillStyle = '#0c0807'; c.fillRect(0, 0, LW, 58);
        for (let x = 0; x < LW; x += 24) { c.fillStyle = x % 48 ? '#1a1412' : '#221a17'; c.fillRect(x, 0, 22, 44); }
        for (let x = 0; x < LW; x += 240) { let gr = c.createLinearGradient(x, 0, x + 18, 0); gr.addColorStop(0, '#120d0a'); gr.addColorStop(0.4, '#54453a'); gr.addColorStop(1, '#1c1410'); c.fillStyle = gr; c.fillRect(x, 0, 18, h); gr = c.createLinearGradient(0, 44, 0, 60); gr.addColorStop(0, '#5e4c3e'); gr.addColorStop(1, '#1a120e'); c.fillStyle = gr; c.fillRect(0 + x - 111, 46, 240, 13); }
        [170, 1080].forEach((wx) => { c.fillStyle = '#1a1310'; c.fillRect(wx - 6, 84, 132, 82); const gr = c.createLinearGradient(wx, 90, wx + 40, 160); gr.addColorStop(0, '#a8c0d0'); gr.addColorStop(0.5, '#5a7488'); gr.addColorStop(1, '#2c3e4c'); c.fillStyle = gr; c.fillRect(wx, 90, 120, 70); c.fillStyle = '#1a1310'; [30, 60, 90].forEach((d) => c.fillRect(wx + d - 1.5, 90, 3, 70)); c.fillRect(wx, 123, 120, 3); });
        const crate = (x, y, s) => { for (let k = 0; k < 5; k++) { const yy = y + (k * s) / 5; c.fillStyle = shade('#94703f', Math.round((R() - 0.6) * 10) / 25); c.fillRect(x, yy, s, s / 5 - 1); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x, yy + s / 5 - 1.2, s, 1.2); }
          c.fillStyle = '#6e4f2a'; c.fillRect(x, y, 7, s); c.fillRect(x + s - 7, y, 7, s); c.fillStyle = 'rgba(255,230,180,.2)'; c.fillRect(x, y, s, 2); c.fillRect(x + s - 7, y, 1.2, s); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 7, y, 2, s); };
        [[640, 0], [702, 0], [668, 1], [1260, 0], [1322, 0], [1720, 0]].forEach(([x, row]) => crate(x, h - 66 - row * 60, 60));
        weather(c, LW, h, 0.8);
        const cage = (x, w, animal) => {
          const y0 = h - 126, gr = c.createLinearGradient(0, y0, 0, h - 8); gr.addColorStop(0, 'rgba(0,0,0,.8)'); gr.addColorStop(1, 'rgba(10,6,4,.55)'); c.fillStyle = gr; c.fillRect(x, y0, w, 118);
          c.fillStyle = '#8a7640'; for (let k = 0; k < 70; k++) { c.globalAlpha = 0.6; c.fillRect(x + R() * (w - 12), h - 16 + R() * 7, 11, 1); } c.globalAlpha = 1;
          { // প্রাণী: আলাদা ক্যানভাসে এঁকে তার ওপর লোম আর খাঁচার ছায়া
            const m = mk(w * 2, 236), a = m.getContext('2d'); a.scale(2, 2); if (animal === 'deer') drawDeer(a, w / 2 - 8, 116, 0.86); else drawTiger(a, w / 2, 114, 1.15);
            a.globalCompositeOperation = 'source-atop'; a.lineCap = 'round';
            for (let k = 0; k < 5200; k++) { const fx = R() * w, fy = R() * 118, d = 0.25 + (R() - 0.5) * 0.9 + (fx > w * 0.72 ? 0.9 : 0), l = 1.6 + R() * 2.6; a.strokeStyle = R() < 0.55 ? 'rgba(20,8,2,.26)' : 'rgba(255,226,180,.17)'; a.lineWidth = 0.35 + R() * 0.3; a.beginPath(); a.moveTo(fx, fy); a.lineTo(fx - Math.cos(d) * l, fy + Math.sin(d) * l); a.stroke(); }
            const s2 = a.createLinearGradient(0, 40, 0, 118); s2.addColorStop(0, 'rgba(30,14,4,.2)'); s2.addColorStop(0.5, 'rgba(14,8,4,.42)'); s2.addColorStop(1, 'rgba(6,4,2,.74)'); a.fillStyle = s2; a.fillRect(0, 0, w, 118);
            c.drawImage(m, x, h - 126, w, 118);
          }
          for (let bx = x; bx <= x + w; bx += 13) { const b = c.createLinearGradient(bx, 0, bx + 3.6, 0); b.addColorStop(0, '#2c2e30'); b.addColorStop(0.5, '#b4babd'); b.addColorStop(1, '#44484a'); c.fillStyle = b; c.fillRect(bx, y0, 3.4, 118); }
          [y0 - 2, y0 + 56, h - 12].forEach((yy) => { const b = c.createLinearGradient(0, yy, 0, yy + 6); b.addColorStop(0, '#aab0b2'); b.addColorStop(1, '#2a2c2e'); c.fillStyle = b; c.fillRect(x - 2, yy, w + 7, yy === y0 + 56 ? 4 : 6); });
        };
        [[400, 0], [462, 0], [430, 1], [980, 0], [1042, 0], [1011, 1], [1500, 0]].forEach(([x, row]) => crate(x, h - 66 - row * 60, 60));
        const sh = c.createLinearGradient(0, h - 30, 0, h); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = sh; c.fillRect(0, h - 30, LW, 30);
      });
    } else if (kind === 'dojo') {
      layer(GY0 - 10, 0, 0.9, (c, h) => {
        // কাঠের দেয়াল: খাড়া তক্তা, আঁশের দাগ
        let gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1c0f08'); gr.addColorStop(0.55, '#3c2213'); gr.addColorStop(1, '#25150b'); c.fillStyle = gr; c.fillRect(0, 0, LW, h);
        for (let x = 0; x < LW; x += 22) {
          c.fillStyle = `rgba(0,0,0,${0.18 + R() * 0.14})`; c.fillRect(x, 0, 1.4, h); c.fillStyle = 'rgba(255,200,140,.05)'; c.fillRect(x + 1.6, 0, 1, h);
          for (let k = 0; k < 6; k++) { const yy = R() * h, x0 = x + 4 + R() * 14; c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x0, yy); c.quadraticCurveTo(x + 11, yy + 20, x0 + (R() - 0.5) * 6, yy + 40 + R() * 40); c.stroke(); }
        }
        // কাগজের জানালা, বাইরের চাঁদের আলোয় বাঁশঝাড়ের ছায়া
        [140, 620, 1100, 1580].forEach((wx) => {
          const wy = 66, ww = 200, wh = 136;
          c.fillStyle = '#120904'; c.fillRect(wx - 9, wy - 9, ww + 18, wh + 18);
          const pg = c.createLinearGradient(0, wy, 0, wy + wh); pg.addColorStop(0, '#f6e6c0'); pg.addColorStop(1, '#d6ae74'); c.fillStyle = pg; c.fillRect(wx, wy, ww, wh);
          c.fillStyle = 'rgba(70,46,22,.22)';
          for (let k = 0; k < 3; k++) { const bx = wx + 26 + k * 62 + R() * 20; c.fillRect(bx, wy, 4, wh); for (let q = 0; q < 6; q++) { c.beginPath(); c.ellipse(bx + 12 * (q % 2 ? -1 : 1), wy + 14 + q * 21, 13, 3, q % 2 ? 0.5 : -0.5, 0, 7); c.fill(); } }
          c.fillStyle = '#2a1608'; for (let k = 1; k < 5; k++) c.fillRect(wx + (ww * k) / 5 - 1.5, wy, 3, wh); for (let k = 1; k < 4; k++) c.fillRect(wx, wy + (wh * k) / 4 - 1.5, ww, 3);
          const sh = c.createLinearGradient(0, wy, 0, wy + 30); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sh; c.fillRect(wx, wy, ww, 30);
        });
        // লাল খুঁটি
        for (let x = 60; x < LW; x += 480) {
          const g2 = c.createLinearGradient(x, 0, x + 36, 0); g2.addColorStop(0, '#3a0a06'); g2.addColorStop(0.35, '#a8281a'); g2.addColorStop(0.6, '#d0503a'); g2.addColorStop(1, '#4a0e08');
          c.fillStyle = g2; c.fillRect(x, 0, 36, h); c.fillStyle = '#c99a3a'; c.fillRect(x - 4, h - 24, 44, 8); c.fillRect(x - 4, 26, 44, 6);
        }
        // ঝোলানো পতাকা, মাঝে সোনালি চিহ্ন
        [380, 860, 1340, 1820].forEach((bx) => {
          const bw = 54, bh = 150; c.fillStyle = '#c99a3a'; c.fillRect(bx - 6, 30, bw + 12, 6);
          const bgr = c.createLinearGradient(bx, 0, bx + bw, 0); bgr.addColorStop(0, '#5a0c08'); bgr.addColorStop(0.5, '#a42018'); bgr.addColorStop(1, '#5a0c08'); c.fillStyle = bgr;
          c.beginPath(); c.moveTo(bx, 36); c.lineTo(bx + bw, 36); c.lineTo(bx + bw, 36 + bh); c.lineTo(bx + bw / 2, 36 + bh - 14); c.lineTo(bx, 36 + bh); c.fill();
          c.strokeStyle = '#e8c060'; c.lineWidth = 3; c.beginPath(); c.arc(bx + bw / 2, 92, 15, 0, 7); c.stroke();
          c.fillStyle = '#e8c060'; c.beginPath(); c.moveTo(bx + bw / 2, 80); c.lineTo(bx + bw / 2 + 7, 92); c.lineTo(bx + bw / 2, 104); c.lineTo(bx + bw / 2 - 7, 92); c.fill();
          for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(232,192,96,.8)'; c.fillRect(bx + 12, 124 + k * 12, bw - 24, 3); }
        });
        // লাঠি রাখার তাক
        [250, 1230].forEach((rx) => {
          c.fillStyle = '#2a1608'; c.fillRect(rx, h - 150, 90, 8); c.fillRect(rx, h - 40, 90, 8);
          for (let k = 0; k < 5; k++) { const g3 = c.createLinearGradient(rx + 8 + k * 17, 0, rx + 13 + k * 17, 0); g3.addColorStop(0, '#5a3a1a'); g3.addColorStop(0.5, '#c8945a'); g3.addColorStop(1, '#4a2e12'); c.fillStyle = g3; c.fillRect(rx + 8 + k * 17, h - 196 + (k % 2) * 8, 5, 170); }
        });
        c.fillStyle = '#100804'; c.fillRect(0, 0, LW, 26);
        for (let x = 0; x < LW; x += 160) { c.fillStyle = '#1e1008'; c.fillRect(x, 0, 14, 30); }
        c.fillStyle = '#140a04'; c.fillRect(0, h - 14, LW, 14); c.fillStyle = 'rgba(255,190,120,.12)'; c.fillRect(0, h - 14, LW, 1.5);
        weather(c, LW, h, 0.5);
      });
    } else if (kind === 'temple') {
      layer(240, 30, 0.04, (c, h) => {
        ridge(c, 170, 140, 4, 3, '#a8bcd6', 'rgba(255,255,255,.6)'); haze(c, LW, h, '222,232,244', 0.25, 0.5);
        ridge(c, 215, 100, 7, 9, '#86a0c0', 'rgba(255,250,240,.45)'); haze(c, LW, h, '206,220,236', 0.04, 0.3);
      }, 1.4);
      layer(170, 160, 0.16, (c, h) => {
        ridge(c, 128, 62, 9, 21, '#5e7e70', 'rgba(255,250,230,.35)');
        farForest(c, 160, 30, FL.far, R, 8);
        [[420, 0.9], [1320, 0.75]].forEach(([x0, s2]) => pagoda(c, x0, ridgeY(128, 62, 9, 21, x0) + 4, s2, '#41594f'));
        haze(c, LW, h, '196,214,226', 0.2, 0.4);
      }, 1.2);
      layer(310, GY0 - 300, 0.85, (c, h) => {
        const B = h - 26;
        [[60, 250], [770, 230], [1030, 260], [1710, 240]].forEach(([x0, hh], i) => wrapDraw((xx) => mangrove(c, xx, B - 30, hh, FL.temple, mulberry(i * 11 + 3), { roots: false, depth: 3, n: 16, trunk: 0.42, spread: 0.18, thick: 0.02 }), x0));
        [[570, 200], [1510, 215]].forEach(([x0, hh], i) => wrapDraw((xx) => mangrove(c, xx, B - 30, hh, FL.blossom, mulberry(i * 17 + 40), { roots: false, depth: 4, n: 18, trunk: 0.36, spread: 0.2 }), x0));
        templeHall(c, 200, B - 34, 300, 120); templeHall(c, 1150, B - 34, 300, 120);
        rail(c, B - 40, 40, '#958d7f');
        [130, 530, 890, 1080, 1490, 1850].forEach((x0) => stoneLantern(c, x0, B, 0.85));
      });
      layer(80, H - 66, 1.3, (c, h) => { [40, 420, 980, 1380, 1760].forEach((x0, i) => wrapDraw((xx) => bush(c, xx, h + 12, 120, 60, FL.blossom, mulberry(i + 70), 12), x0, 120)); }, 2.6);
    } else if (kind === 'bamboo') {
      layer(330, 0, 0.1, (c, h) => {
        for (let i = 0; i < 64; i++) { const sd = (R() * 1e6) | 0, w = 4 + R() * 3; wrapDraw((xx) => bambooStalk(c, xx, h, -40, w, FL.bamFar, mulberry(sd), 0.5), R() * LW, 60); }
        haze(c, LW, h, '216,232,204', 0.5, 0.66);
      }, 2.4);
      layer(340, 0, 0.36, (c, h) => {
        for (let i = 0; i < 36; i++) { const sd = (R() * 1e6) | 0, w = 7 + R() * 4; wrapDraw((xx) => bambooStalk(c, xx, h - 4, -40, w, FL.bam, mulberry(sd), 0.6), R() * LW, 60); }
        for (let i = 0; i < 24; i++) { const x0 = R() * LW, sd = (R() * 1e6) | 0, hh = 20 + R() * 34; wrapDraw((xx) => bush(c, xx, h - 2, hh * 2, hh, FL.mid, mulberry(sd), 11), x0, 100); }
        haze(c, LW, h, '186,212,166', 0.22, 0.44);
      }, 1.35);
      layer(GY0 + 12, 0, 0.8, (c, h) => {
        const B = h - 26;
        for (let i = 0; i < 26; i++) { const x0 = R() * LW, sd = (R() * 1e6) | 0, hh = 14 + R() * 30; wrapDraw((xx) => bush(c, xx, B + 4, 50 + hh * 1.6, hh, FL.near, mulberry(sd), 10), x0, 100); }
        for (let i = 0; i < 15; i++) { const sd = (R() * 1e6) | 0, x0 = (i / 15) * LW + R() * 70, w = 13 + R() * 7; wrapDraw((xx) => bambooStalk(c, xx, B + 6, -60, w, FL.bam, mulberry(sd), 0.75), x0, 80); }
      }, 0, 1);
      layer(110, H - 98, 1.3, (c, h) => { for (let i = 0; i < 34; i++) { const sd = (R() * 1e6) | 0, x0 = R() * LW; wrapDraw((xx) => grass(c, xx, h + 2, 22, 58, FL.front, mulberry(sd)), x0, 80); } }, 2.8);
    } else if (kind === 'beach') {
      layer(140, 118, 0.06, (c, h) => {
        [[300, 260, 34], [1100, 380, 54], [1640, 200, 26]].forEach(([cx, w, hh]) => { c.fillStyle = '#5a3e5a'; c.beginPath(); c.moveTo(cx - w, 99); for (let k = 0; k <= 48; k++) { const t = k / 48; c.lineTo(cx - w + t * w * 2, 99 - hh * Math.pow(Math.sin(t * Math.PI), 0.7) * (0.8 + 0.3 * fbm(N1, t * 6, cx, 64, 3))); } c.fill(); });
        haze(c, LW, h, '230,140,110', 0.3, 0.46);
      });
      layer(260, GY0 - 250, 0.85, (c, h) => {
        const B = h - 30, col = ['#100c0a', '#201a12', '#3a3420'];
        let gr = c.createLinearGradient(0, B - 14, 0, h); gr.addColorStop(0, '#b88a5e'); gr.addColorStop(0.3, '#d8a874'); gr.addColorStop(1, '#a07048'); c.fillStyle = gr;
        c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= LW; x += 16) c.lineTo(x, B - 10 + Math.sin((x / LW) * 6.2832 * 9) * 2 + Math.sin((x / LW) * 6.2832 * 23) * 1.2); c.lineTo(LW, h); c.fill();
        c.fillStyle = 'rgba(255,220,180,.35)'; for (let x = 0; x <= LW; x += 16) c.fillRect(x, B - 10 + Math.sin((x / LW) * 6.2832 * 9) * 2 + Math.sin((x / LW) * 6.2832 * 23) * 1.2, 16, 1.2);
        [[300, '#d8402a'], [700, '#2a7ac8'], [1240, '#e8b020'], [1620, '#28a070']].forEach(([x0, cc]) => umbrella(c, x0, B, cc));
        fishBoat(c, 1010, B + 2, 0.95);
        [[80, 230], [520, 260], [880, 205], [1420, 250], [1800, 215]].forEach(([x0, hh], i) => wrapDraw((xx) => palm(c, xx, B, hh, mulberry(i * 13 + 5), col), x0));
      });
      layer(80, H - 70, 1.3, (c, h) => { for (let i = 0; i < 26; i++) { const sd = (R() * 1e6) | 0, x0 = R() * LW; wrapDraw((xx) => grass(c, xx, h + 4, 22, 56, FL.front, mulberry(sd)), x0, 80); } }, 2.8);
    } else if (kind === 'fair') {
      layer(120, 150, 0.06, (c, h) => { farForest(c, 118, 40, FL.duskFar, R, 8); haze(c, LW, h, '110,64,126', 0.4, 0.55); });
      layer(170, GY0 - 168, 0.4, (c, h) => {
        const B = h - 22, cols = [['#d8302a', '#f4ece0'], ['#2a6ac8', '#f4ece0'], ['#e8b020', '#2a8a4a'], ['#a03ab0', '#f4d040'], ['#e86a20', '#f4ece0']];
        for (let i = 0; i < 9; i++) { const x0 = 30 + i * 212 + R() * 20, w = 140 + R() * 30, [a, b] = cols[i % cols.length]; stall(c, x0, B, w, a, b, R); if (i % 3 === 1) balloons(c, x0 + w + 18, B - 40, R); }
        crowd(c, 150, 0, LW, B + 4, 40, 58, ['#1c1028', '#24142e', '#2a1630', '#1a1426'], R);
        haze(c, LW, h, '80,40,100', 0.08, 0.18);
      }, 1.2);
      layer(220, GY0 - 194, 0.9, (c, h) => {
        const B = h - 30;
        for (let k = 0; k < 6; k++) {
          const px = 160 + k * 320, gr = c.createLinearGradient(px - 4, 0, px + 4, 0); gr.addColorStop(0, '#5a3a1a'); gr.addColorStop(0.5, '#d8a868'); gr.addColorStop(1, '#6a4420');
          c.fillStyle = gr; c.fillRect(px - 4, 36, 8, B - 36); for (let y = 62; y < B; y += 34) { c.fillStyle = 'rgba(40,20,8,.6)'; c.fillRect(px - 4.5, y, 9, 2); }
          wrapDraw((xx) => bunting(c, xx, xx + 320, 70, 16), px, 340);
        }
        c.fillStyle = '#3a2010'; c.fillRect(0, B - 12, LW, 12); c.fillStyle = 'rgba(255,200,140,.3)'; c.fillRect(0, B - 12, LW, 1.5);
      });
      layer(80, H - 58, 1.35, (c, h) => crowd(c, 34, 0, LW, h + 34, 74, 96, ['#0c0612', '#120a18', '#0a0810'], R), 2.2);
    } else if (kind === 'roof') {
      layer(200, GY0 - 220, 0.06, (c, h) => { skyline(c, h, 30, 80, 60, 170, '#161c38', 0.16, R); haze(c, LW, h, '50,46,100', 0.02, 0.42); }, 1.5);
      layer(260, GY0 - 250, 0.25, (c, h) => {
        skyline(c, h, 70, 150, 170, 250, '#0d1024', 0.22, R);
        NEON.forEach(([x0, txt, col]) => neonSign(c, x0, h - 150, txt, col));
        haze(c, LW, h, '40,30,80', 0, 0.3);
      }, 1.1);
      layer(200, GY0 - 190, 0.85, (c, h) => {
        const B = h - 26;
        tank(c, 260, B - 14, '#2a2c34'); tank(c, 1300, B - 14, '#2a5aa8'); dish(c, 960, B - 30);
        c.strokeStyle = '#5a5e66'; c.lineWidth = 2; [[620, 150], [1700, 130]].forEach(([x0, hh]) => { c.beginPath(); c.moveTo(x0, B); c.lineTo(x0, B - hh); for (let k = 0; k < 4; k++) { c.moveTo(x0 - 22 + k * 3, B - hh + 10 + k * 12); c.lineTo(x0 + 22 - k * 3, B - hh + 10 + k * 12); } c.stroke(); });
        parapet(c, B - 40, B);
        clothes(c, 1460, 1680, B - 96, B, R);
        [[420, 0], [476, 0], [1090, 0], [1830, 0]].forEach(([x0]) => acUnit(c, x0, B));
        weather(c, LW, h, 0.45);
      });
    } else if (kind === 'arena') {
      layer(GY0 - 6, 0, 0.5, (c, h) => {
        let gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#05030a'); gr.addColorStop(1, '#1a0e1c'); c.fillStyle = gr; c.fillRect(0, 0, LW, h);
        for (let r = 0; r < 5; r++) {
          const y = 96 + r * 38; c.fillStyle = shade('#1c1224', r * 0.06); c.fillRect(0, y, LW, 38); c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(0, y, LW, 1.5);
          crowd(c, 150, -10, LW + 10, y + 36, 26 + r * 2, 34 + r * 2, ['#2a1a2a', '#3a1e24', '#1e2238', '#2e2a1a', '#38202e', '#1c2a26', '#40242a'], R);
        }
        // ঝোলানো পতাকা: প্রতিটা লড়াকুর রঙে
        for (let i = 0; i < 12; i++) {
          const bx = 40 + i * 160, col = AURAS[i % 6]; gr = c.createLinearGradient(bx, 0, bx + 46, 0); gr.addColorStop(0, shade(col, -0.55)); gr.addColorStop(0.5, shade(col, -0.2)); gr.addColorStop(1, shade(col, -0.55));
          c.fillStyle = gr; c.beginPath(); c.moveTo(bx, 24); c.lineTo(bx + 46, 24); c.lineTo(bx + 46, 84); c.lineTo(bx + 23, 74); c.lineTo(bx, 84); c.fill();
          c.strokeStyle = shade(col, 0.3); c.lineWidth = 2; c.beginPath(); c.arc(bx + 23, 48, 10, 0, 7); c.stroke();
        }
        // আলোর কাঠামো
        c.strokeStyle = '#2a2632'; c.lineWidth = 2; c.strokeRect(-2, 6, LW + 4, 12); for (let x = 0; x < LW; x += 20) { c.beginPath(); c.moveTo(x, 6); c.lineTo(x + 10, 18); c.lineTo(x + 20, 6); c.stroke(); }
        // সামনের বিজ্ঞাপন বোর্ড
        c.fillStyle = '#2a2430'; c.fillRect(0, h - 66, LW, 6);
        for (let i = 0; i < 8; i++) {
          const bx = i * 240, col = AURAS[i % 6]; gr = c.createLinearGradient(0, h - 58, 0, h - 10); gr.addColorStop(0, shade(col, -0.45)); gr.addColorStop(1, shade(col, -0.75)); c.fillStyle = gr; c.fillRect(bx + 4, h - 58, 232, 48);
          c.font = 'bold 22px Arial, sans-serif'; c.textAlign = 'center'; c.fillStyle = shade(col, 0.1); c.fillText(i % 2 ? 'COMBO KINGS' : 'KUNG FU CUP', bx + 120, h - 26);
        }
        c.fillStyle = '#0a0610'; c.fillRect(0, h - 10, LW, 10);
      });
    } else if (kind === 'drive') {
      layer(180, 140, 0.08, (c, h) => { farForest(c, 178, 78, FL.goldFar, R, 11); haze(c, LW, h, '236,152,96', 0.5, 0.66); }, 1.6);
      layer(280, 44, 0.35, (c, h) => { for (let i = 0; i < 17; i++) { const hh = 175 + R() * 80, s = i + 200; wrapDraw((xx) => mangrove(c, xx, h - 8, hh, FL.goldFar, mulberry(s), { roots: false, depth: 3, n: 13, trunk: 0.34, spread: 0.2 }), (i / 17) * LW + R() * 60); } for (let i = 0; i < 40; i++) { const x0 = R() * LW, s = (R() * 1e6) | 0, hh = 20 + R() * 34; wrapDraw((xx) => bush(c, xx, h, hh * 2.2, hh, FL.goldFar, mulberry(s), 11), x0, 100); } haze(c, LW, h, '240,160,100', 0.12, 0.42); }, 1.6);
      layer(340, GY0 - 330, 0.7, (c, h) => { for (let i = 0; i < 7; i++) { const hh = 250 + R() * 90, s = i + 300; wrapDraw((xx) => mangrove(c, xx, h - 4, hh, FL.gold, mulberry(s), { roots: false, trunk: 0.34, spread: 0.19 }), 100 + i * 270 + R() * 90); wrapDraw((xx) => golpata(c, xx, h - 1, 60 + ((s * 37) % 40), FL.gold, mulberry(s + 30)), 230 + i * 270); }
        for (let i = 0; i < 40; i++) { const x0 = R() * LW, s = (R() * 1e6) | 0, hh = 12 + R() * 32; wrapDraw((xx) => bush(c, xx, h, 40 + hh * 1.7, hh, FL.gold, mulberry(s), 10), x0, 100); } }, 0, 1);
      layer(80, H - 70, 1.3, (c, h) => { for (let i = 0; i < 80; i++) { const s = R() * 1e6 | 0, x0 = R() * LW; wrapDraw((xx) => grass(c, xx, h + 2, 24, 62, FL.front, mulberry(s)), x0, 80); } }, 2.8);
    }
    return (lastBg = { layers, ground: groundTile(kind), kind });
  }

  /* আকাশ: মেঘের ঘনত্ব থেকে সূর্যের দিকে কতটা আলো ঢোকে তা হিসাব করে রং */
  const SKY = {
    river: { g: ['#26365e', '#7d6480', '#e08a5c', '#ffcf8e'], hi: [255, 190, 128], lo: [84, 66, 98], cov: 0.47, sun: [0.5, 0.7] },
    drive: { g: ['#352f58', '#96586c', '#e88a50', '#ffcb82'], hi: [255, 180, 112], lo: [92, 58, 86], cov: 0.48, sun: [0.5, 0.7] },
    boat: { g: ['#2d64a4', '#6aa0cc', '#b0d0e0', '#dfe8e4'], hi: [255, 254, 250], lo: [138, 156, 180], cov: 0.5, sun: [0.4, -0.8] },
    jungle: { g: ['#7c9470', '#b8cc9c', '#dde8c0', '#e8f0cc'], cov: 2 },
    ware: { g: ['#120c0a', '#1c1310', '#2a1c16', '#2a1c16'], cov: 2 },
    dojo: { g: ['#0e0806', '#1a0f0a', '#24140c', '#24140c'], cov: 2 },
    temple: { g: ['#4f86c6', '#86b4dc', '#c4dcec', '#eaf2f4'], hi: [255, 255, 255], lo: [150, 168, 196], cov: 0.52, sun: [0.4, -0.8] },
    bamboo: { g: ['#6f8c5c', '#a8c488', '#d8e6b0', '#e8f0cc'], cov: 2 },
    beach: { g: ['#2a2f62', '#8c5a86', '#f08a5a', '#ffd08a'], hi: [255, 196, 130], lo: [96, 60, 100], cov: 0.5, sun: [0.5, 0.7] },
    fair: { g: ['#1a1440', '#4a2a6a', '#b0507a', '#f0906a'], hi: [255, 170, 140], lo: [60, 40, 90], cov: 0.55, sun: [0.5, 0.7] },
    roof: { g: ['#05061a', '#0c1030', '#1c1c48', '#3a2a5a'], cov: 2 },
    arena: { g: ['#050308', '#0a0610', '#120a14', '#120a14'], cov: 2 },
  };
  const skyCache = {};
  function skyCanvas(kind) {
    if (skyCache[kind]) return skyCache[kind];
    const w = 720, h = 230, c = mk(w, h), x = c.getContext('2d'), o = SKY[kind], gr = x.createLinearGradient(0, 0, 0, h);
    o.g.forEach((v, i) => gr.addColorStop([0, 0.36, 0.62, 0.8][i], v)); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    if (o.cov < 1) {
      const m = mk(w, h), mx = m.getContext('2d'), im = mx.createImageData(w, h), dn = new Float32Array(w * h), [sx, sy] = o.sun;
      for (let j = 0; j < h; j++) { const v = j / h, y = 2.6 / (1.12 - v), fl = 1 + v * 1.3; for (let i = 0; i < w; i++) {
        const u = (i / w) * 5, wp = N2(u, y * 0.9, 5) * 0.5; dn[j * w + i] = sstep(o.cov, o.cov + 0.3, fbm(N1, u + wp, y * fl, 5, 7)) * (1 - sstep(0.7, 0.9, v)); } }
      const G = (i, j) => dn[clamp(j | 0, 0, h - 1) * w + (((i | 0) % w) + w) % w];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const k = j * w + i, d = dn[k]; if (d < 0.01) continue;
        let occ = 0; for (let s = 1; s <= 5; s++) occ += G(i + sx * s * 3.2, j + sy * s * 3.2);
        const l = clamp(Math.exp(-occ * 0.55) * 1.15 + (1 - d) * 0.25, 0, 1);
        for (let ch = 0; ch < 3; ch++) im.data[k * 4 + ch] = lerp(o.lo[ch], o.hi[ch], l); im.data[k * 4 + 3] = Math.min(255, d * 250);
      }
      mx.putImageData(im, 0, 0); x.drawImage(m, 0, 0);
    }
    return (skyCache[kind] = c);
  }
  const sunX = () => W * 0.76, SUNY = 178;
  function drawSky(kind) {
    const c = skyCanvas(kind), off = -((S.time * 2 + S.camX * 0.015) % 1080);
    g.drawImage(c, off, 0, 1081, 330); g.drawImage(c, off + 1080, 0, 1081, 330);
    if (kind === 'river' || kind === 'drive' || kind === 'beach') {
      const x = sunX(); g.save(); g.globalCompositeOperation = 'lighter';
      let gr = g.createRadialGradient(x, SUNY, 2, x, SUNY, 230);
      gr.addColorStop(0, 'rgba(255,226,170,.8)'); gr.addColorStop(0.1, 'rgba(255,190,120,.42)'); gr.addColorStop(0.4, 'rgba(255,140,80,.16)'); gr.addColorStop(1, 'rgba(255,120,60,0)');
      g.fillStyle = gr; g.fillRect(x - 230, 0, 460, GY0); g.restore();
      g.fillStyle = '#fff4d8'; g.beginPath(); g.arc(x, SUNY, 15, 0, 7); g.fill();
    }
    if (kind === 'roof') { // তারা আর চাঁদ
      const t = S.time;
      for (let i = 0; i < 110; i++) { const x = ((i * 0.618034) % 1) * W, y = ((i * 0.7548777) % 1) * 250, a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + (i % 5) * 0.3) + i)), sz = i % 9 ? 1.2 : 2; g.fillStyle = `rgba(255,255,240,${a * (i % 7 ? 0.6 : 1)})`; g.fillRect(x, y, sz, sz); }
      const mx = W * 0.2, my = 70; g.save(); g.globalCompositeOperation = 'lighter';
      let gr = g.createRadialGradient(mx, my, 10, mx, my, 120); gr.addColorStop(0, 'rgba(200,220,255,.35)'); gr.addColorStop(1, 'rgba(160,190,255,0)'); g.fillStyle = gr; g.fillRect(mx - 120, my - 120, 240, 240); g.restore();
      gr = g.createRadialGradient(mx - 6, my - 6, 2, mx, my, 24); gr.addColorStop(0, '#fffef4'); gr.addColorStop(1, '#d4d8cc'); g.fillStyle = gr; g.beginPath(); g.arc(mx, my, 22, 0, 7); g.fill();
      g.fillStyle = 'rgba(150,150,140,.35)'; [[-7, -4, 5], [6, 5, 4], [3, -9, 2.5]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(mx + dx, my + dy, r, 0, 7); g.fill(); });
    }
    if (kind === 'temple') { g.save(); g.globalCompositeOperation = 'lighter'; const x = W * 0.84, gr = g.createRadialGradient(x, 30, 4, x, 30, 260); gr.addColorStop(0, 'rgba(255,250,220,.7)'); gr.addColorStop(0.15, 'rgba(255,240,200,.3)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = gr; g.fillRect(x - 260, 0, 520, 300); g.restore(); }
  }
  // সৈকতে ঢেউ এসে ফেনা হয়ে মিলিয়ে যায়
  function surf(camX) {
    const t = S.time;
    for (let k = 0; k < 3; k++) {
      const ph = (t * 0.3 + k / 3) % 1, y = GY0 - 50 + ph * 22, a = Math.sin(ph * Math.PI) * 0.6;
      g.strokeStyle = `rgba(255,242,228,${a})`; g.lineWidth = 1.5 + ph * 2.5; g.beginPath();
      for (let x = -12; x <= W + 12; x += 12) { const yy = y + Math.sin((x + camX * 0.85) * 0.025 + k * 2) * 2.5; x < 0 ? g.moveTo(x, yy) : g.lineTo(x, yy); }
      g.stroke();
    }
  }
  // মেলার নাগরদোলা: ঘোরে, চাকার আলো জ্বলে-নেভে
  function ferris(camX) {
    const t = S.time, cx = (((1250 - camX * 0.2) % 1800) + 1800) % 1800 - 300, cy = 150, R0 = 112, rot = t * 0.18;
    if (cx < -160 || cx > W + 160) return;
    g.strokeStyle = '#2a1c3c'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - 80, 300); g.moveTo(cx, cy); g.lineTo(cx + 80, 300); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R0 * 0.9, 0, 7); g.stroke();
    for (let k = 0; k < 12; k++) { const a = rot + (k * Math.PI) / 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0); g.stroke(); }
    const cols = ['#e8402a', '#f4c020', '#2a8ad8', '#3ab05a', '#d050b0', '#f08a30', '#40c0c0', '#a060e0'];
    for (let k = 0; k < 8; k++) { const a = rot + (k * Math.PI) / 4, gx = cx + Math.cos(a) * R0, gy = cy + Math.sin(a) * R0; g.strokeStyle = '#2a1c3c'; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx, gy + 8); g.stroke(); g.fillStyle = cols[k]; g.beginPath(); g.roundRect(gx - 9, gy + 8, 18, 14, 4); g.fill(); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(gx - 9, gy + 16, 18, 6); }
    g.fillStyle = '#3a2a50'; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill();
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 24; k++) { const a = rot + (k * Math.PI) / 12, x = cx + Math.cos(a) * R0, y = cy + Math.sin(a) * R0, on = 0.5 + 0.5 * Math.sin(t * 4 - k * 0.8); g.fillStyle = `rgba(255,${180 + (k % 3) * 30},${120 + (k % 2) * 100},${0.4 + on * 0.6})`; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill();
      const gr = g.createRadialGradient(x, y, 0, x, y, 10); gr.addColorStop(0, `rgba(255,200,140,${on * 0.35})`); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(x - 10, y - 10, 20, 20); }
    g.restore();
  }
  // মঞ্চের পেছনের খুঁটি থেকে খুঁটিতে রঙিন বাতির মালা
  function fairLights(camX) {
    const t = S.time, off = -(((camX * 0.9) % LW) + LW) % LW, Y = GY0 - 154, sag = 30, cols = ['255,90,80', '255,210,80', '90,200,255', '140,255,120', '255,130,220'];
    for (const base of [off, off + LW]) for (let k = 0; k < 6; k++) {
      const x0 = base + 160 + k * 320, x1 = x0 + 320; if (x1 < -20 || x0 > W + 20) continue;
      g.strokeStyle = 'rgba(20,10,20,.85)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, Y); g.quadraticCurveTo((x0 + x1) / 2, Y + sag * 2, x1, Y); g.stroke();
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 1; i < 16; i++) {
        const u = i / 16, x = lerp(x0, x1, u), y = Y + 4 * sag * u * (1 - u) + 3, c = cols[(i + k) % 5], on = 0.55 + 0.45 * Math.sin(t * 3 + i * 0.9 + k);
        const gr = g.createRadialGradient(x, y, 0, x, y, 13); gr.addColorStop(0, `rgba(${c},${0.45 * on})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - 13, y - 13, 26, 26);
        g.fillStyle = `rgba(${c},${0.5 + 0.5 * on})`; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill();
      }
      g.restore();
    }
  }

  let rippleTile = null;
  function ripples() { // কাছের ঢেউ বড়, দিগন্তের দিকে ছোট
    if (rippleTile) return rippleTile;
    const w = 1024, h = 128, c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const v = j / h, Y = 26 / (v + 0.16), n = fbm(N2, (i / w) * 26, Y, 26, 3), k = (j * w + i) * 4, hi = n > 0.5;
      im.data[k] = hi ? 255 : 14; im.data[k + 1] = hi ? 240 : 26; im.data[k + 2] = hi ? 214 : 36;
      im.data[k + 3] = (hi ? sstep(0.54, 0.74, n) * 170 : sstep(0.48, 0.28, n) * 150) * (0.35 + v * 0.65);
    }
    x.putImageData(im, 0, 0); return (rippleTile = c);
  }
  function drawWater(y0, y1, off, tint, far, camX) {
    const gr = g.createLinearGradient(0, y0, 0, y1), t = S.time, h = y1 - y0;
    gr.addColorStop(0, tint[0]); gr.addColorStop(0.35, tint[1]); gr.addColorStop(1, tint[2]);
    g.fillStyle = gr; g.fillRect(0, y0, W, h);
    // ওপারের বনের প্রতিবিম্ব
    const line = y0 - far.y, fo = -(((camX * far.f) % LW) + LW) % LW, rq = far.c.height / far.h;
    g.save(); g.globalAlpha = 0.5; g.translate(Math.sin(t * 1.3) * 1.5, y0); g.scale(1, -1.5);
    [fo, fo + LW].forEach((x) => g.drawImage(far.c, 0, (line - 44) * rq, far.c.width, 44 * rq, x, -44, LW, 44)); g.restore();
    const r = ripples();
    [[1, 0.75, 1], [-0.55, 0.55, 1.35]].forEach(([d, a, z]) => { const w = 1024 * z, o = -((((off * d + 300 * z) % w) + w) % w); g.globalAlpha = a; for (let x = o; x < W; x += w) g.drawImage(r, x, y0, w, h); });
    g.globalAlpha = 1;
  }
  function sunGlitter(y0, y1) {
    const x0 = sunX(), t = S.time; g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const f = ((i * 0.618) % 1), y = y0 + 2 + f * f * (y1 - y0 - 4), a = Math.max(0, Math.sin(t * (2 + (i % 5) * 0.6) + i * 2.4)), w = (4 + (i % 7) * 2) * (0.6 + f * 1.7);
      g.fillStyle = `rgba(255,206,140,${a * 0.5})`; g.beginPath(); g.ellipse(x0 + Math.sin(i * 7.7) * (10 + f * 46), y, w, 0.6 + f * 1.1, 0, 0, 7); g.fill();
    }
    g.restore();
  }
  function drawNouka(x, y, s) { // দূরের ছই-তোলা নৌকা আর তার প্রতিবিম্ব
    const boat = () => { g.beginPath(); g.moveTo(-46, -9); g.quadraticCurveTo(0, 9, 48, -12); g.quadraticCurveTo(28, 5, 0, 5); g.quadraticCurveTo(-30, 5, -46, -9); g.fill();
      g.beginPath(); g.moveTo(-18, -1); g.quadraticCurveTo(-16, -17, 0, -17); g.quadraticCurveTo(16, -17, 18, -2); g.fill(); g.fillRect(29, -26, 3.6, 21); g.beginPath(); g.arc(31, -29, 3, 0, 7); g.fill();
      g.lineWidth = 1.2; g.beginPath(); g.moveTo(24, -26); g.lineTo(44, 5); g.stroke(); };
    g.save(); g.translate(x, y + Math.sin(S.time * 1.1 + x * 0.01) * 0.8); g.scale(s, s); g.fillStyle = g.strokeStyle = '#33242a'; boat();
    g.globalAlpha = 0.3; g.translate(0, 9); g.scale(1, -0.8); boat(); g.restore();
  }
  /* পানি: ছোট একটা WebGL শেডার। দৃশ্যের উপরের অংশটা নিয়ে ঢেউয়ে ভেঙে উল্টো দেখায়, তাই আকাশ, বন, নৌকা সব প্রতিফলিত হয় */
  let wgl, wprog, wcv, mir = null, mirX = null;
  function waterInit() {
    wcv = document.createElement('canvas'); wgl = wcv.getContext('webgl', { alpha: false, antialias: false, depth: false }) || null;
    if (!wgl) return;
    const G = wgl, sh = (t, s) => { const o = G.createShader(t); G.shaderSource(o, s); G.compileShader(o); G.attachShader(wprog, o); };
    wprog = G.createProgram();
    sh(G.VERTEX_SHADER, 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}');
    sh(G.FRAGMENT_SHADER, `precision highp float;varying vec2 u;uniform sampler2D T;uniform float t,cam,W,h,y0,amp,sun,flow;uniform vec3 deep,sunc;
      float H(vec2 p){p=mod(p,289.);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
      float S(vec2 p){return N(p*vec2(.55,1.)+vec2(t*.5,t*.35))*.55+N(p*vec2(1.3,2.1)+vec2(-t*.7,t*.6))*.3+N(p*vec2(3.1,4.7)+vec2(t*1.1,-t*.9))*.15;}
      void main(){float v=u.y,z=1./(v+.075);vec2 p=vec2((u.x-.5)*W*z*.05+cam*.05*.79+t*flow,z*7.);
        float e=.12+z*.03,c=S(p),fa=1./(1.+z*.11);vec2 s=vec2(S(p+vec2(e,0.))-c,S(p+vec2(0.,e))-c)/e*fa;
        float d=v*h*1.35+2.;float ry=(y0-d+s.y*amp*(.12+v))/y0,rx=u.x+s.x*amp*.0006;
        vec3 r=texture2D(T,vec2(rx,clamp(ry,.01,.985))).rgb*.5+texture2D(T,vec2(rx,clamp(ry-.025-v*.03,.01,.985))).rgb*.3+texture2D(T,vec2(rx,clamp(ry+.02+v*.02,.01,.985))).rgb*.2;
        float fr=clamp(.93-v*.42+s.y*.55,.12,1.);vec3 col=mix(deep*(.75+c*.5),r,fr);
        float gx=(u.x-sun)*W,sp=16.+v*95.;float g=exp(-gx*gx/(sp*sp))*smoothstep(.1,.75,s.y*1.3+N(p*vec2(1.6,3.5)+t*vec2(.9,1.3))*.75-.05);
        col+=sunc*g*(1.1-v*.45);gl_FragColor=vec4(col,1.);}`);
    G.linkProgram(wprog); if (!G.getProgramParameter(wprog, G.LINK_STATUS)) { wgl = null; return; }
    G.useProgram(wprog); G.bindBuffer(G.ARRAY_BUFFER, G.createBuffer()); G.bufferData(G.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), G.STATIC_DRAW); const a = G.getAttribLocation(wprog, 'p'); G.enableVertexAttribArray(a); G.vertexAttribPointer(a, 2, G.FLOAT, false, 0, 0);
    G.bindTexture(G.TEXTURE_2D, G.createTexture()); [[G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE], [G.TEXTURE_MIN_FILTER, G.LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR]].forEach(([k, v]) => G.texParameteri(G.TEXTURE_2D, k, v));
    wprog.u = {}; ['t', 'cam', 'W', 'h', 'y0', 'amp', 'sun', 'flow', 'deep', 'sunc'].forEach((n) => { wprog.u[n] = G.getUniformLocation(wprog, n); });
    wcv.addEventListener('webglcontextlost', () => { wgl = null; });
  }
  function capture(y0) { // পর্দায় যা আঁকা হয়েছে তার ছোট কপি
    const mw = Math.round(W * 0.4), mh = 128; if (!mir || mir.width !== mw) { mir = mk(mw, mh); mirX = mir.getContext('2d'); }
    mirX.drawImage(cv, 0, 0, cv.width, y0 * K, 0, 0, mw, mh); return mir;
  }
  // 1 = আঁকা হয়েছে, 0 = WebGL নেই, পুরনো পদ্ধতি লাগবে
  function shaderWater(y0, y1, o, camX) {
    if (wgl === undefined) waterInit(); if (!wgl) return 0;
    const G = wgl, h = y1 - y0, u = wprog.u, k = LOWQ ? 0.6 : 1, cw = Math.round(W * k), chh = Math.round(h * k);
    if (wcv.width !== cw || wcv.height !== chh) { wcv.width = cw; wcv.height = chh; } G.viewport(0, 0, cw, chh);
    G.texImage2D(G.TEXTURE_2D, 0, G.RGB, G.RGB, G.UNSIGNED_BYTE, capture(y0));
    G.uniform1f(u.t, S.time % 600); G.uniform1f(u.cam, camX); G.uniform1f(u.W, W); G.uniform1f(u.h, h); G.uniform1f(u.y0, y0); G.uniform1f(u.amp, o.amp); G.uniform1f(u.flow, o.flow); G.uniform1f(u.sun, o.sun ? sunX() / W : -3); G.uniform3fv(u.deep, o.deep); G.uniform3fv(u.sunc, o.sunc || [0, 0, 0]);
    G.drawArrays(G.TRIANGLE_STRIP, 0, 4); g.drawImage(wcv, 0, y0, W, h); return 1;
  }
  // বাতাসে গাছের মাথা দোলে, গোড়া স্থির থাকে
  function swayDraw(L, x, i) {
    const n = 14, sh = L.c.height / n, dh = L.h / n;
    for (let k = 0; k < n; k++) { const f = 1 - k / n, o = f * f * (Math.sin(S.time * 0.9 + i) * 2.2 + Math.sin(S.time * 2.3 + k * 0.35) * 0.7); g.drawImage(L.c, 0, k * sh, L.c.width, sh, x + o, L.y + k * dh, LW, dh + 0.4); }
  }
  let puffC = null, mistC = null;
  function puff() {
    if (!puffC) { puffC = mk(64, 64); const x = puffC.getContext('2d'), im = x.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const d = Math.hypot(i - 32, j - 32) / 32, k = (j * 64 + i) * 4; im.data[k] = 176; im.data[k + 1] = 152; im.data[k + 2] = 122; im.data[k + 3] = 255 * Math.max(0, 1 - d - (fbm(N1, i / 10, j / 10, 32, 3) - 0.4) * 0.9) * sstep(1, 0.7, d); } x.putImageData(im, 0, 0); }
    return puffC;
  }
  function drawMist(y, h, a, speed, camX, f) {
    if (!mistC) { mistC = mk(512, 64); const x = mistC.getContext('2d'), im = x.createImageData(512, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 512; i++) { const k = (j * 512 + i) * 4, v = Math.sin((j / 63) * Math.PI); im.data[k] = 246; im.data[k + 1] = 236; im.data[k + 2] = 216; im.data[k + 3] = 255 * sstep(0.32, 0.75, fbm(N2, i / 64, j / 26, 8, 4)) * v * v; } x.putImageData(im, 0, 0); }
    const o = -((((camX * f + S.time * speed) % 1200) + 1200) % 1200); g.globalAlpha = a; for (let x = o; x < W; x += 1200) g.drawImage(mistC, x, y, 1200, h); g.globalAlpha = 1;
  }
  // নরম কিনারার আলোর রশ্মি: একটার ভেতরে একটা ছয়টা পাতলা স্তর
  function beam(x0, y0, x1, y1, w0, w1, rgb, a) {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(${rgb},${a / 6})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr;
    for (let i = 1; i <= 6; i++) { const f = i / 6; g.beginPath(); g.moveTo(x0 - w0 * f, y0); g.lineTo(x0 + w0 * f, y0); g.lineTo(x1 + w1 * f, y1); g.lineTo(x1 - w1 * f, y1); g.fill(); }
  }
  function drawBackground(bg, camX) {
    drawSky(bg.kind);
    const t = S.time, kind = bg.kind;
    bg.layers.forEach((L, i) => {
      if (kind === 'river' && i === 1) {
        const boats = () => [[300, 224, 0.5], [1150, 236, 0.8]].forEach(([x, y, s], k) => drawNouka((((x - camX * (0.12 + k * 0.05) + t * (k ? -5 : 4)) % 1400) + 1400) % 1400 - 100, y, s));
        if (!shaderWater(214, GY0 + 8, { amp: 62, flow: 0.25, sun: 1, deep: [0.17, 0.13, 0.12], sunc: [1, 0.66, 0.36] }, camX)) { drawWater(214, GY0, camX * 0.4 + t * 12, ['#dca080', '#a08078', '#54565c'], bg.layers[0], camX); sunGlitter(214, GY0); }
        boats(); drawMist(196, 40, 0.34, 6, camX, 0.15);
      }
      if (kind === 'boat' && i === 1) { if (!shaderWater(202.5, GY0, { amp: 74, flow: 2.6, deep: [0.1, 0.19, 0.19] }, camX)) drawWater(204, GY0, camX * 0.3 + t * 55, ['#b4ccd0', '#6c949c', '#33565e'], bg.layers[0], camX); drawMist(186, 34, 0.35, 8, camX, 0.12); }
      if (kind === 'jungle' && i === 2) drawMist(196, 120, 0.42, 9, camX, 0.5);
      if (kind === 'bamboo' && i === 2) drawMist(180, 140, 0.5, 7, camX, 0.5);
      if (kind === 'temple' && i === 1) drawMist(196, 70, 0.45, 5, camX, 0.1);
      if (kind === 'fair' && i === 1) ferris(camX);
      if (kind === 'beach' && i === 1) {
        if (!shaderWater(214, GY0 - 6, { amp: 70, flow: 0.9, sun: 1, deep: [0.14, 0.12, 0.2], sunc: [1, 0.62, 0.34] }, camX)) { drawWater(214, GY0, camX * 0.4 + t * 20, ['#e8a080', '#a07088', '#3a4a66'], bg.layers[0], camX); sunGlitter(214, GY0); }
        surf(camX);
      }
      if (i === bg.layers.length - 1 && L.y > GY0) return; // সামনের স্তর পরে আঁকা হবে
      const off = -(((camX * L.f) % LW) + LW) % LW;
      const put = L.sway && !LOWQ ? (x) => swayDraw(L, x, i) : (x) => g.drawImage(L.c, x, L.y, LW, L.h);
      if (off + LW > 0) put(off);
      if (off + LW < W) put(off + LW);
    });
    if (kind === 'river' || kind === 'boat' || kind === 'beach' || kind === 'temple') { // দূরে উড়ন্ত পাখি
      g.strokeStyle = 'rgba(40,30,44,.7)'; g.lineWidth = 1.3; g.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const x = (((t * 16 + i * 19 + (i % 2) * 9 - camX * 0.05) % (W + 300)) + W + 300) % (W + 300) - 100, y = 92 + Math.abs(i - 3) * 6 + Math.sin(t + i) * 3, f = Math.sin(t * 6 + i * 1.3) * 3; g.beginPath(); g.moveTo(x - 6, y - f); g.quadraticCurveTo(x - 2, y - 2, x, y); g.quadraticCurveTo(x + 2, y - 2, x + 6, y - f); g.stroke(); }
    }
    // ডোবা আর ভেজা মাটির নিচে দৃশ্যের উল্টো ছবি; মাটির ছবিটা সেখানে আধা-স্বচ্ছ
    const rh = H - GY0 + 14; g.save(); g.translate(0, GY0 - 4); g.scale(1, -1); g.drawImage(capture(GY0), 0, 128 * 0.12, mir.width, 128 * 0.88, 0, -rh, W, rh); g.restore();
    g.fillStyle = { river: 'rgba(24,14,18,.22)', jungle: 'rgba(10,16,8,.42)', boat: 'rgba(16,20,26,.3)', ware: 'rgba(6,4,2,.2)', drive: 'rgba(30,16,8,.25)', dojo: 'rgba(20,10,4,.22)', temple: 'rgba(40,50,70,.3)', bamboo: 'rgba(10,16,8,.42)', beach: 'rgba(40,20,30,.16)', fair: 'rgba(20,8,24,.28)', roof: 'rgba(4,4,14,.2)', arena: 'rgba(8,2,6,.28)' }[kind]; g.fillRect(-10, GY0 - 4, W + 20, rh);
    const gt = bg.ground, gw = 1024, gh = H - GY0 + 30, off = -((camX % gw) + gw) % gw;
    // আধা-স্বচ্ছ ছবি বলে জোড়া একদম পিক্সেলে মেলাতে হয়, নইলে দাগ পড়ে
    const px = (v) => Math.round(v * K) / K;
    for (let x = off; x < W; x += gw) g.drawImage(gt, px(x), GY0 - 18, px(x + gw) - px(x), gh);
    if (kind === 'jungle' || kind === 'bamboo') {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) { // পাতার ফাঁকে রোদ, মাটিতে আলোর ছোপ
        const x = ((i * 300 - camX * 0.3) % 1200 + 1200) % 1200 - 120, a = 0.13 + 0.05 * Math.sin(t * 0.5 + i * 2);
        beam(x + 25, 0, x + 200, H, 30, 62, '255,244,186', a * 1.9);
      }
      for (let i = 0; i < 9; i++) { const x = ((i * 173 - camX) % 1500 + 1500) % 1500 - 150, y = GY0 + 20 + ((i * 67) % 170); g.save(); g.translate(x, y); g.scale(1, 0.26); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 34 + (i % 4) * 14); gr.addColorStop(0, 'rgba(232,226,140,.22)'); gr.addColorStop(1, 'rgba(232,226,140,0)'); g.fillStyle = gr; g.fillRect(-80, -80, 160, 160); g.restore(); }
      g.restore();
    }
    if (kind === 'ware') {
      for (let i = 0; i < 5; i++) {
        const x = ((i * 300 - camX) % 1500 + 1500) % 1500 - 200, fl = 1 - (Math.sin(t * 13 + i * 5) > 0.97 ? 0.35 : 0);
        g.strokeStyle = '#0a0a0a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 70); g.stroke();
        const m = g.createLinearGradient(x - 18, 0, x + 18, 0); m.addColorStop(0, '#15191a'); m.addColorStop(0.6, '#4e5a58'); m.addColorStop(1, '#1a1e1e'); g.fillStyle = m; g.beginPath(); g.moveTo(x - 18, 84); g.quadraticCurveTo(x - 14, 68, x, 68); g.quadraticCurveTo(x + 14, 68, x + 18, 84); g.fill();
        g.save(); g.globalCompositeOperation = 'lighter';
        beam(x, 84, x, H, 16, 165, '255,206,130', 0.42 * fl);
        let gr = g.createRadialGradient(x, 86, 1, x, 86, 46); gr.addColorStop(0, `rgba(255,238,190,${0.95 * fl})`); gr.addColorStop(0.2, `rgba(255,206,130,${0.4 * fl})`); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.fillRect(x - 46, 40, 92, 92);
        g.translate(x, 430); g.scale(1, 0.34); gr = g.createRadialGradient(0, 0, 0, 0, 0, 170); gr.addColorStop(0, `rgba(255,206,130,${0.24 * fl})`); gr.addColorStop(1, 'rgba(255,206,130,0)'); g.fillStyle = gr; g.fillRect(-170, -170, 340, 340); g.restore();
      }
    }
    if (kind === 'dojo') { // ছাদ থেকে ঝোলানো লাল লণ্ঠন, মেঝেতে তার আলো
      for (let i = 0; i < 5; i++) {
        const x = ((i * 330 + 170 - camX) % 1650 + 1650) % 1650 - 160, sw = Math.sin(t * 1.3 + i) * 2, fl = 0.9 + 0.1 * Math.sin(t * 9 + i * 3), lx = x + sw;
        g.strokeStyle = '#0a0604'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(lx, 62); g.stroke();
        g.save(); g.globalCompositeOperation = 'lighter';
        let gr = g.createRadialGradient(lx, 84, 2, lx, 84, 130); gr.addColorStop(0, `rgba(255,170,90,${0.5 * fl})`); gr.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = gr; g.fillRect(lx - 130, 0, 260, 230);
        g.translate(x, 440); g.scale(1, 0.3); gr = g.createRadialGradient(0, 0, 0, 0, 0, 170); gr.addColorStop(0, `rgba(255,170,100,${0.22 * fl})`); gr.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = gr; g.fillRect(-170, -170, 340, 340);
        g.restore();
        const lg = g.createRadialGradient(lx - 5, 78, 2, lx, 84, 24); lg.addColorStop(0, '#fff0b8'); lg.addColorStop(0.45, '#ff7a3a'); lg.addColorStop(1, '#9a1a10');
        g.fillStyle = lg; g.beginPath(); g.ellipse(lx, 85, 18, 22, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(110,16,8,.45)'; g.lineWidth = 1; for (let k = 1; k <= 2; k++) { g.beginPath(); g.ellipse(lx, 85, k * 7, 22, 0, 0, 7); g.stroke(); }
        g.fillStyle = '#2a1408'; g.fillRect(lx - 9, 61, 18, 5); g.fillRect(lx - 9, 104, 18, 5);
        g.strokeStyle = '#e8c060'; g.beginPath(); g.moveTo(lx, 109); g.lineTo(lx, 122); g.stroke();
      }
    }
    if (kind === 'fair') fairLights(camX);
    if (kind === 'roof') { // নিয়ন সাইনের আভা (একটা মাঝে মাঝে কেঁপে নেভে), দূরে উড়োজাহাজের বাতি
      const off = -(((camX * 0.25) % LW) + LW) % LW, y = GY0 - 250 + 110;
      g.save(); g.globalCompositeOperation = 'lighter';
      NEON.forEach(([nx, , col], i) => { const on = i === 2 && Math.sin(t * 17) > 0.6 ? 0.2 : 0.85 + 0.15 * Math.sin(t * 40 + i), c = hexRGB(col);
        [off + nx, off + nx + LW].forEach((x) => { if (x < -110 || x > W + 110) return; const gr = g.createRadialGradient(x, y, 4, x, y, 100); gr.addColorStop(0, `rgba(${c},${0.3 * on})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - 100, y - 100, 200, 200); }); });
      const px = ((t * 22) % (W + 200)) - 100; g.fillStyle = Math.sin(t * 6) > 0.6 ? 'rgba(255,80,80,.95)' : 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(px, 58 + Math.sin(t * 0.2) * 4, 1.7, 0, 7); g.fill();
      g.restore();
    }
    if (kind === 'arena') { // ঘুরে বেড়ানো স্পটলাইট, দর্শকদের ক্যামেরার ফ্ল্যাশ
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const x0 = ((i * 420 + 120 - camX * 0.5) % 1680 + 1680) % 1680 - 200, sw = Math.sin(t * 0.55 + i * 1.7) * 170, col = ['255,236,200', '160,200,255', '255,170,210', '255,236,200'][i];
        beam(x0, -10, x0 + sw, GY0 + 110, 8, 80, col, 0.34);
        g.save(); g.translate(x0 + sw, GY0 + 112); g.scale(1, 0.24); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 120); gr.addColorStop(0, `rgba(${col},.24)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(-120, -120, 240, 240); g.restore();
      }
      for (let i = 0; i < 7; i++) {
        const f = t * 2.2 + i * 0.37, k = Math.floor(f), a = 1 - (f - k) * 3; if (a <= 0 || ((k * 7919 + i * 104729) % 10) > 3) continue;
        const x = (k * 137.5 + i * 311) % W, y = 112 + ((k * 61 + i * 23) % 170), gr = g.createRadialGradient(x, y, 0, x, y, 16); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - 16, y - 16, 32, 32);
      }
      g.restore();
    }
  }
  // সামনের ঝোপ, ভেসে থাকা ধুলো-পাতা, আর ছবির কিনারা অন্ধকার
  let vig = null, vigW = 0;
  function drawForeground(bg, camX) {
    const t = S.time, kind = bg.kind, n = { ware: 26, dojo: 20, jungle: 24, temple: 22, bamboo: 18, arena: 24 }[kind] || 0, leafy = kind === 'jungle' || kind === 'temple' || kind === 'bamboo';
    for (let i = 0; i < n; i++) {
      const x = (((i * 137 - camX * (0.6 + (i % 5) * 0.1) + Math.sin(t * 0.4 + i) * 30) % (W + 80)) + W + 80) % (W + 80) - 40, y = 60 + ((i * 83 + t * (kind === 'temple' ? 14 : leafy ? 9 : 5)) % 420);
      if (leafy && (kind === 'temple' || i % (kind === 'bamboo' ? 2 : 4) === 0)) { g.save(); g.translate(x, y); g.rotate(t * 0.9 + i); g.scale(1, Math.sin(t * 2 + i) * 0.7 + 0.1); g.fillStyle = kind === 'temple' ? (i % 3 ? '#f8b4c8' : '#ffe0ea') : kind === 'bamboo' ? '#8aa840' : '#8a7a34'; g.beginPath(); g.ellipse(0, 0, 5, 2.6, 0, 0, 7); g.fill(); g.restore(); }
      else { g.fillStyle = `rgba(255,240,190,${0.18 + 0.25 * Math.max(0, Math.sin(t * 1.3 + i * 2))})`; g.beginPath(); g.arc(x, y, 0.8 + (i % 3) * 0.5, 0, 7); g.fill(); }
    }
    const L = bg.layers[bg.layers.length - 1];
    if (L && L.y > GY0) {
      const off = -(((camX * L.f) % LW) + LW) % LW;
      g.drawImage(L.c, off, L.y, LW, L.h); if (off + LW < W) g.drawImage(L.c, off + LW, L.y, LW, L.h);
    }
    if (!vig || vigW !== W) { vigW = W; vig = mainCtx.createRadialGradient(W / 2, H * 0.52, H * 0.42, W / 2, H * 0.52, Math.hypot(W, H) * 0.6); vig.addColorStop(0, 'rgba(8,6,14,0)'); vig.addColorStop(1, 'rgba(8,6,14,.5)'); }
    g.fillStyle = vig; g.fillRect(-10, -10, W + 20, H + 20);
  }

  /* ================================================================ ইনপুট */
  const keys = {}, press = { atk: false, kick: false, jump: false, spec: false, dodge: false };
  const inp = { x: 0, y: 0 };
  const touchDir = { x: 0, y: 0 }, touchHeld = {};
  const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd',
    KeyJ: 'atk', KeyZ: 'atk', KeyK: 'kick', KeyX: 'kick', Space: 'jump', KeyI: 'jump', KeyL: 'spec', KeyC: 'spec', KeyU: 'guard', KeyV: 'guard', ShiftLeft: 'dodge', ShiftRight: 'dodge' };
  addEventListener('keydown', (e) => {
    audio();
    if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); e.preventDefault(); return; }
    if (e.code === 'KeyM') { toggleMute(); return; }
    const k = KEYMAP[e.code];
    if (!k) return;
    e.preventDefault();
    if (!keys[k] && press[k] !== undefined) press[k] = true;
    keys[k] = true;
  });
  addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
  function readInput() {
    let x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), y = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
    if (!x && !y) { x = touchDir.x; y = touchDir.y; }
    inp.x = x; inp.y = y;
  }
  const isTouch = 'ontouchstart' in window || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const stick = document.getElementById('stick'), knob = document.getElementById('knob');
  let stickId = null;
  function stickMove(t) {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = t.clientX - cx, dy = t.clientY - cy; const d = Math.hypot(dx, dy), m = r.width / 2 - 10;
    if (d > m) { dx = (dx / d) * m; dy = (dy / d) * m; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    touchDir.x = Math.abs(dx) > m * 0.3 ? Math.sign(dx) * Math.min(1, Math.abs(dx) / (m * 0.7)) : 0;
    touchDir.y = Math.abs(dy) > m * 0.3 ? Math.sign(dy) * Math.min(1, Math.abs(dy) / (m * 0.7)) : 0;
  }
  // pointer ইভেন্ট: আঙুল, স্টাইলাস, মাউস সব একসাথে চলে; একাধিক আঙুলও আলাদা ধরা যায়
  stick.addEventListener('pointerdown', (e) => {
    audio(); stickId = e.pointerId; stick.setPointerCapture(e.pointerId); stickMove(e); e.preventDefault();
  });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) stickMove(e); });
  const stickEnd = (e) => { if (e.pointerId === stickId) { stickId = null; touchDir.x = touchDir.y = 0; knob.style.transform = ''; } };
  stick.addEventListener('pointerup', stickEnd); stick.addEventListener('pointercancel', stickEnd);
  document.querySelectorAll('#touch .btns button').forEach((b) => {
    const k = b.dataset.k;
    let rep = null;
    const down = (e) => {
      audio(); if (k === 'guard') keys.guard = true; else press[k] = true; b.classList.add('on'); e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      // ঘুষি/লাথি চেপে ধরে রাখলে নিজে থেকেই কম্বো চলতে থাকে
      clearInterval(rep);
      if (k === 'atk' || k === 'kick') rep = setInterval(() => { press[k] = true; }, 230);
    };
    const up = () => { if (k === 'guard') keys.guard = false; b.classList.remove('on'); clearInterval(rep); rep = null; };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  /* ================================================================ গেমের অবস্থা */
  // এক বনাম এক: দুজনেই একই সারিতে, ক্যামেরা দুজনের মাঝখানে থাকে
  const ARENA = 1240, LANE = 446, ROUND_TIME = 60;
  const ARENAS = [
    { name: 'Mountain Temple', bg: 'temple' },
    { name: 'Bamboo Grove', bg: 'bamboo' },
    { name: 'Sunset Beach', bg: 'beach' },
    { name: 'Village Fair', bg: 'fair' },
    { name: 'City Rooftop', bg: 'roof' },
  ];
  const FONT = '"Tiro Bangla", sans-serif';
  const BEST_KEY = 'combo-kings-best', UNLOCK_KEY = 'combo-kings-toofan';
  let best = 0, unlocked = false;
  try { best = +localStorage.getItem(BEST_KEY) || 0; unlocked = localStorage.getItem(UNLOCK_KEY) === '1'; } catch (e) { best = 0; }

  const S = {
    mode: 'menu', paused: false, heroId: 'rafi', training: false, arena: null, bg: null, camX: 0, time: 0,
    f: [], fx: [], score: 0, matchScore: 0, order: [], matchIdx: 0, round: 1, wins: [0, 0], timer: ROUND_TIME,
    phase: 'intro', phaseT: 0, winner: 0, why: '', perfect: false, bonus: 0, vsT: 0, vsBuilt: false, lastWin: false,
    shake: 0, hitstop: 0, slow: 0, tintT: 0, tint: [60, 140, 255], superT: 0, cshow: [null, null], tipT: 0,
  };
  const mkPad = () => ({ x: 0, y: 0, atk: false, kick: false, jump: false, spec: false, dodge: false, guard: false });
  const pads = [mkPad(), mkPad()];
  const foe = (f) => S.f[1 - f.side];
  let serial = 0;

  function makeFighter(id, side, ctrl, lvl) {
    const h = HEROES[id];
    return { kind: 'fighter', id, side, ctrl, lvl: lvl || 1, hero: h, look: h.look, s: h.scale, x: 0, y: LANE, z: 0, vz: 0, vx: 0, face: side ? -1 : 1,
      hp: h.maxHp, maxHp: h.maxHp, hpShow: h.maxHp, state: 'idle', st: 0, anim: 'idle', at: 0, ph: Math.random() * 6, inv: 0, combo: 0, comboT: 0, seq: '',
      weapon: h.staff ? 'lathi' : null, hitSet: new Set(), buffered: false, flash: 0, rot: 0, atkName: null, power: 0, evade: 0, dashT: 0, dodgeLock: false,
      cmb: 0, cmbDmg: 0, jug: 0, calmT: 0, ai: { t: 0.8, plan: [], clock: 0, move: 0, moveT: 0, guardT: 0, reactT: 0, seen: null, dodgeIn: null } };
  }

  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function arenaFor(i) { return S.training ? { name: 'Training Hall', bg: 'arena' } : ARENAS[Math.min(i, ARENAS.length - 1)]; }
  function startTournament() {
    audio(); S.training = false; S.score = 0;
    const others = shuffle(Object.keys(HEROES).filter((k) => k !== S.heroId && !HEROES[k].boss));
    S.order = HEROES[S.heroId].boss ? others : others.concat(['toofan']);
    S.matchIdx = 0; goVS();
  }
  function startTraining() {
    audio(); S.training = true; S.score = 0;
    S.order = [Object.keys(HEROES).find((k) => k !== S.heroId && !HEROES[k].boss)];
    S.matchIdx = 0; goVS();
  }
  function goVS() {
    S.mode = 'vs'; S.vsT = 0; S.vsBuilt = false; S.paused = false;
    show('menu', false); show('over', false); show('pause', false); show('moves', false);
    document.getElementById('topbtns').classList.add('hidden');
    document.getElementById('touch').classList.add('hidden');
  }
  function startMatch() {
    S.arena = arenaFor(S.matchIdx); S.bg = buildLayers(S.arena.bg);
    S.f = [makeFighter(S.heroId, 0, 'human'), makeFighter(S.order[S.matchIdx], 1, S.training ? 'dummy' : 'ai', S.matchIdx + 1)];
    S.wins = [0, 0]; S.round = 1; S.matchScore = S.score; S.mode = 'fight';
    document.getElementById('topbtns').classList.remove('hidden');
    document.getElementById('touch').classList.toggle('hidden', !isTouch);
    startRound();
  }
  function startRound() {
    S.f.forEach((f, i) => Object.assign(f, { x: ARENA / 2 + (i ? 150 : -150), y: LANE, z: 0, vz: 0, vx: 0, face: i ? -1 : 1, hp: f.maxHp, hpShow: f.maxHp,
      state: 'idle', st: 0, anim: 'idle', at: 0, inv: 0, combo: 0, comboT: 0, seq: '', flash: 0, rot: 0, evade: 0, dashT: 0, cmb: 0, cmbDmg: 0, jug: 0,
      push: 0, special: false, specSeq: null, specSuper: false, counter: 0, parry: 0, buffered: false, mx: 0, pose: null }));
    S.f.forEach((f) => { f.ai.plan.length = 0; f.ai.guardT = 0; f.ai.t = 0.6; });
    if (S.round === 1) S.f.forEach((f) => { f.power = 0; });
    S.camX = clamp(ARENA / 2 - W / 2, 0, ARENA - W); S.fx = []; S.timer = ROUND_TIME; S.phase = 'intro'; S.phaseT = 0;
    S.slow = 0; S.hitstop = 0; S.superT = 0; S.cshow = [null, null];
    sfx('gong');
  }

  /* ================================================================ ইনপুট → প্যাড */
  const tap = { dir: 0, t: -9, prevX: 0, prevUp: false };
  function clearPad(p) { p.x = p.y = 0; p.atk = p.kick = p.jump = p.spec = p.dodge = p.guard = false; }
  function readHuman(pad) {
    pad.x = inp.x; pad.y = inp.y; pad.atk = press.atk; pad.kick = press.kick; pad.spec = press.spec; pad.guard = !!keys.guard;
    const up = inp.y < -0.6; pad.jump = press.jump || (up && !tap.prevUp); tap.prevUp = up;
    if (up) pad.y = 0;
    // একই দিকে দুবার চাপলে ঝটকা দৌড়
    let dodge = press.dodge;
    const dx = Math.abs(inp.x) > 0.6 ? Math.sign(inp.x) : 0;
    if (dx && Math.abs(tap.prevX) <= 0.3) { if (tap.dir === dx && S.time - tap.t < 0.3) { dodge = true; tap.t = -9; } else { tap.dir = dx; tap.t = S.time; } }
    tap.prevX = inp.x; pad.dodge = dodge;
  }

  /* ================================================================ কম্পিউটারের মাথা */
  const AI_T = [0, [0.9, 1.6], [0.62, 1.2], [0.45, 0.9], [0.32, 0.7], [0.22, 0.52]];
  const AI_STR = [0, ['PP', 'KK', 'P', 'K', 'PK'], ['PPP', 'KK', 'PK', 'PPK', 'KKK'], ['PPPP', 'KKK', 'PPK', 'KKP', 'PKP'],
    ['PPPP', 'KKKK', 'PPK', 'KKP', 'PKPK', 'KPKP'], ['PPPP', 'KKKK', 'PPK', 'KKP', 'PKPK', 'PPK']];
  function plan(A, s, t0 = 0, gap = 0.14) {
    let t = A.clock + t0, down = false;
    for (const ch of s) {
      if (ch === 'v') { down = true; continue; }
      A.plan.push({ at: t, k: ch === 'P' ? 'atk' : 'kick', down }); down = false; t += gap;
    }
  }
  function aiThink(f, o, pad, dt) {
    const A = f.ai, L = Math.min(5, f.lvl);
    clearPad(pad); A.clock += dt;
    if (f.state === 'hurt' || f.state === 'down' || f.state === 'getup' || f.state === 'victory') { A.plan.length = 0; A.guardT = 0; A.moveT = 0; A.dodgeIn = null; A.t = Math.max(A.t, 0.15); return; }
    const dx = o.x - f.x, dist = Math.abs(dx), dir = Math.sign(dx) || f.face, reach = (ATK[f.hero.combo[0]].range || 62) + f.hero.reach;
    while (A.plan.length && A.plan[0].at <= A.clock) { const k = A.plan.shift(); pad[k.k] = true; if (k.down) pad.y = 1; }
    // মার আসতে দেখে ঠেকানো বা সরে যাওয়া (কতটা পারে তা স্তরের ওপর)
    const oA = o.state === 'attack' ? ATK[o.atkName] : null;
    const threat = (oA && o.at < oA.a0 && dist < (oA.range || 70) + 60 && (oA.around || o.face === dir * -1)) || (o.state === 'jump' && o.air && dist < 150) || (o.state === 'dodge' && o.dodgeDir === -dir && dist < 240);
    const key = o.state + ':' + (o.atkSerial || 0);
    if (threat && A.seen !== key && f.state !== 'attack') {
      A.seen = key; const r = Math.random(), pb = [0, 0.15, 0.28, 0.4, 0.52, 0.62][L], pd = [0, 0.03, 0.06, 0.09, 0.12, 0.15][L], rt = [0, 0.2, 0.15, 0.11, 0.08, 0.05][L];
      if (r < pb) { A.reactT = rt; A.guardT = rnd(0.35, 0.6); A.plan.length = 0; }
      else if (r < pb + pd) A.dodgeIn = rt;
    }
    if (A.dodgeIn != null) { A.dodgeIn -= dt; if (A.dodgeIn <= 0) { A.dodgeIn = null; pad.dodge = true; pad.x = -dir; return; } }
    if (A.guardT > 0) {
      if (A.reactT > 0) A.reactT -= dt;
      else {
        A.guardT -= dt; pad.guard = true;
        if (A.guardT <= 0 && o.state !== 'attack' && dist < reach + 30 && Math.random() < 0.2 + L * 0.1) plan(A, pick(AI_STR[L]), 0.02); // ঠেকিয়েই পাল্টা
        return;
      }
    }
    if (A.plan.length) return;
    if (A.moveT > 0) { A.moveT -= dt; pad.x = A.move; }
    A.t -= dt;
    if (A.t > 0) { if (A.moveT <= 0 && dist > reach + 60 && L >= 2) pad.x = dir * 0.6; return; }
    const tt = AI_T[L]; A.t = rnd(tt[0], tt[1]);
    if (o.state === 'down' || o.state === 'getup') { if (dist > reach + 20) { A.move = dir; A.moveT = 0.3; } return; }
    if (f.power >= 50 && dist < reach + 70 && Math.random() < (f.power >= 100 ? 0.6 : 0.16 + 0.04 * L)) { pad.spec = true; return; }
    if (dist > reach + 30) {
      const r = Math.random();
      if (r < 0.1 + 0.03 * L && dist < 330) { pad.jump = true; pad.x = dir; plan(A, Math.random() < 0.5 ? 'K' : 'P', 0.22); }
      else if (r < 0.2 + 0.05 * L && dist < 300) { pad.dodge = true; pad.x = dir; plan(A, Math.random() < 0.5 ? 'P' : 'K', 0.12); }
      else { A.move = dir; A.moveT = rnd(0.25, 0.6); A.t = Math.min(A.t, A.moveT); }
      return;
    }
    const r = Math.random();
    if (r < 0.1) { A.move = -dir; A.moveT = rnd(0.2, 0.45); return; }
    if (r < 0.17) { plan(A, 'vK'); return; }
    if (r < 0.24 + 0.02 * L) { plan(A, 'vP'); if (L >= 3) plan(A, 'PP', 0.55); return; }
    const s = pick(AI_STR[L]); plan(A, s);
    if (L >= 3 && s.endsWith('PPK')) plan(A, 'PP', 0.14 * s.length + 0.45); // শূন্যে তুলে আবার মারা
  }

  /* ================================================================ লড়াই */
  function startAttack(e, name, dur) {
    const a = ATK[name];
    e.state = 'attack'; e.st = 0; e.at = 0; e.atkName = name; e.anim = a.anim || name; e.multi = 0; e.trail = null;
    e.atkDur = dur || a.dur; e.hitSet = new Set(); e.buffered = false; e.atkSerial = ++serial; e.namedShown = false;
    sfx('swing'); if (!a.foot && e.side === 0) sfx('charge');
  }
  // আঘাতের সাথে শরীর এগোনো, তবে প্রতিপক্ষের গায়ে উঠে যায় না
  function lunge(e, o, a, dt) {
    if (!a.step || e.at > a.a1 || e.at < a.a0 - 0.2) return;
    const d = (o.x - e.x) * e.face;
    if (o.state !== 'down' && Math.abs(o.z - e.z) < 60 && d > 0 && d < 64 * (e.s + o.s) / 2) return;
    e.x += (e.face * a.step * dt) / ((a.a1 - a.a0 + 0.2) * e.atkDur);
  }
  // ঘুষি-লাথির ধারা। P P K = শূন্যে তোলা, K K P = হাতুড়ি, ↓ + ঘুষি = আপারকাট, ↓ + লাথি = পা ঝাড়া
  function doAttack(p, type, pad) {
    const o = foe(p), h = p.hero, code = type === 'kick' ? 'K' : 'P';
    p.face = Math.sign(o.x - p.x) || p.face;
    const idx = p.comboT > 0 && p.combo < 3 ? p.combo + 1 : 0;
    p.seq = (idx ? p.seq : '') + code;
    if (pad && pad.y > 0.5 && Math.abs(pad.x) < 0.6) {
      p.combo = 0; p.seq = '';
      if (type === 'kick') { startAttack(p, 'sweep', ATK.sweep.dur / h.atkSpeed); p.named = 'LEG SWEEP'; return; }
      startAttack(p, h.launch, ATK[h.launch].dur / Math.sqrt(h.atkSpeed)); p.named = 'UPPERCUT'; return;
    }
    p.combo = idx;
    let name = (type === 'kick' ? h.kicks : h.combo)[idx], named = null;
    if (p.seq.endsWith('PPK')) { name = h.launch; named = 'RISING LAUNCHER'; }
    else if (p.seq.endsWith('KKP')) { name = h.hammer; named = 'HAMMER BLOW'; }
    startAttack(p, name, ATK[name].dur / (named ? Math.sqrt(h.atkSpeed) : h.atkSpeed));
    p.named = named;
  }
  // ঝটকা সরে যাওয়া বা ছুটে আসা: অল্প সময় কোনো আঘাত লাগে না
  function startDodge(p, dir) {
    const o = foe(p), toward = Math.sign(o.x - p.x) || p.face, fwd = dir === toward;
    p.state = 'dodge'; p.st = 0; p.dodgeDir = dir; p.face = toward; p.anim = fwd ? 'run' : 'guard'; p.evade = fwd ? 0.16 : 0.28; p.dodged = false;
    p.buffered = false; p.dodgeLock = true; p.mx = 0; p.combo = 0; p.comboT = 0; p.seq = ''; sfx('swing'); dust(p.x, p.y, 4);
  }
  function dashAttack(p, type) {
    const o = foe(p); p.face = Math.sign(o.x - p.x) || p.face;
    const name = type === 'kick' ? 'dashkick' : p.weapon === 'lathi' ? 'dashstaff' : 'dash';
    p.combo = 0; p.comboT = 0; p.dashT = 0; p.seq = '';
    startAttack(p, name, ATK[name].dur / Math.sqrt(p.hero.atkSpeed)); p.named = type === 'kick' ? 'FLYING KICK' : 'DASH STRIKE';
  }
  // স্পেশাল: অর্ধেক শক্তি লাগে, পুরো শক্তিতে সুপার (আরো জোর, শেষে শক্তির বিস্ফোরণ)
  function special(p) {
    if (p.power < 50) { if (p.side === 0 && S.time - (p.needT || 0) > 1.2) { p.needT = S.time; addText(p.x, p.y, 196, 'Need 50% power', '#d8e0e8'); } return false; }
    const sup = p.power >= 100, sp = SPECIALS[p.hero.special];
    p.power -= sup ? 100 : 50;
    S.slow = sup ? 0.45 : 0.2; S.shake = sup ? 10 : 4; sfx(sup ? 'heavy' : 'charge');
    if (sup) S.superT = 0.8;
    S.fx.push({ k: 'flash', x: p.x, y: p.y, h: 110 * p.s, t: 0, life: 0.25 }); dust(p.x, p.y, sup ? 14 : 6);
    p.special = true; p.specSuper = sup; p.specSeq = sp.seq.slice(); p.combo = 0; p.comboT = 0; p.seq = '';
    addText(p.x, p.y, 200, sup ? 'SUPER ' + sp.name : sp.name, sup ? '#9fe8ff' : '#ffe39a');
    nextSpecial(p);
    return true;
  }
  function nextSpecial(p) {
    const name = p.specSeq && p.specSeq.shift(), o = foe(p);
    if (!name) {
      if (p.specSuper) {
        p.specSuper = false; p.hitSet = new Set(); S.shake = 12; S.tintT = 0.2; S.tint = p.hero.aura;
        S.fx.push({ k: 'blue', x: p.x, y: p.y, h: 90 * p.s, t: 0, life: 0.55, big: true, r0: 0, col: p.hero.aura }); dust(p.x, p.y, 16);
        hitTargets(p, o, ATK.sp_blast);
      }
      return false;
    }
    p.face = Math.sign(o.x - p.x) || p.face;
    startAttack(p, name, ATK[name].dur / Math.sqrt(p.hero.atkSpeed)); p.named = null;
    if (ATK[name].quake) { S.shake = 9; dust(p.x, p.y, 16); sfx('heavy'); }
    p.evade = Math.max(p.evade, p.atkDur + 0.08); // স্পেশালের মাঝে কেউ থামাতে পারে না
    return true;
  }

  function damage(t, dmg, dir, knock, kb, vz) {
    if (t.state === 'victory' || t.inv > 0) return false;
    if (t.evade > 0) {
      if (!t.dodged && t.state === 'dodge') { // একদম শেষ মুহূর্তে সরে গেছে
        t.dodged = true; t.counter = 1; S.slow = Math.max(S.slow, 0.25); t.power = Math.min(100, t.power + 10);
        addText(t.x, t.y, 176, 'PERFECT DODGE!', '#9fe8ff'); if (t.side === 0) S.score += 30;
      }
      return false;
    }
    const air = t.state === 'down' && t.z > 0;
    if (t.state === 'down' && !air) return false; // মাটিতে পড়ে থাকলে মারা যায় না
    if (air) { if (t.jug >= 6) return false; t.jug++; } // শূন্যে বড়জোর ছয়টা মার
    t.hp = Math.max(S.training ? 1 : 0, t.hp - dmg); t.flash = 0.12;
    t.cmb = (t.cmb || 0) + 1; t.cmbDmg = (t.cmb > 1 ? t.cmbDmg : 0) + dmg;
    S.cshow[1 - t.side] = { n: t.cmb, t: 1.7, dmg: t.cmbDmg };
    t.power = Math.min(100, t.power + 3);
    if (t.hp <= 0 || knock || air) {
      t.state = 'down'; t.st = 0; t.anim = 'down'; t.face = -dir;
      if (air && !knock && t.hp > 0) { t.vx = dir * 30; t.vz = Math.max(t.vz, 330); } // শূন্যে থাকতে মারলে আবার একটু ওপরে ওঠে
      else { t.vx = dir * (kb || 230); t.vz = vz || 360; }
      t.z = Math.max(t.z, 1);
      if (t.hp <= 0) { t.vz = Math.max(t.vz, 430); t.vx = dir * Math.max(kb || 0, 280); endRound(1 - t.side, 'ko'); }
    } else {
      t.state = 'hurt'; t.st = 0; t.anim = 'hurt'; t.push = dir * (95 + Math.min(dmg, 16) * 6); t.face = -dir;
      t.hurtV = rnd(-1, 1); t.hurtDur = dmg >= 11 ? 0.44 : 0.32; t.heavyHurt = dmg >= 11;
    }
    return true;
  }
  // ঠেকানো। ঠিক সময়ে ঠেকালে প্রতিপক্ষ টলে যায়, পরের মারে বেশি জোর। স্পেশাল ঠেকানো যায় না
  function tryBlock(e, t, atk, dir, dmg, knock) {
    if (t.state !== 'guard' || t.face !== -dir || atk.sp) return false;
    const bx = lerp(e.x, t.x, 0.68), bh = (atk.h || 120) * (t.s || 1);
    sfx('block'); S.fx.push({ k: 'flash', x: bx, y: t.y, h: bh, t: 0, life: 0.08 }); dust2(bx, t.y, bh, 3); S.hitstop = 0.05;
    if (t.st < 0.18 && (t.ctrl === 'human' || Math.random() < 0.08 * t.lvl)) {
      t.parry = 0.25; t.counter = 1; S.slow = 0.16; t.power = Math.min(100, t.power + 8); if (t.side === 0) S.score += 40;
      e.state = 'hurt'; e.anim = 'hurt'; e.hurtAt = 'mid'; e.st = -0.4; e.hurtDur = 0.32; e.push = -dir * 90; e.special = false; e.specSeq = null;
      addText(t.x, t.y, 176, 'PARRY! Strike back!', '#ffe39a');
      return true;
    }
    t.push = dir * (knock ? 260 : 130); t.hp = Math.max(1, t.hp - Math.max(1, Math.round(dmg * (knock ? 0.2 : 0.08)))); t.power = Math.min(100, t.power + 1.5);
    return true;
  }
  function hitTargets(e, t, atk) {
    if (e.hitSet.has(t) || t.state === 'victory') return false;
    const range = (atk.range || 60) + (atk.foot || !e.weapon ? e.hero.reach : 0);
    const dx = (t.x - e.x) * e.face, dz = (t.z || 0) - (e.z || 0), reachZ = t.state === 'down' ? 150 : (atk.h || 100) > 126 ? 170 : (atk.h || 100) > 90 ? 110 : 60;
    const okX = atk.around ? Math.abs(t.x - e.x) < range : dx > -14 && dx < range * (e.s || 1);
    if (!okX || dz > reachZ || dz < -80) return false;
    e.hitSet.add(t);
    const dir = atk.around ? Math.sign(t.x - e.x) || 1 : e.face;
    const pw = e.hero.power * (atk.foot ? e.hero.kickPow : 1), scale = Math.max(0.45, 1 - Math.max(0, (t.cmb || 0) - 1) * 0.08); // লম্বা কম্বোয় প্রতিটা মার একটু হালকা
    const dmg = Math.max(1, Math.round(atk.dmg * pw * (e.counter > 0 ? 1.5 : 1) * (atk.sp && e.specSuper ? 1.5 : 1) * scale));
    const knock = atk.knock || (e.state === 'attack' && e.combo === 3 && !atk.sp);
    if (tryBlock(e, t, atk, dir, dmg, knock)) return true;
    t.hurtAt = atk.h > 126 ? 'hi' : atk.h < 70 ? 'low' : 'mid';
    if (!damage(t, dmg, dir, knock, atk.kb || 0, atk.vz || 0)) return false;
    hitSfx({ heavy: knock, blue: !atk.foot || atk.sp, combo: Math.min(3, t.cmb) });
    const bx = t.x - dir * 12, bh = (t.z || 0) + (atk.h || 122) * (t.s || 1);
    thud(bx, t.y, bh, dir, knock);
    auraHit(bx, t.y, bh, knock || e.counter > 0 || (atk.sp && e.specSuper), e.hero.aura);
    if (!atk.around) e.push = (e.push || 0) - dir * (knock ? 60 : 30);
    e.counter = 0;
    S.hitstop = Math.max(S.hitstop, atk.multi ? 0.02 : knock ? 0.09 : 0.05); if (knock) S.shake = Math.max(S.shake, 6);
    const was = e.power; e.power = Math.min(100, e.power + (e.special ? 1 : knock ? 7 : 4));
    if (e.side === 0) {
      S.score += 10 + dmg + (t.cmb >= 3 ? t.cmb * 5 : 0);
      if (was < 50 && e.power >= 50) addText(e.x, e.y, 214, 'SPECIAL READY!', '#ffe39a');
      else if (was < 100 && e.power >= 100) { addText(e.x, e.y, 214, 'SUPER READY!', '#9fe8ff'); sfx('pickup'); }
    }
    if (e.named && !e.namedShown) { e.namedShown = true; addText(t.x, t.y, 206, e.named + '!', '#ffd36b'); if (e.side === 0) S.score += 150; }
    return true;
  }
  // খালি হাতের আঘাত: কাপড়ের ধুলো আর ঘামের ছিটে
  function dust2(x, y, h, n) { for (let i = 0; i < n; i++) S.fx.push({ k: 'dust', x: x + rnd(-6, 6), y, h: h + rnd(-8, 8), vx: rnd(-40, 40), vh: rnd(0, 40), t: 0, life: rnd(0.2, 0.36), r: rnd(3, 6) }); }
  function thud(x, y, h, dir, big) {
    dust2(x, y, h, big ? 7 : 4);
    for (let i = 0; i < (big ? 12 : 6); i++) S.fx.push({ k: 'sweat', x, y, h: h + rnd(-6, 10), vx: dir * rnd(40, 260), vh: rnd(-20, 220), t: 0, life: rnd(0.18, 0.34), r: rnd(0.7, 1.7) });
    S.fx.push({ k: 'flash', x, y, h, t: 0, life: big ? 0.09 : 0.06 });
  }
  // মার লাগলে মারকুটের নিজের রঙের শক্তির ঝলক
  function auraHit(x, y, h, big, col) {
    S.fx.push({ k: 'blue', x, y, h, t: 0, life: big ? 0.36 : 0.24, big, r0: Math.random() * 6, col });
    for (let i = 0; i < (big ? 14 : 8); i++) S.fx.push({ k: 'spark', col, x, y, h, vx: rnd(-360, 360), vh: rnd(-260, 340), t: 0, life: rnd(0.15, 0.34) });
    if (big) { S.tintT = 0.14; S.tint = col; }
  }
  function dust(x, y, n = 6) { for (let i = 0; i < n; i++) S.fx.push({ k: 'dust', x: x + rnd(-20, 20), y, h: rnd(0, 10), vx: rnd(-50, 50), vh: rnd(10, 40), t: 0, life: rnd(0.4, 0.7), r: rnd(6, 12) }); }
  function addText(x, y, h, text, col) { S.fx.push({ k: 'text', x, y, h, t: 0, life: 1.1, text, col }); }

  function physicsDown(e, dt) {
    e.x += e.vx * dt; e.z += e.vz * dt; e.vz -= GRAV * dt;
    if (e.z <= 0) {
      if (e.vz < -200) { dust(e.x - e.face * 40, e.y, 5); sfx('drop'); e.vz = -e.vz * 0.25; e.vx *= 0.4; if (Math.abs(e.vz) < 60) e.vz = 0; }
      else { e.vz = 0; e.vx = 0; }
      e.z = Math.max(0, e.z);
    }
    if (e.z === 0 && e.vz === 0) { e.st += dt; e.jug = 0; }
  }
  function updateCommon(e, dt) {
    e.flash = Math.max(0, e.flash - dt);
    e.inv = Math.max(0, e.inv - dt);
    if (e.push) { e.x += e.push * dt; e.push *= Math.exp(-dt * 12); if (Math.abs(e.push) < 2) e.push = 0; }
    const target = e.state === 'down' ? -Math.PI / 2 * 0.96 : 0;
    e.rot += (target - e.rot) * Math.min(1, dt * 12);
  }
  const STEP = 107;
  function stride(e, dist, dt) {
    if (!dist) { e.ph += dt * 2; return; }
    e.amp = lerp(e.amp || 1, clamp(Math.abs(dist) / (dt || 0.016) / (e.s * 125), 0.8, 1.3), 0.15);
    const a = e.ph; e.ph += (dist * 6.28319) / (STEP * e.amp * e.s);
    if (Math.floor(a / Math.PI) !== Math.floor(e.ph / Math.PI)) footfall(e);
  }
  function footfall(e) {
    const k = S.bg && S.bg.kind;
    if (e.side === 0) sfx(k === 'fair' || k === 'arena' ? 'stepWood' : k === 'beach' || k === 'bamboo' ? 'stepMud' : 'step');
    if (k !== 'beach' && k !== 'bamboo') return; // বালি আর মাটিতে পায়ের কাছে ছিটে
    for (let i = 0; i < 3; i++) S.fx.push({ k: 'splat', x: e.x + rnd(-8, 12), y: e.y, h: 2, vx: rnd(-45, 45), vh: rnd(40, 110), t: 0, life: 0.32, r: rnd(0.8, 1.9) });
  }

  function updateFighter(p, o, pad, dt) {
    updateCommon(p, dt);
    p.comboT -= dt; p.counter = Math.max(0, (p.counter || 0) - dt); p.parry = Math.max(0, (p.parry || 0) - dt);
    p.evade = Math.max(0, p.evade - dt); p.dashT = Math.max(0, p.dashT - dt); if (!pad.x) p.dodgeLock = false;
    if (p.special && p.state !== 'attack') { p.special = false; p.specSeq = null; p.specSuper = false; }
    // সামলে নিলে কম্বো শেষ
    if (p.cmb && (p.state === 'idle' || p.state === 'walk' || p.state === 'guard' || p.state === 'jump' || p.state === 'dodge' || p.state === 'attack' || (p.state === 'down' && p.z === 0 && p.vz === 0))) p.cmb = 0;
    const toward = Math.sign(o.x - p.x) || p.face, h = p.hero, sp = h.speed;
    switch (p.state) {
      case 'idle': case 'walk': {
        p.face = toward;
        if (pad.jump) { p.state = 'jump'; p.vz = 600; p.air = null; p.anim = 'jump'; p.vx = pad.x * sp * 1.15; p.mx = 0; dust(p.x, p.y, 2); break; }
        if (pad.spec && special(p)) break;
        if (pad.dodge) { startDodge(p, pad.x ? Math.sign(pad.x) : -p.face); break; }
        if (pad.atk && p.dashT > 0) { dashAttack(p, 'punch'); break; }
        if (pad.kick && p.dashT > 0) { dashAttack(p, 'kick'); break; }
        if (pad.atk) { doAttack(p, 'punch', pad); break; }
        if (pad.kick) { doAttack(p, 'kick', pad); break; }
        if (pad.guard) { p.mx = 0; p.state = 'guard'; p.st = 0; p.anim = 'guard'; p.dodgeLock = !!pad.x; break; }
        // শরীরের ওজন: চলা শুরু আর থামা একটু সময় নেয়; পেছনে হাঁটা একটু ধীর
        p.mx = lerp(p.mx || 0, pad.x, Math.min(1, dt * 14));
        const v = p.mx * sp * (p.mx * p.face < 0 ? 0.78 : 1), moving = Math.abs(p.mx) > 0.12;
        p.x += v * dt;
        p.state = moving ? 'walk' : 'idle'; p.anim = p.state;
        stride(p, moving ? v * p.face * dt : 0, dt);
        break;
      }
      case 'guard':
        p.st += dt; p.ph += dt * 2; p.face = toward;
        if (pad.jump) { p.state = 'jump'; p.vz = 600; p.air = null; p.anim = 'jump'; p.vx = pad.x * sp; break; }
        if (pad.dodge || (Math.abs(pad.x) > 0.5 && !p.dodgeLock)) { startDodge(p, Math.sign(pad.x) || -p.face); break; } // ব্লক + ডানে/বাঁয়ে
        if (pad.atk) { doAttack(p, 'punch', pad); break; }
        if (pad.kick) { doAttack(p, 'kick', pad); break; }
        if (pad.spec && special(p)) break;
        if (!pad.guard && p.parry <= 0) { p.state = 'idle'; p.anim = 'idle'; }
        break;
      case 'dodge': {
        p.st += dt; const k = Math.max(0, 1 - p.st / 0.3);
        p.x += p.dodgeDir * 600 * k * dt; p.ph += dt * 20;
        if (p.st > 0.05 && p.st < 0.25 && Math.random() < 0.5) dust(p.x - p.dodgeDir * 20, p.y, 1);
        if (pad.atk) p.buffered = 'punch'; else if (pad.kick) p.buffered = 'kick';
        if (p.st >= 0.3) {
          p.dashT = 0.35;
          if (p.buffered) dashAttack(p, p.buffered);
          else { p.state = 'idle'; p.anim = 'idle'; }
        }
        break;
      }
      case 'jump': {
        if (pad.x) p.vx = lerp(p.vx, pad.x * sp, Math.min(1, dt * 2));
        p.x += p.vx * dt; p.vz -= GRAV * dt; p.z += p.vz * dt;
        if (!p.air && (pad.atk || pad.kick)) { p.air = pad.kick ? 'jumpkick' : 'airpunch'; p.anim = p.air; p.hitSet = new Set(); p.named = null; sfx('swing'); }
        if (p.air) hitTargets(p, o, ATK[p.air]);
        if (p.z <= 0) { p.z = 0; p.vz = 0; p.state = 'idle'; p.anim = 'idle'; p.face = toward; dust(p.x, p.y, 3); }
        break;
      }
      case 'attack': {
        p.st += dt; p.at = Math.min(1, p.st / p.atkDur);
        const a = ATK[p.atkName];
        if (pad.atk) p.buffered = 'punch'; else if (pad.kick) p.buffered = 'kick';
        lunge(p, o, a, dt);
        if (a.multi && a.multi[p.multi] != null && p.at >= a.multi[p.multi]) { p.multi++; p.hitSet = new Set(); sfx('swing'); }
        if (p.at >= a.a0 && p.at <= a.a1) hitTargets(p, o, a);
        if (p.special && p.at > Math.min(0.9, a.a1 + 0.14)) { if (nextSpecial(p)) break; p.special = false; }
        const chain = p.buffered && p.combo < 3 && !FINISHERS[p.atkName];
        if (chain && p.at > a.a1 + 0.16) { p.comboT = 1; doAttack(p, p.buffered, pad); break; } // এক মার থেকে সোজা পরের মারে
        if (pad.dodge && p.at > a.a1 && !p.special) { startDodge(p, pad.x ? Math.sign(pad.x) : -p.face); break; }
        if (p.st >= p.atkDur) {
          const buf = p.buffered;
          p.state = 'idle'; p.anim = 'idle'; p.comboT = 0.3;
          if (FINISHERS[p.atkName]) { p.combo = 0; p.comboT = 0; if (buf && !p.special) { p.face = toward; doAttack(p, buf, pad); } } // শেষ মারের পরেও চাপা থাকলে নতুন ধারা শুরু
        }
        break;
      }
      case 'hurt':
        p.st += dt; if (p.st > (p.hurtDur || 0.32)) { p.state = 'idle'; p.anim = 'idle'; }
        break;
      case 'down':
        physicsDown(p, dt);
        if (p.st > 0.7 && p.hp > 0) { p.state = 'getup'; p.st = 0; p.anim = 'getup'; }
        break;
      case 'getup':
        p.st += dt; if (p.st > 0.4) { p.state = 'idle'; p.anim = 'idle'; p.inv = 0.45; }
        break;
      case 'victory':
        p.ph += dt; p.face = toward; p.anim = 'victory';
        break;
    }
    // পর্দার বাইরে যেতে পারে না, দুজনের দূরত্বও পর্দার চেয়ে বেশি হয় না
    p.x = clamp(p.x, o.x - (W - 90), o.x + (W - 90));
    p.x = clamp(p.x, 40, ARENA - 40);
  }
  // দুজনে একে অন্যের গায়ে ঢুকে যায় না (লাফিয়ে ওপর দিয়ে যাওয়া যায়)
  function separate(a, b) {
    if (Math.abs(a.z - b.z) > 70 || a.state === 'down' || b.state === 'down') return;
    const minD = 58 * (a.s + b.s) / 2, dx = b.x - a.x;
    if (Math.abs(dx) >= minD) return;
    const push = (minD - Math.abs(dx)) / 2, s = Math.sign(dx) || (a.face > 0 ? 1 : -1);
    a.x -= s * push; b.x += s * push;
    if (a.x < 40 || b.x < 40) { const d = 40 - Math.min(a.x, b.x); a.x += d; b.x += d; }
    if (a.x > ARENA - 40 || b.x > ARENA - 40) { const d = Math.max(a.x, b.x) - (ARENA - 40); a.x -= d; b.x -= d; }
  }

  function endRound(w, why) {
    if (S.phase !== 'fight') return;
    S.phase = 'ko'; S.phaseT = 0; S.winner = w; S.why = why; S.wins[w]++;
    const Wf = S.f[w];
    S.perfect = Wf.hp >= Wf.maxHp; S.bonus = 0;
    if (why === 'ko') { S.slow = 1.2; S.shake = 10; sfx('ko'); } else sfx('gong');
    if (w === 0) { S.bonus = 1000 + Math.round(S.timer) * 20 + Math.round((Wf.hp / Wf.maxHp) * 1000) + (S.perfect ? 2000 : 0); S.score += S.bonus; }
  }
  function nextRoundOrMatch() {
    if (S.wins[0] >= 2) {
      if (S.matchIdx >= S.order.length - 1) { gameOver(true); return; }
      S.matchIdx++; S.score += 500; goVS();
    } else if (S.wins[1] >= 2) gameOver(false);
    else { S.round++; startRound(); }
  }
  const TIPS = ['Punch 4 times — the last hit knocks down', 'Punch, Punch, Kick — Rising Launcher, then keep hitting in the air!', 'Kick, Kick, Punch — Hammer Blow sends them flying',
    'Down + Punch: Uppercut     Down + Kick: Leg Sweep', 'Double-tap forward (or Block + forward) to dash, then Punch or Kick', 'Block just before a hit lands to PARRY', 'Special at 50% power — SUPER at 100%'];

  function updateMatch(dt) {
    const [a, b] = S.f;
    S.phaseT += dt;
    if (a.ctrl === 'ai') aiThink(a, b, pads[0], dt); else readHuman(pads[0]);
    if (b.ctrl === 'ai') aiThink(b, a, pads[1], dt); else clearPad(pads[1]);
    if (S.phase !== 'fight') { clearPad(pads[0]); clearPad(pads[1]); }
    updateFighter(a, b, pads[0], dt); updateFighter(b, a, pads[1], dt);
    separate(a, b);
    const want = clamp((a.x + b.x) / 2 - W / 2, 0, ARENA - W);
    S.camX += (want - S.camX) * Math.min(1, dt * 5);
    S.f.forEach((f) => { f.hpShow = f.hpShow > f.hp ? Math.max(f.hp, f.hpShow - f.maxHp * 0.45 * dt * (f.state === 'hurt' || f.state === 'down' ? 0.25 : 1)) : f.hp; });
    if (S.phase === 'intro') { if (S.phaseT > 2.1) { S.phase = 'fight'; S.phaseT = 0; sfx('go'); } }
    else if (S.phase === 'fight') {
      if (S.training) { // অনুশীলন: কেউ হারে না, শক্তি দ্রুত ভরে
        a.power = Math.min(100, a.power + 22 * dt);
        b.calmT = b.state === 'idle' && !b.cmb ? b.calmT + dt : 0;
        if (b.calmT > 0.8) b.hp = b.maxHp;
        if (a.hp < a.maxHp && a.state === 'idle') a.hp = a.maxHp;
        S.tipT += dt;
      } else {
        S.timer -= dt;
        if (S.timer <= 0) { S.timer = 0; endRound(a.hp / a.maxHp >= b.hp / b.maxHp ? 0 : 1, 'time'); }
      }
    } else if (S.phase === 'ko') {
      const w = S.f[S.winner];
      if (S.phaseT > 1.3 && (w.state === 'idle' || w.state === 'walk' || w.state === 'guard')) { w.state = 'victory'; w.anim = 'victory'; if (w.side === 0) sfx('win'); }
      if (S.phaseT > 3.6) nextRoundOrMatch();
    }
  }
  function updateFx(dt) {
    for (const f of S.fx) {
      f.t += dt;
      if (f.k === 'spark' || f.k === 'dust' || f.k === 'splat' || f.k === 'sweat') {
        f.x += f.vx * dt; f.h += f.vh * dt;
        if (f.k !== 'dust') f.vh -= 600 * dt;
      } else if (f.k === 'text') f.h += 40 * dt;
    }
    S.fx = S.fx.filter((f) => f.t < f.life);
    S.tintT = Math.max(0, S.tintT - dt); S.superT = Math.max(0, S.superT - dt);
    S.cshow.forEach((c) => { if (c) c.t -= dt; });
  }

  /* ================================================================ আঁকা */
  function smoothPose(e) {
    const t = poseFor(e), p = e.pose, dt = S.time - (e.poseT || 0);
    e.poseT = S.time;
    if (!p || dt > 0.3 || dt < 0) return (e.pose = t);
    const fast = e.state === 'attack' || e.state === 'hurt' || e.state === 'guard' || e.state === 'dodge' || e.anim === 'jumpkick' || e.anim === 'airpunch';
    const a = 1 - Math.exp(-dt * (e.state === 'attack' ? 75 : fast ? 42 : e.state === 'walk' ? 26 : 11));
    p.lean = lerp(p.lean, t.lean, a); p.head = lerp(p.head, t.head, a);
    ['ua', 'ea', 'th', 'kn'].forEach((k) => { p[k][0] = lerp(p[k][0], t[k][0], a); p[k][1] = lerp(p[k][1], t[k][1], a); });
    p.calm = t.calm; ['pr', 'hy', 'aw'].forEach((k) => { p[k] = lerp(p[k] || 0, t[k] || 0, a); }); p.an = [0, 1].map((i) => lerp(p.an ? p.an[i] : 0, t.an ? t.an[i] : 0, a));
    p.hands = t.hands; p.turn = t.turn; p.hop = lerp(p.hop || 0, t.hop || 0, a);
    if (p.wa != null && t.wa != null) p.wa += Math.round((t.wa - p.wa) / 6.2832) * 6.2832 * (e.state === 'attack' ? 0 : 1);
    p.wa = p.wa == null || t.wa == null ? t.wa : lerp(p.wa, t.wa, a);
    return p;
  }
  const rgb = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const light = (c, k = 0.55) => c.map((v) => Math.round(v + (255 - v) * k));
  function drawFighter(e) {
    const sx = e.x - S.camX, sy = e.y, col = e.hero.aura, lc = light(col);
    const after = () => {
      // দ্রুত হাত-পায়ের পেছনে হালকা ঝাপসা রেখা
      const A = e.state === 'attack' && ATK[e.atkName];
      if (A && e.tips && e.at > A.a0 - 0.16 && e.at < A.a1 + 0.06) {
        const q = A.foot ? e.tips.foot : A.back ? e.tips.h0 : e.tips.h1, tr = e.trail || (e.trail = []);
        tr.push([e.x + q[0], sy + q[1]]); if (tr.length > 6) tr.shift();
        g.lineCap = 'round';
        for (let i = 1; i < tr.length; i++) {
          g.strokeStyle = `rgba(255,248,232,${0.05 * i})`; g.lineWidth = (A.foot ? 3 : 2.2) * i * e.s * 0.7;
          g.beginPath(); g.moveTo(tr[i - 1][0] - S.camX, tr[i - 1][1]); g.lineTo(tr[i][0] - S.camX, tr[i][1]); g.stroke();
        }
      } else if (e.trail) e.trail = null;
      // মুঠিতে (স্পেশালে পায়েও) নিজের রঙের শক্তির আলো
      const GA = e.tips ? (e.state === 'attack' ? ATK[e.atkName] : e.state === 'jump' && e.air === 'airpunch' ? ATK.airpunch : null) : null;
      if (GA && (!GA.foot || GA.sp)) {
        const at = e.state === 'jump' ? 0.5 : e.at, q = GA.foot ? e.tips.foot : GA.back ? e.tips.h0 : e.tips.h1, hx = sx + q[0], hy = sy + q[1];
        const on = at >= GA.a0 - 0.1 && at <= GA.a1 + 0.12, grow = clamp(at / Math.max(0.05, GA.a0), 0, 1), big = GA.knock || e.counter > 0 || (GA.sp && e.specSuper) ? 1.45 : 1;
        const r = (on ? 34 + Math.sin(S.time * 60) * 4 : 9 + grow * 15) * big * e.s;
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        const tr = e.trail;
        if (on && tr && tr.length > 1) for (let i = 1; i < tr.length; i++) {
          const x0 = tr[i - 1][0] - S.camX, y0 = tr[i - 1][1], x1 = tr[i][0] - S.camX, y1 = tr[i][1];
          g.strokeStyle = rgb(col, 0.12 * i); g.lineWidth = 9 * i * e.s * big; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
          g.strokeStyle = rgb(lc, 0.1 * i); g.lineWidth = 2 * i * e.s; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        }
        const gr = g.createRadialGradient(hx, hy, 0, hx, hy, r);
        gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.22, rgb(lc, 0.8)); gr.addColorStop(0.6, rgb(col, 0.3)); gr.addColorStop(1, rgb(col, 0));
        g.fillStyle = gr; g.beginPath(); g.arc(hx, hy, r, 0, 7); g.fill();
        if (!on) for (let i = 0; i < 4; i++) { // শক্তি জমা হচ্ছে: চারদিক থেকে আলোর কণা মুঠিতে ঢোকে
          const a = S.time * 9 + i * 1.571, d = (1 - grow) * 26 * e.s + 6;
          g.fillStyle = rgb(lc, 0.8); g.beginPath(); g.arc(hx + Math.cos(a) * d, hy + Math.sin(a) * d, 1.8, 0, 7); g.fill();
        }
        g.restore();
      }
      if (e.power >= 100 && S.phase === 'fight') { // সুপার তৈরি: পায়ের কাছে নিজের রঙের আভা
        g.save(); g.globalCompositeOperation = 'lighter'; g.translate(sx, sy); g.scale(1, 0.25);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, 70 * e.s); gr.addColorStop(0, rgb(col, 0.32 + 0.12 * Math.sin(S.time * 8))); gr.addColorStop(1, rgb(col, 0));
        g.fillStyle = gr; g.fillRect(-80 * e.s, -80 * e.s, 160 * e.s, 160 * e.s); g.restore();
      }
    };
    const pose = smoothPose(e);
    const blink = e.inv > 0 && e.state !== 'down' ? 0.72 + 0.28 * Math.sin(S.time * 22) : 1;
    const lying = e.state === 'down', tilt = Math.abs(Math.sin(e.rot));
    const act0 = e.state === 'attack' || e.state === 'jump';
    let face = e.face, yaw = 0;
    // সত্যি ঘুরে দাঁড়ায়: এক পাশ থেকে আরেক পাশে যেতে শরীর ক্যামেরার সামনে দিয়ে ঘোরে
    if (hgl !== null) {
      const tg = face > 0 ? 0 : 1, dt = clamp(S.time - (e.hdT || 0), 0, 0.1), sq = act0 ? 0.3 : 0.52; e.hdT = S.time;
      e.hd = e.hd == null ? tg : e.hd + (tg - e.hd) * (1 - Math.exp(-dt * (act0 ? 34 : 15))); e.sq = e.sq == null ? sq : e.sq + (sq - e.sq) * (1 - Math.exp(-dt * 12));
      const psi = lerp(e.sq, Math.PI - e.sq, e.hd); face = psi > Math.PI / 2 ? -1 : 1; yaw = (face < 0 ? Math.PI - psi : psi) + (pose.turn || 0) * 6.28319;
    } else if (pose.turn) { const c = Math.cos(pose.turn * 6.2832); face *= Math.abs(c) < 0.42 ? (c < 0 ? -0.42 : 0.42) : c; }
    const z = (e.z || 0) + (pose.hop || 0) * e.s;
    const big = Math.max(1, e.s), act = e.state === 'attack' || e.state === 'jump' || e.anim === 'victory';
    const hw = e.weapon === 'lathi' ? 175 : tilt > 0.1 ? 240 : act || e.state === 'hurt' ? 128 : 90;
    const up = e.weapon === 'lathi' ? 290 : act ? 230 : 188;
    lit(sx, sy, { hw: (tilt > 0.1 ? Math.max(hw, 240) : hw) * big, up: up * big + (lying ? 0 : z), dn: tilt > 0.05 ? 84 : 16, cx: -Math.sign(face) * 74 * e.s * tilt, cr: (32 + 56 * tilt) * e.s,
      lift: lying ? e.z + 10 * e.s * tilt : 0, alpha: blink, flash: e.flash > 0.05, mud: tilt > 0.1 || (S.bg.kind !== 'bamboo' && S.bg.kind !== 'beach') ? 0 : 40, after, pre: true }, () =>
      { e.tips = drawPerson(0, 0, e.look, pose, face, e.s, { z: lying ? 0 : z, rot: e.rot, weapon: e.weapon, ph: e.ph, yaw }); });
  }
  function drawFx(f) {
    const sx = f.x - S.camX, sy = f.y - f.h, a = 1 - f.t / f.life;
    if (f.k === 'spark') {
      g.strokeStyle = f.col ? rgb(light(f.col, 0.3 + Math.random() * 0.4), a) : `rgba(255,${200 + Math.random() * 55 | 0},120,${a})`; g.lineWidth = f.col ? 1.8 : 1.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - f.vx * 0.022, sy + f.vh * 0.022); g.stroke();
    } else if (f.k === 'flash') {
      const r = 8 + f.t * 170, gr = g.createRadialGradient(sx, sy, 0, sx, sy, r);
      gr.addColorStop(0, `rgba(255,255,230,${a})`); gr.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
    } else if (f.k === 'dust') {
      const r = f.r * (1.6 + f.t * 4); g.globalAlpha = a * 0.6; g.drawImage(puff(), sx - r, sy - r * 0.8, r * 2, r * 1.6); g.globalAlpha = 1;
    } else if (f.k === 'splat' || f.k === 'sweat') {
      g.fillStyle = f.k === 'sweat' ? `rgba(236,244,250,${a * 0.75})` : `rgba(${SC.mud},${a})`; g.beginPath(); g.arc(sx, sy, f.r, 0, 7); g.fill();
    } else if (f.k === 'blue') {
      const c = f.col || [60, 140, 255], lc = light(c), u = f.t / f.life, R = (f.big ? 100 : 62) * (0.35 + u * 0.9);
      g.save(); g.globalCompositeOperation = 'lighter';
      const gr = g.createRadialGradient(sx, sy, 0, sx, sy, R);
      gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.25, rgb(lc, a * 0.85)); gr.addColorStop(1, rgb(c, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(sx, sy, R, 0, 7); g.fill();
      g.strokeStyle = rgb(lc, a); g.lineWidth = 1 + 3.5 * a; g.beginPath(); g.ellipse(sx, sy, R * 1.25, R * 0.55, 0, 0, 7); g.stroke();
      g.strokeStyle = rgb(light(c, 0.8), a); g.lineWidth = 1.6;
      for (let i = 0; i < (f.big ? 8 : 5); i++) { const an = f.r0 + i * 6.283 / (f.big ? 8 : 5), r1 = R * 0.45, r2 = R * (1.1 + (i % 2) * 0.35); g.beginPath(); g.moveTo(sx + Math.cos(an) * r1, sy + Math.sin(an) * r1); g.lineTo(sx + Math.cos(an) * r2, sy + Math.sin(an) * r2); g.stroke(); }
      g.restore();
    } else if (f.k === 'text') {
      g.globalAlpha = Math.min(1, a * 2); g.font = `bold 18px ${FONT}`; g.textAlign = 'center';
      g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(f.text, sx, sy); g.fillStyle = f.col; g.fillText(f.text, sx, sy); g.globalAlpha = 1;
    }
  }

  let HW_ = W, HH_ = H;
  let IN_FRAME = false;
  try { IN_FRAME = window.self !== window.top; } catch (e) { IN_FRAME = true; }
  const specBtn = document.querySelector('#touch .btns button.spec'); let specFull = false;
  function txt(s, x, y, al, col, size, lw = 4, mw) {
    g.font = `bold ${size}px ${FONT}`; g.textAlign = al; g.lineWidth = lw; g.strokeStyle = 'rgba(0,0,0,.72)'; g.lineJoin = 'round';
    if (mw) { g.strokeText(s, x, y, mw); g.fillStyle = col; g.fillText(s, x, y, mw); } else { g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }
  }
  function hpBar(f, x, y, w, right) {
    const h = 16, fs = clamp(f.hpShow / f.maxHp, 0, 1), fh = clamp(f.hp / f.maxHp, 0, 1), at = (fr) => (right ? x + w - w * fr : x);
    g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.roundRect(x - 3, y - 3, w + 6, h + 6, 6); g.fill();
    g.fillStyle = '#3a1512'; g.fillRect(x, y, w, h);
    g.fillStyle = '#ff4a2a'; g.fillRect(at(fs), y, w * fs, h); // সদ্য হারানো জীবন একটু পরে মিলিয়ে যায়
    const low = fh < 0.3, gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, low ? '#ffa07a' : '#ffe680'); gr.addColorStop(1, low ? '#d8401a' : '#e8901a');
    g.fillStyle = gr; g.fillRect(at(fh), y, w * fh, h);
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(at(fh), y, w * fh, h / 3);
  }
  function powerBar(f, x, y, w, right) {
    const h = 9, fr = clamp(f.power / 100, 0, 1), full = f.power >= 100, half = f.power >= 50, c = f.hero.aura, blink = full && Math.floor(S.time * 5) % 2 === 0;
    g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.roundRect(x - 3, y - 3, w + 6, h + 6, 5); g.fill();
    g.fillStyle = 'rgba(30,34,46,.9)'; g.fillRect(x, y, w, h);
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, blink ? '#ffffff' : rgb(light(c, 0.5), 1)); gr.addColorStop(1, rgb(c, 1));
    g.fillStyle = gr; g.fillRect(right ? x + w - w * fr : x, y, w * fr, h);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + w / 2 - 1, y - 2, 2, h + 4); // অর্ধেকে স্পেশাল
    txt(full ? 'SUPER!' : half ? 'SPECIAL' : 'POWER', right ? x + w : x, y - 6, right ? 'right' : 'left', full ? '#ffffff' : half ? rgb(light(c, 0.4), 1) : '#b8c0cc', 11, 3);
  }
  const PRAISE = [[12, 'INCREDIBLE!'], [8, 'AWESOME!'], [5, 'GREAT!'], [3, 'NICE!']];
  function drawHUD() {
    const [a, b] = S.f; if (!a) return;
    const Wd = HW_, ml = IN_FRAME ? 52 : 12, mr = 12, tw = 62, bw = (Wd - ml - mr - tw - 16) / 2;
    hpBar(a, ml, 14, bw, false); hpBar(b, Wd - mr - bw, 14, bw, true);
    txt(a.hero.name, ml, 50, 'left', '#ffffff', 15, 3); txt(b.hero.name, Wd - mr, 50, 'right', b.hero.boss ? '#ff8a7a' : '#ffffff', 15, 3);
    if (!S.training) for (let i = 0; i < 2; i++) [[ml + bw - 8 - i * 18, S.wins[0] > i], [Wd - mr - bw + 8 + i * 18, S.wins[1] > i]].forEach(([x, on]) => {
      g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(x, 44, 7, 0, 7); g.fill();
      g.fillStyle = on ? '#ffd36b' : 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(x, 44, 5, 0, 7); g.fill();
    });
    const tx = ml + bw + 8 + tw / 2;
    g.fillStyle = 'rgba(8,10,14,.78)'; g.beginPath(); g.roundRect(tx - tw / 2, 6, tw, 40, 10); g.fill();
    txt(S.training ? '∞' : bn(Math.ceil(S.timer)), tx, 37, 'center', !S.training && S.timer < 10 ? '#ff6a5a' : '#ffffff', 28, 3);
    txt(S.training ? 'TRAINING' : 'SCORE ' + bn(S.score), tx, 62, 'center', '#ffd36b', 11, 3);
    const pw = Math.min(210, bw * 0.85);
    powerBar(a, ml, HH_ - 22, pw, false); powerBar(b, Wd - mr - pw, HH_ - 22, pw, true);
    // টানা মারের গোনা
    [0, 1].forEach((side) => {
      const c = S.cshow[side]; if (!c || c.n < 2 || c.t <= 0) return;
      const x = side ? Wd - mr : ml, al = side ? 'right' : 'left', pop = 1 + Math.max(0, c.t - 1.45) * 1.8, col = c.n >= 8 ? '#ff7a4a' : c.n >= 5 ? '#ffd36b' : '#ffffff';
      g.save(); g.globalAlpha = Math.min(1, c.t * 2); g.translate(x, 104); g.scale(pop, pop);
      txt(bn(c.n) + ' HITS', 0, 0, al, col, 30, 5);
      const pr = PRAISE.find(([n]) => c.n >= n); if (pr) txt(pr[1], 0, 22, al, rgb(light(S.f[side].hero.aura, 0.3), 1), 15, 4);
      if (S.training) txt(bn(c.dmg) + ' damage', 0, pr ? 40 : 22, al, '#d8e0e8', 12, 3);
      g.restore();
    });
    // মাঝখানের বড় লেখা
    let big = null, small = null, col = '#ffd36b', t0 = 0;
    if (S.phase === 'intro') {
      if (S.phaseT < 1.15) { big = S.training ? 'TRAINING' : S.wins[0] === 1 && S.wins[1] === 1 ? 'FINAL ROUND' : 'ROUND ' + bn(S.round); small = S.arena.name; }
      else { big = S.training ? 'GO!' : 'FIGHT!'; col = '#ff7a4a'; t0 = 1.15; }
    } else if (S.phase === 'ko') {
      if (S.phaseT < 1.6) { big = S.why === 'time' ? 'TIME!' : 'K.O.!'; col = S.why === 'time' ? '#ffd36b' : '#ff4a3a'; }
      else {
        const done = S.wins[S.winner] >= 2; t0 = 1.6;
        big = S.winner === 0 ? (done ? 'YOU WIN!' : 'ROUND WON') : (done ? 'YOU LOSE' : 'ROUND LOST'); col = S.winner === 0 ? '#7dff9a' : '#ff8a7a';
        if (S.winner === 0) small = (S.perfect ? 'PERFECT!  ' : '') + 'Bonus +' + bn(S.bonus);
      }
    }
    if (big) {
      const k = clamp((S.phaseT - t0) / 0.18, 0, 1), sc = 1 + (1 - k) * 0.8;
      g.save(); g.translate(Wd / 2, HH_ * 0.4); g.scale(sc, sc); g.globalAlpha = k;
      txt(big, 0, 0, 'center', col, 56, 8, Wd - 30); if (small) txt(small, 0, 34, 'center', '#ffffff', 18, 4, Wd - 30);
      g.restore();
    }
    if (S.training && S.phase === 'fight') txt('Try: ' + TIPS[Math.floor(S.tipT / 4.5) % TIPS.length], Wd / 2, HH_ - 46, 'center', '#ffe9b8', 14, 4, Wd - 30);
    if (specBtn) { const f = a.power >= 50; if (f !== specFull) { specFull = f; specBtn.classList.toggle('full', f); } }
  }

  function render() {
    g = mainCtx;
    g.setTransform(K, 0, 0, K, 0, 0);
    g.clearRect(0, 0, W, H);
    if (S.mode === 'vs') { drawVS(); return; }
    if (S.mode === 'menu' || !S.bg || !S.f.length) { drawMenuBg(); return; }
    SC = LIGHT[S.bg.kind];
    const shx = S.shake > 0 ? rnd(-S.shake, S.shake) : 0, shy = S.shake > 0 ? rnd(-S.shake, S.shake) * 0.6 : 0;
    g.save(); g.translate(shx, shy + (S.bg.kind === 'boat' ? Math.sin(S.time * 1.4) * 3 : 0));
    drawBackground(S.bg, S.camX);
    if (S.superT > 0) { g.fillStyle = `rgba(4,2,10,${0.6 * Math.min(1, S.superT / 0.25)})`; g.fillRect(-20, -20, W + 40, H + 40); } // সুপারের সময় চারপাশ অন্ধকার
    const order = (f) => (f.state === 'down' ? 0 : f.state === 'attack' || f.state === 'jump' ? 2 : 1);
    S.f.slice().sort((p, q) => order(p) - order(q)).forEach(drawFighter);
    flushLit();
    S.fx.forEach(drawFx);
    drawForeground(S.bg, S.camX);
    g.restore();
    if (S.tintT > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rgb(S.tint, S.tintT * 1.1); g.fillRect(0, 0, W, H); g.restore(); }
    g.setTransform(K * HS, 0, 0, K * HS, 0, 0);
    HW_ = W / HS; HH_ = H / HS;
    drawHUD();
  }
  // দুই লড়াকুর মুখোমুখি পর্দা
  const vsE = {};
  function drawVS() {
    SC = LIGHT.menu;
    const t = S.vsT, A = HEROES[S.heroId], B = HEROES[S.order[S.matchIdx]];
    g.fillStyle = '#050407'; g.fillRect(0, 0, W, H);
    let gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, rgb(A.aura, 0.5)); gr.addColorStop(0.5, 'rgba(8,6,10,0)'); gr.addColorStop(1, rgb(B.aura, 0.5));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) { // গতির রেখা
      const y = ((i * 97 + t * 900) % (H + 40)) - 20;
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(i % 2 ? W * 0.55 : 0, y, W * 0.45, 2);
    }
    g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(W / 2 + 50, 0); g.lineTo(W / 2 + 84, 0); g.lineTo(W / 2 - 50, H); g.lineTo(W / 2 - 84, H); g.fill();
    const k = Math.min(1, t / 0.45), ease = 1 - Math.pow(1 - k, 3), sc = portrait ? 1.05 : 1.3;
    const lx = lerp(-160, W * 0.26, ease), rx = lerp(W + 160, W * 0.74, ease), fy = H * 0.92;
    [[A, lx, 1, 'a'], [B, rx, -1, 'b']].forEach(([h, x, face, key]) => {
      const e = vsE[key] || (vsE[key] = { anim: 'idle', state: 'idle', st: 0, at: 0, ph: 0 });
      Object.assign(e, { hero: h, weapon: h.staff ? 'lathi' : null, ph: S.time * 1.6, anim: 'idle', state: 'idle' });
      const pose = smoothPose(e);
      lit(x, fy, { hw: 170 * sc, up: 300 * sc, dn: 16, cr: 44 * sc, pre: true }, () => drawPerson(0, 0, h.look, pose, face, sc * h.scale * 1.25, { weapon: e.weapon, ph: e.ph, yaw: 0.6 }));
    });
    flushLit();
    const tk = clamp((t - 0.35) / 0.2, 0, 1), vs = 1 + (1 - tk) * 1.5;
    g.save(); g.translate(W / 2, H * 0.47); g.scale(vs, vs); g.globalAlpha = tk; txt('VS', 0, 0, 'center', '#ffd36b', 80, 10); g.restore();
    g.globalAlpha = ease;
    txt(A.name, W * 0.26, 56, 'center', rgb(light(A.aura, 0.35), 1), portrait ? 26 : 34, 5, W * 0.46);
    txt(B.name, W * 0.74, 56, 'center', rgb(light(B.aura, 0.35), 1), portrait ? 26 : 34, 5, W * 0.46);
    txt(A.role.split(' — ')[0], W * 0.26, 80, 'center', '#e8e0cc', 14, 3, W * 0.46);
    txt(B.role.split(' — ')[0], W * 0.74, 80, 'center', '#e8e0cc', 14, 3, W * 0.46);
    const info = S.training ? 'TRAINING' : B.boss ? `FINAL BOSS — MATCH ${bn(S.matchIdx + 1)} / ${bn(S.order.length)}` : `MATCH ${bn(S.matchIdx + 1)} / ${bn(S.order.length)}`;
    txt(info, W / 2, 112, 'center', B.boss && !S.training ? '#ff8a7a' : '#ffffff', 18, 4, W - 20);
    txt(arenaFor(S.matchIdx).name, W / 2, H * 0.47 + 46, 'center', '#e8e0cc', 16, 4, W - 20);
    g.globalAlpha = 1;
  }
  let menuBg = null;
  function drawMenuBg() {
    if (!menuBg) menuBg = buildLayers('arena');
    SC = LIGHT.arena;
    const cx = S.camX; S.camX = S.time * 25;
    drawBackground(menuBg, S.camX); drawForeground(menuBg, S.camX);
    S.camX = cx;
  }

  /* ================================================================ লুপ */
  let last = performance.now(), slowMs = 16;
  function frame(now) {
    const raw = now - last;
    let dt = Math.min(0.05, raw / 1000); last = now;
    // টানা ধীর চললে ছবির মান এক ধাপ কমিয়ে খেলা মসৃণ রাখি
    if (raw < 200 && !LOWQ && S.mode === 'fight') { slowMs += (raw - slowMs) * 0.02; if (slowMs > (level ? 32 : 24)) { setLevel(level + 1); slowMs = 16; } }
    ambience(S.bg && S.bg.kind, S.mode === 'fight' && !S.paused, dt);
    S.time += dt;
    readInput();
    let ran = true;
    if (S.mode === 'vs') {
      S.vsT += dt;
      if (!S.vsBuilt && S.vsT > 0.05) { S.vsBuilt = true; buildLayers(arenaFor(S.matchIdx).bg); last = performance.now(); }
      if (S.vsT > (S.training ? 1.4 : 2.8) || (S.vsT > 0.9 && (press.atk || press.kick || press.jump))) startMatch();
    } else if (S.mode === 'fight' && !S.paused) {
      if (S.hitstop > 0) { S.hitstop -= dt; dt = 0; }
      if (S.slow > 0) { S.slow -= dt; dt *= 0.35; }
      if (dt > 0) { S.shake = Math.max(0, S.shake - dt * 30); updateMatch(dt); updateFx(dt); } else ran = false;
    }
    if (ran) press.atk = press.kick = press.jump = press.spec = press.dodge = false;
    render();
    if (S.mode === 'menu') drawPreviews();
    requestAnimationFrame(frame);
  }

  /* ================================================================ মেনু ও স্ক্রিন */
  function show(id, on) { document.getElementById(id).classList.toggle('hidden', !on); }
  function togglePause() {
    if (S.mode !== 'fight') return;
    S.paused = !S.paused; show('pause', S.paused); if (!S.paused) show('moves', false);
  }
  function toggleMute() {
    muted = !muted; document.getElementById('muteBtn').textContent = muted ? '🔇' : '🔊';
  }
  function gameOver(win) {
    S.mode = 'over'; S.lastWin = win;
    let fresh = false;
    if (win) { sfx('win'); if (!unlocked) { unlocked = fresh = true; try { localStorage.setItem(UNLOCK_KEY, '1'); } catch (e) { /* ignore */ } refreshLock(); } }
    if (S.score > best) { best = S.score; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ } }
    if (window.KiduLand) KiduLand.reportScore(S.score, { level: win ? S.order.length : S.matchIdx });
    const opp = HEROES[S.order[S.matchIdx]];
    document.getElementById('overTitle').textContent = win ? '🏆 Champion!' : '💥 Match Lost';
    document.getElementById('overText').textContent = win
      ? `${HEROES[S.heroId].name} beat every fighter and won the Combo Kings Cup!` + (fresh ? ' Master Toofan is now unlocked — try playing as him!' : '')
      : `${opp.name} won this match ${bn(S.wins[1])}–${bn(S.wins[0])}. Try again — use combos and blocks!`;
    document.getElementById('finalScore').textContent = bn(S.score);
    document.getElementById('finalBest').textContent = bn(best);
    document.getElementById('againBtn').textContent = win ? 'Play Again' : 'Try Again';
    document.getElementById('topbtns').classList.add('hidden');
    document.getElementById('touch').classList.add('hidden');
    show('over', true);
  }
  function toMenu() {
    S.mode = 'menu'; S.paused = false; S.f = []; S.bg = null;
    show('over', false); show('pause', false); show('moves', false); show('menu', true);
    document.getElementById('topbtns').classList.add('hidden');
    document.getElementById('touch').classList.add('hidden');
    document.getElementById('best').textContent = bn(best);
  }

  const heroesEl = document.getElementById('heroes');
  const previews = [];
  Object.entries(HEROES).forEach(([id, h]) => {
    const card = document.createElement('div');
    card.className = 'hero' + (id === S.heroId ? ' sel' : '');
    const pc = document.createElement('canvas'); pc.width = 280; pc.height = 340;
    const names = ['Power', 'Speed', 'Reach'];
    card.appendChild(pc);
    card.insertAdjacentHTML('beforeend', `<div class="nm" style="color:${rgb(light(h.aura, 0.45), 1)}">${h.name}</div><div class="rl">${h.role}</div>` +
      h.stats.map((v, i) => `<div class="stat"><span>${names[i]}</span><i><b style="width:${v * 100}%"></b></i></div>`).join('') +
      (h.boss ? '<div class="lock">🔒 Win the tournament to unlock</div>' : ''));
    card.addEventListener('click', () => {
      audio();
      if (h.boss && !unlocked) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); return; }
      S.heroId = id;
      heroesEl.querySelectorAll('.hero').forEach((c) => c.classList.remove('sel')); card.classList.add('sel');
    });
    heroesEl.appendChild(card);
    previews.push({ id, h, ctx: pc.getContext('2d'), card });
  });
  function refreshLock() { previews.forEach((pv) => pv.card.classList.toggle('locked', !!pv.h.boss && !unlocked)); }
  refreshLock();
  function drawPreviews() {
    const prev = g; SC = LIGHT.menu;
    previews.forEach((pv) => {
      g = pv.ctx;
      g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 140, 170);
      const sel = pv.id === S.heroId;
      const e = { anim: sel && Math.sin(S.time * 1.5) > 0 ? 'victory' : 'idle', state: 'idle', ph: S.time * 1.2 + previews.indexOf(pv), weapon: pv.h.staff ? 'lathi' : null, hero: pv.h, st: 0, at: 0 };
      pv.e = Object.assign(pv.e || {}, e);
      const pose = smoothPose(pv.e);
      lit(70, 160, { hw: 100, up: 215, dn: 12, cr: 32, pre: true }, () => drawPerson(0, 0, pv.h.look, pose, 1, 0.74 * (pv.h.scale / 1.02), { weapon: e.weapon, ph: e.ph, yaw: 0.85 }));
      flushLit(2);
    });
    g = prev;
  }

  document.getElementById('best').textContent = bn(best);
  document.getElementById('startBtn').addEventListener('click', startTournament);
  document.getElementById('trainBtn').addEventListener('click', startTraining);
  document.getElementById('againBtn').addEventListener('click', () => { if (S.lastWin) startTournament(); else { S.score = S.matchScore; goVS(); } });
  document.getElementById('menuBtn').addEventListener('click', toMenu);
  document.getElementById('resumeBtn').addEventListener('click', togglePause);
  document.getElementById('quitBtn').addEventListener('click', toMenu);
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('muteBtn').addEventListener('click', toggleMute);
  document.querySelectorAll('.movesBtn').forEach((b) => b.addEventListener('click', () => show('moves', true)));
  document.getElementById('movesClose').addEventListener('click', () => show('moves', false));
  document.addEventListener('visibilitychange', () => { if (document.hidden && !S.paused) togglePause(); });

  if (/[?&]debug\b/.test(location.search)) {
    // শুধু পরীক্ষার জন্য: ?debug দিলে বাইরে থেকে অবস্থা দেখা ও চালানো যায়
    window.__CK = { S, keys, press, pads, HEROES, ATK, startTournament, startTraining, startMatch, startRound, goVS, gameOver, setLevel, level: () => level, render,
      step(dt) { S.time += dt; readInput(); if (S.mode === 'fight') { updateMatch(dt); updateFx(dt); } press.atk = press.kick = press.jump = press.spec = press.dodge = false; } };
  }
  requestAnimationFrame(frame);
})();
