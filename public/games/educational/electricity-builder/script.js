(() => {
  "use strict";

  const N = 1, E = 2, S = 4, Wd = 8;
  const DIRS = [[N, 0, -1, S], [E, 1, 0, Wd], [S, 0, 1, N], [Wd, -1, 0, E]];
  const rotMask = (m, r) => { for (let i = 0; i < r; i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
  const BASE = { S: E | Wd, C: E | S, B: E | Wd, L: E | Wd, W: E | Wd, Z: E | Wd, F: E | Wd };
  const NAMES = { S: "Wire", C: "Corner wire", L: "Bulb", W: "Switch", Z: "Buzzer", F: "Fan", B: "Battery" };
  const LOADS = new Set(["L", "Z", "F"]);

  // Tokens: "." nothing, "_" empty slot, letter+rotation, optional "r" = player can rotate (scrambled at start).
  const LEVELS = [
    { title: "Close the gap!", tip: "One wire is missing. Put it in the empty space.", tray: ["S"],
      grid: ["C0 S0 L0 S0 C1", "S1 . . . S1", "C3 S0 B0 _ C2"],
      learn: "Electricity flows in a loop called a <b>circuit</b>: out of the battery, through the bulb and back again." },
    { title: "Two missing pieces", tip: "Corners help the wire turn.", tray: ["S", "C"],
      grid: ["C0 _ L0 S0 C1", "S1 . . . S1", "C3 S0 B0 S0 _"],
      learn: "If there is any <b>gap</b> in the loop, the circuit is <b>open</b> and the bulb stays dark." },
    { title: "Add the bulb, then switch it on", tip: "Place the bulb, then tap the switch to close it.", tray: ["L"], needSwitch: true,
      grid: ["C0 S0 _ S0 C1", "S1 . . . W1", "C3 S0 B0 S0 C2"],
      learn: "A <b>switch</b> opens and closes the gap. Closed switch = complete circuit = light on!" },
    { title: "Fix the twisted wires", tip: "Tap the dotted pieces to turn them.", tray: [],
      grid: ["C0r S0r L0 S0 S0r C1r", "S1r . . . . S1", "C3r S0 S0r B0 S0r C2r"],
      learn: "Every piece must connect to the next one. Wires only carry electricity where they touch." },
    { title: "A winding path", tip: "Follow the path around the board.", tray: ["S", "S", "C", "C"],
      grid: ["C0 _ S0 C1 . .", "S1 . . _ L0 _", "S1 . . . . _", "C3 S0 B0 S0 S0 C2"],
      learn: "Circuits can take any path. What matters is that the loop is <b>complete</b>." },
    { title: "Light both bulbs", tip: "One part in the box is extra!", tray: ["S", "S", "C"], needSwitch: true,
      grid: ["C0 L0 S0 L0 S0 C1", "S1 . . . . W1", "C3 S0 B0 _ _ C2"],
      learn: "Two bulbs in one loop is called a <b>series circuit</b>. They share the battery's energy." },
    { title: "Fan and buzzer", tip: "Make the fan spin and the buzzer buzz.", tray: ["S", "S", "C", "L"], needSwitch: true,
      grid: ["C0 S0 Z0 S0 S0 _", "_ . . . . S1", "S1 . . . . F1", "C3 S0 B0 W0 _ C2"],
      learn: "Bulbs, buzzers and fans all change <b>electrical energy</b> into light, sound or movement." },
    { title: "Master electrician", tip: "Turn the dotted wires and fill the gaps.", tray: ["S", "S"],
      grid: ["C0r _ S0 C1r . .", "S1 . . S1r . .", "S1r . . C3 L0 C1r", "C3 B0 S0 _ S0 C2"],
      learn: "You built a working circuit all by yourself. Real electricians plan circuits just like this!" },
  ];

  const $ = (id) => document.getElementById(id);
  const svg = $("board"), trayEl = $("tray"), taskEl = $("task"), statusEl = $("status");
  const NS = "http://www.w3.org/2000/svg";
  const T = 100;

  let lv, li, cells, cols, rows, lit = false, loop = [], placedCount, rotations, pieceCount, sparksT = 0;

  function parse(level) {
    rows = level.grid.length;
    cells = level.grid.map((row, y) => row.trim().split(/\s+/).map((tok, x) => {
      if (tok === ".") return null;
      if (tok === "_") return { x, y, slot: true, piece: null };
      const t = tok[0], r = Number(tok[1]), rot = tok.includes("r");
      return { x, y, slot: false, piece: { t, r: rot ? (r + Kit.randInt(1, 3)) % 4 : r, fixed: !rot, open: t === "W" ? true : undefined, solution: r } };
    }));
    cols = Math.max(...cells.map((r) => r.length));
    // Make sure scrambled straight wires are not accidentally already right.
    cells.flat().forEach((c) => { if (c && c.piece && !c.piece.fixed && c.piece.t === "S" && c.piece.r % 2 === c.piece.solution % 2) c.piece.r = (c.piece.r + 1) % 4; });
  }
  const at = (x, y) => (cells[y] && cells[y][x]) || null;
  const mask = (p) => rotMask(BASE[p.t], p.r);

  // ── Circuit check ──
  function trace() {
    let bat = null;
    cells.flat().forEach((c) => { if (c && c.piece && c.piece.t === "B") bat = c; });
    const bm = mask(bat.piece);
    const plusDir = DIRS.find((d) => d[0] === rotMask(E, bat.piece.r));
    const minusSide = rotMask(Wd, bat.piece.r);
    const path = [bat];
    let x = bat.x, y = bat.y, dir = plusDir, openAt = null, guard = 0;
    while (guard++ < 200) {
      const nx = x + dir[1], ny = y + dir[2], c = at(nx, ny);
      if (!c || !c.piece || !(mask(c.piece) & dir[3])) return { ok: false, path, gap: { x: nx, y: ny }, bm };
      if (c === bat) { if (dir[3] === minusSide) return { ok: !openAt, path, openAt, loads: path.filter((p) => LOADS.has(p.piece.t)).length }; return { ok: false, path }; }
      if (c.piece.t === "W" && c.piece.open) openAt = c;
      path.push(c);
      const exit = mask(c.piece) & ~dir[3];
      dir = DIRS.find((d) => d[0] === exit);
      if (!dir) return { ok: false, path };
      x = nx; y = ny;
    }
    return { ok: false, path };
  }

  function evaluate() {
    const r = trace();
    const wasLit = lit;
    const allLoads = cells.flat().filter((c) => c && c.piece && LOADS.has(c.piece.t) && c.piece.fixed).length;
    const fixedLoadsInLoop = r.path.filter((c) => LOADS.has(c.piece.t) && c.piece.fixed).length;
    lit = r.ok && r.loads > 0;
    loop = lit ? r.path : [];
    if (r.ok && !r.loads) statusEl.innerHTML = "⚠️ No bulb in the loop! Electricity needs something to power, so always put a bulb in your circuit.";
    else if (lit && fixedLoadsInLoop < allLoads) statusEl.innerHTML = "Something is on, but not everything. Use all the bulbs, the fan and the buzzer!";
    else if (lit) statusEl.innerHTML = "💡 <b>Circuit complete!</b> Electricity flows from the battery, round the loop and back.";
    else if (r.openAt) statusEl.innerHTML = "🔌 The loop is ready but the <b>switch is open</b>. Tap the switch to close it!";
    else statusEl.innerHTML = "The circuit is <b>open</b>. Find the gap and close the loop.";
    statusEl.classList.toggle("ok", lit);
    draw();
    if (lit && !wasLit) { game.sfx("reward"); }
    if (lit && fixedLoadsInLoop === allLoads && game.state === "playing") levelDone();
  }

  // ── Drawing ──
  function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function drawPiece(g, p, on) {
    const m = mask(p);
    // Wires to each connected side
    DIRS.forEach(([bit, dx, dy]) => {
      if (!(m & bit)) return;
      const x2 = 50 + dx * 50, y2 = 50 + dy * 50;
      el("line", { class: "wire", x1: 50, y1: 50, x2, y2 }, g);
      el("line", { class: "wire-core", x1: 50, y1: 50, x2, y2 }, g);
    });
    const horiz = (m & E) && (m & Wd);
    const rot = horiz ? 0 : 90;
    if (p.t === "B") {
      const b = el("g", { transform: "rotate(" + p.r * 90 + " 50 50)" }, g);
      el("rect", { x: 18, y: 30, width: 64, height: 40, rx: 8, fill: "#1e293b" }, b);
      el("rect", { x: 18, y: 30, width: 26, height: 40, rx: 8, fill: "#f97316" }, b);
      el("rect", { x: 82, y: 42, width: 7, height: 16, rx: 2, fill: "#94a3b8" }, b);
      el("text", { x: 70, y: 57, "text-anchor": "middle", fill: "#fff", "font-size": 20, "font-weight": 900 }, b).textContent = "+";
      el("text", { x: 31, y: 57, "text-anchor": "middle", fill: "#fff", "font-size": 22, "font-weight": 900 }, b).textContent = "−";
    } else if (p.t === "L") {
      el("circle", { class: "bulb-glass", cx: 50, cy: 46, r: 24 }, g);
      el("rect", { x: 40, y: 64, width: 20, height: 12, rx: 3, fill: "#64748b" }, g);
      el("path", { d: "M42 50 q8 -14 16 0", stroke: on ? "#ea580c" : "#94a3b8", "stroke-width": 3, fill: "none" }, g);
    } else if (p.t === "W") {
      const s = el("g", { class: "sw", transform: "rotate(" + rot + " 50 50)" }, g);
      el("rect", { x: 20, y: 40, width: 60, height: 22, rx: 8, fill: "#334155" }, s);
      el("circle", { cx: 30, cy: 51, r: 6, fill: "#cbd5e1" }, s);
      el("circle", { cx: 70, cy: 51, r: 6, fill: "#cbd5e1" }, s);
      el("line", { x1: 30, y1: 51, x2: p.open ? 62 : 70, y2: p.open ? 22 : 51, stroke: p.open ? "#ef4444" : "#22c55e", "stroke-width": 7, "stroke-linecap": "round" }, s);
      el("text", { x: 50, y: 88, "text-anchor": "middle", fill: "#fff", "font-size": 13, "font-weight": 800, transform: "rotate(" + -rot + " 50 88)" }, s).textContent = p.open ? "OFF" : "ON";
    } else if (p.t === "Z") {
      el("circle", { cx: 50, cy: 50, r: 26, fill: "#1e293b" }, g);
      el("text", { class: "buzz", x: 50, y: 60, "text-anchor": "middle", "font-size": 30 }, g).textContent = "🔔";
    } else if (p.t === "F") {
      el("circle", { cx: 50, cy: 50, r: 28, fill: "#e0f2fe", stroke: "#0284c7", "stroke-width": 3 }, g);
      el("text", { class: "fan-blades", x: 50, y: 61, "text-anchor": "middle", "font-size": 32 }, g).textContent = "🌀";
    }
  }

  function draw() {
    svg.setAttribute("viewBox", "0 0 " + cols * T + " " + rows * T);
    svg.innerHTML = "";
    svg.classList.toggle("on", lit);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const c = at(x, y);
      const g = el("g", { transform: "translate(" + x * T + " " + y * T + ")" }, svg);
      el("rect", { class: "tile-bg", x: 3, y: 3, width: 94, height: 94, rx: 14 }, g);
      if (!c) continue;
      const pg = el("g", { class: loop.includes(c) ? "on" : "" }, g);
      if (c.slot && !c.piece) {
        const s = el("rect", { class: "slot", x: 8, y: 8, width: 84, height: 84, rx: 14 }, g);
        s.dataset.x = x; s.dataset.y = y;
        c.el = s;
        continue;
      }
      drawPiece(pg, c.piece, loop.includes(c));
      if (!c.piece.fixed || c.piece.t === "W") {
        const hit = el("rect", { class: "rot", x: 4, y: 4, width: 92, height: 92, rx: 14, fill: "transparent", tabindex: 0, role: "button", "aria-label": c.piece.t === "W" ? "Switch, " + (c.piece.open ? "off" : "on") : NAMES[c.piece.t] + ". Tap to turn." }, g);
        if (c.piece.t !== "W") el("rect", { class: "ring", x: 8, y: 8, width: 84, height: 84, rx: 14 }, g).style.pointerEvents = "none";
        hit.dataset.x = x; hit.dataset.y = y;
      }
    }
    // Moving sparks along the loop
    if (lit) {
      const sp = el("g", { id: "sparks" }, svg);
      for (let i = 0; i < loop.length; i++) el("circle", { class: "spark", r: 7, cx: 0, cy: 0 }, sp);
    }
    // Re-bind slots as drop targets
    slotEls = cells.flat().filter((c) => c && c.slot && !c.piece).map((c) => c.el);
  }
  let slotEls = [];

  function animateSparks(dt) {
    if (!lit) return;
    sparksT += dt * 1.6;
    const sp = document.getElementById("sparks");
    if (!sp) return;
    const pts = loop.map((c) => [c.x * T + 50, c.y * T + 50]);
    pts.push(pts[0]);
    [...sp.children].forEach((d, i) => {
      const f = ((sparksT + i) % loop.length);
      const a = pts[Math.floor(f)], b = pts[Math.floor(f) + 1];
      const k = f % 1;
      d.setAttribute("cx", a[0] + (b[0] - a[0]) * k);
      d.setAttribute("cy", a[1] + (b[1] - a[1]) * k);
    });
  }

  // ── Interaction ──
  svg.addEventListener("click", (e) => {
    const h = e.target.closest(".rot");
    if (!h || game.state !== "playing" || busy) return;
    const c = at(+h.dataset.x, +h.dataset.y);
    if (c.piece.t === "W") { c.piece.open = !c.piece.open; game.sfx("click"); }
    else { c.piece.r = (c.piece.r + 1) % 4; rotations++; game.sfx("move"); }
    evaluate();
  });
  svg.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest(".rot")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });

  function bestRotation(c, t) {
    let best = 0, bestScore = -1;
    for (let r = 0; r < 4; r++) {
      const m = rotMask(BASE[t], r);
      let score = 0;
      DIRS.forEach(([bit, dx, dy, opp]) => {
        if (!(m & bit)) return;
        const n = at(c.x + dx, c.y + dy);
        if (n && n.piece && (rotMask(BASE[n.piece.t], n.piece.r) & opp)) score += 2;
        else if (n && n.slot && !n.piece) score += 1;
      });
      if (score > bestScore) { bestScore = score; best = r; }
    }
    return best;
  }

  function buildTray() {
    trayEl.innerHTML = "";
    lv.tray.forEach((t, i) => {
      const d = document.createElement("div");
      d.className = "part";
      d.dataset.t = t; d.dataset.i = i;
      const mini = document.createElementNS(NS, "svg");
      mini.setAttribute("viewBox", "0 0 100 100");
      drawPiece(mini, { t, r: 0 }, false);
      d.appendChild(mini);
      d.appendChild(document.createTextNode(NAMES[t]));
      d.setAttribute("role", "button");
      d.setAttribute("aria-label", NAMES[t]);
      trayEl.appendChild(d);
      Kit.draggable(d, { targets: () => slotEls, onDrop: (slot) => place(d, slot), padding: 6 });
    });
    if (!lv.tray.length) trayEl.innerHTML = '<p style="margin:0;font-weight:700;color:#64748b">No parts needed. Turn the dotted wires!</p>';
  }

  function place(partEl, slot) {
    if (busy) return false;
    const c = at(+slot.dataset.x, +slot.dataset.y);
    const t = partEl.dataset.t;
    c.piece = { t, r: bestRotation(c, t), fixed: false, placed: true };
    placedCount++;
    partEl.remove();
    game.sfx("drop");
    evaluate();
    return true;
  }

  $("reset").addEventListener("click", () => {
    if (game.state !== "playing" || busy) return;
    cells.flat().forEach((c) => { if (c && c.slot) c.piece = null; });
    buildTray();
    evaluate();
  });

  // ── Levels ──
  let busy = false, stars = 0, totalLevels = LEVELS.length;
  function load(i) {
    li = i; lv = LEVELS[i]; busy = false; lit = false; loop = [];
    parse(lv);
    placedCount = 0; rotations = 0;
    taskEl.innerHTML = "⚡ Level " + (i + 1) + ": " + lv.title + "<small>" + lv.tip + "</small>";
    game.set("level", (i + 1) + "/" + totalLevels);
    buildTray();
    evaluate();
  }
  function levelDone() {
    busy = true;
    stars++;
    game.set("stars", stars);
    game.confetti(30);
    statusEl.innerHTML = "💡 <b>It works!</b> " + lv.learn;
    game.feedback("⚡ Lights on! Brilliant!", "good", 1600);
    game.after(3600, () => {
      if (li + 1 >= totalLevels || (game.opts.count && li + 1 >= game.opts.start + game.opts.count)) {
        game.win({ title: "Super Electrician!", emoji: "💡", stars: 3, message: "You built " + (game.opts.count || totalLevels) + " working circuit(s)!", stats: [["Circuits", game.opts.count || totalLevels]] });
      } else load(li + 1);
    });
  }

  const game = Kit.create({
    id: "electricity-builder",
    title: "Electricity Builder",
    emoji: "💡",
    subtitle: "Build a circuit and light it up!",
    instructions: [
      "Drag parts from the box onto the dashed squares (or tap a part, then a square).",
      "Tap dotted pieces to <b>turn</b> them. Tap a <b>switch</b> to turn it on or off.",
      "Make a complete loop from the battery, through the bulb, and back.",
      "This is a pretend circuit. Never play with real plugs or sockets!",
    ],
    levels: Array.from({ length: 15 }, (_, i) => { const lv = i < 7 ? { start: i, count: 2 } : i < 13 ? { start: i - 7, count: 3 } : { start: (i - 13) * 4, count: 4 }; lv.name = "Circuits " + (lv.start + 1) + "–" + (lv.start + lv.count); return lv; }),
    options: [{ id: "start", label: "Start at", default: 0, choices: [{ value: 0, label: "🌱 Level 1" }, { value: 3, label: "🌿 Level 4" }, { value: 6, label: "🌳 Level 7" }] }],
    hud: [{ id: "level", label: "Level", icon: "⚡", value: "-" }, { id: "stars", label: "Lit", icon: "💡", value: 0 }],
    onStart(opts) {
      stars = 0; game.set("stars", 0);
      load(opts.start);
      game.loop(animateSparks);
    },
  });
  game.debug = {
    get cells() { return cells; }, get lit() { return lit; }, get li() { return li; },
    // Test helper: brute-force a solution (slots + rotations + switches).
    autoSolve() {
      const all = cells.flat().filter(Boolean);
      all.forEach((c) => { if (c.piece && c.piece.t === "W") c.piece.open = false; });
      const slots = all.filter((c) => c.slot);
      const rotors = all.filter((c) => c.piece && !c.piece.fixed && c.piece.t !== "W" && !c.slot);
      const parts = [...trayEl.querySelectorAll(".part")].map((d) => d.dataset.t);
      const used = parts.map(() => false);
      const fixedLoads = all.filter((c) => c.piece && LOADS.has(c.piece.t) && c.piece.fixed).length;
      const good = () => { const r = trace(); return r.ok && r.loads > 0 && r.path.filter((c) => LOADS.has(c.piece.t) && c.piece.fixed).length === fixedLoads; };
      function rotAll(list, i) { if (i === list.length) return good(); for (let r = 0; r < 4; r++) { list[i].piece.r = r; if (rotAll(list, i + 1)) return true; } return false; }
      function fill(i) {
        if (i === slots.length) return rotAll(rotors.concat(slots.filter((c) => c.piece)), 0);
        for (let k = 0; k < parts.length; k++) { if (used[k]) continue; used[k] = true; slots[i].piece = { t: parts[k], r: 0, fixed: false }; if (fill(i + 1)) return true; used[k] = false; }
        slots[i].piece = null; return fill(i + 1);
      }
      const ok = fill(0);
      evaluate();
      return ok;
    },
  };
  lv = LEVELS[0]; parse(lv); draw();
})();
