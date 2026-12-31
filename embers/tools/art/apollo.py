"""아폴론. 원본 도트(src/apollo/ref1.png, ref2.png)의 머리·얼굴·몸통·옷자락·날개·손·활을 그대로 쓴다. 얼굴은 어느 장면에서도 새로 그리지 않는다.
움직이는 팔과 다리만 원본과 같은 세 가지 색면(검은 그늘 · 바탕 · 가장자리 빛)으로 장면마다 새로 찍는다.
돌아가는 손과 활은 원본 도트를 8배로 다듬어 키운 뒤 그 각도로 다시 찍고, 외곽선은 다 찍은 뒤에 한 칸으로 두른다."""
import os
from functools import lru_cache
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); V = lambda *a: np.array(a, float); hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
def load(n): return np.array(Image.open(f'{HERE}/src/apollo/{n}.png').convert('RGBA'))
def yx(a): y, x = np.mgrid[:a.shape[0], :a.shape[1]]; return y + .5, x + .5
def inside(x, y, pts):
    q = np.zeros(x.shape, bool); n = len(pts)
    for i in range(n):
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]
        if y0 != y1: q ^= ((y0 <= y) != (y1 <= y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    return q
def grow(m, n=1):
    for _ in range(n): q = m.copy(); q[1:] |= m[:-1]; q[:-1] |= m[1:]; q[:, 1:] |= m[:, :-1]; q[:, :-1] |= m[:, 1:]; m = q
    return m
def grow8(m): return grow(m) | np.pad(m, 1)[:-2, :-2] | np.pad(m, 1)[2:, 2:] | np.pad(m, 1)[:-2, 2:] | np.pad(m, 1)[2:, :-2]
def col(a, *cs): m = np.zeros(a.shape[:2], bool); [m.__ior__((a[..., :3] == hx(c)).all(-1)) for c in cs]; return m & (a[..., 3] > 0)
def cut(a, m): o = a.copy(); o[~m] = 0; return o
def solid(a, n=14):
    """n 도트보다 작은 외톨이 조각을 지운다"""
    m = a[..., 3] > 0; lab = np.where(m, np.arange(1, m.size + 1).reshape(m.shape), 0)
    while True:
        q = np.pad(lab, 1); b = np.where(m, np.max([q[1 + y:q.shape[0] - 1 + y, 1 + x:q.shape[1] - 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1)], 0), 0)
        if (b == lab).all(): break
        lab = b
    k, c = np.unique(lab, return_counts=True); return cut(a, m & ~np.isin(lab, k[c < n]))

# ── 원본 도트를 돌려 찍기 ──
def epx(a):
    p = np.pad(a, 1, mode='edge'); A, B, C, D, P = p[:-2, 1:-1], p[1:-1, 2:], p[1:-1, :-2], p[2:, 1:-1], a; o = np.zeros((a.shape[0] * 2, a.shape[1] * 2), a.dtype)
    o[::2, ::2] = np.where((C == A) & (C != D) & (A != B), A, P); o[::2, 1::2] = np.where((A == B) & (A != C) & (B != D), B, P); o[1::2, ::2] = np.where((D == C) & (D != B) & (C != A), C, P); o[1::2, 1::2] = np.where((B == D) & (B != A) & (D != C), D, P); return o
class Part:
    """돌려 쓸 도트 조각. pivot = 원본에서 축이 되는 자리. fat = 가는 곳이 끊기지 않게 8분의 1칸씩 붙이는 살"""
    def __init__(s, a, pivot, fat=0):
        c = a.astype(int); k = ((c[..., 0] << 16 | c[..., 1] << 8 | c[..., 2]) + 1) * (c[..., 3] > 0); s.u, i = np.unique(k, return_inverse=True); i = i.reshape(k.shape); s.p = pivot
        for _ in range(3): i = epx(i)
        z = int(np.where(s.u == 0)[0][0])
        for _ in range(fat):
            for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)): j = np.roll(i, d, ax); i = np.where((i == z) & (j != z), j, i)
        s.i = i
    def at(s, X, Y):
        x, y = np.floor((X + s.p[0]) * 8).astype(int), np.floor((Y + s.p[1]) * 8).astype(int); ok = (x >= 0) & (y >= 0) & (x < s.i.shape[1]) & (y < s.i.shape[0]); v = np.zeros(X.shape, int); v[ok] = s.u[s.i[y[ok], x[ok]]]; o = np.zeros((*X.shape, 4), np.uint8); m = v > 0; w = v - 1
        o[m] = np.stack([w[m] >> 16, (w[m] >> 8) & 255, w[m] & 255, np.full(m.sum(), 255)], -1); return o

class Skin:
    """원본의 다리 한 짝. 도트를 그대로 둔 채 엉덩이–무릎–발목의 축을 따라 휘어 찍는다. 굽은 바깥쪽은 둥글게 이어지고 안쪽은 접힌다"""
    def __init__(s, a, spine, ink):
        m = a[..., 3] > 0; e = m & grow(~m) & col(a, ink); e[:int(spine[0][1]) + 3] = False; s.p, s.J = Part(cut(a, m & ~e), (0, 0), 2), [V(*q) for q in spine]; s.l = tuple(float(np.hypot(*(q - p))) for p, q in zip(s.J, s.J[1:]))
    def put(s, sh, J):
        J = [V(*q) for q in J]; X, Y = sh.gx, sh.gy; F = []
        for (A, B), (P, Q) in zip(zip(J, J[1:]), zip(s.J, s.J[1:])):
            d = B - A; L = np.hypot(*d); d /= L; n = V(-d[1], d[0]); e = Q - P; M = np.hypot(*e); e /= M; F.append((A, d, n, L, P, e, V(-e[1], e[0]), M))
        b = F[0][1] + F[1][1]; b /= np.hypot(*b) + 1e-6; K = J[1]; low = (X - K[0]) * b[0] + (Y - K[1]) * b[1] > 0; U, W = np.zeros(X.shape), np.zeros(X.shape)
        for i, (A, d, n, L, P, e, k, M) in enumerate(F):
            q = low if i else ~low; u, v = (X - A[0]) * d[0] + (Y - A[1]) * d[1], (X - A[0]) * n[0] + (Y - A[1]) * n[1]; r = np.hypot(X - K[0], Y - K[1]); over = u < 0 if i else u > L; v = np.where(over, np.sign(v) * r, v); u = np.where(over, 0. if i else L, u) * (M / L)
            U = np.where(q, P[0] + e[0] * u + k[0] * v, U); W = np.where(q, P[1] + e[1] * u + k[1] * v, W)
        return s.p.at(U, W)

class Sheet:
    """원본 눈금으로 찍는 도화지"""
    def __init__(s, W, H, ox, oy, foot): s.a = np.zeros((H, W, 4), np.uint8); s.X, s.Y = ox - foot[0], oy - foot[1]; y, x = np.mgrid[:H, :W]; s.gx, s.gy = x - s.X + .5, y - s.Y + .5
    def new(s): return np.zeros_like(s.a)
    def over(s, a): m = a[..., 3] > 0; s.a[m] = a[m]
    def under(s, a): m = (a[..., 3] > 0) & (s.a[..., 3] == 0); s.a[m] = a[m]
    def poly(s, a, c, *pts): m = inside(s.gx, s.gy, pts); a[m] = (*hx(c), 255); return m
    def line(s, a, c, *pts, on=None):
        """한 칸 굵기의 꺾은선"""
        o = []
        for p, q in zip(pts, pts[1:]):
            n = int(max(abs(q[0] - p[0]), abs(q[1] - p[1]), 1) + .999)
            for i in range(n + 1):
                t = (int(np.floor(p[0] + (q[0] - p[0]) * i / n)), int(np.floor(p[1] + (q[1] - p[1]) * i / n)))
                if not o or o[-1] != t: o.append(t)
        i = 1
        while i < len(o) - 1:
            (a0, a1), (b0, b1), (c0, c1) = o[i - 1:i + 2]
            if (a0 == b0 or a1 == b1) and (c0 == b0 or c1 == b1) and a0 != c0 and a1 != c1: o.pop(i)
            else: i += 1
        for x, y in o:
            X, Y = x + s.X, y + s.Y
            if 0 <= X < a.shape[1] and 0 <= Y < a.shape[0] and (on is None or on[Y, X]): a[Y, X] = (*hx(c), 255)
    def stamp(s, a, src, dx=0, dy=0, sh=None):
        """원본 조각을 도트 그대로 옮긴다. sh(원본 줄) = 그 줄을 옆으로 옮길 칸 수"""
        ys, xs = np.nonzero(src[..., 3]); k = np.zeros(src.shape[0], int) if sh is None else np.array([int(round(sh(y))) for y in range(src.shape[0])]); X, Y = xs + s.X + int(round(dx)) + k[ys], ys + s.Y + int(round(dy)); ok = (X >= 0) & (Y >= 0) & (X < a.shape[1]) & (Y < a.shape[0]); a[Y[ok], X[ok]] = src[ys[ok], xs[ok]]; return a
    def turn(s, part, at, deg, bend=None):
        """조각의 축을 at 에 두고 deg(위로 +) 만큼 돌려 찍는다. bend(u, v) = 휜 자리에서 펴진 자리로"""
        t = np.radians(-deg); X, Y = s.gx - at[0], s.gy - at[1]; u, v = X * np.cos(t) + Y * np.sin(t), -X * np.sin(t) + Y * np.cos(t); return part.at(*(bend(u, v) if bend else (u, v)))
def rim(a, ink): m = a[..., 3] > 0; q = grow(m) & ~m; q[0] = q[-1] = False; a[q] = (*hx(ink), 255); return a
def D(deg): t = np.radians(deg); return V(np.cos(t), -np.sin(t)), V(np.sin(t), np.cos(t))            # 앞, 아래
def seg(A, B, wa, wb, front=False):
    """팔다리 한 마디의 눈금. u = 0..1 길이, v = +1 이 빛을 받는(위·뒤) 가장자리. 다리(front)는 v = +1 이 앞쪽"""
    A, B = V(*A), V(*B); d = B - A; d /= np.hypot(*d) + 1e-6; n = V(d[1], -d[0]); n = n if front or n @ V(-.35, -1) > 0 else -n; return lambda u, v: tuple(A + (B - A) * u + n * v * (wa + (wb - wa) * u))

