"""볏짚을 그리는 붓. 데메테르 2페이즈 원본의 색으로, 결이 길이를 따라 흐르는 짚단 하나하나를 찍는다."""
import numpy as np
from apollo import Part, V, hx, grow, inside, rim
LIT = ('f5d48b', 'edbd70', 'dfa957', 'ce954c', 'b57e3e', '986733', '8b5039', '67372f', '533129'); INK = '271e2c'

def spine(pts, n=26):
    """점들을 지나는 매끄러운 곡선"""
    P = [V(*p) for p in pts]
    if len(P) == 2: P = [P[0], (P[0] + P[1]) / 2, P[1]]
    Q = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; o = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for t in np.linspace(0, 1, n, endpoint=i == len(Q) - 3): o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o)
def field(X, Y, pts, rad):
    """곡선을 따라간 거리 u(0..1), 옆으로 벗어난 정도 v(-1..1, +가 위), 안쪽 마스크. rad = [(u, 반폭)]. 곡선 둘레만 계산한다"""
    S = spine(pts, 14); l = np.r_[0, np.cumsum(np.hypot(*np.diff(S, axis=0).T))]; u = l / l[-1]; r = np.interp(u, [q[0] for q in rad], [q[1] for q in rad]); T = np.gradient(S, axis=0); T /= np.hypot(*T.T)[:, None] + 1e-9; R = r.max() + 1.5
    U_, V_, M = np.zeros(X.shape), np.zeros(X.shape), np.zeros(X.shape, bool); x0, y0 = X[0, 0], Y[0, 0]; i0, i1 = (int(np.clip(q, 0, X.shape[1])) for q in (S[:, 0].min() - R - x0, S[:, 0].max() + R - x0 + 2)); j0, j1 = (int(np.clip(q, 0, X.shape[0])) for q in (S[:, 1].min() - R - y0, S[:, 1].max() + R - y0 + 2)); q = np.s_[j0:j1, i0:i1]
    if i1 <= i0 or j1 <= j0: return U_, V_, M, l[-1]
    dx, dy = X[q][..., None] - S[:, 0], Y[q][..., None] - S[:, 1]; d = np.hypot(dx, dy); k = (d - r).argmin(-1)[..., None]; g = lambda a: np.take_along_axis(a, k, -1)[..., 0]; dd, dx, dy = g(d), g(dx), g(dy); k = k[..., 0]; rr, t = r[k], T[k]
    n = np.stack([t[..., 1], -t[..., 0]], -1); s = np.where(n[..., 1] > .15, -1, 1); U_[q] = u[k]; V_[q] = (dx * n[..., 0] + dy * n[..., 1]) * s / np.maximum(rr, .01); M[q] = (dd <= rr) & (rr > .35); return U_, V_, M, l[-1]
def grain(u, v, L, w, seed, tone=0, end=1.):
    """원본의 짚 결: 가운데가 밝고 가장자리와 양 끝이 어둡다. 어두운 틈새 몇 줄과 끊어지는 결이 길이를 따라 흐른다"""
    r = np.random.default_rng(seed); n = max(3, int(round(w * 1.15))); q = (v + 1) / 2 * n; lane = np.clip(q.astype(int), 0, n - 1); gap = (q - lane < .55) & (r.random(n + 1)[lane] < .55) & (lane > 0); h = r.random((n, 64)); dash = h[lane, (u * L / 5.5 + r.random(n)[lane] * 7).astype(int) % 64]
    k = 1.7 + 3.4 * np.abs(v + .12) ** 2.2 + np.where(v < 0, .7, 0) * np.abs(v) + end * 2.6 * np.abs(2 * u - 1) ** 3.2 + gap * 2.9 + (dash - .5) * 1.7 + tone; return np.clip(np.floor(k).astype(int), 0, 8)
def paint(s, a, m, k): a[m, :3] = np.array([hx(c) for c in LIT])[k[m]]; a[m, 3] = 255; return a
def band(s, pts, w, seed=0, tone=0, tip=(1, 1), over=True, end=1.):
    """짚단 한 가닥. w = 가운데의 반폭, tone = 어두운 정도(0..4), tip = 양 끝의 굵기 비율(0 이면 뾰족하다)"""
    rad = [(0, w * tip[0]), (.2, w * max(.86, tip[0])), (.5, w), (.72, w * max(.8, tip[1])), (.88, w * max(.42, tip[1])), (1, max(.4, w * tip[1]))]; u, v, m, L = field(s.gx, s.gy, pts, rad); a = rim(paint(s, s.new(), m, grain(u, v, L, w, seed, tone, end)), INK)
    if over: s.over(a)
    return a
