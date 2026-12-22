(() => {
'use strict';

// ---------- ছোট সাহায্যকারী ----------
const $ = id => document.getElementById(id);
const bn = v => String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = list => list[Math.floor(Math.random() * list.length)];
const shuffle = list => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let TOTAL = 10;                 // প্রতি রাউন্ডে প্রশ্ন (লেভেলে বদলায়)
const NUM_WORDS = ['শূন্য', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়', 'দশ'];
const PRAISE = ['শাবাশ!', 'দারুণ!', 'চমৎকার!', 'খুব ভালো!', 'ঠিক বলেছ!', 'অসাধারণ!'];

// ---------- সেভ ----------
const KEY = 'kids-learning:v1';
const save = (() => {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { best: d.best && typeof d.best === 'object' ? d.best : {}, stars: Math.max(0, d.stars | 0), muted: !!d.muted };
  } catch (e) {
    return { best: {}, stars: 0, muted: false };
  }
})();
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* সেভ করা না গেলেও খেলা চলবে */ }
}

// ---------- শব্দ ----------
let ac = null;
function audio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ac = new AC();
  }
  if (ac && ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(freq, dur, type = 'sine', delay = 0, vol = 0.18) {
  if (save.muted) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}
// হাততালি: সাদা নয়েজ থেকে বানানো। একটা তালিতে খুব কাছাকাছি ৩টা ছোট ঝাপটা থাকে, তারপর মিলিয়ে যায়।
let noiseBuf = null;
function clapAt(a, t, vol) {
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 0.35), a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = a.createBufferSource();
  src.buffer = noiseBuf;
  const bp = a.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1000 + Math.random() * 700;
  bp.Q.value = 0.9;
  const hp = a.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 450;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  for (let k = 0; k < 3; k++) {
    const s = t + k * 0.011;
    g.gain.linearRampToValueAtTime(vol, s + 0.001);
    g.gain.exponentialRampToValueAtTime(vol * 0.18, s + 0.009);
  }
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03 + 0.14 + Math.random() * 0.05);
  src.connect(bp).connect(hp).connect(g).connect(a.destination);
  src.start(t, Math.random() * 0.1);
  src.stop(t + 0.3);
}
// কয়েকজন মিলে তালে তালে হাততালি
function clapping(beats, gap, people) {
  if (save.muted) return;
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + 0.12;
  for (let p = 0; p < people; p++) {
    const lag = p * 0.018 + Math.random() * 0.02;
    for (let i = 0; i < beats; i++) clapAt(a, t0 + i * gap + lag + Math.random() * 0.015, p === 0 ? 0.55 : 0.3);
  }
}
// অনেকে একসাথে এলোমেলো হাততালি (রাউন্ড শেষে)
function applause(seconds) {
  if (save.muted) return;
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + 0.1;
  const n = Math.floor(seconds * 28);
  for (let i = 0; i < n; i++) {
    const t = Math.random() * seconds;
    const fade = t > seconds - 0.8 ? (seconds - t) / 0.8 : 1;   // শেষে ধীরে থামে
    clapAt(a, t0 + t, (0.12 + Math.random() * 0.3) * fade + 0.02);
  }
}

const sfx = {
  tap: () => tone(660, 0.08, 'triangle', 0, 0.08),
  right: () => { tone(784, 0.15, 'triangle'); tone(1046, 0.25, 'triangle', 0.1); clapping(5, 0.21, 3); },
  wrong: () => tone(196, 0.25, 'sine', 0, 0.14),
  win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', i * 0.12)); applause(3.2); }
};

// কথা বলা: ডিভাইসে ওই ভাষার ভয়েস থাকলে প্রশ্ন পড়ে শোনায়
let voices = [];
function loadVoices() { voices = 'speechSynthesis' in window ? speechSynthesis.getVoices() : []; }
if ('speechSynthesis' in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}
const voiceFor = lang => voices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(lang));
function speak(text, lang) {
  if (save.muted || !text) return;
  const v = voiceFor(lang);
  if (!v) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v;
  u.lang = v.lang;
  u.rate = 0.85;
  u.pitch = 1.15;
  speechSynthesis.speak(u);
}