# ── 1페이즈: 원본에서 떼어 낸 조각 ──
K1, M1, H1, P1, B1 = '1d0f1f', '473159', '7c6fa5', '4e2243', 'a64e3f'
@lru_cache(None)
def one():
    a = load('ref1'); y, x = yx(a); on = a[..., 3] > 0; R = {}
    skin, white = col(a, 'f1b998', 'd29477', 'bc7055'), col(a, 'fbeee5', 'b0a09f'); gold = col(a, 'f0c76d', 'eabc58', 'dba65c', 'cb914e', 'a16833', '764e36', 'eabe81')
    string = (x > 66) & (x < 67) & (y > 31) & (y < 131)
    bow = gold & (x > 66) & ~string; block = grow8((skin | white | col(a, B1, '853d35')) & (x > 67) & (y > 70) & (y < 90)) & on & (x > 67) & (y > 73) & (y < 89) & ~gold
    R['bow'], R['fist'] = Part(cut(a, bow), (79.5, 80.5), 1), Part(cut(a, block), (79.5, 80.5))
    head = (y < 42) & (x < 66) & ~(white & (y > 38)) & ~((y > 38) & (x < 34)) & ~((y > 40) & ~skin) & (x < 65) & ~((x > 64) & (y > 29)); R['head'] = cut(a, on & head)
    hand = grow8((skin | white) & (x > 41) & (x < 66) & (y > 43) & (y < 70) & ~(white & (x < 48.1) & (y < 53))) & on & (y > 43) & (x > 41) & (x < 66)
    sleeve = inside(x, y, [(33, 40), (37, 46), (39.5, 51), (41.5, 55.5), (43, 59), (42, 60), (42, 66), (45, 69), (41, 74), (38, 77), (26, 79), (20, 72), (20, 40)]) & ~head
    R['near'], R['nearHand'] = cut(a, on & sleeve & ~hand), cut(a, hand); R['open'] = Part(R['nearHand'], (45, 63))
    far = inside(x, y, [(52, 59), (55, 61), (68, 73), (74, 73), (74, 90), (66, 90), (57, 81.6), (55, 76), (53, 71)]) & (x < 68)
    legs = (y > 77) & ~inside(x, y, [(20, 70), (47, 70), (48, 80), (46, 87), (43, 92), (39.4, 100), (37, 104), (35, 111), (31, 119), (29, 134), (5, 136), (5, 100), (30, 74)]) & ((x < 66) | (y > 150)) & (y > 78)
    R['far'] = cut(a, on & ((x > 52) & (y > 20) & (y < 140)) & ~(head | hand | legs) & ~((x < 66) & ~far)); sh = (y > 156) & (x < 47); R['shoeN'], R['shoeF'] = Part(cut(a, on & sh), (34.5, 156.5)), Part(cut(a, on & (y > 157) & (x > 50)), (57, 157))
    q = cut(R['far'], ~string); R['bare'] = fill(q, string & grow(far) & np.roll(q[..., 3] > 0, 1, 1) & np.roll(q[..., 3] > 0, -1, 1))
    R['whole'] = a; R['legs'] = cut(a, on & legs & ~far & ((x < 62) | (y > 150))); R['hip'] = cut(R['legs'], y < 97 - np.abs(x - 51.5) * .9); q = R['legs'][..., 3] > 0; nl = x < 50.4 - np.clip(y - 90, 0, 60) * .24; nw = x < np.where(y < 112, 56.5 - np.clip(y - 90, 0, 60) * .5, 50.4 - np.clip(y - 90, 0, 60) * .24); R['skinN'], R['skinF'] = Skin(solid(cut(a, q & nw & (y < 158))), ((47.5, 86), (39, 121), (34, 156)), K1), Skin(solid(cut(a, q & ~nl & (y < 157) & ((x > 45) | (y < 100)))), ((53, 86), (54, 121), (56.5, 156)), K1); t = cut(a, on & ~(head | hand | sleeve | far | legs | bow | block | string)); t[(x > 62) & (y < 150)] = 0; t[(y < 42) & (x > 44)] = 0; t[(y < 39) & (x < 34)] = 0; R['torsoRaw'] = t
    # 받은 그림을 게임 크기로 옮길 때 커졌던 머리·손을 2페이즈와 같은 비율로 다시 찍은 것(mend1.png). 자리는 원본 눈금 그대로다
    n = load('mend1'); no = n[..., 3] > 0; R['head'] = cut(n, no & (y < 43) & (x < 64)); hd = no & (y > 49) & (x < 62); R['nearHand'] = cut(n, hd); R['open'] = Part(R['nearHand'], (45, 63)); f = cut(n, no & (x > 68)); R['fist'] = Part(f, (79.5, 80.5))
    s = Sheet(99, 175, 0, 0, (0, 0)); g = cut(a, bow); s.poly(g, 'dba65c', (77, 72), (81, 72), (81, 90), (77, 90)); s.poly(g, 'a16833', (80, 72), (81, 72), (81, 90), (80, 90)); R['bow'] = Part(g, (79.5, 80.5), 1); g = rim(g, K1)
    b = cut(q0 := R['far'], (q0[..., 3] > 0) & (x < 57)); s.poly(b, K1, (56, 69), (69, 75), (69, 87), (62, 86), (56, 82)); s.poly(b, M1, (56, 71), (69, 77), (69, 82.6), (63, 81), (59, 76.6), (56, 76)); s.line(b, H1, (56.5, 70.5), (68.5, 76.5))
    def join(string_): o = b.copy(); [o.__setitem__(l[..., 3] > 0, l[l[..., 3] > 0]) for l in ([cut(a, string)] if string_ else []) + [g, f]]; return o
    R['far'], R['bare'] = join(True), join(False)
    return R
@lru_cache(None)
def upper1():
    """서 있는 그림에서 다리를 뺀 윗몸 한 장"""
    R = one(); o = np.zeros_like(R['legs'])
    for l in (torso1(), R['far'], R['head'], R['near'], R['nearHand']): m = l[..., 3] > 0; o[m] = l[m]
    return o
@lru_cache(None)
def torso1():
    """팔을 걷어 낸 몸통. 팔에 가려 있던 옆구리만 원본의 색면으로 채운다"""
    R = one(); a = R['torsoRaw'].copy(); s = Sheet(a.shape[1], a.shape[0], 0, 0, (0, 0)); b = s.new()
    s.poly(b, K1, (33, 40), (29, 43), (25, 47), (24, 53), (25, 60), (28, 67), (32, 74), (36, 79), (50, 80), (57, 80), (56, 72), (54.5, 62), (52.4, 55), (48.6, 48), (45, 42), (43, 41))
    s.poly(b, M1, (32.5, 43), (28.5, 45.5), (27.5, 52), (29.5, 58), (33.5, 61), (35.5, 55), (38.5, 51), (36, 46)); s.poly(b, M1, (41, 56), (45, 57), (48, 63), (47, 69), (44, 64)); s.poly(b, M1, (31, 64), (35.5, 63), (40.5, 70), (39, 75), (35, 74.5))
    s.line(b, H1, (30.5, 42.5), (26.5, 46.5), (25.5, 48.5), (25.5, 53.5), (26.5, 59.5), (29.5, 66.5), (33.5, 73.5), (36.5, 77.5)); m = a[..., 3] > 0; b[m] = a[m]; return b
def limb(s, a, J, w, K, flat, edge=None, cap=False, tip=.5, front=False):
    """소매나 바지통 하나. J = 마디(어깨·팔꿈치·손목), w = 마디마다의 반폭. 검은 그늘을 깔고 flat = [(마디, 색, (u, v)...)] 의 색면을 얹는다. edge = [(마디, 색, (u, v)...)] 는 한 칸 선"""
    g = [seg(A, B, p, q, front) for A, B, p, q in zip(J, J[1:], w, w[1:])]; m = np.zeros(s.gx.shape, bool)
    for i, f in enumerate(g): m |= s.poly(a, K, f(0, 1), f(.5, 1.05), f(1, 1), f(1, -1), f(.5, -1.07), f(0, -1))
    if cap: f, r = g[0], min(1.2, w[0] / np.hypot(*(V(*J[1]) - V(*J[0])))); m |= s.poly(a, K, f(.1, 1), f(0, 1), f(-.45 * r, .82), f(-.8 * r, .35), f(-.82 * r, -.25), f(-.5 * r, -.8), f(0, -1), f(.1, -1))
    for i in range(1, len(g)):                                                   # 꺾인 자리는 뾰족한 모서리로 잇는다
        E = V(*J[i]); b = E - (V(*J[i - 1]) + V(*J[i + 1])) / 2; h = np.hypot(*b); q = [g[i - 1](1, 1), g[i - 1](1, -1), g[i](0, 1), g[i](0, -1)] + ([tuple(E + b / h * w[i] * (1 + (tip if front else .08) * min(1, h / 8)))] if h > .8 else []); c = sum(V(*p) for p in q) / len(q); q.sort(key=lambda p: np.arctan2(p[1] - c[1], p[0] - c[0])); m |= s.poly(a, K, *q); m |= s.poly(a, K, *[tuple(E + V(np.cos(t), np.sin(t)) * w[i] * 1.02) for t in np.arange(8) * np.pi / 4 + .39]) if not front else m
    for i, c, *q in flat: b = inside(s.gx, s.gy, [g[i](*p) for p in q]) & m; a[b] = (*hx(c), 255)
    for i, c, *q in edge or (): s.line(a, c, *[g[i](*p) for p in q], on=m)
    return g
# ── 2페이즈: 원본에서 떼어 낸 조각 ──
K2, M2, N2, O2 = '0e080d', '2f1c34', '38233d', 'df8c1e'
BOW2 = {4: (141, 148), 5: (139, 150), 6: (138, 150), 7: (137, 151), 8: (137, 151), 9: (136, 151), 10: (135, 142), 11: (135, 142), 12: (135, 140), 13: (134, 140), 14: (134, 140), 15: (134, 140), 16: (135, 141), 17: (135, 141), 18: (136, 142), 19: (136, 142), 20: (137, 142), 21: (137, 143), 22: (137, 143), 23: (138, 144), 24: (139, 143), 25: (139, 144), 26: (140, 145), 27: (140, 145), 28: (140, 146), 29: (141, 146), 30: (141, 147), 31: (141, 148), 32: (142, 148), 33: (142, 149), 34: (143, 150), 35: (144, 150), 36: (144, 151), 37: (144, 151), 38: (144, 151), 39: (145, 152), 40: (145, 152), 41: (146, 153), 42: (146, 153), 43: (146, 154), 44: (146, 154), 45: (147, 154), 46: (147, 155), 47: (147, 156), 48: (147, 156), 49: (148, 157), 50: (148, 157), 51: (147, 158), 52: (147, 158), 53: (147, 158), 54: (147, 158), 55: (147, 158), 56: (148, 158), 57: (148, 158), 58: (147, 157), 59: (147, 155), 60: (147, 155), 61: (146, 155), 62: (145, 153), 63: (144, 153), 64: (144, 154), 65: (144, 154), 66: (144, 154), 67: (145, 154), 68: (145, 153), 69: (146, 152), 70: (146, 152), 71: (146, 153)}
def fill(a, hole):
    """빈 자리를 가장 가까운 이웃 도트로 메운다"""
    a = a.copy(); hole = hole.copy()
    while hole.any():
        done = np.zeros_like(hole)
        for ax, d in ((1, 1), (0, 1), (0, -1), (1, -1)): j = np.roll(a, d, ax); ok = hole & ~done & ~np.roll(hole, d, ax) & (j[..., 3] > 0); a[ok] = j[ok]; done |= ok
        if not done.any(): a[hole] = 0; break
        hole &= ~done
    return a
