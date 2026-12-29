"""1스테이지의 몹. 좌표는 발 중앙이 (0, 0), 위가 음수. 모든 장면을 새로 그린다(돌리거나 늘리지 않는다)."""
import numpy as np
from draw import Frame, D
from people import _RUN

A_ = np.array
class Mob:
    @classmethod
    def frame(c): return Frame(c.W, c.H, c.OX, c.OY, 0, 0)
def cloth(f, pts, rad, C, light=(.45, -.9), bend=4, hi=None, sh=-.25, seam=.16):
    """옷 한 벌의 소매나 바지통. C = (빛 받는 면, 그늘, 외곽선). seam = 몸에서 선 없이 이어져 나오는 구간"""
    a = f.layer(); m, u, v, nx, ny = f.tube(pts, rad, bend); s = nx * light[0] + ny * light[1]; f.fill(a, m, C[0]); f.fill(a, m & (s < sh), C[1])
    if hi: f.fill(a, m & (s > .72) & (u > .06) & (u < .5), hi)
    f.put(a, u < seam, tone=C[2])
def shape(f, pts, C, *parts):
    """면 하나와 그 위의 조각들. 조각은 (색, 꼭짓점...) 이고 바탕 밖으로 나가지 않는다"""
    a = f.layer(); m = f.poly(a, pts, C[0])
    for col, *q in parts: b = f.poly(f.layer(), q, col); f.fill(a, b & m, col)
    f.put(a, tone=C[-1])
def grid(f, rows, pal, x, y, ink=None):
    a = f.layer(); x, y = int(round(x)) + f.X, int(round(y)) + f.Y
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch in pal and 0 <= y + j < f.H and 0 <= x + i < f.W: a[y + j, x + i] = (*pal[ch], 255)
    f.put(a, tone=ink)
def reach(a, b, l1, l2, side):
    a, b = A_(a, float), A_(b, float); d = b - a; q = np.hypot(*d) + 1e-6; L = min(q, l1 + l2 - .01); d /= q; h = (l1 * l1 - l2 * l2 + L * L) / (2 * L); return a + d * h + A_([-d[1], d[0]]) * side * np.sqrt(max(0, l1 * l1 - h * h))

# ───────── 승객 ─────────
HEADS = [[  # 0 회사원: 짧은 머리, 고개를 숙였다
'...hhhhh.....', '..hhhhhhhh...', '.hhhhhhhhhh..', '.hhhhHHHHhhh.', 'hhhhhhhHHhhh.', 'hhhhhhhfhhhh.', 'hhhhsfffffff.', 'hhhssffffffff', '.hhsefffeeff.', '.hhsffffffff.', '..hsssfffffFf', '...ssssffff..', '...ssssfff...', '....sss......'],
    [  # 1 단발머리
'....hhhhhh...', '..hhhhhhhhh..', '.hhhhHHHHhhh.', '.hhhHHhhhhhh.', 'hhhhhhhhhhhhh', 'hhhhhhhhffhhh', 'hhhhhhhffffhh', 'hhhhhhsffffff', 'hhhhhhsfeefff', 'hhhhhhsffffff', '.hhhhhhsffff.', '.hhhhhhssff..', '.hhhhhhsss...', '..hhhhhss....'],
    [  # 2 후드를 쓴 학생
'....bbbbbb...', '..bbbbbbbbb..', '.bbbbBBBBbbb.', 'bbbbBBbbbbbbb', 'bbbbbbbbbbbbb', 'bbbbbbbsssshb', 'bbbbbbssfhhh.', 'bbbbbbsfffff.', 'bbbbbbsfeeff.', 'bbbbbbsffffff', '.bbbbbbsfffff', '.bbbbbbbssff.', '..bbbbbbbbb..', '...bbbbbbb...']]
V_ = ((56, 52, 92), (33, 30, 56), (12, 10, 20))
SHADOW = [dict(top=V_, leg=((44, 40, 74), (28, 25, 48), (12, 10, 20)), bag=((74, 66, 120), (44, 40, 74), (12, 10, 20)), shirt=(98, 90, 150), hi=(98, 90, 150), shoe=((30, 27, 50), (12, 10, 20)), hand=((74, 66, 120), (56, 52, 92), (12, 10, 20)),
               head=dict(h=(38, 34, 64), H=(74, 66, 120), f=(28, 25, 46), F=(28, 25, 46), s=(20, 18, 34), e=(226, 214, 255), b=(56, 52, 92), B=(98, 90, 150)))] * 3
