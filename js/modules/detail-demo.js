/* 預覽用：讓後台詳細頁在沒有後端時也能儲存、刪除，並用 ?state= 直接看各狀態。串接時整個檔案移除，連同 admin.js 那行 import。
   wait 剛送進來、one 只有一張截圖或一個附件、three 三個附件（聯絡我們，由 admin-demo.js 顯示）、error 沒填處理人、saved 已儲存、failed 儲存失敗、timeout 登入逾時、
   delete 刪除確認、photo 截圖放大、talk 對話展開。failed 與 timeout 只發生一次，再按一次儲存就會成功。
   data-demo-remove="狀態" 的區塊，在該狀態時整塊拿掉。 */
(function () {
  const form = document.querySelector('[data-record-form]');
  if (!form) { return; }

  const state = new URLSearchParams(location.search).get('state') || '';
  const { page } = document.body.dataset;                     /* repair 或 contact，也是列表頁的檔名 */
  const NOTES = {
    repair: '列印樣式已經改好，請黃先生重新列印，確認欄位完整。',
    contact: '已經跟林先生討論完，下週寄規劃書和報價。'
  };
  const { status, by, note } = form.elements;
  let trouble = { failed: { failed: true }, timeout: { expired: true } }[state];
  let last = { status: status.value, by: by.value };

  function now() {
    const date = new Date();
    const two = (number) => String(number).padStart(2, '0');
    return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(date.getHours())}:${two(date.getMinutes())}`;
  }

  document.addEventListener('form:submit', (event) => {
    if (event.detail.form !== form) { return; }
    const data = Object.fromEntries(event.detail.data);
    setTimeout(() => {
      let result = trouble;
      trouble = null;
      if (!result) {
        const changed = data.status !== last.status;
        const name = data.by.trim();
        result = { record: {
          time: now(),
          by: name,
          status: changed ? form.querySelector('[name="status"]:checked + .statusMark').textContent : '',
          text: data.note.trim() || (changed ? '' : `處理人改成${name || '未指定'}`)
        } };
        last = { status: data.status, by: name };
      }
      document.dispatchEvent(new CustomEvent('form:result', { detail: { form, ...result } }));
    }, 500);
  });

  document.querySelectorAll('[data-confirm-box] form').forEach((remove) => {
    remove.addEventListener('submit', (event) => { event.preventDefault(); location.href = `${page}.html`; });
  });

  /* ---- 各狀態 ---- */
  document.querySelectorAll('[data-demo-remove]').forEach((block) => {
    if (block.dataset.demoRemove.split(' ').includes(state)) { block.remove(); }
  });

  if (state === 'wait') {
    [...status].forEach((radio) => { radio.defaultChecked = radio.value === '0'; });
    by.defaultValue = '';
    const mark = document.querySelector('[data-record-current]');
    mark.className = 'statusMark is-wait';
    mark.textContent = '待處理';
    const area = document.querySelector('[data-record-area]');
    area.querySelector('ol').replaceChildren();
    area.hidden = true;
    last = { status: '0', by: '' };
  }
  if (state === 'error') { status.value = '2'; by.value = ''; form.requestSubmit(); }
  if (state === 'saved' || state === 'failed' || state === 'timeout') {
    status.value = '2';
    note.value = NOTES[page];
    form.requestSubmit();
    if (state !== 'timeout') { setTimeout(() => form.querySelector('[type="submit"]').scrollIntoView({ block: 'center' }), 600); }
  }
  if (state === 'delete') { document.querySelector('[data-confirm-open]').click(); }
  if (state === 'photo') { document.querySelector('[data-photo]').click(); }
  if (state === 'talk') {
    const talk = document.querySelector('.foldRow');
    talk.open = true;
    talk.scrollIntoView({ block: 'center' });
  }
})();