@lru_cache(None)
def two():
    a = load('ref2'); b = load('clean2'); y, x = yx(a); on = a[..., 3] > 0; R = {}; iy, ix = y.astype(int), x.astype(int)
    skin, white, dark = col(a, 'fcc59f', 'f8d4b6', 'e6a179', 'bd755a'), col(a, 'fcf3dc', 'c59996'), col(a, '0e080d', '2a0e0c'); edge = on & grow(~on)
    bow = np.zeros_like(on)
    for r, (p, q) in BOW2.items(): bow[r, p:q] = on[r, p:q]
    bow |= on & (y > 83) & (x > 139) & ~((y < 89) & (x < 146)) & (y < 153); bow |= on & (y > 130) & (y < 153) & (x > 133.5) & (x < 140); out = grow(~bow) & bow; bow_in = bow & ~(dark & out)
    fist = inside(x, y, [(143, 70), (157, 70), (157, 84), (146, 84), (146, 87), (139, 87), (139, 73)]) & on & ~(bow_in & (y < 72)) & (col(a, 'fcc59f', 'f8d4b6', 'e6a179', 'bd755a', 'fcf3dc', 'c59996') | dark)
    fist &= ~((x > 146) & (y > 83)); bow_in &= ~fist; R['bow'], R['fist'] = Part(cut(b, bow_in), (149.5, 77.5), 1), Part(cut(b, fist), (149.5, 77.5))
    string = (x > 135) & (x < 137) & (y > 17) & (y < 134) & ~((x > 136) & col(a, 'a4550d', 'ca721c') & False)
    hand = grow8((skin | white) & (x > 66) & (x < 80) & (y > 44) & (y < 73)) & on & (x < 80) & ~col(a, 'df8c1e', 'f3b011'); hand &= ~((y > 70) & (x < 67)); R['nearHand'] = cut(b, hand); R['open'] = Part(R['nearHand'], (71.5, 66))
    sleeve = inside(x, y, [(69, 72), (72, 70), (75.4, 66), (78, 66), (79, 72), (83, 76), (84, 70), (83, 62), (85, 59), (92, 57), (95, 60), (97, 64), (97, 70), (95, 77), (91, 84), (87, 89), (83, 92), (79, 86), (74, 78), (69, 75)]) & on & ~hand; R['near'] = cut(b, sleeve)
    head = on & inside(x, y, [(76, 10), (122, 10), (122, 35), (121.2, 47), (116, 52), (110.6, 50.4), (107, 50), (106, 52.4), (100, 51), (94, 49.6), (91, 56), (86, 56), (82, 52), (77, 47)]); R['head'] = cut(b, head)
    wn = on & ~hand & ~sleeve & ~head & ((x < 68) | ((x < 88) & (y < 96) & (y > 44))) & (y < 96) & ~((y > 88) & (x > 80)); R['wingN'] = solid(cut(b, wn))
    farm = on & inside(x, y, [(118, 58), (125, 61), (133, 72), (140, 73), (146, 73), (146, 88), (138, 88), (126, 84), (119.4, 76)]) & ~bow & (x > 119)
    wf = on & (x > 115) & (y < 73) & ~head & ~farm & ~fist & ~bow & ~string & ~inside(x, y, [(100, 52), (114, 52), (120, 59), (121, 73), (100, 73)]); hole = (bow | (string & (y < 73)) | (farm & (y < 70)) | (fist & (y < 70))) & inside(x, y, [(121, 36), (134, 26), (139, 24), (147, 22), (158, 14), (159, 24), (154, 45), (147, 54), (141, 64), (138, 70), (122, 70), (118, 56)])
    R['wingF'] = solid(fill(solid(cut(b, wf & ~hole)), hole & ~(wf & ~hole)))
    rest = on & ~(bow | fist | (string & ((y < 60) | (y > 73))) | hand | sleeve | head | wn | farm | wf) & ((x < 134) | (y > 155))
    tail = rest & inside(x, y, [(40, 95), (78, 92), (90, 88), (96, 83), (101, 83), (104, 90), (101, 97), (98.4, 103), (96, 112), (94, 124), (93, 134), (88, 137), (70, 146), (50, 162), (40, 162)])
    legs = rest & (y > 87) & ~tail & ~inside(x, y, [(118, 80), (122, 88), (134, 88), (134, 124), (126, 118), (123, 104), (120, 94)]); R['tail'], R['legs'] = cut(b, tail), cut(b, legs); R['torsoRaw'] = cut(b, rest & ~tail & ~legs)
    R['whole'] = cut(b, on & ~wn & ~(wf & ~hole)); R['far'] = cut(b, (farm | fist | bow | string) & on & (y < 153)); q = cut(R['far'], ~((x > 134) & (x < 138) & (y > 17) & (y < 134) & ~bow)); g2 = np.zeros_like(on); g2[73:88, 134:138] = True; R['bare'] = fill(q, g2 & (q[..., 3] == 0) & (a[..., 3] > 0)); sh = legs & (y > 158); R['shoeN'], R['shoeF'] = Part(cut(b, sh & (x < 100)), (91, 163)), Part(cut(b, sh & (x > 110)), (124, 163)); R['hip'] = cut(b, legs & (y < 112 - np.abs(x - 110) * .9)); nl = x < 109.5 - np.clip(y - 100, 0, 60) * .1; red = (a[..., 0].astype(int) - a[..., 2] > 55) & (y < 158); lg = legs & ~red & (y < 165) & (y > 92); R['skinN'], R['skinF'] = Skin(solid(cut(b, lg & nl)), ((104, 99), (98, 131), (92, 163)), K2), Skin(solid(cut(b, lg & ~nl & ((x > 113.5) | (y < 108)))), ((115, 99), (120, 131), (124, 163)), K2); return R

@lru_cache(None)
def torso2():
    a = two()['torsoRaw']; s = Sheet(a.shape[1], a.shape[0], 0, 0, (0, 0)); b = s.new()
    s.poly(b, K2, (94, 56), (89, 59), (86.4, 63), (86.4, 69), (89, 75), (94, 81), (99, 88), (112, 89), (119, 88), (119, 70), (104, 58)); s.poly(b, M2, (91, 62), (88.6, 66), (91, 72.6), (95.6, 77), (97, 70), (96, 63)); s.poly(b, N2, (98, 74), (96.6, 78), (101, 84), (104, 82))
    s.line(b, 'eda328', (93.5, 58.5), (89.5, 60.5), (87.5, 63.5)); s.line(b, O2, (87.5, 63.5), (87.5, 68.5), (90.5, 75.5), (95.5, 81.5)); m = a[..., 3] > 0; b[m] = a[m]; return b

class Look:
    """한 페이즈의 몸: 원본 조각, 마디 자리(원본 눈금), 색면"""
    def __init__(s, **k): s.__dict__.update(k)
def flats(M, H, trim=None, tk=(.3, 1)):
    """소매의 색면. 원본의 주름처럼 검은 쐐기가 바탕을 파고든다"""
    up = [(0, M, (0, .8), (.9, .8), (1, .2), (.75, -.15), (.6, .25), (.42, -.3), (.2, -.1), (0, .2))]; lo = [(1, M, (.12, .3), (.06, .8), (1, .8), (1, -.3), (.72, -.5), (.55, 0), (.4, -.35), (.25, .1))]
    e = [(0, H, (.02, .84), (.86, .84))] + ([(1, trim, (.1, .84), (1, .84))] if trim else [])
    far = dict(flat=[(0, M, (0, .84), (1, .84), (1, -.38), (.84, -.55), (.66, -.2), (.55, -.5), (.36, -.25), (.2, .2), (0, .3))], edge=[(0, trim or H, (.16, .84), (1, .84))])
    fold = dict(flat=[(0, M, (-.12, .66), (.04, .84), (1, .84), (1, -.3), (.8, -.55), (.62, -.05), (.45, -.45), (.27, -.12), (.12, -.5), (-.06, -.3), (-.16, .2))], edge=[(0, trim or H, (-.1, .7), (.02, .84), (1, .84))], cap=True)
    return dict(two=dict(flat=up + lo, edge=e, cap=True, tip=.25), one=far, fold=fold, up=[(0, M, (.0, .8), (.95, .8), (1.05, .2), (.7, -.1), (.55, .3), (.35, -.35), (.12, -.2), (0, .1))])
def trousers(P):
    return [(0, P, (0, -.1), (0, .72), (.6, .78), (1, .4), (1, -.15), (.8, -.4), (.4, -.15)), (1, P, (.1, .3), (.34, .3), (.62, .02), (1, .08), (1, -.74), (.5, -.72), (.12, -.55))], [(0, P, (0, .05), (0, .8), (1, .8), (1, .15), (.72, .32), (.4, 0)), (1, P, (.02, .1), (.02, .8), (.5, .78), (1, .78), (1, -.1), (.66, -.2), (.36, .2), (.2, -.25))]
def phase(n):
    if n == 1: return Look(n=1, gr=10, op=14, wf=(7.2, 6.6, 5.6), wn=(7.4, 6.6, 5.5), R=one(), body=torso1(), foot=(53, 169), K=K1, M=M1, SN=(31, 51), SF=(53, 54), PV=(46, 51.5), wy=80, hip=(48, 86), sole=(169, 168), pants=trousers(P1), sl=flats(M1, H1), open=((45, 63), 35), nock=(-13, 50), line='f0c76d', arrow=('fbeee5', 'f0c76d', 'cb914e'), tip=(63.5, 51.5), tw=(88, 42), pel=(46, 80), neck=(42, 41))
    return Look(n=2, gr=12, op=20, wf=(7.2, 6.9, 6.3), wn=(7.4, 6.8, 6.2), R=two(), body=torso2(), foot=(113, 183), K=K2, M=M2, SN=(91.5, 65), SF=(116, 67), PV=(107, 65), wy=90, hip=(110, 99), sole=(183, 182), pants=trousers(M2), sl=flats(M2, M2, O2), open=((71.5, 66), 98), nock=(-14, 58), line='fbea74', arrow=('fdfac2', 'fad847', 'd60c1e'), tip=(79.5, 50.5), tw=(96, 60), pel=(107, 91), neck=(102, 52))
LOOK = lru_cache(None)(phase)

# ── 활 ──
BEND = 17
def flex(k):
    """시위를 당기면 활대 끝이 뒤로 휜다"""
    return lambda u, v: (u + k * (np.maximum(0, np.abs(v) - 12) / 45) ** 2 * BEND, v * (1 + k * .09 * (np.abs(v) / 52) ** 2))
def nocks(c, at, deg, k):
    """시위가 걸리는 활대 양 끝"""
    (u, v), (f, d) = c.nock, D(deg); w = v
    for _ in range(4): w = v / (1 + k * .09 * (w / 52) ** 2)
    x = u - k * (max(0, w - 12) / 45) ** 2 * BEND; return [tuple(V(*at) + f * x - d * w), tuple(V(*at) + f * x + d * w)]
def string(s, c, a, at, deg, k=0., nock=None):
    p, q = nocks(c, at, deg, k); s.line(a, c.line, p, nock or tuple((V(*p) + V(*q)) / 2), q)
def stave(s, c, a, at, deg, k=0.): b = rim(s.turn(c.R['bow'], at, deg, flex(k)), c.K); m = b[..., 3] > 0; a[m] = b[m]
def arrow(s, c, a, n, deg, L, feather=True):
    """시위에 메긴 화살: 금빛 살대, 앞의 촉, 뒤의 깃"""
    f, d = D(deg); n = V(*n); b = s.new(); C = c.arrow; P = lambda x, y: tuple(n + f * x + d * y)
    s.line(b, C[1], P(0, 0), P(L, 0)); s.poly(b, C[0], P(L - 1, -2.6), P(L + 6, 0), P(L - 1, 2.6), P(L + .6, 0))
    if feather: s.poly(b, C[0], P(1.5, -.4), P(4, -3), P(10, -3), P(8.5, -.4)); s.poly(b, C[2], P(1.5, .6), P(4, 3.2), P(10, 3.2), P(8.5, .6))
    s.line(b, C[1], P(0, 0), P(L, 0)); rim(b, c.K); m = b[..., 3] > 0; a[m] = b[m]

# ── 몸 ──
def pivot(c, ang):
    """겨눌 때 당긴 손이 오는 중심. 1페이즈는 높이 겨눌수록 가슴 쪽으로 내려서 손이 턱과 입을 가리지 않는다"""
    u = max(0., ang - 6) / 40 if c.n == 1 else 0; return V(*c.PV) + V(1.5 * u, 6.5 * u)
def ik(a, b, l1, l2, side=1):
    a, b = V(*a), V(*b); d = b - a; L = min(np.hypot(*d), l1 + l2 - .05); d /= np.hypot(*d) + 1e-6; h = (l1 * l1 - l2 * l2 + L * L) / (2 * L); return tuple(a + d * h + V(d[1], -d[0]) * side * np.sqrt(max(0, l1 * l1 - h * h)))
