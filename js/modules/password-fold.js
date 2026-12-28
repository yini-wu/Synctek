/* 重設密碼、修改密碼（後台編輯帳號）：平常只有一顆按鈕，按了才出現密碼欄
   <section data-password> 裡有 [data-password-open] 按鈕所在的區塊、[data-password-fields] 密碼欄、[data-password-cancel] 取消。
   收起時密碼欄加 disabled，不會送出；edit-form.js 也不檢查 hidden 裡的欄位。
   新增帳號時由後端直接輸出打開的樣子（-open 與 -cancel 加 hidden），存好後換成編輯的樣子：
   [data-password-next="文字"] 是存好後要換上的文字。 */
(function () {
  const area = document.querySelector('[data-password]');
  if (!area) { return; }

  const open = area.querySelector('[data-password-open]');
  const button = open.querySelector('button');
  const block = area.querySelector('[data-password-fields]');
  const cancel = area.querySelector('[data-password-cancel]');
  const show = area.querySelector('[data-show-password]');
  const inputs = [...block.querySelectorAll('.inputBox')];

  function toggle(isOpen) {
    block.hidden = !isOpen;
    open.hidden = isOpen;
    inputs.forEach((input) => { input.disabled = !isOpen; });
  }

  function clear() {
    inputs.forEach((input) => {
      const isUsed = input.value || input.hasAttribute('aria-invalid');
      input.value = '';
      if (isUsed) { input.dispatchEvent(new Event('input', { bubbles: true })); }      /* 讓 edit-form.js 收掉紅字 */
    });
    hide();
  }
  function hide() {
    show.checked = false;
    show.dispatchEvent(new Event('change', { bubbles: true }));
  }

  button.addEventListener('click', () => {
    toggle(true);
    inputs.find((input) => !input.closest('[hidden]')).focus();
  });
  cancel.addEventListener('click', () => {
    clear();
    toggle(false);
    button.focus();
  });

  /* 存好了：清空、收起。這裡不派發 input，才不會又變成「還沒儲存」 */
  document.addEventListener('form:result', (event) => {
    if (!event.detail.saved) { return; }
    inputs.forEach((input) => { input.value = ''; });
    hide();
    toggle(false);
    cancel.hidden = false;
    area.querySelectorAll('[data-password-next]').forEach((node) => { node.textContent = node.dataset.passwordNext; });
  });

  toggle(!block.hidden);      /* 照後端輸出的樣子，補上 disabled */
})();
