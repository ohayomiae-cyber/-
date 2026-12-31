"""모루와 개조 화면: 작업 도면, 도면 위의 칸과 그림, 스테이지에서 줍는 부품(스테이지마다 네 개). 좌표는 도트(D)."""
import numpy as np
from pix import *
from hospital import D
from lobby import WD, KH
from metro import S_, Y_, R_, CR

ST = ['#1b232b', '#34424c', '#5f7480', '#93a8ae', '#dfeae6']; BR = ['#5a3a12', '#96661f', '#d29a35', '#f3cf6a', '#fff3b8']; CU = ['#4a2214', '#8a4526', '#c96f3c', '#f0a468', '#ffd9b0']; RB = ['#0e1214', '#20282c', '#3a454a', '#5d6a70', '#8a979c']; RD = ['#4a1a14', '#8e2f22', '#c9503a', '#ee8a66', '#ffc9ae']; LT = ['#2e1d14', '#5c3a26', '#8a5a38', '#b98352', '#dcb07c']

def ring(c, x, y, r, w, col, lit=None):
    """굵기 w 인 고리. lit = 왼쪽 위의 밝은 면"""
    Y, X = np.mgrid[:c.H, :c.W]; d = np.hypot(X - x, Y - y); m = (d <= r) & (d > r - w); c.a[m] = (*rgb(col), 255)
    if lit: c.a[m & (X + Y < x + y - r * .35)] = (*rgb(lit), 255)
def disc(c, x, y, r, col): Y, X = np.mgrid[:c.H, :c.W]; c.a[np.hypot(X - x, Y - y) <= r] = (*rgb(col), 255)
def poly(c, pts, col):
    Y, X = np.mgrid[:c.H, :c.W]; m = np.zeros(X.shape, bool); n = len(pts)
    for i in range(n):
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]
        if y0 != y1: m ^= ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0) + x0)
    c.a[m] = (*rgb(col), 255)
def path(c, pts, col, w=1, shut=False):
    q = pts + pts[:1] if shut else pts
    for a, b in zip(q, q[1:]): c.ln(*a, *b, col, w)
def arc(c, x, y, rx, ry, a0, a1, col, w=1):
    t = np.radians(np.linspace(a0, a1, int(abs(a1 - a0) / 5) + 2)); path(c, [(x + rx * np.cos(q), y + ry * np.sin(q)) for q in t], col, w)
def cut(c, m): c.a[m] = 0

# ───── 부품 ───── 20 x 20 도트. 바닥에 놓인 모습
def part(f):
    def g(): c = D(20, 20); f(c, c.r); return c.outline()
    return g
def coil(c, r):
    for i in range(4): y = 3 + i * 4; c.ln(5, y + 2, 14, y, ST[2], 2); r(5, y + 2, 2, 2, ST[1]); r(8, y + 1, 4, 1, ST[4]); r(13, y, 2, 2, ST[3])
    r(4, 17, 12, 2, ST[2]); r(4, 17, 12, 1, ST[4]); r(5, 1, 10, 2, ST[2]); r(5, 1, 10, 1, ST[4])
def bolt(c, r):
    r(2, 8, 5, 10, ST[2]); r(2, 8, 5, 1, ST[4]); r(2, 8, 2, 10, ST[3]); r(7, 10, 11, 6, ST[2]); r(7, 10, 11, 2, ST[3]); [r(x, 10, 1, 6, ST[1]) for x in range(12, 18, 2)]; r(8, 8, 4, 10, ST[3]); r(8, 8, 4, 1, ST[4]); r(8, 13, 4, 1, ST[1]); r(8, 17, 4, 1, ST[1]); r(7, 9, 1, 8, ST[0])
def grip(c, r): ring(c, 10, 12, 6.4, 2.6, CR[2], CR[3]); r(8, 1, 5, 6, ST[2]); r(8, 1, 2, 6, ST[3]); r(8, 5, 5, 1, ST[1])
def chain(c, r):
    for i, (x, y) in enumerate(((5, 15), (10, 11), (15, 7))): ring(c, x, y, 4.2, 1.9, ST[2 + i % 2], ST[4])
def caster(c, r):
    r(8, 1, 4, 4, ST[3]); r(8, 1, 4, 1, ST[4]); r(5, 5, 10, 3, ST[2]); r(5, 5, 10, 1, ST[4]); r(5, 8, 2, 6, ST[2]); r(13, 8, 2, 6, ST[1]); disc(c, 10, 13, 5.2, RB[1]); ring(c, 10, 13, 5.2, 1.6, RB[2], RB[3]); disc(c, 10, 13, 1.6, ST[4])
def clamp(c, r):
    r(3, 3, 3, 14, ST[2]); r(3, 3, 1, 14, ST[4]); r(3, 3, 11, 3, ST[2]); r(3, 3, 11, 1, ST[4]); r(3, 14, 9, 3, ST[1]); r(12, 6, 3, 4, ST[3]); r(10, 11, 7, 2, ST[2]); r(13, 9, 1, 5, ST[4]); r(11, 15, 6, 4, RD[2]); r(11, 15, 6, 1, RD[3])
def pull(c, r): r(1, 5, 4, 8, ST[2]); r(1, 5, 4, 1, ST[4]); r(15, 5, 4, 8, ST[2]); r(15, 5, 4, 1, ST[4]); r(2, 8, 2, 2, OUT); r(16, 8, 2, 2, OUT); r(3, 13, 3, 4, ST[2]); r(14, 13, 3, 4, ST[1]); r(3, 16, 14, 3, ST[3]); r(3, 16, 14, 1, ST[4])
def valve(c, r):
    ring(c, 10, 6, 6, 2.2, RD[2], RD[3]); c.ln(5, 6, 15, 6, RD[1], 2); c.ln(10, 2, 10, 10, RD[1], 2); r(9, 5, 3, 3, ST[4]); r(9, 11, 3, 3, ST[2]); r(5, 14, 11, 5, BR[1]); r(5, 14, 11, 1, BR[3]); r(3, 13, 3, 6, BR[2]); r(15, 13, 3, 6, BR[1]); r(3, 13, 3, 1, BR[4])
