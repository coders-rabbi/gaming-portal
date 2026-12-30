/* বান্দরবান এক্সপ্রেস — ধাপ, স্টপেজ, রং, হর্ন আর সব লেখা।
 * রাস্তার আকার আর উচ্চতা route.js-এ (tools/build-route.cjs দিয়ে তৈরি)। */
(function () {
  'use strict';

  // প্রতিটা ধাপ route.js-এর একই id-র রাস্তা ব্যবহার করে।
  // stops: s = ধাপের শুরু থেকে কত মিটার, board/leave = কতজন ওঠে/নামে।
  // sky: সময় আর আবহাওয়া। river: উপত্যকায় নদী (সাঙ্গু) দেখাবে কি না।
  const STAGES = [
    {
      id: 'town', name: ['বান্দরবান শহর ছেড়ে', 'Leaving Bandarban Town'],
      from: ['বান্দরবান বাসস্ট্যান্ড', 'Bandarban bus stand'], to: ['মিলনছড়ি', 'Milonchori'],
      board: 8, par: 250, sky: 'morning', river: true, town: true,
      stops: [{ s: 1100, name: ['পাহাড়ি পাড়ার মোড়', 'Hill village turn'], board: 3, leave: 1 }],
    },
    {
      id: 'falls', name: ['শৈলপ্রপাতের পথে', 'To Shoilo Propat Falls'],
      from: ['মিলনছড়ি', 'Milonchori'], to: ['সারণ পাড়ার দিকে', 'Towards Saron Para'],
      board: 7, par: 260, sky: 'morning',
      stops: [
        { s: 400, name: ['লাইমি পাড়া', 'Laimi Para'], board: 2, leave: 1 },
        { s: 1400, name: ['শৈলপ্রপাত', 'Shoilo Propat Falls'], board: 4, leave: 5, falls: true },
      ],
    },
    {
      id: 'murolong', name: ['মুরোলং পাড়ার পথে', 'To Murolong Para'],
      from: ['সাড়ে ১১ কিমি', 'Km 11.5'], to: ['মুরোলং পাড়া ছাড়িয়ে', 'Past Murolong'],
      board: 8, par: 250, sky: 'noon',
      stops: [{ s: 1200, name: ['মুরোলং পাড়া', 'Murolong Para'], board: 3, leave: 2 }],
    },
    {
      id: 'k16', name: ['পাহাড়ের শিরা ধরে', 'Along the Ridge'],
      from: ['সাড়ে ১৬ কিমি', 'Km 16.5'], to: ['সাড়ে ১৮ কিমি', 'Km 18.5'],
      board: 9, par: 250, sky: 'noon',
      stops: [{ s: 1000, name: ['পাহাড়ি মোড়', 'Hill turn'], board: 2, leave: 3 }],
    },
    {
      id: 'chimbuk', name: ['চিম্বুক পাহাড়ের পথে', 'Climbing to Chimbuk'],
      from: ['ওয়াই জংশনের পর', 'Past Y Junction'], to: ['চিম্বুকের রাস্তা', 'Chimbuk road'],
      board: 10, par: 250, sky: 'noon',
      stops: [{ s: 1200, name: ['চা দোকানের মোড়', 'Tea stall corner'], board: 2, leave: 3 }],
    },
    {
      id: 'k26', name: ['বনের ভেতর দিয়ে', 'Through the Forest'],
      from: ['সাড়ে ২৬ কিমি', 'Km 26.5'], to: ['সাড়ে ২৮ কিমি', 'Km 28.5'],
      board: 10, par: 250, sky: 'afternoon',
      stops: [{ s: 900, name: ['বাঁশ বাগান', 'Bamboo grove'], board: 2, leave: 2 }],
    },
    {
      id: 'teastall', name: ['পথের চা দোকান', 'The Roadside Tea Stall'],
      from: ['৩২ কিমি', 'Km 32'], to: ['৩৪ কিমি', 'Km 34'],
      board: 9, par: 250, sky: 'morning',
      stops: [{ s: 1600, name: ['চা দোকান', 'Tea stall'], board: 3, leave: 2 }],
    },
    {
      id: 'k36', name: ['মেঘের কাছাকাছি', 'Near the Clouds'],
      from: ['সাড়ে ৩৬ কিমি', 'Km 36.5'], to: ['সাড়ে ৩৮ কিমি', 'Km 38.5'],
      board: 11, par: 250, sky: 'cloud',
      stops: [{ s: 1100, name: ['উঁচু বাঁক', 'High bend'], board: 2, leave: 3 }],
    },
    {
      id: 'nilgiri', name: ['নীলগিরি — মেঘের রাজ্য', 'Nilgiri — Above the Clouds'],
      from: ['নীলগিরির পথে', 'Nilgiri road'], to: ['নীলগিরি', 'Nilgiri'],
      board: 12, par: 250, sky: 'cloud',
      stops: [{ s: 800, name: ['মারমা পাড়া', 'Marma village'], board: 2, leave: 2 }],
    },
    {
      id: 'k46', name: ['নীলগিরির পরের পাহাড়', 'Beyond the Peaks'],
      from: ['৪৬ কিমি', 'Km 46'], to: ['৪৮ কিমি', 'Km 48'],
      board: 10, par: 250, sky: 'cloud',
      stops: [{ s: 1000, name: ['পাহাড়ি ঢাল', 'Hill slope'], board: 2, leave: 3 }],
    },
    {
      id: 'descent', name: ['সাঙ্গুর দিকে খাড়া নামা', 'Steep Descent to Sangu'],
      from: ['নীলগিরি ছাড়িয়ে', 'Beyond Nilgiri'], to: ['উপত্যকা', 'The valley'],
      board: 12, par: 260, sky: 'afternoon',
      stops: [{ s: 1100, name: ['জুম ঘর', 'Jhum hut'], board: 1, leave: 3 }],
    },
    {
      id: 'k55', name: ['সাঙ্গুর কাছাকাছি', 'Near the Sangu'],
      from: ['৫৫ কিমি', 'Km 55'], to: ['৫৭ কিমি', 'Km 57'],
      board: 10, par: 250, sky: 'afternoon',
      stops: [{ s: 1000, name: ['উপত্যকার পাড়া', 'Valley village'], board: 3, leave: 3 }],
    },
    {
      id: 'k60', name: ['লম্বা চড়াই', 'The Long Climb'],
      from: ['সাড়ে ৬০ কিমি', 'Km 60.5'], to: ['সাড়ে ৬২ কিমি', 'Km 62.5'],
      board: 9, par: 250, sky: 'noon',
      stops: [{ s: 1100, name: ['জিরানোর জায়গা', 'Rest spot'], board: 2, leave: 2 }],
    },
    {
      id: 'k65', name: ['থানচির আগের বাঁক', 'Bends before Thanchi'],
      from: ['সাড়ে ৬৫ কিমি', 'Km 65.5'], to: ['সাড়ে ৬৭ কিমি', 'Km 67.5'],
      board: 10, par: 250, sky: 'evening',
      stops: [{ s: 1000, name: ['শেষ পাড়া', 'Last village'], board: 2, leave: 3 }],
    },
    {
      id: 'thanchi', name: ['থানচি — সাঙ্গুর তীরে', 'Thanchi by the Sangu'],
      from: ['থানচির পথে', 'Thanchi road'], to: ['থানচি বাজার', 'Thanchi Bazar'],
      board: 10, par: 245, sky: 'evening', river: true,
      stops: [{ s: 1000, name: ['পাহাড়ি স্কুল', 'Hill school'], board: 2, leave: 4 }],
    },
  ];

  // আকাশ: [উপরে, দিগন্তে, কুয়াশার রং, কুয়াশা দূরত্ব, সূর্যের উচ্চতা(°), সূর্যের দিক(°), আলো]
  const SKIES = {
    morning: { top: 0x5b9bd8, hor: 0xd9e8ef, fog: 0xc9dbe0, near: 120, far: 1400, sunEl: 22, sunAz: 110, sun: 0xfff0d8, sunI: 2.4, hemi: 1.1, mist: 0.6 },
    noon: { top: 0x3f86d6, hor: 0xcfe3f2, fog: 0xc6dbea, near: 200, far: 1800, sunEl: 62, sunAz: 160, sun: 0xffffff, sunI: 2.7, hemi: 1.2, mist: 0.15 },
    cloud: { top: 0xa9c0d4, hor: 0xeef2f4, fog: 0xe4eaed, near: 12, far: 330, sunEl: 40, sunAz: 140, sun: 0xfff6e8, sunI: 1.6, hemi: 1.35, mist: 1 },
    afternoon: { top: 0x4c8ed6, hor: 0xe4e2d0, fog: 0xd6d7c6, near: 160, far: 1600, sunEl: 34, sunAz: 235, sun: 0xffe7c4, sunI: 2.5, hemi: 1.1, mist: 0.35 },
    evening: { top: 0x3a5d9a, hor: 0xf3b37a, fog: 0xd9a986, near: 120, far: 1300, sunEl: 9, sunAz: 255, sun: 0xffb46a, sunI: 2.3, hemi: 0.85, mist: 0.5 },
  };

  // চান্দের গাড়ির রং: body, trim (দাগ), roof
  const PAINTS = [
    { id: 'yellow', name: ['চান্দের হলুদ', 'Chander yellow'], cost: 0, body: 0xf5ba0a, trim: 0x1a1a1a, roof: 0x111214 },
    { id: 'green', name: ['পাহাড়ি সবুজ', 'Hill green'], cost: 0, body: 0x2f7d4a, trim: 0xf2d24b, roof: 0x24323a },
    { id: 'blue', name: ['আকাশি নীল', 'Sky blue'], cost: 0, body: 0x2f6fb5, trim: 0xffffff, roof: 0x22303a },
    { id: 'red', name: ['লাল টুকটুকে', 'Bright red'], cost: 0, body: 0xc23a2e, trim: 0xf6e7c4, roof: 0x2a2a2a },
    { id: 'orange', name: ['হলুদ-কমলা', 'Yellow-orange'], cost: 700, body: 0xee9a21, trim: 0xd9502a, roof: 0x2c2c2c },
    { id: 'white', name: ['পুরোনো সাদা', 'Old white'], cost: 900, body: 0xe7e3d6, trim: 0x2f6fb5, roof: 0x3a3a3a },
    { id: 'art', name: ['রঙিন নকশা', 'Painted art'], cost: 1400, body: 0x1f8e8a, trim: 0xff5b8a, roof: 0x3b2557, art: true },
  ];

  const HORNS = [
    { id: 'pip', name: ['পিপ পিপ', 'Pip pip'], cost: 0, notes: [[480, 0.16], [0, 0.06], [480, 0.2]] },
    { id: 'two', name: ['দুই সুর', 'Two tone'], cost: 300, notes: [[420, 0.22], [530, 0.32]] },
    { id: 'tune', name: ['গানের হর্ন', 'Music horn'], cost: 650, notes: [[523, 0.12], [659, 0.12], [784, 0.12], [659, 0.12], [880, 0.3]] },
  ];

  const ROAD = { W: 5.2, SHOULDER: 1.4 }; // পাকা অংশ আর দুই পাশের মাটি (মিটার)

  const T = {
    title: ['বান্দরবান এক্সপ্রেস', 'Bandarban Express'],
    sub: ['চান্দের গাড়ি · আসল পাহাড়ি রাস্তা', 'Chander Gari · The real hill road'],
    tagline: ['বান্দরবান থেকে থানচি — আসল রাস্তা, আসল চড়াই-উতরাই। যাত্রী তোলো, সাবধানে চালাও, মেঘের উপর দিয়ে পৌঁছে দাও!', 'Bandarban to Thanchi on the real road with its real climbs. Pick up passengers, drive with care, and get them above the clouds!'],
    play: ['চালাও', 'Drive'], stages: ['ধাপ বেছে নাও', 'Choose a stage'], garage: ['গ্যারেজ', 'Garage'], how: ['কীভাবে চালাবে', 'How to drive'],
    sound: ['শব্দ', 'Sound'], on: ['চালু', 'on'], off: ['বন্ধ', 'off'], back: ['পেছনে', 'Back'], menu: ['মেনু', 'Menu'], resume: ['চালিয়ে যাও', 'Resume'],
    restart: ['আবার শুরু', 'Restart'], next: ['পরের ধাপ', 'Next stage'], retry: ['আবার চেষ্টা', 'Try again'], locked: ['বন্ধ', 'Locked'],
    km: ['কিমি', 'km'], kmh: ['কিমি/ঘ', 'km/h'], m: ['মি', 'm'], alt: ['উচ্চতা', 'Altitude'], gear: ['গিয়ার', 'Gear'], next_stop: ['পরের স্টপ', 'Next stop'], finish: ['গন্তব্য', 'Destination'],
    comfort: ['যাত্রীদের আরাম', 'Passenger comfort'], pax: ['যাত্রী', 'Passengers'], fare: ['ভাড়া', 'Fares'], taka: ['৳', '৳'], time: ['সময়', 'Time'],
    stop_here: ['থামো! যাত্রী উঠবে-নামবে', 'Stop! Passengers here'], boarding: ['যাত্রী ওঠানামা চলছে…', 'Passengers getting on and off…'], missed: ['স্টপেজ পার হয়ে গেলে! যাত্রীরা রাগ করেছে', 'You missed the stop! Passengers are upset'],
    go_on: ['চলো! পরের গন্তব্য', 'Off we go!'], brake_hot: ['ব্রেক গরম! নিচু গিয়ারে আস্তে নামো', 'Brakes overheating! Go slow in low gear'], keep_left: ['বাম দিক দিয়ে চালাও!', 'Keep to the left!'],
    crash: ['ধাক্কা!', 'Crash!'], hump: ['স্পিড ব্রেকার! আস্তে চালাও', 'Speed breaker! Slow down'], rail: ['দেয়ালে ঘষা লেগেছে!', 'Scraped the guard wall!'], fell: ['খাদের কিনারায়! গাড়ি টেনে তোলা হলো', 'Off the edge! Towed back to the road'], wall: ['পাহাড়ে ঘষা লেগেছে!', 'Scraped the hillside!'],
    horn_good: ['বাঁকের আগে হর্ন — দারুণ!', 'Horn before the blind bend — great!'], blind: ['সামনে অন্ধ বাঁক — হর্ন দাও', 'Blind bend ahead — sound the horn'],
    slow: ['ও মামা, আস্তে চালান!', 'Slow down, driver!'], scared: ['ভয় লাগছে!', 'Scary!'], happy: ['বাহ, কী সুন্দর দৃশ্য!', 'What a view!'],
    angry_leave: ['যাত্রীরা রেগে নেমে গেল!', 'The passengers got off angry!'],
    arrived: ['পৌঁছে গেছ!', 'You made it!'], failed: ['যাত্রা ব্যর্থ', 'Trip failed'],
    stars: ['তারা', 'Stars'], earned: ['আয়', 'Earned'], best: ['সেরা', 'Best'], coins: ['টাকা', 'Money'],
    paint: ['রং', 'Paint'], colour: ['🎨 গাড়ির রং বেছে নাও', '🎨 Pick your jeep colour'], more_col: ['আরো রং গ্যারেজে', 'More colours in the garage'], horn: ['হর্ন', 'Horn'], buy: ['কেনো', 'Buy'], use: ['বেছে নাও', 'Use'], using: ['✓ বাছাই করা', '✓ In use'], need_more: ['টাকা কম', 'Not enough money'],
    view: ['দৃশ্য', 'View'], chase: ['পেছন থেকে', 'Chase'], cab: ['চালকের আসন', "Driver's seat"],
    credit: ['রাস্তা © OpenStreetMap contributors · উচ্চতা NASA SRTM', 'Road © OpenStreetMap contributors · Elevation NASA SRTM'],
    how_list: [
      ['▲ বা W = গ্যাস, ▼ বা S = ব্রেক (থেমে থাকলে পেছনে), ◀ ▶ বা A D = স্টিয়ারিং। ফোনে স্ক্রিনের বোতাম।', '▲ or W = gas, ▼ or S = brake (reverse when stopped), ◀ ▶ or A D = steer. On phones use the screen buttons.'],
      ['বাংলাদেশে গাড়ি চলে রাস্তার বাম দিকে। উল্টো দিক থেকে ট্রাক, জিপ আর মোটরসাইকেল আসবে।', 'In Bangladesh we drive on the left. Trucks, jeeps and motorbikes come the other way.'],
      ['H বা স্পেস = হর্ন। পাহাড়ি অন্ধ বাঁকের আগে হর্ন দিলে বোনাস।', 'H or Space = horn. Honk before blind hill bends for a bonus.'],
      ['হলুদ স্টপেজে থামো — যাত্রী উঠবে-নামবে, ভাড়া পাবে।', 'Stop at the yellow stops to pick up and drop passengers and earn fares.'],
      ['জোরে ব্রেক, জোরে বাঁক বা ধাক্কায় যাত্রীদের আরাম কমে। আরাম শেষ হলে যাত্রীরা নেমে যায়।', 'Hard braking, fast bends and crashes lower passenger comfort. If it runs out, they get off.'],
      ['লম্বা উতরাইয়ে একটানা ব্রেক চাপলে ব্রেক গরম হয়ে কাজ কমে যায়। আস্তে, নিচু গিয়ারে নামো।', 'Holding the brake on long descents overheats it. Go down slowly in low gear.'],
      ['C = দৃশ্য বদল (পেছন থেকে / চালকের আসন)।', 'C = change view (chase / driver seat).'],
    ],
  };

  window.BX = { STAGES, SKIES, PAINTS, HORNS, ROAD, T };
})();
