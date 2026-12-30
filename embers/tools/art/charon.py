"""5스테이지 보스: 밤나루의 뱃사공, 카론. 보라색 피부의 늙은 뱃사공이다.
1페이즈(charon)는 신화의 차림 — 원뿔꼴 펠트 모자, 어깨에 매듭지은 해진 천, 한쪽 어깨를 드러낸 짧은 옷, 덥수룩한 흰 수염, 불길이 두른 눈, 긴 노.
2페이즈(charon2)는 천과 모자를 벗어 던지고 몸이 조금 더 커진 모습. 허리에 감은 천과 바지는 그대로다.
장면마다 몸의 자세를 따로 정하고 근육 · 천 · 수염을 그 자세에서 새로 그린다(figure.py). 얼굴은 한 칸씩 손으로 찍은 도트다."""
import numpy as np
from figure import *
W, H, OX, OY = 440, 320, 210, 282
SKIN = ['1c1132', '33205a', '523688', '7550b0', '9b78d0', 'c8aeea']
FELT = ['1b1420', '2e2430', '473a44', '66545a', '8a7672']
RAG = ['1c0f12', '3a1c1a', '5e2f25', '854a33', 'b0714a']                       # 해진 겉천(녹슨 갈색)
TUNIC = ['13111d', '232032', '363049', '4f4768', '72688c']
PANTS = ['14101e', '262138', '3b3454', '574e74']
HAIR = ['37304e', '6c6684', 'a09bb0', 'd0ccd6', 'f6f3f2']
WOOD = ['24161a', '4a2e26', '7a5236', 'a97c4c', 'd4b07a']
IRON = ['1a1c28', '3c4354', '6f7a8c', 'a9b4c0', 'e6edf0']
ROPE = ['3a2417', '7a5424', 'b98a3e', 'e6c377']
WRAP = ['2a2230', '544a56', '857a80', 'b8ada6']
K_ = '170f1a'
TH = dict(th=(.12, .36, .6, .8, .94))
def ik(a, b, l1, l2, side):
    a, b = V(*a), V(*b); d = b - a; L = np.clip(np.hypot(*d), abs(l1 - l2) + .5, l1 + l2 - .02); e = d / max(np.hypot(*d), 1e-3); c = np.clip((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1); n = V(-e[1], e[0]) * side; return a + e * l1 * c + n * l1 * np.sqrt(max(0, 1 - c * c))
def ang(v): return np.degrees(np.arctan2(-v[1], v[0]))
def unit(v): return v / max(np.hypot(*v), 1e-6)

def trunk(p, hip, C, k, tw, soft=1.):
    """몸통. 돌려주는 값: 붓, 가슴 좌표를 그림 좌표로 바꾸는 함수, 이쪽 어깨, 저쪽 어깨"""
    up = unit(C - hip); f = V(-up[1], up[0]); A = ang(f); P = lambda x, y: tuple(C + f * x * k + up * y * k); r = lambda v: v * k; F = Flesh(p); h_ = lambda v: v * soft
    F.lump(P(2, 2), r(20), r(21), A, 0, r(11), k=5); F.tube([P(3, -10), hip + V(3, -8), hip + V(0, 4)], [(0, r(15)), (.5, r(13)), (1, r(14))], 0, k=6, tall=.7); F.lump(P(8, 9), r(18), r(12), A - 4, 1, r(11), k=4)
    F.tube([P(-15, 13), P(-14, -3), P(-7, -20)], [(0, r(7)), (.4, r(7)), (1, r(4))], 0, k=3, tall=.8); F.tube([P(3, 22), P(-4, 19), P(-9, 14)], [(0, r(6.5)), (1, r(6))], 1, k=3); F.tube([P(14, 22), P(19, 18), P(24, 13)], [(0, r(5)), (1, r(5))], 0, k=3); F.tube([P(6, 16), P(9.5, 30)], [(0, r(8)), (1, r(7))], 2, k=3)
    R = lambda x, y, rx, ry, a=0, h=2.4, **q: F.rise(P(x, y), r(rx), r(ry), A + a, h_(h), **q); L = lambda pts, prof, h=2.: F.cord([P(*q) for q in pts], prof, h_(h))
    R(9 + tw * 4, 6.5, 11.4, 7.8, -10, 3.6, pw=.5); R(22.5 + tw * 2, 8, 5.6, 7.6, 6, 3., pw=.5)                                          # 가슴
    for i in range(3): y = -6.5 - 8 * i; w = 1 - .05 * i; R(9.6 + tw * 3 - i * .6, y, 5 * w, 3.7, -4, 2.4, pw=.5); R(18.2 + tw * 2 - i * 1.2, y + .6, 3.8 * w, 3.6, 4, 2.2, pw=.5)          # 배
    R(11, -31, 7, 7, -10, 1.6)
    for i in range(4): L([(-7 + i * 1.7, 2 - i * 5.2), (-1 + i * 1.3, -1.6 - i * 5), (4 + i * .3, -5 - i * 4.8)], [(0, .8), (.5, 2.4), (1, .8)], 2.2)                                  # 톱니근
    L([(-3, -17), (0, -25), (5, -33)], [(0, 3), (.5, 4.6), (1, 3)], 2.); L([(-17, 12), (-16, -2), (-9, -17)], [(0, 5), (.4, 5), (1, 2)], 1.8)                                             # 옆구리, 넓은등근
    L([(6, 18.4), (0, 20.6), (-6, 19)], 1.6, 2.4); L([(13, 18.4), (18, 19.4), (23, 17)], 1.5, 2.2); L([(6, 31), (12, 19)], 1.6, 2.); L([(2, 29), (-4, 21)], 2.4, 1.4)                      # 빗장뼈, 목빗근, 등세모근
    return F, P, V(*P(-6.5, 13)), V(*P(25, 11))
def limb(p, S, E, w, k, side=1, sz=1.):
    """팔. 어깨 → 팔꿈치 → 손목. side = 두갈래근이 놓이는 쪽"""
    F = Flesh(p); r = lambda v: v * k * sz; u = unit(E - S); n = V(u[1], -u[0]) * side; q = unit(w - E); m = V(q[1], -q[0]) * side; A, B = ang(u), ang(q)
    F.lump(S + u * r(2), r(11.6), r(10), A, 0, r(9), k=3); F.tube([S + u * r(4), mix(S, E, .55), E], [(0, r(8)), (.5, r(8)), (1, r(5.4))], 0, k=3); F.tube([E - q * r(1), mix(E, w, .3), mix(E, w, .75), w], [(0, r(5.6)), (.3, r(7.2)), (.75, r(4.6)), (1, r(3.8))], 0, k=3)
    F.rise(S + u * r(5) + n * r(3.6), r(10), r(4.6), A - 6 * side, 2.6, tip=.3); F.rise(S + u * r(5) - n * r(3.4), r(10), r(5), A + 6 * side, 2.4, tip=.3); F.rise(mix(S, E, .66) + n * r(3), r(9), r(4.6), A, 2.8); F.rise(mix(S, E, .62) - n * r(3.8), r(10), r(3.8), A, 2.4)
    F.rise(mix(E, w, .26) + m * r(2.8), r(11), r(4.2), B - 6 * side, 2.4, tip=.3); F.rise(mix(E, w, .34) - m * r(2.8), r(11), r(3.6), B + 5 * side, 2., tip=.3); F.cord([mix(E, w, .5), mix(E, w, .98)], [(0, 2), (1, 1.2)], 1.6); return F
def fist(p, c, d, w, k, thumb=1, back=True, line=None):
    """막대를 감아쥔 손. c = 막대 위의 자리, d = 막대의 방향, w = 손목. 손가락 네 개가 막대를 가로질러 감긴다"""
    d = unit(d); g = unit(c - w); x = V(-d[1], d[0]); x = x if x @ g >= 0 else -x; r = lambda v: v * k; F = Flesh(p)
    if abs(g @ d) > .9: x = V(-d[1], d[0]) * (1 if back else -1)
    F.tube([w, mix(w, c, .5), c - x * r(2.4)], [(0, r(3.8)), (.5, r(4.5)), (1, r(4.8))], 0, k=2, tall=.9); F.lump(c - x * r(1.6), r(5.8), r(4.4), ang(d), .5, r(4), k=2); flesh(p, F, line=line)
    for i in (3, 2, 1, 0):
        o = d * (i - 1.5) * r(3.); K = Flesh(p); K.tube([c + o - x * r(1.6), c + o + x * r(1.8), c + o * .96 + x * r(4.2)], [(0, r(1.9)), (.55, r(2.05)), (1, r(1.7))], 0, k=1); flesh(p, K, line=line, th=(-.2, .1, .44, .72, .95), crease=None)
    if thumb: T = Flesh(p); T.tube([c - x * r(3.4) + d * r(4.6) * thumb, c + x * r(.4) + d * r(6.8) * thumb], [(0, r(2.2)), (1, r(1.7))], 2, k=1.4); flesh(p, T, line=line, crease=None)
def palm(p, w, a, k, curl=.5, side=1, line=None, spread=0.):
    """쥐지 않은 손. w = 손목, a = 손이 뻗은 각도, curl = 손가락이 굽은 정도, side = 엄지가 놓이는 쪽, spread = 손가락을 벌린 정도"""
    f = U(a); n = V(f[1], -f[0]) * side; r = lambda v: v * k; Q = dict(line=line, th=(-.25, .08, .46, .74, .95), crease=None)
    for i in range(4):
        o = (i - 1.5) * 2.6; s = w + f * r(7.4 - abs(o) * .3) + n * r(o); z = (i - 1.5) * 13 * spread; q = U(a - side * (curl * 62) + side * z); e = U(a - side * (curl * 140) + side * z); K = Flesh(p); K.tube([s, s + q * r(4.8), s + q * r(4.8) + e * r(4.4 - abs(o) * .3)], [(0, r(2.)), (.6, r(1.85)), (1, r(1.4))], 0, k=1); flesh(p, K, **Q)
    F = Flesh(p); F.tube([w - f * r(1.5), w + f * r(3), w + f * r(7)], [(0, r(3.8)), (.5, r(4.9)), (1, r(5.2))], 0, k=2, tall=.8); flesh(p, F, line=line, crease=None); T = Flesh(p); T.tube([w + f * r(2) + n * r(3), w + f * r(5.6) + n * r(5.8 + spread * 2), w + f * r(9.4) + n * r(5.4 + spread * 3.4)], [(0, r(2.4)), (1, r(1.6))], 0); flesh(p, T, **Q)
def leg(p, hipj, knee, ank, k, ramp=PANTS, cuff=.62):
    """바지 입은 다리와 종아리에 감은 천"""
    r = lambda v: v * k; F = Flesh(p); u, q = unit(knee - hipj), unit(ank - knee); n = V(-u[1], u[0]); m = V(-q[1], q[0]); e = mix(knee, ank, cuff)
    F.tube([mix(knee, ank, .1), mix(knee, ank, .36) - m * r(1.6), mix(knee, ank, .7), ank], [(0, r(6)), (.3, r(6.6)), (.7, r(4.4)), (1, r(4))], 0, k=3)
    for i in range(6): t = .5 + i * .085; a = mix(knee, ank, t); F.cord([a - m * r(5.6) + q * r(1.4), a + m * r(5.6) - q * r(1.4)], r(1.7), 1.8)
    G = Flesh(p); G.tube([hipj, mix(hipj, knee, .45) + n * r(1.6), knee, e], [(0, r(11)), (.4, r(10.4)), (.72, r(8)), (.86, r(8.6)), (1, r(9))], 0, k=3)
    for a, b, w_ in (((.1, -8), (.46, 5), 2.2), ((.3, -8), (.7, 4), 2.), ((.62, -7), (.95, 6), 1.9), ((.86, 7), (1.2, -6), 2.), ((1.06, 7), (1.4, -5), 1.9)):
        at = lambda t, o: (mix(hipj, knee, t) + n * r(o)) if t <= 1 else (mix(knee, e, (t - 1) / .6) + m * r(o)); G.cord([at(*a), at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1), at(*b)], [(0, .6), (.5, w_), (1, .6)], 1.8)
    return F, G, e
