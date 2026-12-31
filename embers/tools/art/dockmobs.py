"""6스테이지 폐화물 부두의 일반몹: 갈고리 하역꾼(docker), 제동수(brakeman), 눈붙이 신호등(semaphor). 붓은 cel.py.
하역꾼은 한쪽 팔만 바닥까지 늘어난 인부, 제동수는 낮은 손수레 뒤에 매달린 작업 인형, 신호등의 눈은 게임이 얹는다(anchor: eye)."""
import numpy as np
from figure import *
from cel import Cel, Bone, Cloth, hinge, stroke, path, loop, unit, ang
from charon import ik, hand, grip, plug, LIGHT
K_ = '170f1a'; S = dict
OIL = ['2a1016', '5c2420', '96432a', 'c96f38', 'e8a35a', 'fbd9a0']                  # 젖은 주황 우비
OILF = ['1f0c14', '3f1a1c', '682f24', '8f4c2c', 'b0713f', 'd0a06c']
SKIN = ['221a26', '4a3c50', '78687c', 'a596a2', 'cbc0c2', 'e9e2da']; SKINF = ['1c1520', '382d3e', '5a4d60', '7e7180', '9f94a0', 'bdb4ba']
GUM = ['0d1016', '1b242e', '2e3d48', '4a5f68', '7f989c']                            # 고무장화
IRON = ['14121c', '2e303e', '54596a', '8b93a2', 'c6ccd2', 'f3f4ee']
RUST = ['1c0f12', '45211d', '743a28', 'a3593a', 'c98558']; WOOD = ['1c120f', '3f2a20', '64452f', '8c6643', 'b48c5e']
RED = ['2a0c12', '6a1c1f', 'a8302a', 'd8573c', 'f79a68']; JEAN = ['11141f', '263048', '3d4d6c', '5c7093', '8da2ba']; SACK = ['241a14', '5b4430', '8f7048', 'bf9d68', 'e2c890', 'f6e7bd']
ROPE = ['1f1712', '5a4630', '8f744c', 'bfa270', 'e3cd98']; GLOW = ['3a1c0c', 'c9681f', 'ffb84a', 'fff0b8']
WARN = []
def P(b=None, **k): q = dict(b or {}); q.update(k); return q
def lit(b): return 1 if b.n @ LIGHT > -.05 else -1

def limb(p, a, b, ramp, us=(.0, .3, .6, .85), vs=(.15, .5, .8, 1.), cap=-3, seam=None, end=1.02):
    """이어진 두 뼈(위팔·아래팔, 넓적다리·정강이). 빛은 위에서 앞으로"""
    out = [a.at(cap, 0)] + hinge(a, b, 1, us, vs) + [b(end, 0)] + hinge(a, b, -1, us, vs)[::-1]; A, B = (lambda u, s, *c: a(u, s * lit(a), *c)), (lambda u, s, *c: b(u, s * lit(b), *c))
    p.part(out, ramp, 3, [(2, [A(-.4,-1.7,1), A(-.1,-.1), A(.5,.1), A(1.05,0), A(1.1,-1.8,1)]), (1, [A(-.2,-1.8,1), A(.1,-.66), A(.6,-.5), A(1.1,-.6), A(1.1,-1.9,1)]), (2, [B(-.06,-1.7,1), B(0,0), B(.5,-.1), B(1.1,.1,1), B(1.1,-1.8,1)]), (1, [B(0,-1.8,1), B(.1,-.6), B(.6,-.56), B(1.1,-.5,1), B(1.1,-1.8,1)]),
        (4, stroke([A(-.04,.5), A(.35,.62), A(.86,.56)], [(0,1),(.4,2.4),(1,1)])), (4, stroke([B(.1,.6), B(.5,.6), B(.9,.56)], [(0,.8),(.4,2),(1,.8)])), (1, stroke([a(.86,-1), a(.94,-.1), a(.98,.7)], [(0,2),(.5,1.2),(1,.4)]))], line=0, seam=seam)
def hook(p, c, d, k=1.):
    """하역 갈고리. c = 줄이 매인 고리, d = 자루가 뻗은 각도. 돌려주는 값: 갈고리 끝"""
    f = U(d); n = V(-f[1], f[0]); n = n if n[0] > 0 or abs(n[0]) < .05 and n[1] > 0 else -n; q = lambda x, y: tuple(V(*c) + f * x * k + n * y * k); L = [q(3, 0), q(11, 0), q(17, -2.4), q(22.4, 0), q(23.4, 5.6), q(19.4, 10.4), q(13.4, 10)]
    p.part(stroke(L, [(0, 3.2 * k), (.4, 4.4 * k), (.7, 4.2 * k), (.9, 3 * k), (1, .8)]), IRON, 3, [(1, stroke(L, [(0, 1.4), (.6, 1.8), (1, .4)], off=-.55)), (5, stroke(L, [(0, .6), (.5, 1.2), (1, .4)], off=.42))], line=0); p.part(loop([q(-2.4,0), q(0,-2.8), q(3.4,-2.2), q(4.6,0), q(3.4,2.2), q(0,2.8)]), IRON, 3, [(0, [q(-.4,0), q(1,-1), q(2.4,0), q(1,1)])], line=0); return V(*L[-1])

