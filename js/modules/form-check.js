/* 表單檢查、送出、收執聯（線上報修、聯絡我們）
   <div data-form-box data-state="fill">            目前狀態：fill 填寫中、error 有漏填、sending 送出中、failed 送不出去、done 已送出
     <div data-form-view="fill"> … <form data-form="repair"> … </div>
     <div data-form-view="done" hidden> 收執聯 </div>
   欄位 <div class="field" data-field="tel">，值就是欄位的 name：
     data-required="漏填時的說明"；data-pattern="正規式" 加 data-pattern-error="格式不對的說明"，有填才檢查
     data-show-when="kind=其他"：kind 選「其他」才出現，沒出現時不檢查也不送出
     data-keep：按「再報修一件」時保留
   收執聯 data-receipt="欄位名"：可加 data-prefix、data-suffix、data-empty（沒填時的文字）；檔案欄位顯示件數，加 data-names 改列檔名
   這裡不連後端，只用事件溝通（目前由 form-demo.js 回應示範結果）：
   送出 form:submit   detail { form, data }           data 是 FormData，含檔案
   接收 form:result   detail { form, number } 成功；{ form, errors: { code: '說明' } } 欄位有誤；{ form, failed: true } 送不出去
   送出 form:captcha  detail { form, action }         new 換一張、say 播放語音 */
