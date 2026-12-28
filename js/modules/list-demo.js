/* 預覽用：讓後台列表的頁籤、搜尋、換頁在沒有後端時也能操作（線上報修、聯絡我們、最新消息、成功案例列表）
   讀網址的 status、q、by、page 與該頁的下拉條件（線上報修 sys、聯絡我們 kind），篩選畫面上的示範資料。正式站由後端輸出，串接時整個檔案移除。
   表格可以加 data-demo-marks（各狀態的圖形 class，照狀態代碼順序）、data-demo-unit（件數的單位），沒加就是待處理、處理中、已完成，單位「件」。
   成功案例：類型的代碼寫在每列的 data-demo-cat。沒有關鍵字、狀態是全部時可以調整順序；
     ?state=sort-failed 第一次移動會沒存成功。換好的順序只記在這一次瀏覽，重新整理就回到原本。
   切換頁籤後 tab-load.js 會換上新的內容，所以每次 panel:loaded 都要重新套用。 */
(function () {
  if (!document.querySelector('[data-demo-list]')) { return; }

  const PER = 10;
  const orders = {};                                         /* 各類型換好的順序 */
  let shownIds = [];                                         /* 目前條件下全部的案例，用來算在第幾頁 */
  let willFail = new URLSearchParams(location.search).get('state') === 'sort-failed';

  function apply() {
    const query = new URLSearchParams(location.search);
    if (query.has('state') && query.get('state') !== 'sort-failed') { return; }
    const table = document.querySelector('[data-demo-list]');
    if ('order' in table.dataset) { arrange(table); }
    const form = document.querySelector('.filterRow');
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const pager = document.querySelector('.pageNumbers');
    const get = (key) => (query.get(key) || '').trim();
    /* 沒有那一欄就當作空字串，例如聯絡我們沒有編號 */
    const text = (row, part) => row.querySelector('.tableRows-' + part)?.textContent || '';
    const selects = [...form.querySelectorAll('select')].map((select) => select.name);
    const topics = selects.filter((key) => key !== 'by' && key !== 'cat');      /* 比對 -text 那一欄開頭的條件 */
    const link = (changes) => {
      const next = new URLSearchParams();
      Object.entries({ ...Object.fromEntries(['status', 'q', ...selects].map((key) => [key, get(key)])), ...changes })
        .forEach(([key, value]) => { if (value !== '') next.set(key, value); });
      return location.pathname + (String(next) ? '?' + next : '');
    };

    /* 條件放回欄位 */
    ['q', ...selects].forEach((key) => { form.elements[key].value = get(key); });
    form.elements.status.value = get('status');
    form.elements.status.disabled = get('status') === '';
    const fold = form.querySelector('[data-filter-fold]');
    if (fold && selects.some(get)) fold.setAttribute('aria-expanded', 'true');

    /* 先套搜尋條件，再依頁籤的狀態分 */
    const marks = (table.dataset.demoMarks || 'is-wait is-progress is-done').split(' ');
    const unit = table.dataset.demoUnit || '件';
    const statusOf = (row) => String(marks.findIndex((mark) => row.querySelector('.' + mark)));
    const rows = [...table.tBodies[0].rows];
    const found = rows.filter((row) => {
      const by = text(row, 'note');
      return (text(row, 'code') + text(row, 'title')).toLowerCase().includes(get('q').toLowerCase())
        && (!get('cat') || row.dataset.demoCat === get('cat'))
        && topics.every((key) => text(row, 'text').startsWith(get(key)))
        && (!get('by') || by === (get('by') === '-' ? '未指定' : get('by')));
    });
    const shown = found.filter((row) => get('status') === '' || statusOf(row) === get('status'));

    tabs.forEach((tab) => {
      const status = tab.dataset.tab;
      tab.querySelector('[data-tab-count]').textContent = found.filter((row) => status === '' || statusOf(row) === status).length;
    });

    /* 有關鍵字或選了狀態時不能調整順序 */
    if ('order' in table.dataset && (get('q') || get('status') !== '')) { removeOrder(table); }
    shownIds = shown.map((row) => row.dataset.orderId);

    /* 換頁 */
    const pages = Math.max(1, Math.ceil(shown.length / PER));
    const page = Math.min(pages, Math.max(1, parseInt(get('page'), 10) || 1));
    const start = (page - 1) * PER;
    const visible = shown.slice(start, start + PER);
    rows.forEach((row) => { row.hidden = !visible.includes(row); });
    table.hidden = !shown.length;
    document.querySelector('.boxEmpty').hidden = shown.length > 0;
    pager.querySelector('p').textContent = shown.length
      ? `第 ${start + 1}–${start + visible.length} ${unit}，共 ${shown.length} ${unit}` : `共 0 ${unit}`;

    const nav = pager.querySelector('nav');
    if (!nav) { return; }                                      /* 只有一頁的列表不輸出分頁 */
    nav.hidden = pages === 1;
    const item = (label, target, name) => {
      const li = document.createElement('li');
      const node = document.createElement(target ? 'a' : 'span');
      node.textContent = label;
      if (target) node.href = link({ page: target > 1 ? target : '' });
      if (name) node.setAttribute('aria-label', name);
      if (name && target === page) node.setAttribute('aria-current', 'page');
      li.append(node);
      return li;
    };
    nav.querySelector('ul').replaceChildren(
      item('上一頁', page > 1 ? page - 1 : 0),
      ...Array.from({ length: pages }, (_, i) => item(String(i + 1), i + 1, `第 ${i + 1} 頁`)),
      item('下一頁', page < pages ? page + 1 : 0)
    );
  }

  /* 照換好的順序重排，並重算每一列的第幾件、前台名次 */
  function arrange(table) {
    Object.keys(orders).forEach((cat) => {
      const group = [...table.tBodies[0].rows].filter((row) => row.dataset.demoCat === cat);
      const end = group[group.length - 1].nextSibling;
      let rank = 0;
      orders[cat].forEach((id, index) => {
        const row = group.find((item) => item.dataset.orderId === id);
        const isDraft = Boolean(row.querySelector('.is-draft'));
        if (!isDraft) { rank += 1; }
        table.tBodies[0].insertBefore(row, end);
        row.dataset.orderPlace = index + 1;
        row.dataset.orderRank = isDraft ? '' : rank;
        row.querySelector('[data-order-number]').textContent = `第 ${index + 1} 件`;
        const note = row.querySelector('[data-order-note]');
        note.className = !isDraft && rank === 1 ? 'dotLabel' : 'tableRows-sub';
        note.textContent = isDraft ? '草稿不顯示' : rank === 1 ? '首頁主打' : rank <= Number(table.dataset.orderHome) ? '首頁會顯示' : '';
        note.hidden = !note.textContent;
        row.querySelector('[data-order-move="-1"]').disabled = index === 0;
        row.querySelector('[data-order-move="1"]').disabled = index === orders[cat].length - 1;
      });
    });
  }
  function removeOrder(table) {
    table.classList.remove('has-order');
    table.querySelector('[data-order-head]').textContent = '業務類型';
    table.querySelectorAll('[data-order-number], [data-order-note], .tableRows-move').forEach((node) => node.remove());
    const hint = document.querySelector('[data-order-hint]');
    hint.textContent = hint.dataset.demoEmpty;
  }
  document.addEventListener('order:submit', (event) => {
    const { id, place } = event.detail;
    setTimeout(() => {
      const failed = willFail;
      willFail = false;
      if (failed) { document.dispatchEvent(new CustomEvent('order:result', { detail: { failed } })); return; }
      const all = [...document.querySelector('[data-demo-list]').tBodies[0].rows];
      const cat = all.find((row) => row.dataset.orderId === id).dataset.demoCat;
      const before = orders[cat] || all.filter((row) => row.dataset.demoCat === cat)
        .sort((a, b) => a.dataset.demoPlace - b.dataset.demoPlace).map((row) => row.dataset.orderId);
      const after = before.filter((item) => item !== id);
      after.splice(place - 1, 0, id);
      orders[cat] = after;
      /* 同類型在列表裡連在一起，從那一類的第一件往下數，就知道在第幾頁 */
      const first = Math.min(...before.map((item) => shownIds.indexOf(item)));
      document.dispatchEvent(new CustomEvent('order:result', { detail: { page: Math.floor((first + place - 1) / PER) + 1 } }));
    }, 400);
  });

  /* 從 ?state=empty 切換頁籤時，回到一般狀態 */
  document.addEventListener('tabs:change', () => {
    const url = new URL(location.href);
    url.searchParams.delete('state');
    history.replaceState(history.state, '', url);
  }, true);
  document.addEventListener('panel:loaded', apply);
  apply();
})();
