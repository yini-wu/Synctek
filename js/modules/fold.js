/* 展開收合（加入我們的職缺）
   <ul data-fold-group> 裡的 <button data-fold aria-expanded="false" aria-controls="內容 id">：一次只開一個，再按一次收起。
   每次改變後派發 fold:change，detail 是 { id, isOpen }，id 是內容的 id。樣式在 _accordion-row.scss。 */
(function () {
  if (!document.querySelector('[data-fold]')) { return; }

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  function set(button, isOpen) {
    if (button.getAttribute('aria-expanded') === String(isOpen)) { return; }
    button.setAttribute('aria-expanded', String(isOpen));
    document.dispatchEvent(new CustomEvent('fold:change', { detail: { id: button.getAttribute('aria-controls'), isOpen } }));
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-fold]');
    if (!button) { return; }
    const isOpen = button.getAttribute('aria-expanded') !== 'true';
    const group = button.closest('[data-fold-group]');
    if (isOpen && group) {
      group.querySelectorAll('[data-fold]').forEach((other) => { if (other !== button) { set(other, false); } });
    }
    set(button, isOpen);
    /* 上面那一項收起來時，剛點的這一項可能被推出畫面，展開後捲回看得到的位置 */
    if (isOpen) {
      setTimeout(() => {
        if (button.getBoundingClientRect().top < 0) {
          button.scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' });
        }
      }, still.matches ? 0 : 460);
    }
  });
})();