class shade(Mob):
    W, H, OX, OY = 124, 118, 60, 108; looks = SHADOW
    @classmethod
    def draw(c, o):
        q = {**dict(kind=0, lean=6, nod=1, tN=-4, kN=4, tF=7, kF=5, sN=-2, eN=8, sF=4, eF=8, up=0, bag=0, br=0, blow=0, sink=0, heat=0), **o}; f = c.frame(); k = q['kind']; L = c.looks[k]; g = np.tan(np.radians(q['lean'])); T_, S_ = 22.6, 21.
        hips = {'N': A_([-2.5, 0.]), 'F': A_([3., 0.])}; pos = {}
        for s in 'NF': kn = hips[s] + D(q['t' + s]) * T_; an = kn + D(q['t' + s] - q['k' + s]) * S_; pos[s] = (kn, an, np.clip((q['t' + s] - q['k' + s]) * .8, -58, 22))
        low = max(p[1][1] + max(0, -np.sin(np.radians(p[2])) * -1) * 0 + 4.4 + max(0, np.sin(np.radians(-p[2])) * 7) for p in pos.values()); hy = -low - q['up'] + q['sink']                                       # sink: 발이 녹아 바닥에 잠긴 깊이
        P = lambda x, y: (x * .88 + max(0, -y - 40) * g, y + hy + 41.5 + (q['br'] if y < -48 else 0))                                        # 숙인 만큼 위가 앞으로
        sh = {'N': A_(P(-6, -65)), 'F': A_(P(6, -65))}
        def leg(s):
            kn, an, t = pos[s]; o_ = A_([0, hy]); C = L['leg'] if s == 'N' else (L['leg'][1], L['leg'][1], L['leg'][2]); t = np.radians(t); ex, ey = A_([np.cos(t), -np.sin(t)]), A_([np.sin(t), np.cos(t)]); an = an + o_; w = lambda x, y: tuple(an + ex * x + ey * y)
            shape(f, [w(-3.4, -2), w(3, -2), w(5.5, .6), w(9.4, 2.2), w(9.4, 4.2), w(-3.6, 4.2)], (L['shoe'][0], L['shoe'][1])); cloth(f, [hips[s] + o_ + (0, -2), kn + o_, an + (0, -.5)], [(0, 5.2), (.5, 4.1), (1, 3.4)], C)
        def arm(s):
            a, e = q['s' + s], q['e' + s]; el = sh[s] + D(a) * 14.6; wr = el + D(a + e) * 13.4; C = L['top'] if s == 'N' else (L['top'][1], L['top'][1], L['top'][2]); cloth(f, [wr, wr + D(a + e) * 3.4], [(0, 2.5), (1, 2.5)], L['hand'] if s == 'N' else (L['hand'][1], L['hand'][1], L['hand'][2])); cloth(f, [sh[s], el, wr], [(0, 4.1), (.5, 4.), (1, 3.4)], C, hi=L['hi'] if s == 'N' else None); return wr + D(a + e) * 5
        hF = arm('F'); leg('F'); leg('N'); T, hi = L['top'], L['hi']
        if k == 2: x, y = P(-10, -60); shape(f, [P(-7, -67), P(-17, -65), P(-20 - q['bag'] * .1, -56), P(-19 - q['bag'] * .15, -42), P(-7, -40)], L['bag'], (L['bag'][1], P(-30, -52), P(0, -50), P(0, -30), P(-30, -30)), (L['bag'][1], P(-12, -70), P(-7, -70), P(-7, -30), P(-10, -30)))     # 책가방
        hem = (-21 if k == 1 else -37); b = q['blow']
        shape(f, [P(-8, -69), P(3, -70), P(8.5, -66), P(9.6, -54), P(8.8, -44), P(10 - b * .1 + (k == 1) * 2, hem), P(-10 - b * .4 - (k == 1) * 3, hem + (k == 1) * 1), P(-9.6, -46), P(-11, -62)], T,
              (T[1], P(-14, -72), P(-7, -70), P(-5.6, -50), P(-7 - b * .2, hem + 3), P(-22, hem + 3)), (T[1], P(3, -44), P(5, -44), P(4 - b * .1, hem + 3), P(1 - b * .1, hem + 3)), *([(L['shirt'], P(3.5, -72), P(8, -70), P(5.8, -57))] if k == 0 else []), *([(hi, P(5.2, -67), P(7.2, -67), P(7, -54), P(5.4, -52))] if k == 0 else []), *([(L['shirt'], P(5, -72), P(9, -68), P(7, -62))] if k == 1 else []), *([(hi, P(6, -66), P(7.4, -66), P(7, -44), P(6, -44))] if k == 2 else []))
        hx, hy_ = P(-5 + q['nod'], -83 + q['nod'] * .8); grid(f, HEADS[k], L['head'], hx, hy_, T[2]); hN = arm('N')
        if k == 0: x, y = hN; b = q['bag']; shape(f, [(x - 9 + b * .2, y + 2), (x + 9 + b * .2, y + 2), (x + 10 + b * .3, y + 15), (x - 10 + b * .3, y + 15)], L['bag'], (L['bag'][1], (x - 12, y + 10), (x + 14, y + 10), (x + 14, y + 20), (x - 12, y + 20)), (hi, (x - 1 + b * .2, y + 6), (x + 2 + b * .2, y + 6), (x + 2 + b * .2, y + 9), (x - 1 + b * .2, y + 9)))                # 서류 가방
        if k == 1: a, x = P(-5, -68), A_(P(3, -45)); w = q['bag'] * .25; f.over(_strap(f, a, x + (w, 0), L['bag'][1])); shape(f, [tuple(x + (-7 + w, 0)), tuple(x + (7 + w, 0)), tuple(x + (8 + w, 12)), tuple(x + (-8 + w, 12))], L['bag'], (L['bag'][1], tuple(x + (-12 + w, 0)), tuple(x + (12 + w, 0)), tuple(x + (2 + w, 6)), tuple(x + (-2 + w, 6))))
        f.rim(T[2])
        if q['sink']: f.a[f.Y:] = 0; f.a = np.roll(f.a, -int(round((pos['N'][1][0] + pos['F'][1][0]) / 2)), 1)          # 붙은 두 발은 장면이 바뀌어도 그 자리다
        if q['heat']:                                                                                      # 달아오른 정강이: 아래로 갈수록 밝고, 녹은 살이 골골이 흘러내린다
            for x in range(f.W):
                j = int(round(1.6 * np.sin(x * 1.9) + 1.3 * np.sin(x * .83 + 1)))
                for y0, y1, c, d in ((17, 13, (74, 36, 66), (52, 24, 50)), (13, 9, (138, 52, 52), (100, 36, 48)), (9, 5, (206, 98, 42), (160, 66, 42)), (5, 0, (245, 168, 62), (214, 122, 46))):
                    for y in range(f.Y - y0 - j, f.Y - (y1 + j if y1 else 0)):
                        if f.a[y, x, 3] and f.a[y, x, :3].sum() > 60: f.a[y, x, :3] = c if f.a[y, x, 2] > 60 else d
        return f.a, {}
    @classmethod
    def anims(c):
        A = {}
        for k in range(3):
            for h in 'c', 'h': A[f'weld{k}{h}'] = [dict(kind=k, sink=11, heat=int(h == 'h'), **p) for p in _STUCK]                                    # 두 발이 바닥에 녹아 붙었다. 앞으로 뽑아 보고, 뒤로 뽑아 본다
            A[f'stand{k}'] = [dict(kind=k, br=int(i > 1), nod=[2, 2, 3, 3][i]) for i in range(4)]
            A[f'run{k}'] = [dict(kind=k, lean=22, nod=3, up=f['up'], blow=[10, 16, 20, 16][i % 4], bag=[-10, -16, -6, 8][i % 4], **{x: f[x] for x in ('tN', 'kN', 'tF', 'kF')}, sN=[-46, -20, 24, 46][i % 4] if i < 4 else [42, 20, -16, -44][i % 4], eN=46, sF=[44, 20, -16, -44][i % 4] if i < 4 else [-46, -20, 24, 46][i % 4], eF=50) for i, f in enumerate(_gait(_RUN))]
        return A

