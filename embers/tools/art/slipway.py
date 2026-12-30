"""5스테이지의 물가 길(배 고치는 터와 줄배). 배를 매달아 올리는 자리, 뭍에 뒤집어 놓은 배, 홋줄을 너는 시렁, 줄을 당겨 건너는 배, 멀리 지나가는 카론의 마지막 배. 좌표는 도트(D)."""
import numpy as np
from pix import *
from hospital import D
from street import K0
from canal import NV, ST, RS, OW, LP, MS
from plaza import BZ
from wharf import IR, YP, poly, spline, hull, edge, tire, cleat, deckline, sign

RP = ['#1a120f', '#4a3a2c', '#7a6446', '#a88e62', '#d2ba86']                                                                 # 삼줄. src/game/water.js 의 TWIST 와 같은 빛깔
SL = ['#c9b48a', '#e8d8ae', '#8f7650']                                                                                        # 새로 갈아 끼운 널
def rope(c, P, w=4):
    """꼬인 줄. P: 지나는 점들"""
    q = []
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        n = max(1, int(max(abs(x1 - x0), abs(y1 - y0)))); q += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n)]
    for x, y in q: c.r(int(round(x - w / 2)) - 1, int(round(y - w / 2)) - 1, w + 2, w + 2, K0)
    for i, (x, y) in enumerate(q):
        X, Y = int(round(x - w / 2)), int(round(y - w / 2)); c.r(X, Y, w, w, RP[2]); c.r(X, Y, max(1, w - 2), 1, RP[3]); c.r(X, Y + w - 1, w, 1, RP[1])
    for i, (x, y) in enumerate(q):
        if i % 6 < 2: X, Y = int(round(x - w / 2)), int(round(y - w / 2)); c.r(X + (i % 6), Y, 1, w - 1, RP[4] if i % 6 else RP[1])
