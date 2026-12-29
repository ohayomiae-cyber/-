"""2스테이지의 몹: 금빛 뱀이 깃든 병원 기구 셋(이송침대, 천장 봉합기, 수액걸이)과 배관뱀의 머리.
침대는 원본 보스 그림의 침대 도트를 그대로 쓰고, 나머지는 장면마다 도트로 직접 그린다. 그림을 돌리지 않는다."""
import numpy as np
from draw import Frame, ring
from pix import rgb
from asclepius import EMPTY, C as RC, isc, grid, over, move, cut

V = lambda *a: np.array(a, float)
K, M1, M2, M3, M4 = (24, 26, 34), (56, 62, 74), (100, 108, 122), (150, 158, 170), (208, 216, 220)            # 스테인리스
G0, G1, G2, G3, GW = (62, 44, 24), (114, 89, 46), (195, 148, 70), (249, 219, 126), (255, 243, 184)           # 금빛 뱀
SB, SD, SH = (117, 127, 151), (63, 69, 86), (160, 170, 190); RD = (196, 67, 47)
c3 = lambda k: RC[k]

class Dot(Frame):
    """발 중앙이 (0, 0) 인 도트 도화지"""
    def __init__(s, W, H, ox, oy): super().__init__(W, H, ox, oy, 0, 0)
    def box(s, x, y, w, h, c): s.a[int(round(y)) + s.Y:int(round(y + h)) + s.Y, int(round(x)) + s.X:int(round(x + w)) + s.X] = (*c, 255)
    def seg(s, p, q, w, c):
        """굵기 w 의 곧은 막대"""
        p, q = V(*p), V(*q); d = q - p; L = np.hypot(*d) + 1e-6; d /= L; n = V(-d[1], d[0]); X = s.gx - p[0]; Y = s.gy - p[1]; u = X * d[0] + Y * d[1]; v = X * n[0] + Y * n[1]; m = (u >= -.2) & (u <= L + .2) & (np.abs(v) <= w / 2); s.a[m] = (*c, 255); return m, v
    def rod(s, p, q, w, dark=M1, mid=M2, lit=M4):
        """외곽선까지 있는 쇠막대: 왼쪽 위가 밝다"""
        s.seg(p, q, w + 2, K); m, v = s.seg(p, q, w, mid); d = V(*q) - V(*p); f = 1 if (-d[1] * -.5 + d[0] * -.85) > 0 else -1
        s.a[m & (v * f > w * .16)] = (*lit, 255); s.a[m & (v * f < -w * .2)] = (*dark, 255)
    def disc(s, x, y, r, c): m = np.hypot(s.gx - x, s.gy - y) <= r; s.a[m] = (*c, 255); return m
    def joint(s, x, y, r=4): s.disc(x, y, r + 1, K); s.disc(x, y, r, M2); s.disc(x - .8, y - .8, r - 1.4, M4); s.disc(x, y, 1.1, K)
    def snake(s, pts, r=2.4, head=0):
        """관이나 틀을 감은 금빛 몸통"""
        P = [V(*p) for p in pts]; S = []
        for _ in range(2 if len(P) > 2 else 0): P = [P[0]] + [q for a, b in zip(P, P[1:]) for q in (a * .75 + b * .25, a * .25 + b * .75)] + [P[-1]]          # 꺾인 곳을 둥글게
        for a, b in zip(P, P[1:]): n = max(2, int(np.hypot(*(b - a)))); S += [a + (b - a) * i / n for i in range(n)]
        S.append(P[-1])
        for x, y in S: s.disc(x, y, r + 1.1, (39, 32, 30))
        for x, y in S: s.disc(x, y, r, G1)
        for i, (x, y) in enumerate(S): s.disc(x - .6, y - .7, r - .9, G2 if i % 6 else G3)
    def art(s, rows, x, y, pal):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch in pal: s.a[y + j + s.Y, x + i + s.X] = (*pal[ch], 255)
