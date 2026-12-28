/* 頁首（全站）
   離頂端 80px 內一定顯示；往下捲超過 4px 收起、往上捲超過 4px 出現。
   頁首中線壓在有 data-head-deep 的區塊時加 is-on-deep，換成白色 Logo 與淺色文字。
   目前佔用的高度寫在 <html> 的 --head-height（收起時是 0），後台編輯頁靠它決定工具列與右側停在哪裡。
   其他功能可以派發：
   head:hold（detail 為 true／false）：整段期間收起，例如首頁紙角掀開途中。
   nav:jump（detail 為 true／false）：點選單跳到同頁區塊，捲動途中與抵達後頁首都留著，使用者自己再捲才恢復。 */
(function () {
  document.addEventListener('layout:loaded', () => {
    const head = document.querySelector('[data-head]');
    if (!head) { return; }

    let last = window.scrollY;
    let frame = 0;
    let held = false;
    let pinned = false;
    let height = '';

    function check() {
      frame = 0;
      const y = window.scrollY;
      const moved = y - last;
      head.classList.toggle('is-scrolled', y > 8);      /* 後台頁首用：離開頂端後收起問候與標籤 */
      if (y < 80 || pinned) {
        head.classList.remove('is-hidden');
        last = y;
      } else if (held) {
        head.classList.add('is-hidden');
        last = y;
      } else if (Math.abs(moved) > 4) {
        head.classList.toggle('is-hidden', moved > 0);
        last = y;
      }

      const now = head.classList.contains('is-hidden') ? '0px' : `${head.offsetHeight}px`;
      if (now !== height) {
        height = now;
        document.documentElement.style.setProperty('--head-height', height);
      }

      /* 手機選單打開時底色是白的，不變色 */
      const middle = head.offsetHeight / 2;
      const onDeep = !head.classList.contains('is-menu-open')
        && [...document.querySelectorAll('[data-head-deep]')].some((block) => {
          const box = block.getBoundingClientRect();
          return box.top <= middle && box.bottom >= middle;
        });
      head.classList.toggle('is-on-deep', onDeep);
    }

    function queue() {
      if (!frame) { frame = requestAnimationFrame(check); }
    }

    document.addEventListener('scroll', queue, { passive: true });
    document.addEventListener('head:hold', (event) => { held = event.detail; queue(); });
    document.addEventListener('nav:jump', (event) => {
      pinned = true;
      check();
      pinned = event.detail;
    });
    window.addEventListener('resize', queue);
    document.addEventListener('drawer:change', check);
    check();
  });
})();
