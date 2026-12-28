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

U = 1.5                                          # 세계 1단위 = 도트 1.5개. 그림 코드는 세계 단위로 적고, 도트 격자에 맞춰 찍는다
R = lambda v: int(np.floor(v * U + .5))

class Text:
    """도트 폰트로 찍은 글자. 크기(shape)는 세계 단위, 그림(m)은 도트 그대로"""
    def __init__(self, m): self.m = m; self.shape = (m.shape[0] / U, m.shape[1] / U)

class Canvas:
    """RGBA 도화지. (x, y) 는 왼쪽 위 기준의 세계 단위. 면은 평평한 색, 가는 선은 언제나 도트 한 칸"""
    def __init__(self, w, h):
        self.w, self.h = w, h; self.W, self.H = R(w), R(h); self.a = np.zeros((self.H, self.W, 4), np.uint8)
    def xy(self, cx=0, cy=0):
        """도트마다의 세계 좌표 격자"""
        return np.meshgrid((np.arange(self.W) + .5) / U - .5 - cx, (np.arange(self.H) + .5) / U - .5 - cy)
    def dots(self, x, y, w, h, c, al=255):
        """도트 단위 네모"""
        x0, y0 = max(0, int(x)), max(0, int(y)); x1, y1 = min(self.W, int(x + w)), min(self.H, int(y + h))
        if x1 > x0 and y1 > y0: self.a[y0:y1, x0:x1] = (*rgb(c), al)
    def px(self, x, y, c, al=255): self.dots(R(x), R(y), 2, 2, c, al)
    def run(self, x, y, w, h, c, al=255): self.dots(R(x), R(y), R(x + w) - R(x), R(y + h) - R(y), c, al)          # 틈 없이 이어 붙이는 네모
    def rect(self, x, y, w, h, c, al=255):
        X, Y, w_, h_ = R(x), R(y), R(x + w) - R(x), R(y + h) - R(y)
        if w == 1 and h > 1: w_ = 1; X = self.W - 1 if x + 1 >= self.w else X
        if h == 1 and w > 1: h_ = 1; Y = self.H - 1 if y + 1 >= self.h else Y
        self.dots(X, Y, w_, h_, c, al)
    def frame(self, x, y, w, h, c):
        X, Y, X1, Y1 = R(x), R(y), R(x + w), R(y + h); self.dots(X, Y, X1 - X, 1, c); self.dots(X, Y1 - 1, X1 - X, 1, c); self.dots(X, Y, 1, Y1 - Y, c); self.dots(X1 - 1, Y, 1, Y1 - Y, c)
    def line(self, x0, y0, x1, y1, c, w=1):
        x0, y0, x1, y1 = R(x0), R(y0), R(x1), R(y1); n = max(abs(x1 - x0), abs(y1 - y0)) + 1
        for i in range(n): t = i / max(1, n - 1); self.dots(round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t), w, w, c)
    def curve(self, f, x0, x1, c, w=1):
        """y = f(x) 를 끊김 없이"""
        p = None
        for X in range(R(x0), R(x1)): y = R(f(X / U)); a, b = (y, y) if p is None else (min(p, y), max(p, y)); self.dots(X, a if b - a < 2 else a + 1 if p < y else a, 1, max(w, b - a), c); p = y
    def mask(self, m, c, x=0, y=0):
        """불리언 배열(또는 글자)을 색 c 로 찍는다"""
        if isinstance(m, Text): m = m.m
        ys, xs = np.nonzero(m); xs = xs + R(x); ys = ys + R(y); ok = (xs >= 0) & (xs < self.W) & (ys >= 0) & (ys < self.H); self.a[ys[ok], xs[ok]] = (*rgb(c), 255)
    def grid(self, rows, pal, x=0, y=0):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch in pal: self.run(x + i, y + j, 1, 1, pal[ch])
    def dither(self, x, y, w, h, c0, c1, n=4):
        """c0 → c1 로 넘어가는 평평한 띠 n 단"""
        a, b = np.array(rgb(c0)), np.array(rgb(c1))
        for i in range(n): q = a + (b - a) * i / (n - 1); self.run(x, y + h * i / n, w, h / n, '#%02x%02x%02x' % tuple(int(v) for v in q))
    def blit(self, o, x, y):
        a = o.a if isinstance(o, Canvas) else o; X, Y = R(x), R(y); h, w = a.shape[:2]; x0, y0, x1, y1 = max(0, X), max(0, Y), min(self.W, X + w), min(self.H, Y + h)
        if x1 > x0 and y1 > y0: s = a[y0 - Y:y1 - Y, x0 - X:x1 - X]; m = s[..., 3] > 0; self.a[y0:y1, x0:x1][m] = s[m]
    def outline(self, c=OUT):
        """바깥에 한 칸 외곽선. 끝에 닿은 그림이 잘리지 않게 여백은 그림 쪽에서 둔다"""
        s = self.a[..., 3] > 0; g = np.zeros_like(s); g[1:] |= s[:-1]; g[:-1] |= s[1:]; g[:, 1:] |= s[:, :-1]; g[:, :-1] |= s[:, 1:]; self.a[g & ~s] = (*rgb(c), 255); return self
    def save(self, path): Image.fromarray(self.a).save(path, optimize=True)

class Noise:
    """넓은 얼룩을 만들 때만 쓰는 부드러운 노이즈. [행, 열]을 세계 단위(소수 가능)로 읽는다"""
    def __init__(self, a): self.a = a
    def __getitem__(self, k):
        j, i = np.asarray(k[0], float), np.asarray(k[1], float); H, W = self.a.shape; j = np.clip(j, 0, H - 1.01); i = np.clip(i, 0, W - 1.01); y, x = j.astype(int), i.astype(int); v, u = j - y, i - x; a = self.a
        return (a[y, x] * (1 - u) + a[y, x + 1] * u) * (1 - v) + (a[y + 1, x] * (1 - u) + a[y + 1, x + 1] * u) * v

def shade(c, x, y, w, h, col, dens):
    """가장자리가 또렷한 얼룩. dens(i, j) 가 절반을 넘는 곳만 한 가지 색으로 칠한다"""
    X, Y = c.xy(); m = (X >= x - .5) & (X < x + w - .5) & (Y >= y - .5) & (Y < y + h - .5) & (c.a[..., 3] > 0) & (dens(X, Y) > .5)
    n = np.pad(m, 1); q = n[:-2, 1:-1].astype(int) + n[2:, 1:-1] + n[1:-1, :-2] + n[1:-1, 2:]; m = (m & (q > 1)) | (q > 2); c.a[m, :3] = rgb(col)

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
