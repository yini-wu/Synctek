/* 處理狀態與紀錄（後台報修詳細、聯絡詳細），不換頁儲存
   <form data-record-form>：欄位 status 處理狀態、by 處理人、note 處理紀錄。改狀態或寫紀錄時一定要有處理人，
   漏填的說明寫在處理人那一欄 [data-record-by] 的 data-error-status（改了狀態）、data-error-note（只寫紀錄）。
   不直接連後端，用事件溝通（跟前台表單 form-check.js 同名；目前由 detail-demo.js 回應示範結果）：
   送出 form:submit  detail { form, data }                data 是 FormData
   接收 form:result  detail { form, record: { time: '2026-12-18 09:30', by, status, text } }  成功；status 是新狀態的名稱，沒改就留空
                     { form, errors: { by: '說明' } }     後端檢查沒過
                     { form, failed: true }               沒有儲存成功，內容留著
                     { form, expired: true }              登入逾時，內容留著；視窗在 session-modal.js */
(function () {
  const form = document.querySelector('[data-record-form]');
  if (!form) { return; }

  const { by, note } = form.elements;
  const byField = form.querySelector('[data-record-by]');
  const error = byField.querySelector('[data-error]');
  const failed = form.querySelector('[data-record-failed]');
  const message = form.querySelector('[data-record-message]');
  let saving = false;
  const radios = [...form.elements.status];
  /* 目前存著的值就是 HTML 的預設值（checked、value 屬性），儲存成功後一起更新 */
  const savedStatus = () => (radios.find((radio) => radio.defaultChecked) || {}).value;

  function setError(text) {
    error.textContent = text;
    error.hidden = !text;
    if (text) { by.setAttribute('aria-invalid', 'true'); by.focus(); } else { by.removeAttribute('aria-invalid'); }
  }

  function say(text, isDone) {
    const node = document.createElement('span');
    node.className = isDone ? 'statusMark is-done' : '';
    node.textContent = text;
    message.replaceChildren(...(text ? [node] : []));
  }

  /* 新的紀錄加在最上面 */
  function addRecord({ time, by: name, status, text }) {
    const area = document.querySelector('[data-record-area]');
    const item = area.querySelector('template').content.firstElementChild.cloneNode(true);
    const fill = (key, value) => {
      const node = item.querySelector(`[data-record="${key}"]`);
      if (value) { node.textContent = value; } else { node.remove(); }
    };
    fill('time', time);
    item.querySelector('time').dateTime = time.replace(' ', 'T');
    fill('by', name || '未指定');
    fill('status', status && `狀態改成「${status}」`);
    fill('text', text);
    area.querySelector('ol').prepend(item);
    area.hidden = false;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (saving) { return; }                                  /* 連按只送一次 */
    const statusChanged = form.elements.status.value !== savedStatus();
    const hasNote = Boolean(note.value.trim());
    const name = by.value.trim();
    failed.hidden = true;
    say('');
    if (!name && (statusChanged || hasNote)) {
      setError(statusChanged ? byField.dataset.errorStatus : byField.dataset.errorNote);
      return;
    }
    setError('');
    if (!statusChanged && !hasNote && name === by.defaultValue.trim()) { say('沒有要儲存的變更'); return; }
    saving = true;
    form.setAttribute('aria-busy', 'true');
    say('儲存中');
    document.dispatchEvent(new CustomEvent('form:submit', { detail: { form, data: new FormData(form) } }));
  });

  document.addEventListener('form:result', (event) => {
    const { form: target, record, errors, failed: isFailed, expired } = event.detail;
    if (target !== form || !saving) { return; }
    saving = false;
    form.removeAttribute('aria-busy');
    say('');
    if (errors && errors.by) { setError(errors.by); return; }
    if (expired) { return; }
    if (isFailed || !record) {
      failed.hidden = false;
      failed.scrollIntoView({ block: 'nearest' });
      return;
    }

    addRecord(record);
    note.value = '';
    radios.forEach((radio) => { radio.defaultChecked = radio.checked; });
    by.defaultValue = by.value;
    /* 標題列的狀態跟著換：圖形與文字從選中的那一顆複製 */
    const mark = document.querySelector('[data-record-current]');
    const picked = form.querySelector('[name="status"]:checked + .statusMark');
    if (mark && picked) { mark.className = picked.className; mark.textContent = picked.textContent; }
    say('已儲存', true);
  });

  /* 又改了內容，就收掉上一次的結果；處理人有動就收掉紅字 */
  function onEdit(event) {
    if (event.target === by && by.value.trim()) { setError(''); }
    if (!saving) { say(''); }
  }
  form.addEventListener('input', onEdit);
  form.addEventListener('change', onEdit);
})();