GP = dict(k=(39, 32, 30), d=G0, j=G1, m=G2, M=G3, w=GW, y=(246, 236, 3), r=(122, 38, 29), t=(240, 232, 210), T=(196, 67, 47))
# 배관뱀의 머리(원본 뱀 머리와 같은 크기). 오른쪽을 본다
SMALL = ['..kkkkkkk....', '.kmmmmmmjkk..', 'kmMMMmmmmmmk.', 'kmmmmmyymmmmk', 'kjjmmmjyjmmmk', 'kjjjjjjjjjjk.', '.kkjjjkkkkkk.', '...kkk.......']
SMALLO = ['....kkkkk....', '..kkmmmmmkk..', '.kmMMmyymmmk.', 'kmmmmmjymmmmk', 'kmmmjjjjjjtkk', 'kjmmjrrrrrk..', 'kjjjjrTTrtk..', '.kjjjjjrrjjk.', '..kkkjjjjjjk.', '.....kkkkkk..']
# 보스전의 큰 머리
BIG = ['......kkkkkkkkk...........', '....kkmmmmmmmmmkkk........', '..kkmmMMMMMMmmmmmmkkk.....', '.kmmMMMwMMMMMmmmmmmmmkk...', 'kmmMMMMMMmmmmkkkmmmmmmmkk.', 'kmmMMmmmmmmmkyywkmmmmmmmmk', 'kmmmmmmmmmmmkyyykjmmmmmkmk', 'kjjmmmmmjjjjjkkkjjmmmmmmmk', 'kjjjjmmjjjjjjjjjjjjjjjjjjk', 'kdjjjjjjjkkkkkkkkkkkkkkkk.', '.kdjjjjjjjdddddddddddkk...', '..kkddjjjjjjjjjjjkkkkk....', '....kkkkkkkkkkkkk.........']
BIGO = ['.........kkkkkkkk.........', '......kkkmmmmmmmmkkk......', '....kkmmMMMMMMMmmmmmkk....', '..kkmmMMMwMMMkkkmmmmmmkk..', '.kmmMMMMMMMmkyywkmmmmmmmk.', '.kmmMMMmmmmmkyyykjmmmmkmmk', 'kmmMmmmmmmmjjkkkjjmmmmmmmk', 'kmmmmmmjjjjjjjjjjjjtjjjjk.', 'kmmmmjjjjrrrrrrrrrrtkktk..', 'kjmmmjjjrrrTTTTTrrrk..k...', 'kjjmmjjjrrTTTTTrrk........', 'kjjjjjjjjrrrrrrrrrtk......', '.kjjjjjjjjjrrrrrrrtkk.....', '..kdjjjjjjjjjjjjjjjjjkk...', '...kkddjjjjjjjjjjjjjjjk...', '.....kkkkkddddddddddkk....', '..........kkkkkkkkkk......']

# ───────── 무인 이송침대 ─────────
hh, ww = EMPTY.shape[:2]; X_ = np.arange(ww)
def narrow(a, n=12):
    """가운데 기둥 없는 구간을 접어 짧게"""
    return np.concatenate([a[:, :46], a[:, 46 + n:]], 1)
