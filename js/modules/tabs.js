/* 頁籤（首頁成功案例、成功案例列表）
   <ul role="tablist" data-tabs> 裡面的 <button role="tab" data-tab="0" aria-controls="面板 id">。
   方向鍵、Home、End 切換並立即更新，Tab 鍵只停在選中的那個。
   加 data-tabs-param="cat" 時跟網址同步：進頁依 ?cat=N 選好，切換後更新網址；data-tab 是空字串的（全部）不帶參數。
   這裡只管頁籤本身；內容由各功能監聽 tabs:change 事件更新，event.detail.value 是 data-tab 的值。 */
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('[data-tabs]').forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    if (!tabs.length) { return; }

    const param = list.dataset.tabsParam;

    /* 只捲頁籤列，不動到頁面 */
    function reveal(tab, instant) {
      const box = list.getBoundingClientRect();
      const rect = tab.getBoundingClientRect();
      list.scrollBy({
        left: rect.left + rect.width / 2 - box.left - box.width / 2,
        behavior: instant || reduce.matches ? 'auto' : 'smooth'
      });
    }

    function mark(selected) {
      tabs.forEach((tab) => {
        tab.setAttribute('aria-selected', String(tab === selected));
        tab.tabIndex = tab === selected ? 0 : -1;
      });
      const panel = document.getElementById(selected.getAttribute('aria-controls'));
      if (panel) { panel.setAttribute('aria-labelledby', selected.id); }
    }

    function saveUrl(value) {
      const url = new URL(location.href);
      if (value) { url.searchParams.set(param, value); } else { url.searchParams.delete(param); }
      history.replaceState(history.state, '', url);
    }

    function select(tab) {
      if (tab.getAttribute('aria-selected') !== 'true') {
        mark(tab);
        if (param) { saveUrl(tab.dataset.tab); }
        list.dispatchEvent(new CustomEvent('tabs:change', { bubbles: true, detail: { value: tab.dataset.tab } }));
      }
      reveal(tab);
    }

    list.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab) { select(tab); }
    });

    list.addEventListener('keydown', (event) => {
      const now = tabs.indexOf(event.target.closest('[role="tab"]'));
      const next = {
        ArrowRight: (now + 1) % tabs.length,
        ArrowLeft: (now - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (now < 0 || next === undefined || event.altKey || event.ctrlKey || event.metaKey) { return; }
      event.preventDefault();
      tabs[next].focus({ preventScroll: true });
      select(tabs[next]);
    });

    const value = param && new URLSearchParams(location.search).get(param);
    const asked = value && tabs.find((tab) => tab.dataset.tab === value);
    mark(asked || tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0]);
    if (asked) { reveal(asked, true); }
  });
})();