// ---------- কনফেটি ----------
const cv = $('confetti');
const cx = cv.getContext('2d');
let parts = [], confettiOn = false;
function resizeCanvas() {
  const r = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = innerWidth * r;
  cv.height = innerHeight * r;
  cx.setTransform(r, 0, 0, r, 0, 0);
}
addEventListener('resize', resizeCanvas);
resizeCanvas();
function confetti(x, y, n = 40) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#f43f5e', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#fb923c'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 7;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 5, r: 4 + Math.random() * 5, c: pick(colors), rot: Math.random() * 6, life: 70 + Math.random() * 30 });
  }
  if (!confettiOn) { confettiOn = true; requestAnimationFrame(drawConfetti); }
}
function drawConfetti() {
  cx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life-- > 0 && p.y < innerHeight + 20);
  for (const p of parts) {
    p.vy += 0.25; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += 0.15;
    cx.save();
    cx.translate(p.x, p.y);
    cx.rotate(p.rot);
    cx.fillStyle = p.c;
    cx.globalAlpha = Math.min(1, p.life / 30);
    cx.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * 0.66);
    cx.restore();
  }
  if (parts.length) requestAnimationFrame(drawConfetti);
  else { confettiOn = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
}

// ---------- বিষয়বস্তু ----------
const THINGS = [
  ['🍎', 'আপেল'], ['⭐', 'তারা'], ['🐟', 'মাছ'], ['🎈', 'বেলুন'], ['🐤', 'ছানা'],
  ['🌸', 'ফুল'], ['🍓', 'স্ট্রবেরি'], ['🚗', 'গাড়ি'], ['🐞', 'পোকা'], ['⚽', 'বল'], ['🦋', 'প্রজাপতি']
];

const BANGLA = [
  ['অ', 'অজগর', '🐍'], ['আ', 'আম', '🥭'], ['ই', 'ইঁদুর', '🐭'], ['ঈ', 'ঈগল', '🦅'], ['উ', 'উট', '🐫'],
  ['ক', 'কলা', '🍌'], ['খ', 'খরগোশ', '🐇'], ['গ', 'গরু', '🐄'], ['ঘ', 'ঘড়ি', '⏰'], ['চ', 'চাঁদ', '🌙'],
  ['ছ', 'ছাতা', '☂️'], ['জ', 'জাহাজ', '🚢'], ['ঝ', 'ঝুড়ি', '🧺'], ['ট', 'টমেটো', '🍅'], ['ড', 'ডিম', '🥚'],
  ['ত', 'তরমুজ', '🍉'], ['দ', 'দাঁত', '🦷'], ['ন', 'নৌকা', '⛵'], ['প', 'পাখি', '🐦'], ['ফ', 'ফুল', '🌸'],
  ['ব', 'বল', '⚽'], ['ভ', 'ভালুক', '🐻'], ['ম', 'মাছ', '🐟'], ['র', 'রংধনু', '🌈'], ['ল', 'লেবু', '🍋'],
  ['শ', 'শিয়াল', '🦊'], ['স', 'সূর্য', '☀️'], ['হ', 'হাতি', '🐘']
];

const ENGLISH = [
  ['A', 'Apple', '🍎'], ['B', 'Ball', '⚽'], ['C', 'Cat', '🐱'], ['D', 'Dog', '🐶'], ['E', 'Elephant', '🐘'],
  ['F', 'Fish', '🐟'], ['G', 'Grapes', '🍇'], ['H', 'Hat', '🎩'], ['I', 'Ice cream', '🍦'], ['J', 'Juice', '🧃'],
  ['K', 'Key', '🔑'], ['L', 'Lion', '🦁'], ['M', 'Monkey', '🐒'], ['N', 'Nose', '👃'], ['O', 'Orange', '🍊'],
  ['P', 'Pig', '🐷'], ['Q', 'Queen', '👸'], ['R', 'Rabbit', '🐇'], ['S', 'Sun', '☀️'], ['T', 'Tiger', '🐯'],
  ['U', 'Umbrella', '☂️'], ['V', 'Violin', '🎻'], ['W', 'Watch', '⌚'], ['Y', 'Yo-yo', '🪀'], ['Z', 'Zebra', '🦓']
];

