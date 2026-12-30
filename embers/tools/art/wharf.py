"""5스테이지의 배와 나루의 물건. 좌표는 도트(D). 배의 갑판 자리와 폭은 src/game/water.js 의 HULL 과 같다."""
import numpy as np
from pix import *
from hospital import D
from street import K0, BIG, SML
from canal import NV, VI, ST, RS, OW, LP, MS
from plaza import BZ
from text import text

IR = ['#0c1018', '#1b222e', '#2d3744', '#46535f', '#6b7a84', '#a0adb0', '#dbe3dc']                                            # 쇠
YP = ['#4a3414', '#84601f', '#c49632', '#ecc75c']                                                                             # 벗겨진 노란 칠
def poly(c, P, col):
    Y, X = np.mgrid[:c.H, :c.W].astype(float); X += .5; Y += .5; m = np.zeros(X.shape, bool); n = len(P)
    for i in range(n):
        (x0, y0), (x1, y1) = P[i], P[(i + 1) % n]; k = (y0 > Y) != (y1 > Y); m ^= k & (X < (x1 - x0) * (Y - y0) / ((y1 - y0) or 1e-9) + x0)
    if col: c.a[m] = (*rgb(col), 255)
    return m
def spline(P, x): xs, ys = zip(*P); return np.interp(x, xs, ys) if len(P) < 3 else _smooth(xs, ys, x)
def _smooth(xs, ys, x):
    """점들을 지나는 부드러운 곡선"""
    xs, ys = np.array(xs, float), np.array(ys, float); m = np.gradient(ys, xs); i = np.clip(np.searchsorted(xs, x, 'right') - 1, 0, len(xs) - 2); h = xs[i + 1] - xs[i]; t = np.clip((x - xs[i]) / h, 0, 1); return (2 * t ** 3 - 3 * t ** 2 + 1) * ys[i] + (t ** 3 - 2 * t ** 2 + t) * h * m[i] + (-2 * t ** 3 + 3 * t ** 2) * ys[i + 1] + (t ** 3 - t ** 2) * h * m[i + 1]
