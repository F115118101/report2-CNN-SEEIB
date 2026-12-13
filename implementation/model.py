"""CNN-SEEIB（Karthikeyan et al., Frontiers in AI 2025）依 Table 2 重建的 PyTorch 模型。

論文沒有公開程式碼，也沒有寫 SE 的縮減比例 r。r = 16 是從 Table 2 的參數量反推的：
只有 r = 16 時，四個 Identity Block 的參數量才會和論文完全一致。

執行 `python model.py` 會逐層比對參數量（只檢查架構，沒有訓練）。
"""
import torch
import torch.nn as nn
import torch.nn.functional as F


class SE(nn.Module):
    def __init__(self, c, r=16):
        super().__init__()
        self.fc1, self.fc2 = nn.Linear(c, c // r), nn.Linear(c // r, c)

    def forward(self, x):
        s = x.mean((2, 3))                                   # Squeeze：每個通道取平均（Eq. 3）
        z = torch.sigmoid(self.fc2(F.relu(self.fc1(s))))     # Excitation：算出每個通道的權重（Eq. 4）
        return x * z[:, :, None, None]                       # Scale：乘回特徵圖（Eq. 5）


class IdentityBlock(nn.Module):
    def __init__(self, cin, mid, out, r=16):
        super().__init__()
        self.main = nn.Sequential(
            nn.Conv2d(cin, mid, 1), nn.BatchNorm2d(mid), nn.ReLU(),
            nn.Conv2d(mid, mid, 3, padding=1), nn.BatchNorm2d(mid), nn.ReLU(),
            nn.Conv2d(mid, out, 1), nn.BatchNorm2d(out))
        self.short = nn.Sequential(nn.Conv2d(cin, out, 1), nn.BatchNorm2d(out))
        self.se = SE(out, r) if r else nn.Identity()         # r=None：沒有 SE 的 backbone（消融實驗用）

    def forward(self, x):
        return F.relu(self.se(self.main(x)) + self.short(x))


class CNNSEEIB(nn.Module):
    def __init__(self, classes=38, r=16):
        super().__init__()
        self.conv1, self.id1 = nn.Conv2d(3, 32, 3), IdentityBlock(32, 32, 64, r)
        self.conv2, self.id2 = nn.Conv2d(64, 64, 3), IdentityBlock(96, 64, 128, r)
        self.bn = nn.BatchNorm2d(128)
        self.conv3, self.id3 = nn.Conv2d(128, 128, 3), IdentityBlock(224, 128, 256, r)
        self.conv4, self.id4 = nn.Conv2d(256, 256, 3), IdentityBlock(480, 256, 512, r)
        self.fc1, self.fc2 = nn.Linear(512, 1024), nn.Linear(1024, 512)
        self.bn_fc, self.drop, self.out = nn.BatchNorm1d(512), nn.Dropout(0.2), nn.Linear(512, classes)

    @staticmethod
    def down(conv, x, pad=True):
        x = F.max_pool2d(F.relu(conv(x)), 2)
        return F.pad(x, (1, 0, 1, 0)) if pad else x

    def forward(self, x, trace=None):
        t = trace.append if trace is not None else (lambda s: None)
        c1 = self.down(self.conv1, x, pad=False); t(c1.shape)
        x = self.id1(c1); t(x.shape)
        c2 = torch.cat([self.down(self.conv2, x), F.max_pool2d(c1, 2)], 1); t(c2.shape)
        x = self.bn(self.id2(c2)); t(x.shape)
        c3 = torch.cat([self.down(self.conv3, x), F.max_pool2d(c2, 2)], 1); t(c3.shape)
        x = self.id3(c3); t(x.shape)
        c4 = torch.cat([self.down(self.conv4, x), F.max_pool2d(c3, 2)], 1); t(c4.shape)
        x = self.id4(c4).mean((2, 3)); t(x.shape)
        x = self.bn_fc(F.relu(self.fc2(F.relu(self.fc1(x)))))
        return self.out(self.drop(x))                        # logits；訓練時搭配 CrossEntropyLoss


def n_params(m):
    """和 Keras 一樣，把 BatchNorm 的移動平均也算進去。"""
    return sum(p.numel() for p in m.parameters()) + sum(
        b.numel() for k, b in m.named_buffers() if 'num_batches' not in k)


if __name__ == '__main__':
    PAPER = {'conv1': 896, 'id1': 15876, 'conv2': 36928, 'id2': 67592, 'bn': 512, 'conv3': 147584, 'id3': 278544,
             'conv4': 590080, 'id4': 1130528, 'fc1': 525312, 'fc2': 524800, 'bn_fc': 2048, 'out': 19494}
    m = CNNSEEIB()
    for k, v in PAPER.items():
        n = n_params(getattr(m, k))
        print(f'{k:6s} ours {n:>9,}  paper {v:>9,}  {"OK" if n == v else "DIFF"}')
    print(f'total  ours {n_params(m):>9,}  paper 3,340,194')
    for r in (4, 8, 16, 32):
        print(f'r={r:<3d} total {n_params(CNNSEEIB(r=r)):,}')
    print(f'no SE  total {n_params(CNNSEEIB(r=None)):,}')
    trace = []
    with torch.no_grad():
        print('output', tuple(m.eval()(torch.zeros(1, 3, 224, 224), trace).shape))
    print(*[tuple(s[1:]) for s in trace], sep='\n')
