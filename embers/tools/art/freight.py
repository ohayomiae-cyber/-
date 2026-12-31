"""6스테이지: 폐화물 부두. 먼 밤바다와 흰 달(y_sky), 갠트리 크레인과 조명탑(y_far), 쌓인 컨테이너(y_mid), 철조망과 전선(y_near), 타일. 좌표는 도트(D).
푸른 밤에 녹슨 쇠, 조명탑의 빛만 희고 차갑다. 눈을 가늘게 뜬 것 같은 구름 사이로 흰 달이 걸려 있다."""
import numpy as np
from pix import *
from hospital import D, cells, N as TN
from street import K0
from farm import q

SK = ['#070a14', '#0b1120', '#111a2e', '#19253e', '#23334f', '#314562', '#455d78', '#64808f', '#92a8aa', '#c9d3c6']           # 밤하늘
VI = ['#0e0c1a', '#171329', '#231d3a', '#322a4e', '#473d66', '#61547f', '#82739b', '#ab9dba']
CO = ['#10131c', '#1a202c', '#28303e', '#394353', '#4e5a6a', '#6a7785', '#8c98a0', '#b6bfbd']                                 # 젖은 콘크리트
RS = ['#190f14', '#38201f', '#5e3228', '#8a4d30', '#b67841', '#dfab66']
ST = ['#12141f', '#232836', '#363e50', '#505b70', '#74829a', '#a3b0bd', '#dbe2dd']                                            # 쇠
WH = ['#4b6078', '#8aa2b2', '#c6d6d6', '#eef6ee', '#ffffff']                                                                 # 조명탑의 빛
BOX = dict(r=['#1b0f15', '#3a1b20', '#5d2a27', '#81402f', '#a55d3e'], b=['#0d1420', '#17263a', '#223a54', '#33536e', '#4d7389'], g=['#0e1719', '#19302f', '#264743', '#386158', '#56806f'], o=['#1c1511', '#3b2a1a', '#614522', '#8a672f', '#b38e47'], w=['#171a22', '#2c323e', '#444d5b', '#667180', '#8d98a1'])
FW, FH = 1290, 495
def glow(c, x, y, rad, col, al):
    Y, X = np.mgrid[:c.H, :c.W]; d = np.hypot(X - x, Y - y)
    for k, a in ((1, al), (.62, al * 1.5), (.34, al * 2)): m = (d < rad * k) & (c.a[..., 3] > 0); c.a[m, :3] = (c.a[m, :3] * (1 - a) + np.array(rgb(col)) * a).astype(np.uint8)
def sky():
    c = D(FW, FH); Y, X = np.mgrid[:FH, :FW].astype(float); HY = 392; n = Noise(fbm(FW, FH, 190, 44, 5, 5))[Y, X]; m2 = Noise(fbm(FW, FH, 80, 22, 8, 4))[Y, X]; v = 1.2 + (Y / HY) ** 1.7 * 5.2 + (n - .5) * 1.4; q(c, v, SK, Y <= HY)
    mx, my = 850, 132; d = np.hypot(X - mx, Y - my); r = np.random.default_rng(3)
    for _ in range(150): x, y = int(r.integers(0, FW)), int(r.integers(4, 210)); c.r(x, y, 1, 1, SK[7 if r.random() < .3 else 5])
    for rad, k in ((150, 1), (104, 1), (68, 1)): m = (d < rad) & (Y < HY); c.a[m, :3] = np.minimum(255, c.a[m, :3].astype(int) + [7, 11, 17]).astype(np.uint8)
    q(c, 7.9 + (n - .5) * 2.2 - (d / 41) ** 3 * .7, SK, d < 41); c.a[(d < 41) & (d > 39.4), :3] = rgb(SK[9])                                                                                      # 흰 달
    band = (m2 + n * .7 - np.abs(Y - 128) / 190) ; cl = (band > .92) & (Y < HY - 40); q(c, 1.6 + Y / HY * 3.4 + (band - .92) * 7, SK, cl); e = cl & ~np.roll(cl, 1, 0) & (d < 230); c.a[e, :3] = rgb(SK[6]); e2 = e & (d < 96); c.a[e2, :3] = rgb(SK[8])
    x = 0
    while x < FW:                                                                                                       # 물 건너 도시
        w = int(r.integers(12, 40)); h = int((14 + 46 * np.exp(-((x - 300) / 260) ** 2)) * (.45 + r.random())); c.r(x, HY - h, w, h, VI[2]); c.r(x, HY - h, w, 1, VI[3])
        for i in range(x + 2, x + w - 2, 4):
            for j in range(HY - h + 3, HY - 4, 5): r.random() < .13 and c.r(i, j, 2, 2, '#b98a52' if r.random() < .7 else '#7f93a6')
        x += w + int(r.integers(0, 8))
    c.r(0, HY, FW, FH - HY, SK[1]); g = np.random.default_rng(8)
    for _ in range(620): j = HY + 1 + int(g.random() ** 1.4 * (FH - HY - 2)); w = int(3 + (j - HY) * .3 * g.random() + 3); near = g.random() < .5; x = int(g.normal(mx, 26 + (j - HY) * .7) if near else g.integers(0, FW)); c.r(x, j, w, 1, SK[int(np.clip(7 - (j - HY) / 24 - abs(x - mx) / 46, 2, 8))] if near else SK[int(g.integers(1, 4))])
    c.r(0, HY, FW, 1, SK[5]); return c