MAT = EMPTY.copy(); MAT[:59] = 0; MAT[59:61][:, :3] = 0
BASE = narrow(MAT); BW = BASE.shape[1]
for y, x0, x1, c in ((58, 4, 88, 'b'), (59, 3, 90, 'b'), (60, 3, 91, 'b'), (61, 3, 91, 'd'), (62, 3, 91, 'd'), (63, 2, 92, 'd'), (64, 2, 92, 'i')): BASE[y, x0:x1] = (*c3(c), 255)
BASE[57, 5:87] = (*c3('i'), 255); BASE[58:64, 2] = (*c3('i'), 255); BASE[58:64, 91] = (*c3('i'), 255)
FRAMEONLY = BASE.copy(); FRAMEONLY[82:] = 0
WHEEL = {0: ['..iii..', '.ifkfi.', 'ifkkkfi', 'ikknkfi', 'ifkkffi', '.ifffi.', '..iii..'], 1: ['..iii..', '.ikffi.', 'ifkkffi', 'iffnkki', 'ifkkkfi', '.iffki.', '..iii..'], 2: ['..iii..', '.iffki.', 'iffkkfi', 'ikknffi', 'ifkkkfi', '.ikffi.', '..iii..']}
THIN = ['.iii.', 'iknfi', 'iknfi', 'ikkfi', 'iknfi', 'iknfi', '.iii.']
FORK = ['iiikkkii', '.iknffi.', '..ifki..']
class bed:
    """원본의 바퀴 달린 침대에서 환자와 이불을 뺀 것. 앞쪽 바퀴 하나가 휘어 있다"""
    OX, OY = 62, 80
    @staticmethod
    def draw(o):
        f = Dot(128, 96, 62, 80); q = lambda k, d=0: o.get(k, d); tilt, dy, ph, look, coil, open_ = q('tilt'), q('dy'), q('ph'), q('look'), q('coil'), q('open')
        a = FRAMEONLY.copy(); ox = -BW // 2 + 1; F = np.zeros((128, 128, 4), np.uint8)
        if open_:                                                                       # 벽에 부딪혀 접힌 침대: 한쪽 다리가 꺾이고 하부의 금빛 똬리가 드러난다
            h = {1: 16, 2: 26, 3: 32}[open_]; y = -5 - h; wheel(f, -46, y + 5, 1); wheel(f, 45, -8, 2)
            f.box(-44, y, 88, h, K); f.box(-43, y + 1, 86, h - 2, M1); [f.box(x, y + 2, 2, h - 4, (44, 50, 62)) for x in range(-36, 40, 9)]; f.box(-43, y + 1, 86, 2, M3); f.box(-43, y + 3, 86, 1, M2); f.box(-43, -8, 86, 2, M2); f.box(-44, -5, 88, 3, SD); f.box(-44, -5, 88, 1, SB)
            f.rod((-40, y + 4), (-14, -9), 2.4); f.rod((40, y + 4), (14, -9), 2.4)
            r = 3; w = [0, 1.4, -1.2, .6][q('i') % 4]; m = y + h / 2; f.snake([(-24, m + 5), (-17, m - 6 - w), (-8, m + 5), (0, m - 6 + w), (9, m + 5), (17, m - 5 - w), (24, m + 2)], r if open_ > 1 else 2); f.art([x[::-1] for x in SMALL], -36, int(m + w), GP)
            f.rim((22, 22, 30)); return f.a, {'core': [0, -20]}
        if q('wreck'):                                                                  # 완전히 접혀 바닥에 주저앉은 틀
            put(f, a[56:70], ox, -20, .06, piv=1); f.rod((-38, -12), (-14, -4), 3); f.rod((-14, -5), (8, -10), 3); f.rod((38, -12), (16, -3), 3); f.rod((16, -4), (-4, -9), 2); wheel(f, -40, -7, 1); wheel(f, 41, -7, 2); f.box(-30, -4, 9, 3, K); f.box(-29, -4, 7, 1, M3); f.rim((22, 22, 30)); return f.a, {'core': [0, -10]}
        put(f, a[56:82], ox, -35 + dy, tilt * .02, piv=0)
        if q('gown'):                                                                    # 달릴 때 뒤로 날리는 시트
            s = q('gown'); f.poly(f.a, [(-44, -35), (-20, -36), (-22, -30), (-50 - 4 * s, -26 - s * 2), (-58 - 3 * s, -31), (-51, -33)], SB); f.poly(f.a, [(-44, -33), (-26, -33), (-30, -30), (-50, -27)], SD)
        for i, x in enumerate((-41, 41)):
            bent = i == 1; wob = [0, 1, 0, -1][int(ph * 2) % 4] if bent else 0; f.art(FORK, x - 4 + (1 if bent else 0) + wob, -10, {k: c3(k) for k in 'iknf'})
            if not look and (bent or int(ph) % 6 > 2): f.art(THIN, x - 2 + (2 if bent else 0) + wob, -7, {k: c3(k) for k in 'iknf'})          # 평소에는 바퀴마다 제멋대로 돌아가 있다
            else: wheel(f, x + wob, -4, int(ph) % 3)
        if coil: g = [0, 1.5, 0, -1.5][int(ph) % 4]; f.snake([(-34, -20), (-22, -24 + g), (-8, -21), (6, -25 - g), (20, -21), (33, -24)], 2.)
        if coil == 2: f.art(SMALL, 36, -29, GP)
        f.rim((22, 22, 30)); return f.a, {'core': [0, -22]}
    @staticmethod
    def anims():
        A = dict(roll=[dict(ph=i, tilt=[0, 1, 0, -1][i % 4] * .6) for i in range(6)], snap=[dict(look=1, tilt=-.5), dict(look=1, tilt=0, coil=1), dict(look=1, coil=2, dy=1)], dash=[dict(look=1, coil=2, ph=i, gown=1 + i % 2, dy=-(i % 2)) for i in range(3)], crash=[dict(open=1), dict(open=2)], open=[dict(open=3, i=i) for i in range(4)], wreck=[dict(wreck=1)], rise=[dict(open=2), dict(open=1), dict(coil=1, dy=2)])
        A['held'] = [dict(coil=0, look=1, tilt=1), dict(coil=0, look=1, tilt=-1)]; A['weld'] = [dict(coil=2, look=1, tilt=1, ph=0), dict(coil=2, look=1, tilt=0, ph=1, dy=-1), dict(coil=2, look=1, tilt=-1, ph=2), dict(coil=2, look=1, tilt=0, ph=3, dy=-1)]; return A          # 네 바퀴가 바닥에 붙은 채 상판만 덜컹거린다
