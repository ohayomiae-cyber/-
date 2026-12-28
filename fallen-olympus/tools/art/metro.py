"""1스테이지 폐역: 타일 · 배경 · 소품"""
import numpy as np
from pix import *
from text import text

T = 16
W_ = ['#10191c', '#1c2c2e', '#2b4341', '#3b5953', '#4f7064', '#6b8876', '#94a68a']      # 때 탄 벽타일
F_ = ['#12171b', '#20282d', '#343f44', '#56645f', '#8a988a', '#b9c2ae']                  # 바닥 석재
Y_ = ['#4a3512', '#80601d', '#b98f2e', '#e6c559']                                          # 점자블록 · 안전선
S_ = ['#161b22', '#28313b', '#414e5a', '#657682', '#95a6ac', '#cfdcd8']                  # 스테인리스
R_ = ['#3a1512', '#7a261d', '#c4432f', '#f07850']
GR = ['#0c2c22', '#14614a', '#27b37f', '#9ff5c8']
CR = ['#5d5a48', '#97927a', '#cfc9ac', '#efe9cf']

def lift(c, k=1.55, a=(5, 9, 10)):
    """배경을 밝혀 앞의 검은 그림자가 도드라지게 한다"""
    c.a[..., :3] = np.clip(c.a[..., :3] * k + np.array(a), 0, 255).astype(np.uint8); return c
def noise(w, h, s, sx=24, sy=24): return fbm(w, h, sx, sy, s)
def shade(c, x, y, w, h, col, dens):
    """디더로 어둡게(때, 그림자)"""
    for j in range(int(y), int(y + h)):
        for i in range(int(x), int(x + w)):
            if 0 <= i < c.w and 0 <= j < c.h and c.a[j, i, 3] and (dens(i, j) if callable(dens) else dens) > BAYER[j % 4, i % 4]: c.px(i, j, col)

# ───────── 타일 ─────────
def solid(seed, deep=False):
    c = Canvas(T, T); r = np.random.default_rng(seed); b, l, h = ('#161d20', '#10161a', '#1e272a') if not deep else ('#0d1215', '#0a0e11', '#11181b')
    c.rect(0, 0, T, T, b); c.rect(0, 15, T, 1, l); c.rect(15 if seed % 2 else 7, 0, 1, T, l); c.rect(0, 0, 7, 1, h)
    for _ in range(4): c.px(*r.integers(1, 15, 2), l if r.random() < .6 else h)
    if seed % 4 == 1:
        x = 4
        for i in range(10): c.px(x, 2 + i, l); x += int(r.integers(-1, 2))
    return c
def top(seed):
    c = solid(seed); c.rect(0, 0, T, 1, F_[5]); c.rect(0, 1, T, 3, F_[3]); c.rect(0, 1, T, 1, F_[4]); c.rect(0, 4, T, 1, F_[1]); c.rect(0, 5, T, 5, F_[2]); c.rect(0, 9, T, 1, F_[1]); c.rect(0, 10, T, 1, F_[0]); c.rect(15 if seed % 2 else 7, 1, 1, 3, F_[2])
    if seed % 4 == 2: c.rect(4, 1, 5, 1, F_[3]); c.rect(5, 2, 3, 2, F_[1])
    return c
def tact(seed):                                       # 노란 점자블록이 깔린 바닥
    c = top(seed); c.rect(0, 0, T, 1, Y_[3]); c.rect(0, 1, T, 3, Y_[2]); c.rect(0, 3, T, 1, Y_[1])
    for i in range(1, T, 4): c.rect(i, 0, 2, 1, '#fff0a6'); c.px(i + 1, 1, Y_[1])
    if seed % 4 == 1: c.rect(6, 0, 4, 4, F_[3]); c.rect(6, 0, 4, 1, F_[4])
    return c
def edge(k):
    c = Canvas(T, T)
    if k == 'L': c.rect(0, 0, 1, T, F_[3]); c.rect(1, 0, 1, T, F_[1]); c.rect(2, 0, 1, T, F_[0])
    if k == 'R': c.rect(15, 0, 1, T, F_[2]); c.rect(14, 0, 1, T, F_[0])
    if k == 'B': c.rect(0, 11, T, 1, '#0a0e11'); c.rect(0, 12, T, 3, F_[1]); c.rect(0, 12, T, 1, F_[2]); c.rect(0, 15, T, 1, OUT)
    return c
def plat(k):
    """배관 겸 점검 발판"""
    c = Canvas(T, T); c.rect(0, 0, T, 1, S_[5]); c.rect(0, 1, T, 2, S_[3]); c.rect(0, 3, T, 1, S_[1])
    for i in range(0, T, 4): c.rect(i, 1, 2, 1, S_[2])
    c.rect(0, 4, T, 2, Y_[1])
    for i in range(0, T, 8): c.rect(i, 4, 4, 1, OUT); c.rect(i + 1, 5, 4, 1, OUT)
    c.rect(0, 6, T, 1, OUT)
    if k == 'L': c.rect(0, 0, 2, 7, S_[4])
    if k == 'R': c.rect(14, 0, 2, 7, S_[2])
    return c
def car(k):
    """전동차 차체"""
    c = Canvas(T, T); c.rect(0, 0, T, T, S_[2])
    if k == 'roof': c.rect(0, 0, T, 1, S_[5]); c.rect(0, 1, T, 3, S_[3]); c.rect(0, 4, T, 1, S_[1]); [c.rect(i, 5, 1, 7, S_[1]) for i in range(1, T, 4)]; [c.rect(i, 5, 1, 7, S_[3]) for i in range(2, T, 4)]; c.rect(0, 12, T, 2, CR[1]); c.rect(0, 14, T, 1, CR[0]); c.rect(0, 15, T, 1, OUT)
    if k == 'floor': c.rect(0, 0, T, 1, '#a9b39c'); c.rect(0, 1, T, 2, '#5c6c5e'); c.rect(0, 3, T, 1, S_[0]); c.rect(0, 4, T, 5, S_[2]); c.rect(0, 4, T, 1, S_[3]); c.rect(0, 9, T, 3, '#20603f'); c.rect(0, 9, T, 1, '#358a5c'); c.rect(0, 12, T, 4, S_[1]); c.rect(0, 15, T, 1, OUT); c.px(3, 6, S_[4]); c.px(11, 6, S_[4])
    if k == 'end': c.rect(0, 0, 2, T, S_[4]); c.rect(2, 0, 11, T, S_[2]); c.rect(13, 0, 3, T, S_[1]); c.rect(4, 0, 1, T, S_[3])
    return c