def truss(c, x0, y0, x1, y1, w, col, hi=None, step=14):
    """격자 뼈대 하나"""
    n = max(1, int(np.hypot(x1 - x0, y1 - y0) / step)); L = np.hypot(x1 - x0, y1 - y0); nx, ny = -(y1 - y0) / L * w / 2, (x1 - x0) / L * w / 2
    for s in (-1, 1): c.ln(x0 + nx * s, y0 + ny * s, x1 + nx * s, y1 + ny * s, hi if hi and s < 0 else col, 2)
    for i in range(n): a, b = i / n, (i + 1) / n; s = 1 if i % 2 else -1; c.ln(x0 + (x1 - x0) * a + nx * s, y0 + (y1 - y0) * a + ny * s, x0 + (x1 - x0) * b - nx * s, y0 + (y1 - y0) * b - ny * s, col, 1)
def gantry(c, x, y0, s, col, hi, lamp, d=1):
    """부두의 갠트리 크레인"""
    X = lambda v: x + v * s * d; Y = lambda v: y0 - v * s
    for a in (-44, 44): truss(c, X(a), Y(0), X(a * .9), Y(176), 10 * s, col, hi, 13 * s); c.r(X(a) - 9 * s, Y(8), 18 * s, 8 * s, col)
    truss(c, X(-66), Y(182), X(190), Y(182), 15 * s, col, hi, 14 * s); truss(c, X(-40), Y(96), X(40), Y(96), 8 * s, col, hi, 12 * s); c.ln(X(-6), Y(190), X(-2), Y(252), col, max(2, int(5 * s))); c.ln(X(-2), Y(252), X(180), Y(190), col, 1); c.ln(X(-2), Y(252), X(92), Y(190), col, 1); c.ln(X(-2), Y(252), X(-64), Y(190), col, 1)
    a, b = sorted((X(108), X(130))); c.r(a, Y(176), b - a, 18 * s, col); c.r(a + 3 * s, Y(171), 7 * s, 6 * s, lamp); c.ln(X(119), Y(160), X(119), Y(98), col, 1); a, b = sorted((X(98), X(142))); c.r(a, Y(98), b - a, 17 * s, col); c.r(a, Y(98), b - a, 1, hi); [c.r(a + i, Y(96), 1, 15 * s, hi) for i in range(4, int(b - a) - 2, 6)]
