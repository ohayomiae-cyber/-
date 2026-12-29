"""길 건너 옥상에서 쫓아오는 아폴론. 새벽빛을 등진 먼 그림자라 얼굴은 보이지 않고, 활과 월계관의 금빛만 남는다.
가까이서 쓰는 도트(apollo)를 그대로 줄여 색을 덮으므로 몸짓과 비율이 언제나 같다."""
import numpy as np
from apollo import ANG, D, LOOK, V, apollo, hx, nocks
F = .56; W2, H2 = 190, 160; OX2, OY2 = 95, 128
GOLD = [hx(c) for c in ('cb914e', 'a16833', 'eabc58', '764e36', 'f3b011', 'fdfac2', 'f9c31e', 'ca721c', 'ffd35a')]; HAIR = [hx(c) for c in ('a64e3f', '853d35', 'bc7055', 'eabe81', '602b2c', 'dba65c', 'f0c76d')]; COAT = [hx(c) for c in ('473159', '7c6fa5', '2e2144')]; PANT = [hx(c) for c in ('5a2847', '4a1f3a', '6b2444', '3a1830')]
def box(m, ox, oy):
    """1 / F 도트 네모 안에 들어 있는 비율"""
    H, W = m.shape; S = np.zeros((H + 1, W + 1)); S[1:, 1:] = m.astype(float).cumsum(0).cumsum(1)
    def at(y, x): y, x = np.clip(y, 0, H - 1e-6), np.clip(x, 0, W - 1e-6); j, i = y.astype(int), x.astype(int); v, u = y - j, x - i; return S[j, i] * (1 - v) * (1 - u) + S[j + 1, i] * v * (1 - u) + S[j, i + 1] * (1 - v) * u + S[j + 1, i + 1] * v * u
    Y, X = np.mgrid[:H2, :W2].astype(float); y0, x0 = (Y - OY2) / F + oy, (X - OX2) / F + ox; k = 1 / F; return (at(y0 + k, x0 + k) - at(y0, x0 + k) - at(y0 + k, x0) + at(y0, x0)) * F * F
def near(a, cs): return np.any([np.abs(a[..., :3].astype(int) - c).sum(-1) < 12 for c in cs], 0) & (a[..., 3] > 0)
def head(pt):
    """머리가 있는 네모"""
    Y, X = np.mgrid[:H2, :W2]; bx, by = pt.get('back', (-22, -118)); return (Y < OY2 + by * F - 1) & (np.abs(X - OX2 - bx * F - 8) < 24)
def shut(m, pt, n=2):
    """늘어진 앞머리와 코끝 사이의 좁은 틈을 메워 옆얼굴의 윤곽이 하나로 이어지게 한다"""
    g = m & head(pt); a = g.copy()
    for d in range(1, n + 1): a[:, d:] |= g[:, :-d]
    b = a.copy()
    for d in range(1, n + 1): b[:, :-d] &= a[:, d:]
    return m | b
class hunter:
    W, H, OX, OY = W2, H2, OX2, OY2
    @staticmethod
    def draw(o):
        o = dict(o); L = o.pop('L', 0); a, pt = apollo.draw(o); ox, oy = apollo.OX, apollo.OY; on = a[..., 3] > 0; m = box(on, ox, oy) > .46; g = box(near(a, GOLD), ox, oy) > .3; hi = box(near(a, COAT), ox, oy) > .42; pn = box(near(a, PANT), ox, oy) > .42; hr = box(near(a, HAIR), ox, oy) > .3; r = np.zeros((H2, W2, 4), np.uint8); m = shut(m, pt, 2 if F > .5 else 1)
        f = lambda q, c: r.__setitem__(q, (*hx(c), 255)); f(m, '150f22'); f(m & hi, '251c3d'); f(m & pn, '1e1530'); f(m & hr & head(pt), '3b2340'); s = np.pad(m, 1); up, side = m & ~s[:-2, 1:-1], m & ~(s[1:-1, :-2] if L else s[1:-1, 2:]); f(side & ~g, '8d6076'); f(up & ~g, 'd9a088'); f(g, 'c9893c'); f(g & (up | side), 'ffdf90')
        if o['fn'] == 'aim' or o['fn'] == 'run' or o['fn'] == 'idle':                  # 줄이면 사라지는 시위를 다시 긋는다
            c = LOOK(1); P = V(*c.PV) + V((-o.get('ang', 0) * .06 - (1.5 if o.get('loose') == 1 else 0)) * (c.wy - c.PV[1]) / 40., 0); T = lambda p: ((p[0] - c.foot[0]) * F + OX2, (p[1] - c.foot[1]) * F + OY2)
            if o['fn'] == 'aim': ang = o.get('ang', 0); fw, dn = D(ang); G = P + fw * 38 - dn * 5; k = 0 if o.get('loose') else o['k']; q = nocks(c, tuple(G), ang, k); pts = [q[0], tuple(G + fw * (c.nock[0] - 26 * k)), q[1]] if k else [q[0], q[1]]
            else: pts = []
            for u, v in zip(pts, pts[1:]):
                (x0, y0), (x1, y1) = T(u), T(v); n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
                for i in range(n + 1): x, y = int(x0 + (x1 - x0) * i / n), int(y0 + (y1 - y0) * i / n); r[y, x] = (*hx('ffe9b0' if r[y, x, 3] == 0 else 'eabc58'), 255)
        if L: r = r[:, ::-1]; pt = {n: [-x, y] for n, (x, y) in pt.items()}; r = np.roll(r, 2 * OX2 - W2 + 1, 1)
        return r, {n: [x * F, y * F] for n, (x, y) in pt.items() if n in ('tip', 'grip', 'hand')}
    @staticmethod
    def anims():
        A = {}
        for L in ('', 'L'):
            z = dict(L=1) if L else {}; A['idle' + L] = [dict(fn='stand', i=i, **z) for i in range(4)]; A['run' + L] = [dict(fn='run', i=i, **z) for i in range(8)]; A['leap' + L] = [dict(fn='hop', i=i, **z) for i in range(6)]
            for j, a in enumerate(ANG[:9]): A[f'draw{j}{L}'] = [dict(fn='raise', ang=a, u=.5, **z)] + [dict(fn='aim', ang=a, k=k, **z) for k in (.12, .5, .85, 1.)]; A[f'loose{j}{L}'] = [dict(fn='aim', ang=a, loose=k, **z) for k in (1, 2)] + [dict(fn='raise', ang=a, u=.6, back=1, **z)]
        return A

class stair:
    """객석 계단을 내려오는 먼 그림자. 줄마다 크기가 다르므로 줄마다 따로 줄인다. s10 이 맨 뒷줄, s0 이 맨 앞줄"""
    W, H, OX, OY = 96, 100, 48, 92
    @staticmethod
    def draw(o):
        global F, W2, H2, OX2, OY2; keep = F, W2, H2, OX2, OY2; o = dict(o); F = 430 * 88 / (500 + 40 * o.pop('row')) / 156; W2, H2, OX2, OY2 = stair.W, stair.H, stair.OX, stair.OY
        try: return hunter.draw(o)
        finally: F, W2, H2, OX2, OY2 = keep
    @staticmethod
    def anims(): return {**{f's{r}': [dict(fn='descend', i=i, row=r) for i in (0, 2, 4, 6)] for r in range(11)}, **{k: [dict(fn='descend', i=i, wait=1, row=r) for i in range(4)] for k, r in (('stand', 10), ('front', 0))}}
