/* বান্দরবান এক্সপ্রেস — পৃথিবী বানানো: আসল রাস্তা, আসল পাহাড় (SRTM), জঙ্গল,
 * পাড়া, কিলোমিটার খুঁটি, বাঁকের সাইন, খাদের পাশের খুঁটি, বিদ্যুতের খুঁটি, মেঘ, নদী।
 * স্কেল ১:১ মিটার। x = পূর্ব, z = দক্ষিণ, y = সমুদ্রপৃষ্ঠ থেকে উচ্চতা। */
import * as THREE from '../../_shared/vendor/three-0.170.0.module.min.js';
import { floraGeos, floraMaterial, grassTuftTex } from './flora.js';
import { canvasTex, merge, treeGeos, shed, stiltHouse, townHouse, signTex, person } from './models.js';

/* ------------------------------------------------------------------ নয়েজ */
function hash(i, j) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z, oct) {
  let s = 0, a = 1, f = 1, n = 0;
  for (let k = 0; k < oct; k++) { s += a * vnoise(x * f + k * 17.3, z * f - k * 9.1); n += a; a *= 0.5; f *= 2.03; }
  return s / n;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ------------------------------------------------------------------ রাস্তা */
export class Road {
  constructor(flat, step) {
    const n = flat.length / 3;
    this.n = n;
    this.x = new Float32Array(n); this.z = new Float32Array(n); this.y = new Float32Array(n);
    this.fx = new Float32Array(n); this.fz = new Float32Array(n); this.s = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.x[i] = flat[i * 3]; this.z[i] = flat[i * 3 + 1]; this.y[i] = flat[i * 3 + 2]; }
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a], l = Math.hypot(dx, dz) || 1;
      this.fx[i] = dx / l; this.fz[i] = dz / l;
      if (i) this.s[i] = this.s[i - 1] + Math.hypot(this.x[i] - this.x[i - 1], this.z[i] - this.z[i - 1]);
    }
    this.len = this.s[n - 1];
    // সবচেয়ে কাছের অংশ দ্রুত খুঁজতে ২৫ মি. গ্রিড
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) { x0 = Math.min(x0, this.x[i]); x1 = Math.max(x1, this.x[i]); z0 = Math.min(z0, this.z[i]); z1 = Math.max(z1, this.z[i]); }
    this.bb = [x0, x1, z0, z1];
    const M = 420, C = 25;
    this.gx0 = x0 - M; this.gz0 = z0 - M; this.gc = C;
    this.gnx = Math.ceil((x1 - x0 + 2 * M) / C) + 1; this.gnz = Math.ceil((z1 - z0 + 2 * M) / C) + 1;
    this.cell = new Int16Array(this.gnx * this.gnz); this.cellD = new Float32Array(this.gnx * this.gnz);
    for (let j = 0; j < this.gnz; j++) for (let i = 0; i < this.gnx; i++) {
      const px = this.gx0 + (i + 0.5) * C, pz = this.gz0 + (j + 0.5) * C;
      let best = 1e18, bi = 0;
      for (let k = 0; k < n - 1; k += 2) { const dx = this.x[k] - px, dz = this.z[k] - pz, d = dx * dx + dz * dz; if (d < best) { best = d; bi = k; } }
      this.cell[j * this.gnx + i] = bi; this.cellD[j * this.gnx + i] = Math.sqrt(best);
    }
    this._q = { i: 0, t: 0, s: 0, d: 0, dist: 0, y: 0, fx: 0, fz: 1, x: 0, z: 0 };
  }
  _seg(i, px, pz, q) {
    const ax = this.x[i], az = this.z[i], ex = this.x[i + 1] - ax, ez = this.z[i + 1] - az, l2 = ex * ex + ez * ez || 1;
    let t = ((px - ax) * ex + (pz - az) * ez) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = ax + ex * t, cz = az + ez * t, dx = px - cx, dz = pz - cz, d2 = dx * dx + dz * dz;
    if (d2 < q._b) {
      const l = Math.sqrt(l2);
      q._b = d2; q.i = i; q.t = t; q.x = cx; q.z = cz;
      q.d = (dx * ez - dz * ex) / l; // বাম দিক ধনাত্মক
    }
  }
  _fin(q) {
    const i = q.i, t = q.t;
    q.dist = Math.sqrt(q._b); q.s = this.s[i] + (this.s[i + 1] - this.s[i]) * t; q.y = this.y[i] + (this.y[i + 1] - this.y[i]) * t;
    const fx = this.fx[i] + (this.fx[i + 1] - this.fx[i]) * t, fz = this.fz[i] + (this.fz[i + 1] - this.fz[i]) * t, l = Math.hypot(fx, fz) || 1;
    q.fx = fx / l; q.fz = fz / l;
    return q;
  }
  // ইঙ্গিত (আগের index) থেকে কাছাকাছি খোঁজা — গাড়ির জন্য প্রতি ফ্রেমে
  project(px, pz, hint, win, out) {
    const q = out || this._q; q._b = 1e18;
    const a = Math.max(0, hint - (win || 24)), b = Math.min(this.n - 2, hint + (win || 24));
    for (let i = a; i <= b; i++) this._seg(i, px, pz, q);
    return this._fin(q);
  }
  // যেকোনো বিন্দুর জন্য সবচেয়ে কাছের রাস্তা
  nearest(px, pz, out) {
    const q = out || this._q; q._b = 1e18;
    const ci = Math.min(this.gnx - 2, Math.max(1, Math.floor((px - this.gx0) / this.gc))), cj = Math.min(this.gnz - 2, Math.max(1, Math.floor((pz - this.gz0) / this.gc)));
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const k = this.cell[(cj + dj) * this.gnx + ci + di], a = Math.max(0, k - 7), b = Math.min(this.n - 2, k + 7);
      for (let i = a; i <= b; i++) this._seg(i, px, pz, q);
    }
    return this._fin(q);
  }
  cellDist(px, pz) {
    const ci = Math.min(this.gnx - 1, Math.max(0, Math.floor((px - this.gx0) / this.gc))), cj = Math.min(this.gnz - 1, Math.max(0, Math.floor((pz - this.gz0) / this.gc)));
    const inside = px >= this.gx0 && pz >= this.gz0 && ci < this.gnx - 1 && cj < this.gnz - 1;
    return inside ? this.cellD[cj * this.gnx + ci] : 1e6;
  }
  at(s, out) {
    s = Math.max(0, Math.min(this.len - 0.01, s));
    let lo = 0, hi = this.n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.s[m] <= s) lo = m; else hi = m; }
    const t = (s - this.s[lo]) / (this.s[hi] - this.s[lo] || 1), o = out || {};
    o.i = lo; o.x = this.x[lo] + (this.x[hi] - this.x[lo]) * t; o.z = this.z[lo] + (this.z[hi] - this.z[lo]) * t; o.y = this.y[lo] + (this.y[hi] - this.y[lo]) * t;
    const fx = this.fx[lo] + (this.fx[hi] - this.fx[lo]) * t, fz = this.fz[lo] + (this.fz[hi] - this.fz[lo]) * t, l = Math.hypot(fx, fz) || 1;
    o.fx = fx / l; o.fz = fz / l;
    return o;
  }
  // i-তে বাঁকের তীব্রতা: সামনে-পেছনে ৩০ মি. এর মধ্যে দিক কতটা ঘুরল (রেডিয়ান, বামে ধনাত্মক)
  turn(i, k) {
    const a = Math.max(0, i - k), b = Math.min(this.n - 1, i + k);
    return Math.atan2(this.fx[a] * this.fz[b] - this.fz[a] * this.fx[b], this.fx[a] * this.fx[b] + this.fz[a] * this.fz[b]) * -1;
  }
}

