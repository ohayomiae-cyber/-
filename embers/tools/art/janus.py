"""마지막 역장, 야누스. 원본 그림은 src/janus/ref.png (공격 자세).
모자, 두 얼굴, 견장, 제복 상체, 주먹, 집게는 원본 픽셀을 그대로 옮기고(집게는 90도 단위로만 돌린다),
소매, 코트 자락, 다리는 원본의 색과 장식으로 장면마다 새로 그린다. 좌표는 원본 그림 안의 (열, 행)."""
import numpy as np
from draw import Frame, load, D

K, T, N, G, g_, C = (18, 21, 29), (44, 67, 72), (32, 43, 54), (169, 134, 68), (110, 87, 46), (236, 211, 164)
CX, FLOOR, WAIST = 58, 103, 52
REF = load('janus/ref'); hh, ww = REF.shape[:2]; gy, gx = np.mgrid[:hh, :ww]
cut = lambda m: np.where(m[..., None], REF, 0).astype(np.uint8)
# 윗몸: 두 팔을 뺀 나머지
ARM = (gx >= 70) & (gy >= 29) | (gx >= 67) & (gy >= 34) & (gy < 42); BACK = (gy >= 41) & (gx <= 40) & (gy < 55)
HEAD = cut((gy <= 22) & (gx < 80)); TORSO = cut((gy >= 23) & (gy <= WAIST) & ~ARM & ~BACK & (gx < 80)); LOWER = cut((gy > WAIST) & ~BACK); HIP = cut(BACK & (gx >= 25))
PAD = cut((gx >= 61) & (gx <= 70) & (gy >= 24) & (gy <= 33))                                      # 앞 견장은 소매 위에 다시 얹는다
HAND = REF[23:51, 85:137].copy(); HAND[HAND[..., 3] == 0] = 0; FIST = HAND[:, :25].copy(); FIST[:, 23:] = 0; FIST[4:, 21:][..., 3][np.isin(np.arange(25)[21:], (22, 23, 24))[None].repeat(24, 0)] = 0
BFIST = cut((gy >= 41) & (gy <= 53) & (gx >= 25) & (gx <= 40))[41:54, 25:41]                       # 왼쪽을 보는 뒷주먹
def _open():
    """집게를 벌린다: 관절에서 멀어질수록 한 칸씩 바깥으로 민다(선은 이어진다)"""
    o = np.zeros((40, 52, 4), np.uint8); o[6:34, :28] = HAND[:, :28]
    for x in range(28, 52):
        s = min(6, int(round((x - 27) / 3.2))); c = HAND[:, x]; up, lo = c[:14].copy(), c[14:].copy(); o[6 - s:20 - s, x] = up; m = lo[:, 3] > 0; o[20 + s:34 + s, x][m] = lo[m]
    return o
OPEN = _open()

class JF(Frame):
    def __init__(s): super().__init__(janus.W, janus.H, janus.OX, janus.OY, CX, FLOOR)

def limb(f, pts, rad, light=(.5, -.86), th=-.12, folds=(), col=T, bend=5):
    """검은 바탕에 빛 받는 면 하나"""
    a = f.layer(); m, u, v, nx, ny = f.tube(pts, rad, bend); f.fill(a, m, K); s = nx * light[0] + ny * light[1]; f.fill(a, m & (s > th), col)
    for u0, u1, v0, v1 in folds: f.fill(a, m & (np.abs(u - u0 - (u1 - u0) * (v - v0) / (v1 - v0)) < .045 * (1.2 - np.abs(v))) & (v > min(v0, v1)) & (v < max(v0, v1)), K)
    f.over(a)

def ik(a, b, l1, l2, side):
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = max(1e-3, min(np.hypot(*d), l1 + l2 - .01)); d = d / (np.hypot(*d) + 1e-6); h = (l1 * l1 - l2 * l2 + L * L) / (2 * L); return a + d * h + np.array([-d[1], d[0]]) * side * np.sqrt(max(0, l1 * l1 - h * h))