def far():
    W, H = 1240, 470; c = D(W, H); g = np.random.default_rng(31); Y0 = 402; A, B = VI[2], SK[2]
    for x, s, d in ((90, .92, 1), (520, .8, -1), (900, 1., 1)): gantry(c, x, Y0, s, A, VI[4], '#d8c48a', d)
    x = 0
    while x < W:
        n = int(g.integers(1, 5)); w = int(g.integers(46, 66))
        for k in range(n): y = Y0 - 21 * (k + 1); c.r(x, y, w, 21, B if (k + x) % 2 else VI[1]); c.r(x, y, w, 1, VI[3]); [c.r(x + i, y + 3, 1, 16, A) for i in range(4, w - 2, 5)]
        x += w + int(g.integers(0, 14))
    c.r(0, Y0, W, H - Y0, SK[1]); c.r(0, Y0, W, 2, SK[4]); return c
def crate(c, x, y, w, h, P, g, door=False):
    """컨테이너 하나의 옆면"""
    c.r(x, y, w, h, P[0]); c.r(x + 1, y + 1, w - 2, h - 2, P[2])
    for i in range(x + 5, x + w - 6, 6): c.r(i, y + 5, 3, h - 10, P[1]); c.r(i + 3, y + 5, 1, h - 10, P[3])
    c.r(x + 1, y + 1, w - 2, 3, P[3]); c.r(x + 1, y + 1, w - 2, 1, P[4]); c.r(x + 1, y + h - 4, w - 2, 3, P[1]); c.r(x + 1, y + 1, 3, h - 2, P[3]); c.r(x + w - 4, y + 1, 3, h - 2, P[1])
    for a in (x + 1, x + w - 6):
        for b in (y + 1, y + h - 5): c.r(a, b, 5, 4, P[0]); c.r(a + 1, b + 1, 3, 2, P[4])
    for _ in range(int(w / 16)): a, b = int(g.integers(x + 4, x + w - 12)), int(g.integers(y + 6, y + h - 12)); L = int(g.integers(4, 14)); c.r(a, b, int(g.integers(3, 9)), 2, RS[2]); c.r(a + 1, b + 2, 1, L if b + L < y + h - 4 else 3, RS[1])
    if door: m = x + w // 2; c.r(m, y + 4, 1, h - 8, P[0]); [c.r(m + d, y + 5, 2, h - 10, P[4]) or c.r(m + d, y + h // 2, 6 if d > 0 else 2, 3, P[4]) for d in (-9, 7)]
def mid():
    W, H = 1392, 470; c = D(W, H); g = np.random.default_rng(12); Y0 = 420; x = -20; key = 'brgwobgrw'; i = 0; bh = 46
    dim = lambda P: ['#%02x%02x%02x' % tuple(int(a * .62 + b * .38) for a, b in zip(rgb(k), rgb(SK[2]))) for k in P]
    for w, n in ((116, 3), (116, 5), (120, 2), (0, 0), (116, 4), (116, 6), (116, 3), (0, 0), (120, 1), (116, 4), (116, 2)):
        if not w: tower(c, x + 38, Y0, 300); x += 80; continue
        for k in range(n): P = dim(BOX[key[(i * 5 + k * 3) % 9]]); crate(c, x + (3 if k % 3 == 2 else 0), Y0 - bh * (k + 1), w, bh, P, g, (i + k) % 4 == 1)
        x += w + (4 if i % 2 else 0); i += 1
    c.r(0, Y0, W, H - Y0, SK[1]); c.r(0, Y0, W, 3, CO[2]); return c
def tower(c, x, y0, h):
    """조명탑"""
    truss(c, x, y0, x, y0 - h, 15, ST[1], ST[3], 15); c.r(x - 30, y0 - h - 20, 60, 22, ST[0]); c.r(x - 28, y0 - h - 18, 56, 18, ST[2])
    for i in range(3): a = x - 24 + i * 17; c.r(a, y0 - h - 15, 14, 12, WH[1]); c.r(a + 1, y0 - h - 14, 12, 10, WH[3]); c.r(a + 3, y0 - h - 12, 8, 6, WH[4])
