/* 只播一次的裝飾動態（首頁：認識辛太的星點、三圓循環、客戶回饋的淡光與四角星）
   HTML：在會動的那一塊加 data-play-once。捲到看得見時加上 is-seen，由 CSS 播一輪就停。
   沒有 JS 或開啟減少動態時，維持靜止的樣子。 */
(function () {
  const items = document.querySelectorAll('[data-play-once]');
  if (!items.length) { return; }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) { return; }
      entry.target.classList.add('is-seen');
      observer.unobserve(entry.target);
    });
  }, { threshold: .3 });

  items.forEach((item) => observer.observe(item));
})();
