"""시작 화면. 받은 그림(src/title.png, 1672x941)을 게임의 도트 크기(640x360)로 되돌린다.
칸마다 원본에 실제로 있는 색 하나만 고르고 섞지 않는다. 경계에 걸쳐 반반인 칸만 위아래·양옆의 선을 따라간다."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from draw import SRC
from text import DIR
W, H = 640, 360
FULL_W, FULL_H, PX, PY = 960, 480, 160, 120                                   # 넓거나 높은 화면에서 이어 보일 바깥 자리까지

def dots(a, tau=15., keep=.13):
    h, w = a.shape[:2]
    def cells(n, N):
        e = np.linspace(0, N, n + 1); i = np.floor(e[:-1]).astype(int)[:, None] + np.arange(4); return i.clip(0, N - 1), (np.minimum(i + 1, e[1:, None]) - np.maximum(i, e[:-1, None])).clip(0)
    yi, wy = cells(H, h); xi, wx = cells(W, w); c = a[yi[:, None, :, None], xi[None, :, None, :]].reshape(H, W, 16, 3); wt = (wy[:, None, :, None] * wx[None, :, None, :]).reshape(H, W, 16); wt[wt < .12] = 0
    s = np.empty((H, W, 16), np.float32)
    for j in range(H): s[j] = (np.exp(-(((c[j, :, :, None] - c[j, :, None]) ** 2).sum(-1)) / tau ** 2) * wt[j, :, None]).sum(-1)
    s[wt == 0] = -1; pick = lambda q: np.take_along_axis(c, q.argmax(-1)[..., None, None], 2)[:, :, 0]; out = pick(s); tot = wt.sum(-1)[..., None]
    for _ in range(3):
        n = np.pad(out, ((1, 1), (1, 1), (0, 0)), 'edge'); q = s.copy()
        for o in (n[:-2, 1:-1], n[2:, 1:-1], n[1:-1, :-2], n[1:-1, 2:]): q += keep * tot * np.exp(-((c - o[:, :, None]) ** 2).sum(-1) / 40. ** 2)
        q[wt == 0] = -1; out = pick(q)
    return out

def grow(m, n):
    for _ in range(n): p = np.pad(m, 1); m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m
def box(m, x0, y0, x1, y1): q = np.zeros_like(m); q[y0:y1, x0:x1] = m[y0:y1, x0:x1]; return q
def wall(a, m):
    """글자 뒤의 타일 벽을 다시 놓는다. 위아래의 벽 색을 잇고, 가로 줄눈은 원래 기울기대로 긋는다"""
    a = a.copy(); lit = a.sum(-1)
    for x in np.nonzero(m.any(0))[0]:
        ys = np.nonzero(m[:, x])[0]
        for g in np.split(ys, np.nonzero(np.diff(ys) > 1)[0] + 1):
            t, b = g[0], g[-1]; up = [y for y in range(t - 9, t) if not m[y, x]]; dn = [y for y in range(b + 1, b + 10) if not m[y, x]]; mid = lambda q: a[sorted(q, key=lambda y: lit[y, x])[len(q) * 2 // 3], x]
            A, B = mid(up), mid(dn)
            for y in g: a[y, x] = np.round(A + (B - A) * (0 if y - t < (b - t) / 2 else 1) if np.abs(A - B).max() < 3 else A + (B - A) * round((y - t) / max(1, b - t) * 4) / 4)
    for y0 in (65, 86, 112, 142, 173, 202.5, 228):
        for x in range(W):
            y = int(round(226.5 + (y0 - 226.5) * (1 - x / 838)))
            if m[y, x]: a[y, x] = np.round(a[y, x] * .5)
    return a

def spaced(s, gap, font='Galmuri14', size=15):
    """글자 사이를 벌린 한 줄"""
    f = ImageFont.truetype(f'{DIR}/{font}.ttf', size); im = Image.new('1', (400, 30)); d = ImageDraw.Draw(im); d.fontmode = '1'; x = 2
    for ch in s: d.text((x, 4), ch, 1, font=f); x += int(f.getlength(ch)) + gap
    a = np.array(im); a = a | np.roll(a, 1, 1); ys, xs = np.nonzero(a); return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def build():
    a = dots(np.asarray(Image.open(os.path.join(SRC, 'title.png')).convert('RGB')).astype(np.float32)); lit = a.sum(-1) > 150
    words = box(lit, 94, 230, 254, 254); logo = box(lit, 38, 94, 320, 178); a = wall(a, grow(words, 3)); clean = wall(a, grow(logo, 5))
    # 바깥 자리: 왼쪽은 벽을 되비추고, 오른쪽은 철판 기둥을 잇고, 위는 천장으로 올라간다. 멀어질수록 띠 모양으로 어두워진다
    ix, iy = np.arange(-PX, FULL_W - PX), np.arange(-PY, FULL_H - PY); r = (ix - W) % 84; sx = np.where(ix < 0, -1 - ix, np.where(ix >= W, np.where(r < 42, W - 1 - r, W - 84 + r), ix)); big = clean[iy.clip(0)[:, None], sx[None]].copy()
    d = np.maximum((np.maximum(-ix, ix - W + 1) / 170).clip(0)[None], (-iy / 70).clip(0)[:, None]); k = np.where(d > 0, (1 - np.ceil(d * 8) / 8).clip(0) * .85, 1)[..., None]; k[iy < 0] *= .55; big = np.round(big * k + np.array([4, 7, 11]) * (1 - k))
    rgba = lambda p, m: np.dstack([p, np.where(m, 255, 0)]).astype(np.uint8)
    parts = dict(bg=rgba(big, np.ones(big.shape[:2], bool)))
    ring = grow(logo, 7); x0, y0, x1, y1 = 28, 84, 332, 188; parts['on'] = rgba(a, ring | (np.abs(a - clean).max(-1) > 0))[y0:y1, x0:x1]                 # 벽에 붙은 로고(둘레의 그늘까지 원본 그대로)
    parts['logo'] = rgba(a, grow(logo, 1))[y0:y1, x0:x1]                                                                                 # 로고만
    for n, s in (('any', '아무 키나 누르세요'), ('tap', '화면을 누르세요')):
        m = spaced(s, 3); im = np.zeros((m.shape[0] + 2, m.shape[1] + 2, 4), np.uint8); im[1:-1, 1:-1][m] = (190, 188, 186, 255); parts[n] = im
    return parts, dict(pic=[PX, PY], at=[x0, y0])
