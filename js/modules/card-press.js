/* 案例卡片：手機按下時掀角（成功案例、案例詳頁）
   <a class="paperCard-link" data-card-press>。輕點也至少掀 0.45 秒才看得到，手指開始捲動就立刻收起。
   只加上 is-pressed，樣式只在寬 760 以下生效。 */
(function () {
  if (!document.querySelector('[data-card-press]')) { return; }
  let current = null;
  let waiting = 0;
  let closing = 0;
  let openedAt = 0;

  function open() {
    waiting = 0;
    if (current) { current.classList.add('is-pressed'); openedAt = Date.now(); }
  }

  function close(now) {
    if (!current) { return; }
    const card = current;
    if (waiting) {
      clearTimeout(waiting);
      waiting = 0;
      if (!now) { open(); }
    }
    current = null;
    if (now) {
      card.classList.remove('is-pressed');
    } else {
      closing = setTimeout(() => card.classList.remove('is-pressed'), Math.max(0, 450 - (Date.now() - openedAt)));
    }
  }

  document.addEventListener('pointerdown', (event) => {
    const card = event.target.closest('[data-card-press]');
    if (!card || event.button > 0) { return; }
    clearTimeout(closing);
    document.querySelectorAll('[data-card-press].is-pressed').forEach((item) => item.classList.remove('is-pressed'));
    current = card;
    waiting = setTimeout(open, 70);
  });
  document.addEventListener('pointerup', () => close(false));
  document.addEventListener('pointercancel', () => close(true));
})();
