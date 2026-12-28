"""3스테이지의 몹: 전령 까마귀 · 심벌즈 악사 · 현악 인형. 아폴론과 같은 그림체(검은 그늘 · 평평한 색면 · 한 칸 외곽선)로 찍는다.
좌표는 발 중앙이 (0, 0), 위가 음수, 오른쪽을 본다. 까마귀의 날개는 src/apollo/ref2.png 의 날개 도트에 색만 새로 입혔다."""
from functools import lru_cache
import numpy as np
from apollo import Part, Sheet, V, D, hx, cut, grow, ik, inside, limb, rim, seg, solid, two, yx
def layer(s, K, *parts, line=True):
    """색면 묶음 하나. parts = (색, 꼭짓점...) 의 첫 면이 바탕이고 나머지는 그 안에만 칠한다. 둘레에 한 칸 외곽선을 두른다"""
    a = s.new(); m = s.poly(a, parts[0][0], *parts[0][1:])
    for c, *q in parts[1:]: b = inside(s.gx, s.gy, q) & m; a[b] = (*hx(c), 255)
    if line: rim(a, K)
    s.over(a); return m
def strokes(s, c, *lines, on=None):
    a = s.new(); [s.line(a, c, *q, on=on) for q in lines]; s.over(a)
def disc(s, a, c, x, y, r, ry=None): m = ((s.gx - x) / r) ** 2 + ((s.gy - y) / (ry or r)) ** 2 <= 1; a[m] = (*hx(c), 255); return m
class Mob:
    @classmethod
    def sheet(k): return Sheet(k.W, k.H, k.OX, k.OY, (0, 0))

# ───────── 전령 까마귀 ─────────
CK = '0b0a12'; INDIGO = dict(zip('0e080d 2a0e0c 2f1c34 38233d 3f161c 50190d 5f2223 7d3327 9b442a a4550d b85b29 ca721c df8c1e e47e0a eda328 f3b011 f9c31e fad847 fbea74 fcf396 fdfac2'.split(), '0b0a12 100e1a 15131f 15131f 191728 1f1c31 262340 322e50 423d66 4a4570 4a4570 565080 625c8f 625c8f 6f699f 7a74aa 7a74aa 8883b6 9a95c6 aeaad4 c9c6e8'.split()))
GILD = {**INDIGO, **dict(zip('3f161c 50190d 5f2223 7d3327 9b442a a4550d b85b29 ca721c df8c1e e47e0a eda328 f3b011 f9c31e fad847 fbea74 fcf396 fdfac2'.split(), '4a230c 5c2c0c 7a3d10 a4550d ca721c ca721c df8c1e eda328 f3b011 f3b011 f9c31e fad847 fad847 fbea74 fbea74 fcf396 fdfac2'.split()))}
def dye(a, table): o = a.copy(); c = a[..., :3].astype(int); k = c[..., 0] << 16 | c[..., 1] << 8 | c[..., 2]; [o.__setitem__((k == int(p, 16)) & (a[..., 3] > 0), (*hx(q), 255)) for p, q in table.items()]; return o
ROOT = (65., 44.)
@lru_cache(None)
def quills(kind, half=0):
    """날개 한 장. kind: dark = 겉깃, gold = 안쪽 금빛 깃이 드러난 쪽, far = 뒤쪽 날개. half = 접어 넘긴 날개(위의 깃 네 장만)"""
    a = cut(two()['wingN'], two()['wingN'][..., 3] > 0); y, x = yx(a); a[x > 74] = 0; d = np.hypot(x - ROOT[0], y - ROOT[1]); k = dye(a, INDIGO)
    if kind == 'gold': g = dye(a, GILD); m = (d < 47) | (d > 58); k[m] = g[m]; k = np.where((d < 15)[..., None], dye(a, INDIGO), k)
    if kind == 'far': k = dye(a, {p: INDIGO[q] for p, q in zip(list(INDIGO)[4:], list(INDIGO)[2:])}); g = dye(a, GILD); m = (d > 24) & (d < 44); k[m] = g[m]
    if half: k[y > ROOT[1] + 2 + (ROOT[0] - x) * (.42 if half == 1 else .05)] = 0
    return Part(solid(k.astype(np.uint8)), ROOT)
def wing(s, at, deg, kind='dark', half=0, flip=False, amp=0.):
    """날개를 어깨 at 에 달아 deg 만큼 돌려 찍는다. flip = 반대쪽 날개"""
    p = quills(kind, half); t = np.radians(-deg); X, Y = s.gx - at[0], s.gy - at[1]
    if flip: X = -X
    s.over(p.at(X * np.cos(t) + Y * np.sin(t), -X * np.sin(t) + Y * np.cos(t)))
