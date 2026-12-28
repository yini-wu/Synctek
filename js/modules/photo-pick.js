/* 選一張圖片並預覽（後台編輯案例的卡片圖片）。一次選多張、每張一列的用 file-drop.js
   <div data-photo-pick data-max-mb="5" data-types="jpg,jpeg,png,webp" data-error-type="不是可以上傳的格式">
   裡面：[data-photo-image] 預覽圖，data-default 是沒有圖片時的預設圖；<input type="file">；[data-photo-open] 選擇圖片；[data-photo-remove] 移除；
     [data-photo-keep] 還留著原本的圖片時是 1，移除或換一張後是空的；[data-photo-has] 有圖片才出現的替代文字欄；[data-photo-none] 沒有圖片的說明；
     [data-photo-error] 錯誤文字。
   選好後焦點移到替代文字；移除後回到「選擇圖片」。後端也要檢查格式與大小。 */
(function () {
  document.querySelectorAll('[data-photo-pick]').forEach((area) => {
    const part = (name) => area.querySelector(`[data-photo-${name}]`);
    const [image, open, remove, keep, has, none, error] = ['image', 'open', 'remove', 'keep', 'has', 'none', 'error'].map(part);
    const input = area.querySelector('input[type="file"]');
    const alt = has.querySelector('input, textarea');
    const { maxMb, types, errorType } = area.dataset;
    let current = null;                                      /* 選好、還沒儲存的檔案 */

    function putFile() {
      const transfer = new DataTransfer();
      if (current) { transfer.items.add(current); }
      input.files = transfer.files;
    }

    function showError(text) {
      error.textContent = text;
      error.hidden = !text;
    }

    function show(src) {
      if (image.src.startsWith('blob:')) { URL.revokeObjectURL(image.src); }
      image.src = src || image.dataset.default;
      has.hidden = !src;
      none.hidden = Boolean(src);
      remove.hidden = !src;
      const label = open.querySelector('[data-text]');
      label.dataset.text = src ? '換一張' : '選擇圖片';
      label.textContent = label.dataset.text;
    }

    function change(file) {
      current = file;
      keep.value = '';
      alt.value = '';                                        /* 換了圖片，原本的說明就不對了 */
      putFile();
      show(file ? URL.createObjectURL(file) : '');
      (file ? alt : open).focus();
      alt.dispatchEvent(new Event('input', { bubbles: true }));      /* 讓 edit-form.js 知道有改 */
    }

    open.addEventListener('click', () => input.click());
    remove.addEventListener('click', () => { showError(''); change(null); });
    input.addEventListener('change', () => {
      const [file] = input.files;
      if (!file) { putFile(); return; }                      /* 按了取消，留著原本選的 */
      if (!types.split(',').includes(file.name.split('.').pop().toLowerCase())) { showError(`「${file.name}」${errorType}，沒有加入。`); }
      else if (file.size > Number(maxMb) * 1048576) { showError(`「${file.name}」超過 ${maxMb} MB，沒有加入。`); }
      else { showError(''); change(file); return; }
      putFile();
    });

    /* 儲存成功：圖片已經在後端，下一次不用再送檔案 */
    document.addEventListener('form:result', (event) => {
      if (event.detail.form !== input.form || !event.detail.saved || !current) { return; }
      current = null;
      keep.value = '1';
      putFile();
    });
  });
})();