def put(f, a, x, y, k=0, piv=0):
    """가로로 긴 틀을 한 줄씩 밀어 기울인다. k = 기울기(열마다 세로로 옮기는 비율)"""
    H, W = a.shape[:2]
    for i in range(W):
        d = int(round((i - (0 if piv else W / 2)) * -k)) if not piv else int(round((W - 1 - i) * -k * 0 + (i) * k)) ; m = a[:, i, 3] > 0; Y = np.nonzero(m)[0] + y + d + f.Y; X = i + x + f.X; ok = (Y >= 0) & (Y < f.H)
        if 0 <= X < f.W: f.a[Y[ok], X] = a[:, i][m][ok]
def wheel(f, x, y, k): f.art(WHEEL[k], int(x) - 3, int(y) - 3, {k_: c3(k_) for k_ in 'ifkn'})

# ───────── 천장 봉합기 ─────────
# 좌표: 천장이 y = -CEIL, 바닥이 0. 수술등 아래 두 팔이 접혀 있다가 바닥까지 내려와 양쪽에서 집는다
CEIL = 216
def needle(f, p, s, op):
    """바늘 집게: s = -1 왼쪽 팔, 1 오른쪽 팔. 끝이 안쪽을 본다"""
    x, y = p; f.joint(x, y, 4.5); a = V(x, y); m = a + V(s * 5, 12); e = a + V(-s * (11 - op), 24); f.rod(a + V(0, 3), m, 4); f.seg(m, e, 5, K); g, v = f.seg(m, e, 3, M3); f.seg(e, e + V(-s * 5, 3), 3, K); f.seg(e, e + V(-s * 5, 3), 1, M4); f.disc(*m, 2.4, K); f.disc(*m, 1.3, G2)
