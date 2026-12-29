"""3스테이지: 분장실 복도와 무대 탑. 무대 뒤에서 야외무대로 가는 길의 소품. 휴관이라 분장실은 비어 있고 거울 불만 켜져 있다. 좌표는 도트(D)."""
import numpy as np
from pix import *
from hospital import D, N as TN, cells
from street import K0, SML, BIG
from plaza import BZ, lyre
from dock import PL, planks, sign
from loft import MT, poly, outline, rope, hallway
from text import text

RS = ['#2b1a30', '#3c2540', '#4b3050', '#5d3f5e', '#80586e', '#b98a86']                                                     # 분장실 복도의 벽
WN = ['#321230', '#571c40', '#862f4c', '#b85358', '#e69a78']
BULB = ['#a8683a', '#ffd894', '#fff6d6']

# ───────── 벽 타일 ─────────
def paper(k):
    """줄무늬 벽지. k = 1 은 바랜 무늬가 있는 칸"""
    def f(c):
        c.r(0, 0, TN, TN, RS[2]); [(c.r(x, 0, 5, TN, '#533757'), c.r(x + 5, 0, 1, TN, RS[1])) for x in (0, 12)]
        if k: [c.r(x + 12 - w, y, w * 2 + 1, 1, RS[4]) for x, y, w in ((-4, 9, 0), (-4, 10, 1), (-4, 11, 2), (-4, 12, 1), (-4, 13, 0))]; c.r(8, 14, 1, 3, RS[4])
    return cells(lambda c: f(c) or c)
def rail(c): c.r(0, 0, TN, TN, RS[1]); c.r(0, 0, TN, 7, K0); c.r(0, 1, TN, 5, WN[2]); c.r(0, 1, TN, 1, WN[4]); c.r(0, 4, TN, 2, WN[1]); c.r(0, 7, TN, 2, RS[0]); [(c.r(x, 9, 10, 15, '#46293f'), c.r(x, 9, 10, 1, RS[3]), c.r(x, 9, 1, 15, RS[3]), c.r(x + 9, 9, 1, 15, RS[0])) for x in (1, 13)]; return c
def dado(k):
    """허리 아래의 나무 판벽. k = 1 은 바닥에 닿는 칸"""
    def f(c): c.r(0, 0, TN, TN, RS[1]); [(c.r(x, 0, 10, TN if not k else 14, '#46293f'), c.r(x, 0, 1, TN if not k else 14, RS[3]), c.r(x + 9, 0, 1, TN if not k else 14, RS[0])) for x in (1, 13)]; k and (c.r(0, 15, TN, 9, RS[0]), c.r(0, 16, TN, 7, WN[1]), c.r(0, 16, TN, 1, WN[3])); return c
    return cells(f)
TILES = [('rw0', paper(0)), ('rw1', paper(1)), ('rr', cells(rail)), ('rd0', dado(0)), ('rd1', dado(1))]

