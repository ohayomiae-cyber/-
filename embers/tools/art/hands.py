"""확대 그림의 손. 손뼈의 길이와 굵기를 센티미터로 세워 두고, 손가락을 굽힌 각도만 장면마다 적는다.
보는 쪽에서 가장 가까운 면을 골라 색면(4단), 굵은 외곽선, 손가락 사이의 골로만 옮기므로 무엇이 무엇을 덮는지 어긋나지 않는다.
좌표: X 오른쪽, Y 아래, Z 보는 사람 쪽 (도트)."""
import numpy as np
V = lambda *a: np.array(a, float)
def unit(v): v = np.array(v, float); return v / (np.linalg.norm(v) + 1e-9)
def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def spin(v, k, deg):
    """k 를 축으로 v 를 돌린다"""
    t = np.radians(deg); k = unit(k); return v * np.cos(t) + np.cross(k, v) * np.sin(t) + k * (k @ v) * (1 - np.cos(t))

MCP = [V(9.2, 2.75, .05), V(9.5, .85, .3), V(8.9, -1.05, .15), V(8., -2.75, -.35)]            # 검지에서 새끼손가락까지의 주먹마디
LEN = [(4.5, 2.7, 2.2), (5., 3.1, 2.3), (4.6, 2.9, 2.3), (3.6, 2.2, 2.)]; RAD = [(1.06, .94, .84, .66), (1.08, .97, .86, .68), (1.02, .92, .82, .64), (.92, .8, .72, .56)]

