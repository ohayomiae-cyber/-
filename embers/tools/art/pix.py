"""팔레트와 픽셀 그리기 공용 함수. 모든 그림은 여기 색만 씁니다."""
import numpy as np
from PIL import Image

def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

# 밤 공기(청록) · 신의 금빛 · 대리석 · 불씨 · 네온
N = ['#05090f', '#0a131c', '#0f1f2a', '#16303b', '#1f454e', '#2f6265', '#4b877c', '#7dae92', '#b7cfa4']
G = ['#3a2410', '#6e4416', '#a8701f', '#dca233', '#f7d264', '#fff3b8']
M = ['#2b3140', '#545d70', '#8a94a3', '#bcc4c8', '#e4e7df', '#ffffff']
E = ['#3d0f16', '#7c1a1e', '#c5341f', '#f2622a', '#ffa14a', '#ffe19a']
K = ['#0d141c', '#17222c', '#243440', '#364a55', '#506670', '#73898d']
P = ['#4a1233', '#8e1f4d', '#e0366f', '#ff8fb0']
C = ['#0d3547', '#14617a', '#27b3c4', '#a3f3ea']
S = ['#7a3f3a', '#c07a5c', '#f0bd92', '#ffdcb8']
B = ['#2a1712', '#593323', '#93603a', '#cf9a5c', '#f2cf92']  # 청동
OUT = '#04070c'

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

class Canvas:
    """RGBA numpy 캔버스. (x, y) 는 왼쪽 위 기준."""
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), np.uint8)

    def px(self, x, y, c, al=255):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a[int(y), int(x)] = (*rgb(c), al)

    def rect(self, x, y, w, h, c, al=255):
        x0, y0 = max(0, int(x)), max(0, int(y))
        x1, y1 = min(self.w, int(x + w)), min(self.h, int(y + h))
        if x1 > x0 and y1 > y0:
            self.a[y0:y1, x0:x1] = (*rgb(c), al)

    def frame(self, x, y, w, h, c):
        self.rect(x, y, w, 1, c); self.rect(x, y + h - 1, w, 1, c)
        self.rect(x, y, 1, h, c); self.rect(x + w - 1, y, 1, h, c)

    def line(self, x0, y0, x1, y1, c):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n):
            t = i / max(1, n - 1)
            self.px(round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t), c)

    def mask(self, m, c, x=0, y=0):
        """불리언 배열 m 을 색 c 로 찍는다."""
        ys, xs = np.nonzero(m)
        ok = (xs + x >= 0) & (xs + x < self.w) & (ys + y >= 0) & (ys + y < self.h)
        self.a[ys[ok] + y, xs[ok] + x] = (*rgb(c), 255)

    def grid(self, rows, pal, x=0, y=0):
        """문자 격자로 도트 찍기. pal: {문자: 색}"""
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch in pal:
                    self.px(x + i, y + j, pal[ch])

    def dither(self, x, y, w, h, c0, c1, vertical=True, flip=False):
        """c0 → c1 디더 그라데이션"""
        for j in range(int(h)):
            for i in range(int(w)):
                t = (j / max(1, h - 1)) if vertical else (i / max(1, w - 1))
                if flip: t = 1 - t
                X, Y = int(x + i), int(y + j)
                self.px(X, Y, c1 if t > BAYER[Y % 4, X % 4] * .98 + .01 else c0)

    def blit(self, o, x, y):
        a = o.a if isinstance(o, Canvas) else o
        for j in range(a.shape[0]):
            Y = y + j
            if not 0 <= Y < self.h: continue
            x0, x1 = max(0, x), min(self.w, x + a.shape[1])
            if x1 <= x0: continue
            src = a[j, x0 - x:x1 - x]
            m = src[:, 3] > 0
            self.a[Y, x0:x1][m] = src[m]

    def outline(self, c=OUT, diag=False):
        s = self.a[..., 3] > 0
        g = np.zeros_like(s)
        g[1:] |= s[:-1]; g[:-1] |= s[1:]; g[:, 1:] |= s[:, :-1]; g[:, :-1] |= s[:, 1:]
        if diag:
            g[1:, 1:] |= s[:-1, :-1]; g[:-1, :-1] |= s[1:, 1:]
            g[1:, :-1] |= s[:-1, 1:]; g[:-1, 1:] |= s[1:, :-1]
        self.a[g & ~s] = (*rgb(c), 255)
        return self

    def save(self, path):
        Image.fromarray(self.a).save(path, optimize=True)

def fbm(w, h, sx, sy, seed, octaves=4, wrap=False):
    """부드러운 노이즈 0..1"""
    r = np.random.default_rng(seed)
    out = np.zeros((h, w)); amp = 1; tot = 0
    for o in range(octaves):
        gx = max(2, int(np.ceil(w / sx * 2 ** o))); gy = max(2, int(np.ceil(h / sy * 2 ** o)))
        g = r.random((gy + 2, gx + 2))
        if wrap: g[:, gx] = g[:, 0]; g[:, gx + 1] = g[:, 1]
        X = np.arange(w) / w * gx; Y = np.arange(h) / h * gy
        xi, yi = X.astype(int), Y.astype(int)
        fx, fy = X - xi, Y - yi
        fx = fx * fx * (3 - 2 * fx); fy = (fy * fy * (3 - 2 * fy))[:, None]
        a = g[np.ix_(yi, xi)] * (1 - fx) + g[np.ix_(yi, xi + 1)] * fx
        b = g[np.ix_(yi + 1, xi)] * (1 - fx) + g[np.ix_(yi + 1, xi + 1)] * fx
        out += (a * (1 - fy) + b * fy) * amp; tot += amp; amp *= .5
    return out / tot
