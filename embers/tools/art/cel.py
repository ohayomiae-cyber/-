"""평평한 색면으로 그리는 붓. 부위마다 윤곽 · 그늘 · 빛의 모양을 점으로 정해 두고, 자세에 맞춰 그 점들을 옮긴 다음 여섯 배로 곱게 칠해 칸마다 가장 많은 색을 고른다.
원본 그림(아폴론 · 데메테르)처럼 색면은 서너 단으로 나누고, 덩어리가 맞닿는 곳에만 한 칸짜리 선을 둔다. 눈금은 도트, 땅이 y = 0, 위가 -, 바라보는 쪽이 +x"""
import numpy as np
from PIL import Image, ImageDraw
from figure import Paper, V, U, hx, mix, grow
Q = 6
def unit(v): return v / max(np.hypot(*v), 1e-6)
def ang(v): return np.degrees(np.arctan2(-v[1], v[0]))
def _seg(a, b, c, d, n):
    """b → c. 앞뒤 점 a, d 를 보고 부드럽게 휜다(점 사이가 고르지 않아도 부풀지 않는다)"""
    e = [max(np.hypot(*(q - p)), 1e-4) ** .5 for p, q in ((a, b), (b, c), (c, d))]; m = e[1] * ((b - a) / e[0] - (c - a) / (e[0] + e[1]) + (c - b) / e[1]); w = e[1] * ((c - b) / e[1] - (d - b) / (e[1] + e[2]) + (d - c) / e[2]); t = np.arange(n)[:, None] / n
    return (2 * t ** 3 - 3 * t ** 2 + 1) * b + (t ** 3 - 2 * t ** 2 + t) * m + (3 * t ** 2 - 2 * t ** 3) * c + (t ** 3 - t ** 2) * w
def loop(pts, n=8):
    """점들을 지나는 닫힌 곡선. (x, y) 는 매끈하게, (x, y, 1) 은 모서리로 지난다. 이미 촘촘한 배열이면 그대로 쓴다"""
    if isinstance(pts, np.ndarray): return pts
    P = [np.array(q[:2], float) for q in pts]; C = [len(q) > 2 and bool(q[2]) for q in pts]; N = len(P); out = []
    for i in range(N): b, c = P[i], P[(i + 1) % N]; out.append(_seg(2 * b - c if C[i] else P[i - 1], b, c, 2 * c - b if C[(i + 1) % N] else P[(i + 2) % N], 2 if C[i] and C[(i + 1) % N] else n))
    return np.concatenate(out)
def path(pts, n=10):
    """점들을 지나는 열린 곡선"""
    if isinstance(pts, np.ndarray): return pts
    P = [np.array(q[:2], float) for q in pts]; C = [len(q) > 2 and bool(q[2]) for q in pts]; N = len(P); out = []
    for i in range(N - 1): b, c = P[i], P[i + 1]; out.append(_seg(2 * b - c if i == 0 or C[i] else P[i - 1], b, c, 2 * c - b if i == N - 2 or C[i + 1] else P[i + 2], n))
    return np.concatenate([*out, P[-1][None]])
def stroke(pts, prof, off=0., cut=(0., 1.)):
    """굵기가 변하는 획. prof = [(길이 0..1, 굵기)] 또는 굵기 하나, off = 옆으로 밀린 정도(굵기의 비율), cut = 쓰는 구간"""
    C = path(pts); l = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; u = l / max(l[-1], 1e-6); r = (np.interp(u, *zip(*prof)) if np.ndim(prof) else np.full(len(u), float(prof))) / 2; T = np.gradient(C, axis=0); T /= np.hypot(*T.T)[:, None] + 1e-9; N = np.stack([-T[:, 1], T[:, 0]], 1); C = C + N * (r * off * 2)[:, None]; m = (u >= cut[0]) & (u <= cut[1]); return np.concatenate([(C + N * r[:, None])[m], (C - N * r[:, None])[m][::-1]])