def leg(s, c, hip, foot, deg=0, near=True, side=1):
    """바지 한 통과 구두. 원본의 다리를 휘어 찍는다. foot = 발목 자리, deg = 발끝을 든 각도(+)"""
    k = c.R['skinN' if near else 'skinF']; hip, foot = V(*hip), V(*foot); d = foot - hip; L = np.hypot(*d); full = sum(k.l) - .3
    if L > full: hip = foot - d / L * full                                                                    # 다리는 늘어나지 않는다
    kn = ik(hip, foot, *k.l, side); s.over(rim(s.turn(c.R['shoeN' if near and c.n == 1 else 'shoeF'], tuple(foot), deg), c.K)); s.over(rim(k.put(s, [hip, kn, tuple(foot)]), c.K))          # 2페이즈의 왼발은 원본에서 바깥을 향한다. 움직일 때는 두 발끝이 모두 가는 쪽을 본다
def step(c, x, lift, deg, near):
    """발목 자리: 발끝·뒤꿈치가 바닥에 닿게 맞춘다"""
    g = c.sole[0 if near else 1]; f, d = D(deg); lo = max((f * a + d * (12 if c.n == 1 else 18))[1] for a in ((-6, 19) if c.n == 2 else (-6, 8) if near else (-6, 15))); return (c.hip[0] + x, g - lift - lo)
def hand(s, c, at, deg, kind='fist'):
    """at = 소매 끝. 주먹(fist)이나 편 손(open)을 그 각도로"""
    f, _ = D(deg); b = s.turn(c.R['fist'], tuple(V(*at) + f * c.gr), deg) if kind == 'fist' else s.turn(c.R['open'], tuple(V(*at) + f * 3), deg - c.open[1]); s.over(b)
FLY = dict(rise=((-9, 62, -58), (-1, 64, -50)), trail=((-34, 53, -86), (-27, 58, -78)), reach=((-15, 58, -30), (6, 61, -16)))
def fly(s, c, dx=0, dy=0, kind='rise'):
    """날개로 떠 있을 때의 다리. 날개가 어깨를 들어 올리므로 몸은 어깨에 매달리고, 힘을 뺀 두 다리는 모인 채 곧게 늘어진다.
    rise = 오를 때(발끝이 아래로 늘어진다) · trail = 앞으로 날 때(다리가 뒤로 흐른다) · reach = 내려설 때(무릎이 풀리고 발바닥이 바닥을 찾는다)"""
    h = V(*c.hip) + V(dx, dy); (nx, ny, na), (fx, fy, fa) = FLY[kind]; leg(s, c, tuple(h + V(4.4, 0)), tuple(h + V(4.4 + fx, fy)), fa, False); s.stamp(s.a, c.R['hip'], dx, dy); leg(s, c, tuple(h + V(-3, 0)), tuple(h + V(-3 + nx, ny)), na, True)
def smear(s, c, at, a0, a1, r0=46, r1=74, back=0):
    """활이 지나간 자리: a0 에서 a1(도)까지 뒤로 갈수록 가늘어지는 초승달"""
    at = V(*at); n = 22; C = c.arrow
    for col_, q0, q1, h0 in ((C[2], r0, r1, 0), (C[1], r0 + 6, r1, .22), (C[0], r1 - 8, r1 - 1, .5)):
        P, Q = [], []
        for i in range(n + 1):
            u = h0 + (1 - h0) * i / n; f, _ = D(a0 + (a1 - a0) * u); w = ((u - h0) / (1 - h0)) ** .8; P.append(tuple(at + f * q1)); Q.append(tuple(at + f * (q1 - (q1 - q0) * w)))
        a = s.new(); s.poly(a, col_, *P, *Q[::-1]); (s.under if back else s.over)(a)
def body(s, c, dx=0, dy=0, lean=0, sway=0, far='orig', near='orig', legs='orig', bow=None, hands=(0, 0), chin=(0, 0), feet=None, i=0, arc=None, wind=None):
    """장면 하나. lean = 어깨가 앞으로 밀린 칸 수, sway = 옷자락 끝이 밀린 칸 수. far, near = (팔꿈치, 소매 끝, 손의 각도, 손 모양)을 어깨에서 센 칸으로. legs = ((가까운 발 x, 들기, 각도), (먼 발 …))"""
    R = c.R; L = lambda y: lean * max(0., (c.wy - y) / 40.); T = lambda y: sway * (max(0., y - c.tw[0]) / c.tw[1]) ** 1.2; P = {}; o = V(dx, dy)
    P['back'] = tuple(V(*c.SN) + o + V(L(c.SN[1]), 0)); SN, SF = V(*c.SN) + o + V(L(c.SN[1]), 0), V(*c.SF) + o + V(L(c.SF[1]), 0); g = None
    if wind is not None: s.over(rim(s.turn(skirt(c.n), (99 + dx + L(96), 96 + dy), wind), c.K))
    elif c.n == 2: s.stamp(s.a, R['tail'], dx, dy, T)
    if far in ('orig', 'bare'): s.stamp(s.a, R['bare' if far == 'bare' else 'far'], dx + L(c.SF[1] + 14), dy)
    elif far:
        if len(far) > 3: SF = SF + V(*far[3])                                                               # 등 뒤로 돌린 팔은 어깨도 뒤로 간다
        E, W, deg = V(*far[0]) + SF, V(*far[1]) + SF, far[2]; f, _ = D(deg); g = W + f * c.gr; a = s.new(); q = E - SF; h = max(0., q[1] / np.hypot(*q)) ** 3 if c.n == 1 else 0; limb(s, a, [tuple(SF + V(-5, 1.5) * h), tuple(E), tuple(W)], c.wf, c.K, **c.sl['two']); s.over(a); P['grip'] = tuple(g)          # 늘어뜨린 먼 팔은 가슴 뒤에서 나온다
    if bow and not bow.get('front'): draw_bow(s, c, g, **{k: v for k, v in bow.items() if k != 'front'})
    if far and far not in ('orig', 'bare'): s.over(s.turn(R['fist'], tuple(g), far[2]))
    if feet: (n, a_), (fr, b_) = feet; h = V(*c.hip) + o; leg(s, c, tuple(h + V(3.6, -1)), fr, b_, False); s.stamp(s.a, R['hip'], dx, dy); leg(s, c, tuple(h + V(-1.6, 1)), n, a_, True)
    elif legs in FLY: fly(s, c, dx, dy, legs)
    elif legs == 'orig': s.stamp(s.a, R['legs'], dx if not dy else 0, 0)
    elif legs: (n, fr), h = legs, V(*c.hip) + o; leg(s, c, tuple(h + V(3.6, -1)), step(c, *fr, False), fr[2], False); s.stamp(s.a, R['hip'], dx, dy); leg(s, c, tuple(h + V(-1.6, 1)), step(c, *n, True), n[2], True)
    s.stamp(s.a, c.body, dx, dy, lambda y: L(y) + (T(y) if c.n == 1 else 0)); s.stamp(s.a, R['head'], dx + L(c.PV[1] - 14) + chin[0], dy + chin[1])
    if bow and bow.get('front'): draw_bow(s, c, g, **{k: v for k, v in bow.items() if k != 'front'}); s.over(s.turn(R['fist'], tuple(g), far[2]))
    if arc: smear(s, c, SF, *arc)
    if near == 'orig': k = dx + L(c.SN[1]); s.stamp(s.a, R['near'], k, dy); s.stamp(s.a, R['nearHand'], k + hands[0], dy + hands[1]); P['hand'] = tuple(V(*c.tip) + V(k + hands[0], dy + hands[1]))
    elif near:
        E, W = V(*near[0]) + SN, V(*near[1]) + SN; a = s.new(); limb(s, a, [tuple(SN), tuple(E), tuple(W)], c.wn, c.K, **c.sl['two']); s.over(a); hand(s, c, tuple(W), near[2], near[3]); P['hand'] = tuple(W + D(near[2])[0] * (c.gr + 2 if near[3] == 'fist' else c.op))
    return P
def draw_bow(s, c, g, deg=0, k=0., nock=None, line=True):
    a = s.new()
    if line: string(s, c, a, tuple(g), deg, k, nock)
    stave(s, c, a, tuple(g), deg, k); s.over(a)

def do_idle(s, c, i=0):
    """서 있기. 원본 그림 그대로이고, 숨 쉴 때 허리 위만 한 칸 내려온다"""
    q, w = [(0, 0), (1, 0), (1, -1), (0, -1)][i]; a = c.R['whole'] if c.n == 2 else upper1(); y, x = yx(a); up = cut(a, (a[..., 3] > 0) & (c.R['legs'][..., 3] == 0)) if c.n == 2 else a; t = c.R['tail'][..., 3] > 0 if c.n == 2 else (y > c.tw[0]) & (x < 46)
    if c.n == 2: s.stamp(s.a, cut(up, t), 0, q, lambda r: w * (max(0., r - c.tw[0]) / c.tw[1]) ** 1.2); s.stamp(s.a, c.R['legs']); up = cut(up, (up[..., 3] > 0) & ~t)
    else:
        s.stamp(s.a, c.R['legs'])
        if w: s.stamp(s.a, cut(up, t), 0, q, lambda r: w * (max(0., r - c.tw[0]) / c.tw[1]) ** 1.2); up = cut(up, (up[..., 3] > 0) & ~t)
    s.stamp(s.a, up, 0, q); return dict(hand=(c.tip[0], c.tip[1] + q), grip=(c.foot[0] + 26.5, 80.5 + q) if c.n == 1 else (149.5, 77.5 + q), back=(c.SN[0], c.SN[1] + q))
def do_stand(s, c, i=0, near=None):
    q = [0, 1, 1, 0][i]; return body(s, c, dy=q, sway=[0, 0, -1, -1][i], near=near or ((-3, 23), (1, 40 - q), -86, 'fist'), i=i)
def do_ease(s, c, i=0):
    """시위에서 손을 내린다. 서 있기와 걷기 사이"""
    return body(s, c, dy=[0, 1][i], sway=[-1, -2][i], near=[((-5, 21), (8, 31), -28, 'open'), ((-4, 23), (1, 39), -72, 'fist')][i], i=i)
def do_turn(s, c, i=0):
    """돌아서기. 발을 모으고 옷자락이 뒤늦게 따라온다"""
    F = ((-7, 0, -10), (6, 0, 0)) if i else ((-9, 0, 0), (3, 2, -8)); return body(s, c, dy=[1, 1][i], sway=[9, 5][i], far=((3, 21), (13, 35), -52), bow=dict(deg=-26), near=((-1, 23), (6, 39), -66, 'fist'), legs=F)
GAIT, STRIDE = 20, 4                                                                    # 한 바퀴의 장수, 한 장에 나아가는 칸 수
def tread(c, k, near):
    """걸음의 k 번째 장에서 (발목 자리, 발끝 각도). 0 에서 뒤꿈치가 닿고, 12 에서 앞코가 떨어지고, 20 에 다시 닿는다. 디딘 동안 발은 바닥에 붙어 있다"""
    k %= GAIT; g = c.sole[0 if near else 1]; ball, heel, up = (18 if c.n == 2 else 8 if near else 12), -6, (12 if c.n == 1 else 18); x0 = c.hip[0] + (-3 if near else 3); flat = lambda j: x0 + 21 - STRIDE * j
    def on(j):
        d = float(np.interp(j, (0, 1, 2, 7, 8, 9, 10, 11, 12), (20, 9, 0, 0, -5, -13, -23, -34, -46))); f, w = D(d); q = heel if d > 0 else ball; return V(flat(j) + q, g) - f * q - w * up, d
    if k <= 12: P, d = on(k); return tuple(P), d
    (A, a0), (B, b0) = on(12), on(0); B = B + V(0, 0); u = (k - 12) / 8; e = u * u * (3 - 2 * u); h = float(np.interp(u, (0, .2, .4, .65, .85, 1), (0, 7, 9, 5, 2, 0))); P = A + (B - A) * V(e, u); return (P[0], P[1] - h), float(np.interp(u, (0, .2, .5, .8, 1), (a0, -52, -22, 8, b0)))
