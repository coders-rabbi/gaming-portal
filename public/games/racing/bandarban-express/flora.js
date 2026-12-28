// বান্দরবান এক্সপ্রেস — গাছপালা: পাতার গোছা (টেক্সচার কার্ড), বাকল, বাঁশ, কলাগাছ, ঝোপ, ঘাস
// সব গাছ একটা টেক্সচার অ্যাটলাস আর একটা উপকরণে আঁকা হয় — বাতাসে দোলে, পাতার আলো নরম।
import * as THREE from '../../_shared/vendor/three-0.170.0.module.min.js';

const S = 1024;
// অ্যাটলাসের ভাগ (ক্যানভাস পিক্সেলে)
const AT = {
  broad: [0, 0, 512, 512],      // গর্জন/জারুলের পাতার গোছা
  tall: [512, 0, 1024, 512],    // সেগুন/গামারির বড় পাতা
  bamboo: [0, 512, 512, 768],   // বাঁশের ডালে ঝুলে থাকা সরু পাতা
  shrub: [0, 768, 512, 1024],   // মাটির কাছে ঝোপ
  banana: [512, 512, 768, 1024],// কলাপাতা (গোড়া নিচে, আগা উপরে)
  bark: [768, 512, 896, 900],   // বাকল
  stem: [768, 900, 896, 1024],  // কলাগাছের কাণ্ড (খোলের দাগ)
  culm: [896, 512, 1024, 1024], // বাঁশের কাণ্ড
};
const R = (k) => { const [x0, y0, x1, y1] = AT[k]; return { u0: x0 / S, u1: x1 / S, v0: 1 - y1 / S, v1: 1 - y0 / S }; };
const WHITE = [10 / S, 1 - 1014 / S]; // সাদা ছোপ — শুধু রং দিয়ে আঁকা অংশের জন্য

const rnd = (a, b) => a + Math.random() * (b - a);
function leaf(c, x, y, len, wid, ang, fill, rib) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.45, -wid, len, 0); c.quadraticCurveTo(len * 0.45, wid, 0, 0);
  c.fillStyle = fill; c.fill();
  if (rib) { c.strokeStyle = rib; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.92, 0); c.stroke(); }
  c.restore();
}
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// পাতার গোছা: ভেতরে ডাল, বাইরে আলো পড়া পাতা, ধার এলোমেলো
function clump(c, [x0, y0, x1, y1], o) {
  const w = x1 - x0, h = y1 - y0, cx = x0 + w / 2, cy = y0 + h * (o.cy || 0.5);
  const rx = w * 0.44, ry = h * (o.ry || 0.44);
  c.save(); c.beginPath(); c.rect(x0 + 2, y0 + 2, w - 4, h - 4); c.clip();
  // ডালপালা
  c.strokeStyle = 'rgba(70,52,38,1)';
  for (let i = 0; i < o.twigs; i++) {
    const a = rnd(0, Math.PI * 2), r = rnd(0.5, 0.9);
    c.lineWidth = rnd(1.5, 3.5); c.beginPath(); c.moveTo(cx, cy + ry * 0.6);
    c.quadraticCurveTo(cx + Math.cos(a) * rx * 0.3, cy + Math.sin(a) * ry * 0.3, cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r); c.stroke();
  }
  for (let i = 0; i < o.n; i++) {
    const a = rnd(0, Math.PI * 2), rr = Math.sqrt(Math.random());
    const edge = 0.78 + 0.22 * Math.sin(a * 5 + o.seed) * Math.sin(a * 3 + o.seed * 2);
    const x = cx + Math.cos(a) * rx * rr * edge, y = cy + Math.sin(a) * ry * rr * edge;
    const up = 1 - (y - y0) / h, depth = 1 - rr; // উপরে আর বাইরে উজ্জ্বল, ভেতরে গাঢ়
    const l = o.l + up * 14 - depth * 12 + rnd(-6, 6), s = o.s + rnd(-8, 8), hue = o.h + rnd(-10, 10);
    const ang = a + rnd(-1.2, 1.2) + (o.droop ? Math.PI / 2 * o.droop : 0);
    leaf(c, x, y, rnd(o.len[0], o.len[1]), rnd(o.wid[0], o.wid[1]), ang, hsl(hue, s, l), hsl(hue, s, l + 12, 0.35));
  }
  c.restore();
}

