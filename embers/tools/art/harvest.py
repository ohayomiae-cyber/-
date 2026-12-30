"""4스테이지의 겨나방. 볏짚(straw.py)과 밀로만 되어 있고 쇠붙이는 하나도 없다. 볏짚 사냥개는 hound.py, 로봇 두 종은 robots.py 에 있다. 데메테르 원본과 같은 색을 쓴다.
자리는 도트 단위, 발밑 가운데가 (0, 0), 오른쪽을 본다"""
import numpy as np
from apollo import V, hx, inside, rim
from straw import INK, band, ear, wound
S = dict
class Page:
    """발밑을 원점으로 삼는 도화지"""
    def __init__(s, W, H, ox, oy): s.a = np.zeros((H, W, 4), np.uint8); y, x = np.mgrid[:H, :W]; s.gx, s.gy = x - ox + .5, y - oy + .5; s.ox, s.oy = ox, oy
    def new(s): return np.zeros_like(s.a)
    def over(s, a): m = a[..., 3] > 0; s.a[m] = a[m]
    def under(s, a): m = (a[..., 3] > 0) & (s.a[..., 3] == 0); s.a[m] = a[m]
    def poly(s, a, c, *p): m = inside(s.gx, s.gy, p); a[m] = (*hx(c), 255); return m
    def line(s, a, c, *p):
        for A, B in zip(p, p[1:]):
            n = int(max(abs(B[0] - A[0]), abs(B[1] - A[1]), 1) + .999)
            for i in range(n + 1):
                x, y = int(np.floor(A[0] + (B[0] - A[0]) * i / n)) + s.ox, int(np.floor(A[1] + (B[1] - A[1]) * i / n)) + s.oy
                if 0 <= x < a.shape[1] and 0 <= y < a.shape[0]: a[y, x] = (*hx(c), 255)
def U(d): t = np.radians(d); return V(np.cos(t), -np.sin(t))
def ember(s, c, w=3, h=2):
    """볏짚 틈에서 타는 눈"""
    a = s.new(); x, y = c; s.poly(a, INK, (x - w - 2, y), (x, y - h - 1.4), (x + w + 2, y), (x, y + h + 1.4)); s.poly(a, 'd8642a', (x - w, y), (x, y - h), (x + w, y), (x, y + h)); s.poly(a, 'fef0c9', (x - w * .3, y), (x + w * .3, y - h * .7), (x + w, y), (x + w * .3, y + h * .6)); s.over(a)
# ── 겨나방: 겨 껍질로 된 날개, 이삭 더듬이 ──
HUSK = ('fef0c9', 'ecd8b6', 'edbd70', 'dfa957', 'b57e3e', '8b5039', '67372f')
def leaf(s, root, tip, w, seed, tone=0, eye=True, side=1):
    """겨 껍질 날개 한 장. 결이 뿌리에서 끝으로 부챗살처럼 퍼지고 끝이 해져 있다"""
    A, B = V(*root), V(*tip); L = np.hypot(*(B - A)); f = (B - A) / L; n = V(f[1], -f[0]) * side; r = np.random.default_rng(seed); X, Y = s.gx - A[0], s.gy - A[1]; u = (X * f[0] + Y * f[1]) / L; v = (X * n[0] + Y * n[1]) / w; ang = np.arctan2(v * w, u * L + 1e-6); teeth = r.random(40) * .09; top = .98 * np.sin(np.clip(u, 0, 1) ** .62 * np.pi * .86) ** .7; bot = -.5 * np.sin(np.clip(u, 0, 1) * np.pi) ** .8; edge = 1 - teeth[np.clip(((v + 1) * 13).astype(int), 0, 39)]
    m = (u > 0) & (u < edge) & (v < top) & (v > bot); vein = np.abs((ang * 9 + r.random()) % 1 - .5) < .13; k = 1.2 + u * 1.6 + vein * 1.7 + np.where(v < bot * .5, 1, 0) + (u > edge - .09) * 1.6 + tone; a = s.new(); a[m, :3] = np.array([hx(c) for c in HUSK])[np.clip(np.floor(k), 0, 6).astype(int)[m]]; a[m, 3] = 255
    if eye: c = A + f * L * .62 + n * w * .34; d = np.hypot((s.gx - c[0]), (s.gy - c[1]) * 1.2); a[m & (d < 5.4)] = (*hx('533129'), 255); a[m & (d < 4)] = (*hx('ce7a3a'), 255); a[m & (d < 2)] = (*hx('fef0c9'), 255)
    s.over(rim(a, INK))
