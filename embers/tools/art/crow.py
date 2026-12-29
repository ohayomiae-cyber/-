"""전령 까마귀. 우두머리 뤼키오스와 같은 핏줄이라 같은 붓(깃 한 장, 덩어리 몸)으로 그리되, 줄이지 않고 제 크기에 맞춰 깃 수를 줄여 처음부터 찍는다.
날갯짓은 어깨 → 팔꿈치 → 손목 → 깃끝 차례로 늦게 따라온다. 내려칠 때는 활짝 펴고, 올릴 때는 손목을 접는다"""
import numpy as np
from lykeios import (W, H, OX, OY, V, K, SKIN, BACK, GOLD, HORN, LEG, U, hx, inside, rim, over, stroke, quill, Mass)

def wing(out, S, a1, a2, pt, ps, sc=1., side=1, kind='dark'):
    """펼친 날개. 첫째날개깃 다섯, 둘째날개깃 넷, 덮깃 다섯"""
    f = (lambda a: a) if side > 0 else (lambda a: 180 - a); S = V(*S); E = S + U(f(a1)) * 11 * sc; T = E + U(f(a2)) * 13 * sc; N = T + U(f(pt)) * 5 * sc; pm = pt + (ps - pt) * .5; s = (1 if ps > pt else -1) * side; mix = lambda a, b, k: a + (b - a) * k; far = kind.startswith('far')
    for i in range(5): k = i / 4; quill(out, mix(N, T, k), f(mix(pt, pm, k)), (30, 35, 35, 32, 29)[i] * sc, 7, kind, s, .1)
    for i in range(4): k = (i + 1) / 4; quill(out, mix(T, E, k) if k < .8 else mix(E, S, .5), f(mix(pm, ps, k)), (27, 25, 22, 18)[i] * sc, 7, kind, s, .08)
    for i in range(5): k = i / 4; quill(out, mix(N, T, k * 2.4) if k < .42 else mix(T, E, (k - .42) / .6), f(mix(pt, ps, .06 + k * .86)), (14, 16, 16, 14, 11)[i] * sc, 6, 'gild' if kind == 'dark' else kind, s, .06)
    m = Mass(); m.bone(S, E, 4.6, 3.5, 0, 3, size=(6, 4), edge=(.3, .3), seed=1); m.bone(E, T, 3.5, 2.8, 0, 3, size=(6, 4), edge=(.3, .3), seed=2); m.bone(T, N, 2.6, 1.4, 0, 2, size=(6, 4), edge=(.2, .2), seed=3); m.paint(out, BACK if far else SKIN)

def folded(out, S, ang, lift=0.):
    """접은 날개. 깃이 등을 따라 꽁지까지 눕는다"""
    S = V(*S); e = U(ang); n = V(e[1], -e[0]); n = n if n[1] < 0 else -n
    for i in range(3): quill(out, S + e * 7 + n * (i * 2 - 3 + lift), ang + 1 - i, 34 - i * 4, 5.6, 'dark', -1, -.04)
    for i in range(3): quill(out, S + e * 5 + n * (i * 3 - 4.4 + lift), ang + 5 - i * 3, 21 - i * 2, 6, 'gild', -1, -.05)
    m = Mass(); m.bone(S + n * lift, S + e * 7 + n * (lift + .6), 5.6, 4, 2, 4, size=(6, 4), edge=(.4, 1.2), seed=4); m.paint(out)

