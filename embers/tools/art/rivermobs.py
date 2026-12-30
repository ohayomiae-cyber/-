"""5스테이지의 일반몹: 빈 우의 사공(coat), 뱃전 따개비(barnacle), 홋줄뱀(hawser). 붓은 figure.py 를 쓴다.
우의 사공은 옷 속이 비어 있다. 두건과 소매와 옷자락 안에는 어둠뿐이고, 장화만 따로 서 있다."""
import numpy as np
from figure import *
from charon import rod, ik, unit, ang, IRON
K_ = '170f1a'
COAT = ['221a18', '51401f', '86692a', 'b8953a', 'dfc562', 'f8edb0']
VOID = '0c0912'; LINE = ['1b1420', '3a2d24', '5a4829']                       # 옷 속의 어둠, 안감
BOOT = ['10141a', '1f2c30', '354a48', '557064', '93ab90']
POLE = ['1e1618', '46322a', '745440', 'a07c58', 'cdac7e']
TH = dict(th=(.1, .36, .62, .82, .95))

def ell(p, c, rx, ry, a, col):
    """기울어진 타원 하나를 도트로 채운다"""
    e = U(a); q = [V(*c) + e * rx * np.cos(t) + V(-e[1], e[0]) * ry * np.sin(t) for t in np.linspace(0, 2 * np.pi, 28, endpoint=False)]; return p.fill(q, col)
def lay(p, F, ramp, inside=None, line=None, **k):
    t, on = F.tones(**{**TH, **k}); T, M = p.down(t, on, len(ramp), F.at); M = M if inside is None else M & p.inside(inside); p.put(p.calm(T, M, 2), M, ramp, line or ramp[0]); return M
def boot(p, x, y, deg=0., k=1., top=1):
    """고무장화. (x, y) = 뒤꿈치 바닥, deg = 발끝이 들린 각도"""
    a = np.radians(deg); f, u = V(np.cos(a), -np.sin(a)), V(-np.sin(a), -np.cos(a)); Q = lambda q, w: V(x, y) + f * q * k + u * w * k; F = Flesh(p)
    F.tube([Q(4, 21), Q(4, 12), Q(4.6, 5)], [(0, 6.2 * k), (.5, 5.2 * k), (1, 5.4 * k)], 0, k=2, tall=.8); F.lump(Q(4, 4.4), 6.4 * k, 5 * k, deg, 0, 5); F.lump(Q(12.6, 4), 6.6 * k, 4.4 * k, deg - 4, 0, 4.4)
    for w in (11, 15.6): F.dent(Q(4, w), 6 * k, .8, deg + 6, 1.6)
    lay(p, F, BOOT, [Q(-9, 23), Q(26, 23), Q(26, 0), Q(-9, 0)]); p.line('0b0d12', Q(-1.6, .7), Q(19, .7)); p.line(BOOT[3], Q(0, 1.8), Q(18, 1.8), w=1)
    if top: ell(p, Q(4, 20.6), 6 * k, 2.4 * k, deg, BOOT[3]); ell(p, Q(4, 20.4), 4.8 * k, 1.6 * k, deg, VOID)
def sleeve(p, S, W, side=1, l1=17, l2=18, w=1., cuff=1):
    """소매 하나. 끝은 뚫려 있고 손이 없다"""
    S, W = V(*S), V(*W); E = ik(S, W, l1, l2, side); q = unit(W - E); F = Flesh(p); F.lump(S, 8.4 * w, 7.6 * w, ang(E - S), 0, 7, k=3); F.tube([S, mix(S, E, .6), E, mix(E, W, .5), W], [(0, 7.2 * w), (.45, 6.4 * w), (.75, 6.8 * w), (1, 7.6 * w)], 0, k=3, tall=.9); n = V(-q[1], q[0])
    for t, o in ((.2, 1), (.5, -1), (.78, 1)): c = mix(E, W, t); F.cord([c - n * 7 * w + q * 2 * o, c, c + n * 7 * w - q * 2 * o], 1.5, 1.8)
    c = mix(S, E, .6); m = unit(E - S); F.cord([c + V(-m[1], m[0]) * 6, c + m * 6, E + m * 2], 1.6, 1.8); e = W + q * .6; far = 40; lay(p, F, COAT, [e + n * far, e - n * far, e - q * 90 - n * far, e - q * 90 + n * far])
    if cuff: ell(p, W + q * .4, 2.7, 7 * w, ang(q), COAT[1]); ell(p, W + q * .6, 1.9, 5.6 * w, ang(q), VOID)
    return E, q