C0, C1, C2, C3, C4 = '15131f', '1f1c31', '322e50', '565080', '9a95c6'
def crowhead(s, at, open_=0, look=1, eye='f9c31e'):
    """머리와 부리. look = -1 이면 뒤를 돌아본다"""
    x, y = at; P = lambda *q: tuple((x + look * a, y + b) for a, b in q)
    if open_: layer(s, CK, ('2a2636', *P((5, 1), (14, 3.4), (18, 7), (11, 5.6), (4, 5))), ('8a2f38', *P((4, .6), (12, 2.6), (14, 4), (5, 3))))
    layer(s, CK, ('2f2b3d', *P((4, -5.5), (10, -5.4), (15, -3), (19.6, 1.6), (13, 1.2), (4, 1.6))), ('6b6484', *P((3, -6), (10, -6), (15, -3.4), (18, -.6), (11, -2.6), (4, -3))), ('16131d', *P((4, .2), (12, .2), (18, 2), (4, 2))))
    layer(s, CK, (C1, *P((-7.6, -2), (-6, -6.8), (-1.6, -9.4), (3.4, -8.6), (6.6, -5), (6.4, -.6), (3, 3), (4, 6.4), (-1, 8.6), (-6.4, 7), (-8.4, 2.6))), (C2, *P((-8, -2), (-6, -7), (-1.6, -9.8), (4, -9), (5, -6.4), (-1, -6.2), (-4.6, -1))), (C3, *P((-5.6, -6.2), (-1.6, -9.8), (3, -9), (-1, -7.8))), (C0, *P((-2, 4), (3, 1.4), (5, 6), (0, 9))))
    a = s.new(); X, Y = int(np.floor(x + look * 2)), int(np.floor(y - 3)); [s.line(a, CK, (X + i, Y + j), (X + i, Y + j)) for i in range(-1, 3) for j in range(-1, 3)]; [s.line(a, eye, (X + i, Y + j), (X + i, Y + j)) for i in (0, 1) for j in (0, 1)]; s.line(a, 'fdfac2', (X + (1 if look > 0 else 0), Y), (X + (1 if look > 0 else 0), Y)); s.over(a)
def crowlegs(s, x=0, y=0, w=3.6):
    for d in (w, -w): a = s.new(); s.line(a, '3a3348', (x + d, y - 8), (x + d + .6, y - 1)); s.line(a, '3a3348', (x + d - 2, y - 1), (x + d + 4, y - 1)); s.over(rim(a, CK)); strokes(s, '6b6484', ((x + d, y - 8), (x + d, y - 5)))
def crowbody(s, dy=0, fold=1):
    """앉아 있는 몸통: 꼬리, 가슴, 접은 날개"""
    P = lambda *q: tuple((a, b + dy) for a, b in q)
    layer(s, CK, (C0, *P((-12, -15), (-30, -5), (-38, 1.4), (-34, 3), (-26, .6), (-10, -6))), (C1, *P((-12, -16), (-30, -6), (-39, 1), (-33, 0), (-14, -9))), (C2, *P((-14, -14.6), (-30, -5.6), (-38, .8), (-29, -3.4))))
    layer(s, CK, (C1, *P((10, -31), (3, -31), (-5, -26), (-14, -17), (-17, -10), (-11, -6), (-1, -5), (7, -9), (12.6, -17), (13.6, -25))), (C0, *P((-17, -9), (0, -9), (8, -14), (12, -24), (15, -24), (12, -14), (6, -7), (-4, -4), (-14, -5))), (C2, *P((4, -31), (-5, -26), (-10, -21), (-2, -23), (6, -27))))
    for i in range(3): strokes(s, C2, *[((8.5 - i * 1.6 - j * 3, -20 + i * 4 + j), (9.8 - i * 1.6 - j * 3, -18 + i * 4 + j)) for j in range(2)])
    if fold:
        layer(s, CK, (C1, *P((3, -27), (-3, -27.4), (-12, -19), (-24, -8), (-31, -1.6), (-24, -2.4), (-14, -6), (-3, -10), (4, -17))), (C2, *P((2, -27.6), (-3, -28), (-12, -20), (-16, -15), (-6, -17), (2, -22))), (C0, *P((-10, -9), (-22, -4), (-31, -1), (-22, -6), (-12, -12))))
        strokes(s, C3, P((0, -27), (-3, -26.6), (-12, -18.6), (-19, -12)), P((-6, -15), (-14, -10))); strokes(s, CK, P((3, -19), (-6, -14), (-16, -8.6), (-23, -5)), P((-1, -13), (-10, -8.6), (-18, -5))); strokes(s, 'ca721c', P((-9, -11.6), (-14, -9)), P((-15, -7.6), (-20, -5))); strokes(s, 'f3b011', P((-11, -10.6), (-13, -9.6)))
@lru_cache(None)
def flier():
    """날 때의 몸통: 다리를 접고 곧게 뻗었다. 축은 어깨"""
    s = Sheet(110, 60, 60, 30, (0, 0)); layer(s, CK, (C0, (-14, -3), (-32, -6), (-44, -9), (-46, -4), (-44, 2), (-32, 4), (-14, 6)), (C1, (-14, -3), (-32, -6), (-44, -9), (-45, -4), (-30, -1), (-14, 0)), (C2, (-16, -3), (-32, -5.6), (-43, -8.4), (-34, -3.4)))
    for y0, y1 in ((-1, -3), (2, .6)): strokes(s, CK, ((-22, y0), (-44, y1)))
    layer(s, CK, (C1, (16, -7), (6, -9), (-6, -8), (-17, -4), (-20, 1), (-12, 6), (2, 9), (12, 7), (18, 2)), (C0, (-18, 3), (0, 4), (12, 2), (18, -1), (18, 4), (10, 9), (-4, 9)), (C2, (14, -7.6), (6, -9.6), (-6, -8.4), (-15, -5), (-4, -5.4), (8, -5)))
    strokes(s, C3, ((10, -7.6), (6, -8.4), (-5, -7.6), (-12, -5.4))); crowhead(s, (20, -4)); return Part(s.a, (60, 30))