class stitch:
    OX, OY = 80, 226
    @staticmethod
    def draw(o):
        f = Dot(160, 236, 80, 226); T = -CEIL; q = lambda k, d=0: o.get(k, d); sp, dn, op, el = q('sp', 14), q('dn', 60), q('op', 0), q('el', 30)          # 벌어진 폭, 내려온 길이, 집게 벌림, 팔꿈치가 나온 폭
        f.box(-9, T, 18, 7, K); f.box(-8, T, 16, 6, M1); f.box(-8, T + 1, 16, 1, M3); f.box(-3, T + 6, 6, 10, K); f.box(-2, T + 6, 4, 10, M2); f.box(-1, T + 6, 1, 10, M4)
        for s in (-1, 1):
            a = V(s * 13, T + 26); c = V(s * sp, T + 26 + dn); b = V(s * (sp * .5 + el), T + 26 + dn * .42 - (4 if dn < 80 else 0)); f.rod(a, b, 6); f.rod(b, c, 5); 
            if q('gold', 1): d = (b - a); n = max(2, int(np.hypot(*d) / 9)); f.snake([tuple(a + d * i / n + V((2.4 if i % 2 else -2.4), 0)) for i in range(n + 1)], 1.3)
            f.joint(*a, 5); f.joint(*b, 5); needle(f, c, s, op)
        w = 27; f.poly(f.a, [(-w - 1, T + 24), (-w + 7, T + 14), (w - 7, T + 14), (w + 1, T + 24), (w + 1, T + 28), (-w - 1, T + 28)], K); f.poly(f.a, [(-w, T + 24), (-w + 7, T + 15), (w - 7, T + 15), (w, T + 24), (w, T + 26), (-w, T + 26)], M2); f.poly(f.a, [(-w + 5, T + 18), (-w + 8, T + 15), (w - 8, T + 15), (w - 6, T + 18)], M4); f.box(-w, T + 23, w * 2, 1, M1)
        on = q('on', 1); [(f.box(x - 5, T + 26, 10, 3, K), f.box(x - 4, T + 26, 8, 2, (255, 243, 184) if on else (90, 96, 104))) for x in (-16, 0, 16)]
        f.rim((22, 22, 30)); return f.a, {}
    @staticmethod
    def anims():
        D = CEIL - 26 - 24                                                       # 바늘 끝이 바닥에 닿는 길이
        A = dict(fold=[dict(sp=15, dn=34, el=26), dict(sp=15, dn=35, el=26), dict(sp=16, dn=36, el=25)], aim=[dict(sp=22, dn=48, el=34, op=-6), dict(sp=34, dn=60, el=40, op=-9), dict(sp=36, dn=62, el=40, op=-9)])
        A['drop'] = [dict(sp=38, dn=100, el=40, op=-9), dict(sp=36, dn=D - 14, el=32, op=-8)]; A['clamp'] = [dict(sp=19, dn=D, el=26, op=-1), dict(sp=15, dn=D, el=24, op=2)]; A['grip'] = [dict(sp=15, dn=D, el=24, op=2), dict(sp=15, dn=D - 1, el=24, op=2)]
        A['lift'] = [dict(sp=22, dn=D - 34, el=32), dict(sp=20, dn=100, el=36), dict(sp=18, dn=62, el=32)]; A['hurt'] = [dict(sp=22, dn=D - 2, el=18, op=-3)]; A['slack'] = [dict(sp=18, dn=128, el=16, on=0, gold=0), dict(sp=20, dn=129, el=16, on=0, gold=0)]
        A['hold'] = [dict(sp=36, dn=99, el=40, op=4), dict(sp=36, dn=100, el=40, op=4)]; return A

