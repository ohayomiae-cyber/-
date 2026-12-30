"""4스테이지의 볏짚 사냥개. 마른 사냥개(가슴이 깊고 허리가 잘록하고 다리가 가늘다)의 몸을 볏짚으로 감고 노끈으로 묶었다. 갈기는 밀 이삭, 쇠붙이는 하나도 없다.
부위의 모양은 몸통 · 뼈 · 머리에 매인 점으로 정해 두고 자세마다 옮겨서 칠한다(붓은 cel.py). 눈금은 도트, 발밑 가운데가 (0, 0), 오른쪽을 본다"""
import numpy as np
from figure import *
from cel import Cel, loop, path, stroke, unit
W, H, OX, OY = 230, 150, 96, 128
STRAW = ['24161c', '5a3426', '8d5c33', 'bd8842', 'e0b15d', 'f8dd94']; FAR = ['1c1218', '3a2424', '5b3b2b', '7a5434', '94693c', '94693c']; ROPE = ['24161c', '4d2226', '8b4538', 'bd6b4e']
NOSE = '24161c'; TOOTH = 'fdf3cf'; EMBER = ('d8491f', 'ffb04a', 'fff3c4'); MAW = ['24161c', '4d1a1c', '8a2f26', 'b84a34']
S = dict

def ik(a, b, l1, l2, side):
    """두 뼈의 가운데 관절. side = 꺾이는 쪽(+1 이면 a → b 의 왼쪽)"""
    d = b - a; L = np.clip(np.hypot(*d), abs(l1 - l2) + .5, l1 + l2 - .2); u = unit(d); c = (l1 ** 2 + L ** 2 - l2 ** 2) / (2 * L); return a + u * c + V(u[1], -u[0]) * side * np.sqrt(max(l1 ** 2 - c ** 2, 0))
class Body:
    """몸통의 좌표. x 앞(+) 뒤(-), y 위(+). arch = 등을 만 정도(+ 는 둥글게, - 는 젖혀서), long = 늘인 정도"""
    def __init__(s, at, pitch, arch=0., long=1.): s.c, s.p, s.a, s.l = V(*at), np.radians(pitch), arch, long
    def __call__(s, x, y, *f):
        k = np.clip(x, -30, 30); g = V(s.l, -2 * s.a * k / 576); g /= np.hypot(*g); q = V(x * s.l, s.a * (1 - (k / 24) ** 2) - (x - k) * 0) + V(-g[1], g[0]) * y; c, n = np.cos(s.p), np.sin(s.p); return (s.c[0] + q[0] * c - q[1] * n, s.c[1] - q[0] * n - q[1] * c, *f)
class Skull:
    """머리의 좌표. c = 턱관절, deg = 주둥이가 향하는 각도"""
    def __init__(s, c, deg, k=1.): s.c, s.d, s.k = V(*c), U(deg), k; s.n = V(s.d[1], -s.d[0]); s.deg = deg
    def __call__(s, x, y, *f): p = s.c + (s.d * x + s.n * y) * s.k; return (p[0], p[1], *f)

def spike(p, at, deg, L, w, ramp=STRAW, c=3, bend=0.):
    """삐져나온 짚 끝 하나"""
    A = V(*at); d = U(deg); n = V(-d[1], d[0]); p.part(stroke([A - d * 2, A + d * L * .5 + n * bend * .3, A + d * L + n * bend], [(0, w), (.45, w * .8), (1, .5)]), ramp, c, line=None, calm=0, cover=.42)
def strands(p, on, ramp, c, *L):
    """짚 결. 덩어리의 흐름을 따라 성기게 긋는다"""
    for q in L: p.ink(ramp[c], q, on)
