"""타일셋. 한 칸은 세계 단위 16, 도트로는 24. 이름→번호는 TILES 순서를 따른다."""
import numpy as np
from pix import *

T = 16
KEY = ['11111110', '10000010', '10111010', '10001010', '11111011']          # 처마의 그리스 무늬(도트 단위)

def brick(seed, deep=False):
    c = Canvas(T, T); b, hi, lo = (K[1], K[2], K[0]) if not deep else ('#0b1219', '#101a23', '#080d13'); c.rect(0, 0, T, T, b)
    for y, o in ((0, 0), (12, 12)):
        c.dots(0, y + 11, 24, 1, lo); c.dots(0, y, 24, 1, hi); c.dots(o, y, 1, 11, lo); c.dots(o + 1, y + 1, 1, 10, hi)
    if seed == 1: c.line(5, 1, 7, 4, lo); c.line(7, 4, 5, 9, lo)
    if seed == 3 and not deep: c.dots(3, 14, 8, 7, K[2]); c.dots(3, 20, 8, 1, K[0])
    return c

def top(seed):
    c = brick(seed); d = c.dots; d(0, 0, 24, 1, '#c3dacd'); d(0, 1, 24, 2, '#8aa9a4'); d(0, 3, 24, 2, '#5d7c7e'); d(0, 5, 24, 1, K[0]); d(0, 6, 24, 9, K[2]); d(0, 15, 24, 1, K[3]); d(0, 16, 24, 2, K[0])
    for j, row in enumerate(KEY):
        for i in range(24):
            if row[i % 8] == '1': d(i, 8 + j, 1, 1, '#4a6a70')
    if seed == 1: d(9, 1, 6, 4, '#4c6a70'); d(11, 3, 3, 5, K[0])                    # 깨진 처마
    if seed == 2: d(5, 0, 12, 1, '#eef6ee'); d(8, 2, 6, 1, '#c3dacd')               # 빗물이 고인 반사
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
        [('platL', lambda: platform('L')), ('platM', lambda: platform('M')), ('platR', lambda: platform('R')), ('back', lambda: back('')), ('backWin', lambda: back('win')), ('backDark', lambda: back('dark')), ('backPipe', lambda: back('pipe'))]

def build():
    n = 8; c = Canvas(n * T, -(-len(TILES) // n) * T); names = {}
    for i, (k, f) in enumerate(TILES): c.blit(f(), i % n * T, i // n * T); names[k] = i
    return c, names
