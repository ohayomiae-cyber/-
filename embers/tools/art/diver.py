"""5스테이지 중간보스: 계류장의 잠수부. 황동 잠수모와 납 신발, 등 뒤의 공기 호스. 옷 속에는 물과 공기뿐이고 사람은 없다.
(0, 0) = 두 발 사이의 바닥, 바라보는 쪽이 +x. 붓은 figure.py"""
import numpy as np
from figure import *
from charon import ik, unit, ang, IRON
from rivermobs import ell
K_ = '170f1a'
CV = ['11181d', '263432', '41504a', '64725f', '8d987c', 'c0c49c']                       # 물 먹은 캔버스 천
BR = ['20120e', '5c3617', '98632b', 'd0963f', 'f3cb6a', 'fff4be']                       # 황동
RB = ['170d11', '391b1d', '612e2a', '8d4a3a', 'b87558']                                 # 고무
PB = ['12161e', '2b343f', '4c5966', '7b8a95', 'b4c1c5']                                 # 납
GL = {0: ['070d12', '0d1c24', '16303a', '2a4e58', '7ea6a4'], 1: ['06161a', '0f3c42', '218280', '62d2ba', 'e2fff0'], 2: ['1c0a0a', '6a1c14', 'd2481e', 'ffa23c', 'fff3c4']}          # 유리창: 꺼짐, 켜짐, 겨눔
W, H, OX, OY = 340, 236, 160, 196
TH = dict(th=(.1, .34, .6, .82, .95))
def lay(p, F, ramp, inside=None, line=None, **k):
    t, on = F.tones(**{**TH, **k}); T, M = p.down(t, on, len(ramp), F.at); M = M if inside is None else M & p.inside(inside); p.put(p.calm(T, M, 2), M, ramp, line or ramp[0]); return M
def folds(F, a, b, w, n=3, h=2.2, s=1):
    """관절에 몰린 천의 주름"""
    a, b = V(*a), V(*b); d = unit(b - a); m = V(-d[1], d[0]) * s
    for i in range(n): c = mix(a, b, (i + .5) / n); F.cord([c - m * w + d * w * .28, c + d * 0, c + m * w - d * w * .32], [(0, .6), (.45, 2.1), (1, .7)], h)
def boot(p, a, deg, near=1):
    """납 신발. a = 발목, deg = 발끝이 들린 각도. 바닥은 발목에서 17 아래"""
    f = U(deg); u = V(f[1], -f[0]); Q = lambda x, y: V(*a) + f * x + u * y; F = Flesh(p); F.tube([Q(0, 7), Q(0, -3), Q(1, -8)], [(0, 8), (.5, 8.8), (1, 9.6)], 0, k=3, tall=.8); F.lump(Q(-3, -8.4), 9, 7.4, deg, 0, 7); F.tube([Q(0, -6), Q(9, -9)], [(0, 9), (1, 7.4)], 0, k=3); folds(F, Q(0, 5), Q(1, -5), 9.4, 2); lay(p, F, RB, [Q(-24, 6), Q(24, 6), Q(24, -30), Q(-24, -30)])
    T = Flesh(p); T.lump(Q(14, -9.4), 9.4, 6.8, deg - 4, 0, 6.6, k=2); T.cord([Q(7, -4), Q(9.4, -9), Q(8, -15)], 1.6, 2.); lay(p, T, BR, [Q(6, 8), Q(30, 8), Q(30, -13), Q(6, -13)])
    s = [Q(-13.6, -11.4), Q(23.4, -11.4), Q(24.4, -17), Q(-14.2, -17)]; p.fill(s, PB[0]); p.fill([Q(-12.8, -12), Q(22.8, -12), Q(23.6, -16.2), Q(-13.4, -16.2)], PB[2]); p.line(PB[4], Q(-12.4, -12.4), Q(22.4, -12.4)); p.line(PB[1], Q(-13, -15.8), Q(23.2, -15.8)); [p.line(PB[0], Q(x, -12.6), Q(x, -16)) for x in (-3, 9)]
    for x in (-6.4, 3.6): S = Flesh(p); S.tube([Q(x - 2, -11.4), Q(x + .6, -4.6), Q(x + 4.6, -2)], 1.7, 3, k=1); lay(p, S, BR[:4], line=RB[0])
    p.dot(*Q(4.6, -3.4), BR[5], 2, 2)
