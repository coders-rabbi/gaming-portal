(() => {
  "use strict";

  // Words chosen so the first letter makes its common sound.
  const WORDS = {
    a: ["ant", "🐜"], b: ["bear", "🐻"], c: ["cat", "🐱"], d: ["dog", "🐶"], e: ["elephant", "🐘"], f: ["frog", "🐸"],
    g: ["gorilla", "🦍"], h: ["hippo", "🦛"], i: ["insect", "🐞"], j: ["jellyfish", "🪼"], k: ["kangaroo", "🦘"], l: ["lion", "🦁"],
    m: ["monkey", "🐒"], n: ["nest", "🪹"], o: ["octopus", "🐙"], p: ["parrot", "🦜"], q: ["queen", "👸"], r: ["rabbit", "🐰"],
    s: ["snake", "🐍"], t: ["tiger", "🐯"], u: ["umbrella", "☂️"], v: ["volcano", "🌋"], w: ["whale", "🐋"], x: ["x-ray fish", "🐠"],
    y: ["yo-yo", "🪀"], z: ["zebra", "🦓"],
  };
  const ALPHA = "abcdefghijklmnopqrstuvwxyz".split("");
  const FRIENDS = ["🐒", "🦜", "🐯", "🦁", "🐘", "🦒", "🐸", "🦓", "🐻", "🦛", "🐍", "🦎"];
  let ROUND = 10;

  const $ = (id) => document.getElementById(id);
  const field = $("field"), promptEl = $("prompt"), hearBtn = $("hear");

  let mode, qi, mistakes, firstTry, good, lock, target, nextIdx, orderLetters, sayText;

  const game = Kit.create({
    id: "abc-jungle-safari",
    title: "ABC Jungle Safari",
    emoji: "🦁",
    subtitle: "Find letters hiding in the jungle!",
    instructions: [
      "<b>Letters</b>: find the capital or small letter the monkey asks for.",
      "<b>Sounds</b>: find the animal whose name starts with the letter.",
      "<b>ABC order</b>: tap the letters in alphabet order.",
      "Press 🔈 to hear the question again.",
    ],
    levels: Array.from({ length: 18 }, (_, i) => { const mode = ["letters", "sounds", "order"][i % 3]; const range = i < 6 ? "a-m" : i < 12 ? "n-z" : "all"; return { mode, range, round: Math.min(20, 12 + Math.floor(i / 3) * 2), name: { letters: "Letters", sounds: "Sounds", order: "ABC order" }[mode] + " " + range.toUpperCase() }; }),
    options: [
      { id: "mode", label: "Safari", default: "letters", choices: [{ value: "letters", label: "🔠 Letters" }, { value: "sounds", label: "🗣️ Sounds" }, { value: "order", label: "🔢 ABC order" }] },
      { id: "range", label: "Letters", default: "all", choices: [{ value: "a-m", label: "A–M" }, { value: "n-z", label: "N–Z" }, { value: "all", label: "A–Z" }] },
    ],
    hud: [{ id: "q", label: "Find", icon: "🔍", value: "1/" + ROUND }, { id: "stars", label: "Stars", icon: "⭐", value: 0 }],
    onStart(opts) {
      ROUND = opts.round || 10;
      mode = opts.mode;
      qi = 0; mistakes = 0; good = 0;
      game.set("stars", 0);
      if (mode === "order") startOrder(); else ask();
    },
  });

  hearBtn.addEventListener("click", () => { if (sayText) game.speak(sayText); game.sfx("click"); });

  const range = () => (game.opts.range === "a-m" ? ALPHA.slice(0, 13) : game.opts.range === "n-z" ? ALPHA.slice(13) : ALPHA);

  // Spread items across the field without overlap (simple grid with jitter).
  function layout(n) {
    const cols = n <= 4 ? n : n <= 6 ? 3 : n <= 8 ? 4 : 5;
    const rows = Math.ceil(n / cols);
    const spots = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) spots.push({ x: ((c + 0.5) / cols) * 100 + Kit.rand(-3, 3), y: ((r + 0.5) / rows) * 100 + Kit.rand(-4, 4) });
    return Kit.shuffle(spots).slice(0, n);
  }
  function bushSize(n) {
    const w = field.clientWidth, h = field.clientHeight;
    const cols = n <= 4 ? n : n <= 6 ? 3 : n <= 8 ? 4 : 5;
    const rows = Math.ceil(n / cols);
    return Math.max(70, Math.min(150, w / cols - 14, h / rows - 10));
  }

  function bush(label, who, spot, size, i, isWord) {
    const b = Kit.el("button", "bush" + (isWord ? " word" : ""));
    b.type = "button";
    b.style.left = spot.x + "%";
    b.style.top = spot.y + "%";
    b.style.setProperty("--s", size + "px");
    b.style.setProperty("--d", (i * 0.37) % 2.6 + "s");
    b.innerHTML = '<span class="who" aria-hidden="true">' + who + '</span><span class="leaves" aria-hidden="true"></span>' + (label ? '<span class="sign">' + label + "</span>" : "");
    field.appendChild(b);
    return b;
  }

  function setPrompt(html, speech) {
    promptEl.innerHTML = html;
    sayText = speech;
    game.speak(speech);
  }

  // ── Letters & Sounds ──
  function ask() {
    firstTry = true; lock = false;
    game.set("q", qi + 1 + "/" + ROUND);
    field.innerHTML = "";
    const letters = range();
    target = Kit.pick(letters);
    const n = qi < 3 ? 4 : qi < 7 ? 5 : 6;
    let pool = Kit.shuffle(letters.filter((l) => l !== target)).slice(0, n - 1).concat([target]);
    pool = Kit.shuffle(pool);
    const spots = layout(n);
    const size = bushSize(n);
    if (mode === "letters") {
      const findCapital = Math.random() < 0.5;
      setPrompt("Find the " + (findCapital ? "capital" : "small") + " letter for <b>" + (findCapital ? target : target.toUpperCase()) + "</b>",
        "Find the " + (findCapital ? "capital" : "small") + " letter " + target.toUpperCase());
      pool.forEach((l, i) => {
        const shown = findCapital ? l.toUpperCase() : l;
        const b = bush(shown, Kit.pick(FRIENDS), spots[i], size, i);
        b.setAttribute("aria-label", "Sign " + shown);
        b.dataset.l = l;
        b.addEventListener("click", () => choose(b, l === target, "That is " + (findCapital ? "capital " : "small ") + l.toUpperCase() + ". " + (findCapital ? "Small " + target + " grows into capital " + target.toUpperCase() + "." : "Capital " + target.toUpperCase() + " is small " + target + " when it's little!")));
      });
    } else {
      setPrompt("Who starts with <b>" + target.toUpperCase() + " " + target + "</b>?", "Who starts with the letter " + target.toUpperCase() + "?");
      pool.forEach((l, i) => {
        const [w, pic] = WORDS[l];
        const b = bush(w, pic, spots[i], size, i, true);
        b.setAttribute("aria-label", w);
        b.dataset.l = l;
        b.addEventListener("click", () => {
          game.speak(w);
          choose(b, l === target, Kit.esc(cap(w)) + " starts with " + l.toUpperCase() + ". Listen for the first sound of the word!");
        });
      });
    }
  }

  const cap = (w) => w[0].toUpperCase() + w.slice(1);

  function choose(b, ok, hint) {
    if (lock || game.state !== "playing") return;
    if (ok) {
      lock = true;
      b.classList.add("right");
      if (firstTry) { good++; game.set("stars", good); }
      game.sfx("correct");
      const [w, pic] = WORDS[target];
      game.feedback(Kit.pick(["You found it! ", "Great spotting! ", "Hooray! "]) + target.toUpperCase() + " " + target + " is for " + w + " " + pic, "good", 2000);
      qi++;
      game.after(1900, () => (qi >= ROUND ? finish() : ask()));
    } else {
      firstTry = false;
      mistakes++;
      b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong");
      game.sfx("wrong");
      game.feedback(hint, "try", 2600);
    }
  }

  // ── ABC order ──
  function startOrder() {
    const letters = range();
    // Two trails of up to 8 letters each; the second continues where the first ends.
    const len = Math.min(8, letters.length);
    const start = Kit.randInt(0, letters.length - len);
    orderLetters = letters.slice(start, start + len);
    nextIdx = 0;
    field.innerHTML = "";
    const spots = layout(len);
    const size = bushSize(len);
    orderLetters.forEach((l, i) => {
      const b = bush(l.toUpperCase(), Kit.pick(FRIENDS), spots[i], size, i);
      b.dataset.l = l;
      b.setAttribute("aria-label", "Letter " + l.toUpperCase());
      b.addEventListener("click", () => tapOrder(b, l));
    });
    game.set("q", "0/" + len);
    orderPrompt();
  }

  function orderPrompt() {
    const l = orderLetters[nextIdx];
    if (nextIdx === 0) setPrompt("Tap the letters in ABC order, starting with <b>" + l.toUpperCase() + "</b>", "Tap the letters in A B C order. Start with " + l.toUpperCase());
    else setPrompt("What comes after <b>" + orderLetters[nextIdx - 1].toUpperCase() + "</b>?", "What comes after " + orderLetters[nextIdx - 1].toUpperCase() + "?");
  }

  function tapOrder(b, l) {
    if (game.state !== "playing") return;
    if (l === orderLetters[nextIdx]) {
      b.classList.add("done");
      game.sfx("coin");
      nextIdx++;
      game.set("q", nextIdx + "/" + orderLetters.length);
      if (nextIdx >= orderLetters.length) {
        good = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
        promptEl.innerHTML = orderLetters.map((x) => x.toUpperCase()).join(" ");
        game.after(900, () => game.win({ emoji: "🔤", title: "ABC trail complete!", stars: good, message: "You put " + orderLetters[0].toUpperCase() + " to " + orderLetters[orderLetters.length - 1].toUpperCase() + " in order!", stats: [["Letters", orderLetters.length], ["Tries to fix", mistakes]] }));
      } else orderPrompt();
    } else {
      mistakes++;
      b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong");
      game.sfx("wrong");
      const prev = nextIdx ? orderLetters[nextIdx - 1].toUpperCase() : null;
      game.feedback(prev ? "Sing the ABC song: …" + prev + ", what comes next?" : "Start with " + orderLetters[0].toUpperCase() + "!", "try", 2400);
    }
  }

  function finish() {
    game.win({
      emoji: "🦁",
      title: "Safari complete!",
      stars: mistakes === 0 ? 3 : mistakes <= 3 ? 2 : 1,
      message: mode === "sounds" ? "You know your letter sounds!" : "You found all the letters!",
      stats: [["First try", good + "/" + ROUND], ["Tries to fix", mistakes]],
    });
  }

  game.test = { target: () => (mode === "order" ? orderLetters[nextIdx] : target), mode: () => mode };
})();
