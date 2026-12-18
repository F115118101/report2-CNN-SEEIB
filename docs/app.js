/* 換頁、縮放、頁面總覽、Learning Lab 抽屜 */
(function () {
  const $ = (id) => document.getElementById(id);
  const slideEl = $('slide'), frame = $('slideFrame');
  let cur = 0, leaveFns = [], labLeave = [];

  window.SlideApp = { onLeave: (fn) => leaveFns.push(fn) };
  const slides = window.SLIDES;
  const total = slides.length;
  const PHASE = { 'phase-one': '#59317b', 'phase-two': '#8b2d58', 'phase-three': '#38602a', 'phase-four': '#1f5f8b' };

  function fit() { slideEl.style.transform = `scale(${frame.clientWidth / 1280})`; }
  new ResizeObserver(fit).observe(frame);

  /* ---- 轉場：只有兩頁有同名方框（data-morph）時才播，其他直接切換 ----
     移動中的方框也是 SVG rect，直接改位置、大小、圓角，所以框線和圓角隨時都和靜態頁一樣 */
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function boxes(root) {
    const o = slideEl.getBoundingClientRect(), k = o.width / 1280, out = {};
    root.querySelectorAll('[data-morph]').forEach((el) => {
      const r = el.getBoundingClientRect(), c = getComputedStyle(el), svg = el instanceof SVGElement;
      const line = svg ? (c.stroke === 'none' ? 0 : parseFloat(c.strokeWidth)) : parseFloat(c.borderTopWidth), e = svg ? 0 : line / 2; // HTML 的框線在裡面，SVG 的騎在邊上
      const fill = svg ? c.fill : c.backgroundColor, rx = `${parseFloat(svg ? c.rx : c.borderTopLeftRadius) - e}px`;
      out[el.dataset.morph] = { el, css: { x: `${(r.left - o.left) / k + e}px`, y: `${(r.top - o.top) / k + e}px`, width: `${r.width / k - 2 * e}px`, height: `${r.height / k - 2 * e}px`, rx, ry: rx,
        fill, stroke: line ? (svg ? c.stroke : c.borderTopColor) : fill, strokeWidth: `${line}px` } };
    });
    return out;
  }
  function transition(leaving, from, to) {
    const T = 500, SOFT = 'cubic-bezier(.37,0,.63,1)', still = '.slide-top-rule,.slide-section-label,.trail';
    // 頂端色條、章節標籤和右上角導覽列每頁位置都一樣，不參與淡入淡出
    const fresh = [...slideEl.children].filter((el) => !el.matches(still));
    leaving.querySelectorAll(still).forEach((el) => el.remove());
    const ghosts = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ghosts.setAttribute('class', 'ghost'); ghosts.setAttribute('viewBox', '0 0 1280 720');
    // 所有方框都畫在最底層：兩頁都有的會移動，只有一頁有的就和文字同時淡入或淡出
    ['id', 'se'].forEach((k) => {
      const a = from[k], b = to[k];
      if (!a && !b) return;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      Object.assign(g.style, (b || a).css); ghosts.append(g);
      if (a && b) g.animate([a.css, b.css], { duration: T, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'both' });
      else g.animate({ opacity: b ? [0, 1] : [1, 0] }, { duration: T / 2, delay: b ? T / 2 : 0, easing: SOFT, fill: 'both' });
      [a, b].forEach((m) => { if (m) m.el.style.visibility = 'hidden'; });
    });
    // 文字和其他內容都在方框上面，留在原地：前半段舊的淡出、後半段新的淡入，透明度走 U 形
    slideEl.prepend(ghosts, leaving);
    leaving.animate({ opacity: [1, 0] }, { duration: T / 2, easing: SOFT, fill: 'both' });
    const show = fresh.map((el) => el.animate({ opacity: [0, 1] }, { duration: T / 2, delay: T / 2, easing: SOFT, fill: 'backwards' }));
    Promise.all(show.map((a) => a.finished)).then(() => {
      Object.values(to).forEach((b) => { b.el.style.visibility = ''; });
      [leaving, ghosts].forEach((el) => el.remove());
    }).catch(() => {});
  }

  function go(n) {
    leaveFns.forEach((f) => { try { f(); } catch (e) { console.error(e); } });
    leaveFns = [];
    closeDrawer();
    const to = Math.max(0, Math.min(total - 1, n)), animate = slideEl.children.length > 0 && to !== cur && !calm.matches;
    slideEl.querySelectorAll('.leaving,.ghost').forEach((x) => x.remove());
    const from = animate ? boxes(slideEl) : {}, leaving = document.createElement('div');
    if (animate) { leaving.className = 'leaving ' + (slides[cur].phase || ''); leaving.inert = true; leaving.append(...slideEl.childNodes); }
    cur = to;
    const s = slides[cur];
    slideEl.innerHTML = '';
    slideEl.className = 'slide ' + (s.phase || '');
    slideEl.dataset.number = cur + 1;
    if (!s.cover) slideEl.insertAdjacentHTML('beforeend',
      `<div class="slide-top-rule"></div><p class="slide-section-label">${s.section}</p><h1 class="slide-header-title">${s.title}</h1>`);
    const body = document.createElement('div'); body.className = 'slide-body';
    slideEl.appendChild(body);
    try { s.render(body); } catch (e) { console.error(e); body.insertAdjacentHTML('beforeend', `<p style="position:absolute;left:60px;top:200px;color:#c2434a">此頁載入失敗：${e.message}</p>`); }
    if (s.source) slideEl.insertAdjacentHTML('beforeend', `<p class="native-source">${s.source}</p>`);
    if (!s.cover) slideEl.insertAdjacentHTML('beforeend', `<span class="page-num">${cur + 1} / ${total}</span>`);
    slideEl.querySelectorAll('[data-lab]').forEach((el) => {
      if (!window.LABS[el.dataset.lab]) return;
      el.classList.add('interactive'); el.tabIndex = 0; el.setAttribute('role', 'button');
      el.addEventListener('click', (e) => { if (e.target.closest('input,button,select,a')) return; openLab(el.dataset.lab, el); });
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLab(el.dataset.lab, el); } });
    });
    $('pageLabel').textContent = `${cur + 1} / ${total}`;
    $('prevBtn').disabled = cur === 0; $('nextBtn').disabled = cur === total - 1;
    $('progressBar').style.width = `${cur / (total - 1) * 100}%`;
    $('progressThumb').style.left = `${cur / (total - 1) * 100}%`;
    $('progressTrack').setAttribute('aria-valuenow', cur + 1);
    history.replaceState(null, '', '#' + (cur + 1));
    fit();
    if (animate) { const next = boxes(slideEl); if (Object.keys(next).some((k) => from[k])) transition(leaving, from, next); }
  }

  /* ---- Learning Lab ---- */
  const drawer = $('drawer'), overlay = $('overlay'), dBody = $('drawerBody');
  let lab = null, tab = 'explain', srcEl = null;
  function renderTab() {
    labLeave.forEach((f) => f()); labLeave = [];
    dBody.innerHTML = '';
    drawer.querySelectorAll('.drawer-tabs button').forEach((b) => {
      const on = b.dataset.tab === tab; b.classList.toggle('active', on); b.setAttribute('aria-selected', on);
      if (b.dataset.tab === 'widget') b.disabled = !lab.widget;
    });
    if (tab === 'explain') dBody.innerHTML = lab.explain;
    else if (tab === 'widget') lab.widget(dBody);
    else dBody.innerHTML = lab.source || '<p>—</p>';
    dBody.scrollTop = 0;
  }
  function openLab(key, el) {
    lab = window.LABS[key]; tab = 'explain';
    slideEl.querySelectorAll('.selected').forEach((x) => x.classList.remove('selected'));
    srcEl = el; if (el) el.classList.add('selected');
    $('drawerTitle').textContent = lab.title;
    renderTab();
    drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); overlay.hidden = false;
    $('closeDrawer').focus();
  }
  function closeDrawer() {
    if (!drawer.classList.contains('open')) return;
    drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); overlay.hidden = true;
    if (srcEl) { srcEl.classList.remove('selected'); srcEl.focus({ preventScroll: true }); srcEl = null; }
  }
  drawer.querySelectorAll('.drawer-tabs button').forEach((b) => b.addEventListener('click', () => { if (b.disabled) return; tab = b.dataset.tab; renderTab(); }));
  $('closeDrawer').addEventListener('click', closeDrawer);
  overlay.addEventListener('click', closeDrawer);

  /* ---- 頁面總覽 ---- */
  const ov = $('overview');
  $('overviewTitle').textContent = `全部 ${total} 頁`;
  function openOverview() {
    $('overviewGrid').innerHTML = slides.map((s, i) => `<button data-i="${i}" class="${i === cur ? 'current' : ''}" style="--phase:${PHASE[s.phase]}"><small>${String(i + 1).padStart(2, '0')} · ${s.section}</small><span>${s.title}</span></button>`).join('');
    ov.hidden = false;
  }
  $('overviewGrid').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; ov.hidden = true; go(+b.dataset.i); });
  $('overviewBtn').addEventListener('click', openOverview);
  $('closeOverview').addEventListener('click', () => { ov.hidden = true; });
  ov.addEventListener('click', (e) => { if (e.target === ov) ov.hidden = true; });

  /* ---- 換頁控制 ---- */
  $('prevBtn').addEventListener('click', () => go(cur - 1));
  $('nextBtn').addEventListener('click', () => go(cur + 1));
  // 進度條：點擊或按住拖曳換頁
  const track = $('progressTrack');
  let scrubbing = false;
  function scrub(e) {
    const r = track.getBoundingClientRect();
    const n = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (total - 1));
    if (n !== cur) go(n);
  }
  track.addEventListener('pointerdown', (e) => { scrubbing = true; track.setPointerCapture(e.pointerId); scrub(e); e.preventDefault(); });
  track.addEventListener('pointermove', (e) => { if (scrubbing) scrub(e); });
  track.addEventListener('pointerup', (e) => { if (!scrubbing) return; scrubbing = false; track.releasePointerCapture(e.pointerId); });
  track.addEventListener('pointercancel', () => { scrubbing = false; });
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); go(cur + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); go(cur - 1); }
  });

  // 滑鼠滾輪換頁（滾到可以捲動的區塊時，先捲那個區塊）
  let wheelAcc = 0, wheelLast = 0, wheelDir = 0;
  function canScroll(el, dir) {
    for (; el && el !== document.body; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) {
        if (dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
      }
    }
    return false;
  }
  document.querySelector('.workspace').addEventListener('wheel', (e) => {
    if (drawer.classList.contains('open') || !ov.hidden) return;
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1), dir = Math.sign(delta);
    if (!dir || canScroll(e.target, dir)) return;
    e.preventDefault();
    const now = performance.now(), fresh = now - wheelLast > 250 || dir !== wheelDir;
    wheelLast = now; wheelDir = dir;
    let pages = 0;
    if (Math.abs(delta) >= 40) { pages = Math.max(1, Math.round(Math.abs(delta) / 100)); wheelAcc = 0; }  // 一般滑鼠：一格換一頁
    else if (fresh) { pages = 1; wheelAcc = 0; }                             // 觸控板：新手勢先換一頁
    else { wheelAcc += Math.abs(delta); pages = Math.floor(wheelAcc / 120); wheelAcc %= 120; }
    if (pages) go(cur + dir * Math.min(pages, 10));
  }, { passive: false });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!ov.hidden) ov.hidden = true; else closeDrawer(); return; }
    if (e.target.closest('input,select,textarea') || drawer.classList.contains('open') || !ov.hidden) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(cur + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1); }
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(total - 1);
  });
  window.addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10); if (n && n - 1 !== cur) go(n - 1); });

  go((parseInt(location.hash.slice(1), 10) || 1) - 1);
})();
