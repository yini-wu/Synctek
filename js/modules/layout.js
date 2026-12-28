/* 共用區塊載入（全站）
   把 <div data-layout="layout/xxx.html"></div> 換成該檔案 <body> 裡的內容，全部完成後在 document 派發 layout:loaded。
   頁面沒有插槽時（例如後端已直接輸出頁首、頁尾）也會派發，其他功能照常運作。 */
(async function () {
  const slots = [...document.querySelectorAll('[data-layout]')];

  await Promise.all(slots.map(async (slot) => {
    const url = slot.dataset.layout;
    try {
      const response = await fetch(url);
      if (!response.ok) { throw new Error(String(response.status)); }
      const file = new DOMParser().parseFromString(await response.text(), 'text/html');
      slot.replaceWith(...file.body.childNodes);
    } catch (error) {
      console.error(`共用區塊載入失敗：${url}（要用 Live Server 或正式主機開啟，不能直接點開檔案）`, error);
    }
  }));

  document.dispatchEvent(new CustomEvent('layout:loaded'));
})();
