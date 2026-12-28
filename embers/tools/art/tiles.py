"""16px 타일셋. 이름→번호는 TILES 순서를 따른다."""
import numpy as np
from pix import *

T = 16
MEANDER = ['1111111101111111', '1000000101000000', '1011110101011110', '1010010101010010', '1011000101011000', '1000011101000011'][:6]

def brick(seed, deep=False):
    c = Canvas(T, T); r = np.random.default_rng(seed)
    base, hi, lo = (K[1], K[2], K[0]) if not deep else ('#0b1219', '#101a23', '#080d13')
    c.rect(0, 0, T, T, base)
    for row in range(2):
        y = row * 8; off = 0 if row == 0 else 8
        c.rect(0, y + 7, T, 1, lo)
        for x in (off, (off + 8) % 16):
            if x == off: c.rect(x, y, 1, 7, lo); c.rect((x + 1) % 16, y, 14 if x == 0 else 7, 1, hi)
        if off: c.rect(0, y, 8, 1, hi)
    for _ in range(int(r.integers(1, 5))):
        x, y = r.integers(1, 15, 2); c.px(x, y, lo if r.random() < .6 else hi)
    if seed % 5 == 1:                                  # 금이 간 벽돌
        x, y = 5, 1
        for i in range(9): c.px(x, y + i, lo); x += int(r.integers(-1, 2))
    if seed % 5 == 3 and not deep: c.rect(3, 9, 6, 4, K[2]); c.rect(3, 12, 6, 1, K[0])
    return c

def top(seed):
    c = brick(seed); r = np.random.default_rng(seed + 50)
    c.rect(0, 0, T, 1, '#a9c4ba'); c.rect(0, 1, T, 2, '#6d8c8b'); c.rect(0, 3, T, 1, '#4c6a70'); c.rect(0, 4, T, 1, K[0])
    c.rect(0, 5, T, 6, K[2])
    for j, row in enumerate(MEANDER):
        for i, ch in enumerate(row):
            if ch == '1': c.px(i, 5 + j, '#3f5a62')
    c.rect(0, 11, T, 1, K[3]); c.rect(0, 12, T, 1, K[0])
    if seed % 4 == 1:                                  # 깨진 처마
        a = int(r.integers(3, 9)); c.rect(a, 1, 4, 3, '#4c6a70'); c.rect(a + 1, 2, 2, 3, K[0])
    if seed % 4 == 2:                                  # 빗물이 고인 반사
        a = int(r.integers(2, 7)); c.rect(a, 0, 7, 1, '#d9ece0'); c.rect(a + 2, 1, 3, 1, '#a9c4ba')
    return c

def over(kind):
    """가장자리에 덧그리는 조각"""
    c = Canvas(T, T)
    if kind == 'L': c.rect(0, 0, 1, T, K[4]); c.rect(1, 0, 1, T, K[2]); c.rect(2, 0, 1, T, K[0])
    if kind == 'R': c.rect(15, 0, 1, T, K[3]); c.rect(14, 0, 1, T, K[0])
    if kind == 'B':
        c.rect(0, 13, T, 1, K[0]); c.rect(0, 14, T, 2, K[2]); c.rect(0, 15, T, 1, OUT)
    if kind == 'capL': c.rect(13, 0, 3, 1, '#a9c4ba'); c.rect(13, 1, 3, 2, '#6d8c8b'); c.rect(13, 3, 3, 1, '#4c6a70'); c.rect(14, 4, 2, 1, K[1])
    if kind == 'capR': c.rect(0, 0, 3, 1, '#a9c4ba'); c.rect(0, 1, 3, 2, '#6d8c8b'); c.rect(0, 3, 3, 1, '#4c6a70'); c.rect(0, 4, 2, 1, K[1])
    return c

def platform(part):
    c = Canvas(T, T); c.rect(0, 0, T, 1, B[4]); c.rect(0, 1, T, 2, B[3]); c.rect(0, 3, T, 1, B[1])
    for i in range(0, T, 4): c.rect(i, 4, 1, 3, B[2]); c.px(i + 1, 5, B[1]); c.px(i + 2, 4, B[1]); c.px(i + 2, 6, B[1])
    c.rect(0, 7, T, 1, B[1])
    if part == 'L': c.rect(0, 0, 2, 8, B[2]); c.rect(0, 0, 1, 8, B[4])
    if part == 'R': c.rect(14, 0, 2, 8, B[2]); c.rect(15, 0, 1, 8, B[1])
    return c