const COLORS = [
  { name: 'লাল', hex: '#ef4444' }, { name: 'নীল', hex: '#3b82f6' }, { name: 'সবুজ', hex: '#22c55e' },
  { name: 'হলুদ', hex: '#facc15' }, { name: 'কমলা', hex: '#f97316' }, { name: 'বেগুনি', hex: '#a855f7' },
  { name: 'গোলাপি', hex: '#ec4899' }
];
const starPoints = (() => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 19 : 44, a = -Math.PI / 2 + i * Math.PI / 5;
    pts.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (53 + r * Math.sin(a)).toFixed(1));
  }
  return pts.join(' ');
})();
const SHAPES = [
  { name: 'বৃত্ত', svg: c => `<circle cx="50" cy="50" r="40" fill="${c}"/>` },
  { name: 'বর্গ', svg: c => `<rect x="13" y="13" width="74" height="74" rx="6" fill="${c}"/>` },
  { name: 'ত্রিভুজ', svg: c => `<polygon points="50,9 93,88 7,88" fill="${c}" stroke-linejoin="round"/>` },
  { name: 'তারা', svg: c => `<polygon points="${starPoints}" fill="${c}"/>` },
  { name: 'হার্ট', svg: c => `<path d="M50 88 C14 62 4 38 22 22 C34 12 47 18 50 30 C53 18 66 12 78 22 C96 38 86 62 50 88 Z" fill="${c}"/>` },
  { name: 'আয়ত', svg: c => `<rect x="5" y="26" width="90" height="48" rx="6" fill="${c}"/>` }
];
const shapeSvg = (shape, color) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true">${shape.svg(color.hex)}</svg>`;

// বাংলা শব্দের প্রথম অক্ষর (কার-চিহ্নসহ) আলাদা করা, যাতে "?" এর পরে কার একা ঝুলে না থাকে
function splitFirst(word) {
  let n = 1;
  while (n < word.length && /[ঁ-ঃ়া-্ৗ]/.test(word[n])) n++;
  return [word.slice(0, n), word.slice(n)];
}

function numberOptions(ans, lo, hi, count = 3) {
  const set = new Set([ans]);
  let guard = 0;
  while (set.size < count && guard++ < 100) {
    const c = ans + ri(-3, 3);
    if (c >= lo && c <= hi) set.add(c);
  }
  return shuffle([...set]).map(n => ({
    html: `<span class="num">${bn(n)}<small>${n}</small></span>`,
    label: NUM_WORDS[n] || String(n),
    correct: n === ans
  }));
}

// ---------- খেলার ধরন ----------
// প্রতিটি gen(i) একটি প্রশ্ন বানায়; i = প্রশ্নের ক্রম (০-৯), যত বাড়ে তত একটু কঠিন।
const MODES = [
  {
    id: 'count', name: 'গুনতে শিখি', sub: '১ থেকে ১০', icon: '🍎', tint: '#ffedd5', shade: '#fdba74', ink: '#c2410c',
    gen(i, used) {
      const max = Math.min(10, 4 + i);
      let n;
      do { n = ri(1, max); } while (used.has(n) && used.size < max);
      used.add(n);
      const [emo, name] = pick(THINGS);
      const objs = Array.from({ length: n }, (_, k) => `<span class="obj" style="animation-delay:${k * 70}ms">${emo}</span>`).join('');
      return {
        prompt: `কয়টা ${name} আছে?`,
        visual: `<div class="objs" role="img" aria-label="${bn(n)}টা ${name}">${objs}</div>`,
        options: numberOptions(n, 1, 10),
        say: [`কয়টা ${name} আছে? গুনে দেখো।`, 'bn'],
        after: [`${bn(n)}টা ${name}!`, `${NUM_WORDS[n]}টা ${name}`, 'bn']
      };
    }
  },
  {
    id: 'bangla', name: 'বর্ণমালা', sub: 'অ-তে অজগর', icon: 'অ', tint: '#fce7f3', shade: '#f9a8d4', ink: '#be185d',
    gen(i, used) { return letterQuestion(BANGLA, i, used, 'bn'); }
  },
  {
    id: 'english', name: 'ABC', sub: 'A for Apple', icon: 'A', tint: '#dbeafe', shade: '#93c5fd', ink: '#1d4ed8',
    gen(i, used) { return letterQuestion(ENGLISH, i, used, 'en'); }
  },
  {
    id: 'shapes', name: 'রং ও আকৃতি', sub: 'রং আর আকার চিনি', icon: '🔺', tint: '#dcfce7', shade: '#86efac', ink: '#15803d',
    gen(i) { return shapeQuestion(i); }
  },
  {
    id: 'math', name: 'যোগ-বিয়োগ', sub: 'ছবি দেখে হিসাব', icon: '➕', tint: '#ede9fe', shade: '#c4b5fd', ink: '#6d28d9',
    gen(i, used) { return mathQuestion(i, used); }
  }
];