# ───────── 갈고리 하역꾼 ─────────
def docker_(o):
    """C = 가슴, H = 골반, N = 긴 팔의 손목, F = 짧은 팔의 손목, A/B = 두 장화 (뒤꿈치 x, y, 각도), hk = 쥔 갈고리의 각도(None 이면 손이 비었다)"""
    g = o.get; W, H_, OX, OY = 320, 190, 150, 160; p = Cel(W, H_, OX, OY); C, H = V(*g('C')), V(*g('H')); ax = unit(H - C); n = V(ax[1], -ax[0]); n = n if n[0] > 0 else -n; T = lambda x, y, *c: (*(C + n * x - ax * y), *c); out = {}; sw = g('sway', 0.)
    def boots(b, near):
        x, y, d = b; f = U(d); u = V(f[1], -f[0]); q = lambda a, c, *r: (*(V(x, y) + f * a + u * c), *r); kn = V(*q(3.4, 20)); hp = H + V(3 if not near else -4, 5); r = GUM if near else [GUM[0], '141b24', '222e38', '374851', '5d7379']
        p.part(stroke([tuple(hp), tuple(mix(hp, kn, .55) + V(2, 0)), tuple(kn)], [(0, 13), (.6, 10.6), (1, 9.4)]), JEAN if near else [JEAN[0], '1a2134', '2a364e', '3f4f6c', '5d708c'], 2, [(1, stroke([tuple(hp - V(4, 0)), tuple(kn - V(3.4, 0))], 4)), (3, stroke([tuple(hp + V(3, 0)), tuple(kn + V(2, 0))], 2))], line=0)
        p.part([q(-2.4,20.4,1), q(9.2,20,1), q(8.4,11), q(10.4,7.4), q(15.4,6), q(18.6,3.4), q(18.6,0,1), q(-1.8,0,1), q(-2.4,3), q(-.6,8), q(-1.8,14)], r, 2, [(1, [q(-6,22,1), q(1,22), q(1.6,12), q(1,6), q(6,2.4), q(20,2,1), q(20,-2,1), q(-6,-2,1)]), (3, stroke([q(6.4,19), q(6.2,11), q(10,6), q(15.6,4.4)], [(0,1.6),(.4,2.4),(1,1)])), (4, stroke([q(12.4,5), q(16,3.6)], 1.2)), (0, stroke([q(-2,1), q(19,1)], 1.2)), (4, stroke([q(-2,19.4), q(9,19)], 1.2))], line=0)
    A, B = g('A'), g('B'); boots(B, 0)
    # 짧은 팔(저쪽)
    s2, w2 = V(*T(7, 3)), V(*g('F')); e2 = ik(s2, w2, 17, 16, g('eF', 1)); d2 = ang(w2 - e2) if g('pF') is None else g('pF')
    def arm2(): hand(p, w2, d2, .74, g('cF', .7), 1, SKINF, .1); limb(p, Bone(s2, e2, 1, [(0, 6), (1, 5)], [(0, 6), (1, 5)]), Bone(e2, w2, 1, [(0, 5), (1, 5.6)], [(0, 5), (1, 5.6)]), OILF)
    if not g('Ftop'): arm2()
    boots(A, 1)
    hb, hf = V(*g('hb', (H[0] - 15, H[1] + 19))), V(*g('hf', (H[0] + 15, H[1] + 18))); w = g('w', 0.); ribs = [[T(-9,8), T(-13,-8), T(-12,-24), tuple(hb + V(sw, 0))], [T(-3,9), T(-5,-10), T(-4,-26), tuple(mix(hb, hf, .33) + V(sw * .8, 3))], [T(4,8), T(5,-10), T(5,-26), tuple(mix(hb, hf, .68) + V(sw * .7, 3))], [T(9.6,5), T(13 + w,-8), T(11.4 + w * .7,-24), tuple(hf + V(sw * .5, 0))]]; c = Cloth(ribs); Z = lambda *q: c.shape(list(q))
    p.part(Z((0,0,1), (.4,-.03), (.75,-.02), (1,0,1), (1.01,.4), (1,1,1), (.86,1.03), (.72,.985), (.56,1.03), (.4,.98), (.24,1.03), (.1,.985), (0,1,1), (-.01,.4)), OIL, 3, [(2, Z((-.2,-.1,1), (.42,-.1), (.36,.5), (.44,1.1,1), (-.2,1.1,1))), (1, Z((-.2,-.1,1), (.13,-.1), (.12,.5), (.2,1.1,1), (-.2,1.1,1))), (1, stroke([c(.42,.36), c(.4,.7), c(.42,1.06)], [(0,.6),(.6,2.6),(1,3)])), (2, stroke([c(.68,.42), c(.7,.75), c(.68,1.06)], [(0,.6),(1,3)])), (4, stroke([c(.86,.06), c(.88,.4), c(.84,.92)], [(0,1),(.4,3),(1,1.4)])), (5, stroke([c(.88,.12), c(.9,.34), c(.88,.5)], [(0,.6),(.5,1.5),(1,.4)])), (4, stroke([c(.54,.5), c(.54,.95)], [(0,.4),(.6,1.8),(1,1)])), (1, stroke([c(.74,.02), c(.76,.5), c(.74,1.04)], 1.2)),
        (5, stroke([c(.3,.1), c(.24,.18)], 1.3)), (4, stroke([c(.2,.86), c(.21,.95)], 1.2)), (5, stroke([c(.6,.9), c(.6,.97)], 1.2))], line=0)
    r_ = lambda u, v: c(u, v); p.part([r_(-.02,.47), r_(.5,.5), r_(1.02,.46), r_(1.02,.515), r_(.5,.56), r_(-.02,.53)], ROPE, 2, [(3, stroke([r_(0,.485), r_(.5,.515), r_(1,.475)], 1.2))], line=0)                       # 허리에 맨 줄
    # 머리: 뒤로 젖힌 두건, 젖은 머리칼, 방진 마스크
    hd = g('head', 0.); hc = V(*T(9, 15)) + V(*g('nod', (0, 0))); f = U(hd); u = V(f[1], -f[0]); q = lambda x, y, *r: (*(hc + f * x + u * y), *r)
    p.part([T(-11,5), T(-13,12), T(-8,17), T(-1,17), T(6,12), T(9,5), T(0,3)], OIL, 2, [(1, [T(-14,4,1), T(-8,5), T(-7,12), T(0,14), T(4,20,1), T(-16,20,1)]), (4, stroke([T(-10,14), T(-4,15.6), T(3,12)], [(0,.6),(.5,1.6),(1,.6)]))], line=0); p.part([T(1,5), T(8,5), q(4,-7), q(-6,-5)], SKIN, 1, line=0)
    fk = .7; Q = lambda x, y, *r: q((x - 1) * fk, (y + 1) * fk, *r)                                                    # 얼굴은 긴 옆얼굴. 눈은 희게 멀었다
    p.part([Q(-3,11), Q(2.6,12.2), Q(6.8,10), Q(8.8,6.4), Q(8.8,3.6), Q(7.8,1.8,1), Q(9,-.4), Q(11.6,-3.4), Q(11.8,-5.2), Q(8.8,-6,1), Q(9.6,-7.8), Q(8.6,-9), Q(9,-10.6), Q(9.4,-13.4), Q(7,-15.8), Q(2.4,-15.8), Q(-2,-12.4), Q(-5.6,-8), Q(-7,0), Q(-6.4,7)], SKIN, 3, [(2, [Q(-10,13,1), Q(-1.6,12), Q(-.6,4), Q(-.2,-4), Q(2,-9), Q(3.6,-18,1), Q(-12,-18,1)]), (1, [Q(-10,4,1), Q(-4,3), Q(-3,-6), Q(1,-13), Q(3,-18,1), Q(-12,-18,1)]), (4, [Q(3,9.6), Q(7,8.6), Q(8,4.6), Q(4,4.6)]), (4, [Q(3,-1.6), Q(6.4,-1.8), Q(6.8,-4), Q(3.4,-4.4)]), (1, [Q(2.4,3.2), Q(8.6,3.4), Q(7.6,-.2), Q(3,-.2)]), (5, stroke([Q(8.8,-1), Q(10.8,-3.6)], 1.3)), (2, [Q(1.4,-6), Q(4.4,-7), Q(4.6,-10), Q(2,-9)])], line=0)
    p.part([Q(-4,-5), Q(0,-8.4), Q(5,-8.6), Q(8.8,-8), Q(9.4,-10.6), Q(10,-14), Q(7,-17), Q(2,-16.6), Q(-2.6,-12.6)], ['221a26', '3c3a48', '5f6070', '888c98', 'b4b8bc'], 2, [(1, [Q(-6,-6,1), Q(0,-10), Q(2,-19,1), Q(-6,-19,1)]), (3, stroke([Q(4.6,-10), Q(8,-13)], 2))], line=None); p.line(SKIN[0], Q(5.4,-9), Q(8.4,-8.8))                                   # 허옇게 센 짧은 수염
    X, Y = [int(np.floor(v)) for v in V(*Q(6.6, 1.4))]; p.dot(X - 1, Y, 'dfe8e6', 3, 2); p.dot(X, Y, 'ffffff', 2, 1); p.line(SKIN[0], Q(3.4,3.2), Q(8.2,2.8)); out['eye'] = V(X + .5, Y + .5)
    p.part([Q(-4.6,1.8), Q(-2.2,2.4), Q(-1.2,0), Q(-2.2,-3.6), Q(-4,-2.6)], SKIN, 2, [], line=0)
    p.part([Q(-8.6,1,1), Q(-9.4,7), Q(-7,13), Q(-1,16), Q(5,14.6), Q(8.8,10), Q(9.4,5.6,1), Q(4,6.6), Q(-2,5.4), Q(-5,2.4)], ['12161e', '22303a', '37505a', '56767a', '86a4a0'], 2, [(1, [Q(-11,0,1), Q(-6,3), Q(-5,9), Q(-1,18,1), Q(-12,18,1)]), (3, stroke([Q(-4,11.6), Q(1,13.6), Q(6,11)], [(0,.6),(.5,2.4),(1,.6)])), (4, stroke([Q(1,13.8), Q(4.6,12.6)], 1.1))], line=0); p.part([Q(-8.8,.4,1), Q(-5,2.6), Q(-2,5.4), Q(4,6.8), Q(9.8,5.6,1), Q(9.8,8.6,1), Q(4,9.8), Q(-3,8.4), Q(-6.6,5.6), Q(-9.6,3.8,1)], ['12161e', '22303a', '37505a', '56767a', '86a4a0'], 2, [(3, stroke([Q(-3,7.6), Q(4,9), Q(9,8)], 1.2))], line=0)
    # 긴 팔: 소매는 팔꿈치 위에서 끝나고, 맨살의 아래팔이 바닥까지 늘어졌다
    s, wr = V(*T(-5, 3)), V(*g('N')); l1, l2 = g('l', (32, 36)); far = np.hypot(*(wr - s)) - l1 - l2 + .5
    if far > 0: l1 += far * .47; l2 += far * .53
    e = ik(s, wr, l1, l2, g('eN', 1)); d = ang(wr - e) if g('pN') is None else g('pN'); a, b = Bone(s, e, 1, [(-.1, 6), (0, 8.4), (.4, 6.4), (.75, 5), (1, 5)], [(-.1, 6), (0, 8.4), (.4, 6.6), (.75, 5), (1, 4.6)]), Bone(e, wr, 1, [(0, 4.6), (.3, 5.2), (.7, 3.8), (1, 3.4)], [(0, 4.8), (.3, 5.4), (.7, 3.8), (1, 3.4)]); hk = g('hk')
    if hk is not None: h = wr + unit(wr - e) * 5; out['tip'] = hook(p, h + U(hk) * 2, hk, .84); grip(p, h, U(hk + 180), wr, .8, SKIN); out['hand'] = h
    else: hand(p, wr, d, .92, g('cN', .5), 1, SKIN, g('sN', .1)); out['hand'] = wr + U(d) * 8
    limb(p, a, b, SKIN); 
    for t in (.24, .5): p.ink(SKIN[2], [b(t, -.5), b(t + .16, .1), b(t + .3, .0)])
    m = lambda u_, s_, *c_: a(u_, s_ * lit(a), *c_); p.part([a.at(-7, 0), a(-.05, 1.12), a(.2, 1.2), a(.46, 1.3), a(.6, 1.46), a(.63, 0), a(.58, -1.46), a(.42, -1.28), a(.2, -1.2), a(-.05, -1.12)], OIL, 3, [(2, [m(-.5,-1.8,1), m(-.3,-.1), m(.3,0), m(.7,0), m(.8,-2,1)]), (1, [m(-.3,-1.9,1), m(0,-.7), m(.4,-.6), m(.7,-.7), m(.8,-2,1)]), (4, stroke([m(-.1,.6), m(.2,.74), m(.52,.8)], [(0,1),(.4,2.8),(1,1.2)])), (5, stroke([m(0,.7), m(.2,.8)], 1.3)), (1, stroke([a(.5,-1.4), a(.56,0), a(.52,1.4)], 1.3))], line=0)
    if g('Ftop'): arm2()
    plug(p); p.rim(); return p, out
