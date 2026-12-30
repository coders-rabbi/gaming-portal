/* বান্দরবান এক্সপ্রেস — চালকের হাত। শিল্পীর বানানো হাড়সহ হাতের মডেল (models/hand/right.glb, MIT
 * লাইসেন্স, পাশে LICENSE.md) পড়ে প্রতিটা আঙুলের জোড়া স্টিয়ারিংয়ের রিমের গায়ে বাঁকানো হয়।
 * মাপের একক মিটার। হাতের নিজস্ব অক্ষ: u = রিমের বাইরের দিকে, v = ১২টার দিকে, w = চালকের দিকে।
 * মূল বিন্দু = রিমের নলের কেন্দ্র, যেখানে হাত ধরে আছে। */
import * as THREE from '../../_shared/vendor/three-0.170.0.module.min.js';

const V = (u, v, w) => new THREE.Vector3(u, v, w);
const RIM = 0.031; // ধরার জায়গায় রিমের নলের ব্যাসার্ধ
export const GRIP = 0.05; // ৯টা আর ৩টার জায়গায় (সামান্য উপরে), রেডিয়ানে
// হাতের অক্ষ (কব্জি থেকে গাঁট): সামনে-উপরে, রিমের বাইরের দিকে একটু। বাহু এই অক্ষেই আসে, তাই কব্জি সোজা
const REACH = V(0.22, 0.62, -0.75).normalize(), ARM = REACH.clone().negate();

/* ---- GLB ফাইল পড়া (জাল, হাড় আর কোন বিন্দু কোন হাড়ের সাথে নড়ে) ---- */
function parseGLB(buf) {
  const dv = new DataView(buf), jsonLen = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen))), bin = 28 + jsonLen;
  const read = (i) => {
    const a = json.accessors[i], view = json.bufferViews[a.bufferView];
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const Type = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
    const bytes = Type.BYTES_PER_ELEMENT, stride = view.byteStride || size * bytes, at = bin + (view.byteOffset || 0) + (a.byteOffset || 0);
    const get = { 5121: 'getUint8', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
    const out = new Type(a.count * size);
    for (let n = 0; n < a.count; n++) for (let k = 0; k < size; k++) out[n * size + k] = dv[get](at + n * stride + k * bytes, true);
    return out;
  };
  const parent = [];
  json.nodes.forEach((n, i) => (n.children || []).forEach((c) => (parent[c] = i)));
  const world = (i) => {
    const n = json.nodes[i];
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation || [0, 0, 0])), new THREE.Quaternion(...(n.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(n.scale || [1, 1, 1])));
    return parent[i] === undefined ? m : world(parent[i]).multiply(m);
  };
  const prim = json.meshes[0].primitives[0], skin = json.skins[0], ibm = read(skin.inverseBindMatrices);
  const joints = skin.joints.map((node, k) => ({ name: json.nodes[node].name, rest: world(node), bind: new THREE.Matrix4().fromArray(ibm, k * 16) }));
  return { pos: read(prim.attributes.POSITION), joint: read(prim.attributes.JOINTS_0), weight: read(prim.attributes.WEIGHTS_0), index: read(prim.indices), joints };
}
const res = await fetch(new URL('./models/hand/right.glb', import.meta.url));
if (!res.ok) throw new Error('হাতের মডেল পাওয়া যায়নি: ' + res.status);
const MODEL = parseGLB(await res.arrayBuffer());

