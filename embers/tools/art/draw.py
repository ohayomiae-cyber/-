"""사람을 한 장면씩 그리는 붓.
머리와 몸통은 원본 도트(src/hero.png)의 픽셀을 그대로 쓰고, 팔다리는 관절 자리만 받아 원본의 색·굵기·주름으로 그때그때 새로 그린다.
그림을 돌리거나 늘리지 않으므로 선이 끊기지 않는다. 좌표는 원본 그림 안의 (열, 행)."""
import os
import numpy as np
from PIL import Image
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
FX, FY = 24, 93                                  # 원본에서 발 중앙이 놓인 자리
INK, BLACK = (23, 14, 32), (16, 14, 24)
HERO = dict(coat=[(76, 81, 106), (45, 39, 65), (31, 21, 46)], pants=[(56, 52, 79), (38, 30, 52), (23, 15, 39)], trim=[(115, 98, 92), (84, 70, 70)], glove=[(90, 50, 40), (123, 80, 55), (52, 30, 29)],
            boot=[(72, 62, 67), (38, 30, 52)], shoe=[(93, 90, 92), (164, 159, 152), (62, 55, 59)], button=(164, 159, 152), belt=[(116, 86, 46), (91, 67, 39)])

def load(n): return np.array(Image.open(os.path.join(SRC, n + '.png')).convert('RGBA'))
def rows(d, W=50, H=94):
    m = np.zeros((H, W), bool)
    for k, (a, b) in d.items():
        for y in (range(k[0], k[1] + 1) if isinstance(k, tuple) else (k,)): m[y, a:b + 1] = True
    return m
def D(deg): t = np.radians(deg); return np.array([np.sin(t), np.cos(t)])           # 0 = 아래, 90 = 앞