# ───────── 분장실 ─────────
def bulb(c, x, y): c.ds(x, y, 3.4, K0); c.ds(x, y, 2.4, BULB[0]); c.ds(x, y, 1.6, BULB[1]); c.r(x, y - 1, 1, 1, BULB[2])
def mirror(c, x, y, w, h, on=True):
    """전구를 두른 분장 거울"""
    r = c.r; r(x - 7, y - 7, w + 14, h + 14, K0); r(x - 6, y - 6, w + 12, h + 12, PL[2]); r(x - 6, y - 6, w + 12, 1, PL[5]); r(x - 6, y + h + 3, w + 12, 3, PL[1]); r(x - 1, y - 1, w + 2, h + 2, K0); r(x, y, w, h, '#5a5078'); r(x, y + h * 2 // 3, w, h - h * 2 // 3, '#4a4066')
    Y, X = np.mgrid[:c.H, :c.W]; g = (X >= x) & (X < x + w) & (Y >= y) & (Y < y + h); u = (X - x) + (Y - y) * .8
    for a, b, k in ((w * .42, w * .72, '#7a709c'), (w * .8, w * .88, '#7a709c')): c.mask(g & (u > a) & (u < b), k)
    for i in range(4): [bulb(c, q, y + 4 + i * (h - 8) // 3) for q in (x - 4, x + w + 3)]
    for i in range(1, 4): bulb(c, x - 4 + i * (w + 7) // 4, y - 4)
def vanity():
    """긴 화장대와 거울 둘. 분첩, 붓, 물감, 벗어 둔 가발"""
    c = D(188, 126); r = c.r; mirror(c, 20, 10, 54, 50); mirror(c, 114, 10, 54, 50); r(0, 74, 188, 9, K0); r(1, 75, 186, 7, PL[3]); r(1, 75, 186, 2, PL[5]); r(1, 80, 186, 2, PL[1])
    for x in (3, 129): r(x, 82, 56, 44, K0); r(x + 1, 83, 54, 42, PL[2]); [(r(x + 4, y, 48, 12, K0), r(x + 5, y + 1, 46, 10, PL[3]), r(x + 5, y + 1, 46, 1, PL[4]), r(x + 24, y + 5, 8, 2, BZ[3])) for y in (85, 99, 112)]
    r(59, 82, 70, 5, K0); r(60, 83, 68, 3, PL[1])                                                                       # 무릎이 들어가는 자리
    r(74, 98, 40, 7, K0); r(75, 99, 38, 5, WN[2]); r(75, 99, 38, 2, WN[4]); [(r(x, 105, 5, 21, K0), r(x + 1, 105, 3, 20, PL[3])) for x in (78, 105)]; r(82, 114, 24, 3, K0); r(82, 115, 24, 1, PL[3])                        # 둥근 걸상
    r(26, 66, 12, 8, K0); r(27, 67, 10, 7, '#e8d4b8'); r(27, 67, 10, 2, '#fff4e4'); r(42, 62, 8, 12, K0); r(43, 63, 6, 11, '#4a6a8a'); r(43, 63, 2, 11, '#8ab0c8'); [(r(x, y, 2, 14, '#c98f5a'), r(x, y - 3, 2, 4, k)) for x, y, k in ((44, 54, '#e8d4b8'), (47, 52, '#a83440'))]
    r(56, 69, 16, 5, K0); r(57, 70, 14, 4, '#2a2f4c'); [r(58 + i * 4, 71, 3, 2, k) for i, k in enumerate(('#d8603c', '#e8b43c', '#4a8a6a'))]
    for j, w in enumerate((4, 7, 9, 10, 11, 11, 11, 10, 9, 8, 8, 7, 6, 6)): r(94 - w - 1, 56 + j, w * 2 + 2, 1, K0); 0 < j and r(94 - w, 56 + j, w * 2, 1, '#c89a48' if j < 9 else '#e0c8b0')                              # 가발 받침에 얹은 금발 가발
    [r(94 - 8 + i * 4, 58 + (i % 2), 2, 6, '#f0cc78') for i in range(4)]; r(90, 70, 9, 4, K0); r(120, 68, 26, 6, K0); r(121, 69, 24, 5, '#f0e4d0'); r(121, 69, 24, 1, '#ffffff'); r(124, 71, 15, 1, '#8a7a90')                              # 접어 둔 대본
    r(152, 63, 9, 11, K0); r(153, 64, 7, 10, '#a83440'); r(153, 64, 2, 10, '#e07060'); r(155, 59, 3, 5, BZ[3]); return c
def room(n):
    """분장실 문. 놋쇠 별과 번호"""
    def f():
        c = D(76, 142); r = c.r; r(0, 0, 76, 142, K0); r(1, 1, 74, 141, PL[1]); r(1, 1, 74, 2, PL[3]); r(1, 1, 2, 141, PL[3]); r(8, 8, 60, 134, K0); r(9, 9, 58, 133, WN[1]); r(9, 9, 58, 1, WN[3]); r(9, 9, 1, 133, WN[2])
        for y, h in ((60, 28), (94, 42)): r(15, y, 46, h, K0); r(16, y + 1, 44, h - 2, '#4a1838'); r(16, y + h - 2, 44, 1, WN[2]); r(59, y + 1, 1, h - 2, WN[2])
        Y, X = np.mgrid[:142, :76]; t = np.arctan2(X - 37.5, 32 - Y); d = np.hypot(X - 37.5, Y - 32); q = np.abs((t / (2 * np.pi / 5) + .5) % 1 - .5) * 2; R_ = 15 * (1 - q * .56); c.mask(d < R_ + 2, K0); c.mask(d < R_, BZ[2]); c.mask((d < R_) & (X - 37.5 + (Y - 32) * .4 < 0), BZ[4])
        r(26, 46, 24, 13, K0); r(27, 47, 22, 11, '#f0e4d0'); c.tx(str(n), 38, 46, K0, SML); r(58, 78, 6, 12, K0); r(59, 79, 4, 10, BZ[2]); r(59, 79, 1, 10, BZ[4]); return c
    return f
def poster(k=0):
    """야외공연장의 공연 포스터. 태양과 리라. k = 1 은 그 위에 휴관 띠를 붙였다"""
    def f():
        c = D(62, 88); r = c.r; Y, X = np.mgrid[:88, :62]; r(0, 0, 62, 88, K0); r(1, 1, 60, 86, '#e8d4b8'); r(4, 4, 54, 80, '#a83a40' if not k else '#2f4f6a'); d = np.hypot(X - 30.5, Y - 40); a = np.arctan2(Y - 40, X - 30.5); on = (X >= 4) & (X < 58) & (Y >= 4) & (Y < 84)
        c.mask(on & (d > 20) & (np.floor(a / (np.pi / 10)) % 2 == 0), '#c8584a' if not k else '#3f6480'); c.mask(on & (d < 21), BZ[1]); c.mask(on & (d < 19), BZ[3] if not k else '#e8c070'); lyre(c, 31, 26, 26, BZ[1] if not k else '#8a5a3a', '#7a3a30')
        r(4, 68, 54, 16, '#3c1626' if not k else '#1c2c44'); c.tx('첫 해', 31, 68, '#ffe9c0', SML); r(12, 80, 38, 1, '#c98f5a')
        if k: c.ln(0, 60, 61, 48, K0, 15); c.ln(0, 61, 61, 49, '#f0e4d0', 13); c.ln(0, 61, 61, 49, '#ffffff', 1); c.tx('휴관', 31, 57, '#a83440', SML)
        [r(x, y, 3, 3, MT[4]) for x, y in ((2, 2), (57, 2))]; return c
    return f

# ───────── 무대 탑 ─────────
def drop():
    """탑 안에 감아 올려 둔 배경막: 바다 위로 뜬 해와 신전. 불이 꺼져 색이 가라앉아 있다"""
    W, HH = 460, 292; c = D(W, HH); r = c.r; Y, X = np.mgrid[:HH, :W]; top, bot = 26, 278; [rope(c, x, 0, 18) for x in (30, 166, 294, 430)]; cloth = (X >= 8) & (X < W - 8) & (Y >= top) & (Y < bot + 2 * np.sin(X / 21.) + 1.5 * np.sin(X / 8.))
    cx, cy = 230, 176; d = np.hypot(X - cx, Y - cy); a = np.arctan2(Y - cy, X - cx); sky = cloth & (Y < 178); c.mask(cloth, '#4a5e8c')
    for q, k in ((250, '#526a94'), (196, '#5f7a9c'), (146, '#7690a4'), (104, '#96a6a6')): c.mask(sky & (d < q), k)
    ray = np.abs((a / (np.pi / 12) + .5) % 1 - .5); c.mask(sky & (d > 70) & (d < 236) & (ray < .2 - d / 2200), '#a9ae9c'); c.mask(sky & (d > 70) & (d < 140) & (ray < .2 - d / 2200), '#c4b890')
    for q, k in ((64, K0), (62, '#b98842'), (57, '#dcb25e'), (44, '#eccb84'), (28, '#f4dda4')): c.mask(sky & (d < q), k)
    for x, y, w in ((70, 78, 54), (330, 62, 66), (384, 108, 44), (120, 118, 38), (48, 142, 40)): [c.mask(cloth & (((X - x - dx) / (w * s)) ** 2 + ((Y - y - dy) / (9 * s + 3)) ** 2 < 1) & (Y < y + 7), k) for dx, dy, s, k in ((0, 0, 1, '#8c9ab0'), (6, -3, .72, '#adb6bc'), (10, -5, .4, '#cfcfc4'))]                    # 구름
    sea = cloth & (Y >= 178); c.mask(sea, '#2f5878')
    for i in range(12): y = 182 + i * 8; u = (X + i * 23) % 46 / 46; c.mask(sea & (np.abs(Y - y - 3 * np.sin(u * np.pi)) < 1.2), '#4a7c94' if i % 2 else '#3f6c88')
    for i in range(16): y = 181 + i * 5; w = 46 - i * 2 + (i * 7) % 9; c.mask(sea & (np.abs(Y - y) < 1.3) & (np.abs(X - cx + (i * 13) % 11 - 5) < w), '#d8b46c' if i % 3 else '#f0d698')          # 물에 비친 해
    poly(c, '#3a4a5c', (8, 206), (40, 178), (92, 168), (140, 176), (176, 206), on=cloth); poly(c, '#4c6070', (30, 186), (92, 168), (112, 174), (70, 190), on=cloth); r(50, 160, 84, 10, '#8f8a96'); r(50, 160, 84, 2, '#c8c0b8'); r(44, 168, 96, 6, '#6c6a7c'); r(44, 168, 96, 1, '#a8a2a6')
    for i in range(6): x = 54 + i * 14; r(x, 116, 7, 44, '#b8b0b0'); r(x, 116, 2, 44, '#d8d0c4'); r(x + 5, 116, 2, 44, '#827c8c')
    r(48, 108, 88, 8, '#a8a0a4'); r(48, 108, 88, 2, '#d8d0c4'); poly(c, '#98909a', (46, 108), (92, 86), (138, 108), on=cloth); poly(c, '#b8b0b0', (56, 106), (92, 90), (92, 106), on=cloth)                                                      # 신전
    poly(c, '#34485c', (300, 210), (344, 186), (400, 180), (452, 192), (452, 214), on=cloth); poly(c, '#486070', (330, 194), (400, 180), (420, 186), (360, 198), on=cloth); [(r(x, 158 + q, 3, 30 - q, '#2f3f4c'), poly(c, '#2c4a48', (x + 1, 132 + q), (x - 6, 170), (x + 9, 170), on=cloth), poly(c, '#44685c', (x + 1, 132 + q), (x - 4, 168), (x + 1, 168), on=cloth)) for x, q in ((372, 0), (390, 8), (420, 3))]                    # 사이프러스
    n = np.random.RandomState(7).rand(HH // 2 + 1, W // 8 + 1).repeat(2, 0).repeat(8, 1)[:HH, :W]; m = cloth & (n > .93); c.a[m, :3] = np.clip(c.a[m, :3].astype(int) + 9, 0, 255); m = cloth & (n < .05); c.a[m, :3] = np.clip(c.a[m, :3].astype(int) - 9, 0, 255)
    for x in (120, 232, 344): c.a[top:bot - 4, x, :3] = (c.a[top:bot - 4, x, :3] * .8).astype(np.uint8); c.a[top:bot - 4, x + 1, :3] = np.clip(c.a[top:bot - 4, x + 1, :3].astype(int) + 12, 0, 255)
    f = c.a[cloth, :3].astype(float) * (.70, .66, .84); c.a[cloth, :3] = f.astype(np.uint8); e = cloth & ~(np.roll(cloth, 1, 0) & np.roll(cloth, -1, 0) & np.roll(cloth, 1, 1) & np.roll(cloth, -1, 1)); c.mask(e, K0)
    r(0, 16, W, 13, K0); r(1, 17, W - 2, 11, PL[2]); r(1, 17, W - 2, 2, PL[4]); r(1, 25, W - 2, 3, PL[1]); [(r(x - 3, 13, 8, 19, K0), r(x - 2, 14, 6, 17, MT[2]), r(x - 2, 14, 6, 2, MT[4])) for x in (30, 166, 294, 430)]; return c
def walk(n, lights):
    """조명 다리: 난간 달린 철판 길. 밑에 조명이 매달려 있다. 딛는 면은 위에서 40 도트"""
    def f():
        W = n * 24; c = D(W, 98); r = c.r
        for y in (4, 20): r(0, y, W, 4, K0); r(0, y + 1, W, 2, MT[2]); r(0, y + 1, W, 1, MT[4])
        for x in [*range(2, W - 20, 51), W - 8]: r(x, 0, 6, 41, K0); r(x + 1, 1, 4, 40, MT[2]); r(x + 1, 1, 1, 40, MT[4]); r(x, 0, 6, 1, K0)
        r(0, 40, W, 17, K0); r(1, 41, W - 2, 6, MT[3]); r(1, 41, W - 2, 1, '#eadfd0'); r(1, 46, W - 2, 1, MT[1]); [r(i, 48, 1, 6, '#c98f34' if (i // 6) % 2 else '#241d30') for i in range(1, W - 1)]; r(1, 54, W - 2, 2, MT[1]); [r(x, 43, 4, 1, MT[1]) for x in range(8, W - 8, 11)]
        r(0, 57, W, 1, K0); [(c.ln(x, 57, x + 12, 66, K0, 4), c.ln(x + 12, 66, x + 24, 57, K0, 4), c.ln(x + 1, 57, x + 12, 65, MT[2], 2), c.ln(x + 12, 65, x + 23, 57, MT[2], 2)) for x in range(0, W - 20, 24)]; r(0, 66, W, 5, K0); r(1, 67, W - 2, 3, MT[2]); r(1, 67, W - 2, 1, MT[4])
        for x in lights: r(x - 2, 70, 5, 6, K0); r(x - 1, 70, 3, 6, MT[3]); [(r(x - 9 - j // 5, 75 + j, 19 + j // 5 * 2, 1, K0), j and r(x - 8 - j // 5, 75 + j, 17 + j // 5 * 2, 1, MT[1]), j and r(x - 7 - j // 5, 75 + j, 3, 1, MT[3]), j and r(x + 5 + j // 5, 75 + j, 2, 1, MT[0])) for j in range(20)]; r(x - 6, 83, 13, 1, MT[0]); r(x - 12, 92, 25, 6, K0); r(x - 11, 93, 23, 4, '#ffd9a0'); r(x - 11, 93, 23, 1, '#fff6dc')
        return c
    return f
def scaffold():
    """무대 목수들이 세워 둔 비계. 10칸 x 12칸"""
    c = D(248, 290); r = c.r; X = (6, 124, 236)
    for x0, y0, x1, y1 in ((9, 286, 127, 196), (127, 196, 9, 104), (127, 286, 239, 196), (239, 196, 127, 104)): c.ln(x0, y0, x1, y1, K0, 5); c.ln(x0 + 1, y0, x1 + 1, y1, MT[1], 3); c.ln(x0 + 1, y0, x1 + 1, y1, MT[2], 1)
    for y in (100, 192, 280): r(0, y, 248, 7, K0); r(0, y + 1, 248, 5, MT[1]); r(0, y + 1, 248, 1, MT[3])
    for x in X: r(x - 1, 0, 8, 290, K0); r(x, 0, 6, 290, MT[2]); r(x, 0, 2, 290, MT[4]); r(x + 4, 0, 2, 290, MT[1]); [(r(x - 3, y - 2, 12, 11, K0), r(x - 2, y - 1, 10, 9, '#8a5a3a'), r(x - 2, y - 1, 10, 2, '#d99a5c'), r(x + 2, y + 3, 2, 2, K0)) for y in (100, 192, 280)]
    return c
def winch():
    """배경막을 감아올리는 권양기"""
    c = D(104, 92); r = c.r; [(c.ln(x, 90, x + 14, 30, K0, 9), c.ln(x + 1, 90, x + 15, 31, PL[3], 6), c.ln(x + 2, 88, x + 15, 32, PL[4], 1), c.ln(x + 30, 90, x + 17, 30, K0, 9), c.ln(x + 31, 90, x + 18, 31, PL[2], 6)) for x in (4, 58)]; r(0, 84, 104, 8, K0); r(1, 85, 102, 6, PL[2]); r(1, 85, 102, 1, PL[4])
    r(24, 18, 56, 34, K0); r(25, 19, 54, 32, '#7a5a48'); [(r(25 + i * 6, 19, 5, 32, '#b8906a'), r(25 + i * 6, 19, 5, 4, '#e4c498'), r(25 + i * 6, 44, 5, 7, '#7a5a48')) for i in range(9)]; [(r(x, 10, 8, 50, K0), r(x + 1, 11, 6, 48, MT[2]), r(x + 1, 11, 2, 48, MT[4])) for x in (17, 79)]
    c.ds(91, 35, 6, K0); c.ds(91, 35, 4.4, BZ[2]); c.ln(91, 35, 97, 14, K0, 6); c.ln(92, 35, 98, 14, MT[3], 3); r(92, 4, 12, 13, K0); r(93, 5, 10, 11, WN[2]); r(93, 5, 10, 3, WN[4]); r(50, 0, 4, 19, K0); r(51, 0, 2, 18, '#b8906a'); return c
def gears(k, N_=6):
    """무대 밑의 회전 장치. 맞물린 톱니바퀴 셋의 윗부분만 보인다. 이 하나만큼을 N_ 장에 나누어 돈다"""
    def f():
        W, HH = 396, 112; c = D(W, HH); Y, X = np.mgrid[:HH, :W]; m = 7.2; r = c.r; tau = 2 * np.pi
        for y in (34, 84): r(0, y, W, 8, K0); r(0, y + 1, W, 6, MT[0]); r(0, y + 1, W, 1, MT[1])
        def wheel(cx, cy, n, turn, col, off):
            """turn: 도는 방향, off: 이가 놓인 자리(이 하나를 1로)"""
            R0 = n * m / 2; a = np.arctan2(Y - cy, X - cx) + (k / N_ * turn + off) * tau / n; d = np.hypot(X - cx, Y - cy); q = np.abs((a * n / tau) % 1 - .5) * 2; edge = np.clip((q - .34) / .28, 0, 1) * 9 + R0 - 4.5; lit = ((X - cx) * -.4 + (Y - cy) * -.9) / np.maximum(d, 1)
            c.mask(d < edge + 2, K0); c.mask(d < edge, col[1]); c.mask((d < edge) & (d > R0 - 9) & (lit > .55), col[2]); c.mask((d < edge) & (d > edge - 2) & (lit > .2), col[3]); c.mask((d < R0 - 11) & (d > R0 - 13), K0); c.mask(d < R0 - 13, col[0])
            s = 5; t = np.abs((a * s / tau) % 1 - .5) * d / s * tau; c.mask((d < R0 - 12) & (t < 6.4), K0); c.mask((d < R0 - 12) & (t < 4.8), col[1]); c.mask((d < R0 - 12) & (t < 4.8) & (lit > .5), col[2])
            c.mask(d < R0 * .26 + 2, K0); c.mask(d < R0 * .26, col[2]); c.mask(d < R0 * .26 - 4, col[0]); c.mask(d < 4, K0); c.mask(d < 2.6, col[3])
        A = ['#33243a', '#6a4a44', '#94694e', '#d3a068']; B = [MT[0], MT[1], MT[2], MT[3]]; x, y, n, off, turn = 102, 122, 26, 0., 1; wheel(x, y, n, turn, A, off)
        for th, n1, col in ((-.36, 14, B), (.72, 18, A)):                                    # 맞닿는 자리에서 한쪽의 이가 다른 쪽의 골에 들어간다
            L = (n + n1) * m / 2 + 1; off = .5 - (th * n / tau + off) - (th + np.pi) * n1 / tau; x += L * np.cos(th); y += L * np.sin(th); n = n1; turn = -turn; wheel(x, y, n, turn, col, off)
        return c
    return f
def ropes():
    """매단 구름의 밧줄을 높은 천장까지 잇는다"""
    c = D(136, 196); [rope(c, x, 0, 196) for x in (16, 118)]; return c
def warn():
    """발밑을 조심하라는 표지"""
    c = D(66, 62); r = c.r; r(8, 34, 5, 28, K0); r(9, 34, 3, 27, MT[2]); r(53, 34, 5, 28, K0); r(54, 34, 3, 27, MT[2]); r(0, 0, 66, 38, K0); r(1, 1, 64, 36, '#e8b43c'); r(1, 1, 64, 1, '#ffe08a'); [r(i, y, 1, 5, '#2a2036') for y in (3, 30) for i in range(2, 64) if ((i + (y > 9) * 3) // 6) % 2]; c.tx('발밑 조심', 33, 12, '#2a1a20', SML); return c
def callboard():
    """출연자 게시판. 오늘 칸에는 휴관이라고만 적혀 있다"""
    c = D(98, 74); r = c.r; r(0, 0, 98, 74, K0); r(1, 1, 96, 72, PL[3]); r(1, 1, 96, 1, PL[5]); r(5, 5, 88, 64, K0); r(6, 6, 86, 62, '#6e4a3a'); r(11, 10, 40, 52, '#f0e4d0'); r(11, 10, 40, 8, '#a83440'); [r(15, 23 + i * 6, 30 - i % 3 * 7, 1, '#8a7a90') for i in range(3)]; c.tx('휴관', 31, 42, '#a83440', SML); r(18, 57, 26, 1, '#a83440'); r(57, 12, 30, 22, '#ebe3c8'); [r(61, 17 + i * 5, 22 - i % 2 * 6, 1, '#8a7a90') for i in range(3)]; r(62, 40, 24, 22, '#b9d0c4'); [r(65, 45 + i * 5, 17 - i % 2 * 5, 1, '#5a7a6a') for i in range(3)]; [(r(x, y, 3, 3, K0), r(x, y, 2, 2, '#e8b43c')) for x, y in ((30, 9), (71, 11), (73, 39))]; return c

THINGS = dict(wgVan=vanity, wgRoom1=room(1), wgRoom2=room(2), wgRoom3=room(3), wgPost0=poster(0), wgPost1=poster(1), wgCall=callboard, wgDoor0=hallway(0, '분장실'), wgDoor1=hallway(1, '분장실'), wgDoor2=hallway(2, '무대 뒤'), wgDrop=drop, wgWalk0=walk(9, (60, 156)), wgWalk1=walk(9, (108,)), wgScaf=scaffold, wgRopes=ropes, wgWinch=winch, wgWarn=warn, wgSign=sign('무대', 1), **{f'wgGear{i}': gears(i) for i in range(6)})
def items(): return {k: f() for k, f in THINGS.items()}
if __name__ == '__main__':
    import sys; from PIL import Image; A = items(); S = [A[n] for n in (sys.argv[2:] or A)]; W = 960; x = y = h = 0; pos = []
    for c in S:
        if x + c.W > W: x = 0; y += h + 8; h = 0
        pos.append((x, y)); x += c.W + 8; h = max(h, c.H)
    o = D(W, y + h); o.r(0, 0, W, y + h, '#3d3558'); [o.put(c, *p) for c, p in zip(S, pos)]; Image.fromarray(o.a).resize((W * 2, (y + h) * 2), 0).save(sys.argv[1])
