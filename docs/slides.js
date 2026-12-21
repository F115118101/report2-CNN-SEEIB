/* 投影片內容。每張：{ phase, section, title, source, render(body) }
   phase：phase-one 問題（紫）／phase-two 方法（桃紅）／phase-three 實驗（綠）／phase-four 評論（藍）
   卡片加上 data-lab="key" 就能點開右側 Learning Lab（內容在 labs.js）。 */
(function () {
  const html = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
  const add = (body, s) => { const el = html(s); body.appendChild(el); return el; };
  const box = (x, y, w, h) => `position:absolute;left:${x}px;top:${y}px;width:${w}px;${h ? `height:${h}px;` : ''}`;
  const num = (n) => n.toLocaleString('en-US');

  /* ---------- 論文數據（Table 2、5、6） ---------- */
  const MODELS = [
    { n: 'VGG16', acc: 94.94, p: .9428, r: .9256, f1: .9331, par: 15668070, ms: 68 },
    { n: 'ResNet-50', acc: 99.45, p: .9931, r: .9919, f1: .9924, par: 25724838, ms: 72 },
    { n: 'MobileNet-V2', acc: 99.62, p: .9946, r: .9948, f1: .9947, par: 3267814, ms: 62 },
    { n: 'EfficientNet-B0', acc: 99.69, p: .9952, r: .9950, f1: .9951, par: 4098249, ms: 69 },
    { n: 'Xception', acc: 99.70, p: .9949, r: .9957, f1: .9953, par: 20939342, ms: 71 },
    { n: 'Inception-V3', acc: 99.73, p: .9960, r: .9959, f1: .9962, par: 23939910, ms: 75 },
    { n: 'Inception-ResNet-V2', acc: 99.74, p: .9959, r: .9959, f1: .9960, par: 54395142, ms: 70 },
    { n: 'DenseNet-121', acc: 99.76, p: .9960, r: .9969, f1: .9965, par: 7076454, ms: 80 },
    { n: 'CNN-SEEIB', acc: 99.79, p: .9970, r: .9972, f1: .9971, par: 3340194, ms: 64, me: true }
  ];
  const TEST_N = 5430;

  /* ---------- SE 示範：4 個通道、每張 3×3、r = 2，數字是我們自己設的（第 8–11 頁共用） ---------- */
  const NAMES = ['病斑', '葉脈', '背景', '輪廓'];
  const MAPS = [
    [[.6, .9, .6], [.9, 1, .9], [.6, .9, .8]],
    [[0, .9, 0], [.3, .9, .3], [0, .9, .3]],
    [[.6, .1, .6], [.1, 0, .1], [.6, 0, .6]],
    [[.4, .7, .4], [.7, 0, .7], [.4, .8, .4]]
  ];
  const T1 = [[3, 0, -2, 0], [0, 1, 2, 1]], T2 = [[2, -1], [0, 1], [-2, 1], [1, 0]];
  function seDemo(lesion) {
    const maps = MAPS.map((m, c) => m.map((row) => row.map((v) => (c === 0 ? v * lesion : v))));
    const s = maps.map((m) => m.flat().reduce((a, b) => a + b, 0) / 9);
    const raw = T1.map((w) => w.reduce((a, x, i) => a + x * s[i], 0)), h = raw.map((x) => Math.max(0, x));
    const z = T2.map((w) => 1 / (1 + Math.exp(-(w[0] * h[0] + w[1] * h[1]))));
    return { maps, s, raw, h, z };
  }
  // 同一個符號在每一頁都用同一個顏色
  const SYM = { I: '#20314e', s: '#2f6db5', z: '#a86a00', o: '#087e79' };
  const sym = (k, t) => `<b style="color:${SYM[k]}">${t}</b>`;
  const tint = (v) => `rgb(${[241, 245, 250].map((x, i) => Math.round(x + ([108, 160, 232][i] - x) * Math.min(1, v))).join(',')})`;
  /** 在 SVG 裡畫一個數字方格 */
  const cells = (m, x, y, c, { fill, f = (v) => v, size = c * .4, hot = [], pick = false }) => m.map((r, i) => r.map((v, j) => {
    const on = hot[0] === i && hot[1] === j;
    return `<g ${pick ? `data-at="${i},${j}" style="cursor:pointer"` : ''}><rect x="${x + j * c + 1}" y="${y + i * c + 1}" width="${c - 2}" height="${c - 2}" rx="5" fill="${fill(v, i, j)}" stroke="${on ? '#f39a42' : '#cbd6e4'}" stroke-width="${on ? 5 : 1}"/><text x="${x + j * c + c / 2}" y="${y + i * c + c / 2 + size * .36}" text-anchor="middle" font-size="${size}" font-weight="700" fill="#20314e">${f(v)}</text></g>`; }).join('')).join('');
  // 零件的顏色：第 6、7、8 頁共用 [底色, 框線]
  const PART = { conv: ['#fff8df', '#d8b64c'], pool: ['#f1f3f6', '#a9b4c3'], se: ['#c4474d', '#c4474d'], id: ['#ece6f6', '#7b5fb0'], cut: ['#eef8f1', '#4c9b68'], plain: ['#fff', '#b9c7d9'] };
  /** 右上角的導覽列：每一項永遠都在、位置固定。現在講到的上色，走過的變灰，還沒到的很淡；高度和左邊的章節標籤對齊 */
  const trail = (body, level, step = 0) => {
    const dim = 'opacity:.3', hue = ['#1b2230', PART.id[1], PART.se[0]];
    const pills = ['整體架構', 'Identity Block', 'SE'].map((n, i) => `${i ? `<span style="color:#7b899c;${i > level ? dim : ''}">›</span>` : ''}<span style="padding:4px 13px;border-radius:16px;font-weight:700;${i === level ? `background:${hue[i]};color:#fff` : i < level ? 'background:#d5dce5;color:#56647a' : `background:#e6ebf2;color:#60708a;${dim}`}">${n}</span>`).join('');
    const steps = [['I', SYM.I], ['s', SYM.s], ['z', SYM.z], ['Ĩ', SYM.o]].map(([n, c], i) => {
      const look = (past, now, color) => (now ? `color:${color}` : past ? 'color:#8a97a8' : `color:${color};${dim}`);
      return `${i ? `<span style="font-weight:800;${look(i < step, i === step, '#20314e')}">→</span>` : ''}<b class="eq" style="font-size:24px;line-height:1;${look(i < step - 1, step && (i === step - 1 || i === step), c)}">${n}</b>`;
    }).join('');
    add(body.parentElement, `<div class="trail">${pills}<span style="width:10px"></span>${steps}</div>`);
  };
  window.PAPER = { MODELS, TEST_N, seDemo, NAMES, T1, T2, SYM };

  const SRC = 'Karthikeyan et al., Frontiers in Artificial Intelligence 8:1640549 (2025)';

  window.SLIDES = [
    /* 1 封面 */
    { phase: 'phase-one', section: '封面', title: '用 SE 注意力 CNN 辨識植物病害', cover: true,
      render(body) {
        add(body, `<div class="cover-photo"><img src="assets/fig03.jpg" alt="PlantVillage 資料集的葉片樣本"></div>`);
        add(body, `<div class="slide-top-rule phase-one"></div>`);
        add(body, `<span class="cover-kicker">類神經網路 · 第二次論文報告</span>`);
        add(body, `<h1 class="cover-title" style="font-size:50px">用 SE 注意力 CNN<br>辨識植物病害</h1>`);
        add(body, `<p class="abs" style="left:80px;top:272px;width:630px;margin:0;font-size:20px;line-height:1.5;color:#3c4d6b">Enhanced plant disease classification with attention-based convolutional neural network using squeeze and excitation mechanism</p>`);
        add(body, `<p class="abs" style="left:80px;top:386px;width:630px;margin:0;font-size:16px;line-height:1.5;color:#60708a">S. Karthikeyan, R. Charan, S. Narayanan, L. Jani Anbarasi<br>Frontiers in Artificial Intelligence｜2025</p>`);
        add(body, `<div class="cover-people"><b>報告成員</b><b>指導教授</b><span>F115119104　楊晟楷</span><span>歐陽振森 教授</span><span>F115118101　李郅陞</span><span></span><span>F115119131　葉日杰</span></div>`);
        add(body, `<div class="cover-meta" style="top:630px"><span class="lc">CNN-SEEIB</span><span>影像分類</span><span>注意力機制</span><span>輕量模型</span></div>`);
      } },

    /* 2 問題 */
    { phase: 'phase-one', section: '01 · 問題', title: '目標：拍一張葉子，判斷是哪一種病', source: SRC,
      render(body) {
        add(body, `<p class="native-lead">農民在田裡用手機或小型裝置辨識，記憶體和算力都有限。</p>`);
        const flow = [['輸入', '一張葉片照片', '224 × 224 × 3'], ['模型', 'CNN-SEEIB', '約 334 萬個參數'], ['輸出', '38 類中的一類', '作物 + 病名（或健康）']];
        flow.forEach(([k, a, b], i) => {
          add(body, `<div class="native-card" style="${box(60 + i * 400, 168, 360, 190)}text-align:center"><p class="small">${k}</p><span class="big">${a}</span><p style="margin-top:8px">${b}</p></div>`);
          if (i < 2) add(body, `<span class="abs" style="left:${426 + i * 400}px;top:236px;font-size:34px;color:#94a3b8">→</span>`);
        });
        add(body, `<div class="native-card tone-red" style="${box(60, 386, 560, 286)}"><h2 style="font-size:28px;margin:0 0 14px">現有模型的困難</h2><ul style="font-size:24px;line-height:2"><li>準確的模型通常很大，裝置放不下</li><li>小模型比較快，但可能不夠準</li></ul></div>`);
        add(body, `<div class="native-card tone-green" style="${box(660, 386, 560, 286)}"><h2 style="font-size:28px;margin:0 0 14px">這篇的做法</h2><ul style="font-size:24px;line-height:2"><li>自己設計一個小的 CNN，不用預訓練模型</li><li>加入 <b>SE 注意力</b>，讓它專注在重要的特徵</li></ul></div>`);
      } },

    /* 3 資料集 */
    { phase: 'phase-one', section: '01 · 問題', title: '資料集：PlantVillage，54,305 張、38 類', source: '圖：論文 Fig. 2',
      render(body) {
        add(body, `<img class="fig abs" style="left:60px;top:120px;width:820px;height:552px" src="assets/fig02.jpg" alt="38 個類別的影像數量長條圖">`);
        add(body, `<div class="native-card" style="${box(900, 120, 320, 220)}"><h2>切分方式</h2><p>訓練 80%</p><p>驗證 10%</p><p>測試 10%（約 5,430 張）</p></div>`);
        add(body, `<div class="native-card tone-gold" data-lab="metrics" style="${box(900, 358, 320, 314)}"><h2>類別不平衡</h2><p>最多的一類約 5,500 張，最少的只有約 150 張。</p><p>所以除了準確率，還要看 Precision、Recall、F1。</p></div>`);
      } },

    /* 4 卷積與通道 */
    { phase: 'phase-two', section: '02 · 方法', title: '零件一：卷積，用小方格掃過圖片找特徵', source: '示意例子：5×5 的簡化圖片，數字是我們設定的',
      render(body) {
        add(body, `<p class="native-lead">左邊的圖有一條直的葉脈，和一個病斑。點右邊的格子，看它是怎麼算出來的。</p>`);
        const IMG = [[0, 1, 0, 0, 0], [0, 1, 0, 0, 0], [0, 1, 0, 1, 0], [0, 1, 0, 0, 0], [0, 1, 0, 0, 0]];
        const K = { spot: ['找斑點', [[0, -1, 0], [-1, 4, -1], [0, -1, 0]]], line: ['找直線', [[-1, 2, -1], [-1, 2, -1], [-1, 2, -1]]] };
        let k = 'spot', at = [1, 2];
        const bar = add(body, `<div class="abs btn-row" style="left:60px;top:162px;align-items:center"><b style="font-size:18px">換一個卷積核：</b>${Object.entries(K).map(([a, v]) => `<button class="chip-btn" data-k="${a}" style="font-size:18px;padding:4px 18px">${v[0]}</button>`).join('')}</div>`);
        const fig = add(body, `<div class="abs" style="left:60px;top:214px"></div>`);
        const calc = add(body, `<div class="native-card tone-blue" style="${box(60, 560, 1160, 112)}"></div>`);
        const raw = (i, j) => K[k][1].flat().reduce((a, w, q) => a + w * IMG[i + Math.floor(q / 3)][j + q % 3], 0);
        function draw() {
          const ker = K[k][1], out = [0, 1, 2].map((i) => [0, 1, 2].map((j) => Math.max(0, raw(i, j)))), [a, b] = at, big = Math.max(...out.flat());
          const lab = (x, t) => `<text x="${x}" y="18" text-anchor="middle" font-size="17" font-weight="700" fill="#8b2d58">${t}</text>`;
          fig.innerHTML = `<svg width="851" height="319" viewBox="0 0 760 285">${lab(125, '輸入圖片')}${lab(395, '卷積核（權重）')}${lab(640, '特徵圖（輸出）')}
            ${cells(IMG, 0, 30, 50, { fill: (v) => (v ? '#8fc7a4' : '#f1f5fa') })}<rect x="${b * 50 - 1}" y="${30 + a * 50 - 1}" width="150" height="150" rx="6" fill="none" stroke="#f39a42" stroke-width="5"/>
            <text x="285" y="165" text-anchor="middle" font-size="32" fill="#64748b">×</text>${cells(ker, 320, 80, 50, { fill: (v) => (v > 0 ? '#fbd9e6' : v < 0 ? '#e3eaf4' : '#fff') })}
            <text x="510" y="165" text-anchor="middle" font-size="32" fill="#64748b">=</text>${cells(out, 550, 65, 60, { fill: (v) => tint(v / big), hot: at, pick: true })}</svg>`;
          const terms = ker.flat().map((w, q) => [w, IMG[a + Math.floor(q / 3)][b + q % 3]]).filter(([w]) => w).map(([w, v]) => `${w < 0 ? `(${w})` : w}×${v}`).join(' + '), r = raw(a, b);
          calc.innerHTML = `<h2>橘框內的 9 格，各自乘上權重再加起來</h2><p>${terms} = <b>${r}</b>${r < 0 ? '　→　ReLU 把負數變成 <b>0</b>' : ''}</p>`;
          bar.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.k === k));
        }
        bar.addEventListener('click', (e) => { const x = e.target.closest('button'); if (x) { k = x.dataset.k; draw(); } });
        fig.addEventListener('click', (e) => { const x = e.target.closest('[data-at]'); if (x) { at = x.dataset.at.split(',').map(Number); draw(); } });
        draw();
        add(body, `<div class="native-card tone-purple" style="${box(905, 162, 315, 382)}"><h2>什麼是「通道」？</h2><p>一個卷積核掃完，會得到<b>一張特徵圖</b>，這就是一個通道。</p><p>數字越大，代表那個位置越像它要找的東西。</p><p>用 32 個卷積核，就有 <b>32 個通道</b>，各自找不同的特徵。</p><p>卷積核的權重由訓練學出來，不用人設定。</p></div>`);
      } },

    /* 5 兩種縮小 */
    { phase: 'phase-two', section: '02 · 方法', title: '零件二：把特徵圖縮小的兩種方法', source: '論文 Eq. 1、Eq. 2；數字是我們設定的示意例子',
      render(body) {
        const M = [[0, 2, 1, 0], [1, 6, 0, 1], [0, 1, 4, 2], [1, 0, 3, 2]], C = ['#fbd9e6', '#d6e6fb', '#fdeec2', '#d3efdc'];
        const q = (i, j) => C[(i > 1 ? 2 : 0) + (j > 1 ? 1 : 0)];
        const arrow = (x) => `<path d="M ${x} 122 h 46" stroke="#64748b" stroke-width="3"/><path d="M ${x + 42} 114 l 12 8 l -12 8" fill="#64748b"/>`;
        const half = (x, tone, h, svg, eq, p) => add(body, `<div class="native-card ${tone}" style="${box(x, 120, 565, 452)}"><h2>${h}</h2><svg width="515" height="232" style="margin:12px 0" viewBox="0 0 500 225">${svg}</svg><p class="eq" style="font-size:25px">${eq}</p><p style="margin-top:8px">${p}</p></div>`);
        half(60, 'tone-purple', 'Max Pooling：每 2×2 留最大值',
          `${cells(M, 20, 22, 50, { fill: (v, i, j) => q(i, j) })}${arrow(245)}${cells([[6, 1], [1, 4]], 325, 72, 50, { fill: (v, i, j) => q(i * 2, j * 2) })}`,
          '輸出 = max( 2×2 區塊內的 4 個數 )', '4×4 變成 2×2，<b>大小減半</b>，但還看得出位置。');
        half(655, 'tone-teal', 'Global Average Pooling：整張取平均',
          `${cells(M, 20, 22, 50, { fill: () => '#d5eeeb' })}${arrow(245)}${cells([[1.5]], 340, 87, 70, { fill: () => '#8fd3cd' })}`,
          `G = <span class="frac"><span>1</span><span>H × W</span></span> ΣΣ F(i, j) = <span class="frac"><span>24</span><span>4 × 4</span></span> = 1.5`, '整張圖變成<b>一個數字</b>：這個特徵整體有多強。');
        add(body, `<div class="native-card mid tone-gold" style="${box(60, 590, 1160, 82)}"><p>ΣΣ 就是「把所有格子加起來」；H、W 是高和寬，所以 H × W 就是格子數。</p></div>`);
      } },

    /* 6 架構 */
    { phase: 'phase-two', section: '02 · 方法', title: '整體架構：同樣的流程重複四段，每段最後都有 SE', source: '依論文 Table 2 繪製',
      render(body) {
        trail(body, 0);
        // 卷積核數、從上一段接來的張數、輸出通道、輸出寬高
        const ST = [[32, 0, 64, 111], [64, 32, 128, 55], [128, 96, 256, 27], [256, 224, 512, 13]];
        const W = 178, G = 40, X = (i) => 140 + i * (W + G), BY = '#1f7a8c';
        const part = (x, y, w, h, k, a, b) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${PART[k][0]}" stroke="${PART[k][1]}" stroke-width="2"/><text x="${x + w / 2}" y="${y + h / 2 - 3}" text-anchor="middle" font-size="18" font-weight="700" fill="#20314e">${a}</text><text x="${x + w / 2}" y="${y + h / 2 + 18}" text-anchor="middle" font-size="15" fill="#60708a">${b}</text>`;
        const down = (x, y) => `<path d="M ${x - 6} ${y + 3} L ${x} ${y + 11} L ${x + 6} ${y + 3}" fill="none" stroke="#64748b" stroke-width="2.5"/>`;
        const head = (x, y, c) => `<path d="M ${x - 10} ${y - 7} L ${x} ${y} L ${x - 10} ${y + 7}" fill="${c}"/>`;
        const size = (x, a) => `<text x="${x}" y="449" text-anchor="middle" font-size="18" font-weight="800" fill="#20314e">${a}</text>`;
        // 主線：上一段最下面出來，回到下一段最上面
        const main = (x1, y1, x2, y2) => `<path d="M ${x1} ${y1} H ${x1 + 19} V ${y2} H ${x2 - 8}" fill="none" stroke="#64748b" stroke-width="3"/>${head(x2, y2, '#64748b')}`;
        const stage = ([k, prev, out, hw], i) => { const x = X(i), c = x + W / 2;
          const morph = (k) => (i === 1 ? `data-morph="${k}"` : '');
          return `<text x="${c}" y="20" text-anchor="middle" font-size="20" font-weight="800" fill="#20314e">第 ${i + 1} 段</text>
            ${part(x, 32, W, 70, 'conv', 'Conv 3×3', `${k} 個卷積核`)}${down(c, 103)}${part(x, 119, W, 70, 'pool', 'Max Pool 2×2', '寬、高減半')}${down(c, 190)}
            <rect x="${x}" y="206" width="${W}" height="54" rx="10" fill="#fff" stroke="${i ? BY : '#b9c7d9'}" stroke-width="2"/><text x="${c}" y="239" text-anchor="middle" font-size="18" font-weight="700" fill="#20314e">${i ? `${k} + <tspan fill="${BY}">${prev}</tspan> = ${k + prev} 張` : `${k} 張`}</text>${down(c, 261)}
            <rect ${morph('id')} x="${x}" y="278" width="${W}" height="142" rx="14" fill="${PART.id[0]}" stroke="${PART.id[1]}" stroke-width="2"/><text ${i === 1 ? 'data-label' : ''} x="${c}" y="311" text-anchor="middle" font-size="20" font-weight="800" fill="${PART.id[1]}">Identity Block</text>
            <rect ${morph('se')} x="${c - 55}" y="330" width="110" height="68" rx="12" fill="${PART.se[0]}"/><text ${i === 1 ? 'data-label' : ''} x="${c}" y="374" text-anchor="middle" font-size="28" font-weight="800" fill="#fff">SE</text>${size(c, `${hw}×${hw}×${out}`)}
            ${i < 3 ? `${main(x + W + 2, 350, x + W + G, 67)}<path d="M ${x + W} 233 H ${x + W + G - 9}" stroke="${BY}" stroke-width="3.5" stroke-dasharray="6 4"/>${head(x + W + G, 233, BY)}` : main(x + W + 2, 350, 1010, 154)}`; };
        add(body, `<svg class="abs" style="left:60px;top:112px" width="1160" height="458" viewBox="0 0 1160 458">
          ${part(0, 32, 100, 70, 'plain', '照片', '彩色')}<text x="50" y="126" text-anchor="middle" font-size="15" font-weight="700" fill="#20314e">224×224×3</text><path d="M 100 67 H 132" stroke="#64748b" stroke-width="3"/>${head(140, 67, '#64748b')}${ST.map(stage).join('')}
          ${part(1010, 114, 150, 80, 'plain', 'GAP', '每張圖取平均')}${down(1085, 200)}${part(1010, 220, 150, 80, 'plain', '全連接層', '1024 → 512')}${down(1085, 306)}${part(1010, 326, 150, 80, 'plain', 'Softmax', '38 類的機率')}${size(1085, '38 類')}</svg>`);
        add(body, `<div class="native-card mid" style="${box(60, 580, 570, 92)}padding:12px 20px"><h2 style="font-size:22px;margin-bottom:4px"><span style="color:#64748b">━ 灰線</span>：主線</h2><p>Conv → Pool → 合併 → Identity Block → 下一段</p></div>`);
        add(body, `<div class="native-card mid" style="${box(650, 580, 570, 92)}padding:12px 20px"><h2 style="font-size:22px;margin-bottom:4px"><span style="color:${BY}">╍ 藍綠虛線</span>：把上一段的圖也帶過來</h2><p>先縮小一半，再疊上去：自己的 64 張 + 上一段 32 張</p></div>`);
      } },

    /* 7 Identity block */
    { phase: 'phase-two', section: '02 · 方法', title: '打開 Identity Block：SE 在三個卷積之後、相加之前', source: '依論文 Fig. 1(c)、Table 2 繪製；I、Ĩ 是 SE 的輸入和輸出',
      render(body) {
        trail(body, 1);
        const B = (x, y, w, k, t, s) => { const on = k === 'se'; return `<rect x="${x}" y="${y}" width="${w}" height="96" rx="12" ${on ? 'data-morph="se"' : ''} fill="${PART[k][0]}" stroke="${PART[k][1]}" stroke-width="2"/><text x="${x + w / 2}" y="${y + 42}" text-anchor="middle" font-size="${on ? 30 : 20}" font-weight="700" fill="${on ? '#fff' : '#20314e'}">${t}</text><text x="${x + w / 2}" y="${y + 70}" text-anchor="middle" font-size="15" fill="${on ? '#fff' : '#60708a'}">${s}</text>`; };
        const A = (x1, x2, y) => `<path d="M ${x1} ${y} H ${x2 - 10}" stroke="#64748b" stroke-width="3" fill="none"/><path d="M ${x2 - 12} ${y - 7} L ${x2} ${y} L ${x2 - 12} ${y + 7}" fill="#64748b"/>`;
        const L = (x, t, c) => `<text class="eq" x="${x}" y="84" text-anchor="middle" style="font-size:34px;font-weight:700;fill:${c};font-family:Cambria,serif">${t}</text>`;
        add(body, `<p class="native-lead">以第 2 段為例。黃色都是卷積，算法和外面的 Conv 一樣，但每一個都有自己的權重，各學各的。</p>`);
        add(body, `<svg class="abs" style="left:60px;top:156px" width="1160" height="338" viewBox="0 0 1160 338">
          <rect data-morph="id" x="146" y="4" width="900" height="330" rx="18" fill="${PART.id[0]}" stroke="${PART.id[1]}" stroke-width="2"/><text x="168" y="36" font-size="21" font-weight="800" fill="${PART.id[1]}">Identity Block</text>
          ${B(0, 54, 122, 'plain', '輸入 x', '55×55×96')}${A(122, 172, 102)}
          ${B(172, 54, 140, 'conv', 'Conv 1×1', '64 個 ＋ BN')}${A(312, 344, 102)}${B(344, 54, 140, 'conv', 'Conv 3×3', '64 個 ＋ BN')}${A(484, 516, 102)}${B(516, 54, 140, 'conv', 'Conv 1×1', '128 個 ＋ BN')}
          ${A(656, 716, 102)}${L(683, 'I', SYM.I)}${B(716, 54, 130, 'se', 'SE', '128 個分數')}${A(846, 916, 102)}${L(878, 'Ĩ', SYM.o)}
          <circle cx="940" cy="102" r="24" fill="#fff" stroke="#20314e" stroke-width="3"/><path d="M 928 102 H 952 M 940 90 V 114" stroke="#20314e" stroke-width="3"/><path d="M 964 102 H 978" stroke="#64748b" stroke-width="3"/><text x="1011" y="108" text-anchor="middle" font-size="18" font-weight="700" fill="#20314e">ReLU</text>${A(1040, 1066, 102)}
          <text x="1114" y="98" text-anchor="middle" font-size="19" font-weight="700" fill="#20314e">輸出</text><text x="1114" y="122" text-anchor="middle" font-size="15" fill="#60708a">55×55×128</text>
          <path d="M 61 150 V 264 H 344" stroke="#4c9b68" stroke-width="4" fill="none"/>${B(344, 216, 140, 'cut', 'Conv 1×1', '128 個 ＋ BN')}<text x="172" y="188" font-size="18" fill="#3c4d6b"><tspan font-weight="800">BN（批次正規化）</tspan>：把卷積的輸出調整到差不多的範圍，訓練比較穩定</text><text x="700" y="252" text-anchor="middle" font-size="18" font-weight="700" fill="#2f7d4a">捷徑：不經過 SE</text>
          <path d="M 484 264 H 940 V 138" stroke="#4c9b68" stroke-width="4" fill="none"/><path d="M 932 140 L 940 127 L 948 140" fill="#4c9b68"/></svg>`);
        add(body, `<div class="native-card" style="${box(60, 506, 1160, 66)}text-align:center;padding:7px 20px"><span class="eq" style="font-size:30px;line-height:1.4">輸出 = ReLU( ${sym('o', 'Ĩ')} + <b style="color:#2f7d4a">W · x</b> )</span><span style="font-size:18px;color:#60708a;margin-left:34px">對照圖：SE 的輸出 ＋ 捷徑，再過 ReLU</span></div>`);
        add(body, `<div class="native-card mid tone-gold" data-lab="conv" style="${box(60, 584, 570, 88)}padding:11px 20px"><h2 style="font-size:22px;margin-bottom:4px">上面：抓特徵，再加權</h2><p>三個卷積做出 ${sym('I', 'I')}，SE 把它調整成 ${sym('o', 'Ĩ')}</p></div>`);
        add(body, `<div class="native-card mid tone-green" data-lab="residual" style="${box(650, 584, 570, 88)}padding:11px 20px"><h2 style="font-size:22px;margin-bottom:4px">下面：捷徑 W · x</h2><p>x 只過一個 1×1 卷積，把 96 通道變成 128，才能相加</p></div>`);
      } },

    /* 8 SE 全貌 */
    { phase: 'phase-two', section: '02 · 方法', title: '打開 SE：幫每個通道打分數，再照分數調整', source: '依論文 Fig. 1(b)、Eq. 3–5 繪製',
      render(body) {
        trail(body, 2);
        add(body, `<p class="native-lead">紅框就是 Identity Block 裡的紅色 SE。${sym('I', 'I')} 從三個卷積進來，${sym('o', 'Ĩ')} 送出去和捷徑相加。</p>`);
        add(body, `<div class="abs" data-morph="se" style="left:36px;top:160px;width:1208px;height:336px;box-sizing:border-box;border:2px solid ${PART.se[0]};border-radius:18px;background:#fbeeee"></div>`);
        const S = [['輸入', 'I', SYM.I, '特徵圖', '128 張圖'], ['平均', 's', SYM.s, '每張圖的強度', '128 個數字'], ['分數', 'z', SYM.z, '每張圖多重要', '128 個 0～1 的數'], ['輸出', 'Ĩ', SYM.o, '調整後的特徵圖', '128 張圖']];
        const OP = [['① Squeeze', '取平均'], ['② Excitation', '兩層 FC 打分數'], ['③ Scale', '分數乘回去']];
        S.forEach(([, sy, col, a, b], i) => {
          add(body, `<div class="native-card" style="${box(60 + i * 320, 186, 200, 222)}text-align:center;border:3px solid ${col}"><span class="eq" style="font-size:54px;font-weight:700;color:${col};line-height:1.2">${sy}</span><h2 style="font-size:22px;margin-top:8px">${a}</h2><p class="small">${b}</p></div>`);
          if (i < 3) add(body, `<div class="abs" style="left:${262 + i * 320}px;top:240px;width:116px;text-align:center"><b style="font-size:16px;color:${PART.se[0]};white-space:nowrap">${OP[i][0]}</b><div style="font-size:34px;line-height:1;color:#64748b">→</div><span style="font-size:14px;color:#60708a">${OP[i][1]}</span></div>`);
        });
        add(body, `<svg class="abs" style="left:60px;top:411px;overflow:visible" width="1160" height="62" viewBox="0 0 1160 62"><path d="M 100 0 V 34 H 900 V -78" fill="none" stroke="${SYM.I}" stroke-width="3" stroke-dasharray="7 5"/><path d="M 892 -76 L 900 -89 L 908 -76" fill="${SYM.I}"/><text x="500" y="56" text-anchor="middle" font-size="16" fill="#60708a">原本的特徵圖 I 也要留著，最後才能乘上分數</text></svg>`);
        add(body, `<div class="native-card mid tone-blue" style="${box(60, 514, 560, 158)}"><h2>為什麼要打分數？</h2><p>「病斑」的圖通常比「背景」有用，所以要分輕重。</p><p class="small">FC = 全連接層：每個輸入各乘一個權重，再加起來</p></div>`);
        add(body, `<div class="native-card mid tone-purple" data-lab="se" style="${box(660, 514, 560, 158)}"><h2>像算加權成績</h2><p>看各科的表現（s），決定各科的權重（z），再把權重乘回去。</p></div>`);
      } },

    /* 9 Squeeze */
    { phase: 'phase-two', section: '02 · 方法', title: '① Squeeze：每個通道取平均，I → s', source: '論文 Eq. 3；示意例子：把 128 張圖簡化成 4 張，通道名稱與數字是我們設定的',
      render(body) {
        trail(body, 2, 1);
        const d = seDemo(1);
        add(body, `<div class="native-card" style="${box(60, 120, 1160, 100)}"><span class="eq abs" style="left:34px;top:22px;font-size:32px">${sym('s', 's')}<sub>c</sub> = <span class="frac"><span>1</span><span>H × W</span></span> Σ<sub>p</sub> Σ<sub>q</sub> ${sym('I', 'I')}<sub>c</sub>(p, q)</span><p class="abs" style="left:560px;top:32px">意思：第 c 個通道的所有格子加起來，除以格子數</p></div>`);
        const list = add(body, `<div class="abs" style="left:60px;top:236px"></div>`), right = add(body, `<div class="native-card" style="${box(660, 236, 560, 436)}"></div>`);
        function draw(c) {
          list.innerHTML = `<svg width="570" height="436" viewBox="0 0 570 436">${NAMES.map((n, i) => { const x = (i % 2) * 285, y = Math.floor(i / 2) * 221;
            return `<g data-c="${i}" style="cursor:pointer" tabindex="0" role="button" aria-label="${n}"><rect x="${x + 2}" y="${y + 2}" width="272" height="211" rx="14" fill="#fff" stroke="${i === c ? '#f39a42' : '#dfe6f0'}" stroke-width="${i === c ? 4 : 2}"/><text x="${x + 18}" y="${y + 32}" font-size="18" font-weight="700" fill="#20314e">${n}</text><text x="${x + 18}" y="${y + 58}" font-size="15" fill="#60708a">c = ${i + 1}</text><text x="${x + 18}" y="${y + 152}" font-size="22" font-weight="800" fill="${SYM.s}">${d.s[i].toFixed(1)}</text><text x="${x + 18}" y="${y + 120}" font-size="15" fill="#60708a">平均</text>${cells(d.maps[i], x + 100, y + 25, 54, { fill: tint, f: (v) => v.toFixed(1), size: 17 })}</g>`; }).join('')}</svg>`;
          const v = d.maps[c].flat(), sum = v.reduce((a, b) => a + b, 0);
          right.innerHTML = `<h2>代入數字：「${NAMES[c]}」（c = ${c + 1}）</h2><table class="tbl roomy framed"><tr><th>公式裡的</th><th>這個例子</th></tr>
            <tr><td><b style="color:${SYM.I}">I<sub>${c + 1}</sub></b></td><td>左邊橘框的 3×3 特徵圖</td></tr><tr><td><b>H × W</b></td><td>3 × 3 = 9 格</td></tr>
            <tr><td><b>ΣΣ</b></td><td style="font-size:16px">${v.map((x) => x.toFixed(1)).join(' + ')} = <b>${sum.toFixed(1)}</b></td></tr><tr class="ans"><td>s<sub>${c + 1}</sub></td><td style="font-size:24px">${sum.toFixed(1)} ÷ 9 = ${d.s[c].toFixed(1)}</td></tr></table><p class="small" style="margin-top:10px">點左邊其他通道，換一組數字</p>`;
        }
        list.addEventListener('click', (e) => { const g = e.target.closest('[data-c]'); if (g) draw(+g.dataset.c); });
        draw(0);
      } },

    /* 10 Excitation */
    { phase: 'phase-two', section: '02 · 方法', title: '② Excitation：用兩層 FC 算出分數，s → z', source: '論文 Eq. 4；權重 T₁、T₂ 實際上由訓練學出來，這裡是示意例子',
      render(body) {
        trail(body, 2, 2);
        const d = seDemo(1), K = ['#3c5576', '#3c5576', '#3c5576', SYM.z];
        const t = (x) => `<b style="color:${SYM.s}">${x}</b>`, neg = (x) => (x < 0 ? `(${x})` : x);
        add(body, `<div class="native-card" style="${box(60, 118, 1160, 88)}text-align:center"><span class="eq" style="font-size:34px;line-height:1.3">${sym('z', 'z')} = <b style="color:${K[3]}">σ</b>( <b style="color:${K[2]}">T₂</b> · <b style="color:${K[1]}">ReLU</b>( <b style="color:${K[0]}">T₁</b> · ${sym('s', 's')} ) )</span></div>`);
        const a = d.raw, u = T2.map((w) => w[0] * d.h[0] + w[1] * d.h[1]);
        const rows = [
          [K[0], 'T₁ · s', '第一層 FC：4 個變 2 個', T1.map((w, i) => `${w.map((x, j) => `${neg(x)}×${t(d.s[j].toFixed(1))}`).join(' + ')} = <b>${a[i].toFixed(1)}</b>`).join('<br>')],
          [K[1], 'ReLU', '負的變 0，正的不變', `${a[0].toFixed(1)} → <b>${d.h[0].toFixed(1)}</b>　　${a[1].toFixed(1)} → <b>${d.h[1].toFixed(1)}</b>　　（這裡都是正的，所以沒變）`],
          [K[2], 'T₂ · ( )', '第二層 FC：2 個變回 4 個', T2.map((w, i) => `${NAMES[i]}：${neg(w[0])}×${d.h[0].toFixed(1)} + ${neg(w[1])}×${d.h[1].toFixed(1)} = <b>${u[i].toFixed(1)}</b>`)],
          [K[3], 'σ（Sigmoid）', '壓到 0～1，變成分數', NAMES.map((n, i) => `${n}：σ(${u[i].toFixed(1)}) = <b style="color:${SYM.z}">${d.z[i].toFixed(2)}</b>`)]
        ];
        const H = [110, 86, 112, 112]; let y = 219;
        rows.forEach(([c, n, desc, r], i) => {
          const val = Array.isArray(r) ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 24px">${r.map((x) => `<span>${x}</span>`).join('')}</div>` : r;
          add(body, `<div class="native-card" ${i === 3 ? 'data-lab="sigmoid"' : i === 0 || i === 2 ? 'data-lab="fc"' : ''} style="${box(60, y, 1160, H[i])}padding:0 24px;display:grid;grid-template-columns:170px 230px 1fr;align-items:center"><b style="font-size:22px;color:${c}">${n}</b><span style="font-size:17px;color:#60708a">${desc}</span><div style="font-size:20px;line-height:1.7;font-variant-numeric:tabular-nums">${val}</div></div>`);
          y += H[i] + 11;
        });
      } },

    /* 11 Scale 互動 */
    { phase: 'phase-two', section: '02 · 方法', title: '③ Scale：把分數乘回特徵圖，z × I → Ĩ', source: '論文 Eq. 5；示意例子，通道名稱與權重是我們設定的，不是論文數據',
      render(body) {
        trail(body, 2, 3);
        const wrap = add(body, `<div class="abs" style="left:60px;top:118px;width:780px;height:556px"></div>`);
        const card = add(body, `<div class="native-card tone-teal" style="${box(870, 118, 350, 272)}"></div>`);
        const ctl = add(body, `<div class="native-card" style="${box(870, 406, 350, 266)}"><h2>換一張照片試試</h2><p>病斑有多明顯？</p><div class="ctrl"><input type="range" min="0" max="100" value="100" aria-label="病斑明顯程度"><output></output></div><p class="note" style="margin-top:10px"></p></div>`);
        function draw(les) {
          const { maps, s, z } = seDemo(les), H = 133;
          const bar = (v, x, y, col) => `<rect x="${x}" y="${y}" width="100" height="20" rx="5" fill="#eef3f9"/><rect x="${x}" y="${y}" width="${100 * v}" height="20" rx="5" fill="${col}"/><text x="${x + 50}" y="${y + 44}" text-anchor="middle" font-size="20" font-weight="800" fill="${col}">${v.toFixed(2)}</text>`;
          const op = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="22" fill="#64748b">${t}</text>`;
          wrap.innerHTML = `<svg width="780" height="556" viewBox="0 0 780 556"><g font-size="18" font-weight="800" text-anchor="middle"><text x="130" y="20" fill="${SYM.I}">I 特徵圖</text><text x="300" y="20" fill="${SYM.s}">s 平均</text><text x="480" y="20" fill="${SYM.z}">z 分數</text><text x="698" y="20" fill="${SYM.o}">Ĩ = z × I</text></g>
            ${maps.map((m, k) => { const y = 34 + k * H; return `<text x="0" y="${y + 66}" font-size="18" font-weight="700" fill="#20314e">${NAMES[k]}</text>${cells(m, 72, y, 40, { fill: tint, f: (v) => v.toFixed(1), size: 16 })}
              ${op(215, y + 66, '→')}${bar(s[k], 250, y + 34, SYM.s)}${op(390, y + 66, '→')}${bar(z[k], 430, y + 34, SYM.z)}${op(590, y + 66, '→')}${cells(m.map((r) => r.map((v) => v * z[k])), 638, y, 40, { fill: tint, f: (v) => v.toFixed(1), size: 16 })}`; }).join('')}</svg>`;
          card.innerHTML = `<span class="eq" style="font-size:30px;line-height:1.3">${sym('o', 'Ĩ')}<sub>c</sub> = ${sym('z', 'z')}<sub>c</sub> × ${sym('I', 'I')}<sub>c</sub></span><h2 style="margin-top:12px">代入數字（四捨五入）</h2><p>病斑的中間那格：<br>${z[0].toFixed(2)} × ${maps[0][1][1].toFixed(1)} = <b>${(z[0] * maps[0][1][1]).toFixed(2)}</b></p><p>背景的左上那格：<br>${z[2].toFixed(2)} × ${maps[2][0][0].toFixed(1)} = <b>${(z[2] * maps[2][0][0]).toFixed(2)}</b></p>`;
          const top = z.indexOf(Math.max(...z));
          ctl.querySelector('output').textContent = Math.round(les * 100) + '%';
          ctl.querySelector('.note').innerHTML = `現在分數最高的是「<b>${NAMES[top]}</b>」（${z[top].toFixed(2)}）。照片不同，分數也會跟著變。`;
        }
        const inp = ctl.querySelector('input');
        inp.addEventListener('input', () => draw(inp.value / 100)); draw(1);
      } },

    /* 12 準確率 */
    { phase: 'phase-three', section: '03 · 實驗', title: '結果：CNN-SEEIB 四個指標都最高', source: '論文 Table 5（PlantVillage 測試集）；對照組是 8 個預訓練模型，用同一組超參數訓練',
      render(body) {
        const KEYS = { acc: ['Accuracy', (m) => m.acc, '全部照片中，答對的比例'], p: ['Precision', (m) => m.p * 100, '模型說是這種病的，有多少真的是'], r: ['Recall', (m) => m.r * 100, '真的是這種病的，模型抓到多少'], f1: ['F1-score', (m) => m.f1 * 100, 'Precision 和 Recall 的綜合分數'] };
        let key = 'acc', zoom = true;
        const bar = add(body, `<div class="abs btn-row" style="left:60px;top:120px;width:1160px">${Object.entries(KEYS).map(([k, v]) => `<button class="chip-btn" data-k="${k}" style="font-size:18px;padding:5px 18px">${v[0]}</button>`).join('')}<span class="desc" style="font-size:18px;color:#60708a;align-self:center;margin-left:8px"></span><button class="btn" style="margin-left:auto"></button></div>`);
        const holder = add(body, `<div class="abs" style="left:60px;top:176px"></div>`);
        function draw() {
          const lo = zoom ? 99 : 90, hi = 100, X0 = 220, W = 800, f = KEYS[key][1];
          const x = (v) => X0 + (v - lo) / (hi - lo) * W, ticks = zoom ? [99, 99.2, 99.4, 99.6, 99.8, 100] : [90, 92, 94, 96, 98, 100];
          const ms = [...MODELS].sort((a, b) => f(b) - f(a));
          holder.innerHTML = `<svg width="1160" height="498" viewBox="0 0 1160 498">${ticks.map((t) => `<line x1="${x(t)}" x2="${x(t)}" y1="0" y2="460" stroke="#e6ecf3" stroke-width="1.5"/><text x="${x(t)}" y="486" text-anchor="middle" font-size="15" fill="#60708a">${t}%</text>`).join('')}
            ${ms.map((m, i) => { const v = f(m), y = 26 + i * 51, out = v < lo, c = m.me ? '#0b9d98' : '#8da0b8';
              return `<text x="200" y="${y + 6}" text-anchor="end" font-size="18" font-weight="${m.me ? 800 : 500}" fill="${m.me ? '#087e79' : '#20314e'}">${m.n}</text>
              ${out ? `<text x="${X0 + 8}" y="${y + 6}" font-size="17" fill="#c2434a">◀ ${v.toFixed(2)}%（在範圍外）</text>` : `<line x1="${X0}" x2="${x(v)}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="3" opacity=".45"/><circle cx="${x(v)}" cy="${y}" r="${m.me ? 11 : 8}" fill="${c}"/><text x="${x(v) + 20}" y="${y + 6}" font-size="17" font-weight="700" fill="#20314e">${v.toFixed(2)}%</text>`}`; }).join('')}</svg>`;
          bar.querySelectorAll('.chip-btn').forEach((b) => b.classList.toggle('on', b.dataset.k === key));
          bar.querySelector('.desc').textContent = KEYS[key][2];
          bar.querySelector('.btn').textContent = zoom ? '改看 90～100%' : '放大看 99～100%';
        }
        bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) key = b.dataset.k; else zoom = !zoom; draw(); });
        draw();
      } },

    /* 13 輕量 */
    { phase: 'phase-three', section: '03 · 實驗', title: '不只準，還很輕：參數量和推論時間都排第 2', source: '論文 Table 5、6。VGG16（94.94%）超出範圍，沒有畫出',
      render(body) {
        // 標籤位置：[錨點, dx, dy]
        const LB = {
          par: { 'Inception-V3': ['end', -14, 5], Xception: ['end', -14, 8], 'Inception-ResNet-V2': ['end', 12, -16] },
          ms: { 'EfficientNet-B0': ['end', -14, 6], 'Inception-ResNet-V2': ['middle', 0, -16], 'DenseNet-121': ['middle', 0, -16] }
        };
        let mode = 'par';
        const bar = add(body, `<div class="abs btn-row" style="left:60px;top:120px"><button class="chip-btn" data-m="par" style="font-size:18px;padding:5px 18px">參數量</button><button class="chip-btn" data-m="ms" style="font-size:18px;padding:5px 18px">推論時間</button></div>`);
        const holder = add(body, `<div class="abs" style="left:60px;top:170px"></div>`);
        function draw() {
          const X0 = 70, W = 680, Y0 = 440, H = 420, par = mode === 'par';
          const x = par ? (m) => X0 + Math.log(m.par / 2.5e6) / Math.log(64 / 2.5) * W : (m) => X0 + (m.ms - 60) / 24 * W;
          const y = (v) => Y0 - (v - 99.4) / .45 * H;
          const tx = par ? [3, 5, 10, 20, 50].map((v) => [x({ par: v * 1e6 }), v + 'M']) : [60, 65, 70, 75, 80].map((v) => [x({ ms: v }), v + ' ms']);
          holder.innerHTML = `<svg width="790" height="504" viewBox="0 0 790 504">${[99.4, 99.5, 99.6, 99.7, 99.8].map((v) => `<line x1="${X0}" x2="${X0 + W}" y1="${y(v)}" y2="${y(v)}" stroke="#e6ecf3" stroke-width="1.5"/><text x="${X0 - 10}" y="${y(v) + 5}" text-anchor="end" font-size="15" fill="#60708a">${v.toFixed(1)}%</text>`).join('')}
            ${tx.map(([a, t]) => `<text x="${a}" y="466" text-anchor="middle" font-size="15" fill="#60708a">${t}</text>`).join('')}
            <text x="${X0 + W / 2}" y="495" text-anchor="middle" font-size="16" font-weight="700" fill="#3c5576">← 越左邊越${par ? '小（對數刻度）' : '快'}</text>
            ${MODELS.filter((m) => m.n !== 'VGG16').map((m) => { const [an, dx, dy] = (LB[mode][m.n] || ['start', m.me ? 18 : 14, 6]); const a = x(m), b = y(m.acc);
              return `<circle cx="${a}" cy="${b}" r="${m.me ? 12 : 8}" fill="${m.me ? '#0b9d98' : '#8da0b8'}"/><text x="${a + dx}" y="${b + dy}" text-anchor="${an}" font-size="${m.me ? 18 : 15}" font-weight="${m.me ? 800 : 600}" fill="${m.me ? '#087e79' : '#40516c'}">${m.n}</text>`; }).join('')}</svg>`;
          bar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.m === mode));
        }
        bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { mode = b.dataset.m; draw(); } });
        draw();