def flying(s, at, deg, near, far, kn='dark', kf='far', half=0, claws=0):
    """near, far = 날개의 각도"""
    f, d = D(deg); at = V(*at); wing(s, tuple(at + f * 3 - d * 5), far, kf, half, flip=near is None); s.over(s.turn(flier(), tuple(at), deg))
    if claws: a = s.new(); [s.line(a, '6b6484', tuple(at + f * x + d * 7), tuple(at + f * (x + 5) + d * 13), tuple(at + f * (x + 9) + d * 12)) for x in (0, 6)]; s.over(rim(a, CK))
    if near is not None: wing(s, tuple(at - d * 4), near, kn, half)
class crow(Mob):
    W, H, OX, OY = 190, 190, 95, 130
    @classmethod
    def draw(k, o):
        s = k.sheet(); q = dict(o); w = q.pop('do'); g = q.get
        if w == 'perch': b = g('b', 0); crowlegs(s); crowbody(s, b); crowhead(s, (11 + g('hx', 0), -33 + b + g('hy', 0)), g('open', 0), g('look', 1))
        elif w == 'spread': i = g('i', 0); y = [0, -2, -3][i]; a = [30, 6, -8][i]; wing(s, (5, -24 + y), a, 'gold', flip=True); wing(s, (-6, -24 + y), a, 'gold'); crowlegs(s); crowbody(s, y, 0); crowhead(s, (9, -35 + y), 1 if i else 0, eye='fdfac2' if i else 'f9c31e')
        elif w == 'dive': i = g('i', 0); flying(s, (0, -22), -36, -52 - i * 5, -40 - i * 5, 'dark', 'gold', 1)
        elif w == 'fly': i = g('i', 0); n = (-64, -30, 14, 48, 30, -20)[i]; f = (-84, -52, -10, 30, 12, -44)[i]; flying(s, (0, -24 + (0, 1, 3, 2, -1, -2)[i]), 4, n, f, 'dark', 'gold')
        elif w == 'land': i = g('i', 0); wing(s, (4, -24), [-40, -14][i], 'gold'); crowlegs(s); crowbody(s, 0, 0); crowhead(s, (12, -31), 1); wing(s, (-3, -23), [-24, 6][i], 'dark')
        elif w == 'tired': i = g('i', 0); crowlegs(s); wing(s, (3, -22), 20 + i, 'far', 1); crowbody(s, 3 + i, 0); crowhead(s, (13, -25 + i), 1); wing(s, (-3, -20 + i), 7 + i * 2, 'dark', 1)
        elif w == 'hurt': wing(s, (4, -26), -10, 'gold', flip=True); crowbody(s, -3, 0); crowhead(s, (4, -36), 1, eye='ffffff'); wing(s, (-6, -24), 18, 'dark')
        return s.a, {}
    @staticmethod
    def anims():
        p = lambda **k: dict(do='perch', **k); d = lambda w, n: [dict(do=w, i=i) for i in range(n)]
        return dict(perch=[p(), p(b=1), p(), p(look=-1, hx=-4)], look=[p(hy=-1), p(hy=-2)], back=[p(look=-1, hx=-4), p(look=-1, hx=-4, b=1)], caw=[p(hx=1, open=1), p(hx=2, b=1, open=1)], spread=d('spread', 3), dive=d('dive', 2), fly=d('fly', 6), land=d('land', 2), tired=d('tired', 2), hurt=[dict(do='hurt')])

# ───────── 심벌즈 악사 ─────────
K, M, H_, WHITE, GREY = '1d0f1f', '473159', '7c6fa5', 'fbeee5', 'b0a09f'
Z0, Z1, Z2, Z3, Z4, Z5 = '4a2c22', '764e36', 'a16833', 'cb914e', 'eabc58', 'fdf0c8'
def plate(s, c, rx, ry, ang=0, far=False):
    """심벌즈 한 장. 둥글게 깎은 결을 따라 빛이 부채꼴로 선다. rx 가 작을수록 옆에서 본 모습"""
    t = np.radians(ang); X, Y = s.gx - c[0], s.gy - c[1]; u, v = (X * np.cos(t) + Y * np.sin(t)) / rx, (-X * np.sin(t) + Y * np.cos(t)) / ry; r = np.hypot(u, v); w = np.degrees(np.arctan2(v, u)); a = s.new(); on = r <= 1
    P = (Z1, Z2, Z2, Z3, Z4) if far else (Z2, Z3, Z4, Z5, Z5); f = lambda m, k: a.__setitem__(m & on, (*hx(k), 255)); gap = lambda q: np.abs((w - q + 180) % 360 - 180); f(on, P[1])
    for q, half, k in ((-62, 34, P[2]), (118, 34, P[2]), (28, 26, P[0]), (208, 26, P[0]), (-62, 11, P[3]), (118, 9, P[3])): f(gap(q) < half, k)
    if min(rx, ry) > 10:
        for q in (.62, .8): f(np.abs(r - q) < .55 / min(rx, ry), Z1 if far else Z2)
    f(r > 1 - 1.7 / min(max(rx, 3), ry), P[2]); f((r > 1 - 1.7 / min(max(rx, 3), ry)) & (v > .35), P[0]); f(r < .3, P[1]); f((r < .3) & (v < -.04), P[2]); f((r < .3) & (r > .22), Z1); s.over(rim(a, K))
