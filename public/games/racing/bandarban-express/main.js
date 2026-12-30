/* বান্দরবান এক্সপ্রেস — খেলার মূল অংশ: গাড়ির পদার্থবিদ্যা, যাত্রী, স্টপেজ,
 * উল্টো দিকের গাড়ি, ক্যামেরা, HUD আর মেনু। */
import * as THREE from '../../_shared/vendor/three-0.170.0.module.min.js';
import { buildWorld, bnNum } from './world.js';
import { jeep, truck, motorbike, JEEP } from './models.js';
import { Dust } from './fx.js';

const { STAGES, SKIES, PAINTS, HORNS, ROAD, T } = window.BX;
const ROUTE = window.ROUTE;
const $ = (id) => document.getElementById(id);
const DEBUG = /[?&]debug/.test(location.search);
const MOBILE = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const W2 = ROAD.W / 2, SH = W2 + ROAD.SHOULDER, LANE = 1.35;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const routeOf = (id) => ROUTE.stages.find((r) => r.id === id);

/* ------------------------------------------------------------------ সেভ */
const KEY = 'kiduland-bandarban-express';
const save = Object.assign({ lang: 0, muted: false, money: 0, unlocked: 1, best: {}, paint: 'yellow', horn: 'pip', owned: ['yellow', 'green', 'pip'], view: 'chase', last: 0 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* প্রাইভেট মোড */ } };
// আগে ৬টা ধাপ ছিল; মাঝে নতুন ধাপ ঢোকায় পুরোনো সেভের ক্রমিক নম্বর নতুন জায়গায় নেওয়া
if (save.v !== 2) {
  const old = ['town', 'falls', 'chimbuk', 'nilgiri', 'descent', 'thanchi'], at = (i) => STAGES.findIndex((s) => s.id === old[Math.max(0, Math.min(old.length - 1, i))]);
  save.unlocked = at(save.unlocked - 1) + 1; save.last = at(save.last); save.v = 2; store();
}
const tr = (k) => T[k][save.lang];
const nm = (a) => a[save.lang];
const num = (n) => (save.lang ? String(n) : bnNum(n));

/* ------------------------------------------------------------------ রেন্ডারার */
const renderer = new THREE.WebGLRenderer({ antialias: !MOBILE, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
$('game').appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 7000);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ------------------------------------------------------------------ অবস্থা */
const GEARS = [0, 3.9, 2.3, 1.45, 1.0], FINAL = 4.7 * (JEEP.R / 0.38), // বড় চাকায় একই গতি
   REV = 3.6, IDLE = 750, RED = 3600;
let scene = null, world = null, car = null, traffic = [], dust = null;
// আয়নার জন্য পেছনমুখী ক্যামেরা: ছবিটা আয়নার কাচে বসে (বাম আয়না = বাম অর্ধেক, উল্টো করে)
const mirrorRT = new THREE.WebGLRenderTarget(MOBILE ? 192 : 320, MOBILE ? 96 : 160);
const rearCam = new THREE.PerspectiveCamera(58, 2, 2.7, 900);
const DUST_LIGHT = { morning: 1, noon: 1.08, afternoon: 1, cloud: 0.86, evening: 0.72 };
const S = { phase: 'menu', idx: 0, meta: null, t: 0, auto: false, paused: false };
const input = { gas: 0, brake: 0, left: 0, right: 0 };

function newCar(s) {
  const o = world.road.at(s);
  return {
    x: o.x + o.fz * LANE, z: o.z - o.fx * LANE, y: o.y, yaw: Math.atan2(o.fx, o.fz), v: 0, vlat: 0, steer: 0, thr: 0,
    gear: 1, rpm: IDLE, shiftT: 0, temp: 40, hint: o.i, s, d: LANE, dist: LANE, surf: 'road', slip: 0, yawRate: 0,
    aLat: 0, aLong: 0, pitch: 0, roll: 0, lean: 0, dive: 0, revT: 0, spin: 0, bump: 0, grade: 0,
  };
}

/* ------------------------------------------------------------------ ধাপ লোড */
function disposeScene() {
  if (!scene) return;
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) for (const m of [].concat(o.material)) { for (const k in m) if (m[k] && m[k].isTexture && m[k] !== mirrorRT.texture) m[k].dispose(); m.dispose(); }
  });
  renderer.renderLists.dispose();
  scene = world = car = dust = null; traffic = [];
}
function loadStage(i) {
  disposeScene();
  const meta = STAGES[i], R = routeOf(meta.id);
  scene = new THREE.Scene();
  world = buildWorld(scene, R, meta, SKIES[meta.sky], ROAD, MOBILE ? 'low' : 'high', window.OSM[meta.id]);
  S.idx = i; S.meta = meta;
  const paint = PAINTS.find((p) => p.id === save.paint) || PAINTS[0];
  S.jeep = jeep(paint, { name: save.lang ? 'Bandarban Express' : 'বান্দরবান এক্সপ্রেস', motto: save.lang ? 'Drive Safely' : 'নিরাপদে চলুন', mirror: mirrorRT.texture });
  scene.add(S.jeep);
  dust = new Dust(scene, MOBILE ? 260 : 520);
  dust.tint([0.72, 0.55, 0.42], scene.fog, DUST_LIGHT[meta.sky] || 1);
  car = newCar(14);
  traffic = [];
}

