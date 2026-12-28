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
def snake_head(c, x, y, ang, eye, s=1.):
    """납작한 쇠머리. ang = 보는 방향(도)"""
    t = np.radians(ang); X, Y = c.xy(); u = ((X - x) * np.cos(t) + (Y - y) * np.sin(t)) / s; v = (-(X - x) * np.sin(t) + (Y - y) * np.cos(t)) / s; f = 1 if np.cos(t) >= -.2 else -1; v = v * f
    top = (u > -10) & (u < 15) & (v < 1.5) & (v > -7.6 + np.clip(u - 4, 0, 20) * .55); jaw = (u > -9) & (u < 12.5) & (v >= 1.5) & (v < 6.4 - np.clip(u - 2, 0, 20) * .4); m = top | jaw
    g = np.zeros_like(m); [g.__ior__(np.roll(m, (j, i), (0, 1))) for j in (-1, 0, 1) for i in (-1, 0, 1)]; c.mask(g, OUT); c.mask(top, '#8fa3aa'); c.mask(top & (v < -4.4 + np.clip(u - 4, 0, 20) * .5), '#dfeae6'); c.mask(top & (u < -5), '#5f7480'); c.mask(jaw, '#5f7480'); c.mask(jaw & (v > 4.2), '#36444e'); c.mask((np.abs(v - 1.5) < .5) & (u > -1) & (u < 13), OUT)
    e = np.hypot(u - 3.6, v + 2.2); c.mask(e < 2.3, OUT); c.mask(e < 1.6, '#2fc9b4' if eye else '#1a2a30'); 
    if eye: c.mask(np.hypot(u - 3, v + 2.8) < .7, '#eafff6')