def leg(out, hip, p, bend=0., far=False, grip=False):
    """가는 다리. 넓적다리는 깃에 덮이고 발목은 뒤로 꺾인다"""
    C = ('100e1a', '37314a') if far else (K, LEG[2]); hip, p = V(*hip), V(*p); k = (hip + p) / 2 + V(-2.4 - bend, -.5); a = np.zeros((H, W, 4), np.uint8); stroke(a, C[1], tuple(hip), tuple(k), tuple(p)); stroke(a, LEG[1] if not far else C[1], tuple(k + V(-1, 0)), tuple(p + V(-1, 0)))
    for x, y in (((4, 1.6), (2.4, 2.8), (-2.6, 1.4)) if grip else ((5, 1), (2.4, 1), (-3.4, 1))): stroke(a, C[1], tuple(p), tuple(p + V(x, y)))
    over(out, rim(a)); m = Mass(); m.bone(hip, hip + (k - hip) * .55, 3.6, 2, 0, 3, size=(5, 3.4), edge=(.3, .8), seed=5); m.paint(out, BACK if far else SKIN)
    if far: return
    d = (p - k) / (np.hypot(*(p - k)) + 1e-6); n = V(-d[1], d[0]); c = p - d * 3.4; a = np.zeros((H, W, 4), np.uint8)                    # 발목에 채워진 금속 고리
    for i, col in ((-1, GOLD[1]), (0, GOLD[3]), (1, GOLD[2])): stroke(a, col, tuple(c + d * i - n * 1.6), tuple(c + d * i + n * 1.6))
    over(out, rim(a)); return c

def head(out, c, deg, jaw=0., eye='on', side=1):
    """머리. side = -1 이면 고개를 돌려 뒤를 본다"""
    f = U(deg) if side > 0 else U(180 - deg); u = V(-f[1], f[0]) * side; c = V(*c); P = lambda x, y: tuple(c + f * x + u * y); a = np.zeros((H, W, 4), np.uint8); t = np.radians(jaw); J = lambda x, y: P(4 + (x - 4) * np.cos(t) - (y - 1.4) * np.sin(t), 1.4 + (x - 4) * np.sin(t) + (y - 1.4) * np.cos(t))
    def fill(col, *p, on=None): m = inside(p); m = m if on is None else m & on; a[m] = (*hx(col), 255); return m
    def flush(): over(out, rim(a)); a[:] = 0
    if jaw > 3: fill('b0384a', P(4, 0), P(15, 1), J(13, 2.4), J(5, 3)); over(out, a); a[:] = 0
    fill(HORN[1], J(4, 1), J(10, 1.2), J(17, 2.4), J(12, 4), J(4, 4.4)); flush(); m = fill(HORN[1], P(4, -4), P(9, -4.8), P(15, -3), P(20.4, 1.4), P(20.6, 3), P(16, 1.8), P(4, 1.8)); fill(HORN[2], P(5, -4), P(9, -4.8), P(15, -3), P(20, 1.2), P(15, -.6), P(5, -1), on=m); fill(HORN[3], P(7, -4.6), P(10, -4.6), P(15.6, -2.8), P(18, -.6), P(14, -2), P(7, -3.2), on=m); flush()
    M = Mass(); M.bone(P(-2, .6), P(2.4, -.4), 7.2, 6.2, 0, 4, fur=-1, size=(5, 3.6), edge=(.6, .5), amp=.7, seed=7); M.paint(out); fill(SKIN[1], P(3, -3.6), P(8, -3.8), P(10.4, -2), P(8, -.4), P(10, 1), P(3, 1.6)); over(out, a); a[:] = 0
    fill(K, P(-.6, -3.6), P(4.6, -3.6), P(4.6, 1), P(-.6, 1)); fill(GOLD[2] if eye != 'shut' else SKIN[1], P(.3, -2.8), P(3.8, -2.8), P(3.8, .2), P(.3, .2))
    if eye != 'shut': fill(GOLD[3], P(.3, -2.8), P(2.3, -2.8), P(2.3, -.9), P(.3, -.9)); fill(K, P(2.4, -2), P(3.4, -2), P(3.4, -.4), P(2.4, -.4))
    else: stroke(a, SKIN[4], P(.4, -1), P(3.6, -.6))
    over(out, a); a[:] = 0; stroke(a, SKIN[4], P(-2.4, -4.8), P(1, -5.2), P(4, -4.4)); over(out, a); return P(20, 2), P(2, -1.4)