def loop(x0, x1, y, sag, n=22): return [(x0 + (x1 - x0) * i / n, y + sag * 4 * (i / n) * (1 - i / n)) for i in range(n + 1)]
def beam(c, x, y, w, h, vert=False):
    """각목. 위와 왼쪽이 밝다"""
    c.r(x, y, w, h, K0); c.r(x + 1, y + 1, w - 2, h - 2, OW[3])
    if vert: c.r(x + 1, y + 1, 2, h - 2, OW[5]); c.r(x + w - 3, y + 1, 2, h - 2, OW[1]); [c.r(x + 3 + (k * 5) % max(1, w - 7), y + 8 + k * 19, 1, 9, OW[1]) for k in range(max(0, (h - 14) // 19))]
    else: c.r(x + 1, y + 1, w - 2, 2, OW[6]); c.r(x + 1, y + h - 3, w - 2, 2, OW[1]); [c.r(x + 9 + k * 23, y + 4 + (k * 3) % max(1, h - 7), 11, 1, OW[1]) for k in range(max(0, (w - 14) // 23))]
def bolt(c, x, y): c.r(x, y, 4, 4, K0); c.r(x, y, 3, 3, IR[4]); c.r(x, y, 2, 1, IR[6])
def shells(c, L):
    """뱃바닥에 앉은 따개비 껍데기"""
    for x, y, k in L: c.ds(x, y, 2.4 + k, K0); c.ds(x, y, 1.6 + k, '#aea3ac'); c.r(x - 1, y - 1 - k, 2, 1, '#ded2c6'); c.r(x, y, 1, 1, K0)

def hung():
    """고치려고 물 밖으로 매달아 올린 배. 갑판은 위에서 93째 줄"""
    W, H, Y0 = 168, 146, 82; c = D(W, H); T = [(0, 2), (12, 8), (40, 13), (84, 14), (128, 13), (156, 8), (167, 2)]; top = lambda x: Y0 + spline(T, x); bot = lambda x: H - 2 - (abs(x - 84) / 84) ** 3.4 * 46
    for s in (-1, 1): rope(c, [(84 + s * 3, 12), (84 + s * 50, Y0 + 14)], 3)
    hull(c, 1, W - 1, top, bot, OW, 5, 31, 4, seam=41)
    for x in range(1, W - 1): y = int(round(top(x))); c.r(x, y, 1, 4, OW[2]); c.r(x, y, 1, 2, OW[6]); c.r(x, y, 1, 1, OW[7])
    edge(c); c.r(11, Y0 + 9, 146, 7, K0); c.r(12, Y0 + 10, 144, 5, OW[4]); c.r(12, Y0 + 10, 144, 1, OW[7]); c.r(12, Y0 + 14, 144, 1, OW[2]); [c.r(x, Y0 + 10, 1, 5, OW[1]) for x in (34, 58, 97, 121)]
    for x in (32, 132):                                                                                                      # 배를 두른 줄걸이
        y1 = int(bot(x)); c.r(x - 1, Y0 + 9, 9, y1 - Y0 - 8, K0); c.r(x, Y0 + 9, 7, y1 - Y0 - 9, RP[2]); c.r(x, Y0 + 9, 2, y1 - Y0 - 9, RP[3]); c.r(x + 5, Y0 + 9, 2, y1 - Y0 - 9, RP[1]); [c.r(x, y, 7, 1, RP[1]) for y in range(Y0 + 13, y1 - 2, 6)]
    r = c.r; r(60, Y0 + 26, 44, 9, K0); r(61, Y0 + 27, 42, 7, SL[0]); r(61, Y0 + 27, 42, 1, SL[1]); r(61, Y0 + 33, 42, 1, SL[2]); [r(x, Y0 + 30, 1, 1, K0) for x in (64, 82, 99)]; r(106, Y0 + 39, 17, 8, K0); r(107, Y0 + 40, 15, 6, NV[1])          # 갈아 끼운 널, 아직 빈 자리
    shells(c, [(50, Y0 + 50, 1), (56, Y0 + 53, 0), (46, Y0 + 44, 0), (92, Y0 + 55, 1), (99, Y0 + 52, 0), (87, Y0 + 51, 0), (72, Y0 + 56, 0)])
    r(77, 0, 14, 12, K0); r(78, 1, 12, 10, IR[3]); r(78, 1, 12, 2, IR[5]); r(78, 1, 2, 10, IR[4]); r(82, 4, 4, 4, K0); r(80, 11, 8, 6, K0); r(81, 11, 6, 5, YP[2]); r(81, 11, 6, 1, YP[3]); return c
def chain():
    """천장에서 내려온 쇠사슬"""
    H = 330; c = D(10, H); r = c.r
    for i, y in enumerate(range(0, H, 9)):
        if i % 2: r(3, y - 1, 4, 11, K0); r(4, y, 2, 9, IR[4]); r(4, y, 1, 9, IR[5])
        else: r(1, y - 1, 8, 11, K0); r(2, y, 6, 9, IR[3]); r(2, y, 6, 1, IR[5]); r(2, y, 1, 9, IR[5]); r(4, y + 2, 2, 5, K0)
    return c
def careen(k):
    """받침대 위에 뒤집어 놓은 배. 납작한 뱃바닥이 위로 온다. k: 0 나무 배, 1 쇠배"""
    def f():
        W, H = 168, 73; c = D(W, H); r = c.r
        for x in (26, 84, 142):                                                                                              # 받침대
            for s in (-1, 1): c.ln(x - 2, 42, x + s * 12 - 2, H - 5, K0, 7); c.ln(x - 1, 43, x + s * 12 - 1, H - 5, OW[2 if s > 0 else 4], 5); c.ln(x - 1, 43, x + s * 12 - 1, H - 5, OW[3 if s > 0 else 6], 1)
            beam(c, x - 13, 58, 26, 6)
        P = [(13, 6), (W - 13, 6), (W - 3, 47), (3, 47)]
        if not k:
            hull(c, 3, W - 3, lambda x: 6 + max(0, 13 - x) * 4.1 + max(0, x - W + 14) * 4.1, lambda x: 48, OW, 4, 44, 3.4, seam=36); r(40, 17, 38, 9, K0); r(41, 18, 36, 7, SL[0]); r(41, 18, 36, 1, SL[1]); r(41, 24, 36, 1, SL[2]); r(96, 28, 30, 9, K0); r(97, 29, 28, 7, SL[0]); r(97, 29, 28, 1, SL[1]); r(97, 35, 28, 1, SL[2])
            for x0, x1, y in ((18, 60, 37), (74, 104, 16), (118, 150, 17)): r(x0, y, x1 - x0, 3, '#14101a'); [r(x0 + 4 + i * 7, y + 3, 2, 2 + (i * 5) % 6, '#14101a') for i in range((x1 - x0) // 7)]          # 널 틈에 바른 역청
            shells(c, [(134, 34, 1), (140, 37, 0), (129, 39, 0), (24, 25, 0), (29, 28, 1)])
        else:
            m = poly(c, P, RS[2]); Y, X = np.mgrid[:H, :W].astype(float); n = Noise(fbm(W, H, 26, 11, 15, 4))[Y, X]; v = 2.8 + (n - .5) * 4 - (Y - 6) / 42 * 1.1; a = np.array([rgb(q) for q in RS[:5]], np.uint8)[np.clip(np.round(v), 0, 4).astype(int)]; c.a[m, :3] = a[m]; pt = m & (n > .5) & (Y > 26); c.a[pt, :3] = rgb(NV[6]); c.a[pt & (n > .58), :3] = rgb(NV[7])
            for x in (45, 84, 123): r(x, 7, 1, 40, K0); r(x + 1, 7, 1, 40, RS[4]); [r(x - 3, y, 2, 2, RS[1]) or r(x + 4, y, 2, 2, RS[1]) for y in range(12, 44, 8)]
            r(56, 14, 22, 14, K0); r(57, 15, 20, 12, IR[3]); r(57, 15, 20, 1, IR[5]); [r(x, y, 2, 2, IR[5]) for x in (59, 73) for y in (17, 23)]; shells(c, [(102, 36, 1), (108, 39, 0), (97, 40, 0), (30, 20, 1), (36, 17, 0)])          # 덧댄 쇳조각
        edge(c); r(10, 0, W - 20, 7, K0); r(11, 1, W - 22, 5, IR[3] if k else OW[4]); r(11, 1, W - 22, 1, IR[6] if k else OW[7]); r(11, 5, W - 22, 1, IR[1] if k else OW[2]); [r(x, 2, 1, 3, IR[1] if k else OW[1]) for x in range(38, W - 16, 31)]; r(3, 46, W - 6, 5, K0); r(4, 47, W - 8, 3, IR[2] if k else OW[3]); r(4, 47, W - 8, 1, IR[4] if k else OW[5]); return c
    return f
def rack():
    """홋줄을 널어 말리는 시렁. 맨 위의 널은 밟을 수 있다"""
    W, H = 156, 146; c = D(W, H); r = c.r
    c.ln(14, 128, 74, 52, K0, 6); c.ln(15, 129, 75, 53, OW[2], 4); c.ln(140, 128, 80, 52, K0, 6); c.ln(140, 129, 80, 53, OW[2], 4)
    for x in (8, 73, 138): beam(c, x, 6, 10, H - 6, True)
    beam(c, 6, 40, 144, 8); [bolt(c, x, 42) for x in (11, 76, 141)]
    for x0, x1, s in ((20, 38, 38), (30, 52, 27), (44, 66, 43), (88, 104, 30), (98, 122, 46), (114, 134, 25)): rope(c, loop(x0, x1, 45, s), 4)
    for x in (20, 38, 52, 66, 88, 104, 122, 134): r(x - 3, 38, 7, 12, K0); r(x - 2, 39, 5, 10, RP[2]); r(x - 2, 39, 2, 10, RP[3]); [r(x - 2, y, 5, 1, RP[1]) for y in (42, 46)]
    r(4, 0, W - 8, 9, K0); r(5, 1, W - 10, 7, OW[4]); r(5, 1, W - 10, 1, OW[7]); r(5, 2, W - 10, 1, OW[5]); r(5, 7, W - 10, 1, OW[2]); [r(x, 1, 1, 7, OW[1]) for x in (40, 77, 112)]; [r(x, H - 5, 14, 5, K0) or r(x + 1, H - 4, 12, 3, ST[4]) for x in (6, 71, 136)]; return c
def raft():
    """줄을 당겨 건너는 너른 배. 양끝이 비스듬해 뭍에 바로 닿는다. 줄을 받치는 기둥은 qStay"""
    W, H = 272, 52; c = D(W, H); r = c.r; top = lambda x: 14; bot = lambda x: 51 - max(0, 34 - x) * 1.02 - max(0, x - W + 35) * 1.02; hull(c, 4, W - 4, top, bot, OW, 4, 62, 3.6, wet=36, seam=47); edge(c)
    for x in (42, 104, 166, 228): r(x - 1, 14, 8, 37, K0); r(x, 14, 6, 36, RS[2]); r(x, 14, 1, 36, RS[4]); [r(x + 2, y, 2, 2, RS[5]) for y in (19, 30, 41)]
    deckline(c, 4, W - 4, 9, OW, 17); r(2, 7, 26, 9, K0); r(3, 8, 24, 7, IR[3]); r(3, 8, 24, 1, IR[6]); [r(x, 11, 5, 3, YP[2]) for x in (5, 14, 23)]; r(W - 28, 7, 26, 9, K0); r(W - 27, 8, 24, 7, IR[3]); r(W - 27, 8, 24, 1, IR[6]); [r(x, 11, 5, 3, YP[2]) for x in (W - 25, W - 16, W - 7)]
    tire(c, 73, 32); tire(c, 135, 32); tire(c, 197, 32); return c
def stay():
    """줄이 지나가는 도르래 기둥. 도르래의 가운데는 바닥에서 53도트 위"""
    c = D(26, 72); r = c.r; r(9, 12, 8, 60, K0); r(10, 13, 6, 59, IR[2]); r(10, 13, 2, 59, IR[4]); r(11, 13, 1, 59, IR[5]); r(4, 66, 18, 6, K0); r(5, 67, 16, 4, IR[3]); r(5, 67, 16, 1, IR[5]); [r(8, y, 10, 5, K0) or r(9, y + 1, 8, 3, YP[2]) for y in (40, 50)]
    c.ds(12.5, 19, 9.4, K0); c.ds(12.5, 19, 8.2, RS[2]); c.ds(11.5, 18, 6.2, RS[4]); c.ds(12.5, 19, 4, K0); c.ds(12.5, 19, 2.6, IR[4]); r(11, 17, 2, 1, IR[6]); r(6, 5, 14, 6, K0); r(7, 6, 12, 4, IR[3]); r(7, 6, 12, 1, IR[5]); return c
def tar(k):
    """역청을 데우는 화덕. k: 숯불의 일렁임"""
    def f():
        c = D(44, 50); r = c.r; r(6, 30, 32, 16, K0); r(7, 31, 30, 14, IR[2]); r(7, 31, 30, 1, IR[4]); r(11, 35, 22, 8, K0); r(12, 36, 20, 6, '#8a2c14'); g = np.random.default_rng(5 + k)
        for x in range(12, 32, 2): h = int(g.integers(2, 6)); r(x, 42 - h, 2, h, '#f2622a'); g.random() < .55 and r(x, 41, 2, 1, '#ffd66b')
        [r(x, 35, 1, 8, K0) for x in (17, 22, 27)]; r(8, 45, 5, 5, K0); r(31, 45, 5, 5, K0); r(5, 12, 34, 19, K0); r(6, 13, 32, 17, IR[1]); r(6, 13, 4, 17, IR[3]); r(6, 13, 1, 17, IR[4]); r(33, 14, 4, 15, IR[0]); r(3, 9, 38, 6, K0); r(4, 10, 36, 4, IR[2]); r(4, 10, 36, 1, IR[5]); r(8, 10, 28, 2, '#0a0810'); r(12 + k * 5, 10, 5, 1, '#6a5a78'); r(25 - k * 3, 11, 4, 1, '#4a3c58'); c.ln(28, 9, 37, 0, K0, 4); c.ln(29, 9, 37, 1, OW[5], 2); r(12, 29, 20, 1, '#7a3a1e'); return c
    return f
def bench():
    """톱질 받침에 걸쳐 둔 새 널과 연장"""
    c = D(98, 40); r = c.r
    for x in (18, 74):
        for s in (-1, 1): c.ln(x, 14, x + s * 8, 36, K0, 6); c.ln(x + 1, 15, x + s * 8 + 1, 36, OW[2 if s > 0 else 4], 4)
    for i, (x0, w, y) in enumerate(((2, 92, 9), (8, 80, 4))): r(x0, y, w, 7, K0); r(x0 + 1, y + 1, w - 2, 5, SL[0]); r(x0 + 1, y + 1, w - 2, 1, SL[1]); r(x0 + 1, y + 5, w - 2, 1, SL[2]); [r(x0 + 12 + j * 21, y + 3, 9, 1, SL[2]) for j in range(4)]
    c.ln(40, 3, 58, 1, K0, 4); c.ln(41, 4, 58, 2, IR[5], 2); r(33, 0, 9, 7, K0); r(34, 1, 7, 5, OW[4]); r(34, 1, 7, 1, OW[6]); r(44, 36, 14, 4, K0); r(45, 37, 12, 2, SL[2]); return c

# ───────── 멀리 지나가는 카론의 마지막 배 ─────────
def last(k):
    """등 하나를 켜고 다른 물길로 가는 배. 자리는 대합나루에서 떠난 배와 같다: 고물(왼쪽)에 등, 망자 둘, 카론, 망자 하나. k: 노의 자리"""
    def f():
        W, H = 172, 96; c = D(W, H); r = c.r; DK, WD, LT, RM = '#120d18', '#2a2030', '#5e4343', '#b9803c'; T = [(6, 60), (16, 68), (38, 77), (84, 80), (130, 77), (154, 69), (166, 58)]; Y = 81
        for x in range(6, 167):                                                                                              # 배
            y = int(round(spline(T, x))); b = int(round(94 - max(0, abs(x - 86) - 42) ** 1.5 * .06)); c.r(x, y, 1, max(1, b - y), DK); c.r(x, y + 3, 1, max(0, b - y - 5), WD); c.r(x, y, 1, 1, RM if x < 70 else '#7c5b4c'); c.r(x, y + 1, 1, 1, LT)
        c.ln(5, 60, 4, 53, DK, 3); c.ln(165, 58, 167, 50, DK, 3); c.ds(152, 78, 3.4, DK); c.ds(152, 78, 2.2, '#c9b890'); r(152, 77, 2, 2, DK)          # 뱃머리의 눈
        r(12, 32, 3, 38, DK); r(13, 32, 1, 38, '#7c5b4c'); c.ln(13, 33, 24, 31, DK, 3); r(20, 33, 9, 12, DK); r(21, 34, 7, 10, LP[2]); r(22, 35, 5, 7, LP[4]); r(21, 32, 7, 2, BZ[2])                              # 등
        G = ['#1d2a42', '#35506a', '#5c8798', '#a4ccd0']
        def ghost(x, h, lit):                                                                                                # 무릎을 모으고 앉은 망자. lit: 등이 있는 쪽
            B = [(x - 5, Y), (x - 6, Y - h + 13), (x - 3, Y - h + 8), (x + 3, Y - h + 8), (x + 5, Y - h + 13), (x + 5, Y - 9), (x + 11, Y - 7), (x + 11, Y)]; poly(c, [(a - .8 if a < x else a + .8, b - .8) for a, b in B], DK); poly(c, B, G[1]); poly(c, [(x - 6, Y), (x - 6, Y - h + 13), (x - 3, Y - h + 8), (x - 2, Y - h + 9), (x - 3, Y)], G[2] if lit else G[0]); c.ln(x + 1, Y - h + 14, x + 4, Y - 9, G[0], 1)
            c.ds(x, Y - h + 4, 4.6, DK); c.ds(x, Y - h + 4, 3.6, G[1]); r(x - 3, Y - h + 2, 1, 4, G[3] if lit else G[2]); r(x - 2, Y - h + 1, 2, 1, G[2]); r(x - 5, Y - h + 13, 1, h - 16, G[3] if lit else G[2])
        ghost(38, 27, 1); ghost(56, 25, 1); ghost(126, 27, 0)
        lean = (0, 3, 6, 3)[k]; x0 = 84 + lean; C1, C2, C3 = '#3a2a30', '#553c38', '#76543f'                                 # 카론: 두건 달린 해진 겉옷. 앞으로 기울며 노를 민다
        B = [(x0 - 11 - lean, Y), (x0 - 9 - lean // 2, Y - 26), (x0 - 6, Y - 42), (x0 + 5, Y - 44), (x0 + 9, Y - 28), (x0 + 8 - lean // 2, Y)]; poly(c, [(x0 - 12 - lean, Y), (x0 - 10 - lean // 2, Y - 26), (x0 - 7, Y - 43), (x0 + 6, Y - 45), (x0 + 10, Y - 28), (x0 + 9 - lean // 2, Y)], DK); poly(c, B, C2); poly(c, [(x0 + 1, Y - 40), (x0 + 5, Y - 44), (x0 + 9, Y - 28), (x0 + 8 - lean // 2, Y), (x0 + 1 - lean // 2, Y)], C1); c.ln(x0 - 8, Y - 27, x0 - 10 - lean, Y - 2, RM, 1); c.ln(x0 - 6, Y - 41, x0 - 8, Y - 28, RM, 1); c.ln(x0 - 3, Y - 32, x0 - 5 - lean // 2, Y - 3, C1, 1); [r(x0 - 9 - lean + i * 5, Y - 2 - i % 2, 2, 3, DK) for i in range(4)]
        P = [(x0 - 7, Y - 41), (x0 - 5, Y - 53), (x0 + 2, Y - 58), (x0 + 9, Y - 54), (x0 + 10, Y - 47), (x0 + 7, Y - 41)]; poly(c, P, DK); poly(c, [(x0 - 5, Y - 42), (x0 - 4, Y - 52), (x0 + 2, Y - 56), (x0 + 7, Y - 53), (x0 + 5, Y - 42)], C2); c.ln(x0 - 5, Y - 51, x0 + 1, Y - 56, C3, 1); r(x0 + 4, Y - 51, 5, 7, '#5e4a84'); r(x0 + 8, Y - 49, 2, 2, '#8069a4'); r(x0 + 5, Y - 44, 4, 7, '#9a98a6'); r(x0 + 6, Y - 37, 2, 2, '#9a98a6'); r(x0 + 7, Y - 50, 1, 1, '#ffd98a')
        hx, hy = x0 + 18, Y - 31; bx, by = (72, 66, 58, 65)[k], 95; tx, ty = hx + (hx - bx) * .3, hy - (by - hy) * .3; c.ln(tx, ty, bx, by, DK, 3); c.ln(tx + 1, ty + 1, bx + 1, by, '#8a6448', 1); c.ln(x0 + 1, Y - 38, hx - 2, hy - 1, DK, 6); c.ln(x0 + 2, Y - 37, hx - 6, hy, C2, 4); r(hx - 4, hy - 1, 6, 5, DK); r(hx - 3, hy, 4, 3, '#8069a4'); return c
    return f
THINGS = dict(qHung=hung, qChain=chain, qCareen0=careen(0), qCareen1=careen(1), qRack=rack, qRaft=raft, qStay=stay, qTar0=tar(0), qTar1=tar(1), qTar2=tar(2), qBench=bench, qSignR=sign('줄배', 62, 1), **{f'qLast{k}': last(k) for k in range(4)})
def items(): return {k: f() for k, f in THINGS.items()}
if __name__ == '__main__':
    from farmyard import show; import sys; show(items(), sys.argv[1], W=700, bg='#22384a')