# 원본 손의 자리: 소매가 닿는 점(0, 13)에서 도는 방향으로 놓는다
TURN = {0: (lambda a: a, lambda h, w: (0, 13)), 90: (lambda a: np.rot90(a), lambda h, w: (13, w - 1)), 270: (lambda a: np.rot90(a, -1), lambda h, w: (h - 14, 0)), 180: (lambda a: a[:, ::-1], lambda h, w: (w - 1, 13))}
def claw(f, p, o, kind):
    src = {'open': OPEN, 'shut': HAND, 'none': FIST}[kind]; off = 6 if kind == 'open' else 0; fn, at = TURN[o]; a = fn(src); x, y = at(*src.shape[:2])
    if o in (0, 180): y += off
    elif o == 90: x += off
    else: x = src.shape[0] - 14 - off
    f.stamp(f.a, a, p[0] - x, p[1] - y)

def armA(f, sh, p, o, kind, bend=1):
    d = {0: (1, 0), 90: (0, -1), 180: (-1, 0), 270: (0, 1)}[o]; el = ik(sh, np.array(p) - np.array(d) * 1., 12.5, 12.5, bend)
    limb(f, [sh, el, np.array(p, float) + np.array(d) * .8], [(0, 7.2), (.5, 7.2), (.85, 6.6), (1, 6.4)], folds=((.36, .5, 1.1, -.2), (.6, .7, 1.1, .1))); claw(f, p, o, kind)

def armB(f, sh, p, o, bend=-1):
    """뒤쪽 팔: 검은 소매, 금테, 장갑 낀 주먹"""
    d = {0: (1, 0), 90: (0, -1), 180: (-1, 0), 270: (0, 1)}[o]; el = ik(sh, p, 12, 12, bend); limb(f, [sh, el, np.array(p, float) + np.array(d)], [(0, 6.6), (.5, 6.6), (1, 5.2)], light=(-.2, -.98), th=.45)
    a = {180: BFIST, 0: BFIST[:, ::-1], 270: np.rot90(BFIST), 90: np.rot90(BFIST, -1)}[o]; x, y = {180: (15, 7), 0: (0, 7), 270: (7, 0), 90: (5, 15)}[o]; f.stamp(f.a, a, p[0] - x, p[1] - y)

def boot(f, ank, deg):
    """금 띠를 두른 긴 장화"""
    t = np.radians(deg); ex, ey = np.array([np.cos(t), -np.sin(t)]), np.array([np.sin(t), np.cos(t)]); q = lambda *P: [tuple(np.array(ank) + ex * x + ey * y) for x, y in P]
    f.poly(f.a, q((-6, -9), (5.5, -9), (6.5, -2), (10, 1), (15.5, 3.4), (15.5, 6), (-7, 6)), K); f.poly(f.a, q((1, -7), (5.6, -7), (6, -5), (1, -5)), G); f.poly(f.a, q((3, -2), (8, -2), (9.6, 1), (4, 1)), G)

def leg(f, hip, knee, ank, deg, lit=True):
    limb(f, [hip, knee, ank], [(0, 7.2), (.45, 6.3), (.7, 6.4), (1, 5.4)], light=(.96, -.2), th=.12 if lit else 2, bend=4); boot(f, ank, deg)

