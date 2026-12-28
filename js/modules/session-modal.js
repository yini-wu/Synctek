/* 登入逾時視窗（後台詳細頁、編輯頁）
   填到一半按儲存，後端回 form:result { form, expired: true } 時跳出 [data-session-modal]，內容留著。
   打開時焦點在「重新登入」[data-session-login]，關掉後回到剛才按的按鈕。 */
(function () {
  const modal = document.querySelector('[data-session-modal]');
  if (!modal) { return; }
  const login = modal.querySelector('[data-session-login]');
  let back;

  document.addEventListener('form:result', (event) => {
    const { form, expired } = event.detail;
    if (!expired) { return; }
    const pressed = document.activeElement;
    back = pressed && pressed.form === form && pressed.type === 'submit' ? pressed : form.querySelector('[type="submit"]');
    window.bootstrap.Modal.getOrCreateInstance(modal).show();
  });

  modal.addEventListener('shown.bs.modal', () => login.focus());
  modal.addEventListener('hidden.bs.modal', () => { if (back) { back.focus(); } });
  login.addEventListener('click', () => window.bootstrap.Modal.getInstance(modal).hide());
})();
