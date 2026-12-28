/* 加入我們：預覽不同的職缺數，正式串接時整個檔案移除（連同 all.js 那行 import）。
   網址加 ?job=0、1、2、3。1 個職缺用中間的空位，2 個用左右兩個，其餘空位加 is-taken 變成一般娃娃。
   ?job=0 的畫面寫在 join.html 的 <template data-job-none>，後端沒有職缺時輸出裡面的內容。
   要排在 fold.js、job-seat.js 前面。 */
(function () {
  const list = document.querySelector('[data-job-list]');
  const value = new URLSearchParams(location.search).get('job');
  if (!list || !['0', '1', '2'].includes(value)) { return; }

  if (value === '0') {
    document.querySelectorAll('template[data-job-none]').forEach((template) => {
      document.querySelector(`[data-job-open="${template.dataset.jobNone}"]`).replaceWith(template.content.cloneNode(true));
    });
    return;
  }

  const count = Number(value);
  document.querySelector('[data-job-count]').textContent = ['', '一', '兩'][count];
  const jobs = [...list.children].slice(0, count).map((row) => {
    const button = row.querySelector('[data-fold]');
    return { id: button.getAttribute('aria-controls'), name: button.querySelector('.accordionRow-name').textContent };
  });
  [...list.children].slice(count).forEach((row) => row.remove());

  const places = count === 1 ? [1] : [0, 2];
  const labels = [...document.querySelectorAll('[data-seat-open]')];
  document.querySelectorAll('[data-seat]').forEach((seat, index) => {
    const job = jobs[places.indexOf(index)];
    if (job) {
      seat.dataset.seat = job.id;
      labels[index].dataset.seatOpen = job.id;
      labels[index].setAttribute('aria-controls', job.id);
      labels[index].textContent = job.name;
    } else {
      seat.classList.add('is-taken');
      seat.removeAttribute('data-seat');
      labels[index].remove();
    }
  });
})();