_STUCK = [dict(lean=17, nod=4, br=2, tN=22, kN=36, tF=34, kF=36, sN=30, eN=26, sF=44, eF=30, bag=-6, blow=4), dict(lean=8, nod=3, br=1, tN=12, kN=26, tF=24, kF=26, sN=-34, eN=34, sF=24, eF=40, bag=8, blow=0),
          dict(lean=-9, nod=-1, tN=-4, kN=14, tF=8, kF=12, sN=-58, eN=30, sF=58, eF=52, bag=12, blow=-4), dict(lean=2, nod=1, br=1, tN=4, kN=20, tF=16, kF=20, sN=-18, eN=44, sF=66, eF=40, bag=2, blow=2)]

def _strap(f, a, b, c): q = f.layer(); f.poly(q, [tuple(A_(a) + (-1, 0)), tuple(A_(a) + (1.4, 0)), tuple(A_(b) + (1.4, 1)), tuple(A_(b) + (-1, 1))], c); return q
def _gait(G):
    return [dict(tN=a[0], kN=a[1], tF=a[2], kF=a[3], up=a[4]) if i < 4 else dict(tF=a[0], kF=a[1], tN=a[2], kN=a[3], up=a[4]) for i in range(8) for a in (G[i % 4],)]

# ───────── 개찰원 ─────────
GK, GT, GN, GG, Gg = (18, 21, 29), (62, 84, 74), (38, 52, 52), (169, 134, 68), (110, 87, 46)
RED, RED2, CR, CR2 = (196, 67, 47), (125, 42, 34), (236, 226, 196), (164, 152, 122)
CAP = ['....nnnnnnnnnnn....', '..nnnnnnnnnnnnnnn..', '.nnnnnnnnnnnnnnnnkk', '.nnnnnnnnnnkGGkkkkk', '..kkkkkkkkkkGGkkkk.', '..kkkkkkkkkkkkkkk..', '..kggGGGGGGGGGGGk..', '..kkkkkkkkkkkkkkk..', '...kkkkkkkkkkkkkkkkkk', '...kiikkkkkkkkkkkkkkkk', '...kiiiikkkkkkkkkk.', '...kiiiiIIIIIIIIk..', '...kiiiIIkkkkkkIk..', '...kiiiIIIIIIIIIk..', '...kiiiIIkkkkkkIk..', '....kiiIIIIIIIIIk..', '....kkiiIIIIIIIk...', '.....kkkiiIIIkk....', '.......kkkkkk......']          # 얼굴 대신 표 투입구가 뚫린 철판
class gateman(Mob):
    W, H, OX, OY = 260, 196, 104, 182; POLE = 104
    @classmethod
    def draw(c, o):
        q = {**dict(lean=4, nod=0, dy=0, br=0, feet=((12, 0, 0), (-9, 0, 0)), pole=(20, -44, 0), grip=(-10, 10), front=1, sway=0), **o}; f = c.frame(); g = np.tan(np.radians(q['lean'])); hip = -50 + q['dy']; P = lambda x, y: (x * .9 + max(0, -y - 44) * g, y - (6 if y < -27 else 0) + q['dy'] + (q['br'] if y < -52 else 0)); C = (GT, GN, GK); far = (GN, GN, GK)
        px, py, ang = q['pole']; d = A_([np.sin(np.radians(ang)), -np.cos(np.radians(ang))]); n = A_([-d[1], d[0]]); o_ = A_([px, py], float); hands = [o_ + d * v for v in q['grip']]; sh = [A_(P(-9, -73)), A_(P(9, -73))]
        def leg(ft, hx, C):
            x, lift, deg = ft; t = np.radians(deg); ex, ey = A_([np.cos(t), -np.sin(t)]), A_([np.sin(t), np.cos(t)]); an = A_([x, -lift - max(np.cos(t) * b - np.sin(t) * a for a, b in ((-6, 6), (12, 6), (12, 2)))]); w = lambda a, b: tuple(an + ex * a + ey * b); h = A_([hx, hip], float); kn = reach(h, an, 22.6, 22, -1)
            cloth(f, [h, kn, an], [(0, 6.8), (.5, 5.6), (1, 4.8)], C, sh=.0); shape(f, [w(-6, -8), w(5.4, -8), w(6.4, -1), w(12, 2), w(12.4, 6), w(-6.4, 6)], ((38, 42, 48), GK), ((92, 98, 100), w(6, 0), w(13, 1), w(13, 4), w(7, 3.4)), (GG, w(-1, -6), w(6, -6), w(6, -4), w(-1, -4)))
        def arm(i, C, side):
            el = reach(sh[i], hands[i], 18, 18, side); cloth(f, [sh[i], el, hands[i]], [(0, 6.6), (.5, 6.), (1, 4.8)], C); u = hands[i] - el; u /= np.hypot(*u) + 1e-6; m = A_([-u[1], u[0]]); w = lambda a, b: tuple(hands[i] + u * a + m * b); shape(f, [w(-5, -6), w(-1.4, -6), w(-1.4, 6), w(-5, 6)], (GG, GK), (Gg, w(-6, -7), w(-3.4, -7), w(-3.4, 7), w(-6, 7)))
        def pole():
            m = c.POLE / 2; w = lambda a, b: tuple(o_ + d * a + n * b); parts = [(RED if i % 2 else CR, w(-m + i * 13, -4), w(-m + i * 13 + 13, -4), w(-m + i * 13 + 13, 4), w(-m + i * 13, 4)) for i in range(8)] + [((RED2 if i % 2 else CR2), w(-m + i * 13, 1), w(-m + i * 13 + 13, 1), w(-m + i * 13 + 13, 4), w(-m + i * 13, 4)) for i in range(8)]
            shape(f, [w(-m, -2.8), w(m, -2.8), w(m, 2.8), w(-m, 2.8)], (CR, GK), *parts); shape(f, [w(m - 2, -4.4), w(m + 4, -4.4), w(m + 4, 4.4), w(m - 2, 4.4)], ((110, 118, 120), GK), ((62, 68, 74), w(m - 3, 1), w(m + 6, 1), w(m + 6, 6), w(m - 3, 6))); shape(f, [w(-m - 5, -4), w(-m + 2, -4), w(-m + 2, 4), w(-m - 5, 4)], ((62, 68, 74), GK))
        def fist(i): u = A_([d[0], d[1]]); w = lambda a, b: tuple(hands[i] + u * a + n * b); shape(f, [w(-4.6, -4.8), w(4.6, -4.8), w(4.6, 4.8), w(-4.6, 4.8)], ((44, 48, 56), GK), ((92, 98, 100), w(-3, -5), w(-1, -5), w(-1, 0), w(-3, 0)), ((92, 98, 100), w(1.4, -5), w(3.4, -5), w(3.4, 0), w(1.4, 0)))
        if not q['front']: pole()
        arm(1, far, 1); leg(q['feet'][0], 6, far); leg(q['feet'][1], -6, C); s = q['sway']
        shape(f, [P(-12, -80), P(9, -81), P(15, -75), P(14, -58), P(12, -46), P(15 - s * .3, -30), P(4, -29), P(2, -34), P(-1, -28), P(-17 - s, -29), P(-13, -46), P(-15, -60), P(-17, -74)], C, (GN, P(-20, -84), P(-9, -82), P(-7, -56), P(-8 - s * .5, -26), P(-30, -26)), (GN, P(1, -60), P(4, -60), P(4, -26), P(1, -26)), ((26, 32, 38), P(-20, -50), P(20, -50), P(20, -45), P(-20, -45)), (GG, P(4, -51), P(9, -51), P(9, -44), P(4, -44)), (GG, P(-2, -82), P(2, -82), P(8, -70), P(6, -70)), ((26, 32, 38), P(1, -73), P(13, -73), P(13, -60), P(1, -60)), (GG, P(-6, -72), P(-4, -72), P(-4, -70), P(-6, -70)), (GG, P(-6, -64), P(-4, -64), P(-4, -62), P(-6, -62)), (GG, P(-6, -56), P(-4, -56), P(-4, -54), P(-6, -54)))
        for x0, x1 in ((-19, -7), (6, 16)): shape(f, [P(x0, -78), P((x0 + x1) / 2, -81), P(x1, -79), P(x1, -75), P(x0, -74)], (GG, GK), (Gg, P(x0 - 1, -77), P(x1 + 1, -77), P(x1 + 1, -70), P(x0 - 1, -70)))
        hx, hy = P(-7 + q['nod'], -98); grid(f, CAP, dict(n=(38, 52, 52), k=GK, G=GG, g=Gg, i=(74, 82, 86), I=(118, 128, 128)), hx, hy)
        if q['front']: pole()
        fist(1); arm(0, C, 1); fist(0); f.rim(GK); r = lambda p: [round(float(p[0]), 1), round(float(p[1]), 1)]; return f.a, dict(lamp=r(P(7, -66.5)), tip=r(o_ + d * (c.POLE / 2)))
    @staticmethod
    def anims():
        A = {}; A['idle'] = [dict(br=int(i in (1, 2)), pole=(22, -57, 0)) for i in range(4)]
        W_ = [(17, 0, 12), (9, 0, 0), (0, 0, 0), (-9, 0, 0), (-17, 0, -20), (-14, 7, -36), (-2, 8, -16), (10, 4, 6)]; A['walk'] = [dict(lean=7, dy=1 + (i % 4 == 0), feet=((4 + W_[i][0], *W_[i][1:]), (-1 + W_[(i + 4) % 8][0], *W_[(i + 4) % 8][1:])), pole=(27, -60 - (i % 4 in (1, 2)), 4), sway=[3, 5, 3, 1][i % 4]) for i in range(8)]
        gd = dict(lean=11, dy=5, nod=1, feet=((24, 0, 0), (-15, 0, 0)), pole=(33, -57, 6), grip=(-8, 14)); A['guard'] = [dict(gd, lean=7, dy=3, pole=(28, -57, 3), feet=((18, 0, 0), (-13, 0, 0))), gd, dict(gd, br=1)]
        w = dict(lean=-10, dy=3, feet=((18, 0, 0), (-16, 0, 0)), pole=(-20, -118, -52), grip=(-22, -2), front=0, nod=-1, sway=-3); A['wind'] = [dict(w, lean=-3, dy=2, pole=(2, -99, -24), grip=(-24, -4)), w, dict(w, lean=-13, pole=(-24, -117, -58))]
        h = dict(lean=26, dy=12, nod=2, feet=((38, 0, 0), (-22, 0, -14)), pole=(78, -36, 104), grip=(-42, -22), sway=6); A['swing'] = [dict(h, lean=16, dy=8, feet=((32, 0, 0), (-19, 0, 0)), pole=(56, -96, 48), grip=(-42, -22)), h]
        k = dict(h, pole=(80, -28, 113), lean=28, dy=13, sway=2); A['stuck'] = [k, dict(k, lean=20, dy=10, pole=(78, -29, 112), nod=0), dict(k, lean=16, dy=9, pole=(76, -30, 111), nod=0)]
        A['hurt'] = [dict(lean=-17, dy=4, feet=((14, 0, 0), (-18, 0, 0)), pole=(22, -72, 28), grip=(-12, 12), nod=-3, sway=-4)]
        # 차단봉 밑동이 바닥에 용접된 동안. 봉은 한 도트도 움직이지 않고, 두 손으로 붙잡은 몸만 뒤로 젖혀 당기고 앞으로 숙여 뽑으려 든다
        b = dict(pole=(21, -57, 0)); A['weld'] = [dict(b, lean=-6, dy=5, grip=(-10, 6), feet=((17, 0, 0), (-17, 0, 0)), nod=-1, sway=-2), dict(b, lean=-9, dy=7, grip=(-9, 7), feet=((17, 0, 12), (-19, 0, 0)), nod=-2, sway=-4), dict(b, lean=1, dy=12, grip=(4, 20), feet=((13, 0, 0), (-18, 0, -8)), nod=-2, sway=2), dict(b, lean=-1, dy=10, grip=(4, 20), feet=((13, 0, 0), (-18, 0, -8)), nod=-2, sway=1)]; return A

