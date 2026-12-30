(() => {
  "use strict";

  // Logical playfield; scaled to fit the stage.
  const W = 800;
  const H = 600;
  const ROWS = 6;
  const COLS = 10;
  const BRICK_GAP = 6;
  const BRICK_TOP = 70;
  const BRICK_H = 24;
  const SIDE = 30;
  const PADDLE_W = 120;
  const PADDLE_H = 14;
  const PADDLE_Y = H - 44;
  const PADDLE_SPEED = 720;
  const BALL_R = 8;
  const BALL_SPEED = 400;
  const BALL_MAX = 680;
  const START_LIVES = 3;
  const ROW_STYLE = [
    { color: "#f472b6", glow: "rgba(244,114,182,0.7)", points: 60 },
    { color: "#fb923c", glow: "rgba(251,146,60,0.7)", points: 50 },
    { color: "#facc15", glow: "rgba(250,204,21,0.7)", points: 40 },
    { color: "#a3e635", glow: "rgba(163,230,53,0.7)", points: 30 },
    { color: "#38bdf8", glow: "rgba(56,189,248,0.7)", points: 20 },
    { color: "#8b5cf6", glow: "rgba(139,92,246,0.7)", points: 10 },
  ];
  const BEST_KEY = "breakout:best";
  const MUTE_KEY = "breakout:muted";

  const $ = (id) => document.getElementById(id);
  const canvas = $("game");
  const ctx = canvas.getContext("2d");
  const stage = $("stage");
  const scoreEl = $("score");
  const bestEl = $("best");
  const livesEl = $("lives");
  const startScreen = $("startScreen");
  const pauseScreen = $("pauseScreen");
  const endScreen = $("endScreen");
  const launchHint = $("launchHint");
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
    function tone(f, dur, type = "square", vol = 0.05, f2 = null, delay = 0) {
      if (muted) return;
      const a = ensure(); if (!a) return;
      const t = a.currentTime + delay;
      const o = a.createOscillator(); const g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
    }
    return {
      unlock: ensure,
      paddle() { tone(300, 0.07, "square", 0.05); },
      wall() { tone(200, 0.04, "square", 0.03); },
      brick(row) { tone(880 - row * 70, 0.08, "square", 0.045); },
      lose() { tone(400, 0.5, "sawtooth", 0.05, 80); },
      win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, "triangle", 0.07, null, i * 0.1)); },
      launch() { tone(500, 0.1, "triangle", 0.05, 900); },
      get muted() { return muted; },
      toggle() { muted = !muted; store.set(MUTE_KEY, muted ? "1" : "0"); },
    };
  })();

  // ───── State ─────
  let state = "menu"; // menu | serve | playing | paused | over | won
  let pausedFrom = "playing";
  let bricks = [];
  let paddle = { x: W / 2 - PADDLE_W / 2, w: PADDLE_W, vx: 0 };
  let ball = { x: W / 2, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0, speed: BALL_SPEED };
  let trail = [];
  let particles = [];
  let score = 0;
  let lives = START_LIVES;
  let best = Number(store.get(BEST_KEY)) || 0;
  let keys = { left: false, right: false };
  let pointerX = null;
  let scale = 1, dpr = 1;
  let lastTime = performance.now();
  let shake = 0;

  // ───── Levels ─────
  let level = 0;
  const SHAPES = [() => true, (r, c) => (r + c) % 2 === 0, (r, c) => Math.abs(c - 4.5) <= r + 1.5, (r, c) => c % 3 !== 1, (r, c) => Math.abs(c - 4.5) + Math.abs(r - 2.5) <= 5];
  const LEVEL_NAMES = ["Warm up", "Checkers", "Pyramid", "Columns", "Diamond"];
  const LV = window.LvMap({ id: "breakout", title: "Breakout levels", levels: Array.from({ length: 20 }, (_, i) => LEVEL_NAMES[i % 5] + (i >= 5 ? " " + (Math.floor(i / 5) + 1) : "")), onPlay: (i) => newGame(i) });

  function buildBricks() {
    bricks = [];
    const bw = (W - SIDE * 2 - BRICK_GAP * (COLS - 1)) / COLS;
    const rows = Math.min(ROWS, 4 + Math.floor(level / 3)), tough = level >= 1 ? Math.ceil(rows / 2) : 0, shape = SHAPES[level % SHAPES.length];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!shape(r, c)) continue;
        bricks.push({ x: SIDE + c * (bw + BRICK_GAP), y: BRICK_TOP + r * (BRICK_H + BRICK_GAP), w: bw, h: BRICK_H, row: r, alive: true, hit: 0, hp: r < tough ? 2 : 1 });
      }
    }
  }

  function newGame(i) {
    if (typeof i === "number") level = i;
    LV.hide();
    sound.unlock();
    score = 0;
    lives = START_LIVES;
    buildBricks();
    particles = [];
    paddle.x = W / 2 - PADDLE_W / 2;
    serve();
    hide(startScreen); hide(endScreen); hide(pauseScreen);
    updateHud();
  }

  function serve() {
    state = "serve";
    ball.speed = Math.min(BALL_MAX - 40, BALL_SPEED * (1 + level * 0.03));
    ball.vx = 0; ball.vy = 0;
    trail = [];
    show(launchHint);
  }

  function launch() {
    if (state !== "serve") return;
    const angle = (-Math.PI / 2) + (Math.random() * 0.6 - 0.3);
    ball.vx = Math.cos(angle) * ball.speed;
    ball.vy = Math.sin(angle) * ball.speed;
    state = "playing";
    hide(launchHint);
    sound.launch();
  }

  function pause() {
    if (state !== "playing" && state !== "serve") return;
    pausedFrom = state;
    state = "paused";
    show(pauseScreen);
    pauseBtn.textContent = "▶";
    pauseBtn.setAttribute("aria-label", "Resume");
  }
  function resume() {
    if (state !== "paused") return;
    state = pausedFrom;
    hide(pauseScreen);
    pauseBtn.textContent = "❚❚";
    pauseBtn.setAttribute("aria-label", "Pause");
    lastTime = performance.now();
  }

  function end(won) {
    state = won ? "won" : "over";
    hide(launchHint);
    const isBest = score > best;
    if (isBest) { best = score; store.set(BEST_KEY, String(best)); }
    $("endTitle").textContent = won ? "You cleared it!" : "Game over";
    $("finalScore").textContent = score;
    $("newBest").classList.toggle("hidden", !isBest || score === 0);
    if (won) sound.win();
    updateHud();
    if (window.KiduLand) KiduLand.reportScore(score, { level: level + 1 });
    setTimeout(() => (won ? LV.win(level, lives >= START_LIVES ? 3 : lives >= 2 ? 2 : 1) : LV.lose(level, "Score: " + score + ". The ball got away!")), won ? 600 : 400);
  }

  const lvlEl = document.getElementById("lvl");
  function updateHud() {
    scoreEl.textContent = score;
    bestEl.textContent = Math.max(best, score);
    livesEl.textContent = "♥".repeat(lives) + "♡".repeat(Math.max(0, START_LIVES - lives));
    if (lvlEl) lvlEl.textContent = level + 1;
    livesEl.setAttribute("aria-label", `${lives} ${lives === 1 ? "life" : "lives"}`);
  }

  // ───── Update ─────
  function update(dt) {
    // Paddle
    if (state === "serve" || state === "playing") {
      if (keys.left || keys.right) {
        pointerX = null;
        paddle.x += (keys.right - keys.left) * PADDLE_SPEED * dt;
      } else if (pointerX !== null) {
        paddle.x += (pointerX - paddle.w / 2 - paddle.x) * Math.min(1, dt * 25);
      }
      paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));
    }

    if (state === "serve") {
      ball.x = paddle.x + paddle.w / 2;
      ball.y = PADDLE_Y - BALL_R - 1;
    }

    if (state === "playing") {
      // Sub-step so a fast ball can't tunnel through bricks.
      const dist = Math.hypot(ball.vx, ball.vy) * dt;
      const steps = Math.max(1, Math.ceil(dist / (BALL_R * 0.75)));
      for (let i = 0; i < steps && state === "playing"; i++) stepBall(dt / steps);
      trail.push({ x: ball.x, y: ball.y });
      if (trail.length > 12) trail.shift();
    }

    for (const p of particles) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 600 * dt;
      p.life -= dt * 1.6;
    }
    particles = particles.filter((p) => p.life > 0);
    for (const b of bricks) if (b.hit > 0) b.hit -= dt * 4;
  }

  function stepBall(dt) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Walls
    if (ball.x - BALL_R < 0) { ball.x = BALL_R; ball.vx = Math.abs(ball.vx); sound.wall(); }
    if (ball.x + BALL_R > W) { ball.x = W - BALL_R; ball.vx = -Math.abs(ball.vx); sound.wall(); }
    if (ball.y - BALL_R < 0) { ball.y = BALL_R; ball.vy = Math.abs(ball.vy); sound.wall(); }

    // Fell out
    if (ball.y - BALL_R > H) {
      lives--;
      shake = 14;
      sound.lose();
      updateHud();
      if (lives <= 0) end(false); else serve();
      return;
    }

    // Paddle: angle depends on where the ball hits.
    if (ball.vy > 0 && ball.y + BALL_R >= PADDLE_Y && ball.y + BALL_R <= PADDLE_Y + PADDLE_H + 10 &&
        ball.x >= paddle.x - BALL_R && ball.x <= paddle.x + paddle.w + BALL_R) {
      const hit = ((ball.x - paddle.x) / paddle.w) * 2 - 1; // -1..1
      const angle = Math.max(-1, Math.min(1, hit)) * (Math.PI / 3); // up to 60°
      ball.vx = Math.sin(angle) * ball.speed;
      ball.vy = -Math.cos(angle) * ball.speed;
      ball.y = PADDLE_Y - BALL_R;
      sound.paddle();
    }

    // Bricks
    for (const b of bricks) {
      if (!b.alive) continue;
      const nx = Math.max(b.x, Math.min(ball.x, b.x + b.w));
      const ny = Math.max(b.y, Math.min(ball.y, b.y + b.h));
      const dx = ball.x - nx;
      const dy = ball.y - ny;
      if (dx * dx + dy * dy > BALL_R * BALL_R) continue;

      // Reflect on the axis of least penetration.
      const overlapX = Math.min(ball.x + BALL_R - b.x, b.x + b.w - (ball.x - BALL_R));
      const overlapY = Math.min(ball.y + BALL_R - b.y, b.y + b.h - (ball.y - BALL_R));
      if (overlapX < overlapY) {
        ball.vx = ball.x < b.x + b.w / 2 ? -Math.abs(ball.vx) : Math.abs(ball.vx);
      } else {
        ball.vy = ball.y < b.y + b.h / 2 ? -Math.abs(ball.vy) : Math.abs(ball.vy);
      }

      // Tough bricks crack first and break on the second hit.
      if (b.hp > 1) { b.hp--; b.hit = 1; score += 5; sound.brick(b.row); break; }
      b.alive = false;
      score += ROW_STYLE[b.row].points;
      sound.brick(b.row);
      burst(b);
      // Speed up slightly with every brick.
      ball.speed = Math.min(BALL_MAX, ball.speed + 4);
      const k = ball.speed / Math.hypot(ball.vx, ball.vy);
      ball.vx *= k; ball.vy *= k;
      // Avoid near-horizontal loops.
      if (Math.abs(ball.vy) < ball.speed * 0.25) {
        ball.vy = Math.sign(ball.vy || -1) * ball.speed * 0.25;
        ball.vx = Math.sign(ball.vx) * Math.sqrt(ball.speed ** 2 - ball.vy ** 2);
      }
      updateHud();
      if (bricks.every((x) => !x.alive)) end(true);
      break;
    }
  }

  function burst(b) {
    const style = ROW_STYLE[b.row];
    for (let i = 0; i < 16; i++) {
      particles.push({
        x: b.x + Math.random() * b.w,
        y: b.y + Math.random() * b.h,
        vx: (Math.random() - 0.5) * 320,
        vy: (Math.random() - 0.8) * 260,
        life: 1,
        color: style.color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  // ───── Draw ─────
  function draw() {
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      shake *= 0.86;
      if (shake < 0.5) shake = 0;
    }

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#1C2540");
    bg.addColorStop(1, "#101426");
    ctx.fillStyle = bg;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // Grid backdrop
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Bricks
    for (const b of bricks) {
      if (!b.alive) continue;
      const st = ROW_STYLE[b.row];
      ctx.save();
      ctx.shadowColor = st.glow;
      ctx.shadowBlur = 14;
      ctx.fillStyle = st.color;
      roundRect(b.x, b.y, b.w, b.h, 6);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      roundRect(b.x + 3, b.y + 3, b.w - 6, 5, 3);
      ctx.fill();
      if (b.hp > 1) { ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2.5; roundRect(b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, 5); ctx.stroke(); }
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Paddle
    ctx.save();
    ctx.shadowColor = "rgba(139,92,246,0.9)";
    ctx.shadowBlur = 20;
    const pg = ctx.createLinearGradient(paddle.x, 0, paddle.x + paddle.w, 0);
    pg.addColorStop(0, "#f472b6");
    pg.addColorStop(1, "#8b5cf6");
    ctx.fillStyle = pg;
    roundRect(paddle.x, PADDLE_Y, paddle.w, PADDLE_H, 7);
    ctx.fill();
    ctx.restore();

    // Ball trail + glow
    trail.forEach((t, i) => {
      ctx.globalAlpha = (i / trail.length) * 0.35;
      ctx.fillStyle = "#ddd6fe";
      ctx.beginPath();
      ctx.arc(t.x, t.y, BALL_R * (i / trail.length), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (state !== "menu" && state !== "over") {
      ctx.save();
      ctx.shadowColor = "#fff";
      ctx.shadowBlur = 24;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ───── Layout ─────
  function resize() {
    const pad = 8;
    const sw = stage.clientWidth - pad * 2;
    const sh = stage.clientHeight - pad * 2;
    scale = Math.max(0.2, Math.min(sw / W, sh / H));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = `${Math.floor(W * scale)}px`;
    canvas.style.height = `${Math.floor(H * scale)}px`;
    canvas.width = Math.floor(W * scale * dpr);
    canvas.height = Math.floor(H * scale * dpr);
  }
  new ResizeObserver(resize).observe(stage);

  // ───── Input ─────
  function toLogicalX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * W;
  }

  stage.addEventListener("pointermove", (e) => { pointerX = toLogicalX(e.clientX); });
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    pointerX = toLogicalX(e.clientX);
    if (state === "serve") launch();
  });

  const LEFT = ["ArrowLeft", "KeyA"];
  const RIGHT = ["ArrowRight", "KeyD"];
  document.addEventListener("keydown", (e) => {
    if (LV.open) return;
    if (LEFT.includes(e.code)) { keys.left = true; e.preventDefault(); }
    else if (RIGHT.includes(e.code)) { keys.right = true; e.preventDefault(); }
    else if (e.code === "Space" || e.code === "ArrowUp") {
      e.preventDefault();
      if (state === "serve") launch();
      else if (state === "menu") LV.show();
      else if (state === "paused") resume();
    } else if (e.code === "KeyP" || e.code === "Escape") {
      if (state === "paused") resume(); else pause();
    } else if (e.code === "Enter" && (state === "menu" || state === "over" || state === "won")) {
      e.preventDefault();
      if (state === "menu") LV.show(); else newGame();
    }
  });
  document.addEventListener("keyup", (e) => {
    if (LEFT.includes(e.code)) keys.left = false;
    if (RIGHT.includes(e.code)) keys.right = false;
  });

  $("startBtn").addEventListener("click", () => LV.show());
  $("restartBtn").addEventListener("click", () => newGame());
  $("resumeBtn").addEventListener("click", resume);
  pauseBtn.addEventListener("click", () => (state === "paused" ? resume() : pause()));
  soundBtn.addEventListener("click", () => { sound.toggle(); renderSound(); });
  function renderSound() {
    soundBtn.textContent = sound.muted ? "🔇" : "🔊";
    soundBtn.setAttribute("aria-label", sound.muted ? "Unmute sound" : "Mute sound");
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  window.addEventListener("blur", () => { keys.left = keys.right = false; pause(); });

  function show(el) { el.classList.remove("hidden"); }
  function hide(el) { el.classList.add("hidden"); }

  // ───── Loop ─────
  function loop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    if (state !== "paused") update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  buildBricks();
  updateHud();
  renderSound();
  resize();
  requestAnimationFrame((t) => { lastTime = t; loop(t); });
})();