def docker_poses():
    I = S(C=(2, -66), H=(-4, -38), A=(-17, 0, 0), B=(2, 0, 0), N=(12, -26), F=(20, -38), hk=-92, head=-6, eN=1)
    idle = []; walk = []
    for i in range(6): s = np.sin(2 * np.pi * i / 6); c = np.sin(2 * np.pi * i / 6 - 1); idle.append(P(I, C=(2 + s * .4, -66 + s * 1.2), N=(12 + c * 1.4, -26 + s * .8), F=(20, -38 + s), hk=-92 + c * 5, head=-6 + c * 2, sway=c * 1.4))
    for i in range(6): t = 2 * np.pi * i / 6; s, c = np.sin(t), np.cos(t); walk.append(P(I, C=(6, -65 - abs(s)), H=(-3, -38 - abs(s)), A=(-8 + 14 * c, -max(0, s) * 7, 14 * c if s > 0 else 0), B=(-8 - 14 * c, -max(0, -s) * 7, -14 * c if s < 0 else 0), N=(16 - 13 * c, -26 - abs(c) * 2), F=(18 + 8 * c, -38), hk=-92 - 14 * c, sway=-2.4 * c, head=-8, eN=1))
    LOW = P(I, C=(10, -56), H=(-6, -34), A=(-22, 0, 0), B=(6, 0, 0), F=(16, -30), nod=(1, -1), head=-14, w=2)
    scrape = [P(LOW, N=(46, -21), hk=-44), P(LOW, C=(8, -57), N=(28, -19), hk=-40), P(LOW, C=(5, -58), N=(8, -19), hk=-34)]
    wind = [P(I, C=(-2, -60), H=(-6, -35), A=(-24, 0, 0), B=(6, 0, 0), N=(-46, -58), hk=160, eN=-1, F=(24, -52), pF=30, head=-4, sway=2), P(I, C=(-4, -58), H=(-7, -34), A=(-24, 0, 0), B=(6, 0, 0), N=(-54, -46), hk=176, eN=-1, F=(24, -54), pF=30, head=-4, sway=3)]
    cast = [P(LOW, C=(16, -52), H=(-4, -32), A=(-26, 0, -14), B=(10, 0, 0), N=(66, -20), hk=None, pN=-6, cN=.1, sN=.7, F=(-8, -34), pF=-150, sway=-5, head=-10), P(LOW, C=(15, -53), H=(-4, -32), A=(-26, 0, -12), B=(10, 0, 0), N=(62, -18), hk=None, pN=-12, cN=.3, sN=.4, F=(-4, -32), pF=-140, sway=-2, head=-10)]
    R_ = P(I, C=(8, -56), H=(-7, -34), A=(-22, 0, 0), B=(6, 0, 0), hk=None, head=-24, nod=(1, -2), cN=1., Ftop=1, w=2)
    reel = [P(R_, N=(40, -26), pN=-10, F=(20, -40), pF=20, cF=1.), P(R_, C=(6, -57), N=(24, -36), pN=20, F=(30, -32), pF=0, cF=1.), P(R_, C=(7, -56.6), N=(16, -42), pN=30, F=(34, -28), pF=-6, cF=1.), P(R_, N=(34, -30), pN=0, F=(22, -38), pF=16, cF=1.)]
    tug = [P(LOW, N=(44, -23), hk=-60, C=(3 + i, -58 + i), H=(-9, -34), A=(-24, 0, 0), B=(6, 0, 0), F=(36, -24), Ftop=1, pF=-20, cF=1., head=-4 + i * 4) for i in (0, 2, 1, 3)]
    return S(idle=idle, walk=walk, scrape=scrape, wind=wind, cast=cast, reel=reel, stuck=tug, hurt=[P(I, C=(-7, -64), H=(-1, -38), N=(-22, -32), hk=-120, F=(18, -54), pF=40, cF=.2, head=16, sway=4, nod=(-2, 0))])