def hood(p, c, deg, droop=0.):
    """두건. 안에는 아무것도 없다"""
    f = U(deg); u = V(f[1], -f[0]); Q = lambda x, y: V(*c) + f * x + u * y; F = Flesh(p); F.lump(Q(-1, 0), 11.6, 12.6, deg, 0, 10, k=3); F.tube([Q(2, 9), Q(-6, 11.6), Q(-13, 7 - droop * 4)], [(0, 6), (.5, 6), (1, 2.6)], 0, k=4); F.tube([Q(-6, -8), Q(1, -12), Q(8, -12)], [(0, 6), (1, 5.4)], 0, k=4)
    F.cord([Q(-10, 4), Q(-3, 1), Q(-1, -8)], [(0, .8), (.5, 2.2), (1, .8)], 2.2); F.cord([Q(-8, 10), Q(-2, 7.4), Q(2, 1)], [(0, .8), (.5, 2), (1, .8)], 2.); F.cord([Q(3.4, 12), Q(8.4, 6), Q(9.4, -3), Q(6, -11)], 1.7, 2.6); lay(p, F, COAT)
    ell(p, Q(5.4, -1), 6.2, 10, deg, LINE[2]); ell(p, Q(6, -1.4), 5.4, 9, deg, LINE[1]); ell(p, Q(6.6, -1.8), 4.6, 8, deg, VOID)
    B = Flesh(p); B.tube([Q(2, 10.6), Q(8.6, 9.4), Q(13.4, 6)], [(0, 1.8), (.5, 2.5), (1, 1.5)], 0, k=1); lay(p, B, COAT, line=COAT[0]); return Q