def leg(p, h, a, side=1, near=1, w=1.):
    """헐렁한 바지통. h = 엉덩관절, a = 발목"""
    h, a = V(*h), V(*a); k = ik(h, a, 27, 26, side); u, q = unit(k - h), unit(a - k); F = Flesh(p); F.tube([h, mix(h, k, .5), k, mix(k, a, .5), a - q * 2], [(0, 14.4 * w), (.3, 14 * w), (.55, 12.4 * w), (.8, 12.6 * w), (1, 10 * w)], 0, k=4, tall=.8); folds(F, mix(h, k, .66), mix(k, a, .3), 12.4 * w, 3); folds(F, mix(k, a, .62), a - q * 1, 11 * w, 3, s=-1); folds(F, h + u * 4, mix(h, k, .5), 13 * w, 2, 1.6, s=-1); lay(p, F, CV if near else [CV[0], CV[0], CV[1], CV[2], CV[3], CV[3]]); return k
def mitt(p, w, a, k=1., grip=0., near=1, side=1):
    """세 손가락 고무장갑. w = 손목, a = 손이 뻗은 각도, grip = 쥔 정도"""
    f = U(a); n = V(f[1], -f[0]) * side; w = V(*w); C = RB if near else RB[:3] + [RB[2], RB[2]]
    for i, o in ((2, -4.2), (1, 0), (0, 4.2)): s = w + f * 7 * k + n * o * k; q, e = U(a - side * grip * 74 + side * (1 - i) * 9), U(a - side * grip * 160 + side * (1 - i) * 6); K = Flesh(p); K.tube([s, s + q * 6.4 * k, s + q * 6.4 * k + e * 6 * k], [(0, 3.3 * k), (.6, 3.2 * k), (1, 2.6 * k)], 0, k=1); lay(p, K, C)
    F = Flesh(p); F.tube([w - f * 3 * k, w + f * 3 * k, w + f * 8.4 * k], [(0, 5.8 * k), (.5, 6.6 * k), (1, 6.8 * k)], 0, k=2, tall=.9); lay(p, F, C); T = Flesh(p); T.tube([w + f * 2 * k + n * 4 * k, w + f * 7 * k + n * 8.4 * k, w + f * (12 - grip * 3) * k + n * (7.4 - grip * 3) * k], [(0, 3.2 * k), (1, 2.5 * k)], 1, k=1); lay(p, T, C)
def arm(p, S, w, side=1, near=1, hand=0., grip=0., hs=1):
    """헐렁한 소매. 손목은 고무 밴드로 조인다"""
    S, w = V(*S), V(*w); E = ik(S, w, 27, 26, side); u, q = unit(E - S), unit(w - E); C = CV if near else [CV[0], CV[0], CV[1], CV[2], CV[3], CV[3]]; F = Flesh(p); F.lump(S + u * 2, 13, 11.6, ang(u), 0, 10, k=4); F.tube([S + u * 3, mix(S, E, .6), E, mix(E, w, .5), w - q * 2], [(0, 11.4), (.35, 10.6), (.55, 10.8), (.8, 10.4), (1, 7.4)], 0, k=4, tall=.85); folds(F, mix(S, E, .55), mix(E, w, .3), 10.6, 3); folds(F, mix(E, w, .58), w - q * 1, 9.4, 3, s=-1); folds(F, S + u * 6, mix(S, E, .6), 11, 2, 1.6, s=-1); lay(p, F, C)
    B = Flesh(p); B.tube([w - q * 3.4, w + q * 1.4], 7., 1, k=1); B.cord([w - q * 1 + V(-q[1], q[0]) * 8, w - q * 1 - V(-q[1], q[0]) * 8], 1., 1.6); lay(p, B, RB); mitt(p, w + q * 2, ang(q) + hand, 1., grip, near, hs); return w + q * 11, ang(q) + hand
def hook(p, c, a, k=1.):
    """인양 갈고리. c = 자루의 고리, a = 끝이 향한 각도"""
    f = U(a); n = V(f[1], -f[0]); Q = lambda x, y: V(*c) + (f * x + n * y) * k; F = Flesh(p); F.tube([Q(0, 0), Q(16, 0)], 2.7 * k, 0, k=1); F.lump(Q(16, 0), 4.4 * k, 4.4 * k, a, 0, 4)
    for s in (1, -1): F.tube([Q(16, 0), Q(27, s * 4), Q(29, s * 13), Q(20, s * 17)], [(0, 3 * k), (.5, 3 * k), (.85, 2.2 * k), (1, .8)], 0, k=1); F.tube([Q(19, s * 16), Q(24.4, s * 19.6)], [(0, 1.6 * k), (1, .7)], 0, k=1)
    lay(p, F, IRON, line=IRON[0]); R = Flesh(p); R.tube([Q(-1, 0), Q(-4, 3.4), Q(-7.4, 0), Q(-4, -3.4), Q(-1, 0)], 1.5 * k, 0, k=1); lay(p, R, IRON, line=IRON[0]); return Q(-7, 0)