/* ---- ধরার ভঙ্গি: প্রতিটা জোড়া কোথায় যাবে ---- */
const REST = {};
for (const j of MODEL.joints) REST[j.name] = { p: V(0, 0, 0).setFromMatrixPosition(j.rest), up: V(0, 1, 0).transformDirection(j.rest) };
const len = (a, b) => REST[a].p.distanceTo(REST[b].p);
const radial = (p) => V(p.x, 0, p.z).normalize();
// হাড়ের দিক আর পিঠের দিক থেকে ঘূর্ণন
const frame = (dir, up) => {
  const z = dir.clone().normalize().negate(), y = up.clone().addScaledVector(z, -up.dot(z)).normalize();
  return new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z);
};
/* বিশ্রাম অবস্থার হাড় (a → b) কে নতুন জায়গায় (A → B) নেওয়ার রূপান্তর; লম্বায় সামান্য টানা-চাপা যায় */
const move = (a, b, A, B, up, thick = 1) => {
  const k = A.distanceTo(B) / len(a, b);
  return new THREE.Matrix4().makeTranslation(A).multiply(frame(B.clone().sub(A), up)).multiply(new THREE.Matrix4().makeScale(thick, thick, k))
    .multiply(frame(REST[b].p.clone().sub(REST[a].p), REST[a].up).transpose()).multiply(new THREE.Matrix4().makeTranslation(REST[a].p.clone().negate()));
};

const pose = {}, AT = {};
const FINGER = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
/* তালু মডেলের আসল গড়নেই থাকে (কব্জি আর তালুর হাড় একসাথে, কোনো মোচড় নেই);
 * শুধু আঙুলের জোড়াগুলো রিমের গায়ে ভাঁজ হয় */
const middle = REST['middle-finger-phalanx-proximal'].p;
const K = V(0.029, 0.002, 0.034); // মধ্যমার গাঁট কোথায় বসবে
const wristAt = K.clone().addScaledVector(REACH, -len('wrist', 'middle-finger-phalanx-proximal'));
pose.wrist = new THREE.Matrix4().makeTranslation(wristAt).multiply(frame(REACH, V(0.8, 0, 0.6)))
  .multiply(frame(middle.clone().sub(REST.wrist.p), REST.wrist.up).transpose()).multiply(new THREE.Matrix4().makeTranslation(REST.wrist.p.clone().negate()));
AT.wrist = wristAt;
const chains = FINGER.map((f) => {
  const names = ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map((n) => f + '-' + n);
  pose[f + '-metacarpal'] = pose.wrist;
  const pts = [REST[names[0]].p.clone().applyMatrix4(pose.wrist)];
  let a = Math.atan2(pts[0].z, pts[0].x), r = Math.hypot(pts[0].x, pts[0].z);
  for (let k = 1; k < 4; k++) { // রিমের চারপাশে ঘুরে পরের জোড়া, হাড়ের দৈর্ঘ্য ঠিক রেখে
    const L = len(names[k - 1], names[k]) * (k === 3 ? 1.2 : 1), R = RIM + [0, 0.0095, 0.008, 0.0075][k];
    a -= Math.acos(Math.max(-1, Math.min(1, (r * r + R * R - L * L) / (2 * r * R))));
    r = R;
    pts.push(V(Math.cos(a) * R, pts[0].y, Math.sin(a) * R));
  }
  names.forEach((n, k) => (AT[n] = pts[k]));
  for (let k = 0; k < 3; k++) pose[names[k]] = move(names[k], names[k + 1], pts[k], pts[k + 1], radial(pts[k].clone().add(pts[k + 1])), 1.1);
  pose[names[3]] = pose[names[2]];
  return { names, pts };
});
// বুড়ো আঙুল: রিমের ভেতরের দিক ধরে উপরে তোলা
const THUMB = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'];
const NAIL_OUT = V(-0.45, 0, 1).normalize();
{
  const aim = [V(-0.012, -0.002, 0.058), V(-0.024, 0.032, 0.046), V(-0.022, 0.062, 0.037)];
  const pts = [REST[THUMB[0]].p.clone().applyMatrix4(pose.wrist)];
  for (let k = 1; k < 4; k++) pts.push(pts[k - 1].clone().addScaledVector(aim[k - 1].clone().sub(pts[k - 1]).normalize(), len(THUMB[k - 1], THUMB[k])));
  const up = [V(0.1, 0, 1), V(-0.3, 0, 1), NAIL_OUT];
  for (let k = 0; k < 3; k++) pose[THUMB[k]] = move(THUMB[k], THUMB[k + 1], pts[k], pts[k + 1], up[k]);
  pose[THUMB[3]] = pose[THUMB[2]];
  THUMB.forEach((n, k) => (AT[n] = pts[k]));
}

