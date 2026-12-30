/* বান্দরবান এক্সপ্রেস — ৩ডি মডেল: চান্দের গাড়ি, ট্রাক, মোটরসাইকেল, মানুষ,
 * গাছ, বাঁশঝাড়, কলাগাছ, যাত্রী ছাউনি, মাচাং ঘর, সাইনবোর্ড।
 * সব কোডে বানানো (কোনো বাইরের মডেল ফাইল নেই)। মডেল +z দিকে মুখ করে থাকে। */
import * as THREE from '../../_shared/vendor/three-0.170.0.module.min.js';
import { GRIP, handGeometry, skinMaterial, nails, forearm, sleeveGeometry, watch } from './hands.js';

const lam = (color, extra) => new THREE.MeshLambertMaterial(Object.assign({ color }, extra || {}));
const box = (w, h, d, mat, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; };
const cyl = (rt, rb, h, seg, mat, parent) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); if (parent) parent.add(m); return m; };

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}

/* ---------------------------------------------------------------- মানুষ */
const SKIN = [0x8d5a3b, 0xa86e48, 0x7a4a2f, 0xb98260, 0x9a6040];
const CLOTH = [0xd94848, 0x2f6fb5, 0xe9b434, 0x3e9a5a, 0xf1f1ea, 0x7a4fa0, 0xe06c2c, 0x1d8a8a, 0xc23a7a, 0x445566];
const geoCache = {};
const g = (k, make) => geoCache[k] || (geoCache[k] = make());

export function person(opts) {
  const o = opts || {}, grp = new THREE.Group();
  const skin = lam(o.skin || SKIN[(Math.random() * SKIN.length) | 0]);
  const cloth = lam(o.cloth || CLOTH[(Math.random() * CLOTH.length) | 0]);
  const lower = lam(o.lower || [0x2a2f3a, 0x3b3226, 0x5a2e2e, 0x1f3b5a][(Math.random() * 4) | 0]);
  const sit = !!o.sit;
  const body = new THREE.Mesh(g('pbody', () => new THREE.CylinderGeometry(0.17, 0.2, 0.55, 7)), cloth);
  body.position.y = sit ? 0.32 : 1.07; grp.add(body);
  const head = new THREE.Mesh(g('phead', () => new THREE.SphereGeometry(0.13, 8, 6)), skin);
  head.position.y = sit ? 0.74 : 1.49; grp.add(head);
  const hair = new THREE.Mesh(g('phair', () => new THREE.SphereGeometry(0.135, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2.1)), lam(0x1b1512));
  hair.position.copy(head.position); hair.position.y += 0.015; grp.add(hair);
  if (o.hat || Math.random() < 0.2) {
    const hat = new THREE.Mesh(g('phat', () => new THREE.ConeGeometry(0.3, 0.16, 10)), lam(0xd8b46a));
    hat.position.copy(head.position); hat.position.y += 0.12; grp.add(hat);
  }
  if (sit) {
    const legs = new THREE.Mesh(g('plegS', () => new THREE.BoxGeometry(0.3, 0.12, 0.42)), lower);
    legs.position.set(0, 0.06, 0.18); grp.add(legs);
  } else {
    const legs = new THREE.Mesh(g('plegs', () => new THREE.CylinderGeometry(0.17, 0.12, 0.8, 7)), lower);
    legs.position.y = 0.4; grp.add(legs);
  }
  grp.userData.head = head;
  return grp;
}

/* ----------------------------------------------------------- চান্দের গাড়ি */
// ব্যবহারকারীর Blender নকশা (Chander_Gari_Rig) অনুযায়ী: বাঁকানো বনেট, গ্রিল, বুলবার,
// টো-হুক, আয়না, রোল-কেজ, হেলানো উইন্ডশিল্ড, সিট, বেঞ্চ, ডান দিকে স্টিয়ারিং, বড় চাকা।
// Blender-এ y = সামনে, z = উপরে, x = ডানে। এখানে z = সামনে, y = উপরে, x = বামে।
export const JEEP = { L: 2.46, R: 0.52, SEATS: 13, LEN: 4.55, WID: 2.25 };
const GZ = 0.02; // Blender-এ মাটির উচ্চতা (চাকার নিচ)
const P = (xb, yb, zb) => [-xb, zb - GZ, yb];

// গোল কিনারার বাক্স (Blender-এর Bevel modifier-এর মতো)
const rbCache = new Map();
export function roundedBox(w, h, d, r, m) {
  m = m || 2;
  r = Math.max(0, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002));
  const key = [w, h, d, r, m].map((v) => v.toFixed(3)).join(',');
  if (rbCache.has(key)) return rbCache.get(key);
  const s = 2 * m + 1, geo = new THREE.BoxGeometry(1, 1, 1, s, s, s), p = geo.attributes.position, n = geo.attributes.normal;
  const half = [w / 2, h / 2, d / 2], c = [0, 0, 0], inner = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    for (let a = 0; a < 3; a++) {
      const k = Math.round((p.getComponent(i, a) + 0.5) * s), H = half[a];
      c[a] = k <= m ? -H + (r * k) / m : k >= s - m ? H - (r * (s - k)) / m : 0;
      inner[a] = Math.max(-(H - r), Math.min(H - r, c[a]));
    }
    const dx = c[0] - inner[0], dy = c[1] - inner[1], dz = c[2] - inner[2], l = Math.hypot(dx, dy, dz) || 1;
    if (r > 0) { p.setXYZ(i, inner[0] + (dx / l) * r, inner[1] + (dy / l) * r, inner[2] + (dz / l) * r); n.setXYZ(i, dx / l, dy / l, dz / l); }
    else p.setXYZ(i, c[0], c[1], c[2]);
  }
  rbCache.set(key, geo);
  return geo;
}

const std = (color, metal, rough, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, metalness: metal || 0, roughness: rough === undefined ? 0.5 : rough }, extra || {}));

