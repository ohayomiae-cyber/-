"""3스테이지 중간보스: 까마귀들의 우두머리, 뤼키오스. 전령 까마귀와 같은 색이지만 사람보다 크다.
깃은 한 장씩 그려 겹치고, 몸통은 두께가 있는 덩어리를 매끈하게 이어 붙인 다음 잔깃을 얹어 다섯 색으로 찍는다. 장면마다 날개의 뼈대 · 몸의 기울기 · 디딘 자리를 따로 정한다.
눈금은 도트, 땅(또는 앉은 자리)이 y = 0, 위가 -, 바라보는 쪽이 +x"""
import numpy as np
from pix import rgb
W, H, OX, OY = 400, 330, 200, 245
V = lambda *a: np.array(a, float)
K = '0b0a12'; SKIN = ['0b0a12', '15131f', '262340', '423d66', '7a74aa']; BACK = ['0b0a12', '100e1a', '1a1828', '262340', '37325a']
QUILL = dict(dark=('15131f', '262340', '4a4570', 'aeaad4'), gold=('4a230c', 'a4550d', 'df8c1e', 'fdf0a8'), far=('100e1a', '1a1828', '322e50', '625c8f'), fargold=('3a1c10', '7a3d10', 'b8691a', 'f3b011'), white=('6f699f', 'b4aed0', 'e6e2f2', 'ffffff'), gild=('15131f', '262340', '4a4570', 'f9c31e'))
GOLD = ('4a2c22', '8a5a1c', 'd9992b', 'ffd66b', 'fffbe0'); HORN = ('15131f', '2a2636', '474057', '8d86a8'); LEG = ('15131f', '37314a', '6b6484')
gy, gx = (np.mgrid[:H, :W] + .5) - np.array([OY, OX])[:, None, None]
def hx(c): return rgb('#' + c)
def ease(k): return k * k * (3 - 2 * k)
def U(a): return V(np.cos(np.radians(a)), -np.sin(np.radians(a)))
def inside(pts):
    P = [tuple(p) for p in pts]; X = [p[0] for p in P]; Y = [p[1] for p in P]; x0, x1 = int(max(0, min(X) + OX - 1)), int(min(W, max(X) + OX + 2)); y0, y1 = int(max(0, min(Y) + OY - 1)), int(min(H, max(Y) + OY + 2)); m = np.zeros((H, W), bool)
    if x1 <= x0 or y1 <= y0: return m
    q = m[y0:y1, x0:x1]; A, B = gx[y0:y1, x0:x1], gy[y0:y1, x0:x1]
    for (a, b), (c, d) in zip(P, P[1:] + P[:1]):
        if b != d: q ^= ((B > b) != (B > d)) & (A < a + (B - b) * (c - a) / (d - b))
    return m
def hash1(n): return np.modf(np.abs(np.sin(n * 12.9898 + 4.1) * 43758.5453))[0]
def grow(m): q = m.copy(); q[1:] |= m[:-1]; q[:-1] |= m[1:]; q[:, 1:] |= m[:, :-1]; q[:, :-1] |= m[:, 1:]; return q
def rim(a, c=K): m = a[..., 3] > 0; q = grow(m) & ~m; a[q] = (*hx(c), 255); return a
def over(out, a): m = a[..., 3] > 0; out[m] = a[m]
def stroke(a, c, *P, on=None):
    for p, q in zip(P, P[1:]):
        n = int(max(abs(q[0] - p[0]), abs(q[1] - p[1]), 1) + .999)
        for i in range(n + 1):
            x, y = int(np.floor(p[0] + (q[0] - p[0]) * i / n)) + OX, int(np.floor(p[1] + (q[1] - p[1]) * i / n)) + OY
            if 0 <= x < W and 0 <= y < H and (on is None or on[y, x]): a[y, x] = (*hx(c), 255)