# ───────── 수액걸이 ─────────
BAG = {1: ['...kkkk...', '..kLLLLk..', '.kLLttLLk.', 'kLttttttLk', 'kLGGGGGGLk', 'kLGWGGGGLk', 'kLGWGGGGLk', 'kLGWGGGGLk', 'kLGWGGGGLk', 'kLGGGGGgLk', 'kLGGGGGgLk', 'kLgGGGggLk', '.kLggggLk.', '..kkggkk..', '...kGgk...', '....kk....'], 0: ['...kkkk...', '..kLLLLk..', '.kLLttLLk.', '..kLttLk..', '..kttLtk..', '...kLttk..', '..kLttLk..', '..kttLk...', '...kttLk..', '..kLttk...', '...kLtk...', '...kttk...', '....kLk...', '....kk....', '....kk....', '..........']}
BP = dict(k=(30, 30, 40), L=(196, 206, 206), t=(134, 146, 152), G=G2, g=G1, W=GW)
class drip:
    """바퀴 다섯 달린 받침 위의 가는 기둥에 주머니 셋. 기울어진 채 뒤뚱거리며 걷는다"""
    OX, OY = 60, 122
    @staticmethod
    def draw(o):
        f = Dot(120, 132, 60, 122); q = lambda k, d=0: o.get(k, d); lean, dy, n, tube, sw = q('lean', 5), q('dy'), q('n', 3), q('tube'), q('sw'); base = V(q('bx'), -8 + min(0, dy)); top = base + V(np.sin(np.radians(lean)) * 98, -np.cos(np.radians(lean)) * 98)
        for i, (x, s) in enumerate(((-15, 0), (15, 1), (-6, 2), (8, 0))): u = q('foot', (0, 0))[i % 2]; f.rod(base + V(0, 1), (base[0] + x, -6 - u), 2.4); f.disc(base[0] + x, -3 - u, 3.2, K); f.disc(base[0] + x, -3 - u, 1.8, M3)
        f.rod(base, top, 2.6); m = base + (top - base) * .42; f.rod(m, top, 1.6, M2, M3, M4); f.joint(*m, 3)
        d = (top - base) / 98; r = V(-d[1], d[0]); L, R_ = top - r * 21, top + r * 21; f.rod(L, R_, 1.8); f.seg(top, top + d * 5, 3, K); f.seg(top, top + d * 4, 1, M4)
        for i in range(3):
            h = top + r * (i - 1) * 16; f.seg(h, h + V(0, 4), 1, K); f.art(BAG[1 if i < n else 0], int(round(h[0])) - 5 + int(round(sw * (1 if i % 2 else .6))), int(round(h[1])) + 3, BP)
        a, b = base + (top - base) * .26, base + (top - base) * .86; k = 8; f.snake([tuple(a + (b - a) * i / k + r * (3.4 if i % 2 else -3.4)) for i in range(k + 1)], 1.5)
        hd = q('head', (15, -58)); s = b + r * 3; h = base + V(hd[0], hd[1] + 8); f.snake([tuple(s), tuple((s + h) / 2 + V(3, q('loop', 8))), tuple(h)], 1.8)
        f.art(SMALLO if q('bite') else SMALL, int(h[0]) - 1, int(h[1]) - 5, GP); f.rim((22, 22, 30)); return f.a, {'mouth': [round(float(h[0] + 10), 1), round(float(h[1]), 1)], 'top': [round(float(top[0]), 1), round(float(top[1]), 1)]}
    @staticmethod
    def anims():
        W_ = [dict(lean=l, bx=b, foot=u, sw=s, head=(16, -58 + h)) for l, b, u, s, h in ((8, -1, (0, 0), 1, 0), (5, 0, (3, 0), 0, 1), (2, 1, (5, 0), -1, 1), (4, 1, (2, 0), -1, 0), (8, 1, (0, 0), 0, 0), (10, 0, (0, 3), 1, 1), (12, -1, (0, 5), 2, 1), (10, -1, (0, 2), 2, 0))]; A = {}
        for n in range(4):
            k = str(n); g = lambda L: [dict(d, n=n) for d in L]; A['walk' + k] = g(W_); A['idle' + k] = g([dict(lean=5), dict(lean=5, head=(16, -57)), dict(lean=6, sw=1, head=(16, -56)), dict(lean=5, head=(16, -57))])
            A['wind' + k] = g([dict(lean=0, head=(6, -66), loop=2), dict(lean=-6, head=(-2, -72), loop=-4, bite=1)]); A['jab' + k] = g([dict(lean=16, head=(40, -46), loop=2, bite=1), dict(lean=14, head=(36, -44), loop=4)]); A['feed' + k] = g([dict(lean=12, head=(26, -40), loop=10, bite=1, sw=1), dict(lean=13, head=(26, -39), loop=10, bite=1, sw=-1)]); A['hurt' + k] = g([dict(lean=-14, sw=-3, head=(10, -70), foot=(4, 0), bite=1)]); A['weld' + k] = g([dict(lean=3, sw=2, head=(26, -62), loop=4, bite=1), dict(lean=3, sw=-1, head=(20, -44), loop=14), dict(lean=3, sw=-2, head=(0, -76), loop=-2, bite=1), dict(lean=3, sw=1, head=(16, -70), loop=2)])          # 받침이 바닥에 붙어 뱀만 요동친다
        return A

# ───────── 뱀 머리 (배관뱀 · 보스전) ─────────
class viper:
    """머리만 있는 그림. 몸은 게임이 지나온 길을 따라 그린다. 기준점은 목이 붙는 자리. down/up 은 90도로 옮겨 찍은 것"""
    OX, OY = 30, 30
    @staticmethod
    def draw(o):
        a = np.zeros((60, 60, 4), np.uint8); r = {'s': SMALL, 'so': SMALLO, 'b': BIG, 'bo': BIGO}[o['k']]; g = np.zeros((len(r), len(r[0]), 4), np.uint8); grid(g, r, 0, 0, GP); nx, ny = {'s': (3, 4), 'so': (2, 6), 'b': (4, 7), 'bo': (4, 10)}[o['k']]; h, w = g.shape[:2]
        if o.get('d') == 'down': g = np.rot90(g, -1); nx, ny = h - 1 - ny, nx
        if o.get('d') == 'up': g = np.rot90(g, 1); nx, ny = ny, w - 1 - nx
        a[30 - ny:30 - ny + g.shape[0], 30 - nx:30 - nx + g.shape[1]] = g; return a, {}
    @staticmethod
    def anims(): return {k + d: [dict(k=k, d=n)] for k in ('s', 'so', 'b', 'bo') for d, n in (('', ''), ('D', 'down'), ('U', 'up'))}
