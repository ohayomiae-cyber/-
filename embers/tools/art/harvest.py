"""4스테이지의 볏짚 몹 두 종. 볏짚(straw.py)과 밀로만 되어 있고 쇠붙이는 하나도 없다. 로봇 두 종은 robots.py 에 있다. 데메테르 원본과 같은 색을 쓴다.
hound 볏짚 사냥개 · moth 겨나방. 자리는 도트 단위, 발밑 가운데가 (0, 0), 오른쪽을 본다"""
import numpy as np
from apollo import V, hx, inside, rim
from straw import INK, LIT, band, claw, ear, field, grain, paint, sheaf, wisp, wound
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
def limb(s, pts, r0, r1, seed, tone=0, n=3, foot=None, flick=.5):
    """짚단으로 감은 다리 한 짝. foot = 발끝이 향하는 각도(없으면 발이 없다)"""
    wound(s, pts, [r0, (r0 + r1) / 2, r1], n, seed, tone, flick)
    if foot is not None:
        p = V(*pts[-1])
        for i, (d, l) in enumerate(((14, 8), (-4, 10), (-20, 8))): claw(s, tuple(p - U(foot) * 2 + V(0, -1.6)), foot + d, l, 2, seed + i, .16, tone)

# ── 볏짚 사냥개: 어깨가 높고 허리가 가는 개. 갈기는 밀 이삭이다 ──
def do_hound(at=(0, -34), pitch=0, head=(24, -12), hd=-6, jaw=8., legs=None, tail=150, wag=0., mane=0., eye=True, W=170, H=130, squash=1.):
    """legs = [(앞 가까운 발), (앞 먼 발), (뒤 가까운 발), (뒤 먼 발)] 의 자리"""
    s = Page(W, H, 80, 118); c = V(*at); f = U(pitch); u = V(f[1], -f[0]); P = lambda x, y: tuple(c + f * x + u * y); L = legs or [(18, 0), (25, 0), (-19, 0), (-13, 0)]; sh, hp = P(15, 1), P(-19, 1)
    def fore(p, tone, k): A = V(*sh) + V(2 if tone else 0, 4); B = V(*p); m = (A + B) / 2 + V(-5, 1); limb(s, [tuple(A), tuple(m), tuple(B + V(-1, -4))], 6, 3, k, tone, 4, 0 if B[1] > -6 else -50)
    def hind(p, tone, k): A = V(*hp) + V(2 if tone else 0, 3); B = V(*p); kn = A * .55 + B * .45 + V(7, -2); hk = A * .22 + B * .78 + V(-6, -3); limb(s, [tuple(A), tuple(kn), tuple(hk), tuple(B + V(0, -4))], 7.4, 2.8, k, tone, 5, 0 if B[1] > -6 else -60)
    fore(L[1], 2.4, 11); hind(L[3], 2.4, 12)
    t0 = V(*P(-25, 5)); [band(s, [tuple(t0), tuple(t0 + U(tail + i * 9) * 14 + V(0, wag)), tuple(t0 + U(tail - 24 + i * 13) * (27 - abs(i) * 4) + V(0, wag * 2))], 2.6, 20 + i, .6 + abs(i) * .5, (1, .1)) for i in (-1, 1, 0)]
    wound(s, [P(-25, 2), P(-8, 1.5), P(8, 1), P(20, 2)], [8.5 * squash, 7.4 * squash, 10.5 * squash, 9], 8, 3, .4, .5)
    hind(L[2], 0, 13); h = V(*P(*head)) if False else c + V(*head); n0 = V(*P(16, 6)); wound(s, [tuple(n0), tuple((n0 + h) / 2 + V(-1, -3)), tuple(h + V(-3, 0))], [10, 8.4, 6.5], 4, 5, .3, .4); fore(L[0], 0, 14)
    for i in range(7): k = i / 6; q = n0 + (h - n0) * k + V(-5 + k * 1, -7); ear(s, tuple(q + V(1, 3)), 158 - k * 44 + mane, 15 + (i % 2) * 4, 3, 1 - i % 2)                      # 갈기
    d = U(hd); v = V(d[1], -d[0]); v = v if v[1] < 0 else -v; Q = lambda x, y: tuple(h + d * x + v * y); j = U(hd - jaw)
    band(s, [Q(-1, -4), tuple(h + j * 9 - v * 3.5), tuple(h + j * 19 - v * 2)], 2.8, 41, 1.6, (1, .3))
    if jaw > 12: a = s.new(); s.poly(a, '533129', Q(3, -1), Q(16, 0), tuple(h + j * 14 - v * 1.4)); s.poly(a, 'ce7a3a', Q(3, -1), Q(8, -.6), tuple(h + j * 7 - v * 1.4)); s.over(a)
    band(s, [Q(-5, 1), Q(5, 3), Q(23, -.6)], 5.8, 42, 0, (1, .34)); band(s, [Q(-4, 6), Q(6, 6.4), Q(15, 3)], 2.2, 43, -.4, (.6, .1)); [claw(s, Q(-3, 5 + i), hd + 150 - i * 24, 12, 2.4, 44 + i, -.2, i) for i in (1, 0)]
    for x in (14, 18, 21): a = s.new(); s.poly(a, 'fef0c9', Q(x, -2.2), Q(x + 2, -2), tuple(V(*Q(x + 1, -4.8)))); s.over(rim(a, INK)) if jaw > 6 else None
    if eye: ember(s, Q(7, 3.4))
    return s.a, dict(eye=Q(7, 3.4), paw=(L[0][0] + 4, L[0][1] - 3), body=tuple(c))
