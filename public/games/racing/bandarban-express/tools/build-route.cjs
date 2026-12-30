/*
 * বান্দরবান এক্সপ্রেস — আসল রাস্তার ডেটা থেকে route.js বানানোর স্ক্রিপ্ট।
 *
 * ব্যবহার (যেকোনো খালি ফোল্ডারে):
 *   node build-route.cjs <ফোল্ডার> fetch   ← OSM রাস্তা + SRTM উচ্চতা নামায় (ক্যাশ করে)
 *   node build-route.cjs <ফোল্ডার> build   ← route.js লেখে
 *
 * উৎস: রাস্তা © OpenStreetMap contributors (ODbL), ref Z1811 বান্দরবান–থানচি সড়ক।
 *       উচ্চতা NASA SRTM 30m, OpenTopoData-র মাধ্যমে।
 * স্কেল ১:১ (মিটার)। x = পূর্ব, z = দক্ষিণ, y = সমুদ্রপৃষ্ঠ থেকে উচ্চতা।
 */
const fs = require('fs'), P = require('path');
const DIR = process.argv[2], CMD = process.argv[3];
const f = (n) => P.join(DIR, n);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ধাপগুলো: আসল রাস্তার কোন কিলোমিটার থেকে কোন কিলোমিটার।
// a–b = যতটুকুর উচ্চতা নামানো হয়েছে, play = খেলায় যতটুকু চালানো যায় (a–b-এর ভেতরে)।
const STAGES = [
  { id: 'town', a: 0.6, b: 3.6, play: [0.6, 2.6] },
  { id: 'falls', a: 5.6, b: 8.6, play: [5.8, 7.8] },
  { id: 'murolong', a: 11.5, b: 13.5, play: [11.5, 13.5] },
  { id: 'k16', a: 16.5, b: 18.5, play: [16.5, 18.5] },
  { id: 'chimbuk', a: 21.5, b: 24.5, play: [21.5, 23.5] },
  { id: 'k26', a: 26.5, b: 28.5, play: [26.5, 28.5] },
  { id: 'teastall', a: 32, b: 34, play: [32, 34] },
  { id: 'k36', a: 36.5, b: 38.5, play: [36.5, 38.5] },
  { id: 'nilgiri', a: 41.4, b: 44.4, play: [42.1, 44.1] },
  { id: 'k46', a: 46, b: 48, play: [46, 48] },
  { id: 'descent', a: 50.0, b: 53.0, play: [50.1, 52.1] },
  { id: 'k55', a: 55, b: 57, play: [55, 57] },
  { id: 'k60', a: 60.5, b: 62.5, play: [60.5, 62.5] },
  { id: 'k65', a: 65.5, b: 67.5, play: [65.5, 67.5] },
  { id: 'thanchi', a: 69.5, b: 72.5, play: [70.4, 72.4] },
];
const MARGIN = 700, GRID = 75, STEP = 5;

async function overpass(q) {
  const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }) });
  return r.json();
}
async function elevations(pts) {
  const out = [];
  for (let i = 0; i < pts.length; i += 100) {
    const body = JSON.stringify({ locations: pts.slice(i, i + 100).map((p) => p[0].toFixed(6) + ',' + p[1].toFixed(6)).join('|'), interpolation: 'cubic' });
    let r;
    for (let k = 0; k < 5; k++) {
      r = await fetch('https://api.opentopodata.org/v1/srtm30m', { method: 'POST', headers: { 'content-type': 'application/json' }, body }).then((x) => x.json()).catch((e) => ({ status: String(e) }));
      if (r.status === 'OK') break;
      await sleep(3000);
    }
    if (r.status !== 'OK') throw new Error('elevation failed: ' + JSON.stringify(r).slice(0, 200));
    out.push(...r.results.map((x) => (x.elevation == null ? 0 : x.elevation)));
    process.stdout.write('.');
    await sleep(1100);
  }
  return out;
}