def pulley(c, r): disc(c, 10, 11, 8, ST[1]); ring(c, 10, 11, 8, 2, ST[2], ST[4]); ring(c, 10, 11, 5, 1.2, ST[2]); disc(c, 10, 11, 2, BR[2]); r(9, 10, 1, 1, BR[4]); r(8, 1, 5, 3, ST[2]); r(8, 1, 5, 1, ST[4])
def cargo(c, r):
    ring(c, 9, 3, 3.2, 1.5, ST[3], ST[4]); r(8, 6, 3, 5, ST[2]); r(8, 6, 1, 5, ST[4]); arc(c, 9, 12, 5, 5, -70, 175, ST[2], 3); arc(c, 9, 12, 5, 5, -60, 40, ST[3], 1); r(3, 9, 2, 3, ST[4])
def balls(c, r):
    for x, y, q in ((6, 15, 3.6), (14, 15, 3.6), (10, 9, 3.6)): disc(c, x, y, q + 1, OUT); disc(c, x, y, q, ST[2]); disc(c, x - 1, y - 1, 2, ST[3]); r(x - 2, y - 2, 2, 2, '#ffffff')
def clip(c, r):
    c.ln(3, 17, 11, 9, RB[2], 3); c.ln(3, 17, 11, 9, RB[4], 1); c.ln(3, 9, 11, 9, RB[2], 3); c.ln(3, 8, 11, 8, RB[4], 1); disc(c, 11, 10, 2.6, BR[2]); r(10, 9, 1, 1, BR[4]); c.ln(13, 9, 17, 4, ST[2], 3); c.ln(13, 11, 17, 15, ST[2], 3); c.ln(13, 9, 17, 4, ST[4], 1); r(16, 3, 3, 3, RD[2]); r(16, 14, 3, 3, RD[2])
def joint(c, r):
    r(2, 2, 8, 9, BR[1]); r(2, 2, 3, 9, BR[3]); r(5, 2, 3, 9, BR[2]); r(1, 1, 10, 3, BR[2]); r(1, 1, 10, 1, BR[4]); r(4, 10, 12, 8, BR[1]); r(4, 11, 12, 3, BR[2]); r(6, 11, 10, 1, BR[3]); r(15, 9, 3, 10, BR[2]); r(15, 9, 3, 1, BR[4]); r(17, 10, 1, 9, BR[0])
def cog(c, r):
    [disc(c, 8 + 6.4 * np.cos(a), 11 + 6.4 * np.sin(a), 1.7, ST[2]) for a in np.arange(8) * np.pi / 4]; disc(c, 8, 11, 5.8, ST[2]); ring(c, 8, 11, 5.8, 1.4, ST[3], ST[4]); disc(c, 8, 11, 2.2, OUT); c.ln(10, 9, 17, 3, '#8a7a34', 3); c.ln(10, 8, 17, 2, '#d8c458', 1); r(16, 1, 3, 3, ST[3])
def motor(c, r):
    r(2, 5, 12, 12, '#2f6b52'); r(2, 5, 12, 2, '#5f9a7a'); r(2, 15, 12, 2, '#1c4536'); [r(4, y, 8, 1, '#1c4536') for y in (9, 11, 13)]; r(14, 7, 2, 8, ST[2]); r(14, 7, 2, 1, ST[4]); r(16, 10, 3, 3, ST[3]); r(16, 10, 3, 1, ST[4]); r(4, 2, 5, 3, ST[1]); r(4, 2, 5, 1, ST[3]); r(3, 17, 3, 2, ST[1]); r(10, 17, 3, 2, ST[1])
def pin(c, r):
    r(8, 5, 4, 13, ST[2]); r(8, 5, 1, 13, ST[4]); r(9, 5, 1, 13, ST[3]); r(6, 3, 8, 3, ST[3]); r(6, 3, 8, 1, ST[4]); r(9, 17, 2, 2, ST[1]); ring(c, 14, 8, 4, 1.5, BR[2], BR[3])
def lampHook(c, r):
    arc(c, 7, 6, 4, 4, 160, 400, ST[3], 2); arc(c, 7, 6, 4, 4, 190, 270, ST[4], 1); c.ln(11, 8, 11, 12, ST[2], 2); r(6, 12, 10, 2, BR[1]); r(6, 12, 10, 1, BR[3]); r(7, 14, 8, 4, '#ffe19a'); r(7, 14, 1, 4, BR[1]); r(14, 14, 1, 4, BR[1]); r(6, 18, 10, 1, BR[1])
def fender(c, r): disc(c, 10, 11, 8, RB[1]); ring(c, 10, 11, 8, 2, RB[2], RB[3]); disc(c, 10, 11, 3.4, OUT); Y, X = np.mgrid[:20, :20]; cut(c, np.hypot(X - 10, Y - 11) < 2.4); [r(int(10 + 6 * np.cos(a)), int(11 + 6 * np.sin(a)), 1, 1, RB[4]) for a in np.arange(8) * np.pi / 4 + .3]
def shackle(c, r):
    arc(c, 10, 8, 6, 6, 180, 360, ST[2], 3); arc(c, 10, 8, 6, 6, 190, 280, ST[4], 1); r(3, 8, 3, 8, ST[2]); r(3, 8, 1, 8, ST[4]); r(15, 8, 3, 8, ST[1]); r(1, 14, 18, 3, ST[3]); r(1, 14, 18, 1, ST[4]); r(1, 13, 3, 5, ST[2])
def brass(c, r):
    r(2, 3, 5, 7, BR[2]); r(2, 3, 5, 1, BR[4]); r(13, 3, 5, 7, BR[2]); r(13, 3, 5, 1, BR[4]); r(6, 7, 8, 7, BR[2]); r(6, 7, 3, 7, BR[3]); r(12, 8, 2, 6, BR[1]); r(5, 14, 10, 4, BR[1]); r(5, 14, 10, 1, BR[3]); r(9, 9, 3, 3, OUT)
