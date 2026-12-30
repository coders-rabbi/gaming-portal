/* কলম যুদ্ধ — ফিজিক্স
 * উপর থেকে দেখা টেবিল। প্রতিটা জিনিস একটা ক্যাপসুল (দুই মাথা গোল লাঠি)।
 * ঘর্ষণ কলমের গায়ে ৫ জায়গায় আলাদা হিসাব হয়, তাই ঘুরতে থাকা কলম আসল কলমের মতোই পিছলায়।
 * ব্রাউজার আর node দুই জায়গাতেই চলে (কম্পিউটার খেলোয়াড় এটা দিয়েই মনে মনে চাল পরখ করে)। */
(function (root) {
  'use strict';
  const DT = 1 / 240, G = 1150, EPS = 12, POWER = 1500, SPIN = 0.34;
  const PTS = [-1, -0.5, 0, 0.5, 1];

  function body(o) {
    const L = Math.max(o.L, o.r * 2);
    return Object.assign({ x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, mu: 1, roll: 1, out: false }, o, {
      L, h: L / 2 - o.r, I: (o.m * (L * L + 4 * o.r * o.r)) / 12,
    });
  }
  const clone = (b) => Object.assign({}, b);

  /* টেবিলের কিনারা কত দূরে; বাইরে গেলে ঋণাত্মক */
  function edge(t, x, y) {
    if (t.round) {
      const k = Math.hypot(x / (t.w / 2), y / (t.h / 2));
      return (1 - k) * Math.min(t.w, t.h) / 2;
    }
    return Math.min(t.w / 2 - Math.abs(x), t.h / 2 - Math.abs(y));
  }
  /* কিনারার দিকে মুখ করা একক ভেক্টর */
  function outward(t, x, y) {
    if (t.round) {
      const nx = x / (t.w * t.w), ny = y / (t.h * t.h), l = Math.hypot(nx, ny) || 1;
      return [nx / l, ny / l];
    }
    return t.w / 2 - Math.abs(x) < t.h / 2 - Math.abs(y) ? [Math.sign(x) || 1, 0] : [0, Math.sign(y) || 1];
  }

  function rub(b, t) {
    if (!b.vx && !b.vy && !b.w) return;
    const c = Math.cos(b.a), s = Math.sin(b.a);
    const on = [];
    for (const k of PTS) {
      const d = k * b.h, x = b.x + c * d, y = b.y + s * d;
      if (edge(t, x, y) >= 0) on.push(d, x, y);
    }
    const n = on.length / 3 || 1;
    let fx = 0, fy = 0, tq = 0;
    for (let i = 0; i < on.length; i += 3) {
      const d = on[i];
      const vx = b.vx - b.w * s * d, vy = b.vy + b.w * c * d;
      const v = Math.sqrt(vx * vx + vy * vy + EPS * EPS);
      let mu = b.mu * t.mu;
      if (t.spills) for (const q of t.spills) if (Math.hypot((on[i + 1] - q.x) / q.rx, (on[i + 2] - q.y) / q.ry) < 1) { mu *= 0.22; break; }
      const F = (mu * G * b.m) / n;
      const al = (vx * c + vy * s) / v, pe = ((-vx * s + vy * c) / v) * b.roll; // পাশে গড়ালে ঘর্ষণ কম
      const gx = -F * (al * c - pe * s), gy = -F * (al * s + pe * c);
      fx += gx; fy += gy; tq += d * (c * gy - s * gx);
    }
    // জিনিসটার নিজের চওড়া তলার ঘর্ষণ: এটা না থাকলে গোল জিনিস ঘুরতেই থাকে
    tq -= 0.5 * b.r * b.mu * t.mu * G * b.m * (b.w / Math.sqrt(b.w * b.w + 0.25));
    b.vx += (fx / b.m) * DT; b.vy += (fy / b.m) * DT; b.w += (tq / b.I) * DT;
    if (Math.hypot(b.vx, b.vy) < 5 && Math.abs(b.w) < 0.06) b.vx = b.vy = b.w = 0;
  }

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* দুই রেখাংশের সবচেয়ে কাছের দুই বিন্দু: [s, t] নিজ নিজ অক্ষ বরাবর দূরত্ব */
  function nearest(A, B) {
    const ax = Math.cos(A.a), ay = Math.sin(A.a), bx = Math.cos(B.a), by = Math.sin(B.a);
    const dx = B.x - A.x, dy = B.y - A.y;
    const k = ax * bx + ay * by, pa = dx * ax + dy * ay, pb = dx * bx + dy * by;
    const den = 1 - k * k;
    let s;
    if (den < 0.0025) { // প্রায় সমান্তরাল: যতটুকু পাশাপাশি তার মাঝখান
      const lo = Math.max(-A.h, pa - B.h), hi = Math.min(A.h, pa + B.h);
      s = clamp((lo + hi) / 2, -A.h, A.h);
    } else s = clamp((pa - k * pb) / den, -A.h, A.h);
    let t = clamp(s * k - pb, -B.h, B.h);
    s = clamp(t * k + pa, -A.h, A.h);
    if (den < 0.0025) s = clamp((Math.max(-A.h, pa - B.h) + Math.min(A.h, pa + B.h)) / 2, -A.h, A.h), t = clamp(s * k - pb, -B.h, B.h);
    return [s * ax, s * ay, t * bx, t * by];
  }

  function hit(A, B, onHit) {
    const R = A.r + B.r, dx = B.x - A.x, dy = B.y - A.y, reach = A.h + B.h + R;
    if (dx * dx + dy * dy > reach * reach) return;
    const [rax, ray, rbx, rby] = nearest(A, B);
    let nx = dx + rbx - rax, ny = dy + rby - ray, d = Math.hypot(nx, ny);
    if (d >= R) return;
    if (d < 1e-4) { nx = -Math.sin(A.a); ny = Math.cos(A.a); if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; } d = 0; } else { nx /= d; ny /= d; }
    const ima = 1 / A.m, imb = 1 / B.m, pen = R - d, share = pen / (ima + imb);
    A.x -= nx * share * ima; A.y -= ny * share * ima; B.x += nx * share * imb; B.y += ny * share * imb;
    const cax = rax + nx * A.r, cay = ray + ny * A.r, cbx = rbx - nx * B.r, cby = rby - ny * B.r;
    const vx = B.vx - B.w * cby - A.vx + A.w * cay, vy = B.vy + B.w * cbx - A.vy - A.w * cax;
    const vn = vx * nx + vy * ny;
    if (vn >= 0) return;
    const ca = cax * ny - cay * nx, cb = cbx * ny - cby * nx;
    const e = vn < -60 ? 0.62 : 0;
    const j = (-(1 + e) * vn) / (ima + imb + (ca * ca) / A.I + (cb * cb) / B.I);
    const tx = -ny, ty = nx, ta = cax * ty - cay * tx, tb = cbx * ty - cby * tx;
    const jt = clamp(-(vx * tx + vy * ty) / (ima + imb + (ta * ta) / A.I + (tb * tb) / B.I), -0.22 * j, 0.22 * j);
    const jx = j * nx + jt * tx, jy = j * ny + jt * ty;
    A.vx -= jx * ima; A.vy -= jy * ima; A.w -= (cax * jy - cay * jx) / A.I;
    B.vx += jx * imb; B.vy += jy * imb; B.w += (cbx * jy - cby * jx) / B.I;
    if (onHit) onHit(A, B, A.x + cax, A.y + cay, j);
  }

  function step(bodies, t, onHit, onOut) {
    for (const b of bodies) {
      if (b.out) continue;
      rub(b, t);
      b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.w * DT;
    }
    for (let i = 0; i < bodies.length; i++) {
      if (bodies[i].out) continue;
      for (let k = i + 1; k < bodies.length; k++) if (!bodies[k].out) hit(bodies[i], bodies[k], onHit);
    }
    for (const b of bodies) if (!b.out && edge(t, b.x, b.y) < 0) { b.out = true; if (onOut) onOut(b); }
  }
  const moving = (bodies) => bodies.some((b) => !b.out && (b.vx || b.vy || b.w));

  /* টোকা: s = কলমের কোথায় (-1 পেছন … 1 নিব), dir = কোন দিকে, p = জোর 0..1 */
  function flick(b, s, dir, p) {
    const v = (POWER * p * (1 - 0.22 * Math.abs(s))) / Math.pow(b.m, 0.7);
    const jx = Math.cos(dir) * v, jy = Math.sin(dir) * v;
    b.vx += jx; b.vy += jy;
    const rx = Math.cos(b.a) * b.h * s, ry = Math.sin(b.a) * b.h * s;
    b.w += (SPIN * b.m * (rx * jy - ry * jx)) / b.I;
  }

  /* একটা চাল মনে মনে খেলে নম্বর দেয় */
  function tryShot(bodies, t, me, shot) {
    const sim = bodies.filter((b) => !b.out).map(clone);
    const my = sim.find((b) => b.id === me);
    flick(my, shot.s, shot.dir, shot.p);
    for (let i = 0; i < 900 && moving(sim); i++) step(sim, t);
    const far = Math.min(t.w, t.h) / 2;
    let score = my.out ? -140 : -(1 - edge(t, my.x, my.y) / far) * 24;
    for (const b of sim) if (b.pen && b !== my) score += b.out ? 100 : (1 - edge(t, b.x, b.y) / far) * 18;
    return score;
  }
  function randomShot(bodies, me, rnd) {
    const my = bodies.find((b) => b.id === me);
    const foes = bodies.filter((b) => b.pen && !b.out && b !== my);
    const f = foes[Math.floor(rnd() * foes.length)];
    const u = (rnd() * 2 - 1) * f.h * 0.9;
    const dir = Math.atan2(f.y + Math.sin(f.a) * u - my.y, f.x + Math.cos(f.a) * u - my.x) + (rnd() - 0.5) * 0.35;
    return { s: [0, 0, 0.35, -0.35, 0.8, -0.8][Math.floor(rnd() * 6)], dir, p: 0.35 + rnd() * 0.65 };
  }
  /* দক্ষতা যত কম, হাত তত কাঁপে */
  function shake(shot, skill, rnd) {
    const g = () => rnd() + rnd() + rnd() - 1.5;
    return {
      s: clamp(shot.s + g() * 0.3 * (1 - skill), -1, 1),
      dir: shot.dir + g() * (0.015 + 0.26 * (1 - skill)),
      p: clamp(shot.p + g() * 0.3 * (1 - skill), 0.2, 1),
    };
  }

  /* শুরুতে কোনো জিনিস একটার উপর আরেকটা থাকলে সরিয়ে দেয় */
  function settle(bodies) {
    for (let n = 0; n < 60; n++) for (let i = 0; i < bodies.length; i++) for (let k = i + 1; k < bodies.length; k++) hit(bodies[i], bodies[k]);
    for (const b of bodies) b.vx = b.vy = b.w = 0;
  }

  const api = { DT, body, clone, edge, outward, step, moving, flick, tryShot, randomShot, shake, settle, clamp };
  if (typeof module !== 'undefined') module.exports = api; else root.Phys = api;
})(this);