function nameBoard(text, bg, fg, edge) {
  return canvasTex(512, 96, (c, w, h) => {
    c.fillStyle = bg || '#ffe14f'; c.fillRect(0, 0, w, h);
    c.strokeStyle = edge || '#b8211b'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
    c.lineWidth = 2; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = fg || '#b8211b'; c.font = 'bold 50px "Tiro Bangla", "Noto Sans Bengali", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2 + 4, w - 130);
    // দুই পাশে ফুল
    for (const x of [42, w - 42]) {
      c.fillStyle = '#ff5b8a';
      for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; c.beginPath(); c.ellipse(x + Math.cos(a) * 11, h / 2 + Math.sin(a) * 11, 9, 6, a, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, h / 2, 6, 0, Math.PI * 2); c.fill();
    }
  });
}
function plateTex(text) {
  return canvasTex(256, 80, (c, w, h) => {
    c.fillStyle = '#f4f4ee'; c.fillRect(0, 0, w, h); c.strokeStyle = '#222'; c.lineWidth = 5; c.strokeRect(3, 3, w - 6, h - 6);
    c.fillStyle = '#1a1a1a'; c.font = 'bold 34px "Tiro Bangla", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 3);
  });
}
function artTex(paint) {
  return canvasTex(256, 64, (c, w, h) => {
    const hex = (n) => '#' + n.toString(16).padStart(6, '0');
    c.fillStyle = hex(paint.body); c.fillRect(0, 0, w, h);
    const cols = ['#ff5b8a', '#ffd23f', '#ffffff', '#7ee081', '#ff8c42'];
    for (let i = 0; i < 9; i++) {
      const x = 16 + i * 28, y = 32;
      for (let p = 0; p < 6; p++) {
        c.fillStyle = cols[(i + p) % cols.length]; c.beginPath();
        c.ellipse(x + Math.cos((p * Math.PI) / 3) * 8, y + Math.sin((p * Math.PI) / 3) * 8, 6, 4, (p * Math.PI) / 3, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#3b2557'; c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = hex(paint.trim); c.fillRect(0, 0, w, 6); c.fillRect(0, h - 6, w, 6);
  });
}

// হর্ন বোতামের ছাপ আর মিটারের মুখ
let hornT = null;
const hornTex = () => hornT || (hornT = canvasTex(256, 256, (c, w) => {
  c.fillStyle = '#17171a'; c.fillRect(0, 0, w, w);
  c.fillStyle = '#b81d26'; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.fill();
  c.strokeStyle = '#f0cc62'; c.lineWidth = 8; c.beginPath(); c.arc(128, 128, 110, 0, 7); c.stroke();
  c.lineWidth = 3; c.beginPath(); c.arc(128, 128, 96, 0, 7); c.stroke();
  // পাহাড় আর সূর্য
  c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(160, 78, 14, 0, 7); c.fill();
  c.fillStyle = '#f5e6b8'; c.beginPath(); c.moveTo(56, 130); c.lineTo(100, 70); c.lineTo(124, 102); c.lineTo(150, 86); c.lineTo(200, 130); c.fill();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = 'bold 52px "Tiro Bangla", "Noto Sans Bengali", sans-serif'; c.fillText('হর্ন', 128, 172);
}));
const gaugeT = {};
const gaugeTex = (kind) => gaugeT[kind] || (gaugeT[kind] = canvasTex(128, 128, (c, w) => {
  c.fillStyle = '#0d0e10'; c.fillRect(0, 0, w, w);
  c.strokeStyle = '#e9e4d4'; c.fillStyle = '#e9e4d4'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, N = kind === 'speed' ? 8 : 4;
  for (let k = 0; k <= N * 2; k++) {
    const a = a0 + (a1 - a0) * (k / (N * 2)), big = k % 2 === 0;
    c.lineWidth = big ? 4 : 2; c.beginPath(); c.moveTo(64 + Math.cos(a) * (big ? 44 : 50), 64 + Math.sin(a) * (big ? 44 : 50)); c.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); c.stroke();
    if (big && kind === 'speed') { c.font = 'bold 15px sans-serif'; c.fillText(String(k * 5), 64 + Math.cos(a) * 32, 64 + Math.sin(a) * 32); }
  }
  if (kind === 'temp') { c.fillStyle = '#d33'; c.beginPath(); c.arc(64, 64, 57, a1 - 0.5, a1); c.lineTo(64, 64); c.fill(); c.font = 'bold 20px sans-serif'; c.fillStyle = '#e9e4d4'; c.fillText('°', 64, 92); }
  else { c.font = '12px sans-serif'; c.fillText('km/h', 64, 94); }
  c.fillStyle = '#333'; c.beginPath(); c.arc(64, 64, 7, 0, 7); c.fill();
}));
// টায়ারের খাঁজ (tread) — Lathe-এর uv: u = চারপাশে, v = প্রোফাইল বরাবর
let treadT = null;
const treadTex = () => treadT || (treadT = canvasTex(1024, 64, (c, w, h) => {
  c.fillStyle = '#1c1c1d'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#2a2a2b'; c.fillRect(0, 0, w, h * 0.3); c.fillRect(0, h * 0.7, w, h * 0.3); // পাশের দেয়াল
  c.fillStyle = '#0b0b0b';
  for (let i = 0; i < 40; i++) {
    const x = (i / 40) * w;
    c.beginPath(); c.moveTo(x, h * 0.34); c.lineTo(x + 12, h * 0.5); c.lineTo(x, h * 0.66); c.lineTo(x + 6, h * 0.66); c.lineTo(x + 18, h * 0.5); c.lineTo(x + 6, h * 0.34); c.fill();
  }
  c.fillStyle = '#3a3a3b'; c.fillRect(0, h * 0.12, w, 2); c.fillRect(0, h * 0.86, w, 2);
}));
let tireG = null;
function tireGeo() {
  if (tireG) return tireG;
  // বাইরের ব্যাসার্ধ ০.৫২, প্রস্থ ০.৩৪, কাঁধ গোল (Blender: TireEdge bevel)
  const pts = [], R = 0.52, W = 0.17, sh = 0.065, rin = 0.3;
  pts.push(new THREE.Vector2(rin, -W));
  for (let k = 0; k <= 5; k++) { const a = -Math.PI / 2 + (k / 5) * (Math.PI / 2); pts.push(new THREE.Vector2(R - sh + Math.cos(a) * sh, -W + sh + Math.sin(a) * sh)); }
  for (let k = 0; k <= 5; k++) { const a = (k / 5) * (Math.PI / 2); pts.push(new THREE.Vector2(R - sh + Math.cos(a) * sh, W - sh + Math.sin(a) * sh)); }
  pts.push(new THREE.Vector2(rin, W));
  tireG = new THREE.LatheGeometry(pts, 36);
  tireG.rotateZ(Math.PI / 2); // অক্ষ x বরাবর
  return tireG;
}

// একটা চাকা: টায়ার, রং করা রিম, ক্রোম হাব, নাট
function wheel(matRim, matHub, matDark) {
  const spin = new THREE.Group();
  spin.add(new THREE.Mesh(tireGeo(), std(0xffffff, 0, 0.9, { map: treadTex() })));
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.37, 24), matRim); rim.rotation.z = Math.PI / 2; spin.add(rim);
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.385, 24), matDark); dish.rotation.z = Math.PI / 2; spin.add(dish);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.41, 16), matHub); hub.rotation.z = Math.PI / 2; spin.add(hub);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2, nut = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 6), matHub);
    nut.rotation.z = Math.PI / 2; nut.position.set(0, Math.cos(a) * 0.17, Math.sin(a) * 0.17); spin.add(nut);
  }
  return spin;
}

