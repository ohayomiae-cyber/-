"""3스테이지: 매표소 광장과 야외공연장의 겉모습. 상가보다 한 단계 밝아진 새벽. 좌표는 도트(D)."""
import numpy as np
from pix import *
from hospital import D
from street import BR, CO, CR, GN, K0, LT, MT, RIM, WD, WN, BIG, SML, board, foliage
from text import text

ST = ['#2c2444', '#46395f', '#6a567a', '#927690', '#bf9a9c', '#f0c4a0']                                                      # 공연장의 돌
BZ = ['#341f26', '#6a3e26', '#a86c30', '#dfa548', '#ffe08c']                                                                  # 황동
SUNF = '#ffd9a0'
def sunmark(c, x, y, r, a, b):
    """해 무늬: 가운데 원과 갈라진 빛살"""
    c.ds(x, y, r, a); c.ds(x - .5, y - .5, r - 2.4, b)
    for i in range(12): t = i * np.pi / 6; p, q = r + 2.5, r + (7 if i % 2 else 5); c.ln(x + np.cos(t) * p, y + np.sin(t) * p, x + np.cos(t) * q, y + np.sin(t) * q, a, 2)
def lyre(c, x, y, h, col, hi, lo=K0):
    """리라 무늬. (x, y): 가운데 위"""
    w = h * .36; arm = ((1.04, 0), (.78, .1), (.66, .26), (.72, .44), (.88, .6), (.86, .76)); W = max(2, round(h / 22))
    for q, k, o in ((lo, W + 2, 0), (col, W, 0), (hi, 1, -1)):
        for t in (-1, 1): P = [(x + t * w * u, y + h * v) for u, v in arm]; [c.ln(p[0], p[1] + o, r[0], r[1] + o, q, k) for p, r in zip(P, P[1:])]
    top, bot = y + h * .7, y + h
    for j in range(int(top), int(bot) + 1):                                                                              # 울림통
        v = (j - top) / (bot - top); hw = w * (.98 - .1 * v - .55 * max(0, v - .55) ** 1.4 * 2); c.r(x - hw - 1, j, hw * 2 + 2, 1, lo); j not in (int(top), int(bot)) and (c.r(x - hw, j, hw * 2, 1, col), c.r(x + hw - 2, j, 2, 1, hi))
    c.r(x - w * .5, top + 2, w, 1, hi); c.r(x - w * .86, y + h * .16, w * 1.72, 4, lo); c.r(x - w * .86 + 1, y + h * .16 + 1, w * 1.72 - 2, 2, hi); [c.r(round(x + i * w * .3 - .5), y + h * .2, 1, h * .54, hi) for i in (-1.5, -.5, .5, 1.5)]
def big(c, x, y, s, col, w=3):
    """현수막에 쓴 큰 글씨. 획을 하나씩 긋는다. s: 글자의 크기"""
    q = lambda pts: [c.ln(x + a[0] * s, y + a[1] * s, x + b[0] * s, y + b[1] * s, col, w) for a, b in zip(pts, pts[1:])]; o = lambda cx, cy, r: q([(cx + np.cos(t) * r, cy + np.sin(t) * r * .8) for t in np.linspace(0, 6.283, 15)])
    q([(.36, .02), (.64, .02)]); q([(.14, .16), (.86, .16)]); o(.5, .36, .19); q([(.02, .68), (.98, .68)]); q([(.32, .68), (.3, 1)]); q([(.68, .68), (.7, 1)]); x += s * 1.22
    q([(.08, .08), (.54, .08), (.5, .4)]); q([(.3, .3), (.3, .56)]); q([(.02, .58), (.64, .54)]); q([(.78, 0), (.78, .7)]); q([(.78, .32), (.98, .32)]); q([(.2, .7), (.2, .98), (.88, .98)])
def stone(c, x, y, w, h, P=ST, row=16):
    """돌벽"""
    c.r(x, y, w, h, P[2])
    for j, v in enumerate(range(0, h, row)):
        c.r(x, y + v, w, 1, P[1]); c.r(x, y + v + 1, w, 1, P[3])
        for i in range((j % 2) * 20, w, 40): c.r(x + i, y + v, 1, min(row, h - v), P[1])
        for i in range((j % 2) * 20, w, 40): (i * 3 + j * 7) % 5 == 0 and c.r(x + i + 2, y + v + 3, min(26, w - i - 2), 1, P[3]); (i * 7 + j * 5) % 6 == 0 and c.r(x + i + 1, y + v + 1, min(38, w - i - 1), min(row - 1, h - v - 1), '#614f74')