def corvid(at=(-2, -20), pitch=42, neck=(11, 10), hd=-3, jaw=0., eye='on', side=1, legs=None, near=None, far=None, tail=0., air=False, lift=0.):
    """까마귀 한 장. 값의 뜻은 lykeios.raven 과 같다"""
    out = np.zeros((H, W, 4), np.uint8); at = V(*at); f = U(pitch); u = V(f[1], -f[0]); u = u if u[1] < 0 or abs(pitch) > 90 else -u; P = lambda x, y: tuple(at + f * x + u * y); back = pitch + 180; low = lambda y, L, a: a if air else min(a, 180 + np.degrees(np.arcsin(np.clip((-y - 1) / L, 0, 1)))); L = legs or [((1, -2), 0), ((6, -2), 0)]
    if far: wing(out, P(5, 4), **far)
    if L[1]: leg(out, P(0, -5), *L[1], far=True, grip=air)
    tl = low(P(-9, 0)[1], 25, back + 3 + tail) - (3 + tail); [quill(out, P(-9, (i - 1) * 1), tl + (i - 1) * (3 + tail), 25 - abs(i - 1) * 2, 6, 'dark', -1, .02) for i in range(3)]; hc = V(*P(*neck))
    ank = leg(out, P(-2, -6), *L[0], grip=air) if L[0] else at
    m = Mass(); m.bone(P(4, 0), P(-9, .4), 9.6, 5, 0, 5, size=(7, 4.4), edge=(.5, .9), seed=1); m.bone(P(6, 1), hc - (hc - V(*P(6, 1))) * .1, 8.2, 6.2, 1, 4, fur=-1, size=(6, 4.2), edge=(.5, 1.5), seed=2); m.paint(out); bk, ey = head(out, tuple(hc), hd, jaw, eye, side)
    if near: wing(out, P(3.6, 3), **near)
    elif near is None: folded(out, P(6, 1.6), low(P(6, 1)[1], 40, back + 2), lift)
    return out, dict(body=tuple(at), beak=bk, eye=ey, ank=tuple(ank))