def do_walk(s, c, i=0, swing=1):
    """걷기. 두 발이 다 닿을 때 가장 낮고, 한 발로 설 때 가장 높다"""
    j = i % 10; q = [2, 2, 1, 1, 0, 0, 0, 0, 1, 1][j]; (n, a), (r, b) = tread(c, i + 10, True), tread(c, i, False); near = 'orig'
    if swing: t = -np.cos(i / GAIT * 2 * np.pi) * 15; _, d = D(-t); _, d2 = D(-t - 12); E = d * 23; near = (tuple(E), tuple(E + d2 * 17), -80 - t, 'fist')
    return body(s, c, dy=q, sway=[-3, -3, -2, -1, 0, 0, 0, -1, -2, -3][j], near=near, hands=(0, [0, 0, 0, -1, -1, -1, -1, 0, 0, 0][j]), feet=((n, a), (r, b)))
def do_wait(s, c, i=0):
    """활을 옆으로 내리고 선다. 객석 맨 뒷줄의 먼 모습에만 쓴다"""
    return body(s, c, dy=[0, 1, 1, 0][i], far=((6, 21), (14, 38), -66), bow=dict(deg=-30), near=((-3, 23), (-1, 41), -84, 'fist'))
R8 = [(21, 2, 10), (5, 0, 0), (-13, 0, -16), (-28, 9, -52), (-27, 31, -84), (-8, 34, -52), (13, 27, -8), (27, 14, 18)]
def do_run(s, c, i=0):
    """달리기. 옥상을 건너는 먼 모습에만 쓴다"""
    n, r = R8[i % 8], R8[(i + 4) % 8]; t = -np.cos(i / 8 * 2 * np.pi) * 30; _, d = D(-t); f2, d2 = D(-t + 62); E = d * 22; W = E + d2 * 17
    return body(s, c, dy=[3, 5, 1, -3][i % 4], lean=13, sway=[-15, -19, -22, -18][i % 4], far=((12, 15), (27, 22 + [0, 1, 0, -1][i % 4]), -16), bow=dict(deg=-24), near=(tuple(E), tuple(W), -30 - t, 'fist'), legs=((n[0] - 2, n[1], n[2]), (r[0] + 2, r[1], r[2])))
def do_aim(s, c, ang=0, k=1., arr=True, loose=0, air=0, i=0):
    """겨누기. ang = 위로 +, k = 당긴 정도 0..1. loose = 놓은 뒤의 장면, air = 공중에서(2 는 앞으로 날면서: 다리와 옷자락이 뒤로 흐른다)"""
    R = c.R; f, d = D(ang); le = -ang * .06 - (1.5 if loose == 1 else 0); H_ = lambda y: le * max(0., (c.wy - y) / 40.); SF_, SN_ = V(*c.SF) + V(H_(c.SF[1]), 0), V(*c.SN) + V(H_(c.SN[1]), 0); P = pivot(c, ang) + V(H_(c.PV[1]), 0); g = P + f * 38 - d * 5; n = g + f * (c.nock[0] - 26 * k); hd = P - f * (5 * loose - 1) - d * (5 - 2 * loose) if loose else n; bk = 0 if loose else k
    lo = ang * .62 if ang < 0 else ang * .8; ff, dd = D(lo); st = None if loose else tuple(n)
    if air == 2: s.over(rim(s.turn(skirt(2), (99, 96), -34 - 6 * i), c.K))
    elif c.n == 2: s.stamp(s.a, R['tail'])
    a = s.new(); limb(s, a, [tuple(SF_), tuple(g - f * (c.gr + .4))], (7.4, c.wf[2] + .3), c.K, **c.sl['one']); s.over(a)                               # 먼 팔
    if air and c.n == 2: fly(s, c, kind='rise' if air == 1 else 'trail')
    elif air: h = V(*c.hip); q = 2 if loose else 0; leg(s, c, tuple(h + V(3.6, -1)), step(c, 14, 15 - q, -20, False), -20, False); s.stamp(s.a, R['hip']); leg(s, c, tuple(h + V(-1.6, 1)), step(c, -19, 21 - q, -48, True), -48, True)
    else: s.stamp(s.a, R['legs'])
    s.stamp(s.a, c.body, 0, 0, H_); b = s.new(); string(s, c, b, tuple(g), ang, bk, st); s.over(b); s.stamp(s.a, R['head'], H_(c.PV[1] - 14))         # 시위는 얼굴 뒤로 지난다
    b = s.new(); stave(s, c, b, tuple(g), ang, bk); s.over(b)
    if arr and not loose: b = s.new(); arrow(s, c, b, tuple(n), ang, np.hypot(*(g - n)) + 7); s.over(b)
    s.over(s.turn(R['fist'], tuple(g), ang)); W = hd - ff * c.gr; E = hd - ff * 30 + dd * (1 + 2 * (1 - k)); a = s.new()                   # 가까운 팔: 위팔을 먼저, 접힌 팔뚝을 그 앞에
    limb(s, a, [tuple(SN_), tuple(E + ff * 2)], (7.6, 6.6), c.K, c.sl['up']); limb(s, a, [tuple(E), tuple(W)], (6.8, c.wn[2] + .2), c.K, **c.sl['fold']); s.over(a); s.over(s.turn(R['fist'], tuple(hd), lo)); return dict(tip=tuple(g + f * 13), grip=tuple(g), hand=tuple(hd), back=tuple(SN_))
def do_raise(s, c, ang=0, u=.5, back=0):
    """활을 들어 올리는(내리는) 도중. 서 있을 때의 자리와 겨눌 때의 자리 사이"""
    f, d = D(ang); le = -ang * .06; SF = V(*c.SF); g1 = pivot(c, ang) + f * 38 - d * 5 + V(le, 0); g0 = V(c.foot[0] + 26.5, 80.5) if c.n == 1 else V(149.5, 77.5); g = g0 + (g1 - g0) * u; dg = ang * u; f2, _ = D(dg); W = g - f2 * c.gr; E = ik(tuple(SF), tuple(W), 23, 17.5, -1)
    return body(s, c, lean=le * u, sway=-1 - 2 * back, far=(tuple(V(*E) - SF), tuple(W - SF), dg), bow=dict(deg=dg), near=('orig' if not back else ((-9, 18), (-1, 34), -58, 'open')), hands=(1, 0) if not back else (0, 0))
LUNGE = ((-23, 0, -26), (22, 0, 0))
def do_sweep(s, c, i=0):
    """활대 휘두르기: 낮추고, 등 뒤로 감고, 아래에서 앞으로 크게 긋고, 제힘에 몸이 딸려 간다"""
    if i == 0: return body(s, c, dy=4, lean=-3, sway=3, far=((0, 22), (-6, 38), -108, (-5, 0)), bow=dict(deg=-104), near=((2, 22), (16, 30), -14, 'open'), legs=((-12, 0, 0), (12, 0, 0)))
    if i == 1: return body(s, c, dy=7, lean=-7, sway=6, far=((-14, 17), (-30, 23), -160, (-9, 0)), bow=dict(deg=-158), near=((5, 21), (21, 25), 4, 'open'), legs=((-17, 0, 0), (13, 0, 10)))
    if i == 2: return body(s, c, dy=9, lean=3, sway=-3, far=((11, 20), (22, 33), -50), bow=dict(deg=-50, front=1), near=((-11, 17), (-23, 29), -132, 'fist'), legs=((-20, 0, -12), (20, 3, 12)), arc=(-172, -52))
    if i == 3: return body(s, c, dy=9, lean=10, sway=-12, far=((21, 8), (37, 11), -4), bow=dict(deg=-4, front=1), near=((-14, 13), (-28, 23), -146, 'fist'), legs=LUNGE, arc=(-122, -8, 52))
    if i == 4: return body(s, c, dy=7, lean=9, sway=-15, far=((19, -5), (32, -17), 42), bow=dict(deg=42, front=1), near=((-14, 13), (-27, 25), -140, 'fist'), legs=LUNGE, arc=(-50, 34, 62))
    return body(s, c, dy=3, lean=2, sway=-10, far=((11, -13), (16, -30), 74), bow=dict(deg=76), near=((-12, 16), (-18, 32), -112, 'fist'), legs=((-13, 0, -24), (12, 0, 0)))
def do_chop(s, c, i=0):
    """되돌려 치기: 헛쳐서 머리 위로 올라간 활대를 등 뒤로 넘겼다가, 앞발을 크게 디디며 위에서 앞으로 내리긋는다. 끝에서는 활대가 바닥 가까이까지 내려가고 등이 굽는다"""
    if i == 0: return body(s, c, dy=2, lean=-4, sway=-4, far=((6, -16), (3, -34), 104), bow=dict(deg=112), near=((8, 18), (24, 20), 8, 'open'), legs=((-13, 0, -8), (11, 0, 0)))
    if i == 1: return body(s, c, dy=5, lean=-9, sway=4, far=((2, -17), (-9, -31), 142), bow=dict(deg=146), near=((9, 16), (25, 14), 18, 'open'), legs=((-18, 0, 0), (10, 5, 14)))
    if i == 2: return body(s, c, dy=5, lean=4, sway=9, far=((16, -11), (29, -23), 48), bow=dict(deg=44, front=1), near=((-10, 18), (-20, 31), -124, 'fist'), legs=((-20, 0, -14), (20, 2, 8)), arc=(150, 44, 50))
    if i == 3: return body(s, c, dy=9, lean=12, sway=11, far=((21, 6), (37, 9), -8), bow=dict(deg=-12, front=1), near=((-14, 13), (-28, 23), -146, 'fist'), legs=LUNGE, arc=(92, -14, 48))
    return body(s, c, dy=11, lean=14, sway=3, far=((16, 17), (28, 30), -48), bow=dict(deg=-44, front=1), near=((-14, 14), (-27, 26), -138, 'fist'), legs=LUNGE, arc=(24, -50, 62))
def do_spent(s, c, i=0):
    """헛치고 몸이 돌아가 등이 드러난 자세. 좌우를 뒤집어 쓴다. 0, 1 은 비틀거리며 버티는 장면"""
    if i == 0: return body(s, c, dy=5, lean=2, sway=10, far=((14, 11), (28, 20), -28), bow=dict(deg=-20), near=((-12, 16), (-21, 30), -122, 'fist'), legs=((-8, 5, -30), (15, 0, 0)))
    if i == 1: return body(s, c, dy=8, lean=8, sway=5, far=((10, 18), (20, 32), -50), bow=dict(deg=-34), near=((-9, 19), (-10, 36), -88, 'fist'), legs=((-17, 0, -10), (17, 0, 0)))
    q = [0, 1, 2, 1][i - 2]; return body(s, c, dy=6 + q, lean=9, sway=[-3, -1, 0, -2][i - 2], far=((8, 20), (15, 36 + q), -66), bow=dict(deg=-42), near=((-3, 22), (5, 38 + q), -74, 'fist'), legs=((-15, 0, -4), (16, 0, 0)))