export function jeep(paint, opts) {
  const o = opts || {}, root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const BODY = std(paint.body, 0.25, 0.32), DARK = std(0x0b0b0d, 0.15, 0.65), CHROME = std(0xc7cbd0, 0.95, 0.18);
  const SEAT = std(0x3a2a20, 0, 0.8), CAGE = std(paint.roof || 0x111111, 0.3, 0.45);
  const GLASS = std(0x8cc8dd, 0, 0.05, { transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
  const HEAD = std(0xfff4c8, 0, 0.1, { emissive: 0xfff0b0, emissiveIntensity: 1.6 });
  const TAIL = std(0xe0140c, 0, 0.2, { emissive: 0xc01008, emissiveIntensity: 1.2 });
  const SIDE = paint.art ? std(0xffffff, 0.2, 0.35, { map: artTex(paint) }) : BODY;

  // bbox(Blender অবস্থান, Blender মাপ [প্রস্থ, দৈর্ঘ্য, উচ্চতা], বেভেল)
  const bbox = (loc, dims, mat, bev, rotX) => {
    const m = new THREE.Mesh(roundedBox(dims[0], dims[2], dims[1], bev === undefined ? 0.04 : bev), mat);
    m.position.set(...P(...loc)); if (rotX) m.rotation.x = rotX; body.add(m); return m;
  };
  // cyl(অবস্থান, ব্যাসার্ধ, দৈর্ঘ্য, অক্ষ 'x' | 'y'(সামনে) | 'z'(উপরে))
  const tube = (loc, r, len, axis, mat, seg, tilt) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg || 14), mat);
    m.position.set(...P(...loc));
    if (axis === 'x') m.rotation.z = Math.PI / 2; else if (axis === 'y') m.rotation.x = Math.PI / 2;
    if (tilt) m.rotation.x += tilt;
    body.add(m); return m;
  };

  // কাঠামো আর মেঝে
  bbox([0, -0.02, 0.86], [1.68, 3.85, 0.34], DARK);
  bbox([0, -0.35, 1.06], [1.62, 2.55, 0.1], BODY, 0.03);

  // বাঁকানো বনেট (Blender: grid + arch + slope)
  {
    const geo = new THREE.PlaneGeometry(1.32, 1.22, 16, 16), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), yb = p.getY(i) + 1.24;
      const z = 1.66 + Math.cos((x / 0.72) * (Math.PI * 0.45)) * 0.14 + (yb - 0.63) * -0.06;
      p.setXYZ(i, -x, z - GZ, yb);
    }
    geo.computeVertexNormals();
    // উপরের দিকে মুখ করা নিশ্চিত
    if (geo.attributes.normal.getY(0) < 0) { geo.index.array.reverse(); geo.computeVertexNormals(); }
    const hood = new THREE.Mesh(geo, BODY.clone()); hood.material.side = THREE.DoubleSide; body.add(hood);
    // বনেটের মাঝখানে রঙের দাগ
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1.2), std(paint.trim, 0.2, 0.35, { polygonOffset: true, polygonOffsetFactor: -2 }));
    stripe.rotation.x = -Math.PI / 2 + Math.atan(0.06); stripe.position.set(0, 1.763 - GZ + 0.004, 1.24); body.add(stripe);
  }
  for (const s of [-1, 1]) bbox([s * 0.64, 1.24, 1.44], [0.08, 1.2, 0.46], BODY, 0.02);
  // গ্রিল আর লুভার
  bbox([0, 1.85, 1.43], [1.32, 0.14, 0.54], DARK);
  for (let i = -2; i <= 2; i++) bbox([i * 0.16, 1.91, 1.43], [0.05, 0.05, 0.42], BODY, 0.01);
  // হেডলাইট
  for (const s of [-1, 1]) {
    tube([s * 0.48, 1.93, 1.48], 0.13, 0.05, 'y', CHROME, 24);
    tube([s * 0.48, 1.955, 1.48], 0.105, 0.04, 'y', HEAD, 24);
  }
  // সামনের বাম্পার, বুলবার, টো-হুক
  bbox([0, 2.04, 0.95], [1.92, 0.24, 0.18], BODY);
  tube([0, 2.16, 1.18], 0.035, 1.15, 'x', DARK);
  for (const s of [-1, 1]) {
    const post = tube([s * 0.46, 2.12, 1.06], 0.035, 0.34, 'z', DARK); post.rotation.x = -0.38;
    bbox([s * 0.72, 2.15, 0.96], [0.08, 0.16, 0.08], CHROME, 0.015);
  }
  // পেছনের বাম্পার আর লাল আলো
  bbox([0, -2.02, 0.95], [1.88, 0.22, 0.18], DARK);
  for (const s of [-1, 1]) bbox([s * 0.74, -1.985, 1.38], [0.16, 0.04, 0.26], TAIL, 0.015);
  // মাডগার্ড, পেছনের পাশের প্যানেল, আয়না
  for (const s of [-1, 1]) {
    bbox([s * 0.9, 1.26, 1.23], [0.42, 1.18, 0.11], BODY);
    bbox([s * 0.82, -1.04, 1.43], [0.14, 1.82, 0.72], SIDE);
    bbox([s * 0.82, -1.04, 1.62], [0.16, 1.84, 0.05], std(paint.trim, 0.2, 0.35), 0.01); // রঙের দাগ
  }
  // আয়না: উইন্ডশিল্ডের ফ্রেম থেকে বাঁকানো রড, কালো খোল, পেছনমুখী কাচ (খেলোয়াড়ের গাড়িতে আসল প্রতিফলন)
  const mirrorGlass = (w, h, u0, u1) => {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + (u1 - u0) * uv.getX(i));
    const m = new THREE.Mesh(g, o.mirror ? new THREE.MeshBasicMaterial({ map: o.mirror, color: 0xe8eef2 }) : std(0xa9bccb, 0.6, 0.12, { emissive: 0x2a3440 }));
    m.rotation.y = Math.PI; return m;
  };
  const rod = (a, b, r) => { // দুই বিন্দুর মাঝে রড (Blender স্থানাঙ্ক)
    const A = new THREE.Vector3(...P(...a)), B = new THREE.Vector3(...P(...b)), d = B.clone().sub(A);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), DARK);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); body.add(m); return m;
  };
  for (const s of [-1, 1]) {
    rod([s * 0.83, 0.6, 1.78], [s * 0.96, 0.58, 1.84], 0.016);
    rod([s * 0.96, 0.58, 1.84], [s * 1.04, 0.57, 1.93], 0.016);
    const mg = new THREE.Group(); mg.position.set(...P(s * 1.08, 0.56, 1.99)); mg.rotation.y = -0.22 * s; body.add(mg);
    const shell = new THREE.Mesh(roundedBox(0.25, 0.17, 0.07, 0.03), DARK); shell.position.z = 0.012; mg.add(shell);
    const gl = mirrorGlass(0.215, 0.135, s > 0 ? 0.5 : 1, s > 0 ? 0 : 0.5); gl.position.z = -0.025; mg.add(gl);
  }
  // ভেতরের মাঝখানের আয়না (চালকের আসন থেকে দেখা যায়)
  {
    rod([0, 0.6, 2.3], [0, 0.56, 2.2], 0.012);
    const mg = new THREE.Group(); mg.position.set(...P(0, 0.54, 2.15)); mg.rotation.set(0.04, 0.38, 0); body.add(mg);
    const shell = new THREE.Mesh(roundedBox(0.3, 0.085, 0.04, 0.02), DARK); shell.position.z = 0.008; mg.add(shell);
    const gl = mirrorGlass(0.28, 0.068, 1, 0); gl.position.z = -0.0135; mg.add(gl);
  }
  // পেছনের দরজা আর অতিরিক্ত চাকা
  bbox([0, -1.9, 1.43], [1.76, 0.14, 0.72], BODY);
  {
    const spare = wheel(BODY, DARK, DARK); spare.scale.setScalar(0.78);
    spare.rotation.y = Math.PI / 2; spare.position.set(...P(0, -2.16, 1.46)); body.add(spare);
  }
  // নম্বর প্লেট
  for (const [y, rot] of [[2.165, 0], [-2.135, Math.PI]]) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.13), new THREE.MeshStandardMaterial({ map: plateTex('পাহাড় ১১-২৬'), roughness: 0.6 }));
    pl.position.set(...P(0, y, y > 0 ? 0.95 : 0.95)); pl.rotation.y = rot; body.add(pl);
  }
  // ধোঁয়ার পাইপ
  tube([-0.55, -1.95, 0.74], 0.035, 0.4, 'y', DARK, 8);

  // হেলানো উইন্ডশিল্ড: ফাঁপা ফ্রেম + কাচ
  {
    const ws = new THREE.Group(); ws.position.set(...P(0, 0.62, 1.99)); ws.rotation.x = -0.17; body.add(ws);
    const bar = (w, h, x, y) => { const m = new THREE.Mesh(roundedBox(w, h, 0.09, 0.02), BODY); m.position.set(x, y, 0); ws.add(m); };
    bar(1.66, 0.08, 0, 0.29); bar(1.66, 0.1, 0, -0.28); bar(0.09, 0.66, 0.785, 0); bar(0.09, 0.66, -0.785, 0);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), GLASS); ws.add(gl);
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.24), new THREE.MeshStandardMaterial({ map: nameBoard(o.name || 'বান্দরবান এক্সপ্রেস'), roughness: 0.6 }));
    nb.position.set(0, 0.47, 0.03); ws.add(nb);
    const nbBack = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.24), new THREE.MeshStandardMaterial({ map: nameBoard(o.motto || 'নিরাপদে চলুন', '#12603c', '#fff3c4', '#f0cc62'), roughness: 0.6, emissive: 0x0a2a1a }));
    nbBack.position.set(0, 0.47, 0.01); nbBack.rotation.y = Math.PI; ws.add(nbBack);
    var backBoard = nbBack; // চালকের আসন থেকে এটা আধখানা দেখায়, তাই তখন লুকানো থাকে
    // তার বদলে ফ্রেমের গায়ে ছোট স্টিকার
    const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.068), new THREE.MeshBasicMaterial({ map: nameBoard(o.motto || 'নিরাপদে চলুন', '#12603c', '#fff3c4', '#f0cc62'), color: 0xd8d8d8 }));
    sticker.position.set(-0.42, 0.292, -0.047); sticker.rotation.y = Math.PI; ws.add(sticker);
    for (const sx of [-0.6, 0.6]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6), DARK); st.position.set(sx, 0.38, 0); ws.add(st); }
  }
  // ড্যাশবোর্ড
  bbox([0, 0.5, 1.74], [1.5, 0.22, 0.2], DARK, 0.03);

  // রোল-কেজ (ছাদের রড), জোড়ায় গোল বল
  const TOP = 2.46, rr = 0.042;
  for (const x of [-0.78, 0.78]) {
    for (const y of [0.02, -1.78]) {
      tube([x, y, 1.82], rr, 1.32, 'z', CAGE);
      const j = new THREE.Mesh(new THREE.SphereGeometry(rr * 1.25, 12, 8), CAGE); j.position.set(...P(x, y, TOP)); body.add(j);
    }
    tube([x, -0.88, TOP], rr, 1.84, 'y', CAGE);
    tube([x, -0.88, 1.9], rr * 0.7, 1.8, 'y', CAGE); // যাত্রীদের ধরার রড
  }
  for (const y of [0.02, -1.78, -0.88]) tube([0, y, TOP], rr, 1.6, 'x', CAGE);

  // সামনের সিট (হেলানো পিঠ) আর পেছনের লম্বা বেঞ্চ
  for (const s of [-1, 1]) {
    bbox([s * 0.42, 0.16, 1.26], [0.46, 0.46, 0.14], SEAT);
    bbox([s * 0.42, -0.07, 1.56], [0.46, 0.12, 0.56], SEAT, 0.04, -0.14);
    bbox([s * 0.58, -1.02, 1.3], [0.36, 1.62, 0.13], SEAT);
    bbox([s * 0.73, -1.02, 1.55], [0.05, 1.62, 0.36], SEAT, 0.02); // হেলান
  }
  // স্টিয়ারিং (ডান দিকে, RHD): চামড়ার রিম (সেলাই, কাঠের অংশ), ফাঁকা স্টিলের স্পোক, হর্ন, ঘোরানোর বল, লিভার
  {
    const LEATHER = std(0x2a1c15, 0, 0.55), STEEL = std(0xd3d7dc, 0.55, 0.28), HUB = std(0x17171a, 0.2, 0.4);
    const WOOD = std(0x9a5a24, 0.05, 0.3), THREAD = std(0xe8c98a, 0, 0.7), RED = std(0xd8261e, 0.1, 0.4);
    const colm = tube([0.42, 0.5, 1.62], 0.03, 0.46, 'z', STEEL, 10); colm.rotation.x = -1.05;
    const shroud = tube([0.42, 0.45, 1.66], 0.055, 0.2, 'z', HUB, 14); shroud.rotation.x = -1.05;
    const mount = new THREE.Group(); mount.position.set(...P(0.42, 0.33, 1.785)); mount.rotation.x = 0.52; body.add(mount);
    // ইন্ডিকেটর আর ওয়াইপারের লিভার (চাকার সাথে ঘোরে না)
    for (const s of [-1, 1]) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.17, 8), HUB);
      stalk.position.set(s * 0.12, -0.012, 0.06); stalk.rotation.z = Math.PI / 2 - s * 0.14; mount.add(stalk);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 10), s > 0 ? STEEL : RED);
      tip.position.set(s * 0.215, 0.001, 0.06); tip.rotation.copy(stalk.rotation); mount.add(tip);
    }
    var sw = new THREE.Group(); mount.add(sw);
    const add = (geo, mat, x, y, z, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.rotation.z = rz || 0; sw.add(m); return m; };
    // রিমে হাতের খাঁজ: একটু ঢেউ খেলানো টরাস
    const rim = new THREE.TorusGeometry(0.19, 0.025, 14, 96), rp = rim.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const x = rp.getX(i), y = rp.getY(i), a = Math.atan2(y, x), r = Math.hypot(x, y), bump = 1 + 0.14 * Math.max(0, Math.cos(a * 18)) * (r < 0.19 ? 1 : 0.2);
      const k = 0.19 + (r - 0.19) * bump; rp.setXY(i, Math.cos(a) * k, Math.sin(a) * k); rp.setZ(i, rp.getZ(i) * bump);
    }
    rim.computeVertexNormals(); add(rim, LEATHER);
    // উপরে আর নিচে পালিশ করা কাঠ, দুই মাথায় স্টিলের আংটা; ঠিক ১২টায় লাল দাগ
    for (const [mid, len] of [[Math.PI / 2, 0.95], [-Math.PI / 2, 0.7]]) {
      add(new THREE.TorusGeometry(0.19, 0.0305, 14, 32, len), WOOD, 0, 0, 0, mid - len / 2);
      for (const e of [-1, 1]) add(new THREE.TorusGeometry(0.19, 0.0325, 14, 4, 0.04), STEEL, 0, 0, 0, mid + (e * len) / 2 - 0.02);
    }
    add(new THREE.TorusGeometry(0.19, 0.032, 14, 6, 0.11), RED, 0, 0, 0, Math.PI / 2 - 0.055);
    // ৯টা আর ৩টার জায়গায় মোটা ধরার জায়গা
    for (const a of [GRIP, Math.PI - GRIP]) add(new THREE.TorusGeometry(0.19, 0.031, 12, 16, 0.5), LEATHER, 0, 0, 0, a - 0.25);
    // চালকের দিকে ভেতরের কিনারে চামড়ার সেলাই
    const STITCH = 84, stitches = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0035, 0.011, 0.003), THREAD, STITCH), dm = new THREE.Object3D();
    for (let i = 0; i < STITCH; i++) {
      const a = (i / STITCH) * Math.PI * 2;
      dm.position.set(Math.cos(a) * 0.176, Math.sin(a) * 0.176, -0.0285); dm.rotation.z = a - Math.PI / 2 + (i % 2 ? 0.6 : -0.6); dm.updateMatrix();
      stitches.setMatrixAt(i, dm.matrix);
    }
    sw.add(stitches);
    // তিনটা স্পোক (দুই পাশে আর নিচে): রিমের দিকে চওড়া, মাঝে লম্বা ফাঁক, গোড়ায় স্ক্রু
    const shape = new THREE.Shape();
    shape.moveTo(0.035, -0.032); shape.quadraticCurveTo(0.1, -0.018, 0.175, -0.034); shape.lineTo(0.175, 0.034); shape.quadraticCurveTo(0.1, 0.018, 0.035, 0.032);
    const hole = new THREE.Path(); hole.absellipse(0.12, 0, 0.032, 0.009, 0, Math.PI * 2, true); shape.holes.push(hole);
    const spokeG = new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 16 });
    const screwG = new THREE.SphereGeometry(0.0065, 10, 8);
    for (const a of [Math.PI * 0.06, Math.PI * 0.94, -Math.PI / 2]) {
      add(spokeG, STEEL, 0, 0, 0.004, a);
      add(screwG, HUB, Math.cos(a) * 0.078, Math.sin(a) * 0.078, -0.001);
    }
    // হাব: কালো প্যাড, স্টিলের দুই আংটা, মাঝে হর্ন বোতাম
    const hub = add(new THREE.CylinderGeometry(0.064, 0.072, 0.046, 32), HUB, 0, 0, -0.004); hub.rotation.x = Math.PI / 2;
    add(new THREE.TorusGeometry(0.063, 0.0055, 8, 40), STEEL, 0, 0, -0.027);
    add(new THREE.TorusGeometry(0.048, 0.0035, 8, 40), STEEL, 0, 0, -0.03);
    const horn = add(new THREE.CircleGeometry(0.047, 32), new THREE.MeshStandardMaterial({ map: hornTex(), roughness: 0.35, emissive: 0x220a0a }), 0, 0, -0.0285);
    horn.rotation.y = Math.PI;
    // ঘোরানোর বল (পাহাড়ি বাঁকে এক হাতে ঘোরানোর জন্য)
    const ka = Math.PI * 0.36, kx = Math.cos(ka) * 0.19, ky = Math.sin(ka) * 0.19;
    add(new THREE.TorusGeometry(0.031, 0.007, 8, 20), STEEL, kx, ky, 0, ka).rotation.set(Math.PI / 2, ka - Math.PI / 2, 0, 'ZXY');
    const stem = add(new THREE.CylinderGeometry(0.009, 0.009, 0.035, 8), STEEL, kx, ky, -0.038); stem.rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.025, 16, 12), RED, kx, ky, -0.064);
    add(new THREE.TorusGeometry(0.0245, 0.003, 6, 24), THREAD, kx, ky, -0.064);
    // চালকের হাত (hands.js): চাকার সাথে ঘোরে, বেশি ঘুরলে নতুন করে ধরে (শুধু চালকের আসনের দৃশ্যে)
    const SKIN = skinMaterial(), SLEEVE = std(0x4f7596, 0, 0.92, { side: THREE.DoubleSide }), arms = new THREE.Group(); body.add(arms); arms.visible = false;
    const list = [];
    for (const s of [-1, 1]) {
      const grip = new THREE.Vector3(s * Math.cos(GRIP) * 0.19, Math.sin(GRIP) * 0.19, 0);
      const hand = new THREE.Group(); hand.add(new THREE.Mesh(handGeometry(s), SKIN), nails(s)); arms.add(hand);
      const fore = forearm(s, SKIN); arms.add(fore.mesh);
      const cuff = new THREE.Mesh(sleeveGeometry(), SLEEVE); arms.add(cuff);
      const band = s > 0 ? watch() : null; if (band) arms.add(band); // বাঁ হাতে ঘড়ি
      list.push({ hand, fore, cuff, band, home: s > 0 ? GRIP : Math.PI - GRIP, turn: 0, move: null, elbow: new THREE.Vector3(-0.42 + s * 0.31, 1.45, -0.04) });
    }
    const up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), d = new THREE.Vector3(), out = new THREE.Vector3(), side = new THREE.Vector3(), qt = new THREE.Quaternion(), mx = new THREE.Matrix4();
    /* হাত চাকার সাথে ঘোরে; বেশি ঘুরে গেলে একটা হাত রিম থেকে তুলে পেছনে এনে আবার ধরে
     * (একবারে একটাই হাত, তাই অন্যটা চাকা ধরে থাকে) — আসল চালকের মতো */
    const REACH = 0.85, zAxis = new THREE.Vector3(0, 0, 1), qz = new THREE.Quaternion();
    let last = 0;
    const regrip = (a, to) => { a.move = { t: 0, from: a.turn, to }; };
    var poseArms = (wheel, dt) => {
      const delta = wheel - last; last = wheel;
      let busy = false;
      for (const a of list) {
        if (a.move) {
          const mv = a.move; mv.t = Math.min(1, mv.t + dt / 0.3);
          a.turn = mv.from + (mv.to - mv.from) * mv.t * mv.t * (3 - 2 * mv.t);
          a.lift = Math.sin(Math.PI * mv.t); busy = true;
          if (mv.t === 1) a.move = null;
        } else { a.turn = Math.max(-1.15, Math.min(1.15, a.turn + delta)); a.lift = 0; }
      }
      if (!busy) {
        const far = list[0].turn * delta >= list[1].turn * delta ? list : [list[1], list[0]];
        const over = far.find((a) => Math.abs(a.turn) > REACH);
        if (over) regrip(over, -Math.sign(over.turn) * 0.3);
        else if (Math.abs(delta) < 0.004 && Math.abs(wheel) < 0.1) { // চাকা সোজা হলে ৯টা-৩টায় ফেরে
          const off = list.find((a) => Math.abs(a.turn) > 0.1);
          if (off) regrip(off, 0);
        }
      }
      body.updateMatrixWorld(true);
      for (const a of list) {
        const ang = a.home + a.turn, lift = a.lift || 0, r = 0.19 + 0.025 * lift;
        v.set(Math.cos(ang) * r, Math.sin(ang) * r, -0.065 * lift).applyQuaternion(mount.quaternion).add(mount.position);
        a.hand.position.copy(v);
        a.hand.quaternion.copy(mount.quaternion).multiply(qz.setFromAxisAngle(zAxis, a.turn * 0.72)); // কব্জি কনুইয়ের দিকে খানিকটা থেকে যায়
        const wrist = a.fore.update(a.hand.position, a.hand.quaternion, a.elbow), elbow = wrist.elbow;
        d.copy(wrist.point).sub(elbow); const len = d.length(); d.normalize(); qt.setFromUnitVectors(up, d);
        a.cuff.position.copy(elbow).addScaledVector(d, len * 0.5); a.cuff.quaternion.copy(qt); a.cuff.scale.set(1, len, 1);
        if (a.band) { // ডায়ালটা হাতের পিঠের দিকে (চালকের চোখের দিকে)
          out.copy(wrist.thin); if (out.y - out.z * 0.6 < 0) out.negate(); side.copy(wrist.along).cross(out);
          a.band.position.copy(wrist.point); a.band.quaternion.setFromRotationMatrix(mx.makeBasis(side, wrist.along, out));
          const [strap, dial] = a.band.children; // বেল্ট কব্জির মাপে, ডায়াল তার গায়ে; চোখের দিকে একটু ঘোরানো
          strap.scale.set((wrist.rx + 0.0012) / 0.0285, 1, (wrist.ry + 0.0012) / 0.0285);
          const turn = Math.max(-0.55, Math.min(0.55, Math.atan2(side.y - side.z * 0.6, out.y - out.z * 0.6)));
          dial.rotation.y = turn; dial.position.set(Math.sin(turn) * (wrist.ry - 0.0255), 0, Math.cos(turn) * (wrist.ry - 0.0255));
        }
      }
    };
    var armsGroup = arms;
  }
  // মিটার: স্পিডোমিটার (কাঁটা ঘোরে) আর তাপমাত্রা
  {
    const panel = new THREE.Group(); panel.position.set(...P(0.42, 0.385, 1.84)); panel.rotation.set(0.35, Math.PI, 0); body.add(panel);
    const bez = new THREE.Mesh(roundedBox(0.3, 0.13, 0.02, 0.01), std(0x151517, 0.2, 0.5)); panel.add(bez);
    var needles = [];
    for (const [x, r, kind] of [[-0.065, 0.052, 'speed'], [0.085, 0.036, 'temp']]) {
      const face = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ map: gaugeTex(kind) })); face.position.set(x, 0, 0.0115); panel.add(face);
      const rimG = new THREE.Mesh(new THREE.TorusGeometry(r, 0.005, 6, 32), CHROME); rimG.position.set(x, 0, 0.012); panel.add(rimG);
      const nd = new THREE.Group(); nd.position.set(x, 0, 0.014); panel.add(nd);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.004, r * 0.85, 0.002), new THREE.MeshBasicMaterial({ color: 0xff4a2a })); bar.position.y = r * 0.38; nd.add(bar);
      needles.push({ nd, kind });
    }
    // সুইচ আর চাবি
    for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 6), CHROME); t.position.set(-0.24 - k * 0.05, -0.02, 0.02); t.rotation.x = Math.PI / 2; panel.add(t); }
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.035, 0.006), std(0xd8b04a, 0.8, 0.3)); key.position.set(0.2, -0.03, 0.025); panel.add(key);
  }
  // উইন্ডশিল্ডের উপরে রঙিন ঝালর, মাঝের আয়না থেকে ঝোলানো মালা
  {
    const cols = [0xd8261e, 0xf3c623, 0x2a9a4a, 0x2f6fb5, 0xf07c1e];
    const g = new THREE.ConeGeometry(0.011, 0.045, 5); g.rotateX(Math.PI); g.translate(0, -0.022, 0);
    for (let k = 0; k < 44; k++) {
      const x = -0.68 + (k / 43) * 1.36, t = new THREE.Mesh(g, std(cols[k % cols.length], 0, 0.85));
      t.position.set(...P(x, 0.575, 2.255)); t.rotation.z = (Math.random() - 0.5) * 0.2; body.add(t);
    }
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.38, 4), std(0xf3c623, 0, 0.8)); cord.rotation.z = Math.PI / 2; cord.position.set(...P(0, 0.575, 2.258)); body.add(cord);
    for (let k = 0; k < 5; k++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(k === 4 ? 0.012 : 0.0065, 8, 6), std(k === 4 ? 0xd8261e : 0xf1e6c8, 0.1, 0.5));
      b.position.set(...P(0, 0.535, 2.11 - k * 0.016)); body.add(b);
    }
  }

  // চাকা
  const wheels = [];
  for (const [xb, yb, front] of [[-0.98, 1.28, 1], [0.98, 1.28, 1], [-0.98, -1.18, 0], [0.98, -1.18, 0]]) {
    const pivot = new THREE.Group(); pivot.position.set(...P(xb, yb, 0.54)); root.add(pivot);
    const spin = wheel(BODY, CHROME, DARK); pivot.add(spin);
    wheels.push({ pivot, spin, front: !!front });
  }

  // যাত্রী: দুই বেঞ্চে ৫ জন করে, চালকের পাশে ১ জন, পেছনের পাদানিতে দাঁড়িয়ে ২ জন
  const pax = [];
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const p = person({ sit: true }); p.position.set(...P(s * 0.56, -0.38 - i * 0.32, 1.365)); p.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    p.visible = false; body.add(p); pax.push(p);
  }
  const driver = person({ sit: true, cloth: 0xf1f1ea, hat: false }); driver.position.set(...P(0.42, 0.2, 1.33)); body.add(driver);
  const front = person({ sit: true }); front.position.set(...P(-0.42, 0.2, 1.33)); front.visible = false; body.add(front); pax.push(front);
  for (const s of [-1, 1]) {
    const p = person({}); p.position.set(...P(s * 0.66, -2.12, 1.04)); p.visible = false; body.add(p); pax.push(p);
  }

  root.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  root.userData = { body, wheels, pax, driver, sw, arms: armsGroup, poseArms, needles, backBoard, len: JEEP.LEN, wid: JEEP.WID };
  return root;
}