# ───────── 제동수 ─────────
def disc(p, c, r, ramp, a=0., spokes=3, rim=3., hub=2.6, holes=True, fill=None):
    """바퀴. a = 돌아간 각도. holes = 쇠바퀴(속이 찬 판에 구멍), 아니면 살이 드러난 손바퀴. fill = 살 사이로 보이는 어둠"""
    c = V(*c); ring = lambda q, n=36: np.array([c + V(np.cos(t), np.sin(t)) * q for t in np.linspace(0, 2 * np.pi, n, endpoint=False)]); corner = lambda x, y: tuple(c + V(x, y) * r) + (1,)
    p.part(ring(r), ramp, 2, [(3, [corner(-1.5, -1.5), corner(.6, -1.5), corner(-1.5, .6)]), (1, [corner(1.5, 1.5), corner(.1, 1.5), corner(1.5, .1)])], line=0, calm=0)
    if holes: p.part(ring(r - rim), ramp, 2, [(1, [corner(-1, -1), corner(.5, -1), corner(-1, .5)])], line=1, calm=0); [p.dot(*(c + U(a + i * 360 / spokes) * (r - rim) * .62 - V(1, 1)), ramp[0], 3, 3) for i in range(spokes)]; p.dot(c[0] - 1, c[1] - 1, ramp[4], 3, 3); return
    p.part(ring(r - rim), [ramp[0], fill or '1a1620'], 1, [], line=0, calm=0)
    for i in range(spokes): d = U(a + i * 180 / spokes); p.part(stroke([tuple(c - d * (r - rim + .8)), tuple(c + d * (r - rim + .8))], 2.6), ramp, 3, [(2, stroke([tuple(c - d * r), tuple(c)], 3))], line=None, calm=0)
    p.part(ring(hub, 10), ramp, 3, [], line=0, calm=0)
