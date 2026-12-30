"""컷씬에 크게 뜨는 그림. 뱀과 팔은 장면마다 그 자세의 길을 새로 그린다"""
import numpy as np
from pix import *
from text import text
from metro import S_, Y_, R_, GR, CR
from lobby import WD, KH, LK

SL = ['#1d2338', '#33405c', '#4a5b7c', '#6a80a0', '#93a9c0']; GV = ['#2b1a18', '#4e3128', '#7a4e38', '#a5714c', '#cf9c6c']      # 작업복 소매, 가죽 장갑
W, H = 216, 126                                                                    # 324 x 189 도트
def ease(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
def poly(c, pts, col):
    """꼭짓점(세계 단위)으로 채운 면"""
    X, Y = c.xy(); m = np.zeros(X.shape, bool); n = len(pts)
    for i in range(n):
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]
        if y0 != y1: m ^= ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0) + x0)
    c.mask(m, col); return m
def beads(c, P, r, o0=0, back=False):
    """강철 뱀의 마디. P = 지나는 점들"""
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = int(d[-1] / 4.6) + 1; q = np.linspace(0, d[-1], n); pts = np.c_[np.interp(q, d, P[:, 0]), np.interp(q, d, P[:, 1])]; X, Y = c.xy()
    for x, y in pts: c.mask(np.hypot(X - x, Y - y) < r + .9, OUT)
    for i, (x, y) in enumerate(pts):
        k = (i + o0) % 2; a = np.hypot(X - x, Y - y); A, B_, D = (('#8fa3aa', '#dfeae6', '#4d5f69') if k else ('#5f7480', '#93a8ae', '#36444e')); 
        if back: A, B_, D = ('#4d5f69', '#657682', '#2b373f') if k else ('#38464f', '#4d5f69', '#222c33')
        c.mask(a < r, A); c.mask((a < r) & (Y - y > r * .34), D); c.mask((np.hypot(X - x + r * .22, Y - y + r * .42) < r * .42), B_)
def snake_head(c, x, y, ang, eye, s=1., K=('#36444e', '#5f7480', '#8fa3aa', '#dfeae6', '#2fc9b4', '#eafff6')):
    """납작한 쇠머리. ang = 보는 방향(도). K = 그늘, 턱, 바탕, 빛, 눈, 눈빛"""
    t = np.radians(ang); X, Y = c.xy(); u = ((X - x) * np.cos(t) + (Y - y) * np.sin(t)) / s; v = (-(X - x) * np.sin(t) + (Y - y) * np.cos(t)) / s; f = 1 if np.cos(t) >= -.2 else -1; v = v * f
    top = (u > -10) & (u < 15) & (v < 1.5) & (v > -7.6 + np.clip(u - 4, 0, 20) * .55); jaw = (u > -9) & (u < 12.5) & (v >= 1.5) & (v < 6.4 - np.clip(u - 2, 0, 20) * .4); m = top | jaw
    g = np.zeros_like(m); [g.__ior__(np.roll(m, (j, i), (0, 1))) for j in (-1, 0, 1) for i in (-1, 0, 1)]; c.mask(g, OUT); c.mask(top, K[2]); c.mask(top & (v < -4.4 + np.clip(u - 4, 0, 20) * .5), K[3]); c.mask(top & (u < -5), K[1]); c.mask(jaw, K[1]); c.mask(jaw & (v > 4.2), K[0]); c.mask((np.abs(v - 1.5) < .5) & (u > -1) & (u < 13), OUT)
    e = np.hypot(u - 3.6, v + 2.2); c.mask(e < 2.3, OUT); c.mask(e < 1.6, K[4] if eye else '#1a2a30'); 
    if eye: c.mask(np.hypot(u - 3, v + 2.8) < .7, K[5])
GLV = ['#2b1a18', '#5c392b', '#80533a', '#a5714c', '#cb9563']; SLV = ['#1a2036', '#2f3956', '#465576', '#64789a', '#8a9fb9']; STL = ['#141c22', '#3a4954', '#657984', '#98abb0', '#e4eee9']; AUR = ['#3a2812', '#7a5520', '#b0832c', '#d9ab48', '#fff0bc']
def scales(S, P, r, m, tail=0.):
    """강철 뱀의 몸. P = 지나는 길(도트). 마디마다 골이 하나씩 진다. tail = 끝으로 갈수록 가늘어지는 만큼"""
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(2, int(d[-1] / (r * 1.05))); g = S.new()
    for i, q in enumerate(np.linspace(0, d[-1], n)): p = np.array([np.interp(q, d, P[:, j]) for j in range(3)]); S.ball(p, r * (1 - tail * (1 - i / n) ** 2), S.new(), g, m, 1.)
