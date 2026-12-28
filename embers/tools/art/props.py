"""소품 · 이펙트 · UI 그림"""
import numpy as np
from PIL import Image, ImageDraw
from pix import *


def aircon():
    c = Canvas(24, 18); c.rect(1, 1, 22, 14, K[4]); c.rect(1, 1, 22, 1, '#a9c4ba'); c.rect(20, 1, 3, 14, K[3]); X, Y = c.xy(9, 8); d = np.hypot(X, Y)
    c.mask(d < 6, K[1]); c.mask((d < 5) & (np.abs(X * Y) < 5), K[3]); c.mask((d < 5.9) & (d > 5), K[2]); c.rect(3, 15, 3, 2, K[2]); c.rect(17, 15, 3, 2, K[2]); return c.outline()

# ───── 이펙트 ───── 반투명이나 점무늬 없이, 색과 모양만으로 사라진다
def slash(a0, a1, r0, r1, sq, n=5, W=176, H=136):
    """쇠뱀을 a0→a1 (도, 앞=0 위=90) 로 휘두른 궤적. 바깥 줄은 뱀의 마디, 안쪽은 전류가 남긴 잔상"""
    out = []; c = Canvas(W, H); X, Y = c.xy(W / 2 - .5, H / 2 - .5); Y = -Y / sq; r = np.hypot(X, Y); a = np.degrees(np.arctan2(Y, X)); d = 1 if a1 > a0 else -1; span = abs(a1 - a0)
    u = ((a - a0) * d) % 360; u = np.where(u > 340, u - 360, u) / span; lane = np.clip(((r1 - r) / 3.2).astype(int), 0, 9); lag = np.array([0, .16, .05, .22, .1, .28, .14, .32, .2, .36])[lane]          # 줄마다 꼬리 길이가 다르다
    for f in range(n):
        c = Canvas(W, H); hd = min(1.0, .6 + f * .3); tl = max(0, (f - .4) * .24) + lag * (.4 + f * .28); on = (u >= tl) & (u <= hd); w = np.clip(u / hd, 0, 1); th = (r1 - r0) * np.sin(w * np.pi * .9 + .15) ** .8 * (1 - f * .15); e = (r1 - r) / np.maximum(th, .5); m = on & (e >= 0)
        for lim, col in (((1, '#12525a'), (.74, '#1f8f8c'), (.46, '#6fe0cc'), (.24, '#eafff6')), ((1, '#12525a'), (.78, '#1f8f8c'), (.46, '#6fe0cc'), (.2, '#eafff6')), ((.9, '#12525a'), (.6, '#1f8f8c'), (.28, '#6fe0cc')), ((.7, '#12525a'), (.36, '#1f8f8c')), ((.5, '#12525a'),))[f]: c.mask(m & (e < lim), col)
        if f < 4:
            band = (u >= max(0, (f - .4) * .26)) & (u <= hd) & (r <= r1 + 2) & (r >= r1 - 3) & (u > .05); seg = np.floor(u * span * r1 / 57.3 / 4.4).astype(int); gap = u * span * r1 / 57.3 / 4.4 % 1 < .22; core = (r < r1 + 1.3) & (r > r1 - 2.3)
            c.mask(band, '#0a1014'); c.mask(band & core & ~gap, '#7f959c'); c.mask(band & core & ~gap & (r > r1 - .4), '#dfeae6'); hx, hy = np.cos(np.radians(a0 + d * span * hd)) * r1, np.sin(np.radians(a0 + d * span * hd)) * r1; q = np.hypot(X - hx, (Y - hy) * sq)
            c.mask(q < 5.4, '#0a1014'); c.mask(q < 4.6, '#a3b8bd'); c.mask((q < 4) & (Y > hy), '#eef6ee'); c.mask(q < 1.5, '#2fc9b4')
        out.append(c)
    return out

def spark():
    out = []
    for f in range(4):
        c = Canvas(48, 48); r = np.random.default_rng(2)
        for i in range(9):
            a = i / 9 * 6.283 + .3; L = 13 + int(r.integers(0, 10)); s0, s1 = L * [0, .35, .7, .92][f], L * [.7, 1, 1.05, 1.06][f]; p = [(24 + np.cos(a) * q, 24 + np.sin(a) * q) for q in (s0, s1)]
            c.line(*p[0], *p[1], ['#7fe8d6', '#7fe8d6', '#1f8f8c', '#12525a'][f], 3 - (f > 1)); c.line(*p[0], *p[1], ['#ffffff', '#eafff6', '#7fe8d6', '#1f8f8c'][f])
        X, Y = c.xy(24, 24); d = np.minimum(np.abs(X) + np.abs(Y) * 2.6, np.abs(X) * 2.6 + np.abs(Y))
        if f < 2: c.mask(d < 17 - f * 6, '#7fe8d6'); c.mask(d < 13 - f * 6, '#ffffff')
        out.append(c)
    return out

