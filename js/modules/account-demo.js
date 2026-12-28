/* 預覽用：讓帳號列表、編輯帳號在沒有後端時也像真的一樣。串接時整個檔案移除，連同 admin.js 那行 import。
   改過的帳號記在 sessionStorage「synctek-demo-accounts」（不記密碼）：存好後回列表看得到新內容，改自己的姓名後每頁的頁首都會換。關掉分頁就回到原本。
   帳號列表：?status=0、1 各狀態；?state=none 沒有已停用的帳號。
   編輯帳號：?id=1～4 是列表上的帳號（1 是自己）。?state= 固定用原本的示範資料：
     off 已停用、new 新增、error 新增時漏填、reset 已按重設密碼、self 自己、self-password 已按修改密碼、self-error 修改密碼時漏填、
     taken 帳號有人用了、wrong 目前的密碼不正確、saved 已儲存、failed 儲存失敗、timeout 登入逾時。
     wrong、failed、timeout 只發生一次，再按一次就會成功。
   要排在 switch-hint.js、password-fold.js、edit-form.js 之前。 */
(function () {
  const KEY = 'synctek-demo-accounts';
  const ME = 1;
  const START = [
    { id: 1, name: '管理者', account: 'admin', email: 'conrad@mail.ecampus.com.tw', notify: ['repair', 'contact'], active: true },
    { id: 2, name: '示範同仁一', account: 'demo01', email: 'demo01@example.com', notify: ['repair'], active: true },
    { id: 3, name: '示範同仁二', account: 'demo02', email: 'demo02@example.com', notify: [], active: true },
    { id: 4, name: '示範同仁三', account: 'demo03', email: 'demo03@example.com', notify: [], active: false }
  ];
  const query = new URLSearchParams(location.search);
  const state = query.get('state') || '';

  function read() {
    try { return JSON.parse(sessionStorage.getItem(KEY)) || START; } catch (error) { return START; }
  }
  function write(list) {
    try { sessionStorage.setItem(KEY, JSON.stringify(list)); } catch (error) { /* 不能存就只看這一頁 */ }
  }

  /* ---- 頁首的姓名 ---- */
  document.addEventListener('layout:loaded', () => {
    const me = read().find((item) => item.id === ME);
    document.querySelectorAll('[data-user-hello]').forEach((node) => { node.textContent = `${me.name} 你好`; });
  });

  /* ---- 帳號列表 ---- */
  const panel = document.querySelector('[data-demo-accounts]');
  if (panel) {
    const TOPICS = { repair: '線上報修', contact: '聯絡我們' };
    const apply = () => {
      const status = new URLSearchParams(location.search).get('status') || '';
      const rank = (item) => (item.id === ME ? 0 : item.active ? 1 : 2);
      const list = (state === 'none' ? read().filter((item) => item.active) : read()).slice().sort((a, b) => rank(a) - rank(b));
      const isIn = (item, value) => value === '' || (value === '0') === item.active;
      const table = panel.querySelector('table');
      const sample = table.tBodies[0].rows[0];
      const shown = list.filter((item) => isIn(item, status));
      table.tBodies[0].replaceChildren(...shown.map((item) => {
        const row = sample.cloneNode(true);
        const set = (part, text) => { row.querySelector(part).textContent = text; };
        set('.tableRows-title b', item.name);
        if (item.id !== ME) { row.querySelector('.tagRound').remove(); }
        set('.tableRows-text', item.account);
        set('.tableRows-wide', item.email);
        set('.tableRows-note', !item.active ? '已停用，不會寄' : item.notify.map((key) => TOPICS[key]).join('、') || '不收');
        set('.statusMark', item.active ? '使用中' : '已停用');
        row.querySelector('.statusMark').className = `statusMark ${item.active ? 'is-done' : 'is-off'}`;
        const link = row.querySelector('.btnIcon');
        link.href = `account-edit.html?id=${item.id}`;
        link.setAttribute('aria-label', `編輯：${item.name}`);
        return row;
      }));
      table.hidden = !shown.length;
      panel.querySelector('.boxEmpty').hidden = shown.length > 0;
      document.querySelectorAll('[role="tab"]').forEach((tab) => {
        tab.querySelector('[data-tab-count]').textContent = list.filter((item) => isIn(item, tab.dataset.tab)).length;
      });
    };
    document.addEventListener('panel:loaded', apply);
    apply();
  }

  /* ---- 編輯帳號：換成那個帳號的內容 ---- */
  const form = document.querySelector('[data-demo-account]');
  if (!form) { return; }

  const isNew = ['new', 'error', 'taken'].includes(state);
  const isSelfState = ['self', 'self-password', 'self-error', 'wrong'].includes(state);
  const wanted = isSelfState ? ME : state === 'off' ? 4 : Number(query.get('id')) || 2;
  const source = state ? START : read();
  let current = isNew ? { id: 0, name: '', account: '', email: '', notify: [], active: true }
    : source.find((item) => item.id === wanted) || source[1];
  const isSelf = current.id === ME;
  const { name, account, email, active, notify, currentPassword, password, passwordAgain } = form.elements;
  const area = document.querySelector('[data-password]');

  function setText(node, text) {
    node.textContent = text;
    if ('text' in node.dataset) { node.dataset.text = text; }
  }
  function setHeading(text) {
    const heading = document.querySelector('[data-edit-title]');
    document.title = document.title.replace(heading.textContent, text);
    heading.textContent = text;
  }

  name.value = current.name;
  account.value = current.account;
  email.value = current.email;
  active.checked = current.active;
  notify.forEach((box) => { box.checked = current.notify.includes(box.value); });
  form.dataset.editStatus = isNew ? '' : current.active ? '0' : '1';
  document.querySelectorAll('[data-edit-mark]').forEach((node) => {
    node.className = `statusMark ${isNew ? 'is-draft' : current.active ? 'is-done' : 'is-off'}`;
    node.textContent = isNew ? '還沒儲存' : current.active ? '使用中' : '已停用';
  });

  const note = area.querySelector('[data-account-text="note"]');
  if (isNew) {
    setHeading('新增帳號');
    note.textContent = '先幫對方設一組，再告訴本人';
    area.querySelector('[data-account-text="label"]').textContent = '密碼';
    password.closest('[data-field]').dataset.required = '請設定密碼';
    area.querySelector('[data-password-fields]').hidden = false;
    area.querySelector('[data-password-open]').hidden = true;
    area.querySelector('[data-password-cancel]').hidden = true;
  }
  if (isSelf) {
    form.dataset.editHeading = '編輯我的帳號';
    setHeading('編輯我的帳號');
    document.querySelectorAll('[data-account-self]').forEach((node) => { node.hidden = false; });
    note.textContent = note.dataset.passwordNext = '改好後，下次登入就用新密碼。有同事一起用這個帳號的話，記得告訴他們';
    setText(area.querySelector('[data-password-open] [data-text]'), '修改密碼');
    setText(area.querySelector('[data-password-cancel]'), '取消修改');
    password.closest('[data-field]').dataset.differ = 'currentPassword';
    active.setAttribute('aria-disabled', 'true');
  }

  /* ---- 儲存 ---- */
  let trouble = {
    failed: { failed: true },
    timeout: { expired: true },
    wrong: { errors: { currentPassword: '目前的密碼不正確，請再輸入一次' } }
  }[state];

  function save(data) {
    const list = read().map((item) => ({ ...item }));
    const text = (key) => data.get(key).trim();
    if (list.some((item) => item.id !== current.id && item.account.toLowerCase() === text('account').toLowerCase())) {
      return { errors: { account: '這個帳號已經有人用了，請換一個' } };
    }
    const before = current;
    current = {
      id: before.id || Math.max(...list.map((item) => item.id)) + 1,
      name: text('name'), account: text('account'), email: text('email'), notify: data.getAll('notify'), active: data.has('active')
    };
    const index = list.findIndex((item) => item.id === current.id);
    if (index < 0) { list.push(current); } else { list[index] = current; }
    write(list);

    const message = !before.id ? (current.active ? '已新增帳號，請把帳號和密碼告訴本人' : '已新增帳號，目前是停用的，還不能登入')
      : before.active && !current.active ? '已儲存並停用，這個帳號不能登入了'
        : data.has('password') ? (isSelf ? '已儲存，下次登入請用新密碼' : '已儲存，請把新密碼告訴本人')
          : !before.active && current.active ? '已儲存，這個帳號可以登入了' : '已儲存';
    return { saved: { status: current.active ? '0' : '1', message, url: `${location.pathname}?id=${current.id}`, ...(isSelf ? { userName: current.name } : {}) } };
  }

  document.addEventListener('form:submit', (event) => {
    if (event.detail.form !== form) { return; }
    const { data } = event.detail;
    setTimeout(() => {
      const result = trouble || save(data);
      trouble = null;
      document.dispatchEvent(new CustomEvent('form:result', { detail: { form, ...result } }));
    }, 600);
  });

  /* ---- 一打開就要操作的狀態：等其他功能都準備好 ---- */
  document.addEventListener('layout:loaded', () => {
    if (['reset', 'self-password', 'self-error', 'wrong'].includes(state)) { area.querySelector('[data-password-open] button').click(); }
    if (state === 'taken') { name.value = '示範同仁四'; account.value = 'demo02'; email.value = 'demo04@example.com'; password.value = 'demoPassword2026'; }
    if (state === 'wrong') { currentPassword.value = 'oldPassword2026'; password.value = passwordAgain.value = 'newPassword2027'; }
    if (['error', 'self-error', 'taken', 'wrong', 'saved', 'failed', 'timeout'].includes(state)) { form.requestSubmit(); }
  });
})();