let atlasCache = null;
export function floraAtlas() {
  if (atlasCache) return atlasCache;
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d');
  // স্বচ্ছ জায়গাতেও সবুজ রং রাখা — দূরে (মিপম্যাপে) পাতার কিনারা কালো দেখায় না
  c.fillStyle = 'rgba(70,100,40,0.02)'; c.fillRect(0, 0, S, S);
  clump(c, AT.broad, { n: 420, twigs: 14, h: 100, s: 45, l: 30, len: [16, 30], wid: [6, 10], seed: 1.3 });
  clump(c, AT.tall, { n: 190, twigs: 10, h: 82, s: 42, l: 32, len: [30, 52], wid: [12, 19], seed: 4.1, droop: 0.6, ry: 0.42 });
  clump(c, AT.shrub, { n: 330, twigs: 8, h: 95, s: 40, l: 30, len: [14, 26], wid: [5, 9], seed: 2.2, cy: 0.62, ry: 0.4 });
  // বাঁশের ডাল আর ঝুলে থাকা সরু পাতা
  {
    const [x0, y0, x1, y1] = AT.bamboo, w = x1 - x0;
    c.save(); c.beginPath(); c.rect(x0, y0, w, y1 - y0); c.clip();
    for (let k = 0; k < 3; k++) {
      const yy = y0 + 22 + k * 10;
      c.strokeStyle = 'rgb(120,130,60)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0 + 8, yy + 14); c.quadraticCurveTo(x0 + w / 2, yy - 10, x1 - 8, yy + 18); c.stroke();
      for (let i = 0; i < 34; i++) {
        const t = i / 34, x = x0 + 12 + t * (w - 24), y = yy + 14 - Math.sin(t * Math.PI) * 18;
        const ang = Math.PI / 2 + rnd(-0.9, 0.9);
        leaf(c, x, y, rnd(60, 105), rnd(5, 8), ang, hsl(rnd(70, 92), rnd(40, 55), rnd(30, 46)), 'rgba(230,240,180,.3)');
      }
    }
    c.restore();
  }
  // কলাপাতা: মাঝে মোটা শিরা, দুই পাশে সমান্তরাল শিরা, বাতাসে ছেঁড়া ফালি, কিনারা শুকনো
  {
    const [x0, y0, x1, y1] = AT.banana, w = x1 - x0, cx = x0 + w / 2, top = y0 + 10, base = y1 - 80, H = base - top;
    c.save(); c.beginPath(); c.rect(x0, y0, w, y1 - y0); c.clip();
    const half = (t) => 116 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)), 0.45); // t: ০ আগা, ১ গোড়া
    c.beginPath(); c.moveTo(cx, top);
    for (let k = 0; k <= 40; k++) { const t = k / 40; c.lineTo(cx + half(t), top + t * H); }
    for (let k = 40; k >= 0; k--) { const t = k / 40; c.lineTo(cx - half(t), top + t * H); }
    const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#4f8a2a'); g.addColorStop(0.45, '#6aa63a'); g.addColorStop(0.55, '#6aa63a'); g.addColorStop(1, '#4a8228');
    c.fillStyle = g; c.fill();
    // সমান্তরাল শিরা
    for (let y = top + 4; y < base; y += 3) {
      c.strokeStyle = `rgba(${Math.random() < 0.5 ? '40,80,20' : '150,200,90'},${rnd(0.15, 0.35)})`; c.lineWidth = 1;
      c.beginPath(); c.moveTo(cx - half((y - top) / H), y + 14); c.lineTo(cx, y); c.lineTo(cx + half((y - top) / H), y + 14); c.stroke();
    }
    // শুকনো বাদামি কিনারা
    for (let i = 0; i < 26; i++) { const t = Math.random(), side = Math.random() < 0.5 ? -1 : 1, x = cx + side * half(t) * 0.94, y = top + t * H;
      const gg = c.createRadialGradient(x, y, 0, x, y, rnd(6, 16)); gg.addColorStop(0, 'rgba(150,120,60,.85)'); gg.addColorStop(1, 'rgba(150,120,60,0)'); c.fillStyle = gg; c.fillRect(x - 16, y - 16, 32, 32); }
    // মাঝের শিরা আর বোঁটা
    c.fillStyle = '#c8d890'; c.fillRect(cx - 3.5, top + 6, 7, H); c.fillStyle = '#9fb560'; c.fillRect(cx - 1, top + 6, 2, H);
    const pg = c.createLinearGradient(cx - 9, 0, cx + 9, 0); pg.addColorStop(0, '#7a9a48'); pg.addColorStop(0.5, '#b5c97a'); pg.addColorStop(1, '#6d8c40');
    c.fillStyle = pg; c.beginPath(); c.moveTo(cx - 6, base - 4); c.lineTo(cx - 9, y1 - 2); c.lineTo(cx + 9, y1 - 2); c.lineTo(cx + 6, base - 4); c.fill();
    // বাতাসে ছেঁড়া ফালি (শিরার দিকে কাটা)
    c.globalCompositeOperation = 'destination-out'; c.strokeStyle = '#000';
    for (let i = 0; i < 22; i++) {
      const t = rnd(0.08, 0.95), y = top + t * H, side = Math.random() < 0.5 ? -1 : 1, hw = half(t), deep = rnd(0.45, 0.95);
      c.lineWidth = rnd(1.2, 3); c.beginPath(); c.moveTo(cx + side * (hw + 4), y + 14); c.lineTo(cx + side * hw * (1 - deep), y + 14 * deep); c.stroke();
    }
    c.globalCompositeOperation = 'source-over'; c.restore();
  }
  // বাকল: ধূসর-বাদামি লম্বা ফাটল, শ্যাওলা আর লাইকেনের ছোপ
  {
    {
      // কলাগাছের কাণ্ড: সবুজ-হলদে খোল, বাদামি শুকনো ফালি, কালচে ছোপ
      const [x0, y0, x1, y1] = AT.stem, w = x1 - x0, h = y1 - y0;
      c.fillStyle = '#a9c06a'; c.fillRect(x0, y0, w, h);
      for (let i = 0; i < 30; i++) { const x = x0 + Math.random() * w; c.fillStyle = Math.random() < 0.55 ? `rgba(120,95,55,${rnd(0.35, 0.8)})` : `rgba(185,205,130,${rnd(0.3, 0.6)})`; c.fillRect(x, y0, rnd(2, 9), h); }
      for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(50,45,30,${rnd(0.2, 0.45)})`; c.beginPath(); c.ellipse(x0 + Math.random() * w, y0 + Math.random() * h, rnd(2, 6), rnd(6, 16), 0, 0, 7); c.fill(); }
    }
    const [x0, y0, x1, y1] = AT.bark, w = x1 - x0, h = y1 - y0;
    c.fillStyle = '#6e5e4e'; c.fillRect(x0, y0, w, h);
    for (let i = 0; i < 90; i++) { const x = x0 + Math.random() * w; c.strokeStyle = Math.random() < 0.6 ? `rgba(40,30,22,${rnd(0.3, 0.7)})` : `rgba(160,145,125,${rnd(0.2, 0.5)})`; c.lineWidth = rnd(1, 3);
      c.beginPath(); c.moveTo(x, y0); let xx = x; for (let y = y0; y < y1; y += 24) { xx += rnd(-3, 3); c.lineTo(xx, y); } c.stroke(); }
    for (let i = 0; i < 40; i++) { const x = x0 + Math.random() * w, y = y0 + Math.random() * h, r = rnd(4, 14);
      c.fillStyle = Math.random() < 0.5 ? `rgba(140,160,110,${rnd(0.25, 0.55)})` : `rgba(80,110,50,${rnd(0.25, 0.5)})`; c.beginPath(); c.ellipse(x, y, r, r * 1.6, 0, 0, 7); c.fill(); }
  }
  // বাঁশের কাণ্ড: গিঁট, গিঁটের নিচে সাদা গুঁড়া, লম্বা দাগ
  {
    const [x0, y0, x1, y1] = AT.culm, w = x1 - x0;
    const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#5e7a2e'); g.addColorStop(0.5, '#8aa84a'); g.addColorStop(1, '#5a742c');
    c.fillStyle = g; c.fillRect(x0, y0, w, y1 - y0);
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '200,200,120' : '50,70,20'},${rnd(0.1, 0.3)})`; c.fillRect(x0 + Math.random() * w, y0, rnd(1, 3), y1 - y0); }
    for (let y = y0 + 40; y < y1; y += 85) {
      c.fillStyle = 'rgba(225,230,205,.55)'; c.fillRect(x0, y + 4, w, 9);
      c.fillStyle = '#3f5420'; c.fillRect(x0, y, w, 4); c.fillStyle = 'rgba(170,150,80,.8)'; c.fillRect(x0, y - 3, w, 3);
    }
  }
  c.fillStyle = '#fff'; c.fillRect(2, 1006, 16, 16);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (atlasCache = t);
}

