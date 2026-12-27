"""產生實作簡報要用的資料和圖片：docs/impl-data.js、docs/assets/impl/*.jpg。

需要 data/data.zip。在 implementation/ 執行：python export_slides.py
"""
import csv
import io
import json
import os
import zipfile

from PIL import Image

OUT = "../docs/assets/impl"
os.makedirs(OUT, exist_ok=True)

# ---------- 訓練曲線（驗證準確率 % 和每個 epoch 的學習率） ----------
curves = {}
for split, folder in (("image", "plantvillage"), ("leaf", "plantvillage_leaf")):
    curves[split] = {}
    for v in ("se", "nose"):
        with open(f"results/{folder}/{v}/history.csv") as f:
            rows = list(csv.DictReader(f))
        curves[split][v] = dict(val=[round(float(r["val_acc"]) * 100, 3) for r in rows], lr=[float(r["lr"]) for r in rows])
        print(split, v, "最後 10 個 epoch 平均", round(sum(curves[split][v]["val"][-10:]) / 10, 2))
with open("../docs/impl-data.js", "w", encoding="utf-8", newline="\n") as f:
    f.write("/* 由 implementation/export_slides.py 產生，不要手動修改 */\nwindow.IMPL_CURVES = " + json.dumps(curves, separators=(",", ":")) + ";\n")

# ---------- 同一片葉子的照片 ----------
z = zipfile.ZipFile("data/data.zip")
names = {n.rsplit("___", 1)[-1]: n for n in z.namelist() if n.startswith("raw/color/") and "___" in n}


def photo(name, out, size):
    Image.open(io.BytesIO(z.read(names[name]))).convert("RGB").resize((size, size), Image.LANCZOS).save(f"{OUT}/{out}.jpg", quality=88)


# 隨機切分時，第 1 張在測試集，後 3 張在訓練集（葉片編號相同）
for leaf, files in {"grape": ["FAM_L.Blight 4852", "FAM_L.Blight 4855", "FAM_L.Blight 4854", "FAM_L.Blight 4853"],
                    "rot": ["FAM_B.Rot 3047", "FAM_B.Rot 3048", "FAM_B.Rot 3046", "FAM_B.Rot 3045"]}.items():
    for i, name in enumerate(files):
        photo(name + ".JPG", f"{leaf}{i}", 320)
# 照葉片切分時，測試集裡同一片甜椒葉（JR_73.0）的 13 張
for i in range(9089, 9102):
    photo(f"JR_B.Spot {i}.JPG", f"pepper{i}", 180)

# ---------- 從 Grad-CAM 大圖裁出單張 ----------
cam = Image.open("results/plantvillage_leaf/gradcam.png").convert("RGB")
X, Y = (20, 380, 740, 1100, 1460), (94, 481, 868, 1255)
for name, row, col in (("blight", 0, 3), ("gray", 0, 4), ("orange", 2, 1), ("target", 2, 3), ("septoria", 2, 4)):
    for k, tag in enumerate(("photo", "cam")):
        x, y = X[col], Y[row + k]
        cam.crop((x, y, x + 341, y + 341)).save(f"{OUT}/{name}_{tag}.jpg", quality=90)
