"""아스클레피오스의 강한 공격에 나오는 거대한 금빛 뱀. 침대 뒤 바닥을 꿰뚫고 천장 너머로 솟구친다.
몸통은 비늘 한 장 한 장을 원통에 두른 무늬 한 토막(세로로 이어진다)만 만들어 두고, 게임이 휜 길을 따라 한 줄씩 찍는다. 머리와 꼬리에는 몸통과 이어지는 비늘을 그대로 이어 그린다.
눈금은 도트, 위가 -. 등은 왼쪽, 배는 오른쪽이다. 빛은 왼쪽 위에서 온다"""
import numpy as np
from figure import *
from pix import rgb
GOLD = ['27201e', '4b3722', '72592e', '9c7638', 'c39446', 'e2b75e', 'f9db7e', 'fff3b8']          # 금빛 뱀(배관뱀, 보스의 뱀)과 같은 색에 중간색을 더했다
BELLY = ['27201e', '5e4427', '93703f', 'c29a5a', 'e4c581', 'f6e2a8', 'fff6d0']
MOUTH = ['2a0f12', '7a261d', 'c4432f', 'e5745a']; TOOTH = ['5c4c3c', 'c4b594', 'f0e8d2', 'ffffff']
R0, SV, SA, LEN = 74, 18, 27., 144                                              # 몸의 반지름, 비늘 한 줄의 높이와 너비, 무늬 한 토막의 길이
EDGE = np.radians(26)                                                           # 등과 배가 갈리는 자리
_rnd = np.random.default_rng(7).random((64, 64))
def light(th): return np.cos(th + np.radians(44))
def hide(X, V_, R):
    """원통에 두른 비늘. X = 가운데에서 옆으로, V_ = 머리에서 꼬리 쪽으로 잰 길이, R = 그 자리의 반지름. 돌려주는 값: (색 번호, 배인가)"""
    s = np.clip(X / R, -1, 1); th = np.arcsin(s); a = th * R0; T = np.full(X.shape, 2); on = np.zeros(X.shape, bool); H = 32.
    j0 = np.floor(V_ / SV).astype(int)
    for d in (2, 1, 0, -1):                                                     # 뒤에서 앞으로: 머리 쪽 비늘이 꼬리 쪽 비늘을 덮는다
        j = j0 - 1 + d - 0; j = j - 0
        t = (V_ - j * SV) / H; off = (j % 2) * .5; i = np.round(a / SA - off); da = a - (i + off) * SA; w = np.where(t < .34, SA * .53, SA * .53 * np.sqrt(np.clip(1 - ((t - .34) / .66) ** 2, 0, 1))); m = (t >= -.02) & (t < 1) & (np.abs(da) <= w)
        c = np.clip((i + off) * SA / R0, -1.45, 1.45); k = light(c); n = _rnd[(j % 8).astype(int), (i.astype(int) + 32) % 64]; tone = 1 + (k > .3) + (k > .52) + (k > .74) + (k > .93) - ((n > .84) & (k > .6))
        e = np.minimum(w - np.abs(da), (1 - t) * H * .8); q = tone + ((t > .3) & (t < .62) & (da < -SA * .1) & (e > 2.4) & (k > .3)).astype(int); q = np.where((da > SA * .16) & (t > .42), np.maximum(q - 1, 1), q); q = np.where(e < 1.5, np.maximum(tone - 2, 1), q); T = np.where(m, q, T); on |= m
    belly = th > EDGE; h = SV * 2.; v = V_ + 7 * np.sin((th - EDGE) * 1.9); u = (v % h) / h; k = light(th); b = 1 + (k > -.5) + (k > -.18) + (k > .06) + (k > .24); b = np.where(u < .16, np.minimum(b + 1, 6), b); b = np.where(u > .8, np.maximum(b - 1, 1), b); b = np.where(u > .925, np.maximum(b - 3, 1), b); b = np.where(th < EDGE + .055, 1, b)
    T = np.where(belly, b, T); T = np.where(np.abs(s) > .965, np.minimum(T, 1), T); return T, belly
