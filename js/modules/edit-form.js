/* 編輯頁的檢查與儲存（後台編輯消息、編輯案例、編輯職缺、編輯帳號），不換頁儲存
   <form id="editForm" data-edit-form data-edit-status="0" data-edit-heading="編輯消息"
         data-status-list="is-done 已發布,is-schedule 排程中,is-draft 草稿">
   表單在右邊，左邊的欄位用 form="editForm" 連過來。送出按鈕是 name="action"，value 是 publish 發布、draft 存草稿。
   欄位 [data-field="title"] data-required="漏填的說明"；data-only="publish" 是發布時才檢查。裡面要有 [data-error]。
   編輯列 [data-field="links"] data-rows-error="說明"：每一列每一欄都要填、[data-url] 要是網址；整列空白的不算，儲存後會拿掉。
     加 data-rows-strict 時整列空白也算漏填（附件名稱）。
     加 data-rows-least="2" data-rows-least-error="說明"：有放就至少要這麼多列，一列都沒有不算（功能截圖）。
     加 data-rows-needed 時至少要有一列有填（職缺的工作內容、條件）。
   只有一顆「儲存」、用開關決定要不要公開的頁面（職缺）：表單加 data-edit-switch="開關的 name"，打開才檢查 data-only="publish" 的欄位。
   <textarea data-one-line> 是會自動變高的單行欄位，按 Enter 不換行。
   格式 [data-field] data-pattern="正規式" data-pattern-error="說明"：整欄要符合，前後空白由後端去掉（帳號、信箱、密碼）。
   要跟另一欄一樣 data-same="另一欄的 name" data-same-error="說明"；不能一樣 data-differ、data-differ-error（修改密碼）。
   選填的網址 [data-field] data-url-error="說明"，輸入框加 data-url：有填才檢查。hidden 的欄位、包在 hidden 區塊裡的欄位不檢查（沒有圖片時的替代文字、還沒打開的密碼欄）。
   formtarget="_blank" 的按鈕（預覽）照一般方式送出，不檢查也不存檔。
   不直接連後端，用事件溝通（目前由 edit-demo.js 回應示範結果）：
   送出 form:submit  detail { form, data }                data 是 FormData，action 在裡面
   接收 form:result  detail { form, saved: { status: '0', message: '已發布，前台看得到了', url: '這一則的編輯網址', files: ['新附件的編號'] } }
                     （編輯案例的 files 是新截圖的編號）
                     saved 加 userName: '姓名' 時，頁首的問候 [data-user-hello] 跟著換（改了自己的帳號）
                     { form, errors: { title: '說明' } }   後端檢查沒過
                     { form, failed: true }                沒有儲存成功，內容留著
                     { form, expired: true }               登入逾時，視窗在 session-modal.js
   第一次存好後：data-edit-first 的區塊收起來，data-edit-next="文字" 換成那段文字（補答案頁）。
   改了沒儲存就離開，瀏覽器會先問一次。 */