def lerp(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
def skirt(f, dx, dy, L=0, R=0, tail=0, short=0, kick=0):
    """코트 자락. L, R = 밑단이 옆으로 벌어지는 칸, tail = 뒷자락이 날리는 정도(0 늘어짐 → 1 수평), kick = 앞무릎이 미는 칸"""
    P = lambda *q: [(x + dx + (L if x < 56 else R) * max(0, (y - 54) / 38) ** 1.25 + (kick if 56 <= x else kick * .3) * max(0, 1 - abs(y - 76) / 24) * (x > 60), y + dy - short * max(0, (y - 54) / 38)) for x, y in q]
    n = 24; c = [np.array([45. + dx, 57. + dy])]; ang = np.radians(-14 - 74 * tail)                          # 뒷자락: 위는 청록, 아래는 그늘
    for i in range(n): a = ang * min(1, .35 + i / 9) + np.sin(i / n * 5.2 + tail * 3) * .16 * tail; c.append(c[-1] + np.array([np.sin(a), np.cos(a)]) * 1.75)
    c = np.array(c); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; nrm = np.stack([-d[:, 1], d[:, 0]], 1); w0 = np.linspace(5, 7 + 3 * tail, n + 1)[:, None]; w1 = np.linspace(4, 9 + 6 * tail, n + 1)[:, None]
    A, B, M = c + nrm * w0, c - nrm * w1, c + nrm * (w0 * -.12); f.poly(f.a, list(A) + list(B[::-1]), K); f.poly(f.a, list(A) + list(M[::-1]), T)
    f.poly(f.a, P((42, 51), (38, 64), (34, 78), (31, 91), (46, 93), (56, 90), (62, 92), (80, 90), (77, 76), (74, 63), (70, 51)), K)                      # 앞자락 바탕
    f.poly(f.a, P((52, 58), (46, 60), (40, 72), (35, 88), (40, 91), (47, 91), (50, 78)), T); f.poly(f.a, P((61, 48), (68, 48), (74, 63), (77, 76), (80, 89), (70, 91), (67, 76), (62, 62)), T)
    e = P((61, 60), (64, 68), (66, 76), (68, 84), (69.6, 91)); f.poly(f.a, e + [(x + 2.2, y) for x, y in e[::-1]], G); s = P((57, 53), (57, 66), (57, 84)); f.poly(f.a, s + [(x + 3, y) for x, y in s[::-1]], T)
    for x, y in ((53, 59), (53, 67), (52, 75)): (X, Y), = P((x, y)); X, Y = round(X), round(Y); f.poly(f.a, [(X, Y), (X + 3, Y), (X + 3, Y + 3), (X, Y + 3)], G)
    (X, Y), = P((61, 55)); X, Y = round(X), round(Y); f.poly(f.a, [(X, Y), (X + 3, Y), (X + 3, Y + 4), (X, Y + 4)], G)

class janus:
    W, H, OX, OY = 250, 190, 116, 176
    @staticmethod
    def draw(o):
        q = {**BASE, **o}; f = JF(); dy = q['dy']; dx = q['dx']; k = np.tan(np.radians(q['lean'])); br = q['br']; sh = lambda y: int(round((WAIST - y) * k)); pts = {}; A, B = q['A'], q['B']; S = lambda x, y: np.array([x + dx + sh(y), y + dy + br], float)
        lunge = q['stance'] == 'ref'
        if B: armB(f, S(35, 34), S(*B[:2]), B[2], B[3] if len(B) > 3 else -1); pts['hand'] = S(*B[:2])
        if lunge: f.stamp(f.a, LOWER, 0, 0)
        else:
            y = 57 + dy; F = {s: q[s] for s in ('F', 'R')}                                             # F, R = 발목 (열, 행), 발 각도. 행은 바닥 기준
            for s, hx in (('R', 51), ('F', 63)):
                ax, ay, deg = F[s][:3]; t = np.radians(deg); an = (ax, FLOOR - ay - max(np.cos(t) * y_ - np.sin(t) * x_ for x_, y_ in ((-7, 6), (15.5, 6), (15.5, 3.4), (-6, -9)))); h = (hx + dx, y); leg(f, h, ik(h, an, 27, 27, -1 if len(F[s]) < 4 else F[s][3]), an, deg, s == 'F')
            skirt(f, dx, dy, *q['hem'], tail=q['tail'], short=q['short'], kick=q['kick'])
        up = lambda y: sh(y)
        if br > 0 or dy and lunge: pass
        f.stamp(f.a, TORSO, dx, dy + br, up)
        if not B: f.stamp(f.a, HIP, dx, dy + br, up); pts['hand'] = S(30, 47)
        hx, hy = q['head']; hd = HEAD if not q['flip'] else np.roll(HEAD[:, ::-1], 109 - ww, 1); f.stamp(f.a, hd, dx + hx + sh(22), dy + br + hy, lambda y: sh(y) - sh(22))
        if A: armA(f, S(69, 35), S(*A[:2]), A[2], A[3], A[4] if len(A) > 4 else 1); f.stamp(f.a, PAD, dx, dy + br, up); d = {0: (1, 0), 90: (0, -1), 180: (-1, 0), 270: (0, 1)}[A[2]]; pts['tip'] = S(*A[:2]) + np.array(d) * 46
        e = lambda x: np.array([dx + hx + sh(15) + (x if not q['flip'] else 108 - x) + .5, dy + br + hy + 15.5]); pts['eyeF'], pts['eyeB'] = e(58.5), e(43)
        return f.a, {k_: [round(float(v[0] - CX), 1), round(float(v[1] - FLOOR), 1)] for k_, v in pts.items()}
    @staticmethod
    def anims():
        A = {}; A['idle'] = [dict(br=b, A=(75, 58 + c, 270, 'shut'), tail=t) for b, c, t in ((0, 0, .06), (0, 0, .1), (0, 1, .14), (1, 0, .14), (1, 0, .1), (1, -1, .06))]
        W_ = [(24, 1, 14), (13, 0, 0), (1, 0, 0), (-12, 0, 0), (-24, 1, -26), (-19, 9, -44), (-3, 10, -22), (14, 6, 6)]                                    # 한쪽 발이 도는 여덟 자리
        A['walk'] = [dict(lean=5, dy=-11 - (i % 4 in (1, 2)), F=(60 + W_[i][0], *W_[i][1:]), R=(56 + W_[(i + 4) % 8][0], *W_[(i + 4) % 8][1:]), tail=.42 + .07 * np.sin(i / 8 * 12.57), hem=(-5, 7 if W_[i][0] > 6 else 1), kick=max(0, [3, 2, 0, 0, 0, 1, 3, 4][i]), A=(75 + [-3, -2, 0, 2, 3, 2, 0, -2][i], 57, 270, 'shut')) for i in range(8)]
        A['ticket'] = [dict(A=(80, 30, 0, 'open'), head=(0, 0)), dict(A=(80, 20, 90, 'open'), dy=-14, head=(0, -1)), dict(A=(80, 22, 90, 'shut')), dict(A=(80, 21, 90, 'shut'))]
        w = dict(dy=-6, lean=-8, A=(64, 40, 0, 'open', 1), F=(78, 0, 0), R=(34, 0, 0), hem=(-12, 10), tail=.2, kick=4); A['wind'] = [dict(w, dy=-9, lean=-4, A=(70, 42, 0, 'shut', 1), F=(72, 0, 0), R=(42, 0, 0), hem=(-6, 6)), w, dict(w, dy=-5, lean=-10, A=(62, 41, 0, 'open', 1))]
        ref = dict(stance='ref', dy=0); A['snip'] = [dict(ref, lean=2, A=(76, 38, 0, 'open')), dict(ref, A=(85, 36, 0, 'open')), 'ref', 'ref']
        s = dict(ref, lean=9, A=(93, 50, 270, 'shut'), br=1); A['stuck'] = [s, dict(s, lean=5, head=(0, 1))]
        st = dict(F=(76, 0, 0), R=(38, 0, 0), hem=(-9, 9), dy=-10); a = dict(st, A=(85, 34, 0, 'open'), B=(19, 34, 180), tail=.3); A['arms'] = [dict(st, A=(74, 44, 0, 'shut'), tail=.1), dict(st, A=(82, 38, 0, 'open'), B=(24, 40, 180), tail=.2), a, dict(a, br=1, tail=.36)]
        A['punchF'] = [dict(a, A=(64, 40, 0, 'open'), lean=-4), dict(a, A=(89, 34, 0, 'shut'), lean=7, tail=.5)]; A['punchB'] = [dict(a, B=(34, 42, 180), lean=4), dict(a, B=(14, 34, 180), lean=-7, tail=.1)]
        z = dict(st, A=(82, 52, 270, 'open'), B=(28, 54, 270), dy=-7, tail=0); A['daze'] = [dict(z, lean=-12, head=(-2, 1)), dict(z, lean=-6, head=(1, 2), dy=-6)]
        A['hurt'] = [dict(st, A=(82, 26, 90, 'open'), B=(24, 46, 180), lean=-15, head=(-2, 1), tail=0)]
        c = dict(A=(79, 26, 90, 'none'), dy=-12); A['count'] = [c, dict(c, A=(80, 23, 90, 'none')), dict(c, head=(1, 1))]; A['turn'] = [dict(c, flip=1, lean=-3)]
        A['kneel'] = [dict(dy=14, lean=9, head=(2, 2), F=(82, 0, 0), R=(30, 0, -78, -1), hem=(-16, 10), short=15, kick=4, tail=.55, A=(88, 52, 270, 'none'))]
        return A
BASE = dict(stance='', dy=-12, dx=0, br=0, lean=0, head=(0, 0), flip=0, A=None, B=None, F=(66, 0, 0), R=(50, 0, 0), hem=(0, 0), tail=.08, short=0, kick=0)
_draw = janus.draw
def _with_ref(o):
    if o != 'ref': return _draw(o)
    f = JF(); f.stamp(f.a, REF, 0, 0); return f.a, dict(eyeF=[1.0, -87.5], eyeB=[-14.5, -87.5], tip=[73.0, -65.0], hand=[-28.0, -56.0])                          # 원본 그대로
janus.draw = staticmethod(_with_ref)