def put(p, T, belly, m):
    for ramp, q in ((GOLD, m & ~belly), (BELLY, m & belly)): p.a[q, :3] = np.array([hx(c) for c in ramp], np.uint8)[T[q]]; p.a[q, 3] = 255
def trunk(p, y0, y1, half, v0=0, mid=lambda y: 0 * y):
    """y0 .. y1 줄의 몸통. half(y) = 반지름, v0 = 맨 위 줄이 무늬의 어디인가, mid(y) = 가운데가 옆으로 밀린 정도"""
    gy, gx = np.mgrid[:p.H, :p.W]; X = gx + .5 - p.OX; Y = gy + .5 - p.OY; R = np.maximum(half(Y), .01); X = X - mid(Y); m = (Y >= y0) & (Y < y1) & (np.abs(X) <= R); T, b = hide(X, Y - y0 + v0, R); T = p.calm(np.where(m, T, 0), m, 1); put(p, T, b, m); return m
def body():
    p = Paper(R0 * 2 + 6, LEN, R0 + 3, 0); trunk(p, 0, LEN, lambda y: np.full(y.shape, R0 - .5)); m = p.a[..., 3] > 0; e = np.zeros_like(m); e[:, 1:] |= m[:, :-1]; e[:, :-1] |= m[:, 1:]; e &= ~m; p.a[e] = (*hx(GOLD[0]), 255); return p, None
def tail():
    """꼬리: 맨 윗줄이 몸통에 이어지고 아래로 가늘어진다"""
    L = 330; p = Paper(R0 * 2 + 40, L + 6, R0 + 20, 0); trunk(p, 0, L, lambda y: (R0 - .5) * np.clip(1 - y / L, 0, 1) ** .78, 0, lambda y: 16 * np.sin(y / L * 4.4) * (y / L)); p.rim(GOLD[0]); p.a[0:1] = np.where(p.a[1:2, :, 3:] > 0, p.a[1:2], p.a[0:1]); return p, None