def dust():
    out = []
    for f in range(5):
        c = Canvas(30, 16); X, Y = c.xy(); puff = [(15 + s * (3 + i * 3.4 + f * (1.6 + i * .5)), 13 - f * (.7 + i * .25), 3.4 - i * .5 - max(0, f - 1) * .85) for s in (-1, 1) for i in range(3)]
        for x, y, q in puff: c.mask(np.hypot(X - x, Y - y) < q, N[5])
        for x, y, q in puff: c.mask(np.hypot(X - x + .4, Y - y + .8) < q - .9, N[7])
        out.append(c)
    return out

SIGN = dict(R=('#2a0b10', '#7c1a1e', '#c5341f', '#ff6a44', '#ffe1b0'), V=('#161226', '#3b3358', '#6f639c', '#a99be0', '#f0eaff'))
def sign(k, W=76, H=26, rx=33, ry=9.6):
    """나올 자리: 바닥에 찍힌 검표 도장. 0-2 펴짐, 3-6 돌아감(반복), 7 터짐 (도트 단위)"""
    out = []; S = SIGN[k]; g = rx / 33; e = ry / 9.6
    for f in range(8):
        c = Canvas(W / U, H / U); X, Y = np.meshgrid(np.arange(W) - W / 2 + .5, np.arange(H) - H / 2 + .5); q = [.35, .8, 1.06, 1, 1, 1, 1, 1.12][f]; ph = max(0, f - 3) / 4 if f < 7 else 0; a = np.arctan2(Y / ry, X / rx) / (2 * np.pi) + .5
        oval = lambda rx, ry: (X / (rx * q)) ** 2 + (Y / (ry * q)) ** 2 < 1; band = lambda rx, ry, tx, ty: oval(rx, ry) & ~oval(rx - tx / q, ry - ty / q)
        if f < 7: c.mask(oval(rx, ry), S[0])
        c.mask(band(rx + 1, ry + .8, 5 * g, 2.6 * e), S[1]); on = (a * 8 + ph) % 1 < .62; c.mask(band(rx, ry, 2.6, 1.3), S[2]); c.mask(band(rx, ry, 2.6, 1.3) & on, S[3 if f < 7 else 4])
        if 0 < f < 7: c.mask(band(27 * g, 7.4 * e, 6 * g, 1.8 * e) & ((a * 16 + ph) % 1 < .3), S[2]); c.mask(band(20 * g, 5.4 * e, 2.4, 1.2) & ((a * 6 - ph) % 1 < .5), S[4]); c.mask(np.abs(X) / 7 + np.abs(Y) / 2.6 < 1, S[2]); c.mask(np.abs(X) / 4 + np.abs(Y) / 1.6 < 1, S[4])
        out.append(c)
    return out
def beam(k, W=56, H=112):
    """나올 자리 위의 빛기둥. 0-1 솟음, 2-5 흐름(반복), 6 꺼짐. 끊어진 줄이 위로 흘러간다"""
    out = []; S = SIGN[k]; r = np.random.default_rng(5); lines = [(round(x * W / 56), int(r.integers(0, 28)), int(r.integers(8, 15))) for x in ((3, 9, 16, 24, 33, 40, 47, 52) if W > 50 else (3, 12, 22, 32, 42, 52))]
    for f in range(7):
        c = Canvas(W / U, H / U); h = [34, 78, 108, 108, 108, 108, 100][f]; step = max(0, f - 2) * 7
        if f < 6:
            for i, (m, al) in enumerate(((0, 40), (5, 34), (12, 40))): [c.dots(m, H - h * (j + 1) / 4 - (4 if j == 0 else 0), W - m * 2, h / 4 + 1, S[1 + (i > 0)], int(al * (4 - j) / 2.2)) for j in range(4)]
        for i, (x, o, n) in enumerate(lines):
            for y in range(-28, 140, 28):
                Y = H - (y + o + step); top = Y - n; edge = 6 * abs(x - W / 2) / (W / 2)                             # 바닥 고리의 앞뒤를 따라 밑단이 둥글다
                if f == 6: n2 = 3; top = Y - n2
                else: n2 = n
                if top > H - h and Y < H - 6 + edge: c.dots(x, top, 2 if i % 3 else 1, n2, S[4] if i % 4 == 1 else S[3], 255 if top > H - h * .55 else 170)
        out.append(c)
    return out

def mote():
    out = []
    for f in range(4):
        c = Canvas(8, 8); s = [3.0, 2.4, 1.7, 2.4][f]; X, Y = c.xy(3.5, 3.5); d = np.abs(X) + np.abs(Y); c.mask(d <= s + .8, '#1f8f8c'); c.mask(d <= s, '#5fd8c4'); c.mask(d <= s - 1.3, '#eafff6'); out.append(c)
    return out