def helmet(p, c, deg, g=1, k=1., cap=1):
    """황동 잠수모. deg = 앞 유리창이 향한 각도, g = 유리창의 빛. 돌려주는 값: 앞 유리창, 뒤쪽의 호스 연결부"""
    f = U(deg); u = V(f[1], -f[0]); Q = lambda x, y: V(*c) + (f * x + u * y) * k; r = lambda v: v * k; G = GL[g]
    P = Flesh(p); P.tube([Q(-15, 3), Q(-23, 2.4), Q(-26, -3)], [(0, r(4.4)), (.6, r(4.2)), (1, r(3.8))], -4, k=2); P.tube([Q(-20.4, 7), Q(-20.4, -2)], r(2.2), 0, k=1); lay(p, P, BR); conn = Q(-26, -4)
    F = Flesh(p); F.lump(Q(0, 1.6), r(19.4), r(19), deg, 0, r(17), k=3); F.tube([Q(-13, -14.4), Q(0, -16.4), Q(13, -14.4)], r(6), 0, k=4); F.lump(Q(-1.4, 20.6), r(6.4), r(3.4), deg, 4, r(3), k=1.4); lay(p, F, BR, th=(.08, .32, .58, .82, .95))
    def port(q, rx, ry, a, bars, l=1):
        ell(p, q, r(rx + 3.4), r(ry + 3.4), a, BR[0]); ell(p, q, r(rx + 2.6), r(ry + 2.6), a, BR[2]); ell(p, q + V(-.6, -.8), r(rx + 1.8), r(ry + 1.8), a, BR[4]); ell(p, q, r(rx + .6), r(ry + .6), a, BR[0]); m = ell(p, q, r(rx), r(ry), a, G[1]); e = U(a)
        yy, xx = np.mgrid[:p.H, :p.W]; X, Y = xx + .5 - p.OX - q[0], yy + .5 - p.OY - q[1]; s = np.sin(X * .7 / k + q[0]) * .9; p.a[m & (Y > s - .5 * k), :3] = hx(G[2]); p.a[m & (Y > s - .5 * k) & (Y < s + .7 * k), :3] = hx(G[3])          # 유리창 안에 고인 물
        if l and g: d = np.hypot((X + rx * .1) / rx, (Y - ry * .1) / ry); p.a[m & (d < k * .52), :3] = hx(G[3]); p.a[m & (d < k * .26), :3] = hx(G[4])
        n = V(-e[1], e[0])
        for o in bars: p.line(BR[1], q + n * r(o) - e * r(rx * np.sqrt(max(0, 1 - (o / ry) ** 2))), q + n * r(o) + e * r(rx * np.sqrt(max(0, 1 - (o / ry) ** 2))), w=2, on=m); p.line(BR[3], q + n * r(o) - e * r(rx), q + n * r(o) + e * r(rx), on=m)
        p.line(G[4], q + V(-rx * .5, -ry * .62) * k, q + V(-rx * .1, -ry * .74) * k, on=m)
        for t in range(0, 360, 60): b = q + (e * (rx + 1.6) * np.cos(np.radians(t + 20)) + n * (ry + 1.6) * np.sin(np.radians(t + 20))) * k; p.dot(b[0] - .5, b[1] - .5, BR[5])
    port(Q(-10.6, 1), 4.2, 5.6, deg, ()); port(Q(8.6, 1.6), 7.4, 9.2, deg, (-4.4, 0, 4.4)); p.line(BR[5], Q(-8, 15.6), Q(-1, 18), Q(5, 17.4)); return Q(9, 1.6), conn
def corselet(p, c, a, k=1.):
    """어깨와 가슴을 덮는 황동 판. 나사가 둘러 박혀 있다"""
    f = U(a); u = V(f[1], -f[0]); Q = lambda x, y: V(*c) + (f * x + u * y) * k; F = Flesh(p); F.lump(Q(0, 0), 25, 15.6, a, 0, 12, k=3); F.lump(Q(0, 9), 17, 8, a, 3, 8, k=3); lay(p, F, BR); R = [Q(-22.6, -4), Q(-15, -11), Q(-3, -14), Q(9, -13), Q(19, -8.4), Q(23.6, -2)]
    G = Flesh(p); G.tube(R, 2.5, 6, k=1); lay(p, G, BR, line=BR[0]); C = curve(R, 50); [p.dot(C[i][0] - 1, C[i][1] - 1, BR[5], 2, 2) or p.dot(C[i][0], C[i][1], BR[1]) for i in range(3, len(C), 8)]