def staff(f):
    """지팡이를 집어 든 순간. f: 0 닿기 전 · 1 손을 댐 · 2 자물쇠가 풀림 · 3 눈을 뜸 · 4 고개를 듦 · 5 팔로 옮겨 감 · 6 팔에 감김"""
    c = Canvas(W, H); X, Y = c.xy(); c.rect(0, 0, W, H, '#10181b'); [c.rect(0, y, W, 1, '#0b1113') for y in range(8, 84, 15)]; c.rect(0, 0, W, 6, '#0b1113')
    r = np.random.default_rng(4); c.rect(0, 86, W, 40, '#182023'); c.rect(0, 86, W, 1, '#2b3538')                                                                    # 자갈과 침목, 레일
    for x in range(-10, W, 46): poly(c, [(x + 6, 90), (x + 30, 90), (x + 34, 126), (x, 126)], '#33262480'[:7]); c.line(x + 6, 90, x + 30, 90, '#574239')
    for _ in range(150): x, y = r.integers(0, W * 1.5), r.integers(133, 186); c.dots(x, y, int(r.integers(3, 7)), 3, ['#222c2f', '#2b3538', '#3a464a'][int(r.integers(0, 3))])
    c.rect(0, 100, W, 7, S_[1]); c.rect(0, 100, W, 2, S_[4]); c.rect(0, 100, W, 1, S_[5]); c.rect(0, 107, W, 2, OUT)
    if f >= 2: d = np.hypot((X - 118) / 1.5, Y - 62); [c.mask((d < R_) & (Y < 86), k) for R_, k in ((50, '#13262b'), (34, '#17363b'))]
    y0 = 62; ph = lambda x: (x - 20) / 30 * np.pi; amp = 13; open_ = ease((f - 1) / 1.)
    k = [0, 0, 0, 0, .35, .8, 1][f]; keep = 112 - 100 * ease((k - .3) / .7) if f >= 4 else 178                                                       # 앞 뱀이 지팡이에 남은 끝자리
    xs = np.linspace(26, max(26, keep), 160)
    def coil(side, front, xs): return [(x, y0 + side * np.sin(ph(x)) * amp) for x in xs], [side * np.cos(ph(x)) > 0 for x in xs]
    def strands(xs, side, want):
        P, F = coil(side, 1, xs); run = []
        for p, q in zip(P, F):
            if q == want: run.append(p)
            elif run:
                if len(run) > 1: beads(c, run, 4.4, back=not want)
                run = []
        if len(run) > 1: beads(c, run, 4.4, back=not want)
    if f < 6: strands(xs, 1, False)
    if f < 4: strands(xs, -1, False)
    c.rect(8, y0 - 5.4, 178, 11, OUT); c.rect(8, y0 - 4.4, 178, 9, Y_[1]); c.rect(8, y0 - 4.4, 178, 5, Y_[2]); c.rect(8, y0 - 3.4, 178, 2, Y_[3]); c.rect(8, y0 - 3.4, 178, 1, '#fff3c4'); [c.rect(x, y0 - 4.4, 2, 9, Y_[0]) for x in (14, 20, 168, 174)]
    X0, Y0 = 194, y0; d = np.hypot(X - X0, Y - Y0); c.mask(d < 11, OUT); c.mask(d < 10, Y_[2]); c.mask((d < 10) & (Y > Y0 + 4), Y_[1]); c.mask(np.hypot(X - X0 + 3, Y - Y0 + 4) < 3.4, '#fff3c4')
    for s in (-1, 1):                                                                 # 날개
        for i in range(4): a = 24 - i * 5; poly(c, [(178 - i * 5, y0 + s * 5), (186 - i * 5, y0 + s * 5), (192 - i * 9 , y0 + s * (12 + a)), (184 - i * 9, y0 + s * (12 + a - 3))], OUT); poly(c, [(179 - i * 5, y0 + s * 5), (185 - i * 5, y0 + s * 5), (190.6 - i * 9, y0 + s * (11 + a)), (185 - i * 9, y0 + s * (11 + a - 3))], ['#efe9cf', '#cfc9ac', '#efe9cf', '#cfc9ac'][i])
    if f < 6: strands(xs, 1, True)
    if f < 4: strands(xs, -1, True)
    # 자물쇠: 가운데를 죄고 있는 고리. 풀리면 위아래로 벌어진다
    g = open_ * 7; L = 104
    for s in (-1, 1):
        yy = y0 + s * g; a, b = (yy - 17, yy) if s < 0 else (yy, yy + 17); c.rect(L - 15, a - 1, 30, 19, OUT); c.rect(L - 14, a, 28, 17, S_[2]); c.rect(L - 14, a, 28, 1, S_[5]); c.rect(L - 14, a, 2, 17, S_[4]); c.rect(L + 11, a, 3, 17, S_[1]); c.rect(L - 10, a + 5, 20, 7, S_[1]); c.rect(L - 10, a + 5, 20, 1, S_[0]); [c.rect(L - 12 + i * 23, a + (2 if s < 0 else 13), 2, 2, S_[5]) for i in (0, 1)]
    if f < 2: d = np.hypot(X - L, Y - y0); c.mask(d < 7.6, OUT); c.mask(d < 6.6, Y_[2]); c.mask((d < 6.6) & (Y < y0 - 3), Y_[3]); c.rect(L - 1, y0 - 3, 3, 7, OUT)
    else: [c.line(L + a * 4, y0 + b * 4, L + a * 13, y0 + b * 11, '#9ff5e6') for a, b in ((-1, -.3), (1, .3), (-.8, .5), (.9, -.5))] if f == 2 else None
    if f == 2: d = np.hypot(X - L, Y - y0); c.mask(d < 5, '#eafff6'); 
    # 오른손: 아래에서 올라와 자물쇠에 닿는다
    hx, hy = [(150, 118), (116, 78), (118, 80), (122, 84), (124, 86), (122, 86), (118, 84)][f]
    if f == 6: arm_wrap(c, hx, hy)
    else:
        forearm(c, hx, hy); fingers(c, hx, hy, f in (1, 2))
        if f == 3: snake_head(c, 86, y0 - 24, -160, 1)
        if f < 3: snake_head(c, 88, y0 - 19, 170, 0, .92)
        if f == 4: P = [(112, y0 + 8)] + [(112 + t * 6 - np.sin(t * 2.2) * 14, y0 + 6 - t * 26) for t in np.linspace(.1, 1.55, 30)]; beads(c, P, 4.6); snake_head(c, P[-1][0] + 7, P[-1][1] - 3, 25, 1)
        if f == 5: P = [(70, y0 + 4), (88, y0 - 12), (108, y0 - 22), (128, y0 - 12), (142, y0 + 8), (152, y0 + 30), (150, y0 + 44)]; T_ = np.linspace(0, 6, 80); q = np.array(P, float); P = [(np.interp(t, range(7), q[:, 0]) , np.interp(t, range(7), q[:, 1])) for t in T_]; P = smooth(P); beads(c, P, 4.6); snake_head(c, P[-1][0] - 1, P[-1][1] + 3, 100, 1)
    c.rect(0, 0, W, 1, OUT); return c
