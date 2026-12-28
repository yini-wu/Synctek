/* 把聊天的內容帶進表單（線上報修、聯絡我們）
   <form data-carry="synctek-repair">：進頁時讀 sessionStorage 的同名資料，讀完就刪，不會自動送出。
   資料的鍵就是欄位的 name，例如 { sys, kind, desc }；空的不填。
   多行欄位（desc）已經有寫字時，帶入的內容接在後面；按「清空」只拿掉帶入的那段。
   已經在表單頁時，chat.js 會派發 chat:carry，這裡直接填入並 preventDefault()，頁面不重新載入，已填的聯絡資料會留著。
   data-carry-note 是「已經帶入」提示，data-carry-clear 是「清空，自己重填」。 */
(function () {
  document.querySelectorAll('[data-carry]').forEach((form) => {
    const key = form.dataset.carry;
    const box = form.closest('[data-form-box]');
    const note = box && box.querySelector('[data-carry-note]');
    if (!note) { return; }
    let names = [];
    let parts = {};                                            /* 多行欄位帶入過哪幾段 */
    let wasEmpty = {};                                         /* 第一次帶入前是不是空的 */

    /* 用 change 通知 form-check.js 更新紅字與「其他」欄；不用 input，系統清單才不會彈開 */
    function set(name, value) {
      const control = form.elements[name];
      if (!control) { return; }
      const nodes = control instanceof RadioNodeList ? [...control] : [control];
      if (control instanceof RadioNodeList) { nodes.forEach((node) => { node.checked = node.value === value; }); }
      else { control.value = value; }
      nodes[0].dispatchEvent(new Event('change', { bubbles: true }));
    }

    const isLong = (name) => form.elements[name] instanceof HTMLTextAreaElement;

    /* 接在使用者已經寫的字後面，不蓋掉 */
    function append(name, value) {
      const now = form.elements[name].value.trimEnd();
      const text = value.replace(/\r\n?/g, '\n');               /* 跟 textarea 的換行一致，清空時才比對得到 */
      if (!parts[name]) { parts[name] = []; wasEmpty[name] = !now; }
      if (parts[name].includes(text) && now.includes(text)) { return; }
      parts[name].push(text);
      set(name, now ? `${now}\n${text}` : text);
    }

    function remove(name) {
      const now = form.elements[name].value;
      let text = now;
      parts[name].forEach((part) => { text = text.replace(text.includes(`\n${part}`) ? `\n${part}` : part, ''); });
      /* 帶入的那段被改過、找不到了：原本是空的就整欄清掉，原本有寫字就留著 */
      set(name, text === now && wasEmpty[name] ? '' : text.trim());
    }

    function fill(data) {
      const next = Object.keys(data).filter((name) => typeof data[name] === 'string' && data[name] && form.elements[name]);
      if (!next.length) { return false; }
      names = [...new Set([...names, ...next])];
      next.forEach((name) => { if (isLong(name)) { append(name, data[name]); } else { set(name, data[name]); } });
      note.hidden = false;
      return true;
    }

    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if (saved) { fill(saved); }
    } catch (error) { /* 讀不到就當作沒有帶內容 */ }

    document.addEventListener('chat:carry', (event) => {
      if (event.detail.key !== key || form.closest('[hidden]')) { return; }
      if (!fill(event.detail.data)) { return; }
      event.preventDefault();
      setTimeout(() => {                                       /* 等聊天視窗收起 */
        const bar = note.querySelector('[tabindex]');
        bar.focus({ preventScroll: true });
        bar.scrollIntoView({ block: 'center' });
      });
    });

    note.querySelector('[data-carry-clear]').addEventListener('click', () => {
      const first = form.elements[names[0]];
      names.forEach((name) => { if (isLong(name)) { remove(name); } else { set(name, ''); } });
      names = [];
      parts = {};
      note.hidden = true;
      (first instanceof RadioNodeList ? first[0] : first).focus();
    });

    form.addEventListener('reset', () => { names = []; parts = {}; note.hidden = true; });
  });
})();