/* ------------------------------------------------------------------ ট্রাফিক */
function spawnVehicle(s) {
  const r = Math.random(), type = r < 0.35 ? 'truck' : r < 0.7 ? 'jeep' : 'bike';
  let obj;
  if (type === 'truck') obj = truck();
  else if (type === 'bike') obj = motorbike();
  else { obj = jeep(PAINTS[(Math.random() * PAINTS.length) | 0], { name: ['রুমা এক্সপ্রেস', 'থানচি সার্ভিস', 'চিম্বুক পরিবহন'][(Math.random() * 3) | 0] }); obj.userData.pax.forEach((p) => (p.visible = Math.random() < 0.6)); }
  scene.add(obj);
  const vmax = type === 'truck' ? 8 : type === 'bike' ? 12 : 10;
  return { type, obj, s, v: vmax * 0.6, vmax, wait: 0, honkT: 0, len: obj.userData.len, wid: obj.userData.wid, lane: W2 - obj.userData.wid / 2 - 0.15 };
}
function initTraffic() {
  const L = world.road.len;
  for (let s = 260 + Math.random() * 120; s < L - 60; s += 380 + Math.random() * 300) traffic.push(spawnVehicle(s));
}
const tq = {};
function updateTraffic(dt) {
  const road = world.road;
  for (const v of traffic) {
    const o = road.at(v.s, tq), turn = Math.abs(road.turn(o.i, 4));
    let target = clamp(v.vmax * (1 - turn * 0.75), 2.5, v.vmax);
    // সামনে চান্দের গাড়ি আমাদের লেনে থাকলে থামে, হর্ন দেয়
    const gap = v.s - car.s;
    // মাঝে তীক্ষ্ণ বাঁক থাকলে বাঁকের আগে অপেক্ষা (পাহাড়ি রাস্তার নিয়ম)
    if (gap > 0 && gap < 95) {
      let sharp = 0, sb = 0;
      for (let i = car.hint; i <= Math.min(road.n - 1, o.i); i += 2) { const t = Math.abs(road.turn(i, 4)); if (t > sharp) { sharp = t; sb = road.s[i]; } }
      // বাঁকের ভেতরে নয়, বাঁক শেষ হওয়ার পরের সোজা অংশে দাঁড়ায়
      // বাঁকে ঢোকার আগে থাকলে বাঁকের ৪২ মি. পেছনে অপেক্ষা; বাঁকে ঢুকে গেলে তাড়াতাড়ি বেরিয়ে যায় (চান্দের গাড়ি তখন অপেক্ষা করে)
      if (sharp > 1.1) { const ds = v.s - sb; if (ds >= 42) target = ds < 46 ? 0 : Math.min(target, 2.5); else if (ds > -10) target = Math.max(target, 4); v.committed = ds < 42 && ds > -10; }
      else v.committed = false;
    }
    if (gap > 0 && gap < 32 && !v.committed && car.d - 0.95 < -v.lane + v.wid / 2 + 0.2) { target = gap < 12 ? 0 : 2; if (v.honkT <= 0 && gap < 26 && S.phase === 'drive') { v.honkT = 3; Sound.sfx.horn([[330, 0.25]]); } }
    if (v.wait > 0) { v.wait -= dt; target = 0; }
    v.honkT -= dt;
    v.v += clamp(target - v.v, -4 * dt, 2 * dt);
    v.s -= v.v * dt;
    if (v.s < 5 || v.s < car.s - 120) {
      // পেছনে চলে গেলে সামনে নতুন করে আসে
      const ns = car.s + 420 + Math.random() * 300;
      if (ns < road.len - 30) { v.s = ns; v.v = v.vmax * 0.6; } else { v.obj.visible = false; v.s = -1e6; continue; }
    }
    road.at(v.s, tq);
    const lx = tq.fz, lz = -tq.fx;
    v.x = tq.x - lx * v.lane; v.z = tq.z - lz * v.lane;
    v.obj.visible = true;
    v.obj.position.set(v.x, tq.y, v.z);
    v.obj.rotation.set(0, Math.atan2(-tq.fx, -tq.fz), 0);
    for (const w of v.obj.userData.wheels) if (w.spin) w.spin.rotation.x += (v.v / JEEP.R) * dt; else w.rotation.x += (v.v / 0.45) * dt;
  }
}
// a-এর চার কোণের কোনোটা b-এর ভেতরে কি না (b-র নিজের দিক অনুযায়ী)
function rectHit(ax, az, ay, ahl, ahw, bx, bz, by, bhl, bhw) {
  const afx = Math.sin(ay), afz = Math.cos(ay), bfx = Math.sin(by), bfz = Math.cos(by);
  for (const [u, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const px = ax + afx * ahl * u + afz * ahw * w - bx, pz = az + afz * ahl * u - afx * ahw * w - bz;
    if (Math.abs(px * bfx + pz * bfz) < bhl && Math.abs(px * bfz - pz * bfx) < bhw) return true;
  }
  return false;
}
function collideTraffic() {
  if (car.crashT > 0) return;
  for (const v of traffic) {
    if (v.s < -1e5) continue;
    const dx = v.x - car.x, dz = v.z - car.z;
    if (dx * dx + dz * dz > 100) continue;
    const vy = v.obj.rotation.y;
    if (rectHit(car.x, car.z, car.yaw, 2.25, 1.1, v.x, v.z, vy, v.len / 2, v.wid / 2) || rectHit(v.x, v.z, vy, v.len / 2, v.wid / 2, car.x, car.z, car.yaw, 2.25, 1.1)) {
      const rel = Math.abs(car.v) + v.v;
      car.v = -Math.sign(car.v || 1) * Math.min(2, Math.abs(car.v) * 0.3);
      car.x -= dx * 0.06; car.z -= dz * 0.06; v.wait = 2.5; v.v = 0; car.crashT = 1.5;
      S.comfort -= clamp(8 + rel * 2.5, 10, 35); S.crashes++;
      Sound.sfx.crash(); shake(0.6); toast(tr('crash')); bubble(tr('scared'));
      return;
    }
  }
}

/* ------------------------------------------------------------------ পদার্থবিদ্যা */
function torque(rpm) { // পুরোনো ডিজেল: মাঝামাঝি rpm-এ সবচেয়ে জোর
  if (rpm < 1800) return 175 + (rpm - 750) * 0.083;
  return 262 - (rpm - 1800) * 0.03;
}
const gq = {};
function physics(dt) {
  const c = car, road = world.road;
  const mass = 1900 + S.pax * 62;
  let gas = input.gas, brk = input.brake, steerIn = input.left - input.right;
  if (S.auto) ({ gas, brk, steerIn } = autopilot());
  const hold = S.phase !== 'drive' && S.phase !== 'menu';
  if (hold) { gas = 0; brk = 1; steerIn = 0; }
  // রাস্তার কোন জায়গায় আছি
  const q = road.project(c.x, c.z, c.hint, 30, gq);
  const ps = c.s;
  c.hint = q.i; c.s = q.s; c.d = q.d; c.dist = q.dist;
  // স্পিড ব্রেকার পার হওয়া: জোরে গেলে যাত্রীরা লাফিয়ে ওঠে
  if (world.humps && S.phase === 'drive' && q.dist < W2 + 0.3) for (const hs of world.humps) if ((ps - hs) * (c.s - hs) < 0 && Math.abs(c.s - ps) < 2) {
    const kmh = Math.abs(c.v) * 3.6;
    Sound.sfx.bump();
    if (kmh > 18) { S.comfort -= clamp((kmh - 18) * 0.9, 3, 22); shake(Math.min(0.6, kmh / 60)); toast(tr('hump')); bubble(tr('slow')); }
  }
  c.surf = q.dist <= W2 + 0.2 ? 'road' : q.dist <= SH + 0.3 ? 'shoulder' : 'off';
  const mu = { road: 0.92, shoulder: 0.72, off: 0.5 }[c.surf], roll = { road: 0.015, shoulder: 0.04, off: 0.1 }[c.surf];
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lx = fz, lz = -fx;
  // ঢাল
  const hF = world.groundAt(c.x + fx * 1.3, c.z + fz * 1.3, c.hint), hR = world.groundAt(c.x - fx * 1.25, c.z - fz * 1.25, c.hint);
  const sinT = clamp((hF - hR) / JEEP.L, -0.45, 0.45);
  c.grade = sinT;
  // স্টিয়ারিং: গতি বাড়লে কম ঘোরে
  const maxSteer = 0.6 / (1 + Math.abs(c.v) / 9);
  const target = clamp(steerIn, -1, 1) * maxSteer, rate = steerIn ? 1.7 : 2.8;
  c.steer += clamp(target - c.steer, -rate * dt, rate * dt);
  c.thr += clamp(gas - c.thr, -4 * dt, 2.5 * dt);
  // গিয়ার: থামা অবস্থায় ব্রেক ধরে রাখলে রিভার্স
  if (!hold && c.gear > 0 && c.v < 0.25 && brk > 0.5 && gas < 0.1) { c.revT += dt; if (c.revT > 0.45) { c.gear = -1; c.revT = 0; Sound.sfx.shift(); } } else if (c.gear > 0) c.revT = 0;
  if (c.gear < 0 && gas > 0.5 && c.v > -0.3) { c.gear = 1; Sound.sfx.shift(); }
  let drive = 0, brake = 0;
  if (hold) { drive = 0; brake = 1; c.thr = 0; if (c.gear < 0) c.gear = 1; }
  else if (c.gear < 0) { drive = -brk; brake = gas; } else { drive = c.thr; brake = brk; }
  const ratio = (c.gear < 0 ? REV : GEARS[c.gear]) * FINAL;
  const wheelRpm = (Math.abs(c.v) / JEEP.R) * ratio * (60 / (2 * Math.PI));
  c.rpm += (clamp(Math.max(IDLE + Math.abs(drive) * 500 * (wheelRpm < IDLE ? 1 : 0), wheelRpm), IDLE, RED + 150) - c.rpm) * Math.min(1, dt * 12);
  let F = 0;
  if (c.shiftT > 0) c.shiftT -= dt;
  else if (Math.abs(drive) > 0.02 && c.rpm < RED) F = torque(c.rpm) * Math.abs(drive) * ratio * 0.85 / JEEP.R * Math.sign(drive);
  else if (c.gear > 0 && c.v > 0.5) F = -(c.rpm / RED) * 55 * ratio / JEEP.R; // ইঞ্জিন ব্রেক
  // স্বয়ংক্রিয় গিয়ার বদল
  if (c.gear > 0 && c.shiftT <= 0) {
    const maxG = sinT < -0.08 && c.thr < 0.1 ? 2 : 4;
    if (c.rpm > 3050 && c.gear < maxG && c.thr > 0.1) { c.gear++; c.shiftT = 0.35; Sound.sfx.shift(); }
    else if ((wheelRpm < 1250 || c.gear > maxG) && c.gear > 1) { const nr = (Math.abs(c.v) / JEEP.R) * GEARS[c.gear - 1] * FINAL * 9.549; if (nr < 3300 || c.gear > maxG + 1) { c.gear--; c.shiftT = 0.25; Sound.sfx.shift(); } }
  }
  const Fg = -mass * 9.81 * sinT, Fr = Math.abs(c.v) > 0.05 ? -Math.sign(c.v) * roll * mass * 9.81 : 0, Fd = -1.6 * c.v * Math.abs(c.v);
  const v0 = c.v;
  c.v += ((F + Fg + Fr + Fd) / mass) * dt;
  // ব্রেক (গরম হলে কাজ কমে)
  const eff = 1 - clamp((c.temp - 320) / 280, 0, 0.6);
  const bdv = brake * 0.82 * 9.81 * eff * dt;
  if (brake > 0.01) {
    const before = Math.abs(c.v);
    if (Math.abs(c.v) <= bdv) c.v = 0; else c.v -= Math.sign(c.v) * bdv;
    c.temp += (mass * (before - Math.abs(c.v)) * before) / 2300;
  }
  // থেমে থাকলে হ্যান্ডব্রেক (ঢালে গড়িয়ে যায় না)
  if (Math.abs(c.v) < 0.15 && Math.abs(drive) < 0.05) c.v = 0;
  c.temp -= (c.temp - 30) * 0.02 * (1 + Math.abs(c.v) / 10) * dt;
  // মোড় নেওয়া, চাকা পিছলানো
  const yawK = (c.v * Math.tan(c.steer)) / JEEP.L, aNeed = c.v * yawK, aMax = mu * 9.81;
  let yawRate = yawK; c.slip = 0;
  if (Math.abs(aNeed) > aMax) {
    yawRate = (Math.sign(yawK) * aMax) / Math.max(0.5, Math.abs(c.v));
    c.slip = clamp((Math.abs(aNeed) - aMax) / aMax, 0, 1);
    c.vlat -= Math.sign(aNeed) * (Math.abs(aNeed) - aMax) * 0.5 * dt;
  }
  if (brake > 0.6 && Math.abs(c.v) > 6) c.slip = Math.max(c.slip, 0.3 * brake);
  c.vlat *= Math.exp(-dt * 5);
  c.yaw += yawRate * dt; c.yawRate = yawRate;
  c.x += (fx * c.v + lx * c.vlat) * dt; c.z += (fz * c.v + lz * c.vlat) * dt;
  c.aLat += (c.v * yawRate - c.aLat) * Math.min(1, dt * 6);
  c.aLong += ((c.v - v0) / dt - c.aLong) * Math.min(1, dt * 6);
  c.spin += (c.v / JEEP.R) * dt;
  edges(dt);
  c.y = world.groundAt(c.x, c.z, c.hint);
  c.pitch = Math.atan2(hF - hR, JEEP.L);
  const hl = world.groundAt(c.x + lx * 0.8, c.z + lz * 0.8, c.hint), hr = world.groundAt(c.x - lx * 0.8, c.z - lz * 0.8, c.hint);
  c.roll = Math.atan2(hl - hr, 1.6);
  if (c.surf === 'off' && Math.abs(c.v) > 1) c.bump = (Math.random() - 0.5) * Math.min(0.08, Math.abs(c.v) * 0.012);
  else if (c.surf === 'shoulder' && Math.abs(c.v) > 1) c.bump = (Math.random() - 0.5) * Math.min(0.022, Math.abs(c.v) * 0.004); // ইটের উপর ঝাঁকুনি
  else c.bump *= 0.8;
  if (c.crashT > 0) c.crashT -= dt;
}

// রাস্তার কিনারা: পাহাড়ের দিকে দেয়াল, খাদের দিকে পড়ে যাওয়া
function edges(dt) {
  const c = car, road = world.road, q = road.project(c.x, c.z, c.hint, 30, gq);
  c.scrapeT = (c.scrapeT || 0) - dt;
  {
    const side = Math.sign(q.d) || 1, lx = q.fz * side, lz = -q.fx * side;
    // পাহাড়ের দিকের কংক্রিট ড্রেনের দেয়াল ও খাদের দিকের প্যারাপেট — দুটোই শক্ত দেয়াল
    const k = q.i * 2 + (side > 0 ? 0 : 1), lim = world.guard && world.guard[k] ? SH - 1.0 : world.drain && world.drain[k] ? SH - 0.5 : 1e9;
    if (q.dist > lim) {
      // খাদের পাশের প্যারাপেট দেয়ালে ঘষা
      const pen = q.dist - lim; // যতটুকু ঢুকেছে শুধু ততটুকু ফেরত (হেয়ারপিনে অন্য বাহুতে লাফ নয়)
      c.x -= lx * pen; c.z -= lz * pen;
      c.v *= (c.scrapeT || 0) <= 0 ? (Math.abs(c.v) > 6 ? 0.85 : 0.95) : 1 - 0.5 * dt; c.vlat = 0; // প্রথম ধাক্কায় কমে, তারপর ঘষে চলে
      if ((c.scrapeT || 0) <= 0 && Math.abs(c.v) > 1) { c.scrapeT = 1.2; S.comfort -= clamp(Math.abs(c.v) * 0.8, 3, 12); Sound.sfx.scrape(); shake(0.3); toast(tr(lim < SH - 0.8 ? 'rail' : 'wall')); }
      return;
    }
  }
  if (q.dist <= SH + 0.2) return;
  // গাছে ধাক্কা
  const fx0 = Math.sin(c.yaw), fz0 = Math.cos(c.yaw);
  for (const a of [1.6, 0, -1.6]) {
    const t = world.treeHit(c.x + fx0 * a, c.z + fz0 * a, 0.95);
    if (t) {
      const dx = c.x + fx0 * a - t[0], dz = c.z + fz0 * a - t[1], l = Math.hypot(dx, dz) || 1, push = t[2] + 0.97 - l;
      c.x += (dx / l) * push; c.z += (dz / l) * push;
      if (Math.abs(c.v) > 1.5 && (c.scrapeT || 0) <= 0) { c.scrapeT = 1.2; S.comfort -= clamp(Math.abs(c.v) * 2, 4, 25); S.crashes++; Sound.sfx.crash(); shake(0.5); toast(tr('crash')); }
      c.v *= -0.15; c.vlat = 0;
      break;
    }
  }
  const side = Math.sign(q.d) || 1, lx = q.fz * side, lz = -q.fx * side, hT = world.heightAt(c.x, c.z);
  if (hT > q.y + 0.7) {
    // পাহাড়ের গায়ে: পেছনে ঠেলে দাও
    c.x = q.x + lx * (SH + 0.15); c.z = q.z + lz * (SH + 0.15);
    c.v *= 0.55; c.vlat = 0;
    if ((c.scrapeT || 0) <= 0) { c.scrapeT = 1.2; S.comfort -= 6; Sound.sfx.scrape(); shake(0.25); toast(tr('wall')); }
  } else if ((hT < q.y - 1.2 && q.dist > SH + 1.0) || q.dist > 16) {
    tow();
  }
}

function tow() {
  if (S.phase !== 'drive') return;
  S.phase = 'tow'; S.falls++; S.comfort -= 22; S.t += 20;
  Sound.sfx.crash(); Sound.sfx.tow(); shake(0.8); bubble(tr('scared'));
  $('fade').classList.add('on');
  setTimeout(() => {
    if (!world) return;
    const s = Math.max(10, car.s - 12), c = newCar(s);
    Object.assign(car, c);
    $('fade').classList.remove('on');
    toast(tr('fell'));
    S.phase = 'drive';
  }, 1300);
}

/* ------------------------------------------------------------------ নিজে চলা (মেনুর পেছনে আর পরীক্ষায়) */
const aq = {};
function autopilot() {
  const c = car, road = world.road, look = 5 + Math.abs(c.v) * 0.7;
  let lane = LANE + 0.25, vT = 11;
  // সামনে উল্টো দিকের গাড়ি: বাম কিনারা ঘেঁষে আস্তে
  // হেয়ারপিনে ভেতরের কিনারা ঘেঁষা যায় না (গাড়ি অত ছোট বৃত্তে ঘোরে না)
  let tight = false; for (let k = 0; k <= 6; k++) if (Math.abs(road.turn(Math.min(road.n - 1, c.hint + k), 4)) > 1.2) tight = true;
  for (const v of traffic) {
    const g = v.s - c.s;
    if (g > -6 && g < 45) { lane = tight ? LANE + 0.5 : SH - 1.25; vT = Math.min(vT, 4.5 + Math.max(0, g) * 0.08); }
    // উল্টো দিকের গাড়ি হেয়ারপিনে ঢুকে গেলে বাঁকের আগে থেমে অপেক্ষা
    if (v.committed && g > 0 && g < 90) {
      let sharp = 0, sb = 0;
      for (let i = c.hint, vi = road.at(v.s, tq).i; i <= Math.min(road.n - 1, vi); i += 2) { const t = Math.abs(road.turn(i, 4)); if (t > sharp) { sharp = t; sb = road.s[i]; } }
      if (sharp > 1.1 && sb - c.s > 8) vT = Math.min(vT, Math.max(0, sb - 16 - c.s) * 0.4);
    }
  }
  const o = road.at(c.s + (tight ? 3 + Math.abs(c.v) * 0.45 : look), aq), tx = o.x + o.fz * lane, tz = o.z - o.fx * lane;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), dx = tx - c.x, dz = tz - c.z;
  const ang = Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz) * -1;
  // সামনের ৯০ মি.-এর বাঁক দেখে আগে থেকেই আস্তে
  for (let k = 0; k <= 18; k++) {
    const i = Math.min(road.n - 1, c.hint + k), rad = 40 / Math.max(0.05, Math.abs(road.turn(i, 4)));
    vT = Math.min(vT, Math.sqrt(2.1 * rad + 2 * 2.0 * k * 5));
  }
  vT = Math.max(vT, 3);
  const st = S.meta.stops[S.stopIdx];
  if (st && S.phase === 'drive') { const ds = st.s - c.s; if (ds > 0 && ds < 60) vT = Math.min(vT, Math.max(0, ds - 2) * 0.35); }
  if (world.humps) for (const hs of world.humps) { const g = hs - c.s; if (g > -2 && g < 50) vT = Math.min(vT, 3.6 + Math.max(0, g) * 0.25); }
  if (c.s > road.len - 60) vT = Math.min(vT, 5);
  const err = vT - c.v;
  return { gas: err > 0.2 ? clamp(err * 0.6, 0, 1) : 0, brk: err < -0.3 ? clamp(-err * 0.35, 0, 0.7) : 0, steerIn: clamp(ang * 3.2, -1, 1) };
}