function letterQuestion(list, i, used, lang) {
  let item;
  do { item = pick(list); } while (used.has(item[0]) && used.size < list.length);
  used.add(item[0]);
  const [L, word, emo] = item;
  const others = shuffle(list.filter(x => x[0] !== L && x[2] !== emo)).slice(0, 2);
  const isBn = lang === 'bn';
  const tagline = isBn ? `${L}-তে ${word}` : `${L} for ${word}`;

  if (i % 2 === 0) {
    // ছবি দেখে প্রথম অক্ষর বেছে নাও
    const [head, rest] = isBn ? splitFirst(word) : [word[0], word.slice(1)];
    return {
      prompt: 'কোন অক্ষর দিয়ে শুরু?',
      visual: `<div class="card"><div class="pic" role="img" aria-label="${esc(word)}">${emo}</div><div class="word" id="word"><span class="blank">?</span>${esc(rest)}</div></div>`,
      options: shuffle([item, ...others]).map(x => ({ html: `<span class="ltr">${x[0]}</span>`, label: x[0], correct: x[0] === L })),
      say: isBn ? [`এটা ${word}। ${word} কোন অক্ষর দিয়ে শুরু?`, 'bn'] : [`What letter does ${word} start with?`, 'en'],
      after: [tagline, tagline, lang],
      onRight() { $('word').innerHTML = `<span class="reveal">${esc(head)}</span>${esc(rest)}`; }
    };
  }
  // অক্ষর দেখে ছবি বেছে নাও
  return {
    prompt: `${L} দিয়ে কোনটা শুরু?`,
    visual: `<div class="card"><div class="letter">${L}</div></div>`,
    options: shuffle([item, ...others]).map(x => ({ html: `<span class="emo">${x[2]}</span>`, label: x[1], correct: x[0] === L })),
    say: isBn ? [`${L} দিয়ে কোনটা শুরু?`, 'bn'] : [`Which one starts with ${L}?`, 'en'],
    after: [tagline, tagline, lang]
  };
}

function shapeQuestion(i) {
  const kind = i < 3 ? 'color' : i < 6 ? 'shape' : 'both';
  const shape = pick(SHAPES), color = pick(COLORS);
  let items, prompt;
  if (kind === 'color') {
    // একই আকার, আলাদা রং
    items = [color, ...shuffle(COLORS.filter(c => c !== color)).slice(0, 3)].map(c => ({ shape, color: c }));
    prompt = `কোনটি ${color.name} রঙের?`;
  } else if (kind === 'shape') {
    // আলাদা আকার, এলোমেলো রং
    items = [shape, ...shuffle(SHAPES.filter(s => s !== shape)).slice(0, 3)].map(s => ({ shape: s, color: pick(COLORS) }));
    prompt = `কোনটি ${shape.name}?`;
  } else {
    // আকার আর রং দুটোই মিলাতে হবে
    const otherColor = pick(COLORS.filter(c => c !== color));
    const otherShape = pick(SHAPES.filter(s => s !== shape));
    items = [
      { shape, color },
      { shape, color: otherColor },
      { shape: otherShape, color },
      { shape: pick(SHAPES.filter(s => s !== shape && s !== otherShape)), color: pick(COLORS.filter(c => c !== color)) }
    ];
    prompt = `${color.name} ${shape.name} কোনটি?`;
  }
  const target = items[0];
  return {
    prompt,
    visual: '',
    options: shuffle(items).map(it => ({
      html: shapeSvg(it.shape, it.color),
      label: `${it.color.name} ${it.shape.name}`,
      correct: kind === 'color' ? it.color === target.color : kind === 'shape' ? it.shape === target.shape : it === target
    })),
    say: [prompt, 'bn'],
    after: [`${target.color.name} ${target.shape.name}!`, `এটা ${target.color.name} ${target.shape.name}`, 'bn']
  };
}

