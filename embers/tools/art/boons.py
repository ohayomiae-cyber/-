"""특수 모루: 열두 자리가 박힌 케우스, 자리의 상태, 12신에게서 얻은 강화의 그림. 좌표는 도트(D)."""
import numpy as np
from pix import *
from hospital import D
from forge import ST, BR, ring, disc, poly, path, arc

W, H, CX, CY, R, N = 520, 226, 118, 117, 80, 12                  # 판의 크기, 똬리의 가운데와 반지름, 자리의 수. src/game/coil.js 와 같다
A0, A1 = 41, 319                                                 # 첫 자리와 끝 자리의 각도(위쪽이 0, 시계 방향)
IR = ['#0b0f13', '#12181d', '#1a2229', '#26313a', '#3a4852', '#5a6c78']; EM = ['#1d1719', '#2b1a19', '#40201a', '#5e2a1b', '#8a3a1c']; GD = ['#5a3a12', '#96661f', '#d9992b', '#ffd66b', '#fffbe0']
at = lambda a, r=R: (CX + np.sin(np.radians(a)) * r, CY - np.cos(np.radians(a)) * r)
def polar(): Y, X = np.mgrid[:H, :W]; return np.hypot(X - CX, Y - CY), np.degrees(np.arctan2(X - CX, CY - Y)) % 360
def paint(c, m, col): c.a[m] = (*rgb(col), 255)

def bed(c):
    """달궈진 모루의 윗면. 오른쪽은 글이 놓이는 자리라 비워 둔다"""
    r = c.r; r(0, 0, W, H, IR[0]); r(1, 1, W - 2, H - 2, IR[2]); r(1, 1, W - 2, 1, IR[5]); r(1, 2, W - 2, 1, IR[4]); r(1, 1, 1, H - 2, IR[4]); r(1, H - 2, W - 2, 1, IR[0]); r(1, H - 4, W - 2, 2, IR[1]); d, _ = polar()
    q = np.zeros((H, W), bool); q[6:H - 7, 6:W - 6] = True
    for rad, col in ((106, IR[1]), (103, EM[0]), (64, EM[1]), (52, EM[2]), (38, EM[3])): paint(c, q & (d <= rad), col)
    paint(c, q & (d <= 106) & (d > 104.6), IR[4]); r(236, 8, 1, H - 17, IR[0]); r(237, 8, 1, H - 17, IR[3])
    r(238, 8, W - 246, H - 17, IR[1]); r(238, 8, W - 246, 1, IR[0]); r(238, H - 10, W - 246, 1, IR[3]); [(r(250, y, W - 270, 1, IR[0]), r(250, y + 1, W - 270, 1, IR[3])) for y in (62, 152)]
    for x, y in ((9, 9), (W - 14, 9), (9, H - 15), (W - 14, H - 15), (228, 9), (228, H - 15)): disc(c, x + 2, y + 2, 3, IR[0]); disc(c, x + 2, y + 2, 2.2, IR[4]); r(x + 1, y + 1, 1, 1, ST[4])
