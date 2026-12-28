"""소품 · 이펙트 · UI 그림"""
import os
import numpy as np
from PIL import Image
from pix import *
from sdf import Model, render, V, rot
from text import text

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

def aircon():
    c = Canvas(24, 18); c.rect(1, 1, 22, 14, K[4]); c.rect(1, 1, 22, 1, '#a9c4ba'); c.rect(20, 1, 3, 14, K[3]); X, Y = np.meshgrid(np.arange(24) - 9, np.arange(18) - 8); d = np.hypot(X, Y)
    c.mask(d < 6, K[1]); c.mask((d < 5) & (np.abs(X * Y) < 5), K[3]); c.mask((d < 5.9) & (d > 5), K[2]); c.rect(3, 15, 3, 2, K[2]); c.rect(17, 15, 3, 2, K[2]); return c.outline()

# ───── 이펙트 ─────
def slash(a0, a1, r0, r1, sq, n=5, W=176, H=136):
    """쇠뱀을 a0→a1 (도, 앞=0 위=90) 로 휘두른 궤적. 바깥 줄은 뱀의 마디, 안쪽은 전류가 남긴 잔상."""
    out = []; X, Y = np.meshgrid(np.arange(W) - W / 2 + .5, H / 2 - np.arange(H) - .5); Y = Y / sq
    r = np.hypot(X, Y); a = np.degrees(np.arctan2(Y, X)); d = 1 if a1 > a0 else -1; span = abs(a1 - a0)
    u = ((a - a0) * d) % 360; u = np.where(u > 340, u - 360, u) / span; b = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
    for f in range(n):
        hd = min(1.0, .55 + f * .3); tl = max(0, (f - .4) * .3); c = Canvas(W, H); w = np.clip((u - tl) / max(.05, hd - tl), 0, 1); on = (u >= tl) & (u <= hd)
        th = (r1 - r0) * np.sin(np.clip(w, 0, 1) * np.pi * .93 + .12) ** .8 * (1 - f * .13); e = (r1 - r) / np.maximum(th, .5); m = on & (e >= 0) & (e <= 1)
        fade = f / n
        c.mask(m & (b > fade * 1.1 + .1), '#12525a'); c.mask(m & (e < .6) & (b > fade * 1.2 - .1), '#1f8f8c'); c.mask(m & (e < .36) & (b > fade * 1.3 - .2), '#6fe0cc')
        band = on & (r <= r1 + 1.5) & (r >= r1 - 3.5) & (w > .12)                       # 마디
        if f < 4:
            seg = (a * r1 / 57.3 // 3).astype(int) % 2 == 0; edge_ = (r > r1 + .4) | (r < r1 - 2.6)
            c.mask(band & (b > fade - .3), '#0a1014'); c.mask(band & ~edge_ & seg & (b > fade - .3), '#dfeae6'); c.mask(band & ~edge_ & ~seg & (b > fade - .3), '#7f959c')
            hx, hy = np.cos(np.radians(a0 + d * span * hd)) * r1, np.sin(np.radians(a0 + d * span * hd)) * r1; q = np.hypot(X - hx, Y - hy)
            c.mask(q < 5, '#0a1014'); c.mask(q < 4, '#a3b8bd'); c.mask((q < 3.4) & (Y > hy), '#eef6ee'); c.mask(q < 1.3, '#2fc9b4')
        out.append(c)
    return out

def spark():
    out = []
    for f in range(4):
        c = Canvas(48, 48); r = np.random.default_rng(2)
        for i in range(9):
            a = i / 9 * 6.283 + .3; L = (13 + r.integers(0, 10)); s0, s1 = L * [0, .35, .7, .9][f], L * [.7, 1, 1.05, 1.06][f]
            for q in np.arange(s0, s1, .5): c.px(24 + np.cos(a) * q, 24 + np.sin(a) * q, ['#ffffff', '#eafff6', '#7fe8d6', '#1f8f8c'][f])
        X, Y = np.meshgrid(np.arange(48) - 24, np.arange(48) - 24); d = np.abs(X) + np.abs(Y)
        if f < 2: c.mask(d < 9 - f * 4, '#ffffff')
        if f == 1: c.mask((d < 13) & (d > 9), '#7fe8d6')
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

def mote():
    out = []
    for f in range(4):
        c = Canvas(7, 7); s = [2.6, 2.1, 1.4, 2.1][f]; X, Y = np.meshgrid(np.arange(7) - 3, np.arange(7) - 3); d = np.abs(X) + np.abs(Y)
        c.mask(d <= s + 1, '#1f8f8c'); c.mask(d <= s, '#5fd8c4'); c.mask(d <= s - 1.4, '#eafff6'); out.append(c)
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
    """체력 막대: 용접면과 불빛 세 칸"""
    c = Canvas(132, 32); X, Y = np.meshgrid(np.arange(132) - 14.5, np.arange(32) - 15)
    c.rect(24, 7, 104, 11, OUT); c.frame(24, 7, 104, 11, '#5f7480'); c.rect(24, 7, 104, 1, '#a3b8bd'); c.rect(26, 9, 100, 7, '#10191c')
    m = (np.abs(X) < 11.5) & (np.abs(Y) < 14) & (np.abs(X) + np.abs(Y) < 21); c.mask(m, '#453c41'); c.mask(m & (Y < -8), '#77747a'); c.mask(m & (X < -8), '#2a2326'); c.mask(m & (Y > 8), '#332b2f'); c.rect(6, 12, 18, 7, '#071416'); c.rect(6, 12, 18, 1, '#0c2226')
    return c.outline()

def strip(frames):
    w, h = frames[0].w, frames[0].h; c = Canvas(w * len(frames), h)
    for i, f in enumerate(frames): c.blit(f, i * w, 0)
    return c