def brass(s, J, w, far=False):
    """황동 정강이나 팔뚝 한 마디"""
    f = seg(*J, *w, front=True); P = (Z0, Z1, Z2) if far else (Z2, Z3, Z4); layer(s, K, (P[0], f(0, 1), f(.5, 1.08), f(1, 1), f(1, -1), f(0, -1)), (P[1], f(0, 1), f(1, 1), f(1, -.1), f(0, -.3)), (P[2], f(.08, .9), f(.9, .9), f(.9, .35), f(.08, .3)))
COAT = [(0, M, (0, .84), (1, .84), (1, -.1), (.8, -.45), (.6, 0), (.4, -.4), (0, .1)), (1, M, (.05, .2), (.05, .82), (1, .82), (1, -.3), (.7, -.5), (.5, 0), (.3, -.35))]
def arm(s, S, E, W, far=False):
    a = s.new(); limb(s, a, [tuple(S), tuple(E), tuple(W)], (6.8, 6.4, 5.8), K, COAT, [(0, H_, (.1, .84), (.9, .84))], cap=True, tip=.3); s.over(a); f = seg(E, W, 6, 6, front=True); layer(s, K, (GREY if far else WHITE, f(.86, 1.05), f(1.14, 1.05), f(1.14, -1.05), f(.86, -1.05)))
def knob(s, c, far=False):
    """끈을 움켜쥔 황동 주먹"""
    x, y = c; P = (Z1, Z2, Z3) if far else (Z2, Z3, Z4); layer(s, K, (P[1], (x - 6, y - 5), (x + 4, y - 6), (x + 7, y - 3), (x + 7, y + 4), (x + 3, y + 6.4), (x - 6, y + 5)), (P[2], (x - 5, y - 5), (x + 4, y - 6), (x + 6, y - 3), (x - 5, y - 2)), (P[0], (x - 6, y + 3), (x + 7, y + 3), (x + 3, y + 7), (x - 6, y + 6))); strokes(s, Z0, ((x + 1, y - 1), (x + 6, y - 1)), ((x + 1, y + 2), (x + 6, y + 2)))
def helm(s, at, eye=1, tilt=0):
    """얼굴을 다 덮는 황동 투구. 눈과 입 자리는 T 자로 뚫려 있고 그 안에서 빛만 샌다"""
    t = np.radians(-tilt); P = lambda *q: tuple((at[0] + a * np.cos(t) - b * np.sin(t), at[1] + a * np.sin(t) + b * np.cos(t)) for a, b in q)
    layer(s, K, ('853d35', *P((7, -14), (8, -19), (3, -23.4), (-6, -22.6), (-13.6, -16), (-17, -6), (-16.4, 5), (-11, 3), (-9, -7), (-3, -14))), ('a64e3f', *P((7, -15), (8, -19), (3, -23.6), (-6, -22.8), (-13.6, -16.4), (-15.6, -10), (-9, -16), (0, -19))), ('602b2c', *P((-17, 0), (-10, -1), (-10, 5), (-17, 7))))
    for q in (((-1, -22), (-2, -16)), ((-7, -21), (-6, -14)), ((-12, -16), (-9, -11)), ((-15, -9), (-10.6, -6)), ((-16, -2), (-11, -1))): strokes(s, '602b2c', P(*q))
    layer(s, K, (Z3, *P((-10, 9), (-11, 3), (-9.6, -4), (-7.6, -10), (-2, -14.6), (5, -14), (10, -9.6), (12.4, -3), (13.4, 4.6), (10.4, 5), (12, 9), (9.6, 13.4), (3, 12), (-2, 8))), (Z2, *P((-12, 3), (-9.6, -4), (-7.6, -10), (-3, -14), (-5, -4), (-4, 4), (3, 12), (-4, 10), (-11, 10))), (Z1, *P((-12, 4), (-6, 4), (0, 9), (4, 13), (-3, 10), (-11, 11))), (Z4, *P((0, -13.4), (5, -14.4), (10.4, -9.6), (12.8, -3), (5, -4.6), (0, -6))), (Z5, *P((5, -12.6), (9, -9), (10.4, -5.6), (7, -7))), (Z4, *P((5, 5), (9, 7), (12.4, 9), (10, 13), (6, 9))))
    a = s.new(); s.poly(a, K, *P((1.6, -3.4), (11.6, -1.4), (11.4, .8), (10.2, 1.2), (10, 6), (7.6, 5), (6.6, 1.6), (3, .6))); s.over(a); strokes(s, Z5, P((1.6, -4.4), (11.4, -2.4))); strokes(s, Z1, P((-8, -2), (-3, -1), (2, 3), (4, 8)))
    if eye: a = s.new(); s.line(a, 'fdfac2' if eye == 1 else 'ff6a3a', *P((4.6, -1.4), (7.4, -.6))); s.line(a, 'eabc58' if eye == 1 else 'a02a1a', *P((8.4, 0), (8.6, 3))); s.over(a)