def do_moth(at=(0, -46), tilt=0, up=60, lo=None, legs=0., spread=1., eye=True, W=170, H=140, far=True):
    """up = 앞날개 각도(+ 는 위), lo = 뒷날개 각도"""
    s = Page(W, H, 85, 112); c = V(*at); f = U(tilt); lo = up - 62 if lo is None else lo; P = lambda x, y: tuple(c + f * x + V(f[1], -f[0]) * y); sh = V(*P(4, 5))
    for k, o in ((1, 26), (0, 0)):
        if k and not far: continue
        q = sh + V(3 * k, -1 * k); leaf(s, tuple(q), tuple(q + U(180 - lo + tilt - o * .6) * 30 * spread), 15, 90 + k, 1.4 * k, False, -1); leaf(s, tuple(q), tuple(q + U(180 - up + tilt - o) * 46 * spread), 21, 92 + k, 1.4 * k, True, -1)
        if k: wound(s, [P(8, 0), P(-4, -1), P(-20, -5)], [6, 6.6, 3], 6, 94, .4, .3)
    if not far: wound(s, [P(8, 0), P(-4, -1), P(-20, -5)], [6, 6.6, 3], 6, 94, .4, .3)
    a = s.new()
    for i in range(3): b = V(*P(6 - i * 4, -5)); s.line(a, '67372f', tuple(b), tuple(b + V(2 - i + legs * 3, 5 + legs * 2)), tuple(b + V(-1 - i + legs * 6, 10 + legs * 3)))
    s.over(rim(a, INK)); leaf(s, tuple(sh + V(-1, 2)), tuple(sh + V(-1, 2) + U(180 - up + tilt) * 46 * spread), 21, 96, -.3, True, -1) if far else None
    h = V(*P(13, 1)); [ear(s, tuple(h + V(1 + i * 2, -3)), 68 + tilt - i * 26, 15, 2, i, 0, 2) for i in (1, 0)]; band(s, [tuple(h - f * 5), tuple(h), tuple(h + f * 6)], 5.6, 98, 0, (.9, .7)); r = [V(*P(4, 5 - i * 3.4)) for i in range(4)]; [band(s, [tuple(q), tuple(q + V(-2, -3)), tuple(q + V(-5, -1))], 2.2, 99 + i, -.8, (1, .3)) for i, q in enumerate(r)]
    if eye: ember(s, tuple(h + f * 2.5 + V(0, -.4)), 2.6, 2.2)
    return s.a, dict(body=tuple(c), eye=tuple(h), wing=tuple(sh + U(180 - up + tilt) * 36))
def moth_poses():
    P = {}; F = [(76, 0), (44, 1), (4, 2), (-32, 3), (-14, 1), (38, -1)]
    P['fly'] = [S(at=(0, -46 + d), up=u, lo=max(-60, u - 56), tilt=6) for u, d in F]; P['idle'] = P['fly']
    P['shed'] = [S(at=(0, -48), up=u, lo=u - 50, tilt=22, legs=.6) for u in (70, 20, 64, 10)]                  # 날개를 떨어 가루를 턴다
    P['aim'] = [S(at=(-3, -50), up=88, lo=40, tilt=-8, legs=.4), S(at=(-5, -52), up=100, lo=58, tilt=-20, legs=.8)]
    P['dive'] = [S(at=(0, -46), up=30 + q, lo=8 + q, tilt=-42, spread=.94, legs=-.6) for q in (0, 7)]
    P['grub'] = [S(at=(0, -14), up=22 + q, lo=-6 + q, tilt=-12, legs=.2, spread=.96) for q in (0, 12, 4)]       # 바닥에 부딪혀 허우적거린다
    P['pin'] = [S(at=(0, -46 + d), up=52 + q, lo=-26 - q, tilt=q * .5, legs=.8) for q, d in ((0, 0), (6, 0), (-5, 1), (3, 0))]          # 날개를 편 채 금빛 실에 묶였다
    P['hurt'] = [S(at=(-3, -46), up=-10, lo=-50, tilt=34, legs=1, eye=False)]
    return P
def cls(fn, poses, W, H, ox, oy):
    POSE = poses()
    class C:
        OX, OY = ox, oy
        @staticmethod
        def draw(o): o = dict(o); a, p = fn(**dict(POSE[o['fn']][o['i']], W=W, H=H)); a[oy:] = 0; return a, p
        @staticmethod
        def anims(): return {n: [dict(fn=n, i=i) for i in range(len(L))] for n, L in POSE.items()}
    C.W, C.H = W, H; return C
moth = cls(do_moth, moth_poses, 170, 140, 85, 112)
