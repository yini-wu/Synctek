/* 頁籤切換時換掉下方內容，不重新整理整頁（後台列表頁）
   <ul role="tablist" data-tabs data-tabs-param="status" data-tabs-load>，搭配 tabs.js。
   切換後向後端要同一個網址（例如 repair.html?status=1），取出同 id 的面板換上去，頁籤件數（data-tab-count）一起更新。
   後端照平常輸出整頁就好，不用另外寫 API。焦點留在頁籤上，再按 Tab 就進到新的內容。
   每個頁籤是不同的表格時（AI 對話）寫 data-tabs-load="clear"，換頁籤會清掉其他條件，只留頁籤本身。
   換好後派發 panel:loaded；要不到資料時改成整頁載入。
   其他功能要換掉下方內容時，派發 panel:load，detail { url }（row-order.js 移到別頁時用）。 */
(function () {
  document.querySelectorAll('[data-tabs-load]').forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const panel = document.getElementById(tabs[0].getAttribute('aria-controls'));
    let request;

    async function load(url) {
      if (request) { request.abort(); }        /* 連續按方向鍵時，只留最後一次 */
      request = new AbortController();
      const { signal } = request;

      history.replaceState(history.state, '', url);
      panel.setAttribute('aria-busy', 'true');

      try {
        const response = await fetch(url, { signal });
        if (!response.ok) { throw new Error(response.status); }
        const next = new DOMParser().parseFromString(await response.text(), 'text/html');
        const fresh = next.getElementById(panel.id);
        if (!fresh) { throw new Error('no panel'); }      /* 例如登入逾時，拿到的是登入頁 */
        if (signal.aborted) { return; }
        panel.replaceChildren(...fresh.childNodes);
        tabs.forEach((tab) => {
          const count = next.getElementById(tab.id)?.querySelector('[data-tab-count]');
          if (count) { tab.querySelector('[data-tab-count]').textContent = count.textContent; }
        });
        panel.removeAttribute('aria-busy');
        panel.dispatchEvent(new CustomEvent('panel:loaded', { bubbles: true }));
      } catch (error) {
        if (!signal.aborted) { location.reload(); }
      }
    }

    /* 換頁籤就回到第 1 頁，搜尋條件保留 */
    list.addEventListener('tabs:change', () => {
      const url = new URL(location.href);
      url.searchParams.delete('page');
      if (list.dataset.tabsLoad === 'clear') {
        [...url.searchParams.keys()].forEach((key) => { if (key !== list.dataset.tabsParam) { url.searchParams.delete(key); } });
      }
      load(url);
    });
    document.addEventListener('panel:load', (event) => load(event.detail.url));
  });
})();