def hound_poses():
    P = {}; st = [(18, 0), (26, 0), (-20, 0), (-12, 0)]
    P['idle'] = [S(legs=st, at=(0, -34 + d), head=(25, -13 + d * .5), hd=-8 - d, wag=w, jaw=8 + d * 3) for d, w in ((0, 0), (.6, 1), (1.4, 2), (1.4, 1), (.6, 0), (0, -1))]
    # 달리기: 모았다(0) 뒷발로 밀고(1) 몸을 길게 펴 떠서(2) 앞발부터 딛고(3) 등을 말아(4) 뒷발을 앞으로 당긴다(5)
    P['run'] = [S(at=(0, -33), pitch=4, head=(24, -9), legs=[(6, -9), (14, -4), (0, 0), (8, 0)], tail=166), S(at=(2, -36), pitch=9, head=(26, -11), legs=[(22, -14), (28, -10), (-18, 0), (-10, 0)], tail=172), S(at=(2, -39), pitch=2, head=(28, -8), legs=[(36, -10), (32, -16), (-38, -10), (-32, -14)], tail=180, jaw=16), S(at=(1, -36), pitch=-6, head=(27, -6), legs=[(28, 0), (34, -5), (-34, -18), (-28, -14)], tail=176, jaw=14), S(at=(0, -33), pitch=-9, head=(25, -5), legs=[(12, 0), (20, 0), (-14, -14), (-8, -12)], tail=160), S(at=(0, -32), pitch=-4, head=(24, -7), legs=[(-4, -5), (6, -1), (6, -6), (12, -5)], tail=156)]
    P['scratch'] = [S(at=(-3, -31), pitch=-7, head=(24, -3), hd=-18, legs=[(26, -8), (20, 0), (-22, 0), (-14, 0)], tail=128, jaw=6, mane=-8), S(at=(-4, -30), pitch=-9, head=(23, 0), hd=-22, legs=[(17, 0), (24, 0), (-22, 0), (-14, 0)], tail=122, jaw=14, mane=-14), S(at=(-5, -30), pitch=-10, head=(23, 1), hd=-24, legs=[(6, 0), (24, 0), (-22, 0), (-14, 0)], tail=120, jaw=18, mane=-16)]
    P['dash'] = [S(at=(4, -34), pitch=0, head=(29, -3), hd=-4, jaw=26, legs=[(38, -14), (33, -20), (-36, -6), (-30, -10)], tail=184, mane=20), S(at=(4, -33), pitch=-2, head=(29, -3), hd=-6, jaw=22, legs=[(30, -5), (24, -10), (-26, -14), (-22, -16)], tail=180, mane=26)]
    P['skid'] = [S(at=(-4, -29), pitch=8, head=(24, -13), hd=4, jaw=12, legs=[(28, 0), (34, 0), (-8, 0), (-2, 0)], tail=140), S(at=(-3, -31), pitch=5, head=(24, -13), hd=-4, jaw=16, legs=[(24, 0), (30, 0), (-14, 0), (-7, 0)], tail=146)]
    # 앞발이 바닥에 녹아붙었다: 앞발은 (22, 0) 과 (28, 0) 에서 움직이지 않고, 몸이 그 위를 넘어 한 바퀴 구른다
    F = [(22, 0), (28, 0)]
    P['flip'] = [S(at=(10, -34), pitch=-22, head=(24, 4), hd=-34, jaw=24, legs=[*F, (-22, -14), (-14, -12)], tail=170), S(at=(26, -45), pitch=-74, head=(14, 22), hd=-80, jaw=28, legs=[*F, (22, -88), (32, -86)], tail=100, H=150), S(at=(46, -38), pitch=-138, head=(2, 25), hd=-150, jaw=24, legs=[*F, (72, -66), (78, -58)], tail=40), S(at=(54, -17), pitch=-176, head=(-18, 8), hd=-176, jaw=20, legs=[(26, -2), (30, -2), (74, -34), (82, -30)], tail=10)]
    P['stuck'] = [S(at=(2, -24 + a), pitch=-14 + a, head=(25, 2 + b), hd=-14 + b * 3, jaw=12 + b * 6, legs=[(22, 0), (30, 0), (-24, 0), (-16, 0)], tail=150 + b * 10, wag=b * 2) for a, b in ((0, 0), (-2, 1), (-3, -1), (-1, 0))]
    P['hurt'] = [S(at=(-4, -38), pitch=20, head=(20, -16), hd=26, jaw=26, legs=[(20, -14), (26, -10), (-20, -2), (-13, 0)], tail=120, eye=False)]
    return P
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
hound = cls(do_hound, hound_poses, 200, 130, 80, 118); moth = cls(do_moth, moth_poses, 170, 140, 85, 112)