/* ------------------------------------------------------------------ টেক্সচার */
// সিমলেস আঁকা: কিনারা পার হলে উল্টো দিকেও আঁকো
const wrapDraw = (h, y, r, f) => { f(0); if (y - r < 0) f(h); if (y + r > h) f(-h); };
const asphaltTex = (hi) => {
  const W = hi ? 512 : 256, H = W * 4, k = W / 512;
  const col = document.createElement('canvas'), bmp = document.createElement('canvas');
  col.width = bmp.width = W; col.height = bmp.height = H;
  const c = col.getContext('2d'), b = bmp.getContext('2d');
  c.fillStyle = '#58595a'; c.fillRect(0, 0, W, H); b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  // বড় দাগ: পুরোনো-নতুন পিচ, রোদে জ্বলা
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * W, y = Math.random() * H, r = (30 + Math.random() * 110) * k, l = Math.random() < 0.5;
    wrapDraw(H, y, r * 1.6, (o) => { const g = c.createRadialGradient(x, y + o, 0, x, y + o, r); g.addColorStop(0, l ? 'rgba(130,128,122,.22)' : 'rgba(30,31,33,.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y + o, r, r * 1.6, 0, 0, 7); c.fill(); });
  }
  // চাকার দাগ: দুই লেনে দুটো করে মসৃণ কালচে পথ, মাঝে তেলের রেখা
  for (const u of [0.13, 0.36, 0.64, 0.87]) {
    const g = c.createLinearGradient((u - 0.07) * W, 0, (u + 0.07) * W, 0);
    g.addColorStop(0, 'rgba(25,25,27,0)'); g.addColorStop(0.5, 'rgba(25,25,27,.32)'); g.addColorStop(1, 'rgba(25,25,27,0)');
    c.fillStyle = g; c.fillRect((u - 0.07) * W, 0, 0.14 * W, H);
    const gb = b.createLinearGradient((u - 0.06) * W, 0, (u + 0.06) * W, 0);
    gb.addColorStop(0, 'rgba(128,128,128,0)'); gb.addColorStop(0.5, 'rgba(128,128,128,.7)'); gb.addColorStop(1, 'rgba(128,128,128,0)');
    b.fillStyle = gb; b.fillRect((u - 0.06) * W, 0, 0.12 * W, H);
  }
  for (const u of [0.25, 0.75]) { c.fillStyle = 'rgba(20,18,16,.18)'; c.fillRect((u - 0.03) * W, 0, 0.06 * W, H); }
  // নুড়ি-পাথরের দানা (রং আর উঁচু-নিচু দুটোতেই)
  const ci = c.getImageData(0, 0, W, H), bi = b.getImageData(0, 0, W, H), cd = ci.data, bd = bi.data;
  for (let i = 0; i < cd.length; i += 4) {
    const n = Math.random(), m = (n - 0.5) * 26 + (n > 0.985 ? 55 : 0) - (n < 0.02 ? 30 : 0);
    cd[i] += m; cd[i + 1] += m; cd[i + 2] += m * 0.95;
    const e = (Math.random() - 0.5) * 90 + (n > 0.985 ? 60 : 0) - (n < 0.03 ? 70 : 0); bd[i] = bd[i + 1] = bd[i + 2] = Math.max(0, Math.min(255, bd[i] + e));
  }
  c.putImageData(ci, 0, 0); b.putImageData(bi, 0, 0);
  // ফাটল
  const crack = (x, y, len, ang, w) => {
    for (const [ctx, st] of [[c, 'rgba(18,18,18,.75)'], [b, 'rgba(0,0,0,.9)']]) {
      wrapDraw(H, y, len, (o) => {
        ctx.strokeStyle = st; ctx.lineWidth = w * k; ctx.beginPath(); let px = x, py = y + o, a = ang; ctx.moveTo(px, py);
        const steps = Math.ceil(len / (6 * k));
        for (let j = 0; j < steps; j++) { a += (Math.random() - 0.5) * 0.9; px += Math.cos(a) * 6 * k; py += Math.sin(a) * 6 * k; ctx.lineTo(px, py); }
        ctx.stroke();
      });
    }
  };
  for (let i = 0; i < 26; i++) crack((Math.random() < 0.5 ? 0.06 + Math.random() * 0.1 : 0.84 + Math.random() * 0.1) * W, Math.random() * H, (80 + Math.random() * 220) * k, Math.PI / 2 + (Math.random() - 0.5) * 0.4, 1.4);
  for (let i = 0; i < 20; i++) crack(Math.random() * W, Math.random() * H, (30 + Math.random() * 90) * k, Math.random() * 6.3, 1.1);
  // কিনারার সাদা দাগ (ক্ষয়ে যাওয়া) আর মাঝখানের ভাঙা দাগ (৩ মি. দাগ, ৩ মি. ফাঁক)
  const paint = (x, y, w, h) => {
    c.fillStyle = 'rgba(226,224,212,.82)'; c.fillRect(x, y, w, h);
    const id = c.getImageData(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h)), dd = id.data;
    for (let i = 0; i < dd.length; i += 4) if (Math.random() < 0.35) { dd[i] -= 70; dd[i + 1] -= 70; dd[i + 2] -= 70; }
    c.putImageData(id, Math.floor(x), Math.floor(y));
  };
  for (const u of [0.045, 0.955]) for (let y = 0; y < H; y += 32 * k) if (Math.random() > 0.12) paint(u * W - 5 * k, y, 10 * k, 32 * k + 1);
  for (let j = 0; j < 4; j++) paint(W / 2 - 5 * k, j * (H / 4), 10 * k, H / 8);
  const map = new THREE.CanvasTexture(col), bump = new THREE.CanvasTexture(bmp);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; }
  return { map, bump };
};
// ইটের সোলিং (রাস্তার দুই পাশে): আড়াআড়ি বিছানো ইট, জোড়া সরানো সারি, বাইরের কিনারায় খাড়া করে বসানো ইটের সারি।
// u: পিচের নিচ (০) থেকে কাঁধের বাইরের কিনারা (১), মোট BW মিটার; v: রাস্তা বরাবর, প্রতি টাইলে ROWS × ০.১২ মি.
const BRICK = { BW: 1.65, ROWS: 32, ROW: 0.12, EDGE: 0.925 };
const brickTex = (hi) => {
  const W = hi ? 256 : 128, PX = W / BRICK.BW, RH = Math.round(BRICK.ROW * PX), H = RH * BRICK.ROWS;
  const col = document.createElement('canvas'), bmp = document.createElement('canvas');
  col.width = bmp.width = W; col.height = bmp.height = H;
  const c = col.getContext('2d'), b = bmp.getContext('2d'), R = Math.random;
  // জোড়ার ফাঁক: কাদা-মাটি
  c.fillStyle = '#4a3324'; c.fillRect(0, 0, W, H); b.fillStyle = '#2a2a2a'; b.fillRect(0, 0, W, H);
  const brick = (x, y, w, h) => {
    const g = 0.8 + R() * 0.35, roll = R();
    if (roll < 0.035) { // ইট নেই: মাটি আর পানি জমা
      c.fillStyle = R() < 0.5 ? '#6b4a33' : '#5d5548'; c.fillRect(x + 1, y + 1, w - 2, h - 2);
      b.fillStyle = '#101010'; b.fillRect(x + 1, y + 1, w - 2, h - 2); return;
    }
    const hue = 6 + R() * 14, sat = 38 + R() * 24, lig = (30 + R() * 16) * g;
    const inset = () => 1 + R() * 1.6, x0 = x + inset(), y0 = y + inset(), x1 = x + w - inset(), y1 = y + h - inset();
    c.fillStyle = `hsl(${hue},${sat}%,${lig}%)`;
    c.beginPath(); c.moveTo(x0 + R() * 2, y0); c.lineTo(x1, y0 + R() * 1.5); c.lineTo(x1 - R() * 2, y1); c.lineTo(x0, y1 - R() * 1.5); c.closePath(); c.fill();
    b.fillStyle = `rgb(${190 + R() * 50 | 0},${190},${190})`; b.fillRect(x0, y0, x1 - x0, y1 - y0);
    // পোড়া দাগ, দানা, ক্ষয়ে যাওয়া কোণা
    for (let k = 0; k < (w * h) / 6; k++) { const l = R(); c.fillStyle = l < 0.5 ? 'rgba(40,18,10,.22)' : 'rgba(230,170,130,.16)'; c.fillRect(x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), 1, 1); }
    if (R() < 0.3) { c.fillStyle = 'rgba(30,14,8,.3)'; c.fillRect(x0, y0, (x1 - x0) * (0.3 + R() * 0.5), y1 - y0); }
    if (R() < 0.35) { c.fillStyle = '#4a3324'; const cx = R() < 0.5 ? x0 : x1 - 3, cy = R() < 0.5 ? y0 : y1 - 3; c.beginPath(); c.arc(cx + 1.5, cy + 1.5, 2 + R() * 2, 0, 7); c.fill(); b.fillStyle = '#303030'; b.fillRect(cx, cy, 3, 3); }
    if (R() < 0.08) { c.strokeStyle = 'rgba(35,20,12,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0 + (x1 - x0) * R(), y0); c.lineTo(x0 + (x1 - x0) * R(), y1); c.stroke(); b.strokeStyle = '#202020'; b.beginPath(); b.moveTo(x0 + (x1 - x0) / 2, y0); b.lineTo(x0 + (x1 - x0) / 2, y1); b.stroke(); }
  };
  const edgeX = Math.round(BRICK.EDGE * W), BL = Math.round(0.24 * PX);
  // আড়াআড়ি ইট: প্রতি সারিতে অর্ধেক ইট সরানো
  for (let r = 0; r < BRICK.ROWS; r++) {
    const y = r * RH;
    for (let x = r % 2 ? -BL / 2 : 0; x < edgeX; x += BL) { const x0 = Math.max(0, x), x1 = Math.min(edgeX - 1, x + BL); if (x1 - x0 > 4) brick(x0, y, x1 - x0, RH); }
  }
  // কিনারার খাড়া ইট: রাস্তা বরাবর লম্বা
  for (let y = 0; y < H; y += RH * 2) brick(edgeX + 1, y, W - edgeX - 1, RH * 2);
  // ফাঁকে ঘাস, ভেতরে পিচের ছিটা আর ধুলা, বাইরে কাদা
  for (let k = 0; k < W * H / 90; k++) { const x = R() * W, y = R() * H; c.fillStyle = `rgba(${70 + R() * 40 | 0},${110 + R() * 50 | 0},${40},${0.5 + R() * 0.4})`; c.fillRect(x, y, 1, 2 + R() * 3); }
  for (let k = 0; k < 18; k++) { const y = R() * H, l = 20 + R() * 80; c.fillStyle = 'rgba(45,45,47,.55)'; c.fillRect(0, y, 4 + R() * W * 0.08, l); b.fillStyle = 'rgba(100,100,100,.6)'; b.fillRect(0, y, 4 + R() * W * 0.06, l); }
  const dust = c.createLinearGradient(0, 0, W, 0);
  dust.addColorStop(0, 'rgba(150,140,125,.28)'); dust.addColorStop(0.35, 'rgba(170,135,105,.12)'); dust.addColorStop(0.8, 'rgba(120,80,55,.18)'); dust.addColorStop(1, 'rgba(90,60,40,.35)');
  c.fillStyle = dust; c.fillRect(0, 0, W, H);
  for (let k = 0; k < 14; k++) { const y = R() * H, x = W * (0.55 + R() * 0.4), r = 6 + R() * 16; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(105,70,45,.55)'); g.addColorStop(1, 'rgba(105,70,45,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  const map = new THREE.CanvasTexture(col), bump = new THREE.CanvasTexture(bmp);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; }
  return { map, bump, len: BRICK.ROWS * BRICK.ROW };
};
const concreteTex = () => canvasTex(128, 128, (c, w, h) => {
  c.fillStyle = '#a9a69d'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) { const v = 130 + Math.random() * 70; c.fillStyle = `rgba(${v},${v - 3},${v - 10},.5)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  // শ্যাওলা, মাটির দাগ (নিচের দিকে বেশি)
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(${50 + Math.random() * 30},${80 + Math.random() * 40},${35},${0.25 + Math.random() * 0.3})`; c.beginPath(); c.arc(w * (0.3 + Math.random() * 0.5), Math.random() * h, 3 + Math.random() * 9, 0, 7); c.fill(); }
  for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(120,80,50,.35)'; c.fillRect(w * (0.35 + Math.random() * 0.25), Math.random() * h, 4 + Math.random() * 8, 3 + Math.random() * 6); }
  c.fillStyle = 'rgba(60,60,58,.6)'; c.fillRect(0, 0, w, 2); // জোড়া
}, true);
const parapetTex = () => canvasTex(256, 64, (c, w, h) => {
  // ২.৫ মি. করে সাদা আর কালো রং, রং উঠে গেছে, নিচে কাদার ছিটা
  c.fillStyle = '#e9e6dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d1d1d'; c.fillRect(0, 0, w / 2, h);
  for (let i = 0; i < 1500; i++) { const x = Math.random() * w, y = Math.random() * h, v = 120 + Math.random() * 60; c.fillStyle = Math.random() < 0.5 ? `rgba(${v},${v},${v - 8},.45)` : 'rgba(255,255,255,.15)'; c.fillRect(x, y, 2, 2); }
  for (let i = 0; i < 110; i++) { c.fillStyle = `rgba(130,85,50,${0.2 + Math.random() * 0.4})`; c.fillRect(Math.random() * w, h * 0.65 + Math.random() * h * 0.35, 2 + Math.random() * 4, 2 + Math.random() * 5); }
  for (let i = 0; i < 20; i++) { c.fillStyle = 'rgba(70,95,45,.35)'; c.beginPath(); c.arc(Math.random() * w, h * (0.7 + Math.random() * 0.3), 3 + Math.random() * 6, 0, 7); c.fill(); }
  c.fillStyle = '#cfcbc0'; c.fillRect(0, h - 3, w, 3); // উপরের কিনারা
}, true);
// রাস্তার ছাপের অ্যাটলাস: ৪×২ টাইল
const decalTex = () => canvasTex(1024, 512, (c, W, H) => {
  const T = 256;
  const blob = (cx, cy, r, jag, fill) => { c.fillStyle = fill; c.beginPath(); for (let a = 0; a <= 40; a++) { const t = (a / 40) * Math.PI * 2, rr = r * (1 - jag + Math.random() * jag * 2); c.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr * 1.0); } c.fill(); };
  const tile = (n, f) => { c.save(); c.translate((n % 4) * T, Math.floor(n / 4) * T); c.beginPath(); c.rect(0, 0, T, T); c.clip(); f(); c.restore(); };
  // ০: নতুন পিচের তালি (কালো, কিনারায় আলকাতরার রেখা)
  tile(0, () => { c.fillStyle = 'rgba(32,32,34,.92)'; c.fillRect(18, 10, T - 36, T - 20); c.strokeStyle = 'rgba(12,12,12,.9)'; c.lineWidth = 6; c.strokeRect(18, 10, T - 36, T - 20);
    for (let i = 0; i < 900; i++) { const v = 40 + Math.random() * 40; c.fillStyle = `rgba(${v},${v},${v},.6)`; c.fillRect(20 + Math.random() * (T - 40), 12 + Math.random() * (T - 24), 2, 2); } });
  // ১: গর্ত (ভেতরে কাদা-পানি, কিনারায় ভাঙা পিচ)
  tile(1, () => { blob(T / 2, T / 2, 100, 0.25, 'rgba(70,58,46,.95)'); blob(T / 2, T / 2, 78, 0.2, 'rgba(92,72,52,.95)'); blob(T / 2 + 8, T / 2 + 6, 46, 0.25, 'rgba(95,110,115,.75)');
    for (let i = 0; i < 40; i++) { const a = Math.random() * 7, r = 95 + Math.random() * 20; c.fillStyle = 'rgba(40,40,40,.8)'; c.fillRect(T / 2 + Math.cos(a) * r, T / 2 + Math.sin(a) * r, 5, 5); } });
  // ২: কুমিরের চামড়ার মতো ফাটল
  tile(2, () => { c.strokeStyle = 'rgba(15,15,15,.8)'; c.lineWidth = 2.5;
    for (let i = 0; i < 26; i++) { c.beginPath(); let x = 30 + Math.random() * (T - 60), y = 30 + Math.random() * (T - 60); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.5) * 60; c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = 'rgba(30,30,30,.25)'; c.fillRect(20, 20, T - 40, T - 40); });
  // ৩: ঝরা পাতা
  tile(3, () => { for (let i = 0; i < 70; i++) { const x = 20 + Math.random() * (T - 40), y = Math.random() * T, h = Math.random();
    c.fillStyle = h < 0.4 ? 'rgba(150,95,40,.9)' : h < 0.7 ? 'rgba(120,120,50,.9)' : 'rgba(90,60,35,.9)'; c.save(); c.translate(x, y); c.rotate(Math.random() * 6); c.beginPath(); c.ellipse(0, 0, 9, 4, 0, 0, 7); c.fill(); c.restore(); } });
  // ৪: বৃষ্টিতে নেমে আসা মাটি-নুড়ি (পাশ থেকে ছড়ানো)
  tile(4, () => { for (let i = 0; i < 1400; i++) { const x = Math.random() * T, y = Math.random() * T, d = Math.abs(x - T / 2) / (T / 2), p = Math.max(0, 1 - d) * 0.9;
    if (Math.random() < p) { c.fillStyle = Math.random() < 0.6 ? 'rgba(140,90,55,.75)' : 'rgba(150,145,135,.8)'; const s = 2 + Math.random() * 4; c.fillRect(x, y, s, s); } } });
  // ৫: তেলের দাগ
  tile(5, () => { for (let i = 0; i < 5; i++) { const g = c.createRadialGradient(T / 2 + (Math.random() - 0.5) * 60, T / 2 + (Math.random() - 0.5) * 60, 0, T / 2, T / 2, 70 + Math.random() * 40); g.addColorStop(0, 'rgba(15,15,18,.5)'); g.addColorStop(1, 'rgba(15,15,18,0)'); c.fillStyle = g; c.fillRect(0, 0, T, T); } });
  // ৬: টায়ারের ঘষার কালো দাগ
  tile(6, () => { for (const x of [0.25, 0.75]) { const g = c.createLinearGradient(x * T - 26, 0, x * T + 26, 0); g.addColorStop(0, 'rgba(10,10,10,0)'); g.addColorStop(0.5, 'rgba(10,10,10,.55)'); g.addColorStop(1, 'rgba(10,10,10,0)'); c.fillStyle = g; c.fillRect(x * T - 26, 0, 52, T); } });
  // ৭: কাদা-পানি জমা (আকাশের আলো পড়ে)
  tile(7, () => { blob(T / 2, T / 2, 105, 0.22, 'rgba(105,80,55,.7)'); blob(T / 2, T / 2, 80, 0.25, 'rgba(120,135,140,.75)'); blob(T / 2 - 15, T / 2 - 10, 30, 0.3, 'rgba(175,190,195,.55)'); });
});
const humpTex = () => canvasTex(64, 16, (c, w, h) => { c.fillStyle = '#f0c419'; c.fillRect(0, 0, w, h); c.fillStyle = '#151515'; c.fillRect(0, 0, w / 2, h);
  for (let i = 0; i < 200; i++) { c.fillStyle = 'rgba(80,80,80,.4)'; c.fillRect(Math.random() * w, Math.random() * h, 1, 1); } }, true);
