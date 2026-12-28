/* AI 聊天的示範回答（全站）。正式串接時整個檔案換掉，事件格式寫在 chat.js 開頭。
   這裡沒有接任何服務，也不會用到麥克風：回答是固定的，語音用一句示範文字模擬。
   給設計確認用：網址加 ?chat=狀態 直接看該狀態，會先清掉這個分頁的對話。
   start 剛打開、waiting 等待回覆、talk 對話中、voice 語音輸入中、voice-text 語音轉成文字、mic 麥克風沒開、
   repair 帶去報修、unknown 答不出來、error 連線失敗、new 有新回覆、greet 第一次進站 */
(function () {
  const SYSTEM = '臺北市公立及非營利幼兒園招生 e 點通';
  const SPOKEN = '招生 e 點通登入之後，畫面一直空白';
  const PHONE = { text: '撥打 (02)2748-7499', href: 'tel:+886227487499' };
  const ANSWER = {
    school: { text: '有。臺北市、新北市、臺中市、臺南市、新竹市都有我們做的幼兒園招生系統。例如臺北市的招生 e 點通，家長可以線上登記，結果也會即時揭示。', links: [{ text: SYSTEM, href: 'case-detail.html' }, { text: '看全部招生與入學的案例', href: 'cases.html?cat=0' }] },
    homeschool: { text: '有，臺北市、宜蘭、桃園、臺南的非學校型態實驗教育系統都是我們做的。您是哪個縣市要使用呢？', links: [{ text: '看全部申請、審議與補助的案例', href: 'cases.html?cat=3' }] },
    start: { text: '會分成五個步驟：\n1. 需求訪談\n2. 規劃提案\n3. 設計開發\n4. 測試與檢測\n5. 上線與維運\n\n第一步先聊聊您現在的業務怎麼進行。填一下聯絡表單，我們三個工作天內回覆。', links: [{ text: '填寫聯絡我們', href: 'contact.html' }] },
    phone: { text: '電話是 (02)2748-7499，服務時間是週一至週五早上 9:00～下午 6:30，中午 12:00～13:30 及國定假日休息。', links: [PHONE] },
    repair: { text: '我來幫您整理報修內容。是哪一個系統？畫面上看到什麼？' },
    failed: { text: '現在連不上，您打的字還留著，可以再送一次。急的話請直接打電話。', links: [PHONE], failed: true },
  };

  const state = new URLSearchParams(location.search).get('chat');
  let delay = 1300;
  let isOffline = false;
  let isMicBlocked = false;
  let voiceLimit = SPOKEN.length;
  let voiceStep = 130;
  let voiceTimer = 0;

  function card(text) {
    return {
      text: '了解，這個情況請同事處理比較快。請看看有沒有寫錯：',
      card: {
        sys: /招生|e ?點通/i.test(text) ? SYSTEM : '',
        kind: /登入/.test(text) && !/空白/.test(text) ? '無法登入' : '畫面錯誤或打不開',
        desc: text,
      },
    };
  }

  function answer(text, log) {
    const last = log[log.length - 1];
    if (isOffline) { return ANSWER.failed; }
    if (last && last.text === ANSWER.repair.text) { return card(text); }
    if (/壞|打不開|空白|錯誤|不能|無法|報修|當掉/.test(text)) {
      return /招生|甄選|鑑定|競賽|點通/.test(text) ? card(text) : ANSWER.repair;
    }
    if (/實驗教育|非學/.test(text)) { return ANSWER.homeschool; }
    if (/招生|幼兒園/.test(text)) { return ANSWER.school; }
    if (/怎麼開始|流程|合作|步驟|新系統|報價/.test(text)) { return ANSWER.start; }
    if (/電話|時間|幾點|地址|聯絡/.test(text)) { return ANSWER.phone; }
    return {
      text: '這題我在網站上找不到答案，不想隨便回答您。可以請同事回覆，剛才的問題會先帶進表單，不用再打一次：',
      links: [{ text: '帶到聯絡我們', href: 'contact.html', contact: text }, PHONE],
    };
  }

  function send(name, detail) { document.dispatchEvent(new CustomEvent(name, { detail })); }

  document.addEventListener('chat:ask', (event) => {
    const { id, text, log } = event.detail;
    if (delay === null) { return; }
    const reply = { id, ...answer(text, log) };
    if (delay === 0) { send('chat:reply', reply); } else { setTimeout(() => send('chat:reply', reply), delay); }
  });

  document.addEventListener('chat:listen', (event) => {
    clearInterval(voiceTimer);
    if (!event.detail.on) { return; }
    if (isMicBlocked) { send('chat:heard', { blocked: true }); return; }
    if (voiceStep === 0) { send('chat:heard', { text: SPOKEN.slice(0, voiceLimit) }); return; }
    let length = 0;
    voiceTimer = setInterval(() => {
      length += 1;
      send('chat:heard', { text: SPOKEN.slice(0, length) });
      if (length >= SPOKEN.length) { clearInterval(voiceTimer); }
    }, voiceStep);
  });

  /* ---- ?chat=狀態：照真的操作按一遍，chat.js 不必為預覽多寫程式 ---- */
  if (!state) { return; }
  try {
    sessionStorage.removeItem('synctek-chat');
    if (state === 'greet') { sessionStorage.removeItem('synctek-chat-hi'); } else { sessionStorage.setItem('synctek-chat-hi', '1'); }
  } catch (error) { /* 存不了也能看 */ }

  document.addEventListener('layout:loaded', () => {
    const press = (name) => document.querySelector(`[data-chat-${name}]`).click();
    const say = (text) => {
      document.querySelector('[data-chat-input]').value = text;
      document.querySelector('[data-chat-form]').requestSubmit();
    };
    const steps = {
      start() {},
      waiting() { delay = null; say('有做過幼兒園招生系統嗎？'); },
      talk() { say('你們有做過實驗教育的申請系統嗎？'); },
      voice() { say('系統打不開，怎麼辦？'); voiceLimit = 14; press('voice-start'); },
      'voice-text'() { say('系統打不開，怎麼辦？'); press('voice-start'); press('voice-done'); },
      mic() { isMicBlocked = true; press('voice-start'); },
      repair() { say('系統打不開，怎麼辦？'); say(SPOKEN); },
      unknown() { say('可以幫我寫招標文件嗎？'); },
      error() { isOffline = true; say('想做一個新系統，要怎麼開始？'); },
      new() { delay = 600; say('有做過幼兒園招生系統嗎？'); press('close'); },
    };
    if (!Object.hasOwn(steps, state) || !document.querySelector('[data-chat]')) { return; }
    delay = 0;
    voiceStep = 0;
    press('toggle');
    steps[state]();
    /* 看完預設畫面後可以繼續操作：恢復正常速度 */
    if (state !== 'waiting') { delay = 1300; }
    voiceStep = 130;
    voiceLimit = SPOKEN.length;
    isOffline = false;                    /* 「再送一次」會成功 */
  });
})();