def foot(p, a, deg, k):
    """맨발. a = 발목, deg = 발끝이 들린 각도"""
    F = Flesh(p); r = lambda v: v * k; f = U(deg); u = V(f[1], -f[0]); u = u if u[1] < 0 else -u; Q = lambda x, y: a + f * r(x) + u * r(y)
    F.tube([Q(0, 0), Q(0, -5)], [(0, r(4.2)), (1, r(4.6))], 0, k=3); F.lump(Q(-2.4, -6.4), r(5), r(4.4), deg, 0, r(4)); F.tube([Q(0, -3.6), Q(6, -6), Q(12, -7.6)], [(0, r(4.6)), (.5, r(3.8)), (1, r(3.2))], 0, k=3)
    for i in range(3): F.lump(Q(14.6 - i * .5, -8.6 + i * 1.4), r(3.2), r(1.9), deg - 4, 2 - i, r(1.9), k=.6)
    F.rise(Q(.6, -2.6), r(2.4), r(2.2), deg, 1.8); F.cord([Q(2, -3), Q(11, -6.8)], 1.3, 1.4); F.toe = [(Q(12.4 + i * 2.1, -5.6 - i * .5), Q(13.4 + i * 1.9, -8.2 - i * .3)) for i in range(3)]; return F
def flesh(p, F, ramp=SKIN, seam=None, cut=None, line=None, **q):
    t, on = F.tones(**{**TH, **q})
    if cut is not None: on = on & (p.y[F.at[0], None] < cut)
    T, M = p.down(t, on, len(ramp), F.at); T = p.calm(T, M, 2); p.put(T, M, ramp, line or ramp[0], seam); return M
def near(p, c, r): yy, xx = np.mgrid[:p.H, :p.W]; return np.hypot(xx + .5 - p.OX - c[0], yy + .5 - p.OY - c[1]) < r

def rod(p, a, b, w, ramp=WOOD, seam=None):
    """나무 막대. a → b"""
    a, b = V(*a), V(*b); d = unit(b - a); n = V(-d[1], d[0]); n = n if n[1] < 0 or abs(n[1]) < 1e-3 and n[0] > 0 else -n; sl = p.box(min(a[0], b[0]) - w, min(a[1], b[1]) - w, max(a[0], b[0]) + w, max(a[1], b[1]) + w); X, Y = p.grid(sl); u = (X - a[0]) * d[0] + (Y - a[1]) * d[1]; v = ((X - a[0]) * n[0] + (Y - a[1]) * n[1]) / (w / 2); L = np.hypot(*(b - a)); m = (u >= 0) & (u <= L) & (abs(v) <= 1); t = np.where(v > .35, 4, np.where(v > -.3, 3, np.where(v > -.7, 2, 1))); t = np.where((np.sin(u * .23 + 1) > .93) & (t > 1), t - 1, t)
    T = np.zeros((p.H * SS, p.W * SS), int); M = np.zeros_like(T, bool); T[sl] = t; M[sl] = m; T, M = p.down(T, M, len(ramp)); p.put(T, M, ramp, ramp[0], seam); return M
