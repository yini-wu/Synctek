/* 還沒有網址的連結（全站）
   <a href="#">：點了不跳回頂端、不另開空白分頁。換成真的網址後就不受影響。 */
(function () {
  document.addEventListener('click', (event) => {
    if (event.target.closest('a[href="#"]')) { event.preventDefault(); }
  });
})();