def wound(s, pts, rad, n, seed=0, tone=0, flick=1., w=None, side=1):
    """짚단으로 겹겹이 감은 팔다리나 몸통. pts = 뼈대, rad = 반폭(길이를 따라 고르게 놓은 값들), n = 감은 가닥 수. 가닥의 끝은 갈고리처럼 바깥으로 삐져나온다(flick 0 이면 매끈하다)"""
    R = [(i / (len(rad) - 1), q) for i, q in enumerate(rad)]; u, v, m, L = field(s.gx, s.gy, pts, R); s.over(rim(paint(s, s.new(), m, grain(u, v, L, max(rad), seed + 77, tone + 3)), INK)); S = spine(pts); l = np.r_[0, np.cumsum(np.hypot(*np.diff(S, axis=0).T))]; l /= l[-1]; r = np.random.default_rng(seed); at = lambda q: V(np.interp(q, l, S[:, 0]), np.interp(q, l, S[:, 1]))
    for i in range(n):
        c = (i + .5) / n; o = at(c); d = at(min(1, c + .04)) - at(max(0, c - .04)); d /= np.hypot(*d) + 1e-6; k = V(d[1], -d[0]) * (1 if (i + side) % 2 else -1); h = float(np.interp(c, [q[0] for q in R], [q[1] for q in R])); g = h * .55 + r.random() * 1.5; f = flick * (.35 + .5 * r.random())
        band(s, [tuple(o - k * h * 1.0 - d * g), tuple(o - k * h * .1 + d * g * .1), tuple(o + k * h * .85 + d * g * .55), tuple(o + k * h * (1.02 + f) + d * (g * .55 - h * f * .8))], w or max(1.8, L / n * .66), seed * 31 + i, tone + (i * 7 % 3) * .5, (.8, .1), end=.7)
def claw(s, at, deg, L, w, seed=0, bend=.5, tone=0):
    """갈고리 발톱 하나. deg = 뻗는 방향, bend = 휘는 정도(+ 는 아래로)"""
    t = np.radians(deg); f = V(np.cos(t), -np.sin(t)); n = V(-f[1], f[0]); A = V(*at); band(s, [tuple(A), tuple(A + f * L * .55 + n * L * bend * .12), tuple(A + f * L + n * L * bend)], w, seed, tone - .4, (1, .05), end=.4)
def wisp(s, a, b, seed=0, n=5, tone=0, spread=3.):
    """삐져나온 지푸라기 몇 올"""
    r = np.random.default_rng(seed); q = s.new(); A, B = V(*a), V(*b)
    for i in range(n): e = B + (r.random(2) - .5) * 2 * spread; m = (A + e) / 2 + (r.random(2) - .5) * spread; pts = spine([A + (r.random(2) - .5) * spread * .6, m, e], 9); s.line(q, LIT[min(8, int(r.integers(1, 6)) + tone)], *[tuple(p) for p in pts])
    s.over(rim(q, INK))
def ear(s, at, deg, L=15, w=2.9, tone=0, stem=0, bend=0., over=True):
    """밀 이삭 하나: 뾰족한 잎 모양에 낟알이 어긋나게 박혀 있다. deg = 끝이 향하는 각도, bend = 고개를 숙인 정도(아래로 +)"""
    t = np.radians(deg); f = V(np.cos(t), -np.sin(t)); A = V(*at); e = A + f * L + V(0, bend); mid = A + f * L * .5 + V(0, bend * .2); q = s.new()
    if stem: s.line(q, LIT[min(8, 4 + tone)], tuple(A - f * stem), tuple(A)); rim(q, INK)
    u, v, m, l = field(s.gx, s.gy, [tuple(A), tuple(mid), tuple(e)], [(0, w * .55), (.3, w), (.6, w * .86), (1, .5)]); c = (u * l - np.abs(v) * w * .9) % 3.4; k = np.where(np.abs(v) < .2, 5, np.where(c < 1.1, 6, np.where(v < 0, 1, 3))) + tone + np.where(u < .12, 2, 0); a = rim(paint(s, s.new(), m, np.clip(k, 0, 8)), INK)
    n = a[..., 3] > 0; q[n] = a[n]
    if over: s.over(q)
    return q
def sheaf(s, at, deg, L, w, seed=0, tone=0, tie=.42, ears=True, flare=1.5, cut_=True):
    """허리를 묶은 밀단. at = 밑동의 가운데, deg = 이삭이 향하는 각도"""
    t = np.radians(deg); f = V(np.cos(t), -np.sin(t)); n = V(f[1], -f[0]); A = V(*at); r = np.random.default_rng(seed); g = lambda u, v: A + f * L * u + n * v
    prof = [(0, w * 1.12), (tie, w * .72), (.8, w * flare * .8), (1, w * flare * .84)]; c = max(5, int(w * 1.05)); E = []
    for i in range(c): o = i / (c - 1) * 2 - 1; E.append((abs(o), tuple(g(.93 - .1 * o * o, o * w * flare * .74)), deg + o * 36, 13 + 6 * r.random(), i % 2))
    if ears: [ear(s, p, d, l, 2.7, tone + 1 + k) for o, p, d, l, k in E if k]
    u, v, m, _ = field(s.gx, s.gy, [tuple(A), tuple(g(.5, 0)), tuple(g(1, 0))], prof); m &= (u > .004) & (u < .996); s.over(rim(paint(s, s.new(), m, grain(u, v, L, w * 1.2, seed, tone, .5)), INK))
    if ears: [ear(s, p, d, l, 2.8, tone + (o > .7)) for o, p, d, l, k in sorted(E, reverse=True) if not k]
    b = s.new(); z = 2.4 / L; q = [tuple(g(tie - z, w * .8)), tuple(g(tie - z, -w * .8)), tuple(g(tie + z, -w * .8)), tuple(g(tie + z, w * .8))]; s.poly(b, '714032', *q); s.line(b, '9d4d39', q[3], q[2]); s.line(b, '533129', q[0], q[1]); s.over(rim(b, INK))
