/* 首頁：選單的橘點跟著目前區塊亮，點選單平順捲到同一頁的區塊
   HTML：區塊加 data-nav-section="services"，值對應選單連結的 data-nav；兩個區塊可以用同一個值。
   畫面 40% 高度落在哪個區塊就亮哪一項，都不在（主視覺）就不亮。
   點下去立刻亮起那一項，捲動途中不換；出發與抵達時派發 nav:jump（detail 為 true／false），讓頁首留在畫面上。 */
(function () {
  const sections = [...document.querySelectorAll('[data-nav-section]')];
  if (!sections.length) { return; }

  const root = document.documentElement;
  const hasScrollEnd = 'onscrollend' in window;      /* 較舊的瀏覽器改成停止捲動 150ms 就算到了 */
  let current = null;
  let jumping = false;
  let frame = 0;
  let timer = 0;

  /* index.html 與 / 是同一頁 */
  function pagePath(path) { return path.replace(/index\.html$/, ''); }
  function samePage(link) {
    return link.origin === location.origin && pagePath(link.pathname) === pagePath(location.pathname);
  }

  function mark(name) {
    if (name === current) { return; }
    current = name;
    document.querySelectorAll('[data-nav]').forEach((link) => {
      const on = link.dataset.nav === name;
      link.classList.toggle('is-current', on);
      /* 只有連到這一頁區塊的連結才報讀「目前位置」，其他是通往別頁 */
      if (on && link.hash && samePage(link)) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function check() {
    frame = 0;
    if (jumping) { return; }
    const line = window.innerHeight * .4;
    const found = sections.find((section) => {
      const box = section.getBoundingClientRect();
      return box.top <= line && box.bottom > line;
    });
    mark(found ? found.dataset.navSection : '');
  }
  function queue() { if (!frame) { frame = requestAnimationFrame(check); } }

  function arrive() {
    clearTimeout(timer);
    if (!jumping) { return; }
    jumping = false;
    root.classList.remove('is-jumping');
    document.dispatchEvent(new CustomEvent('nav:jump', { detail: false }));
    check();
  }
  function arriveAfter(ms) {
    clearTimeout(timer);
    timer = setTimeout(arrive, ms);
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) { return; }
    const link = event.target instanceof Element && event.target.closest('a[href*="#"]');
    if (!link || link.target || !samePage(link)) { return; }
    const section = sections.find((item) => `#${item.id}` === link.hash);
    if (!section) { return; }

    event.preventDefault();
    jumping = true;
    mark(section.dataset.navSection);
    document.dispatchEvent(new CustomEvent('nav:jump', { detail: true }));
    root.classList.add('is-jumping');
    /* 換網址的 # 會由瀏覽器捲過去，下一個 Tab 也會從那一區開始 */
    if (location.hash === link.hash) { section.scrollIntoView(); } else { location.hash = link.hash; }
    arriveAfter(2000);      /* 保險：已經在那一區時不會有捲動事件 */
  });

  document.addEventListener('scroll', () => {
    if (!jumping) { queue(); } else if (!hasScrollEnd) { arriveAfter(150); }
  }, { passive: true });
  document.addEventListener('scrollend', arrive);
  window.addEventListener('resize', queue);
  document.addEventListener('layout:loaded', () => { current = null; check(); });
})();
