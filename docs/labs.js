/* Learning Lab：點擊投影片上有 ⓘ 的卡片後，右側抽屜顯示的延伸教材。
   每個主題：{ title, explain: HTML, widget?: (el) => void, source: HTML } */
(function () {
  const { TEST_N } = window.PAPER;
  const link = (u, t, s) => `<a class="source-link" href="${u}" target="_blank" rel="noopener">${t}<small>${s}</small></a>`;
  const THIS = (s) => link('https://doi.org/10.3389/frai.2025.1640549', 'Karthikeyan et al., 2025（本篇論文）', s);
  const SENET = link('https://arxiv.org/abs/1709.01507', 'Hu et al., Squeeze-and-Excitation Networks', 'SE 注意力的原始論文，CVPR 2018');
  const num = (n) => Math.round(n).toLocaleString('en-US');

  function slider(el, label, min, max, val, step = 1, fmt = (v) => v) {
    el.insertAdjacentHTML('beforeend', `<label>${label}：<span class="value"></span></label><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${label}">`);
    const inp = el.lastElementChild, out = inp.previousElementSibling.querySelector('.value');
    const sync = () => { out.textContent = fmt(+inp.value); };
    sync(); inp.addEventListener('input', sync);
    return { inp, get: () => +inp.value };
  }
  /** 建一個「拉桿 → 結果列」的小工具 */
  function calc(el, defs, result) {
    const w = document.createElement('div'); w.className = 'widget'; el.appendChild(w);
    const s = defs.map((d) => slider(w, ...d));
    const out = document.createElement('div'); out.style.marginTop = '14px'; w.appendChild(out);
    const draw = () => { out.innerHTML = result(...s.map((x) => x.get())).map(([a, b]) => `<div class="metric-result"><span>${a}</span><b>${b}</b></div>`).join(''); };
    s.forEach((x) => x.inp.addEventListener('input', draw)); draw();
  }

  /** 第 10 頁的兩層 FC：4 → 2 → 4 共 10 個節點。數字和投影片用的是同一組（seDemo、T₁、T₂） */
  const { seDemo, NAMES, T1, T2, SYM } = window.PAPER;
  const HID = '#3c5576', NEG = '#e07b28';
  function fcDemo(lesion = 1) {
    const d = seDemo(lesion);
    d.u = T2.map((w) => w[0] * d.h[0] + w[1] * d.h[1]);
    return d;
  }
  /** sel：選到的節點，例如 'h0'、'z2'；有選時只亮它的輸入線 */
  function fcSvg(d, sel = null, pick = false) {
    const X = [70, 223, 376], Y4 = [40, 110, 180, 250], Y2 = [110, 180], R = 21;
    const on = (layer, to) => !sel || sel === `${layer}${to}`;
    const edge = (x1, y1, x2, y2, w, lit, t) => {
      const zero = w === 0, c = zero ? '#9aa6b8' : w > 0 ? HID : NEG, op = lit ? 1 : 0.12;
      const lx = x1 + (x2 - x1) * t, ly = y1 + (y2 - y1) * t;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${zero ? 1.2 : 1 + Math.abs(w) * 0.9}" ${zero ? 'stroke-dasharray="2 4"' : w < 0 ? 'stroke-dasharray="7 4"' : ''} opacity="${op}"/>
        <g opacity="${op}"><rect x="${lx - 13}" y="${ly - 9}" width="26" height="17" rx="4" fill="#fff" stroke="${c}" stroke-width=".8"/><text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="${c}">${w}</text></g>`;
    };
    const node = (x, y, v, c, id) => {
      const lit = !sel || sel === id || (sel[0] === 'h' && id[0] === 's') || (sel[0] === 'z' && id[0] === 'h');
      return `<g ${pick && id[0] !== 's' ? `data-n="${id}" style="cursor:pointer"` : ''} opacity="${lit ? 1 : 0.35}"><circle cx="${x}" cy="${y}" r="${R}" fill="#fff" stroke="${c}" stroke-width="${sel === id ? 4 : 2.5}"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="${c}">${v}</text></g>`;
    };
    let g = '';
    T1.forEach((w, j) => w.forEach((v, i) => (g += edge(X[0] + R, Y4[i], X[1] - R, Y2[j], v, on('h', j), 0.3))));
    T2.forEach((w, i) => w.forEach((v, j) => (g += edge(X[1] + R, Y2[j], X[2] - R, Y4[i], v, on('z', i), 0.72))));
    g += d.s.map((v, i) => node(X[0], Y4[i], v.toFixed(1), SYM.s, 's' + i)).join('');
    g += d.h.map((v, j) => node(X[1], Y2[j], v.toFixed(1), HID, 'h' + j)).join('');
    g += d.z.map((v, i) => node(X[2], Y4[i], v.toFixed(2), SYM.z, 'z' + i)).join('');
    g += NAMES.map((n, i) => `<text x="${X[0] - R - 6}" y="${Y4[i] + 5}" text-anchor="end" font-size="13" fill="#60708a">${n}</text><text x="${X[2] + R + 6}" y="${Y4[i] + 5}" font-size="13" fill="#60708a">${n}</text>`).join('');
    const head = (x, t, c) => `<text x="${x}" y="300" text-anchor="middle" font-size="14" font-weight="800" fill="${c}">${t}</text>`;
    g += head(X[0], 's：4 個', SYM.s) + head(X[1], 'ReLU 後：2 個', HID) + head(X[2], 'z：4 個', SYM.z);
    g += `<text x="${(X[0] + X[1]) / 2}" y="14" text-anchor="middle" font-size="14" font-weight="800" fill="#20314e">T₁：4 → 2</text><text x="${(X[1] + X[2]) / 2}" y="14" text-anchor="middle" font-size="14" font-weight="800" fill="#20314e">T₂：2 → 4</text>`;
    return `<svg viewBox="0 0 446 312" width="100%" style="display:block;margin:6px 0 10px;overflow:visible">${g}</svg>`;
  }
  const fcLegend = `<p style="font-size:13px;color:#60708a">線越粗，權重的絕對值越大。<span style="color:${HID}">實線</span>是正的，<span style="color:${NEG}">虛線</span>是負的，<span style="color:#9aa6b8">點線</span>是 0：還是有連，只是這個例子的權重剛好是 0。</p>`;
  function fcFormula(d, id) {
    if (!id) return '<p>點中間或右邊的節點，看它是怎麼算出來的。</p>';
    const k = +id[1], neg = (x) => (x < 0 ? `(${x})` : x);
    if (id[0] === 'h') {
      const raw = d.raw[k];
      return `<div class="quote">第 ${k + 1} 個：${T1[k].map((w, i) => `${neg(w)}×<b style="color:${SYM.s}">${d.s[i].toFixed(1)}</b>`).join(' + ')} = <b>${raw.toFixed(1)}</b><br>ReLU：${raw.toFixed(1)} → <b>${d.h[k].toFixed(1)}</b></div><p>4 個輸入全部用上，每條線各乘自己的權重再加起來。</p>`;
    }
    return `<div class="quote">${NAMES[k]}：${T2[k].map((w, j) => `${neg(w)}×<b style="color:${HID}">${d.h[j].toFixed(1)}</b>`).join(' + ')} = <b>${d.u[k].toFixed(1)}</b><br>σ(${d.u[k].toFixed(1)}) = <b style="color:${SYM.z}">${d.z[k].toFixed(2)}</b></div><p>中間 2 個數都用上，再用 Sigmoid 壓到 0～1。</p>`;
  }

  window.LABS = {
    fc: {
      title: '全連接層長什麼樣子？',
      explain: `<p><b>全連接（FC）</b>：每一個輸出都和<b>每一個</b>輸入相連，每條線有一個自己的權重。這一頁的兩層 FC 畫出來就是 4 → 2 → 4，共 10 個節點：</p>
        ${fcSvg(fcDemo())}${fcLegend}
        <ul><li>第一層 4 → 2：4 × 2 = <b>8 條線</b>，把 4 個數壓成 2 個。</li><li>第二層 2 → 4：2 × 4 = <b>8 條線</b>，再放回 4 個，每個通道一個分數。</li></ul>
        <p>真實模型每個輸出節點還會多 1 個偏差（bias），這個例子省略了。</p>
        <h3>放大到真的模型</h3><p>第 2 段的 SE 是 128 → 8 → 128，形狀一模一樣，只是節點多很多：</p>
        <div class="quote">128 × 8 + 8 = 1,032<br>8 × 128 + 128 = 1,152<br>合計 <b>2,184</b> 個參數</div>
        <p>模型最後的分類頭 512 → 1024 → 512 → 38 也是全連接層，原理相同。</p>`,
      widget(el) {
        const w = document.createElement('div'); w.className = 'widget'; el.appendChild(w);
        const sl = slider(w, '病斑通道的強度（乘在病斑那張圖上）', 0, 1.5, 1, 0.1, (v) => v.toFixed(1));
        const box = document.createElement('div'); w.appendChild(box);
        let sel = 'z0';
        const draw = () => {
          const d = fcDemo(sl.get());
          box.innerHTML = fcSvg(d, sel, true) + fcFormula(d, sel);
          box.querySelectorAll('[data-n]').forEach((n) => n.addEventListener('click', () => { sel = sel === n.dataset.n ? null : n.dataset.n; draw(); }));
        };
        sl.inp.addEventListener('input', draw); draw();
        el.insertAdjacentHTML('beforeend', '<p>拉桿往左，病斑變弱，看看病斑的分數 z 怎麼跟著變。權重是示意用的，和投影片同一組。</p>');
      },
      source: THIS('Eq. 4') + SENET
    },
    conv: {
      title: '瓶頸設計為什麼省參數？',
      explain: `<p>一層卷積的參數量是：</p><div class="quote"><b>(k × k × 輸入通道 + 1) × 輸出通道</b></div>
        <p>k 是卷積核大小，+1 是偏差（bias）。通道數越多，3×3 卷積就越貴。</p>
        <p>所以先用 1×1 把通道壓少，讓 3×3 在比較少的通道上運算，最後再用 1×1 放大。</p>
        <p>例子：第 4 段輸入 480、輸出 512。直接做一層 3×3 要約 221 萬個參數；用瓶頸設計，中間壓到 256，只要約 84 萬個。</p>
        <h3>卷積後面的 BN 在做什麼？</h3><p>BN（Batch Normalization，批次正規化）對每個通道，減掉這一批照片的平均，再除以標準差，然後用兩個學出來的數 γ、β 縮放和平移：</p><div class="quote">x̂ = (x − 平均) / 標準差，輸出 = γ · x̂ + β</div>
        <p>例如 10、20、30，會先變成大約 −1.2、0、1.2。這樣每一層收到的數字範圍比較固定，訓練比較穩、比較快。</p><p>上面的參數量沒有算 BN，它只占很少。</p>`,
      widget(el) {
        calc(el, [['輸入通道', 32, 512, 480, 32], ['中間通道', 16, 512, 256, 16], ['輸出通道', 32, 512, 512, 32]], (a, m, b) => {
          const d = (9 * a + 1) * b, n = (a + 1) * m + (9 * m + 1) * m + (m + 1) * b;
          return [['直接一層 3×3', num(d)], ['1×1 → 3×3 → 1×1', num(n)], ['瓶頸 / 直接', (n / d * 100).toFixed(0) + '%']];
        });
      },
      source: THIS('Sec. 3.1.3、Table 2') + link('https://arxiv.org/abs/1512.03385', 'He et al., ResNet', '瓶頸設計與捷徑的來源，CVPR 2016')
    },
    residual: {
      title: '捷徑為什麼有用？',
      explain: `<p>反向傳播時，梯度要一層一層往前乘。如果每層都乘上小於 1 的數，傳到前面就幾乎變成 0，這就是<b>梯度消失</b>。</p>
        <p>有捷徑時，輸出是：</p><div class="quote">y = F(x) + x<br>對 x 微分：dy/dx = F′(x) + <b>1</b></div>
        <p>多出來的這個 1，讓梯度有一條不會被縮小的路可以走。</p>
        <p><b>注意：</b>這篇的捷徑上有一個 1×1 卷積和 BatchNorm，用來讓通道數對齊，所以不是完全原封不動的 x。在 ResNet 裡，這種叫 projection shortcut（常稱 Conv Block），一般說的 Identity Block 捷徑上沒有卷積。</p>`,
      widget(el) {
        calc(el, [['層數', 1, 50, 20], ['每層的 F′(x)', .1, .9, .5, .1, (v) => v.toFixed(1)]], (n, g) => [['沒有捷徑：F′ 連乘', (g ** n).toExponential(2)], ['有捷徑：至少保留的那條路', '1']]);
        el.insertAdjacentHTML('beforeend', '<p>這是簡化的例子，只用來說明連乘的效果。</p>');
      },
      source: link('https://arxiv.org/abs/1512.03385', 'He et al., ResNet', 'CVPR 2016') + THIS('Sec. 3.1.3、Fig. 1(c)')
    },
    se: {
      title: 'SE 注意力在做什麼？',
      explain: `<p>CNN 的每個<b>通道</b>可以想成一個特徵偵測器：有的找斑點，有的找葉脈，有的對背景有反應。</p>
        <p>一般的 CNN 對所有通道一視同仁。SE 多加一個小網路，<b>看過整張圖之後</b>，幫每個通道打一個 0～1 的分數。</p>
        <ul><li>同一個模型，遇到不同的照片會打出不同的分數。</li><li>它只決定「哪個通道重要」，不會決定「圖上哪個位置重要」。</li></ul>
        <h3>為什麼可以用平均代表一個通道？</h3><p>平均值高，代表這個特徵在整張圖上反應強烈。雖然會失去位置資訊，但計算很便宜。</p>
        <h3>投影片上的例子</h3><p>通道名稱（病斑、葉脈…）和權重是為了說明而設定的。真實網路的通道通常沒有這麼明確的意義。</p>`,
      source: SENET + THIS('Sec. 3.2、Eq. 3–5、Fig. 1(b)')
    },
    sigmoid: {
      title: '為什麼用 Sigmoid，不用 Softmax？',
      explain: `<p>Sigmoid 把任何數字壓到 0～1：</p><div class="quote">σ(x) = 1 / (1 + e<sup>−x</sup>)</div>
        <p>每個通道<b>各自獨立</b>打分，可以同時有好幾個通道都很重要。</p><p>Softmax 的總和固定是 1，通道之間會互相搶分數，不適合這裡。</p>
        <h3>為什麼中間要壓縮成 c / r？</h3><p>減少參數，也讓網路學到通道之間的關係。</p>`,
      widget(el) { calc(el, [['x', -6, 6, 1, .5]], (x) => [['σ(x)', (1 / (1 + Math.exp(-x))).toFixed(3)]]); },
      source: SENET + THIS('Eq. 4')
    },
    metrics: {
      title: 'Precision、Recall、F1',
      explain: `<ul><li><b>Precision</b>：模型說「有病」的，有多少真的有病？</li><li><b>Recall</b>：真的有病的，模型抓到多少？</li><li><b>F1</b>：兩者的調和平均，其中一個很低，F1 就會低。</li></ul>
        <p>資料不平衡時，準確率可能會騙人。例如 100 張裡只有 5 張有病，全部猜「健康」也有 95% 準確率，但 Recall 是 0。</p>
        <p>38 類的情況下，通常是每一類各算一次再平均。論文沒有說明它用哪一種平均方式。</p>`,
      widget(el) {
        calc(el, [['TP：有病，判有病', 0, 100, 90], ['FP：健康，判有病', 0, 100, 10], ['FN：有病，判健康', 0, 100, 20]], (tp, fp, fn) => {
          const p = tp + fp ? tp / (tp + fp) : 0, r = tp + fn ? tp / (tp + fn) : 0;
          return [['Precision', p.toFixed(3)], ['Recall', r.toFixed(3)], ['F1', (p + r ? 2 * p * r / (p + r) : 0).toFixed(3)]];
        });
      },
      source: THIS('Eq. 7–10')
    },
    ci: {
      title: '信賴區間是什麼意思？',
      explain: `<p>測試集只是所有葉片照片的一小部分。換一批照片，準確率會有一點點不同。95% 信賴區間就是用來表示這個不確定性。</p>
        <p>這裡用 Wilson 方法，以約 ${num(TEST_N)} 張測試照片計算。測試張數是我們用 10% 估的。</p>
        <p>嚴格比較兩個模型，應該看它們在<b>同一批照片</b>上各自錯在哪（例如 McNemar 檢定），但論文沒有提供逐張的預測結果。</p>`,
      widget(el) {
        calc(el, [['準確率（%）', 99, 99.99, 99.79, .01, (v) => v.toFixed(2)], ['測試張數', 500, 20000, TEST_N, 10, num]], (a, n) => {
          const p = a / 100, z2 = 3.8415, d = 1 + z2 / n, c = (p + z2 / 2 / n) / d, h = Math.sqrt(z2 * (p * (1 - p) / n + z2 / 4 / n / n)) / d;
          return [['約答錯', num((1 - p) * n) + ' 張'], ['95% 信賴區間', `${((c - h) * 100).toFixed(2)}%～${((c + h) * 100).toFixed(2)}%`]];
        });
      },
      source: THIS('Table 5 的準確率') + '<div class="source-link">信賴區間是我們自己算的<small>論文沒有提供</small></div>'
    },
    gradcam: {
      title: 'Grad-CAM 怎麼看？',
      explain: `<p>Grad-CAM 用最後一層卷積的梯度，算出圖上哪些位置對這次判斷影響最大。</p><ul><li>紅色：影響大</li><li>藍色：影響小</li></ul>
        <p>圖上的格子是 13 × 13，和第 4 段輸出的大小一樣。</p>
        <h3>為什麼背景變紅要注意？</h3><p>如果模型靠背景判斷，換到田間拍的照片就可能失準。不過這裡只有一張例子，不能直接下結論。</p>`,
      source: link('https://arxiv.org/abs/1610.02391', 'Selvaraju et al., Grad-CAM', 'ICCV 2017') + THIS('Fig. 15')
    },
    limits: {
      title: '這篇論文的限制',
      explain: `<ul><li><b>資料太乾淨：</b>論文自己也承認，PlantVillage 是實驗室環境，背景一致、光線理想。</li><li><b>沒有跨資料集測試：</b>馬鈴薯資料是重新訓練，不是拿 PlantVillage 訓練好的模型直接測。</li><li><b>沒有重複實驗：</b>看不出結果穩不穩定。</li><li><b>寫成 multi-label：</b>摘要寫 multi-label，但模型用 Softmax 選一類，實際上是 multi-class。</li><li><b>FPS 對不上：</b>64 ms 換算約 15.6 FPS，表上寫 16.5。</li></ul>`,
      source: THIS('Sec. 4.9、Table 6、Abstract')
    }
  };
})();
