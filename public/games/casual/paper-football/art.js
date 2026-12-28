/* ছবি আঁকা: কাগজের বল, টেবিল আর মাঠের দাগ, চারপাশের স্টেডিয়াম, টেবিলের জিনিস — সবই ক্যানভাসে */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const FONT = '"Baloo Da 2", "Tiro Bangla", system-ui, sans-serif';

  /* ---------------------------------------------------------------- কাগজের বল */
  // Matter-এর ৩ বাহুর বহুভুজের মাপে: বাঁ দিকে চোখা, ডান দিকে সমতল। P = চারপাশের ফাঁকা
  const PAD = 4;
  function ballSize(R) { return [1.5 * R + PAD * 2, Math.sqrt(3) * R + PAD * 2]; }
  const PAPER = {
    notebook(g, w, h) { g.fillStyle = '#fbfbf2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,120,220,.55)'; g.lineWidth = 1.2; for (let y = 6; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = 'rgba(220,60,60,.7)'; g.beginPath(); g.moveTo(w * 0.72, 0); g.lineTo(w * 0.72, h); g.stroke(); },
    newspaper(g, w, h, R) { g.fillStyle = '#e6e1d3'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,40,40,.75)'; g.fillRect(w * 0.45, h * 0.12, w * 0.5, 6); g.fillStyle = 'rgba(60,60,60,.45)'; for (let y = h * 0.25; y < h; y += 4) for (let x = 2; x < w; x += 18 + R() * 8) g.fillRect(x, y, 10 + R() * 8, 1.6); g.fillStyle = 'rgba(60,60,60,.3)'; g.fillRect(w * 0.55, h * 0.55, w * 0.3, h * 0.2); },
    exam(g, w, h) { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,140,170,.35)'; for (let y = 6; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = '#e02a2a'; g.font = `bold ${Math.round(h * 0.36)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A+', w * 0.64, h * 0.5); g.strokeStyle = '#e02a2a'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(w * 0.64, h * 0.5, w * 0.24, h * 0.22, -0.2, 0, TAU); g.stroke(); },
    origami(g, w, h) { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ff6fa8'); gr.addColorStop(0.5, '#ffa64d'); gr.addColorStop(1, '#ffd84d'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1; for (let i = -h; i < w; i += 12) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); } },
    comic(g, w, h) { g.fillStyle = '#ffe14d'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(230,50,50,.55)'; for (let y = 3; y < h; y += 7) for (let x = (y % 14 ? 3 : 6.5); x < w; x += 7) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); } g.fillStyle = '#1b1530'; g.font = `900 ${Math.round(h * 0.2)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POW!', w * 0.66, h * 0.5); },
    map(g, w, h, R) { g.fillStyle = '#9fd3f0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { g.fillStyle = ['#a9d18e', '#e6d49a', '#8fc27a'][i % 3]; g.beginPath(); const cx = R() * w, cy = R() * h; for (let j = 0; j <= 10; j++) { const a = (j / 10) * TAU, r = 6 + R() * 12; g[j ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill(); } g.strokeStyle = '#d33'; g.setLineDash([3, 3]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(w * 0.2, h * 0.5); g.quadraticCurveTo(w * 0.6, h * 0.1, w * 0.9, h * 0.7); g.stroke(); g.setLineDash([]); },
    rainbow(g, w, h) { for (let i = 0; i < 14; i++) { g.fillStyle = `hsl(${i * 26} 85% 60%)`; g.beginPath(); g.moveTo(i * 9 - h, 0); g.lineTo(i * 9 - h + 9, 0); g.lineTo(i * 9 + 9, h); g.lineTo(i * 9, h); g.fill(); } },
    gold(g, w, h) { const gr = g.createLinearGradient(0, 0, w, h); ['#8a6416', '#f6d36b', '#b8862a', '#fff1b0', '#a87a1e'].forEach((c, i) => gr.addColorStop(i / 4, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.8)'; [[0.6, 0.3], [0.8, 0.65], [0.45, 0.6]].forEach(([x, y]) => { g.beginPath(); g.moveTo(w * x, h * y - 5); g.lineTo(w * x + 1.5, h * y); g.lineTo(w * x, h * y + 5); g.lineTo(w * x - 1.5, h * y); g.fill(); }); },
  };
  function ball(skin, R) {
    const [w, h] = ballSize(R), c = canvas(w, h), g = c.getContext('2d'), s = Math.sqrt(3) * R;
    const A = [PAD + 1.5 * R, PAD], B = [PAD + 1.5 * R, PAD + s], C = [PAD, PAD + s / 2];
    const tri = () => { g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.lineTo(...C); g.closePath(); };
    g.save(); tri(); g.clip(); PAPER[skin](g, w, h, rng(skin.length * 31));
    // ভাঁজের দাগ: কাগজ কয়েক ভাঁজ করে বানানো
    const M = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
    g.fillStyle = 'rgba(0,0,0,.09)'; g.beginPath(); g.moveTo(...A); g.lineTo(...M); g.lineTo(...C); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(...B); g.lineTo(...M); g.lineTo(...C); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.2; [A, B, C].forEach((p) => { g.beginPath(); g.moveTo(...M); g.lineTo(...p); g.stroke(); });
    const inset = (p, k) => [M[0] + (p[0] - M[0]) * k, M[1] + (p[1] - M[1]) * k];
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.beginPath(); [A, B, C].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...inset(p, 0.55))); g.closePath(); g.stroke();
    g.restore();
    tri(); g.strokeStyle = '#1b1530'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.stroke();
    return c;
  }
  // ছোট ছবি (মেনুর জন্য)
  function ballIcon(cv, skin) { const R = 26, b = ball(skin, R), d = Math.min(2, devicePixelRatio || 1); cv.width = 64 * d; cv.height = 52 * d; const g = cv.getContext('2d'); g.scale(d, d); g.translate(32, 26); g.rotate(-0.3); g.drawImage(b, -b.width / 2, -b.height / 2); }

  /* ---------------------------------------------------------------- টেবিল */
  const RIM = 18;
  const LINES = { wood: 'rgba(45,40,60,.5)', green: 'rgba(255,255,255,.75)', lab: 'rgba(40,90,200,.55)', board: 'rgba(255,255,255,.75)', pitch: 'rgba(255,255,255,.9)' };
  function desk(key, F) {
    const W = F.TW, H = F.TH, c = canvas(W + RIM * 2, H + RIM * 2), g = c.getContext('2d'), R = rng(key.length * 97 + 5);
    // কিনারা
    const rim = { wood: ['#6b3c19', '#9a5c2c'], green: ['#3b2a1a', '#6a4a2c'], lab: ['#5d6b78', '#9aa8b5'], board: ['#5b3a1f', '#8a5a2c'], pitch: ['#e9e4d6', '#ffffff'] }[key];
    let gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, rim[1]); gr.addColorStop(1, rim[0]); g.fillStyle = gr; roundRect(g, 0, 0, c.width, c.height, 16); g.fill();
    g.save(); g.translate(RIM, RIM); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    if (key === 'wood') {
      gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#dba266'); gr.addColorStop(1, '#bf8146'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 30; i++) { const y = R() * H, amp = 2 + R() * 6, f = 0.004 + R() * 0.01, ph = R() * 9; g.strokeStyle = `rgba(110,60,20,${0.1 + R() * 0.18})`; g.lineWidth = 1 + R() * 2; g.beginPath(); for (let x = 0; x <= W; x += 10) g[x ? 'lineTo' : 'moveTo'](x, y + Math.sin(x * f + ph) * amp); g.stroke(); }
      for (let i = 0; i < 3; i++) { const x = R() * W, y = R() * H; for (let j = 4; j > 0; j--) { g.strokeStyle = 'rgba(100,50,15,.22)'; g.beginPath(); g.ellipse(x, y, j * 7, j * 4, 0, 0, TAU); g.stroke(); } }
    } else if (key === 'green') {
      g.fillStyle = '#2f6e4a'; g.fillRect(0, 0, W, H); for (let i = 0; i < 5000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.06)'; g.fillRect(R() * W, R() * H, 2, 2); }
      g.fillStyle = 'rgba(30,60,40,.5)'; [[0, 0], [W - 60, 0], [0, H - 60], [W - 60, H - 60]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x + (x ? 60 : 0), y + (y ? 60 : 0)); g.lineTo(x + (x ? 0 : 60), y + (y ? 60 : 0)); g.lineTo(x + (x ? 60 : 0), y + (y ? 0 : 60)); g.fill(); });
    } else if (key === 'lab') {
      g.fillStyle = '#eef2f5'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(80,140,200,.18)'; g.lineWidth = 1; for (let x = 0; x < W; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.fillStyle = 'rgba(120,80,200,.12)'; g.beginPath(); g.ellipse(W * 0.78, H * 0.25, 40, 26, 0.3, 0, TAU); g.fill(); g.fillStyle = 'rgba(40,180,120,.12)'; g.beginPath(); g.ellipse(W * 0.2, H * 0.78, 30, 20, 0, 0, TAU); g.fill();
    } else if (key === 'board') {
      g.fillStyle = '#26332e'; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,.035)'; g.beginPath(); g.ellipse(R() * W, R() * H, 40 + R() * 90, 14 + R() * 30, R() * 3, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.5)'; g.font = `28px ${FONT}`; g.fillText('2 + 2 = 4', W * 0.08, H * 0.9); g.fillText('ক খ গ', W * 0.8, H * 0.12);
    } else {
      for (let i = 0; i < 11; i++) { g.fillStyle = i % 2 ? '#3f9a45' : '#48a84e'; g.fillRect((i * W) / 11, 0, W / 11 + 1, H); } for (let i = 0; i < 3000; i++) { g.fillStyle = 'rgba(20,70,20,.18)'; g.fillRect(R() * W, R() * H, 1, 3); }
    }
    // মাঠের দাগ: পেনসিল/চক দিয়ে আঁকা
    g.strokeStyle = LINES[key]; g.lineWidth = key === 'pitch' ? 4 : 3; g.lineCap = 'round';
    const wob = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 40); for (let i = 1; i <= n; i++) g.lineTo(x1 + ((x2 - x1) * i) / n + (key === 'pitch' ? 0 : (R() - 0.5) * 2), y1 + ((y2 - y1) * i) / n + (key === 'pitch' ? 0 : (R() - 0.5) * 2)); g.stroke(); };
    const m = 14; wob(m, m, W - m, m); wob(W - m, m, W - m, H - m); wob(W - m, H - m, m, H - m); wob(m, H - m, m, m); wob(W / 2, m, W / 2, H - m);
    g.beginPath(); g.arc(W / 2, H / 2, 82, 0, TAU); g.stroke(); g.fillStyle = LINES[key]; g.beginPath(); g.arc(W / 2, H / 2, 5, 0, TAU); g.fill();
    for (const s of [0, 1]) {
      const x0 = s ? W - m : m, d = s ? -1 : 1;
      wob(x0, H / 2 - 170, x0 + d * 150, H / 2 - 170); wob(x0 + d * 150, H / 2 - 170, x0 + d * 150, H / 2 + 170); wob(x0 + d * 150, H / 2 + 170, x0, H / 2 + 170);
      wob(x0, H / 2 - 105, x0 + d * 58, H / 2 - 105); wob(x0 + d * 58, H / 2 - 105, x0 + d * 58, H / 2 + 105); wob(x0 + d * 58, H / 2 + 105, x0, H / 2 + 105);
      g.beginPath(); g.arc(x0 + d * 150, H / 2, 54, s ? Math.PI / 2 : -Math.PI / 2, s ? -Math.PI / 2 : Math.PI / 2, false); g.stroke();
      g.beginPath(); g.arc(x0 + d * 104, H / 2, 4, 0, TAU); g.fill();
      for (const y of [m, H - m]) { g.beginPath(); g.arc(x0, y, 18, 0, TAU); g.stroke(); }
    }
    if (key === 'wood') { g.fillStyle = 'rgba(80,40,12,.4)'; g.font = `24px ${FONT}`; g.save(); g.translate(W * 0.3, H * 0.83); g.rotate(-0.15); g.fillText('A+B ♥', 0, 0); g.restore(); g.save(); g.translate(W * 0.68, H * 0.16); g.rotate(0.1); g.fillText('GOAL!!', 0, 0); g.restore(); }
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.strokeRect(RIM - 1, RIM - 1, W + 2, H + 2);
    return c;
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  /* ---------------------------------------------------------------- চারপাশ */
  const BG = { classroom: '#5b6270', night: '#14301e', village: '#5f8f3a', rooftop: '#8b8f96' };
  function stadium(key, W, H, F) {
    const c = canvas(W, H), g = c.getContext('2d'), R = rng(key.length * 131 + 7), cx = W / 2, cy = H / 2, tw = F.TW / 2 + 140, th = F.TH / 2 + 110;
    g.fillStyle = BG[key]; g.fillRect(0, 0, W, H);
    if (key === 'classroom') {
      const t = 90; for (let y = 0; y < H; y += t) for (let x = 0; x < W; x += t) { g.fillStyle = ((x + y) / t) % 2 ? '#646b79' : '#59606d'; g.fillRect(x + 1, y + 1, t - 2, t - 2); }
      for (let i = 0; i < 26; i++) { // আশেপাশের অন্য বেঞ্চ
        const x = R() * W, y = R() * H; if (Math.abs(x - cx) < tw + 200 && Math.abs(y - cy) < th + 120) continue;
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 150 + 10, y - 70 + 12, 300, 140); g.fillStyle = '#9a6234'; g.fillRect(x - 150, y - 70, 300, 140); g.fillStyle = '#b97b40'; g.fillRect(x - 142, y - 62, 284, 124);
        g.fillStyle = ['#e2533f', '#3c8dde', '#f2c14e', '#2eb35a'][i % 4]; g.fillRect(x - 40 + R() * 60, y - 30 + R() * 30, 60, 40);
      }
    } else if (key === 'night') {
      for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#1a3a24' : '#173420'; g.fillRect(cx - tw - 90, cy - th - 60 + i * ((th * 2 + 120) / 9), (tw + 90) * 2, (th * 2 + 120) / 9 + 1); }
      // গ্যালারি আর দর্শক
      for (let ring = 0; ring < 9; ring++) {
        const ox = tw + 140 + ring * 44, oy = th + 110 + ring * 44;
        g.strokeStyle = ring % 2 ? '#2a2f3c' : '#323848'; g.lineWidth = 44; g.strokeRect(cx - ox, cy - oy, ox * 2, oy * 2);
        const per = Math.round((ox + oy) * 4 / 22);
        for (let i = 0; i < per; i++) { const u = i / per, p = perim(cx, cy, ox, oy, u); g.fillStyle = ['#ff5a5f', '#3fa7ff', '#ffd54f', '#ffffff', '#47d16b', '#c77dff', '#f28c28'][Math.floor(R() * 7)]; g.beginPath(); g.arc(p[0] + (R() - 0.5) * 8, p[1] + (R() - 0.5) * 8, 7, 0, TAU); g.fill(); }
      }
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + sx * (tw + 520), y = cy + sy * (th + 480); const rg = g.createRadialGradient(x, y, 10, x, y, 520); rg.addColorStop(0, 'rgba(255,255,230,.55)'); rg.addColorStop(1, 'rgba(255,255,230,0)'); g.fillStyle = rg; g.fillRect(x - 520, y - 520, 1040, 1040); g.fillStyle = '#fffbe0'; g.fillRect(x - 40, y - 16, 80, 32); }
    } else if (key === 'village') {
      for (let i = 0; i < 6000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(40,90,20,.3)' : 'rgba(150,200,80,.2)'; g.fillRect(R() * W, R() * H, 2, 6); }
      g.fillStyle = '#c9a56e'; g.beginPath(); g.ellipse(cx, cy, tw + 30, th + 30, 0, 0, TAU); g.fill();
      g.fillStyle = '#4b8fc9'; g.beginPath(); g.ellipse(cx + tw + 420, cy - th - 160, 260, 150, 0.3, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.stroke();
      for (let i = 0; i < 40; i++) { const x = R() * W, y = R() * H; if (Math.abs(x - cx) < tw + 160 && Math.abs(y - cy) < th + 160) continue; const r = 60 + R() * 70; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x + 20, y + 24, r, 0, TAU); g.fill(); g.fillStyle = R() < 0.5 ? '#2f6b2a' : '#3a7d33'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.5, 0, TAU); g.fill(); }
      const sg = g.createLinearGradient(0, 0, W, H); sg.addColorStop(0, 'rgba(255,170,60,.22)'); sg.addColorStop(1, 'rgba(255,90,60,.12)'); g.fillStyle = sg; g.fillRect(0, 0, W, H);
    } else {
      const t = 70; for (let y = 0; y < H; y += t) for (let x = 0; x < W; x += t) { g.fillStyle = R() < 0.5 ? '#91959c' : '#868a91'; g.fillRect(x + 1, y + 1, t - 2, t - 2); }
      g.strokeStyle = '#d9d2c3'; g.lineWidth = 40; g.strokeRect(cx - tw - 520, cy - th - 420, (tw + 520) * 2, (th + 420) * 2);
      g.fillStyle = '#3c8dde'; g.beginPath(); g.arc(cx - tw - 330, cy - th - 230, 110, 0, TAU); g.fill(); g.fillStyle = '#2f6fb3'; g.beginPath(); g.arc(cx - tw - 330, cy - th - 230, 80, 0, TAU); g.fill();
      for (let i = 0; i < 7; i++) { const x = cx - tw + i * ((tw * 2) / 6), y = cy + th + 300; g.fillStyle = '#b4532f'; g.beginPath(); g.arc(x, y, 34, 0, TAU); g.fill(); g.fillStyle = '#3f9a45'; g.beginPath(); g.arc(x, y, 26, 0, TAU); g.fill(); }
      g.strokeStyle = '#444'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - tw - 300, cy - th - 330); g.lineTo(cx + tw + 300, cy - th - 300); g.stroke();
      ['#ff5a5f', '#ffd54f', '#3fa7ff', '#ffffff', '#47d16b'].forEach((col, i) => { const x = cx - tw - 200 + i * 220, y = cy - th - 326 + i * 5; g.fillStyle = col; g.fillRect(x, y, 70, 90); });
      g.fillStyle = '#ff3f7f'; g.beginPath(); g.moveTo(cx + tw + 380, cy + th + 150); g.lineTo(cx + tw + 450, cy + th + 230); g.lineTo(cx + tw + 380, cy + th + 310); g.lineTo(cx + tw + 310, cy + th + 230); g.fill();
    }
    return c;
  }
  function perim(cx, cy, ox, oy, u) { const L = 4 * (ox + oy), d = u * L; if (d < 2 * ox) return [cx - ox + d, cy - oy]; if (d < 2 * ox + 2 * oy) return [cx + ox, cy - oy + (d - 2 * ox)]; if (d < 4 * ox + 2 * oy) return [cx + ox - (d - 2 * ox - 2 * oy), cy + oy]; return [cx - ox, cy + oy - (d - 4 * ox - 2 * oy)]; }

  /* ---------------------------------------------------------------- জিনিস আর কিপার */
  function item(type, D) {
    const it = D.ITEMS[type];
    if (it.shape === 'circle') { const c = canvas(it.r * 2 + 4, it.r * 2 + 4), g = c.getContext('2d'), r = it.r; const gr = g.createRadialGradient(r - 6, r - 6, 2, r + 2, r + 2, r); gr.addColorStop(0, '#fff3c4'); gr.addColorStop(0.5, it.c[0]); gr.addColorStop(1, it.c[1]); g.fillStyle = gr; g.beginPath(); g.arc(r + 2, r + 2, r, 0, TAU); g.fill(); g.strokeStyle = it.c[1]; g.lineWidth = 2; g.beginPath(); g.arc(r + 2, r + 2, r - 5, 0, TAU); g.stroke(); g.fillStyle = it.c[1]; g.font = `bold 16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('৫', r + 2, r + 3); return c; }
    const c = canvas(it.w, it.h), g = c.getContext('2d'), w = it.w, h = it.h;
    if (type === 'pencil') { g.fillStyle = it.c[0]; g.fillRect(14, 0, w - 34, h); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(14, h * 0.66, w - 34, h * 0.34); g.fillStyle = '#f0c9a0'; g.beginPath(); g.moveTo(w - 20, 0); g.lineTo(w, h / 2); g.lineTo(w - 20, h); g.fill(); g.fillStyle = '#333'; g.beginPath(); g.moveTo(w - 6, h / 2 - 3); g.lineTo(w, h / 2); g.lineTo(w - 6, h / 2 + 3); g.fill(); g.fillStyle = '#c0c6cc'; g.fillRect(6, 0, 10, h); g.fillStyle = it.c[1]; g.fillRect(0, 0, 7, h); return c; }
    g.fillStyle = it.c[0]; roundRect(g, 0, 0, w, h, 5); g.fill();
    if (type === 'eraser') { g.fillStyle = it.c[1]; g.fillRect(w * 0.55, 0, w * 0.45, h); g.fillStyle = 'rgba(255,255,255,.5)'; g.font = `bold 11px ${FONT}`; g.fillText('ERASER', 6, h / 2 + 4); }
    else { g.fillStyle = it.c[1]; g.fillRect(w * 0.55, 6, w * 0.3, h - 12); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(3, 3, w * 0.4, 4); }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; roundRect(g, 1, 1, w - 2, h - 2, 5); g.stroke();
    return c;
  }
  /* গোলকিপার: দলের রঙের জার্সি পরা রাবার, দুই পাশে গ্লাভস */
  function keeper(color, F) {
    const w = F.KW + 16, h = F.KH + 8, c = canvas(w, h), g = c.getContext('2d');
    g.fillStyle = color; roundRect(g, 8, 4, F.KW, F.KH, 8); g.fill(); g.strokeStyle = '#1b1530'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(8 + F.KW / 2 - 3, 8, 6, F.KH - 8);
    g.fillStyle = '#ffd54f'; for (const y of [8, h - 8]) { g.beginPath(); g.arc(w / 2, y, 9, 0, TAU); g.fill(); g.stroke(); }
    g.fillStyle = '#1b1530'; g.beginPath(); g.arc(w / 2 + 4, h / 2 - 6, 2.2, 0, TAU); g.arc(w / 2 + 4, h / 2 + 6, 2.2, 0, TAU); g.fill();
    return c;
  }
  function dot() { const c = canvas(10, 10), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 10, 6); return c; }

  root.Art = { ball, ballSize, ballIcon, desk, RIM, stadium, BG, item, keeper, dot };
})(this);
