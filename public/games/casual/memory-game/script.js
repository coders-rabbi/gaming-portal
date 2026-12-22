(() => {
  "use strict";

  const dots = (n) => '<span class="dots">' + "<i></i>".repeat(n) + "</span>";
  const em = (e) => '<span class="em">' + e + "</span>";
  const tx = (t, cls) => '<span class="tx ' + (cls || "") + '">' + t + "</span>";
  const num = (t, cls) => '<span class="num ' + (cls || "") + '">' + t + "</span>";

  // Each theme: list of pairs [faceA, faceB, spoken/learn text]
  const THEMES = {
    pictures: {
      label: "🍓 Same picture",
      pairs: ["🍎", "🐶", "🚗", "⭐", "🌈", "🐟", "🎈", "🍌", "🐢", "🌻", "⚽", "🦋"].map((e) => [em(e), em(e), null]),
    },
    numbers: {
      label: "🔢 Number & dots",
      pairs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [num(n), dots(n), n + " is " + (n === 1 ? "one dot" : n + " dots") + "!"]),
    },
    words: {
      label: "🔤 Word & picture",
      pairs: [["cat", "🐱"], ["sun", "☀️"], ["fish", "🐟"], ["tree", "🌳"], ["ball", "⚽"], ["moon", "🌙"], ["cake", "🍰"], ["frog", "🐸"], ["book", "📖"], ["star", "⭐"], ["duck", "🦆"], ["boat", "⛵"]]
        .map(([w, e]) => [tx(w), em(e), "“" + w + "” matches " + e]),
    },
    babies: {
      label: "🐣 Animal & baby",
      pairs: [["🐄", "cow", "calf"], ["🐑", "sheep", "lamb"], ["🐈", "cat", "kitten"], ["🐕", "dog", "puppy"], ["🐔", "hen", "chick"], ["🐎", "horse", "foal"], ["🐸", "frog", "tadpole"], ["🦆", "duck", "duckling"], ["🐐", "goat", "kid"], ["🦁", "lion", "cub"]]
        .map(([e, a, b]) => [em(e) + tx(a), tx(b), "A baby " + a + " is called a " + b + "."]),
    },
    bangla: {
      label: '<span class="bn">১২৩</span> Bangla digits',
      pairs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [num("০১২৩৪৫৬৭৮৯"[n], "bn"), num(n), "Bangla " + "০১২৩৪৫৬৭৮৯"[n] + " = " + n]),
    },
  };
  const SIZES = { small: 6, medium: 8, large: 10 };

  const $ = (id) => document.getElementById(id);
  const gridEl = $("grid"), learnEl = $("learn"), peekBtn = $("peek");
  let cards, open, lock, moves, found, total, peeks, misses;

  const game = Kit.create({
    id: "memory-game",
    title: "Memory Game",
    emoji: "🧠",
    subtitle: "Find all the matching pairs!",
    instructions: [
      "Tap two cards to turn them over.",
      "If they match, they stay open. If not, they turn back. Remember where they were!",
      "Some pairs are different but go together, like 3 and ●●●.",
      "Use 👀 Peek once if you get stuck.",
    ],
    levels: Array.from({ length: 20 }, (_, i) => { const k = Object.keys(THEMES)[i % 5]; const p = Math.min(10, 5 + Math.floor(i / 2)); return { theme: k, size: "small", pairs: p, name: p + " pairs" }; }),
    options: [
      { id: "theme", label: "Cards", default: "numbers", choices: Object.entries(THEMES).map(([k, v]) => ({ value: k, label: v.label })) },
      { id: "size", label: "Pairs", default: "small", choices: [{ value: "small", label: "6 pairs" }, { value: "medium", label: "8 pairs" }, { value: "large", label: "10 pairs" }] },
    ],
    hud: [{ id: "pairs", label: "Pairs", icon: "🃏", value: "0" }, { id: "moves", label: "Moves", icon: "👆", value: 0 }],
    onStart(opts) {
      total = opts.pairs || SIZES[opts.size];
      const pairs = Kit.shuffle(THEMES[opts.theme].pairs).slice(0, total);
      cards = Kit.shuffle(pairs.flatMap((p, i) => [{ pair: i, html: p[0], learn: p[2] }, { pair: i, html: p[1], learn: p[2] }]));
      open = []; lock = false; moves = 0; found = 0; peeks = 1; misses = 0;
      game.set("pairs", "0/" + total);
      game.set("moves", 0);
      learnEl.textContent = "";
      peekBtn.disabled = false;
      peekBtn.textContent = "👀 Peek (1)";
      render();
      layout();
      game.listen(window, "resize", layout);
    },
  });

  function layout() {
    const n = cards.length;
    const W = gridEl.clientWidth, H = gridEl.clientHeight;
    let best = null;
    for (let cols = 2; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const cw = Math.min((W - (cols - 1) * 10) / cols, ((H - (rows - 1) * 10) / rows) * 0.85);
      if (!best || cw > best.cw) best = { cols, cw };
    }
    const cw = Math.min(150, best.cw);
    gridEl.style.setProperty("--cols", best.cols);
    gridEl.style.setProperty("--cw", cw + "px");
    gridEl.style.setProperty("--ch", cw / 0.85 + "px");
  }

  function render() {
    gridEl.innerHTML = "";
    cards.forEach((c, i) => {
      const b = Kit.el("button", "card", '<span class="inner"><span class="face back"></span><span class="face front">' + c.html + "</span></span>");
      b.type = "button";
      b.dataset.i = i;
      b.setAttribute("aria-label", "Card " + (i + 1) + ", face down");
      b.addEventListener("click", () => flip(i));
      c.el = b;
      gridEl.appendChild(b);
    });
  }

  function label(c) { return c.el.querySelector(".front").textContent.trim() || "dots"; }

  function flip(i) {
    const c = cards[i];
    if (lock || game.state !== "playing" || c.done || open.includes(c)) return;
    c.el.classList.add("up");
    c.el.setAttribute("aria-label", "Card " + (i + 1) + ": " + label(c));
    game.sfx("flip");
    open.push(c);
    if (open.length < 2) return;
    moves++;
    game.set("moves", moves);
    const [a, b] = open;
    if (a.pair === b.pair) {
      a.done = b.done = true;
      a.el.classList.add("done"); b.el.classList.add("done");
      open = [];
      found++;
      game.set("pairs", found + "/" + total);
      game.sfx("correct");
      if (a.learn) { learnEl.textContent = "✨ " + a.learn; game.feedback("Match! " + a.learn, "good", 1600); }
      else game.feedback(Kit.pick(["Match! 🎉", "Great memory! 🧠", "Yes! ⭐"]), "good", 1100);
      if (found === total) game.after(900, finish);
    } else {
      lock = true;
      misses++;
      a.el.classList.add("miss"); b.el.classList.add("miss");
      game.sfx("wrong");
      if (misses % 4 === 0) game.feedback("Keep going! Try to remember where each card was. 💭", "try", 1800);
      game.after(950, () => {
        a.el.classList.remove("up", "miss"); b.el.classList.remove("up", "miss");
        a.el.setAttribute("aria-label", "Card " + (cards.indexOf(a) + 1) + ", face down");
        b.el.setAttribute("aria-label", "Card " + (cards.indexOf(b) + 1) + ", face down");
        open = [];
        lock = false;
      });
    }
  }

  peekBtn.addEventListener("click", () => {
    if (game.state !== "playing" || lock || peeks <= 0) return;
    peeks--;
    lock = true;
    peekBtn.disabled = true;
    peekBtn.textContent = "👀 Peek (0)";
    game.sfx("whoosh");
    cards.forEach((c) => { if (!c.done) c.el.classList.add("up"); });
    game.after(1400, () => {
      cards.forEach((c) => { if (!c.done && !open.includes(c)) c.el.classList.remove("up"); });
      lock = false;
    });
  });

  function finish() {
    const perfect = total;
    const stars = moves <= perfect + 3 ? 3 : moves <= perfect * 2 ? 2 : 1;
    const best = game.best(game.opts.theme + "-" + game.opts.size, moves, (a, b) => a < b);
    game.win({
      emoji: "🧠",
      title: "Memory master!",
      stars,
      message: best.isNew ? "New best: fewest moves! 🏅" : "Your best is " + best.best + " moves.",
      stats: [["Pairs", total], ["Moves", moves]],
    });
  }

  game.test = { pairsOf: () => cards.map((c) => c.pair) };
})();
