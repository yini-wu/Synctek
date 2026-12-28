/* 顯示更多（最新消息、成功案例）
   <ul id="newsList" data-more-list data-more-step="8" data-more-step-mobile="8">：每次顯示幾筆
   <div data-more-footer="newsList">：收尾列，裡面放 data-more-shown、data-more-total、data-more-button
   後端一次輸出全部項目，由這裡先收起後面的；沒有 JS 時全部看得到。
   展開後焦點移到第一筆新出現的項目，全部顯示完就收起收尾列。
   有篩選的列表：list-filter.js 在不符合的項目加 data-filtered-out 並派發 list:filter，這裡重新從第一批算起。 */
(function () {
  document.querySelectorAll('[data-more-list]').forEach((list) => {
    const footer = document.querySelector(`[data-more-footer="${CSS.escape(list.id)}"]`);
    if (!footer) { return; }

    const all = [...list.children];
    let items = all;
    const mobile = window.matchMedia('(max-width: 760px)').matches;
    const step = Number((mobile && list.dataset.moreStepMobile) || list.dataset.moreStep) || items.length;
    let shown = 0;

    function show(count) {
      shown = Math.min(count, items.length);
      all.forEach((item) => { item.hidden = true; });
      items.slice(0, shown).forEach((item) => { item.hidden = false; });
      footer.querySelector('[data-more-shown]').textContent = shown;
      footer.querySelector('[data-more-total]').textContent = items.length;
      footer.hidden = shown === items.length;
    }

    footer.querySelector('[data-more-button]').addEventListener('click', () => {
      const first = items[shown];
      show(shown + step);
      const target = first && first.querySelector('a, button');
      if (target) { target.focus(); }
    });

    list.addEventListener('list:filter', () => {
      items = all.filter((item) => !item.hasAttribute('data-filtered-out'));
      show(step);
    });

    show(step);
  });
})();
