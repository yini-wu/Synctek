/* 預覽用：讓後台編輯頁在沒有後端時也能儲存、刪除、預覽，並用 ?state= 直接看各狀態。串接時整個檔案移除，連同 admin.js 那行 import。
   要排在 edit-form.js 等檔案之前：先換好示範內容，其他功能才照著內容開始。
   編輯消息：scheduled 排程中、draft 草稿、new 新增、error 新增時漏填、link／image／table 小表單打開、
   saved 已儲存、failed 儲存失敗、timeout 登入逾時、delete 刪除確認。
   編輯案例：draft、new、error、saved、failed、timeout、delete 同上，另外有 full 功能 6 點與截圖 3 張都滿了、file 選了不能用的檔案。
   編輯職缺：new（名額已滿）、error、saved、failed、timeout、delete 同上，另外有 closed 已關閉、full 已關閉而且名額已滿、new-open 新增（還有名額）、max 工作與條件各 6 點。
   編輯帳號在 account-demo.js，補答案在 chat-admin-demo.js。
   failed 與 timeout 只發生一次，再按一次就會成功。 */
(function () {
  const form = document.querySelector('[data-edit-form]');
  if (!form || 'demoAccount' in form.dataset || 'demoAnswer' in form.dataset) { return; }

  const state = new URLSearchParams(location.search).get('state') || '';
  const { date, pin, title, category, open: recruit } = form.elements;       /* category 只有編輯案例有，open 只有編輯職缺有 */
  const PINNED = title.value;
  let trouble = { failed: { failed: true }, timeout: { expired: true } }[state];
  let serial = 100;

  function day(offset) {
    const now = new Date();
    now.setDate(now.getDate() + offset);
    const two = (number) => String(number).padStart(2, '0');
    return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  }

  function setStatus(status, mark, name) {
    form.dataset.editStatus = status;
    document.querySelectorAll('[data-edit-mark]').forEach((node) => { node.className = `statusMark ${mark}`; node.textContent = name; });
  }
  function setNew(from, to) {
    document.querySelector('[data-edit-title]').textContent = to;
    document.title = document.title.replace(from, to);
    document.querySelectorAll('[data-edit-delete]').forEach((block) => { block.hidden = true; });
  }

  /* ---- 編輯案例：換成草稿或空白的內容 ---- */
  const isNew = state === 'new' || state === 'error';
  if (category && (isNew || state === 'draft')) {
    setStatus(isNew ? '' : '1', 'is-draft', isNew ? '還沒儲存' : '草稿');
    if (isNew) { setNew('編輯案例', '新增案例'); }
    const { region, client, summary, imageKeep, alt, url } = form.elements;
    title.value = isNew ? '' : '臺北市公立國民中學候用主任甄選系統';
    category.value = isNew ? '' : '1';
    region.value = isNew ? '' : '臺北市';
    client.value = isNew ? '' : '臺北市政府教育局';
    [summary, imageKeep, alt, url].forEach((control) => { control.value = ''; });
    form.elements.service.forEach((box) => { box.checked = false; });
    document.querySelector('[data-rows-list][data-demo-clear]').replaceChildren();
    const photo = document.querySelector('[data-photo-pick]');
    const image = photo.querySelector('[data-photo-image]');
    image.src = image.dataset.default;
    photo.querySelector('[data-photo-has]').hidden = true;
    photo.querySelector('[data-photo-remove]').hidden = true;
    photo.querySelector('[data-photo-none]').hidden = false;
    const label = photo.querySelector('[data-photo-open] [data-text]');
    label.textContent = label.dataset.text = '選擇圖片';
  }
  let ranked = category && category.value;                    /* 目前排在哪一類 */

  /* ---- 編輯職缺：已關閉、名額已滿、空白、各 6 點 ---- */
  if (recruit) {
    const lists = [...document.querySelectorAll('[data-rows-list]')];
    const isBlank = isNew || state === 'new-open';
    const { summary, pay } = form.elements;
    if (state === 'closed' || state === 'full') {
      setStatus('1', 'is-off', '已關閉');
      title.value = '示範職缺';
      summary.value = '示範文字：關閉的職缺內容會留著，要用時再打開。';
    }
    if (isBlank) {
      setStatus('', 'is-draft', '還沒儲存');
      setNew('編輯職缺', '新增職缺');
      [title, summary, pay].forEach((control) => { control.value = ''; });
      lists.forEach((list) => {
        list.replaceChildren(list.firstElementChild);
        list.querySelector('textarea').value = '';
      });
    }
    recruit.checked = !['closed', 'full', 'new', 'new-open'].includes(state);
    if (state === 'full' || state === 'new') { recruit.setAttribute('aria-disabled', 'true'); }
    if (state === 'max') {
      const more = [
        ['整理設計元件，讓各個系統長得一致', '示範文字：第五點工作', '示範文字：第六點工作'],
        ['願意學習無障礙規範', '示範文字：第五點條件', '示範文字：第六點條件']
      ];
      lists.forEach((list, index) => more[index].forEach((line, number) => {
        const row = list.parentElement.querySelector('[data-rows-template]').content.firstElementChild.cloneNode(true);
        const control = row.querySelector('textarea');
        control.id = control.id.replace('{n}', `m${number}`);
        control.value = line;
        list.append(row);
      }));
    }
  }
  function savedJob(data, before) {
    if (data.has('open')) { return { status: '0', message: before === '0' ? '已儲存，前台已經換成新內容' : '已儲存，開始招募，排在前台的最後一個' }; }
    return { status: '1', message: before === '0' ? '已儲存並關閉，前台看不到了' : '已儲存，前台還不會顯示' };
  }

  /* ---- 編輯消息：換成別則消息的內容 ---- */
  function fill({ status, mark, name, text, html, on }) {
    setStatus(status, mark, name);
    title.value = text;
    document.querySelector('[data-editor-content]').innerHTML = html;
    document.querySelectorAll('[data-drop-list], [data-field] [data-rows-list][data-demo-clear]').forEach((list) => list.replaceChildren());
    date.value = on;
    pin.checked = false;
    pin.dataset.pinCurrent = PINNED;
  }
  if (date && state === 'scheduled') {
    fill({ status: '1', mark: 'is-schedule', name: '排程中', text: '元旦連假期間的客服時間', html: '<p>（待填）內文</p>', on: day(1) > '2026-12-30' ? day(1) : '2026-12-30' });
  }
  if (date && state === 'draft') {
    fill({ status: '2', mark: 'is-draft', name: '草稿', text: '臺北市校園遊戲場管理平台更新操作手冊', html: '<p>（待填）內文</p>', on: '2026-12-18' });
  }
  if (date && isNew) {
    fill({ status: '', mark: 'is-draft', name: '還沒儲存', text: '', html: '<p><br></p>', on: day(0) });
    setNew('編輯消息', '新增消息');
  }

  /* ---- 儲存、刪除、預覽 ---- */
  function savedNews(data, before) {
    const status = data.get('action') === 'draft' ? '2' : data.get('date') > day(0) ? '1' : '0';
    const message = {
      0: before === '0' ? '已更新，前台已經換成新內容' : '已發布，前台看得到了',
      1: `已排程，${data.get('date')} 凌晨 0 點自動上架`,
      2: before === '0' ? '已改回草稿，前台看不到了' : '已存成草稿'
    }[status];
    return { status, message };
  }
  /* 新發布的、換了業務類型的，都排在那一類的第 1 件 */
  function savedCase(data, before) {
    if (data.get('action') === 'draft') { return { status: '1', message: before === '0' ? '已改回草稿，前台看不到了' : '已存成草稿' }; }
    const isMoved = data.get('category') !== ranked;
    const place = `排在「${category.options[category.selectedIndex].text}」的第 1 件`;
    ranked = data.get('category');
    return { status: '0', message: before !== '0' ? `已發布，${place}` : isMoved ? `已更新，改${place}` : '已更新，前台已經換成新內容' };
  }

  document.addEventListener('form:submit', (event) => {
    if (event.detail.form !== form) { return; }
    const { data } = event.detail;
    const before = form.dataset.editStatus;
    setTimeout(() => {
      let result = trouble;
      trouble = null;
      if (!result) {
        const files = data.getAll('fileId').filter((id) => !id).map(() => String(serial += 1));
        result = { saved: { ...(recruit ? savedJob : category ? savedCase : savedNews)(data, before), url: location.pathname, files } };
      }
      document.dispatchEvent(new CustomEvent('form:result', { detail: { form, ...result } }));
    }, 500);
  });

  document.querySelectorAll('[data-confirm-box] form').forEach((remove) => {
    remove.addEventListener('submit', (event) => { event.preventDefault(); location.href = remove.dataset.demoBack; });
  });
  form.querySelector('[formtarget="_blank"]').addEventListener('click', (event) => {
    event.preventDefault();
    window.open(event.currentTarget.getAttribute('formaction'), '_blank', 'noopener');
  });

  /* ---- 編輯案例：模擬選檔案、加滿 ---- */
  function putFiles(selector, files) {
    const input = document.querySelector(selector);
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  async function showFull() {
    const rows = document.querySelector('[data-rows]');
    const add = rows.querySelector('[data-rows-add]');
    while (!add.disabled) {
      add.click();
      const [name, text] = rows.querySelector('[data-rows-list]').lastElementChild.querySelectorAll('input, textarea');
      name.value = '示範功能';
      text.value = '示範文字：這個功能幫誰省下什麼事。';
    }
    const image = document.querySelector('[data-photo-image]');
    const blob = await (await fetch(image.src)).blob();
    putFiles('[data-drop] input[type="file"]', [1, 2, 3].map((number) => new File([blob], `${number}.webp`, { type: 'image/webp' })));
    document.querySelectorAll('[data-drop-list] > li').forEach((row, index) => {
      const [caption, text] = row.querySelectorAll('input:not([type="hidden"]), textarea');
      caption.value = `示範圖說 ${index + 1}`;
      text.value = '示範文字：說明截圖裡有什麼';
      caption.dispatchEvent(new Event('input', { bubbles: true }));
    });
    document.activeElement.blur();
    window.scrollTo(0, 0);
  }

  /* ---- 一打開就要操作的狀態：等其他功能都準備好 ---- */
  document.addEventListener('layout:loaded', () => {
    if (['error', 'saved', 'failed', 'timeout'].includes(state)) { form.requestSubmit(); }
    if (['link', 'image', 'table'].includes(state)) { document.querySelector(`[data-editor-open="panel-${state}"]`).click(); }
    if (category && state === 'full') { showFull(); }
    if (category && state === 'file') {
      putFiles('[data-photo-pick] input[type="file"]', [new File(['x'], '活動照片.heic')]);
      putFiles('[data-drop] input[type="file"]', [new File(['x'], '功能說明.pdf')]);
    }
    if (state === 'delete') { document.querySelector('[data-confirm-open]').click(); }
  });
})();