def head(jaw=0.):
    """머리. 코끝이 위를 본다. jaw = 입이 벌어진 정도(0..1). 맨 아랫줄(y = 0)이 몸통에 이어진다"""
    N = 96; L_IGHT = dict(light=(-.62, -.42, .66)); p = Paper(560, 440, 235, 440 - 1); f = V(0, -1); u = V(-1, 0); Q = lambda x, y: V(-y - 4, -x - N + 4); QS = lambda *P: [Q(*q) for q in P]                                    # x = 코끝 쪽, y = 정수리 쪽
    piv = (12., -38.); a = np.radians(-54 * jaw); turn = 90 - 54 * jaw
    def J(x, y): dx, dy = x - piv[0], y - piv[1]; return Q(piv[0] + dx * np.cos(a) - dy * np.sin(a), piv[1] + dx * np.sin(a) + dy * np.cos(a))
    JS = lambda *P: [J(*q) for q in P]
    # ── 목: 몸통과 같은 비늘. 머리 뒤에서 한 번 잘록해진다 ──
    trunk(p, -N - 30, 0, lambda y: R0 - .5 - 15 * np.clip(-y / N, 0, 1) ** 1.5, LEN * 2 - N - 30)
    # ── 아래턱 ──
    F = Flesh(p); F.lump(J(2, -40), 50, 30, turn, 0, 20, k=10); F.tube(JS((0, -44), (62, -52), (130, -52), (196, -44)), [(0, 29), (.35, 25), (.75, 20), (1, 15)], 0, k=10); F.lump(J(196, -42), 20, 15, turn, 0, 12, k=6)
    F.cord(JS((10, -36), (90, -34), (186, -34)), [(0, 4), (.6, 6), (1, 2)], 5, 1.)
    F.paint(BELLY[:6], GOLD[0], th=(.02, .2, .42, .64, .86), crease=(.7, 1.6), step=7., **L_IGHT)
    for i in range(7):                                                          # 턱 밑의 넓은 비늘
        x = 14 + i * 27; g = 1 - i * .05; M = p.a[..., 3] > 0; p.line(BELLY[1], *curve([J(x + 7, -40), J(x - 1, -54), J(x + 3, -52 - 26 * g)], 14), on=M)
    # ── 입 안 ──
    if jaw > .05:
        p.fill([Q(0, -30), Q(50, -20), Q(120, -18), Q(204, -20), *JS((196, -34), (130, -40), (60, -40), (8, -36))], MOUTH[0])
        p.fill([Q(6, -31), Q(50, -22), Q(120, -20), Q(166, -22), *JS((140, -38), (60, -38), (14, -34))], MOUTH[1])
        T_ = Flesh(p); T_.tube([Q(20, -32), Q(60, -26), Q(124, -24), Q(186, -23)], [(0, 7), (.5, 11), (1, 6)], 0, k=2); T_.paint(MOUTH[1:], MOUTH[0], th=(.3, .72), crease=None, **L_IGHT)
        T_ = Flesh(p); T_.tube(JS((26, -36), (76, -35), (136, -36)), [(0, 10), (.6, 11), (1, 6)], 0, k=2); T_.paint(MOUTH[1:], MOUTH[0], th=(.25, .62), crease=None, **L_IGHT)
        if jaw > .5: s = J(120, -30); e = J(196, -4); d = unit_(e - s); n = V(-d[1], d[0]); p.line(GOLD[0], s, e, w=7); p.line(MOUTH[2], s, e, w=4)
        for q in (e + d * 30 + n * 16, e + d * 33 - n * 11) if jaw > .5 else (): p.line(GOLD[0], e, q, w=5); p.line(MOUTH[2], e, q, w=2)                                       # 갈라진 혀
    def fang(b, t, w, bow=8): F = Flesh(p); m = mix(b, t, .5) + V(0, -1) * bow; F.tube([b, m, t], [(0, w), (.5, w * .72), (1, .6)], 0, k=1); F.paint(TOOTH, GOLD[0], th=(.2, .5, .8), crease=None, **L_IGHT)
    if jaw > .3:
        for x, l, w in ((186, 22, 5), (160, 15, 4), (134, 12, 3.4)): b = J(x, -36); fang(b, b + (J(x, -36 + l) - b), w, 1)
        fang(Q(192, -18), Q(176, -78), 9.5, 14); fang(Q(164, -19), Q(153, -54), 6, 7); fang(Q(138, -19), Q(131, -40), 4.4, 4)
    # ── 머리뼈: 뒤통수가 넓은 세모꼴, 주둥이는 뭉툭하다 ──
    F = Flesh(p); F.lump(Q(4, 14), 76, 68, 90, 0, 40, k=18); F.lump(Q(26, -10), 66, 36, 92, 4, 26, k=14); F.tube(QS((40, 20), (98, 17), (160, 11), (204, 5)), [(0, 56), (.35, 49), (.72, 39), (1, 31)], 0, k=18); F.lump(Q(206, 5), 30, 31, 90, 0, 24, k=12)
    F.cord(QS((-20, -36), (40, -31), (110, -26), (176, -23), (228, -14)), [(0, 5), (.5, 8), (1, 6)], 6)                                               # 윗입술
    F.cord(QS((36, 44), (72, 54), (112, 52), (148, 36)), [(0, 3), (.5, 13), (1, 3)], 7, 1.); F.dent(Q(98, 20), 26, 16, 98, 9); F.dent(Q(150, 6), 8, 6, 60, 9); F.dent(Q(219, 14), 6, 4, 60, 11)                                                          # 눈구멍, 열을 보는 구멍, 콧구멍
    M = F.paint(GOLD[:7], GOLD[0], th=(.0, .18, .38, .58, .78, .93), crease=(.8, 1.7), step=8., **L_IGHT)
    tint = lambda c: min(range(len(GOLD)), key=lambda k: np.abs(np.array(hx(GOLD[k])) - c.astype(int)).sum())
    for i in range(8): x = -2 + i * 27; p.line(GOLD[1], Q(x + 4, -20 + i * 1.2), Q(x, -40 + i * 2), on=M)                                                              # 입술 비늘의 금
    p.line(GOLD[1], *curve(QS((-20, -24), (40, -20), (110, -14), (176, -11), (226, -4)), 40), on=M)
    # 뒤통수와 뺨의 비늘: 뒤로 갈수록 몸통의 비늘과 같은 크기가 된다
    base = p.a.copy(); rows = [(x, y) for i, x in enumerate(range(-70, 84, 16)) for y in np.arange(-18 + (i % 2) * 11, 92, 22)]
    for x, y in sorted(rows, key=lambda q: q[0]):
        c = Q(x, y); X, Y = int(c[0]) + p.OX, int(c[1]) + p.OY
        if not (0 < X < p.W and 0 < Y < p.H and M[Y, X]) or np.hypot(x - 98, (y - 22) * 1.1) < 42 or x > 38 and y > 30: continue
        z = 1 - max(0, x) / 170; L_ = [Q(x + 6 * z, y + 10 * z), Q(x - 6 * z, y + 9 * z), Q(x - 14 * z, y), Q(x - 6 * z, y - 9 * z), Q(x + 6 * z, y - 10 * z)]; i = tint(base[Y, X, :3])
        p.line(GOLD[max(1, i - 2)], *curve(L_, 24), on=M)
        if i > 2: p.line(GOLD[min(7, i + 1)], Q(x + 2 * z, y + 6 * z), Q(x - 5 * z, y + 5 * z), w=2, on=M)
    for P in (QS((60, 82), (104, 64), (156, 44)), QS((134, 30), (156, 44), (180, 40)), QS((180, 40), (196, 18), (206, 2)), QS((206, 34), (212, 22), (226, 18)), QS((128, -8), (150, -4), (180, -6), (196, 18))): p.line(GOLD[2], *curve(P, 30), on=M)                 # 이마 판과 주둥이 판의 금
    # ── 눈 ──
    p.fill(QS((70, 22), (82, 38), (106, 40), (123, 26), (115, 12), (92, 9)), GOLD[0]); p.fill(QS((75, 22), (86, 35), (105, 36), (118, 25), (111, 14), (93, 12)), 'c9a800'); p.fill(QS((80, 25), (88, 34), (105, 35), (114, 26), (107, 20), (91, 19)), 'f6ec03'); p.fill(QS((88, 32), (99, 34), (97, 28), (88, 27)), 'fffbc0'); p.fill(QS((99, 37), (104, 37), (106, 25), (103, 11), (98, 11), (97, 25)), '1a1410')
    p.line(GOLD[1], *curve(QS((52, 30), (70, 41), (100, 44), (130, 32)), 30), w=2, on=M)                 # 눈을 덮는 비늘판의 그늘
    p.rim(GOLD[0]); return p, {'neck': (0, 0), 'nose': (float(Q(236, 0)[0]), float(Q(236, 0)[1])), 'eye': (float(Q(98, 22)[0]), float(Q(98, 22)[1]))}
