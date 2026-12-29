"""종자 보관고의 사고 장면. 위에서 내려다본 분기기, 데메테르가 세우는 짚 울타리, 떨어지는 병과 포대, 쏟아진 씨앗. 좌표는 도트."""
import numpy as np
from pix import *
from hospital import D
from street import K0, MT, BIG, SML
from farm import CO, SO, WH
from farmyard import GR, IV, YL, hazard, label, sacks
from mill import BR, WO
from harvest import Page
from straw import band, claw, ear, wisp

# ── 위에서 본 분기기. 위쪽 굴에서 내려온 선로가 왼쪽(사람)과 오른쪽(온실)으로 갈라진다 ──
FW, FH, FX = 300, 178, 150
def way(side, n=260):
    """선로 가운데를 지나는 점들. side: -1 왼쪽, 1 오른쪽"""
    t = np.linspace(0, 1, n); a = np.c_[np.full(n, FX), -20 + 72 * t]; P = np.array([(FX, 52), (FX, 108), (FX + side * 62, 128), (FX + side * 172, 176)], float); t = t[1:, None]; b = P[0] * (1 - t) ** 3 + P[1] * 3 * t * (1 - t) ** 2 + P[2] * 3 * t * t * (1 - t) + P[3] * t ** 3; return np.r_[a, b]
def along(side, W=FW, H=FH):
    """칸마다 선로를 따라간 거리와 옆으로 벗어난 거리"""
    S = way(side); T = np.gradient(S, axis=0); T /= np.hypot(*T.T)[:, None]; l = np.r_[0, np.cumsum(np.hypot(*np.diff(S, axis=0).T))]; Y, X = np.mgrid[:H, :W].astype(float); d = np.hypot(X[..., None] - S[:, 0], Y[..., None] - S[:, 1]); k = d.argmin(-1); return l[k], (X - S[k, 0]) * -T[k, 1] + (Y - S[k, 1]) * T[k, 0], d.min(-1)
