"""하늘 · 거대 제우스상 · 원경 도시"""
import numpy as np
from pix import *
from sdf import Model, render, V
from text import text

def posterize(cv, val, ramp, x=0, y=0, al=None):
    """0..len-1 실수 배열을 디더링하며 팔레트로"""
    h, w = val.shape
    b = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]
    i = np.clip(np.floor(val + b * .96), 0, len(ramp) - 1).astype(int)
    lut = np.array([rgb(c) for c in ramp], np.uint8)
    img = np.dstack([lut[i], np.full((h, w), 255, np.uint8)])
    if al is not None: img[~al, 3] = 0
    cv.blit(img, x, y)

SW, SH, GX = 860, 330, 470     # GX: 신의 빛이 새어 나오는 중심
def sky(lit=False):
    c = Canvas(SW, SH); X, Y = np.meshgrid(np.arange(SW), np.arange(SH))
    base = 1.0 + (Y / SH) ** 1.25 * 5.2
    glow = np.exp(-(((X - GX) / 300) ** 2 + ((Y - 205) / 120) ** 2)) * 2.5
    v = base + glow
    n = fbm(SW, SH, 230, 46, 4, 5); n2 = fbm(SW, SH, 120, 22, 9, 4)
    band = np.clip((n * .65 + n2 * .35 - .47) * 9, -1.2, 1.9) * np.clip(1.15 - Y / SH * 1.05, .1, 1)
    v = v - band * 1.25
    if lit: v = v + 1.4 + np.exp(-(((X - GX) / 380) ** 2 + ((Y - 60) / 90) ** 2)) * 2.2
    # 색은 넓은 단으로 끊어서 도트 느낌을 살린다
    posterize(c, np.round(v * 2.4) / 2.4, N[1:8] + ['#c9c98a', '#f0dc9a'])
    # 구름 아래로 비치는 금빛
    up = np.roll(band, 5, 0); rim = (band < .15) & (up > .3) & (glow > .85)
    b = np.tile(BAYER, (SH // 4 + 1, SW // 4 + 1))[:SH, :SW]
    c.mask(rim & (glow * .42 > b), '#c9a552'); c.mask(rim & (glow * .22 > b), '#f7d264')
    return c

def colossus():
    """도시를 내려다보는 제우스상. 눈과 번개만 살아 있다."""
    m = Model(); k = 5
    m.cone((0, -60, 0), (0, 42, 0), 44, 34, 'st', k); m.ball((0, 50, 2), (47, 26, 25), 'st', 10)          # 몸
    m.ball((-17, 46, 18), (17, 13, 11), 'st', 6); m.ball((17, 46, 18), (17, 13, 11), 'st', 6)               # 가슴
    m.cone((0, 66, 0), (0, 88, 4), 13, 12, 'st', 6)
    m.ball((0, 104, 6), (15, 20, 17), 'st', 3); m.cone((0, 107, 22), (0, 100, 25), 2.4, 3.6, 'st', 2)         # 얼굴 · 코
    m.ball((-7, 111, 18), (7, 2.4, 5), 'st', 2); m.ball((7, 111, 18), (7, 2.4, 5), 'st', 2)                  # 눈썹뼈
    r = np.random.default_rng(3)
    for i in range(48):                                                                                      # 수염
        a = r.uniform(-1, 1); t = r.uniform(0, 1)
        m.ball((a * 17 * (1 - t * .62), 94 - t * 36 + abs(a) * 9 * (1 - t), 20 + 5 * (1 - abs(a)) + t * 3), r.uniform(4.2, 6.2), 'hair', .9)
    for s in (-1, 1): m.cone((s * 1.5, 97.5, 27), (s * 11, 93, 24), 2.6, 1.6, 'hair', .8)                     # 콧수염
    for i in range(34):                                                                                      # 곱슬머리
        a = np.radians(r.uniform(-25, 205)); q = r.uniform(13, 19)
        m.ball((np.cos(a) * q, 108 + np.sin(a) * q * 1.05 - (3 if abs(np.cos(a)) > .8 else 0), r.uniform(-4, 9)), r.uniform(5, 8), 'hair', 1.4)
    for s in (-1, 1):
        for i in range(9): m.ball((s * (17 + (i % 3) * 2.2), 106 - i * 3.6, 6 - (i % 2) * 5), 6.4 - i * .2, 'hair', 1.2)
        for i in range(7):                                                                                  # 월계관
            a = np.radians(90 - s * (i * 14 + 8)); m.cone((np.cos(a) * 20, 112 + np.sin(a) * 17, 13 - i), (np.cos(a) * 27, 114 + np.sin(a) * 25, 12 - i), 3, .6, 'gold')
    m.cone((-42, 54, 0), (-68, 78, 4), 15, 11.5, 'st', 6); m.cone((-68, 78, 4), (-60, 122, 12), 11, 8, 'st', 4); m.ball((-60, 128, 12), (9, 9, 9), 'st', 3)   # 치켜든 팔
    m.cone((43, 52, 0), (58, 8, 6), 15, 11, 'st', 6); m.cone((58, 8, 6), (44, -34, 20), 11, 9, 'st', 4)
    for i in range(9): m.cone((44 - i * 3.4, 72 - i * 4, 14 + i * 1.6), (-46 + i * 4, 18 - i * 11, 27 + i), 4.6, 5.6, 'robe', 1)      # 토가
    for i in range(8): m.cone((-46 + i * 13, -2, 28 - abs(i - 3.5) * 2), (-50 + i * 14, -70, 34 - abs(i - 3.5) * 2), 6, 8, 'robe', 1)
    rim = '#c9a552'
    mats = {'st': dict(ramp=[N[3], N[4], N[5], N[6], N[7]], th=[.24, .46, .68, .9], rim=N[6]),
            'robe': dict(ramp=[N[2], N[3], N[4], N[5], N[6]], th=[.22, .42, .64, .88], rim=N[5]),
            'hair': dict(ramp=[N[2], N[3], N[4], N[5], N[6]], th=[.25, .48, .7, .92], rim=N[5]),
            'gold': dict(ramp=[G[1], G[2], '#c9a552', G[4]], th=[.3, .55, .85])}
    W, H, OX, OY = 220, 260, 112, 190
    img, proj = render(m, W, H, OX, OY, mats, yaw=-14, ss=2, light=(.55, .75, .5), zmax=90, outline=None, steps=40, pitch=6)
    c = Canvas(W, H); c.blit(img, 0, 0)
    # 눈에서 흐르는 이코르(신의 피)
    for s in (-1, 1):
        ex, ey = map(int, proj((s * 6.6, 107, 24)))
        c.rect(ex - 2, ey, 5, 2, G[5]); c.rect(ex - 3, ey + 1, 1, 1, G[4]); c.rect(ex + 3, ey, 1, 1, G[4])
        y = ey + 2; x = ex
        for j in range(46 if s > 0 else 30):
            if j % 9 == 8: x += (-1) ** (j // 9) * s
            c.px(x, y + j, G[4] if j % 7 else G[5]);  c.px(x + 1, y + j, G[2]) if j % 3 else None
    # 가슴의 균열
    x, y = 100, 128
    r = np.random.default_rng(8)
    for j in range(40):
        x += int(r.integers(-1, 2)); c.px(x, y + j, G[4]); c.px(x + 1, y + j, G[2])
        if j in (12, 26, 39):
            bx = x
            for q in range(12): bx += 1 if j != 26 else -1; c.px(bx, y + j + q // 2 * (1 if j != 39 else -1), G[3])
    # 번개창
    hx, hy = map(int, proj((-60, 128, 12)))
    pts = [(hx + 26, hy - 44), (hx + 6, hy - 14), (hx + 13, hy - 12), (hx - 10, hy + 18), (hx - 3, hy + 18), (hx - 26, hy + 50)]
    from PIL import Image, ImageDraw
    im = Image.new('1', (W, H)); d = ImageDraw.Draw(im)
    lay = [(4, G[3]), (2, G[4]), (0, '#fffbe0')]
    hand = c.a[hy - 9:hy + 10, hx - 9:hx + 10].copy()
    for wd, col in lay:
        im = Image.new('1', (W, H)); d = ImageDraw.Draw(im)
        for a, b in zip(pts, pts[1:]): d.line([a, b], 1, width=wd + 2)
        c.mask(np.array(im), col)
    hand[:4] = 0; hand[-4:] = 0; c.blit(hand, hx - 9, hy - 9)
    return c

def windows(c, x, y, w, h, on, dim, rng, p=.3, sx=4, sy=5, ww=2, wh=2):
    for j in range(y, y + h - wh, sy):
        run = rng.random() < .15
        for i in range(x, x + w - ww + 1, sx):
            r = rng.random()
            c.rect(i, j, ww, wh, on[int(rng.integers(len(on)))] if (r < p or run and r < .75) else dim)

def temple(c, x, y, w, h, cols, body, lit, dark, cw=3):
    """박공지붕 + 기둥 (y = 지붕 꼭대기)"""
    ph = max(5, w // 6)
    for j in range(ph): c.rect(x + w / 2 - (j + 1) * w / 2 / ph, y + j, (j + 1) * w / ph, 1, body if j else lit)
    for j in range(2, ph - 1): c.rect(x + w / 2 - (j - 1.2) * w / 2 / ph, y + j, (j - 1.2) * w / ph, 1, dark)
    c.rect(x - 1, y + ph, w + 2, 3, body); c.rect(x - 1, y + ph, w + 2, 1, lit)
    c.rect(x, y + ph + 3, w, h - ph - 3, dark)
    for i in range(cols):
        cx = x + 1 + round(i * (w - cw - 2) / (cols - 1)); c.rect(cx, y + ph + 3, cw, h - ph - 3, body); c.rect(cx + cw - 1, y + ph + 3, 1, h - ph - 3, lit)
    c.rect(x - 1, y + h - 2, w + 2, 2, body)

def far():
    """원경: 안개 속 올림포스 지구 (가로로 이어붙임)"""
    W, H = 960, 220; c = Canvas(W, H); r = np.random.default_rng(21)
    def put(d, x, y):
        c.blit(d, x, y); c.blit(d, x - W, y)
    for layer, (body, lit, dim, on, lo, hi) in enumerate(((N[5], N[6], N[4], [N[7], '#c9a552'], 80, 175), (N[4], N[5], N[3], ['#c9a552', N[6], G[4]], 40, 130))):
        x = 0
        while x < W:
            w = int(r.integers(20, 54)); h = int(r.integers(lo, hi)); d = Canvas(w + 8, H)
            t = r.random(); y = H - h
            if t < .3:
                temple(d, 2, y, w - 4, 26, max(3, w // 9), body, lit, dim, 2); y += 24
            elif t < .5:
                for s in range(3): d.rect(4 + s * 4, y + s * 5, w - 8 - s * 0, 6, body)
                d.rect(w // 2, y - 14, 1, 14, body); d.px(w // 2, y - 15, G[4])
                y += 10
            elif t < .7: d.rect(w // 3, y - 6, w // 3, 6, body); d.rect(w // 3, y - 6, w // 3, 1, lit)
            d.rect(2, y, w, H - y, body); d.rect(2 + w - 2, y, 2, H - y, lit); d.rect(2, y, w, 1, lit)
            windows(d, 5, y + 5, w - 7, H - y - 8, on, dim, r, .16 if layer else .1)
            put(d, x, 0); x += w - int(r.integers(-6 if layer else 0, 8))
    # 아래쪽 안개
    b = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]; Y = np.arange(H)[:, None] / H
    c.mask((c.a[..., 3] > 0) & ((Y - .5) * 1.5 > b), N[4]); c.rect(0, H - 6, W, 6, N[4])
    return c

if __name__ == '__main__':
    import sys
    o = sys.argv[1]; sky().save(o + '/sky.png'); sky(True).save(o + '/sky_lit.png'); colossus().save(o + '/colossus.png'); far().save(o + '/far.png')