function mathQuestion(i, used) {
  const [emo, name] = pick(THINGS);
  let a, b, key, guard = 0;
  const sub = i >= 6;
  do {
    if (sub) { a = ri(3, 9); b = ri(1, a - 1); } else { a = ri(1, 5); b = ri(1, Math.min(5, 10 - a)); }
    key = (sub ? '-' : '+') + a + ',' + b;
  } while (used.has(key) && guard++ < 30);
  used.add(key);
  const ans = sub ? a - b : a + b;
  const group = (n, start = 0, gone = 0) =>
    `<div class="grp">${Array.from({ length: n }, (_, k) =>
      `<span class="obj${k >= n - gone ? ' gone' : ''}" style="animation-delay:${(start + k) * 60}ms">${emo}</span>`).join('')}</div>`;
  const visual = sub
    ? `<div class="sum">${group(a, 0, b)}</div><div class="eq">${bn(a)} − ${bn(b)} = ?</div>`
    : `<div class="sum">${group(a)}<span class="op">+</span>${group(b, a)}</div><div class="eq">${bn(a)} + ${bn(b)} = ?</div>`;
  return {
    prompt: sub ? `${bn(b)}টা চলে গেল। কয়টা থাকল?` : 'সব মিলিয়ে কয়টা?',
    visual,
    options: numberOptions(ans, 0, 10),
    say: sub
      ? [`${NUM_WORDS[a]}টা ${name} থেকে ${NUM_WORDS[b]}টা চলে গেল। কয়টা থাকল?`, 'bn']
      : [`${NUM_WORDS[a]} যোগ ${NUM_WORDS[b]} সমান কত?`, 'bn'],
    after: [
      `${bn(a)} ${sub ? '−' : '+'} ${bn(b)} = ${bn(ans)}`,
      `${NUM_WORDS[a]} ${sub ? 'বিয়োগ' : 'যোগ'} ${NUM_WORDS[b]} সমান ${NUM_WORDS[ans]}`,
      'bn'
    ]
  };
}

// ---------- অবস্থা ----------
const S = { mode: null, i: 0, firstTry: 0, missed: false, locked: false, q: null, used: new Set(), timer: 0 };

function show(view) {
  for (const id of ['home', 'play', 'result']) $(id).classList.toggle('hidden', id !== view);
  window.scrollTo(0, 0);
}

function starRow(n, of = 3) {
  return Array.from({ length: of }, (_, k) => `<span class="${k < n ? '' : 'off'}" style="animation-delay:${k * 180}ms">⭐</span>`).join('');
}

function renderHome() {
  $('totalStars').textContent = bn(save.stars);
  $('btnMute').textContent = save.muted ? '🔇' : '🔊';
  $('btnMute').setAttribute('aria-label', save.muted ? 'শব্দ চালু করো' : 'শব্দ বন্ধ করো');
  $('modes').innerHTML = MODES.map(m => {
    const best = save.best[m.id] || 0;
    return `<button class="mode" data-mode="${m.id}" style="--tint:${m.tint};--shade:${m.shade};--ink:${m.ink}"
        aria-label="${m.name}, ${m.sub}, সেরা ${bn(best)} তারা">
      <span class="ico" aria-hidden="true">${m.icon}</span>
      <span class="name">${m.name}</span>
      <span class="sub">${m.sub}</span>
      <span class="best" aria-hidden="true">${Array.from({ length: 3 }, (_, k) => `<span class="${k < best ? '' : 'off'}">⭐</span>`).join('')}</span>
    </button>`;
  }).join('');
}

