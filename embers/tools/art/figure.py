"""살, 천, 털을 장면마다 새로 그리는 붓. 카론과 자줏빛 용, 잠수부가 함께 쓴다.
살은 두께(높이)가 있는 덩어리를 매끈하게 이어 붙이고, 천과 털은 결을 따라 주름을 세운 다음, 네 배로 곱게 그린 것을 칸마다 가장 많은 색으로 골라 도트로 바꾼다.
눈금은 도트, 땅이 y = 0, 위가 -, 바라보는 쪽이 +x"""
import numpy as np
from pix import rgb
SS = 4
V = lambda *a: np.array(a, float)
def hx(c): return rgb('#' + c)
def ease(k): return k * k * (3 - 2 * k)
def U(a): return V(np.cos(np.radians(a)), -np.sin(np.radians(a)))          # 0 = 앞, 90 = 위
def mix(a, b, k): return a + (b - a) * k
def grow(m): q = m.copy(); q[1:] |= m[:-1]; q[:-1] |= m[1:]; q[:, 1:] |= m[:, :-1]; q[:, :-1] |= m[:, 1:]; return q
def curve(P, n=60):
    """점들을 매끈하게 지나는 곡선(캣멀롬)"""
    P = [np.array(p, float) for p in P]
    if len(P) < 3: return P[0] + (P[-1] - P[0]) * np.linspace(0, 1, n)[:, None]
    Q = [2 * P[0] - P[1], *P, 2 * P[-1] - P[-2]]; out = []; m = max(4, n // (len(P) - 1))
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]; t = np.linspace(0, 1, m, endpoint=i == len(Q) - 3)[:, None]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(out)
def blur(a, r):
    """상자 흐림을 두 번"""
    r = max(1, int(r)); k = 2 * r + 1
    for _ in range(2):
        for ax in (0, 1): c = np.cumsum(np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)], mode='edge'), ax, dtype=np.float64); n = a.shape[ax]; a = ((np.take(c, range(k, n + k), ax) - np.take(c, range(0, n), ax)) / k)
    return a.astype(np.float32)