def coatfig(o):
    """한 장면. C 목, H 옷자락의 가운데, head 두건의 기울기, boots [(x, y, 발끝 각도)], pole (쥔 자리, 각도, 위로, 아래로), F/N 소매 끝(숫자면 장대 위의 거리)"""
    g = o.get; W_, H_, OX, OY = 300, 220, 140, 186; p = Paper(W_, H_, OX, OY); N, H = V(*g('C', (3, -77))), V(*g('H', (-1, -24))); ax = unit(H - N); n = V(-ax[1], ax[0]); n = n if n[0] > 0 else -n; hw = g('w', 17.); bend = g('bend', 0.); out = {}
    px, py, pd, up, dn = g('pole', (24, -58, 96, 62, 58)); O = V(px, py); d = U(pd); at = lambda s: O + d * s; hands = {k: at(g(k, 8 if k == 'F' else -10)) if np.ndim(g(k, 0)) == 0 else V(*g(k)) for k in 'NF'}; sn, sf = N + ax * 7 - n * 6, N + ax * 6 + n * 8
    def staff():
        a, b = at(-dn), at(up); rod(p, a, b, 4.2, POLE); t = a - d * 2; F = Flesh(p); F.tube([a + d * 9, a + d * 3, t - d * 5], [(0, 2.9), (.6, 2.6), (1, .6)], 0, k=1); lay(p, F, IRON, line=IRON[0]); p.line(IRON[1], a + d * 9 - V(-d[1], d[0]) * 3, a + d * 9 + V(-d[1], d[0]) * 3, w=2); out['tip'] = t - d * 4
    for b in g('boots', [(-15, 0, 0), (4, 0, 0)])[:1]: boot(p, *b)
    if g('order', 0) == 0: sleeve(p, sf, hands['F'], g('eF', -1), w=.92)
    if g('back', 0): staff()
    for b in g('boots', [(-15, 0, 0), (4, 0, 0)])[1:]: boot(p, *b)
    e = H + ax * 2; mid = mix(N, H, .5) + n * bend; F = Flesh(p); F.tube([N - ax * 1, mix(N, H, .16), mid, H + ax * 6], [(0, 7.4), (.16, 13), (.5, 13), (.84, hw - 1), (1, hw)], 0, k=4, tall=.62)
    ell(p, e - ax * .4, 3.6, hw - .4, ang(ax), LINE[2]); ell(p, e, 2.8, hw - 1.6, ang(ax), VOID); s = g('sway', 0.)
    for i, (a, b, w) in enumerate(((-9, -13, 2.6), (-2, -4, 2.8), (6, 6, 2.6), (11, 14, 2.2))): F.cord([mix(N, H, .42) + n * a * .7, mix(N, H, .72) + n * (a + b) * .5 + n * bend * .5, H + ax * 5 + n * (b + s)], [(0, .6), (.5, w), (1, w + .8)], 2.6)
    F.cord([mix(N, H, .12) + n * 9, mix(N, H, .34) + n * 2, mix(N, H, .5) - n * 7], [(0, .8), (.5, 2.4), (1, .6)], 2.); F.cord([mix(N, H, .3) - n * 11, mix(N, H, .45) - n * 2, mix(N, H, .52) + n * 8], [(0, .8), (.5, 2), (1, .6)], 1.8); far = 60; q = e; lay(p, F, COAT, [q + n * far, q - n * far, q - ax * 120 - n * far, q - ax * 120 + n * far])
    c = lambda t, w: mix(N, H, t) + n * w + n * bend * np.sin(np.pi * t); p.line(COAT[1], c(.08, 8), c(.3, 9.6), c(.6, 9.8), c(.98, 11 + s * .6)); [p.dot(*(c(t, 7.6) - V(1, 1)), COAT[5], 2, 2) for t in (.2, .38, .56, .74)]
    a, b = mix(N, H, .62) - n * 9, mix(N, H, .6) + n * 1; p.line(COAT[1], a, b); p.line(COAT[1], a, a + ax * 8); p.line(COAT[1], b, b + ax * 8)                                                    # 주머니
    k = Flesh(p); k.tube([N - n * 9 + ax * 3, N + ax * 5, N + n * 10 + ax * 2], [(0, 4.4), (.5, 5), (1, 4)], 0, k=2); lay(p, k, COAT); Q = hood(p, N - ax * 11 + n * g('nod', 1.4), g('head', 0), g('droop', 0.)); out['eye'] = Q(8, -2)
    if g('order', 0) == 1: sleeve(p, sf, hands['F'], g('eF', -1), w=.92)
    if not g('back', 0): staff()
    sleeve(p, sn, hands['N'], g('eN', -1)); return p, out
