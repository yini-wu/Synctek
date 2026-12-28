/* 預覽用：讓職缺列表的頁籤、上移、下移在沒有後端時也能操作，並用 ?state= 看各狀態。串接時整個檔案移除，連同 admin.js 那行 import。
   open 招募中 2 個、none 沒有招募中的、empty 沒有任何職缺、moved 剛移動過、failed 移動沒有成功（只發生一次）。
   切換頁籤時 tab-load.js 會換上原始的 HTML，所以每次 panel:loaded 都要重新套用。換好的順序重新整理就回到原本。 */
(function () {
  const panel = document.querySelector('[data-demo-jobs]');
  if (!panel) { return; }

  const CAP = 3;
  const state = new URLSearchParams(location.search).get('state') || '';
  const liveCount = { open: 2, none: 0, empty: 0 }[state] ?? CAP;
  let order = [...panel.querySelectorAll('[data-order-id]')].map((row) => row.dataset.orderId);
  let willFail = state === 'failed';

  function closeRow(row) {
    ['data-order-id', 'data-order-place', 'data-order-count', 'data-order-rank'].forEach((name) => row.removeAttribute(name));
    row.querySelector('.tableRows-order').textContent = '前台不顯示';
    const mark = row.querySelector('.statusMark');
    mark.className = 'statusMark is-off';
    mark.textContent = '已關閉';
    row.querySelector('.tableRows-move').remove();
  }

  function apply() {
    const status = new URLSearchParams(location.search).get('status') || '';
    const table = panel.querySelector('[data-order]');
    const body = table.tBodies[0];
    body.prepend(...order.map((id) => body.querySelector(`[data-order-id="${id}"]`)));
    [...body.querySelectorAll('[data-order-id]')].slice(liveCount).forEach(closeRow);
    if (liveCount < CAP) {
      body.querySelectorAll('tr:not([data-order-id]) .btnIcon').forEach((link) => { link.href = 'job-edit.html?state=closed'; });
      panel.querySelector('[data-demo-new]').href = 'job-edit.html?state=new-open';
    }
    if (state === 'empty') { body.replaceChildren(); }

    const live = [...body.querySelectorAll('[data-order-id]')];
    live.forEach((row, index) => {
      row.dataset.orderPlace = row.dataset.orderRank = index + 1;
      row.dataset.orderCount = live.length;
      row.querySelector('[data-order-number]').textContent = `第 ${index + 1} 個`;
      row.querySelector('[data-order-move="-1"]').disabled = index === 0;
      row.querySelector('[data-order-move="1"]').disabled = index === live.length - 1;
    });

    const rows = [...body.rows];
    const isIn = (row, value) => value === '' || (value === '0') === ('orderId' in row.dataset);
    document.querySelectorAll('[role="tab"]').forEach((tab) => {
      tab.querySelector('[data-tab-count]').textContent = rows.filter((row) => isIn(row, tab.dataset.tab)).length;
    });
    const shown = rows.filter((row) => isIn(row, status));
    rows.forEach((row) => { row.hidden = !shown.includes(row); });
    table.hidden = !shown.length;
    const empty = panel.querySelector('.boxEmpty');
    empty.hidden = shown.length > 0;
    empty.querySelector('p').textContent = { '': '還沒有職缺', 0: '目前沒有招募中的職缺', 1: '沒有已關閉的職缺' }[status];
    panel.querySelector('[data-demo-cap]').textContent = !live.length ? '前台目前顯示「目前沒有職缺」'
      : live.length >= CAP ? `招募中已滿 ${CAP} 個，要開新的請先關閉一個`
        : `招募中 ${live.length} 個，還可以再開 ${CAP - live.length} 個`;
  }

  document.addEventListener('order:submit', (event) => {
    const { id, place } = event.detail;
    setTimeout(() => {
      const failed = willFail;
      willFail = false;
      if (!failed) {
        order = order.filter((item) => item !== id);
        order.splice(place - 1, 0, id);
      }
      document.dispatchEvent(new CustomEvent('order:result', { detail: failed ? { failed } : { page: 1 } }));
    }, 400);
  });

  document.addEventListener('panel:loaded', apply);
  /* 一打開就要移動的狀態：等 row-order.js 準備好 */
  document.addEventListener('layout:loaded', () => {
    if (state === 'moved' || state === 'failed') { panel.querySelector('[data-order-move="1"]').click(); }
  }, { once: true });
  apply();
})();