class cymbal(Mob):
    W, H, OX, OY = 200, 180, 90, 160
    @classmethod
    def draw(k, o):
        s = k.sheet(); g = o.get; dy, lean = g('dy', 0), g('lean', 0); Lx = lambda y: lean * max(0, (-52 - y) / 36); P = lambda *q: tuple((x + Lx(y), y + dy) for x, y in q); fn, ff = g('feet', ((-9, 0, 0), (11, 0, 0))); near, far = g('near', (25, -66, 25, 25, 0)), g('far', (32, -66, 24, 25, 0))
        def leg(f, isfar):
            hip = (5.5 if isfar else -4.5, -52 + dy); an = (f[0], -7 - f[1]); kn = ik(hip, an, 24, 23.5); a = s.new(); q = 'P'; limb(s, a, [hip, kn], (7.8, 6.6), K, [(0, M if not isfar else '35254a', (0, -.1), (0, .78), (1, .78), (1, 0), (.6, -.3), (.3, .1))], front=True); s.over(a); brass(s, (kn, an), (6.6, 4.8), isfar); strokes(s, Z5 if not isfar else Z3, (tuple(V(*kn) + (3, 3)), tuple(V(*kn) + (V(*an) - V(*kn)) * .6 + (2.4, 0))))
            u, d = D(f[2]); w = lambda a, b: tuple(V(*an) + u * a + d * b); C = (Z1, Z2, Z3) if isfar else (Z2, Z3, Z4); layer(s, K, (C[1], w(-5, -3), w(4, -3.6), w(9.6, 2.4), w(12.4, 4.6), w(12, 7), w(-5.4, 7)), (C[2], w(-4, -3), w(4, -4), w(9.4, 2.2), w(3, 1)), (C[0], w(-6, 4.6), w(13, 5.4), w(13, 8), w(-6, 8))); layer(s, K, (C[1], tuple(V(*kn) + (-5, -4)), tuple(V(*kn) + (4, -5.4)), tuple(V(*kn) + (7.4, 0)), tuple(V(*kn) + (4, 5)), tuple(V(*kn) + (-5, 4))), (C[2], tuple(V(*kn) + (0, -5.4)), tuple(V(*kn) + (4, -5.4)), tuple(V(*kn) + (7.4, 0)), tuple(V(*kn) + (2, 1))))
        SN, SF = V(*P((-11, -84))[0]), V(*P((12, -84))[0]); G = lambda c: V(c[0], c[1] + dy); front = g('ff', 0)
        def side(c, S, E, isfar): plate(s, G(c), *c[2:], far=isfar); W = G(c) - (G(c) - V(*E)) / (np.hypot(*(G(c) - V(*E))) + 1e-6) * 7; arm(s, S, E, W, isfar); knob(s, G(c), isfar)
        eF = P(g('eF', (22, -68)))[0]; eN = P(g('eN', (-3, -63)))[0]
        if not front: side(far, SF, eF, True)
        sw = g('sway', 0); layer(s, K, (K, *P((-12, -58), (4, -58)), (0, -40 + dy), (-10, -26 + dy), (-19 + sw, -10 + dy), (-28 + sw, -14 + dy), (-21, -36 + dy)), (M, *P((-12, -56)), (-19, -38 + dy), (-26 + sw, -15 + dy), (-20 + sw, -14 + dy), (-11, -34 + dy), *P((-5, -54))), ('a64e3f', (-19 + sw, -20 + dy), (-26 + sw, -14 + dy), (-19 + sw, -10 + dy), (-12, -24 + dy))); strokes(s, H_, (P((-13, -55))[0], (-20, -38 + dy), (-27 + sw, -16 + dy)))
        leg(ff, True); leg(fn, False)
        layer(s, K, (K, *P((-8, -92), (8, -93), (17, -88), (20, -77), (17, -62), (13, -50), (-11, -50), (-16, -64), (-18, -80), (-14, -89))), (M, *P((-9, -91), (-14, -88), (-17, -79), (-15, -64), (-10, -52), (-5, -54), (-7, -66), (-4, -78))))
        layer(s, K, (Z3, *P((0, -90), (12, -88), (17, -78), (15, -64), (11, -54), (3, -54), (-2, -66), (-3, -79))), (Z4, *P((4, -89), (12, -88), (17, -78), (15, -66), (10, -70), (6, -80))), (Z5, *P((10, -86), (14, -82), (15, -75), (12, -77))), (Z2, *P((-4, -80), (0, -78), (3, -64), (8, -54), (2, -53), (-3, -64))), (Z1, *P((2, -58), (12, -58), (11, -53), (2, -53))))
        strokes(s, H_, P((-9, -90.6), (-14, -87.6), (-16.6, -79), (-14.6, -65))); strokes(s, Z1, P((2, -86), (3, -72), (7, -58)), P((-1, -74), (15, -72)), P((1, -65), (14, -63))); [layer(s, K, (Z5, *P((x, y), (x + 2, y), (x + 2, y + 2), (x, y + 2))), line=False) for x, y in ((8, -82), (9, -76), (9.4, -69))]
        layer(s, K, (WHITE, *P((-3, -94), (9, -95), (11, -90), (6, -88), (0, -89))), (GREY, *P((-3, -94), (1, -94), (2, -88), (-3, -88)))); layer(s, K, (K, *P((3, -92), (6, -90.6), (10, -92.4), (10, -88), (6, -89.4), (3, -88))))
        helm(s, P((2 + g('hx', 0), -104 + g('hy', 0)))[0], g('eye', 1), g('tilt', 0))
        if front: side(far, SF, eF, True)
        side(near, SN, eN, False); x, y = SN; layer(s, K, (Z3, (x - 10, y - 1), (x - 8, y - 7), (x, y - 9.4), (x + 8, y - 6), (x + 9, y + 1), (x + 5, y + 4), (x - 7, y + 4)), (Z4, (x - 7, y - 6.6), (x, y - 9.4), (x + 8, y - 6), (x + 3, y - 4)), (Z5, (x - 3, y - 8), (x + 2, y - 8.8), (x + 4, y - 7), (x - 1, y - 6)), (Z2, (x - 10, y), (x + 10, y), (x + 5, y + 5), (x - 8, y + 5)))
        a = s.new(); [s.line(a, Z4 if i % 2 else Z2, (x - 7 + i * 2, y + 5), (x - 7 + i * 2, y + 8 - (i in (0, 6)))) for i in range(7)]; s.over(rim(a, K)); s.over(a); return s.a, {'hit': [float(near[0]), float(near[1])]}
    @staticmethod
    def anims():
        W = [((-9 + n[0] - 2, n[1], n[2]), (11 + f[0] - 6, f[1], f[2]), d) for n, f, d in (((-10, 0, -14), (18, 0, 10), 2), ((-8, 5, -24), (11, 0, 0), 1), ((3, 7, -8), (3, 0, 0), 0), ((15, 4, 6), (-5, 0, 0), 0), ((22, 0, 10), (-8, 0, -14), 2), ((14, 0, 0), (-6, 5, -24), 1), ((6, 0, 0), (6, 7, -8), 0), ((-2, 0, 0), (18, 4, 6), 0))]
        wide = dict(near=(-30, -84, 19, 25, -16), far=(44, -86, 17, 24, 14), eN=(-24, -70), eF=(26, -72), ff=1, eye=2)
        return dict(off=[dict(eye=0, tilt=-10, hy=2)], wake=[dict(eye=1, tilt=-4, hy=1), dict(eye=1, tilt=3)], guard=[dict(), dict(dy=1)], walk=[dict(feet=(n, f), dy=d, sway=(-1, -3, -2, 0)[i % 4], lean=2, near=(25, -66 + i % 2, 25, 25, i * 9)) for i, (n, f, d) in enumerate(W)],
                    wind=[dict(near=(-12, -76, 22, 25, -8), far=(40, -78, 20, 24, 8), eN=(-20, -66), eF=(24, -70), ff=1, eye=2, lean=-1), dict(wide, lean=-3, dy=1, tilt=4), dict(wide, near=(-33, -88, 19, 25, -22), far=(46, -91, 17, 24, 20), lean=-4, dy=2, tilt=6)],
                    clash=[dict(near=(38, -52, 13, 26, 12), far=(48, -52, 12, 25, -8), eN=(12, -56), eF=(30, -64), ff=1, eye=2, lean=9, dy=5, sway=-6, feet=((-15, 0, -10), (20, 0, 0)), tilt=-8)],
                    lock=[dict(near=(39, -46, 12, 26, 9), far=(47, -46, 11, 25, 5), eN=(12, -50), eF=(30, -60), ff=1, lean=11, dy=7, sway=-3, feet=((-15, 0, -10), (20, 0, 0)), tilt=-14, eye=1), dict(near=(38, -47, 12, 26, 6), far=(47, -46, 11, 25, 8), eN=(11, -51), eF=(30, -60), ff=1, lean=8, dy=6, sway=-1, feet=((-15, 0, -10), (20, 0, 0)), tilt=-10, eye=1), dict(near=(39, -46, 12, 26, 11), far=(48, -47, 11, 25, 7), eN=(12, -50), eF=(31, -61), ff=1, lean=12, dy=7, sway=-3, feet=((-15, 0, -10), (20, 0, 0)), tilt=-16, eye=1)],
                    hurt=[dict(near=(8, -58, 20, 25, -24), far=(40, -70, 18, 24, 26), eN=(-14, -66), eF=(26, -70), ff=1, lean=-8, dy=2, eye=0, tilt=14, sway=4, feet=((-14, 0, 0), (12, 4, 14)))])

