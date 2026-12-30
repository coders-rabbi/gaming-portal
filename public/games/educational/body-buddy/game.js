/* Body Buddy — game flow: home → world map → level (6 questions) → result. */
(function () {
  'use strict';
  var D = window.BB_DATA;
  var WORLDS = D.WORLDS, LPW = D.LEVELS_PER_WORLD, QN = D.QUESTIONS_PER_LEVEL;
  var TOTAL_LEVELS = WORLDS.length * LPW;
  var KEY = 'body-buddy-v1';

  function $(id) { return document.getElementById(id); }
  var BN = '০১২৩৪৫৬৭৮৯';
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[d]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ------------------------------------------------------------ progress */
  var save = { stars: {}, pts: {}, muted: false };
  try { var raw = JSON.parse(localStorage.getItem(KEY)); if (raw && typeof raw === 'object') { save.stars = raw.stars || {}; save.pts = raw.pts || {}; save.muted = !!raw.muted; } } catch (e) { /* fresh start */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
  function lkey(w, l) { return WORLDS[w].id + '-' + l; }
  function starsOf(w, l) { return save.stars[lkey(w, l)] || 0; }
  function totalStars() { var s = 0; for (var k in save.stars) s += save.stars[k]; return s; }
  function totalPts() { var s = 0; for (var k in save.pts) s += save.pts[k]; return s; }
  function levelsDone() { return Object.keys(save.stars).filter(function (k) { return save.stars[k] > 0; }).length; }
  function unlocked(w, l) { return l === 0 || starsOf(w, l - 1) > 0; }

  /* --------------------------------------------------------------- sound */
  var AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
  function tone(freq, dur, type, when, vol) {
    if (save.muted) return; var a = ac(); if (!a) return;
    var t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  var sfx = {
    tap: function () { tone(660, 0.08, 'triangle', 0, 0.1); },
    ok: function () { tone(660, 0.12, 'triangle'); tone(880, 0.14, 'triangle', 0.1); tone(1320, 0.2, 'triangle', 0.2); },
    no: function () { tone(220, 0.18, 'sawtooth', 0, 0.08); tone(180, 0.22, 'sawtooth', 0.12, 0.08); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.25, 'triangle', i * 0.13); }); }
  };
  function syncSnd() { Array.prototype.forEach.call(document.querySelectorAll('.sndBtn'), function (b) { b.textContent = save.muted ? '🔇' : '🔊'; }); }
  Array.prototype.forEach.call(document.querySelectorAll('.sndBtn'), function (b) {
    b.addEventListener('click', function () { save.muted = !save.muted; if (save.muted && window.speechSynthesis) speechSynthesis.cancel(); persist(); syncSnd(); sfx.tap(); });
  });
  syncSnd();

  /* -------------------------------------------------------------- speech */
  function say(bnText, enText) {
    if (save.muted || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      var voices = speechSynthesis.getVoices();
      var bnVoice = voices.filter(function (v) { return /^bn/i.test(v.lang); })[0];
      if (bnVoice && bnText) { var u1 = new SpeechSynthesisUtterance(bnText); u1.voice = bnVoice; u1.lang = bnVoice.lang; u1.rate = 0.9; speechSynthesis.speak(u1); }
      if (enText) { var u2 = new SpeechSynthesisUtterance(enText); u2.lang = 'en-US'; u2.rate = 0.9; speechSynthesis.speak(u2); }
    } catch (e) { /* no speech here */ }
  }

  /* ------------------------------------------------------------- screens */
  function show(id) {
    ['home', 'map', 'play', 'result'].forEach(function (s) { $(s).classList.toggle('hide', s !== id && !(id === 'result' && s === 'play')); });
    if (id !== 'play' && id !== 'result') hideSheet();
  }

  function renderHome() { $('homeStars').textContent = '⭐ ' + bn(totalStars()) + ' / ' + bn(TOTAL_LEVELS * 3); }

  function renderMap() {
    $('mapStars').textContent = '⭐ ' + bn(totalStars());
    var box = $('worlds'); box.innerHTML = '';
    var firstOpen = null;
    WORLDS.forEach(function (w, wi) {
      var card = el('div', 'world'); card.style.setProperty('--wc', w.color);
      card.innerHTML = '<div class="wTop"><div class="wEmoji">' + w.e + '</div><div class="wName">' + w.bn + '<small>' + w.en + '</small></div><span class="age">' + w.age + '</span></div>';
      var row = el('div', 'lvls');
      for (var l = 0; l < LPW; l++) {
        var open = unlocked(wi, l), st = starsOf(wi, l);
        var b = el('button', 'lv' + (open ? '' : ' lock'));
        b.type = 'button';
        b.innerHTML = open ? bn(l + 1) + '<span class="st">' + '★★★'.slice(0, st) + '<i>' + '★★★'.slice(st) + '</i></span>' : '🔒<span class="st" style="color:inherit">' + bn(l + 1) + '</span>';
        b.setAttribute('aria-label', w.en + ' level ' + (l + 1) + (open ? '' : ' locked'));
        if (open && st === 0 && !firstOpen) { firstOpen = b; b.classList.add('next'); }
        (function (wi2, l2, open2) {
          b.addEventListener('click', function () { sfx.tap(); if (open2) startLevel(wi2, l2); else toastLock(); });
        })(wi, l, open);
        row.appendChild(b);
      }
      card.appendChild(row); box.appendChild(card);
    });
  }
  function toastLock() { sfx.no(); }

  $('startBtn').addEventListener('click', function () { ac(); sfx.tap(); renderMap(); show('map'); });
  $('homeBtn').addEventListener('click', function () { sfx.tap(); renderHome(); show('home'); });
  $('backBtn').addEventListener('click', function () { sfx.tap(); clearTimeout(timer); if (window.speechSynthesis) speechSynthesis.cancel(); renderMap(); show('map'); });

  /* --------------------------------------------------------------- level */
  var G = null, timer = 0;

  function buildQuestions(w, l) {
    var d = l + 1, pool = WORLDS[w].pool;
    var exact = shuffle(pool.filter(function (q) { return q.d === d; }));
    var lower = shuffle(pool.filter(function (q) { return q.d < d; }));
    var higher = shuffle(pool.filter(function (q) { return q.d > d; }));
    var take = d === 1 ? QN : 4;
    var out = exact.slice(0, take);
    out = out.concat(shuffle(lower.concat(exact.slice(take)))).slice(0, QN);
    if (out.length < QN) out = out.concat(higher).slice(0, QN);
    return shuffle(out);
  }

  function startLevel(w, l) {
    G = { w: w, l: l, qs: buildQuestions(w, l), i: 0, miss: 0, firstTry: 0, pts: 0, results: [] };
    var W = WORLDS[w];
    $('lvlName').innerHTML = W.e + ' ' + W.bn + ' · লেভেল ' + bn(l + 1) + '<small>' + W.en + ' · Level ' + (l + 1) + '</small>';
    $('pts').textContent = '0';
    show('play');
    nextQuestion();
  }

  function renderDots() {
    var box = $('dots'); box.innerHTML = '';
    for (var i = 0; i < QN; i++) {
      var r = G.results[i];
      box.appendChild(el('i', r === 2 ? 'done' : r === 1 ? 'half' : i === G.i ? 'cur' : ''));
    }
  }

  function nextQuestion() {
    hideSheet();
    if (G.i >= G.qs.length) { finishLevel(); return; }
    var q = G.q = G.qs[G.i];
    G.tries = 0; G.locked = false;
    renderDots();
    $('pbn').textContent = q.bn; $('pen').textContent = q.en;
    var stage = $('stage'); stage.innerHTML = '';
    if (q.t === 'tap') renderTap(q, stage); else renderPick(q, stage);
  }

  $('sayBtn').addEventListener('click', function () { if (G && G.q) say(G.q.bn, G.q.en + (G.q.sort ? '. ' + G.q.item.en : '')); });

  /* tap on the picture */
  function renderTap(q, stage) {
    var wrap = el('div', 'figWrap' + (q.fig === 'xray' ? ' xrayBg' : ''), D.FIG[q.fig]);
    stage.appendChild(wrap);
    var svg = wrap.querySelector('svg');
    svg.addEventListener('pointerdown', function (ev) {
      if (G.locked) return;
      var t = ev.target.closest && ev.target.closest('[data-part]');
      var rect = wrap.getBoundingClientRect();
      var x = ev.clientX - rect.left, y = ev.clientY - rect.top;
      if (!t) { sfx.tap(); tag(wrap, x, y, 'no', '🤔 আবার খোঁজো • Try again'); return; }
      var parts = [t.getAttribute('data-part')].concat((t.getAttribute('data-in') || '').split(' ').filter(Boolean));
      var name = D.PARTS[parts[0]];
      if (parts.indexOf(q.part) >= 0) {
        mark(svg, q.part, 'hl');
        tag(wrap, x, y, 'ok', '✓ ' + q.word.bn + ' • ' + q.word.en);
        correct(q.word.fact);
      } else {
        tag(wrap, x, y, 'no', '✗ এটা ' + name.bn + ' • ' + name.en);
        wrong(function () { mark(svg, q.part, 'reveal'); });
      }
    });
  }
  function mark(svg, part, cls) {
    Array.prototype.forEach.call(svg.querySelectorAll('[data-part="' + part + '"]'), function (n) {
      n.classList.remove(cls); void n.getBoundingClientRect(); n.classList.add(cls);
    });
  }
  function tag(wrap, x, y, kind, text) {
    var old = wrap.querySelector('.tag2'); if (old) old.remove();
    var t = el('div', 'tag2 ' + kind, text);
    wrap.appendChild(t);
    var w = t.offsetWidth, W = wrap.clientWidth;
    x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x));
    t.style.left = x + 'px'; t.style.top = Math.max(t.offsetHeight + 6, y) + 'px';
    clearTimeout(t._t); t._t = setTimeout(function () { t.remove(); }, kind === 'ok' ? 2600 : 1600);
  }

  /* choose an answer */
  function renderPick(q, stage) {
    var opts;
    if (q.n) {
      var right = q.opts.filter(function (o) { return o.id === q.ans; })[0];
      opts = shuffle([right].concat(shuffle(q.opts.filter(function (o) { return o.id !== q.ans; })).slice(0, q.n - 1)));
    } else opts = q.sort ? q.opts : shuffle(q.opts);
    var grid = el('div', 'opts');
    opts.forEach(function (o) {
      var b = el('button', 'opt', '<span class="e">' + o.e + '</span><span class="b">' + o.bn + '</span><span class="n">' + o.en + '</span>');
      b.type = 'button'; b.dataset.id = o.id;
      b.addEventListener('click', function () {
        if (G.locked || b.classList.contains('wrong')) return;
        if (o.id === q.ans) { b.classList.add('right'); correct(q.fact); }
        else { b.classList.add('wrong'); wrong(function () { var r = grid.querySelector('[data-id="' + q.ans + '"]'); if (r) r.classList.add('reveal'); }); }
      });
      grid.appendChild(b);
    });
    if (q.sort) {
      var wrap = el('div', 'sortWrap');
      wrap.appendChild(el('div', 'item', '<div class="e">' + q.item.e + '</div><div class="b">' + q.item.bn + '</div><div class="n">' + q.item.en + '</div>'));
      wrap.appendChild(grid); stage.appendChild(wrap);
    } else stage.appendChild(grid);
  }

  /* answers */
  var CHEERS = [['দারুণ!', 'Great!'], ['একদম ঠিক!', 'Exactly right!'], ['বাহ!', 'Wow!'], ['সাবাশ!', 'Well done!'], ['চমৎকার!', 'Excellent!']];
  function correct(fact) {
    G.locked = true; sfx.ok();
    var first = G.tries === 0;
    G.results[G.i] = first ? 2 : 1;
    if (first) G.firstTry++;
    G.pts += first ? 10 : 4;
    $('pts').textContent = G.pts;
    renderDots();
    var c = CHEERS[Math.floor(Math.random() * CHEERS.length)];
    if (fact) {
      showSheet('✓ ' + c[0] + ' ' + c[1], '💡 ' + fact[0], fact[1]);
    } else {
      timer = setTimeout(advance, 1100);
    }
  }
  function wrong(reveal) {
    G.tries++; G.miss++; sfx.no();
    var p = $('prompt'); p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake');
    if (G.tries >= 2) reveal();
  }
  function advance() { clearTimeout(timer); G.i++; nextQuestion(); }

  function showSheet(h, b, e) { $('sh').textContent = h; $('sbn').textContent = b; $('sen').textContent = e; $('sheet').classList.add('show'); }
  function hideSheet() { $('sheet').classList.remove('show'); }
  $('nextBtn').addEventListener('click', function () { sfx.tap(); if (G && G.locked) advance(); });

  /* -------------------------------------------------------------- result */
  function finishLevel() {
    var stars = G.miss === 0 ? 3 : G.miss <= 2 ? 2 : 1;
    var pts = G.pts + stars * 10;
    var k = lkey(G.w, G.l);
    var prevStars = save.stars[k] || 0;
    save.stars[k] = Math.max(prevStars, stars);
    save.pts[k] = Math.max(save.pts[k] || 0, pts);
    persist();
    if (window.KiduLand) window.KiduLand.reportScore(totalPts(), { level: levelsDone() });

    var s = '';
    for (var i = 0; i < 3; i++) s += '<span class="' + (i < stars ? 'on' : '') + '" style="animation-delay:' + (0.15 + i * 0.25) + 's">★</span>';
    $('resStars').innerHTML = s;
    var titles = { 3: ['অসাধারণ!', 'Perfect — no mistakes!'], 2: ['খুব ভালো!', 'Very good!'], 1: ['ভালো হয়েছে!', 'Good try — play again for 3 stars!'] };
    $('resTitle').textContent = titles[stars][0];
    $('resSub').textContent = titles[stars][1] + ' · ' + bn(G.firstTry) + '/' + bn(QN) + ' প্রথমবারেই ঠিক';
    $('resPts').textContent = '⭐ ' + pts + ' points';
    var nxt = nextLevelOf(G.w, G.l);
    $('resNext').classList.toggle('hide', !nxt);
    $('resNext').innerHTML = nxt && nxt.w !== G.w ? 'পরের জগৎ ▶ <small>' + WORLDS[nxt.w].e + ' ' + WORLDS[nxt.w].en + '</small>' : 'পরের লেভেল ▶ <small>Next level</small>';
    show('result');
    sfx.win();
    if (stars === 3) confetti();
  }
  function nextLevelOf(w, l) {
    if (l + 1 < LPW) return { w: w, l: l + 1 };
    for (var i = 1; i <= WORLDS.length; i++) {
      var ww = (w + i) % WORLDS.length;
      for (var ll = 0; ll < LPW; ll++) if (unlocked(ww, ll) && starsOf(ww, ll) === 0) return { w: ww, l: ll };
    }
    return null;
  }
  $('resNext').addEventListener('click', function () { sfx.tap(); var n = nextLevelOf(G.w, G.l); if (n) startLevel(n.w, n.l); });
  $('resAgain').addEventListener('click', function () { sfx.tap(); startLevel(G.w, G.l); });
  $('resMap').addEventListener('click', function () { sfx.tap(); renderMap(); show('map'); });

  function confetti() {
    var bits = ['🫀', '🧠', '🦴', '⭐', '💪', '🍎', '🎉'];
    for (var i = 0; i < 22; i++) {
      var c = el('div', 'confetti', bits[i % bits.length]);
      c.style.left = Math.random() * 100 + 'vw';
      c.style.animationDuration = (2 + Math.random() * 2) + 's';
      c.style.animationDelay = Math.random() * 0.6 + 's';
      document.body.appendChild(c);
      setTimeout(function (n) { n.remove(); }.bind(null, c), 4800);
    }
  }

  // the site shows the saved best; local progress drives the map
  renderHome();
})();
