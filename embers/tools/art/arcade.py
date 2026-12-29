"""대기실의 낡은 오락기 〈막차〉. 화면은 네 장을 돌려 가며 보여 준다. 좌표는 도트(D)."""
import numpy as np
from pix import *
from hospital import D

K0 = '#0b0d14'; BD = ['#1c1a30', '#2c2a4c', '#40406c', '#5d6092', '#8a90bc']; OR = ['#7c3420', '#c4532f', '#f07850', '#ffc08a']; ML = ['#20262c', '#38424a', '#5c6a72', '#94a2a6', '#d0d8d4']; WM = ['#8a4a1c', '#dca233', '#f7d264', '#fff3b8']

FLAME = [['...a....', '..aa..a.', '.abba.a.', '.abbbaa.', 'abccbba.', 'abcdcba.', 'abcddcba', '.abcdcba', '..abcba.'], ['....a...', '.a..aa..', '.a.abba.', '.aabbba.', '.abbccba', '.abcdcba', 'abcddcba', 'abcdcba.', '.abcba..']]
FC = dict(a='#c5341f', b='#f2622a', c='#ffa14a', d='#ffe19a')
def flame(k):
    c = D(80, 90); [c.r(i * 10, j * 10, 10, 10, FC[ch]) for j, row in enumerate(FLAME[k]) for i, ch in enumerate(row) if ch != '.']; return c
