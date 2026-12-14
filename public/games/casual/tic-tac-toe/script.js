(() => {
  "use strict";

  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const PIECES = { cat: ["🐱", "🐶"], fruit: ["🍓", "🍋"], space: ["🚀", "🌟"] };
  const ROUNDS = 3; // first to win 2, or best of 3 rounds

  const $ = (id) => document.getElementById(id);
  const boardEl = $("board"), turnEl = $("turn"), tallyEl = $("tally");

  let cells, board, turn, vs, level, pcs, score, round, busy, starter;

  const game = Kit.create({
    id: "tic-tac-toe",
    title: "Tic Tac Toe Friends",
    emoji: "⭕",
    subtitle: "Get three in a row to win!",
    instructions: [
      "Take turns putting your piece on the board.",
      "Get <b>three in a row</b>: across, down or corner to corner.",
      "Play " + ROUNDS + " rounds against Robo the robot 🤖 or a friend.",
    ],
    levels: Array.from({ length: 20 }, (_, i) => ({ vs: "robot", level: "hard", miss: +Math.max(0, 0.85 - i * 0.045).toFixed(2), name: i < 6 ? "Sleepy Robo" : i < 12 ? "Clever Robo" : i < 17 ? "Smart Robo" : "Super Robo" })),
    options: [
      { id: "vs", label: "Play with", default: "robot", choices: [{ value: "robot", label: "🤖 Robo" }, { value: "friend", label: "🧑‍🤝‍🧑 A friend" }] },
      { id: "level", label: "Robo is", default: "easy", choices: [{ value: "easy", label: "😊 Easy" }, { value: "medium", label: "🙂 Medium" }, { value: "hard", label: "🧠 Clever" }] },
      { id: "pieces", label: "Pieces", default: "cat", choices: Object.entries(PIECES).map(([k, v]) => ({ value: k, label: v.join(" ") })) },
    ],
    hud: [{ id: "round", label: "Round", icon: "🎯", value: "1/" + ROUNDS }, { id: "you", label: "Wins", icon: "🏆", value: 0 }],
    onStart(opts) {
      vs = opts.vs; level = opts.level; pcs = PIECES[opts.pieces];
      score = [0, 0, 0]; // p1, p2, draws
      round = 0; starter = 0;
      buildBoard();
      newRound();
      game.listen(document, "keydown", (e) => {
        const n = Number(e.key);
        if (n >= 1 && n <= 9) { const map = [6, 7, 8, 3, 4, 5, 0, 1, 2]; play(map[n - 1], true); }
      });
    },
  });

  function buildBoard() {
    boardEl.innerHTML = "";
    cells = [];
    for (let i = 0; i < 9; i++) {
      const b = Kit.el("button", "cell", "");
      b.type = "button";
      b.dataset.i = i;
      b.setAttribute("aria-label", "Square " + (i + 1));
      b.addEventListener("click", () => play(i, true));
      boardEl.appendChild(b);
      cells.push(b);
    }
  }

  function names(p) { return vs === "robot" ? (p === 0 ? "You" : "Robo 🤖") : "Player " + (p + 1); }

  function newRound() {
    board = Array(9).fill(null);
    busy = false;
    cells.forEach((c) => { c.innerHTML = ""; c.disabled = false; c.classList.remove("win"); c.setAttribute("aria-label", "Empty square " + (Number(c.dataset.i) + 1)); });
    turn = starter;
    game.set("round", round + 1 + "/" + ROUNDS);
    drawTally();
    showTurn();
    if (vs === "robot" && turn === 1) robotMove();
  }

  function showTurn() {
    turnEl.textContent = (vs === "robot" && turn === 0 ? "Your turn " : names(turn) + "'s turn ") + pcs[turn];
  }

  function drawTally() {
    tallyEl.innerHTML = "<span>" + pcs[0] + " " + names(0) + ": " + score[0] + "</span><span>" + pcs[1] + " " + names(1) + ": " + score[1] + "</span><span>🤝 Draws: " + score[2] + "</span>";
    game.set("you", score[0]);
  }

  function play(i, human) {
    if (game.state !== "playing" || busy || board[i] !== null) return;
    if (human && vs === "robot" && turn === 1) return;
    board[i] = turn;
    cells[i].innerHTML = '<span class="pc">' + pcs[turn] + "</span>";
    cells[i].disabled = true;
    cells[i].setAttribute("aria-label", "Square " + (i + 1) + ": " + pcs[turn]);
    game.sfx(turn === 0 ? "pop" : "bubble");
    const line = winner(board);
    if (line) return endRound(turn, line);
    if (board.every((c) => c !== null)) return endRound(-1);
    turn = 1 - turn;
    showTurn();
    if (vs === "robot" && turn === 1) robotMove();
  }

  function robotMove() {
    busy = true;
    turnEl.textContent = "Robo is thinking… 🤖";
    game.after(650, () => {
      busy = false;
      play(choose(), false);
    });
  }

  function winner(b) {
    for (const l of LINES) if (b[l[0]] !== null && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return l;
    return null;
  }

  function empty(b) { return b.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0); }

  function choose() {
    const free = empty(board);
    const r = Math.random();
    if (game.opts.miss != null) { if (r < game.opts.miss) return Kit.pick(free); }
    else if (level === "easy" && r < 0.7) return Kit.pick(free);
    if (level === "medium" && r < 0.3) return Kit.pick(free);
    if (level !== "hard") {
      // win if possible, else block, else centre / random
      for (const p of [1, 0]) for (const i of free) { const b = board.slice(); b[i] = p; if (winner(b)) return i; }
      if (board[4] === null) return 4;
      return Kit.pick(free);
    }
    let best = -Infinity, moves = [];
    for (const i of free) {
      const b = board.slice(); b[i] = 1;
      const s = minimax(b, 0, 0);
      if (s > best) { best = s; moves = [i]; } else if (s === best) moves.push(i);
    }
    return Kit.pick(moves);
  }

  function minimax(b, p, depth) {
    const w = winner(b);
    if (w) return b[w[0]] === 1 ? 10 - depth : depth - 10;
    const free = empty(b);
    if (!free.length) return 0;
    let best = p === 1 ? -Infinity : Infinity;
    for (const i of free) {
      b[i] = p;
      const s = minimax(b, 1 - p, depth + 1);
      b[i] = null;
      best = p === 1 ? Math.max(best, s) : Math.min(best, s);
    }
    return best;
  }

  function endRound(p, line) {
    busy = true;
    cells.forEach((c) => (c.disabled = true));
    if (line) line.forEach((i) => cells[i].classList.add("win"));
    if (p === -1) { score[2]++; turnEl.textContent = "It's a draw! 🤝"; game.sfx("flip"); }
    else {
      score[p]++;
      const you = vs === "friend" || p === 0;
      turnEl.textContent = (vs === "robot" ? (p === 0 ? "You win this round! 🎉" : "Robo wins this round! Good try! 🤖") : names(p) + " wins this round! 🎉");
      game.sfx(you ? "correct" : "wrong");
    }
    drawTally();
    round++;
    starter = 1 - starter;
    const decided = score[0] >= 2 || score[1] >= 2;
    game.after(1800, () => (round >= ROUNDS || decided ? finish() : newRound()));
  }

  function finish() {
    const [a, b, d] = score;
    const stats = [[names(0), a], [names(1), b], ["Draws", d]];
    if (vs === "friend") {
      game.win({ emoji: a === b ? "🤝" : a > b ? pcs[0] : pcs[1], title: a === b ? "It's a tie!" : names(a > b ? 0 : 1) + " wins!", message: "Great game, both of you!", stars: 3, stats });
    } else if (a > b) game.win({ emoji: "🏆", title: "You beat Robo!", message: "Brilliant thinking!", stars: level === "hard" ? 3 : level === "medium" ? 2 : 1 + (b === 0 ? 1 : 0), stats });
    else if (a === b) game.win({ emoji: "🤝", title: "It's a tie!", message: "You and Robo are evenly matched!", stars: 1, stats });
    else game.over({ emoji: "🤖", title: "Robo wins this time", message: "Tip: try to take the middle square, and block Robo's rows!", stars: 0, stats });
  }

  game.test = { board: () => board.slice(), turn: () => turn, busy: () => busy };
})();
