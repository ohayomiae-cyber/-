"""데메테르의 권능 〈가을걷이〉: 볏짚을 꼬아 만든 거대한 낫과, 매달릴 온실 뼈대. 좌표는 도트(D). 낫은 오른쪽으로 달리는 모습으로 그린다.
데메테르의 거신과 같은 결이다: 굵은 볏짚 다발이 몸을 비스듬히 감고, 안쪽 날만 하얗게 여문 짚으로 벼려져 있다."""
import numpy as np
from hospital import D

INK = '#170f1a'; COIL = ('#533129', '#795032', '#b57e3e', '#dfa957', '#f5d28b'); EDGE = ('#986739', '#edd2a8', '#fff6dc'); LOOSE = ('#b57e3e', '#dfa957', '#edbd70', '#f5d28b')
TEAL = ('#0f0b1c', '#2d5a54', '#3f756a', '#5a9684', '#8cc2a4'); BONE = ('#796253', '#b0997a', '#d8c6a0', '#fef0c9')
def rim(on): q = np.pad(on, 1); return (q[2:, 1:-1] | q[:-2, 1:-1] | q[1:-1, 2:] | q[1:-1, :-2]) & ~on
def spline(P, n=360):
    """점들을 부드럽게 잇는다"""
    P = np.array(P, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]; t = np.linspace(0, 1, n // (len(P) - 3), endpoint=False)[:, None]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    q = np.vstack([*out, P[-2]]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; k = np.linspace(0, s[-1], n); return np.c_[np.interp(k, s, q[:, 0]), np.interp(k, s, q[:, 1])], s[-1]
def field(W, H, P):
    """도트마다 가장 가까운 등줄기의 자리 u(0~1)와, 거기서 벗어난 거리(안쪽이 +)"""
    q, L = spline(P); Y, X = np.mgrid[:H, :W].astype(float); d = np.full((H, W), 1e9); at = np.zeros((H, W), int)
    for i, (x, y) in enumerate(q): e = np.hypot(X + .5 - x, Y + .5 - y); m = e < d; d[m] = e[m]; at[m] = i
    t = np.gradient(q, axis=0); t /= np.hypot(*t.T)[:, None]; dx, dy = X + .5 - q[at, 0], Y + .5 - q[at, 1]; return at / (len(q) - 1), t[at, 0] * dy - t[at, 1] * dx, L, q, t, d
def straws(c, q, t, n, seed, back, k, wind):
    """등 쪽으로 삐져나와 바람에 끌리는 낱짚"""
    g = np.random.default_rng(seed); w = np.random.default_rng(seed * 7 + wind)
    for _ in range(n):
        i = int(g.integers(4, int(len(q) * .82))); h = back(i / len(q)); x, y = q[i] + np.array([t[i, 1], -t[i, 0]]) * h * .8; l = int(g.integers(7, 20) * k); a = np.radians(180 + g.uniform(-34, 26) + w.uniform(-12, 12)); col = LOOSE[int(g.integers(0, 4))]; pts = [(x + np.cos(a) * j, y - np.sin(a) * j + (j / 11) ** 2) for j in range(l)]
        for X, Y in pts: c.r(round(X) - 1, round(Y) - 1, 3, 3, INK)
        for X, Y in pts: c.r(round(X), round(Y), 1, 1, col)
def scythe(W, H, P, back, edge, grip, seed, i, form=1.):
    """P: 등줄기(손잡이 → 날끝), back · edge: 그 자리의 등 쪽 · 날 쪽 두께, grip: 손잡이가 끝나고 날이 시작하는 u, form: 다 꼬인 정도"""
    c = D(W, H); u, v, L, q, t, d = field(W, H, P); B, E = back(u), edge(u); g = np.random.default_rng(seed); r = np.random.default_rng(seed + i).random((H, W)); straws(c, q, t, int(46 * form) + 8, seed, back, .7 + form * .5, i)
    b, e = np.clip(v / np.maximum(B, .01), -1, 0), np.clip(v / np.maximum(E, .01), 0, 1); on = (v > -B) & (v < E) & (d < np.where(v < 0, B, E) + .8); blade = on & (v > E * .36) & (u > grip); w = L / 13                                                        # 다발 하나의 폭
    phase = u * w + (v / 15) + .12 * np.sin(u * 40); s = np.floor(phase); f = phase - s; lit = g.random(200)[s.astype(int) % 200]
    if form < 1: miss = g.random(200)[s.astype(int) % 200] > .25 + form * .75; on &= ~(miss & (np.abs(f - .5) < .42 - form * .2)); blade &= on & (g.random(90)[(u * 60).astype(int)] < form)
    c.mask(rim(on), INK); c.mask(on, COIL[2]); c.mask(on & (f > .52), COIL[3]); c.mask(on & (f > .76) & (b > -.62) & (lit > .3), COIL[4]); c.mask(on & (f < .3), COIL[1]); c.mask(on & (f < .12), COIL[0]); c.mask(on & (b < -.74) & (f < .6), COIL[1])
    grain = np.sin(v * 2.1 + s * 1.7) > .72; c.mask(on & grain & (f > .3) & (f < .74), COIL[1])                                         # 다발 안의 짚 결
    k = np.floor(u * L / 5 - v / 7); tooth = (u * L / 5 - v / 7) - k; c.mask(blade, EDGE[0]); m = blade & (v > E * .36 + 1.6); c.mask(m, EDGE[1]); c.mask(m & (tooth < .2), EDGE[0]); c.mask(blade & (v > E - 3.4), EDGE[2]); c.mask(blade & (v < E * .36 + 1.2), COIL[0])          # 안쪽 날
    for z in (grip * .45, grip, grip + (1 - grip) * .34, grip + (1 - grip) * .62):                                                        # 매듭
        n = on & (np.abs(u - z) * L < 4.2) & (v < E * .5) & (form > .6); c.mask(n, '#67372f'); c.mask(n & (np.abs(u - z) * L < 2.4), '#9d4d39'); c.mask(n & (np.abs(u - z) * L < 2.4) & ((v + (u - z) * L).astype(int) % 4 == 0), '#edbd70')
    return c
taper = lambda a, b, p=1.: lambda u: a + (b - a) * np.clip(u, 0, 1) ** p
def prof(g, stem, fat, tip=0):
    """손잡이는 가늘고, 날은 뿌리에서 부풀었다가 끝에서 뾰족해진다"""
    def f(u): k = np.clip((u - g) / (1 - g), 0, 1); return np.where(u < g, stem * (.72 + .28 * np.clip(u / max(g, .01), 0, 1)), (stem + (fat - stem) * (lambda q: q * q * (3 - 2 * q))(np.clip(k * 3, 0, 1))) * np.clip(1 - k, 0, 1) ** .62 + tip * (1 - k))
    return f
def low(i, form=1.):
    """발목 높이로 눕혀 달리는 낫"""
    o = [0, 1, 0, -1][i % 4]; return scythe(214, 62, [(16, 10 + o), (42, 23), (70, 27), (120, 24), (170, 35), (208, 55)], prof(.24, 6, 14), prof(.24, 6, 23), .24, 11, i, form)
def high(i, form=1.):
    """머리 위를 훑는 낫. 날이 아래를 본다"""
    o = [0, 1, 0, -1][i % 4]; return scythe(218, 140, [(18, 112 + o), (24, 70), (56, 32), (112, 24), (168, 60), (210, 132)], prof(.2, 8, 16), prof(.2, 8, 26), .2, 23, i, form)
def full(i, form=1.):
    """바닥부터 머리 위까지 선 낫"""
    o = [0, 1, 0, -1][i % 4]; return scythe(212, 178, [(20, 156 + o), (42, 166), (60, 140), (58, 92), (86, 42), (138, 20), (206, 38)], prof(.2, 8, 17), prof(.2, 8, 27), .2, 37, i, form)
def rib():
    """천장에 매달린 온실 뼈대 한 토막. 가운데에 굽은 고리가 있고 깨진 유리가 남아 있다"""
    c = D(92, 48)
    for x in (12, 78): c.r(x - 1, 0, 4, 26, INK); c.r(x, 0, 2, 26, TEAL[1]); [c.r(x, y, 2, 2, TEAL[3]) for y in range(1, 24, 5)]                                              # 당김줄
    for pts, col in ((((8, 27), (20, 27), (14, 40)), '#3f756a'), (((26, 27), (38, 27), (34, 34)), '#5a9684'), (((60, 27), (76, 27), (72, 44), (66, 33)), '#3f756a')):
        Y, X = np.mgrid[:48, :92]; m = np.ones((48, 92), bool); P = np.array(pts, float)
        for a, b in zip(P, np.roll(P, -1, 0)): m &= (b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0]) >= 0
        c.mask(rim(m), INK); c.mask(m, col); c.mask(m & ((X + Y) % 11 < 2), '#8cc2a4')
    c.r(2, 20, 88, 8, INK); c.r(3, 21, 86, 6, BONE[2]); c.r(3, 21, 86, 2, BONE[3]); c.r(3, 25, 86, 2, BONE[1]); [c.r(x, 23, 2, 2, BONE[0]) for x in range(8, 88, 12)]; c.r(0, 18, 5, 12, INK); c.r(1, 19, 3, 10, BONE[1]); c.r(87, 18, 5, 12, INK); c.r(88, 19, 3, 10, BONE[1])
    Y, X = np.mgrid[:48, :92]; r = np.hypot(X - 45.5, Y - 33.5); c.mask((r < 10.4) & (r > 4.2), INK); c.mask((r < 9.3) & (r > 5.3), BONE[2]); c.mask((r < 9.3) & (r > 7.6) & (Y < 32), BONE[3]); c.mask((r < 6.6) & (r > 5.3) & (Y > 34), BONE[1]); c.r(40, 19, 12, 9, INK); c.r(41, 20, 10, 7, BONE[1]); c.r(41, 20, 10, 2, BONE[3]); c.r(45, 23, 2, 2, INK)
    return c
FORM = (.18, .5, .8)
THINGS = {**{f'rp{n}{i}': (lambda f=f, i=i: f(i)) for n, f in (('Low', low), ('High', high), ('Full', full)) for i in range(4)}, **{f'rp{n}F{i}': (lambda f=f, i=i: f(i, FORM[i])) for n, f in (('Low', low), ('High', high), ('Full', full)) for i in range(3)}, 'vtRib': rib}
def items(): return {k: f() for k, f in THINGS.items()}
if __name__ == '__main__':
    from farmyard import show; import sys; show(items(), sys.argv[1])