def arc(P, n=60):
    """점들을 지나는 매끄러운 길"""
    P = np.array(P, float); t = np.arange(len(P)); out = []
    for q in np.linspace(0, len(P) - 1.001, n):
        i = int(q); f = q - i; p0, p1, p2, p3 = (P[min(max(j, 0), len(P) - 1)] for j in (i - 1, i, i + 1, i + 2)); out.append(.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3))
    return np.array(out)
# 장면마다의 오른손: (손목 자리, 손끝 쪽, 손등 쪽, 손가락 굽힘, 벌어짐, 엄지). 손가락이 가리키고, 놀라 물러서고, 감긴 채 힘을 푼다
POINT = ((6, 12, 8), (62, 84, 40), (70, 88, 44), (74, 86, 44)); LOOSE = ((14, 26, 16), (18, 30, 18), (24, 34, 20), (30, 38, 22)); SPREAD = ((2, 12, 8), (0, 10, 8), (4, 14, 10), (8, 18, 12))
TH_IN = ((.7, .5, -.5), (.84, .1, -.54), (.88, -.2, -.42)); TH_OUT = ((.5, .8, -.3), (.62, .76, -.16), (.7, .7, -.1))
HD = ((0, 0, -5), (0, 0, -3), (100, -100, -148)); V3 = lambda *a: np.array(a, float)
HANDS = [((250, 214, 0), (-.62, -.74, .1), (-.2, -.3, .9), LOOSE, (8, 2, -4, -10), TH_OUT), ((250, 151, 20), (-.77, -.63, .02), (-.2, -.36, .9), POINT, (2, 0, -2, -4), TH_IN), ((249, 150, 20), (-.77, -.63, .02), (-.2, -.36, .9), POINT, (2, 0, -2, -4), TH_IN),
         ((246, 174, 20), (-.74, -.66, .12), (-.2, -.3, .9), SPREAD, (12, 4, -4, -13), TH_OUT), ((246, 174, 20), (-.74, -.66, .12), (-.2, -.3, .9), SPREAD, (12, 4, -4, -13), TH_OUT), ((240, 166, 20), (-.76, -.64, .1), (-.2, -.3, .9), SPREAD, (10, 3, -4, -12), TH_OUT), ((216, 142, 20), (-.77, -.62, .1), (-.2, -.34, .9), SPREAD, (9, 3, -4, -11), TH_OUT), ((198, 128, 20), (-.79, -.6, .1), (-.21, -.37, .89), LOOSE, (8, 2, -4, -10), TH_OUT), ((184, 117, 20), (-.8, -.58, .1), (-.22, -.4, .88), LOOSE, (6, 1, -4, -9), TH_OUT)]
def bench(c, X, Y, f):
    """대기실 작업대: 등불이 고인 나무판. 이음매와 오래 쓴 흠, 가장자리의 공구 몇 개"""
    from lobby import WD
    c.rect(0, 0, W, H, WD[1]); r = np.random.default_rng(11); lit = np.hypot((X - 108) / 1.7, Y - 54)
    c.mask(lit < 66, '#4a3127'); c.mask(lit < 46, WD[2])
    for j, y in enumerate((-4, 27, 58, 89, 120)):
        for _ in range(7): x = int(r.integers(-10, W)); l = int(r.integers(18, 60)); yy = y + int(r.integers(5, 28)); m = (np.abs(Y - yy) < .4) & (X > x) & (X < x + l); c.mask(m & (lit >= 46), '#33211f'); c.mask(m & (lit < 46), '#52342a')
        c.rect(0, y, W, 1, WD[0]); m = (np.abs(Y - y - 1.2) < .4); c.mask(m & (lit < 66), WD[3])
    for x, y in ((150, 14), (63, 76), (24, 44)): d = np.hypot((X - x) / 1.6, Y - y); c.mask(d < 3, '#33211f'); c.mask(d < 1.6, WD[0])
    for q in ([(10, 14), (34, 8)], [(176, 104), (196, 112)], [(120, 104), (134, 102)]): c.line(*q[0], *q[1], WD[0])
    c.rect(4, 104, 50, 4, OUT); c.rect(5, 105, 30, 2, S_[4]); c.rect(5, 105, 30, .7, S_[5]); c.rect(35, 103, 19, 6, OUT); c.rect(36, 104, 17, 4, R_[2]); c.rect(36, 104, 17, 1, R_[3])                    # 드라이버
    for x, y in ((70, 110), (81, 115), (148, 9)): d = np.hypot(X - x, Y - y); c.mask(d < 3.4, OUT); c.mask(d < 2.6, S_[3]); c.mask((d < 2.6) & (Y < y - .6), S_[5]); c.mask(d < 1, OUT)                      # 너트
