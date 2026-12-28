/* 發展歷程翻頁（關於辛太）
   HTML： <section data-peel><div data-peel-track><span data-peel-mark></span>×N
          <div data-peel-pile>標題<ol><li data-peel-sheet><div>紙面</div><div>翻起的角</div></li>×N</ol>
          <ul><li><button data-peel-go>年份</button></li>×N</ul></div><div data-peel-space></div></div></section>
   標記、紙、年份按鈕的數量要相同。每張紙的第 1 個子元素是紙面、最後 1 個是翻起的角。
   開啟翻頁版時在 section 加 is-pinned；沒加就是往下排的攤開版（紙放不進畫面、減少動態、沒有 JS）。
   寬 1100 以下是手機、平板版：年份按鈕橫排在紙的上方，翻一張的距離較短。只讀捲動位置，不控制捲動。
   目前第幾張寫在 data-peel-step，紙娃娃依它決定出現幾批。
   翻頁途中派發 head:hold 收起頁首；焦點移到還壓在下面的紙時，直接翻到那一張。 */
(function () {
  var box = document.querySelector('[data-peel]');
  if (!box) { return; }
  var track = box.querySelector('[data-peel-track]'), pile = box.querySelector('[data-peel-pile]'), space = box.querySelector('[data-peel-space]');
  var sheets = [].slice.call(box.querySelectorAll('[data-peel-sheet]')), marks = [].slice.call(box.querySelectorAll('[data-peel-mark]')), tabs = [].slice.call(box.querySelectorAll('[data-peel-go]'));
  var SEG = 520, REST = 81, view = 0, width = 0, pinned = false, raf = 0, current = -1, held = false;
  var mq = window.matchMedia('(min-height:510px) and (max-height:1400px) and (prefers-reduced-motion:no-preference)');
  var compact = window.matchMedia('(max-width:1100px)');      /* 跟 _variables.scss 的 nav 斷點相同 */

  /* 手機網址列收放時高度會變，用網址列展開時的高度（100svh）計算，紙才不會跳動 */
  var probe = document.createElement('div');
  probe.className = 'peelProbe';
  box.appendChild(probe);

  /* t＝摺線離右下角的距離，a＝摺線法線角度。留下的部分用 clip-path 裁，翻過去的部分是對摺線的鏡射 */
  function peel(el, p, rest, left) {
    var face = el.firstElementChild, flap = el.lastElementChild, W = el.offsetWidth, H = el.offsetHeight;
    el.classList.toggle('is-gone', p >= 1);
    if (p >= 1) { return; }
    var a = (51.3 - 37 * Math.min(1, p * 1.5)) * Math.PI / 180, nx = -Math.cos(a), ny = -Math.sin(a);
    var t1 = W * Math.cos(a) + H * Math.sin(a) + left / 2 + 40, t = rest + (t1 - rest) * p;
    function dist(q) { return (q[0] - W) * nx + (q[1] - H) * ny - t; }
    var R = [[0, 0], [W, 0], [W, H], [0, H]], keep = [], turn = [];
    R.forEach(function (q, i) {
      var r = R[(i + 1) % 4], dq = dist(q), dr = dist(r);
      if (dq >= 0) { keep.push(q); } else { turn.push([q[0] - 2 * dq * nx, q[1] - 2 * dq * ny]); }
      if ((dq >= 0) !== (dr >= 0)) { var k = dq / (dq - dr), x = [q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]; keep.push(x); turn.push(x); }
    });
    function poly(l, ox, oy) { return l.length > 2 ? 'polygon(' + l.map(function (q) { return (q[0] + ox).toFixed(1) + 'px ' + (q[1] + oy).toFixed(1) + 'px'; }).join(',') + ')' : 'polygon(0 0,0 0,0 0)'; }
    face.style.clipPath = poly(keep, 0, 0);
    var ox = W + left + 200, oy = H, bw = W * 2 + left + 200, bh = H * 2.4, len = Math.abs(bw * nx) + Math.abs(bh * ny);
    var fx = W + nx * t + ox, fy = H + ny * t + oy, at = (fx - bw / 2) * nx + (fy - bh / 2) * ny + len / 2, g = Math.min(t, 460);
    flap.style.cssText = 'left:' + -ox + 'px;top:' + -oy + 'px;width:' + bw + 'px;height:' + bh + 'px;clip-path:' + poly(turn, ox, oy) +
      ';background:linear-gradient(' + (Math.atan2(nx, -ny) * 180 / Math.PI).toFixed(2) + 'deg,var(--flap-dark) ' + at.toFixed(1) + 'px,var(--flap-mid) ' + (at + g * 0.55).toFixed(1) + 'px,var(--flap-light) ' + (at + g).toFixed(1) + 'px)';
  }

  /* 翻頁途中頁首收起，不蓋到紙 */
  function hold(on) {
    if (on === held) { return; }
    held = on;
    document.dispatchEvent(new CustomEvent('head:hold', { detail: on }));
  }

  function update() {
    raf = 0;
    if (!pinned) { hold(false); return; }
    var N = sheets.length, gap = view - pile.offsetHeight, top = gap < 170 ? 10 : Math.round(gap * 0.36);
    if (compact.matches) { top = Math.max(8, Math.round((gap - 78) / 2)); }      /* 78 是下緣紙娃娃的高度 */
    space.style.height = (N - 1) * SEG + 120 + 'px';
    pile.style.top = top + 'px';
    marks.forEach(function (m, i) { m.style.top = i * SEG - top + (i ? 8 : 0) + 'px'; });
    var y = top - track.getBoundingClientRect().top, left = pile.getBoundingClientRect().left, cur = 0, prev = 1;
    sheets.forEach(function (el, i) {
      if (i === N - 1) { return; }
      /* 每段前 30% 停著讓人讀，後 70% 翻頁；上一張快翻完，下一張的右下角才掀起來 */
      var q = Math.max(0, Math.min(1, (y - i * SEG) / SEG)), p = Math.max(0, (q - 0.3) / 0.7);
      if (p > 0.45) { cur = i + 1; }
      p = p * p * (3 - 2 * p);
      peel(el, p, i ? REST * Math.max(0, Math.min(1, (prev - 0.55) / 0.45)) : REST, left);
      prev = p;
    });
    var area = track.getBoundingClientRect();
    hold(area.top < 90 && area.bottom > window.innerHeight * 0.6);
    if (cur !== current) {
      current = cur;
      box.setAttribute('data-peel-step', cur + 1);           /* 紙娃娃依這個數字決定出現幾批 */
      tabs.forEach(function (b, i) { b.classList.toggle('is-current', i === cur); if (i === cur) { b.setAttribute('aria-current', 'step'); } else { b.removeAttribute('aria-current'); } });
    }
  }
  /* 焦點落在還壓在下面的紙：直接翻到那一張，焦點才不會被蓋住 */
  sheets.forEach(function (el, i) {
    el.addEventListener('focusin', function () {
      if (!pinned || i <= current) { return; }
      window.requestAnimationFrame(function () { marks[i].scrollIntoView({ block: 'start', behavior: 'instant' }); });
    });
  });
  function queue() { if (!raf) { raf = window.requestAnimationFrame(update); } }
  function mode() {
    width = window.innerWidth;
    view = compact.matches ? probe.offsetHeight : window.innerHeight;
    SEG = compact.matches ? 360 : 520;
    REST = Math.floor(parseFloat(getComputedStyle(sheets[0]).getPropertyValue('--fold-w')) * 0.625);
    /* 先套用翻頁版再量：標題加紙放不進畫面就改回攤開版，內容才不會被切掉 */
    box.classList.toggle('is-pinned', mq.matches);
    pinned = mq.matches && pile.offsetHeight + 16 <= view;
    box.classList.toggle('is-pinned', pinned);
    if (!pinned) {
      sheets.forEach(function (el) { el.classList.remove('is-gone'); el.firstElementChild.style.clipPath = ''; el.lastElementChild.style.cssText = ''; });
      space.style.height = ''; pile.style.top = ''; current = -1; box.removeAttribute('data-peel-step');
    }
    queue();
  }
  tabs.forEach(function (b, i) { b.addEventListener('click', function () { if (marks[i]) { marks[i].scrollIntoView({ block: 'start', behavior: 'smooth' }); } }); });
  document.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', function () {
    /* 網址列收放也會觸發 resize，尺寸真的改變才重算 */
    if (window.innerWidth !== width || (compact.matches ? probe.offsetHeight : window.innerHeight) !== view) { mode(); } else { queue(); }
  });
  mq.addEventListener('change', mode);
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(mode); }
  /* 頁首是載入進來的，載入後再通知一次 */
  document.addEventListener('layout:loaded', function () { held = false; queue(); });
  mode();
})();