class Mass:
    """덩어리들을 매끈하게 이어 붙인 몸. bone(a, b, ra, rb): 끝이 둥근 원뿔. fur: 깃끝이 향하는 쪽(+1 이면 a→b)"""
    def __init__(s): s.S = np.full((H, W), 1e3); s.Z = np.full((H, W), -60.); s.fur = np.zeros((H, W))
    def bone(s, a, b, ra, rb, z=0, k=5, fur=1, amp=1., edge=(1.6, 1.6), size=(11, 6), seed=0):
        a, b = V(*a), V(*b); d = b - a; L = np.hypot(*d) + 1e-6; d /= L; X, Y = gx - a[0], gy - a[1]; u = X * d[0] + Y * d[1]; v = -X * d[1] + Y * d[0]; h = np.clip(u / L, 0, 1); r = ra + (rb - ra) * h; dist = np.hypot(u - h * L, v)
        lu, lv = size; row = np.floor(v / lv + 100); f = np.abs(v / lv + 100 - row - .5) * 2; q = u * fur / lu + .5 * (row % 2) + hash1(row + seed * 17) * .3 - f * .42; saw = q - np.floor(q)                    # 겹겹이 누운 잔깃. 뿌리에서 끝으로 갈수록 솟았다가 뚝 떨어진다
        qe = u * fur / (lu * .8) + hash1(np.sign(v) * 3 + seed * 5); S = dist - r - (qe - np.floor(qe)) * np.where(v < 0, edge[0], edge[1]); z1 = z + np.where(dist < r, np.sqrt(np.maximum(r * r - dist * dist, 0)), -(dist - r) * 1.4)
        kk = np.clip(.5 + .5 * (z1 - s.Z) / k, 0, 1); s.Z = s.Z * (1 - kk) + z1 * kk + k * kk * (1 - kk); k2 = min(k, 6); hh = np.clip(.5 + .5 * (s.S - S) / k2, 0, 1); s.S = s.S * (1 - hh) + S * hh - k2 * hh * (1 - hh) * .5; s.fur = np.where(kk > .5, (saw - .5) * amp, s.fur); return s
    def paint(s, out, ramp=SKIN, th=(.24, .47, .7, .9), light=(-.42, -.72, .55)):
        on = s.S < 0; Zy, Zx = np.gradient(s.Z + s.fur * 2.); n = np.stack([-Zx, -Zy, np.full(s.Z.shape, 1.15)]); n /= np.sqrt((n * n).sum(0)); L = V(*light); L /= np.sqrt(L @ L); lam = np.clip((n * L[:, None, None]).sum(0), 0, 1); t = sum((lam > q).astype(int) for q in th)
        for _ in range(2): N = np.stack([np.roll(t, q, (0, 1)) for q in ((0, 1), (0, -1), (1, 0), (-1, 0))]); t = np.where((N != t).all(0) & on, np.sort(N, 0)[1], t)                    # 외톨이 도트를 이웃 색으로
        a = np.zeros((H, W, 4), np.uint8); a[on, :3] = np.array([hx(c) for c in ramp])[t][on]; a[on, 3] = 255; over(out, rim(a)); return on

# ── 깃 ──
def quill(out, b, ang, L, w, kind='dark', s=1, bend=.1, notch=0):
    """깃 한 장. b = 뿌리, ang = 뻗은 쪽, s = 빛을 받는 쪽(앞전)이 어느 쪽인가, bend = 끝이 뒤로 휜 정도"""
    C = QUILL[kind]; e = U(ang); n = V(e[1], -e[0]) * s; P = lambda t, v: tuple(V(*b) + e * L * t + n * (w * v - bend * L * t * t)); a = np.zeros((H, W, 4), np.uint8)
    m = inside([P(0, .2), P(.2, .42), P(.5, .5), (P(.78, .44)), P(.92, .22), P(1, -.06), P(.9, -.34), P(.7, -.5), P(.4, -.5), P(.15, -.34), P(0, -.2)]); a[m] = (*hx(C[0]), 255)
    for c, q in ((C[1], [P(.02, .2), P(.2, .42), P(.5, .5), P(.8, .42), P(1, -.06), P(.74, -.12), P(.4, -.12), P(.1, -.06)]), (C[2], [P(.14, .34), P(.5, .5), P(.8, .44), P(.97, .06), P(.8, .1), P(.5, .16), P(.2, .14)]), (C[3], [P(.62, .5), P(.8, .44), P(.92, .24), P(1, -.06), P(.88, .12), P(.76, .22)])): a[inside(q) & m] = (*hx(c), 255)
    if notch: k = inside([P(.5, -.6), P(.62, -.1), P(.58, -.6)]); a[k] = 0
    stroke(a, C[0], P(.06, 0), P(.5, .04), P(.9, .0), on=m); over(out, rim(a))
