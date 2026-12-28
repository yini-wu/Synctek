/* 跳到主要內容、導盲磚快速鍵（全站）
   HTML：<a data-go-main href="#goCenter">、<a data-guide id="AU|AC|AZ" accesskey="…">
   兩者都不在網址留下 #，重新整理才不會跳位置。 */
(function () {
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) { return; }

    /* 焦點真的移進 <main>，下一個 Tab 就是內容裡的第一個連結 */
    if (event.target.closest('[data-go-main]')) {
      const main = document.getElementById('goCenter');
      if (!main) { return; }
      event.preventDefault();
      main.focus({ preventScroll: true });
      main.scrollIntoView({ block: 'start' });
      return;
    }

    /* 各瀏覽器對 accesskey 的反應不同，焦點一律由程式移 */
    const guide = event.target.closest('[data-guide]');
    if (guide) {
      event.preventDefault();
      guide.focus({ preventScroll: true });
      if (guide.id !== 'AU') { guide.scrollIntoView({ block: 'start' }); }
    }
  });
})();
