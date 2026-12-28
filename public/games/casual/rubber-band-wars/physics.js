/* রাবার পিছলানোর হিসাব: ঘর্ষণ, জিনিসে ধাক্কা, দেয়াল, কিনারা থেকে পড়া, কে কার উপর পড়ল
   রাবারে রাবারে ধাক্কা লাগে না, একটা আরেকটার উপর দিয়ে চলে যায় — আসল খেলার মতোই */
(function (root) {
  'use strict';
  const DT = 1 / 120, G = 820, DRAG = 0.35, BOUNCE = 0.55, VMIN = 22, VMAX = 1250, CAP = 0.8, R = 28;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (r) => (r() + r() + r() - 1.5) / 1.5; // মোটামুটি বেল-আকৃতির এলোমেলো

  /* এক রাউন্ডের মাঠ সাজায়। u, v (-1..1) → আসল জায়গা */
  function world(place, things, patches, D) {
    const p = Object.assign({}, place), W = p.w / 2, H = p.h / 2;
    return {
      p,
      things: (things || []).map(([type, u, v, deg]) => Object.assign({ type }, D.THINGS[type], { x: u * W, y: v * H, a: ((deg || 0) * Math.PI) / 180 })),
      patches: (patches || []).map(([kind, u, v, rx, ry]) => ({ kind, x: u * W, y: v * H, rx, ry, mu: D.PATCHES[kind].mu })),
    };
  }
  const band = (o) => Object.assign({ x: 0, y: 0, vx: 0, vy: 0, r: R, a: 0, spin: 0, out: false, z: 0 }, o);

  function patchAt(w, x, y) {
    for (const q of w.patches) { const dx = (x - q.x) / q.rx, dy = (y - q.y) / q.ry; if (dx * dx + dy * dy < 1) return q; }
    return null;
  }

  /* জিনিসের গায়ে লাগলে বের করে দেয় আর গতি উল্টায়; ধাক্কার জোর ফেরত দেয় */
  function hitThing(b, t) {
    const rad = b.r * 0.95;
    let nx, ny, pen;
    if (t.shape === 'circle') {
      const dx = b.x - t.x, dy = b.y - t.y, d = Math.hypot(dx, dy); if (d >= rad + t.r) return 0;
      nx = d ? dx / d : 1; ny = d ? dy / d : 0; pen = rad + t.r - d;
    } else {
      const c = Math.cos(t.a), s = Math.sin(t.a), dx = b.x - t.x, dy = b.y - t.y, lx = dx * c + dy * s, ly = -dx * s + dy * c, hw = t.w / 2, hd = t.d / 2;
      const qx = clamp(lx, -hw, hw), qy = clamp(ly, -hd, hd), ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey);
      let mx, my;
      if (d > 0) { if (d >= rad) return 0; mx = ex / d; my = ey / d; pen = rad - d; }
      else { const ox = hw - Math.abs(lx), oy = hd - Math.abs(ly); if (ox < oy) { mx = Math.sign(lx) || 1; my = 0; pen = ox + rad; } else { mx = 0; my = Math.sign(ly) || 1; pen = oy + rad; } }
      nx = mx * c - my * s; ny = mx * s + my * c;
    }
    b.x += nx * pen; b.y += ny * pen;
    const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return 0;
    b.vx -= (1 + BOUNCE) * vn * nx; b.vy -= (1 + BOUNCE) * vn * ny; b.vx *= 0.92; b.vy *= 0.92; b.spin += vn * 0.01;
    return -vn;
  }

  /* এক ধাপ চলা। ev: { hit(j, x, y), out(b), patch(q) } */
  function step(w, b, ev) {
    if (b.out) return;
    const v = Math.hypot(b.vx, b.vy); if (!v) return;
    const q = patchAt(w, b.x, b.y), mu = w.p.mu * (q ? q.mu : 1);
    if (q && ev && ev.patch) ev.patch(q);
    const nv = Math.max(0, v - (G * mu + DRAG * v) * DT);
    if (nv < VMIN && v < VMIN * 2) { b.vx = b.vy = 0; b.spin = 0; return; }
    b.vx *= nv / v; b.vy *= nv / v; b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.spin * DT; b.spin *= 0.995;
    for (const t of w.things) { const j = hitThing(b, t); if (j > 30 && ev && ev.hit) ev.hit(j, b.x, b.y); }
    const W = w.p.w / 2, H = w.p.h / 2;
    if (w.p.edge === 'wall') {
      const rad = b.r; let j = 0;
      if (b.x < -W + rad) { b.x = -W + rad; if (b.vx < 0) { j = -b.vx; b.vx *= -BOUNCE; } }
      if (b.x > W - rad) { b.x = W - rad; if (b.vx > 0) { j = b.vx; b.vx *= -BOUNCE; } }
      if (b.y < -H + rad) { b.y = -H + rad; if (b.vy < 0) { j = -b.vy; b.vy *= -BOUNCE; } }
      if (b.y > H - rad) { b.y = H - rad; if (b.vy > 0) { j = b.vy; b.vy *= -BOUNCE; } }
      if (j > 30 && ev && ev.hit) ev.hit(j, b.x, b.y, true);
    } else if (Math.abs(b.x) > W || Math.abs(b.y) > H) { b.out = true; if (ev && ev.out) ev.out(b); }
  }
  const moving = (b) => !b.out && (b.vx || b.vy);

  function flick(b, dir, p) { const v = 120 + clamp(p, 0, 1) * (VMAX - 120); b.vx = Math.cos(dir) * v; b.vy = Math.sin(dir) * v; b.spin = (Math.random() - 0.5) * 14 * p; b.z = 1; }

  /* রাবারগুলোর মধ্যে কোনটা m-এর নিচে পড়েছে */
  const under = (bands, m) => bands.filter((o) => o !== m && !o.out && o.who !== m.who && Math.hypot(o.x - m.x, o.y - m.y) < (o.r + m.r) * CAP);

  /* একটা টোকা আগে থেকে চালিয়ে দেখে (কম্পিউটার আর নিশানা চশমার জন্য) */
  function simulate(w, b0, dir, p, wantPath) {
    const b = band({ x: b0.x, y: b0.y, r: b0.r, who: b0.who }); flick(b, dir, p);
    const path = wantPath ? [[b.x, b.y]] : null; let hits = 0, t = 0;
    const ev = { hit: () => { hits++; }, out: () => {} };
    while (moving(b) && t < 9) { step(w, b, ev); t += DT; if (path && Math.round(t / DT) % 4 === 0) path.push([b.x, b.y]); }
    if (path) path.push([b.x, b.y]);
    return { b, hits, path, t };
  }

  /* কম্পিউটারের টোকা: অনেকগুলো চেষ্টা চালিয়ে সবচেয়ে ভালোটা, তারপর দক্ষতা অনুযায়ী একটু ভুল */
  function cpuShot(w, bands, me, skill, rand) {
    const foes = bands.filter((o) => !o.out && o.who !== me.who && o !== me);
    const tries = Math.round(24 + skill * 70), W = w.p.w / 2, H = w.p.h / 2;
    let best = null, bestV = -1e9;
    for (let i = 0; i < tries; i++) {
      let dir, p;
      const f = foes[Math.floor(rand() * foes.length)];
      if (f && rand() < 0.75) { dir = Math.atan2(f.y - me.y, f.x - me.x) + rnd(rand) * 0.08; p = 0.15 + rand() * 0.8; }
      else { dir = rand() * Math.PI * 2; p = 0.1 + rand() * 0.75; }
      const r = simulate(w, me, dir, p), e = r.b;
      let v;
      if (e.out) v = -5000;
      else {
        const got = under(bands.map((o) => (o === me ? e : o)), e).length;
        const near = foes.reduce((m, o) => Math.min(m, Math.hypot(o.x - e.x, o.y - e.y)), 1e9);
        v = got * 1000 - Math.abs(near - 190) * 0.7;
        if (w.p.edge === 'fall') { const edge = Math.min(W - Math.abs(e.x), H - Math.abs(e.y)); if (edge < 70) v -= (70 - edge) * 6; }
      }
      v += rand() * 30;
      if (v > bestV) { bestV = v; best = { dir, p }; }
    }
    const miss = 1 - skill;
    return { dir: best.dir + rnd(rand) * (0.34 * miss * miss + 0.1 * miss + 0.012), p: clamp(best.p * (1 + rnd(rand) * (0.3 * miss + 0.02)), 0.08, 1) };
  }

  /* নতুন রাবার রাখার ফাঁকা জায়গা খোঁজে: নিজের ঘরের কাছে, অন্য কিছুর উপর না */
  function freeSpot(w, bands, hx, hy, r) {
    const W = w.p.w / 2 - r - 10, H = w.p.h / 2 - r - 10;
    const ok = (x, y) => Math.abs(x) <= W && Math.abs(y) <= H && !bands.some((o) => !o.out && Math.hypot(o.x - x, o.y - y) < (o.r + r) * 1.25)
      && !w.things.some((t) => { const b = { x, y, r: r * 1.15, vx: 0, vy: 0, spin: 0 }; return hitThing(b, t) > 0 || b.x !== x || b.y !== y; });
    for (let k = 0; k < 60; k++) {
      const a = k * 2.4, d = k * 14, x = clamp(hx + Math.cos(a) * d, -W, W), y = clamp(hy + Math.sin(a) * d, -H, H);
      if (ok(x, y)) return [x, y];
    }
    return [clamp(hx, -W, W), clamp(hy, -H, H)];
  }

  const api = { DT, R, VMAX, clamp, world, band, step, moving, flick, under, simulate, cpuShot, freeSpot, patchAt };
  if (typeof module !== 'undefined') module.exports = api; else root.Phys = api;
})(this);
