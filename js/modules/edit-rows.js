/* 可以增減的編輯列（後台編輯頁：相關連結、對照表、主要功能、職缺的工作內容與條件）
   <div data-rows data-rows-max="5" data-rows-min="1">
     <ul data-rows-list> <li> … <button data-rows-remove> </li> </ul>
     <template data-rows-template> 一個 <li>，id 與 for 裡的 {n} 會換成不重複的數字 </template>
     <button data-rows-add>、<p data-rows-full hidden> 滿了的說明
   data-rows-label="移除連結：" 加上 [data-rows-name] 那一欄的內容，就是垃圾桶的名稱。
   data-rows-count="第 {n} 列項目"：依目前順序更新 aria-label。
   新增後焦點在新的第一個輸入框；移除後回到「新增」。附件要選檔案，用 file-drop.js。 */
(function () {
  let serial = 0;

  document.querySelectorAll('[data-rows]').forEach((area) => {
    const list = area.querySelector('[data-rows-list]');
    const template = area.querySelector('[data-rows-template]');
    const add = area.querySelector('[data-rows-add]');
    const full = area.querySelector('[data-rows-full]');
    const max = Number(area.dataset.rowsMax) || Infinity;
    const min = Number(area.dataset.rowsMin) || 0;

    function update() {
      const rows = [...list.children];
      rows.forEach((row, index) => {
        row.querySelectorAll('[data-rows-count]').forEach((node) => node.setAttribute('aria-label', node.dataset.rowsCount.replace('{n}', index + 1)));
        const remove = row.querySelector('[data-rows-remove]');
        const name = row.querySelector('[data-rows-name]');
        if (name) { remove.setAttribute('aria-label', area.dataset.rowsLabel + (name.value.trim() || `第 ${index + 1} 個，還沒填名稱`)); }
        remove.disabled = rows.length <= min;
      });
      add.disabled = rows.length >= max;
      if (full) { full.hidden = rows.length < max; }
    }

    add.addEventListener('click', () => {
      serial += 1;
      const row = template.content.firstElementChild.cloneNode(true);
      row.querySelectorAll('[id], [for]').forEach((node) => {
        if (node.id) { node.id = node.id.replace('{n}', `n${serial}`); }
        if (node.htmlFor) { node.htmlFor = node.htmlFor.replace('{n}', `n${serial}`); }
      });
      list.append(row);
      update();
      row.querySelector('input, textarea').focus();
      area.dispatchEvent(new Event('change', { bubbles: true }));
    });

    list.addEventListener('click', (event) => {
      const remove = event.target.closest('[data-rows-remove]');
      if (!remove) { return; }
      remove.closest('li').remove();
      update();
      add.focus();
      area.dispatchEvent(new Event('change', { bubbles: true }));
    });

    list.addEventListener('input', update);
    /* 儲存成功後 edit-form.js 會拿掉空白的列 */
    new MutationObserver(update).observe(list, { childList: true });
    update();
  });
})();
