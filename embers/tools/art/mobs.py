"""1스테이지의 몹과 승객. 좌표는 발 중앙이 (0, 0), 위가 음수. 모든 장면을 새로 그린다(돌리거나 늘리지 않는다)."""
import numpy as np
from draw import Frame, D
from people import mix, TAU, sn, _RUN, _WALK

A_ = np.array
class Mob:
    @classmethod
    def frame(c): return Frame(c.W, c.H, c.OX, c.OY, 0, 0)
def cloth(f, pts, rad, C, light=(.45, -.9), bend=4, hi=None, sh=-.25):
    """옷 한 벌의 소매나 바지통. C = (빛 받는 면, 그늘, 외곽선)"""
    a = f.layer(); m, u, v, nx, ny = f.tube(pts, rad, bend); s = nx * light[0] + ny * light[1]; f.fill(a, m, C[0]); f.fill(a, m & (s < sh), C[1])
    if hi: f.fill(a, m & (s > .72) & (u > .06) & (u < .5), hi)
    f.line(a, ink=C[2]); f.over(a)
def shape(f, pts, C, *parts):
    """면 하나와 그 위의 조각들. 조각은 (색, 꼭짓점...) 이고 바탕 밖으로 나가지 않는다"""
    a = f.layer(); m = f.poly(a, pts, C[0])
    for col, *q in parts: b = f.poly(f.layer(), q, col); f.fill(a, b & m, col)
    f.line(a, ink=C[-1]); f.over(a)
def grid(f, rows, pal, x, y, ink=None):
    a = f.layer(); x, y = int(round(x)) + f.X, int(round(y)) + f.Y
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch in pal and 0 <= y + j < f.H and 0 <= x + i < f.W: a[y + j, x + i] = (*pal[ch], 255)
    if ink: f.line(a, ink=ink)
    f.over(a)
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
INK = (23, 14, 32); SKIN = dict(f=(216, 168, 132), F=(196, 140, 110), s=(164, 112, 92), e=(40, 28, 40))
def look(top, leg, bag, shirt, hair, hh, hi): return dict(top=(*top, INK), leg=(*leg, INK), bag=(*bag, INK), shirt=shirt, hi=hi, shoe=((58, 46, 50), INK), hand=((216, 168, 132), (164, 112, 92), INK), head=dict(h=hair, H=hh, **SKIN, b=top[0], B=hi))
LIVE = [look(((74, 88, 112), (50, 58, 82)), ((58, 62, 84), (40, 42, 62)), ((122, 82, 56), (84, 54, 44)), (232, 226, 210), (46, 36, 46), (84, 66, 74), (104, 120, 144)),
        look(((176, 108, 84), (126, 70, 64)), ((70, 58, 74), (48, 38, 54)), ((94, 116, 104), (62, 80, 78)), (240, 222, 190), (72, 44, 42), (122, 76, 58), (212, 148, 112)),
        look(((104, 128, 108), (68, 88, 82)), ((62, 72, 100), (44, 48, 74)), ((196, 146, 72), (140, 96, 56)), (222, 214, 196), (40, 34, 46), (84, 66, 74), (148, 170, 136))]

