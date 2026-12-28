"""중경(간판 거리) · 근경(옥상 실루엣) · 전경"""
import numpy as np
from pix import *
from sky import windows, temple
from text import text

GL = {'gold': (G[1], G[3], G[5]), 'pink': (P[1], P[2], P[3]), 'cyan': (C[1], C[2], C[3]), 'red': (E[1], E[2], E[4]), 'pale': (N[4], N[7], '#e4e7df')}

def sign(s, hue, font='Galmuri9', vertical=False, pad=4, sub=None, dead=()):
    """네온 간판 한 개. 글자는 밝게, 테두리는 관 형태로."""
    d, mid, hi = GL[hue]; t = text(s, font, vertical); th, tw = t.shape
    st = text(sub, 'Galmuri7') if sub else None
    w = max(tw, st.shape[1] if sub else 0) + pad * 2 + 2; h = th + pad * 2 + 2 + (st.shape[0] + 3 if sub else 0)
    c = Canvas(w + 2, h + 2)
    c.rect(1, 1, w, h, '#0b1018'); c.frame(1, 1, w, h, K[1]); c.frame(2, 2, w - 2, h - 2, d); c.rect(3, 2, w - 4, 1, mid)
    x, y = 1 + (w - tw) // 2, 1 + pad + 1
    g = np.zeros((h + 2, w + 2), bool); g[y:y + th, x:x + tw] = t
    hal = np.zeros_like(g); hal[1:] |= g[:-1]; hal[:-1] |= g[1:]; hal[:, 1:] |= g[:, :-1]; hal[:, :-1] |= g[:, 1:]
    c.mask(hal, d); c.mask(g, hi); lo = g.copy(); lo[:y + th * 2 // 3] = False if not vertical else lo[:y + th * 2 // 3]
    if not vertical: c.mask(lo, mid)
    if sub: c.mask(st, mid, 1 + (w - st.shape[1]) // 2, y + th + 3)
    return c

def building(c, x, w, h, rng, body, side, lit, dim, on, style, H, p):
    y = H - h
    c.rect(x, y, w, h, body); c.rect(x + w - max(4, w // 7), y, max(4, w // 7), h, side)
    if style == 'brick':
        for j in range(y + 3, H, 4): c.rect(x, j, w - max(4, w // 7), 1, dim) if (j // 4) % 7 == 0 else None
        windows(c, x + 5, y + 9, w - 14, h, on, dim, rng, p, 9, 13, 5, 7)
        for j in range(y + 9, H - 7, 13):
            for i in range(x + 5, x + w - 13, 9): c.rect(i + 2, j, 1, 7, dim); c.rect(i - 1, j + 7, 7, 1, lit)
    elif style == 'glass':
        for i in range(x + 3, x + w - 8, 6): c.rect(i, y, 1, h, side)
        windows(c, x + 4, y + 5, w - 12, h, on, dim, rng, p * .8, 6, 7, 5, 4)
    else:       # 신전 양식 파사드
        n = max(3, w // 14); windows(c, x + 6, y + 8, w - 12, h, on, dim, rng, p, 7, 11, 4, 7)
        for i in range(n):
            cx = x + 1 + round(i * (w - 8) / (n - 1)); c.rect(cx, y + 4, 6, h, body); c.rect(cx, y + 4, 1, h, lit); c.rect(cx + 2, y + 4, 1, h, side); c.rect(cx + 4, y + 4, 1, h, side); c.rect(cx - 1, y + 3, 8, 2, lit)
        for j in range(y + 62, H, 60): c.rect(x - 1, j, w + 2, 5, body); c.rect(x - 1, j, w + 2, 1, lit); c.rect(x - 1, j + 4, w + 2, 1, side)
    c.rect(x - 1, y - 1, w + 2, 3, body); c.rect(x - 1, y - 2, w + 2, 1, lit)

def rooftop(c, x, y, w, rng, body, side, lit, warn=True):
    t = rng.integers(0, 4)
    if t == 0:                                        # 물탱크
        a = x + 6 + int(rng.integers(0, max(1, w - 30))); c.rect(a, y - 18, 16, 12, body); c.rect(a, y - 18, 3, 12, lit); c.rect(a + 11, y - 18, 5, 12, side)
        for i in range(4): c.rect(a + 1 + i * 2, y - 19 - i, 14 - i * 4, 1, body)
        c.rect(a + 2, y - 6, 1, 6, body); c.rect(a + 13, y - 6, 1, 6, body); c.line(a + 2, y - 6, a + 13, y - 1, body)
    elif t == 1:                                      # 송신탑
        a = x + w // 2
        for i in range(34): c.px(a - 5 + i // 7, y - i, body); c.px(a + 5 - i // 7, y - i, body); c.rect(a - 4 + i // 7, y - i, 9 - i // 7 * 2, 1, body) if i % 6 == 0 else None
        c.rect(a, y - 46, 1, 13, body); c.rect(a, y - 47, 1, 2, E[3] if warn else body)
    elif t == 2: temple(c, x + 4, y - 26, w - 8, 25, max(4, w // 12), body, lit, side, 3)
    else:                                             # 실외기
        for i in range(2): a = x + 5 + i * 17; c.rect(a, y - 9, 13, 8, body); c.rect(a, y - 9, 13, 1, lit); c.frame(a + 3, y - 7, 6, 5, side)

def wrap(W, H, draw):
    """왼쪽 끝을 넘어간 그림을 반대편에 이어 붙인다"""
    big = Canvas(W + 200, H); draw(big); c = Canvas(W, H); c.blit(big.a[:, :W], 0, 0); o = Canvas(200, H); o.a = big.a[:, W:]; c.blit(o, 0, 0); return c

def fog(c, col, start, strength=1.4):
    H, W = c.h, c.w; b = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]; Y = np.arange(H)[:, None] / H
    c.mask((c.a[..., 3] > 0) & ((Y - start) * strength > b), col); c.rect(0, H - 4, W, 4, col)

def mid():
    W, H = 1280, 250; r = np.random.default_rng(77)
    signs = [('제우스전력', 'gold', True, None), ('아프로디테 성형외과', 'pink', False, 'APHRODITE CLINIC'), ('신탁 24시', 'cyan', False, None),
             ('디오니소스 포차', 'red', False, None), ('하데스 상조', 'pale', False, '24H'), ('헤르메스 택배', 'cyan', True, None),
             ('아폴론 노래방', 'pink', True, None), ('넥타르', 'gold', False, 'NECTAR'), ('아레스 경비', 'red', True, None), ('헤라 웨딩홀', 'pale', False, None), ('데메테르 마트', 'gold', False, None)]
    def draw(c):
        x = 0; k = 0
        while x < W - 30:
            w = int(r.integers(58, 116)); h = int(r.integers(96, 206)); w = min(w, W - x + 10)
            st = ['brick', 'glass', 'temple'][int(r.integers(0, 3))]
            building(c, x, w, h, r, N[3], N[2], N[4], '#0c1a24', [G[2], '#c9a552', G[3], N[5]], st, H, .2)
            rooftop(c, x, H - h - 1, w, r, N[3], N[2], N[4])
            s, hue, v, sub = signs[k % len(signs)]; k += 1
            g = sign(s, hue, 'Galmuri11-Bold' if v or len(s) < 6 else 'Galmuri9', v, sub=sub)
            gx = x + (w - g.w - 2 if v else (w - g.w) // 2); gy = H - h + int(r.integers(12, 30))
            c.rect(gx + 4, gy - 3, 1, 4, N[4]); c.rect(gx + g.w - 5, gy - 3, 1, 4, N[4]); c.blit(g, gx, gy)
            x += w + int(r.integers(-4, 16))
    c = wrap(W, H, draw); fog(c, N[3], .62); return c

def near():
    """옥상 실루엣 + 늘어진 전선"""
    W, H = 1120, 190; r = np.random.default_rng(5)
    def draw(c):
        x = 0; tops = []
        while x < W - 20:
            w = int(r.integers(70, 150)); h = int(r.integers(46, 112)); w = min(w, W - x + 6)
            building(c, x, w, h, r, N[2], N[1], N[3], N[1], [G[2], G[1]], ['brick', 'temple'][int(r.integers(0, 2))], H, .07)
            rooftop(c, x, H - h - 1, w, r, N[2], N[1], N[3]); tops.append((x + w // 2, H - h - 14))
            x += w + int(r.integers(6, 42))
        for (x0, y0), (x1, y1) in zip(tops, tops[1:]):
            for q in range(2):
                n = x1 - x0
                for i in range(n): t = i / n; c.px(x0 + i, y0 + (y1 - y0) * t + (22 + q * 9) * 4 * t * (1 - t) * .6, N[1])
    c = wrap(W, H, draw); fog(c, N[2], .7); return c

def fore():
    """카메라 바로 앞을 스치는 전선 (플레이를 가리지 않게 화면 위쪽에만)"""
    W, H = 1500, 74; c = Canvas(W, H)
    for y, sag in ((-6, 30), (0, 44), (-12, 60)):
        for i in range(W): t = (i % 750) / 750; c.rect(i, y + sag * 4 * t * (1 - t), 1, 2, OUT)
    for x in (372, 1130): c.rect(x, 14, 3, 14, OUT); c.rect(x - 2, 28, 7, 9, OUT); c.rect(x, 37, 3, 2, E[2])
    return c

if __name__ == '__main__':
    import sys
    o = sys.argv[1]; mid().save(o + '/mid.png'); near().save(o + '/near.png'); fore().save(o + '/fore.png')
