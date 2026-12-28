/* 編輯器（後台編輯消息）：預覽用的簡單版本，讓工具列按了看得到效果。
   正式的打字功能由後端選用的套件提供，接上後整個檔案可以換掉；只要保留「送出時把內文放進 body 欄位」。
   工具列 [data-editor-tools] 只佔一個 Tab，左右鍵、Home、End 移動。
   [data-editor-block="p|h2|h3|ul|ol"] 把游標所在（或選取）的段落換成該樣式；清單再按一次變回段落。選中的按鈕跟著游標位置變。
   [data-editor-step="undo|redo"] 復原、重做，Ctrl＋Z、Ctrl＋Y 也可以；沒有可以復原的步驟時是 aria-disabled。
   [data-editor-open="面板的 id"] 打開小表單 [data-editor-panel]：[data-editor-insert] 插入、[data-editor-cancel] 取消，目前都只是關閉；Esc 關閉、Enter 等於插入。 */
(function () {
  const box = document.querySelector('[data-editor]');
  if (!box) { return; }

  const tools = box.querySelector('[data-editor-tools]');
  const buttons = [...tools.querySelectorAll('button')];
  const content = box.querySelector('[data-editor-content]');
  const openers = buttons.filter((button) => button.dataset.editorOpen);
  const panelOf = (button) => document.getElementById(button.dataset.editorOpen);

  /* ---- 工具列：一個 Tab，左右鍵移動 ---- */
  function setStop(target) { buttons.forEach((button) => { button.tabIndex = button === target ? 0 : -1; }); }
  setStop(buttons[0]);
  tools.addEventListener('focusin', (event) => setStop(event.target));
  tools.addEventListener('keydown', (event) => {
    const now = buttons.indexOf(event.target);
    const next = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: buttons.length - 1 }[event.key];
    if (next === undefined || now < 0) { return; }
    event.preventDefault();
    buttons[(next + buttons.length) % buttons.length].focus();
  });

  /* ---- 小表單 ---- */
  function toggle(target, isOpen) {
    openers.forEach((button) => {
      const show = button === target && isOpen;
      button.setAttribute('aria-expanded', String(show));
      panelOf(button).hidden = !show;
    });
    if (isOpen) { panelOf(target).querySelector('input:not([type="file"]), button').focus(); }
  }

  tools.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) { return; }
    if (button.dataset.editorOpen) { toggle(button, button.getAttribute('aria-expanded') !== 'true'); }
    if (button.dataset.editorBlock) { convert(button.dataset.editorBlock); }
    if (button.dataset.editorStep) { step(button.dataset.editorStep === 'undo' ? -1 : 1, event.detail === 0); }
  });
  /* 用滑鼠按工具列時，游標與選取範圍留在內文 */
  tools.addEventListener('mousedown', (event) => { if (event.target.closest('button')) { event.preventDefault(); } });

  openers.forEach((opener) => {
    const panel = panelOf(opener);
    const insert = panel.querySelector('[data-editor-insert]');
    const close = (target) => { toggle(opener, false); target.focus(); };
    insert.addEventListener('click', () => close(content));
    panel.querySelector('[data-editor-cancel]').addEventListener('click', () => close(opener));
    panel.addEventListener('keydown', (event) => {
      if (event.isComposing) { return; }          /* 中文選字中的 Enter、Esc 不算 */
      if (event.key === 'Escape') { close(opener); }
      if (event.key === 'Enter' && event.target.matches('input')) { event.preventDefault(); insert.click(); }
    });
    /* 這裡填的還沒進到內文，不算變更 */
    ['input', 'change'].forEach((name) => panel.addEventListener(name, (event) => event.stopPropagation()));
  });

  /* 圖片：選了之後顯示檔名 */
  const file = box.querySelector('[data-editor-file]');
  box.querySelector('[data-editor-pick]').addEventListener('click', () => file.click());
  file.addEventListener('change', () => { if (file.files[0]) { box.querySelector('[data-editor-file-name]').textContent = file.files[0].name; } });

  /* ---- 內文：游標位置 ---- */
  const isList = (node) => node.matches('ul, ol');
  const topOf = (node) => { while (node && node.parentNode !== content) { node = node.parentNode; } return node; };
  let spot = null;                                       /* 游標最後的位置：[開頭節點, 位移, 結尾節點, 位移] */

  function select([start, from, end, to]) {
    const limit = (node, offset) => Math.min(offset, node.nodeType === 3 ? node.length : node.childNodes.length);
    getSelection().setBaseAndExtent(start, limit(start, from), end, limit(end, to));
    spot = [start, from, end, to];
  }
  function readSpot() {
    const picked = getSelection();
    if (!picked.rangeCount) { return; }
    const range = picked.getRangeAt(0);
    if (content.contains(range.commonAncestorContainer)) { spot = [range.startContainer, range.startOffset, range.endContainer, range.endOffset]; }
  }

  /* 沒有包在段落裡的文字，包成 <p> */
  function tidy() {
    let paragraph = null;
    [...content.childNodes].forEach((node) => {
      if (node.nodeType === 1 && node.matches('p, h2, h3, ul, ol, dl, figure')) { paragraph = null; return; }
      if (node.nodeType === 3 && !node.data.trim()) { return; }
      if (node.nodeType === 1 && node.matches('div')) {
        const block = document.createElement('p');
        block.append(...node.childNodes);
        node.replaceWith(block);
        paragraph = null;
        return;
      }
      if (!paragraph) { paragraph = document.createElement('p'); node.before(paragraph); }
      paragraph.append(node);
    });
    if (!content.firstElementChild) { content.innerHTML = '<p><br></p>'; }
  }

  function ready() {
    tidy();
    if (!spot || !content.contains(spot[0]) || !content.contains(spot[2]) || spot[0] === content) {
      const first = content.firstElementChild;
      spot = [first, 0, first, 0];
    }
    const range = document.createRange();
    range.setStart(spot[0], spot[1]);
    range.setEnd(spot[2], spot[3]);
    return range;
  }

  /* ---- 換成段落、大標、小標、清單 ---- */
  function convert(kind) {
    readSpot();
    const range = ready();
    keepPlace();
    const touched = [...content.children].filter((block) => range.intersectsNode(block) && !block.matches('dl, figure'));
    const unitsOf = (block) => (isList(block) ? [...block.children].filter((item) => range.intersectsNode(item)) : [block]);
    const units = touched.flatMap(unitsOf);
    if (!units.length) { content.focus({ preventScroll: true }); return; }
    const listed = kind === 'ul' || kind === 'ol';
    const target = listed && units.every((unit) => unit.parentNode.localName === kind) ? 'p' : kind;
    const moved = new Map();

    touched.forEach((block) => {
      const parts = [];
      const put = (tag, node) => {                       /* 相鄰的清單項目放進同一個清單 */
        const last = parts[parts.length - 1];
        if (node.localName !== 'li') { parts.push(node); return; }
        if (last && last.localName === tag) { last.append(node); return; }
        const list = document.createElement(tag);
        list.append(node);
        parts.push(list);
      };
      (isList(block) ? [...block.children] : [block]).forEach((unit) => {
        if (!units.includes(unit)) { put(block.localName, unit); return; }
        const made = document.createElement(target === 'ul' || target === 'ol' ? 'li' : target);
        made.append(...unit.childNodes);
        if (!made.childNodes.length) { made.append(document.createElement('br')); }
        moved.set(unit, made);
        put(target, made);
      });
      block.replaceWith(...parts);
    });

    /* 前後是同一種清單就接起來 */
    [...content.children].forEach((block) => {
      const before = block.previousElementSibling;
      if (before && isList(block) && before.localName === block.localName && [...moved.values()].some((unit) => block.contains(unit) || before.contains(unit))) {
        before.append(...block.childNodes);
        block.remove();
      }
    });

    const follow = (node) => moved.get(node) || (content.contains(node) ? node : [...moved.values()][0]);
    content.focus({ preventScroll: true });
    select([follow(spot[0]), spot[1], follow(spot[2]), spot[3]]);
    changed();
  }

  /* 選中的按鈕跟著游標 */
  function mark() {
    const block = spot && topOf(spot[0]);
    if (!block) { return; }
    const name = block.nodeType === 3 || block.localName === 'div' ? 'p' : block.localName;
    buttons.filter((button) => button.dataset.editorBlock).forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.editorBlock === name)));
  }
  document.addEventListener('selectionchange', () => {
    if (document.activeElement !== content) { return; }
    readSpot();
    mark();
  });

  /* ---- 復原、重做：每一步記下內文與游標；連續打字算同一步 ---- */
  const steps = [];
  let current = -1;
  let typed = 0;
  let restoring = false;

  function pathOf(node) {
    const path = [];
    for (; node !== content; node = node.parentNode) { path.unshift([...node.parentNode.childNodes].indexOf(node)); }
    return path;
  }
  const nodeAt = (path) => path.reduce((node, index) => (node && node.childNodes[index]) || node, content);

  const placeNow = () => (spot && content.contains(spot[0]) && content.contains(spot[2]) ? [pathOf(spot[0]), spot[1], pathOf(spot[2]), spot[3]] : null);

  /* 改動之前先記下游標，復原時才會回到改動的地方 */
  function keepPlace() {
    if (steps[current] && steps[current].html === content.innerHTML) { steps[current].place = placeNow(); }
  }

  function record(isTyping) {
    const html = content.innerHTML;
    if (current >= 0 && steps[current].html === html) { return; }
    const now = Date.now();
    const joins = isTyping && typed && now - typed < 800 && current === steps.length - 1 && current > 0;
    const place = placeNow();
    steps.length = joins ? current : current + 1;
    steps.push({ html, place });
    if (steps.length > 100) { steps.shift(); }
    current = steps.length - 1;
    typed = isTyping ? now : 0;
    showSteps();
  }

  function showSteps() {
    const can = { undo: current > 0, redo: current < steps.length - 1 };
    buttons.filter((button) => button.dataset.editorStep).forEach((button) => button.setAttribute('aria-disabled', String(!can[button.dataset.editorStep])));
  }

  function changed() {
    checkEmpty();
    mark();
    record(false);
    restoring = true;                                    /* 讓 edit-form.js 知道內容有改 */
    content.dispatchEvent(new Event('input', { bubbles: true }));
    restoring = false;
  }

  /* stay：用鍵盤按按鈕時，焦點留在按鈕上，可以連按 */
  function step(move, stay) {
    if (!steps[current + move]) { return; }
    current += move;
    const { place } = steps[current];
    typed = 0;
    content.innerHTML = steps[current].html;
    spot = null;
    if (place) {
      const next = [nodeAt(place[0]), place[1], nodeAt(place[2]), place[3]];
      if (stay) { spot = next; } else { content.focus({ preventScroll: true }); select(next); }
    } else if (!stay) { content.focus({ preventScroll: true }); }
    changed();
    showSteps();
  }

  content.addEventListener('keydown', (event) => {
    if (event.isComposing || !(event.ctrlKey || event.metaKey) || event.altKey) { return; }
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') { return; }
    event.preventDefault();
    step(key === 'y' || event.shiftKey ? 1 : -1, false);
  });
  content.addEventListener('beforeinput', (event) => {     /* 右鍵選單的復原、重做 */
    if (event.inputType !== 'historyUndo' && event.inputType !== 'historyRedo') { readSpot(); keepPlace(); return; }
    event.preventDefault();
    step(event.inputType === 'historyUndo' ? -1 : 1, false);
  });

  /* ---- 空白時顯示提示字；送出、預覽時一起帶走 ---- */
  const isBlank = () => !content.textContent.trim() && !content.querySelector('img');
  function checkEmpty() { content.classList.toggle('is-empty', isBlank() && !content.querySelector('li, dl, h2, h3')); }
  content.addEventListener('input', (event) => {
    if (restoring) { return; }
    checkEmpty();
    readSpot();
    mark();
    if (!event.isComposing) { record(true); }              /* 中文選字中先不記 */
  });
  content.addEventListener('compositionend', () => { readSpot(); record(true); });

  document.execCommand('defaultParagraphSeparator', false, 'p');   /* 按 Enter 產生 <p> */
  checkEmpty();
  record(false);
  document.querySelector('[data-edit-form]').addEventListener('formdata', (event) => {
    event.formData.set('body', isBlank() ? '' : content.innerHTML.trim());
  });
})();