/* ---------------------------------------------------------------- ট্রাক */
export function truck() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const cab = lam(pick([0xd9472b, 0x2d6db3, 0xe2a82a, 0x2f8a55])), wood = lam(pick([0xd8b04a, 0x2e7fb8, 0xc94a3a])), dark = lam(0x1d1f22), black = lam(0x111111);
  box(2.2, 0.3, 7.0, dark, 0, 0.7, 0, body);
  box(2.3, 1.6, 1.9, cab, 0, 1.75, 2.45, body);
  box(2.32, 0.5, 0.9, cab, 0, 1.1, 3.55, body);
  box(2.0, 0.7, 0.05, lam(0x9ec7dd), 0, 2.15, 3.42, body);
  box(2.4, 1.5, 4.6, wood, 0, 1.75, -0.9, body);
  box(2.2, 0.08, 4.5, lam(0x6b4a2a), 0, 2.52, -0.9, body);
  box(2.42, 0.25, 4.62, lam(0xffffff), 0, 2.4, -0.9, body); // রঙিন কাঠের ফ্রেমের মাথা
  const wheels = [];
  for (const [x, z] of [[1.0, 2.6], [-1.0, 2.6], [1.0, -1.6], [-1.0, -1.6], [1.0, -2.6], [-1.0, -2.6]]) {
    const w = cyl(0.5, 0.5, 0.35, 14, black); w.rotation.z = Math.PI / 2; w.position.set(x, 0.5, z); root.add(w); wheels.push(w);
  }
  root.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  root.userData = { body, wheels, len: 7.2, wid: 2.4 };
  return root;
}