def wheat(p, at, deg, L=18, w=6., tone=0, bend=0., ramp=STRAW):
    """밀 이삭 하나. 통통한 낟알이 줄기 양쪽에 어긋나게 박혀 끝이 톱니처럼 나오고, 까끄라기 한 올이 뻗는다"""
    A = V(*at); d = U(deg); n = V(d[1], -d[0]); n = n if n[1] <= 0 else -n; q = lambda x, v, *c: (*(A + d * x + n * v + V(0, bend * (x / L) ** 2)), *c); N = max(4, int(round(L / 3.6))); g = L / (N + .5); r = lambda i: w * (.36 + .2 * np.sin(np.pi * min(1, (i + 1.) / N)) - .06 * i / N)
    nut = lambda i, s: loop([q(i * g + (.9 if s < 0 else 0), s * .2), q(i * g + g * .5, s * r(i) * .86), q(i * g + g * 1.35, s * r(i) * 1.18, 1), q(i * g + g * 1.3, s * .3)])
    out = [nut(i, s) for i in range(N) for s in (1, -1)] + [stroke([q(-1, 0), q(L * .5, 0), q(L * 1.04, 0)], [(0, 1.6), (.6, 1.8), (1, .6)])]
    on = p.part(out, ramp, 4 - tone, [(3 - tone, [q(-2, -w), q(L * 1.3, -w), q(L * 1.3, -.3), q(-2, -.3)])] + [(5 - tone, loop([q(i * g + g * .5, r(i) * .5), q(i * g + g * .8, r(i) * 1.1), q(i * g + g * 1.4, r(i) * 1.2), q(i * g + g * 1.1, r(i) * .5)])) for i in range(N)], line=0, calm=0)
    for i in range(1, N): p.ink(ramp[2 if tone < 2 else 1], [q(i * g + .3, .2), q(i * g + g * .35, r(i) * .9)], on); p.ink(ramp[1], [q(i * g + 1, -.6), q(i * g + g * .45, -r(i) * .9)], on)
    p.ink(ramp[4 - min(tone, 1)], [q(L * 1.02, 0), q(L * 1.3, w * .06)])
def bind(p, pts, w=2.4, n=2.2):
    """노끈 한 바퀴"""
    C = path(pts); L = np.hypot(*np.diff(C, axis=0).T).sum(); p.part(stroke(C, w), ROPE, 2, [(3, stroke(C, w * .42, .34))] + [(1, stroke(C, w * 1.2, 0, (t, t + .5 / max(L, 1)))) for t in np.arange(.5 / max(L, 1), 1, n / max(L, 1))], line=0, calm=0)
def paw(p, f, deg, ramp):
    """발. f = 땅에 닿는 자리, deg = 발끝이 향하는 각도"""
    F = V(*f); d = U(deg); n = V(d[1], -d[0]); q = lambda x, y, *c: (*(F + d * x + n * y), *c)
    p.part([q(-2.4,.6), q(-2.6,2.8), q(-.6,4.8), q(2.4,5), q(5,3.9), q(6.7,1.9), q(6.6,0,1), q(-2,0,1)], ramp, 3, [(2, [q(-4,2), q(0,2.2), q(3,1), q(4,-1,1), q(-4,-1,1)]), (4, stroke([q(-.4,4.2), q(2.6,4.2), q(5.4,2.6)], [(0,.8),(.5,1.6),(1,.9)]))], line=0, calm=0)
    for x in (1.6, 4.2): p.ink(ramp[0], [q(x,.4), q(x + .6,2.2)])
    for x in (3.3, 6.2): p.dot(*q(x,.5), ramp[5])
def ankle(F, deg, lean, back, up, L):
    """발 위의 관절. 발은 deg 로 돌고, 그 위의 뼈(길이 L)는 lean 만큼 기운다(+ 면 관절이 발보다 앞에 있다: 뒤로 차고 나간 발, 접어 든 앞발)"""
    d = U(deg); n = V(d[1], -d[0]); a = np.radians(lean); return F + d * back + n * up + V(np.sin(a), -np.cos(a)) * L, F + d * back * .5 + n * up
def round_(c, r, d=None, k=1.):
    """둥근 덩어리(어깨 · 엉덩이). d 쪽으로 k 배 길다"""
    d = U(0) if d is None else d; n = V(-d[1], d[0]); return np.array([c + d * r * k * np.cos(a) + n * r * np.sin(a) for a in np.linspace(0, 2 * np.pi, 20, False)])
