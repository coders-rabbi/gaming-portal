/* NUYs Level Map (lite) — level map, stars and points for games that don't use the full kit.
   Source: game-kit/lvmap.js — copy into a game folder. Same points rule as the kit: 40 + level*10 + stars*20 (best per level). */
(() => {
  "use strict";
  const ICON = {
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    next: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    restart: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    map: '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
  };
  const ico = (n, fill) => '<svg class="lvm-i" viewBox="0 0 24 24" fill="' + (fill ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + "</svg>";
  const CSS = `
.lvm{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:16px;background:radial-gradient(circle at 30% 0%,rgba(139,92,246,.45),rgba(11,16,36,.94) 70%);backdrop-filter:blur(6px);font-family:Tiro Bangla, system-ui,-apple-system,"Segoe UI",sans-serif;color:#f8fafc;animation:lvmFade .25s ease}
.lvm[hidden]{display:none}
.lvm-card{width:min(560px,100%);max-height:100%;overflow:auto;background:linear-gradient(160deg,#1C2540,#101426);border:1px solid rgba(255,255,255,.14);border-radius:24px;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,.5);animation:lvmPop .35s cubic-bezier(.2,1.4,.4,1)}
.lvm-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.lvm-h h2{margin:0;flex:1;font-size:1.4rem;background:linear-gradient(90deg,#fde68a,#f472b6,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent}
.lvm-pill{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:999px;background:rgba(255,255,255,.1);font-weight:800;font-size:.9rem;white-space:nowrap}.lvm-pill .lvm-i{width:16px;height:16px}
.lvm-pill.gold{background:linear-gradient(90deg,#f59e0b,#f97316);color:#fff}
.lvm-bar{height:8px;border-radius:9px;background:rgba(255,255,255,.12);overflow:hidden;margin-bottom:16px}.lvm-bar i{display:block;height:100%;background:linear-gradient(90deg,#8B5CF6,#38BDF8)}
.lvm-path{display:grid;grid-template-columns:repeat(5,1fr);gap:12px 8px}
.lvm-n{position:relative;aspect-ratio:1;border:0;border-radius:50%;font-family:inherit;font-weight:900;font-size:1.35rem;line-height:1;color:#fff;cursor:pointer;background:linear-gradient(160deg,#A78BFA,#6D28D9);box-shadow:0 5px 0 #4c1d95,0 8px 16px rgba(0,0,0,.35);transition:transform .15s}
.lvm-n:hover:not(:disabled){transform:translateY(-3px) scale(1.05)}
.lvm-n.done{background:linear-gradient(160deg,#34d399,#059669);box-shadow:0 5px 0 #065f46,0 8px 16px rgba(0,0,0,.35)}
.lvm-n.next{background:linear-gradient(160deg,#fbbf24,#f97316);box-shadow:0 5px 0 #9a3412,0 0 0 4px rgba(251,191,36,.35);animation:lvmBob 1.4s ease-in-out infinite}
.lvm-n:disabled{cursor:not-allowed;background:#222D4A;box-shadow:0 5px 0 #141b33;color:#94a3b8}
.lvm-n .lvm-i{width:42%;height:42%}
.lvm-s{position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);display:flex;gap:1px;color:#fde047}.lvm-s .lvm-i{width:12px;height:12px}.lvm-s .off{color:rgba(255,255,255,.25)}
.lvm-res{text-align:center}.lvm-res h2{margin:4px 0 6px;font-size:1.7rem}
.lvm-big{display:flex;justify-content:center;gap:8px;margin:10px 0;color:#fde047}.lvm-big .lvm-i{width:44px;height:44px;animation:lvmPop .4s both}.lvm-big .off{color:rgba(255,255,255,.2)}
.lvm-earn{font-size:1.25rem;font-weight:900;color:#fbbf24;margin:6px 0}.lvm-sub{opacity:.8;margin:4px 0 14px}
.lvm-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.lvm-b{display:inline-flex;align-items:center;gap:7px;border:0;border-radius:14px;padding:11px 18px;font-family:inherit;font-weight:800;font-size:1rem;color:#fff;cursor:pointer;background:rgba(255,255,255,.14)}
.lvm-b.p{background:linear-gradient(135deg,#8B5CF6,#6D28D9);box-shadow:0 4px 0 #4c1d95}.lvm-b .lvm-i{width:18px;height:18px}
@keyframes lvmFade{from{opacity:0}}@keyframes lvmPop{from{opacity:0;transform:scale(.7)}}@keyframes lvmBob{50%{transform:translateY(-4px)}}
@media (max-width:420px){.lvm-path{grid-template-columns:repeat(4,1fr)}}`;

  window.LvMap = function (cfg) {
    const key = "nuys-lv:" + cfg.id, n = cfg.levels.length;
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    const el = document.createElement("div"); el.className = "lvm"; el.hidden = true; document.body.appendChild(el);
    const load = () => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } };
    const save = (p) => { try { localStorage.setItem(key, JSON.stringify(p)); } catch { /* ignore */ } };
    const total = (p) => p.reduce((s, x) => s + ((x && x.p) || 0), 0);
    const stars = (k) => [0, 1, 2].map((j) => '<span class="' + (j < k ? "" : "off") + '">' + ico("star", true) + "</span>").join("");
    let cur = 0;
    const api = {
      get open() { return !el.hidden; },
      get level() { return cur; },
      hide() { el.hidden = true; },
      show() {
        const p = load(), got = p.filter((x) => x && x.s).length, sum = p.reduce((s, x) => s + ((x && x.s) || 0), 0);
        el.innerHTML = '<div class="lvm-card" role="dialog" aria-label="Level map"><div class="lvm-h"><h2>' + cfg.title + '</h2><span class="lvm-pill">' + ico("star", true) + sum + "/" + n * 3 + '</span><span class="lvm-pill gold">' + ico("trophy") + total(p) + ' pts</span></div><div class="lvm-bar"><i style="width:' + (got / n) * 100 + '%"></i></div><div class="lvm-path">' +
          cfg.levels.map((name, i) => { const d = p[i] && p[i].s, open = i === 0 || (p[i - 1] && p[i - 1].s); return '<button type="button" class="lvm-n' + (d ? " done" : open ? " next" : "") + '" data-i="' + i + '"' + (open || d ? "" : " disabled") + ' title="Level ' + (i + 1) + ": " + name + '" aria-label="Level ' + (i + 1) + ": " + name + '">' + (open || d ? i + 1 : ico("lock")) + (d ? '<span class="lvm-s">' + stars(d) + "</span>" : "") + "</button>"; }).join("") + "</div></div>";
        el.querySelectorAll(".lvm-n").forEach((b) => b.addEventListener("click", () => api.play(+b.dataset.i)));
        el.hidden = false;
        const nx = el.querySelector(".lvm-n.next") || el.querySelector(".lvm-n"); if (nx) nx.focus();
      },
      play(i) { cur = i; el.hidden = true; cfg.onPlay(i); },
      win(i, s) {
        const p = load(), prev = p[i] || { s: 0, p: 0 }, pts = 40 + i * 10 + s * 20, best = pts > prev.p;
        p[i] = { s: Math.max(prev.s, s), p: Math.max(prev.p, pts) }; save(p);
        api.result(true, i, s, '<p class="lvm-earn">+' + pts + " points" + (best && prev.p ? " · New best!" : "") + '</p><p class="lvm-sub">Total: ' + total(p) + " points</p>");
      },
      lose(i, msg) { api.result(false, i, 0, '<p class="lvm-sub">' + (msg || "So close! Try again.") + "</p>"); },
      result(won, i, s, body) {
        const last = i + 1 >= n;
        el.innerHTML = '<div class="lvm-card lvm-res" role="dialog"><div class="lvm-pill">Level ' + (i + 1) + " · " + cfg.levels[i] + "</div><h2>" + (won ? (last ? "All levels done!" : "Level complete!") : "Try again!") + "</h2>" + (won ? '<div class="lvm-big">' + stars(s) + "</div>" : "") + body + '<div class="lvm-btns">' +
          (won && !last ? '<button type="button" class="lvm-b p" data-a="next">' + ico("next") + "Next level</button>" : "") + '<button type="button" class="lvm-b' + (won && !last ? "" : " p") + '" data-a="again">' + ico("restart") + (won ? "Replay" : "Try again") + '</button><button type="button" class="lvm-b" data-a="map">' + ico("map") + "Levels</button></div></div>";
        el.querySelectorAll(".lvm-b").forEach((b) => b.addEventListener("click", () => { const a = b.dataset.a; if (a === "map") api.show(); else api.play(a === "next" ? i + 1 : i); }));
        el.hidden = false;
        el.querySelector(".lvm-b").focus();
      },
    };
    return api;
  };
})();