// ---------- লেভেল ম্যাপ: ২০ লেভেল, ৫ রকম খেলা ঘুরে ঘুরে আসে, প্রতি চক্রে একটু কঠিন ----------
let LVL = 0;
const levelCfg = (n) => {
  const round = Math.floor((n - 1) / MODES.length);
  return { mode: MODES[(n - 1) % MODES.length], round, total: 10 + round * 2, offset: round * 2 };
};
const LV = GameLevels.create({
  id: 'kids-learning', total: 20, theme: 'school', layout: 'horizontal',
  title: '🦉 পাঠশালার ম্যাপ', avatar: '🦉', chip: false,
  names: Array.from({ length: 20 }, (_, i) => { const c = levelCfg(i + 1); return c.mode.icon + ' ' + c.mode.name; }),
  goal: (n) => { const c = levelCfg(n); return `${c.mode.name} — ${bn(c.total)}টা প্রশ্ন · প্রথম চেষ্টায় সব ঠিক = ৩ তারা`; },
  onPlay: (n) => { const c = levelCfg(n); LVL = n; TOTAL = c.total; startMode(c.mode.id, true); },
  onClose: () => goHome(),
});
$('btnLevels').addEventListener('click', () => { sfx.tap(); LV.open(); });

function startMode(id, fromLevel) {
  if (!fromLevel) { LVL = 0; TOTAL = 10; }
  S.mode = MODES.find(m => m.id === id);
  S.i = 0;
  S.firstTry = 0;
  S.used = new Set();
  show('play');
  nextQuestion();
}

function renderDots() {
  $('dots').innerHTML = Array.from({ length: TOTAL }, (_, k) => {
    const st = S.results && S.results[k];
    const cls = st === 'star' ? 'star' : st === 'ok' ? 'ok' : k === S.i ? 'now' : '';
    return `<span class="dot ${cls}"></span>`;
  }).join('');
  $('dots').setAttribute('aria-label', `প্রশ্ন ${bn(S.i + 1)} / ${bn(TOTAL)}`);
}

function nextQuestion() {
  if (S.i === 0) S.results = [];
  S.missed = false;
  S.locked = false;
  S.q = S.mode.gen(LVL ? Math.min(9, S.i + levelCfg(LVL).offset) : S.i, S.used);
  renderDots();
  $('prompt').textContent = S.q.prompt;
  $('visual').innerHTML = S.q.visual;
  $('feedback').textContent = '';
  $('feedback').className = 'feedback';
  const opts = $('options');
  opts.className = 'options' + (S.q.options.length === 4 ? ' four' : '');
  opts.innerHTML = S.q.options.map((o, k) =>
    `<button class="opt" data-k="${k}" aria-label="${esc(o.label)}" style="animation-delay:${k * 60}ms">${o.html}</button>`).join('');
  updateSpeakBtn();
  speak(...S.q.say);
}

function updateSpeakBtn() {
  const lang = S.q ? S.q.say[1] : 'bn';
  $('btnSpeak').classList.toggle('hidden', save.muted || !voiceFor(lang));
}

function answer(k, btn) {
  if (S.locked || btn.disabled) return;
  const o = S.q.options[k];
  if (o.correct) {
    S.locked = true;
    btn.classList.add('right');
    if (!S.missed) S.firstTry++;
    S.results[S.i] = S.missed ? 'ok' : 'star';
    sfx.right();
    const r = btn.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top + r.height / 2, S.missed ? 18 : 36);
    const [text, spoken, lang] = S.q.after;
    // কথার দুই পাশে হাততালির হাত 👏
    $('feedback').innerHTML = `<span class="hand" aria-hidden="true">👏</span> ${esc(pick(PRAISE) + ' ' + text)} <span class="hand" aria-hidden="true">👏</span>`;
    $('feedback').className = 'feedback good';
    if (S.q.onRight) S.q.onRight();
    speak(spoken, lang);
    for (const b of $('options').children) if (b !== btn) b.disabled = true;
    renderDots();
    clearTimeout(S.timer);
    S.timer = setTimeout(() => {
      S.i++;
      if (S.i >= TOTAL) finish(); else nextQuestion();
    }, 1700);
  } else {
    S.missed = true;
    btn.classList.add('wrong');
    btn.disabled = true;
    sfx.wrong();
    $('feedback').textContent = 'আবার চেষ্টা করো 😊';
    $('feedback').className = 'feedback try';
    speak('আবার চেষ্টা করো', 'bn');
  }
}