# ───────── 신호수 ─────────
# 머리 대신 선로 신호등이 달렸다. 해진 비옷, 사슬에 매단 손등, 말아 쥔 붉은 깃발
import folk
RC = ((214, 170, 90), (168, 122, 66), (112, 76, 54), (34, 20, 30)); RP = ((66, 66, 84), (46, 46, 64), (30, 28, 44), (18, 14, 26)); RB = ((74, 80, 88), (48, 52, 62), (30, 32, 42)); RG = ((96, 90, 88), (66, 60, 64), (42, 36, 44), (20, 14, 24)); BAND = ((206, 206, 178), (146, 146, 134))
SIG = ['....kkkkkkkk.....', '..kkKKKKKKKKkk...', '.kKhhKKKKKKKKkk..', '.kKhKvvvvvvvvvvv.', '.kKhKvRRRRRRvvvv.', '.kKKvRRWWRRRRvv..', '.kKKvRWWRRRRRv...', '.kKKvRRRRRRRRv...', '.kKKvRRRRRRrrv...', '.kKKkvRRRRrrv....', '.kKKKkvvvvvvkk...', '.kyKKKKKKKKKKk...',
       '.kKyKvvvvvvvvvvv.', '.kKKKvGGGGGGvvvv.', '.kKKvGGwwGGGGvv..', '.kKKvGwwGGGGGv...', '.kKKvGGGGGGGGv...', '.kKKvGGGGGGggv...', '.kKKkvGGGGggv....', '.kKKKkvvvvvvkk...', '.kkKKKKKKKKKKk...', '..kkkKKKKKKkk....', '....kkkKKkkk.....', '......kKKk.......', '......kKKk.......', '......kKKk.......']
