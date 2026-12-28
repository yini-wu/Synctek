/* 這題不用補／改回待補（後台補答案），不換頁儲存
   <form id="skipForm" data-skip-form> 裡面有 <input type="hidden" name="skip" value="1">（按下去要送的值：1 不用補、0 改回待補），
   按鈕寫 form="skipForm"，按鈕文字 data-on（已標成不用補時）、data-off；說明 [data-skip-hint] 也一樣。
   不檢查答案有沒有填，已經寫的內容不動。用事件溝通，格式跟 edit-form.js 相同（目前由 chat-admin-demo.js 回應示範結果）：
   送出 form:submit  detail { form, data }        data 裡是 skip
   接收 form:result  detail { form, saved: {} }   成功；failed: true 沒有儲存成功；expired: true 登入逾時 */
(function () {
  const form = document.querySelector('[data-skip-form]');
  if (!form) { return; }
  const button = document.querySelector(`button[form="${form.id}"]`);
  const hint = document.querySelector('[data-skip-hint]');
  const failedBox = document.querySelector('[data-skip-failed]');
  const { skip } = form.elements;
  let saving = false;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (saving) { return; }
    saving = true;
    failedBox.hidden = true;
    document.dispatchEvent(new CustomEvent('form:submit', { detail: { form, data: new FormData(form) } }));
  });

  document.addEventListener('form:result', (event) => {
    const { form: target, saved, expired } = event.detail;
    if (target !== form || !saving) { return; }
    saving = false;
    if (expired) { return; }
    if (!saved) { failedBox.hidden = false; return; }
    const isSkipped = skip.value === '1';
    skip.value = isSkipped ? '0' : '1';
    [button, hint].forEach((node) => { node.textContent = isSkipped ? node.dataset.on : node.dataset.off; });
  });
})();
