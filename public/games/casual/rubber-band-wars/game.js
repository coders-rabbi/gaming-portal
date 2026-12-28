/* রাবার ব্যান্ড যুদ্ধ — নিয়ম, পালা, টোকা, কম্পিউটার, দোকান, অর্জন, লিডারবোর্ড আর মেনু */
(() => {
  'use strict';
  const P = window.Phys, D = window.Data, A = window.Draw, S0 = window.Sound, sfx = S0.sfx;
  const $ = (id) => document.getElementById(id);
  const cv = $('c'), g = cv.getContext('2d'), screenEl = $('screen');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2, PARTY_CAP = 30;

  /* ---------------------------------------------------------------- ভাষা */
  const T = {
    title: ['রাবার ব্যান্ড যুদ্ধ', 'Rubber Band Wars'], sub: ['Rubber Band Wars', 'রাবার ব্যান্ড যুদ্ধ'],
    intro: ['টিফিনের ফাঁকে বেঞ্চের সেই খেলা! টোকা দিয়ে নিজের রাবার বন্ধুর রাবারের উপর ফেলো — রাবারটা তোমার।', 'The tiffin-break classic! Flick your rubber band so it lands on a friend’s band, and that band is yours.'],
    vsCpu: ['লেভেল খেলো', 'Play levels'], vsFriend: ['বন্ধুদের সাথে', 'With friends'], how: ['কীভাবে খেলে', 'How to play'], shop: ['দোকান', 'Shop'], trophies: ['অর্জন', 'Trophies'], board: ['লিডারবোর্ড', 'Leaderboard'],
    yourName: ['তোমার নাম', 'Your name'], level: ['লেভেল', 'Level'], choose: ['লেভেল বেছে নাও', 'Choose a level'], back: ['পেছনে', 'Back'], start: ['খেলা শুরু', 'Start'],
    players: ['কয়জন খেলবে?', 'How many players?'], place: ['কোথায় খেলবে', 'Where to play'], bandsEach: ['প্রত্যেকের রাবার', 'Bands each'], player: ['খেলোয়াড়', 'Player'], you: ['তুমি', 'You'],
    hintTouch: ['যেকোনো জায়গায় আঙুল রেখে পেছনে টানো, তারপর ছাড়ো। রাবার উল্টো দিকে ছুটবে।', 'Put a finger anywhere, pull back and let go. Your band shoots the other way.'],
    hintKeys: ['মাউস চেপে পেছনে টেনে ছাড়ো। কীবোর্ড: ← → দিক, ↑ ↓ জোর, Space টোকা', 'Drag back and release. Keys: ← → aim, ↑ ↓ power, Space flick'],
    turnOf: ['{n}-এর পালা', "{n}'s turn"], yourTurn: ['তোমার পালা', 'Your turn'], thinking: ['{n} নিশানা করছে…', '{n} is aiming…'],
    got: ['{n} রাবার জিতেছে!', '{n} won a band!'], gotYou: ['তুমি রাবার জিতেছ!', 'You won a band!'], fell: ['{n}-এর রাবার পড়ে গেল!', "{n}'s band fell off!"], fellYou: ['তোমার রাবার পড়ে গেল!', 'Your band fell off!'],
    outP: ['{n}-এর রাবার শেষ!', '{n} is out of bands!'], pop: ['টপ!', 'GOT IT!'], pop2: ['ডাবল!', 'DOUBLE!'], pop3: ['হ্যাট্রিক!', 'TRIPLE!'], miss: ['উফ!', 'OOPS!'],
    win: ['তুমি জিতেছ!', 'You win!'], lose: ['এবার হলো না', 'Not this time'], loseP: ['আগে হালকা টোকায় কাছে যাও, তারপর ঠিক উপরে ফেলো। কিনারা থেকে দূরে থাকো!', 'Get close with a soft flick first, then land right on top. Stay away from the edge!'],
    score: ['স্কোর', 'Score'], flicks: ['{n} টোকা', '{n} flicks'], coinsGot: ['+{n} কয়েন', '+{n} coins'], all: ['সব লেভেল শেষ! তুমিই স্কুলের রাবার চ্যাম্পিয়ন।', 'All levels done! You are the school rubber band champion.'],
    next: ['পরের লেভেল', 'Next level'], again: ['আবার খেলো', 'Play again'], levels: ['সব লেভেল', 'All levels'], menu: ['মেনু', 'Menu'],
    champ: ['{n} চ্যাম্পিয়ন!', '{n} is the champion!'], capHit: ['অনেক টোকা হয়ে গেছে, যার রাবার বেশি সে জিতল', 'Turn limit reached, most bands wins'],
    paused: ['খেলা থেমে আছে', 'Paused'], go: ['চালিয়ে যাও', 'Resume'], restart: ['আবার শুরু', 'Restart'], sound: ['শব্দ', 'Sound'], on: ['চালু', 'on'], off: ['বন্ধ', 'off'], lang: ['English', 'বাংলা'],
    coins: ['কয়েন', 'Coins'], bands: ['রাবার', 'Bands'], trails: ['পথের ছাপ', 'Trails'], sounds: ['শব্দ', 'Sounds'], items: ['জিনিস', 'Items'],
    buy: ['কেনো', 'Buy'], use: ['পরো', 'Use'], using: ['পরা আছে', 'In use'], have: ['আছে: {n}', 'Owned: {n}'], poor: ['কয়েন কম! লেভেল জিতে কয়েন কামাও।', 'Not enough coins! Win levels to earn more.'], bought: ['কেনা হলো!', 'Bought!'], free: ['ফ্রি', 'Free'], test: ['শোনো', 'Listen'],
    achGot: ['অর্জন: {n}', 'Trophy: {n}'], achOf: ['{n}টা পেয়েছ', '{n} unlocked'],
    boardEmpty: ['এখনো কোনো স্কোর নেই। একটা লেভেল জেতো!', 'No scores yet. Win a level!'], tabLv: ['লেভেল', 'Levels'], tabParty: ['বন্ধুদের খেলা', 'Friends'], siteBest: ['KiduLand-এ তোমার সেরা স্কোর: {n}', 'Your best on KiduLand: {n}'], local: ['এই ডিভাইসে রাখা স্কোর', 'Scores saved on this device'],
    glassesOn: ['চশমা পরা: পুরো পথ দেখা যাচ্ছে', 'Glasses on: you can see the whole path'], spareOn: ['একটা বাড়তি রাবার যোগ হলো', 'Added a spare band'], noItem: ['নেই — দোকান থেকে কেনো', 'None left — buy in the shop'], spareOnce: ['এক লেভেলে একবারই', 'Once per level'],
  };
  const HOW = [
    ['সবার একটা করে রাবার টেবিলে থাকে, বাকিগুলো হাতে। পালা করে নিজের রাবারে টোকা দাও।', 'Everyone has one band on the table and the rest in hand. Take turns flicking your own band.'],
    ['যেকোনো জায়গা থেকে আঙুল বা মাউস পেছনে টানো, ছাড়লে রাবার উল্টো দিকে ছুটবে। যত টানবে তত জোর।', 'Pull back from anywhere with a finger or mouse; let go and the band flies the other way. Pull further for more power.'],
    ['তোমার রাবার থেমে যদি অন্যের রাবারের উপর পড়ে, ওই রাবার তোমার! একসাথে দুটোর উপর পড়লে দুটোই।', 'If your band stops on top of another band, that band is yours! Land on two at once and win both.'],
    ['বেঞ্চের কিনারা দিয়ে পড়ে গেলে রাবার হারাবে। মেঝে আর উঠোনে দেয়ালে লেগে ফিরে আসে।', 'Fall off the desk and you lose the band. On the floor and in the courtyard it bounces off the walls.'],
    ['পানিতে রাবার বেশি পিছলায়, কাদায় আটকে যায়। জিনিসে ঠুকে বাঁকা পথেও মারা যায়।', 'Bands slide further on water and get stuck in mud. You can bounce off things for a trick shot.'],
    ['হাতের রাবার শেষ হলে আউট। শেষ পর্যন্ত যার রাবার থাকে সে জেতে।', 'Run out of bands and you are out. The last one with bands wins.'],
    ['জিতে কয়েন পাবে। দোকানে নতুন রাবার, পথের ছাপ, মজার শব্দ আর নিশানা চশমা কেনো।', 'Winning earns coins. Spend them on new bands, trails, funny sounds and aim glasses.'],
  ];
  const FOES = [['রিমি', 'Rimi'], ['বল্টু', 'Boltu'], ['তুলি', 'Tuli'], ['জিসান', 'Jisan'], ['মিতু', 'Mitu'], ['শাওন', 'Shaon'], ['পুতুল', 'Putul'], ['রাফি', 'Rafi'], ['টুনি', 'Tuni']];
  const FOE_SKINS = ['blue', 'green', 'yellow', 'candy', 'melon', 'neon', 'pixel', 'rainbow', 'gold', 'galaxy'];

  /* ---------------------------------------------------------------- সেভ */
  const KEY = 'kiduland-rubber-band-wars';
  const save = { lang: 0, mute: false, name: '', coins: 20, stars: [], skin: 'red', trail: 'none', sound: 'twang',
    own: { skins: ['red', 'blue', 'green', 'yellow'], trails: ['none'], sounds: ['twang'] }, items: { glasses: 2, spare: 1 },
    ach: {}, st: { caps: 0, earned: 0, drops: 0 }, board: [] };
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in s) if (k in save) save[k] = s[k]; } catch (e) { /* সেভ পড়া গেল না */ }
  for (const [k, src] of [['skins', D.SKINS], ['trails', D.TRAILS], ['sounds', D.SOUNDS]]) { if (!Array.isArray(save.own[k])) save.own[k] = []; Object.keys(src).forEach((id) => { if (!src[id].price && !save.own[k].includes(id)) save.own[k].push(id); }); }
  if (!save.own.skins.includes(save.skin)) save.skin = 'red';
  if (!save.own.trails.includes(save.trail)) save.trail = 'none';
  if (!save.own.sounds.includes(save.sound)) save.sound = 'twang';
  if (!Array.isArray(save.stars)) save.stars = [];
  if (!Array.isArray(save.board)) save.board = [];
  save.items = Object.assign({ glasses: 0, spare: 0 }, save.items); save.st = Object.assign({ caps: 0, earned: 0, drops: 0 }, save.st); save.ach = save.ach || {};
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* প্রাইভেট মোড */ } };
  S0.setMuted(save.mute); S0.setPack(save.sound);

  const num = (n) => (save.lang ? String(n) : String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]));
  const tr = (k, n) => T[k][save.lang].replace('{n}', n);
  const nm = (pair) => (Array.isArray(pair) ? pair[save.lang] : pair);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const beaten = () => { let n = 0; while (save.stars[n]) n++; return n; };
  const myName = () => save.name.trim() || T.you[save.lang];

  /* ---------------------------------------------------------------- কয়েন আর অর্জন */
  const achQueue = [];
  function earn(n) { if (n <= 0) return; save.coins += n; save.st.earned += n; if (save.st.earned >= 300) unlock('piggy'); store(); }
  function unlock(id) {
    if (save.ach[id]) return; save.ach[id] = Date.now(); store();
    const a = D.ACH.find((x) => x[0] === id); if (!a) return;
    achQueue.push(a); if (achQueue.length === 1) showAch();
  }
  function showAch() {
    const a = achQueue[0]; if (!a) return; const el = $('ach');
    el.innerHTML = `<b>${a[1]}</b><span>${tr('achGot', nm(a[2]))}</span>`; el.classList.add('show'); sfx.ach();
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => { achQueue.shift(); showAch(); }, 350); }, 2200);
  }

  /* ---------------------------------------------------------------- পর্দার মাপ */
  const V = { w: 0, h: 0, d: 1 };
  const bg = document.createElement('canvas');
  function layout() {
    V.w = innerWidth; V.h = innerHeight; V.d = Math.min(2.5, devicePixelRatio || 1);
    cv.width = Math.round(V.w * V.d); cv.height = Math.round(V.h * V.d);
    if (!S.w) return;
    const top = 62, bot = 44, ah = Math.max(140, V.h - top - bot), cam = A.cam, pw = S.w.p.w, ph = S.w.p.h;
    cam.up = V.h > V.w * 1.08; cam.T = 0.8;
    const sw = cam.up ? ph : pw, sh = cam.up ? pw : ph;
    cam.k = Math.min((V.w - 16) / (sw + 36), ah / (sh * cam.T + 90), 1.5);
    cam.ox = V.w / 2; cam.oy = top + ah / 2 - 6 * cam.k;
    bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.setTransform(V.d, 0, 0, V.d, 0, 0); A.background(b, S.w, V.w, V.h);
  }

  /* ---------------------------------------------------------------- খেলার অবস্থা */
  // phase: idle (মেনুর পেছনে) · aim · think · cpu (কম্পিউটার টানছে) · roll · over
  const S = { phase: 'idle', mode: 'level', w: null, bands: [], pl: [], turn: 0, flicks: 0, totalFlicks: 0, level: 0, skill: 0, aim: null, mover: null,
    parts: [], bursts: [], falls: [], flyers: [], rings: [], shake: 0, wait: 0, paused: false, think: null, glasses: false, spareUsed: false, path: null, roll: null };
  const cur = () => S.pl[S.turn];
  const bandOf = (i) => S.bands.find((b) => b.who === i && !b.out);
  const alivePl = () => S.pl.filter((p) => !p.elim);
  const total = (p, i) => p.pile + (bandOf(i) ? 1 : 0);
  let seedN = 1;

  function home(i, n) { const W = S.w.p.w / 2, H = S.w.p.h / 2, a = Math.PI + (i * TAU) / n; return [Math.cos(a) * W * 0.62, Math.sin(a) * H * 0.58]; }
  function spawn(i, pop) {
    const p = S.pl[i], [hx, hy] = home(i, S.pl.length), [x, y] = P.freeSpot(S.w, S.bands, hx, hy, P.R);
    const b = P.band({ x, y, who: i, a: Math.random() * TAU, seed: seedN++ * 1.7, pop: pop ? 0 : 1 }); S.bands.push(b); if (pop) sfx.plop();
    return b;
  }
  function arrange(placeKey, things, patches, players) {
    S.backdrop = false; S.w =P.world(D.PLACES[placeKey], things, patches, D); S.bands = []; S.pl = players; S.parts = []; S.bursts = []; S.falls = []; S.flyers = []; S.rings = [];
    S.flicks = 0; S.totalFlicks = 0; S.aim = null; S.mover = null; S.shake = 0; S.wait = 0; S.paused = false; S.think = null; S.glasses = false; S.spareUsed = false; S.path = null;
    players.forEach((p, i) => { p.pile = p.start - 1; p.won = 0; p.lost = 0; p.elim = false; spawn(i, false); });
    layout();
  }
  function startLevel(i) {
    const lv = D.LEVELS[i]; S.mode = 'level'; S.level = i; S.skill = lv.skill; S.last = () => startLevel(i);
    const skins = FOE_SKINS.filter((s) => s !== save.skin);
    const pl = [{ name: myName(), cpu: false, skin: save.skin, start: lv.mine }].concat(lv.foes.map((n, k) => ({ name: FOES[(i * 2 + k) % FOES.length], cpu: true, skin: skins[(i + k * 3) % skins.length], start: n })));
    arrange(lv.place, lv.things, lv.patches, pl);
    show(''); say(tr('level', '') + ' ' + num(i + 1) + ' · ' + nm(D.PLACES[lv.place].n)); begin(0);
  }
  const party = { n: 2, names: ['', '', '', ''], skins: ['red', 'blue', 'green', 'yellow'], place: 'desk', bands: 3 };
  function startParty() {
    S.mode = 'party'; S.skill = 0; S.last = startParty;
    const pl = Array.from({ length: party.n }, (_, i) => ({ name: party.names[i].trim() || T.player.map((w, l) => w + ' ' + (l ? i + 1 : '১২৩৪'[i])), cpu: false, skin: party.skins[i], start: party.bands }));
    arrange(party.place, partyThings(party.place), partyPatches(party.place), pl); show(''); begin(Math.floor(Math.random() * party.n));
  }
  const partyThings = (k) => ({ desk: [['eraser', 0, 0, 25], ['sharpener', 0.35, -0.4, 0]], floor: [['bag', 0, 0, 0], ['leg', -0.45, -0.45, 0], ['leg', 0.45, 0.45, 0]], yard: [['brick', 0, -0.3, 10], ['pebble', 0.3, 0.3, 0], ['pebble', -0.3, 0.35, 0]] })[k];
  const partyPatches = (k) => ({ desk: [], floor: [['water', -0.3, 0.3, 110, 60]], yard: [['water', 0.3, -0.2, 120, 70], ['mud', -0.35, -0.1, 100, 70]] })[k];
  function begin(who) { S.turn = who; $('bar').hidden = false; $('hint').hidden = false; turnStart(); }

  function turnStart() {
    S.aim = null; S.path = null; S.glasses = false; S.mover = null;
    const p = cur(); S.phase = p.cpu ? 'think' : 'aim'; S.think = p.cpu ? { t: 0 } : null;
    hud();
  }
  function nextTurn() { const n = S.pl.length; do S.turn = (S.turn + 1) % n; while (S.pl[S.turn].elim); turnStart(); }

  function shoot(a) {
    const b = bandOf(S.turn); if (!b) return;
    P.flick(b, a.dir, a.p); sfx.flick(a.p); if (!cur().cpu) S.flicks++; S.totalFlicks++;
    S.mover = b; S.roll = { x0: b.x, y0: b.y, hits: 0, water: false, mud: false, emit: 0 };
    if (S.glasses) { save.items.glasses--; store(); }
    S.aim = null; S.path = null; S.phase = 'roll'; S.wait = 0; hud();
  }

  /* টোকার সময়ের ঘটনা */
  const ev = {
    hit(j, x, y, wall) {
      const k = Math.min(1, j / 800); sfx.hit(k, wall); S.roll.hits++;
      if (k > 0.3 && !calm) S.shake = Math.max(S.shake, k * 6);
      for (let i = 0; i < 3 + k * 6; i++) addPart({ kind: 'dot', x, y, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.5) * 300, s: 2.5, c: '#fff6d8', t0: 0.35 });
    },
    out(b) {
      S.falls.push({ b, t: 0, vx: b.vx * 0.6, vy: b.vy * 0.6 }); sfx.fall();
      const p = S.pl[b.who]; p.lost++;
      if (!p.cpu) { save.st.drops++; if (save.st.drops >= 5) unlock('butter'); store(); }
      say(S.mode === 'level' && b.who === 0 ? tr('fellYou') : tr('fell', nm(p.name)));
      S.bursts.push({ ...burstAt(b.x, b.y), text: tr('miss'), t: 0, s: 34 });
    },
    patch(q) {
      if (q.kind === 'water' && !S.roll.water) { S.roll.water = true; sfx.splash(); for (let i = 0; i < 14; i++) addPart({ kind: 'dot', x: S.mover.x, y: S.mover.y, z: 0, vz: 60 + Math.random() * 80, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220, s: 3, c: 'rgba(200,235,255,.9)', t0: 0.6 }); if (!cur().cpu) unlock('splash'); }
      if (q.kind === 'mud' && !S.roll.mud) { S.roll.mud = true; sfx.squelch(); }
    },
  };
  const burstAt = (x, y) => { const [sx, sy] = A.proj(x, y); return { sx, sy: sy - 30 }; };
  function addPart(q) { q.t = q.t0; if (S.parts.length < 400) S.parts.push(q); }

  /* রাবার থামার পরে: কে কার উপর পড়ল, কে আউট, খেলা শেষ কি না */
  function resolve() {
    const m = S.mover, me = S.pl[S.turn];
    const caps = m && !m.out ? P.under(S.bands, m) : [];
    if (caps.length) {
      caps.forEach((c) => { c.gone = true; me.pile++; me.won++; S.pl[c.who].lost++; S.flyers.push({ b: c, t: 0, to: S.turn }); });
      sfx.capture(caps.length);
      S.bursts.push({ ...burstAt(m.x, m.y), text: tr(caps.length >= 3 ? 'pop3' : caps.length === 2 ? 'pop2' : 'pop'), t: 0, s: 52 + caps.length * 8 });
      for (let i = 0; i < 26; i++) addPart({ kind: 'confetti', x: m.x, y: m.y, z: 10, vz: 120 + Math.random() * 160, vx: (Math.random() - 0.5) * 380, vy: (Math.random() - 0.5) * 380, s: 5, c: ['#ff5a5f', '#ffd54f', '#47d16b', '#3fa7ff', '#c77dff'][i % 5], t0: 0.9 });
      S.rings.push({ x: m.x, y: m.y, t: 0 }); if (!calm) S.shake = Math.max(S.shake, 8); if (navigator.vibrate) navigator.vibrate(25);
      say(S.mode === 'level' && S.turn === 0 ? tr('gotYou') : tr('got', nm(me.name)));
      if (!me.cpu) {
        unlock('firstCap'); if (caps.length >= 2) unlock('double'); if (S.roll.hits > 0) unlock('bank');
        if (Math.hypot(m.x - S.roll.x0, m.y - S.roll.y0) > 460) unlock('long');
        save.st.caps += caps.length; if (save.st.caps >= 50) unlock('collector'); store();
      }
    }
    S.bands = S.bands.filter((b) => !b.gone && !b.out);
    S.pl.forEach((p, i) => {
      if (p.elim || bandOf(i)) return;
      if (p.pile > 0) { p.pile--; spawn(i, true); } else { p.elim = true; setTimeout(() => say(tr('outP', nm(p.name))), caps.length ? 900 : 700); }
    });
    hud();
    const alive = alivePl();
    if (S.mode === 'level') { if (S.pl[0].elim) return finish(false); if (alive.length <= 1) return finish(true); }
    else if (alive.length <= 1 || S.totalFlicks >= PARTY_CAP * S.pl.length) return finish(true);
    nextTurn();
  }

  function finish(won) {
    S.phase = 'over'; hud(); $('hint').hidden = true; $('tools').hidden = true;
    setTimeout(() => (S.mode === 'party' ? partyOver() : levelOver(won)), 900);
  }
  function levelOver(won) {
    const i = S.level, me = S.pl[0];
    if (!won) { sfx.lose(); return show(`<h2>${tr('lose')}</h2><p>${tr('loseP')}</p><div class="row">${btn('again', 'again', 'go')}${btn('levels', 'levels')}</div>`); }
    const foeBands = D.LEVELS[i].foes.reduce((a, b) => a + b, 0), before = beaten(), had = save.stars[i] || 0;
    const st = S.flicks <= foeBands + 1 ? 3 : S.flicks <= foeBands * 2 + 3 ? 2 : 1, left = total(me, 0);
    const score = 300 + me.won * 120 + left * 60 + st * 100 + (i + 1) * 25;
    save.stars[i] = Math.max(had, st);
    const coins = me.won * 3 + (had ? 5 : 15) + Math.max(0, st - had) * 5; earn(coins);
    addScore(myName(), score, 'L' + (i + 1));
    if (window.KiduLand) KiduLand.reportScore(score, { level: i + 1 });
    unlock('firstWin'); if (st === 3) unlock('perfect'); if (me.lost === 0) unlock('untouched');
    for (const pk of Object.keys(D.PLACES)) { const ids = D.LEVELS.map((l, j) => (l.place === pk ? j : -1)).filter((j) => j >= 0); if (ids.every((j) => save.stars[j])) unlock(pk); }
    store(); sfx.win(); setTimeout(sfx.coin, 600);
    show(`<h2>${tr('win')}</h2><p class="stars" aria-label="${st}/3">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></p>
      <div class="result"><div><small>${tr('score')}</small><b>${num(score)}</b></div><div><small>${tr('coins')}</small><b class="coin">${tr('coinsGot', num(coins))}</b></div></div>
      <p>${tr('flicks', num(S.flicks))}${i === D.LEVELS.length - 1 && before < D.LEVELS.length ? '<br><b>' + tr('all') + '</b>' : ''}</p>
      <div class="row">${i < D.LEVELS.length - 1 ? btn('next', 'next', 'go') : ''}${btn('again', 'again')}${btn('levels', 'levels')}</div>`);
  }
  function partyOver() {
    const rank = S.pl.map((p, i) => ({ p, i, n: total(p, i) })).sort((a, b) => b.n - a.n || b.p.won - a.p.won), w = rank[0].p;
    const capped = alivePl().length > 1, score = 200 + w.won * 100 + rank[0].n * 50;
    addScore(nm(w.name), score, 'P'); earn(S.pl.reduce((a, p) => a + p.won, 0) + 5);
    if (S.pl.length === 4) unlock('party');
    sfx.win();
    show(`<h2>🏆 ${esc(tr('champ', nm(w.name)))}</h2>${capped ? `<p>${tr('capHit')}</p>` : ''}
      <ol class="ranks">${rank.map((r) => `<li style="--c:${A.TEAM[r.i]}"><span>${esc(nm(r.p.name))}</span><b>${num(r.n)} ◯</b><small>+${num(r.p.won)}</small></li>`).join('')}</ol>
      <div class="row">${btn('again', 'again', 'go')}${btn('menu', 'home')}</div>`);
  }
  function addScore(n, s, m) { save.board.push({ n: String(n).slice(0, 14), s, m, d: Date.now() }); save.board.sort((a, b) => b.s - a.s); save.board = save.board.slice(0, 30); store(); }

  /* ---------------------------------------------------------------- প্রতি মুহূর্ত */
  let acc = 0;
  const TRAIL_C = { chalk: () => 'rgba(255,255,255,.8)', fire: () => ['#ffdd55', '#ff8a2a', '#ff4a1c'][Math.floor(Math.random() * 3)], pixels: () => `hsl(${Math.floor(Math.random() * 6) * 60} 90% 60%)`, stars: () => '#ffe56b', bubbles: () => '#fff' };
  function update(dt) {
    for (const q of S.parts) { q.t -= dt; q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt; if (q.vz !== undefined) { q.z = (q.z || 0) + q.vz * dt; q.vz -= 520 * dt; if (q.z < 0) { q.z = 0; q.vz *= -0.3; } } if (q.rise) q.z = (q.z || 0) + q.rise * dt; q.vx *= 0.95; q.vy *= 0.95; }
    S.parts = S.parts.filter((q) => q.t > 0);
    for (const f of S.falls) { f.t += dt; f.b.x += f.vx * dt; f.b.y += f.vy * dt; f.b.a += dt * 6; }
    S.falls = S.falls.filter((f) => f.t < 1.2);
    for (const f of S.flyers) f.t += dt; S.flyers = S.flyers.filter((f) => f.t < 0.8);
    for (const r of S.rings) r.t += dt; S.rings = S.rings.filter((r) => r.t < 0.4);
    for (const b of S.bursts) b.t += dt; S.bursts = S.bursts.filter((b) => b.t < 1.1);
    for (const b of S.bands) { if (b.pop < 1) b.pop = Math.min(1, b.pop + dt * 4); if (b.z > 0) b.z = Math.max(0, b.z - dt * 5); }
    S.shake = Math.max(0, S.shake - dt * 30);

    if (S.phase === 'think') {
      const q = S.think; q.t += dt;
      if (!q.shot && q.t > 0.25) q.shot = P.cpuShot(S.w, S.bands, bandOf(S.turn), S.skill, Math.random);
      if (q.shot && q.t > 0.8) { q.t = 0; S.phase = 'cpu'; }
    } else if (S.phase === 'cpu') { // কম্পিউটারও মানুষের মতো টেনে ছাড়ে
      const q = S.think; q.t += dt; const e = Math.min(1, q.t / 0.7); S.aim = { dir: q.shot.dir + (1 - e) * 0.3, p: q.shot.p * e }; if (q.t > 0.9) shoot(q.shot);
    } else if (S.phase === 'roll') {
      const m = S.mover;
      acc += dt; while (acc >= P.DT) { acc -= P.DT; P.step(S.w, m, ev); }
      const tr2 = cur().cpu ? 'none' : save.trail;
      if (tr2 !== 'none' && P.moving(m) && (S.roll.emit -= dt) <= 0) {
        S.roll.emit = tr2 === 'pixels' ? 0.03 : 0.022;
        const kind = { chalk: 'dot', fire: 'fire', pixels: 'pixel', stars: 'star', bubbles: 'bubble' }[tr2];
        addPart({ kind, x: m.x + (Math.random() - 0.5) * 20, y: m.y + (Math.random() - 0.5) * 20, z: 2, rise: tr2 === 'fire' || tr2 === 'bubbles' ? 30 : 0, vx: -m.vx * 0.05, vy: -m.vy * 0.05, s: tr2 === 'chalk' ? 4 : tr2 === 'pixels' ? 6 : tr2 === 'fire' ? 8 : 5, c: TRAIL_C[tr2](), t0: tr2 === 'chalk' ? 0.7 : 0.55 });
      }
      if (!P.moving(m)) { S.wait += dt; if (S.wait > (m.out ? 0.9 : 0.3)) resolve(); }
    } else acc = 0;
  }

  function render(now) {
    const sx = (Math.random() - 0.5) * S.shake, sy = (Math.random() - 0.5) * S.shake;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, sx * V.d, sy * V.d); g.setTransform(V.d, 0, 0, V.d, sx, sy);
    if (!S.w) return;
    const cam = A.cam, items = [];
    for (const t of S.w.things) items.push({ y: A.footY(t), f: () => A.thing(g, t) });
    for (const f of S.falls) { const a = Math.max(0, 1 - f.t / 1.1); items.push({ y: -1e4, f: () => { g.save(); g.globalAlpha = a; const [x, y] = A.proj(f.b.x, f.b.y); g.translate(x, y + f.t * f.t * 260); g.scale(1 - f.t * 0.35, 1 - f.t * 0.35); g.translate(-x, -y); A.band(g, f.b, D.SKINS[S.pl[f.b.who].skin], A.TEAM[f.b.who], now); g.restore(); } }); }
    const me = bandOf(S.turn), aiming = S.phase === 'aim' || S.phase === 'think' || S.phase === 'cpu';
    for (const b of S.bands) {
      const [x, y] = A.proj(b.x, b.y);
      items.push({ y: y + b.r * cam.k * cam.T, f: () => {
        if (b === me && aiming) { g.strokeStyle = '#fff'; g.globalAlpha = 0.45 + 0.4 * Math.sin(now / 200); g.lineWidth = 3; g.setLineDash([6, 6]); g.lineDashOffset = -now / 40; g.beginPath(); g.ellipse(x, y, b.r * cam.k * 1.6, b.r * cam.k * cam.T * 1.6, 0, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
        if (b.pop < 1) { g.save(); const s = 0.3 + 0.7 * b.pop + Math.sin(b.pop * Math.PI) * 0.25; g.translate(x, y); g.scale(s, s); g.translate(-x, -y); }
        A.band(g, b, D.SKINS[S.pl[b.who].skin], A.TEAM[b.who], now, b === me && S.aim ? pullOf(b, S.aim) : null);
        if (b.pop < 1) g.restore();
      } });
    }
    items.sort((a, b) => a.y - b.y).forEach((it) => it.f());
    for (const f of S.flyers) { // জেতা রাবার উড়ে যায়
      const e = Math.min(1, f.t / 0.8), [x, y] = A.proj(f.b.x, f.b.y); g.save(); g.globalAlpha = 1 - e; g.translate(x, y - e * 90); g.scale(1 - e * 0.6, 1 - e * 0.6); g.rotate(e * 6); g.translate(-x, -y);
      A.band(g, f.b, D.SKINS[S.pl[f.b.who].skin], A.TEAM[f.to], now); g.restore();
    }
    for (const r of S.rings) { const [x, y] = A.proj(r.x, r.y), rr = (30 + r.t * 260) * cam.k; g.strokeStyle = `rgba(255,255,255,${0.9 - r.t * 2.2})`; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, rr, rr * cam.T, 0, 0, TAU); g.stroke(); }
    A.particles(g, S.parts);
    if (S.path) A.path(g, S.path, 'rgba(255,255,255,.85)');
    if (S.aim && me) aimArrow(me, S.aim);
    if (S.phase !== 'roll' && S.phase !== 'idle') for (const b of S.bands) { const p = S.pl[b.who], [x, y] = A.proj(b.x, b.y); if (S.aim && b === me) continue; A.tag(g, x, y - b.r * cam.k * cam.T - 22, nm(p.name) + ' · ' + num(total(p, b.who)), A.TEAM_D[b.who], true); }
    for (const b of S.bursts) A.burst(g, b.sx, b.sy - b.t * 30, b.s, b.text, b.t);
  }
  function pullOf(b, a) {
    const [cx, cy] = A.proj(b.x, b.y), [ex, ey] = A.proj(b.x - Math.cos(a.dir) * 60 * a.p, b.y - Math.sin(a.dir) * 60 * a.p), dx = ex - cx, dy = ey - cy, l = Math.hypot(dx, dy) || 1;
    return { ux: dx / l, uy: dy / l, dx, dy };
  }
  function aimArrow(b, a) {
    const cam = A.cam, len = 50 + a.p * 230, [x0, y0] = A.proj(b.x, b.y), [x1, y1] = A.proj(b.x + Math.cos(a.dir) * len, b.y + Math.sin(a.dir) * len);
    const hot = `hsl(${120 - a.p * 120} 90% 55%)`, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, s = 9 * cam.k + 4;
    // পিক্সেল-ধাঁচের তীর
    g.fillStyle = 'rgba(20,16,30,.8)'; for (let d = b.r * cam.k + 6; d < l - s; d += 11) g.fillRect(Math.round(x0 + ux * d) - 4, Math.round(y0 + uy * d) - 4, 8, 8);
    g.fillStyle = hot; for (let d = b.r * cam.k + 6; d < l - s; d += 11) g.fillRect(Math.round(x0 + ux * d) - 2.5, Math.round(y0 + uy * d) - 2.5, 5, 5);
    g.beginPath(); g.moveTo(x1 + ux * s, y1 + uy * s); g.lineTo(x1 - uy * s, y1 + ux * s); g.lineTo(x1 + uy * s, y1 - ux * s); g.closePath(); g.lineWidth = 4; g.strokeStyle = 'rgba(20,16,30,.85)'; g.stroke(); g.fillStyle = hot; g.fill();
    const m = $('meter'); m.hidden = false; m.firstElementChild.style.width = Math.round(a.p * 100) + '%'; m.firstElementChild.style.background = hot;
  }

  let prev = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now; if (!S.paused) update(dt);
    if (!S.aim) $('meter').hidden = true;
    render(now); requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------- টোকা দেওয়া */
  let drag = null, lastTick = 0;
  const pullPx = () => Math.max(90, Math.min(170, Math.min(V.w, V.h) * 0.3));
  cv.addEventListener('pointerdown', (e) => {
    S0.ctx(); if (S.phase !== 'aim' || S.paused || drag) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* কৃত্রিম ইভেন্ট */ }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || S.phase !== 'aim') return;
    const px = drag.x - e.clientX, py = drag.y - e.clientY, l = Math.hypot(px, py);
    if (l < 14) { S.aim = null; S.path = null; return; }
    const [vx, vy] = A.unvec(px, py); setAim(Math.atan2(vy, vx), P.clamp((l - 10) / pullPx(), 0.05, 1));
  });
  function setAim(dir, p) {
    const was = S.aim ? S.aim.p : 0; S.aim = { dir, p };
    const now = performance.now(); if (Math.abs(p - was) > 0.08 && now - lastTick > 70) { lastTick = now; sfx.stretch(p); }
    if (S.glasses) S.path = P.simulate(S.w, bandOf(S.turn), dir, p, true).path;
  }
  const drop = (e, fire) => { if (!drag || e.pointerId !== drag.id) return; drag = null; const a = S.aim; S.aim = null; S.path = null; if (fire && a && S.phase === 'aim' && !S.paused) shoot(a); };
  cv.addEventListener('pointerup', (e) => drop(e, true));
  cv.addEventListener('pointercancel', (e) => drop(e, false));

  addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.key === 'Escape' && S.phase !== 'idle' && S.phase !== 'over') return S.paused ? resume() : pause();
    if (S.phase !== 'aim' || S.paused || drag) return;
    const k = e.code; if (!{ ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, Space: 1, Enter: 1 }[k]) return; e.preventDefault(); S0.ctx();
    if (!S.aim) { const b = bandOf(S.turn), f = S.bands.filter((q) => q.who !== S.turn).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]; setAim(f ? Math.atan2(f.y - b.y, f.x - b.x) : 0, 0.4); if (k === 'Space' || k === 'Enter') return; }
    const a = S.aim, dir = a.dir + (k === 'ArrowLeft' ? -0.04 : k === 'ArrowRight' ? 0.04 : 0), p = P.clamp(a.p + (k === 'ArrowUp' ? 0.03 : k === 'ArrowDown' ? -0.03 : 0), 0.05, 1);
    if (k === 'Space' || k === 'Enter') { const s = S.aim; S.aim = null; S.path = null; return shoot(s); }
    setAim(dir, p);
  });

  /* ---------------------------------------------------------------- লেখা আর মেনু */
  let toastT;
  function say(s) { const t = $('toast'); t.textContent = s; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1400); }
  function hud() {
    $('chips').innerHTML = S.pl.map((p, i) => `<div class="chip${i === S.turn && S.phase !== 'over' ? ' on' : ''}${p.elim ? ' out' : ''}" style="--c:${A.TEAM[i]}"><span>${esc(nm(p.name))}</span><b>${num(total(p, i))}</b></div>`).join('');
    $('coins').textContent = num(save.coins);
    const h = $('hint'), p = cur(), human = S.phase === 'aim';
    h.textContent = S.phase === 'think' || S.phase === 'cpu' ? tr('thinking', nm(p.name)) : !human ? '' : S.totalFlicks < 2 ? tr(matchMedia('(pointer: coarse)').matches ? 'hintTouch' : 'hintKeys') : S.mode === 'level' ? tr('yourTurn') : tr('turnOf', nm(p.name));
    const tools = $('tools'); tools.hidden = !human;
    tools.innerHTML = `<button type="button" class="tool${S.glasses ? ' on' : ''}" data-t="glasses" aria-label="${nm(D.ITEMS.glasses.n)}">${D.ITEMS.glasses.icon}<b>${num(save.items.glasses)}</b></button>`
      + (S.mode === 'level' ? `<button type="button" class="tool" data-t="spare" aria-label="${nm(D.ITEMS.spare.n)}" ${S.spareUsed ? 'disabled' : ''}>${D.ITEMS.spare.icon}<b>${num(save.items.spare)}</b></button>` : '');
    $('menuBtn').setAttribute('aria-label', tr('menu'));
  }
  $('tools').addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]'); if (!b || S.phase !== 'aim') return; const t = b.dataset.t;
    if (t === 'glasses') { if (S.glasses) return; if (save.items.glasses <= 0) { sfx.nope(); return say(tr('noItem')); } S.glasses = true; sfx.ui(); say(tr('glassesOn')); }
    if (t === 'spare') { if (S.spareUsed) return say(tr('spareOnce')); if (save.items.spare <= 0) { sfx.nope(); return say(tr('noItem')); } save.items.spare--; store(); S.spareUsed = true; cur().pile++; sfx.plop(); say(tr('spareOn')); }
    hud();
  });

  const btn = (k, act, cls, txt, i) => `<button type="button" class="btn ${cls || ''}" data-a="${act}"${i !== undefined ? ` data-i="${i}"` : ''}>${txt || tr(k)}</button>`;
  function show(html) {
    screenEl.innerHTML = html ? `<div class="page">${html}</div>` : ''; screenEl.scrollTop = 0; $('coins').textContent = num(save.coins); document.documentElement.lang = save.lang ? 'en' : 'bn';
    screenEl.querySelectorAll('canvas[data-skin]').forEach((c) => A.icon(c, D.SKINS[c.dataset.skin], c.dataset.team));
    const f = screenEl.querySelector('.go'); if (f && !matchMedia('(pointer: coarse)').matches) f.focus({ preventScroll: true });
  }
  const sound = () => btn('', 'mute', 'sm', `${save.mute ? '🔇' : '🔊'} ${tr('sound')}: ${tr(save.mute ? 'off' : 'on')}`);
  const coinPill = () => `<span class="pill">🪙 ${num(save.coins)}</span>`;
  const idle = (place) => {
    S.phase = 'idle'; $('bar').hidden = $('hint').hidden = $('tools').hidden = true;
    if (!S.backdrop) { arrange('desk', [['eraser', 0.2, 0.15, 20], ['box', -0.1, -0.5, 4]], [], [0, 1, 2].map((i) => ({ name: '', cpu: true, skin: ['red', 'rainbow', 'neon'][i], start: 1 }))); S.backdrop = true; }
  };
  let shopTab = 'skins', boardTab = 'L';
  const pages = {
    home() {
      idle(); const got = Object.keys(save.ach).length;
      show(`<div class="logo"><h1>${tr('title')}</h1><p class="sub">${tr('sub')}</p></div><p>${tr('intro')}</p>
        <div class="row">${btn('vsCpu', 'levels', 'go')}${btn('vsFriend', 'party', 'go alt')}</div>
        <div class="grid3">${btn('shop', 'shop', '', '🛒 ' + tr('shop'))}${btn('trophies', 'trophies', '', `🏅 ${tr('trophies')} <small>${num(got)}/${num(D.ACH.length)}</small>`)}${btn('board', 'board', '', '📋 ' + tr('board'))}</div>
        <label class="field">${tr('yourName')}<input id="nameIn" maxlength="14" value="${esc(save.name)}" placeholder="${T.you[save.lang]}" autocomplete="off"></label>
        <div class="row">${coinPill()}${btn('how', 'how', 'sm')}${sound()}${btn('lang', 'lang', 'sm')}</div>`);
      $('nameIn').addEventListener('input', (e) => { save.name = e.target.value.slice(0, 14); store(); });
    },
    how() { show(`<h2>${tr('how')}</h2><ul>${HOW.map((h) => `<li>${nm(h)}</li>`).join('')}</ul><div class="row">${btn('back', 'home', 'go')}</div>`); },
    levels() {
      idle(); const n = beaten();
      const groups = Object.keys(D.PLACES).map((pk) => `<h3>${nm(D.PLACES[pk].n)}</h3><div class="levels">${D.LEVELS.map((l, i) => (l.place !== pk ? '' : `<button type="button" class="lv${i === n ? ' next' : ''}" data-a="lv" data-i="${i}" ${i > n ? 'disabled' : ''} aria-label="${tr('level', '')} ${num(i + 1)}">${num(i + 1)}<small>${save.stars[i] ? '★'.repeat(save.stars[i]) : i > n ? '🔒' : '&nbsp;'}</small></button>`)).join('')}</div>`).join('');
      show(`<h2>${tr('choose')}</h2>${groups}
        <div class="mine"><canvas data-skin="${save.skin}"></canvas><span>${nm(D.SKINS[save.skin].n)}</span>${btn('shop', 'shop', 'sm', '🛒 ' + tr('shop'))}</div>
        <div class="row">${n < D.LEVELS.length ? btn('start', 'play', 'go') : ''}${btn('back', 'home')}</div>`);
    },
    party() {
      const skins = save.own.skins;
      show(`<h2>${tr('players')}</h2><div class="row">${[2, 3, 4].map((n) => `<button type="button" class="btn sm${party.n === n ? ' on' : ''}" data-a="count" data-i="${n}">${num(n)}</button>`).join('')}</div>
        ${Array.from({ length: party.n }, (_, i) => `<div class="who" style="--c:${A.TEAM[i]}"><input data-name="${i}" maxlength="12" value="${esc(party.names[i])}" placeholder="${tr('player')} ${num(i + 1)}" autocomplete="off"><button type="button" class="btn sm" data-a="prev" data-i="${i}" aria-label="◀">◀</button><canvas data-skin="${skins.includes(party.skins[i]) ? party.skins[i] : 'red'}" data-team="${A.TEAM[i]}"></canvas><button type="button" class="btn sm" data-a="nxt" data-i="${i}" aria-label="▶">▶</button></div>`).join('')}
        <h3>${tr('bandsEach')}</h3><div class="row">${[3, 4, 5].map((n) => `<button type="button" class="btn sm${party.bands === n ? ' on' : ''}" data-a="pb" data-i="${n}">${num(n)}</button>`).join('')}</div>
        <h3>${tr('place')}</h3><div class="row">${Object.entries(D.PLACES).map(([k, t]) => `<button type="button" class="btn sm${party.place === k ? ' on' : ''}" data-a="place" data-i="${k}">${nm(t.n)}</button>`).join('')}</div>
        <div class="row">${btn('start', 'party-new', 'go')}${btn('back', 'home')}</div>`);
      screenEl.querySelectorAll('input[data-name]').forEach((el) => el.addEventListener('input', () => { party.names[+el.dataset.name] = el.value; }));
    },
    shop() {
      const tabs = [['skins', 'bands'], ['trails', 'trails'], ['sounds', 'sounds'], ['items', 'items']];
      const src = { skins: D.SKINS, trails: D.TRAILS, sounds: D.SOUNDS, items: D.ITEMS }[shopTab], eq = { skins: save.skin, trails: save.trail, sounds: save.sound }[shopTab];
      const TR_ICON = { none: '🚫', chalk: '☁️', bubbles: '🫧', stars: '✨', pixels: '👾', fire: '🔥' };
      const card = (id, it) => {
        const owned = shopTab !== 'items' && save.own[shopTab].includes(id), pic = shopTab === 'skins' ? `<canvas data-skin="${id}"></canvas>` : `<span class="emo">${shopTab === 'trails' ? TR_ICON[id] : shopTab === 'sounds' ? '🔊' : it.icon}</span>`;
        const act = shopTab === 'items' ? `${btn('', 'buy', 'sm go', `${tr('buy')} 🪙${num(it.price)}`, id)}<small>${tr('have', num(save.items[id]))}</small>`
          : owned ? (eq === id ? `<span class="tagok">✔ ${tr('using')}</span>` : btn('use', 'equip', 'sm', '', id)) : btn('', 'buy', 'sm go', `${tr('buy')} 🪙${num(it.price)}`, id);
        return `<div class="card${eq === id ? ' on' : ''}">${pic}<div><b>${nm(it.n)}</b>${it.d ? `<small>${nm(it.d)}</small>` : ''}<div class="acts">${act}${shopTab === 'sounds' ? btn('', 'hear', 'sm', '▶ ' + tr('test'), id) : ''}</div></div></div>`;
      };
      show(`<div class="head"><h2>🛒 ${tr('shop')}</h2>${coinPill()}</div><div class="tabs">${tabs.map(([k, l]) => `<button type="button" class="tab${shopTab === k ? ' on' : ''}" data-a="stab" data-i="${k}">${tr(l)}</button>`).join('')}</div>
        <div class="cards">${Object.entries(src).map(([id, it]) => card(id, it)).join('')}</div><div class="row">${btn('back', 'back', 'go')}</div>`);
    },
    trophies() {
      const got = Object.keys(save.ach).length;
      show(`<div class="head"><h2>🏅 ${tr('trophies')}</h2><span class="pill">${tr('achOf', num(got))} / ${num(D.ACH.length)}</span></div>
        <div class="achs">${D.ACH.map(([id, ic, n, d]) => `<div class="ach${save.ach[id] ? ' got' : ''}"><span>${save.ach[id] ? ic : '🔒'}</span><div><b>${nm(n)}</b><small>${nm(d)}</small></div></div>`).join('')}</div>
        <div class="row">${btn('back', 'home', 'go')}</div>`);
    },
    board() {
      const rows = save.board.filter((r) => (boardTab === 'L' ? r.m !== 'P' : r.m === 'P')).slice(0, 10), best = window.KiduLand && KiduLand.getBest();
      show(`<h2>📋 ${tr('board')}</h2><div class="tabs">${[['L', 'tabLv'], ['P', 'tabParty']].map(([k, l]) => `<button type="button" class="tab${boardTab === k ? ' on' : ''}" data-a="btab" data-i="${k}">${tr(l)}</button>`).join('')}</div>
        ${rows.length ? `<ol class="board">${rows.map((r, i) => `<li><i>${num(i + 1)}</i><span>${esc(r.n)}</span><small>${r.m === 'P' ? '👥' : tr('level', '') + ' ' + num(r.m.slice(1))}</small><b>${num(r.s)}</b></li>`).join('')}</ol>` : `<p>${tr('boardEmpty')}</p>`}
        <p class="note">${tr('local')}${best && best.bestScore ? '<br>⭐ ' + tr('siteBest', num(best.bestScore)) : ''}</p>
        <div class="row">${btn('back', 'home', 'go')}</div>`);
    },
  };
  let shopFrom = 'home';
  function pause() { S.paused = true; drag = null; S.aim = null; S.path = null; show(`<h2>${tr('paused')}</h2><div class="row">${btn('go', 'resume', 'go')}${btn('restart', 'again')}${btn('menu', 'home')}</div><div class="row">${sound()}</div>`); }
  function resume() { S.paused = false; show(''); }
  const cycleSkin = (i, d) => { const s = save.own.skins, j = s.indexOf(party.skins[i]); party.skins[i] = s[(j + d + s.length) % s.length]; pages.party(); };
  const acts = {
    home: pages.home, how: pages.how, levels: pages.levels, party: pages.party, trophies: pages.trophies, board: pages.board, resume,
    shop: () => { shopFrom = screenEl.querySelector('.levels') ? 'levels' : 'home'; pages.shop(); }, back: () => pages[shopFrom](),
    again: () => S.last(), next: () => startLevel(S.level + 1), play: () => startLevel(Math.min(beaten(), D.LEVELS.length - 1)), lv: (i) => startLevel(+i),
    mute: () => { save.mute = !save.mute; S0.setMuted(save.mute); store(); S.paused ? pause() : pages.home(); }, lang: () => { save.lang = save.lang ? 0 : 1; store(); pages.home(); },
    count: (n) => { party.n = +n; pages.party(); }, place: (k) => { party.place = k; pages.party(); }, pb: (n) => { party.bands = +n; pages.party(); },
    prev: (i) => cycleSkin(+i, -1), nxt: (i) => cycleSkin(+i, 1), 'party-new': startParty,
    stab: (k) => { shopTab = k; pages.shop(); }, btab: (k) => { boardTab = k; pages.board(); },
    buy: (id) => {
      const src = { skins: D.SKINS, trails: D.TRAILS, sounds: D.SOUNDS, items: D.ITEMS }[shopTab], it = src[id];
      if (save.coins < it.price) { sfx.nope(); return say(tr('poor')); }
      save.coins -= it.price; if (shopTab === 'items') save.items[id]++; else { save.own[shopTab].push(id); equip(id); }
      unlock('shopper'); store(); sfx.coin(); say(tr('bought')); const y = screenEl.scrollTop; pages.shop(); screenEl.scrollTop = y;
    },
    equip: (id) => { equip(id); store(); const y = screenEl.scrollTop; pages.shop(); screenEl.scrollTop = y; },
    hear: (id) => S0.preview(id),
  };
  function equip(id) { if (shopTab === 'skins') save.skin = id; if (shopTab === 'trails') save.trail = id; if (shopTab === 'sounds') { save.sound = id; S0.setPack(id); } }
  screenEl.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { S0.ctx(); if (b.dataset.a !== 'hear') sfx.ui(); acts[b.dataset.a](b.dataset.i); } });
  $('menuBtn').addEventListener('click', () => { if (S.phase !== 'over' && S.phase !== 'idle' && !S.paused) pause(); });
  addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.phase !== 'idle' && S.phase !== 'over' && !S.paused) pause(); });
  try { if (window.self !== window.top) document.body.classList.add('framed'); } catch (e) { document.body.classList.add('framed'); }
  if (window.KiduLand) KiduLand.onBest(() => { if (screenEl.querySelector('.board, .note')) pages.board(); });

  layout(); pages.home(); requestAnimationFrame(frame);
  if (/[?&]debug/.test(location.search)) window.__RBW = { S, save, update, startLevel, startParty, shoot, resolve, acts, pages, P, D, A, unlock, bandOf };
})();
