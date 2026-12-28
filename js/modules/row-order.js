/* 列表的上移、下移（後台成功案例、職缺），按了馬上換位置並儲存，可以分頁
   <table class="tableRows has-order" data-order data-order-home="5">，沒有 has-order 時不能移動。
   每列 <tr data-order-id="編號" data-order-group="業務類型代碼" data-order-place="在同類型的第幾件" data-order-count="同類型共幾件" data-order-rank="前台看得到的第幾件">；
     data-order-rank 草稿留空，草稿不佔首頁名額。只在同一個 group 裡移動，不分類型的列表可以不寫 group。
   沒有 data-order-id 的列不參與排序（職缺：已關閉的）。data-order-unit="個" 換單位，沒寫是「件」。
   裡面：[data-order-number] 寫「第 3 件」、[data-order-note] 寫首頁主打或首頁會顯示（沒有這一格就不寫）；
     <button data-order-move="-1"> 上移、<button data-order-move="1"> 下移，同類型的第一件、最後一件停用。
   [data-order-message] 是結果（role="status"，放在表格外面）。data-order-home：首頁顯示前幾件。
   焦點留在同一件的同一顆；到頂或到底停用時移到另一顆。移到別頁時，存好後自動翻到那一頁（panel:load，由 tab-load.js 換內容）。
   不直接連後端，用事件溝通（目前由 list-demo.js 回應示範結果）：
   送出 order:submit  detail { id, place }      把這一件移到同類型的第幾件
   接收 order:result  detail { page: 2 } 成功，page 是移動後在第幾頁；{ failed: true } 沒有存成功，回到上一次存好的順序；
                             { expired: true } 登入逾時，重新載入（後端會轉到登入頁）
   一次只送一筆，等結果時又移動的會排隊。 */
