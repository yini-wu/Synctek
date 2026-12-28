/* 首頁進場動畫：量測終點、開播、收尾
   要不要播由 index.html 的 <head> 決定（html.is-intro）。這裡等頁首載入（layout:loaded）後加上 is-intro-run 開播，
   播完或使用者一捲動、按鍵、點按就移除兩個 class，直接是最終狀態，並派發 intro:end。
   HTML：data-cover、data-cover-hero、data-intro-mark（合體的 Logo）、data-intro-dot（橘點）、data-intro-title（標題）。 */
(function () {
  const root = document.documentElement;
  const cover = document.querySelector('[data-cover]');
  const mark = document.querySelector('[data-intro-mark]');
  const dot = document.querySelector('[data-intro-dot]');
  const title = document.querySelector('[data-intro-title]');
  if (!cover || !mark || !dot || !title || !root.classList.contains('is-intro')) { return; }

  const STOP = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll', 'resize'];
  const timers = [];
  let done = false;

  function finish() {
    if (done) { return; }
    done = true;
    timers.forEach(clearTimeout);
    STOP.forEach((name) => window.removeEventListener(name, finish));
    root.classList.remove('is-intro', 'is-intro-run');
    document.dispatchEvent(new CustomEvent('intro:end'));
  }

  /* 用 offset 量，不受正在播的位移影響 */
  function place(node) {
    let x = 0;
    let y = 0;
    for (let item = node; item && item !== cover; item = item.offsetParent) {
      x += item.offsetLeft;
      y += item.offsetTop;
    }
    return { x, y };
  }

  function measure() {
    const logo = document.querySelector('[data-logo] img');
    const end = title.querySelector('.titleDot');
    if (!logo || !end) { return; }
    const base = cover.getBoundingClientRect();
    const from = place(mark);
    const to = logo.getBoundingClientRect();
    mark.style.setProperty('--logo-x', `${to.left - base.left - from.x}px`);
    mark.style.setProperty('--logo-y', `${to.top - base.top - from.y}px`);
    mark.style.setProperty('--logo-scale', to.height / mark.offsetHeight);

    if (!dot.offsetWidth) { return; }      /* 手機的橘點跟著 Logo，不另外飛 */
    const a = place(dot);
    const b = place(end);
    mark.style.setProperty('--dot-x', `${b.x + end.offsetWidth / 2 - a.x - dot.offsetWidth / 2}px`);
    mark.style.setProperty('--dot-y', `${b.y + end.offsetHeight / 2 - a.y - dot.offsetHeight / 2}px`);
    mark.style.setProperty('--dot-scale', end.offsetWidth / dot.offsetWidth);
  }

  STOP.forEach((name) => window.addEventListener(name, finish, { passive: true }));

  document.addEventListener('layout:loaded', () => {
    /* 等太久，<head> 的保險已經直接顯示完整畫面；或已經捲到下面 */
    if (done) { return; }
    if (!root.classList.contains('is-intro') || window.scrollY > 0) { finish(); return; }
    const small = window.matchMedia('(max-width: 760px)').matches;
    measure();
    root.classList.add('is-intro-run');
    /* 字體載入後標題會變寬，起飛前再量；已經在飛就不改 */
    [300, 900, small ? 0 : 1400].filter(Boolean).forEach((ms) => timers.push(setTimeout(measure, ms)));
    timers.push(setTimeout(finish, small ? 2750 : 3200));
  });
})();