def staff(f):
    """지팡이를 집어 든 순간. f: 0 닿기 전 · 1 손끝을 댐 · 2 자물쇠가 풀림 · 3 눈을 뜸 · 4 고개를 듦 · 5 팔로 옮겨 감 · 6, 7 팔꿈치 쪽부터 한 바퀴씩 감아 올라옴 · 8 다 감고 손등에 머리를 얹음"""
    from hands import Scene, Hand
    c = Canvas(W, H); X, Y = c.xy()
    bench(c, X, Y, f)
    if f >= 2: d = np.hypot((X - 118) / 1.5, Y - 62); [c.mask(d < R_, k) for R_, k in ((50, '#6b4a36'), (34, '#7d5c42'))]
    y0 = 62; c.rect(8, y0 + 12, 180, 6, WD[0]) if f < 6 else None
    for s in (-1, 1):                                                                 # 날개
        for i in range(4): a = 24 - i * 5; poly(c, [(178 - i * 5, y0 + s * 5), (186 - i * 5, y0 + s * 5), (192 - i * 9 , y0 + s * (12 + a)), (184 - i * 9, y0 + s * (12 + a - 3))], OUT); poly(c, [(179 - i * 5, y0 + s * 5), (185 - i * 5, y0 + s * 5), (190.6 - i * 9, y0 + s * (11 + a)), (185 - i * 9, y0 + s * (11 + a - 3))], ['#efe9cf', '#cfc9ac', '#efe9cf', '#cfc9ac'][i])
    # 지팡이와 거기 감긴 뱀: 앞으로 오는 마디와 뒤로 넘어가는 마디가 저절로 가려진다
    S = Scene(324, 189); au, st = S.material(AUR), S.material(STL); y1 = y0 * 1.5; S.rod([(14, y1, 0), (278, y1, 0)], [6.4, 6.4], S.new(), S.new(), au); [S.rod([(x, y1, 0), (x + 3, y1, 0)], [7.6, 7.6], S.new(), S.new(), au) for x in (22, 32, 248, 258)]; S.ball((292, y1, 0), 15, S.new(), S.new(), au)
    coil = lambda side, x0, x1: [(x, y1 + side * np.sin((x - 30) / 45 * np.pi) * 19, side * np.cos((x - 30) / 45 * np.pi) * 19) for x in np.linspace(x0, x1, 200)]
    if f < 6: scales(S, coil(1, 38, [266, 266, 266, 266, 158, 74][f]), 6.4, st, .55)
    if f < 4: scales(S, coil(-1, 38, 266), 6.4, st, .55)
    a = S.bake(OUT); m = a[..., 3] > 0; c.a[m] = a[m]
    # 자물쇠: 가운데를 죄고 있는 고리. 풀리면 위아래로 벌어진다
    g = 7 if f >= 2 else 0; L = 104
    for s in (-1, 1):
        yy = y0 + s * g; a, b = (yy - 17, yy) if s < 0 else (yy, yy + 17); c.rect(L - 15, a - 1, 30, 19, OUT); c.rect(L - 14, a, 28, 17, S_[2]); c.rect(L - 14, a, 28, 1, S_[5]); c.rect(L - 14, a, 2, 17, S_[4]); c.rect(L + 11, a, 3, 17, S_[1]); c.rect(L - 10, a + 5, 20, 7, S_[1]); c.rect(L - 10, a + 5, 20, 1, S_[0]); [c.rect(L - 12 + i * 23, a + (2 if s < 0 else 13), 2, 2, S_[5]) for i in (0, 1)]
    if f < 2: d = np.hypot(X - L, Y - y0); c.mask(d < 7.6, OUT); c.mask(d < 6.6, Y_[2]); c.mask((d < 6.6) & (Y < y0 - 3), Y_[3]); c.rect(L - 1, y0 - 3, 3, 7, OUT)
    if f == 2: [c.line(L + a * 4, y0 + b * 4, L + a * 15, y0 + b * 13, '#9ff5e6') for a, b in ((-1, -.3), (-.8, .5), (-.5, -.9), (.3, -1), (-.3, 1))]; d = np.hypot(X - L, Y - y0); c.mask(d < 5, '#eafff6')
    if f < 4: snake_head(c, 88 if f < 3 else 86, y0 - (19 if f < 3 else 24), 170 if f < 3 else -160, f == 3, .92 if f < 3 else 1)
    # 오른손, 그리고 손으로 옮겨 오는 뱀
    S = Scene(324, 189); gl, sl, st = S.material(GLV), S.material(SLV), S.material(STL); at, fwd, up, bend, fan, th = HANDS[f]; k = 5.6; back = (.74, .67, -.02) if f < 6 else (.79, .61, -.04)
    h = Hand(S, at, fwd, up, k, bend=bend, fan=fan, thumb=th, mat=gl, glove=.16, fore=(back, 26, 2.8, gl)); h.creases(GLV[1]); h.folds(h.band(3.4, 26, .55, sl, 1.08), SLV[1], ((6.4, -1.4, 3.2), (9.6, 2.6, -1.8), (13.4, -2, 3), (17.4, 2.8, -1.6), (21, -1.8, 3.2))); h.band(1.6, 3.5, .34, gl, 1.06); tip = None
    if f == 4: P = arc([(132, y1 + 10, 40), (142, y1 - 14, 46), (134, y1 - 42, 46), (152, y1 - 62, 46), (174, y1 - 58, 46)]); tip = (P, 20)
    if f == 5: P = arc([(72, y1 + 6, 30), (112, y1 - 26, 40), (160, y1 - 40, 56), (206, y1 - 16, 66), (240, y1 + 26, 66), (250, y1 + 52, 62)]); tip = (P, 100)
    if f >= 6:                                                                        # 머리가 팔꿈치 쪽부터 감아 올라오고, 몸통이 지팡이에서 끌려온다
        d, y, _, r1, L_ = h.arm; z = np.cross(d, y); z = z * np.sign(z[2]); P = []; go = (.3, .7, 1)[f - 6]
        for t in np.linspace(0, 1, 300): ph = np.pi * (.55 + 2 * 2.6 * t); q = 19.6 - 16 * t; wd = (1.42 + 1.2 + .85 + q * .035) * k; P.append(h.o + d * q * k + y * np.cos(ph) * wd * 1.08 + z * np.sin(ph) * wd * .86)
        P = P[:max(2, int(300 * go))]; e = P[-1]
        if f == 8: P += list(arc([e, e - d * 1.6 * k + z * 1.6 * k - y * 1.2 * k, h.w((3.2, -.4, 3.3)), h.w((6., .4, 3.2))], 40))[1:]
        else: s0 = P[0]; P = list(arc([(70, y1 + 8, 30), (120, y1 - 30, 40), (186, y1 - 34, 60), (244, y1 + 8, 70), s0 + V3(6, -30, 14), s0] if f == 6 else [(196, y1 - 22, 60), (246, y1 + 4, 70), s0 + V3(8, -30, 14), s0], 60))[:-1] + P
        tip = (np.array(P), None)
    if tip is not None: scales(S, tip[0], 6.4, st, .4 if f == 8 else 0)
    a = S.bake(OUT); m = a[..., 3] > 0; c.a[m] = a[m]
    if tip is not None: x, y = tip[0][-1][:2] / 1.5; snake_head(c, x + [0, 0, 0, 0, 6, -1, *HD[0]][f], y + [0, 0, 0, 0, 0, 4, *HD[1]][f], [0, 0, 0, 0, 12, 100, *HD[2]][f], 1, 1.05)
    c.rect(0, 0, W, 1, OUT); return c
