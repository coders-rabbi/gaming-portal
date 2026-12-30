/* Body Buddy — content: the three body pictures and every question.
   Each question: { t: 'tap' | 'pick', d: 1-3 difficulty, bn, en, ... }
   tap  -> { fig: 'face' | 'body' | 'xray', part }
   pick -> { opts: [{ id, e, bn, en }], ans, bins? } */
(function () {
  'use strict';

  var SKIN = '#e8a970', SKIN2 = '#d38f58', HAIR = '#2b1b12';

  /* ------------------------------------------------------------ pictures */
  var FIG = {};

  FIG.face =
    '<svg viewBox="0 0 300 330" class="fig" aria-label="face">' +
    '<defs><clipPath id="mclip"><path d="M104 238 Q150 320 196 238 Q150 250 104 238 Z"/></clipPath></defs>' +
    '<g data-part="ear"><ellipse cx="38" cy="186" rx="22" ry="31" fill="' + SKIN2 + '"/><ellipse cx="36" cy="186" rx="10" ry="17" fill="#bd7b45"/></g>' +
    '<g data-part="ear"><ellipse cx="262" cy="186" rx="22" ry="31" fill="' + SKIN2 + '"/><ellipse cx="264" cy="186" rx="10" ry="17" fill="#bd7b45"/></g>' +
    '<ellipse cx="150" cy="182" rx="105" ry="120" fill="' + SKIN + '"/>' +
    '<path data-part="hair" fill="' + HAIR + '" d="M44 170 C34 70 96 34 150 34 C206 34 268 70 256 170 C246 128 224 104 196 98 C172 114 122 116 98 100 C76 110 56 132 44 170 Z"/>' +
    '<g data-part="cheek"><circle cx="86" cy="218" r="19" fill="#f28b82" opacity=".6"/><circle class="hit" cx="86" cy="218" r="25" fill="transparent"/></g>' +
    '<g data-part="cheek"><circle cx="214" cy="218" r="19" fill="#f28b82" opacity=".6"/><circle class="hit" cx="214" cy="218" r="25" fill="transparent"/></g>' +
    '<g data-part="eyebrow"><path d="M86 143 Q110 127 134 140" fill="none" stroke="' + HAIR + '" stroke-width="8" stroke-linecap="round"/><ellipse class="hit" cx="110" cy="138" rx="28" ry="11" fill="transparent"/></g>' +
    '<g data-part="eyebrow"><path d="M166 140 Q190 127 214 143" fill="none" stroke="' + HAIR + '" stroke-width="8" stroke-linecap="round"/><ellipse class="hit" cx="190" cy="138" rx="28" ry="11" fill="transparent"/></g>' +
    '<g data-part="eye"><ellipse cx="110" cy="170" rx="21" ry="22" fill="#fff" stroke="#5b3a24" stroke-width="2"/><circle cx="112" cy="172" r="12" fill="#5a3418"/><circle cx="112" cy="172" r="6" fill="#111"/><circle cx="116" cy="167" r="3.5" fill="#fff"/></g>' +
    '<g data-part="eye"><ellipse cx="190" cy="170" rx="21" ry="22" fill="#fff" stroke="#5b3a24" stroke-width="2"/><circle cx="188" cy="172" r="12" fill="#5a3418"/><circle cx="188" cy="172" r="6" fill="#111"/><circle cx="192" cy="167" r="3.5" fill="#fff"/></g>' +
    '<g data-part="nose"><path d="M150 180 Q140 206 134 214 Q150 226 166 214 Q160 206 150 180 Z" fill="' + SKIN2 + '"/><circle cx="143" cy="216" r="3" fill="#a5643a"/><circle cx="157" cy="216" r="3" fill="#a5643a"/><ellipse class="hit" cx="150" cy="206" rx="21" ry="24" fill="transparent"/></g>' +
    '<g data-part="mouth"><path d="M104 238 Q150 320 196 238 Q150 250 104 238 Z" fill="#7a1f2b" stroke="#c0414b" stroke-width="7" stroke-linejoin="round"/></g>' +
    '<g clip-path="url(#mclip)">' +
    '<path data-part="teeth" data-in="mouth" d="M100 236 Q150 252 200 236 L196 258 Q150 270 104 258 Z" fill="#fff"/>' +
    '<ellipse data-part="tongue" data-in="mouth" cx="150" cy="276" rx="28" ry="12" fill="#f06b7d"/>' +
    '</g>' +
    '<ellipse class="hit" data-part="forehead" cx="150" cy="118" rx="52" ry="15" fill="transparent"/>' +
    '<ellipse class="hit" data-part="ear" cx="36" cy="188" rx="24" ry="32" fill="transparent"/><ellipse class="hit" data-part="ear" cx="264" cy="188" rx="24" ry="32" fill="transparent"/>' +
    '<g data-part="chin"><path d="M134 294 Q150 300 166 294" fill="none" stroke="' + SKIN2 + '" stroke-width="4" stroke-linecap="round"/><ellipse class="hit" cx="150" cy="292" rx="36" ry="10" fill="transparent"/></g>' +
    '</svg>';

  FIG.body =
    '<svg viewBox="0 0 240 450" class="fig" aria-label="body">' +
    // legs + feet
    '<g data-part="leg" fill="none" stroke="' + SKIN + '" stroke-width="24" stroke-linecap="round"><path d="M104 290 L100 350 L98 402"/><path d="M136 290 L140 350 L142 402"/></g>' +
    '<g data-part="knee" data-in="leg"><circle cx="100" cy="350" r="9" fill="' + SKIN2 + '"/><circle cx="140" cy="350" r="9" fill="' + SKIN2 + '"/><circle class="hit" cx="100" cy="350" r="16" fill="transparent"/><circle class="hit" cx="140" cy="350" r="16" fill="transparent"/></g>' +
    '<g data-part="foot"><path d="M76 420 Q76 400 98 402 Q112 404 110 420 Z" fill="#ef4444"/><path d="M164 420 Q164 400 142 402 Q128 404 130 420 Z" fill="#ef4444"/><rect x="74" y="418" width="38" height="6" rx="3" fill="#fff"/><rect x="128" y="418" width="38" height="6" rx="3" fill="#fff"/><ellipse class="hit" cx="94" cy="414" rx="24" ry="14" fill="transparent"/><ellipse class="hit" cx="146" cy="414" rx="24" ry="14" fill="transparent"/></g>' +
    // shorts
    '<path d="M84 236 L156 236 L162 300 L126 300 L120 272 L114 300 L78 300 Z" fill="#2563eb"/>' +
    // arms + hands
    '<g data-part="arm" fill="none" stroke="' + SKIN + '" stroke-width="20" stroke-linecap="round"><path d="M86 130 L60 190 L46 246"/><path d="M154 130 L180 190 L194 246"/></g>' +
    '<g data-part="hand"><circle cx="44" cy="260" r="15" fill="' + SKIN + '"/><circle cx="196" cy="260" r="15" fill="' + SKIN + '"/><path d="M33 268 L30 280 M40 273 L39 285 M48 273 L49 285 M55 268 L58 279 M207 268 L210 280 M200 273 L201 285 M192 273 L191 285 M185 268 L182 279" stroke="' + SKIN + '" stroke-width="6" stroke-linecap="round"/><circle class="hit" cx="44" cy="266" r="20" fill="transparent"/><circle class="hit" cx="196" cy="266" r="20" fill="transparent"/></g>' +
    '<g data-part="elbow" data-in="arm"><circle cx="60" cy="190" r="7" fill="' + SKIN2 + '"/><circle cx="180" cy="190" r="7" fill="' + SKIN2 + '"/><circle class="hit" cx="60" cy="190" r="15" fill="transparent"/><circle class="hit" cx="180" cy="190" r="15" fill="transparent"/></g>' +
    // neck + shirt
    '<rect data-part="neck" x="108" y="98" width="24" height="24" rx="6" fill="' + SKIN2 + '"/>' +
    '<path d="M84 118 Q120 110 156 118 L172 146 L156 154 L158 242 L82 242 L84 154 L68 146 Z" fill="#facc15"/>' +
    '<path d="M108 117 Q120 132 132 117" fill="none" stroke="#eab308" stroke-width="4"/>' +
    '<text x="120" y="200" text-anchor="middle" font-size="26" pointer-events="none">⭐</text>' +
    '<ellipse class="hit" data-part="chest" cx="120" cy="156" rx="32" ry="24" fill="transparent"/>' +
    '<ellipse class="hit" data-part="tummy" cx="120" cy="212" rx="34" ry="26" fill="transparent"/>' +
    '<rect class="hit" data-part="neck" x="100" y="96" width="40" height="22" fill="transparent"/>' +
    '<g data-part="shoulder"><circle class="hit" cx="84" cy="124" r="15" fill="transparent"/><circle class="hit" cx="156" cy="124" r="15" fill="transparent"/></g>' +
    // head
    '<g data-part="head"><circle cx="120" cy="62" r="40" fill="' + SKIN + '"/>' +
    '<path d="M80 60 C78 22 162 22 160 60 C150 40 132 36 120 44 C108 36 90 40 80 60 Z" fill="' + HAIR + '"/>' +
    '<circle cx="106" cy="66" r="5" fill="#2b1b12"/><circle cx="134" cy="66" r="5" fill="#2b1b12"/>' +
    '<path d="M106 82 Q120 94 134 82" fill="none" stroke="#7a1f2b" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="98" cy="78" r="6" fill="#f28b82" opacity=".5"/><circle cx="142" cy="78" r="6" fill="#f28b82" opacity=".5"/></g>' +
    '</svg>';

  FIG.xray =
    '<svg viewBox="0 0 240 450" class="fig xray" aria-label="inside the body">' +
    // silhouette
    '<g fill="none" stroke="#1e3a8a" stroke-linecap="round" opacity=".95"><path d="M86 130 L60 190 L46 250" stroke-width="20"/><path d="M154 130 L180 190 L194 250" stroke-width="20"/><path d="M104 300 L100 350 L98 410" stroke-width="24"/><path d="M136 300 L140 350 L142 410" stroke-width="24"/></g>' +
    '<circle cx="120" cy="62" r="40" fill="#1e3a8a" stroke="#60a5fa" stroke-width="2"/>' +
    '<rect x="106" y="98" width="28" height="26" rx="6" fill="#1e3a8a"/>' +
    '<path d="M84 118 Q120 110 156 118 L162 304 L78 304 Z" fill="#1e3a8a" stroke="#60a5fa" stroke-width="2"/>' +
    // bones
    '<g data-part="bones"><g fill="none" stroke="#e0f2fe" stroke-width="5" stroke-linecap="round"><path d="M86 132 L60 190 L47 246"/><path d="M154 132 L180 190 L193 246"/><path d="M104 304 L100 350 L98 404"/><path d="M136 304 L140 350 L142 404"/><path d="M90 290 Q120 312 150 290"/></g>' +
    '<g fill="none" stroke="transparent" stroke-width="20" stroke-linecap="round" class="hit"><path d="M86 132 L60 190 L47 246"/><path d="M154 132 L180 190 L193 246"/><path d="M104 304 L100 350 L98 404"/><path d="M136 304 L140 350 L142 404"/></g>' +
    '<g fill="#e0f2fe"><circle cx="60" cy="190" r="5"/><circle cx="180" cy="190" r="5"/><circle cx="100" cy="350" r="6"/><circle cx="140" cy="350" r="6"/></g></g>' +
    // brain
    '<g data-part="brain"><ellipse cx="120" cy="56" rx="31" ry="25" fill="#f0abfc"/><path d="M98 50 Q106 40 114 50 Q122 38 130 50 Q138 42 144 54 M100 64 Q110 56 118 66 Q126 56 136 66" fill="none" stroke="#c026d3" stroke-width="3" stroke-linecap="round"/></g>' +
    // windpipe
    '<g data-part="trachea"><rect x="115" y="94" width="10" height="40" rx="4" fill="#a5f3fc"/><path d="M115 104 H125 M115 112 H125 M115 120 H125" stroke="#0891b2" stroke-width="2"/><rect class="hit" x="106" y="94" width="28" height="34" fill="transparent"/></g>' +
    // lungs
    '<g data-part="lungs"><path d="M114 132 Q86 126 84 160 Q82 190 102 192 Q116 192 116 170 Z" fill="#fda4af"/><path d="M126 132 Q156 126 157 160 Q158 190 140 192 Q126 192 126 170 Z" fill="#fda4af"/><path d="M120 130 L104 150 M120 130 L138 150" stroke="#fb7185" stroke-width="3"/></g>' +
    // heart
    '<g data-part="heart"><path d="M126 186 C106 172 106 154 117 154 C123 154 126 158 126 162 C126 158 129 154 135 154 C146 154 146 172 126 186 Z" fill="#ef4444" stroke="#991b1b" stroke-width="2"/><circle class="hit" cx="126" cy="168" r="15" fill="transparent"/></g>' +
    // liver
    '<g data-part="liver"><path d="M80 204 Q84 192 110 194 Q130 196 128 206 Q118 222 92 220 Q80 218 80 204 Z" fill="#b45309"/></g>' +
    // stomach
    '<g data-part="stomach"><path d="M140 196 Q158 196 156 214 Q152 230 134 226 Q124 222 130 214 Q138 210 136 202 Z" fill="#fb923c" stroke="#c2410c" stroke-width="2"/><circle class="hit" cx="142" cy="212" r="15" fill="transparent"/></g>' +
    // intestines
    '<g data-part="intestines"><ellipse cx="120" cy="266" rx="26" ry="22" fill="#fcd34d"/><path d="M100 256 Q110 248 120 256 Q130 264 140 256 M100 268 Q110 260 120 268 Q130 276 140 268 M102 280 Q112 272 122 280 Q130 286 138 280" fill="none" stroke="#d97706" stroke-width="3" stroke-linecap="round"/></g>' +
    // kidneys
    '<g data-part="kidneys"><path d="M92 228 Q82 230 84 242 Q86 254 96 252 Q92 240 98 236 Q98 228 92 228 Z" fill="#8b5cf6"/><path d="M148 228 Q158 230 156 242 Q154 254 144 252 Q148 240 142 236 Q142 228 148 228 Z" fill="#8b5cf6"/><ellipse class="hit" cx="91" cy="240" rx="11" ry="15" fill="transparent"/><ellipse class="hit" cx="149" cy="240" rx="11" ry="15" fill="transparent"/></g>' +
    '</svg>';

  /* --------------------------------------------------------- part names */
  // name: what the part is called (shown when tapped), fact: shown after a correct answer
  var PARTS = {
    // face
    eye: { bn: 'চোখ', en: 'Eyes', fact: ['আমরা দিনে প্রায় ১৫,০০০ বার চোখের পলক ফেলি!', 'We blink about 15,000 times a day!'] },
    ear: { bn: 'কান', en: 'Ears', fact: ['কান শুধু শোনে না, শরীরের ভারসাম্যও রাখে।', 'Your ears also help you keep your balance.'] },
    nose: { bn: 'নাক', en: 'Nose', fact: ['নাকের ভেতরের ছোট লোম ধুলো আটকে দেয়।', 'Tiny hairs inside your nose trap dust.'] },
    mouth: { bn: 'মুখ (হাঁ)', en: 'Mouth', fact: ['মুখের লালা খাবার নরম করে, হজম এখান থেকেই শুরু।', 'Saliva softens food — digestion starts in your mouth.'] },
    hair: { bn: 'চুল', en: 'Hair', fact: ['চুল মাসে প্রায় ১ সেন্টিমিটার বাড়ে।', 'Hair grows about 1 cm every month.'] },
    eyebrow: { bn: 'ভ্রু', en: 'Eyebrows', fact: ['ভ্রু কপালের ঘাম চোখে ঢুকতে দেয় না।', 'Eyebrows keep sweat out of your eyes.'] },
    teeth: { bn: 'দাঁত', en: 'Teeth', fact: ['ছোটদের ২০টি দুধদাঁত, বড়দের ৩২টি দাঁত।', 'Kids have 20 milk teeth; adults have 32 teeth.'] },
    tongue: { bn: 'জিভ', en: 'Tongue', fact: ['জিভে হাজারো স্বাদকোরক আছে।', 'Your tongue has thousands of taste buds.'] },
    cheek: { bn: 'গাল', en: 'Cheeks' },
    forehead: { bn: 'কপাল', en: 'Forehead' },
    chin: { bn: 'থুতনি', en: 'Chin' },
    // body
    head: { bn: 'মাথা', en: 'Head', fact: ['মাথার খুলি হেলমেটের মতো মস্তিষ্ককে রক্ষা করে।', 'Your skull protects your brain like a helmet.'] },
    neck: { bn: 'গলা', en: 'Neck', fact: ['মানুষ আর জিরাফ — দুজনেরই গলায় ৭টি হাড়!', 'People and giraffes both have 7 neck bones!'] },
    shoulder: { bn: 'কাঁধ', en: 'Shoulder', fact: ['কাঁধ সবচেয়ে বেশি দিকে ঘোরানো যায় এমন জোড়া।', 'Your shoulder moves in more directions than any other joint.'] },
    chest: { bn: 'বুক', en: 'Chest', fact: ['বুকের পাঁজর হৃৎপিণ্ড আর ফুসফুসকে রক্ষা করে।', 'Your ribs protect your heart and lungs.'] },
    tummy: { bn: 'পেট', en: 'Tummy', fact: ['খাবার হজম হয় পেটের ভেতরে।', 'Food is digested inside your tummy.'] },
    arm: { bn: 'বাহু', en: 'Arm' },
    elbow: { bn: 'কনুই', en: 'Elbow', fact: ['কনুই দরজার কব্জার মতো — শুধু ভাঁজ হয়।', 'Your elbow is a hinge joint, like a door.'] },
    hand: { bn: 'হাত', en: 'Hand', fact: ['একটা হাতেই ২৭টি হাড়!', 'Each hand has 27 bones!'] },
    leg: { bn: 'পা', en: 'Leg', fact: ['উরুর হাড় (ফিমার) শরীরের সবচেয়ে লম্বা হাড়।', 'Your thigh bone (femur) is the longest bone in your body.'] },
    knee: { bn: 'হাঁটু', en: 'Knee', fact: ['হাঁটু শরীরের সবচেয়ে বড় অস্থিসন্ধি।', 'The knee is the biggest joint in your body.'] },
    foot: { bn: 'পায়ের পাতা', en: 'Foot', fact: ['প্রতিটি পায়ের পাতায় ২৬টি হাড়।', 'Each foot has 26 bones.'] },
    // organs
    brain: { bn: 'মস্তিষ্ক', en: 'Brain', fact: ['মস্তিষ্ক ঘুমের মধ্যেও সারা শরীর চালায়।', 'Your brain runs your body, even while you sleep.'] },
    heart: { bn: 'হৃৎপিণ্ড', en: 'Heart', fact: ['হৃৎপিণ্ড দিনে প্রায় ১ লাখ বার স্পন্দিত হয়।', 'Your heart beats about 100,000 times a day.'] },
    lungs: { bn: 'ফুসফুস', en: 'Lungs', fact: ['হৃৎপিণ্ডের জায়গা ছাড়তে বাঁ ফুসফুস একটু ছোট।', 'Your left lung is a bit smaller to make room for your heart.'] },
    stomach: { bn: 'পাকস্থলী', en: 'Stomach', fact: ['পাকস্থলীর অ্যাসিড খাবার ভেঙে ফেলে।', 'Stomach acid breaks your food down.'] },
    bones: { bn: 'হাড়', en: 'Bones', fact: ['জন্মের সময় ~৩০০টি হাড়, বড় হলে জুড়ে হয় ২০৬টি।', 'Babies have about 300 bones; they join into 206 in adults.'] },
    liver: { bn: 'যকৃৎ (লিভার)', en: 'Liver', fact: ['যকৃৎ কেটে গেলেও নিজেকে আবার গড়ে তুলতে পারে!', 'Your liver can regrow itself!'] },
    intestines: { bn: 'অন্ত্র', en: 'Intestines', fact: ['ক্ষুদ্রান্ত্র প্রায় ৬–৭ মিটার লম্বা!', 'Your small intestine is about 6–7 metres long!'] },
    kidneys: { bn: 'বৃক্ক (কিডনি)', en: 'Kidneys', fact: ['দুটি কিডনি দিনে প্রায় ১৮০ লিটার রক্ত ছাঁকে।', 'Your kidneys filter about 180 litres of blood a day.'] },
    trachea: { bn: 'শ্বাসনালি', en: 'Windpipe', fact: ['শ্বাসনালি বাতাসকে ফুসফুসে পৌঁছে দেয়।', 'Your windpipe carries air down to your lungs.'] }
  };

  function tapQ(fig, part, d) {
    var p = PARTS[part];
    return { t: 'tap', fig: fig, part: part, d: d, bn: p.bn + ' কোথায়? চাপ দাও!', en: 'Tap the ' + p.en.toLowerCase(), word: p };
  }
  function fnQ(part, d, bn, en) {
    return { t: 'tap', fig: 'xray', part: part, d: d, bn: bn, en: en, word: PARTS[part] };
  }

  /* --------------------------------------------------------------- senses */
  var SENSES = [
    { id: 'see', e: '👀', bn: 'চোখ', en: 'Eyes' },
    { id: 'hear', e: '👂', bn: 'কান', en: 'Ears' },
    { id: 'smell', e: '👃', bn: 'নাক', en: 'Nose' },
    { id: 'taste', e: '👅', bn: 'জিভ', en: 'Tongue' },
    { id: 'touch', e: '✋', bn: 'ত্বক', en: 'Skin' }
  ];
  function senseQ(d, ans, bn, en, fact) {
    return { t: 'pick', d: d, bn: bn, en: en, opts: SENSES, ans: ans, n: 4, fact: fact };
  }
  function textQ(d, bn, en, opts, fact) {
    // opts[0] is the right answer; they get shuffled when shown
    var o = opts.map(function (x, i) { return { id: 'o' + i, e: x[0], bn: x[1], en: x[2] }; });
    return { t: 'pick', d: d, bn: bn, en: en, opts: o, ans: 'o0', fact: fact };
  }

  var HABIT_BINS = [{ id: 'good', e: '✅', bn: 'ভালো অভ্যাস', en: 'Good habit' }, { id: 'bad', e: '❌', bn: 'বাজে অভ্যাস', en: 'Bad habit' }];
  var FOOD_BINS = [{ id: 'good', e: '🥗', bn: 'রোজ খাই', en: 'Every day' }, { id: 'bad', e: '🍭', bn: 'মাঝে মাঝে', en: 'Sometimes' }];
  function sortQ(d, bins, ans, e, bn, en, fact) {
    return { t: 'pick', d: d, sort: true, item: { e: e, bn: bn, en: en }, bn: bins === FOOD_BINS ? 'এটা কতবার খাওয়া উচিত?' : 'এটা কোন অভ্যাস?', en: bins === FOOD_BINS ? 'How often should we eat this?' : 'Good habit or bad habit?', opts: bins, ans: ans, fact: fact };
  }

  /* --------------------------------------------------------------- worlds */
  var WORLDS = [
    {
      id: 'face', e: '😊', bn: 'আমার মুখ', en: 'My Face', age: '৫+', color: '#f472b6',
      pool: [
        tapQ('face', 'eye', 1), tapQ('face', 'ear', 1), tapQ('face', 'nose', 1), tapQ('face', 'mouth', 1), tapQ('face', 'hair', 1),
        tapQ('face', 'eyebrow', 2), tapQ('face', 'teeth', 2), tapQ('face', 'tongue', 2), tapQ('face', 'cheek', 2),
        tapQ('face', 'forehead', 3), tapQ('face', 'chin', 3)
      ]
    },
    {
      id: 'body', e: '🧍', bn: 'শরীরের অংশ', en: 'Body Parts', age: '৫+', color: '#fb923c',
      pool: [
        tapQ('body', 'head', 1), tapQ('body', 'hand', 1), tapQ('body', 'leg', 1), tapQ('body', 'foot', 1), tapQ('body', 'tummy', 1),
        tapQ('body', 'arm', 2), tapQ('body', 'neck', 2), tapQ('body', 'knee', 2), tapQ('body', 'chest', 2),
        tapQ('body', 'elbow', 3), tapQ('body', 'shoulder', 3)
      ]
    },
    {
      id: 'senses', e: '👃', bn: 'পাঁচ ইন্দ্রিয়', en: 'Five Senses', age: '৬+', color: '#facc15',
      pool: [
        senseQ(1, 'see', 'রংধনু দেখি কী দিয়ে?', 'What do we use to see a rainbow?'),
        senseQ(1, 'hear', 'গান শুনি কী দিয়ে?', 'What do we use to hear a song?'),
        senseQ(1, 'smell', 'ফুলের গন্ধ পাই কী দিয়ে?', 'What do we use to smell a flower?'),
        senseQ(1, 'taste', 'আমের স্বাদ বুঝি কী দিয়ে?', 'What do we use to taste a mango?'),
        senseQ(1, 'touch', 'বিড়ালছানার নরম লোম টের পাই কী দিয়ে?', 'What tells us a kitten feels soft?'),
        senseQ(2, 'hear', 'ভোরে পাখির ডাক শুনি কী দিয়ে?', 'What do we use to hear birds in the morning?'),
        senseQ(2, 'taste', 'তেঁতুল টক না মিষ্টি — বুঝি কী দিয়ে?', 'Is tamarind sour or sweet? Which sense tells us?'),
        senseQ(2, 'touch', 'চা গরম — হাতে টের পাই কী দিয়ে?', 'What tells us the tea cup is hot?'),
        senseQ(2, 'smell', 'বৃষ্টির পরে মাটির সোঁদা গন্ধ পাই কী দিয়ে?', 'What tells us the earth smells fresh after rain?'),
        senseQ(2, 'see', 'বইয়ের লেখা পড়ি কী দিয়ে?', 'What do we use to read a book?'),
        textQ(3, 'সবচেয়ে বড় ইন্দ্রিয় কোনটি?', 'Which is our biggest sense organ?', [['✋', 'ত্বক', 'Skin'], ['👀', 'চোখ', 'Eyes'], ['👂', 'কান', 'Ears'], ['👃', 'নাক', 'Nose']], ['ত্বক পুরো শরীর ঢেকে রাখে — এটাই সবচেয়ে বড় অঙ্গ।', 'Skin covers your whole body — it is your largest organ.']),
        textQ(3, 'সর্দিতে নাক বন্ধ থাকলে খাবারের স্বাদ কেমন লাগে?', 'With a blocked nose, food tastes…', [['😐', 'কম লাগে', 'Less tasty'], ['😋', 'বেশি লাগে', 'Tastier'], ['🔄', 'একই লাগে', 'The same'], ['🧂', 'শুধু নোনতা', 'Only salty']], ['গন্ধ আর স্বাদ একসাথে কাজ করে।', 'Smell and taste work together.']),
        textQ(3, 'চোখের যে অংশ আলো ঢুকতে দেয়, ছোট-বড় হয়?', 'The black dot in the eye that lets light in is the…', [['⚫', 'মণি (পিউপিল)', 'Pupil'], ['💧', 'অশ্রু', 'Tear'], ['〰️', 'পাপড়ি', 'Eyelash'], ['🦴', 'হাড়', 'Bone']], ['অন্ধকারে পিউপিল বড় হয় যাতে বেশি আলো ঢোকে।', 'In the dark your pupils grow to let in more light.']),
        textQ(3, 'খুব জোরে শব্দ বেশি শুনলে কোনটির ক্ষতি হয়?', 'Very loud sounds can harm our…', [['👂', 'কান', 'Ears'], ['👅', 'জিভ', 'Tongue'], ['✋', 'হাত', 'Hands'], ['👃', 'নাক', 'Nose']], ['হেডফোনে আওয়াজ কম রাখো।', 'Keep headphone volume low.']),
        textQ(3, 'জিভের ছোট ছোট দানায় কী থাকে?', 'The tiny bumps on your tongue hold…', [['👅', 'স্বাদকোরক', 'Taste buds'], ['🦷', 'দাঁত', 'Teeth'], ['💨', 'বাতাস', 'Air'], ['🩸', 'হাড়', 'Bones']])
      ]
    },
    {
      id: 'inside', e: '🫀', bn: 'শরীরের ভেতরে', en: 'Inside Me', age: '৮+', color: '#ef4444',
      pool: [
        tapQ('xray', 'brain', 1), tapQ('xray', 'heart', 1), tapQ('xray', 'lungs', 1), tapQ('xray', 'stomach', 1), tapQ('xray', 'bones', 1),
        tapQ('xray', 'liver', 2), tapQ('xray', 'intestines', 2), tapQ('xray', 'kidneys', 2), tapQ('xray', 'trachea', 2),
        fnQ('heart', 3, 'কোন অঙ্গ সারা শরীরে রক্ত পাম্প করে?', 'Which organ pumps blood around the body?'),
        fnQ('lungs', 3, 'শ্বাস নিলে বাতাস কোথায় যায়?', 'Where does the air go when we breathe in?'),
        fnQ('brain', 3, 'চিন্তা করি আর মনে রাখি কোনটি দিয়ে?', 'Which organ do we think and remember with?'),
        fnQ('kidneys', 3, 'কোনটি রক্ত ছেঁকে প্রস্রাব তৈরি করে?', 'Which organs clean the blood and make urine?'),
        fnQ('intestines', 3, 'খাবারের পুষ্টি রক্তে শোষণ করে কোনটি?', 'Which part soaks up the goodness from food?'),
        fnQ('liver', 3, 'পিত্তরস তৈরি করে — শরীরের ভেতরের সবচেয়ে বড় অঙ্গ?', 'Which makes bile and is the biggest organ inside?'),
        fnQ('stomach', 3, 'গিলে ফেলা খাবার প্রথমে কোথায় অ্যাসিডে মেশে?', 'Where is swallowed food churned with acid?'),
        fnQ('bones', 3, 'শরীরকে খাড়া রাখে আর অঙ্গ রক্ষা করে কোনটি?', 'What holds us up and protects our organs?')
      ]
    },
    {
      id: 'healthy', e: '🥦', bn: 'সুস্থ থাকি', en: 'Stay Healthy', age: '৫+', color: '#4ade80',
      pool: [
        sortQ(1, HABIT_BINS, 'good', '🧼', 'খাওয়ার আগে সাবান দিয়ে হাত ধোয়া', 'Washing hands with soap before eating'),
        sortQ(1, HABIT_BINS, 'good', '🪥', 'সকালে আর রাতে দাঁত ব্রাশ করা', 'Brushing teeth morning and night'),
        sortQ(1, HABIT_BINS, 'good', '💧', 'বেশি করে পানি পান করা', 'Drinking plenty of water'),
        sortQ(1, HABIT_BINS, 'good', '⚽', 'বাইরে দৌড়ঝাঁপ করে খেলা', 'Running and playing outside'),
        sortQ(1, HABIT_BINS, 'bad', '📱', 'রাত জেগে মোবাইল দেখা', 'Watching the phone late at night'),
        sortQ(1, HABIT_BINS, 'bad', '💅', 'দাঁত দিয়ে নখ কাটা', 'Biting your nails'),
        sortQ(1, HABIT_BINS, 'bad', '🤧', 'মুখ না ঢেকে হাঁচি দেওয়া', 'Sneezing without covering your mouth', ['হাঁচির সময় কনুই দিয়ে মুখ ঢাকো।', 'Sneeze into your elbow.']),
        sortQ(1, HABIT_BINS, 'bad', '🍽️', 'সকালের নাশতা না খাওয়া', 'Skipping breakfast'),
        sortQ(2, FOOD_BINS, 'good', '🍚', 'ভাত আর ডাল', 'Rice and lentils (dal)'),
        sortQ(2, FOOD_BINS, 'good', '🐟', 'মাছ', 'Fish'),
        sortQ(2, FOOD_BINS, 'good', '🥬', 'শাক-সবজি', 'Leafy vegetables'),
        sortQ(2, FOOD_BINS, 'good', '🍌', 'কলা, পেয়ারা, মৌসুমি ফল', 'Banana, guava and seasonal fruit'),
        sortQ(2, FOOD_BINS, 'good', '🥛', 'দুধ আর ডিম', 'Milk and eggs'),
        sortQ(2, FOOD_BINS, 'bad', '🥤', 'কোল্ড ড্রিংক', 'Fizzy soft drinks', ['এক ক্যান কোল্ড ড্রিংকে প্রায় ৮ চামচ চিনি!', 'One can of soda has about 8 spoons of sugar!']),
        sortQ(2, FOOD_BINS, 'bad', '🍟', 'চিপস আর ভাজাপোড়া', 'Chips and fried snacks'),
        sortQ(2, FOOD_BINS, 'bad', '🍬', 'চকলেট আর ক্যান্ডি', 'Chocolate and candy'),
        sortQ(2, FOOD_BINS, 'bad', '🍩', 'জিলাপি আর মিষ্টি', 'Jilapi and sweets'),
        textQ(3, 'দিনে কমপক্ষে কতবার দাঁত ব্রাশ করা উচিত?', 'How many times a day should we brush our teeth?', [['2️⃣', '২ বার', '2 times'], ['1️⃣', '১ বার', '1 time'], ['🔟', '১০ বার', '10 times'], ['0️⃣', 'লাগে না', 'Never']], ['সকালে নাশতার পরে আর রাতে ঘুমানোর আগে।', 'After breakfast and before bed.']),
        textQ(3, 'সাবান দিয়ে কমপক্ষে কত সেকেন্ড হাত ঘষতে হয়?', 'How long should we scrub hands with soap?', [['⏱️', '২০ সেকেন্ড', '20 seconds'], ['⚡', '২ সেকেন্ড', '2 seconds'], ['🕐', '১ ঘণ্টা', '1 hour'], ['💧', 'শুধু পানি দিলেই হবে', 'Just splash water']], ['দুবার "হ্যাপি বার্থডে" গাইলে প্রায় ২০ সেকেন্ড হয়!', 'Singing "Happy Birthday" twice takes about 20 seconds!']),
        textQ(3, 'ছোটদের রাতে কত ঘণ্টা ঘুম দরকার?', 'How much sleep do kids need each night?', [['😴', '৯–১১ ঘণ্টা', '9–11 hours'], ['🌙', '৩–৪ ঘণ্টা', '3–4 hours'], ['⏰', '৫ ঘণ্টা', '5 hours'], ['🛌', '১৮ ঘণ্টা', '18 hours']], ['ঘুমের মধ্যেই শরীর বড় হয় আর মস্তিষ্ক পড়া মনে রাখে।', 'Your body grows and your brain stores lessons while you sleep.']),
        textQ(3, 'মাছ, ডিম, ডাল আমাদের কী দেয়?', 'Fish, eggs and dal give us mostly…', [['💪', 'আমিষ (প্রোটিন)', 'Protein'], ['🍬', 'চিনি', 'Sugar'], ['🧂', 'লবণ', 'Salt'], ['💨', 'বাতাস', 'Air']], ['আমিষ শরীর গঠন করে আর ক্ষয় পূরণ করে।', 'Protein builds and repairs your body.']),
        textQ(3, 'ভাত, রুটি, আলু আমাদের মূলত কী দেয়?', 'Rice, roti and potatoes mainly give us…', [['⚡', 'শর্করা — শক্তি', 'Carbohydrates — energy'], ['💪', 'আমিষ', 'Protein'], ['🦴', 'ক্যালসিয়াম', 'Calcium'], ['💧', 'পানি', 'Water']]),
        textQ(3, 'রোগ থেকে বাঁচাতে কোন খাবার ভিটামিন আর খনিজ দেয়?', 'Which foods give vitamins and minerals to fight sickness?', [['🥕', 'ফল আর শাকসবজি', 'Fruit and vegetables'], ['🍟', 'চিপস', 'Chips'], ['🥤', 'কোল্ড ড্রিংক', 'Soft drinks'], ['🍬', 'ক্যান্ডি', 'Candy']])
      ]
    },
    {
      id: 'systems', e: '🧬', bn: 'শরীর বিজ্ঞান', en: 'Body Science', age: '১১+', color: '#38bdf8',
      pool: [
        textQ(1, 'প্রাপ্তবয়স্ক মানুষের শরীরে কয়টি হাড়?', 'How many bones does an adult have?', [['🦴', '২০৬', '206'], ['🦴', '১০৬', '106'], ['🦴', '৩০৬', '306'], ['🦴', '২৬', '26']]),
        textQ(1, 'শরীরের সবচেয়ে বড় অঙ্গ কোনটি?', 'What is the largest organ of the body?', [['✋', 'ত্বক', 'Skin'], ['🫁', 'ফুসফুস', 'Lungs'], ['🧠', 'মস্তিষ্ক', 'Brain'], ['🫀', 'হৃৎপিণ্ড', 'Heart']]),
        textQ(1, 'সুস্থ মানুষের শরীরের স্বাভাবিক তাপমাত্রা কত?', 'Normal human body temperature is about…', [['🌡️', '৩৭°C (৯৮.৬°F)', '37°C (98.6°F)'], ['🔥', '৫০°C', '50°C'], ['❄️', '২০°C', '20°C'], ['🌡️', '৪২°C', '42°C']], ['৩৮°C-এর বেশি হলে তাকে জ্বর বলি।', 'Above 38°C we call it a fever.']),
        textQ(1, 'শ্বাস নেওয়ার সময় আমরা কোন গ্যাস নিই?', 'Which gas do we need when we breathe in?', [['🫁', 'অক্সিজেন', 'Oxygen'], ['💨', 'কার্বন ডাই-অক্সাইড', 'Carbon dioxide'], ['🎈', 'হিলিয়াম', 'Helium'], ['🔥', 'ধোঁয়া', 'Smoke']], ['শ্বাস ছাড়ার সময় কার্বন ডাই-অক্সাইড বের করে দিই।', 'We breathe out carbon dioxide.']),
        textQ(1, 'হাড় শক্ত রাখতে দুধ কোন খনিজ দেয়?', 'Which mineral in milk keeps bones strong?', [['🥛', 'ক্যালসিয়াম', 'Calcium'], ['🧂', 'সোডিয়াম', 'Sodium'], ['⚙️', 'লোহা', 'Iron'], ['🍬', 'চিনি', 'Sugar']]),
        textQ(2, 'রক্তে অক্সিজেন বয়ে নেয় কোন কণিকা?', 'Which blood cells carry oxygen?', [['🔴', 'লোহিত রক্তকণিকা', 'Red blood cells'], ['⚪', 'শ্বেত রক্তকণিকা', 'White blood cells'], ['🟡', 'অণুচক্রিকা', 'Platelets'], ['💧', 'পানি', 'Water']]),
        textQ(2, 'রোগজীবাণুর সাথে লড়াই করে কোন কণিকা?', 'Which blood cells fight germs?', [['⚪', 'শ্বেত রক্তকণিকা', 'White blood cells'], ['🔴', 'লোহিত রক্তকণিকা', 'Red blood cells'], ['🟡', 'অণুচক্রিকা', 'Platelets'], ['🦴', 'হাড়', 'Bone cells']]),
        textQ(2, 'সূর্যের আলো থেকে ত্বক কোন ভিটামিন তৈরি করে?', 'Sunlight helps skin make which vitamin?', [['☀️', 'ভিটামিন D', 'Vitamin D'], ['🍊', 'ভিটামিন C', 'Vitamin C'], ['🥕', 'ভিটামিন A', 'Vitamin A'], ['🥚', 'ভিটামিন B12', 'Vitamin B12']]),
        textQ(2, 'পাকস্থলী আর অন্ত্র কোন তন্ত্রের অংশ?', 'The stomach and intestines are part of the…', [['🍽️', 'পরিপাকতন্ত্র', 'Digestive system'], ['🫁', 'শ্বসনতন্ত্র', 'Respiratory system'], ['🧠', 'স্নায়ুতন্ত্র', 'Nervous system'], ['🦴', 'কঙ্কালতন্ত্র', 'Skeletal system']]),
        textQ(2, 'মস্তিষ্ক, সুষুম্নাকাণ্ড আর স্নায়ু মিলে কোন তন্ত্র?', 'The brain, spinal cord and nerves make the…', [['🧠', 'স্নায়ুতন্ত্র', 'Nervous system'], ['🫀', 'সংবহনতন্ত্র', 'Circulatory system'], ['🍽️', 'পরিপাকতন্ত্র', 'Digestive system'], ['💪', 'পেশিতন্ত্র', 'Muscular system']]),
        textQ(2, 'বিশ্রামের সময় বড়দের হৃৎস্পন্দন মিনিটে প্রায় কত?', 'An adult heart at rest beats about … times a minute', [['💓', '৬০–১০০', '60–100'], ['💓', '৫–১০', '5–10'], ['💓', '২০০–৩০০', '200–300'], ['💓', '১০০০', '1000']], ['দৌড়ালে হৃৎস্পন্দন বেড়ে যায়।', 'Your heart beats faster when you run.']),
        textQ(3, 'কেটে গেলে রক্ত জমাট বাঁধায় কোনটি?', 'What makes blood clot when you get a cut?', [['🟡', 'অণুচক্রিকা', 'Platelets'], ['🔴', 'লোহিত রক্তকণিকা', 'Red blood cells'], ['⚪', 'শ্বেত রক্তকণিকা', 'White blood cells'], ['🧂', 'লবণ', 'Salt']]),
        textQ(3, 'আয়রনের (লোহা) অভাবে কোন রোগ হয়?', 'Too little iron in food can cause…', [['🩸', 'রক্তস্বল্পতা', 'Anaemia'], ['🌙', 'রাতকানা', 'Night blindness'], ['🦷', 'দাঁতে পোকা', 'Tooth decay'], ['🤧', 'সর্দি', 'A cold']], ['কলিজা, শাক, ডাল আর ডিমে আয়রন আছে।', 'Liver, leafy greens, dal and eggs have iron.']),
        textQ(3, 'ভিটামিন A-এর অভাবে কোন রোগ হয়?', 'Too little vitamin A can cause…', [['🌙', 'রাতকানা', 'Night blindness'], ['🩸', 'রক্তস্বল্পতা', 'Anaemia'], ['🦴', 'রিকেটস', 'Rickets'], ['🍋', 'স্কার্ভি', 'Scurvy']], ['গাজর, মিষ্টিকুমড়া আর সবুজ শাকে ভিটামিন A।', 'Carrots, pumpkin and greens have vitamin A.']),
        textQ(3, 'হৃৎপিণ্ড থেকে রক্ত সারা শরীরে বয়ে নেয় কোন নালি?', 'Which vessels carry blood away from the heart?', [['🔴', 'ধমনী', 'Arteries'], ['🔵', 'শিরা', 'Veins'], ['🫁', 'শ্বাসনালি', 'Windpipe'], ['🍽️', 'খাদ্যনালি', 'Food pipe']], ['শিরা রক্তকে হৃৎপিণ্ডে ফিরিয়ে আনে।', 'Veins bring blood back to the heart.']),
        textQ(3, 'শরীরের সবচেয়ে ছোট হাড়টি কোথায়?', 'Where is the smallest bone in the body?', [['👂', 'কানে', 'In the ear'], ['👃', 'নাকে', 'In the nose'], ['🦶', 'পায়ের আঙুলে', 'In a toe'], ['✋', 'হাতের আঙুলে', 'In a finger']], ['কানের স্টেপিস হাড় চালের দানার চেয়েও ছোট।', 'The stapes bone in the ear is smaller than a grain of rice.']),
        textQ(3, 'রক্তে চিনির মাত্রা ঠিক রাখতে ইনসুলিন তৈরি করে কোনটি?', 'Which organ makes insulin to control blood sugar?', [['🧪', 'অগ্ন্যাশয়', 'Pancreas'], ['🫀', 'হৃৎপিণ্ড', 'Heart'], ['🫁', 'ফুসফুস', 'Lungs'], ['🧠', 'মস্তিষ্ক', 'Brain']])
      ]
    }
  ];

  window.BB_DATA = { FIG: FIG, PARTS: PARTS, WORLDS: WORLDS, LEVELS_PER_WORLD: 3, QUESTIONS_PER_LEVEL: 6 };
})();
