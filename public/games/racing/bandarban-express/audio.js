/* বান্দরবান এক্সপ্রেস — সব শব্দ Web Audio দিয়ে তৈরি (কোনো ফাইল লাগে না)।
 * ইঞ্জিন: পুরোনো ডিজেল জিপের গড়গড়ে আওয়াজ, rpm অনুযায়ী বদলায়। */
(function () {
  'use strict';
  let ctx = null, master = null, muted = false;
  let eng = null, skid = null, grav = null, wind = null, amb = null;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
  }

  function noiseBuf(sec, color) {
    const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      last = color === 'brown' ? (last + 0.02 * w) / 1.02 : w;
      d[i] = color === 'brown' ? last * 3.5 : w;
    }
    return b;
  }
  function loopNoise(color, filterType, freq, q) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf(2, color); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q || 1;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(master); src.start();
    return { src, f, g };
  }

  // ইঞ্জিন: দুটো অসিলেটর (ফায়ারিং পালস) + গড়গড়ে নয়েজ, লো-পাস দিয়ে
  function startEngine() {
    if (!ctx || eng) return;
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'triangle';
    const g1 = ctx.createGain(), g2 = ctx.createGain(), g3 = ctx.createGain();
    g1.gain.value = 0.5; g2.gain.value = 0.18; g3.gain.value = 0.6;
    // গড়গড়ে ভাব: AM দিয়ে
    const am = ctx.createGain(), lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.type = 'square'; lfoG.gain.value = 0.35; am.gain.value = 0.65;
    lfo.connect(lfoG); lfoG.connect(am.gain);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.Q.value = 2;
    const out = ctx.createGain(); out.gain.value = 0;
    o1.connect(g1); o2.connect(g2); o3.connect(g3);
    g1.connect(am); g2.connect(am); g3.connect(am); am.connect(lp); lp.connect(out); out.connect(master);
    const rattle = loopNoise('white', 'bandpass', 900, 0.8);
    [o1, o2, o3, lfo].forEach((o) => o.start());
    eng = { o1, o2, o3, lfo, lp, out, rattle };
    skid = loopNoise('white', 'bandpass', 2600, 6);
    grav = loopNoise('brown', 'lowpass', 900, 0.7);
    wind = loopNoise('white', 'lowpass', 500, 0.5);
    startAmbience();
  }
  function stopEngine() {
    if (!eng) return;
    const t = ctx.currentTime;
    [eng.out, eng.rattle.g, skid.g, grav.g, wind.g].forEach((g) => g.gain.setTargetAtTime(0, t, 0.05));
    const e = eng, s = skid, gr = grav, w = wind;
    setTimeout(() => { try { [e.o1, e.o2, e.o3, e.lfo, e.rattle.src, s.src, gr.src, w.src].forEach((o) => o.stop()); } catch (x) { /* already stopped */ } }, 400);
    eng = skid = grav = wind = null;
    stopAmbience();
  }
  // rpm: 700–3600, load: 0–1 (গ্যাস), speed m/s, slip 0–1, off: রাস্তার বাইরে
  function engine(rpm, load, speed, slip, off) {
    if (!eng) return;
    const t = ctx.currentTime, fire = (rpm / 60) * 2; // ৪ সিলিন্ডার: প্রতি পাকে ২ বার জ্বলে
    eng.o1.frequency.setTargetAtTime(fire, t, 0.05);
    eng.o2.frequency.setTargetAtTime(fire * 2.01, t, 0.05);
    eng.o3.frequency.setTargetAtTime(fire * 0.5, t, 0.05);
    eng.lfo.frequency.setTargetAtTime(fire * 0.5, t, 0.05);
    eng.lp.frequency.setTargetAtTime(280 + rpm * 0.22 + load * 700, t, 0.08);
    eng.out.gain.setTargetAtTime(0.16 + load * 0.2 + (rpm / 3600) * 0.1, t, 0.08);
    eng.rattle.g.gain.setTargetAtTime(0.02 + load * 0.035, t, 0.1);
    eng.rattle.f.frequency.setTargetAtTime(500 + rpm * 0.3, t, 0.1);
    skid.g.gain.setTargetAtTime(Math.min(0.25, slip * 0.3), t, 0.05);
    grav.g.gain.setTargetAtTime(off ? Math.min(0.5, speed * 0.06) : Math.min(0.07, speed * 0.004), t, 0.08);
    wind.g.gain.setTargetAtTime(Math.min(0.18, speed * speed * 0.00035), t, 0.2);
  }

  // পাখি আর ঝিঁঝিঁ পোকা — পাহাড়ের পরিবেশ
  let ambT = null;
  function startAmbience() {
    if (amb) return;
    amb = loopNoise('white', 'bandpass', 5200, 14);
    amb.g.gain.value = 0.012;
    const chirp = () => {
      if (!ctx || !amb) return;
      const t = ctx.currentTime, n = 2 + Math.floor(Math.random() * 4), base = 2200 + Math.random() * 1800;
      for (let i = 0; i < n; i++) {
        const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * 0.11;
        o.type = 'sine';
        o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.4), s + 0.07);
        g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.035, s + 0.015); g.gain.exponentialRampToValueAtTime(0.001, s + 0.09);
        o.connect(g); g.connect(master); o.start(s); o.stop(s + 0.1);
      }
      ambT = setTimeout(chirp, 1500 + Math.random() * 4000);
    };
    ambT = setTimeout(chirp, 800);
  }
  function stopAmbience() {
    clearTimeout(ambT);
    if (amb) { const a = amb; a.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); setTimeout(() => { try { a.src.stop(); } catch (e) { /* stopped */ } }, 400); }
    amb = null;
  }

  function tone(f, d, type, vol, at, slideTo) {
    if (!ctx) return;
    const t = ctx.currentTime + (at || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.setValueAtTime(vol || 0.2, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02);
  }
  function burst(d, freq, vol, at) {
    if (!ctx) return;
    const t = ctx.currentTime + (at || 0), s = ctx.createBufferSource(); s.buffer = noiseBuf(d, 'white');
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }

  const sfx = {
    horn(notes) { let at = 0; for (const [f, d] of notes) { if (f) { tone(f, d, 'square', 0.13, at); tone(f * 1.26, d, 'sawtooth', 0.06, at); } at += d; } },
    crash() { burst(0.5, 1800, 0.7); tone(90, 0.35, 'sawtooth', 0.3, 0, 40); tone(1400, 0.25, 'triangle', 0.08, 0.05, 900); },
    bump() { burst(0.18, 500, 0.35); tone(70, 0.15, 'sine', 0.3, 0, 45); },
    scrape() { burst(0.4, 3200, 0.22); },
    shift() { tone(180, 0.06, 'square', 0.05); burst(0.05, 1200, 0.08, 0.02); },
    coin() { tone(988, 0.08, 'square', 0.1); tone(1319, 0.16, 'square', 0.1, 0.07); },
    door() { burst(0.08, 900, 0.25); tone(240, 0.08, 'square', 0.08, 0.03); },
    stopBell() { tone(1568, 0.25, 'sine', 0.15); tone(1568, 0.35, 'sine', 0.12, 0.3); },
    good() { [660, 880, 1100].forEach((f, i) => tone(f, 0.12, 'triangle', 0.13, i * 0.08)); },
    bad() { tone(300, 0.2, 'square', 0.12, 0, 180); tone(180, 0.3, 'square', 0.12, 0.18, 120); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.13, i * 0.12)); },
    lose() { [392, 349, 311, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, i * 0.22)); },
    ui() { tone(700, 0.05, 'square', 0.07); },
    tow() { tone(140, 0.6, 'sawtooth', 0.12, 0, 220); },
  };

  window.Sound = {
    init, startEngine, stopEngine, engine, sfx,
    get ctx() { return ctx; },
    setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05); },
    brake(v) { if (skid && ctx) skid.g.gain.setTargetAtTime(Math.min(0.2, v * 0.2), ctx.currentTime, 0.05); },
  };
})();