def do_hurt(s, c, i=0):
    if i == 0: return body(s, c, dy=2, lean=-9, sway=8, far=((14, 12), (30, 18), -12), bow=dict(deg=24), near=((-14, 12), (-26, 25), -128, 'open'), legs=((-18, 0, 0), (12, 2, 16)))
    if i == 1: return body(s, c, dy=5, lean=-6, sway=3, far=((11, 17), (25, 27), -26), bow=dict(deg=2), near=((-10, 18), (-8, 35), -82, 'open'), legs=((-18, 0, 0), (12, 0, 0)))
    return body(s, c, dy=2, lean=-2, sway=-2, far=((8, 20), (21, 31), -34), bow=dict(deg=-4), near=((-5, 22), (4, 37), -60, 'open'), legs=((-14, 0, 0), (10, 0, 0)))
def do_hop(s, c, i=0):
    """훌쩍 뛰기: 0 몸을 낮춘다 · 1 바닥을 찬다 · 2 무릎을 접고 오른다 · 3 다리를 내린다 · 4 받아 앉는다 · 5 편다"""
    F = ((9, 18), (23, 28), -26); N = ((-10, 18), (-12, 35), -98, 'fist')
    if i == 0: return body(s, c, dy=9, lean=5, sway=3, far=F, bow=dict(deg=-14), near=((-12, 16), (-24, 28), -136, 'fist'), legs=((-13, 0, 0), (11, 0, 0)))
    if i == 1: return body(s, c, dy=-3, lean=3, sway=-3, far=((12, 14), (27, 21), -16), bow=dict(deg=-2), near=((-4, 23), (6, 37), -56, 'fist'), legs=((-18, 0, -44), (1, 5, -30)))
    if i == 2: return body(s, c, dy=-3, lean=4, sway=-10, far=((13, 13), (29, 18), -10), bow=dict(deg=6), near=((-13, 14), (-17, 31), -100, 'fist'), legs=((-20, 24, -48), (13, 20, -22)) if c.n == 1 else 'rise')
    if i == 3: return body(s, c, dy=-2, lean=1, sway=9, far=((13, 11), (29, 14), 2), bow=dict(deg=14), near=((-15, 11), (-28, 21), -142, 'open'), legs=((-13, 12, -32), (12, 6, -10)) if c.n == 1 else 'reach')
    if i == 4: return body(s, c, dy=11, lean=7, sway=6, far=F, bow=dict(deg=-18), near=((-11, 17), (-18, 33), -112, 'fist'), legs=((-16, 0, 0), (13, 0, 0)))
    return body(s, c, dy=4, lean=3, sway=1, far=((5, 21), (18, 32), -40), bow=dict(deg=-12), near=((-6, 22), (-2, 39), -84, 'fist'), legs=((-14, 0, 0), (10, 0, 0)))
def do_glide(s, c, i=0):
    """미끄러지듯 난다. 다리와 옷자락이 뒤로 흐른다"""
    q = [0, 1][i]; return body(s, c, dy=q, lean=11, wind=-30 - 6 * i, far=((12, 15), (27, 23), -18), bow=dict(deg=-16), near=((-12, 17), (-20, 32), -118, 'fist'), legs='trail')
REACH = 28                                                                              # 편 손이 소매 끝에서 손가락 끝까지
def strum(s, c, y, k=0, deg=-8, lean=0, dy=0, sway=0, grip=0, buzz=0):
    """시위에 손끝을 건다. y = 원본에서 손끝의 높이, k = 시위를 당긴 칸 수"""
    X = (66.5 if c.n == 1 else 136) + lean * .5; hd = V(X - k - 2, y + dy); f, _ = D(deg); SN = V(*c.SN) + V(lean * max(0., (c.wy - c.SN[1]) / 40.), dy); W = hd - f * (c.op + 1); E = ik(tuple(SN), tuple(W), 23, 17.5, -1)
    P = body(s, c, dy=dy, lean=lean, sway=sway, far='bare', near=(tuple(V(*E) - SN), tuple(W - SN), deg, 'open')); P['pull'] = tuple(hd)
    b = s.new(); T, B = ((66, 31), (66, 131)) if c.n == 1 else ((135.5, 18), (135.5, 134)); o = V(lean * max(0., (c.wy - c.SF[1] - 14) / 40.), dy); s.line(b, c.line, tuple(V(*T) + o), tuple(hd) if k else tuple(V(X, y + dy)), tuple(V(*B) + o))
    if buzz:
        for z in (-buzz, buzz): s.line(b, c.arrow[2 if c.n == 1 else 1], tuple(V(*T) + o), tuple(V(X + z, (T[1] + B[1]) / 2 + dy)), tuple(V(*B) + o))
    s.under(b); return P
def do_pluck(s, c, i=0):
    """꽂힌 화살의 현을 튕긴다: 0 손끝을 건다 · 1 당긴 채 멈춘다 · 2 놓는다 · 3 손을 거둔다"""
    if i == 0: return strum(s, c, c.SN[1] + 14, 0, 4)
    if i == 1: return strum(s, c, c.SN[1] + 16, 8, 0, lean=-2, dy=1, sway=1)
    if i == 2: return strum(s, c, c.SN[1] + 8, 16, 14, lean=-3, sway=-3, buzz=2)
    return body(s, c, dy=0, lean=-2, sway=-3, near=((-10, 19), (3, 17), 8, 'open'))
def do_lyre(s, c, i=0):
    """활을 리라처럼 안고 위에서 아래로 한 번에 훑는다. 0 숨을 고른다 · 1 맨 윗줄에 손끝을 건다 · 2, 3 훑어 내린다 · 4 팔을 활짝 편다 · 5 울림을 듣는다"""
    if i == 0: return strum(s, c, c.SN[1] + 6, 0, 16, lean=-1)
    if i == 1: return strum(s, c, c.SN[1] + 2, 7, 22, lean=-4, dy=1, sway=3)
    if i == 2: return strum(s, c, c.SN[1] + 22, 5, -10, lean=1, dy=1, sway=-2, buzz=2)
    if i == 3: return strum(s, c, c.SN[1] + 42, 0, -44, lean=4, dy=2, sway=-5, buzz=3)
    if i == 4: return body(s, c, dy=0, lean=-4, sway=-9, near=((-16, 11), (-31, 3), 154, 'open'))
    return body(s, c, dy=1, lean=-3, sway=-4, near=((-16, 13), (-30, 9), 166, 'open'))
def do_catch(s, c, i=0):
    """돌아온 화살을 가슴 앞에서 움켜쥔다. 받은 충격으로 어깨가 밀린다"""
    return body(s, c, dy=[2, 1, 0][i], lean=[-6, -3, -1][i], sway=[6, 2, 0][i], near=[((-9, 19), (6, 13), 24, 'fist'), ((-7, 20), (9, 17), 14, 'fist'), ((-6, 21), (9, 22), 2, 'fist')][i])
def do_call(s, c, i=0):
    """두 팔을 벌린다"""
    q = [0, 1][i]; return body(s, c, dy=q, lean=-3, sway=-4 - 2 * i, far=((13, 9), (29, 5), 16), bow=dict(deg=20), near=((-14, 10), (-29, 4 - q), 158, 'open'), i=i)
def do_sky(s, c, i=0):
    """해를 겨눈다: 0 활을 든다 · 1 당긴다 · 2 가득 당긴다 · 3 놓는다"""
    if i == 0: return body(s, c, dy=1, lean=-2, sway=2, far=((14, 2), (27, -9), 44), bow=dict(deg=42), near='orig')
    k = [0, .5, 1, 0][i]; dg = 72; f, d = D(dg); SF = V(*c.SF) + V([-3, -4, -5, -6][i], 0); W = V(*c.SF) + V(21, -29); g = W + f * c.gr; n = g + f * (c.nock[0] - 26 * k); SN = V(*c.SN) + V(-4, 0); w = n - V(11, -4); E = ik(tuple(SN), tuple(w), 23, 17.5, -1)
    P = body(s, c, lean=-5, sway=[0, 3, 5, -9][i], far=((13, -13), (21, -29), dg), bow=dict(deg=dg, k=k, nock=tuple(n) if k else None), near=(tuple(V(*E) - SN), tuple(w - SN), 20, 'fist') if i < 3 else ((-15, 12), (-30, 20), -150, 'open'))
    if i < 3: b = s.new(); arrow(s, c, b, tuple(n), dg, np.hypot(*(g - n)) + 7); s.under(b)
    P['tip'] = tuple(g + f * 13); return P
def do_drag(s, c, i=0):
    """해에 건 현을 어깨에 메고 끈다. 해는 등 뒤 위쪽에 있다. 0~11 은 한 걸음씩 버티며 끄는 걸음(앞발로 딛고, 뒷발로 바닥을 민다) · 12, 13 은 두 발을 박고 버틴다 · 14 는 현이 끊겨 앞으로 쏠린다"""
    far = ((12, 17), (25, 26), -24)
    if i == 14: return body(s, c, dy=9, lean=17, sway=-12, far=((15, 14), (30, 20), -14), bow=dict(deg=-4), near=((10, 20), (25, 28), -18, 'open'), legs=((-22, 4, -40), (17, 0, 0)))
    if i >= 12: q = i - 12; return body(s, c, dy=7 + q, lean=15, sway=-4 - q, far=far, bow=dict(deg=-18), near=((1, 23), (12, 11 + q), 48, 'fist'), legs=((-31, 0, -30), (16, 0, 0)))
    u = i / 12; heave = [2, 1, 0, 0, 1, 2][i % 6]; F = []
    for near in (True, False):                                                                              # 디딘 발은 바닥에 박힌 채 뒤로 밀려나고, 든 발은 낮고 빠르게 앞으로 나온다
        k = (u + (.5 if near else 0)) % 1; x0 = -3 if near else 3
        if k < .68: v = k / .68; F.append((x0 + 17 - 48 * v, 0, float(np.interp(v, (0, .55, 1), (0, 0, -44)))))
        else: v = (k - .68) / .32; e = v * v * (3 - 2 * v); F.append((x0 - 31 + 48 * e, 9 * np.sin(v * np.pi) ** .8, float(np.interp(v, (0, .5, 1), (-44, -26, 4)))))
    return body(s, c, dy=6 + heave, lean=14 + heave, sway=-5 - heave, far=far, bow=dict(deg=-18), near=((1, 23), (12, 11), 48, 'fist'), legs=tuple(F))

def flap(a, root, side, amp, sweep=0.):
    """날개를 열마다 위아래로 밀어 퍼덕인다. 도트는 그대로 두고 자리만 옮긴다. amp = 끝이 올라가는(-)·내려가는(+) 칸 수"""
    o = np.zeros_like(a); H, W = a.shape[:2]
    for x in range(W):
        u = max(0., (root - x) * side); k = int(round(amp * (u / 60.) ** 1.35))
        if abs(k) < H: o[max(0, k):H + min(0, k), x] = a[max(0, -k):H - max(0, k), x]
    return o
@lru_cache(None)
def wing_root():
    """팔에 가려 있던 가까운 날개의 뿌리"""
    a = two()['wingN']; s = Sheet(a.shape[1], a.shape[0], 0, 0, (0, 0)); b = s.new(); s.poly(b, K2, (62, 46), (70, 47), (80, 51), (88, 55), (94, 62), (93, 74), (88, 84), (80, 92), (74, 94), (64, 92))
    for i in range(6): r, t = V(91 - i * .6, 57 + i * 3.4), V(67 + i * 3.2, 71 + i * 4); f = seg(r, t, 2.6, 2.2); s.poly(b, '3f161c' if i % 2 else '5f2223', f(.04, .5), f(.4, .9), f(.86, .8), f(1.04, 0), f(.8, -.7), f(.2, -.5)); s.line(b, '7d3327', f(.3, .9), f(.86, .85))
    for i in range(3): f = seg((90, 57 + i * 2), (66, 50 + i * 7), 2.8, 2.6); s.poly(b, '3f161c', f(.1, .4), f(.5, .9), f(1, .7), f(1, -.5), f(.4, -.5)); s.line(b, '7d3327', f(.2, .9), f(1, .8))
    m = a[..., 3] > 0; b[m] = a[m]; return b