# ───────── 현악 인형 ─────────
W0, W1, W2, W3 = '4a2a26', '764e36', 'b07a48', 'e0b27a'; I0, I1, I2 = '7d6a72', 'c9b9ae', 'fbeee5'; R0, R1, R2 = '3a1830', '6b2444', 'a03a52'; GOLD = 'f3b011'
def stick(s, p, q, w=2.6, far=False):
    """나무로 깎은 팔다리 한 마디"""
    f = seg(p, q, w, w * .86, front=True); C = (W0, W1, W2) if far else (W1, W2, W3); layer(s, K, (C[0], f(0, 1), f(.5, 1.12), f(1, 1), f(1, -1), f(.5, -1.12), f(0, -1)), (C[1], f(0, 1), f(.5, 1.12), f(1, 1), f(1, -.35), f(0, -.35)), (C[2], f(.12, .95), f(.8, .95), f(.8, .2), f(.12, .2)))
def joint(s, p, r=2.6, far=False): a = s.new(); disc(s, a, W0 if far else W1, *p, r); disc(s, a, W1 if far else W3, p[0] + .6, p[1] - .6, r * .55); s.over(rim(a, K))
def fingers(s, p, deg, spread=1., far=False, pinch=False):
    """현을 뜯는 긴 손가락"""
    f, d = D(deg); p = V(*p); C = (W0, W1, W2) if far else (W1, W2, W3); a = s.new(); T = [(-.5, 11), (-.16, 13), (.16, 12), (.46, 10)] if not pinch else [(-.16, 10), (-.04, 11), (.1, 10), (.2, 9)]
    for k, L in T: s.line(a, C[2 if abs(k) < .3 else 1], tuple(p + f * 3 + d * k * 5), tuple(p + f * L * .62 + d * k * 13 * spread), tuple(p + f * L + d * k * 15 * spread + V(0, 1)))
    s.line(a, C[1], tuple(p - d * 2), tuple(p + f * 4 - d * (6 if not pinch else 3))); s.poly(a, C[1], tuple(p - f * 2 - d * 2.6), tuple(p + f * 4 - d * 3.2), tuple(p + f * 4 + d * 3.2), tuple(p - f * 2 + d * 2.6)); s.over(rim(a, K)); return tuple(p + f * 12)
