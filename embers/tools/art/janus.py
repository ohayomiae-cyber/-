"""마지막 역장, 야누스. 원본 그림은 src/janus/ref.png (찌르는 순간).
모자, 두 얼굴, 견장, 제복 상체와 찌르는 장면 전체는 원본 픽셀을 그대로 옮긴다. 팔, 주먹, 집게, 코트 자락, 다리는
원본의 색과 모양을 꼭짓점으로 적어 두고 장면마다 그 각도로 새로 그린다(그림을 돌리지 않으므로 선이 끊기지 않는다).
한 동작은 '중요한 자세' 몇 개와 그 사이를 잇는 장면으로 되어 있다. 좌표는 원본 그림 안의 (열, 행), 각도는 0 = 앞, 90 = 위, -90 = 아래."""
import numpy as np
from draw import Frame, load, ring

K, T, N, G, g_, C, L_, I, J = (18, 21, 29), (44, 67, 72), (32, 43, 54), (169, 134, 68), (110, 87, 46), (236, 211, 164), (176, 140, 71), (252, 243, 210), (60, 57, 46)
OUT = (23, 15, 26); CX, FLOOR, WAIST = 58, 103, 52
D, H, GL, CS = (29, 42, 50), (68, 99, 100), (212, 180, 104), (196, 164, 118)          # 그늘과 빛 사이, 빛 받는 모서리, 금의 모서리, 흰 소맷부리의 그늘
def run(m, dx, dy, n):
    """그 방향으로 같은 면이 몇 칸 이어지는가 (n 까지)"""
    c = np.zeros(m.shape, int); go = m.copy()
    for i in range(1, n + 1): q = np.zeros_like(m); q[max(0, -dy * i):m.shape[0] - max(0, dy * i), max(0, -dx * i):m.shape[1] - max(0, dx * i)] = m[max(0, dy * i):m.shape[0] - max(0, -dy * i), max(0, dx * i):m.shape[1] - max(0, -dx * i)]; go &= q; c += go
    return c
def big(m, n):
    """이어진 칸이 n 보다 적은 토막은 버린다"""
    o = np.zeros_like(m); left = m.copy()
    while left.any():
        s = np.zeros_like(m); s[tuple(np.argwhere(left)[0])] = 1
        while 1:
            t = np.pad(s, 1); t = t[1:-1, 1:-1] | t[:-2, 1:-1] | t[2:, 1:-1] | t[1:-1, :-2] | t[1:-1, 2:] | t[:-2, :-2] | t[:-2, 2:] | t[2:, :-2] | t[2:, 2:]; t &= left
            if (t == s).all(): break
            s = t
        left &= ~s
        if s.sum() >= n: o |= s
    return o
def tone(a, keep=None):
    """두 색뿐이던 옷에 두 단계를 더한다. 빛은 앞쪽 위에서 온다: 빛 받는 면의 앞 · 위 모서리에 한 줄, 그 뒤쪽 그늘에 중간색 두 칸"""
    b = a.copy(); is_ = lambda c: (a[..., :3] == c).all(-1) & (a[..., 3] > 0); t, k, g, c = is_(T), is_(K), is_(G), is_(C); ok = np.ones(t.shape, bool) if keep is None else ~keep
    edge = t & ((run(t, 1, 0, 1) == 0) | (run(t, 0, -1, 1) == 0)) & (run(t, -1, 0, 4) + run(t, 0, 1, 4) >= 6); b[big(edge & ok, 4)] = (*H, 255)
    for n in (1, 2):
        for dx, dy, need in ((1, 0, 5), (0, -1, 4)):
            q = np.zeros_like(t); q[max(0, -dy * n):t.shape[0] - max(0, dy * n), max(0, -dx * n):t.shape[1] - max(0, dx * n)] = (t & (run(t, dx, dy, 3) >= 2))[max(0, dy * n):t.shape[0] - max(0, -dy * n), max(0, dx * n):t.shape[1] - max(0, -dx * n)]; b[big(k & q & (run(k, dx, dy, 2) >= n - 1) & (run(k, -dx, -dy, need) >= need - n) & ok, 3)] = (*D, 255)
    b[big(g & (run(g, 0, -1, 1) == 0) & (run(g, 0, 1, 2) >= 1) & (run(g, 1, 0, 2) + run(g, -1, 0, 2) >= 2) & ok, 3)] = (*GL, 255); w = c | is_(g_); b[big(c & (run(w, 0, 1, 2) < 2) & (run(w, 0, -1, 5) >= 5) & ok, 3)] = (*CS, 255); return b
