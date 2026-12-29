"""4스테이지: 데메테르 청과 아래의 지하 재배단지. 천장의 거울이 지상의 빛을 밀밭까지 끌어내린다. 좌표는 도트(D).
먼 배경(d_sky4 천장과 거울, d_hill 밀밭과 수확선, d_ranks 기둥과 이랑), 타일, 밀 포기(wheat), 재배단지의 소품."""
from functools import partial
import numpy as np
from pix import *
from hospital import D, cells
from street import K0, LT, MT, RIM, BIG, SML
from straw import LIT
from text import text
import sdf

SO = ['#17131a', '#241b20', '#35262a', '#4d3733', '#6d4f3f', '#94704c', '#c59a58', '#ecca7e']                                 # 흙
CO = ['#0d161a', '#152326', '#1f3233', '#2c4641', '#3f5d50', '#5e7d62', '#8ea377', '#cdd49a']                                 # 이끼 낀 콘크리트
WH = ['#' + c for c in LIT]                                                                                                  # 밀. 밝은 색부터
AIR = ['#0c1419', '#111d22', '#17292c', '#203835', '#2d4a40', '#425f4a', '#617652', '#88905c', '#b3a968', '#d8c078', '#f0d68e', '#fdeab2']          # 지하의 공기: 천장의 어둠 → 지평선의 금빛
def q(c, v, pal, m=None):
    """값 v 를 색표의 자리로 바꾸어 평평하게 칠한다"""
    i = np.clip(np.round(v), 0, len(pal) - 1).astype(int); a = np.array([rgb(h) for h in pal], np.uint8)[i]; m = np.ones(v.shape, bool) if m is None else m; c.a[m, :3] = a[m]; c.a[m, 3] = 255
