/* 首頁紙角掀開的輔助（掀開本身是 CSS 捲動動畫，見 pages/_home-hero.scss）
   1. 滑鼠滾輪往下掀過 60% 後，600ms 自動捲到下一區；往上不加速。觸控裝置改用 CSS scroll-snap。
   2. 掀的過程中派發 head:hold，請頁首收起，深色 Logo 才不會壓在露出的深藍上。
   3. 鍵盤焦點進到哪一區，就捲到哪一區，焦點不會停在被掀走或還蓋住的按鈕上。
   HTML：data-cover（整塊）、data-cover-hero（紙）、data-cover-next（底下那一區）。 */
(function () {
  const cover = document.querySelector('[data-cover]');
  const hero = document.querySelector('[data-cover-hero]');
  const next = document.querySelector('[data-cover-next]');
  if (!cover || !hero || !next) { return; }

  const coarse = window.matchMedia('(pointer: coarse)');
  const START = .6;
  const DURATION = 600;
  let frame = 0;
  let lockUntil = 0;
  let held = false;
  let queued = 0;

  /* CSS 有套用掀角時，紙才是 sticky */
  function active() { return getComputedStyle(hero).position === 'sticky'; }
  function endY() { return Math.round(next.getBoundingClientRect().top + window.scrollY); }

  /* cubic-bezier(.35, .25, .15, 1)：接著使用者的速度起步，最後輕輕停住 */
  function ease(x) {
    const at = (t, a, b) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
    let low = 0;
    let high = 1;
    for (let i = 0; i < 20; i += 1) {
      const middle = (low + high) / 2;
      if (at(middle, .35, .15) < x) { low = middle; } else { high = middle; }
    }
    return at((low + high) / 2, .25, 1);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function glide(target) {
    stop();
    const from = window.scrollY;
    let began = 0;
    function step(now) {
      if (!began) { began = now; }
      const progress = Math.min(1, (now - began) / DURATION);
      window.scrollTo({ top: from + (target - from) * ease(progress), behavior: 'instant' });
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      } else {
        frame = 0;
        lockUntil = Date.now() + 260;
      }
    }
    frame = requestAnimationFrame(step);
  }

  cover.addEventListener('wheel', (event) => {
    if (event.ctrlKey || coarse.matches || !active()) { return; }     /* Ctrl＋滾輪是縮放 */
    if (frame) { event.preventDefault(); return; }
    if (Date.now() < lockUntil) {                                     /* 吃掉觸控板的慣性，不衝過頭 */
      event.preventDefault();
      lockUntil = Date.now() + 160;
      return;
    }
    const end = endY();
    if (event.deltaY >= 1 && window.scrollY >= end * START && window.scrollY < end - 2) {
      event.preventDefault();
      glide(end);
    }
  }, { passive: false });
  ['pointerdown', 'touchstart', 'keydown'].forEach((name) => {
    document.addEventListener(name, stop, { passive: true });
  });

  cover.addEventListener('focusin', (event) => {
    if (!active() || !event.target.matches(':focus-visible')) { return; }
    const end = endY();
    if (hero.contains(event.target)) {
      if (window.scrollY > end * .2) { glide(0); }
    } else if (next.contains(event.target) && window.scrollY < end) {
      glide(end);
    }
  });

  function hold() {
    queued = 0;
    const y = window.scrollY;
    const now = active() && y >= 80 && y < endY() - 2;
    if (now === held) { return; }
    held = now;
    document.dispatchEvent(new CustomEvent('head:hold', { detail: held }));
  }
  document.addEventListener('scroll', () => {
    if (!queued) { queued = requestAnimationFrame(hold); }
  }, { passive: true });

  /* 內容比預定高度高時（字放大、選單換行），掀完的距離跟著紙的實際高度走，才不會露出空隙 */
  function fit() {
    cover.style.removeProperty('--hh');
    const height = hero.offsetHeight;
    const planned = parseFloat(getComputedStyle(hero).minHeight);
    if (height > planned + 1) { cover.style.setProperty('--hh', `${height}px`); }
  }
  fit();
  document.fonts.ready.then(fit);
  window.addEventListener('resize', () => { fit(); hold(); });
  document.addEventListener('layout:loaded', () => { held = false; hold(); });
})();