class Scene:
    def __init__(s, W, H, light=(-.42, -.72, .55)):
        s.W, s.H = W, H; s.Z = np.full((H, W), -1e9); s.id = np.zeros((H, W), int); s.grp = np.zeros((H, W), int); s.mat = np.full((H, W), -1); s.U = np.zeros((H, W)); s.N = np.zeros((H, W, 3)); s.B = np.zeros((H, W, 3)); s.pal = []; s.L = unit(light); s.n = 0; s.marks = []
    def material(s, pal): s.pal.append(pal); return len(s.pal) - 1
    def ball(s, p, r, i, g, m, u=0., back=None, cap=None):
        """공 하나. cap = (방향, 시작, 끝): 그 사이에 드는 면만 남긴다"""
        x0, x1 = max(0, int(p[0] - r - 1)), min(s.W, int(p[0] + r + 2)); y0, y1 = max(0, int(p[1] - r - 1)), min(s.H, int(p[1] + r + 2))
        if x0 >= x1 or y0 >= y1: return
        Y, X = np.mgrid[y0:y1, x0:x1] + .5; dx, dy = X - p[0], Y - p[1]; q = r * r - dx * dx - dy * dy; ok = q > 0; z = p[2] + np.sqrt(np.where(ok, q, 0))
        if cap is not None: d, a0, b0 = cap; t = X * d[0] + Y * d[1] + z * d[2]; ok &= (t >= a0 @ d) & (t <= b0 @ d)
        w = (slice(y0, y1), slice(x0, x1)); ok &= z > s.Z[w]
        s.Z[w] = np.where(ok, z, s.Z[w])
        for a, v in ((s.id, i), (s.grp, g), (s.mat, m), (s.U, u)): a[w] = np.where(ok, v, a[w])
        if back is not None: s.B[w] = np.where(ok[..., None], back, s.B[w]); n = np.stack([dx, dy, z - p[2]], -1) / r; s.N[w] = np.where(ok[..., None], n, s.N[w])
    def rod(s, P, R, i, g, m, u0=0., u1=1., back=None, step=.7):
        """굵기가 변하는 마디 줄"""
        P = [np.array(p, float) for p in P]; L = [np.linalg.norm(b - a) for a, b in zip(P, P[1:])]; T = sum(L) or 1; acc = 0
        for k, (a, b) in enumerate(zip(P, P[1:])):
            n = max(2, int(L[k] / step))
            for t in np.linspace(0, 1, n):
                bk = None if back is None else back[k] if isinstance(back, list) else back; s.ball(a + (b - a) * t, R[k] + (R[k + 1] - R[k]) * t, i, g, m, u0 + (u1 - u0) * (acc + L[k] * t) / T, bk)
            acc += L[k]
    def new(s): s.n += 1; return s.n

    # ── 그리기 ──
    def bake(s, out='#06080c', cuts=(-.02, .34, .66, .9), shade=9, soft=2):
        """→ RGBA. 팔레트는 (골, 그늘, 바탕, 빛, 가장 밝은 빛)"""
        Z, on = s.Z, s.mat >= 0; H, W = Z.shape; acc = np.zeros_like(Z); wt = np.zeros_like(Z)
        def at(a, dx, dy, fill):
            b = np.full_like(a, fill); ys, yd = (slice(max(0, dy), H + min(0, dy)), slice(max(0, -dy), H + min(0, -dy))); xs, xd = (slice(max(0, dx), W + min(0, dx)), slice(max(0, -dx), W + min(0, -dx))); b[yd, xd] = a[ys, xs]; return b
        s.at = at
        for dy in range(-soft, soft + 1):
            for dx in range(-soft, soft + 1):
                z = at(Z, dx, dy, -1e9); g = at(s.grp, dx, dy, -1); d = np.hypot(dx, dy); k = (g == s.grp) & on & (np.abs(z - Z) < 1.6 * d + .8); w = np.exp(-d * d / (soft * soft * .9 + .01)) * k; acc += w * np.where(k, z, 0); wt += w
        S = np.where(on, acc / np.maximum(wt, 1e-9), 0); s.S = S
        def grad(ax):
            f, b = ((1, 0), (-1, 0)) if ax else ((0, 1), (0, -1)); zf, zb = at(S, *f, 0.), at(S, *b, 0.); of, ob = ((at(s.grp, *q, -1) == s.grp) & (np.abs(at(Z, *q, -1e9) - Z) < 5) for q in (f, b)); return np.where(of & ob, (zf - zb) / 2, np.where(of, zf - S, np.where(ob, S - zb, 0)))
        gx, gy = grad(1), grad(0); n = np.sqrt(gx * gx + gy * gy + 1); lam = (-gx * s.L[0] - gy * s.L[1] + s.L[2]) / n
        # 앞의 것이 드리우는 그림자
        lx, ly, lz = s.L; h = np.hypot(lx, ly); dark = np.zeros_like(on)
        for t in range(2, shade + 1): z = at(Z, int(round(lx / h * t)), int(round(ly / h * t)), -1e9); dark |= on & (z > Z + t * lz / h + 1.6)
        T = np.digitize(lam, cuts); T = np.where(dark, np.minimum(T, 1), T); T = np.clip(T, 1, 4)
        for _ in range(3):                                                             # 한두 점씩 튀는 색은 둘레의 색에 맞춘다
            c = np.zeros((5, H, W), int)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    t, g = at(T, dx, dy, 0), at(s.id, dx, dy, -1) == s.id
                    for k in range(1, 5): c[k] += (t == k) & g
            best = c.argmax(0); own = np.take_along_axis(c, T[None], 0)[0]; T = np.where(on & (own <= 3), best, T); T = np.clip(T, 1, 4)
        line = np.zeros_like(on)
        for q in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            z, i = at(Z, *q, -1e9), at(s.id, *q, 0); same = at(s.grp, *q, -1) == s.grp; line |= on & (i > 0) & (((z - Z) > 5) | ((i != s.id) & (z - Z > 2.6)) | ((i != s.id) & (z - Z > .3) & same & (s.U > .2) & (at(s.U, *q, 0) > .2)) | (~same & (z > Z)))
        T = np.where(line, 0, T); a = np.zeros((H, W, 4), np.uint8)
        for k, pal in enumerate(s.pal):
            for t in range(5): a[on & (s.mat == k) & (T == t)] = (*rgb(pal[t]), 255)
        for m, col in s.marks: a[m & on & ~line] = (*rgb(col), 255)
        ring = np.zeros_like(on)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1): ring |= at(on, dx, dy, False)
        a[ring & ~on] = (*rgb(out), 255); s.T = T; return a