def many(pts):
    """윤곽 하나, 또는 하나로 합칠 윤곽들의 목록"""
    return [loop(q) for q in pts] if isinstance(pts, list) and (isinstance(pts[0], (list, np.ndarray))) else [loop(pts)]

class Cel(Paper):
    """도화지. part 로 색면 조각을 하나씩 얹는다"""
    def raster(s, box, pts):
        x0, y0, w, h = box; im = Image.new('L', (w * Q, h * Q))
        for P in many(pts):
            if len(P) > 2: ImageDraw.Draw(im).polygon([((x + s.OX - x0) * Q - .5, (y + s.OY - y0) * Q - .5) for x, y in P], fill=1)
        return np.asarray(im) > 0
    def bounds(s, pts):
        P = np.concatenate(many(pts)); x0, y0 = np.floor(P.min(0) + (s.OX, s.OY)).astype(int) - 1; x1, y1 = np.ceil(P.max(0) + (s.OX, s.OY)).astype(int) + 1; x0, y0 = max(0, x0), max(0, y0); return x0, y0, max(1, min(s.W, x1) - x0), max(1, min(s.H, y1) - y0)
    def part(s, out, ramp, base=3, ops=(), line=0, seam=None, clip=None, calm=1, lit=None, cover=.5, hold=None):
        """색면 조각 하나. out = 윤곽(목록이면 하나로 합친다), base = 바탕색 번호, ops = [(색 번호, 모양) …] 차례로 덮는다(윤곽 밖은 잘린다). (색 번호, 모양, {색 번호들}) 이면 그 색 위에만 덮고, 색 번호가 '-1' 이면 그 자리를 한 단 어둡게 한다.
        line = 먼저 그린 것과 맞닿는 곳에 긋는 선의 색 번호나 색(None 이면 안 긋는다), seam = 선을 긋지 않을 칸, clip = 이 모양 안에만, lit = (dx, dy, 색 번호) 그쪽이 트인 가장자리 한 칸의 색"""
        b = s.bounds(out); x0, y0, w, h = b; M = s.raster(b, out)
        if clip is not None: M = M & s.raster(b, clip)
        T = np.full((h * Q, w * Q), base, np.int16)
        for o in ops: m = s.raster(b, o[1]); m = m if len(o) < 3 else m & np.isin(T, list(o[2])); T[m] = o[0] if not isinstance(o[0], str) else np.maximum(T[m] + int(o[0]), 1)
        cell = lambda a: a.reshape(h, Q, w, Q).sum((1, 3)); ts = np.unique(T); c = np.stack([cell((T == t) & M) for t in ts]); t = np.zeros((s.H, s.W), int); on = np.zeros((s.H, s.W), bool); t[y0:y0 + h, x0:x0 + w] = ts[c.argmax(0)]; on[y0:y0 + h, x0:x0 + w] = c.sum(0) >= Q * Q * cover
        if calm: t = s.calm(t, on, calm)
        if lit: dx, dy, k = lit; q = on & ~np.roll(on, (-dy, -dx), (0, 1)); t = np.where(q, np.maximum(t, k) if k >= 0 else np.minimum(t, -k), t)
        if hold is not None: on = on & hold
        s.put(t, on, ramp, ramp[line] if isinstance(line, int) else line, seam); return on
    def ink(s, c, pts, on=None, w=1):
        """한 칸 굵기의 선. 곡선을 따라 끊김 없이"""
        P = path(pts, 8); s.line(c, *P, w=w, on=on)
    def spot(s, c, r):
        yy, xx = np.mgrid[:s.H, :s.W]; return np.hypot(xx + .5 - s.OX - c[0], yy + .5 - s.OY - c[1]) < r