def shoe(c, r):
    [r(int(10 + 7.4 * np.cos(a)) - 1, int(16 + 11 * np.sin(a)) - 1, 4, 4, ST[2]) for a in np.linspace(np.pi, 2 * np.pi, 22)]; [r(int(10 + 7.4 * np.cos(a)) - 1, int(16 + 11 * np.sin(a)) - 1, 2, 2, ST[3 if a < 4.6 else 2]) for a in np.linspace(np.pi, 2 * np.pi, 22)]; r(2, 15, 5, 4, RB[1]); r(14, 15, 5, 4, RB[1]); r(2, 15, 5, 1, RB[4]); r(14, 15, 5, 1, RB[3]); r(8, 2, 5, 4, BR[2]); r(8, 2, 5, 1, BR[4]); r(10, 3, 1, 2, OUT)
def lock(c, r):
    r(8, 1, 4, 18, ST[2]); r(8, 1, 1, 18, ST[4]); r(4, 3, 12, 4, ST[2]); r(4, 3, 12, 1, ST[4]); r(4, 13, 12, 4, ST[1]); r(4, 13, 12, 1, ST[3]); r(6, 8, 8, 4, RD[2]); r(6, 8, 8, 1, RD[3]); r(12, 9, 7, 3, RD[2]); r(12, 9, 7, 1, RD[3]); r(18, 8, 1, 5, RD[1])
def lens(c, r): disc(c, 10, 10, 8.4, BR[1]); ring(c, 10, 10, 8.4, 2, BR[2], BR[4]); disc(c, 10, 10, 6, '#17626a'); disc(c, 9, 9, 4.4, '#2fa39a'); disc(c, 8, 8, 2.6, '#8fe6cf'); r(6, 6, 3, 2, '#ffffff'); r(13, 13, 2, 2, '#8fe6cf'); [r(x, y, 2, 2, BR[0]) for x, y in ((9, 1), (9, 17), (1, 9), (17, 9))]
def joiner(c, r):
    c.ln(2, 15, 18, 8, ST[1], 7); c.ln(2, 14, 18, 7, ST[2], 5); c.ln(2, 12, 18, 5, ST[4], 1); [(disc(c, x, y, 1.8, OUT), r(x - 1, y - 1, 1, 1, ST[1])) for x, y in ((5, 14), (10, 12), (15, 9))]; r(1, 14, 3, 5, ST[1])
PARTS = dict(shoe=shoe, lock=lock, lens=lens, joiner=joiner, spring=coil, bolt=bolt, grip=grip, chain=chain, caster=caster, clamp=clamp, pull=pull, valve=valve, pulley=pulley, cargo=cargo, balls=balls, clip=clip, joint=joint, cog=cog, motor=motor, pin=pin, lamp=lampHook, fender=fender, shackle=shackle, brass=brass)

# ───── 칸 ───── 38 x 38 도트의 쇠판과, 그 안의 26 x 26 그림
def plate(k):
    """k: 0 아직 이어지지 않음, 1 찍을 수 있음, 2 하나라도 찍음, 3 끝까지 찍음"""
    c = D(38, 38); r = c.r; a, b, d, e = [('#0e1b28', '#33495a', '#1a2c3a', '#22384a'), ('#1c262e', '#a3b8bd', '#36444e', '#5f7480'), ('#241a14', '#ffb84a', '#5a3018', '#b5562a'), ('#2a2010', '#fff3b8', '#80601d', '#dca233')][k]
    for y in range(38): q = max(0, 4 - y, y - 33); r(q, y, 38 - 2 * q, 1, OUT); 0 < y < 37 and r(max(1, q + (q > 0)), y, 36 - 2 * max(0, q + (q > 0) - 1), 1, e)
    for y in range(3, 35): q = max(3, 6 - (y - 3), 6 - (34 - y)); r(q, y, 38 - 2 * q, 1, a)
    r(5, 1, 28, 1, b); r(1, 5, 1, 28, b); r(5, 36, 28, 1, d); r(36, 5, 1, 28, d)
    if k: [r(x, y, 2, 2, b) for x in (4, 32) for y in (4, 32)]
    return c
def pick():
    """고른 칸을 감싸는 네 귀"""
    c = D(46, 46)
    for x, y, sx, sy in ((0, 0, 1, 1), (45, 0, -1, 1), (0, 45, 1, -1), (45, 45, -1, -1)):
        for i in range(12): [c.r(x + sx * i, y + sy * j, 1, 1, OUT if j in (0, 3) else '#ffe9c2') for j in range(4)]; [c.r(x + sx * j, y + sy * i, 1, 1, OUT if j in (0, 3) else '#ffe9c2') for j in range(4) if i > 2]
        [c.r(x + sx * i, y + sy * j, 1, 1, '#ffe9c2') for i in (1, 2) for j in (1, 2, 3)]
        for q in range(4): c.r(x + sx * 12, y + sy * q, 1, 1, OUT); c.r(x + sx * q, y + sy * 12, 1, 1, OUT)
    return c
def icon(f):
    def g(): c = D(26, 26); f(c, c.r); return c.outline()
    return g
def i_power(c, r):
    ring(c, 13, 5, 3.6, 1.8, ST[3], ST[4]); poly(c, [(9, 8), (17, 8), (22, 23), (4, 23)], ST[2]); poly(c, [(9, 8), (12, 8), (9, 23), (4, 23)], ST[3]); r(9, 8, 8, 1, ST[4]); r(4, 21, 18, 2, ST[1]); r(11, 13, 5, 5, ST[1]); r(12, 14, 3, 3, BR[2])
def i_pace(c, r):
    r(2, 8, 2, 11, ST[3]); r(2, 8, 2, 1, ST[4]); r(22, 8, 2, 11, ST[2])
    for i in range(5): x = 4 + i * 4; c.ln(x, 18, x + 2, 7, ST[2], 2); c.ln(x + 2, 7, x + 4, 18, ST[1], 1); r(x + 1, 9, 1, 5, ST[4])