def smooth(P, n=9):
    a = np.array(P); k = np.ones(n) / n; b = np.pad(a, ((n // 2, n // 2), (0, 0)), 'edge'); return np.c_[np.convolve(b[:, 0], k, 'valid'), np.convolve(b[:, 1], k, 'valid')]
def forearm(c, hx, hy):
    ex, ey = 204, 176; dx, dy = ex - hx, ey - hy; L = np.hypot(dx, dy); u = (dx / L, dy / L); n = (-u[1], u[0]); at = lambda a, b: (hx + u[0] * a + n[0] * b, hy + u[1] * a + n[1] * b)
    poly(c, [at(26, -15), at(L, -22), at(L, 22), at(26, 15)], OUT); poly(c, [at(27, -14), at(L, -21), at(L, 21), at(27, 14)], SL[2]); poly(c, [at(27, 5), at(L, 8), at(L, 21), at(27, 14)], SL[1]); poly(c, [at(27, -14), at(L, -21), at(L, -15), at(27, -9)], SL[3]); [poly(c, [at(a, -4), at(a + 5, 12), at(a + 2, 13), at(a - 2, -3)], SL[1]) for a in (42, 58)]
    poly(c, [at(16, -14.6), at(31, -16.6), at(31, 16.6), at(16, 14.6)], OUT); poly(c, [at(17, -13.6), at(30, -15.6), at(30, 15.6), at(17, 13.6)], GV[2]); poly(c, [at(17, 4), at(30, 5), at(30, 15.6), at(17, 13.6)], GV[1]); poly(c, [at(17, -13.6), at(30, -15.6), at(30, -11), at(17, -9.6)], GV[4]); poly(c, [at(26, -15), at(28, -15.2), at(28, 15.2), at(26, 15)], GV[1])
def fingers(c, hx, hy, grip):
    """장갑 낀 손. 손바닥과 손가락은 한 덩어리다: 손가락 사이는 마디부터 어두운 골로만 갈라지고, 검은 외곽선은 손 전체에 한 번만 두른다. grip: 엄지와 검지로 집는다"""
    X, Y = c.xy(); X = X - hx; Y = Y - hy; ax, ay = 204 - hx, 176 - hy; L = np.hypot(ax, ay); ux, uy = ax / L, ay / L; along = X * ux + Y * uy; across = -X * uy + Y * ux
    def chain(P, R_, n=22):
        """굵기가 변하는 마디 줄. (가장자리까지의 거리, 뿌리 0 → 끝 1, 위아래 -1..1)"""
        best, uu, vv = np.full(X.shape, 99.), np.zeros(X.shape), np.zeros(X.shape); m = len(P) - 1
        for k in range(m):
            for t in np.linspace(0, 1, n):
                x, y, r = P[k][0] + (P[k + 1][0] - P[k][0]) * t, P[k][1] + (P[k + 1][1] - P[k][1]) * t, R_[k] + (R_[k + 1] - R_[k]) * t
                d = np.hypot(X - x, Y - y) - r; q = d < best; best = np.where(q, d, best); uu = np.where(q, (k + t) / m, uu); vv = np.where(q, (Y - y) / r, vv)
        return best, uu, vv
    pd = np.minimum(np.hypot(X - 4, Y - 1) - 12.6, np.hypot(X - 5, Y - 9) - 13.2); w, _, _ = chain([(5, 5), (ux * 24, uy * 24)], (13.6, 12.2)); palm = (np.minimum(pd, w) < 0) & (along < 20); all_ = palm.copy()
    paint = c.mask; paint(palm, GV[2]); paint(palm & (across > 5.5 + np.clip(along, 0, 20) * .1), GV[1]); paint(palm & (across < -7.4), GV[3])
    if grip: F = [([(3, 17), (-9, 17), (-10, 23)], (5.6, 4.6, 3.6)), ([(-3, 11), (-17, 9), (-18, 17)], (6., 5., 3.9)), ([(-4, 4), (-19, 0), (-21, 9)], (6.4, 5.2, 4.1)), ([(-2, -3), (-15, -10), (-20, -1)], (6.4, 5.2, 4.1)), ([(8, -4), (1, -19), (-9, -18)], (9., 5.4, 4.2))]
    else: F = [([(3, 17), (-9, 18), (-19, 20)], (5.6, 4.6, 3.5)), ([(-3, 11), (-17, 9.6), (-28, 13)], (6., 5., 3.8)), ([(-4, 4), (-19, 1), (-32, 4)], (6.4, 5.2, 3.9)), ([(-2, -3), (-16, -8.4), (-29, -6)], (6.4, 5.2, 3.9)), ([(8, -4), (0, -17), (-6, -29)], (9., 5.6, 4.1))]
    for i, (P, r) in enumerate(F):
        d, u, v = chain(P, r); on = d < 0; root = .3 if i < 4 else .34; paint((d >= 0) & (d < 1.1) & (u > root) & all_, GV[0]); paint(on & (~all_ | (u > (.14 if i < 4 else .2))), GV[2]); all_ |= on; paint(on & (v > .42) & (u > root), GV[1]); paint(on & (v < -.12) & (v > -.72) & (u > .2) & (u < .94), GV[3])
        paint(on & (v < -.3) & (v > -.66) & (np.abs(u - .5) < .07), GV[4]); paint(on & (np.abs(u - .74) < .018) & (v > -.5), GV[1])                                    # 마디: 불거진 관절과 끝마디 주름
    ring = np.zeros_like(all_); [ring.__ior__(np.roll(all_, (j, i), (0, 1))) for j in (-1, 0, 1) for i in (-1, 0, 1)]; ring &= ~all_; wrist = (along > 14) & (np.abs(across) < 13.4); paint(ring & ~wrist, OUT); paint(ring & wrist, GV[1])
    for a0 in (13.2, 16.4): paint(all_ & (np.abs(along - a0 - across * across * .012) < .42) & (across > -8) & (across < 9), GV[1])                                                  # 손목 주름
def arm_wrap(c, hx, hy):
    """팔뚝을 휘감은 뱀"""
    ex, ey = 204, 176; dx, dy = ex - hx, ey - hy; L = np.hypot(dx, dy); u = np.array((dx / L, dy / L)); n = np.array((-u[1], u[0])); path = [np.array((hx, hy)) + u * a + n * np.cos((a - 20) / 13 * np.pi) * 18 for a in np.linspace(24, 100, 260)]; fr = [np.sin((a - 20) / 13 * np.pi) > 0 for a in np.linspace(24, 100, 260)]
    def part(want):
        run = []
        for p, q in list(zip(path, fr)) + [(None, not want)]:
            if q == want and p is not None: run.append(p)
            elif len(run) > 1: beads(c, run, 4.6, back=not want); run = []
            else: run = []
    part(False); forearm(c, hx, hy); fingers(c, hx, hy, 0); part(True); a, b = path[0], path[0] - u * 6 - n * 10; P = smooth([a + (b - a) * t for t in np.linspace(0, 1, 12)] , 3); beads(c, P, 4.6); snake_head(c, b[0] - 2, b[1] - 3, -150, 1)

def paper():
    """작업 지시서"""
    w, h = 204, 152; c = Canvas(w, h); c.rect(6, 6, w - 12, h - 10, '#0a0e10'); c.rect(4, 3, w - 12, h - 10, CR[3]); c.rect(4, 3, w - 12, 25, R_[2]); c.rect(4, 3, w - 12, 1, R_[3]); t = text('작업 지시서', 'Galmuri11-Bold'); c.mask(t, CR[3], w / 2 - 2 - t.shape[1] / 2, 13); c.rect(4, 28, w - 12, 1, '#8e2a22')
    for i, (k, v) in enumerate((('담당', '야간 전기반'), ('장소', '종점역 4번 승강장 (폐쇄)'), ('내용', '문 열림 표시가 꺼지지 않음'), ('', '현장을 확인할 것'), ('비고', '전원 차단 구역'))):
        y = 39 + i * 19
        if k: a = text(k, 'Galmuri9'); c.mask(a, '#8a7f5e', 13, y)
        b = text(v, 'Galmuri11'); c.mask(b, '#2c2a26' if i != 4 else R_[1], 42, y - 1); c.rect(40, y + 12, w - 60, 1, CR[2])
    c.rect(83, 0, 30, 9, S_[1]); c.rect(84, 1, 28, 7, S_[3]); c.rect(84, 1, 28, 1, S_[5]); X, Y = c.xy(w - 40, h - 25); d = np.hypot(X, Y); c.mask((d < 13) & (d > 11), R_[2]); t = text('관제', 'Galmuri9'); c.mask(t, R_[2], w - 40 - t.shape[1] / 2, h - 30); return c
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

def items(): return {**{f'staff{i}': staff(i) for i in range(7)}, 'orderBig': paper(), 'photoBig': photo(), 'charger1': charger(1), 'charger0': charger(0)}
