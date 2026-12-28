/* 紙娃娃的空位（加入我們）
   <button data-seat-open="job1">：點了展開對應的職缺，展開後把焦點移過去並捲到畫面中間。
   <g data-seat="job1">：該職缺展開時加 is-on，虛線的人換成橘色實心。job1 是職缺內容的 id。
   展開收合由 fold.js 負責，這裡只聽 fold:change。 */
(function () {
  if (!document.querySelector('[data-seat]')) { return; }

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.addEventListener('fold:change', (event) => {
    const id = CSS.escape(event.detail.id);
    const seat = document.querySelector(`[data-seat="${id}"]`);
    const label = document.querySelector(`[data-seat-open="${id}"]`);
    if (seat) { seat.classList.toggle('is-on', event.detail.isOpen); }
    if (label) { label.setAttribute('aria-expanded', String(event.detail.isOpen)); }
  });

  document.addEventListener('click', (event) => {
    const label = event.target.closest('[data-seat-open]');
    if (!label) { return; }
    const button = document.querySelector(`[data-fold][aria-controls="${CSS.escape(label.dataset.seatOpen)}"]`);
    if (!button) { return; }
    if (button.getAttribute('aria-expanded') !== 'true') { button.click(); }
    setTimeout(() => {
      button.focus({ preventScroll: true });
      button.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' });
    }, still.matches ? 0 : 460);
  });
})();