def cart_(o):
    """tilt = 앞이 내려앉은 각도, rear = 뒤가 들린 정도, roll = 바퀴가 돌아간 각도, wh = 제동륜 각도. 인형: Q = 골반, C = 가슴, hd = 머리의 기울기, N/F = 두 손, L = 두 발끝"""
    g = o.get; W, H_, OX, OY = 320, 180, 160, 150; p = Cel(W, H_, OX, OY); out = {}; tl = np.radians(g('tilt', 0.)); f, u = V(np.cos(tl), np.sin(tl)), V(np.sin(tl), -np.cos(tl)); O = V(28, -9 + g('sink', 0.)); X = lambda x, y, *c: (*(O + f * (x - 28) + u * (y - 9)), *c); Y = lambda q: V(*X(q[0], -q[1]))
    front = g('front', 0)
    def leg(h, t, near): k = mix(h, t, .5) + V(-3, -2) * (1 if near else .4); r = JEAN if near else [JEAN[0], '1a2134', '2a364e', '3f4f6c', '5d708c']; p.part(stroke([tuple(h), tuple(k), tuple(t)], [(0, 9), (.5, 7), (1, 6.4)]), r, 2, [(1, stroke([tuple(h), tuple(k), tuple(t)], 3, off=.4)), (3, stroke([tuple(h), tuple(k), tuple(t)], 1.6, off=-.3))], line=0); d = unit(t - k); s = V(d[1], -d[0]); s = s if s[0] > 0 else -s; p.part([tuple(t - d * 1 - s * 4), tuple(t - d * 1 + s * 4), tuple(t + d * 3 + s * 8), tuple(t + d * 6 + s * 7.6), tuple(t + d * 6 - s * 4)], WOOD, 2, [(3, stroke([tuple(t + s * 2), tuple(t + d * 3 + s * 7)], 1.6))], line=0)
    def arm(s, w, near, side=1): e = ik(s, w, 15, 15, side); r = JEAN if near else [JEAN[0], '1a2134', '2a364e', '3f4f6c', '5d708c']; limb(p, Bone(s, e, 1, [(0, 5.4), (1, 4)], [(0, 5.4), (1, 4)]), Bone(e, w, 1, [(0, 4), (1, 4.4)], [(0, 4), (1, 4.4)]), r + [r[-1]]); p.part(loop([tuple(w + unit(w - e) * 2 + U(t) * 4.4) for t in range(0, 360, 40)]), SACK, 3, [(1, [tuple(w + V(-6, 1)), tuple(w + V(6, 1)), tuple(w + V(6, 9)), tuple(w + V(-6, 9))])], line=0); p.part(loop([tuple(e + U(t) * 3.6) for t in range(0, 360, 45)]), WOOD, 3, [], line=0)
    def doll(part):
        Q, C = V(*g('Q')), V(*g('C')); ax = unit(Q - C); n = V(ax[1], -ax[0]); n = n if n[0] > 0 else -n; n = -n if g('flip') else n; T = lambda x, y, *c: (*(C + n * x - ax * y), *c); N, F = V(*g('N')), V(*g('F'))
        if part == 0: [leg(Q + V(i * 3 - 1, 1), V(*t), i == 0) for i, t in reversed(list(enumerate(g('L'))))]; arm(V(*T(5, 3)), F, 0, g('eF', 1)); return
        L = np.hypot(*(Q - C)); p.part([T(-7,5), T(0,8), T(6,6), T(8,-2), T(7,-L * .6), T(7,-L - 3), T(-7,-L - 3), T(-8,-L * .6), T(-9,-1)], JEAN, 3, [(2, [T(-12,8,1), T(-1,8), T(-1,-L - 6,1), T(-12,-L - 6,1)]), (1, [T(-12,8,1), T(-5,6), T(-5,-L - 6,1), T(-12,-L - 6,1)]), (4, stroke([T(5,3), T(6,-4), T(5,-L)], [(0,.6),(.4,2.2),(1,.8)]))], line=0); p.part([T(-1,6,1), T(3,6,1), T(3.6,-L - 2,1), T(-1.4,-L - 2,1)], RED, 2, [(1, [T(-2,8,1), T(.6,8,1), T(.6,-L - 4,1), T(-2,-L - 4,1)])], line=0); [p.dot(*T(1, -y), SACK[4], 1, 1) for y in (3, 9, 15)]
        h = V(*T(1, 15)) + V(*g('nod', (0, 0))); a = U(g('hd', 0)); b = V(a[1], -a[0]); m = -1 if g('flip') else 1; q = lambda x, y, *c: (*(h + a * x * m + b * y), *c)                                                                            # 자루로 꿰맨 얼굴에 용접 안경
        p.part([q(-3,-8), q(3,-8), T(4,5), T(-3,5)], SACK, 1, line=0); p.part([q(-8,4), q(-5,9), q(1,10.4), q(7,8), q(9,2), q(8,-5), q(3,-9.4), q(-4,-8.6), q(-8,-3)], SACK, 3, [(2, [q(-12,12,1), q(-2,12), q(-2,0), q(1,-12,1), q(-12,-12,1)]), (1, [q(-12,2,1), q(-6,2), q(-3,-7), q(4,-9), q(4,-14,1), q(-12,-14,1)]), (4, stroke([q(1,8), q(6,6), q(7.4,1)], [(0,.6),(.5,2),(1,.6)]))], line=0)
        p.line(SACK[0], q(1,-4.6), q(8,-3.8)); [p.line(SACK[0], q(x, -3), q(x, -5.8)) for x in (2.4, 4.6, 6.8)]; p.line(BLK, q(-8,2.6), q(2,2.6), w=2); p.part(loop([q(4.6 + 4 * np.cos(t), 2 + 3.8 * np.sin(t)) for t in np.linspace(0, 6.28, 12, endpoint=False)]), IRON, 2, [(3, [q(0,8,1), q(10,8,1), q(6,3), q(0,2,1)])], line=0); ex = V(*q(4.8, 2)); out['eye'] = ex; c = g('lens', 1); p.dot(ex[0] - 1.4, ex[1] - 1.4, GLOW[1] if c else IRON[1], 4, 4); p.dot(ex[0] - .4, ex[1] - .4, GLOW[2] if c else IRON[2], 2, 2)
        p.part([q(-9,5), q(-6,10), q(0,13), q(6,10.6), q(9,5.6), q(12,4.4,1), q(12,6.6), q(6,6.4), q(-2,7)], RED, 2, [(3, stroke([q(-3,11), q(3,11)], 2)), (1, [q(-10,4,1), q(-5,6), q(-4,12), q(-10,12,1)])], line=0); arm(V(*T(-5, 3)), N, 1, g('eN', 1))
    if not front: doll(0)
    # 손수레
    wy = 9; disc(p, V(-21, -9 - g('rear', 0.)) if g('rear') else V(*X(-21, wy)), 9, IRON, -g('roll', 0.) + 20); disc(p, (28, -9 + g('sink', 0.)), 9, IRON, -g('roll', 0.))
    p.part([X(-38,26,1), X(44,26,1), X(44,17,1), X(-38,17,1)], RUST, 2, [(3, [X(-40,27,1), X(46,27,1), X(46,24,1), X(-40,24,1)]), (1, [X(-40,19.4,1), X(46,19.4,1), X(46,14,1), X(-40,14,1)])], line=0); [p.dot(*X(x, 22), RUST[4], 2, 1) for x in (-34, -18, -2, 14, 30, 40)]; [p.part([X(x,17,1), X(x + 9,17,1), X(x + 7,8.6,1), X(x + 2,8.6,1)], RUST, 1, [(2, stroke([X(x + 2,16), X(x + 3,9)], 1.4))], line=0) for x in (-25.5, 23.5)]
    p.part([X(-40,30,1), X(46,30,1), X(46,25.6,1), X(-40,25.6,1)], WOOD, 3, [(4, [X(-41,31,1), X(47,31,1), X(47,28.8,1), X(-41,28.8,1)]), (1, [X(-41,26.8,1), X(47,26.8,1), X(47,24,1), X(-41,24,1)])], line=0); [p.line(WOOD[1], X(x, 29.6), X(x, 26.4)) for x in (-24, -7, 11, 29)]
    p.part([X(44,34,1), X(48,34,1), X(54,14), X(56,6,1), X(50,6,1), X(45,16)], IRON, 3, [(4, stroke([X(46.6,33), X(51.6,15), X(54,7)], [(0,1.4),(.5,1.8),(1,1)])), (1, [X(40,36,1), X(45,34), X(47,16), X(51,4,1), X(40,4,1)])], line=0)                                               # 앞을 막은 쇠판
    p.part([X(0,30.6,1), X(0,43), X(3,45), X(23,45), X(26,43), X(26,30.6,1)], [IRON[0], '3a3f52', '59627a', '8791a8', 'b9c2cf'], 2, [(3, [X(-1,46,1), X(27,46,1), X(27,41,1), X(-1,41,1)]), (1, [X(-1,33,1), X(27,33,1), X(27,29,1), X(-1,29,1)]), (1, stroke([X(8,46), X(8,30)], 1.2)), (1, stroke([X(18,46), X(18,30)], 1.2))], line=0); p.line(ROPE[2], X(1,44), X(6,30.6), w=2); p.line(ROPE[2], X(25,44), X(20,30.6), w=2)                 # 묶어 둔 폐기물 통
    p.part([X(-30.6,30,1), X(-25.4,30,1), X(-26,52,1), X(-30,52,1)], RUST, 2, [(3, stroke([X(-27,51), X(-26.6,31)], 1.4))], line=0); wc = V(*X(-28, 52)); out['wheel'] = wc; disc(p, wc, 13.4, RED, g('wh', 0.), 3, 3.8, 3.2, holes=False); p.dot(*(wc + U(g('wh', 0.) + 28) * 11.6 - V(1.4, 1.4)), SACK[4], 3, 3)
    lx = V(*X(38, 37)); p.part([X(34,30.6,1), X(34.6,42), X(38,44), X(42,42), X(42,30.6,1)], IRON, 2, [(3, [X(33,45,1), X(43,45,1), X(43,41,1), X(33,41,1)])], line=0); p.dot(lx[0] + 0, lx[1] - 2, GLOW[2] if g('lamp', 1) else IRON[1], 4, 5); p.dot(lx[0] + 1, lx[1] - 1, GLOW[3] if g('lamp', 1) else IRON[2], 2, 3); out['lamp'] = lx + V(3, 0); out['front'] = V(*X(50, 14)); out['axle'] = V(28, -9 + g('sink', 0.))
    if front: doll(0)
    doll(1); plug(p); p.rim(); return p, out