(function () {
  if (!document.querySelector('[data-order]')) { return; }

  let queue = [];              /* 第一筆是正在儲存的 */
  let isTurning = false;       /* 正在移到別頁，換好之前不接受移動 */
  let arrived = null;          /* 翻頁後要標示的那一件 */

  /* 切換頁籤、翻頁後表格會整個換掉，所以每次重新找 */
  const table = () => document.querySelector('[data-order].has-order');
  const rows = () => (table() ? [...table().tBodies[0].rows].filter((row) => !row.hidden && row.dataset.orderId) : []);
  const rowOf = (id) => rows().find((row) => row.dataset.orderId === id);
  const buttonOf = (row, step) => row.querySelector(`[data-order-move="${step}"]`);

  function say(text, look) {
    const area = document.querySelector('[data-order-message]');
    const node = document.createElement('span');
    node.className = look;
    node.textContent = text;
    area.replaceChildren(node);
  }
  const placeOf = (row) => `第 ${row.dataset.orderPlace} ${row.closest('table').dataset.orderUnit || '件'}`;
  const sayDone = (row) => say(`「${row.querySelector('.tableRows-title b').textContent}」已移到${placeOf(row)}`, 'statusMark is-done is-wrap');

  /* 第幾件、首頁主打、到頂到底停用 */
  function refresh(row) {
    const { orderPlace, orderCount, orderRank } = row.dataset;
    const rank = Number(orderRank);
    const note = row.querySelector('[data-order-note]');
    row.querySelector('[data-order-number]').textContent = placeOf(row);
    if (note) {
      note.className = rank === 1 ? 'dotLabel' : 'tableRows-sub';
      note.textContent = !rank ? '草稿不顯示' : rank === 1 ? '首頁主打' : rank <= Number(table().dataset.orderHome) ? '首頁會顯示' : '';
      note.hidden = !note.textContent;
    }
    buttonOf(row, -1).disabled = orderPlace === '1';
    buttonOf(row, 1).disabled = orderPlace === orderCount;
  }

  function mark(row) {
    table().querySelectorAll('.is-moved').forEach((old) => old.classList.remove('is-moved'));
    if (row) { row.classList.add('is-moved'); }
  }

  function focusOn(row, step) {
    const button = buttonOf(row, step);
    (button.disabled ? buttonOf(row, -step) : button).focus({ preventScroll: true });
    row.scrollIntoView({ block: 'nearest' });
  }

  /* 搬動原本的列，不重建 */
  function put(row, before) {
    const body = row.parentElement;
    if (body.moveBefore) { body.moveBefore(row, before); } else { body.insertBefore(row, before); }
  }

  /* 相鄰的兩列對調：第幾件互換；兩件前台都看得到時，前台的名次也互換 */
  function swap(row, other, step) {
    put(row, step < 0 ? other : other.nextSibling);
    const [a, b] = [row.dataset, other.dataset];
    [a.orderPlace, b.orderPlace] = [b.orderPlace, a.orderPlace];
    if (a.orderRank && b.orderRank) { [a.orderRank, b.orderRank] = [b.orderRank, a.orderRank]; }
    refresh(row);
    refresh(other);
  }

  const snapshot = () => rows().map((row) => ({ row, place: row.dataset.orderPlace, rank: row.dataset.orderRank }));
  function restore(saved) {
    const end = rows().pop().nextSibling;
    saved.forEach(({ row, place, rank }) => {
      put(row, end);
      row.dataset.orderPlace = place;
      row.dataset.orderRank = rank;
      refresh(row);
    });
  }

  function send() {
    const { id, place } = queue[0];
    document.dispatchEvent(new CustomEvent('order:submit', { detail: { id, place } }));
  }

  document.addEventListener('click', (event) => {
    const button = event.target instanceof Element && event.target.closest('[data-order-move]');
    if (!button || !table() || isTurning) { return; }
    const step = Number(button.dataset.orderMove);
    const row = button.closest('tr');
    const shown = rows();
    const other = shown[shown.indexOf(row) + step];
    const job = { id: row.dataset.orderId, place: Number(row.dataset.orderPlace) + step, step, table: table(), saved: snapshot() };

    if (other && other.dataset.orderGroup === row.dataset.orderGroup) {
      swap(row, other, step);
      mark(row);
      focusOn(row, step);
    } else {
      isTurning = true;                                      /* 隔壁那一件在別頁：先存，再翻過去 */
    }

    /* 同一件連按：還沒送出的那一筆直接改成最後的位置 */
    const last = queue.length > 1 && queue[queue.length - 1];
    if (last && last.id === job.id) { Object.assign(last, { place: job.place, step }); return; }
    queue.push(job);
    if (queue.length === 1) { send(); }
  });

  document.addEventListener('order:result', (event) => {
    if (!queue.length) { return; }
    const { failed, expired, page } = event.detail;
    if (expired) { location.reload(); return; }
    const [job] = queue;
    const isHere = job.table === table();                    /* 等結果時切換了頁籤，就不用再改畫面 */

    if (failed) {
      const last = queue[queue.length - 1];
      queue = [];
      isTurning = false;
      if (!isHere) { return; }
      const isInside = job.table.contains(document.activeElement);
      restore(job.saved);
      mark(null);
      if (isInside) { focusOn(rowOf(last.id), last.step); }
      say('順序沒有儲存成功，請再試一次', 'fieldError m-0');
      document.querySelector('[data-order-message]').scrollIntoView({ block: 'nearest' });
      return;
    }

    queue.shift();
    if (queue.length) { send(); return; }
    if (!isHere) { isTurning = false; return; }
    if (isTurning) {
      const url = new URL(location.href);
      if (page > 1) { url.searchParams.set('page', page); } else { url.searchParams.delete('page'); }
      arrived = job;
      document.dispatchEvent(new CustomEvent('panel:load', { detail: { url } }));
      return;
    }
    const row = rowOf(job.id);
    sayDone(row);
    /* 手機上結果文字會把列表往下推，焦點還在這一列就再捲回來 */
    if (row.contains(document.activeElement)) { row.scrollIntoView({ block: 'nearest' }); }
  });

  document.addEventListener('panel:loaded', () => {
    const job = arrived;
    arrived = null;
    isTurning = false;
    const row = job && rowOf(job.id);
    if (!row) { return; }
    mark(row);
    focusOn(row, job.step);
    /* 結果區剛換上來，晚一點再寫字，報讀軟體才會唸 */
    setTimeout(() => {
      if (!row.isConnected) { return; }
      sayDone(row);
      if (row.contains(document.activeElement)) { row.scrollIntoView({ block: 'nearest' }); }
    }, 150);
  });
})();