// --- রাস্তার ওয়েগুলো জোড়া লাগিয়ে বান্দরবান থেকে একটানা পথ ---
function chain(d) {
  const ways = d.elements.filter((w) => w.type === 'way' && (w.tags.ref || '').split(';').includes('Z1811'));
  const key = (p) => p.lat.toFixed(6) + ',' + p.lon.toFixed(6);
  const ends = {};
  ways.forEach((w, i) => [w.geometry[0], w.geometry[w.geometry.length - 1]].forEach((p) => (ends[key(p)] = ends[key(p)] || []).push(i)));
  const loose = Object.keys(ends).filter((k) => ends[k].length === 1).sort((a, b) => parseFloat(b) - parseFloat(a));
  let cur = loose[0];
  const used = new Set(), path = [];
  for (;;) {
    const i = (ends[cur] || []).find((j) => !used.has(j));
    if (i === undefined) break;
    used.add(i);
    let g = ways[i].geometry;
    if (key(g[0]) !== cur) g = [...g].reverse();
    path.push(...(path.length ? g.slice(1) : g));
    cur = key(g[g.length - 1]);
  }
  return path.map((p) => [p.lat, p.lon]);
}

const RE = 6371000;
function projector(lat0, lon0) {
  const k = Math.cos((lat0 * Math.PI) / 180);
  return {
    fwd: (la, lo) => [((lo - lon0) * Math.PI) / 180 * k * RE, -((la - lat0) * Math.PI) / 180 * RE],
    inv: (x, z) => [lat0 - (z / RE) * (180 / Math.PI), lon0 + (x / (RE * k)) * (180 / Math.PI)],
  };
}
function cumulative(xy) {
  const S = [0];
  for (let i = 1; i < xy.length; i++) S.push(S[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]));
  return S;
}
function sampleAt(xy, S, s) {
  let lo = 0, hi = S.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
  const t = (s - S[lo]) / Math.max(1e-9, S[hi] - S[lo]);
  return [xy[lo][0] + (xy[hi][0] - xy[lo][0]) * t, xy[lo][1] + (xy[hi][1] - xy[lo][1]) * t];
}
const smooth = (a, w, get = (v) => v) => a.map((_, i) => { let s = 0, n = 0; for (let k = -w; k <= w; k++) { s += get(a[Math.max(0, Math.min(a.length - 1, i + k))]); n++; } return s / n; });

async function fetchAll() {
  if (!fs.existsSync(f('roads.json'))) {
    console.log('OSM রাস্তা…');
    const d = await overpass('[out:json][timeout:90];way["highway"~"^(trunk|primary|secondary|tertiary)$"](21.60,92.15,22.25,92.55);out geom tags;');
    fs.writeFileSync(f('roads.json'), JSON.stringify(d));
  }
  const path = chain(JSON.parse(fs.readFileSync(f('roads.json'))));
  fs.writeFileSync(f('path.json'), JSON.stringify(path));
  const pr = projector(path[0][0], path[0][1]);
  const xy = path.map((p) => pr.fwd(p[0], p[1])), S = cumulative(xy);
  for (const st of STAGES) {
    const file = f('dem-' + st.id + '.json');
    if (fs.existsSync(file) || (process.argv[4] || '').split(',').includes(st.id)) continue;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let s = st.a * 1000; s <= st.b * 1000; s += 20) { const q = sampleAt(xy, S, s); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
    x0 -= MARGIN; z0 -= MARGIN; x1 += MARGIN; z1 += MARGIN;
    const nx = Math.ceil((x1 - x0) / GRID) + 1, nz = Math.ceil((z1 - z0) / GRID) + 1, ll = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) ll.push(pr.inv(x0 + i * GRID, z0 + j * GRID));
    // রাস্তা বরাবর প্রতি ২৫ মিটারে উচ্চতাও
    const along = [];
    for (let s = st.a * 1000; s <= st.b * 1000; s += 25) { const q = sampleAt(xy, S, s); along.push(pr.inv(q[0], q[1])); }
    console.log('\n' + st.id + ': গ্রিড ' + nx + '×' + nz);
    const el = await elevations(ll.concat(along));
    fs.writeFileSync(file, JSON.stringify({ x0, z0, nx, nz, grid: GRID, h: el.slice(0, ll.length), road: el.slice(ll.length) }));
  }
  console.log('\nশেষ');
}