/* ------------------------------------------------------------------ খেলার নিয়ম */
function startStage(i) {
  loadStage(i);
  const meta = S.meta;
  Object.assign(S, { phase: 'intro', paused: false, ann: {}, paid: false, arriveT: 0, hotWarn: false, t: 0, pax: meta.board, comfort: 100, fares: 0, tips: 0, falls: 0, crashes: 0, missed: 0, hornBonus: 0, stopIdx: 0, boardS: Array(meta.board).fill(0), keepT: 0, bubbleT: 0, happyT: 8 });
  initTraffic();
  seatPax();
  save.last = i; store();
  hud(true);
  pages.intro();
}
function seatPax() { const p = S.jeep.userData.pax; p.forEach((m, k) => (m.visible = k < S.pax)); }
function fare(fromS) { return Math.round(20 + Math.max(0, car.s - fromS) * 0.03); }
function pay(n) {
  let sum = 0, tip = 0;
  for (let k = 0; k < n && S.boardS.length; k++) {
    const f = fare(S.boardS.shift());
    sum += Math.round(f * (0.55 + S.comfort / 220));
    if (S.comfort > 85) tip += 10;
  }
  S.fares += sum; S.tips += tip;
  if (sum) { Sound.sfx.coin(); floatText('+' + tr('taka') + num(sum + tip)); }
  return sum + tip;
}
function rules(dt) {
  const c = car, road = world.road, meta = S.meta;
  S.t += dt;
  // স্টপেজ
  const st = meta.stops[S.stopIdx];
  if (st) {
    const ds = st.s - c.s, wst = world.stops[S.stopIdx];
    if (!S.ann[S.stopIdx] && ds < 170) { S.ann[S.stopIdx] = true; Sound.sfx.stopBell(); toast(tr('stop_here') + ' — ' + nm(st.name)); }
    if (Math.abs(ds) < 11 && Math.abs(c.v) < 0.6 && c.d > -0.6) {
      S.phase = 'stop'; S.board = { t: 0, dur: 1.4 + (st.board + st.leave) * 0.55, st, wst, left: 0, on: 0 };
      hint(tr('boarding'));
    } else if (ds < -15) {
      S.stopIdx++; S.missed++; S.comfort -= 15; Sound.sfx.bad(); toast(tr('missed'));
    }
  }
  // অন্ধ বাঁক
  for (const b of world.bends) {
    const d = b.s - c.s;
    if (!b.warned && d < 130 && d > 70) { b.warned = true; hint(tr('blind'), 2.6); }
  }
  // বাম দিকে চালাও
  if (c.d < -0.7 && c.v > 3) { S.keepT += dt; if (S.keepT > 2.5) { S.keepT = -6; hint(tr('keep_left'), 2.4); } S.comfort -= 0.6 * dt; } else if (S.keepT > 0) S.keepT = 0; else S.keepT = Math.min(0, S.keepT + dt);
  // আরাম
  const aLat = Math.abs(c.aLat), aL = c.aLong;
  let pen = Math.max(0, aLat - 3.8) * 4 + Math.max(0, -aL - 4.5) * 3 + Math.max(0, aL - 3.5) * 1.5;
  if (c.surf === 'off' && Math.abs(c.v) > 2) pen += 5;
  if (c.v > 16.7) pen += (c.v - 16.7) * 1.2;
  S.comfort += (pen > 0 ? -pen : c.v > 1 ? 0.8 : 0) * dt;
  S.comfort = clamp(S.comfort, 0, 100);
  S.bubbleT -= dt; S.happyT -= dt;
  if (pen > 7 && S.bubbleT <= 0) { S.bubbleT = 5; bubble(Math.random() < 0.6 ? tr('slow') : tr('scared')); }
  else if (S.happyT <= 0 && pen === 0 && c.v > 4 && S.comfort > 70) { S.happyT = 25 + Math.random() * 20; bubble(tr('happy')); }
  if (c.temp > 330 && !S.hotWarn) { S.hotWarn = true; hint(tr('brake_hot'), 3.5); Sound.sfx.bad(); }
  if (c.temp < 250) S.hotWarn = false;
  if (S.comfort <= 0) return finish(false);
  // গন্তব্য
  if (c.s > road.len - 28) { S.phase = 'arrive'; S.arriveT = 0; }
}
function boarding(dt) {
  const b = S.board; b.t += dt;
  const total = b.st.board + b.st.leave, k = Math.floor((b.t / b.dur) * (total + 1));
  // আগে নামে, পরে ওঠে
  while (b.left < Math.min(b.st.leave, S.pax) && b.left < k) { b.left++; pay(1); S.pax--; seatPax(); Sound.sfx.door(); }
  while (b.on < b.st.board && b.left + b.on < k && S.pax < S.jeep.userData.pax.length) {
    const p = b.wst.people[b.on]; if (p) p.visible = false;
    b.on++; S.pax++; S.boardS.push(car.s); seatPax(); Sound.sfx.door();
  }
  // অপেক্ষমাণরা গাড়ির দিকে হাঁটে
  for (let n = b.on; n < b.wst.people.length; n++) { const p = b.wst.people[n]; p.position.x += (car.x - p.position.x) * dt * 0.5; p.position.z += (car.z - p.position.z) * dt * 0.5; }
  if (b.t >= b.dur) {
    S.stopIdx++; S.phase = 'drive'; hint(''); toast(tr('go_on')); Sound.sfx.good();
  }
}
function arrive(dt) {
  S.arriveT += dt;
  if (S.arriveT > 1.2 && !S.paid) { S.paid = true; pay(S.pax); S.pax = 0; seatPax(); }
  if (S.arriveT > 2.4) finish(true);
}
function finish(ok) {
  if (S.phase === 'done') return;
  S.phase = 'done'; S.paid = false; S.ok = ok;
  Sound.stopEngine();
  const i = S.idx, meta = S.meta, comfort = Math.round(S.comfort);
  let stars = 0, score = 0;
  if (ok) {
    stars = 1 + (comfort >= 55 && !S.missed ? 1 : 0) + (comfort >= 80 && !S.missed && !S.falls && S.t <= meta.par ? 1 : 0);
    score = S.fares + S.tips + comfort * 4 + S.hornBonus * 25 + Math.max(0, Math.round((meta.par - S.t) * 2)) + (i + 1) * 50;
    save.money += S.fares + S.tips + S.hornBonus * 10;
    save.unlocked = Math.max(save.unlocked, Math.min(STAGES.length, i + 2));
    const b = save.best[meta.id] || { stars: 0, score: 0 };
    save.best[meta.id] = { stars: Math.max(b.stars, stars), score: Math.max(b.score, score) };
    store();
    if (window.KiduLand) KiduLand.reportScore(score, { level: i + 1 });
    Sound.sfx.win();
  } else Sound.sfx.lose();
  S.result = { ok, stars, score, comfort };
  setTimeout(() => pages.result(), ok ? 300 : 900);
}

