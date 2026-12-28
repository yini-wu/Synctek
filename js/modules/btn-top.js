/* 置頂按鈕（全站）
   出現時機寫在頁面上：
   data-top-after：這個區塊整個捲過去後出現（內頁放在頁首）
   data-top-half ：這個區塊進到畫面一半時出現（首頁放在「我們的服務」）
   都沒有時，捲過半個畫面就出現。外圈的捲動進度由 CSS 處理。 */
(function () {
  document.addEventListener('layout:loaded', () => {
    const button = document.querySelector('[data-top]');
    if (!button) { return; }

    const after = document.querySelector('[data-top-after]');
    const half = document.querySelector('[data-top-half]');
    let frame = 0;

    function shouldShow() {
      if (after) { return after.getBoundingClientRect().bottom < 0; }
      if (half) { return half.getBoundingClientRect().top < window.innerHeight / 2; }
      return window.scrollY > window.innerHeight / 2;
    }

    function check() {
      frame = 0;
      button.classList.toggle('is-shown', shouldShow());
    }

    function queue() {
      if (!frame) { frame = requestAnimationFrame(check); }
    }

    button.addEventListener('click', (event) => {
      event.preventDefault();
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      const logo = document.querySelector('[data-logo]');
      if (logo) { logo.focus({ preventScroll: true }); }
    });

    document.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    check();
  });
})();