export function motorbike() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const paint = lam(pick([0xc23a2e, 0x1f1f1f, 0x2f6fb5])), black = lam(0x111111), steel = lam(0x9aa0a6);
  box(0.25, 0.35, 1.3, paint, 0, 0.65, 0, body);
  box(0.3, 0.12, 0.6, black, 0, 0.88, -0.15, body);
  box(0.6, 0.05, 0.05, steel, 0, 1.05, 0.55, body);
  const wheels = [];
  for (const z of [0.62, -0.62]) { const w = cyl(0.3, 0.3, 0.1, 12, black); w.rotation.z = Math.PI / 2; w.position.set(0, 0.3, z); root.add(w); wheels.push(w); }
  const r = person({}); r.position.set(0, -0.15, -0.1); r.scale.setScalar(0.95); body.add(r);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lam(pick([0xffffff, 0xe9b434, 0xd94848])));
  helmet.position.set(0, 1.34, -0.1); body.add(helmet);
  root.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  root.userData = { body, wheels, len: 1.9, wid: 0.8 };
  return root;
}

/* --------------------------------------------------- গাছ (Instanced-এর জন্য) */
// জ্যামিতিগুলো মিশিয়ে একটায় (vertex color সহ), যাতে প্রতি ধরনে একটাই draw call হয়
function paint(geo, color, jitter) {
  const n = geo.attributes.position.count, c = new Float32Array(n * 3), col = new THREE.Color(color), tmp = new THREE.Color();
  for (let i = 0; i < n; i++) {
    tmp.copy(col); if (jitter) tmp.offsetHSL((Math.random() - 0.5) * jitter * 0.1, 0, (Math.random() - 0.5) * jitter * 0.25);
    c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}
export function merge(list) {
  const geos = list.map((x) => (x.index ? x.toNonIndexed() : x));
  let n = 0; geos.forEach((x) => (n += x.attributes.position.count));
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const x of geos) { pos.set(x.attributes.position.array, o * 3); col.set(x.attributes.color.array, o * 3); o += x.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeVertexNormals();
  return out;
}
const tr = (geo, x, y, z, rx, ry, rz, s) => { geo.rotateX(rx || 0); geo.rotateY(ry || 0); geo.rotateZ(rz || 0); if (s) geo.scale(s[0], s[1], s[2]); geo.translate(x, y, z); return geo; };

export function treeGeos() {
  // ১. পাতাবহুল বড় গাছ (গর্জন/জারুল ধাঁচ): উচ্চতা ~১ (পরে স্কেল)
  const broad = merge([
    paint(tr(new THREE.CylinderGeometry(0.04, 0.07, 0.55, 4, 1, true), 0, 0.27, 0), 0x5b4433),
    paint(tr(new THREE.IcosahedronGeometry(0.31, 0), 0, 0.7, 0, 0, 0, 0, [1.15, 0.85, 1.15]), 0x3f7a2e, 1),
    paint(tr(new THREE.IcosahedronGeometry(0.21, 0), 0.12, 0.86, 0.05), 0x4c8a35, 1),
  ]);
  // ২. লম্বা সরু গাছ (গামারি/সেগুন ধাঁচ)
  const tall = merge([
    paint(tr(new THREE.CylinderGeometry(0.03, 0.05, 0.8, 4, 1, true), 0, 0.4, 0), 0x6a5240),
    paint(tr(new THREE.ConeGeometry(0.2, 0.45, 6, 1, true), 0, 0.92, 0), 0x2f6a2a, 1),
    paint(tr(new THREE.ConeGeometry(0.16, 0.3, 5, 1, true), 0, 1.08, 0), 0x3a7a30, 1),
  ]);
  // ৩. বাঁশঝাড়: কয়েকটা হেলানো কঞ্চি আর মাথায় পাতার গোছা
  const bam = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3, lean = 0.18 + Math.random() * 0.2;
    bam.push(paint(tr(new THREE.CylinderGeometry(0.014, 0.022, 1, 3, 1, true), Math.cos(a) * 0.05 + Math.cos(a) * lean * 0.5, 0.48, Math.sin(a) * 0.05 + Math.sin(a) * lean * 0.5, Math.sin(a) * lean, 0, -Math.cos(a) * lean), 0x8a9a3a, 0.5));
    bam.push(paint(tr(new THREE.ConeGeometry(0.15, 0.5, 4, 1, true), Math.cos(a) * lean * 0.95, 0.95, Math.sin(a) * lean * 0.95, Math.PI + Math.sin(a) * lean * 2, 0, -Math.cos(a) * lean * 2), 0x6f9a3a, 1));
  }
  const bamboo = merge(bam);
  // ৪. কলাগাছ
  const ban = [paint(tr(new THREE.CylinderGeometry(0.05, 0.07, 0.6, 4, 1, true), 0, 0.3, 0), 0x7d8a45)];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ban.push(paint(tr(new THREE.PlaneGeometry(0.16, 0.55), Math.cos(a) * 0.22, 0.68, Math.sin(a) * 0.22, 0.9, -a + Math.PI / 2, 0), 0x7fb03e, 0.6));
  }
  const banana = merge(ban);
  // ৫. দূরের সরল গাছ (কম ত্রিভুজ)
  const far = merge([paint(tr(new THREE.ConeGeometry(0.3, 1, 5, 1, true), 0, 0.5, 0), 0x335f28, 1)]);
  return { broad, tall, bamboo, banana, far };
}