def do_wings(s, c, near=0., far=0., cutoff=None):
    """두 날개. 팔에 가려 있던 뿌리까지 그린다. cutoff = 어깨에서 이만큼 떨어진 깃까지만(펼쳐지는 도중)"""
    for a, x0, side, amp in ((c.R['wingF'], 118, -1, far), (wing_root(), 82, 1, near)):
        if cutoff is not None: y, x = yx(a); d = np.hypot((x0 - x) * side, (y - 54) * .8); a = cut(a, (a[..., 3] > 0) & (d < cutoff)); a = rim(a, c.K) if (a[..., 3] > 0).any() else a
        s.stamp(s.a, flap(np.pad(a, ((60, 60), (0, 0), (0, 0))), x0, side, amp), 0, -60)
    return {}

# ── 바닥에 가까운 자세 ──
@lru_cache(None)
def chest(n): c = LOOK(n); a = c.body.copy(); y, _ = yx(a); a[y > c.wy + 4] = 0; return Part(a, c.pel)
def slump(s, c, at, deg, far, near, legs, tail, chin=(0, 0), bow=None):
    """허리를 at 에 두고 윗몸을 deg 만큼 기울인다. 머리는 돌리지 않고 목 자리로만 옮긴다. 팔은 도화지의 자리(원본 눈금)로 준다"""
    f, d = D(deg); at = V(*at); P = {}; J = lambda p: at + f * (p[0] - c.pel[0]) + d * (p[1] - c.pel[1]); SN, SF, N = J(c.SN), J(c.SF), J(c.neck); a = s.new(); s.poly(a, c.K, *tail[0])
    for col_, q in tail[1]: s.poly(a, col_, *q)
    s.line(a, H1 if c.n == 1 else O2, *tail[2]); s.over(rim(a, c.K))
    if far:
        E, W, dg = V(*far[0]), V(*far[1]), far[2]; F, _ = D(dg); g = W + F * c.gr; a = s.new(); limb(s, a, [tuple(SF), tuple(E), tuple(W)], c.wf, c.K, **c.sl['two']); s.over(a)
        if bow is not None: draw_bow(s, c, g, bow)
        hand(s, c, tuple(W), dg, far[3])
    for nr in (False, True): hip, kn, an, dg = legs[1 if not nr else 0]; s.over(rim(s.turn(c.R['shoeN' if nr and c.n == 1 else 'shoeF'], an, dg), c.K)); s.over(rim(c.R['skinN' if nr else 'skinF'].put(s, [hip, kn, an]), c.K))
    s.over(s.turn(chest(c.n), tuple(at), deg)); o = N - V(*c.neck); s.stamp(s.a, c.R['head'], o[0] + chin[0], o[1] + chin[1])
    E, W = V(*near[0]), V(*near[1]); a = s.new(); limb(s, a, [tuple(SN), tuple(E), tuple(W)], c.wn, c.K, **c.sl['two']); s.over(a); hand(s, c, tuple(W), near[2], near[3]); P['hand'] = tuple(W + D(near[2])[0] * (c.gr + 2 if near[3] == 'fist' else c.op)); P['back'] = tuple(SN); return P
def do_kneel(s, c, i=0, near=((44, 119), (56, 136), -58, 'open'), dy=0, bow=0, deg=-9):
    """한쪽 무릎을 꿇고 활을 바닥에 세워 짚는다"""
    q = [0, 1, 1, 0][i] + dy; o = V(0, 0) if c.n == 1 else V(61, 14); T = lambda *p: tuple(V(*p) + o); L = lambda t: tuple(T(*v) if isinstance(v, tuple) else v for v in t)
    if c.n == 1: tail = [[(36, 110 + q), (28, 122), (19, 140), (9, 157), (1, 168), (26, 168), (36, 160), (47, 140), (50, 122)], [(M1, [(35, 114 + q), (29, 125), (22, 140), (16, 153), (22, 153), (30, 140), (38, 124)]), (B1, [(12, 158), (6, 167), (22, 167), (27, 160)])], [(34.5, 113 + q), (27.5, 124), (19.5, 140), (10.5, 156)]]
    else: tail = [[T(36, 110 + q), T(26, 120), T(12, 136), T(-6, 150), T(-20, 167), T(26, 168), T(36, 160), T(47, 140), T(50, 122)], [(M2, [T(35, 114 + q), T(27, 123), T(14, 138), T(0, 150), T(10, 151), T(26, 140), T(38, 124)]), ('8a0f1d', [T(0, 153), T(-14, 166), T(24, 167), T(32, 158), T(38, 142), T(22, 148)]), ('fbc31a', [T(8, 155), T(-2, 166), T(6, 166), T(18, 153)]), ('fbc31a', [T(24, 152), T(14, 166), T(19, 166), T(30, 150)])], [T(34.5, 113 + q), T(26.5, 121), T(12.5, 137), T(-4.5, 151), T(-17.5, 165)]]
    return slump(s, c, T(46, 122 + q), deg, None if bow is None else ((T(68, 104 + q), T(80, 108), 0, 'fist') if c.n == 1 else (T(68, 90 + q), T(82, 86), 6, 'fist')), L(near), [L(((44, 127 + q), (55, 161), (24, 158.5 if c.n == 1 else 150), -84)), L(((49, 126 + q), (82, 125 + q), (79, 156.5 if c.n == 1 else 149), 0))], tail, bow=bow)
def do_tired(s, c, i=0):
    """지쳤다: 0 다리가 풀린다 · 1~4 활을 짚고 무릎을 꿇은 채 숨을 몰아쉰다"""
    if i == 0: return body(s, c, dy=14, lean=8, sway=4, far=((13, 17), (28, 25), -18), bow=dict(deg=-2), near=((-8, 19), (-4, 36), -76, 'open'), legs=((-18, 0, -8), (16, 0, 0)))
    return do_kneel(s, c, i - 1, near=((43, 119), (52, 137), -62, 'fist'), deg=-14)
def do_touch(s, c, i=0): return do_kneel(s, c, i % 4, near=((45, 117), (66.5, 136.5), -34, 'open'))
def do_lift(s, c, i=0): return do_kneel(s, c, 0, near=[((47, 116), (70, 131), -26, 'open'), ((48, 113), (72, 122), -14, 'open'), ((48, 114), (71, 126), -20, 'open')][i])
def do_sit(s, c, i=0):
    """바닥에 주저앉은 뒤. 한 팔은 바닥에 늘어져 있다"""
    q = [0, 1, 1, 0][i]; tail = [[(34, 141 + q), (24, 149), (9, 158), (-7, 168), (34, 168), (48, 162), (48, 148)], [(M1, [(33, 146 + q), (22, 154), (8, 162), (26, 162), (38, 154)]), (B1, [(0, 165), (-4, 168), (24, 168), (20, 164)])], [(32.5, 144 + q), (22.5, 152), (8.5, 160)]]
    return slump(s, c, (43, 150 + q), -5, ((66, 141 + q), (79, 137 + q), -62, 'open'), ((17, 136 + q), (17, 150), -50, 'open'), [((42, 158), (76, 151), (108, 158.5), 66), ((46, 157), (74, 133), (83, 156.5), 0)], tail, chin=(1, 1))
def do_drop(s, c, i=0): return do_kneel(s, c, 0, near=((22, 110), (20, 128), -80, 'fist'), dy=[-2, 6][i], bow=None)

# ── 떨어지고, 받아 앉고, 내리꽂는 자세 ──
@lru_cache(None)
def skirt(n):
    """옷자락만 떼어 낸 조각. 허리에 매달려 있어서 몸이 떨어지면 뒤로 떠오른다"""
    c = LOOK(n); a = c.R['tail'] if n == 2 else cut(c.body, (c.body[..., 3] > 0) & (yx(c.body)[0] > 80) & (yx(c.body)[1] < 47)); return Part(a, (99, 96) if n == 2 else (41, 86))
def tumble(s, c, at, deg, far, near, legs, wind, chin=(0, 0), bow=0, over=None, ground=False):
    """공중이나 낮은 자세 하나를 통째로 그린다. 좌표는 1페이즈 원본의 눈금이고 2페이즈는 같은 자리로 옮긴다. at = 허리, deg = 윗몸을 든 각도(-가 숙임), wind = 옷자락이 떠오른 각도,
    far, near = (팔꿈치, 소매 끝, 손의 각도, 손 모양), legs = (가까운, 먼) × (엉덩이, 무릎, 발목, 발끝 각도), over = 손보다 먼저 그릴 것, ground = 바닥을 디딘 자세(2페이즈의 구두는 굽이 높아 발목이 여덟 칸 위에 있다)"""
    o = V(0, 0) if c.n == 1 else V(61, 14); T = lambda p: tuple(V(*p) + o); at = V(*at) + o; f, d = D(deg); J = lambda p: at + f * (p[0] - c.pel[0]) + d * (p[1] - c.pel[1]); SN, SF, N = J(c.SN), J(c.SF), J(c.neck); P = dict(back=tuple(SN))
    s.over(rim(s.turn(skirt(c.n), tuple(J((41, 86) if c.n == 1 else (99, 96))), wind), c.K))
    E, W, dg = T(far[0]), T(far[1]), far[2]; g = V(*W) + D(dg)[0] * c.gr; a = s.new(); limb(s, a, [tuple(SF), E, W], c.wf, c.K, **c.sl['two']); s.over(a); draw_bow(s, c, g, bow); hand(s, c, W, dg, far[3]); P['grip'] = tuple(g)
    for nr in (False, True): h, k, an, dg = legs[0 if nr else 1]; an = (an[0], an[1] - 8 * (ground and c.n == 2)); s.over(rim(s.turn(c.R['shoeN' if nr and c.n == 1 else 'shoeF'], T(an), dg), c.K)); s.over(rim(c.R['skinN' if nr else 'skinF'].put(s, [T(h), T(k), T(an)]), c.K))
    s.over(s.turn(chest(c.n), tuple(at), deg)); q = N - V(*c.neck); s.stamp(s.a, c.R['head'], q[0] + chin[0], q[1] + chin[1])
    E, W = T(near[0]), T(near[1]); hd = V(*W) + D(near[2])[0] * (c.gr + 2 if near[3] == 'fist' else c.op); P['hand'] = tuple(hd)
    if over: over(tuple(hd))
    a = s.new(); limb(s, a, [tuple(SN), E, W], c.wn, c.K, **c.sl['two']); s.over(a); hand(s, c, W, near[2], near[3]); return P
def do_fall(s, c, i=0):
    """위에서 떨어진다. 바람이 아래에서 불어 옷자락과 빈팔이 들리고, 한 무릎은 접히고 다른 다리는 늘어진다"""
    q = [0, 1][i]; return tumble(s, c, (47, 92), -7, ((72, 58), (84, 44 - q), 42, 'fist'), ((10, 58 - q), (0, 42 - q * 2), 118, 'open'), (((44, 97), (52, 131), (39, 163), -40), ((50, 96), (78, 113), (72, 145), -24)), -88 - 8 * i, bow=52)