class Paper:
    """그림 한 장. (ox, oy) = 땅의 원점이 놓이는 칸, k = 눈금 하나가 몇 도트인지"""
    def __init__(s, W, H, OX, OY, k=1.):
        s.W, s.H, s.OX, s.OY, s.k = W, H, OX, OY, k; s.a = np.zeros((H, W, 4), np.uint8); s.x = (((np.arange(W * SS) + .5) / SS - OX) / k).astype(np.float32); s.y = (((np.arange(H * SS) + .5) / SS - OY) / k).astype(np.float32); s.free = np.zeros((H, W), bool)
    def box(s, x0, y0, x1, y1, pad=2):
        """도트 네모 → 고운 격자의 자리"""
        q = lambda v, o, n: int(np.clip(np.floor((v * s.k + o) * SS), 0, n * SS)); return slice(q(y0 - pad, s.OY, s.H), q(y1 + pad + 1, s.OY, s.H)), slice(q(x0 - pad, s.OX, s.W), q(x1 + pad + 1, s.OX, s.W))
    def grid(s, sl): return np.meshgrid(s.x[sl[1]], s.y[sl[0]])
    # ── 고운 격자 → 도트 ──
    def down(s, t, m, n, sl=None):
        """칸마다 가장 많은 색. 돌려주는 값: (색 번호, 있는 칸). sl = t 와 m 이 놓인 자리(도트 칸에 맞춘 네모)"""
        T, M = np.zeros((s.H, s.W), int), np.zeros((s.H, s.W), bool); h, w = t.shape[0] // SS, t.shape[1] // SS
        if not h or not w: return T, M
        c = np.stack([((t == i) & m).reshape(h, SS, w, SS).sum((1, 3)) for i in range(n)]); y, x = (0, 0) if sl is None else (sl[0].start // SS, sl[1].start // SS); T[y:y + h, x:x + w] = c.argmax(0); M[y:y + h, x:x + w] = c.sum(0) * 2 >= SS * SS; return T, M
    def snap(s, sl):
        """고운 격자의 네모를 도트 칸에 맞춰 넓힌다"""
        return tuple(slice(q.start // SS * SS, min(n * SS, -(-q.stop // SS) * SS)) for q, n in zip(sl, (s.H, s.W)))
    @staticmethod
    def calm(t, on, k=1):
        """외톨이 도트를 이웃 색으로"""
        ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]
        if not len(ys): return t
        sl = slice(max(0, ys[0] - 1), ys[-1] + 2), slice(max(0, xs[0] - 1), xs[-1] + 2); full = t.copy(); t, on = t[sl], on[sl]
        for _ in range(k): N = np.stack([np.roll(t, q, (0, 1)) for q in ((0, 1), (0, -1), (1, 0), (-1, 0))]); M = np.stack([np.roll(on, q, (0, 1)) for q in ((0, 1), (0, -1), (1, 0), (-1, 0))]); same = ((N == t) & M).any(0); t = np.where(~same & on & (M.sum(0) > 2), np.sort(N, 0)[1], t)
        full[sl] = t; return full
    def put(s, t, on, ramp, line=None, seam=None, sure=False):
        """조각을 얹는다. 이미 그린 것과 맞닿는 가장자리에는 line 색으로 한 칸 그늘선을 긋는다. seam 에 든 칸에는 긋지 않는다"""
        if line is not None: g = grow(on) & ~on & (s.a[..., 3] > 0); g = g if seam is None else g & ~seam; s.a[g, :3] = hx(line)
        s.a[on, :3] = np.array([hx(c) for c in ramp], np.uint8)[t[on]]; s.a[on, 3] = 255
    def tuft(s, pts, prof, ramp, line=None, lit=1, seam=None, sh=(-.1, .62), hi=-.62, root=.0, tail=1.1, n=36, k=1):
        """털 한 갈래(또는 천 끈). pts 를 따라가며 prof 로 굵기가 변한다. lit = 빛을 받는 쪽(+1 이면 나아가는 쪽의 왼쪽). ramp = [선, 그늘, 가운데, 밝음, 빛]"""
        C = curve(pts, n); l = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; q = l / max(l[-1], 1e-6); r = np.interp(q, *zip(*prof)) / 2; T = np.gradient(C, axis=0); T /= np.hypot(*T.T)[:, None] + 1e-9; R = r.max(); sl = s.snap(s.box(C[:, 0].min() - R, C[:, 1].min() - R, C[:, 0].max() + R, C[:, 1].max() + R)); X, Y = s.grid(sl)
        if not X.size: return np.zeros((s.H, s.W), bool)
        best = np.full(X.shape, 9., np.float32); u, v = np.zeros_like(best), np.zeros_like(best)
        for (cx, cy), g, z, (tx, ty) in zip(C, r, q, T):
            dx, dy = X - cx, Y - cy; o = np.hypot(dx, dy) / max(g, .12); m = o < best; best = np.where(m, o, best); u = np.where(m, z, u); v = np.where(m, -(dx * ty - dy * tx) / max(g, .12) * lit, v)
        on = best < 1; t = np.full(X.shape, 2); t = np.where(v < sh[0] - .9 * (.5 - u) * 0, 2, 3); t = np.where(v < -sh[1], 1, t); t = np.where(v > -hi, 4, t); t = np.where(u < root, np.minimum(t, 1 + (v > .3)), t); t = np.where(u > tail, np.maximum(t - 1, 1), t); T_, M = s.down(t, on, 5, sl); T_ = s.calm(T_, M, k); s.put(T_, M, ramp, line, seam); return M
    def rim(s, c='170f1a'): m = s.a[..., 3] > 0; q = grow(m) & ~m & ~s.free; s.a[q] = (*hx(c), 255); return s
    def fill(s, pts, c, on=None):
        """도트 격자에 바로 찍는 면"""
        m = s.inside(pts); m = m if on is None else m & on; s.a[m] = (*hx(c), 255); return m
    def inside(s, pts):
        P = [tuple(p) for p in pts]; gy, gx = np.mgrid[:s.H, :s.W]; gx = (gx + .5 - s.OX) / s.k; gy = (gy + .5 - s.OY) / s.k; m = np.zeros((s.H, s.W), bool)
        for (a, b), (c, d) in zip(P, P[1:] + P[:1]):
            if b != d: m ^= ((gy > b) != (gy > d)) & (gx < a + (gy - b) * (c - a) / (d - b))
        return m
    def dot(s, x, y, c, w=1, h=1):
        X, Y = int(np.floor(x * s.k)) + s.OX, int(np.floor(y * s.k)) + s.OY; s.a[max(0, Y):max(0, Y + h), max(0, X):max(0, X + w)] = (*hx(c), 255)
    def line(s, c, *P, w=1, on=None):
        """끊김 없는 선. w = 굵기"""
        P = [(q[0] * s.k, q[1] * s.k) for q in P]
        for p, q in zip(P, P[1:]):
            dx, dy = q[0] - p[0], q[1] - p[1]; n = int(max(abs(dx), abs(dy), 1) + .999); st = abs(dy) > abs(dx)
            for i in range(n + 1):
                x, y = int(np.floor(p[0] + dx * i / n)) + s.OX, int(np.floor(p[1] + dy * i / n)) + s.OY
                for k in range(w):
                    X, Y = (x + k - w // 2, y) if st else (x, y + k - w // 2)
                    if 0 <= X < s.W and 0 <= Y < s.H and (on is None or on[Y, X]): s.a[Y, X] = (*hx(c), 255)
    def stamp(s, rows, pal, x, y, flip=False):
        """글자로 적은 도트를 그대로 찍는다. '.' 은 비운다"""
        for j, r in enumerate(rows):
            for i, ch in enumerate(r[::-1] if flip else r):
                if ch in pal and pal[ch]: s.dot(x + (i + .01) / s.k, y + (j + .01) / s.k, pal[ch])

class Flesh:
    """덩어리들을 매끈하게 이어 붙인 몸. z 가 클수록 보는 쪽에 가깝다"""
    def __init__(s, p): s.p = p; s.S = np.full((p.H * SS, p.W * SS), 99., np.float32); s.Z = np.full_like(s.S, -99.); s.D = None; s.bb = None
    def join(s, sl, S, z, k, ks):
        Z0, S0 = s.Z[sl], s.S[sl]; h = np.clip(.5 + .5 * (z - Z0) / k, 0, 1); s.Z[sl] = Z0 * (1 - h) + z * h + k * h * (1 - h); g = np.clip(.5 + .5 * (S0 - S) / ks, 0, 1); s.S[sl] = S0 * (1 - g) + S * g - ks * g * (1 - g)
    def seen(s, x0, y0, x1, y1): b = s.p.box(x0, y0, x1, y1, 6); a = s.bb; s.bb = b if a is None else tuple(slice(min(p.start, q.start), max(p.stop, q.stop)) for p, q in zip(a, b)); return b
    def tube(s, pts, prof, z=0., k=3., ks=2., tall=1.):
        """굵기가 변하는 관. prof = [(길이 0..1, 굵기)], z = 높이 또는 [(길이, 높이)], tall = 솟은 정도"""
        C = curve(pts, 48); l = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; u = l / max(l[-1], 1e-6); r = np.interp(u, *zip(*prof)) if np.ndim(prof) else np.full(len(u), float(prof)); zz = np.interp(u, *zip(*z)) if np.ndim(z) else np.full(len(u), float(z)); R = r.max(); sl = s.seen(C[:, 0].min() - R, C[:, 1].min() - R, C[:, 0].max() + R, C[:, 1].max() + R); X, Y = s.p.grid(sl)
        if not X.size: return s
        best = np.full(X.shape, 1e9, np.float32); rr = np.zeros_like(best); zc = np.zeros_like(best); dd = np.zeros_like(best)
        for (cx, cy), q, zq in zip(C, r, zz): d = np.hypot(X - cx, Y - cy); e = d - q; m = e < best; best = np.where(m, e, best); rr = np.where(m, q, rr); zc = np.where(m, zq, zc); dd = np.where(m, d, dd)
        z1 = zc + np.where(best < 0, np.sqrt(np.maximum(rr * rr - dd * dd, 0)) * tall, -best * 2.4); s.join(sl, best, z1, k, ks); return s
    def lump(s, c, rx, ry, ang=0., z=0., h=None, k=3., ks=2.):
        """둥근 살 한 덩이. ang = 긴 쪽이 향한 각도"""
        c = V(*c); R = max(rx, ry); sl = s.seen(c[0] - R, c[1] - R, c[0] + R, c[1] + R); X, Y = s.p.grid(sl); e = U(ang); h = min(rx, ry) if h is None else h
        if not X.size: return s
        p = (X - c[0]) * e[0] + (Y - c[1]) * e[1]; q = -(X - c[0]) * e[1] + (Y - c[1]) * e[0]; o = np.sqrt((p / rx) ** 2 + (q / ry) ** 2); S = (o - 1) * min(rx, ry); s.join(sl, S, z + np.where(o < 1, h * np.sqrt(np.maximum(1 - o * o, 0)), -S * 2.4), k, ks); return s
    def rise(s, c, rx, ry, ang=0., h=2., pw=.6, tip=0.):
        """바탕 위로 도드라진 근육 한 덩이. 겹치면 높은 쪽이 남는다. tip = 긴 쪽 끝이 뾰족한 정도"""
        if s.D is None: s.D = np.zeros_like(s.S)
        c = V(*c); R = max(rx, ry); sl = s.p.box(c[0] - R, c[1] - R, c[0] + R, c[1] + R, 1); X, Y = s.p.grid(sl); e = U(ang)
        if not X.size: return s
        p = ((X - c[0]) * e[0] + (Y - c[1]) * e[1]) / rx; q = (-(X - c[0]) * e[1] + (Y - c[1]) * e[0]) / ry
        if tip: q = q / np.clip(1 - tip * p, .15, 2)
        s.D[sl] = np.maximum(s.D[sl], h * np.maximum(1 - p * p - q * q, 0) ** pw); return s
    def dent(s, c, rx, ry, ang=0., h=2., pw=1.):
        """움푹 들어간 자리"""
        if s.D is None: s.D = np.zeros_like(s.S)
        c = V(*c); R = max(rx, ry); sl = s.p.box(c[0] - R, c[1] - R, c[0] + R, c[1] + R, 1); X, Y = s.p.grid(sl); e = U(ang)
        if X.size: s.D[sl] -= h * np.maximum(1 - (((X - c[0]) * e[0] + (Y - c[1]) * e[1]) / rx) ** 2 - ((-(X - c[0]) * e[1] + (Y - c[1]) * e[0]) / ry) ** 2, 0) ** pw
        return s
    def cord(s, pts, prof, h=2., pw=.6):
        """길게 도드라진 근육이나 힘줄"""
        if s.D is None: s.D = np.zeros_like(s.S)
        C = curve(pts, 40); l = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; u = l / max(l[-1], 1e-6); r = np.interp(u, *zip(*prof)) if np.ndim(prof) else np.full(len(u), float(prof)); R = r.max(); sl = s.p.box(C[:, 0].min() - R, C[:, 1].min() - R, C[:, 0].max() + R, C[:, 1].max() + R, 1); X, Y = s.p.grid(sl)
        if not X.size: return s
        o = np.full(X.shape, 9., np.float32)
        for (cx, cy), q in zip(C, r): o = np.minimum(o, np.hypot(X - cx, Y - cy) / max(q, .1))
        s.D[sl] = np.maximum(s.D[sl], h * np.maximum(1 - o * o, 0) ** pw); return s
    def tones(s, th=(.2, .42, .66, .86), light=(.42, -.72, .55), crease=(.5, 1.1), step=5., bump=1., amb=0.):
        """밝기를 몇 단으로 나눈 그림. crease = 골이 이만큼 깊으면 한 단, 두 단 어둡게, step = 앞뒤로 이만큼 떨어진 가장자리에는 그늘선"""
        sl = s.at = s.p.snap(s.bb); Z = s.Z[sl]; on = s.S[sl] < 0; Z = np.where(Z < -50, -50, Z); Z = Z if s.D is None else Z + s.D[sl]; Zy, Zx = np.gradient(Z); n = np.stack([-Zx * SS * s.p.k, -Zy * SS * s.p.k, np.full(Z.shape, 1. / bump, np.float32)]); n /= np.sqrt((n * n).sum(0)); L = V(*light); L /= np.sqrt(L @ L); lam = (n * L[:, None, None]).sum(0) + amb; t = sum((lam > q).astype(int) for q in th)
        if crease: B = blur(np.where(on, Z, np.nan_to_num(blur(np.where(on, Z, 0), 3) / np.maximum(blur(on.astype(np.float32), 3), 1e-3))), SS * .7) - Z; t = t - (B > crease[0]).astype(int) - (B > crease[1]).astype(int)
        if step:
            d = np.zeros(Z.shape, bool); w = SS
            for ax in (0, 1):
                for g in (w, -w): N = np.roll(Z, g, ax); O = np.roll(on, g, ax); d |= O & (N - Z > step)
            t = np.where(d, 0, t)
        return np.clip(t, 0, len(th)), on
    def paint(s, ramp, line=None, seam=None, **k):
        t, on = s.tones(**k); T, M = s.p.down(t, on, len(ramp), s.at); T = s.p.calm(T, M, 2); s.p.put(T, M, ramp, line, seam); return M

def warp(n, seed, lo=.6, hi=1.5):
    """주름의 너비가 고르지 않게: 0..1 → 0..n"""
    w = np.random.default_rng(seed).uniform(lo, hi, n); c = np.r_[0, np.cumsum(w)]; c = c / c[-1]; return lambda u: np.interp(u, c, np.arange(n + 1))
def weave(p, ribs, n, ramp, inner=None, seed=1, hem=None, amp=((0, .35), (.3, 1), (1, 1)), dark=((0, 0), (1, 0)), th=(.2, .42, .72, .9), swirl=0., line=None, seam=None, lean=0., calm=2, size=(520, 680), side=1):
    """천(또는 털) 한 폭. ribs = 위에서 아래로 내려오는 결 몇 가닥. n = 주름의 수, hem(u) = 아랫단이 끝나는 길이(0..1), amp = 길이에 따른 주름의 깊이, dark = 길이에 따라 어두워지는 정도, inner = 뒤집힌 안쪽의 색"""
    Nu, Nv = size; R = np.stack([curve(r, 60)[np.linspace(0, len(curve(r, 60)) - 1, 48).round().astype(int)] for r in ribs]); K = np.linspace(0, 1, len(ribs)); u = np.linspace(0, 1, Nu); v = np.linspace(0, 1, Nv)
    A = np.stack([np.stack([np.interp(v, np.linspace(0, 1, 48), r[:, i]) for i in (0, 1)], -1) for r in R])                       # (결, v, 2)
    if len(ribs) > 2: P = np.stack([curve([A[j, i] for j in range(len(ribs))], 40) for i in range(0, Nv, 8)] + [curve(list(A[:, -1]), 40)]); vv = np.r_[np.arange(0, Nv, 8), Nv - 1] / (Nv - 1); m = P.shape[1]; q = np.linspace(0, 1, m); P = np.stack([np.stack([np.interp(u, q, P[j, :, i]) for i in (0, 1)], -1) for j in range(len(vv))]); P = np.stack([np.stack([np.interp(v, vv, P[:, k, i]) for i in (0, 1)], -1) for k in range(Nu)])
    else: P = A[0][None] * (1 - u)[:, None, None] + A[-1][None] * u[:, None, None]
    du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); front = (du[..., 0] * dv[..., 1] - du[..., 1] * dv[..., 0]) * side > 0
    f = warp(n, seed)(u)[:, None] + swirl * np.sin(v * 3.1 + seed)[None]; a = np.interp(v, *zip(*amp))[None]; ph = 2 * np.pi * f; s = np.where(front, 1, -1); lam = .56 + a * (.40 * np.cos(ph) * s + .17 * np.sin(ph)) - np.interp(v, *zip(*dark))[None] + lean * (u[:, None] - .5); t = sum((lam > q).astype(int) for q in th)
    keep = np.ones(t.shape, bool) if hem is None else v[None] <= np.array([hem(x) for x in u])[:, None]; N = len(ramp); t = np.where(front | (inner is None), t, t + N); T = np.full((p.H * SS, p.W * SS), -1); X = np.floor((P[..., 0] + p.OX) * SS).astype(int); Y = np.floor((P[..., 1] + p.OY) * SS).astype(int); ok = keep & (X >= 0) & (X < p.W * SS) & (Y >= 0) & (Y < p.H * SS)
    for part in ((~front, front) if inner is not None else (np.ones_like(front),)): q = ok & part; T[Y[q], X[q]] = t[q]
    m = T >= 0; e = np.stack([np.roll(T, q, (0, 1)) for q in ((0, 1), (0, -1), (1, 0), (-1, 0))]); T = np.where(m, T, e.max(0)); m = T >= 0; full = list(ramp) + list(inner or ()); I, M = p.down(T, m, len(full)); I = p.calm(I, M, calm); p.put(I, M, full, line, seam); return M
