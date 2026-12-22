(() => {
  "use strict";

  // Bangla alphabet in standard order. `rom` is a simple pronunciation hint for
  // grown-ups helping. `word` is a common picture word that contains the letter
  // (usually at the start), with an English meaning.
  const VOWELS = [
    { l: "অ", rom: "o (shoro-o)", word: "অজগর", pic: "🐍", en: "python" },
    { l: "আ", rom: "a", word: "আম", pic: "🥭", en: "mango" },
    { l: "ই", rom: "i (hroshsho-i)", word: "ইঁদুর", pic: "🐭", en: "mouse" },
    { l: "ঈ", rom: "ii (dirgho-ii)", word: "ঈগল", pic: "🦅", en: "eagle" },
    { l: "উ", rom: "u (hroshsho-u)", word: "উট", pic: "🐪", en: "camel" },
    { l: "ঊ", rom: "uu (dirgho-uu)", word: "ঊষা", pic: "🌅", en: "dawn" },
    { l: "ঋ", rom: "ri", word: "ঋষি", pic: "🧘", en: "sage" },
    { l: "এ", rom: "e", word: "একতারা", pic: "🪕", en: "ektara (one-string instrument)" },
    { l: "ঐ", rom: "oi", word: "ঐরাবত", pic: "🐘", en: "elephant (Airavata)" },
    { l: "ও", rom: "o", word: "ওল", pic: "🍠", en: "yam" },
    { l: "ঔ", rom: "ou", word: "ঔষধ", pic: "💊", en: "medicine" },
  ];
  const CONSONANTS = [
    { l: "ক", rom: "ko", word: "কলা", pic: "🍌", en: "banana" },
    { l: "খ", rom: "kho", word: "খরগোশ", pic: "🐇", en: "rabbit" },
    { l: "গ", rom: "go", word: "গরু", pic: "🐄", en: "cow" },
    { l: "ঘ", rom: "gho", word: "ঘড়ি", pic: "⏰", en: "clock" },
    { l: "ঙ", rom: "ungo", word: "ব্যাঙ", pic: "🐸", en: "frog" },
    { l: "চ", rom: "cho", word: "চাঁদ", pic: "🌙", en: "moon" },
    { l: "ছ", rom: "chho", word: "ছাতা", pic: "☂️", en: "umbrella" },
    { l: "জ", rom: "jo", word: "জাহাজ", pic: "🚢", en: "ship" },
    { l: "ঝ", rom: "jho", word: "ঝুড়ি", pic: "🧺", en: "basket" },
    { l: "ঞ", rom: "nio", word: "মিঞা", pic: "🧔", en: "gentleman" },
    { l: "ট", rom: "ṭo", word: "টমেটো", pic: "🍅", en: "tomato" },
    { l: "ঠ", rom: "ṭho", word: "ঠোঁট", pic: "👄", en: "lips" },
    { l: "ড", rom: "ḍo", word: "ডিম", pic: "🥚", en: "egg" },
    { l: "ঢ", rom: "ḍho", word: "ঢোল", pic: "🥁", en: "drum" },
    { l: "ণ", rom: "no (murdhonno)", word: "হরিণ", pic: "🦌", en: "deer" },
    { l: "ত", rom: "to", word: "তরমুজ", pic: "🍉", en: "watermelon" },
    { l: "থ", rom: "tho", word: "থালা", pic: "🍽️", en: "plate" },
    { l: "দ", rom: "do", word: "দরজা", pic: "🚪", en: "door" },
    { l: "ধ", rom: "dho", word: "ধান", pic: "🌾", en: "rice plant" },
    { l: "ন", rom: "no (dontto)", word: "নৌকা", pic: "⛵", en: "boat" },
    { l: "প", rom: "po", word: "পাখি", pic: "🐦", en: "bird" },
    { l: "ফ", rom: "pho", word: "ফুল", pic: "🌸", en: "flower" },
    { l: "ব", rom: "bo", word: "বই", pic: "📖", en: "book" },
    { l: "ভ", rom: "bho", word: "ভালুক", pic: "🐻", en: "bear" },
    { l: "ম", rom: "mo", word: "মাছ", pic: "🐟", en: "fish" },
    { l: "য", rom: "jo (ontostho)", word: "যাঁতা", pic: "🪨", en: "grinding stone" },
    { l: "র", rom: "ro", word: "রংধনু", pic: "🌈", en: "rainbow" },
    { l: "ল", rom: "lo", word: "লেবু", pic: "🍋", en: "lemon" },
    { l: "শ", rom: "sho (talobbo)", word: "শাপলা", pic: "🪷", en: "water lily" },
    { l: "ষ", rom: "sho (murdhonno)", word: "ষাঁড়", pic: "🐂", en: "bull" },
    { l: "স", rom: "so (dontto)", word: "সূর্য", pic: "☀️", en: "sun" },
    { l: "হ", rom: "ho", word: "হাঁস", pic: "🦆", en: "duck" },
    { l: "ড়", rom: "ṛo", word: "পাহাড়", pic: "⛰️", en: "hill" },
    { l: "ঢ়", rom: "ṛho", word: "আষাঢ়", pic: "🌧️", en: "Asharh (rainy month)" },
    { l: "য়", rom: "yo (ontostho-o)", word: "ময়ূর", pic: "🦚", en: "peacock" },
    { l: "ৎ", rom: "khondo-to", word: "বিদ্যুৎ", pic: "⚡", en: "electricity" },
    { l: "ং", rom: "onushshar", word: "রং", pic: "🎨", en: "colour" },
    { l: "ঃ", rom: "bisorgo", word: "দুঃখ", pic: "😢", en: "sadness" },
    { l: "ঁ", rom: "chondrobindu", word: "চাঁদ", pic: "🌙", en: "moon" },
  ];
  // Letters used in picture questions: words where the letter is easy to hear.
  const PICTURE_OK = new Set(["অ", "আ", "ই", "ঈ", "উ", "এ", "ঐ", "ও", "ঔ", "ক", "খ", "গ", "ঘ", "চ", "ছ", "জ", "ঝ", "ট", "ঠ", "ড", "ঢ", "ত", "থ", "দ", "ধ", "ন", "প", "ফ", "ব", "ভ", "ম", "র", "ল", "শ", "ষ", "স", "হ", "ঙ", "ণ"]);
  let ROUND = 10;
  const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
  const bnNum = (n) => String(n).replace(/\d/g, (d) => BN_DIGITS[d]);

  const $ = (id) => document.getElementById(id);
  const area = $("area"), pathEl = $("path");

  let set, qs, qi, mistakes, firstTry, lock, seen, goodCount;

  // Split a Bangla word into grapheme clusters so a masked letter keeps its
  // vowel signs (e.g. masking ক in "কলা").
  const seg = "Segmenter" in Intl ? new Intl.Segmenter("bn", { granularity: "grapheme" }) : null;
  const graphemes = (w) => (seg ? [...seg.segment(w)].map((s) => s.segment) : [...w]);

  const game = Kit.create({
    id: "bangla-alphabet-adventure",
    title: "বর্ণমালা Adventure",
    emoji: "📖",
    toast: "top",
    subtitle: '<span class="bn">বাংলা বর্ণমালা শিখি!</span> Learn the Bangla alphabet.',
    instructions: [
      '<b>Learn</b>: tap each letter to see a picture word and hear it.',
      '<b>Play</b>: find the missing letter, the matching picture, or what comes next.',
      '<span class="bn">স্বরবর্ণ</span> = vowels · <span class="bn">ব্যঞ্জনবর্ণ</span> = consonants',
    ],
    levels: Array.from({ length: 18 }, (_, i) => { const set = i < 6 ? "vowels" : i < 12 ? "consonants" : "all"; const mode = i % 6 === 0 ? "learn" : "play"; return { mode, set, round: Math.min(18, 10 + (i % 6) * 2 + (i >= 12 ? 2 : 0)), name: (mode === "learn" ? "Learn " : "Play ") + { vowels: "vowels", consonants: "consonants", all: "all letters" }[set] }; }),
    options: [
      { id: "mode", label: "Mode", default: "play", choices: [{ value: "learn", label: "📖 Learn" }, { value: "play", label: "🎯 Play" }] },
      { id: "set", label: "Letters", default: "vowels", choices: [{ value: "vowels", label: '<span class="bn">স্বরবর্ণ</span>' }, { value: "consonants", label: '<span class="bn">ব্যঞ্জনবর্ণ</span>' }, { value: "all", label: '<span class="bn">সব</span> All' }] },
    ],
    hud: [{ id: "q", label: "Step", icon: "🗺️", value: "1/" + ROUND }, { id: "stars", label: "Stars", icon: "⭐", value: 0 }],
    onStart(opts) {
      ROUND = opts.round || 10;
      set = opts.set === "vowels" ? VOWELS : opts.set === "consonants" ? CONSONANTS : VOWELS.concat(CONSONANTS);
      mistakes = 0; goodCount = 0;
      game.set("stars", 0);
      if (opts.mode === "learn") return startLearn();
      qs = makeQuestions();
      qi = 0;
      pathEl.innerHTML = Array.from({ length: ROUND }, (_, i) => "<span>" + bnNum(i + 1) + "</span>").join("");
      ask();
    },
  });

  function sayLetter(item) {
    // Speak if a Bangla voice exists; otherwise show the pronunciation hint.
    const voices = "speechSynthesis" in window ? speechSynthesis.getVoices() : [];
    const hasBn = voices.some((v) => /^bn/i.test(v.lang));
    if (hasBn && Kit.soundOn) game.speak(item.l + ". " + item.word, "bn-BD");
    else game.feedback("Say: " + item.rom + " · " + item.en, "info", 2200);
  }

  // ── Learn mode ──
  function startLearn() {
    seen = new Set();
    pathEl.innerHTML = "";
    game.set("q", "0/" + set.length);
    area.innerHTML = "";
    const card = Kit.el("div", "learn-card");
    card.innerHTML = '<div class="big-letter bn">অ</div><div class="info"><div class="word bn">Tap a letter!</div><div class="rom">👇</div></div><div class="pic">✨</div>';
    area.appendChild(card);
    const grid = Kit.el("div", "learn-grid");
    const groups = game.opts.set === "all" ? [["স্বরবর্ণ · Vowels", VOWELS], ["ব্যঞ্জনবর্ণ · Consonants", CONSONANTS]] : [[game.opts.set === "vowels" ? "স্বরবর্ণ · Vowels" : "ব্যঞ্জনবর্ণ · Consonants", set]];
    groups.forEach(([title, list]) => {
      grid.appendChild(Kit.el("div", "sec bn", title));
      list.forEach((item) => {
        const b = Kit.el("button", "bn", item.l === "ঁ" ? "◌ঁ" : item.l === "ং" || item.l === "ঃ" ? "◌" + item.l : item.l);
        b.type = "button";
        b.setAttribute("aria-label", item.l + " " + item.rom);
        b.addEventListener("click", () => {
          if (game.state !== "playing") return;
          card.innerHTML = '<div class="big-letter bn">' + b.textContent + '</div><div class="info"><div class="word bn">' + item.word + '</div><div class="rom">' + item.rom + " · " + item.en + '</div></div><div class="pic">' + item.pic + "</div>";
          card.classList.remove("enter"); void card.offsetWidth;
          b.classList.add("seen");
          game.sfx("pop");
          sayLetter(item);
          if (!seen.has(item.l)) {
            seen.add(item.l);
            game.set("q", seen.size + "/" + set.length);
            if (seen.size === set.length) game.after(1500, () => game.win({ emoji: "📚", title: "You explored every letter!", stars: 3, message: "চমৎকার! Now try Play mode.", stats: [["Letters", bnNum(set.length)]] }));
          }
        });
        grid.appendChild(b);
      });
    });
    area.appendChild(grid);
  }

  // ── Play mode ──
  function makeQuestions() {
    const pics = set.filter((x) => PICTURE_OK.has(x.l));
    const types = Kit.shuffle(["missing", "missing", "missing", "missing", "picture", "picture", "picture", "next", "next", "next"]);
    const used = new Set();
    return types.map((type) => {
      const pool = (type === "next" ? set.slice(1) : pics).filter((x) => !used.has(x.l));
      const item = Kit.pick(pool.length ? pool : pics);
      used.add(item.l);
      return { type, item };
    });
  }

  function distractors(item, n, pool) {
    // Prefer letters that look or sound alike, from the same group.
    return Kit.shuffle((pool || set).filter((x) => x.l !== item.l)).slice(0, n);
  }

  function ask() {
    firstTry = true; lock = false;
    const q = qs[qi];
    game.set("q", qi + 1 + "/" + ROUND);
    [...pathEl.children].forEach((s, i) => { s.className = i < qi ? "on" : i === qi ? "now" : ""; });
    area.innerHTML = "";
    area.classList.remove("enter"); void area.offsetWidth; area.classList.add("enter");
    if (q.type === "missing") askMissing(q.item);
    else if (q.type === "picture") askPicture(q.item);
    else askNext(q.item);
  }

  function hearBtn(item) {
    const b = Kit.el("button", "hear", "🔈 Hear it");
    b.type = "button";
    b.addEventListener("click", () => sayLetter(item));
    return b;
  }

  function askMissing(item) {
    const parts = graphemes(item.word);
    const gi = parts.findIndex((g) => g.includes(item.l));
    const masked = parts.map((g, i) => (i === gi ? '<span class="gap">' + g.replace(item.l, "?") + "</span>" : g)).join("");
    area.innerHTML = '<p class="ask bn">কোন বর্ণটি নেই?<small>Which letter is missing?</small></p>';
    const card = Kit.el("div", "word-card", '<span class="pic">' + item.pic + '</span><span class="word bn">' + masked + '</span><span class="meaning">' + item.en + "</span>");
    area.appendChild(card);
    letterChoices(item, (ok) => { if (ok) card.querySelector(".gap").textContent = parts[gi]; });
  }

  function askPicture(item) {
    area.innerHTML = '<p class="ask bn">এই বর্ণ দিয়ে কোন ছবি?<small>Which picture goes with this letter?</small></p>';
    area.appendChild(Kit.el("div", "big-letter bn", item.l));
    area.appendChild(hearBtn(item));
    const pics = set.filter((x) => PICTURE_OK.has(x.l));
    const opts = Kit.shuffle([item].concat(distractors(item, 2, pics).filter((x) => !x.word.includes(item.l))));
    const row = Kit.el("div", "choices");
    opts.forEach((o) => {
      const b = Kit.el("button", "pic-btn", '<span class="pic">' + o.pic + '</span><span class="w bn">' + o.word + "</span>");
      b.type = "button";
      b.setAttribute("aria-label", o.en);
      b.dataset.l = o.l;
      b.addEventListener("click", () => {
        if (lock || game.state !== "playing") return;
        if (o.l === item.l) { b.classList.add("right"); good(item.word + " — " + item.l + " দিয়ে! (" + item.en + ")"); }
        else { b.disabled = true; bad("“" + o.word + "” (" + o.en + ") goes with " + o.l + ". Look for " + item.l + " in the word!"); }
      });
      row.appendChild(b);
    });
    area.appendChild(row);
  }

  function askNext(item) {
    const i = set.indexOf(item);
    const before = set.slice(Math.max(0, i - 3), i);
    area.innerHTML = '<p class="ask bn">এরপর কোন বর্ণ?<small>Which letter comes next?</small></p>';
    const seq = Kit.el("div", "seq bn", before.map((x) => "<span>" + x.l + "</span>").join("") + '<span class="q">?</span>');
    area.appendChild(seq);
    const near = set.slice(Math.max(0, i - 4), i + 5).filter((x) => x !== item && !before.includes(x));
    letterChoices(item, (ok) => { if (ok) seq.lastChild.textContent = item.l; seq.lastChild.classList.remove("q"); }, near.length >= 3 ? near : null,
      "Say the letters in order: " + before.map((x) => x.rom.split(" ")[0]).join(", ") + "…");
  }

  function letterChoices(item, onRight, pool, hint) {
    const opts = Kit.shuffle([item].concat(distractors(item, 3, pool)));
    const row = Kit.el("div", "choices");
    opts.forEach((o) => {
      const b = Kit.el("button", "letter-btn bn", o.l);
      b.type = "button";
      b.dataset.l = o.l;
      b.setAttribute("aria-label", o.l + " " + o.rom);
      b.addEventListener("click", () => {
        if (lock || game.state !== "playing") return;
        if (o.l === item.l) { b.classList.add("right"); onRight(true); good(item.l + " — " + item.word + " " + item.pic); }
        else { b.disabled = true; bad(hint || "That is " + o.l + " (" + o.rom + "). Try another one!"); }
      });
      row.appendChild(b);
    });
    area.appendChild(row);
  }

  function good(text) {
    lock = true;
    if (firstTry) { goodCount++; game.set("stars", goodCount); }
    game.sfx("correct");
    game.feedback(Kit.pick(["সাবাশ! ", "দারুণ! ", "খুব ভালো! "]) + text, "good", 2200);
    qi++;
    game.after(2200, () => (qi >= ROUND ? finish() : ask()));
  }

  function bad(text) {
    firstTry = false;
    mistakes++;
    game.sfx("wrong");
    game.feedback(text, "try", 2800);
  }

  function finish() {
    [...pathEl.children].forEach((s) => (s.className = "on"));
    game.win({
      emoji: "🏅",
      title: "অভিনন্দন! Well done!",
      stars: mistakes === 0 ? 3 : mistakes <= 3 ? 2 : 1,
      message: "You finished the alphabet path!",
      stats: [["First try", bnNum(goodCount) + "/" + bnNum(ROUND)], ["Tries to fix", mistakes]],
    });
  }

  game.test = { q: () => qs && qs[qi] && { type: qs[qi].type, l: qs[qi].item.l } };
})();