def oar(p, g, deg, up=78, dn=70, wide=1., seam=None):
    """긴 노. g = 손이 쥔 자리(0), deg = 날 쪽이 향한 각도, up = 자루 끝까지, dn = 날의 뿌리까지. wide = 보이는 날의 너비(1 넓은 면, .3 옆날)"""
    d = U(deg); g = V(*g); rod(p, g - d * up, g + d * (dn + 6), 4.2, seam=seam); rod(p, g - d * (up + 5), g - d * (up - 1), 6); L = 50; n = V(-d[1], d[0]); n = n if n[1] < 0 else -n; a = g + d * dn; b = a + d * L
    sl = p.box(min(a[0], b[0]) - 9, min(a[1], b[1]) - 9, max(a[0], b[0]) + 9, max(a[1], b[1]) + 9); X, Y = p.grid(sl); u = ((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / L; v = (X - a[0]) * n[0] + (Y - a[1]) * n[1]; hw = np.interp(u, [0, .1, .34, .86, .95, 1], [2.1, 3, 6.6, 7.4, 6, 3.2]) * max(wide, .28); m = (u >= 0) & (u <= 1) & (abs(v) <= hw); q = v / hw
    t = np.where(q > .2, 3, 2); t = np.where(q > .66, 4, t); t = np.where(q < -.62, 1, t); t = np.where((abs(q) < .16) & (wide > .5), 1, t); t = np.where((abs(q - .3) < .08) & (np.sin(u * 40) > .2) & (wide > .5), 2, t); iron = (u > .86) | (abs(q) > .84) & (u > .4) & (wide > .5); t = np.where(iron, np.where(q > .1, 9, np.where(q > -.5, 8, 7)), t); t = np.where(iron & (u > .985 - .02), 9, t)
    T = np.zeros((p.H * SS, p.W * SS), int); M = np.zeros_like(T, bool); T[sl] = t; M[sl] = m; ramp = WOOD + IRON; T, M = p.down(T, M, len(ramp)); T = p.calm(T, M, 1); p.put(T, M, ramp, WOOD[0], seam)
    for s in (4, 8): c = a + d * s; p.line(ROPE[2 if s == 4 else 1], tuple(c - n * 3), tuple(c + n * 3))
    return a, b

def head(p, c, deg, k=1., eye='on', hot=False, beard=(0, 0), blen=36, mouth=0., cap=True, mane=(0, 0), brow=0., wave=0., long=False):
    """머리. c = 머리뼈의 가운데, deg = 얼굴이 든 각도, beard = 수염 끝이 밀린 자리, mane = 머리카락 끝이 밀린 자리, mouth = 벌린 정도, wave = 수염이 흔들리는 물결"""
    f = U(deg); u = V(f[1], -f[0]); c = V(*c); Q = lambda x, y: c + (f * x + u * y) * k; r = lambda v: v * k; line = SKIN[0]; HL = HAIR[0]
    # 목덜미 뒤로 내려온 머리카락
    m = V(*mane); down = lambda x, y: Q(x, 0) * V(1, 0) + V(0, Q(x, 0)[1]) + V(0, -y * k) + m
    def blow(x0, y0, x1, y1, w, z, ln=HL): s = Q(x0, y0); e = V(x1, y1) * k; p.tuft([s, s + e * V(.22, .34) + V(0, -3 * k) + m * .15, s + e * V(.6, .72) + m * .55 + V(0, wave * z), s + e + m + V(0, -wave * z)], [(0, r(4.6)), (.3, r(w)), (.7, r(w * .62)), (1, .5)], HAIR, ln, lit=-1)
    if long:                                                                                                              # 뒤로 날리는 갈기
        for q in ((-8, -4, -28, 13, 9, 1), (-9, 0, -34, 9, 10, -1), (-9, 4, -37, 1, 10.4, 1), (-8, 8, -34, -9, 10, -1), (-5, 11, -27, -17, 9, 1)): blow(*q)
    for x0, x1, y1, w in ((-1, -1, -20, 8), (-5, -7, -26, 9), (-9, -13, -23, 8.4)): e = down(x1, y1 * (.5 if long else 1)); p.tuft([Q(x0, 4), mix(Q(x0 - 2, -5), e, .15), e + V(-1 + wave, 0)], [(0, r(5)), (.45, r(w)), (.8, r(w * .6)), (1, .6)], HAIR, HL)
    F = Flesh(p); F.lump(Q(-1.6, 3.6), r(10.4), r(9.6), deg, 0, r(8), k=3); F.lump(Q(3, -4), r(7.6), r(10), deg, 0, r(7), k=3); F.tube([Q(7.4, 3), Q(11, .2), Q(14.6, -5)], [(0, r(2)), (.45, r(2.2)), (1, r(2.5))], 2, k=1.4); F.lump(Q(10.4, -5.8), r(2.8), r(1.9), deg, 2.6, r(1.8), k=1)
    F.lump(Q(-4.6, -1.6), r(5), r(2.8), deg + 80, 5, r(1.4), k=.6); F.dent(Q(-4.4, -1.2), r(3), r(1.3), deg + 80, 1.8)
    F.cord([Q(1, 2.8), Q(6, 3.2), Q(10, 2)], [(0, r(1.6)), (.6, r(2.2)), (1, r(1.4))], 2.4); F.cord([Q(-1.4, -2.8), Q(3.4, -4.6), Q(8.4, -3.8)], [(0, r(1.4)), (.6, r(2.4)), (1, r(1.4))], 2.6); F.dent(Q(2.6, -9), r(4.6), r(3.4), deg - 20, 3.4)
    for a, w in ((7.6, 5.6), (10.2, 4.4)): F.dent(Q(3.4, a), r(w), r(.7), deg - 7, 1.)
    flesh(p, F, line=line, th=(.14, .38, .6, .8, .94))
    if long:                                                                                                              # 이마에서 뒤로 쓸려 넘어간 머리
        for q in ((-9, 2, -15, 13, 7.6, 1), (-7, 6, -19, 6, 8, -1), (-3, 9, -21, 0, 8, 1), (3, 10.4, -24, -5, 7.4, -1)): blow(*q, ln=SKIN[0])
    # 눈: 움푹한 그늘 속의 불씨
    e = Q(6.6, -.6); E = ('c8283c', 'ff6a5a', 'fff0dc') if hot else ('c8481e', 'ffab3c', 'fff4c0'); p.fill([Q(1.8, 1.6), Q(9.8, 1), Q(9.2, -2.8), Q(3, -3)], '12091e')
    if eye == 'on': p.fill([Q(3.8, .5), Q(9, .3), Q(8.8, -1.9), Q(4.4, -1.9)], E[0]); p.fill([Q(4.8, .5), Q(8.8, .3), Q(8.6, -1.3), Q(5.4, -1.3)], E[1]); p.fill([Q(6, .5), Q(8, .5), Q(8, -.7), Q(6, -.7)], E[2])
    elif eye == 'half': p.fill([Q(4.2, -.6), Q(9, -.8), Q(8.8, -1.9), Q(4.4, -1.9)], E[0]); p.fill([Q(5.4, -.7), Q(8.2, -.8), Q(8.2, -1.7), Q(5.4, -1.7)], E[1])
    else: p.line(SKIN[2], Q(3.4, -.8), Q(6, -1.8), Q(9.2, -1))
    # 수염: 뒤에서 앞으로 겹쳐 얹은 갈래들
    b = V(*beard); L = blen; J = lambda x, y, tx, ty, w, bow=0., wm=.45: p.tuft([Q(x, y), Q(x, y) * .55 + (c + V(tx, ty) * k + b * .5) * .45 + V(bow, 0) * k, c + V(tx, ty) * k + b], [(0, r(w * .5)), (wm, r(w)), (.78, r(w * .62)), (1, .5)], HAIR, HL)
    J(-4, -6, -7 + wave, 9 + L * .36, 6, -2.4); J(11, -9, 13 - wave, 9 + L * .44, 6.4, 2); J(-1.4, -9.6, -3.4 - wave, 9 + L * .62, 8, -2.6); J(9, -11, 9.8 + wave, 9 + L * .78, 8, 1.6); J(2, -11.6, 1 - wave * .5, 9 + L * .86, 9, -1.6, .4); J(5.4, -12, 5.6 + wave * .5, 9 + L, 9, .4, .4)
    if mouth > .05: p.fill([Q(5.8, -8.6), Q(12, -7.6), Q(12.4, -9 - 3.4 * mouth), Q(9.4, -11 - 3.4 * mouth), Q(6, -10 - 2 * mouth)], '1a0a14'); p.line('d8ccc0', Q(8, -8.8), Q(11.6, -8))
    J(3, -12.4 - 2 * mouth, 7 + wave, 9 + L * .5, 6.4, -1.2); p.tuft([Q(13, -6.6), Q(9, -7.4), Q(4.4, -9.8), Q(.6, -15.4)], [(0, r(3)), (.4, r(4.4)), (1, .5)], HAIR, HL, lit=-1); p.tuft([Q(12.4, -7), Q(15, -9.4), Q(15.6, -15)], [(0, r(2.8)), (.4, r(3.4)), (1, .5)], HAIR, HL)
    p.tuft([Q(12.2, 1.8 - brow * .6), Q(8, 3), Q(3.4, 3.4 + brow), Q(-1.4, 6.6 + brow)], [(0, r(2.4)), (.4, r(3.4)), (.75, r(2.6)), (1, .5)], HAIR, line, lit=-1, sh=(-.1, .75))
    if cap: pilos(p, Q, k, deg)
    return Q, e
def pilos(p, Q, k, deg):
    """원뿔꼴 펠트 모자. 앞에 뱃삯 동전을 한 닢 꿰매 두었다"""
    F = Flesh(p); r = lambda v: v * k; F.tube([Q(-1.2, 6), Q(-1.6, 13), Q(-2.6, 20), Q(-4, 26)], [(0, r(11.8)), (.3, r(10.8)), (.62, r(7.4)), (.86, r(3.8)), (1, r(1.9))], 0, k=2); G = Flesh(p); G.tube([Q(-12.4, 4), Q(-1, 6.8), Q(9.8, 6.6)], r(2.1), 0, k=1)
    for a, b, d in ((Q(-9, 9), Q(-2, 11.4), Q(5, 10.4)), (Q(-9, 14.6), Q(-3, 15.8), Q(3, 14.6)), (Q(-6, 20), Q(-3, 20.4), Q(0, 19.4))): F.dent((a + d) / 2, r(np.hypot(*(d - a)) / 2 / k), r(.8), deg + 4, 1.4)
    t, m = F.tones(th=(.18, .44, .7, .9)); T, M = p.down(t, m, 5, F.at); M &= p.inside([Q(-20, 4), Q(-1, 6.6), Q(16, 6.4), Q(16, 34), Q(-20, 34)]); p.put(p.calm(T, M, 2), M, FELT, SKIN[0]); G.paint(FELT, SKIN[0], th=(.1, .3, .55, .8)); q = Q(5.4, 10.6); p.stamp(['.oo.', 'oyyo', 'oygo', '.oo.'], dict(o='6a4416', y='f0c45e', g='b98a3e'), q[0] - 2, q[1] - 2)

def rag(p, a, b, tips, ramp, n=7, seed=2, fray=.12, bow=(0, 0), inner=None, th=(.24, .46, .74, .93), dark=((0, .12), (.4, .03), (1, .12)), amp=((0, .35), (.3, .85), (1, 1)), line=None, nk=17, seam=None, lean=0., side=-1):
    """윗단 a → b 에 매달려 늘어진 천. tips = 아랫단의 자리들(왼쪽에서 오른쪽으로), bow = 가운데가 부푼 정도, nk = 아랫단이 해진 갈래"""
    a, b = V(*a), V(*b); tips = [(x, min(y, .8 - (i % 2))) for i, (x, y) in enumerate(tips)]; m = len(tips); ribs = []; r = np.random.default_rng(seed); J = r.uniform(.2, 1, 60)
    for i, t in enumerate(tips): q = i / (m - 1); s = mix(a, b, q); t = V(*t); w = V(*bow); ribs.append([s, mix(s, t, .35) + w * .8, mix(s, t, .7) + w, t])
    hem = lambda x: 1 - fray * J[int(x * nk) % 60] * (1 - abs((x * nk) % 1 - .5) * 2) - .03 * J[int(x * nk * 2.3 + 7) % 60]
    return weave(p, ribs, n, ramp, inner=inner, seed=seed, hem=hem, amp=amp, dark=dark, th=th, line=line or ramp[0], seam=seam, side=side, lean=lean)
def cordage(p, pts, w=3.2, ramp=ROPE, step=2.6, line='170f1a'):
    """꼰 밧줄"""
    C = curve(pts, 80); l = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; T = np.gradient(C, axis=0); T /= np.hypot(*T.T)[:, None] + 1e-9; sl = p.snap(p.box(C[:, 0].min() - w, C[:, 1].min() - w, C[:, 0].max() + w, C[:, 1].max() + w)); X, Y = p.grid(sl); best = np.full(X.shape, 99., np.float32); u, v = np.zeros_like(best), np.zeros_like(best)
    for (cx, cy), q, (tx, ty) in zip(C, l, T): dx, dy = X - cx, Y - cy; d = np.hypot(dx, dy); m = d < best; best = np.where(m, d, best); u = np.where(m, q + dx * tx + dy * ty, u); v = np.where(m, dx * ty - dy * tx, v)
    s = ((u + v * 1.1) / step) % 1; t = np.where(s < .24, 0, np.where(v > w * .18, 3, np.where(v < -w * .24, 1, 2))); T_, M = p.down(t, best < w / 2, 4, sl); p.put(T_, M, ramp, line); return M
def wraps(p, a, b, w0, w1, n=4, ramp=WRAP):
    """손목이나 종아리에 감은 천"""
    a, b = V(*a), V(*b); F = Flesh(p); F.tube([a, b], [(0, w0), (1, w1)], 0, k=1); d = unit(b - a); m = V(-d[1], d[0]); L = np.hypot(*(b - a))
    for i in range(n): c = mix(a, b, (i + .5) / n); F.cord([c - m * w0 * 1.1 + d * .8, c + m * w0 * 1.1 - d * .8], L / n * .5, 1.7, pw=.5)
    flesh(p, F, ramp + ['d8cec4'], th=(.16, .4, .66, .9))
WARN = []
def scoop(p, h, a, k):
    """물을 푸는 나무 바가지. h = 쥔 자리, a = 자루가 향한 각도"""
    d = U(a); n = V(-d[1], d[0]); n = n if n[1] > 0 else -n; h = V(*h); rod(p, h - d * 8 * k, h + d * 15 * k, 3.6); b = h + d * 23 * k; F = Flesh(p); F.tube([b - d * 7.4 * k + n * 1.6, b + d * 1 * k + n * 3.6, b + d * 8 * k + n * 1.6], [(0, 4.4), (.5, 6.2), (1, 4.4)], 0, k=2); on = p.inside([b - d * 12 * k - n * .6, b + d * 13 * k - n * .6, b + d * 13 * k + n * 14, b - d * 12 * k + n * 14]); t, m = F.tones(th=(.2, .42, .66, .88)); T, M = p.down(t, m, 5, F.at); M &= on; p.put(p.calm(T, M, 1), M, WOOD, WOOD[0]); q = b - n * .8; p.line(WOOD[4], q - d * 9 * k, q + d * 10 * k); return b
def fig(o):
    """한 장면. two = 2페이즈의 몸"""
    g = o.get; two = g('two', 0); k = g('k', 1.06 if two else .98); p = Paper(W, H, OX, OY); hip, C = V(*g('hip', (-2, -80))), V(*g('C', (3, -113))); tw = g('tw', 0.); up = unit(C - hip); F, P, sn, sf = trunk(p, hip, C, k, tw); out = {}; sway = V(*g('sway', (0, 0)))
    ox, oy, od = g('oar', (46, -92, 82)) or (0, 0, 0); O = V(ox, oy); d = U(od); at = lambda s: O + d * s                                 # 노: 쥔 자리와 날이 향한 각도
    hands = {}
    for s, S in (('N', sn), ('F', sf)):
        q = g(s, 0 if s == 'F' else (8, -78)); l1, l2 = (28, 25) if s == 'N' else (26, 24); l1, l2 = l1 * k, l2 * k; grip = np.ndim(q) == 0
        grip = grip and g('oar', 1) is not None
        if grip: h_ = at(q); w = h_ - unit(h_ - ik(S, h_, l1, l2, g('e' + s, 1))) * 5.4 * k
        else: h_ = w = V(*q)
        hands[s] = (h_, w, ik(S, w, l1, l2, g('e' + s, 1)), grip); far = np.hypot(*(w - S)) - l1 - l2
        if far > .5: WARN.append(f"{'이쪽' if s == 'N' else '저쪽'} 손이 {far:.0f}칸 모자람")
    ct = V(*g('cape', (-28, -13))) + sway; cw = g('spread', 1.); bow = g('billow', (-4, 0)); cape = g('cloak', not two); y1 = ct[1]
    if cape: rag(p, P(-14, 12), P(8, 20), [(ct[0] - 4 * cw, y1 - 5), (ct[0] + 12 * cw, y1), (ct[0] + 26 * cw, y1 + 1), (ct[0] + 36 * cw, y1 - 5)], ['120a0e', '1e1014', '321a1a', '472720', '472720'], n=6, seed=4, fray=.16, bow=bow, dark=((0, .1), (1, .1)), side=1)
    hF, wF, eF, gF = hands['F']
    if not g('frontF'): flesh(p, limb(p, sf, eF, wF, k, side=g('mF', 1), sz=.88)); wraps(p, mix(eF, wF, .5), mix(eF, wF, .94), 5 * k * .88, 4.4 * k * .88)
    for s, hx in (('B', 6), ('A', -5)):                                                                                   # 다리: 저쪽 → 이쪽
        ax, ay, ad = g(s, (19, 0, 0) if s == 'B' else (-17, 0, 0)); hj = hip + V(hx * k, 3 * k); t = np.radians(ad); an = V(ax, ay) + V(-np.sin(t), -np.cos(t)) * 9.4 * k; far = np.hypot(*(an - hj)) - 71 * k
        if far > .5: WARN.append(f"{s} 다리가 {far:.0f}칸 모자람")
        kn = ik(hj, an, 36 * k, 35 * k, g('k' + s, -1)); L, Gp, e = leg(p, hj, kn, an, k); fm = foot(p, an, ad, k); M = flesh(p, fm, cut=0); [p.line(SKIN[0], a, b, on=M) for a, b in fm.toe]; flesh(p, L, WRAP, th=(.24, .5, .78)); flesh(p, Gp, PANTS, th=(.24, .5, .76), cut=0); out['foot' + s] = an
    flesh(p, F); bl, br = V(*P(-13, -25)), V(*P(15.6, -27)); sk = V(*g('skirt', (0, 0))) + sway * .4
    if not two: weave(p, [[P(-15, 6), P(-14.4, -8), P(-13, -27)], [P(-3, 9), P(-1, -8), P(0, -29)], [P(12, 14), P(12, -6), P(9, -29)], [P(24, 18.4), P(22.6, 0), P(16, -28)]], 6, TUNIC, seed=12, amp=((0, .5), (1, .9)), dark=((0, -.06), (.55, 0), (1, .14)), th=(.24, .46, .74, .93), line=TUNIC[0], side=-1)
    hy = hip[1] + (32 if two else 33) * k                                                                                 # 허리 아래의 옷자락
    if two: rag(p, bl, br, [(bl[0] - 8 + sk[0] * 1.2, hy + 7 + sk[1]), (bl[0] + 7 + sk[0], hy + 14), (bl[0] + 19 + sk[0] * .8, hy + 4), (br[0] + 7 + sk[0] * .5, hy + 6)], RAG, n=6, seed=8, fray=.34, nk=7, side=1)
    else: rag(p, bl, br, [(bl[0] - 7 + sk[0], hy + sk[1]), (bl[0] + 5 + sk[0], hy + 5), (bl[0] + 18 + sk[0] * .8, hy + 4), (br[0] + 7 + sk[0] * .6, hy)], TUNIC, n=6, seed=9, fray=.16, nk=13, side=1)
    cordage(p, [P(-14, -24.6), P(1, -28), P(16.6, -25.6)], 3.8); cordage(p, [P(-14, -28), P(1, -31.6), P(16.4, -29)], 3.8); q = V(*P(7, -30)); cordage(p, [q, q + V(3 + sk[0] * .2, 9), q + V(2 + sk[0] * .5, 19 + sk[1] * .5)], 3); cordage(p, [q, q + V(-3 + sk[0] * .2, 7), q + V(-5 + sk[0] * .5, 14)], 3)
    if cape: rag(p, P(-17, 13), P(-3, 21), [(ct[0] - 9 * cw, y1 - 7), (ct[0] + 1 * cw, y1), (ct[0] + 10 * cw, y1 + 1), (ct[0] + 19 * cw, y1 - 3)], RAG, n=6, seed=14, fray=.16, bow=bow, dark=((0, .02), (.6, 0), (1, .1)), lean=-.36, side=1, inner=['120a0e', '241214', '3a1e1a', '4a281f', '4a281f'])
    hx, hy_, hd = g('head', (0, 0, 0)); hc = V(*P(12, 37)) + V(hx, hy_)
    if not two: rag(p, P(-15, 15), P(25, 13), [P(-13, 27), P(-4, 30), P(12, 28), P(23, 21)], RAG, n=4, seed=5, fray=0, amp=((0, .7), (1, .9)), dark=((0, .14), (1, -.04)), side=-1)
    Q, e = head(p, hc, hd, k * .98, eye=g('eye', 'on'), hot=two, beard=g('beard', (0, 0)), blen=g('blen', 40), mouth=g('mouth', 0.), cap=not two, mane=g('mane', (0, 0)), brow=g('brow', 0.), wave=g('wave', 0.), long=bool(two)); out['eye'] = e
    if g('oar', 1) is not None: out['blade'] = oar(p, O, od, g('up', 84), g('dn', 36), g('wide', 1.))[1]
    if g('frontF'): flesh(p, limb(p, sf, eF, wF, k, side=g('mF', 1), sz=.88)); wraps(p, mix(eF, wF, .5), mix(eF, wF, .94), 5 * k * .88, 4.4 * k * .88)
    fist(p, hF, d, wF, k * .9, line=SKIN[0]) if gF else palm(p, wF, g('pF', -70), k * .9, g('cF', .7), line=SKIN[0])
    hN, wN, eN, gN = hands['N']
    if g('tool') is not None: out['tool'] = scoop(p, hN, g('tool'), k)
    elif not gN: palm(p, wN, g('pN', -80), k, g('cN', .7), line=SKIN[0])
    flesh(p, limb(p, sn, eN, wN, k, side=g('mN', 1)), seam=near(p, sn + V(0, -3 * k), 9 * k)); wraps(p, mix(eN, wN, .5), mix(eN, wN, .96), 5.2 * k, 4.6 * k)
    if g('tool') is not None: fist(p, hN, U(g('tool')), hN - unit(hN - eN) * 5.4 * k, k, line=SKIN[0])
    elif gN: fist(p, hN, d, wN, k, line=SKIN[0])
    if not two:                                                                                                          # 이쪽 어깨의 매듭
        s = sn + up * 7.4 * k + V(2, 0); K = Flesh(p); K.lump(s, 6.4, 4.8, 20, 0, 5); K.cord([s + V(-5, 2), s + V(0, -1), s + V(4, 3)], 1.4, 1.6); p.tuft([s + V(-3, 2), s + V(-9, 8) + sway * .2, s + V(-14, 18) + sway * .5], [(0, 5), (.6, 7.4), (1, 3)], RAG, RAG[0]); p.tuft([s + V(0, 3), s + V(-3, 10) + sway * .2, s + V(-5, 21) + sway * .4], [(0, 4), (.6, 6.4), (1, 2)], RAG, RAG[0]); K.paint(RAG, RAG[0], th=(.2, .42, .68, .9))
    p.rim(); return p, out

# ── 자세 ──
def blend(a, b, k):
    """두 자세의 사이"""
    o = {}
    for q in {**a, **b}:
        x, y = a.get(q, DEF.get(q)), b.get(q, DEF.get(q))
        if x is None or y is None or isinstance(x, (str, bool)) or np.ndim(x) != np.ndim(y): o[q] = (x if k < .5 else y) if q in a and q in b else (a if q in a else b)[q]
        elif np.ndim(x): o[q] = tuple(u + (v - u) * k for u, v in zip(x, y))
        else: o[q] = x + (y - x) * k
    return o
DEF = dict(A=(-17, 0, 0), B=(19, 0, 0), cape=(-28, -13), spread=1., billow=(-4, 0), skirt=(0, 0), beard=(0, 0), mane=(0, 0), brow=0., wave=0., mouth=0., wide=1., up=84, dn=36, sway=(0, 0), tw=0., blen=40, eN=1, eF=1, mN=1, mF=1, kA=-1, kB=-1)
ONE = dict(hip=(-5, -78), C=(6, -108), head=(3, 3, -4), oar=(47, -90, 82), N=(8, -74))
TWO = dict(two=1, k=1.1, hip=(-3, -85), C=(3, -122), head=(0, 0, 0), oar=(51, -98, 82), N=(10, -82))
P = lambda base, **o: {**base, **o}
def breathe(b, n=6, d=1.4, w=2.):
    L = []
    for i in range(n):
        s = np.sin(2 * np.pi * i / n); q = np.sin(2 * np.pi * i / n - .9); h, c, e, N = b['hip'], b['C'], b['head'], b['N']; L.append(P(b, hip=(h[0], h[1] + s * .4), C=(c[0] - s * .3, c[1] + s * d), head=(e[0], e[1] + q * .5, e[2]), N=(N[0] + q * .4, N[1] + s * 1.), sway=(q * w, 0), beard=(q * w * .9, 0), wave=q * .9, mane=(q * w * 1.2, q * 1.4)))
    return L
BENT = P(ONE, oar=None, hip=(-12, -66), C=(12, -87), head=(5, 3, -24), F=(25, -50), pF=-50, cF=.4, cape=(-34, -10), billow=(-7, 0), A=(-20, 0, 0), B=(20, 0, 0))
KNOT = P(ONE, hip=(-4, -79), C=(5, -110), oar=(38, -92, 84), N=0, F=(8, -124), frontF=1, pF=170, cF=.9)
HUGE = P(TWO, oar=(44, -100, 86), N=0)
SEAT = P(TWO, oar=None, hip=(-8, -30), C=(2, -67), A=(24, 0, 0), B=(35, 0, 0), N=(22, -46), F=(38, -46), pN=-40, cN=.5, pF=-50, cF=.5, head=(2, 4, -12), skirt=(4, 16))
def shake(b, n, d=1.2):
    """버티며 떠는 몸"""
    return [P(b, hip=(b['hip'][0] + [0, .8, 0, -.8][i % 4] * d, b['hip'][1]), C=(b['C'][0] + [0, -1, .6, 1][i % 4] * d, b['C'][1] + [0, 1, 0, -.6][i % 4] * d), wave=[0, 1.4, 0, -1.4][i % 4]) for i in range(n)]
def poses1():
    idle = breathe(ONE); th = dict(wide=.28, N=-24, F=12); sw = dict(N=-15, F=9)
    return dict(
        idle=idle, talk=[P(ONE, mouth=m, head=(3, 3 - h, -4 + h * 2), beard=(b, 0), wave=b * .4) for m, h, b in ((.45, 0, 1), (.1, .5, 0), (.6, 1, -1), (.15, .4, 0))],
        # 물 퍼내기: 바가지로 바닥의 물을 떠서 뱃전 밖으로 던진다
        bail=[P(BENT, hip=(-14, -58), C=(16, -73), N=(37, -33), tool=-64, head=(6, 6, -34), F=(28, -45)), P(BENT, hip=(-13, -61), C=(15, -78), N=(44, -40), tool=-14, head=(5, 5, -26), F=(27, -46)), P(BENT, hip=(-10, -67), C=(14, -89), N=(51, -57), tool=12, head=(4, 4, -16), F=(26, -48)), P(BENT, hip=(-7, -73), C=(14, -99), N=(53, -76), tool=42, head=(4, 3, -6), beard=(4, -2)), P(BENT, hip=(-8, -72), C=(14, -96), N=(51, -69), tool=-24, head=(4, 3, -12), beard=(5, -1)), P(BENT, hip=(-11, -65), C=(14, -85), N=(45, -50), tool=-44, head=(5, 4, -22), F=(26, -48))],
        # 망자가 내민 동전을 받고(0~2) 옆으로 비켜 자리를 내준다(3)
        take=[P(ONE, hip=(-5, -77), C=(6, -107), oar=(46, -90, 82), F=12, N=(26, -64), pN=-14, cN=.35, head=(3, 3, -8)), P(ONE, hip=(-4, -75), C=(11, -104), oar=(36, -92, 88), F=8, N=(47, -61), pN=6, cN=.12, eN=1, head=(5, 4, -14), beard=(-2, 0)), P(ONE, hip=(-4, -75), C=(11, -104), oar=(36, -92, 88), F=8, N=(45, -62), pN=4, cN=.95, eN=1, head=(5, 4, -15), beard=(-1, 0)), P(ONE, hip=(-9, -78), C=(0, -109), oar=(43, -91, 83), F=12, N=(10, -68), pN=-60, cN=.9, A=(-21, 0, 0), B=(14, 0, 0), head=(2, 3, -4), cape=(-31, -14), beard=(2, 0))],
        halt=[P(BENT, hip=(-12, -65), C=(13, -85), N=(43, -49), tool=-24, head=(2, 2, 2), F=(26, -48)), P(BENT, hip=(-12, -65), C=(13, -85.6), N=(43, -49), tool=-24, head=(2, 2, 2), F=(26, -48), mouth=.4, beard=(1, 0))],
        rise=[P(BENT, tool=None, hip=(-12, -64), C=(14, -83), N=(39, -44), pN=-40, cN=.9, head=(4, 4, -16), F=(26, -47)), P(ONE, hip=(-9, -70), C=(10, -97), oar=(46, -72, 50), N=-5, F=12, head=(4, 3, -10)), P(ONE, hip=(-6, -76), C=(7, -105), oar=(46, -84, 70), N=(12, -72))],
        # 노 끝을 앞으로 내리꽂아 사슬에 건다
        pin=[P(ONE, hip=(-4, -80), C=(2, -112), oar=(32, -106, 98), N=13, F=-9, head=(3, 3, -8)), P(ONE, hip=(0, -70), C=(18, -99), oar=(48, -78, 116), N=14, F=-9, head=(5, 5, -16), A=(-28, 0, 0), B=(22, 0, 0), beard=(-6, 0), cape=(-32, -16)), P(ONE, hip=(-2, -72), C=(15, -101), oar=(46, -79, 116), N=14, F=-9, head=(5, 4, -10), A=(-28, 0, 0), B=(22, 0, 0)), P(ONE, hip=(-2, -72), C=(15, -101.6), oar=(46, -79, 116), N=14, F=-9, head=(5, 4, -8), A=(-28, 0, 0), B=(22, 0, 0), mouth=.4, beard=(1, 0))],
        # 크게 휘두르기
        sweep=[P(ONE, **sw, hip=(-8, -76), C=(0, -108), oar=(12, -110, 140), head=(3, 3, -4)), P(ONE, **sw, hip=(-14, -72), C=(-9, -104), oar=(0, -108, 164), head=(5, 4, -10), A=(-26, 0, 0), B=(18, 0, 6), brow=1.), P(ONE, **sw, hip=(-4, -74), C=(8, -106), oar=(30, -116, 66), head=(5, 3, -8), A=(-28, 0, -8), B=(22, 0, 0), beard=(-6, -2), cape=(-36, -18), billow=(-10, -4)), P(ONE, **sw, hip=(5, -67), C=(24, -95), oar=(54, -86, -8), head=(6, 5, -14), A=(-34, 0, -12), B=(28, 0, 0), beard=(-10, -2), cape=(-40, -24), billow=(-14, -6)), P(ONE, **sw, hip=(6, -65), C=(27, -91), oar=(48, -70, -40), head=(6, 5, -16), A=(-34, 0, -12), B=(28, 0, 0), beard=(-6, 0), cape=(-34, -18), billow=(-8, -2)), P(ONE, **sw, hip=(0, -72), C=(16, -100), oar=(44, -82, 10), head=(5, 4, -10), A=(-24, 0, 0), B=(22, 0, 0))],
        push=[P(ONE, hip=(-6, -77), C=(4, -108), oar=(34, -92, 30), N=-26, F=12, head=(3, 3, -6)), P(ONE, hip=(-14, -74), C=(-6, -105), oar=(26, -86, -14), N=-26, F=14, head=(3, 4, -12), A=(-26, 0, 0), B=(18, 0, 0)), P(ONE, hip=(-19, -70), C=(-14, -102), oar=(20, -84, -17), N=-26, F=14, head=(4, 5, -14), A=(-30, 0, 0), B=(16, 0, 4), brow=1.), P(ONE, hip=(0, -68), C=(18, -97), oar=(52, -80, -16), N=-26, F=14, head=(5, 5, -14), A=(-34, 0, 0), B=(20, 0, 0), beard=(-8, -2), cape=(-34, -16), billow=(-9, -2)), P(ONE, hip=(10, -62), C=(34, -88), oar=(72, -73, -15), N=-26, F=12, head=(6, 5, -10), A=(-40, 0, -14), B=(28, 0, 0), beard=(-12, -4), cape=(-40, -22), billow=(-13, -5)), P(ONE, hip=(2, -70), C=(18, -99), oar=(50, -82, 8), N=-26, F=12, head=(5, 4, -8), A=(-28, 0, 0), B=(22, 0, 0), cape=(-32, -14))],
        # 날을 세워 곧게 찌른다
        thrust=[P(ONE, hip=(-4, -80), C=(2, -112), oar=(32, -102, 88), wide=.28, N=-20, F=8, head=(3, 3, 0)), P(ONE, **th, hip=(-13, -75), C=(-8, -106), oar=(8, -98, 5), head=(4, 4, -4), A=(-26, 0, 0), B=(18, 0, 0)), P(ONE, **th, hip=(-19, -70), C=(-16, -102), oar=(-3, -96, 2), head=(5, 5, -6), A=(-30, 0, 0), B=(17, 0, 6), brow=1.), P(ONE, **th, hip=(12, -63), C=(34, -91), oar=(66, -88, -1), head=(7, 5, -8), A=(-40, 0, -14), B=(30, 0, 0), beard=(-14, -4), cape=(-42, -28), billow=(-16, -8)), P(ONE, **th, hip=(16, -60), C=(40, -86), oar=(74, -84, -2), head=(7, 5, -6), A=(-42, 0, -18), B=(34, 0, 0), beard=(-9, -1), cape=(-38, -20), billow=(-10, -3)), P(ONE, **th, hip=(8, -66), C=(28, -92), oar=(56, -84, -6), head=(6, 5, -10), A=(-36, 0, -10), B=(28, 0, 0)), P(ONE, **th, hip=(0, -71), C=(16, -99), oar=(40, -84, -10), head=(5, 4, -10), A=(-26, 0, 0), B=(24, 0, 0)), P(ONE, hip=(-4, -76), C=(8, -105), oar=(38, -90, 34), wide=.6, N=-24, F=10, head=(4, 3, -8), A=(-20, 0, 0), B=(20, 0, 0))],
        # 노 끝으로 홋줄을 걸어 들어 올린다
        lift=[P(ONE, hip=(-4, -73), C=(14, -100), oar=(38, -86, -40), wide=.5, N=-24, F=8, head=(5, 4, -18)), P(ONE, hip=(-2, -67), C=(20, -92), oar=(44, -74, -50), wide=.5, N=-24, F=8, head=(6, 5, -26), A=(-22, 0, 0), B=(24, 0, 0)), P(ONE, hip=(-9, -72), C=(6, -101), oar=(38, -88, -6), wide=.5, N=-24, F=8, head=(4, 4, -8), A=(-26, 0, 0), B=(20, 0, 0), brow=1.), P(ONE, hip=(-10, -77), C=(-4, -109), oar=(30, -104, 36), wide=.5, N=-24, F=9, head=(3, 3, 6), A=(-24, 0, 0), B=(18, 0, 0), beard=(4, 1)), P(ONE, hip=(-10, -76), C=(-5, -108), oar=(30, -106, 42), wide=.5, N=-24, F=9, head=(3, 3, 8), A=(-24, 0, 0), B=(18, 0, 0))],
        # 뱃등을 불어 끈다
        blow=[P(ONE, C=(8, -108), head=(6, 2, 4)), P(ONE, hip=(-6, -79), C=(-1, -112), head=(1, 0, 14), mouth=.8, beard=(-2, 1)), P(ONE, hip=(-2, -77), C=(13, -106), head=(12, 3, 2), mouth=.35, beard=(9, -5), wave=1), P(ONE, hip=(-2, -77), C=(14, -105.6), head=(12, 3, 1), mouth=.3, beard=(12, -6), wave=-1)],
        # 매듭을 풀어 겉천을 벗어 던진다. 벗고 나면 굽었던 허리가 펴지며 몸이 조금 커진다
        strip=[KNOT, P(KNOT, C=(7, -109), F=(30, -134), pF=120, head=(3, 2, 4), cape=(-20, -26), billow=(2, -4)), P(KNOT, two=1, k=1., hip=(-4, -80), C=(8, -110), oar=(40, -92, 84), F=(62, -132), pF=40, cF=.3, head=(4, 3, 0), mane=(-6, 6)), P(HUGE, k=1.03, hip=(-4, -80), C=(8, -110), oar=(42, -94, 85), F=(50, -88), pF=-30, cF=.5, head=(5, 6, -20), mane=(4, 16), eye='shut'), P(HUGE, k=1.07, hip=(-3, -83), C=(5, -117), F=(54, -96), pF=-20, cF=.6, head=(3, 3, -8), mane=(0, 6), eye='half'), P(HUGE, k=1.1, hip=(-2, -86), C=(-1, -124), F=(56, -112), pF=10, cF=.2, sF=1., head=(0, 0, 14), mouth=.9, beard=(4, 2), mane=(-6, -8), wave=1), P(HUGE, k=1.1, hip=(-2, -86), C=(1, -123), F=(54, -104), pF=-10, cF=.5, head=(0, 0, 6), mouth=.3, mane=(-4, -4), wave=-1)],
        hurt=[P(ONE, hip=(-8, -77), C=(-5, -109), oar=(40, -92, 88), head=(-1, 2, 14), eye='half', beard=(7, 0), N=(12, -88), cape=(-24, -14)), P(ONE, hip=(-7, -77), C=(0, -108), oar=(43, -91, 85), head=(1, 3, 6), eye='half', beard=(3, 0))],
        turn=[P(ONE, hip=(0, -78), C=(4, -109), oar=(20, -96, 88), N=-22, F=4, A=(-9, 0, 0), B=(10, 0, 0), cape=(-20, -16), spread=.8, billow=(-8, -2), head=(2, 3, -6)), P(ONE, hip=(-2, -78), C=(5, -108), oar=(36, -92, 85), N=(12, -80), A=(-13, 0, 0), B=(14, 0, 0), cape=(-32, -18), spread=1.1, billow=(-10, -3))])
def poses2():
    big = dict(up=46, dn=74); sw = dict(N=-16, F=10); th = dict(wide=.28, N=-26, F=12)
    top = dict(up=62, dn=58, N=-9, F=9)
    return dict(
        idle=breathe(TWO, w=3.),
        # 서서 노 젓기
        row=[P(TWO, **big, hip=(0, -82), C=(16, -115), oar=(36, -94, -48), N=-20, F=6, head=(2, 2, -10), A=(-22, 0, 0), B=(22, 0, 0)), P(TWO, **big, hip=(-3, -83), C=(8, -118), oar=(28, -95, -64), N=-20, F=6, head=(1, 1, -6), A=(-22, 0, 0), B=(22, 0, 0)), P(TWO, **big, hip=(-8, -83), C=(-4, -119), oar=(16, -96, -84), N=-20, F=6, head=(1, 1, -4), A=(-24, 0, 0), B=(20, 0, 0), beard=(5, 0), mane=(6, 2)), P(TWO, **big, hip=(-12, -82), C=(-12, -118), oar=(8, -97, -100), N=-20, F=6, head=(1, 2, -4), A=(-24, 0, 0), B=(20, 0, 4), beard=(7, 0), mane=(8, 2)), P(TWO, **big, hip=(-8, -84), C=(-4, -120), oar=(18, -106, -78), N=-20, F=6, head=(1, 1, -4), A=(-24, 0, 0), B=(20, 0, 0), beard=(-2, 0), mane=(-4, 0)), P(TWO, **big, hip=(-3, -83), C=(8, -118), oar=(32, -104, -54), N=-20, F=6, head=(1, 1, -6), A=(-22, 0, 0), B=(22, 0, 0), beard=(-5, 0), mane=(-8, -2))],
        # 노를 물속에 감춘다
        dip=[P(TWO, up=60, dn=60, hip=(-3, -86), C=(2, -123), oar=(36, -122, -82), N=-14, F=8, head=(1, 1, -8)), P(TWO, up=78, dn=42, hip=(-4, -72), C=(20, -102), oar=(46, -74, -86), N=-14, F=8, head=(4, 4, -20), A=(-24, 0, 0), B=(24, 0, 0), beard=(-3, 0)), P(TWO, up=60, dn=60, hip=(-6, -60), C=(24, -84), oar=(50, -46, -88), N=-12, F=10, head=(4, 0, -4), A=(-28, 0, 0), B=(26, 0, 0), eye='on'), P(TWO, up=60, dn=60, hip=(-6, -60), C=(24, -83), oar=(51, -44, -88), N=-12, F=10, head=(4, 0, -2), A=(-28, 0, 0), B=(26, 0, 0), wave=1)],
        burst=[P(TWO, up=60, dn=60, hip=(-6, -76), C=(8, -108), oar=(42, -84, -72), N=-18, F=8, head=(2, 2, -4), A=(-26, 0, 0), B=(24, 0, 0), beard=(0, 4), brow=1.), P(TWO, up=60, dn=60, hip=(-6, -84), C=(-3, -120), oar=(34, -116, -24), N=-18, F=8, head=(0, 0, 6), A=(-24, 0, 0), B=(22, 0, 0), beard=(3, 6), mane=(4, 8)), P(TWO, up=60, dn=60, hip=(-6, -87), C=(-8, -123), oar=(26, -138, 32), N=-18, F=8, head=(-1, 0, 16), A=(-22, 0, 0), B=(20, 0, 0), beard=(2, 4), mane=(2, 4), mouth=.5)],
        # 갑판을 가로지르는 걸음
        stride=[P(TWO, **sw, hip=(-2, -84), C=(10, -119), oar=(14, -122, 150), head=(2, 2, -8), A=(-34, -5, -34), B=(24, -4, 14), mane=(-8, 0), beard=(-6, 0)), P(TWO, **sw, hip=(0, -87), C=(12, -122), oar=(14, -125, 152), head=(2, 2, -8), A=(-20, -20, -30), B=(4, 0, 0), mane=(-10, -4), beard=(-7, -2)), P(TWO, **sw, hip=(-2, -84), C=(10, -119), oar=(14, -122, 150), head=(2, 2, -8), A=(26, -4, 14), B=(-32, -5, -34), mane=(-8, 0), beard=(-6, 0)), P(TWO, **sw, hip=(0, -87), C=(12, -122), oar=(14, -125, 152), head=(2, 2, -8), A=(6, 0, 0), B=(-18, -20, -30), mane=(-10, -4), beard=(-7, -2))],
        swing=[P(TWO, **sw, hip=(-12, -80), C=(-6, -117), oar=(2, -121, 160), head=(3, 2, -8), A=(-30, 0, 0), B=(20, 0, 6), brow=1.), P(TWO, **sw, hip=(-2, -82), C=(12, -118), oar=(34, -130, 62), head=(3, 2, -8), A=(-32, 0, -10), B=(24, 0, 0), beard=(-7, -2), mane=(-8, -4)), P(TWO, **sw, hip=(8, -74), C=(28, -106), oar=(58, -97, -4), head=(5, 3, -12), A=(-38, 0, -14), B=(32, 0, 0), beard=(-12, -2), mane=(-12, -8)), P(TWO, **sw, hip=(9, -72), C=(31, -102), oar=(54, -80, -38), head=(5, 4, -16), A=(-38, 0, -14), B=(32, 0, 0), beard=(-6, 0), mane=(-6, -2)), P(TWO, **sw, hip=(0, -80), C=(16, -113), oar=(48, -92, 14), head=(3, 2, -10), A=(-26, 0, 0), B=(24, 0, 0))],
        # 노가 기둥에 걸렸다
        stuck=[P(TWO, **sw, hip=(4, -76), C=(24, -108), oar=(56, -99, 2), head=(5, 3, -10), A=(-36, 0, -10), B=(30, 0, 0), eye='on'), P(TWO, **sw, hip=(-10, -73), C=(4, -106), oar=(46, -98, 4), head=(3, 4, -8), A=(-36, 0, 0), B=(28, 0, 8), beard=(6, 0), mane=(8, 2), brow=1., eye='half'), P(TWO, **sw, hip=(-13, -71), C=(-1, -104), oar=(42, -97, 5), head=(3, 5, -6), A=(-38, 0, 0), B=(28, 0, 10), beard=(4, 1), mane=(5, 3), brow=1.4, eye='half', mouth=.3)],
        thrust=[P(TWO, hip=(-3, -87), C=(0, -124), oar=(36, -112, 88), wide=.28, N=-22, F=8, head=(0, 0, 2)), P(TWO, **th, hip=(-14, -81), C=(-10, -117), oar=(8, -108, 4), head=(3, 2, -4), A=(-28, 0, 0), B=(20, 0, 0)), P(TWO, **th, hip=(-21, -76), C=(-19, -112), oar=(-4, -105, 2), head=(4, 3, -6), A=(-33, 0, 0), B=(18, 0, 6), brow=1.), P(TWO, **th, hip=(13, -69), C=(37, -100), oar=(72, -97, -1), head=(6, 3, -6), A=(-44, 0, -14), B=(33, 0, 0), beard=(-15, -4), mane=(-14, -8)), P(TWO, **th, hip=(17, -66), C=(43, -95), oar=(80, -93, -2), head=(6, 3, -4), A=(-46, 0, -18), B=(37, 0, 0), beard=(-9, -1), mane=(-6, -3)), P(TWO, **th, hip=(8, -73), C=(30, -103), oar=(60, -94, -6), head=(5, 3, -8), A=(-38, 0, -10), B=(30, 0, 0)), P(TWO, **th, hip=(0, -78), C=(17, -110), oar=(42, -94, -10), head=(4, 3, -10), A=(-28, 0, 0), B=(26, 0, 0)), P(TWO, hip=(-3, -82), C=(9, -116), oar=(42, -98, 32), wide=.6, N=-26, F=10, head=(2, 2, -8), A=(-22, 0, 0), B=(22, 0, 0))],
        # 두 손으로 머리 위까지 들어 올려 수면을 내리친다
        heave=[P(TWO, hip=(-5, -83), C=(6, -118), oar=(36, -108, 52), up=70, dn=50, N=-16, F=8, head=(2, 2, -10)), P(TWO, up=58, dn=62, N=8, F=-9, hip=(-3, -86), C=(2, -123), oar=(28, -154, 112), head=(0, 1, 4), beard=(2, 1), frontF=0), P(TWO, up=46, dn=74, N=10, F=-9, hip=(-3, -89), C=(-1, -127), oar=(12, -187, 146), head=(1, 1, 10), beard=(3, 2), mane=(3, 6), A=(-20, 0, 0), B=(20, 0, 0)), P(TWO, up=46, dn=74, N=10, F=-9, hip=(-6, -88), C=(-6, -126), oar=(5, -186, 158), head=(0, 1, 16), beard=(5, 2), mane=(5, 8), A=(-24, 0, 0), B=(20, 0, 0), mouth=.9, brow=1.)],
        smash=[P(TWO, **top, hip=(-1, -82), C=(12, -118), oar=(42, -150, 62), head=(3, 2, -6), A=(-26, 0, -6), B=(24, 0, 0), beard=(-6, 6), mane=(-8, -12)), P(TWO, **top, hip=(5, -72), C=(28, -102), oar=(62, -94, -24), head=(5, 4, -18), A=(-32, 0, -10), B=(30, 0, 0), beard=(-10, 6), mane=(-12, -16)), P(TWO, **top, hip=(5, -65), C=(32, -91), oar=(58, -70, -46), head=(5, 5, -24), A=(-32, 0, -10), B=(30, 0, 0), beard=(-3, -4), mane=(-6, -10)), P(TWO, **top, hip=(4, -66), C=(30, -93), oar=(57, -71, -46), head=(4, 4, -16), A=(-32, 0, -10), B=(30, 0, 0), beard=(0, 0), mane=(0, 0), wave=1)],
        # 노를 교각에 가로질러 짚고 버틴다
        brace=shake(P(TWO, hip=(-8, -72), C=(12, -102), oar=(48, -98, 12), up=78, dn=42, N=-22, F=10, head=(4, 5, -14), A=(-38, 0, -4), B=(28, 0, 6), brow=1.4, eye='half', mouth=.3, beard=(-3, 0)), 4),
        hurt=[P(TWO, hip=(-8, -84), C=(-8, -121), oar=(43, -100, 88), head=(-2, 0, 16), eye='half', beard=(8, 0), mane=(8, 4), N=(14, -96)), P(TWO, hip=(-6, -84), C=(-2, -121), oar=(47, -99, 85), head=(0, 1, 6), eye='half', beard=(4, 0), mane=(4, 2))],
        turn=[P(TWO, hip=(0, -86), C=(3, -123), oar=(20, -104, 88), N=-24, F=4, A=(-9, 0, 0), B=(11, 0, 0), head=(0, 0, -4), mane=(10, 0), beard=(-6, 0)), P(TWO, hip=(-2, -85), C=(3, -122), oar=(40, -100, 85), N=(14, -88), A=(-13, 0, 0), B=(15, 0, 0), mane=(-10, -4), beard=(-4, 0))],
        fall=[P(TWO, hip=(-10, -80), C=(-12, -116), oar=(38, -98, 96), head=(-3, 1, 22), eye='half', mouth=.7, N=(10, -106), beard=(8, 2), mane=(10, 6)), P(TWO, hip=(-6, -62), C=(6, -95), oar=(42, -80, 84), up=74, dn=46, head=(4, 6, -18), eye='half', A=(-30, 0, -20), B=(22, 0, 0), N=-4, F=8, beard=(-2, 0)), P(TWO, hip=(-8, -47), C=(10, -79), oar=(42, -64, 78), up=60, dn=60, head=(6, 8, -30), eye='shut', A=(-46, 0, -70), B=(24, 0, 0), N=-2, F=10, beard=(-2, -2), mane=(6, 14), skirt=(-4, 8))],
        sit=[P(SEAT), P(SEAT, C=(2, -66), beard=(0, 1), wave=.6), P(SEAT, C=(2, -67.4), beard=(1, 0), wave=-.4)], say=[P(SEAT, head=(3, 3, -4), mouth=.5, beard=(1, 0)), P(SEAT, head=(3, 3.6, -7), mouth=.12), P(SEAT, head=(3, 2.6, -2), mouth=.6, beard=(-1, 0))])
POSES = {**poses1(), **{'2' + q: v for q, v in poses2().items()}}
def _draw(o): p, q = fig(o); return p.a, {k: (float(q[k][0]), float(q[k][1])) for k in ('eye', 'blade', 'tool') if k in q}
class charon: W, H, OX, OY = W, H, OX, OY; draw = staticmethod(_draw); anims = staticmethod(poses1)
class charon2: W, H, OX, OY = W, H, OX, OY; draw = staticmethod(_draw); anims = staticmethod(poses2)
