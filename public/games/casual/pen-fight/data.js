/* কলম, টেবিল, জিনিসপত্র আর লেভেল */
(function (root) {
  'use strict';
  /* L লম্বা, r অর্ধেক মোটা, m ওজন, mu ঘর্ষণ, roll পাশে গড়ানো (কম = বেশি গড়ায়); from = কোন লেভেল জিতলে খোলে */
  const PENS = {
    ball:     { n: ['বলপেন', 'Ballpoint'],       L: 164, r: 9,    m: 1,    mu: 1,    roll: 0.85, from: 0 },
    gel:      { n: ['জেল পেন', 'Gel pen'],        L: 158, r: 10,   m: 0.88, mu: 0.82, roll: 0.8,  from: 2 },
    pencil:   { n: ['পেনসিল', 'Pencil'],          L: 190, r: 8,    m: 0.74, mu: 0.95, roll: 1,    from: 5 },
    marker:   { n: ['মার্কার', 'Marker'],          L: 146, r: 14.5, m: 1.3,  mu: 1.05, roll: 0.75, from: 9 },
    fountain: { n: ['ফাউন্টেন পেন', 'Fountain pen'], L: 170, r: 12,   m: 1.6,  mu: 1.15, roll: 1,    from: 13 },
  };
  const TABLES = {
    bench:   { n: ['স্কুলের বেঞ্চ', 'School bench'],    w: 900, h: 560, mu: 1 },
    study:   { n: ['পড়ার টেবিল', 'Study table'],      w: 930, h: 590, mu: 0.88 },
    teacher: { n: ['স্যারের ডেস্ক', "Teacher's desk"], w: 860, h: 540, mu: 1.12 },
    canteen: { n: ['ক্যান্টিন', 'Canteen'],            w: 900, h: 640, mu: 0.8, round: true },
  };
  const THINGS = {
    eraser:    { L: 74,  r: 22, m: 1.7, mu: 1.5 },
    sharpener: { L: 44,  r: 22, m: 1.3, mu: 1.1 },
    ruler:     { L: 270, r: 14, m: 1.3, mu: 0.9 },
    ink:       { L: 66,  r: 33, m: 4.5, mu: 1.3 },
    box:       { L: 180, r: 42, m: 7,   mu: 1.4 },
  };
  /* রাখা জিনিস: [নাম, x, y, কোণ°]; x,y টেবিলের মাঝখান থেকে -1..1 */
  const L = (table, foes, skill, things, spills) => ({ table, foes, skill, things: things || [], spills: spills || [] });
  const LEVELS = [
    L('bench', ['ball'], 0.05),
    L('bench', ['gel'], 0.15, [['eraser', 0, 0, 20]]),
    L('bench', ['ball'], 0.25, [['ruler', 0, -0.5, 8], ['sharpener', 0.1, 0.5, 0]]),
    L('study', ['pencil'], 0.3),
    L('study', ['gel', 'ball'], 0.2, [['eraser', 0, 0, 70]]),
    L('study', ['pencil'], 0.42, [['ink', 0, 0, 0]]),
    L('teacher', ['ball'], 0.45, [['box', 0, -0.62, 0], ['eraser', 0, 0.5, 0]]),
    L('teacher', ['gel', 'pencil'], 0.42, [['ruler', 0, 0, 90]]),
    L('teacher', ['marker'], 0.55, [['eraser', -0.1, -0.5, 0], ['sharpener', 0.1, 0.5, 0]]),
    L('canteen', ['ball'], 0.55),
    L('canteen', ['pencil', 'gel'], 0.42, [], [[0, 0, 150, 105]]),
    L('canteen', ['marker'], 0.5, [['ink', 0, 0, 0]]),
    L('bench', ['ball', 'gel', 'pencil'], 0.5, [['eraser', 0, 0, 0]]),
    L('bench', ['fountain'], 0.5, [], [[-0.05, -0.1, 170, 90]]),
    L('study', ['marker', 'marker'], 0.5, [['box', 0, -0.65, 0]]),
    L('study', ['fountain'], 0.55, [['ruler', 0, 0.45, 0], ['ruler', 0, -0.45, 0]]),
    L('teacher', ['pencil', 'gel', 'ball'], 0.55, [['ink', 0, 0, 0]]),
    L('canteen', ['fountain', 'marker'], 0.52, [['sharpener', 0, 0, 0]], [[0, 0, 210, 140]]),
    L('bench', ['fountain'], 0.65, [['eraser', 0, 0.4, 0], ['eraser', 0, -0.4, 0]]),
    L('teacher', ['gel', 'fountain', 'marker'], 0.5, [['ink', 0, 0, 0]], [[0, 0, 160, 120]]),
  ];

  /* এক রাউন্ডের সব জিনিস সাজায় */
  function setup(P, table, pens, things, spills) {
    const t = Object.assign({}, TABLES[table], { key: table });
    t.spills = (spills || []).map(([x, y, rx, ry]) => ({ x: (x * t.w) / 2, y: (y * t.h) / 2, rx, ry }));
    const bodies = pens.map((type, i) => {
      const a = Math.PI + (i * 2 * Math.PI) / pens.length;
      const x = Math.cos(a) * t.w * 0.31, y = Math.sin(a) * t.h * 0.3;
      return P.body(Object.assign({}, PENS[type], { id: 'p' + i, pen: true, type, who: i, x, y, a: Math.atan2(y, x) + Math.PI / 2 + (i % 2 ? 0.18 : -0.12) }));
    });
    (things || []).forEach(([type, x, y, deg], i) => bodies.push(P.body(Object.assign({}, THINGS[type], {
      id: 't' + i, type, x: (x * t.w) / 2, y: (y * t.h) / 2, a: (deg * Math.PI) / 180 }))));
    P.settle(bodies);
    return { t, bodies };
  }
  /* খেলা লম্বা হলে টেবিল ধীরে ধীরে পিছলা হয়, যাতে কেউ শুধু বাঁচিয়ে খেলে আটকে না রাখে */
  const polish = (t, turns) => { t.mu = TABLES[t.key].mu * Math.max(0.4, 1 - 0.04 * Math.max(0, turns - SLIP)); };
  const SLIP = 14;
  const api = { polish, SLIP, PENS, TABLES, THINGS, LEVELS, setup };
  if (typeof module !== 'undefined') module.exports = api; else root.Data = api;
})(this);