def i_reach(c, r):
    ring(c, 6, 19, 5, 2.2, ST[2], ST[4]); ring(c, 13, 13, 5, 2.2, ST[3], ST[4]); ring(c, 20, 7, 5, 2.2, ST[2], ST[4])
def i_last(c, r):
    arc(c, 13, 10, 6, 7, 180, 360, ST[3], 3); r(6, 10, 3, 4, ST[3]); r(17, 10, 3, 4, ST[2]); r(3, 13, 20, 11, BR[2]); r(3, 13, 20, 2, BR[3]); r(3, 22, 20, 2, BR[1]); r(3, 13, 20, 1, BR[4]); [(disc(c, x, 18, 2.4, BR[0]), r(x - 1, 17, 3, 1, ST[4])) for x in (8, 18)]
def i_hp(c, r):
    r(3, 3, 20, 20, '#4a5b7c'); r(3, 3, 20, 1, '#93a9c0'); r(3, 22, 20, 1, '#1d2338')
    Y, X = np.mgrid[:26, :26]; q = (X >= 3) & (X < 23) & (Y >= 4) & (Y < 22); c.a[q & ((X + Y) % 7 == 0)] = (*rgb('#33405c'), 255); c.a[q & ((X - Y) % 7 == 0)] = (*rgb('#33405c'), 255); c.a[q & ((X + Y) % 7 == 3) & ((X - Y) % 7 == 3)] = (*rgb('#c9d6e6'), 255); r(3, 3, 2, 20, '#8a5a38'); r(3, 3, 1, 20, '#b98352')
def i_guard(c, r):
    poly(c, [(4, 3), (22, 3), (22, 14), (13, 24), (4, 14)], ST[2]); poly(c, [(4, 3), (13, 3), (13, 24), (4, 14)], ST[3]); r(4, 3, 18, 1, ST[4]); r(4, 3, 1, 11, ST[4]); [disc(c, x, y, 1.3, ST[1]) for x, y in ((7, 6), (18, 6), (7, 13), (18, 13))]; r(12, 5, 2, 15, ST[1])
def i_mend(c, r):
    r(4, 3, 18, 3, CU[1]); r(4, 3, 18, 1, CU[3]); r(4, 20, 18, 3, CU[1]); r(4, 20, 18, 1, CU[3]); [(r(6, y, 14, 2, CU[2]), r(6, y, 14, 1, CU[3])) for y in range(6, 20, 3)]; [r(6, y + 2, 14, 1, CU[0]) for y in range(6, 18, 3)]; path(c, [(15, 7), (11, 13), (15, 13), (11, 19)], OUT, 4); path(c, [(15, 7), (11, 13), (15, 13), (11, 19)], '#a3f3ea', 2)
def i_calm(c, r):
    r(2, 8, 22, 3, LT[1]); r(2, 8, 22, 1, LT[3]); r(2, 17, 22, 3, LT[1]); r(2, 17, 22, 1, LT[3]); poly(c, [(8, 2), (18, 2), (21, 8), (21, 17), (17, 24), (9, 24), (5, 17), (5, 8)], RB[2]); poly(c, [(8, 2), (12, 2), (9, 8), (9, 17), (12, 24), (9, 24), (5, 17), (5, 8)], RB[3]); r(9, 2, 9, 1, RB[4]); r(10, 8, 6, 1, RB[4]); r(10, 13, 6, 1, RB[1]); r(10, 18, 6, 1, RB[1])
# 둘째 도면
def i_plumb(c, r):
    poly(c, [(6, 6), (21, 6), (24, 14), (3, 14)], RB[4]); poly(c, [(3, 14), (24, 14), (22, 23), (5, 23)], RB[2]); r(6, 6, 15, 1, '#b9c4c8'); r(3, 14, 21, 1, RB[3]); poly(c, [(9, 8), (18, 8), (19, 12), (8, 12)], RB[3]); r(9, 8, 9, 1, RB[1]); r(5, 22, 17, 1, RB[1]); r(8, 17, 5, 2, RB[1]); r(15, 17, 4, 2, RB[1]); r(6, 7, 1, 5, '#b9c4c8')
def i_air(c, r):
    r(10, 1, 7, 7, LT[2]); r(10, 1, 2, 7, LT[3]); r(10, 3, 7, 1, LT[1]); path(c, [(9, 8), (17, 8), (20, 13), (18, 21), (13, 23), (8, 21), (6, 13)], ST[2], 3, True); path(c, [(9, 8), (6, 13), (8, 21)], ST[4], 1); path(c, [(19, 13), (18, 20)], BR[2], 3); path(c, [(20, 13), (19, 20)], BR[3], 1); r(17, 11, 3, 2, ST[1])
def i_gnaw(c, r):
    Y, X = np.mgrid[:26, :26]; d = np.hypot(X - 12.5, Y - 12.5); t = np.degrees(np.arctan2(Y - 12.5, X - 12.5)) % 45; c.a[d <= 11.4 - t * .1] = (*rgb(ST[2]), 255); c.a[(d <= 11.4 - t * .1) & (X + Y < 22)] = (*rgb(ST[3]), 255); disc(c, 12.5, 12.5, 6, ST[1]); ring(c, 12.5, 12.5, 6, 1.2, ST[0]); disc(c, 12.5, 12.5, 2.4, BR[2]); r(11, 11, 2, 1, BR[4]); c.a[(d <= 11.4 - t * .1) & (d > 10.2 - t * .1)] = (*rgb(ST[4]), 255)
def i_rewind(c, r):
    t = np.linspace(0, 6 * np.pi, 150); q = 10.6 - t * .47; P = [(12.5 + v * np.cos(k), 12.5 + v * np.sin(k)) for k, v in zip(t, q)]; path(c, P, ST[1], 3); path(c, P, ST[3], 1); path(c, P[40:60], ST[4], 1); path(c, P[90:105], ST[4], 1); r(20, 12, 5, 4, BR[2]); r(20, 12, 5, 1, BR[4]); disc(c, 12.5, 12.5, 2, BR[2])