def wing(out, S, a1, a2, pt, ps, sc=1., side=1, kind='dark', arm=(25, 30), white=()):
    """펼친 날개. a1, a2 = 위팔과 아래팔의 각도, pt = 가장 바깥 깃의 각도, ps = 몸에 붙은 깃의 각도. side = -1 이면 좌우를 뒤집는다"""
    f = (lambda a: a) if side > 0 else (lambda a: 180 - a); S = V(*S); E = S + U(f(a1)) * arm[0] * sc; T = E + U(f(a2)) * arm[1] * sc; N = T + U(f(pt)) * 11 * sc; pm = pt + (ps - pt) * .52; s = (1 if ps > pt else -1) * side; mix = lambda a, b, k: a + (b - a) * k; far = kind.startswith('far'); cov = 'gild' if kind == 'dark' else kind
    for i in range(9): k = i / 8; quill(out, mix(N, T, k), f(mix(pt, pm, k ** .9)), (70, 82, 87, 86, 81, 75, 69, 64, 60)[i] * sc, 11.5 * sc ** .5, kind, s, .1, i < 5)                                      # 첫째날개깃
    for i in range(9): k = (i + 1) / 9; quill(out, mix(T, E, k) if k < .8 else mix(E, S, (k - .8) * 2), f(mix(pm, ps, k)), (58, 56, 54, 52, 50, 47, 44, 40, 36)[i] * sc, 11.5 * sc ** .5, 'white' if i in white else kind, s, .08)                    # 둘째날개깃
    for i in range(11): k = i / 10; quill(out, mix(N, T, k * 2.4) if k < .42 else mix(T, E, (k - .42) / .5), f(mix(pt, ps, .04 + k * .9)), (30, 33, 35, 35, 34, 33, 32, 30, 28, 26, 24)[i] * sc, 9.5 * sc ** .5, cov, s, .08)                  # 덮깃
    for i in range(8): k = i / 7; quill(out, mix(N, T, k * 2.6) if k < .4 else mix(T, E, (k - .4) / .56), f(mix(pt, ps, .06 + k * .86)), (17, 19, 20, 20, 19, 18, 17, 16)[i] * sc, 8 * sc ** .5, 'far' if far else 'dark', s, .06)
    m = Mass(); m.bone(S, E, 9.5 * sc, 7 * sc, 0, 5, size=(8, 5), edge=(.8, .8), seed=1); m.bone(E, T, 7 * sc, 5.4 * sc, 0, 5, size=(8, 4.6), edge=(.6, .6), seed=2); m.bone(T, N, 5.2 * sc, 2.4 * sc, 0, 4, size=(8, 4), edge=(.4, .4), seed=3); m.paint(out, BACK if far else SKIN)
def folded(out, S, ang, lift=0., white=()):
    """접은 날개. S = 어깨, ang = 깃이 뻗은 쪽(몸의 뒤)"""
    S = V(*S); e = U(ang); n = V(e[1], -e[0]); n = n if n[1] < 0 else -n
    for i in range(5): quill(out, S + e * 16 + n * (i * 2.6 - 7), ang + 1 - i * .5, 78 - i * 5, 9.5, 'dark', -1, -.04)
    for i in range(6): quill(out, S + e * (14 - i * .6) + n * (i * 3.6 - 11 + lift), ang + 5 - i * 1.9, 52 - i * 2.4, 10, 'white' if i in white else 'dark', -1, -.05)
    for i in range(6): quill(out, S + e * (10 - i * .8) + n * (i * 4. - 11 + lift), ang + 7 - i * 2.4, 31 - i * 1.2, 10, 'gild', -1, -.05)
    for i in range(5): quill(out, S + e * (5 - i * .8) + n * (i * 4.4 - 9 + lift), ang + 8 - i * 3, 22 - i, 9.6, 'dark', -1, -.05)
    m = Mass(); m.bone(S + n * (lift + 1), S + e * 9 + n * (lift + 2), 11.5, 8.4, 3, 6, size=(8, 5.4), edge=(1, 2.8), seed=4); m.paint(out)

