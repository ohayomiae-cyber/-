"""3스테이지의 하늘과 먼 배경. 1스테이지의 도시를 그대로 두고 새벽빛으로만 다시 칠한다.
밤의 청록이 물러난 자리에 남보라, 지평선에는 금빛. 해는 동쪽(오른쪽)에서 뜬다."""
from functools import partial
import numpy as np
from pix import *
from hospital import D
from text import text
import sky as SKY, city as CITY

V = ['#0f0b1c', '#19142c', '#241e3f', '#322a55', '#463a6c', '#634f82', '#8a6a92', '#bd8c92', '#ebbb8c', '#ffe3ae']           # 새벽의 색: 어두운 남보라 → 살구 → 금빛
RAMP = dict(                                                                                                                 # 하늘 위에서 아래로
    a=['#231f45', '#2e2856', '#3b3265', '#4c3f75', '#624f86', '#7d6192', '#9c7596', '#bb8893', '#d59a8c', '#eab086', '#f8ca8c', '#ffe3ae'],
    b=['#262650', '#343163', '#463e75', '#5d4d86', '#7a6194', '#9b7799', '#bb8b96', '#d8a18f', '#ecb98b', '#f8cf8e', '#ffe3ae', '#fff3cf'],
    c=['#33264f', '#4a2f5e', '#673a68', '#87496c', '#a75c69', '#c67463', '#dd8f5f', '#eeab62', '#f8c66f', '#ffdd8a', '#ffeeb2', '#fffbe0'],
    d=['#5a6a94', '#6b7aa2', '#808cae', '#979eb8', '#afafbf', '#c6bec1', '#d9cbbf', '#e8d7be', '#f3e2c2', '#faebcd', '#fff4dc', '#fffbee'])
SW, SH = 1290, 495
def paint(k, sun=None):
    """구름을 넓고 평평한 색면으로 쌓는다. 구름의 아랫면이 지평선의 빛을 받는다. sun: 해의 자리(도트)"""
    c = D(SW, SH); Y, X = np.mgrid[:SH, :SW].astype(float); gx, gy = sun or (930, 470); v = .4 + (Y / SH) ** 1.5 * 6.4; g = np.exp(-(((X - gx) / 520) ** 2 + ((Y - gy) / 170) ** 2)); v += g * 3.6
    n = Noise(fbm(SW, SH, 420, 64, 14, 3))[Y, X]; m = Noise(fbm(SW, SH, 190, 26, 33, 3))[Y, X]; w = n * .62 + m * .38; band = np.clip((w - .47) * 10, -1, 1.7) * np.clip(1.2 - Y / SH * .9, .2, 1)
    lit = np.roll(band, -9, 0); v -= band * .95; v += ((band > .2) & (lit < band - .28)) * (1.1 + g * 1.3)                                                               # 구름의 밑면
    q = [np.array(rgb(h), float) for h in RAMP[k]]; steps = [q[0]] + [p for a, b in zip(q, q[1:]) for p in ((a + b) / 2, b)]
    if sun: r = np.hypot(X - gx, Y - gy); v = np.where(r < 210, np.maximum(v, 8.2), v); v = np.where(r < 128, np.maximum(v, 9.4), v); v = np.where(r < 74, 11, v)
    i = np.clip(np.round(v * 2 - .4), 0, len(steps) - 1).astype(int); c.a[..., :3] = np.array(steps)[i].astype(np.uint8); c.a[..., 3] = 255
    if k == 'a':
        r = np.random.default_rng(4)
        for _ in range(70): x, y = int(r.integers(0, SW)), int(230 * r.random() ** 1.6); (band[y, x] < 0 and c.r(x, y, 1, 1, '#8a83b4' if r.random() < .7 else '#e4dcf0'))                    # 지지 않은 별
    return c

def again(f, swap, pal):
    """이미 있는 그림을 같은 씨앗으로, 색표만 바꿔 다시 그린다"""
    old = [(m, k, getattr(m, k)) for m in (SKY, CITY) for k in pal]; [setattr(m, k, pal[k]) for m, k, _ in old]
    try: c = f()
    finally: [setattr(m, k, v) for m, k, v in old]
    for a, b in swap: m = (c.a[..., :3] == np.array(rgb(a))).all(-1) & (c.a[..., 3] > 0); c.a[m, :3] = rgb(b)
    return c