def do_crash(s, c, i=0):
    """내려선다: 0 무릎이 끝까지 접히며 한 손으로 바닥을 짚는다 · 1 버틴다 · 2 고개를 들고 허리를 편다 · 3 무릎을 짚고 일어선다"""
    if i < 2: q = i; return tumble(s, c, (38, 134 - q), -40, ((44, 108), (27, 102), 172, 'fist'), ((62, 126), (69, 143), -76, 'open'), (((38, 139), (52, 163), (18, 158.5), -84), ((44, 138), (79, 131), (76, 156.5), 0)), [-46, -22][i], bow=150, ground=True)
    if i == 2: return tumble(s, c, (42, 124), -22, ((70, 104), (84, 106), 2, 'fist'), ((47, 116), (62, 122), -20, 'open'), (((41, 129), (54, 162), (22, 158.5), -84), ((47, 128), (80, 126), (77, 156.5), 0)), -4, bow=6, ground=True)
    return body(s, c, dy=16, lean=8, sway=3, far=((9, 20), (20, 33), -48), bow=dict(deg=-22), near=((-6, 21), (3, 36), -62, 'open'), legs=((-19, 0, -14), (15, 0, 0)))

def spear(s, c, deg, L=62, back=26):
    """거꾸로 쥔 화살을 손에 그린다. deg = 촉이 향하는 각도"""
    def go(h): b = s.new(); arrow(s, c, b, tuple(V(*h) - D(deg)[0] * back), deg, L); s.over(b)
    return go
def do_launch(s, c, i=0):
    """날아오른다: 0 깊이 앉으며 활과 빈손을 뒤로 모은다 · 1 두 다리로 바닥을 민다. 팔은 날갯짓과 함께 아래로 내려온다"""
    if i == 0: return tumble(s, c, (40, 124), -36, ((46, 98), (29, 91), 160, 'fist'), ((24, 104), (8, 112), -156, 'open'), (((37, 129), (66, 145), (40, 157), 0), ((45, 128), (80, 130), (72, 156.5), 0)), -20, bow=146, ground=True)
    return tumble(s, c, (47, 80), -4, ((66, 72), (78, 86), -48, 'fist'), ((20, 72), (12, 90), -108, 'open'), (((44, 85), (47, 121), (40, 155), -46), ((50, 84), (60, 118), (56, 151), -38)), 10, bow=-40)
def do_stoop(s, c, i=0):
    """내리꽂는다: 0 떠 있는 채 화살을 거꾸로 쥐고 머리 위로 든다 · 1 무릎을 끌어 올린다 · 2, 3 촉을 앞세우고 떨어진다"""
    if i == 0: return tumble(s, c, (47, 90), 4, ((75, 60), (89, 66), -20, 'fist'), ((12, 62), (17, 78), -62, 'fist'), (((44, 95), (53, 129), (42, 162), -40), ((50, 94), (70, 123), (62, 155), -30)), -6, bow=-14, over=spear(s, c, -50, back=24))
    if i == 1: return tumble(s, c, (46, 90), 8, ((74, 57), (88, 60), -10, 'fist'), ((5, 58), (3, 74), -70, 'fist'), (((43, 95), (68, 119), (46, 144), -36), ((50, 94), (81, 109), (68, 139), -20)), -30, bow=-4, over=spear(s, c, -44, back=24))
    q = i - 2; return tumble(s, c, (42, 92), -22, ((40, 62), (22, 54 - q), 156, 'fist'), ((57, 92), (68, 106), -70, 'fist'), (((40, 97), (47, 132), (16, 147), -58), ((47, 96), (74, 114), (54, 141), -40)), -96 - 9 * q, bow=140, over=spear(s, c, -82, back=18))
def do_spike(s, c, i=0):
    """바닥에 화살을 박았다: 0 박는 순간 · 1, 2 화살에 매달려 버틴다 · 3 손을 놓고 일어선다"""
    if i == 3: return body(s, c, dy=14, lean=6, sway=3, far=((12, 18), (26, 25), -28), bow=dict(deg=-8), near=((-7, 21), (2, 37), -66, 'open'), legs=((-18, 0, -12), (14, 0, 0)))
    q = [0, 1, 2][i]; return tumble(s, c, (38, 133 + q // 2), -38, ((44, 106), (28, 98 + q), 166, 'fist'), ((66, 119), (79, 122 + q // 2), -34, 'fist'), (((38, 138), (50, 163), (16, 158.5), -84), ((44, 137), (74, 134), (63, 156.5), 0)), [-58, -36, -30][i], bow=146, ground=True, over=spear(s, c, -80, L=58, back=24))

# ── 화살과 떨어진 활 ──
def do_shaft(s, c, deg=0, lit=0):
    """날아가고 박히는 화살. 기준점은 촉 끝"""
    C = ('fbeee5', 'f0c76d', 'cb914e', 'a16833') if c.n == 1 else ('fdfac2', 'fad847', 'df8c1e', 'a4550d'); F = ('b0a09f', 'fbeee5') if c.n == 1 else ('8a0f1d', 'd60c1e'); F = ('f0c76d', 'fffbe0') if lit else F; W = 60; a = np.zeros((17, W, 4), np.uint8)
    def px(x0, y0, x1, y1, k): a[y0:y1, x0:x1] = (*hx(k), 255)
    px(8, 8, 50, 9, C[1]); px(8, 9, 50, 10, C[2]); px(48, 7, 50, 11, C[3])
    for k in range(9): h = max(1, 4 - k // 2 - (k == 8)); px(50 + k, 9 - h, 51 + k, 9, C[0]); px(50 + k, 9, 51 + k, 9 + max(1, h - 1), C[1])
    for k in range(13): h = [2, 3, 4, 4, 4, 4, 4, 3, 3, 3, 2, 2, 1][k]; px(6 + k, 8 - h, 7 + k, 8, F[1]); px(6 + k, 10, 7 + k, 10 + h, F[0])
    for k in (3, 7): px(6 + k, 4, 7 + k, 8, F[0]); px(6 + k, 10, 7 + k, 14, F[1])
    px(3, 8, 6, 10, C[2]); s.over(rim(s.turn(Part(a, (59, 9)), c.foot, deg), c.K)); return {}
def do_fallen(s, c, i=0):
    """바닥에 떨어진 활. 시위가 느슨하게 늘어진다"""
    g = V(c.foot[0], c.foot[1] - 14); a = s.new(); p, q = nocks(c, tuple(g), 90, 0)
    if i: s.line(a, c.line, p, (p[0] + 16, c.foot[1] - 5), (c.foot[0] - 6, c.foot[1] - 2), (q[0] - 20, c.foot[1] - 3), q)
    else: s.line(a, c.line, p, q)
    stave(s, c, a, tuple(g), 90); b = s.new(); w = ('a16833', '764e36', 'cb914e') if c.n == 1 else ('8a0f1d', '50190d', 'd60c1e'); s.poly(b, w[0], g + V(-12, -2.6), g + V(12, -2.6), g + V(12, 2), g + V(-12, 2)); s.poly(b, w[2], g + V(-12, -2.6), g + V(12, -2.6), g + V(12, -1), g + V(-12, -1))
    for k in range(-10, 11, 4): s.line(b, w[1], (g[0] + k, g[1] - 2), (g[0] + k, g[1] + 1))
    s.over(a); s.over(rim(b, c.K)); return {}

ANG = (-56, -46, -37, -28, -20, -12, -4, 4, 13, 23, 34, 46)
class Base:
    W, H, OX, OY, PH = 320, 260, 160, 224, 1
    @classmethod
    def draw(k, o):
        o = dict(o); fn = o.pop('fn'); fl = o.pop('flip', 0); c = LOOK(o.pop('ph', k.PH)); s = Sheet(k.W, k.H, k.OX, k.OY, c.foot); P = globals()['do_' + fn](s, c, **o); a = s.a; pt = {n: [v[0] - c.foot[0], v[1] - c.foot[1]] for n, v in (P or {}).items()}
        if fl: a = a[:, ::-1]; pt = {n: [-x, y] for n, (x, y) in pt.items()}
        return a, pt
    @staticmethod
    def common():
        A = {n: [dict(fn=n, i=i) for i in range(k)] for n, k in dict(idle=4, stand=4, ease=2, turn=2, sweep=6, tired=5, hurt=3, hop=6, fall=2, pluck=4, lyre=6, catch=3, call=2).items()}; A['spent'] = [dict(fn='spent', i=i, flip=1) for i in range(6)]
        for j, a in enumerate(ANG): A[f'draw{j}'] = [dict(fn='raise', ang=a, u=.5)] + [dict(fn='aim', ang=a, k=k) for k in (.12, .5, .85, 1.)]; A[f'loose{j}'] = [dict(fn='aim', ang=a, loose=k) for k in (1, 2)] + [dict(fn='raise', ang=a, u=.6, back=1)]
        for j, a in enumerate(ANG[:6]): A[f'air{j}'] = [dict(fn='aim', ang=a, k=k, air=1) for k in (.12, .55, 1.)] + [dict(fn='aim', ang=a, loose=k, air=1) for k in (1, 2)]
        return A
class apollo(Base):
    PH = 1
    @staticmethod
    def anims():
        A = Base.common(); A['walk'] = [dict(fn='walk', i=i) for i in range(GAIT)]
        for n, k in dict(kneel=4, touch=4, lift=3, sit=4, drop=2, crash=4).items(): A[n] = [dict(fn=n, i=i) for i in range(k)]
        return A
class apollo2(Base):
    PH = 2
    @staticmethod
    def anims(): return {**Base.common(), **{n: [dict(fn=n, i=i) for i in range(k)] for n, k in dict(sky=4, chop=5, drag=15, glide=2, launch=2, stoop=4, spike=4).items()}, 'walk': [dict(fn='walk', i=i) for i in range(GAIT)], **{f'strafe{j}': [dict(fn='aim', ang=a, k=k, air=2, i=i) for i, k in enumerate((.12, .55, 1.))] + [dict(fn='aim', ang=a, loose=k, air=2) for k in (1, 2)] for j, a in enumerate(ANG[:4])}}
class wings(Base):
    """2페이즈의 날개. 몸 뒤에 같은 기준점으로 그리고, 몸이 숙이면 등(back)을 따라 옮긴다. flap 은 서 있을 때와 지쳤을 때, beat 는 그 밖의 자세에, gather·stroke 는 날아오를 때, stream 은 떨어질 때"""
    PH = 2
    @staticmethod
    def anims():
        w = [0, -4, -7, -4, 0, 5]; b = [0, -16, -26, -14, 8, 26, 36, 20]; f = lambda L: [dict(fn='wings', near=a, far=a * .7) for a in L]
        return dict(flap=f(w), beat=f(b), gather=f([-34, -46]), stroke=f([-24, 14, 42, 30, 4]), stream=f([-40, -47]), open=[dict(fn='wings', near=n, far=n * .7, cutoff=q) for n, q in ((46, 16), (40, 30), (26, 50), (4, 200), (-22, 200), (-12, 200))])
class shaft(Base):
    """화살. 5도씩 -90(아래)부터 90(위)까지"""
    W, H, OX, OY = 160, 160, 80, 80
    @staticmethod
    def anims(): R = range(-90, 91, 5); return dict(gold=[dict(fn='shaft', deg=d) for d in R], lit=[dict(fn='shaft', deg=d, lit=1) for d in R], hot=[dict(fn='shaft', deg=d, ph=2) for d in R], hotlit=[dict(fn='shaft', deg=d, ph=2, lit=1) for d in R], bow=[dict(fn='fallen', i=i) for i in (0, 1)])