/* ------------------------------------------------------------------ ক্যামেরা আর দৃশ্য */
let shakeA = 0; const shake = (a) => (shakeA = Math.max(shakeA, a));
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmpV = new THREE.Vector3();
function placeJeep(dt = 1 / 60) {
  const c = car, j = S.jeep, u = j.userData;
  j.position.set(c.x, c.y, c.z);
  j.rotation.order = 'YXZ';
  j.rotation.set(-c.pitch, c.yaw, c.roll);
  c.lean += (clamp(c.aLat * 0.013, -0.08, 0.08) - c.lean) * 0.2;
  c.dive += (clamp(-c.aLong * 0.008, -0.05, 0.05) - c.dive) * 0.2;
  u.body.rotation.set(c.dive + c.bump, 0, c.lean + c.bump * 0.6);
  u.body.position.y = Math.abs(c.bump) * 0.6;
  for (const w of u.wheels) { w.spin.rotation.x = c.spin; if (w.front) w.pivot.rotation.y = c.steer; }
  // স্টিয়ারিং চাকা মানুষের হাতের গতিতে ঘোরে (চালকের দিক থেকে: বাঁয়ে মোড় = ঘড়ির উল্টো দিকে)
  c.wheel = c.wheel || 0;
  c.wheel += clamp(-c.steer * 3.4 - c.wheel, -3.6 * dt, 3.6 * dt);
  if (u.sw) u.sw.rotation.z = c.wheel;
  const cab = save.view === 'cab';
  document.body.classList.toggle('cab', cab);
  u.driver.visible = !cab;
  u.backBoard.visible = !cab;
  if (u.arms) { u.arms.visible = cab; if (cab) u.poseArms(c.wheel, dt); }
  if (u.needles) for (const n of u.needles) {
    const t = n.kind === 'speed' ? clamp(Math.abs(c.v) * 3.6 / 80, 0, 1) : clamp((c.temp - 40) / 360, 0, 1);
    n.nd.rotation.z = -(Math.PI * 0.75 + Math.PI * 1.5 * t) - Math.PI / 2;
  }
}
function updateCamera(dt, snap) {
  const c = car, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  if (S.phase === 'menu') {
    // মেনুর পেছনে ধীরে ধীরে ঘোরা
    const a = performance.now() / 9000;
    camPos.set(c.x + Math.sin(a) * 14, c.y + 5.5, c.z + Math.cos(a) * 14);
    camera.position.lerp(camPos, snap ? 1 : 1 - Math.exp(-dt * 2));
    camera.lookAt(c.x, c.y + 1.4, c.z);
    return;
  }
  if (save.view === 'cab') {
    tmpV.set(-0.42, 2.09, -0.25); S.jeep.userData.body.localToWorld(tmpV);
    camera.position.copy(tmpV);
    camLook.set(tmpV.x + fx * 10, tmpV.y - 1.85 + Math.tan(c.pitch) * 10, tmpV.z + fz * 10);
    camera.lookAt(camLook);
    camera.fov = camera.aspect < 1 ? 85 : 70;
  } else {
    const tall = camera.aspect < 1, back = (tall ? 9.2 : 8.0) + Math.abs(c.v) * 0.07, h = tall ? 4.2 : 3.5;
    camPos.set(c.x - fx * back, c.y + h, c.z - fz * back);
    const g = world.heightAt(camPos.x, camPos.z);
    camPos.y = Math.max(camPos.y, g + 1.4);
    camera.position.lerp(camPos, snap ? 1 : 1 - Math.exp(-dt * 4.5));
    camLook.set(c.x + fx * 5, c.y + 1.6, c.z + fz * 5);
    camera.lookAt(camLook);
    camera.fov = (camera.aspect < 1 ? 78 : 60) + Math.min(8, Math.abs(c.v) * 0.35);
  }
  if (shakeA > 0.01) { camera.position.x += (Math.random() - 0.5) * shakeA * 0.5; camera.position.y += (Math.random() - 0.5) * shakeA * 0.4; shakeA *= Math.exp(-dt * 6); }
  camera.updateProjectionMatrix();
}