def sleeve(s, p, q, far=False):
    """통 넓은 소매. 끝이 해져 있다"""
    f = seg(p, q, 5.2, 7.6, front=True); C = (I0, I0, I1) if far else (I0, I1, I2); layer(s, K, (C[1], f(-.1, .8), f(.5, 1), f(1, 1), f(1.12, .5), f(.98, .1), f(1.1, -.4), f(1, -1), f(.4, -.9), f(-.1, -.8)), (C[2], f(-.1, .8), f(.5, 1), f(1, 1), f(1.06, .5), f(.5, .1), f(0, 0)), (C[0], f(.1, -.4), f(1, -.5), f(1.1, -1), f(.1, -1)))
def shoe(s, p, deg, far=False):
    f, d = D(deg); p = V(*p); w = lambda a, b: tuple(p + f * a + d * b); C = (R0, R1) if far else (R1, R2); layer(s, K, (C[0], w(-3, -2.4), w(3, -2.6), w(8, .4), w(14, -1.6), w(12, 2.6), w(6, 4), w(-3.4, 3.6)), (C[1], w(-2, -2.4), w(3, -2.6), w(8, .4), w(13, -1.4), w(7, 1.6), w(0, .4)))
@lru_cache(None)
def dollhead(eye=1, crack=1):
    """금이 간 사기 가면. 금 간 자리를 금으로 이었다. 눈은 뚫린 구멍뿐이다"""
    s = Sheet(60, 60, 30, 34, (0, 0)); layer(s, K, (R1, (-10, 2), (-11.6, -6), (-9, -14), (-1, -19), (8, -17), (12, -10), (12, -2), (0, 2)), (R2, (-4, -17.6), (-1, -19.4), (8, -17.4), (12, -11), (5, -12), (-2, -13)), (R0, (-12, -8), (-7, -7), (-6, 3), (-12, 3)))
    strokes(s, R0, ((-1, -19), (-3, -12), (-4, -4)), ((6, -17), (6, -12)))
    layer(s, K, (I1, (-5, -8), (-1, -12), (6, -12.6), (11, -9), (12.4, -2), (11, 5), (6.6, 10), (1, 9), (-4, 4), (-6, -2)), (I2, (0, -11.4), (6, -12.8), (11.2, -9), (12.6, -2), (11, 4), (7, 5), (2, 0)), (I0, (-6, -4), (-3, -2), (0, 6), (5, 10), (0, 10), (-6, 5)))
    for x in (1.6, 8.2): a = s.new(); s.poly(a, K, (x - 1.4, -4.6), (x + .4, -5.8), (x + 2, -4.6), (x + 2, -1), (x + .4, .4), (x - 1.4, -1)); eye and s.line(a, GOLD if eye == 1 else 'fffbe0', (x + .4, -3), (x + .4, -2)); s.over(a)
    strokes(s, R2, ((4, 5.6), (7.6, 5)), ((8.4, 4), (8.4, 4))); strokes(s, I0, ((5, 0), (5, 2))); crack and strokes(s, GOLD, ((4, -12), (3, -8.6), (5, -6.6), (3.6, -5)), ((2, .6), (3, 3), (1, 6)))
    for x, y in ((-12, 3), (1, -20.4)): a = s.new(); disc(s, a, I1, x, y, 2.6); disc(s, a, I2, x + .6, y - .6, 1.5); s.over(rim(a, K))
    return Part(s.a, (30, 38))
