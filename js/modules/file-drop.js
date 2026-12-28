/* 上傳區：選檔、拖放、貼上（線上報修的截圖、聯絡我們的附件、後台編輯消息的附件、編輯案例的功能截圖）
   <div data-drop data-max-files="3" data-max-mb="5" data-types="jpg,jpeg,png"
        data-error-type="不是 JPG 或 PNG" data-error-count="最多 3 張，多的沒有加入。">
   加 data-drop-paste 時，在頁面任何地方貼上圖片都會加入。
   裡面：data-drop-zone 拖放範圍（可以跟 data-drop 寫在同一個元素）、data-drop-button 按鈕、<input type="file">、data-drop-list 已選檔案、data-drop-template 一列的樣板、data-drop-error 錯誤文字。
   編輯頁另外可以用：
     樣板裡的 data-drop-name 是輸入框時，填入去掉副檔名的檔名，可以改；data-drop-type 顯示格式、data-drop-size 顯示大小
     data-drop-image 是預覽圖 <img>；data-drop-caption 時名稱那一欄是圖說，不填檔名，加入後焦點移到新的第一欄
     樣板的 id 與 for 裡的 {n} 會換成不重複的數字
     已經上傳過的檔案由後端輸出成 <li data-drop-kept>，裡面有 data-drop-id（編號）、data-drop-name、data-drop-remove，一起算進上限
     data-drop-label="移除附件：" 垃圾桶的名稱；data-drop-full 滿了的說明，有它時滿了會停用按鈕；data-drop-focus-add 移除後焦點回到按鈕
     儲存成功時 form:result 的 saved.files 是新檔案的編號（照順序），那幾列就變成已上傳，不會重複送
   檔案最後都放回 <input type="file">，表單照一般方式送出就有。後端也要檢查格式與大小。 */
