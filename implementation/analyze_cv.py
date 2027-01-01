"""補充分析 5 折交叉驗證：差距的信賴區間、逐折準確率、收斂情況、最難的類別。

先用 cv_ablation.ipynb 的 "merge" 模式合併。讀 results/cv/raw/ 的 zip，需要 data/leaf-map.json。
在 implementation/ 執行：python analyze_cv.py
"""
import collections
import csv
import glob
import io
import json
import re
import zipfile

import numpy as np

N_FOLDS, ROUNDS = 5, 10_000
with open("data/leaf-map.json") as f:
    leaf_map = json.load(f)
key = lambda p: p.split("/")[3].rsplit(".", 1)[0].split("___")[-1].lower().split("copy")[0].strip()


def leaf(p):
    ids = leaf_map.get(key(p), [])
    return ids[0] if len(ids) == 1 else next((x for x in ids if x.startswith(p.split("/")[2] + ":::")), None)


def number(p):
    m = re.search(r"^(.*?)(\d+)(?:\.\d+)?\D*$", key(p))
    return (m.group(1), int(m.group(2)), p) if m else (key(p), 0, p)


runs = {}
for path in sorted(glob.glob("results/cv/raw/*.zip")):
    with zipfile.ZipFile(path) as z:
        for name in z.namelist():
            if name.endswith("/metrics.json"):
                job = name.split("/")[0]
                m, k = job.rsplit("-", 1)
                runs[m, int(k) - 1] = dict(metrics=json.loads(z.read(name)), pred=dict(np.load(io.BytesIO(z.read(f"{job}/predictions.npz")))),
                                           hist=list(csv.DictReader(io.StringIO(z.read(f"{job}/history.csv").decode()))))
models = [m for m in ("base", "nose", "stage3", "stage5", "nocarry") if all((m, f) in runs for f in range(N_FOLDS))]

# 和 notebook 相同的分組：有編號的用葉片，沒編號的同類別連號每 40 張一組
files = np.sort(np.concatenate([runs["base", f]["pred"]["files"] for f in range(N_FOLDS)]))
cls = np.array([p.split("/")[2] for p in files])
names = sorted(set(cls))
ids = [leaf(p) for p in files]
group = list(ids)
for c in names:
    for k, i in enumerate(sorted((i for i in np.flatnonzero(cls == c) if ids[i] is None), key=lambda i: number(files[i]))):
        group[i] = f"{c}#{k // 40}"
_, g = np.unique(group, return_inverse=True)
size = np.bincount(g)

wrong, pred = {}, {}
for m in models:
    p = [runs[m, f]["pred"] for f in range(N_FOLDS)]
    order = np.argsort(np.concatenate([x["files"] for x in p]))
    pred[m] = np.concatenate([x["pred"] for x in p])[order]
    y = np.concatenate([x["y"] for x in p])[order]
    wrong[m] = (pred[m] != y).astype(int)

print("== 每折準確率（%）、最佳 epoch、第 20 / 30 個 epoch 為止的最佳驗證準確率")
for m in models:
    r = [runs[m, f] for f in range(N_FOLDS)]
    top = lambda x, n: max(float(h["val_acc"]) for h in x["hist"][:n]) * 100
    print(f"{m:8s}", [round(x["metrics"]["accuracy"] * 100, 2) for x in r], [x["metrics"]["best_epoch"] for x in r],
          f"{np.mean([top(x, 20) for x in r]):.2f} / {np.mean([top(x, 30) for x in r]):.2f}")

print("\n== 和原版的準確率差，95% 信賴區間（以葉片為單位重抽 1 萬次，百分點）")
rng = np.random.default_rng(0)
W = {m: np.bincount(g, weights=wrong[m]) for m in models}
boot = {m: [] for m in models[1:]}
for _ in range(ROUNDS // 500):
    c = rng.multinomial(len(size), np.full(len(size), 1 / len(size)), size=500)
    for m in boot:
        boot[m].append(-(c @ (W[m] - W["base"])) / (c @ size) * 100)
for m, b in boot.items():
    lo, hi = np.percentile(np.concatenate(b), [2.5, 97.5])
    print(f"{m:8s} {-(wrong[m].mean() - wrong['base'].mean()) * 100:+.3f}（{lo:+.2f} ～ {hi:+.2f}）")

print("\n== 每次拿掉一折，差距（百分點）和 p 值（同一片葉子算一組，符號翻轉 1 萬次，沒有做 Holm 校正）")
fold = np.empty(len(files), int)
for f in range(N_FOLDS):
    fold[np.searchsorted(files, runs["base", f]["pred"]["files"])] = f
for m in models[1:]:
    out = []
    for f in range(N_FOLDS):
        keep = fold != f
        d = np.bincount(g[keep], weights=(wrong[m] - wrong["base"])[keep])
        d = d[d != 0]
        t = np.abs(rng.choice([-1, 1], (ROUNDS, len(d))) @ d)
        out.append(f"去掉第 {f + 1} 折 {-d.sum() / keep.sum() * 100:+.2f} (p={((t >= abs(d.sum())).sum() + 1) / (ROUNDS + 1):.4f})")
    print(f"{m:8s}", "、".join(out))

n_wrong = sum(wrong[m] for m in models)
print(f"\n== {len(models)} 個模型全部答錯 {(n_wrong == len(models)).sum()} 張，至少一個答錯 {(n_wrong > 0).sum()} 張")
print("\n== 最難的類別（各模型答錯率 %）")
total = collections.Counter(cls)
rate = {c: [100 * wrong[m][cls == c].mean() for m in models] for c in names}
for c in sorted(names, key=lambda c: -np.mean(rate[c]))[:7]:
    print(f"{c:55s} n={total[c]:5d}", " ".join(f"{m}={v:.1f}" for m, v in zip(models, rate[c])))
print("\n== 原版最常見的錯誤")
q, t = pred["base"], np.searchsorted(names, cls)
for (a, b), k in collections.Counter((names[a], names[b]) for a, b in zip(t, q) if a != b).most_common(6):
    print(f"{k:4d}  {a} → {b}")
