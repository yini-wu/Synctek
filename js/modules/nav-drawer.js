/* 手機選單（全站，寬 1100 以下）
   開啟時頁面其餘部分加 inert；Esc 關閉並把焦點還給按鈕。開合後派發 drawer:change。
   其他功能要關選單時，派發 drawer:close。 */
(function () {
  document.addEventListener('layout:loaded', () => {
    const head = document.querySelector('[data-head]');
    const drawer = document.querySelector('[data-drawer]');
    const toggle = document.querySelector('[data-drawer-toggle]');
    if (!head || !drawer || !toggle) { return; }

    let blocked = [];

    function set(open, returnFocus) {
      if (open === (toggle.getAttribute('aria-expanded') === 'true')) { return; }

      const label = open ? '關閉選單' : '開啟選單';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', label);
      toggle.title = label;
      drawer.classList.toggle('is-open', open);
      head.classList.toggle('is-menu-open', open);
      document.documentElement.classList.toggle('is-locked', open);

      if (open) {
        blocked = [...document.body.children].filter((element) => !element.inert
          && !element.contains(head) && !element.contains(drawer));
        blocked.forEach((element) => { element.inert = true; });
      } else {
        blocked.forEach((element) => { element.inert = false; });
        blocked = [];
        if (returnFocus) { toggle.focus({ preventScroll: true }); }
      }
      document.dispatchEvent(new CustomEvent('drawer:change'));
    }

    toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
    drawer.addEventListener('click', (event) => {
      if (event.target.closest('a')) { set(false); }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { set(false, true); }
    });
    document.addEventListener('drawer:close', () => set(false));
    /* 轉成桌機寬度時選單會消失，要一起解除 inert */
    window.matchMedia('(min-width: 1101px)').addEventListener('change', (event) => {
      if (event.matches) { set(false); }
    });
  });
})();