def column(c, x, y, w, h, P=ST):
    """세로 홈이 있는 기둥. x: 왼쪽"""
    c.r(x - 1, y, w + 2, h, K0); c.r(x, y, w, h, P[2]); n = w // 5
    for i in range(n): q = i / max(1, n - 1); a = P[1] if q < .3 else P[3] if q < .7 else P[4]; c.r(x + i * 5, y, 4, h, a); c.r(x + i * 5 + 4, y, 1, h, P[1] if q < .7 else P[2])
    c.r(x + w - 2, y, 2, h, P[5])
def capital(c, x, y, w, P=ST): c.r(x - 6, y, w + 12, 12, K0); c.r(x - 5, y + 1, w + 10, 4, P[4]); c.r(x - 5, y + 1, w + 10, 1, P[5]); c.r(x - 3, y + 6, w + 6, 5, P[3]); c.r(x - 3, y + 9, w + 6, 2, P[2])
def footing(c, x, y, w, P=ST): c.r(x - 6, y, w + 12, 14, K0); c.r(x - 3, y + 1, w + 6, 5, P[3]); c.r(x - 3, y + 1, w + 6, 1, P[5]); c.r(x - 5, y + 7, w + 10, 7, P[2]); c.r(x - 5, y + 7, w + 10, 1, P[4])
def eave(c, w, y=0, P=ST):
    """처마: 돌림띠와 이빨 무늬"""
    c.r(0, y, w, 26, K0); c.r(0, y + 1, w, 5, P[4]); c.r(0, y + 1, w, 2, SUNF); c.r(0, y + 7, w, 7, P[3]); [c.r(i, y + 9, 5, 6, P[1]) for i in range(4, w, 10)]; c.r(0, y + 15, w, 10, P[2]); c.r(0, y + 15, w, 1, P[4]); c.r(0, y + 24, w, 1, P[1])
WALLH = 236
def facade(k=0):
    """공연장 바깥벽 한 칸(폭 192): 반기둥 두 개 사이에 막힌 아치와 포스터"""
    def f():
        c = D(192, WALLH); stone(c, 0, 26, 192, WALLH - 26); eave(c, 192); [(column(c, x, 38, 20, WALLH - 52), capital(c, x, 27, 20), footing(c, x, WALLH - 14, 20)) for x in (6, 166)]
        Y, X = np.mgrid[:WALLH, :192]; arch = lambda r, b: ((np.hypot(X - 95.5, Y - 112) < r) & (Y <= 112)) | ((abs(X - 95.5) < r) & (Y > 112) & (Y < b)); c.mask(arch(54, WALLH), K0); c.mask(arch(53, WALLH), ST[4]); c.mask(arch(52, WALLH) & (X < 96), ST[3]); c.mask(arch(45, WALLH), K0); c.mask(arch(44, WALLH), '#322847'); c.mask(arch(44, WALLH) & (Y > 100), '#3b3052')
        for i in range(9): t = np.pi * (i + .5) / 9; c.ln(95.5 - np.cos(t) * 46, 112 - np.sin(t) * 46, 95.5 - np.cos(t) * 53, 112 - np.sin(t) * 53, ST[1], 1)
        c.r(51, WALLH - 26, 90, 26, K0); c.r(52, WALLH - 25, 88, 25, ST[2]); c.r(52, WALLH - 25, 88, 2, ST[5])
        if k == 0:                                                                                                       # 음악회 포스터 두 장
            for x, a, b, t in ((58, '#d8704a', '#e8a04c', '새벽 음악회'), (100, '#5a3a6e', '#8a5a8e', '달밤 낭독')): c.r(x, 118, 34, 62, K0); c.r(x + 1, 119, 32, 60, '#f0dcc0'); c.r(x + 3, 121, 28, 34, b); c.r(x + 3, 141, 28, 14, a); c.ds(x + 17, 136, 8, '#fff0b8' if x < 90 else '#e8e0f4'); [c.r(x + 5, 160 + j * 5, 24 - j * 6, 2, a) for j in range(3)]
        if k == 1: lyre(c, 95.5, 92, 78, BZ[2], BZ[4])
        if k == 2:                                                                                                       # 창살 달린 창
            c.r(56, 112, 80, 84, K0); c.r(58, 114, 76, 80, '#241c38'); c.r(58, 114, 76, 26, '#3a2c50'); [c.r(x, 112, 3, 84, K0) for x in range(66, 134, 12)]; [c.r(x + 1, 112, 1, 84, ST[2]) for x in range(66, 134, 12)]; c.r(56, 152, 80, 3, K0)
        return c
    return f
