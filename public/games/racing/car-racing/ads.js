// বিজ্ঞাপনের সেটিংস
const ADS = {
  enabled: true,     // false করলে বিজ্ঞাপন বন্ধ
  every: 1,          // প্রতি কয়বার বাটন ক্লিকে একবার বিজ্ঞাপন (১ = প্রতিবার, ৩ = প্রতি তিনবারে একবার)
  countdown: 5,      // কত সেকেন্ড পরে "চালিয়ে যান" বাটন সক্রিয় হবে
  key: "c210f00b5e0462adec9b6b5eefbb22ef", // Adsterra নেটিভ ব্যানার
  width: 300,        // ফ্রেমের প্রস্থ (px)
  height: 320,       // ফ্রেমের উচ্চতা (px)
  src: "https://bauval.org/21/", // এর শেষে key যোগ হয়
};

const Ads = {
  clicks: 0,

  // এই বাটন ক্লিকে বিজ্ঞাপন দেখাতে হবে কি না
  due() {
    if (!ADS.enabled) return false;
    this.clicks++;
    return this.clicks % Math.max(1, ADS.every) === 0;
  },

  // বিজ্ঞাপনের স্ক্রিপ্ট আলাদা sandbox ফ্রেমে চলে, প্রতিবার নতুন করে লোড হয়
  createFrame() {
    const frame = document.createElement('iframe');
    frame.title = 'বিজ্ঞাপন';
    frame.width = ADS.width;
    frame.height = ADS.height;
    frame.scrolling = 'no';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    frame.srcdoc =
      '<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank">' +
      '<style>body{margin:0;overflow:hidden;font-family:Tiro Bangla, sans-serif}' +
      '.wait{position:absolute;inset:0;z-index:-1;padding-top:40px;text-align:center;color:#666}</style></head><body>' +
      '<div class="wait">বিজ্ঞাপন লোড হচ্ছে...</div>' +
      `<script async data-cfasync="false" src="${ADS.src}${ADS.key}"><\/script>` +
      `<div id="container-${ADS.key}"></div>` +
      '</body></html>';
    return frame;
  },

  // "চালিয়ে যান" চাপলে true, বন্ধ করলে false
  show(cancellable) {
    const screen = document.getElementById('ad');
    const holder = document.getElementById('adFrame');
    const bar = document.getElementById('adProgress');
    const next = document.getElementById('adContinue');
    const close = document.getElementById('adClose');

    return new Promise((resolve) => {
      let watched = 0;
      let last = performance.now();
      holder.replaceChildren(this.createFrame());
      close.classList.toggle('hidden', !cancellable);
      screen.classList.remove('hidden');

      const render = () => {
        const left = Math.max(0, Math.ceil(ADS.countdown - watched));
        bar.style.width = Math.min(100, (watched / (ADS.countdown || 1)) * 100) + '%';
        next.disabled = left > 0;
        next.textContent = left > 0 ? `অপেক্ষা করুন... ${left}` : '▶ চালিয়ে যান';
      };

      const tick = setInterval(() => {
        const now = performance.now();
        // অন্য ট্যাবে থাকলে সময় গোনা হবে না
        if (!document.hidden) watched += Math.min((now - last) / 1000, 0.25);
        last = now;
        render();
      }, 100);

      const finish = (completed) => {
        clearInterval(tick);
        next.onclick = close.onclick = null;
        screen.classList.add('hidden');
        holder.replaceChildren();
        resolve(completed);
      };

      next.onclick = () => finish(true);
      close.onclick = () => finish(false);
      render();
    });
  },
};