# ── 머리 ──
def head(out, c, deg, jaw=0., eye='on', crown=True, ruff=1., body=(0, 0)):
    """머리. c = 머리의 가운데, deg = 부리가 든 각도, jaw = 부리를 벌린 각도"""
    f = U(deg); u = V(-f[1], f[0]); c = V(*c); P = lambda x, y: tuple(c + f * x + u * y); C = V(9, 3.4); a = np.zeros((H, W, 4), np.uint8)
    def J(x, y): t = np.radians(jaw); d = V(x, y) - C; return P(C[0] + d[0] * np.cos(t) - d[1] * np.sin(t), C[1] + d[0] * np.sin(t) + d[1] * np.cos(t))
    def fill(c, *p, on=None): m = inside(p); m = m if on is None else m & on; a[m] = (*hx(c), 255); return m
    def flush(): over(out, rim(a)); a[:] = 0
    if jaw > 3: fill('4a1420', P(8, 0), P(30, 1), J(28, 5), J(10, 7)); fill('b0384a', J(10, 3.4), J(20, 2), J(28, 4), J(20, 5.6), J(10, 6)); flush()
    m = fill(HORN[1], J(7, 3), J(18, 3), J(30, 3.2), J(39, 5.4), J(33, 8), J(20, 9.6), J(6, 9.6)); fill(HORN[2], J(14, 3.4), J(30, 3.6), J(37, 5.2), J(28, 5.6), J(14, 5.4), on=m); flush()                                                           # 아랫부리
    m = fill(HORN[1], P(7, -9.4), P(17, -10.8), P(28, -9.6), P(37, -5.6), P(43.4, 1), P(45, 6.4), P(40.6, 3.8), P(31, 2.8), P(18, 3), P(7, 3.6)); fill(HORN[2], P(8, -9.4), P(17, -10.8), P(28, -9.6), P(37, -5.6), P(43.4, 1), P(44, 3.6), P(36, -1.4), P(27, -4.4), P(10, -4), on=m); fill(HORN[3], P(12, -10), P(18, -10.4), P(28, -9), P(36.4, -5), P(42, .4), P(34, -4.4), P(26, -7.4), P(14, -8.2), on=m); fill(HORN[0], P(10, 1.6), P(30, 1.2), P(40, 3), P(44, 5.4), P(40, 4.4), P(18, 3.8), on=m); flush()          # 윗부리. 끝이 갈고리처럼 굽었다
    out2 = out
    g = np.degrees(np.arctan2(c[1] - body[1], body[0] - c[0])); [quill(out2, c + U(g + 24 + i * 17) * 8, g + 14 + i * 9, (17 + (i % 2) * 3) * ruff, 8.4, 'dark', -1, .02) for i in range(4)]                                                                   # 목 아래로 늘어진 덥수룩한 깃
    M = Mass(); M.bone(P(-5, 1), P(3, -1), 14.5, 12.6, 0, 6, fur=-1, size=(8, 5.4), edge=(1.4, 1.2), amp=.8, seed=7); M.bone(P(2, 2), P(9, 0), 10.5, 7.6, 1, 6, fur=1, size=(7, 4.6), edge=(1, 1), amp=.7, seed=8); M.paint(out)
    m = fill(SKIN[2], P(5, -8), P(15, -9.4), P(25, -6), P(18, -5), P(23, -2.6), P(15, -2.4), P(18, .4), P(6, 1)); fill(SKIN[3], P(5, -8), P(15, -9.2), P(23, -6.4), P(14, -7), P(6, -5.6), on=m); flush()                                       # 콧등을 덮은 뻣뻣한 깃
    fill(K, P(-3.6, -8.4), P(4, -8), P(11.6, -4.4), P(8, .8), P(1, 1.4), P(-3, -2)); over(out, a); a[:] = 0
    if eye == 'calm': fill('8fb8b0', P(-1, -5.6), P(5, -5.4), P(8.6, -3), P(6, .2), P(1, .4), P(-1, -2)); fill('e6f2ea', P(0, -5), P(4, -4.8), P(4, -2.4), P(0, -2.4)); fill(K, P(3, -4.6), P(6, -4), P(5.8, -.8), P(3, -1)); fill('ffffff', P(1, -4.6), P(3, -4.4), P(2.6, -2.8), P(1, -3)); over(out, a); a[:] = 0
    elif eye == 'on': fill(GOLD[2], P(-1, -6), P(5, -5.6), P(9, -3), P(6, .2), P(1, .4), P(-1, -2)); fill(GOLD[3], P(0, -5), P(5, -4.8), P(8, -2.8), P(4, -1.2), P(0, -2)); fill(K, P(3, -4.6), P(5.6, -4), P(5.4, -.8), P(3, -1)); fill(GOLD[4], P(1, -4.6), P(3, -4.4), P(2.6, -2.8), P(1, -3)); over(out, a); a[:] = 0
    else: stroke(a, SKIN[4], P(-1, -2), P(3, -.6), P(8, -2)); over(out, a); a[:] = 0
    fill(SKIN[1], P(-5, -10), P(5, -10), P(12.6, -5.6), P(4, -6.4), P(-4, -7)); fill(SKIN[4], P(-4, -10), P(5, -9.8), P(12, -5.8), P(4, -8), P(-4, -8.6)); over(out, a); a[:] = 0                                                              # 눈두덩
    if crown:
        for k, (x, y, d, L) in enumerate(((-15, -2, 158, 13), (-13.4, -7.4, 142, 15), (-9, -11.4, 126, 16), (-3, -13.6, 112, 15), (3, -13.8, 98, 12))):                                                                                                # 금빛 월계 잎
            b = V(*P(x, y)); e = U(deg + d); n = V(e[1], -e[0]); m = fill(GOLD[2], tuple(b - n * 1.4), tuple(b + e * L * .45 - n * 3.4), tuple(b + e * L), tuple(b + e * L * .45 + n * 3.4), tuple(b + n * 1.4)); fill(GOLD[3], tuple(b), tuple(b + e * L), tuple(b + e * L * .45 + n * 3.4), on=m); fill(GOLD[4], tuple(b + e * L * .5 + n * 1.4), tuple(b + e * L), tuple(b + e * L * .5 + n * 3), on=m); over(out, rim(a, '2a1420')); a[:] = 0
    return dict(beak=P(44, 5), eye=P(4, -3), crown=P(-4, -16))
