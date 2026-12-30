/*
 * বান্দরবান এক্সপ্রেস — রাস্তার আশেপাশের আসল জিনিস (ঘরবাড়ি, পাশের রাস্তা, পানি, জায়গার নাম) থেকে osm.js বানায়।
 *
 *   node build-osm.cjs <ফোল্ডার>   ← ফোল্ডারে roads.json ও path.json (build-route.cjs fetch) আর around.json লাগে।
 *   around.json না থাকলে Overpass থেকে নামায়।
 *
 * তথ্য © OpenStreetMap contributors (ODbL)। স্থানাঙ্ক প্রতিটা ধাপের শুরু থেকে মিটারে (route.js-এর মতোই)।
 */
const fs = require('fs'), P = require('path');
const DIR = process.argv[2];
const src = fs.readFileSync(P.join(__dirname, 'build-route.cjs'), 'utf8');
const part = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const { projector, cumulative, sampleAt } = new Function(part('// --- রাস্তার ওয়েগুলো', 'async function fetchAll') + ';return {projector,cumulative,sampleAt}')();
const STAGES = new Function(part('const STAGES = [', 'const MARGIN') + ';return STAGES')();
const smooth = (a, w, get) => a.map((_, i) => { let s = 0; for (let k = -w; k <= w; k++) s += get(a[Math.max(0, Math.min(a.length - 1, i + k))]); return s / (2 * w + 1); });
const path = JSON.parse(fs.readFileSync(P.join(DIR, 'path.json')));
const pr = projector(...path[0]), xy = path.map((p) => pr.fwd(...p)), S = cumulative(xy);

async function fetchAround() {
  const file = P.join(DIR, 'around.json');
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file));
  const line = [];
  for (let s = 0; s <= S[S.length - 1]; s += 150) line.push(pr.inv(...sampleAt(xy, S, s)).map((v) => v.toFixed(5)).join(','));
  const a = (r) => `(around:${r},${line.join(',')})`;
  const q = `[out:json][timeout:180];(nwr["building"]${a(200)};way["highway"]${a(500)};way["waterway"]${a(700)};way["natural"="water"]${a(700)};
    way["landuse"]${a(400)};nwr["amenity"]${a(300)};nwr["shop"]${a(250)};nwr["tourism"]${a(700)};node["place"]${a(1500)};nwr["waterway"="waterfall"]${a(1000)};);out tags geom;`;
  const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': 'bandarban-express-build/1.0' }, body: new URLSearchParams({ data: q }) });
  if (!r.ok) throw new Error('Overpass HTTP ' + r.status);
  const text = await r.text();
  fs.writeFileSync(file, text);
  return JSON.parse(text);
}

(async () => {
  const data = (await fetchAround()).elements;
  const pts = (e) => (e.type === 'node' ? [[e.lat, e.lon]] : (e.geometry || []).map((g) => [g.lat, g.lon])).map((p) => pr.fwd(...p));
  const out = {};
  for (const st of STAGES) {
    const [pa, pb] = st.play;
    let road = [];
    for (let s = pa * 1000; s <= pb * 1000 + 1e-6; s += 5) road.push(sampleAt(xy, S, s));
    for (let k = 0; k < 2; k++) { const X = smooth(road, 3, (p) => p[0]), Z = smooth(road, 3, (p) => p[1]); road = road.map((_, i) => [X[i], Z[i]]); }
    const [ox, oz] = road[0];
    const near = (x, z) => { let b = 1e9; for (const p of road) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
    const local = (list) => list.flatMap(([x, z]) => [+(x - ox).toFixed(1), +(z - oz).toFixed(1)]);
    const o = { roads: [], streams: [], ponds: [], buildings: [], places: [] };
    for (const e of data) {
      const t = e.tags || {}, p = pts(e);
      if (!p.length) continue;
      const mid = [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
      const closest = Math.min(...p.map((q) => near(q[0], q[1])));
      if (t.building && e.type === 'way' && p.length > 3) {
        if (near(...mid) > 200) continue;
        // সবচেয়ে লম্বা বাহু বরাবর আয়তাকার বাক্স
        let ang = 0, best = 0;
        for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], L = dx * dx + dz * dz; if (L > best) { best = L; ang = Math.atan2(dz, dx); } }
        const c = Math.cos(ang), n = Math.sin(ang), u = p.map((q) => q[0] * c + q[1] * n), v = p.map((q) => -q[0] * n + q[1] * c);
        const um = (Math.max(...u) + Math.min(...u)) / 2, vm = (Math.max(...v) + Math.min(...v)) / 2;
        o.buildings.push([+(um * c - vm * n - ox).toFixed(1), +(um * n + vm * c - oz).toFixed(1), +(Math.max(...u) - Math.min(...u)).toFixed(1), +(Math.max(...v) - Math.min(...v)).toFixed(1), +ang.toFixed(2)]);
      } else if (t.highway && e.type === 'way' && closest < 500 && p.some((q) => near(q[0], q[1]) > 14)) {
        o.roads.push({ big: /primary|secondary|tertiary|residential|unclassified/.test(t.highway) ? 1 : 0, p: local(p) });
      } else if (t.natural === 'water' && closest < 700) o.ponds.push(local(p));
      else if (t.waterway && e.type === 'way' && closest < 700) o.streams.push({ w: t.waterway === 'river' ? 30 : 5, p: local(p) });
      const name = t['name:bn'] || t.name || t['name:en'];
      if (name && !t.highway && !(t.waterway && e.type === 'way')) {
        const d = near(...mid);
        if (d < (t.place || t.tourism ? 500 : 150)) o.places.push({ x: +(mid[0] - ox).toFixed(1), z: +(mid[1] - oz).toFixed(1), k: t.place ? 'place' : t.tourism || t.amenity || t.natural || t.waterway || 'poi', n: [name, t['name:en'] || name], d: Math.round(d) });
      }
    }
    out[st.id] = o;
    console.log(st.id.padEnd(9), 'ঘর', o.buildings.length, 'রাস্তা', o.roads.length, 'খাল', o.streams.length, 'পুকুর', o.ponds.length, 'নাম', o.places.map((q) => q.n[0] + '(' + q.d + ')').join(', '));
  }
  const js = '/* তৈরি: tools/build-osm.cjs — হাতে বদলাবেন না।\n * তথ্য © OpenStreetMap contributors (ODbL) */\nwindow.OSM = ' + JSON.stringify(out) + ';\n';
  fs.writeFileSync(P.join(DIR, 'osm.js'), js);
  console.log('osm.js', (js.length / 1024).toFixed(0), 'KB');
})();