BLK = '14101a'
def cart_poses():
    I = S(Q=(-46, -30), C=(-45, -52), hd=-6, N=(-37, -62), F=(-20, -60), L=[(-52, -8), (-44, -7)], eN=1, eF=1, wh=0.)
    on = lambda a, r=12.6, c=(-28, -52): tuple(V(*c) + U(a) * r)
    idle = [P(I, C=(-45 + s, -52 + abs(s)), hd=-10 + 7 * s, nod=(s, abs(s) * .6), N=on(205), F=on(60), L=[(-52 - s * 1.6, -8), (-44 - s, -7)]) for s in (0, 1, 0, -1)]
    crank = []
    for i in range(6): a = -60 * i; s = np.sin(np.radians(a)); crank.append(P(I, C=(-44 + 2 * np.cos(np.radians(a + 150)), -53 - 2 * s), Q=(-46, -31), hd=-8 + 6 * s, N=on(150 + a), F=on(150 + a + 180), wh=a, L=[(-52 - 2 * s, -7), (-43 + 2 * s, -7)]))
    LOW = P(I, tilt=2.6, sink=0, Q=(-50, -30), C=(-44, -48), hd=-14, N=on(215), F=on(20), L=[(-58, -5), (-51, -4)])
    drop = [P(LOW, tilt=5, sink=2, C=(-41, -46), Q=(-49, -34), nod=(3, -1)), P(LOW)]
    run = [P(LOW, roll=i * 30, tilt=2.6 + (i % 2) * .5, Q=(-58, -37 - i % 2), C=(-44, -47 + i % 2), hd=2, L=[(-76, -30 + 2 * (i % 2)), (-72, -24 - 3 * (i % 2))]) for i in range(4)]
    crash = [P(LOW, tilt=9, rear=5, Q=(-30, -56), C=(-14, -68), N=(-2, -84), F=(6, -72), hd=-30, L=[(-50, -52), (-46, -42)], lamp=0, front=1), P(LOW, tilt=5, rear=3, Q=(10, -62), C=(30, -58), N=(52, -62), F=(54, -48), hd=-56, L=[(-14, -68), (-12, -56)], front=1, lamp=0), P(I, Q=(34, -44), C=(54, -38), N=(66, -14), F=(72, -20), hd=-96, eN=1, eF=1, L=[(6, -48), (8, -42)], front=1, lamp=0, lens=0)]
    limp = [P(I, Q=(36, -42), C=(55, -33), N=(60 + s, -6), F=(70 + s, -8), hd=-112 + 5 * s, eN=1, eF=1, L=[(10, -46), (12, -40)], front=1, lamp=0, lens=0) for s in (0, 1.4, 0, -1.4)]
    rise = [P(I, Q=(46, -38), C=(58, -52), N=(50, -34), F=(46, -40), hd=-20, flip=1, eN=-1, eF=-1, L=[(40, -12), (48, -10)], front=1), P(I, Q=(50, -32), C=(50, -54), N=(44, -36), F=(40, -44), hd=6, flip=1, eN=1, eF=1, L=[(54, -8), (47, -7)], front=1)]
    return S(idle=idle, crank=crank, drop=drop, run=run, crash=crash, limp=limp, rise=rise, hurt=[P(I, C=(-52, -52), Q=(-47, -31), hd=24, N=on(190), F=on(90), L=[(-46, -8), (-38, -8)], nod=(-2, 0))])