def fig(o):
    """한 장면. hip 골반, C 가슴, head (어깨 위로 앞, 위, 각도), N/F 손목, A/B 발목과 발끝 각도, g 유리창의 빛, hook 손에 든 갈고리의 각도"""
    g = o.get; p = Paper(W, H, OX, OY); hip, C = V(*g('hip', (-2, -66))), V(*g('C', (3, -102))); up = unit(C - hip); f = V(-up[1], up[0]); A = ang(f); P = lambda x, y: C + f * x + up * y; out = {}; sag = g('sag', 0.); wd = g('wide', 1.)
    a, b = g('A', (-17, -17, 0)), g('B', (17, -17, 0)); hn, hf = hip + V(-7, 5) * wd, hip + V(8, 4) * wd; hx_, hy_, hd = g('head', (6, 34, 0)); HC = P(hx_, hy_); sf, sn = P(16, 6), P(-14, 5)
    hb = HC + V(*(U(hd) * -26 + V(U(hd)[1], -U(hd)[0]) * -4)); hose = g('hose', ((-46, -96), (-56, -60), (-50, -26)))
    if hose: rope(p, [hb, *hose], 7.4)
    boot(p, b[:2], b[2], 0); leg(p, hf, b[:2], g('kB', 1), 0)
    if g('F') is not None and not g('Ffront', 0): out['hand2'], _ = arm(p, sf, g('F'), g('eF', 1), 0, g('hF', 0.), g('gF', .5), g('sF', 1))
    boot(p, a[:2], a[2]); leg(p, hn, a[:2], g('kA', 1))
    F = Flesh(p); F.tube([P(-1, 8), mix(C, hip, .5) + f * g('belly', 2), hip + V(0, 5)], [(0, 21), (.5, 21.6 * wd), (1, 20 * wd)], 0, k=5, tall=.6); q = lambda t, x: mix(C, hip, t) + f * x
    for pts, w in (((q(.1, -14), q(.5, -4), q(.9, 6)), 2.6), ((q(.0, 13), q(.42, 6), q(.8, -8)), 2.4), ((q(.55, 17), q(.8, 10), q(1.05, 0)), 2.6), ((q(.6, -18), q(.85, -10), q(1.1, -4)), 2.4), ((q(.35, 17), q(.6, 12), q(.75, 3)), 2.)): F.cord(pts, [(0, .8), (.5, w), (1, .8)], 2.8)
    lay(p, F, CV); r = Flesh(p); r.tube([q(.94, -20 * wd), q(1.02, 0), q(.94, 20 * wd)], 3.4, 9, k=1); lay(p, r, RB)
    for x in (-15, -5, 5, 15): c = q(.98 + .06 * np.cos(x / 10), x * wd); s = [c + f * -4 - up * 6.4, c + f * 4 - up * 6.4, c + f * 4 + up * 5, c + f * -4 + up * 5]; p.fill(s, PB[0]); p.fill([c + f * -3.2 - up * 5.4, c + f * 3.2 - up * 5.4, c + f * 3.2 + up * 4.2, c + f * -3.2 + up * 4.2], PB[2]); p.line(PB[4], c + f * -3 + up * 4, c + f * 3 + up * 4); p.line(PB[1], c + f * 2.6 + up * 3, c + f * 2.6 - up * 5)
    corselet(p, P(1, 11), A); w = [P(9, 2), P(21, 0), P(20, -15), P(9.6, -13)]; p.line(RB[0], P(9, 12), P(11, 2), w=2); p.line(RB[0], P(19, 11), P(19.6, 1), w=2); p.fill([x + V(*(unit(x - P(15, -6)) * 1.2)) for x in w], PB[0]); p.fill(w, PB[2]); p.line(PB[4], w[0], w[1]); p.line(PB[3], w[0], w[3]); p.line(PB[1], P(20, -1), P(19, -14)); p.line(PB[1], P(10.6, -12.4), P(19, -14))
    out['eye'], out['valve'] = helmet(p, HC, hd, g('g', 1))
    if g('F') is not None and g('Ffront', 0): out['hand2'], _ = arm(p, sf, g('F'), g('eF', 1), 0, g('hF', 0.), g('gF', .5), g('sF', 1))
    if g('hook') is not None and not g('hookfront', 0): out['ring'] = hook(p, g('hookat'), g('hook'))
    if g('N') is not None: out['hand'], _ = arm(p, sn, g('N'), g('eN', 1), 1, g('hN', 0.), g('gN', .5), g('sN', 1))
    if g('hook') is not None and g('hookfront', 0): out['ring'] = hook(p, g('hookat'), g('hook'))
    return p, out
