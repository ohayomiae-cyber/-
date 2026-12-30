"""5스테이지: 철길 아래의 지하 수로와 밤나루. 먼 터널(c_far), 철교의 교각과 아치(c_arch), 철길 밑면의 들보와 쇠사슬(c_near), 폐화물 부두(c_dock), 타일. 좌표는 도트(D).
먼 강어귀에서 드는 밤빛은 남색과 보랏빛이고, 나루의 등불만 따뜻하다."""
import numpy as np
from pix import *
from hospital import D, cells, N as TN
from street import K0
from farm import q

NV = ['#060913', '#0a111f', '#0f1a2c', '#14263b', '#1b344b', '#26475d', '#365f70', '#508188', '#81aca1', '#c6dcc2']          # 밤물
VI = ['#0d0b19', '#161127', '#211a38', '#30264d', '#443566', '#5e4a84', '#8069a4', '#ab96c4']                                 # 보랏빛 안개
ST = ['#0a0e18', '#131a29', '#1c2738', '#283649', '#36475a', '#495e70', '#67808e', '#95aca8']                                 # 젖은 돌
RS = ['#1a0f15', '#391e20', '#613229', '#92502f', '#c07b42', '#e6b16a']                                                       # 녹슨 쇠
OW = ['#17121a', '#2a2128', '#413238', '#5c4745', '#7a6054', '#9c7f68', '#c0a382', '#dcc8a4']                                 # 물에 바랜 나무
LP = ['#6a4320', '#c07a2c', '#f2b24c', '#ffdf90', '#fff8d8']                                                                  # 등불
MS = ['#122218', '#1e3826', '#335236', '#517246', '#7d965a']                                                                  # 이끼
FW, FH, HY, VX = 1290, 495, 372, 640
def tube(X, Y):
    """소실점에서 본 둥근 터널. 돌려주는 s: 1 이 어귀, 클수록 가까운 벽"""
    x = np.abs(X - VX) / 150.; y = np.maximum(0, HY - Y); s = (-(y / 120) + np.sqrt((y / 120) ** 2 + 3 * (x ** 2 + y ** 2 / 14400))) / 1.5; return np.where(y <= 60 * x, x, s)