class Bone:
    """뼈 하나에 매인 좌표. (u, s): u = 0(뿌리) .. 1(끝), s = 1(앞 가장자리) .. -1(뒤 가장자리). 앞뒤 가장자리의 폭은 (u, 폭) 표로 준다"""
    def __init__(b, A, B, side, front, back, k=1.): b.A, b.B = V(*A), V(*B); d = b.B - b.A; b.L = max(np.hypot(*d), 1e-3); b.u = d / b.L; b.n = V(b.u[1], -b.u[0]) * side; b.f, b.b, b.k = front, back, k
    def w(b, u, s): return float(np.interp(u, *zip(*(b.f if s >= 0 else b.b)))) * b.k
    def __call__(b, u, s, *c): p = b.A + (b.B - b.A) * u + b.n * s * b.w(u, s); return (p[0], p[1], *c)
    def at(b, x, y, *c): """눈금이 도트인 좌표"""; p = b.A + b.u * x * b.k + b.n * y * b.k; return (p[0], p[1], *c)
def hinge(a, b, fold, us, vs):
    """이어진 두 뼈의 한쪽 가장자리. fold = 이 가장자리(+1 앞, -1 뒤). 접히는 쪽이면 겹치는 점을 빼고 오금 한 점으로 잇고, 펴지는 쪽이면 그대로 둘러 간다"""
    cr = a.u[0] * b.u[1] - a.u[1] * b.u[0]; dot = float(np.clip(a.u @ b.u, -1, 1)); th = np.arccos(dot); nb = a.n * fold + b.n * fold; inner = (b.u @ (a.n * fold)) > 0
    if not inner or th < .12: return [a(u, fold) for u in us] + [b(v, fold) for v in vs]
    w = (a.w(1, fold) + b.w(0, fold)) / 2; g = w * np.tan(min(th, 2.5) / 2); m = V(*a.B) + unit(nb) * min(w / max(np.cos(th / 2), .3), w * 1.9)
    return [a(u, fold) for u in us if u * a.L < a.L - g * .92] + [(m[0], m[1], th > .9)] + [b(v, fold) for v in vs if v * b.L > g * .92]
class Cloth:
    """천 한 폭의 좌표. ribs = 위에서 아래로 내려오는 결 몇 가닥. (u, v): u = 0..1 왼쪽에서 오른쪽, v = 0(윗단) .. 1(아랫단)"""
    def __init__(c, ribs, n=40):
        R = []
        for r in ribs: P = path(r, 12); l = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; q = np.linspace(0, l[-1], n); R.append(np.stack([np.interp(q, l, P[:, i]) for i in (0, 1)], 1))
        c.R = np.stack(R); c.n = n
    def __call__(c, u, v, *f):
        u, v = float(u), float(v); q = np.clip(v, 0, 1) * (c.n - 1); i = min(int(q), c.n - 2); a = q - i; P = c.R[:, i] * (1 - a) + c.R[:, i + 1] * a
        if v > 1: P = P + (c.R[:, -1] - c.R[:, -2]) * (v - 1) * (c.n - 1)
        if v < 0: P = P + (c.R[:, 0] - c.R[:, 1]) * (-v) * (c.n - 1)
        m = len(P); z = np.clip(u, 0, 1) * (m - 1); j = min(int(z), m - 2); t = z - j; a = P[j - 1] if j else 2 * P[0] - P[1]; d = P[j + 2] if j + 2 < m else 2 * P[-1] - P[-2]; b, e = P[j], P[j + 1]; p = .5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - d) * t * t + (3 * b - a - 3 * e + d) * t ** 3)
        if u < 0: p = p + (P[0] - P[1]) * (-u) * (m - 1)
        if u > 1: p = p + (P[-1] - P[-2]) * (u - 1) * (m - 1)
        return (p[0], p[1], *f)
    def shape(c, pts, n=6): """(u, v) 로 적은 모양 → 천을 따라 휜 모양"""; return np.array([c(u, v) for u, v in loop(pts, n)])
    def seam(c, pts, n=6): return np.array([c(u, v) for u, v in path(pts, n)])