def rope(p, pts, w=7.4, ramp=('1a0d10', '4a1f1f', '7c3b30', 'a85c42', 'd08a5e')):
    """마디가 진 공기 호스"""
    C = curve(pts, 90); l = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; T = np.gradient(C, axis=0); T /= np.hypot(*T.T)[:, None] + 1e-9; sl = p.snap(p.box(C[:, 0].min() - w, C[:, 1].min() - w, C[:, 0].max() + w, C[:, 1].max() + w)); X, Y = p.grid(sl)
    if not X.size: return
    best = np.full(X.shape, 99., np.float32); u, v = np.zeros_like(best), np.zeros_like(best)
    for (cx, cy), q, (tx, ty) in zip(C, l, T): dx, dy = X - cx, Y - cy; d = np.hypot(dx, dy); m = d < best; best = np.where(m, d, best); u = np.where(m, q, u); s_ = 1 if tx >= 0 else -1; v = np.where(m, (dx * ty - dy * tx) * s_, v)
    t = np.where(v > w * .22, 3, np.where(v > -w * .16, 2, 1)); t = np.where((u % 5.4) < 1.5, np.maximum(t - 1, 1), t); t = np.where((v > w * .3) & ((u % 5.4) > 3.4), 4, t); T_, M = p.down(t, best < w / 2, 5, sl); p.put(T_, M, ramp, ramp[0])