def i_quilt(c, r):
    r(7, 2, 17, 17, '#5c3a26'); r(7, 2, 17, 1, '#b98352'); r(23, 2, 1, 17, '#2e1d14'); r(2, 7, 17, 17, '#6b3a34'); r(2, 7, 17, 1, '#c98a74'); r(2, 7, 1, 17, '#a5604e'); r(2, 23, 17, 1, '#32181a')
    Y, X = np.mgrid[:26, :26]; q = (X >= 3) & (X < 18) & (Y >= 8) & (Y < 23); c.a[q & ((X + Y) % 6 == 0)] = (*rgb('#4c2626'), 255); c.a[q & ((X - Y) % 6 == 0)] = (*rgb('#4c2626'), 255); c.a[q & ((X + Y) % 6 == 3) & ((X - Y) % 6 == 3)] = (*rgb('#e6b79c'), 255); r(19, 7, 1, 17, OUT); r(7, 6, 13, 1, OUT)
def i_brace(c, r):
    r(1, 9, 24, 8, RD[1]); r(1, 9, 24, 1, RD[3]); r(1, 16, 24, 1, RD[0]); [r(x, 12, 1, 2, RD[0]) for x in (2, 5, 21, 23)]; path(c, [(8, 6), (18, 6), (18, 19), (8, 19)], ST[3], 3, True); path(c, [(7, 5), (18, 5)], ST[4], 1); path(c, [(7, 5), (7, 19)], ST[4], 1); r(11, 12, 10, 2, ST[4]); r(11, 14, 10, 1, ST[1])
def i_pouch(c, r):
    poly(c, [(8, 7), (18, 7), (23, 14), (22, 22), (18, 25), (8, 25), (4, 22), (3, 14)], LT[1]); poly(c, [(8, 7), (13, 7), (9, 14), (9, 24), (5, 22), (4, 14)], LT[2]); poly(c, [(5, 2), (10, 4), (13, 2), (16, 4), (21, 2), (18, 7), (8, 7)], LT[2]); r(8, 6, 10, 2, BR[2]); r(8, 6, 10, 1, BR[4]); disc(c, 13, 16, 4.6, '#c63628'); disc(c, 13, 17, 3.3, '#ff7e36'); disc(c, 13, 17, 1.8, '#ffe19a'); r(5, 4, 2, 1, LT[4])
def i_plate(c, r):
    Y, X = np.mgrid[:26, :26]; m = (np.hypot((X - 12.5) / 11.5, (Y - 17) / 14) <= 1) & (Y < 17); c.a[m] = (*rgb(ST[2]), 255); c.a[m & (X + Y * .6 < 15)] = (*rgb(ST[3]), 255); arc(c, 12.5, 17, 10.5, 13, 185, 300, ST[4], 1); r(1, 16, 23, 4, ST[2]); r(1, 16, 23, 1, ST[4]); r(1, 19, 23, 1, ST[1]); r(3, 20, 19, 4, ST[1]); r(3, 20, 19, 1, ST[3]); [disc(c, x, 17.5, 1.3, BR[3]) for x in (4, 20)]; arc(c, 12.5, 17, 6, 8, 190, 350, ST[1], 1)
# 셋째 도면
def i_temper(c, r):
    r(1, 16, 24, 8, '#1d4f66'); r(1, 16, 24, 1, '#7fd0e6'); r(1, 18, 24, 1, '#2f7a94'); r(3, 21, 8, 1, '#2f7a94'); r(15, 22, 7, 1, '#2f7a94'); ring(c, 13, 8, 7, 3, '#f2622a', '#ffce70'); ring(c, 13, 8, 5.2, 1, '#c63628'); ring(c, 13, 17, 5.4, 2.6, '#8e2f22', '#c9503a'); [r(x, y, 2, 2, '#bfe6ee') for x, y in ((3, 11), (21, 12), (5, 7), (22, 6))]
def i_third(c, r):
    Y, X = np.mgrid[:26, :26]; u = (X - Y) / 1.4142; v = (X + Y - 25) / 1.4142; q = np.hypot(np.maximum(np.abs(u) - 8.4, 0), v); m = q <= 5; c.a[m] = (*rgb(ST[2]), 255); c.a[m & (v < -1.6)] = (*rgb(ST[3]), 255); c.a[m & (v > 3)] = (*rgb(ST[1]), 255); c.a[(q <= 5) & (q > 4) & (v < -2)] = (*rgb(ST[4]), 255); c.a[(np.abs(u) < 4.6) & (np.abs(v) < 1.7)] = (*rgb(OUT), 255); [(disc(c, 12.5 + d * 6, 12.5 - d * 6, 1.9, BR[2]), r(int(11.5 + d * 6), int(11.5 - d * 6), 1, 1, BR[4])) for d in (-1, 1)]
def i_oil(c, r):
    poly(c, [(4, 12), (16, 12), (18, 24), (2, 24)], CU[1]); poly(c, [(4, 12), (9, 12), (8, 24), (2, 24)], CU[2]); r(2, 23, 16, 1, CU[0]); r(4, 11, 12, 2, CU[3]); r(8, 7, 4, 4, CU[1]); r(8, 7, 2, 4, CU[3]); path(c, [(11, 8), (17, 3), (22, 5)], CU[2], 2); r(21, 5, 2, 2, CU[3]); poly(c, [(22, 10), (25, 15), (22, 18), (19, 15)], BR[2]); r(21, 13, 1, 3, BR[4]); r(6, 16, 7, 4, BR[1]); r(6, 16, 7, 1, BR[3])
def i_pin(c, r):
    poly(c, [(16, 3), (23, 10), (19, 14), (12, 7)], ST[2]); poly(c, [(16, 3), (19, 6), (15, 10), (12, 7)], ST[3]); path(c, [(13, 12), (8, 17)], ST[2], 5); path(c, [(12, 11), (7, 16)], ST[4], 1); path(c, [(8, 17), (4, 21)], BR[2], 3); path(c, [(7, 17), (3, 21)], BR[4], 1); [r(x, y, 2, 2, '#ffce70') for x, y in ((1, 16), (9, 23), (1, 24))]; r(16, 3, 2, 1, ST[4])
