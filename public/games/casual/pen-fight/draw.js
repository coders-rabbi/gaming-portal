/* কলম যুদ্ধ — আঁকা: মেঝে, টেবিল, কলম আর জিনিসপত্র */
(function (root) {
  'use strict';
  const INK = ['#1f5fbf', '#d23b3b', '#1f8a4c', '#e07b12'];
  const DARK = ['#123b7a', '#8c1f22', '#115a30', '#9a4f05'];
  const TAU = Math.PI * 2;
  function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  /* গোল গায়ে আলো: এক পাশে উজ্জ্বল, অন্য পাশে ছায়া */
  function tube(g, r, base, dark, shine) {
    const k = g.createLinearGradient(0, -r, 0, r);
    k.addColorStop(0, base); k.addColorStop(0.22, shine || '#ffffff'); k.addColorStop(0.4, base); k.addColorStop(1, dark);
    return k;
  }
  const metal = (g, r) => { const k = g.createLinearGradient(0, -r, 0, r); k.addColorStop(0, '#9aa3ad'); k.addColorStop(0.25, '#ffffff'); k.addColorStop(0.55, '#b4bcc6'); k.addColorStop(1, '#5e6772'); return k; };
  const gold = (g, r) => { const k = g.createLinearGradient(0, -r, 0, r); k.addColorStop(0, '#b98a2c'); k.addColorStop(0.25, '#fff2bd'); k.addColorStop(0.55, '#d9a93e'); k.addColorStop(1, '#7d5a14'); return k; };
  function cone(g, x0, r0, x1, r1, fill) { g.fillStyle = fill; g.beginPath(); g.moveTo(x0, -r0); g.lineTo(x1, -r1); g.lineTo(x1, r1); g.lineTo(x0, r0); g.closePath(); g.fill(); }

  const PEN = {
    ball(g, L, r, c, d) {
      const x = -L / 2, e = L / 2;
      g.fillStyle = tube(g, r, '#e8edf2', '#93a0ad'); rr(g, x + 40, -r * 0.86, L - 62, r * 1.72, 2); g.fill();
      g.fillStyle = c; g.globalAlpha = 0.55; g.fillRect(x + 44, -1.7, L - 72, 3.4); g.globalAlpha = 1; // ভেতরের কালির শিষ
      g.fillStyle = tube(g, r, c, d); rr(g, x, -r, 50, r * 2, [r, 2, 2, r]); g.fill(); // ঢাকনা
      g.fillStyle = d; rr(g, x + 5, -r * 0.34, 54, r * 0.6, 3); g.fill(); // ক্লিপ
      cone(g, e - 24, r * 0.86, e - 5, 2.6, tube(g, r, c, d)); cone(g, e - 6, 2.4, e, 1, metal(g, 3));
    },
    gel(g, L, r, c, d) {
      const x = -L / 2, e = L / 2;
      g.fillStyle = metal(g, r * 0.5); rr(g, x, -r * 0.45, 14, r * 0.9, 3); g.fill(); // টিপ বোতাম
      g.fillStyle = tube(g, r, c, d); rr(g, x + 11, -r, L - 62, r * 2, 4); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x + 62, -r * 0.5, 34, r); g.fillStyle = d; g.fillRect(x + 66, -1, 26, 2);
      g.fillStyle = tube(g, r * 1.04, '#454b57', '#15181f', '#8d95a5'); rr(g, e - 53, -r * 1.02, 34, r * 2.04, 3); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(e - 48 + i * 5, -r); g.lineTo(e - 48 + i * 5, r); g.stroke(); }
      g.fillStyle = metal(g, 4); rr(g, x + 14, -2.6, 44, 5, 2.5); g.fill();
      cone(g, e - 19, r, e - 5, 2.4, metal(g, r)); cone(g, e - 5, 1.9, e, 0.9, metal(g, 2));
    },
    pencil(g, L, r, c, d) {
      const x = -L / 2, e = L / 2;
      g.fillStyle = tube(g, r, '#f19aa6', '#b45d6b'); rr(g, x, -r * 0.9, 16, r * 1.8, [6, 1, 1, 6]); g.fill();
      g.fillStyle = gold(g, r); g.fillRect(x + 14, -r, 13, r * 2); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 18, -r, 1.4, r * 2); g.fillRect(x + 22, -r, 1.4, r * 2);
      const b = x + 27, w = L - 27 - 26; // ছয় কোনা গা: তিনটা দেখা যায়
      g.fillStyle = c; g.fillRect(b, -r, w, r * 2); g.fillStyle = 'rgba(255,255,255,.38)'; g.fillRect(b, -r, w, r * 0.62); g.fillStyle = d; g.fillRect(b, r * 0.45, w, r * 0.55);
      g.fillStyle = 'rgba(255,240,190,.9)'; g.font = `700 ${r}px system-ui, sans-serif`; g.textBaseline = 'middle'; g.fillText('HB 2', b + 12, 0.6);
      cone(g, e - 26, r, e - 7, 2.3, tube(g, r, '#e6bd86', '#a9793f', '#fae3bd')); cone(g, e - 8, 2.5, e, 0.5, '#2b2b30');
    },
    marker(g, L, r, c, d) {
      const x = -L / 2, e = L / 2;
      g.fillStyle = tube(g, r, '#f4f4f0', '#a9aaa6'); rr(g, x, -r, L - 50, r * 2, [6, 2, 2, 6]); g.fill();
      g.fillStyle = tube(g, r, c, d); g.fillRect(x + 12, -r, 8, r * 2); g.fillRect(x + 30, -r, 40, r * 2);
      g.fillStyle = '#fff'; g.font = `700 ${r * 0.8}px system-ui, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('BOLD', x + 50, 0.8); g.textAlign = 'left';
      g.fillStyle = tube(g, r * 1.03, c, d); rr(g, e - 52, -r * 1.03, 52, r * 2.06, [2, 9, 9, 2]); g.fill();
      g.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 4; i++) g.fillRect(e - 44, -r * 0.7 + i * r * 0.42, 34, 1.6);
    },
    fountain(g, L, r, c, d) {
      const x = -L / 2, e = L / 2;
      g.fillStyle = tube(g, r, d, '#0b0d14', '#c7d2ea'); rr(g, x, -r, L - 54, r * 2, [r, 2, 2, r]); g.fill();
      g.fillStyle = tube(g, r, c, d); g.fillRect(x + 62, -r, L - 116, r * 2);
      g.fillStyle = gold(g, r); g.fillRect(x + 58, -r * 1.05, 6, r * 2.1); g.fillRect(x + 7, -r * 0.98, 3, r * 1.96); g.fillRect(e - 57, -r, 4, r * 2);
      rr(g, x + 9, -2.6, 46, 5.2, 2.6); g.fill(); g.beginPath(); g.arc(x + 55, 0, 4.2, 0, TAU); g.fill();
      cone(g, e - 53, r * 0.8, e - 30, r * 0.62, '#17191f');
      g.fillStyle = gold(g, r); g.beginPath(); g.moveTo(e - 31, -r * 0.62); g.quadraticCurveTo(e - 14, -r * 0.7, e, 0); g.quadraticCurveTo(e - 14, r * 0.7, e - 31, r * 0.62); g.closePath(); g.fill();
      g.strokeStyle = '#5a3f0c'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(e - 19, 0); g.lineTo(e - 1, 0); g.stroke(); g.beginPath(); g.arc(e - 20, 0, 1.8, 0, TAU); g.stroke();
    },
  };

  const THING = {
    eraser(g, b) {
      const w = b.L, h = b.r * 2;
      g.fillStyle = '#f6f3ee'; rr(g, -w / 2, -h / 2, w, h, 9); g.fill(); g.fillStyle = 'rgba(0,0,0,.1)'; rr(g, -w / 2, h / 2 - 8, w, 8, [0, 0, 9, 9]); g.fill();
      g.fillStyle = '#2d62b5'; g.fillRect(-w / 2 + 20, -h / 2, w - 20, h); g.fillStyle = '#fff'; g.fillRect(-w / 2 + 20, -5, w - 20, 10); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-w / 2 + 20, h / 2 - 8, w - 20, 8);
    },
    sharpener(g, b) {
      const s = b.r * 1.72; g.fillStyle = metal(g, s / 2); rr(g, -s / 2, -s / 2, s, s, 6); g.fill();
      g.fillStyle = '#c9d2db'; g.save(); g.rotate(-0.25); g.fillRect(-s * 0.38, -s * 0.2, s * 0.76, s * 0.34); g.strokeStyle = '#6b747e'; g.lineWidth = 1.3; g.strokeRect(-s * 0.38, -s * 0.2, s * 0.76, s * 0.34); g.restore();
      g.fillStyle = '#59626c'; g.beginPath(); g.arc(0, -s * 0.03, 3.4, 0, TAU); g.fill();
    },
    ruler(g, b) {
      const w = b.L, h = b.r * 2, k = g.createLinearGradient(0, -h / 2, 0, h / 2); k.addColorStop(0, '#f8dd8d'); k.addColorStop(1, '#d9a440');
      g.fillStyle = k; rr(g, -w / 2, -h / 2, w, h, 3); g.fill(); g.fillStyle = '#4d3510';
      for (let i = 0; i <= 50; i++) g.fillRect(-w / 2 + 10 + (i * (w - 20)) / 50 - 0.5, -h / 2, 1, i % 5 ? 5 : 10);
      g.font = '600 9px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; for (let i = 0; i <= 10; i++) g.fillText(i, -w / 2 + 10 + (i * (w - 20)) / 10, h / 2 - 4); g.textAlign = 'left';
    },
    ink(g, b) {
      const r = b.r; g.fillStyle = '#20304f'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      let k = g.createRadialGradient(-r * 0.4, -r * 0.4, 2, 0, 0, r); k.addColorStop(0, 'rgba(190,215,255,.75)'); k.addColorStop(0.5, 'rgba(70,105,170,.35)'); k.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = k; g.fill();
      k = g.createRadialGradient(-5, -6, 1, 0, 0, r * 0.6); k.addColorStop(0, '#5c6472'); k.addColorStop(1, '#15181f'); g.fillStyle = k; g.beginPath(); g.arc(0, 0, r * 0.6, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1.5; for (let i = 0; i < 20; i++) { const a = (i * TAU) / 20; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); g.lineTo(Math.cos(a) * r * 0.59, Math.sin(a) * r * 0.59); g.stroke(); }
    },
    box(g, b) {
      const w = b.L, h = b.r * 2, k = g.createLinearGradient(0, -h / 2, 0, h / 2); k.addColorStop(0, '#5fa8d8'); k.addColorStop(1, '#2b6c9b');
      g.fillStyle = k; rr(g, -w / 2, -h / 2, w, h, 16); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; rr(g, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 11); g.stroke();
      g.strokeStyle = '#ffe28a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-34, 18); g.lineTo(-34, -20); g.lineTo(8, 18); g.closePath(); g.stroke(); g.beginPath(); g.arc(36, 14, 24, Math.PI, 0); g.closePath(); g.stroke();
    },
  };

  function pen(g, type, L, r, who) { g.lineCap = 'butt'; PEN[type](g, L, r, INK[who], DARK[who]); }
  function thing(g, b) { if (b.pen) pen(g, b.type, b.L, b.r, b.who); else THING[b.type](g, b); }
  function shadow(g, b, dx, dy, al) {
    g.save(); g.translate(b.x + dx, b.y + dy); g.rotate(b.a); g.fillStyle = `rgba(20,10,0,${al})`; rr(g, -b.L / 2, -b.r, b.L, b.r * 2, b.r); g.fill(); g.restore();
  }

  /* মেঝে আর টেবিল একবার এঁকে রেখে দেওয়া হয় */
  const LOOK = {
    bench: ['#b5793f', '#8b5527', '#5b3413'], study: ['#d9b07a', '#b98a52', '#7b5528'],
    teacher: ['#6e3f22', '#4f2a14', '#2d1608'], canteen: ['#e9eef0', '#cbd5d9', '#8b989f'],
  };
  function path(g, t, k) { g.beginPath(); if (t.round) g.ellipse(0, 0, t.w / 2 + k, t.h / 2 + k, 0, 0, TAU); else g.roundRect(-t.w / 2 - k, -t.h / 2 - k, t.w + 2 * k, t.h + 2 * k, 10 + k); }
  function floor(g) {
    const R = rng(91), s = 118;
    for (let x = -14; x < 14; x++) for (let y = -14; y < 14; y++) {
      const v = Math.floor(R() * 9) - 4, d = (x + y) & 1; g.fillStyle = d ? `rgb(${92 + v},${104 + v},${99 + v})` : `rgb(${76 + v},${87 + v},${83 + v})`; g.fillRect(x * s, y * s, s - 2, s - 2);
    }
    g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 1500; i++) g.fillRect((R() - 0.5) * 3000, (R() - 0.5) * 3000, 2 + R() * 3, 2 + R() * 2);
  }
  function doodles(g, R) {
    g.strokeStyle = 'rgba(40,18,4,.5)'; g.fillStyle = 'rgba(40,18,4,.5)'; g.lineWidth = 2; g.lineCap = 'round';
    const at = (x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a); f(); g.restore(); };
    at(-250, -185, -0.15, () => { g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-30, -6, -14, -26, 0, -10); g.bezierCurveTo(14, -26, 30, -6, 0, 14); g.stroke(); });
    at(255, 185, 0.12, () => { g.font = '26px "Tiro Bangla", sans-serif'; g.fillText('ক + খ', 0, 0); });
    at(270, -170, 0.2, () => { for (const k of [0, 22]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 60); g.moveTo(-20, k + 18); g.lineTo(42, k + 18); g.stroke(); } g.font = '18px system-ui, sans-serif'; g.fillText('x', 6, 34); g.fillText('o', 28, 56); g.fillText('x', -15, 12); });
    at(-300, 170, 0.1, () => { g.font = '22px "Tiro Bangla", sans-serif'; g.fillText('১০ ক', 0, 0); g.beginPath(); g.moveTo(-4, 8); g.lineTo(52, 6); g.stroke(); });
    at(20, 215, 0, () => { for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 8, 0); g.lineTo(i * 8 + 1, 20); g.stroke(); } g.beginPath(); g.moveTo(-5, 16); g.lineTo(32, 3); g.stroke(); });
    g.strokeStyle = 'rgba(255,225,180,.16)'; g.lineWidth = 1.2; for (let i = 0; i < 34; i++) { const x = (R() - 0.5) * 860, y = (R() - 0.5) * 520, a = R() * TAU, l = 14 + R() * 70; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }
  function table(g, t, up) {
    const [c1, c2, c3] = LOOK[t.key], R = rng(t.key.length * 977 + 5);
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 40; g.shadowOffsetX = 14; g.shadowOffsetY = 20; g.fillStyle = c3; path(g, t, 0); g.fill(); g.restore();
    g.save(); g.translate(up ? -8 : 5, up ? 5 : 8); g.fillStyle = c3; path(g, t, 0); g.fill(); g.restore(); // তক্তার পুরুত্ব
    g.save(); path(g, t, 0); g.clip();
    const k = g.createLinearGradient(-t.w / 2, -t.h / 2, t.w / 2, t.h / 2); k.addColorStop(0, c1); k.addColorStop(1, c2); g.fillStyle = k; g.fillRect(-t.w, -t.h, t.w * 2, t.h * 2);
    if (t.key === 'canteen') {
      g.fillStyle = 'rgba(70,95,110,.13)'; for (let i = 0; i < 900; i++) { g.beginPath(); g.arc((R() - 0.5) * t.w, (R() - 0.5) * t.h, 0.8 + R() * 2, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(200,80,60,.55)'; g.lineWidth = 7; path(g, t, -34); g.stroke();
      g.strokeStyle = 'rgba(120,80,40,.22)'; g.lineWidth = 5; for (const [x, y] of [[-210, -110], [190, 130]]) { g.beginPath(); g.arc(x, y, 42, 0.3, 5.6); g.stroke(); } // চায়ের কাপের দাগ
    } else {
      const planks = t.key === 'bench' ? 4 : 3, ph = t.h / planks;
      for (let p = 0; p < planks; p++) {
        const y0 = -t.h / 2 + p * ph; g.fillStyle = `rgba(${p % 2 ? '255,220,170' : '30,10,0'},.07)`; g.fillRect(-t.w / 2, y0, t.w, ph);
        for (let i = 0; i < 26; i++) { // কাঠের আঁশ
          const y = y0 + R() * ph, am = 2 + R() * 6, f = 0.004 + R() * 0.008, q = R() * 9; g.strokeStyle = `rgba(45,20,5,${0.07 + R() * 0.15})`; g.lineWidth = 0.7 + R() * 1.7; g.beginPath();
          for (let x = -t.w / 2; x <= t.w / 2 + 26; x += 26) g.lineTo(x, y + Math.sin(x * f + q) * am); g.stroke();
        }
        const kx = (R() - 0.5) * t.w * 0.8, ky = y0 + ph * (0.3 + R() * 0.4); for (let i = 5; i > 0; i--) { g.strokeStyle = 'rgba(45,18,4,.26)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(kx, ky, i * 6, i * 3, 0, 0, TAU); g.stroke(); }
        if (p) { g.fillStyle = 'rgba(25,8,0,.5)'; g.fillRect(-t.w / 2, y0 - 1, t.w, 2); }
      }
      if (t.key === 'bench') doodles(g, R);
      if (t.key === 'teacher') { g.fillStyle = '#1f5a45'; rr(g, -t.w / 2 + 62, -t.h / 2 + 56, t.w - 124, t.h - 112, 14); g.fill(); g.strokeStyle = '#d3ab52'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < 1800; i++) g.fillRect((R() - 0.5) * (t.w - 130), (R() - 0.5) * (t.h - 118), 2, 2); }
      if (t.key === 'study') { g.save(); g.rotate(-0.04); g.fillStyle = 'rgba(253,252,245,.9)'; g.fillRect(-150, -205, 300, 410); g.strokeStyle = '#a9c4de'; g.lineWidth = 1; for (let y = -165; y < 200; y += 22) { g.beginPath(); g.moveTo(-150, y); g.lineTo(150, y); g.stroke(); } g.strokeStyle = '#dc7b78'; g.beginPath(); g.moveTo(-108, -205); g.lineTo(-108, 205); g.stroke(); g.restore(); }
    }
    for (const q of t.spills) { // পানি পড়ে আছে: পিছলা
      g.fillStyle = 'rgba(120,190,225,.38)'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i * TAU) / 40, w = 1 + Math.sin(a * 5 + 1) * 0.04; g.lineTo(q.x + Math.cos(a) * q.rx * w, q.y + Math.sin(a) * q.ry * w); } g.fill();
      g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 2.5; g.stroke(); g.beginPath(); g.ellipse(q.x - q.rx * 0.2, q.y - q.ry * 0.25, q.rx * 0.5, q.ry * 0.4, 0, 3.4, 4.9); g.lineWidth = 5; g.stroke();
    }
    g.restore();
    g.strokeStyle = 'rgba(255,240,210,.4)'; g.lineWidth = 3; path(g, t, -1.5); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; path(g, t, 0); g.stroke();
  }
  /* মেনুতে ছোট করে কলমের ছবি */
  function icon(cv, type, spec, who) {
    const d = Math.min(3, root.devicePixelRatio || 1); cv.width = 110 * d; cv.height = 26 * d; const g = cv.getContext('2d'), k = (106 / 190) * d; g.translate(cv.width / 2, cv.height / 2); g.scale(k, k); pen(g, type, spec.L, spec.r, who);
  }
  root.Draw = { INK, DARK, thing, shadow, floor, table, icon };
})(this);
