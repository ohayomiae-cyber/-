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
def ring(s):
    """모양을 둘러싼 한 칸"""
    g = np.zeros_like(s); g[1:] |= s[:-1]; g[:-1] |= s[1:]; g[:, 1:] |= s[:, :-1]; g[:, :-1] |= s[:, 1:]; return g & ~s
def D(deg): t = np.radians(deg); return np.array([np.sin(t), np.cos(t)])           # 0 = 아래, 90 = 앞

class Frame:
    """원본 좌표로 그리는 도화지. 원본의 발 중앙(fx, fy)이 (ox, oy) 에 온다"""
    def __init__(self, W, H, ox, oy, fx=FX, fy=FY): self.W, self.H = W, H; self.X, self.Y = ox - fx, oy - fy; self.a = np.zeros((H, W, 4), np.uint8); self.dim, self.raw = np.zeros((H, W), bool), np.zeros((H, W), bool); y, x = np.mgrid[:H, :W]; self.gx, self.gy = x - self.X + .5, y - self.Y + .5
    def layer(self): return np.zeros_like(self.a)
    def fill(self, a, m, c): a[m] = (*c[:3], 255)
    def over(self, a): m = a[..., 3] > 0; self.a[m] = a[m]
    def line(self, a, m=None, ink=INK, inside=False):
        """모양 바깥에 한 칸 외곽선"""
        a[ring(a[..., 3] > 0)] = (*ink, 255); return a
    def put(self, a, seam=None, deep=.55, tone=None):
        """조각을 몸에 잇는다. 몸과 맞닿는 가장자리에는 검은 테 대신 밑에 깔린 색을 어둡게 한 그늘선을 긋고, 이음매(seam)에는 그 선도 긋지 않는다.
        검은 외곽선은 다 그린 뒤 rim 이 몸 전체에 한 번만 두른다. 그래서 팔다리가 따로 붙인 조각으로 보이지 않는다"""
        s = a[..., 3] > 0; g = ring(s) & (self.a[..., 3] > 0) & ~self.dim
        if seam is not None: g &= ~seam
        self.a[g, :3] = (self.a[g, :3] * (deep if tone is None else .2) + (0 if tone is None else np.array(tone) * .8)).astype(np.uint8); self.dim |= g; self.dim &= ~s; self.raw &= ~s; self.a[s] = a[s]
    def rim(self, ink=INK):
        """몸 전체의 외곽선. 원본 도트에 이미 외곽선이 있는 자리(raw)에는 덧긋지 않는다"""
        on = self.a[..., 3] > 0; self.a[ring(on & ~self.raw) & ~on] = (*ink, 255)
    def stamp(self, a, src, x, y, sh=None):
        """도트 조각을 그대로 옮긴다. sh(행) = 그 줄을 옆으로 옮길 칸 수"""
        h, w = src.shape[:2]
        for j in range(h):
            Y = int(round(y)) + j + self.Y; m = src[j, :, 3] > 0
            if not m.any() or not 0 <= Y < self.H: continue
            X = np.nonzero(m)[0] + int(round(x)) + self.X + (sh(j) if sh else 0); ok = (X >= 0) & (X < self.W); a[Y, X[ok]] = src[j][m][ok]
            if a is self.a: self.raw[Y, X[ok]] = True
    def poly(self, a, pts, c):
        """꼭짓점으로 그린 면"""
        p = np.array(pts, float); x, y = self.gx, self.gy; q = np.zeros(x.shape, bool); n = len(p)
        for i in range(n):
            (x0, y0), (x1, y1) = p[i], p[(i + 1) % n]
            if y0 != y1: q ^= ((y0 <= y) != (y1 <= y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
        self.fill(a, q, c); return q
    def tube(self, pts, rad, bend=4., off=None):
        """부드럽게 굽는 관. (안쪽 마스크, 길이 방향 u 0..1, 옆 방향 v -1..1, 바깥쪽을 보는 방향 nx ny). off = 중심선을 앞(+)뒤(-)로 옮기는 살의 불룩함"""
        P = [np.array(p, float) for p in pts]; S = []
        for i in range(len(P) - 1):                                              # 모서리를 둥글린 중심선
            a, b = P[i], P[i + 1]; L = np.linalg.norm(b - a) + 1e-6; d = (b - a) / L; s0 = min(bend, L * .45) if i else 0; s1 = min(bend, L * .45) if i < len(P) - 2 else 0
            if i:
                p0 = P[i] - (P[i] - P[i - 1]) / (np.linalg.norm(P[i] - P[i - 1]) + 1e-6) * min(bend, np.linalg.norm(P[i] - P[i - 1]) * .45); p2 = a + d * s0
                for t in np.linspace(0, 1, 14): S.append((1 - t) ** 2 * p0 + 2 * t * (1 - t) * a + t * t * p2)
            for t in np.linspace(0, 1, 40): S.append(a + d * (s0 + (L - s0 - s1) * t))
        S = np.array(S); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]; u = l / l[-1]; r = np.interp(u, [k for k, _ in rad], [v for _, v in rad])
        T = np.gradient(S, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
        if off: S = S + np.c_[T[:, 1], -T[:, 0]] * np.interp(u, [k for k, _ in off], [v for _, v in off])[:, None]
        dx = self.gx[..., None] - S[:, 0]; dy = self.gy[..., None] - S[:, 1]; d = np.hypot(dx, dy); k = (d - r).argmin(2); I = np.indices(k.shape)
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
    foot(f, a, ank, shoe, pal, d); f.put(a, tone=INK); a = f.layer()
    c = ank - d * 1.5; m, u, v, nx, ny = f.tube([hip, knee, c], [(0, 5.4), (.28, 5.2), (.52, 4.5), (.6, 4.5), (.8, 5.1), (.92, 4.5), (1, 3.5)], off=[(0, 0), (.26, .6), (.55, .3), (.76, -.6), (1, 0)])
    m &= u < .999
    s = nx * .55 - ny * .5; f.fill(a, m, P[0]); f.fill(a, m & (s < -.18), P[1]); [f.fill(a, m & g(u, v), P[1]) for g in FOLDS]; f.fill(a, m & (s < -.74), P[2])
    if far: f.fill(a, m & (s < .1), P[1]); f.fill(a, m & (s < -.5), P[2])
    f.fill(a, m & (u > .93), P[1]); f.put(a, u < .2, tone=INK)

def foot(f, a, ank, deg, pal, d):
    """작업화: 앞코에 밝은 쇠가 덮인 원본의 신발"""
    B, S = pal['boot'], pal['shoe']; t = np.radians(deg); ex = np.array([np.cos(t), -np.sin(t)]); ey = np.array([np.sin(t), np.cos(t)]); o = np.array(ank, float) + ey * 1.2; q = lambda x, y: tuple(o + ex * x + ey * y)
    m, *_ = f.tube([np.array(ank) - d * 3, np.array(ank) + ey * 2], [(0, 3.1), (1, 3.4)]); f.fill(a, m, B[0]); m2, u, v, nx, ny = f.tube([np.array(ank) - d * 3, np.array(ank) + ey * 2], [(0, 3.1), (1, 3.4)]); f.fill(a, m2 & (nx < -.2), B[1])
    f.poly(a, [q(-4, 1), q(1, -.6), q(4.4, 0), q(8.6, 1.6), q(9.8, 3.6), q(9.8, 6), q(-4, 6)], S[0]); f.poly(a, [q(-4, .6), q(-.4, 0), q(1.6, 4), q(-4, 4)], B[1]); f.poly(a, [q(2.6, .2), q(4.8, .2), q(8.2, 1.4), q(8, 2.4), q(3.2, 1.6)], S[1]); f.poly(a, [q(-4, 4.7), q(9.9, 4.7), q(9.9, 6.1), q(-4, 6.1)], S[2])

# 가죽 장갑: 원본의 늘어뜨린 손을 본으로 두 방향(아래, 앞아래)을 손으로 찍고 나머지는 90도씩 돌려 쓴다(픽셀은 그대로). m 손등과 손가락, T 엄지, k 엄지와 손가락의 골. (열, 행) = 손목이 붙는 자리
GLOVE = {0: (['..mmmmm..', '..mmmmmT.', '.mmmmmTTT', '.mmmmkTTT', '.mmmmkTTT', '.mmmmmkTT', '.mmmmmmk.', '.mmmkmmm.', '..mmkmm..', '..mmkmm..'], (4, 0)),
         45: (['..mmmTT...', '.mmmmTTTT.', 'mmmmkTTTT.', 'mmmmmkTTT.', 'mmmmmmkkm.', '.mmmmmmmmm', '..mmmmmmmm', '...mmmkmmm', '....mmmkmm', '.....mmmm.'], (2, 2))}
def glove(f, wr, d, G):
    """장갑 낀 손. d = 팔뚝의 방향. 엄지는 늘 팔을 늘어뜨렸을 때 앞을 보는 쪽에 있다"""
    a = f.layer(); th = np.degrees(np.arctan2(d[0], d[1])); k = int(round(th / 45)) * 45; base = k % 90; turn = (k - base) // 90 % 4; rows_, (cx, cy) = GLOVE[base]; g = np.array([list(r) for r in rows_]); h, w = g.shape
    for _ in range(turn): cx, cy = cy, w - 1 - cx; g = np.rot90(g); h, w = g.shape
    x0, y0 = int(np.floor(wr[0] + d[0] * .6)) - cx + f.X, int(np.floor(wr[1] + d[1] * .6)) - cy + f.Y; on = g != '.'; e = np.pad(on, 1)
    lo = on & (~e[2:, 1:-1] | ~e[1:-1, :-2]); hi = on & ~e[:-2, 1:-1]                              # 아래와 뒤 가장자리는 그늘, 위 가장자리는 빛
    for y, x in zip(*np.nonzero(on)):
        if 0 <= y + y0 < f.H and 0 <= x + x0 < f.W: c = g[y, x]; a[y + y0, x + x0] = (*(G[2] if c == 'k' else G[1] if c == 'T' and not (lo[y, x] and not hi[y, x]) else G[2] if lo[y, x] and not hi[y, x] and c == 'm' else G[0]), 255)
    f.put(a, tone=SEAM)
SLEEVE = [(0, 2.3), (.12, 2.9), (.24, 3.4), (.42, 3.9), (.66, 4.6), (.88, 4.8), (1, 4.4)]       # 소매 굵기: 원본처럼 어깨가 가장 좁고 팔꿈치 아래가 가장 넉넉하다
SEAM = (31, 21, 46)
def arm(f, sh, el, wr, pal=HERO, fist='side', far=False, open_=False):
    """팔 하나: 옷깃 옆에서 이어져 나온 어깨와 비스듬한 덧댐 → 아래로 갈수록 넉넉한 소매 → 걷은 단 → 가죽 장갑. 원본처럼 겨드랑이 아래에서만 몸과 갈라진다"""
    C, T, G = pal['coat'], pal['trim'], pal['glove']; sh, el, wr = (np.array(p, float) for p in (sh, el, wr)); d = wr - el; d /= np.linalg.norm(d) + 1e-6; n = np.array([-d[1], d[0]])
    glove(f, wr, d, G)
    # 소매: 옷깃 옆(root) → 어깨 → 팔꿈치 → 손목
    root = sh + (np.array([-3.8, -2.2]) if far else np.array([4.2, -2.4])); L0 = np.linalg.norm(sh - root); e = wr - d * 2.4; L = L0 + np.linalg.norm(el - sh) + np.linalg.norm(e - el); u0 = L0 / L
    s_ = f.layer(); m, u, v, nx, ny = f.tube([root, sh, el, e], SLEEVE, 5.); s = nx * -.45 - ny * .75; w = np.clip((u - u0) / (1 - u0), 0, 1); f.fill(s_, m, C[0]); f.fill(s_, m & (s < -.36) & (u > u0 + .06), C[1]); f.fill(s_, m & (s < -.88) & (u > u0 + .16), C[2])
    f.fill(s_, m & _poly([(.52, 1.1), (.60, -.2), (.67, -.2), (.63, 1.1)])(w, v), C[1]); f.fill(s_, m & _poly([(.74, -1.1), (.80, .1), (.85, .1), (.83, -1.1)])(w, v), C[1])
    # 어깨 덧댐: 어깨 바깥쪽에 비스듬히 얹힌 조각과 그 아래의 띠
    q = el - sh; q /= np.linalg.norm(q) + 1e-6; o = np.array([-q[1], q[0]]); o = o if o @ (.9 if far else -.9, -.6) > 0 else -o; A, B = ((f.gx - sh[0]) * w_[0] + (f.gy - sh[1]) * w_[1] for w_ in (q, o))
    f.fill(s_, m & (A > 2) & (A < 5.2) & (B < 1.2), C[1]); f.fill(s_, m & (A < 3.4 + B * .5) & (B > -1.) & (u > u0 * .25), T[0]); t = A - B * .3; f.fill(s_, m & (t > 5.2) & (t < 6.4), T[0]); f.fill(s_, m & (t > 5.2) & (t < 6.4) & (B < -1.6), T[1])
    f.put(s_, u < u0 + 3.4 / L, tone=SEAM)
    # 걷은 단
    k = f.layer(); q = [e - n * 4.7 + d * -.6, e + n * 4.7 + d * -.6, wr + n * 4.3 + d * 1.2, wr - n * 4.3 + d * 1.2]; m = f.poly(k, q, T[0]); lo = (f.gx - e[0]) * 0 + (f.gy - e[1]) > 1.6 + abs(d[0]) * 1.5; f.fill(k, m & lo & (abs(d[0]) > .5), T[1]); f.put(k, tone=SEAM)
    return wr + d * 5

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
        t = self.torso.copy(); lit, sh, ink = pal['coat']
        for y in range(30, 59):
            l = {30: 19, 31: 18, 32: 17}.get(y, 17 if y < 40 else 18); r = {30: 30, 31: 31, 32: 32}.get(y, 33)
            for x in range(l, 24):
                if not t[y, x, 3] and not HEAD[y, x]: t[y, x] = (*(lit if y < 36 else sh), 255)
            for x in range(29, r + 1):
                if not t[y, x, 3]: t[y, x] = (*(lit if y < 34 and x < r else sh), 255)
        t[58, 18:25] = (*ink, 255); t[59, 25:34] = (*ink, 255); self.full = t
        self.bare = t.copy(); b = pal['coat'][0]
        for x, y in BUTTONS: self.bare[y:y + 3, x:x + 3] = (*b, 255)

    def coat(self, f, lean, dx, dy, sway=0, breath=0, rest=''):
        """몸통. 숙일 때는 줄을 옆으로 한 칸씩 밀고(선이 이어진다) 단추는 온전한 모양으로 다시 단다. 돌려주는 값: 행 → 옮겨진 자리"""
        bare = self.bare.copy(); add = (self.full[..., 3] > 0) & (self.torso[..., 3] == 0); x = np.arange(50)
        if 'N' in rest: bare[add & (x < 25)] = 0                                 # 원본 팔을 그대로 찍는 쪽은 채워 넣은 옷자락을 뺀다
        if 'F' in rest: bare[add & (x > 25)] = 0
        a = f.layer(); k = np.tan(np.radians(lean)); n = min(len(DROP), int(round(abs(k) * 6.5))); gone = set(DROP[:n]); at = {}; y1 = 59
        for y in range(59, 24, -1):
            if y in gone: at[y] = at[y + 1]; continue
            s = int(round((58 - y) * k)) + (int(round(sway * (y - 52) / 7)) if y > 52 else 0); at[y] = (s + dx, y1 + dy + (breath if y < 48 else 0)); y1 -= 1
        for y in range(25, 60):
            if y in gone: continue
            (s, Y) = at[y]; row = bare[y]; m = row[:, 3] > 0; X = np.nonzero(m)[0] + s + f.X; ok = (X >= 0) & (X < f.W)
            for YY in ((Y, Y - 1) if breath < 0 and y == 48 else (Y,)): a[YY + f.Y, X[ok]] = row[m][ok]
        for x, y in BUTTONS:
            s, Y = at[y]; X = x + s + f.X; a[Y + f.Y:Y + f.Y + 3, X:X + 3] = self.full[y:y + 3, x:x + 3]
        f.put(a, tone=SEAM); f.raw |= (a[..., 3] > 0) & (a[..., :3].astype(int).sum(-1) < 100); return at

    def draw(self, f, p):
        """p: 관절 각도(0 = 아래, + = 앞)로 적은 한 장면"""
        g = lambda k, d=0: p.get(k, d); pal = self.pal; rest = g('rest', ''); lean = g('lean'); pts = {}
        hip = {'N': np.array([20.6, 60.]), 'F': np.array([28.4, 60.])}; L = {}; low = []
        for s in 'NF':
            kn = hip[s] + D(g('t' + s)) * 14.6; u = g('t' + s) - g('k' + s); an = kn + D(u) * 11.4; air = g('air')
            ft = g('f' + s, None); ft = ft if ft is not None else (u * .75 - 8 if air else (u + 16 if u < -16 else max(0, min(20, u - 8)))); L[s] = (kn, an, ft); t = np.radians(ft)
            low += [an[1] + 1.2 * np.cos(t) + 6.1 * np.cos(t) - x * np.sin(t) for x in (-4, 9.8)]
        dy = int(round(g('dy') if (g('air') or 'legs' in rest) else 92.6 - max(low) - g('up') + g('dy'))); dx = int(round(g('dx'))); br = g('breath'); st = g('stair', None)
        if st is not None: from poses import CLIMB, CLIMB8, TOP8, climb_leg, climb_foot; st, lead = (CLIMB, CLIMB8, TOP8)[g('low')][st % 6], 'NF'[st // 6 % 2]; dx, dy = int(round(st['hip'][0])), int(round(33 - st['hip'][1]))          # 계단: 몸의 자리는 디딘 발이 정한다
        off = np.array([dx, dy])
        k = np.tan(np.radians(lean)); n = min(len(DROP), int(round(abs(k) * 6.5))); at = lambda y: np.array([int(round((58 - y) * k)), n if y < 42 else n // 2]); tw = g('twist')
        def hand(s):
            if g('arms'):                                                             # 새로 그린 팔(poses.py). 어깨 자리만 넘긴다
                from poses import ARMS; fn = ARMS[p['arms']][s == 'F']
                if fn: fn(f, off + at(33) + (0, br)); return np.array([37., 40.]) + off
            if s in rest: f.stamp(f.a, self.armN if s == 'N' else self.armF, dx + at(33)[0], dy + br + at(33)[1] + g('ay')); q = np.array([13., 56.] if s == 'N' else [37., 56.]); return q + off + at(33) + (0, br)
            sh = (np.array([17. + tw, 32.]) if s == 'N' else np.array([32.2 - tw, 32.6])) + at(33) + off + (max(0, min(g('s' + s), 90)) * (.026 if s == 'N' else 0), br); el = sh + D(g('s' + s)) * 11.6; wr = el + D(g('s' + s) + g('e' + s)) * 8.6; return arm(f, sh, el, wr, pal, far=s == 'F')
        if not g('farFront') and not g('hideF'): pts['far'] = hand('F')
        if 'legs' in rest: f.stamp(f.a, self.legs, dx, dy)
        else:
            for i, s in enumerate('NF' if g('cross') else 'FN'):
                if i: a = f.layer(); f.poly(a, [tuple(off + p) for p in ((16, 55), (33, 55), (33, 60), (26.4, 64.6), (23.2, 64.6), (16, 60))], pal['pants'][1]); f.put(a, f.gy < off[1] + 62, tone=INK)                       # 두 다리가 갈라져 나오는 골반
                if st is not None: x, y, t = climb_foot(st, s == lead, s == 'F'); climb_leg(f, hip[s] + off - (0, 2), (FX + x, FY - y), t, s == 'F')
                else: leg(f, hip[s] + off - (0, 2), L[s][0] + off, L[s][1] + off, L[s][2], pal, far=s == 'F')
        if rest == 'NFlegs' and not lean and not br: f.stamp(f.a, self.torso, dx, dy); j = {26: (dx, 26 + dy)}
        else: j = self.coat(f, lean, dx, dy, g('sway'), br, rest)
        hx, hy = j[26][0] + g('hx'), j[26][1] - 26 + g('hy'); hw = g('hair'); nod = g('nod'); f.stamp(f.a, self.head, hx, hy, lambda y: int(round(-hw * max(0, 13 - y) / 13 + nod * (24 - y) / 24))); pts['head'] = np.array([hx + 28 + nod * .2, hy + 20])
        if g('farFront'): pts['far'] = hand('F')
        if g('onlyN'): f.a[:] = 0; f.raw[:] = f.dim[:] = False
        if not g('hideN'): pts['near'] = hand('N')
        f.rim()
        return {k: [round(float(v[0] - FX), 1), round(float(v[1] - FY), 1)] for k, v in pts.items()}