def half(a): return np.where(a < 236, 8.4, 8.4 - (a - 236) / 112 * 5.6)          # 몸의 반 너비. 꼬리로 갈수록 가늘다
def body(c):
    """쇠 마디가 이어진 몸. 머리는 위에서 왼쪽을 보고 제 꼬리를 문다"""
    d, a = polar(); e = 9999; m = (a > 14) & (a < 355); w = half(a); k = np.clip((a - 322) / 28, 0, 1); q0 = R - 9 * k * k * (3 - 2 * k); t = (d - q0) / w; paint(c, m & (np.abs(d - q0) <= w + 1.4), OUT); q = m & (np.abs(t) <= 1); s = ((a - 14) // 5.6).astype(int); odd = s % 2 == 1; edge = (a - 14) % 5.6 < .9
    for g, cols in ((~odd, (ST[1], ST[2], ST[3])), (odd, (ST[2], ST[3], ST[4]))): paint(c, q & g & (t <= -.35), cols[0]); paint(c, q & g & (t > -.35) & (t <= .5), cols[1]); paint(c, q & g & (t > .5), cols[2])
    paint(c, q & edge & (t < .7), ST[0])
def head(c, gold=False):
    """왼쪽을 보는 머리. 납작한 머리판 두 장과 벌어진 턱"""
    if not gold:
        for g, col in ((1, OUT), (0, None)):
            up = [(150, 30), (138, 24), (122, 23), (108, 27), (98, 35), (98, 39), (112, 40), (128, 41), (152, 46)]; lo = [(150, 44), (130, 43), (116, 46), (104, 50), (106, 54), (122, 55), (140, 53), (152, 50)]
            if g: [poly(c, [(x + i, y + j) for x, y in s], OUT) for s in (up, lo) for i in (-1, 0, 1) for j in (-1, 0, 1)]
            else: poly(c, lo, ST[2]); poly(c, [(150, 44), (130, 43), (116, 46), (104, 50), (118, 49), (150, 48)], ST[1]); poly(c, up, ST[3]); poly(c, [(150, 30), (138, 24), (122, 23), (108, 27), (102, 32), (122, 28), (150, 35)], ST[4]); poly(c, [(98, 36), (112, 37), (128, 38), (152, 43), (152, 46), (128, 41), (112, 40), (98, 39)], ST[2])
        c.ln(131, 25, 134, 39, ST[1]); c.ln(142, 28, 144, 42, ST[1]); c.r(100, 34, 2, 2, ST[0]); [c.r(x, y, 2, h, '#ffffff') for x, y, h in ((103, 40, 4), (109, 41, 3))]; c.r(112, 48, 2, 2, ST[4])
    c.r(113, 30, 8, 4, OUT); c.r(114, 31, 6, 2, GD[2] if gold else '#2fc9b4'); c.r(115, 31, 2, 1, GD[4] if gold else '#eafff6')
    if gold: c.ln(101, 38, 112, 39, GD[3]); c.ln(112, 39, 128, 40, GD[3]); c.ln(128, 40, 150, 45, GD[2]); c.ln(107, 52, 122, 52, GD[2]); c.ln(122, 52, 146, 50, GD[1]); [c.r(x, y, 2, 1, GD[4]) for x, y in ((103, 38), (120, 40), (112, 52))]
def sheet(): c = D(W, H); bed(c); body(c); head(c); return c
def over(k):
    """강화를 더한 뒤 케우스에 드러나는 모습. 자리는 판과 같다(왼쪽 위 236 x 226)"""
    def g():
        c = D(W, H)
        if k == 'sun': head(c, True)
        if k == 'reap':                                          # 등의 마디마다 낫날이 선다
            for i in range(5, 11):
                a = A0 + (A1 - A0) / (N - 1) * (i + .5); w = float(half(np.array(a))); p = [at(a - 5, R + w - 1), at(a + 4, R + w - 1), at(a + 8, R + w + 11), at(a + 1, R + w + 6)]; [poly(c, [(x + u, y + v) for x, y in p], OUT) for u in (-1, 0, 1) for v in (-1, 0, 1)]; poly(c, p, ST[3]); path(c, [p[0], p[3], p[2]], GD[3]); path(c, [p[1], p[2]], ST[1])
        q = D(236, H); q.a = c.a[:, :236].copy(); return q
    return g

def slot(k):
    """몸에 박힌 자리 28 x 28. k: 0 잠김, 1 비어 있음(더할 수 있음), 2 더함"""
    c = D(28, 28); disc(c, 13.5, 13.5, 13.4, OUT); disc(c, 13.5, 13.5, 12.4, (IR[4], BR[1], GD[2])[k]); ring(c, 13.5, 13.5, 12.4, 1.4, (IR[4], BR[2], GD[2])[k], (IR[5], BR[3], GD[4])[k]); disc(c, 13.5, 13.5, 10, OUT); disc(c, 13.5, 13.5, 9, (IR[2], '#1a100c', '#3a2410')[k])
    if not k: disc(c, 13.5, 13.5, 8, IR[3]); ring(c, 13.5, 13.5, 8, 1, IR[4], IR[5]); c.r(8, 13, 12, 2, IR[0]); c.r(8, 15, 12, 1, IR[5])                    # 나사로 막힌 뚜껑
    return c
def pick():
    c = D(36, 36)
    for x, y, sx, sy in ((0, 0, 1, 1), (35, 0, -1, 1), (0, 35, 1, -1), (35, 35, -1, -1)):
        [c.r(x + sx * i, y + sy * j, 1, 1, OUT) for i in range(10) for j in range(4)]; [c.r(x + sx * i, y + sy * j, 1, 1, OUT) for i in range(4) for j in range(10)]; [c.r(x + sx * i, y + sy * j, 1, 1, '#ffe9c2') for i in range(1, 9) for j in (1, 2)]; [c.r(x + sx * i, y + sy * j, 1, 1, '#ffe9c2') for i in (1, 2) for j in range(1, 9)]
    return c

# ───── 강화 ───── 작은 것 20 x 20 은 자리에, 큰 것 64 x 64 는 똬리 가운데에
def rays(c, x, y, r0, r1, n, w, col, off=0):
    for i in range(n):
        a = 2 * np.pi * i / n + off; u, v = np.cos(a), np.sin(a); poly(c, [(x + u * r0 - v * w, y + v * r0 + u * w), (x + u * r1, y + v * r1), (x + u * r0 + v * w, y + v * r0 - u * w)], col)
def sunS(): c = D(20, 20); rays(c, 9.5, 9.5, 5, 9.4, 8, 2.4, GD[2]); disc(c, 9.5, 9.5, 5.4, GD[2]); disc(c, 9, 9, 4, GD[3]); disc(c, 8, 8, 1.8, GD[4]); return c.outline()
def reapS(): c = D(20, 20); crescent(c, 9.5, 9, 9, 7.2, 13, 7); c.ln(5, 15, 6, 18, WD_[2], 3); return c.outline()
WD_ = ['#3a2416', '#7a4a2a', '#a8703e']
def crescent(c, x, y, r, r2, x2, y2):
    """낫의 날: 큰 원에서 작은 원을 뺀 초승달. 안쪽 날이 금빛"""
    Y, X = np.mgrid[:c.H, :c.W]; d, e = np.hypot(X - x, Y - y), np.hypot(X - x2, Y - y2); m = (d <= r) & (e > r2); c.a[m] = (*rgb(ST[2]), 255); c.a[m & (X + Y < x + y - r * .5)] = (*rgb(ST[3]), 255); c.a[m & (d > r - 1.2) & (X + Y < x + y)] = (*rgb(ST[4]), 255); c.a[m & (e <= r2 + max(1.2, r * .12))] = (*rgb(GD[3]), 255)
def sunL():
    """해와, 해에서 내려온 금빛 현이 바닥에 녹아 붙은 모습"""
    c = D(64, 64); r = c.r; rays(c, 32, 25, 12, 24, 8, 5, GD[1], np.pi / 8); rays(c, 32, 25, 12, 25, 8, 4, GD[2]); disc(c, 32, 25, 14, GD[1]); disc(c, 32, 25, 13, GD[2]); disc(c, 31, 24, 10.4, GD[3]); disc(c, 28, 21, 4.4, GD[4])
    for i, x in enumerate((24, 32, 40)): r(x, 38, 1, 14 + (i == 1) * 2, GD[3]); r(x + 1, 38, 1, 14 + (i == 1) * 2, GD[1])
    poly(c, [(10, 58), (18, 52), (30, 50), (46, 51), (55, 57), (50, 61), (14, 61)], '#8a3a1c'); poly(c, [(14, 57), (22, 53), (32, 52), (44, 53), (50, 57), (44, 59), (18, 59)], '#f2622a'); poly(c, [(22, 56), (32, 54), (42, 56), (34, 58), (26, 58)], GD[3]); r(28, 55, 7, 1, GD[4]); return c.outline()
def reapL():
    """수확낫과 이삭 세 줄기"""
    c = D(64, 64); r = c.r
    for x0, x1, y1 in ((40, 47, 18), (44, 55, 25), (36, 38, 14)):
        c.ln(x0, 58, x1, y1, '#a8702c', 2)
        for i in range(5): y = y1 + i * 4; q = x1 + (x0 - x1) * (y - y1) / (58 - y1); [(disc(c, q + s * 3, y + 1, 2.3, '#a8702c'), disc(c, q + s * 3, y, 1.7, '#f0c45e'), r(int(q + s * 3), int(y) - 1, 1, 1, '#ffe9a8')) for s in (-1, 1)]
    o = D(64, 64); crescent(o, 27, 27, 24, 22, 34, 23); poly(o, [(7, 36), (15, 40), (12, 47), (5, 43)], ST[2]); r2 = o.r; o.ln(11, 45, 20, 60, WD_[1], 6); o.ln(10, 45, 18, 59, WD_[2], 2); r2(8, 42, 7, 4, BR[2]); r2(8, 42, 7, 1, BR[4]); o = o.outline(); m = o.a[..., 3] > 0; c = c.outline(); c.a[m] = o.a[m]; return c
def noneL():
    """아직 얻지 못한 자리: 나사로 막힌 뚜껑"""
    c = D(64, 64); disc(c, 32, 32, 24, OUT); disc(c, 32, 32, 23, IR[3]); ring(c, 32, 32, 23, 3, IR[4], IR[5]); disc(c, 32, 32, 14, IR[2]); ring(c, 32, 32, 14, 1.4, IR[1]); c.r(21, 30, 23, 5, IR[0]); c.r(21, 35, 23, 1, IR[5]); [(disc(c, 32 + 18 * np.cos(a), 32 + 18 * np.sin(a), 2, IR[1]), c.r(int(31 + 18 * np.cos(a)), int(31 + 18 * np.sin(a)), 2, 1, ST[3])) for a in np.arange(4) * np.pi / 2 + np.pi / 4]; return c

def items():
    return {'coil': sheet(), 'kw_sun': over('sun')(), 'kw_reap': over('reap')(), **{f'slot{k}': slot(k) for k in range(3)}, 'slotPick': pick(), 'bo_sun': sunS(), 'bo_reap': reapS(), 'BO_sun': sunL(), 'BO_reap': reapL(), 'BO_none': noneL()}
