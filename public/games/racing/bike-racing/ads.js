// বিজ্ঞাপন (rewarded ad): "লাইফ" বাটনে নেটিভ ব্যানার দেখানো হয়।
// কাউন্টডাউন শেষ হয়ে "লাইফ নাও" চাপলে onReward() কল হয়।
const ADS = {
  enabled: true,     // false করলে বিজ্ঞাপন ছাড়াই লাইফ পাওয়া যাবে
  countdown: 5,      // কত সেকেন্ড পরে "লাইফ নাও" বাটন আসবে
  key: 'c210f00b5e0462adec9b6b5eefbb22ef', // Adsterra নেটিভ ব্যানার
  width: 300,        // ফ্রেমের প্রস্থ (px)
  height: 320,       // ফ্রেমের উচ্চতা (px)
  src: 'https://bauval.org/21/', // এর শেষে key যোগ হয়
};

// বিজ্ঞাপনের স্ক্রিপ্ট আলাদা sandbox ফ্রেমে চলে, প্রতিবার নতুন করে লোড হয়
function createAdFrame() {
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
    '<script async data-cfasync="false" src="' + ADS.src + ADS.key + '"><\/script>' +
    '<div id="container-' + ADS.key + '"></div>' +
    '</body></html>';
  return frame;
}

function showRewardedAd(onReward) {
  if (!ADS.enabled) { onReward(); return; }

  const screen = document.getElementById('screenAd');
  const holder = document.getElementById('adFrame');
  const timer = document.getElementById('adTimer');
  const bar = document.getElementById('adBar');
  const done = document.getElementById('btnAdDone');
  const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

  holder.replaceChildren(createAdFrame());
  screen.classList.remove('hidden');
  done.classList.add('hidden');

  let watched = 0;
  let last = performance.now();
  const tick = setInterval(() => {
    const now = performance.now();
    // অন্য ট্যাবে থাকলে সময় গোনা হবে না
    if (!document.hidden) watched += Math.min((now - last) / 1000, 0.25);
    last = now;
    bar.style.width = Math.min(100, (watched / ADS.countdown) * 100) + '%';
    if (watched >= ADS.countdown) {
      clearInterval(tick);
      timer.textContent = 'ধন্যবাদ! বিজ্ঞাপন দেখা শেষ।';
      done.classList.remove('hidden');
    } else {
      timer.textContent = bn(Math.ceil(ADS.countdown - watched)) + ' সেকেন্ড অপেক্ষা করো…';
    }
  }, 100);
  timer.textContent = bn(ADS.countdown) + ' সেকেন্ড অপেক্ষা করো…';

  done.onclick = () => {
    clearInterval(tick);
    screen.classList.add('hidden');
    holder.replaceChildren();
    onReward();
  };
}
