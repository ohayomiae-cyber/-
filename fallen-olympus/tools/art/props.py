"""소품 · 이펙트 · UI 그림"""
import os
import numpy as np
from PIL import Image
from pix import *
from sdf import Model, render, V, rot
from text import text
from city import sign, temple

MARB = dict(ramp=[M[0], M[1], M[2], M[3], M[4]], th=[.2, .4, .62, .88], rim='#4b877c')
GOLD = dict(ramp=G[1:5], th=[.25, .5, .8]); BRON = dict(ramp=B, th=[.18, .4, .65, .88])

def column(h, broken=False):
    m = Model(); r = 7
    m.box((0, 2, 0), (11, 2, 11), 'm', rnd=.5); m.cone((0, 5.5, 0), (0, 6, 0), 9, 9, 'm')
    top_ = h - 9 if not broken else h
    for i in range(12):
        a = i / 12 * 6.283; m.cone((np.cos(a) * (r - .6), 6, np.sin(a) * (r - .6)), (np.cos(a) * (r - 1.6), top_, np.sin(a) * (r - 1.6)), 1.7, 1.5, 'm')
    m.cone((0, 6, 0), (0, top_, 0), r - 1, r - 2, 'm')
    if not broken: m.cone((0, h - 8, 0), (0, h - 6, 0), 7, 9.5, 'm'); m.box((0, h - 2, 0), (11, 2, 11), 'm', rnd=.5)
    W, H = 30, h + 6; img, _ = render(m, W, H, 15, H - 2, {'m': MARB}, yaw=20, ss=2, zmax=40)
    c = Canvas(W, H); c.blit(img, 0, 0)
    if broken:
        s = np.random.default_rng(h)
        for x in range(W): k = int(4 + x * .35 + s.integers(0, 4)); c.a[:k, x] = 0
        c.a[c.a[..., :3].sum(2) < 24] = 0; c.outline()
    return c

def head():
    """땅에 떨어진 신상의 머리"""
    m = Model(); r = np.random.default_rng(4)
    m.ball((0, 15, 0), (12, 14, 11), 'm', 2); m.cone((10, 17, 0), (14, 13, 0), 1.6, 2.8, 'm', 1.5); m.ball((9, 20, 0), (4, 1.6, 7), 'm', 1.5)
    for i in range(16): a = np.radians(r.uniform(60, 250)); m.ball((np.cos(a) * 11, 17 + np.sin(a) * 12, r.uniform(-6, 9)), r.uniform(3, 4.6), 'h', .6)
    for i in range(12): m.ball((r.uniform(1, 11), r.uniform(-1, 9), r.uniform(-5, 8)), r.uniform(2.6, 4), 'h', .6)
    for q in m.p:                                       # 옆으로 기울이기
        pass
    img, pr = render(m, 48, 42, 22, 34, {'m': MARB, 'h': dict(ramp=M[0:4], th=[.25, .5, .8], rim='#4b877c')}, yaw=30, ss=2)
    c = Canvas(48, 42); c.blit(img, 0, 0); x, y = map(int, pr((11, 17, 5)))
    c.rect(x - 1, y, 3, 1, M[0])
    for j in range(12): c.px(x + (j % 5 == 4), y + 1 + j, G[4] if j % 3 else G[3])
    a = c.a[:36].copy(); o = Canvas(48, 36); o.a = a; return o

def brazier(lit):
    m = Model()
    m.cone((0, 1, 0), (0, 2, 0), 5, 4, 'b'); m.cone((0, 2, 0), (0, 13, 0), 1.6, 1.6, 'b'); m.ball((0, 9, 0), (2.4, 1.4, 2.4), 'b')
    m.cone((0, 14, 0), (0, 18, 0), 3.5, 7.5, 'b'); m.cone((-6.5, 19, 0), (6.5, 19, 0), 1.2, 1.2, 'b')
    if lit: m.ball((0, 19.6, 3), (5, 1.2, 2), 'e')
    img, _ = render(m, 24, 26, 12, 24, {'b': BRON, 'e': dict(ramp=E[3:6], glow=True)}, yaw=0, ss=2)
    c = Canvas(24, 26); c.blit(img, 0, 0); return c

def ring():
    c = Canvas(18, 18); X, Y = np.meshgrid(np.arange(18) - 8.5, np.arange(18) - 8.5); d = np.hypot(X, Y); n = (-X - Y) / (d + 1e-6)
    c.mask((d < 8.4) & (d > 4.2), B[2]); c.mask((d < 8.4) & (d > 4.2) & (n > .5), B[4]); c.mask((d < 8.4) & (d > 4.2) & (n < -.5), B[1]); c.mask((d < 5) & (d > 4.2) & (n < 0), B[3])
    for a in range(6): c.px(8.5 + np.cos(a * 1.047) * 6.4, 8.5 + np.sin(a * 1.047) * 6.4, E[4])
    c.rect(7, 0, 4, 3, B[3]); return c.outline()

