/* 顯示密碼（後台登入、編輯帳號）
   <input type="checkbox" data-show-password="密碼欄的 id">，多個欄位用空白分開。
   送出時一律換回密碼欄，瀏覽器才會正確提示儲存密碼。 */
(function () {
  document.querySelectorAll('[data-show-password]').forEach((box) => {
    const inputs = box.dataset.showPassword.split(' ').map((id) => document.getElementById(id)).filter(Boolean);
    const update = () => inputs.forEach((input) => { input.type = box.checked ? 'text' : 'password'; });

    box.addEventListener('change', update);
    if (box.form) {
      box.form.addEventListener('submit', () => { box.checked = false; update(); });
    }
    update();      /* 重新整理後瀏覽器可能記得勾選 */
  });
})();