def fore(p, T, leg, ramp, near):
    """앞다리. 어깨에서 팔꿈치까지는 몸에 붙고, 앞팔은 가늘고 곧으며, 발목 아래만 조금 앞으로 기운다"""
    s = V(*T(15 if near else 18, 1)); F = V(*leg[:2]); deg = leg[2]; w, a = ankle(F, deg, leg[3] if leg[3] is not None else deg - 14, -1.4, 2.6, 4.8); e = ik(s, w, 15.5, 17, -1); d = unit(w - e); n = V(-d[1], d[0]); q = unit(e - s)
    out = [round_(s + q * 1.6, 7, q, 1.25), stroke([s, mix(s, e, .55) + V(-.4, 0), e], [(0,14),(.5,11.4),(1,6)]), stroke([e - d * 1.5, mix(e, w, .5) + n * .5, w], [(0,6.6),(.4,5),(1,3.8)]), stroke([w - d * 1.4, mix(w, a, .3), a], [(0,4),(.4,4.4),(1,4)]), round_(w, 2.1)]
    on = p.part(out, ramp, 3, [(2, stroke([s, mix(s, e, .55), e], [(0,8),(.5,6.4),(1,4)], .62)), (2, stroke([e, mix(e, w, .5), w, a], [(0,4),(.5,2.4),(1,2)], .5)), (4, stroke([s, mix(s, e, .5), e], [(0,4.4),(.5,3.4),(1,1.6)], -.84)), (4, stroke([e, mix(e, w, .5), w], [(0,2),(.4,1.6),(1,1)], -.8))], line=0)
    if near: strands(p, on, ramp, 2, [mix(s, e, -.3) + V(4, 0), mix(s, e, .4) + V(1.6, 0), e + V(1, -1)], [mix(s, e, -.1) + V(-1, 0), mix(s, e, .5) + V(-2, 0)]); strands(p, on, ramp, 4, [mix(s, e, 0) + V(-4, 0), mix(s, e, .6) + V(-3.4, 0)])
    m = mix(e, w, .7); bind(p, [m + n * 2.8, m - n * 2.8], 2) if near else None; paw(p, F, deg, ramp); return s, e, w, d
def hind(p, T, leg, ramp, near):
    """뒷다리. 넓적다리는 앞으로 내려와 무릎에서 꺾이고, 정강이는 뒤로 가 비절에서 다시 꺾인 다음 곧게 선다"""
    j = V(*T(-22 if near else -19, 3)); F = V(*leg[:2]); deg = leg[2]; k, a = ankle(F, deg, leg[3] if leg[3] is not None else deg - 17, -1.6, 3, 10); kn = ik(j, k, 18, 18.5, 1); d = unit(k - kn); m = unit(a - k); top = V(*T(-19.5 if near else -17, 7)); q = unit(kn - top)
    out = [round_(top + q * 3, 6.4, q, 1.2), stroke([top, mix(j, kn, .45) + V(-.8, 0), kn], [(0,12),(.35,15),(.75,10.6),(1,7)]), stroke([kn - d * 1.5, mix(kn, k, .45), k], [(0,8),(.4,6.4),(.8,4),(1,3.8)]), stroke([k - m * 2.6, mix(k, a, .5), a], [(0,3),(.16,4.4),(.6,3.6),(1,3.8)])]
    on = p.part(out, ramp, 3, [(2, stroke([j + V(0, -4), mix(j, kn, .45), kn], [(0,8),(.45,8),(1,4)], .6)), (2, stroke([kn, mix(kn, k, .45), k], [(0,4.6),(.4,3),(1,1.8)], .55)), (2, stroke([k, a], 1.7, .5 if m[0] <= .2 else -.5)), (4, stroke([j + V(0, -5), mix(j, kn, .5), kn], [(0,3.4),(.5,4),(1,1.8)], -.95)), (4, stroke([kn, mix(kn, k, .5), k], [(0,1.8),(1,1)], -.9))], line=0)
    if near: strands(p, on, ramp, 2, [top + V(3.4, -1), mix(j, kn, .5) + V(3, 0), kn + V(1, -2)], [top + V(0, -2), mix(j, kn, .4) + V(-.6, 0), mix(j, kn, .84) + V(-.4, 0)]); strands(p, on, ramp, 1, [top + V(-3.4, 0), mix(j, kn, .4) + V(-4.4, 0), mix(j, kn, .8) + V(-2.6, 0)]); strands(p, on, ramp, 4, [top + V(-5, 3), mix(j, kn, .5) + V(-5.4, 0)])
    b = mix(k, a, .5); n = V(-m[1], m[0]); bind(p, [b + n * 2.8, b - n * 2.8], 2) if near else None; paw(p, F, deg, ramp); return j, kn, k, F
