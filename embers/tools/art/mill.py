"""4스테이지: 선별동(d_mill, 제1선별기의 부품)과 종자 보관고(분기기, 유리 온실, 사다리)의 그림. 좌표는 도트(D)."""
import numpy as np
from pix import *
from hospital import D
from street import K0, LT, MT, BIG, SML
from plaza import BZ
from farm import AIR, CO, SO, WH, q, furrow
from farmyard import GR, IV, YL, label, bolt, hazard, hay, sacks, show

WO = ['#201620', '#3c2a2a', '#5c4034', '#835c42', '#ad7f52', '#d8ae72', '#f2d79c']                                            # 오래된 나무
BR = ['#3a2418', '#6e4420', '#a8702c', '#d8a040', '#f3cc68', '#fff0b0']                                                       # 황동
DM = ['#0e0d15', '#16141e', '#1f1c28', '#2a2632', '#38313c', '#4a4044', '#64544a']                                            # 선별동의 어둠
def gearwheel(c, cx, cy, R, n, P, spokes=6, ph=0.):
    Y, X = np.mgrid[:c.H, :c.W].astype(float); d = np.hypot(X - cx, Y - cy); a = np.arctan2(Y - cy, X - cx) + ph; t = R + 4.5 * np.clip(np.sin(a * n) * 3, -1, 1); lit = ((X - cx) * -.4 + (Y - cy) * -.9) / np.maximum(d, 1)
    ring = (d < t) & (d > R * .7); c.mask((d < t + 2) & (d > R * .7 - 2), P[0]); c.mask(ring, P[1]); c.mask(ring & (lit > .35), P[2]); s = np.abs((a * spokes / (2 * np.pi)) % 1 - .5) * d / spokes * 2 * np.pi; c.mask((d < R * .72) & (s < R * .08 + 2), P[0]); c.mask((d < R * .72) & (s < R * .08), P[1]); c.mask(d < R * .22 + 2, P[0]); c.mask(d < R * .22, P[2]); c.mask(d < R * .08, P[0])
def mill():
    """선별동 안쪽: 굴대와 벨트, 깔때기, 밭 쪽으로 난 창"""
    W, H = 1280, 470; c = D(W, H); r = c.r; Y, X = np.mgrid[:H, :W].astype(float); n = Noise(fbm(W, H, 260, 90, 51, 3, True))[Y, X]; q(c, .6 + Y / H * 1.6 + (n - .5) * 1.6, DM[:4])
    for x in range(0, W, 16): r(x, 0, 1, H, DM[0]); r(x + 1, 0, 1, H, DM[2])
    for x in (96, 416, 736, 1056):                                                                                              # 높은 창: 밭의 금빛이 든다
        r(x - 4, 116, 136, 104, DM[0]); r(x - 2, 118, 132, 100, DM[4]); r(x, 120, 128, 96, K0)
        for j in range(94): r(x + 1, 121 + j, 126, 1, AIR[int(np.clip(10.6 - j / 94 * 4.4, 0, 11))])
        for i in range(126): h = int(30 + 7 * np.sin((x + i) * .05) + (i * 7 % 5)); r(x + 1 + i, 215 - h, 1, h, '#a8874c' if i % 3 else '#c9a55c'); r(x + 1 + i, 215 - int(h * .55), 1, int(h * .55), '#75653f')
        [r(x + k, 120, 3, 96, K0) for k in (42, 84)]; r(x, 166, 128, 3, K0); a = X - x - (Y - 216) * -.5; m = (Y > 222) & (a > 0) & (a < 130); w = np.zeros((H, W)); q(c, 2.6 + (H - Y) / H * 1.4, DM, m)
    for y in (40, 292): r(0, y, W, 20, K0); r(0, y + 1, W, 18, DM[4]); r(0, y + 1, W, 2, DM[6]); r(0, y + 13, W, 6, DM[2]); [(r(x, y + 5, 4, 4, DM[6]), r(x + 1, y + 6, 3, 3, DM[1])) for x in range(20, W, 64)]
    for x in (32, 352, 672, 992): r(x, 0, 28, H, K0); r(x + 1, 0, 26, H, DM[3]); r(x + 1, 0, 5, H, DM[5]); r(x + 20, 0, 7, H, DM[2]); [(r(x + 1, y, 26, 9, DM[5]), r(x + 1, y, 26, 1, DM[6]), r(x + 1, y + 8, 26, 1, K0)) for y in (84, 250, 370)]
    r(0, 70, W, 9, K0); r(0, 71, W, 7, BR[1]); r(0, 72, W, 2, BR[2])                                                              # 벽을 가로지르는 황동 굴대
    for x, R in ((250, 46), (570, 60), (890, 42), (1200, 54)):
        gearwheel(c, x, 75, R, 18, (K0, DM[4], DM[6])); [(r(x + s * int(R * .82) - 3, 75, 7, 330, K0), r(x + s * int(R * .82) - 2, 75, 5, 330, '#4a3034'), [r(x + s * int(R * .82) - 2, y, 5, 2, '#6d4a44') for y in range(80 + (x % 7), 405, 22)]) for s in (-1, 1)]; gearwheel(c, x, 400, int(R * .8), 14, (K0, DM[3], DM[5]))
    for x in (200, 520, 840, 1160):                                                                                              # 깔때기
        for j in range(74): w = 62 - (0 if j < 24 else int((j - 24) * .8)); r(x - w - 1, 318 + j, w * 2 + 2, 1, K0); r(x - w, 318 + j, w * 2, 1, DM[4]); r(x + int(w * .3), 318 + j, int(w * .5), 1, DM[5]); r(x - w, 318 + j, 5, 1, DM[2])
        r(x - 62, 318, 124, 3, DM[6]); r(x - 24, 392, 48, 14, K0); r(x - 22, 393, 44, 12, DM[5])
    return c
BACK = dict(d_mill=mill)