function build() {
  const path = JSON.parse(fs.readFileSync(f('path.json')));
  const pr = projector(path[0][0], path[0][1]);
  const xy = path.map((p) => pr.fwd(p[0], p[1])), S = cumulative(xy);
  const out = [];
  // যে ধাপের উচ্চতার ক্যাশ নেই, আগের route.js থেকে সেটাই রাখা হয়
  const old = {};
  if (fs.existsSync(f('route.js'))) for (const r of JSON.parse(fs.readFileSync(f('route.js'), 'utf8').match(/window\.ROUTE = (.*);/s)[1]).stages) old[r.id] = r;
  for (const st of STAGES) {
    if (!fs.existsSync(f('dem-' + st.id + '.json'))) {
      if (!old[st.id]) throw new Error('উচ্চতার তথ্য নেই: ' + st.id);
      out.push(old[st.id]);
      continue;
    }
    const dem = JSON.parse(fs.readFileSync(f('dem-' + st.id + '.json')));
    const [pa, pb] = st.play || [st.a, st.b], off = ((pa - st.a) * 1000) / 25;
    let pts = [];
    for (let s = pa * 1000; s <= pb * 1000 + 1e-6; s += STEP) pts.push(sampleAt(xy, S, s));
    // কোণগুলো একটু মসৃণ (OSM-এর খাঁজ দূর), আকার একই থাকে
    for (let k = 0; k < 2; k++) { const X = smooth(pts, 3, (p) => p[0]), Z = smooth(pts, 3, (p) => p[1]); pts = pts.map((_, i) => [X[i], Z[i]]); }
    // উচ্চতা: SRTM রাস্তা বরাবর → মসৃণ → ঢাল সর্বোচ্চ ১৬%
    const rd = dem.road; // প্রতি ২৫ মি.
    let ys = pts.map((_, i) => { const u = off + (i * STEP) / 25, a = Math.floor(u), t = u - a; return rd[Math.min(rd.length - 1, a)] * (1 - t) + rd[Math.min(rd.length - 1, a + 1)] * t; });
    for (let k = 0; k < 6; k++) ys = smooth(ys, 12);
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i - 1] - 0.16 * STEP, Math.min(ys[i - 1] + 0.16 * STEP, ys[i]));
      for (let i = ys.length - 2; i >= 0; i--) ys[i] = Math.max(ys[i + 1] - 0.16 * STEP, Math.min(ys[i + 1] + 0.16 * STEP, ys[i]));
    }
    const ox = pts[0][0], oz = pts[0][1];
    out.push({
      id: st.id, km: [pa, pb],
      road: pts.map((p, i) => [+(p[0] - ox).toFixed(1), +(p[1] - oz).toFixed(1), +ys[i].toFixed(1)]).flat(),
      dem: { x0: Math.round(dem.x0 - ox), z0: Math.round(dem.z0 - oz), nx: dem.nx, nz: dem.nz, grid: dem.grid, h: dem.h.map(Math.round) },
    });
  }
  const js = '/* তৈরি: tools/build-route.cjs — হাতে বদলাবেন না।\n * রাস্তা © OpenStreetMap contributors (ODbL) · উচ্চতা NASA SRTM */\nwindow.ROUTE = ' + JSON.stringify({ step: STEP, stages: out }) + ';\n';
  fs.writeFileSync(f('route.js'), js);
  console.log('route.js', (js.length / 1024).toFixed(0) + ' KB');
}

if (CMD === 'fetch') fetchAll().catch((e) => { console.error(e); process.exit(1); });
else if (CMD === 'build') build();
else console.log('node build-route.cjs <ফোল্ডার> fetch|build');