/* --------------------------------------------------------- রাস্তার পাশের জিনিস */
export function signTex(kind, text) {
  return canvasTex(256, 256, (c, w, h) => {
    if (kind === 'chevron') {
      c.fillStyle = '#ffd400'; c.fillRect(0, 0, w, h); c.fillStyle = '#111';
      for (const x of [40, 130]) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x + 70, 128); c.lineTo(x, 216); c.lineTo(x + 40, 216); c.lineTo(x + 110, 128); c.lineTo(x + 40, 40); c.fill(); }
    } else if (kind === 'horn') {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 128, 124, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#c8102e'; c.lineWidth = 22; c.beginPath(); c.arc(128, 128, 110, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#111'; c.beginPath(); c.moveTo(60, 105); c.lineTo(110, 105); c.lineTo(170, 70); c.lineTo(170, 186); c.lineTo(110, 151); c.lineTo(60, 151); c.fill();
      c.lineWidth = 9; c.strokeStyle = '#111'; for (const r of [26, 46]) { c.beginPath(); c.arc(170, 128, r, -0.7, 0.7); c.stroke(); }
    } else if (kind === 'stop') {
      c.fillStyle = '#ffd400'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 12; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#111'; c.textAlign = 'center'; c.font = 'bold 60px "Tiro Bangla", sans-serif'; c.fillText('স্টপেজ', 128, 92);
      c.font = 'bold 34px "Tiro Bangla", sans-serif';
      const words = String(text || '').split(' '); let line = '', y = 150;
      for (const wd of words) { if (c.measureText(line + wd).width > 220) { c.fillText(line, 128, y); line = ''; y += 40; } line += wd + ' '; }
      c.fillText(line, 128, y);
    } else if (kind === 'km') {
      c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0a81c'; c.fillRect(0, 0, w, 86);
      c.fillStyle = '#111'; c.textAlign = 'center'; c.font = 'bold 44px "Tiro Bangla", sans-serif';
      const [a, b] = String(text).split('|'); c.fillText(a, 128, 62); c.font = 'bold 96px "Tiro Bangla", sans-serif'; c.fillText(b, 128, 190);
    } else if (kind === 'welcome') {
      c.fillStyle = '#1f6f45'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 38px "Tiro Bangla", sans-serif';
      String(text).split('|').forEach((ln, i) => c.fillText(ln, 128, 96 + i * 56, 224));
    }
  });
}