/* ---- ভঙ্গি বসানো, মসৃণ করা (Loop subdivision), রং ---- */
function posed() {
  const { pos, joint, weight, index, joints } = MODEL, seen = new Map(), out = [], map = [];
  const M = joints.map((j) => (pose[j.name] ? pose[j.name].clone().multiply(j.rest).multiply(j.bind) : null));
  const p = new THREE.Vector3(), q = new THREE.Vector3(), sum = new THREE.Vector3();
  for (let i = 0; i < pos.length / 3; i++) {
    const key = [0, 1, 2].map((k) => Math.round(pos[i * 3 + k] * 1e5)).join();
    if (!seen.has(key)) {
      p.fromArray(pos, i * 3); sum.set(0, 0, 0);
      let total = 0;
      for (let k = 0; k < 4; k++) {
        const w = weight[i * 4 + k], m = M[joint[i * 4 + k]];
        if (w && m) { sum.addScaledVector(q.copy(p).applyMatrix4(m), w); total += w; }
      }
      sum.divideScalar(total);
      seen.set(key, out.length / 3); out.push(sum.x, sum.y, sum.z);
    }
    map[i] = seen.get(key);
  }
  return { pos: out, index: Array.from(index, (i) => map[i]) };
}
const edgeKey = (a, b) => (a < b ? a + '_' + b : b + '_' + a);
// কব্জিতে সমতল বরাবর কেটে মুখ খোলা (মডেলের কব্জি বন্ধ; এই মুখ থেকেই বাহু শুরু হবে)
function cut({ pos, index }) {
  const n = wristAt.clone().sub(K).normalize(), at = wristAt.clone().addScaledVector(n, 0.002), p = new THREE.Vector3();
  const d = Array.from({ length: pos.length / 3 }, (_, i) => p.fromArray(pos, i * 3).sub(at).dot(n) || 1e-9);
  const made = new Map(), tris = [];
  const cross = (a, b) => {
    const key = edgeKey(a, b);
    if (!made.has(key)) {
      const t = d[a] / (d[a] - d[b]);
      made.set(key, pos.length / 3);
      for (let k = 0; k < 3; k++) pos.push(pos[a * 3 + k] + (pos[b * 3 + k] - pos[a * 3 + k]) * t);
    }
    return made.get(key);
  };
  for (let i = 0; i < index.length; i += 3) {
    const poly = [];
    for (let e = 0; e < 3; e++) {
      const a = index[i + e], b = index[i + ((e + 1) % 3)];
      if (d[a] < 0) poly.push(a);
      if (d[a] < 0 !== d[b] < 0) poly.push(cross(a, b));
    }
    for (let k = 1; k + 1 < poly.length; k++) tris.push(poly[0], poly[k], poly[k + 1]);
  }
  // বাদ পড়া বিন্দুগুলো সরিয়ে ক্রমিক নম্বর
  const map = new Map(), out = [];
  const next = tris.map((i) => { if (!map.has(i)) { map.set(i, out.length / 3); out.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); } return map.get(i); });
  return { pos: out, index: next };
}
function subdivide({ pos, index }) {
  const n = pos.length / 3, edges = new Map(), near = Array.from({ length: n }, () => new Set()), rim = Array.from({ length: n }, () => []);
  for (let i = 0; i < index.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = index[i + e], b = index[i + ((e + 1) % 3)], c = index[i + ((e + 2) % 3)], key = edgeKey(a, b);
    near[a].add(b); near[b].add(a);
    if (!edges.has(key)) edges.set(key, { a, b, far: [] });
    edges.get(key).far.push(c);
  }
  for (const { a, b, far } of edges.values()) if (far.length === 1) { rim[a].push(b); rim[b].push(a); }
  const out = [], mix = (parts) => { for (let k = 0; k < 3; k++) out.push(parts.reduce((s, [i, w]) => s + pos[i * 3 + k] * w, 0)); };
  for (let i = 0; i < n; i++) {
    if (rim[i].length === 2) { mix([[i, 0.75], [rim[i][0], 0.125], [rim[i][1], 0.125]]); continue; }
    const k = near[i].size, beta = (0.625 - (0.375 + 0.25 * Math.cos((2 * Math.PI) / k)) ** 2) / k;
    mix([[i, 1 - k * beta], ...[...near[i]].map((j) => [j, beta])]);
  }
  for (const e of edges.values()) {
    e.at = out.length / 3;
    mix(e.far.length === 1 ? [[e.a, 0.5], [e.b, 0.5]] : [[e.a, 0.375], [e.b, 0.375], [e.far[0], 0.125], [e.far[1], 0.125]]);
  }
  const next = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]], ab = edges.get(edgeKey(a, b)).at, bc = edges.get(edgeKey(b, c)).at, ca = edges.get(edgeKey(c, a)).at;
    next.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
  }
  return { pos: out, index: next };
}
// খোলা কিনারা (কব্জির মুখ) ক্রমানুসারে
function boundary({ index }) {
  const count = new Map();
  for (let i = 0; i < index.length; i += 3) for (let e = 0; e < 3; e++) {
    const key = edgeKey(index[i + e], index[i + ((e + 1) % 3)]); count.set(key, (count.get(key) || 0) + 1);
  }
  const next = new Map();
  for (const [key, c] of count) if (c === 1) { const [a, b] = key.split('_').map(Number); (next.get(a) || next.set(a, []).get(a)).push(b); (next.get(b) || next.set(b, []).get(b)).push(a); }
  const loop = [next.keys().next().value];
  for (let prev = -1; ;) {
    const at = loop[loop.length - 1], to = next.get(at).find((x) => x !== prev);
    if (to === loop[0]) return loop;
    prev = at; loop.push(to);
  }
}