def gate():
    """닫힌 정문: 문 두 짝에 사슬이 감겨 있고, 그 위에 휴관 현수막"""
    W = 312; c = D(W, 286); f = c.r; Y, X = np.mgrid[:286, :W]
    for j in range(52): w = 14 + j * 5.6; m = (Y == j) & (abs(X - W / 2) < w / 2 + 2); c.mask(m, K0)                       # 박공
    for j in range(3, 50): w = 14 + (j - 3) * 5.6; m = (Y == j) & (abs(X - W / 2) < w / 2 - 1); c.mask(m, ST[2]); c.mask(m & (abs(X - W / 2) > w / 2 - 12), ST[4]); c.mask(m & (X > W / 2) & (abs(X - W / 2) > w / 2 - 5), SUNF)
    sunmark(c, W / 2, 32, 9, BZ[2], BZ[4]); c.r(0, 50, W, 236, K0); stone(c, 1, 50, W - 2, 236); g = D(W, 30); eave(g, W); c.put(g, 0, 50); [(column(c, x, 88, 26, 184), capital(c, x, 77, 26), footing(c, x, 272, 26)) for x in (8, 60, 226, 278)]
    board(c, 98, 84, 116, 24, '야외공연장', '#fff2d8', '#4a2434', '#d99a4a'); f(94, 118, 124, 168, K0); f(96, 120, 120, 166, ST[4]); f(96, 120, 120, 2, SUNF); f(101, 125, 110, 161, K0)
    for x in (102, 157):
        f(x, 126, 53, 160, '#6a3038'); f(x, 126, 53, 2, '#a85a4c'); f(x + (0 if x < 150 else 50), 126, 3, 160, '#4a2030'); [f(x + i, 126, 1, 160, '#54263a') for i in range(9, 53, 9)]
        for y in (134, 208): f(x + 7, y, 39, 62, K0); f(x + 8, y + 1, 37, 60, '#7d3c40'); f(x + 8, y + 1, 37, 2, '#c07058'); f(x + 11, y + 6, 31, 50, '#5c2a36')
        sunmark(c, x + 26.5, 165, 8, BZ[2], BZ[3]); lyre(c, x + 26.5, 218, 36, BZ[1], BZ[3])
    f(155, 126, 3, 160, K0); [(f(x, 192, 7, 16, K0), f(x + 1, 193, 5, 14, BZ[3]), f(x + 1, 193, 2, 14, BZ[4])) for x in (146, 160)]
    for a, b in (((112, 180), (200, 222)), ((200, 180), (112, 222))):                                                           # 엇갈린 사슬
        n = 17
        for i in range(n): x = a[0] + (b[0] - a[0]) * i / (n - 1); y = a[1] + (b[1] - a[1]) * i / (n - 1) + np.sin(np.pi * i / (n - 1)) * 5; c.r(x - 3, y - 2, 7, 5, K0); c.r(x - 2, y - 1, 5, 3, MT[3] if i % 2 else MT[4]); i % 2 == 0 and c.r(x - 1, y, 3, 1, K0)
    f(147, 198, 19, 18, K0); f(148, 199, 17, 16, BZ[2]); f(148, 199, 17, 3, BZ[4]); f(155, 204, 3, 6, K0); return c
