/*
 * BrightPlay level kit — shared by every game.
 *
 *   const LV = GameLevels.create({
 *     id: 'car-racing',          // progress is saved in localStorage under this id
 *     total: 20,                 // number of levels
 *     theme: 'road',             // road | space | ocean | sky | garden | forest | city | candy | lab | sports | school | night
 *     layout: 'horizontal',      // vertical (winding map, default) | horizontal (side-scrolling map) | grid
 *     title: '🗺️ রুট ম্যাপ',
 *     names: ['ঢাকা', ...],      // optional label under each node
 *     goal: (n) => 'text',       // optional goal line shown in the level card
 *     onPlay: (n) => {},         // start level n (1-based)
 *     onClose: () => {},         // optional: show a close button that returns to the game's own menu
 *   });
 *   LV.open();                   // show the level map
 *   LV.win(stars, note);         // level finished (stars 1..3), unlocks the next one
 *   LV.lose(note);               // level failed
 *   LV.level                     // current level (1-based)
 *   LV.ramp(a, b, [n])           // value from a (level 1) to b (last level)
 *   LV.setChip(text)             // small "লেভেল n" badge while playing (false hides)
 */
(function () {
  'use strict';
  if (window.GameLevels) return;

  // KiduLand score saving: load the bridge next to this file, once.
  var scoreSrc = document.currentScript && document.currentScript.src
    ? document.currentScript.src.replace(/levels\.js(\?.*)?$/, 'kiduland-score.js') : '';
  var scoreTag = null;
  if (window.parent !== window && !window.KiduLand && scoreSrc) {
    scoreTag = document.createElement('script');
    scoreTag.src = scoreSrc;
    (document.head || document.documentElement).appendChild(scoreTag);
  }
  function reportScore(score, level) {
    function go() { if (window.KiduLand) window.KiduLand.reportScore(score, { level: level }); }
    if (window.KiduLand) go();
    else if (scoreTag) scoreTag.addEventListener('load', go);
  }

  var THEMES = {
    road: { bg: 'linear-gradient(180deg,#a8e07a 0%,#6cc24a 55%,#4fa23a 100%)', road: '#5b616b', edge: '#3c4048', dash: '#ffe066', dashArr: '14 12', deco: ['🌳', '🌴', '🏡', '🌾', '🌲', '🏠', '⛽', '🐄'], node: '#ff4d6d', ink: '#173b12', pin: true },
    space: { bg: 'radial-gradient(circle at 30% 20%,#3b2a7a 0%,#141a4a 45%,#070a22 100%)', road: 'rgba(255,255,255,.18)', edge: 'rgba(255,255,255,.08)', dash: 'rgba(255,255,255,.75)', dashArr: '2 14', deco: ['✨', '⭐', '🪐', '☄️', '🌙', '🛰️', '🌟'], node: '#8b5cf6', ink: '#ffffff', planet: true },
    ocean: { bg: 'linear-gradient(180deg,#7fe0ff 0%,#2aa7e0 50%,#0f5fa8 100%)', road: '#f4e2a6', edge: '#d8bd72', dash: '#ffffff', dashArr: '3 12', deco: ['🐟', '🐠', '🐚', '🐙', '⛵', '🐡', '🦀', '🌊'], node: '#ff8a3d', ink: '#06324f' },
    sky: { bg: 'linear-gradient(180deg,#d9f1ff 0%,#9fd8ff 55%,#6bbcff 100%)', road: 'rgba(255,255,255,.85)', edge: 'rgba(255,255,255,.4)', dash: '#7cc0ff', dashArr: '4 12', deco: ['☁️', '🕊️', '🎈', '☀️', '🪁', '🌈'], node: '#ff5fa2', ink: '#0d3b66' },
    garden: { bg: 'linear-gradient(180deg,#fff0f7 0%,#e3f8d8 55%,#bfeeb0 100%)', road: '#f6c96b', edge: '#dda544', dash: '#fff6d6', dashArr: '10 10', deco: ['🌸', '🌼', '🦋', '🍄', '🌷', '🐝', '🌻', '🐞'], node: '#ec4899', ink: '#4a2340' },
    forest: { bg: 'linear-gradient(180deg,#5aa35f 0%,#2f6f3a 60%,#1d4a27 100%)', road: '#b08454', edge: '#7d5934', dash: '#e9cfa3', dashArr: '8 10', deco: ['🌲', '🌳', '🍄', '🦌', '🎯', '🍂', '🦉'], node: '#f59e0b', ink: '#ffffff' },
    city: { bg: 'linear-gradient(180deg,#d9e2ec 0%,#b9c6d3 100%)', road: '#4a4f57', edge: '#2d3036', dash: '#ffffff', dashArr: '12 10', deco: ['🏢', '🏬', '🚓', '🏠', '🏪', '🚦', '🏦', '🌳'], node: '#2563eb', ink: '#14213d', pin: true },
    candy: { bg: 'linear-gradient(180deg,#ffe3f1 0%,#ffd1e8 50%,#f9b4d8 100%)', road: '#ffffff', edge: '#ff8cc6', dash: '#ff5fa2', dashArr: '10 10', deco: ['🍭', '🍬', '🧁', '🍩', '🍓', '🎀', '🍒'], node: '#a855f7', ink: '#5b1a43' },
    lab: { bg: 'linear-gradient(180deg,#e0f7ff 0%,#c6ecf7 60%,#a3dcee 100%)', road: '#ffffff', edge: '#7cc8df', dash: '#22b8cf', dashArr: '6 8', deco: ['🧪', '⚗️', '🔬', '🧲', '💡', '🔭', '🧬'], node: '#14b8a6', ink: '#0b3b4a' },
    school: { bg: 'linear-gradient(180deg,#fff8dc 0%,#ffeeb0 60%,#ffd97a 100%)', road: '#ffffff', edge: '#e8b64a', dash: '#ff7a59', dashArr: '10 8', deco: ['📚', '✏️', '🖍️', '📐', '🎒', '🔤', '🔢'], node: '#3b82f6', ink: '#4a3300' },
    sports: { bg: 'linear-gradient(180deg,#9be36a 0%,#5fbf3f 100%)', road: '#ffffff', edge: '#e8f5e0', dash: '#5fbf3f', dashArr: '0', deco: ['⚽', '🏆', '🥅', '🎽', '🏅'], node: '#ef4444', ink: '#123d0b' },
    night: { bg: 'linear-gradient(180deg,#1b2a4a 0%,#2e3f6b 60%,#47598c 100%)', road: '#6b7280', edge: '#374151', dash: '#fde047', dashArr: '12 10', deco: ['🌙', '⭐', '🏚️', '🔦', '🏢', '🚨', '🌃'], node: '#f43f5e', ink: '#ffffff', pin: true },
    fruit: { bg: 'linear-gradient(180deg,#fff3d6 0%,#ffd9a8 60%,#ffb98a 100%)', road: '#8bd37a', edge: '#5fae4a', dash: '#ffffff', dashArr: '8 10', deco: ['🍉', '🍎', '🍍', '🥭', '🍌', '🍇', '🍊'], node: '#ef4444', ink: '#5a2a00' },
  };

  var CSS = '' +
    '.gl-ov{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;font-family:"Tiro Bangla","Hind Siliguri","Noto Sans Bengali","Segoe UI",system-ui,sans-serif;color:#fff;-webkit-user-select:none;user-select:none;touch-action:manipulation}' +
    '.gl-ov *{box-sizing:border-box}' +
    '.gl-top{flex:0 0 auto;display:flex;align-items:center;gap:clamp(5px,2vw,10px);padding:clamp(5px,2vmin,10px) clamp(8px,3vw,14px);background:rgba(10,15,40,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);z-index:3}' +
    '.gl-top h2{margin:0;font-size:clamp(14px,4.4vmin,22px);font-weight:800;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.gl-pill{background:rgba(255,255,255,.18);border-radius:999px;padding:clamp(3px,1.2vmin,5px) clamp(7px,2.4vw,12px);font-weight:700;font-size:clamp(11px,3.4vmin,14px);white-space:nowrap}' +
    '.gl-x{border:0;background:rgba(255,255,255,.2);color:#fff;flex:0 0 auto;width:clamp(28px,9vmin,36px);height:clamp(28px,9vmin,36px);border-radius:50%;font-size:clamp(14px,4.5vmin,18px);padding:0;cursor:pointer}' +
    '.gl-scroll{flex:1 1 auto;overflow:auto;position:relative;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}' +
    '.gl-world{position:relative;margin:0 auto;overflow:hidden}' +
    '.gl-stage{position:absolute;left:0;top:0;transform-origin:0 0}' +
    '.gl-world svg{position:absolute;left:0;top:0;overflow:visible}' +
    '.gl-deco{position:absolute;font-size:30px;opacity:.85;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.15))}' +
    '.gl-node{position:absolute;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:4px solid #fff;color:#fff;font-weight:900;font-size:24px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 6px 0 rgba(0,0,0,.25),0 10px 18px rgba(0,0,0,.25);transition:transform .15s;padding:0;font-family:inherit}' +
    '.gl-node:hover{transform:scale(1.08)}.gl-node:active{transform:scale(.95)}' +
    '.gl-node.lock{background:#9aa3b2!important;cursor:not-allowed;font-size:20px}' +
    '.gl-node.pin{border-radius:50% 50% 50% 0;transform:rotate(-45deg)}.gl-node.pin>span{transform:rotate(45deg)}' +
    '.gl-node.pin:hover{transform:rotate(-45deg) scale(1.08)}' +
    '.gl-node.planet{box-shadow:inset -10px -10px 0 rgba(0,0,0,.25),0 0 22px rgba(255,255,255,.35)}' +
    '.gl-node.cur{animation:gl-pulse 1.3s ease-in-out infinite}' +
    '.gl-node.pin.cur{animation:gl-pulsepin 1.3s ease-in-out infinite}' +
    '@keyframes gl-pulse{0%,100%{box-shadow:0 6px 0 rgba(0,0,0,.25),0 0 0 0 rgba(255,255,255,.8)}50%{box-shadow:0 6px 0 rgba(0,0,0,.25),0 0 0 14px rgba(255,255,255,0)}}' +
    '@keyframes gl-pulsepin{0%,100%{transform:rotate(-45deg) scale(1)}50%{transform:rotate(-45deg) scale(1.12)}}' +
    '.gl-stars{position:absolute;transform:translate(-50%,0);font-size:14px;letter-spacing:-1px;white-space:nowrap;pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,.4)}' +
    '.gl-name{position:absolute;transform:translate(-50%,0);font-size:12px;font-weight:800;white-space:nowrap;pointer-events:none;padding:2px 8px;border-radius:8px;background:rgba(255,255,255,.85);color:#222}' +
    '.gl-you{position:absolute;transform:translate(-50%,-100%);font-size:34px;pointer-events:none;animation:gl-bob 1s ease-in-out infinite;filter:drop-shadow(0 3px 2px rgba(0,0,0,.3))}' +
    '@keyframes gl-bob{0%,100%{margin-top:0}50%{margin-top:-8px}}' +
    '.gl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(56px,20vmin,104px),1fr));gap:clamp(8px,2.5vmin,16px);padding:clamp(10px,3vmin,20px);max-width:920px;margin:0 auto}' +
    '.gl-tile{position:relative;aspect-ratio:1;border-radius:18px;border:0;cursor:pointer;color:#fff;font-weight:900;font-size:clamp(18px,6.5vmin,30px);font-family:inherit;box-shadow:0 6px 0 rgba(0,0,0,.22);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transition:transform .15s}' +
    '.gl-tile:hover{transform:translateY(-3px)}.gl-tile.lock{background:#9aa3b2!important;cursor:not-allowed}' +
    '.gl-tile small{font-size:clamp(10px,3vmin,13px);letter-spacing:-1px}.gl-tile.cur{outline:4px solid #fff;outline-offset:2px}' +
    '.gl-modal{position:fixed;inset:0;z-index:2147483001;display:flex;overflow:auto;background:rgba(5,10,30,.6);padding:clamp(8px,3vmin,16px);font-family:"Tiro Bangla","Hind Siliguri","Noto Sans Bengali","Segoe UI",system-ui,sans-serif}' +
    '.gl-card{margin:auto;flex:0 0 auto;background:#fff;color:#1f2547;border-radius:24px;padding:22px 20px 18px;width:min(360px,100%);text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.35);animation:gl-pop .35s cubic-bezier(.2,1.4,.4,1)}' +
    '@keyframes gl-pop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}' +
    '.gl-card h3{margin:0 0 4px;font-size:24px;font-weight:900}.gl-card p{margin:6px 0;font-size:15px;color:#4b5375}' +
    '.gl-big{font-size:40px;letter-spacing:4px;margin:6px 0}' +
    '.gl-big span{display:inline-block;animation:gl-star .5s backwards}' +
    '@keyframes gl-star{from{transform:scale(0) rotate(-90deg)}to{transform:scale(1)}}' +
    '.gl-btns{display:flex;flex-direction:column;gap:8px;margin-top:14px}' +
    '.gl-btn{border:0;border-radius:14px;padding:12px 14px;font-size:17px;font-weight:800;cursor:pointer;font-family:inherit;background:#eef1fb;color:#1f2547}' +
    '.gl-btn.pri{background:linear-gradient(180deg,#ff6fb1,#ec4899);color:#fff;box-shadow:0 4px 0 #be185d}' +
    '.gl-btn:active{transform:translateY(2px)}' +
    '.gl-chip{position:fixed;z-index:2147482990;pointer-events:none;background:rgba(236,72,153,.92);color:#fff;font:800 13px/1 "Hind Siliguri","Segoe UI",system-ui,sans-serif;padding:6px 11px;border-radius:999px;box-shadow:0 3px 10px rgba(0,0,0,.25)}' +
    '.gl-chip.tl{left:8px;top:8px}.gl-chip.tr{right:8px;top:8px}.gl-chip.bl{left:8px;bottom:8px}.gl-chip.br{right:8px;bottom:8px}.gl-chip.tc{left:50%;top:8px;transform:translateX(-50%)}.gl-chip.bc{left:50%;bottom:8px;transform:translateX(-50%)}' +
    '@media (max-height:430px){.gl-card{width:min(440px,100%);padding:10px 14px 12px;border-radius:18px}.gl-card h3{font-size:18px;margin:0}.gl-card p{font-size:13px;margin:3px 0}.gl-card .gl-big{font-size:24px!important;margin:1px 0}.gl-btns{flex-direction:row;flex-wrap:wrap;margin-top:8px}.gl-btn{flex:1 1 120px;padding:8px 10px;font-size:14px;border-radius:11px}}';

  function injectCss() {
    if (document.getElementById('gl-css')) return;
    var s = document.createElement('style');
    s.id = 'gl-css';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function bn(n) {
    return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; });
  }

  function starText(s) {
    s = s || 0;
    return '★★★'.slice(0, s) + '☆☆☆'.slice(0, 3 - s);
  }

  // stop key/pointer events reaching the game while an overlay is open
  var openCount = 0;
  function guardKeys(e) {
    if (!openCount) return;
    var t = e.target;
    var inKit = t && t.closest && t.closest('.gl-ov,.gl-modal');
    if (inKit && (e.key === 'Enter' || e.key === ' ') && t.tagName === 'BUTTON') {
      e.preventDefault();
      if (e.type === 'keydown') t.click();
    }
    e.stopImmediatePropagation();
  }
  window.addEventListener('keydown', guardKeys, true);
  window.addEventListener('keyup', guardKeys, true);
  window.addEventListener('keypress', guardKeys, true);

  function shield(node) {
    ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchend', 'touchmove', 'click', 'contextmenu', 'wheel'].forEach(function (t) {
      node.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });
  }

  function create(opts) {
    injectCss();
    var total = opts.total || 20;
    var theme = THEMES[opts.theme] || THEMES.road;
    var layout = opts.layout || 'vertical';
    var key = 'bp_levels_' + (opts.id || location.pathname);
    var chipPos = opts.chip === undefined ? 'tc' : opts.chip;

    var save = { unlocked: 1, stars: {} };
    try {
      var raw = JSON.parse(localStorage.getItem(key) || 'null');
      if (raw && typeof raw === 'object') {
        save.unlocked = Math.max(1, Math.min(total, raw.unlocked | 0 || 1));
        save.stars = raw.stars || {};
      }
    } catch (e) { /* private mode */ }

    function persist() {
      try { localStorage.setItem(key, JSON.stringify(save)); } catch (e) { /* ignore */ }
    }

    var api = { level: Math.min(save.unlocked, total), total: total, isOpen: false };
    var ov = null, modal = null, chip = null, ro = null, roTimer = 0;

    api.ramp = function (a, b, n) {
      var lv = n || api.level;
      var t = total > 1 ? (lv - 1) / (total - 1) : 1;
      return a + (b - a) * t;
    };
    api.rampInt = function (a, b, n) { return Math.round(api.ramp(a, b, n)); };
    api.stars = function (n) { return save.stars[n || api.level] || 0; };
    api.unlocked = function () { return save.unlocked; };
    api.totalStars = function () {
      var s = 0;
      for (var k in save.stars) s += save.stars[k] | 0;
      return s;
    };
    // Each level passed is worth 40 + level*10 + stars*20 (best stars kept),
    // the same rule as the other level map. The sum is the game's score.
    api.totalPoints = function () {
      var p = 0;
      for (var k in save.stars) {
        var st = save.stars[k] | 0;
        if (st > 0 && (k | 0) > 0) p += 40 + (k | 0) * 10 + st * 20;
      }
      return p;
    };
    function levelsDone() {
      var top = 0;
      for (var k in save.stars) if ((save.stars[k] | 0) > 0 && (k | 0) > top) top = k | 0;
      return top;
    }
    function sendScore() {
      if (opts.score === false) return;
      reportScore(api.totalPoints(), levelsDone());
    }

    api.setChip = function (text) {
      if (!chipPos) return;
      if (text === false) { if (chip) chip.style.display = 'none'; return; }
      if (!chip) { chip = el('div', 'gl-chip ' + chipPos); document.body.appendChild(chip); }
      chip.style.display = '';
      chip.textContent = text || ('লেভেল ' + bn(api.level) + '/' + bn(total));
    };

    function play(n) {
      api.level = n;
      api.close();
      closeModal();
      api.setChip();
      if (opts.onPlay) opts.onPlay(n);
    }

    function goalText(n) {
      return opts.goal ? opts.goal(n) : '';
    }

    function confirmLevel(n) {
      closeModal();
      modal = el('div', 'gl-modal');
      var card = el('div', 'gl-card');
      var nm = opts.names && opts.names[n - 1];
      card.innerHTML = '<h3>লেভেল ' + bn(n) + (nm ? ' · ' + nm : '') + '</h3>' +
        '<div class="gl-big" style="font-size:28px;color:#f5b301">' + starText(save.stars[n]) + '</div>' +
        (goalText(n) ? '<p>🎯 ' + goalText(n) + '</p>' : '');
      var btns = el('div', 'gl-btns');
      var go = el('button', 'gl-btn pri', '▶ খেলা শুরু');
      go.onclick = function () { play(n); };
      var back = el('button', 'gl-btn', '✕ বাতিল');
      back.onclick = closeModal;
      btns.appendChild(go);
      btns.appendChild(back);
      card.appendChild(btns);
      modal.appendChild(card);
      shield(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
      openCount++;
      document.body.appendChild(modal);
      go.focus();
    }

    function closeModal() {
      if (modal) { modal.remove(); modal = null; openCount--; }
    }

    function nodeClass(n) {
      return n > save.unlocked ? 'lock' : (n === save.unlocked ? 'cur' : '');
    }

    function buildGrid(scroll) {
      var grid = el('div', 'gl-grid');
      for (var n = 1; n <= total; n++) {
        (function (n) {
          var t = el('button', 'gl-tile ' + nodeClass(n));
          t.type = 'button';
          var hue = (n * 37) % 360;
          if (n <= save.unlocked) t.style.background = 'linear-gradient(160deg,hsl(' + hue + ' 85% 62%),hsl(' + ((hue + 30) % 360) + ' 80% 48%))';
          t.innerHTML = n > save.unlocked ? '🔒' : bn(n) + '<small>' + starText(save.stars[n]) + '</small>';
          t.onclick = function () { if (n <= save.unlocked) confirmLevel(n); };
          grid.appendChild(t);
        })(n);
      }
      scroll.appendChild(grid);
    }

    function buildMap(scroll) {
      var horiz = layout === 'horizontal';
      // reserve the scrollbar before measuring, so the map centres correctly
      scroll.style.overflowX = horiz ? 'scroll' : 'hidden';
      scroll.style.overflowY = horiz ? 'hidden' : 'scroll';
      var vw = scroll.clientWidth || window.innerWidth;
      var vh = scroll.clientHeight || window.innerHeight - 56;
      // k scales the whole map to the frame; every position below is in unscaled map units
      var scale = horiz
        ? Math.max(0.5, Math.min(clamp(vh / 360, 0.65, 1.4), vh / 240))
        : clamp(Math.min(vw / 420, vh / 420), 0.65, 1.2);
      var step = 120, pad = 90;
      var W, H, pts = [];
      if (horiz) {
        H = clamp(vh / scale, 240, 520);
        W = pad * 2 + step * 1.15 * (total - 1);
        var amp = clamp(H / 2 - 80, 30, H * 0.28);
        for (var i = 0; i < total; i++) {
          pts.push({ x: pad + i * step * 1.15, y: H / 2 + Math.sin(i * 1.1) * amp });
        }
      } else {
        W = vw / scale;
        H = pad * 2 + step * (total - 1);
        var lane = Math.min(W, 640);
        for (var j = 0; j < total; j++) {
          pts.push({ x: W / 2 + Math.sin(j * 0.95) * (lane * 0.3), y: H - pad - j * step });
        }
      }
      var frame = el('div', 'gl-world');
      frame.style.width = Math.floor(W * scale) + 'px';
      frame.style.height = Math.floor(H * scale) + 'px';
      if (horiz) frame.style.top = Math.max(0, (vh - H * scale) / 2) + 'px';
      var world = el('div', 'gl-stage');
      world.style.width = W + 'px';
      world.style.height = H + 'px';
      world.style.transform = 'scale(' + scale + ')';
      frame.appendChild(world);

      // smooth path through the nodes
      var d = 'M' + pts[0].x + ' ' + pts[0].y;
      for (var k = 1; k < pts.length; k++) {
        var a = pts[k - 1], b = pts[k];
        if (horiz) {
          var mx = (a.x + b.x) / 2;
          d += ' C' + mx + ' ' + a.y + ' ' + mx + ' ' + b.y + ' ' + b.x + ' ' + b.y;
        } else {
          var my = (a.y + b.y) / 2;
          d += ' C' + a.x + ' ' + my + ' ' + b.x + ' ' + my + ' ' + b.x + ' ' + b.y;
        }
      }
      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      [[theme.edge, 40], [theme.road, 32]].forEach(function (s) {
        var p = document.createElementNS(ns, 'path');
        p.setAttribute('d', d);
        p.setAttribute('fill', 'none');
        p.setAttribute('stroke', s[0]);
        p.setAttribute('stroke-width', s[1]);
        p.setAttribute('stroke-linecap', 'round');
        svg.appendChild(p);
      });
      if (theme.dashArr !== '0') {
        var dash = document.createElementNS(ns, 'path');
        dash.setAttribute('d', d);
        dash.setAttribute('fill', 'none');
        dash.setAttribute('stroke', theme.dash);
        dash.setAttribute('stroke-width', 4);
        dash.setAttribute('stroke-dasharray', theme.dashArr);
        dash.setAttribute('stroke-linecap', 'round');
        svg.appendChild(dash);
      }
      world.appendChild(svg);

      // decorations, placed away from the path (deterministic)
      var seed = 7;
      function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
      var decoCount = Math.round(total * 2.2 * (horiz ? 1 : Math.max(1, W / 560)));
      for (var q = 0; q < decoCount; q++) {
        var x = rnd() * W, y = rnd() * H, ok = true;
        for (var r = 0; r < pts.length; r++) {
          var dx = pts[r].x - x, dy = pts[r].y - y;
          if (dx * dx + dy * dy < 75 * 75) { ok = false; break; }
        }
        if (!ok) continue;
        var dc = el('div', 'gl-deco', theme.deco[Math.floor(rnd() * theme.deco.length)]);
        dc.style.left = (x - 15) + 'px';
        dc.style.top = (y - 15) + 'px';
        dc.style.fontSize = (22 + rnd() * 16) + 'px';
        world.appendChild(dc);
      }

      // nodes
      pts.forEach(function (p, idx) {
        var n = idx + 1;
        var b = el('button', 'gl-node ' + nodeClass(n) + (theme.pin ? ' pin' : '') + (theme.planet ? ' planet' : ''));
        b.type = 'button';
        b.style.left = p.x + 'px';
        b.style.top = p.y + 'px';
        var hue = theme.planet ? (n * 47) % 360 : null;
        if (n <= save.unlocked) {
          b.style.background = hue != null
            ? 'radial-gradient(circle at 35% 30%,hsl(' + hue + ' 90% 72%),hsl(' + hue + ' 70% 42%))'
            : (n < save.unlocked ? theme.node : 'linear-gradient(180deg,#ffd54f,#ff9f1c)');
        }
        b.innerHTML = '<span>' + (n > save.unlocked ? '🔒' : bn(n)) + '</span>';
        b.setAttribute('aria-label', 'লেভেল ' + n);
        b.onclick = function () { if (n <= save.unlocked) confirmLevel(n); };
        world.appendChild(b);
        if (n < save.unlocked || save.stars[n]) {
          var st = el('div', 'gl-stars', '<span style="color:#ffd23f">' + starText(save.stars[n]) + '</span>');
          st.style.left = p.x + 'px';
          st.style.top = (p.y + 36) + 'px';
          world.appendChild(st);
        }
        var nm = opts.names && opts.names[idx];
        if (nm) {
          var lab = el('div', 'gl-name', nm);
          lab.style.left = p.x + 'px';
          lab.style.top = (p.y + (save.stars[n] || n < save.unlocked ? 54 : 38)) + 'px';
          world.appendChild(lab);
        }
        if (n === save.unlocked && opts.avatar !== false) {
          var you = el('div', 'gl-you', opts.avatar || '📍');
          you.style.left = p.x + 'px';
          you.style.top = (p.y - 38) + 'px';
          world.appendChild(you);
        }
      });
      scroll.appendChild(frame);

      // bring the current level into view
      var cur = pts[save.unlocked - 1];
      requestAnimationFrame(function () {
        if (horiz) scroll.scrollLeft = Math.max(0, cur.x * scale - vw / 2);
        else scroll.scrollTop = Math.max(0, cur.y * scale - vh / 2);
      });
    }

    api.open = function () {
      api.close();
      closeModal();
      api.setChip(false);
      ov = el('div', 'gl-ov');
      ov.style.background = theme.bg;
      var top = el('div', 'gl-top');
      top.appendChild(el('h2', '', opts.title || '🗺️ লেভেল ম্যাপ'));
      top.appendChild(el('span', 'gl-pill', '⭐ ' + bn(api.totalStars()) + '/' + bn(total * 3)));
      top.appendChild(el('span', 'gl-pill', '🔓 ' + bn(save.unlocked) + '/' + bn(total)));
      if (opts.onClose) {
        var x = el('button', 'gl-x', '✕');
        x.type = 'button';
        x.setAttribute('aria-label', 'বন্ধ');
        x.onclick = function () { api.close(); opts.onClose(); };
        top.appendChild(x);
      }
      ov.appendChild(top);
      var scroll = el('div', 'gl-scroll');
      ov.appendChild(scroll);
      shield(ov);
      openCount++;
      api.isOpen = true;
      document.body.appendChild(ov);
      if (layout === 'grid') buildGrid(scroll);
      else { buildMap(scroll); watchSize(scroll); }
    };

    // redraw the map when the frame changes size (rotate, fullscreen, window resize)
    function watchSize(scroll) {
      if (!window.ResizeObserver) return;
      var w = scroll.offsetWidth, h = scroll.offsetHeight;
      ro = new ResizeObserver(function () {
        clearTimeout(roTimer);
        roTimer = setTimeout(function () {
          var nw = scroll.offsetWidth, nh = scroll.offsetHeight;
          if (!scroll.isConnected || !nw || !nh || (nw === w && nh === h)) return;
          w = nw; h = nh;
          scroll.innerHTML = '';
          buildMap(scroll);
        }, 120);
      });
      ro.observe(scroll);
    }

    api.close = function () {
      if (ro) { ro.disconnect(); ro = null; clearTimeout(roTimer); }
      if (ov) { ov.remove(); ov = null; openCount--; api.isOpen = false; }
    };

    function resultModal(won, stars, note) {
      closeModal();
      api.setChip(false);
      modal = el('div', 'gl-modal');
      var card = el('div', 'gl-card');
      var n = api.level;
      var last = n >= total;
      var html;
      if (won) {
        var big = '';
        for (var i = 0; i < 3; i++) {
          big += '<span style="animation-delay:' + (0.15 + i * 0.2) + 's;color:' + (i < stars ? '#f5b301' : '#d6d9e6') + '">★</span>';
        }
        html = '<h3>' + (last ? '🏆 সব লেভেল শেষ!' : '🎉 লেভেল ' + bn(n) + ' পার!') + '</h3><div class="gl-big">' + big + '</div>';
      } else {
        html = '<h3>😢 লেভেল ' + bn(n) + ' হয়নি</h3><div class="gl-big" style="font-size:34px">💪</div><p>আবার চেষ্টা করো, তুমি পারবে!</p>';
      }
      if (note) html += '<p>' + note + '</p>';
      card.innerHTML = html;
      var btns = el('div', 'gl-btns');
      var first;
      if (won && !last) {
        first = el('button', 'gl-btn pri', '▶ পরের লেভেল ' + bn(n + 1));
        first.onclick = function () { play(n + 1); };
        btns.appendChild(first);
      }
      var again = el('button', 'gl-btn' + (first ? '' : ' pri'), won ? '🔁 আবার খেলো' : '🔁 আবার চেষ্টা');
      again.onclick = function () { play(n); };
      btns.appendChild(again);
      var map = el('button', 'gl-btn', '🗺️ লেভেল ম্যাপ');
      map.onclick = function () { closeModal(); api.open(); };
      btns.appendChild(map);
      card.appendChild(btns);
      modal.appendChild(card);
      shield(modal);
      openCount++;
      document.body.appendChild(modal);
      (first || again).focus();
    }

    api.win = function (stars, note) {
      stars = Math.max(1, Math.min(3, stars == null ? 3 : stars | 0));
      var n = api.level;
      save.stars[n] = Math.max(save.stars[n] || 0, stars);
      if (n >= save.unlocked && n < total) save.unlocked = n + 1;
      persist();
      sendScore();
      setTimeout(function () { resultModal(true, stars, note); }, opts.delay || 350);
    };

    api.lose = function (note) {
      sendScore();
      setTimeout(function () { resultModal(false, 0, note); }, opts.delay || 350);
    };

    api.hideChip = function () { api.setChip(false); };
    return api;
  }

  window.GameLevels = { create: create, themes: THEMES, bn: bn };
})();
