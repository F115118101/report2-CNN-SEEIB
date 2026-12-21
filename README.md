# CNN-SEEIB：植物病害影像分類（第二次論文報告）

論文：Karthikeyan et al., *Enhanced plant disease classification with attention-based convolutional neural network using squeeze and excitation mechanism*, Frontiers in Artificial Intelligence 8:1640549 (2025)，[DOI](https://doi.org/10.3389/frai.2025.1640549)，CC BY。

## 看簡報

直接用瀏覽器開 `docs/index.html`，或執行 `node serve.mjs` 後開 http://127.0.0.1:4174。
換頁：← →、滑鼠滾輪、拖曳下方進度條。有 ⓘ 的卡片可以點開延伸教材。

| 檔案 | 用途 |
| :--- | :--- |
| `論文講解.md` | 論文內容與技術的文字講解 |
| `CNN_SEEIB_論文介紹_第1-18頁_講稿與QA.pdf` | 這次報告的逐頁講稿、預期問題與措辭提醒 |
| `docs/slides.js` | 18 頁投影片的內容（改文字從這裡改） |
| `docs/labs.js` | Learning Lab 延伸教材 |
| `docs/arch3d.html` | 3D 架構圖（three.js）：逐步看形狀、數字個數、參數量怎麼變，可自由飛行；需要網路載入 three.js |
| `docs/assets/` | 論文原圖 |
| `implementation/model.py` | 用 PyTorch 還原模型，逐層核對參數量（需要 PyTorch） |
| `paper/paper.pdf` | 論文 PDF |

## 進度

- 已完成：還原架構，13 個部分的參數量和 Table 2 完全一致（總數 3,340,194）。論文沒寫 SE 縮減比例，反推為 r = 16。
- 目前簡報只講論文，上面的準確率都是論文的數字；實作結果留到下一次報告。