class shade(Mob):
    W, H, OX, OY = 120, 108, 58, 98; looks = SHADOW
    @classmethod
    def draw(c, o):
        q = {**dict(kind=0, lean=6, nod=1, tN=-4, kN=4, tF=7, kF=5, sN=-2, eN=8, sF=4, eF=8, up=0, bag=0, br=0, blow=0), **o}; f = c.frame(); k = q['kind']; L = c.looks[k]; g = np.tan(np.radians(q['lean'])); T_, S_ = 19.5, 18.
        hips = {'N': A_([-2.5, 0.]), 'F': A_([3., 0.])}; pos = {}
        for s in 'NF': kn = hips[s] + D(q['t' + s]) * T_; an = kn + D(q['t' + s] - q['k' + s]) * S_; pos[s] = (kn, an, np.clip((q['t' + s] - q['k' + s]) * .8, -58, 22))
        low = max(p[1][1] + max(0, -np.sin(np.radians(p[2])) * -1) * 0 + 4.4 + max(0, np.sin(np.radians(-p[2])) * 7) for p in pos.values()); hy = -low - q['up']
        P = lambda x, y: (x + max(0, -y - 40) * g, y + hy + 41.5 + (q['br'] if y < -48 else 0))                                        # 숙인 만큼 위가 앞으로
        sh = {'N': A_(P(-6, -65)), 'F': A_(P(6, -65))}
        def leg(s):
            kn, an, t = pos[s]; o_ = A_([0, hy]); C = L['leg'] if s == 'N' else (L['leg'][1], L['leg'][1], L['leg'][2]); t = np.radians(t); ex, ey = A_([np.cos(t), -np.sin(t)]), A_([np.sin(t), np.cos(t)]); an = an + o_; w = lambda x, y: tuple(an + ex * x + ey * y)
            shape(f, [w(-3.4, -2), w(3, -2), w(5.5, .6), w(9.4, 2.2), w(9.4, 4.2), w(-3.6, 4.2)], (L['shoe'][0], L['shoe'][1])); cloth(f, [hips[s] + o_ + (0, -2), kn + o_, an + (0, -.5)], [(0, 6), (.5, 4.8), (1, 4.)], C)
        def arm(s):
            a, e = q['s' + s], q['e' + s]; el = sh[s] + D(a) * 14; wr = el + D(a + e) * 13; C = L['top'] if s == 'N' else (L['top'][1], L['top'][1], L['top'][2]); cloth(f, [wr, wr + D(a + e) * 3.4], [(0, 2.8), (1, 2.8)], L['hand'] if s == 'N' else (L['hand'][1], L['hand'][1], L['hand'][2])); cloth(f, [sh[s], el, wr], [(0, 4.8), (.5, 4.6), (1, 3.9)], C, hi=L['hi'] if s == 'N' else None); return wr + D(a + e) * 5
        hF = arm('F'); leg('F'); leg('N'); T, hi = L['top'], L['hi']
        if k == 2: x, y = P(-10, -60); shape(f, [P(-7, -67), P(-17, -65), P(-20 - q['bag'] * .1, -56), P(-19 - q['bag'] * .15, -42), P(-7, -40)], L['bag'], (L['bag'][1], P(-30, -52), P(0, -50), P(0, -30), P(-30, -30)), (L['bag'][1], P(-12, -70), P(-7, -70), P(-7, -30), P(-10, -30)))     # 책가방
        hem = (-21 if k == 1 else -37); b = q['blow']
        shape(f, [P(-8, -69), P(3, -70), P(8.5, -66), P(9.6, -54), P(8.8, -44), P(10 - b * .1 + (k == 1) * 2, hem), P(-10 - b * .4 - (k == 1) * 3, hem + (k == 1) * 1), P(-9.6, -46), P(-11, -62)], T,
              (T[1], P(-14, -72), P(-7, -70), P(-5.6, -50), P(-7 - b * .2, hem + 3), P(-22, hem + 3)), (T[1], P(3, -44), P(5, -44), P(4 - b * .1, hem + 3), P(1 - b * .1, hem + 3)), *([(L['shirt'], P(3.5, -72), P(8, -70), P(5.8, -57))] if k == 0 else []), *([((196, 67, 47) if c is not shade else hi, P(5.2, -67), P(7.2, -67), P(7, -54), P(5.4, -52))] if k == 0 else []), *([(L['shirt'], P(5, -72), P(9, -68), P(7, -62))] if k == 1 else []), *([(hi, P(6, -66), P(7.4, -66), P(7, -44), P(6, -44))] if k == 2 else []))
        hx, hy_ = P(-5 + q['nod'], -83 + q['nod'] * .8); grid(f, HEADS[k], L['head'], hx, hy_, T[2]); hN = arm('N')
        if k == 0: x, y = hN; b = q['bag']; shape(f, [(x - 9 + b * .2, y + 2), (x + 9 + b * .2, y + 2), (x + 10 + b * .3, y + 15), (x - 10 + b * .3, y + 15)], L['bag'], (L['bag'][1], (x - 12, y + 10), (x + 14, y + 10), (x + 14, y + 20), (x - 12, y + 20)), (hi, (x - 1 + b * .2, y + 6), (x + 2 + b * .2, y + 6), (x + 2 + b * .2, y + 9), (x - 1 + b * .2, y + 9)))                # 서류 가방
        if k == 1: a, x = P(-5, -68), A_(P(3, -45)); w = q['bag'] * .25; f.over(_strap(f, a, x + (w, 0), L['bag'][1])); shape(f, [tuple(x + (-7 + w, 0)), tuple(x + (7 + w, 0)), tuple(x + (8 + w, 12)), tuple(x + (-8 + w, 12))], L['bag'], (L['bag'][1], tuple(x + (-12 + w, 0)), tuple(x + (12 + w, 0)), tuple(x + (2 + w, 6)), tuple(x + (-2 + w, 6))))
        return f.a, {}
    @classmethod
    def anims(c):
        A = {}
        for k in range(3):
            A[f'stand{k}'] = [dict(kind=k, br=int(i > 1), nod=[2, 2, 3, 3][i]) for i in range(4)]
            A[f'run{k}'] = [dict(kind=k, lean=22, nod=3, up=f['up'], blow=[10, 16, 20, 16][i % 4], bag=[-10, -16, -6, 8][i % 4], **{x: f[x] for x in ('tN', 'kN', 'tF', 'kF')}, sN=[-46, -20, 24, 46][i % 4] if i < 4 else [42, 20, -16, -44][i % 4], eN=46, sF=[44, 20, -16, -44][i % 4] if i < 4 else [-46, -20, 24, 46][i % 4], eF=50) for i, f in enumerate(_gait(_RUN))]
        if c is not shade:
            for k in range(3): A[f'walk{k}'] = [dict(kind=k, lean=2, nod=0, up=f['up'], bag=[-5, -3, 0, 4][i % 4], blow=5, **{x: f[x] for x in ('tN', 'kN', 'tF', 'kF')}, sN=[-18, -12, 2, 14][i % 4] if i < 4 else [18, 12, -2, -14][i % 4], eN=10, sF=[18, 12, -2, -14][i % 4] if i < 4 else [-18, -12, 2, 14][i % 4], eF=14) for i, f in enumerate(_gait(_WALK))]
        return A
