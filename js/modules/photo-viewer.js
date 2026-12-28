/* 放大截圖（後台報修詳細）
   縮圖 <button data-photo="原圖網址" data-photo-name="檔名" data-bs-toggle="modal" data-bs-target="#photoViewer">，裡面的 <img> 要有 alt。
   視窗 <div class="modal photoViewer" id="photoViewer" data-photo-viewer>，開關、鎖住焦點、Esc、焦點回到縮圖都由 Bootstrap Modal 處理。
   這裡負責換張：上一張、下一張、左右鍵，頭尾相接；只有一張時不顯示換張按鈕。 */
(function () {
  const viewer = document.querySelector('[data-photo-viewer]');
  if (!viewer) { return; }

  const place = viewer.querySelector('[data-photo-image]');
  const title = viewer.querySelector('[data-photo-title]');
  const count = viewer.querySelector('[data-photo-count]');
  const steps = [...viewer.querySelectorAll('[data-photo-step]')];
  let photos = [];
  let index = 0;

  function show(next) {
    index = (next + photos.length) % photos.length;
    const { photo, photoName } = photos[index].dataset;
    const image = new Image();
    image.alt = photos[index].querySelector('img').alt;
    image.src = photo;
    place.replaceChildren(image);
    title.textContent = photoName;
    count.textContent = `第 ${index + 1} 張，共 ${photos.length} 張`;
  }

  viewer.addEventListener('show.bs.modal', (event) => {
    photos = [...document.querySelectorAll('[data-photo]')];
    steps.forEach((button) => { button.hidden = photos.length < 2; });
    show(Math.max(0, photos.indexOf(event.relatedTarget)));
  });
  viewer.addEventListener('shown.bs.modal', () => viewer.querySelector('[data-bs-dismiss]').focus());

  steps.forEach((button) => button.addEventListener('click', () => show(index + Number(button.dataset.photoStep))));
  viewer.addEventListener('keydown', (event) => {
    if (photos.length < 2 || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) { return; }
    event.preventDefault();
    show(index + (event.key === 'ArrowRight' ? 1 : -1));
  });
  /* 點圖片或旁邊的空白也會關閉 */
  place.addEventListener('click', () => window.bootstrap.Modal.getInstance(viewer).hide());
})();