def i_felt(c, r):
    r(3, 3, 20, 20, '#8b98a0'); r(3, 3, 20, 1, '#eef4f2'); r(3, 22, 20, 1, '#3a454a'); Y, X = np.mgrid[:26, :26]; q = (X >= 4) & (X < 22) & (Y >= 4) & (Y < 22); c.a[q & ((X + Y * 2) % 11 < 3)] = (*rgb('#c9d6d8'), 255); [r(3, y, 20, 1, '#5d6a70') for y in (9, 16)]; r(3, 3, 1, 20, '#dfeae6'); poly(c, [(13, 23), (23, 13), (23, 23)], '#c96f3c'); path(c, [(13, 22), (22, 13)], '#ffd9b0', 1)
def i_shin(c, r):
    poly(c, [(7, 2), (19, 2), (21, 9), (17, 24), (9, 24), (5, 9)], ST[2]); poly(c, [(7, 2), (13, 2), (13, 24), (9, 24), (5, 9)], ST[3]); r(12, 3, 2, 20, ST[4]); r(7, 2, 12, 1, ST[4]); r(3, 9, 20, 3, LT[2]); r(3, 9, 20, 1, LT[4]); r(5, 18, 16, 3, LT[2]); r(5, 18, 16, 1, LT[4]); r(16, 9, 3, 3, BR[3]); r(15, 18, 3, 3, BR[3])
def i_vein(c, r):
    r(2, 4, 14, 3, LT[2]); r(2, 4, 14, 1, LT[4]); r(2, 20, 14, 3, LT[2]); r(2, 20, 14, 1, LT[4]); [(r(4, y, 10, 2, '#b9c8d0'), r(4, y, 10, 1, '#f4faf8')) for y in range(7, 20, 3)]; [r(4, y + 2, 10, 1, '#5f7480') for y in range(7, 19, 3)]; path(c, [(23, 2), (19, 23)], ST[4], 2); r(22, 3, 1, 3, OUT); path(c, [(13, 18), (17, 21), (20, 14), (22, 5)], '#a3f3ea', 1)
def i_sole(c, r):
    poly(c, [(8, 1), (15, 1), (19, 6), (18, 13), (17, 18), (17, 25), (8, 25), (7, 17), (5, 11), (5, 5)], RB[2]); poly(c, [(8, 1), (12, 1), (8, 6), (8, 12), (10, 18), (10, 25), (8, 25), (7, 17), (5, 11), (5, 5)], RB[3]); [r(8, y, 8, 2, CU[2]) for y in (5, 9)]; [r(8, y, 8, 1, CU[3]) for y in (5, 9)]; r(9, 13, 7, 1, RB[1]); [(r(10, y, 6, 2, CU[2]), r(10, y, 6, 1, CU[3])) for y in (17, 21)]; r(8, 1, 6, 1, RB[4])
ICONS = dict(power=i_power, pace=i_pace, reach=i_reach, last=i_last, hp=i_hp, guard=i_guard, mend=i_mend, calm=i_calm, plumb=i_plumb, air=i_air, gnaw=i_gnaw, rewind=i_rewind, quilt=i_quilt, brace=i_brace, pouch=i_pouch, plate=i_plate, temper=i_temper, third=i_third, oil=i_oil, pin=i_pin, felt=i_felt, shin=i_shin, vein=i_vein, sole=i_sole)
TOOL = ('power', 'pace', 'reach', 'last', 'plumb', 'air', 'gnaw', 'rewind', 'temper', 'third', 'oil', 'pin')

