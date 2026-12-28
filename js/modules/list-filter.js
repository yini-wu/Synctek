/* 列表篩選（成功案例）：類型頁籤＋所在地下拉選單
   <ul id="caseList" data-filter-list data-more-list>，每個 <li> 帶 data-category、data-region。
   data-filter-tabs="caseList"：頁籤列（role="tablist"），頁籤的 data-tab 是類型代碼，空字串是全部；data-label 是名稱；裡面的 data-filter-count 是件數。
   data-filter-select="caseList"：所在地 <select>，value 是代碼，空字串是所有縣市。
   data-filter-status="caseList"：結果文字，裡面放 data-filter-scope、data-filter-total。
   data-filter-empty="caseList"：查無資料，裡面放 data-filter-message、data-filter-reset（看所有縣市）。
   不符合的項目加上 data-filtered-out，再派發 list:filter，由 show-more.js 決定顯示幾筆。
   要排在 tabs.js、show-more.js 之後載入。 */
(function () {
  document.querySelectorAll('[data-filter-list]').forEach((list) => {
    const find = (name) => document.querySelector(`[data-filter-${name}="${CSS.escape(list.id)}"]`);
    const tablist = find('tabs');
    const select = find('select');
    const status = find('status');
    const empty = find('empty');
    if (!tablist || !select || !status || !empty) { return; }

    const items = [...list.children];
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const inCategory = (item, value) => !value || item.dataset.category === value;
    const inRegion = (item) => !select.value || item.dataset.region === select.value;

    function apply() {
      const tab = tabs.find((item) => item.getAttribute('aria-selected') === 'true') || tabs[0];
      const category = tab.dataset.tab;
      const type = category ? `「${tab.dataset.label}」` : '';
      const region = select.value ? select.selectedOptions[0].textContent.trim() : '';
      let total = 0;

      items.forEach((item) => {
        const hit = inCategory(item, category) && inRegion(item);
        item.toggleAttribute('data-filtered-out', !hit);
        if (hit) { total += 1; }
      });
      /* 頁籤上的件數跟著所在地變 */
      tabs.forEach((item) => {
        item.querySelector('[data-filter-count]').textContent =
          items.filter((entry) => inCategory(entry, item.dataset.tab) && inRegion(entry)).length;
      });

      status.querySelector('[data-filter-scope]').textContent =
        type ? `${region ? `${region}的` : ''}${type}案例` : `${region ? `${region}的` : ''}全部案例`;
      status.querySelector('[data-filter-total]').textContent = total;
      empty.querySelector('[data-filter-message]').textContent = `目前沒有${region}${type}的案例。`;
      empty.hidden = total > 0;
      list.hidden = total === 0;
      list.dispatchEvent(new CustomEvent('list:filter', { bubbles: true }));
    }

    /* 移除、讀一次寬度、再加回去，淡入才會重播 */
    function change() {
      apply();
      list.classList.remove('is-swap');
      void list.offsetWidth;
      list.classList.add('is-swap');
    }

    tablist.addEventListener('tabs:change', change);
    select.addEventListener('change', change);
    empty.querySelector('[data-filter-reset]').addEventListener('click', () => {
      select.value = '';
      change();
      select.focus();
    });

    apply();
  });
})();