class Frame:
    """원본 좌표로 그리는 도화지. 원본의 발 중앙(fx, fy)이 (ox, oy) 에 온다"""
    def __init__(self, W, H, ox, oy, fx=FX, fy=FY): self.W, self.H = W, H; self.X, self.Y = ox - fx, oy - fy; self.a = np.zeros((H, W, 4), np.uint8); y, x = np.mgrid[:H, :W]; self.gx, self.gy = x - self.X + .5, y - self.Y + .5
    def layer(self): return np.zeros_like(self.a)
    def fill(self, a, m, c): a[m] = (*c[:3], 255)
    def over(self, a): m = a[..., 3] > 0; self.a[m] = a[m]
    def line(self, a, m=None, ink=INK, inside=False):
        """모양 바깥에 한 칸 외곽선"""
        s = a[..., 3] > 0; g = np.zeros_like(s); g[1:] |= s[:-1]; g[:-1] |= s[1:]; g[:, 1:] |= s[:, :-1]; g[:, :-1] |= s[:, 1:]; a[g & ~s] = (*ink, 255); return a
    def stamp(self, a, src, x, y, sh=None):
        """도트 조각을 그대로 옮긴다. sh(행) = 그 줄을 옆으로 옮길 칸 수"""
        h, w = src.shape[:2]
        for j in range(h):
            Y = int(round(y)) + j + self.Y; m = src[j, :, 3] > 0
            if not m.any() or not 0 <= Y < self.H: continue
            X = np.nonzero(m)[0] + int(round(x)) + self.X + (sh(j) if sh else 0); ok = (X >= 0) & (X < self.W); a[Y, X[ok]] = src[j][m][ok]
    def poly(self, a, pts, c):
        """꼭짓점으로 그린 면"""
        p = np.array(pts, float); x, y = self.gx, self.gy; q = np.zeros(x.shape, bool); n = len(p)
        for i in range(n):
            (x0, y0), (x1, y1) = p[i], p[(i + 1) % n]
            if y0 != y1: q ^= ((y0 <= y) != (y1 <= y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
        self.fill(a, q, c); return q
    def tube(self, pts, rad, bend=4.):
        """부드럽게 굽는 관. (안쪽 마스크, 길이 방향 u 0..1, 옆 방향 v -1..1, 바깥쪽을 보는 방향 nx ny)"""
        P = [np.array(p, float) for p in pts]; S = []
        for i in range(len(P) - 1):                                              # 모서리를 둥글린 중심선
            a, b = P[i], P[i + 1]; L = np.linalg.norm(b - a) + 1e-6; d = (b - a) / L; s0 = min(bend, L * .45) if i else 0; s1 = min(bend, L * .45) if i < len(P) - 2 else 0
            if i:
                p0 = P[i] - (P[i] - P[i - 1]) / (np.linalg.norm(P[i] - P[i - 1]) + 1e-6) * min(bend, np.linalg.norm(P[i] - P[i - 1]) * .45); p2 = a + d * s0
                for t in np.linspace(0, 1, 14): S.append((1 - t) ** 2 * p0 + 2 * t * (1 - t) * a + t * t * p2)
            for t in np.linspace(0, 1, 40): S.append(a + d * (s0 + (L - s0 - s1) * t))
        S = np.array(S); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]; u = l / l[-1]; r = np.interp(u, [k for k, _ in rad], [v for _, v in rad])
        T = np.gradient(S, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; dx = self.gx[..., None] - S[:, 0]; dy = self.gy[..., None] - S[:, 1]; d = np.hypot(dx, dy); k = (d - r).argmin(2); I = np.indices(k.shape)
        dx, dy, dd = dx[I[0], I[1], k], dy[I[0], I[1], k], d[I[0], I[1], k]; m = dd <= r[k]; t = T[k]
        return m, u[k], (dx * -t[..., 1] + dy * t[..., 0]) / r[k], dx / r[k], dy / r[k]

def _poly(pts):
    p = np.array(pts, float)
    def f(u, v):
        q = np.zeros(u.shape, bool)
        for i in range(len(p)):
            (x0, y0), (x1, y1) = p[i], p[(i + 1) % len(p)]
            if y0 != y1: q ^= ((y0 <= v) != (y1 <= v)) & (u < (x1 - x0) * (v - y0) / (y1 - y0) + x0)
        return q
    return f

# 바지 주름 (u = 엉덩이 0 → 발목 1, v = 뒤 -1 → 앞 +1). 원본 왼다리의 주름 자리를 따랐다
FOLDS = [_poly(p) for p in ([(.10, .15), (.34, -.75), (.42, -.75), (.24, .35)], [(.40, 1.1), (.50, .1), (.56, .1), (.50, 1.1)], [(.66, -1.1), (.74, .3), (.80, .3), (.76, -1.1)])]

def leg(f, hip, knee, ank, shoe=0, pal=HERO, far=False, flip=False):
    """다리 하나. shoe = 발끝이 들린 각도(+), 뒤꿈치가 들린 각도(-)"""
    a = f.layer(); P = pal['pants']; hip, knee, ank = (np.array(p, float) for p in (hip, knee, ank)); d = ank - knee; d = d / (np.linalg.norm(d) + 1e-6)
    foot(f, a, ank, shoe, pal, d)
    c = ank - d * 1.5; m, u, v, nx, ny = f.tube([hip, knee, c], [(0, 5.3), (.3, 5.0), (.55, 4.6), (.8, 4.9), (.92, 4.4), (1, 3.5)])
    m &= u < .999
    s = nx * .55 - ny * .5; f.fill(a, m, P[0]); f.fill(a, m & (s < -.18), P[1]); [f.fill(a, m & g(u, v), P[1]) for g in FOLDS]; f.fill(a, m & (s < -.74), P[2])
    if far: f.fill(a, m & (s < .1), P[1]); f.fill(a, m & (s < -.5), P[2])
    f.fill(a, m & (u > .93), P[1]); f.line(a); return a

def foot(f, a, ank, deg, pal, d):
    """작업화: 앞코에 밝은 쇠가 덮인 원본의 신발"""
    B, S = pal['boot'], pal['shoe']; t = np.radians(deg); ex = np.array([np.cos(t), -np.sin(t)]); ey = np.array([np.sin(t), np.cos(t)]); o = np.array(ank, float) + ey * 1.2; q = lambda x, y: tuple(o + ex * x + ey * y)
    m, *_ = f.tube([np.array(ank) - d * 3, np.array(ank) + ey * 2], [(0, 3.1), (1, 3.4)]); f.fill(a, m, B[0]); m2, u, v, nx, ny = f.tube([np.array(ank) - d * 3, np.array(ank) + ey * 2], [(0, 3.1), (1, 3.4)]); f.fill(a, m2 & (nx < -.2), B[1])
    f.poly(a, [q(-4, 1), q(1, -.6), q(4.4, 0), q(8.6, 1.6), q(9.8, 3.6), q(9.8, 6), q(-4, 6)], S[0]); f.poly(a, [q(-4, .6), q(-.4, 0), q(1.6, 4), q(-4, 4)], B[1]); f.poly(a, [q(2.6, .2), q(4.8, .2), q(8.2, 1.4), q(8, 2.4), q(3.2, 1.6)], S[1]); f.poly(a, [q(-4, 4.7), q(9.9, 4.7), q(9.9, 6.1), q(-4, 6.1)], S[2])

SLEEVE = [(0, 1.7), (.1, 2.5), (.2, 3.2), (.36, 3.9), (.6, 4.7), (.86, 4.8), (1, 4.4)]       # 소매 굵기: 원본처럼 어깨가 가장 좁고 팔꿈치 아래가 가장 넉넉하다
def arm(f, sh, el, wr, pal=HERO, fist='side', far=False, open_=False):
    """팔 하나: 비스듬한 어깨 덧댐 → 아래로 갈수록 넉넉한 소매 → 걷은 단 → 가죽 장갑"""
    a = f.layer(); C, T, G = pal['coat'], pal['trim'], pal['glove']; sh, el, wr = (np.array(p, float) for p in (sh, el, wr)); d = wr - el; d /= np.linalg.norm(d) + 1e-6; n = np.array([-d[1], d[0]])
    # 장갑
    h = f.layer(); c = wr + d * 4.6; m, u, v, nx, ny = f.tube([wr + d * .4, c + d * .6], [(0, 3.2), (.4, 3.9), (1, 3.9)]); f.fill(h, m, G[0]); s = nx * -.2 - ny * .9; f.fill(h, m & (s > .35), G[1]); f.fill(h, m & (s < -.62), G[2])
    for k in (-.9, 1.3): q = [c + d * 1.2 + n * k, c + d * 5 + n * k * 1.4, c + d * 5 + n * (k * 1.4 + .95), c + d * 1.2 + n * (k + .95)]; f.fill(h, f.poly(f.layer(), q, G[2]) & m, G[2])
    f.line(h, ink=BLACK); a[h[..., 3] > 0] = h[h[..., 3] > 0]
    # 소매
    s_ = f.layer(); e = wr - d * 2.4; m, u, v, nx, ny = f.tube([sh, el, e], SLEEVE, 5.); s = nx * -.45 - ny * .75; f.fill(s_, m, C[0]); f.fill(s_, m & (s < -.36), C[1]); f.fill(s_, m & (s < -.88), C[2])
    f.fill(s_, m & _poly([(.52, 1.1), (.60, -.2), (.67, -.2), (.63, 1.1)])(u, v), C[1]); f.fill(s_, m & _poly([(.74, -1.1), (.80, .1), (.85, .1), (.83, -1.1)])(u, v), C[1])
    # 어깨 덧댐은 바깥쪽에 비스듬히 얹힌 작은 조각이다
    q = el - sh; q /= np.linalg.norm(q) + 1e-6; o = np.array([-q[1], q[0]]); o = o if o @ (.9 if far else -.9, -.6) > 0 else -o; A, B = ((f.gx - sh[0]) * w[0] + (f.gy - sh[1]) * w[1] for w in (q, o))
    f.fill(s_, m & (A < 5.2) & (B < 1.6), C[1]); f.fill(s_, m & (A < 3.6 + B * .5) & (B > -1.3), T[0]); t = A - B * .3; f.fill(s_, m & (t > 5.2) & (t < 6.4), T[0]); f.fill(s_, m & (t > 5.2) & (t < 6.4) & (B < -1.6), T[1])
    f.line(s_, ink=(31, 21, 46)); a[s_[..., 3] > 0] = s_[s_[..., 3] > 0]
    # 걷은 단
    k = f.layer(); q = [e - n * 4.7 + d * -.6, e + n * 4.7 + d * -.6, wr + n * 4.3 + d * 1.2, wr - n * 4.3 + d * 1.2]; m = f.poly(k, q, T[0]); lo = (f.gx - e[0]) * 0 + (f.gy - e[1]) > 1.6 + abs(d[0]) * 1.5; f.fill(k, m & lo & (abs(d[0]) > .5), T[1]); f.line(k); a[k[..., 3] > 0] = k[k[..., 3] > 0]
    return a, wr + d * 5

# ── 원본에서 떼어 둔 머리와 몸통 ──
HEAD = rows({(0, 24): (0, 49), 25: (24, 31), 26: (25, 30)})
ARM_N = rows({29: (15, 19), 30: (14, 19), 31: (13, 18), (32, 38): (10, 18), (39, 43): (7, 19), (44, 48): (6, 18), (49, 61): (7, 17)})
ARM_F = rows({31: (32, 32), 32: (32, 33), (33, 43): (32, 40), 44: (33, 40), (45, 52): (33, 40), 53: (34, 40), (54, 58): (35, 40), (59, 61): (34, 40)})
TORSO = rows({(25, 58): (0, 49), 59: (25, 33)}) & ~HEAD & ~ARM_N & ~ARM_F
LEGS = rows({(59, 92): (0, 49)}) & ~ARM_N & ~ARM_F & ~TORSO
BUTTONS = ((27, 28), (27, 33), (27, 38), (28, 44), (28, 54)); DROP = (41, 36, 47, 57, 42, 31)

class Body:
    """옷차림 한 벌. src 는 원본과 같은 배치의 50x94 도트"""
    def __init__(self, src, pal=HERO, head=None):
        cut = lambda m: np.where(m[..., None], src, 0).astype(np.uint8); self.pal = pal; self.head = cut(HEAD) if head is None else head; self.armN, self.armF, self.torso, self.legs = cut(ARM_N), cut(ARM_F), cut(TORSO), cut(LEGS)
        # 팔이 떠난 자리에 드러나는 옷자락을 그늘색으로 그려 넣은 몸통
        t = self.torso.copy(); sh, ink = pal['coat'][1], pal['coat'][2]
        for y in range(30, 59):
            l = {30: 20, 31: 19, 32: 18}.get(y, 17); r = {30: 31, 31: 32, 32: 33}.get(y, 34)
            for x in range(l, 24):
                if not t[y, x, 3] and not HEAD[y, x]: t[y, x] = (*(ink if x == l else sh), 255)
            for x in range(29, r + 1):
                if not t[y, x, 3]: t[y, x] = (*(ink if x == r else sh), 255)
        t[58, 17:25] = (*ink, 255); t[59, 25:35] = (*ink, 255); self.full = t
        self.bare = t.copy(); b = pal['coat'][0]
        for x, y in BUTTONS: self.bare[y:y + 3, x:x + 3] = (*b, 255)

    def coat(self, f, lean, dx, dy, sway=0, breath=0):
        """몸통. 숙일 때는 줄을 옆으로 한 칸씩 밀고(선이 이어진다) 단추는 온전한 모양으로 다시 단다. 돌려주는 값: 행 → 옮겨진 자리"""
        a = f.layer(); k = np.tan(np.radians(lean)); n = min(len(DROP), int(round(abs(k) * 6.5))); gone = set(DROP[:n]); at = {}; y1 = 59
        for y in range(59, 24, -1):
            if y in gone: at[y] = at[y + 1]; continue
            s = int(round((58 - y) * k)) + (int(round(sway * (y - 52) / 7)) if y > 52 else 0); at[y] = (s + dx, y1 + dy + (breath if y < 48 else 0)); y1 -= 1
        for y in range(25, 60):
            if y in gone: continue
            (s, Y) = at[y]; row = self.bare[y]; m = row[:, 3] > 0; X = np.nonzero(m)[0] + s + f.X; ok = (X >= 0) & (X < f.W)
            for YY in ((Y, Y - 1) if breath < 0 and y == 48 else (Y,)): a[YY + f.Y, X[ok]] = row[m][ok]
        for x, y in BUTTONS:
            s, Y = at[y]; X = x + s + f.X; a[Y + f.Y:Y + f.Y + 3, X:X + 3] = self.full[y:y + 3, x:x + 3]
        f.over(a); return at

    def draw(self, f, p):
        """p: 관절 각도(0 = 아래, + = 앞)로 적은 한 장면"""
        g = lambda k, d=0: p.get(k, d); pal = self.pal; rest = g('rest', ''); lean = g('lean'); pts = {}
        hip = {'N': np.array([20.6, 60.]), 'F': np.array([28.4, 60.])}; L = {}; low = []
        for s in 'NF':
            kn = hip[s] + D(g('t' + s)) * 14.6; u = g('t' + s) - g('k' + s); an = kn + D(u) * 11.4; air = g('air')
            ft = g('f' + s, None); ft = ft if ft is not None else (u * .75 - 8 if air else (u + 16 if u < -16 else max(0, min(20, u - 8)))); L[s] = (kn, an, ft); t = np.radians(ft)
            low += [an[1] + 1.2 * np.cos(t) + 6.1 * np.cos(t) - x * np.sin(t) for x in (-4, 9.8)]
        dy = int(round(g('dy') if (g('air') or 'legs' in rest) else 92.6 - max(low) - g('up') + g('dy'))); dx = int(round(g('dx'))); off = np.array([dx, dy]); br = g('breath')
        k = np.tan(np.radians(lean)); n = min(len(DROP), int(round(abs(k) * 6.5))); at = lambda y: np.array([int(round((58 - y) * k)), n if y < 42 else n // 2]); tw = g('twist')
        def hand(s):
            if s in rest: f.stamp(f.a, self.armN if s == 'N' else self.armF, dx + at(33)[0], dy + br + at(33)[1] + g('ay')); q = np.array([13., 56.] if s == 'N' else [37., 56.]); return q + off + at(33) + (0, br)
            sh = (np.array([17. + tw, 32.]) if s == 'N' else np.array([32.2 - tw, 32.6])) + at(33) + off + (max(0, min(g('s' + s), 90)) * (.026 if s == 'N' else 0), br); el = sh + D(g('s' + s)) * 11.6; wr = el + D(g('s' + s) + g('e' + s)) * 8.6; a, h = arm(f, sh, el, wr, pal, far=s == 'F'); f.over(a); return h
        if not g('farFront'): pts['far'] = hand('F')
        if 'legs' in rest: f.stamp(f.a, self.legs, dx, dy)
        else:
            for s in ('NF' if g('cross') else 'FN'): f.over(leg(f, hip[s] + off - (0, 2), L[s][0] + off, L[s][1] + off, L[s][2], pal, far=s == 'F'))
        if rest == 'NFlegs' and not lean and not br: f.stamp(f.a, self.torso, dx, dy); j = {26: (dx, 26 + dy)}
        else: j = self.coat(f, lean, dx, dy, g('sway'), br)
        hx, hy = j[26][0] + g('hx'), j[26][1] - 26 + g('hy'); hw = g('hair'); nod = g('nod'); f.stamp(f.a, self.head, hx, hy, lambda y: int(round(-hw * max(0, 13 - y) / 13 + nod * (24 - y) / 24))); pts['head'] = np.array([hx + 28 + nod * .2, hy + 20])
        if g('farFront'): pts['far'] = hand('F')
        if not g('hideN'): pts['near'] = hand('N')
        return {k: [round(float(v[0] - FX), 1), round(float(v[1] - FY), 1)] for k, v in pts.items()}
