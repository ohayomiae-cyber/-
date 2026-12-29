"""3스테이지: 공연장 뒤의 소품 하역장. 지붕이 있어 어둡고, 높은 창으로만 새벽빛이 든다. 좌표는 도트(D)."""
import numpy as np
from pix import *
from hospital import D
from street import CR, GN, K0, LT, MT, RIM, WD, WN, BIG, SML, board, foliage
from plaza import BZ, ST, SUNF, lyre, sunmark
from text import text

PL = ['#231a30', '#43302e', '#6e4a3a', '#99694a', '#cf9a62', '#f2cd8c']                                                      # 무대 소품의 나무와 물감
RP = ['#3a2a30', '#7a5a48', '#b8906a', '#e4c498']
def planks(c, x, y, w, h, step=12, P=PL, lit=True):
    c.r(x, y, w, h, P[2]); [(c.r(x, y + j, w, 1, P[3]), c.r(x, y + j + step - 1, w, 1, P[1])) for j in range(0, h - step + 1, step)]
    for j in range(0, h, step): (j // step) % 2 and c.r(x + w // 3, y + j, 1, step, P[1]); c.r(x + (j * 7) % max(1, w - 14), y + j + step // 2, 9, 1, P[1])
def crate(w, h, k=0):
    """나무 상자"""
    def f():
        c = D(w, h); r = c.r; r(0, 0, w, h, K0); planks(c, 2, 2, w - 4, h - 4); k == 1 and (c.ln(8, h - 8, w - 9, 7, K0, 10), c.ln(8, h - 8, w - 9, 7, PL[3], 7), c.ln(7, h - 11, w - 12, 6, PL[4], 1)); [(r(x, 1, 8, h - 2, PL[3]), r(x, 1, 1, h - 2, PL[4]), r(x + 7, 1, 1, h - 2, PL[1])) for x in (1, w - 9)]; [(r(1, y, w - 2, 7, PL[3]), r(1, y, w - 2, 1, PL[5] if y < 4 else PL[4]), r(1, y + 6, w - 2, 1, PL[1])) for y in (1, h - 8)]; [r(x, y, 2, 2, K0) for x in (4, w - 6) for y in (4, h - 6)]
        if k == 2: r(w // 2 - 18, h // 2 - 9, 36, 17, K0); r(w // 2 - 17, h // 2 - 8, 34, 15, '#e8d4b8'); c.tx('취급', w // 2, h // 2 - 7, '#a83440', SML) if 0 else c.tx('조심', w // 2, h // 2 - 7, '#a83440', SML)
        if k == 3: sunmark(c, w / 2 - .5, h / 2 - .5, 6, BZ[1], BZ[3])
        return c
    return f
def case():
    """모서리에 쇠를 댄 장비 상자"""
    c = D(72, 48); r = c.r; r(0, 0, 72, 44, K0); r(2, 2, 68, 40, '#2a2f4c'); r(2, 2, 68, 3, '#5a6488'); r(2, 20, 68, 4, K0); r(2, 21, 68, 2, MT[3]); [(r(x, y, 9, 9, K0), r(x + 1, y + 1, 7, 7, MT[3]), r(x + 1, y + 1, 7, 2, MT[4])) for x in (1, 62) for y in (1, 34)]; [(r(x, 16, 10, 12, K0), r(x + 1, 17, 8, 10, MT[3]), r(x + 1, 17, 8, 2, MT[4])) for x in (18, 44)]; [(r(x, 43, 9, 5, K0), r(x + 2, 44, 5, 3, MT[2])) for x in (8, 55)]; r(29, 29, 14, 6, '#e8d4b8'); return c
def window():
    """높은 창. 동트는 하늘이 보인다"""
    c = D(120, 74); r = c.r; r(0, 0, 120, 74, K0); r(2, 2, 116, 70, MT[1]); r(2, 2, 116, 2, MT[3]); r(5, 5, 110, 64, K0); [r(6, 6 + j, 108, 1, ['#b77f94', '#d08e92', '#e6a28c', '#f3bc88', '#fbd592'][min(4, j // 13)]) for j in range(62)]
    for x, h in ((6, 16), (22, 26), (40, 13), (54, 21), (74, 30), (90, 17), (102, 23)): r(x, 68 - h, 16 if x < 100 else 12, h, '#8a5f86'); r(x, 68 - h, 16 if x < 100 else 12, 1, '#ffe3ae')
    [r(x, 5, 3, 64, K0) for x in (40, 78)]; r(5, 35, 110, 3, K0); [r(x + 1, 5, 1, 64, MT[2]) for x in (40, 78)]; r(5, 36, 110, 1, MT[2]); r(0, 70, 120, 4, K0); r(1, 70, 118, 3, MT[3]); r(1, 70, 118, 1, SUNF); return c
def rack():
    """무대 의상이 걸린 옷걸이"""
    c = D(136, 112); r = c.r; r(4, 6, 128, 5, K0); r(5, 7, 126, 3, MT[3]); r(5, 7, 126, 1, MT[4]); [(r(x, 8, 5, 98, K0), r(x + 1, 9, 3, 96, MT[2]), r(x + 3, 9, 1, 96, MT[4])) for x in (4, 127)]; [(r(x, 100, 16, 5, K0), r(x + 1, 101, 14, 3, MT[2]), c.ds(x + 3, 107, 3.4, K0), c.ds(x + 13, 107, 3.4, K0)) for x in (0, 120)]
    for i, (x, w, h, a, b, d, tr) in enumerate(((14, 20, 74, '#7a2436', '#b04048', '#4a1628', '#e8b04c'), (33, 18, 62, '#3a4a7a', '#6478a8', '#232c50', '#d8e0f4'), (50, 22, 80, '#c89a48', '#f0cc78', '#7a5428', '#fff0c0'), (71, 18, 66, '#4a6a4a', '#7a9a60', '#28402e', '#e0d090'), (88, 20, 76, '#e0d0c0', '#fff4e4', '#a08a96', '#c4804c'), (107, 18, 58, '#5a3a6e', '#8a64a0', '#36224a', '#f0c8e0'))):
        r(x + w / 2 - 1, 8, 2, 7, MT[4])
        for j in range(h): v = j / h; ww = w * (.62 + .1 * np.sin(v * 3) + .34 * v); X = x + w / 2; e = 14 + j; r(X - ww / 2 - 1, e, ww + 2, 1, K0); r(X - ww / 2, e, ww, 1, a); r(X - ww / 2, e, 3, 1, d); r(X + ww / 2 - 3, e, 2, 1, b); j > 18 and [r(X - ww * .2 + k * ww * .22, e, 1, 1, d) for k in range(3)]
        r(x + w / 2 - w * .3, 14, w * .6, 2, tr); r(x + w / 2 - w * .34, 14 + h * .34, w * .68, 3, tr); r(x + w / 2 - w * .46, 14 + h - 4, w * .94, 2, tr); r(x + w / 2 - w * .5, 14 + h, w, 1, K0)
    return c
def bigsun():
    """바퀴 달린 받침에 세운 무대용 태양: 합판에 금칠을 했다"""
    c = D(168, 176); Y, X = np.mgrid[:176, :168]; cx, cy = 83.5, 76; a = np.arctan2(Y - cy, X - cx); d = np.hypot(X - cx, Y - cy)
    for i in range(16):                                                                                                  # 빛살
        t = i * np.pi / 8; L = 74 if i % 2 == 0 else 62; w = 9 if i % 2 == 0 else 7
        for q, o in ((K0, 2), (BZ[1], 0), (BZ[3], -2.4)):
            n = np.abs((X - cx) * -np.sin(t) + (Y - cy) * np.cos(t)); u = (X - cx) * np.cos(t) + (Y - cy) * np.sin(t); wave = np.sin(u * .16) * 2.4 if i % 2 else 0; m = (u > 34) & (u < L + (o if o > 0 else o)) & (np.abs((X - cx) * -np.sin(t) + (Y - cy) * np.cos(t) - wave) < (w + o * .7) * np.clip((L + o - u) / 26, 0, 1)); c.mask(m, q)
    c.mask(d < 44, K0); c.mask(d < 42.4, BZ[1]); c.mask(d < 39, BZ[3]); c.mask((d < 39) & ((X - cx) * .5 - (Y - cy) > 17), BZ[4]); c.mask((d < 39) & ((X - cx) * .5 - (Y - cy) < -24), BZ[2]); c.mask((d < 34) & (d > 32.4), BZ[1])
    r = c.r; [(r(cx + s * 13 - 6, 66, 13, 3, BZ[0]), r(cx + s * 13 - 4, 69, 9, 5, BZ[0]), r(cx + s * 13 - 1, 70, 3, 3, BZ[4])) for s in (-1, 1)]; r(82, 72, 3, 13, BZ[1]); r(80, 85, 8, 2, BZ[1]); r(72, 94, 24, 3, BZ[0]); r(76, 97, 16, 2, BZ[1]); r(70, 92, 3, 3, BZ[0]); r(95, 92, 3, 3, BZ[0])      # 칠한 얼굴
    for x in (58, 104): r(x, 116, 7, 44, K0); r(x + 1, 116, 5, 43, PL[2]); r(x + 4, 116, 2, 43, PL[4])
    r(34, 154, 100, 12, K0); planks(c, 35, 155, 98, 10, 10); r(35, 155, 98, 1, PL[5]); [(c.ds(x, 168, 7.4, K0), c.ds(x, 168, 5.6, MT[2]), c.ds(x, 168, 2.4, MT[4])) for x in (48, 120)]; return c
def moon():
    """매달아 쓰는 초승달과 별"""
    c = D(112, 150); Y, X = np.mgrid[:150, :112]; r = c.r; [(r(x, 0, 2, 40, RP[0]), r(x, 0, 1, 40, RP[2])) for x in (40, 72)]; d = np.hypot(X - 52, Y - 82); e = np.hypot(X - 72, Y - 72); c.mask((d < 48) & (e > 37), K0); m = (d < 46) & (e > 39.4); c.mask(m, '#9a90b8'); c.mask(m & (d > 40), '#6f6694'); c.mask(m & (e < 45), '#d8d0ec'); c.mask(m & (Y > 112), '#7f75a4'); c.mask(m & (e < 42), '#fbf4ff')
    for x, y, s in ((92, 54, 11), (84, 96, 8), (102, 84, 6)):
        r(x, 0, 1, y - s, RP[1])
        for i in range(-s, s + 1): w = max(0, (s - abs(i)) // (2 if abs(i) > s // 3 else 1) - (s // 3 if abs(i) <= s // 3 else 0)); w = int((s - abs(i)) * .45); r(x - w - 1, y + i, w * 2 + 3, 1, K0)
        for i in range(-s + 2, s - 1): w = int((s - 1 - abs(i)) * .4); r(x - w, y + i, w * 2 + 1, 1, BZ[3] if i > -1 else BZ[4])
        for i in range(-s, s + 1): w = int((s - abs(i)) * .3); r(x + i, y - w, 1, w * 2 + 1, BZ[3])
    return c
def waves():
    """합판을 물결 모양으로 자른 세 겹 바다"""
    c = D(196, 74); Y, X = np.mgrid[:74, :196]
    for k, (a, b, h, ph) in enumerate((('#28406a', '#3f6490', 12, 0), ('#2f5f86', '#5a94b0', 28, 2.1), ('#3a7e9a', '#8accd0', 44, 4.4))):
        u = (X + ph * 14) % 40 / 40; top = h + np.where(u < .62, 13 * np.sin(u / .62 * np.pi / 2), 13 * np.cos((u - .62) / .38 * np.pi / 2)) * -1 + 13; c.mask((Y > top - 2) & (X > 1) & (X < 194), K0); m = (Y > top) & (X > 2) & (X < 193); c.mask(m, a); c.mask(m & (Y < top + 4), b); c.mask(m & (Y < top + 2), '#d8f0ec' if k == 2 else b)
    c.r(0, 66, 196, 8, K0); c.r(1, 67, 194, 6, PL[2]); c.r(1, 67, 194, 1, PL[4]); return c
def flat_tree():
    """합판 나무: 뒤에서 버팀목으로 세워 둔다"""
    c = D(110, 172); r = c.r; c.ln(76, 96, 104, 168, K0, 6); c.ln(76, 96, 104, 168, PL[2], 3); r(42, 90, 22, 80, K0); r(44, 90, 18, 79, PL[2]); r(56, 90, 5, 79, PL[3]); [r(46 + (j * 5) % 9, 96 + j * 9, 7, 1, PL[1]) for j in range(8)]
    Y, X = np.mgrid[:172, :110]
    for q, o in ((K0, 2), ('#2f5a4c', 0), ('#4f8058', -5)): m = np.zeros((172, 110), bool); [m.__ior__(np.hypot(X - x - (4 if o < 0 else 0), Y - y + (4 if o < 0 else 0)) < rr + o) for x, y, rr in ((53, 34, 30), (28, 58, 24), (78, 60, 25), (52, 74, 27))]; c.mask(m, q)
    [(r(x, y, 7, 2, '#8fae64'), r(x + 2, y + 2, 4, 1, '#8fae64')) for x, y in ((40, 24), (60, 18), (72, 46), (24, 50), (50, 58), (84, 62), (36, 76), (62, 80))]; [(c.ds(x, y, 4.4, K0), c.ds(x, y, 3.2, '#d8603c'), r(x, y - 2, 2, 2, '#ffc08a')) for x, y in ((34, 40), (66, 34), (82, 74), (48, 88))]; r(22, 164, 70, 8, K0); r(23, 165, 68, 6, PL[2]); r(23, 165, 68, 1, PL[4]); return c
def colm():
    """속이 빈 무대 기둥: 부러진 머리에서 합판 살이 보인다"""
    c = D(60, 168); r = c.r; r(8, 14, 44, 140, K0); [(r(10 + i * 8, 14, 7, 140, (ST[1], ST[2], ST[3], ST[4], ST[4])[i]), r(16 + i * 8, 14, 1, 140, ST[1])) for i in range(5)]; r(49, 14, 2, 140, ST[5]); r(2, 4, 56, 11, K0); r(3, 5, 54, 9, ST[3]); r(3, 5, 54, 2, ST[5]); r(2, 152, 56, 16, K0); r(3, 153, 54, 14, ST[2]); r(3, 153, 54, 2, ST[5]); r(14, 78, 24, 22, K0); r(16, 80, 20, 18, PL[0]); [r(16, y, 20, 2, PL[2]) for y in (84, 91)]; r(25, 80, 2, 18, PL[3]); return c
def ropes():
    """무대 장치를 끌어 올리는 밧줄과 모래주머니"""
    c = D(96, 190); r = c.r
    for i, (x, L) in enumerate(((10, 118), (28, 150), (46, 96), (64, 138), (82, 110))):
        r(x - 1, 0, 4, L, K0); r(x, 0, 2, L, RP[2]); [r(x, y, 1, 2, RP[1]) for y in range(i * 2, L, 5)]; w = 9
        for j in range(30): v = j / 29; hw = w * (.45 + .62 * np.sin(min(1, v * 1.25) * np.pi / 2)) * (1 - max(0, v - .85) * 2.2); r(x + 1 - hw - 1, L + j, hw * 2 + 2, 1, K0); j not in (0, 29) and (r(x + 1 - hw, L + j, hw * 2, 1, '#7a5f56' if j > 17 else '#9a7a66'), r(x + 1 + hw - 3, L + j, 2, 1, '#d8b48c'), r(x + 1 - hw, L + j, 3, 1, '#5a4448'))
        r(x - 3, L - 3, 9, 5, K0); r(x - 2, L - 2, 7, 3, RP[3])
    return c
def hoist():
    """쇠사슬 도르래"""
    c = D(48, 150); r = c.r; r(8, 0, 32, 24, K0); r(10, 1, 28, 21, '#b0762c'); r(10, 1, 28, 3, '#f0c060'); r(14, 8, 20, 9, K0); r(15, 9, 18, 7, MT[2])
    for y in range(24, 112, 6): r(21, y, 6, 6, K0); r(22, y + 1, 4, 4, MT[3] if y % 12 else MT[4]); r(23, y + 2, 2, 2, K0)
    for y in range(24, 92, 5): r(35, y, 3, 4, MT[2])
    r(15, 110, 18, 12, K0); r(16, 111, 16, 10, '#b0762c'); r(16, 111, 16, 2, '#f0c060'); P = [(24, 122), (24, 130), (31, 136), (29, 144), (21, 145), (17, 139)]; [c.ln(*a, *b, K0, 7) for a, b in zip(P, P[1:])]; [c.ln(*a, *b, MT[3], 4) for a, b in zip(P, P[1:])]; [c.ln(a[0] + 1, a[1] - 1, b[0] + 1, b[1] - 1, MT[4], 1) for a, b in zip(P, P[1:])]; return c
def face(c, x, y, mad=False, col=('#cbb8a8', '#f0e4d0', '#8a7484')):
    """연극 가면: 웃는 얼굴과 우는 얼굴"""
    for j in range(24): v = j / 23; hw = 10 * (1 - max(0, v - .45) ** 2 * 1.9); c.r(x - hw - 1, y + j, hw * 2 + 2, 1, K0); 0 < j < 23 and (c.r(x - hw, y + j, hw * 2, 1, col[0]), c.r(x + hw - 4, y + j, 3, 1, col[1]), c.r(x - hw, y + j, 3, 1, col[2]))
    for s in (-1, 1): c.r(x + s * 4 - 2, y + 8, 5, 3, K0); c.r(x + s * 4 - 2, y + (6 if (s > 0) else 6), 5, 1, col[2])
    [c.r(x - 4 + i, y + 16 + ((abs(i - 4) // 2) if mad else (2 - abs(i - 4) // 2)), 1, 3, K0) for i in range(9)]
def shelf():
    """소품 선반: 가면, 투구, 항아리, 두루마리"""
    c = D(148, 132); r = c.r; r(0, 0, 148, 132, K0); r(3, 3, 142, 126, PL[0]); [(r(x, 0, 6, 132, PL[2]), r(x + 4, 0, 1, 132, PL[4]), r(x, 0, 1, 132, K0)) for x in (0, 142)]
    for y in (0, 42, 86, 126): r(0, y, 148, 6, K0); r(1, y + 1, 146, 4, PL[3]); r(1, y + 1, 146, 1, PL[5])
    face(c, 22, 14); face(c, 48, 15, True, ('#a89cc0', '#d8d0ec', '#6f6694')); face(c, 74, 14, False, ('#c89a48', '#f0cc78', '#7a5428'))
    for x in (100, 126):                                                                                                 # 볏 달린 투구
        for j in range(30): v = j / 29; hw = (4 + 7 * np.sqrt(min(1, j / 9))) if j < 14 else 11 - (j - 14) * .22; r(x - hw - 1, 12 + j, hw * 2 + 2, 1, K0); 0 < j < 29 and (r(x - hw, 12 + j, hw * 2, 1, BZ[2]), r(x + hw - 5, 12 + j, 4, 1, BZ[3]), r(x - hw, 12 + j, 3, 1, BZ[1]))
        r(x - 7, 24, 6, 3, K0); r(x + 1, 24, 6, 3, K0); r(x - 2, 24, 4, 18, K0); r(x - 1, 21, 2, 9, BZ[4]); r(x - 11, 9, 22, 6, K0); r(x - 10, 9, 20, 4, '#a83a40'); r(x - 10, 9, 20, 1, '#e07060'); [r(x - 9 + i * 3, 10, 1, 3, '#7a2436') for i in range(7)]
    for x, a, b in ((20, '#8a4a38', '#c4785a'), (46, '#3f5a78', '#7a9ab0'), (70, '#8a4a38', '#c4785a')): [(r(x - hw - 1, 62 + j, hw * 2 + 2, 1, K0), r(x - hw, 62 + j, hw * 2, 1, a), r(x + hw - 3, 62 + j, 2, 1, b)) for j, hw in enumerate([5, 5, 4, 3, 3, 4, 6, 8, 9, 10, 10, 10, 10, 9, 9, 8, 7, 7, 6, 6, 5, 5, 5, 5])]; r(x - 9, 71, 18, 2, K0)
    [(r(92 + i * 9, 58 + (i % 3) * 3, 8, 28 - (i % 3) * 3, K0), r(93 + i * 9, 59 + (i % 3) * 3, 6, 27 - (i % 3) * 3, ('#7a2f3a', '#2f4f7a', '#3a6a4c', '#b07a3a', '#5a3a6e')[i]), r(93 + i * 9, 63 + (i % 3) * 3, 6, 2, '#f0d8a0')) for i in range(5)]
    [(c.ds(16 + i * 12 + (j % 2) * 6, 119 - j * 9, 6, K0), c.ds(16 + i * 12 + (j % 2) * 6, 119 - j * 9, 4.6, '#d8c0a4'), c.ds(16 + i * 12 + (j % 2) * 6, 119 - j * 9, 2, '#7a5f56')) for j in range(3) for i in range(5 - j)]; lyre(c, 112, 94, 31, BZ[2], BZ[4]); return c
def limbs():
    """고치다 만 인형의 팔다리가 걸린 줄"""
    c = D(150, 96); r = c.r; r(0, 4, 150, 5, K0); r(1, 5, 148, 3, PL[3]); r(1, 5, 148, 1, PL[5]); W = ('#7a4a34', '#b8784e', '#eab888', '#4a2a28')
    def limb(x, y0, segs):
        r(x, 8, 1, y0 - 8, RP[2]); y = y0
        for h, w in segs: [(r(x - ww / 2 - 1, y + j, ww + 2, 1, K0), 0 < j < h - 1 and (r(x - ww / 2, y + j, ww, 1, W[1]), r(x - ww / 2, y + j, 2, 1, W[0]), r(x + ww / 2 - 2, y + j, 1, 1, W[2]))) for j in range(h) for ww in [w * (1 - .3 * abs(j / h - .35))]]; y += h; c.ds(x, y, 2.6, K0); c.ds(x, y, 1.4, BZ[3])
    limb(16, 18, ((24, 8), (22, 7), (11, 8))); limb(34, 14, ((28, 9), (26, 8), (8, 12))); limb(96, 20, ((24, 8), (22, 7), (11, 8))); limb(134, 15, ((28, 9), (26, 8), (8, 12)))
    r(64, 8, 1, 14, RP[2]); c.ds(64, 34, 13, K0); c.ds(64, 34, 11.6, W[1]); c.ds(67, 30, 7, W[2]); r(53, 34, 23, 1, W[0]); r(63, 23, 1, 22, W[0]); r(57, 46, 15, 6, K0); r(58, 47, 13, 4, W[1]); r(114, 8, 1, 10, RP[2]); [(r(114 - hw - 1, 18 + j, hw * 2 + 2, 1, K0), r(114 - hw, 18 + j, hw * 2, 1, W[1]), r(114 + hw - 3, 18 + j, 2, 1, W[2]), r(114 - hw, 18 + j, 2, 1, W[0])) for j, hw in enumerate([5, 8, 9, 9, 9, 8, 8, 7, 7, 6, 6, 6, 7, 7, 8, 8, 8, 7, 6])]; return c
def sdoor(k=0):
    """무대 뒤 방음문. 누비 쿠션을 댄 두꺼운 문"""
    def f():
        c = D(128, 178); r = c.r; r(0, 20, 128, 158, K0); r(2, 22, 124, 156, MT[1]); r(2, 22, 124, 2, MT[3]); r(120, 22, 5, 156, MT[3]); r(10, 30, 108, 148, K0); r(30, 0, 68, 18, K0); r(31, 1, 66, 16, '#3a1620' if k == 0 else '#16382e'); r(33, 3, 62, 12, '#5a2430' if k == 0 else '#2f9a6a'); c.tx('무대', 64, 3, '#c49a90' if k == 0 else '#e8fff0', SML)
        if k: r(12, 32, 104, 146, '#f6cf8a'); r(12, 32, 104, 60, '#fbe3a6'); r(12, 32, 104, 22, '#fff4cc'); r(12, 150, 104, 28, '#d8976c'); r(12, 32, 12, 146, '#8a3f3a'); r(12, 32, 3, 146, '#c4604a'); r(104, 32, 12, 146, '#6a2c34'); return c
        r(12, 32, 104, 146, '#6a2a38')
        for y in range(32, 178, 18): r(12, y, 104, 1, '#4a1a2a'); [(r(x, y, 1, 18, '#4a1a2a'), r(x + 2, y + 2, min(12, 114 - x), 2, '#8a3a48'), r(x - 1, y - 1, 3, 3, BZ[3])) for x in range(12, 116, 17)]
        r(62, 32, 4, 146, K0); [(r(x, 96, 8, 34, K0), r(x + 1, 97, 6, 32, BZ[2]), r(x + 1, 97, 2, 32, BZ[4])) for x in (50, 70)]; return c
    return f
def inner():
    """안쪽에서 본 하역문. 밀어 올린 채라 동트는 광장이 보인다. 내려오는 덧문(dkSlat)은 게임에서 잘라 그린다"""
    c = D(168, 176); r = c.r; r(0, 0, 168, 176, K0); r(2, 2, 164, 174, MT[1]); r(2, 2, 164, 2, MT[3]); r(160, 2, 5, 174, MT[2]); r(160, 2, 1, 174, MT[3]); r(12, 12, 144, 164, K0); r(2, 8, 164, 3, MT[0])
    for j in range(148): r(16, 14 + j, 136, 1, ['#4d3f74', '#5a477c', '#684f84', '#79598b', '#8c6390', '#a06f93', '#b77f94'][min(6, j // 18)])
    for x, w, h in ((16, 22, 46), (40, 14, 62), (56, 26, 38), (84, 18, 54), (104, 24, 34), (130, 22, 50)): r(x, 162 - h, w, h, '#4a3868'); r(x, 162 - h, w, 1, '#8c6390'); [r(x + 3 + i * 6, 168 - h + k * 10, 2, 3, '#e8b46a') for i in range(w // 7) for k in range((h - 12) // 10) if (i * 5 + k * 3 + x) % 4 == 0]
    r(112, 74, 4, 88, '#2a2044'); r(100, 80, 28, 3, '#2a2044'); [(c.ds(x, 74 if x == 114 else 82, 7, '#f7d9a0'), c.ds(x - 1, 72 if x == 114 else 80, 4, '#fff4d2')) for x in (102, 114, 126)]                       # 광장의 가로등
    foliage(c, 44, 92, 24, 5) if 0 else None; r(38, 104, 5, 58, '#221a3c'); [c.ds(x, y, q, '#2a2348') for x, y, q in ((40, 92, 20), (26, 100, 13), (56, 98, 14), (42, 78, 13))]
    r(16, 160, 136, 3, '#d8a08c'); r(16, 163, 136, 13, '#6a5080'); [r(16, y, 136, 1, '#563f6e') for y in (168, 173)]; r(12, 12, 4, 164, K0); r(152, 12, 4, 164, K0); r(153, 12, 2, 164, MT[1]); return c
def slat():
    """하역문의 덧문. 아래쪽 끝에 노란 손잡이 띠"""
    c = D(138, 164); r = c.r; r(0, 0, 138, 164, MT[1]); [(r(0, y, 138, 1, K0), r(0, y + 1, 138, 1, MT[3]), r(0, y + 2, 138, 1, MT[2])) for y in range(0, 150, 9)]; r(0, 150, 138, 14, K0); r(0, 151, 138, 11, MT[2]); r(0, 151, 138, 1, MT[4]); [r(i, 154, 1, 6, '#e8b43c' if (i // 7) % 2 else '#2a2036') for i in range(138)]; return c
def lampcage(on=1):
    """천장에서 내려온 갓등"""
    def f(): c = D(44, 64); r = c.r; r(21, 0, 3, 40, K0); [r(22 - w, 40 + j, w * 2 + 1, 1, K0) for j, w in enumerate((5, 8, 12, 15, 18, 20, 21))]; [r(22 - w, 41 + j, w * 2 + 1, 1, MT[2]) for j, w in enumerate((5, 9, 12, 15, 18))]; [r(22 + w - 4, 41 + j, 3, 1, MT[4]) for j, w in enumerate((5, 9, 12, 15, 18))]; r(12, 47, 21, 5, K0); r(13, 47, 19, 4, LT[4] if on else '#4a4060'); r(16, 51, 13, 4, K0); r(17, 51, 11, 3, LT[3] if on else '#3a3250'); return c
    return f
def sign(s, arrow=0, col='#2f6a5a'):
    def f(): w = text(s, SML).m.shape[1] + (34 if arrow else 18); c = D(w, 24); c.r(0, 0, w, 24, K0); c.r(1, 1, w - 2, 22, '#e8f0e4'); c.r(3, 3, w - 6, 18, col); c.tx(s, (w - (16 if arrow else 0)) / 2 + (16 if arrow < 0 else 0), 6, '#f4fffa', SML); X = w - 12 if arrow > 0 else 11; arrow and [c.r(X + (i if arrow > 0 else -i), 7 + i, 1, 11 - i * 2, '#f4fffa') for i in range(6)]; arrow and c.r(X - 6 if arrow > 0 else X + 1, 11, 6, 3, '#f4fffa'); return c
    return f
THINGS = dict(dkCrate0=crate(48, 48, 1), dkCrate1=crate(72, 48, 2), dkCrate2=crate(96, 72, 3), dkCase=case, dkWin=window, dkRack=rack, dkSun=bigsun, dkMoon=moon, dkWave=waves, dkTree=flat_tree, dkCol=colm, dkRope=ropes, dkHoist=hoist, dkShelf=shelf, dkLimbs=limbs, dkStage0=sdoor(0), dkStage1=sdoor(1), dkLamp=lampcage(1), dkIn=inner, dkSlat=slat, dkSignA=sign('소품 보관'), dkSignB=sign('무대', 1), dkSignC=sign('인형 수선실'))
def items(): return {k: f() for k, f in THINGS.items()}
if __name__ == '__main__':
    import sys; names = sys.argv[2:] or list(THINGS); S = [(THINGS[n]()) for n in names]; W = 900; x = y = h = 0; pos = []
    for c in S:
        if x + c.W > W: x = 0; y += h + 8; h = 0
        pos.append((x, y)); x += c.W + 8; h = max(h, c.H)
    o = D(W, y + h); o.r(0, 0, W, y + h, '#3d3558'); [o.put(c, *p) for c, p in zip(S, pos)]; from PIL import Image; im = Image.fromarray(o.a); im.resize((W * 2, (y + h) * 2), 0).save(sys.argv[1])