const grassTex = () => canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#b9b9b9'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { const v = 150 + Math.random() * 105; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(Math.random() * w, Math.random() * h, 1.5, 3); }
  for (let i = 0; i < 60; i++) { const v = 120 + Math.random() * 40; c.fillStyle = `rgba(${v},${v},${v},.5)`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 0, Math.PI * 2); c.fill(); }
}, true);
const cloudTex = () => canvasTex(256, 256, (c, w, h) => {
  for (let i = 0; i < 26; i++) {
    const x = w / 2 + (Math.random() - 0.5) * w * 0.5, y = h / 2 + (Math.random() - 0.5) * h * 0.3, r = 30 + Math.random() * 60;
    const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  }
});
const stripeTex = () => canvasTex(16, 64, (c, w, h) => { c.fillStyle = '#f4f4ef'; c.fillRect(0, 0, w, h); c.fillStyle = '#151515'; for (let y = 0; y < h; y += 21) c.fillRect(0, y, w, 10); });
const fallTex = () => canvasTex(64, 256, (c, w, h) => {
  c.fillStyle = 'rgba(220,240,250,.85)'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) { c.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.6})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 12 + Math.random() * 30); }
  for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(150,190,210,.5)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 20); }
}, true);

// পাহাড়ের মাটি: ল্যাটেরাইটের স্তর (খাড়া ঢালে ত্রিমুখী ম্যাপিং), নুড়ি, শিকড়
const soilTex = () => canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#9a5a36'; c.fillRect(0, 0, w, h);
  // আনুভূমিক স্তর (সিমলেস: সাইন দিয়ে ঢেউ)
  for (let y = 0; y < h; y += 2) {
    const t = y / h, band = Math.sin(t * Math.PI * 2 * 5) * 0.5 + Math.sin(t * Math.PI * 2 * 13 + 1.3) * 0.3 + Math.sin(t * Math.PI * 2 * 29) * 0.2;
    const r = 150 + band * 26, g = 88 + band * 18, b = 52 + band * 10;
    c.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},.55)`; c.fillRect(0, y, w, 2);
  }
  for (let i = 0; i < 2600; i++) { const v = Math.random(); c.fillStyle = v < 0.5 ? `rgba(70,35,20,${0.15 + Math.random() * 0.3})` : `rgba(215,160,110,${0.1 + Math.random() * 0.25})`; const s = 1 + Math.random() * 2.5; c.fillRect(Math.random() * w, Math.random() * h, s, s); }
  // নুড়ি-পাথর
  for (let i = 0; i < 70; i++) { const x = Math.random() * w, y = Math.random() * h, r = 2 + Math.random() * 4, v = 120 + Math.random() * 70;
    for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { c.fillStyle = `rgb(${v},${v - 12},${v - 25})`; c.beginPath(); c.ellipse(x + ox, y + oy, r, r * 0.7, Math.random(), 0, 7); c.fill(); } }
  // শিকড় আর পানির দাগ
  c.strokeStyle = 'rgba(60,35,20,.5)'; c.lineWidth = 1.2;
  for (let i = 0; i < 12; i++) { let x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (Math.random() - 0.5) * 14; y += 4 + Math.random() * 8; c.lineTo(x, y); } c.stroke(); }
  for (let i = 0; i < 8; i++) { const x = Math.random() * w; const g = c.createLinearGradient(x - 6, 0, x + 6, 0); g.addColorStop(0, 'rgba(60,30,15,0)'); g.addColorStop(0.5, 'rgba(60,30,15,.25)'); g.addColorStop(1, 'rgba(60,30,15,0)'); c.fillStyle = g; c.fillRect(x - 6, 0, 12, h); }
}, true);
// বড় মাপের আলো-ছায়া (ঘাসের টাইল যেন একঘেয়ে না দেখায়) — সিমলেস দাগ
const macroTex = () => canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 10 + Math.random() * 50, l = Math.random() < 0.5;
    for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) {
      const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      g.addColorStop(0, l ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.22)'); g.addColorStop(1, 'rgba(128,128,128,0)');
      c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
}, true);
// মাটির উপকরণে শেডার যোগ: ঢাল আর ল্যাটেরাইট রং দেখে মাটি, বড় আলো-ছায়া, ঘাসের দুই মাপ
function hillMaterial(map) {
  const soil = soilTex(), macro = macroTex();
  macro.colorSpace = THREE.NoColorSpace;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, map });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSoil = { value: soil }; sh.uniforms.uMacro = { value: macro };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uSoil; uniform sampler2D uMacro; varying vec3 vWP; varying vec3 vWN;')
      .replace('#include <map_fragment>', `#ifdef USE_MAP
  vec3 g1 = texture2D(map, vMapUv).rgb, g2 = texture2D(map, vMapUv * 0.21 + 0.37).rgb;
  diffuseColor.rgb *= mix(g1, g2, 0.5);
#endif`)
      .replace('#include <color_fragment>', `
  vec3 gr = diffuseColor.rgb * vColor;
  float mac = texture2D(uMacro, vWP.xz / 260.0).r, mac2 = texture2D(uMacro, vWP.xz / 57.0 + 0.5).r;
  gr *= 0.7 + mac * 0.45 + (mac2 - 0.5) * 0.25;
  vec3 n = normalize(vWN), an = pow(abs(n), vec3(4.0)); an /= (an.x + an.y + an.z);
  vec3 so = texture2D(uSoil, vWP.zy * 0.2).rgb * an.x + texture2D(uSoil, vWP.xz * 0.2).rgb * an.y + texture2D(uSoil, vWP.xy * 0.2).rgb * an.z;
  float steep = 1.0 - n.y;
  float lat = smoothstep(0.02, 0.16, vColor.r - vColor.g);           // রাস্তার পাশের কাটা ঢাল (লাল রং দেওয়া)
  float slide = smoothstep(0.5, 0.72, steep + (mac2 - 0.5) * 0.5) * 0.75; // খুব খাড়া ঢালে ভূমিধসের মাটি
  diffuseColor.rgb = mix(gr, so * (0.75 + mac * 0.4), max(lat, slide));`);
  };
  return m;
}
const paintG = (geo, color) => { const c = new THREE.Color(color), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo.index ? geo.toNonIndexed() : geo; };