def hull(c, x0, x1, top, bot, pal, n=5, seed=1, base=3, wet=None, seam=38):
    """널을 이어 붙인 뱃전. top, bot: x → y. 널은 뱃전의 휜 선을 따라 간다. wet: 이 높이 아래는 젖어 어둡다"""
    g = np.random.default_rng(seed); tone = g.integers(-1, 2, (n + 1, 40)) * .6; off = g.integers(0, seam, n + 1); nz = Noise(fbm(c.W, c.H, 34, 7, seed, 3))
    for x in range(int(x0), int(x1)):
        a, b = float(top(x)), float(bot(x))
        if b - a < 2: continue
        for y in range(int(round(a)), int(round(b))):
            if not (0 <= x < c.W and 0 <= y < c.H): continue
            t = (y - a) / (b - a) * n; k = min(n - 1, int(t)); f = t - k; s = int((x + off[k]) // seam); v = base + tone[k, s % 40] + (nz[y, x] - .5) * 2.4 - t * .16; e = (b - a) / n
            if f * e < 1: v = 0 if k else v
            elif f * e < 2: v += 1
            if (x + off[k]) % seam < 1 and k: v = min(v, 1)
            if wet and y > wet: v -= 1.4
            c.a[y, x] = (*rgb(pal[int(np.clip(round(v), 0, len(pal) - 1))]), 255)
def edge(c, col=K0):
    """그림 둘레의 외곽선"""
    s = c.a[..., 3] > 0; g = np.zeros_like(s); g[1:] |= s[:-1]; g[:-1] |= s[1:]; g[:, 1:] |= s[:, :-1]; g[:, :-1] |= s[:, 1:]; c.a[g & ~s] = (*rgb(col), 255); return c
def tire(c, x, y): c.ds(x, y, 8, K0); c.ds(x, y, 7, IR[1]); c.ds(x - 1, y - 1, 5.4, IR[2]); c.ds(x, y, 3.6, K0); c.r(x - 1, y - 16, 2, 10, OW[3]); c.r(x - 1, y - 16, 1, 10, OW[5])
def cleat(c, x, y): c.r(x, y - 3, 16, 4, K0); c.r(x + 1, y - 2, 14, 1, IR[5]); c.r(x + 1, y - 1, 14, 1, IR[3]); c.r(x + 5, y, 6, 4, K0); c.r(x + 6, y, 4, 3, IR[3])

# ───────── 배 ─────────
def deckline(c, x0, x1, y, pal, seed=0):
    """갑판의 옆날: 두꺼운 널 한 줄"""
    c.r(x0 - 1, y - 1, x1 - x0 + 2, 7, K0); c.r(x0, y, x1 - x0, 5, pal[4]); c.r(x0, y, x1 - x0, 1, pal[7]); c.r(x0, y + 1, x1 - x0, 1, pal[5]); c.r(x0, y + 4, x1 - x0, 1, pal[2]); g = np.random.default_rng(seed); x = x0 + int(g.integers(12, 26))
    while x < x1 - 6: c.r(x, y, 1, 5, pal[1]); c.r(x + 3, y + 2, 1, 1, pal[1]); x += int(g.integers(20, 34))
def barge():
    c = D(176, 62); W = 176; top = lambda x: 18; bot = lambda x: 61 - max(0, 16 - x) * 1.6 - max(0, x - W + 17) * 1.6; hull(c, 3, W - 3, top, bot, OW, 5, 3, 3, wet=44); edge(c)
    for x in (30, 88, 146): c.r(x, 18, 6, 43, K0); c.r(x + 1, 18, 4, 42, RS[2]); c.r(x + 1, 18, 1, 42, RS[4]); [c.r(x + 2, y, 2, 2, RS[5]) for y in (22, 34, 46)]
    deckline(c, 4, 172, 14, OW, 5); tire(c, 60, 34); tire(c, 118, 34); c.r(66, 25, 13, 8, K0); c.r(98, 40, 16, 7, OW[0]); c.r(99, 41, 14, 2, OW[1]); cleat(c, 12, 12); cleat(c, 148, 12); return c
def scow():
    c = D(142, 58); W = 142; P = [(4, 16), (W - 4, 16), (W - 14, 57), (14, 57)]; m = poly(c, P, RS[2]); Y, X = np.mgrid[:58, :W].astype(float); n = Noise(fbm(W, 58, 26, 12, 5, 4))[Y, X]; v = 2.6 + (n - .5) * 4 - (Y - 16) / 42 * 1.3; pal = [RS[0], RS[1], RS[2], RS[3], RS[4]]; a = np.array([rgb(p) for p in pal], np.uint8)[np.clip(np.round(v), 0, 4).astype(int)]; c.a[m, :3] = a[m]; pt = m & (n > .56) & (Y < 34); c.a[pt, :3] = rgb(NV[6]); c.a[pt & (n > .62), :3] = rgb(NV[7])
    for x in (36, 71, 106): c.r(x, 17, 1, 40, K0); c.r(x + 1, 17, 1, 40, RS[4]); [c.r(x - 3, y, 2, 2, RS[1]) or c.r(x + 4, y, 2, 2, RS[1]) for y in range(21, 54, 8)]
    c.r(5, 40, W - 10, 1, RS[1]); c.tx('7', 54, 22, YP[3], BIG); edge(c); c.r(4, 11, W - 8, 7, K0); c.r(5, 12, W - 10, 5, IR[3]); c.r(5, 12, W - 10, 1, IR[6]); c.r(5, 13, W - 10, 1, IR[5]); [c.r(x, 14, 8, 3, YP[2]) for x in range(8, W - 14, 16)]; cleat(c, 12, 10); cleat(c, W - 28, 10); return c
def lighter(k):
    """인양 일에 쓰던 너른 거룻배. 0 나무 배, 1 쇠배"""
    def f():
        W = 252; c = D(W, 68)
        if not k:
            top = lambda x: 18; bot = lambda x: 67 - max(0, 20 - x) * 1.7 - max(0, x - W + 21) * 1.7; hull(c, 5, W - 5, top, bot, OW, 5, 23, 3, wet=48); edge(c)
            for x in (40, 122, 204): c.r(x, 18, 7, 49, K0); c.r(x + 1, 18, 5, 48, RS[2]); c.r(x + 1, 18, 1, 48, RS[4]); [c.r(x + 2, y, 2, 2, RS[5]) for y in (23, 36, 50)]
            deckline(c, 6, 246, 14, OW, 9); tire(c, 82, 36); tire(c, 166, 36); tire(c, 226, 36); c.r(56, 26, 15, 9, K0); c.r(142, 43, 18, 7, OW[0]); c.r(143, 44, 16, 2, OW[1]); c.r(180, 28, 13, 8, OW[0]); c.r(181, 29, 11, 2, OW[1]); return c
        P = [(4, 16), (W - 4, 16), (W - 18, 67), (18, 67)]; m = poly(c, P, RS[2]); Y, X = np.mgrid[:68, :W].astype(float); n = Noise(fbm(W, 68, 30, 13, 9, 4))[Y, X]; v = 2.6 + (n - .5) * 4 - (Y - 16) / 50 * 1.3; pal = [RS[0], RS[1], RS[2], RS[3], RS[4]]; a = np.array([rgb(q) for q in pal], np.uint8)[np.clip(np.round(v), 0, 4).astype(int)]; c.a[m, :3] = a[m]; pt = m & (n > .52) & (Y < 40); c.a[pt, :3] = rgb(NV[6]); c.a[pt & (n > .6), :3] = rgb(NV[7])
        for x in (44, 86, 128, 170, 212): c.r(x, 17, 1, 50, K0); c.r(x + 1, 17, 1, 50, RS[4]); [c.r(x - 3, y, 2, 2, RS[1]) or c.r(x + 4, y, 2, 2, RS[1]) for y in range(22, 62, 9)]
        c.r(6, 46, W - 12, 1, RS[1]); c.tx('인양 12', 92, 25, YP[3], BIG); edge(c); c.r(5, 11, W - 10, 8, K0); c.r(6, 12, W - 12, 6, IR[3]); c.r(6, 12, W - 12, 1, IR[6]); c.r(6, 13, W - 12, 1, IR[5]); [c.r(x, 15, 9, 3, YP[2]) for x in range(10, W - 16, 18)]; return c
    return f
def grip():
    """배 끝의 난간. 위에 굵은 고리가 달려 있어 케우스로 붙잡고 버틸 수 있다"""
    c = D(34, 66); r = c.r
    for x in (4, 25): r(x, 12, 6, 54, K0); r(x + 1, 13, 4, 53, IR[3]); r(x + 1, 13, 1, 53, IR[5]); r(x - 2, 61, 10, 5, K0); r(x - 1, 62, 8, 3, IR[2]); r(x - 1, 62, 8, 1, IR[4])
    for y in (18, 38): r(1, y, 32, 6, K0); r(2, y + 1, 30, 4, IR[4]); r(2, y + 1, 30, 1, IR[6]); r(2, y + 4, 30, 1, IR[2])
    c.ds(17, 10, 9.6, K0); c.ds(17, 10, 8.4, YP[1]); c.ds(16, 9, 7.2, YP[3]); c.ds(17, 10, 5.6, K0); m = np.hypot(np.mgrid[:66, :34][1] + .5 - 17, np.mgrid[:66, :34][0] + .5 - 10) < 4.4; c.a[m] = 0; return c
def junk(k):
    """물 밑에서 건져 올린 잔해"""
    def f():
        if k == 0:                                                                                                      # 녹슨 닻
            c = D(38, 42); r = c.r; r(16, 8, 7, 26, K0); r(17, 9, 5, 25, RS[2]); r(17, 9, 2, 25, RS[4]); r(8, 11, 23, 6, K0); r(9, 12, 21, 4, RS[3]); r(9, 12, 21, 1, RS[5]); c.ds(19.5, 5, 5, K0); c.ds(19.5, 5, 3.8, RS[4]); c.ds(19.5, 5, 1.8, K0)
            Y, X = np.mgrid[:42, :38] + .5; d = np.hypot(X - 19.5, (Y - 20) * 1.02); m = (d < 19) & (d > 13) & (Y > 22); c.a[m] = (*rgb(K0), 255); c.a[(d < 17.8) & (d > 14.2) & (Y > 23)] = (*rgb(RS[3]), 255); c.a[(d < 15.6) & (d > 14.2) & (Y > 23)] = (*rgb(RS[5]), 255)
            for x, s in ((1, 1), (37, -1)): [r(x if s > 0 else x - 8 + j, 19 + j, 8 - j, 1, K0) or (j < 6 and r(x + 1 if s > 0 else x - 7 + j, 20 + j, 6 - j, 1, RS[4])) for j in range(8)]
            return c
        if k == 1:                                                                                                      # 부러진 널과 못
            c = D(48, 30); P = [((1, 8), (44, 2), (47, 9), (3, 16)), ((4, 18), (40, 12), (44, 20), (6, 27))]
            for i, q in enumerate(P): poly(c, q, OW[4 - i]); [c.ln(q[0][0] + 3, q[0][1] + j, q[1][0] - 3, q[1][1] + j, OW[6 - i] if j == 1 else OW[2], 1) for j in (1, 5)]
            edge(c); [c.r(x, y, 2, 2, IR[6]) for x, y in ((9, 10), (36, 6), (12, 21), (34, 17))]; return c
        c = D(38, 38); c.ds(19, 19, 18.4, K0); c.ds(19, 19, 17, IR[1]); c.ds(18, 17.6, 14.6, IR[2]); c.ds(19, 19, 9.4, K0); c.ds(19, 19, 8, RS[2]); c.ds(18, 18, 5.6, RS[4]); c.ds(19, 19, 2.6, K0)
        for a in range(0, 360, 30): x, y = 19 + 15.8 * np.cos(np.radians(a)), 19 + 15.8 * np.sin(np.radians(a)); c.r(int(x) - 1, int(y) - 1, 3, 3, K0)          # 폐타이어
        return c
    return f
def dinghy():
    c = D(112, 50); W = 112; T = [(0, 3), (12, 9), (30, 14), (56, 16), (82, 14), (100, 9), (111, 3)]; top = lambda x: spline(T, x); bot = lambda x: 49 - (abs(x - 56) / 56) ** 3 * 40; hull(c, 1, W - 1, top, bot, OW, 4, 8, 4, wet=36, seam=44)
    for x in range(1, W - 1): y = int(round(top(x))); c.r(x, y, 1, 4, OW[2]); c.r(x, y, 1, 2, OW[6]); c.r(x, y, 1, 1, OW[7])
    edge(c); c.r(10, 11, 92, 6, K0); c.r(11, 12, 90, 4, OW[4]); c.r(11, 12, 90, 1, OW[7]); c.r(11, 15, 90, 1, OW[2]); return c
def pontoon():
    """부잔교: 드럼통을 물에 띄우고 그 위에 널을 깔았다. 물 바닥에 박힌 기둥이 가운데를 꿰고 있다(기둥은 qGuide)"""
    c = D(184, 50); r = c.r; r(2, 14, 180, 12, K0); r(3, 15, 178, 10, IR[2]); r(3, 15, 178, 2, IR[4]); r(3, 23, 178, 2, IR[1]); [r(x, 15, 6, 10, IR[3]) or r(x + 2, 18, 2, 2, IR[5]) for x in range(12, 176, 26)]
    for x in (8, 53, 98, 143): r(x, 24, 35, 25, K0); r(x + 1, 25, 33, 23, RS[2]); r(x + 1, 25, 33, 3, RS[3]); r(x + 1, 28, 33, 3, RS[4]); r(x + 1, 40, 33, 8, RS[1]); [r(x + k, 25, 2, 23, RS[1]) or r(x + k, 26, 1, 14, RS[3]) for k in (10, 23)]
    deckline(c, 4, 180, 6, OW, 9); cleat(c, 14, 4); cleat(c, 154, 4); return c
def guide():
    """부잔교를 꿰고 선 쇠기둥"""
    c = D(26, 190); r = c.r; r(5, 4, 16, 186, K0); r(6, 5, 14, 185, IR[2]); r(6, 5, 4, 185, IR[4]); r(8, 5, 1, 185, IR[5]); r(16, 5, 4, 185, IR[1]); r(3, 0, 20, 7, K0); r(4, 1, 18, 5, IR[3]); r(4, 1, 18, 1, IR[6])
    for y in (30, 118): r(2, y, 22, 9, K0); r(3, y + 1, 20, 7, RS[2]); r(3, y + 1, 20, 2, RS[4])
    r(6, 60, 14, 8, YP[1]); r(6, 60, 14, 6, YP[2]); [r(6, y, 14, 1, IR[1]) for y in range(46, 185, 24)]; return c
def ferry():
    """카론의 나룻배. 뱃머리와 고물이 높이 휘어 올라가고, 뱃머리에는 옛 배들처럼 눈을 그려 넣었다"""
    W, H = 324, 112; c = D(W, H); T = [(4, 16), (18, 34), (44, 52), (90, 61), (162, 63), (234, 61), (280, 50), (306, 28), (318, 6)]; top = lambda x: spline(T, x); bot = lambda x: 110 - max(0, abs(x - 160) - 74) ** 1.62 * .056
    hull(c, 5, 318, top, bot, ['#120d18', '#1f1626', '#2e2131', '#44303a', '#5e4343', '#7c5b4c', '#a37e60', '#c9a67c'], 6, 21, 3, wet=92, seam=62)
    for x in range(5, 318): y = int(round(top(x))); c.r(x, y, 1, 6, '#3a2830'); c.r(x, y, 1, 2, '#a37e60'); c.r(x, y, 1, 1, '#d8b98a'); c.r(x, y + 5, 1, 1, K0)
    for x in (74, 118, 162, 206, 250): c.r(x, 64, 5, 46, K0); c.r(x + 1, 64, 3, 44, '#5e4343'); c.r(x + 1, 64, 1, 44, '#a37e60')
    c.ln(4, 16, 2, 4, '#5e4343', 5); c.ds(5, 6, 6, '#5e4343'); c.ds(5, 6, 4, '#a37e60'); c.ds(5, 6, 2, '#2e2131'); c.ln(318, 6, 319, 1, '#5e4343', 4)
    edge(c); ex, ey = 34, 66; Y, X = np.mgrid[:H, :W].astype(float); dx, dy = X - ex, Y - ey; u = dx * .97 + dy * .24; v = -dx * .24 + dy * .97                                                                                    # 뱃머리의 눈
    c.mask((u / 14.5) ** 2 + (v / 7.6) ** 2 < 1, K0); c.mask((u / 12.6) ** 2 + (v / 5.8) ** 2 < 1, '#e4d6b0'); c.ds(ex + 1, ey, 5, K0); c.ds(ex + 1, ey, 4, '#8069a4'); c.ds(ex + 1, ey, 2, K0); c.r(ex, ey - 2, 2, 2, '#fff8d8')
    c.r(43, 56, 238, 8, K0); c.r(44, 57, 236, 6, '#7c5b4c'); c.r(44, 57, 236, 1, '#d8b98a'); c.r(44, 58, 236, 1, '#a37e60'); c.r(44, 62, 236, 1, '#44303a'); [c.r(x, 57, 1, 6, '#2e2131') for x in range(66, 278, 29)]
    c.r(292, 0, 5, 44, K0) if 0 else None; return c
def lampole():
    """고물에 세운 등대"""
    c = D(40, 132); r = c.r; r(8, 8, 6, 124, K0); r(9, 9, 4, 123, '#5e4343'); r(9, 9, 1, 123, '#a37e60'); c.ln(12, 12, 32, 8, K0, 5); c.ln(12, 13, 32, 9, '#7c5b4c', 3); c.ln(12, 13, 32, 9, '#c9a67c', 1); r(31, 11, 2, 6, IR[4]); [r(7, y, 8, 3, K0) or r(8, y + 1, 6, 1, IR[4]) for y in (30, 74, 112)]; return c
def lantern(k):
    def f():
        c = D(20, 28); r = c.r; r(8, 0, 4, 3, K0); r(5, 3, 10, 4, K0); r(6, 4, 8, 2, BZ[3]); r(3, 7, 14, 16, K0); r(4, 8, 12, 14, LP[2] if k else NV[2]); r(3, 6, 14, 2, K0); r(4, 6, 12, 1, BZ[2]); r(4, 23, 12, 4, K0); r(5, 23, 10, 2, BZ[2]); r(9, 8, 1, 14, K0)
        if k: r(5, 9, 4, 12, LP[3]); r(10, 9, 5, 12, LP[3]); r(6, 13, 7, 7, LP[4]); r(9, 8, 1, 14, LP[1])
        else: r(5, 9, 2, 10, NV[5]); r(11, 9, 1, 8, NV[4])
        return c
    return f
def tug():
    """점검정: 이물(왼쪽)에 작업등, 가운데 출항 손잡이가 있는 조종대(손잡이는 qLever)"""
    W, H = 200, 106; c = D(W, H); r = c.r; T = [(0, 52), (16, 60), (40, 64), (199, 64)]; top = lambda x: spline(T, x); bot = lambda x: 105 - max(0, 34 - x) ** 1.35 * .34 - max(0, x - 190) * 1.5; B = ['#0d1420', '#152433', '#1f3a4a', '#2d5562', '#47757c', '#76a09c', '#b4cfc0']
    Y, X = np.mgrid[:H, :W].astype(float); m = (Y >= top(X[0])[None]) & (Y < np.array([bot(x) for x in range(W)])[None]) & (X > 1) & (X < W - 2); n = Noise(fbm(W, H, 40, 16, 6, 4))[Y, X]; v = 3.1 + (n - .5) * 1.7 - (Y - 64) / 42 * .8; a = np.array([rgb(p) for p in B], np.uint8)[np.clip(np.round(v), 0, 6).astype(int)]; c.a[m, :3] = a[m]; c.a[m, 3] = 255; rs = m & (n > .6) & (Y > 78); c.a[rs, :3] = rgb(RS[2]); c.a[rs & (n > .67), :3] = rgb(RS[3]); st = m & (Y > 74) & (Y < 79); c.a[st, :3] = rgb(YP[2])
    for x in range(2, W - 2): y = int(round(top(x))); c.r(x, y, 1, 4, B[2]); c.r(x, y, 1, 1, B[6]); c.r(x, y + 1, 1, 1, B[5])
    [r(x, 68, 1, 34, B[1]) for x in range(58, W - 6, 34)]; c.tx('점검 2', 118, 83, '#e4ecd8', SML); edge(c); r(9, 60, 180, 7, K0); r(10, 61, 178, 5, IR[3]); r(10, 61, 178, 1, IR[6]); r(10, 62, 178, 1, IR[5]); [r(x, 64, 5, 2, IR[1]) for x in range(14, 184, 9)]
    c.ln(24, 61, 24, 20, K0, 5); c.ln(25, 61, 25, 21, IR[3], 3); c.ln(25, 61, 25, 21, IR[5], 1); r(8, 12, 22, 14, K0); r(9, 13, 20, 12, YP[2]); r(9, 13, 20, 2, YP[3]); r(6, 14, 4, 10, K0); r(7, 15, 2, 8, LP[4]); r(24, 15, 4, 8, YP[1])                              # 작업등
    r(60, 40, 26, 21, K0); r(61, 41, 24, 20, B[2]); r(61, 41, 24, 3, B[5]); r(64, 46, 8, 7, K0); r(65, 47, 6, 5, '#27b37f'); r(66, 48, 2, 1, '#9ff5c8'); r(75, 46, 7, 3, K0); r(76, 47, 5, 1, YP[3]); r(75, 51, 7, 3, K0); r(76, 52, 5, 1, RS[4])                               # 조종대
    r(150, 44, 34, 17, K0); r(151, 45, 32, 16, RS[2]); r(151, 45, 32, 3, RS[4]); r(156, 38, 7, 7, K0); r(157, 32, 5, 12, K0); r(158, 33, 3, 11, IR[3]); [r(154 + i * 6, 51, 4, 7, RS[0]) for i in range(5)]; return c                                                       # 기관
def lever(k):
    def f(): c = D(30, 34); r = c.r; (c.ln(15, 30, 6, 6, K0, 5), c.ln(16, 30, 7, 7, IR[5], 2), c.ds(7, 6, 4.6, K0), c.ds(7, 6, 3.4, '#c4432f'), r(5, 4, 2, 2, '#f8a08a')) if not k else (c.ln(15, 30, 24, 8, K0, 5), c.ln(16, 30, 25, 9, IR[5], 2), c.ds(24, 8, 4.6, K0), c.ds(24, 8, 3.4, '#c4432f'), r(22, 6, 2, 2, '#f8a08a')); r(9, 27, 14, 7, K0); r(10, 28, 12, 5, IR[3]); r(10, 28, 12, 1, IR[5]); return c
    return f
def wreck():
    """물에 반쯤 잠긴 배의 고물"""
    c = D(130, 96); top = lambda x: 10 + (x / 129) ** 1.5 * 70; bot = lambda x: 95; hull(c, 6, 124, top, bot, OW, 7, 14, 2.4, wet=70, seam=33); [c.r(x, int(top(x)), 1, 3, OW[5]) for x in range(6, 124)]; edge(c); c.r(22, 34, 20, 13, OW[0]); c.r(70, 62, 26, 10, OW[0]); c.r(4, 6, 8, 60, K0); c.r(5, 7, 6, 58, OW[3]); c.r(5, 7, 2, 58, OW[6]); return c

# ───────── 나루 ─────────
def post():
    """계류 기둥"""
    c = D(30, 34); r = c.r; r(6, 6, 18, 28, K0); r(7, 7, 16, 26, IR[2]); r(8, 7, 4, 26, IR[4]); r(9, 7, 1, 26, IR[6]); r(18, 7, 5, 26, IR[1]); r(2, 2, 26, 8, K0); r(3, 3, 24, 6, IR[3]); r(3, 3, 24, 2, IR[5]); r(3, 7, 24, 2, IR[1]); r(3, 28, 24, 6, K0); r(4, 29, 22, 4, IR[2]); r(4, 29, 22, 1, IR[4]); return c
def pile():
    c = D(26, 170); r = c.r; r(3, 2, 20, 168, K0); r(4, 3, 18, 167, OW[3]); r(5, 3, 4, 167, OW[5]); r(6, 3, 1, 167, OW[6]); r(17, 3, 5, 167, OW[1]); r(4, 3, 18, 3, OW[7]); [r(4 + (y * 5) % 11, y, 1, 12, OW[1]) for y in range(14, 160, 17)]
    for y in (22, 66): r(1, y, 24, 7, K0); r(2, y + 1, 22, 5, RS[2]); r(2, y + 1, 22, 1, RS[4])
    return c
def nameboard():
    """나루 이름판"""
    c = D(124, 92); r = c.r; [(r(x, 34, 7, 58, K0), r(x + 1, 34, 5, 57, OW[3]), r(x + 1, 34, 1, 57, OW[6])) for x in (18, 99)]; r(0, 4, 124, 42, K0); r(1, 5, 122, 40, OW[2]); r(3, 7, 118, 36, NV[2]); r(3, 7, 118, 1, NV[5]); r(1, 5, 122, 2, OW[6]); t = text('밤나루', 'Galmuri11-Bold').m; t = np.kron(t, np.ones((2, 2), bool)); ys, xs = np.nonzero(t); x0 = 62 - t.shape[1] // 2; [c.r(x0 + i + 1, 11 + j + 1, 1, 1, K0) for j, i in zip(ys, xs)]; [c.r(x0 + i, 11 + j, 1, 1, '#e8dfc0') for j, i in zip(ys, xs)]; return c
def sign(s, w, arrow=0):
    def f():
        c = D(w, 58); r = c.r; r(w // 2 - 3, 20, 6, 38, K0); r(w // 2 - 2, 20, 4, 37, IR[3]); r(w // 2 - 2, 20, 1, 37, IR[5]); r(0, 0, w, 23, K0); r(1, 1, w - 2, 21, '#24505a'); r(1, 1, w - 2, 2, '#5a9a9a'); r(1, 19, w - 2, 3, '#163440'); c.tx(s, w // 2 - (6 if arrow > 0 else -6 if arrow else 0), 7, '#e4f0dc', BIG)
        if arrow: x = w - 11 if arrow > 0 else 10; [r(x - i * arrow - (0 if arrow > 0 else 0), 11 - i, 1, i * 2 + 1, '#ecc75c') for i in range(5)]
        return c
    return f
def hut():
    """빈 대합나루의 지붕과 걸상"""
    W, H = 236, 142; c = D(W, H); r = c.r
    for x in (14, 214): r(x, 24, 9, 118, K0); r(x + 1, 24, 7, 117, OW[3]); r(x + 1, 24, 2, 117, OW[5]); r(x + 6, 24, 2, 117, OW[1])
    r(22, 36, 192, 82, K0); r(23, 37, 190, 80, OW[1]); [r(x, 37, 1, 80, K0) or r(x + 1, 37, 1, 80, OW[3]) for x in range(23, 212, 15)]; r(23, 37, 190, 7, OW[0]); [r(x + 4, 52 + (x * 7) % 40, 2, 9, OW[0]) for x in range(23, 212, 15)]
    r(44, 54, 54, 42, K0); r(45, 55, 52, 40, '#d8cfae'); r(45, 55, 52, 14, '#7c2a24'); r(45, 55, 52, 1, '#b8584a'); c.tx('운항 안내', 71, 56, '#f6ecd0', SML); [r(50, 73 + i * 5, 40 - (i * 13) % 17, 1, '#6a6250') for i in range(4)]; r(82, 80, 12, 12, '#c0b590'); r(130, 56, 62, 34, K0); r(131, 57, 60, 32, NV[1]); r(132, 58, 58, 13, NV[3]); r(160, 57, 2, 32, K0); r(135, 60, 6, 9, NV[5])                                  # 안내문과 깨진 창
    r(34, 112, 168, 9, K0); r(35, 113, 166, 6, OW[5]); r(35, 113, 166, 1, OW[7]); r(35, 118, 166, 1, OW[2]); [(r(x, 120, 8, 22, K0), r(x + 1, 120, 6, 21, OW[3])) for x in (46, 114, 182)]
    poly(c, [(0, 26), (10, 8), (226, 8), (236, 26), (236, 32), (0, 32)], K0); poly(c, [(2, 26), (11, 10), (225, 10), (234, 26)], RS[2]); [c.ln(11 + i * 11.9 , 10, 2 + i * 12.9, 25, RS[1] if i % 2 else RS[3], 2) for i in range(1, 18)]; r(1, 26, 234, 5, RS[1]); r(1, 26, 234, 1, RS[4]); r(11, 10, 214, 1, RS[4]); r(114, 32, 8, 5, K0); r(110, 36, 16, 6, K0); r(111, 37, 14, 4, LP[3]); return c
def lamppost():
    c = D(34, 128); r = c.r; r(14, 16, 6, 112, K0); r(15, 17, 4, 111, IR[3]); r(15, 17, 1, 111, IR[5]); r(10, 120, 14, 8, K0); r(11, 121, 12, 6, IR[2]); r(11, 121, 12, 1, IR[5]); r(8, 0, 18, 5, K0); r(9, 1, 16, 3, IR[3]); r(9, 1, 16, 1, IR[5]); r(7, 5, 20, 15, K0); r(8, 5, 18, 13, LP[2]); r(10, 6, 14, 10, LP[3]); r(13, 8, 8, 7, LP[4]); r(16, 5, 2, 14, K0); r(9, 19, 16, 3, K0); return c
def drum(k):
    P = [RS[1], RS[2], RS[3], RS[4]] if k else ['#13304a', '#1f4a62', '#34707e', '#6aa6a4']
    def f(): c = D(34, 46); r = c.r; r(1, 1, 32, 45, K0); r(2, 2, 30, 43, P[1]); r(4, 2, 5, 43, P[2]); r(5, 2, 2, 43, P[3]); r(25, 2, 7, 43, P[0]); r(2, 2, 30, 3, P[3]); [r(1, y, 32, 4, K0) or r(2, y + 1, 30, 2, P[2]) for y in (15, 30)]; return c
    return f
def crates():
    c = D(92, 66); r = c.r
    for x, y, w, h in ((0, 30, 46, 36), (44, 34, 48, 32), (16, 0, 44, 32)):
        r(x, y, w, h, K0); r(x + 1, y + 1, w - 2, h - 2, OW[3]); r(x + 1, y + 1, w - 2, 5, OW[5]); r(x + 1, y + 1, w - 2, 1, OW[7]); r(x + 1, y + h - 7, w - 2, 6, OW[4]); c.ln(x + 5, y + 8, x + w - 8, y + h - 10, OW[1], 5); c.ln(x + 5, y + 8, x + w - 8, y + h - 10, OW[5], 3); r(x + 1, y + 6, 5, h - 13, OW[4]); r(x + w - 6, y + 6, 5, h - 13, OW[2])
    return c
def coil():
    c = D(48, 22); RP = ['#2a1e18', '#5c4a34', '#8f7650', '#c0a570', '#e0cc9a']; [(c.r(2 + i * 2, 16 - i * 4, 44 - i * 4, 6, K0), c.r(3 + i * 2, 17 - i * 4, 42 - i * 4, 4, RP[2]), [c.r(4 + i * 2 + x, 17 - i * 4, 2, 2, RP[4]) or c.r(6 + i * 2 + x, 19 - i * 4, 2, 2, RP[1]) for x in range(0, 38 - i * 4, 5)]) for i in range(4)]; c.r(40, 19, 8, 3, K0); return c
def buoy():
    c = D(36, 44); c.ds(18, 24, 17, K0); c.ds(18, 24, 16, '#d8d0ba'); Y, X = np.mgrid[:44, :36]; a = np.degrees(np.arctan2(Y - 24, X - 18)) % 90; d = np.hypot(X - 18, Y - 24); c.mask((d < 16) & (np.abs(a - 45) < 17), '#b03a2a'); c.mask((d < 16) & (d > 13.4) & (Y > 26), '#8f8670'); c.ds(18, 24, 8.4, K0); c.a[np.hypot(X - 18, Y - 24) < 7.4] = 0; c.r(16, 0, 4, 8, K0); c.r(17, 0, 2, 7, IR[4]); return c
def net():
    c = D(96, 44); H = [(0, 40), (18, 18), (40, 6), (62, 10), (82, 26), (95, 42)]; m = np.zeros((44, 96), bool)
    for x in range(96): m[int(spline(H, x)):, x] = True
    Y, X = np.mgrid[:44, :96]; c.mask(m, NV[1]); g = m & (((X + Y) % 7 == 0) | ((X - Y) % 7 == 0)); c.mask(g, '#4e6a5a'); c.mask(g & (Y < 20), '#86a07a'); [c.ds(x, y, 4, K0) or c.ds(x, y, 3, '#c07b42') or c.r(x - 1, y - 2, 2, 1, '#e6b16a') for x, y in ((14, 30), (38, 12), (66, 18), (84, 34))]; return edge(c)
def gauge():
    """물높이 자"""
    c = D(16, 120); r = c.r; r(0, 0, 16, 120, K0); r(1, 1, 14, 118, '#ded6bc'); [r(1, 4 + i * 6, 5 if i % 5 else 9, 2, '#a8302a' if (i // 5) % 2 else '#1f2c38') for i in range(19)]; r(1, 96, 14, 23, '#7d8a6c'); return c
def ladder(): c = D(24, 96); r = c.r; [(r(x, 0, 5, 96, K0), r(x + 1, 0, 3, 96, RS[2]), r(x + 1, 0, 1, 96, RS[4])) for x in (0, 19)]; [(r(4, y, 16, 4, K0), r(4, y + 1, 16, 2, RS[3])) for y in range(6, 96, 14)]; return c
def bulk():
    """벽에 단 등"""
    c = D(22, 26); r = c.r; r(4, 0, 14, 6, K0); r(5, 1, 12, 4, IR[3]); r(5, 1, 12, 1, IR[5]); r(2, 5, 18, 17, K0); r(3, 6, 16, 14, LP[2]); r(5, 7, 12, 11, LP[3]); r(8, 9, 6, 7, LP[4]); [r(x, 5, 1, 17, K0) for x in (7, 14)]; r(5, 22, 12, 3, K0); return c
def pump():
    c = D(74, 58); r = c.r; r(8, 18, 50, 34, K0); r(9, 19, 48, 32, '#1f4a52'); r(9, 19, 48, 5, '#4a8a86'); r(9, 19, 48, 1, '#8ac4b4'); [r(14 + i * 8, 28, 5, 18, '#13303a') for i in range(5)]; r(52, 6, 22, 14, K0); r(53, 7, 20, 11, RS[2]); r(53, 7, 20, 3, RS[4]); r(60, 18, 12, 34, K0); r(61, 18, 10, 33, RS[3]); r(61, 18, 3, 33, RS[4]); r(20, 6, 18, 13, K0); r(21, 7, 16, 11, IR[2]); r(21, 7, 16, 2, IR[5]); r(2, 50, 66, 8, K0); r(3, 51, 64, 6, IR[2]); r(3, 51, 64, 1, IR[4]); return c
def rail(): c = D(96, 40); r = c.r; [(r(x, 2, 5, 38, K0), r(x + 1, 3, 3, 37, IR[3]), r(x + 1, 3, 1, 37, IR[5])) for x in (0, 45, 91)]; [(r(0, y, 96, 5, K0), r(0, y + 1, 96, 3, IR[3]), r(0, y + 1, 96, 1, IR[6])) for y in (0, 18)]; return c
def broken():
    """주인공이 떨어진 자리: 부러진 철길 난간과 휜 침목. 아래에서 올려다본 모습"""
    c = D(210, 66); r = c.r; r(0, 30, 74, 20, K0); r(0, 31, 73, 18, RS[1]); r(0, 31, 73, 3, ST[4]); r(0, 44, 73, 5, RS[2]); r(140, 30, 70, 20, K0); r(141, 31, 69, 18, RS[1]); r(141, 31, 69, 3, ST[4]); r(141, 44, 69, 5, RS[2]); [(c.ln(70, 34 + k * 5, 88 + k * 5, 52 + k * 4, K0, 6), c.ln(71, 35 + k * 5, 88 + k * 5, 52 + k * 4, RS[3 - k], 3)) for k in range(3)]; [(c.ln(142, 36 + k * 5, 126 - k * 4, 58 + k * 2, K0, 6), c.ln(142, 37 + k * 5, 127 - k * 4, 58 + k * 2, RS[3 - k], 3)) for k in range(2)]
    [(r(x, 0, 5, 31, K0), r(x + 1, 1, 3, 30, IR[3]), r(x + 1, 1, 1, 30, IR[5])) for x in (8, 40, 168, 200)]; r(0, 0, 58, 5, K0); r(0, 1, 57, 3, IR[4]); c.ln(56, 1, 76, 14, K0, 5); c.ln(56, 2, 76, 14, IR[4], 2); r(158, 0, 52, 5, K0); r(159, 1, 51, 3, IR[4]); c.ln(158, 2, 146, 20, K0, 5); c.ln(158, 2, 147, 20, IR[4], 2); [r(x, 54, 3, 3, LP[3]) for x in ()]; return c
def crane(k):
    """폐화물 부두의 녹슨 하역 크레인. k: 0 왼쪽으로 뻗은 것, 1 멀리 서 있는 작은 것"""
    def f():
        W, H = (300, 330) if not k else (230, 260); c = D(W, H); s = 1 if not k else .76; B0 = H; X = lambda v: int(W * .66 + v * s); Z = lambda v: int(B0 - v * s); P = RS if not k else [NV[0], NV[1], RS[1], RS[2], RS[3], RS[4]]; bar = lambda x0, y0, x1, y1, w=6: (c.ln(X(x0) - w // 2, Z(y0) - w // 2, X(x1) - w // 2, Z(y1) - w // 2, K0, w + 2), c.ln(X(x0) - w // 2 + 1, Z(y0) - w // 2 + 1, X(x1) - w // 2 + 1, Z(y1) - w // 2 + 1, P[2], w), c.ln(X(x0) - w // 2 + 1, Z(y0) - w // 2 + 1, X(x1) - w // 2 + 1, Z(y1) - w // 2 + 1, P[4], max(1, w // 4)))
        for y0, y1 in ((0, 50), (50, 100), (100, 150)): bar(-46 + y0 * .12, y0, 46 - y1 * .12, y1, 4); bar(46 - y0 * .12, y0, -46 + y1 * .12, y1, 4)
        bar(-48, 0, -28, 156, 9); bar(48, 0, 28, 156, 9); [bar(-46 + y * .12, y, 46 - y * .12, y, 5) for y in (50, 100)]; bar(-40, 156, 44, 156, 10); bar(-30, 186, -188, 262, 7); bar(-24, 210, -188, 262, 4)
        for i in range(9): t = i / 9; x, y = -30 - 158 * t, 186 + 76 * t; bar(x, y, x - 10, y + 24 * (1 - t) + 2, 3)
        x, y, w, h = X(-40), Z(214), int(82 * s), int(52 * s); c.r(x, y, w, h, K0); c.r(x + 1, y + 1, w - 2, h - 2, P[2]); c.r(x + 1, y + 1, w - 2, 5, P[4]); c.r(x + 1, y + h - 8, w - 2, 7, P[1]); c.r(x + 6, y + 10, int(24 * s), int(18 * s), K0); c.r(x + 8, y + 12, int(24 * s) - 4, int(18 * s) - 4, NV[4]); c.r(x + 8, y + 12, 6, int(18 * s) - 4, NV[6]); [c.r(x + int((38 + i * 9) * s), y + 14, 5, int(20 * s), P[1]) for i in range(4)]; bar(10, 214, 10, 270, 6); bar(10, 268, -186, 264, 2); bar(10, 268, 40, 214, 2)
        x = X(-182); c.r(x, Z(260), 3, int(150 * s), K0); c.r(x + 1, Z(260), 1, int(150 * s), IR[4]); c.r(x - 8, Z(112), 19, 12, K0); c.r(x - 7, Z(112) + 1, 17, 10, YP[1]); c.r(x - 7, Z(112) + 1, 17, 3, YP[2]); c.r(x, Z(112) + 12, 4, 10, K0); c.r(x - 6, Z(112) + 20, 10, 4, K0); return c
    return f
def quay():
    """폐화물 부두의 안벽과 쌓인 짐"""
    c = D(420, 96); r = c.r; r(0, 60, 420, 36, K0); r(0, 61, 420, 35, ST[2]); r(0, 61, 420, 2, ST[6]); r(0, 63, 420, 4, ST[4]); [r(x, 67, 1, 29, ST[0]) for x in range(20, 420, 40)]; [tire(c, x, 82) for x in range(44, 420, 96)]
    for x, y, w, h, P in ((14, 14, 96, 47, ['#4a1f1c', '#7a3226', '#a84a30', '#d0774a']), (118, 28, 84, 33, ['#13303c', '#1f4c58', '#357078', '#6aa29a']), (250, 6, 100, 55, ['#3a3420', '#5e552c', '#8a7c3c', '#b8a85c'])):
        r(x, y, w, h, K0); r(x + 1, y + 1, w - 2, h - 2, P[1]); r(x + 1, y + 1, w - 2, 3, P[3]); r(x + 1, y + h - 5, w - 2, 4, P[0]); [r(i, y + 5, 2, h - 11, P[0]) or r(i + 2, y + 5, 2, h - 11, P[2]) for i in range(x + 7, x + w - 8, 8)]
    return c
def coin(): c = D(9, 9); c.ds(4, 4, 4.4, K0); c.ds(4, 4, 3.4, BZ[3]); c.r(3, 2, 2, 2, '#fff3b8'); return c
def pierhead():
    """밤나루의 고정된 교각. 물 바닥에서 철길까지 솟아 있다"""
    from canal import blocks
    c = D(96, 420); c.r(8, 0, 80, 420, K0); blocks(c, 9, 87, 0, 420, ST, 77, 30, 15, base=2.9); c.r(85, 0, 2, 420, ST[5]); c.r(9, 0, 2, 420, ST[1])
    for y in (150, 262): c.r(3, y, 90, 13, K0); c.r(4, y + 1, 88, 11, IR[2]); c.r(4, y + 1, 88, 2, IR[4]); [c.r(x, y + 5, 4, 4, K0) or c.r(x, y + 5, 3, 3, IR[5]) for x in (12, 34, 56, 78)]
    for x in range(9, 87):                                                                                              # 물이 드나드는 높이에만 이끼가 앉는다
        h = int(9 + 4 * np.sin(x * .3) + 3 * np.sin(x * .9)); d = int(26 + 6 * np.sin(x * .41 + 1) + 5 * np.sin(x * 1.1)); c.r(x, 352 - h, 1, d, MS[1]); c.r(x, 352 - h, 1, 6, MS[2]); (x * 11) % 13 == 0 and c.r(x, 352 - h + d, 1, 9, MS[1]); (x * 7) % 9 == 0 and c.r(x, 352 - h, 2, 1, MS[4])
    return c
def lock():
    """셔터에 엇갈려 감긴 쇠사슬과 자물쇠"""
    c = D(48, 64); r = c.r
    for a, b in (((4, 6), (43, 50)), ((43, 6), (4, 50))):                                                               # 고리는 옆모습과 앞모습이 번갈아 이어진다
        n = 12
        for i in range(n):
            t = i / (n - 1); x = int(round(a[0] + (b[0] - a[0]) * t)); y = int(round(a[1] + (b[1] - a[1]) * t + np.sin(np.pi * t) * 3))
            if i % 2: r(x - 3, y - 3, 7, 7, K0); r(x - 2, y - 2, 5, 5, IR[4]); r(x - 2, y - 2, 5, 1, IR[6]); r(x - 2, y - 2, 1, 5, IR[5]); r(x - 1, y - 1, 3, 3, K0)
            else: r(x - 2, y - 4, 5, 9, K0); r(x - 1, y - 3, 3, 7, IR[3]); r(x - 1, y - 3, 1, 7, IR[5])
    for x, y in ((0, 2), (40, 2), (0, 46), (40, 46)): r(x, y, 8, 9, K0); r(x + 1, y + 1, 6, 7, IR[2]); r(x + 1, y + 1, 6, 2, IR[4]); r(x + 3, y + 4, 2, 2, IR[5])
    r(16, 24, 16, 4, K0); r(14, 28, 20, 20, K0); [r(x, 25, 3, 5, IR[5]) for x in (17, 28)]; r(17, 22, 14, 4, K0); r(18, 23, 12, 2, IR[6]); r(15, 29, 18, 18, BZ[2]); r(15, 29, 18, 3, BZ[4]); r(15, 44, 18, 3, BZ[1]); r(15, 29, 2, 18, BZ[3]); r(22, 35, 4, 4, K0); r(23, 38, 2, 5, K0)
    return c
def times():
    """대합실에 붙은 운항 안내. 카론의 배는 폐계류장을 멀리 돌아 밤나루에 묶인다"""
    c = D(332, 226); r = c.r; r(5, 5, 324, 218, "#070b12"); r(0, 0, 324, 218, K0); r(1, 1, 322, 216, '#d8cfae'); r(1, 1, 322, 30, '#7c2a24'); r(1, 1, 322, 1, '#b8584a'); r(1, 30, 322, 1, '#4e1814'); c.tx('밤나루 운항 안내', 162, 9, '#f6ecd0', 'Galmuri11-Bold'); W1, W2 = '#8fa8a0', '#5c8088'; r(12, 40, 300, 92, '#c6bd9c'); c.fr(12, 40, 300, 92, '#9c9272')
    P = [(46, 98), (58, 72), (92, 56), (162, 52), (232, 56), (266, 72), (278, 98)]; n = 300; t = np.linspace(0, len(P) - 1, n); xs = np.interp(t, range(len(P)), [q[0] for q in P]); ys = np.interp(t, range(len(P)), [q[1] for q in P]); k = np.ones(41) / 41; xs, ys = [np.convolve(np.pad(a, 20, 'edge'), k, 'valid') for a in (xs, ys)]                  # 배가 다니는 물길
    for w, q in ((9, W1), (5, W2)): [r(int(round(x - w / 2)), int(round(y - w / 2)), w, w, q) for x, y in zip(xs, ys)]
    for i in (70, 140, 214): x, y = int(xs[i]), int(ys[i]); d = ys[i + 12] - ys[i - 12]; [r(x + 3 - j, int(y - j + d * .02), 1, 2 * j + 1, '#f6ecd0') for j in range(5)]
    r(98, 78, 128, 38, '#a89e7e'); [c.ln(98 + i * 9, 115, 107 + i * 9, 78, '#978c6c') for i in range(13)]; r(226, 78, 9, 38, '#c6bd9c'); c.fr(98, 78, 128, 38, '#6a6250'); r(134, 88, 56, 18, '#d8cfae'); c.tx('폐계류장', 162, 91, '#7c2a24', SML); [r(x, 97, 6, 2, '#7c2a24') for x in (*range(58, 96, 10), *range(230, 268, 10))]
    for x, s_ in ((46, '대합나루'), (278, '밤나루')): c.ds(x, 98, 8, K0); c.ds(x, 98, 6, '#ecc75c'); c.ds(x, 98, 3, '#7c2a24'); c.tx(s_, x, 112, '#22303a', SML)
    for i, (s_, q) in enumerate((('마지막 배가 끝나면 밤나루에 묶습니다.', '#22303a'), ('이름과 행선지는 묻지 않습니다.', '#22303a'), ('폐계류장은 폐쇄되었습니다.', '#9c2f28'))): c.tx(s_, 20, 142 + i * 23, q, BIG, False); r(18, 160 + i * 23, 288, 1, '#b8ae8c')
    r(4, 4, 5, 5, IR[2]); r(5, 5, 2, 2, IR[5]); r(314, 4, 5, 5, IR[2]); r(315, 5, 2, 2, IR[5]); return c
THINGS = dict(qLock=lock, qTimes=times, qLighter0=lighter(0), qLighter1=lighter(1), qGrip=grip, qJunk0=junk(0), qJunk1=junk(1), qJunk2=junk(2), qBarge=barge, qScow=scow, qDinghy=dinghy, qPontoon=pontoon, qGuide=guide, qFerry=ferry, qPole=lampole, qLantern0=lantern(0), qLantern1=lantern(1), qTug=tug, qLever0=lever(0), qLever1=lever(1), qWreck=wreck, qPost=post, qPile=pile, qName=nameboard, qSignA=sign('하부 수로', 98, 1), qSignB=sign('폐계류장', 92, 1), qSignC=sign('밤나루', 76, 1), qHut=hut, qLamp=lamppost, qDrum0=drum(0), qDrum1=drum(1), qCrates=crates, qCoil=coil, qBuoy=buoy, qNet=net, qGauge=gauge, qLadder=ladder, qBulk=bulk, qPump=pump, qRail=rail, qBroken=broken, qCrane0=crane(0), qCrane1=crane(1), qQuay=quay, qCoin=coin, qPier=pierhead)
def items(): return {k: f() for k, f in THINGS.items()}
if __name__ == '__main__':
    from farmyard import show; show(items(), '/tmp/claude-0/s/308230097164/scratchpad/s8/wh.png', W=1340, bg='#22384a')
