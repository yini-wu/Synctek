/* 手機切換成電腦版（全站）
   把 viewport 改成 width=1280，選擇記在 localStorage「synctek-view」。
   換頁後第一時間套用的程式寫在每頁 <head>，見 ACCESSIBILITY.md 2.1。 */
(function () {
  const KEY = 'synctek-view';

  document.addEventListener('layout:loaded', () => {
    const viewport = document.querySelector('meta[name="viewport"]');
    const switchButton = document.querySelector('[data-view-desktop]');
    const back = document.querySelector('[data-view-back]');
    const tip = document.querySelector('[data-view-tip]');
    if (!viewport || !switchButton || !back || !tip) { return; }

    function show(on) {
      viewport.setAttribute('content', on ? 'width=1280' : 'width=device-width, initial-scale=1');
      back.hidden = !on;
      tip.hidden = !on;
    }

    function save(on) {
      try {
        if (on) { localStorage.setItem(KEY, 'pc'); } else { localStorage.removeItem(KEY); }
      } catch (error) { /* 無痕模式存不了，這一頁仍可切換 */ }
    }

    function isPortrait() { return window.matchMedia('(orientation: portrait)').matches; }

    switchButton.addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('drawer:close'));
      save(true);
      show(true);
      const target = isPortrait() ? tip.querySelector('button') : back;
      setTimeout(() => target.focus({ preventScroll: true }), 80);
    });

    document.querySelectorAll('[data-view-mobile]').forEach((button) => {
      button.addEventListener('click', () => {
        save(false);
        show(false);
        const toggle = document.querySelector('[data-drawer-toggle]');
        setTimeout(() => { if (toggle) { toggle.focus({ preventScroll: true }); } }, 80);
      });
    });

    /* 上次選了電腦版：<head> 已改好 viewport，這裡補上按鈕與提示。電腦不受影響 */
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch (error) { /* 讀不到就當沒選過 */ }
    if (saved === 'pc' && Math.min(screen.width, screen.height) <= 760) { show(true); }
  });
})();