(function () {
  const boxes = [...document.querySelectorAll('[data-drop]')];
  if (!boxes.length) { return; }

  const hasFiles = (event) => event.dataTransfer && [...event.dataTransfer.types].includes('Files');

  /* 沒放準時，瀏覽器會直接打開檔案、離開表單，先擋掉 */
  ['dragover', 'drop'].forEach((name) => {
    document.addEventListener(name, (event) => {
      if (event.defaultPrevented || !hasFiles(event)) { return; }
      event.preventDefault();
      event.dataTransfer.dropEffect = 'none';
    });
  });

  function sizeText(bytes) {
    return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  boxes.forEach((box) => {
    const { maxFiles, maxMb, types, errorType, errorCount } = box.dataset;
    const zone = box.matches('[data-drop-zone]') ? box : box.querySelector('[data-drop-zone]');
    const input = box.querySelector('input[type="file"]');
    const button = box.querySelector('[data-drop-button]');
    const list = box.querySelector('[data-drop-list]');
    const template = box.querySelector('[data-drop-template]');
    const error = box.querySelector('[data-drop-error]');
    const allowed = types.split(',');
    const full = box.querySelector('[data-drop-full]');
    const label = box.dataset.dropLabel || '移除 ';
    const kept = () => [...list.querySelectorAll('[data-drop-kept]')];
    let files = [];                                        /* { file, row }，還沒上傳的 */
    let serial = 0;
    const count = () => kept().length + files.length;

    function showError(text) {
      error.textContent = text;
      error.hidden = !text;
    }

    function setLabel(row, index) {
      const name = row.querySelector('[data-drop-name]');
      const remove = row.querySelector('[data-drop-remove]');
      const text = label + ((name.matches('input') ? name.value : name.textContent).trim() || `第 ${index + 1} 個，還沒填名稱`);
      remove.setAttribute('aria-label', text);
      remove.title = box.dataset.dropLabel ? '移除' : text;
    }

    function makeRow(file) {
      const row = template.content.firstElementChild.cloneNode(true);
      const name = row.querySelector('[data-drop-name]');
      const type = row.querySelector('[data-drop-type]');
      const size = row.querySelector('[data-drop-size]');
      const image = row.querySelector('[data-drop-image]');
      serial += 1;
      row.querySelectorAll('[id], [for]').forEach((node) => {
        if (node.id) { node.id = node.id.replace('{n}', `n${serial}`); }
        if (node.htmlFor) { node.htmlFor = node.htmlFor.replace('{n}', `n${serial}`); }
      });
      if (image) { image.src = URL.createObjectURL(file); }
      if ('dropCaption' in box.dataset) { name.value = ''; } else if (name.matches('input')) { name.value = file.name.replace(/\.[^.]+$/, ''); } else { name.textContent = file.name; }
      if (type) { type.textContent = file.name.split('.').pop().toUpperCase(); }
      if (size) { size.textContent = sizeText(file.size); }
      return row;
    }

    function render() {
      const transfer = new DataTransfer();
      files.forEach(({ file }) => transfer.items.add(file));
      input.files = transfer.files;
      list.replaceChildren(...kept(), ...files.map(({ row }) => row));
      list.hidden = count() === 0;
      [...list.children].forEach(setLabel);
      if (full) {
        full.hidden = count() < Number(maxFiles);
        button.disabled = count() >= Number(maxFiles);
      }
    }

    list.addEventListener('click', (event) => {
      const pressed = event.target.closest('[data-drop-remove]');
      if (!pressed) { return; }
      const row = pressed.closest('li');
      const index = [...list.children].indexOf(row);
      files = files.filter((item) => item.row !== row);
      const image = row.querySelector('[data-drop-image]');
      if (image && image.src.startsWith('blob:')) { URL.revokeObjectURL(image.src); }
      row.remove();
      showError('');
      render();
      const next = 'dropFocusAdd' in box.dataset ? [] : list.querySelectorAll('[data-drop-remove]');
      (next[Math.min(index, next.length - 1)] || button).focus();
      box.dispatchEvent(new Event('change', { bubbles: true }));
    });
    list.addEventListener('input', () => [...list.children].forEach(setLabel));

    function add(incoming) {
      const messages = new Set();
      const before = files.length;
      [...incoming].forEach((file) => {
        if (!allowed.includes(file.name.split('.').pop().toLowerCase())) { messages.add(`「${file.name}」${errorType}，沒有加入。`); }
        else if (file.size > Number(maxMb) * 1048576) { messages.add(`「${file.name}」超過 ${maxMb} MB，沒有加入。`); }
        else if (count() >= Number(maxFiles)) { messages.add(errorCount); }
        else { files.push({ file, row: makeRow(file) }); }
      });
      showError([...messages].join(''));
      render();
      /* 滿了按鈕會停用，焦點不能留在上面 */
      if (files.length > before && ('dropCaption' in box.dataset || button.disabled)) { files[before].row.querySelector('[data-drop-name]').focus(); }
    }

    button.addEventListener('click', () => input.click());
    input.addEventListener('change', () => add(input.files));

    zone.addEventListener('dragover', (event) => {
      if (!hasFiles(event)) { return; }
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      zone.classList.add('is-over');
    });
    zone.addEventListener('dragleave', (event) => {
      if (!zone.contains(event.relatedTarget)) { zone.classList.remove('is-over'); }
    });
    zone.addEventListener('drop', (event) => {
      if (!hasFiles(event)) { return; }
      event.preventDefault();
      zone.classList.remove('is-over');
      add(event.dataTransfer.files);
      box.dispatchEvent(new Event('change', { bubbles: true }));
    });

    if ('dropPaste' in box.dataset) {
      document.addEventListener('paste', (event) => {
        const pasted = event.clipboardData && event.clipboardData.files;
        if (!pasted || !pasted.length || box.closest('[hidden]')) { return; }
        event.preventDefault();
        add(pasted);
      });
    }

    document.addEventListener('form:result', (event) => {
      const { form, saved } = event.detail;
      if (form !== input.form || !saved || !saved.files) { return; }
      files.forEach(({ row }, index) => {
        row.querySelector('[data-drop-id]').value = saved.files[index];
        row.dataset.dropKept = '';
      });
      files = [];
      render();
    });

    if (full) { render(); }

    input.form.addEventListener('reset', () => {
      files = [];
      showError('');
      render();
    });
  });
})();