/* ------------------------------------------------ জ্যামিতি নির্মাতা */
const UP = new THREE.Vector3(0, 1, 0);
class GB {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; this.n = 0; }
  v(p, n, u, v, c) { this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.U.push(u, v); this.C.push(c.r, c.g, c.b); return this.n++; }
  // পাতার কার্ড: স্বাভাবিক (normal) গোছার কেন্দ্র থেকে বাইরে — গোছাটা গোল আলোয় আলোকিত হয়
  card(ctr, w, h, q, r, col, crown, nb, anchorTop) {
    const cs = [[-0.5, -0.5, r.u0, r.v0], [0.5, -0.5, r.u1, r.v0], [0.5, 0.5, r.u1, r.v1], [-0.5, 0.5, r.u0, r.v1]];
    const ids = cs.map(([x, y, u, v]) => {
      const p = new THREE.Vector3(x * w, (anchorTop ? y - 0.5 : y) * h, 0).applyQuaternion(q).add(ctr);
      const n = p.clone().sub(crown).normalize().multiplyScalar(1 - nb).addScaledVector(UP, nb).normalize();
      return this.v(p, n, u, v, col);
    });
    this.I.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
  }
  tube(pts, rad, sides, r, col) {
    let len = 0; const L = [0]; for (let i = 1; i < pts.length; i++) L.push(len += pts[i].distanceTo(pts[i - 1]));
    const base = this.n, t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
    pts.forEach((p, i) => {
      t.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize();
      a.crossVectors(t, Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize(); b.crossVectors(t, a);
      for (let j = 0; j <= sides; j++) {
        const an = (j / sides) * Math.PI * 2; d.copy(a).multiplyScalar(Math.cos(an)).addScaledVector(b, Math.sin(an));
        this.v(p.clone().addScaledVector(d, rad[i]), d, r.u0 + (r.u1 - r.u0) * (j / sides), r.v0 + (r.v1 - r.v0) * (L[i] / len), col);
      }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) {
      const k = base + i * (sides + 1) + j, k2 = k + sides + 1;
      this.I.push(k, k2, k + 1, k + 1, k2, k2 + 1);
    }
  }
  // কলাপাতা: মাঝের শিরা উঁচু, দুই পাশ নিচে ঝোলা
  strip(pts, sideV, nrm, w, r, col) {
    const base = this.n, um = (r.u0 + r.u1) / 2;
    pts.forEach((p, i) => {
      const v = r.v0 + (r.v1 - r.v0) * (i / (pts.length - 1)), fold = w * 0.28;
      this.v(p.clone().addScaledVector(sideV[i], w).addScaledVector(nrm[i], -fold), nrm[i], r.u1, v, col);
      this.v(p, nrm[i], um, v, col);
      this.v(p.clone().addScaledVector(sideV[i], -w).addScaledVector(nrm[i], -fold), nrm[i], r.u0, v, col);
    });
    for (let i = 0; i < pts.length - 1; i++) { const a = base + i * 3, b = a + 3; this.I.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); }
  }
  geo(g, col) { // সাধারণ জ্যামিতি, শুধু রং
    const p = g.attributes.position, n = g.attributes.normal, base = this.n, v = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) this.v(v.fromBufferAttribute(p, i), nn.fromBufferAttribute(n, i), WHITE[0], WHITE[1], col);
    if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.I.push(base + i);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setIndex(this.I); g.computeBoundingSphere(); return g;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = (yaw, pitch, roll) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);