def slab(p, x, y, w, h, a, thick, seed=0, glow=0):
    """들려 올라온 바닥판 한 장. (x, y) = 아래쪽이 박힌 자리, a = 누운 각도(90 이면 곧게 섰다), glow = 뱀 쪽에서 빛을 받는 정도"""
    r = np.random.default_rng(seed); d = U(a); n = V(d[1], -d[0]); q = lambda s, t: V(x, y) + d * s + n * t; j = lambda: r.uniform(-2.2, 2.2)
    face = [q(0, 0), q(0, w), q(h * .5 + j(), w + j()), q(h + j(), w * .82), q(h + j() - 3, w * .4), q(h + j(), 0)]; side = [q(0, 0), q(h * .98, 0), q(h * .96, -thick), q(0, -thick)]
    p.fill(side, '5a6a6c'); p.fill([q(0, -thick * .45), q(h * .97, -thick * .45), q(h * .96, -thick), q(0, -thick)], '36434a'); p.fill(face, '97a7a0'); p.fill([q(0, w * .55), q(0, w), q(h * .5, w), q(h * .8, w * .84), q(h * .6, w * .5)], '7f918c'); p.line('cdd8cc', q(1, .6), q(h * .98, .6)); p.line('5a6a6c', q(h * .34, 2), q(h * .42, w * .5), q(h * .3, w * .9))
    if glow: p.line('c39446', q(0, -thick), q(h * .96, -thick), w=2); p.line('f9db7e', q(h * .3, -thick), q(h * .8, -thick))