def fold(a, *L):
    """빛 받는 옷감 위에 주름 하나. (x0, y0, x1, y1, 끝 굵기)"""
    y, x = np.indices(a.shape[:2])
    for x0, y0, x1, y1, w in L: t = np.clip(((x + .5 - x0) * (x1 - x0) + (y + .5 - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1); a[(np.hypot(x + .5 - x0 - (x1 - x0) * t, y + .5 - y0 - (y1 - y0) * t) < .55 + w * t) & (a[..., :3] == T).all(-1) & (a[..., 3] > 0)] = (*D, 255)
    return a
REF = load('janus/ref'); hh, ww = REF.shape[:2]; gy, gx = np.mgrid[:hh, :ww]
_f = np.mgrid[:hh, :ww][0] < 23; _f[:, 80:] = 0; REF = fold(tone(REF, _f), (50, 70, 37, 89, 1), (67, 66, 83, 79, .8), (47, 60, 28, 66, .5), (57, 41, 65, 50, .3))                                 # 모자와 두 얼굴은 원본 그대로
cut = lambda m: np.where(m[..., None], REF, 0).astype(np.uint8)
ARM = (gx >= 70) & (gy >= 29) | (gx >= 67) & (gy >= 34) & (gy < 42); BACK = (gy >= 41) & (gx <= 40) & (gy < 55)
HEAD = cut((gy <= 22) & (gx < 80)); TORSO = cut((gy >= 23) & (gy <= WAIST) & ~ARM & ~BACK & (gx < 80)); LOWER = cut((gy > WAIST) & ~BACK); HIP = cut(BACK & (gx >= 25))
PAD = cut((gx >= 61) & (gx <= 70) & (gy >= 24) & (gy <= 33)); PADB = cut((gx >= 29) & (gx <= 38) & (gy >= 23) & (gy <= 32))      # 견장은 소매 위에 다시 얹는다
HAND = REF[23:51, 85:137].copy(); HAND[HAND[..., 3] == 0] = 0; SLEEVE = cut(ARM & (gx < 85) | (gy >= 29) & (gy < 42) & (gx >= 67) & (gx < 85))
V = lambda *a: np.array(a, float)

# ── 2페이즈: 빨간불. 같은 도트에 색만 갈고, 깨진 앞얼굴 · 눈을 뜬 뒷얼굴 · 타들어 간 자리를 덧찍는다 ──
RED = {D: (58, 20, 34), H: (164, 52, 54), GL: (255, 198, 104), CS: (206, 150, 104), K: (22, 12, 22), T: (112, 32, 44), N: (64, 24, 40), G: (228, 150, 62), g_: (140, 70, 40), L_: (246, 176, 82), J: (84, 40, 36), (107, 235, 153): (255, 92, 60), (222, 64, 46): (255, 92, 60), (140, 113, 61): (180, 100, 50), (82, 76, 60): (110, 60, 46)}
E1, E2, E3, B1, B2 = (255, 206, 112), (255, 126, 54), (198, 54, 40), (238, 222, 190), (176, 150, 130)                                                    # 불씨 세 단계, 뼈처럼 드러난 뒷얼굴
BACKFACE = (38, 12, ['..bbbbbbb.', '..BBBBBBk.', '..BkkkkBB.', '..kkRRkBB.', '.BBkkkBBB.', 'BBBBBBBBB.', '.kBBbBBBb.', '..kwkwkwk.', '..kkwkwkk.', '..bbkkkbb.', '...bbbbb..', '....bbb...'])
CRACK = [(51, 13, K), (52, 14, K), (52, 15, E2), (53, 16, K), (53, 17, E2), (54, 17, K), (55, 18, E1), (55, 19, E2), (56, 20, K), (55, 21, E2), (56, 22, K), (57, 23, E3), (58, 18, K), (59, 17, K), (54, 20, K), (47, 4, E3), (48, 4, E2), (49, 3, E1), (50, 3, E2), (51, 2, E3), (48, 5, K), (49, 4, K), (50, 4, K), (46, 5, E2), (45, 6, E3), (45, 7, E2), (44, 8, E3)]
TEAR = [(43, 36, E3), (44, 37, E2), (44, 38, E1), (45, 39, E1), (45, 40, E2), (46, 41, E2), (46, 42, E3), (43, 38, E3), (46, 39, E3), (52, 46, E3), (53, 47, E2), (54, 47, E1), (55, 48, E2), (56, 48, E3), (54, 48, E2), (60, 36, E3), (61, 37, E2), (62, 38, E1), (63, 38, E2), (64, 39, E3)]
def dot(src, pts):
    a = src.copy()
    for x, y, c in pts: a[y, x] = (*c, 255)
    return a
def burn(a, on):
    """잘려 나간 가장자리에 불씨를 남긴다. on = 원래 천이 있던 자리"""
    s = a[..., 3] > 0; gone = on & ~s; g = np.zeros_like(s); g[1:] |= gone[:-1]; g[:-1] |= gone[1:]; g[:, 1:] |= gone[:, :-1]; g[:, :-1] |= gone[:, 1:]; e = g & s; y, x = np.indices(s.shape); h = (x * 7 + y * 13) % 5
    for c, m in ((E2, e & (h < 2)), (E3, e & (h >= 2) & (h < 4)), (E1, e & (h == 4))): a[m] = (*c, 255)
    return a
def notch(a, *tris):
    on = a[..., 3] > 0; y, x = np.indices(on.shape); x = x + .5; y = y + .5
    for t in tris:
        d = [(x - p[0]) * (q[1] - p[1]) - (y - p[1]) * (q[0] - p[0]) for p, q in zip(t, t[1:] + t[:1])]; a[np.all([v >= 0 for v in d], 0) | np.all([v <= 0 for v in d], 0)] = 0
    for _ in range(3): s = np.pad(a[..., 3] > 0, 1); n = sum(np.roll(s, (j, i), (0, 1)).astype(int) for j in (-1, 0, 1) for i in (-1, 0, 1))[1:-1, 1:-1]; a[(n < 4) & (a[..., 3] > 0) & (y > 60)] = 0          # 떨어져 나온 낱점
    return burn(a, on)
def hot_head():
    a = dot(HEAD, CRACK); x0, y0, R = BACKFACE; P = dict(b=B2, B=B1, k=K, R=(222, 64, 46), w=B1)
    for j, r in enumerate(R):
        for i, ch in enumerate(r):
            if ch in P: a[y0 + j, x0 + i] = (*P[ch], 255)
    return a
def recolor(a):
    b = a.copy()
    for c, d in RED.items(): m = (a[..., :3] == c).all(-1) & (a[..., 3] > 0); b[m, :3] = d
    return b
def axes(deg): t = np.radians(deg); return V(np.cos(t), -np.sin(t)), V(np.sin(t), np.cos(t))         # (뻗는 쪽, 그 오른쪽)

def lined(a):
    """검은 바탕이 없는 가장자리(옷감 · 금 · 소맷부리)에 다른 메인보스와 같은 검은 외곽선을 두른다"""
    m = np.zeros(a.shape[:2], bool); s = a[..., 3] > 0
    for c in (T, H, D, G, g_, C, CS, GL, N): m |= s & (a[..., :3] == c).all(-1)
    a[ring(m) & ~s] = (*OUT, 255); return a

class JF(Frame):
    hot = False
    def __init__(s): super().__init__(janus.W, janus.H, janus.OX, janus.OY, CX, FLOOR)

# ── 원본에서 본뜬 손과 집게. 소매가 닿는 점 (85, 36) 에서 앞으로 뻗은 모양 ──
CUFF = [([(84, 30), (97, 29), (99, 30), (99, 45), (97, 47), (88, 47), (84, 45)], K), ([(84, 30.4), (89, 30), (89, 41), (84, 41)], T), ([(86, 31), (88, 30.4), (88, 43), (86, 43)], C), ([(89, 30), (97, 29), (96, 46), (89, 46)], C), ([(94, 29.4), (97, 29), (96, 46), (94, 46)], CS), ([(90, 41), (93, 41), (93, 44), (90, 44)], g_)]
PALM = [([(96, 29), (98, 29), (99, 31), (102, 29), (106, 29), (110, 31.5), (110, 44), (109, 46.4), (107, 49), (102, 49), (100, 46), (96, 46)], K), ([(99, 35), (102, 31), (105.4, 31), (102.6, 34), (101.8, 38), (99, 38)], T), ([(104.4, 32), (107, 31), (107.2, 36), (105.4, 36)], T), ([(101.6, 39), (109, 39.4), (109, 41), (104, 41)], T), ([(103, 42), (108, 42), (108, 44), (103, 45)], T), ([(102, 46), (106, 46), (106, 48), (102, 48)], T), ([(99, 42), (101, 42), (101, 45), (99, 45)], G)]
UP = [([(110, 32), (109.4, 30.6), (112, 29), (112, 25), (114, 23), (131, 23), (135, 24), (136, 25), (136, 30), (120, 30), (117, 33), (117, 38.4), (113, 38.4), (113, 34)], g_), ([(113, 34), (113.4, 31), (116, 28), (118, 25.4), (120.6, 24), (129, 24), (129, 25.6), (121.4, 26), (118.6, 28.6), (116.8, 31.4), (116, 34)], G), ([(128, 26), (135, 26), (135, 29), (129.4, 29), (128, 28)], G)]
LO = [([(113, 37), (117, 37), (117, 41), (120, 43.4), (125, 44), (125.4, 42.8), (137, 42), (137, 47), (115, 47), (112.6, 44.6), (112, 41)], g_), ([(114, 39.6), (116, 39.6), (118, 43), (120.4, 44), (125, 44), (125, 45.6), (119, 46), (116.4, 44)], G), ([(126, 43), (136, 42.6), (136, 45), (126, 45)], G)]
TU, TL = ([(128, 30), (133, 30), (133, 33), (132, 35.4), (129.4, 35.4), (128, 34)], g_), ([(129, 39), (133, 39), (135.4, 42.4), (130, 42.4)], I)
PIV = V(112, 37.6)

def claw(f, p, deg, open_=0, kind=1):
    """kind 0 = 빈손. open_ = 벌린 정도 0..1"""
    if deg == 0 and open_ == 0 and kind: f.stamp(f.a, HAND, p[0], p[1] - 13); return                                              # 원본과 같은 자세면 원본 픽셀
    ex, ey = axes(deg); p = V(*p); put = lambda P, spin=0: [p + ex * (q[0] - 85) + ey * (q[1] - 36) for q in ([PIV + axes(spin)[0] * (x - PIV[0]) + axes(spin)[1] * (y - PIV[1]) for x, y in P])]
    if kind:
        s = open_ * 21; c = f.layer(); t = f.layer()
        for P, col in (TU,): f.poly(t, put(P, s), col)
        f.poly(t, put([(129.6, 30), (131.4, 30), (131.2, 34.6), (130, 34.6)], s), G); f.poly(t, put(TL[0], -s), I); f.line(t, ink=K)
        for S, sp in ((UP, s), (LO, -s)):
            for P, col in S: f.poly(c, put(P, sp), col)
        gm = (c[..., :3] == G).all(-1) & (c[..., 3] > 0); c[big(gm & (run(gm, 0, -1, 1) == 0) & (run(gm, 0, 1, 1) >= 1), 4)] = (*GL, 255)
        m = c[..., 3] > 0; e = np.zeros_like(m); e[1:] |= m[:-1]; e[:, 1:] |= m[:, :-1]; f.over(t); f.fill(f.a, e & ~m, K); f.over(c)
        o = p + ex * (PIV[0] - 85) + ey * (PIV[1] - 36); d = np.hypot(f.gx - o[0], f.gy - o[1]); f.fill(f.a, d < 4.3, K); f.fill(f.a, d < 3.3, L_); f.fill(f.a, d < 1.3, g_)
    for P, col in PALM + CUFF: f.poly(f.a, put(P), col)

NEAR = [([(-1, -5), (4, -5), (7, -6.6), (12, -6.6), (15, -4), (16, 0), (14.4, 4), (13, 7), (7, 7), (4, 5), (-1, 5)], K), ([(1, -4), (3.2, -4), (3.2, 4), (1, 4)], G), ([(6, -3.4), (8, -5), (12, -5), (14, -2.4), (13, -.6), (8, -.8)], T), ([(6.6, .8), (13.4, .8), (12.6, 3), (7, 3)], T), ([(7.6, 4), (12, 4), (11.4, 6), (8, 6)], T)]

def tidy(m, on):
    """빛과 그늘의 경계에 튄 낱점을 없앤다"""
    for _ in range(3):
        n = sum(np.roll(m, (j, i), (0, 1)).astype(int) for j in (-1, 0, 1) for i in (-1, 0, 1)) - m; m = on & ((m & (n >= 3)) | (n >= 6))
    return m

def limb(f, pts, rad, light=(.5, -.86), th=-.12, folds=(), col=T, bend=5):
    """검은 바탕에 빛 받는 면 하나, 그 위에 검은 주름"""
    a = f.layer(); m, u, v, nx, ny = f.tube(pts, rad, bend); f.fill(a, m, K); s = nx * light[0] + ny * light[1]; f.fill(a, tidy(m & (s > th - .34), m), D if col == T else K); f.fill(a, tidy(m & (s > th), m), col); f.fill(a, tidy(m & (s > max(th + .5, .74)), m), H if col == T else col)
    for u0, u1, v0, v1 in folds: f.fill(a, m & (np.abs(u - u0 - (u1 - u0) * (v - v0) / (v1 - v0)) < .05 * (1.25 - np.abs(v))) & (v > min(v0, v1)) & (v < max(v0, v1)), K)
    f.over(a)

def ik(a, b, l1, l2, side):
    a, b = V(*a), V(*b); d = b - a; L = max(1e-3, min(np.hypot(*d), l1 + l2 - .01)); d = d / (np.hypot(*d) + 1e-6); h = (l1 * l1 - l2 * l2 + L * L) / (2 * L); return a + d * h + V(-d[1], d[0]) * side * np.sqrt(max(0, l1 * l1 - h * h))

def far_arm(f, sh, p, deg, open_, kind, side=1):
    """집게를 든 팔"""
    ex, _ = axes(deg); el = ik(sh, V(*p) - ex, 13, 13, side); limb(f, [sh, el, V(*p) + ex], [(0, 6.6), (.45, 7.2), (.8, 7), (1, 6.8)], light=(.42, -.9), th=.02, folds=((.34, .46, .2, -1.1), (.58, .7, 1.1, -.1), (.8, .86, .3, -1.1))); claw(f, p, deg, open_, kind)

def near_arm(f, sh, p, deg, side=-1):
    """앞쪽 팔: 검은 소매에 빛 한 줄, 금테, 장갑 낀 주먹"""
    ex, ey = axes(deg); el = ik(sh, p, 12.5, 12.5, side); limb(f, [sh, el, V(*p) + ex], [(0, 6.4), (.5, 6.8), (1, 5.2)], light=(-.75, -.66), th=.34, folds=((.36, .5, 1.1, -1.1), (.66, .74, 1.1, -.4)))
    for P, col in NEAR: f.poly(f.a, [V(*p) + ex * x + ey * (y if np.cos(np.radians(deg)) >= -.2 else -y) for x, y in P], col)

def boot(f, ank, deg, back=False):
    """금 띠를 두른 긴 장화. back = 발끝이 뒤를 본다"""
    ex, ey = axes(deg); k = -1 if back else 1; q = lambda *P: [tuple(V(*ank) + ex * x * k + ey * y) for x, y in P]
    f.poly(f.a, q((-6, -9), (5.5, -9), (6.5, -2), (10, 1), (15.5, 3.4), (15.5, 6), (-7, 6)), K); f.poly(f.a, q((0, -7.4), (5.6, -7.4), (6, -5.2), (0, -5.2)), G); f.poly(f.a, q((2.4, -2.4), (7.6, -2.4), (9.6, .4), (3.4, .4)), G)

def leg(f, hip, knee, ank, deg, lit=True, back=False):
    limb(f, [hip, knee, ank], [(0, 7.4), (.45, 6.5), (.7, 6.5), (1, 5.4)], light=(.9, -.43), th=.1 if lit else .72, folds=() if FLOOR - ank[1] > 18 else ((.5, .56, 1.1, .1), (.72, .66, 1.1, .2)), bend=4); boot(f, ank, deg, back)

def skirt(f, dx, dy, L=0, R=0, tail=0, short=0, kick=0, wave=0):
    """코트 자락. L, R = 밑단이 옆으로 벌어지는 칸, tail = 뒷자락이 날리는 정도(0 늘어짐, 1 수평), kick = 앞무릎이 미는 칸, wave = 펄럭임의 박자"""
    under = f.a; f.a = f.layer()
    P = lambda *q: [(x + dx + (L if x < 56 else R) * max(0, (y - 54) / 38) ** 1.2 + (kick if 56 <= x else kick * .3) * max(0, 1 - abs(y - 76) / 24) * (x > 60), y + dy - short * max(0, (y - 54) / 38)) for x, y in q]
    n = 26; c = [V(46 + dx, 56 + dy)]; ang = np.radians(-13 - 72 * tail)
    for i in range(n): a = ang * min(1, .45 + i / 8) + np.sin(i / n * 5.4 - wave) * (.05 + .3 * tail) * (i / n + .25); c.append(c[-1] + V(np.sin(a), np.cos(a)) * (1.5 + .28 * tail))
    c = np.array(c); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; nrm = np.stack([-d[:, 1], d[:, 0]], 1); w0 = np.linspace(5, 7 + 2 * tail, n + 1)[:, None]; w1 = np.linspace(4, 9 + 6 * tail, n + 1)[:, None]
    A, B, M = c + nrm * w0, c - nrm * w1, c + nrm * (w0 * -.12); f.poly(f.a, list(A) + list(B[::-1]), K); f.poly(f.a, list(A) + list(M[::-1]), T)
    f.poly(f.a, P((42, 51), (38, 64), (34, 78), (31, 91), (46, 93), (56, 90), (62, 92), (80, 90), (77, 76), (74, 63), (70, 51)), K)
    f.poly(f.a, P((52, 58), (46, 60), (40, 72), (35, 88), (40, 91), (47, 91), (50, 78)), T); f.poly(f.a, P((61, 48), (68, 48), (74, 63), (77, 76), (80, 89), (70, 91), (67, 76), (62, 62)), T)
    e = P((61, 60), (64, 68), (66, 76), (68, 84), (69.6, 91)); f.poly(f.a, e + [(x + 2.2, y) for x, y in e[::-1]], G); s = P((57, 53), (57, 66), (57, 84)); f.poly(f.a, s + [(x + 3, y) for x, y in s[::-1]], T)
    for x, y, h in ((53, 59, 3), (53, 67, 3), (52, 75, 3), (61, 55, 4)): (X, Y), = P((x, y)); X, Y = round(X), round(Y); f.poly(f.a, [(X, Y), (X + 3, Y), (X + 3, Y + h), (X, Y + h)], G)
    o = V(f.X, f.Y); f.a = fold(tone(f.a), *[(*(V(*P((x0, y0))[0]) + o), *(V(*P((x1, y1))[0]) + o), w) for x0, y0, x1, y1, w in ((68, 58, 74, 91, 1.1), (47.4, 62, 41, 91, 1.1))])
    if f.hot:                                                                  # 타서 찢어진 밑단과 뒷자락
        o = V(f.X, f.Y); cutout = [[tuple(V(*v) + o) for v in P(*t)] for t in (((36, 95), (42, 95), (40, 81)), ((49, 95), (56, 95), (51, 76)), ((63, 95), (68, 95), (66, 82)), ((73, 95), (79, 95), (75, 80)))]; e = c[-1] + (c[-1] - c[-4]); cutout += [[tuple(v + o) for v in t] for t in ((e + nrm[-1] * 5, e - nrm[-1] * 1, c[-9] + nrm[-9] * 1), (e - nrm[-1] * 7, e - nrm[-1] * 14, c[-7] - nrm[-7] * 6))]; f.a = notch(f.a, *cutout)
    a, f.a = f.a, under; f.over(a)

BASE = dict(ref=0, bk=0, dy=-12, dx=0, br=0, lean=0, head=(0, 0), flip=0, A=(80, 51, -52, 0), hold=1, over=1, B=None, sB=-1, F=(67, 0, 0), R=(49, 0, 0), hem=(0, 0), tail=.08, short=0, kick=0, wave=0)
def mix(a, b, t):
    """두 자세의 사이. 숫자는 섞고, 나머지는 가까운 쪽을 쓴다"""
    a, b = {**BASE, **a}, {**BASE, **b}; o = {}
    for k in BASE:
        p, q = a[k], b[k]
        if k in ('ref', 'bk', 'flip', 'hold', 'over', 'sB') or p is None or q is None: o[k] = p if t < .5 else q
        elif isinstance(p, tuple): o[k] = tuple(x + (y - x) * t for x, y in zip(p, q))
        else: o[k] = p + (q - p) * t
    return o
def tween(a, b, *ts): return [mix(a, b, t) for t in ts]

class janus:
    W, H, OX, OY = 270, 200, 126, 184; hot = False; kit = dict(REF=REF, HEAD=HEAD, TORSO=TORSO, LOWER=LOWER)
    @classmethod
    def draw(c, o): a, pts = c.paint(o); return (recolor(a) if c.hot else a), pts
    @classmethod
    def paint(c, o):
        REF, HEAD, TORSO, LOWER = c.kit.values(); q = {**BASE, **o}; f = JF(); f.hot = c.hot; lunge = q['ref']; dy, dx, br = (0, 0, q['br']) if lunge else (int(round(q['dy'])), int(round(q['dx'])), int(round(q['br']))); k = np.tan(np.radians(q['lean'])); sh = lambda y: int(round((WAIST - y) * k)); pts = {}; A, B = q['A'], q['B']; S = lambda x, y: V(x + dx + sh(y), y + dy + br); hx, hy = (int(round(v)) for v in q['head'])
        e = lambda x: V(dx + hx + sh(15) + (x if not q['flip'] else 108 - x) + .5, dy + br + hy + 15.5); ends = lambda: {k_: [round(float(v[0] - CX), 1), round(float(v[1] - FLOOR), 1)] for k_, v in pts.items()}; pts['eyeF'], pts['eyeB'] = e(58.5), e(43)
        if lunge == 2: f.stamp(f.a, REF, 0, 0); pts['tip'] = V(131, 37); pts['hand'] = V(30, 47); return lined(f.a), ends()                                                     # 원본 그대로
        if lunge: f.stamp(f.a, LOWER, 0, 0)
        else:
            y = 57 + dy
            for s, hip in (('R', 51), ('F', 63)):
                ax, ay, deg = q[s][:3]; back = s == 'R' and q['bk']; t = np.radians(deg); kx = -1 if back else 1; an = V(ax + dx, FLOOR - ay - max(np.cos(t) * y_ + -kx * np.sin(t) * x_ for x_, y_ in ((-7, 6), (15.5, 6), (15.5, 3.4), (-6, -9)))); h = V(hip + dx, y); leg(f, h, ik(h, an, 27.5, 27.5, -1), an, deg, s == 'F', back)
            skirt(f, dx, dy, *q['hem'], tail=q['tail'], short=q['short'], kick=q['kick'], wave=q['wave'])
        near = lambda: (near_arm(f, S(35.5, 33.5), S(*B[:2]), B[2], q['sB']), f.stamp(f.a, PADB, dx, dy + br, sh)); far = lambda: far_arm(f, S(69, 35.5), S(*A[:2]), A[2], A[3], q['hold'])
        if A and not q['over']: far()
        f.stamp(f.a, TORSO, dx, dy + br, sh)
        if not B: f.stamp(f.a, HIP, dx, dy + br, sh); pts['hand'] = S(30, 47)
        hd = HEAD if not q['flip'] else np.roll(HEAD[:, ::-1], 109 - ww, 1); [f.stamp(f.a, np.where((gy >= 20)[..., None], hd, 0).astype(np.uint8), dx + hx + sh(22), dy + br + j, lambda y: sh(y) - sh(22)) for j in range(hy, 1) if hy < 0]; f.stamp(f.a, hd, dx + hx + sh(22), dy + br + hy, lambda y: sh(y) - sh(22))
        if A and q['over']:
            if A[:3] == (85, 36, 0): f.stamp(f.a, SLEEVE, dx, dy + br, sh); claw(f, S(85, 36), 0, A[3], q['hold'])                 # 원본 소매
            else: far()
            f.stamp(f.a, PAD, dx, dy + br, sh)
        pts['tip'] = S(*A[:2]) + axes(A[2])[0] * 46
        if B: near(); pts['hand'] = S(*B[:2]) + axes(B[2])[0] * 8
        return lined(f.a), ends()

    @staticmethod
    def anims():
        A = {}; I_ = dict(); A['idle'] = [dict(br=b, A=(80, 51 + c, -52 + d, 0), tail=t, wave=w) for b, c, d, t, w in ((0, 0, 0, .08, 0), (0, 0, 0, .1, 1), (1, 0, 1, .13, 2), (1, 0, 2, .14, 3), (1, -1, 1, .13, 4), (0, -1, 0, .1, 5))]
        # 걷기: 디딘 발이 한 장에 12도트씩 뒤로. 팔은 반대쪽 다리와 함께
        W = [(26, 0, 12), (14, 0, 0), (2, 0, 0), (-10, 0, 0), (-22, 0, -22), (-21, 8, -46), (-3, 10, -24), (15, 6, 4)]
        A['walk'] = [dict(lean=4, dy=[-10, -11, -13, -12][i % 4], F=(60 + W[i][0], *W[i][1:]), R=(56 + W[(i + 4) % 8][0], *W[(i + 4) % 8][1:]), tail=.36 + .05 * np.cos(i * np.pi / 2), wave=i * np.pi / 4, short=9, hem=(-3 - 2 * abs(np.cos(i * np.pi / 4)), 2 + 6 * abs(np.cos(i * np.pi / 4))), kick=[3, 1, 0, 1, 3, 1, 0, 1][i],
                          A=(79 - 3 * np.cos(i * np.pi / 4), 51 - (i % 4 == 2), -50 - 5 * np.cos(i * np.pi / 4), 0), B=(36 + 7 * np.cos(i * np.pi / 4), 55 - abs(3 * np.cos(i * np.pi / 4)), -92 + 20 * np.cos(i * np.pi / 4)), sB=-1) for i in range(8)]
        # 달리기: 몸을 숙이고 집게를 앞에 겨눈다. 한 장에 21도트
        Q = [(38, 0, 18), (17, 0, 0), (-4, 0, 0), (-25, 0, -34), (-37, 12, -62), (-24, 19, -66), (6, 15, -30), (32, 9, 6)]
        A['run'] = [dict(lean=13, dy=[-5, -3, -6, -10][i % 4], F=(62 + Q[i][0], *Q[i][1:]), R=(58 + Q[(i + 4) % 8][0], *Q[(i + 4) % 8][1:]), tail=.86 + .06 * np.sin(i * np.pi / 2), wave=i * np.pi / 2, hem=(-6, [16, 11, 7, 13][i % 4]), short=17, kick=[9, 7, 8, 11][i % 4],
                         A=(84, 43 + [0, 1, 1, 0][i % 4], -12 + 3 * np.sin(i * np.pi / 2), .45), B=(30 + 10 * np.cos(i * np.pi / 4), 51 - 3 * abs(np.cos(i * np.pi / 4)), -120 + 38 * np.cos(i * np.pi / 4)), sB=-1) for i in range(8)]
        # 돌아서기: 뒤 얼굴이 먼저 보고, 몸이 따라 돈다
        A['turn'] = [dict(flip=1, lean=-3, A=(72, 52, -76, 0), F=(64, 0, 0), R=(50, 0, 0), tail=.2, hem=(-4, 4)), dict(lean=2, A=(70, 53, -86, 0), F=(64, 0, 0), R=(52, 0, 0), tail=.45, wave=2, hem=(-9, 9)), dict(A=(77, 52, -62, 0), tail=.25, wave=3, hem=(-4, 3))]
        # 표 끊기: 집게를 들어 올려(벌린다) 딱 다물고, 옷자락을 여민다
        up = dict(dy=-14, A=(81, 21, 84, 1), head=(0, -1), lean=-2, tail=.1); shut = dict(dy=-11, A=(81, 24, 84, 0), head=(0, 1), lean=1, tail=.18, wave=2)
        A['ticket'] = [*tween({}, up, .3, .7), dict(up, A=(81, 20, 88, .8)), dict(up), dict(shut, A=(81, 26, 82, 0), dy=-10), shut, dict(shut, dy=-11, tail=.4, wave=3, hem=(-6, 5), head=(0, 0)), dict(shut, dy=-10, tail=.7, wave=4, hem=(-12, 9), head=(0, 0))]
        # 찌르기: 몸을 뒤로 감고(집게는 옷자락 뒤로 당긴다) → 원본 자세로 터진다 → 박힌 집게를 뽑는다 → 일어선다
        coil = dict(bk=1, dy=-6, lean=-9, over=0, A=(70, 45, 4, .55), F=(80, 0, 0), R=(34, 0, 0), hem=(-12, 11), tail=.24, wave=1, kick=4)
        A['wind'] = [mix({}, coil, .45), mix({}, coil, .85), dict(coil, dy=-5, lean=-11, A=(67, 46, 7, .8)), dict(coil, dy=-4, lean=-12, A=(66, 46, 8, 1), tail=.3, wave=2), dict(coil, dy=-4, lean=-11, A=(66, 47, 6, .92), tail=.27, wave=2.6)]
        reach = dict(bk=1, dy=1, lean=5, A=(80, 38, 2, 1), F=(92, 0, 0), R=(28, 0, 0), hem=(-18, 16), tail=.7, kick=5, wave=1.5, short=3)
        A['snip'] = [reach, dict(ref=1, A=(85, 36, 0, .9)), dict(ref=2), dict(ref=1, A=(85, 36, 0, 0), br=1)]
        plant = dict(ref=1, lean=10, A=(88, 47, -84, 0), br=1); A['stuck'] = [dict(ref=1, lean=5, A=(90, 41, -34, 0)), plant, dict(plant, lean=7, A=(89, 46, -84, 0), head=(-1, 0)), dict(plant, lean=4, A=(90, 46, -83, 0), head=(-1, 0), br=0), dict(plant, lean=8, A=(89, 47, -84, 0), head=(0, 1))]
        low = dict(bk=1, dy=-1, lean=7, A=(86, 46, -58, .3), F=(96, 0, 0), R=(32, 0, 0), hem=(-14, 16), tail=.55, wave=2, kick=4, short=2)          # 앞발은 제자리에 두고 몸이 그 위로 온다
        A['rise'] = [low, dict(low, bk=0, dy=-5, lean=5, F=(86, 0, 0), R=(36, 3, -34), hem=(-8, 12), tail=.45, wave=3, A=(84, 48, -56, .15)), dict(dy=-9, lean=3, F=(76, 0, 0), R=(44, 5, -18), hem=(-3, 6), tail=.3, wave=4, A=(82, 50, -54, 0)), dict(dy=-12, lean=1, tail=.18, wave=5, F=(69, 0, 0), R=(49, 0, 0))]
        # 공중 낚아채기: 집게를 뒤로 감추고 웅크린다 → 위로 뻗으며 솟는다 → 꼭대기에서 다문다 → 옷자락을 날리며 떨어진다 → 집게로 바닥을 짚는다
        squat = dict(bk=1, dy=4, lean=11, over=0, A=(63, 41, -140, .35), B=(22, 47, 196), sB=1, head=(0, 0), F=(80, 0, 0), R=(34, 0, 0), hem=(-12, 9), tail=.2, short=6, kick=14, wave=1)
        A['hop'] = [mix({**BASE, 'B': (32, 52, 214), 'sB': 1}, squat, .5), squat, dict(squat, dy=5, lean=12, A=(62, 41, -144, .5), tail=.26, wave=2), dict(squat, dy=6, lean=11, A=(62, 41, -142, .42), tail=.23, wave=2.7)]
        jump = dict(dy=-15, lean=5, over=1, A=(83, 20, 66, 1), B=(29, 53, -108), sB=-1, F=(70, -5, -40), R=(48, -9, -58), hem=(3, -3), tail=.02, short=0, kick=4)
        fly = dict(jump, dy=-13, lean=3, A=(82, 15, 72, 1), F=(80, 3, -20), R=(41, -4, -60), hem=(1, 3), tail=.05, kick=10, wave=1); shut2 = dict(fly, lean=0, A=(82, 11, 75, 0), B=(26, 51, -122), F=(82, 9, -10), R=(39, 2, -52), hem=(-6, 7), tail=.32, short=5, kick=12, wave=2)
        drop = dict(dy=-12, lean=5, A=(87, 33, 14, .3), B=(18, 36, 168), sB=1, F=(80, 3, 4), R=(40, 10, -32), hem=(-15, 13), tail=.92, short=13, kick=12, wave=3)
        A['leap'] = [jump, fly, shut2, dict(shut2, A=(83, 14, 70, 0), hem=(-9, 9), tail=.48, wave=3), mix(shut2, drop, .6), drop]
        down = dict(bk=1, dy=8, lean=15, A=(87, 43, -80, 0), B=(17, 42, 158), sB=1, head=(1, 3), F=(84, 0, 0), R=(31, 0, 0), hem=(-15, 14), tail=.62, short=12, kick=14, wave=2)
        A['land'] = [down, dict(down, dy=6, lean=13, head=(1, 2), B=(21, 47, 182), tail=.28, hem=(-13, 12), wave=3), dict(down, dy=7, lean=14, head=(1, 3), B=(22, 48, 184), tail=.2, hem=(-12, 11), wave=4), mix(dict(down, B=(28, 52, 210), tail=.2), {**BASE, 'B': (32, 52, 214), 'sB': 1}, .55)]
        # 두 문 사이에서 팔 벌리기
        wide = dict(bk=1, dy=-9, F=(78, 0, 0), R=(35, 0, 0), hem=(-11, 11), A=(88, 34, 6, 1), B=(17, 35, 176), tail=.34, sB=1); hug = dict(dy=-9, lean=2, A=(74, 47, 20, 0), B=(33, 47, 200), sB=1, F=(72, 0, 0), R=(42, 0, 0), hem=(-4, 4), tail=.12, head=(0, 1))
        A['arms'] = [mix({**BASE, 'B': (30, 47, 200), 'sB': 1}, hug, .6), hug, mix(hug, wide, .6), dict(wide, dy=-10, A=(90, 32, 9, 1), B=(14, 33, 172), head=(0, -1), tail=.42, wave=1), wide, dict(wide, br=1, A=(88, 34, 4, .9), wave=1.2, tail=.36), dict(wide, br=1, A=(88, 35, 3, .8), wave=2.4, tail=.38), dict(wide, A=(88, 35, 4, .9), wave=3.6, tail=.36)]
        cf = dict(wide, lean=-6, A=(72, 41, 4, .6), head=(-1, 0)); hf = dict(wide, dy=-7, lean=9, A=(91, 35, 0, 0), F=(82, 0, 0), tail=.62, wave=1, hem=(-12, 14)); A['punchF'] = [mix(wide, cf, .6), cf, dict(cf, lean=-8, A=(70, 42, 6, .75)), hf, dict(hf, lean=7, tail=.5, wave=2)]
        cb = dict(wide, lean=6, B=(33, 41, 176), head=(1, 0)); hb = dict(wide, dy=-7, lean=-9, B=(11, 34, 180), R=(30, 0, 0), tail=.16, hem=(-15, 9)); A['punchB'] = [mix(wide, cb, .6), cb, dict(cb, lean=8, B=(35, 42, 174)), hb, dict(hb, lean=-7, tail=.24, wave=2)]
        # 문에서 나온 쇠뱀에 맞아 비틀거린다
        reel = dict(dy=-8, lean=-16, head=(-3, 1), A=(80, 30, 40, 1), B=(18, 40, 160), sB=1, F=(82, 6, 14), R=(40, 0, 0), hem=(-6, 14), tail=.1); z = dict(dy=-6, F=(78, 0, 0), R=(40, 0, 0), hem=(-7, 8), kick=3, sB=-1)
        A['daze'] = [reel, mix(reel, dict(z, lean=-9, A=(82, 52, -72, .7), B=(30, 56, -100)), .6)] + [dict(z, lean=l, head=h, dy=d, A=(82 + l * .15, 52, -78 - l * .5, .6), B=(32 + l * .3, 56, -96 - l), tail=.06 + .02 * i, wave=i) for i, (l, h, d) in enumerate(((-9, (-2, 1), -6), (-4, (0, 2), -5), (3, (2, 2), -5), (-3, (0, 2), -5)))]
        A['hurt'] = [dict(dy=-2, lean=b, head=(1, 3), A=(82, 50, -80, .5), B=(45, 49, 24), sB=-1, F=(80, 0, 0), R=(40, 0, -24), hem=(-8, 12), kick=6, tail=.12, wave=b) for b in (11, 12, 12)]
        # 2페이즈로 넘어갈 때: 갈라지는 뒷얼굴을 움켜쥐고 떨다가, 몸을 젖히며 터져 나온다
        grip = dict(bk=1, dy=-2, lean=12, head=(1, 2), A=(84, 50, -78, .3), B=(36, 27, 74), sB=-1, F=(82, 0, 0), R=(38, 0, 0), hem=(-10, 11), tail=.16, kick=7, short=3); A['clutch'] = [mix({**BASE, 'B': (32, 48, -120)}, grip, .5), grip, dict(grip, dy=-1, lean=14, head=(2, 3), B=(37, 28, 72), wave=1), dict(grip, dy=-3, lean=10, head=(0, 2), B=(35, 26, 78), wave=2)]
        roar = dict(bk=1, dy=-8, lean=-11, head=(-2, 0), A=(87, 27, 32, 1), B=(15, 28, 148), sB=1, F=(82, 0, 0), R=(32, 0, 0), hem=(-18, 17), tail=.95, wave=1, short=4); A['awake'] = [dict(roar, dy=-6, lean=-6, tail=.7, A=(88, 32, 18, .8), B=(16, 33, 164)), roar, dict(roar, wave=2.4, tail=.9, lean=-10), dict(roar, wave=3.8, tail=.97, lean=-12)]
        # 결말: 빈손으로 레버를 쥐고 다른 손으로 승객을 센다
        c = dict(hold=0, A=(83, 22, 38, 0), dy=-12, lean=3, B=(38, 55, -84)); pt = dict(c, B=(46, 42, 14)); A['count'] = [c, pt, dict(pt, B=(44, 45, 2), head=(0, 1)), dict(c, head=(1, 1))]; A['look'] = [dict(c, flip=1, lean=0, head=(0, 0))]
        # 사고 당일의 기록: 레버를 끝까지 내린다 / 두 팔을 벌려 부른다
        dn = dict(c, dy=-3, lean=15, A=(84, 56, -52, 0), B=(24, 46, 200), sB=1, head=(1, 2), F=(80, 0, 0), R=(38, 0, 0), hem=(-9, 9), tail=.3, wave=1, kick=5); A['lever'] = [c, mix(c, dn, .55), dn]
        ca = dict(hold=0, dy=-12, lean=-3, A=(86, 24, 42, 0), B=(17, 29, 148), sB=1, F=(74, 0, 0), R=(42, 0, 0), hem=(-6, 7), tail=.24, head=(0, -1)); A['call'] = [ca, dict(ca, A=(87, 19, 54, 0), B=(17, 24, 134), lean=-4, tail=.3, wave=2)]
        A['kneel'] = [dict(c, dy=-4, lean=8, head=(1, 2), F=(80, 0, 0), R=(40, 0, -30), hem=(-8, 12), kick=6, tail=.2), dict(dy=9, hold=0, lean=11, head=(2, 4), F=(84, 0, 0), R=(26, 0, -84), hem=(-14, 14), short=15, kick=8, tail=.5, wave=2, A=(84, 46, -58, 0), B=(42, 54, -70)), dict(dy=9, hold=0, lean=13, head=(2, 5), F=(84, 0, 0), R=(26, 0, -84), hem=(-14, 14), short=15, kick=8, tail=.44, wave=3, A=(84, 48, -62, 0), B=(42, 55, -76))]
        return A

class janus2(janus):
    """빨간불이 켜진 뒤. 동작은 같고 옷과 얼굴만 다르다"""
    hot = True; _H = hot_head(); _T = dot(TORSO, TEAR); _L = notch(LOWER.copy(), [(8, 80), (15, 80), (13, 66)], [(20, 80), (25, 80), (24, 70)], [(33, 94), (40, 94), (36, 75)], [(53, 91), (59, 90), (55, 76)], [(69, 86), (75, 85), (71, 74)])
    _R = notch(REF.copy(), [(8, 80), (15, 80), (13, 66)], [(20, 80), (25, 80), (24, 70)], [(33, 94), (40, 94), (36, 75)], [(53, 91), (59, 90), (55, 76)], [(69, 86), (75, 85), (71, 74)]); _h = _H[..., 3] > 0; _R[_h] = _H[_h]; _R = dot(_R, TEAR); kit = dict(REF=_R, HEAD=_H, TORSO=_T, LOWER=_L)