# ── 발 ──
def foot(out, hip, p, deg=0, grip=0., far=False):
    """다리 하나. hip = 넓적다리의 뿌리, p = 발가락이 만나는 자리, deg = 발바닥이 기운 각도, grip = 발톱을 오므린 정도"""
    hip, p = V(*hip), V(*p); f = U(deg); u = V(f[1], -f[0]); u = u if u[1] < 0 or abs(deg) > 90 else -u; k = p + u * 15 - f * 4; m = Mass(); m.bone(hip, k, 12.5, 5.4, 0, 5, size=(9, 5), edge=(1.4, 2.6), seed=5); a = np.zeros((H, W, 4), np.uint8); C = LEG if not far else ('100e1a', '231f30', '423c56')
    m2 = inside([tuple(k - f * 2.6), tuple(k + f * 2.4), tuple(p + f * 2 + u * 2), tuple(p - f * 2.4 + u * 2)]); a[m2] = (*hx(C[1]), 255); stroke(a, C[2], tuple(k + f * 1.4), tuple(p + f * 1 + u * 3))
    for d, L in ((8, 15), (-8, 12), (174, 9)): g = d + deg - (grip * 40 if d < 90 else -grip * 40); e = U(g); q = p + u * 1.6; t = q + e * L; n = V(e[1], -e[0]); n = n if n @ u > 0 else -n; c = U(g - (46 if d < 90 else -46)); m3 = inside([tuple(q + n * 2), tuple(t + n * 1.6), tuple(t - n * 1.8), tuple(q - n * 2)]); a[m3] = (*hx(C[1]), 255); stroke(a, C[2], tuple(q + n * .8), tuple(t + n * .8)); m4 = inside([tuple(t + n * 1.8), tuple(t + c * 6.4), tuple(t - n * 1.8)]); a[m4] = (*hx(C[0] if far else 'c9c6e8'), 255)
    over(out, rim(a)); m.paint(out, BACK if far else SKIN)

def raven(at=(-2, -47), pitch=44, neck=(26, 26), hd=-4, jaw=0., eye='on', crown=True, legs=None, near=None, far=None, tail=0., tails=None, ruff=1., white=(4, 5), air=False):
    """까마귀 한 장. at = 몸통의 가운데, pitch = 가슴을 든 각도, neck = 몸통 가운데에서 머리 가운데까지(몸의 눈금: 앞, 위), hd = 부리의 각도(세계), legs = [이쪽 (발 자리, 각도, 오므림), 저쪽], near/far = 펼친 날개의 값, 없으면 접은 날개, air = 떠 있는가(바닥에서는 꽁지와 깃이 바닥 아래로 내려가지 않는다)"""
    out = np.zeros((H, W, 4), np.uint8); at = V(*at); f = U(pitch); u = V(f[1], -f[0]); u = u if u[1] < 0 or abs(pitch) > 90 else -u; P = lambda x, y: tuple(at + f * x + u * y); back = pitch + 180; low = lambda y, L, a: a if air else min(a, 180 + np.degrees(np.arcsin(np.clip((-y - 3) / L, 0, 1)))); tl = low(P(-22, 1)[1], 56, back + (4 + tail) * ((tails or 5) - 1) / 2) - (4 + tail) * ((tails or 5) - 1) / 2; Q = legs or [((2, 0), 0, 0), ((14, 0), 0, 0)]
    if far: wing(out, P(12, 8), **far)
    if Q[1]: foot(out, P(-8, -9), *Q[1], far=True)
    n = tails or 5; [quill(out, P(-22, (i - (n - 1) / 2) * 1.6 + 1), tl + (i - (n - 1) / 2) * (4 + tail), 56 - abs(i - (n - 1) / 2) * 3, 11.5, 'dark', -1, .02) for i in range(n)]                                                            # 쐐기꼴 꽁지
    hc = V(*P(*neck)); m = Mass(); m.bone(P(12, 0), P(-22, 1), 23.5, 13, 0, 10, size=(12, 7), edge=(1.4, 2), seed=1); m.bone(P(16, 2), hc - (hc - V(*P(16, 2))) * .12, 19.5, 13.5, 2, 9, fur=-1, size=(11, 6.6), edge=(1.6, 3.6), seed=2)
    if Q[0]: foot(out, P(-6, -12), *Q[0])
    m.paint(out); q = head(out, tuple(hc), hd, jaw, eye, crown, ruff, tuple(P(8, -2)))
    if near: wing(out, P(9, 7), white=white, **near)
    elif near is None: folded(out, P(15, 3), low(P(15, 3)[1], 94, back + 2), white=white if len(white) > 2 else (3,))
    return out, dict(body=tuple(at), **q)
