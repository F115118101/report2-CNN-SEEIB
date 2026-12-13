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
  const BLOCKS = [
    { c: 64, base: 15296, paper: 15876 }, { c: 128, base: 65408, paper: 67592 },
    { c: 256, base: 270080, paper: 278544 }, { c: 512, base: 1097216, paper: 1130528 }
  ];
  const TOTAL = 3340194, TEST_N = 5430;
  const seParams = (c, r) => 2 * c * (c / r) + c / r + c;
  const wrong = (m) => Math.round((100 - m.acc) / 100 * TEST_N);

  /* ---------- SE 示範：4 個通道、r = 2，權重是我們自己設的 ---------- */
  const MAPS = [
    [[0, .2, .1, 0, 0], [.2, 1, 1, .3, 0], [.1, 1, 1, .9, .2], [0, .4, .9, 1, .6], [0, 0, .3, .8, .5]],
    [[0, 0, .9, 0, 0], [.7, 0, .9, 0, .7], [0, .8, 1, .8, 0], [.6, 0, .9, 0, .6], [0, .7, .9, .7, 0]],
    [[1, .8, .1, .7, 1], [.7, .1, 0, .1, .8], [.2, 0, 0, 0, .2], [.6, .1, 0, 0, .5], [.9, .7, .1, .5, .9]],
    [[.1, .7, .8, .7, .1], [.8, .2, 0, .2, .8], [.9, 0, 0, 0, .9], [.8, .2, 0, .2, .8], [.1, .7, .8, .7, .1]]
  ];
  const T1 = [[5, 0, -1, 0], [-1, 1, 2, 1]], T2 = [[2, -1], [.5, .5], [-2, 1], [1, -.5]];
  function seDemo(lesion) {
    const maps = MAPS.map((m, c) => m.map((row) => row.map((v) => (c === 0 ? v * lesion : v))));
    const s = maps.map((m) => m.flat().reduce((a, b) => a + b, 0) / 25);
    const h = T1.map((w) => Math.max(0, w.reduce((a, x, i) => a + x * s[i], 0)));
    const z = T2.map((w) => 1 / (1 + Math.exp(-(w[0] * h[0] + w[1] * h[1]))));
    return { maps, s, h, z };
  }
  window.PAPER = { MODELS, BLOCKS, TOTAL, TEST_N, seParams, wrong, seDemo };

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
          add(body, `<div class="native-card" style="${box(60 + i * 400, 180, 360, 150)}text-align:center"><p class="small">${k}</p><span class="big">${a}</span><p style="margin-top:8px">${b}</p></div>`);
          if (i < 2) add(body, `<span class="abs" style="left:${426 + i * 400}px;top:230px;font-size:34px;color:#94a3b8">→</span>`);
        });
        add(body, `<div class="native-card tone-red" style="${box(60, 370, 560, 190)}"><h2>現有模型的困難</h2><ul><li>準確的模型通常很大，裝置放不下</li><li>小模型比較快，但可能不夠準</li></ul></div>`);
        add(body, `<div class="native-card tone-green" style="${box(660, 370, 560, 190)}"><h2>這篇的做法</h2><ul><li>自己設計一個小的 CNN，不用預訓練模型</li><li>加入 <b>SE 注意力</b>，讓它專注在重要的特徵</li></ul></div>`);
        add(body, `<div class="takeaway" style="top:600px">一句話：<b>小 CNN + SE 注意力</b>，準確率追上大模型</div>`);
      } },

    /* 3 資料集 */
    { phase: 'phase-one', section: '01 · 問題', title: '資料集：PlantVillage，54,305 張、38 類', source: '圖：論文 Fig. 2',
      render(body) {
        add(body, `<img class="fig abs" style="left:60px;top:130px;width:780px;height:430px" src="assets/fig02.jpg" alt="38 個類別的影像數量長條圖">`);
        add(body, `<div class="native-card" style="${box(870, 130, 350, 190)}"><h2>切分方式</h2><p>訓練 80%</p><p>驗證 10%</p><p>測試 10%（約 5,430 張）</p></div>`);
        add(body, `<div class="native-card tone-gold" data-lab="metrics" style="${box(870, 340, 350, 220)}"><h2>類別不平衡</h2><p>最多的一類約 5,500 張，最少的只有約 150 張。</p><p>所以除了準確率，還要看 Precision、Recall、F1。</p></div>`);
        add(body, `<div class="takeaway" style="top:600px">照片都在實驗室拍，<b>背景單一、光線固定</b>，比真實田間簡單</div>`);
      } },

    /* 4 架構 */
    { phase: 'phase-two', section: '02 · 方法', title: '整體架構：影像越來越小，特徵越來越多', source: '依論文 Table 2 繪製；點方塊看內容',
      render(body) {
        const ST = [
          { t: '輸入', s: '224×224×3', w: 12, h: 224, x: 70, d: ['輸入影像', 'RGB 三個通道，縮放到 224 × 224。'] },
          { t: '第 1 段', s: '111×111×64', w: 34, h: 158, x: 225, d: ['第 1 段', 'Conv 3×3（32 個）→ MaxPool → <b>Identity Block + SE</b> → 64 個通道'] },
          { t: '第 2 段', s: '55×55×128', w: 50, h: 112, x: 390, d: ['第 2 段', 'Conv 3×3（64 個）→ MaxPool → 接上前面的特徵（96）→ <b>Identity Block + SE</b> → 128 個通道'] },
          { t: '第 3 段', s: '27×27×256', w: 72, h: 78, x: 570, d: ['第 3 段', 'Conv 3×3（128 個）→ MaxPool → 接上前面的特徵（224）→ <b>Identity Block + SE</b> → 256 個通道'] },
          { t: '第 4 段', s: '13×13×512', w: 104, h: 54, x: 770, d: ['第 4 段', 'Conv 3×3（256 個）→ MaxPool → 接上前面的特徵（480）→ <b>Identity Block + SE</b> → 512 個通道'] },
          { t: 'GAP', s: '512', w: 14, h: 110, x: 985, d: ['Global Average Pooling', '每個通道取平均，13×13×512 變成 512 個數字，大幅減少後面的參數。'] },
          { t: '分類', s: '38', w: 14, h: 70, x: 1105, d: ['全連接層', 'Dense 1024 → Dense 512 → Dropout 0.2 → <b>Softmax 38 類</b>'] }
        ];
        const cy = 160, col = ['#9fb3cc', '#c78aa5', '#b76a8c', '#a54b74', '#8b2d58', '#0b9d98', '#087e79'];
        const svg = add(body, `<svg class="abs" style="left:40px;top:120px" width="1200" height="350" viewBox="0 0 1200 350">${ST.map((b, i) => {
          const y = cy - b.h / 2, o = 12, x = b.x;
          const next = ST[i + 1];
          return `<g class="stage" data-i="${i}" tabindex="0" role="button" aria-label="${b.t}">
            <polygon points="${x},${y} ${x + o},${y - o} ${x + b.w + o},${y - o} ${x + b.w},${y}" fill="${col[i]}" opacity=".55"/>
            <polygon points="${x + b.w},${y} ${x + b.w + o},${y - o} ${x + b.w + o},${y + b.h - o} ${x + b.w},${y + b.h}" fill="${col[i]}" opacity=".8"/>
            <rect class="face" x="${x}" y="${y}" width="${b.w}" height="${b.h}" fill="${col[i]}"/>
            <text x="${x + b.w / 2}" y="304" text-anchor="middle" font-size="18" font-weight="700" fill="#20314e">${b.t}</text>
            <text x="${x + b.w / 2}" y="328" text-anchor="middle" font-size="15" fill="#60708a">${b.s}</text></g>
            ${next ? `<path d="M ${x + b.w + 20} ${cy} H ${next.x - 12}" stroke="#94a3b8" stroke-width="3"/><path d="M ${next.x - 18} ${cy - 7} L ${next.x - 6} ${cy} L ${next.x - 18} ${cy + 7}" fill="#94a3b8"/>` : ''}`; }).join('')}</svg>`);
        const card = add(body, `<div class="native-card tone-teal" style="${box(60, 486, 1160, 100)}"><h2></h2><p></p></div>`);
        const pick = (i) => { svg.querySelectorAll('.stage').forEach((g, k) => g.classList.toggle('on', k === i));
          card.querySelector('h2').textContent = ST[i].d[0]; card.querySelector('p').innerHTML = ST[i].d[1]; };
        svg.querySelectorAll('.stage').forEach((g) => { const i = +g.dataset.i;
          g.addEventListener('click', () => pick(i));
          g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } }); });
        pick(2);
        add(body, `<div class="takeaway" style="top:610px">四段結構都一樣：<b>卷積 → 縮小 → Identity Block + SE</b></div>`);
      } },

    /* 5 Identity block */
    { phase: 'phase-two', section: '02 · 方法', title: 'Identity Block：留一條捷徑，梯度比較不會消失', source: '依論文 Fig. 1(c)、Table 2 繪製',
      render(body) {
        const B = (x, y, w, t, s, f, st) => `<rect x="${x}" y="${y}" width="${w}" height="70" rx="12" fill="${f}" stroke="${st}" stroke-width="2"/><text x="${x + w / 2}" y="${y + 31}" text-anchor="middle" font-size="19" font-weight="700" fill="#20314e">${t}</text><text x="${x + w / 2}" y="${y + 54}" text-anchor="middle" font-size="15" fill="#60708a">${s}</text>`;
        const A = (x1, x2, y) => `<path d="M ${x1} ${y} H ${x2 - 10}" stroke="#64748b" stroke-width="3" fill="none"/><path d="M ${x2 - 12} ${y - 7} L ${x2} ${y} L ${x2 - 12} ${y + 7}" fill="#64748b"/>`;
        add(body, `<svg class="abs" style="left:60px;top:130px" width="1160" height="260" viewBox="0 0 1160 260">
          ${B(0, 30, 120, '輸入', '特徵圖', '#f1f5fa', '#c7d4e4')}${A(120, 170, 65)}
          ${B(170, 30, 150, 'Conv 1×1', '減少通道', '#fff8df', '#d8b64c')}${A(320, 360, 65)}
          ${B(360, 30, 150, 'Conv 3×3', '抓局部特徵', '#fff8df', '#d8b64c')}${A(510, 550, 65)}
          ${B(550, 30, 150, 'Conv 1×1', '增加通道', '#fff8df', '#d8b64c')}${A(700, 740, 65)}
          ${B(740, 30, 150, 'SE', '通道加權', '#fbe9f1', '#8b2d58')}${A(890, 966, 65)}
          <circle cx="990" cy="65" r="24" fill="#fff" stroke="#c2434a" stroke-width="3"/><path d="M 978 65 H 1002 M 990 53 V 77" stroke="#c2434a" stroke-width="3"/>${A(1014, 1070, 65)}
          <text x="1115" y="60" text-anchor="middle" font-size="19" font-weight="700" fill="#20314e">ReLU</text><text x="1115" y="84" text-anchor="middle" font-size="15" fill="#60708a">輸出</text>
          <path d="M 60 100 V 205 H 360" stroke="#0b9d98" stroke-width="4" fill="none"/>${B(360, 170, 150, 'Conv 1×1', '捷徑：對齊通道', '#e9f7f5', '#0b9d98')}
          <path d="M 510 205 H 990 V 99" stroke="#0b9d98" stroke-width="4" fill="none"/><path d="M 983 101 L 990 89 L 997 101" fill="#0b9d98"/></svg>`);
        add(body, `<div class="native-card tone-gold" data-lab="conv" style="${box(60, 415, 560, 165)}"><h2>上面那條：瓶頸設計</h2><p>先用 1×1 把通道壓少，再做比較貴的 3×3，最後再放大回來。</p><p>好處是<b>省參數</b>。</p></div>`);
        add(body, `<div class="native-card tone-teal" data-lab="residual" style="${box(660, 415, 560, 165)}"><h2>下面那條：捷徑（skip connection）</h2><p>輸入可以繞過中間的卷積，直接加到輸出。</p><p>好處是<b>網路變深也比較好訓練</b>。</p></div>`);
        add(body, `<div class="takeaway" style="top:610px">這個結構來自 ResNet，論文在相加之前<b>插入了 SE</b></div>`);
      } },

    /* 6 SE 互動 */
    { phase: 'phase-two', section: '02 · 方法：SE 注意力', title: 'SE 注意力：讓網路自己決定哪個通道重要', source: '示意例子：4 個通道、r = 2，通道名稱與權重是我們設定的，不是論文數據',
      render(body) {
        const wrap = add(body, `<div class="abs" style="left:60px;top:125px;width:780px;height:540px"></div>`);
        const NAMES = ['病斑', '葉脈', '背景', '輪廓'];
        const heat = (v, k) => { const a = [241, 245, 250], b = k === 0 ? [194, 67, 74] : [47, 123, 224]; return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * Math.min(1, v))).join(',')})`; };
        function draw(les) {
          const { maps, s, z } = seDemo(les), H = 120, c = 19;
          const grid = (m, x, y, k, f) => m.map((r, i) => r.map((v, j) => `<rect x="${x + j * (c + 2)}" y="${y + i * (c + 2)}" width="${c}" height="${c}" rx="3" fill="${heat(v * f, k)}" stroke="#dfe6f0"/>`).join('')).join('');
          const bar = (v, x, y, col, max) => `<rect x="${x}" y="${y}" width="110" height="22" rx="5" fill="#eef3f9"/><rect x="${x}" y="${y}" width="${110 * Math.min(1, v / max)}" height="22" rx="5" fill="${col}"/><text x="${x + 55}" y="${y + 46}" text-anchor="middle" font-size="20" font-weight="800" fill="#20314e">${v.toFixed(2)}</text>`;
          wrap.innerHTML = `<svg width="780" height="540" viewBox="0 0 780 540">
            <g font-size="17" font-weight="700" fill="#8b2d58" text-anchor="middle"><text x="122" y="20">特徵圖</text><text x="290" y="20">① Squeeze</text><text x="432" y="20">② Excitation</text><text x="565" y="20">權重 z</text><text x="712" y="20">③ Scale</text></g>
            <rect x="372" y="44" width="120" height="476" rx="14" fill="#fbe9f1" stroke="#8b2d58" stroke-width="2"/>
            ${['FC 壓縮', 'ReLU', 'FC 還原', 'Sigmoid'].map((t, i) => `<text x="432" y="${120 + i * 112}" text-anchor="middle" font-size="18" font-weight="700" fill="#5d1c3a">${t}</text>${i < 3 ? `<text x="432" y="${178 + i * 112}" text-anchor="middle" font-size="20" fill="#b76a8c">↓</text>` : ''}`).join('')}
            ${maps.map((m, k) => { const y = 42 + k * H; return `<text x="0" y="${y + 60}" font-size="17" font-weight="700" fill="#20314e">${NAMES[k]}</text>${grid(m, 70, y, k, 1)}
              <text x="202" y="${y + 60}" font-size="20" text-anchor="middle" fill="#94a3b8">→</text>${bar(s[k], 235, y + 26, '#60708a', .6)}
              ${bar(z[k], 510, y + 26, '#8b2d58', 1)}<text x="640" y="${y + 60}" font-size="20" text-anchor="middle" fill="#94a3b8">×</text>${grid(m, 660, y, k, z[k])}`; }).join('')}</svg>`;
          const top = z.indexOf(Math.max(...z));
          note.innerHTML = `現在權重最高的是「<b>${NAMES[top]}</b>」（${z[top].toFixed(2)}），「背景」是 ${z[2].toFixed(2)}。`;
        }
        const ctl = add(body, `<div class="native-card" style="${box(870, 130, 350, 160)}"><h2>拖曳看看：病斑有多明顯？</h2><div class="ctrl"><input type="range" min="0" max="100" value="90" aria-label="病斑明顯程度"><output>90%</output></div><p class="small" style="margin-top:10px"></p></div>`);
        const note = ctl.querySelector('p');
        add(body, `<div class="native-card tone-purple" data-lab="se" style="${box(870, 310, 350, 270)}"><h2>三個步驟</h2><p><b>① Squeeze</b>：每個通道取平均，變成一個數字</p><p><b>② Excitation</b>：用兩層 FC 算出 0～1 的權重</p><p><b>③ Scale</b>：把權重乘回原本的通道</p></div>`);
        add(body, `<div class="native-card tone-teal" style="${box(870, 600, 350, 66)}padding:12px 18px"><p>重要的放大，不重要的壓低</p></div>`);
        const inp = ctl.querySelector('input'), out = ctl.querySelector('output');
        const sync = () => { out.textContent = inp.value + '%'; draw(inp.value / 100); };
        inp.addEventListener('input', sync); sync();
      } },

    /* 7 公式 */
    { phase: 'phase-two', section: '02 · 方法：SE 注意力', title: 'SE 的三條公式', source: '論文 Eq. 3–5',
      render(body) {
        const rows = [
          ['tone-blue', '① Squeeze', `s<sub>c</sub> = <span class="frac"><span>1</span><span>H × W</span></span> Σ<sub>p</sub> Σ<sub>q</sub> I<sub>c</sub>(p, q)`, '第 c 個通道所有像素的平均', 'H、W 是特徵圖的高和寬'],
          ['tone-purple', '② Excitation', `z = σ( T<sub>2</sub> · ReLU( T<sub>1</sub> · s ) )`, '兩層 FC，最後用 Sigmoid 壓到 0～1', 'T₁ 把 c 個數壓成 c / r 個，T₂ 再還原成 c 個'],
          ['tone-teal', '③ Scale', `Ĩ<sub>c</sub> = z<sub>c</sub> × I<sub>c</sub>`, '整個通道乘上同一個權重', 'z 接近 1 就保留，接近 0 就壓掉']
        ];
        rows.forEach(([tone, t, eq, a, b], i) => add(body, `<div class="native-card ${tone}" data-lab="${['se', 'sigmoid', 'se'][i]}" style="${box(60, 135 + i * 150, 1160, 132)}"><h2>${t}</h2><span class="eq abs" style="left:34px;top:58px">${eq}</span><p class="abs" style="left:590px;top:34px;width:520px">${a}</p><p class="abs small" style="left:590px;top:76px;width:520px">${b}</p></div>`));
        add(body, `<div class="takeaway" style="top:600px"><b>r 是縮減比例</b>：r 越大，SE 的參數越少。但論文沒寫 r 用多少…</div>`);
      } },

    /* 8 反推 r */
    { phase: 'phase-two', section: '02 · 方法：我們的驗證', title: '論文沒寫 r，我們從參數量反推：r = 16', source: '論文值：Table 2；我們的計算：implementation/model.py',
      render(body) {
        add(body, `<p class="native-lead">Table 2 有列出每個 Identity Block 的參數量。換不同的 r 算算看，哪個會對上？</p>`);
        const chips = add(body, `<div class="abs btn-row" style="left:60px;top:172px;align-items:center"><b style="font-size:20px;margin-right:6px">選一個 r</b>${[4, 8, 16, 32].map((r) => `<button class="chip-btn" data-r="${r}" style="font-size:20px;padding:5px 22px">${r}</button>`).join('')}</div>`);
        const tb = add(body, `<div class="abs" style="left:60px;top:232px;width:760px"></div>`);
        const res = add(body, `<div class="native-card" style="${box(860, 172, 360, 170)}"></div>`);
        add(body, `<div class="native-card tone-gold" data-lab="ratio" style="${box(860, 362, 360, 190)}"><h2>SE 很便宜</h2><p>r = 16 時，四個 SE 總共只有 44,540 個參數，約佔全部的 <b>1.3%</b>。</p></div>`);
        function pick(r) {
          chips.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.r === r));
          const ours = BLOCKS.map((b) => b.base + seParams(b.c, r)), tot = TOTAL - BLOCKS.reduce((a, b) => a + b.paper, 0) + ours.reduce((a, b) => a + b, 0);
          const ok = tot === TOTAL;
          tb.innerHTML = `<table class="tbl"><tr><th>Identity Block</th><th>通道 c</th><th>SE 參數</th><th>我們算的</th><th>論文</th><th></th></tr>${BLOCKS.map((b, i) => `<tr><td>第 ${i + 1} 個</td><td>${b.c}</td><td>${num(seParams(b.c, r))}</td><td>${num(ours[i])}</td><td>${num(b.paper)}</td><td class="${ours[i] === b.paper ? 'ok' : 'no'}">${ours[i] === b.paper ? '✓ 相同' : '✗ 不同'}</td></tr>`).join('')}<tr class="ans"><td>整個模型</td><td></td><td></td><td>${num(tot)}</td><td>${num(TOTAL)}</td><td class="${ok ? 'ok' : 'no'}">${ok ? '✓ 相同' : '✗ 不同'}</td></tr></table>`;
          res.className = 'native-card ' + (ok ? 'tone-green' : 'tone-red');
          res.innerHTML = `<h2>r = ${r}</h2><span class="big">${ok ? '完全一致' : `差 ${num(Math.abs(tot - TOTAL))}`}</span><p style="margin-top:8px">${ok ? '13 個部分的參數量全部對上' : '和論文的參數量不符'}</p>`;
        }
        chips.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(+b.dataset.r); });
        pick(4);
        add(body, `<div class="takeaway" style="top:600px">沒有公開程式碼，但<b>架構可以完整還原</b>，後續可以自己訓練</div>`);
      } },

    /* 9 訓練設定 */
    { phase: 'phase-three', section: '03 · 實驗', title: '訓練設定：大部分有寫，少數要自己決定', source: '論文 Table 3、Sec. 4.2–4.3',
      render(body) {
        add(body, `<div class="native-card" style="${box(60, 135, 560, 345)}"><h2>論文有寫的</h2><table class="tbl">${[['Optimizer', 'Adam'], ['Learning rate', '0.001，衰減 0.5'], ['Batch size', '32'], ['Epochs', '50'], ['Dropout', '0.2'], ['硬體', 'Google Colab T4 GPU']].map((r) => `<tr><td>${r[0]}</td><td><b>${r[1]}</b></td></tr>`).join('')}</table></div>`);
        add(body, `<div class="native-card tone-red" style="${box(660, 135, 560, 190)}"><h2>論文沒寫的</h2><ul><li>學習率什麼時候衰減</li><li>有沒有做資料增強</li><li>隨機種子，以及重複跑了幾次</li></ul></div>`);
        add(body, `<div class="native-card tone-purple" data-lab="ce" style="${box(660, 345, 560, 135)}"><h2>損失函數：Categorical Cross-Entropy</h2><span class="eq" style="font-size:24px">L = − <span class="frac"><span>1</span><span>N</span></span> Σ<sub>i</sub> Σ<sub>k</sub> y<sub>i,k</sub> log( ŷ<sub>i,k</sub> )</span></div>`);
        add(body, `<div class="native-card tone-blue" style="${box(60, 500, 1160, 80)}"><p>對照組：8 個常見的預訓練模型（VGG16、ResNet-50、DenseNet-121、MobileNet-V2…），用同一組超參數訓練。</p></div>`);
        add(body, `<div class="takeaway" style="top:605px">正確答案的機率給得<b>越高</b>，損失<b>越小</b></div>`);
      } },

    /* 10 準確率 */
    { phase: 'phase-three', section: '03 · 實驗', title: '結果：CNN-SEEIB 四個指標都最高', source: '論文 Table 5（PlantVillage 測試集）',
      render(body) {
        const KEYS = { acc: ['Accuracy', (m) => m.acc], p: ['Precision', (m) => m.p * 100], r: ['Recall', (m) => m.r * 100], f1: ['F1-score', (m) => m.f1 * 100] };
        let key = 'acc', zoom = true;
        const bar = add(body, `<div class="abs btn-row" style="left:60px;top:128px;width:1160px">${Object.entries(KEYS).map(([k, v]) => `<button class="chip-btn" data-k="${k}" style="font-size:18px;padding:5px 18px">${v[0]}</button>`).join('')}<button class="btn" style="margin-left:auto"></button></div>`);
        const holder = add(body, `<div class="abs" style="left:60px;top:182px"></div>`);
        function draw() {
          const lo = zoom ? 99 : 90, hi = 100, X0 = 220, W = 800, f = KEYS[key][1];
          const x = (v) => X0 + (v - lo) / (hi - lo) * W, ticks = zoom ? [99, 99.2, 99.4, 99.6, 99.8, 100] : [90, 92, 94, 96, 98, 100];
          const ms = [...MODELS].sort((a, b) => f(b) - f(a));
          holder.innerHTML = `<svg width="1160" height="410" viewBox="0 0 1160 410">${ticks.map((t) => `<line x1="${x(t)}" x2="${x(t)}" y1="0" y2="370" stroke="#e6ecf3" stroke-width="1.5"/><text x="${x(t)}" y="394" text-anchor="middle" font-size="15" fill="#60708a">${t}%</text>`).join('')}
            ${ms.map((m, i) => { const v = f(m), y = 22 + i * 41, out = v < lo, c = m.me ? '#0b9d98' : '#8da0b8';
              return `<text x="200" y="${y + 6}" text-anchor="end" font-size="18" font-weight="${m.me ? 800 : 500}" fill="${m.me ? '#087e79' : '#20314e'}">${m.n}</text>
              ${out ? `<text x="${X0 + 8}" y="${y + 6}" font-size="17" fill="#c2434a">◀ ${v.toFixed(2)}%（在範圍外）</text>` : `<line x1="${X0}" x2="${x(v)}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="3" opacity=".45"/><circle cx="${x(v)}" cy="${y}" r="${m.me ? 11 : 8}" fill="${c}"/><text x="${x(v) + 20}" y="${y + 6}" font-size="17" font-weight="700" fill="#20314e">${v.toFixed(2)}%</text>`}`; }).join('')}</svg>`;
          bar.querySelectorAll('.chip-btn').forEach((b) => b.classList.toggle('on', b.dataset.k === key));
          bar.querySelector('.btn').textContent = zoom ? '改看 90～100%' : '放大看 99～100%';
        }
        bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) key = b.dataset.k; else zoom = !zoom; draw(); });
        draw();
        add(body, `<div class="takeaway" style="top:610px">第一名沒錯，但除了 VGG16，大家都<b>超過 99%</b>，差距非常小</div>`);
      } },

    /* 11 差幾張 */
    { phase: 'phase-three', section: '03 · 實驗：我們的分析', title: '領先 0.03%，大約只差 2 張照片', source: `我們的換算：測試集以 54,305 × 10% ≈ ${num(TEST_N)} 張估計，論文沒有列出實際錯誤張數`,
      render(body) {
        add(body, `<p class="native-lead">把準確率換算成「答錯幾張」。每一格是一張答錯的照片。</p>`);
        const ms = MODELS.filter((m) => m.n !== 'VGG16').sort((a, b) => wrong(a) - wrong(b));
        add(body, `<svg class="abs" style="left:60px;top:170px" width="780" height="400" viewBox="0 0 780 400">${ms.map((m, i) => { const y = 8 + i * 47, n = wrong(m);
          return `<text x="185" y="${y + 20}" text-anchor="end" font-size="18" font-weight="${m.me ? 800 : 500}" fill="${m.me ? '#087e79' : '#20314e'}">${m.n}</text>${Array.from({ length: n }, (_, k) => `<rect x="${200 + k * 17}" y="${y + 3}" width="14" height="24" rx="3" fill="${m.me ? '#0b9d98' : '#e0898d'}"/>`).join('')}<text x="${208 + n * 17}" y="${y + 21}" font-size="18" font-weight="800" fill="#20314e">${n}</text>`; }).join('')}</svg>`);
        add(body, `<div class="native-card tone-gold" data-lab="ci" style="${box(870, 170, 350, 215)}"><h2>這樣算贏嗎？</h2><p>CNN-SEEIB 的 95% 信賴區間大約是 <b>99.63%～99.88%</b>。</p><p>DenseNet-121 的 99.76% 也在裡面。</p></div>`);
        add(body, `<div class="native-card tone-red" style="${box(870, 405, 350, 160)}"><h2>缺少重複實驗</h2><p>論文沒有報告多次訓練的平均和標準差，換個隨機種子，排名可能就變了。</p></div>`);
        add(body, `<div class="takeaway" style="top:605px">比較保守的說法：準確率和大模型<b>差不多</b>，真正的優勢是<b>小</b></div>`);
      } },

    /* 12 輕量 */
    { phase: 'phase-three', section: '03 · 實驗', title: '真正的優勢：參數少，準確率不輸大模型', source: '論文 Table 5、6。VGG16（94.94%）超出範圍，沒有畫出',
      render(body) {
        // 標籤位置：[錨點, dx, dy]
        const LB = {
          par: { 'Inception-V3': ['end', -14, 5], Xception: ['end', -14, 8], 'Inception-ResNet-V2': ['end', 12, -16] },
          ms: { 'EfficientNet-B0': ['end', -14, 6], 'Inception-ResNet-V2': ['middle', 0, -16], 'DenseNet-121': ['middle', 0, -16] }
        };
        let mode = 'par';
        const bar = add(body, `<div class="abs btn-row" style="left:60px;top:128px"><button class="chip-btn" data-m="par" style="font-size:18px;padding:5px 18px">參數量</button><button class="chip-btn" data-m="ms" style="font-size:18px;padding:5px 18px">推論時間</button></div>`);
        const holder = add(body, `<div class="abs" style="left:60px;top:178px"></div>`);
        function draw() {
          const X0 = 70, W = 680, Y0 = 350, H = 330, par = mode === 'par';
          const x = par ? (m) => X0 + Math.log(m.par / 2.5e6) / Math.log(64 / 2.5) * W : (m) => X0 + (m.ms - 60) / 24 * W;
          const y = (v) => Y0 - (v - 99.4) / .45 * H;
          const tx = par ? [3, 5, 10, 20, 50].map((v) => [x({ par: v * 1e6 }), v + 'M']) : [60, 65, 70, 75, 80].map((v) => [x({ ms: v }), v + ' ms']);
          holder.innerHTML = `<svg width="790" height="415" viewBox="0 0 790 415">${[99.4, 99.5, 99.6, 99.7, 99.8].map((v) => `<line x1="${X0}" x2="${X0 + W}" y1="${y(v)}" y2="${y(v)}" stroke="#e6ecf3" stroke-width="1.5"/><text x="${X0 - 10}" y="${y(v) + 5}" text-anchor="end" font-size="15" fill="#60708a">${v.toFixed(1)}%</text>`).join('')}
            ${tx.map(([a, t]) => `<text x="${a}" y="376" text-anchor="middle" font-size="15" fill="#60708a">${t}</text>`).join('')}
            <text x="${X0 + W / 2}" y="404" text-anchor="middle" font-size="16" font-weight="700" fill="#3c5576">← 越左邊越${par ? '小（對數刻度）' : '快'}</text>
            ${MODELS.filter((m) => m.n !== 'VGG16').map((m) => { const [an, dx, dy] = (LB[mode][m.n] || ['start', m.me ? 18 : 14, 6]); const a = x(m), b = y(m.acc);
              return `<circle cx="${a}" cy="${b}" r="${m.me ? 12 : 8}" fill="${m.me ? '#0b9d98' : '#8da0b8'}"/><text x="${a + dx}" y="${b + dy}" text-anchor="${an}" font-size="${m.me ? 18 : 15}" font-weight="${m.me ? 800 : 600}" fill="${m.me ? '#087e79' : '#40516c'}">${m.n}</text>`; }).join('')}</svg>`;
          bar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.m === mode));
        }
        bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { mode = b.dataset.m; draw(); } });
        draw();
        add(body, `<div class="native-card tone-teal" style="${box(870, 135, 350, 205)}"><h2>和 DenseNet-121 比</h2><p>參數：3.34M vs 7.08M</p><p>時間：64 ms vs 80 ms</p><p>準確率：99.79% vs 99.76%</p></div>`);
        add(body, `<div class="native-card tone-red" style="${box(870, 360, 350, 215)}"><h2>和 MobileNet-V2 比</h2><p>論文說自己的模型最小，但 Table 6 裡 MobileNet-V2 <b>更小（3.27M）也更快（62 ms）</b>。</p><p>CNN-SEEIB 贏在準確率。</p></div>`);
        add(body, `<div class="takeaway" style="top:610px">只用約一半的參數，就達到和 DenseNet-121 <b>相近的準確率</b></div>`);
      } },

    /* 13 消融 */
    { phase: 'phase-three', section: '03 · 實驗', title: '消融實驗：拿掉 SE 會怎樣？', source: '圖：論文 Fig. 9；右側數值是我們從圖上估讀的',
      render(body) {
        add(body, `<img class="fig abs" style="left:60px;top:130px;width:720px;height:455px" src="assets/fig09.jpg" alt="有無 SE 的訓練與驗證準確率曲線">`);
        add(body, `<div class="native-card tone-green" style="${box(810, 130, 410, 205)}"><h2>最後的驗證準確率</h2><table class="tbl"><tr><td>有 SE（綠色虛線）</td><td><b>約 99%</b></td></tr><tr><td>沒有 SE（紫色虛線）</td><td><b>約 97.5%</b></td></tr></table><p class="small" style="margin-top:8px">差距約 1.5 個百分點</p></div>`);
        add(body, `<div class="native-card tone-red" style="${box(810, 355, 410, 230)}"><h2>不夠嚴謹的地方</h2><ul><li>只有一張曲線圖，沒有數字表</li><li>沒有測試集的結果</li><li>圖上有 SE 的約 99%，但 Table 4 寫 99.89%，兩邊對不太起來</li></ul></div>`);
        add(body, `<div class="takeaway" style="top:610px">SE 看起來有幫助，但<b>證據偏弱</b>，這是我們實作可以補的地方</div>`);
      } },

    /* 14 泛化 */
    { phase: 'phase-three', section: '03 · 實驗', title: '換一個資料集：馬鈴薯葉，準確率 97.77%', source: '混淆矩陣：論文 Fig. 13；熱力圖：論文 Fig. 15（Grad-CAM）',
      render(body) {
        const L = ['健康', '早疫病', '晚疫病'], M = [[155, 5, 2], [0, 102, 0], [1, 1, 139]];
        add(body, `<div class="native-card" style="${box(60, 130, 480, 345)}"><h2>混淆矩陣（列：實際，欄：預測）</h2><div class="cm"><span></span>${L.map((l) => `<span>${l}</span>`).join('')}${M.map((r, i) => `<span>${L[i]}</span>${r.map((v, j) => `<b style="background:${i === j ? '#bfe6e2' : v ? '#fde1e2' : '#f4f7fb'};color:${i === j ? '#0b4f4c' : v ? '#b23a40' : '#94a3b8'}">${v}</b>`).join('')}`).join('')}</div></div>`);
        add(body, `<div class="native-card tone-red" style="${box(60, 492, 480, 96)}"><p>最常見的錯誤：把<b>健康的葉子</b>誤判成有病（7 張）</p></div>`);
        add(body, `<img class="fig abs" style="left:570px;top:130px;width:420px;height:458px" src="assets/fig15.jpg" alt="健康、早疫病、晚疫病葉片的 Grad-CAM 熱力圖">`);
        add(body, `<div class="native-card tone-purple" data-lab="gradcam" style="${box(1010, 130, 210, 220)}"><h2>Grad-CAM</h2><p>顯示模型在看哪裡，紅色代表影響最大。</p></div>`);
        add(body, `<div class="native-card tone-gold" style="${box(1010, 368, 210, 220)}"><h2>仔細看</h2><p>晚疫病那張，葉子<b>外面的背景</b>也有紅色。</p></div>`);
        add(body, `<div class="takeaway" style="top:610px">這是在新資料上<b>重新訓練</b>的結果，不是直接拿原本的模型去測</div>`);
      } },

    /* 15 問題 */
    { phase: 'phase-four', section: '04 · 評論', title: '我們在論文裡發現的問題', source: '依論文本文、Table 2、Table 6、Fig. 4–5、Fig. 13 整理',
      render(body) {
        const R = [
          ['最小的模型？', '結論說參數最少', 'MobileNet-V2 更少（3.27M vs 3.34M）'],
          ['訓練幾個 epoch？', 'Table 3 寫 50', 'Fig. 4、5 的橫軸只到 30'],
          ['馬鈴薯資料有幾張？', '寫 4,062 張', '3,251 + 416 + 405 = 4,072 張'],
          ['97.77% 是測試集？', '測試集 416 張', '混淆矩陣加起來是 405 張，等於驗證集的數量'],
          ['Pooling 的步長', 'Table 2 寫 stride = 1', '尺寸每次減半，應該是 2'],
          ['損失函數', 'Eq. 6 沒有負號', '少了負號，損失會變成負的']
        ];
        add(body, `<div class="abs" style="left:60px;top:130px;width:1160px"><table class="tbl"><tr><th style="width:250px">項目</th><th style="width:330px">論文寫的</th><th>實際對照</th></tr>${R.map((r) => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div>`);
        add(body, `<div class="native-card tone-blue" data-lab="limits" style="${box(60, 480, 1160, 100)}"><h2>更大的限制</h2><p>兩個資料集的背景都很單純，沒有在真正的田間照片上測試，實際使用時準確率可能會下降。</p></div>`);
        add(body, `<div class="takeaway" style="top:605px">多半是筆誤，<b>不影響核心方法</b>，但引用數字時要小心</div>`);
      } },

    /* 16 結論 */
    { phase: 'phase-four', section: '04 · 結論', title: '結論與我們接下來的實作', source: SRC,
      render(body) {
        add(body, `<div class="native-card tone-green" style="${box(60, 135, 560, 430)}"><h2 style="font-size:24px">這篇論文告訴我們</h2><ul style="font-size:20px;line-height:1.9"><li>小模型也能有很高的準確率</li><li>SE 只多了約 1.3% 的參數</li><li>PlantVillage 已經太簡單，大家都 99% 以上，很難分出高下</li><li>看結果時，要注意差距有沒有意義</li></ul></div>`);
        add(body, `<div class="native-card tone-blue" style="${box(660, 135, 560, 430)}"><h2 style="font-size:24px">我們的實作</h2><table class="tbl" style="font-size:19px"><tr><td>還原模型架構</td><td class="ok">✓ 完成</td></tr><tr><td>參數量逐層核對</td><td class="ok">✓ 完成</td></tr><tr><td>用 PlantVillage 訓練</td><td>預計</td></tr><tr><td>有 SE / 沒有 SE，各跑 3 次比較</td><td>預計</td></tr><tr><td>畫 Grad-CAM</td><td>預計</td></tr></table><p class="small" style="margin-top:14px">重點是補上論文缺少的消融數字。</p></div>`);
        add(body, `<div class="takeaway" style="top:600px">核心貢獻：把 <b>SE 注意力</b>放進小型 CNN，只多約 1.3% 的參數</div>`);
      } },

    /* 17 文獻 */
    { phase: 'phase-four', section: '05 · 參考文獻', title: '參考文獻',
      render(body) {
        const refs = [
          ['S. Karthikeyan et al., “Enhanced plant disease classification with attention-based convolutional neural network using squeeze and excitation mechanism,” Frontiers in Artificial Intelligence, 8:1640549, 2025.（本篇，CC BY）', 'https://doi.org/10.3389/frai.2025.1640549'],
          ['J. Hu, L. Shen, G. Sun, “Squeeze-and-Excitation Networks,” CVPR, 2018.', 'https://arxiv.org/abs/1709.01507'],
          ['K. He et al., “Deep Residual Learning for Image Recognition,” CVPR, 2016.', 'https://arxiv.org/abs/1512.03385'],
          ['R. R. Selvaraju et al., “Grad-CAM: Visual Explanations from Deep Networks,” ICCV, 2017.', 'https://arxiv.org/abs/1610.02391'],
          ['PlantVillage 資料集（論文使用的 Kaggle 版本）', 'https://www.kaggle.com/datasets/mohitsingh1804/plantvillage']
        ];
        add(body, `<ol class="ref-list abs" style="left:60px;top:140px;width:1140px;line-height:1.5">${refs.map(([t, u]) => `<li style="margin-bottom:12px">${t}<a href="${u}" target="_blank" rel="noopener">${u}</a></li>`).join('')}</ol>`);
      } }
  ];
})();