def P(b=None, **k): q = dict(b or {}); q.update(k); return q
def coat_poses():
    I = dict(C=(3, -80), H=(-1, -31), pole=(27, -56, 95, 68, 50)); idle = []
    for i in range(6): t = 2 * np.pi * i / 6; idle.append(P(I, C=(3 + .7 * np.sin(t), -80 + 1.2 * np.cos(t)), H=(-1 - .9 * np.sin(t), -31 + .8 * np.cos(t)), sway=2.2 * np.sin(t + .6), head=2 * np.sin(t)))
    walk = []
    for i in range(6):
        t = 2 * np.pi * i / 6; s, c = np.sin(t), np.cos(t); f1 = (-6 + 13 * c, -max(0, s) * 7, 12 * c if s > 0 else 0); f2 = (-6 - 13 * c, -max(0, -s) * 7, -12 * c if s < 0 else 0); walk.append(P(I, C=(6, -78 - 1.4 * abs(s)), H=(-3, -30 - 1.4 * abs(s)), boots=[f2, f1], sway=-3 * c, pole=(33, -57, 98, 68, 48), head=-4, nod=1.6))
    plant = [P(I, C=(-1, -82), H=(-3, -32), pole=(18, -76, 84, 56, 60), head=6, boots=[(-17, 0, 0), (2, 0, 0)]),                                                                      # 장대를 치켜든다
             P(I, C=(8, -75), H=(-1, -29), pole=(34, -60, 112, 62, 59), head=-10, nod=3, boots=[(-17, 0, -8), (4, 0, 0)], sway=-4),                                                  # 쇠촉이 갑판에 박힌다
             P(I, C=(12, -61), H=(-2, -25), pole=(38, -52, 118, 66, 54), head=-18, nod=4, w=18.5, bend=-4, boots=[(-17, 0, -10), (4, 0, 0)], sway=-6)]                                  # 몸을 낮춰 장대에 무게를 싣는다
    vault = [P(I, C=(20, -80), H=(-22, -50), pole=(42, -62, 150, 74, 48), head=-10, nod=3, boots=[(-46, -26, -40), (-34, -18, -30)], sway=-5, bend=3),
             P(I, C=(26, -74), H=(-26, -58), pole=(52, -62, 186, 96, 52), F=-12, head=-6, nod=3, boots=[(-60, -44, -62), (-50, -34, -55)], sway=-6, bend=3, order=0),
             P(I, C=(28, -64), H=(-22, -44), pole=(54, -50, 193, 96, 52), F=-12, head=-12, nod=3, boots=[(-54, -26, -46), (-42, -16, -36)], sway=-6, bend=3)]
    land = [P(I, C=(16, -56), H=(-6, -20), pole=(48, -34, 198, 92, 52), F=-10, head=-14, nod=4, w=19, bend=-3, boots=[(-22, 0, 0), (4, 0, 0)], sway=6),
            P(I, C=(9, -66), H=(-3, -22), pole=(36, -46, 150, 76, 50), head=-8, nod=3, w=18, boots=[(-18, 0, 0), (4, 0, 0)], sway=3)]
    # 장대는 붙은 채, 옷만 앞으로 넘어가 등을 드러낸다
    stuck = []
    for i in range(4): t = 2 * np.pi * i / 4; stuck.append(P(I, C=(56 + 1.4 * np.sin(t), -44 + 1.6 * np.cos(t)), H=(14 + .8 * np.sin(t), -62), pole=(36, -56, 100, 58, 55), F=(41, -64), N=(33, -44), head=-58 + 5 * np.sin(t), nod=2, boots=[(-12, -20 - 2 * np.sin(t), -58), (2, -16 + 2 * np.sin(t), -50)], bend=6, sway=4 * np.sin(t), back=1, w=17))
    hurt = [P(I, C=(-7, -78), H=(3, -31), pole=(22, -60, 80, 64, 54), head=18, nod=-1, boots=[(-12, 0, 10), (6, 0, 0)], sway=5, bend=-3)]
    fall = [P(I, C=(-3, -54), H=(1, -17), pole=(30, -44, 74, 70, 42), head=-24, nod=2, w=21, bend=5, boots=[(-17, 0, 0), (7, 0, 0)]), P(I, C=(3, -33), H=(2, -11), pole=(34, -26, 40, 70, 34), head=-44, nod=2, w=26, bend=4, boots=[(-26, 0, 0), (16, 0, 0)])]
    return dict(idle=idle, walk=walk, plant=plant, vault=vault, land=land, stuck=stuck, hurt=hurt, fall=fall)