def dawn(k, sun=None): return partial(paint, k, sun)
def repaint(f, swap=(), **pal): return partial(again, f, swap, pal)
NV = [V[0], V[1], V[2], V[3], V[4], V[5], V[6], V[7], V[8]]; GV = ['#3a2430', '#7a4a34', '#c07e3c', '#eab256', '#ffd98a', '#fff3cf']
far = repaint(SKY.far, N=[V[2], V[3], V[4], V[5], '#7d6292', '#987794', '#b88b95', '#d8a490', '#eab98c'], G=GV, swap=(('#c9a552', '#ffe0a0'),))
mid = repaint(CITY.mid, N=[V[1], V[2], V[3], V[4], '#745b8a', V[6], V[7], V[8], V[9]], G=GV, swap=(('#0c1a24', '#2c2549'), ('#0b1018', '#1d1832'), ('#c9a552', '#f3c878')))
near = repaint(CITY.near, N=[V[0], V[1], V[2], V[3], '#6d4f7c', V[5], V[6], V[7], V[8]], G=GV, swap=())
colossus = repaint(SKY.colossus, N=[V[2], V[3], V[4], '#54457a', '#6d5889', '#8a6c93', '#a97f96', '#cf9a92', '#ebbb8c'], G=['#6a4a5c', '#a8705c', '#d9985e', '#f3bf72', '#ffdf9a', '#fff3cf'], swap=(('#c9a552', '#ffcf90'),))
# ───────── 길 건너편 옥상 ─────────  아폴론이 이 위를 달린다. ROOF: [왼쪽, 오른쪽, 바닥에서 지붕까지의 높이] (도트). 게임 코드가 atlas.row 로 읽는다
RW, RH = 1920, 262
ROOF = [[0, 214, 170], [236, 402, 188], [430, 640, 174], [662, 812, 194], [846, 1040, 178], [1066, 1262, 168], [1290, 1440, 188], [1466, 1688, 180], [1716, 1892, 172]]
WALL = [('#2f2750', '#3b3161', '#231c3d', '#4c3f72'), ('#40294f', '#523660', '#2d1d3c', '#694a72'), ('#28305a', '#343f6c', '#1c2145', '#465281'), ('#3a2f5a', '#483b6c', '#2a2146', '#5e4f82')]        # 바탕, 밝은 면, 그늘, 테두리
SKYL, WARM = '#d99a88', ['#7a4a4a', '#c5803f', '#f0bb5c', '#ffe3a0']
def tank(c, x, y, k=0):
    """옥상 물탱크"""
    q = [('#24406a', '#36598a', '#5f86ad', '#182b4d'), ('#7a5a3c', '#a87c48', '#d8ac68', '#4b3535')][k]; c.r(x - 1, y - 27, 30, 23, V[0]); c.r(x, y - 26, 28, 21, q[0]); c.r(x + 15, y - 26, 10, 21, q[1]); c.r(x + 22, y - 26, 3, 21, q[2]); c.r(x, y - 26, 5, 21, q[3])
    for j in (y - 20, y - 13): c.r(x, j, 28, 1, q[3]); c.r(x + 15, j + 1, 10, 1, q[2])
    c.r(x + 2, y - 30, 24, 4, V[0]); c.r(x + 3, y - 29, 22, 2, q[1]); c.r(x + 14, y - 29, 10, 1, q[2])
    for i in (2, 24): c.r(x + i - 1, y - 5, 4, 5, V[0]); c.r(x + i, y - 5, 2, 5, q[0])
