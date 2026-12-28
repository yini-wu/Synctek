/* 可以打字也可以挑選的輸入框（線上報修的系統名稱）
   <div class="comboBox" data-combo>：裡面有 role="combobox" 的輸入框、data-combo-toggle 按鈕、data-combo-list 清單、data-combo-empty 沒有符合時的說明。
   選項由後端一次輸出成 <li role="option">，這裡只負責篩選；空白分開的每個詞都要符合，「台」「臺」當成同一個字。
   ↑↓ 移動、Enter 選取、Esc 收起。清單裡沒有的名稱也可以照填。 */
(function () {
  const normal = (text) => text.normalize('NFKC').toLowerCase().replace(/台/g, '臺').replace(/\s+/g, '');

  document.querySelectorAll('[data-combo]').forEach((combo) => {
    const input = combo.querySelector('[role="combobox"]');
    const list = combo.querySelector('[data-combo-list]');
    const empty = combo.querySelector('[data-combo-empty]');
    const toggle = combo.querySelector('[data-combo-toggle]');
    if (!input || !list || !empty || !toggle) { return; }

    const options = [...list.children].map((node, index) => {
      node.id = `${list.id}-${index}`;
      node.setAttribute('aria-selected', 'false');
      return { node, name: node.textContent.trim(), key: normal(node.textContent) };
    });
    let hits = options;
    let active = -1;
    let isOpen = false;

    function mark(index) {
      active = index;
      options.forEach(({ node }) => node.setAttribute('aria-selected', 'false'));
      if (index < 0) { input.removeAttribute('aria-activedescendant'); return; }
      const { node } = hits[index];
      node.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', node.id);
      /* 只捲清單，不動到頁面 */
      if (node.offsetTop < list.scrollTop) { list.scrollTop = node.offsetTop - 8; }
      const bottom = node.offsetTop + node.offsetHeight;
      if (bottom > list.scrollTop + list.clientHeight) { list.scrollTop = bottom - list.clientHeight + 8; }
    }

    function close() {
      isOpen = false;
      list.hidden = true;
      empty.hidden = true;
      combo.classList.remove('is-open');
      input.setAttribute('aria-expanded', 'false');
      mark(-1);
    }

    function open(showAll) {
      const value = input.value.trim();
      const words = value.split(/\s+/).map(normal);
      const all = showAll || options.some((option) => option.name === value);
      hits = options.filter((option) => all || words.every((word) => option.key.includes(word)));
      options.forEach((option) => { option.node.hidden = !hits.includes(option); });
      isOpen = true;
      list.hidden = hits.length === 0;
      empty.hidden = hits.length > 0;
      combo.classList.add('is-open');
      input.setAttribute('aria-expanded', String(hits.length > 0));
      list.scrollTop = 0;
      mark(-1);
    }

    function pick(option) {
      input.value = option.name;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      close();
    }

    /* 注音還在組字時先不篩選，選好字再更新 */
    input.addEventListener('input', (event) => { if (!event.isComposing) { open(); } });
    input.addEventListener('compositionend', () => open());
    input.addEventListener('click', () => { if (!isOpen) { open(); } });
    input.addEventListener('blur', close);

    input.addEventListener('keydown', (event) => {
      if (event.isComposing || event.keyCode === 229) { return; }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        if (!isOpen) { open(); }
        if (!hits.length) { return; }
        mark(active < 0 ? (step > 0 ? 0 : hits.length - 1) : (active + step + hits.length) % hits.length);
      } else if (event.key === 'Enter' && isOpen) {
        event.preventDefault();
        if (active >= 0) { pick(hits[active]); } else { close(); }
      } else if (event.key === 'Escape' && isOpen) {
        event.preventDefault();
        close();
      }
    });

    /* mousedown 擋掉預設行為，焦點才會留在輸入框 */
    toggle.addEventListener('mousedown', (event) => event.preventDefault());
    toggle.addEventListener('click', () => {
      if (isOpen) { close(); return; }
      input.focus();
      open(true);
    });
    list.addEventListener('mousedown', (event) => event.preventDefault());
    list.addEventListener('click', (event) => {
      const option = options.find(({ node }) => node.contains(event.target));
      if (option) { pick(option); }
    });
  });
})();