LENS = {0: dict(R=(92, 38, 42), W=(140, 70, 66), r=(60, 26, 36), G=(34, 74, 64), w=(70, 124, 104), g=(24, 48, 46)), 1: dict(R=(92, 38, 42), W=(140, 70, 66), r=(60, 26, 36), G=(64, 214, 148), w=(222, 255, 232), g=(34, 142, 104)), 2: dict(R=(255, 92, 58), W=(255, 232, 196), r=(204, 48, 40), G=(34, 74, 64), w=(70, 124, 104), g=(24, 48, 46))}
def gum(f, w, far):
    """고무장화"""
    k = (lambda c: tuple(int(x * .72) for x in c)) if far else (lambda c: c); folk.shape(f, w((-4.4, -10), (3.4, -10), (3.8, -1), (8, 1), (9.4, 3), (9.4, 5), (-4.6, 5)), (k(RB[1]), INK_), (k(RB[2]), *w((-6, -11), (-1.8, -11), (-1.8, 5), (-6, 5))), (k(RB[0]), *w((1.4, -9), (2.8, -9), (3, -2), (1.8, -2))), (k(RB[0]), *w((4, .4), (8, 1.4), (8.8, 2.4), (4, 2))), (INK_, *w((-6, 3.8), (12, 3.8), (12, 6), (-6, 6))))
