(() => {
  "use strict";

  const AISLES = [
    { id: "fruit", name: "🍎 Fruit & Veg", c: "#16a34a", items: [["Apple", "🍎", 3], ["Banana", "🍌", 2], ["Carrot", "🥕", 2], ["Tomato", "🍅", 3], ["Mango", "🥭", 5], ["Broccoli", "🥦", 6], ["Grapes", "🍇", 8], ["Potato", "🥔", 2]] },
    { id: "dairy", name: "🥛 Dairy", c: "#0ea5e9", items: [["Milk", "🥛", 7], ["Cheese", "🧀", 9], ["Eggs", "🥚", 6], ["Butter", "🧈", 8], ["Yogurt", "🍦", 4]] },
    { id: "bakery", name: "🍞 Bakery", c: "#d97706", items: [["Bread", "🍞", 5], ["Croissant", "🥐", 4], ["Cake", "🍰", 9], ["Cookie", "🍪", 2], ["Bagel", "🥯", 3]] },
    { id: "drinks", name: "🧃 Drinks", c: "#db2777", items: [["Juice", "🧃", 4], ["Water", "💧", 1], ["Tea", "🍵", 6], ["Coconut", "🥥", 5]] },
    { id: "home", name: "🧼 Home", c: "#7c3aed", items: [["Soap", "🧼", 3], ["Toothbrush", "🪥", 4], ["Sponge", "🧽", 2], ["Tissues", "🧻", 5]] },
  ];
  const ALL = AISLES.flatMap((a) => a.items.map(([name, e, price]) => ({ name, e, price, aisle: a.id })));
  const MONEY = [
    { v: 1, kind: "coin" }, { v: 2, kind: "coin" }, { v: 5, kind: "coin" },
    { v: 10, kind: "note", c: "#16a34a" }, { v: 20, kind: "note", c: "#2563eb" }, { v: 50, kind: "note", c: "#9333ea" },
  ];
  const LEVELS_BASE = {
    easy: { items: 3, maxQty: 1, change: false, trips: 3 },
    medium: { items: 4, maxQty: 2, change: true, trips: 3 },
    hard: { items: 5, maxQty: 3, change: true, trips: 3 },
  };

  const LEVELS = LEVELS_BASE;
  const $ = (id) => document.getElementById(id);
  const shop = $("shop"), co = $("checkout"), listEl = $("list"), basketEl = $("basket"), inBasket = $("inBasket"), aislesEl = $("aisles"), shelf = $("shelf");
  const toCheckout = $("toCheckout"), belt = $("belt"), totalEl = $("total"), ask = $("ask"), tray = $("tray"), paidEl = $("paid"), paidSumEl = $("paidSum"), wallet = $("wallet"), changeEl = $("change");

  let lv, trip, list, basket, aisle, mistakes, perfectTrips, tripMistakes, total, paid, phase;

  // ── Shopping ──
  function newTrip() {
    phase = "shop";
    shop.hidden = false; co.hidden = true;
    const picks = Kit.shuffle(ALL).slice(0, lv.items);
    list = picks.map((p) => ({ p, qty: Kit.randInt(1, lv.maxQty), have: 0 }));
    basket = [];
    tripMistakes = 0;
    game.set("trip", (trip + 1) + "/" + lv.trips);
    renderList();
    showAisle(list[0].p.aisle);
    game.feedback("📝 Find everything on your list!", "info", 1500);
  }

  function renderList() {
    listEl.innerHTML = list.map((l) => '<li class="' + (l.have >= l.qty ? "done" : "") + '"><span class="e">' + l.p.e + "</span>" + l.p.name + '<span class="q">' + l.have + "/" + l.qty + "</span></li>").join("");
    inBasket.innerHTML = basket.map((b) => "<span>" + b.e + "</span>").join("");
    const done = list.every((l) => l.have >= l.qty);
    toCheckout.disabled = !done;
    if (done) { toCheckout.classList.add("kit-pulse"); }
    else toCheckout.classList.remove("kit-pulse");
  }

  function showAisle(id) {
    aisle = id;
    const a = AISLES.find((x) => x.id === id);
    aislesEl.innerHTML = "";
    AISLES.forEach((x) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = x.name; b.style.setProperty("--c", x.c);
      b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(x.id === id));
      const need = list.some((l) => l.p.aisle === x.id && l.have < l.qty);
      if (need) b.textContent += " •";
      b.addEventListener("click", () => { Kit.sfx("click"); showAisle(x.id); });
      aislesEl.appendChild(b);
    });
    shelf.style.setProperty("--aisle", a.c);
    shelf.innerHTML = "";
    a.items.forEach(([name, e, price]) => {
      const p = ALL.find((x) => x.name === name);
      const d = document.createElement("div");
      d.className = "prod";
      d.innerHTML = '<span class="e">' + e + "</span>" + name + '<span class="tag">৳' + price + "</span>";
      d.setAttribute("role", "button"); d.setAttribute("aria-label", name + ", " + price + " taka");
      d.dataset.name = name;
      shelf.appendChild(d);
      Kit.draggable(d, { targets: () => [basketEl], onDrop: () => take(p), dragScale: 1.1 });
    });
  }

  function take(p) {
    if (game.state !== "playing" || phase !== "shop") return false;
    const l = list.find((x) => x.p.name === p.name);
    if (!l) { mistakes++; tripMistakes++; game.sfx("wrong"); game.feedback(p.e + " " + p.name + " isn't on your list. Check the list!", "try", 1600); return false; }
    if (l.have >= l.qty) { game.sfx("wrong"); game.feedback("You already have enough " + p.name + "! ✅", "info", 1400); return false; }
    l.have++;
    basket.push(p);
    game.sfx("drop");
    renderList();
    showAisle(aisle);
    if (list.every((x) => x.have >= x.qty)) game.feedback("🛒 All done! Go to the checkout.", "good", 1600);
    return true;
  }

  toCheckout.addEventListener("click", () => { if (game.state === "playing" && phase === "shop" && !toCheckout.disabled) checkout(); });

  // ── Checkout ──
  function checkout() {
    phase = "scan";
    shop.hidden = true; co.hidden = false; changeEl.hidden = true;
    total = 0; paid = [];
    belt.innerHTML = basket.map((p) => '<div class="it"><span>' + p.e + "</span><small>৳" + p.price + "</small></div>").join("");
    totalEl.textContent = "৳0";
    ask.textContent = "🧑‍💼 Beep, beep! Scanning your shopping…";
    renderPaid();
    wallet.innerHTML = "";
    const its = belt.querySelectorAll(".it");
    basket.forEach((p, i) => game.after(450 * (i + 1), () => {
      its[i].classList.add("scan");
      total += p.price;
      totalEl.textContent = "৳" + total;
      Kit.sfx("tick");
    }));
    game.after(450 * (basket.length + 1), () => {
      phase = "pay";
      ask.innerHTML = lv.change ? "Total is <b>৳" + total + "</b>. Pay with enough money, then work out your change!" : "Total is <b>৳" + total + "</b>. Pay the <b>exact</b> amount.";
      buildWallet();
    });
  }

  function buildWallet() {
    wallet.innerHTML = "";
    const set = lv.change ? MONEY : MONEY.filter((m) => m.v <= 10);
    set.forEach((m) => {
      const d = document.createElement("div");
      d.className = "money " + m.kind;
      if (m.c) d.style.setProperty("--c", m.c);
      d.textContent = "৳" + m.v;
      d.setAttribute("role", "button"); d.setAttribute("aria-label", m.v + " taka " + m.kind);
      d.dataset.v = m.v;
      wallet.appendChild(d);
      Kit.draggable(d, { targets: () => [tray], onDrop: () => addMoney(m) });
    });
  }
  function addMoney(m) {
    if (phase !== "pay") return false;
    paid.push(m);
    Kit.sfx("coin");
    renderPaid();
    return true;
  }
  function sum() { return paid.reduce((s, m) => s + m.v, 0); }
  function renderPaid() {
    paidEl.innerHTML = paid.map((m) => '<span class="mini ' + m.kind + '" style="--c:' + (m.c || "") + '">৳' + m.v + "</span>").join("");
    paidSumEl.textContent = "৳" + sum();
  }
  $("takeBack").addEventListener("click", () => { if (phase === "pay") { paid = []; renderPaid(); Kit.sfx("slide"); } });
  $("payBtn").addEventListener("click", () => {
    if (game.state !== "playing" || phase !== "pay") return;
    const s = sum();
    if (s < total) { game.sfx("wrong"); game.feedback("Not enough yet! You need ৳" + (total - s) + " more.", "try", 1700); return; }
    if (!lv.change && s !== total) { tripMistakes++; mistakes++; game.sfx("wrong"); game.feedback("That's too much! Pay exactly ৳" + total + ". Take some back.", "try", 1800); return; }
    if (s - total >= 10 && paid.some((m) => m.v <= s - total)) { game.feedback("Tip: you gave more than you need. That's OK!", "info", 1500); }
    game.sfx("correct");
    if (lv.change && s > total) askChange(s - total);
    else tripDone();
  });

  function askChange(ch) {
    phase = "change";
    changeEl.hidden = false;
    const uniq = [ch];
    for (const k of Kit.shuffle([1, 2, 3, 5, 10, -1, -2, -3, -5])) { const v = ch + k; if (uniq.length < 3 && v >= 0 && !uniq.includes(v)) uniq.push(v); }
    ask.innerHTML = "You paid <b>৳" + sum() + "</b>. The total is <b>৳" + total + "</b>.";
    changeEl.innerHTML = "<b>🧑‍💼 How much change should you get back?</b><small>৳" + sum() + " − ৳" + total + " = ?</small><div class='opts'>" + Kit.shuffle(uniq).map((v) => '<button type="button" class="kit-btn" data-v="' + v + '">৳' + v + "</button>").join("") + "</div>";
    changeEl.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      if (phase !== "change") return;
      if (+b.dataset.v === ch) { game.sfx("correct"); game.feedback("✅ Right! Your change is ৳" + ch + ".", "good", 1500); tripDone(); }
      else { mistakes++; tripMistakes++; b.disabled = true; game.sfx("wrong"); game.feedback("Count again: from ৳" + total + " up to ৳" + sum() + ".", "try", 2000); }
    }));
  }

  function tripDone() {
    phase = "done";
    if (tripMistakes === 0) perfectTrips++;
    game.set("stars", perfectTrips);
    game.confetti(30);
    trip++;
    if (trip >= lv.trips) {
      game.win({ title: "Super Shopper!", emoji: "🛒", stars: perfectTrips >= lv.trips ? 3 : perfectTrips >= 1 ? 2 : 1, message: "You did " + lv.trips + " shopping trips!", stats: [["Perfect trips", perfectTrips], ["Oops", mistakes]], delay: 1200 });
    } else game.after(1800, newTrip);
  }

  const game = Kit.create({
    id: "mini-supermarket",
    title: "Mini Supermarket",
    emoji: "🛒",
    subtitle: "Shop from your list and pay at the till!",
    instructions: [
      "Look at your <b>list</b>, then find each thing in the aisles.",
      "Drag it into your <b>basket</b> (or tap it, then tap the basket).",
      "At the checkout, drag money onto the tray and press <b>Pay</b>.",
      "On Medium and Hard, work out your <b>change</b> too!",
    ],
    levels: Array.from({ length: 18 }, (_, i) => { const lvl = ["easy", "medium", "hard"][Math.floor(i / 6)], k = i % 6, base = LEVELS_BASE[lvl]; return { level: lvl, tune: { items: base.items - 1 + Math.floor(k / 2), trips: k < 3 ? 4 : 5 }, name: ["Corner shop", "Market", "Superstore"][Math.floor(i / 6)] + " " + (k + 1) }; }),
    options: [{ id: "level", label: "Level", default: "easy", choices: [{ value: "easy", label: "🐣 Easy" }, { value: "medium", label: "🛍️ Medium" }, { value: "hard", label: "💰 Hard" }] }],
    hud: [{ id: "trip", label: "Trip", icon: "🛒", value: "-" }, { id: "stars", label: "Perfect", icon: "⭐", value: 0 }],
    onStart(opts) {
      lv = Object.assign({}, LEVELS[opts.level], opts.tune); trip = 0; mistakes = 0; perfectTrips = 0;
      game.set("stars", 0);
      newTrip();
    },
  });
  game.debug = { get list() { return list; }, get phase() { return phase; }, get total() { return total; }, take: (name) => take(ALL.find((p) => p.name === name)), showAisle };
})();
