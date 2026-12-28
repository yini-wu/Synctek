/* 預覽用：讓後台 AI 對話三頁在沒有後端時也像真的一樣。串接時整個檔案移除，連同 admin.js 那行 import。
   改過的內容記在 sessionStorage「synctek-demo-answers」：補好答案回列表，題目會移到「已補答案」，頁籤與每一頁選單的件數跟著變。關掉分頁就回到原本。
   全部是示範內容，不是公司正式的說法。「今天」固定當成 2026-12-21，期間的篩選才看得到東西。
   chat.html：?tab=answered 已補答案、log 對話紀錄；q、skip、result、days、page 是搜尋條件；
     ?state=empty 查無資料、none 待補的都補完了。
   chat-answer.html：?q=題目編號、?fix=對話編號-第幾句。?state= 固定從原本的示範資料開始：
     fix 修正回答、edit 編輯答案、skipped 已標成不用補、error 漏填、saved 已儲存、failed 儲存失敗、timeout 登入逾時、delete 刪除確認。
     failed、timeout 只發生一次，再按一次就會成功。
   chat-detail.html：?id=對話編號。?state=repair 帶去報修、answered 有回答、delete 刪除確認。
   要排在 edit-form.js、skip-answer.js 之前。 */
(function () {
  const KEY = 'synctek-demo-answers';
  const TODAY = '2026-12-21';
  const KEEP = 90;
  const PER = 10;
  const RESULTS = [['is-wait', '答不出來'], ['is-progress', '帶去報修'], ['is-done', '有回答']];
  const UNKNOWN = '這題我在網站上找不到答案，不想隨便回答您。可以直接問我們的同事。';
  const MOVED = '了解，這個情況請同事處理比較快。已經先幫您整理好，請到線上報修確認後送出。';

  /* lines：[客戶問的, AI 回的, 1 是答不出來]，每一句隔一分鐘 */
  const TALKS = [
    { id: 1, day: '2026-12-21', time: '10:42', from: '首頁', result: 0, click: '聯絡我們', lines: [
      ['想把紙本的午餐補助申請改成線上，大概要多少錢？', '費用要看功能和規模，網站上沒有寫價格，我不想隨便回答您。可以填聯絡表單，請同事跟您討論。', 1],
      ['那要多久才能上線？', '會經過需求訪談、規劃提案、設計開發、測試與檢測、上線與維運五個步驟。實際時間要看需求，網站上沒有寫，這題也請同事回答您比較準。', 1],
      ['好，要準備什麼資料給你們嗎？', '第一步是需求訪談，我們會先了解您現在的業務怎麼進行。可以在聯絡表單附上目前使用的申請表。']] },
    { id: 2, day: '2026-12-21', time: '09:15', from: '首頁', result: 1, click: '線上報修', lines: [
      ['招生 e 點通登入之後，畫面一直空白', '我來幫您整理報修內容。換一個瀏覽器也一樣嗎？'],
      ['Chrome 和 Edge 都一樣', MOVED]] },
    { id: 3, day: '2026-12-20', time: '16:30', from: '成功案例', result: 2, click: '成功案例', lines: [
      ['有做過幼兒園招生系統嗎？', '有。臺北市、新北市、臺中市、臺南市、新竹市都有我們做的幼兒園招生系統。'],
      ['家長可以線上登記嗎？', '可以。例如臺北市的招生 e 點通，家長可以線上登記，結果也會即時揭示。'],
      ['其他案例在哪裡看？', '請到成功案例，選「招生與入學」就會列出來。'],
      ['好，謝謝', '不客氣，還有問題可以再問我。']] },
    { id: 4, day: '2026-12-19', time: '14:08', from: '關於辛太', result: 0, lines: [
      ['系統可以跟縣市的單一登入串接嗎？', UNKNOWN, 1],
      ['那電話是幾號？', '電話是 (02)2748-7499，服務時間是週一至週五早上 9:00～下午 6:30，中午 12:00～13:30 及國定假日休息。']] },
    { id: 5, day: '2026-12-18', time: '15:22', from: '首頁', result: 2, click: '聯絡我們', lines: [
      ['想做一個新系統，要怎麼開始？', '會分成五個步驟：需求訪談、規劃提案、設計開發、測試與檢測、上線與維運。第一步先聊聊您現在的業務怎麼進行。'],
      ['要去哪裡填資料？', '請填寫聯絡我們的表單，我們三個工作天內回覆。'],
      ['可以附檔案嗎？', '可以，最多 3 個檔案，每個 10 MB 以內。']] },
    { id: 6, day: '2026-12-18', time: '11:37', from: '最新消息', result: 1, click: '線上報修', lines: [
      ['匯出名冊的時候一直出現錯誤', '我來幫您整理報修內容。是哪一個系統？畫面上看到什麼？'],
      ['教師聯合甄選，寫匯出失敗', '是全部匯不出來，還是只有某一份名冊？'],
      ['全部都不行', MOVED]] },
    { id: 7, day: '2026-12-17', time: '17:05', from: '成功案例', result: 2, lines: [
      ['你們有做過實驗教育的申請系統嗎？', '有，臺北市、宜蘭、桃園、臺南的非學校型態實驗教育系統都是我們做的。'],
      ['臺北市的有介紹嗎？', '有，請到成功案例，選「申請、審議與補助」。']] },
    { id: 8, day: '2026-12-17', time: '09:36', from: '首頁', result: 0, click: '聯絡我們', lines: [['可以先看你們的系統長什麼樣子嗎？', UNKNOWN, 1]] },
    { id: 9, day: '2026-12-16', time: '10:51', from: '首頁', result: 0, lines: [['得標之後多久可以上線？', '實際時間要看需求，網站上沒有寫，這題請同事回答您比較準。', 1]] },
    { id: 10, day: '2026-12-15', time: '13:44', from: '聯絡我們', result: 2, lines: [['電話打不通，服務時間是幾點到幾點？', '服務時間是週一至週五早上 9:00～下午 6:30，中午 12:00～13:30 及國定假日休息。']] },
    { id: 11, day: '2026-12-15', time: '11:02', from: '成功案例', result: 0, lines: [['有沒有展示帳號可以試用？', UNKNOWN, 1]] },
    { id: 12, day: '2026-12-14', time: '10:20', from: '成功案例', result: 0, click: '聯絡我們', lines: [['鑑定的系統大概多少錢可以做？', '費用要看功能和規模，網站上沒有寫價格，我不想隨便回答您。', 1]] },
    { id: 13, day: '2026-12-12', time: '09:28', from: '加入我們', result: 0, lines: [
      ['前端工程師可以遠端上班嗎？', UNKNOWN, 1],
      ['履歷要寄到哪裡？', '請到加入我們，按職缺裡的應徵按鈕，寄到 conrad@mail.ecampus.com.tw。']] },
    { id: 14, day: '2026-12-10', time: '14:16', from: '首頁', result: 0, lines: [['可以幫我寫招標文件嗎？', UNKNOWN, 1]] },
    { id: 15, day: '2026-12-10', time: '09:50', from: '首頁', result: 0, click: '聯絡我們', lines: [['舊系統裡的資料，可以搬到新系統嗎？', UNKNOWN, 1]] },
    { id: 16, day: '2026-12-09', time: '16:12', from: '成功案例', result: 2, click: '聯絡我們', lines: [
      ['資優鑑定的系統有哪些功能？', '每個縣市的流程不太一樣，常見的有線上報名、審查和結果查詢。'],
      ['有哪些縣市在用？', '臺北市、基隆市都有我們做的鑑定系統。'],
      ['身障鑑定也有嗎？', '有，新北市的身障鑑定安置系統是我們做的。'],
      ['案例在哪裡看？', '請到成功案例，選「鑑定與安置」。'],
      ['想找人聊聊', '請填寫聯絡我們的表單，我們三個工作天內回覆。']] },
    { id: 17, day: '2026-12-08', time: '15:47', from: '首頁', result: 0, lines: [
      ['有沒有報價單可以參考？', '費用要看功能和規模，網站上沒有報價單，我不想隨便回答您。', 1],
      ['那要怎麼聯絡？', '請填寫聯絡我們，或撥打 (02)2748-7499。']] },
    { id: 18, day: '2026-12-03', time: '15:25', from: '線上報修', result: 0, lines: [['報修完要在哪裡查處理到哪了？', UNKNOWN, 1]] },
    { id: 19, day: '2026-12-03', time: '10:06', from: '線上報修', result: 1, click: '線上報修', lines: [
      ['上傳附件失敗，檔案沒有很大', '我來幫您整理報修內容。是哪一個系統？檔案是什麼格式？'],
      ['校舍履歷系統，JPG 檔', MOVED]] },
    { id: 20, day: '2026-11-24', time: '14:33', from: '關於辛太', result: 2, lines: [['你們有 ISO 27001 嗎？', '有。我們 2021 年首次通過 ISO/IEC 27001，2025 年換成 2022 年版。']] },
    { id: 21, day: '2026-11-10', time: '11:20', from: '最新消息', result: 2, lines: [
      ['歲末維護的時候可以報名嗎？', '維護時間內系統會暫停服務，請看最新消息的維護公告，避開那段時間。'],
      ['好，我再看公告', '不客氣，還有問題可以再問我。']] }
  ];

  /* status：todo 待補、skip 不用補、done 已補。refs 是「對話編號-第幾句」；count 被問次數、kinds 幾種問法。
     fixed 是從「修正回答」來的，刪除後不會回到待補 */
  const QUESTIONS = [
    { id: 1, status: 'todo', ask: '做一個系統大概要多少錢？', count: 3, kinds: 3, day: '2026-12-21', from: '首頁', refs: ['1-1', '12-1', '17-1'] },
    { id: 2, status: 'todo', ask: '多久可以上線？', count: 2, kinds: 2, day: '2026-12-21', from: '首頁', refs: ['1-2', '9-1'] },
    { id: 3, status: 'todo', ask: '系統可以跟縣市的單一登入串接嗎？', count: 1, kinds: 1, day: '2026-12-19', from: '關於辛太', refs: ['4-1'] },
    { id: 4, status: 'todo', ask: '前端工程師可以遠端上班嗎？', count: 1, kinds: 1, day: '2026-12-12', from: '加入我們', refs: ['13-1'] },
    { id: 5, status: 'skip', ask: '可以幫我寫招標文件嗎？', count: 1, kinds: 1, day: '2026-12-10', from: '首頁', refs: ['14-1'] },
    { id: 6, status: 'done', ask: '可以先看系統展示嗎？', count: 2, kinds: 2, day: '2026-12-17', from: '首頁', refs: ['8-1', '11-1'],
      answer: '可以。請填寫聯絡我們，寫下想看的系統和方便的時間，同事會再跟您約。', link: 'contact', by: '林怡君', saved: '2026-12-18' },
    { id: 7, status: 'done', ask: '舊系統的資料可以搬過來嗎？', count: 1, kinds: 1, day: '2026-12-10', from: '首頁', refs: ['15-1'],
      answer: '要先看舊資料的格式才能確定。需求訪談時可以帶匯出的檔案，我們會一起評估。', link: '', by: '陳志明', saved: '2026-12-11' },
    { id: 8, status: 'done', ask: '報修之後要去哪裡看進度？', count: 1, kinds: 1, day: '2026-12-03', from: '線上報修', refs: ['18-1'],
      answer: '目前網站上沒有查詢進度的頁面。想知道進度，請打 (02)2748-7499，並告訴我們報修編號。', link: '', by: '林怡君', saved: '2026-12-04' }
  ];

  const query = new URLSearchParams(location.search);
  const state = query.get('state') || '';
  const START = () => ({ questions: structuredClone(QUESTIONS), deleted: [] });

  function read() {
    try { return JSON.parse(sessionStorage.getItem(KEY)) || START(); } catch (error) { return START(); }
  }
  function write(store) {
    try { sessionStorage.setItem(KEY, JSON.stringify(store)); } catch (error) { /* 不能存就只看這一頁 */ }
  }
  const talksOf = (store) => TALKS.filter((talk) => !store.deleted.includes(talk.id));
  const timeOf = (talk, index) => {
    const [hour, minute] = talk.time.split(':').map(Number);
    const total = hour * 60 + minute + index;
    return [Math.floor(total / 60), total % 60].map((number) => String(number).padStart(2, '0')).join(':');
  };
  /* '1-3' → 那一句；對話已經刪除就沒有 */
  function lineOf(store, ref) {
    const [id, number] = ref.split('-').map(Number);
    const talk = talksOf(store).find((item) => item.id === id);
    const line = talk && talk.lines[number - 1];
    return line ? { talk, ask: line[0], reply: line[1], time: `${talk.day} ${timeOf(talk, number - 1)}` } : null;
  }
  function addDays(day, count) { return new Date(Date.parse(`${day}T00:00:00Z`) + count * 864e5).toISOString().slice(0, 10); }
  function setTime(node, day, time) {
    node.dateTime = time ? `${day}T${time}` : day;
  }
  function setText(node, text) {
    node.textContent = text;
    if ('text' in node.dataset) { node.dataset.text = text; }
  }

  /* ---- 選單上的件數：每一頁都有 ---- */
  document.addEventListener('layout:loaded', () => {
    const count = state === 'none' ? 0 : read().questions.filter((item) => item.status === 'todo').length;
    document.querySelectorAll('[data-answer-number]').forEach((node) => { node.textContent = count; });
    document.querySelectorAll('[data-answer-count]').forEach((node) => { node.hidden = count === 0; });
  });

  /* ---- 列表 ---- */
  const panel = document.querySelector('[data-demo-chat-list]');
  if (panel) { startList(); }

  function startList() {
    function apply() {
      const now = new URLSearchParams(location.search);
      const get = (key) => (now.get(key) || '').trim();
      const tab = ['answered', 'log'].includes(get('tab')) ? get('tab') : '';
      const store = read();
      const todo = get('state') === 'none' ? [] : store.questions.filter((item) => item.status === 'todo');
      const done = store.questions.filter((item) => item.status === 'done');
      const talks = talksOf(store);

      /* 頁籤件數是總數，不跟著搜尋變 */
      Object.entries({ '': todo, answered: done, log: talks }).forEach(([value, list]) => {
        document.querySelector(`[role="tab"][data-tab="${value}"] [data-tab-count]`).textContent = list.length;
      });

      /* 換成目前頁籤的篩選列、表格、分頁 */
      const template = panel.querySelector(`template[data-demo-tab="${tab}"]`);
      if (template) { panel.replaceChildren(template.content.cloneNode(true)); }

      const form = panel.querySelector('.filterRow');
      const isEmpty = get('state') === 'empty';
      ['q', 'skip', 'result', 'days'].forEach((key) => { if (form.elements[key]) { form.elements[key].value = get(key); } });
      if (isEmpty) { form.elements.q.value = '沒有這個字'; }
      const word = get('q').toLowerCase();
      const has = (text) => text.toLowerCase().includes(word);

      const lists = {
        '': () => (get('skip') ? store.questions.filter((item) => item.status === 'skip') : todo)
          .filter((item) => has(item.ask)).sort((a, b) => b.count - a.count || b.day.localeCompare(a.day)),
        answered: () => done.filter((item) => has(item.ask + item.answer)).sort((a, b) => b.saved.localeCompare(a.saved)),
        log: () => talks.filter((talk) => talk.lines.some((line) => has(line[0]))
          && (!get('result') || talk.result === Number(get('result')))
          && (!get('days') || talk.day > addDays(TODAY, -Number(get('days')))))
      };
      const list = isEmpty ? [] : lists[tab]();
      const pages = Math.max(1, Math.ceil(list.length / PER));
      const page = Math.min(pages, Math.max(1, parseInt(get('page'), 10) || 1));
      const shown = list.slice((page - 1) * PER, page * PER);

      const table = panel.querySelector('table');
      const sample = table.tBodies[0].rows[0];
      const fill = {
        ''(row, set, item) {
          set('.tableRows-title b', item.ask);
          set('.tableRows-title .tableRows-sub', item.kinds > 1 ? `有 ${item.kinds} 種問法` : '只有 1 種問法');
          set('.tableRows-note b', item.count);
          set('[data-demo-day]', item.day);
          set('.tableRows-time .tableRows-sub', item.from);
          setTime(row.querySelector('time'), item.day);
          return [`chat-answer.html?q=${item.id}`, `補答案：${item.ask}`];
        },
        answered(row, set, item) {
          set('.tableRows-title b', item.ask);
          set('.tableRows-answer', item.answer);
          set('.tableRows-note', item.by);
          set('time', item.saved);
          setTime(row.querySelector('time'), item.saved);
          return [`chat-answer.html?q=${item.id}`, `編輯答案：${item.ask}`];
        },
        log(row, set, talk) {
          set('[data-demo-day]', talk.day);
          set('.tableRows-time .tableRows-sub', talk.time);
          setTime(row.querySelector('.tableRows-time time'), talk.day, talk.time);
          set('.tableRows-title b', talk.lines[0][0]);
          set('.tableRows-title .tableRows-sub', `問了 ${talk.lines.length} 句`);
          set('.tableRows-text', talk.from);
          const mark = row.querySelector('.statusMark');
          [mark.className, mark.textContent] = [`statusMark ${RESULTS[talk.result][0]}`, RESULTS[talk.result][1]];
          const end = addDays(talk.day, KEEP);
          set('.tableRows-note time', end);
          setTime(row.querySelector('.tableRows-note time'), end);
          return [`chat-detail.html?id=${talk.id}`, `查看對話：${talk.lines[0][0]}`];
        }
      }[tab];
      table.tBodies[0].replaceChildren(...shown.map((item) => {
        const row = sample.cloneNode(true);
        const [href, label] = fill(row, (part, text) => { row.querySelector(part).textContent = text; }, item);
        const link = row.querySelector('.tableRows-action a');
        link.href = href;
        link.setAttribute('aria-label', label);
        return row;
      }));
      table.hidden = !list.length;

      /* 沒有資料：真的都沒有時，不放「清除條件」 */
      const box = panel.querySelector('.boxEmpty');
      const isFiltered = isEmpty || ['q', 'skip', 'result', 'days'].some(get);
      box.hidden = list.length > 0;
      box.querySelector('p').textContent = isFiltered ? box.dataset.demoNone : box.dataset.demoClear;
      box.querySelector('a').hidden = !isFiltered;

      const info = panel.querySelector('.pageNumbers p');
      const total = list.length;
      info.textContent = {
        '': !total ? '共 0 題' : get('skip') ? `共 ${total} 題。AI 還是會請客戶聯絡我們，但不會再列進待補` : `共 ${total} 題，被問最多次的排最前面`,
        answered: total ? `共 ${total} 題，最近修改的排最前面` : '共 0 題',
        log: total ? `第 ${(page - 1) * PER + 1}–${(page - 1) * PER + shown.length} 則，共 ${total} 則。對話保存 ${KEEP} 天，到期自動刪除` : '共 0 則'
      }[tab];
      showPages(panel.querySelector('.pageNumbers nav'), page, pages, now);
    }

    function showPages(nav, page, pages, now) {
      nav.hidden = pages === 1;
      const item = (label, target, name) => {
        const li = document.createElement('li');
        const node = document.createElement(target ? 'a' : 'span');
        node.textContent = label;
        if (target) {
          const next = new URLSearchParams(now);
          if (target > 1) { next.set('page', target); } else { next.delete('page'); }
          node.href = location.pathname + (String(next) ? `?${next}` : '');
        }
        if (name) { node.setAttribute('aria-label', name); }
        if (name && target === page) { node.setAttribute('aria-current', 'page'); }
        li.append(node);
        return li;
      };
      nav.querySelector('ul').replaceChildren(
        item('上一頁', page > 1 ? page - 1 : 0),
        ...Array.from({ length: pages }, (_, index) => item(String(index + 1), index + 1, `第 ${index + 1} 頁`)),
        item('下一頁', page < pages ? page + 1 : 0)
      );
    }

    document.addEventListener('panel:loaded', apply);
    apply();
  }

  /* ---- 對話詳細 ---- */
  const talkList = document.querySelector('[data-demo-talk]');
  if (talkList) { startDetail(); }

  function startDetail() {
    const store = read();
    const wanted = { repair: 2, answered: 3, delete: 1 }[state] || Number(query.get('id')) || 1;
    const talk = (state ? TALKS : talksOf(store)).find((item) => item.id === wanted);
    if (!talk) { location.replace('chat.html?tab=log'); return; }
    const [mark, name] = RESULTS[talk.result];

    const title = document.querySelector('.titleBar-title');
    const heading = `${talk.day} ${talk.time} 的對話`;
    document.title = document.title.replace(title.textContent, heading);
    title.textContent = heading;
    const current = document.querySelector('.titleBar .statusMark');
    current.className = `statusMark ${mark}`;
    current.textContent = name;

    const customer = talkList.querySelector('.chatMessage.is-me');
    const robot = talkList.querySelector('.chatMessage:not(.is-me)');
    talkList.replaceChildren(...talk.lines.flatMap(([ask, reply, isUnknown], index) => {
      const ref = `${talk.id}-${index + 1}`;
      const time = timeOf(talk, index);
      const pair = [customer.cloneNode(true), robot.cloneNode(true)];
      pair.forEach((node, side) => {
        node.querySelector('time').textContent = time;
        setTime(node.querySelector('time'), talk.day, time);
        node.querySelector('.chatBubble').textContent = side ? reply : ask;
      });
      if (!isUnknown) { pair[1].querySelector('.statusMark').remove(); }
      /* 補過、修正過的那一句改成編輯答案 */
      const question = store.questions.find((item) => item.refs.includes(ref));
      const label = question && question.status === 'done' ? '編輯答案' : isUnknown ? '補答案' : '修正回答';
      const link = pair[1].querySelector('.btnText');
      link.textContent = label;
      link.href = question ? `chat-answer.html?q=${question.id}` : `chat-answer.html?fix=${ref}`;
      link.setAttribute('aria-label', `${label}：${ask}`);
      return pair;
    }));

    const unknown = talk.lines.filter((line) => line[2]).length;
    const set = (key, text) => { document.querySelector(`[data-demo-info="${key}"]`).textContent = text; };
    set('from', talk.from);
    set('count', `${talk.lines.length} 句${unknown ? `，${unknown} 句答不出來` : ''}`);
    set('delete', addDays(talk.day, KEEP));
    if (talk.click) { set('click', talk.click); } else { document.querySelector('[data-demo-info="click"]').parentElement.remove(); }

    document.querySelector('[data-confirm-box] form').addEventListener('submit', (event) => {
      event.preventDefault();
      const next = read();
      write({ ...next, deleted: [...next.deleted, talk.id] });
      location.href = 'chat.html?tab=log';
    });
    if (state === 'delete') { document.addEventListener('layout:loaded', () => document.querySelector('[data-confirm-open]').click()); }
  }

  /* ---- 補答案、修正回答、編輯答案 ---- */
  const form = document.querySelector('[data-demo-answer]');
  if (form) { startAnswer(); }

  function startAnswer() {
    const store = state ? START() : read();
    const { ask, answer, link, by } = form.elements;
    const byId = (id) => store.questions.find((item) => item.id === id);
    const fixRef = state === 'fix' ? '1-3' : state ? '' : query.get('fix') || '';
    const id = { edit: 6, delete: 6, skipped: 5 }[state] || (state ? 1 : Number(query.get('q')));
    /* 不帶參數時打開排在最前面的待補題目 */
    const firstTodo = () => store.questions.filter((item) => item.status === 'todo').sort((a, b) => b.count - a.count || b.day.localeCompare(a.day))[0];
    let current = fixRef ? store.questions.find((item) => item.refs.includes(fixRef)) : byId(id) || firstTodo() || store.questions[0];
    const isFix = !current;
    const line = isFix && lineOf(store, fixRef);
    if (isFix && !line) { location.replace('chat.html?tab=log'); return; }
    if (isFix) {
      const text = fixRef === '1-3' ? '要準備什麼資料給你們？' : line.ask;
      current = { id: 0, status: 'todo', ask: text, count: 1, kinds: 1, day: line.talk.day, from: line.talk.from, refs: [fixRef], fixed: true };
    }
    const isEdit = current.status === 'done';

    /* 標題、返回連結 */
    const [title, back, href, panelTitle] = isFix ? ['修正回答', '回這則對話', `chat-detail.html?id=${line.talk.id}`, '寫下正確的答案']
      : isEdit ? ['編輯答案', '回已補答案', 'chat.html?tab=answered', '修改答案']
        : ['補答案', '回待補答案', 'chat.html', '寫下答案'];
    const heading = document.querySelector('[data-edit-title]');
    document.title = document.title.replace(heading.textContent, title);
    heading.textContent = title;
    const backLink = document.querySelector('.linkBack');
    backLink.textContent = back;
    backLink.href = href;
    document.getElementById('answer-h').textContent = panelTitle;

    /* 客戶怎麼問：對話刪除後原句也不在了，全部刪完就寫一句 */
    const lines = current.refs.map((ref) => lineOf(store, ref)).filter(Boolean);
    const list = document.querySelector('[data-demo-asks]');
    const sample = list.firstElementChild;
    list.replaceChildren(...lines.map((item) => {
      const row = sample.cloneNode(true);
      row.querySelector('[data-demo-ask]').textContent = item.ask;
      const time = row.querySelector('time');
      time.textContent = item.time;
      setTime(time, ...item.time.split(' '));
      const view = row.querySelector('a');
      view.href = `chat-detail.html?id=${item.talk.id}`;
      view.setAttribute('aria-label', `查看對話：${item.ask}`);
      return row;
    }));
    list.hidden = !lines.length;
    document.querySelector('[data-demo-gone]').hidden = lines.length > 0;
    const reply = document.querySelector('[data-demo-reply]');
    reply.hidden = !lines.length;
    if (lines.length) { reply.querySelector('.chatBubble').textContent = lines[0].reply; }
    if (isEdit) {
      const replyTitle = reply.querySelector('[data-edit-next]');
      replyTitle.textContent = replyTitle.dataset.editNext;
    }

    ask.value = current.ask;
    answer.value = current.answer || '';
    link.value = current.link || '';
    by.value = current.by || '';
    form.dataset.editStatus = isEdit ? '0' : '';
    document.querySelectorAll('[data-edit-first]').forEach((block) => { block.hidden = isFix || isEdit; });
    document.querySelectorAll('[data-edit-delete]').forEach((block) => { block.hidden = !isEdit; });
    document.querySelector('[data-demo-back-note]').hidden = Boolean(current.fixed);

    const skipForm = document.querySelector('[data-skip-form]');
    if (current.status === 'skip') {
      skipForm.elements.skip.value = '0';
      document.querySelectorAll('[data-on][data-off]').forEach((node) => { node.textContent = node.dataset.on; });
    }

    /* ---- 儲存 ---- */
    let trouble = { failed: { failed: true }, timeout: { expired: true } }[state];

    function save(changes) {
      const next = read();
      if (!current.id) { current.id = Math.max(...next.questions.map((item) => item.id)) + 1; }
      current = { ...current, ...changes };
      const index = next.questions.findIndex((item) => item.id === current.id);
      if (index < 0) { next.questions.push(current); } else { next.questions[index] = current; }
      write(next);
    }
    function today() {
      const now = new Date();
      return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((number) => String(number).padStart(2, '0')).join('-');
    }

    document.addEventListener('form:submit', (event) => {
      const { form: target, data } = event.detail;
      if (target !== form && target !== skipForm) { return; }
      setTimeout(() => {
        let result = trouble;
        trouble = null;
        if (!result && target === skipForm) {
          save({ status: data.get('skip') === '1' ? 'skip' : 'todo' });
          result = { saved: {} };
        }
        if (!result) {
          const text = (key) => data.get(key).trim();
          save({ status: 'done', ask: text('ask'), answer: text('answer'), link: data.get('link'), by: text('by'), saved: today() });
          result = { saved: { status: '0', message: '已儲存，AI 會開始用這個答案', url: `${location.pathname}?q=${current.id}` } };
        }
        document.dispatchEvent(new CustomEvent('form:result', { detail: { form: target, ...result } }));
      }, 500);
    });

    /* 刪除答案：原本待補的回到待補，修正回答的直接移除 */
    document.querySelector('[data-confirm-box] form').addEventListener('submit', (event) => {
      event.preventDefault();
      if (current.fixed) {
        const next = read();
        write({ ...next, questions: next.questions.filter((item) => item.id !== current.id) });
      } else {
        save({ status: 'todo', answer: '', link: '', by: '', saved: '' });
      }
      location.href = 'chat.html?tab=answered';
    });

    /* ---- 一打開就要操作的狀態：等其他功能都準備好 ---- */
    document.addEventListener('layout:loaded', () => {
      if (state === 'delete') { document.querySelector('[data-confirm-open]').click(); }
      if (state === 'error') { ask.value = ''; form.requestSubmit(); }
      if (['saved', 'failed', 'timeout'].includes(state)) {
        answer.value = '費用要看功能和規模。請填寫聯絡我們，寫下想做的系統，同事會跟您討論後提供報價。';
        link.value = 'contact';
        by.value = '林怡君';
        form.requestSubmit();
      }
    });
  }
})();
