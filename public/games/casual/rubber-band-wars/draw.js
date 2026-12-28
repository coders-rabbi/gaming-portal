/* আঁকা: হেলানো ক্যামেরা (২.৫ডি), বেঞ্চ/মেঝে/উঠোন, জিনিস, রাবার, ছিটা আর লেখা */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, HZ = 0.62;
  const TEAM = ['#ff5a5f', '#3fa7ff', '#47d16b', '#ffc93c'];
  const TEAM_D = ['#b3262c', '#1d5fa6', '#1f7d3b', '#a9790a'];

  /* ক্যামেরা: k মাপ, T হেলানো (উপর-নিচ চেপে যাওয়া), up = খাড়া ফোন (মাঠ ৯০° ঘোরে) */
  const cam = { k: 1, T: 0.8, ox: 0, oy: 0, up: false };
  const proj = (x, y) => (cam.up ? [cam.ox - y * cam.k, cam.oy + x * cam.k * cam.T] : [cam.ox + x * cam.k, cam.oy + y * cam.k * cam.T]);
  const unproj = (sx, sy) => { const X = (sx - cam.ox) / cam.k, Y = (sy - cam.oy) / (cam.k * cam.T); return cam.up ? [Y, -X] : [X, Y]; };
  const unvec = (dx, dy) => { const X = dx / cam.k, Y = dy / (cam.k * cam.T); return cam.up ? [Y, -X] : [X, Y]; };
  const lift = (h) => h * cam.k * HZ;

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; };

  /* মাঠের চার কোণ পর্দায় */
  function corners(w) { const W = w.p.w / 2, H = w.p.h / 2; return [[-W, -H], [W, -H], [W, H], [-W, H]].map(([x, y]) => proj(x, y)); }
  function rectOf(w) { const c = corners(w), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; }

  /* ---------------------------------------------------------------- পেছনের ছবি */
  function background(g, w, vw, vh) {
    const r = rectOf(w), look = w.p.look, k = cam.k, R = rng(look.length * 977 + 3);
    // ঘরের মেঝে / ঘাস
    if (look === 'yard') {
      g.fillStyle = '#3f7d3a'; g.fillRect(0, 0, vw, vh);
      for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.5 ? '#4f9446' : '#336b30'; const x = R() * vw, y = R() * vh; g.fillRect(x, y, 2, 5 + R() * 6); }
    } else {
      const t = 46 * k; g.fillStyle = look === 'wood' ? '#3a4150' : '#2d3340'; g.fillRect(0, 0, vw, vh);
      for (let y = 0, j = 0; y < vh; y += t * cam.T, j++) for (let x = (j % 2) * t * 0.5 - t; x < vw; x += t) { g.fillStyle = (Math.floor(x / t) + j) % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.06)'; g.fillRect(x, y, t - 2, t * cam.T - 2); }
    }
    const vg = g.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.3, vw / 2, vh / 2, Math.max(vw, vh) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, vw, vh);

    const W = r.x1 - r.x0, H = r.y1 - r.y0;
    if (look === 'wood') {
      // বেঞ্চের পায়া আর সামনের পুরুত্ব
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(r.x0 + W / 2 + 10 * k, r.y1 + 30 * k, W * 0.55, 40 * k, 0, 0, TAU); g.fill();
      const th = 26 * k;
      g.fillStyle = '#5b3417'; [[r.x0 + 30 * k], [r.x1 - 56 * k]].forEach(([x]) => g.fillRect(x, r.y1, 26 * k, 60 * k));
      const fr = g.createLinearGradient(0, r.y1, 0, r.y1 + th); fr.addColorStop(0, '#8a5226'); fr.addColorStop(1, '#5e3416'); g.fillStyle = fr; g.fillRect(r.x0, r.y1, W, th);
    } else {
      // দেয়াল: মেঝেতে বেসবোর্ড, উঠোনে ইটের দেয়াল
      const wall = 30 * k, col = look === 'yard' ? '#b4532f' : '#d9cdb4';
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(r.x0 - wall * 0.5, r.y0 - wall * 0.8, W + wall, H + wall * 1.6);
      g.fillStyle = shade(col, 0.72); g.fillRect(r.x0 - 14 * k, r.y0 - 14 * k - lift(wall), W + 28 * k, H + 28 * k + lift(wall));
      g.fillStyle = col; g.fillRect(r.x0 - 14 * k, r.y0 - 14 * k - lift(wall), W + 28 * k, 14 * k);
      g.fillRect(r.x0 - 14 * k, r.y0 - lift(wall), 14 * k, H + lift(wall) + 14 * k); g.fillRect(r.x1, r.y0 - lift(wall), 14 * k, H + lift(wall) + 14 * k);
      g.fillStyle = shade(col, 0.55); g.fillRect(r.x0 - 14 * k, r.y1 + 14 * k - 4, W + 28 * k, lift(wall) + 4);
      if (look === 'yard') { g.strokeStyle = 'rgba(80,25,10,.55)'; g.lineWidth = 1.2; for (let y = r.y1 + 14 * k; y < r.y1 + 14 * k + lift(wall); y += 9 * k) { g.beginPath(); g.moveTo(r.x0 - 14 * k, y); g.lineTo(r.x1 + 14 * k, y); g.stroke(); } }
    }

    // উপরের পৃষ্ঠ
    g.save(); g.beginPath(); g.rect(r.x0, r.y0, W, H); g.clip();
    if (look === 'wood') {
      const gr = g.createLinearGradient(0, r.y0, 0, r.y1); gr.addColorStop(0, '#d79a5b'); gr.addColorStop(1, '#b97b40'); g.fillStyle = gr; g.fillRect(r.x0, r.y0, W, H);
      for (let i = 0; i < 26; i++) {
        const y = r.y0 + R() * H, amp = 2 + R() * 5, f = 0.004 + R() * 0.01, ph = R() * 9;
        g.strokeStyle = `rgba(110,60,20,${0.12 + R() * 0.18})`; g.lineWidth = 1 + R() * 2; g.beginPath();
        for (let x = r.x0; x <= r.x1; x += 8) g[x === r.x0 ? 'moveTo' : 'lineTo'](x, y + Math.sin(x * f + ph) * amp); g.stroke();
      }
      for (let i = 0; i < 2; i++) { const x = r.x0 + (0.2 + R() * 0.6) * W, y = r.y0 + (0.2 + R() * 0.6) * H; for (let j = 4; j > 0; j--) { g.strokeStyle = 'rgba(100,50,15,.25)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, j * 6 * k, j * 3 * k, 0, 0, TAU); g.stroke(); } }
      g.fillStyle = 'rgba(90,45,15,.55)'; g.beginPath(); g.roundRect(r.x0 + W * 0.08, r.y0 + 8 * k, W * 0.84, 12 * k, 6 * k); g.fill(); // কলম রাখার খাঁজ
      doodles(g, r, R, 'rgba(85,40,12,.45)', ['A+B', '♥', 'KL', '☆', '১০০', 'X O X']);
      // বেঞ্চের কিনারা চকচকে
      g.strokeStyle = 'rgba(255,230,190,.5)'; g.lineWidth = 3; g.strokeRect(r.x0 + 1.5, r.y0 + 1.5, W - 3, H - 3);
    } else if (look === 'tiles') {
      const t = 80 * k; g.fillStyle = '#e8e1d2'; g.fillRect(r.x0, r.y0, W, H);
      for (let y = r.y0, j = 0; y < r.y1; y += t * cam.T, j++) for (let x = r.x0, i = 0; x < r.x1; x += t, i++) { g.fillStyle = (i + j) % 2 ? '#d2c6ae' : '#efe9dc'; g.fillRect(x + 1, y + 1, t - 2, t * cam.T - 2); }
      for (let i = 0; i < 700; i++) { g.fillStyle = ['#9a8f7c', '#c2b49a', '#7d8b99', '#b8735a'][i % 4]; g.globalAlpha = 0.5; g.fillRect(r.x0 + R() * W, r.y0 + R() * H, 2, 2); } g.globalAlpha = 1;
      doodles(g, r, R, 'rgba(255,255,255,.75)', ['☺', '☀', 'ক খ গ', '2+2=4', '♪']);
    } else {
      g.fillStyle = '#c9a56e'; g.fillRect(r.x0, r.y0, W, H);
      for (let i = 0; i < 1400; i++) { g.fillStyle = R() < 0.5 ? 'rgba(120,85,40,.35)' : 'rgba(250,230,190,.35)'; g.fillRect(r.x0 + R() * W, r.y0 + R() * H, 1 + R() * 3, 1 + R() * 2); }
      // চক দিয়ে আঁকা এক্কা-দোক্কার ঘর
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; const bx = r.x0 + W * 0.06, by = r.y0 + H * 0.12, s = 34 * k;
      for (let i = 0; i < 4; i++) g.strokeRect(bx, by + i * s * cam.T, s, s * cam.T);
      g.strokeRect(bx - s / 2, by + 4 * s * cam.T, s, s * cam.T); g.strokeRect(bx + s / 2, by + 4 * s * cam.T, s, s * cam.T);
      for (let i = 0; i < 40; i++) { const x = r.x0 + R() * W, y = R() < 0.5 ? r.y0 + R() * 18 * k : r.y1 - R() * 18 * k; tuft(g, x, y, k); }
      g.strokeStyle = 'rgba(90,60,30,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 5; i++) { let x = r.x0 + R() * W, y = r.y0 + R() * H; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (R() - 0.5) * 50 * k; y += (R() - 0.3) * 20 * k; g.lineTo(x, y); } g.stroke(); }
    }
    g.restore();
    for (const q of w.patches) patch(g, q);
  }
  function doodles(g, r, R, col, words) {
    g.fillStyle = col; g.strokeStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
    words.forEach((s, i) => { const x = r.x0 + (0.12 + ((i * 0.37 + R() * 0.2) % 0.78)) * (r.x1 - r.x0), y = r.y0 + (0.2 + R() * 0.65) * (r.y1 - r.y0); g.save(); g.translate(x, y); g.rotate((R() - 0.5) * 0.5); g.font = `${Math.round(16 + R() * 10) * cam.k}px "Baloo Da 2", "Tiro Bangla", system-ui, sans-serif`; g.globalAlpha = 0.8; g.fillText(s, 0, 0); g.restore(); });
    g.globalAlpha = 1;
  }
  function tuft(g, x, y, k) { g.strokeStyle = '#5c8f3a'; g.lineWidth = 1.6; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + i * 3 * k, y - (6 + Math.abs(2 - Math.abs(i)) * 3) * k); g.stroke(); } }
  function patch(g, q) {
    const [x, y] = proj(q.x, q.y), rx = (cam.up ? q.ry : q.rx) * cam.k, ry = (cam.up ? q.rx : q.ry) * cam.k * cam.T, R = rng(Math.round(q.x * 7 + q.y * 13 + 999));
    g.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU, m = 0.85 + R() * 0.25; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * m, y + Math.sin(a) * ry * m); } g.closePath();
    if (q.kind === 'water') { const gr = g.createRadialGradient(x - rx * 0.3, y - ry * 0.3, 2, x, y, rx); gr.addColorStop(0, 'rgba(190,230,255,.75)'); gr.addColorStop(1, 'rgba(70,150,220,.55)'); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(x - rx * 0.35, y - ry * 0.35, rx * 0.18, ry * 0.12, -0.4, 0, TAU); g.fill(); }
    else { g.fillStyle = 'rgba(96,62,28,.85)'; g.fill(); g.fillStyle = 'rgba(60,35,12,.6)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(x + (R() - 0.5) * rx * 1.2, y + (R() - 0.5) * ry * 1.2, 6 * cam.k, 3 * cam.k, 0, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.3, rx * 0.25, ry * 0.15, 0, 0, TAU); g.fill(); }
  }

  /* ---------------------------------------------------------------- জিনিস */
  const footY = (t) => (t.shape === 'circle' ? proj(t.x, t.y)[1] + t.r * cam.k * cam.T : Math.max(...box(t).map((p) => p[1])));
  function box(t) { const c = Math.cos(t.a), s = Math.sin(t.a), hw = t.w / 2, hd = t.d / 2; return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, y]) => proj(t.x + x * c - y * s, t.y + x * s + y * c)); }
  function thing(g, t) {
    const L = lift(t.h), [c0, c1] = t.c;
    if (t.shape === 'circle') {
      const [x, y] = proj(t.x, t.y), rx = t.r * cam.k, ry = rx * cam.T;
      g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x + L * 0.35, y + 4, rx * 1.05, ry * 1.05, 0, 0, TAU); g.fill();
      if (t.type === 'ball' || t.type === 'pebble') {
        const cy = y - (t.type === 'ball' ? rx : ry * 0.4), rr = t.type === 'ball' ? rx : rx;
        const gr = g.createRadialGradient(x - rr * 0.35, cy - rr * 0.4, rr * 0.1, x, cy, rr); gr.addColorStop(0, shade(c0, 1.5)); gr.addColorStop(0.6, c0); gr.addColorStop(1, c1);
        g.fillStyle = gr; g.beginPath(); if (t.type === 'ball') g.arc(x, cy, rr, 0, TAU); else g.ellipse(x, cy, rr, rr * 0.72, 0, 0, TAU); g.fill();
        if (t.type === 'ball') { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.ellipse(x, cy, rr * 0.25, rr * 0.95, 0.4, 0, TAU); g.stroke(); g.setLineDash([]); }
        return;
      }
      g.fillStyle = c1; g.fillRect(x - rx, y - L, rx * 2, L); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI); g.fill();
      const sg = g.createLinearGradient(x - rx, 0, x + rx, 0); sg.addColorStop(0, shade(c1, 0.8)); sg.addColorStop(0.35, shade(c0, 1.15)); sg.addColorStop(1, shade(c1, 0.7)); g.fillStyle = sg; g.fillRect(x - rx, y - L, rx * 2, L); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI); g.fill();
      if (t.type === 'tiffin') { g.strokeStyle = 'rgba(60,70,80,.5)'; g.lineWidth = 1.5; for (let i = 1; i < 3; i++) { g.beginPath(); g.ellipse(x, y - (L * i) / 3, rx, ry, 0, 0, Math.PI); g.stroke(); } }
      g.fillStyle = t.type === 'ink' ? '#d9a42b' : c0; g.beginPath(); g.ellipse(x, y - L, rx, ry, 0, 0, TAU); g.fill();
      if (t.type === 'ink') { g.fillStyle = '#b98818'; g.beginPath(); g.ellipse(x, y - L, rx * 0.6, ry * 0.6, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = `bold ${Math.round(10 * cam.k)}px system-ui`; g.textAlign = 'center'; g.fillText('INK', x, y - L * 0.45); }
      if (t.type === 'leg') { g.fillStyle = '#2b2f33'; g.beginPath(); g.ellipse(x, y - L, rx * 0.6, ry * 0.6, 0, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - rx * 0.55, y - L + ry); g.lineTo(x - rx * 0.55, y - ry * 0.2); g.stroke();
      return;
    }
    const b = box(t), top = b.map(([x, y]) => [x, y - L]);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); b.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + L * 0.4 + 3, y + 5)); g.fill();
    for (let i = 0; i < 4; i++) { // পর্দার দিকে মুখ করা পাশগুলো
      const a = b[i], c = b[(i + 1) % 4], cx = (b[0][0] + b[2][0]) / 2, cy = (b[0][1] + b[2][1]) / 2, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2;
      if (my < cy - 0.01) continue;
      g.fillStyle = mx < cx - 1 ? shade(c1, 0.85) : c1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.lineTo(c[0], c[1] - L); g.lineTo(a[0], a[1] - L); g.closePath(); g.fill();
      if (t.type === 'book') { g.strokeStyle = '#f8f1dc'; g.lineWidth = 1; for (let j = 1; j < 4; j++) { const f = j / 4; g.beginPath(); g.moveTo(a[0], a[1] - L * f); g.lineTo(c[0], c[1] - L * f); g.stroke(); } }
      if (t.type === 'brick') { g.strokeStyle = 'rgba(70,20,8,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(a[0], a[1] - L / 2); g.lineTo(c[0], c[1] - L / 2); g.stroke(); }
    }
    g.fillStyle = c0; g.beginPath(); top.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.stroke();
    // উপরের নকশা
    const at = (u, v) => { const p0 = top[0], p1 = top[1], p3 = top[3]; return [p0[0] + (p1[0] - p0[0]) * u + (p3[0] - p0[0]) * v, p0[1] + (p1[1] - p0[1]) * u + (p3[1] - p0[1]) * v]; };
    const quad = (u0, u1, v0, v1, col) => { g.fillStyle = col; g.beginPath(); [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].forEach(([u, v], i) => { const p = at(u, v); g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); g.fill(); };
    if (t.type === 'eraser') quad(0.55, 1, 0, 1, '#6fa8ff');
    if (t.type === 'box') { quad(0, 1, 0.38, 0.62, '#ffd54f'); quad(0.08, 0.16, 0.1, 0.9, '#e8453c'); quad(0.84, 0.92, 0.1, 0.9, '#e8453c'); }
    if (t.type === 'book') { quad(0.08, 0.92, 0.1, 0.9, '#fff3c4'); quad(0.15, 0.85, 0.25, 0.4, '#e86a3c'); quad(0.15, 0.6, 0.55, 0.62, '#b8862a'); quad(0.15, 0.7, 0.7, 0.77, '#b8862a'); }
    if (t.type === 'chalk') for (let i = 0; i < 5; i++) quad(0.08 + i * 0.18, 0.2 + i * 0.18, 0.15, 0.85, ['#ffffff', '#ffd1e0', '#fff4a8', '#c8f0ff', '#ffffff'][i]);
    if (t.type === 'bag') { quad(0, 1, 0, 0.55, shade(c0, 0.85)); quad(0.42, 0.58, 0.45, 0.62, '#ffd54f'); quad(0.1, 0.9, 0.86, 0.92, '#7a2416'); }
    if (t.type === 'sharpener') quad(0.6, 0.85, 0.2, 0.8, '#3d4852');
    if (t.type === 'brick') { quad(0.2, 0.4, 0.3, 0.7, shade(c1, 0.8)); quad(0.6, 0.8, 0.3, 0.7, shade(c1, 0.8)); }
  }

  /* ---------------------------------------------------------------- রাবার */
  // রিংয়ের পর্দার বিন্দুগুলো; pull থাকলে আঙুলের দিকে টেনে লম্বা হয়
  function ringPts(b, n, pull) {
    const [cx, cy0] = proj(b.x, b.y), cy = cy0 - lift(b.z * 30), pts = [], k = cam.k, T = cam.T, s1 = b.seed || 1;
    for (let i = 0; i <= n; i++) {
      const th = (i / n) * TAU, aa = th + b.a, rr = b.r * (1 + 0.07 * Math.sin(3 * aa + s1) + 0.035 * Math.sin(5 * aa + s1 * 2));
      let x = cx + Math.cos(th) * rr * k, y = cy + Math.sin(th) * rr * k * T;
      if (pull) { const px = Math.cos(th), py = Math.sin(th) * T, d = (px * pull.ux + py * pull.uy) / (Math.hypot(px, py) || 1); if (d > 0) { const f = Math.pow(d, 3); x += pull.dx * f; y += pull.dy * f; } }
      pts.push([x, y]);
    }
    return pts;
  }
  function band(g, b, skin, team, now, pull) {
    const [cx, cy] = proj(b.x, b.y), k = cam.k, z = lift(b.z * 30);
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 7 * k; g.beginPath(); g.ellipse(cx + 3 + z * 0.5, cy + 4 + z * 0.3, b.r * k * 1.02, b.r * k * cam.T * 1.02, 0, 0, TAU); g.stroke();
    g.strokeStyle = team; g.globalAlpha = 0.45; g.lineWidth = 5 * k; g.beginPath(); g.ellipse(cx, cy, b.r * k * 1.22, b.r * k * cam.T * 1.22, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
    const n = 48, p = ringPts(b, n, pull), lw = 6.5 * k;
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(20,16,30,.85)'; g.lineWidth = lw + 3; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke();
    if (skin.glow) { g.shadowColor = skin.glow; g.shadowBlur = 12 + 4 * Math.sin(now * 0.006); }
    if (skin.pixel) { const s = Math.max(4, lw * 1.1); for (let i = 0; i < n; i += 2) { g.fillStyle = skin.paint(i / n, now); g.fillRect(Math.round(p[i][0] - s / 2), Math.round(p[i][1] - s / 2), s, s); } }
    else { g.lineWidth = lw; for (let i = 0; i < n; i++) { g.strokeStyle = skin.paint(i / n, now); g.beginPath(); g.moveTo(p[i][0], p[i][1]); g.lineTo(p[i + 1][0], p[i + 1][1]); g.stroke(); } }
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = Math.max(1, lw * 0.25); g.beginPath();
    for (let i = Math.round(n * 0.55); i <= Math.round(n * 0.85); i++) g[i === Math.round(n * 0.55) ? 'moveTo' : 'lineTo'](p[i][0] - 1, p[i][1] - lw * 0.25);
    g.stroke(); g.lineCap = 'butt';
  }
  /* দোকানের ছোট ছবি */
  function icon(cv, skin, team) {
    const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || 56, h = cv.clientHeight || 40; cv.width = w * d; cv.height = h * d;
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const keep = Object.assign({}, cam); cam.k = Math.min(w, h * 1.25) / 78; cam.T = 0.75; cam.ox = w / 2; cam.oy = h / 2; cam.up = false;
    band(g, { x: 0, y: 0, r: 28, a: 0.6, z: 0, seed: 2 }, skin, team || 'rgba(0,0,0,0)', performance.now());
    Object.assign(cam, keep);
  }

  /* ---------------------------------------------------------------- ছিটা, পথ, লেখা */
  function particles(g, list) {
    for (const q of list) {
      const [x, y0] = proj(q.x, q.y), y = y0 - lift(q.z || 0), a = Math.max(0, Math.min(1, q.t / q.t0)), s = q.s * cam.k;
      g.globalAlpha = a;
      if (q.kind === 'bubble') { g.strokeStyle = 'rgba(220,245,255,.9)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, s, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x - s * 0.4, y - s * 0.5, 2, 2); }
      else if (q.kind === 'star') { g.fillStyle = q.c; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.4 : s, an = (i / 8) * TAU + q.t * 4; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * r, y + Math.sin(an) * r); } g.fill(); }
      else if (q.kind === 'pixel' || q.kind === 'confetti') { g.fillStyle = q.c; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, q.kind === 'confetti' ? s * 0.6 : s); }
      else { g.fillStyle = q.c; g.beginPath(); g.arc(x, y, s * (q.kind === 'fire' ? 0.5 + a * 0.6 : 1), 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  function path(g, pts, col) {
    g.strokeStyle = col; g.lineWidth = 3; g.setLineDash([4, 7]); g.beginPath(); pts.forEach(([x, y], i) => { const p = proj(x, y); g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.stroke(); g.setLineDash([]);
    const e = pts[pts.length - 1], p = proj(e[0], e[1]); g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.ellipse(p[0], p[1], 28 * cam.k, 28 * cam.k * cam.T, 0, 0, TAU); g.stroke();
  }
  /* কমিক বইয়ের মতো "টপ!" ফাটা তারা */
  function burst(g, x, y, s, text, t) {
    const k = Math.min(1, t * 6), wob = 1 + Math.sin(t * 20) * 0.04 * (1 - k), r = s * k * wob;
    g.save(); g.translate(x, y); g.rotate(-0.12);
    g.fillStyle = '#1b1530'; star(g, r * 1.08, 12); g.fillStyle = '#ffe14d'; star(g, r, 12); g.fillStyle = '#ff6b35'; star(g, r * 0.72, 12);
    g.font = `${Math.round(r * 0.5)}px "Baloo Da 2", "Tiro Bangla", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = Math.max(2, r * 0.09); g.strokeStyle = '#1b1530'; g.strokeText(text, 0, 2); g.fillStyle = '#fff'; g.fillText(text, 0, 2);
    g.restore();
  }
  function star(g, r, n) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, q = i % 2 ? r * 0.68 : r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); }
  function tag(g, x, y, text, col, small) {
    g.font = `${small ? 12 : 13.5}px "Baloo Da 2", "Tiro Bangla", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(text).width + 14; g.fillStyle = '#1b1530'; g.fillRect(Math.round(x - w / 2) + 2, Math.round(y - 10) + 2, Math.round(w), 20);
    g.fillStyle = col; g.fillRect(Math.round(x - w / 2), Math.round(y - 10), Math.round(w), 20); g.fillStyle = '#fff'; g.fillText(text, x, y + 1);
  }

  root.Draw = { TEAM, TEAM_D, cam, proj, unproj, unvec, lift, background, thing, footY, band, ringPts, icon, particles, path, burst, tag, rectOf };
})(this);
