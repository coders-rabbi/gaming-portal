// সব গেমের নেটিভ বিজ্ঞাপন (Adsterra Native Banner)
// গেম খুললে একবার পপআপে দেখায়। বিজ্ঞাপন না এলে পপআপ নিজেই সরে যায়।
(function () {
  'use strict';

  const AD = {
    enabled: true, // false করলে সব গেমে এই বিজ্ঞাপন বন্ধ
    key: 'c210f00b5e0462adec9b6b5eefbb22ef',
    countdown: 5, // কত সেকেন্ড পরে খেলা শুরু করা যাবে
  };

  if (!AD.enabled || !location.protocol.startsWith('http')) return;

  let host = null;

  // বিজ্ঞাপন খোলা থাকতে কিবোর্ড চাপলে পেছনের গেম যেন না চলে
  ['keydown', 'keypress', 'keyup'].forEach((type) =>
    window.addEventListener(type, (e) => { if (host) e.stopImmediatePropagation(); }, true));

  const STYLE = `
    :host { all: initial; }
    * { box-sizing: border-box; font-family: "Tiro Bangla", system-ui, sans-serif; }
    .back { position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center;
      justify-content: center; padding: 10px; background: rgba(8, 10, 25, .9); }
    .card { display: flex; flex-direction: column; gap: 8px; width: min(440px, 100%); max-height: 100%;
      padding: 12px; border-radius: 18px; background: #fff; touch-action: auto; }
    .label { text-align: center; font-size: 11px; font-weight: 700; color: #6b7280; }
    .slot { position: relative; flex: 0 1 auto; min-height: 0; overflow: auto; }
    .wait { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
      font-size: 14px; color: #6b7280; }
    iframe { position: relative; display: block; width: 100%; height: 250px; border: 0; }
    button { flex: none; width: 100%; padding: 12px; border: 0; border-radius: 12px; font-size: 17px;
      font-weight: 700; color: #fff; background: #7c3aed; cursor: pointer; }
    button:disabled { opacity: .55; cursor: default; }`;

  function adPage() {
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank">' +
      '<style>body{margin:0;font-family:sans-serif}</style></head><body>' +
      '<script async data-cfasync="false" src="https://bauval.org/21/' + AD.key + '"' +
      ' onerror="frameElement.dataset.failed=1"><\/script>' +
      '<div id="container-' + AD.key + '"></div></body></html>';
  }

  function open() {
    host = document.createElement('kidu-ad');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${STYLE}</style>
      <div class="back" role="dialog" aria-modal="true" aria-label="বিজ্ঞাপন">
        <div class="card">
          <div class="label">বিজ্ঞাপন</div>
          <div class="slot"><div class="wait">বিজ্ঞাপন লোড হচ্ছে...</div></div>
          <button type="button" disabled></button>
        </div>
      </div>`;

    // গেমের নিজের touch/click হ্যান্ডলার যেন বিজ্ঞাপনের বোতাম আটকাতে না পারে
    ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'click',
      'touchstart', 'touchmove', 'touchend', 'wheel'].forEach((type) =>
      host.addEventListener(type, (e) => e.stopPropagation()));

    const frame = document.createElement('iframe');
    frame.title = 'বিজ্ঞাপন';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    frame.srcdoc = adPage();
    root.querySelector('.slot').appendChild(frame);

    const button = root.querySelector('button');
    const wait = root.querySelector('.wait');
    const opened = Date.now();
    let filled = false;

    const close = () => {
      clearInterval(timer);
      host.remove();
      host = null;
      window.focus();
    };
    button.addEventListener('click', close);

    const tick = () => {
      // বিজ্ঞাপন যতটা লম্বা, ফ্রেমও ততটা
      const box = frame.contentDocument && frame.contentDocument.getElementById('container-' + AD.key);
      const height = box ? Math.ceil(box.getBoundingClientRect().height) : 0;
      if (height > 20) {
        filled = true;
        wait.remove();
        frame.style.height = height + 'px';
      }
      const left = Math.ceil(AD.countdown - (Date.now() - opened) / 1000);
      if (frame.dataset.failed || (left <= 0 && !filled)) return close();
      button.disabled = left > 0;
      button.textContent = left > 0 ? `অপেক্ষা করো (${left})` : 'খেলা শুরু করো ▶';
    };

    document.documentElement.appendChild(host);
    const timer = setInterval(tick, 250);
    tick();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', open);
  else open();
})();