// চামড়ার রং: গাঁটে কালচে-লালচে, আঙুলের ডগায় গোলাপি, আর হালকা ছোপ
const SKIN = new THREE.Color(0xa9714c), KNUCKLE = new THREE.Color(0x7e4630), TIP = new THREE.Color(0xb87560);
const noise = (p) => (Math.sin(p.x * 911 + p.y * 377) + Math.sin(p.y * 733 - p.z * 521) + Math.sin(p.z * 1291 + p.x * 613)) / 3;
const ALL = [...chains, { pts: THUMB.map((n) => AT[n]) }];
const KNUCKLES = ALL.flatMap((c) => c.pts.slice(0, 3));
const CREASES = ALL.flatMap((c) => [1, 2].map((i) => [c.pts[i], c.pts[i + 1].clone().sub(c.pts[i - 1]).normalize()]));

let base = null;
function baseHand() {
  if (base) return base;
  const mesh = subdivide(subdivide(cut(posed()))), { pos, index } = mesh;
  const p = new THREE.Vector3(), g = new THREE.Vector3(), c = new THREE.Color(), col = [];
  for (let i = 0; i < pos.length; i += 3) { // তালু রিমের নলের গায়ে চেপে বসে, ভেতরে ঢোকে না
    const r = Math.hypot(pos[i], pos[i + 2]), min = RIM - 0.0015;
    if (r < min) { pos[i] *= min / r; pos[i + 2] *= min / r; }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(index); geo.computeVertexNormals();
  for (let i = 0; i < pos.length; i += 3) {
    p.fromArray(pos, i);
    c.copy(SKIN);
    let near = 1;
    for (const j of KNUCKLES) near = Math.min(near, p.distanceTo(j));
    c.lerp(KNUCKLE, Math.max(0, 1 - near / 0.017) * 0.5);
    for (const f of ALL) c.lerp(TIP, Math.max(0, 1 - p.distanceTo(f.pts[3]) / 0.018) * 0.6);
    // ভাঁজের সরু কালচে রেখা (একটা গাঁটে দুটো করে)
    let crease = 0;
    for (const [j, dir] of CREASES) {
      if (p.distanceTo(j) > 0.015) continue;
      const a = g.copy(p).sub(j).dot(dir);
      crease = Math.max(crease, 1 - Math.min(Math.abs(a - 0.0022), Math.abs(a + 0.0022)) / 0.0017);
    }
    c.multiplyScalar((1 - crease * 0.2) * (1 + noise(p) * 0.05));
    // রিমের গায়ে যেখানে চামড়া লেগে আছে সেখানে ছায়া
    c.multiplyScalar(1 - Math.max(0, 1 - (Math.hypot(p.x, p.z) - RIM) / 0.009) * 0.45);
    col.push(c.r, c.g, c.b);
  }
  // কব্জির মুখ: বাহুর অক্ষ ঘিরে কোণের ক্রমে সাজানো
  const loop = boundary(mesh), center = V(0, 0, 0);
  for (const i of loop) center.add(p.fromArray(pos, i * 3));
  center.divideScalar(loop.length);
  const side = V(1, 0, 0).applyMatrix4(frame(V(0, 0, 0).subVectors(K, wristAt), V(1, 0, 0.7)));
  const WIDE = side.addScaledVector(ARM, -side.dot(ARM)).normalize(), THIN = ARM.clone().cross(WIDE);
  const angle = (i) => { const o = p.fromArray(pos, i * 3).sub(center); return Math.atan2(o.dot(THIN), o.dot(WIDE)); };
  let turn = 0;
  loop.forEach((i, k) => { let d = angle(loop[(k + 1) % loop.length]) - angle(i); d = Math.atan2(Math.sin(d), Math.cos(d)); turn += d; });
  if (turn < 0) loop.reverse();
  base = { pos, nrm: Array.from(geo.attributes.normal.array), col, index, loop, center, WIDE, THIN };
  return base;
}

const cache = {};
/* s = +1 বা -1 (কোন পাশের হাত); basis = হাতের অক্ষ থেকে স্টিয়ারিংয়ের অক্ষে */
export function handBasis(s) {
  const c = Math.cos(GRIP), n = Math.sin(GRIP);
  return new THREE.Matrix4().makeBasis(V(s * c, n, 0), V(-s * n, c, 0), V(0, 0, -1));
}
export function handGeometry(s) {
  if (cache[s]) return cache[s];
  const b = baseHand(), geo = new THREE.BufferGeometry(), m = handBasis(s), index = b.index.slice();
  if (m.determinant() < 0) for (let i = 0; i < index.length; i += 3) { const t = index[i + 1]; index[i + 1] = index[i + 2]; index[i + 2] = t; }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nrm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  geo.setAttribute('rest', new THREE.Float32BufferAttribute(b.pos, 3)); // চামড়ার দানা হাতের সাথে লেগে থাকে
  geo.setIndex(index);
  geo.applyMatrix4(m);
  cache[s] = geo;
  return geo;
}

/* চামড়া: রঙের ছোপ, লোমকূপের দানা আর সূক্ষ্ম ভাঁজ shader-এ যোগ করা (কোনো ছবি ফাইল লাগে না) */
const NOISE = `varying vec3 vRest;
float skinHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float skinNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(skinHash(i), skinHash(i + vec3(1,0,0)), f.x), mix(skinHash(i + vec3(0,1,0)), skinHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(skinHash(i + vec3(0,0,1)), skinHash(i + vec3(1,0,1)), f.x), mix(skinHash(i + vec3(0,1,1)), skinHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
export function skinMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0x1e0d07 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec3 rest;\nvarying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest;');
    sh.fragmentShader = NOISE + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float blotch = skinNoise(vRest * 70.0), pore = skinNoise(vRest * 520.0);
        diffuseColor.rgb *= vec3(1.0 + (skinNoise(vRest * 140.0) - 0.5) * 0.16, 1.0, 1.0) * (0.86 + blotch * 0.2 + pore * 0.09);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (skinNoise(vRest * 260.0) - 0.5) * 0.3, 0.0, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float bumpH = skinNoise(vRest * 480.0) * 0.00024 + skinNoise(vRest * vec3(160.0, 650.0, 160.0)) * 0.0002 + skinNoise(vRest * 150.0) * 0.0005;
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1);
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(bumpH) * r1 + dFdy(bumpH) * r2));`)
      // উইন্ডশিল্ড দিয়ে আসা আলো (উপরে-সামনে থেকে), উল্টো পাশে গাঢ়, আর কিনারায় চামড়ার লালচে আভা
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float key = dot(normal, normalize(vec3(-0.35, 0.85, -0.25)));
        float edge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);
        totalEmissiveRadiance += diffuseColor.rgb * max(key, 0.0) * 0.42 + vec3(0.11, 0.032, 0.012) * edge;
        diffuseColor.rgb *= 0.8 + 0.2 * smoothstep(-0.8, 0.5, key);`);
  };
  m.customProgramCacheKey = () => 'driver-skin';
  return m;
}

/* নখ: ডগার হাড়ের উপরে, চামড়ার আসল উচ্চতা মেপে বসানো */
export function nails(s) {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, emissive: 0x24100c });
  const geo = new THREE.SphereGeometry(1, 24, 16), m = handBasis(s), { pos } = baseHand();
  const at = geo.attributes.position, col = new Float32Array(at.count * 3), c = new THREE.Color();
  const PLATE = new THREE.Color(0xbd7d6c), MOON = new THREE.Color(0xdcb3a2), FREE = new THREE.Color(0xe8d8c6);
  for (let i = 0; i < at.count; i++) { // y = গোড়া (-1) থেকে ডগা (+1)
    const x = at.getX(i), y = at.getY(i);
    c.copy(PLATE).lerp(MOON, THREE.MathUtils.smoothstep(-y - x * x * 0.5, 0.45, 0.65)).lerp(FREE, THREE.MathUtils.smoothstep(y + x * x * 0.35, 0.72, 0.84)).toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const p = new THREE.Vector3();
  ALL.forEach((f, n) => {
    const a = f.pts[2], b = f.pts[3], along = b.clone().sub(a).normalize();
    const out = n < 4 ? radial(a.clone().add(b)) : NAIL_OUT, up = out.clone().addScaledVector(along, -out.dot(along)).normalize();
    const side = along.clone().cross(up), mid = a.clone().lerp(b, 0.5), w = n < 4 ? 0.0052 : 0.0068;
    // এই জায়গায় হাড় থেকে চামড়া কতটা উপরে
    let high = 0.004;
    for (let i = 0; i < pos.length; i += 3) {
      p.fromArray(pos, i).sub(mid);
      if (Math.abs(p.dot(along)) < 0.0025 && Math.abs(p.dot(side)) < 0.0025) { const h = p.dot(up); if (h > high && h < 0.016) high = h; }
    }
    const mesh = new THREE.Mesh(geo, mat), basis = new THREE.Matrix4().makeBasis(side, along, up).premultiply(m);
    if (basis.determinant() < 0) basis.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
    mesh.quaternion.setFromRotationMatrix(basis);
    mesh.position.copy(mid).addScaledVector(up, high - 0.0009).applyMatrix4(m);
    mesh.scale.set(w, n < 4 ? 0.0072 : 0.0085, 0.0016);
    group.add(mesh);
  });
  return group;
}

/* বাহু: প্রথম বলয়টা হাতের জালের কব্জির মুখের বিন্দুগুলোই (তাই জোড়া দেখা যায় না),
 * তারপর বেঁকে কনুই পর্যন্ত যায়। চাকা ঘোরালে প্রতি ফ্রেমে নতুন করে বাঁকানো হয়। */
const BEND = 34;
// কনুইয়ের দিকে গড়ন: [অনুপাত, আধা-চওড়া, আধা-পুরু]
const SHAPE = [[0, 0.0295, 0.022], [0.14, 0.031, 0.024], [0.34, 0.042, 0.035], [0.6, 0.055, 0.048], [0.8, 0.054, 0.049], [1, 0.044, 0.042]];
function shapeAt(t) {
  let i = 1; while (i < SHAPE.length - 1 && SHAPE[i][0] < t) i++;
  const a = SHAPE[i - 1], b = SHAPE[i], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

export function forearm(s, material) {
  const h = baseHand(), M = handBasis(s), flip = M.determinant() < 0 ? -1 : 1, AROUND = h.loop.length;
  const ring = h.loop.map((i) => V(0, 0, 0).fromArray(h.pos, i * 3)), ringN = h.loop.map((i) => V(0, 0, 0).fromArray(h.nrm, i * 3).applyMatrix4(M).normalize());
  const off = ring.map((p) => p.clone().sub(h.center)); // মুখের মাঝখান থেকে
  const placed = ring.map((p) => p.clone().applyMatrix4(M));
  const count = 1 + BEND, geo = new THREE.BufferGeometry(), pos = new Float32Array(count * AROUND * 3), col = new Float32Array(count * AROUND * 3), rp = new Float32Array(count * AROUND * 3), index = [];
  const c = new THREE.Color(), rest = new THREE.Vector3();
  for (let i = 0; i < count; i++) for (let j = 0; j < AROUND; j++) {
    rest.copy(ring[j]).addScaledVector(ARM, i * 0.012);
    if (i === 0) c.fromArray(h.col, h.loop[j] * 3);
    else c.fromArray(h.col, h.loop[j] * 3).lerp(SKIN, Math.min(1, i / 5)).multiplyScalar(1 + noise(rest) * 0.04);
    c.toArray(col, (i * AROUND + j) * 3);
    rest.toArray(rp, (i * AROUND + j) * 3);
    if (i === count - 1) continue;
    const a = i * AROUND + j, b = i * AROUND + ((j + 1) % AROUND), up = a + AROUND, upb = b + AROUND;
    if (flip > 0) index.push(a, b, up, b, upb, up); else index.push(a, up, b, b, up, upb);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('rest', new THREE.BufferAttribute(rp, 3));
  geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, material); mesh.frustumCulled = false;

  const axis = ARM.clone().transformDirection(M), wide = h.WIDE.clone().transformDirection(M), from = h.center.clone().applyMatrix4(M);
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), line = new THREE.Vector3(), t0 = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3();
  const at = new THREE.Vector3(), tan = new THREE.Vector3(), q = new THREE.Vector3(), start = new THREE.Vector3(), elbowW = new THREE.Vector3();
  const wristAt = { point: new THREE.Vector3(), along: new THREE.Vector3(), wide: new THREE.Vector3(), thin: new THREE.Vector3(), elbow: elbowW };
  /* handPos, handQuat: হাতের অবস্থান; elbow: কনুই (সব একই স্থানাঙ্কে) */
  function update(handPos, handQuat, elbow) {
    p0.copy(from).applyQuaternion(handQuat).add(handPos); t0.copy(axis).applyQuaternion(handQuat); w.copy(wide).applyQuaternion(handQuat);
    elbowW.copy(elbow);
    const len = p0.distanceTo(elbowW);
    // হাত যেদিকে ঘোরে, কনুইও অনেকটা সেদিকে সরে — কব্জি তাই বেশি মোচড়ায় না
    line.copy(elbowW).sub(p0).normalize().lerp(t0, 0.45).normalize(); elbowW.copy(p0).addScaledVector(line, len);
    p1.copy(p0).addScaledVector(t0, len * 0.22 * Math.max(0.45, (1 + t0.dot(line)) / 2)); // বেশি বাঁকলে ভাঁজটা কব্জিতেই থাকে
    p2.copy(elbowW).addScaledVector(line, -len * 0.38);
    for (let j = 0; j < AROUND; j++) q.copy(placed[j]).applyQuaternion(handQuat).add(handPos).toArray(pos, j * 3);
    for (let k = 1; k <= BEND; k++) {
      const t = k / BEND, u = 1 - t, i = k;
      at.set(0, 0, 0).addScaledVector(p0, u * u * u).addScaledVector(p1, 3 * u * u * t).addScaledVector(p2, 3 * u * t * t).addScaledVector(elbowW, t * t * t);
      tan.set(0, 0, 0).addScaledVector(start.copy(p1).sub(p0), u * u).addScaledVector(q.copy(p2).sub(p1), 2 * u * t).addScaledVector(n.copy(elbowW).sub(p2), t * t).normalize();
      w.addScaledVector(tan, -w.dot(tan)).normalize(); n.copy(tan).cross(w).multiplyScalar(flip);
      const [ra, rb] = shapeAt(t), blend = Math.min(1, t / 0.3), ease = blend * blend * (3 - 2 * blend);
      for (let j = 0; j < AROUND; j++) {
        // কব্জির মুখের আসল মাপ থেকে ধীরে ধীরে বাহুর গড়নে
        const ox = off[j].dot(h.WIDE), oy = off[j].dot(h.THIN), oz = off[j].dot(ARM), th = Math.atan2(oy, ox);
        const x = ox * (1 - ease) + Math.cos(th) * ra * ease, y = oy * (1 - ease) + Math.sin(th) * rb * ease;
        q.copy(at).addScaledVector(w, x).addScaledVector(n, y).addScaledVector(tan, -oz * (1 - ease)).toArray(pos, (i * AROUND + j) * 3);
      }
      if (k === 2) { wristAt.point.copy(at); wristAt.along.copy(tan); wristAt.wide.copy(w); wristAt.thin.copy(n);
        // এই জায়গায় কব্জির আসল মাপ (ঘড়ির বেল্টের জন্য)
        wristAt.rx = 0; wristAt.ry = 0;
        for (let j = 0; j < AROUND; j++) { q.fromArray(pos, (i * AROUND + j) * 3).sub(at); wristAt.rx = Math.max(wristAt.rx, Math.abs(q.dot(w))); wristAt.ry = Math.max(wristAt.ry, Math.abs(q.dot(n))); }
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    const nor = geo.attributes.normal; // জোড়ার জায়গায় হাতের নরমালই ব্যবহার, তাই আলোতে দাগ পড়ে না
    for (let j = 0; j < AROUND; j++) { q.copy(ringN[j]).applyQuaternion(handQuat); nor.setXYZ(j, q.x, q.y, q.z); }
    return wristAt;
  }
  return { mesh, update };
}
// y অক্ষ বরাবর -০.৫ (কনুই) থেকে +০.৫ (কবজি) — প্রতি ফ্রেমে লম্বায় টানা হয়
const lathe = (rows) => new THREE.LatheGeometry(rows.map(([y, r]) => new THREE.Vector2(r, y - 0.5)), 28);
let sleeve = null;
// শার্টের গোটানো হাতা: কুঁচকানো ভাঁজ আর মোটা কিনারা
export function sleeveGeometry() {
  return sleeve || (sleeve = lathe([[0, 0.058], [0.08, 0.068], [0.14, 0.062], [0.22, 0.071], [0.28, 0.063], [0.36, 0.07], [0.43, 0.063], [0.46, 0.071], [0.53, 0.07], [0.555, 0.062], [0.556, 0.048]]));
}

/* হাতঘড়ি: কবজির চারপাশে বেল্ট, উপরে গোল ডায়াল (+z দিকে) */
export function watch() {
  const group = new THREE.Group();
  const strap = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.55 }), steel = new THREE.MeshStandardMaterial({ color: 0xc9ced4, metalness: 0.6, roughness: 0.25 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0285, 0.0285, 0.02, 28, 1, true), strap); group.add(band);
  const dial = new THREE.Group(); dial.scale.set(0.84, 0.84, 1); group.add(dial);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.01, 32), steel); body.rotation.x = Math.PI / 2; body.position.z = 0.03; dial.add(body);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.017, 32), new THREE.MeshBasicMaterial({ color: 0xf1eee4 })); face.position.z = 0.0352; dial.add(face);
  for (const [len, a] of [[0.012, -1.0], [0.009, 1.1]]) {
    const hg = new THREE.BoxGeometry(0.0016, len, 0.0006); hg.translate(0, len / 2, 0);
    const hand = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: 0x222222 })); hand.position.z = 0.0357; hand.rotation.z = a; dial.add(hand);
  }
  return group;
}