S_ = dict
# 날갯짓 여덟 장: 위에서 내려치고, 접어 올린다. (a1, a2, pt, ps, sc)
FLAP = [(118, 78, 84, 186, 1.), (132, 104, 112, 196, 1.), (160, 150, 158, 206, .88), (206, 232, 236, 206, .9), (238, 272, 276, 200, 1.), (226, 226, 240, 204, .86), (184, 150, 190, 208, .74), (140, 86, 124, 198, .86)]
def beat(i, tilt=0, k=1.): a, b, c, d, s = FLAP[i % 8]; return dict(a1=a + tilt, a2=b + tilt, pt=c + tilt, ps=d + tilt, sc=s * k)
def pair(i, tilt=0, k=1.): return dict(near=beat(i, tilt, k), far=dict(beat(i, tilt - 8, k * .94), kind='fargold'))
TUCK = [((-27, -14), -96, .7), ((-20, -13), -96, .7)]
def poses():
    P = {}
    P['perch'] = [S_(at=(-2, -47 + q), neck=(27, 25 + q * .4), hd=-4 + h) for q, h in ((0, 0), (.6, -1), (1.4, -2), (1.8, -2), (1.2, 5), (.4, 3))]
    P['still'] = [S_(at=(-2, -44), neck=(22, 22), hd=-16, eye='shut'), S_(at=(-2, -44), neck=(22, 22), hd=-16)]                                                                                                                             # 소품처럼 꼼짝하지 않는다 · 눈을 뜬다
    P['caw'] = [S_(at=(-4, -45), pitch=38, neck=(26, 20), hd=-22, tail=2), S_(at=(1, -47), pitch=34, neck=(36, 22), hd=16, jaw=27, tail=4, ruff=1.25), S_(at=(1, -46), pitch=34, neck=(37, 21), hd=13, jaw=22, tail=4, ruff=1.3)]
    wide = lambda a, k=1.: dict(near=dict(a1=150 - a * .3, a2=140 - a * .6, pt=150 - a, ps=236 - a * .2, sc=k, kind='gold'), far=dict(a1=150 - a * .3, a2=140 - a * .6, pt=150 - a, ps=236 - a * .2, sc=k * .96, side=-1, kind='gold'))
    P['spread'] = [S_(at=(-2, -40), pitch=36, neck=(26, 22), hd=-12, near=dict(a1=168, a2=176, pt=190, ps=212, sc=.74), far=dict(a1=168, a2=176, pt=186, ps=212, sc=.7, side=-1, kind='fargold')), S_(at=(-1, -50), pitch=50, neck=(28, 24), hd=0, jaw=12, **wide(0, .9)), S_(at=(0, -54), pitch=56, neck=(29, 24), hd=6, jaw=26, ruff=1.25, **wide(36)), S_(at=(0, -53), pitch=56, neck=(29, 24), hd=5, jaw=22, ruff=1.25, **wide(30))]          # 두 날개를 활짝 펴 몸집을 부풀린다
    P['fly'] = [S_(at=(0, -30 + (4, 1, -3, -5, -4, -1, 2, 4)[i]), pitch=10, neck=(34, 14), hd=-4, legs=TUCK, air=True, **pair(i)) for i in range(8)]
    P['hover'] = [S_(at=(-2, -44 + (4, 1, -3, -5, -4, -1, 2, 4)[i]), pitch=38, neck=(31, 20), hd=-14, legs=[((8, -6), -30, .5), ((18, -8), -30, .5)], tail=5, air=True, **pair(i, 12)) for i in range(8)]
    P['dive'] = [S_(at=(0, -40), pitch=-14, neck=(35, 12), hd=-34, air=True, legs=[((-26, -32), -120, .7), ((-19, -28), -120, .7)], near=dict(a1=120, a2=100, pt=128, ps=172, sc=.94), far=dict(a1=110, a2=92, pt=118, ps=166, sc=.9, kind='fargold')), *[S_(at=(-2, -38), pitch=-46, neck=(38, 5), hd=-50, air=True, legs=[((-24, -38), -140, .6), None], near=dict(a1=112 + q, a2=140 + q, pt=136 + q, ps=130 + q, sc=.96), far=dict(a1=104 + q, a2=132 + q, pt=128 + q, ps=124 + q, sc=.9, kind='fargold')) for q in (0, 4)]]          # 날개를 접고 부리부터 떨어진다
    st = lambda x, y, p, nk, h, w, **k: S_(at=(x, y), pitch=p, neck=nk, hd=h, legs=[((-8, 0), 0, .2), ((6, 0), 0, .2)], tail=4, **w, **k)
    P['stuck'] = [st(-2, -50, -14, (36, -4), -72, pair(0, 0, .94), eye='shut'), st(-8, -47, 0, (37, -15), -66, pair(1, 4, .92)), st(-12, -48, 6, (38, -21), -62, pair(2, 0, .92), eye='shut'), st(-6, -47, -4, (36, -11), -68, pair(6, 0, .92))]                                                              # 부리가 무대 바닥에 박혔다. 발로 버티고 날갯짓으로 뽑는다
    P['skim'] = [S_(at=(0, -30 + q), pitch=3, neck=(36, 10), hd=-3, jaw=8, air=True, legs=[((14, -2 + q), -8, .1), ((24, -4 + q), -8, .1)], near=dict(a1=176, a2=182 + q * 2, pt=190 + q * 3, ps=206, sc=1.), far=dict(a1=140, a2=128, pt=132 - q * 2, ps=176, sc=.94, kind='fargold')) for q in (0, 2)]          # 바닥을 스치며 난다
    P['volley'] = [S_(air=True, at=(-4, -46), pitch=48, neck=(29, 22), hd=-6, legs=[((6, -8), -30, .5), ((16, -10), -30, .5)], tail=8, near=dict(a1=128, a2=112, pt=126, ps=210, sc=1., kind='gold'), far=dict(a1=112, a2=94, pt=104, ps=186, sc=.96, kind='fargold')), S_(air=True, at=(-6, -48), pitch=54, neck=(28, 22), hd=-4, jaw=10, legs=[((4, -10), -30, .5), ((14, -12), -30, .5)], tail=10, near=dict(a1=118, a2=96, pt=108, ps=200, sc=1.04, kind='gold'), far=dict(a1=100, a2=80, pt=88, ps=176, sc=1., kind='fargold')),
                   S_(air=True, at=(4, -42), pitch=30, neck=(32, 18), hd=-18, jaw=24, legs=[((6, -4), -50, .5), ((16, -6), -50, .5)], near=dict(a1=310, a2=338, pt=342, ps=250, sc=1.), far=dict(a1=20, a2=8, pt=10, ps=-60, sc=.96, kind='fargold')), S_(air=True, at=(2, -42), pitch=34, neck=(31, 19), hd=-14, jaw=8, legs=[((6, -4), -40, .5), ((16, -6), -40, .5)], near=dict(a1=266, a2=290, pt=294, ps=214, sc=.96), far=dict(a1=250, a2=280, pt=286, ps=214, sc=.9, kind='fargold'))]          # 두 날개를 등 뒤로 젖혔다가 앞으로 뿌린다
    P['slap'] = [S_(at=(-8, -45), pitch=40, neck=(27, 24), hd=-8, near=dict(a1=150, a2=134, pt=146, ps=214, sc=.96), far=dict(a1=140, a2=124, pt=134, ps=204, sc=.86, kind='fargold')), S_(at=(-10, -46), pitch=44, neck=(27, 24), hd=-6, jaw=10, near=dict(a1=134, a2=108, pt=118, ps=204, sc=1.02), far=dict(a1=130, a2=110, pt=120, ps=198, sc=.9, kind='fargold')),
                 S_(at=(4, -42), pitch=26, neck=(33, 20), hd=-14, jaw=20, legs=[((-6, 0), 0, 0), ((10, 0), 0, 0)], near=dict(a1=318, a2=352, pt=350, ps=286, sc=1.06), far=dict(a1=196, a2=200, pt=206, ps=190, sc=.8, kind='fargold')), S_(at=(5, -41), pitch=24, neck=(33, 19), hd=-14, jaw=10, legs=[((-6, 0), 0, 0), ((10, 0), 0, 0)], near=dict(a1=312, a2=342, pt=344, ps=268, sc=.84), far=dict(a1=196, a2=204, pt=214, ps=190, sc=.8, kind='fargold'))]                    # 한쪽 날개로 앞을 후려친다
    P['hop'] = [S_(at=(-4, -40), pitch=32, neck=(28, 20), hd=-8), S_(at=(2, -52), pitch=30, neck=(31, 20), hd=-4, legs=[((-8, -4), -40, .3), ((4, -8), -40, .3)], near=dict(a1=160, a2=156, pt=168, ps=204, sc=.78), far=dict(a1=150, a2=146, pt=156, ps=200, sc=.72, kind='fargold')), S_(at=(0, -42), pitch=38, neck=(27, 22), hd=-8, near=dict(a1=186, a2=192, pt=204, ps=214, sc=.66), far=dict(a1=170, a2=178, pt=192, ps=210, sc=.62, kind='fargold'))]
    P['land'] = [S_(at=(-6, -56), pitch=56, neck=(27, 24), hd=-14, legs=[((10, -6), 24, 0), ((20, -8), 24, 0)], tail=9, near=dict(a1=130, a2=96, pt=106, ps=208, sc=1.), far=dict(a1=116, a2=84, pt=90, ps=192, sc=.94, kind='fargold')), S_(at=(-2, -40), pitch=36, neck=(27, 21), hd=-10, near=dict(a1=170, a2=160, pt=172, ps=212, sc=.84), far=dict(a1=156, a2=146, pt=156, ps=204, sc=.8, kind='fargold'))]
    P['hurt'] = [S_(at=(-8, -48), pitch=58, neck=(24, 20), hd=34, jaw=30, eye='shut', near=dict(a1=176, a2=200, pt=214, ps=228, sc=.9), far=dict(a1=60, a2=40, pt=30, ps=-30, sc=.84, kind='fargold')), S_(at=(-5, -43), pitch=40, neck=(27, 20), hd=-20, jaw=14, near=dict(a1=180, a2=196, pt=206, ps=216, sc=.7), far=dict(a1=170, a2=190, pt=206, ps=212, sc=.7, kind='fargold'))]
    P['daze'] = [S_(at=(-4, -38 + q), pitch=24, neck=(33, 8 - q), hd=-28, jaw=6, eye='shut', near=dict(a1=206, a2=196 + q * 2, pt=196 + q * 2, ps=214, sc=.86), far=dict(a1=334, a2=352 - q * 2, pt=350 - q * 2, ps=300, sc=.76, kind='fargold')) for q in (0, 1.4, 2, .8)]                                                    # 현에서 떨어져 정신이 없다. 두 날개가 바닥에 끌린다
    P['fall'] = [S_(air=True, at=(0, -40), pitch=-24, neck=(33, 10), hd=8, jaw=26, eye='shut', legs=[((-10, -16), -110, .7), ((2, -14), -110, .7)], near=dict(a1=112 + q, a2=80 + q, pt=70 + q, ps=150 + q, sc=.94), far=dict(a1=76 + q, a2=52 + q, pt=40 + q, ps=120 + q, sc=.9, kind='fargold')) for q in (0, 12)]                                                    # 날개가 바람에 뒤집힌 채 떨어진다
    dn = lambda q, e: S_(at=(-4, -19 + q), pitch=4, neck=(35, -4 - q), hd=-8, eye=e, crown=False, ruff=.6, legs=[None, None], near=dict(a1=196, a2=186, pt=188, ps=200, sc=.98), far=dict(a1=20, a2=2, pt=-3, ps=-26, sc=.86, kind='fargold'))
    P['down'] = [S_(at=(-4, -30), pitch=10, neck=(34, 4), hd=-16, jaw=16, eye='shut', crown=False, legs=[None, None], near=dict(a1=160, a2=146, pt=152, ps=196, sc=.96), far=dict(a1=50, a2=34, pt=26, ps=-20, sc=.9, kind='fargold')), dn(0, 'shut'), dn(1.2, 'shut'), dn(1.2, 'calm'), S_(at=(-4, -30), pitch=24, neck=(31, 16), hd=-14, eye='calm', crown=False, near=dict(a1=172, a2=186, pt=192, ps=212, sc=.86), far=dict(a1=26, a2=8, pt=2, ps=-22, sc=.8, kind='fargold'))]
    W3 = (1, 2, 3, 4, 5, 6, 7); P['free'] = [S_(o, crown=False, eye='calm', white=W3) for o in P['fly']]; P['calm'] = [S_(o, crown=False, eye='calm', white=(1, 2, 3, 4)) for o in P['perch']]; P['rise'] = [S_(P['spread'][0], crown=False, eye='calm', white=W3), S_(P['spread'][1], crown=False, eye='calm', jaw=0, white=W3)]
    return P
