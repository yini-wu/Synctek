/* 刪除確認（後台詳細頁、編輯頁）
   <div data-confirm> 裡面有 <button data-confirm-open> 與 <div data-confirm-box hidden>，box 裡的取消是 <button data-confirm-cancel>。
   按「刪除」原地展開，焦點移到「取消」；按取消或 Esc 收起，焦點回到「刪除」。真正刪除由 box 裡的表單送到後端。 */
(function () {
  document.querySelectorAll('[data-confirm]').forEach((area) => {
    const open = area.querySelector('[data-confirm-open]');
    const box = area.querySelector('[data-confirm-box]');
    const cancel = area.querySelector('[data-confirm-cancel]');

    function set(isOpen) {
      box.hidden = !isOpen;
      open.hidden = isOpen;
      (isOpen ? cancel : open).focus({ preventScroll: true });
      if (isOpen) { box.scrollIntoView({ block: 'nearest' }); }
    }

    open.addEventListener('click', () => set(true));
    cancel.addEventListener('click', () => set(false));
    box.addEventListener('keydown', (event) => { if (event.key === 'Escape') { set(false); } });
  });
})();
