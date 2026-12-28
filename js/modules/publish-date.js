/* 發布日期、置頂與按鈕文字（後台編輯消息；編輯案例沒有日期和置頂，只用按鈕文字）
   目前狀態在表單的 data-edit-status：空白 還沒儲存、0 已發布，其他代碼看 data-status-list（消息是 1 排程中、2 草稿，案例是 1 草稿）。
   未來的日期是排程：主按鈕寫「排程發布」；已發布的寫「更新」，其他寫「發布」。
   次按鈕：還沒儲存或草稿寫「儲存草稿」，已發布或排程中寫「改回草稿」。
   data-pin-current：目前置頂的是別則時，由後端輸出那一則的標題，勾選置頂時會說明將取代它。 */
(function () {
  const area = document.querySelector('[data-publish]');
  if (!area) { return; }

  const form = area.closest('form');
  const { date, pin } = form.elements;
  const dateHint = area.querySelector('[data-date-hint]');
  const pinHint = area.querySelector('[data-pin-hint]');
  const pinDefault = pin && pinHint.textContent;

  function today() {
    const now = new Date();
    const two = (number) => String(number).padStart(2, '0');
    return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  }

  function setText(node, text) { if (node.textContent !== text) { node.textContent = text; } }
  function setLabel(button, text) {
    const label = button.querySelector('[data-text]');
    label.dataset.text = text;
    setText(label, text);
  }

  function update() {
    const status = form.dataset.editStatus;
    const isLive = status === '0';
    const isLater = Boolean(date) && date.value > today();

    setLabel(area.querySelector('[data-publish-main]'), isLater ? '排程發布' : isLive ? '更新' : '發布');
    setLabel(area.querySelector('[data-publish-draft]'), isLive || (date && status === '1') ? '改回草稿' : '儲存草稿');

    if (!date) { return; }
    let hint = '按發布馬上上架，前台顯示這個日期';
    if (!date.value) { hint = '請選一個日期；先存成草稿可以不選'; }
    else if (isLater) { hint = `到了這天凌晨 0 點會自動上架${isLive ? '，在那之前前台看不到' : ''}`; }
    else if (isLive) { hint = '前台顯示的日期。選未來的日期，會到那天才上架'; }
    else if (date.value === today()) { hint = '預設今天，按發布馬上上架。選未來的日期，會到那天自動上架'; }
    setText(dateHint, hint);

    const current = pin.dataset.pinCurrent;
    setText(pinHint, pin.checked && current ? `${isLive && !isLater ? '更新' : '上架'}後會取代目前置頂的「${current}」` : pinDefault);
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  document.addEventListener('form:result', (event) => { if (event.detail.form === form) { update(); } });
  update();
})();