(function () {
  document.querySelectorAll('[data-form-box]').forEach((box) => {
    const form = box.querySelector('[data-form]');
    if (!form) { return; }

    const fields = [...form.querySelectorAll('[data-field]')];
    const summary = form.querySelector('[data-form-summary]');
    const alertText = form.querySelector('[data-form-alert]');
    const views = [...box.querySelectorAll('[data-form-view]')];
    const nameOf = (field) => field.dataset.field;
    const fieldOf = (name) => fields.find((field) => nameOf(field) === name);
    const controlsOf = (field) => [...field.querySelectorAll('input, textarea, select')];

    function send(name, detail) { document.dispatchEvent(new CustomEvent(name, { detail: { form, ...detail } })); }

    function valueOf(name) {
      const control = form.elements[name];
      return control && typeof control.value === 'string' ? control.value.trim() : '';
    }

    /* ---- 錯誤文字 ---- */
    function setError(field, text) {
      const note = field.querySelector('[data-error]');
      const target = field.matches('fieldset') ? field : controlsOf(field)[0];
      note.textContent = text;
      note.hidden = !text;
      if (text) { target.setAttribute('aria-invalid', 'true'); } else { target.removeAttribute('aria-invalid'); }
    }

    const wrong = () => fields.filter((field) => !field.querySelector('[data-error]').hidden);

    function updateSummary() {
      if (box.dataset.state !== 'error') { return; }
      const count = wrong().length;
      summary.hidden = count === 0;
      summary.textContent = summary.dataset.text.replace('{n}', count);
      if (!count) { box.dataset.state = 'fill'; }
    }

    function patternError(field) {
      const { pattern, patternError: text } = field.dataset;
      if (!pattern) { return ''; }
      const control = controlsOf(field)[0];
      const half = control.value.normalize('NFKC').trim();      /* 全形數字、括號換成半形 */
      if (!half) { return ''; }
      if (control.value !== half) { control.value = half; }
      return new RegExp(`^(?:${pattern})$`).test(half) ? '' : text;
    }

    function check(field) {
      if (field.hidden) { return ''; }
      if (field.dataset.required && !valueOf(nameOf(field))) { return field.dataset.required; }
      return patternError(field);
    }

    function showErrors() {
      const list = wrong();
      box.dataset.state = 'error';
      updateSummary();
      alertText.textContent = '';
      setTimeout(() => { alertText.textContent = summary.textContent; }, 100);
      const target = controlsOf(list[0])[0];
      target.focus({ preventScroll: true });
      list[0].scrollIntoView({ block: 'center' });
    }

    /* ---- 依選項出現的欄位 ---- */
    function toggleFollow() {
      fields.filter((field) => field.dataset.showWhen).forEach((field) => {
        const [name, value] = field.dataset.showWhen.split('=');
        const show = valueOf(name) === value;
        if (field.hidden !== show) { return; }
        field.hidden = !show;
        controlsOf(field).forEach((control) => { control.disabled = !show; });
        setError(field, '');
      });
    }

    /* 打字時只收掉紅字；離開欄位（change）才檢查格式，不在還沒打完時就報錯 */
    function onEdit(event) {
      const field = event.target.closest('[data-field]');
      if (!field) { return; }
      setError(field, event.type === 'change' ? patternError(field) : '');
      toggleFollow();
      updateSummary();
    }
    form.addEventListener('input', onEdit);
    form.addEventListener('change', onEdit);

    /* ---- 切換畫面 ---- */
    function show(state) {
      box.dataset.state = state;
      views.forEach((view) => { view.hidden = view.dataset.formView !== (state === 'done' ? 'done' : 'fill'); });
    }

    function fillReceipt(number) {
      box.querySelectorAll('[data-receipt]').forEach((slot) => {
        const { receipt, prefix = '', suffix = '', empty = '' } = slot.dataset;
        const control = form.elements[receipt];
        let text = valueOf(receipt);
        if (control && control.disabled) { text = ''; }
        if (control && control.type === 'file') {
          const files = [...control.files];
          text = 'names' in slot.dataset ? files.map((file) => file.name).join('\n') : String(files.length || '');
        }
        slot.textContent = text ? prefix + text + suffix : empty;
      });
      const place = box.querySelector('[data-receipt-number]');
      if (place) { place.textContent = number || ''; }
    }

    /* ---- 送出 ---- */
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (box.dataset.state === 'sending') { return; }         /* 連按只送一次 */
      fields.forEach((field) => setError(field, check(field)));
      if (wrong().length) { showErrors(); return; }
      summary.hidden = true;
      alertText.textContent = '';
      box.dataset.state = 'sending';
      form.setAttribute('aria-busy', 'true');
      send('form:submit', { data: new FormData(form) });
    });

    document.addEventListener('form:result', (event) => {
      const { form: target, number, errors, failed } = event.detail;
      if (target !== form || box.dataset.state !== 'sending') { return; }
      form.removeAttribute('aria-busy');
      if (failed) {
        box.dataset.state = 'failed';
        summary.hidden = false;
        summary.textContent = summary.dataset.failed;
        alertText.textContent = summary.dataset.failed;
        return;
      }
      if (errors && Object.keys(errors).length) {
        Object.entries(errors).forEach(([name, text]) => { if (fieldOf(name)) { setError(fieldOf(name), text); } });
        showErrors();
        return;
      }
      fillReceipt(number);
      show('done');
      const title = box.querySelector('[data-receipt-title]');
      title.focus({ preventScroll: true });
      title.scrollIntoView({ block: 'center' });
    });

    /* ---- 再填一件：聯絡資料留著，其他清空 ---- */
    const again = box.querySelector('[data-form-again]');
    if (again) {
      again.addEventListener('click', () => {
        const kept = fields.filter((field) => 'keep' in field.dataset).map((field) => [controlsOf(field)[0], valueOf(nameOf(field))]);
        form.reset();                                          /* file-drop.js、form-carry.js 會聽 reset 一起清空 */
        kept.forEach(([control, value]) => { control.value = value; });
        fields.forEach((field) => setError(field, ''));
        toggleFollow();
        send('form:captcha', { action: 'new' });
        show('fill');
        const first = controlsOf(fields[0])[0];
        first.focus({ preventScroll: true });
        fields[0].scrollIntoView({ block: 'center' });
      });
    }

    /* ---- 驗證碼的兩顆按鈕 ---- */
    form.querySelectorAll('[data-captcha]').forEach((button) => {
      button.addEventListener('click', () => {
        send('form:captcha', { action: button.dataset.captcha });
        if (button.dataset.captcha !== 'new') { return; }
        form.elements.code.value = '';
        form.elements.code.focus();
      });
    });

    toggleFollow();
  });
})();
