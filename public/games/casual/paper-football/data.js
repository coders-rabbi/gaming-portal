/* কাগজের ফুটবল — মাঠের মাপ, কাগজের সাজ, টেবিল, স্টেডিয়াম, টুর্নামেন্টের দল */
(function (root) {
  'use strict';
  /* মাঠ: টেবিলের মাঝখান (0,0); গোল দুই পাশে x = ±TW/2 */
  const F = { TW: 1100, TH: 640, GW: 180, POST: 11, NET: 70, R: 34, KW: 22, KH: 62, VMAX: 30, FLICKS: 3 };

  /* কাগজের বলের সাজ। need = খোলার শর্ত: [ধরন, সংখ্যা] (goals মোট গোল, wins জয়, cup টুর্নামেন্ট জেতা) */
  const SKINS = {
    notebook:  { n: ['খাতার পাতা', 'Notebook page'], need: null },
    newspaper: { n: ['পুরোনো খবরের কাগজ', 'Old newspaper'], need: null },
    exam:      { n: ['পরীক্ষার খাতা', 'Exam paper'], need: ['goals', 5] },
    origami:   { n: ['রঙিন অরিগামি', 'Origami'], need: ['wins', 1] },
    comic:     { n: ['কমিক বই', 'Comic book'], need: ['goals', 15] },
    map:       { n: ['ভূগোল ম্যাপ', 'Geography map'], need: ['wins', 3] },
    rainbow:   { n: ['রংধনু', 'Rainbow'], need: ['goals', 30] },
    gold:      { n: ['সোনালি ফয়েল', 'Gold foil'], need: ['cup', 1] },
  };
  /* টেবিলের উপরিতল; fa = বাতাসের ঘর্ষণ (বেশি = তাড়াতাড়ি থামে) */
  const DESKS = {
    wood:   { n: ['কাঠের বেঞ্চ', 'Wooden bench'], fa: 0.028, need: null },
    green:  { n: ['সবুজ ব্লটার', 'Green blotter'], fa: 0.034, need: null },
    lab:    { n: ['ল্যাবের টেবিল', 'Lab table'], fa: 0.022, need: ['wins', 2] },
    board:  { n: ['ব্ল্যাকবোর্ড ডেস্ক', 'Chalkboard desk'], fa: 0.027, need: ['goals', 10] },
    pitch:  { n: ['ঘাসের মিনি মাঠ', 'Mini grass pitch'], fa: 0.031, need: ['cup', 1] },
  };
  /* টেবিলের চারপাশ */
  const STADIUMS = {
    classroom: { n: ['ক্লাসরুম', 'Classroom'], need: null },
    night:     { n: ['রাতের স্টেডিয়াম', 'Night stadium'], need: null },
    village:   { n: ['গ্রামের মাঠ', 'Village field'], need: ['wins', 1] },
    rooftop:   { n: ['বাড়ির ছাদ', 'Rooftop'], need: ['wins', 4] },
  };
  /* টেবিলের উপর রাখা জিনিস (প্রতিটা উল্টো দিকেও একটা বসে, তাই দুই দলের জন্য সমান) */
  const ITEMS = {
    eraser:    { shape: 'rect', w: 72, h: 34, c: ['#f7a1b5', '#6fa8ff'] },
    sharpener: { shape: 'rect', w: 40, h: 30, c: ['#c8d3dc', '#3d4852'] },
    coin:      { shape: 'circle', r: 22, c: ['#e4c25a', '#a8862a'] },
    pencil:    { shape: 'rect', w: 210, h: 14, c: ['#f2b416', '#e8453c'] },
  };
  const LAYOUTS = [
    [],
    [['eraser', -260, -130, 0.4]],
    [['sharpener', 0, -190, 0], ['coin', -300, 60, 0]],
    [['pencil', -240, 0, 1.57]],
    [['eraser', -330, 150, 0], ['coin', -150, -160, 0]],
    [['pencil', 0, -150, 0.25], ['sharpener', -320, -40, 0.5]],
  ];
  /* কম্পিউটারের কঠিনতা: skill নিশানা, keeper গোলকিপারের গতি */
  const LEVELS = {
    easy:   { n: ['সহজ', 'Easy'], skill: 0.25, keeper: 0.0012 },
    medium: { n: ['মাঝারি', 'Medium'], skill: 0.55, keeper: 0.0018 },
    hard:   { n: ['কঠিন', 'Hard'], skill: 0.85, keeper: 0.0025 },
  };
  const TEAMS = [
    ['ক্লাস থ্রি টাইগার্স', 'Class 3 Tigers', '#f28c28'], ['ফাইভের ঈগল', 'Class 5 Eagles', '#7b5cff'], ['সেভেনের সিংহ', 'Class 7 Lions', '#e2b714'],
    ['টিফিন বক্স এফসি', 'Tiffin Box FC', '#2bb3a3'], ['লাস্ট বেঞ্চার্স', 'Last Benchers', '#8a8f98'], ['চক-ডাস্টার ইউনাইটেড', 'Chalk Duster United', '#e0e0e0'],
    ['পেন্সিল রকেটস', 'Pencil Rockets', '#e8453c'],
  ];
  const ROUNDS = [
    { n: ['কোয়ার্টার ফাইনাল', 'Quarter-final'], skill: 0.35, keeper: 0.0014 },
    { n: ['সেমি ফাইনাল', 'Semi-final'], skill: 0.6, keeper: 0.0019 },
    { n: ['ফাইনাল', 'Final'], skill: 0.82, keeper: 0.0024 },
  ];

  root.Data = { F, SKINS, DESKS, STADIUMS, ITEMS, LAYOUTS, LEVELS, TEAMS, ROUNDS };
})(this);