# ───── 로고 · HUD ─────
GLYPH = {'E': [[(0, 0), (30, 0), (27, 11), (12, 11), (12, 20), (24, 20), (22, 30), (12, 30), (12, 41), (30, 41), (33, 52), (0, 52)]],
         'M': [[(0, 0), (13, 0), (22, 18), (31, 0), (44, 0), (44, 52), (32, 52), (32, 22), (24, 38), (20, 38), (12, 22), (12, 52), (0, 52)]],
         'B': [[(0, 0), (25, 0), (33, 8), (33, 19), (27, 25), (35, 32), (35, 44), (27, 52), (0, 52)], [(12, 10), (20, 10), (22, 12), (22, 18), (20, 20), (12, 20)], [(12, 30), (21, 30), (23, 32), (23, 39), (21, 41), (12, 41)]],
         'R': [[(0, 0), (25, 0), (33, 8), (33, 23), (26, 30), (36, 52), (23, 52), (15, 32), (12, 32), (12, 52), (0, 52)], [(12, 10), (20, 10), (22, 12), (22, 20), (20, 22), (12, 22)]],
         'S': [[(8, 0), (32, 0), (29, 11), (13, 11), (12, 13), (12, 18), (14, 20), (26, 20), (34, 28), (34, 44), (26, 52), (2, 52), (0, 41), (20, 41), (22, 39), (22, 33), (20, 31), (8, 31), (0, 23), (0, 8)]]}