def near():
    W, H = 1180, 470; c = D(W, H); g = np.random.default_rng(6); L = ['#05070e', '#0b0f1a', '#141b29', '#212b3b', '#35435a']; Y0 = 440
    for x in (150, 560, 1010):                                                                                          # 전신주와 줄
        c.r(x, 60, 9, Y0 - 60, L[0]); c.r(x + 1, 60, 3, Y0 - 60, L[3]); [c.r(x - 30, y, 69, 5, L[0]) or c.r(x - 29, y, 67, 1, L[4]) or [c.r(x - 28 + i * 20, y - 7, 5, 7, L[0]) for i in range(4)] for y in (78, 104)]
    for a, b, y, s in ((-20, 124, 72, 26), (184, 534, 72, 44), (594, 984, 72, 50), (1044, 1184, 72, 24), (-20, 124, 98, 30), (184, 534, 98, 52), (594, 984, 98, 56), (1044, 1184, 98, 28)):
        for i in range(b - a): t = i / (b - a); c.r(a + i, y + s * 4 * t * (1 - t), 1, 2, L[0])
    for x in range(0, W, 2):                                                                                            # 철망
        for y in range(Y0 - 96, Y0, 2): ((x + y) % 14 < 2 or (x - y) % 14 < 2) and c.r(x, y, 1, 1, L[2])
    c.r(0, Y0 - 98, W, 3, L[0]); c.r(0, Y0 - 98, W, 1, L[3]); [c.r(x, Y0 - 112, 5, 112, L[0]) or c.r(x + 1, Y0 - 112, 1, 112, L[3]) or c.ln(x + 2, Y0 - 112, x + 14, Y0 - 126, L[0], 2) for x in range(30, W, 118)]
    for k in range(3): [c.r(x, Y0 - 114 - k * 5 + (x // 9) % 2, 9, 1, L[1]) or (x % 27 == 0 and c.r(x, Y0 - 116 - k * 5, 1, 5, L[1])) for x in range(0, W, 9)]
    for x, w, h in ((230, 150, 58), (700, 176, 44), (880, 90, 72)): c.r(x, Y0 - h, w, h, L[0]); c.r(x + 1, Y0 - h + 1, w - 2, h, L[1]); c.r(x + 1, Y0 - h + 1, w - 2, 2, L[3]); [c.r(i, Y0 - h + 6, 2, h, L[2]) for i in range(x + 6, x + w - 4, 7)]
    c.r(0, Y0, W, H - Y0, L[0]); return c
def shed():
    """차량 보관소: 커다란 차고의 안쪽 벽. 골함석과 천창, 세워 둔 화차의 그림자"""
    W, H = 1200, 470; c = D(W, H); g = np.random.default_rng(17); Y0 = 420; P = ['#0a0e18', '#101725', '#172133', '#202d42', '#2c3c54', '#3c5069']
    c.r(0, 0, W, H, P[1]); [c.r(x, 60, 4, Y0 - 60, P[0]) or c.r(x + 4, 60, 2, Y0 - 60, P[2]) for x in range(0, W, 10)]
    for x in range(0, W, 200): c.r(x + 60, 96, 84, 58, P[0]); c.r(x + 62, 98, 80, 54, '#2f4a63'); c.r(x + 62, 98, 80, 20, '#456880'); [c.r(x + 62 + i, 98, 2, 54, P[0]) for i in (26, 53)]; c.r(x + 62, 124, 80, 2, P[0]); c.ln(x + 66, 148, x + 84, 100, '#5f8496', 2)
    for x in range(0, W, 200): c.r(x, 0, 14, Y0, P[0]); c.r(x + 1, 0, 4, Y0, P[4]); c.r(x + 5, 0, 6, Y0, P[3]); [c.r(x + 2, y, 9, 2, P[5]) for y in range(30, Y0, 44)]; truss(c, x + 6, 58, x + 206, 58, 26, P[3], P[5], 20)
    c.r(0, 40, W, 5, P[0]); c.r(0, 41, W, 2, P[4]); c.r(0, Y0 - 34, W, 2, P[3]); c.r(0, Y0, W, H - Y0, P[0]); c.r(0, Y0, W, 2, P[4]); return c
BACK = dict(y_sky=sky, y_far=far, y_mid=mid, y_near=near, y_shed=shed)

# ───────── 타일 ─────────
def conc(c, seed):
    g = np.random.default_rng(seed); c.r(0, 0, 24, 24, CO[2]); [c.r(int(g.integers(0, 20)), int(g.integers(1, 23)), int(g.integers(2, 6)), 1, CO[1 if g.random() < .6 else 3]) for _ in range(6)]
    if seed % 3 == 0: x = int(g.integers(4, 18)); [c.r(x + int(np.sin(j * .7) * 2), j, 1, 1, CO[0]) for j in range(24)]
    return c
def top(k):
    def f(c):
        conc(c, 40 + k); c.r(0, 0, 24, 8, CO[5]); c.r(0, 0, 24, 1, CO[7]); c.r(0, 1, 24, 2, CO[6]); c.r(0, 7, 24, 1, CO[3]); c.r(0, 8, 24, 1, CO[0]); c.r(0, 9, 24, 2, CO[1]); k == 1 and (c.r(4, 0, 12, 2, WH[1]), c.r(6, 0, 7, 1, WH[2])); k == 2 and (c.r(10, 3, 6, 5, CO[3]), c.r(10, 3, 6, 1, CO[1])); c.r(23 if k & 1 else 11, 1, 1, 7, CO[3]); return c
    return cells(f)
def rail(k):
    """콘크리트에 묻힌 선로. 침목과 못, 위로 반질반질한 쇠"""
    def f(c):
        conc(c, 60 + k); c.r(0, 0, 24, 3, ST[5]); c.r(0, 0, 24, 1, ST[6]); c.r(0, 3, 24, 1, K0); c.r(0, 4, 24, 3, RS[2]); c.r(0, 4, 24, 1, RS[3]); c.r(0, 7, 24, 1, K0); c.r(0, 8, 24, 7, CO[1])
        c.r(3, 6, 14, 9, K0); c.r(4, 7, 12, 7, RS[1]); c.r(4, 7, 12, 2, RS[2]); c.r(6, 5, 3, 3, ST[4]); c.r(12, 5, 3, 3, ST[4]); [c.r(x, 10 + (x * 7 + k) % 4, 2, 2, CO[4 - (x + k) % 3]) for x in (0, 18, 21)]; k == 1 and c.r(8, 0, 7, 1, '#ffffff'); return c
    return cells(f)
def fill(k): return cells(lambda c: conc(c, 80 + k))
def rim(k):
    def f(c):
        if k == 'L': c.r(0, 0, 1, 24, K0); c.r(1, 0, 3, 24, CO[4]); c.r(1, 0, 1, 24, CO[6]); c.r(4, 0, 1, 24, CO[1])
        if k == 'R': c.r(23, 0, 1, 24, K0); c.r(20, 0, 3, 24, CO[3]); c.r(19, 0, 1, 24, CO[1])
        if k == 'B': c.r(0, 23, 24, 1, K0); c.r(0, 20, 24, 3, CO[1])
        return c
    return cells(f)
def box(col, part):
    """컨테이너로 쌓은 벽. part: 가로 위치(L M R)와 세로 위치(t c b)"""
    P = BOX[col]
    def f(c):
        c.r(0, 0, 24, 24, P[2]); [c.r(x, 0, 4, 24, P[1]) or c.r(x + 4, 0, 1, 24, P[3]) for x in (1, 9, 17)]
        if part[1] == 't': c.r(0, 0, 24, 6, P[3]); c.r(0, 0, 24, 1, K0); c.r(0, 1, 24, 2, P[4]); c.r(0, 6, 24, 1, P[0])
        if part[1] == 'b': c.r(0, 18, 24, 6, P[1]); c.r(0, 18, 24, 1, P[3]); c.r(0, 23, 24, 1, K0)
        if part[0] == 'L': c.r(0, 0, 1, 24, K0); c.r(1, 0, 4, 24, P[3]); c.r(1, 0, 1, 24, P[4]); c.r(5, 0, 1, 24, P[0])
        if part[0] == 'R': c.r(23, 0, 1, 24, K0); c.r(19, 0, 4, 24, P[2]); c.r(18, 0, 1, 24, P[0]); c.r(19, 0, 1, 24, P[3])
        if part[0] != 'M' and part[1] != 'c': x = 1 if part[0] == 'L' else 16; y = 1 if part[1] == 't' else 16; c.r(x, y, 7, 7, K0); c.r(x + 1, y + 1, 5, 5, P[4]); c.r(x + 2, y + 2, 3, 3, K0)
        if part[1] == 'c' and part[0] == 'M': c.r(6, 8, 7, 2, RS[2]); c.r(8, 10, 1, 9, RS[1])
        return c
    return cells(f)
def grate(k):
    """작업 발판: 노란 모서리의 쇠격자"""
    def f(c):
        c.r(0, 0, 24, 9, K0); c.r(0, 0, 24, 3, '#c9a23a'); c.r(0, 0, 24, 1, '#f3da7a'); [c.r(x, 1, 5, 2, '#2a2620') for x in (2, 14)]; [c.r(x, 4, 2, 3, ST[3]) for x in range(1, 24, 4)]; c.r(0, 7, 24, 2, ST[2]); c.r(0, 7, 24, 1, ST[4])
        if k == 'L': c.r(0, 0, 2, 12, K0); c.r(1, 1, 3, 10, ST[3]); c.r(1, 1, 1, 10, ST[5])
        if k == 'R': c.r(22, 0, 2, 12, K0); c.r(20, 1, 3, 10, ST[2])
        return c
    return cells(f)
def wall(k):
    """사무소의 안벽: 아래는 칠한 널판, 위는 벗겨진 회벽. 3 은 허리띠"""
    def f(c):
        W_ = ['#1c2230', '#283142', '#364254', '#4a5868']; G_ = ['#16211f', '#1f302d', '#2b423d', '#3a574f']
        if k < 3: c.r(0, 0, 24, 24, W_[1]); c.r(0, 0, 24, 1, W_[2]); k == 1 and (c.r(5, 6, 11, 9, W_[0]), c.r(7, 8, 5, 5, CO[2])); k == 2 and (c.r(3, 4, 14, 16, W_[2]), c.r(4, 5, 12, 14, '#8a8570'), c.r(6, 8, 8, 1, '#4a4a46'), c.r(6, 11, 8, 1, '#4a4a46'), c.r(6, 14, 5, 1, '#4a4a46'))
        elif k == 3: c.r(0, 0, 24, 24, W_[1]); c.r(0, 9, 24, 6, G_[3]); c.r(0, 9, 24, 1, '#5c7a6d'); c.r(0, 14, 24, 1, K0); c.r(0, 15, 24, 9, G_[1])
        else: c.r(0, 0, 24, 24, G_[1]); [c.r(x, 0, 1, 24, G_[0]) or c.r(x + 1, 0, 1, 24, G_[2]) for x in (0, 8, 16)]; k == 5 and c.r(0, 18, 24, 6, G_[0])
        return c
    return cells(f)
def deck(k):
    """사무소의 마루"""
    def f(c): c.r(0, 0, 24, 24, '#1b1518'); c.r(0, 0, 24, 9, '#6a4d38'); c.r(0, 0, 24, 1, '#b48c5e'); c.r(0, 1, 24, 2, '#8c6643'); c.r(0, 8, 24, 1, '#2a1c18'); c.r(k * 9 % 24, 1, 1, 7, '#3f2a20'); c.r(0, 9, 24, 1, K0); [c.r(x, 12, 9, 10, '#2a2024') for x in (1, 13)]; return c
    return cells(f)
TILES = [(f'yt{i}', top(i)) for i in range(4)] + [(f'yr{i}', rail(i)) for i in range(2)] + [(f'yf{i}', fill(i)) for i in range(4)] + [('y' + k, rim(k)) for k in 'LRB'] + [('yg' + k, grate(k)) for k in 'LMR'] + [(f'yw{i}', wall(i)) for i in range(6)] + [(f'yd{i}', deck(i)) for i in range(2)] + [(f'yb{c}{a}{b}', box(c, a + b)) for c in 'rbgow' for a in 'LMR' for b in 'tcb']
if __name__ == '__main__':
    import sys
    for n, f in BACK.items():
        if not sys.argv[1:] or n in sys.argv[1:]: f().save(f'/tmp/claude-0/s/308230097164/scratchpad/a48/{n}.png')
