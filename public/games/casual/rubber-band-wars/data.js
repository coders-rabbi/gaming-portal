/* রাবার ব্যান্ড যুদ্ধ — জায়গা, জিনিসপত্র, লেভেল, দোকান আর অর্জন */
(function (root) {
  'use strict';

  /* খেলার জায়গা। edge: 'fall' = কিনারা দিয়ে পড়ে যায়, 'wall' = দেয়ালে লেগে ফেরে; mu = ঘর্ষণ */
  const PLACES = {
    desk:  { n: ['স্কুলের বেঞ্চ', 'School desk'],       w: 900, h: 560, mu: 1,    edge: 'fall', look: 'wood' },
    floor: { n: ['ক্লাসরুমের মেঝে', 'Classroom floor'], w: 960, h: 600, mu: 0.86, edge: 'wall', look: 'tiles' },
    yard:  { n: ['স্কুলের উঠোন', 'School courtyard'],   w: 980, h: 620, mu: 1.12, edge: 'wall', look: 'yard' },
  };

  /* টেবিলে রাখা জিনিস: rect = w×d আয়তক্ষেত্র, circle = r ব্যাসার্ধ; h = উচ্চতা (দেখার জন্য) */
  const THINGS = {
    eraser:    { shape: 'rect', w: 74, d: 34, h: 18, c: ['#f7a1b5', '#d9687f'] },
    sharpener: { shape: 'rect', w: 38, d: 28, h: 20, c: ['#c8d3dc', '#7f8e9b'] },
    box:       { shape: 'rect', w: 230, d: 64, h: 26, c: ['#3c8dde', '#1f5a9c'] },
    book:      { shape: 'rect', w: 170, d: 124, h: 22, c: ['#f2c14e', '#b8862a'] },
    ink:       { shape: 'circle', r: 30, h: 42, c: ['#2b3f8f', '#18245a'] },
    chalk:     { shape: 'rect', w: 84, d: 52, h: 30, c: ['#fff7e0', '#d7c9a0'] },
    bag:       { shape: 'rect', w: 190, d: 120, h: 52, c: ['#e2533f', '#a5321f'] },
    leg:       { shape: 'circle', r: 15, h: 90, c: ['#9aa5ad', '#5c666e'] },
    tiffin:    { shape: 'circle', r: 40, h: 34, c: ['#d6dde3', '#8c99a3'] },
    pebble:    { shape: 'circle', r: 18, h: 12, c: ['#b8b1a6', '#7d756a'] },
    brick:     { shape: 'rect', w: 92, d: 44, h: 30, c: ['#c9623f', '#8a3b22'] },
    ball:      { shape: 'circle', r: 22, h: 44, c: ['#d8352a', '#8d1d16'] },
  };
  /* পানি বেশি পিছলায়, কাদা আটকে ধরে */
  const PATCHES = { water: { mu: 0.32 }, mud: { mu: 2.4 } };

  /* লেভেল: [জায়গা, প্রতিপক্ষ (প্রত্যেকের কয়টা রাবার), দক্ষতা 0..1, জিনিস [নাম, u, v, কোণ°], দাগ [ধরন, u, v, rx, ry]]
     u, v মাঝখান থেকে -1..1 */
  const L = (place, foes, skill, things, patches, mine) => ({ place, foes, skill, things: things || [], patches: patches || [], mine: mine || 3 });
  const LEVELS = [
    L('desk', [1], 0.08),
    L('desk', [2], 0.15, [['eraser', 0, 0, 20]]),
    L('desk', [2], 0.25, [['box', 0, -0.45, 4], ['sharpener', 0.15, 0.45, 0]]),
    L('desk', [1, 1], 0.3, [['ink', 0, 0, 0]]),
    L('desk', [2], 0.45, [['eraser', -0.25, 0, 70], ['eraser', 0.25, 0, -70]], [['water', 0, 0.35, 120, 70]]),
    L('floor', [2], 0.3, [['bag', 0, 0, 0]]),
    L('floor', [1, 2], 0.35, [['leg', -0.35, -0.4, 0], ['leg', 0.35, -0.4, 0], ['leg', -0.35, 0.4, 0], ['leg', 0.35, 0.4, 0]]),
    L('floor', [3], 0.5, [['chalk', 0, -0.2, 15], ['tiffin', 0.1, 0.45, 0]], [['water', -0.1, 0.05, 150, 80]]),
    L('floor', [1, 1, 1], 0.4, [['bag', 0, -0.55, 0], ['leg', -0.2, 0.2, 0], ['leg', 0.2, 0.2, 0]]),
    L('floor', [2, 2], 0.55, [['chalk', -0.3, 0, 40], ['tiffin', 0.3, 0, 0], ['leg', 0, -0.5, 0], ['leg', 0, 0.5, 0]], [['water', 0, 0, 110, 70]], 4),
    L('yard', [2], 0.45, [['pebble', -0.2, -0.3, 0], ['pebble', 0.15, 0.25, 0], ['pebble', 0.3, -0.1, 0]], [['water', 0, 0, 160, 90]]),
    L('yard', [2, 1], 0.5, [['brick', 0, -0.35, 0], ['brick', 0, 0.35, 0]], [['mud', -0.3, 0, 110, 90], ['mud', 0.3, 0, 110, 90]]),
    L('yard', [3], 0.65, [['ball', 0, 0, 0]], [['water', -0.35, -0.3, 120, 70], ['water', 0.35, 0.3, 120, 70]]),
    L('yard', [2, 2, 1], 0.55, [['brick', -0.3, -0.3, 30], ['brick', 0.3, 0.3, 30], ['pebble', 0, 0, 0], ['ball', 0.45, -0.45, 0]], [['mud', 0, -0.5, 140, 60], ['water', 0, 0.5, 140, 60]], 4),
    L('yard', [3, 3, 3], 0.72, [['brick', 0, -0.25, 0], ['brick', 0, 0.25, 0], ['pebble', -0.45, 0, 0], ['pebble', 0.45, 0, 0]], [['water', 0, 0, 120, 60], ['mud', -0.6, 0.55, 90, 60], ['mud', 0.6, -0.55, 90, 60]], 5),
  ];

  /* রাবারের সাজ। paint(t, now) রিংয়ের t (0..1) জায়গায় কোন রং; glow = আলো ছড়ায় */
  const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
  const SKINS = {
    red:    { n: ['লাল', 'Red'],               price: 0,   paint: () => '#e8453c' },
    blue:   { n: ['নীল', 'Blue'],              price: 0,   paint: () => '#2f7de1' },
    green:  { n: ['সবুজ', 'Green'],            price: 0,   paint: () => '#2eb35a' },
    yellow: { n: ['হলুদ', 'Yellow'],           price: 0,   paint: () => '#f2b416' },
    candy:  { n: ['ক্যান্ডি ডোরা', 'Candy stripe'], price: 40,  paint: (t) => (Math.floor(t * 16) % 2 ? '#ffffff' : '#ff3f7f') },
    melon:  { n: ['তরমুজ', 'Watermelon'],      price: 50,  paint: (t) => (Math.floor(t * 24) % 6 === 0 ? '#1d1d1d' : Math.floor(t * 8) % 2 ? '#3fae49' : '#ff5c6c') },
    neon:   { n: ['নিয়ন', 'Neon glow'],        price: 60,  glow: '#39ff14', paint: () => '#7dff5a' },
    pixel:  { n: ['রেট্রো পিক্সেল', 'Retro pixel'], price: 70, pixel: true, paint: (t) => ['#ff004d', '#ffa300', '#ffec27', '#00e436', '#29adff', '#83769c'][Math.floor(t * 12) % 6] },
    rainbow:{ n: ['রংধনু', 'Rainbow'],         price: 90,  paint: (t, now) => hsl((t * 360 + now * 0.06) % 360, 90, 58) },
    gold:   { n: ['সোনালি', 'Gold'],            price: 150, glow: '#ffd36a', paint: (t, now) => hsl(44, 90, 50 + 18 * Math.sin(t * 12.6 + now * 0.004)) },
    galaxy: { n: ['গ্যালাক্সি', 'Galaxy'],      price: 200, glow: '#9b6bff', paint: (t, now) => (Math.sin(t * 90 + now * 0.01) > 0.93 ? '#ffffff' : hsl(255 + 40 * Math.sin(t * 6.3), 70, 32)) },
  };
  /* টোকার পরে পেছনে কী থাকে */
  const TRAILS = {
    none:    { n: ['কিছু না', 'None'],          price: 0 },
    chalk:   { n: ['চকের গুঁড়ো', 'Chalk dust'], price: 30 },
    bubbles: { n: ['বুদবুদ', 'Bubbles'],        price: 50 },
    stars:   { n: ['তারা', 'Sparkles'],          price: 60 },
    pixels:  { n: ['পিক্সেল', 'Pixel trail'],    price: 80 },
    fire:    { n: ['আগুন', 'Fire'],             price: 120 },
  };
  /* মজার শব্দের ধরন */
  const SOUNDS = {
    twang: { n: ['টং টং (আসল)', 'Twang (classic)'], price: 0 },
    quack: { n: ['হাঁসের প্যাঁক', 'Duck quack'],     price: 40 },
    boing: { n: ['কার্টুন বোয়িং', 'Cartoon boing'],  price: 40 },
    chip:  { n: ['৮-বিট গেম', '8-bit arcade'],      price: 60 },
  };
  /* একবার ব্যবহারের জিনিস */
  const ITEMS = {
    glasses: { n: ['নিশানা চশমা', 'Aim glasses'], d: ['এক টোকায় রাবার কোথায় যাবে পুরো পথ দেখায়', 'Shows the whole path of one flick'], price: 12, icon: '👓' },
    spare:   { n: ['বাড়তি রাবার', 'Spare band'], d: ['লেভেলে খেলার সময় তোমার স্তূপে একটা রাবার যোগ করে', 'Adds one band to your pile during a level'], price: 20, icon: '➕' },
  };

  /* অর্জন */
  const ACH = [
    ['firstCap', '🎯', ['প্রথম শিকার', 'First catch'], ['অন্যের রাবারের উপর নিজেরটা ফেলো', 'Land your band on top of another band']],
    ['double', '✌️', ['ডাবল!', 'Double up'], ['এক টোকায় ২টা রাবার জেতো', 'Win 2 bands with one flick']],
    ['bank', '🧱', ['ঠুকে মারা', 'Bank shot'], ['কিছুতে ধাক্কা খেয়ে তারপর রাবার জেতো', 'Bounce off something, then win a band']],
    ['long', '🚀', ['লম্বা টোকা', 'Long shot'], ['অনেক দূর থেকে এক টোকায় রাবার জেতো', 'Win a band from far, far away']],
    ['splash', '💦', ['ছলাৎ!', 'Splash!'], ['পানির উপর দিয়ে রাবার পিছলে নাও', 'Slide your band across a puddle']],
    ['firstWin', '🏅', ['প্রথম জয়', 'First win'], ['একটা লেভেল জেতো', 'Win a level']],
    ['perfect', '⭐', ['নিখুঁত', 'Perfect'], ['৩ তারা নিয়ে লেভেল জেতো', 'Win a level with 3 stars']],
    ['untouched', '🛡️', ['অক্ষত', 'Untouchable'], ['একটা রাবারও না হারিয়ে লেভেল জেতো', 'Win a level without losing a band']],
    ['desk', '🪑', ['বেঞ্চের রাজা', 'Desk king'], ['বেঞ্চের সব লেভেল জেতো', 'Clear every desk level']],
    ['floor', '🏫', ['ক্লাসরুম চ্যাম্পিয়ন', 'Classroom champ'], ['মেঝের সব লেভেল জেতো', 'Clear every floor level']],
    ['yard', '🌳', ['উঠোনের হিরো', 'Courtyard hero'], ['উঠোনের সব লেভেল জেতো', 'Clear every courtyard level']],
    ['collector', '🎒', ['সংগ্রাহক', 'Collector'], ['মোট ৫০টা রাবার জেতো', 'Win 50 bands in total']],
    ['piggy', '🐷', ['কয়েনের থলি', 'Piggy bank'], ['মোট ৩০০ কয়েন কামাও', 'Earn 300 coins in total']],
    ['shopper', '🛍️', ['নতুন সাজ', 'Fresh look'], ['দোকান থেকে কিছু কেনো', 'Buy something in the shop']],
    ['butter', '🧈', ['পিছলা আঙুল', 'Butterfingers'], ['নিজের রাবার ৫ বার বেঞ্চ থেকে ফেলো', 'Drop your own band off the desk 5 times']],
    ['party', '👨‍👩‍👧‍👦', ['ভরা বেঞ্চ', 'Full bench'], ['৪ জন মিলে একটা খেলা শেষ করো', 'Finish a 4-player game']],
  ];

  const api = { PLACES, THINGS, PATCHES, LEVELS, SKINS, TRAILS, SOUNDS, ITEMS, ACH };
  if (typeof module !== 'undefined') module.exports = api; else root.Data = api;
})(this);