def draw(o):
    """한 장면. at 몸통 가운데 · pitch 기울기(+ 앞이 들림) · arch 등 · head 턱관절의 자리(몸통에서) · hd 주둥이 각도 · jaw 벌린 정도 · legs 발 네 개(앞 이쪽, 앞 저쪽, 뒤 이쪽, 뒤 저쪽) (x, y, 발끝 각도) · tail 꼬리 각도들 · ear 귀 각도 · mane 갈기가 누운 정도"""
    g = o.get; p = Cel(W, H, OX, OY); at = g('at', (0, -36)); T = Body(at, g('pitch', 0), g('arch', 0), g('long', 1.)); L = [(*q, 0, None)[:4] if len(q) == 2 else (*q, None)[:4] for q in o['legs']]; q = Skull(V(*at) + V(*g('head', (32, -12))), g('hd', -8)); wave = g('wave', 0.); jaw = g('jaw', 8)
    fore(p, T, L[1], FAR, 0); hind(p, T, L[3], FAR, 0)
    # 꼬리: 가늘게 늘어졌다가 끝이 들린다
    t0 = V(*T(-29, 6)); A = g('tail', (205, 180, 130)); t1 = t0 + U(A[0]) * 10; t2 = t1 + U(A[1]) * 10; t3 = t2 + U(A[2]) * 9; C = [t0 - U(A[0]) * 4, t1, t2, t3]; v = U(A[2] + 90)
    for a, l, k in ((26, 7, 2), (-20, 8, 2), (3, 11, 4)): spike(p, t3 - U(A[2]) * 2, A[2] + a, l, 2.4, STRAW, k)
    on = p.part(stroke(C, [(0,5),(.5,3.4),(1,2.8)]), STRAW, 3, [(2, stroke(C, [(0,2.6),(1,1)], .5)), (4, stroke(C, [(0,1.5),(1,1)], -.6))], line=0); bind(p, [t3 + v * 1.8 - U(A[2]) * 1.8, t3 - v * 1.8 - U(A[2]) * 1.8], 1.8)
    # 몸통: 깊은 가슴에서 잘록한 허리로
    for a, l in ((236, 6), (218, 7.4)): spike(p, V(*T(-3, -3)), a + g('pitch', 0), l, 2.2, STRAW, 2)
    out = [T(-31,3), T(-29,8), T(-22,11), T(-11,11.4), T(1,10.4), T(11,13.4), T(20,12), T(25,6), T(25.6,-1), T(21,-8), T(13,-11.6), T(5,-9.6), T(-5,-2.6), T(-14,.4), T(-25,-3)]
    on = p.part(out, STRAW, 3, [(4, [T(-31,10), T(-22,13), T(-10,14), T(1,13), T(12,17), T(22,14), T(19,8.8), T(10,9), T(0,7), T(-11,8), T(-22,7.4)]), (2, [T(27,-2), T(18,-3.4), T(10,-4.6), T(2,-3.4), T(-7,2.6), T(-18,3), T(-32,2), T(-32,-8), T(-6,-8), T(12,-16), T(27,-10)]), (1, [T(25,-7), T(12,-8.4), T(4,-6.6), T(-5,.2), T(-15,2), T(-15,-6), T(4,-14), T(25,-14)])], line=0)
    strands(p, on, STRAW, 2, [T(8,10), T(5.4,3), T(7,-4)], [T(2.4,9.6), T(-.4,3.4), T(1,-3)], [T(-3,9), T(-10,6.4), T(-18,6.6)], [T(-13,9.6), T(-20,9), T(-26,7)]); strands(p, on, STRAW, 5, [T(-21,10.2), T(-15,10.8), T(-11,10.4)]); strands(p, on, STRAW, 1, [T(5.6,0), T(6.6,-6)], [T(-.6,1), T(.6,-4)]); strands(p, on, STRAW, 4, [T(4.6,6), T(3,0), T(4,-4)])
    bind(p, [T(-9.6,12), T(-11,6), T(-9.8,.2)]); bind(p, [T(-6.4,11.6), T(-7.8,5), T(-6.6,-1.4)])
    for a, l in ((142, 7), (166, 6)): spike(p, V(*T(-27, 8)), a + g('pitch', 0), l, 2.2, STRAW, 3)
    J, K, k, F = hind(p, T, L[2], STRAW, 1)
    for a, l in ((214, 7), (196, 5.6)): spike(p, mix(J, K, .52) + V(-5.4, 0), a, l, 2.4, STRAW, 2)
    for a, l in ((148, 5.6), (178, 5)): spike(p, k + V(-.6, -1), a, l, 2)
    # 갈기: 목덜미를 따라 곤두선 밀 이삭
    m = g('mane', 0) + g('pitch', 0) * .5 + (g('hd', -8) + 12) * .5; nb = V(*T(9,11)); oc = V(*q(-4,5)); crest = path([nb, mix(nb, oc, .5) + V(-1, -2), oc]); z = lambda t: crest[int(round(t * (len(crest) - 1)))]
    for t, a, l, w, tn in ((.62, 126, 16, 6.4, 1), (.34, 140, 18, 6.8, 1), (.06, 156, 17, 6.4, 1), (.76, 118, 15, 6.4, 0), (.48, 133, 18, 7, 0), (.2, 148, 18, 6.8, 0)): wheat(p, z(t) + V(1, 3) - U(a + m) * 1, a + m + wave * (1.5 + 3 * t), l, w, tn)
    # 목
    out = [T(5,10.4), mix(V(*T(8,13)), oc, .45) + V(-.6, -1), q(-5,5.6), q(1,3), q(2,-4), mix(V(*q(-1,-5.4)), V(*T(26,4)), .5) + V(-1, -.4), T(26,3), T(23,-4), T(14,0)]; a, b = V(*T(9,8)), V(*q(-4,3)); e, f = V(*T(20,1)), V(*q(-1,-3))
    on = p.part(out, STRAW, 3, [(4, [a + V(-6, -4), mix(a, b, .5) + V(-1, -7), b + V(-3, -6), b + V(3, 0), mix(a, b, .5) + V(1.6, 1.4), a + V(2, 3)]), (2, [f + V(4, -1), mix(e, f, .5) + V(-.4, -.6), e + V(-3, -1), e + V(2, 10), e + V(12, 4), f + V(5, 6)]), (1, [f + V(3, 1.4), mix(e, f, .5) + V(2.6, 1.6), e + V(3, 2), e + V(9, 8), f + V(6, 6)])], line=1)
    strands(p, on, STRAW, 2, [mix(a, b, .95), mix(a, b, .5) + V(.4, 1.4), mix(a, b, .1) + V(1, 3)], [mix(e, f, .9) + V(-1, -3), mix(mix(a, b, .5), mix(e, f, .5), .55), mix(a, e, .5)]); strands(p, on, STRAW, 1, [mix(e, f, .8), mix(e, f, .4) + V(-1, 0), mix(e, f, .1) + V(-2, 0)])
    u = unit(b - a); n = V(-u[1], u[0]); c = mix(mix(a, e, .5), mix(b, f, .5), .62); bind(p, [c - n * 7.6, c + u * -.8, c + n * 7.4], 2.4); bind(p, [c - n * 7.8 - u * 2.8, c - u * 3.6, c + n * 7.8 - u * 2.8], 2.2)
    for d_, l in ((262, 7), (284, 6)): spike(p, V(*T(24, -1)), d_ + g('pitch', 0), l, 2.4, STRAW, 2)
    # 이쪽 앞다리(머리를 앞다리 사이로 말아 넣은 장면에서는 머리보다 나중에)
    def arm():
        s, e, w, d = fore(p, T, L[0], STRAW, 1)
        for a, l in ((196, 7.4), (216, 6)): spike(p, e + V(-1, 0), a + g('pitch', 0) * (abs(g('pitch', 0)) > 40), l, 2.2, STRAW, 2)
    if not g('tuck'): arm()
    # 머리
    ea = g('ear', 128) + g('hd', -8); J = np.radians(-jaw); r = lambda x, y, *c: q(1 + (x - 1) * np.cos(J) - (y + 2) * np.sin(J), -2 + (x - 1) * np.sin(J) + (y + 2) * np.cos(J), *c)
    def lug(b, da, ramp, L=14.4):
        b = V(*b); u = U(ea + da); v = V(-u[1], u[0]); v = v if v[0] > 0 else -v
        p.part([(*(b - v * 3.2), 1), tuple(b + u * 7 - v * 2.8), (*(b + u * L), 1), tuple(b + u * 7 + v * 2.4), (*(b + v * 3.4), 1)], ramp, 4, [(2, [(*(b + v * .4), 1), tuple(b + u * 7 - v * .6), (*(b + u * (L - 2)), 1), tuple(b + u * 7 + v * 1.8), (*(b + v * 2.8), 1)]), (1, [(*(b + v * 1.4 + u * 1), 1), (*(b + u * 8 + v * .2), 1), (*(b + v * 2.6 + u * 2), 1)])], line=0, calm=0)
    lug(q(.6,5.8), -14, FAR, 12.6)
    p.part([r(0,-1.6,1), r(8,-2.4), r(15,-2), r(20.4,-1.4), r(20.6,-3), r(16,-4.4), r(8,-5.6), r(1,-6), r(-3,-4)], STRAW, 2, [(1, [r(0,-4.8), r(8,-4.4), r(16,-3.4), r(22,-3), r(22,-8,1), r(0,-8,1)]), (3, stroke([r(3,-2.8), r(10,-3), r(18,-2.4)], [(0,.6),(.5,1.4),(1,.6)]))], line=0, calm=0)
    if jaw > 9: p.part([q(2,-1.6), q(9,-2), q(17,-1.4), q(19,-1.2,1), r(18,-2,1), r(10,-2.6), r(3,-2.4)], MAW, 1, [(2, [r(3,-1.6), r(12,-1.8), r(17,-1.8), r(17,-4), r(3,-4)])], line=0, calm=0); [p.part([r(x,-2.2,1), r(x + .9,.6,1), r(x + 2,-2.1,1)], [TOOTH] * 2, 1, line=None, calm=0) for x in (16.4, 13)]
    on = p.part([q(-5,3.4), q(-3,6.4), q(2,7.4), q(6.4,6), q(9.4,3.8), q(15,3), q(20,2.8), q(23,1.6), q(23.2,-.6), q(21,-2), q(14,-2.2), q(8,-2.8), q(4,-4.8), q(-1,-5.6), q(-5,-2)], STRAW, 3, [(4, [q(-5,8), q(3,10), q(8,8), q(10,5), q(24,4), q(24,1.4), q(14,1.3), q(8,2), q(3,4.6), q(-4,4)]), (2, [q(24,-.6), q(14,-.6), q(8,-1), q(3,-2.6), q(-6,-1.6), q(-6,-8), q(8,-6), q(24,-4)]), (5, stroke([q(9.6,2.8), q(14,2.3), q(18.6,2.1)], [(0,.6),(.5,1.3),(1,.6)]))], line=0, calm=0)
    strands(p, on, STRAW, 2, [q(3.6,1), q(0,1.8), q(-4,1)], [q(1.6,5), q(-3,4.6)]); strands(p, on, STRAW, 1, [q(9,-1.4), q(5,-2.6), q(1,-4.6)], [q(1.4,-1.6), q(-3.4,-1)])
    p.part([q(20.4,3.2), q(23.4,2.2), q(23.8,-.2), q(21.6,.2)], [NOSE] * 3, 1, line=None, calm=0)
    if jaw > 5: [p.part([q(x,-1.6,1), q(x + 1.9,-1.6,1), q(x + .7,-1.6 - l,1)], [TOOTH] * 2, 1, line=None, calm=0) for x, l in ((18.6, 3), (15.6, 2), (12.8, 1.8))]
    for a, l, y in ((166, 6.4, -2.6), (188, 7.4, -4), (212, 6, -5)): spike(p, V(*q(-2.6, y)), a + g('hd', -8), l, 2.4)
    lug(q(-2,5.2), 0, STRAW); eye = V(*q(6.4,2.6))
    if g('eye', 1): p.part([q(2.4,3), q(4.4,5.2), q(10,3), q(7,.6), q(4.4,1.2)], [NOSE] * 2, 1, line=None, calm=0); [p.dot(*q(x, y), EMBER[i]) for x, y, i in ((4.2,3.4,0), (5.2,3.3,1), (6.2,3,2), (7.2,2.7,2), (8.2,2.5,1), (5.2,2.3,0), (6.2,2,1), (7.2,1.8,0))]
    else: p.ink(NOSE, [q(4,3), q(6.4,1.8), q(9,2.8)])
    if g('tuck'): arm()
    p.rim('170f1a'); return p.a, dict(eye=tuple(map(float, eye)), paw=(L[0][0] + 4., L[0][1] - 3.), body=tuple(map(float, T.c)))