def banner(s='휴관', w=300):
    """기둥 사이에 건 현수막"""
    def f():
        c = D(w, 58); Y, X = np.mgrid[:58, :w]; sag = np.sin(X / (w - 1) * np.pi) * 7; top, bot = 3 + sag, 45 + sag * 1.2 + np.sin(X * .11) * 1.4; c.mask((Y > top - 2) & (Y < bot + 2) & (X > 8) & (X < w - 9), K0); m = (Y >= top) & (Y < bot) & (X > 9) & (X < w - 10); c.mask(m, '#e8d4c0'); c.mask(m & (Y < top + 3), '#fff0d8'); c.mask(m & (Y > bot - 6), '#a83a40'); c.mask(m & (np.sin(X * .11 + 1.2) < -.75), '#cdb2aa'); c.mask(m & (Y > bot - 6) & (np.sin(X * .11 + 1.2) < -.75), '#862c38')
        for x in (0, w - 10): c.ln(x, 0 if x else 0, x + 9, 6, K0, 2)
        big(c, w // 2 - 96, 14, 25, '#8a2a38')
        for i, l in enumerate(('시설 점검으로 당분간', '공연을 쉽니다')): t = text(l, SML); ys, xs = np.nonzero(t.m); X0 = w // 2 - 20; yy = ys + 11 + i * 14 + np.round(np.sin((xs + X0) / (w - 1) * np.pi) * 7).astype(int); c.a[yy, xs + X0] = (*rgb('#4a2434'), 255)
        return c
    return f
def booth():
    """매표소. 창구는 셔터가 내려와 있고 안내문만 붙어 있다"""
    W = 216; c = D(W, 196); f = c.r; f(0, 18, W, 9, K0); f(1, 19, W - 2, 7, ST[4]); f(1, 19, W - 2, 2, SUNF)
    for j in range(18): x0 = 16 + (17 - j) * 1.6; f(x0 - 1, j, W - x0 * 2 + 2, 1, K0); j and (f(x0 + 1, j, W - x0 * 2 - 2, 1, SUNF if j < 3 else ST[3] if j % 5 else ST[2]), f(W - x0 - 5, j, 4, 1, ST[5]))
    f(8, 27, W - 16, 169, K0); stone(c, 10, 27, W - 20, 169); f(W - 14, 27, 4, 169, ST[4]); f(10, 27, W - 20, 6, ST[1]); board(c, 58, 36, 100, 26, '매표소', '#fff0c4', '#3a2050', '#d99a4a')
    for x in (26, 116):
        f(x - 2, 76, 78, 62, K0); f(x, 78, 74, 58, MT[2]); [(f(x, y, 74, 1, MT[1]), f(x, y + 1, 74, 1, MT[3])) for y in range(80, 134, 6)]; f(x, 132, 74, 4, MT[1]); f(x + 30, 130, 14, 3, K0); f(x - 6, 138, 86, 7, K0); f(x - 5, 139, 84, 5, ST[4]); f(x - 5, 139, 84, 1, SUNF); f(x + 26, 116, 22, 12, K0); f(x + 28, 118, 18, 10, '#20182f')
    f(38, 88, 50, 30, K0); f(39, 89, 48, 28, '#f0e4d4'); c.tx('휴관', 63, 91, '#a83440', SML); f(45, 106, 36, 1, '#9a8a9e'); f(45, 110, 26, 1, '#9a8a9e'); f(10, 168, W - 20, 28, K0); f(11, 169, W - 22, 27, ST[1]); f(11, 169, W - 22, 1, ST[3]); [f(x, 175, 40, 15, ST[0]) for x in (20, 66, 112, 158)]; [f(x, 175, 40, 1, K0) for x in (20, 66, 112, 158)]; sunmark(c, W / 2, 11, 4, BZ[2], BZ[4]) if 0 else None; return c
def plinth():
    """악사가 서 있던 황동 받침"""
    c = D(108, 20); f = c.r; f(0, 8, 108, 12, K0); f(2, 9, 104, 11, BZ[1]); f(2, 9, 104, 2, BZ[3]); f(8, 0, 92, 9, K0); f(9, 1, 90, 8, BZ[2]); f(9, 1, 90, 2, BZ[4]); [f(x, 13, 10, 3, BZ[0]) for x in range(10, 98, 18)]; return c
def tree(k=0):
    """돌 화분에 심은 가로수"""
    def f():
        c = D(150, 218); f = c.r; [c.ln(75 + i, 200, 74 + i * .6, 96, K0 if abs(i) > 5 else WD[1] if i < 0 else WD[2] if i < 3 else WD[4], 1.6) for i in (-7, 7, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5)]
        for a, b, w in (((74, 118), (44, 84), 6), ((76, 108), (108, 76), 6), ((75, 100), (72, 60), 5)): c.ln(*a, *b, K0, w + 2); c.ln(*a, *b, WD[2], w); c.ln(a[0] + 1, a[1], b[0] + 1, b[1], WD[4], 1)
        B = [[(40, 72, 27), (110, 66, 28), (74, 40, 31), (56, 58, 25), (96, 50, 24), (34, 92, 19), (116, 90, 19), (76, 80, 25)], [(46, 62, 28), (104, 72, 27), (78, 36, 29), (62, 84, 23), (98, 48, 24), (34, 84, 18), (124, 84, 17)]][k]; foliage(c, B, 21 + k, P=['#16203a', '#22405a' if 0 else '#24424c', '#3f6a56', '#7c9658', '#d0b768'])
        f(36, 184, 80, 34, K0); f(38, 186, 76, 32, ST[2]); f(38, 186, 76, 3, SUNF); f(38, 189, 76, 1, ST[4]); f(38, 204, 76, 1, ST[1]); f(44, 194, 64, 6, ST[1]); return c
    return f
def plamp():
    """광장의 가로등: 청동 기둥에 유리 공 셋"""
    c = D(72, 196); f = c.r; f(33, 40, 7, 142, K0); f(34, 40, 5, 142, MT[1]); f(37, 40, 1, 142, BZ[3]); f(24, 176, 25, 20, K0); f(25, 177, 23, 19, MT[1]); f(25, 177, 23, 2, BZ[3]); f(30, 168, 13, 9, K0); f(31, 169, 11, 7, MT[2]); f(12, 42, 49, 4, K0); f(13, 43, 47, 2, BZ[2])
    for x, y in ((13, 34), (60, 34), (36, 20)): c.ds(x, y, 11.6, K0); c.ds(x, y, 10.2, LT[3]); c.ds(x + 1, y - 2, 6.4, LT[4]); f(x - 5, y + 9, 11, 4, K0); f(x - 4, y + 10, 9, 2, BZ[2])
    return c
def kiosk():
    """원기둥 모양 포스터 광고탑"""
    c = D(84, 148); f = c.r; f(2, 18, 80, 8, K0); f(3, 19, 78, 6, BZ[2]); f(3, 19, 78, 2, BZ[4])
    for j in range(18): w = 14 + j * 3.4; f(42 - w / 2 - 1, j, w + 2, 1, K0); j and f(42 - w / 2, j, w, 1, '#4a3a68' if j < 15 else '#33284c'); j and f(42 + w / 2 - 5, j, 4, 1, SUNF)
    f(7, 26, 70, 108, K0); f(8, 26, 68, 108, '#d8c0b0'); f(8, 26, 12, 108, '#8a7488'); f(66, 26, 10, 108, '#fff0dc'); f(4, 134, 76, 14, K0); f(5, 135, 74, 13, ST[2]); f(5, 135, 74, 2, SUNF)
    f(12, 34, 34, 50, '#7a2f4a'); f(12, 34, 34, 22, '#c4604a'); c.ds(29, 52, 9, '#ffe9a8'); f(12, 56, 34, 28, '#4a2040'); [f(16, 62 + j * 6, 26 - j * 6, 2, '#f0b070') for j in range(3)]; f(50, 40, 22, 38, '#2f5a6a'); f(50, 40, 22, 2, '#8ac0c0'); lyre(c, 61, 46, 24, '#e8c070', '#fff0b8', '#1c3a4a'); f(16, 92, 52, 32, '#f4ead8'); f(16, 92, 52, 6, '#a83a40'); c.tx('휴관', 42, 101, '#4a2434', SML); f(24, 116, 36, 1, '#9a8a9e'); return c
def bench():
    c = D(96, 40); f = c.r; [(f(x, 14, 8, 26, K0), f(x + 1, 15, 6, 25, ST[2]), f(x + 5, 15, 2, 25, ST[4])) for x in (10, 78)]; [(f(0, y, 96, 6, K0), f(1, y + 1, 94, 4, WD[3]), f(1, y + 1, 94, 1, WD[4])) for y in (0, 14, 20)]; return c
def dockdoor(k=0):
    """옆 하역문. 0: 용접해서 막아 둔 문  1: 용접 자국을 끊은 문  2: 밀어 올린 문"""
    def f():
        W = 168; c = D(W, 192); f = c.r; f(0, 22, W, 170, K0); f(2, 24, W - 4, 168, ST[2]); f(2, 24, W - 4, 2, SUNF); f(W - 8, 24, 6, 168, ST[4]); board(c, 34, 0, 100, 20, '소품 하역장', '#ffe9b0', '#2a2440', '#8f78c0', SML); f(14, 38, 140, 154, K0)
        if k == 2:
            f(16, 40, 136, 152, '#140e20'); f(16, 40, 136, 22, MT[2]); [(f(16, y, 136, 1, MT[1]), f(16, y + 1, 136, 1, MT[3])) for y in (44, 50, 56)]; f(16, 60, 136, 4, BZ[2]); [f(16 + i, 62 + i // 2, 136 - i * 2, 1, '#1e1630') for i in range(20)]; f(16, 186, 136, 6, '#2a2240'); return c
        f(16, 40, 136, 152, MT[2]); [(f(16, y, 136, 1, MT[1]), f(16, y + 1, 136, 1, MT[3])) for y in range(46, 186, 9)]; f(83, 40, 3, 152, K0); f(82, 40, 1, 152, MT[1]); f(86, 40, 1, 152, MT[4]); f(16, 184, 136, 8, MT[1]); f(16, 184, 136, 1, MT[3])
        for x in (60, 100): f(x, 122, 9, 24, K0); f(x + 1, 123, 7, 22, MT[3]); f(x + 6, 123, 2, 22, MT[4])
        c.r(26, 60, 34, 34, K0); [[c.r(27 + i, 61 + j, 1, 1, '#e8b43c' if ((i + j) // 6) % 2 else '#2a2036') for i in range(32)] for j in range(32)]; c.r(31, 66, 24, 22, '#2a2036'); c.tx('폐쇄', 43, 71, '#ffe9b0', SML)
        if k == 0:                                                                                                       # 구슬처럼 이어진 용접 자국
            for y in range(72, 172, 4): f(80, y, 8, 4, K0); f(81, y, 6, 3, '#8a7a90'); f(82 + (y // 4) % 2, y, 3, 1, '#e0c8c0')
            for y in (66, 172): f(76, y, 16, 6, K0); f(77, y + 1, 14, 4, '#7a6a84'); f(77, y + 1, 14, 1, '#c4a8b0')
        else:
            f(82, 66, 5, 112, '#0e0a18'); [(f(80, y, 2, 3, '#5a4a60'), f(87, y + 2, 2, 3, '#8a7a90')) for y in range(72, 172, 8)]
        return c
    return f
def fence():
    """공연장 옆의 철책"""
    c = D(96, 112); f = c.r; [(f(x, 8, 3, 104, K0), f(x + 1, 8, 1, 104, MT[3]), f(x, 0, 3, 9, K0), f(x + 1, 2, 1, 7, BZ[3])) for x in range(6, 96, 12)]; [(f(0, y, 96, 5, K0), f(0, y + 1, 96, 3, MT[2]), f(0, y + 1, 96, 1, MT[4])) for y in (18, 96)]; return c
THINGS = dict(tkBooth=booth, tkPlinth=plinth, thWall0=facade(0), thWall1=facade(1), thWall2=facade(2), thGate=gate, thBanner=banner(), tree0=tree(0), tree1=tree(1), pLamp=plamp, kiosk=kiosk, bench=bench, dkDoor0=dockdoor(0), dkDoor1=dockdoor(1), dkDoor2=dockdoor(2), thFence=fence)
def items(): return {k: f() for k, f in THINGS.items()}
if __name__ == '__main__':
    import sys; names = sys.argv[2:] or list(THINGS); S = [(THINGS[n]()) for n in names]; W = 900; x = y = h = 0; pos = []
    for c in S:
        if x + c.W > W: x = 0; y += h + 8; h = 0
        pos.append((x, y)); x += c.W + 8; h = max(h, c.H)
    o = D(W, y + h); o.r(0, 0, W, y + h, '#6d5889'); [o.put(c, *p) for c, p in zip(S, pos)]; from PIL import Image; im = Image.fromarray(o.a); im.resize((W * 2, (y + h) * 2), 0).save(sys.argv[1])
