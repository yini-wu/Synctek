/* 手機的篩選條件收合（後台列表頁）
   <button data-filter-fold aria-expanded="false" aria-controls="…">，後面接 .filterRow-more。
   這裡只切換 aria-expanded，顯示與隱藏由 CSS 決定；桌機一直展開，按鈕不顯示。
   已經有套用條件時，後端直接輸出 aria-expanded="true"。 */
(function () {
  /* 掛在 document 上：切換頁籤時篩選列會整個換掉 */
  document.addEventListener('click', (event) => {
    const button = event.target instanceof Element && event.target.closest('[data-filter-fold]');
    if (button) { button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true')); }
  });
})();