FEET = [(17, 0), (25, 0), (-23, 0), (-13, 0)]
def poses():
    P = {}
    # 서기: 숨을 쉬며 가슴이 오르내리고, 꼬리 끝과 귀가 뒤따라 움직인다
    P['idle'] = [S(at=(0, -36 + d), head=(34, -11 + d * .5), hd=-12 - d, legs=FEET, tail=(214 - w * 2, 186 - w * 4, 140 - w * 9), jaw=8 + d * 3, ear=132 - e, wave=w) for d, w, e in ((0, 0, 0), (.5, 1, 0), (1.2, 1.6, 4), (1.5, 1, 4), (1, -.4, 0), (.3, -1, 0))]
    # 달리기: 뒷발이 배 밑을 딛고(0) 밀어내고(1) 끝까지 뻗어 차고(2) 네 발이 다 떠서 길게 펴고(3) 앞발이 딛고(4) 몸이 그 위를 지나고(5) 앞발이 떨어지며 등을 말고(6) 뒷발을 앞으로 끌어온다(7)
    P['run'] = [
        S(at=(0, -35), pitch=5, arch=3, head=(32, -10), hd=-12, legs=[(9, -14, -112, 48), (17, -10, -98, 40), (-4, 0), (6, 0)], tail=(206, 190, 160), jaw=10, mane=8),
        S(at=(1, -37), pitch=8, arch=1, head=(33, -11), hd=-10, legs=[(29, -21, -76, 34), (35, -16, -60, 26), (-17, 0, 0, 2), (-7, 0)], tail=(200, 188, 166), jaw=12, mane=10),
        S(at=(2, -39), pitch=8, arch=-1, head=(34, -10), hd=-8, legs=[(39, -20, -14, -4), (43, -13, -4), (-34, -2, -44, 40), (-23, 0, -14, 22)], tail=(196, 184, 170), jaw=14, mane=14),
        S(at=(2, -40), pitch=3, arch=-2, long=1.05, head=(36, -7), hd=-6, legs=[(43, -12, 10), (45, -7, 12), (-57, -15, -122, 62), (-51, -8, -116, 56)], tail=(190, 180, 170), jaw=16, mane=18),
        S(at=(1, -37), pitch=-4, arch=-1, head=(36, -5), hd=-8, legs=[(31, 0), (38, -4, 14), (-51, -24, -142, 78), (-45, -17, -136, 72)], tail=(190, 176, 162), jaw=14, mane=14),
        S(at=(0, -35), pitch=-7, arch=1, head=(35, -4), hd=-10, legs=[(19, 0), (27, 0), (-37, -20, -112, 40), (-30, -16, -104, 34)], tail=(194, 172, 152), jaw=12, mane=8),
        S(at=(0, -34), pitch=-6, arch=4, head=(33, -5), hd=-12, legs=[(6, 0, -12, 26), (15, 0, 0, 6), (-20, -12, -52, 4), (-12, -9, -42, 0)], tail=(202, 176, 148), jaw=10, mane=6),
        S(at=(0, -34), pitch=0, arch=5, head=(32, -8), hd=-12, legs=[(-8, -10, -116, 60), (1, -7, -104, 52), (4, -7, 6), (13, -4, 10)], tail=(208, 184, 152), jaw=9, mane=6)]
    # 앞발로 긁기: 무게를 뒤로 싣고 앞발을 높이 들었다가(0) 내리찍고(1) 몸 밑까지 끌어당긴다(2). 갈기가 곤두선다
    P['scratch'] = [S(at=(-5, -33), pitch=-7, arch=1, head=(35, -1), hd=-20, legs=[(29, -13, -58, 18), (22, 0), (-27, 0), (-17, 0)], tail=(168, 140, 104), jaw=9, ear=150, mane=-14, wave=1), S(at=(-6, -31), pitch=-10, arch=1, head=(35, 2), hd=-24, legs=[(25, 0), (22, 0), (-27, 0), (-17, 0)], tail=(160, 130, 96), jaw=17, ear=154, mane=-20, wave=2), S(at=(-7, -31), pitch=-11, arch=2, head=(34, 3), hd=-26, legs=[(5, 0, -10, 20), (22, 0), (-27, 0), (-17, 0)], tail=(156, 126, 92), jaw=22, ear=156, mane=-24, wave=3)]
    # 내달리기: 귀와 갈기를 눕히고 입을 벌린 채 전력으로. 쭉 펴고(0) 앞발로 딛고(1) 몸을 접고(2) 뒷발로 찬다(3)
    P['dash'] = [
        S(at=(4, -36), pitch=1, arch=-3, long=1.1, head=(38, -4), hd=-2, jaw=28, legs=[(50, -16, 6), (47, -9, 10), (-61, -17, -124, 64), (-55, -9, -118, 58)], tail=(186, 180, 176), ear=168, mane=26),
        S(at=(4, -34), pitch=-6, arch=-1, long=1.04, head=(37, -2), hd=-4, jaw=26, legs=[(28, 0), (36, -3, 12), (-48, -23, -140, 80), (-42, -17, -134, 74)], tail=(184, 176, 168), ear=166, mane=24),
        S(at=(4, -32), pitch=-3, arch=5, head=(34, -5), hd=-6, jaw=22, legs=[(-7, -9, -116, 60), (3, -5, -104, 52), (9, -6, 6), (18, -4, 10)], tail=(192, 180, 164), ear=160, mane=20),
        S(at=(4, -35), pitch=8, arch=0, long=1.04, head=(35, -9), hd=-4, jaw=26, legs=[(41, -21, -14, -4), (45, -13, -4), (-31, -1, -42, 38), (-19, 0, -14, 20)], tail=(192, 184, 176), ear=166, mane=24)]
    # 멈추기: 앞발을 뻗어 버티고 엉덩이가 내려앉았다가(0) 뒷발을 디디며 일어선다(1)
    P['skid'] = [S(at=(-6, -30), pitch=12, arch=3, head=(31, -14), hd=-2, jaw=14, legs=[(29, 0), (36, 0), (-14, 0), (-5, 0)], tail=(176, 150, 120), ear=140, mane=-6), S(at=(-3, -33), pitch=6, arch=2, head=(32, -12), hd=-8, jaw=18, legs=[(23, 0), (31, 0), (-19, 0), (-10, 0)], tail=(192, 164, 130), ear=136, mane=0)]
    # 앞발이 바닥에 녹아붙었다: 앞발은 (22, 0) 과 (28, 0) 에서 움직이지 않고, 몸이 그 위를 넘어 한 바퀴 구른다
    F = [(22, 0), (28, 0)]
    P['flip'] = [
        S(at=(12, -36), pitch=-28, arch=3, head=(32, 9), hd=-52, jaw=22, legs=[*F, (-32, -30, -130, 70), (-25, -24, -122, 62)], tail=(160, 150, 146), ear=160, mane=16),
        S(at=(28, -46), pitch=-84, arch=4, head=(15, 24), hd=-158, jaw=16, legs=[*F, (20, -96, 128, 150), (33, -98, 100, 160)], tail=(104, 98, 100), ear=172, mane=24, tuck=1),
        S(at=(48, -36), pitch=-140, arch=4, head=(-8, 20), hd=-186, jaw=16, legs=[*F, (72, -80, 60, 196), (86, -74, 40, 204)], tail=(46, 42, 48), ear=184, mane=44, tuck=1),
        S(at=(60, -17), pitch=-178, arch=0, head=(-33, 4), hd=-184, jaw=22, legs=[(28, -12, 170, 60), (38, -4, 176, 50), (82, -50, 40, 190), (96, -42, 20, 206)], tail=(4, 10, 26), ear=188, mane=34)]
    # 붙은 채 버둥거리기: 앞발은 그대로, 뒷다리로 버티며 몸을 뒤로 잡아당기고 머리를 흔든다
    P['stuck'] = [S(at=(-3 + x, -27 + a), pitch=-16 + b, arch=1 + x * .3, head=(34, 3 + d), hd=-14 + e, jaw=12 + abs(e), legs=[(22, 0), (30, 0), (-30, 0), (-19, 0)], tail=(168 + e, 140 + e * 2, 110 + e * 3), ear=146 - e, mane=-10, wave=e * .3) for x, a, b, d, e in ((0, 0, 0, 0, 0), (-3, -1, -3, -3, 9), (-4, 1, 1, 2, -7), (-1, 0, -1, 1, 4))]
    P['hurt'] = [S(at=(-5, -40), pitch=22, arch=-2, head=(26, -20), hd=30, jaw=28, legs=[(22, -18, -74, 24), (31, -13, -58, 14), (-26, 0, -12, 4), (-15, 0)], tail=(228, 206, 180), ear=170, mane=20, eye=0)]
    # 부딪혀 어지러운 장면: 다리를 벌리고 머리를 낮춰 턴다
    P['daze'] = [S(at=(-3, -32 + a), pitch=-6, arch=2, head=(33, 0 + b), hd=-24 + e, jaw=10, legs=[(20, 0), (31, 0), (-27, 0), (-14, 0)], tail=(222, 208, 190 + e), ear=150 + e * 2, mane=2 + e * .3, wave=e * .4, eye=0) for a, b, e in ((0, 2, 0), (-.6, 0, 9), (0, 2, -2), (.4, 3, -9))]
    # 지친 장면: 고개를 떨구고 입을 벌린 채 옆구리가 들썩인다
    P['pant'] = [S(at=(-1, -34 + a), pitch=-4 + a * .6, arch=1.5 - a, head=(33, -3 + b), hd=-16 - b, jaw=18 + b * 2, legs=[(19, 0), (28, 0), (-25, 0), (-14, 0)], tail=(226, 214, 190), ear=146 - b * 2, mane=6, wave=b * .5) for a, b in ((0, 0), (-1, -1), (-1.6, -.6), (-.6, 1))]
    return P
class hound:
    """시트 한 벌. 발바닥의 검은 선까지 땅 위에 있게 한 칸 올려 그린다"""
    W, H, OX, OY = W, H, OX, OY; POSE = poses()
    @staticmethod
    def draw(o): a, p = draw(hound.POSE[o['fn']][o['i']]); a = np.roll(a, -1, 0); a[OY:] = 0; return a, p
    @staticmethod
    def anims(): return {n: [dict(fn=n, i=i) for i in range(len(L))] for n, L in hound.POSE.items()}
STAND = hound.POSE['idle'][0]
