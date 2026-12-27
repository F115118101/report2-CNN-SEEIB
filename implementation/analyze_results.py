"""分析 Colab 訓練結果：SE 差距的顯著性、答錯的類別、同一片葉子跨訓練集與測試集的比例。

需要 data/data.zip（notebook 會下載）和 data/leaf-map.json（沒有會自動下載）。
在 implementation/ 執行：python analyze_results.py
"""
import collections
import io
import json
import os
import urllib.request
import zipfile
from math import comb, sqrt

import numpy as np
from sklearn.model_selection import train_test_split

RESULTS = "results/plantvillage/raw/cnn_seeib_results.zip"
LEAF_MAP = "data/leaf-map.json"
LEAF_URL = "https://huggingface.co/datasets/mohanty/PlantVillage/resolve/main/leaf_grouping/leaf-map.json"

pred = {}
with zipfile.ZipFile(RESULTS) as z:
    for name in z.namelist():
        if name.endswith("predictions.npz"):
            pred[name.split("_")[0]] = dict(np.load(io.BytesIO(z.read(name))))
se, nose = pred["se"], pred["nose"]
assert (se["files"] == nose["files"]).all()
y, n = se["y"], len(se["y"])
wrong = {v: p["probs"].argmax(1) != y for v, p in pred.items()}

print("== 準確率與 95% 信賴區間（Wilson）")
for v in ("se", "nose"):
    k, z = wrong[v].sum(), 1.96
    p = k / n
    mid, half = (p + z * z / 2 / n) / (1 + z * z / n), z * sqrt(p * (1 - p) / n + z * z / 4 / n ** 2) / (1 + z * z / n)
    print(f"{v:5s} 錯 {k} / {n}  {1 - p:.2%}（{1 - mid - half:.2%} ～ {1 - mid + half:.2%}）")

a, b = int((wrong["se"] & ~wrong["nose"]).sum()), int((wrong["nose"] & ~wrong["se"]).sum())
p = min(1, 2 * sum(comb(a + b, k) for k in range(min(a, b) + 1)) / 2 ** (a + b))
print(f"== McNemar 精確檢定：都錯 {int((wrong['se'] & wrong['nose']).sum())}，只有 SE 錯 {a}，只有無 SE 錯 {b}，p = {p:.2f}")

# 重現 notebook 的切分，找出測試照片的葉子有沒有出現在訓練集
files = sorted(f for f in zipfile.ZipFile("data/data.zip").namelist() if f.startswith("raw/color/") and not f.endswith("/"))
classes = sorted({f.split("/")[2] for f in files})
labels = np.array([classes.index(f.split("/")[2]) for f in files])
train, rest = train_test_split(np.arange(len(files)), train_size=0.8, stratify=labels, random_state=42)
_, test = train_test_split(rest, test_size=0.5, stratify=labels[rest], random_state=42)
assert [files[i] for i in test] == list(se["files"]), "切分和 notebook 不一致"

print("== 答錯的類別（真實 → 預測）")
for v in ("se", "nose"):
    q = pred[v]["probs"].argmax(1)
    for (t, g), k in collections.Counter((classes[t], classes[g]) for t, g in zip(y, q) if t != g).most_common():
        print(f"{v:5s} {k}  {t} → {g}")

if not os.path.exists(LEAF_MAP):
    urllib.request.urlretrieve(LEAF_URL, LEAF_MAP)
with open(LEAF_MAP) as f:
    leaf_map = json.load(f)


def leaf(path):
    """照片 → 葉片編號；原作者的對照表查不到就回傳 None。"""
    cls, name = path.split("/")[2:4]
    key = name.rsplit(".", 1)[0].split("___")[-1].lower().split("copy")[0].strip()
    found = leaf_map.get(key, [])
    if len(found) == 1:                  # 有些類別在對照表裡名稱不同（例如 Apple___Black_rot），只有一筆就直接用
        return found[0]
    return next((x for x in found if x.startswith(cls + ":::")), None)


ids = [leaf(f) for f in files]
seen = {ids[i] for i in train} - {None}
known = np.array([ids[i] is not None for i in test])
same = np.array([ids[i] in seen for i in test])
print(f"== 葉片編號：全部 {sum(x is not None for x in ids):,} / {len(ids):,} 張查得到；測試集 {known.sum():,} / {n:,}")
print(f"測試照片中，訓練集有同一片葉子的：{same.sum():,}（占測試集 {same.mean():.1%}，占查得到的 {same.sum() / known.sum():.1%}）")