class puppet(Mob):
    W, H, OX, OY = 180, 170, 90, 140
    @classmethod
    def draw(k, o):
        s = k.sheet(); g = o.get; y, lean = g('y', 0), g('lean', 0); f, d = D(-lean); b = V(g('x', 0), -48 + y); P = lambda *q: tuple(tuple(b + f * a + d * c) for a, c in q); J = lambda a, c: b + f * a + d * c; hN, hF = V(*g('hN', (-15, -36))) + (0, y), V(*g('hF', (19, -37))) + (0, y)
        SN, SF = J(-8.4, -26), J(9, -26); eN, eF = ik(SN, hN, 17.6, 17, g('bN', -1)), ik(SF, hF, 17.6, 17, g('bF', 1)); kN, kF, fN, fF = (V(*g(n, v)) + (0, y) for n, v in (('kN', (-6, -26)), ('kF', (7, -26)), ('fN', (-7, -6)), ('fF', (7, -6))))
        def arm(S, E, H, far, deg, sp, pin): stick(s, E, H, 2.6, far); joint(s, E, 2.6, far); sleeve(s, S, tuple(V(*S) + (V(*E) - V(*S)) * .86), far); return fingers(s, H, deg, sp, far, pin)
        tF = arm(SF, eF, hF, True, g('aF', -80), g('sF', .7), g('pF', 0))
        for hp, kn, ft, far, t in ((J(4, 2), kF, fF, True, g('tF', -26)), (J(-4, 2), kN, fN, False, g('tN', -30))): stick(s, tuple(kn), tuple(ft), 2.7, far); shoe(s, tuple(ft), t, far); stick(s, tuple(hp), tuple(kn), 3, far); joint(s, tuple(kn), 3, far)
        layer(s, K, (R1, *P((-8, -8), (8, -8), (12, -1), (12, 6), (6, 9), (1, 6), (-4, 9), (-11, 7), (-12, 0))), (R2, *P((0, -8), (8, -8), (12, -1), (12, 5), (7, 7), (3, 0))), (R0, *P((-12, -2), (-8, -4), (-6, 9), (-12, 9)))); strokes(s, GOLD, P((-11, 4), (-4, 6), (1, 3.4), (6, 6), (11.6, 3)))
        layer(s, K, (I1, *P((-9, -30), (9, -30), (12, -25), (10, -14), (8, -7), (-8, -7), (-10, -15), (-12, -25))), (I2, *P((0, -30), (9, -30), (12, -25), (10, -14), (6, -10), (2, -18))), (I0, *P((-12, -26), (-8, -27), (-6, -14), (-5, -6), (-10, -6)))); strokes(s, I0, P((4, -24), (6, -12)), P((-3, -22), (-2, -9)))
        for c in (-22, -15): a = s.new(); disc(s, a, R1, *J(2, c), 2.3); disc(s, a, R2, *(J(2, c) + (.5, -.5)), 1.2); s.over(rim(a, K))
        h = J(1 + g('hx', 0), -31 + g('hy', 0)); q = lambda *v: tuple(tuple(h + V(*p)) for p in v)
        layer(s, K, (I1, *q((-15, 3), (-12, -3), (-5, -6), (5, -6), (12, -3), (15.6, 3), (10.6, 2), (8.6, 6.4), (4, 3), (.4, 7.4), (-3.6, 3), (-8, 6.4), (-10, 2))), (I2, *q((0, -6), (5, -6), (12, -3), (15, 2.6), (8, 1), (2, 2))), (I0, *q((-15, 3), (-9, -1), (-4, 1), (-8, 7), (-14, 5)))); strokes(s, I0, q((4, -4), (5, 1)), q((9, -3), (10.4, 1)))
        s.over(s.turn(dollhead(g('eye', 1)), tuple(h + V(0, -5)), g('tilt', 0))); u, w = D(g('tilt', 0)); tN = arm(SN, eN, hN, False, g('aN', -96), g('sN', .7), g('pN', 0)); r = lambda p: [round(float(p[0]), 1), round(float(p[1]), 1)]
        return s.a, {'handN': r(hN), 'handF': r(hF), 'tipN': r(tN), 'tipF': r(tF), 'head': r(h + V(0, -5) - w * 19), 'kneeN': r(kN), 'kneeF': r(kF)}
    @staticmethod
    def anims():
        limp = dict(eye=0, tilt=-34, hx=2, hy=2, lean=4, hN=(-9, -30), hF=(15, -31), aN=-92, aF=-86, sN=.4, sF=.4); I = [dict(y=a, lean=l, hN=(-15 + q, -36), hF=(19 + q, -37 + q), fN=(-7 + q, -6), fF=(7 + q, -5), tilt=t) for a, l, q, t in ((0, 0, 0, -4), (-1, 1, 1, -7), (-3, 1, 1, -9), (-3, 0, 0, -7), (-2, -1, -1, -3), (-1, -1, -1, -2))]
        return dict(limp=[limp, dict(limp, lean=3, hN=(-10, -30), hF=(14, -31), fN=(-8, -6), fF=(6, -6))],
                    wake=[dict(eye=0, tilt=-24, hy=1, hN=(-28, -78), aN=70, bN=1, hF=(17, -34), y=-2), dict(eye=0, tilt=-10, hN=(-26, -96), aN=84, bN=1, hF=(27, -94), aF=84, bF=-1, y=-6), dict(eye=2, tilt=8, hN=(-29, -90), aN=112, bN=1, hF=(31, -88), aF=66, bF=-1, y=-7, sN=1.1, sF=1.1)], idle=I,
                    cast=[dict(hN=(-30, -88), aN=130, bN=1, lean=-6, tilt=6, y=-3, pN=1), dict(hN=(24, -80), aN=8, bN=-1, lean=8, tilt=-6, y=-2, fN=(-13, -8), kN=(-8, -27))], hold=[dict(hN=(23, -76), aN=6, bN=-1, lean=4, tilt=-8, pN=1), dict(hN=(23, -76), aN=6, bN=-1, lean=4, tilt=-10, pN=1, y=-1)],
                    flick=[dict(hN=(16, -78), aN=34, bN=-1, lean=-1, tilt=4, sN=1.2, eye=2, y=-3), dict(hN=(20, -77), aN=18, bN=-1, lean=2, tilt=-2, sN=1, y=-1)], hurt=[dict(eye=0, tilt=26, hx=-3, lean=-14, hN=(-30, -52), aN=170, hF=(30, -62), aF=20, bF=-1, fN=(4, -10), kN=(3, -30), fF=(18, -14), kF=(14, -31), sN=1.1, sF=1.1, y=-3)])