export function shed(name) {
  const grp = new THREE.Group();
  const bam = lam(0xb89a5a), tin = lam(0x9aa3a8), bench = lam(0x7a5a38);
  for (const [x, z] of [[-1.6, -1], [1.6, -1], [-1.6, 1], [1.6, 1]]) { const p = cyl(0.06, 0.07, 2.4, 6, bam, grp); p.position.set(x, 1.2, z); }
  const roof = box(3.8, 0.06, 2.8, tin, 0, 2.5, 0, grp); roof.rotation.x = 0.12;
  box(3.0, 0.08, 0.45, bench, 0, 0.5, -0.6, grp);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshLambertMaterial({ map: signTex('stop', name) }));
  sign.position.set(2.2, 2.1, 1.2); grp.add(sign);
  const pole = cyl(0.04, 0.04, 2.0, 6, lam(0x666666), grp); pole.position.set(2.2, 1.0, 1.18);
  grp.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return grp;
}

const weaveTex = () => canvasTex(128, 128, (c, w, h) => {
  c.fillStyle = '#c8a866'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { c.fillStyle = (x + y) % 32 ? '#b0904f' : '#d9bd7c'; c.fillRect(x, y, 16, 8); c.fillStyle = (x + y) % 32 ? '#d9bd7c' : '#a38446'; c.fillRect(x, y + 8, 16, 8); }
}, true);
let weave = null;
export function stiltHouse() {
  weave = weave || weaveTex();
  const grp = new THREE.Group(), post = lam(0x6e5638), wall = new THREE.MeshLambertMaterial({ map: weave }), roof = lam(Math.random() < 0.5 ? 0x9aa3a8 : 0x8f7a4a);
  for (const x of [-2, 0, 2]) for (const z of [-1.6, 1.6]) { const p = cyl(0.08, 0.1, 2.2, 6, post, grp); p.position.set(x, 1.1, z); }
  box(4.6, 0.15, 3.8, post, 0, 2.2, 0, grp);
  box(4.2, 1.9, 3.2, wall, 0, 3.2, 0, grp);
  const r1 = box(4.8, 0.08, 2.3, roof, 0, 4.55, 0.95, grp); r1.rotation.x = 0.55;
  const r2 = box(4.8, 0.08, 2.3, roof, 0, 4.55, -0.95, grp); r2.rotation.x = -0.55;
  box(0.6, 1.2, 0.05, lam(0x4a3524), 1.0, 2.9, 1.62, grp);
  const ladder = box(0.5, 2.4, 0.08, post, 1.0, 1.1, 2.4, grp); ladder.rotation.x = -0.45;
  grp.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return grp;
}