class coat:
    W, H, OX, OY = 300, 220, 140, 186
    anims = staticmethod(coat_poses)
    @staticmethod
    def draw(o):
        p, q = coatfig(o); p.rim(K_); return p.a, {k: (float(v[0]), float(v[1])) for k, v in q.items()}

# ───────── 뱃전 따개비 ─────────
SHELL = ['1a1524', '463c56', '776c84', 'aea3ac', 'ded2c6', 'f8f2de']; MEAT = ['3a0f22', '84263c', 'cf4f4e', 'f59a72']; LEG = ['1f1428', '4e3350', '8a5a6e', 'c79490']
def shellfig(o):
    """껍데기 하나. step 걸음, open 입을 벌린 정도, up 몸이 들린 높이, lean 기울기, fold 다리를 접은 정도, flip 뒤집힘"""
    g = o.get; W_, H_, OX, OY = 72, 60, 36, 48; p = Paper(W_, H_, OX, OY); st, op, up, a, fold = g('step', 0.), g('open', 0.), g('up', 0.), g('lean', 0.), g('fold', 0.); f = U(a); u = V(f[1], -f[0]); c = V(g('x', 0), -8 - up); Q = lambda x, y: c + f * x + u * y; feet = g('feet', None)
    def legs(side, col):
        for i in range(3):
            ph = st + i * 2.1 + (0 if side else np.pi); r = Q((-7, 0, 7)[i] + (1.5 if side else -1), -1 if side else 1.4); sp = (-15, -1.5, 14)[i]; tx = c[0] + sp * (1 - fold * .45) + 2.6 * np.cos(ph); ty = -max(0, np.sin(ph)) * 3.4 - fold * 2 if not g('air') else c[1] + 13 - abs(sp) * .1 + 1.6 * np.sin(ph)
            t = V(tx, min(-.6, ty) if not g('air') else ty); k = V((r[0] + t[0]) / 2 + np.sign(sp + .1) * 4.6, min(r[1], t[1]) - 3.8 + fold * 2); p.line(K_, r, k, t, w=4); p.line(col[2], r, k, w=2); p.line(col[1], k, t, w=2); p.dot(k[0] - .5, k[1] - 1, col[3])
    legs(0, LEG[:3] + [LEG[2]]); F = Flesh(p); F.tube([Q(0, -1), Q(-.6, 6), Q(-1.4, 14.6)], [(0, 13.4), (.32, 11.6), (.72, 7.6), (1, 5.2)], 0, k=2, tall=.9)
    for x0, x1, w in ((-11, -5, 2.4), (-5.4, -3, 2.6), (1.4, 0, 2.8), (8, 2.6, 2.6), (12.4, 4, 2)): F.cord([Q(x0, -2), Q((x0 + x1) / 2 - .4, 6), Q(x1 - 1, 14)], [(0, w), (1, w * .55)], 2.6)
    F.dent(Q(0, 3), 13, .8, a, 1.); F.dent(Q(-1, 9), 9, .7, a, .9); lay(p, F, SHELL, [Q(-22, -3.4), Q(-22, 15.4), Q(20, 15.4), Q(20, -3.4)])
    ell(p, Q(-1.4, 15), 5.6, 2.3, a, SHELL[1]); ell(p, Q(-1.4, 15), 4.2, 1.5, a, MEAT[0])                                                  # 껍데기의 입
    if op > .05:                                                                                                          # 부리와 깃털 같은 손
        for i in range(5): k = (i - 2) / 2; e = Q(-1.4 + k * 7.6 * op, 15 + (12.5 - abs(k) * 3) * op); m = Q(-1.4 + k * 5.4 * op, 15 + 6.6 * op); p.line(K_, Q(-1.4 + k * 2, 14), m, e, w=3); p.line(MEAT[2], Q(-1.4 + k * 2, 14), m); p.line(MEAT[3], m, e)
        for s_ in (-1, 1): p.fill([Q(-1.4 + s_ * 1.2, 14.4), Q(-1.4 + s_ * 5.4, 14.4), Q(-1.4 + s_ * (4.4 + 3 * op), 21), Q(-1.4 + s_ * (2 + 2 * op), 18)], SHELL[4 if s_ > 0 else 3])
    else: p.fill([Q(-5, 14.6), Q(2.4, 14.6), Q(-.4, 18.4), Q(-2.6, 18.4)], SHELL[3]); p.line(SHELL[1], Q(-1.4, 14.6), Q(-1.4, 18.2))
    legs(1, LEG); return p, dict(eye=Q(0, 14))