# ───────── 눈붙이 신호등 ─────────
def sema_(o):
    g = o.get; W, H_, OX, OY = 120, 170, 60, 150; p = Cel(W, H_, OX, OY); b = g('bend', 0.); X = lambda x, y, *c: (x + b * (y / 100) ** 2, -y, *c); out = {}
    p.part([(-13,0,1), (13,0,1), (13,-5,1), (9,-7,1), (7,-13,1), (-7,-13,1), (-9,-7,1), (-13,-5,1)], IRON, 2, [(3, [(-14,-7.4,1), (14,-7.4,1), (14,-5,1), (-14,-5,1)]), (1, [(-14,-1.6,1), (14,-1.6,1), (14,2,1), (-14,2,1)]), (3, stroke([(-4,-12), (-4,-8)], 1.6))], line=0); [p.dot(x, -4, IRON[4], 2, 2) for x in (-11, 9)]
    p.part([X(-3,12,1), X(3,12,1), X(3,40), X(3,72,1), X(-3,72,1), X(-3,40)], RUST, 2, [(3, stroke([X(-1.4,12), X(-1.4,40), X(-1.4,72)], 1.8)), (1, stroke([X(2.4,12), X(2.4,40), X(2.4,72)], 1.6))], line=0)
    for y in (22, 32, 42, 52, 62): p.part([X(3,y + 1.4,1), X(10,y + 1.4,1), X(10,y - 1,1), X(3,y - 1,1)], IRON, 2, [(3, [X(3,y + 2,1), X(11,y + 2,1), X(11,y + .4,1), X(3,y + .4,1)])], line=0)                              # 발판 사다리
    a = g('arm', 0.); h = V(*X(0, 70)); d = U(180 + a); s = V(-d[1], d[0]); p.part([tuple(h + s * 2.4) + (1,), tuple(h + d * 25 + s * 4) + (1,), tuple(h + d * 25 - s * 4) + (1,), tuple(h - s * 2.4) + (1,)], RED, 2, [(4, [tuple(h + d * 15 + s * 6) + (1,), tuple(h + d * 20 + s * 6) + (1,), tuple(h + d * 20 - s * 6) + (1,), tuple(h + d * 15 - s * 6) + (1,)]), (1, [tuple(h - s * .4) + (1,), tuple(h + d * 27 - s * 1.4) + (1,), tuple(h + d * 27 - s * 6) + (1,), tuple(h - s * 6) + (1,)], {2, 3})], line=0)               # 신호 팔
    cy = 92; tl = g('tilt', 0.); c = V(*X(0, cy)); f = U(tl); u = V(f[1], -f[0]); q = lambda x, y, *k: (*(c + f * x + u * y), *k)
    p.part([q(-14,16,1), q(-10,20), q(10,20), q(14,16,1), q(14,-17,1), q(10,-22,1), q(-10,-22,1), q(-14,-17,1)], [IRON[0], '232634', '3b4052', '5a6276', '8d97a6', 'c6ccd2'], 2, [(3, [q(-16,22,1), q(-6,22), q(-7,-24,1), q(-16,-24,1)]), (4, stroke([q(-12.4,15), q(-12.4,-16)], 1.4)), (1, [q(8,22,1), q(16,22,1), q(16,-24,1), q(8,-24,1)]), (4, stroke([q(-9,18.6), q(9,18.6)], 1.3))], line=0)
    p.part(loop([q(12 * np.cos(t), 3 + 12 * np.sin(t)) for t in np.linspace(0, 6.28, 20, endpoint=False)]), RUST, 2, [(3, [q(-14,17,1), q(4,17,1), q(-14,0,1)]), (1, [q(14,-10,1), q(-3,-10,1), q(14,7,1)])], line=0, calm=0); p.part(loop([q(9.6 * np.cos(t), 3 + 9.6 * np.sin(t)) for t in np.linspace(0, 6.28, 20, endpoint=False)]), ['0a0810', '150f18', '2a1a24'], 1, [(2, [q(-10,-3,1), q(10,-3,1), q(10,-8,1), q(-10,-8,1)])], line=0, calm=0)
    p.part([q(-14.6,9,1), q(-12,17), q(0,21), q(12,17), q(14.6,9,1), q(17,10,1), q(14,20), q(0,25), q(-14,20), q(-17,10,1)], IRON, 2, [(4, stroke([q(-13,18.6), q(0,23), q(10,20)], 1.4))], line=0)                                                                                                             # 챙
    for x in (-6.4, 6.4): p.part(loop([q(x + 3.6 * np.cos(t), -15.4 + 3.6 * np.sin(t)) for t in np.linspace(0, 6.28, 12, endpoint=False)]), IRON, 1, [(0, loop([q(x + 2 * np.cos(t), -15.4 + 2 * np.sin(t)) for t in np.linspace(0, 6.28, 10, endpoint=False)]))], line=0, calm=0)
    if g('crack'): p.line('0a0810', q(-8,12), q(-2,5), q(-5,-2), q(3,-8)); p.line('0a0810', q(8,10), q(2,4))
    out['eye'] = V(*q(0, 3)); plug(p); p.rim(); return p, out
def sema_poses(): return S(idle=[S()], go=[S(arm=52), S(arm=40), S(arm=46)], hurt=[S(bend=-5, tilt=7, arm=-6)], out=[S(crack=1, bend=4, tilt=-10, arm=62)])

def _cls(fn, poses, W, H, OX, OY):
    def draw(o): p, q = fn(o); return p.a, {k: (float(v[0]), float(v[1])) for k, v in q.items()}
    return type(fn.__name__, (), dict(W=W, H=H, OX=OX, OY=OY, draw=staticmethod(draw), anims=staticmethod(poses)))
docker = _cls(docker_, docker_poses, 320, 190, 150, 160); brakeman = _cls(cart_, cart_poses, 320, 180, 160, 150); semaphor = _cls(sema_, sema_poses, 120, 170, 60, 150)