def live(f):
    """전류가 흐르는 물웅덩이와 제3궤조"""
    c = Canvas(T, T); r = np.random.default_rng(f * 7 + 1); c.rect(0, 9, T, 7, '#0b2a33'); c.rect(0, 9, T, 1, '#2d7f86'); c.rect(2, 11, 5, 1, '#1c5560'); c.rect(9, 13, 4, 1, '#1c5560'); y = 7
    for x in range(T): y = int(np.clip(y + r.integers(-3, 4), 2, 11)); c.rect(x, y, 1, 2, '#eafff6'); c.px(x, y + 2, '#38d3c0')
    for _ in range(4): c.px(r.integers(0, 16), r.integers(0, 8), '#9ff5e6')
    return c
def wall(k, seed=0):
    """뒷벽 타일"""
    c = Canvas(T, T); r = np.random.default_rng(seed + 9)
    if k in ('carb', 'carw'):                                                          # 객차 안쪽 벽
        c.rect(0, 0, T, T, '#3d463f'); c.rect(0, 0, T, 1, '#4b564c')
        if k == 'carw': c.rect(0, 0, T, T, '#0a1216'); c.rect(3, 3, 5, 1, '#1a3036'); c.rect(2, 5, 3, 1, '#152529')
        elif seed % 3 == 0: c.rect(5, 6, 5, 3, '#353d37')
        return c
    if k == 'conc':
        c.rect(0, 0, T, T, '#1f2a2d'); c.rect(0, 15, T, 1, '#182124')
        for _ in range(4): c.px(*r.integers(0, 16, 2), '#28363a')
        return c
    base = {'tile': (W_[2], W_[3], W_[1]), 'band': (Y_[1], Y_[2], Y_[0]), 'low': (W_[1], W_[2], W_[0])}[k]
    c.rect(0, 0, T, T, base[0])
    for row in range(4):
        y = row * 4; o = 0 if row % 2 else 4
        c.rect(0, y + 3, T, 1, base[2])
        for x in (o, (o + 8) % 16): c.rect(x, y, 1, 3, base[2]); c.rect(x + 1, y, 5, 1, base[1])
        if r.random() < .22: x = (o + 8 * int(r.integers(0, 2))) % 16; c.rect(x + 1, y, 7, 3, base[2] if r.random() < .55 else base[1])
    if k == 'band': c.rect(0, 0, T, 2, W_[0]); c.rect(0, 14, T, 2, W_[0])
    return c

TILES = [(f'mfill{i}', lambda i=i: solid(i)) for i in range(5)] + [(f'mdeep{i}', lambda i=i: solid(i, True)) for i in range(3)] + [(f'mtop{i}', lambda i=i: top(i)) for i in range(4)] + [(f'mtact{i}', lambda i=i: tact(i)) for i in range(4)] + \
        [('m' + k, lambda k=k: edge(k)) for k in 'LRB'] + [('mplat' + k, lambda k=k: plat(k)) for k in 'LMR'] + [('car' + k, lambda k=k: car(k)) for k in ('roof', 'floor', 'end')] + [('live0', lambda: live(0)), ('live1', lambda: live(1)), ('live2', lambda: live(2))] + \
        [(f'wt{i}', lambda i=i: wall('tile', i)) for i in range(4)] + [(f'wb{i}', lambda i=i: wall('band', i)) for i in range(2)] + [(f'wl{i}', lambda i=i: wall('low', i)) for i in range(2)] + [('conc0', lambda: wall('conc', 1)), ('conc1', lambda: wall('conc', 2)), ('carb0', lambda: wall('carb', 0)), ('carb1', lambda: wall('carb', 1)), ('carw', lambda: wall('carw'))]

