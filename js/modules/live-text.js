/* 「前台會顯示成」（後台編輯職缺）：把填的內容照前台的句子即時組起來
   <div data-live> 包住欄位與 <div data-live-text="{kind}，{place}。薪資{pay}" data-live-once="薪資">，裡面有 <span data-live-out>；{ } 裡是欄位的 name。
   有一欄沒填就整塊隱藏；data-live-once 是使用者自己也可能打進去的字，重複時只留一次。 */
(function () {
  document.querySelectorAll('[data-live]').forEach((area) => {
    const note = area.querySelector('[data-live-text]');
    const out = note.querySelector('[data-live-out]');
    const { liveText, liveOnce } = note.dataset;

    function update() {
      let isEmpty = false;
      const text = liveText.replace(/\{(\w+)\}/g, (match, name) => {
        const value = area.querySelector(`[name="${name}"]`).value.trim();
        if (!value) { isEmpty = true; }
        return value;
      });
      out.textContent = liveOnce ? text.replace(liveOnce + liveOnce, liveOnce) : text;
      note.hidden = isEmpty;
    }

    area.addEventListener('input', update);
    area.addEventListener('change', update);
    update();
  });
})();