def shell_poses():
    walk = [dict(step=np.pi * 2 * i / 6, up=.6 * abs(np.sin(np.pi * 2 * i / 6)), lean=2.4 * np.sin(np.pi * 2 * i / 6)) for i in range(6)]
    return dict(walk=walk, idle=[dict(step=.5, up=.4 * (i % 2), lean=0) for i in range(2)], crouch=[dict(step=.5, up=-3, fold=.6, open=.1), dict(step=.5, up=-4, fold=.8, open=.35)], hop=[dict(step=1., up=6, air=1, lean=14, open=.9), dict(step=2.2, up=7, air=1, lean=4, open=1.), dict(step=.5, up=1, lean=-6, open=.6)],
        climb=[dict(step=.6, up=-12, lean=22, fold=.9), dict(step=1.6, up=-7, lean=16, fold=.4), dict(step=2.6, up=-1, lean=8)], hurt=[dict(step=1.4, up=5, air=1, lean=-24, open=.5)], stuck=[dict(step=.5 + .5 * (i % 2), up=-4, fold=-.35, lean=4 * (i % 2) - 2, open=.4 + .4 * (i % 2)) for i in range(4)])
class barnacle:
    W, H, OX, OY = 72, 60, 36, 48
    anims = staticmethod(shell_poses)
    @staticmethod
    def draw(o): p, q = shellfig(o); p.rim(K_); return p.a, {k: (float(v[0]), float(v[1])) for k, v in q.items()}

# ───────── 홋줄뱀 ─────────
RP = ['1a120f', '4a3a2c', '7a6446', 'a88e62', 'd2ba86', 'efe0b0']; MOSS = ['1c2a1e', '3f5636', '6d8250']
def twist(p, pts, w, ramp=RP, step=6.4, line=None, off=0.):
    """세 가닥으로 꼰 굵은 밧줄"""
    C = curve(pts, 90); l = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; T = np.gradient(C, axis=0); T /= np.hypot(*T.T)[:, None] + 1e-9; W_ = np.interp(l / l[-1], *zip(*w)) if np.ndim(w) else np.full(len(l), float(w)); R = W_.max(); sl = p.snap(p.box(C[:, 0].min() - R, C[:, 1].min() - R, C[:, 0].max() + R, C[:, 1].max() + R)); X, Y = p.grid(sl); best = np.full(X.shape, 99., np.float32); u, v, r = np.zeros_like(best), np.zeros_like(best), np.ones_like(best)
    for (cx, cy), q, (tx, ty), h in zip(C, l, T, W_): dx, dy = X - cx, Y - cy; d = np.hypot(dx, dy) / (h / 2); m = d < best; best = np.where(m, d, best); u = np.where(m, q + dx * tx + dy * ty, u); v = np.where(m, (dx * ty - dy * tx) / (h / 2), v); r = np.where(m, h / 2, r)
    s = ((u + v * r * 1.15 + off) / step) % 1; lit = v * .8 + .45 * np.sin((s - .1) * np.pi * 2) ; t = np.where(lit > .72, 4, np.where(lit > .05, 3, np.where(lit > -.62, 2, 1))); t = np.where(s < .16, 1, t); t = np.where((lit > 1.02), 5, t); T_, M = p.down(t, best < 1, 6, sl); p.put(p.calm(T_, M, 1), M, ramp, line or ramp[0]); return M