class Hand:
    """손 하나. at 손목의 자리, fwd 손끝 쪽, up 손등 쪽, k 1cm 의 도트 수. bend = 손가락마다 (주먹마디, 둘째 마디, 끝마디)의 굽힘, fan = 벌어진 각도, thumb = 엄지 세 마디의 방향(손 좌표: 손끝, 엄지 쪽, 손등)"""
    def __init__(s, S, at, fwd, up, k, right=True, bend=((12, 20, 12),) * 4, fan=(7, 2, -3, -9), thumb=((.62, .66, -.42), (.8, .5, -.34), (.88, .4, -.26)), nail=(.1, .55, .83), mat=0, glove=0., fore=None, group=None):
        x = unit(fwd); z = np.array(up, float); z = unit(z - x * (x @ z)); y = np.cross(z, x) * (-1 if right else 1); s.S, s.k = S, k; s.o = np.array(at, float); s.x, s.y, s.z = x, y, z; g = s.g = group or S.new(); m = mat; gl = glove
        w = s.w = lambda p: s.o + (x * p[0] + y * p[1] + z * p[2]) * k; vec = s.v = lambda p: unit(x * p[0] + y * p[1] + z * p[2]); palm = S.new(); s.palm = palm; s.tip = []; s.seg = []; r = lambda q: (q + gl) * k
        # 손바닥: 손목에서 주먹마디까지 이어진 판
        for a in np.linspace(0, 1, 26):
            for b in np.linspace(0, 1, 13):
                q = b * 3; i = min(2, int(q)); f = q - i; top = MCP[i] * (1 - f) + MCP[i + 1] * f; e = a ** .8; base = V(-.4, 1.25 - 2.5 * b, -.1); c = base + (top - base) * a; c[1] = base[1] + (top[1] - base[1]) * e; c[2] += .35 * np.sin(np.pi * a) * np.sin(np.pi * b); S.ball(w(c), r(1.42 - .34 * a), palm, g, m, .1, z)
        S.rod([w((.6, 1., -.6)), w((4.2, 2.1, -1.)), w((6.4, 2.4, -.5))], [r(1.25), r(1.5), r(1.05)], palm, g, m, .1, .1, z); S.rod([w((.6, -1.1, -.5)), w((4.4, -2.1, -.7)), w((7.2, -2.7, -.6))], [r(1.2), r(1.35), r(1.)], palm, g, m, .1, .1, z)
        for i, p in enumerate(MCP): S.ball(w(p + V(-.15, 0, .16)), r(RAD[i][0] + .06), palm, g, m, .1, z)
        # 엄지
        th = S.new(); p = V(1.7, 1.9, -.75); P = [p]; d = [unit(q) for q in thumb]
        for q, L in zip(d, (4.5, 3.3, 2.7)): p = p + q * L; P.append(p)
        nz = [vec(np.array(nail) - q * (np.array(nail) @ q)) for q in d]; S.rod([w(q) for q in P[:2]], [r(1.35), r(1.14)], palm, g, m, .1, .1, nz[0]); S.rod([w(q) for q in P[1:]], [r(1.14), r(1.), r(.76)], th, g, m, 0, 1, nz[1:]); s.thumb = [w(q) for q in P]; s.tid = th; s.tn = nz
        for t in np.linspace(0, 1, 9): S.rod([w(P[0] + (P[1] - P[0]) * (.35 + .6 * t)), w(V(4.6, 2.3, -.5) * (1 - t) + V(8., 2.9, -.35) * t)], [r(.95), r(.95)], palm, g, m, .1, .1, z)               # 엄지와 검지 사이의 살
        # 손가락
        s.ids = []; s.joints = []; s.backs = []
        for i in range(4):
            a, b, c = bend[i]; f = np.radians(fan[i]); u = V(np.cos(f), np.sin(f), 0); n = V(0, 0, 1); p = MCP[i].copy(); q = [p]; nn = []; tot = 0; ident = S.new(); ax = np.cross(n, u)
            for th_, L in zip((a, b, c), LEN[i]):
                tot += th_; t = np.radians(tot); e = u * np.cos(t) - n * np.sin(t); p = p + e * L; q.append(p); nn.append(vec(n * np.cos(t) + u * np.sin(t)))
            S.rod([w(t) for t in q], [r(t) for t in RAD[i]], ident, g, m, 0, 1, nn); s.ids.append(ident); s.joints.append([w(t) for t in q]); s.backs.append(nn)
        if fore:                                                                       # 팔뚝: (손목에서 뻗는 방향, 길이 cm, 끝 굵기, 재질)
            dr, L, r1, fm = fore; dr = unit(dr); s.arm = (dr, y, k, r1, L); e = s.o + dr * L * k; q = palm if fm == m else S.new(); s.fore = q; gg = g if fm == m else S.new()
            for o in np.linspace(-1, 1, 7): c = y * o * k; S.rod([s.o - dr * .4 * k + c * 1.2, s.o + dr * 2.2 * k + c * 1.05, e + c * (r1 * .62)], [r(1.38), r(1.42), r(r1)], q, gg, fm, 0, 1, z)
    def band(s, a, b, R, mat, wide=1.):
        """팔뚝을 두른 것(손목띠, 소매, 장갑의 목). a, b = 손목에서의 거리 cm, R = 살보다 두꺼운 만큼 cm"""
        S = s.S; q = S.new(); d, y, k, r1, L = s.arm; W = lambda t: 1.2 + (r1 * .62 - 1.2) * np.clip(t / L, 0, 1); T_ = lambda t: 1.42 + (r1 - 1.42) * np.clip(t / L, 0, 1)
        for t in np.arange(a, b, .6 / k):
            for o in np.linspace(-1, 1, 7): S.ball(s.o + d * t * k + y * o * W(t) * wide * k, (T_(t) + R) * k, q, q + 9000, mat, .1, s.z, cap=(d, s.o + d * a * k, s.o + d * b * k))
        return q
    def folds(s, q, col, at, slant=.3):
        """소매의 주름. at = (손목에서의 거리 cm, 팔을 가로지르는 시작, 끝)"""
        S = s.S; d, y, k, *_ = s.arm; Y, X = np.mgrid[:S.H, :S.W] + .5; A, B = ((X - s.o[0]) * d[0] + (Y - s.o[1]) * d[1]) / k, ((X - s.o[0]) * y[0] + (Y - s.o[1]) * y[1]) / k
        for a, b0, b1 in at: w = np.clip((B - b0) / (b1 - b0), 0, 1); S.marks.append(((S.id == q) & (B > min(b0, b1)) & (B < max(b0, b1)) & (np.abs(A - a - slant * (B - b0)) < .1 + .34 * w), col))
    def nails(s, col, edge, which=(0, 1, 2, 3, 4)):
        """손톱: 손끝 등 쪽에 붙은 작은 판"""
        S = s.S; Y, X = np.mgrid[:S.H, :S.W] + .5
        for i in which:
            J, ident, bk = (s.joints[i], s.ids[i], s.backs[i][2]) if i < 4 else (s.thumb, s.tid, s.tn[2]); a, b = J[-2], J[-1]; d = unit(b - a); lat = np.cross(d, bk); r = (RAD[i][3] if i < 4 else .8) * s.k; P = np.stack([X, Y, S.Z], -1) - (b + d * r * .05); u, v, w = P @ d, P @ lat, P @ bk
            q = (S.id == ident) & (w > r * .3); f = ((u + r * .55) / (r * 1.12)) ** 2 + (v / (r * .74)) ** 2; S.marks.append((q & (f < 1.55) & (u < r * .2), edge)); S.marks.append((q & (f < 1), col))
    def creases(s, col, w=.42):
        """둘째 마디와 끝마디의 주름: 등 쪽에만 짧게"""
        S = s.S; Y, X = np.mgrid[:S.H, :S.W] + .5
        for i in range(4):
            for j in (1, 2):
                a, b = s.joints[i][j - 1], s.joints[i][j]; d = unit(s.joints[i][j + 1] - a); P = np.stack([X, Y, S.Z], -1) - b; lat = np.cross(d, s.backs[i][j]); r = RAD[i][j] * s.k; up = unit(s.backs[i][j - 1] + s.backs[i][j]); S.marks.append(((S.id == s.ids[i]) & (np.abs(P @ d) < w) & (P @ up > r * .45) & (np.abs(P @ lat) < r * .62), col))