(function () {
  const form = document.querySelector('[data-edit-form]');
  if (!form) { return; }

  const fields = [...document.querySelectorAll('[data-field]')];
  const wrongBox = form.querySelector('[data-edit-wrong]');
  const failedBox = form.querySelector('[data-edit-failed]');
  const message = form.querySelector('[data-edit-message]');
  let saving = false;
  let dirty = false;

  const isRows = (field) => 'rowsError' in field.dataset;
  const rowsOf = (field) => [...field.querySelectorAll('li')].map((row) => [...row.querySelectorAll('input:not([type="hidden"]), textarea')]);
  const controlOf = (field) => field.querySelector('[data-editor-content]') || field.querySelector('input, textarea, select');
  const isBlank = (control) => (control.isContentEditable ? !control.textContent.trim() && !control.querySelector('img') : !control.value.trim());

  /* 只收 http、https、mailto、tel 和站內路徑；沒寫開頭的網域自動補 https:// */
  function fixUrl(text) {
    const url = text.trim();
    if (/^(https?:\/\/\S+|mailto:\S+|tel:\S+|\/(?!\/)\S*)$/i.test(url)) { return url; }
    return /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(url) ? `https://${url}` : '';
  }

  /* ---- 錯誤 ---- */
  function setError(field, text, controls) {
    const note = field.querySelector('[data-error]');
    note.textContent = text;
    note.hidden = !text;
    field.querySelectorAll('[aria-invalid]').forEach((control) => control.removeAttribute('aria-invalid'));
    if (text) { controls.forEach((control) => control.setAttribute('aria-invalid', 'true')); }
  }

  /* 網址完整就順便補上 https://，回傳有沒有問題 */
  function isBadUrl(control) {
    const url = fixUrl(control.value);
    if (url) { control.value = url; }
    return !url;
  }

  /* 格式、兩欄要一樣、兩欄不能一樣，回傳錯誤說明 */
  function wrongFormat(field, control) {
    const { pattern, patternError, same, sameError, differ, differError } = field.dataset;
    if (pattern && !new RegExp(`^(?:${pattern})$`).test(control.value)) { return patternError; }
    if (same && control.value !== form.elements[same].value) { return sameError; }
    return differ && control.value === form.elements[differ].value ? differError : '';
  }

  /* 回傳 { text: 錯誤說明, controls: 有問題的輸入框 }，沒有問題時 text 是空的 */
  function check(field, action) {
    const fine = { text: '', controls: [] };
    const { only, required, urlError, rowsError, rowsLeast, rowsLeastError } = field.dataset;
    if (field.closest('[hidden]') || (only && only !== action)) { return fine; }
    if (!isRows(field)) {
      const control = controlOf(field);
      if (isBlank(control)) { return required ? { text: required, controls: [control] } : fine; }
      const wrongText = wrongFormat(field, control);
      if (wrongText) { return { text: wrongText, controls: [control] }; }
      return urlError && isBadUrl(control) ? { text: urlError, controls: [control] } : fine;
    }
    if ('rowsNeeded' in field.dataset && rowsOf(field).every((row) => row.every(isBlank))) { return { text: rowsError, controls: rowsOf(field).flat().slice(0, 1) }; }
    const wrong = wrongInRows(field);
    if (wrong.length) { return { text: rowsError, controls: wrong }; }
    const count = rowsOf(field).length;
    return count && count < Number(rowsLeast) ? { text: rowsLeastError, controls: [] } : fine;
  }

  function wrongInRows(field) {
    return rowsOf(field).filter((row) => 'rowsStrict' in field.dataset || !row.every(isBlank)).flat().filter((control) => {
      return 'url' in control.dataset ? isBadUrl(control) : isBlank(control);
    });
  }

  function say(text, isDone) {
    const node = document.createElement('span');
    node.className = isDone ? 'statusMark is-done is-wrap' : '';
    node.textContent = text;
    message.replaceChildren(...(text ? [node] : []));
  }

  function showWrong() {
    wrongBox.hidden = false;
    /* 第一個有錯的欄位：焦點到有問題的輸入框；張數不夠時沒有輸入框，焦點到選擇檔案的按鈕 */
    const first = fields.find((field) => !field.querySelector('[data-error]').hidden);
    if (first) { (first.querySelector('[aria-invalid="true"]') || first.querySelector('[data-rows-add], [data-drop-button]')).focus(); }
  }

  /* ---- 送出 ---- */
  form.addEventListener('submit', (event) => {
    const button = event.submitter || form.querySelector('[type="submit"]');
    if (button.formTarget === '_blank') { return; }
    event.preventDefault();
    if (saving) { return; }                                  /* 連按只送一次 */
    wrongBox.hidden = true;
    failedBox.hidden = true;
    say('');
    const { editSwitch } = form.dataset;
    const action = !editSwitch ? button.value : form.elements[editSwitch].checked ? 'publish' : 'draft';
    fields.forEach((field) => {
      const { text, controls } = check(field, action);
      setError(field, text, controls);
    });
    if (fields.some((field) => !field.querySelector('[data-error]').hidden)) { showWrong(); return; }

    const data = new FormData(form);
    data.set(button.name, button.value);
    saving = true;
    dirty = false;                                           /* 儲存途中又改，會再變回 true */
    form.setAttribute('aria-busy', 'true');
    say('儲存中');
    document.dispatchEvent(new CustomEvent('form:submit', { detail: { form, data } }));
  });

  /* 在輸入框按 Enter 不送出，避免寫到一半就發布 */
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.form === form && event.target.matches('input, [data-one-line]')) { event.preventDefault(); }
  });

  /* ---- 結果。用 capture，讓 publish-date.js 收到時狀態已經更新 ---- */
  document.addEventListener('form:result', (event) => {
    const { form: target, saved, errors, failed, expired } = event.detail;
    if (target !== form || !saving) { return; }
    saving = false;
    form.removeAttribute('aria-busy');
    say('');
    if (!saved) {
      dirty = true;
      if (expired) { return; }
      const wrong = errors ? fields.filter((field) => errors[field.dataset.field]) : [];
      if (wrong.length) {
        wrong.forEach((field) => setError(field, errors[field.dataset.field], isRows(field) ? rowsOf(field).flat() : [controlOf(field)]));
        showWrong();
      } else {
        failedBox.hidden = false;
        failedBox.scrollIntoView({ block: 'nearest' });
      }
      return;
    }

    form.dataset.editStatus = saved.status;
    const [mark, ...name] = form.dataset.statusList.split(',')[saved.status].split(' ');
    document.querySelectorAll('[data-edit-mark]').forEach((node) => { node.className = `statusMark ${mark}`; node.textContent = name.join(' '); });

    /* 新增的存好後就變成編輯：換標題、網址，出現刪除 */
    const heading = document.querySelector('[data-edit-title]');
    document.title = document.title.replace(heading.textContent, form.dataset.editHeading);
    heading.textContent = form.dataset.editHeading;
    document.querySelectorAll('[data-edit-delete]').forEach((block) => { block.hidden = false; });
    /* 只有第一次才需要的區塊收起來，其他標題換成編輯時的文字（補答案） */
    document.querySelectorAll('[data-edit-first]').forEach((block) => { block.hidden = true; });
    document.querySelectorAll('[data-edit-next]').forEach((node) => { node.textContent = node.dataset.editNext; });
    if (saved.userName) { document.querySelectorAll('[data-user-hello]').forEach((node) => { node.textContent = `${saved.userName} 你好`; }); }
    if (saved.url) { history.replaceState(history.state, '', saved.url); }

    fields.filter((field) => isRows(field) && !('rowsStrict' in field.dataset)).forEach((field) => {
      field.querySelectorAll('li').forEach((row) => { if ([...row.querySelectorAll('input, textarea')].every(isBlank)) { row.remove(); } });
    });
    say(saved.message, true);
  }, true);

  /* ---- 又改了內容：收掉該欄的紅字與上一次的結果 ---- */
  function onEdit(event) {
    const field = event.target.closest('[data-field]');
    if (!field && event.target.form !== form) { return; }
    dirty = true;
    if (field) { setError(field, ''); }
    if (fields.every((item) => item.querySelector('[data-error]').hidden)) { wrongBox.hidden = true; }
    if (!saving) { say(''); }
  }
  document.addEventListener('input', onEdit);
  document.addEventListener('change', onEdit);

  /* ---- 沒儲存就離開 ---- */
  window.addEventListener('beforeunload', (event) => { if (dirty) { event.preventDefault(); } });
  /* 確定刪除就不用再問 */
  document.querySelectorAll('[data-confirm-box] form').forEach((remove) => remove.addEventListener('submit', () => { dirty = false; }, true));
})();
