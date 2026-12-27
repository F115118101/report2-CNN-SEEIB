/* 實作簡報內容（implementation.html）。格式和 slides.js 相同：{ phase, section, title, source, render(body) }
   phase：phase-one 問題（紫）／phase-two 做法（桃紅）／phase-three 結果（綠）／phase-four 結論（藍）
   數字來自 implementation/results/，用 analyze_results.py、analyze_leaf.py 算出；曲線在 impl-data.js。 */
(function () {
  const html = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
  const add = (body, s) => { const el = html(s); body.appendChild(el); return el; };
  const box = (x, y, w, h) => `position:absolute;left:${x}px;top:${y}px;width:${w}px;${h ? `height:${h}px;` : ''}`;
  const num = (n) => n.toLocaleString('en-US');
  // 兩個模型在每一頁都用同一個顏色
  const SE = '#0b9d98', NOSE = '#c2742e', PAPER = '#59317b';
  const IMG = 'assets/impl/';
  const chips = (items, on) => items.map(([k, t]) => `<button class="chip-btn ${k === on ? 'on' : ''}" data-k="${k}" style="font-size:18px;padding:5px 18px">${t}</button>`).join('');
  const legend = `<span style="font-size:18px;font-weight:700;margin-left:16px"><span style="color:${SE}">●</span> 有 SE　<span style="color:${NOSE}">●</span> 沒有 SE</span>`;

  /* ---------- 測試結果：錯幾張、共幾張 ---------- */
  const RES = {
    all: { image: { se: [14, 5431], nose: [17, 5431] }, leaf: { se: [38, 5629], nose: [61, 5629] } },
    known: { image: { se: [8, 4104], nose: [12, 4104] }, leaf: { se: [17, 4191], nose: [31, 4191] } }
  };
  const acc = ([k, n]) => (1 - k / n) * 100;
  /** Wilson 95% 信賴區間（準確率 %） */
  const wilson = ([k, n]) => {
    const z = 1.96, p = k / n, d = 1 + z * z / n, mid = (p + z * z / 2 / n) / d, half = z * Math.sqrt(p * (1 - p) / n + z * z / 4 / n ** 2) / d;
    return [(1 - mid - half) * 100, (1 - mid + half) * 100];
  };
  /** 逐張 McNemar 精確檢定 */
  const mcnemar = (a, b) => { const n = a + b; let c = 1, s = 0; for (let k = 0; k <= Math.min(a, b); k++) { s += c; c = c * (n - k) / (k + 1); } return Math.min(1, 2 * s / 2 ** n); };
  /** 一個 SE 的參數量：兩層全連接，c → c / r → c */
  const seParams = (c, r) => { const m = Math.floor(c / r); return c * m + m + m * c + c; };
  window.IMPL = { RES, acc, wilson, mcnemar, seParams, SE, NOSE };

  window.SLIDES = [
    /* 1 封面 */
    { phase: 'phase-one', section: '封面', title: 'CNN-SEEIB 重現實作', cover: true,
      render(body) {
        add(body, `<div class="cover-photo"><img src="assets/fig03.jpg" alt="PlantVillage 資料集的葉片樣本"></div>`);
        add(body, `<div class="slide-top-rule phase-one"></div>`);
        add(body, `<span class="cover-kicker">類神經網路 · 第二次論文報告 · 實作</span>`);
        add(body, `<h1 class="cover-title" style="font-size:50px">重現 CNN-SEEIB：<br>99.79% 可信嗎？</h1>`);
        add(body, `<p class="abs" style="left:80px;top:272px;width:630px;margin:0;font-size:20px;line-height:1.5;color:#3c4d6b">用 PyTorch 重建模型，在 PlantVillage 上訓練，再檢查準確率和 SE 的效果</p>`);
        add(body, `<p class="abs" style="left:80px;top:366px;width:630px;margin:0;font-size:16px;line-height:1.5;color:#60708a">原論文：S. Karthikeyan, R. Charan, S. Narayanan, L. Jani Anbarasi<br>Frontiers in Artificial Intelligence｜2025</p>`);
        add(body, `<div class="cover-people"><b>報告成員</b><b>指導教授</b><span>F115119104　楊晟楷</span><span>歐陽振森 教授</span><span>F115118101　李郅陞</span><span></span><span>F115119131　葉日杰</span></div>`);
        add(body, `<div class="cover-meta" style="top:630px"><span class="lc">PyTorch</span><span>54,305 張照片</span><span>4 次訓練</span><span>Colab T4</span></div>`);
      } },

    /* 2 三個問題 */
    { phase: 'phase-one', section: '01 · 問題', title: '這次實作要回答三個問題',
      render(body) {
        add(body, `<p class="native-lead">論文沒有公開程式碼，所以我們依照論文的 Table 2 自己把模型重建出來。</p>`);
        [['tone-purple', 'Q1', '能重現嗎？', '論文的測試準確率是 99.79%，我們自己訓練能不能得到相近的數字？'],
          ['tone-gold', 'Q2', '準確率可信嗎？', '同一片葉子常常拍好幾張。訓練和測試看到同一片葉子，分數會不會偏高？'],
          ['tone-teal', 'Q3', 'SE 有用嗎？', '論文說拿掉 SE 準確率會下降，但只給一張曲線圖。我們訓練兩個版本來比。']
        ].forEach(([tone, q, h, p], i) => add(body, `<div class="native-card ${tone}" style="${box(60 + i * 400, 172, 360, 270)}"><p style="font-size:34px;font-weight:800">${q}</p><h2 style="font-size:30px">${h}</h2><p>${p}</p></div>`));
        add(body, `<h2 class="abs" style="left:60px;top:470px;margin:0;font-size:24px;color:#20314e">所以我們訓練了 4 次（2 種模型 × 2 種切分）</h2>`);
        [['有 SE', '隨機切分', SE], ['沒有 SE', '隨機切分', NOSE], ['有 SE', '照葉片切分', SE], ['沒有 SE', '照葉片切分', NOSE]].forEach(([a, b, c], i) =>
          add(body, `<div class="native-card mid" style="${box(60 + i * 295, 518, 275, 104)}padding:8px 20px;border:3px solid ${c}"><p style="font-size:24px;font-weight:800;color:${c}">${a}</p><p>${b}</p></div>`));
        add(body, `<p class="abs" style="left:60px;top:636px;margin:0;font-size:18px;color:#60708a">每次 50 個 epoch，在 Colab T4 上約 1.5 小時，合計約 6 小時。</p>`);
      } },

    /* 3 重建模型 */
    { phase: 'phase-two', section: '02 · 做法', title: '重建模型：13 個部分的參數量和論文完全一致', source: '論文 Table 2 對照 implementation/model.py；BatchNorm 的移動平均也算在內（和 Keras 一樣）',
      render(body) {
        // [名稱, 論文參數量, SE 的通道數（沒有 SE 就是 0）]
        const P = [['Conv 1', 896, 0], ['Identity Block 1', 15876, 64], ['Conv 2', 36928, 0], ['Identity Block 2', 67592, 128], ['BatchNorm', 512, 0], ['Conv 3', 147584, 0], ['Identity Block 3', 278544, 256],
          ['Conv 4', 590080, 0], ['Identity Block 4', 1130528, 512], ['全連接 1024', 525312, 0], ['全連接 512', 524800, 0], ['BatchNorm', 2048, 0], ['輸出 38 類', 19494, 0]];
        let r = 16;
        const table = add(body, `<div class="abs" style="left:60px;top:120px;width:660px"></div>`);
        const ctl = add(body, `<div class="native-card tone-purple" style="${box(750, 120, 470, 300)}"><h2>論文沒寫 SE 的縮減比例 r</h2><p>換一個 r，看參數量對不對得上：</p><div class="btn-row" style="margin:14px 0">${[4, 8, 16, 32].map((v) => `<button class="chip-btn" data-r="${v}" style="font-size:20px;padding:5px 20px">r = ${v}</button>`).join('')}</div><p class="res"></p></div>`);
        add(body, `<div class="native-card" data-lab="ratio" style="${box(750, 436, 470, 236)}"><h2>這代表什麼？</h2><ul><li>四個 Identity Block 都對上，所以推論 <b>r = 16</b></li><li>參數量一致，代表層的大小相同，但<b>不能保證</b>每個細節都和作者的程式一樣</li></ul></div>`);
        function draw() {
          const ours = P.map(([, n, c]) => n - (c ? seParams(c, 16) - seParams(c, r) : 0)), sum = (a) => a.reduce((x, y) => x + y, 0), total = sum(ours), paper = sum(P.map((x) => x[1]));
          const mark = (a, b) => (a === b ? '<span class="ok">✓</span>' : `<span class="no">差 ${num(Math.abs(a - b))}</span>`);
          table.innerHTML = `<table class="tbl tight"><tr><th>部分</th><th>論文</th><th>我們</th><th style="width:130px">比對</th></tr>${P.map(([n, p, c], i) => `<tr${c ? ' style="background:#f6f2fc"' : ''}><td>${c ? `<b>${n}</b>（含 SE）` : n}</td><td>${num(p)}</td><td>${num(ours[i])}</td><td>${mark(ours[i], p)}</td></tr>`).join('')}<tr class="ans"><td>總數</td><td>${num(paper)}</td><td>${num(total)}</td><td>${mark(total, paper)}</td></tr></table>`;
          ctl.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.r === r));
          ctl.querySelector('.res').innerHTML = total === paper ? '<b style="color:#236b3c">全部一致。</b>四個 SE 合計 44,540 個參數，只占總數的 1.3%。' : `<b style="color:#c2434a">對不上：</b>總數${total > paper ? '多' : '少'}了 ${num(Math.abs(total - paper))} 個，而且四個 Identity Block 都不一樣。`;
        }
        ctl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { r = +b.dataset.r; draw(); } });
        draw();
      } },

    /* 4 設定 */
    { phase: 'phase-two', section: '02 · 做法', title: '訓練設定：論文有寫的照做，沒寫的由我們決定', source: '論文 Table 3；implementation/train_cnn_seeib.ipynb',
      render(body) {
        add(body, `<div class="native-card tone-green" style="${box(60, 120, 440, 400)}"><h2>照論文的</h2><table class="tbl roomy"><tr><td>資料</td><td><b>54,305 張、38 類</b></td></tr><tr><td>切分</td><td><b>80 / 10 / 10</b></td></tr><tr><td>輸入大小</td><td><b>224 × 224</b></td></tr><tr><td>優化器</td><td><b>Adam，0.001</b></td></tr><tr><td>批次、輪數</td><td><b>32、50 epochs</b></td></tr></table></div>`);
        add(body, `<div class="native-card" data-lab="lr" style="${box(520, 120, 700, 400)}"><h2>論文沒寫，或和論文不同的</h2><table class="tbl roomy"><tr><td>框架</td><td>論文用 Keras，我們用 <b>PyTorch</b></td></tr><tr><td>學習率何時減半</td><td>驗證 loss <b>連續超過 3 個 epoch</b> 沒進步</td></tr><tr><td>資料增強</td><td>論文沒提到，所以<b>不做</b></td></tr><tr><td>隨機種子</td><td>42，每種設定<b>各訓練 1 次</b></td></tr><tr><td>數值精度</td><td>混合精度，加快訓練</td></tr></table></div>`);
        add(body, `<div class="native-card mid tone-gold" style="${box(60, 540, 1160, 132)}"><h2>測試集只在最後用一次</h2><p>每個 epoch 都用<b>驗證集</b>評估，留下驗證準確率最高的那組權重，最後才拿去考測試集。</p></div>`);
      } },

    /* 5 訓練曲線 */
    { phase: 'phase-two', section: '02 · 做法', title: '訓練過程：兩個模型最後都收斂到 99% 以上', source: 'implementation/results/ 的 history.csv；▼ 是學習率第一次減半的 epoch',
      render(body) {
        let split = 'image', zoom = false;
        const bar = add(body, `<div class="abs btn-row" style="left:60px;top:120px;width:1160px;align-items:center"></div>`);
        const holder = add(body, `<div class="abs" style="left:60px;top:176px"></div>`);
        const c1 = add(body, `<div class="native-card tone-teal" style="${box(880, 176, 340, 200)}"></div>`);
        const c2 = add(body, `<div class="native-card tone-gold" data-lab="lr" style="${box(880, 392, 340, 280)}"></div>`);
        function draw() {
          const D = window.IMPL_CURVES[split], lo = zoom ? 97 : 75, hi = 100, X0 = 62, W = 720, Y0 = 440, H = 420;
          const x = (e) => X0 + (e - 1) / 49 * W, y = (v) => Y0 - (v - lo) / (hi - lo) * H;
          const ticks = zoom ? [97, 98, 99, 100] : [75, 80, 85, 90, 95, 100];
          const drop = (v) => D[v].lr.findIndex((l) => l < D[v].lr[0]) + 1;
          const line = (v, c) => `<polyline points="${D[v].val.map((a, i) => `${x(i + 1).toFixed(1)},${y(a).toFixed(1)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" clip-path="url(#plot)"/>`;
          const mark = (v, c, up = 0) => `<path d="M ${x(drop(v)) - 9} ${Y0 - 22 - up} h 18 l -9 14 z" fill="${c}"/><text x="${x(drop(v)) + 13}" y="${Y0 - 9 - up}" font-size="15" font-weight="700" fill="${c}">第 ${drop(v)} 個</text>`;
          holder.innerHTML = `<svg width="800" height="496" viewBox="0 0 800 496"><defs><clipPath id="plot"><rect x="${X0}" y="${Y0 - H - 4}" width="${W + 4}" height="${H + 4}"/></clipPath></defs>
            ${ticks.map((t) => `<line x1="${X0}" x2="${X0 + W}" y1="${y(t)}" y2="${y(t)}" stroke="#e6ecf3" stroke-width="1.5"/><text x="${X0 - 10}" y="${y(t) + 5}" text-anchor="end" font-size="15" fill="#60708a">${t}%</text>`).join('')}
            ${[1, 10, 20, 30, 40, 50].map((t) => `<text x="${x(t)}" y="464" text-anchor="middle" font-size="15" fill="#60708a">${t}</text>`).join('')}<text x="${X0 + W / 2}" y="490" text-anchor="middle" font-size="16" font-weight="700" fill="#3c5576">epoch（縱軸：驗證準確率）</text>
            ${line('nose', NOSE)}${line('se', SE)}${mark('nose', NOSE)}${mark('se', SE, 24)}</svg>`;
          bar.innerHTML = `${chips([['image', '隨機切分'], ['leaf', '照葉片切分']], split)}${legend}<button class="btn" data-zoom="1" style="margin-left:auto">${zoom ? '改看 75～100%' : '放大看 97～100%'}</button>`;
          const m = (v) => (D[v].val.slice(-10).reduce((a, b) => a + b, 0) / 10).toFixed(2);
          c1.innerHTML = `<h2>最後 10 個 epoch 平均</h2><p>有 SE：<b style="font-size:26px;color:#087e79">${m('se')}%</b></p><p>沒有 SE：<b style="font-size:26px;color:#a05a1c">${m('nose')}%</b></p>`;
          c2.innerHTML = split === 'image' ? `<h2>不能說是 SE 讓曲線變穩</h2><p>有 SE 的學習率第 ${drop('se')} 個 epoch 就減半，沒有 SE 的到第 ${drop('nose')} 個才減半。</p><p>學習率變小，曲線本來就會變穩。</p>` : `<h2>換一種切分，順序反過來</h2><p>這次是沒有 SE 的先減半（第 ${drop('nose')} 個），有 SE 的比較晚（第 ${drop('se')} 個）。</p><p>所以誰比較早穩定，不是固定的。</p>`;
        }
        bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.zoom) zoom = !zoom; else split = b.dataset.k; draw(); });
        draw();
      } },

    /* 6 Q1 */
    { phase: 'phase-three', section: '03 · 結果 Q1', title: 'Q1 能重現嗎？可以，99.74% 對論文的 99.79%', source: '隨機切分，測試集 5,431 張；論文數字：Table 5。橫線是 Wilson 95% 信賴區間',
      render(body) {
        const X = (v) => 200 + (v - 99.4) / .5 * 880, R = RES.all.image;
        const row = (y, n, d, c) => { const [a, b] = wilson(d); return `<text x="0" y="${y + 7}" font-size="21" font-weight="800" fill="${c}">${n}</text><line x1="${X(a)}" x2="${X(b)}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="5" opacity=".5"/><path d="M ${X(a)} ${y - 10} v 20 M ${X(b)} ${y - 10} v 20" stroke="${c}" stroke-width="4"/><circle cx="${X(acc(d))}" cy="${y}" r="11" fill="${c}"/><text x="${X(acc(d)) - 40}" y="${y - 20}" text-anchor="middle" font-size="20" font-weight="800" fill="${c}">${acc(d).toFixed(2)}%（錯 ${d[0]} 張）</text>`; };
        add(body, `<div class="native-card" data-lab="ci" style="${box(60, 120, 1160, 262)}"><svg width="1067" height="216" viewBox="0 0 1116 226">${[99.4, 99.5, 99.6, 99.7, 99.8, 99.9].map((t) => `<line x1="${X(t)}" x2="${X(t)}" y1="30" y2="192" stroke="#e6ecf3" stroke-width="1.5"/><text x="${X(t)}" y="216" text-anchor="middle" font-size="15" fill="#60708a">${t.toFixed(1)}%</text>`).join('')}
          <line x1="${X(99.79)}" x2="${X(99.79)}" y1="30" y2="192" stroke="${PAPER}" stroke-width="4" stroke-dasharray="8 5"/><text x="${X(99.79)}" y="20" text-anchor="middle" font-size="19" font-weight="800" fill="${PAPER}">論文 99.79%</text>${row(84, '我們，有 SE', R.se, SE)}${row(160, '我們，沒有 SE', R.nose, NOSE)}</svg></div>`);
        add(body, `<div class="native-card" data-lab="macro" style="${box(60, 400, 660, 272)}padding:12px 20px"><table class="tbl"><tr><th>指標</th><th>論文</th><th>我們，有 SE</th><th>我們，沒有 SE</th></tr>
          <tr class="ans"><td>準確率</td><td>99.79%</td><td>99.74%</td><td>99.69%</td></tr><tr><td>Precision</td><td>0.9970</td><td>0.9974</td><td>0.9969</td></tr><tr><td>Recall</td><td>0.9972</td><td>0.9956</td><td>0.9964</td></tr><tr><td>F1-score</td><td>0.9971</td><td>0.9965</td><td>0.9966</td></tr><tr><td>參數量</td><td>3,340,194</td><td>3,340,194</td><td>3,295,654</td></tr></table></div>`);
        add(body, `<div class="native-card tone-green" style="${box(740, 400, 480, 272)}"><h2>重現成功</h2><ul><li>和論文大約只差 <b>3 張</b>照片</li><li>論文的數字落在我們的信賴區間裡，兩邊沒有矛盾</li><li>沒有 SE 也有 99.69%，F1 還略高一點，兩者很難分高下</li></ul></div>`);
      } },

    /* 7 Q2 同一片葉子 */
    { phase: 'phase-three', section: '03 · 結果 Q2', title: 'Q2 準確率可信嗎？至少 75% 的測試照片，訓練時看過同一片葉子', source: '隨機切分；葉片編號來自 PlantVillage 原作者的 leaf-map.json。照片：PlantVillage',
      render(body) {
        add(body, `<p class="native-lead">PlantVillage 會對同一片葉子拍好幾張。隨機切分時，它們會被分到不同邊。</p>`);
        add(body, `<b class="abs" style="left:60px;top:162px;font-size:20px;color:#b8661a">測試集</b>`);
        add(body, `<b class="abs" style="left:254px;top:162px;font-size:20px;color:#3c5576">訓練集裡，同一片葉子的其他照片</b>`);
        [['grape', '葡萄葉枯病'], ['rot', '葡萄黑腐病']].forEach(([k, n], j) => [0, 1, 2, 3].forEach((i) =>
          add(body, `<img class="abs" src="${IMG}${k}${i}.jpg" alt="${n}，${i ? '訓練集' : '測試集'}的照片" style="left:${i ? 74 + i * 180 : 60}px;top:${196 + j * 182}px;width:168px;height:168px;border-radius:12px;box-sizing:border-box;border:${i ? '2px solid #cbd6e4' : '5px solid #f39a42'}">`)));
        // 測試集 5,431 張的組成
        const parts = [[4081, '#d85b61', '訓練集有同一片葉子'], [23, '#2f7d4a', '確定沒有'], [1327, '#c3cddb', '查不到葉片編號']];
        let x = 0;
        const bar = parts.map(([n, c]) => { const w = n / 5431 * 400, s = `<rect x="${x}" y="0" width="${w}" height="38" fill="${c}"/>`; x += w; return s; }).join('');
        add(body, `<div class="native-card tone-red" data-lab="leaf" style="${box(810, 162, 410, 384)}padding:16px 20px"><h2>測試集 5,431 張</h2><p style="font-size:52px;font-weight:800;line-height:1.1;color:#982f36">75.1%</p><p>和訓練集有同一片葉子</p><svg width="366" height="35" viewBox="0 0 400 38" style="margin:14px 0 8px;border-radius:8px">${bar}</svg>${parts.map(([n, c, t]) => `<p style="font-size:18px;margin-top:4px"><span style="color:${c}">■</span> ${t}：<b>${num(n)} 張</b></p>`).join('')}</div>`);
        add(body, `<div class="native-card mid tone-gold" style="${box(60, 566, 1160, 106)}padding:8px 20px"><h2 style="margin-bottom:6px">就像考試考了幾乎一樣的練習題</h2><p>查不到編號的照片也可能有同一片葉子，所以 75% 是<b>下限</b>。論文沒寫怎麼處理這件事。</p></div>`);
      } },

    /* 8 Q2 照葉片切分 */
    { phase: 'phase-three', section: '03 · 結果 Q2', title: '照葉片重新切分：準確率略降，但仍有 99.32%', source: '照葉片切分的測試集有 5,629 張，其中 4,191 張有葉片編號',
      render(body) {
        let k = 'all';
        const bar = add(body, `<div class="abs btn-row" style="left:60px;top:120px;align-items:center"></div>`);
        const holder = add(body, `<div class="abs" style="left:60px;top:176px"></div>`);
        const card = add(body, `<div class="native-card tone-teal" style="${box(840, 120, 380, 250)}"></div>`);
        add(body, `<div class="native-card" data-lab="leaf" style="${box(840, 388, 380, 156)}"><h2>怎麼切？</h2><p>同一片葉子的照片，全部放在<b>同一邊</b>，再重新訓練兩個模型。</p></div>`);
        add(body, `<div class="native-card mid tone-gold" style="${box(60, 562, 1160, 110)}padding:8px 20px"><h2 style="margin-bottom:6px">同一片葉子會讓分數偏高，但高準確率不是只靠它</h2><p>兩種切分的測試照片不同，也各只訓練一次，所以下降幅度是大概的數字。</p></div>`);
        function draw() {
          const R = RES[k], top = 1.2, H = 270, Y0 = 312, y = (v) => Y0 - v / top * H;
          const group = (x, s, name) => ['se', 'nose'].map((v, i) => { const d = R[s][v], e = d[0] / d[1] * 100, a = x + i * 130; return `<rect x="${a}" y="${y(e)}" width="110" height="${Y0 - y(e)}" rx="6" fill="${v === 'se' ? SE : NOSE}"/><text x="${a + 55}" y="${y(e) - 11}" text-anchor="middle" font-size="19" font-weight="800" fill="#20314e">錯 ${d[0]} 張</text><text x="${a + 55}" y="${Y0 + 26}" text-anchor="middle" font-size="18" font-weight="700" fill="${v === 'se' ? '#087e79' : '#a05a1c'}">${acc(d).toFixed(2)}%</text>`; }).join('') + `<text x="${x + 120}" y="${Y0 + 54}" text-anchor="middle" font-size="20" font-weight="800" fill="#20314e">${name}</text>`;
          holder.innerHTML = `<svg width="760" height="374" viewBox="0 0 760 374">${[0, .4, .8, 1.2].map((t) => `<line x1="70" x2="750" y1="${y(t)}" y2="${y(t)}" stroke="#e6ecf3" stroke-width="1.5"/><text x="60" y="${y(t) + 5}" text-anchor="end" font-size="15" fill="#60708a">${t.toFixed(1)}%</text>`).join('')}<text x="4" y="18" font-size="16" font-weight="700" fill="#3c5576">答錯的比例（越低越好）；下方是準確率</text>${group(120, 'image', '隨機切分')}${group(460, 'leaf', '照葉片切分')}</svg>`;
          bar.innerHTML = chips([['all', '全部測試照片'], ['known', '只看有葉片編號的']], k) + legend;
          const f = (v) => { const a = R.image[v], b = R.leaf[v]; return [(acc(a) - acc(b)).toFixed(1), ((b[0] / b[1]) / (a[0] / a[1])).toFixed(1)]; }, s = f('se'), n = f('nose');
          card.innerHTML = `<h2>${k === 'all' ? '準確率降不多，錯誤變多' : '最乾淨的比較'}</h2><ul><li>準確率少 <b>${s[0]}～${n[0]}</b> 個百分點</li><li>答錯的比例變成 <b>${s[1]}～${n[1]} 倍</b></li><li>${k === 'all' ? '有 SE 仍有 <b>99.32%</b>' : '保證沒有同一片葉子，有 SE 是 <b>99.59%</b>'}</li></ul>`;
        }
        bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { k = b.dataset.k; draw(); } });
        draw();
      } },

    /* 9 Q3 */
    { phase: 'phase-three', section: '03 · 結果 Q3', title: 'Q3 SE 有用嗎？兩次都錯得比較少，但還不能確定', source: 'McNemar 精確檢定；同一片葉子算一組：符號翻轉檢定，10 萬次（analyze_leaf.py）。照片：PlantVillage',
      render(body) {
        const M = { image: [9, 5, 8, '0.58'], leaf: [28, 10, 33, '0.07'] }, p = (m) => { const v = mcnemar(m[1], m[2]); return v < .01 ? v.toFixed(3) : v.toFixed(2); };
        add(body, `<div class="native-card" data-lab="pvalue" style="${box(60, 118, 630, 300)}padding:12px 20px"><table class="tbl"><tr><th>同一批測試照片</th><th>隨機切分</th><th>照葉片切分</th></tr>
          <tr><td>兩個都答錯</td><td>${M.image[0]}</td><td>${M.leaf[0]}</td></tr><tr><td>只有「有 SE」答錯</td><td>${M.image[1]}</td><td>${M.leaf[1]}</td></tr><tr><td>只有「沒有 SE」答錯</td><td>${M.image[2]}</td><td>${M.leaf[2]}</td></tr>
          <tr><td>p 值：每張照片都算獨立</td><td>${p(M.image)}</td><td><s>${p(M.leaf)}</s></td></tr><tr class="ans"><td>p 值：同一片葉子算一組</td><td>${M.image[3]}</td><td>${M.leaf[3]}</td></tr></table></div>`);
        add(body, `<div class="native-card tone-red" data-lab="group" style="${box(710, 118, 510, 300)}"><h2>為什麼 ${p(M.leaf)} 不能直接用？</h2><p>這個算法假設每張照片互相獨立。</p><p>但下面 13 張是<b>同一片甜椒葉</b>，沒有 SE 的模型一口氣錯了 11 張。</p><p>這比較像「錯了一片葉子」，不是 11 個獨立的證據。</p></div>`);
        add(body, `<p class="abs" style="left:60px;top:430px;margin:0;font-size:18px;font-weight:700;color:#20314e">同一片甜椒葉，13 張測試照片：沒有 SE <span style="color:#c2434a">錯 11 張（紅框）</span>，有 SE 全對</p>`);
        const right = [9090, 9091]; // 沒有 SE 也答對的兩張
        for (let i = 0; i < 13; i++) { const id = 9089 + i, ok = right.includes(id); add(body, `<img class="abs" src="${IMG}pepper${id}.jpg" alt="甜椒葉照片，沒有 SE 的模型${ok ? '答對' : '答錯'}" style="left:${60 + i * 89.7}px;top:464px;width:83px;height:83px;border-radius:8px;box-sizing:border-box;border:4px solid ${ok ? '#4c9b68' : '#d85b61'}">`); }
        add(body, `<div class="native-card mid tone-gold" style="${box(60, 562, 1160, 110)}padding:8px 20px"><h2 style="margin-bottom:6px">看不出 SE 有明確幫助</h2><p>兩個 p 值都沒有小於 0.05，也各只訓練一次。要多換幾個隨機種子，才能確定是不是碰巧。</p></div>`);
      } },

    /* 10 錯在哪裡 */
    { phase: 'phase-three', section: '03 · 結果', title: '錯在哪裡：玉米灰斑病和葉枯病最難分', source: '照葉片切分的測試集；照片裁自 gradcam.png，兩張都是有 SE 的模型答錯的例子',
      render(body) {
        const E = [['玉米灰斑病 → 玉米葉枯病', 7, 15], ['玉米葉枯病 → 玉米灰斑病', 6, 8], ['甜椒細菌性斑點病 → 番茄斑枯病', 0, 11], ['甜椒細菌性斑點病 → 葡萄葉枯病', 4, 4], ['番茄靶斑病 → 番茄葉蟎', 4, 3]];
        const b = (y, v, c) => `<rect x="330" y="${y}" width="${Math.max(2, v * 20)}" height="24" rx="4" fill="${c}"/><text x="${338 + Math.max(2, v * 20)}" y="${y + 19}" font-size="18" font-weight="800" fill="#20314e">${v}</text>`;
        add(body, `<div class="native-card" style="${box(60, 120, 710, 400)}padding:10px 20px"><h2 style="margin-bottom:6px">最常見的錯誤（真實 → 預測，張數）</h2><p style="font-size:18px;font-weight:700"><span style="color:${SE}">■</span> 有 SE（共錯 38 張）　<span style="color:${NOSE}">■</span> 沒有 SE（共錯 61 張）</p><svg width="648" height="296" viewBox="0 0 670 306" style="margin-top:4px">${E.map(([n, s, o], i) => `<text x="318" y="${i * 61 + 36}" text-anchor="end" font-size="18" fill="#20314e">${n}</text>${b(i * 61 + 5, s, SE)}${b(i * 61 + 31, o, NOSE)}`).join('')}</svg></div>`);
        [['gray', '灰斑病', '判成葉枯病'], ['blight', '葉枯病', '判成灰斑病']].forEach(([k, n, t], i) => {
          add(body, `<img class="abs" src="${IMG}${k}_photo.jpg" alt="玉米${n}葉片" style="left:${790 + i * 220}px;top:120px;width:210px;height:210px;border-radius:12px">`);
          add(body, `<p class="abs" style="left:${790 + i * 220}px;top:336px;width:210px;margin:0;text-align:center;font-size:18px;line-height:1.4"><b>玉米${n}</b><br><span style="color:#c2434a">${t}</span></p>`);
        });
        add(body, `<div class="native-card mid tone-blue" style="${box(790, 400, 430, 120)}"><p>兩種病都會留下褐色的長條病斑，在照片上很像。</p></div>`);
        add(body, `<div class="native-card mid tone-red" style="${box(60, 540, 1160, 132)}"><h2>整體 99% 會蓋住弱點</h2><p>玉米灰斑病有 80 張測試照片：有 SE 錯 7 張（<b>91.3%</b>），沒有 SE 錯 15 張（<b>81.3%</b>），是最差的類別。</p></div>`);
      } },

    /* 11 Grad-CAM */
    { phase: 'phase-three', section: '03 · 結果', title: '模型在看哪裡？有的看病斑，有的看背景', source: 'Grad-CAM，照葉片切分、有 SE 的模型，最後一個 Identity Block 的輸出；從 10 張裡挑出 4 張',
      render(body) {
        const G = [['septoria', '番茄斑枯病', '答對', 1], ['blight', '玉米葉枯病', '答錯，判成灰斑病', 1], ['orange', '柑橘黃龍病', '答對', 0], ['target', '番茄靶斑病', '答對', 0]];
        [['亮在病斑上', 'green', '#236b3c', 60], ['亮在葉緣、陰影或背景', 'red', '#982f36', 650]].forEach(([t, tone, c, x]) => add(body, `<div class="native-card tone-${tone}" style="${box(x, 118, 570, 432)}"><h2 class="abs" style="left:0;top:12px;width:100%;text-align:center;margin:0;color:${c}">${t}</h2></div>`));
        G.forEach(([k, n, r], i) => {
          const x = 72 + i * 278 + (i > 1 ? 34 : 0), ok = r === '答對';
          add(body, `<p class="abs" style="left:${x}px;top:166px;width:268px;margin:0;text-align:center;font-size:18px"><b>${n}</b>　<span style="color:${ok ? '#236b3c' : '#c2434a'}">${r}</span></p>`);
          add(body, `<img class="abs" src="${IMG}${k}_photo.jpg" alt="${n}原圖" style="left:${x + 49}px;top:198px;width:170px;height:170px;border-radius:10px">`);
          add(body, `<img class="abs" src="${IMG}${k}_cam.jpg" alt="${n}的 Grad-CAM 熱力圖" style="left:${x + 49}px;top:374px;width:170px;height:170px;border-radius:10px">`);
        });
        add(body, `<div class="native-card mid tone-purple" data-lab="gradcam" style="${box(60, 566, 440, 106)}padding:8px 20px"><h2 style="margin-bottom:6px">怎麼看？</h2><p>越亮，對這次預測的影響越大。</p></div>`);
        add(body, `<div class="native-card mid tone-gold" style="${box(520, 566, 700, 106)}padding:8px 20px"><h2 style="margin-bottom:6px">不能說「模型學會看病斑」</h2><p>有些照片答對了，亮的卻是葉子外面，可能借用了背景。</p></div>`);
      } },

    /* 12 結論 */
    { phase: 'phase-four', section: '04 · 結論', title: '結論：三個問題的答案', source: '數字：implementation/results/',
      render(body) {
        [['tone-purple', 'Q1 能重現嗎？', '可以', '99.74%，論文是 99.79%，大約差 3 張照片。參數量完全一致。'],
          ['tone-gold', 'Q2 準確率可信嗎？', '偏高，但幅度不大', '至少 75% 的測試照片，訓練時看過同一片葉子。重新切分後是 99.32%。'],
          ['tone-teal', 'Q3 SE 有用嗎？', '還不能確定', '兩次都錯得比較少，但不顯著（p = 0.58、0.07）。']
        ].forEach(([tone, q, a, p], i) => add(body, `<div class="native-card ${tone}" style="${box(60 + i * 400, 120, 360, 270)}"><p style="font-weight:800">${q}</p><h2 style="font-size:30px;margin:8px 0 12px">${a}</h2><p>${p}</p></div>`));
        add(body, `<div class="native-card tone-red" style="${box(60, 410, 570, 262)}"><h2>這次實作的限制</h2><ul><li>每種設定只訓練一次</li><li>沒有測試田間照片，還不能直接拿去田裡用</li><li>沒有訓練論文比較的其他 8 個模型</li><li>約 24% 的照片查不到葉片編號</li></ul></div>`);
        add(body, `<div class="native-card tone-blue" style="${box(650, 410, 570, 262)}"><h2>接下來可以做的</h2><ul><li>多換幾個隨機種子，確認 SE 的差距</li><li>照葉片切分，當成預設的做法</li><li>用去背或田間照片，檢查模型有沒有依賴背景</li><li>除了整體準確率，也看每一類的表現</li></ul></div>`);
      } },

    /* 13 文獻 */
    { phase: 'phase-four', section: '05 · 參考文獻', title: '參考文獻與程式',
      render(body) {
        const refs = [
          ['S. Karthikeyan et al., “Enhanced plant disease classification with attention-based convolutional neural network using squeeze and excitation mechanism,” Frontiers in Artificial Intelligence, 8:1640549, 2025.（重現的論文，CC BY）', 'https://doi.org/10.3389/frai.2025.1640549'],
          ['PlantVillage 資料集與葉片編號（原作者的 Hugging Face 版本）', 'https://huggingface.co/datasets/mohanty/PlantVillage'],
          ['J. Hu, L. Shen, G. Sun, “Squeeze-and-Excitation Networks,” CVPR, 2018.', 'https://arxiv.org/abs/1709.01507'],
          ['R. R. Selvaraju et al., “Grad-CAM: Visual Explanations from Deep Networks,” ICCV, 2017.', 'https://arxiv.org/abs/1610.02391'],
          ['我們的程式與訓練結果', 'https://github.com/F115118101/report2-CNN-SEEIB']
        ];
        add(body, `<ol class="ref-list abs" style="left:60px;top:130px;width:1140px;line-height:1.6;font-size:22px">${refs.map(([t, u]) => `<li style="margin-bottom:22px">${t}<a href="${u}" target="_blank" rel="noopener">${u}</a></li>`).join('')}</ol>`);
      } }
  ];
})();