POSE = poses()
class lykeios:
    W, H, OX, OY = W, H, OX, OY
    @staticmethod
    def draw(o): o = dict(o); a, q = raven(**{**POSE[o.pop('fn')][o.pop('i')], **o}); return a, {k: (float(x), float(y)) for k, (x, y) in q.items()}
    @staticmethod
    def anims(): return {n: [dict(fn=n, i=i) for i in range(len(L))] for n, L in POSE.items()}
if __name__ == '__main__':
    import sys; from PIL import Image, ImageDraw
    out, z, names = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(','); per = int(sys.argv[4]) if len(sys.argv) > 4 else 6; A = lykeios.anims(); rows = [(n, A[n][j:j + per], j) for n in names for j in range(0, len(A[n]), per)]; X0, X1, Y0, Y1 = map(int, sys.argv[5].split(',')) if len(sys.argv) > 5 else (-190, 190, -210, 60); w, h = X1 - X0, Y1 - Y0; im = Image.new('RGB', (per * w * z, len(rows) * h * z), (40, 40, 50)); d = ImageDraw.Draw(im)
    for r, (n, L, j) in enumerate(rows):
        for c, o in enumerate(L): a, q = lykeios.draw(o); b = np.full((H, W, 3), (92, 98, 112), np.uint8); b[OY + 1] = (30, 30, 40); m = a[..., 3] > 0; b[m] = a[m][:, :3]; im.paste(Image.fromarray(b[OY + Y0:OY + Y1, OX + X0:OX + X1]).resize((w * z, h * z), 0), (c * w * z, r * h * z)); d.text((c * w * z + 4, r * h * z + 2), f'{n}{j + c}', fill=(255, 255, 255))
    im.save(out)