/* ------------------------------------------------------------------ লুপ */
const STEP = 1 / 120;
let acc = 0, last = performance.now();
function step(dt) {
  if (!world) return;
  if (S.phase === 'menu') {
    S.auto = true; physics(dt); S.auto = false; updateTraffic(dt);
    if (car.s > world.road.len - 45) car = newCar(30);
    return;
  }
  if (S.paused || S.phase === 'intro' || S.phase === 'done') return;
  physics(dt);
  updateTraffic(dt);
  if (S.phase === 'drive') { collideTraffic(); rules(dt); }
  else if (S.phase === 'stop') boarding(dt);
  else if (S.phase === 'arrive') arrive(dt);
}
function frame(dt) {
  acc += dt;
  let n = 0;
  while (acc >= STEP && n++ < 12) { step(STEP); acc -= STEP; }
  if (!world) return;
  placeJeep(dt);
  updateCamera(dt);
  world.follow(S.jeep.position);
  world.update(dt);
  const c = car;
  if (S.phase !== 'menu') Sound.engine(c.rpm, Math.abs(c.gear < 0 ? input.brake : c.thr), Math.abs(c.v), c.slip, c.surf !== 'road');
  drawHud(dt);
  emitDust(dt); dust.update(dt, camera, renderer);
  renderMirrors();
  renderer.render(scene, camera);
}

/* ------------------------------------------------------------------ ধুলা আর আয়না */
const WHEELS = [[0.98, 1.28], [-0.98, 1.28], [0.98, -1.18], [-0.98, -1.18]], dq = {};
function emitDust(dt) {
  const c = car, sp = Math.abs(c.v);
  if (!dust || sp < 1.2 || S.phase === 'tow') return;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lx = fz, lz = -fx, road = world.road;
  for (const [ox, oz] of WHEELS) {
    const x = c.x + lx * ox + fx * oz, z = c.z + lz * ox + fz * oz, q = road.project(x, z, c.hint, 12, dq);
    if (q.dist < W2 + 0.05) continue; // পিচে ধুলা নেই
    const off = q.dist > SH + 0.1, rear = oz < 0;
    const rate = (sp - 1.2) * (off ? 2.8 : 1.8) * (rear ? 1.3 : 0.75) * (1 + c.slip * 2) * (MOBILE ? 0.55 : 1);
    const n = Math.floor(rate * dt + Math.random());
    for (let k = 0; k < n; k++) {
      const out = Math.sign(ox), kick = 0.3 + Math.random() * 0.9;
      dust.emit(
        x - fx * 0.35 + (Math.random() - 0.5) * 0.3, c.y + 0.12 + Math.random() * 0.15, z - fz * 0.35 + (Math.random() - 0.5) * 0.3,
        fx * c.v * 0.22 + lx * out * kick + (Math.random() - 0.5) * 0.4, 0.3 + Math.random() * 0.5 * Math.min(1.5, sp / 8), fz * c.v * 0.22 + lz * out * kick + (Math.random() - 0.5) * 0.4,
        0.35 + Math.random() * 0.3, 1.2 + Math.random() * 1.2 + sp * 0.07, 1.2 + Math.random() * 1.4, (off ? 0.42 : 0.36) * Math.min(1, 0.3 + sp / 9),
      );
    }
  }
}
let mirrorTick = 0;
function renderMirrors() {
  const cab = save.view === 'cab', every = MOBILE ? (cab ? 2 : 4) : cab ? 1 : 2;
  if (mirrorTick++ % every) return;
  const b = S.jeep.userData.body;
  tmpV.set(0, 2.05, -0.2); b.localToWorld(tmpV); rearCam.position.copy(tmpV);
  tmpV.set(0, 1.5, -30); b.localToWorld(tmpV); rearCam.lookAt(tmpV);
  rearCam.far = camera.far; rearCam.updateProjectionMatrix();
  const sm = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(mirrorRT); renderer.render(scene, rearCam); renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate = sm;
}
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  frame(dt);
  requestAnimationFrame(loop);
}