def snout(p, c, deg, jaw=0., eye=1, k=1.):
    """홋줄 끝의 고리눈이 뱀의 머리가 되었다. 쇠고리를 문 입, 풀어진 올이 이빨처럼 선다"""
    f = U(deg); u = V(f[1], -f[0]); Q = lambda x, y: V(*c) + (f * x + u * y) * k; j = jaw * 15
    J = lambda x, y: Q(-2, -1.6) + (U(deg - j * 1.6) * (x + 2) + V(U(deg - j * 1.6)[1], -U(deg - j * 1.6)[0]) * (y + 1.6)) * k
    twist(p, [J(-4, -2.6), J(4, -4.6), J(11, -4.6), J(15, -2.6)], [(0, 6 * k), (.6, 5.6 * k), (1, 3.4 * k)]); [p.line(RP[5], J(x, -2.6), J(x + .8, .6)) for x in (6, 10, 13.4)] if jaw > .1 else None
    if jaw > .1: p.fill([Q(0, 0), Q(14, 2), J(13, -2.4), J(2, -2)], '2a0f14')
    twist(p, [Q(-7, 1), Q(0, 4.6), Q(8, 4.8), Q(15, 2.4), Q(18, -.4)], [(0, 7.4 * k), (.3, 8.6 * k), (.7, 7.2 * k), (1, 4.6 * k)])
    if jaw > .1: [p.line(RP[5], Q(x, 1.6), Q(x + 1, -2.6)) or p.line(RP[4], Q(x + 1, 1.6), Q(x + 1.4, -1)) for x in (7, 11.4, 15)]
    F = Flesh(p); F.tube([Q(-9, 5.4), Q(-6.4, 1), Q(-8, -4)], [(0, 2.6), (.5, 3), (1, 2.6)], 3, k=1); lay(p, F, IRON, line=IRON[0]); [p.line(RP[3], Q(-6, 6.4 - i * .6), Q(-13 - i * 2, 10.4 - i * 2.6)) or p.line(RP[1], Q(-6, 5.6 - i * .6), Q(-13 - i * 2, 9.4 - i * 2.6)) for i in range(2)]          # 쇠고리와 풀어진 올
    e = Q(5.6, 5.2); p.fill([Q(2.6, 6.4), Q(8.6, 6.6), Q(8, 3.2), Q(3.4, 3.4)], '14090c')
    if eye: p.fill([Q(3.8, 5.8), Q(8, 5.8), Q(7.4, 4), Q(4.6, 4)], 'd8481e' if eye == 1 else '5fc0c8'); p.fill([Q(5, 5.6), Q(7.2, 5.6), Q(6.8, 4.4), Q(5.4, 4.4)], 'ffd070' if eye == 1 else 'd6fff0')
    return e
def bollard(p):
    """쇠 계류 기둥"""
    F = Flesh(p); F.tube([(0, -40), (0, -2)], [(0, 9), (1, 9)], -6, k=1, tall=.9); lay(p, F, IRON[:4] + [IRON[3]], [(-12, -40), (12, -40), (12, 0), (-12, 0)], line=IRON[0]); G = Flesh(p); G.tube([(-12, -42), (12, -42)], [(0, 4), (.5, 4.6), (1, 4)], -4, k=1); lay(p, G, IRON, line=IRON[0]); B = Flesh(p); B.tube([(-12, -2.4), (12, -2.4)], 3, -4, k=1); lay(p, B, IRON[:4] + [IRON[3]], [(-20, -8), (20, -8), (20, 0), (-20, 0)], line=IRON[0])
