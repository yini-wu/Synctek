/* 表單的示範回應（線上報修、聯絡我們）。正式串接時整個檔案換掉，事件格式寫在 form-check.js 開頭。
   驗證碼的產生、語音與檢查都要在後端做，這裡只是讓畫面可以操作。
   給設計確認用：網址加 ?form=狀態 直接看該狀態：
   error 漏填、file 檔案過大、chat 從聊天帶入、failed 送不出去、done 送出完成
   要排在 form-carry.js 前面，?form=chat 才來得及先放好內容。 */
(function () {
  const form = document.querySelector('[data-form]');
  if (!form) { return; }

  const SYSTEM = '臺北市公立及非營利幼兒園招生 e 點通';
  const SAMPLE = {
    repair: { sys: SYSTEM, kind: '送出或上傳失敗', desc: '今天上午 10 點登入後，按「匯出名冊」出現錯誤訊息，換瀏覽器也一樣。', org: '示範國小教務處' },
    contact: { kind: '開發新系統', desc: '目前用紙本收件，想改成線上報名、審查和公告結果，每年大約 500 件。', when: '明年 3 月報名開始前', org: '示範市政府教育局' },
  }[form.dataset.form];
  const PERSON = { who: '王小明', tel: '(02)0000-0000', ext: '123', mail: 'demo@example.com' };
  const CARRY = {
    repair: { sys: SYSTEM, kind: '畫面錯誤或打不開', desc: '招生 e 點通登入之後，畫面一直空白' },
    contact: { desc: '可以幫我寫招標文件嗎？' },
  }[form.dataset.form];

  const FILES = {
    repair: [['登入畫面.png', 'image/png'], ['錯誤訊息.png', 'image/png']],
    contact: [['需求說明書.pdf', 'application/pdf'], ['招標文件.pdf', 'application/pdf']],
  }[form.dataset.form];

  const state = new URLSearchParams(location.search).get('form');
  let delay = 500;
  let isFailing = false;
  let code = '';

  /* ---- 驗證碼 ---- */
  function draw() {
    code = Array.from({ length: 5 }, () => Math.floor(Math.random() * 10)).join('');
    const digits = [...code].map((digit, index) => {
      const x = 28 + index * 30;
      const y = 39 + [2, -4, 3, -2, 4][index];
      const turn = [-12, 8, -6, 14, -9][(index + Number(code[0])) % 5];
      return `<text x="${x}" y="${y}" transform="rotate(${turn} ${x} ${y - 11})">${digit}</text>`;
    }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="176" height="56" viewBox="0 0 176 56"><path d="M-4 40C30 8 58 60 96 26S150 8 182 34M-4 16C40 44 76 2 118 34S160 48 182 14" fill="none" stroke="#5CB6DC" stroke-width="1.6"/><g font-family="Arial,sans-serif" font-size="32" font-weight="800" fill="#0D325C" text-anchor="middle">${digits}</g></svg>`;
    form.querySelector('[data-captcha-image]').src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  function say() {
    if (!window.speechSynthesis) { return; }
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance([...code].join('，'));
    speech.lang = 'zh-TW';
    speech.rate = .7;
    speechSynthesis.speak(speech);
  }

  document.addEventListener('form:captcha', (event) => { if (event.detail.action === 'say') { say(); } else { draw(); } });

  /* ---- 送出 ---- */
  function result() {
    if (isFailing) { isFailing = false; return { failed: true }; }
    if (form.elements.code.value !== code) { return { errors: { code: '驗證碼不對，請再看一次圖片，或換一張' } }; }
    const day = new Date();
    const pad = (number) => String(number).padStart(2, '0');
    return { number: `R${day.getFullYear()}${pad(day.getMonth() + 1)}${pad(day.getDate())}-001` };
  }

  document.addEventListener('form:submit', () => {
    const reply = () => document.dispatchEvent(new CustomEvent('form:result', { detail: { form, ...result() } }));
    if (delay) { setTimeout(reply, delay); } else { reply(); }
  });

  draw();

  /* ---- ?form=狀態：照真的操作按一遍 ---- */
  if (state === 'chat') {
    try { sessionStorage.setItem(form.dataset.carry, JSON.stringify(CARRY)); } catch (error) { /* 存不了就看不到這個狀態 */ }
  }

  document.addEventListener('layout:loaded', () => {
    function fillAll() {
      Object.entries({ ...SAMPLE, ...PERSON, code }).forEach(([name, value]) => { form.elements[name].value = value; });
      form.requestSubmit();
    }
    const steps = {
      error() { form.requestSubmit(); },
      file() {
        const input = form.querySelector('input[type="file"]');
        const limit = Number(input.closest('[data-drop]').dataset.maxMb);
        const files = new DataTransfer();
        FILES.forEach(([name, type], index) => {               /* 第二個故意超過上限 */
          files.items.add(new File([new Uint8Array(index ? (limit + 1) * 1048576 : 420 * 1024)], name, { type }));
        });
        input.files = files.files;
        input.dispatchEvent(new Event('change'));
        input.closest('[data-drop]').scrollIntoView({ block: 'center' });
      },
      failed() { isFailing = true; fillAll(); form.querySelector('[type="submit"]').scrollIntoView({ block: 'center' }); },
      done() { fillAll(); },
    };
    if (!state || !Object.hasOwn(steps, state)) { return; }
    delay = 0;
    steps[state]();
    delay = 500;
  });
})();
