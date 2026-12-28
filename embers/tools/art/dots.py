"""확대된 도트 그림(칸이 조금씩 흔들리고 가장자리에 잡티가 있는 것)에서 원래 도트를 되찾는다.

    python3 tools/art/dots.py 받은그림.png src/boss/snip.png [--flip] [--cell 10.6] [--colors 24]

칸 경계를 그림에서 직접 찾아 맞추고, 칸마다 평균이 아니라 가장 많이 나온 색을 쓴다. 그래서 색이 섞이거나 번지지 않는다."""
import sys
import numpy as np
from PIL import Image
MERGE = 13

def palette(a, on, k):
    """대표색을 뽑아 모든 점을 그 번호로 바꾼다. 눈동자처럼 몇 점 안 되는 색도 살아남게 넓이 대신 색의 다름을 먼저 본다"""
    p = a[on]; key = (p // 8).astype(int); key = key[:, 0] * 1024 + key[:, 1] * 32 + key[:, 2]; u, inv, n = np.unique(key, return_inverse=True, return_counts=True); m = np.array([np.bincount(inv, p[:, i]) / n for i in range(3)]).T; ok = n >= max(20, len(p) * 5e-5); q, w = m[ok], n[ok] ** .5
    c = [q[w.argmax()]]
    for _ in range(k - 1): d = np.min([((q - x) ** 2).sum(1) for x in c], 0); c.append(q[(d * w ** .5).argmax()])
    c = np.array(c)
    for _ in range(30): lab = ((q[:, None] - c[None]) ** 2).sum(2).argmin(1); c = np.array([(q[lab == i] * w[lab == i, None]).sum(0) / w[lab == i].sum() if (lab == i).any() else c[i] for i in range(len(c))])
    size = np.array([n[ok][lab == i].sum() for i in range(len(c))]); keep = []
    for i in np.argsort(-size):                                                   # 거의 같은 색은 하나로
        if size[i] and all(np.linalg.norm(c[i] - c[j]) > MERGE for j in keep): keep.append(i)
    c = c[keep]; out = np.full(on.shape, -1); out[on] = np.concatenate([((s[:, None] - c[None]) ** 2).sum(2).argmin(1) for s in np.array_split(p, max(1, len(p) // 40000))]); c = np.array([np.median(a[out == i], 0) if (out == i).any() else c[i] for i in range(len(c))]); return out, c

def cell_size(lab):
    """실루엣의 계단이 몇 점마다 꺾이는지로 칸 크기를 잰다"""
    m = lab >= 0; runs = []
    for M in (m, m.T):
        for e in (M.argmax(1), M[:, ::-1].argmax(1)):
            r = 1
            for y in range(1, len(e)):
                if abs(int(e[y]) - int(e[y - 1])) <= 2: r += 1
                else: runs.append(r); r = 1
    r = np.array([v for v in runs if 4 <= v <= 60], float); P = np.arange(5, 32, .1); k = np.maximum(1, np.round(r[:, None] / P)); s = (np.exp(-((r[:, None] - k * P) / (P * .13)) ** 2) / k).sum(0) - (r[:, None] < P * .7).sum(0) * .5; return round(float(P[s.argmax()]), 1)

def cuts(f, groups, P, prior=None, lam=6.):
    """세로 경계들. f = 색(높이 x 너비 x 3), groups = 같은 칸 줄끼리 묶은 행 범위"""
    n = f.shape[1]; S = np.array([f[a:b].sum(0) for a, b in groups]); Q = np.array([(f[a:b] ** 2).sum((0, 2)) for a, b in groups]); h = np.array([b - a for a, b in groups], float); z = lambda q: np.concatenate([np.zeros_like(q[:, :1]), np.cumsum(q, 1)], 1); S, Q = z(S), z(Q); K = lam * h.sum() * 1.0
    def cost(i, j):
        m = max(1, int(P * .12)); i2, j2 = i + m, max(i + m + 1, j - m); s = S[:, j2] - S[:, i2]; return float((Q[:, j2] - Q[:, i2] - (s ** 2).sum(1) / (h * (j2 - i2))).sum()) + K * ((j - i - P) / P) ** 2 * 60
    if prior is None:                                                            # 칸 수도 함께 찾는다
        best = np.full(n + 1, 1e18); prev = np.full(n + 1, -1); pad = int(P) + 1; best[:pad] = 0; lo, hi = max(3, int(P * .72)), int(np.ceil(P * 1.3))
        for j in range(lo, n + 1):
            for i in range(max(0, j - hi), j - lo + 1):
                v = best[i] + cost(i, j)
                if v < best[j]: best[j], prev[j] = v, i
        j = int(np.argmin(best[n - pad:])) + n - pad; out = [j]
        while prev[j] >= 0: j = int(prev[j]); out.append(j)
        return out[::-1]
    w = max(2, int(P * .55)); off = np.arange(-w, w + 1); pos = [np.clip(p + off, 0, n) for p in prior]; best = [np.abs(off) * K * .02]; back = []      # 칸 수는 그대로 두고 자리만 조금 옮긴다
    for i in range(1, len(prior)):
        b = np.full(len(off), 1e18); bk = np.zeros(len(off), int)
        for y, j in enumerate(pos[i]):
            for x, k in enumerate(pos[i - 1]):
                if j - k < P * .6 or j - k > P * 1.45: continue
                v = best[-1][x] + cost(k, j)
                if v < b[y]: b[y], bk[y] = v, x
            b[y] += abs(off[y]) * K * .02
        best.append(b); back.append(bk)
    y = int(np.argmin(best[-1])); out = [int(pos[-1][y])]
    for i in range(len(prior) - 1, 0, -1): y = back[i - 1][y]; out.append(int(pos[i - 1][y]))
    return out[::-1]

def recover(path, cell=None, colors=24, bands=8):
    im = Image.open(path).convert('RGBA'); a = np.array(im).astype(np.float64); on = a[..., 3] > 128; ys, xs = np.nonzero(on); m = 6; y0, y1, x0, x1 = max(0, ys.min() - m), min(a.shape[0], ys.max() + m), max(0, xs.min() - m), min(a.shape[1], xs.max() + m); a, on = a[y0:y1, x0:x1], on[y0:y1, x0:x1]
    lab, pal = palette(a[..., :3], on, colors); P = cell or cell_size(lab); f = np.where(on[..., None], a[..., :3], (255, 0, 255)) / 16; H, W = lab.shape; print(f'칸 크기 {P:.1f}px, 색 {len(pal)}가지')
    g = lambda c: [(p + 1, max(q - 1, p + 2)) for p, q in zip(c[:-1], c[1:])]; T = f.transpose(1, 0, 2); X = list(np.linspace(0, W, round(W / P) + 1).astype(int)); Y = list(np.linspace(0, H, round(H / P) + 1).astype(int))
    for _ in range(4): X = cuts(f, g(Y), P); Y = cuts(T, g(X), P)
    nb = max(1, (len(Y) - 1) // bands); out = np.full((len(Y) - 1, len(X) - 1), -1); err = 0                 # 띠마다 세로 경계를 따로 다듬는다
    for k in range(0, len(Y) - 1, bands):
        rows = range(k, min(k + bands, len(Y) - 1)); Xb = cuts(f, g([Y[r] for r in rows] + [Y[rows[-1] + 1]]), P, X)
        for r in rows:
            for c in range(len(X) - 1):
                q = max(1, int(P * .18)); v, n = np.unique(lab[Y[r] + q:max(Y[r + 1] - q, Y[r] + q + 1), Xb[c] + q:max(Xb[c + 1] - q, Xb[c] + q + 1)], return_counts=True); out[r, c] = v[n.argmax()]; err += 1 - n.max() / n.sum()
    rgba = np.zeros(out.shape + (4,), np.uint8); s = out >= 0; rgba[s, :3] = np.round(pal[out[s]]); rgba[s, 3] = 255
    q = np.pad(s, 1); lone = s & ~(q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]); rgba[lone] = 0; ys, xs = np.nonzero(rgba[..., 3]); rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    print(f'되찾은 크기 {rgba.shape[1]}x{rgba.shape[0]}, 칸 안의 색이 어긋난 비율 {err / s.sum() * 100:.1f}%'); return rgba

if __name__ == '__main__':
    import argparse; p = argparse.ArgumentParser(); p.add_argument('src'); p.add_argument('out'); p.add_argument('--flip', action='store_true'); p.add_argument('--cell', type=float); p.add_argument('--colors', type=int, default=24); p.add_argument('--merge', type=float, default=13); o = p.parse_args(); MERGE = o.merge
    r = recover(o.src, o.cell, o.colors); Image.fromarray(r[:, ::-1] if o.flip else r).save(o.out)
