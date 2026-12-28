/* 送出前檢查漏填（後台表單，一般送出、由後端換頁）
   <form data-check novalidate>，每個欄位 <div class="field" data-field data-required="漏填時的說明">，
   裡面有輸入框與 <p class="fieldError" data-error hidden>。
   有漏填就不送出，焦點移到第一個漏填的欄位。都有填就照一般方式送出，後端要再檢查一次。
   前台表單不換頁、由事件回應，用的是 form-check.js。 */
(function () {
  document.querySelectorAll('form[data-check]').forEach((form) => {
    const fields = [...form.querySelectorAll('[data-field]')];
    const controlOf = (field) => field.querySelector('input, textarea, select');

    function setError(field, text) {
      const note = field.querySelector('[data-error]');
      note.textContent = text;
      note.hidden = !text;
      if (text) { controlOf(field).setAttribute('aria-invalid', 'true'); } else { controlOf(field).removeAttribute('aria-invalid'); }
    }

    form.addEventListener('submit', (event) => {
      const wrong = fields.filter((field) => {
        const control = controlOf(field);
        const empty = Boolean(field.dataset.required) && !control.disabled && !control.value.trim();
        setError(field, empty ? field.dataset.required : '');
        return empty;
      });
      if (!wrong.length) { return; }
      event.preventDefault();
      controlOf(wrong[0]).focus();
    });

    /* 開始打字就收掉該欄的紅字 */
    form.addEventListener('input', (event) => {
      const field = event.target.closest('[data-field]');
      if (field && event.target === controlOf(field)) { setError(field, ''); }
    });
  });
})();