S = dict
FLAP = [(120, 84, 92, 184, 1.), (140, 122, 130, 198, 1.), (196, 214, 220, 206, .96), (236, 268, 272, 200, 1.), (208, 186, 218, 206, .8), (156, 106, 142, 204, .84)]          # 위에서 활짝 펴 내려치고(0→3), 손목을 접어 올린다(4→5)
def pair(i, t=0, k=1.): a, b, c, d, s = FLAP[i]; return dict(near=dict(a1=a + t, a2=b + t, pt=c + t, ps=d + t, sc=s * k), far=dict(a1=a + t - 10, a2=b + t - 10, pt=c + t - 10, ps=d + t - 6, sc=s * k * .92, kind='fargold'))
def poses():
    P = {}; TUCK = [((-14, -9), 1), ((-11, -9), 1)]
    P['perch'] = [S(), S(at=(-2, -19.6), neck=(11, 9.6), hd=-5), S(hd=3, neck=(11, 10.6)), S(side=-1, neck=(9, 10), hd=2)]          # 숨쉬고, 갸웃하고, 뒤를 돌아본다
    P['look'] = [S(neck=(12, 11), hd=2), S(neck=(12.4, 11.6), hd=10)]; P['back'] = [S(side=-1, neck=(9, 10), hd=2), S(side=-1, neck=(9, 9.6), hd=-4)]
    P['caw'] = [S(at=(-1, -20), pitch=36, neck=(14, 9), hd=12, jaw=26, tail=2), S(at=(-1, -20), pitch=36, neck=(14.4, 8.6), hd=8, jaw=20, tail=3)]
    wide = lambda a, k: dict(near=dict(a1=152 - a * .3, a2=144 - a * .6, pt=154 - a, ps=232 - a * .2, sc=k, kind='gold'), far=dict(a1=152 - a * .3, a2=144 - a * .6, pt=154 - a, ps=232 - a * .2, sc=k * .96, side=-1, kind='gold'))
    P['spread'] = [S(at=(-1, -19), pitch=40, neck=(11, 9), hd=-8, near=dict(a1=168, a2=176, pt=186, ps=212, sc=.76), far=dict(a1=168, a2=176, pt=184, ps=212, sc=.72, side=-1, kind='fargold')), S(at=(-1, -22), pitch=52, neck=(12, 10), hd=4, jaw=20, **wide(14, .96)), S(at=(-1, -23), pitch=56, neck=(12, 10), hd=8, jaw=28, **wide(34, 1.04))]
    P['dive'] = [S(at=(-2, -20), pitch=-40, neck=(15, 3), hd=-42, air=True, legs=[((-13, -20), 0), None], near=dict(a1=118 + q, a2=140 + q, pt=140 + q, ps=132 + q, sc=.98), far=dict(a1=108 + q, a2=130 + q, pt=130 + q, ps=124 + q, sc=.9, kind='fargold')) for q in (0, 6)]          # 날개를 접고 부리부터 꽂힌다
    P['fly'] = [S(at=(0, -23 + (2, 0, -2, -3, -1, 2)[i]), pitch=8, neck=(14, 5), hd=-4, legs=TUCK, air=True, **pair(i)) for i in range(6)]
    P['land'] = [S(at=(-3, -25), pitch=58, neck=(11, 10), hd=-10, legs=[((5, -2), 0), ((9, -3), 0)], tail=6, air=True, near=dict(a1=128, a2=98, pt=108, ps=206, sc=1.), far=dict(a1=116, a2=88, pt=94, ps=194, sc=.92, kind='fargold')), S(at=(-1, -18), pitch=34, neck=(11, 9), hd=-8, near=dict(a1=168, a2=158, pt=170, ps=210, sc=.86), far=dict(a1=154, a2=146, pt=156, ps=204, sc=.8, kind='fargold'))]
    P['tired'] = [S(at=(-2, -16 + q), pitch=20, neck=(14, 4 - q), hd=-16 - q * 3, jaw=14 + q * 5, near=dict(a1=196, a2=190 + q * 3, pt=192 + q * 3, ps=208, sc=.86), far=dict(a1=184, a2=176, pt=180, ps=202, sc=.8, kind='fargold')) for q in (0, 1)]          # 부리를 박은 뒤 날개를 늘어뜨리고 헐떡인다
    P['hurt'] = [S(at=(-3, -23), pitch=60, neck=(10, 8), hd=30, jaw=28, eye='shut', air=True, legs=[((4, -4), 0), ((8, -6), 0)], near=dict(a1=172, a2=196, pt=208, ps=224, sc=.92), far=dict(a1=62, a2=44, pt=34, ps=-24, sc=.86, kind='fargold'))]
    # 발찌가 땅에 붙었다: 발은 한 도트도 움직이지 않고, 날개를 쳐서 몸만 솟았다가 다시 끌려 내려온다
    FIX = [((1, -2), 0), ((7, -2), 0)]; P['weld'] = [S(at=(-3 + x, -23 - h), pitch=p, neck=(12, 9), hd=d, jaw=j, legs=FIX, **pair(i, t, .96)) for i, h, x, p, d, j, t in ((0, 0, 0, 40, -4, 10, 0), (1, 3, 0, 44, 2, 18, 0), (2, 8, 1, 50, 10, 26, 10), (2, 9, 1, 50, 8, 22, 16), (4, 5, 0, 46, 0, 12, 6), (5, 1, 0, 42, -4, 8, 0))]
    # 금빛 실에 발찌가 묶여 허공에 거꾸로 매달렸다. 발목(0, -56)은 고정이고 날개만 푸드덕거린다
    P['hang'] = [S(at=(3 + x, -30), pitch=-72 + q, neck=(13, 6), hd=-52 + q, jaw=j, air=True, legs=[((0, -58), -3), ((9, -46), 0)], tail=4, near=dict(a1=a, a2=b, pt=c, ps=c - 88, sc=.92), far=dict(a1=180 - a, a2=180 - b, pt=180 - c, ps=180 - c + 88, sc=.86, kind='fargold')) for x, q, j, a, b, c in ((0, 0, 14, -30, -10, -14), (0, 4, 24, -6, 22, 24), (1, 6, 28, 14, 40, 44), (0, 2, 18, -44, -40, -36))]
    return P
POSE = poses()
class crow:
    W, H, OX, OY = W, H, OX, OY
    @staticmethod
    def draw(o): o = dict(o); return corvid(**POSE[o.pop('fn')][o.pop('i')])
    @staticmethod
    def anims(): return {n: [dict(fn=n, i=i) for i in range(len(L))] for n, L in POSE.items()}
