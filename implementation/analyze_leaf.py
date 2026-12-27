"""分析補充實驗 A（照葉片切分）：準確率下降多少、SE 差距是否顯著、錯誤是否集中在少數葉片。

需要 data/leaf-map.json（analyze_results.py 會下載）。
在 implementation/ 執行：python analyze_leaf.py
"""
import collections
import io
import json
import re
import zipfile
from math import comb, sqrt

import numpy as np

FIRST = "results/plantvillage/raw/cnn_seeib_results.zip"
LEAF = "results/plantvillage_leaf/raw/cnn_seeib_extra_results.zip"
with open("data/leaf-map.json") as f:
    leaf_map = json.load(f)


def load(path):
    out = {}
    with zipfile.ZipFile(path) as z:
        for name in z.namelist():
            if name.endswith("predictions.npz"):
                d = dict(np.load(io.BytesIO(z.read(name))))
                out["nose" if "nose" in name else "se"] = d
    assert (out["se"]["files"] == out["nose"]["files"]).all()
    return out


def key(path):
    return path.split("/")[3].rsplit(".", 1)[0].split("___")[-1].lower().split("copy")[0].strip()


def leaf(path):
    found = leaf_map.get(key(path), [])
    if len(found) == 1:
        return found[0]
    return next((x for x in found if x.startswith(path.split("/")[2] + ":::")), None)


def wilson(k, n, z=1.96):
    p = k / n
    mid = (p + z * z / 2 / n) / (1 + z * z / n)
    half = z * sqrt(p * (1 - p) / n + z * z / 4 / n ** 2) / (1 + z * z / n)
    return f"錯 {k} / {n}  {1 - p:.2%}（{1 - mid - half:.2%} ～ {1 - mid + half:.2%}）"


def mcnemar(a, b):
    return min(1, 2 * sum(comb(a + b, k) for k in range(min(a, b) + 1)) / 2 ** (a + b))


def group_test(diff, groups, rounds=100_000):
    """同一片葉子的照片一起翻轉正負號（符號翻轉檢定），避免把同葉照片當成獨立樣本。"""
    _, g = np.unique(groups, return_inverse=True)
    s = np.bincount(g, weights=diff)
    s = s[s != 0]
    flips = np.random.default_rng(0).choice([-1, 1], size=(rounds, len(s)))
    return len(s), (np.abs(flips @ s) >= abs(s.sum())).mean()


runs = {"第一次（隨機切分）": load(FIRST), "A（照葉片切分）": load(LEAF)}
for title, r in runs.items():
    files, y = r["se"]["files"], r["se"]["y"]
    ids = [leaf(f) for f in files]
    known = np.array([i is not None for i in ids])
    wrong = {v: r[v]["probs"].argmax(1) != y for v in ("se", "nose")}
    # 沒有編號的照片：同類別、檔名編號每 40 號當一組
    num = [int((re.findall(r"\d+", key(f)) or ["0"])[-1]) // 40 for f in files]
    groups = np.array([i or f"{f.split('/')[2]}#{n}" for i, f, n in zip(ids, files, num)])
    print(f"\n===== {title}")
    for label, m in (("全部", np.ones(len(y), bool)), ("有編號", known), ("沒編號", ~known)):
        for v in ("se", "nose"):
            print(f"{label} {v:5s}{wilson(int(wrong[v][m].sum()), int(m.sum()))}")
        a, b = int((wrong["se"] & ~wrong["nose"])[m].sum()), int((wrong["nose"] & ~wrong["se"])[m].sum())
        k, p = group_test(wrong["nose"][m].astype(int) - wrong["se"][m], groups[m])
        print(f"{label} 都錯 {(wrong['se'] & wrong['nose'])[m].sum()}，只有 SE 錯 {a}，只有無 SE 錯 {b}｜"
              f"逐張 McNemar p = {mcnemar(a, b):.3f}｜按葉片分組 p = {p:.3f}（{k} 組有差異）")

cls = [f.split("/")[2] for f in files]
names = sorted({f.split("/")[2] for f in files})
print("\n== A：各類別答錯張數（有 SE／沒有 SE／測試張數）")
n = collections.Counter(cls)
e = {v: collections.Counter(c for c, w in zip(cls, wrong[v]) if w) for v in wrong}
for c in sorted(n, key=lambda c: -(e["se"][c] + e["nose"][c])):
    if e["se"][c] + e["nose"][c]:
        print(f"{e['se'][c]:3d} {e['nose'][c]:3d} {n[c]:5d}  {c}")
for v in ("se", "nose"):
    q = r[v]["probs"].argmax(1)
    pairs = collections.Counter((names[t], names[g]) for t, g in zip(y, q) if t != g)
    same = sum(k for (t, g), k in pairs.items() if t.split("___")[0] == g.split("___")[0])
    miss = sum(k for (t, g), k in pairs.items() if not t.endswith("healthy") and g.endswith("healthy"))
    print(f"\n== A {v}：同作物 {same} / {sum(pairs.values())}，有病判成健康 {miss}")
    for (t, g), k in pairs.most_common(6):
        print(f"{k:3d}  {t} → {g}")
    top = collections.Counter(groups[wrong[v]]).most_common(4)
    print("答錯最多的葉片或連號組：", [(str(g), k, int((groups == g).sum())) for g, k in top])