function finish() {
  if (LVL) {
    const ratio = S.firstTry / TOTAL;
    const st = ratio >= 0.99 ? 3 : ratio >= 0.6 ? 2 : 1;
    save.stars += st;
    persist();
    sfx.win();
    confetti(innerWidth / 2, innerHeight / 3, 90);
    speak(st === 3 ? 'অসাধারণ! তুমি তিনটা তারা পেয়েছ!' : 'খুব ভালো! পরের লেভেলে চলো।', 'bn');
    LV.win(st, `${bn(TOTAL)}টির মধ্যে ${bn(S.firstTry)}টি প্রথম চেষ্টায় ঠিক।`);
    return;
  }
  const stars = S.firstTry >= 9 ? 3 : S.firstTry >= 6 ? 2 : 1;
  const prev = save.best[S.mode.id] || 0;
  save.best[S.mode.id] = Math.max(prev, stars);
  save.stars += stars;
  persist();
  $('resultTitle').textContent = stars === 3 ? 'অসাধারণ! তুমি চ্যাম্পিয়ন!' : stars === 2 ? 'খুব ভালো খেলেছ!' : 'ভালো চেষ্টা!';
  $('resultStars').innerHTML = starRow(stars);
  $('resultStars').setAttribute('aria-label', `${bn(stars)}টি তারা পেয়েছ`);
  $('resultText').textContent = `${S.mode.name}: ${bn(TOTAL)}টির মধ্যে ${bn(S.firstTry)}টি প্রথম চেষ্টায় ঠিক।` +
    (stars > prev && prev > 0 ? ' নতুন রেকর্ড! 🎉' : stars < 3 ? ' আবার খেলে ৩ তারা নাও!' : '');
  show('result');
  sfx.win();
  confetti(innerWidth / 2, innerHeight / 3, 90);
  speak(stars === 3 ? 'অসাধারণ! তুমি তিনটা তারা পেয়েছ!' : 'খুব ভালো! আবার খেলে আরও তারা নাও।', 'bn');
}

function goHome() {
  clearTimeout(S.timer);
  if (LVL) { LVL = 0; TOTAL = 10; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  renderHome();
  show('home');
}

// ---------- ইনপুট ----------
$('modes').addEventListener('click', e => {
  const b = e.target.closest('[data-mode]');
  if (!b) return;
  sfx.tap();
  startMode(b.dataset.mode);
});
$('options').addEventListener('click', e => {
  const b = e.target.closest('.opt');
  if (b) answer(Number(b.dataset.k), b);
});
addEventListener('keydown', e => {
  if ($('play').classList.contains('hidden')) return;
  const n = Number(e.key);
  if (n >= 1 && n <= S.q.options.length) {
    const b = $('options').children[n - 1];
    answer(n - 1, b);
  }
  if (e.key === 'Escape') goHome();
});
$('btnBack').addEventListener('click', () => { if (LVL) { clearTimeout(S.timer); if ('speechSynthesis' in window) speechSynthesis.cancel(); show('home'); LV.open(); } else goHome(); });
$('btnHome').addEventListener('click', goHome);
$('btnReplay').addEventListener('click', () => { sfx.tap(); startMode(S.mode.id); });
$('btnSpeak').addEventListener('click', () => S.q && speak(...S.q.say));
$('btnMute').addEventListener('click', () => {
  save.muted = !save.muted;
  persist();
  if (save.muted && 'speechSynthesis' in window) speechSynthesis.cancel();
  renderHome();
  sfx.tap();
});
if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', () => S.q && updateSpeakBtn());

renderHome();

// পরীক্ষার জন্য
window.__kids = { S, MODES, save, startMode, answer, clapAt };
})();