def vending():
    c = Canvas(26, 40); c.rect(1, 1, 24, 37, G[2]); c.rect(1, 1, 24, 1, G[4]); c.rect(1, 1, 1, 37, G[3]); c.rect(22, 1, 3, 37, G[1]); c.rect(3, 38, 4, 2, OUT); c.rect(19, 38, 4, 2, OUT)
    c.rect(3, 3, 18, 6, '#0b1018'); t = text('넥타르', 'Galmuri7')[:6, :16]; c.mask(t, G[5], 4, 3)
    c.rect(3, 11, 14, 18, '#14303a'); c.rect(3, 11, 14, 1, '#0b1018')
    for j in range(3):
        c.rect(3, 16 + j * 6, 14, 1, '#0b1018')
        for i in range(4): col = [G[4], P[2], C[2], E[3]][(i + j) % 4]; c.rect(4 + i * 3, 13 + j * 6, 2, 3, col); c.px(4 + i * 3, 12 + j * 6, '#ffffff')
    c.rect(5, 31, 10, 4, '#0b1018'); c.rect(18, 12, 3, 5, '#0b1018'); c.px(19, 13, C[3]); c.rect(18, 19, 3, 1, '#0b1018'); return c.outline()

def lamp():
    c = Canvas(26, 64); c.rect(5, 8, 2, 54, K[3]); c.rect(5, 8, 1, 54, K[4]); c.rect(3, 58, 6, 5, K[2]); c.rect(3, 58, 6, 1, K[4])
    for i in range(12): c.rect(6 + i, 7 - round(3 * np.sin(i / 11 * 3.14)), 1, 2, K[4])
    c.rect(15, 6, 9, 3, K[2]); c.rect(16, 9, 7, 2, G[5]); return c.outline()

def aircon():
    c = Canvas(24, 18); c.rect(1, 1, 22, 14, K[4]); c.rect(1, 1, 22, 1, '#a9c4ba'); c.rect(20, 1, 3, 14, K[3]); X, Y = np.meshgrid(np.arange(24) - 9, np.arange(18) - 8); d = np.hypot(X, Y)
    c.mask(d < 6, K[1]); c.mask((d < 5) & (np.abs(X * Y) < 5), K[3]); c.mask((d < 5.9) & (d > 5), K[2]); c.rect(3, 15, 3, 2, K[2]); c.rect(17, 15, 3, 2, K[2]); return c.outline()

def trash():
    m = Model(); m.ball((-6, 5, 0), (6, 6, 5), 'b', 1); m.cone((-6, 10, 0), (-5, 13, 0), 1.4, 1.8, 'b'); m.ball((5, 4, 3), (6, 5, 5), 'b', 1); m.cone((5, 8, 3), (7, 11, 3), 1.2, 1.6, 'b'); m.box((14, 4, 0), (4, 4, 4), 'c', ang=0)
    img, _ = render(m, 38, 20, 16, 18, {'b': dict(ramp=['#0f151d', '#1c2733', '#33475a', '#6d8c8b'], th=[.35, .7, .93]), 'c': dict(ramp=B[1:4], th=[.4, .75])}, yaw=20, ss=2)
    c = Canvas(38, 20); c.blit(img, 0, 0); return c

