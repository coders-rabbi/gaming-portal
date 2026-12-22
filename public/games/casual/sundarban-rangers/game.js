// সুন্দরবন রেঞ্জার্স — সাইড-স্ক্রলিং অ্যাকশন গেম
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
  let portrait = false;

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
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    K = cv.width / W;
  }
  addEventListener('resize', resize); resize();

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const BN = '০১২৩৪৫৬৭৮৯';
  const bn = (n) => String(Math.max(0, Math.floor(n))).replace(/\d/g, (d) => BN[d]);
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
        master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination);
      } catch (e) { AC = null; }
    }
    if (AC && AC.state === 'suspended') AC.resume();
  }
  function noise() {
    if (!noiseBuf) {
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.6, AC.sampleRate);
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
  function sfx(type) {
    if (!AC || muted) return;
    const t = AC.currentTime;
    switch (type) {
      case 'swing': burst(t, 0.14, 0.3, 'bandpass', 500, 2600, 1.3); break;
      case 'hit': tone('sine', 190, 50, t, 0.16, 0.8); burst(t, 0.07, 0.5, 'lowpass', 2400, 900); break;
      case 'heavy': tone('sine', 130, 40, t, 0.24, 1); burst(t, 0.12, 0.6, 'lowpass', 1500, 400); break;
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
    }
  }

  /* ================================================================ চরিত্র */
  const HEROES = {
    rashed: {
      name: 'রাশেদ', role: 'সাবেক কোস্টগার্ড — শক্তিশালী', scale: 1.06, speed: 150, power: 1.3, reach: 0,
      atkSpeed: 0.92, maxHp: 125, combo: ['jab', 'cross', 'uppercut'], kicks: ['lowkick', 'kick', 'roundhouse'], kickPow: 1, stats: [0.95, 0.55, 0.6],
      look: { skin: '#9a6644', shirt: '#22385a', pants: '#6a6047', boots: '#2a231d', sleeve: 'short',
        hair: '#15110e', hairStyle: 'short', mustache: '#1a1410', stripe: '#d8862a', belt: '#1d1712' },
    },
    nadia: {
      name: 'নাদিয়া', role: 'বন কর্মকর্তা — দ্রুত', scale: 0.95, speed: 188, power: 1.0, reach: 8,
      atkSpeed: 1.25, maxHp: 98, combo: ['jab', 'cross', 'uppercut'], kicks: ['lowkick', 'kick', 'roundhouse'], kickPow: 1.25, stats: [0.65, 1, 0.7],
      look: { skin: '#b88160', shirt: '#4e5b30', pants: '#2f3a27', boots: '#1d1a16', sleeve: 'long',
        hair: '#1b1310', hairStyle: 'ponytail', cap: '#3d4824', belt: '#2a2116', patch: '#c9a84a' },
    },
    kader: {
      name: 'কাদের চাচা', role: 'মৌয়াল লাঠিয়াল — লম্বা পাল্লা', scale: 1.0, speed: 140, power: 1.1, reach: 0,
      atkSpeed: 0.9, maxHp: 108, staff: true, combo: ['thrust', 'thrust', 'swing'], kicks: ['lowkick', 'kick', 'roundhouse'], kickPow: 0.9, stats: [0.75, 0.5, 1],
      look: { skin: '#7c5034', shirt: '#d6cdb5', pants: '#2d5a8a', lungi: '#2d5a8a', lungi2: '#8a2f2a',
        sandal: '#4a3020', sleeve: 'half', hair: '#d0cbc2', hairStyle: 'bald', beard: '#e8e4dc',
        tupi: '#f2eee6', gamchha: '#b8342b' },
    },
  };
  const ENEMIES = {
    thug: { name: 'চোরাশিকারি', hp: 42, speed: 95, range: 58, dmg: 7, atk: 'jab', wind: 0.32, dur: 0.3, cd: [0.9, 1.6], score: 100, s: 1,
      look: { skin: '#8e6043', shirt: '#7a2626', pants: '#3a3a3f', boots: '#211d1a', sleeve: 'short', hair: '#141010', hairStyle: 'short', bandana: '#1f1f1f', belt: '#1a1512' } },
    dao: { name: 'দা-ওয়ালা', hp: 48, speed: 100, range: 80, dmg: 13, atk: 'swing', wind: 0.42, dur: 0.42, cd: [1.1, 1.9], score: 150, s: 1.02, weapon: 'dao',
      look: { skin: '#7f5538', shirt: '#4b4c2c', pants: '#2a2a2a', boots: '#1c1815', sleeve: 'none', hair: '#120e0c', hairStyle: 'short', bandana: '#9b2a20', mustache: '#140f0c', belt: '#1a1512' } },
    gunner: { name: 'বন্দুকবাজ', hp: 36, speed: 85, range: 0, dmg: 12, atk: 'shoot', wind: 0.75, dur: 0.32, cd: [1.6, 2.6], score: 150, s: 1, weapon: 'rifle',
      look: { skin: '#94664a', shirt: '#3b3428', pants: '#28281f', boots: '#1a1714', sleeve: 'long', hair: '#151110', hairStyle: 'short', cap: '#22221d', mustache: '#151110', belt: '#14110e' } },
    brute: { name: 'পালোয়ান', hp: 95, speed: 70, range: 66, dmg: 15, atk: 'cross', wind: 0.5, dur: 0.36, cd: [1.3, 2.1], score: 300, s: 1.2, armor: 8, knockAtk: true,
      look: { skin: '#835a3c', shirt: '#5a5a58', pants: '#2e2925', boots: '#1d1916', sleeve: 'none', hair: '#111', hairStyle: 'bald', beard: '#1b1612', belt: '#15110e' } },
    boss: { name: 'সর্দার বাঘা', hp: 360, speed: 105, range: 88, dmg: 18, atk: 'swing', wind: 0.45, dur: 0.42, cd: [0.8, 1.4], score: 2000, s: 1.26, armor: 12, weapon: 'dao', boss: true,
      look: { skin: '#7a4f33', shirt: '#161616', pants: '#202020', boots: '#120f0d', sleeve: 'long', longShirt: true, hair: '#0e0c0b', hairStyle: 'short', beard: '#0f0d0c', mustache: '#0f0d0c', gamchha: '#a3241c', belt: '#5a1a14' } },
  };
  const ATK = {
    jab: { dur: 0.24, a0: 0.22, a1: 0.5, range: 60, dmg: 7 },
    cross: { dur: 0.3, a0: 0.25, a1: 0.52, range: 64, dmg: 9 },
    kick: { dur: 0.42, a0: 0.28, a1: 0.56, range: 80, dmg: 10, foot: true },
    lowkick: { dur: 0.32, a0: 0.25, a1: 0.52, range: 76, dmg: 7, foot: true },
    roundhouse: { dur: 0.52, a0: 0.34, a1: 0.62, range: 90, dmg: 15, knock: true, foot: true },
    uppercut: { dur: 0.42, a0: 0.3, a1: 0.56, range: 58, dmg: 13, knock: true, launch: true },
    airpunch: { dur: 0.6, a0: 0.05, a1: 0.95, range: 62, dmg: 12, knock: true },
    swing: { dur: 0.44, a0: 0.3, a1: 0.6, range: 90, dmg: 15, blade: true },
    thrust: { dur: 0.32, a0: 0.28, a1: 0.55, range: 104, dmg: 9 },
    jumpkick: { dur: 0.6, a0: 0.05, a1: 0.95, range: 72, dmg: 14, knock: true, foot: true },
    spin: { dur: 0.56, a0: 0.1, a1: 0.85, range: 96, dmg: 14, knock: true, around: true },
    shoot: { dur: 0.32, a0: 0.05, a1: 0.1, shot: true },
  };
  const WEAPON_INFO = { dao: { name: 'দা', uses: 14 }, rifle: { name: 'বন্দুক', uses: 6 }, lathi: { name: 'লাঠি', uses: 18 } };

  const STAGES = [
    { name: 'নদীর ঘাট', sub: 'চোরাশিকারিরা নৌকা থেকে নামছে', bg: 'river', len: 5300,
      waves: [{ at: 280, list: ['thug', 'thug'] }, { at: 860, list: ['thug', 'dao', 'thug'] },
        { at: 1440, list: ['gunner', 'thug', 'dao'] }, { at: 1940, list: ['dao', 'thug', 'gunner', 'thug'] },
        { at: 2560, list: ['thug', 'dao', 'thug'] }, { at: 3160, list: ['gunner', 'thug', 'dao', 'thug'] },
        { at: 3760, list: ['dao', 'gunner', 'thug', 'dao'] }, { at: 4340, list: ['thug', 'thug', 'gunner', 'dao', 'thug'] }],
      crates: [[640, 'honey'], [1260, 'lathi'], [1780, 'food'], [2800, 'food'], [3450, 'honey'], [4050, 'dao']] },
    { name: 'গভীর জঙ্গল', sub: 'শ্বাসমূলের ফাঁকে ফাঁকে ওরা লুকিয়ে আছে', bg: 'jungle', len: 5900,
      waves: [{ at: 300, list: ['thug', 'dao', 'thug'] }, { at: 940, list: ['gunner', 'gunner', 'thug'] },
        { at: 1600, list: ['brute', 'thug', 'dao'] }, { at: 2340, list: ['dao', 'dao', 'gunner', 'brute'] },
        { at: 3000, list: ['thug', 'gunner', 'dao'] }, { at: 3650, list: ['brute', 'dao', 'thug', 'gunner'] },
        { at: 4300, list: ['dao', 'dao', 'gunner', 'thug'] }, { at: 4940, list: ['brute', 'gunner', 'dao', 'brute'] }],
      crates: [[700, 'honey'], [1350, 'dao'], [2050, 'food'], [2200, 'rifle'], [3300, 'honey'], [3950, 'food'], [4600, 'lathi']] },
    { name: 'ট্রলারে লড়াই', sub: 'পাচারের ট্রলার দখল করো', bg: 'boat', len: 4560,
      waves: [{ at: 260, list: ['thug', 'dao', 'gunner'] }, { at: 900, list: ['brute', 'dao', 'thug'] },
        { at: 1640, list: ['gunner', 'gunner', 'dao', 'brute', 'thug'] }, { at: 2260, list: ['thug', 'dao', 'gunner', 'thug'] },
        { at: 2920, list: ['brute', 'gunner', 'dao'] }, { at: 3600, list: ['gunner', 'brute', 'dao', 'thug', 'dao'] }],
      crates: [[620, 'food'], [1300, 'dao'], [1500, 'honey'], [2100, 'food'], [2720, 'honey'], [3320, 'rifle']] },
    { name: 'জিপ ধাওয়া', sub: 'পালানো চোরাশিকারিদের মোটরসাইকেল থামাও', bg: 'drive', drive: true, dur: 80 },
    { name: 'চক্রের গুদাম', sub: 'খাঁচায় আটকানো প্রাণীদের মুক্ত করো', bg: 'ware', len: 4220,
      waves: [{ at: 260, list: ['thug', 'dao', 'gunner', 'thug'] }, { at: 860, list: ['brute', 'brute', 'gunner', 'dao'] },
        { at: 1460, list: ['thug', 'dao', 'gunner', 'brute'] }, { at: 2060, list: ['brute', 'gunner', 'dao', 'thug'] },
        { at: 2660, list: ['gunner', 'gunner', 'brute', 'dao'] }, { at: 3260, list: ['boss', 'thug', 'dao'] }],
      crates: [[560, 'honey'], [1180, 'food'], [1300, 'rifle'], [1850, 'honey'], [2450, 'food'], [3000, 'dao']] },
  ];

  /* ================================================================ চরিত্র আঁকা */
  // কোণের নিয়ম: ০ = সোজা নিচে, ধনাত্মক = সামনের দিকে। চরিত্র সবসময় ডানমুখী ধরে আঁকা হয়, তারপর আয়না করা হয়।
  function limb(x1, y1, x2, y2, w1, w2, hex, d, fl) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 0.001, nx = -dy / L, ny = dx / L;
    let fill;
    if (fl) fill = '#fff3dc';
    else {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, w = Math.max(w1, w2) / 2;
      const gr = g.createLinearGradient(mx - nx * w, my - ny * w, mx + nx * w, my + ny * w);
      gr.addColorStop(0, shade(hex, d - 0.3)); gr.addColorStop(0.45, shade(hex, d));
      gr.addColorStop(0.75, shade(hex, d + 0.1)); gr.addColorStop(1, shade(hex, d - 0.14));
      fill = gr;
    }
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(x1 + (nx * w1) / 2, y1 + (ny * w1) / 2); g.lineTo(x2 + (nx * w2) / 2, y2 + (ny * w2) / 2);
    g.lineTo(x2 - (nx * w2) / 2, y2 - (ny * w2) / 2); g.lineTo(x1 - (nx * w1) / 2, y1 - (ny * w1) / 2);
    g.closePath(); g.fill();
    g.beginPath(); g.arc(x1, y1, w1 / 2, 0, 7); g.fill();
    g.beginPath(); g.arc(x2, y2, w2 / 2, 0, 7); g.fill();
  }
  const plaidCache = {};
  function plaid(a, b) {
    const key = a + b;
    if (!plaidCache[key]) {
      const c = mk(16, 16), x = c.getContext('2d');
      x.fillStyle = a; x.fillRect(0, 0, 16, 16);
      x.fillStyle = b; x.globalAlpha = 0.55; x.fillRect(0, 5, 16, 3); x.fillRect(5, 0, 3, 16);
      x.globalAlpha = 0.25; x.fillStyle = '#fff'; x.fillRect(0, 12, 16, 1); x.fillRect(12, 0, 1, 16);
      plaidCache[key] = mainCtx.createPattern(c, 'repeat');
    }
    return plaidCache[key];
  }

  function basePose() {
    return { lean: 0.05, head: 0, ua: [0.22, 0.32], ea: [1.75, 1.95], th: [-0.16, 0.2], kn: [-0.12, -0.2], wa: null };
  }
  function poseFor(e) {
    const p = basePose();
    const t = e.at || 0;
    const k = t < 0.4 ? t / 0.4 : Math.max(0, 1 - (t - 0.4) / 0.6);
    const w = e.weapon;
    switch (e.anim) {
      case 'idle': {
        const b = Math.sin(e.ph * 2.2) * 0.035;
        p.lean += b * 0.4; p.ua[1] += b; p.ua[0] -= b; p.kn[0] -= Math.abs(b); p.kn[1] -= Math.abs(b);
        if (w === 'lathi') { p.ua = [0.3, 0.5]; p.ea = [1.2, 0.95]; p.wa = 0.18; }
        else if (w === 'rifle') { p.ua = [0.55, 0.25]; p.ea = [1.3, 1.5]; p.wa = 2.35; }
        else if (w === 'dao') { p.ua[1] = 0.35; p.ea[1] = 1.2; }
        break;
      }
      case 'walk': {
        const s = Math.sin(e.ph), c = Math.cos(e.ph);
        p.th = [s * 0.48, -s * 0.48];
        p.kn = [-0.12 - Math.max(0, c) * 0.85, -0.12 - Math.max(0, -c) * 0.85];
        p.ua[0] += s * 0.28; p.ua[1] -= s * 0.28; p.lean = 0.1 + Math.abs(c) * 0.02;
        if (w === 'lathi') { p.ua = [0.3 + s * 0.2, 0.55 - s * 0.12]; p.ea = [1.2, 0.95]; p.wa = 0.25 - s * 0.1; }
        else if (w === 'rifle') { p.ua = [0.55, 0.25]; p.ea = [1.3, 1.5]; p.wa = 2.35; }
        break;
      }
      case 'run': {
        const s = Math.sin(e.ph), c = Math.cos(e.ph);
        p.th = [s * 0.8, -s * 0.8]; p.kn = [-0.2 - Math.max(0, c) * 1.4, -0.2 - Math.max(0, -c) * 1.4];
        p.ua = [0.4 + s * 0.7, 0.4 - s * 0.7]; p.ea = [1.6, 1.6]; p.lean = 0.3;
        break;
      }
      case 'jab':
        p.ua[1] = lerp(0.35, 1.58, k); p.ea[1] = lerp(1.9, 0.04, k); p.lean = 0.06 + 0.12 * k;
        p.th = [-0.3, 0.32]; p.kn = [-0.05, -0.3];
        break;
      case 'cross':
        p.ua[0] = lerp(0.25, 1.62, k); p.ea[0] = lerp(1.7, 0.04, k); p.ua[1] = lerp(0.35, 0.1, k); p.ea[1] = 2.1;
        p.lean = 0.06 + 0.22 * k; p.th = [-0.42, 0.34]; p.kn = [-0.02, -0.38];
        break;
      case 'kick':
        p.th = [lerp(-0.15, -0.3, k), lerp(0.25, 1.5, k)]; p.kn = [-0.08, lerp(-1.1, -0.04, k)];
        p.lean = -0.28 * k; p.ua = [lerp(0.25, -0.5, k), lerp(0.35, 0.9, k)]; p.ea = [1.2, 1.5];
        break;
      case 'uppercut':
        // নিচু হয়ে তারপর উপরের দিকে ঘুষি
        p.ua[1] = lerp(0.15, 2.55, k); p.ea[1] = lerp(2.3, 0.45, k); p.ua[0] = 0.2; p.ea[0] = 2.0;
        p.lean = lerp(0.3, -0.12, k); p.head = lerp(0.1, -0.15, k);
        p.th = [-0.35, lerp(0.7, 0.25, k)]; p.kn = [lerp(-0.7, -0.05, k), lerp(-1.1, -0.2, k)];
        break;
      case 'lowkick':
        p.th = [-0.2, lerp(0.15, 0.95, k)]; p.kn = [-0.1, lerp(-0.9, -0.05, k)];
        p.lean = 0.08 - 0.1 * k; p.ua = [0.3, 0.45]; p.ea = [1.7, 1.9];
        break;
      case 'roundhouse':
        // ঘুরে গিয়ে উঁচু লাথি
        p.th = [lerp(-0.1, -0.4, k), lerp(0.3, 1.95, k)]; p.kn = [-0.05, lerp(-1.5, -0.08, k)];
        p.lean = -0.5 * k; p.head = 0.2 * k; p.ua = [lerp(0.3, -0.9, k), lerp(0.4, 1.3, k)]; p.ea = [0.6, 0.9];
        break;
      case 'airpunch':
        p.th = [0.45, 0.9]; p.kn = [-1.4, -1.5]; p.ua = [0.4, 1.15]; p.ea = [1.6, 0.05]; p.lean = 0.35;
        break;
      case 'swing': {
        const a = t < 0.3 ? lerp(0.5, 3.0, t / 0.3) : t < 0.58 ? lerp(3.0, 0.75, (t - 0.3) / 0.28) : 0.75;
        p.ua[1] = a; p.ea[1] = 0.25; p.ua[0] = a - 0.35; p.ea[0] = 0.6;
        p.lean = t < 0.3 ? -0.12 : 0.26; p.th = [-0.38, 0.46]; p.kn = [-0.04, -0.55];
        if (w === 'lathi') p.wa = a + 0.25 + 1.4; else if (w !== 'dao') { p.ea[1] = 0.6; }
        break;
      }
      case 'thrust':
        p.ua = [lerp(0.9, 1.35, k), lerp(0.75, 1.45, k)]; p.ea = [lerp(1.0, 0.3, k), lerp(1.2, 0.1, k)];
        p.lean = 0.05 + 0.16 * k; p.th = [-0.38, 0.4]; p.kn = [-0.04, -0.45]; p.wa = 1.57;
        break;
      case 'shoot': case 'aim': {
        const r = e.anim === 'shoot' && t < 0.4 ? (0.4 - t) * 0.4 : 0;
        p.ua = [1.32, 1.5 - r]; p.ea = [0.4, 0.02]; p.lean = 0.02 - r; p.wa = 1.57 + r * 0.5;
        p.th = [-0.3, 0.3]; p.kn = [-0.05, -0.25];
        break;
      }
      case 'windup':
        if (w === 'dao' || w === 'lathi') { p.ua[1] = lerp(0.5, 2.9, Math.min(1, t * 1.6)); p.ea[1] = 0.3; p.lean = -0.12; }
        else { p.ua[1] = -0.35; p.ea[1] = 2.3; p.ua[0] = 0.6; p.lean = -0.14; }
        p.th = [-0.3, 0.32]; p.kn = [-0.1, -0.3];
        break;
      case 'jump':
        p.th = [0.35, 0.95]; p.kn = [-1.35, -1.5]; p.ua = [1.0, 1.25]; p.ea = [1.1, 1.0]; p.lean = 0.1;
        break;
      case 'jumpkick':
        p.th = [0.25, 1.52]; p.kn = [-1.65, -0.02]; p.ua = [-0.6, 1.0]; p.ea = [0.8, 1.4]; p.lean = -0.32;
        break;
      case 'spin':
        p.ua = [-1.45, 1.5]; p.ea = [0.15, 0.1]; p.lean = 0; p.th = [-0.3, 0.3]; p.kn = [-0.05, -0.05];
        break;
      case 'hurt':
        p.lean = -0.32; p.head = -0.35; p.ua = [-0.5, 0.55]; p.ea = [0.7, 0.5]; p.th = [-0.1, 0.25]; p.kn = [-0.3, -0.4];
        break;
      case 'down':
        p.lean = 0; p.head = 0.1; p.ua = [2.5, 0.8]; p.ea = [0.3, 0.5]; p.th = [0.1, -0.12]; p.kn = [-0.25, -0.5];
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

  function drawHead(look, fl, ph) {
    const C = (h, d = 0) => (fl ? '#fff3dc' : shade(h, d));
    // কান আর চুলের পেছনের অংশ
    if (look.hairStyle === 'ponytail') {
      const sw = Math.sin(ph * 1.7) * 3;
      g.fillStyle = C(look.hair); g.beginPath();
      g.moveTo(-6, -11); g.quadraticCurveTo(-17, -10, -19 + sw, 2); g.quadraticCurveTo(-20 + sw, 12, -15 + sw, 17);
      g.quadraticCurveTo(-14, 6, -8, -3); g.closePath(); g.fill();
    }
    // মাথা ও চোয়াল
    if (!fl) {
      const gr = g.createRadialGradient(4, -4, 2, 0, 0, 17);
      gr.addColorStop(0, shade(look.skin, 0.12)); gr.addColorStop(0.6, look.skin); gr.addColorStop(1, shade(look.skin, -0.3));
      g.fillStyle = gr;
    } else g.fillStyle = '#fff3dc';
    g.beginPath();
    g.moveTo(-9, -3);
    g.bezierCurveTo(-9.5, -14, 6, -16.5, 9.2, -6.5);
    g.lineTo(10.4, -1.5); g.lineTo(12.6, 3.2); g.lineTo(10.2, 4.6); g.lineTo(10.4, 7.2);
    g.quadraticCurveTo(9.8, 11.6, 4.6, 12.6); g.quadraticCurveTo(-1.8, 12.4, -5, 8.4);
    g.quadraticCurveTo(-9.6, 4.5, -9, -3); g.closePath(); g.fill();
    // কান
    g.fillStyle = C(look.skin, -0.12); g.beginPath(); g.ellipse(-1.8, 1, 2.3, 3.4, 0, 0, 7); g.fill();
    // চোখ, ভ্রু, ঠোঁট
    if (!fl) {
      g.fillStyle = '#f1ebe0'; g.beginPath(); g.ellipse(6.2, -1.4, 1.9, 1.15, 0, 0, 7); g.fill();
      g.fillStyle = '#1b130e'; g.beginPath(); g.arc(7.1, -1.4, 0.95, 0, 7); g.fill();
      g.strokeStyle = shade(look.hair === '#d0cbc2' ? '#8a847a' : look.hair, 0); g.lineWidth = 1.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(3.8, -4.6); g.lineTo(8.8, -4.3); g.stroke();
      g.strokeStyle = shade(look.skin, -0.4); g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(7.6, 8.2); g.lineTo(10, 7.9); g.stroke();
      g.strokeStyle = shade(look.skin, -0.25); g.beginPath(); g.moveTo(10.6, 3.6); g.lineTo(9.4, 4.2); g.stroke();
    }
    // দাড়ি / গোঁফ
    if (look.beard) {
      g.fillStyle = C(look.beard); g.beginPath();
      g.moveTo(-3, 2); g.quadraticCurveTo(-5, 13, 4, 15.5); g.quadraticCurveTo(10.5, 14, 10.8, 7.2);
      g.lineTo(7.5, 8.6); g.quadraticCurveTo(2.5, 9.5, 0.5, 4); g.closePath(); g.fill();
    }
    if (look.mustache || look.beard) {
      g.fillStyle = C(look.mustache || look.beard); g.beginPath();
      g.moveTo(6.4, 5.4); g.quadraticCurveTo(9, 4.2, 11.2, 5.6); g.quadraticCurveTo(9, 6.6, 6.4, 6.4); g.closePath(); g.fill();
    }
    // চুল
    g.fillStyle = C(look.hair);
    if (look.hairStyle === 'short' || look.hairStyle === 'ponytail') {
      g.beginPath(); g.moveTo(-9.6, 2.5); g.quadraticCurveTo(-11.5, -12, 0, -15.6);
      g.quadraticCurveTo(8.5, -16, 10.2, -7); g.lineTo(7, -9.2); g.quadraticCurveTo(0.5, -10.2, -3, -4.5);
      g.lineTo(-4.2, 2.5); g.closePath(); g.fill();
    } else if (look.hairStyle === 'bald') {
      g.beginPath(); g.moveTo(-9.3, 3.5); g.quadraticCurveTo(-10.4, -3, -7, -7); g.lineTo(-4.5, -6);
      g.quadraticCurveTo(-6.2, -1, -4.3, 3.5); g.closePath(); g.fill();
    }
    if (look.tupi) {
      g.fillStyle = C(look.tupi); g.beginPath(); g.moveTo(-9.4, -6); g.quadraticCurveTo(-0.5, -20, 9.4, -6.5);
      g.quadraticCurveTo(0, -9.5, -9.4, -6); g.fill();
    }
    if (look.cap) {
      g.fillStyle = C(look.cap); g.beginPath(); g.moveTo(-9.8, -5); g.quadraticCurveTo(-8, -18.5, 3, -17);
      g.quadraticCurveTo(9.5, -15, 10, -8); g.lineTo(17, -7.2); g.quadraticCurveTo(12, -5.6, 8, -6.2);
      g.quadraticCurveTo(0, -8, -9.8, -5); g.fill();
      g.fillStyle = C(look.cap, -0.25); g.fillRect(-9.5, -7.5, 19, 1.6);
    }
    if (look.bandana) {
      g.fillStyle = C(look.bandana);
      g.beginPath(); g.moveTo(-9.6, -9.5); g.quadraticCurveTo(0, -13, 9.6, -8.2); g.lineTo(10, -5);
      g.quadraticCurveTo(0, -8.5, -9.8, -5.5); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-9, -7.5); g.lineTo(-17, -3); g.lineTo(-15.5, -0.5); g.closePath(); g.fill();
    }
  }

  function drawWeapon(type, hx, hy, a, s, fl) {
    const dx = Math.sin(a), dy = Math.cos(a);
    if (type === 'dao') {
      const L = 40 * s;
      g.lineCap = 'round';
      g.strokeStyle = fl ? '#fff' : '#4a2e1a'; g.lineWidth = 4.2 * s;
      g.beginPath(); g.moveTo(hx - dx * 8 * s, hy - dy * 8 * s); g.lineTo(hx + dx * 5 * s, hy + dy * 5 * s); g.stroke();
      const px = -dy, py = dx; // ব্লেডের পাশের দিক
      const bx = hx + dx * 5 * s, by = hy + dy * 5 * s, tx = hx + dx * L, ty = hy + dy * L;
      const gr = g.createLinearGradient(bx + px * 4 * s, by + py * 4 * s, bx - px * 5 * s, by - py * 5 * s);
      gr.addColorStop(0, '#5d6266'); gr.addColorStop(0.5, '#c9ced1'); gr.addColorStop(1, '#eef2f3');
      g.fillStyle = fl ? '#fff' : gr; g.beginPath();
      g.moveTo(bx + px * 2.5 * s, by + py * 2.5 * s);
      g.quadraticCurveTo(bx + dx * L * 0.5 + px * 4 * s, by + dy * L * 0.5 + py * 4 * s, tx + px * 1 * s, ty + py * 1 * s);
      g.quadraticCurveTo(tx - px * 6 * s, ty - py * 6 * s, tx - dx * 6 * s - px * 7.5 * s, ty - dy * 6 * s - py * 7.5 * s);
      g.lineTo(bx - px * 3.5 * s, by - py * 3.5 * s); g.closePath(); g.fill();
    } else if (type === 'lathi') {
      g.lineCap = 'round';
      const x1 = hx - dx * 36 * s, y1 = hy - dy * 36 * s, x2 = hx + dx * 82 * s, y2 = hy + dy * 82 * s;
      g.strokeStyle = fl ? '#fff' : '#6b4424'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = fl ? '#fff' : 'rgba(255,220,170,.35)'; g.lineWidth = 1.4 * s;
      g.beginPath(); g.moveTo(x1 + 1, y1); g.lineTo(x2 + 1, y2); g.stroke();
      g.strokeStyle = '#2b1a0e'; g.lineWidth = 5.4 * s;
      [0.15, 0.85].forEach((f) => { const x = lerp(x1, x2, f), y = lerp(y1, y2, f);
        g.beginPath(); g.moveTo(x - dx * 2 * s, y - dy * 2 * s); g.lineTo(x + dx * 2 * s, y + dy * 2 * s); g.stroke(); });
    } else if (type === 'rifle') {
      const px = -dy, py = dx;
      const sx = hx - dx * 28 * s, sy = hy - dy * 28 * s, mx = hx + dx * 8 * s, my = hy + dy * 8 * s;
      const ex = hx + dx * 56 * s, ey = hy + dy * 56 * s;
      g.lineCap = 'butt';
      g.strokeStyle = fl ? '#fff' : '#5a3418'; g.lineWidth = 7 * s;
      g.beginPath(); g.moveTo(sx + px * 1.5 * s, sy + py * 1.5 * s); g.lineTo(mx, my); g.stroke();
      g.strokeStyle = fl ? '#fff' : '#1d1f21'; g.lineWidth = 3.4 * s;
      g.beginPath(); g.moveTo(mx, my); g.lineTo(ex, ey); g.stroke();
      g.lineWidth = 5 * s; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + dx * 18 * s, my + dy * 18 * s); g.stroke();
      g.lineWidth = 3.5 * s; g.beginPath(); g.moveTo(mx + dx * 6 * s, my + dy * 6 * s);
      g.lineTo(mx + dx * 9 * s - px * 8 * s, my + dy * 9 * s - py * 8 * s); g.stroke();
    }
  }

  // sx,sy = পায়ের নিচের মাটির বিন্দু (স্ক্রিনে)
  function drawPerson(sx, sy, L, pose, face, s, o) {
    o = o || {};
    const fl = !!o.flash, DK = -0.22;
    const Lt = 40 * s, Ls = 39 * s, Lu = 29 * s, Lf = 27 * s, T = 52 * s;
    g.save();
    g.translate(sx, sy);
    if (o.rot) g.rotate(o.rot * face);
    g.scale(face, 1);
    if (o.alpha != null) g.globalAlpha = o.alpha;
    const th = pose.th, kn = pose.kn;
    const ext = (i) => Math.cos(th[i]) * Lt + Math.cos(th[i] + kn[i]) * Ls;
    const hipY = o.hipY != null ? o.hipY : -Math.max(ext(0), ext(1)) - 6 * s - (o.z || 0);
    const sdx = Math.sin(pose.lean), sdy = -Math.cos(pose.lean);
    const px = -sdy, py = sdx; // সামনের দিকে লম্ব
    const at = (f, off) => [sdx * T * f + px * off, hipY + sdy * T * f + py * off];
    const nk = at(1, 0);
    const sh = at(0.9, 0);

    const legPts = [0, 1].map((i) => {
      const hx = (i ? 3 : -3) * s, hy = hipY;
      const a1 = th[i], a2 = a1 + kn[i];
      const kx = hx + Math.sin(a1) * Lt, ky = hy + Math.cos(a1) * Lt;
      const ax = kx + Math.sin(a2) * Ls, ay = ky + Math.cos(a2) * Ls;
      return { hx, hy, kx, ky, ax, ay, a2 };
    });
    const drawLeg = (i) => {
      const P = legPts[i], d = i ? 0 : DK;
      if (L.lungi) {
        limb(P.hx, P.hy, P.kx, P.ky, 13 * s, 10 * s, L.skin, d, fl);
        limb(P.kx, P.ky, P.ax, P.ay, 10 * s, 7 * s, L.skin, d, fl);
      } else {
        limb(P.hx, P.hy, P.kx, P.ky, 16 * s, 12 * s, L.pants, d, fl);
        limb(P.kx, P.ky, P.ax, P.ay, 12 * s, 9 * s, L.pants, d, fl);
      }
      const fa = P.a2 + 1.62;
      const tx = P.ax + Math.sin(fa) * 15 * s, ty = P.ay + Math.cos(fa) * 15 * s;
      if (L.boots) {
        limb(P.ax, P.ay + 1 * s, tx, ty, 10 * s, 6.5 * s, L.boots, d, fl);
      } else {
        limb(P.ax, P.ay, tx, ty, 6.5 * s, 4.5 * s, L.skin, d, fl);
        g.strokeStyle = fl ? '#fff' : shade(L.sandal, d); g.lineWidth = 2.2 * s; g.lineCap = 'round';
        g.beginPath(); g.moveTo(P.ax - Math.sin(fa) * 3 * s, P.ay + 3.5 * s); g.lineTo(tx + Math.sin(fa) * 2 * s, ty + 3 * s); g.stroke();
      }
    };
    const drawArm = (i) => {
      const d = i ? 0 : DK;
      const bx = sh[0] + px * (i ? 2 : -3) * s, by = sh[1] + py * (i ? 2 : -3) * s;
      const a1 = pose.ua[i] + pose.lean, a2 = a1 + pose.ea[i];
      const ex = bx + Math.sin(a1) * Lu, ey = by + Math.cos(a1) * Lu;
      const hx = ex + Math.sin(a2) * Lf, hy = ey + Math.cos(a2) * Lf;
      const longS = L.sleeve === 'long';
      limb(bx, by, ex, ey, 11.5 * s, 9.5 * s, longS ? L.shirt : L.skin, d, fl);
      if (L.sleeve === 'short' || L.sleeve === 'half') {
        const f = L.sleeve === 'short' ? 0.5 : 0.85;
        limb(bx, by, lerp(bx, ex, f), lerp(by, ey, f), 13.5 * s, 12 * s, L.shirt, d, fl);
      }
      limb(ex, ey, hx, hy, 9.5 * s, 7 * s, longS ? L.shirt : L.skin, d, fl);
      return { hx, hy, a2 };
    };
    const hand = (P, d) => {
      g.fillStyle = fl ? '#fff3dc' : shade(L.skin, d);
      g.beginPath(); g.arc(P.hx + Math.sin(P.a2) * 2 * s, P.hy + Math.cos(P.a2) * 2 * s, 5 * s, 0, 7); g.fill();
    };

    // ১. পেছনের হাত
    const back = drawArm(0); hand(back, DK);
    // ২. পা
    drawLeg(0); drawLeg(1);
    // ৩. লুঙ্গি
    if (L.lungi) {
      const k0 = legPts[0], k1 = legPts[1];
      const fx = Math.max(k0.kx, k1.kx), bxk = Math.min(k0.kx, k1.kx), ky = Math.max(k0.ky, k1.ky);
      g.fillStyle = fl ? '#fff' : plaid(L.lungi, L.lungi2);
      g.beginPath(); g.moveTo(-15 * s, hipY - 6 * s); g.lineTo(15 * s, hipY - 6 * s);
      g.lineTo(fx + 9 * s, ky + 5 * s); g.quadraticCurveTo((fx + bxk) / 2, ky + 9 * s, bxk - 9 * s, ky + 5 * s);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fill();
    }
    // ৪. শরীর (কোমর থেকে কাঁধ)
    const sw = 15.5 * s, ww = 11.5 * s, hw = 13.5 * s;
    const hipB = at(0, -hw), hipF = at(0, hw), waB = at(0.45, -ww), waF = at(0.45, ww * 1.05);
    const chF = at(0.74, sw * 1.05), shB = at(0.92, -sw * 0.92), shF = at(0.95, sw * 0.75), top = at(1.04, -2 * s);
    const extra = L.longShirt ? 24 * s : 0;
    const shirtPath = () => {
      g.beginPath();
      g.moveTo(hipB[0], hipB[1] + extra); g.lineTo(waB[0], waB[1]); g.quadraticCurveTo(shB[0] - 2 * s, shB[1] + 8 * s, shB[0], shB[1]);
      g.quadraticCurveTo(top[0], top[1], shF[0], shF[1]); g.quadraticCurveTo(chF[0] + 3 * s, chF[1], waF[0], waF[1]);
      g.lineTo(hipF[0], hipF[1] + extra); g.closePath();
    };
    if (!L.lungi) {
      // প্যান্টের উপরের অংশ
      g.fillStyle = fl ? '#fff' : shade(L.pants, -0.05); g.beginPath();
      g.moveTo(hipB[0], hipB[1] - 6 * s); g.lineTo(hipF[0], hipF[1] - 6 * s); g.lineTo(hipF[0] + 1, hipF[1] + 9 * s);
      g.lineTo(hipB[0] - 1, hipB[1] + 9 * s); g.closePath(); g.fill();
    }
    if (L.sleeve === 'none' && !fl) {
      // স্যান্ডো গেঞ্জি: কাঁধের চামড়া দেখা যায়
      const gr0 = g.createLinearGradient(waB[0], waB[1], waF[0], waF[1]);
      gr0.addColorStop(0, shade(L.skin, -0.3)); gr0.addColorStop(0.6, L.skin); gr0.addColorStop(1, shade(L.skin, -0.1));
      g.fillStyle = gr0; shirtPath(); g.fill();
    }
    let gr;
    if (fl) gr = '#fff3dc';
    else {
      gr = g.createLinearGradient(waB[0], waB[1], waF[0], waF[1]);
      gr.addColorStop(0, shade(L.shirt, -0.35)); gr.addColorStop(0.55, L.shirt); gr.addColorStop(0.85, shade(L.shirt, 0.1)); gr.addColorStop(1, shade(L.shirt, -0.12));
    }
    g.fillStyle = gr;
    if (L.sleeve === 'none') {
      g.save(); shirtPath(); g.clip();
      g.beginPath(); const c1 = at(0.78, -sw), c2 = at(0.8, sw);
      g.moveTo(hipB[0] - 4, hipB[1] + 10); g.lineTo(c1[0], c1[1]); g.quadraticCurveTo(nk[0], nk[1] + 14 * s, c2[0], c2[1]);
      g.lineTo(hipF[0] + 4, hipF[1] + 10); g.closePath(); g.fill(); g.restore();
    } else { shirtPath(); g.fill(); }
    // বেল্ট, দাগ, গামছা
    if (L.belt && !L.lungi && !L.longShirt) {
      const b1 = at(0.06, -hw - 1), b2 = at(0.06, hw + 1);
      g.strokeStyle = fl ? '#fff' : L.belt; g.lineWidth = 4 * s; g.lineCap = 'butt';
      g.beginPath(); g.moveTo(b1[0], b1[1]); g.lineTo(b2[0], b2[1]); g.stroke();
      if (!fl) { g.fillStyle = '#b8a26a'; const bk = at(0.06, hw * 0.6); g.fillRect(bk[0] - 2 * s, bk[1] - 2.5 * s, 4 * s, 5 * s); }
    }
    if (L.longShirt && L.belt && !fl) {
      const b1 = at(0.12, -hw - 1), b2 = at(0.12, hw + 1);
      g.strokeStyle = L.belt; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(b1[0], b1[1]); g.lineTo(b2[0], b2[1]); g.stroke();
    }
    if (L.stripe && !fl) {
      const a = at(0.62, -sw), b = at(0.64, sw * 1.05);
      g.strokeStyle = L.stripe; g.lineWidth = 3.2 * s; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1 * s; g.stroke();
    }
    if (L.patch && !fl) { const a = at(0.7, sw * 0.4); g.fillStyle = L.patch; g.beginPath(); g.arc(a[0], a[1], 3 * s, 0, 7); g.fill(); }
    if (L.gamchha) {
      const a = at(0.98, -sw * 0.7), b = at(0.4, sw * 0.9), c = at(0.5, sw * 1.05), d2 = at(1.0, -sw * 0.2);
      g.fillStyle = fl ? '#fff' : plaid(L.gamchha, '#e9e2cf');
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d2[0], d2[1]); g.closePath(); g.fill();
    }
    // ৫. গলা ও মাথা
    const hang = pose.lean + pose.head;
    const hcx = nk[0] + Math.sin(hang) * 13 * s, hcy = nk[1] - Math.cos(hang) * 13 * s;
    limb(sh[0] + px * 1 * s, sh[1] + py * 1 * s, nk[0] + Math.sin(hang) * 3 * s, nk[1] - Math.cos(hang) * 3 * s, 9 * s, 8.5 * s, L.skin, -0.1, fl);
    g.save(); g.translate(hcx, hcy); g.rotate(hang); g.scale(s, s); drawHead(L, fl, o.ph || 0); g.restore();
    // ৬. সামনের হাত ও অস্ত্র
    const front = drawArm(1);
    if (o.weapon) {
      let wa = pose.wa;
      if (wa == null) {
        if (o.weapon === 'dao') wa = front.a2 + 1.3;
        else if (o.weapon === 'rifle') wa = front.a2;
        else wa = front.a2 + 1.45;
      }
      drawWeapon(o.weapon, front.hx + Math.sin(front.a2) * 2 * s, front.hy + Math.cos(front.a2) * 2 * s, wa, s, fl);
    }
    hand(front, 0);
    g.restore();
    return { hipY };
  }

  /* ================================================================ পটভূমি */
  const LW = 1920;
  function wrapDraw(fn, x, margin = 260) { fn(x); if (x < margin) fn(x + LW); if (x > LW - margin) fn(x - LW); }
  function mangrove(c, x, base, h, trunk, leaf, R, roots = true) {
    c.lineCap = 'round';
    const rootTop = base - h * 0.22;
    if (roots) {
      c.strokeStyle = trunk; c.lineWidth = Math.max(1.5, h * 0.012);
      const n = 5 + Math.floor(R() * 4);
      for (let i = 0; i < n; i++) {
        const ex = x + (i / (n - 1) - 0.5) * h * 0.42 + (R() - 0.5) * 8;
        c.beginPath(); c.moveTo(x + (R() - 0.5) * 4, rootTop + R() * 10);
        c.quadraticCurveTo((x + ex) / 2 + (ex - x) * 0.3, rootTop - h * 0.04, ex, base); c.stroke();
      }
    }
    const tw = Math.max(3, h * 0.045);
    c.fillStyle = trunk; c.beginPath();
    c.moveTo(x - tw, rootTop + 8); c.quadraticCurveTo(x - tw * 0.6, base - h * 0.6, x - tw * 0.35, base - h * 0.86);
    c.lineTo(x + tw * 0.35, base - h * 0.86); c.quadraticCurveTo(x + tw * 0.6, base - h * 0.6, x + tw, rootTop + 8); c.closePath(); c.fill();
    c.strokeStyle = trunk; c.lineWidth = tw * 0.5;
    for (let i = 0; i < 3; i++) {
      const by = base - h * (0.55 + i * 0.1), dir = i % 2 ? 1 : -1;
      c.beginPath(); c.moveTo(x, by); c.quadraticCurveTo(x + dir * h * 0.12, by - h * 0.05, x + dir * h * 0.2, by - h * 0.12); c.stroke();
    }
    const cy = base - h * 0.82;
    for (let i = 0; i < 11; i++) {
      const rx = (R() - 0.5) * h * 0.55, ry = (R() - 0.6) * h * 0.25, r = h * (0.1 + R() * 0.12);
      c.fillStyle = shade(leaf, (R() - 0.5) * 0.3);
      c.beginPath(); c.ellipse(x + rx, cy + ry, r * 1.25, r * 0.85, 0, 0, 7); c.fill();
    }
  }
  function spikes(c, x, y, n, col, R, hmax = 14) {
    c.strokeStyle = col; c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const xx = x + (R() - 0.5) * 70, hh = 4 + R() * hmax;
      c.lineWidth = 1.5 + R() * 1.5;
      c.beginPath(); c.moveTo(xx, y + R() * 6); c.lineTo(xx + (R() - 0.5) * 2, y - hh); c.stroke();
    }
  }
  function treeline(c, y, amp, col, R, step = 24) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, c.canvas.height);
    const pts = [];
    for (let x = 0; x <= LW; x += step) pts.push(y - R() * amp - Math.sin(x * 0.004) * amp * 0.4);
    pts[pts.length - 1] = pts[0];
    pts.forEach((yy, i) => c.lineTo(i * step, yy));
    c.lineTo(LW, c.canvas.height); c.closePath(); c.fill();
  }
  function groundTile(kind) {
    const tw = 1024, th = H - GY0 + 30, c = mk(tw, th), x = c.getContext('2d'), R = mulberry(kind.length * 31 + 7);
    const blotch = (n, cols, rmin, rmax, a) => {
      for (let i = 0; i < n; i++) {
        const px = R() * tw, py = R() * th, r = rmin + R() * (rmax - rmin);
        x.globalAlpha = a; x.fillStyle = pick2(cols, R);
        [px, px - tw, px + tw].forEach((xx) => { x.beginPath(); x.ellipse(xx, py, r * 1.8, r * 0.6, 0, 0, 7); x.fill(); });
      }
      x.globalAlpha = 1;
    };
    let gr = x.createLinearGradient(0, 0, 0, th);
    if (kind === 'river') {
      gr.addColorStop(0, '#5a4630'); gr.addColorStop(0.15, '#6b5338'); gr.addColorStop(1, '#3f2f20');
      x.fillStyle = gr; x.fillRect(0, 0, tw, th);
      blotch(160, ['#7a6040', '#4a3826', '#58452e', '#8a7050'], 4, 22, 0.25);
      for (let i = 0; i < 12; i++) { // পানির ডোবা
        const px = R() * tw, py = 40 + R() * (th - 60), r = 18 + R() * 30;
        x.fillStyle = 'rgba(120,140,140,.35)'; x.beginPath(); x.ellipse(px, py, r * 2, r * 0.45, 0, 0, 7); x.fill();
        x.fillStyle = 'rgba(220,230,220,.15)'; x.beginPath(); x.ellipse(px - r * 0.4, py - 2, r * 0.9, r * 0.12, 0, 0, 7); x.fill();
      }
      for (let i = 0; i < 70; i++) spikes(x, R() * tw, 10 + R() * (th - 20), 2, 'rgba(60,45,30,.85)', R, 10);
      x.fillStyle = '#3e5a2a';
      for (let i = 0; i < 90; i++) { const px = R() * tw; x.beginPath(); x.ellipse(px, 6 + R() * 10, 6 + R() * 10, 3, 0, 0, 7); x.fill(); }
    } else if (kind === 'jungle') {
      gr.addColorStop(0, '#3a2e1e'); gr.addColorStop(1, '#241b11');
      x.fillStyle = gr; x.fillRect(0, 0, tw, th);
      blotch(120, ['#4b3a24', '#2a2015', '#3b4a22'], 6, 26, 0.3);
      for (let i = 0; i < 900; i++) {
        const px = R() * tw, py = R() * th, r = 2 + R() * 4;
        x.fillStyle = pick2(['#6b4f2a', '#8a6a35', '#4a5a25', '#5d4520', '#3a2a16', '#7a5a28'], R);
        x.beginPath(); x.ellipse(px, py, r * 1.6, r * 0.6, R() * 3, 0, 7); x.fill();
      }
      for (let i = 0; i < 60; i++) spikes(x, R() * tw, 10 + R() * (th - 20), 3, 'rgba(70,52,32,.9)', R, 13);
    } else if (kind === 'boat') {
      gr.addColorStop(0, '#8a5d36'); gr.addColorStop(1, '#5e3b20');
      x.fillStyle = gr; x.fillRect(0, 0, tw, th);
      let y = 0, hgt = 10;
      while (y < th) {
        x.fillStyle = 'rgba(40,22,10,.55)'; x.fillRect(0, y, tw, 1.5);
        let px = R() * 140;
        while (px < tw) { x.fillRect(px, y, 1.5, hgt); px += 140 + R() * 160; }
        for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(255,220,170,.06)'; x.fillRect(R() * tw, y + 2 + R() * (hgt - 4), 80 + R() * 160, 1); }
        y += hgt; hgt *= 1.12;
      }
      blotch(40, ['#3a2210', '#a07040'], 6, 20, 0.15);
    } else if (kind === 'ware') {
      gr.addColorStop(0, '#5d5d58'); gr.addColorStop(1, '#3d3d39');
      x.fillStyle = gr; x.fillRect(0, 0, tw, th);
      blotch(80, ['#2f2f2c', '#6d6d66', '#4a4030'], 8, 40, 0.18);
      x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1.5;
      for (let i = 0; i < 9; i++) { const px = i * 128; x.beginPath(); x.moveTo(px, 0); x.lineTo(px - 60, th); x.stroke(); }
      [0.25, 0.55].forEach((f) => { x.beginPath(); x.moveTo(0, th * f); x.lineTo(tw, th * f); x.stroke(); });
      for (let i = 0; i < 10; i++) { x.beginPath(); let px = R() * tw, py = R() * th; x.moveTo(px, py);
        for (let k = 0; k < 4; k++) { px += (R() - 0.5) * 30; py += R() * 12; x.lineTo(px, py); } x.stroke(); }
    } else { // drive: কাঁচা রাস্তা
      gr.addColorStop(0, '#3c5a24'); gr.addColorStop(0.08, '#3c5a24'); gr.addColorStop(0.1, '#7a6040'); gr.addColorStop(0.9, '#6a5236'); gr.addColorStop(0.93, '#3c5a24'); gr.addColorStop(1, '#2f4a1c');
      x.fillStyle = gr; x.fillRect(0, 0, tw, th);
      blotch(140, ['#8a7050', '#5a4430', '#7a6545'], 4, 18, 0.25);
      x.strokeStyle = 'rgba(50,36,22,.45)'; x.lineWidth = 6;
      [0.32, 0.4, 0.66, 0.74].forEach((f) => { x.beginPath(); x.moveTo(0, th * f); for (let px = 0; px <= tw; px += 64) x.lineTo(px, th * f + Math.sin(px * 0.02) * 2); x.stroke(); });
      x.fillStyle = '#4a6a2a';
      for (let i = 0; i < 160; i++) { const px = R() * tw, top = R() < 0.5; x.beginPath(); x.ellipse(px, top ? 4 + R() * 18 : th - 4 - R() * 20, 5 + R() * 8, 2.5, 0, 0, 7); x.fill(); }
    }
    return c;
  }
  function pick2(a, R) { return a[Math.floor(R() * a.length)]; }

  function buildLayers(kind) {
    const R = mulberry(kind.length * 977 + 13);
    const layers = [];
    const layer = (h, y, f, draw) => { const c = mk(LW, h); draw(c.getContext('2d'), h); layers.push({ c, y, f }); };
    if (kind === 'river') {
      layer(140, 120, 0.1, (c, h) => {
        treeline(c, 70, 26, '#5f7b78', R); treeline(c, 92, 22, '#4a6663', R);
        c.fillStyle = '#2f3e3c'; // দূরের নৌকা
        [420, 1350].forEach((bx) => { c.beginPath(); c.moveTo(bx, 108); c.quadraticCurveTo(bx + 40, 118, bx + 80, 108); c.lineTo(bx + 70, 112); c.lineTo(bx + 10, 112); c.fill();
          c.fillRect(bx + 30, 92, 22, 14); });
      });
      layer(340, GY0 - 330, 0.85, (c, h) => {
        for (let i = 0; i < 5; i++) { const x = 180 + i * 380 + R() * 120; wrapDraw((xx) => mangrove(c, xx, h - 2, 220 + R() * 90, '#3b2c1e', '#33562a', mulberry(i * 7 + 1)), x); }
        c.fillStyle = '#6b4a2a'; // কাঠের ঘাট
        [700, 1650].forEach((jx) => { for (let k = 0; k < 6; k++) c.fillRect(jx + k * 22, h - 40, 6, 40); c.fillRect(jx - 6, h - 44, 140, 8); });
      });
      layer(50, H - 46, 1.25, (c, h) => { for (let i = 0; i < 30; i++) spikes(c, R() * LW, h, 6, '#2a1d12', R, 26); });
    } else if (kind === 'jungle') {
      layer(330, 0, 0.15, (c, h) => {
        for (let i = 0; i < 26; i++) wrapDraw((xx) => mangrove(c, xx, 300, 220 + R() * 80, '#4b5a4a', '#4f6e52', mulberry(i + 3), false), R() * LW);
        c.fillStyle = 'rgba(160,190,160,.25)'; c.fillRect(0, 0, LW, h);
      });
      layer(340, 0, 0.42, (c, h) => {
        for (let i = 0; i < 12; i++) wrapDraw((xx) => mangrove(c, xx, 316, 250 + R() * 70, '#2f2a20', '#2c4a26', mulberry(i + 40)), R() * LW);
      });
      layer(380, GY0 - 372, 0.8, (c, h) => {
        for (let i = 0; i < 5; i++) wrapDraw((xx) => mangrove(c, xx, h - 4, 330 + R() * 40, '#231a12', '#1f3a1c', mulberry(i + 90)), 150 + i * 390 + R() * 80);
      });
      layer(70, H - 66, 1.3, (c, h) => {
        for (let i = 0; i < 18; i++) { const x = R() * LW;
          wrapDraw((xx) => { for (let k = 0; k < 7; k++) { c.strokeStyle = shade('#1f3a18', (R() - 0.5) * 0.4); c.lineWidth = 3; c.beginPath(); c.moveTo(xx, h);
            c.quadraticCurveTo(xx + (k - 3) * 9, h - 40, xx + (k - 3) * 20, h - 30 - R() * 30); c.stroke(); } }, x); }
      });
    } else if (kind === 'boat') {
      layer(120, 150, 0.08, (c, h) => { treeline(c, 60, 22, '#6f8a80', R); treeline(c, 80, 14, '#56706a', R); });
      layer(GY0 - 236, 236, 1, (c, h) => {
        // রেলিং আর কেবিন
        c.fillStyle = '#7a2a22'; c.fillRect(0, h - 26, LW, 26);
        c.fillStyle = '#e6d6a8'; c.fillRect(0, h - 26, LW, 4);
        c.fillStyle = '#2a5a3a'; c.fillRect(0, h - 8, LW, 8);
        for (let x = 0; x < LW; x += 60) { c.fillStyle = '#5a3a22'; c.fillRect(x, h - 64, 6, 40); }
        c.strokeStyle = '#c9b48a'; c.lineWidth = 2;
        [h - 60, h - 44].forEach((y) => { c.beginPath(); c.moveTo(0, y); c.lineTo(LW, y); c.stroke(); });
        [320, 1240].forEach((cx) => {
          c.fillStyle = '#2f6a8a'; c.fillRect(cx, h - 88, 260, 64);
          c.fillStyle = '#e8d9a8'; c.fillRect(cx - 10, h - 94, 280, 8);
          c.fillStyle = '#b8342b'; c.fillRect(cx, h - 30, 260, 6);
          for (let k = 0; k < 4; k++) { c.fillStyle = '#123040'; c.fillRect(cx + 18 + k * 60, h - 76, 36, 24); c.fillStyle = 'rgba(200,230,255,.25)'; c.fillRect(cx + 20 + k * 60, h - 74, 10, 20); }
        });
        [880, 1760].forEach((rx) => { c.strokeStyle = '#e8702a'; c.lineWidth = 7; c.beginPath(); c.arc(rx, h - 48, 13, 0, 7); c.stroke();
          c.strokeStyle = '#fff'; c.lineWidth = 7; c.setLineDash([6, 14]); c.beginPath(); c.arc(rx, h - 48, 13, 0, 7); c.stroke(); c.setLineDash([]); });
      });
    } else if (kind === 'ware') {
      layer(GY0 - 10, 0, 0.9, (c, h) => {
        let gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a1d17'); gr.addColorStop(1, '#5a3a2a');
        c.fillStyle = gr; c.fillRect(0, 0, LW, h);
        for (let y = 60; y < h; y += 14) { const off = (y / 14) % 2 ? 0 : 20;
          for (let x = -off; x < LW; x += 40) { c.fillStyle = shade('#6a3f2c', (R() - 0.5) * 0.25); c.fillRect(x + 1, y + 1, 38, 12); } }
        c.fillStyle = '#1a1210'; c.fillRect(0, 0, LW, 60);
        for (let x = 0; x < LW; x += 240) { c.fillStyle = '#2a201a'; c.fillRect(x, 0, 18, h); c.fillRect(x - 40, 46, 98, 14); }
        [180, 1100].forEach((wx) => { c.fillStyle = '#0d1418'; c.fillRect(wx, 90, 120, 70);
          c.fillStyle = 'rgba(160,200,230,.28)'; c.fillRect(wx + 6, 96, 50, 58); c.fillRect(wx + 64, 96, 50, 58); });
        // খাঁচা আর তার ভেতরে প্রাণী
        const cage = (x, w, animal) => {
          const y0 = h - 120;
          c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y0, w, 110);
          c.fillStyle = '#1a1310';
          if (animal === 'deer') {
            c.fillStyle = '#8a5a32'; c.beginPath(); c.ellipse(x + w / 2, y0 + 68, 34, 16, 0, 0, 7); c.fill();
            c.fillRect(x + w / 2 - 26, y0 + 74, 5, 30); c.fillRect(x + w / 2 + 20, y0 + 74, 5, 30);
            c.beginPath(); c.ellipse(x + w / 2 + 38, y0 + 46, 9, 7, -0.4, 0, 7); c.fill();
            c.fillStyle = '#f1e6d0'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x + w / 2 - 20 + k * 8, y0 + 62 + (k % 2) * 6, 2, 0, 7); c.fill(); }
            c.strokeStyle = '#5a3a1e'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w / 2 + 36, y0 + 40); c.lineTo(x + w / 2 + 30, y0 + 22); c.lineTo(x + w / 2 + 24, y0 + 26); c.stroke();
          } else {
            c.fillStyle = '#d27a28'; c.beginPath(); c.ellipse(x + w / 2, y0 + 80, 38, 18, 0, 0, 7); c.fill();
            c.beginPath(); c.arc(x + w / 2 + 38, y0 + 70, 14, 0, 7); c.fill();
            c.strokeStyle = '#1a1008'; c.lineWidth = 3; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(x + w / 2 - 26 + k * 10, y0 + 64); c.lineTo(x + w / 2 - 22 + k * 10, y0 + 92); c.stroke(); }
            c.fillStyle = '#f1e6d0'; c.beginPath(); c.arc(x + w / 2 + 44, y0 + 76, 6, 0, 7); c.fill();
          }
          c.fillStyle = '#9aa0a4'; for (let bx = x; bx <= x + w; bx += 12) c.fillRect(bx, y0, 3, 110);
          c.fillRect(x, y0, w + 3, 5); c.fillRect(x, y0 + 105, w + 3, 5);
        };
        cage(420, 130, 'deer'); cage(900, 150, 'tiger'); cage(1500, 130, 'deer');
        const crate = (x, y, s) => { c.fillStyle = '#8a6236'; c.fillRect(x, y, s, s); c.strokeStyle = '#4a3018'; c.lineWidth = 3; c.strokeRect(x + 2, y + 2, s - 4, s - 4);
          c.beginPath(); c.moveTo(x + 4, y + 4); c.lineTo(x + s - 4, y + s - 4); c.stroke(); };
        [[640, 0], [700, 0], [668, 1], [1260, 0], [1320, 0], [1720, 0]].forEach(([x, row]) => crate(x, h - 66 - row * 60, 60));
      });
    } else if (kind === 'drive') {
      layer(120, 150, 0.1, (c) => { treeline(c, 70, 30, '#6a6a55', R); treeline(c, 90, 20, '#4c5a40', R); });
      layer(260, 60, 0.35, (c, h) => { for (let i = 0; i < 16; i++) wrapDraw((xx) => mangrove(c, xx, h - 2, 160 + R() * 60, '#3b3226', '#3a5a2c', mulberry(i + 200), false), R() * LW); });
      layer(340, GY0 - 330, 0.7, (c, h) => { for (let i = 0; i < 7; i++) wrapDraw((xx) => mangrove(c, xx, h - 2, 260 + R() * 60, '#2a2018', '#284a22', mulberry(i + 300), false), 100 + i * 270 + R() * 60); });
      layer(60, H - 56, 1.3, (c, h) => { for (let i = 0; i < 40; i++) { const x = R() * LW; c.fillStyle = shade('#2a4a1a', (R() - 0.5) * 0.3); c.beginPath(); c.ellipse(x, h, 30 + R() * 30, 18 + R() * 14, 0, Math.PI, 0); c.fill(); } });
    }
    return { layers, ground: groundTile(kind), kind };
  }

  const skyGrad = {};
  function drawSky(kind) {
    if (!skyGrad[kind]) {
      const gr = mainCtx.createLinearGradient(0, 0, 0, GY0);
      const cols = {
        river: ['#2c3e66', '#e08a5a', '#f6c98a'], jungle: ['#0e2218', '#2c4a32', '#58775a'],
        boat: ['#4a7ab0', '#a8c8d8', '#e8e2c8'], ware: ['#120c0a', '#1c1310', '#2a1c16'], drive: ['#3a2a5a', '#d06a4a', '#f2b86a'],
      }[kind];
      gr.addColorStop(0, cols[0]); gr.addColorStop(0.6, cols[1]); gr.addColorStop(1, cols[2]);
      skyGrad[kind] = gr;
    }
    g.fillStyle = skyGrad[kind]; g.fillRect(0, 0, W, GY0);
    if (kind === 'river' || kind === 'drive') {
      const gr = g.createRadialGradient(720, 200, 4, 720, 200, 90);
      gr.addColorStop(0, 'rgba(255,240,200,.95)'); gr.addColorStop(0.25, 'rgba(255,200,130,.5)'); gr.addColorStop(1, 'rgba(255,180,120,0)');
      g.fillStyle = gr; g.fillRect(600, 100, 240, 200);
    }
  }
  function drawWater(y0, y1, off, tint) {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, tint[0]); gr.addColorStop(1, tint[1]);
    g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0);
    g.strokeStyle = 'rgba(255,240,210,.22)'; g.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) {
      const yy = y0 + 6 + ((i * 37) % (y1 - y0 - 8));
      const xx = ((((i * 211 - off * (0.3 + (yy - y0) / (y1 - y0))) % (W + 120)) + W + 120) % (W + 120)) - 60;
      g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 18 + (i % 4) * 8, yy); g.stroke();
    }
  }
  function drawBackground(bg, camX) {
    drawSky(bg.kind);
    const t = S.time;
    bg.layers.forEach((L, i) => {
      if (bg.kind === 'river' && i === 1) drawWater(214, GY0, camX * 0.4 + t * 20, ['#7a8a80', '#4e6662']);
      if (bg.kind === 'boat' && i === 1) drawWater(200, GY0, camX * 0.3 + t * 60, ['#7a9aa0', '#4a6a70']);
      if (i === bg.layers.length - 1 && L.y > GY0) return; // সামনের স্তর পরে আঁকা হবে
      const off = -(((camX * L.f) % LW) + LW) % LW;
      g.drawImage(L.c, off, L.y); g.drawImage(L.c, off + LW, L.y);
    });
    const gt = bg.ground, gw = gt.width, off = -((camX % gw) + gw) % gw;
    for (let x = off; x < W; x += gw) g.drawImage(gt, x, GY0 - 18);
    if (bg.kind === 'jungle') {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const x = ((i * 300 - camX * 0.3) % 1200 + 1200) % 1200 - 120;
        const gr = g.createLinearGradient(x, 0, x + 160, H);
        gr.addColorStop(0, 'rgba(255,240,180,.12)'); gr.addColorStop(1, 'rgba(255,240,180,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x + 260, H); g.lineTo(x + 140, H); g.fill();
      }
      g.restore();
    }
    if (bg.kind === 'ware') {
      for (let i = 0; i < 5; i++) {
        const x = ((i * 300 - camX) % 1500 + 1500) % 1500 - 200;
        g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 70); g.stroke();
        g.fillStyle = '#2a2a2a'; g.beginPath(); g.moveTo(x - 16, 82); g.lineTo(x + 16, 82); g.lineTo(x + 8, 70); g.lineTo(x - 8, 70); g.fill();
        const gr = g.createLinearGradient(x, 82, x, H);
        gr.addColorStop(0, 'rgba(255,214,140,.32)'); gr.addColorStop(1, 'rgba(255,214,140,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x - 14, 82); g.lineTo(x + 14, 82); g.lineTo(x + 150, H); g.lineTo(x - 150, H); g.fill();
      }
    }
  }
  function drawForeground(bg, camX) {
    const L = bg.layers[bg.layers.length - 1];
    if (!L || L.y <= GY0) return;
    const off = -(((camX * L.f) % LW) + LW) % LW;
    g.drawImage(L.c, off, L.y); g.drawImage(L.c, off + LW, L.y);
  }

  /* ================================================================ ইনপুট */
  const keys = {}, press = { atk: false, kick: false, jump: false, spec: false };
  const inp = { x: 0, y: 0 };
  const touchDir = { x: 0, y: 0 }, touchHeld = {};
  const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd',
    KeyJ: 'atk', KeyZ: 'atk', KeyK: 'kick', KeyX: 'kick', Space: 'jump', KeyI: 'jump', KeyL: 'spec', KeyC: 'spec' };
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
      audio(); press[k] = true; b.classList.add('on'); e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      // ঘুষি/লাথি চেপে ধরে রাখলে নিজে থেকেই কম্বো চলতে থাকে
      clearInterval(rep);
      if (k === 'atk' || k === 'kick') rep = setInterval(() => { press[k] = true; }, 230);
    };
    const up = () => { b.classList.remove('on'); clearInterval(rep); rep = null; };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  /* ================================================================ গেমের অবস্থা */
  const BEST_KEY = 'sundarban-rangers-best';
  let best = 0;
  try { best = +localStorage.getItem(BEST_KEY) || 0; } catch (e) { best = 0; }
  const S = {
    mode: 'menu', paused: false, heroId: 'rashed', stageIdx: 0, st: null, bg: null, camX: 0, time: 0,
    player: null, enemies: [], crates: [], items: [], bullets: [], fx: [], score: 0, lives: 3,
    waveIdx: 0, waveActive: false, lockX: 0, spawnQ: [], spawnT: 0, banner: null, goT: 0, shake: 0, hitstop: 0,
    lastHit: null, lastHitT: 0, endT: 0, bossSummoned: false, D: null,
  };

  function makePlayer(id) {
    const h = HEROES[id];
    return { kind: 'player', id, hero: h, look: h.look, s: h.scale, x: 140, y: 440, z: 0, vz: 0, vx: 0, face: 1,
      hp: h.maxHp, maxHp: h.maxHp, state: 'idle', st: 0, anim: 'idle', at: 0, ph: 0, inv: 1.5, combo: 0, comboT: 0,
      weapon: h.staff ? 'lathi' : null, uses: 0, hitSet: null, buffered: false, flash: 0, rot: 0, atkName: null, shot: false };
  }
  let enemyCount = 0;
  function makeEnemy(type, x, y) {
    const d = ENEMIES[type];
    return { kind: 'enemy', type, def: d, look: d.look, s: d.s, x, y, z: 0, vz: 0, vx: 0, face: -1, hp: d.hp, maxHp: d.hp,
      state: 'walk', st: 0, anim: 'walk', at: 0, ph: Math.random() * 6, inv: 0, cd: rnd(0.6, 1.4), weapon: d.weapon || null,
      flash: 0, rot: 0, idx: enemyCount++, hits: 0, hitT: 0, hitSet: null, charge: 0 };
  }

  function loadStage(i) {
    S.stageIdx = i; S.st = STAGES[i]; S.bg = buildLayers(S.st.bg);
    S.enemies = []; S.crates = []; S.items = []; S.bullets = []; S.fx = [];
    S.camX = 0; S.waveIdx = 0; S.waveActive = false; S.spawnQ = []; S.goT = 0; S.endT = 0; S.lastHit = null; S.bossSummoned = false;
    S.banner = { title: `পর্ব ${bn(i + 1)} — ${S.st.name}`, sub: S.st.sub, t: 0 };
    if (S.st.drive) { S.mode = 'drive'; initDrive(); return; }
    S.mode = 'fight';
    const p = S.player;
    Object.assign(p, { x: 140, y: 430, z: 0, vz: 0, vx: 0, face: 1, state: 'idle', anim: 'idle', inv: 1.5, rot: 0 });
    (S.st.crates || []).forEach(([x, drop]) => S.crates.push({ kind: 'crate', x, y: rnd(GY0 + 30, GY1 - 20), z: 0, hp: 1, drop, flash: 0 }));
  }

  function startGame() {
    audio();
    S.score = 0; S.lives = 3; S.time = 0;
    S.player = makePlayer(S.heroId);
    loadStage(0);
    show('menu', false); show('over', false); show('pause', false);
    document.getElementById('topbtns').classList.remove('hidden');
    document.getElementById('touch').classList.toggle('hidden', !isTouch);
    S.paused = false;
  }

  /* ================================================================ লড়াই */
  function attacksFor(p) {
    if (p.weapon === 'rifle') return ['shoot', 'shoot', 'shoot'];
    if (p.weapon === 'dao') return ['swing', 'swing', 'swing'];
    if (p.weapon === 'lathi') return ['thrust', 'thrust', 'swing'];
    return p.hero.combo;
  }
  function startAttack(e, name, dur) {
    e.state = 'attack'; e.st = 0; e.at = 0; e.atkName = name; e.anim = name === 'spin' ? 'spin' : name;
    e.atkDur = dur || ATK[name].dur; e.hitSet = new Set(); e.shot = false; e.buffered = false; e.usedThis = false;
    if (name !== 'shoot') sfx('swing');
  }
  function doAttack(p, type) {
    p.atkType = type === 'kick' ? 'kick' : 'punch';
    const list = type === 'kick' ? p.hero.kicks : attacksFor(p);
    const idx = p.comboT > 0 && p.combo < 2 ? p.combo + 1 : 0;
    p.combo = idx;
    const name = list[idx];
    startAttack(p, name, ATK[name].dur / p.hero.atkSpeed);
  }
  function tryPickup(p) {
    for (const it of S.items) {
      if (Math.abs(it.x - p.x) < 40 && Math.abs(it.y - p.y) < 20) {
        if (it.type === 'honey' || it.type === 'food') {
          const heal = it.type === 'honey' ? 30 : 60;
          p.hp = Math.min(p.maxHp, p.hp + heal); sfx('eat');
          addText(p.x, p.y, 150, `+${bn(heal)} ❤`, '#7dff9a'); S.score += 50;
        } else {
          dropWeapon(p);
          p.weapon = it.type; p.uses = it.uses != null ? it.uses : WEAPON_INFO[it.type].uses; sfx('pickup');
          addText(p.x, p.y, 150, WEAPON_INFO[it.type].name + '!', '#ffd36b');
        }
        S.items.splice(S.items.indexOf(it), 1);
        return true;
      }
    }
    return false;
  }
  function dropWeapon(p) {
    if (!p.weapon || (p.weapon === 'lathi' && p.hero && p.hero.staff)) return;
    addItem({ type: p.weapon, x: p.x - p.face * 30, y: p.y, uses: p.uses, t: 0 });
    p.weapon = p.hero && p.hero.staff ? 'lathi' : null; p.uses = 0;
  }
  function useWeapon(p) {
    if (!p.weapon || (p.weapon === 'lathi' && p.hero.staff)) return;
    p.uses--;
    if (p.uses <= 0) { p.weapon = p.hero.staff ? 'lathi' : null; addText(p.x, p.y, 150, 'অস্ত্র শেষ', '#ffb0a0'); }
  }

  function damage(t, dmg, dir, knock, kb, vz) {
    if (t.state === 'dead' || t.inv > 0) return false;
    if (t.state === 'down' && t.z <= 0) return false;
    t.hp -= dmg; t.flash = 0.12;
    if (t.kind === 'enemy') { S.lastHit = t; S.lastHitT = 3; t.hits++; t.hitT = 1.2; }
    const armor = t.def && t.def.armor && dmg < t.def.armor && t.hp > 0 && !knock;
    if (armor) return true; // ভারী শত্রু ছোট আঘাতে টলে না
    if (t.hp <= 0 || knock || t.state === 'down' || (t.kind === 'enemy' && t.hits >= 4)) {
      t.state = 'down'; t.st = 0; t.anim = 'down'; t.vx = dir * (kb || 230); t.vz = vz || 360; t.z = Math.max(t.z, 1); t.hits = 0;
      t.face = -dir;
      if (t.kind === 'player') dropWeapon(t);
      if (t.hp <= 0 && t.kind === 'enemy') sfx('ko');
    } else {
      t.state = 'hurt'; t.st = 0; t.anim = 'hurt'; t.x += dir * 10; t.face = -dir;
    }
    return true;
  }
  function hitTargets(e, atk) {
    const range = (atk.range || 60) + (e.kind === 'player' && (!e.weapon || atk.foot) ? e.hero.reach : 0);
    const targets = e.kind === 'player' ? S.enemies.concat(S.crates) : [S.player];
    let any = false;
    for (const t of targets) {
      if (e.hitSet.has(t) || t.state === 'dead') continue;
      const dx = (t.x - e.x) * e.face, dy = Math.abs(t.y - e.y);
      const okX = atk.around ? Math.abs(t.x - e.x) < range : dx > -14 && dx < range * (e.s || 1);
      if (!okX || dy > 22 || Math.abs((t.z || 0) - (e.z || 0)) > 70) continue;
      e.hitSet.add(t);
      if (t.kind === 'crate') { breakCrate(t); any = true; continue; }
      const dir = atk.around ? Math.sign(t.x - e.x) || 1 : e.face;
      const pw = e.kind === 'player' ? e.hero.power * (atk.foot ? e.hero.kickPow : 1) : 1;
      const armed = e.kind === 'player' ? !atk.foot && e.weapon : e.weapon;
      const dmg = Math.round((e.kind === 'player' ? atk.dmg * pw : e.def.dmg) * (armed === 'dao' && e.kind === 'player' ? 1.15 : 1));
      const knock = atk.knock || (e.kind === 'player' && e.combo === 2) || (e.kind === 'enemy' && (e.def.knockAtk || (e.def.boss && e.combo === 1)));
      if (damage(t, dmg, dir, knock, atk.launch ? 110 : 0, atk.launch ? 560 : 0)) {
        any = true;
        sfx(atk.blade || armed === 'dao' ? 'blade' : knock ? 'heavy' : 'hit');
        sparks(t.x, t.y, (t.z || 0) + 95 * (t.s || 1), knock ? 14 : 8);
        S.hitstop = knock ? 0.07 : 0.04; if (knock) S.shake = 6;
        if (e.kind === 'player') S.score += 10 + dmg;
        else { sfx('hurt'); S.shake = Math.max(S.shake, 4); }
      }
    }
    return any;
  }
  function breakCrate(c) {
    c.state = 'dead'; sfx('break');
    for (let i = 0; i < 9; i++) S.fx.push({ k: 'debris', x: c.x, y: c.y, h: 20 + Math.random() * 30, vx: rnd(-180, 180), vh: rnd(150, 380), t: 0, life: 1.2, r: rnd(0, 6), c: pick(['#8a6236', '#6a4826', '#a07a48']) });
    addItem({ type: c.drop, x: c.x, y: c.y, t: 0 });
    S.score += 30;
  }
  function addItem(it) {
    // পর্দার বাইরে পড়লে তোলা যায় না, তাই ভেতরে রাখি
    it.x = clamp(it.x, S.camX + 50, S.camX + W - 50); it.y = clamp(it.y, GY0 + 16, GY1 - 6);
    S.items.push(it);
  }
  function sparks(x, y, h, n) {
    for (let i = 0; i < n; i++) S.fx.push({ k: 'spark', x, y, h, vx: rnd(-260, 260), vh: rnd(-200, 260), t: 0, life: rnd(0.15, 0.3) });
    S.fx.push({ k: 'flash', x, y, h, t: 0, life: 0.12 });
  }
  function dust(x, y, n = 6) { for (let i = 0; i < n; i++) S.fx.push({ k: 'dust', x: x + rnd(-20, 20), y, h: rnd(0, 10), vx: rnd(-50, 50), vh: rnd(10, 40), t: 0, life: rnd(0.4, 0.7), r: rnd(6, 12) }); }
  function addText(x, y, h, text, col) { S.fx.push({ k: 'text', x, y, h, t: 0, life: 1.1, text, col }); }

  function spawnEnemy(type) {
    const fromLeft = Math.random() < 0.3 && type !== 'boss';
    const x = fromLeft ? S.camX - 60 : S.camX + W + 60;
    const e = makeEnemy(type, x, rnd(GY0 + 20, GY1 - 10));
    e.face = fromLeft ? 1 : -1;
    S.enemies.push(e);
    if (type === 'boss') { S.banner = { title: 'সর্দার বাঘা!', sub: 'চোরাশিকারি চক্রের নেতা', t: 0, boss: true }; S.shake = 8; }
  }

  function physicsDown(e, dt) {
    // উড়ে গিয়ে মাটিতে পড়া, তারপর শুয়ে থাকা
    e.x += e.vx * dt; e.z += e.vz * dt; e.vz -= GRAV * dt;
    if (e.z <= 0) {
      if (e.vz < -200) { dust(e.x - e.face * 40, e.y, 5); e.vz = -e.vz * 0.25; e.vx *= 0.4; if (Math.abs(e.vz) < 60) e.vz = 0; }
      else { e.vz = 0; e.vx = 0; }
      e.z = Math.max(0, e.z);
    }
    if (e.z === 0 && e.vz === 0) e.st += dt;
    if (e.kind === 'enemy') e.x = clamp(e.x, S.camX + 30, S.camX + W - 30);
  }
  function updateCommon(e, dt) {
    e.flash = Math.max(0, e.flash - dt);
    e.inv = Math.max(0, e.inv - dt);
    const target = e.state === 'down' || e.state === 'dead' ? -Math.PI / 2 * 0.96 : 0;
    e.rot += (target - e.rot) * Math.min(1, dt * 12);
  }

  function updatePlayer(p, dt) {
    updateCommon(p, dt);
    p.comboT -= dt;
    const h = p.hero, sp = h.speed;
    switch (p.state) {
      case 'idle': case 'walk': {
        if (press.jump) { p.state = 'jump'; p.vz = 560; p.air = null; p.anim = 'jump'; p.vx = inp.x * sp; break; }
        if (press.spec && p.hp > 10) { startAttack(p, 'spin'); p.hp = Math.max(1, p.hp - 8); p.inv = 0.5; break; }
        if (press.atk) { if (!tryPickup(p)) doAttack(p, 'punch'); break; }
        if (press.kick) { doAttack(p, 'kick'); break; }
        p.x += inp.x * sp * dt; p.y += inp.y * sp * 0.62 * dt;
        if (inp.x) p.face = Math.sign(inp.x);
        const moving = inp.x || inp.y;
        p.state = moving ? 'walk' : 'idle'; p.anim = p.state;
        p.ph += dt * (moving ? 9 * (sp / 150) : 2);
        break;
      }
      case 'jump': {
        p.x += inp.x * sp * dt; p.y += inp.y * sp * 0.35 * dt;
        p.vz -= GRAV * dt; p.z += p.vz * dt;
        if (!p.air && (press.atk || press.kick)) {
          p.air = press.kick ? 'jumpkick' : 'airpunch'; p.anim = p.air; p.hitSet = new Set(); sfx('swing');
        }
        if (p.air) hitTargets(p, ATK[p.air]);
        if (p.z <= 0) { p.z = 0; p.state = 'idle'; p.anim = 'idle'; dust(p.x, p.y, 3); }
        break;
      }
      case 'attack': {
        p.st += dt; p.at = Math.min(1, p.st / p.atkDur);
        const a = ATK[p.atkName];
        if (press.atk) p.buffered = 'punch'; else if (press.kick) p.buffered = 'kick';
        if (p.atkName === 'spin') { const ff = Math.floor(p.st / 0.07) % 2 ? 1 : -1; p.face = ff; }
        if (p.at >= a.a0 && p.at <= a.a1) {
          if (a.shot && !p.shot) {
            p.shot = true; sfx('shot'); S.shake = 3;
            S.bullets.push({ x: p.x + p.face * 55 * p.s, y: p.y, h: 100 * p.s, vx: p.face * 900, from: 'player', dmg: 24, life: 1.2 });
            S.fx.push({ k: 'muzzle', x: p.x + p.face * 70 * p.s, y: p.y, h: 100 * p.s, t: 0, life: 0.07, face: p.face });
            useWeapon(p);
          } else if (!a.shot) {
            if (hitTargets(p, a) && !p.usedThis && !a.foot) { p.usedThis = true; useWeapon(p); }
          }
        }
        if (p.st >= p.atkDur) {
          p.usedThis = false;
          if (p.atkName === 'spin') { p.combo = 0; p.state = 'idle'; p.anim = 'idle'; break; }
          if (p.buffered && p.combo < 2) { doAttackChain(p, p.buffered); }
          else { p.state = 'idle'; p.anim = 'idle'; p.comboT = 0.3; }
        }
        break;
      }
      case 'hurt':
        p.st += dt; if (p.st > 0.32) { p.state = 'idle'; p.anim = 'idle'; }
        break;
      case 'down':
        physicsDown(p, dt);
        if (p.st > (p.hp <= 0 ? 1.3 : 0.8)) {
          if (p.hp <= 0) loseLife();
          else { p.state = 'getup'; p.st = 0; p.anim = 'getup'; }
        }
        break;
      case 'getup':
        p.st += dt; if (p.st > 0.4) { p.state = 'idle'; p.anim = 'idle'; p.inv = 1.0; }
        break;
    }
    p.y = clamp(p.y, GY0 + 14, GY1 - 4);
    p.x = clamp(p.x, S.camX + 30, S.camX + W - 30);
  }
  function doAttackChain(p, type) {
    p.comboT = 1; doAttack(p, type);
  }
  function loseLife() {
    S.lives--;
    const p = S.player;
    if (S.lives <= 0) { gameOver(false); return; }
    p.hp = p.maxHp; p.state = 'getup'; p.st = 0; p.anim = 'getup'; p.inv = 2.6;
    addText(p.x, p.y, 170, 'আবার উঠে দাঁড়াও!', '#ffd36b');
    S.enemies.forEach((e) => { if (Math.abs(e.x - p.x) < 220 && e.state !== 'dead' && e.state !== 'down') damage(e, 0, Math.sign(e.x - p.x) || 1, true, 260); });
  }

  function attackersCount() { let n = 0; for (const e of S.enemies) if (e.state === 'windup' || e.state === 'attack' || e.state === 'charge') n++; return n; }
  function updateEnemy(e, dt) {
    updateCommon(e, dt);
    const p = S.player, d = e.def;
    e.cd -= dt; e.hitT -= dt; if (e.hitT <= 0) e.hits = 0;
    switch (e.state) {
      case 'idle': case 'walk': {
        const dx = p.x - e.x, dy = p.y - e.y;
        e.face = dx >= 0 ? 1 : -1;
        const pDown = p.state === 'down' || p.state === 'getup';
        let tx, ty;
        const side = dx > 0 ? -1 : 1;
        const onScreen = e.x > S.camX + 20 && e.x < S.camX + W - 20;
        if (e.type === 'gunner') {
          tx = p.x + side * 290; ty = p.y;
          if (Math.abs(dy) < 12 && Math.abs(dx) < 560 && e.cd <= 0 && onScreen && !pDown) {
            e.state = 'aim'; e.st = 0; e.anim = 'aim'; break;
          }
        } else {
          const close = Math.abs(dx) < d.range + 30;
          if (!pDown && (attackersCount() < 2 || close)) { tx = p.x + side * (d.range - 12); ty = p.y; }
          else { tx = p.x + side * (180 + (e.idx % 3) * 40); ty = p.y + (e.idx % 2 ? 46 : -46); }
          if (d.boss) {
            if (!S.bossSummoned && e.hp < e.maxHp * 0.5) { S.bossSummoned = true; S.spawnQ.push('thug', 'dao', 'gunner'); addText(e.x, e.y, 200, 'ধর ওকে!', '#ff8a7a'); }
            if (e.cd <= 0 && Math.abs(dy) < 16 && Math.abs(dx) > 200 && Math.abs(dx) < 460 && onScreen && Math.random() < dt * 1.5) {
              e.state = 'windup'; e.st = 0; e.anim = 'windup'; e.charging = true; e.wind = 0.6; break;
            }
          }
          if (Math.abs(dx) <= d.range * e.s && Math.abs(dy) < 16 && e.cd <= 0 && attackersCount() < 2 && !pDown && onScreen) {
            e.state = 'windup'; e.st = 0; e.anim = 'windup'; e.wind = d.wind; e.charging = false; e.combo = 0; break;
          }
        }
        // পর্দার বাইরে দাঁড়িয়ে থাকলে ঢেউ শেষ হয় না: গন্তব্য পর্দার ভেতরে রাখি
        if (e.type === 'gunner' && (tx < S.camX + 50 || tx > S.camX + W - 50)) tx = p.x - side * 290;
        tx = clamp(tx, S.camX + 50, S.camX + W - 50);
        // আলাদা আলাদা দাঁড়ানো
        for (const o of S.enemies) if (o !== e && o.state !== 'dead') {
          const ox = e.x - o.x, oy = e.y - o.y, dd = Math.hypot(ox, oy * 2);
          // শুধু ডানে-বাঁয়ে ঠেলি; উপর-নিচে ঠেললে কেউ খেলোয়াড়ের লাইনে আসতে পারে না
          if (dd < 36 && dd > 0.1) tx += (ox >= 0 ? 1 : -1) * 26;
        }
        const mx = tx - e.x, my = ty - e.y, md = Math.hypot(mx, my * 1.5);
        if (md > 8) {
          const sp = d.speed * (onScreen ? 1 : 1.4);
          e.x += (mx / md) * sp * dt; e.y += ((my * 1.5) / md) * sp * 0.6 * dt;
          e.state = 'walk'; e.anim = 'walk'; e.ph += dt * 8.5;
        } else { e.state = 'idle'; e.anim = 'idle'; e.ph += dt * 2; }
        break;
      }
      case 'windup':
        e.st += dt; e.at = e.st / e.wind;
        if (e.st >= e.wind) {
          if (e.charging) { e.state = 'charge'; e.st = 0; e.anim = 'run'; e.hitSet = new Set(); sfx('swing'); }
          else startAttack(e, d.atk, d.dur);
        }
        break;
      case 'attack': {
        e.st += dt; e.at = Math.min(1, e.st / e.atkDur);
        const a = ATK[e.atkName];
        if (e.atkName !== 'shoot' && e.at >= a.a0 && e.at <= a.a1) hitTargets(e, { range: d.range, knock: false });
        if (e.st >= e.atkDur) {
          if (d.boss && e.combo === 0 && Math.random() < 0.6) { e.combo = 1; startAttack(e, d.atk, d.dur); }
          else { e.state = 'idle'; e.anim = 'idle'; e.cd = rnd(d.cd[0], d.cd[1]); }
        }
        break;
      }
      case 'charge':
        e.st += dt; e.x += e.face * 430 * dt; e.ph += dt * 16;
        if (!e.hitSet.has(p) && Math.abs(p.x - e.x) < 50 && Math.abs(p.y - e.y) < 20 && p.z < 60) {
          e.hitSet.add(p); if (damage(p, 20, e.face, true, 320)) { sfx('heavy'); sparks(p.x, p.y, 90, 14); S.shake = 9; }
        }
        if (e.st > 0.75 || e.x < S.camX - 40 || e.x > S.camX + W + 40) { e.state = 'idle'; e.anim = 'idle'; e.cd = rnd(1, 1.6); e.x = clamp(e.x, S.camX + 30, S.camX + W - 30); }
        break;
      case 'aim':
        e.st += dt; e.at = e.st;
        e.face = p.x >= e.x ? 1 : -1;
        if (e.st >= d.wind) {
          e.state = 'attack'; e.st = 0; e.atkName = 'shoot'; e.anim = 'shoot'; e.atkDur = d.dur; e.hitSet = new Set();
          sfx('shot');
          S.bullets.push({ x: e.x + e.face * 55 * e.s, y: e.y, h: 100 * e.s, vx: e.face * 620, from: 'enemy', dmg: d.dmg, life: 1.6 });
          S.fx.push({ k: 'muzzle', x: e.x + e.face * 70 * e.s, y: e.y, h: 100 * e.s, t: 0, life: 0.07, face: e.face });
        }
        break;
      case 'hurt':
        e.st += dt; if (e.st > 0.3) { e.state = 'idle'; e.anim = 'idle'; e.cd = Math.max(e.cd, 0.25); }
        break;
      case 'down':
        physicsDown(e, dt);
        if (e.st > 0.7) {
          if (e.hp <= 0) {
            e.state = 'dead'; e.st = 0; S.score += d.score; addText(e.x, e.y, 120, '+' + bn(d.score), '#ffd36b');
            if (e.weapon && Math.random() < (e.weapon === 'rifle' ? 0.55 : 0.7)) addItem({ type: e.weapon, x: e.x, y: e.y, t: 0 });
            else if (Math.random() < 0.18) addItem({ type: Math.random() < 0.6 ? 'honey' : 'food', x: e.x, y: e.y, t: 0 });
          } else { e.state = 'getup'; e.st = 0; e.anim = 'getup'; }
        }
        break;
      case 'getup':
        e.st += dt; if (e.st > 0.45) { e.state = 'idle'; e.anim = 'idle'; e.inv = 0.6; e.cd = 0.5; }
        break;
      case 'dead':
        e.st += dt;
        break;
    }
    if (e.state !== 'charge') e.y = clamp(e.y, GY0 + 14, GY1 - 4);
  }

  function updateBullets(dt) {
    for (const b of S.bullets) {
      b.x += b.vx * dt; b.life -= dt;
      if (b.from === 'enemy') {
        const p = S.player;
        if (Math.abs(b.y - p.y) < 15 && Math.abs(b.x - p.x) < 20 && p.z < 50) {
          if (damage(p, b.dmg, Math.sign(b.vx), false)) { b.life = 0; sfx('hurt'); sparks(p.x, p.y, 100, 8); S.shake = 4; }
        }
      } else {
        for (const e of S.enemies) {
          if (e.state === 'dead' || (e.state === 'down' && e.z <= 0)) continue;
          if (Math.abs(b.y - e.y) < 18 && Math.abs(b.x - e.x) < 22) {
            if (damage(e, b.dmg, Math.sign(b.vx), true, 260)) { b.life = 0; sfx('heavy'); sparks(e.x, e.y, 100, 10); S.score += 30; break; }
          }
        }
        for (const c of S.crates) if (c.state !== 'dead' && Math.abs(b.y - c.y) < 20 && Math.abs(b.x - c.x) < 26) { breakCrate(c); b.life = 0; }
      }
    }
    S.bullets = S.bullets.filter((b) => b.life > 0);
  }
  function updateFx(dt) {
    for (const f of S.fx) {
      f.t += dt;
      if (f.k === 'spark' || f.k === 'debris' || f.k === 'dust') {
        f.x += f.vx * dt; f.h += f.vh * dt;
        if (f.k !== 'dust') f.vh -= (f.k === 'debris' ? 900 : 600) * dt;
        if (f.k === 'debris' && f.h < 0) { f.h = 0; f.vh *= -0.3; f.vx *= 0.6; }
      } else if (f.k === 'text') f.h += 40 * dt;
    }
    S.fx = S.fx.filter((f) => f.t < f.life);
  }

  function updateFight(dt) {
    const p = S.player, st = S.st;
    updatePlayer(p, dt);
    S.enemies.forEach((e) => updateEnemy(e, dt));
    S.enemies = S.enemies.filter((e) => !(e.state === 'dead' && e.st > 1));
    S.crates = S.crates.filter((c) => c.state !== 'dead');
    S.items.forEach((it) => { it.t += dt; });
    updateBullets(dt);

    // ক্যামেরা ও শত্রুর ঢেউ
    const next = st.waves[S.waveIdx];
    const limit = S.waveActive ? S.lockX : next ? next.at : st.len - W;
    const want = clamp(p.x - W * 0.42, S.camX, limit);
    S.camX = Math.min(limit, S.camX + (want - S.camX) * Math.min(1, dt * 6));
    if (!S.waveActive && next && S.camX >= next.at - 1) {
      S.waveActive = true; S.lockX = next.at; S.spawnQ = next.list.slice(); S.spawnT = 0.3; S.goT = 0;
    }
    if (S.waveActive) {
      S.spawnT -= dt;
      const alive = S.enemies.filter((e) => e.state !== 'dead').length;
      if (S.spawnQ.length && S.spawnT <= 0 && alive < 4) { spawnEnemy(S.spawnQ.shift()); S.spawnT = 0.85; }
      if (!S.spawnQ.length && alive === 0) {
        S.waveActive = false; S.waveIdx++; S.score += 200;
        if (S.waveIdx < st.waves.length || S.stageIdx < STAGES.length - 1) { S.goT = 3; sfx('go'); }
      }
    }
    if (!S.waveActive && S.waveIdx >= st.waves.length) {
      if (S.stageIdx === STAGES.length - 1) {
        S.endT += dt;
        if (S.endT > 0.4) { p.anim = 'victory'; }
        if (S.endT > 3) gameOver(true);
      } else if (p.x > st.len - 70) nextStage();
    }
    S.goT = Math.max(0, S.goT - dt);
    S.lastHitT -= dt;
  }
  function nextStage() {
    S.score += 500;
    loadStage(S.stageIdx + 1);
  }

  /* ================================================================ জিপ ধাওয়া */
  function initDrive() {
    S.D = { t: 0, dur: S.st.dur, dist: 0, speed: 420, slow: 0, jeep: { x: 230, y: 440, hp: 100, max: 100, flash: 0, atkT: 0, inv: 1.5, wheel: 0 },
      obs: [], bikes: [], obsT: 1.6, bikeT: 2.2, eng: 0 };
  }
  function updateDrive(dt) {
    const D = S.D, J = D.jeep;
    D.t += dt; D.slow = Math.max(0, D.slow - dt);
    const sp = D.speed * (D.slow > 0 ? 0.6 : 1) * (1 + (D.t / D.dur) * 0.25);
    D.dist += sp * dt; S.camX = D.dist; J.wheel += sp * dt / 19;
    J.x = clamp(J.x + inp.x * 280 * dt, 110, Math.min(640, W - 110)); J.y = clamp(J.y + inp.y * 210 * dt, GY0 + 32, GY1 - 6);
    J.flash = Math.max(0, J.flash - dt); J.inv = Math.max(0, J.inv - dt); J.atkT = Math.max(0, J.atkT - dt);
    D.eng -= dt; if (D.eng <= 0) { sfx('engine'); D.eng = 0.28; }
    if ((press.atk || press.kick) && J.atkT <= 0) {
      J.atkT = 0.35; sfx('swing');
      for (const b of D.bikes) if (!b.dead && Math.abs(b.x - J.x) < 140 && Math.abs(b.y - J.y) < 44) {
        b.dead = true; b.vy = -320; b.spin = 0; sfx('crash'); sparks(b.x, b.y, 50, 12); S.score += 150; addText(b.x, b.y, 120, '+১৫০', '#ffd36b'); S.shake = 5;
      }
    }
    D.obsT -= dt;
    if (D.obsT <= 0) {
      D.obs.push({ type: pick(['log', 'log', 'mud', 'rock']), x: W + 90, y: rnd(GY0 + 34, GY1 - 8), hit: false });
      D.obsT = rnd(0.9, 1.7) * (1 - (D.t / D.dur) * 0.35);
    }
    D.bikeT -= dt;
    if (D.bikeT <= 0 && D.t < D.dur - 3) {
      const fromBack = Math.random() < 0.65;
      D.bikes.push({ x: fromBack ? -90 : W + 90, y: rnd(GY0 + 34, GY1 - 8), vx: fromBack ? rnd(160, 230) : -rnd(80, 130), cd: 0, dead: false, h: 0, vy: 0, ph: 0, look: pick([ENEMIES.thug.look, ENEMIES.dao.look, ENEMIES.gunner.look]) });
      D.bikeT = rnd(1.4, 2.6) * (1 - (D.t / D.dur) * 0.3);
    }
    for (const o of D.obs) {
      o.x -= sp * dt;
      const w = o.type === 'log' ? 50 : o.type === 'mud' ? 46 : 26;
      if (!o.hit && Math.abs(o.x - J.x) < w + 66 && Math.abs(o.y - J.y) < (o.type === 'mud' ? 22 : 16)) {
        o.hit = true;
        if (o.type === 'mud') { D.slow = 0.8; dust(J.x - 60, J.y, 8); }
        else if (J.inv <= 0) { J.hp -= o.type === 'log' ? 16 : 12; J.flash = 0.2; J.inv = 0.8; sfx('crash'); S.shake = 8; sparks(o.x, o.y, 20, 10); }
      }
    }
    D.obs = D.obs.filter((o) => o.x > -150);
    for (const b of D.bikes) {
      b.ph += dt * 20;
      if (b.dead) { b.x -= sp * 0.6 * dt; b.vy += 900 * dt; b.h -= b.vy * dt; if (b.h < 0) { b.h = 0; b.vy = -b.vy * 0.3; } b.spin += dt * 8; continue; }
      b.cd -= dt;
      const dx = J.x - b.x, dy = J.y - b.y;
      if (Math.abs(dx) > 60) b.x += b.vx * dt;
      b.y += clamp(dy, -1, 1) * 70 * dt;
      if (Math.abs(dx) < 220) b.vx = lerp(b.vx, Math.sign(dx) * 60, dt * 1.5);
      if (Math.abs(dx) < 95 && Math.abs(dy) < 18 && b.cd <= 0) {
        b.cd = 1.4; b.vx = -Math.sign(dx) * 200;
        if (J.inv <= 0) { J.hp -= 10; J.flash = 0.2; J.inv = 0.6; sfx('crash'); S.shake = 6; sparks((J.x + b.x) / 2, J.y, 40, 8); }
      }
    }
    D.bikes = D.bikes.filter((b) => b.x > -200 && b.x < W + 200 && !(b.dead && b.x < -100));
    if (J.hp <= 0) {
      S.lives--;
      if (S.lives <= 0) { gameOver(false); return; }
      J.hp = J.max; J.inv = 2.5; D.bikes = []; addText(J.x, J.y, 140, 'জিপ মেরামত!', '#ffd36b');
    }
    if (D.t >= D.dur) { S.score += 800; loadStage(S.stageIdx + 1); }
  }

  function drawJeep(J, look) {
    const x = J.x, y = J.y;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 2, 100, 12, 0, 0, 7); g.fill();
    const fl = J.flash > 0 && Math.floor(J.flash * 30) % 2;
    const body = fl ? '#ffffff' : '#56662f';
    // চালক
    const lx = -10;
    g.save(); g.translate(lx, -66);
    g.fillStyle = look.shirt; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-12, -34); g.quadraticCurveTo(0, -40, 12, -32); g.lineTo(14, 0); g.fill();
    g.save(); g.translate(2, -48); g.rotate(0.05); drawHead(look, false, S.time); g.restore();
    const swing = J.atkT > 0 ? 1 - J.atkT / 0.35 : -1;
    g.strokeStyle = look.sleeve === 'long' ? look.shirt : look.skin; g.lineWidth = 7; g.lineCap = 'round';
    if (swing >= 0) {
      const a = lerp(-2.6, 1.2, swing);
      const ex = 6 + Math.cos(a) * 26, ey = -26 + Math.sin(a) * 26;
      g.beginPath(); g.moveTo(6, -26); g.lineTo(ex, ey); g.stroke();
      drawWeapon('lathi', ex, ey, Math.PI / 2 - a, 1, false);
    } else {
      g.beginPath(); g.moveTo(6, -26); g.lineTo(26, -10); g.lineTo(34, -14); g.stroke();
    }
    g.restore();
    // বডি
    const gr = g.createLinearGradient(0, -70, 0, -22);
    gr.addColorStop(0, fl ? '#fff' : '#6d7d3e'); gr.addColorStop(1, fl ? '#fff' : '#3d4a20');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(-92, -24); g.lineTo(-92, -64); g.lineTo(18, -64); g.lineTo(28, -60); g.lineTo(88, -56); g.lineTo(94, -40); g.lineTo(94, -24); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-92, -40, 186, 3);
    g.strokeStyle = '#2a3216'; g.lineWidth = 4; g.beginPath(); g.moveTo(24, -62); g.lineTo(36, -106); g.stroke();
    g.strokeStyle = 'rgba(180,210,230,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(27, -66); g.lineTo(37, -102); g.stroke();
    g.strokeStyle = '#2a3216'; g.lineWidth = 5; g.beginPath(); g.moveTo(-74, -62); g.lineTo(-70, -112); g.lineTo(-40, -112); g.lineTo(-36, -62); g.stroke();
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(-98, -44, 15, 0, 7); g.fill();
    g.fillStyle = '#ffe08a'; g.fillRect(86, -54, 8, 8);
    g.fillStyle = body; g.fillRect(-60, -70, 50, 6);
    // চাকা
    [-56, 58].forEach((wx) => {
      g.fillStyle = '#20240f'; g.beginPath(); g.arc(wx, -22, 24, Math.PI, 0); g.fill();
      g.fillStyle = '#161616'; g.beginPath(); g.arc(wx, -18, 19, 0, 7); g.fill();
      g.fillStyle = '#8a8f8a'; g.beginPath(); g.arc(wx, -18, 9, 0, 7); g.fill();
      g.strokeStyle = '#4a4f4a'; g.lineWidth = 2.5;
      for (let k = 0; k < 5; k++) { const a = J.wheel + k * 1.2566; g.beginPath(); g.moveTo(wx, -18); g.lineTo(wx + Math.cos(a) * 9, -18 + Math.sin(a) * 9); g.stroke(); }
    });
    g.restore();
  }
  function drawBike(b) {
    g.save(); g.translate(b.x, b.y);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 2, 46, 8, 0, 0, 7); g.fill();
    g.translate(0, -b.h);
    // রাস্তায় সবাই সামনে (ডানে) ছুটছে; জিপের চেয়ে ধীর হলে শুধু পিছিয়ে পড়ে
    if (b.dead) g.rotate(-b.spin * 0.6);
    [-30, 32].forEach((wx) => { g.fillStyle = '#151515'; g.beginPath(); g.arc(wx, -15, 15, 0, 7); g.fill(); g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(wx, -15, 5, 0, 7); g.fill(); });
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-30, -15); g.lineTo(-6, -40); g.lineTo(22, -42); g.lineTo(32, -15); g.stroke();
    g.fillStyle = '#1a1a1a'; g.fillRect(-26, -52, 26, 6);
    g.fillStyle = '#9b1c1c'; g.beginPath(); g.ellipse(8, -46, 14, 7, 0, 0, 7); g.fill();
    drawPerson(-10, 0, b.look, poseFor({ anim: 'ride', ph: b.ph }), 1, 0.86, { hipY: -56 });
    g.strokeStyle = '#444'; g.lineWidth = 3; g.beginPath(); g.moveTo(22, -42); g.lineTo(26, -62); g.lineTo(18, -64); g.stroke();
    g.restore();
  }
  function drawObstacle(o) {
    g.save(); g.translate(o.x, o.y);
    if (o.type === 'log') {
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 2, 58, 7, 0, 0, 7); g.fill();
      const gr = g.createLinearGradient(0, -22, 0, 0); gr.addColorStop(0, '#8a6036'); gr.addColorStop(1, '#4a3018');
      g.fillStyle = gr; g.beginPath(); g.roundRect(-54, -22, 108, 22, 10); g.fill();
      g.fillStyle = '#b08a5a'; g.beginPath(); g.ellipse(54, -11, 7, 11, 0, 0, 7); g.fill();
      g.strokeStyle = '#6a4826'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(54, -11, 3.5, 6, 0, 0, 7); g.stroke();
    } else if (o.type === 'rock') {
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 2, 30, 6, 0, 0, 7); g.fill();
      g.fillStyle = '#6a6a66'; g.beginPath(); g.moveTo(-26, 0); g.lineTo(-18, -22); g.lineTo(4, -28); g.lineTo(24, -12); g.lineTo(26, 0); g.fill();
      g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.moveTo(-16, -20); g.lineTo(2, -26); g.lineTo(-4, -14); g.fill();
    } else {
      g.fillStyle = '#3a2a18'; g.beginPath(); g.ellipse(0, -2, 52, 12, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(160,150,130,.25)'; g.beginPath(); g.ellipse(-10, -5, 26, 4, 0, 0, 7); g.fill();
    }
    g.restore();
  }

  /* ================================================================ আঁকা */
  function drawShadow(x, y, s, rot, face, z) {
    const lying = Math.abs(Math.sin(rot));
    const k = Math.max(0.4, 1 - z / 300);
    g.fillStyle = 'rgba(0,0,0,.32)';
    g.beginPath(); g.ellipse(x - face * 70 * s * lying, y, (24 + 52 * lying) * s * k, 7 * s * k, 0, 0, 7); g.fill();
  }
  function drawEntity(e) {
    const sx = e.x - S.camX, sy = e.y;
    if (e.kind === 'crate') {
      drawShadow(sx, sy, 1, 0, 1, 0);
      g.save(); g.translate(sx, sy);
      const gr = g.createLinearGradient(-28, -56, 28, 0); gr.addColorStop(0, '#a07a48'); gr.addColorStop(1, '#6a4826');
      g.fillStyle = gr; g.fillRect(-28, -54, 56, 54);
      g.strokeStyle = '#3e2814'; g.lineWidth = 3; g.strokeRect(-26, -52, 52, 50);
      g.beginPath(); g.moveTo(-24, -50); g.lineTo(24, -4); g.moveTo(-24, -4); g.lineTo(24, -50); g.stroke();
      g.restore(); return;
    }
    if (e.state === 'dead' && Math.floor(e.st * 14) % 2) return;
    drawShadow(sx, sy, e.s, e.rot, e.face, e.z);
    const pose = poseFor(e);
    const blink = e.kind === 'player' && e.inv > 0 && e.state !== 'down' && Math.floor(S.time * 16) % 2 === 0;
    const lying = e.state === 'down' || e.state === 'dead';
    drawPerson(sx, sy - (lying ? e.z + 10 * e.s * Math.abs(Math.sin(e.rot)) : 0), e.look, pose, e.face, e.s, {
      z: lying ? 0 : e.z, rot: e.rot, flash: e.flash > 0, alpha: blink ? 0.5 : null, weapon: e.weapon, ph: e.ph });
    if (e.state === 'windup' && e.kind === 'enemy') {
      g.fillStyle = 'rgba(255,80,60,' + (0.4 + 0.4 * Math.sin(S.time * 40)) + ')';
      g.beginPath(); g.arc(sx, sy - 175 * e.s, 5, 0, 7); g.fill();
    }
    if (e.state === 'aim') {
      g.strokeStyle = 'rgba(255,60,40,.5)'; g.lineWidth = 1.5; g.setLineDash([6, 6]);
      g.beginPath(); g.moveTo(sx + e.face * 60, sy - 100 * e.s); g.lineTo(sx + e.face * 600, sy - 100 * e.s); g.stroke(); g.setLineDash([]);
    }
  }
  function drawItem(it) {
    const sx = it.x - S.camX, sy = it.y, bob = Math.sin(it.t * 4) * 2;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(sx, sy, 20, 5, 0, 0, 7); g.fill();
    g.save(); g.translate(sx, sy - 6 + bob);
    if (it.type === 'honey') {
      const gr = g.createLinearGradient(-10, -24, 10, 0); gr.addColorStop(0, '#ffcf4a'); gr.addColorStop(1, '#c47a10');
      g.fillStyle = gr; g.beginPath(); g.roundRect(-10, -22, 20, 22, 5); g.fill();
      g.fillStyle = '#f1ead8'; g.fillRect(-11, -26, 22, 5); g.fillStyle = '#b83a2a'; g.fillRect(-11, -26, 22, 2);
      g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-6, -18, 3, 12);
    } else if (it.type === 'food') {
      g.fillStyle = '#d8d8d0'; g.beginPath(); g.ellipse(0, -4, 22, 7, 0, 0, 7); g.fill();
      g.fillStyle = '#f6f2e4'; g.beginPath(); g.ellipse(-5, -8, 11, 6, 0, 0, 7); g.fill();
      g.fillStyle = '#c8761e'; g.beginPath(); g.ellipse(9, -8, 9, 4, 0, 0, 7); g.fill();
      g.fillStyle = '#a0521a'; g.beginPath(); g.ellipse(9, -9, 6, 2, 0, 0, 7); g.fill();
    } else drawWeapon(it.type, -14, -6, it.type === 'lathi' ? 1.57 : it.type === 'rifle' ? 1.57 : 1.4, it.type === 'lathi' ? 0.55 : 0.8, false);
    g.restore();
    if (Math.abs(it.x - S.player.x) < 40 && Math.abs(it.y - S.player.y) < 20) {
      g.fillStyle = '#ffd36b'; g.font = 'bold 13px Tiro Bangla, sans-serif'; g.textAlign = 'center'; g.fillText('ঘুষি চাপো (J)', sx, sy - 36);
    }
  }
  function drawFx(f) {
    const sx = f.x - S.camX, sy = f.y - f.h, a = 1 - f.t / f.life;
    if (f.k === 'spark') {
      g.strokeStyle = `rgba(255,${200 + Math.random() * 55 | 0},120,${a})`; g.lineWidth = 2;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - f.vx * 0.03, sy + f.vh * 0.03); g.stroke();
    } else if (f.k === 'flash') {
      const r = 10 + f.t * 220;
      const gr = g.createRadialGradient(sx, sy, 0, sx, sy, r);
      gr.addColorStop(0, `rgba(255,255,230,${a})`); gr.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
    } else if (f.k === 'dust') {
      g.fillStyle = `rgba(150,130,100,${a * 0.5})`; g.beginPath(); g.arc(sx, sy, f.r * (1 + f.t * 2), 0, 7); g.fill();
    } else if (f.k === 'debris') {
      g.save(); g.translate(sx, sy); g.rotate(f.r + f.t * 10); g.fillStyle = f.c; g.globalAlpha = Math.min(1, a * 2); g.fillRect(-7, -3, 14, 6); g.restore();
    } else if (f.k === 'muzzle') {
      g.fillStyle = `rgba(255,220,120,${a})`; g.beginPath(); g.moveTo(sx, sy - 6); g.lineTo(sx + f.face * 26, sy); g.lineTo(sx, sy + 6); g.fill();
    } else if (f.k === 'text') {
      g.globalAlpha = Math.min(1, a * 2); g.font = 'bold 18px Tiro Bangla, sans-serif'; g.textAlign = 'center';
      g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(f.text, sx, sy); g.fillStyle = f.col; g.fillText(f.text, sx, sy); g.globalAlpha = 1;
    }
  }
  function drawBullets() {
    for (const b of S.bullets) {
      const sx = b.x - S.camX, sy = b.y - b.h;
      g.strokeStyle = b.from === 'enemy' ? 'rgba(255,200,120,.9)' : 'rgba(255,255,200,.95)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - Math.sign(b.vx) * 26, sy); g.stroke();
    }
  }
  function bar(x, y, w, h, f, c1, c2) {
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle = '#3a1512'; g.fillRect(x, y, w, h);
    const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.fillRect(x, y, w * clamp(f, 0, 1), h);
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y, w * clamp(f, 0, 1), h / 3);
  }
  let HW_ = W, HH_ = H;
  let IN_FRAME = false;
  try { IN_FRAME = window.self !== window.top; } catch (e) { IN_FRAME = true; }
  function drawHUD() {
    const W = HW_, H = HH_;
    const p = S.player;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    // সাইটের ভেতরে (iframe) খেললে উপরের বাঁ কোণে ফুল স্ক্রিন থেকে বেরোনোর বোতাম থাকে: প্যানেল একটু ডানে
    g.save(); g.translate(IN_FRAME ? 44 : 0, 0);
    g.fillStyle = 'rgba(8,14,10,.55)'; g.beginPath(); g.roundRect(10, 10, 300, 70, 12); g.fill();
    g.fillStyle = '#ffe2a6'; g.font = 'bold 17px Tiro Bangla, sans-serif'; g.fillText(p.hero.name, 22, 32);
    g.fillStyle = '#ff8a7a'; g.font = '15px Tiro Bangla, sans-serif'; g.fillText('❤'.repeat(Math.max(0, S.lives)), 230, 32);
    if (S.mode === 'drive') {
      const J = S.D.jeep; bar(22, 42, 270, 12, J.hp / J.max, '#9ad06a', '#4a8a2a');
      g.fillStyle = '#cfc8b2'; g.font = '12px Tiro Bangla, sans-serif'; g.fillText('জিপ', 22, 72);
      const f = S.D.t / S.D.dur; bar(60, 64, 232, 6, f, '#ffd36b', '#c98a1a');
    } else {
      bar(22, 42, 270, 12, p.hp / p.maxHp, '#ffd36b', '#d0661a');
      if (p.weapon && !(p.weapon === 'lathi' && p.hero.staff)) {
        g.fillStyle = '#cfc8b2'; g.font = '13px Tiro Bangla, sans-serif';
        g.fillText(`${WEAPON_INFO[p.weapon].name}: ${bn(p.uses)}`, 22, 72);
      } else if (p.hero.staff) { g.fillStyle = '#cfc8b2'; g.font = '13px Tiro Bangla, sans-serif'; g.fillText('লাঠি', 22, 72); }
    }
    g.restore();
    const scx = W < 760 ? W - 90 : W / 2; // সরু পর্দায় স্কোর ডান দিকে
    g.fillStyle = 'rgba(8,14,10,.55)'; g.beginPath(); g.roundRect(scx - 80, 10, 160, 34, 12); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 18px Tiro Bangla, sans-serif'; g.textAlign = 'center'; g.fillText('স্কোর ' + bn(S.score), scx, 33);
    const e = S.enemies.find((x) => x.def.boss && x.state !== 'dead') || (S.lastHitT > 0 ? S.lastHit : null);
    if (e && S.mode === 'fight') {
      // সরু পর্দায় বাঁয়ের প্যানেলের নিচে জায়গা নেই, তাই শত্রুর বার একটু নিচে নামে
      const narrow = W < 760;
      const bw = narrow ? Math.min(e.def.boss ? 260 : 200, W - 60) : e.def.boss ? 300 : 200;
      const x = narrow ? W - bw - 22 : W - bw - 66, y = narrow ? 90 : 54;
      g.fillStyle = 'rgba(8,14,10,.55)'; g.beginPath(); g.roundRect(x - 12, y, bw + 24, 46, 12); g.fill();
      g.textAlign = 'left'; g.fillStyle = e.def.boss ? '#ff8a7a' : '#e8e0cc'; g.font = 'bold 14px Tiro Bangla, sans-serif'; g.fillText(e.def.name, x, y + 18);
      bar(x, y + 26, bw, 10, Math.max(0, e.hp) / e.maxHp, '#ff7a5a', '#a8261a');
    }
    if (S.goT > 0 && Math.floor(S.goT * 3) % 2 === 0) {
      g.textAlign = 'right'; g.font = 'bold 40px Tiro Bangla, sans-serif'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.6)';
      g.strokeText('এগোও ▶', W - 30, H * 0.46); g.fillStyle = '#ffd36b'; g.fillText('এগোও ▶', W - 30, H * 0.46);
    }
    if (S.banner) {
      const b = S.banner, a = b.t < 0.4 ? b.t / 0.4 : b.t > 2.4 ? Math.max(0, 1 - (b.t - 2.4) / 0.5) : 1;
      g.globalAlpha = a; g.textAlign = 'center';
      g.fillStyle = 'rgba(0,0,0,.5)'; const by = H * 0.35; g.fillRect(0, by, W, 100);
      g.font = 'bold 42px Tiro Bangla, sans-serif'; g.fillStyle = b.boss ? '#ff7a5a' : '#ffd36b'; g.fillText(b.title, W / 2, by + 50, W - 20);
      g.font = '18px Tiro Bangla, sans-serif'; g.fillStyle = '#e8e0cc'; g.fillText(b.sub, W / 2, by + 82, W - 20);
      g.globalAlpha = 1;
    }
    if (S.mode === 'fight' && S.endT > 0.6) {
      g.textAlign = 'center'; g.font = 'bold 46px Tiro Bangla, sans-serif'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.6)';
      g.strokeText('সব প্রাণী মুক্ত! 🐅🦌', W / 2, H * 0.37, W - 20); g.fillStyle = '#7dff9a'; g.fillText('সব প্রাণী মুক্ত! 🐅🦌', W / 2, H * 0.37, W - 20);
    }
  }

  function render() {
    g = mainCtx;
    g.setTransform(K, 0, 0, K, 0, 0);
    g.clearRect(0, 0, W, H);
    if (!S.bg) { drawMenuBg(); return; }
    const shx = S.shake > 0 ? rnd(-S.shake, S.shake) : 0, shy = S.shake > 0 ? rnd(-S.shake, S.shake) * 0.6 : 0;
    g.save(); g.translate(shx, shy + (S.bg.kind === 'boat' ? Math.sin(S.time * 1.4) * 3 : 0));
    drawBackground(S.bg, S.camX);
    if (S.mode === 'drive') {
      const D = S.D, list = [];
      D.obs.forEach((o) => list.push({ y: o.y, d: () => drawObstacle(o) }));
      D.bikes.forEach((b) => list.push({ y: b.y, d: () => drawBike(b) }));
      list.push({ y: D.jeep.y, d: () => drawJeep(D.jeep, S.player.look) });
      list.sort((a, b) => a.y - b.y).forEach((o) => o.d());
      S.fx.forEach((f) => { const cx = S.camX; S.camX = 0; drawFx(f); S.camX = cx; });
    } else {
      S.items.forEach(drawItem);
      const list = S.enemies.concat(S.crates, [S.player]);
      list.sort((a, b) => a.y - b.y).forEach(drawEntity);
      drawBullets();
      S.fx.forEach(drawFx);
    }
    drawForeground(S.bg, S.camX);
    g.restore();
    g.setTransform(K * HS, 0, 0, K * HS, 0, 0);
    HW_ = W / HS; HH_ = H / HS;
    drawHUD();
  }
  function drawMenuBg() {
    if (!menuBg) menuBg = buildLayers('river');
    drawBackground(menuBg, S.time * 30);
    drawForeground(menuBg, S.time * 30);
  }
  let menuBg = null;

  /* ================================================================ লুপ */
  let last = performance.now();
  function frame(now) {
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    S.time += dt;
    readInput();
    if ((S.mode === 'fight' || S.mode === 'drive') && !S.paused) {
      if (S.hitstop > 0) { S.hitstop -= dt; dt = 0; }
      if (dt > 0) {
        if (S.banner) { S.banner.t += dt; if (S.banner.t > 3) S.banner = null; }
        S.shake = Math.max(0, S.shake - dt * 30);
        if (S.mode === 'fight') updateFight(dt); else updateDrive(dt);
        updateFx(dt);
      }
    }
    press.atk = press.kick = press.jump = press.spec = false;
    render();
    if (S.mode === 'menu') drawPreviews();
    requestAnimationFrame(frame);
  }

  /* ================================================================ মেনু ও স্ক্রিন */
  function show(id, on) { document.getElementById(id).classList.toggle('hidden', !on); }
  function togglePause() {
    if (S.mode !== 'fight' && S.mode !== 'drive') return;
    S.paused = !S.paused; show('pause', S.paused);
  }
  function toggleMute() {
    muted = !muted; document.getElementById('muteBtn').textContent = muted ? '🔇' : '🔊';
  }
  function gameOver(win) {
    S.mode = 'over';
    if (win) sfx('win');
    if (S.score > best) { best = S.score; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ } }
    document.getElementById('overTitle').textContent = win ? '🏆 জয়!' : '💥 খেলা শেষ';
    document.getElementById('overText').textContent = win
      ? 'সর্দার বাঘা ধরা পড়েছে, খাঁচার সব প্রাণী মুক্ত। সুন্দরবন আবার নিরাপদ!'
      : `পর্ব ${bn(S.stageIdx + 1)} — ${S.st.name} পর্যন্ত পৌঁছেছ। আবার চেষ্টা করো!`;
    document.getElementById('finalScore').textContent = bn(S.score);
    document.getElementById('finalBest').textContent = bn(best);
    document.getElementById('topbtns').classList.add('hidden');
    document.getElementById('touch').classList.add('hidden');
    show('over', true);
  }
  function toMenu() {
    S.mode = 'menu'; S.bg = null; S.paused = false;
    show('over', false); show('pause', false); show('menu', true);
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
    const names = ['শক্তি', 'গতি', 'পাল্লা'];
    card.innerHTML = '';
    card.appendChild(pc);
    card.insertAdjacentHTML('beforeend', `<div class="nm">${h.name}</div><div class="rl">${h.role}</div>` +
      h.stats.map((v, i) => `<div class="stat"><span>${names[i]}</span><i><b style="width:${v * 100}%"></b></i></div>`).join(''));
    card.addEventListener('click', () => {
      audio(); S.heroId = id;
      heroesEl.querySelectorAll('.hero').forEach((c) => c.classList.remove('sel')); card.classList.add('sel');
    });
    heroesEl.appendChild(card);
    previews.push({ id, h, ctx: pc.getContext('2d'), card });
  });
  function drawPreviews() {
    const prev = g;
    previews.forEach((pv) => {
      g = pv.ctx;
      g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 140, 170);
      const sel = pv.id === S.heroId;
      const e = { anim: sel ? 'victory' : 'idle', ph: S.time * 1.2, weapon: pv.h.staff ? 'lathi' : null };
      if (sel && Math.sin(S.time * 1.5) < 0) e.anim = 'idle';
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(70, 160, 34, 7, 0, 0, 7); g.fill();
      drawPerson(66, 160, pv.h.look, poseFor(e), 1, 0.92 * (pv.h.scale / 1.02), { weapon: e.weapon, ph: e.ph });
    });
    g = prev;
  }

  document.getElementById('best').textContent = bn(best);
  document.getElementById('startBtn').addEventListener('click', startGame);
  document.getElementById('againBtn').addEventListener('click', startGame);
  document.getElementById('menuBtn').addEventListener('click', toMenu);
  document.getElementById('resumeBtn').addEventListener('click', togglePause);
  document.getElementById('quitBtn').addEventListener('click', toMenu);
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('muteBtn').addEventListener('click', toggleMute);
  document.addEventListener('visibilitychange', () => { if (document.hidden && !S.paused) togglePause(); });

  if (/[?&]debug\b/.test(location.search)) {
    // শুধু পরীক্ষার জন্য: ?debug দিলে বাইরে থেকে অবস্থা দেখা ও ধাপে ধাপে চালানো যায়
    window.__SR = { S, loadStage, keys, press, step(dt) {
      S.time += dt; readInput();
      if (S.mode === 'fight' || S.mode === 'drive') {
        if (S.banner) { S.banner.t += dt; if (S.banner.t > 3) S.banner = null; }
        if (S.mode === 'fight') updateFight(dt); else updateDrive(dt);
        updateFx(dt);
      }
      press.atk = press.kick = press.jump = press.spec = false;
    } };
  }
  requestAnimationFrame(frame);
})();
