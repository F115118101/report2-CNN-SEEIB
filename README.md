# CNN-SEEIB：植物病害影像分類（第二次論文報告）

論文：Karthikeyan et al., *Enhanced plant disease classification with attention-based convolutional neural network using squeeze and excitation mechanism*, Frontiers in Artificial Intelligence 8:1640549 (2025)，[DOI](https://doi.org/10.3389/frai.2025.1640549)，CC BY。

## 看簡報

直接用瀏覽器開 `docs/index.html`，或執行 `node serve.mjs` 後開 http://127.0.0.1:4174。
實作報告的簡報是 `docs/implementation.html`（http://127.0.0.1:4174/implementation.html），也可以從論文簡報下方的「實作簡報」進入。
換頁：← →、滑鼠滾輪、拖曳下方進度條。有 ⓘ 的卡片可以點開延伸教材。

| 檔案 | 用途 |
| :--- | :--- |
| `論文講解.md` | 論文內容與技術的文字講解 |
| `CNN_SEEIB_論文介紹_第1-18頁_講稿與QA.pdf` | 這次報告的逐頁講稿、預期問題與措辭提醒 |
| `CNN_SEEIB_實作簡報_第1-16頁_講稿與QA.md`、`.pdf` | 實作報告的逐頁講稿、預期問題與措辭提醒 |
| `docs/slides.js` | 18 頁投影片的內容（改文字從這裡改） |
| `docs/labs.js` | Learning Lab 延伸教材 |
| `docs/implementation.html`、`impl-slides.js`、`impl-labs.js` | 16 頁實作簡報：外框、投影片內容、延伸教材 |
| `docs/arch3d.html` | 3D 架構圖（three.js）：逐步看形狀、數字個數、參數量怎麼變，可自由飛行；需要網路載入 three.js |
| `docs/assets/` | 論文原圖；`impl/` 是實作簡報的照片與熱力圖 |
| `implementation/model.py` | 用 PyTorch 還原模型，逐層核對參數量（需要 PyTorch） |
| `implementation/train_cnn_seeib.ipynb` | 訓練、測試、畫圖；Colab 和本機都能跑，斷線後重新執行全部儲存格即可續跑 |
| `implementation/extra_experiments.ipynb` | 補充實驗：照葉片切分、換種子、Grad-CAM（A 和 Grad-CAM 已跑完，換種子沒跑） |
| `implementation/cv_ablation.ipynb` | 交叉驗證與消融：照葉片切 5 折，比較原版、沒有 SE、少一段、多一段、拿掉支線；三人分工，支援續跑與合併 |
| `implementation/analyze_results.py` | 分析訓練結果（信賴區間、SE 差距、同葉比例） |
| `implementation/analyze_leaf.py` | 分析照葉片切分的結果 |
| `implementation/export_slides.py` | 產生實作簡報的曲線資料 `docs/impl-data.js` 和圖片 |
| `implementation/analyze_cv.py` | 交叉驗證的補充分析（差距的信賴區間、每次拿掉一折、最難的類別） |
| `implementation/results/cv/` | 5 折交叉驗證的結果，25 次訓練的原始 zip 在 `raw/` |
| `implementation/results/plantvillage/` | Colab 訓練結果，原始 zip 在 `raw/` |
| `implementation/results/plantvillage_leaf/` | 照葉片切分的訓練結果與 Grad-CAM |
| `實作簡報_報告準備.md` | 實作報告的準備：數字、措辭、預期問題 |
| `paper/paper.pdf` | 論文 PDF |

## 進度

- 已完成：還原架構，13 個部分的參數量和 Table 2 完全一致（總數 3,340,194）。論文沒寫 SE 縮減比例，反推為 r = 16。
- 已完成：訓練用的 notebook（有 SE 和沒有 SE 兩個版本）。
- 已完成：Colab 正式訓練，測試準確率有 SE 99.74%、沒有 SE 99.69%（論文 99.79%）。
- 已完成：照葉片切分重新訓練，測試準確率有 SE 99.32%、沒有 SE 98.92%。
- 已完成：實作簡報 16 頁。論文簡報（`index.html`）裡的準確率都是論文的數字，我們的結果在實作簡報。
- 已完成：5 折交叉驗證與消融實驗，5 種架構共 25 次訓練。看不出 SE、少一段、多一段和原版有差別；拿掉支線多錯 142 張（p = 0.001），但有 92 張來自同一折，證據還不穩。
