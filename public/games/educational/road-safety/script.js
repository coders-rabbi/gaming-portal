(() => {
  "use strict";

  let CROSSINGS = 4, SPD = 1;
  const QUIZ = [
    { scene: "🚦🧍", q: "The crossing light shows a red standing person. What should you do?", a: "Wait on the pavement", wrong: ["Run across quickly", "Walk across slowly"], why: "Red means wait. Only cross when the green walking person shows." },
    { scene: "🦓🛣️", q: "Where is the safest place to cross the road?", a: "At a zebra crossing or crossing light", wrong: ["Between parked cars", "On a bend in the road"], why: "Crossings are made for walking across, and drivers expect people there." },
    { scene: "🚲⛑️", q: "What should you wear when you ride a bike?", a: "A helmet", wrong: ["Sunglasses only", "Slippers"], why: "A helmet protects your head." },
    { scene: "🚗💺", q: "What should you do as soon as you get in a car?", a: "Put on my seat belt", wrong: ["Stand up to see out", "Open the window wide"], why: "Seat belts keep you safe in your seat." },
    { scene: "⚽🛣️", q: "Your ball rolls into the road. What should you do?", a: "Ask a grown-up to help", wrong: ["Run after it", "Close my eyes and grab it"], why: "Never run into the road. A grown-up can get it safely." },
    { scene: "🌙🦺", q: "Walking near roads when it is dark, it helps to wear…", a: "Bright or reflective clothes", wrong: ["All black clothes", "A big hat over my eyes"], why: "Bright and reflective clothes help drivers see you." },
    { scene: "👀↔️", q: "Before you cross, you should…", a: "Look both ways and listen", wrong: ["Look at my phone", "Only look one way"], why: "Look both ways and keep looking and listening while you cross." },
    { scene: "🧒🤝🧑", q: "Little children should cross the road…", a: "Holding a grown-up's hand", wrong: ["All alone", "While running"], why: "Holding hands keeps you close and safe." },
    { scene: "🚌🚏", q: "When you get off a bus, you should…", a: "Wait until the bus has gone, then cross safely", wrong: ["Cross in front of the bus right away", "Run behind the bus"], why: "Buses hide cars, and drivers can't see you. Wait for the bus to leave." },
    { scene: "🚸🏫", q: "On the pavement, you should walk…", a: "Away from the edge of the road", wrong: ["Right on the edge", "In the road"], why: "Keep away from the kerb to stay safe." },
  ];

  const $ = (id) => document.getElementById(id);
  const streetEl = $("street"), signalEl = $("signal"), kidEl = $("kid"), controlsEl = $("controls"), quizEl = $("quiz");
  const lanes = [$("lane1"), $("lane2")];

  let mode, phase, green, cars, crossed, mistakes, looked, qs, qi, firstTry, good, lock, spawnT;

  const game = Kit.create({
    id: "road-safety",
    title: "Road Safety Heroes",
    emoji: "🚦",
    toast: "top",
    subtitle: "Learn to stay safe near roads!",
    instructions: [
      "<b>Cross safely</b>: Stop at the kerb, look both ways, wait for the green walking person, then walk.",
      "<b>Safety quiz</b>: choose the safest thing to do.",
      "Remember: always cross with a grown-up if you are little!",
    ],
    levels: Array.from({ length: 18 }, (_, i) => (i % 3 === 2 ? { mode: "quiz", q: Math.min(10, 7 + Math.floor(i / 3)), name: "Safety quiz" } : { mode: "cross", n: 6 + Math.floor(i / 3), spd: 1 + i * 0.04, name: i > 11 ? "Busy road" : i > 5 ? "Town road" : "Quiet road" })),
    options: [{ id: "mode", label: "Mission", default: "cross", choices: [{ value: "cross", label: "🚶 Cross safely" }, { value: "quiz", label: "❓ Safety quiz" }] }],
    hud: [{ id: "p", label: "Progress", icon: "🏁", value: "0" }, { id: "stars", label: "Stars", icon: "⭐", value: 0 }],
    onStart(opts) {
      mode = opts.mode; CROSSINGS = opts.n || 4; SPD = opts.spd || 1;
      mistakes = 0; good = 0;
      game.set("stars", 0);
      lanes.forEach((l) => (l.innerHTML = ""));
      cars = [];
      if (mode === "cross") startCross(); else startQuiz();
    },
  });

  // ── Crossing practice ──
  function startCross() {
    streetEl.hidden = false; quizEl.hidden = true;
    crossed = 0;
    game.set("p", "0/" + CROSSINGS);
    setSignal(false);
    spawnT = 0;
    for (let i = 0; i < 3; i++) spawnCar(Kit.rand(0, 1));
    newCrossing();
    game.loop(update);
    // Signal cycle: red for a while, then green long enough to cross.
    cycle();
  }

  function cycle() {
    game.after(Kit.randInt(3500, 5500), () => {
      setSignal(true);
      game.after(5200, () => { setSignal(false); cycle(); });
    });
  }

  function setSignal(go) {
    green = go;
    signalEl.className = "signal " + (go ? "go" : "stop");
    signalEl.setAttribute("aria-label", go ? "Crossing light: green walking person, you may cross" : "Crossing light: red standing person, wait");
    if (mode === "cross" && phase === "ready" && go) game.sfx("tick");
  }

  function newCrossing() {
    phase = "kerb";
    looked = { left: false, right: false };
    kidEl.classList.remove("across");
    kidEl.style.transition = "none";
    void kidEl.offsetWidth;
    kidEl.style.transition = "";
    controlsEl.innerHTML = '<p class="steps-line">1. Stop at the kerb · 2. Look both ways · 3. Wait for 🚶 green · 4. Walk</p>';
    const mk = (id, label, fn) => { const b = Kit.el("button", "kit-btn", label); b.type = "button"; b.id = id; b.addEventListener("click", fn); controlsEl.appendChild(b); return b; };
    mk("bStop", "✋ Stop at kerb", () => step("stop"));
    mk("bLeft", "👈 Look left", () => step("left"));
    mk("bRight", "Look right 👉", () => step("right"));
    mk("bWalk", "🚶 Walk", () => step("walk"));
  }

  function step(what) {
    if (game.state !== "playing" || phase === "crossing") return;
    const btn = { stop: "bStop", left: "bLeft", right: "bRight", walk: "bWalk" }[what];
    if (what === "stop") {
      phase = "stopped";
      $(btn).classList.add("done");
      game.sfx("click");
      game.feedback("Good! Always stop at the kerb first. ✋", "good", 1500);
      return;
    }
    if (what === "left" || what === "right") {
      if (phase === "kerb") return remind("First, stop at the kerb! ✋");
      looked[what] = true;
      $(btn).classList.add("done");
      kidEl.className = "kid look-" + what;
      game.sfx("whoosh");
      if (looked.left && looked.right) { phase = "ready"; game.feedback("You looked both ways. Now wait for the green walking person. 🚶", "info", 2200); }
      return;
    }
    // walk
    if (phase === "kerb") return remind("Stop at the kerb first! ✋");
    if (!looked.left || !looked.right) return remind("Look both ways before you cross! 👀");
    if (!green) return remind("Wait! The red person means wait. 🧍 Cars are still moving.");
    if (carInCrossing()) return remind("Green light, but a car is still passing. Wait until the road is clear! 👀");
    phase = "crossing";
    kidEl.className = "kid";
    controlsEl.querySelectorAll("button").forEach((b) => (b.disabled = true));
    void kidEl.offsetWidth;
    kidEl.classList.add("across");
    game.sfx("move");
    game.feedback("Walk, don't run, and keep looking! 👀", "good", 2000);
    game.after(2300, () => {
      crossed++;
      game.set("p", crossed + "/" + CROSSINGS);
      game.sfx("correct");
      game.set("stars", crossed);
      if (crossed >= CROSSINGS) finish();
      else game.after(900, newCrossing);
    });
  }

  function remind(text) {
    mistakes++;
    game.sfx("wrong");
    game.feedback(text, "try", 2400);
  }

  function carInCrossing() {
    const w = streetEl.clientWidth, mid = w / 2, zone = w * 0.11;
    return cars.some((c) => c.x + 60 > mid - zone && c.x < mid + zone);
  }

  function spawnCar(frac) {
    const lane = Math.random() < 0.5 ? 0 : 1;
    const el = Kit.el("span", "car", Kit.pick(["🚗", "🚕", "🚙", "🚌", "🛺", "🚚"]));
    lanes[lane].appendChild(el);
    const w = streetEl.clientWidth;
    const car = { el, lane, x: frac != null ? frac * w : lane === 0 ? w + 60 : -90, speed: Kit.rand(90, 150) * SPD };
    cars.push(car);
    draw(car);
  }

  function draw(c) { c.el.style.setProperty("--x", c.x + "px"); }

  function update(dt) {
    const w = streetEl.clientWidth;
    const mid = w / 2, zone = w * 0.11;
    spawnT -= dt;
    if (spawnT <= 0 && cars.length < 6) { spawnCar(); spawnT = Kit.rand(1.4, 2.6); }
    for (const c of cars) {
      const dir = c.lane === 0 ? -1 : 1; // top lane drives left, bottom lane drives right
      const next = c.x + dir * c.speed * dt;
      // Cars stop before the crossing while the walking light is green.
      const front = c.lane === 0 ? next : next + 60;
      const before = c.lane === 0 ? c.x > mid + zone : c.x + 60 < mid - zone;
      const wouldEnter = c.lane === 0 ? front <= mid + zone : front >= mid - zone;
      if (green && before && wouldEnter) continue;
      // Keep a gap from the car in front.
      const ahead = cars.filter((o) => o !== c && o.lane === c.lane && (dir > 0 ? o.x > c.x : o.x < c.x)).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0];
      if (ahead && Math.abs(ahead.x - next) < 80) continue;
      c.x = next;
      draw(c);
    }
    for (const c of cars.slice()) {
      if (c.x < -140 || c.x > w + 140) { c.el.remove(); cars.splice(cars.indexOf(c), 1); }
    }
  }

  // ── Quiz ──
  function startQuiz() {
    streetEl.hidden = true; quizEl.hidden = false;
    controlsEl.innerHTML = "";
    qs = Kit.shuffle(QUIZ).slice(0, game.opts.q || 8);
    qi = 0;
    askQ();
  }

  function askQ() {
    firstTry = true; lock = false;
    const q = qs[qi];
    game.set("p", qi + 1 + "/" + qs.length);
    quizEl.innerHTML = '<div class="scene" aria-hidden="true">' + q.scene + "</div><p>" + q.q + '</p><div class="opts"></div>';
    const opts = quizEl.querySelector(".opts");
    Kit.shuffle([q.a].concat(q.wrong)).forEach((t) => {
      const b = Kit.el("button", "opt", t);
      b.type = "button";
      b.addEventListener("click", () => {
        if (lock || game.state !== "playing") return;
        if (t === q.a) {
          lock = true;
          b.classList.add("right");
          if (firstTry) { good++; game.set("stars", good); }
          game.sfx("correct");
          game.feedback("✅ " + q.why, "good", 2600);
          qi++;
          game.after(2600, () => (qi >= qs.length ? finish() : askQ()));
        } else {
          firstTry = false; mistakes++;
          b.disabled = true;
          game.sfx("wrong");
          game.feedback("That's not safe. Think again! 🤔", "try");
        }
      });
      opts.appendChild(b);
    });
  }

  function finish() {
    game.win({
      emoji: "🦸",
      title: "Road Safety Hero!",
      stars: mistakes === 0 ? 3 : mistakes <= 3 ? 2 : 1,
      message: mode === "cross" ? "Stop, look both ways, wait for green, then walk. You did it every time!" : "You know how to stay safe near roads!",
      stats: [["Reminders", mistakes]],
    });
  }

  game.test = { clear: () => green && !carInCrossing(), green: () => green, phase: () => phase, answer: () => (mode === "quiz" ? qs[qi].a : null) };
})();
