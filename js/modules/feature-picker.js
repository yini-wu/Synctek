/* 主打案例切換（首頁成功案例）
   <div data-feature>：面板，id 對應頁籤的 aria-controls。
   data-feature-group="0"：一個類型一組清單，值對應頁籤的 data-tab，data-category 是類型名稱。
   data-feature-pick：清單裡的按鈕，帶 data-title、data-client、data-summary、data-image、data-alt、data-href。
   換類型：換一組清單並顯示第一件；點清單：只換左邊主打，清單不動。 */
(function () {
  const panel = document.querySelector('[data-feature]');
  if (!panel) { return; }

  const main = panel.querySelector('[data-feature-main]');
  const status = panel.querySelector('[data-feature-status]');
  const groups = [...panel.querySelectorAll('[data-feature-group]')];
  const part = (name) => main.querySelector(`[data-feature-${name}]`);

  /* 移除、讀一次寬度、再加回去，動畫才會重播 */
  function replay(element) {
    element.classList.remove('is-swap');
    void element.offsetWidth;
    element.classList.add('is-swap');
  }

  function show(pick) {
    const group = pick.closest('[data-feature-group]');
    const { title, client, summary, image, alt, href } = pick.dataset;
    group.querySelectorAll('[data-feature-pick]').forEach((item) => {
      if (item === pick) { item.setAttribute('aria-current', 'true'); } else { item.removeAttribute('aria-current'); }
    });
    part('image').src = image;
    part('image').alt = alt || '';
    part('category').textContent = group.dataset.category;
    part('client').textContent = client;
    part('title').textContent = title;
    part('summary').textContent = summary;
    part('link').href = href;
    status.textContent = `正在看：${title}`;
    replay(main);
  }

  panel.addEventListener('click', (event) => {
    const pick = event.target.closest('[data-feature-pick]');
    if (pick && !pick.hasAttribute('aria-current')) { show(pick); }
  });

  document.addEventListener('tabs:change', (event) => {
    const tab = event.target.querySelector('[aria-selected="true"]');
    if (!tab || tab.getAttribute('aria-controls') !== panel.id) { return; }
    const next = groups.find((group) => group.dataset.featureGroup === event.detail.value);
    if (!next) { return; }
    groups.forEach((group) => { group.hidden = group !== next; });
    next.querySelector('ul').scrollLeft = 0;
    show(next.querySelector('[data-feature-pick]'));
    replay(next);
  });
})();