def P(b=None, **k): q = dict(b or {}); q.update(k); return q
def poses():
    R = np.radians; I = dict(hip=(-2, -66), C=(2, -101), head=(5, 34, 0), N=(8, -62), F=(34, -66), eN=1, eF=1, hook=-62, hookat=(37, -56)); two = np.pi * 2
    idle = [P(I, hip=(-2, -66 + .6 * np.cos(two * i / 6)), C=(2 + .6 * np.sin(two * i / 6), -101 + 1.6 * np.cos(two * i / 6)), head=(5, 34, 1.6 * np.sin(two * i / 6 + 1)), N=(7, -61 + 1.8 * np.cos(two * i / 6 + .6)), F=(33, -65 + 1.6 * np.cos(two * i / 6 + .9)), hookat=(36, -55 + 1.6 * np.cos(two * i / 6 + .9)), hook=-64 + 3 * np.sin(two * i / 6)) for i in range(6)]
    walk = []
    for i in range(8):                                                                                                            # 납 신발을 끌어 올려 쿵 내려놓는다
        t = i / 8
        def foot(u):
            u %= 1
            if u < .62: k = u / .62; return (17 - 38 * k, -17, 0 if k < .8 else -14 * (k - .8) / .2)                              # 디딘 발은 갑판과 함께 뒤로
            k = (u - .62) / .38; return (-21 + 38 * ease(k), -17 - 15 * np.sin(np.pi * k) ** .8, (-20 + 34 * k) if k < .8 else 7 * (1 - k) / .2)
        a, b = foot(t), foot(t + .5); d = -2.6 * abs(np.sin(two * t + .5)); walk.append(P(I, hip=(-1, -65 + d), C=(8, -99 + d), head=(6, 33, -5 + 3 * np.sin(two * 2 * t)), A=a, B=b, N=(10 + 9 * np.sin(two * t), -60 + d), F=(36 - 6 * np.sin(two * t), -64 + d), hookat=(39 - 6 * np.sin(two * t), -54 + d), hook=-60 + 8 * np.sin(two * t + 1)))
    W_ = dict(hook=176, hookfront=1, g=2)
    aim = [P(I, hip=(-5, -65), C=(-3, -100), head=(6, 34, 2), g=2, N=(-22, -104), eN=-1, F=(38, -92), eF=-1, hF=8, gF=.1, hook=118, hookat=(-28, -110), hookfront=0, A=(-22, -17, 0), B=(18, -17, 0)),
           P(I, hip=(-9, -64), C=(-10, -98), head=(6, 34, 6), g=2, N=(-37, -112), eN=-1, F=(34, -98), eF=-1, hF=8, gF=.1, hook=138, hookat=(-44, -116), A=(-25, -17, 0), B=(18, -17, 4))]
    throw = [P(I, hip=(4, -64), C=(12, -97), head=(6, 33, -4), g=2, N=(48, -108), eN=-1, hN=0, gN=.3, F=(24, -74), hook=None, A=(-24, -17, -12), B=(22, -17, 0)),
             P(I, hip=(8, -62), C=(20, -93), head=(7, 32, -8), g=2, N=(68, -92), eN=-1, gN=.6, F=(26, -66), hook=None, A=(-26, -19, -24), B=(24, -17, 0)),
             P(I, hip=(4, -63), C=(13, -96), head=(6, 33, -4), N=(56, -84), eN=-1, gN=1., F=(36, -74), gF=1., hook=None, A=(-24, -17, -8), B=(22, -17, 0))]
    # 두 손으로 번갈아 줄을 당긴다
    reel = [P(I, hip=(-6, -62), C=(-2, -96), head=(6, 33, -2), N=(38, -84), eN=1, gN=1., F=(14, -76), gF=1., hook=None, A=(-26, -17, 0), B=(22, -17, 6)), P(I, hip=(-10, -61), C=(-9, -95), head=(6, 33, 3), N=(18, -78), eN=1, gN=1., F=(30, -82), gF=1., hook=None, A=(-28, -17, 0), B=(20, -17, 9)),
            P(I, hip=(-6, -62), C=(-2, -96), head=(6, 33, -2), N=(12, -74), eN=1, gN=1., F=(42, -84), gF=1., hook=None, A=(-26, -17, 0), B=(22, -17, 6)), P(I, hip=(-10, -61), C=(-9, -95), head=(6, 33, 3), N=(28, -80), eN=1, gN=1., F=(20, -80), gF=1., hook=None, A=(-28, -17, 0), B=(20, -17, 9))]
    # 줄에 끌려 앞으로 고꾸라진다
    dragged = [P(I, hip=(4, -62), C=(24, -89), head=(6, 31, -26), N=(66, -80), eN=-1, gN=1., F=(56, -72), gF=1., hook=None, A=(-26, -20, -30), B=(14, -17, 0)), P(I, hip=(2, -50), C=(28, -72), head=(7, 29, -40), N=(64, -30), eN=-1, hN=-10, gN=.1, F=(52, -22), eF=-1, gF=.1, hook=None, A=(-36, -19, -42), B=(4, -17, 0), kA=1),
               P(I, hip=(0, -46), C=(26, -66), head=(7, 28, -46), N=(56, -20), eN=-1, hN=30, gN=.1, F=(44, -16), eF=-1, hF=30, gF=.1, hook=None, A=(-38, -18, -40), B=(2, -17, 0), kA=1, hose=((-20, -96), (-52, -72), (-60, -28)))]
    # 뱃전을 잡고 올라온다 / 두 발을 모아 떨어진다
    rise = [P(I, hip=(-14, -30), C=(-4, -64), head=(5, 34, 4), N=(26, -30), eN=-1, hN=-30, gN=.8, F=(40, -34), eF=-1, hF=-30, gF=.8, hook=None, A=(-24, 12, 0), B=(12, -17, 10)), P(I, hip=(-10, -48), C=(4, -80), head=(6, 33, -6), N=(30, -36), eN=-1, hN=-40, gN=.5, F=(42, -46), eF=-1, gF=.5, hook=None, A=(-24, -10, -20), B=(16, -17, 0))]
    drop = [P(I, hip=(-2, -72), C=(0, -106), head=(5, 34, 2), g=2, N=(-34, -122), eN=-1, hN=0, gN=.2, F=(38, -122), eF=1, gF=.2, hook=None, A=(-15, -24, 6), B=(13, -21, 10), hose=((-40, -150), (-46, -186), (-40, -214))), P(I, hip=(-2, -74), C=(1, -108), head=(5, 34, -6), g=2, N=(-30, -128), eN=-1, gN=.2, F=(36, -128), eF=1, gF=.2, hook=None, A=(-13, -26, -8), B=(12, -22, -4), hose=((-42, -148), (-50, -184), (-46, -214)))]
    land = [P(I, hip=(-4, -42), C=(6, -73), head=(6, 32, -16), N=(-22, -34), eN=1, hN=0, gN=.2, F=(40, -36), eF=1, gF=.2, hook=None, A=(-24, -17, 0), B=(22, -17, 0), wide=1.12, hose=((-40, -120), (-60, -80), (-54, -30))), P(I, hip=(-4, -49), C=(6, -81), head=(6, 32, -12), N=(-14, -42), eN=1, gN=.3, F=(38, -44), eF=1, gF=.3, hook=None, A=(-23, -17, 0), B=(22, -17, 0), wide=1.08), P(I, hip=(-3, -60), C=(3, -94), head=(5, 33, -4), N=(0, -54), gN=.4, F=(34, -58), gF=.4, hook=None, A=(-20, -17, 0), B=(20, -17, 0))]
    # 등 뒤의 호스를 어깨 너머로 끌어와 두 팔로 당긴다
    wrap = [P(I, hip=(-4, -65), C=(-3, -100), head=(5, 34, 8), N=(-26, -124), eN=-1, hN=30, gN=.8, F=(32, -76), eF=1, gF=.4, hook=None, hose=((-40, -138), (-52, -110), (-50, -30))), P(I, hip=(-2, -64), C=(3, -98), head=(6, 33, 0), N=(30, -118), eN=-1, gN=1., F=(46, -108), eF=-1, gF=1., hook=None, hose=((-36, -150), (0, -158), (28, -124))),
            P(I, hip=(-6, -58), C=(-6, -92), head=(6, 33, 4), g=2, N=(26, -86), eN=1, gN=1., F=(40, -84), eF=1, gF=1., hook=None, A=(-30, -17, 0), B=(26, -17, 8), hose=((-42, -120), (-56, -84), (-54, -28))), P(I, hip=(-11, -55), C=(-16, -88), head=(6, 33, 10), g=2, N=(12, -80), eN=1, gN=1., F=(28, -80), eF=1, gF=1., hook=None, A=(-33, -17, 0), B=(26, -17, 12), hose=((-52, -112), (-62, -78), (-58, -26))),
            P(I, hip=(-12, -54), C=(-18, -86), head=(6, 33, 14), g=2, N=(9, -77), eN=1, gN=1., F=(25, -78), eF=1, gF=1., hook=None, A=(-34, -17, 0), B=(26, -17, 14), hose=((-54, -110), (-64, -76), (-58, -26)))]
    knock = [P(I, hip=(2, -62), C=(16, -92), head=(7, 32, -28), g=0, N=(-8, -118), eN=-1, hN=20, gN=.2, F=(48, -58), eF=-1, gF=.1, hook=None, A=(-20, -17, -14), B=(22, -17, 0)), P(I, hip=(0, -58), C=(11, -89), head=(6, 32, -20), g=0, N=(-14, -114), eN=-1, hN=30, gN=.5, F=(42, -50), eF=-1, gF=.2, hook=None, A=(-22, -17, 0), B=(22, -17, 0)), P(I, hip=(0, -57), C=(12, -87), head=(6, 32, -23), g=0, N=(-13, -112), eN=-1, hN=30, gN=.5, F=(43, -46), eF=-1, gF=.2, hook=None, A=(-22, -17, 0), B=(22, -17, 0))]
    hurt = [P(I, hip=(0, -65), C=(-7, -99), head=(3, 33, 14), N=(-4, -58), eN=1, gN=.2, F=(26, -58), eF=1, gF=.2, hookat=(28, -48), hook=-50)]
    turn = [P(I, C=(0, -101), hip=(-1, -66), head=(1, 34, 0), N=(-6, -62), eN=1, F=(18, -66), eF=1, hookat=(20, -56), A=(-12, -17, 0), B=(12, -17, 0), hose=((-34, -104), (-38, -66), (-36, -26)))]
    return dict(idle=idle, walk=walk, aim=aim, throw=throw, reel=reel, dragged=dragged, rise=rise, drop=drop, land=land, wrap=wrap, knock=knock, hurt=hurt, turn=turn, fold=folds_())
