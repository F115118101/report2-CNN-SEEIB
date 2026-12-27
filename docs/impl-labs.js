/* 實作簡報的 Learning Lab。格式和 labs.js 相同：{ title, explain: HTML, widget?: (el) => void, source: HTML } */
(function () {
  const { wilson, mcnemar, seParams } = window.IMPL;
  const link = (u, t, s) => `<a class="source-link" href="${u}" target="_blank" rel="noopener">${t}<small>${s}</small></a>`;
  const THIS = (s) => link('https://doi.org/10.3389/frai.2025.1640549', 'Karthikeyan et al., 2025（重現的論文）', s);
  const OURS = (s) => `<div class="quote"><b>我們的程式</b><br>${s}</div>`;
  const num = (n) => Math.round(n).toLocaleString('en-US');

  /** 建一個「拉桿 → 結果列」的小工具；defs：[標籤, 最小, 最大, 預設, 間隔, 格式] */
  function calc(el, defs, result) {
    const w = document.createElement('div'); w.className = 'widget'; el.appendChild(w);
    const inputs = defs.map(([label, min, max, val, step = 1, fmt = (v) => v]) => {
      w.insertAdjacentHTML('beforeend', `<label>${label}：<span class="value"></span></label><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${label}">`);
      const inp = w.lastElementChild;
      return { inp, out: inp.previousElementSibling.querySelector('.value'), fmt };
    });
    const out = document.createElement('div'); out.style.marginTop = '14px'; w.appendChild(out);
    const draw = () => {
      inputs.forEach((x) => { x.out.textContent = x.fmt(+x.inp.value); });
      out.innerHTML = result(...inputs.map((x) => +x.inp.value)).map(([a, b]) => `<div class="metric-result"><span>${a}</span><b>${b}</b></div>`).join('');
    };
    inputs.forEach((x) => x.inp.addEventListener('input', draw)); draw();
  }

  window.LABS = {
    ratio: {
      title: '怎麼反推出 r = 16？',
      explain: `<p>SE 有兩層全連接：先把 c 個通道壓成 c / r 個，再放大回 c 個。參數量是：</p>
        <div class="quote">c × (c / r) + (c / r) + (c / r) × c + c</div>
        <p>第 2 段 c = 128，r = 16 時：128 × 8 + 8 + 8 × 128 + 128 = <b>2,184</b>。</p>
        <p>論文的 Table 2 有寫每個 Identity Block 的參數量。卷積和 BatchNorm 的部分可以直接算，剩下的就是 SE。我們試了 r = 4、8、16、32，只有 16 能讓四段都對上。</p>
        <h3>參數量一致，還有什麼不能確定？</h3>
        <ul><li>激活函數、相加的順序不會改變參數量</li><li>權重怎麼初始化也看不出來</li></ul><p>這些地方我們依照論文的圖和文字來做。</p>`,
      widget(el) { calc(el, [['通道數 c', 64, 512, 128, 64], ['縮減比例 r', 4, 32, 16, 4]], (c, r) => [['中間的節點數', Math.floor(c / r)], ['一個 SE 的參數量', num(seParams(c, r))]]); },
      source: THIS('Table 2') + OURS('<code>implementation/model.py</code>：執行後會逐層比對參數量') + link('https://arxiv.org/abs/1709.01507', 'Hu et al., Squeeze-and-Excitation Networks', 'SE 的原始論文，預設也是 r = 16')
    },
    lr: {
      title: '學習率什麼時候減半？',
      explain: `<p>學習率決定每次更新走多大步。太大會在最低點附近跳來跳去，所以訓練後期通常要變小。</p>
        <p>論文只寫衰減 0.5，沒寫什麼時候減。我們用的規則是：<b>驗證 loss 連續超過 3 個 epoch 沒有進步，就減半</b>。</p>
        <div class="quote"><code>ReduceLROnPlateau(opt, factor=0.5, patience=3)</code></div>
        <table><tr><th>第一次減半</th><th>有 SE</th><th>沒有 SE</th></tr><tr><td>隨機切分</td><td>第 7 個</td><td>第 28 個</td></tr><tr><td>照葉片切分</td><td>第 12 個</td><td>第 8 個</td></tr></table>
        <p>兩個模型減半的時間不同，所以比較曲線穩不穩時，不能只歸因於 SE。</p>`,
      widget(el) { calc(el, [['減半次數', 0, 8, 1]], (n) => [['學習率', (0.001 * 0.5 ** n).toPrecision(3)]]); },
      source: THIS('Table 3') + OURS('<code>train_cnn_seeib.ipynb</code> 第 5 節；每個 epoch 的學習率在 <code>history.csv</code>')
    },
    ci: {
      title: '信賴區間是什麼？',
      explain: `<p>測試集只是所有可能照片中的一部分。換一批照片，準確率會稍微不同。95% 信賴區間用來表示這種不確定的範圍。</p>
        <p>有 SE 的模型錯 14 / 5,431 張，準確率 99.74%，區間是 <b>99.57%～99.85%</b>。論文的 99.79% 在裡面，所以沒有矛盾。</p>
        <h3>它沒有包含什麼？</h3><ul><li>換隨機種子重新訓練的差異</li><li>同一片葉子的照片很像，不是完全獨立，所以真正的範圍可能更寬</li></ul>`,
      widget(el) { calc(el, [['答錯張數', 0, 100, 14], ['測試張數', 500, 10000, 5431, 1, num]], (k, n) => { const [a, b] = wilson([k, n]); return [['準確率', ((1 - k / n) * 100).toFixed(2) + '%'], ['95% 信賴區間', `${a.toFixed(2)}%～${b.toFixed(2)}%`]]; }); },
      source: OURS('<code>analyze_results.py</code>：Wilson 信賴區間')
    },
    macro: {
      title: 'Precision、Recall 是怎麼平均的？',
      explain: `<p>38 類各自算出一個 Precision、Recall、F1，再直接取平均，這叫 <b>macro 平均</b>。每一類不管照片多少，影響都一樣大。</p>
        <p>準確率則是每張照片影響一樣大。所以兩者的排名可能不同：有 SE 的準確率較高，但沒有 SE 的 F1 略高（0.9966 對 0.9965）。</p>
        <h3>和論文比要注意</h3><ul><li>論文沒寫是不是 macro 平均，所以只能大致比較。</li><li>論文的正文和 Table 5 把 Precision、Recall 寫反了，這裡採用 Table 5。</li></ul>`,
      source: THIS('Table 5') + OURS('<code>train_cnn_seeib.ipynb</code> 第 6 節')
    },
    leaf: {
      title: '怎麼照葉片切分？',
      explain: `<p>資料集原作者提供一份對照表，記錄每張照片拍的是哪一片葉子。</p>
        <ol><li>查得到編號的照片（約 76%）：同一片葉子當成一組。</li><li>查不到的（約 24%）：同一類裡，檔名編號連續的 40 張當成一組。</li><li>整組一起分到訓練、驗證或測試，每一類仍大約是 80 / 10 / 10。</li></ol>
        <p>因為整組一起分，測試集變成 5,629 張，比隨機切分的 5,431 張多一點。</p>
        <h3>為什麼要另外看「有編號的」？</h3><p>有編號的照片可以<b>保證</b>沒有同一片葉子。沒有編號的只是用檔名猜，仍可能有少量重複。</p>
        <h3>為什麼不一開始就這樣切？</h3><p>我們先照論文的描述重現，訓練完才檢查出這個問題，所以再訓練一次。</p>`,
      source: link('https://huggingface.co/datasets/mohanty/PlantVillage', 'PlantVillage（原作者）', 'leaf_grouping/leaf-map.json') + OURS('<code>extra_experiments.ipynb</code> 的 <code>split_by_leaf()</code>')
    },
    pvalue: {
      title: 'p 值是什麼意思？',
      explain: `<p>兩個模型考同一份考卷。兩個都對或都錯的題目分不出高下，所以只看<b>只有一個答錯</b>的照片。</p>
        <p>如果兩個模型一樣好，這些照片應該大約各半，就像丟硬幣。p 值就是：假設一樣好，光靠運氣出現這麼大（或更大）差距的機率。</p>
        <div class="quote">隨機切分：5 張對 8 張，p = <b>0.58</b>。<br>就像丟 13 次硬幣出現 5 比 8，很常見。</div>
        <p>習慣上 p 小於 0.05 才說「顯著」。</p>
        <h3>常見的誤解</h3><p>p = 0.58 <b>不代表</b>「兩個模型有 58% 的機率一樣好」，也不代表 SE 沒有用，只是證據還不夠。</p>`,
      widget(el) {
        calc(el, [['只有「有 SE」答錯', 0, 40, 5], ['只有「沒有 SE」答錯', 0, 40, 8]], (a, b) => { const p = mcnemar(a, b); return [['p 值（每張照片都算獨立）', p < .001 ? '< 0.001' : p.toFixed(3)], ['小於 0.05？', p < .05 ? '是' : '否']]; });
        el.insertAdjacentHTML('beforeend', '<p>把數字改成 10 和 33，就是照葉片切分的情況。</p>');
      },
      source: OURS('<code>analyze_results.py</code>、<code>analyze_leaf.py</code>：McNemar 精確檢定')
    },
    group: {
      title: '同一片葉子算一組，怎麼算？',
      explain: `<p>同一片葉子的照片常常一起對、一起錯。把它們當成獨立的，等於把同一個證據重複算很多次。</p>
        <ol><li>每一片葉子算出兩個模型錯的張數差多少。</li><li>假設兩個模型一樣好，每一片葉子的差距是正是負都有可能，所以隨機翻轉正負號。</li><li>重複 10 萬次，看有多少次的總差距和實際一樣大或更大。</li></ol>
        <table><tr><th>照葉片切分</th><th>逐張</th><th>按葉片分組</th></tr><tr><td>全部照片</td><td>0.001</td><td><b>0.07</b></td></tr><tr><td>只看有編號的</td><td>0.009</td><td><b>0.25</b></td></tr></table>
        <p>真正有差異的只有 20 組，樣本其實不多。</p><p>只看有編號的照片，拿掉那片甜椒葉後，兩個模型是錯 17 張對 20 張。</p>`,
      source: OURS('<code>analyze_leaf.py</code> 的 <code>group_test()</code>')
    },
    gradcam: {
      title: 'Grad-CAM 怎麼算出來的？',
      explain: `<ol><li>取最後一個 Identity Block 的輸出：512 張 13 × 13 的特徵圖。</li><li>算出每張特徵圖對預測類別的影響（梯度的平均），當成權重。</li><li>加權相加，負的變成 0，再放大到 224 × 224。</li></ol>
        <h3>看圖時要注意</h3><ul><li>特徵圖只有 13 × 13，放大後位置只是大概。</li><li>每張圖各自調整亮度，不同照片的亮度不能互相比較。</li><li>我們只看了 10 張，只能當例子，不能代表全部。</li></ul>
        <p>PlantVillage 的背景很單純。要確認模型有沒有依賴背景，需要用去背或田間的照片測試。</p>`,
      source: link('https://arxiv.org/abs/1610.02391', 'Selvaraju et al., Grad-CAM', 'ICCV 2017') + OURS('<code>extra_experiments.ipynb</code> 的 <code>grad_cam()</code>；完整 10 張在 <code>results/plantvillage_leaf/gradcam.png</code>')
    }
  };
})();