/* ------------------------------------------------------------------ HUD */
function hud(on) {
  $('hud').hidden = !on; $('ctl').hidden = !on || !MOBILE;
  if (on) drawMiniBase();
}
let hudT = 0;
function drawHud(dt) {
  if ($('hud').hidden || !world) return;
  hudT -= dt;
  const c = car;
  if (hudT > 0) { drawMini(); return; }
  hudT = 0.1;
  $('spd').textContent = num(Math.round(Math.abs(c.v) * 3.6));
  $('gear').textContent = c.gear < 0 ? 'R' : num(c.gear);
  $('alt').textContent = num(Math.round(c.y)) + ' ' + tr('m');
  $('grade').textContent = (c.grade > 0.01 ? '▲ ' : c.grade < -0.01 ? '▼ ' : '') + num(Math.abs(Math.round(c.grade * 100))) + '%';
  const cf = Math.round(S.comfort);
  $('comf').style.width = cf + '%'; $('comf').style.background = cf > 70 ? '#5cd65c' : cf > 40 ? '#f2c230' : '#ef5350';
  $('comfE').textContent = cf > 75 ? '😊' : cf > 45 ? '😐' : cf > 20 ? '😟' : '😠';
  $('pax').textContent = num(S.pax) + '/' + num(S.jeep.userData.pax.length);
  $('money').textContent = tr('taka') + num(S.fares + S.tips);
  const tm = Math.floor(S.t);
  $('time').textContent = num(Math.floor(tm / 60)) + ':' + num(String(tm % 60).padStart(2, '0'));
  const hot = clamp((c.temp - 40) / 400, 0, 1);
  $('brk').style.width = hot * 100 + '%'; $('brk').style.background = c.temp > 330 ? '#ef5350' : c.temp > 230 ? '#f2a530' : '#64b5f6';
  $('brkW').classList.toggle('hot', c.temp > 330);
  drawMini();
}
// ছোট মানচিত্র: OSM-এর আসল রাস্তা, ঘর, পানি আর জায়গার নাম; গাড়ি মাঝখানে, উত্তর উপরে
const MINI_VIEW = 180; // মাঝখান থেকে কিনারা, মিটার
let miniMap = null, miniK = 1, miniC = [0, 0];
function drawMiniBase() {
  const r = world.road, o = window.OSM[S.meta.id], [x0, x1, z0, z1] = r.bb, pad = MINI_VIEW + 40;
  miniK = $('mini').width / 2 / MINI_VIEW; miniC = [x0 - pad, z0 - pad];
  const k = Math.min(miniK, 2600 / Math.max(x1 - x0 + 2 * pad, z1 - z0 + 2 * pad)); // খুব বড় ক্যানভাস নয় (মোবাইল)
  miniMap = document.createElement('canvas'); miniMap.width = Math.ceil((x1 - x0 + 2 * pad) * k); miniMap.height = Math.ceil((z1 - z0 + 2 * pad) * k);
  miniMap.k = k;
  const g = miniMap.getContext('2d'); g.scale(k, k); g.translate(-miniC[0], -miniC[1]);
  paintMap(g);
}
// u = পর্দার এক পিক্সেলে কত মিটার (দূর থেকে দেখলেও সরু রাস্তা যেন দেখা যায়)
function paintMap(g, u = 0) {
  const r = world.road, o = window.OSM[S.meta.id];
  g.lineCap = g.lineJoin = 'round';
  const line = (p, w, color) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.lineWidth = w; g.strokeStyle = color; g.stroke(); };
  g.fillStyle = '#4f93c9';
  for (const p of o.ponds) { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); }
  for (const s of o.streams) line(s.p, Math.max(5, s.w, 2 * u), '#4f93c9');
  for (const s of o.roads) line(s.p, s.big ? Math.max(7, 2.5 * u) : Math.max(3.5, 1.4 * u), s.big ? '#c9c2ac' : '#a8875c');
  g.fillStyle = '#d98d5f';
  for (const [x, z, w, d, a] of o.buildings) { g.save(); g.translate(x, z); g.rotate(a); g.fillRect(-w / 2, -d / 2, w, d); g.restore(); }
  const main = []; for (let i = 0; i < r.n; i++) main.push(r.x[i], r.z[i]);
  line(main, Math.max(16, 9 * u), '#1b1b1b'); line(main, Math.max(9, 5 * u), '#ffe9a8');
}

/* বড় ম্যাপ: পুরো ধাপ, শুরু, স্টপ আর গন্তব্যে পিন; খোলা থাকলে খেলা থেমে থাকে */
let mapOpen = false;
function openMap() {
  if (mapOpen || S.paused || !['drive', 'stop', 'arrive'].includes(S.phase)) return;
  mapOpen = S.paused = true; Sound.stopEngine(); $('bigmap').hidden = false; drawBigMap();
}
function closeMap() {
  if (!mapOpen) return;
  mapOpen = false; $('bigmap').hidden = true; resume();
}
function drawBigMap() {
  const r = world.road, cv = $('mapCv'), [x0, x1, z0, z1] = r.bb, margin = 130;
  const left = Math.max(0, Math.round(r.len - car.s));
  $('mapTitle').textContent = `🏁 ${tr('finish')}: ${nm(S.meta.to)} · ${num(left)} ${tr('m')}`;
  const W = Math.min(innerWidth - 44, 720), H = Math.max(160, Math.min(innerHeight - 110, 640));
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const k = Math.min(W / (x1 - x0 + 2 * margin), H / (z1 - z0 + 2 * margin)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const at = (x, z) => [W / 2 + (x - cx) * k, H / 2 + (z - cz) * k];
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#1d3b27'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-cx, -cz); paintMap(g, 1 / k); g.restore();

  g.textAlign = 'center'; g.lineJoin = 'round';
  const label = (text, x, y, size) => {
    g.font = `bold ${size}px system-ui, sans-serif`;
    const half = g.measureText(text).width / 2 + 4, tx = Math.max(half, Math.min(W - half, x)), ty = Math.max(size + 2, Math.min(H - 4, y));
    g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(text, tx, ty); g.fillStyle = '#fff'; g.fillText(text, tx, ty);
  };
  // পিন: সুচালো ডগাটা ঠিক জায়গায়
  const pin = (x, y, R, color) => {
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - R * 0.3, y - R * 0.9, x - R, y - R * 1.3, x - R, y - R * 2);
    g.arc(x, y - R * 2, R, Math.PI, 0); g.bezierCurveTo(x + R, y - R * 1.3, x + R * 0.3, y - R * 0.9, x, y);
    g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
    g.beginPath(); g.arc(x, y - R * 2, R * 0.38, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
  };
  for (const p of window.OSM[S.meta.id].places) {
    const [x, y] = at(p.x, p.z);
    if (x < 0 || x > W || y < 0 || y > H || world.stops.some((st) => st.name[0] === p.n[0])) continue;
    g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); label(p.n[save.lang], x, y - 6, 11);
  }
  const [sx, sy] = at(r.x[0], r.z[0]); pin(sx, sy, 8, '#3f8cff'); label(nm(S.meta.from), sx, sy + 15, 12);
  for (const st of world.stops) { const [x, y] = at(st.x, st.z); pin(x, y, 8, '#e0a800'); label(nm(st.name), x, y + 15, 12); }
  const [ex, ey] = at(r.x[r.n - 1], r.z[r.n - 1]); pin(ex, ey, 12, '#e5383b'); label(nm(S.meta.to), ex, ey + 18, 14);
  // নিজের গাড়ি
  const [px, py] = at(car.x, car.z);
  g.save(); g.translate(px, py); g.rotate(-car.yaw); g.fillStyle = '#35e06f'; g.strokeStyle = '#000'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 11); g.lineTo(8, -8); g.lineTo(0, -4); g.lineTo(-8, -8); g.closePath(); g.fill(); g.stroke(); g.restore();
}
$('miniBtn').addEventListener('click', (e) => { e.currentTarget.blur(); openMap(); }); // ফোকাস রাখলে স্পেস চাপলে আবার খুলে যায়
$('mapClose').addEventListener('click', closeMap);
$('bigmap').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeMap(); });
addEventListener('resize', () => { if (mapOpen) drawBigMap(); });

