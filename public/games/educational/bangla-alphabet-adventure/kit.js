/*
 * NUYs Game Kit: shared helpers for standalone, kid-friendly HTML5 games.
 *
 * SOURCE OF TRUTH: /game-kit/kit.js. `npm run games:kit` copies it into every
 * game folder so each game stays fully standalone (relative paths, no shared
 * runtime). Edit the source, then re-run the sync.
 *
 * Provides: start / pause / result screens, HUD, sound effects (Web Audio,
 * started only after a user gesture), sound toggle, friendly feedback toasts,
 * speech, confetti, pause-aware timers and loops, managed event listeners,
 * drag-or-tap placement, canvas fitting and small random helpers.
 */
(function () {
  "use strict";

  // KiduLand score saving: load the site's bridge (games/_shared) once.
  let scoreTag = null;
  if (window.parent !== window && !window.KiduLand && document.currentScript && document.currentScript.src) {
    scoreTag = document.createElement("script");
    scoreTag.src = new URL("../../_shared/kiduland-score.js", document.currentScript.src).href;
    (document.head || document.documentElement).appendChild(scoreTag);
  }
  function reportScore(score, level) {
    const go = () => { if (window.KiduLand) window.KiduLand.reportScore(score, { level }); };
    if (window.KiduLand) go();
    else if (scoreTag) scoreTag.addEventListener("load", go);
  }

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ─────────────────────────── storage ───────────────────────────
  function store(ns) {
    return {
      get(k, d) {
        try { const v = localStorage.getItem(ns + ":" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
      },
      set(k, v) {
        try { localStorage.setItem(ns + ":" + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ }
      },
    };
  }

  // ─────────────────────────── audio ───────────────────────────
  let ac = null;
  let master = null;
  let soundOn = true;

  function audio() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.32; // child-friendly volume
      master.connect(ac.destination);
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }

  function tone(freq, dur, o) {
    o = o || {};
    if (!soundOn) return;
    const a = audio();
    if (!a) return;
    const t = a.currentTime + (o.delay || 0);
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const vol = o.vol == null ? 0.25 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function noise(dur, vol, freq, delay) {
    if (!soundOn) return;
    const a = audio();
    if (!a) return;
    const t = a.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = freq || 1200;
    const g = a.createGain();
    g.gain.value = vol == null ? 0.3 : vol;
    src.connect(f).connect(g).connect(master);
    src.start(t);
  }

  const SFX = {
    click: () => tone(660, 0.06, { type: "triangle", vol: 0.18 }),
    correct: () => { tone(660, 0.12, { type: "triangle" }); tone(880, 0.12, { type: "triangle", delay: 0.1 }); tone(1320, 0.2, { type: "triangle", delay: 0.2 }); },
    wrong: () => { tone(392, 0.16, { type: "sine", to: 330, vol: 0.18 }); tone(330, 0.22, { type: "sine", delay: 0.15, to: 294, vol: 0.18 }); },
    coin: () => { tone(988, 0.07, { type: "square", vol: 0.1 }); tone(1319, 0.16, { type: "square", vol: 0.1, delay: 0.07 }); },
    pop: () => { noise(0.07, 0.4, 2400); tone(420, 0.09, { type: "sine", to: 1200, vol: 0.18 }); },
    jump: () => tone(300, 0.18, { type: "triangle", to: 720, vol: 0.2 }),
    slide: () => noise(0.22, 0.22, 700),
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.24, { type: "triangle", delay: i * 0.11 })),
    over: () => [440, 392, 349, 330].forEach((f, i) => tone(f, 0.26, { type: "sine", delay: i * 0.16, vol: 0.2 })),
    reward: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.12, { type: "sine", delay: i * 0.07 })),
    whoosh: () => noise(0.25, 0.25, 900),
    drop: () => tone(520, 0.09, { type: "sine", to: 360, vol: 0.2 }),
    tick: () => tone(1250, 0.03, { type: "square", vol: 0.06 }),
    splash: () => noise(0.35, 0.3, 650),
    flip: () => tone(720, 0.05, { type: "triangle", vol: 0.14 }),
    dice: () => { for (let i = 0; i < 6; i++) noise(0.03, 0.3, 2600, i * 0.05); },
    move: () => tone(440, 0.05, { type: "triangle", vol: 0.14 }),
    slice: () => { noise(0.12, 0.3, 4000); tone(1200, 0.1, { type: "sawtooth", to: 300, vol: 0.06 }); },
    bubble: () => tone(300, 0.12, { type: "sine", to: 900, vol: 0.15 }),
    grow: () => tone(330, 0.5, { type: "sine", to: 990, vol: 0.15 }),
    rocket: () => { noise(0.8, 0.25, 500); tone(150, 0.8, { type: "sawtooth", to: 600, vol: 0.05 }); },
    honk: () => { tone(330, 0.18, { type: "square", vol: 0.08 }); tone(415, 0.18, { type: "square", vol: 0.06 }); },
  };

  function sfx(name) {
    const fn = SFX[name];
    if (fn) { try { fn(); } catch (e) { /* audio unavailable */ } }
  }

  function speak(text, lang) {
    if (!soundOn || !("speechSynthesis" in window)) return false;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang || "en-US";
      u.rate = 0.9;
      u.pitch = 1.15;
      const voice = window.speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith(u.lang.slice(0, 2).toLowerCase()));
      if (voice) u.voice = voice;
      window.speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }

  // ─────────────────────────── helpers ───────────────────────────
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Lucide icons (ISC licence, lucide.dev), inlined so games stay standalone.
  const ICONS = {"trash": "<path d='M10 11v6'/><path d='M14 11v6'/><path d='M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6'/><path d='M3 6h18'/><path d='M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'/>", "pencil": "<path d='M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z'/><path d='m15 5 4 4'/>", "brush": "<path d='m11 10 3 3'/><path d='M6.5 21A3.5 3.5 0 1 0 3 17.5a2.62 2.62 0 0 1-.708 1.792A1 1 0 0 0 3 21z'/><path d='M9.969 17.031 21.378 5.624a1 1 0 0 0-3.002-3.002L6.967 14.031'/>", "eraser": "<path d='M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21'/><path d='m5.082 11.09 8.828 8.828'/>", "bucket": "<path d='M11 7 6 2'/><path d='M18.992 12H2.041'/><path d='M21.145 18.38A3.34 3.34 0 0 1 20 16.5a3.3 3.3 0 0 1-1.145 1.88c-.575.46-.855 1.02-.855 1.595A2 2 0 0 0 20 22a2 2 0 0 0 2-2.025c0-.58-.285-1.13-.855-1.595'/><path d='m8.5 4.5 2.148-2.148a1.205 1.205 0 0 1 1.704 0l7.296 7.296a1.205 1.205 0 0 1 0 1.704l-7.592 7.592a3.615 3.615 0 0 1-5.112 0l-3.888-3.888a3.615 3.615 0 0 1 0-5.112L5.67 7.33'/>", "undo": "<path d='M9 14 4 9l5-5'/><path d='M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11'/>", "redo": "<path d='m15 14 5-5-5-5'/><path d='M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13'/>", "download": "<path d='M12 15V3'/><path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'/><path d='m7 10 5 5 5-5'/>", "marker": "<path d='m9 11-6 6v3h9l3-3'/><path d='m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4'/>", "palette": "<path d='M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z'/><circle cx='13.5' cy='6.5' r='.5' fill='currentColor'/><circle cx='17.5' cy='10.5' r='.5' fill='currentColor'/><circle cx='6.5' cy='12.5' r='.5' fill='currentColor'/><circle cx='8.5' cy='7.5' r='.5' fill='currentColor'/>", "rotate": "<path d='M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8'/><path d='M21 3v5h-5'/>", "bigger": "<circle cx='11' cy='11' r='8'/><line x1='21' x2='16.65' y1='21' y2='16.65'/><line x1='11' x2='11' y1='8' y2='14'/><line x1='8' x2='14' y1='11' y2='11'/>", "smaller": "<circle cx='11' cy='11' r='8'/><line x1='21' x2='16.65' y1='21' y2='16.65'/><line x1='8' x2='14' y1='11' y2='11'/>", "front": "<rect x='8' y='8' width='8' height='8' rx='2'/><path d='M4 10a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2'/><path d='M14 20a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2'/>", "backward": "<rect x='14' y='14' width='8' height='8' rx='2'/><rect x='2' y='2' width='8' height='8' rx='2'/><path d='M7 14v1a2 2 0 0 0 2 2h1'/><path d='M14 7h1a2 2 0 0 1 2 2v1'/>", "eye": "<path d='M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0'/><circle cx='12' cy='12' r='3'/>", "image": "<rect width='18' height='18' x='3' y='3' rx='2' ry='2'/><circle cx='9' cy='9' r='2'/><path d='m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'/>", "crayon": "<path d='m18 13-.654-4.736a4 4 0 0 0-2.756-3.266l-9.163-2.9a2 2 0 0 0-2.017.493l-.82.819a2 2 0 0 0-.492 2.017l2.9 9.163a4 4 0 0 0 3.266 2.756L13 18'/><path d='M18.648 12.352a1.205 1.205 0 0 1 1.704 0l1.296 1.296a1.205 1.205 0 0 1 0 1.704l-6.296 6.296a1.205 1.205 0 0 1-1.704 0l-1.296-1.296a1.205 1.205 0 0 1 0-1.704z'/><path d='m3 3 6.586 6.586'/><circle cx='11' cy='11' r='2'/>", "minus": "<path d='M5 12h14'/>", "plus": "<path d='M5 12h14'/><path d='M12 5v14'/>", "close": "<path d='M18 6 6 18'/><path d='m6 6 12 12'/>", "sticker": "<path d='M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z'/><path d='M15 3v5a1 1 0 0 0 1 1h5'/><path d='M8 13h.01'/><path d='M16 13h.01'/><path d='M10 16s.8 1 2 1c1.3 0 2-1 2-1'/>", "play": "<path d='M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z'/>", "pause": "<rect x='14' y='3' width='5' height='18' rx='1'/><rect x='5' y='3' width='5' height='18' rx='1'/>", "restart": "<path d='M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8'/><path d='M3 3v5h5'/>", "sound": "<path d='M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z'/><path d='M16 9a5 5 0 0 1 0 6'/><path d='M19.364 18.364a9 9 0 0 0 0-12.728'/>", "mute": "<path d='M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z'/><path d='m16.5 14.5 5-5'/><path d='m16.5 9.5 5 5'/>", "home": "<path d='M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8'/><path d='M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'/>", "map": "<path d='M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z'/><path d='M15 5.764v15'/><path d='M9 3.236v15'/>", "lock": "<rect width='18' height='11' x='3' y='11' rx='2' ry='2'/><path d='M7 11V7a5 5 0 0 1 10 0v4'/>", "star": "<path d='M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z'/>", "next": "<path d='M5 12h14'/><path d='m12 5 7 7-7 7'/>", "trophy": "<path d='M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2'/><path d='M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2'/><path d='M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3'/><path d='M4 22h16'/><path d='M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z'/><path d='M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3'/>", "target": "<circle cx='12' cy='12' r='10'/><circle cx='12' cy='12' r='6'/><circle cx='12' cy='12' r='2'/>", "heart": "<path d='M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5'/>", "timer": "<line x1='10' x2='14' y1='2' y2='2'/><line x1='12' x2='15' y1='14' y2='11'/><circle cx='12' cy='14' r='8'/>", "flame": "<path d='M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4'/>", "music": "<path d='M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19'/><circle cx='18' cy='16' r='3'/><circle cx='6' cy='19' r='3'/>", "check": "<path d='M20 6 9 17l-5-5'/>", "back": "<path d='m15 18-6-6 6-6'/>", "sparkles": "<path d='M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z'/><path d='M20 2v4'/><path d='M22 4h-4'/><circle cx='4' cy='20' r='2'/>", "zap": "<path d='M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z'/>", "award": "<path d='m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526'/><circle cx='12' cy='8' r='6'/>", "bulb": "<path d='M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5'/><path d='M9 18h6'/><path d='M10 22h4'/>", "gamepad": "<line x1='6' x2='10' y1='11' y2='11'/><line x1='8' x2='8' y1='9' y2='13'/><line x1='15' x2='15.01' y1='12' y2='12'/><line x1='18' x2='18.01' y1='10' y2='10'/><path d='M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5'/>"};
  function icon(name, cls) {
    return '<svg class="kit-ico' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }
  const EMOJI_ICON = { "🎨": "palette", "✏️": "pencil", "🖌️": "brush", "🖼️": "image", "🧩": "sticker", "⭐": "star", "🌟": "star", "🎯": "target", "❤️": "heart", "💛": "heart", "🏆": "trophy", "⏱️": "timer", "⏰": "timer", "🔥": "flame", "🎵": "music", "🎼": "music", "⚡": "zap", "💡": "bulb", "🏅": "award" };
  const hudIcon = (i) => (EMOJI_ICON[i] ? icon(EMOJI_ICON[i]) : i);

  function confetti(n) {
    if (reduceMotion) return;
    const box = el("div", "kit-confetti");
    const colors = ["#f472b6", "#a78bfa", "#60a5fa", "#fbbf24", "#34d399", "#fb7185"];
    for (let i = 0; i < (n || 70); i++) {
      const p = el("i");
      p.style.left = Math.random() * 100 + "%";
      p.style.background = colors[i % colors.length];
      p.style.animationDuration = rand(1.6, 3.2) + "s";
      p.style.animationDelay = rand(0, 0.6) + "s";
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 4200);
  }

  function setFavicon(emoji) {
    let link = document.querySelector('link[rel="icon"]');
    if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.appendChild(link); }
    link.href = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">' + emoji + "</text></svg>");
  }

  /**
   * Fit a canvas with a fixed logical size (w × h) into its container, keeping
   * the aspect ratio and rendering sharply on high-DPI screens. Returns a view
   * object whose `scale` updates on resize; call `view.begin()` at the start of
   * each frame to reset the transform to logical units.
   */
  function fitCanvas(canvas, w, h, container) {
    const ctx = canvas.getContext("2d");
    const box = container || canvas.parentElement;
    const view = { w, h, scale: 1, dpr: 1, ctx, onResize: null };
    function resize() {
      const bw = box.clientWidth, bh = box.clientHeight;
      if (!bw || !bh) return;
      view.scale = Math.min(bw / w, bh / h);
      view.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = Math.floor(w * view.scale) + "px";
      canvas.style.height = Math.floor(h * view.scale) + "px";
      canvas.width = Math.floor(w * view.scale * view.dpr);
      canvas.height = Math.floor(h * view.scale * view.dpr);
      if (view.onResize) view.onResize(view);
    }
    view.begin = () => ctx.setTransform(view.scale * view.dpr, 0, 0, view.scale * view.dpr, 0, 0);
    view.point = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * h };
    };
    view.resize = resize;
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(box);
    else window.addEventListener("resize", resize);
    resize();
    return view;
  }

  // ─────────────────────────── drag or tap to place ───────────────────────────
  let selected = null; // { el, opts }

  function clearSelection() {
    if (selected) selected.el.classList.remove("kit-selected");
    selected = null;
  }

  function targetAt(opts, x, y) {
    const list = typeof opts.targets === "function" ? opts.targets() : document.querySelectorAll(opts.targets);
    for (const t of list) {
      const r = t.getBoundingClientRect();
      const pad = opts.padding || 0;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return t;
    }
    return null;
  }

  /**
   * Make an element draggable onto targets. Children can also tap the item
   * and then tap a target (no dragging needed), which helps small hands and
   * keyboard/switch users.
   *   opts.targets: selector string or function returning elements
   *   opts.onDrop(target, el): return true to accept; false/undefined snaps back
   *   opts.canDrag(el): optional guard
   *   opts.onPick(el): optional, called when picked up or selected
   */
  function draggable(node, opts) {
    node.classList.add("kit-draggable");
    let start = null;
    let over = null;
    let moved = false;

    function down(e) {
      if (e.button > 0) return;
      if (opts.canDrag && !opts.canDrag(node)) return;
      if (current && current.state !== "playing") return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      moved = false;
      try { node.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      e.preventDefault();
    }
    function move(e) {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 8) return;
      if (!moved) {
        moved = true;
        clearSelection();
        node.classList.add("kit-dragging");
        if (opts.onPick) opts.onPick(node);
      }
      node.style.transform = "translate(" + dx + "px," + dy + "px)" + (opts.dragScale ? " scale(" + opts.dragScale + ")" : "");
      const t = targetAt(opts, e.clientX, e.clientY);
      if (t !== over) {
        if (over) over.classList.remove("kit-over");
        over = t;
        if (over) over.classList.add("kit-over");
      }
    }
    function up(e) {
      if (!start || e.pointerId !== start.id) return;
      start = null;
      if (over) over.classList.remove("kit-over");
      if (!moved) {
        // Tap: select / deselect this item.
        if (selected && selected.el === node) { clearSelection(); return; }
        clearSelection();
        selected = { el: node, opts };
        node.classList.add("kit-selected");
        if (opts.onPick) opts.onPick(node);
        sfx("click");
        return;
      }
      node.classList.remove("kit-dragging");
      const t = targetAt(opts, e.clientX, e.clientY);
      over = null;
      const ok = t ? opts.onDrop(t, node) : false;
      if (ok) { node.style.transform = ""; return; }
      node.classList.add("kit-returning");
      node.style.transform = "";
      setTimeout(() => node.classList.remove("kit-returning"), 320);
    }
    // Keyboard: Enter/Space selects the item; Enter on a target (see dropSelected) places it.
    function key(e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (opts.canDrag && !opts.canDrag(node)) return;
      if (selected && selected.el === node) { clearSelection(); return; }
      clearSelection();
      selected = { el: node, opts };
      node.classList.add("kit-selected");
      if (opts.onPick) opts.onPick(node);
      sfx("click");
    }
    if (!node.hasAttribute("tabindex") && !/^(BUTTON|A|INPUT)$/.test(node.tagName)) node.tabIndex = 0;
    node.addEventListener("keydown", key);
    node.addEventListener("pointerdown", down);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", up);
    node.addEventListener("pointercancel", up);
    return () => {
      node.removeEventListener("keydown", key);
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
      node.removeEventListener("pointercancel", up);
      node.classList.remove("kit-draggable");
      if (selected && selected.el === node) clearSelection();
    };
  }

  /** Drop the currently selected item (tap or keyboard) on a target element. */
  function dropSelected(t) {
    if (!selected || !t) return false;
    const list = typeof selected.opts.targets === "function" ? selected.opts.targets() : document.querySelectorAll(selected.opts.targets);
    if (![...list].includes(t)) return false;
    const s = selected;
    clearSelection();
    if (!s.opts.onDrop(t, s.el)) {
      s.el.classList.add("kit-shake");
      setTimeout(() => s.el.classList.remove("kit-shake"), 420);
      return false;
    }
    return true;
  }

  // Tap-to-place: a click on a target while an item is selected drops it there.
  document.addEventListener("click", (e) => {
    if (!selected) return;
    if (selected.el.contains(e.target)) return;
    const t = targetAt(selected.opts, e.clientX, e.clientY);
    if (t) dropSelected(t);
  });
  // Keyboard: Enter/Space on a focused target drops the selected item there.
  document.addEventListener("keydown", (e) => {
    if (!selected || (e.key !== "Enter" && e.key !== " ")) return;
    const t = document.activeElement;
    if (t && t !== selected.el && dropSelected(t)) e.preventDefault();
  });

  // ─────────────────────────── game shell ───────────────────────────
  let current = null;

  /**
   * Create the game shell.
   * config: {
   *   id, title, emoji, subtitle, instructions: [..],
   *   options: [{ id, label, choices: [{ value, label }], default }],
   *   hud: [{ id, label, icon, value }],
   *   pausable (default true), toast ("bottom" | "top"),
   *   onStart(opts, game), onStop(game), onPause(game), onResume(game),
   *   startExtra(container, game): add custom content to the start card,
   * }
   */
  function create(config) {
    document.body.classList.add("kit");
    if (config.toast === "top") document.body.classList.add("kit-toast-top");
    if (config.emoji) setFavicon(config.emoji);
    const st = store(config.id);
    soundOn = st.get("sound", true);
    const stage = document.getElementById("stage") || document.body;

    const game = {
      config, stage, store: st, state: "menu", opts: {}, time: 0, paused: false,
      _timers: [], _loops: [], _listeners: [], _tid: 0,
    };
    current = game;
    window.__game = game; // handy for debugging and automated tests

    // Bar
    const bar = el("header", "kit-bar");
    bar.innerHTML =
      '<div class="kit-title"><span class="kit-emoji" aria-hidden="true">' + (config.emoji || "🎮") + '</span><span class="kit-title-text">' + esc(config.title) + "</span></div>" +
      '<div class="kit-hud" aria-live="polite"></div>' +
      '<div class="kit-actions">' +
      '<button type="button" class="kit-icon-btn kit-pause" aria-label="Pause" title="Pause">' + icon("pause") + "</button>" +
      '<button type="button" class="kit-icon-btn kit-restart" aria-label="Restart" title="Restart">' + icon("restart") + "</button>" +
      '<button type="button" class="kit-icon-btn kit-sound" aria-label="Sound" title="Sound"></button>' +
      "</div>";
    document.body.insertBefore(bar, document.body.firstChild);
    const hud = bar.querySelector(".kit-hud");
    const btnPause = bar.querySelector(".kit-pause");
    const btnRestart = bar.querySelector(".kit-restart");
    const btnSound = bar.querySelector(".kit-sound");
    if (config.pausable === false) btnPause.hidden = true;

    const stats = {};
    const levels = Array.isArray(config.levels) ? config.levels : null;
    const hudList = (levels ? [{ id: "_lv", label: "Level", icon: "🎯", value: "-" }, { id: "_pts", label: "Points", icon: "⭐", value: 0 }] : []).concat(config.hud || []);
    hudList.forEach((h) => {
      const s = el("div", "kit-stat");
      s.dataset.id = h.id;
      s.innerHTML = (h.icon ? '<span class="kit-stat-ico" aria-hidden="true">' + hudIcon(h.icon) + "</span>" : "") + '<span class="kit-stat-label">' + esc(h.label || "") + "</span><b>" + esc(h.value == null ? "" : h.value) + "</b>";
      s.setAttribute("aria-label", h.label || h.id);
      hud.appendChild(s);
      stats[h.id] = s;
    });

    function renderSound() {
      btnSound.innerHTML = icon(soundOn ? "sound" : "mute");
      btnSound.setAttribute("aria-pressed", String(soundOn));
      btnSound.setAttribute("aria-label", soundOn ? "Sound on. Turn sound off" : "Sound off. Turn sound on");
      btnSound.title = soundOn ? "Sound on" : "Sound off";
    }
    renderSound();
    btnSound.addEventListener("click", () => {
      soundOn = !soundOn;
      st.set("sound", soundOn);
      if (!soundOn && "speechSynthesis" in window) window.speechSynthesis.cancel();
      renderSound();
      sfx("click");
      game.feedback(soundOn ? "Sound on 🔊" : "Sound off 🔇", "info", 900);
    });

    // Toast
    const toast = el("div", "kit-toast");
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
    let toastTimer = null;

    // Start screen
    const start = el("section", "kit-screen kit-start");
    start.setAttribute("aria-label", config.title + " start screen");
    const opts = {};
    let optionsHtml = "";
    const levelKeys = new Set(levels ? levels.flatMap((l) => Object.keys(l)) : []);
    (config.options || []).forEach((g) => {
      if (levelKeys.has(g.id)) { opts[g.id] = g.default; return; }
      const saved = st.get("opt-" + g.id, g.default);
      opts[g.id] = g.choices.some((c) => c.value === saved) ? saved : g.default;
      optionsHtml += '<div class="kit-group"><span class="kit-group-label" id="kit-g-' + g.id + '">' + esc(g.label) + '</span><div class="kit-chips" role="radiogroup" aria-labelledby="kit-g-' + g.id + '">' +
        g.choices.map((c) => '<button type="button" class="kit-chip" role="radio" data-group="' + g.id + '" data-value="' + esc(c.value) + '" aria-checked="' + (c.value === opts[g.id]) + '">' + c.label + "</button>").join("") +
        "</div></div>";
    });
    start.innerHTML =
      '<div class="kit-card">' +
      '<div class="kit-hero" aria-hidden="true">' + (config.emoji || "🎮") + "</div>" +
      "<h1>" + esc(config.title) + "</h1>" +
      (config.subtitle ? '<p class="kit-sub">' + config.subtitle + "</p>" : "") +
      '<ul class="kit-howto">' + (config.instructions || []).map((i) => "<li>" + i + "</li>").join("") + "</ul>" +
      (optionsHtml ? '<div class="kit-options">' + optionsHtml + "</div>" : "") +
      '<div class="kit-extra"></div>' +
      '<button type="button" class="kit-btn kit-primary kit-start-btn">' + icon(levels ? "map" : "play") + " " + esc(levels ? "Play" : config.startLabel || "Start") + "</button>" +
      "</div>";
    document.body.appendChild(start);
    start.querySelectorAll(".kit-chip").forEach((b) => b.addEventListener("click", () => {
      const gid = b.dataset.group;
      const def = config.options.find((g) => g.id === gid);
      const choice = def.choices.find((c) => String(c.value) === b.dataset.value);
      opts[gid] = choice.value;
      st.set("opt-" + gid, choice.value);
      start.querySelectorAll('.kit-chip[data-group="' + gid + '"]').forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      sfx("click");
    }));
    if (config.startExtra) config.startExtra(start.querySelector(".kit-extra"), game);
    start.querySelector(".kit-start-btn").addEventListener("click", () => { audio(); sfx("click"); if (levels) showMap(); else begin(); });

    // Level map
    // [{ s: stars, p: points }] — anything malformed in storage is ignored.
    const rawProg = st.get("levels", []);
    const prog = (Array.isArray(rawProg) ? rawProg : []).map((x) => (x && typeof x === "object" && x.s >= 0 && x.s <= 3 ? { s: Math.round(+x.s) || 0, p: Math.max(0, +x.p || 0) } : null));
    let curLevel = 0;
    const totalPoints = () => prog.reduce((a, x) => a + ((x && x.p) || 0), 0);
    const unlocked = (i) => i === 0 || (prog[i - 1] && prog[i - 1].s > 0);
    const map = el("section", "kit-screen kit-map-screen");
    map.hidden = true;
    document.body.appendChild(map);
    function showMap() {
      if (game.state !== "menu") stopAll();
      game.state = "menu";
      start.hidden = true; result.hidden = true; pauseScreen.hidden = true;
      const done = prog.filter((x) => x && x.s > 0).length;
      const stars = prog.reduce((a, x) => a + ((x && x.s) || 0), 0);
      let nodes = "";
      levels.forEach((l, i) => {
        const p = prog[i], open = unlocked(i), isNext = open && !(p && p.s > 0);
        nodes += '<button type="button" class="kit-node' + (p && p.s ? " done" : "") + (isNext ? " next" : "") + (open ? "" : " locked") + '" data-i="' + i + '"' + (open ? "" : ' aria-disabled="true"') + ' aria-label="Level ' + (i + 1) + (open ? "" : ", locked") + (p && p.s ? ", " + p.s + " stars" : "") + '">' +
          '<span class="kit-node-n">' + (open ? i + 1 : icon("lock")) + "</span>" +
          '<span class="kit-node-stars">' + [1, 2, 3].map((k) => icon("star", p && p.s >= k ? "on" : "")).join("") + "</span>" +
          (l.name ? '<span class="kit-node-name">' + esc(l.name) + "</span>" : "") + "</button>";
      });
      map.innerHTML = '<div class="kit-map">' +
        '<div class="kit-map-head"><button type="button" class="kit-icon-btn kit-map-back" aria-label="Back">' + icon("back") + '</button><div class="kit-map-title"><span class="kit-emoji">' + (config.emoji || "🎮") + "</span>" + esc(config.title) + '</div><div class="kit-pill">' + icon("star") + "<b>" + stars + "/" + levels.length * 3 + '</b></div><div class="kit-pill gold">' + icon("trophy") + "<b>" + totalPoints() + "</b></div></div>" +
        '<div class="kit-progress"><i style="width:' + (done / levels.length) * 100 + '%"></i><span>' + done + " / " + levels.length + " levels</span></div>" +
        '<div class="kit-path">' + nodes + '</div><div class="kit-map-tip" role="status" hidden></div></div>';
      map.hidden = false;
      map.querySelector(".kit-map-back").addEventListener("click", () => { sfx("click"); map.hidden = true; start.hidden = false; });
      map.querySelectorAll(".kit-node:not(.locked)").forEach((b) => b.addEventListener("click", () => { audio(); sfx("click"); begin(+b.dataset.i); }));
      map.querySelectorAll(".kit-node.locked").forEach((b) => b.addEventListener("click", () => {
        sfx("wrong"); b.classList.remove("kit-shake"); void b.offsetWidth; b.classList.add("kit-shake");
        const tip = map.querySelector(".kit-map-tip"); tip.textContent = "Level " + (+b.dataset.i + 1) + " is locked. Finish level " + (+b.dataset.i) + " to open it!"; tip.hidden = false;
        clearTimeout(tip._t); tip._t = setTimeout(() => { tip.hidden = true; }, 2600);
      }));
      const nx = map.querySelector(".kit-node.next") || map.querySelector(".kit-node");
      if (nx) setTimeout(() => { nx.scrollIntoView({ block: "center", behavior: "smooth" }); nx.focus({ preventScroll: true }); }, 60);
      if (config.onMenu) config.onMenu(game);
    }
    game.showMap = showMap;
    function setLevelHud() { if (levels) { game.set("_lv", (curLevel + 1) + "/" + levels.length); game.set("_pts", totalPoints()); } }

    // Pause screen
    const pauseScreen = el("section", "kit-screen");
    pauseScreen.hidden = true;
    pauseScreen.innerHTML = '<div class="kit-card"><div class="kit-hero kit-hero-ico" aria-hidden="true">' + icon("pause") + '</div><h2>Paused</h2><p class="kit-msg">Take a break! Press play when you are ready.</p>' +
      '<div class="kit-row"><button type="button" class="kit-btn kit-primary kit-resume">' + icon("play") + ' Resume</button></div>' +
      '<div class="kit-row"><button type="button" class="kit-btn kit-p-restart">' + icon("restart") + ' Restart</button><button type="button" class="kit-btn kit-p-menu">' + icon(levels ? "map" : "home") + (levels ? " Levels" : " Menu") + "</button></div></div>";
    document.body.appendChild(pauseScreen);
    pauseScreen.querySelector(".kit-resume").addEventListener("click", () => game.resume());
    pauseScreen.querySelector(".kit-p-restart").addEventListener("click", () => game.restart());
    pauseScreen.querySelector(".kit-p-menu").addEventListener("click", () => game.menu());

    // Result screen
    const result = el("section", "kit-screen");
    result.hidden = true;
    document.body.appendChild(result);

    // ── lifecycle ──
    function stopAll() {
      game._timers = [];
      game._loops = [];
      game._listeners.forEach((l) => l.target.removeEventListener(l.type, l.fn, l.opts));
      game._listeners = [];
      clearSelection();
      if (config.onStop) { try { config.onStop(game); } catch (e) { console.error(e); } }
    }

    function begin(li) {
      if (game.state !== "menu") stopAll();
      if (levels && li != null) curLevel = li;
      start.hidden = true;
      map.hidden = true;
      result.hidden = true;
      pauseScreen.hidden = true;
      game.state = "playing";
      game.paused = false;
      game.time = 0;
      game.opts = Object.assign({}, opts);
      if (levels) {
        Object.assign(game.opts, { levelIdx: curLevel }, levels[curLevel], { levelNo: curLevel + 1, levelCount: levels.length, tier: levels.length > 1 ? curLevel / (levels.length - 1) : 0 });
        game.level = curLevel;
        setLevelHud();
      }
      config.onStart(game.opts, game);
      if (levels) game.feedback("Level " + (curLevel + 1) + (levels[curLevel].name ? ": " + levels[curLevel].name : ""), "info", 1400);
    }

    game.restart = () => { sfx("click"); begin(); };
    game.menu = () => {
      if (levels) { showMap(); return; }
      if (game.state !== "menu") stopAll();
      game.state = "menu";
      game.paused = false;
      pauseScreen.hidden = true;
      result.hidden = true;
      start.hidden = false;
      if (config.onMenu) config.onMenu(game);
    };
    game.pause = () => {
      if (game.state !== "playing" || config.pausable === false) return;
      game.state = "paused";
      game.paused = true;
      pauseScreen.hidden = false;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      if (config.onPause) config.onPause(game);
      pauseScreen.querySelector(".kit-resume").focus();
    };
    game.resume = () => {
      if (game.state !== "paused") return;
      game.state = "playing";
      game.paused = false;
      pauseScreen.hidden = true;
      last = performance.now();
      sfx("click");
      if (config.onResume) config.onResume(game);
    };

    function showResult(kind, d) {
      d = d || {};
      if (game.state === "ended") return;
      game.state = "ended";
      const stars = d.stars == null ? (levels && kind === "win" ? 3 : null) : clamp(Math.round(d.stars), 0, 3);
      if (levels) { levelResult(kind, d, stars); return; }
      result.innerHTML =
        '<div class="kit-card"><div class="kit-hero" aria-hidden="true">' + (d.emoji || (kind === "win" ? "🏆" : "🌈")) + "</div>" +
        "<h2>" + esc(d.title || (kind === "win" ? "You did it!" : "Nice try!")) + "</h2>" +
        (stars == null ? "" : '<div class="kit-stars" aria-label="' + stars + ' of 3 stars">' + [1, 2, 3].map((i) => '<span class="' + (i <= stars ? "" : "off") + '">★</span>').join("") + "</div>") +
        (d.message ? '<p class="kit-msg">' + d.message + "</p>" : "") +
        (d.stats && d.stats.length ? '<div class="kit-stats">' + d.stats.map((s) => "<div><span>" + esc(s[0]) + "</span><b>" + esc(s[1]) + "</b></div>").join("") + "</div>" : "") +
        '<div class="kit-row"><button type="button" class="kit-btn kit-primary kit-again">🔁 ' + esc(d.againLabel || "Play Again") + '</button><button type="button" class="kit-btn kit-r-menu">🏠 Menu</button></div></div>';
      result.hidden = false;
      result.querySelector(".kit-again").addEventListener("click", () => game.restart());
      result.querySelector(".kit-r-menu").addEventListener("click", () => game.menu());
      setTimeout(() => { const b = result.querySelector(".kit-again"); if (b) b.focus(); }, 50);
      if (kind === "win") { sfx("win"); confetti(); } else sfx("over");
    }
    function levelResult(kind, d, stars) {
      const win = kind === "win" && stars > 0;
      const n = curLevel + 1, last = curLevel >= levels.length - 1;
      let earned = 0, isBest = false;
      if (win) {
        earned = 40 + n * 10 + stars * 20;
        const prev = prog[curLevel] || { s: 0, p: 0 };
        isBest = earned > prev.p;
        prog[curLevel] = { s: Math.max(prev.s, stars), p: Math.max(prev.p, earned) };
        st.set("levels", prog);
      }
      // The game's score is the Total points; the level is the highest one passed.
      let top = 0;
      prog.forEach((x, i) => { if (x && x.s > 0) top = i + 1; });
      reportScore(totalPoints(), top);
      result.innerHTML =
        '<div class="kit-card kit-level-card ' + (win ? "win" : "lose") + '">' +
        '<div class="kit-ribbon">' + (win ? "Level " + n + " complete!" : "Level " + n) + "</div>" +
        '<div class="kit-hero" aria-hidden="true">' + (d.emoji || (win ? "🏆" : "💪")) + "</div>" +
        "<h2>" + esc(win ? d.title || "Brilliant!" : d.title || "Almost there!") + "</h2>" +
        (win ? '<div class="kit-stars big" aria-label="' + stars + ' of 3 stars">' + [1, 2, 3].map((i) => '<span class="' + (i <= stars ? "" : "off") + '" style="animation-delay:' + (i * 0.18) + 's">' + icon("star") + "</span>").join("") + "</div>" : "") +
        (d.message ? '<p class="kit-msg">' + d.message + "</p>" : "") +
        (win ? '<div class="kit-earn"><div>' + icon("sparkles") + ' Points earned <b class="kit-count" data-to="' + earned + '">0</b></div><div class="kit-total">' + icon("trophy") + " Total <b>" + totalPoints() + "</b>" + (isBest ? ' <em>New best!</em>' : "") + "</div></div>" : '<p class="kit-msg">' + (d.tip || "Every try makes you better. Have another go!") + "</p>") +
        (d.stats && d.stats.length ? '<div class="kit-stats">' + d.stats.map((s) => "<div><span>" + esc(s[0]) + "</span><b>" + esc(s[1]) + "</b></div>").join("") + "</div>" : "") +
        '<div class="kit-row">' +
        (win && !last ? '<button type="button" class="kit-btn kit-primary kit-next">Next level ' + icon("next") + "</button>" : "") +
        (win && last ? '<button type="button" class="kit-btn kit-primary kit-allmap">' + icon("trophy") + " All levels done!</button>" : "") +
        (!win ? '<button type="button" class="kit-btn kit-primary kit-again">' + icon("restart") + " Try again</button>" : "") +
        "</div>" +
        '<div class="kit-row">' + (win ? '<button type="button" class="kit-btn kit-again">' + icon("restart") + " Replay</button>" : "") +
        '<button type="button" class="kit-btn kit-r-menu">' + icon("map") + " Levels</button></div></div>";
      result.hidden = false;
      const q = (c) => result.querySelector(c);
      if (q(".kit-next")) q(".kit-next").addEventListener("click", () => { sfx("click"); begin(curLevel + 1); });
      if (q(".kit-allmap")) q(".kit-allmap").addEventListener("click", () => { sfx("click"); showMap(); });
      q(".kit-again").addEventListener("click", () => game.restart());
      q(".kit-r-menu").addEventListener("click", () => { sfx("click"); showMap(); });
      const cnt = q(".kit-count");
      if (cnt) { const to = +cnt.dataset.to, t0 = performance.now(); const tick = (now) => { const k = Math.min(1, (now - t0) / 900); cnt.textContent = Math.round(to * k); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
      setHud();
      setTimeout(() => { const b = q(".kit-next") || q(".kit-primary"); if (b) b.focus(); }, 50);
      if (win) { sfx("win"); confetti(); } else sfx("over");
    }
    function setHud() { setLevelHud(); }

    game.win = (d) => { game._timers = []; game._loops = []; setTimeout(() => showResult("win", d), (d && d.delay) || 0); game.state = "ending"; };
    game.over = (d) => { game._timers = []; game._loops = []; setTimeout(() => showResult("over", d), (d && d.delay) || 0); game.state = "ending"; };

    // ── HUD & feedback ──
    game.set = (id, value) => {
      const s = stats[id];
      if (!s) return;
      const b = s.querySelector("b");
      const v = String(value);
      if (b.textContent === v) return;
      b.textContent = v;
      s.classList.remove("kit-bump");
      void s.offsetWidth;
      s.classList.add("kit-bump");
    };
    game.feedback = (text, kind, ms) => {
      toast.textContent = text;
      toast.className = "kit-toast show " + (kind && kind !== "good" ? kind : "");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.className = "kit-toast"; }, ms || 1700);
    };
    game.sfx = sfx;
    game.speak = speak;
    game.confetti = confetti;

    /** Save a best score. `better(a, b)` returns true when a beats b. */
    game.best = (key, value, better) => {
      better = better || ((a, b) => a > b);
      const prev = st.get("best-" + key, null);
      const isNew = prev === null || better(value, prev);
      if (isNew) st.set("best-" + key, value);
      return { best: isNew ? value : prev, isNew, prev };
    };

    /** Grow a number with the level: scale(5, 20) is 5 on level 1 and 20 on the last level. */
    game.scale = (a, b) => Math.round(a + (b - a) * ((game.opts && game.opts.tier) || 0));

    // ── pause-aware timers, loops and managed listeners ──
    game.after = (ms, fn) => { const id = ++game._tid; game._timers.push({ id, at: game.time + ms / 1000, fn }); return id; };
    game.every = (ms, fn) => { const id = ++game._tid; game._timers.push({ id, at: game.time + ms / 1000, fn, every: ms / 1000 }); return id; };
    game.cancel = (id) => { game._timers = game._timers.filter((t) => t.id !== id); };
    game.loop = (fn) => { game._loops.push(fn); return () => { game._loops = game._loops.filter((f) => f !== fn); }; };
    game.listen = (target, type, fn, o) => { target.addEventListener(type, fn, o); game._listeners.push({ target, type, fn, opts: o }); };

    let last = performance.now();
    function frame(now) {
      let dt = (now - last) / 1000;
      last = now;
      if (dt > 0.05) dt = 0.05;
      if (game.state === "playing") {
        game.time += dt;
        if (game._timers.length) {
          const due = game._timers.filter((t) => t.at <= game.time);
          for (const t of due) {
            if (game.state !== "playing") break;
            if (t.every) t.at += t.every; else game._timers = game._timers.filter((x) => x !== t);
            try { t.fn(); } catch (e) { console.error(e); }
          }
        }
        for (const fn of game._loops.slice()) {
          if (game.state !== "playing") break;
          try { fn(dt, game.time); } catch (e) { console.error(e); }
        }
      }
      if (config.render) config.render(dt, game);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // Controls
    btnPause.addEventListener("click", () => (game.state === "paused" ? game.resume() : game.pause()));
    btnRestart.addEventListener("click", () => { if (game.state === "menu") return; game.restart(); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (game.state === "playing") game.pause();
        else if (game.state === "paused") game.resume();
      }
    });
    document.addEventListener("visibilitychange", () => { if (document.hidden) game.pause(); });
    window.addEventListener("blur", () => { if (config.pauseOnBlur !== false) game.pause(); });

    return game;
  }

  window.Kit = { create, icon, sfx, speak, store, confetti, draggable, dropSelected, clearSelection, fitCanvas, rand, randInt, pick, shuffle, clamp, el, esc, reduceMotion,
    get soundOn() { return soundOn; } };
})();