GOLDS = ['#3a2812', '#8a6326', '#c39446', '#edc566', '#fff3b8']
def wrist(k):
    """이불 위에 떨어져 있는 다친 동료의 손. 벽을 타고 온 금빛 뱀이 손목을 감고 문다. k: 0 닿음 · 1 한 바퀴 · 2 두 바퀴 · 3 물었다(손가락이 움찔한다)"""
    from hands import Scene, Hand
    w, h_ = 216, 126; c = Canvas(w, h_); X, Y = c.xy(); q = ['#1f2536', '#2c3550', '#414d70', '#5b6990', '#7886ab']; c.rect(0, 0, w, h_, '#141b20'); c.rect(0, 30, w, h_, q[2]); c.rect(0, 30, w, 1.5, q[4])
    for pts, col in (([(0, 52), (60, 40), (118, 44), (60, 50), (0, 64)], q[1]), ([(20, 96), (96, 84), (150, 90), (90, 94), (26, 106)], q[1]), ([(120, 118), (180, 100), (216, 98), (216, 106), (176, 110), (130, 126)], q[1]), ([(0, 80), (40, 74), (70, 78), (36, 82), (0, 90)], q[3]), ([(130, 40), (190, 36), (216, 40), (190, 42)], q[3]), ([(60, 112), (120, 104), (128, 107), (70, 118)], q[3])): poly(c, pts, col)
    S = Scene(324, 189, (-.35, -.72, .6)); sk = S.material(['#5a2f2c', '#ab6a55', '#d59a78', '#ecbd98', '#f9dcbc']); gn = S.material(['#20281f', '#3d4a30', '#5a6c40', '#788a52', '#98a868']); gd = S.material(GOLDS); n = 7.4
    bend = ((16, 30, 18), (20, 34, 20), (24, 38, 22), (30, 42, 24)) if k < 3 else ((26, 44, 26), (32, 50, 28), (36, 54, 30), (42, 56, 30))
    h = Hand(S, (196, 104, 0), (-1, .16, .02), (-.05, -.42, .9), n, right=False, bend=bend, fan=(6, 1, -3, -9), thumb=((.62, .72, -.3), (.8, .56, -.2), (.88, .46, -.12)), nail=(.1, .3, .95), mat=sk, fore=((1, -.1, 0), 20, 2.5, sk)); h.nails('#f7dcc6', '#c08466'); h.creases('#b97a5e'); g = h.band(9., 20, .7, gn, 1.12); h.folds(g, '#3d4a30', ((10.6, 2.6, -1.6), (13.6, -2.4, 2.4)))
    d, y, _, r1, L_ = h.arm; z = np.cross(d, y); z = z * np.sign(z[2]); H_ = []
    for t in np.linspace(0, 1, 200): ph = np.pi * (-.62 + 2 * 1.9 * t); a = 6.6 - 4.4 * t; wd = (1.42 + 1.18 + .5) * n; H_.append(h.o + d * a * n + y * np.cos(ph) * wd * 1.04 + z * np.sin(ph) * wd * .78)
    go = (.05, .5, .86, .86)[k]; H_ = H_[:max(2, int(200 * go))]; s0 = H_[0]; P = np.array(list(arc([(330, 6, 40), (296, 18, 50), (270, 44, 56), s0 + V3(4, -22, 16), s0], 50))[:-1] + H_); scales(S, P, 4.8, gd); a = S.bake(OUT); m = a[..., 3] > 0; c.a[m] = a[m]
    x, y_ = P[-1][:2] / 1.5; ang = (150, 78, -128, -150)[k]; snake_head(c, x + (-3, 0, -2, -4)[k], y_ + (2, 3, -2, 0)[k], ang, 1, .74, ('#604c2a', '#a87a34', '#d9ab48', '#fff0bc', '#8e1f1a' if k < 3 else '#ff5a3a', '#ffd0a0'))
    if k == 3: [c.line(x - 8 + a * 5, y_ - 1 + b * 5, x - 8 + a * 11, y_ - 1 + b * 11, '#fff3b8') for a, b in ((-1, -.2), (-.6, -.8), (-.8, .7), (.1, 1))]
    c.rect(0, 0, w, 1, OUT); c.frame(0, 0, w, h_, OUT); return c
