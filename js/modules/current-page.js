/* 標示目前所在單元（全站）
   <body data-page="news"> 對到選單裡 data-nav="news" 的連結，加上 is-current 與 aria-current="page"。
   值：cases、about、news、join、repair、contact、sitemap、privacy。內頁填所屬單元，例如消息內頁填 news。 */
(function () {
  document.addEventListener('layout:loaded', () => {
    const page = document.body.dataset.page;
    if (!page) { return; }
    document.querySelectorAll(`[data-nav="${CSS.escape(page)}"]`).forEach((link) => {
      link.classList.add('is-current');
      link.setAttribute('aria-current', 'page');
    });
  });
})();
