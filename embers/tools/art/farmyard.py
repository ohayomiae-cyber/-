"""4스테이지의 소품: 화물 승강기, 재배단지, 수확 열차. 좌표는 도트(D)."""
import numpy as np
from pix import *
from hospital import D
from street import K0, LT, MT, BIG, SML, foliage
from plaza import BZ
from farm import AIR, CO, SO, WH, mirror, q

GR = ['#141f22', '#22383a', '#30533f', '#4b7550', '#86a66a', '#cfd79a']                                                      # 데메테르의 짙은 녹색 칠
IV = ['#4a4038', '#796253', '#b0997a', '#d8c6a0', '#fef0c9']                                                                  # 상아색 칠
YL = ['#5a3a1c', '#a86c24', '#e0a83c', '#ffd76a', '#fff2b4']
def label(c, s, x, y, w, col='#fef0c9', bg=GR[1], font=SML): c.r(x, y, w, 17, K0); c.r(x + 1, y + 1, w - 2, 15, bg); c.r(x + 1, y + 1, w - 2, 1, GR[4] if bg == GR[1] else YL[4]); c.tx(s, x + w / 2, y + 4, col, font)
def bolt(c, x, y, P=MT): c.r(x, y, 3, 3, K0); c.r(x, y, 2, 2, P[4])
def hazard(c, x, y, w, h=5):
    c.r(x, y, w, h, YL[2]); [c.r(x + i, y + j, 1, 1, '#2a2230') for j in range(h) for i in range(w) if ((i + j) // 5) % 2]; c.r(x, y, w, 1, YL[4])
def lift(k):
    """화물 승강기 입구. 0: 칸이 내려가고 없다, 1: 칸이 와 있다"""
    def f():
        c = D(140, 168); r = c.r; r(6, 22, 128, 146, K0); r(8, 24, 124, 144, MT[1]); r(8, 24, 5, 144, MT[3]); r(127, 24, 5, 144, MT[2]); r(16, 40, 108, 128, K0)
        if k: r(18, 42, 104, 126, '#5a4a3a'); [(r(x, 42, 1, 118, '#3d3230'), r(x + 1, 42, 1, 118, '#7a6248')) for x in range(26, 122, 12)]; r(18, 42, 104, 12, '#fff2bc'); r(18, 54, 104, 3, '#dda75a'); r(18, 100, 104, 5, '#2a2430'); r(18, 100, 104, 1, '#a88a5a'); r(18, 158, 104, 10, '#2a2430'); hazard(c, 18, 158, 104, 5)
        else: [r(18, 42 + i * 21, 104, 21, AIR[max(0, 3 - i // 1) if i < 4 else 0]) for i in range(6)]; [r(x, 42, 2, 126, '#0c1014') for x in (42, 98)]; [r(x, 42, 1, 126, AIR[4]) for x in (42, 98)]; r(18, 163, 104, 5, K0)
        for i in range(0, 52, 9):                                                                                                                                       # 양옆으로 접힌 격자문
            for s, x0 in ((1, 18), (-1, 121)): c.ln(x0 + s * 0, 42 + i * 2.4, x0 + s * 11, 42 + i * 2.4 + 21, MT[3] if k else MT[2], 1); c.ln(x0 + s * 11, 42 + i * 2.4, x0, 42 + i * 2.4 + 21, MT[2], 1)
        r(0, 0, 140, 26, K0); r(1, 1, 138, 24, GR[1]); r(1, 1, 138, 2, GR[4]); r(1, 22, 138, 3, GR[0]); c.tx('화물 승강기', 58, 7, '#fef0c9', BIG); r(110, 6, 20, 14, K0); r(111, 7, 18, 12, LT[2] if k else '#2a2230'); [r(119 - i, 9 + i, 2 + i * 2, 1, LT[4] if k else MT[2]) for i in range(5)]; r(118, 14, 4, 3, LT[4] if k else MT[2]); bolt(c, 3, 30); bolt(c, 134, 30); return c
    return f
def car():
    """내려가는 승강기 칸의 뒷벽과 바닥. 앞이 트여 있다"""
    c = D(144, 128); r = c.r; r(4, 0, 136, 9, K0); r(5, 1, 134, 7, MT[2]); r(5, 1, 134, 1, MT[4]); [(r(x, 6, 7, 112, K0), r(x + 1, 6, 5, 112, MT[2]), r(x + 1, 6, 1, 112, MT[4])) for x in (6, 131)]; r(13, 48, 118, 4, K0); r(13, 49, 118, 2, MT[3]); r(13, 78, 118, 4, K0); r(13, 79, 118, 2, MT[2])
    for x in range(14, 130, 13): c.ln(x, 82, x + 12, 114, MT[1], 1); c.ln(x + 12, 82, x, 114, MT[1], 1)
    r(0, 113, 144, 15, K0); r(1, 114, 142, 13, MT[1]); hazard(c, 1, 114, 142, 5); r(1, 124, 142, 2, MT[0]); r(62, 8, 20, 6, K0); r(63, 9, 18, 4, '#fff2bc'); return c
def carfront():
    c = D(144, 40); r = c.r; [(r(x, 0, 8, 26, K0), r(x + 1, 0, 6, 26, MT[3]), r(x + 1, 0, 1, 26, MT[4])) for x in (2, 134)]; r(0, 25, 144, 15, K0); r(1, 26, 142, 13, MT[1]); hazard(c, 1, 26, 142, 5); r(1, 36, 142, 2, MT[0]); return c
def cable(): c = D(26, 192); [(c.r(x, 0, 4, 192, K0), c.r(x + 1, 0, 2, 192, MT[3]), [c.r(x + 1, y, 2, 2, MT[1]) for y in range(0, 192, 6)]) for x in (2, 18)]; return c
def bigmirror():
    """머리 위의 거울판. 쇠줄 두 가닥에 매달려 있다"""
    c = D(150, 116); mirror(c, 10, 44, 2.02, (K0, MT[2], '#c9b871', '#ecd68e', '#fffbe0')); c.a[:44][c.a[:44][..., 3] > 0] = (*rgb(MT[2]), 255); return c
def beam():
    """거울에서 바닥까지 비스듬히 떨어지는 빛"""
    W, H = 260, 300; c = D(W, H); Y, X = np.mgrid[:H, :W]; a = X - Y * .42
    for x0, x1, al in ((0, 128, 26), (22, 96, 30), (40, 66, 26)): m = (a > x0) & (a < x1); c.a[m, :3] = rgb('#ffe9a6'); c.a[m, 3] = np.minimum(255, c.a[m, 3] + al)
    c.a[..., 3] = (c.a[..., 3] * np.clip(1.2 - Y / H, 0, 1)).astype(np.uint8) // 6 * 6; return c
def tank():
    """물탱크"""
    c = D(84, 112); r = c.r; [(r(x, 86, 7, 26, K0), r(x + 1, 86, 5, 25, MT[2])) for x in (10, 38, 66)]; r(2, 12, 80, 78, K0)
    for i in range(78): u = i / 78; r(3 + i, 13, 1, 76, GR[1 if u < .16 else 2 if u < .56 else 3 if u < .86 else 4] if not .7 < u < .78 else GR[4])
    [(r(2, y, 80, 3, K0), r(3, y, 78, 1, GR[4])) for y in (30, 70)]; r(8, 6, 68, 7, K0); r(9, 7, 66, 5, GR[2]); r(9, 7, 66, 1, GR[5]); r(30, 0, 24, 8, K0); r(31, 1, 22, 6, MT[2]); r(16, 40, 22, 22, K0); c.ds(26.5, 50.5, 9, IV[3]); c.ln(26, 50, 32, 45, '#a83440', 1); r(26, 50, 2, 2, K0); c.tx('물', 58, 45, '#fef0c9', BIG); return c
def sacks(n):
    """곡물 포대"""
    def f():
        c = D(84 if n else 42, 52 if n else 28); r = c.r; Y, X = np.mgrid[:c.H, :c.W]
        for x, y, k in (((21, 40, 0), (61, 40, 1), (42, 19, 2)) if n else ((21, 16, 0),)):
            d = (np.abs((X - x) / 20.) ** 2.6 + np.abs((Y - y) / 12.) ** 2.4); c.mask(d < 1, K0); d2 = (np.abs((X - x) / 18.6) ** 2.6 + np.abs((Y - y) / 10.6) ** 2.4); m = d2 < 1; c.mask(m, IV[2]); c.mask(m & (Y - y < -2 - (X - x) * .12), IV[3]); c.mask(m & (Y - y < -7), IV[4]); c.mask(m & (Y - y > 6), IV[1]); r(x - 7, y - 3, 14, 7, GR[2]); r(x - 5, y - 1, 10, 1, GR[5]); r(x + 15, y - 4, 4, 5, IV[1]); r(x + 13, y - 1, 3, 1, IV[1])
        return c
    return f
def hay(w, h):
    """네모나게 묶은 짚단 더미"""
    def f():
        c = D(w, h); r = c.r; g = np.random.default_rng(w + h)
        for j, y in enumerate(range(0, h, 24)):
            for x in range(-24 * (j % 2), w, 48):
                x0, x1 = max(0, x), min(w, x + 48); r(x0, y, x1 - x0, 24, K0); r(x0 + 1, y + 1, x1 - x0 - 2, 22, WH[4]); r(x0 + 1, y + 1, x1 - x0 - 2, 5, WH[2]); r(x0 + 1, y + 1, x1 - x0 - 2, 1, WH[0]); r(x0 + 1, y + 18, x1 - x0 - 2, 5, WH[5])
                for _ in range((x1 - x0) // 2): a, b = int(g.integers(x0 + 1, max(x0 + 2, x1 - 7))), int(g.integers(y + 2, y + 21)); r(a, b, int(g.integers(3, 7)), 1, WH[int(g.integers(1, 7))])
                for k in (12, 34): x0 < x + k < x1 - 3 and (r(x + k, y + 1, 3, 22, '#714032'), r(x + k, y + 1, 1, 22, '#9d4d39'))
        for _ in range(w // 9): a = int(g.integers(2, w - 6)); r(a, 0, 1, 2, WH[1])
        return c
    return f
def cart():
    """손수레에 실린 밀단"""
    c = D(98, 62); r = c.r
    for i in range(8): x = 14 + i * 8; [r(x + int((j - 14) * (i - 3.5) * .05), 34 - j, 3, 1, WH[(3, 2, 4)[i % 3] + (j < 6)]) for j in range(26)]; r(x + int((i - 3.5) * .6) - 1, 2 + abs(i - 4), 5, 10, K0); r(x + int((i - 3.5) * .6), 3 + abs(i - 4), 3, 8, WH[1 + i % 2]); r(x + int((i - 3.5) * .6) + 2, 4 + abs(i - 4), 1, 6, WH[4])
    r(8, 32, 74, 16, K0); r(9, 33, 72, 14, '#7a5540'); r(9, 33, 72, 2, '#c08a5a'); r(9, 40, 72, 1, '#4a3330'); r(30, 33, 2, 14, '#4a3330'); r(56, 33, 2, 14, '#4a3330'); c.ln(80, 36, 96, 28, K0, 4); c.ln(81, 37, 96, 29, '#c08a5a', 2); c.ds(40, 50, 11.4, K0); c.ds(40, 50, 9.6, MT[2]); c.ds(40, 50, 7, '#2a2230'); [c.ln(40 - dx, 50 - dy, 40 + dx, 50 + dy, MT[3], 1) for dx, dy in ((7, 0), (0, 7), (5, 5), (5, -5))]; c.ds(40, 50, 2.4, MT[4]); r(74, 48, 4, 13, K0); return c
def sign(s, arrow=0, warn=False):
    def f():
        c = D(max(92, 14 * len(s) + 26 + (12 if arrow else 0)), 64); r = c.r; W = c.W; [(r(x, 26, 5, 38, K0), r(x + 1, 26, 3, 37, MT[2])) for x in (12, W - 17)]; r(0, 0, W, 32, K0); r(1, 1, W - 2, 30, YL[2] if warn else GR[1]); r(1, 1, W - 2, 1, YL[4] if warn else GR[4]); c.fr(3, 3, W - 6, 26, '#2a2230' if warn else GR[3]); c.tx(s, W / 2 - (6 if arrow else 0), 10, '#2a2230' if warn else '#fef0c9', BIG)
        if arrow: [r(W - 16 + (i if arrow > 0 else -i), 11 + i, 2, 1, '#ffd76a') or r(W - 16 + (i if arrow > 0 else -i), 20 - i, 2, 1, '#ffd76a') for i in range(5)]; r(W - 22, 15, 9, 2, '#ffd76a')
        return c
    return f
def bell(k):
    """건널목 경보기. 1: 켜짐"""
    def f():
        c = D(44, 122); r = c.r; r(19, 20, 7, 102, K0); r(20, 20, 5, 101, MT[3]); [r(20, y, 5, 9, YL[2]) for y in range(24, 118, 18)]; r(11, 112, 23, 10, K0); r(12, 113, 21, 8, MT[1])
        for i in range(-18, 19): [r(21 + i, 13 + s * i // 2 - 3, 2, 7, K0) for s in (-1, 1)]
        for i in range(-17, 18): [r(21 + i, 13 + s * i // 2 - 2, 2, 4, '#fef0c9' if (i // 6) % 2 else '#2a2230') for s in (-1, 1)]
        for x, on in ((10, k == 1), (34, k == 2)): c.ds(x, 42, 8.4, K0); c.ds(x, 42, 7, MT[1]); c.ds(x, 42, 5.4, '#e0463a' if on else '#4a2230'); on and c.ds(x + 1, 41, 2.6, '#ffc0a0')
        r(8, 52, 28, 3, K0); return c
    return f
def panel():
    """채광 제어판. 천장 거울의 각도와 하루의 빛을 적는다"""
    c = D(150, 122); r = c.r; r(6, 116, 138, 6, K0); r(2, 44, 146, 74, K0); r(3, 45, 144, 72, GR[2]); r(3, 45, 144, 2, GR[4]); r(3, 108, 144, 9, GR[1]); r(8, 0, 134, 48, K0); r(9, 1, 132, 46, MT[1]); r(9, 1, 132, 1, MT[4]); r(14, 6, 78, 36, K0); r(15, 7, 76, 34, '#16211c')
    for i in range(76): x = 15 + i; a = 36 - (24 if 14 < i < 20 else 0) if i < 26 else 37 - int(22 * (1 - np.exp(-(i - 26) / 18))); r(x, a, 1, 2, '#f7cf6a'); i % 12 == 0 and r(x, 7, 1, 34, '#22342b')
    [r(15, y, 76, 1, '#22342b') for y in (17, 28)]
    for i in range(76): a = 36 - (24 if 14 < i < 20 else 0) if i < 26 else 37 - int(22 * (1 - np.exp(-(i - 26) / 18))); r(15 + i, a, 1, 2, '#f7cf6a')
    for x, a in ((104, .7), (126, -.4)): c.ds(x, 16, 9, K0); c.ds(x, 16, 7.4, IV[3]); c.ln(x, 16, x + 6 * np.cos(a), 16 - 6 * np.sin(a), '#a83440', 1); r(x - 1, 15, 2, 2, K0)
    for i in range(6): r(98 + i * 7, 32, 5, 5, K0); r(98 + i * 7, 32, 4, 4, ['#7bd08a', '#7bd08a', '#e8b43c', '#7bd08a', '#e0463a', '#7bd08a'][i])
    for i in range(5): x = 14 + i * 17; r(x, 56, 9, 34, K0); r(x + 1, 57, 7, 32, GR[0]); r(x + 3, 58, 3, 30, K0); y = (62, 74, 66, 80, 70)[i]; r(x - 1, y, 11, 7, K0); r(x, y + 1, 9, 5, YL[2]); r(x, y + 1, 9, 1, YL[4])
    c.ds(118, 74, 18, K0); c.ds(118, 74, 16, MT[2]); c.ds(118, 74, 12.6, GR[2]); [c.ln(118, 74, 118 + 14 * np.cos(t), 74 + 14 * np.sin(t), MT[3], 2) for t in (.5, 2.6, 4.7)]; c.ds(118, 74, 4.6, K0); c.ds(118, 74, 3.2, YL[2]); label(c, '채광', 14, 94, 40); return c
def log():
    """제어판의 화면: 한 날짜 아래 두 개의 일출"""
    W, H = 288, 184; c = D(W, H); r = c.r; r(0, 0, W, H, K0); r(2, 2, W - 4, H - 4, MT[2]); r(2, 2, W - 4, 2, MT[4]); r(9, 9, W - 18, H - 18, K0); r(11, 11, W - 22, H - 22, '#131d19'); A, B, G1, G2 = '#f7cf6a', '#fff2bc', '#24382f', '#7da05e'; c.tx('채광 기록 · 오늘', 78, 18, B, BIG); c.tx('일출 2회', 238, 18, A, BIG); r(20, 36, W - 40, 1, G2)
    [r(20, y, W - 40, 1, G1) for y in (62, 86, 110)]; [r(x, 44, 1, 92, G1) for x in range(44, W - 20, 24)]; r(20, 134, W - 40, 1, G2)
    f = lambda x: 132 if x < 62 else 50 if x < 80 else 132 if x < 112 else 132 - 74 * (1 - np.cos(min(1, (x - 112) / 140) * np.pi)) / 2; p = f(20)
    for x in range(20, W - 20): y = f(x); a, b = sorted((p, y)); y < 131 and r(x, int(y), 1, 134 - int(y), '#3a3a22'); r(x, int(a), 1, int(b - a) + 2, A); p = y
    c.tx('첫 번째', 71, 140, B, BIG); c.tx('두 번째', 190, 140, B, BIG); c.tx('공연장 쪽 · 갑자기', 72, 158, G2, SML); c.tx('동쪽 · 천천히', 190, 158, G2, SML); [r(x, 11, 1, H - 22, '#18251f') for x in range(12, W - 11, 3) if 0]; return c
def gate(k):
    """선별동으로 들어가는 쇠문"""
    def f():
        c = D(116, 140); r = c.r; r(0, 0, 116, 140, K0); r(1, 1, 114, 139, MT[1]); r(1, 1, 114, 2, MT[4]); r(1, 1, 5, 139, MT[3]); r(110, 1, 5, 139, MT[2]); hazard(c, 6, 24, 104, 6); c.tx('선별동', 58, 9, '#fef0c9', BIG); r(10, 32, 96, 108, K0)
        if not k:
            for s in (0, 1): x = 11 + s * 47; r(x, 33, 46, 107, GR[2]); r(x, 33, 46, 2, GR[4]); r(x + 4, 40, 38, 42, K0); r(x + 5, 41, 36, 40, GR[1]); r(x + 5, 41, 36, 1, GR[0]); r(x + 4, 90, 38, 44, K0); r(x + 5, 91, 36, 42, GR[1]); r(x + (40 if s == 0 else 2), 86, 4, 16, K0); r(x + (41 if s == 0 else 2), 87, 2, 14, YL[2])
        else: [r(11, 33 + i * 18, 94, 18, ['#0f0d15', '#141119', '#1a161f', '#221c26', '#2c2430', '#3a2f38'][i]) for i in range(6)]; [(r(x, 33, 9, 107, GR[2]), r(x, 33, 1, 107, GR[4])) for x in (11, 96)]
        return c
    return f
def duct():
    """물길을 여닫는 바퀴 손잡이"""
    c = D(70, 78); r = c.r; r(0, 44, 70, 14, K0); r(0, 45, 70, 12, CO[3]); r(0, 45, 70, 2, CO[6]); r(0, 54, 70, 3, CO[2]); r(24, 32, 22, 46, K0); r(25, 33, 20, 44, CO[4]); r(25, 33, 4, 44, CO[6]); r(41, 33, 4, 44, CO[2]); r(33, 18, 5, 16, K0); r(34, 18, 3, 15, MT[3]); c.ds(35, 13, 13, K0); c.ds(35, 13, 11.6, '#a83440'); c.ds(35, 13, 8.6, K0); c.ds(35, 13, 7.6, '#1d2a2c'); [c.ln(35, 13, 35 + 9 * np.cos(t), 13 + 9 * np.sin(t), '#c85048', 2) for t in (0.3, 2.4, 4.5)]; c.ds(35, 13, 3, YL[3]); return c

def pharm():
    """셔터가 올라간 약국 안: 약장과 계산대. 셔터 자리(142x98)와 같은 크기"""
    c = D(142, 98); r = c.r; r(0, 0, 142, 98, '#24433f'); r(0, 0, 142, 10, '#fff2c4'); r(0, 10, 142, 4, '#d8b878'); r(0, 14, 142, 3, '#1a322f'); g = np.random.default_rng(71); P = ['#eafff0', '#8ff0bc', '#ffb0a0', '#ffe09a', '#a8c8f0', '#e0685a', '#4fae86', '#c8a0e0']
    for j, y in enumerate((36, 56, 76)):
        r(4, y, 134, 3, K0); r(4, y, 134, 2, '#7a5a3c'); r(4, y, 134, 1, '#c89a5c'); x = 7
        while x < 132:
            w, h = int(g.integers(5, 11)), int(g.integers(8, 15)); k = P[int(g.integers(0, 8))]; r(x, y - h, w, h, K0); r(x + 1, y - h + 1, w - 2, h - 1, k); r(x + 1, y - h + 1, 1, h - 1, '#ffffff'); r(x + 1, y - h // 2 - 1, w - 2, 2, '#24433f'); x += w + int(g.integers(1, 4))
    r(20, 70, 92, 28, K0); r(21, 71, 90, 27, '#5a4636'); r(21, 71, 90, 3, '#e8c48a'); r(21, 74, 90, 1, '#3c2c26'); [r(x, 76, 1, 22, '#3c2c26') for x in range(36, 110, 15)]; r(56, 80, 18, 12, '#1d4a42'); r(63, 82, 4, 8, '#8ff0bc'); r(61, 84, 8, 4, '#8ff0bc'); r(84, 58, 16, 13, K0); r(85, 59, 14, 11, MT[2]); r(86, 60, 12, 4, '#8ff0bc'); r(0, 0, 3, 98, K0); r(139, 0, 3, 98, K0); return c

# ───────── 수확 열차 ─────────  갑판의 윗면이 그림의 맨 위(y = 0)이고, 바닥의 레일까지 84도트
RAIL = 84; CW = 336
def bogie(c, x, y):
    r = c.r; r(x, y, 84, 13, K0); r(x + 1, y + 1, 82, 11, MT[1]); r(x + 1, y + 1, 82, 1, MT[3]); r(x + 30, y + 11, 24, 7, K0); r(x + 31, y + 11, 22, 6, MT[2]); [r(x + 33 + i * 5, y + 11, 3, 6, MT[3]) for i in range(4)]
def sill(c, y, W=CW, P=GR):
    r = c.r; r(0, y, W, 20, K0); r(1, y + 1, W - 2, 18, P[2]); r(1, y + 1, W - 2, 2, P[4]); r(1, y + 15, W - 2, 4, P[1]); [bolt(c, x, y + 8) for x in range(14, W - 8, 32)]
def flat():
    """짐을 싣는 판 열차"""
    c = D(CW, RAIL); r = c.r; r(0, 0, CW, 11, K0); r(1, 1, CW - 2, 9, '#7a5540'); r(1, 1, CW - 2, 2, '#e0b07a'); r(1, 3, CW - 2, 1, '#a87850'); [r(x, 1, 1, 9, '#4a3330') for x in range(18, CW, 18)]; sill(c, 11); bogie(c, 26, 32); bogie(c, CW - 110, 32); r(120, 31, 96, 9, K0); r(121, 32, 94, 7, MT[1]); r(150, 40, 36, 12, K0); r(151, 40, 34, 11, GR[1]); c.tx('수확 2', 168, 17, '#fef0c9', SML) if 0 else None; return c
HOP = 72
def hopper():
    """낟알을 싣는 깔때기 열차. 지붕 위로 좁은 통로가 지나간다. 지붕이 그림의 맨 위"""
    W, H = CW, HOP + RAIL; c = D(W, H); r = c.r; r(0, 0, W, 10, K0); r(1, 1, W - 2, 8, MT[2]); r(1, 1, W - 2, 2, MT[4]); [r(x, 4, 6, 3, MT[1]) for x in range(6, W - 6, 12)]; r(6, 10, W - 12, HOP - 2, K0)
    for i in range(W - 14): x = 7 + i; r(x, 11, 1, HOP - 4, GR[2 if i % 42 > 5 else 3]); i % 42 == 5 and r(x, 11, 1, HOP - 4, GR[1]); i % 42 == 0 and r(x, 11, 1, HOP - 4, GR[4])
    r(7, 11, W - 14, 3, GR[1]); r(7, 14, W - 14, 1, GR[3]); r(7, HOP + 1, W - 14, 6, GR[1]); r(96, 22, 144, 34, K0); r(97, 23, 142, 32, IV[3]); r(97, 23, 142, 2, IV[4]); r(97, 52, 142, 3, IV[1]); c.tx('데메테르 청과', 168, 30, GR[1], BIG); r(108, 45, 120, 1, IV[1]); sill(c, HOP + 9); bogie(c, 26, HOP + 30); bogie(c, W - 110, HOP + 30)
    for x in (134, 190): r(x - 22, HOP + 29, 44, 5, K0); [r(x - 20 + j, HOP + 34 + j, 40 - j * 2, 1, GR[2] if j % 5 else GR[1]) for j in range(14)]; r(x - 8, HOP + 48, 16, 8, K0); r(x - 7, HOP + 48, 14, 7, MT[2])
    return c
def heap_(): 
    """깔때기 위로 봉긋이 솟은 낟알"""
    c = D(96, 20); g = np.random.default_rng(7); [c.r(x, int(19 - 17 * np.sin(x / 95 * np.pi) ** .7), 1, 20, WH[3]) for x in range(96)]; [c.r(x, int(19 - 17 * np.sin(x / 95 * np.pi) ** .7), 1, 3, WH[1]) for x in range(96)]; [(lambda x, y: c.a[min(19, y), x, 3] and c.r(x, y, 2, 1, WH[int(g.integers(0, 6))]))(int(g.integers(1, 94)), int(g.integers(3, 20))) for _ in range(190)]; m = c.a[..., 3] > 0; c.outline(K0); return c
EW, EH = 384, 122 + RAIL
def engine():
    """기관차. 앞에 이삭을 훑는 갈퀴 바퀴가 달려 있고 운전실은 옆이 트여 안이 보인다. 갑판은 y = 122"""
    c = D(EW, EH); r = c.r; y0 = 122
    r(8, y0 - 62, 118, 62, K0); r(9, y0 - 61, 116, 61, GR[2]); r(9, y0 - 61, 116, 2, GR[4]); r(9, y0 - 14, 116, 14, GR[1]); [(r(x, y0 - 48, 17, 30, K0), r(x + 1, y0 - 47, 15, 28, GR[0]), [r(x + 1, y, 15, 2, GR[3]) for y in range(y0 - 45, y0 - 20, 5)]) for x in (18, 40, 62, 84, 104)]; r(34, y0 - 82, 14, 22, K0); r(35, y0 - 81, 12, 21, MT[2]); r(35, y0 - 81, 3, 21, MT[4]); r(30, y0 - 88, 22, 8, K0); r(31, y0 - 87, 20, 6, MT[1]); r(31, y0 - 87, 20, 1, MT[3])          # 기관부
    r(128, 14, 172, 6, K0); r(128, y0 - 8, 172, 8, K0); r(134, 20, 160, y0 - 24, '#241f2c'); r(134, 20, 160, 60, '#3a3340'); [r(x, 20, 1, y0 - 24, '#1b1722') for x in range(146, 294, 16)]; r(134, 78, 160, 4, K0); r(134, 79, 160, 2, IV[1])                                                             # 운전실 안벽
    r(150, 30, 46, 34, K0); r(151, 31, 44, 32, AIR[7]); r(151, 47, 44, 16, AIR[5]); r(151, 31, 44, 5, AIR[9]); r(172, 31, 2, 32, K0)                                                                                    # 옆창
    r(256, 26, 40, 46, K0); r(258, 28, 38, 42, AIR[8]); r(258, 50, 38, 20, AIR[5]); r(258, 28, 38, 7, AIR[10])                                                                                                      # 앞창 쪽
    r(232, 80, 60, y0 - 84, K0); r(233, 81, 58, y0 - 86, GR[1]); r(233, 81, 58, 2, GR[4]); [(r(238 + i * 13, 86, 9, 9, K0), c.ds(242 + i * 13, 90, 3.6, IV[3]), r(242 + i * 13, 88, 1, 3, '#a83440')) for i in range(3)]; r(278, 86, 10, 6, '#e0463a')                                                  # 조종대
    r(124, 0, 182, 16, K0); r(125, 1, 180, 14, GR[2]); r(125, 1, 180, 2, GR[4]); r(125, 11, 180, 4, GR[1]); [(r(x, 14, 8, y0 - 14, K0), r(x + 1, 14, 6, y0 - 14, GR[2]), r(x + 1, 14, 1, y0 - 14, GR[4])) for x in (126, 294)]; r(200, 4, 40, 8, YL[2]); r(200, 4, 40, 1, YL[4])
    r(300, y0 - 44, 40, 44, K0); r(301, y0 - 43, 38, 43, GR[2]); r(301, y0 - 43, 38, 2, GR[4]); r(301, y0 - 12, 38, 12, IV[3]); r(301, y0 - 12, 38, 1, IV[4]); c.ds(326, y0 - 28, 10, K0); c.ds(326, y0 - 28, 8.4, YL[2]); c.ds(327, y0 - 29, 6, YL[4]); c.ds(328, y0 - 30, 3, '#ffffff')              # 전조등
    r(0, y0, 344, 12, K0); r(1, y0 + 1, 342, 10, MT[2]); r(1, y0 + 1, 342, 2, MT[4]); hazard(c, 128, y0 + 1, 172, 4); r(0, y0 + 11, 340, 22, K0); r(1, y0 + 12, 338, 20, GR[2]); r(1, y0 + 12, 338, 2, GR[4]); r(1, y0 + 27, 338, 5, GR[1]); label(c, '수확선', 188, y0 + 14, 54); bogie(c, 26, y0 + 32); bogie(c, 226, y0 + 32)
    c.ln(336, y0 + 6, 356, y0 + 34, K0, 8); c.ln(337, y0 + 7, 356, y0 + 34, YL[2], 5)
    return c
def reel(k):
    """이삭을 훑는 갈퀴 바퀴"""
    def f():
        c = D(66, 66)
        for i in range(6):
            t = i * np.pi / 3 + k * np.pi / 12; x, y = 32.5 + 26 * np.cos(t), 32.5 + 26 * np.sin(t); c.ln(32, 32, x, y, K0, 5); c.ln(33, 33, x + 1, y + 1, YL[2], 2); u = i * np.pi / 3 + np.pi / 3 + k * np.pi / 12; c.ln(x, y, 32.5 + 26 * np.cos(u), 32.5 + 26 * np.sin(u), K0, 4); c.ln(x + 1, y + 1, 33.5 + 26 * np.cos(u), 33.5 + 26 * np.sin(u), YL[1], 2)
        for i in range(6): t = i * np.pi / 3 + k * np.pi / 12; x, y = 32.5 + 26 * np.cos(t), 32.5 + 26 * np.sin(t); c.ln(x, y, x + 3, y + 8, K0, 3); c.ln(x + 1, y, x + 4, y + 7, MT[4], 1)
        c.ds(32.5, 32.5, 7, K0); c.ds(32.5, 32.5, 5.4, YL[2]); c.ds(32.5, 32.5, 2.4, K0); return c
    return f
def wheel(k):
    def f():
        c = D(34, 34); c.ds(16.5, 16.5, 16.4, K0); c.ds(16.5, 16.5, 14.8, MT[2]); c.ds(16.5, 16.5, 12, MT[1]); [c.ln(16.5, 16.5, 16.5 + 11 * np.cos(t + k * .39), 16.5 + 11 * np.sin(t + k * .39), MT[3], 2) for t in np.arange(4) * np.pi / 2]; c.ds(16.5, 16.5, 4.6, K0); c.ds(16.5, 16.5, 3, MT[4]); c.r(9, 2, 15, 1, MT[4]); return c
    return f
def link(): c = D(46, 18); c.r(0, 4, 46, 10, K0); c.r(0, 5, 46, 8, MT[1]); c.r(0, 5, 46, 1, MT[3]); c.r(16, 0, 14, 18, K0); c.r(17, 1, 12, 16, MT[2]); c.r(17, 1, 12, 2, MT[4]); return c
def brake(k):
    """비상제동 손잡이"""
    def f():
        c = D(44, 64); r = c.r; r(10, 44, 24, 20, K0); r(11, 45, 22, 18, '#8a2a34'); r(11, 45, 22, 2, '#e8685a'); hazard(c, 11, 57, 22, 5); t = [1.25, .25][k]; x, y = 22 + 34 * np.cos(t), 46 - 34 * np.sin(t); c.ln(20, 45, x, y, K0, 6); c.ln(21, 46, x + 1, y + 1, MT[4], 3); c.ds(x + 2, y + 2, 6, K0); c.ds(x + 2, y + 2, 4.6, '#e0463a'); c.ds(x + 1, y + 1, 1.8, '#ffc0a0'); return c
    return f
def railbed():
    """열차가 달리는 노반 한 토막. 빠르게 뒤로 흐른다"""
    c = D(192, 60); r = c.r; r(0, 0, 192, 5, K0); r(0, 1, 192, 3, MT[4]); r(0, 2, 192, 1, MT[2]); r(0, 5, 192, 7, K0); [(r(x, 6, 20, 8, K0), r(x + 1, 6, 18, 6, '#4d3733'), r(x + 1, 6, 18, 1, '#94704c')) for x in range(6, 192, 32)]; r(0, 13, 192, 47, SO[1]); g = np.random.default_rng(3); [r(int(g.integers(0, 180)), int(g.integers(13, 56)), int(g.integers(4, 12)), 2, SO[int(g.integers(0, 4))]) for _ in range(70)]; r(0, 12, 192, 1, SO[3]); return c
def tunnel():
    """재배단지에서 보관고로 이어지는 굴의 입구"""
    W, H = 300, 330; c = D(W, H); Y, X = np.mgrid[:H, :W]; c.r(0, 0, W, H, CO[1]); [c.r(0, y, W, 1, CO[0]) for y in range(14, H, 22)]; [c.r(x + (y // 22 % 2) * 20, y + 1, 1, 21, CO[0]) for y in range(14, H, 22) for x in range(0, W, 40)]; [c.r(0, y + 1, W, 1, CO[2]) for y in range(14, H, 22)]; c.r(0, 0, W, 14, K0); c.r(0, 1, W, 12, CO[3]); c.r(0, 1, W, 2, CO[5]); c.r(0, 0, 26, H, K0); c.r(1, 0, 24, H, CO[2]); c.r(1, 0, 4, H, CO[5]); hazard(c, 1, 60, 24, 60); return c
THINGS = dict(frLift0=lift(0), frLift1=lift(1), frCar=car, frCarF=carfront, frCable=cable, frMirror=bigmirror, frBeam=beam, frTank=tank, frSack1=sacks(0), frSack3=sacks(1), frHay1=hay(72, 48), frHay2=hay(96, 72), frHay3=hay(144, 48), frCart=cart, frSignA=sign('재배단지'), frSignB=sign('선로 주의', 0, True), frSignC=sign('선별동', 1), frSignD=sign('정비 통로', 1), frBell0=bell(0), frBell1=bell(1), frBell2=bell(2), frPanel=panel, frLog=log, frGate0=gate(0), frGate1=gate(1), frDuct=duct, frPharm=pharm,
    hvFlat=flat, hvHop=hopper, hvHeap=heap_, hvEng=engine, hvReel0=reel(0), hvReel1=reel(1), hvReel2=reel(2), hvReel3=reel(3), hvWheel0=wheel(0), hvWheel1=wheel(1), hvWheel2=wheel(2), hvWheel3=wheel(3), hvLink=link, hvBrake0=brake(0), hvBrake1=brake(1), hvRail=railbed, hvTun=tunnel)
def items(): return {k: f() for k, f in THINGS.items()}
def show(A, out, names=(), bg='#2c4641', W=1100):
    from PIL import Image; S = [A[n] for n in (names or A)]; x = y = h = 0; pos = []
    for c in S:
        if x + c.W > W: x = 0; y += h + 8; h = 0
        pos.append((x, y)); x += c.W + 8; h = max(h, c.H)
    a = np.zeros((y + h, W, 4), np.uint8); a[...] = (*rgb(bg), 255); im = Image.fromarray(a); [im.alpha_composite(Image.fromarray(c.a), p) for c, p in zip(S, pos)]; im.resize((W * 2, (y + h) * 2), 0).save(out)
if __name__ == '__main__': import sys; show(items(), sys.argv[1], sys.argv[2:])
