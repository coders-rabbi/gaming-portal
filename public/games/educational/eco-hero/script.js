(() => {
  "use strict";

  const BINS = [
    { id: "recycle", icon: "♻️", name: "Recycle", sub: "paper, card, cans, bottles" },
    { id: "compost", icon: "🌱", name: "Compost", sub: "food scraps & leaves" },
    { id: "landfill", icon: "🗑️", name: "Rubbish", sub: "can't be recycled" },
  ];
  const ITEMS = [
    { icon: "📰", name: "Newspaper", bin: "recycle", why: "Paper can be recycled into new paper." },
    { icon: "📦", name: "Cardboard box", bin: "recycle", why: "Flatten boxes and recycle them." },
    { icon: "🥫", name: "Tin can", bin: "recycle", why: "Metal cans can be melted and made into new cans." },
    { icon: "🍾", name: "Glass bottle", bin: "recycle", why: "Glass can be recycled again and again." },
    { icon: "🧴", name: "Plastic bottle", bin: "recycle", why: "Clean plastic bottles can be recycled." },
    { icon: "✉️", name: "Envelope", bin: "recycle", why: "Envelopes are paper, so they can be recycled." },
    { icon: "🍌", name: "Banana peel", bin: "compost", why: "Food scraps rot down into rich soil called compost." },
    { icon: "🍎", name: "Apple core", bin: "compost", why: "Fruit scraps make great compost." },
    { icon: "🍂", name: "Dry leaves", bin: "compost", why: "Leaves break down and feed the soil." },
    { icon: "🥚", name: "Eggshells", bin: "compost", why: "Eggshells can go in the compost." },
    { icon: "🥬", name: "Old lettuce", bin: "compost", why: "Vegetable scraps belong in the compost." },
    { icon: "🩹", name: "Used plaster", bin: "landfill", why: "Used plasters can't be recycled." },
    { icon: "🪥", name: "Old toothbrush", bin: "landfill", why: "Most toothbrushes are made of mixed materials that can't be recycled." },
    { icon: "🧽", name: "Dirty sponge", bin: "landfill", why: "Old sponges go in the rubbish bin." },
    { icon: "🍬", name: "Sweet wrapper", bin: "landfill", why: "Most sweet wrappers can't be recycled." },
  ];
  const HOME = [
    { room: "Living room", bg: "#fef3c7", spots: [
      { icon: "📺", fixed: "📴", waste: true, x: 20, y: 40, msg: "Turn off the TV when nobody is watching. It saves electricity!" },
      { icon: "🛋️", x: 62, y: 55, msg: "The sofa is fine. Nothing to fix!" },
    ] },
    { room: "Kitchen", bg: "#dcfce7", spots: [
      { icon: "🚰", fixed: "✔️", waste: true, badge: "💧", x: 18, y: 40, msg: "Close a dripping tap. Every drop of water matters!" },
      { icon: "🧊", fixed: "🚪", waste: true, badge: "❄️", x: 60, y: 50, msg: "Close the fridge door so the cold stays in and energy isn't wasted." },
    ] },
    { room: "Bedroom", bg: "#e0e7ff", spots: [
      { icon: "💡", fixed: "🌑", waste: true, x: 22, y: 38, msg: "Switch off lights when you leave a room." },
      { icon: "🧸", x: 62, y: 55, msg: "Teddy is happy. Nothing to fix!" },
    ] },
    { room: "Bathroom", bg: "#cffafe", spots: [
      { icon: "🚿", fixed: "✔️", waste: true, badge: "💦", x: 20, y: 40, msg: "Turn the shower off when nobody is using it. Short showers save water!" },
      { icon: "🪥", fixed: "🚱", waste: true, badge: "💧", x: 60, y: 52, msg: "Turn off the tap while you brush your teeth." },
    ] },
    { room: "Study", bg: "#fae8ff", spots: [
      { icon: "🔌", fixed: "✔️", waste: true, badge: "⚡", x: 20, y: 44, msg: "Unplug chargers when they are not charging anything." },
      { icon: "📚", x: 62, y: 52, msg: "Books are great! Nothing to fix." },
    ] },
    { room: "Garden", bg: "#bbf7d0", spots: [
      { icon: "🧃", fixed: "♻️", waste: true, badge: "🚯", x: 22, y: 50, msg: "Pick up litter and put it in the right bin." },
      { icon: "🌳", x: 62, y: 42, msg: "Trees clean the air. Nothing to fix!" },
    ] },
  ];
  const SORT_GOAL = 24;
  const SPEED = { easy: 34, medium: 52, hard: 74 };

  const $ = (id) => document.getElementById(id);
  const playEl = $("play"), qEl = $("q"), noteEl = $("note");
  let mode, queue, current, x, sorted, mistakes, firstTry, cleanups = [], fixedCount, wasteTotal, itemEl;

  const game = Kit.create({
    id: "eco-hero",
    title: "Eco Hero",
    emoji: "🌍",
    toast: "top",
    subtitle: "Help keep our planet clean and green!",
    instructions: [
      "<b>Sort it</b>: drag each item from the belt into the right bin (or tap it, then tap a bin).",
      "♻️ Recycle · 🌱 Compost · 🗑️ Rubbish",
      "<b>Eco home</b>: find and fix things that waste water or energy.",
    ],
    levels: Array.from({ length: 20 }, (_, i) => (i % 5 === 4 ? { mode: "home", speed: "easy", name: "Eco home" } : { mode: "sort", speed: "easy", spd: 24 + i * 3, name: "Sort it · speed " + (i + 1) })),
    options: [
      { id: "mode", label: "Mission", default: "sort", choices: [{ value: "sort", label: "♻️ Sort it" }, { value: "home", label: "🏠 Eco home" }] },
      { id: "speed", label: "Belt speed", default: "easy", choices: [{ value: "easy", label: "🐢 Slow" }, { value: "medium", label: "🐇 Medium" }, { value: "hard", label: "🐆 Fast" }] },
    ],
    hud: [{ id: "p", label: "Done", icon: "✅", value: "0" }, { id: "stars", label: "Mistakes", icon: "💡", value: 0 }],
    onStart(opts) {
      mode = opts.mode;
      mistakes = 0;
      game.set("stars", 0);
      cleanup();
      playEl.innerHTML = "";
      if (mode === "sort") startSort(); else startHome();
    },
    onStop: cleanup,
    onPause: () => playEl.style.setProperty("--belt", "paused"),
    onResume: () => playEl.style.setProperty("--belt", "running"),
  });

  function cleanup() { cleanups.forEach((f) => f()); cleanups = []; }

  // ── Sorting ──
  function startSort() {
    sorted = 0;
    qEl.textContent = "Drag each item into the right bin!";
    noteEl.textContent = "Recycling rules can be different where you live. Ask a grown-up what goes in your bins!";
    game.set("p", "0/" + SORT_GOAL);
    playEl.style.setProperty("--belt", "running");
    playEl.innerHTML = '<div class="belt-area"><div class="belt"></div></div><div class="bins"></div>';
    const binsEl = playEl.querySelector(".bins");
    BINS.forEach((b) => {
      const el = Kit.el("div", "bin " + b.id, '<span class="bi" aria-hidden="true">' + b.icon + '</span><span class="bn2">' + b.name + '</span><span class="bs">' + b.sub + "</span>");
      el.dataset.bin = b.id;
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", b.name + " bin");
      binsEl.appendChild(el);
    });
    // Every item type at least once before repeats.
    queue = Kit.shuffle(ITEMS).concat(Kit.shuffle(ITEMS), Kit.shuffle(ITEMS));
    nextItem();
    game.loop(moveItem);
  }

  function nextItem() {
    cleanup();
    current = queue.shift();
    firstTry = true;
    x = 8;
    const area = playEl.querySelector(".belt-area");
    itemEl = Kit.el("div", "item", '<span class="ii" aria-hidden="true">' + current.icon + '</span><span class="in">' + current.name + "</span>");
    itemEl.setAttribute("role", "button");
    itemEl.setAttribute("aria-label", current.name);
    area.appendChild(itemEl);
    place();
    cleanups.push(Kit.draggable(itemEl, {
      targets: () => playEl.querySelectorAll(".bin"),
      onPick: () => { current.held = true; },
      onDrop: (bin) => drop(bin),
    }));
  }

  function place() { itemEl.style.left = x + "%"; }

  function moveItem(dt) {
    if (!itemEl || itemEl.classList.contains("kit-dragging") || itemEl.classList.contains("kit-selected")) return;
    const w = playEl.clientWidth || 800;
    x += (((game.opts.spd || SPEED[game.opts.speed]) / w) * 100) * dt;
    if (x > 96) { x = 8; game.feedback("Missed one! It will come round again. 🔄", "info", 1200); }
    place();
  }

  function drop(binEl) {
    if (game.state !== "playing") return false;
    const want = current.bin;
    if (binEl.dataset.bin !== want) {
      mistakes++; firstTry = false;
      game.set("stars", mistakes);
      game.sfx("wrong");
      const b = BINS.find((z) => z.id === want);
      game.feedback("Not that bin! " + current.name + " goes in " + b.icon + " " + b.name + ". " + current.why, "try", 3400);
      return false;
    }
    binEl.classList.remove("yum"); void binEl.offsetWidth; binEl.classList.add("yum");
    game.sfx("correct");
    game.feedback("✔️ " + current.why, "good", 2200);
    itemEl.remove();
    itemEl = null;
    sorted++;
    game.set("p", sorted + "/" + SORT_GOAL);
    if (sorted >= SORT_GOAL) game.after(900, () => finish("sort"));
    else game.after(500, nextItem);
    return true;
  }

  // ── Eco home ──
  function startHome() {
    fixedCount = 0;
    wasteTotal = HOME.reduce((s, r) => s + r.spots.filter((p) => p.waste).length, 0);
    qEl.textContent = "Find and fix everything that wastes water or energy!";
    noteEl.textContent = "Tip: some things are fine. Only fix the ones that waste!";
    game.set("p", "0/" + wasteTotal);
    const house = Kit.el("div", "house");
    HOME.forEach((r) => {
      const room = Kit.el("div", "room", "<h3>" + r.room + "</h3>");
      room.style.setProperty("--room", r.bg);
      const flip = Math.random() < 0.5;
      r.spots.forEach((s, si) => {
        const pos = flip ? r.spots[1 - si] : s;
        const b = Kit.el("button", "spot", s.icon + (s.badge ? '<span class="badge" aria-hidden="true">' + s.badge + "</span>" : ""));
        b.type = "button";
        b.style.left = pos.x + "%"; b.style.top = pos.y + "%";
        b.dataset.waste = s.waste ? "1" : "0";
        b.setAttribute("aria-label", r.room + ": " + spotName(s.icon));
        b.addEventListener("click", () => tapSpot(s, b));
        room.appendChild(b);
      });
      house.appendChild(room);
    });
    playEl.appendChild(house);
  }

  function spotName(icon) {
    return { "📺": "TV", "🛋️": "sofa", "🚰": "tap", "🧊": "fridge", "💡": "light", "🧸": "teddy bear", "🚿": "shower", "🪥": "toothbrush at the sink", "🔌": "charger", "📚": "books", "🧃": "juice box on the grass", "🌳": "tree" }[icon] || "object";
  }

  function tapSpot(s, b) {
    if (game.state !== "playing" || b.classList.contains("fixed")) return;
    if (!s.waste) {
      game.sfx("tick");
      b.classList.remove("ok-tap"); void b.offsetWidth; b.classList.add("ok-tap");
      game.feedback(s.msg, "info", 1800);
      return;
    }
    b.classList.add("fixed");
    b.innerHTML = s.fixed;
    game.sfx("reward");
    game.feedback("🌍 " + s.msg, "good", 2600);
    fixedCount++;
    game.set("p", fixedCount + "/" + wasteTotal);
    if (fixedCount >= wasteTotal) game.after(1800, () => finish("home"));
  }

  function finish(kind) {
    game.win({
      emoji: kind === "sort" ? "♻️" : "🏡",
      title: "You're an Eco Hero!",
      stars: mistakes === 0 ? 3 : mistakes <= 3 ? 2 : 1,
      message: kind === "sort" ? "You sorted " + SORT_GOAL + " items. Recycling and composting help our planet!" : "Your home now saves water and energy. Great job!",
      stats: kind === "sort" ? [["Sorted", sorted], ["Mistakes", mistakes]] : [["Fixed", fixedCount]],
    });
  }

  game.test = { bin: () => current && current.bin, wasteSpots: () => [...playEl.querySelectorAll('.spot[data-waste="1"]:not(.fixed)')].length };
})();