SW, SH = 1290, 495
MIRROR = [(150, 96, 1.), (420, 120, .8), (640, 84, 1.15), (900, 116, .85), (1130, 92, 1.05)]                                   # 먼 거울: 자리와 크기
def mirror(c, x, y, k, P, lit=True):
    """비스듬히 매단 거울판 하나. 세로 살 두 줄로 나뉜다"""
    w, h, s = int(64 * k), int(20 * k), int(15 * k)
    for i in range(w): j = int(s * i / w); c.r(x + i, y + j - 2, 1, h + 4, P[0]); c.r(x + i, y + j, 1, h, P[2] if (i * 3 // w) % 2 else P[3]); c.r(x + i, y + j, 1, 2, P[4]); lit and (i - w * .24) % (w * .42) < w * .1 and c.r(x + i, y + j + 2, 1, h - 3, P[4])
    for i in (0, w // 3, 2 * w // 3, w - 2): c.r(x + i, y + int(s * i / w) - 1, 2, h + 2, P[1])
    for i in (6, w - 8): c.r(x + i, 0, 1, y + int(s * i / w), P[1])
def cave():
    """먼 천장과 거울, 빛줄기, 저장탑"""
    c = D(SW, SH); Y, X = np.mgrid[:SH, :SW].astype(float); v = .3 + (Y / SH) ** 1.45 * 9.6; n = Noise(fbm(SW, SH, 300, 70, 21, 3))[Y, X]; v += (n - .5) * 1.8 * np.clip(1.3 - Y / SH, .2, 1); q(c, v, AIR); r = c.r
    for x in range(-20, SW, 86):                                                                                       # 천장의 들보와 그늘진 격자
        for j in range(0, 74): r(x + j // 3, j, 7, 1, AIR[0]); j % 14 < 2 and r(x + j // 3 + 7, j, 82, 1, AIR[0]); r(x + j // 3 + 6, j, 1, 1, AIR[3])
    r(0, 0, SW, 9, AIR[0]); r(0, 74, SW, 5, AIR[0]); r(0, 74, SW, 1, AIR[3])
    for i, (x, h, w) in enumerate(((40, 250, 60), (112, 210, 44), (520, 236, 56), (586, 196, 40), (800, 226, 50), (1010, 262, 66), (1086, 214, 44))):          # 곡물 저장탑
        y = SH - h; X0 = np.arange(w) / w
        for k in range(w): r(x + k, y - int(np.sqrt(max(0, .25 - (X0[k] - .5) ** 2)) * w * .5), 1, h + 40, AIR[3 if X0[k] < .2 else 4 if X0[k] < .62 else 5 if X0[k] < .86 else 7])
        for j in range(y + 14, SH, 26): r(x, j, w, 1, AIR[3]); r(x + int(w * .62), j + 1, int(w * .3), 1, AIR[7])
    for x, y, k in MIRROR:                                                                                              # 거울에서 밭으로 꺾여 내려가는 빛
        w = 64 * k; a = ((X - x) - (Y - y) * .34); m = (Y > y + 18 * k) & (a > w * .02) & (a < w * .96); t = np.zeros((SH, SW)); t[m] = 1; t[m & (a > w * .2) & (a < w * .72)] = 2; cur = np.clip(np.round(v), 0, 11); q(c, cur + t * np.clip(1.25 - (Y - y) / SH, .5, 1), AIR, m)
    for x, y, k in MIRROR: mirror(c, x, y, k, (AIR[0], AIR[2], AIR[7], AIR[9], AIR[11]))
    for x, y, k in ((40, 60, .5), (300, 66, .55), (560, 58, .5), (780, 68, .5), (1040, 62, .55), (1220, 66, .5)): mirror(c, x, y, k, (AIR[1], AIR[2], AIR[5], AIR[6], AIR[8]))
    return c
HW, HH = 1440, 350
TRACK = lambda x: 132 + 26 * np.sin(x / HW * 2 * np.pi + .6) + 9 * np.sin(x / HW * 6 * np.pi)                                    # 수확선의 높이. 그림을 이어 붙여도 맞물린다
def furrow(c, top, bot, pal, seed, step=3, h=13, lean=1):
    """이랑 하나: 위쪽 가장자리에 이삭이 들쭉날쭉하고, 아래로 갈수록 그늘진다. top, bot: x → y"""
    r = np.random.default_rng(seed); W, H = c.W, c.H; X = np.arange(W); t, b = top(X), bot(X); Y = np.arange(H)[:, None].astype(float); L = np.maximum(1, b - t)[None]; e = Y - t[None]; n = Noise(fbm(W, H + 80, 110, 11, seed, 3, True)); f = n[np.clip(e, 0, H + 70), np.broadcast_to(X[None].astype(float), (H, W))]; s = np.random.default_rng(seed + 9).random(W); patch = Noise(fbm(W, 40, 150, 40, seed, 3, True))[np.full(W, 10.), X.astype(float)]
    v = np.clip(e / np.minimum(L, 90), 0, 1) ** .8 * 3.4 + (f - .5) * 3.4 + (s[None] - .5) * .5; q(c, v, pal, (e >= 0) & (Y < b[None]))
    for x in range(0, c.W, step):
        x += int(r.integers(0, step)); y = int(t[x % c.W]); k = patch[x % c.W]; l = int(h * (.7 + .6 * r.random())); i = 0 if k > .52 else 1
        for j in range(l): c.r((x + int(lean * (1 - j / l) ** 2 * 3)) % c.W, y - l // 2 + j, 1, 1, pal[i + (j > l * .55)])
        c.r((x + lean * 3) % c.W, y - l // 2 - 2, 2, 4, pal[i]); c.r((x + lean * 3 + 1) % c.W, y - l // 2 - 2, 1, 3, pal[max(0, i - 1)])
        yy = y + int(r.random() * max(1, b[x % c.W] - y - 6)); c.r(x % c.W, yy, 1, 5, pal[min(4, i + 1 + (r.random() < .5))]); r.random() < .3 and c.r(x % c.W, yy - 2, 2, 2, pal[i])
def hill():
    """멀리 층층이 물러난 밀밭과 그 사이로 굽이치는 수확선"""
    c = D(HW, HH); S = lambda a, b, p, k=1: (lambda x: a + b * np.sin(x / HW * 2 * np.pi * k + p)); F1 = [AIR[10], AIR[9], AIR[8], AIR[7], AIR[6]]; F2 = ['#d6b768', '#b09a58', '#87834f', '#646d49', '#4b5b43']; F3 = ['#9c884e', '#747145', '#565c3e', '#3e4c39', '#2c3b34']; F4 = ['#626141', '#474f39', '#344135', '#263330', '#1b272a']
    bot = lambda x: np.full(np.shape(x), HH, float); furrow(c, S(54, 13, 1), bot, F1, 1, 3, 8); furrow(c, S(88, 15, 2.6), bot, F2, 2, 3, 10); X = np.arange(HW); y = TRACK(X)
    for x in range(HW): j = int(y[x]); c.r(x, j - 7, 1, 20, '#5a5540'); c.r(x, j - 7, 1, 1, '#e8cd86'); c.r(x, j + 9, 1, 4, '#3c4236'); x % 9 < 4 and c.r(x, j - 1, 1, 6, '#3a3630'); c.r(x, j, 1, 1, '#f4e2ac'); c.r(x, j + 1, 1, 1, '#77684a'); c.r(x, j + 4, 1, 1, '#d8c078'); c.r(x, j + 5, 1, 1, '#5d5340')
    furrow(c, lambda x: TRACK(x) + 17 + 4 * np.sin(x / HW * 8 * np.pi), bot, F3, 3, 3, 13); furrow(c, S(206, 14, 4.4), bot, F4, 4, 3, 15); furrow(c, S(262, 9, 1.4, 2), bot, ['#4c4a34', '#37402f', '#28342c', '#1d2926', '#151f20'], 5, 3, 17); return c
def ranks():
    """가까운 기둥과 배관, 그늘진 이랑"""
    W, H = 1100, 430; c = D(W, H); r = c.r
    for x, w in ((70, 34), (430, 40), (800, 34)):
        r(x - 1, 0, w + 2, H, CO[0]); r(x, 0, w, H, CO[1]); r(x + int(w * .62), 0, int(w * .22), H, CO[2]); r(x + int(w * .86), 0, 3, H, CO[4]); r(x, 0, 4, H, CO[0])
        for y in range(40, H, 66): r(x, y, w, 2, CO[0]); r(x + 5, y + 2, w - 7, 1, CO[2])
        r(x - 8, 0, w + 16, 16, CO[0]); r(x - 7, 0, w + 14, 14, CO[2]); r(x - 7, 13, w + 14, 1, CO[4]); r(x + w + 5, 0, 7, H, CO[0]); r(x + w + 6, 0, 5, H, CO[2]); r(x + w + 9, 0, 1, H, CO[5]); [r(x + w + 3, y, 11, 6, CO[0]) or r(x + w + 4, y + 1, 9, 4, CO[3]) for y in range(66, H, 118)]
    for y in (118, 128): r(0, y, W, 6, CO[0]); r(0, y + 1, W, 4, CO[1] if y > 120 else CO[2]); r(0, y + 1, W, 1, CO[3] if y > 120 else CO[5])
    for x in range(30, W, 118): r(x, 112, 9, 26, CO[0]); r(x + 1, 113, 7, 24, CO[2]); r(x + 3, 134, 3, 12, CO[0]); r(x, 144, 9, 3, CO[0]); r(x + 1, 145, 7, 1, CO[4])                              # 물을 뿌리는 꼭지
    bot = lambda x: np.full(np.shape(x), H, float); furrow(c, lambda x: 330 + 8 * np.sin(x / W * 2 * np.pi), bot, ['#6a5a3a', '#4a4632', '#33392c', '#232d27', '#172021'], 8, 2, 26); furrow(c, lambda x: 368 + 6 * np.sin(x / W * 4 * np.pi + 2), bot, ['#4a4230', '#343629', '#252d26', '#1a2422', '#121a1c'], 9, 2, 30); return c
BACK = dict(d_sky4=cave, d_hill=hill, d_ranks=ranks)

# ───────── 타일 ─────────
def soil(k):
    """밟아 다진 흙길. 그루터기와 지푸라기가 박혀 있다"""
    def f(c):
        g = np.random.default_rng(300 + k); r = c.r; r(0, 0, 24, 24, SO[2]); r(0, 0, 24, 9, SO[3]); r(0, 0, 24, 5, SO[4]); r(0, 0, 24, 2, SO[5]); r(0, 0, 24, 1, SO[6])
        for _ in range(7): x, y = int(g.integers(0, 21)), int(g.integers(9, 22)); w = int(g.integers(2, 5)); r(x, y, w, 2, SO[1]); r(x, y, w, 1, SO[3])
        for _ in range(4): x = int(g.integers(0, 22)); r(x, int(g.integers(4, 8)), 3, 1, SO[int(g.integers(5, 7))])
        for x in ((3, 15), (8, 19), (5, 12), (1, 17))[k]: r(x, 2, 2, 4, SO[1]); r(x, 0, 2, 3, WH[4]); r(x, 0, 1, 3, WH[2])                # 베어 낸 그루터기
        x = (10, 4, 17, 8)[k]; r(x, 2, 5, 1, SO[7]); r(x + 4, 3, 2, 1, SO[6]); return c
    return cells(f)
def loam(k):
    def f(c):
        g = np.random.default_rng(320 + k); r = c.r; r(0, 0, 24, 24, SO[1]); r(0, 0, 24, 3, SO[2]); [r(int(g.integers(0, 20)), int(g.integers(4, 22)), int(g.integers(2, 5)), 2, SO[int(g.integers(0, 3))]) for _ in range(7)]
        if k == 1: r(0, 9, 24, 6, K0); r(0, 10, 24, 4, CO[3]); r(0, 10, 24, 1, CO[5]); r(9, 8, 6, 8, K0); r(10, 9, 4, 6, CO[4]); r(10, 9, 4, 1, CO[6])                                             # 물길
        return c
    return cells(f)
def deepsoil(c): c.r(0, 0, 24, 24, '#120f16'); c.r(3, 6, 5, 1, SO[1]); c.r(15, 17, 6, 1, SO[1]); return c
def plate(k):
    """선별동의 철판 바닥"""
    def f(c):
        r = c.r; r(0, 0, 24, 24, MT[1]); r(0, 0, 24, 2, MT[4]); r(0, 2, 24, 5, MT[2]); r(0, 7, 24, 2, K0); r(0, 9, 24, 1, MT[2]); r(0, 9, 24, 12, MT[1]); r(0, 20, 24, 1, MT[0]); r(0, 21, 24, 3, K0)
        for x in range(2, 24, 6): r(x, 3, 3, 1, MT[3]); r(x + 2, 5, 3, 1, MT[1])
        r(0, 0, 24, 1, '#f0cf7a' if k % 2 == 0 else MT[4]); k == 3 and (r(5, 0, 9, 2, SO[5]), r(7, 0, 4, 1, SO[7])); r(3, 12, 2, 2, MT[3]); r(19, 12, 2, 2, MT[3]); k == 1 and r(9, 10, 8, 8, MT[0]); return c
    return cells(f)
def girder(k):
    def f(c):
        r = c.r; r(0, 0, 24, 24, '#1b1a26'); r(0, 0, 24, 3, K0)
        for i in range(24): r(i, (i if k == 0 else 23 - i), 1, 3, MT[0]); r(i, (i if k == 0 else 23 - i), 1, 1, MT[1])
        r(0, 20, 24, 4, K0); r(0, 21, 24, 2, MT[0]); return c
    return cells(f)
def dark(c): c.r(0, 0, 24, 24, '#110f18'); c.r(4, 9, 7, 1, '#1b1a26'); return c
def slab(k):
    """종자 보관고의 돌바닥"""
    def f(c):
        r = c.r; P = ['#1c2024', '#2a3231', '#3d4a43', '#566658', '#7d8c70', '#b9c094']; r(0, 0, 24, 24, P[1]); r(0, 0, 24, 8, P[3]); r(0, 0, 24, 2, P[5]); r(0, 2, 24, 1, P[4]); r(0, 7, 24, 2, P[0]); r(0, 9, 24, 13, P[2]); r(0, 9, 24, 1, P[3]); r(0, 22, 24, 2, P[0]); x = (0, 12, 6, 18)[k]; r(x, 0, 1, 8, P[1]); r((x + 9) % 24, 9, 1, 13, P[0]); k == 2 and (r(14, 4, 4, 1, P[2]), r(16, 5, 4, 1, P[2])); return c
    return cells(f)
def wall(k):
    """선별동의 벽: 널판과 쇠 기둥. 3: 띠, 4: 기둥"""
    def f(c):
        r = c.r; P = ['#15131c', '#201d29', '#2c2732', '#3a323a', '#4d4242']; r(0, 0, 24, 24, P[1]); [(r(x, 0, 1, 24, P[0]), r(x + 1, 0, 1, 24, P[2])) for x in (0, 8, 16)]; g = np.random.default_rng(340 + k); [r(int(g.integers(2, 20)), int(g.integers(0, 20)), 1, int(g.integers(3, 8)), P[2]) for _ in range(4)]
        if k == 1: r(10, 5, 4, 9, P[0]); r(11, 6, 2, 7, P[2])
        if k == 3: r(0, 6, 24, 12, K0); r(0, 7, 24, 10, P[3]); r(0, 7, 24, 1, P[4]); r(0, 15, 24, 2, P[2]); [r(x, 11, 2, 2, P[4]) for x in (3, 19)]
        if k == 4: r(4, 0, 16, 24, K0); r(5, 0, 14, 24, MT[0]); r(8, 0, 8, 24, MT[1]); r(16, 0, 2, 24, MT[2]); r(6, 11, 12, 2, K0); r(10, 5, 3, 3, MT[3]); r(10, 17, 3, 3, MT[3])
        return c
    return cells(f)
def vwall(k):
    """종자 보관고의 벽: 이끼 낀 콘크리트. 3: 띠"""
    def f(c):
        r = c.r; r(0, 0, 24, 24, CO[1]); r(0, 23, 24, 1, CO[0]); r((k * 7) % 24, 0, 1, 24, CO[0]); r(0, 0, 24, 1, CO[2]); g = np.random.default_rng(360 + k); [r(int(g.integers(0, 19)), int(g.integers(3, 21)), int(g.integers(2, 6)), 1, CO[int(g.integers(0, 3) and 2)]) for _ in range(4)]
        if k == 3: r(0, 8, 24, 9, K0); r(0, 9, 24, 7, CO[3]); r(0, 9, 24, 1, CO[5]); r(0, 14, 24, 2, CO[2])
        return c
    return cells(f)
def grate(part):
    """정비 통로의 쇠 발판"""
    def f(c):
        r = c.r; r(0, 0, 24, 9, K0); r(0, 1, 24, 2, MT[4]); r(0, 3, 24, 1, MT[3]); r(0, 7, 24, 1, MT[2]); [r(x, 4, 2, 3, MT[2]) for x in range(1, 24, 4)]
        if part == 0: r(0, 0, 3, 12, K0); r(1, 1, 2, 10, '#e0b04c')
        if part == 2: r(21, 0, 3, 12, K0); r(21, 1, 2, 10, '#e0b04c')
        if part == 1: r(10, 9, 4, 3, K0); r(11, 9, 2, 2, MT[2])
        return c
    return cells(f)
def rim_(side):
    def f(c): c.r(0 if side else 20, 0, 4, 24, '#0c0a10'); c.r(3 if side else 20, 0, 1, 24, SO[2]); return c
    return cells(f)
def belly(c): c.r(0, 20, 24, 4, '#0c0a10'); c.r(0, 19, 24, 1, SO[2]); return c
TILES = [(f'gt{k}', soil(k)) for k in range(4)] + [(f'gc{k}', loam(k)) for k in range(2)] + [('gf', cells(deepsoil))] + [(f'ht{k}', plate(k)) for k in range(4)] + [(f'hc{k}', girder(k)) for k in range(2)] + [('hf', cells(dark))] + [(f'vt{k}', slab(k)) for k in range(4)] + [(f'gw{k}', wall(k)) for k in range(5)] + [(f'vw{k}', vwall(k)) for k in range(4)] + [('gdL', grate(0)), ('gdM', grate(1)), ('gdR', grate(2)), ('gkL', rim_(1)), ('gkR', rim_(0)), ('gkB', cells(belly))]

# ───────── 밀 포기 ─────────  눕는 정도마다 한 장씩. 게임은 확대도 회전도 하지 않고 장만 바꾼다
STEM = [['#b57e3e', '#986733', '#6d4f3f'], ['#94704c', '#6d5a3c', '#4d4633'], ['#8b7a46', '#5f633f', '#3f4c37']]
def tuft(k, lean, back=False):
    """포기 하나. k: 모양, lean: -3..3 (오른쪽으로 눕는다). back: 뒷줄(어둡다)"""
    s = np.random.default_rng(500 + k); W, H = 64, 78; a = np.zeros((H, W, 4), np.uint8); D_ = lambda x, y, c: 0 <= int(x) < W and 0 <= int(y) < H and a.__setitem__((int(y), int(x)), (*rgb(c), 255)); n = 7; P = [WH[1], WH[2], WH[4], WH[5], WH[7]] if not back else ['#b5904e', '#94703f', '#6f5638', '#54452f', '#3a3228']
    for i in sorted(range(n), key=lambda i: s.random()):
        x0 = 23 + i * 3 + s.integers(-1, 2); L = 42 + s.integers(0, 17) + (6 if back else 0); b = lean * 5.2 + (s.random() - .5) * 5; st = STEM[(i + k) % 3 if not back else 2]; T = min(L, 72) ; drop = abs(b) * .42
        xy = lambda t: (x0 + b * t ** 2.1, H - 1 - T * t + drop * t ** 3)
        for j in range(T * 2): x, y = xy(j / T / 2 * .8); D_(x, y, st[1] if j < T else st[0]); j < T * .7 and D_(x + 1, y, st[2])
        if i % 2: t0 = .3 + .2 * s.random(); x, y = xy(t0); sg = 1 if (i + k) % 4 < 2 else -1; [D_(x + sg * j + lean * j * .1, y - 5 * np.sin(j / 9 * np.pi) + j * .3, st[0] if j < 6 else st[1]) for j in range(11)]          # 잎
        for j in range(26):                                                                                                                                                                # 이삭
            t = .8 + j / 26 * .27; x, y = xy(t); w = (1, 2, 2, 2, 1)[min(4, j // 5)]
            for d in range(-w, w + 1): D_(x + d, y, P[4] if abs(d) == w else P[(0 if d > 0 else 1) + (1 if (j + abs(d)) % 4 == 3 else 0)])
        x, y = xy(1.09); [D_(x + (b * .03 - .3) * j + g, y - j, P[2]) for j in range(5) for g in (0, 1)[: 1 + (j < 2)]]
    return a
class wheat:
    W, H, OX, OY = 64, 78, 32, 78
    @staticmethod
    def draw(o): return tuft(**o), {}
    @staticmethod
    def anims(): return {f'{"b" if b else "f"}{k}': [dict(k=k, lean=i - 3, back=b) for i in range(7)] for b in (False, True) for k in range(4)}