def folds_():
    """공기가 빠지며 옷만 남는다"""
    I = dict(g=0, hook=None, F=(34, -40), eF=1, gF=.2, gN=.2)
    return [P(I, hip=(0, -58), C=(6, -90), head=(6, 32, -14), N=(10, -46), F=(38, -48), wide=.94), P(I, hip=(0, -44), C=(8, -72), head=(8, 28, -28), N=(8, -28), F=(40, -30), wide=.98, A=(-20, -17, 0), B=(20, -17, 0)), dict(heap=0), dict(heap=1)]
def heap(o):
    """주저앉은 잠수복. 안이 비어 천이 바닥에 겹겹이 내려앉고, 잠수모만 그 위에 기울어 얹혀 있다"""
    k = o['heap']; p = Paper(W, H, OX, OY); m = (0, 1)[k]; rope(p, [(-6, -40 + m * 9), (-34, -26 + m * 6), (-58, -8), (-88, -5)], 7.4); boot(p, (31, -17), 0, 0); boot(p, (-32, -17), 3)
    def flat(pts, prof, cords, C=CV, z=7):
        F = Flesh(p); F.tube(pts, prof, 0, k=z, tall=.5); [F.cord([V(*q) for q in c], [(0, .7), (.5, 2.6), (1, .7)], 3) for c in cords]; lay(p, F, C, [(-90, -90), (90, -90), (90, 0), (-90, 0)])
    dk = [CV[0], CV[0], CV[1], CV[2], CV[3], CV[3]]; h = lambda y: y * (1 - m * .3)
    flat([(14, -20 + m * 4), (36, -13 + m * 2), (56, -5)], [(0, 9), (.6, 6), (1, 4)], [((20, -24 + m * 4), (28, -16), (26, -9)), ((34, -18), (41, -10), (39, -4))], dk)                                          # 먼 소매
    flat([(-36, -7), (-14, -10), (12, -10), (38, -6)], [(0, 7), (.25, 10), (.75, 10), (1, 6)], [((-34, -2), (-24, -9), (-14, -14)), ((-18, -1), (-6, -8), (-2, -16)), ((4, -1), (9, -9), (4, -17)), ((26, -1), (22, -8), (16, -14))])
    flat([(-20, h(-20)), (0, h(-25)), (20, h(-19))], [(0, 8), (.5, 11 - m * 2), (1, 8)], [((-20, h(-12)), (-10, h(-20)), (0, h(-22))), ((-6, h(-13)), (2, h(-22)), (10, h(-24))), ((18, h(-10)), (12, h(-18)), (4, h(-20)))])
    flat([(-16, h(-26)), (-30, h(-15)), (-50, -5)], [(0, 9), (.5, 7), (1, 4.6)], [((-22, h(-32)), (-22, h(-22)), (-12, h(-14))), ((-34, h(-20)), (-31, h(-12)), (-22, -5)), ((-44, -11), (-41, -5), (-34, -2))])                                          # 가까운 소매가 옆으로 늘어진다
    for x, d in ((-55, 180), (61, 0)): mitt(p, (x, -3.6), d, .82, 0, 1 if x < 0 else 0, 1 if x > 0 else -1)
    corselet(p, (3, h(-36)), 10 + m * 4); q = [V(*c) for c in ((-24, h(-33)), (-8, h(-30)), (10, h(-27)), (30, h(-29)))]; F = Flesh(p); F.tube(q, [(0, 3), (.5, 6), (1, 3)], 6, k=3); F.cord([q[1] + V(-6, 3), q[1] + V(4, -1), q[2] + V(4, -2)], 2, 2); lay(p, F, CV)                     # 어깨판 앞을 천이 덮는다
    e, v = helmet(p, (6 + m * 4, h(-58) - m * 1), 20 + m * 8, 0); return p, dict(eye=e, valve=v)
class diver:
    W, H, OX, OY = W, H, OX, OY
    anims = staticmethod(poses)
    @staticmethod
    def draw(o): p, q = heap(o) if 'heap' in o else fig(o); p.rim(K_); return p.a, {k: (float(v[0]), float(v[1])) for k, v in q.items()}
if __name__ == '__main__':
    import sys; from PIL import Image
    A = poses(); Z = int(sys.argv[2]) if len(sys.argv) > 2 else 2; want = sys.argv[3].split(',') if len(sys.argv) > 3 else list(A); rows = []
    for k in want:
        fr = [diver.draw(o)[0][:, 60:270] for o in A[k]]
        for i in range(0, len(fr), 6): rows.append(np.concatenate(fr[i:i + 6], 1))
    w = max(r.shape[1] for r in rows); a = np.concatenate([np.pad(r, ((0, 0), (0, w - r.shape[1]), (0, 0))) for r in rows]); im = Image.new('RGBA', a.shape[1::-1], (44, 66, 84, 255)); im.alpha_composite(Image.fromarray(a)); im.resize((im.width * Z, im.height * Z), 0).convert('RGB').save(sys.argv[1])
