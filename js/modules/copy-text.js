/* 複製文字（加入我們的收件信箱）
   <button data-copy="要複製的文字" data-copy-done="已複製" data-copy-failed="複製不了時的說明">
   後面緊接 <span role="status"></span>，結果寫在裡面，看得到也讀得出來，2.4 秒後清掉。 */
(function () {
  const timers = new WeakMap();

  /* http 網址或瀏覽器不允許時的備用做法 */
  function copyOld(text) {
    const focus = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.append(field);
    field.select();
    try { return document.execCommand('copy'); } catch (error) { return false; } finally {
      field.remove();
      if (focus) { focus.focus({ preventScroll: true }); }
    }
  }

  document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-copy]');
    if (!button) { return; }
    const status = button.nextElementSibling;
    let isDone = true;
    try { await navigator.clipboard.writeText(button.dataset.copy); } catch (error) { isDone = copyOld(button.dataset.copy); }
    clearTimeout(timers.get(button));
    status.textContent = '';
    requestAnimationFrame(() => { status.textContent = isDone ? button.dataset.copyDone : button.dataset.copyFailed; });
    timers.set(button, setTimeout(() => { status.textContent = ''; }, isDone ? 2400 : 6000));
  });
})();