def hut(c, x, y, w, wall, lit):
    """옥탑방"""
    a, b, d, e = wall; h = 40; c.r(x - 1, y - h - 1, w + 2, h + 1, V[0]); c.r(x, y - h, w, h, a); c.r(x + w - 9, y - h, 9, h, b); c.r(x - 4, y - h - 5, w + 8, 5, V[0]); c.r(x - 3, y - h - 4, w + 6, 3, b); c.r(x - 3, y - h - 4, w + 6, 1, SKYL)
    c.r(x + 6, y - 28, 13, 28, V[0]); c.r(x + 7, y - 27, 11, 27, d); c.r(x + 15, y - 15, 2, 2, e); X = x + 26
    if w > 46: c.r(X - 1, y - 28, 18, 14, V[0]); c.r(X, y - 27, 16, 12, WARM[2] if lit else d); (c.r(X, y - 27, 16, 4, WARM[3]), c.r(X, y - 18, 16, 3, WARM[1])) if lit else c.r(X + 9, y - 27, 4, 12, b); c.r(X + 7, y - 27, 2, 12, V[0]); c.r(X - 2, y - 14, 20, 2, e)
def laundry(c, x, y, w):
    for i in (0, w): c.r(x + i, y - 34, 2, 34, V[0])
    f = lambda i: y - 32 + int(round(9 * 4 * (i / w) * (1 - i / w) * .5))
    for i in range(w): c.r(x + i, f(i), 1, 1, '#6d5889')
    X = x + 7
    for ww, hh, k in ((15, 17, 0), (11, 12, 1), (18, 20, 2), (10, 14, 0)):
        if X + ww > x + w - 4: break
        a, b = [('#8d7fa6', '#cdb6bd'), ('#8a4a60', '#c97f78'), ('#4c5f92', '#7f93b4')][k]; t = f(X - x + ww // 2); c.r(X - 1, t, ww + 2, hh + 1, V[0]); c.r(X, t, ww, hh, a); c.r(X + ww - 5, t, 4, hh, b); c.r(X + 3, t + 4, 1, hh - 6, V[4]); X += ww + 6
def dish(c, x, y): c.r(x + 4, y - 12, 2, 12, V[0]); c.ds(x + 5, y - 17, 8, V[0]); c.ds(x + 5, y - 17, 6.6, '#5d4c80'); c.ds(x + 7, y - 18, 4.4, '#a98aa2'); c.ln(x + 5, y - 17, x + 13, y - 23, V[0]); c.r(x + 12, y - 25, 3, 3, '#ebbb8c')
def antenna(c, x, y, h=44):
    c.r(x, y - h, 2, h, V[0])
    for i, w in ((2, 17), (8, 13), (14, 9)): c.r(x - w // 2, y - h + i, w, 1, V[0]); c.r(x + w // 2, y - h + i - 1, 1, 3, V[0])
def acs(c, x, y, n=2):
    for i in range(n): X = x + i * 25; c.r(X, y - 18, 22, 18, V[0]); c.r(X + 1, y - 17, 20, 15, '#54497a'); c.r(X + 1, y - 17, 20, 2, SKYL); c.ds(X + 9, y - 8, 6, V[1]); c.ds(X + 9, y - 8, 4.6, '#3a3160'); c.r(X + 5, y - 9, 9, 1, '#6d5f92'); c.r(X + 18, y - 14, 2, 10, '#3a3160')
def block(c, x0, x1, h, i, r):
    """상가 건물 한 채"""
    a, b, d, e = WALL[i % 4]; y, w, st = RH - h, x1 - x0, i % 3; c.r(x0 - 1, y - 1, w + 2, h + 1, V[0]); c.r(x0, y, w, h, a); c.r(x0, y, 9, h, d); c.r(x1 - 7, y, 7, h, b)
    if st == 0:                                                                       # 벽돌
        for j in range(y + 14, RH, 5): c.r(x0, j, w, 1, d)
        for j in range(y + 14, RH, 5): [c.r(k, j + 1, 1, 4, d) for k in range(x0 + (j // 5 % 2) * 6, x1, 12)]
    elif st == 1:                                                                     # 네모 타일
        for j in range(y + 12, RH, 8): c.r(x0, j, w, 1, d)
        for k in range(x0 + 8, x1, 8): c.r(k, y + 12, 1, h, d)
    c.r(x0 - 3, y - 2, w + 6, 11, V[0]); c.r(x0 - 2, y - 1, w + 4, 9, a); c.r(x0 - 2, y - 1, w + 4, 2, '#f3bf86'); c.r(x0 - 2, y + 1, w + 4, 1, SKYL); c.r(x0 - 2, y + 6, w + 4, 2, d); c.r(x1 - 5, y + 1, 6, 6, b)          # 난간: 새벽빛을 받는 가장자리
    n = max(2, (w - 24) // 40); gap = (w - 20) / n
    for fl in range(3):
        Y = y + 22 + fl * 46
        for k in range(n):
            X = int(x0 + 14 + k * gap); W_, H_ = 28, 26; on = r.random() < .2; c.r(X - 2, Y - 2, W_ + 4, H_ + 4, V[0]); c.r(X - 1, Y - 1, W_ + 2, H_ + 2, e); c.r(X, Y, W_, H_, WARM[1] if on else '#1d1834')
            if on: c.r(X, Y, W_, 9, WARM[2]); c.r(X, Y, W_, 3, WARM[3]); c.r(X + 3, Y, 6, H_, WARM[0]); c.r(X + 4, Y, 3, H_, '#a8643c')
            else: c.r(X + 15, Y + 2, 5, H_ - 4, '#3a3160'); c.r(X + 21, Y + 2, 2, H_ - 4, '#3a3160'); r.random() < .5 and c.r(X, Y, 11, H_, '#2c2549')
            c.r(X + W_ // 2 - 1, Y, 2, H_, V[0]); c.r(X - 3, Y + H_ + 1, W_ + 6, 3, V[0]); c.r(X - 2, Y + H_ + 1, W_ + 4, 1, e)
            if r.random() < .22: acs(c, X + 2, Y + H_ + 18, 1)
def row():
    c = D(RW, RH); r = np.random.default_rng(12); signs = [('무사이 사진관', 'pale'), ('오라클 부동산', 'cyan'), ('판 악기', 'gold'), ('이리스 염색', 'pink'), ('테미스 법무', 'pale'), ('모이라 직물', 'red'), ('히프노스 침구', 'cyan'), ('칼리오페 서점', 'gold'), ('에코 음향', 'pink')]
    for i, (x0, x1, h) in enumerate(ROOF):
        y = RH - h - 1; w = x1 - x0
        if i % 3 == 0: tank(c, x0 + 20, y, i % 2); antenna(c, x0 + w - 60, y); laundry(c, x0 + 72, y, 62)
        elif i % 3 == 1: hut(c, x0 + 14, y, 58, WALL[(i + 1) % 4], i % 2); dish(c, x1 - 40, y); acs(c, x1 - 92, y, 1)
        else: acs(c, x0 + 16, y, 2); antenna(c, x0 + 88, y, 52); tank(c, x1 - 56, y, 1); laundry(c, x0 + 98, y, 50)
        block(c, x0, x1, h, i, r); s, hue = signs[i]; g = CITY.sign(s, hue, 'Galmuri9', False, 5); c.put(g, x0 + (w - g.W) // 2, RH - h + 13)
    for (a, b, h), (a1, b1, h1) in zip(ROOF, ROOF[1:]):                               # 건물 사이로 늘어진 전선
        for q in (0, 1): c.curve(lambda i, y0=RH - h + 34 + q * 9, y1=RH - h1 + 34 + q * 9, x0=b, x1=a1: (y0 + (y1 - y0) * (i * U - x0) / (x1 - x0) + 20 * (i * U - x0) / (x1 - x0) * (1 - (i * U - x0) / (x1 - x0))) / U, b / U, a1 / U, V[0])
    k = np.clip((np.arange(RH) - 150) / 112, 0, 1); k = (np.floor(k * 5) / 5 * .55)[:, None, None]; m = c.a[..., 3] > 0; a = c.a[..., :3] * (1 - k) + np.array(rgb('#3d3059')) * k; c.a[m, :3] = a[m].astype(np.uint8); return c
BACK = dict(d_sky0=dawn('a'), d_sky1=dawn('b'), d_sky2=dawn('c', (645, 330)), d_sky3=dawn('d'), d_colossus=colossus, d_far=far, d_mid=mid, d_near=near, d_row=row)
if __name__ == '__main__':
    import sys
    for k in sys.argv[2:]: BACK[k]().save(f'{sys.argv[1]}/{k}.png')