# ───── 도면 ───── 작업대 위에 펴 놓은 청사진. 왼쪽은 케우스를 쥐는 손잡이, 오른쪽은 작업복
W, H = 520, 170; PB = ['#132338', '#1a2f4a', '#223c5c', '#3a5a7e', '#7fa8c4', '#cfe4ee']
def sheet():
    c = D(W, H); r = c.r; r(0, 0, W, H, WD[1])
    for i, y in enumerate((0, 42, 85, 128)): r(0, y, W, 42, WD[2] if i % 2 else '#4b2f25'); r(0, y, W, 1, WD[3]); r(0, y + 41, W, 1, WD[0]); [r((i * 173 + j * 91) % W, y + 9 + j * 8, 40 + j * 12, 1, WD[1]) for j in range(4)]
    r(8, 7, W - 14, H - 10, '#150e0e'); r(6, 5, W - 12, H - 10, PB[1]); r(6, 5, W - 12, 1, PB[3]); r(6, H - 6, W - 12, 1, PB[0])
    [r(x, 6, 1, H - 12, PB[2]) for x in range(16, W - 8, 10)]; [r(7, y, W - 14, 1, PB[2]) for y in range(15, H - 8, 10)]
    r(W // 2, 6, 1, H - 12, PB[0]); r(W // 2 + 1, 6, 1, H - 12, PB[3])
    for x, y in ((10, 9), (W - 14, 9), (10, H - 14), (W - 14, H - 14)): disc(c, x + 2, y + 2, 3.2, OUT); disc(c, x + 2, y + 2, 2.4, BR[2]); r(x + 1, y + 1, 1, 1, BR[4])
    tool(c); suit(c); return c
def tool(c):
    """세워 놓은 손잡이. 위의 물림쇠에서 케우스의 꼬리가 나온다"""
    L = PB[4]; X = 62; path(c, [(X - 9, 72), (X + 9, 72), (X + 8, 128), (X - 8, 128)], L, 1, True); [c.r(X - 8, y, 17, 1, PB[3]) for y in range(80, 126, 7)]
    path(c, [(X - 13, 52), (X + 13, 52), (X + 13, 66), (X + 9, 72), (X - 9, 72), (X - 13, 66)], L, 1, True); c.r(X - 13, 59, 27, 1, PB[3]); ring(c, X, 59, 3, 1, L); path(c, [(X - 6, 128), (X + 6, 128), (X + 6, 134), (X - 6, 134)], L, 1, True)
    for i in range(12): q = i / 11 * np.pi * 1.25; ring(c, round(X + 13 - 13 * np.cos(q) + 6 * i / 11), round(46 - 22 * np.sin(q * .8)), 3.2, 1, L if i % 2 else PB[3])
    c.r(X - 24, 52, 7, 1, PB[3]); c.r(X - 24, 134, 7, 1, PB[3]); c.r(X - 21, 52, 1, 83, PB[3]); [c.r(X - 23 + j, y, 1, 1, PB[4]) for y in (53, 133) for j in (1, 3)]
def suit(c):
    """앞에서 본 작업복 한 벌"""
    L = PB[4]; X = 318; path(c, [(X - 8, 34), (X - 20, 39), (X - 33, 76), (X - 24, 81), (X - 17, 62), (X - 18, 94), (X + 18, 94), (X + 17, 62), (X + 24, 81), (X + 33, 76), (X + 20, 39), (X + 8, 34)], L, 1); path(c, [(X - 8, 34), (X, 41), (X + 8, 34)], L); c.ln(X, 41, X, 94, PB[3]); [c.r(X + 3, y, 2, 2, L) for y in (50, 62, 74)]
    c.r(X - 18, 86, 37, 1, PB[3]); c.r(X - 18, 90, 37, 1, PB[3]); path(c, [(X - 17, 94), (X - 19, 148), (X - 4, 148), (X, 104), (X + 4, 148), (X + 19, 148), (X + 17, 94)], L); c.ln(X - 31, 71, X - 22, 76, PB[3]); c.ln(X + 31, 71, X + 22, 76, PB[3])
HOT = '#ffb84a'; HT = '#f2622a'
def over(k):
    """찍은 칸이 도면에 덧그려진 자국. 손잡이는 (30, 20)부터, 작업복은 (280, 28)부터 86 x 130"""
    def g():
        big = D(W, H); X, Z = 62, 318; r = big.r
        if k == 'power': path(big, [(X - 10, 135), (X + 10, 135), (X + 13, 149), (X - 13, 149)], HOT, 1, True); [big.ln(X - 9 + i * 5, 148, X - 5 + i * 5, 136, HT) for i in range(4)]
        if k == 'pace': [big.ln(X + 14 + (i % 2) * 7, 74 + i * 6, X + 14 + ((i + 1) % 2) * 7, 80 + i * 6, HOT, 2) for i in range(8)]; r(X + 12, 72, 12, 2, HT); r(X + 12, 123, 12, 2, HT)
        if k == 'reach': [ring(big, X, 48 - i * 7, 5, 1.6, HOT) for i in range(3)]
        if k == 'last': path(big, [(X - 17, 50), (X + 17, 50), (X + 17, 57), (X - 17, 57)], HOT, 1, True); path(big, [(X - 17, 62), (X + 17, 62), (X + 17, 69), (X - 17, 69)], HOT, 1, True); [r(x, y, 3, 3, HT) for x in (X - 14, X + 12) for y in (52, 64)]
        if k == 'hp': [big.ln(Z - 15 + i * 8, 82, Z - 7 + i * 8, 66, HOT) for i in range(3)]; [big.ln(Z - 15 + i * 8, 66, Z - 7 + i * 8, 82, HT) for i in range(3)]
        if k == 'guard': path(big, [(Z - 14, 44), (Z - 3, 47), (Z - 3, 62), (Z - 14, 62)], HOT, 1, True); path(big, [(Z + 14, 44), (Z + 7, 47), (Z + 7, 62), (Z + 14, 62)], HOT, 1, True); [r(x, y, 2, 2, HT) for x in (Z - 12, Z - 6, Z + 9, Z + 12) for y in (49, 58)]
        if k == 'mend': path(big, [(Z - 21, 42), (Z - 31, 73)], HOT); path(big, [(Z + 21, 42), (Z + 31, 73)], HOT); path(big, [(Z - 1, 43), (Z - 1, 93)], HOT); [r(Z - 3, y, 5, 1, HT) for y in range(46, 92, 5)]; [(r(int(Z - 23 - i * 3), 47 + i * 8, 4, 1, HT), r(int(Z + 20 + i * 3), 47 + i * 8, 4, 1, HT)) for i in range(4)]
        if k == 'calm': [(path(big, [(x - 6, 114), (x + 6, 114), (x + 7, 128), (x, 132), (x - 7, 128)], HOT, 1, True), r(x - 5, 120, 11, 1, HT), r(x - 5, 125, 11, 1, HT)) for x in (Z - 11, Z + 11)]
        tail = [(round(X + 13 - 13 * np.cos(i / 11 * np.pi * 1.25) + 6 * i / 11), round(46 - 22 * np.sin(i / 11 * np.pi))) for i in range(12)]
        if k == 'plumb': path(big, [(X - 4, 75), (X + 4, 75), (X + 4, 125), (X - 4, 125)], HOT, 1, True); [big.ln(X - 3, y + 6, X + 3, y, HT) for y in range(76, 119, 6)]
        if k == 'air': r(X + 8, 131, 6, 1, HT); path(big, [(X + 15, 128), (X + 21, 128), (X + 24, 133), (X + 22, 142), (X + 18, 144), (X + 14, 141), (X + 13, 132)], HOT, 1, True); r(X + 21, 133, 3, 6, HT)
        if k == 'gnaw': x, y = tail[-1]; path(big, [(x - 5, y + 1), (x - 7, y + 12), (x - 3, y + 8)], HOT); path(big, [(x + 5, y + 1), (x + 8, y + 12), (x + 3, y + 8)], HOT); [r(x + d, y + 6 + i * 3, 2, 2, HT) for i in range(2) for d in (-4 - i, 3 + i)]
        if k == 'rewind': [big.ln(X - 25 + (i % 2) * 7, 74 + i * 6, X - 25 + ((i + 1) % 2) * 7, 80 + i * 6, HOT, 2) for i in range(8)]; r(X - 27, 72, 12, 2, HT); r(X - 27, 123, 12, 2, HT)
        if k == 'temper': [disc(big, x, y, 1.6, HT if i % 2 else HOT) for i, (x, y) in enumerate(tail)]
        if k == 'third': x, y = tail[-1]; [(path(big, [(x - 3, y + 5 + i * 13), (x + 3, y + 5 + i * 13), (x + 4, y + 8 + i * 13), (x + 4, y + 13 + i * 13), (x + 3, y + 16 + i * 13), (x - 3, y + 16 + i * 13), (x - 4, y + 13 + i * 13), (x - 4, y + 8 + i * 13)], HOT, 1, True), r(x, y + 8 + i * 13, 1, 6, HT)) for i in range(2)]
        if k == 'oil': disc(big, X, 59, 2, HOT); [(r(X + d - 1, y, 2, 3, HT), r(X + d, y - 1, 1, 1, HT)) for d, y in ((-7, 60), (7, 60), (-10, 55), (10, 55))]
        if k == 'pin': path(big, [(X - 31, 56), (X - 22, 56), (X - 22, 63), (X - 31, 63)], HOT, 1, True); r(X - 21, 59, 6, 2, HT); [r(X - 29 + i * 3, 58, 1, 4, HT) for i in range(2)]
        if k == 'quilt': [(big.ln(x + i * 5, 111, x + 5 + i * 5, 99, HOT), big.ln(x + i * 5, 99, x + 5 + i * 5, 111, HT)) for x in (Z - 17, Z + 6) for i in range(2)]
        if k == 'brace': r(Z - 18, 84, 37, 1, HOT); r(Z - 18, 91, 37, 1, HOT); path(big, [(Z - 5, 82), (Z + 5, 82), (Z + 5, 93), (Z - 5, 93)], HT, 2, True); r(Z - 2, 87, 7, 2, HOT)
        if k == 'pouch': path(big, [(Z + 11, 94), (Z + 23, 94), (Z + 24, 106), (Z + 10, 106)], HOT, 1, True); r(Z + 11, 98, 13, 1, HOT); disc(big, Z + 17, 102, 2, HT)
        if k == 'plate': [(arc(big, x, 48, 9, 12, 180 + a, 330 + a, HOT, 2), arc(big, x, 49, 5, 7, 185 + a, 325 + a, HT)) for x, a in ((Z - 21, 0), (Z + 21, 30))]
        if k == 'felt': path(big, [(Z - 9, 32), (Z - 3, 30), (Z, 37), (Z + 3, 30), (Z + 9, 32)], HOT, 2); [path(big, [(Z + d * 32, 73), (Z + d * 23, 78)], HOT, 2) for d in (-1, 1)]; [path(big, [(Z + d * 30, 68), (Z + d * 21, 73)], HT) for d in (-1, 1)]
        if k == 'shin': [(path(big, [(x - 5, 133), (x + 5, 133), (x + 4, 146), (x - 4, 146)], HOT, 1, True), r(x, 134, 1, 12, HOT), r(x - 6, 136, 13, 1, HT), r(x - 5, 142, 11, 1, HT)) for x in (Z - 12, Z + 12)]
        if k == 'vein': [(path(big, [(Z + d * 19, 97), (Z + d * 21, 147)], HOT), [r(Z + d * 20 - 2, y, 5, 1, HT) for y in range(100, 146, 6)]) for d in (-1, 1)]
        if k == 'sole': [(path(big, [(x - 9, 150), (x + 9, 150), (x + 10, 155), (x - 10, 155)], HOT, 1, True), [r(x - 7 + i * 4, 152, 2, 2, HT) for i in range(4)]) for x in (Z - 12, Z + 12)]
        x, y = (30, 20) if k in TOOL else (280, 28); c = D(86, 134); c.a = big.a[y:y + 134, x:x + 86].copy(); return c
    return g

# ───── 대기실의 모루 ─────
def anvil():
    """통나무 받침 위의 모루. 망치가 얹혀 있다"""
    c = D(62, 58); r = c.r; r(14, 34, 34, 22, WD[2]); r(14, 34, 4, 22, WD[4]); r(42, 34, 6, 22, WD[1]); r(14, 34, 34, 2, WD[5]); [r(x, 38, 1, 17, WD[1]) for x in (22, 29, 37)]; r(14, 41, 34, 3, S_[2]); r(14, 41, 34, 1, S_[4]); r(14, 51, 34, 3, S_[2]); r(14, 51, 34, 1, S_[4]); [r(x, 42, 2, 1, S_[5]) for x in (18, 43)]
    r(18, 29, 27, 5, S_[2]); r(18, 29, 27, 1, S_[4]); r(23, 23, 17, 6, S_[1]); r(23, 23, 3, 6, S_[2]); poly(c, [(2, 14), (17, 13), (17, 23), (12, 21)], S_[2]); poly(c, [(2, 14), (17, 13), (17, 15), (6, 16)], S_[4]); r(16, 13, 38, 10, S_[2]); r(16, 13, 38, 2, S_[5]); r(16, 15, 38, 1, S_[3]); r(16, 21, 38, 2, S_[1]); r(47, 15, 3, 3, OUT)
    r(22, 9, 19, 2, WD[4]); r(22, 9, 19, 1, WD[5]); r(38, 5, 8, 9, S_[3]); r(38, 5, 8, 1, S_[5]); r(38, 12, 8, 1, S_[1]); return c.outline()
def nut():
    """부품 수 앞에 붙는 너트"""
    c = D(15, 15); poly(c, [(4, 1), (11, 1), (14, 7), (11, 13), (4, 13), (1, 7)], BR[2]); poly(c, [(4, 1), (11, 1), (13, 5), (2, 5)], BR[3]); poly(c, [(2, 9), (13, 9), (11, 13), (4, 13)], BR[1]); disc(c, 7, 7, 2.6, OUT); return c.outline()

def items():
    return {**{'pt_' + k: part(f)() for k, f in PARTS.items()}, **{'ic_' + k: icon(f)() for k, f in ICONS.items()}, **{'dw_' + k: over(k)() for k in ICONS}, **{f'plate{k}': plate(k) for k in range(4)}, 'platePick': pick(), 'plan': sheet(), 'anvil': anvil(), 'nut': nut()}