# ───────── 전동차 (옆모습) ─────────
def train(lit, W=384, open_=()):
    H = 104; c = Canvas(W, H); I = ('#ffe9a8', '#fff8dc', '#e0b557') if lit else ('#0c1519', '#16262b', '#0a1114')
    c.rect(2, 4, W - 4, H - 10, S_[3]); c.rect(4, 0, W - 8, 5, S_[2]); c.rect(4, 0, W - 8, 1, S_[4]); c.rect(2, 5, W - 4, 2, S_[4]); c.rect(2, H - 12, W - 4, 6, S_[1]); c.rect(10, H - 6, W - 20, 5, S_[0])
    for y in range(72, H - 12, 3): c.rect(2, y, W - 4, 1, S_[2])
    c.rect(2, 60, W - 4, 7, '#1f6b46'); c.rect(2, 60, W - 4, 1, '#37a06b'); c.rect(2, 66, W - 4, 1, '#123f2a')
    n = (W - 24) // 90
    for k in range(n):
        x = 18 + k * 90; op = k in open_
        c.rect(x, 13, 36, H - 25, S_[1])
        if op:
            c.rect(x + 2, 15, 32, H - 27, I[0]); c.rect(x + 2, 15, 32, 5, I[1]); c.rect(x + 2, H - 40, 32, 28, I[2])
            c.rect(x + 9, 20, 2, 60, '#b99a4a'); c.rect(x + 25, 20, 2, 60, '#b99a4a'); c.rect(x + 2, 15, 2, H - 27, S_[0])
        else:
            for q in (0, 17): c.rect(x + 1 + q, 14, 17, H - 26, S_[3]); c.rect(x + 1 + q, 14, 1, H - 26, S_[4]); c.rect(x + 17 + q, 14, 1, H - 26, S_[1]); c.rect(x + 4 + q, 20, 11, 30, OUT); c.rect(x + 5 + q, 21, 9, 28, I[0]); c.rect(x + 5 + q, 21, 9, 4, I[1]); c.rect(x + 1 + q, 60, 16, 7, '#1f6b46'); c.rect(x + 1 + q, 60, 16, 1, '#37a06b')
        w = x + 44
        if w + 40 < W:
            c.rect(w, 18, 38, 33, OUT); c.rect(w + 1, 19, 36, 31, I[0]); c.rect(w + 1, 19, 36, 5, I[1]); c.rect(w + 1, 42, 36, 8, I[2])
            for i in range(3): c.rect(w + 7 + i * 11, 24, 1, 6, S_[1] if lit else S_[0]); c.frame(w + 5 + i * 11, 30, 5, 4, S_[1] if lit else S_[0])
            c.rect(w + 18, 19, 1, 31, OUT)
            if not lit: [c.px(w + 4 + i, 40 - i, '#23393e') for i in range(14)]; [c.px(w + 9 + i, 40 - i, '#1c2f34') for i in range(16)]
    t = text('종점', 'Galmuri9'); c.rect(W // 2 - 20, 7, 40, 0, OUT); c.frame(1, 4, W - 2, H - 10, OUT)
    if not lit:
        nz = noise(W, H, 5, 30, 60); shade(c, 2, 4, W - 4, H - 12, S_[1], lambda i, j: nz[j, i] * 1.5 - .5)
    return c

# ───────── 배경 ─────────
def bg_platform():
    """선로 건너편: 불 꺼진 맞은편 승강장"""
    W, H = 720, 330; c = Canvas(W, H); c.rect(0, 0, W, H, W_[0]); hz = 214
    for j in range(40, hz): c.rect(0, j, W, 1, W_[1])
    for y in range(46, hz, 8):
        c.rect(0, y + 7, W, 1, W_[0])
        for x in range((y // 8 % 2) * 8, W, 16): c.rect(x, y, 1, 7, W_[0])
    nz = noise(W, H, 3, 70, 50, ); shade(c, 0, 46, W, hz - 46, W_[2], lambda i, j: nz[j, i] * 1.3 - .45); shade(c, 0, 46, W, 40, W_[0], lambda i, j: 1.05 - (j - 46) / 34)
    c.rect(0, 118, W, 12, Y_[0]); c.rect(0, 118, W, 1, Y_[1]); c.rect(0, 129, W, 1, W_[0])
    for k, x in enumerate(range(60, W, 180)):                                      # 역명판과 광고틀
        if k % 2 == 0:
            c.rect(x, 94, 96, 24, W_[0]); c.rect(x + 1, 95, 94, 22, '#7f8468'); c.rect(x + 1, 111, 94, 6, Y_[1]); c.rect(x + 1, 95, 94, 1, '#a3a584')
            t = text('종점', 'Galmuri11-Bold'); c.mask(t, '#1b2322', x + 48 - t.shape[1] // 2, 98); sc = np.random.default_rng(k)
            for _ in range(9): a = int(sc.integers(0, 80)); c.line(x + 6 + a, 98 + sc.integers(0, 10), x + 14 + a, 98 + sc.integers(0, 10), '#7f8468')
        else: c.rect(x, 84, 70, 48, W_[0]); c.rect(x + 2, 86, 66, 44, '#1a2322'); c.rect(x + 2, 86, 66, 1, W_[4]); c.line(x + 8, 124, x + 40, 92, '#22302e'); c.line(x + 14, 126, x + 48, 92, '#22302e')
    for x in range(0, W, 120):                                                      # 기둥
        c.rect(x + 20, 40, 16, hz - 40, W_[2]); c.rect(x + 20, 40, 2, hz - 40, W_[3]); c.rect(x + 32, 40, 4, hz - 40, W_[0]); c.rect(x + 20, 118, 16, 12, Y_[1])
    c.rect(0, 34, W, 8, W_[1]); c.rect(0, 41, W, 1, W_[3]); c.rect(0, hz, W, 4, F_[3]); c.rect(0, hz, W, 1, Y_[2]); c.rect(0, hz + 4, W, 26, F_[0]); c.rect(0, hz + 4, W, 2, OUT)
    c.rect(0, hz + 30, W, 90, '#080c0e'); c.rect(0, hz + 36, W, 2, S_[2]); c.rect(0, hz + 48, W, 3, S_[3])
    for x in range(0, W, 22): c.rect(x, hz + 40, 12, 3, '#15191a')
    for x in (96, 336, 576): c.rect(x, 50, 44, 3, '#2c3f3c'); c.rect(x + 2, 53, 40, 1, '#3d5751')
    return lift(c, 1.02, (2, 4, 5))

def bg_tunnel():
    """유치선: 어둠 속에 줄지어 선 죽은 열차들"""
    W, H = 640, 330; c = Canvas(W, H); c.dither(0, 0, W, 150, '#070b0e', '#0d1519'); c.rect(0, 150, W, 180, '#0d1519')
    for x in range(0, W, 80):                                                       # 터널 뼈대
        for j in range(0, 230): w = 10; k = int(16 * max(0, 1 - j / 60) ** 2); c.rect(x + 30 - k, j, w + k * 2, 1, '#121c20'); c.px(x + 30 - k, j, '#1c2c30')
    for y, s in ((40, 14), (52, 20), (60, 9)):                                       # 전차선
        for x in range(W): c.px(x, y + s * 4 * ((x % 160) / 160) * (1 - (x % 160) / 160), '#1c2c30')
    for i, (x, y) in enumerate(((-20, 128), (330, 128))):
        c.rect(x, y, 300, 82, '#16232a'); c.rect(x, y, 300, 1, '#2c434a'); c.rect(x + 4, y - 4, 292, 4, '#121d23')
        for k in range(9): c.rect(x + 12 + k * 32, y + 14, 20, 24, '#0a1115'); c.rect(x + 12 + k * 32, y + 14, 20, 1, '#22363c')
        c.rect(x, y + 50, 300, 5, '#17332a'); c.rect(x, y + 82, 300, 10, '#0a0f12')
    for x, col in ((312, R_[2]), (628, R_[2])): c.rect(x, 150, 5, 62, '#121c20'); c.rect(x - 2, 142, 9, 14, OUT); c.rect(x, 144, 5, 4, col); c.px(x + 1, 145, R_[3])
    c.rect(0, 218, W, 112, '#090e10'); c.rect(0, 222, W, 2, '#26343a')
    nz = noise(W, H, 8, 90, 40); shade(c, 0, 180, W, 60, '#1a2a2e', lambda i, j: nz[j, i] * 1.2 - .6)
    return lift(c, 1.7)

def bg_hall():
    """옛 중앙 개찰구의 큰 홀. 두 얼굴의 부조가 시계 위에 있다."""
    W, H = 640, 330; c = Canvas(W, H); c.rect(0, 0, W, H, '#0e1519'); A, B_, D, L = '#17222a', '#213039', '#0a1013', '#34474c'
    for k in range(4):                                                               # 아치 복도
        cx = 80 + k * 160; X, Y = np.meshgrid(np.arange(W) - cx, np.arange(H)); m = (np.abs(X) < 58) & (Y > 110) | (np.hypot(X, Y - 110) < 58)
        rim = ((np.abs(X) < 64) & (Y > 110) | (np.hypot(X, Y - 110) < 64)) & ~m; c.mask(rim, A); c.mask(rim & (X < -40), B_); c.mask(m, D)
        m2 = (np.abs(X) < 40) & (Y > 126) | (np.hypot(X, Y - 126) < 40); c.mask(m2, '#101a1f'); c.mask(m2 & (Y > 170) & ((Y // 6) % 2 == 0), '#0c1418')
        c.rect(cx - 5, 47, 10, 14, B_); c.rect(cx - 5, 47, 10, 1, L)
    for k in range(5):
        x = k * 160 - 9
        c.rect(x, 60, 18, 170, A); c.rect(x, 60, 2, 170, L); c.rect(x + 14, 60, 4, 170, D); [c.rect(x + 4 + i * 4, 72, 1, 150, D) for i in range(3)]; c.rect(x - 4, 54, 26, 8, B_); c.rect(x - 4, 54, 26, 1, L)
    c.rect(0, 28, W, 14, A); c.rect(0, 28, W, 1, L); c.rect(0, 41, W, 2, D); [c.rect(i, 32, 5, 6, D) for i in range(4, W, 12)]
    c.rect(0, 226, W, 104, '#0b1013'); nz = noise(W, H, 4, 80, 60); shade(c, 0, 0, W, 226, D, lambda i, j: nz[j, i] * 1.5 - .75 + max(0, .5 - j / 80))
    return lift(c, 1.7, (6, 9, 12))

def relief():
    """야누스 부조와 멈춘 시계"""
    c = Canvas(96, 84); X, Y = np.meshgrid(np.arange(96) - 47.5, np.arange(84) - 40); d = np.hypot(X, Y)
    c.mask(d < 39, Y_[0]); c.mask(d < 37, '#1d2a31'); c.mask((d < 37) & (d > 34), Y_[1]); c.mask((d < 37) & (d > 35) & (X + Y < -20), Y_[3])
    for s in (-1, 1):
        x = X * s; prof = 15 + np.where(np.abs(Y + 3) < 5, 5 * (1 - np.abs(Y + 3) / 5), 0) + np.where(np.abs(Y - 8) < 3, 2, 0) - np.where((Y > -12) & (Y < -8), 3, 0) - np.clip(Y - 14, 0, 9)
        m = (x > 0) & (x < prof) & (Y > -22) & (Y < 21); c.mask(m, '#7c8a86' if s < 0 else '#5b6a6b'); c.mask(m & (x > prof - 3), '#c3cdc2' if s < 0 else '#8b9a95'); c.mask(m & (Y < -13), Y_[1] if s < 0 else Y_[0]); c.mask(m & (np.abs(Y + 7) < 1.2) & (x > 6) & (x < 13), OUT)
    return c.outline()

def clock():
    c = Canvas(34, 40); X, Y = np.meshgrid(np.arange(34) - 16.5, np.arange(40) - 20.5); d = np.hypot(X, Y); c.rect(15, 0, 4, 8, S_[2]); c.mask(d < 15.5, S_[1]); c.mask(d < 14, S_[3]); c.mask(d < 12.4, CR[2]); c.mask((d < 12.4) & (Y < -6), CR[3])
    for a in range(12): c.rect(16 + np.cos(a * .5236) * 10, 20 + np.sin(a * .5236) * 10, 1, 1, OUT)
    c.line(16, 20, 16, 13, OUT); c.line(16, 20, 21, 23, OUT); c.px(16, 20, R_[2]); return c.outline()

# ───────── 표지판 · 소품 ─────────
def board(s, sub='', col=None, w=0, num='', dead=False):
    """천장에 매달린 안내판"""
    a = text(s, 'Galmuri11-Bold'); b = text(sub, 'Galmuri7') if sub else np.zeros((0, 0), bool); tw = max(a.shape[1], b.shape[1] if sub else 0); W = max(w, tw + 16 + (20 if num else 0)); H = 26 if sub else 20
    c = Canvas(W + 2, H + 8); c.rect(8, 0, 2, 8, S_[1]); c.rect(W - 9, 0, 2, 8, S_[1]); c.rect(1, 7, W, H, OUT); bg = '#1a2426' if dead else (col or '#20393b'); c.rect(2, 8, W - 2, H - 2, bg); c.rect(2, 8, W - 2, 1, W_[5]); x = 9
    if num: X, Y = np.meshgrid(np.arange(c.w) - 13.5, np.arange(c.h) - 7 - H / 2); c.mask(np.hypot(X, Y) < 8.6, Y_[2]); n = text(num, 'Galmuri11-Bold'); c.mask(n, OUT, 14 - n.shape[1] // 2, 7 + H // 2 - n.shape[0] // 2); x = 27
    c.mask(a, W_[5] if dead else CR[3], x, 11); 
    if sub: c.mask(b, W_[4] if dead else CR[1], x, 24)
    return c
def exitsign(on=True, L=False):
    c = Canvas(66, 26); c.rect(8, 0, 2, 6, S_[1]); c.rect(56, 0, 2, 6, S_[1]); c.rect(1, 5, 64, 19, OUT); c.rect(2, 6, 62, 17, GR[1] if on else '#13251f'); c.rect(2, 6, 62, 1, GR[2] if on else GR[0])
    t = text('나가는 곳', 'Galmuri9'); c.mask(t, '#eafff2' if on else '#2d4a40', 16 if not L else 5, 10); g = ['..#....', '.##....', '#######', '.##....', '..#....']; c.grid(g if L else [r[::-1] for r in g], {'#': '#eafff2' if on else '#2d4a40'}, 55 if L else 5, 12); return c
def door(open_):
    """직원용 점검문"""
    c = Canvas(40, 62); c.rect(1, 1, 38, 61, S_[0]); c.rect(2, 2, 36, 60, S_[2]); c.rect(4, 4, 32, 58, OUT)
    if open_: c.rect(5, 5, 30, 57, '#0a1a1c'); c.dither(5, 30, 30, 32, '#0a1a1c', '#1f4a48'); c.rect(5, 5, 7, 57, S_[2]); c.rect(5, 5, 1, 57, S_[4]); c.rect(11, 5, 1, 57, S_[0])
    else:
        c.rect(5, 5, 30, 57, '#3b4a45'); c.rect(5, 5, 30, 1, '#6b7d72'); c.rect(5, 5, 1, 57, '#55665d'); c.rect(9, 36, 22, 1, '#2a3632'); c.rect(9, 38, 22, 1, '#2a3632'); c.rect(9, 40, 22, 1, '#2a3632')
        c.rect(8, 10, 24, 15, Y_[2]); c.rect(8, 10, 24, 1, Y_[3]); t = text('직원용', 'Galmuri7'); c.mask(t, OUT, 20 - t.shape[1] // 2, 12); c.rect(11, 20, 18, 2, OUT); c.rect(28, 31, 4, 7, S_[4]); c.rect(28, 31, 4, 1, S_[5]); c.rect(29, 34, 2, 2, OUT)
    return c
def cardoor(op):
    """객차 안에서 본 출입문"""
    c = Canvas(44, 82); c.rect(1, 1, 42, 81, S_[1]); c.rect(1, 1, 42, 8, S_[2]); c.rect(1, 1, 42, 1, S_[4]); c.rect(18, 3, 8, 4, GR[2] if op else R_[1]); c.rect(4, 10, 36, 72, OUT)
    if op: c.dither(5, 11, 34, 71, '#0a1418', '#1c3b42'); c.rect(5, 11, 3, 71, S_[3]); c.rect(36, 11, 3, 71, S_[2])
    else:
        for x in (5, 22): c.rect(x, 11, 17, 71, S_[2]); c.rect(x, 11, 1, 71, S_[4]); c.rect(x + 16, 11, 1, 71, S_[0]); c.rect(x + 3, 17, 11, 30, OUT); c.rect(x + 4, 18, 9, 28, '#0d1a1e'); c.line(x + 5, 42, x + 11, 26, '#1c3036'); c.rect(x, 60, 17, 6, '#1f6b46')
    return c
def bench():
    c = Canvas(66, 24)
    for i in range(4): c.rect(2 + i * 16, 2, 14, 9, ['#3a5a58', '#2e4847'][i % 2]); c.rect(2 + i * 16, 2, 14, 1, '#6d918a'); c.rect(2 + i * 16, 12, 14, 3, '#3a5a58'); c.rect(2 + i * 16, 12, 14, 1, '#6d918a')
    c.rect(4, 15, 58, 2, S_[2]); c.rect(10, 17, 3, 7, S_[2]); c.rect(53, 17, 3, 7, S_[2]); return c.outline()
def pillar():
    c = Canvas(30, 192); c.rect(3, 0, 24, 192, W_[4])
    for y in range(0, 192, 8):
        c.rect(3, y + 7, 24, 1, W_[2])
        for x in range(3 + (y // 8 % 2) * 4, 27, 8): c.rect(x, y, 1, 7, W_[2])
    c.rect(3, 0, 2, 192, W_[6]); c.rect(20, 0, 7, 192, W_[2]); nz = noise(30, 192, 2, 14, 40); shade(c, 3, 0, 24, 192, W_[1], lambda i, j: nz[j, i] * 1.6 - .75 + max(0, .7 - j / 60)); c.rect(3, 104, 24, 14, Y_[1]); c.rect(3, 104, 24, 1, Y_[3]); c.rect(20, 104, 7, 14, Y_[0]); c.rect(1, 184, 28, 8, F_[2]); c.rect(1, 184, 28, 1, F_[4]); return c.outline()
def fluor(on):
    c = Canvas(52, 12); c.rect(10, 0, 1, 5, S_[2]); c.rect(41, 0, 1, 5, S_[2]); c.rect(1, 4, 50, 4, S_[2]); c.rect(1, 4, 50, 1, S_[4]); c.rect(3, 8, 46, 2, '#f4fff0' if on else '#26332f'); c.outline(); return c
def poster(k):
    c = Canvas(34, 46); c.rect(1, 1, 32, 44, S_[1]); c.frame(1, 1, 32, 44, S_[3]); b, f = [('#7a6a45', '#2a2417'), ('#31565a', '#a8c3b0'), ('#6d2f27', '#e3c7a0')][k]; c.rect(3, 3, 28, 40, b)
    if k == 0: t = text('발빠짐', 'Galmuri7'); c.mask(t, f, 17 - t.shape[1] // 2, 6); t = text('주의', 'Galmuri11-Bold'); c.mask(t, f, 17 - t.shape[1] // 2, 16); c.rect(8, 32, 18, 2, f); c.line(14, 31, 20, 38, f)
    if k == 1: c.rect(3, 26, 28, 17, '#1d3a40'); [c.rect(5 + i * 6, 20 - i % 3 * 3, 4, 20, '#254b50') for i in range(5)]; t = text('막차', 'Galmuri9'); c.mask(t, f, 17 - t.shape[1] // 2, 7)
    if k == 2: X, Y = np.meshgrid(np.arange(34) - 16.5, np.arange(46) - 20); c.mask(np.hypot(X, Y) < 9, f); c.mask(np.hypot(X, Y) < 6, b); c.rect(6, 33, 22, 2, f); c.rect(9, 37, 16, 1, f)
    nz = noise(34, 46, k + 1, 12, 12); shade(c, 3, 3, 28, 40, '#141a1a', lambda i, j: nz[j, i] * 2 - .85)
    if k != 1: [c.rect(33 - 1 - i, 44 - (8 - i), 1, 9 - i, W_[1]) for i in range(8)]
    return c
def turnstile(on):
    c = Canvas(44, 40); c.rect(2, 8, 40, 31, S_[2]); c.rect(2, 8, 40, 1, S_[5]); c.rect(2, 9, 40, 3, S_[4]); c.rect(2, 12, 40, 1, S_[1]); c.rect(36, 13, 6, 26, S_[1]); c.rect(6, 17, 26, 15, S_[1]); c.rect(6, 17, 26, 1, S_[0]); c.rect(2, 35, 40, 4, S_[0]); c.rect(9, 5, 10, 3, S_[3]); c.rect(9, 5, 10, 1, S_[5]); c.rect(12, 6, 4, 1, OUT)
    L = {0: (R_[2], R_[3]), 1: (GR[2], GR[3]), 2: ('#1a1f22', '#262d31')}[on]; c.rect(24, 2, 9, 6, OUT); c.rect(25, 3, 7, 4, L[0]); c.rect(26, 3, 3, 2, L[1]); c.rect(10, 21, 18, 6, OUT); c.rect(12, 23, 14, 2, L[0]); return c.outline()
def office(lit):
    """역무실"""
    W, H = 150, 104; c = Canvas(W, H); c.rect(1, 1, W - 2, H - 1, W_[2]); c.rect(1, 1, W - 2, 16, S_[1]); c.rect(1, 1, W - 2, 1, S_[4]); c.rect(1, 16, W - 2, 1, OUT); t = text('역 무 실', 'Galmuri11-Bold'); c.mask(t, CR[2] if lit else W_[5], W // 2 - t.shape[1] // 2, 4)
    g = ('#a8853a', '#e0bd63', '#f7e3a2') if lit else ('#0a1215', '#13211f', '#1c302e')
    c.rect(8, 22, 84, 44, OUT); c.rect(10, 24, 80, 40, g[0]); c.rect(10, 24, 80, 7, g[1]); c.rect(10, 24, 80, 2, g[2])
    c.rect(20, 34, 16, 20, '#0c1012'); c.rect(18, 32, 20, 3, '#0c1012'); c.rect(26, 54, 4, 10, '#0c1012'); c.rect(56, 52, 30, 12, '#141a1a'); c.rect(60, 44, 12, 8, '#141a1a'); c.rect(49, 24, 2, 40, OUT); c.rect(8, 66, 84, 4, S_[3]); c.rect(8, 66, 84, 1, S_[5]); c.rect(40, 58, 22, 6, OUT); c.rect(42, 59, 18, 4, g[1])
    for y in range(72, H, 8): c.rect(4, y + 7, 92, 1, W_[1]); [c.rect(x, y, 1, 7, W_[1]) for x in range(4 + (y // 8 % 2) * 8, 96, 16)]
    c.rect(104, 22, 38, 82, S_[0]); c.rect(107, 25, 32, 79, '#0a1013' if not lit else '#1a1408')
    if lit: c.dither(107, 60, 32, 44, '#1a1408', '#5a4418')
    else: c.rect(107, 25, 32, 79, '#26302f'); c.rect(107, 25, 32, 1, W_[5]); c.rect(112, 32, 22, 22, OUT); c.rect(113, 33, 20, 20, g[1]); c.rect(133, 64, 3, 8, S_[4])
    return c.outline()
def lever(on):
    """비상 개방 레버"""
    c = Canvas(26, 44); c.rect(3, 6, 20, 32, R_[1]); c.rect(3, 6, 20, 1, R_[3]); c.rect(3, 6, 1, 32, R_[2]); c.rect(20, 7, 3, 31, R_[0]); c.rect(10, 11, 6, 22, OUT); c.rect(5, 34, 16, 3, Y_[2]); [c.rect(5 + i, 34, 2, 3, OUT) for i in range(1, 16, 4)]
    if on: c.rect(12, 22, 3, 14, S_[4]); c.rect(7, 35, 13, 6, Y_[2]); c.rect(7, 35, 13, 1, Y_[3])
    else: c.rect(12, 7, 3, 14, S_[4]); c.rect(7, 2, 13, 6, Y_[2]); c.rect(7, 2, 13, 1, Y_[3])
    return c.outline()
def term(on):
    """끊어진 비상등 회로의 단자함"""
    c = Canvas(24, 30); c.rect(2, 2, 20, 26, S_[2]); c.rect(2, 2, 20, 1, S_[5]); c.rect(2, 2, 1, 26, S_[4]); c.rect(19, 3, 3, 25, S_[1]); c.rect(5, 6, 14, 14, OUT); X, Y = np.meshgrid(np.arange(24) - 11.5, np.arange(30) - 12.5); d = np.hypot(X, Y); c.mask(d < 5.4, '#b9764a'); c.mask(d < 3.6, '#eafff6' if on else '#3a2418'); c.mask(d < 2, '#38d3c0' if on else OUT); c.rect(6, 23, 5, 3, GR[2] if on else R_[1]); c.rect(13, 23, 5, 1, OUT); c.rect(13, 25, 5, 1, OUT); return c.outline()
def emlamp(on):
    """비상등(저장 지점)"""
    c = Canvas(24, 36); c.rect(9, 18, 6, 16, S_[2]); c.rect(9, 18, 1, 16, S_[4]); c.rect(5, 32, 14, 3, S_[1]); c.rect(3, 12, 18, 9, S_[2]); c.rect(3, 12, 18, 1, S_[4]); c.rect(17, 13, 4, 8, S_[1]); c.rect(6, 16, 6, 2, GR[2] if on else R_[1]); X, Y = np.meshgrid(np.arange(24), np.arange(36))
    for x in (6, 17): d = np.hypot(X - x, Y - 7); c.mask(d < 5.6, S_[1]); c.mask(d < 4.2, '#fff3c4' if on else '#33403f'); c.mask((d < 2.2), '#ffffff' if on else '#4b5b59')
    return c.outline()
def shutter():
    c = Canvas(24, 144)
    for y in range(0, 144, 6): c.rect(1, y, 22, 6, S_[2]); c.rect(1, y, 22, 1, S_[4]); c.rect(1, y + 1, 22, 1, S_[3]); c.rect(1, y + 5, 22, 1, S_[0])
    c.rect(1, 136, 22, 8, Y_[2]); [c.line(i, 143, i + 7, 136, OUT) for i in range(-6, 23, 7)]; [c.line(i + 1, 143, i + 8, 136, OUT) for i in range(-6, 23, 7)]; c.rect(0, 0, 1, 144, OUT); c.rect(23, 0, 1, 144, OUT); c.rect(1, 143, 22, 1, OUT); return c
def shutbox():
    c = Canvas(34, 16); c.rect(1, 1, 32, 14, S_[1]); c.rect(1, 1, 32, 1, S_[4]); c.rect(1, 12, 32, 3, S_[0]); return c.outline()
def exitdoor(on):
    """보스전의 두 출입문"""
    W, H = 52, 88; c = Canvas(W, H); c.rect(1, 1, 50, 87, S_[1]); c.rect(1, 1, 50, 1, S_[4]); c.rect(1, 1, 3, 87, S_[3]); c.rect(47, 1, 4, 87, S_[0]); c.rect(4, 3, 43, 11, OUT); t = text('출 구', 'Galmuri9'); c.mask(t, GR[3] if on else W_[4], 26 - t.shape[1] // 2, 4); c.rect(5, 15, 42, 73, OUT)
    if on:
        X, Y = np.meshgrid(np.arange(42) - 20.5, np.arange(72) - 36); d = np.hypot(X / 20, Y / 38); b = np.tile(BAYER, (18, 11))[:72, :42]
        for k, col in enumerate(('#123c46', '#1f7f80', '#5fd8c4', '#eafff6')): c.mask(d + b * .16 < 1.12 - k * .26, col, 5, 16)
    else:
        for x in (6, 27): c.rect(x, 16, 20, 72, S_[2]); c.rect(x, 16, 1, 72, S_[4]); c.rect(x + 19, 16, 1, 72, S_[0]); c.rect(x + 4, 22, 12, 26, OUT); c.rect(x + 5, 23, 10, 24, '#13211f'); c.line(x + 6, 44, x + 13, 28, '#1f3532')
        c.rect(22, 54, 3, 10, S_[5]); c.rect(28, 54, 3, 10, S_[5])
    return c.outline()
def seats(clean):
    c = Canvas(124, 34); a, b, d = ('#2f7a5a', '#4fae82', '#1b4a37') if clean else ('#3c4a42', '#4f5e53', '#28332d')
    c.rect(1, 1, 122, 16, a); c.rect(1, 1, 122, 1, b); c.rect(1, 18, 122, 7, a); c.rect(1, 18, 122, 1, b); c.rect(1, 25, 122, 8, S_[1]); c.rect(1, 25, 122, 1, S_[3])
    for i in range(1, 7): c.rect(1 + i * 18, 2, 1, 23, d)
    if not clean: nz = noise(124, 34, 9, 10, 8); shade(c, 1, 1, 122, 24, '#74806f', lambda i, j: nz[j, i] * 1.7 - .95)
    return c.outline()
def half_seats():
    """한쪽만 먼지가 닦인 좌석"""
    a, b = seats(False), seats(True); a.a[:, 70:] = b.a[:, 70:]; return a
def writing():
    """유리창의 손글씨"""
    c = Canvas(104, 30); r = np.random.default_rng(5); x = 2
    for ch in '오늘도 여기까지':
        if ch == ' ': x += 7; continue
        t = text(ch, 'Galmuri11'); y = 7 + int(r.integers(-2, 3)); sh = r.uniform(-.18, .1)
        for j, i in zip(*np.nonzero(t)): c.px(x + i - round(j * sh), y + j, '#c9dccf')
        x += t.shape[1] + 1
    c.line(3, 24, 90, 22, '#8fa89a'); return c
def hatch():
    c = Canvas(44, 14); c.rect(1, 1, 42, 5, S_[2]); c.rect(1, 1, 42, 1, S_[4]); c.rect(5, 6, 34, 7, OUT); return c.outline()
def ladder(h=112):
    c = Canvas(18, h); c.rect(1, 0, 3, h, S_[3]); c.rect(1, 0, 1, h, S_[5]); c.rect(14, 0, 3, h, S_[2]); [(c.rect(4, y, 10, 2, S_[3]), c.rect(4, y, 10, 1, S_[4])) for y in range(6, h, 10)]; return c.outline()
def hook():
    """천장 고리: 쇠뱀이 물 수 있는 자리"""
    c = Canvas(22, 26); X, Y = np.meshgrid(np.arange(22) - 10.5, np.arange(26) - 16); d = np.hypot(X, Y); c.rect(9, 0, 4, 9, S_[3]); c.rect(9, 0, 1, 9, S_[5]); m = (d < 8.6) & (d > 4.6); c.mask(m, Y_[2]); c.mask(m & (X + Y < -5), Y_[3]); c.mask(m & (X + Y > 5), Y_[1]); a = np.degrees(np.arctan2(Y, X)) % 60; c.mask(m & (a < 22), '#1a1d20'); return c.outline()
def sticker():
    """확대해서 보는 점검 스티커"""
    W, H = 150, 96; c = Canvas(W, H); c.rect(4, 5, W - 8, H - 10, '#c9bf94'); c.rect(4, 5, W - 8, 18, '#2f6b52'); c.rect(4, 23, W - 8, 1, '#8e865f'); t = text('전기설비 점검필', 'Galmuri11-Bold'); c.mask(t, '#efe9cf', W // 2 - t.shape[1] // 2, 8)
    for i, (k, v) in enumerate((('구역', '4번 승강장'), ('담당', '야간 전기반'), ('결과', '이상 없음'))):
        y = 30 + i * 18; a = text(k, 'Galmuri9'); c.mask(a, '#5c5539', 14, y); c.rect(42, y + 12, 92, 1, '#9a9168'); b = text(v, 'Galmuri11'); [c.px(48 + x + (j < 5), y - 1 + j, '#23406e') for j, x in zip(*np.nonzero(b))]
    nz = noise(W, H, 6, 30, 30); shade(c, 4, 5, W - 8, H - 10, '#a3976a', lambda i, j: nz[j, i] * 1.6 - .9); [c.rect(W - 5 - i, H - 6 - (13 - i), 1, 14 - i, '#8e865f') for i in range(13)]; [c.rect(W - 5 - i, H - 5 - i, i + 1, 1, '#0a0e10') for i in range(8)]
    return c
def ministick():
    c = Canvas(13, 9); c.rect(1, 1, 11, 7, '#c9bf94'); c.rect(1, 1, 11, 2, '#2f6b52'); c.rect(3, 4, 7, 1, '#5c5539'); c.rect(3, 6, 5, 1, '#23406e'); return c
def entrance():
    """타이틀: 비 오는 거리의 폐쇄된 지하철 입구"""
    W, H = 124, 74; c = Canvas(W, H); c.rect(6, 22, 4, 52, S_[2]); c.rect(114, 22, 4, 52, S_[2]); c.rect(2, 14, 120, 9, S_[1]); c.rect(2, 14, 120, 1, S_[4]); c.rect(10, 23, 104, 51, '#0a1216'); c.dither(10, 44, 104, 30, '#0a1216', '#142a30')
    for i in range(6): c.rect(12 + i * 6, 72 - i * 5, 100 - i * 12, 2, '#1c3036')
    c.rect(24, 1, 76, 16, OUT); c.rect(25, 2, 74, 14, '#20393b'); c.rect(25, 2, 74, 1, W_[5]); t = text('폐쇄된 역', 'Galmuri11-Bold'); c.mask(t, CR[2], 62 - t.shape[1] // 2, 4)
    for y in (46, 56): c.rect(8, y, 108, 5, Y_[2]); [c.line(8 + i, y + 4, 12 + i, y, OUT) for i in range(0, 106, 9)]; [c.line(9 + i, y + 4, 13 + i, y, OUT) for i in range(0, 104, 9)]
    c.rect(48, 41, 28, 24, CR[2]); c.rect(48, 41, 28, 1, CR[3]); t = text('출입', 'Galmuri9'); c.mask(t, R_[1], 62 - t.shape[1] // 2, 43); t = text('금지', 'Galmuri9'); c.mask(t, R_[1], 62 - t.shape[1] // 2, 54); return c.outline()

def fist():
    """반대편 문에서 튀어나오는 역장의 주먹 (오른쪽을 향함)"""
    c = Canvas(46, 26); c.rect(1, 6, 18, 14, '#312c54'); c.rect(1, 6, 18, 2, '#4a4478'); c.rect(1, 17, 18, 3, '#1f1b38'); c.rect(17, 4, 6, 18, Y_[2]); c.rect(17, 4, 6, 2, Y_[3]); c.rect(17, 19, 6, 3, Y_[1]); X, Y = np.meshgrid(np.arange(46) - 32, np.arange(26) - 13)
    m = (np.abs(X / 12.0) ** 3 + np.abs(Y / 11.0) ** 3) < 1; c.mask(m, '#cfccc6'); c.mask(m & (Y < -4), '#f6f2e6'); c.mask(m & (Y > 6), '#8b8a92'); [c.rect(33, y, 11, 1, '#6d6a78') for y in (8, 13, 18)]; c.rect(26, 11, 8, 6, '#f6f2e6'); c.rect(26, 17, 9, 1, '#6d6a78'); return c.outline()

def items():
    d = dict(trainLit=train(True, open_=(1,)), trainDark=train(False), relief=relief(), clock=clock(), plate4=board('타는 곳', '4번 승강장', num='4', w=92), plateOld=board('갈아타는 곳', 'TRANSFER', col='#4d3f1a'), plateOut=board('나가는 곳', 'WAY OUT', dead=True), exitR=exitsign(), exitL=exitsign(L=True), exitOff=exitsign(False), door0=door(0), door1=door(1), bench=bench(), pillar=pillar(),
             fluor0=fluor(0), fluor1=fluor(1), poster0=poster(0), poster1=poster(1), poster2=poster(2), turn0=turnstile(0), turn1=turnstile(1), turn2=turnstile(2), office0=office(False), office1=office(True), lever0=lever(0), lever1=lever(1), term0=term(0), term1=term(1), em0=emlamp(0), em1=emlamp(1), shutter=shutter(), shutbox=shutbox(),
             exit0=exitdoor(0), exit1=exitdoor(1), seats=seats(False), seatsHalf=half_seats(), writing=writing(), hatch=hatch(), ladder=ladder(), ring=hook(), sticker=sticker(), ministick=ministick(), entrance=entrance(), fist=fist(), cardoor0=cardoor(0), cardoor1=cardoor(1))
    return d
BACK = dict(m_plat=bg_platform, m_tunnel=bg_tunnel, m_hall=bg_hall)