// 名次直接從 MODELS 算出來；第一名就列第二名，不是第一名就列第一名
        const RANK = [['準確率', (m) => -m.acc, (m) => `${m.acc.toFixed(2)}%`], ['參數量（越少越好）', (m) => m.par, (m) => `${(m.par / 1e6).toFixed(2)}M`], ['推論時間（越短越好）', (m) => m.ms, (m) => `${m.ms} ms`]].map(([k, by, show]) => {
          const order = [...MODELS].sort((a, b) => by(a) - by(b)), at = order.findIndex((m) => m.me), other = order[at ? 0 : 1];
          return `<div style="padding:9px 0;border-top:1.5px solid #86cac4"><p class="small">${k}</p><p style="font-size:30px;font-weight:800;color:#087e79;line-height:1.3">第 ${at + 1} 名</p><p style="font-weight:700">${show(order[at])}</p><p class="small">第 ${at ? 1 : 2} 名 ${other.n}：${show(other)}</p></div>`;
        });
        add(body, `<div class="native-card tone-teal mid" style="${box(870, 120, 350, 552)}"><h2>在 ${MODELS.length} 個模型中排第幾？</h2>${RANK.join('')}</div>`);
      } },

    /* 14 消融 */
    { phase: 'phase-three', section: '03 · 實驗', title: '消融實驗：拿掉 SE 會怎樣？', source: '圖：論文 Fig. 9；右側數值是我們從圖上估讀的',
      render(body) {
        add(body, `<img class="fig abs" style="left:60px;top:120px;width:760px;height:552px" src="assets/fig09.jpg" alt="有無 SE 的訓練與驗證準確率曲線">`);
        add(body, `<div class="native-card tone-green" style="${box(840, 120, 380, 232)}"><h2>最後的驗證準確率</h2><table class="tbl roomy"><tr><td>有 SE（綠色虛線）</td><td><b>約 99%</b></td></tr><tr><td>沒有 SE（紫色虛線）</td><td><b>約 97.5%</b></td></tr></table><p class="small" style="margin-top:8px">差距約 1.5 個百分點</p></div>`);
        add(body, `<div class="native-card tone-red" style="${box(840, 370, 380, 302)}"><h2>不夠嚴謹的地方</h2><ul><li>只有一張曲線圖，沒有數字表</li><li>沒有測試集的結果</li><li>圖上有 SE 的約 99%，但 Table 4 寫 99.89%，兩邊對不太起來</li></ul></div>`);
      } },

    /* 15 泛化 */
    { phase: 'phase-three', section: '03 · 實驗', title: '換一個資料集：馬鈴薯葉，準確率 97.77%', source: '混淆矩陣：論文 Fig. 13；熱力圖：論文 Fig. 15（Grad-CAM）。這是在馬鈴薯資料上重新訓練的結果',
      render(body) {
        const L = ['健康', '早疫病', '晚疫病'], M = [[155, 5, 2], [0, 102, 0], [1, 1, 139]];
        add(body, `<div class="native-card" style="${box(60, 120, 590, 390)}"><h2>混淆矩陣（列：實際，欄：預測）</h2><div class="cm"><span></span>${L.map((l) => `<span>${l}</span>`).join('')}${M.map((r, i) => `<span>${L[i]}</span>${r.map((v, j) => `<b style="background:${i === j ? '#bfe6e2' : v ? '#fde1e2' : '#f4f7fb'};color:${i === j ? '#0b4f4c' : v ? '#b23a40' : '#94a3b8'}">${v}</b>`).join('')}`).join('')}</div></div>`);
        add(body, `<div class="native-card mid tone-red" style="${box(60, 526, 590, 146)}"><h2>最常見的錯誤</h2><p>把<b>健康</b>的葉子誤判成有病，共 7 張。</p></div>`);
        add(body, `<img class="fig abs" style="left:670px;top:120px;width:550px;height:390px" src="assets/fig15.jpg" alt="健康、早疫病、晚疫病葉片的 Grad-CAM 熱力圖">`);
        add(body, `<div class="native-card mid tone-purple" data-lab="gradcam" style="${box(670, 526, 267, 146)}"><h2>Grad-CAM</h2><p>顯示模型在看哪裡，紅色代表影響最大。</p></div>`);
        add(body, `<div class="native-card mid tone-gold" style="${box(953, 526, 267, 146)}"><h2>仔細看</h2><p>晚疫病那張，葉子<b>外面的背景</b>也有紅色。</p></div>`);
      } },

    /* 16 結論 */
    { phase: 'phase-four', section: '04 · 結論', title: '結論：問題、方法、成效', source: SRC,
      render(body) {
        const C = [
          ['tone-purple', '問題', '準確的模型太大，裝置放不下', ['農民要在田裡用小型裝置辨識病害', '小模型比較快，但可能不夠準']],
          ['tone-red', '方法', '小型 CNN + SE 注意力', ['四段卷積，每段最後是 Identity Block', 'SE 幫每個通道打 0～1 的分數，重要的保留，不重要的壓小']],
          ['tone-green', '成效', '99.79%，只有 334 萬個參數', ['準確率和 DenseNet-121 相近，參數約一半', '換成馬鈴薯葉資料重新訓練：97.77%', '拿掉 SE，驗證準確率約少 1.5 個百分點（圖上估讀）']]
        ];
        // 左邊：問題在上、方法在下；右邊：成效
        const POS = [box(60, 120, 570, 180), box(60, 316, 570, 212), box(650, 120, 570, 408)];
        C.forEach(([tone, k, h, li], i) => add(body, `<div class="native-card ${tone}" style="${POS[i]}"><p class="small" style="font-weight:800">${k}</p><h2 style="font-size:26px;margin:4px 0 ${i < 2 ? 8 : 24}px">${h}</h2><ul style="font-size:${i < 2 ? 21 : 23}px;line-height:1.6">${li.map((x) => `<li style="margin-bottom:${i < 2 ? 2 : 22}px">${x}</li>`).join('')}</ul></div>`));
        add(body, `<div class="native-card mid tone-gold" data-lab="ci" style="${box(60, 546, 1160, 126)}"><h2>看結果時要保留的地方</h2><p>準確率只比第二名高 0.03%，也沒有重複實驗；照片背景單純，還沒有在真正的田間測試。</p></div>`);
      } },

    /* 17 問題 */
    { phase: 'phase-four', section: '05 · 評論', title: '我們在論文裡發現的問題', source: '依論文本文、Table 2、Table 6、Fig. 4–5、Fig. 13 整理',
      render(body) {
        const R = [
          ['最小的模型？', '結論說參數最少', 'MobileNet-V2 更少（3.27M vs 3.34M）'],
          ['訓練幾個 epoch？', 'Table 3 寫 50', 'Fig. 4、5 的橫軸只到 30'],
          ['馬鈴薯資料有幾張？', '寫 4,062 張', '3,251 + 416 + 405 = 4,072 張'],
          ['97.77% 是測試集？', '測試集 416 張', '混淆矩陣加起來是 405 張，等於驗證集的數量'],
          ['Pooling 的步長', 'Table 2 寫 stride = 1', '尺寸每次減半，應該是 2'],
          ['損失函數', 'Eq. 6 沒有負號', '少了負號，損失會變成負的']
        ];
        add(body, `<div class="abs" style="left:60px;top:120px;width:1160px"><table class="tbl roomy"><tr><th style="width:250px">項目</th><th style="width:330px">論文寫的</th><th>實際對照</th></tr>${R.map((r) => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div>`);
        add(body, `<div class="native-card mid tone-blue" data-lab="limits" style="${box(60, 556, 1160, 116)}"><h2>更大的限制</h2><p>兩個資料集的背景都很單純，沒有在真正的田間照片上測試，實際使用時準確率可能會下降。</p></div>`);
      } },

    /* 18 文獻 */
    { phase: 'phase-four', section: '06 · 參考文獻', title: '參考文獻',
      render(body) {
        const refs = [
          ['S. Karthikeyan et al., “Enhanced plant disease classification with attention-based convolutional neural network using squeeze and excitation mechanism,” Frontiers in Artificial Intelligence, 8:1640549, 2025.（本篇，CC BY）', 'https://doi.org/10.3389/frai.2025.1640549'],
          ['J. Hu, L. Shen, G. Sun, “Squeeze-and-Excitation Networks,” CVPR, 2018.', 'https://arxiv.org/abs/1709.01507'],
          ['K. He et al., “Deep Residual Learning for Image Recognition,” CVPR, 2016.', 'https://arxiv.org/abs/1512.03385'],
          ['R. R. Selvaraju et al., “Grad-CAM: Visual Explanations from Deep Networks,” ICCV, 2017.', 'https://arxiv.org/abs/1610.02391'],
          ['PlantVillage 資料集（論文使用的 Kaggle 版本）', 'https://www.kaggle.com/datasets/mohitsingh1804/plantvillage']
        ];
        add(body, `<ol class="ref-list abs" style="left:60px;top:130px;width:1140px;line-height:1.6;font-size:22px">${refs.map(([t, u]) => `<li style="margin-bottom:22px">${t}<a href="${u}" target="_blank" rel="noopener">${u}</a></li>`).join('')}</ol>`);
      } }
  ];
})();