def fork(k):
    """k 0: 왼쪽으로 이어졌다, 1: 넘어가는 중, 2: 오른쪽으로 이어졌다"""
    def f():
        c = D(FW, FH); r = c.r; Y, X = np.mgrid[:FH, :FW]; g = np.random.default_rng(12); c.mask(np.ones((FH, FW), bool), SO[1]); [r(int(g.integers(0, FW)), int(g.integers(0, FH)), int(g.integers(2, 5)), 2, SO[int(g.integers(0, 4))]) for _ in range(900)]
        L, R = along(-1), along(1); near = np.minimum(L[2], R[2]); c.mask((near < 27) & ((X * 7 + Y * 13) % 11 < 5), SO[3]); c.mask((near < 27) & ((X * 5 + Y * 3) % 17 < 2), SO[4])
        for u, v, d in (L, R): out = Y > 92; m = (np.abs(v) < 19) & (d < 20) & (u % 15 < 7) & out; c.mask(m, K0); m = (np.abs(v) < 18) & (d < 19) & ((u - 1) % 15 < 5) & out; c.mask(m, WO[2]); c.mask(m & ((u - 1) % 15 < 1.4), WO[4])
        for y in range(-4, 90, 15): w = 19 + int(max(0, y - 56) * .9); r(FX - w, y, 2 * w, 7, K0); r(FX - w + 1, y + 1, 2 * w - 2, 5, WO[2]); r(FX - w + 1, y + 1, 2 * w - 2, 1, WO[4])                  # 갈라지는 곳의 침목은 길게 하나로 받친다
        split = 74; way_ = {0: -1, 1: 0, 2: 1}[k]
        for (u, v, d), side in sorted(((L, -1), (R, 1)), key=lambda q: q[1] == way_):
            on = side == way_; w = np.abs(np.abs(v) - 10); m = (w < 2.6) & (d < 14)
            if not on: m &= (Y < split - 12) | (Y > split + 22)                                                                         # 떨어져 나간 날 자리가 비어 보인다
            c.mask(m, K0); c.mask(m & (w < 1.6), '#fff0b0' if on else MT[2]); c.mask(m & (v * side > 0) & (w < .7), '#ffffff' if on else MT[3])
        r(FX + 24, split - 6, 40, 20, K0); r(FX + 25, split - 5, 38, 18, '#8a2a34'); r(FX + 25, split - 5, 38, 3, '#e8685a'); x = FX - 12 + {0: -5, 1: 0, 2: 5}[k]; r(x, split + 1, FX + 26 - x, 5, K0); r(x + 1, split + 2, FX + 24 - x, 3, MT[4]); c.ds(FX + 44, split + 4, 5, K0); c.ds(FX + 44, split + 4, 3.6, '#4ad08a' if k == 2 else '#e0463a')
        for i, (x, y) in enumerate(((52, 132), (31, 136), (15, 154))):                                                                    # 왼쪽 선로 위에 선 사람 셋: 위에서 본 어깨와 작업모
            c.ds(x, y + 3, 10.4, K0); c.ds(x, y + 3, 9.2, '#4a7a9a'); r(x - 8, y + 3, 17, 2, YL[3]); c.ds(x, y, 7, K0); c.ds(x, y, 5.8, '#e4e7df' if i else '#3f8a5a'); c.ds(x - 1, y - 1, 2.6, '#ffffff' if i else '#86c89a')
        x, y = 236, 122; r(x, y, 74, 60, K0); r(x + 2, y + 2, 72, 58, '#3f756a'); [r(x + 2 + i, y + 2, 9, 58, '#5a9684') for i in (8, 44)]; [r(x + i, y, 3, 60, IV[4]) for i in (0, 24, 48)]; [r(x, y + j, 74, 3, IV[4]) for j in (0, 27, 54)]; [c.ds(x + 14 + (i % 3) * 24, y + 15 + (i // 3) * 27, 6, IV[3]) for i in range(6)]          # 오른쪽 선로 끝을 막고 있는 온실의 유리 지붕
        for s, X0, col in (('사람 있음', 8, '#a83440'), ('내년 종자', 232, GR[2])): r(X0, 100, 60, 17, K0); r(X0 + 1, 101, 58, 15, col); c.tx(s, X0 + 30, 104, '#fef0c9', SML)
        return c
    return f
def roof(kind, deg):
    """위에서 본 기관차(0)와 짐차(1). deg: 아래쪽을 기준으로 오른쪽으로 튼 각도"""
    def f():
        W = 124; c = D(W, W); Y, X = np.mgrid[:W, :W].astype(float); t = np.radians(deg); X, Y = X - W / 2 + .5, Y - W / 2 + .5; u = X * np.sin(t) + Y * np.cos(t); v = X * np.cos(t) - Y * np.sin(t); L = 46 if kind == 0 else 40; box = lambda a, b, w0, w1: (u > a) & (u < b) & (v > w0) & (v < w1); q = lambda m, col: c.mask(m, col)
        q(box(-L - 1, L + 1, -20, 20), K0); [(q(box(-L, L, a, a + 6), MT[1]), q(box(-L, L, a, a + 6) & (u % 5 < 2), MT[3])) for a in (-19, 13)]                                       # 양옆으로 나온 무한궤도
        q(box(-L, L, -13, 13), K0); q(box(-L + 1, L - 1, -12, 12), GR[2] if kind == 0 else WO[3])
        if kind: q(box(-L + 4, L - 4, -9, 9), K0); q(box(-L + 5, L - 5, -8, 8), WH[3]); q(box(-L + 5, L - 5, -8, 8) & (np.hypot(u % 13 - 6, v) < 5), WH[1])
        else: q(box(-L + 1, L - 1, -12, -9), GR[4]); q(box(-6, 26, -15, 15), K0); q(box(-5, 25, -14, 14), GR[3]); q(box(-5, 25, -14, -11), GR[5]); q(box(2, 14, -4, 4), YL[3]); [q(box(a, a + 3, -9, 9), GR[0]) for a in range(-38, -10, 7)]; q(box(28, 44, -9, 9), GR[1]); q(box(L - 5, L, -12, 12) & (v % 8 < 4), YL[3]); [q(np.hypot(u - L + 1, v - s) < 4, '#ffffff') for s in (-8, 8)]
        return c
    return f

# ── 데메테르가 온실 앞에 세우는 짚 울타리 ──
def wall(k):
    """0, 1: 자란다, 2: 다 자랐다, 3: 열차에 밀려 휜다, 4: 터져 밑동만 남는다"""
    def f():
        W, H = 150, 168; s = Page(W, H, 70, 160); h = (34, 82, 132, 118, 26)[k]; push = (0, 0, -6, 34, 26)[k]; g = np.random.default_rng(6); n = 9
        def stem(i, tone): x = -30 + i * 7.4 + (tone > 1) * 3; q = h * (.82 + .18 * ((i * 5) % 4) / 3); sway = (i % 3 - 1) * 5; tip = (x + push + sway, -q); mid = (x + push * .28 - sway * .8, -q * .52); return x, mid, tip
        for i in range(n): x, mid, tip = stem(i, 2.4); band(s, [(x + 3, 2), (mid[0] + 3, mid[1]), (tip[0] + 5, tip[1] + 7)], 4.2, 60 + i, 2.2, (1, .4))
        if 0 < k < 4:                                                            # 엇갈려 묶은 가닥
            for j, y in enumerate((.24, .5, .74)): b = push * y * y; e = 10 if j % 2 else -10; band(s, [(-36 + b, -h * y + e), (b * 1.1, -h * y), (36 + b, -h * y - e)], 4, 90 + j, .8, (.5, .5))
        for i in range(n):
            x, mid, tip = stem(i, 0); band(s, [(x, 2), mid, tip], 3.6, 30 + i, (i * 7 % 3) * .5, (1, .34)); d = 90 - (push * .7 if k > 2 else -4) + (i % 3 - 1) * 9
            if k in (1, 2, 3): ear(s, tip, d, 15 + i % 3 * 2, 3, i % 2)
        if k == 4: [claw(s, (-26 + i * 8, -10 - (i * 7) % 12), 60 - (i * 23) % 80, 20, 2.6, 70 + i, .3, i % 2) for i in range(7)]; [wisp(s, (-20 + i * 14, -14), (6 + i * 18, -30 - (i * 11) % 14), 80 + i, 5) for i in range(4)]
        s.a[160:] = 0; c = D(W, H); c.a = s.a; return c
    return f

# ── 떨어지고 깨지는 것 ──
def tilt(a, deg):
    """도트 그림을 돌린다. 돌린 자리마다 가장 가까운 도트를 그대로 가져온다"""
    h, w = a.shape[:2]; n = int(np.hypot(h, w)) + 3; Y, X = np.mgrid[:n, :n].astype(float); X, Y = X - n / 2 + .5, Y - n / 2 + .5; t = np.radians(deg); x = np.floor(X * np.cos(t) - Y * np.sin(t) + w / 2).astype(int); y = np.floor(X * np.sin(t) + Y * np.cos(t) + h / 2).astype(int); ok = (x >= 0) & (x < w) & (y >= 0) & (y < h); o = np.zeros((n, n, 4), np.uint8); o[ok] = a[y[ok], x[ok]]; ys, xs = np.nonzero(o[..., 3]); return o[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def jar(deg):
    """씨앗이 든 유리병. 온실 선반에 놓인 것과 같은 그림이다"""
    def f(): c = D(16, 27); r = c.r; r(0, 3, 16, 24, K0); r(1, 4, 14, 22, '#5a9684'); r(1, 13, 14, 13, WH[2]); r(1, 13, 14, 2, WH[0]); r(2, 0, 12, 4, '#8a4a3a'); r(3, 6, 2, 16, '#8cc2a4'); a = tilt(c.a, deg) if deg else c.a; o = D(a.shape[1], a.shape[0]); o.a = a.copy(); return o
    return f
def sign(deg):
    """온실에 걸려 있던 이름판"""
    def f(): c = D(72, 17); label(c, '내년 종자', 0, 0, 72); a = tilt(c.a, deg) if deg else c.a; o = D(a.shape[1], a.shape[0]); o.a = a.copy(); return o
    return f
def fallen():
    """떨어져 두 동강 난 이름판. 씨앗 더미에 비스듬히 박혀 있다"""
    c = D(72, 17); label(c, '내년 종자', 0, 0, 72); L, R = c.a[:, :34].copy(), c.a[:, 36:].copy(); L[:, 33] = (*rgb(K0), 255); [L.__setitem__((slice(j, j + 1), slice(34 - (j * 5) % 7, 34)), 0) for j in range(17)]; [R.__setitem__((slice(j, j + 1), slice(0, (j * 5) % 7)), 0) for j in range(17)]; o = D(96, 34); a, b = tilt(L, 17), tilt(R, -11); o.put(a, 2, 32 - a.shape[0]); o.put(b, 48, 33 - b.shape[0]); return o
def pile(k):
    """선반에서 쏟아진 씨앗 더미. 유리 조각과 깨진 병이 섞여 있다"""
    def f():
        W, h0 = ((84, 17), (128, 27), (176, 38))[k]; H = h0 + 4; c = D(W, H); g = np.random.default_rng(70 + k); x = np.arange(W); u = (x + .5) / W; top = h0 * np.sin(u * np.pi) ** 1.25 * (1 + .07 * np.sin(u * 19 + k)); Y, X = np.mgrid[:H, :W]; y = H - 1 - Y; m = y < top[X]; c.mask(y < top[X] + 1.4, K0); c.mask(m, WH[4]); c.mask(m & (y > top[X] - 3), WH[1]); c.mask(m & (y <= top[X] - 3) & (y > top[X] - 9), WH[2]); c.mask(m & (y < 4) & (y < top[X] - 6), WH[5]); n = g.random((H, W)); c.mask(m & (n < .1), WH[0]); c.mask(m & (n > .1) & (n < .2), WH[5]); c.mask(m & (n > .96), WH[6])
        for _ in range(4 + k * 4):                                               # 박힌 유리 조각
            i = int(g.integers(W * .16, W * .84)); b = H - 1 - int(top[i] * g.uniform(.35, 1)); z = int(g.integers(5, 11)); s = 1 if g.random() < .5 else -1; [c.r(i + s * j // 2, b - j, max(1, (z - j) // 2 + 1), 1, K0 if j in (0, z - 1) else '#d6f0cc' if j > z // 2 else '#8cc2a4') for j in range(z)]
        if k: a = tilt(jar(0)().a[4:], 68); c.put(a, int(W * .3), H - 3 - int(top[int(W * .3)] * .8) - a.shape[0] // 2) if H - 3 - int(top[int(W * .3)] * .8) - a.shape[0] // 2 >= 0 else 0
        return c
    return f
def crack(k):
    """유리 한 칸에 간 금. 0 → 1 로 번진다"""
    def f():
        c = D(94, 146); g = np.random.default_rng(9); o = (26, 74)
        for i in range(9 + 5 * k):
            a = i * 2.4 + g.random() * .5; p = np.array(o, float); L = (16, 38)[k] * (.6 + .8 * g.random())
            for j in range(4 + 2 * k): q = p + L / 4 * np.array([np.cos(a), np.sin(a) * 1.3]); c.ln(p[0], p[1], q[0], q[1], '#d6f0cc' if j % 3 else '#ffffff', 1); p = q; a += (g.random() - .5) * 1.1
        return c
    return f
THINGS = dict(vtFork0=fork(0), vtFork1=fork(1), vtFork2=fork(2), **{f'vtRoof{i}': roof(0, a) for i, a in enumerate((0, 16, 32, 48, 64))}, **{f'vtCar{i}': roof(1, a) for i, a in enumerate((0, 16, 32, 48, 64))}, **{f'vtWall{k}': wall(k) for k in range(5)}, vtJar0=jar(0), vtJar1=jar(40), vtJar2=jar(90), vtJar3=jar(140), vtSign0=sign(0), vtSign1=sign(-14), vtSign2=sign(-38), vtSign3=fallen, vtPile0=pile(0), vtPile1=pile(1), vtPile2=pile(2), vtCrack0=crack(0), vtCrack1=crack(1))
def items(): return {k: f() for k, f in THINGS.items()}
if __name__ == '__main__': from mill import show; import sys; show(items(), sys.argv[1], sys.argv[2:], '#38313c')