const mp = (x, z) => { const s = $('mini').width / 2; return [s + (x - car.x) * miniK, s + (z - car.z) * miniK]; };
function drawMini() {
  const cv = $('mini'), g = cv.getContext('2d'), s = cv.width, k = miniMap.k;
  g.clearRect(0, 0, s, s);
  g.save(); g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 1, 0, Math.PI * 2); g.clip();
  g.fillStyle = 'rgba(22,48,30,.88)'; g.fillRect(0, 0, s, s);
  const [ox, oz] = mp(miniC[0], miniC[1]);
  g.drawImage(miniMap, ox, oz, (miniMap.width / k) * miniK, (miniMap.height / k) * miniK);
  for (const st of world.stops) { const [px, pz] = mp(st.x, st.z); g.fillStyle = '#ffd400'; g.beginPath(); g.arc(px, pz, 9, 0, Math.PI * 2); g.fill(); }
  const r = world.road, [ex, ez] = mp(r.x[r.n - 1], r.z[r.n - 1]); g.fillStyle = '#ff5a5f'; g.fillRect(ex - 6, ez - 6, 12, 12);
  for (const v of traffic) if (v.s > -1e5) { const [px, pz] = mp(v.x, v.z); g.fillStyle = '#9ad'; g.fillRect(px - 3, pz - 3, 6, 6); }
  // কাছের জায়গার নাম
  g.font = `bold ${Math.round(s / 13)}px system-ui, sans-serif`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.85)'; g.fillStyle = '#fff';
  for (const p of window.OSM[S.meta.id].places) {
    const [px, pz] = mp(p.x, p.z);
    if (Math.hypot(px - s / 2, pz - s / 2) > s / 2) continue;
    const name = p.n[save.lang], tx = Math.max(s * 0.24, Math.min(s * 0.76, px));
    g.beginPath(); g.arc(px, pz, 3, 0, Math.PI * 2); g.fill(); g.strokeText(name, tx, pz - 7); g.fillText(name, tx, pz - 7);
  }
  const a = car.yaw;
  g.translate(s / 2, s / 2); g.rotate(-a); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 10); g.lineTo(7, -7); g.lineTo(-7, -7); g.closePath(); g.fill(); g.stroke(); g.restore();
}

let toastT = 0;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200); }
let hintT = 0;
function hint(msg, sec) { const el = $('hint'); el.textContent = msg; el.hidden = !msg; clearTimeout(hintT); if (msg && sec) hintT = setTimeout(() => (el.hidden = true), sec * 1000); }
let bubT = 0;
function bubble(msg) {
  const el = $('bubble'); el.textContent = msg; el.classList.add('show'); clearTimeout(bubT); bubT = setTimeout(() => el.classList.remove('show'), 2600);
}
function floatText(msg) { const el = document.createElement('div'); el.className = 'float'; el.textContent = msg; document.body.appendChild(el); setTimeout(() => el.remove(), 1600); }

/* ------------------------------------------------------------------ নিয়ন্ত্রণ */
const KEYS = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (KEYS[e.code]) { input[KEYS[e.code]] = 1; e.preventDefault(); }
  if ((e.code === 'Space' || e.code === 'KeyH') && !e.repeat) { honk(); e.preventDefault(); }
  if (e.code === 'KeyC' && !e.repeat) toggleView();
  if (mapOpen) { if ((e.code === 'Escape' || e.code === 'KeyM') && !e.repeat) closeMap(); return; }
  if (e.code === 'KeyM' && !e.repeat) openMap();
  if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && ['drive', 'stop', 'arrive'].includes(S.phase)) S.paused ? resume() : pause();
});
addEventListener('keyup', (e) => { if (KEYS[e.code]) input[KEYS[e.code]] = 0; });
addEventListener('blur', () => { for (const k in input) input[k] = 0; });
for (const b of document.querySelectorAll('[data-k]')) {
  const k = b.dataset.k, on = (e) => { e.preventDefault(); input[k] = 1; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ } }, off = () => { input[k] = 0; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
}
$('hornBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); honk(); });
$('viewBtn').addEventListener('click', toggleView);
$('menuBtn').addEventListener('click', () => (S.paused ? resume() : pause()));
function honk() {
  if (!world || !['drive', 'stop', 'arrive'].includes(S.phase)) return;
  const h = HORNS.find((x) => x.id === save.horn) || HORNS[0];
  Sound.sfx.horn(h.notes);
  for (const b of world.bends) {
    const d = b.s - car.s;
    if (!b.done && d > 12 && d < 95) { b.done = true; S.hornBonus++; toast(tr('horn_good')); Sound.sfx.good(); break; }
  }
}
function toggleView() { save.view = save.view === 'cab' ? 'chase' : 'cab'; store(); if (S.jeep) updateCamera(0, true); }
function pause() { if (S.paused) return; S.paused = true; Sound.stopEngine(); pages.pause(); }
function resume() { S.paused = false; show(''); Sound.startEngine(); last = performance.now(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && ['drive', 'stop', 'arrive'].includes(S.phase) && !S.paused) pause(); });
try { if (window.self !== window.top) document.body.classList.add('framed'); } catch (e) { document.body.classList.add('framed'); }