def far():
    c = D(FW, FH); Y, X = np.mgrid[:FH, :FW].astype(float); y = np.where(Y > HY, 2 * HY - Y, Y); s = np.maximum(tube(X, y), .02); d = 15 / s; n = Noise(fbm(FW, FH, 120, 60, 71, 4))
    wall = s >= 1; rib = (d % 1.) < .2; edge = ((d % 1.) >= .2) & ((d % 1.) < .27); v = 6.3 - 2.55 * np.log2(np.maximum(s, 1)) + (n[Y, X] - .5) * 1.5; v += np.where(rib, .8, 0) - np.where(edge, 1.1, 0); a = np.arctan2(HY - y, np.abs(X - VX)); br = (np.floor(a * 26) % 2) * .5; v -= np.where(((d * 5 + br) % 1. < .13) | ((a * 26) % 1. < .1), .45, 0) * (s > 1.25); q(c, v, NV, wall & (Y <= HY))
    # 어귀: 밤하늘과 건너편 도시
    sky = (~wall) & (Y <= HY); q(c, 1.6 + (Y - (HY - 190)) / 190 * 5.4 + (n[Y, X] - .5) * 1.2, VI, sky); r = np.random.default_rng(4); x = VX - 150
    for lay, (base, col, lit) in enumerate(((58, VI[3], '#c98f5a'), (36, NV[2], '#f0c070'))):
        x = VX - 150
        while x < VX + 150:
            w = int(r.integers(12, 30)); h = int(base * (.5 + r.random())); m = sky & (X >= x) & (X < x + w) & (Y > HY - h); c.a[m, :3] = rgb(col)
            for i in range(x + 2, x + w - 2, 4):
                for j in range(HY - h + 4, HY - 6, 5): sky[j, min(i, FW - 1)] and r.random() < .22 and c.r(i, j, 2, 2, lit)
            x += w + int(r.integers(0, 5))
    c.r(VX - 150, HY - 30, 300, 4, NV[1]); [c.r(x, HY - 30, 3, 30, NV[1]) for x in range(VX - 140, VX + 150, 34)]; [c.r(x, HY - 37, 9, 5, '#ffdf90') for x in range(VX - 62, VX + 40, 12)]; c.r(VX - 66, HY - 38, 112, 1, NV[1])          # 먼 철교를 건너는 열차
    # 물: 위쪽을 뒤집어 비추고 가로로 흐트러뜨린다
    up = c.a[:HY + 1].copy(); g = np.random.default_rng(9)
    for j in range(HY + 1, FH):
        k = HY - int((j - HY) * 1.02); k = max(0, k); row = up[k].astype(float); o = int(np.sin(j * 1.7) * (j - HY) * .05); row = np.roll(row, o, 0) * (.62 if (j // 2) % 3 else .74); c.a[j, :, :3] = np.clip(row[:, :3] + [2, 6, 12], 0, 255); c.a[j, :, 3] = 255
    for _ in range(420): j = HY + 2 + int(g.random() ** 1.5 * (FH - HY - 4)); w = int(4 + (j - HY) * .35 * g.random() + 4); x = int(g.normal(VX, 90 + (j - HY) * 2.2)); c.r(x, j, w, 1, NV[int(np.clip(6 - (j - HY) / 26 - abs(x - VX) / 210 + g.random(), 2, 7))])
    c.r(0, HY, FW, 1, NV[4])
    # 벽을 따라 멀어지는 등불
    for sd in (-1, 1):
        for i in range(9): k = 1.15 * 1.33 ** i; x, y = VX + sd * 150 * k * .965, HY - 44 * k; z = max(1, round(1.4 * k)); m = np.hypot(X - x, Y - y); [c.a.__setitem__((m < rad * k) & (Y < HY), np.array([*(c.a[(m < rad * k) & (Y < HY)][:, :3].astype(float) * (1 - al) + np.array(rgb('#ffcf7a')) * al).T, np.full(((m < rad * k) & (Y < HY)).sum(), 255.)]).T.astype(np.uint8)) for rad, al in ((15, .07), (9, .13), (4.5, .3))]; c.r(x - z, y - z, z * 2, z * 2, '#fff0b8'); [c.r(x - z + (j % 3 - 1) * z * .5, HY + 44 * k - 12 * k + j * 3, z * 2, 1, LP[2 if j < 4 else 1]) for j in range(int(8 * k)) if HY + 44 * k - 12 * k + j * 3 < FH]
    return c
AW, AH = 1056, 470
def blocks(c, x0, x1, y0, y1, pal, seed, bw=30, bh=14, inside=None, base=2.6):
    """돌벽: 켜마다 엇갈린 벽돌과 넓은 얼룩"""
    Y, X = np.mgrid[:c.H, :c.W].astype(float); n = Noise(fbm(c.W, c.H, 90, 50, seed, 4, True))[Y, X]; m = (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1); m = m if inside is None else m & inside; row = np.floor(Y / bh); jx = (X + (row % 2) * bw / 2 + (row * 7 % 5)) % bw; tone = ((np.floor((X + (row % 2) * bw / 2 + (row * 7 % 5)) / bw) * 13 + row * 7) % 11) / 11.
    v = base + (n - .5) * 2.6 + (tone - .5) * .9; v = np.where((Y % bh < 1) | (jx < 1), v - 1.4, np.where((Y % bh < 2) | (jx < 2), v + .55, v)); q(c, v, pal, m); return m
def arch():
    """철교를 받치는 교각과 아치. 이쪽 면은 어둡고, 어귀 쪽 모서리에만 밤빛이 걸린다"""
    c = D(AW, AH); Y, X = np.mgrid[:AH, :AW].astype(float); S = AW // 3; w = 84; WL = 366; hole = np.zeros((AH, AW), bool)
    for k in range(-1, 4): cx = k * S + w + (S - w) / 2 - w / 2 + 0; rx = (S - w) / 2; hole |= (np.abs(X - cx) < rx) & (Y > 196) | (((X - cx) / rx) ** 2 + ((Y - 196) / 132) ** 2 < 1) & (Y <= 196)
    body = ~hole; blocks(c, 0, AW, 0, AH, ST, 33, inside=body, base=2.1); f = np.pad(hole, 1); near = lambda k: (np.roll(hole, k, 1) | np.roll(hole, -k, 1) | np.roll(hole, k, 0)) & body
    c.a[near(9) & ~near(8), :3] = rgb(ST[0]); m = near(8); c.a[m, :3] = np.minimum(255, c.a[m, :3].astype(int) + [9, 13, 18]).astype(np.uint8); c.a[near(1), :3] = rgb(ST[6])                                             # 홍예돌
    for k in range(-1, 4):
        cx = k * S + w + (S - w) / 2 - w / 2; rx = (S - w) / 2
        for t in np.linspace(0, np.pi, 23): x, y = cx + np.cos(t) * (rx + 1), 196 - np.sin(t) * 133; c.ln(x, y, cx + np.cos(t) * (rx + 9), 196 - np.sin(t) * 141, ST[0])
        x0 = int(k * S + w * .5 - w / 2 + S - w - S + w) if 0 else int(cx + rx)
        c.r(x0 - 5, 190, w + 10, 13, ST[0]); c.r(x0 - 4, 191, w + 8, 10, ST[4]); c.r(x0 - 4, 191, w + 8, 2, ST[6]); c.r(x0 - 4, 198, w + 8, 3, ST[2])                                                              # 기둥머리
        c.r(x0 - 7, WL - 18, w + 14, AH, ST[0]); blocks(c, x0 - 6, x0 + w + 6, WL - 17, AH, ST, 40 + k, 26, 13, base=2.5); c.r(x0 - 6, WL - 17, w + 12, 2, ST[6]); c.r(x0 + w + 5, WL - 17, 1, AH, ST[5])                          # 물에 잠긴 밑동
        for i in range(x0 - 6, x0 + w + 6): h = int(3.5 + 2 * np.sin(i * .31 + k) + 2.4 * np.sin(i * .83 + k * 2)); c.r(i, WL - 15, 1, max(1, h + 3), MS[1]); h > 3 and c.r(i, WL - 15, 1, h - 1, MS[2]); (i * 11) % 13 == 0 and c.r(i, WL - 15, 1, h + 7, MS[1]); (i * 5) % 9 == 0 and c.r(i, WL - 15, 2, 1, MS[4])
        c.r(x0 + 12, 214, 2, WL - 236, ST[0]); c.r(x0 + 30, 214, 2, WL - 236, ST[0]); [c.r(x0 + 12, y, 20, 2, ST[0]) or c.r(x0 + 13, y, 18, 1, ST[5]) for y in range(220, WL - 24, 11)]                                  # 쇠사다리
        for i, (dx, l) in enumerate(((52, 70), (59, 44), (70, 96), (22, 38))): [c.r(x0 + dx + (j % 9 == 0), 203 + j, 1 + (j < l * .4), 1, ST[1]) for j in range(l)]                                                    # 물 흐른 자국
    for y in (18, 40): c.r(0, y, AW, 9, ST[0]); c.r(0, y + 1, AW, 6, ST[3]); c.r(0, y + 1, AW, 1, ST[5]); [c.r(x, y - 1, 6, 11, ST[0]) or c.r(x + 1, y, 4, 8, ST[4]) for x in range(20, AW, 88)]                                    # 벽을 지나는 관
    return c
NW, NH = 1180, 470
def near():
    """철길의 밑면: 들보와 침목, 늘어진 쇠사슬과 전선, 물에 박힌 말뚝"""
    c = D(NW, NH); r = c.r; g = np.random.default_rng(12); L = ['#05070f', '#0b0f1b', '#141b2a', '#202b3c', '#324254']
    r(0, 0, NW, 58, L[1])
    for x in range(-10, NW, 40): r(x, 0, 24, 30, L[0]); r(x + 1, 0, 22, 27, L[2]); r(x + 1, 25, 22, 2, L[3]); r(x + 26, 0, 12, 20, VI[1])                                                                                    # 침목 사이로 하늘이 보인다
    r(0, 28, NW, 5, L[0]); r(0, 29, NW, 3, L[4]); r(0, 54, NW, 12, L[0]); r(0, 55, NW, 9, L[3]); r(0, 55, NW, 2, L[4]); r(0, 62, NW, 2, L[1])
    for x in range(0, NW, 59): c.ln(x, 33, x + 29, 54, L[3], 3); c.ln(x + 58, 33, x + 29, 54, L[3], 3); r(x + 24, 46, 12, 12, L[2]); r(x + 25, 47, 10, 2, L[4])
    [r(x, 57, 3, 3, L[1]) for x in range(6, NW, 14)]
    for x, l in ((96, 150), (118, 96), (430, 190), (706, 120), (728, 172), (1010, 140)):                                                                                                                                 # 쇠사슬
        for j in range(0, l, 7): r(x - (j // 7 % 2), 64 + j, 3 + (j // 7 % 2) * 2, 6, L[0]); r(x, 65 + j, 1 + (j // 7 % 2) * 2, 4, L[4])
        r(x - 5, 64 + l, 13, 4, L[0]); r(x + 4, 66 + l, 5, 12, L[0]); r(x - 3, 76 + l, 11, 4, L[0]); r(x - 4, 70 + l, 3, 8, L[0]); r(x + 5, 67 + l, 2, 10, L[4])
    for a, b, s in ((180, 400, 46), (400, 660, 60), (820, 1000, 38), (1000, 1180, 50), (0, 180, 40)):                                                                                                                      # 전선
        for i in range(b - a): t = i / (b - a); y = 64 + s * 4 * t * (1 - t); r(a + i, y, 1, 3, L[0])
    for x, h, w in ((58, 176, 20), (84, 148, 16), (300, 190, 22), (560, 158, 18), (584, 182, 20), (880, 166, 18), (1100, 186, 22), (1128, 144, 16)):                                                                            # 말뚝
        y = NH - h; r(x - 1, y, w + 2, h, L[0]); r(x, y + 1, w, h, L[2]); r(x, y + 1, 4, h, L[3]); r(x + w - 4, y + 4, 3, h, L[1]); r(x, y + 1, w, 3, L[4]); [r(x - 2, y + k, w + 4, 6, L[0]) or r(x - 1, y + k + 1, w + 2, 3, RS[1]) for k in (16, 24)]
    return c
def dock():
    """폐화물 부두: 물안개 너머로 늘어선 크레인과 쌓인 짐"""
    W, H = 1290, 470; c = D(W, H); r = c.r; g = np.random.default_rng(31); A, B, C_ = VI[2], VI[1], NV[2]
    def crane(x, s, col, hi, d=1):
        X = lambda v: int(x + v * s * d); y0 = 372
        for a, b in ((-34, -20), (34, 20)): c.ln(X(a), y0, X(b), y0 - 150 * s, col, max(2, int(7 * s)))
        for k in range(4): h0, h1 = 150 * s * k / 4, 150 * s * (k + 1) / 4; e = 34 - 14 * k / 4; e1 = 34 - 14 * (k + 1) / 4; c.ln(X(-e), y0 - h0, X(e1), y0 - h1, col, max(1, int(3 * s))); c.ln(X(e), y0 - h0, X(-e1), y0 - h1, col, max(1, int(3 * s)))
        r(X(-30) if d > 0 else X(30), y0 - 178 * s, 60 * s, 30 * s, col); r(X(-26) if d > 0 else X(26), y0 - 172 * s, 14 * s, 9 * s, hi); T = (X(6), y0 - 176 * s); E = (X(150), y0 - 268 * s); c.ln(*T, *E, col, max(2, int(6 * s))); c.ln(T[0], T[1] - 16 * s, *E, col, max(1, int(3 * s)))
        for k in range(9): t = k / 9; p = (T[0] + (E[0] - T[0]) * t, T[1] + (E[1] - T[1]) * t); c.ln(p[0], p[1], p[0] + 9 * s * d, p[1] - 16 * s * (1 - t) - 8 * s, col, max(1, int(2 * s)))
        c.ln(X(-6), y0 - 230 * s, *E, col, 1); c.ln(X(-6), y0 - 230 * s, X(-6), y0 - 178 * s, col, max(2, int(4 * s))); r(E[0], E[1], 2, 128 * s, col); r(E[0] - 5 * s, E[1] + 126 * s, 12 * s, 14 * s, col)
    for x, s, d in ((120, .62, 1), (420, .56, -1), (700, .66, 1), (1020, .58, -1), (1190, .5, 1)): crane(x, s, A, VI[4], d)
    x = 0
    while x < W: w = int(g.integers(40, 110)); h = int(g.integers(22, 74)); r(x, 372 - h, w, h + 100, B); [r(x + i, 372 - h + 3, 1, h, A) for i in range(4, w, 7)]; r(x, 372 - h, w, 2, VI[3]); x += w + int(g.integers(0, 26))
    for x, s, d in ((250, .95, 1), (860, 1.0, -1)): crane(x, s, NV[1], NV[4], d)
    r(0, 356, W, 114, NV[1]); r(0, 356, W, 3, NV[4]); [r(x, 359, 8, 111, NV[0]) for x in range(10, W, 46)]; [(r(x, 340, 4, 17, NV[0]), r(x - 4, 336, 12, 5, NV[0])) for x in range(60, W, 150)]; return c
BACK = dict(c_far=far, c_arch=arch, c_near=near, c_dock=dock)

# ───────── 타일 ─────────
def slab(c, seed, wet=0):
    g = np.random.default_rng(seed); c.r(0, 0, 24, 24, ST[2]); 
    for y, o in ((0, 0), (12, 12)): c.r(0, y + 11, 24, 1, ST[0]); c.r(o, y, 1, 11, ST[0]); c.r(0, y, 24, 1, ST[3]); c.r(o + 1, y, 1, 11, ST[3])
    for _ in range(3): x, y = int(g.integers(1, 17)), int(g.integers(2, 20)); c.r(x, y, int(g.integers(3, 7)), 1, ST[1 if g.random() < .6 else 3])
    if wet: c.r(4 + seed % 9, 2, 2, 20, ST[1]); c.r(5 + seed % 9, 2, 1, 14, ST[4])
    return c
def top(k):
    def f(c):
        slab(c, 10 + k); c.r(0, 0, 24, 9, ST[4]); c.r(0, 0, 24, 1, ST[7]); c.r(0, 1, 24, 2, ST[6]); c.r(0, 3, 24, 2, ST[5]); c.r(0, 9, 24, 1, ST[0]); c.r(0, 10, 24, 1, ST[1]); k == 1 and (c.r(3, 0, 13, 1, '#d6f2e6'), c.r(5, 1, 9, 1, NV[7])); k == 2 and (c.r(9, 3, 5, 6, ST[2]), c.r(9, 3, 5, 1, ST[1]), c.r(12, 6, 3, 3, ST[1])); c.r(23 if k & 1 else 11, 1, 1, 8, ST[2])
        for x in range(24): h = (x * 7 + k * 5) % 11; h < 4 and (c.r(x, 9, 1, 2 + h, MS[2]), c.r(x, 9, 1, 1, MS[3]))
        return c
    return cells(f)
def rim(k):
    def f(c):
        if k == 'L': c.r(0, 0, 1, 24, K0); c.r(1, 0, 3, 24, ST[4]); c.r(1, 0, 1, 24, ST[6]); c.r(4, 0, 1, 24, ST[1])
        if k == 'R': c.r(23, 0, 1, 24, K0); c.r(20, 0, 3, 24, ST[3]); c.r(22, 0, 1, 24, ST[4]); c.r(19, 0, 1, 24, ST[1])
        if k == 'B': c.r(0, 23, 24, 1, K0); c.r(0, 18, 24, 5, ST[1]); c.r(0, 18, 24, 1, ST[0]); [c.r(x, 19, 2, 2, ST[4]) for x in (3, 15)]
        return c
    return cells(f)
def back(k):
    """뒤쪽 돌벽"""
    def f(c):
        P = NV[1:5]; c.r(0, 0, 24, 24, P[1]); [(c.r(0, y + 11, 24, 1, P[0]), c.r(o, y, 1, 11, P[0]), c.r(o + 1, y, 10, 1, P[2])) for y, o in ((0, 4), (12, 16))]
        if k == 1: c.r(9, 0, 2, 24, P[0]); c.r(10, 0, 1, 18, P[2])
        if k == 2: [c.r(x, 24 - (x * 5 % 9) - 4, 1, 14, MS[0]) for x in range(24)]; [c.r(x, 24 - (x * 5 % 9) - 4, 1, 2, MS[1]) for x in range(0, 24, 3)]
        if k == 3: c.r(0, 6, 24, 12, K0); c.r(0, 7, 24, 9, ST[3]); c.r(0, 7, 24, 2, ST[5]); c.r(0, 13, 24, 3, ST[1]); c.r(10, 5, 5, 14, K0); c.r(11, 6, 3, 12, ST[4])
        return c
    return cells(f)
def grate(k):
    """쇠격자 발판"""
    def f(c):
        c.r(0, 0, 24, 9, K0); c.r(0, 0, 24, 2, ST[6]); c.r(0, 2, 24, 1, ST[4]); [c.r(x, 3, 2, 4, ST[3]) for x in range(1, 24, 4)]; c.r(0, 7, 24, 2, RS[2]); c.r(0, 7, 24, 1, RS[3])
        if k == 'L': c.r(0, 0, 2, 11, K0); c.r(1, 1, 3, 9, RS[3]); c.r(1, 1, 1, 9, RS[4])
        if k == 'R': c.r(22, 0, 2, 11, K0); c.r(20, 1, 3, 9, RS[2])
        if k == 'M': c.r(11, 9, 2, 4, K0)
        return c
    return cells(f)
def beam(k):
    """머리 위를 가로지르는 철길의 들보"""
    def f(c):
        c.r(0, 0, 24, 24, RS[0]); c.r(0, 0, 24, 5, ST[2]); c.r(0, 5, 24, 1, K0); c.r(0, 18, 24, 5, RS[2]); c.r(0, 18, 24, 1, RS[3]); c.r(0, 23, 24, 1, K0); c.r(0, 6, 24, 1, RS[1]); [c.r(x, 20, 2, 2, RS[1]) for x in (4, 16)]
        if k: c.r(9, 6, 6, 12, K0); c.r(10, 6, 4, 12, RS[2]); c.r(10, 6, 1, 12, RS[4]); [c.r(6, y, 12, 2, RS[1]) for y in (8, 15)]
        return c
    return cells(f)
def fill(k): return cells(lambda c: slab(c, 30 + k, k == 1))
TILES = [(f'nt{i}', top(i)) for i in range(4)] + [(f'nf{i}', fill(i)) for i in range(3)] + [('n' + k, rim(k)) for k in 'LRB'] + [(f'nw{i}', back(i)) for i in range(4)] + [('ng' + k, grate(k)) for k in 'LMR'] + [('nb0', beam(0)), ('nb1', beam(1))]
if __name__ == '__main__':
    import sys
    for n, f in BACK.items():
        if not sys.argv[1:] or n in sys.argv[1:]: f().save(f'/tmp/claude-0/s/308230097164/scratchpad/s8/{n}.png')
