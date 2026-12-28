/* 後台各狀態預覽（切版用），正式串接時整個檔案移除，連同 admin.js 那行 import。
   網址加 ?state=狀態：data-demo-show="狀態" 的區塊會顯示、data-demo-disable="狀態" 的控制項會停用。
   data-demo-hide="狀態" 相反，該狀態時隱藏；data-demo-empty="文字" 是 empty 時換上的文字或輸入值。
   列表頁：empty 查無資料。
   登入 login.html：wrong 輸入錯誤、locked 暫時鎖定、timeout 登入逾時。 */
(function () {
  const state = new URLSearchParams(location.search).get('state') || '';
  const has = (list) => state !== '' && list.split(' ').includes(state);

  document.querySelectorAll('[data-demo-show]').forEach((block) => { block.hidden = !has(block.dataset.demoShow); });
  document.querySelectorAll('[data-demo-hide]').forEach((block) => { block.hidden = has(block.dataset.demoHide); });
  if (state === 'empty') {
    document.querySelectorAll('[data-demo-empty]').forEach((node) => {
      node[node.matches('input') ? 'value' : 'textContent'] = node.dataset.demoEmpty;
    });
  }
  document.querySelectorAll('[data-demo-disable]').forEach((control) => { control.disabled = has(control.dataset.demoDisable); });

  /* 登入：示範沒有後端，填好送出就進線上報修 */
  const password = document.getElementById('password');
  const account = document.getElementById('account');
  if (!password || !account) { return; }
  if (state === 'wrong' || state === 'locked') { account.value = 'admin'; }
  if (state === 'wrong') { password.focus(); }
  password.form.addEventListener('submit', (event) => {
    if (event.defaultPrevented) { return; }
    event.preventDefault();
    location.href = 'repair.html';
  });
})();
