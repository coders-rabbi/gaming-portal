(() => {
  "use strict";

  const WORDS = {
    easy: [
      ["cat", "🐱"], ["dog", "🐶"], ["sun", "☀️"], ["bus", "🚌"], ["hat", "👒"], ["pig", "🐷"], ["cup", "🥤"], ["bed", "🛏️"],
      ["egg", "🥚"], ["bee", "🐝"], ["car", "🚗"], ["owl", "🦉"], ["fox", "🦊"], ["ant", "🐜"], ["key", "🔑"], ["box", "📦"],
    ],
    medium: [
      ["fish", "🐟"], ["frog", "🐸"], ["star", "⭐"], ["cake", "🍰"], ["ship", "🚢"], ["duck", "🦆"], ["moon", "🌙"], ["tree", "🌳"],
      ["bear", "🐻"], ["kite", "🪁"], ["ball", "⚽"], ["book", "📖"], ["lion", "🦁"], ["milk", "🥛"], ["drum", "🥁"], ["rain", "🌧️"],
    ],
    hard: [
      ["apple", "🍎"], ["horse", "🐴"], ["house", "🏠"], ["tiger", "🐯"], ["train", "🚆"], ["snake", "🐍"], ["robot", "🤖"], ["mango", "🥭"],
      ["zebra", "🦓"], ["pizza", "🍕"], ["rocket", "🚀"], ["rabbit", "🐰"], ["turtle", "🐢"], ["banana", "🍌"], ["flower", "🌸"], ["pencil", "✏️"],
    ],
  };
  const EXTRA = "aeioubcdfghlmnprst";
  let ROUND = 8;

  const $ = (id) => document.getElementById(id);
  const picEl = $("picture"), slotsEl = $("slots"), tilesEl = $("tiles"), hintBtn = $("hintBtn"), clearBtn = $("clearBtn");

  let list, wi, word, filled, hinted, mistakes, hintsUsed, perfect, lock;

  const game = Kit.create({
    id: "word-builder",
    title: "Word Builder",
    emoji: "🔤",
    subtitle: "Spell the word for each picture!",
    instructions: [
      "Look at the picture and think of its name.",
      "Tap the letters in the right order (or type them on a keyboard).",
      "Tap a letter in the word to take it back.",
      "Stuck? Press 💡 Hint to get the next letter.",
    ],
    levels: Array.from({ length: 20 }, (_, i) => { const level = i < 7 ? "easy" : i < 14 ? "medium" : "hard"; const extra = i % 7 >= 4 ? "extra" : "exact"; return { level, extra, round: 8 + Math.floor((i % 7) / 1.4) * 2, name: { easy: "Short", medium: "Medium", hard: "Long" }[level] + " words" + (extra === "extra" ? " +" : "") }; }),
    options: [
      { id: "level", label: "Word size", default: "easy", choices: [{ value: "easy", label: "3 letters" }, { value: "medium", label: "4 letters" }, { value: "hard", label: "5–6 letters" }] },
      { id: "extra", label: "Tiles", default: "exact", choices: [{ value: "exact", label: "Just the letters" }, { value: "extra", label: "+ Extra letters" }] },
    ],
    hud: [{ id: "word", label: "Word", icon: "📝", value: "1/" + ROUND }, { id: "stars", label: "Stars", icon: "⭐", value: 0 }],
    onStart(opts) {
      ROUND = opts.round || 8;
      list = Kit.shuffle(WORDS[opts.level]).slice(0, ROUND);
      wi = 0; mistakes = 0; hintsUsed = 0; perfect = 0;
      game.set("stars", 0);
      next();
      game.listen(document, "keydown", (e) => {
        if (game.state !== "playing" || lock) return;
        if (e.key === "Backspace") { e.preventDefault(); undo(); return; }
        if (!/^[a-z]$/i.test(e.key)) return;
        const t = [...tilesEl.children].find((x) => !x.classList.contains("used") && x.dataset.l === e.key.toLowerCase());
        if (t) t.click();
      });
    },
  });

  hintBtn.addEventListener("click", hint);
  clearBtn.addEventListener("click", () => { if (game.state !== "playing" || lock) return; for (let i = filled.length - 1; i >= 0; i--) if (filled[i] && !hinted[i]) release(i); game.sfx("flip"); });

  function next() {
    lock = false;
    const [w, pic] = list[wi];
    word = w;
    filled = Array(w.length).fill(null);
    hinted = Array(w.length).fill(false);
    game.set("word", wi + 1 + "/" + ROUND);
    picEl.innerHTML = '<span class="pic" aria-hidden="true">' + pic + '</span><span class="clue">' + w.length + " letters</span>";
    picEl.setAttribute("aria-label", "Picture clue, " + w.length + " letters");
    picEl.classList.remove("enter", "done"); void picEl.offsetWidth; picEl.classList.add("enter");
    slotsEl.className = "slots";
    slotsEl.innerHTML = "";
    for (let i = 0; i < w.length; i++) {
      const s = Kit.el("button", "slot");
      s.type = "button";
      s.setAttribute("aria-label", "Space " + (i + 1));
      s.addEventListener("click", () => { if (filled[i] && !hinted[i] && !lock) { release(i); game.sfx("flip"); } });
      slotsEl.appendChild(s);
    }
    let letters = w.split("");
    if (game.opts.extra === "extra") letters = letters.concat(Kit.shuffle(EXTRA.split("").filter((c) => !w.includes(c))).slice(0, 2));
    let order = Kit.shuffle(letters);
    if (order.join("") === w) order = order.reverse();
    tilesEl.innerHTML = "";
    order.forEach((c) => {
      const t = Kit.el("button", "tile", c);
      t.type = "button";
      t.dataset.l = c;
      t.setAttribute("aria-label", "Letter " + c.toUpperCase());
      t.addEventListener("click", () => place(t));
      tilesEl.appendChild(t);
    });
    markNext();
  }

  function markNext() {
    const n = filled.indexOf(null);
    [...slotsEl.children].forEach((s, i) => s.classList.toggle("next", i === n));
  }

  function place(tile) {
    if (lock || game.state !== "playing" || tile.classList.contains("used")) return;
    const i = filled.indexOf(null);
    if (i < 0) return;
    filled[i] = tile;
    tile.classList.add("used");
    const s = slotsEl.children[i];
    s.textContent = tile.dataset.l;
    s.classList.add("filled");
    game.sfx("pop");
    markNext();
    if (filled.indexOf(null) < 0) check();
  }

  function release(i) {
    const t = filled[i];
    if (!t) return;
    t.classList.remove("used");
    filled[i] = null;
    const s = slotsEl.children[i];
    s.textContent = "";
    s.classList.remove("filled");
    slotsEl.classList.remove("wrong");
    markNext();
  }

  function undo() {
    for (let i = filled.length - 1; i >= 0; i--) if (filled[i] && !hinted[i]) { release(i); game.sfx("flip"); return; }
  }

  function hint() {
    if (lock || game.state !== "playing") return;
    // Find the first position that is empty or wrong and fix it.
    const i = filled.findIndex((t, k) => !t || t.dataset.l !== word[k]);
    if (i < 0) return;
    if (filled[i]) release(i);
    // Free a correct tile for this letter (it may sit in another slot).
    let tile = [...tilesEl.children].find((t) => !t.classList.contains("used") && t.dataset.l === word[i]);
    if (!tile) {
      const k = filled.findIndex((t, j) => t && !hinted[j] && t.dataset.l === word[i]);
      release(k);
      tile = filled[k] === null ? [...tilesEl.children].find((t) => !t.classList.contains("used") && t.dataset.l === word[i]) : null;
    }
    filled[i] = tile;
    hinted[i] = true;
    tile.classList.add("used");
    const s = slotsEl.children[i];
    s.textContent = word[i];
    s.classList.add("filled", "hinted");
    hintsUsed++;
    game.sfx("reward");
    game.feedback("The letter " + (i + 1) + " is “" + word[i].toUpperCase() + "”", "info");
    markNext();
    if (filled.indexOf(null) < 0) check();
  }

  function check() {
    const spelled = filled.map((t) => t.dataset.l).join("");
    if (spelled === word) {
      lock = true;
      const clean = !slotsEl.dataset.missed && !hinted.some(Boolean);
      if (clean) { perfect++; game.set("stars", perfect); }
      slotsEl.classList.add("right");
      picEl.classList.add("done");
      picEl.querySelector(".clue").textContent = word.toUpperCase();
      game.sfx("correct");
      game.feedback(Kit.pick(["You spelled " + word.toUpperCase() + "! 🎉", "Super speller! ⭐", word.toUpperCase() + "! Brilliant! 🌟"]));
      wi++;
      delete slotsEl.dataset.missed;
      game.after(1700, () => (wi >= ROUND ? finish() : next()));
    } else {
      mistakes++;
      slotsEl.dataset.missed = "1";
      slotsEl.classList.remove("wrong"); void slotsEl.offsetWidth; slotsEl.classList.add("wrong");
      game.sfx("wrong");
      const firstBad = filled.findIndex((t, k) => t.dataset.l !== word[k]);
      game.feedback("Almost! Check letter " + (firstBad + 1) + ". Say the word slowly and listen to each sound.", "try", 2800);
    }
  }

  function finish() {
    game.win({
      emoji: "🔤",
      title: "Spelling star!",
      stars: perfect >= ROUND - 1 ? 3 : perfect >= ROUND / 2 ? 2 : 1,
      message: "You built " + ROUND + " words" + (hintsUsed ? " and used " + hintsUsed + " hint" + (hintsUsed > 1 ? "s" : "") : " with no hints") + "!",
      stats: [["Perfect words", perfect + "/" + ROUND], ["Hints", hintsUsed]],
    });
  }

  game.test = { word: () => word };
})();