# ───────── 제1선별기 ─────────
TW, TH = 372, 46
def tray(k):
    """나무 체 한 장. 촘촘한 철망이 깔리고 네 귀에 황동을 댔다. 1: 장갑과 공구통이 담겨 있다"""
    def f():
        c = D(TW, TH + 22); r = c.r; y = 22; r(0, y, TW, 30, K0); r(1, y + 1, TW - 2, 28, WO[3]); r(1, y + 1, TW - 2, 3, WO[5]); r(1, y + 22, TW - 2, 7, WO[2]); g = np.random.default_rng(11 + k)
        for _ in range(60): x = int(g.integers(8, TW - 40)); r(x, y + int(g.integers(5, 27)), int(g.integers(8, 34)), 1, WO[int(g.integers(2, 5))])
        for x in range(16, TW - 16, 6): r(x, y + 30, 3, 10, K0); r(x, y + 30, 2, 9, MT[2])
        r(12, y + 39, TW - 24, 4, K0); r(12, y + 40, TW - 24, 2, MT[3]); [r(x, y + 41, 1, 1, WH[2]) for x in range(14, TW - 14, 5)]
        for x in (0, TW - 22, TW // 2 - 20): w = 40 if x == TW // 2 - 20 else 22; r(x, y - 2, w, 34, K0); r(x + 1, y - 1, w - 2, 32, BR[2]); r(x + 1, y - 1, w - 2, 3, BR[4]); r(x + 1, y + 24, w - 2, 7, BR[1]); [(r(x + a, y + b, 4, 4, BR[4]), r(x + a + 1, y + b + 1, 3, 3, BR[1])) for a in (4, w - 8) for b in (7, 17)]
        if k:
            r(64, 4, 46, 18, K0); r(65, 5, 44, 17, '#a83440'); r(65, 5, 44, 3, '#e8685a'); r(65, 17, 44, 5, '#742430'); r(76, 0, 22, 5, K0); r(78, 1, 18, 2, MT[4]); r(84, 9, 7, 5, YL[2])                                  # 공구통
            r(250, 13, 30, 9, K0); r(251, 14, 28, 8, '#e4dccb'); r(251, 19, 28, 3, '#b8ab96'); r(251, 14, 8, 8, '#5b7f8c'); [r(270 + i * 3, 11 + i, 5, 4, K0) or r(271 + i * 3, 12 + i, 3, 3, '#e4dccb') for i in range(3)]          # 벗어 둔 장갑
        return c
    return f
def lean(n, d):
    """축이 기울었을 때의 체. 세로 한 줄씩 통째로 내려서 기울인다. n: 끝에서 처지는 도트, d: 처지는 쪽"""
    def f():
        A = tray(0)().a; c = D(TW, TH + 22 + n * 2)
        for x in range(TW): k = n + int(round((x - TW / 2 + .5) / (TW / 2) * n * d)); c.a[k:k + A.shape[0], x] = A[:, x]
        return c
    return f
def board():
    """터널 천장에 매달린 안내판"""
    c = D(150, 74); r = c.r; [(r(x, 0, 5, 26, K0), r(x + 1, 0, 3, 26, MT[2])) for x in (24, 121)]; r(0, 24, 150, 48, K0); r(1, 25, 148, 46, GR[1]); r(1, 25, 148, 3, GR[4]); r(4, 30, 142, 37, K0); r(5, 31, 140, 35, GR[2]); c.tx('분기기', 75, 40, '#fef0c9', BIG); [(c.ds(x, 48, 8, K0), c.ds(x, 48, 6.4, '#e8a43c'), c.ds(x - 2, 46, 2.4, '#fff0b0')) for x in (20, 130)]; return c
def tools():
    """작업자가 벗어 둔 공구통"""
    c = D(46, 23); r = c.r; r(0, 5, 46, 18, K0); r(1, 6, 44, 16, '#a83440'); r(1, 6, 44, 3, '#e8685a'); r(1, 17, 44, 5, '#742430'); r(12, 1, 22, 5, K0); r(14, 2, 18, 2, MT[4]); r(20, 10, 7, 5, YL[2]); return c
def gloves():
    """벗어 둔 장갑 한 켤레"""
    c = D(38, 14); r = c.r; r(0, 4, 24, 10, K0); r(1, 5, 22, 8, '#e4dccb'); r(1, 10, 22, 3, '#b8ab96'); r(1, 5, 7, 8, '#5b7f8c'); [r(20 + i * 3, 3 + i, 5, 4, K0) or r(21 + i * 3, 4 + i, 3, 3, '#e4dccb') for i in range(3)]; r(10, 1, 20, 6, K0); r(11, 2, 18, 4, '#f2ecdc'); r(11, 5, 18, 1, '#b8ab96'); r(11, 2, 5, 4, '#5b7f8c'); r(29, 3, 5, 3, K0); r(29, 4, 4, 1, '#f2ecdc'); return c
def trap(k):
    """벨트가 지나는 바닥 뚜껑. 0: 닫힘, 1: 두 쪽이 아래로 젖혀짐"""
    def f():
        c = D(96, 60); r = c.r
        if not k: r(0, 0, 96, 22, K0); r(1, 1, 94, 20, MT[1]); r(1, 1, 94, 3, MT[3]); [r(x, 5, 5, 13, K0) for x in range(8, 90, 9)]; hazard(c, 1, 17, 94, 4); r(44, 1, 8, 20, K0); r(45, 2, 6, 18, BR[2]); r(45, 2, 6, 3, BR[4]); return c
        for x, d in ((0, 1), (95, -1)):
            for j in range(48): w = 9 - int(j / 12); X = x + d * int(j * .1); r(X if d > 0 else X - w, j, w, 1, K0); r(X + 1 if d > 0 else X - w + 1, j, w - 2, 1, MT[1] if j % 9 < 6 else K0); r(X + 1 if d > 0 else X - 1, j, 1, 1, MT[3])
            r(x if d > 0 else x - 10, 0, 11, 6, K0); r(x + 1 if d > 0 else x - 9, 1, 9, 4, BR[3])
        return c
    return f
def head():
    """천장의 구동부"""
    c = D(212, 96); r = c.r; r(16, 0, 180, 60, K0); r(17, 0, 178, 58, MT[1]); r(17, 0, 178, 3, MT[3]); r(17, 44, 178, 14, MT[0]); [(r(x, 0, 12, 60, K0), r(x + 1, 0, 10, 59, BR[2]), r(x + 1, 0, 3, 59, BR[4])) for x in (30, 170)]; r(62, 10, 88, 34, K0); r(63, 11, 86, 32, GR[1]); r(63, 11, 86, 2, GR[4]); c.tx('제1선별기', 106, 20, '#fef0c9', BIG)
    r(80, 58, 52, 38, K0); r(81, 58, 50, 37, BR[2]); r(81, 58, 12, 37, BR[4]); r(120, 58, 11, 37, BR[1]); [r(81, y, 50, 2, BR[0]) for y in (68, 82)]; gearwheel(c, 40, 62, 26, 12, (K0, BR[1], BR[3]), 5); gearwheel(c, 172, 62, 26, 12, (K0, BR[1], BR[3]), 5, .26); return c
def shaft(k):
    """황동 축 한 토막. 나선 홈이 돈다"""
    def f():
        c = D(30, 48); r = c.r; r(0, 0, 30, 48, K0)
        for i in range(28): r(1 + i, 0, 1, 48, BR[1 if i < 4 else 2 if i < 9 else 4 if i < 14 else 3 if i < 21 else 2 if i < 25 else 1])
        for y in range(-24, 72, 16):
            for i in range(28): yy = y + k * 4 + int(i * .5); 0 <= yy < 48 and (r(1 + i, yy, 1, 3, BR[0]), r(1 + i, yy + 3, 1, 1, BR[5] if 8 < i < 16 else BR[3])) 
        return c
    return f
def drum(k):
    """선별통. 0: 닫힘, 1: 틈이 벌어짐, 2: 활짝 열려 축이 드러남"""
    def f():
        W, H = 208, 150; c = D(W, H); r = c.r; Y, X = np.mgrid[:H, :W].astype(float); gap = (0, 9, 34)[k]; cx = W / 2
        r(int(cx) - 30, 6, 60, H - 18, K0); r(int(cx) - 28, 8, 56, H - 24, '#221018'); 
        if k: [r(int(cx) - 14 + i, 0, 1, H - 14, BR[1 if i < 4 else 3 if i < 9 else 5 if i < 14 else 4 if i < 21 else 2]) for i in range(28)]; [r(int(cx) - 14, y, 28, 2, BR[0]) for y in range(10, H - 20, 14)]; r(int(cx) - 22, 58, 44, 22, K0); r(int(cx) - 21, 59, 42, 20, '#e0463a'); r(int(cx) - 21, 59, 42, 6, '#ffb070'); r(int(cx) - 15, 64, 30, 6, '#fff0b0')
        for s in (-1, 1):
            for j in range(20, 128):
                w = 58 - int(16 * abs((j - 74) / 54) ** 3); x0 = cx + (gap if s > 0 else -gap - w); r(int(x0) - 1, j, w + 2, 1, K0)
                for i in range(w): u = i / w if s > 0 else 1 - i / w; r(int(x0) + i, j, 1, 1, GR[(4 if u < .16 else 3 if u < .4 else 2 if u < .78 else 1) if s < 0 else (3 if u < .12 else 2 if u < .55 else 1)])
            for y in (34, 110): w = 60; x0 = cx + (gap if s > 0 else -gap - w); r(int(x0) - 1, y, w, 9, K0); r(int(x0), y + 1, w - 2, 7, BR[2]); r(int(x0), y + 1, w - 2, 2, BR[4])
            [r(int(cx + s * (gap + 12 + i * 11)) - 1, j, 3, 2, GR[0]) for i in range(4) for j in range(50, 106, 7)]
        r(20, 6, W - 40, 15, K0); r(21, 7, W - 42, 13, BR[2]); r(21, 7, W - 42, 3, BR[4]); r(20, 126, W - 40, 12, K0); r(21, 127, W - 42, 10, BR[2]); r(21, 127, W - 42, 2, BR[4]); [(r(x, 136, 12, 14, K0), r(x + 1, 136, 10, 13, MT[2]), r(x + 1, 136, 3, 13, MT[4])) for x in (30, W - 42)]; return c
    return f
def chute(k):
    """배출구. 0: 빗장이 걸려 있다, 1: 빗장이 들렸다, 2: 열렸다"""
    def f():
        c = D(92, 104); r = c.r; r(8, 0, 76, 60, K0); r(9, 0, 74, 58, WO[3]); [r(x, 0, 1, 58, WO[1]) for x in (24, 46, 68)]; r(9, 0, 7, 58, WO[5]); r(76, 0, 7, 58, WO[2]); r(6, 20, 80, 7, K0); r(7, 21, 78, 5, MT[2]); r(7, 21, 78, 1, MT[4])
        for j in range(26): w = 40 - int(j * .5); r(46 - w, 58 + j, w * 2, 1, K0); r(47 - w, 58 + j, w * 2 - 2, 1, WO[2] if j > 3 else WO[4])
        r(18, 82, 56, 8, K0); r(20, 83, 52, 6, '#120c12') if k == 2 else (r(19, 83, 54, 6, MT[2]), r(19, 83, 54, 2, MT[4])); k == 2 and (c.ln(18, 88, 8, 102, K0, 6), c.ln(19, 88, 9, 101, MT[3], 3), c.ln(72, 88, 80, 102, K0, 6), c.ln(73, 88, 81, 101, MT[3], 3))
        y = 70 if k == 0 else 48; r(34, y, 24, 14, K0); r(35, y + 1, 22, 12, '#a83440' if k == 0 else '#e8b43c'); r(35, y + 1, 22, 3, '#e8685a' if k == 0 else YL[4]); r(44, y + 6, 4, 4, K0); k and c.ds(46, 38, 4.6, '#ffd76a'); return c
    return f
def fan(k):
    """환풍구와 날개. 도는 날개는 넉 장"""
    def f():
        W = 150; c = D(W, W); r = c.r; r(0, 0, W, W, K0); r(1, 1, W - 2, W - 2, MT[1]); r(1, 1, W - 2, 3, MT[3]); hazard(c, 4, 4, W - 8, 6); hazard(c, 4, W - 10, W - 8, 6); cx = W / 2 - .5; c.ds(cx, cx, 64, K0); c.ds(cx, cx, 62, MT[3]); c.ds(cx, cx, 58, K0); c.ds(cx, cx, 56, '#0b0a12'); Y, X = np.mgrid[:W, :W].astype(float); d = np.hypot(X - cx, Y - cx); a = (np.arctan2(Y - cx, X - cx) + k * np.pi / 10 + d * .012) % (2 * np.pi / 5) / (2 * np.pi / 5)
        m = (d < 53) & (d > 10); c.mask(m & (a < .56), K0); c.mask(m & (a > .04) & (a < .52), MT[1]); c.mask(m & (a > .04) & (a < .3), MT[2]); c.mask(m & (a > .04) & (a < .1), MT[4]); c.ds(cx, cx, 13, K0); c.ds(cx, cx, 11.4, BR[2]); c.ds(cx - 2, cx - 2, 7, BR[4]); [c.mask(np.abs(d - R) < 1.1, '#07060b') for R in (24, 40)]; [c.ln(cx - 54 * np.cos(t), cx - 54 * np.sin(t), cx + 54 * np.cos(t), cx + 54 * np.sin(t), '#07060b', 2) for t in (0, np.pi / 2)]; return c
    return f
# 송풍기를 봉한 용접. 가운데에 끼인 바퀴 로봇에서 쇳물이 날개를 타고 나가 테두리를 한 바퀴 두른다
HOT = [('#c43a1e', '#ff8a2a', '#ffc84a', '#fffbe0'), ('#8f2f22', '#d9502a', '#ff9a3a', '#ffd66b'), ('#4a2a30', '#7c3a30', '#b84c2c', '#f08a3a'), ('#2f2d3a', '#4c4b5a', '#747c8c', '#aeb8c2')]          # 막 붙은 때 → 식은 쇠: [그늘, 바깥, 속, 심]
def smin(a, b, k=5.): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def bead(c, sd, s, side, h, crack=None):
    """sd: 비드의 거리장(안쪽이 음수), s: 용접한 방향으로 잰 길이, side: 옆으로 벗어난 거리. 물결은 동전을 겹쳐 놓은 모양"""
    P = HOT[h]; gy, gx = np.gradient(sd); lit = -(gx * .45 + gy * .9); c.mask(sd < 2, '#100c12'); m = sd < 0; c.mask(m, P[1]); c.mask(m & (lit < -.35) & (sd > -5), P[0]); c.mask(m & (sd < -2) & (lit > -.5), P[2]); w = (s + side ** 2 * .07) % 7
    c.mask(m & (w < 1.3), P[0] if h > 1 else P[1]); c.mask(m & (w >= 1.3) & (w < 3.4) & (sd < -2) & (lit > .1 if h > 1 else sd < -3), P[3])
    if crack is not None: c.mask(m & (crack < 1.9), '#f2622a'); c.mask(m & (crack < .9), '#ffe9a8')
def polar(W, cx): Y, X = np.mgrid[:W, :W].astype(float); return X - cx, Y - cx, np.hypot(X - cx, Y - cx), np.arctan2(Y - cx, X - cx)
def seal(k):
    """k 0~4: 번져 나간다, 5·6: 식는다, 7: 식은 쇠, 8: 금이 가고 속이 비친다"""
    def f():
        W = 150; c = D(W, W); cx = W / 2 - .5; X, Y, d, th = polar(W, cx); five = 2 * np.pi / 5; grow = min(k, 4); q = (th + d * .012 - .3 * five + five / 2) % five - five / 2; lat = np.abs(q) * d; wob = 1.3 * np.sin(th * 7 + 1) + 1.1 * np.sin(d * .31 + th * 3)
        reach = (24, 38, 54, 60, 60)[grow]; arm = np.hypot(lat, np.maximum(0, d - reach + 6)) - 5.8 - wob * .7 - np.maximum(0, np.minimum(d, 57) - 44) * .22; pool = d - (20, 25, 27, 29, 29)[grow] - wob * 1.4; sd = smin(pool, arm, 8.); s, side = d, lat
        if grow > 2:
            span = (0, 0, 0, .30, 9)[grow]; ring = np.hypot(d - 57, np.maximum(0, np.abs(q) - span) * 57) - 7 - wob * .5; near = ring < np.minimum(arm, pool); sd = smin(sd, ring, 6.); s = np.where(near, (th + np.pi) * 57 * (7 * 51 / (2 * np.pi * 57)), s); side = np.where(near, d - 57, side)
            for x, n in ((-34, 9), (-8, 15), (19, 8), (41, 11)):                                                               # 흘러내리다 굳은 쇳물
                y0 = np.sqrt(57 ** 2 - x * x); n = n * (.5 if grow == 3 else 1); sd = np.minimum(sd, np.maximum(np.abs(X - x) - 2.6 + np.maximum(0, (Y - y0 - 3) / 7), np.maximum(y0 - Y, Y - y0 - 5 - n)))
        cr = None
        if k == 8:
            cr = np.full((W, W), 99.); g = np.random.default_rng(5)
            for a in (-2.7, -1.75, -.7, .35, 1.2, 2.2):
                x, y = 9 * np.cos(a), 9 * np.sin(a)
                for _ in range(9): u = a + g.uniform(-.75, .75); nx, ny = x + 7 * np.cos(u), y + 7 * np.sin(u); t = np.clip(((X - x) * (nx - x) + (Y - y) * (ny - y)) / 49, 0, 1); cr = np.minimum(cr, np.hypot(X - x - t * (nx - x), Y - y - t * (ny - y))); x, y = nx, ny
        bead(c, sd, s, side, max(0, min(3, k - 4)), cr); return c
    return f
def grip(k):
    """끼인 로봇의 다리와 바퀴를 덮은 쇳물. 로봇보다 앞에 그린다. k: 식은 정도(4 는 금이 간 것)"""
    def f():
        W = 84; c = D(W, W); cx = W / 2 - .5; X, Y, d, th = polar(W, cx); wob = 1.3 * np.sin(th * 7 + 2) + .9 * np.sin(th * 13); top = 9 + 2.6 * np.sin(X * .33 + 1) - np.abs(X) * .42; sd = -smin(-(d - 29 - wob), -(top - Y), 4.)
        for x, n in ((-15, 9), (3, 13), (17, 7)): y0 = np.sqrt(28 ** 2 - x * x); sd = np.minimum(sd, np.maximum(np.abs(X - x) - 2.6 + np.maximum(0, (Y - y0 - 2) / 6), np.maximum(y0 - 3 - Y, Y - y0 - n)))
        row = Y + X * X * .012; k2 = np.floor((row - 4) / 9); side = (row - 4) % 9 - 4.5; bead(c, sd, X * 1.0 + k2 * 3.3 + 60, side, min(k, 3), np.minimum(np.abs(X + 13 + np.sin(Y * .6) * 2), np.abs(X - 12 - np.sin(Y * .5) * 2)) if k == 4 else None); c.mask((sd < -1) & (np.abs(side) > 3.6), HOT[min(k, 3)][0]); return c
    return f
def stone(k):
    def f():
        w, h = ((22, 18), (28, 22), (18, 16))[k]; c = D(w, h); Y, X = np.mgrid[:h, :w].astype(float); a = np.arctan2(Y - h / 2, X - w / 2); g = np.random.default_rng(k + 2).random(9); R = .8 + .2 * np.interp((a + np.pi) / 2 / np.pi * 8, range(9), g); d = np.hypot((X - w / 2 + .5) / w * 2, (Y - h / 2 + .5) / h * 2) / R; c.mask(d < 1, K0); e = d < .82; c.mask(e, '#6a6a72'); c.mask(e & (Y < h * .42), '#9c9a98'); c.mask(e & (Y < h * .28), '#c9c4b4'); c.mask(e & (Y > h * .68), '#45434f'); return c
    return f
def belt():
    """늘어진 구동 벨트 한 토막"""
    c = D(24, 14); c.r(0, 0, 24, 14, K0); c.r(0, 1, 24, 12, '#4a3034'); c.r(0, 1, 24, 2, '#7a5450'); c.r(8, 1, 3, 12, '#2c1c22'); return c
def bin_():
    """걸러 낸 낟알이 담긴 나무통"""
    c = D(74, 62); r = c.r; [r(8 + i, int(14 - 9 * np.sin(i / 58 * np.pi)), 1, 14, WH[2] if i % 4 else WH[4]) for i in range(58)]; r(2, 14, 70, 48, K0); r(3, 15, 68, 46, WO[3]); [r(x, 15, 1, 46, WO[1]) for x in (16, 30, 44, 58)]; r(3, 15, 68, 3, WO[5]); [(r(2, y, 70, 5, K0), r(3, y + 1, 68, 3, MT[2])) for y in (24, 46)]; return c

# ───────── 종자 보관고 ─────────
def portal():
    """수확선이 나오는 굴. 안쪽은 캄캄하다"""
    W, H = 250, 232; c = D(W, H); Y, X = np.mgrid[:H, :W].astype(float); cx = W / 2 - .5; d = np.hypot((X - cx) / 1.0, np.minimum(Y - 112, 0)); c.mask((d < 122), K0); c.mask(d < 120, CO[3]); c.mask((d < 120) & (d > 116), CO[5]); a = np.arctan2(Y - 112, X - cx); c.mask((d < 119) & (d > 98) & (Y < 112) & (np.abs((a * 11 / np.pi) % 1) < .06), CO[0]); [(c.r(4, y, 24, 2, CO[0]), c.r(W - 28, y, 24, 2, CO[0])) for y in range(134, H, 24)]; c.mask(d < 99, K0)
    for i, (R, col) in enumerate(((96, '#17151f'), (84, '#121019'), (70, '#0c0b12'), (54, '#07070c'))): c.mask((np.hypot(X - cx, np.minimum(Y - 112 - i * 5, 0)) < R) & (Y < H - i * 2), col)
    c.r(0, 0, W, 0, K0); hazard(c, 4, H - 40, 20, 40); hazard(c, W - 24, H - 40, 20, 40); c.r(58, 20, W - 116, 24, K0); c.r(59, 21, W - 118, 22, GR[1]); c.r(59, 21, W - 118, 2, GR[4]); c.tx('수확선', cx, 25, '#fef0c9', BIG); return c
def front(k):
    """굴 안에서 다가오는 열차의 앞모습"""
    def f():
        w = (36, 58, 92, 142)[k]; h = int(w * .92); b = int(w * .13); c = D(w, h + b); r = c.r; e = max(1, w // 40); q = max(6, int(w * .24)); n = max(3, w // 20)
        for x in (0, w - q): r(x, int(h * .7), q, h + b - int(h * .7), K0); [r(x + e, y, q - 2 * e, max(1, n - 2), MT[2]) or r(x + e, y, q - 2 * e, 1, MT[4]) for y in range(h - n + e, h + b - 1, n)]          # 양쪽 아래로 보이는 무한궤도
        r(0, 0, w, h, K0); r(e, e, w - 2 * e, h - 2 * e, GR[1 if k < 2 else 2]); r(e, e, w - 2 * e, e, GR[3 if k < 2 else 4]); x, y = int(w * .14), int(h * .1); r(x, y, w - 2 * x, int(h * .34), K0); r(x + e, y + e, w - 2 * x - 2 * e, int(h * .34) - 2 * e, AIR[3 + k]); r(w // 2 - e, y, 2 * e, int(h * .34), K0); r(e, int(h * .8), w - 2 * e, int(h * .2), YL[1 if k < 2 else 2]); [r(i, int(h * .8), max(2, w // 18), int(h * .2), K0) for i in range(e, w - e, max(5, w // 8))]
        for s in (.24, .76): c.ds(w * s, h * .62, w * .12, K0); c.ds(w * s, h * .62, w * .1, YL[4]); c.ds(w * s, h * .62, w * .06, '#ffffff')
        return c
    return f
def ladder():
    """벽에 붙은 쇠사다리"""
    c = D(44, 240); r = c.r; [(r(6, y, 32, 5, K0), r(6, y + 1, 32, 3, MT[3]), r(6, y + 1, 32, 1, MT[4])) for y in range(6, 238, 16)]; [(r(x, 0, 7, 240, K0), r(x + 1, 0, 5, 240, MT[2]), r(x + 1, 0, 2, 240, MT[4])) for x in (2, 35)]; return c
def hatch():
    """사다리 끝의 옆 통로: 불이 켜져 있다"""
    c = D(150, 112); r = c.r; r(0, 0, 150, 104, K0); r(2, 2, 146, 100, MT[1]); r(2, 2, 146, 2, MT[3]); r(8, 6, 134, 98, K0); [r(9, 7 + i * 16, 132, 16, ['#fff2bc', '#f4d58a', '#d9a65e', '#a87848', '#7a5440', '#5a3f3c'][min(5, i)]) for i in range(6)]; [r(x, 7, 2, 96, '#7a5440') for x in (50, 98)]; r(0, 102, 150, 10, K0); r(1, 103, 148, 8, MT[2]); r(1, 103, 148, 2, MT[4]); return c
def switch(k):
    """수동 분기기. 0: 왼쪽 선로, 1: 넘어가는 중, 2: 오른쪽 선로"""
    def f():
        c = D(110, 96); r = c.r; r(18, 78, 74, 18, K0); r(19, 79, 72, 16, MT[1]); r(19, 79, 72, 2, MT[3]); hazard(c, 19, 88, 72, 6); r(38, 58, 34, 24, K0); r(39, 59, 32, 22, '#8a2a34'); r(39, 59, 32, 3, '#e8685a'); r(39, 76, 32, 5, '#5c1a26'); t = np.radians((128, 90, 52)[k]); x, y = 55 + 52 * np.cos(t), 66 - 52 * np.sin(t); c.ln(53, 64, x - 2, y, K0, 8); c.ln(54, 65, x - 1, y + 1, MT[3], 5); c.ln(54, 64, x - 1, y, MT[4], 2); c.ds(x + 1, y + 2, 7.4, K0); c.ds(x + 1, y + 2, 6, '#e0463a'); c.ds(x, y, 2.4, '#ffc0a0'); c.ds(55, 68, 6, K0); c.ds(55, 68, 4.4, MT[3]); return c
    return f
def arrow(k):
    """선로가 어느 쪽으로 이어졌는지 알리는 등. 0: 왼쪽, 1: 오른쪽"""
    def f():
        c = D(92, 34); r = c.r; r(0, 0, 92, 34, K0); r(1, 1, 90, 32, MT[1]); r(1, 1, 90, 2, MT[3])
        for s, x0 in ((-1, 8), (1, 50)):
            on = (s > 0) == bool(k); r(x0, 7, 34, 20, K0); r(x0 + 1, 8, 32, 18, '#1f3a2a' if on else '#1a1820'); a, b = ('#8df0a0', '#e0ffe0') if on else ('#38343f', '#38343f'); X = x0 + 17; r(X - 9, 16, 18, 3, a); [r(X + s * (9 - i) - (0 if s > 0 else 1), 17 - i, 2, 1, b) or r(X + s * (9 - i) - (0 if s > 0 else 1), 17 + i, 2, 1, b) for i in range(7)]
        return c
    return f
HGW, HGH = 330, 214
def house(k):
    """내년에 뿌릴 씨앗을 둔 유리 온실. 1: 열차가 들이받은 뒤"""
    def f():
        c = D(HGW, HGH); r = c.r; Y, X = np.mgrid[:HGH, :HGW].astype(float); top = 60 - 46 * np.sin(np.clip(X / HGW, 0, 1) * np.pi) ** .8; in_ = Y > top; GLS = ['#2d5a54', '#3f756a', '#5a9684', '#8cc2a4', '#d6f0cc']; c.mask(in_, GLS[0]); c.mask(in_ & (((X * .8 + Y) // 46) % 3 == 0), GLS[1])
        for y0 in (110, 152): r(14, y0, HGW - 28, 6, K0); r(14, y0 + 1, HGW - 28, 4, WO[4]); r(14, y0 + 1, HGW - 28, 1, WO[6])
        g = np.random.default_rng(5)
        for y0, L in ((110, range(20, HGW - 30, 22)), (152, range(26, HGW - 34, 26))):
            for i, x in enumerate(L):
                if k and x > 0 and (i * 5 + y0) % 7 < 5: continue
                if y0 == 110: r(x, y0 - 24, 16, 24, K0); r(x + 1, y0 - 23, 14, 22, GLS[2]); h = int(g.integers(8, 18)); r(x + 1, y0 - 1 - h, 14, h, WH[int(g.integers(1, 5))]); r(x + 1, y0 - 1 - h, 14, 2, WH[0]); r(x + 2, y0 - 27, 12, 4, '#8a4a3a')                                     # 유리병에 든 씨앗
                else: s = sacks(0)(); c.put(s.a[:, 6:32], x, y0 - 28)
        if not k: [c.put(sacks(1)(), x, HGH - 58) for x in (24, 120, 216)]
        for x in range(0, HGW, 47): m = np.abs(X - x - 1) < 2.4; c.mask(m & in_, K0); c.mask((np.abs(X - x - 1) < 1.2) & in_, IV[3])
        for y in (66, 118, 160): r(0, y, HGW, 4, K0); r(0, y + 1, HGW, 2, IV[3])
        c.mask((Y > top - 4) & (Y < top + 3), K0); c.mask((Y > top - 2.6) & (Y < top + 1), IV[4]); r(0, HGH - 8, HGW, 8, K0); r(1, HGH - 7, HGW - 2, 6, IV[2]); r(1, HGH - 7, HGW - 2, 1, IV[4]); m = in_ & (((X + Y * .7) % 94) < 5) & (Y < HGH - 10) & (X > 4) & (X < HGW - 4); c.mask(m & (Y % 47 > 8) & (X % 47 > 5), GLS[3])
        if k:                                                                                                                      # 깨진 유리: 뼈대만 남고 가장자리에 조각이 박혀 있다
            g = np.random.default_rng(23); cut = np.zeros((HGH, HGW), bool); rows = [0, 68, 120, 162, HGH - 8]                          # 유리 한 칸마다 모서리에 뾰족한 조각만 남긴다
            for i in range(7):
                for j in range(4):
                    x0, x1, y0, y1 = i * 47 + 3, min(HGW, i * 47 + 46), rows[j] + 3, rows[j + 1] - 1; P = in_ & (X >= x0) & (X <= x1) & (Y >= y0) & (Y <= y1); far = i >= 5 and j != 2 or (i, j) == (6, 2)
                    if far and g.random() < .7: continue
                    keep = np.zeros_like(P)
                    for cx, cy in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
                        if g.random() < (.8 if i > 3 or not i else .5): a, b = g.integers(9, 30), g.integers(8, 34); keep |= np.abs(X - cx) / a + np.abs(Y - cy) / b < 1
                    cut |= P & ~keep
            cut |= (X < 186) & (Y < 164) & (X > 4) | (Y < 66) & (X < 200) | (np.abs(Y - top) < 5) & (X > 264) & (X < 296)                                              # 지붕은 열차가 지나간 데까지 통째로 내려앉았다
            [cut.__ior__((np.abs(X - x) < 3) & (Y > a) & (Y < b)) for x, a, b in ((95, 0, HGH - 8), (142, 0, 160), (48, 0, 160), (188, 0, 118), (235, 122, 206))]; [cut.__ior__((np.abs(Y - y - 2) < 3) & (X > a) & (X < b)) for y, a, b in ((66, 0, 200), (118, 0, 236), (160, 0, 186))]
            c.a[cut] = 0; e = np.pad(cut, 1); e = (e[:-2, 1:-1] | e[2:, 1:-1] | e[1:-1, :-2] | e[1:-1, 2:]) & (c.a[..., 3] > 0) & (np.abs(X % 47 - 1) > 3) & (np.min([np.abs(Y - y - 2) for y in (66, 118, 160)], 0) > 3); c.a[e, :3] = rgb(GLS[4]); [(c.ln(x0, y0, x1, y1, K0, 6), c.ln(x0 + 1, y0 + 1, x1 + 1, y1 + 1, col, 3)) for x0, y0, x1, y1, col in ((201, 16, 190, 58, IV[4]), (190, 58, 206, 104, IV[3]), (236, 118, 196, 172, WO[4]), (262, 22, 250, 60, IV[4]), (296, 40, 306, 74, IV[3]), (187, 122, 160, 160, IV[2]), (234, 160, 214, 200, IV[3]))]          # 꺾여 매달린 서까래와 한쪽이 떨어진 선반
        return c
    return f
def bed(k):
    """벽 아래를 지나는 선로 한 토막. 1: 분기점"""
    def f():
        W = 192 if not k else 250; c = D(W, 26); r = c.r; r(0, 8, W, 18, CO[0]); r(0, 9, W, 17, SO[2]); g = np.random.default_rng(8); [r(int(g.integers(0, W - 6)), int(g.integers(11, 25)), 4, 2, SO[int(g.integers(1, 5))]) for _ in range(50)]; [(r(x, 5, 18, 7, K0), r(x + 1, 6, 16, 5, WO[2]), r(x + 1, 6, 16, 1, WO[4])) for x in range(4, W - 10, 32)]; r(0, 0, W, 6, K0); r(0, 1, W, 4, MT[3]); r(0, 1, W, 1, '#f0e8d0'); r(0, 4, W, 1, MT[1]); return c
    return f
def shelf(k):
    """벽을 채운 씨앗 서랍장"""
    def f():
        W, H = 168, 206; c = D(W, H); r = c.r; r(0, 0, W, H, K0); r(1, 1, W - 2, H - 2, WO[2]); r(1, 1, W - 2, 3, WO[5]); g = np.random.default_rng(20 + k)
        for j in range(9):
            for i in range(6): x, y = 7 + i * 26, 9 + j * 21; o = g.random() < (.34 if k else .08); r(x, y, 24, 19, K0); r(x + 1, y + 1, 22, 17, WO[3] if (i + j) % 3 else WO[4]); r(x + 1, y + 1, 22, 1, WO[5]); r(x + 5, y + 4, 14, 6, IV[3]); r(x + 7, y + 6, 9 - (i * j) % 4, 1, IV[1]); r(x + 9, y + 13, 6, 3, BR[3]); o and (r(x, y, 24, 9, K0), r(x, y + 8, 24, 13, K0), r(x + 1, y + 9, 22, 11, WO[4]), r(x + 1, y + 9, 22, 2, WO[6])); o and k and (r(x + 4, y + 5, 16, 4, WH[1]), [r(x + 9 + int(g.integers(0, 6)), y + 9 + j, 2, 1, WH[int(g.integers(0, 5))]) for j in range(0, 40, 2) if y + 9 + j < H - 2])
        return c
    return f
def wreck():
    """들이받고 멈춘 기관차의 앞부분에 깔린 뼈대와 화분"""
    c = D(190, 60); r = c.r; g = np.random.default_rng(31)
    for i in range(9): x, y = int(g.integers(0, 150)), int(g.integers(20, 54)); a = g.random() * 1.4 - .7; l = int(g.integers(30, 60)); c.ln(x, y, x + l * np.cos(a), min(56, y + l * np.sin(a)), K0, 5); c.ln(x + 1, y + 1, x + 1 + l * np.cos(a), min(57, y + 1 + l * np.sin(a)), IV[3 if i % 2 else 2], 2)
    for i in range(26): x, y = int(g.integers(4, 180)), int(g.integers(40, 58)); w = int(g.integers(4, 13)); [r(x + j // 2, y - j, max(1, w - j), 1, '#d6f0cc' if j == 0 else '#8cc2a4') for j in range(int(g.integers(3, 8)))]
    return c
def torn():
    """터진 포대. 낟알이 흘러나온다"""
    c = D(110, 44); s = sacks(0)(); c.put(s, 0, 16); c.r(34, 24, 9, 12, K0); g = np.random.default_rng(3); [c.r(36 + i, 43 - int(15 * (1 - i / 74) ** .8), 1, 16, WH[3]) for i in range(74)]; [c.r(36 + i, 43 - int(15 * (1 - i / 74) ** .8), 1, 2, WH[1]) for i in range(74)]; [(lambda x: c.r(x, 43 - int(g.random() * 14 * max(0, 1 - (x - 36) / 74) ** .8), 2, 1, WH[int(g.integers(0, 7))]))(int(g.integers(36, 106))) for _ in range(90)]; return c
def grains(k):
    """바닥에 흩어진 낟알"""
    def f():
        W = 200; c = D(W, 12); g = np.random.default_rng(40 + k)
        for _ in range((60, 130)[k]): x, y = int(g.integers(2, W - 4)), int(11 - abs(g.normal()) * (1.4 + k * 1.6)); y = max(0, y); c.r(x, y, 3, 2, K0); c.r(x, y, 2, 1, WH[int(g.integers(0, 4))])
        return c
    return f
def coat(k):
    """바닥에 펴 둔 작업복. k 만큼 멀쩡한 낟알이 쌓인다"""
    def f():
        c = D(96, 24); r = c.r; P = ['#1c2a38', '#2f4658', '#47687c', '#7296a4']
        for i in range(96): u = i / 95; h = 5 + int(2 * np.sin(u * 9)) + (3 if .1 < u < .22 or .78 < u < .9 else 0); r(i, 23 - h, 1, h + 1, K0); 1 < i < 94 and (r(i, 24 - h, 1, h - 1, P[1 if (i // 7) % 3 else 2]), r(i, 24 - h, 1, 1, P[3]))
        r(40, 15, 2, 8, P[0]); r(56, 15, 2, 8, P[0]); g = np.random.default_rng(2)
        if k: n = (0, 14, 30)[k]; h0 = (0, 5, 11)[k]; [(r(48 - n + i, int(19 - h0 * np.sin(i / (2 * n) * np.pi) ** .8), 1, h0 + 2, WH[3]), r(48 - n + i, int(19 - h0 * np.sin(i / (2 * n) * np.pi) ** .8), 1, 1, WH[0])) for i in range(2 * n)]; [r(48 - n + int(g.integers(2, 2 * n - 3)), 20 - int(g.integers(0, h0)), 2, 1, WH[int(g.integers(0, 6))]) for _ in range(12 * k)]
        return c
    return f
def shard(k):
    def f(): c = D(14, 14); [c.r(2 + j // (1 + k), 12 - j, max(1, 9 - j), 1, ['#e8fff4', '#a5d8c0', '#5a9684'][min(2, j // 4)]) for j in range(11)]; return c
    return f
def bossbar():
    """데메테르와 제1선별기의 체력 막대 틀. 얼굴과 낫은 원본 도트를 그대로 떼어 쓴다. 2 는 볏짚이 온몸을 감은 뒤"""
    import demeter as M, straw as S; from apollo import Sheet; Surf = lambda w, h, x, y: Sheet(w, h, x, y, (0, 0)); o = {}; crop = lambda a: a[np.nonzero(a[..., 3])[0].min():np.nonzero(a[..., 3])[0].max() + 1, np.nonzero(a[..., 3])[1].min():np.nonzero(a[..., 3])[1].max() + 1]
    for k in (1, 2):
        W, H = 149, 42; s = Surf(W, 80, W // 2, 41)
        for i in (5, 4, 3, 2, 1, 0):
            for z in (-1, 1): a = 90 + z * (16 + i * 13); r = 15 if k == 1 else 20; S.ear(s, (r * np.cos(np.radians(a)), -r * np.sin(np.radians(a)) + 4), a, 22 - i if k == 1 else 25 - i, 3.4 if k == 1 else 4.4, 0 if (i + k) % 2 else 1, 6)
        c = D(W, H); c.put(s.a[:H], 0, 0); R = GR if k == 1 else ['#271e2c', '#533129', '#8b5039', '#ce954c', '#f5d48b', '#fff2c8']
        Y, X = np.mgrid[:H, :W].astype(float); d = np.hypot(X - W // 2, Y - 27); [c.mask(d < r, col) for r, col in ((20.6, K0), (19.4, BR[2] if k == 1 else R[2]), (17.8, BR[4] if k == 1 else R[4]), (16.2, K0), (15.2, R[1] if k == 1 else '#7a1c18'))]; c.mask((d > 17.8) & (d < 19.4) & (Y > 30), BR[1] if k == 1 else R[1])
        a, _ = (M.demeter.draw(dict(fn='idle', i=0)) if k == 1 else M.demeter2.draw(M.demeter2.anims()['sweep'][0])); h = a[60:91, 118:152].copy() if k == 1 else a[33:71, 114:160].copy(); g = np.mgrid[:h.shape[0], :h.shape[1]]
        if k == 1: h[(g[1] < 9 - (g[0] > 24) * 0) & (g[0] > 14)] = 0
        else: h[(g[0] > 31) & (g[1] < 6)] = 0
        h = crop(h); c.put(h, W // 2 - h.shape[1] // 2 + 1, H - h.shape[0]); o['bossFaceG' + ('' if k == 1 else '2')] = c
        if k == 1: q = Surf(80, 80, 40, 40); M.sickle(q, (0, 0), -90); b = crop(q.a); b = b[:, ::-1]
        else: q = Surf(80, 80, 40, 40); [S.claw(q, (10, y), 180 + a, L, 4.6, y + 20, b, 0) for y, a, L, b in ((-13, 8, 26, -.3), (-4, 2, 31, -.16), (5, -4, 30, .16), (13, -12, 24, .3))]; S.wound(q, [(8, -15), (11, 0), (8, 15)], [5, 5], 4, 3); b = crop(q.a)
        j = D(38, 36); b = b[:36, :38]; j.put(b, 0, (36 - b.shape[0]) // 2); o['bossJawG' + ('' if k == 1 else '2')] = j
    for k in (1, 2):
        c = D(132, 62); T = [K0, BR[1], BR[3]] if k == 1 else ['#2a0e10', '#8f2019', '#e8743a']; gearwheel(c, 28, 40, 17, 9, T, 5, .2); gearwheel(c, 104, 40, 17, 9, T, 5, .5); gearwheel(c, 66, 34, 24, 13, T, 6); c.ds(66, 34, 16, K0); c.ds(66, 34, 14.6, BR[2]); c.ds(66, 34, 12, BR[4]); c.ds(66, 34, 10, K0); c.ds(66, 34, 8.8, '#1d2a2c' if k == 1 else '#5c0f16')
        [c.ln(66 - x, 34 - y, 66 + x, 34 + y, MT[3] if k == 1 else LT[2], 1) for x, y in ((8, 0), (0, 8), (6, 6), (6, -6))]; c.ds(66, 34, 3.4, K0); c.ds(66, 34, 2.2, YL[3] if k == 1 else '#fff0b0'); r = c.r; r(14, 54, 104, 8, K0); r(15, 55, 102, 7, WO[3]); r(15, 55, 102, 2, WO[5]); [(r(x, 53, 12, 9, K0), r(x + 1, 54, 10, 8, BR[2]), r(x + 1, 54, 10, 2, BR[4])) for x in (14, 60, 106)]; o['bossFaceS' + ('' if k == 1 else '2')] = c
        j = D(38, 36); r = j.r; r(2, 4, 34, 28, K0); r(3, 5, 32, 26, WO[3]); r(3, 5, 32, 3, WO[5]); r(3, 26, 32, 5, WO[2]); r(0, 0, 12, 36, K0); r(1, 1, 10, 34, BR[2] if k == 1 else '#b8431f'); r(1, 1, 10, 3, BR[4]); r(1, 28, 10, 7, BR[1]); [(r(4, y, 4, 4, BR[4]), r(5, y + 1, 3, 3, BR[1])) for y in (8, 20)]; o['bossJawS' + ('' if k == 1 else '2')] = j
    return o
THINGS = dict(sfTray0=tray(0), sfTray1=tray(1), sfTools=tools, hvBoard=board, sfGloves=gloves, sfHatch0=trap(0), sfHatch1=trap(1), sfLeanL1=lean(5, -1), sfLeanL2=lean(12, -1), sfLeanR1=lean(5, 1), sfLeanR2=lean(12, 1), sfHead=head, sfShaft0=shaft(0), sfShaft1=shaft(1), sfShaft2=shaft(2), sfShaft3=shaft(3), sfDrum0=drum(0), sfDrum1=drum(1), sfDrum2=drum(2), sfChute0=chute(0), sfChute1=chute(1), sfChute2=chute(2), sfFan0=fan(0), sfFan1=fan(1), sfFan2=fan(2), sfFan3=fan(3), **{f'sfSeal{k}': seal(k) for k in range(9)}, **{f'sfGrip{k}': grip(k) for k in range(5)}, sfStone0=stone(0), sfStone1=stone(1), sfStone2=stone(2), sfBelt=belt, sfBin=bin_,
    vtPortal=portal, vtFront0=front(0), vtFront1=front(1), vtFront2=front(2), vtFront3=front(3), vtLadder=ladder, vtHatch=hatch, vtSwitch0=switch(0), vtSwitch1=switch(1), vtSwitch2=switch(2), vtArrow0=arrow(0), vtArrow1=arrow(1), vtHouse0=house(0), vtHouse1=house(1), vtBed=bed(0), vtShelf0=shelf(0), vtShelf1=shelf(1), vtWreck=wreck, vtTorn=torn, vtGrain0=grains(0), vtGrain1=grains(1), vtCoat0=coat(0), vtCoat1=coat(1), vtCoat2=coat(2), vtShard0=shard(0), vtShard1=shard(1))
def items(): return {**{k: f() for k, f in THINGS.items()}, **bossbar()}
if __name__ == '__main__': import sys; show(items(), sys.argv[1], sys.argv[2:], '#38313c')