def smooth(P, n=9):
    a = np.array(P); k = np.ones(n) / n; b = np.pad(a, ((n // 2, n // 2), (0, 0)), 'edge'); return np.c_[np.convolve(b[:, 0], k, 'valid'), np.convolve(b[:, 1], k, 'valid')]
def paper():
    """작업 지시서"""
    w, h = 204, 152; c = Canvas(w, h); c.rect(6, 6, w - 12, h - 10, '#0a0e10'); c.rect(4, 3, w - 12, h - 10, CR[3]); c.rect(4, 3, w - 12, 25, R_[2]); c.rect(4, 3, w - 12, 1, R_[3]); t = text('작업 지시서', 'Galmuri11-Bold'); c.mask(t, CR[3], w / 2 - 2 - t.shape[1] / 2, 13); c.rect(4, 28, w - 12, 1, '#8e2a22')
    for i, (k, v) in enumerate((('담당', '야간 전기반'), ('장소', '종점역 4번 승강장 (폐쇄)'), ('내용', '문 열림 표시가 꺼지지 않음'), ('', '현장을 확인할 것'), ('비고', '전원 차단 구역'))):
        y = 39 + i * 19
        if k: a = text(k, 'Galmuri9'); c.mask(a, '#8a7f5e', 13, y)
        b = text(v, 'Galmuri11'); c.mask(b, '#2c2a26' if i != 4 else R_[1], 42, y - 1); c.rect(40, y + 12, w - 60, 1, CR[2])
    c.rect(83, 0, 30, 9, S_[1]); c.rect(84, 1, 28, 7, S_[3]); c.rect(84, 1, 28, 1, S_[5]); X, Y = c.xy(w - 40, h - 25); d = np.hypot(X, Y); c.mask((d < 13) & (d > 11), R_[2]); t = text('관제', 'Galmuri9'); c.mask(t, R_[2], w - 40 - t.shape[1] / 2, h - 30); return c
def blank():
    """아무도 채우지 않은 작업 지시서"""
    w, h = 204, 152; c = Canvas(w, h); c.rect(6, 6, w - 12, h - 10, '#0a0e10'); c.rect(4, 3, w - 12, h - 10, CR[3]); c.rect(4, 3, w - 12, 25, R_[2]); c.rect(4, 3, w - 12, 1, R_[3]); t = text('작업 지시서', 'Galmuri11-Bold'); c.mask(t, CR[3], w / 2 - 2 - t.shape[1] / 2, 13); c.rect(4, 28, w - 12, 1, '#8e2a22')
    for i, k in enumerate(('담당', '장소', '내용', '', '비고')):
        y = 39 + i * 19
        if k: a = text(k, 'Galmuri9'); c.mask(a, '#8a7f5e', 13, y)
        c.rect(40, y + 12, w - 60, 1, CR[2])
    b = text('야간 전기반', 'Galmuri11'); c.mask(b, '#2c2a26', 42, 38); c.rect(83, 0, 30, 9, S_[1]); c.rect(84, 1, 28, 7, S_[3]); c.rect(84, 1, 28, 1, S_[5]); return c
def penned():
    """주인공이 손으로 적은 장소: 하부 수로. 획이 조금씩 기울고 굵기가 고르지 않다"""
    c = Canvas(86, 22); K = '#23407a'; L = lambda *P: [(c.line(*a, *b, K, 2.2)) for a, b in zip(P, P[1:])]
    L((4, 3), (10, 2)); L((2, 6), (13, 5)); [L((7 + 3.4 * np.cos(a), 11 + 3.2 * np.sin(a)), (7 + 3.4 * np.cos(a + .6), 11 + 3.2 * np.sin(a + .6))) for a in np.arange(0, 6.3, .6)]; L((16, 2), (16.6, 17)); L((16.4, 9), (20, 8.6))                                                  # 하
    L((25, 2), (25.4, 9)); L((34, 1.6), (33.8, 9)); L((25.2, 5.4), (34, 5)); L((25.4, 9), (33.8, 8.6)); L((22.6, 12.4), (37.4, 11.6)); L((30, 12), (30.4, 18.4))                      # 부
    L((54, 1.6), (47.6, 8.4)); L((53.6, 2.4), (60, 7.6)); L((45.6, 11.8), (62, 11)); L((53.6, 11.4), (54, 18.4))                                                                    # 수
    L((67, 2.4), (78, 2), (77.6, 5.4), (67.6, 6), (67.6, 9.4), (79, 8.8)); L((73, 9.4), (73.2, 13.4)); L((64.6, 14.4), (82, 13.4)); return c                                            # 로
def photo():
    """야간 전기반 단체 사진: 게임에 나오는 그림 그대로 세워 찍는다"""
    from people import hero; from folk import mate, chief; w, h = 176, 124; c = Canvas(w, h); c.rect(0, 0, w, h, OUT); c.rect(1, 1, w - 2, h - 2, WD[2]); c.rect(1, 1, w - 2, 1, WD[5]); c.rect(1, 1, 1, h - 2, WD[4]); c.rect(8, 8, w - 16, h - 16, CR[3]); c.rect(12, 12, w - 24, h - 36, '#41615f')
    from metro import train
    tr = train(True).a; x0, y0, x1, y1 = R(12), R(12), R(w - 12), R(h - 24); c.a[y0:y1 - 12, x0:x1] = np.where(tr[8:8 + y1 - 12 - y0, 60:60 + x1 - x0][..., 3:] > 0, tr[8:8 + y1 - 12 - y0, 60:60 + x1 - x0], c.a[y0:y1 - 12, x0:x1]); c.rect(12, h - 32, w - 24, 8, '#8a988a'); c.rect(12, h - 32, w - 24, 1, '#cfd6c0')
    c.a[y0:y1, x0:x1, :3] = (c.a[y0:y1, x0:x1, :3] * .62 + np.array((70, 62, 44)) * .5).clip(0, 255).astype(np.uint8)
    for cls, o, x in ((chief, chief.anims()['idle'][0], 40), (hero, hero.anims()['idle'][0], 84), (mate, dict(face=3), 118)):
        a = cls.draw(o)[0]; X_, Y_0 = R(x) - cls.OX, R(h - 27) - cls.OY; ys, xs = np.nonzero(a[..., 3]); Y1, X1 = ys + Y_0, xs + X_; ok = (Y1 >= y0) & (Y1 < y1) & (X1 >= x0) & (X1 < x1); c.a[Y1[ok], X1[ok]] = a[ys[ok], xs[ok]]
    t = text('야간 전기반', 'Galmuri9'); c.mask(t, '#5c5539', w / 2 - t.shape[1] / 2, h - 20.6); return c
def charger(plug):
    """동료의 사물함 안. 줄 끝의 초록 불"""
    w, h = 176, 118; c = Canvas(w, h); a = ['#1a2024', '#2a383e', '#3d535a', '#547078', '#7597a0', '#a4c0c4']; X, Y = c.xy(); c.rect(0, 0, w, h, a[0]); c.rect(6, 0, w - 12, h - 10, '#131a1e'); c.rect(6, 0, 10, h - 10, a[1]); c.rect(w - 16, 0, 10, h - 10, a[1]); c.rect(6, 0, 1, h, a[4]); c.rect(w - 7, 0, 1, h, a[2])
    c.rect(16, 22, w - 32, 4, a[3]); c.rect(16, 22, w - 32, 1, a[5]); c.rect(16, h - 20, w - 32, 10, a[2]); c.rect(16, h - 20, w - 32, 1, a[4])
    c.rect(28, 4, 34, 18, '#d8703a'); c.rect(28, 4, 34, 1, '#f69848'); c.rect(28, 11, 34, 4, '#d8dc80'); c.rect(74, 9, 24, 13, CR[2]); c.rect(74, 9, 24, 1, CR[3]); c.rect(77, 13, 16, 1, KH[1]); c.rect(77, 16, 12, 1, KH[1])                       # 개킨 조끼, 도시락
    m = (np.hypot(X - 128, Y - 21) < 13) & (Y < 22); c.mask(m, Y_[2]); c.mask(m & (np.hypot(X - 124, Y - 16) < 6), Y_[3]); c.rect(113, 20, 30, 2, Y_[1])
    c.rect(118, 54, 26, 34, CR[1]); c.rect(118, 54, 26, 1, CR[3]); c.rect(142, 55, 2, 33, CR[0]); [(np.hypot(X - 131, Y - y), c.mask(np.hypot(X - 131, Y - y) < 8, CR[3]), c.rect(127, y - 1, 2, 3, OUT), c.rect(133, y - 1, 2, 3, OUT)) for y in (64, 79)]     # 콘센트
    ph = [(30, 70), (72, 60), (78, 84), (36, 95)]; poly(c, [(28.6, 69), (72.8, 58.4), (79.8, 84.8), (35.2, 97)], OUT); poly(c, ph, '#2a2f3a'); poly(c, [(35, 71.5), (69, 63), (74, 82.6), (39.6, 91.6)], '#0e1418' if not plug else '#12302a'); c.line(30, 70, 72, 60, '#5b6474')         # 전화기
    if plug: c.line(47, 80, 54, 78, GR[2], 3); c.line(47, 80, 62, 76.4, GR[1], 1)
    end = (124, 79) if plug else (112, 97); P = smooth([(77 + (end[0] - 77) * t, 76 + (end[1] - 76) * t + np.sin(t * np.pi) * (22 if plug else 14)) for t in np.linspace(0, 1, 60)], 5)
    for w_, col in ((3, OUT), (1, '#e4e7df')): [c.line(*p, *q, col, w_) for p, q in zip(P, P[1:])]
    x, y = end; c.rect(x - 2, y - 7, 15, 14, OUT); c.rect(x - 1, y - 6, 13, 12, '#e4e7df'); c.rect(x - 1, y + 2, 13, 4, '#a9b3ac'); c.rect(x + 7, y - 3, 3, 3, GR[2] if plug else '#39414a')
    if not plug: c.rect(x + 13, y - 4, 5, 2, S_[4]); c.rect(x + 13, y + 2, 5, 2, S_[4])
    c.rect(0, 0, w, 1, OUT); c.frame(0, 0, w, h, OUT); return c

STRAW = ['#4a3216', '#9a6a26', '#d9a441', '#f2cf72', '#fff0b4']
def straw(f):
    """작업대에서 케우스에 낀 볏짚을 뺀다. f: 0 마디에 낀 볏짚을 집음 · 1 뽑아 듦 · 2 머리 밑의 것을 집음 · 3 뽑아 든 채 손이 멈춤(케우스가 올려다본다)"""
    from hands import Scene, Hand
    c = Canvas(W, H); X, Y = c.xy(); bench(c, X, Y, 0); d = np.hypot((X - 112) / 1.5, Y - 60); [c.mask(d < R_, k) for R_, k in ((56, '#5a3d2e'), (40, '#6b4a36'))]
    P = arc([(-20, 150, 0), (40, 142, 2), (84, 108, 4), (62, 62, 6), (104, 38, 8), (150, 62, 10), (140, 104, 12), (176, 122, 14), (206, 92, 16), (196, 58, 18)], 260); n = len(P)
    S = Scene(324, 189); st, sw = S.material(STL), S.material(STRAW); stick = lambda a, b, r=1.5: S.rod([V3(*a), V3(*b)], [r, r * .7], S.new(), S.new(), sw)
    for a, b in (((30, 26, -8), (58, 16, -8)), ((232, 30, -8), (266, 40, -8)), ((256, 150, -8), (292, 158, -8)), ((20, 92, -8), (32, 70, -8)), ((206, 152, -8), (236, 146, -8))): stick(a, b)          # 이미 뽑아 놓은 것
    scales(S, P, 7.2, st, .3)
    def stuck(k, a, l):
        """몸통의 마디 사이에 낀 볏짚. k: 몸의 어디, a: 뻗은 쪽(도), l: 길이"""
        q = P[int(k * (n - 1))]; u = np.array([np.cos(np.radians(a)), np.sin(np.radians(a)), .1]); stick(q - u * 13 + V3(0, 0, 9), q + u * l + V3(0, 0, 9))
    for k, a, l in ((.2, 200, 26), (.24, 170, 20), (.42, -140, 28), (.46, -100, 22), (.55, 160, 24)): stuck(k, a, l)
    if f < 1: stuck(.72, 62, 26)
    if f < 3: stuck(.86, 12, 30)
    a = S.bake(OUT); m = a[..., 3] > 0; c.a[m] = a[m]; x, y = P[-1][:2] / 1.5; snake_head(c, x + (-2, -3, 1, 4)[f], y - 3, (-118, -128, -72, -38)[f], 1, 1.08)
    # 엄지와 검지로 집은 손. at 은 집은 끝이 놓일 자리
    S = Scene(324, 189); gl, sl, sw = S.material(GLV), S.material(SLV), S.material(STRAW); at = V3(*((178, 146, 40), (204, 152, 40), (234, 106, 40), (232, 148, 40))[f]); fwd, up = (-.9, -.36, -.24), (.24, -.8, .55); held = f in (1, 3)
    mk = lambda S, o: Hand(S, o, fwd, up, 5.2, bend=((30, 74, 40), (36, 70, 40), (44, 72, 40), (52, 70, 40)), fan=(2, 0, -2, -4), thumb=((.8, .27, -.55), (.88, .02, -.48), (.9, -.06, -.42)), mat=gl, glove=.16, fore=((.86, .5, -.02), 30, 2.8, gl))
    o0 = mk(Scene(324, 189), V3(0, 0, 0)).w((11.2, 2.9, -6.1)); h = mk(S, at - o0); h.creases(GLV[1]); h.folds(h.band(3.4, 30, .55, sl, 1.08), SLV[1], ((6.4, -1.4, 3.2), (9.6, 2.6, -1.8), (13.4, -2, 3), (17.4, 2.8, -1.6), (21, -1.8, 3))); h.band(1.6, 3.5, .34, gl, 1.06)
    if held: u = V3(-.9, .3, 0) if f == 1 else V3(-.72, .69, 0); u /= np.linalg.norm(u); S.rod([at + u * 40 + V3(0, 0, 1), at - u * 4 + V3(0, 0, 1)], [1.5, 1.4], S.new(), S.new(), sw)
    a = S.bake(OUT); m = a[..., 3] > 0; c.a[m] = a[m]; c.rect(0, 0, W, 1, OUT); c.frame(0, 0, W, H, OUT); return c
def items(): return {**{f'straw{i}': straw(i) for i in range(4)}, **{f'staff{i}': staff(i) for i in range(9)}, **{f'wrist{i}': wrist(i) for i in range(4)}, 'orderBig': paper(), 'orderNew': blank(), 'orderPen': penned(), 'photoBig': photo(), 'charger1': charger(1), 'charger0': charger(0)}
