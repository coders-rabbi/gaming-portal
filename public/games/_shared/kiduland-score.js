/*
 * KiduLand score bridge for games. Include it in a game's index.html:
 *
 *   <script src="../../_shared/kiduland-score.js"></script>
 *
 * then, when a round or level ends:
 *
 *   KiduLand.reportScore(score);              // points, correct answers...
 *   KiduLand.reportScore(score, { level: 3 }); // also the level reached
 *
 * The KiduLand site the game runs in saves it to the learner's account when
 * they are logged in. The game never sees the login. Outside the site (the
 * game opened on its own) every call quietly does nothing.
 *
 * KiduLand.onBest(fn) calls fn({ bestScore, bestLevel, plays }) with the
 * learner's saved best, once it is known and again after each new score.
 *
 * Games built on the shared level kits (_shared/levels.js, kit.js) need none
 * of this: the kit loads this file itself and reports the level points.
 */
(function () {
  'use strict';
  if (window.KiduLand) return;
  var inSite = window.parent && window.parent !== window;
  var best = null;
  var listeners = [];

  function send(msg) {
    if (!inSite) return;
    msg.source = 'kiduland-game';
    try {
      window.parent.postMessage(msg, window.location.origin);
    } catch (e) {
      /* the site is gone or on another origin: nothing to do */
    }
  }

  function setBest(b) {
    best = b;
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](best); } catch (e) { /* a game's own handler failed */ }
    }
  }

  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || e.origin !== window.location.origin) return;
    var d = e.data;
    if (!d || d.source !== 'kiduland-site') return;
    if (d.type === 'best' && d.best) setBest(d.best);
  });

  window.KiduLand = {
    reportScore: function (score, opts) {
      score = Math.floor(Number(score));
      if (!isFinite(score) || score < 0) return;
      var msg = { type: 'score', score: score };
      var level = opts && Math.floor(Number(opts.level));
      if (level >= 0 && isFinite(level)) msg.level = level;
      send(msg);
    },
    onBest: function (fn) {
      if (typeof fn !== 'function') return;
      listeners.push(fn);
      if (best) fn(best);
    },
    getBest: function () {
      return best;
    }
  };

  send({ type: 'ready' });
})();
