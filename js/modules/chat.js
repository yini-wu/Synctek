/* AI 聊天「問問辛太」（全站）：開合、焦點、訊息、語音畫面、把內容帶去表單。
   這裡不產生回答，也不碰麥克風，只用事件跟回答的程式溝通（目前是 chat-demo.js 的示範）：
   送出 chat:ask    detail { id, text, log }         log 是到目前為止的訊息
   接收 chat:reply  detail { id, text, links, card, failed }
        id 照 chat:ask 的帶回，對不上就忽略（例如使用者按了重新開始）
        links [{ text, href, contact }]，有 contact 時點了會把這段文字帶到聯絡我們
        card { sys, kind, desc } 顯示報修卡片；failed 為 true 表示沒有送出
   送出 chat:listen detail { on }                    開始／停止聽
   接收 chat:heard  detail { text } 或 { blocked: true }
   送出 chat:carry  detail { key, data }             已經在表單頁時，由 form-carry.js 直接填入；沒人處理才存起來換頁
   sessionStorage：synctek-chat 對話、synctek-chat-hi 打過招呼、synctek-repair、synctek-contact 帶去表單。 */
(function () {
  const HINT_VOICE = '這是剛才聽到的內容，可以修改，確認後再送出。';
  const HINT_BLOCKED = '瀏覽器沒有開放麥克風。請在網址列旁的設定允許使用，或直接打字。';
  const GREETING_MS = 8000;

  const store = {
    get(key) { try { return JSON.parse(sessionStorage.getItem(key)); } catch (error) { return null; } },
    set(key, value) { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* 無痕模式存不了，不影響聊天 */ } },
    remove(key) { try { sessionStorage.removeItem(key); } catch (error) { /* 同上 */ } },
  };

  document.addEventListener('layout:loaded', () => {
    const panel = document.querySelector('[data-chat]');
    const toggle = document.querySelector('[data-chat-toggle]');
    const tip = document.querySelector('[data-chat-tip]');
    if (!panel || !toggle || !tip) { return; }

    const find = (name) => panel.querySelector(`[data-chat-${name}]`);
    const log = find('log');
    const starters = find('starters');
    const resetButton = find('reset');
    const foot = find('foot');
    const form = find('form');
    const input = find('input');
    const hint = find('hint');
    const voice = find('voice');
    const heard = find('heard');
    const small = window.matchMedia('(max-width: 600px)');

    let entries = [];            /* { message, node }，不含寫在 HTML 的招呼 */
    let waiting = null;          /* { id, node }：正在等回覆 */
    let count = 0;
    let heardText = '';
    let endGreeting = () => {};

    /* ---- 畫訊息 ---- */
    function build(name, text) {
      const node = panel.querySelector(`[data-chat-template="${name}"]`).content.firstElementChild.cloneNode(true);
      const slot = node.matches('[data-text]') ? node : node.querySelector('[data-text]');
      if (slot && text) { slot.textContent = text; }
      return node;
    }

    function isSafe(href) {
      try { return ['http:', 'https:', 'tel:', 'mailto:'].includes(new URL(href, location.href).protocol); } catch (error) { return false; }
    }

    /* 帶去表單：人已經在該表單頁就直接填入、收起聊天，不重新載入，已填的聯絡資料才不會不見 */
    function carry(event, key, data) {
      const isNewTab = event.ctrlKey || event.metaKey || event.shiftKey;
      const filled = !isNewTab && !document.dispatchEvent(new CustomEvent('chat:carry', { cancelable: true, detail: { key, data } }));
      if (!filled) { store.set(key, data); return; }
      event.preventDefault();
      panel.close();
      afterClose(true);
    }

    function draw(message) {
      const node = build(message.me ? 'me' : 'ai', message.text);
      if (message.card) {
        const card = build('card');
        card.querySelectorAll('[data-card]').forEach((cell) => {
          cell.textContent = message.card[cell.dataset.card] || '還不確定，請到表單選擇';
        });
        card.querySelector('[data-chat-repair]').addEventListener('click', (event) => carry(event, 'synctek-repair', message.card));
        node.append(card);
      }
      (message.links || []).filter((link) => isSafe(link.href)).forEach((link) => {
        const item = build('link', link.text);
        item.href = link.href;
        if (link.contact) { item.addEventListener('click', (event) => carry(event, 'synctek-contact', { desc: link.contact })); }
        node.append(item);
      });
      return node;
    }

    function markFailed(entry) {
      entry.message.failed = true;
      entry.node.querySelector('.chatBubble').classList.add('is-error');
      const note = build('failed');
      note.querySelector('[data-chat-retry]').addEventListener('click', () => retry(entry));
      entry.node.append(note);
    }

    function add(message) {
      const entry = { message, node: draw(message) };
      entries.push(entry);
      log.append(entry.node);
      if (message.me && message.failed) { markFailed(entry); }
      return entry;
    }

    function refresh() {
      starters.hidden = entries.length > 0;
      resetButton.hidden = entries.length === 0;
      log.scrollTop = log.scrollHeight;
    }

    function save() {
      if (entries.length) { store.set('synctek-chat', entries.map((entry) => entry.message)); } else { store.remove('synctek-chat'); }
    }

    /* ---- 問與答 ---- */
    function setHint(text, isError) {
      hint.textContent = text;
      hint.classList.toggle('is-error', Boolean(isError));
    }

    function stopWaiting() {
      if (waiting) { waiting.node.remove(); }
      waiting = null;
      panel.classList.remove('is-waiting');
    }

    function ask(value) {
      const text = value.trim();
      if (!text || waiting) { return false; }
      const before = entries.map((entry) => entry.message);
      add({ me: true, text });
      setHint('');
      count += 1;
      waiting = { id: count, node: build('waiting') };
      log.append(waiting.node);
      panel.classList.add('is-waiting');
      refresh();
      document.dispatchEvent(new CustomEvent('chat:ask', { detail: { id: count, text, log: before } }));
      return true;
    }

    function retry(entry) {
      const from = entries.indexOf(entry);
      if (from < 0 || waiting) { return; }
      /* 連同後面那則「現在連不上」一起拿掉，再問一次 */
      const next = entries[from + 1];
      entries.splice(from, next && next.message.failed && !next.message.me ? 2 : 1).forEach((item) => item.node.remove());
      log.focus({ preventScroll: true });
      ask(entry.message.text);
    }

    document.addEventListener('chat:reply', (event) => {
      const { id, text, links, card, failed } = event.detail;
      if (!waiting || waiting.id !== id) { return; }
      stopWaiting();
      if (failed) { markFailed(entries[entries.length - 1]); }
      add({ text, links, card, failed });
      refresh();
      save();
      if (!panel.open) { setNew(true); }
    });

    /* ---- 開合 ---- */
    function setNew(on) {
      toggle.classList.toggle('has-new', on);
      if (!panel.open) { toggle.setAttribute('aria-label', on ? '問問辛太，AI 聊天，有新回覆' : '問問辛太，AI 聊天'); }
    }

    /* 手機佔滿畫面時用 showModal，瀏覽器會擋住背後的內容；桌機可以邊聊邊看網頁 */
    function show() {
      if (small.matches) { panel.showModal(); } else { panel.show(); }
      document.documentElement.classList.toggle('is-locked', small.matches);
    }

    function focusInput() { input.focus({ preventScroll: true }); }

    function open() {
      endGreeting();
      show();
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', '收起聊天');
      toggle.classList.remove('has-new');
      log.scrollTop = log.scrollHeight;
      focusInput();
    }

    function afterClose(keepFocus) {
      stopVoice();
      document.documentElement.classList.remove('is-locked');
      toggle.setAttribute('aria-expanded', 'false');
      setNew(false);
      if (!keepFocus) { toggle.focus({ preventScroll: true }); }
    }

    function close() {
      if (!panel.open) { return; }
      panel.close();
      afterClose();
    }

    toggle.addEventListener('click', () => { if (panel.open) { close(); } else { open(); } });
    find('close').addEventListener('click', close);
    /* 手機的返回手勢由瀏覽器直接關閉 */
    panel.addEventListener('close', () => {
      if (!panel.open && toggle.getAttribute('aria-expanded') === 'true') { afterClose(); }
    });
    panel.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.isComposing) { return; }
      event.preventDefault();
      event.stopPropagation();
      if (voice.hidden) { close(); } else { stopVoice(); focusInput(); }
    });
    toggle.addEventListener('keydown', (event) => { if (event.key === 'Escape') { close(); } });
    /* 用 Tab 離開聊天（視窗與收合按鈕）就自動收起，焦點留在新的位置；用滑鼠點網頁不收，可以邊聊邊看 */
    let tabbing = false;
    const inChat = (node) => panel.contains(node) || toggle.contains(node);
    document.addEventListener('keydown', (event) => { tabbing = event.key === 'Tab'; }, true);
    document.addEventListener('keyup', () => { tabbing = false; }, true);
    document.addEventListener('pointerdown', () => { tabbing = false; }, true);
    document.addEventListener('focusin', (event) => {
      if (!tabbing || !panel.open || !event.relatedTarget) { return; }
      if (!inChat(event.relatedTarget) || inChat(event.target)) { return; }
      panel.close();
      afterClose(true);
      if (document.activeElement !== event.target) { event.target.focus({ preventScroll: true }); }
    });
    /* 視窗寬度跨過 600 時換一種開法，焦點留在原處 */
    small.addEventListener('change', () => {
      if (!panel.open) { return; }
      const active = document.activeElement;
      panel.close();
      show();
      if (panel.contains(active)) { active.focus({ preventScroll: true }); }
    });

    /* ---- 輸入 ---- */
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (ask(input.value)) { input.value = ''; }
    });
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.shiftKey) { return; }
      /* 中文輸入法選字的 Enter 不送出；Safari 要另外看 229 */
      if (event.isComposing || event.keyCode === 229) { return; }
      event.preventDefault();
      form.requestSubmit();
    });
    starters.addEventListener('click', (event) => {
      const button = event.target.closest('[data-chat-ask]');
      if (!button) { return; }
      log.focus({ preventScroll: true });      /* 按鈕會消失，焦點先移到對話區 */
      ask(button.textContent);
    });
    resetButton.addEventListener('click', () => {
      stopWaiting();
      entries.forEach((entry) => entry.node.remove());
      entries = [];
      input.value = '';
      setHint('');
      refresh();
      save();
      focusInput();
    });

    /* ---- 語音 ---- */
    function listen(on) { document.dispatchEvent(new CustomEvent('chat:listen', { detail: { on } })); }

    function showVoice(on) {
      voice.hidden = !on;
      foot.hidden = on;
      log.scrollTop = log.scrollHeight;
    }

    function stopVoice() {
      if (voice.hidden) { return; }
      showVoice(false);
      listen(false);
    }

    find('voice-start').addEventListener('click', () => {
      heardText = '';
      heard.textContent = '…';
      setHint('');
      showVoice(true);
      find('voice-done').focus({ preventScroll: true });
      listen(true);
    });
    find('voice-cancel').addEventListener('click', () => { stopVoice(); focusInput(); });
    find('voice-done').addEventListener('click', () => {
      stopVoice();
      if (heardText) {
        input.value += heardText;
        setHint(HINT_VOICE);
      }
      focusInput();
    });
    document.addEventListener('chat:heard', (event) => {
      if (voice.hidden) { return; }
      if (event.detail.blocked) {
        stopVoice();
        setHint(HINT_BLOCKED, true);
        focusInput();
        return;
      }
      heardText = event.detail.text;
      heard.textContent = heardText || '…';
    });

    /* ---- 換頁後接著聊 ---- */
    const saved = store.get('synctek-chat');
    if (Array.isArray(saved)) { saved.forEach(add); }
    refresh();

    /* ---- 第一次進站的招呼：同一分頁只出現一次；首頁等進場動畫播完 ---- */
    function greet() {
      if (panel.open || store.get('synctek-chat-hi')) { return; }
      store.set('synctek-chat-hi', 1);
      const name = tip.textContent;
      tip.textContent = tip.dataset.greeting;
      tip.classList.add('is-shown');
      const timer = setTimeout(() => endGreeting(), GREETING_MS);
      endGreeting = () => {
        clearTimeout(timer);
        endGreeting = () => {};
        tip.classList.remove('is-shown');
        setTimeout(() => { tip.textContent = name; }, 300);      /* 淡出後才換回名稱 */
      };
    }
    if (!entries.length) {
      if (document.documentElement.classList.contains('is-intro')) {
        document.addEventListener('intro:end', greet, { once: true });
      } else {
        greet();
      }
    }
  });
})();
