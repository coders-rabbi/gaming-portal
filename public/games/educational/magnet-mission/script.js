(() => {
  "use strict";

  const OBJS = [
    { id: "clip", name: "Paper clip", e: "📎", m: true, why: "Paper clips are made of <b>steel</b>, which has iron in it." },
    { id: "bolt", name: "Nut & bolt", e: "🔩", m: true, why: "Nuts and bolts are made of <b>iron or steel</b>." },
    { id: "pin", name: "Safety pin", e: "🧷", m: true, why: "Safety pins are <b>steel</b>, so magnets pull them." },
    { id: "can", name: "Food tin", e: "🥫", m: true, why: "Food tins are made of <b>steel</b> with a thin coat inside." },
    { id: "key", name: "Iron key", e: "🗝️", m: true, why: "This old key is made of <b>iron</b>, a magnetic metal." },
    { id: "scissors", name: "Scissors", e: "✂️", m: true, why: "The blades of scissors are <b>steel</b>." },
    { id: "wood", name: "Wood block", e: "🪵", m: false, why: "<b>Wood</b> is not a metal, so magnets can't pull it." },
    { id: "duck", name: "Rubber duck", e: "🦆", m: false, why: "<b>Rubber and plastic</b> are not magnetic." },
    { id: "pencil", name: "Pencil", e: "✏️", m: false, why: "Pencils are <b>wood and graphite</b>: not magnetic." },
    { id: "soda", name: "Drink can", e: "🥤", m: false, why: "Surprise! Drink cans are <b>aluminium</b>. It's a metal, but <b>not magnetic</b>." },
    { id: "ring", name: "Gold ring", e: "💍", m: false, why: "<b>Gold</b> is a metal, but magnets don't pull it." },
    { id: "teddy", name: "Teddy", e: "🧸", m: false, why: "Cloth and stuffing are <b>not magnetic</b>." },
    { id: "apple", name: "Apple", e: "🍎", m: false, why: "Food like apples is <b>not magnetic</b>." },
    { id: "crayon", name: "Crayon", e: "🖍️", m: false, why: "Crayons are <b>wax</b>: not magnetic." },
  ];
  const MISSIONS = {
    junior: ["sweep", "sort", "poles", "sweep"],
    explorer: ["sweep", "sort", "poles", "sweep", "sort", "poles"],
  };

  const $ = (id) => document.getElementById(id);
  const brief = $("brief"), fact = $("fact");
  const views = { sweep: $("sweepView"), sort: $("sortView"), poles: $("polesView") };
  let list, mi, score, mistakes;

  function showView(k) { Object.entries(views).forEach(([n, v]) => { v.hidden = n !== k; }); }
  function setBrief(t, s) { brief.innerHTML = t + (s ? "<small>" + s + "</small>" : ""); }

  // ─────────── Sweep (canvas) ───────────
  const W = 800, H = 460;
  const canvas = $("cv");
  const view = Kit.fitCanvas(canvas, W, H, views.sweep);
  const ctx = view.ctx;
  let items = [], mag = { x: 400, y: 230 }, dragging = false, sweepOn = false, keys = {};

  function startSweep(round) {
    showView("sweep");
    requestAnimationFrame(view.resize);
    const mags = Kit.shuffle(OBJS.filter((o) => o.m)).slice(0, round > 1 ? 4 : 3);
    const nons = Kit.shuffle(OBJS.filter((o) => !o.m)).slice(0, round > 1 ? 5 : 3);
    const all = Kit.shuffle(mags.concat(nons));
    items = all.map((o, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      return { o, x: 140 + col * 170 + Kit.rand(-30, 30), y: 110 + row * 130 + Kit.rand(-20, 20), vx: 0, vy: 0, stuck: false, wob: 0 };
    });
    mag = { x: 400, y: 400 };
    sweepOn = true;
    setBrief("🧲 Mission " + (mi + 1) + ": Pick up all the magnetic things!", "Drag the magnet (or use the arrow keys) close to the objects.");
    fact.innerHTML = "";
    game.set("left", items.filter((i) => i.o.m).length);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!sweepOn) return;
    const p = view.point(e);
    dragging = true;
    mag.x = p.x; mag.y = p.y;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => { if (dragging && game.state === "playing") { const p = view.point(e); mag.x = Kit.clamp(p.x, 40, W - 40); mag.y = Kit.clamp(p.y, 40, H - 30); } });
  canvas.addEventListener("pointerup", () => { dragging = false; });
  document.addEventListener("keydown", (e) => { if (e.key.startsWith("Arrow")) { keys[e.key] = true; if (sweepOn) e.preventDefault(); } });
  document.addEventListener("keyup", (e) => { keys[e.key] = false; });

  function updateSweep(dt) {
    if (!sweepOn) return;
    const sp = 380 * dt;
    if (keys.ArrowLeft) mag.x -= sp; if (keys.ArrowRight) mag.x += sp; if (keys.ArrowUp) mag.y -= sp; if (keys.ArrowDown) mag.y += sp;
    mag.x = Kit.clamp(mag.x, 40, W - 40); mag.y = Kit.clamp(mag.y, 40, H - 30);
    const tipY = mag.y + 34;
    for (const it of items) {
      it.wob = Math.max(0, it.wob - dt);
      if (it.stuck) { it.x += (mag.x + it.ox - it.x) * 0.5; it.y += (tipY + it.oy - it.y) * 0.5; continue; }
      const dx = mag.x - it.x, dy = tipY - it.y, d = Math.hypot(dx, dy);
      if (it.o.m && d < 150) {
        const pull = 900 / Math.max(d, 25);
        it.vx += (dx / d) * pull * dt * 60; it.vy += (dy / d) * pull * dt * 60;
        if (d < 40) {
          it.stuck = true;
          const n = items.filter((x) => x.stuck).length;
          it.ox = ((n % 3) - 1) * 34; it.oy = 22 + Math.floor((n - 1) / 3) * 26;
          game.sfx("coin");
          fact.innerHTML = it.o.e + " <b>" + it.o.name + "</b>: " + it.o.why;
          const left = items.filter((x) => x.o.m && !x.stuck).length;
          game.set("left", left);
          if (left === 0) sweepDone();
        }
      } else if (!it.o.m && d < 60 && !it.told) {
        it.told = true; it.wob = 0.6;
        fact.innerHTML = it.o.e + " <b>" + it.o.name + "</b> didn't move. " + it.o.why;
      }
      it.vx *= 0.86; it.vy *= 0.86;
      it.x += it.vx * dt; it.y += it.vy * dt;
    }
  }

  function sweepDone() {
    sweepOn = false;
    score++;
    game.set("stars", score);
    game.sfx("reward");
    game.feedback("🧲 All magnetic things collected!", "good", 1600);
    game.after(2200, next);
  }

  function drawSweep() {
    view.begin();
    // Table (portal colours)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2A3657"); g.addColorStop(1, "#1C2540");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(139,92,246,.22)"; ctx.lineWidth = 3;
    for (let y = 30; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(200, y + 12, 500, y - 12, W, y + 6); ctx.stroke(); }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const t = performance.now() / 1000;
    // Magnetic field rings
    if (sweepOn || items.some((i) => i.stuck)) {
      for (let r = 0; r < 3; r++) {
        const rad = 40 + ((t * 60 + r * 40) % 120);
        ctx.strokeStyle = "rgba(255,255,255," + (0.35 - rad / 400) + ")"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(mag.x, mag.y + 34, rad, 0, Math.PI * 2); ctx.stroke();
      }
    }
    for (const it of items) {
      if (it.stuck) continue;
      const wob = it.wob > 0 ? Math.sin(it.wob * 40) * 4 : 0;
      ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath(); ctx.ellipse(it.x, it.y + 28, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#000"; ctx.font = "50px Tiro Bangla, serif"; ctx.fillText(it.o.e, it.x + wob, it.y);
      ctx.font = "800 14px Tiro Bangla, sans-serif"; ctx.fillStyle = "#fff7ed"; ctx.fillText(it.o.name, it.x, it.y + 44);
    }
    // Magnet (horseshoe)
    ctx.save(); ctx.translate(mag.x, mag.y);
    ctx.lineWidth = 26; ctx.lineCap = "butt";
    ctx.strokeStyle = "#dc2626"; ctx.beginPath(); ctx.arc(0, 0, 30, Math.PI, Math.PI * 1.5); ctx.lineTo(0, -30); ctx.stroke();
    ctx.strokeStyle = "#2563eb"; ctx.beginPath(); ctx.moveTo(0, -30); ctx.arc(0, 0, 30, Math.PI * 1.5, 0); ctx.stroke();
    ctx.strokeStyle = "#dc2626"; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-30, 24); ctx.stroke();
    ctx.strokeStyle = "#2563eb"; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(30, 24); ctx.stroke();
    ctx.fillStyle = "#e5e7eb"; ctx.fillRect(-43, 24, 26, 12); ctx.fillRect(17, 24, 26, 12);
    ctx.fillStyle = "#fff"; ctx.font = "900 14px Tiro Bangla, sans-serif"; ctx.fillText("N", -30, 12); ctx.fillText("S", 30, 12);
    ctx.restore();
    ctx.fillStyle = "#000";
    for (const it of items) if (it.stuck) { ctx.font = "34px Tiro Bangla, serif"; ctx.fillText(it.o.e, it.x, it.y); }
    if (sweepOn && !dragging && game.time < 3) { ctx.fillStyle = "#fff"; ctx.font = "800 18px Tiro Bangla, sans-serif"; ctx.fillText("👆 Drag me!", mag.x, mag.y - 56); }
  }

  // ─────────── Sort ───────────
  const tray = $("tray"), binYes = $("binYes"), binNo = $("binNo");
  let sortLeft = 0;
  function startSort(round) {
    showView("sort");
    sweepOn = false;
    tray.innerHTML = ""; binYes.querySelector(".in").innerHTML = ""; binNo.querySelector(".in").innerHTML = "";
    const pool = round > 1 ? Kit.shuffle(OBJS).slice(0, 8) : Kit.shuffle(OBJS.filter((o) => o.m)).slice(0, 3).concat(Kit.shuffle(OBJS.filter((o) => !o.m && o.id !== "soda" && o.id !== "ring")).slice(0, 3));
    if (round > 1 && !pool.some((o) => o.id === "soda")) pool[0] = OBJS.find((o) => o.id === "soda");
    sortLeft = pool.length;
    Kit.shuffle(pool).forEach((o) => {
      const d = document.createElement("div");
      d.className = "obj"; d.innerHTML = '<span class="e">' + o.e + "</span>" + o.name; d.setAttribute("role", "button"); d.setAttribute("aria-label", o.name);
      tray.appendChild(d);
      Kit.draggable(d, { targets: () => [binYes, binNo], onDrop: (bin) => dropObj(o, d, bin) });
    });
    setBrief("🗂️ Mission " + (mi + 1) + ": Sort the objects!", "Drag each one into the right box. Think: is it iron or steel?");
    fact.innerHTML = "";
    game.set("left", sortLeft);
  }
  function dropObj(o, d, bin) {
    const sayYes = bin === binYes;
    if (sayYes !== o.m) {
      mistakes++;
      game.sfx("wrong");
      fact.innerHTML = "Hmm, let's test it… " + o.e + " " + (o.m ? "It <b>does</b> stick! " : "It <b>doesn't</b> stick. ") + o.why;
      game.feedback("Try the other box!", "try", 1200);
      return false;
    }
    game.sfx("correct");
    fact.innerHTML = o.e + " " + o.why;
    d.remove();
    const c = document.createElement("div"); c.className = "obj"; c.innerHTML = '<span class="e">' + o.e + "</span>" + o.name;
    bin.querySelector(".in").appendChild(c);
    sortLeft--;
    game.set("left", sortLeft);
    if (sortLeft === 0) {
      score++; game.set("stars", score);
      game.feedback("🗂️ Perfectly sorted!", "good", 1500);
      game.sfx("reward");
      game.after(2200, next);
    }
    return true;
  }

  // ─────────── Poles ───────────
  const pair = $("pair");
  let poleQs = [], pq = 0, poleBusy = false;
  function startPoles(round) {
    showView("poles");
    sweepOn = false;
    const all = [["NS", "NS"], ["NS", "SN"], ["SN", "NS"], ["SN", "SN"]];
    poleQs = Kit.shuffle(all).slice(0, round > 1 ? 4 : 3);
    pq = 0;
    setBrief("↔️ Mission " + (mi + 1) + ": Will the magnets pull or push?", "Look at the two ends that face each other.");
    fact.innerHTML = "Magnets have two ends called <b>poles</b>: <b style='color:#dc2626'>N</b>orth and <b style='color:#2563eb'>S</b>outh.";
    showPole();
  }
  function barHtml(p, left) { return '<div class="bar" style="left:' + left + '%"><span class="' + p[0] + '">' + p[0] + '</span><span class="' + p[1] + '">' + p[1] + "</span></div>"; }
  function showPole() {
    const [a, b] = poleQs[pq];
    pair.innerHTML = barHtml(a, 6) + barHtml(b, 54) + '<div class="field" id="field"></div>';
    poleBusy = false;
    document.querySelectorAll(".pick").forEach((x) => { x.disabled = false; });
    game.set("left", poleQs.length - pq);
  }
  document.querySelectorAll(".pick").forEach((btn) => btn.addEventListener("click", () => {
    if (game.state !== "playing" || poleBusy || views.poles.hidden) return;
    poleBusy = true;
    document.querySelectorAll(".pick").forEach((x) => { x.disabled = true; });
    const [a, b] = poleQs[pq];
    const facing = a[1] + b[0];
    const pull = facing[0] !== facing[1];
    const bars = pair.querySelectorAll(".bar"), field = $("field");
    if (pull) { bars[0].style.left = "10%"; bars[1].style.left = "50%"; field.textContent = "🤝"; }
    else { bars[0].style.left = "0%"; bars[1].style.left = "60%"; field.textContent = "💨 ↔️ 💨"; }
    field.classList.add("on");
    const right = (btn.dataset.a === "pull") === pull;
    if (right) { game.sfx("correct"); game.feedback("Yes! Great prediction! 🌟", "good", 1300); }
    else { mistakes++; game.sfx("wrong"); game.feedback("Good guess! Watch what really happens.", "try", 1500); }
    fact.innerHTML = pull ? "<b>" + facing[0] + "</b> and <b>" + facing[1] + "</b> are <b>different</b> poles, so they <b>pull together</b> (attract)." : "<b>" + facing[0] + "</b> and <b>" + facing[1] + "</b> are the <b>same</b> pole, so they <b>push apart</b> (repel).";
    game.after(2300, () => {
      pq++;
      if (pq >= poleQs.length) { score++; game.set("stars", score); game.sfx("reward"); next(); }
      else showPole();
    });
  }));

  // ─────────── Flow ───────────
  function next() {
    mi++;
    if (mi >= list.length) {
      game.win({
        title: "Magnet Master!", emoji: "🧲",
        stars: mistakes === 0 ? 3 : mistakes <= 3 ? 2 : 1,
        message: "You finished every magnet mission!",
        stats: [["Missions", list.length], ["Oops", mistakes]],
      });
      return;
    }
    game.set("mission", (mi + 1) + "/" + list.length);
    const kind = list[mi], round = list.slice(0, mi + 1).filter((k) => k === kind).length;
    if (kind === "sweep") startSweep(round); else if (kind === "sort") startSort(round); else startPoles(round);
  }

  const game = Kit.create({
    id: "magnet-mission",
    title: "Magnet Mission",
    emoji: "🧲",
    subtitle: "Discover what magnets can pull!",
    instructions: [
      "<b>Sweep</b>: drag the magnet over the table to pick up magnetic things.",
      "<b>Sort</b>: put each object in the right box.",
      "<b>Poles</b>: guess if two magnets will pull together or push apart.",
    ],
    levels: [["sweep"],["sort"],["poles"],["sweep","sort"],["sort","poles"],["poles","sweep"],["sweep","sort","poles"],["sort","poles","sweep"],["poles","sort","sweep"],["sweep","sort","poles","sweep"],["sort","poles","sort","poles"],["sweep","poles","sort","poles"],["sweep","sort","poles","sweep","sort"],["poles","sweep","sort","poles","sort"],["sweep","sort","poles","sweep","sort","poles"],["poles","sort","sweep","poles","sort","sweep"]].map((l) => l.concat(l.slice(1), l.slice(0, 1)).slice(0, 8)).map((list) => ({ list, len: "explorer", name: list.length + (list.length > 1 ? " missions" : " mission") })),
    options: [{ id: "len", label: "Missions", default: "junior", choices: [{ value: "junior", label: "🌱 Junior (4)" }, { value: "explorer", label: "🚀 Explorer (6)" }] }],
    hud: [{ id: "mission", label: "Mission", icon: "🎯", value: "-" }, { id: "left", label: "To do", icon: "🧲", value: 0 }, { id: "stars", label: "Stars", icon: "⭐", value: 0 }],
    onStart(opts) {
      list = opts.list || MISSIONS[opts.len]; mi = -1; score = 0; mistakes = 0;
      game.set("stars", 0);
      game.loop(updateSweep);
      next();
    },
    onStop() { sweepOn = false; },
    render() { if (!views.sweep.hidden) drawSweep(); },
  });
  game.debug = { get items() { return items; }, mag: () => mag, get poleQs() { return poleQs; }, get pq() { return pq; } };
  showView("sweep");
  setBrief("🧲 Magnet Mission");
})();