/* ------------------------------------------------ গাছের ধরন (উচ্চতা ~১, পরে স্কেল) */
function broadTree(lo) {
  const g = new GB(), crown = V(0, 0.66, 0), leafR = R('broad');
  if (lo) g.tube([V(0, -0.02, 0), V(0.02, 0.5, 0.01)], [0.04, 0.016], 4, R('bark'), C(0xffffff));
  else g.tube([V(0, -0.02, 0), V(0, 0.05, 0), V(0.012, 0.26, 0.004), V(0.02, 0.46, 0.01)], [0.05, 0.034, 0.026, 0.017], 5, R('bark'), C(0xffffff));
  const nb = lo ? 3 : 4, tips = [V(0.02, 0.82, 0.01)];
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2 + rnd(-0.4, 0.4), y0 = rnd(0.33, 0.44), out = rnd(0.2, 0.26);
    const tip = V(Math.cos(a) * out, y0 + rnd(0.2, 0.3), Math.sin(a) * out); tips.push(tip);
    if (!lo) g.tube([V(0.015, y0, 0.005), V(Math.cos(a) * out * 0.45, y0 + 0.1, Math.sin(a) * out * 0.45), tip], [0.013, 0.008, 0.004], 3, R('bark'), C(0xffffff));
  }
  if (!lo) for (let i = 0; i < 2; i++) { const a = rnd(0, 6.28); tips.push(V(Math.cos(a) * 0.13, rnd(0.7, 0.78), Math.sin(a) * 0.13)); }
  for (const tp of tips) {
    const n = lo ? 3 : 6, sz = lo ? 0.36 : 0.27;
    for (let k = 0; k < n; k++) {
      const p = tp.clone().add(V(rnd(-0.09, 0.09), rnd(-0.05, 0.07), rnd(-0.09, 0.09)));
      const dist = p.distanceTo(crown), sh = 0.62 + Math.min(1, dist / 0.3) * 0.42 + (p.y - 0.6) * 0.5;
      g.card(p, sz, sz, Q(rnd(0, Math.PI), rnd(-0.5, 0.5), rnd(-0.4, 0.4)), leafR, C(0xffffff, sh), crown, 0.3);
    }
  }
  return g.build();
}
function tallTree(lo) {
  const g = new GB(), crown = V(0, 0.85, 0), leafR = R('tall');
  g.tube(lo ? [V(0, -0.02, 0), V(0, 0.82, 0.006)] : [V(0, -0.02, 0), V(0, 0.08, 0), V(0.008, 0.45, 0), V(0, 0.82, 0.006)], lo ? [0.03, 0.01] : [0.036, 0.024, 0.019, 0.01], lo ? 4 : 5, R('bark'), C(0xe8e0d8));
  const lv = lo ? 3 : 5;
  for (let i = 0; i < lv; i++) {
    const y = 0.6 + (i / lv) * 0.38, rad = 0.15 * (1 - (i / lv) * 0.6), n = lo ? 3 : 4;
    if (!lo && i < 3) { const a = rnd(0, 6.28); g.tube([V(0, y - 0.04, 0), V(Math.cos(a) * rad * 0.9, y + 0.03, Math.sin(a) * rad * 0.9)], [0.006, 0.003], 3, R('bark'), C(0xffffff)); }
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + i * 1.3 + rnd(-0.3, 0.3), p = V(Math.cos(a) * rad * 0.6, y + rnd(-0.03, 0.03), Math.sin(a) * rad * 0.6);
      const sh = 0.7 + (i / lv) * 0.35 + rnd(-0.05, 0.05), sz = (lo ? 0.3 : 0.24) * (1 - i / lv * 0.35);
      g.card(p, sz, sz * 0.9, Q(a + Math.PI / 2 + rnd(-0.5, 0.5), rnd(-0.35, 0.35), rnd(-0.3, 0.3)), leafR, C(0xffffff, sh), crown, 0.35);
    }
  }
  return g.build();
}
function bambooClump(lo) {
  const g = new GB(), n = lo ? 3 : 7, crown = V(0, 0.75, 0);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3), lean = rnd(0.25, 0.45), hgt = rnd(0.85, 1.05), r0 = rnd(0.008, 0.012);
    const ox = Math.cos(a) * rnd(0.01, 0.05), oz = Math.sin(a) * rnd(0.01, 0.05), seg = lo ? 2 : 4, pts = [], rad = [];
    for (let k = 0; k <= seg; k++) { const t = k / seg, out = lean * t * t; pts.push(V(ox + Math.cos(a) * out, hgt * (t - t * t * t * 0.18) - 0.01, oz + Math.sin(a) * out)); rad.push(r0 * (1 - t * 0.6)); }
    g.tube(pts, rad, 3, R('culm'), C(0xffffff, rnd(0.85, 1.1)));
    const sprays = lo ? 2 : 4;
    for (let s = 0; s < sprays; s++) {
      const t = 0.45 + (s / sprays) * 0.55, k = Math.min(seg - 1, Math.floor(t * seg)), p = pts[k].clone().lerp(pts[k + 1], t * seg - k);
      const side = (s % 2 ? 1 : -1) * rnd(0.6, 1.4), w = lo ? 0.34 : 0.28;
      g.card(p, w, w * 0.5, Q(-a + side, rnd(0.1, 0.4), rnd(-0.2, 0.2)), R('bamboo'), C(0xffffff, 0.8 + t * 0.3), crown, 0.45, true);
    }
  }
  return g.build();
}
function bananaPlant(lo, fruit) {
  const g = new GB(), lr = R('banana'), top = 0.5;
  g.tube([V(0, -0.02, 0), V(0, 0.2, 0), V(0.005, top, 0.003), V(0.005, top + 0.05, 0.003)], [0.05, 0.042, 0.034, 0.024], lo ? 4 : 6, R('stem'), C(0xffffff));
  const leafOne = (a, e0, droop, L, W, col, startY, segs) => {
    const pts = [], sides = [], nrm = [], D = V(Math.cos(a), 0, Math.sin(a)), side = V(-Math.sin(a), 0, Math.cos(a));
    let p = V(D.x * 0.03, startY, D.z * 0.03), roll = rnd(-0.35, 0.35);
    for (let k = 0; k <= segs; k++) {
      const t = k / segs, th = e0 - droop * Math.pow(t, 1.4);
      const dir = D.clone().multiplyScalar(Math.cos(th)).addScaledVector(UP, Math.sin(th)).normalize();
      const sv = side.clone().applyAxisAngle(dir, roll * t), nv = new THREE.Vector3().crossVectors(dir, sv).normalize();
      if (nv.y < 0) nv.negate();
      pts.push(p.clone()); sides.push(sv); nrm.push(nv.lerp(UP, 0.35).normalize());
      p.addScaledVector(dir, L / segs);
    }
    g.strip(pts, sides, nrm, W, lr, col);
  };
  const nL = lo ? 5 : 8, segs = lo ? 3 : 5;
  for (let i = 0; i < nL; i++) {
    const young = i / nL, a = i * 2.4 + rnd(-0.2, 0.2);
    leafOne(a, 1.45 - young * 0.6 + rnd(-0.1, 0.1), 1.2 + young * 1.3 + rnd(-0.2, 0.2), rnd(0.58, 0.72), rnd(0.07, 0.085), C(0xffffff, 0.9 + rnd(-0.08, 0.1)), top + 0.02, segs);
  }
  if (!lo) {
    // শুকনো ঝুলে পড়া পুরনো পাতা
    for (let i = 0; i < 2; i++) leafOne(rnd(0, 6.28), -1.0, 0.4, 0.3, 0.04, C(0xc09a5a), top - 0.02, 3);
    if (fruit) {
      // কলার কাঁদি আর মোচা
      const a = rnd(0, 6.28), D = V(Math.cos(a), 0, Math.sin(a));
      const s0 = V(0, top + 0.05, 0), s1 = s0.clone().addScaledVector(D, 0.12).add(V(0, 0.04, 0)), s2 = s0.clone().addScaledVector(D, 0.17).add(V(0, -0.08, 0));
      g.tube([s0, s1, s2], [0.012, 0.01, 0.009], 4, R('stem'), C(0xffffff));
      // কাঁদি: স্তরে স্তরে কলার ছড়া, প্রতিটা কলা উপরে-বাইরে বাঁকানো
      for (let tier = 0; tier < 5; tier++) {
        const yy = s2.y - 0.02 - tier * 0.032, rr = 0.03 - tier * 0.002;
        for (let f = 0; f < 7; f++) {
          const a2 = (f / 7) * Math.PI * 2 + tier * 0.45, fin = new THREE.ConeGeometry(0.009, 0.06, 4, 1, true);
          fin.translate(0, 0.03, 0); fin.rotateZ(-0.55); fin.rotateY(-a2); fin.translate(s2.x + Math.cos(a2) * rr, yy, s2.z + Math.sin(a2) * rr);
          g.geo(fin, C(tier < 2 ? 0x86a83a : 0x6f9a32, 0.9 + (f % 3) * 0.06));
        }
      }
      const st = new THREE.CylinderGeometry(0.004, 0.006, 0.1, 4); st.translate(s2.x, s2.y - 0.2, s2.z); g.geo(st, C(0x8a9a50));
      const bud = new THREE.ConeGeometry(0.022, 0.07, 6); bud.rotateX(Math.PI); bud.translate(s2.x, s2.y - 0.27, s2.z); g.geo(bud, C(0x6a2440));
    }
    // গোড়ায় চারা
    const s = V(rnd(0.08, 0.12), 0, 0).applyAxisAngle(UP, rnd(0, 6.28));
    for (let i = 0; i < 2; i++) {
      const a = i * 3.1, D = V(Math.cos(a), 0, Math.sin(a)), side = V(-Math.sin(a), 0, Math.cos(a)), pts = [], sides = [], nrm = [];
      let p = s.clone().add(V(0, 0.12, 0));
      for (let k = 0; k <= 3; k++) { const th = 1.3 - 1.1 * (k / 3), dir = D.clone().multiplyScalar(Math.cos(th)).addScaledVector(UP, Math.sin(th)); pts.push(p.clone()); sides.push(side); nrm.push(UP); p.addScaledVector(dir, 0.08); }
      g.strip(pts, sides, nrm, 0.03, lr, C(0xffffff, 1.05));
    }
    g.tube([s.clone().add(V(0, -0.02, 0)), s.clone().add(V(0, 0.13, 0))], [0.018, 0.012], 4, R('stem'), C(0xffffff));
  }
  return g.build();
}
function shrub(lo) {
  const g = new GB(), crown = V(0, 0.25, 0), n = lo ? 3 : 6;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI, p = V(rnd(-0.12, 0.12), 0.24 + rnd(-0.03, 0.05), rnd(-0.12, 0.12));
    g.card(p, 0.95, 0.5, Q(a, rnd(-0.25, 0.25), 0), R('shrub'), C(0xffffff, rnd(0.85, 1.05)), crown, 0.4);
  }
  return g.build();
}