/* ------------------------------------------------------------------ মেনু */
function show(html) { $('screen').innerHTML = html; }
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
function bindActs() { for (const b of $('screen').querySelectorAll('[data-a]')) b.addEventListener('click', () => { Sound.init(); Sound.sfx.ui(); acts[b.dataset.a](b.dataset.v); }); }
// গাড়ির রং: ৪টা ফ্রি রং এক ছোঁয়ায় বদলানো যায় (মেনু আর ধাপ শুরুর পাতায়)
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
function colorRow() {
  const free = PAINTS.filter((p) => !p.cost), extra = PAINTS.find((p) => p.id === save.paint && p.cost);
  return `<div class="colors"><p>${tr('colour')}</p><div class="sws">${free.concat(extra ? [extra] : []).map((p) =>
    `<button class="csw${save.paint === p.id ? ' on' : ''}" data-a="paint" data-v="${p.id}" aria-label="${nm(p.name)}" title="${nm(p.name)}"><i style="background:${hex(p.body)};box-shadow:inset 0 -7px 0 ${hex(p.trim)}"></i><span>${nm(p.name)}</span></button>`).join('')}</div></div>`;
}
// শুধু গাড়িটা বদলাও (পুরো দৃশ্য আবার বানানোর দরকার নেই)
function swapJeep() {
  if (!scene || !S.jeep) return idleScene();
  const old = S.jeep; scene.remove(old);
  old.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.dispose(); });
  const paint = PAINTS.find((p) => p.id === save.paint) || PAINTS[0];
  S.jeep = jeep(paint, { name: save.lang ? 'Bandarban Express' : 'বান্দরবান এক্সপ্রেস', motto: save.lang ? 'Drive Safely' : 'নিরাপদে চলুন', mirror: mirrorRT.texture });
  scene.add(S.jeep); seatPax(); placeJeep();
}
const pages = {
  home() {
    S.phase = 'menu'; hud(false); Sound.stopEngine();
    show(`<div class="page"><div class="logo"><h1>${tr('title')}</h1><p class="sub">${tr('sub')}</p></div>
      <p>${tr('tagline')}</p>
      <div class="row"><button class="btn go" data-a="go" data-v="${Math.min(save.last, save.unlocked - 1)}">🚙 ${tr('play')}</button><button class="btn go alt" data-a="stages">🗺️ ${tr('stages')}</button></div>
      ${colorRow()}
      <div class="row"><button class="btn" data-a="garage">🔧 ${tr('garage')}</button><button class="btn" data-a="how">❓ ${tr('how')}</button>
      <button class="btn sm" data-a="mute">🔊 ${tr('sound')}: ${save.muted ? tr('off') : tr('on')}</button><button class="btn sm" data-a="lang">${save.lang ? 'বাংলা' : 'English'}</button></div>
      <p class="money">${tr('coins')}: ${tr('taka')}${num(save.money)}</p>
      <p class="credit">${tr('credit')}</p></div>`);
    bindActs();
  },
  stages() {
    show(`<div class="page"><h2>🗺️ ${tr('stages')}</h2><div class="stages">${STAGES.map((st, i) => {
      const lock = i >= save.unlocked, b = save.best[st.id], R = routeOf(st.id);
      return `<button class="stage${lock ? ' lock' : ''}" data-a="go" data-v="${i}" ${lock ? 'disabled' : ''}>
        <b>${num(i + 1)}. ${nm(st.name)}</b><small>${nm(st.from)} → ${nm(st.to)}</small>
        <small>${save.lang ? 'Real road km' : 'আসল রাস্তার'} ${num(R.km[0])}–${num(R.km[1])} ${tr('km')}</small>
        <span>${lock ? '🔒 ' + tr('locked') : starStr(b ? b.stars : 0)}</span></button>`;
    }).join('')}</div><button class="btn" data-a="home">${tr('back')}</button></div>`);
    bindActs();
  },
  how() {
    show(`<div class="page"><h2>❓ ${tr('how')}</h2><ul>${T.how_list.map((x) => `<li>${x[save.lang]}</li>`).join('')}</ul><button class="btn go" data-a="home">${tr('back')}</button></div>`);
    bindActs();
  },
  garage(tab) {
    tab = tab || 'paint';
    const list = tab === 'paint' ? PAINTS : HORNS, cur = tab === 'paint' ? save.paint : save.horn;
    show(`<div class="page"><h2>🔧 ${tr('garage')}</h2><p class="money">${tr('coins')}: ${tr('taka')}${num(save.money)}</p>
      <div class="tabs"><button class="tab${tab === 'paint' ? ' on' : ''}" data-a="garage" data-v="paint">🎨 ${tr('paint')}</button><button class="tab${tab === 'horn' ? ' on' : ''}" data-a="garage" data-v="horn">📯 ${tr('horn')}</button></div>
      <div class="cards">${list.map((it) => {
        const own = save.owned.includes(it.id) || !it.cost, sw = it.body !== undefined ? `<i class="sw" style="background:#${it.body.toString(16).padStart(6, '0')};border-color:#${it.trim.toString(16).padStart(6, '0')}"></i>` : '<i class="sw">📯</i>';
        return `<div class="card">${sw}<div><b>${nm(it.name)}</b>${cur === it.id ? `<em>${tr('using')}</em>` : own ? `<button class="btn sm" data-a="use" data-v="${tab}:${it.id}">${tr('use')}</button>` : `<button class="btn sm${save.money < it.cost ? ' dim' : ''}" data-a="buy" data-v="${tab}:${it.id}">${tr('buy')} ${tr('taka')}${num(it.cost)}</button>`}
          ${tab === 'horn' ? `<button class="btn sm" data-a="try" data-v="${it.id}">▶</button>` : ''}</div></div>`;
      }).join('')}</div><button class="btn go" data-a="home">${tr('back')}</button></div>`);
    bindActs();
  },
  intro() {
    const m = S.meta, R = routeOf(m.id);
    show(`<div class="page intro"><p class="kicker">${save.lang ? 'Stage' : 'ধাপ'} ${num(S.idx + 1)} / ${num(STAGES.length)}</p><h2>${nm(m.name)}</h2>
      <p class="big">${nm(m.from)} → ${nm(m.to)}</p>
      <ul><li>${save.lang ? 'Real Bandarban–Thanchi road' : 'আসল বান্দরবান–থানচি সড়ক'}: ${num(R.km[0])} → ${num(R.km[1])} ${tr('km')}</li>
      <li>${tr('alt')}: ${num(Math.round(world.road.y[0]))} → ${num(Math.round(world.road.y[world.road.n - 1]))} ${tr('m')}</li>
      <li>${tr('pax')}: ${num(S.pax)} · ${save.lang ? 'Stops' : 'স্টপেজ'}: ${m.stops.map((s) => nm(s.name)).join(', ')}</li></ul>
      ${colorRow()}
      <div class="row"><button class="btn go" data-a="drive">🚙 ${tr('play')}!</button><button class="btn" data-a="home">${tr('menu')}</button></div></div>`);
    bindActs();
  },
  pause() {
    show(`<div class="page"><h2>⏸</h2><div class="row"><button class="btn go" data-a="resume">▶ ${tr('resume')}</button><button class="btn" data-a="go" data-v="${S.idx}">↺ ${tr('restart')}</button><button class="btn" data-a="home">${tr('menu')}</button></div>
      <div class="row"><button class="btn sm" data-a="view">🎥 ${tr('view')}: ${save.view === 'cab' ? tr('cab') : tr('chase')}</button><button class="btn sm" data-a="mute">🔊 ${save.muted ? tr('off') : tr('on')}</button></div></div>`);
    bindActs();
  },
  result() {
    const r = S.result, m = S.meta, tm = Math.floor(S.t), nextOk = r.ok && S.idx + 1 < STAGES.length;
    hud(false);
    show(`<div class="page result"><h2>${r.ok ? '🎉 ' + tr('arrived') : '😠 ' + tr('failed')}</h2>
      ${r.ok ? `<p class="stars">${starStr(r.stars)}</p>` : `<p>${tr('angry_leave')}</p>`}
      <ul class="stat"><li><span>${tr('fare')}</span><b>${tr('taka')}${num(S.fares)}${S.tips ? ' + ' + num(S.tips) : ''}</b></li>
      <li><span>${tr('comfort')}</span><b>${num(r.comfort)}%</b></li>
      <li><span>${tr('time')}</span><b>${num(Math.floor(tm / 60))}:${num(String(tm % 60).padStart(2, '0'))}</b></li>
      <li><span>📯 ${save.lang ? 'Horn at blind bends' : 'অন্ধ বাঁকে হর্ন'}</span><b>${num(S.hornBonus)}/${num(world.bends.length)}</b></li>
      ${S.falls || S.crashes ? `<li><span>💥</span><b>${num(S.falls + S.crashes)}</b></li>` : ''}
      ${r.ok ? `<li class="tot"><span>${save.lang ? 'Score' : 'স্কোর'}</span><b>${num(r.score)}</b></li>` : ''}</ul>
      <div class="row">${nextOk ? `<button class="btn go" data-a="go" data-v="${S.idx + 1}">➜ ${tr('next')}</button>` : ''}
      <button class="btn${nextOk ? '' : ' go'}" data-a="go" data-v="${S.idx}">↺ ${r.ok ? tr('restart') : tr('retry')}</button><button class="btn" data-a="home">${tr('menu')}</button></div></div>`);
    bindActs();
  },
};
const acts = {
  home() { idleScene(); pages.home(); },
  stages: () => pages.stages(),
  how: () => pages.how(),
  garage: (v) => pages.garage(v),
  go(v) { show('<div class="page loading"><p class="big">⛰️ …</p></div>'); setTimeout(() => startStage(+v), 30); },
  drive() { show(''); S.phase = 'drive'; Sound.init(); Sound.startEngine(); last = performance.now(); toast(nm(S.meta.from) + ' → ' + nm(S.meta.to)); },
  resume, view() { toggleView(); pages.pause(); },
  mute() { save.muted = !save.muted; store(); Sound.setMuted(save.muted); S.paused ? pages.pause() : pages.home(); },
  lang() { save.lang = save.lang ? 0 : 1; store(); document.documentElement.lang = save.lang ? 'en' : 'bn'; pages.home(); },
  use(v) { const [t, id] = v.split(':'); if (t === 'paint') save.paint = id; else save.horn = id; store(); if (t === 'paint') swapJeep(); pages.garage(t); },
  paint(id) {
    if (!PAINTS.some((p) => p.id === id)) return;
    save.paint = id; store(); swapJeep();
    for (const b of $('screen').querySelectorAll('.csw')) b.classList.toggle('on', b.dataset.v === id);
  },
  buy(v) {
    const [t, id] = v.split(':'), it = (t === 'paint' ? PAINTS : HORNS).find((x) => x.id === id);
    if (save.money < it.cost) { Sound.sfx.bad(); toast(tr('need_more')); return; }
    save.money -= it.cost; save.owned.push(id); Sound.sfx.coin(); acts.use(v);
  },
  try(id) { Sound.sfx.horn((HORNS.find((x) => x.id === id) || HORNS[0]).notes); },
};
// মেনুর পেছনে শেষ খেলা ধাপে গাড়ি নিজে চলে
function idleScene() {
  const i = Math.min(save.last, save.unlocked - 1);
  loadStage(i); S.phase = 'menu'; S.stopIdx = 99; S.pax = 6; seatPax();
  car = newCar(40 + Math.random() * 200); updateCamera(0, true);
}

/* ------------------------------------------------------------------ শুরু */
document.documentElement.lang = save.lang ? 'en' : 'bn';
Sound.setMuted(save.muted);
idleScene();
pages.home();
requestAnimationFrame(loop);

if (DEBUG) {
  window.__BX = {
    S, save, input, pages, acts, THREE,
    get car() { return car; }, get world() { return world; }, get traffic() { return traffic; }, get scene() { return scene; }, renderer, camera,
    run(sec, auto) { S.auto = !!auto; S.forceAuto = !!auto; const n = Math.round(sec / STEP); for (let k = 0; k < n; k++) step(STEP); placeJeep(); updateCamera(0.016, true); world && world.follow(S.jeep.position); drawHud(1); renderer.render(scene, camera); S.auto = false; },
    tick(sec) { const n = Math.round(sec * 60); for (let k = 0; k < n; k++) frame(1 / 60); return dust.live; },
    render() { placeJeep(); updateCamera(0.016, true); world.follow(S.jeep.position); renderer.render(scene, camera); },
    startStage, finish,
  };
}