def girder():
    c = Canvas(T, T); c.rect(0, 0, T, 16, '#1c1512'); c.rect(0, 0, T, 1, '#b9764a'); c.rect(0, 1, T, 3, '#7c4a30'); c.rect(0, 12, T, 3, '#5a3222'); c.rect(0, 12, T, 1, '#8d5638'); c.rect(0, 15, T, 1, '#2c1810')
    for i in range(8): c.rect(i, 4 + i, 2, 1, '#6d4029'); c.rect(14 - i, 4 + i, 2, 1, '#523021')
    for x in (1, 13): c.px(x, 2, '#e0a878'); c.px(x, 13, '#b9764a')
    return c

def gold(seed):
    """사슬이 박히지 않는 신의 금판"""
    c = Canvas(T, T); c.rect(0, 0, T, T, G[2]); c.dither(1, 1, 14, 14, G[3], G[1]); c.frame(0, 0, T, T, G[0]); c.rect(1, 1, 14, 1, G[4]); c.rect(1, 1, 1, 14, G[4]); c.rect(1, 14, 14, 1, G[1])
    for x, y in ((9, 3), (8, 4), (7, 5), (6, 6), (5, 7), (6, 7), (7, 7), (8, 7), (9, 7), (8, 8), (7, 9), (6, 10), (5, 11)): c.px(x, y, G[5]); c.px(x + 1, y, G[0])
    return c

def spike(f):
    """전류가 흐르는 대리석 파편"""
    c = Canvas(T, T)
    for x, h, w in ((1, 9, 5), (5, 13, 5), (9, 8, 4), (12, 11, 4)):
        for j in range(h):
            ww = max(1, round(w * (j + 1) / h)); a = x + (w - ww) // 2
            c.rect(a, 15 - h + j + 1, ww, 1, M[3]); c.px(a, 15 - h + j + 1, M[4]); c.px(a + ww - 1, 15 - h + j + 1, M[1])
    r = np.random.default_rng(f + 3); y = 7
    for x in range(T):
        y = int(np.clip(y + r.integers(-2, 3), 3, 12)); c.px(x, y, G[5]); c.px(x, y + 1, G[3])
    return c

def back(kind):
    """충돌 없는 뒷벽"""
    c = Canvas(T, T); c.rect(0, 0, T, T, '#0e1a23')
    for y, o in ((0, 0), (8, 8)): c.rect(0, y + 7, T, 1, '#0a131a'); c.rect(o, y, 1, 7, '#0a131a'); c.rect(o + 1, y, 6, 1, '#142530')
    if kind == 'win': c.rect(2, 1, 12, 14, '#0a131a'); c.rect(3, 2, 10, 12, G[1]); c.rect(3, 2, 10, 4, G[2]); c.rect(4, 3, 8, 1, G[3]); c.rect(7, 2, 1, 12, '#0a131a'); c.rect(3, 8, 10, 1, '#0a131a'); c.rect(1, 15, 14, 1, '#1d333f')
    if kind == 'dark': c.rect(2, 1, 12, 14, '#0a131a'); c.rect(3, 2, 10, 12, '#122430'); c.rect(3, 2, 4, 1, '#1f454e'); c.rect(7, 2, 1, 12, '#0a131a'); c.rect(3, 8, 10, 1, '#0a131a'); c.rect(1, 15, 14, 1, '#1d333f')
    if kind == 'pipe': c.rect(6, 0, 4, T, '#1f3a47'); c.rect(6, 0, 1, T, '#36606a'); c.rect(9, 0, 1, T, '#0a131a'); c.rect(5, 6, 6, 3, '#26485a'); c.rect(5, 8, 6, 1, '#0a131a')
    return c

TILES = [(f'fill{i}', lambda i=i: brick(i)) for i in range(5)] + [(f'deep{i}', lambda i=i: brick(i, True)) for i in range(3)] + \
        [(f'top{i}', lambda i=i: top(i)) for i in range(4)] + [(k, lambda k=k: over(k)) for k in ('L', 'R', 'B', 'capL', 'capR')] + \
        [('platL', lambda: platform('L')), ('platM', lambda: platform('M')), ('platR', lambda: platform('R')), ('girder', girder), ('gold', lambda: gold(0)),
         ('spike0', lambda: spike(0)), ('spike1', lambda: spike(1)), ('back', lambda: back('')), ('backWin', lambda: back('win')), ('backDark', lambda: back('dark')), ('backPipe', lambda: back('pipe'))]

def build():
    n = 8; c = Canvas(n * T, -(-len(TILES) // n) * T); names = {}
    for i, (k, f) in enumerate(TILES): c.blit(f(), i % n * T, i // n * T); names[k] = i
    return c, names