class soul(shade): looks = LIVE

def _strap(f, a, b, c): q = f.layer(); f.poly(q, [tuple(A_(a) + (-1, 0)), tuple(A_(a) + (1.4, 0)), tuple(A_(b) + (1.4, 1)), tuple(A_(b) + (-1, 1))], c); return q
def _gait(G):
    return [dict(tN=a[0], kN=a[1], tF=a[2], kF=a[3], up=a[4]) if i < 4 else dict(tF=a[0], kF=a[1], tN=a[2], kN=a[3], up=a[4]) for i in range(8) for a in (G[i % 4],)]

# ───────── 개찰원 ─────────
GK, GT, GN, GG, Gg = (18, 21, 29), (62, 84, 74), (38, 52, 52), (169, 134, 68), (110, 87, 46)
RED, RED2, CR, CR2 = (196, 67, 47), (125, 42, 34), (236, 226, 196), (164, 152, 122)
CAP = ['....nnnnnnnnnnn....', '..nnnnnnnnnnnnnnn..', '.nnnnnnnnnnnnnnnnkk', '.nnnnnnnnnnkGGkkkkk', '..kkkkkkkkkkGGkkkk.', '..kkkkkkkkkkkkkkk..', '..kggGGGGGGGGGGGk..', '..kkkkkkkkkkkkkkk..', '...kkkkkkkkkkkkkkkkkk', '...kiikkkkkkkkkkkkkkkk', '...kiiiikkkkkkkkkk.', '...kiiiiIIIIIIIIk..', '...kiiiIIkkkkkkIk..', '...kiiiIIIIIIIIIk..', '...kiiiIIkkkkkkIk..', '....kiiIIIIIIIIIk..', '....kkiiIIIIIIIk...', '.....kkkiiIIIkk....', '.......kkkkkk......']          # 얼굴 대신 표 투입구가 뚫린 철판
class gateman(Mob):
    W, H, OX, OY = 260, 190, 104, 176; POLE = 104
    @classmethod
    def draw(c, o):
        q = {**dict(lean=4, nod=0, dy=0, br=0, feet=((12, 0, 0), (-9, 0, 0)), pole=(20, -44, 0), grip=(-10, 10), front=1, sway=0), **o}; f = c.frame(); g = np.tan(np.radians(q['lean'])); hip = -44 + q['dy']; P = lambda x, y: (x + max(0, -y - 44) * g, y + q['dy'] + (q['br'] if y < -52 else 0)); C = (GT, GN, GK); far = (GN, GN, GK)
        px, py, ang = q['pole']; d = A_([np.sin(np.radians(ang)), -np.cos(np.radians(ang))]); n = A_([-d[1], d[0]]); o_ = A_([px, py], float); hands = [o_ + d * v for v in q['grip']]; sh = [A_(P(-9, -73)), A_(P(9, -73))]
        def leg(ft, hx, C):
            x, lift, deg = ft; t = np.radians(deg); ex, ey = A_([np.cos(t), -np.sin(t)]), A_([np.sin(t), np.cos(t)]); an = A_([x, -lift - max(np.cos(t) * b - np.sin(t) * a for a, b in ((-6, 6), (12, 6), (12, 2)))]); w = lambda a, b: tuple(an + ex * a + ey * b); h = A_([hx, hip], float); kn = reach(h, an, 21, 21, -1)
            cloth(f, [h, kn, an], [(0, 7.6), (.5, 6.4), (1, 5.4)], C, sh=.0); shape(f, [w(-6, -8), w(5.4, -8), w(6.4, -1), w(12, 2), w(12.4, 6), w(-6.4, 6)], ((38, 42, 48), GK), ((92, 98, 100), w(6, 0), w(13, 1), w(13, 4), w(7, 3.4)), (GG, w(-1, -6), w(6, -6), w(6, -4), w(-1, -4)))
        def arm(i, C, side):
            el = reach(sh[i], hands[i], 17, 17, side); cloth(f, [sh[i], el, hands[i]], [(0, 7.4), (.5, 6.8), (1, 5.4)], C); u = hands[i] - el; u /= np.hypot(*u) + 1e-6; m = A_([-u[1], u[0]]); w = lambda a, b: tuple(hands[i] + u * a + m * b); shape(f, [w(-5, -6), w(-1.4, -6), w(-1.4, 6), w(-5, 6)], (GG, GK), (Gg, w(-6, -7), w(-3.4, -7), w(-3.4, 7), w(-6, 7)))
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
        fist(1); arm(0, C, 1); fist(0); r = lambda p: [round(float(p[0]), 1), round(float(p[1]), 1)]; return f.a, dict(lamp=r(P(7, -66.5)), tip=r(o_ + d * (c.POLE / 2)))
    @staticmethod
    def anims():
        A = {}; A['idle'] = [dict(br=int(i in (1, 2)), pole=(22, -57, 0)) for i in range(4)]
        W_ = [(17, 0, 12), (9, 0, 0), (0, 0, 0), (-9, 0, 0), (-17, 0, -20), (-14, 7, -36), (-2, 8, -16), (10, 4, 6)]; A['walk'] = [dict(lean=7, dy=1 + (i % 4 == 0), feet=((4 + W_[i][0], *W_[i][1:]), (-1 + W_[(i + 4) % 8][0], *W_[(i + 4) % 8][1:])), pole=(27, -60 - (i % 4 in (1, 2)), 4), sway=[3, 5, 3, 1][i % 4]) for i in range(8)]
        gd = dict(lean=11, dy=5, nod=1, feet=((24, 0, 0), (-15, 0, 0)), pole=(33, -57, 6), grip=(-8, 14)); A['guard'] = [dict(gd, lean=7, dy=3, pole=(28, -57, 3), feet=((18, 0, 0), (-13, 0, 0))), gd, dict(gd, br=1)]
        w = dict(lean=-10, dy=3, feet=((18, 0, 0), (-16, 0, 0)), pole=(-20, -112, -52), grip=(-22, -2), front=0, nod=-1, sway=-3); A['wind'] = [dict(w, lean=-3, dy=2, pole=(4, -92, -24), grip=(-24, -4)), w, dict(w, lean=-13, pole=(-24, -111, -58))]
        h = dict(lean=26, dy=12, nod=2, feet=((38, 0, 0), (-22, 0, -14)), pole=(78, -36, 104), grip=(-42, -22), sway=6); A['swing'] = [dict(h, lean=16, dy=8, feet=((32, 0, 0), (-19, 0, 0)), pole=(56, -96, 48), grip=(-42, -22)), h]
        k = dict(h, pole=(80, -28, 113), lean=28, dy=13, sway=2); A['stuck'] = [k, dict(k, lean=20, dy=10, pole=(78, -29, 112), nod=0), dict(k, lean=16, dy=9, pole=(76, -30, 111), nod=0)]
        A['hurt'] = [dict(lean=-17, dy=4, feet=((14, 0, 0), (-18, 0, 0)), pole=(22, -72, 28), grip=(-12, 12), nod=-3, sway=-4)]; return A