def coilfig(o):
    """기둥에 감긴 줄. n 감긴 바퀴, tight 조인 정도, head (자리, 각도, 입, 눈), post 기둥을 그릴지"""
    g = o.get; W_, H_, OX, OY = 130, 96, 56, 84; p = Paper(W_, H_, OX, OY); out = {}; n, k, q = g('n', 4), g('tight', 0.), g('q', 0.)
    if g('post', 1): bollard(p)
    w = 14.6 - k * 2.6
    for i in range(n): y = -7.4 - i * (7.2 + k * .5); s = (1, -1)[i % 2] * .8; twist(p, [(-w, y + 1.6 + s), (-w * .5, y + 3.2 + q), (w * .5, y + 3 + q), (w, y - 1.6 + s)], 8.4 - k, off=i * 3.1 + k * 4)
    if g('moss', 1): [p.line(MOSS[c], (x, -9 - r * 7.4), (x + l, -8.2 - r * 7.4)) for x, r, l, c in ((-9, 0, 5, 1), (-2, 1, 6, 2), (6, 2, 4, 1), (-11, 2, 3, 1)) if r < n]
    if g('head', None): c, a, j, e = g('head'); twist(p, [(w * .6, -7.4 - (n - 1) * 7.4), (w + 4, -10 - (n - 1) * 7.4 + g('dip', 6)), c], [(0, 7.4), (1, 7)]); out['eye'] = snout(p, c, a, j, e)
    return p, out
def coil_poses():
    H0 = ((22, -22), -62, 0., 0)
    return dict(idle=[dict(head=((21, -20 + q), -64 + q * 3, 0., 0), q=q * .5) for q in (0, .6, 1, .4)], sleep=[dict(head=((21, -20), -64, 0., 0))], wake=[dict(head=((22, -28), -20, 0., 1), tight=.5), dict(head=((21, -36), 14, .5, 1), tight=1., dip=0)], tense=[dict(head=((17, -40), 24, .7, 1), tight=1., dip=-2), dict(head=((16, -39.4), 26, .6, 1), tight=1., dip=-2, q=.6)], bare=[dict(n=2, tight=.4)], post=[dict(n=0, moss=0)], tight=[dict(n=4, tight=1.), dict(n=4, tight=1., q=.8)], hurt=[dict(head=((16, -36), 60, .8, 1), tight=0., q=1.)], head=[])
class hawser:
    W, H, OX, OY = 130, 96, 56, 84
    @staticmethod
    def anims(): q = coil_poses(); q.pop('head'); return {**q, 'snake': [dict(solo=(0, 0., 1)), dict(solo=(0, .55, 1)), dict(solo=(0, 1., 1)), dict(solo=(0, .3, 2))]}
    @staticmethod
    def draw(o):
        if 'solo' in o: p = Paper(130, 96, 56, 84); a, j, e = o['solo']; twist(p, [(-14, -1), (-6, .6)], [(0, 6.4), (1, 7)]); q = dict(eye=snout(p, (0, 0), a, j, e))
        else: p, q = coilfig(o)
        p.rim(K_); return p.a, {k: (float(v[0]), float(v[1])) for k, v in q.items()}
if __name__ == '__main__':
    import sys; from PIL import Image
    M = globals()[sys.argv[1]]; A = M.anims(); rows = []; Z = int(sys.argv[3]) if len(sys.argv) > 3 else 2; want = sys.argv[4].split(',') if len(sys.argv) > 4 else list(A)
    for k in want:
        fr = [M.draw(o)[0] for o in A[k]]; rows.append(np.concatenate([f for f in fr], 1))
    w = max(r.shape[1] for r in rows); a = np.concatenate([np.pad(r, ((0, 0), (0, w - r.shape[1]), (0, 0))) for r in rows]); ys, xs = np.nonzero(a[..., 3]); im = Image.new('RGBA', a.shape[1::-1], (44, 66, 84, 255)); im.alpha_composite(Image.fromarray(a)); im = im.crop((0, 0, xs.max() + 6, a.shape[0])); im.resize((im.width * Z, im.height * Z), 0).convert('RGB').save(sys.argv[2])