export function townHouse() {
  const grp = new THREE.Group(), pick = (a) => a[(Math.random() * a.length) | 0];
  const h = 3 + ((Math.random() * 3) | 0) * 3, w = 5 + Math.random() * 4, d = 6 + Math.random() * 4;
  const wall = lam(pick([0xe9e2cf, 0xf0c987, 0xa8d1c9, 0xe3a59a, 0xd9d9d9, 0xf2e6a0])), dark = lam(0x3a3a3a);
  box(w, h, d, wall, 0, h / 2, 0, grp);
  box(w + 0.4, 0.2, d + 0.4, lam(0x9a9a92), 0, h + 0.1, 0, grp);
  for (let f = 0; f < h / 3; f++) for (let i = -1; i <= 1; i++) box(0.9, 1.1, 0.06, lam(0x29404f), i * (w / 3.2), 1.6 + f * 3, d / 2 + 0.01, grp);
  box(w * 0.7, 0.5, 0.06, lam(pick([0xd94848, 0x2f6fb5, 0x2f8a55, 0xe9b434])), 0, 2.6, d / 2 + 0.03, grp); // দোকানের সাইনবোর্ড
  box(w * 0.6, 2.0, 0.06, dark, 0, 1.0, d / 2 + 0.02, grp);
  grp.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return grp;
}
