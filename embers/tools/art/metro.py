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
def noise(w, h, s, sx=24, sy=24): return Noise(fbm(w, h, sx, sy, s, 2))

# ───────── 타일 ─────────
def solid(seed, deep=False):
    """큰 돌덩이. 이음새는 어둡고 윗면만 밝다"""
    c = Canvas(T, T); b, l, h = ('#1a2327', '#11181b', '#253135') if not deep else ('#0f1518', '#0b1012', '#141b1f')
    c.rect(0, 0, T, T, b); x = 15 if seed % 2 else 7; c.rect(0, 15, T, 1, l); c.rect(x, 0, 1, 16, l); c.rect(0, 0, T, 1, h); c.dots(R(x) + 1, 1, 1, 21, h) if x < 15 else c.dots(0, 1, 1, 21, h)
    if seed == 1 and not deep: c.line(3, 4, 6, 8, l); c.line(6, 8, 5, 12, l)
    if seed == 3: c.rect(10, 5, 3, 2, h); c.rect(3, 10, 2, 1, h)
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
    c = Canvas(T, T); r = np.random.default_rng(f * 7 + 1); c.rect(0, 9, T, 7, '#0b2a33'); c.rect(0, 9, T, 1, '#3f9aa0'); c.rect(2, 11, 5, 1, '#1c5560'); c.rect(9, 13, 4, 1, '#1c5560'); q = [8] + [int(v) for v in r.integers(2, 13, 5)] + [8]
    for w, col in ((3, '#1f8f8c'), (1, '#eafff6')): [c.line(i * 16 / 6, a, (i + 1) * 16 / 6, b, col, w) for i, (a, b) in enumerate(zip(q, q[1:]))]
    for _ in range(3): c.dots(r.integers(0, 22), r.integers(0, 9), 2, 2, '#9ff5e6')
    return c