def rim(k):
    """뱀이 뚫고 나온 자리의 바닥. 0: 솟구치는 동안, 1: 뱀이 떠난 뒤 주저앉은 조각들. 오른쪽은 따로 그린 왼쪽을 뒤집어 놓는다(빛나는 쪽이 늘 뱀을 향한다)"""
    def half(n):
        p = Paper(270, 74, 135, 66); r = np.random.default_rng(3 + k * 5 + n)
        if not k: [slab(p, x, 2, w, h, a, t, i + n * 7, 1) for i, (x, w, h, a, t) in enumerate((((-100, 15, 24, 148, 5), (-82, 18, 42, 120, 6), (-58, 20, 24, 104, 5)), ((-104, 14, 20, 142, 5), (-86, 18, 32, 126, 6), (-62, 19, 34, 108, 5)))[n])]
        else: [slab(p, x, 0, w, h, a, 4, i + n * 7) for i, (x, w, h, a) in enumerate((((-74, 7, 34, 172), (-60, 6, 20, 166)), ((-70, 7, 26, 169), (-84, 6, 24, 175)))[n])]
        for i in range((12, 8)[k]):                                             # 작은 조각들
            x = r.uniform(-106, -4 if not k else -52); z = r.uniform(3, 7.4); y = 1; P = [(x - z, y), (x - z * .7, y - z * r.uniform(.6, 1.1)), (x + z * .2, y - z * r.uniform(.8, 1.3)), (x + z, y - z * .5), (x + z * .9, y)]; p.fill(P, ('5a6a6c', '7f918c', '36434a')[i % 3]); p.line('cdd8cc' if i % 3 == 1 else '97a7a0', P[1], P[2])
        return p
    p, q = half(0), half(1); p.a[:, 135:] = 0; q.a[:, 135:] = 0; p.a = np.maximum(p.a, q.a[:, ::-1]); p.rim('12181d'); p.a[p.OY + 1:] = 0; return p, None
def unit_(v): return v / max(np.hypot(*v), 1e-6)
class serpent:
    """몸통 한 토막(body), 머리(head), 꼬리(tail). 기준점은 몸통의 가운데이고, 머리는 아랫줄이, 꼬리는 윗줄이 몸통에 닿는다"""
    W, H, OX, OY = 560, 440, 235, 439
    def anims(): return dict(head=[('head', .3), ('head', .7), ('head', 1.)], body=[('body',)], tail=[('tail',)], rim=[('rim', 0), ('rim', 1)])
    def draw(o):
        p, q = globals()[o[0]](*o[1:])
        if o[0] == 'head': return p.a, q
        a = np.zeros((440, 560, 4), np.uint8); y = 439 - p.OY if o[0] == 'rim' else 0; a[y:y + p.H, 235 - p.OX:235 - p.OX + p.W] = p.a[:440 - y]; return a, None
if __name__ == '__main__':
    import sys
    from PIL import Image
    im = Image.new('RGBA', (1000, 760), (31, 58, 62, 255)); H = [head(j)[0].a for j in (0, 1.)]; b = body()[0].a; t = tail()[0].a
    for i, h in enumerate(H): im.alpha_composite(Image.fromarray(h[:, 100 if i == 0 else 100:]), (10 + i * 260, 10)); [im.alpha_composite(Image.fromarray(b), (10 + i * 260 + 135 - R0 - 3, 449 + k * LEN)) for k in range(2)]
    im.alpha_composite(Image.fromarray(b), (800, 10)); im.alpha_composite(Image.fromarray(b), (800, 10 + LEN)); im.alpha_composite(Image.fromarray(t), (800 - 17, 10 + 2 * LEN)); [im.alpha_composite(Image.fromarray(rim(k)[0].a), (520, 420 + k * 100)) for k in range(2)]; im.save(sys.argv[1])