def poster(s, hue):
    d = {'gold': (G[1], G[4]), 'pink': (P[1], P[3])}[hue]; c = Canvas(22, 30); c.rect(1, 1, 20, 28, d[0]); c.frame(1, 1, 20, 28, d[1])
    c.rect(3, 3, 16, 15, OUT)
    if hue == 'gold': c.grid(['.....###', '....###.', '...###..', '..######', '.....##.', '....##..', '...##...', '..##....', '..#.....'], {'#': d[1]}, 6, 6)
    else: c.grid(['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'], {'#': d[1]}, 6, 7)
    t = text(s, 'Galmuri7'); c.mask(t[:, :18], '#ffffff', 11 - min(18, t.shape[1]) // 2, 20); return c

def gate():
    """제우스전력 본사 정문 = 보스 방 입구"""
    W, H = 176, 150; c = Canvas(W, H); ln, md, dk, bk = M[3], M[1], M[0], '#141a26'
    c.rect(10, 52, 156, 98, dk); c.rect(14, 56, 148, 94, bk)
    for j in range(34): w = (j + 1) * 168 / 34; c.rect(88 - w / 2, 8 + j, w, 1, md); c.rect(88 - w / 2, 8 + j, 3, 1, ln); c.rect(88 + w / 2 - 2, 8 + j, 2, 1, dk)
    for j in range(24): w = (j + 1) * 128 / 24; c.rect(88 - w / 2, 15 + j, w, 1, bk)
    c.rect(2, 42, 172, 4, ln); c.rect(2, 46, 172, 7, md); c.rect(2, 53, 172, 2, dk)
    for i in range(6, 170, 8): c.rect(i, 47, 4, 5, dk); c.px(i + 1, 48, ln)
    for p, q, r_, s_ in ((94, 16, 84, 26), (84, 26, 93, 26), (93, 26, 82, 37)):   # 번개 문장
        for o in range(-2, 3): c.line(p + o, q, r_ + o, s_, G[4] if abs(o) < 2 else G[2])
    col = column(94)
    for x in (12, 42, 106, 136): c.blit(col, x, H - 98)
    c.rect(66, 64, 44, 86, G[0]); c.rect(68, 66, 40, 84, B[1])
    for x in (69, 89):
        for y in (69, 96, 123): c.rect(x, y, 18, 24, B[2]); c.frame(x, y, 18, 24, B[3]); c.rect(x + 1, y + 23, 17, 1, B[0]); c.frame(x + 4, y + 4, 10, 16, B[1]); c.rect(x + 7, y + 8, 4, 8, B[3])
    c.rect(87, 66, 2, 84, G[5]); c.rect(86, 66, 1, 84, G[3]); c.rect(89, 66, 1, 84, G[3]); c.rect(66, 62, 44, 3, B[4])
    return c.outline()

# ───── 이펙트 ─────
def slash(a0, a1, r0, r1, sq, n=5, W=112, H=88):
    """a0→a1 (도, 앞=0 위=90) 로 휘두른 궤적. 바깥이 밝고 꼬리가 흩어진다."""
    out = []; X, Y = np.meshgrid(np.arange(W) - W / 2 + .5, H / 2 - np.arange(H) - .5); Y = Y / sq
    r = np.hypot(X, Y); a = np.degrees(np.arctan2(Y, X)); d = 1 if a1 > a0 else -1; span = abs(a1 - a0)
    u = ((a - a0) * d) % 360; u = np.where(u > 340, u - 360, u) / span; b = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
    for f in range(n):
        hd = min(1.0, .55 + f * .3); tl = max(0, (f - .4) * .3); c = Canvas(W, H); w = np.clip((u - tl) / max(.05, hd - tl), 0, 1); on = (u >= tl) & (u <= hd)
        th = (r1 - r0) * np.sin(np.clip(w, 0, 1) * np.pi * .93 + .12) ** .8 * (1 - f * .13); e = (r1 - r) / np.maximum(th, .5); m = on & (e >= 0) & (e <= 1)
        fade = f / n
        c.mask(m & (b > fade * 1.1 - .15), E[2]); c.mask(m & (e < .72) & (b > fade * 1.2 - .2), E[3]); c.mask(m & (e < .46) & (b > fade * 1.3 - .2), E[4])
        if f < 4: c.mask(m & (e < .3) & (w > .25), E[5]);
        if f < 3: c.mask(m & (e < .18) & (w > .4), '#ffffff')
        out.append(c)
    return out

def spark():
    out = []
    for f in range(4):
        c = Canvas(48, 48); r = np.random.default_rng(2)
        for i in range(9):
            a = i / 9 * 6.283 + .3; L = (13 + r.integers(0, 10)); s0, s1 = L * [0, .35, .7, .9][f], L * [.7, 1, 1.05, 1.06][f]
            for q in np.arange(s0, s1, .5): c.px(24 + np.cos(a) * q, 24 + np.sin(a) * q, ['#ffffff', E[5], E[4], E[2]][f])
        X, Y = np.meshgrid(np.arange(48) - 24, np.arange(48) - 24); d = np.abs(X) + np.abs(Y)
        if f < 2: c.mask(d < 9 - f * 4, '#ffffff')
        if f == 1: c.mask((d < 13) & (d > 9), E[4])
        out.append(c)
    return out

def dust():
    out = []
    for f in range(5):
        c = Canvas(28, 14); r = np.random.default_rng(6); b = np.tile(BAYER, (4, 7))
        X, Y = np.meshgrid(np.arange(28), np.arange(14))
        for i in range(5):
            x = 14 + (i - 2) * (2 + f * 1.4); y = 11 - r.random() * (2 + f); q = 2.8 + r.random() * 1.6 - abs(f - 1.5) * .5
            m = np.hypot(X - x, Y - y) < q; c.mask(m & (b[:14] >= f * .2 - .1), N[7]); c.mask(m & (Y > y) & (b[:14] >= f * .2), N[5])
        out.append(c)
    return out

def flame():
    out = []
    for f in range(6):
        c = Canvas(16, 22); X, Y = np.meshgrid(np.arange(16) - 7.5, 21 - np.arange(22))
        for k, col in ((1, E[2]), (.76, E[3]), (.52, E[4]), (.3, E[5])):
            hh = 19 * k * (1 + .12 * np.sin(f * 2.1)); w = 6.2 * k * np.sqrt(np.clip(Y / (hh * .3), 0, 1)) * np.clip(1 - Y / hh, 0, 1) ** .7 * 1.35; cx = np.sin(Y * .42 - f * 1.047) * Y * .1
            c.mask((np.abs(X - cx) < w) & (Y >= 0), col)
        out.append(c)
    return out

def bolt():
    out = []
    for f in range(3):
        c = Canvas(20, 11); r = np.random.default_rng(f); y = 5
        for x in range(1, 19): y = int(np.clip(5 + (1 if (x // 3 + f) % 2 else -1) * (1 + (x % 3)), 1, 9)); c.rect(x, y - 1, 1, 3, G[3]); c.px(x, y, G[5])
        c.rect(13, 3, 5, 5, G[4]); c.rect(14, 4, 3, 3, '#ffffff'); out.append(c)
    return out

def mote():
    out = []
    for f in range(4):
        c = Canvas(7, 7); s = [2.6, 2.1, 1.4, 2.1][f]; X, Y = np.meshgrid(np.arange(7) - 3, np.arange(7) - 3); d = np.abs(X) + np.abs(Y)
        c.mask(d <= s + 1, G[3]); c.mask(d <= s, G[4]); c.mask(d <= s - 1.4, G[5]); out.append(c)
    return out

# ───── 로고 · HUD ─────
def logo():
    g = np.array(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'logo_mask.png')).convert('1')); h, w = g.shape
    c = Canvas(w + 16, h + 26); ox, oy = 8, 6; Y, X = np.mgrid[:h, :w]
    c.mask(g, '#0a131c', ox + 2, oy + 3); c.mask(g, M[3], ox, oy)
    b = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]
    c.mask(g & (Y / h * 1.5 - .45 > b), M[2], ox, oy); c.mask(g & (Y / h * 1.8 - 1.0 > b), M[1], ox, oy)
    sh = lambda dx, dy: np.roll(np.roll(g, dy, 0), dx, 1)
    c.mask(g & ~sh(1, 1), '#ffffff', ox, oy); c.mask(g & ~sh(-1, -1), M[0], ox, oy)
    r = np.random.default_rng(13)
    for x, y, n, dx in ((26, 0, 60, 1), (118, 4, 66, -1), (62, 20, 46, 1)):       # 금빛 균열과 흘러내린 신의 피
        for i in range(n):
            if 0 <= y < h and 0 <= x < w and g[y, x]: c.px(ox + x, oy + y, G[5] if i % 5 else '#ffffff'); c.px(ox + x + 1, oy + y, G[3])
            y += 1; x += int(r.integers(-1, 2)) + (dx if i % 4 == 0 else 0)
    for x in (16, 47, 100, 131):
        ys = np.nonzero(g[:, x])[0]
        if len(ys):
            y = ys.max(); L = int(r.integers(5, 14))
            for i in range(-3, L): c.px(ox + x, oy + y + i, G[4]); c.px(ox + x + 1, oy + y + i, G[2]) if i < L - 3 else None
            c.rect(ox + x, oy + y + L, 2, 2, G[4])
    return c.outline()

def hud():
    c = Canvas(128, 30)
    X, Y = np.meshgrid(np.arange(128) - 14.5, np.arange(30) - 14.5); d = np.hypot(X, Y)
    c.rect(22, 6, 102, 11, OUT); c.frame(22, 6, 102, 11, B[2]); c.rect(22, 6, 102, 1, B[3]); c.rect(24, 8, 98, 7, '#1a0d12'); c.rect(122, 8, 4, 7, B[3]); c.rect(124, 9, 3, 5, B[1])
    c.mask(d < 14.4, OUT); c.mask(d < 13.6, B[2]); c.mask((d < 13.6) & (X + Y < -6), B[4]); c.mask((d < 13.6) & (X + Y > 9), B[1]); c.mask(d < 11, '#150d12')
    c.mask(d < 10.4, '#231219'); return c

def strip(frames):
    w, h = frames[0].w, frames[0].h; c = Canvas(w * len(frames), h)
    for i, f in enumerate(frames): c.blit(f, i * w, 0)
    return c
