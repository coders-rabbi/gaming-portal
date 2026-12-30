(() => {
  "use strict";

  // Logical game size; the canvas is scaled to fit while keeping this ratio.
  const W = 360;
  const H = 480;
  const GROUND_H = 64;
  const GRAVITY = 1500;
  const FLAP_V = -430;
  const MAX_FALL = 620;
  const BIRD_X = 100;
  const BIRD_R = 13;
  const PIPE_W = 62;
  const PIPE_SPACING = 210;
  const BEST_KEY = "flappy-bird:best";
  const MUTE_KEY = "flappy-bird:muted";

  const $ = (id) => document.getElementById(id);
  const canvas = $("game");
  const ctx = canvas.getContext("2d");
  const stage = $("stage");
  const readyScreen = $("readyScreen");
  const overScreen = $("overScreen");
  const pauseScreen = $("pauseScreen");
  const pauseBtn = $("pauseBtn");
  const soundBtn = $("soundBtn");

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
  };

  // ───── Sound ─────
  const sound = (() => {
    let ac = null;
    let muted = store.get(MUTE_KEY) === "1";
    function ensure() {
      if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ac = new AC(); }
      if (ac && ac.state === "suspended") ac.resume();
      return ac;
    }
    function sweep(f1, f2, dur, type, vol, delay = 0) {
      if (muted) return;
      const a = ensure(); if (!a) return;
      const t = a.currentTime + delay;
      const o = a.createOscillator(); const g = a.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, t);
      o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
    }
    function noise(dur, vol) {
      if (muted) return;
      const a = ensure(); if (!a) return;
      const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = a.createBufferSource(); const g = a.createGain();
      g.gain.value = vol;
      src.buffer = buf; src.connect(g).connect(a.destination); src.start();
    }
    return {
      unlock: ensure,
      flap() { sweep(380, 720, 0.09, "triangle", 0.06); },
      point() { sweep(880, 880, 0.08, "square", 0.04); sweep(1320, 1320, 0.12, "square", 0.04, 0.07); },
      hit() { noise(0.18, 0.25); sweep(220, 80, 0.25, "square", 0.05); },
      fall() { sweep(500, 120, 0.5, "sine", 0.06, 0.15); },
      get muted() { return muted; },
      toggle() { muted = !muted; store.set(MUTE_KEY, muted ? "1" : "0"); },
    };
  })();

  // ───── State ─────
  let state = "ready"; // ready | playing | dying | over | paused
  let bird, pipes, score, best = Number(store.get(BEST_KEY)) || 0;
  let distance = 0; // world scroll for parallax
  let flash = 0;
  let overAt = 0;
  let lastTime = performance.now();
  let scale = 1, dpr = 1;

  const clouds = Array.from({ length: 6 }, (_, i) => ({ x: i * 90 + Math.random() * 40, y: 30 + Math.random() * 140, s: 0.6 + Math.random() * 0.7 }));

  function reset() {
    bird = { y: H * 0.42, vy: 0, rot: 0, flapT: 0 };
    pipes = [];
    score = 0;
    flash = 0;
  }

  // Difficulty ramps with score.
  let level = 0, tries = 0;
  const goal = () => 6 + level * 4;
  // score counts twice as much per level as before, so it ramps at half the rate
  const speed = () => Math.min(250, 125 + level * 6 + score * 1.25);
  const gap = () => Math.max(106, 172 - level * 3.5 - score * 0.6);
  const LV = window.LvMap({ id: "flappy-bird", title: "Flappy levels", levels: Array.from({ length: 16 }, (_, i) => "Fly " + (6 + i * 4) + " pipes"), onPlay: (i) => { if (i !== level) tries = 0; level = i; tries++; restart(); } });

  function spawnPipe(x) {
    const g = gap();
    const minTop = 50;
    const maxTop = H - GROUND_H - g - 50;
    const top = minTop + Math.random() * (maxTop - minTop);
    pipes.push({ x, top, gap: g, scored: false });
  }

  function flap() {
    if (LV.open) return;
    sound.unlock();
    if (state === "paused") { resume(); return; }
    if (state === "ready") {
      state = "playing";
      readyScreen.classList.add("hidden");
      spawnPipe(W + 60);
    }
    if (state === "playing") {
      bird.vy = FLAP_V;
      bird.flapT = 0;
      sound.flap();
    } else if (state === "over" && performance.now() - overAt > 600) {
      restart();
    }
  }

  function restart() {
    reset();
    state = "ready";
    overScreen.classList.add("hidden");
    readyScreen.classList.remove("hidden");
    $("readyBest").textContent = best;
  }

  function pause() {
    if (state !== "playing") return;
    state = "paused";
    pauseScreen.classList.remove("hidden");
    pauseBtn.textContent = "▶";
    pauseBtn.setAttribute("aria-label", "Resume");
  }
  function resume() {
    if (state !== "paused") return;
    state = "playing";
    pauseScreen.classList.add("hidden");
    pauseBtn.textContent = "❚❚";
    pauseBtn.setAttribute("aria-label", "Pause");
    lastTime = performance.now();
  }

  function crash() {
    if (state !== "playing") return;
    state = "dying";
    flash = 1;
    sound.hit();
    sound.fall();
    if (bird.vy < 0) bird.vy = 0;
  }

  function gameOver() {
    state = "over";
    overAt = performance.now();
    const isBest = score > best;
    if (isBest) { best = score; store.set(BEST_KEY, String(best)); }
    $("finalScore").textContent = score;
    $("finalBest").textContent = best;
    $("newBest").classList.toggle("hidden", !isBest);
    if (window.KiduLand) KiduLand.reportScore(score, { level: level + 1 });
    LV.lose(level, "You flew past " + score + " of " + goal() + " pipes.");
  }

  // ───── Update ─────
  function update(dt) {
    const s = state === "playing" ? speed() : 0;
    if (state === "ready") {
      distance += 80 * dt;
      bird.y = H * 0.42 + Math.sin(performance.now() / 260) * 6;
      bird.flapT += dt;
      return;
    }
    if (state === "paused" || state === "over") return;

    distance += s * dt;
    bird.vy = Math.min(MAX_FALL, bird.vy + GRAVITY * dt);
    bird.y += bird.vy * dt;
    bird.flapT += dt;
    const targetRot = bird.vy < 0 ? -0.45 : Math.min(1.5, bird.vy / 420);
    bird.rot += (targetRot - bird.rot) * Math.min(1, dt * 10);

    // Ground / ceiling
    const groundY = H - GROUND_H;
    if (bird.y + BIRD_R >= groundY) {
      bird.y = groundY - BIRD_R;
      if (state === "playing") crash();
      gameOver();
      return;
    }
    if (bird.y - BIRD_R < 0) { bird.y = BIRD_R; bird.vy = 0; }

    if (state !== "playing") return;

    // Pipes
    for (const p of pipes) {
      p.x -= s * dt;
      if (!p.scored && p.x + PIPE_W < BIRD_X - BIRD_R) {
        p.scored = true;
        score++;
        sound.point();
        if (score >= goal()) { state = "over"; overAt = performance.now(); if (score > best) { best = score; store.set(BEST_KEY, String(best)); } if (window.KiduLand) KiduLand.reportScore(score, { level: level + 1 }); LV.win(level, tries === 1 ? 3 : tries === 2 ? 2 : 1); tries = 0; return; }
      }
      // Circle vs rect collision (top pipe and bottom pipe)
      if (hitRect(BIRD_X, bird.y, BIRD_R - 2, p.x, -100, PIPE_W, p.top + 100) ||
          hitRect(BIRD_X, bird.y, BIRD_R - 2, p.x, p.top + p.gap, PIPE_W, groundY - (p.top + p.gap))) {
        crash();
      }
    }
    pipes = pipes.filter((p) => p.x + PIPE_W > -10);
    const last = pipes[pipes.length - 1];
    if (!last || last.x < W + 20 - PIPE_SPACING) spawnPipe((last ? last.x : W) + PIPE_SPACING);
  }

  function hitRect(cx, cy, r, rx, ry, rw, rh) {
    const nx = Math.max(rx, Math.min(cx, rx + rw));
    const ny = Math.max(ry, Math.min(cy, ry + rh));
    return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
  }

  // ───── Draw ─────
  function draw() {
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#101426");
    sky.addColorStop(0.7, "#232b55");
    sky.addColorStop(1, "#3b3478");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Moon
    ctx.fillStyle = "rgba(254, 240, 138, 0.95)";
    ctx.beginPath(); ctx.arc(W - 70, 70, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(254, 240, 138, 0.18)";
    ctx.beginPath(); ctx.arc(W - 70, 70, 40, 0, Math.PI * 2); ctx.fill();

    // Clouds (slowest layer)
    for (const c of clouds) {
      const x = ((c.x - distance * 0.15) % (W + 120) + W + 120) % (W + 120) - 60;
      drawCloud(x, c.y, c.s);
    }

    // Far hills
    drawHills(distance * 0.3, H - GROUND_H - 70, 70, 160, "#2f3a66");
    // Near hills with little trees
    drawHills(distance * 0.55, H - GROUND_H - 36, 46, 110, "#222D4A");

    // Pipes
    for (const p of pipes) drawPipe(p);

    // Ground
    const gy = H - GROUND_H;
    ctx.fillStyle = "#222D4A";
    ctx.fillRect(0, gy, W, GROUND_H);
    ctx.fillStyle = "#8B5CF6";
    ctx.fillRect(0, gy, W, 12);
    ctx.fillStyle = "#6D28D9";
    ctx.fillRect(0, gy + 12, W, 3);
    ctx.fillStyle = "#2A3657";
    const off = distance % 24;
    for (let x = -off; x < W; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, gy + 15); ctx.lineTo(x + 12, gy + 15); ctx.lineTo(x + 4, gy + GROUND_H); ctx.lineTo(x - 8, gy + GROUND_H);
      ctx.fill();
    }

    drawBird();

    // Score
    if (state === "playing" || state === "dying" || state === "paused") {
      ctx.font = "900 44px Tiro Bangla, ui-rounded, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#2E1065";
      const label = score + "/" + goal();
      ctx.strokeText(label, W / 2, 70);
      ctx.fillStyle = "#fff";
      ctx.fillText(label, W / 2, 70);
    }

    if (flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${flash})`;
      ctx.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - 0.08);
    }
  }

  function drawCloud(x, y, s) {
    ctx.fillStyle = "rgba(196,181,253,0.22)";
    ctx.beginPath();
    ctx.arc(x, y, 16 * s, 0, Math.PI * 2);
    ctx.arc(x + 18 * s, y - 8 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(x + 40 * s, y, 16 * s, 0, Math.PI * 2);
    ctx.rect(x, y, 40 * s, 14 * s);
    ctx.fill();
  }

  function drawHills(offset, baseY, amp, wavelength, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 6) {
      const wx = x + offset;
      const y = baseY - Math.abs(Math.sin(wx / wavelength)) * amp * 0.6 - Math.sin(wx / (wavelength * 0.37)) * amp * 0.15;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  }

  function drawPipe(p) {
    const groundY = H - GROUND_H;
    const lip = 8;
    const grad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_W, 0);
    grad.addColorStop(0, "#6D28D9");
    grad.addColorStop(0.35, "#A78BFA");
    grad.addColorStop(1, "#5B21B6");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#2E1065";
    ctx.lineWidth = 3;

    // top pipe body + lip
    ctx.fillRect(p.x, -4, PIPE_W, p.top - 22);
    ctx.strokeRect(p.x, -4, PIPE_W, p.top - 22);
    ctx.fillRect(p.x - lip / 2, p.top - 26, PIPE_W + lip, 26);
    ctx.strokeRect(p.x - lip / 2, p.top - 26, PIPE_W + lip, 26);

    // bottom pipe body + lip
    const by = p.top + p.gap;
    ctx.fillRect(p.x, by + 22, PIPE_W, groundY - by - 20);
    ctx.strokeRect(p.x, by + 22, PIPE_W, groundY - by - 20);
    ctx.fillRect(p.x - lip / 2, by, PIPE_W + lip, 26);
    ctx.strokeRect(p.x - lip / 2, by, PIPE_W + lip, 26);
  }

  function drawBird() {
    ctx.save();
    ctx.translate(BIRD_X, bird.y);
    ctx.rotate(bird.rot);

    // body
    ctx.fillStyle = "#ff8a3d";
    ctx.strokeStyle = "#7a2e0a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 14, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // belly
    ctx.fillStyle = "#ffd9a8";
    ctx.beginPath();
    ctx.ellipse(-2, 6, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // wing (animated)
    const wingPhase = Math.sin(bird.flapT * 22);
    const wingY = state === "dying" || state === "over" ? 0 : wingPhase * 5;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.ellipse(-6, wingY, 9, 5.5, -0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // eye
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(7, -5, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#1b1b2f";
    ctx.beginPath(); ctx.arc(8.5, -5, 2.6, 0, Math.PI * 2); ctx.fill();
    // beak
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.moveTo(13, -1); ctx.lineTo(24, 2); ctx.lineTo(13, 6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // tuft
    ctx.strokeStyle = "#7a2e0a";
    ctx.beginPath(); ctx.moveTo(-2, -13); ctx.quadraticCurveTo(0, -20, 5, -18); ctx.stroke();
    ctx.restore();
  }

  // ───── Layout ─────
  function resize() {
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    scale = Math.min(sw / W, sh / H);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = `${Math.floor(W * scale)}px`;
    canvas.style.height = `${Math.floor(H * scale)}px`;
    canvas.width = Math.floor(W * scale * dpr);
    canvas.height = Math.floor(H * scale * dpr);
  }
  new ResizeObserver(resize).observe(stage);

  // ───── Input ─────
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    e.preventDefault();
    flap();
  });
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      if (!e.repeat) flap();
    } else if (e.code === "KeyP" || e.code === "Escape") {
      if (state === "playing") pause(); else if (state === "paused") resume();
    } else if (e.code === "Enter" && state === "over" && !LV.open) {
      restart();
    }
  });
  $("restartBtn").addEventListener("click", restart);
  $("resumeBtn").addEventListener("click", resume);
  pauseBtn.addEventListener("click", () => (state === "playing" ? pause() : resume()));
  soundBtn.addEventListener("click", () => { sound.toggle(); renderSound(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  window.addEventListener("blur", pause);

  function renderSound() {
    soundBtn.textContent = sound.muted ? "🔇" : "🔊";
    soundBtn.setAttribute("aria-label", sound.muted ? "Unmute sound" : "Mute sound");
  }

  // ───── Loop ─────
  function loop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  reset();
  renderSound();
  $("readyBest").textContent = best;
  readyScreen.classList.add("hidden");
  LV.show();
  resize();
  requestAnimationFrame((t) => { lastTime = t; loop(t); });
})();