/* ------------------------------------------------------------------ পৃথিবী */
export function buildWorld(scene, R, meta, skyCfg, ROAD, quality, osm) {
  const road = new Road(R.road, 5), dem = R.dem, hi = quality === 'high';
  const W2 = ROAD.W / 2, SH = W2 + ROAD.SHOULDER, FLAT = SH + 1.6, BLEND = 16;
  const seed = [...meta.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7);
  const rand = rng(seed);
  const world = { road, anim: [], stops: [], bends: [], meta };

  // গড় উচ্চতা (দূরের পাহাড় বানাতে)
  let mean = 0; for (let i = 0; i < road.n; i++) mean += road.y[i]; mean /= road.n;
  let demMin = 1e9; for (const v of dem.h) demMin = Math.min(demMin, v);

  const demAt = (x, z) => {
    const u = Math.min(dem.nx - 1.001, Math.max(0, (x - dem.x0) / dem.grid)), v = Math.min(dem.nz - 1.001, Math.max(0, (z - dem.z0) / dem.grid));
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, H = dem.h, nx = dem.nx;
    const a = H[j * nx + i], b = H[j * nx + i + 1], c = H[(j + 1) * nx + i], d = H[(j + 1) * nx + i + 1];
    return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv;
  };
  const outside = (x, z) => {
    const ex = Math.max(dem.x0 - x, x - (dem.x0 + (dem.nx - 1) * dem.grid), 0), ez = Math.max(dem.z0 - z, z - (dem.z0 + (dem.nz - 1) * dem.grid), 0);
    return Math.hypot(ex, ez);
  };
  // দূরের পাহাড়: বান্দরবানের মতো সারি সারি শিরা
  const ridges = (x, z) => { const r = fbm(x / 1000, z / 1000, 4); return mean - 170 + Math.pow(r, 1.5) * 560 + fbm(x / 260, z / 260, 3) * 70; }; // গোল মাথার বনভরা পাহাড়
  const base = (x, z) => {
    let h = demAt(x, z) + (fbm(x / 80, z / 80, 3) - 0.5) * 16 + (fbm(x / 20, z / 20, 2) - 0.5) * 3;
    const o = outside(x, z);
    if (o > 0) h = h + (ridges(x, z) - h) * smooth(0, 700, o);
    return h;
  };
  const qq = { i: 0 };
  // রাস্তার কাছে মাটি কেটে/ভরাট করে রাস্তার উচ্চতায় আনা
  const heightAt = (x, z, q) => {
    q = q || road.nearest(x, z, qq);
    if (q.dist < FLAT) return q.y - 0.2;
    const w = Math.pow(smooth(FLAT, FLAT + BLEND, q.dist), 1.5);
    return q.y - 0.2 + (base(x, z) - (q.y - 0.2)) * w;
  };
  world.heightAt = heightAt;
  const pq = { i: 0 };
  // গাড়ির নিচের মাটি: রাস্তার উপর হলে রাস্তার উচ্চতা
  world.groundAt = (x, z, hint) => {
    const q = hint === undefined ? road.nearest(x, z, pq) : road.project(x, z, hint, 30, pq);
    let hump = 0;
    if (world.humps && q.dist <= W2 + 0.3) for (const hs of world.humps) { const u = (q.s - hs) / 1.6; if (u > -0.5 && u < 0.5) hump = 0.08 * Math.cos(u * Math.PI) ** 2; }
    if (q.dist <= W2) return q.y + hump;
    if (q.dist <= SH) return q.y - 0.03 - 0.025 * (q.dist - W2) / ROAD.SHOULDER;
    if (q.dist > 60) return heightAt(x, z);
    return heightAt(x, z, q);
  };

  /* ---------- কাছের মাটি: ৫–৭ মি. গ্রিড, রাস্তা থেকে RAD মি. পর্যন্ত */
  const G = hi ? 5 : 7, RAD = hi ? 250 : 200;
  const tex = grassTex(); tex.repeat.set(1, 1);
  const terrainMat = hillMaterial(tex);
  {
    const [bx0, bx1, bz0, bz1] = road.bb, x0 = bx0 - RAD - G, z0 = bz0 - RAD - G;
    const nx = Math.ceil((bx1 - bx0 + 2 * RAD + 2 * G) / G) + 1, nz = Math.ceil((bz1 - bz0 + 2 * RAD + 2 * G) / G) + 1;
    const idx = new Int32Array(nx * nz).fill(-1), pos = [], col = [], uv = [], dist = [], ry = [];
    const q = { i: 0 };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * G, z = z0 + j * G;
      if (road.cellDist(x, z) > RAD + 40) continue;
      road.nearest(x, z, q);
      if (q.dist > RAD + G * 1.5) continue;
      idx[j * nx + i] = pos.length / 3;
      pos.push(x, heightAt(x, z, q), z); uv.push(x / 7, z / 7); dist.push(q.dist); ry.push(q.y);
    }
    const ind = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = idx[j * nx + i], b = idx[j * nx + i + 1], c = idx[(j + 1) * nx + i], d = idx[(j + 1) * nx + i + 1];
      if (a < 0 || b < 0 || c < 0 || d < 0) continue;
      ind.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ind); geo.computeVertexNormals();
    const nrm = geo.attributes.normal.array, C = new THREE.Color(), tmp = new THREE.Color();
    const DIRT = new THREE.Color(0x8b5e3c), LAT = new THREE.Color(0xa4532f), G1 = new THREE.Color(0x355f25), G2 = new THREE.Color(0x62903a), JUM = new THREE.Color(0xa59a55), JUM2 = new THREE.Color(0x7fa83f);
    for (let k = 0; k < pos.length / 3; k++) {
      const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2], ny = nrm[k * 3 + 1], d = dist[k];
      C.copy(G1).lerp(G2, fbm(x / 55, z / 55, 3));
      const jn = fbm(x / 150 + 40, z / 150 - 13, 2);
      if (jn > 0.64 && ny > 0.7) C.lerp(jn > 0.7 ? JUM : JUM2, smooth(0.64, 0.7, jn) * 0.85);
      if (ny < 0.62) C.lerp(tmp.set(0x4a5a2a), 0.4);
      if (d < BLEND + FLAT && y > ry[k] + 1 && ny < 0.82) C.lerp(LAT, smooth(0.82, 0.55, ny) * (1 - smooth(FLAT, FLAT + BLEND, d)) * 1.2);
      if (d < FLAT + 1) C.lerp(DIRT, 0.85);
      col.push(C.r, C.g, C.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(geo, terrainMat); mesh.receiveShadow = true; scene.add(mesh);
    world.terrainVerts = pos.length / 3;
  }

  /* ---------- দূরের মাটি: বড় গ্রিড, কাছের জায়গায় নিচে নামানো যাতে কাছেরটা দেখা যায় */
  {
    const [bx0, bx1, bz0, bz1] = road.bb, EXT = 2600, FG = hi ? 50 : 70;
    const x0 = bx0 - EXT, z0 = bz0 - EXT, nx = Math.ceil((bx1 - bx0 + 2 * EXT) / FG) + 1, nz = Math.ceil((bz1 - bz0 + 2 * EXT) / FG) + 1;
    const geo = new THREE.PlaneGeometry((nx - 1) * FG, (nz - 1) * FG, nx - 1, nz - 1); geo.rotateX(-Math.PI / 2);
    geo.translate(x0 + ((nx - 1) * FG) / 2, 0, z0 + ((nz - 1) * FG) / 2);
    const p = geo.attributes.position, col = [], C = new THREE.Color(), G1 = new THREE.Color(0x2f5a24), G2 = new THREE.Color(0x587f36), q = { i: 0 };
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), z = p.getZ(k), cd = road.cellDist(x, z);
      let h = base(x, z);
      if (cd < RAD + 120) { road.nearest(x, z, q); h = (q.dist < RAD + 70 ? heightAt(x, z, q) : h) - 40 * (1 - smooth(RAD - 50, RAD + 60, q.dist)); }
      p.setY(k, h);
      C.copy(G1).lerp(G2, fbm(x / 300, z / 300, 2)); col.push(C.r, C.g, C.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const uvs = geo.attributes.uv; for (let k = 0; k < uvs.count; k++) uvs.setXY(k, p.getX(k) / 7, p.getZ(k) / 7);
    scene.add(new THREE.Mesh(geo, terrainMat));
  }

  /* ---------- পাহাড়ের গায়ে পাথর, দূরের চূড়ায় জুম ঘর */
  {
    const rr = rng(seed + 41), q = { i: 0 }, m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
    const rg = new THREE.DodecahedronGeometry(1, 1), rp = rg.attributes.position;
    for (let i = 0; i < rp.count; i++) { const k = 0.8 + 0.35 * Math.sin(rp.getX(i) * 5.1 + rp.getZ(i) * 3.3); rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k * 0.7, rp.getZ(i) * k); }
    rg.computeVertexNormals();
    const MAXR = hi ? 260 : 120, rocks = new THREE.InstancedMesh(rg, new THREE.MeshLambertMaterial({ color: 0xffffff }), MAXR);
    let n = 0;
    for (let t = 0; t < MAXR * 12 && n < MAXR; t++) {
      const s = rr() * road.len, o = road.at(s), side = rr() < 0.5 ? 1 : -1, d = SH + 3 + rr() * 110;
      const x = o.x + o.fz * d * side, z = o.z - o.fx * d * side;
      road.nearest(x, z, q); if (q.dist < SH + 2.5) continue;
      const h = heightAt(x, z, q), hx = heightAt(x + 2, z, q) - h, hz = heightAt(x, z + 2, q) - h, slope = Math.hypot(hx, hz) / 2;
      if (slope < 0.35 && rr() < 0.85) continue; // বেশিরভাগ পাথর খাড়া ঢালে
      const sc = 0.6 + rr() * rr() * 2.2;
      qn.setFromEuler(e.set(rr() * 0.6, rr() * 6.3, rr() * 0.6));
      rocks.setMatrixAt(n, m4.compose(new THREE.Vector3(x, h - sc * 0.25, z), qn, new THREE.Vector3(sc * (0.8 + rr() * 0.6), sc, sc * (0.8 + rr() * 0.6))));
      rocks.setColorAt(n++, col.setHSL(0.07 + rr() * 0.05, 0.14 + rr() * 0.14, 0.2 + rr() * 0.12));
    }
    rocks.count = n; rocks.castShadow = true; rocks.receiveShadow = true; scene.add(rocks);
    // দূরের চূড়ায় ছোট জুম ঘর (মাচাং), পাশে ধোঁয়ার রেখা নয় — শুধু ঘর
    const hutG = merge([
      paintG(new THREE.BoxGeometry(3, 2, 2.4).translate(0, 2.6, 0), 0xc9b27a),
      paintG(new THREE.ConeGeometry(2.6, 1.6, 4).rotateY(Math.PI / 4).scale(1.15, 1, 0.95).translate(0, 4.4, 0), 0x9c8650),
      paintG(new THREE.BoxGeometry(0.2, 1.6, 0.2).translate(-1.3, 0.8, -1), 0x5a4030), paintG(new THREE.BoxGeometry(0.2, 1.6, 0.2).translate(1.3, 0.8, -1), 0x5a4030),
      paintG(new THREE.BoxGeometry(0.2, 1.6, 0.2).translate(-1.3, 0.8, 1), 0x5a4030), paintG(new THREE.BoxGeometry(0.2, 1.6, 0.2).translate(1.3, 0.8, 1), 0x5a4030),
    ]);
    const huts = new THREE.InstancedMesh(hutG, new THREE.MeshLambertMaterial({ vertexColors: true }), 16);
    let hn = 0;
    for (let t = 0; t < 900 && hn < 16; t++) {
      const s = rr() * road.len, o = road.at(s), side = rr() < 0.5 ? 1 : -1, d = 160 + rr() * 900;
      const x = o.x + o.fz * d * side, z = o.z - o.fx * d * side;
      if (road.cellDist(x, z) < 120) continue;
      const h = base(x, z); let top = true;
      for (let a = 0; a < 6 && top; a++) if (base(x + Math.cos(a) * 45, z + Math.sin(a) * 45) > h - 2) top = false;
      if (!top) continue;
      qn.setFromEuler(e.set(0, rr() * 6.3, 0));
      huts.setMatrixAt(hn++, m4.compose(new THREE.Vector3(x, h - 0.6, z), qn, new THREE.Vector3(1, 1, 1)));
    }
    huts.count = hn; scene.add(huts);
  }

  /* ---------- তীক্ষ্ণ বাঁক খোঁজা (অন্ধ বাঁক) */
  {
    let i = 10;
    while (i < road.n - 10) {
      const tt = road.turn(i, 6);
      if (Math.abs(tt) > 1.05) {
        let best = i, bv = Math.abs(tt);
        while (i < road.n - 10 && Math.abs(road.turn(i, 6)) > 0.8) { const v = Math.abs(road.turn(i, 6)); if (v > bv) { bv = v; best = i; } i++; }
        world.bends.push({ i: best, s: road.s[best], left: road.turn(best, 6) > 0, done: false, warned: false });
        i += 6;
      } else i++;
    }
  }

  /* ---------- রাস্তা: উঁচু মাঝখান, ভাঙা কিনারা, তালি, গর্ত, ড্রেন, প্যারাপেট, স্পিড ব্রেকার */
  {
    const n = road.n;
    // কোন পাশে পাহাড় উঠে গেছে, কোন পাশে খাদ
    const hill = new Int8Array(n * 2), drop = new Int8Array(n * 2);
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
      const side = k ? -1 : 1, lx = road.fz[i] * side, lz = -road.fx[i] * side;
      const h1 = heightAt(road.x[i] + lx * (SH + 10), road.z[i] + lz * (SH + 10)), h2 = heightAt(road.x[i] + lx * (SH + 18), road.z[i] + lz * (SH + 18));
      if (Math.max(h1, h2) > road.y[i] + 2.2) hill[i * 2 + k] = 1;
      if (Math.min(h1, h2) < road.y[i] - 3) drop[i * 2 + k] = 1;
    }
    // ছোট ফাঁক জুড়ে দাও, একা একা টুকরো বাদ
    const tidy = (arr, fill, minRun) => {
      for (let k = 0; k < 2; k++) {
        let last = -99;
        for (let i = 0; i < n; i++) if (arr[i * 2 + k]) { if (i - last > 1 && i - last <= fill) for (let j = last + 1; j < i; j++) arr[j * 2 + k] = 1; last = i; }
        let st = -1;
        for (let i = 0; i <= n; i++) {
          const on = i < n && arr[i * 2 + k];
          if (on && st < 0) st = i;
          if (!on && st >= 0) { if (i - st < minRun) for (let j = st; j < i; j++) arr[j * 2 + k] = 0; st = -1; }
        }
      }
    };
    tidy(drop, 4, 3); tidy(hill, 3, 4);
    // স্টপেজ বা বাজারের কাছে প্যারাপেট নয় (যাত্রী ওঠানামা)
    for (const st of meta.stops) for (let i = 0; i < n; i++) if (Math.abs(road.s[i] - st.s) < 22) drop[i * 2] = 0;
    world.guard = drop; world.drain = hill;

    const crown = (u) => 0.04 * (1 - Math.pow(2 * u - 1, 2)); // মাঝখান ৪ সেমি উঁচু
    const COLS = 8, ap = [], au = [], ai = [];
    for (let i = 0; i < n; i++) {
      const x = road.x[i], z = road.z[i], y = road.y[i] + 0.02, lx = road.fz[i], lz = -road.fx[i], v = road.s[i] / 24;
      // ভাঙা কিনারা: পিচ কোথাও ক্ষয়ে ভেতরে ঢুকে গেছে
      const eL = 0.18 * fbm(road.s[i] / 3.1, 1.7, 2) + (fbm(road.s[i] / 0.9, 4.2, 1) - 0.5) * 0.1;
      const eR = 0.18 * fbm(road.s[i] / 2.7, 9.3, 2) + (fbm(road.s[i] / 0.8, 7.1, 1) - 0.5) * 0.1;
      for (let c = 0; c <= COLS; c++) {
        const u = c / COLS, d = W2 - eL - u * (2 * W2 - eL - eR);
        ap.push(x + lx * d, y + crown(u) - (c === 0 || c === COLS ? 0.012 : 0), z + lz * d);
        au.push((W2 - d) / ROAD.W, v);
      }
      if (i < n - 1) for (let c = 0; c < COLS; c++) { const a = i * (COLS + 1) + c, b = a + COLS + 1; ai.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    const mesh = (pos, uv, ind, mat, shadow) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ind); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; if (shadow) m.castShadow = true; scene.add(m); return m;
    };
    const asp = asphaltTex(hi);
    mesh(ap, au, ai, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: asp.map, bumpMap: asp.bump, bumpScale: 1.6, roughness: 0.93, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));

    // কাঁধ: ইটের সোলিং, পিচের নিচ থেকে শুরু, বাইরে খাড়া ইটের কিনারা, তারপর মাটিতে নেমে যাওয়া
    {
      const bt = brickTex(hi), sp = [], su = [], si = [];
      // (রাস্তার কেন্দ্র থেকে দূরত্ব, উচ্চতা, u)
      const prof = [[W2 - 0.25, 0, 0], [W2 + 0.02, -0.03, 0.27 / 1.65], [SH - 0.125, -0.055, 0.925], [SH - 0.12, -0.03, 0.927], [SH, -0.03, 1], [SH + 0.02, -0.3, 0.93]];
      const P = prof.length;
      for (let i = 0; i < n; i++) {
        const x = road.x[i], z = road.z[i], y = road.y[i], lx = road.fz[i], lz = -road.fx[i], v = road.s[i] / bt.len;
        for (const side of [1, -1]) for (const [d, h, u] of prof) { sp.push(x + lx * d * side, y + h, z + lz * d * side); su.push(u, v); }
        if (i < n - 1) for (let k = 0; k < 2; k++) for (let c = 0; c < P - 1; c++) {
          const a = i * 2 * P + k * P + c, b = a + 2 * P;
          si.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
      mesh(sp, su, si, new THREE.MeshStandardMaterial({ map: bt.map, bumpMap: bt.bump, bumpScale: 2.2, roughness: 0.96, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    }

    // পাহাড়ের দিকে কংক্রিটের খোলা ড্রেন (বর্ষার পানি নামে)
    {
      const P = [], U = [], I = [];
      // প্রস্থচ্ছেদ: (রাস্তা থেকে দূরত্ব, উচ্চতা)
      const prof = [[0.01, -0.03], [0.02, 0.04], [0.14, 0.04], [0.2, -0.16], [0.5, -0.16], [0.56, 0.3], [0.7, 0.3]];
      for (let k = 0; k < 2; k++) {
        const side = k ? -1 : 1;
        let run = -1;
        for (let i = 0; i <= n; i++) {
          const on = i < n && hill[i * 2 + k];
          if (on) {
            if (run < 0) run = 0;
            const x = road.x[i], z = road.z[i], y = road.y[i], lx = road.fz[i] * side, lz = -road.fx[i] * side, base0 = P.length / 3;
            for (let c = 0; c < prof.length; c++) { const d = SH + prof[c][0]; P.push(x + lx * d, y + prof[c][1], z + lz * d); U.push(c / (prof.length - 1), road.s[i] / 3); }
            if (run > 0) {
              const a = base0 - prof.length;
              for (let c = 0; c < prof.length - 1; c++) { const p0 = a + c, p1 = base0 + c; if (side > 0) I.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1); else I.push(p0, p0 + 1, p1, p0 + 1, p1 + 1, p1); }
            }
            run++;
          } else run = -1;
        }
      }
      if (I.length) mesh(P, U, I, new THREE.MeshLambertMaterial({ map: concreteTex(), side: THREE.DoubleSide }));
    }

    // খাদের দিকে সাদা-কালো রং করা কংক্রিটের প্যারাপেট দেয়াল (মাঝে মাঝে ফাঁক)
    {
      const P = [], U = [], I = [], WT = 0.22, HT = 0.62;
      for (let k = 0; k < 2; k++) {
        const side = k ? -1 : 1;
        for (let i = 0; i < n - 1; i++) {
          if (!drop[i * 2 + k] || !drop[(i + 1) * 2 + k]) continue;
          if (Math.floor(road.s[i] / 5) % 6 === 5) continue; // পানি নামার ফাঁক
          const q = [i, i + 1].map((j) => {
            const lx = road.fz[j] * side, lz = -road.fx[j] * side, x = road.x[j], z = road.z[j], y = road.y[j] - 0.15;
            const d0 = SH + 0.1, d1 = d0 + WT;
            return [[x + lx * d0, y, z + lz * d0], [x + lx * d0, y + HT, z + lz * d0], [x + lx * d1, y + HT, z + lz * d1], [x + lx * d1, y - 0.6, z + lz * d1]];
          });
          const v0 = road.s[i] / 2.5, v1 = road.s[i + 1] / 2.5;
          for (let f = 0; f < 3; f++) {
            const b = P.length / 3;
            P.push(...q[0][f], ...q[0][f + 1], ...q[1][f], ...q[1][f + 1]);
            const top = f === 1;
            U.push(v0, top ? 0.98 : 0, v0, top ? 1 : 1, v1, top ? 0.98 : 0, v1, 1);
            if (side > 0) I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); else I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
          }
        }
      }
      if (I.length) mesh(P, U, I, new THREE.MeshLambertMaterial({ map: parapetTex(), side: THREE.DoubleSide }), true);
    }

    // তালি, গর্ত, ফাটল, ঝরা পাতা, নুড়ি, তেলের দাগ, টায়ারের দাগ — রাস্তার উপর পাতলা ছাপ
    {
      const P = [], U = [], I = [], at = {}, rr = rng(seed + 11);
      const stamp = (s, d, len, wid, tile, rot) => {
        const tu = (tile % 4) / 4, tv = Math.floor(tile / 4) / 2, SEG = Math.max(1, Math.ceil(len / 1.5)), b = P.length / 3;
        for (let a = 0; a <= SEG; a++) for (let c = 0; c <= 1; c++) {
          const ls = (a / SEG - 0.5) * len, ld = (c - 0.5) * wid;
          const ss = s + ls * Math.cos(rot) - ld * Math.sin(rot), dd = d + ls * Math.sin(rot) + ld * Math.cos(rot);
          road.at(ss, at);
          const u = (W2 - dd) / ROAD.W;
          P.push(at.x + at.fz * dd, at.y + 0.02 + crown(Math.min(1, Math.max(0, u))) + 0.006, at.z - at.fx * dd);
          U.push(tu + (c ? 0.248 : 0.002), tv + 0.002 + (a / SEG) * 0.496);
        }
        for (let a = 0; a < SEG; a++) { const p = b + a * 2; I.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
      };
      for (let s = 6; s < road.len - 6; s += 5 + rr() * 9) {
        const r = rr(), d = (rr() - 0.5) * (ROAD.W - 1.2);
        if (r < 0.28) stamp(s, d, 1.6 + rr() * 3.5, 1 + rr() * 1.6, 0, (rr() - 0.5) * 0.2); // পিচের তালি
        else if (r < 0.4) stamp(s, d, 0.6 + rr() * 0.7, 0.6 + rr() * 0.6, 1, rr() * 3); // গর্ত
        else if (r < 0.58) stamp(s, d, 2 + rr() * 3, 0.8 + rr(), 2, (rr() - 0.5) * 0.6); // ফাটল
        else if (r < 0.7) stamp(s, (rr() < 0.5 ? 1 : -1) * (W2 - 0.5), 2 + rr() * 3, 0.9, 3, 0); // কিনারায় পাতা
        else if (r < 0.82) stamp(s, (rr() < 0.5 ? 1 : -1) * (W2 - 0.6), 2 + rr() * 2, 1, 4, 0); // কিনারায় নুড়ি-মাটি
        else if (r < 0.9) stamp(s, d * 0.5, 1 + rr(), 0.7 + rr() * 0.4, 5, rr() * 3); // তেলের দাগ
        else stamp(s, d, 2.5 + rr() * 2, 1.2 + rr() * 0.6, 7, 0); // পানির কাদা
      }
      // হেয়ারপিনে টায়ারের কালো দাগ
      for (const b of world.bends) for (let k = 0; k < 2; k++) stamp(b.s - 4 + k * 6, (b.left ? 1 : -1) * (0.6 + k * 0.5), 9, 0.9, 6, (b.left ? 1 : -1) * 0.12);
      if (I.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
        const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: decalTex(), side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
        m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
      }
    }

    // স্পিড ব্রেকার: স্টপেজ আর বাজারের আগে-পরে (গাড়িতে সত্যিই ঝাঁকি লাগে)
    world.humps = [];
    for (const st of meta.stops) for (const ds of [-38, 30]) if (st.s + ds > 30 && st.s + ds < road.len - 20) world.humps.push(st.s + ds);
    if (meta.town) for (const s of [140, 520, 900]) if (s < road.len - 20) world.humps.push(s);
    {
      const P = [], U = [], I = [], at = {};
      for (const hs of world.humps) {
        const b = P.length / 3, ROWS = 6, COL = 6;
        for (let a = 0; a <= ROWS; a++) for (let c = 0; c <= COL; c++) {
          const ls = (a / ROWS - 0.5) * 1.6, dd = W2 - (c / COL) * ROAD.W;
          road.at(hs + ls, at);
          const h = 0.08 * Math.pow(Math.cos((ls / 1.6) * Math.PI), 2);
          P.push(at.x + at.fz * dd, at.y + 0.02 + crown(c / COL) + h + 0.004, at.z - at.fx * dd); U.push((c / COL) * 6, a / ROWS);
        }
        for (let a = 0; a < ROWS; a++) for (let c = 0; c < COL; c++) { const p = b + a * (COL + 1) + c; I.push(p, p + COL + 1, p + 1, p + 1, p + COL + 1, p + COL + 2); }
      }
      if (I.length) mesh(P, U, I, new THREE.MeshLambertMaterial({ map: humpTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    }

    // কিনারায় ঘাস আর ছোট ঝোপ, কাঁধে ছোট পাথর
    {
      const gt = grassTuftTex(), geo = new THREE.BufferGeometry();
      // তিনটা আড়াআড়ি কার্ড, আগা একটু বাইরে হেলানো — গোছাটা ঝোপালো দেখায়
      const P = [], UV = [], N = [], IX = [];
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI, cx = Math.cos(a) * 0.5, cz = Math.sin(a) * 0.5, b = k * 4;
        P.push(-cx, 0, -cz, cx, 0, cz, -cx * 1.25, 1, -cz * 1.25, cx * 1.25, 1, cz * 1.25);
        UV.push(0, 0, 1, 0, 0, 1, 1, 1); for (let n = 0; n < 4; n++) N.push(0, 1, 0);
        IX.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setIndex(IX);
      const gMat = new THREE.MeshLambertMaterial({ map: gt, alphaTest: 0.5, side: THREE.DoubleSide });
      // পেছনের দিকও উপরমুখী আলো পায় (না হলে ঘাস কালো দেখায়)
      gMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  { vec2 dd = max(abs(dFdx(vMapUv)), abs(dFdy(vMapUv))) * 256.0; diffuseColor.a *= 1.0 + log2(max(max(dd.x, dd.y), 1.0)) * 0.35; }')
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')); };
      const MAX = hi ? 6500 : 2800, im = new THREE.InstancedMesh(geo, gMat, MAX);
      const stones = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.06, 0.1), new THREE.MeshLambertMaterial({ color: 0xffffff }), hi ? 900 : 400);
      const m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), e = new THREE.Euler(), at = {}, col = new THREE.Color(), rr = rng(seed + 23);
      let c = 0, cs = 0;
      for (let s = 2; s < road.len - 2 && c < MAX; s += 0.9 * (hi ? 1 : 1.9) * (0.4 + rr())) {
        const side = rr() < 0.5 ? 1 : -1; road.at(s, at);
        if (drop[at.i * 2 + (side > 0 ? 0 : 1)] && rr() < 0.7) continue;
        // বেশিরভাগ কিনারায়, কিছু পাহাড়ের গায়ে আরো ভেতরে (বড় ছনের গোছা)
        const far = rr() < 0.4, d = (far ? SH + 1.5 + rr() * 12 : SH - 0.3 + rr() * 2.2) * side, x = at.x + at.fz * d, z = at.z - at.fx * d, y = world.groundAt(x, z);
        const sc = far ? 0.8 + rr() * 1.3 : 0.45 + rr() * 0.75;
        qn.setFromEuler(e.set(0, rr() * 3, 0));
        m4.compose(new THREE.Vector3(x, y - 0.03, z), qn, new THREE.Vector3(sc * (1 + rr()), sc, sc * (1 + rr())));
        im.setMatrixAt(c, m4); im.setColorAt(c, col.setHSL(0.16 + rr() * 0.1, 0.25 + rr() * 0.2, 0.62 + rr() * 0.3)); c++;
        if (rr() < 0.3 && cs < stones.count) {
          // আলগা ভাঙা ইট আর পাথর
          const d2 = (W2 + 0.3 + rr() * 1.3) * side, sx = at.x + at.fz * d2, sz = at.z - at.fx * d2, s2 = 0.35 + rr() * 0.75;
          qn.setFromEuler(e.set((rr() - 0.5) * 0.5, rr() * 3, (rr() - 0.5) * 0.5));
          stones.setMatrixAt(cs, m4.compose(new THREE.Vector3(sx, world.groundAt(sx, sz) + 0.02, sz), qn, new THREE.Vector3(s2, s2, s2 * (0.6 + rr() * 0.6))));
          stones.setColorAt(cs++, rr() < 0.7 ? col.setHSL(0.03 + rr() * 0.03, 0.5, 0.3 + rr() * 0.1) : col.setHSL(0.08, 0.06, 0.45 + rr() * 0.15));
        }
      }
      im.count = c; stones.count = cs; scene.add(im, stones);
    }
  }

  /* ---------- সাইনবোর্ড, কিলোমিটার খুঁটি, খুঁটি */
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x777777 });
  const plate = (tex, w, h, x, y, z, faceX, faceZ, flip) => {
    const gy = world.groundAt(x, z), ph = y - h / 2;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
    m.position.set(x, gy + y, z); m.rotation.y = Math.atan2(faceX, faceZ); if (flip) m.scale.x = -1; scene.add(m);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, ph, 5), poleMat); p.position.set(x, gy + ph / 2, z); scene.add(p);
    return m;
  };
  const chev = signTex('chevron'), horn = signTex('horn');
  for (const b of world.bends) {
    const o = road.at(b.s - 55), lx = o.fz, lz = -o.fx;
    plate(horn, 0.9, 0.9, o.x + lx * (SH + 0.6), 2.1, o.z + lz * (SH + 0.6), -o.fx, -o.fz);
    const out = b.left ? -1 : 1; // বাঁকের বাইরের দিক
    for (const ds of [-14, 0, 14]) {
      const c = road.at(b.s + ds), cx = c.fz * out, cz = -c.fx * out;
      plate(chev, 0.8, 0.8, c.x + cx * (SH + 0.5), 1.4, c.z + cz * (SH + 0.5), -c.fx, -c.fz, b.left);
    }
  }
  // কিলোমিটার খুঁটি: আসল কিলোমিটার
  for (let k = Math.ceil(R.km[0]); k <= R.km[1]; k++) {
    const s = (k - R.km[0]) * 1000; if (s < 20 || s > road.len - 10) continue;
    const o = road.at(s), lx = o.fz, lz = -o.fx, x = o.x + lx * (SH + 0.7), z = o.z + lz * (SH + 0.7), gy = world.groundAt(x, z);
    const tx = signTex('km', 'থানচি|' + bnNum(Math.max(0, Math.round(72.4 - k)))), m = new THREE.MeshLambertMaterial({ map: tx });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.18), [poleMat, poleMat, m, m, m, m]);
    post.position.set(x, gy + 0.45, z); post.rotation.y = Math.atan2(-o.fx, -o.fz) + 0.6; post.castShadow = true; scene.add(post);
  }
  // বিদ্যুতের খুঁটি আর তার
  {
    const geo = new THREE.CylinderGeometry(0.1, 0.16, 8, 6), arm = new THREE.BoxGeometry(1.4, 0.1, 0.1), mat = new THREE.MeshLambertMaterial({ color: 0xb4b2aa }), tops = [];
    const im = new THREE.InstancedMesh(geo, mat, 120), ia = new THREE.InstancedMesh(arm, mat, 120); let c = 0;
    const m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let s = 30; s < road.len - 10 && c < 120; s += 48) {
      const o = road.at(s), side = -1, lx = o.fz * side, lz = -o.fx * side;
      const x = o.x + lx * (SH + 1.3), z = o.z + lz * (SH + 1.3), gy = Math.min(heightAt(x, z), o.y + 0.5);
      qn.setFromAxisAngle(up, Math.atan2(o.fx, o.fz) + Math.PI / 2);
      im.setMatrixAt(c, m4.compose(new THREE.Vector3(x, gy + 4, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
      ia.setMatrixAt(c, m4.compose(new THREE.Vector3(x, gy + 7.6, z), qn, new THREE.Vector3(1, 1, 1)));
      tops.push(new THREE.Vector3(x, gy + 7.7, z)); c++;
    }
    im.count = ia.count = c; scene.add(im, ia);
    const wire = [];
    for (let k = 1; k < tops.length; k++) {
      const a = tops[k - 1], b = tops[k];
      for (let t = 0; t < 6; t++) { const u = t / 6, v = (t + 1) / 6, sag = (w) => -Math.sin(w * Math.PI) * 0.9; wire.push(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + sag(u), a.z + (b.z - a.z) * u, a.x + (b.x - a.x) * v, a.y + (b.y - a.y) * v + sag(v), a.z + (b.z - a.z) * v); }
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x222222 })));
  }

  /* ---------- স্টপেজ: যাত্রী ছাউনি, অপেক্ষমাণ মানুষ, মাচাং ঘর */
  for (const st of meta.stops) {
    const o = road.at(st.s), lx = o.fz, lz = -o.fx, x = o.x + lx * (SH + 3.2), z = o.z + lz * (SH + 3.2);
    const sh = shed(st.name[0]); sh.position.set(x, Math.min(world.groundAt(x, z), o.y + 0.3), z); sh.rotation.y = Math.atan2(-lx, -lz); scene.add(sh);
    // মাটিতে স্টপের হলুদ দাগ
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 18), new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    mark.rotation.order = 'YXZ'; mark.rotation.set(-Math.PI / 2, Math.atan2(o.fx, o.fz), 0); mark.position.set(o.x + lx * 1.4, o.y + 0.05, o.z + lz * 1.4); scene.add(mark);
    const people = [];
    for (let k = 0; k < st.board; k++) {
      const p = person({}); const a = (k - (st.board - 1) / 2) * 0.75;
      p.position.set(x - o.fx * a - lx * 0.6, sh.position.y, z - o.fz * a - lz * 0.6); p.rotation.y = Math.atan2(-lx, -lz); scene.add(p); people.push(p);
    }
    world.stops.push({ ...st, people, mark, x: o.x, z: o.z });
    if (st.falls) addFalls(st.s);
  }
  const built = new Set(), isBuilt = (x, z) => built.has(Math.floor(x / 4) * 100003 + Math.floor(z / 4));
  addOsm();
  // শহরের শুরুতে স্বাগত বোর্ড
  if (meta.town) {
    const o = road.at(40), lx = o.fz, lz = -o.fx;
    plate(signTex('welcome', 'বান্দরবান–থানচি|সড়ক|সাবধানে চালান'), 2.6, 2.6, o.x + lx * (SH + 1.5), 3.6, o.z + lz * (SH + 1.5), -o.fx, -o.fz);
  }

  /* ---------- OpenStreetMap: আসল ঘরবাড়ি, পাশের রাস্তা, খাল-পুকুর আর জায়গার নাম */
  function addOsm() {
    const q = { i: 0 }, key = (x, z) => Math.floor(x / 4) * 100003 + Math.floor(z / 4);
    const mark = (x, z, r) => { for (let dx = -r; dx <= r; dx += 3) for (let dz = -r; dz <= r; dz += 3) if (dx * dx + dz * dz <= r * r) built.add(key(x + dx, z + dz)); };

    // ঘর: কয়েক রকম নমুনা বানিয়ে প্রতিটা আসল জায়গায়, আসল মাপে আর দিকে বসানো (Instanced)
    const protos = [...Array(5).fill(townHouse), ...Array(3).fill(stiltHouse)].map((make) => {
      const g = make(); g.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3());
      return { g, size, list: [] };
    });
    const m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    osm.buildings.forEach(([bx, bz, bw, bd, ang], n) => {
      let x = bx, z = bz;
      const long = Math.min(26, Math.max(3.5, bw)), short = Math.min(16, Math.max(3, bd));
      road.nearest(x, z, q);
      const min = SH + short / 2 + 1.2; // মসৃণ করা রাস্তার উপর পড়লে একটু সরানো
      if (q.dist < min) {
        const o = road.at(road.s[q.i]); let side = (x - o.x) * o.fz - (z - o.z) * o.fx >= 0 ? 1 : -1;
        x = o.x + o.fz * min * side; z = o.z - o.fx * min * side; road.nearest(x, z, q);
        if (q.dist < min - 1) return;
      }
      const town = meta.town || long * short > 120, p = protos[town ? n % 5 : 5 + (n % 3)];
      let yaw = -ang;
      const o = road.at(road.s[q.i]);
      if (Math.sin(yaw) * (o.x - x) + Math.cos(yaw) * (o.z - z) < 0) yaw += Math.PI; // দরজা রাস্তার দিকে
      const gy = heightAt(x, z), y = (q.dist < 14 ? Math.min(gy, q.y) : gy) - 0.3;
      qn.setFromAxisAngle(up, yaw);
      p.list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), qn, new THREE.Vector3(long / p.size.x, 1, short / p.size.z)));
      mark(x, z, Math.hypot(long, short) / 2 + 2.5);
    });
    for (const p of protos) {
      if (!p.list.length) continue;
      p.g.traverse((part) => {
        if (!part.isMesh) return;
        const im = new THREE.InstancedMesh(part.geometry, part.material, p.list.length);
        p.list.forEach((m, i) => im.setMatrixAt(i, m4.multiplyMatrices(m, part.matrixWorld)));
        im.castShadow = im.receiveShadow = true; scene.add(im);
      });
    }

    // মাটির গায়ে লেগে থাকা ফিতা: পাশের রাস্তা আর খাল। মূল রাস্তার উপর পড়া অংশ বাদ
    const ribbon = (lines, material, lift) => {
      const pos = [], ind = [];
      for (const { p, w: width } of lines) {
        let prev = -1;
        for (let i = 0; i + 3 < p.length; i += 2) {
          const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz), steps = Math.ceil(L / 4);
          if (!L) continue;
          for (let k = prev < 0 ? 0 : 1; k <= steps; k++) {
            const x = p[i] + (dx * k) / steps, z = p[i + 1] + (dz * k) / steps;
            if (road.cellDist(x, z) > RAD) { prev = -1; continue; }
            road.nearest(x, z, q);
            if (q.dist < SH + 0.2) { prev = -1; continue; }
            const at = pos.length / 3, nx = (-dz / L) * (width / 2), nz = (dx / L) * (width / 2);
            for (const s of [1, 0, -1]) { const vx = x + nx * s, vz = z + nz * s; pos.push(vx, heightAt(vx, vz) + lift + (s ? 0 : 0.05), vz); }
            mark(x, z, width / 2 + 1.5);
            if (prev >= 0) for (const c of [0, 1]) ind.push(prev + c, at + c, prev + c + 1, prev + c + 1, at + c, at + c + 1);
            prev = at;
          }
        }
      }
      if (!ind.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(ind); geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; scene.add(mesh);
    };
    const flat = (color) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 });
    ribbon(osm.roads.filter((r) => r.big).map((r) => ({ p: r.p, w: 4 })), flat(0x6f6a62), 0.3);
    ribbon(osm.roads.filter((r) => !r.big).map((r) => ({ p: r.p, w: 1.8 })), flat(0x9a6b45), 0.28);
    const water = new THREE.MeshPhongMaterial({ color: 0x4f7f78, shininess: 90, specular: 0x88aaaa, side: THREE.DoubleSide });
    ribbon(osm.streams, water, 0.2);
    for (const p of osm.ponds) {
      const shape = new THREE.Shape(); let y = Infinity, cx = 0, cz = 0;
      for (let i = 0; i < p.length; i += 2) { i ? shape.lineTo(p[i], p[i + 1]) : shape.moveTo(p[i], p[i + 1]); y = Math.min(y, heightAt(p[i], p[i + 1])); cx += (p[i] * 2) / p.length; cz += (p[i + 1] * 2) / p.length; }
      if (road.cellDist(cx, cz) > RAD) continue;
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), water); mesh.position.y = y + 0.35; scene.add(mesh);
      for (let i = 0; i < p.length; i += 2) mark((p[i] + cx) / 2, (p[i + 1] + cz) / 2, 9);
    }

    // রাস্তার ধারে আসল জায়গার নামফলক
    const taken = meta.stops.map((s) => s.name[0]);
    let last = -999;
    for (const place of osm.places.filter((p) => p.d < 60 && !taken.includes(p.n[0])).sort((a, b) => a.x - b.x)) {
      road.nearest(place.x, place.z, q);
      const s = Math.min(road.len - 15, Math.max(25, road.s[q.i]));
      if (Math.abs(s - last) < 40) continue;
      last = s;
      const o = road.at(s), lx = o.fz, lz = -o.fx;
      plate(signTex('welcome', place.n[0]), 1.7, 1.7, o.x + lx * (SH + 1.2), 2.3, o.z + lz * (SH + 1.2), -o.fx, -o.fz);
    }
  }

  function addFalls(s) {
    const o = road.at(s + 25);
    // উঁচু দিক বেছে নেওয়া
    let side = 1; if (heightAt(o.x - o.fz * 30, o.z + o.fx * 30) > heightAt(o.x + o.fz * 30, o.z - o.fx * 30)) side = -1;
    const lx = o.fz * side, lz = -o.fx * side, x = o.x + lx * 14, z = o.z + lz * 14, gy = Math.max(o.y - 2, heightAt(x, z) - 1);
    const t = fallTex(); t.repeat.set(1, 2);
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(4, 16), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.92, side: THREE.DoubleSide, fog: true }));
    fall.position.set(x, gy + 8, z); fall.rotation.y = Math.atan2(-lx, -lz); scene.add(fall);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(9, 0), new THREE.MeshLambertMaterial({ color: 0x5d5a52 }));
    rock.position.set(x + lx * 5, gy + 6, z + lz * 5); rock.scale.set(1, 1.4, 0.7); rock.rotation.y = Math.atan2(-lx, -lz); scene.add(rock);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(4.5, 16), new THREE.MeshPhongMaterial({ color: 0x6fa8b8, shininess: 80 }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x - lx * 2, gy + 0.15, z - lz * 2); scene.add(pool);
    world.anim.push((dt) => { t.offset.y -= dt * 1.6; });
  }

  /* ---------- গাছপালা (Instanced) */
  // গাছের গুঁড়ি: ধাক্কা লাগার জন্য ১০ মি. ঘরে ভাগ করা তালিকা
  const trunks = new Map(), tkey = (i, j) => i * 100003 + j;
  function addTrunk(x, z, r) { const k = tkey(Math.floor(x / 10), Math.floor(z / 10)); if (!trunks.has(k)) trunks.set(k, []); trunks.get(k).push([x, z, r]); }
  world.treeHit = (x, z, rad) => {
    const ci = Math.floor(x / 10), cj = Math.floor(z / 10);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const list = trunks.get(tkey(ci + di, cj + dj)); if (!list) continue;
      for (const t of list) { const dx = x - t[0], dz = z - t[1], rr = t[2] + rad; if (dx * dx + dz * dz < rr * rr) return t; }
    }
    return null;
  };
  {
    // কাছের গাছ বিস্তারিত (পাতার গোছা, ডাল, বাকল), দূরেরগুলো হালকা সংস্করণ
    const geos = floraGeos(), fmat = floraMaterial(), oldGeos = treeGeos(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    world.anim.push(() => { fmat.userData.uTime.value = performance.now() / 1000; });
    const kinds = { broad: [], broadLo: [], tall: [], tallLo: [], bamboo: [], bambooLo: [], banana: [], banana2: [], bananaLo: [], shrub: [], shrubLo: [], far: [] };
    const want = hi ? 5200 : 2600, [bx0, bx1, bz0, bz1] = road.bb, q = { i: 0 };
    let tries = 0, placed = 0;
    const stopsXZ = world.stops.map((s) => [s.x, s.z]);
    const bananaAt = (x, z, d) => {
      const y = heightAt(x, z, q), k = d < 45 ? (rand() < 0.45 ? 'banana' : 'banana2') : 'bananaLo';
      kinds[k].push([x, y - 0.15, z, 3.6 + rand() * 1.8, rand() * 6.28]); if (d < 40) addTrunk(x, z, 0.3);
    };
    while (placed < want && tries++ < want * 6) {
      const x = bx0 - RAD + rand() * (bx1 - bx0 + 2 * RAD), z = bz0 - RAD + rand() * (bz1 - bz0 + 2 * RAD);
      if (road.cellDist(x, z) > RAD + 20) continue;
      road.nearest(x, z, q);
      if (q.dist < SH + 4 + rand() * 4 || q.dist > RAD - 5 || isBuilt(x, z)) continue;
      const dens = fbm(x / 110, z / 110, 3), jn = fbm(x / 150 + 40, z / 150 - 13, 2);
      const y = heightAt(x, z, q), nearStop = stopsXZ.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 70);
      // জুমের খোলা ঢালে আর গ্রামের পাশে কলাবাগান (৩–৬টা একসাথে)
      if ((nearStop && rand() < 0.3) || (jn > 0.62 && q.dist < 120 && rand() < 0.05)) {
        const n = 3 + Math.floor(rand() * 4);
        for (let b = 0; b < n; b++) { const bx = x + (rand() - 0.5) * 9, bz = z + (rand() - 0.5) * 9; road.nearest(bx, bz, q); if (q.dist > SH + 3 && !isBuilt(bx, bz)) bananaAt(bx, bz, q.dist); }
        placed += n; continue;
      }
      if (dens < 0.36 || (jn > 0.66 && rand() < 0.85)) continue;
      let k = 'broad'; const r = rand();
      if (r < (q.dist < 40 ? 0.34 : 0.2)) k = 'bamboo';
      else if (r < 0.5) k = 'tall';
      let sc = { broad: 10 + rand() * 7, tall: 14 + rand() * 8, bamboo: 9 + rand() * 4 }[k];
      if (q.dist < 15) sc *= 0.7; // রাস্তার ধারে ছোট গাছ, ক্যামেরা ঢাকে না
      kinds[q.dist < (k === 'bamboo' ? 45 : 58) ? k : k + 'Lo'].push([x, y - 0.3, z, sc, rand() * 6.28]); placed++;
      if (q.dist < 40) addTrunk(x, z, k === 'bamboo' ? 0.9 : 0.06 * sc);
    }
    // রাস্তার পাশে আর গাছের নিচে ঝোপ
    for (let n = 0, t = 0; n < (hi ? 1400 : 600) && t < 20000; t++) {
      const o = road.at(rand() * road.len), side = rand() < 0.5 ? 1 : -1, d = SH + 2.5 + Math.pow(rand(), 1.6) * 90;
      const x = o.x + o.fz * d * side, z = o.z - o.fx * d * side;
      road.nearest(x, z, q); if (q.dist < SH + 2 || isBuilt(x, z)) continue;
      kinds[q.dist < 45 ? 'shrub' : 'shrubLo'].push([x, heightAt(x, z, q) - 0.1, z, 1.3 + rand() * 1.6, rand() * 6.28]); n++;
    }
    // দূরের পাহাড়ে সরল গাছ
    const farN = hi ? 2600 : 1200;
    for (let k = 0, t = 0; k < farN && t < farN * 4; t++) {
      const x = bx0 - 1500 + rand() * (bx1 - bx0 + 3000), z = bz0 - 1500 + rand() * (bz1 - bz0 + 3000);
      if (road.cellDist(x, z) < RAD + 80 || fbm(x / 110, z / 110, 3) < 0.4) continue;
      kinds.far.push([x, base(x, z) - 1, z, 14 + rand() * 8, 0]); k++;
    }
    const m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sv = new THREE.Vector3(), c = new THREE.Color();
    for (const k of Object.keys(kinds)) {
      const list = kinds[k]; if (!list.length) continue;
      const im = new THREE.InstancedMesh(k === 'far' ? oldGeos.far : geos[k], k === 'far' ? mat : fmat, list.length);
      list.forEach(([x, y, z, s, r], n) => {
        qn.setFromAxisAngle(up, r); v.set(x, y, z); sv.set(s * (0.85 + ((n * 7) % 5) * 0.06), s, s * (0.85 + ((n * 3) % 5) * 0.06));
        im.setMatrixAt(n, m4.compose(v, qn, sv));
        // প্রতিটা গাছের রং একটু আলাদা: কিছু হলদেটে, কিছু গাঢ় সবুজ
        if (k === 'far') c.setHSL(0, 0, 0.82 + ((n * 13) % 7) * 0.05);
        else c.setRGB(1, 1, 1).offsetHSL(((n * 17) % 9 - 4) * 0.008, 0, 0).multiplyScalar(0.84 + ((n * 13) % 7) * 0.045);
        im.setColorAt(n, c);
      });
      im.castShadow = false;
      scene.add(im);
    }
    world.treeCount = Object.values(kinds).reduce((a, l) => a + l.length, 0);
  }

  /* ---------- নদী (সাঙ্গু) */
  if (meta.river) {
    const wy = demMin + 4, [bx0, bx1, bz0, bz1] = road.bb;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(bx1 - bx0 + 3000, bz1 - bz0 + 3000), new THREE.MeshPhongMaterial({ color: 0x4f7f78, shininess: 90, specular: 0x88aaaa, transparent: true, opacity: 0.92 }));
    water.rotation.x = -Math.PI / 2; water.position.set((bx0 + bx1) / 2, wy, (bz0 + bz1) / 2); scene.add(water);
  }

  /* ---------- মেঘ আর কুয়াশা */
  {
    const tex = cloudTex(), mist = skyCfg.mist, cloudy = meta.sky === 'cloud', n = Math.round((cloudy ? 260 : 70) * (hi ? 1 : 0.6));
    const [bx0, bx1, bz0, bz1] = road.bb, q = { i: 0 }, sprites = [];
    for (let k = 0, t = 0; k < n && t < n * 30; t++) {
      let x, z, y, s;
      if (cloudy && k % 2 === 0) {
        // রাস্তার একদম পাশে, গাড়ির উচ্চতায় ভেসে থাকা মেঘ
        const o = road.at(rand() * road.len), side = rand() < 0.5 ? 1 : -1, off = 6 + rand() * 70;
        x = o.x + o.fz * side * off; z = o.z - o.fx * side * off; y = o.y - 6 + rand() * 22; s = 22 + rand() * 40;
      } else {
        x = bx0 - 600 + rand() * (bx1 - bx0 + 1200); z = bz0 - 600 + rand() * (bz1 - bz0 + 1200);
        if (cloudy) { road.nearest(x, z, q); if (q.dist < 25) continue; y = q.y + (rand() - 0.65) * 80; }
        else { const h = base(x, z); if (h > mean - 110) continue; y = h + 20 + rand() * 25; }
        s = 50 + rand() * 90;
      }
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: (cloudy ? 0.7 : 0.45) * Math.max(0.4, mist), depthWrite: false, fog: true }));
      sp.scale.set(s * 1.8, s, 1); sp.position.set(x, y, z); scene.add(sp); sprites.push(sp); k++;
    }
    // বাতাসে মেঘ ধীরে ভাসে
    world.anim.push((dt) => { for (let k = 0; k < sprites.length; k++) { sprites[k].position.x += dt * (1.2 + (k % 5) * 0.3); } });
  }

  /* ---------- আকাশ, আলো */
  {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 24, 12), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(skyCfg.top) }, hor: { value: new THREE.Color(skyCfg.hor) }, sun: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color(skyCfg.sun) } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sun; uniform vec3 sunC; varying vec3 vD; void main(){ float h = max(vD.y, 0.0); vec3 c = mix(hor, top, pow(h, 0.55)); float s = max(dot(normalize(vD), sun), 0.0); c += sunC * (pow(s, 600.0) * 1.2 + pow(s, 12.0) * 0.25); if (vD.y < 0.0) c = hor; gl_FragColor = vec4(c, 1.0); }',
    }));
    sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
    const el = (skyCfg.sunEl * Math.PI) / 180, az = (skyCfg.sunAz * Math.PI) / 180, sd = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    sky.material.uniforms.sun.value.copy(sd);
    world.sky = sky; world.sunDir = sd;
    // দূরের কুয়াশা নীলচে-ধূসর: দূরের পাহাড় বরফের মতো সাদা না দেখিয়ে স্তরে স্তরে নীলচে হয়
    const hazeC = skyCfg.near > 40 ? new THREE.Color(skyCfg.fog).lerp(new THREE.Color(0x56788a), 0.3) : new THREE.Color(skyCfg.fog);
    scene.fog = new THREE.Fog(hazeC, skyCfg.near, skyCfg.near > 40 ? skyCfg.far * 1.35 : skyCfg.far); // দূরের পাহাড় আরো দেখা যায়
    scene.background = new THREE.Color(skyCfg.hor);
    const hemi = new THREE.HemisphereLight(0xdfefff, 0x4a5a30, skyCfg.hemi); scene.add(hemi);
    const sun = new THREE.DirectionalLight(skyCfg.sun, skyCfg.sunI);
    sun.castShadow = true; sun.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
    const sc = sun.shadow.camera; sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 300; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    scene.add(sun, sun.target);
    world.sun = sun;
    // দূরে সারি সারি পাহাড়: কুয়াশায় ক্রমে ফিকে হয়ে যাওয়া চারটা স্তর (মেঘের ধাপে নয়)
    if (skyCfg.near > 40) {
      const fogC = hazeC.clone(), rings = new THREE.Group(), rr = rng(seed + 77);
      const LAYERS = [[2500, 0.66, 0x24452f], [3200, 0.52, 0x2e5048], [3900, 0.4, 0x3c5c66], [4600, 0.3, 0x4f6c80]];
      LAYERS.forEach(([R, k, hc], li) => {
        const N = 360, ph = Array.from({ length: 6 }, () => rr() * 6.3), P = [], C = [], I = [];
        const top = fogC.clone().lerp(new THREE.Color(hc), k), low = fogC.clone().lerp(new THREE.Color(hc), k * 0.35); // নিচে উপত্যকার কুয়াশা
        for (let j = 0; j <= N; j++) {
          const a = (j / N) * Math.PI * 2;
          // গোল মাথার অনেক চূড়া (বান্দরবানের পাহাড়ের মতো), দূরেরগুলো একটু উঁচু
          const f = 0.42 * Math.abs(Math.sin(a * 3 + ph[0])) + 0.28 * Math.abs(Math.sin(a * 7 + ph[1])) + 0.18 * Math.abs(Math.sin(a * 17 + ph[2])) + 0.05 * Math.abs(Math.sin(a * 31 + ph[3]));
          const hgt = 180 + li * 70 + f * (380 + li * 60);
          P.push(Math.cos(a) * R, hgt, Math.sin(a) * R, Math.cos(a) * R, -400, Math.sin(a) * R);
          C.push(top.r, top.g, top.b, low.r, low.g, low.b);
          if (j < N) { const b = j * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
        m.frustumCulled = false; m.renderOrder = -1 + li * 0.01; rings.add(m);
      });
      scene.add(rings); world.rings = rings;
    }

  }

  world.follow = (p) => {
    world.sun.target.position.copy(p); world.sun.position.copy(p).addScaledVector(world.sunDir, 150);
    world.sky.position.copy(p);
    if (world.rings) world.rings.position.set(p.x, 0, p.z);
  };
  world.update = (dt) => { for (const f of world.anim) f(dt); };
  return world;
}

const BN = '০১২৩৪৫৬৭৮৯';
export const bnNum = (n) => String(n).replace(/\d/g, (d) => BN[d]);