gum.tuck = 1; INK_ = folk.INK
class signal(folk.Folk):
    W, H, OX, OY = 230, 170, 104, 152; THIN = .84; L1, L2, HIP = 23., 22., -50.; CUFF = 2.; RISE = -7.
    @classmethod
    def draw(c, o):
        q, f, P0 = c.setup({**dict(lean=9, aN=(-8, 26), aF=(16, 34), ln=0, ch=5, lens=1, flag=-8, F=(8, 0, 0), N=(-7, 0, 0), blow=0, tilt=0), **o}); P = lambda x, y: (P0(x, y)[0], P0(x, y)[1] + c.RISE); s = q['sway']; b = q['blow']; V = folk.V; w_ = lambda o_, d: (lambda n: lambda *Q: [tuple(o_ + d * a + n * e) for a, e in Q])(V(-d[1], d[0]))
        def flag(h):                                                          # 말아 쥔 깃발
            d = -D(q['flag']); w = w_(h, d); folk.shape(f, w((-9, -.9), (26, -.9), (26, .9), (-9, .9)), ((118, 92, 74), INK_), ((78, 58, 56), *w((-9, .1), (26, .1), (26, 1), (-9, 1)))); folk.shape(f, w((9, -2.2), (16, -3.4), (25, -2.2), (25, 2.4), (15, 3.6), (9, 2)), ((178, 56, 50), INK_), ((226, 96, 70), *w((9, -4), (25, -3), (25, -1), (9, -1.6))), ((112, 34, 46), *w((9, 1), (25, 1), (25, 4), (9, 4))), ((112, 34, 46), *w((13, -4), (14.4, -4), (17.4, 4), (16, 4))))
        fw, fd = V(*P(12, -59)) + 0, None
        a = q['aF']; el = V(*P(11.6, -58.6)) + D(a[0]) * 15; flag(el + D(sum(a)) * 17); c.arm(f, P(11.6, -58.6), a, RC, folk.hand(RG, 'rest', .95), rad=(4.8, 5.4, 4.8), l=(15, 13.4), far=True, cuff=(RC[0], RC[2]), cl=1.6)
        c.legs(f, q, RP, gum, x=4.6, rad=(5.6, 5., 4.4), cut=5)
        # 비옷: 자락 끝이 해졌다
        hem = [P(14.6 + b * .3 + s * .4, -17.6), P(11 + b * .2 + s * .3, -15), P(8.4 + s * .3, -18), P(5 + s * .2, -14.6), P(1.4, -17.4), P(-3 - s * .4 - b * .5, -14.4), P(-6.6 - s * .7 - b * .7, -18), P(-10.6 - s - b, -15.4), P(-14.6 - s * 1.2 - b * 1.2, -18.4)]
        folk.shape(f, [P(-12.4, -58), P(-9, -61.6), P(-4, -63.4), P(7, -63.4), P(11, -61.6), P(13, -57.6), P(12.2, -48), P(11.6, -41), *hem, P(-11.8, -41), P(-12.4, -48)], (RC[1], RC[3]),
              (RC[2], P(-20, -66), P(-9, -66), P(-8, -44), P(-10.6 - s - b, -12), P(-28, -12)), (RC[2], P(10, -64), P(18, -64), P(18, -40), P(20 + b, -12), P(11.4 + b * .2, -12), P(9.8, -40)), (RC[2], P(-3, -41), P(-1.2, -41), P(-3 - s * .5 - b * .5, -12), P(-6 - s * .5 - b * .5, -12)), (RC[0], P(5.6, -60), P(9.4, -60), P(9.6, -43), P(6, -43)), (RC[0], P(5.4, -39), P(8, -39), P(9.4 + b * .2, -17), P(6.4 + b * .2, -17)),
              (BAND[1], P(-22, -51), P(22, -51), P(22, -47.4), P(-22, -47.4)), (BAND[0], P(-7.6, -51), P(9.6, -51), P(9.6, -47.4), P(-7.6, -47.4)), (BAND[1], P(-26, -28.4), P(22, -28.4), P(22, -25), P(-26, -25)), (BAND[0], P(-8.4, -28.4), P(10.4, -28.4), P(10.4, -25), P(-8.4, -25)), (RC[3], P(3.6, -60), P(4.6, -60), P(5 + b * .2, -12), P(4 + b * .2, -12)), ((44, 34, 44), P(-20, -42.4), P(20, -42.4), P(20, -39.4), P(-20, -39.4)), ((186, 150, 80), P(2.4, -42.8), P(6.2, -42.8), P(6.2, -39), P(2.4, -39)), (RC[2], P(-7.6, -37), P(-1, -37), P(-1.4, -35.8), P(-7.8, -35.8)))
        # 젖혀진 비옷 모자와 신호등 머리
        folk.shape(f, [P(-9.6, -61), P(-8, -66), P(-3, -67.6), P(4, -66.6), P(9, -65), P(9.4, -60.6), P(4, -57.6), P(-4, -58.4)], (RC[1], RC[3]), (RC[2], P(-12, -62.6), P(0, -61), P(10, -62.6), P(10, -56), P(-12, -56)), (RC[0], P(-6, -66.6), P(-2, -68), P(-1, -65.6), P(-6, -64.4)), ((40, 30, 42), P(-3, -66), P(5, -66.4), P(6, -63.6), P(1, -62.6), P(-3, -63.4)))
        hx, hy = V(*P(0, -62)) + (-7 + q['head'][0], -29 + q['head'][1]); t = q['tilt']; rows = SIG; pal = dict(k=(24, 24, 34), K=(56, 60, 74), h=(104, 112, 126), v=(14, 12, 22), y=(178, 142, 62), **LENS[q['lens']])
        a_ = f.layer(); x0, y0 = int(round(hx)), int(round(hy))
        for j, r in enumerate(rows):
            sh = int(round((len(rows) - j) / len(rows) * t))
            for i, ch in enumerate(r):
                if ch in pal: a_[y0 + j + f.Y, x0 + i + sh + f.X] = (*pal[ch], 255)
        f.put(a_, f.gy > y0 + len(rows) - 3); lens = (x0 + 8.5 + t * .8, y0 + (6 if q['lens'] == 2 else 15.5))
        a = q['aN']; el = V(*P(-11.4, -58)) + D(a[0]) * 15; h = el + D(sum(a)) * 17; d = D(q['ln']); L = q['ch']                                        # 손등
        if 'pin' in q: d = V(*q['pin']) - h; L = np.hypot(*d); d = d / L; L -= 15.6                     # 바닥에 붙은 손등: 사슬이 그 자리까지 팽팽하다
        w = w_(h, d)
        for k in range(int(L // 2.6)): folk.shape(f, w((k * 2.6 + 1, -1), (k * 2.6 + 2.6, -1), (k * 2.6 + 2.6, 1), (k * 2.6 + 1, 1)), ((150, 156, 160) if k % 2 else (98, 104, 112), INK_))
        folk.shape(f, w((L, -2.4), (L + 2, -4.4), (L + 4, -5.4), (L + 4, 5.4), (L + 2, 4.4), (L, 2.4)), ((74, 80, 92), INK_), ((116, 124, 136), *w((L, -4), (L + 4, -6), (L + 4, -2), (L, -1)))); folk.shape(f, w((L + 4, -4.6), (L + 13, -4.6), (L + 13, 4.6), (L + 4, 4.6)), ((255, 120, 62), INK_), ((255, 214, 138), *w((L + 6, -2.4), (L + 12, -2.4), (L + 12, 2), (L + 6, 2))), ((255, 250, 226), *w((L + 8, -1.2), (L + 11.4, -1.2), (L + 11.4, 1), (L + 8, 1))), ((74, 80, 92), *w((L + 4, 2.6), (L + 13, 2.6), (L + 13, 3.6), (L + 4, 3.6)))); folk.shape(f, w((L + 13, -5.4), (L + 15.6, -5.4), (L + 15.6, 5.4), (L + 13, 5.4)), ((74, 80, 92), INK_), ((44, 48, 60), *w((L + 13, 1), (L + 16, 1), (L + 16, 6), (L + 13, 6))))
        c.arm(f, P(-11.4, -58), a, RC, folk.hand(RG, 'rest', .95), rad=(4.9, 5.6, 5.), l=(15, 13.4), cuff=(RC[0], RC[2]), cl=1.6)
        f.rim(INK_); r = lambda p: [round(float(p[0]), 1), round(float(p[1]), 1)]; return f.a, dict(lamp=r(lens), lan=r(h + d * (L + 8.5)))
    @staticmethod
    def anims():
        A = {}; A['idle'] = [dict(br=int(i in (2, 3, 4)), ln=[-5, -2, 3, 5, 2, -3][i], tilt=[0, 0, 0, 1, 1, 0][i], sway=[0, .5, 1, 1, .5, 0][i]) for i in range(6)]
        A['walk'] = [dict(p, lean=12, aN=(-14 + p['aN'][0] * .3, 34), aF=(20 + p['aF'][0] * .3, 34), ln=[-10, -4, 6, 12, 8, 2, -6, -12][i], tilt=[1, 1, 0, 0, 1, 1, 0, 0][i], blow=[1, 2, 2, 1][i % 4]) for i, p in enumerate(folk.walk(step=6.4))]
        # 물러서며 뛴다
        A['back'] = [dict(lean=22, hip=-44, F=(11, 0, 0), N=(-10, 0, -20), aN=(-30, 40), aF=(40, 40), ln=20, blow=-2, tilt=2), dict(lean=2, dy=-9, F=(16, 6, 24), N=(-2, 13, -30), aN=(24, 50), aF=(52, 30), ln=46, blow=-5, tilt=2)]
        # 던지기: 머리의 붉은 등이 켜지고 손등을 뒤로 크게 돌려 → 앞으로 뿌린다
        w = dict(lens=2, flag=-80, aF=(62, 20)); A['wind'] = [dict(w, lean=2, aN=(-62, -10), ln=-40, ch=6, tilt=0, F=(10, 0, 0), N=(-9, 0, 0)), dict(w, lean=-8, aN=(-138, -20), ln=-150, ch=8, tilt=-1, F=(13, 0, 8), N=(-11, 0, 0), blow=2), dict(w, lean=-10, aN=(-146, -24), ln=-164, ch=8, tilt=-2, F=(13, 0, 10), N=(-11, 0, 0), blow=3)]
        A['throw'] = [dict(lens=2, lean=16, tilt=2, aN=(96, 6), ln=112, ch=9, F=(16, 0, 0), N=(-14, 0, -14), aF=(-20, 40), flag=-40, blow=5), dict(lens=2, lean=22, tilt=2, aN=(48, 10), ln=64, ch=7, F=(17, 0, 0), N=(-15, 0, -20), aF=(-26, 40), flag=-50, blow=4), dict(lens=0, lean=18, tilt=2, aN=(20, 20), ln=10, ch=5, F=(16, 0, 0), N=(-14, 0, -16), aF=(-14, 40), flag=-30, blow=2)]
        # 휘두르기: 사슬을 길게 풀어 앞을 쓸어 버린다
        A['load'] = [dict(lens=2, lean=16, aN=(-44, -14), ln=-70, ch=10, aF=(34, 50), F=(12, 0, 0), N=(-11, 0, 0), tilt=1), dict(lens=2, lean=20, hip=-46, aN=(-68, -22), ln=-104, ch=13, aF=(44, 50), F=(14, 0, 0), N=(-13, 0, -8), tilt=1, blow=2)]
        A['sweep'] = [dict(lens=2, lean=20, aN=(44, 14), ln=70, ch=24, F=(19, 0, 0), N=(-16, 0, -20), aF=(-30, 40), flag=-50, blow=6, tilt=2), dict(lens=2, lean=18, aN=(86, 20), ln=122, ch=24, F=(19, 0, 0), N=(-16, 0, -20), aF=(-30, 40), flag=-50, blow=5, tilt=2), dict(lens=0, lean=16, aN=(30, 24), ln=22, ch=10, F=(18, 0, 0), N=(-15, 0, -16), aF=(-16, 40), flag=-30, blow=2, tilt=2)]
        A['hurt'] = [dict(lens=0, lean=-16, tilt=-4, aN=(36, 40), aF=(52, 40), ln=50, F=(14, 0, 10), N=(-14, 0, 0), blow=-4, head=(-1, 1))]
        b = dict(lens=0, pin=(38, -3)); A['weld'] = [dict(b, lean=-10, aN=(52, 16), aF=(-46, 24), flag=-66, F=(15, 0, 8), N=(-13, 0, 0), blow=-2, tilt=-2), dict(b, lean=-15, hip=-47, aN=(56, 14), aF=(-56, 22), flag=-60, F=(17, 0, 12), N=(-15, 0, 0), blow=-3, tilt=-3), dict(b, lean=16, hip=-47, aN=(40, 10), aF=(-60, 30), flag=-70, F=(12, 0, 0), N=(-16, 0, -14), blow=3, tilt=2)]; return A