export function floraGeos() {
  return {
    broad: broadTree(false), broadLo: broadTree(true),
    tall: tallTree(false), tallLo: tallTree(true),
    bamboo: bambooClump(false), bambooLo: bambooClump(true),
    banana: bananaPlant(false, true), banana2: bananaPlant(false, false), bananaLo: bananaPlant(true, false),
    shrub: shrub(false), shrubLo: shrub(true),
  };
}

// গাছের উপকরণ: পাতা দুই দিক থেকেই নরম আলো পায়, দূরেও পাতা পাতলা হয়ে যায় না, বাতাসে দোলে
export function floraMaterial() {
  const m = new THREE.MeshLambertMaterial({ map: floraAtlas(), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
  const uTime = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  float wph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.11;
  float hgt = max(position.y - 0.2, 0.0);
  float sw = sin(uTime * 1.25 + wph) * 0.6 + sin(uTime * 2.6 + wph * 1.7) * 0.4;
  transformed.x += sw * 0.022 * hgt * hgt;
  transformed.z += cos(uTime * 1.05 + wph) * 0.014 * hgt * hgt;
  transformed += objectNormal * sin(uTime * 5.0 + position.x * 60.0 + position.z * 55.0) * 0.0025 * step(0.25, position.y);
#endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
  { vec2 dd = max(abs(dFdx(vMapUv)), abs(dFdy(vMapUv))) * ${S}.0; float lod = log2(max(max(dd.x, dd.y), 1.0)); diffuseColor.a *= 1.0 + lod * 0.35; }`)
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
  };
  m.userData.uTime = uTime;
  return m;
}

// ঘাসের গোছা: সরু ঘাসের পাতা (গোড়া গাঢ়, আগা হালকা), ছনের ফুল, কয়েকটা চওড়া আগাছা
export function grassTuftTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), w = 256, h = 256;
  c.fillStyle = 'rgba(110,140,60,0.02)'; c.fillRect(0, 0, w, h);
  const blade = (x, top, lean, wid, l0, l1, hue) => {
    const g = c.createLinearGradient(0, h, 0, top); g.addColorStop(0, hsl(hue, 45, l0)); g.addColorStop(1, hsl(hue + 8, 50, l1));
    c.fillStyle = g; c.beginPath(); c.moveTo(x - wid, h);
    c.quadraticCurveTo(x - wid * 0.5 + lean * 0.3, (h + top) / 2, x + lean, top);
    c.quadraticCurveTo(x + wid * 0.5 + lean * 0.3, (h + top) / 2, x + wid, h); c.fill();
  };
  for (let i = 0; i < 6; i++) { const x = rnd(40, 216); for (let k = 0; k < 5; k++) { const a = rnd(-1.2, 1.2); leaf(c, x, h - rnd(10, 40), rnd(22, 34), rnd(8, 12), -Math.PI / 2 + a, hsl(rnd(85, 105), 40, rnd(28, 38)), 'rgba(200,230,150,.3)'); } }
  for (let i = 0; i < 150; i++) { const x = rnd(20, 236), top = rnd(10, h * 0.75), dark = Math.random() < 0.3; blade(x, top, rnd(-50, 50), rnd(1.6, 3.4), dark ? 14 : 22, dark ? 34 : rnd(45, 62), rnd(68, 92)); }
  for (let i = 0; i < 5; i++) {
    // ছনের ফুল (হালকা সাদাটে পালক)
    const x = rnd(50, 206), top = rnd(4, 40), lean = rnd(-20, 20);
    c.strokeStyle = 'rgba(160,150,100,1)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, h * 0.55); c.quadraticCurveTo(x + lean * 0.4, top + 40, x + lean, top); c.stroke();
    for (let k = 0; k < 26; k++) { const t = k / 26; c.strokeStyle = `rgba(235,225,200,${rnd(0.5, 0.9)})`; c.beginPath(); const px = x + lean * (0.75 + t * 0.25), py = top + (1 - t) * 34; c.moveTo(px, py); c.lineTo(px + rnd(-7, 7), py - rnd(3, 9)); c.stroke(); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
