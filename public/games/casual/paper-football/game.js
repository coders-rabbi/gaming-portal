/* কাগজের ফুটবল — Phaser 3 + Matter.js: টোকা, পালা, গোল, কম্পিউটার, টুর্নামেন্ট আর মেনু */
(() => {
  'use strict';
  const D = window.Data, A = window.Art, SND = window.Sound, sfx = SND.sfx, F = D.F, M = Phaser.Physics.Matter.Matter;
  const $ = (id) => document.getElementById(id);
  const screenEl = $('screen');
  const TAU = Math.PI * 2, STEP = 1000 / 60, HW = F.TW / 2, HH = F.TH / 2, GH = F.GW / 2;
  const COLORS = ['#ff5a5f', '#3fa7ff'];

  /* ---------------------------------------------------------------- ভাষা */
  const T = {
    title: ['কাগজের ফুটবল', 'Paper Football'], sub: ['Paper Football', 'কাগজের ফুটবল'],
    intro: ['কাগজ ভাঁজ করে বানানো ত্রিভুজ বল, বেঞ্চের উপর আঙুলের টোকা! বন্ধুর আঙুলের গোলপোস্টের মাঝ দিয়ে বল পাঠাও।', 'Fold a paper triangle and flick it across the school desk! Send it between your friend’s finger goalposts.'],
    vsCpu: ['কম্পিউটারের সাথে', 'vs Computer'], duo: ['দুইজন মিলে', '2 Players'], cup: ['টুর্নামেন্ট', 'Tournament'], locker: ['সাজঘর', 'Locker room'], how: ['কীভাবে খেলে', 'How to play'],
    sound: ['শব্দ', 'Sound'], on: ['চালু', 'on'], off: ['বন্ধ', 'off'], lang: ['English', 'বাংলা'], back: ['পেছনে', 'Back'], start: ['খেলা শুরু', 'Kick off'], menu: ['মেনু', 'Menu'], again: ['আবার খেলো', 'Play again'],
    level: ['কঠিনতা', 'Difficulty'], target: ['কত গোলে জয়', 'Goals to win'], keeperOpt: ['গোলকিপার', 'Goalkeepers'], itemsOpt: ['টেবিলে জিনিস', 'Desk items'], yes: ['আছে', 'On'], no: ['নেই', 'Off'],
    p1: ['খেলোয়াড় ১', 'Player 1'], p2: ['খেলোয়াড় ২', 'Player 2'], you: ['তুমি', 'You'], cpuName: ['কম্পিউটার', 'Computer'], yourTeam: ['তোমার দল', 'Your team'],
    kick: ['{n}-এর কিক-অফ', '{n} kicks off'], turnOf: ['{n}-এর টোকা', '{n} to flick'], yourTurn: ['তোমার টোকা', 'Your flick'], thinking: ['{n} নিশানা করছে…', '{n} is aiming…'],
    out: ['আউট! বল পেল {n}', 'Out! {n} gets the ball'], swap: ['৩ টোকা শেষ — বল পেল {n}', '3 flicks used — {n} gets the ball'], saved: ['দারুণ সেভ!', 'Great save!'], post: ['পোস্টে লেগেছে!', 'Off the post!'],
    goal: ['গোল!', 'GOAL!'], ownGoal: ['আত্মঘাতী গোল!', 'Own goal!'], scored: ['{n}', '{n}'],
    winYou: ['তুমি জিতেছ!', 'You win!'], loseYou: ['এবার হলো না', 'Not this time'], wins: ['{n} জিতেছে!', '{n} wins!'], firstTo: ['{n} গোলে জয়', 'First to {n}'],
    hintTouch: ['যেকোনো জায়গায় আঙুল রেখে পেছনে টানো, ছাড়লেই টোকা। প্রতিবার ৩টা টোকা পাবে।', 'Put a finger anywhere, pull back and let go to flick. You get 3 flicks each time.'],
    hintKeys: ['মাউস চেপে পেছনে টেনে ছাড়ো। কীবোর্ড: ← → দিক, ↑ ↓ জোর, Space টোকা', 'Drag back and release. Keys: ← → aim, ↑ ↓ power, Space flick'],
    power: ['জোর', 'Power'], paused: ['খেলা থেমে আছে', 'Paused'], go: ['চালিয়ে যাও', 'Resume'], restart: ['আবার শুরু', 'Restart'],
    bracket: ['টুর্নামেন্টের ছক', 'Tournament bracket'], play: ['{n} খেলো', 'Play the {n}'], newCup: ['নতুন টুর্নামেন্ট', 'New tournament'], champ: ['চ্যাম্পিয়ন', 'Champion'],
    cupOut: ['টুর্নামেন্ট থেকে বাদ পড়েছ। আবার চেষ্টা করো!', 'Knocked out. Try again!'], cupWin: ['তোমরা স্কুল চ্যাম্পিয়ন! 🏆', 'You are the school champions! 🏆'], nextRound: ['পরের রাউন্ডে উঠেছ!', 'Through to the next round!'], cupBtn: ['ছকে ফেরো', 'Back to bracket'],
    paper: ['কাগজের বল', 'Paper ball'], desk: ['টেবিল', 'Desk'], stadium: ['চারপাশ', 'Stadium'], use: ['বেছে নাও', 'Use'], using: ['✔ বাছাই করা', '✔ Selected'],
    needGoals: ['মোট {n} গোল করলে খুলবে', 'Score {n} goals in total'], needWins: ['{n}টা ম্যাচ জিতলে খুলবে', 'Win {n} matches'], needCup: ['টুর্নামেন্ট জিতলে খুলবে', 'Win the tournament'], newUnlock: ['নতুন খুলেছে: {n}!', 'Unlocked: {n}!'],
    name: ['নাম', 'Name'], finalScore: ['ফল', 'Score'],
  };
  const HOW = [
    ['দুইজন টেবিলের দুই মাথায়। নিজের পালায় কাগজের বলে টোকা দাও, অন্যের গোলের দিকে।', 'Two players at opposite ends of the desk. On your turn, flick the paper ball towards the other goal.'],
    ['যেকোনো জায়গা থেকে আঙুল বা মাউস পেছনে টানো, ছাড়লে বল উল্টো দিকে যাবে। যত টানবে তত জোর।', 'Pull back from anywhere with a finger or mouse; let go and the ball flies the other way. Pull further for more power.'],
    ['বল প্রতিপক্ষের দুই আঙুলের পোস্টের মাঝ দিয়ে বেরোলে গোল!', 'Send the ball between the opponent’s finger posts for a goal!'],
    ['প্রতিবার বল পেলে ৩টা টোকা। গোল না হলে বল যেখানে থামবে সেখান থেকে প্রতিপক্ষ খেলবে।', 'You get 3 flicks each time you have the ball. No goal? The other player plays it from where it stopped.'],
    ['বল টেবিলের বাইরে গেলে প্রতিপক্ষের পালা। রাবারের গোলকিপার আর টেবিলের জিনিস এড়িয়ে খেলো।', 'If the ball leaves the desk, it is the other player’s turn. Watch out for the eraser goalkeeper and things on the desk.'],
    ['যে আগে ঠিক করা গোল করবে সে জিতবে। গোল আর জয় দিয়ে নতুন কাগজ, টেবিল আর মাঠ খোলো।', 'First to the target score wins. Goals and wins unlock new paper, desks and stadiums.'],
  ];

  /* ---------------------------------------------------------------- সেভ */
  const KEY = 'kiduland-paper-football';
  const save = { lang: 0, mute: false, skin: 'notebook', desk: 'wood', stadium: 'classroom', level: 'easy', target: 3, keeper: true, items: true, names: ['', ''],
    st: { goals: 0, wins: 0, matches: 0, cups: 0 }, seen: [], cup: null };
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in s) if (k in save) save[k] = s[k]; } catch (e) { /* সেভ পড়া গেল না */ }
  save.st = Object.assign({ goals: 0, wins: 0, matches: 0, cups: 0 }, save.st); if (!Array.isArray(save.seen)) save.seen = []; if (!Array.isArray(save.names)) save.names = ['', ''];
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* প্রাইভেট মোড */ } };
  const num = (n) => (save.lang ? String(n) : String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]));
  const tr = (k, n) => T[k][save.lang].replace('{n}', n);
  const nm = (x) => (Array.isArray(x) ? x[save.lang] : x);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const isOpen = (it) => !it.need || (it.need[0] === 'goals' ? save.st.goals : it.need[0] === 'wins' ? save.st.wins : save.st.cups) >= it.need[1];
  const needText = (it) => tr(it.need[0] === 'goals' ? 'needGoals' : it.need[0] === 'wins' ? 'needWins' : 'needCup', num(it.need[1]));
  if (!isOpen(D.SKINS[save.skin] || {})) save.skin = 'notebook';
  if (!D.DESKS[save.desk] || !isOpen(D.DESKS[save.desk])) save.desk = 'wood';
  if (!D.STADIUMS[save.stadium] || !isOpen(D.STADIUMS[save.stadium])) save.stadium = 'classroom';
  SND.setMuted(save.mute);
  function checkUnlocks() {
    for (const [group, src] of [['skin', D.SKINS], ['desk', D.DESKS], ['stadium', D.STADIUMS]]) for (const k in src) {
      const id = group + ':' + k; if (src[k].need && isOpen(src[k]) && !save.seen.includes(id)) { save.seen.push(id); setTimeout(() => { sfx.unlock(); say(tr('newUnlock', nm(src[k].n))); }, 1600); }
    }
    store();
  }

  /* ---------------------------------------------------------------- খেলার অবস্থা */
  // phase: idle · aim · think · cpu · roll · goal · out · over
  const S = { phase: 'idle', mode: 'quick', pl: [], score: [0, 0], target: 3, poss: 0, flicks: F.FLICKS, t: 0, timers: [], aim: null, still: 0, keeperW: 0.0018, keepers: true, layout: [], paused: false, think: null, flickNo: 0 };
  const sign = (i) => (i === 0 ? 1 : -1); // খেলোয়াড় ০ ডান দিকের গোলে মারে
  const later = (ms, fn) => S.timers.push({ at: S.t + ms, fn });
  const keeperY = (i, t) => (F.GW / 2 - F.KH / 2 + 4) * Math.sin(t * S.keeperW + (i ? 1.9 : 0));
  const keeperX = (i) => (i === 0 ? -1 : 1) * (HW - 26); // খেলোয়াড় ০-এর কিপার বাঁ গোলে

  /* ---------------------------------------------------------------- Phaser দৃশ্য */
  let scene = null;
  const W = {}; // মাঠের সব জিনিস: ball, shadow, keepers, bodies…

  class Main extends Phaser.Scene {
    constructor() { super('main'); }
    create() {
      scene = this; this.matter.world.disableGravity();
      const tx = this.textures; tx.addCanvas('dot', A.dot());
      this.confetti = this.add.particles(0, 0, 'dot', { speed: { min: 180, max: 620 }, angle: { min: 0, max: 360 }, lifespan: 1500, scale: { start: 1.3, end: 0.5 }, rotate: { min: 0, max: 360 }, alpha: { start: 1, end: 0 },
        tint: [0xff5a5f, 0xffd54f, 0x47d16b, 0x3fa7ff, 0xc77dff, 0xffffff], emitting: false }).setDepth(20);
      this.gAim = this.add.graphics().setDepth(15); this.gFinger = this.add.graphics().setDepth(16);
      this.matter.world.on('collisionstart', (ev) => {
        if (!W.ball) return;
        for (const p of ev.pairs) {
          const o = p.bodyA === W.ball ? p.bodyB : p.bodyB === W.ball ? p.bodyA : null; if (!o) continue;
          const v = Math.hypot(W.ball.velocity.x, W.ball.velocity.y); if (v < 1) continue; const k = Math.min(1, v / 18);
          if (o.label === 'post') { sfx.post(); if (S.phase === 'roll') say(tr('post')); }
          else if (o.label === 'keeper') { sfx.keeper(); if (S.phase === 'roll' && v > 4) say(tr('saved')); this.cameras.main.shake(120, 0.004); }
          else sfx.tok(k);
        }
      });
      this.input.on('pointerdown', down); this.input.on('pointermove', move); this.input.on('pointerup', up); this.input.on('pointerupoutside', up);
      this.scale.on('resize', layout);
      buildArena(); layout(); pages.home();
      if (/[?&]debug/.test(location.search)) window.__PF = { S, W, save, scene: this, run: (sec) => { for (let i = 0; i < (sec * 1000) / STEP; i++) stepOnce(); }, startMatch, pages, acts, shoot, cpuPick, turn, simulate, place };
    }
    update(time, delta) { tick(Math.min(delta, 50)); }
  }

  /* মাঠ বানানো: চারপাশ, টেবিল, গোল (আঙুল), কিপার, জিনিস, বল */
  function buildArena() {
    const sc = scene, mw = sc.matter.world, tx = sc.textures;
    (W.objs || []).forEach((o) => o.destroy()); (W.bodies || []).forEach((b) => mw.remove(b));
    W.objs = []; W.bodies = []; W.items = [];
    const add = (o) => { W.objs.push(o); return o; }, body = (b) => { W.bodies.push(b); return b; };
    const swap = (key, cv) => { if (tx.exists(key)) tx.remove(key); tx.addCanvas(key, cv); };
    const BW = 3000, BH = 2400;
    swap('stadium', A.stadium(save.stadium, BW, BH, F)); swap('desk', A.desk(save.desk, F)); swap('ball', A.ball(save.skin, F.R));
    sc.cameras.main.setBackgroundColor(A.BG[save.stadium]);
    add(sc.add.image(0, 0, 'stadium').setDepth(0));
    const sh = add(sc.add.graphics().setDepth(1)); sh.fillStyle(0x000000, 0.35); sh.fillRoundedRect(-HW - A.RIM + 14, -HH - A.RIM + 18, F.TW + A.RIM * 2, F.TH + A.RIM * 2, 18);
    add(sc.add.image(0, 0, 'desk').setDepth(2));
    const colors = S.pl.length ? S.pl.map((p) => p.color) : COLORS;
    // গোল: দুই হাতের আঙুল পোস্ট, পেছনে জাল
    for (const s of [-1, 1]) {
      const owner = s < 0 ? 0 : 1, x0 = s * HW, g = add(sc.add.graphics().setDepth(3)), gh = add(sc.add.graphics().setDepth(12));
      g.fillStyle(0xffffff, 0.12); g.fillRect(Math.min(x0, x0 + s * F.NET), -GH, F.NET, F.GW); g.lineStyle(2, 0xffffff, 0.55);
      for (let i = 0; i <= F.NET; i += 12) g.lineBetween(x0 + s * i, -GH, x0 + s * i, GH);
      for (let y = -GH; y <= GH; y += 12) g.lineBetween(x0, y, x0 + s * F.NET, y);
      const col = Phaser.Display.Color.HexStringToColor(colors[owner]).color, skin = 0xf1c27d, skinD = 0xc99660;
      for (const e of [-1, 1]) {
        const py = e * GH, palmX = x0 + s * 62, palmY = e * (GH + 34);
        gh.fillStyle(0x000000, 0.25); gh.fillRoundedRect(Math.min(palmX, palmX + s * 260) + 8, palmY - 34 + 10, 260, 68, 30);
        gh.fillStyle(col, 1); gh.fillRoundedRect(Math.min(palmX + s * 40, palmX + s * 280), palmY - 34, 240, 68, 26); gh.lineStyle(3, 0x1b1530, 1); gh.strokeRoundedRect(Math.min(palmX + s * 40, palmX + s * 280), palmY - 34, 240, 68, 26);
        gh.fillStyle(skin, 1); gh.fillCircle(palmX, palmY, 38); gh.strokeCircle(palmX, palmY, 38);
        gh.fillStyle(skin, 1); gh.lineStyle(3, 0x1b1530, 1);
        const fx = (x0 + palmX) / 2, fy = (py + palmY) / 2, len = Math.hypot(palmX - x0, palmY - py) + 16, ang = Math.atan2(py - palmY, x0 - palmX);
        const pts = [[-len / 2, -11], [len / 2, -11], [len / 2, 11], [-len / 2, 11]].map(([u, v]) => [fx + u * Math.cos(ang) - v * Math.sin(ang), fy + u * Math.sin(ang) + v * Math.cos(ang)]);
        gh.fillPoints(pts.map(([x, y]) => ({ x, y })), true); gh.strokePoints(pts.map(([x, y]) => ({ x, y })), true);
        gh.fillCircle(x0, py, F.POST + 2); gh.strokeCircle(x0, py, F.POST + 2); gh.fillStyle(0xffe4e1, 1); gh.fillCircle(x0 + s * -2, py, 6);
        gh.fillStyle(skinD, 1); for (let k = 0; k < 3; k++) gh.fillCircle(palmX - s * 14 + k * s * 10, palmY + e * 30, 9);
        body(sc.matter.add.circle(x0, py, F.POST, { isStatic: true, label: 'post', restitution: 0.7 }));
      }
      body(sc.matter.add.rectangle(x0 + s * (F.NET + 6), 0, 12, F.GW + 40, { isStatic: true, label: 'net', restitution: 0.1 }));
      for (const e of [-1, 1]) body(sc.matter.add.rectangle(x0 + s * (F.NET / 2), e * (GH + 12), F.NET, 10, { isStatic: true, label: 'net', restitution: 0.2 }));
    }
    // টেবিলের জিনিস (উল্টো দিকে একই জিনিস, তাই সমান সমান)
    for (const [type, x, y, a] of S.layout.flatMap((q) => [q, [q[0], -q[1], -q[2], q[3]]])) {
      const it = D.ITEMS[type], key = 'item-' + type; if (!tx.exists(key)) tx.addCanvas(key, A.item(type, D));
      const b = it.shape === 'circle' ? sc.matter.add.circle(x, y, it.r, { isStatic: true, label: 'item' }) : sc.matter.add.rectangle(x, y, it.w, it.h, { isStatic: true, label: 'item', angle: a });
      body(b); W.items.push({ type, x, y, a });
      add(sc.add.image(x + 6, y + 8, key).setRotation(a).setTint(0x000000).setAlpha(0.3).setDepth(4)); add(sc.add.image(x, y, key).setRotation(a).setDepth(5));
    }
    // গোলকিপার
    W.keepers = []; W.keeperImgs = [];
    if (S.keepers) for (const i of [0, 1]) {
      const key = 'keeper' + i; swap(key, A.keeper(colors[i], F));
      const b = body(sc.matter.add.rectangle(keeperX(i), keeperY(i, S.t), F.KW, F.KH, { isStatic: true, label: 'keeper', restitution: 0.6, chamfer: { radius: 8 } }));
      W.keepers.push(b); W.keeperImgs.push(add(sc.add.image(b.position.x, b.position.y, key).setDepth(6).setFlipX(i === 1)));
    }
    // বল
    const [bw] = A.ballSize(F.R), fa = D.DESKS[save.desk].fa;
    W.ball = body(sc.matter.add.polygon(0, 0, 3, F.R, { label: 'ball', frictionAir: fa, restitution: 0.5, friction: 0.01, frictionStatic: 0, density: 0.002 }));
    const ox = (4 + F.R) / bw;
    W.shadow = add(sc.add.image(0, 0, 'ball').setOrigin(ox, 0.5).setTint(0x000000).setAlpha(0.3).setDepth(7));
    W.sprite = add(sc.add.image(0, 0, 'ball').setOrigin(ox, 0.5).setDepth(8));
    W.lift = 0;
    buildSim();
    sync();
  }

  /* কম্পিউটারের আগাম হিসাবের জন্য আলাদা ছোট Matter ইঞ্জিন */
  function buildSim() {
    const e = M.Engine.create(); e.gravity.x = 0; e.gravity.y = 0; e.gravity.scale = 0;
    const list = [];
    for (const s of [-1, 1]) {
      const x0 = s * HW; for (const k of [-1, 1]) list.push(M.Bodies.circle(x0, k * GH, F.POST, { isStatic: true, restitution: 0.7 }));
      list.push(M.Bodies.rectangle(x0 + s * (F.NET + 6), 0, 12, F.GW + 40, { isStatic: true, restitution: 0.1 }));
      for (const k of [-1, 1]) list.push(M.Bodies.rectangle(x0 + s * (F.NET / 2), k * (GH + 12), F.NET, 10, { isStatic: true, restitution: 0.2 }));
    }
    for (const it of W.items) { const d = D.ITEMS[it.type]; list.push(d.shape === 'circle' ? M.Bodies.circle(it.x, it.y, d.r, { isStatic: true }) : M.Bodies.rectangle(it.x, it.y, d.w, d.h, { isStatic: true, angle: it.a })); }
    const keepers = S.keepers ? [0, 1].map((i) => M.Bodies.rectangle(keeperX(i), 0, F.KW, F.KH, { isStatic: true, restitution: 0.6, chamfer: { radius: 8 } })) : [];
    const ball = M.Bodies.polygon(0, 0, 3, F.R, { frictionAir: D.DESKS[save.desk].fa, restitution: 0.5, friction: 0.01, frictionStatic: 0, density: 0.002 });
    M.Composite.add(e.world, list.concat(keepers, [ball]));
    W.sim = { e, ball, keepers };
  }
  function simulate(x, y, ang, dir, p, t0) {
    const s = W.sim, b = s.ball, v = 3 + p * (F.VMAX - 3);
    M.Body.setPosition(b, { x, y }); M.Body.setAngle(b, ang); M.Body.setVelocity(b, { x: Math.cos(dir) * v, y: Math.sin(dir) * v }); M.Body.setAngularVelocity(b, 0);
    let t = t0, still = 0;
    for (let k = 0; k < 420; k++) {
      t += STEP; s.keepers.forEach((kb, i) => M.Body.setPosition(kb, { x: keeperX(i), y: keeperY(i, t) }));
      M.Engine.update(s.e, STEP);
      const q = b.position;
      if (Math.abs(q.x) > HW) return { res: Math.abs(q.y) < GH ? 'goal' : 'out', side: Math.sign(q.x), x: q.x, y: q.y, k };
      if (Math.abs(q.y) > HH) return { res: 'out', x: q.x, y: q.y, k };
      if (Math.hypot(b.velocity.x, b.velocity.y) < 0.06) { if (++still > 6) return { res: 'stop', x: q.x, y: q.y, k }; } else still = 0;
    }
    return { res: 'stop', x: b.position.x, y: b.position.y, k: 420 };
  }

  /* ---------------------------------------------------------------- ক্যামেরা */
  function layout() {
    if (!scene) return;
    const cam = scene.cameras.main, w = scene.scale.width, h = scene.scale.height, top = 74, bot = 58, ah = Math.max(160, h - top - bot);
    cam.setSize(w, h);
    const up = h > w * 1.05, FX = F.TW + 2 * (F.NET + 170), FY = F.TH + 2 * (A.RIM + 64);
    const z = up ? Math.min(w / FY, ah / FX) : Math.min(w / FX, ah / FY);
    cam.setRotation(up ? -Math.PI / 2 : 0); cam.setZoom(z);
    const dy = (top - bot) / 2 / z; // উপরের স্কোরবোর্ডের জায়গা রেখে মাঝখানে
    cam.centerOn(up ? dy : 0, up ? 0 : -dy);
    S.up = up;
  }

  /* ---------------------------------------------------------------- সময় */
  let acc = 0;
  function tick(dt) {
    if (S.paused || !W.ball) { sync(); return; }
    acc += dt; let n = 0; while (acc >= STEP && n++ < 4) { acc -= STEP; stepOnce(); } if (n >= 4) acc = 0;
    sync();
  }
  function stepOnce() {
    S.t += STEP;
    if (W.keepers.length) W.keepers.forEach((kb, i) => M.Body.setPosition(kb, { x: keeperX(i), y: keeperY(i, S.t) }));
    scene.matter.world.step(STEP);
    const ready = S.timers.filter((q) => q.at <= S.t); S.timers = S.timers.filter((q) => q.at > S.t); ready.forEach((q) => q.fn());
    const b = W.ball, v = Math.hypot(b.velocity.x, b.velocity.y);
    if (S.phase === 'roll') {
      sfx.slide(v);
      const q = b.position;
      if (Math.abs(q.x) > HW) return Math.abs(q.y) < GH ? goal(q.x > 0 ? 0 : 1) : out();
      if (Math.abs(q.y) > HH) return out();
      if (v < 0.06 && Math.abs(b.angularVelocity) < 0.004) { if (++S.still > 12) stopped(); } else S.still = 0;
    } else if (S.phase === 'think') cpuThink();
    else if (S.phase === 'cpu') { const q = S.think; q.k++; const e = Math.min(1, q.k / 45); S.aim = { dir: q.shot.dir + (1 - e) * 0.35, p: q.shot.p * e }; if (q.k >= 54) shoot(q.shot, true); }
    if (S.phase !== 'roll') sfx.slide(0);
    if (W.lift > 0) W.lift = Math.max(0, W.lift - STEP / 320);
  }
  function sync() {
    if (!W.ball) return;
    const b = W.ball, l = W.lift, sc = 1 + l * 0.25;
    W.sprite.setPosition(b.position.x, b.position.y).setRotation(b.angle).setScale(sc);
    W.shadow.setPosition(b.position.x + 5 + l * 16, b.position.y + 7 + l * 20).setRotation(b.angle).setScale(sc * 0.98);
    W.keepers.forEach((kb, i) => W.keeperImgs[i].setPosition(kb.position.x, kb.position.y));
    drawAim();
  }

  /* ---------------------------------------------------------------- নিয়ম */
  function startMatch(cfg) {
    S.mode = cfg.mode; S.pl = cfg.pl; S.target = cfg.target; S.score = [0, 0]; S.keepers = cfg.keeper; S.keeperW = cfg.keeperW; S.skill = cfg.skill || 0; S.cfg = cfg;
    S.layout = cfg.items ? D.LAYOUTS[1 + Math.floor(Math.random() * (D.LAYOUTS.length - 1))] : [];
    S.timers = []; S.paused = false; S.flickNo = 0;
    buildArena(); show(''); $('hud').hidden = false; $('hint').hidden = false;
    kickoff(Math.random() < 0.5 ? 0 : 1);
  }
  function place(x, y, ang) { const b = W.ball; M.Body.setVelocity(b, { x: 0, y: 0 }); M.Body.setAngularVelocity(b, 0); M.Body.setPosition(b, { x, y }); M.Body.setAngle(b, ang); W.sprite.setAlpha(1); W.shadow.setAlpha(0.3); }
  function kickoff(i) { place(-sign(i) * 220, 0, sign(i) > 0 ? Math.PI : 0); give(i, tr('kick', nm(S.pl[i].name))); }
  function give(i, msg) { S.poss = i; S.flicks = F.FLICKS; if (msg) say(msg); turn(); }
  function turn() {
    S.aim = null; S.still = 0; const p = S.pl[S.poss];
    S.phase = p.cpu ? 'think' : 'aim'; S.think = p.cpu ? { k: 0, t0: S.t + 105 * STEP, tries: cpuCandidates(), best: null, val: -1e9 } : null; // ৫১ ধাপ ভাবা + ৫৪ ধাপ টানা, তারপর টোকা
    hud();
  }
  function shoot(a, cpu) {
    const b = W.ball, v = 3 + a.p * (F.VMAX - 3);
    M.Body.setVelocity(b, { x: Math.cos(a.dir) * v, y: Math.sin(a.dir) * v }); M.Body.setAngularVelocity(b, cpu ? 0 : (Math.random() - 0.5) * 0.06 * a.p);
    W.lift = 1; sfx.flick(a.p); S.flickNo++;
    fingerFlick(a); S.aim = null; S.phase = 'roll'; S.still = 0; S.flicks--; hud();
  }
  function stopped() {
    M.Body.setVelocity(W.ball, { x: 0, y: 0 }); M.Body.setAngularVelocity(W.ball, 0);
    if (S.flicks <= 0) { const o = 1 - S.poss; return give(o, tr('swap', nm(S.pl[o].name))); }
    turn();
  }
  function out() {
    S.phase = 'out'; sfx.whistle(1); sfx.aww(); const b = W.ball, q = b.position, o = 1 - S.poss;
    M.Body.setVelocity(b, { x: b.velocity.x * 0.3, y: b.velocity.y * 0.3 });
    scene.tweens.add({ targets: [W.sprite, W.shadow], alpha: 0, duration: 450 });
    const endLine = Math.abs(q.x) > HW, x = endLine ? Math.sign(q.x) * (HW - 110) : Phaser.Math.Clamp(q.x, -HW + 90, HW - 90), y = endLine ? Phaser.Math.Clamp(q.y, -HH + 80, HH - 80) * 0.6 : Math.sign(q.y) * (HH - 70);
    hud(); say(tr('out', nm(S.pl[o].name)));
    later(1100, () => { place(x, y, b.angle); give(o); });
  }
  function goal(scorer) {
    S.phase = 'goal'; S.score[scorer]++; const own = scorer !== S.poss, p = S.pl[scorer];
    if (!p.cpu) { save.st.goals++; store(); }
    sfx.whistle(2); sfx.roar(2.4); setTimeout(sfx.horn, 300);
    const cam = scene.cameras.main; cam.flash(220, 255, 255, 255); cam.shake(380, 0.01);
    const gx = (scorer === 0 ? 1 : -1) * (HW + 20); scene.confetti.explode(110, gx, 0); later(350, () => scene.confetti.explode(70, gx * 0.7, 0));
    const el = $('goal'); el.innerHTML = `<b>${tr(own ? 'ownGoal' : 'goal')}</b><span style="--c:${p.color}">${esc(nm(p.name))}</span>`; el.className = 'show'; setTimeout(() => (el.className = ''), 2100);
    if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
    hud(true); checkUnlocks();
    later(2500, () => { scene.tweens.add({ targets: [W.sprite, W.shadow], alpha: 0, duration: 200 }); });
    later(2800, () => (S.score[scorer] >= S.target ? over(scorer) : kickoff(1 - scorer)));
  }
  function over(w) {
    S.phase = 'over'; hud(); $('hint').hidden = true; sfx.slide(0);
    const humanWon = !S.pl[w].cpu, vsCpu = S.mode !== 'duo';
    if (vsCpu) { save.st.matches++; if (humanWon) save.st.wins++; } else save.st.matches++;
    const line = `<p class="final"><span style="--c:${S.pl[0].color}">${esc(nm(S.pl[0].name))}</span><b>${num(S.score[0])} – ${num(S.score[1])}</b><span style="--c:${S.pl[1].color}">${esc(nm(S.pl[1].name))}</span></p>`;
    if (vsCpu && humanWon && window.KiduLand) {
      const lvl = S.mode === 'cup' ? save.cup.round + 1 : { easy: 1, medium: 2, hard: 3 }[S.cfg.levelKey];
      KiduLand.reportScore(300 + S.score[0] * 100 + (S.score[0] - S.score[1]) * 50 + lvl * 150, { level: lvl });
    }
    if (S.mode === 'cup') return cupAfter(humanWon, line);
    store(); checkUnlocks();
    if (vsCpu) { humanWon ? sfx.win() : sfx.lose(); return show(`<h2>${tr(humanWon ? 'winYou' : 'loseYou')}</h2>${line}<div class="row">${btn('again', 'again', 'go')}${btn('menu', 'home')}</div>`); }
    sfx.win(); show(`<h2>🏆 ${esc(tr('wins', nm(S.pl[w].name)))}</h2>${line}<div class="row">${btn('again', 'again', 'go')}${btn('menu', 'home')}</div>`);
  }

  /* ---------------------------------------------------------------- কম্পিউটার */
  // সম্ভাব্য টোকাগুলো: সরাসরি গোলে, আর একটু এগিয়ে রাখার মতো
  function cpuCandidates() {
    const b = W.ball.position, s = sign(S.poss), list = [];
    for (let i = 0; i < 26; i++) { const ty = (Math.random() * 2 - 1) * (GH - 22), dir = Math.atan2(ty - b.y, s * (HW + 30) - b.x); list.push({ dir, p: 0.35 + Math.random() * 0.65 }); }
    for (let i = 0; i < 16; i++) { const dir = Math.atan2(-b.y * 0.6, s * (HW + 30) - b.x) + (Math.random() - 0.5) * 1.1; list.push({ dir, p: 0.15 + Math.random() * 0.55 }); }
    return list;
  }
  function cpuPick(shot) {
    const b = W.ball, s = sign(S.poss), r = simulate(b.position.x, b.position.y, b.angle, shot.dir, shot.p, S.think ? S.think.t0 : S.t);
    if (r.res === 'goal') return r.side === s ? 10000 - r.k : -20000;
    if (r.res === 'out') return -3000;
    return s * r.x * 2 - Math.abs(r.y) * 0.4 - (S.flicks <= 1 ? 0 : Math.abs(r.y) * 0.4);
  }
  function cpuThink() {
    const q = S.think; q.k++;
    const shot = q.tries.pop(); if (shot) { const v = cpuPick(shot) + Math.random() * 20; if (v > q.val) { q.val = v; q.best = shot; } }
    if (!q.tries.length && q.k > 50) {
      const miss = 1 - S.skill, g = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2; // প্রায় স্বাভাবিক বণ্টন, std ≈ 1
      q.shot = { dir: q.best.dir + g() * (0.04 + 0.32 * miss * miss), p: Phaser.Math.Clamp(q.best.p * (1 + g() * (0.05 + 0.25 * miss)), 0.08, 1) };
      q.k = 0; S.phase = 'cpu';
    }
  }

  /* ---------------------------------------------------------------- টোকা দেওয়া */
  let drag = null, lastTick = 0;
  const pullPx = () => Math.max(90, Math.min(180, Math.min(scene.scale.width, scene.scale.height) * 0.3));
  function down(p) {
    SND.ctx(); if (S.phase !== 'aim' || S.paused || drag) return;
    drag = { id: p.id, x: p.x, y: p.y };
  }
  function move(p) {
    if (!drag || p.id !== drag.id || S.phase !== 'aim') return;
    const l = Math.hypot(p.x - drag.x, p.y - drag.y); if (l < 14) { S.aim = null; return; }
    const cam = scene.cameras.main, a = cam.getWorldPoint(drag.x, drag.y), b = cam.getWorldPoint(p.x, p.y);
    setAim(Math.atan2(a.y - b.y, a.x - b.x), Phaser.Math.Clamp((l - 10) / pullPx(), 0.05, 1));
  }
  function up(p) { if (!drag || p.id !== drag.id) return; drag = null; const a = S.aim; S.aim = null; if (a && S.phase === 'aim' && !S.paused) shoot(a); }
  function setAim(dir, p) { const was = S.aim ? S.aim.p : 0; S.aim = { dir, p }; const now = performance.now(); if (Math.abs(p - was) > 0.1 && now - lastTick > 80) { lastTick = now; sfx.ui(); } }
  addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.key === 'Escape' && !['idle', 'over'].includes(S.phase)) return S.paused ? resume() : pause();
    if (S.phase !== 'aim' || S.paused || drag) return;
    const k = e.code; if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter'].includes(k)) return; e.preventDefault(); SND.ctx();
    if (!S.aim) { const b = W.ball.position; setAim(Math.atan2(-b.y, sign(S.poss) * HW - b.x), 0.5); if (k === 'Space' || k === 'Enter') return; }
    const a = S.aim; if (k === 'Space' || k === 'Enter') { S.aim = null; return shoot(a); }
    // পর্দা ঘোরানো থাকলে দিকের বোতাম পর্দার দিক মেনে চলে
    const d = k === 'ArrowLeft' ? -0.04 : k === 'ArrowRight' ? 0.04 : 0, pp = k === 'ArrowUp' ? 0.03 : k === 'ArrowDown' ? -0.03 : 0;
    setAim(a.dir + d, Phaser.Math.Clamp(a.p + pp, 0.05, 1));
  });

  function drawAim() {
    const g = scene.gAim; g.clear(); const a = S.aim, m = $('meter');
    if (!a || !W.ball) { m.hidden = true; return; }
    const b = W.ball.position, c = Math.cos(a.dir), s = Math.sin(a.dir), len = 70 + a.p * 300, hot = Phaser.Display.Color.HSVToRGB((120 - a.p * 120) / 360, 0.85, 0.95).color;
    for (let d = F.R + 12; d < len - 20; d += 16) { g.fillStyle(0x1b1530, 0.85); g.fillRect(b.x + c * d - 6, b.y + s * d - 6, 12, 12); g.fillStyle(hot, 1); g.fillRect(b.x + c * d - 4, b.y + s * d - 4, 8, 8); }
    const ex = b.x + c * len, ey = b.y + s * len, hs = 22;
    g.fillStyle(0x1b1530, 0.9); g.fillTriangle(ex + c * (hs + 4), ey + s * (hs + 4), ex - s * (hs + 4), ey + c * (hs + 4), ex + s * (hs + 4), ey - c * (hs + 4));
    g.fillStyle(hot, 1); g.fillTriangle(ex + c * hs, ey + s * hs, ex - s * hs, ey + c * hs, ex + s * hs, ey - c * hs);
    drawFinger(b.x - c * (F.R + 26 + a.p * 50), b.y - s * (F.R + 26 + a.p * 50), a.dir, 1); m.querySelector("span").textContent = tr("power");
    m.hidden = false; const bar = m.querySelector('b'); bar.style.width = Math.round(a.p * 100) + '%'; bar.style.background = '#' + hot.toString(16).padStart(6, '0');
  }
  // কার্টুন আঙুল: টানলে পেছনে যায়, ছাড়লে সামনে টোকা দিয়ে মিলিয়ে যায়
  function drawFinger(x, y, dir, alpha) {
    const g = scene.gFinger; g.clear(); if (alpha <= 0) return;
    const c = Math.cos(dir), s = Math.sin(dir), L = 120, r = 17, pts = (u0, u1, v) => [[u0, -v], [u1, -v], [u1, v], [u0, v]].map(([u, w]) => ({ x: x + c * u - s * w, y: y + s * u + c * w }));
    g.fillStyle(0x000000, 0.25 * alpha); g.fillPoints(pts(-L, 0, r).map((p) => ({ x: p.x + 8, y: p.y + 10 })), true); g.fillCircle(x + 8, y + 10, r);
    g.fillStyle(0xf1c27d, alpha); g.lineStyle(3, 0x1b1530, alpha); g.fillPoints(pts(-L, 0, r), true); g.strokePoints(pts(-L, 0, r), true); g.fillCircle(x, y, r); g.strokeCircle(x, y, r);
    g.fillStyle(0xffe4e1, alpha); g.fillPoints(pts(-16, 6, 10), true);
    g.lineStyle(2, 0xc99660, alpha); g.lineBetween(x - c * 52 - s * 10, y - s * 52 + c * 10, x - c * 52 + s * 10, y - s * 52 - c * 10);
  }
  function fingerFlick(a) {
    const b = W.ball.position, c = Math.cos(a.dir), s = Math.sin(a.dir), st = { k: 0 };
    scene.tweens.add({ targets: st, k: 1, duration: 260, onUpdate: () => { const d = F.R + 26 + a.p * 50 - st.k * (a.p * 50 + 30); drawFinger(b.x - c * d, b.y - s * d, a.dir, 1 - st.k); }, onComplete: () => scene.gFinger.clear() });
  }

  /* ---------------------------------------------------------------- লেখা, স্কোরবোর্ড, মেনু */
  let toastT;
  function say(s) { const t = $('toast'); t.textContent = s; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1500); }
  function hud(pop) {
    if (!S.pl.length) return;
    const dots = (i) => (S.poss === i && !['goal', 'over'].includes(S.phase) ? `<em>${'●'.repeat(Math.max(0, S.flicks))}${'○'.repeat(F.FLICKS - Math.max(0, S.flicks))}</em>` : '<em></em>');
    $('board').innerHTML = `<div class="side${S.poss === 0 ? ' on' : ''}" style="--c:${S.pl[0].color}"><span>${esc(nm(S.pl[0].name))}</span>${dots(0)}</div>
      <div class="led${pop ? ' pop' : ''}"><b>${num(S.score[0])}</b><i>:</i><b>${num(S.score[1])}</b><small>${tr('firstTo', num(S.target))}</small></div>
      <div class="side r${S.poss === 1 ? ' on' : ''}" style="--c:${S.pl[1].color}"><span>${esc(nm(S.pl[1].name))}</span>${dots(1)}</div>`;
    const p = S.pl[S.poss], h = $('hint');
    h.textContent = S.phase === 'think' || S.phase === 'cpu' ? tr('thinking', nm(p.name)) : S.phase !== 'aim' ? '' : S.flickNo < 2 ? tr(matchMedia('(pointer: coarse)').matches ? 'hintTouch' : 'hintKeys') : S.mode === 'duo' ? tr('turnOf', nm(p.name)) : tr('yourTurn');
    $('menuBtn').setAttribute('aria-label', tr('menu'));
  }
  const btn = (k, act, cls, txt, i) => `<button type="button" class="btn ${cls || ''}" data-a="${act}"${i !== undefined ? ` data-i="${i}"` : ''}>${txt || tr(k)}</button>`;
  const opt = (act, val, cur, label) => `<button type="button" class="btn sm${val === cur ? ' on' : ''}" data-a="${act}" data-i="${val}">${label}</button>`;
  function show(html) {
    screenEl.innerHTML = html ? `<div class="page">${html}</div>` : ''; screenEl.scrollTop = 0; document.documentElement.lang = save.lang ? 'en' : 'bn';
    screenEl.querySelectorAll('canvas[data-skin]').forEach((c) => A.ballIcon(c, c.dataset.skin));
    const f = screenEl.querySelector('.go'); if (f && !matchMedia('(pointer: coarse)').matches) f.focus({ preventScroll: true });
  }
  const sound = () => btn('', 'mute', 'sm', `${save.mute ? '🔇' : '🔊'} ${tr('sound')}: ${tr(save.mute ? 'off' : 'on')}`);
  function idle() {
    S.phase = 'idle'; S.paused = false; S.aim = null; $('hud').hidden = $('hint').hidden = true; $('meter').hidden = true; sfx.slide(0);
    if (S.pl.length || S.layout.length) { S.pl = []; S.layout = []; S.keepers = true; S.keeperW = 0.0016; buildArena(); }
    place(0, 0, -0.4);
  }
  let locker = 'paper';
  const pages = {
    home() {
      idle(); const st = save.st;
      show(`<div class="logo"><h1>${tr('title')}</h1><p class="sub">${tr('sub')}</p></div><p>${tr('intro')}</p>
        <div class="grid2">${btn('vsCpu', 'quick', 'go', '🤖 ' + tr('vsCpu'))}${btn('duo', 'duo', 'go alt', '👫 ' + tr('duo'))}${btn('cup', 'cup', 'go gold', '🏆 ' + tr('cup'))}${btn('locker', 'locker', '', '🎨 ' + tr('locker'))}</div>
        <p class="stats">⚽ ${num(st.goals)} &nbsp; 🏅 ${num(st.wins)} &nbsp; 🏆 ${num(st.cups)}</p>
        <div class="row">${btn('how', 'how', 'sm')}${sound()}${btn('lang', 'lang', 'sm')}</div>`);
    },
    how() { show(`<h2>${tr('how')}</h2><ul>${HOW.map((h) => `<li>${nm(h)}</li>`).join('')}</ul><div class="row">${btn('back', 'home', 'go')}</div>`); },
    quick() {
      show(`<h2>🤖 ${tr('vsCpu')}</h2>
        <h3>${tr('level')}</h3><div class="row">${Object.entries(D.LEVELS).map(([k, l]) => opt('lvl', k, save.level, nm(l.n))).join('')}</div>
        <h3>${tr('target')}</h3><div class="row">${[3, 5, 7].map((n) => opt('tgt', n, save.target, num(n))).join('')}</div>
        ${options()}<div class="row">${btn('start', 'go-quick', 'go')}${btn('back', 'home')}</div>`);
    },
    duo() {
      show(`<h2>👫 ${tr('duo')}</h2>${[0, 1].map((i) => `<label class="field" style="--c:${COLORS[i]}">${tr(i ? 'p2' : 'p1')}<input data-name="${i}" maxlength="12" value="${esc(save.names[i])}" placeholder="${tr(i ? 'p2' : 'p1')}" autocomplete="off"></label>`).join('')}
        <h3>${tr('target')}</h3><div class="row">${[3, 5, 7].map((n) => opt('tgt', n, save.target, num(n))).join('')}</div>
        ${options()}<div class="row">${btn('start', 'go-duo', 'go')}${btn('back', 'home')}</div>`);
      screenEl.querySelectorAll('input[data-name]').forEach((el) => el.addEventListener('input', () => { save.names[+el.dataset.name] = el.value.slice(0, 12); store(); }));
    },
    cup() {
      idle(); if (!save.cup) newCup();
      const c = save.cup, team = (i) => (i === 0 ? { n: save.names[0].trim() || T.yourTeam[save.lang], c: COLORS[0] } : { n: D.TEAMS[i - 1][save.lang], c: D.TEAMS[i - 1][2] });
      const col = (r) => c.rounds[r] || [];
      const cell = (m) => (m ? `<div class="match">${[0, 1].map((k) => { const t = team(m.t[k]); return `<div class="${m.w === m.t[k] ? 'w' : m.w !== undefined ? 'l' : ''}${m.t[k] === 0 ? ' me' : ''}" style="--c:${t.c}"><span>${esc(t.n)}</span><b>${m.s ? num(m.s[k]) : ''}</b></div>`; }).join('')}</div>` : '<div class="match tbd"><div>?</div><div>?</div></div>');
      const champ = c.champion !== undefined ? team(c.champion) : null;
      const cols = [0, 1, 2].map((r) => `<div class="col"><h4>${nm(D.ROUNDS[r].n)}</h4>${Array.from({ length: 4 >> r }, (_, j) => cell(col(r)[j])).join('')}</div>`).join('');
      const live = c.alive && c.champion === undefined;
      show(`<h2>🏆 ${tr('bracket')}</h2><div class="bracket">${cols}<div class="col"><h4>${tr('champ')}</h4><div class="match champ">${champ ? `<div class="w${c.champion === 0 ? ' me' : ''}" style="--c:${champ.c}"><span>🏆 ${esc(champ.n)}</span></div>` : '<div>?</div>'}</div></div></div>
        ${c.champion === 0 ? `<p class="big">${tr('cupWin')}</p>` : !c.alive ? `<p>${tr('cupOut')}</p>` : ''}
        <div class="row">${live ? btn('', 'go-cup', 'go', tr('play', nm(D.ROUNDS[c.round].n))) : btn('newCup', 'new-cup', 'go')}${live ? btn('newCup', 'new-cup', 'sm') : ''}${btn('back', 'home')}</div>`);
    },
    locker() {
      idle(); const tabs = [['paper', D.SKINS, 'skin'], ['desk', D.DESKS, 'desk'], ['stadium', D.STADIUMS, 'stadium']], [, src, field] = tabs.find((t) => t[0] === locker);
      show(`<h2>🎨 ${tr('locker')}</h2><div class="tabs">${tabs.map(([k]) => `<button type="button" class="tab${locker === k ? ' on' : ''}" data-a="ltab" data-i="${k}">${tr(k)}</button>`).join('')}</div>
        <div class="cards">${Object.entries(src).map(([id, it]) => { const ok = isOpen(it), on = save[field] === id;
          return `<div class="card${on ? ' on' : ''}${ok ? '' : ' locked'}">${field === 'skin' ? `<canvas data-skin="${id}"></canvas>` : `<span class="emo">${{ wood: '🪵', green: '🟩', lab: '🧪', board: '⬛', pitch: '🌱', classroom: '🏫', night: '🏟️', village: '🌳', rooftop: '🏠' }[id]}</span>`}
            <div><b>${nm(it.n)}</b>${ok ? (on ? `<small class="ok">${tr('using')}</small>` : btn('use', 'pick', 'sm', '', field + ':' + id)) : `<small>🔒 ${needText(it)}</small>`}</div></div>`; }).join('')}</div>
        <div class="row">${btn('back', 'home', 'go')}</div>`);
    },
  };
  const options = () => `<h3>${tr('keeperOpt')}</h3><div class="row">${opt('kp', 'on', save.keeper ? 'on' : 'off', tr('yes'))}${opt('kp', 'off', save.keeper ? 'on' : 'off', tr('no'))}</div>
    <h3>${tr('itemsOpt')}</h3><div class="row">${opt('it', 'on', save.items ? 'on' : 'off', tr('yes'))}${opt('it', 'off', save.items ? 'on' : 'off', tr('no'))}</div>`;

  function newCup() {
    const o = [1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5), first = [[0, o[0]], [o[1], o[2]], [o[3], o[4]], [o[5], o[6]]].map((t) => ({ t }));
    save.cup = { round: 0, alive: true, rounds: [first] }; store();
  }
  function cupAfter(won, line) {
    const c = save.cup, r = c.round, m = c.rounds[r][0];
    m.w = won ? 0 : m.t[1]; m.s = [S.score[0], S.score[1]];
    // বাকি খেলাগুলোর ফল (কম্পিউটার বনাম কম্পিউটার)
    c.rounds[r].forEach((x, j) => { if (j && x.w === undefined) { const a = 1 + Math.floor(Math.random() * 3), b = Math.floor(Math.random() * a); const k = Math.random() < 0.5 ? 0 : 1; x.w = x.t[k]; x.s = k ? [b, a] : [a, b]; } });
    if (!won) c.alive = false;
    else if (r === 2) { c.champion = 0; save.st.cups++; }
    else { const winners = c.rounds[r].map((x) => x.w), next = []; for (let j = 0; j < winners.length; j += 2) next.push({ t: [winners[j], winners[j + 1]] }); c.rounds.push(next); c.round++; }
    if (won && r < 2) { /* তুমি সব সময় নিজের খেলার প্রথম ঘরে */ }
    store(); checkUnlocks(); won ? sfx.win() : sfx.lose();
    show(`<h2>${won ? (r === 2 ? tr('cupWin') : tr('winYou')) : tr('loseYou')}</h2>${line}<p>${won ? (r === 2 ? '' : tr('nextRound')) : tr('cupOut')}</p><div class="row">${btn('cupBtn', 'cup', 'go')}${btn('menu', 'home')}</div>`);
  }
  function cupTeams() {
    const c = save.cup, m = c.rounds[c.round][0], foe = m.t[1], R = D.ROUNDS[c.round];
    return { mode: 'cup', target: 3, keeper: save.keeper, items: true, keeperW: R.keeper, skill: R.skill,
      pl: [{ name: save.names[0].trim() || T.yourTeam, color: COLORS[0], cpu: false }, { name: [D.TEAMS[foe - 1][0], D.TEAMS[foe - 1][1]], color: D.TEAMS[foe - 1][2], cpu: true }] };
  }
  function pause() { if (['idle', 'over'].includes(S.phase)) return; S.paused = true; drag = null; S.aim = null; sfx.slide(0); show(`<h2>${tr('paused')}</h2><div class="row">${btn('go', 'resume', 'go')}${btn('restart', 'again')}${btn('menu', 'home')}</div><div class="row">${sound()}</div>`); }
  function resume() { S.paused = false; show(''); }
  const acts = {
    home: pages.home, how: pages.how, quick: pages.quick, duo: pages.duo, cup: pages.cup, locker: pages.locker, resume,
    again: () => startMatch(S.mode === 'cup' ? cupTeams() : S.cfg),
    mute: () => { save.mute = !save.mute; SND.setMuted(save.mute); store(); S.paused ? pause() : pages.home(); }, lang: () => { save.lang = save.lang ? 0 : 1; store(); pages.home(); },
    lvl: (k) => { save.level = k; store(); pages.quick(); }, tgt: (n) => { save.target = +n; store(); screenEl.querySelector('[data-a="go-duo"]') ? pages.duo() : pages.quick(); },
    kp: (v) => { save.keeper = v === 'on'; store(); screenEl.querySelector('[data-a="go-duo"]') ? pages.duo() : pages.quick(); }, it: (v) => { save.items = v === 'on'; store(); screenEl.querySelector('[data-a="go-duo"]') ? pages.duo() : pages.quick(); },
    'go-quick': () => { const L = D.LEVELS[save.level]; startMatch({ mode: 'quick', levelKey: save.level, target: save.target, keeper: save.keeper, items: save.items, keeperW: L.keeper, skill: L.skill, pl: [{ name: save.names[0].trim() || T.you, color: COLORS[0], cpu: false }, { name: T.cpuName, color: COLORS[1], cpu: true }] }); },
    'go-duo': () => startMatch({ mode: 'duo', target: save.target, keeper: save.keeper, items: save.items, keeperW: D.LEVELS.medium.keeper, pl: [0, 1].map((i) => ({ name: save.names[i].trim() || T[i ? 'p2' : 'p1'], color: COLORS[i], cpu: false })) }),
    'go-cup': () => startMatch(cupTeams()), 'new-cup': () => { newCup(); pages.cup(); },
    ltab: (k) => { locker = k; pages.locker(); },
    pick: (v) => { const [f, id] = v.split(':'); save[f] = id; store(); buildArena(); place(0, 0, -0.4); const y = screenEl.scrollTop; pages.locker(); screenEl.scrollTop = y; },
  };
  screenEl.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { SND.ctx(); sfx.ui(); acts[b.dataset.a](b.dataset.i); } });
  $('menuBtn').addEventListener('click', () => { if (!S.paused) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !['idle', 'over'].includes(S.phase) && !S.paused) pause(); });
  try { if (window.self !== window.top) document.body.classList.add('framed'); } catch (e) { document.body.classList.add('framed'); }

  new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', backgroundColor: '#5b6270', banner: false,
    scale: { mode: Phaser.Scale.RESIZE, width: innerWidth, height: innerHeight },
    physics: { default: 'matter', matter: { gravity: { x: 0, y: 0 }, autoUpdate: false, enableSleeping: false } },
    render: { antialias: true, roundPixels: false }, input: { activePointers: 2 }, scene: [Main],
  });
})();
