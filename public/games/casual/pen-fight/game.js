/* কলম যুদ্ধ — খেলার নিয়ম, পালা, টোকা, কম্পিউটার আর মেনু */
(() => {
  'use strict';
  const P = window.Phys, D = window.Data, A = window.Draw;
  const $ = (id) => document.getElementById(id);
  const cv = $('c'), g = cv.getContext('2d'), screenEl = $('screen');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2, MARGIN = 44, PULL = 150, WIN_ROUNDS = 3;

  /* ---------------------------------------------------------------- ভাষা */
  const T = {
    title: ['কলম যুদ্ধ', 'Pen Fight'],
    intro: ['স্কুলের বেঞ্চের সেই খেলা! টোকা দিয়ে অন্যের কলম টেবিল থেকে ফেলে দাও, নিজেরটা বাঁচাও।', 'The classic school-bench game! Flick your pen, knock the others off the table and keep yours on it.'],
    vsCpu: ['কম্পিউটারের সাথে', 'Play levels'], vsFriend: ['বন্ধুর সাথে', 'With friends'], how: ['কীভাবে খেলে', 'How to play'],
    level: ['লেভেল', 'Level'], choose: ['লেভেল বেছে নাও', 'Choose a level'], pickPen: ['তোমার কলম', 'Your pen'], back: ['পেছনে', 'Back'], start: ['খেলা শুরু', 'Start'],
    players: ['কয়জন খেলবে?', 'How many players?'], table: ['টেবিল', 'Table'], player: ['খেলোয়াড়', 'Player'], you: ['তুমি', 'You'],
    weight: ['ওজন', 'Weight'], grip: ['আঁকড়ে থাকা', 'Grip'], opens: ['লেভেল {n} জিতলে খুলবে', 'Win level {n} to unlock'],
    hintTouch: ['কলমের গায়ে আঙুল রেখে পেছনে টানো, তারপর ছাড়ো। মাথায় ধরলে কলম ঘুরবে।', 'Touch your pen, pull back and let go. Grab an end to make it spin.'],
    hintKeys: ['কলম ধরে পেছনে টেনে ছাড়ো। কীবোর্ড: ← → দিক, ↑ ↓ জোর, A D কোথায় টোকা, Space ছাড়ো', 'Drag back from your pen and release. Keys: ← → aim, ↑ ↓ power, A D grab point, Space flick'],
    turnOf: ['{n}-এর পালা', "{n}'s turn"], yourTurn: ['তোমার পালা', 'Your turn'], thinking: ['{n} নিশানা করছে…', '{n} is aiming…'],
    fell: ['{n}-এর কলম পড়ে গেল!', "{n}'s pen fell off!"], youFell: ['তোমার কলম পড়ে গেল!', 'Your pen fell off!'], slip: ['টেবিল পিছলা হচ্ছে!', 'The table is getting slippery!'],
    win: ['তুমি জিতেছ!', 'You win!'], lose: ['এবার হলো না', 'Not this time'], loseP: ['হালকা টোকা দিয়ে আগে কাছে যাও, তারপর জোরে মারো।', 'Try a gentle flick to get close first, then hit hard.'],
    shots: ['{n} টোকায় জিতেছ।', 'Won in {n} flicks.'], unlocked: ['নতুন কলম পেয়েছ: {n}!', 'New pen unlocked: {n}!'], all: ['সব লেভেল শেষ! তুমিই ক্লাসের কলম চ্যাম্পিয়ন।', 'All levels done! You are the class pen champion.'],
    next: ['পরের লেভেল', 'Next level'], again: ['আবার খেলো', 'Play again'], levels: ['সব লেভেল', 'All levels'], menu: ['মেনু', 'Menu'],
    round: ['{n} এই রাউন্ড জিতেছে', '{n} wins the round'], nextRound: ['পরের রাউন্ড', 'Next round'], champ: ['{n} চ্যাম্পিয়ন!', '{n} is the champion!'], first: ['আগে ৩ রাউন্ড যে জিতবে সে চ্যাম্পিয়ন।', 'First to win 3 rounds is the champion.'],
    paused: ['খেলা থেমে আছে', 'Paused'], go: ['চালিয়ে যাও', 'Resume'], restart: ['আবার শুরু', 'Restart'], sound: ['শব্দ', 'Sound'], on: ['চালু', 'on'], off: ['বন্ধ', 'off'], lang: ['English', 'বাংলা'],
  };
  const HOW = [
    ['পালা করে সবাই নিজের কলমে টোকা দেয়।', 'Players take turns flicking their own pen.'],
    ['কলমের গায়ে ধরে পেছনে টানো, ছেড়ে দিলে উল্টো দিকে ছুটবে। যত টানবে তত জোর।', 'Grab your pen and pull back; it shoots the other way. Pull further for more power.'],
    ['মাঝখানে ধরলে সোজা যায়, মাথায় ধরলে ঘুরতে ঘুরতে যায়।', 'Grab the middle to go straight, grab an end to spin.'],
    ['কিনারায় জায়গা কম? কলমের যেখানে টোকা দেবে সেখানে একবার ছুঁয়ে, টেবিলের যেকোনো জায়গা থেকে টানো।', 'No room near the edge? Tap the spot on your pen, then drag from anywhere on the screen.'],
    ['কলমের মাঝখান টেবিলের বাইরে গেলেই সে আউট, নিজের টোকায় পড়লেও।', 'A pen is out when its middle leaves the table, even from its own flick.'],
    ['পানির উপর কলম বেশি পিছলায়।', 'Pens slide much further on spilled water.'],
  ];
  const FOES = [['রিমি', 'Rimi'], ['বল্টু', 'Boltu'], ['তুলি', 'Tuli'], ['জিসান', 'Jisan'], ['মিতু', 'Mitu'], ['শাওন', 'Shaon'], ['পুতুল', 'Putul']];

  /* ---------------------------------------------------------------- সেভ */
  const KEY = 'kiduland-pen-fight';
  const save = { lang: 0, mute: false, pen: 'ball', stars: [] };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* সেভ পড়া গেল না */ }
  if (!D.PENS[save.pen]) save.pen = 'ball';
  if (!Array.isArray(save.stars)) save.stars = [];
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* প্রাইভেট মোড */ } };
  const num = (n) => (save.lang ? String(n) : String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]));
  const tr = (k, n) => T[k][save.lang].replace('{n}', n);
  const nm = (pair) => pair[save.lang];
  const beaten = () => { let n = 0; while (save.stars[n]) n++; return n; };
  const open = (type) => beaten() >= D.PENS[type].from;

  /* ---------------------------------------------------------------- শব্দ */
  let ac, noiseBuf;
  function audio() {
    if (save.mute) return null;
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate); const b = noiseBuf.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function blip(f0, f1, dur, vol, type, wait) {
    const a = audio(); if (!a) return; const t = a.currentTime + (wait || 0), o = a.createOscillator(), v = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(v).connect(a.destination); o.start(t); o.stop(t + dur);
  }
  function click(freq, dur, vol, wait) {
    const a = audio(); if (!a) return; const t = a.currentTime + (wait || 0), s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 2.5; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(f).connect(v).connect(a.destination); s.start(t); s.stop(t + dur);
  }
  const sfx = {
    flick: (p) => { click(1500, 0.05, 0.5 * p + 0.15); blip(260, 120, 0.07, 0.2 * p); },
    clack: (k) => { click(2600, 0.045, 0.7 * k); blip(900 + Math.random() * 300, 480, 0.05, 0.22 * k, 'triangle'); },
    drop: () => { blip(700, 180, 0.28, 0.12); click(1900, 0.06, 0.5, 0.34); click(2300, 0.05, 0.3, 0.46); click(2500, 0.04, 0.18, 0.54); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => blip(f, f, 0.24, 0.16, 'triangle', i * 0.12)),
    lose: () => [392, 330, 262].forEach((f, i) => blip(f, f * 0.97, 0.3, 0.14, 'triangle', i * 0.17)),
  };

  /* ---------------------------------------------------------------- পর্দার মাপ */
  // ফোন খাড়া থাকলে টেবিলও খাড়া দেখায়; হিসাব সব সময় একই থাকে, শুধু দেখা ঘোরে
  const V = { w: 0, h: 0, d: 1, k: 1, cx: 0, cy: 0, up: false };
  const bg = document.createElement('canvas');
  function layout() {
    V.w = innerWidth; V.h = innerHeight; V.d = Math.min(2.5, devicePixelRatio || 1);
    cv.width = Math.round(V.w * V.d); cv.height = Math.round(V.h * V.d);
    const t = S.t, top = 60, bot = 40, aw = V.w, ah = Math.max(120, V.h - top - bot);
    V.up = V.h > V.w; const tw = (V.up ? t.h : t.w) + MARGIN * 2, th = (V.up ? t.w : t.h) + MARGIN * 2;
    V.k = Math.min(aw / tw, ah / th, 1.35); V.cx = V.w / 2; V.cy = top + ah / 2;
    bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); view(b); A.floor(b); A.table(b, t, V.up);
  }
  function view(c, sx, sy) { c.setTransform(V.d, 0, 0, V.d, 0, 0); c.translate(V.cx + (sx || 0), V.cy + (sy || 0)); c.scale(V.k, V.k); if (V.up) c.rotate(-Math.PI / 2); }
  const vec = (x, y) => (V.up ? [-y / V.k, x / V.k] : [x / V.k, y / V.k]); // পর্দার দিক → টেবিলের দিক
  const toWorld = (x, y) => vec(x - V.cx, y - V.cy);
  const toScreen = (x, y) => (V.up ? [V.cx + y * V.k, V.cy - x * V.k] : [V.cx + x * V.k, V.cy + y * V.k]);

  /* ---------------------------------------------------------------- খেলার অবস্থা */
  // phase: idle (মেনুর পেছনে) · aim · think · cpu (কম্পিউটার টানছে) · roll · over
  const S = { phase: 'idle', t: null, bodies: [], names: [], cpu: [], turn: 0, turns: 0, shots: 0, mode: 'level', level: 0, wins: [], aim: null, grab: 0,
    falls: [], bits: [], blots: [], rings: [], shake: 0, slow: 0, wait: 0, order: [], paused: false, round: 0 };
  const pens = () => S.bodies.filter((b) => b.pen);
  const alive = () => pens().filter((b) => !b.out);
  const cur = () => S.bodies[S.turn];

  function arrange(table, types, things, spills) {
    const r = D.setup(P, table, types, things, spills);
    S.t = r.t; S.bodies = r.bodies; S.falls = []; S.bits = []; S.blots = []; S.rings = []; S.order = []; S.turns = 0; S.shots = 0; S.aim = null; S.grab = 0; S.shake = S.slow = S.wait = 0; S.paused = false; S.think = null;
    layout();
  }
  function startLevel(i) {
    const lv = D.LEVELS[i]; S.mode = 'level'; S.level = i; S.skill = lv.skill; S.last = () => startLevel(i);
    S.names = [T.you, ...lv.foes.map((_, k) => FOES[(i * 2 + k) % FOES.length])]; S.cpu = [false, ...lv.foes.map(() => true)]; S.wins = [];
    arrange(lv.table, [save.pen, ...lv.foes], lv.things, lv.spills);
    show(''); say(tr('level', '') + ' ' + num(i + 1) + ' · ' + nm(D.TABLES[lv.table].n)); begin(0);
  }
  const party = { n: 2, pens: ['ball', 'gel', 'pencil', 'marker'], table: 'bench' };
  function startParty(fresh) {
    if (fresh) { S.wins = Array(party.n).fill(0); S.round = 0; }
    S.mode = 'party'; S.last = () => startParty(true); S.names = Array.from({ length: party.n }, (_, i) => T.player.map((w, l) => w + ' ' + (l ? i + 1 : '১২৩৪'[i]))); S.cpu = S.names.map(() => false);
    arrange(party.table, party.pens.slice(0, party.n)); show(''); begin(S.round % party.n);
  }
  function begin(who) { S.turn = who; $('bar').hidden = false; $('hint').hidden = false; turnStart(); }

  function turnStart() {
    S.turns++; D.polish(S.t, S.turns); if (S.turns === D.SLIP + 1) say(tr('slip'));
    S.grab = 0; S.aim = null; S.phase = S.cpu[S.turn] ? 'think' : 'aim'; S.think = { best: null, score: -1e9, left: Math.round(5 + (S.skill || 0) * 55), t: 0 };
    chips();
  }
  function nextTurn() {
    const n = pens().length; do S.turn = (S.turn + 1) % n; while (cur().out);
    turnStart();
  }
  function shoot(shot) {
    P.flick(cur(), shot.s, shot.dir, shot.p); if (!S.cpu[S.turn]) S.shots++;
    sfx.flick(shot.p); S.aim = null; S.phase = 'roll'; S.wait = 0; chips();
  }
  function onHit(a, b, x, y, j) {
    const k = Math.min(1, j / 750); if (k < 0.05) return; sfx.clack(k);
    if (k > 0.25) {
      for (let i = 0; i < 4 + k * 8; i++) { const q = Math.random() * TAU, v = 60 + Math.random() * 240 * k, c = (Math.random() < 0.5 ? a : b); S.bits.push({ x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, t: 0.45, c: c.pen ? A.INK[c.who] : '#fff2d8' }); }
      S.rings.push({ x, y, t: 0 }); if (!calm) S.shake = Math.max(S.shake, k * 7); if (navigator.vibrate && k > 0.5) navigator.vibrate(18);
      const ink = a.pen ? a : b; if (k > 0.6 && ink.pen && S.blots.length < 14) S.blots.push({ x, y, r: 4 + k * 6, c: A.INK[ink.who], q: Math.random() * TAU });
    }
  }
  function onOut(b) {
    const [nx, ny] = P.outward(S.t, b.x, b.y), v = b.vx * nx + b.vy * ny, push = Math.max(0, 230 - v);
    S.falls.push({ b, t: 0, vx: (b.vx + nx * push) * 0.8, vy: (b.vy + ny * push) * 0.8, w: b.w * 0.7 + (Math.random() - 0.5) * 5 }); sfx.drop();
    if (b.pen) { S.order.push(b.who); say(S.mode === 'level' && b.who === 0 ? tr('youFell') : tr('fell', nm(S.names[b.who]))); chips(); if (alive().length <= 1 && !calm) S.slow = 0.7; }
  }
  function finish() {
    S.phase = 'over'; chips(); $('hint').hidden = true;
    const w = alive()[0] ? alive()[0].who : S.order[S.order.length - 1]; // সবাই পড়লে যে সবার শেষে পড়েছে
    if (S.mode === 'party') {
      S.wins[w]++; S.round++; chips(); sfx.win(); const champ = S.wins[w] >= WIN_ROUNDS;
      return show(`<h2>${tr(champ ? 'champ' : 'round', nm(S.names[w]))}</h2><p>${S.names.map((n, i) => `${nm(n)}: <b>${num(S.wins[i])}</b>`).join(' &nbsp; ')}</p>
        <div class="row">${champ ? btn('again', 'party-new', 'go') : btn('nextRound', 'party-next', 'go')}${btn('menu', 'home')}</div>`);
    }
    const foes = S.names.length - 1, i = S.level;
    if (w !== 0) { sfx.lose(); return show(`<h2>${tr('lose')}</h2><p>${tr('loseP')}</p><div class="row">${btn('again', 'again', 'go')}${btn('levels', 'levels')}</div>`); }
    const st = S.shots <= foes + 2 ? 3 : S.shots <= foes * 2 + 6 ? 2 : 1, before = beaten();
    save.stars[i] = Math.max(save.stars[i] || 0, st); store(); sfx.win();
    const got = Object.keys(D.PENS).find((k) => D.PENS[k].from > before && D.PENS[k].from <= beaten());
    if (got) { save.pen = got; store(); } // নতুন কলম সঙ্গে সঙ্গে হাতে; চাইলে তালিকা থেকে বদলানো যায়
    show(`<h2>${tr('win')}</h2><p class="stars" aria-label="${st}/3">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></p><p>${tr('shots', num(S.shots))}${got ? '<br><b>' + tr('unlocked', nm(D.PENS[got].n)) + '</b>' : ''}${i === D.LEVELS.length - 1 ? '<br>' + tr('all') : ''}</p>
      <div class="row">${i < D.LEVELS.length - 1 ? btn('next', 'next', 'go') : ''}${btn('again', 'again')}${btn('levels', 'levels')}</div>`);
  }

  /* ---------------------------------------------------------------- প্রতি মুহূর্ত */
  let acc = 0;
  function update(dt) {
    for (const f of S.falls) { f.t += dt; const b = f.b; if (f.t < 0.42) { b.x += f.vx * dt; b.y += f.vy * dt; b.a += f.w * dt; } }
    for (const b of S.bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.94; b.vy *= 0.94; }
    S.bits = S.bits.filter((b) => b.t > 0); for (const r of S.rings) r.t += dt; S.rings = S.rings.filter((r) => r.t < 0.25); S.shake = Math.max(0, S.shake - dt * 28);
    if (S.phase === 'think') {
      const q = S.think; q.t += dt;
      for (let i = 0; i < 4 && q.left > 0; i++, q.left--) { const sh = P.randomShot(S.bodies, cur().id, Math.random), v = P.tryShot(S.bodies, S.t, cur().id, sh); if (v > q.score) { q.score = v; q.best = sh; } }
      if (q.left <= 0 && q.t > 0.7) { q.shot = P.shake(q.best, S.skill, Math.random); q.t = 0; S.phase = 'cpu'; }
    } else if (S.phase === 'cpu') { // কম্পিউটারও মানুষের মতো টেনে ছাড়ে
      const q = S.think; q.t += dt; const e = Math.min(1, q.t / 0.75); S.aim = { s: q.shot.s, dir: q.shot.dir + (1 - e) * 0.25, p: q.shot.p * e }; if (q.t > 0.95) shoot(q.shot);
    } else if (S.phase === 'roll') {
      let k = 1; if (S.slow > 0) { S.slow -= dt; k = 0.35; }
      acc += dt * k; while (acc >= P.DT) { acc -= P.DT; P.step(S.bodies, S.t, onHit, onOut); }
      if (!P.moving(S.bodies)) { S.wait += dt; if (S.wait > (S.falls.some((f) => f.t < 0.9) ? 0.95 : 0.25)) alive().length <= 1 ? finish() : nextTurn(); }
    }
  }

  function put(b, k) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); if (k) g.scale(k, k); A.thing(g, b); g.restore(); }
  function render() {
    const sx = (Math.random() - 0.5) * S.shake, sy = (Math.random() - 0.5) * S.shake;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, sx * V.d, sy * V.d); view(g, sx, sy);
    const sh = V.up ? [-6, 4] : [4, 6]; // ছায়া সব সময় পর্দার নিচের ডানে
    for (const q of S.blots) { g.fillStyle = q.c; g.globalAlpha = 0.5; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fill(); for (let i = 0; i < 5; i++) { const a = q.q + i * 1.3, d = q.r * (1.4 + (i % 3) * 0.4); g.beginPath(); g.arc(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, q.r * 0.24, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    for (const f of S.falls) { const k = Math.max(0.6, 1 - Math.max(0, f.t - 0.1) * 1.2); if (f.t > 0.4) A.shadow(g, Object.assign({}, f.b, { L: f.b.L * k, r: f.b.r * k }), sh[0], sh[1], 0.35); put(f.b, k); if (f.t > 0.4) { g.save(); g.translate(f.b.x, f.b.y); g.rotate(f.b.a); g.fillStyle = 'rgba(30,38,36,.28)'; g.fillRect((-f.b.L * k) / 2, -f.b.r * k, f.b.L * k, f.b.r * 2 * k); g.restore(); } }
    for (const b of S.bodies) if (!b.out) A.shadow(g, b, sh[0], sh[1], 0.32);
    const me = cur();
    if (me && !me.out && (S.phase === 'aim' || S.phase === 'think' || S.phase === 'cpu')) { // কার পালা
      g.save(); g.translate(me.x, me.y); g.rotate(me.a); g.strokeStyle = '#fff'; g.globalAlpha = 0.55 + 0.35 * Math.sin(performance.now() / 260); g.lineWidth = 3; g.beginPath(); g.roundRect(-me.L / 2 - 8, -me.r - 8, me.L + 16, me.r * 2 + 16, me.r + 8); g.stroke(); g.restore();
    }
    for (const b of S.bodies) if (!b.out) put(b);
    if (S.aim && me) aimLine(me, S.aim); else if (S.phase === 'aim' && S.grab) { const c = grabAt(me, S.grab); dot(c[0], c[1]); }
    for (const r of S.rings) { g.strokeStyle = `rgba(255,255,255,${0.8 - r.t * 3.2})`; g.lineWidth = 4; g.beginPath(); g.arc(r.x, r.y, 8 + r.t * 150, 0, TAU); g.stroke(); }
    for (const b of S.bits) { g.globalAlpha = Math.min(1, b.t * 4); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, 3.2, 0, TAU); g.fill(); } g.globalAlpha = 1;
    if (S.phase !== 'idle' && S.phase !== 'roll') tags();
  }
  const grabAt = (b, s) => [b.x + Math.cos(b.a) * b.h * s, b.y + Math.sin(b.a) * b.h * s];
  function dot(x, y) { g.fillStyle = '#fff'; g.strokeStyle = '#1d2a44'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); g.stroke(); }
  function aimLine(b, a) {
    const [x, y] = grabAt(b, a.s), c = Math.cos(a.dir), s = Math.sin(a.dir), hot = `hsl(${120 - a.p * 118} 85% 52%)`;
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.setLineDash([2, 9]); g.beginPath(); g.moveTo(x, y); g.lineTo(x - c * a.p * PULL * 0.7, y - s * a.p * PULL * 0.7); g.stroke(); g.setLineDash([]);
    const len = 34 + a.p * 190, ex = x + c * len, ey = y + s * len;
    for (const [w, col] of [[13, 'rgba(20,20,30,.75)'], [7, hot]]) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.moveTo(ex - c * 20 - s * 14, ey - s * 20 + c * 14); g.lineTo(ex, ey); g.lineTo(ex - c * 20 + s * 14, ey - s * 20 - c * 14); g.stroke(); }
    dot(x, y); g.lineCap = 'butt';
  }
  function tags() { // নাম সব সময় সোজা থাকে
    g.setTransform(V.d, 0, 0, V.d, 0, 0); g.font = '12.5px "Tiro Bangla", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const b of alive()) {
      if (S.aim && b.who === S.turn) continue;
      const [x, y] = toScreen(b.x, b.y), a = V.up ? b.a - Math.PI / 2 : b.a, dy = Math.abs(Math.sin(a)) * b.h * V.k + b.r * V.k + 16, s = nm(S.names[b.who]), w = g.measureText(s).width + 14;
      const ty = y + dy > V.h - 44 ? y - dy : y + dy; g.fillStyle = A.DARK[b.who]; g.globalAlpha = 0.88; g.beginPath(); g.roundRect(x - w / 2, ty - 10, w, 20, 6); g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillText(s, x, ty + 1);
    }
    g.textAlign = 'left';
  }

  let prev = 0;
  function frame(now) { const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now; if (!S.paused) update(dt); render(); requestAnimationFrame(frame); }

  /* ---------------------------------------------------------------- টোকা দেওয়া */
  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    audio(); if (S.phase !== 'aim' || S.paused || drag) return;
    const b = cur(), [x, y] = toWorld(e.clientX, e.clientY), dx = x - b.x, dy = y - b.y, c = Math.cos(b.a), s = Math.sin(b.a);
    const along = P.clamp(dx * c + dy * s, -b.h, b.h), off = Math.hypot(dx - along * c, dy - along * s);
    if (off * V.k < Math.max(34, b.r * V.k + 16)) { S.grab = along / b.h; if (Math.abs(S.grab) < 0.14) S.grab = 0; }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* কৃত্রিম ইভেন্ট */ }
  });
  // ছোট পর্দায় টানার জায়গা কম, তাই টানার মাপ পর্দার পিক্সেলেও ধরা থাকে
  const pullPx = () => Math.min(PULL * V.k, 120);
  cv.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || S.phase !== 'aim') return;
    const px = drag.x - e.clientX, py = drag.y - e.clientY, l = Math.hypot(px, py);
    if (l < 12) { S.aim = null; return; }
    const [vx, vy] = vec(px, py); S.aim = { s: S.grab, dir: Math.atan2(vy, vx), p: P.clamp((l - 6) / pullPx(), 0.08, 1) };
  });
  const drop = (e, fire) => { if (!drag || e.pointerId !== drag.id) return; drag = null; const a = S.aim; S.aim = null; if (fire && a && S.phase === 'aim' && !S.paused) shoot(a); };
  cv.addEventListener('pointerup', (e) => drop(e, true));
  cv.addEventListener('pointercancel', (e) => drop(e, false));

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && S.phase !== 'idle' && S.phase !== 'over') return S.paused ? resume() : pause();
    if (S.phase !== 'aim' || S.paused || drag) return;
    const k = e.code, go = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, KeyA: 1, KeyD: 1, Space: 1, Enter: 1 }[k]; if (!go) return; e.preventDefault();
    if (!S.aim) { const b = cur(), f = alive().filter((q) => q !== b).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]; S.aim = { s: S.grab, dir: Math.atan2(f.y - b.y, f.x - b.x), p: 0.6 }; if (k === 'Space' || k === 'Enter') return; }
    const a = S.aim; if (k === 'ArrowLeft') a.dir -= 0.045; if (k === 'ArrowRight') a.dir += 0.045; if (k === 'ArrowUp') a.p = Math.min(1, a.p + 0.05); if (k === 'ArrowDown') a.p = Math.max(0.1, a.p - 0.05);
    if (k === 'KeyA') a.s = S.grab = Math.max(-1, a.s - 0.2); if (k === 'KeyD') a.s = S.grab = Math.min(1, a.s + 0.2); if (k === 'Space' || k === 'Enter') shoot(a);
  });

  /* ---------------------------------------------------------------- লেখা আর মেনু */
  let toastT;
  function say(s) { const t = $('toast'); t.textContent = s; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1300); }
  function chips() {
    $('chips').innerHTML = pens().map((b) => `<div class="chip${b.who === S.turn && S.phase !== 'over' ? ' on' : ''}${b.out ? ' out' : ''}" style="--c:${A.INK[b.who]}"><span>${S.mode === 'party' && S.names.length > 2 ? (save.lang ? 'P' + (b.who + 1) : num(b.who + 1) + ' নং') : nm(S.names[b.who])}</span>${S.mode === 'party' ? `<b>${num(S.wins[b.who])}</b>` : ''}</div>`).join('');
    const h = $('hint'); $('menuBtn').setAttribute('aria-label', tr('menu'));
    h.textContent = S.phase === 'think' || S.phase === 'cpu' ? tr('thinking', nm(S.names[S.turn])) : S.phase !== 'aim' ? '' : S.turns <= 2 ? tr(matchMedia('(pointer: coarse)').matches ? 'hintTouch' : 'hintKeys') : S.mode === 'level' ? tr('yourTurn') : tr('turnOf', nm(S.names[S.turn]));
  }
  const btn = (k, act, cls, txt) => `<button type="button" class="btn ${cls || ''}" data-a="${act}">${txt || tr(k)}</button>`;
  function show(html) {
    screenEl.innerHTML = html ? `<div class="page">${html}</div>` : ''; screenEl.scrollTop = 0; document.documentElement.lang = save.lang ? 'en' : 'bn';
    screenEl.querySelectorAll('canvas[data-pen]').forEach((c) => A.icon(c, c.dataset.pen, D.PENS[c.dataset.pen], +c.dataset.who || 0));
    const f = screenEl.querySelector('.go'); if (f) f.focus({ preventScroll: true });
  }
  const sound = () => btn('', 'mute', 'sm', `${save.mute ? '🔇' : '🔊'} ${tr('sound')}: ${tr(save.mute ? 'off' : 'on')}`);
  const pages = {
    home() {
      S.phase = 'idle'; S.names = []; S.last = null; arrange('bench', ['ball', 'fountain', 'pencil']); $('bar').hidden = $('hint').hidden = true;
      show(`<h1>${tr('title')}</h1><p>${tr('intro')}</p><div class="row">${btn('vsCpu', 'levels', 'go')}${btn('vsFriend', 'party')}</div><div class="row">${btn('how', 'how', 'sm')}${sound()}${btn('lang', 'lang', 'sm')}</div>`);
    },
    how() { show(`<h2>${tr('how')}</h2><ul>${HOW.map((h) => `<li>${nm(h)}</li>`).join('')}</ul><div class="row">${btn('back', 'home', 'go')}</div>`); },
    levels() {
      S.phase = 'idle'; $('bar').hidden = $('hint').hidden = true; const n = beaten(); if (!open(save.pen)) save.pen = 'ball';
      const bars = (v) => '●'.repeat(v) + '○'.repeat(5 - v);
      show(`<h2>${tr('choose')}</h2><div class="levels">${D.LEVELS.map((_, i) => `<button type="button" class="lv${i === n ? ' next' : ''}" data-a="lv" data-i="${i}" ${i > n ? 'disabled' : ''} aria-label="${tr('level', '')} ${num(i + 1)}">${num(i + 1)}<small>${save.stars[i] ? '★'.repeat(save.stars[i]) : i > n ? '🔒' : '&nbsp;'}</small></button>`).join('')}</div>
        <h2>${tr('pickPen')}</h2><div class="pens">${Object.entries(D.PENS).map(([k, p]) => `<button type="button" class="pen${k === save.pen ? ' on' : ''}" data-a="pen" data-i="${k}" aria-pressed="${k === save.pen}" ${open(k) ? '' : 'disabled'}><canvas data-pen="${k}"></canvas><span>${nm(p.n)}<small>${open(k) ? `<i>${tr('weight')} ${bars(Math.round((p.m - 0.5) * 4.2) || 1)}</i> <i>${tr('grip')} ${bars(Math.round((p.mu - 0.62) * 9))}</i>` : '🔒 ' + tr('opens', num(p.from))}</small></span></button>`).join('')}</div>
        <div class="row">${n < D.LEVELS.length ? btn('start', 'play', 'go') : ''}${btn('back', 'home')}</div>`);
    },
    party() {
      show(`<h2>${tr('players')}</h2><div class="row">${[2, 3, 4].map((n) => `<button type="button" class="btn sm${party.n === n ? ' on' : ''}" data-a="count" data-i="${n}">${num(n)}</button>`).join('')}</div>
        ${Array.from({ length: party.n }, (_, i) => `<div class="who"><span style="color:${A.DARK[i]}">${tr('player')} ${num(i + 1)}</span><button type="button" class="btn sm" data-a="prev" data-i="${i}" aria-label="◀">◀</button><canvas data-pen="${party.pens[i]}" data-who="${i}"></canvas><button type="button" class="btn sm" data-a="nxt" data-i="${i}" aria-label="▶">▶</button></div>`).join('')}
        <h2>${tr('table')}</h2><div class="row">${Object.entries(D.TABLES).map(([k, t]) => `<button type="button" class="btn sm${party.table === k ? ' on' : ''}" data-a="table" data-i="${k}">${nm(t.n)}</button>`).join('')}</div>
        <p>${tr('first')}</p><div class="row">${btn('start', 'party-new', 'go')}${btn('back', 'home')}</div>`);
    },
  };
  function pause() { S.paused = true; drag = null; S.aim = null; show(`<h2>${tr('paused')}</h2><div class="row">${btn('go', 'resume', 'go')}${btn('restart', 'again')}${btn('menu', 'home')}</div><div class="row">${sound()}</div>`); }
  function resume() { S.paused = false; show(''); }
  const kinds = Object.keys(D.PENS);
  const acts = {
    home: pages.home, how: pages.how, levels: pages.levels, party: pages.party, resume, again: () => S.last(), next: () => startLevel(S.level + 1), play: () => startLevel(Math.min(beaten(), D.LEVELS.length - 1)),
    lv: (i) => startLevel(+i), pen: (k) => { save.pen = k; store(); const y = screenEl.scrollTop; pages.levels(); screenEl.scrollTop = y; },
    mute: () => { save.mute = !save.mute; store(); S.paused ? pause() : pages.home(); }, lang: () => { save.lang = save.lang ? 0 : 1; store(); pages.home(); },
    count: (n) => { party.n = +n; pages.party(); }, table: (k) => { party.table = k; pages.party(); },
    prev: (i) => { party.pens[i] = kinds[(kinds.indexOf(party.pens[i]) + kinds.length - 1) % kinds.length]; pages.party(); }, nxt: (i) => { party.pens[i] = kinds[(kinds.indexOf(party.pens[i]) + 1) % kinds.length]; pages.party(); },
    'party-new': () => startParty(true), 'party-next': () => startParty(false),
  };
  screenEl.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { audio(); acts[b.dataset.a](b.dataset.i); } });
  $('menuBtn').addEventListener('click', () => { if (S.phase !== 'over' && S.phase !== 'idle' && !S.paused) pause(); });
  addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.phase !== 'idle' && S.phase !== 'over' && !S.paused) pause(); });
  try { if (window.self !== window.top) document.body.classList.add('framed'); } catch (e) { document.body.classList.add('framed'); }

  pages.home(); requestAnimationFrame(frame);
  if (/[?&]debug/.test(location.search)) window.__PF = { S, V, save, update, render, startLevel, shoot, acts, toScreen };
})();
