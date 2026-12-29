"""4스테이지의 농장 로봇 두 종. 데메테르 청과가 밭에 풀어 놓은 기계라 몸이 모두 쇠붙이다.
farmer 농부 로봇(밀짚모자, 멜빵바지, 쭉 늘어나는 낫팔) · wheelbot 바퀴 로봇(몸통이 트랙터 바퀴). 자리는 도트 단위, 발밑 가운데가 (0, 0), 오른쪽을 본다"""
import numpy as np
from apollo import V, hx, inside, rim
S = dict; K = '14101e'
STEEL = ('2b3046', '4a516b', '7a8399', 'b6bfcc', 'eef3f2'); CREAM = ('85705f', 'bda786', 'e9d9b0', 'fff5d2', 'ffffff'); DENIM = ('1f2c49', '304a74', '4870a0', '7ba5c9', 'b0d0e4')
STRAWC = ('744628', 'ad763a', 'dca654', 'f7d88e', 'fff0bf'); RED = ('64202e', '9c2f3c', 'd4524a', 'f39678', 'ffc8a4'); RUB = ('191826', '2b2a3c', '444459', '6b6c84', '9294a8'); GREEN = ('1d332c', '2f5140', '48765a', '78a478', 'b0cc98'); RIMC = ('7c3a24', 'b8602c', 'e8963c', 'ffc768', 'ffe9b0'); WOOD = ('4a2f28', '74482f', 'a56f42', 'd09a60', 'ecc88e')
EYES = dict(amber=('b8602c', 'ffb84a', 'fff6d0'), red=('9c1f24', 'ff5a3c', 'ffe0c0'), off=('1b1a26', '3a3a4c', '55566a'))
def U(d): t = np.radians(d); return V(np.cos(t), -np.sin(t))
def sh(m, dx, dy):
    """m 을 (dx, dy) 만큼 민 것"""
    o = np.zeros_like(m); H, W = m.shape; o[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = m[max(0, -dy):H + min(0, -dy), max(0, -dx):W + min(0, -dx)]; return o
def grow(m): return m | sh(m, 1, 0) | sh(m, -1, 0) | sh(m, 0, 1) | sh(m, 0, -1)
def reach(a, b, l1, l2, side):
    a, b = V(*a), V(*b); d = b - a; q = np.hypot(*d) + 1e-6; L = min(q, l1 + l2 - .01); d = d / q; h = (l1 * l1 - l2 * l2 + L * L) / (2 * L); return a + d * h + V(-d[1], d[0]) * side * np.sqrt(max(0, l1 * l1 - h * h))
class Pg:
    def __init__(s, W, H, ox, oy): s.a = np.zeros((H, W, 4), np.uint8); y, x = np.mgrid[:H, :W]; s.x, s.y = x - ox + .5, y - oy + .5
    def poly(s, *p): return inside(s.x, s.y, p)
    def disc(s, c, r, ry=None): return ((s.x - c[0]) / r) ** 2 + ((s.y - c[1]) / (ry or r)) ** 2 <= 1
    def rod(s, a, b, r0, r1=None, cap=True):
        """a 에서 b 까지의 둥근 막대"""
        r1 = r0 if r1 is None else r1; a, b = V(*a), V(*b); d = b - a; L2 = d @ d + 1e-6; t = ((s.x - a[0]) * d[0] + (s.y - a[1]) * d[1]) / L2; u = np.clip(t, 0, 1); m = np.hypot(s.x - a[0] - d[0] * u, s.y - a[1] - d[1] * u) <= r0 + (r1 - r0) * u; return m if cap else m & (t >= 0) & (t <= 1)
    def fill(s, m, c): s.a[m] = (*hx(c), 255)
    def part(s, m, P, t=0, lit=1, dark=2, ink=True):
        """한 덩어리: 바탕 · 아래와 뒤의 그늘 · 위와 앞의 빛 · 둘레의 선. t = 뒤에 있는 것은 한 단 어둡게"""
        q = lambda i: P[max(0, min(4, i - t))]; ink and s.fill(grow(m) & ~m, K); s.fill(m, q(2)); s.fill(m & ~sh(m, dark, -dark), q(1)); s.fill(m & ~sh(m, -1, 1) & (sh(m, 1, 0) | sh(m, 2, 0)), q(3)) if lit else None; return m
    def dot(s, c, col, w=1, h=1): s.fill((s.x > c[0] - w / 2) & (s.x <= c[0] + w / 2) & (s.y > c[1] - h / 2) & (s.y <= c[1] + h / 2), col)
def curve(p0, p1, p2, w, n=22):
    """가운데가 굵고 끝이 뾰족한 날. p1 쪽으로 불룩하다. (바깥 둘레, 날이 선 안쪽 반)"""
    p0, p1, p2 = V(*p0), V(*p1), V(*p2); T = np.linspace(0, 1, n); A, B, M = [], [], []
    for t in T: c = p0 * (1 - t) ** 2 + p1 * 2 * t * (1 - t) + p2 * t * t; d = (p1 - p0) * (1 - t) + (p2 - p1) * t; d = d / (np.hypot(*d) + 1e-6); g = V(-d[1], d[0]); g = g if g @ (p1 - (p0 + p2) / 2) > 0 else -g; k = w * (.5 + .62 * np.sin(min(1, t * 1.5 + .12) * np.pi / 2)) * (1 - max(0, t - .3) / .7) ** .75; A.append(tuple(c + g * k * .5)); B.append(tuple(c - g * k * .5)); M.append(tuple(c - g * k * .05))
    return A + B[::-1], M + B[::-1]

# ── 농부 로봇 ──
def do_farmer(at=(0, 0), lean=4, N=(-7, 0, 0), F=(8, 0, 0), arm=((14, -48), (25, -40)), blade=52, far=((14, -52), (22, -42)), hd=0, eye='amber', hat=(0, 0, 0), wind=0., smear=None, open_=0, W=300, H=190, OX=130, OY=172):
    """at = 엉덩이가 제자리에서 벗어난 만큼, N/F = 가까운/먼 발 [x, y, 발끝을 든 각도], arm = (팔꿈치, 손목), blade = 낫이 뻗는 각도, wind = 목도리가 날리는 정도, hat = 모자가 들린 만큼과 기운 각도"""
    s = Pg(W, H, OX, OY); h = V(0, -37) + V(*at); f, n = U(90 - lean), U(-lean); P = lambda u, v: tuple(h + n * u + f * v); G = lambda *q: s.poly(*[P(*z) for z in q])
    def leg(q, t):
        a = V(q[0], q[1]); e = U(q[2]); up = V(e[1], -e[0]) if False else U(q[2] + 90); w = lambda x, y: tuple(a + e * x + up * y); an = V(*w(-1, 8)); hp = h + n * (3 if t else -4) + V(0, -1); kn = reach(hp, an, 17.5, 17, -1)
        s.part(s.rod(kn, an, 3.6), STEEL, t); s.part(s.rod((V(*kn) + an) / 2, an, 2.2), STEEL, t - 1 if t else -1, dark=1); s.part(s.rod(hp, kn, 6.4, 5.2), DENIM, t); s.part(s.disc(kn, 3.9), STEEL, t); s.dot(kn, STEEL[4 - t], 2, 2)
        s.part(s.poly(w(-6, 10), w(4.5, 10), w(5, 5.5), w(10.5, 4.6), w(12.5, 2.4), w(12.5, 0), w(-7, 0)), GREEN, t); s.fill(s.poly(w(-7, 2), w(12.5, 2), w(12.5, 0), w(-7, 0)), GREEN[0]); s.fill(s.poly(w(-6, 10), w(4.5, 10), w(4.5, 8), w(-6, 8)), GREEN[4 - t])
    def farm():
        e, w = V(*far[0]), V(*far[1]); a = V(*P(6, 27)); s.part(s.rod(a, e, 4.2, 3.6), STEEL, 1); s.part(s.rod(e, w, 3.8), STEEL, 1); s.part(s.disc(e, 4), STEEL, 1); d = (w - e) / (np.hypot(*(w - e)) + 1e-6); g = V(-d[1], d[0]); o = 3 + open_ * 3
        for k in (-1, 1): s.part(s.poly(tuple(w + g * k * 1.5), tuple(w + d * 5 + g * k * (o + 2)), tuple(w + d * 12 + g * k * (o - 1.5)), tuple(w + d * 11 + g * k * (o - 4)), tuple(w + d * 5 + g * k * (o - 2))), RED, 1, dark=1)
    if smear: m = s.poly(*[tuple(z) for z in smear]); s.fill(m, 'fff5d2'); s.fill(m & ~sh(m, 0, -2), 'f7d88e')
    farm(); leg(F, 1)
    s.part(G((-21, 14), (-14, 14), (-14, 33), (-21, 33)), STEEL, 1); s.part(G((-20, 33), (-16.5, 33), (-16.5, 50), (-20, 50)), STEEL, 1); s.part(G((-21.5, 49), (-15, 49), (-15, 52), (-21.5, 52)), STEEL)                                                    # 등의 기관과 굴뚝
    leg(N, 0)
    s.part(G((-4, 34), (5, 34), (5, 44), (-4, 44)), RUB)                                                                                                                                                  # 목
    s.part(G((-14, -3), (-16.5, 8), (-16.5, 22), (-13, 34), (-8, 37), (8, 37), (13.5, 33), (16, 22), (16, 8), (13, -3)), CREAM, dark=3)
    B = G((-14, -3), (-16.5, 8), (-16.5, 16), (-9, 17), (-7, 27), (12, 27), (15, 22), (16, 8), (13, -3)); s.part(B, DENIM, dark=3); s.fill(B & G((-17, 1), (17, 1), (17, 2.2), (-17, 2.2)), DENIM[0]); s.fill(B & G((-3, 17), (10, 17), (10, 18), (-3, 18)), DENIM[0]); s.fill(B & G((1, -3), (2, -3), (2, 6), (1, 6)), DENIM[0])          # 멜빵바지
    for u0, u1 in ((-6, -11), (9, 9)): s.part(G((u0 - 1.6, 26), (u0 + 1.8, 26), (u1 + 1.8, 36), (u1 - 1.6, 36)), DENIM, -1, dark=1)
    for u in (-5.6, 9.2): s.dot(P(u, 25), RIMC[3], 2, 2)
    g = P(4.5, 10); s.part(s.disc(g, 5), CREAM, -1, dark=1); s.fill(s.rod(g, tuple(V(*g) + U(40 + wind * 60) * 3.4), .7), RED[1]); s.fill(s.poly(*[tuple(V(*g) + q) for q in (V(-3, 2.4), V(3, 2.4), V(3, 3.4), V(-3, 3.4))]) & s.disc(g, 4), RED[2])                                                          # 배의 압력계
    for i, (u, v) in enumerate(((-10, 36), (-13, 40))): pass
    k = wind; s.part(s.poly(P(-8, 38), P(-13 - 5 * k, 34 + 3 * k), P(-22 - 9 * k, 30 + 9 * k), P(-17 - 6 * k, 27 + 8 * k), P(-9, 32)), RED, 1, dark=1); s.part(G((-11, 34), (-9, 40.5), (9, 40.5), (12.5, 35.5), (7, 32), (-6, 32)), RED); s.fill(s.rod(P(-6, 36), P(7, 35), .7), RED[1])                     # 목도리
    c = V(*P(2, 51)); a = 90 - lean - hd; hf, hn = U(a), U(a - 90); Q = lambda u, v: tuple(c + hn * u + hf * v); J = lambda *q: s.poly(*[Q(*z) for z in q])
    s.part(J((-12, -8), (-13, -4), (-13, 8), (12, 8), (13.5, 5), (13.5, -4), (10, -10), (-9, -10)), CREAM, dark=2); s.part(J((0, -5.6), (14.4, -5.6), (14.4, 5.4), (0, 5.4)), RUB, dark=1)          # 머리와 얼굴판
    e = EYES[eye]; o = Q(7.6, 0); s.fill(s.disc(o, 4.7), K); s.fill(s.disc(o, 4), e[0]); s.fill(s.disc(o, 3), e[1]); s.dot(Q(8.6, 1), e[2], 2, 2); [s.fill(J((3 + i * 3, -9.4), (4.4 + i * 3, -9.4), (4.4 + i * 3, -7), (3 + i * 3, -7)), CREAM[0]) for i in range(3)]; s.part(s.disc(Q(-6.5, -.5), 3), STEEL, dark=1); s.dot(Q(-6.5, -.5), K)
    q = V(*Q(hat[0], 8 + hat[1])); a2 = a + hat[2]; hf, hn = U(a2), U(a2 - 90); Q = lambda u, v: tuple(q + hn * u + hf * v); J = lambda *q_: s.poly(*[Q(*z) for z in q_])                                                                     # 밀짚모자
    s.part(J((-12, 2), (-10.5, 11), (-6, 13.5), (6, 13.5), (10, 11), (12, 2)), STRAWC, dark=3); [s.fill(J((-12, v), (12, v), (12, v + .9), (-12, v + .9)) & J((-12, 2), (-10.5, 11), (-6, 13.5), (6, 13.5), (10, 11), (12, 2)), STRAWC[1]) for v in (8, 11)]; s.part(J((-12.4, 1), (-11.6, 5.4), (11.6, 5.4), (12.4, 1)), RED, dark=1, ink=False)
    brim = J((-24, -2.5), (-21, .8), (-12, 3), (12, 3), (20, 1), (24, -2.8), (18, -3), (10, -1), (-10, -1), (-18, -2.8)); s.part(brim, STRAWC, dark=1); [s.dot(Q(u, v), STRAWC[1], 3, 1) for u, v in ((-15, .4), (-5, .8), (4, .6), (14, .2))]; [s.fill(s.rod(Q(u, -2), Q(u + d, -5), .5), STRAWC[2]) for u, d in ((-22, -2), (-19, 0), (20, 1), (23, 3))]
    # 낫팔: 어깨 → 팔꿈치 → 늘어나는 피스톤 → 낫
    e, w = V(*arm[0]), V(*arm[1]); a = V(*P(-1, 27)); d = w - e; L = np.hypot(*d); d = d / (L + 1e-6); g = V(-d[1], d[0]); hs, tip = w + U(blade) * 10, None
    s.part(s.rod(a, e, 5, 4.4), STEEL); 
    if L > 22: s.part(s.rod(e + d * 12, w, 2.3), STEEL, -1, dark=1); s.part(s.rod(e, e + d * 16, 4.8), CREAM); s.part(s.poly(*[tuple(e + d * u + g * v) for u, v in ((14, -5.4), (17.5, -5.4), (17.5, 5.4), (14, 5.4))]), STEEL, dark=1)
    else: s.part(s.rod(e, w, 4.8, 4.4), CREAM)
    s.part(s.disc(e, 5), STEEL); s.dot(e, STEEL[4], 2, 2); s.part(s.disc(a, 6.2), STEEL); s.part(s.disc(a, 2.6), RED, dark=1)
    u, v = U(blade), U(blade + 90); s.part(s.rod(w - u * 3, w + u * 9, 2), WOOD, dark=1); s.part(s.disc(w, 4.2), STEEL); out, inn = curve(w + u * 6, w + u * 24 + v * 24, w + u * 45 - v * 9, 9.5); m = s.part(s.poly(*out), STEEL, -1, dark=0); s.fill(m & ~s.poly(*inn), STEEL[1]); s.fill(m & s.poly(*inn), STEEL[3]); s.fill(m & s.poly(*inn) & ~sh(m, *(1 if v[0] < 0 else -1, 0)) , STEEL[4]); s.part(s.disc(w + u * 8, 2.6), RED, dark=1)
    tip = w + u * 45 - v * 9
    return rim(s.a, K), dict(eye=tuple(o), hand=tuple(w), tip=tuple(tip), pipe=P(-18, 53))
def farmer_poses():
    P = {}; I = S(arm=((13, -50), (25, -42)), blade=58)
    P['idle'] = [S(I, at=(0, y), wind=k, arm=((13, -50 + y), (25, -42 + y)), far=((14, -54 + y), (21, -44 + y)), open_=k) for y, k in ((0, .1), (1, .3), (1, .5), (0, .3))]
    # 걷기: 한 장에 9도트씩. 디딘 발이 앞(+18)에서 뒤(-18)로 네 장, 드는 발이 앞으로 네 장
    st = [(18, 0, 14), (9, 0, 0), (0, 0, 0), (-9, 0, 0), (-18, 0, -26), (-13, -7, -34), (0, -9, -8), (12, -5, 12)]
    P['walk'] = [S(I, lean=7, at=((1, 2), (1, 1), (0, -1), (0, 0))[i % 4], N=st[i], F=st[(i + 4) % 8], wind=.45 + .2 * (i % 2), arm=((12 + sw, -50), (24 + sw, -43 - sw * .4)), blade=54 + sw * 2, far=((13 - sw, -54), (20 - sw * 1.6, -44 - sw * .3))) for i in range(8) for sw in (np.round(3 * np.cos(i * np.pi / 4)),)]
    # 밭일: 허리를 굽히고 앞을 훑는다
    P['mow'] = [S(lean=20, at=(-3, 3), N=(-13, 0, 0), F=(10, 0, 0), arm=e, blade=b, far=((18, -42), (28, -34)), hd=8, wind=.2) for e, b in ((((14, -36), (30, -26)), -6), (((18, -36), (38, -25)), -8), (((14, -36), (30, -26)), -6), (((8, -34), (20, -24)), -10))]
    P['warn'] = [S(lean=-4, at=(-2, 1), N=(-12, 0, 0), F=(9, 0, 0), arm=((6, -40), (-6, -26)), blade=196, hd=-4, eye='red', wind=.4), S(lean=2, at=(-4, 4), N=(-15, 0, 0), F=(11, 0, 0), arm=((-12, -38), (-28, -27)), blade=188, far=((18, -48), (28, -44)), hd=4, eye='red', wind=.7, open_=1)]
    P['wind'] = [S(lean=6, at=(-7, 7), N=(-17, 0, 0), F=(12, 0, 0), arm=((-18, -34), (-38, -20)), blade=184, far=((18, -44), (30, -42)), hd=8, eye='red', wind=.9, open_=1), S(lean=10, at=(-8, 9), N=(-18, 0, 0), F=(12, 0, 0), arm=((-19, -30), (-42, -15)), blade=180, far=((19, -41), (31, -40)), hd=10, eye='red', wind=1., open_=1)]
    P['sweep'] = [S(lean=20, at=(-2, 8), N=(-20, 0, -10), F=(14, 0, 0), arm=((12, -26), (34, -14)), blade=-6, far=((4, -42), (-6, -38)), hd=4, eye='red', wind=1.2, smear=[(-40, -5), (-10, -13), (26, -18), (62, -9), (20, -2), (-20, -2)]),
        S(lean=26, at=(4, 9), N=(-22, 0, -20), F=(17, 0, 0), arm=((26, -26), (66, -14)), blade=-4, far=((2, -40), (-9, -34)), hd=2, eye='red', wind=1.5, smear=[(-14, -4), (20, -12), (60, -19), (104, -8), (60, -2), (10, -1)]),
        S(lean=26, at=(4, 9), N=(-22, 0, -20), F=(17, 0, 0), arm=((27, -26), (68, -14)), blade=-6, far=((2, -40), (-8, -36)), hd=2, eye='red', wind=1.2)]
    P['plant'] = [S(lean=20, at=(2, 7), N=(-19, 0, -8), F=(15, 0, 0), arm=((22, -30), (50, -28)), blade=-40 , far=((10, -40), (18, -30)), hd=10, wind=.4), S(lean=17, at=(0, 6), N=(-19, 0, 0), F=(15, 0, 0), arm=((21, -32), (49, -29)), blade=-40, far=((9, -42), (17, -33)), hd=2, wind=.6)]
    P['stuck'] = [S(lean=l, at=(x, y), N=(-20, 0, 0), F=(10, 0, t), arm=((20 + x, -33 - y * .4), (49, -28)), blade=-40, far=((20 + x, -38), (38, -31)), hd=-l * .7 + j, eye=e, wind=.5 + w, hat=(0, j * .3, j)) for l, x, y, t, j, e, w in ((8, -3, 5, 0, 0, 'red', 0), (-4, -7, 6, 6, 3, 'red', .3), (-12, -10, 8, 12, 5, 'amber', .5), (-2, -6, 6, 4, 1, 'red', .2))]
    P['hurt'] = [S(lean=-20, at=(-5, 3), N=(-14, 0, 0), F=(13, 0, 18), arm=((12, -56), (24, -62)), blade=70, far=((14, -58), (24, -66)), hd=-14, eye='off', hat=(-3, 5, 16), wind=.9)]
    return P

# ── 바퀴 로봇 ──
def do_wheel(roll=None, at=(0, -26), legs=((-7, 0), (8, 0)), head=1., tilt=0, arms=((-9, -34), (13, -34)), eye='amber', hat=(0, 0, 0), spin=0, W=150, H=130, OX=75, OY=112):
    """roll = 접어 넣고 구르는 각도. at = 바퀴의 가운데, legs = 두 발, head = 머리가 나온 정도(0..1), arms = 두 손"""
    s = Pg(W, H, OX, OY); c = V(0, -18.5) if roll is not None else V(*at); an = roll if roll is not None else spin; e = EYES[eye]
    def limb(a, b, l1, l2, side, t, foot):
        a, b = V(*a), V(*b); k = reach(a, b, l1, l2, side); s.part(s.rod(a, k, 2.6), STEEL, t, dark=1); s.part(s.rod(k, b, 2.4), STEEL, t, dark=1); s.part(s.disc(k, 2.9), STEEL, t, dark=1)
        if foot: s.part(s.poly(tuple(b + V(-4, -4)), tuple(b + V(3.5, -4)), tuple(b + V(7.5, -1.6)), tuple(b + V(7.5, 3)), tuple(b + V(-4.6, 3))), GREEN, t, dark=1)
        else:                                                                                                                          # 두 갈래 집게
            d = (b - k) / (np.hypot(*(b - k)) + 1e-6); g = V(-d[1], d[0]); s.part(s.poly(*[tuple(b + d * u + g * v) for u, v in ((-2.5, -2.4), (1, -4.4), (6.5, -3.4), (6, -1), (2.6, -1.4), (2.6, 1.4), (6, 1), (6.5, 3.4), (1, 4.4), (-2.5, 2.4))]), RED, t, dark=1)
    if roll is None:
        limb(c + V(3, 0), V(*legs[1]) + V(0, -3), 11, 11, -1, 1, 1); limb(c + V(5, -14), arms[1], 8, 8, 1, 1, 0)
        f = U(90 - tilt); n = U(-tilt); q = c + f * (9 + 13 * head); Q = lambda u, v: tuple(q + n * u + f * v); J = lambda *z: s.poly(*[Q(*i) for i in z])
        s.part(J((-4, -10), (4, -10), (4, 0), (-4, 0)), RUB); s.part(J((-10, -4), (-10, 3), (-7, 8), (6, 8), (10, 4), (10, -4)), CREAM); s.part(J((-1, -2.4), (11, -2.4), (11, 4), (-1, 4)), RUB, dark=1)
        for u in (2.6, 7.6): s.fill(s.disc(Q(u, .8), 2.1), e[0]); s.fill(s.disc(Q(u, .8), 1.5), e[1]); s.dot(Q(u + .5, 1.2), e[2])
        q2 = V(*Q(hat[0], 7 + hat[1])); f, n = U(90 - tilt + hat[2]), U(-tilt + hat[2]); Q = lambda u, v: tuple(q2 + n * u + f * v); J = lambda *z: s.poly(*[Q(*i) for i in z])
        s.part(J((-8, 1), (-7, 7), (-4, 9), (4, 9), (7, 7), (8, 1)), STRAWC); s.part(J((-8, 1), (-7.6, 3.6), (7.6, 3.6), (8, 1)), DENIM, dark=1, ink=False); s.part(J((-17, -1.6), (-14, 1), (-8, 2), (8, 2), (14, 1), (17, -1.8), (12, -2), (6, -.6), (-6, -.6), (-12, -2)), STRAWC, dark=1); [s.dot(Q(u, .6), STRAWC[1], 2, 1) for u in (-9, -1, 8)]
    x, y = s.x - c[0], s.y - c[1]; r = np.hypot(x, y); th = (np.degrees(np.arctan2(-y, x)) - an) % 360; lug = (th % 36 < 21); m = (r <= 16.4) | (r <= 18.4) & lug; s.fill(grow(m) & ~m, K); s.fill(m, RUB[2]); s.fill(m & (x - y < -7), RUB[1]); s.fill(m & (r > 15) & lug & (x - y > 5), RUB[3])
    s.fill((r <= 16.4) & (r > 12.4) & ((th + (r - 12) * 4) % 36 < 5), RUB[0]); s.fill(r <= 12.4, K); s.fill((r <= 11.6) & (r > 8.2), RIMC[2]); s.fill((r <= 11.6) & (r > 8.2) & (x - y < -4), RIMC[1]); s.fill((r <= 11.6) & (r > 10.4) & (x - y > 5), RIMC[3]); s.fill(r <= 8.2, RUB[0])
    for i in range(5): t = U(an + i * 72 + 90); s.fill(s.rod(c, c + t * 8.6, 1.5) , RIMC[2]); s.fill(s.rod(c + V(-1, 1) * .8, c + t * 8.6 + V(-1, 1) * .8, .6) & (r < 8.6), RIMC[1])
    s.fill(r <= 5, K); s.fill(r <= 4.2, CREAM[2]); s.fill((r <= 4.2) & (x - y < -2), CREAM[1]); t = U(an); g = U(an + 90); s.fill(s.rod(c - t * 2.2, c + t * 2.2, .9), RED[1] if roll is None else e[1])          # 바퀴통의 눈금. 구를 때는 이 틈으로 눈빛이 샌다
    if roll is None: limb(c + V(-1, 1), V(*legs[0]) + V(0, -3), 12, 12, -1, 0, 1); s.part(s.disc(c, 3.4), STEEL, dark=1); s.dot(c, STEEL[4], 2, 2); limb(c + V(-5, -15), arms[0], 8, 8, 1, 0, 0)
    return rim(s.a, K), dict(body=tuple(c), eye=tuple(c + V(4, -24)))
def wheel_poses():
    P = {}
    P['idle'] = [S(at=(0, -26 + y), arms=((-10, -32 + y), (13, -33 + y)), tilt=t) for y, t in ((0, 0), (1, 1), (1, 2), (0, 1))]
    st = [(9, 0), (4, 0), (-2, 0), (-8, 0), (-10, -3), (-3, -6), (4, -6), (9, -3)]
    P['walk'] = [S(at=(0, (-25, -27, -27, -26)[i % 4]), legs=(st[i], st[(i + 4) % 8]), tilt=4, arms=((-9 + 5 * c, -33), (12 - 5 * c, -34)), spin=-i * 9) for i in range(8) for c in (np.cos(i * np.pi / 4),)]
    P['lie'] = [S(at=(0, -22), legs=((-9, 0), (9, 0)), head=.75, tilt=8, arms=((-3, -52), (9, -51)), eye='red'), S(at=(0, -19), legs=((-13, -5), (13, -5)), head=.15, tilt=6, arms=((-9, -38), (12, -38)), eye='red'), S(roll=0, eye='red')]
    P['rise'] = [S(roll=0), S(at=(0, -19), legs=((-12, -2), (12, -2)), head=.35, arms=((-15, -30), (16, -30))), S(at=(0, -23), legs=((-9, 0), (9, 0)), head=.8, arms=((-14, -28), (16, -28)))]
    P['roll'] = [S(roll=-i * 45, eye='red') for i in range(8)]
    P['stuck'] = [S(at=(0, -18.5), legs=((-15 + a, -4 - b), (15 + a, -3 - 4 + b)), head=.9, tilt=t, arms=((-14, -38 - k), (15, -46 + k)), eye=e, hat=(0, abs(t) * .15, t * .6)) for a, b, t, k, e in ((0, 0, 0, 0, 'amber'), (2, 3, 12, 8, 'red'), (0, 1, 2, 3, 'amber'), (-2, 4, -12, 10, 'red'))]
    P['hurt'] = [S(at=(-2, -27), legs=((-8, 0), (10, -4)), head=1.1, tilt=-18, arms=((-14, -44), (12, -48)), eye='off', hat=(-2, 4, 14), spin=20)]
    return P
def cls(fn, poses, W, H, ox, oy):
    POSE = poses()
    class C:
        OX, OY = ox, oy
        @staticmethod
        def draw(o): a, p = fn(**dict(POSE[o['fn']][o['i']], W=W, H=H, OX=ox, OY=oy)); a[oy:] = 0; return a, p
        @staticmethod
        def anims(): return {n: [dict(fn=n, i=i) for i in range(len(L))] for n, L in POSE.items()}
    C.W, C.H = W, H; return C
farmer = cls(do_farmer, farmer_poses, 300, 190, 130, 172); wheelbot = cls(do_wheel, wheel_poses, 150, 130, 75, 112)