def wall(k, seed=0):
    """뒷벽. 앞의 인물보다 어둡고 조용하게"""
    c = Canvas(T, T)
    if k in ('carb', 'carw'):                                                          # 객차 안쪽 벽
        c.rect(0, 0, T, T, '#3a453f'); c.rect(0, 0, T, 1, '#48554d')
        if k == 'carw': c.rect(0, 0, T, T, '#0b1418'); c.line(2, 12, 9, 3, '#14242a'); c.line(4, 13, 11, 4, '#14242a')
        elif seed % 3 == 0: c.rect(15, 1, 1, 15, '#323c37')
        return c
    if k == 'conc':
        c.rect(0, 0, T, T, '#1f2a2e'); c.rect(0, 15, T, 1, '#172024'); c.rect(0, 0, T, 1, '#263338')
        if seed == 2: c.line(9, 3, 6, 8, '#172024'); c.line(6, 8, 8, 13, '#172024')
        return c
    b, h, l = {'tile': ('#2b4341', '#38544f', '#1d2f30'), 'band': ('#80601d', '#a57f2b', '#4a3512'), 'low': ('#1f3132', '#2a403f', '#152224')}[k]; r = np.random.default_rng(seed + 9); c.rect(0, 0, T, T, b)
    for y in (0, 8):                                                                    # 한 칸에 타일 두 줄(12x12 도트)
        o = 0 if y else 8; Y = R(y); c.dots(0, Y + 11, 24, 1, l)
        for x in (o, o - 16): X = R(x); c.dots(X + 23, Y, 1, 12, l); c.dots(X, Y, 23, 1, h)
        if not o and k != 'band' and seed: c.dots(0, Y, 23, 11, {1: h, 2: '#263b3a'}.get(seed, b) if k == 'tile' else '#1b2b2c')                                # 온전한 타일 한 장만 색이 다르다
    if k == 'band': c.rect(0, 0, T, 2, '#1d2f30'); c.rect(0, 14, T, 2, '#1d2f30'); c.dots(0, 3, 24, 1, '#c99e38')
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
            if not lit: [c.line(w + 4, 40, w + 17, 27, '#23393e') for i in range(1)]; [c.line(w + 9, 40, w + 24, 25, '#1c2f34') for i in range(1)]
    t = text('종점', 'Galmuri9'); c.rect(W // 2 - 20, 7, 40, 0, OUT); c.frame(1, 4, W - 2, H - 10, OUT)
    if not lit:
        r = np.random.default_rng(4)                                                       # 창틀에서 흘러내린 녹물과 벗겨진 칠
        for x in (20, 47, 82, 93, 121, 140, 176, 205, 231, 268, 291, 330, 352): h = int(r.integers(5, 22)); c.dots(R(x), R(52), 2, h, S_[2]); c.dots(R(x), R(52) + h, 1, 4, S_[2])
        for x, w in ((58, 9), (152, 6), (243, 12), (318, 7)): c.rect(x, 61, w, 5, S_[2]); c.rect(x + 2, 64, w, 2, S_[3])
        c.rect(2, 88, W - 4, 4, S_[2])
    return c

# ───────── 배경 ─────────
def bg_platform():
    """선로 건너편: 불 꺼진 맞은편 승강장. 뒤로 갈수록 색을 줄여 앞의 인물이 도드라지게 한다"""
    W, H = 720, 330; c = Canvas(W, H); A, B_, C_, D, L = '#1a2a2d', '#21363a', '#2a4346', '#142023', '#3a5a5a'; hz = 214; c.rect(0, 0, W, H, '#0d1518'); c.rect(0, 40, W, hz - 40, B_)
    for y in range(46, hz, 14):                                                    # 큰 벽타일
        c.rect(0, y, W, 1, A)
        for x in range((y // 14 % 2) * 14, W, 28): c.rect(x, y, 1, 14, A)
    r = np.random.default_rng(3)
    for _ in range(46): x, y = int(r.integers(0, W // 28)) * 28, 46 + int(r.integers(0, 12)) * 14; x += ((y // 14) % 2) * 14; c.rect(x + 1, y + 1, 27, 13, A if r.random() < .6 else C_)
    c.rect(0, 40, W, 9, D); c.rect(0, 49, W, 4, A); c.rect(0, 118, W, 13, '#4a3f22'); c.rect(0, 118, W, 1, '#7a6632'); c.rect(0, 130, W, 1, D)
    for k, x in enumerate(range(46, W, 120)):                                      # 역명판과 광고틀
        if k % 2 == 0:
            c.rect(x, 90, 84, 32, D); c.rect(x + 2, 92, 80, 28, '#8a8f74'); c.rect(x + 2, 92, 80, 1, '#aeb294'); c.rect(x + 2, 112, 80, 8, '#6b5a2a'); t = text('종점', 'Galmuri11-Bold'); c.mask(t, '#1b2322', x + 42 - t.shape[1] / 2, 97); c.line(x + 6, 96, x + 20, 109, '#6d7259'); c.line(x + 60, 94, x + 76, 108, '#6d7259')
        else: c.rect(x, 80, 76, 54, D); c.rect(x + 2, 82, 72, 50, '#1c2c30'); c.rect(x + 2, 82, 72, 1, L); c.rect(x + 8, 90, 26, 30, '#24393e'); c.rect(x + 40, 92, 26, 3, '#2f4a4e'); c.rect(x + 40, 99, 20, 3, '#2f4a4e'); c.rect(x + 40, 106, 23, 3, '#2f4a4e')
    for x in range(0, W, 120):                                                     # 기둥
        c.rect(x + 18, 40, 20, hz - 40, C_); c.rect(x + 18, 40, 3, hz - 40, L); c.rect(x + 32, 40, 6, hz - 40, D); c.rect(x + 18, 118, 14, 13, '#6b5a2a'); c.rect(x + 32, 118, 6, 13, '#30280f'); c.rect(x + 15, hz - 8, 26, 8, A); c.rect(x + 15, hz - 8, 26, 1, L)
    c.rect(0, 32, W, 9, A); c.rect(0, 40, W, 1, L); [c.rect(x, 34, 2, 5, D) for x in range(4, W, 14)]
    c.rect(0, hz, W, 4, '#55625c'); c.rect(0, hz, W, 1, '#a8883c'); c.rect(0, hz + 4, W, 26, '#121b1e'); c.rect(0, hz + 4, W, 2, '#070b0d'); [c.rect(x, hz + 8, 1, 20, '#0c1316') for x in range(0, W, 30)]
    c.rect(0, hz + 30, W, 90, '#0a1012'); [c.rect(x, hz + 41, 13, 3, '#1b2427') for x in range(0, W, 22)]; c.rect(0, hz + 37, W, 2, '#3c4a4e'); c.rect(0, hz + 49, W, 3, '#4d5e62'); c.rect(0, hz + 49, W, 1, '#7d9094')
    for x in (182, 422, 662): c.rect(x + 8, 32, 1, 18, '#0a1012'); c.rect(x + 40, 32, 1, 18, '#0a1012'); c.rect(x, 50, 50, 5, '#26373a'); c.rect(x, 50, 50, 1, '#4b6a68'); c.rect(x + 2, 54, 46, 2, '#4b6462')
    return c

def bg_tunnel():
    """유치선: 어둠 속에 줄지어 선 죽은 열차들"""
    W, H = 640, 330; c = Canvas(W, H); A, B_, D = '#1a282f', '#1c2b33', '#0e161a'; c.rect(0, 0, W, H, D); c.dither(0, 20, W, 200, '#1a282f', '#31474f', 5)
    for x in range(0, W, 80):                                                       # 터널 뼈대
        for j in range(0, 230): k = 20 * max(0, 1 - j / 64) ** 2; c.run(x + 30 - k, j, 11 + k * 2, 1, A); c.run(x + 30 - k, j, 1.4, 1, '#2a3f47'); c.run(x + 38 + k, j, 3, 1, '#0a1013')
    for y, s in ((40, 14), (52, 20), (60, 9)): c.curve(lambda x: y + s * 4 * ((x % 160) / 160) * (1 - (x % 160) / 160), 0, W, '#2a3f47')          # 전차선
    for x, y in ((-20, 122), (330, 122)):
        c.rect(x, y, 300, 88, '#24363d'); c.rect(x, y, 300, 1, '#466068'); c.rect(x, y + 1, 300, 4, '#2d434b'); c.rect(x + 6, y - 5, 288, 5, '#18252b'); c.rect(x + 40, y - 9, 34, 4, '#18252b'); c.rect(x + 190, y - 9, 34, 4, '#18252b')
        for k in range(9):
            a = x + 12 + k * 32
            if k % 3 == 1: c.rect(a - 3, y + 9, 26, 74, '#1c2b31'); c.rect(a + 9, y + 9, 2, 74, '#121c21'); c.rect(a, y + 14, 8, 24, '#0a1115'); c.rect(a + 12, y + 14, 8, 24, '#0a1115'); c.rect(a, y + 14, 8, 1, '#35505a'); c.rect(a + 12, y + 14, 8, 1, '#35505a')
            else: c.rect(a - 2, y + 13, 25, 26, '#121c21'); c.rect(a - 1, y + 14, 23, 24, '#0a1115'); c.rect(a - 1, y + 14, 23, 1, '#35505a'); c.line(a + 4, y + 34, a + 14, y + 20, '#16242a')
        c.rect(x, y + 52, 300, 6, '#1d4236'); c.rect(x, y + 52, 300, 1, '#2c6350'); c.rect(x, y + 82, 300, 6, '#18252b'); c.rect(x + 8, y + 88, 284, 8, '#0a1013')
    for x in (312, 624): c.rect(x + 1, 154, 4, 66, '#24363d'); c.rect(x + 1, 154, 1, 66, '#466068'); c.rect(x - 3, 136, 12, 20, OUT); c.rect(x - 2, 137, 10, 18, '#18252b'); c.rect(x, 139, 6, 6, R_[2]); c.rect(x + 1, 140, 2, 2, R_[3]); c.rect(x, 147, 6, 6, '#10231d')
    c.rect(0, 218, W, 112, '#0a1013'); [c.rect(x, 226, 14, 3, '#182226') for x in range(0, W, 24)]; c.rect(0, 222, W, 2, '#3c5057'); c.rect(0, 222, W, 1, '#5b747c'); return c

def bg_hall():
    """옛 중앙 개찰구의 큰 홀. 두 얼굴의 부조가 시계 위에 있다."""
    W, H = 640, 330; c = Canvas(W, H); A, B_, D, L, F = '#3b5055', '#4a6166', '#223036', '#7f9b9c', '#30434a'; c.rect(0, 0, W, H, F)
    for y in range(44, 226, 18): c.rect(0, y, W, 1, D); [c.rect(x, y, 1, 18, D) for x in range((y // 18 % 2) * 20, W, 40)]
    for k in range(4):                                                               # 아치 복도
        cx = 80 + k * 160; X, Y = c.xy(cx); arch = lambda r, y0: (np.abs(X) < r) & (Y > y0) | (np.hypot(X, Y - y0) < r); m = arch(57, 112); rim = arch(65, 112) & ~m
        c.mask(rim, A); c.mask(rim & (X < 0) & ~arch(63, 112), L); c.mask(rim & arch(59, 112), D); c.mask(m, '#263840'); m2 = arch(41, 128); c.mask(arch(47, 126) & ~m2, '#314850'); c.mask(m2, '#3d5760')
        for j in range(7): c.mask(m2 & (Y > 168 + j * 8) & (Y < 172 + j * 8), '#4a6770')                    # 안쪽 계단
        for a in range(-75, 76, 25): t = np.radians(a); c.line(cx + np.sin(t) * 58, 112 - np.cos(t) * 58, cx + np.sin(t) * 64, 112 - np.cos(t) * 64, D)
        c.rect(cx - 6, 43, 12, 18, B_); c.rect(cx - 6, 43, 12, 1, L); c.rect(cx - 6, 43, 1, 18, L); c.rect(cx + 4, 44, 2, 17, D)
    for k in range(5):
        x = k * 160 - 11; c.rect(x, 62, 22, 168, A); c.rect(x, 62, 2, 168, L); c.rect(x + 17, 62, 5, 168, D); [(c.rect(x + 5 + i * 4, 74, 1, 144, F), c.rect(x + 6 + i * 4, 74, 1, 144, B_)) for i in range(3)]
        c.rect(x - 5, 54, 32, 9, B_); c.rect(x - 5, 54, 32, 1, L); c.rect(x - 5, 62, 32, 1, D); c.rect(x - 4, 218, 30, 12, B_); c.rect(x - 4, 218, 30, 1, L)
    c.rect(0, 0, W, 26, D); c.rect(0, 26, W, 17, A); c.rect(0, 26, W, 1, L); c.rect(0, 42, W, 2, D); [(c.rect(i, 31, 7, 8, D), c.rect(i, 31, 7, 1, F)) for i in range(4, W, 14)]
    c.rect(0, 226, W, 104, '#1a262b'); c.rect(0, 226, W, 1, L); [c.rect(x, 228, 1, 30, '#26363c') for x in range(0, W, 40)]; return c

def relief():
    """야누스 부조와 멈춘 시계"""
    c = Canvas(96, 84); X, Y = c.xy(47.5, 40); d = np.hypot(X, Y)
    c.mask(d < 39, Y_[0]); c.mask(d < 37, '#1d2a31'); c.mask((d < 37) & (d > 34), Y_[1]); c.mask((d < 37) & (d > 35) & (X + Y < -20), Y_[3])
    for s in (-1, 1):
        x = X * s; prof = 15 + np.where(np.abs(Y + 3) < 5, 5 * (1 - np.abs(Y + 3) / 5), 0) + np.where(np.abs(Y - 8) < 3, 2, 0) - np.where((Y > -12) & (Y < -8), 3, 0) - np.clip(Y - 14, 0, 9)
        m = (x > 0) & (x < prof) & (Y > -22) & (Y < 21); c.mask(m, '#7c8a86' if s < 0 else '#5b6a6b'); c.mask(m & (x > prof - 3), '#c3cdc2' if s < 0 else '#8b9a95'); c.mask(m & (Y < -13), Y_[1] if s < 0 else Y_[0]); c.mask(m & (np.abs(Y + 7) < 1.2) & (x > 6) & (x < 13), OUT)
    return c.outline()

def clock():
    c = Canvas(34, 40); X, Y = c.xy(16.5, 20.5); d = np.hypot(X, Y); c.rect(15, 0, 4, 8, S_[2]); c.mask(d < 15.5, S_[1]); c.mask(d < 14, S_[3]); c.mask(d < 12.4, CR[2]); c.mask((d < 12.4) & (Y < -6), CR[3])
    for a in range(12): c.rect(16 + np.cos(a * .5236) * 10, 20 + np.sin(a * .5236) * 10, 1, 1, OUT)
    c.line(16, 20, 16, 13, OUT); c.line(16, 20, 21, 23, OUT); c.px(16, 20, R_[2]); return c.outline()

# ───────── 표지판 · 소품 ─────────
def board(s, sub='', col=None, w=0, num='', dead=False):
    """천장에 매달린 안내판"""
    a = text(s, 'Galmuri11-Bold'); b = text(sub, 'Galmuri7') if sub else Text(np.zeros((0, 0), bool)); tw = int(max(a.shape[1], b.shape[1] if sub else 0)) + 1; W = max(w, tw + 16 + (20 if num else 0)); H = 26 if sub else 20
    c = Canvas(W + 2, H + 8); c.rect(8, 0, 2, 8, S_[1]); c.rect(W - 9, 0, 2, 8, S_[1]); c.rect(1, 7, W, H, OUT); bg = '#1a2426' if dead else (col or '#20393b'); c.rect(2, 8, W - 2, H - 2, bg); c.rect(2, 8, W - 2, 1, W_[5]); x = 9
    if num: X, Y = c.xy(13.5, 6.5 + H / 2); c.mask(np.hypot(X, Y) < 8.6, Y_[2]); n = text(num, 'Galmuri11-Bold'); c.mask(n, OUT, 14 - n.shape[1] / 2, 7 + H // 2 - n.shape[0] / 2); x = 27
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
        c.rect(8, 10, 24, 15, Y_[2]); c.rect(8, 10, 24, 1, Y_[3]); t = text('직원용', 'Galmuri7'); c.mask(t, OUT, 20 - t.shape[1] / 2, 12); c.rect(11, 20, 18, 2, OUT); c.rect(28, 31, 4, 7, S_[4]); c.rect(28, 31, 4, 1, S_[5]); c.rect(29, 34, 2, 2, OUT)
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
    c.rect(3, 0, 2, 192, W_[6]); c.rect(20, 0, 7, 192, W_[2]); c.rect(3, 0, 24, 12, W_[1]); c.rect(3, 12, 24, 3, W_[2]); [(c.rect(x, y, 7, 7, W_[k]), c.rect(x, y, 7, 1, W_[k + 1])) for x, y, k in ((4, 32, 3), (12, 72, 1), (8, 120, 3), (12, 168, 1), (4, 144, 2))]; c.rect(3, 104, 24, 14, Y_[1]); c.rect(3, 104, 24, 1, Y_[3]); c.rect(20, 104, 7, 14, Y_[0]); c.rect(1, 184, 28, 8, F_[2]); c.rect(1, 184, 28, 1, F_[4]); return c.outline()
def fluor(on):
    c = Canvas(52, 12); c.rect(10, 0, 1, 5, S_[2]); c.rect(41, 0, 1, 5, S_[2]); c.rect(1, 4, 50, 4, S_[2]); c.rect(1, 4, 50, 1, S_[4]); c.rect(3, 8, 46, 2, '#f4fff0' if on else '#26332f'); c.outline(); return c
def poster(k):
    c = Canvas(34, 46); c.rect(1, 1, 32, 44, S_[1]); c.frame(1, 1, 32, 44, S_[3]); b, f = [('#7a6a45', '#2a2417'), ('#31565a', '#a8c3b0'), ('#6d2f27', '#e3c7a0')][k]; c.rect(3, 3, 28, 40, b)
    if k == 0: t = text('발빠짐', 'Galmuri7'); c.mask(t, f, 17 - t.shape[1] / 2, 6); t = text('주의', 'Galmuri11-Bold'); c.mask(t, f, 17 - t.shape[1] / 2, 16); c.rect(8, 32, 18, 2, f); c.line(14, 31, 20, 38, f)
    if k == 1: c.rect(3, 26, 28, 17, '#1d3a40'); [c.rect(5 + i * 6, 20 - i % 3 * 3, 4, 20, '#254b50') for i in range(5)]; t = text('막차', 'Galmuri9'); c.mask(t, f, 17 - t.shape[1] / 2, 7)
    if k == 2: X, Y = c.xy(16.5, 20); c.mask(np.hypot(X, Y) < 9, f); c.mask(np.hypot(X, Y) < 6, b); c.rect(6, 33, 22, 2, f); c.rect(9, 37, 16, 1, f)
    [c.line(*q, S_[1]) for q in (((4, 30, 10, 22), (24, 5, 30, 12)), ((5, 12, 9, 4), (22, 40, 29, 30)), ((4, 38, 11, 43), (25, 4, 30, 10)))[k]]
    if k != 1: [c.run(33 - 1 - i, 44 - (8 - i), 1, 9 - i, W_[1]) for i in range(8)]
    return c
def turnstile(on):
    c = Canvas(44, 40); c.rect(2, 8, 40, 31, S_[2]); c.rect(2, 8, 40, 1, S_[5]); c.rect(2, 9, 40, 3, S_[4]); c.rect(2, 12, 40, 1, S_[1]); c.rect(36, 13, 6, 26, S_[1]); c.rect(6, 17, 26, 15, S_[1]); c.rect(6, 17, 26, 1, S_[0]); c.rect(2, 35, 40, 4, S_[0]); c.rect(9, 5, 10, 3, S_[3]); c.rect(9, 5, 10, 1, S_[5]); c.rect(12, 6, 4, 1, OUT)
    L = {0: (R_[2], R_[3]), 1: (GR[2], GR[3]), 2: ('#1a1f22', '#262d31')}[on]; c.rect(24, 2, 9, 6, OUT); c.rect(25, 3, 7, 4, L[0]); c.rect(26, 3, 3, 2, L[1]); c.rect(10, 21, 18, 6, OUT); c.rect(12, 23, 14, 2, L[0]); return c.outline()
def office(lit):
    """역무실"""
    W, H = 150, 104; c = Canvas(W, H); c.rect(1, 1, W - 2, H - 1, '#4a675d'); c.rect(1, 1, W - 2, 16, S_[1]); c.rect(1, 1, W - 2, 1, S_[4]); c.rect(1, 16, W - 2, 1, OUT); t = text('역 무 실', 'Galmuri11-Bold'); c.mask(t, CR[2] if lit else W_[5], W // 2 - t.shape[1] / 2, 4)
    g = ('#a8853a', '#e0bd63', '#f7e3a2') if lit else ('#0a1215', '#13211f', '#1c302e')
    c.rect(8, 22, 84, 44, OUT); c.rect(10, 24, 80, 40, g[0]); c.rect(10, 24, 80, 7, g[1]); c.rect(10, 24, 80, 2, g[2])
    c.rect(20, 34, 16, 20, '#0c1012'); c.rect(18, 32, 20, 3, '#0c1012'); c.rect(26, 54, 4, 10, '#0c1012'); c.rect(56, 52, 30, 12, '#141a1a'); c.rect(60, 44, 12, 8, '#141a1a'); c.rect(49, 24, 2, 40, OUT); c.rect(8, 66, 84, 4, S_[3]); c.rect(8, 66, 84, 1, S_[5]); c.rect(40, 58, 22, 6, OUT); c.rect(42, 59, 18, 4, g[1])
    for y in range(72, H, 8): c.rect(4, y + 7, 92, 1, '#3a544d'); [c.rect(x, y, 1, 7, '#3a544d') for x in range(4 + (y // 8 % 2) * 8, 96, 16)]
    c.rect(104, 22, 38, 82, S_[0]); c.rect(107, 25, 32, 79, '#0a1013' if not lit else '#6b4c1c')
    if lit: c.dither(107, 25, 32, 79, '#6b4c1c', '#c0913f'); c.rect(110, 25, 4, 79, '#e0bd63'); c.rect(114, 25, 1, 79, '#8a6426')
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
    c = Canvas(24, 30); c.rect(2, 2, 20, 26, S_[2]); c.rect(2, 2, 20, 1, S_[5]); c.rect(2, 2, 1, 26, S_[4]); c.rect(19, 3, 3, 25, S_[1]); c.rect(5, 6, 14, 14, OUT); X, Y = c.xy(11.5, 12.5); d = np.hypot(X, Y); c.mask(d < 5.4, '#b9764a'); c.mask(d < 3.6, '#eafff6' if on else '#3a2418'); c.mask(d < 2, '#38d3c0' if on else OUT); c.rect(6, 23, 5, 3, GR[2] if on else R_[1]); c.rect(13, 23, 5, 1, OUT); c.rect(13, 25, 5, 1, OUT); return c.outline()
def emlamp(on):
    """비상등(저장 지점)"""
    c = Canvas(24, 36); c.rect(9, 18, 6, 16, S_[2]); c.rect(9, 18, 1, 16, S_[4]); c.rect(5, 32, 14, 3, S_[1]); c.rect(3, 12, 18, 9, S_[2]); c.rect(3, 12, 18, 1, S_[4]); c.rect(17, 13, 4, 8, S_[1]); c.rect(6, 16, 6, 2, GR[2] if on else R_[1]); X, Y = c.xy(0, 0)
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
    W, H = 52, 88; c = Canvas(W, H); c.rect(1, 1, 50, 87, S_[1]); c.rect(1, 1, 50, 1, S_[4]); c.rect(1, 1, 3, 87, S_[3]); c.rect(47, 1, 4, 87, S_[0]); c.rect(4, 3, 43, 11, OUT); t = text('출 구', 'Galmuri9'); c.mask(t, GR[3] if on else W_[4], 26 - t.shape[1] / 2, 4); c.rect(5, 15, 42, 73, OUT)
    if on:
        X, Y = c.xy(25.5, 52); d = np.hypot(X / 20, Y / 38); in_ = (np.abs(X) < 21) & (np.abs(Y) < 36)
        for k, col in enumerate(('#123c46', '#1f7f80', '#5fd8c4', '#eafff6')): c.mask(in_ & (d < 1.1 - k * .27), col)
    else:
        for x in (6, 27): c.rect(x, 16, 20, 72, S_[2]); c.rect(x, 16, 1, 72, S_[4]); c.rect(x + 19, 16, 1, 72, S_[0]); c.rect(x + 4, 22, 12, 26, OUT); c.rect(x + 5, 23, 10, 24, '#13211f'); c.line(x + 6, 44, x + 13, 28, '#1f3532')
        c.rect(22, 54, 3, 10, S_[5]); c.rect(28, 54, 3, 10, S_[5])
    return c.outline()
def seats(clean):
    c = Canvas(124, 34); a, b, d = ('#2f7a5a', '#4fae82', '#1b4a37') if clean else ('#3c4a42', '#4f5e53', '#28332d')
    c.rect(1, 1, 122, 16, a); c.rect(1, 1, 122, 1, b); c.rect(1, 18, 122, 7, a); c.rect(1, 18, 122, 1, b); c.rect(1, 25, 122, 8, S_[1]); c.rect(1, 25, 122, 1, S_[3])
    for i in range(1, 7): c.rect(1 + i * 18, 2, 1, 23, d)
    if not clean: [c.rect(1 + i * 18 + 2, 19, 15, 2, '#66735f') for i in range(7)]; [c.rect(1 + i * 18 + 3, 3, 12, 1, '#66735f') for i in range(7)]; c.line(41, 6, 47, 13, d); c.line(95, 5, 99, 14, d)
    return c.outline()
def half_seats():
    """한쪽만 먼지가 닦인 좌석"""
    a, b = seats(False), seats(True); a.a[:, R(70):] = b.a[:, R(70):]; return a
def writing():
    """유리창의 손글씨"""
    c = Canvas(104, 30); r = np.random.default_rng(5); x = 2
    for ch in '오늘도 여기까지':
        if ch == ' ': x += 7; continue
        t = text(ch, 'Galmuri11'); y = 7 + int(r.integers(-2, 3)); sh = r.uniform(-.18, .1)
        for j, i in zip(*np.nonzero(t.m)): c.dots(R(x) + i - round(j * sh), R(y) + j, 1, 1, '#d9eadf')
        x += t.shape[1] + 1
    c.line(3, 24, 90, 22, '#8fa89a'); return c
def hatch():
    c = Canvas(44, 14); c.rect(1, 1, 42, 5, S_[2]); c.rect(1, 1, 42, 1, S_[4]); c.rect(5, 6, 34, 7, OUT); return c.outline()
def ladder(h=112):
    c = Canvas(18, h); c.rect(1, 0, 3, h, S_[3]); c.rect(1, 0, 1, h, S_[5]); c.rect(14, 0, 3, h, S_[2]); [(c.rect(4, y, 10, 2, S_[3]), c.rect(4, y, 10, 1, S_[4])) for y in range(6, h, 10)]; return c.outline()
def hook():
    """천장 고리: 쇠뱀이 물 수 있는 자리"""
    c = Canvas(22, 26); X, Y = c.xy(10.5, 16); d = np.hypot(X, Y); c.rect(9, 0, 4, 9, S_[3]); c.rect(9, 0, 1, 9, S_[5]); m = (d < 8.6) & (d > 4.6); c.mask(m, Y_[2]); c.mask(m & (X + Y < -5), Y_[3]); c.mask(m & (X + Y > 5), Y_[1]); a = np.degrees(np.arctan2(Y, X)) % 60; c.mask(m & (a < 22), '#1a1d20'); return c.outline()
def sticker():
    """확대해서 보는 점검 스티커"""
    W, H = 150, 96; c = Canvas(W, H); c.rect(4, 5, W - 8, H - 10, '#c9bf94'); c.rect(4, 5, W - 8, 18, '#2f6b52'); c.rect(4, 23, W - 8, 1, '#8e865f'); t = text('전기설비 점검필', 'Galmuri11-Bold'); c.mask(t, '#efe9cf', W // 2 - t.shape[1] / 2, 8)
    for i, (k, v) in enumerate((('구역', '4번 승강장'), ('담당', '야간 전기반'), ('결과', '이상 없음'))):
        y = 30 + i * 18; a = text(k, 'Galmuri9'); c.mask(a, '#5c5539', 14, y); c.rect(42, y + 12, 92, 1, '#9a9168'); b = text(v, 'Galmuri11'); [c.dots(R(48) + x + (j < 7), R(y - 1) + j, 1, 1, '#23406e') for j, x in zip(*np.nonzero(b.m))]
    [c.run(W - 5 - i, H - 6 - (13 - i), 1, 14 - i, '#8e865f') for i in range(13)]; [c.run(W - 5 - i, H - 5 - i, i + 1, 1, '#0a0e10') for i in range(8)]
    return c
def ministick():
    c = Canvas(13, 9); c.rect(1, 1, 11, 7, '#c9bf94'); c.rect(1, 1, 11, 2, '#2f6b52'); c.rect(3, 4, 7, 1, '#5c5539'); c.rect(3, 6, 5, 1, '#23406e'); return c
def entrance():
    """타이틀: 비 오는 거리의 폐쇄된 지하철 입구"""
    W, H = 124, 74; c = Canvas(W, H); c.rect(6, 22, 4, 52, S_[2]); c.rect(114, 22, 4, 52, S_[2]); c.rect(2, 14, 120, 9, S_[1]); c.rect(2, 14, 120, 1, S_[4]); c.rect(10, 23, 104, 51, '#0a1216'); c.dither(10, 44, 104, 30, '#0a1216', '#142a30')
    for i in range(6): c.rect(12 + i * 6, 72 - i * 5, 100 - i * 12, 2, '#1c3036')
    c.rect(24, 1, 76, 16, OUT); c.rect(25, 2, 74, 14, '#20393b'); c.rect(25, 2, 74, 1, W_[5]); t = text('폐쇄된 역', 'Galmuri11-Bold'); c.mask(t, CR[2], 62 - t.shape[1] / 2, 4)
    for y in (46, 56): c.rect(8, y, 108, 5, Y_[2]); [c.line(8 + i, y + 4, 12 + i, y, OUT) for i in range(0, 106, 9)]; [c.line(9 + i, y + 4, 13 + i, y, OUT) for i in range(0, 104, 9)]
    c.rect(48, 41, 28, 24, CR[2]); c.rect(48, 41, 28, 1, CR[3]); t = text('출입', 'Galmuri9'); c.mask(t, R_[1], 62 - t.shape[1] / 2, 43); t = text('금지', 'Galmuri9'); c.mask(t, R_[1], 62 - t.shape[1] / 2, 54); return c.outline()

def fist():
    """반대편 문에서 튀어나오는 역장의 주먹 (오른쪽을 향함)"""
    c = Canvas(46, 26); c.rect(1, 6, 18, 14, '#312c54'); c.rect(1, 6, 18, 2, '#4a4478'); c.rect(1, 17, 18, 3, '#1f1b38'); c.rect(17, 4, 6, 18, Y_[2]); c.rect(17, 4, 6, 2, Y_[3]); c.rect(17, 19, 6, 3, Y_[1]); X, Y = c.xy(32, 13)
    m = (np.abs(X / 12.0) ** 3 + np.abs(Y / 11.0) ** 3) < 1; c.mask(m, '#cfccc6'); c.mask(m & (Y < -4), '#f6f2e6'); c.mask(m & (Y > 6), '#8b8a92'); [c.rect(33, y, 11, 1, '#6d6a78') for y in (8, 13, 18)]; c.rect(26, 11, 8, 6, '#f6f2e6'); c.rect(26, 17, 9, 1, '#6d6a78'); return c.outline()

def items():
    d = dict(trainLit=train(True, open_=(1,)), trainDark=train(False), relief=relief(), clock=clock(), plate4=board('타는 곳', '4번 승강장', num='4', w=92), plateOld=board('갈아타는 곳', 'TRANSFER', col='#4d3f1a'), plateOut=board('나가는 곳', 'WAY OUT', dead=True), exitR=exitsign(), exitL=exitsign(L=True), exitOff=exitsign(False), door0=door(0), door1=door(1), bench=bench(), pillar=pillar(),
             fluor0=fluor(0), fluor1=fluor(1), poster0=poster(0), poster1=poster(1), poster2=poster(2), turn0=turnstile(0), turn1=turnstile(1), turn2=turnstile(2), office0=office(False), office1=office(True), lever0=lever(0), lever1=lever(1), term0=term(0), term1=term(1), em0=emlamp(0), em1=emlamp(1), shutter=shutter(), shutbox=shutbox(),
             exit0=exitdoor(0), exit1=exitdoor(1), seats=seats(False), seatsHalf=half_seats(), writing=writing(), hatch=hatch(), ladder=ladder(), ring=hook(), sticker=sticker(), ministick=ministick(), entrance=entrance(), fist=fist(), cardoor0=cardoor(0), cardoor1=cardoor(1))
    return d
BACK = dict(m_plat=bg_platform, m_tunnel=bg_tunnel, m_hall=bg_hall)
