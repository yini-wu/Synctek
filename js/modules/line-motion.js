/* 會動的裝飾連線（首頁主視覺、認識辛太、成功案例；全站頁尾）
   HTML：<svg data-line-motion>，動畫寫在 SVG 的 <animate>，CSS 關不掉，由這裡控制。
   捲到看得見時漂移約 5 秒，最後慢慢停下，之後不再動（自動播放的動態不可超過 5 秒，WCAG 2.2.2）。
   開啟減少動態時完全不動。 */
(function () {
  const RUN = 3700;       /* 正常速度 */
  const SLOW = 1200;      /* 減速到停 */
  const lines = new Set();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function slowDown(svg) {
    svg.pauseAnimations();
    if (reduce.matches) { return; }
    const from = svg.getCurrentTime();
    let began = 0;
    function step(now) {
      if (reduce.matches) { return; }
      if (!began) { began = now; }
      const progress = Math.min(1, (now - began) / SLOW);
      svg.setCurrentTime(from + (SLOW / 2000) * (1 - (1 - progress) ** 2));
      if (progress < 1) { requestAnimationFrame(step); }
    }
    requestAnimationFrame(step);
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting || reduce.matches) { return; }
      observer.unobserve(entry.target);
      entry.target.unpauseAnimations();
      setTimeout(slowDown, RUN, entry.target);
    });
  }, { rootMargin: '0px 0px -15% 0px' });

  /* 頁尾是載入進來的，載入後再找一次 */
  function collect() {
    document.querySelectorAll('svg[data-line-motion]').forEach((svg) => {
      if (lines.has(svg)) { return; }
      lines.add(svg);
      svg.pauseAnimations();
      svg.setCurrentTime(0);
      observer.observe(svg);
    });
  }

  collect();
  document.addEventListener('layout:loaded', collect);
  reduce.addEventListener('change', () => {
    if (!reduce.matches) { return; }
    lines.forEach((svg) => { svg.pauseAnimations(); svg.setCurrentTime(0); });
  });
})();
