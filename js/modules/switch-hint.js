/* 開關下面的說明，跟著開或關換一句（後台編輯案例、編輯職缺、編輯帳號）
   <input type="checkbox" role="switch" data-switch="說明的 id">，說明 <p id="…" data-on="打開時的說明" data-off="關閉時的說明">。
   不能按時（職缺名額已滿、自己的帳號）由後端輸出 aria-disabled="true"，說明用 data-locked 寫原因：鍵盤停得到、聽得到原因，但按了不會變。 */
(function () {
  document.querySelectorAll('[data-switch]').forEach((control) => {
    const hint = document.getElementById(control.dataset.switch);
    const isLocked = () => control.getAttribute('aria-disabled') === 'true';
    const update = () => {
      const text = isLocked() ? hint.dataset.locked : control.checked ? hint.dataset.on : hint.dataset.off;
      if (hint.textContent !== text) { hint.textContent = text; }
    };
    control.addEventListener('click', (event) => { if (isLocked()) { event.preventDefault(); } });
    control.addEventListener('change', update);
    update();
  });
})();