def logo():
    """EMBERS: 위는 식은 쇠, 아래로 갈수록 달아오른 쇠"""
    x = 6; im = Image.new('1', (276, 82)); d = ImageDraw.Draw(im)
    for ch in 'EMBERS': g = GLYPH[ch]; [d.polygon([(x + a, 8 + b) for a, b in p], fill=int(k == 0)) for k, p in enumerate(g)]; x += max(a for a, _ in g[0]) + 8
    im = im.crop((0, 0, x, 82)); g = np.array(im); h, w = g.shape; c = Canvas(w / U, h / U); sh = lambda m, dx, dy: np.roll(np.roll(m, dy, 0), dx, 1); Y, X = np.mgrid[:h, :w]
    thick = g.copy()
    for k in range(1, 6): thick |= sh(g, k // 2, k)
    c.mask(thick, '#2a1416'); c.mask(thick & ~sh(thick, 0, -2) & ~g, '#5a1d1c'); wave = lambda s: (np.sin(X * .21 + s) + np.sin(X * .083 + s * 2)) * 1.6
    for y0, col in ((0, '#8d8a8c'), (17, '#6d6468'), (27, '#5a3f42'), (34, '#7c2a22'), (40, '#b63f22'), (46, '#e2662a'), (52, '#ffa14a'), (57, '#ffd982')): c.mask(g & (Y >= y0 + wave(y0)), col)
    lit = g & ~sh(g, 1, 1); dark = g & ~sh(g, -1, -1); c.mask(dark, '#2a1416'); c.mask(lit & (Y < 26), '#e8e4dc'); c.mask(lit & (Y >= 26) & (Y < 42), '#c8705a'); c.mask(lit & (Y >= 42), '#ffe9b0')
    r = np.random.default_rng(8)
    for x0, y0, n, s in ((20, 60, 22, 1), (66, 56, 26, -1), (118, 60, 20, 1), (158, 60, 26, -1), (196, 60, 24, 1), (240, 60, 26, -1)):          # 아래에서 타고 오르는 균열
        px, py = x0, y0
        for i in range(n):
            if 0 <= py < h and 0 <= px < w and g[py, px]: c.dots(px, py, 1, 1, '#fff3c4' if i < n * .5 else '#ffa14a'); c.dots(px + s, py, 1, 1, '#ffb84a' if i < n * .5 else '#b63f22') if g[py, min(w - 1, px + s)] else None
            py -= 1; px += int(r.integers(0, 2)) * (s if i % 7 < 4 else -s)
    return c.outline('#070508')

def hud():
    """체력 막대: 용접면과 불빛 세 칸 (도트 단위)"""
    c = Canvas(134, 32); d = c.dots; d(36, 10, 160, 16, OUT); d(37, 11, 158, 14, '#5f7480'); d(37, 11, 158, 1, '#a3b8bd'); d(38, 12, 156, 12, '#0b1417'); d(40, 14, 152, 8, '#10191c')
    X, Y = np.meshgrid(np.arange(c.W) - 22.5, np.arange(c.H) - 23.5); f = lambda q: (np.abs(X) < 18 - q) & (np.abs(Y) < 22 - q) & (np.abs(X) + np.abs(Y) < 33 - q)
    c.mask(f(0), OUT); c.mask(f(1), '#2a2326'); c.mask(f(2), '#453c41'); c.mask(f(2) & (Y < -11), '#5d5559'); c.mask(f(1) & ~f(2) & (Y + X < 0), '#8d8a8c'); c.mask(f(2) & (X > 10), '#332b2f'); c.mask(f(2) & (Y > 12), '#332b2f')
    d(9, 17, 28, 10, OUT); d(10, 18, 26, 8, '#071416'); d(10, 18, 26, 1, '#12343a'); d(9, 28, 28, 1, '#77747a'); [d(14 + i * 6, 34, 4, 1, OUT) for i in range(3)]; [d(14 + i * 6, 37, 4, 1, OUT) for i in range(3)]; [d(x, y, 2, 2, '#a3a0a4') for x, y in ((11, 11), (32, 11), (11, 33), (32, 33))]
    return c

# ───── 보스 체력 막대 ───── 얼굴과 집게는 보스 원본의 픽셀 그대로, 2페이즈에는 보스와 같은 색으로 갈아입는다
def bossbar():
    import janus as J
    def sheet(a): c = Canvas(a.shape[1] / U, a.shape[0] / U); c.a = a; c.W, c.H = a.shape[1], a.shape[0]; return c
    crop = lambda a: a[np.nonzero(a[..., 3])[0].min():np.nonzero(a[..., 3])[0].max() + 1, np.nonzero(a[..., 3])[1].min():np.nonzero(a[..., 3])[1].max() + 1]
    def face(hot):
        """역 시계 앞의 두 얼굴"""
        W, H = 105, 42; a = np.zeros((H, W, 4), np.uint8); X, Y = np.meshgrid(np.arange(W) - 52, np.arange(H) - 24); d = np.hypot(X, Y); put = lambda m, c: a.__setitem__(m, (*c, 255))
        dial, tick = ((150, 46, 44), J.K) if hot else ((116, 138, 126), J.K)
        for q, c in ((0, J.K), (1, J.G)): put((np.abs(X) < 52 - q * 2) & (Y > np.abs(X) * .3 - 2.6 + q) & (Y < 17 - q), c)                 # 막대 위로 내려오는 받침
        put((np.abs(X) < 49) & (np.abs(Y - np.abs(X) * .3 + 1) < .5), J.L_); put((np.abs(X) < 50) & (Y > 11) & (Y < 16), J.g_); [put((np.abs(X - s * r) < 1.1) & (np.abs(Y - 13) < 1.1), J.K) for s in (-1, 1) for r in (29, 38)]
        put(d < 22.6, J.K); put(d < 21.6, J.G); put((d < 21.6) & (X + Y > 6), J.g_); put((d < 21.6) & (X + Y < -18), J.L_); put(d < 18.4, J.K); put(d < 17.4, dial); an = np.degrees(np.arctan2(Y, X)) % 30; put((d > 13.4) & (d < 16.4) & (np.minimum(an, 30 - an) * d < 58), tick)
        h = crop(J.hot_head() if hot else J.HEAD); y, x = 9, 52 - h.shape[1] // 2 - 1; m = h[..., 3] > 0; e = np.pad(m, 1); e = (e | np.roll(e, 1, 0) | np.roll(e, -1, 0) | np.roll(e, 1, 1) | np.roll(e, -1, 1)); v = a[y - 1:y + h.shape[0] + 1, x - 1:x + h.shape[1] + 1]; v[e] = (*J.K, 255); a[y:y + h.shape[0], x:x + h.shape[1]][m] = h[m]
        if hot:
            for q in ((62, 6), (63, 7), (62, 8), (64, 9), (65, 10), (69, 30), (70, 31), (71, 30), (22, 33), (23, 34), (24, 34), (25, 35)): a[q[1], q[0]] = (*J.E1, 255)
        return a
    def jaw(hot):
        """막대 끝을 문 집게 (오른쪽을 향함). 막대가 들어갈 자리는 비어 있다"""
        a = J.REF[21:50, 108:138].copy(); a[a[..., 3] == 0] = 0; a[21:, :4] = 0; a[:12, :2] = 0; return np.pad(a, ((1, 1), (1, 1), (0, 0)))
    def arm():
        f = J.JF(); J.limb(f, [(62, 37), (86, 37)], [(0, 6), (.5, 6.6), (1, 6.8)], light=(.42, -.9), th=.02, folds=((.2, .34, .2, -1.1), (.5, .62, 1.1, -.1))); J.claw(f, (85, 36), 0); return crop(f.a)
    out = {}
    for k, col in (('', lambda a: a), ('2', J.recolor)): out['bossFace' + k] = sheet(col(face(k))); out['bossJaw' + k] = sheet(col(jaw(k)))
    out['fist'] = sheet(J.recolor(arm())); return out