def scene(c, x, y, w, h, k, on=False):
    """화면 속: 밤 철길을 달리는 막차. on = 치트 모드가 켜졌을 때의 불꽃"""
    r = c.r; r(x, y, w, h, '#0a1230' if not on else '#24100e'); bx = lambda X, Y, a, b, q: (lambda x0, x1, y0, y1: x1 > x0 and y1 > y0 and r(x0, y0, x1 - x0, y1 - y0, q))(max(x, x + X), min(x + w, x + X + a), max(y, y + Y), min(y + h, y + Y + b))
    if on:
        q = 2
        for j, row in enumerate(FLAME[k % 2]): [ch != '.' and bx(w // 2 - 4 * q + i * q, h // 2 - 5 * q + j * q, q, q, FC[ch]) for i, ch in enumerate(row)]
        bx(4, h - 6, w - 8, 2, '#7c3420'); return
    [bx((i * 17 + 5) % w, 3 + (i * 7) % (h // 3), 1, 1, '#8a90bc') for i in range(7)]; bx(w - 11, 4, 5, 5, '#f7d264'); bx(w - 13, 4, 4, 4, '#0a1230')
    [bx((i * 9 - k * 2) % (w + 9) - 9, h - 14 - (i * 5) % 9, 8, 20, '#1b2858') for i in range(w // 9 + 2)]; bx(0, h - 7, w, 7, '#14182c'); bx(0, h - 7, w, 1, '#5c6a72'); [bx((i * 8 - k * 4) % (w + 8) - 8, h - 5, 4, 1, '#38424a') for i in range(w // 8 + 2)]
    t = 6 + (k == 2); bx(t, h - 16, w - 20, 8, '#c4532f'); bx(t, h - 16, w - 20, 1, '#ffc08a'); bx(t + w - 22, h - 14, 3, 5, '#f07850'); [bx(t + 3 + i * 6, h - 13, 4, 3, '#fff3b8') for i in range((w - 24) // 6)]; [bx(t + 3 + i * 7, h - 8, 3, 1, '#d0d8d4') for i in range((w - 22) // 7)]; bx(t + w - 19, h - 11, 9, 1, '#fff3b8')
def cabinet(k, on=False):
    def f():
        W, H = 78, 136; c = D(W, H); r = c.r
        # 옆판: 위가 앞으로 나온 옛 오락기의 옆선
        for y in range(H - 2):
            a, b = (6, 71) if y < 26 else (9, 68) if y < 74 else (4, 73) if y < 86 else (9, 68); r(a, y, b - a, 1, K0); r(a + 1, y, b - a - 2, 1, BD[2]) if 0 < y < H - 3 else None; 0 < y < H - 3 and (r(a + 1, y, 3, 1, BD[4]), r(b - 5, y, 4, 1, BD[1]))
        r(6, 0, 65, 26, K0); r(7, 1, 63, 24, OR[0]); r(9, 3, 59, 19, WM[2] if not on else OR[2]); r(9, 3, 59, 2, WM[3]); r(9, 20, 59, 2, WM[1]); c.tx('막차', 39, 5, '#7c1a1e', 'Galmuri9'); r(6, 25, 65, 1, K0)              # 불 켜진 간판
        r(13, 28, 51, 44, K0); r(14, 29, 49, 42, '#14141f'); r(14, 29, 49, 1, '#2f2f42'); r(17, 32, 43, 36, K0); scene(c, 18, 33, 41, 34, k, on); [r(18, y, 41, 1, '#050810') for y in range(66, 67)]; c.ln(20, 35, 26, 35, '#7f8ec0', 1); r(20, 35, 1, 4, '#7f8ec0')
        r(4, 73, 69, 13, K0); r(5, 74, 67, 7, ML[1]); r(5, 74, 67, 1, ML[3]); r(5, 81, 67, 4, OR[1]); r(5, 81, 67, 1, OR[2])                                                        # 조작판
        r(19, 65, 5, 11, K0); r(20, 68, 3, 8, ML[3]); c.ds(21, 65, 4.2, K0); c.ds(21, 65, 3, '#c5341f'); r(20, 63, 1, 1, '#ffc08a'); [(r(x, 74, 7, 4, K0), r(x + 1, 74, 5, 2, q)) for x, q in ((36, '#f7d264'), (46, '#7dd0a0'), (56, '#e07060'))]
        r(9, 86, 60, 48, K0); r(10, 86, 58, 46, BD[2]); r(10, 86, 3, 46, BD[4]); r(64, 86, 4, 46, BD[1]);
        for i, q in enumerate((OR[1], WM[1], OR[2])): c.ln(13, 124 - i * 5, 38, 100 - i * 5, q, 3); c.ln(38, 100 - i * 5, 62, 124 - i * 5, q, 3)                                 # 앞판의 줄무늬
        r(27, 100, 24, 27, K0); r(28, 101, 22, 25, ML[1]); r(28, 101, 22, 1, ML[3]); [(r(x, 105, 6, 9, K0), r(x + 1, 106, 4, 7, '#c4532f'), r(x + 2, 108, 2, 3, '#ffe9a8')) for x in (31, 41)]; r(32, 118, 14, 5, K0); r(33, 119, 12, 3, '#14141f')      # 동전 투입구
        r(8, 132, 62, 4, K0); r(9, 132, 60, 2, ML[1]); return c
    return f
def big():
    """오락기 화면을 가까이에서 본 그림. 유리 안쪽(28, 44)에서 288 x 132 는 비워 두고 게임이 글자를 그린다"""
    c = D(344, 236); r = c.r; r(0, 0, 344, 236, K0); r(1, 1, 342, 234, BD[2]); r(1, 1, 6, 234, BD[4]); r(335, 1, 8, 234, BD[1]); r(10, 5, 324, 27, K0); r(11, 6, 322, 25, OR[0]); r(14, 9, 316, 19, WM[2]); r(14, 9, 316, 2, WM[3]); r(14, 26, 316, 2, WM[1]); c.tx('막차', 172, 11, '#7c1a1e', 'Galmuri9')
    for x in (52, 80, 108, 236, 264, 292): r(x, 16, 14, 3, OR[1]); r(x + 11, 14, 3, 7, OR[1])
    r(14, 36, 316, 148, K0); r(15, 37, 314, 146, '#14141f'); r(15, 37, 314, 2, '#2f2f42'); r(26, 42, 292, 136, K0); r(28, 44, 288, 132, '#0a1230'); [r(28, y, 288, 1, '#0c1638') for y in range(45, 176, 3)]
    r(4, 188, 336, 44, K0); r(5, 189, 334, 34, ML[1]); r(5, 189, 334, 2, ML[3]); r(5, 223, 334, 8, OR[1]); r(5, 223, 334, 2, OR[2]); c.ds(60, 210, 13, K0); c.ds(60, 210, 11, ML[0]); r(56, 192, 9, 18, K0); r(58, 192, 5, 18, ML[3]); c.ds(60, 190, 10, K0); c.ds(60, 190, 8.4, '#c5341f'); c.ds(57, 187, 3, '#f07850')
    for x, q, h in ((236, '#dca233', '#fff3b8'), (268, '#4b877c', '#a3f3ea'), (300, '#a83a40', '#ff8fb0')): c.ds(x, 206, 11, K0); c.ds(x, 206, 9.4, q); c.ds(x - 2, 203, 4, h)
    return c
THINGS = {**{f'arcade{k}': cabinet(k) for k in range(4)}, 'arcadeOn0': cabinet(0, True), 'arcadeOn1': cabinet(1, True), 'arcadeBig': big, 'flameBig0': lambda: flame(0), 'flameBig1': lambda: flame(1)}
def items(): return {k: f() for k, f in THINGS.items()}
if __name__ == '__main__':
    import sys; from PIL import Image; A = items(); W = 700; x = y = h = 0; pos = []
    for c in A.values():
        if x + c.W > W: x = 0; y += h + 8; h = 0
        pos.append((x, y)); x += c.W + 8; h = max(h, c.H)
    o = D(W, y + h); o.r(0, 0, W, y + h, '#463b38'); [o.put(c, *p) for c, p in zip(A.values(), pos)]; Image.fromarray(o.a).resize((W * 2, (y + h) * 2), 0).save(sys.argv[1])
