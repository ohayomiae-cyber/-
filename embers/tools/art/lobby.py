"""야간 정비반 대기실: 벽 타일과 소품. 폐역의 청록과 갈리도록 난로 불빛 같은 따뜻한 색을 쓴다"""
import numpy as np
from pix import *
from text import text
from metro import S_, Y_, R_, GR, CR, F_, T

PL = ['#2c2527', '#3a3130', '#463b38', '#524641', '#64564c', '#7d6c5a']                  # 누런 회벽
WD = ['#24191a', '#3d2822', '#5c3b2b', '#7c5236', '#9c6c44', '#c0905c']                  # 나무
LK = ['#17211f', '#24352f', '#365045', '#4a695a', '#6a8b75', '#93ae92']                  # 사물함
KH = ['#3a3428', '#5a5038', '#857650', '#b3a274', '#ddd0a2']                              # 종이와 천

# ───────── 벽 ─────────
def plaster(seed):
    c = Canvas(T, T); c.rect(0, 0, T, T, PL[2])
    if seed == 1: c.rect(5, 6, 4, 1, PL[1]); c.rect(6, 7, 2, 1, PL[1])
    if seed == 2: c.rect(9, 11, 5, 1, PL[3]); c.rect(2, 3, 3, 1, PL[3])
    if seed == 3: c.line(12, 0, 10, 6, PL[1]); c.line(10, 6, 12, 11, PL[1])
    return c
def dado(k):
    """벽 아래쪽 나무 판. k: top(띠) | 0 | 1"""
    c = Canvas(T, T); c.rect(0, 0, T, T, '#33403a'); c.rect(0, 0, 1, T, '#26302c'); c.rect(1, 0, 1, T, '#3f4e46'); c.rect(8, 0, 1, T, '#26302c'); c.rect(9, 0, 1, T, '#3f4e46')
    if k == 'top': c.rect(0, 0, T, 3, WD[3]); c.rect(0, 0, T, 1, WD[5]); c.rect(0, 3, T, 1, WD[1]); c.rect(0, 4, T, 2, '#26302c')
    if k == 1: c.rect(3, 9, 3, 1, '#26302c')
    return c
def railtop(seed):
    """선로: 자갈, 침목, 레일"""
    c = Canvas(T, T); c.rect(0, 0, T, T, '#161c1f'); r = np.random.default_rng(seed * 5 + 2)
    c.rect(0, 0, T, 2, S_[4]); c.rect(0, 0, T, 1, S_[5]); c.rect(0, 2, T, 1, S_[1]); c.rect(0, 3, T, 2, S_[2]); c.rect(0, 5, T, 1, OUT)
    c.rect(2, 5, 9, 5, '#3a2c28'); c.rect(2, 5, 9, 1, '#574239'); c.rect(2, 9, 9, 1, '#211817'); c.rect(4, 3, 3, 2, S_[3])
    for _ in range(9): x, y = int(r.integers(0, 22)), int(r.integers(16, 23)); c.dots(x, y, 3, 2, ['#2b3538', '#222b2e', '#364246'][int(r.integers(0, 3))])
    return c
def hallwall(seed):
    """출구 계단의 큰 돌벽"""
    c = Canvas(T, T); c.rect(0, 0, T, T, '#2f4148'); c.rect(0, 15, T, 1, '#223036'); c.rect(0, 0, T, 1, '#3a4f56'); c.rect(15 if seed % 2 else 7, 0, 1, T, '#223036')
    if seed == 2: c.rect(1, 1, 6, 14, '#2a3a41')
    if seed == 3: c.line(11, 3, 9, 8, '#223036'); c.line(9, 8, 12, 13, '#223036')
    return c
TILES = [(f'pl{i}', lambda i=i: plaster(i)) for i in range(4)] + [('pdt', lambda: dado('top')), ('pd0', lambda: dado(0)), ('pd1', lambda: dado(1))] + [(f'mrail{i}', lambda i=i: railtop(i)) for i in range(4)] + [(f'hs{i}', lambda i=i: hallwall(i)) for i in range(4)]

# ───────── 대기실 소품 ─────────
def lockers(plug, gone=True):
    """사물함 다섯 칸. 네 번째가 동료의 칸: 문틈으로 충전기 줄이 나와 있다. gone = 동료가 떠난 뒤(사진과 흰 리본)"""
    c = Canvas(122, 82)
    for i in range(5):
        x = 2 + i * 23; mine = i == 3; a = LK if not mine else ['#1a2024', '#2a383e', '#3d535a', '#547078', '#7597a0', '#a4c0c4']
        c.rect(x, 3, 22, 74, a[1]); c.rect(x + 1, 4, 20, 71, a[3]); c.rect(x + 1, 4, 20, 1, a[5]); c.rect(x + 1, 4, 1, 71, a[4]); c.rect(x + 19, 4, 2, 71, a[2])
        for k in range(4): c.rect(x + 6, 10 + k * 3, 10, 1, a[1])
        c.rect(x + 5, 26, 11, 6, KH[3]); c.rect(x + 5, 26, 11, 1, KH[4]); c.rect(x + 7, 29, 7, 1, KH[1]); c.rect(x + 16, 40, 2, 6, S_[5]); c.rect(x + 16, 45, 2, 1, S_[1])
        for k in range(3): c.rect(x + 6, 62 + k * 3, 10, 1, a[1])
    c.rect(1, 77, 118, 4, S_[1]); c.rect(1, 77, 118, 1, S_[3])
    c.rect(50, 48, 9, 11, '#c4532f'); c.rect(50, 48, 9, 1, '#f07850'); c.rect(52, 51, 5, 1, CR[3]); c.rect(52, 53, 5, 1, CR[3])                         # 딱지
    x = 71
    if gone:
        c.rect(x + 4, 35, 13, 10, CR[3]); c.rect(x + 5, 36, 11, 8, '#31565a'); c.rect(x + 7, 39, 3, 5, '#e08a3c'); c.rect(x + 7, 37, 3, 2, '#e8c45a'); c.rect(x + 11, 38, 3, 6, '#55688a'); c.rect(x + 11, 36, 3, 2, '#e4e7df')   # 둘이 찍은 사진
        c.rect(x + 12, 50, 1, 12, CR[3]); c.rect(x + 14, 50, 1, 10, CR[3]); X, Y = c.xy(x + 13, 49); d = np.hypot(X, Y); c.mask(d < 3.6, CR[3]); c.mask(d < 1.6, CR[1])                                                                        # 흰 리본
    if plug: c.curve(lambda q: 70 + 8 * np.sin((q - (x + 19)) / 24 * np.pi * .8), x + 19, 119, '#0a0e10', 2); c.rect(x + 17, 66, 3, 3, '#0a0e10')
    c = c.outline(); c.rect(116, 62, 5, 9, CR[2]); c.rect(116, 62, 5, 1, CR[3]); c.rect(118, 64, 1, 2, OUT); c.rect(118, 68, 1, 2, OUT)
    if plug: c.rect(115, 66, 5, 5, '#1a2024'); c.rect(116, 67, 2, 2, GR[2])
    return c
def workbench():
    """작업대: 바이스, 모루, 자석판에 걸린 공구"""
    c = Canvas(150, 104); c.rect(8, 6, 118, 44, WD[1]); c.rect(9, 7, 116, 42, '#4b4036'); c.rect(9, 7, 116, 1, '#6a5b4a')
    for i in range(12, 124, 7): [c.px(i, j, '#3a312a') for j in (14, 24, 34, 43)]
    c.rect(16, 12, 3, 22, WD[4]); c.rect(12, 11, 11, 6, S_[3]); c.rect(12, 11, 11, 1, S_[5])                                                              # 망치
    c.rect(30, 14, 4, 24, S_[3]); c.rect(30, 14, 1, 24, S_[5]); c.rect(28, 10, 8, 6, S_[3]); c.rect(30, 9, 4, 4, '#4b4036'); c.rect(28, 36, 8, 5, S_[3]); c.rect(30, 38, 4, 4, '#4b4036')           # 스패너
    c.line(44, 11, 48, 24, S_[4], 2); c.line(52, 11, 48, 24, S_[3], 2); c.line(48, 24, 45, 38, R_[2], 3); c.line(48, 24, 52, 38, R_[2], 3)                  # 펜치
    for i, h in enumerate((16, 19, 22, 17)): c.rect(60 + i * 6, 12, 3, 8, [R_[2], Y_[2], '#31565a', R_[2]][i]); c.rect(61 + i * 6, 20, 1, h - 6, S_[5])
    X, Y = c.xy(97, 24); d = np.hypot(X, Y); m = (d < 10) & (d > 5.6); c.mask(m, '#0f1417'); c.mask(m & (np.abs(d - 7.8) < .5), '#2c363c'); c.rect(96, 32, 2, 10, '#0f1417'); c.rect(112, 12, 9, 12, CR[2]); c.rect(114, 15, 5, 1, KH[1]); c.rect(114, 18, 5, 1, KH[1])     # 감긴 전선, 메모
    c.rect(2, 62, 144, 7, WD[3]); c.rect(2, 62, 144, 1, WD[5]); c.rect(2, 63, 144, 2, WD[4]); c.rect(2, 68, 144, 1, WD[1]); [c.rect(x, 65, 9, 1, WD[2]) for x in (12, 40, 77, 118)]
    for x in (8, 132): c.rect(x, 69, 8, 34, WD[2]); c.rect(x, 69, 2, 34, WD[4]); c.rect(x + 6, 69, 2, 34, WD[1])
    c.rect(16, 86, 116, 5, WD[2]); c.rect(16, 86, 116, 1, WD[4]); c.rect(24, 74, 26, 12, R_[1]); c.rect(24, 74, 26, 1, R_[3]); c.rect(24, 79, 26, 1, R_[0]); c.rect(34, 78, 6, 3, S_[4]); c.rect(60, 77, 20, 9, S_[2]); c.rect(60, 77, 20, 1, S_[4]); c.rect(90, 72, 18, 14, KH[1]); c.rect(90, 72, 18, 1, KH[3]); c.rect(96, 76, 6, 2, OUT)     # 공구함, 상자
    c.rect(20, 52, 22, 6, S_[2]); c.rect(20, 52, 22, 1, S_[5]); c.rect(16, 53, 5, 3, S_[3]); c.rect(26, 58, 10, 4, S_[1]); c.rect(23, 61, 16, 2, S_[2])     # 모루
    c.rect(98, 50, 7, 12, S_[2]); c.rect(98, 50, 7, 1, S_[4]); c.rect(107, 50, 7, 12, S_[2]); c.rect(107, 50, 7, 1, S_[4]); c.rect(105, 55, 2, 3, S_[4]); c.rect(114, 55, 9, 2, S_[4]); c.rect(121, 51, 2, 10, S_[3]); c.rect(96, 60, 20, 2, S_[1])    # 바이스
    c.line(140, 61, 136, 40, S_[3], 2); c.line(136, 40, 124, 31, S_[3], 2); c.rect(115, 28, 13, 6, '#2f6b52'); c.rect(115, 28, 13, 1, '#5f9a7a'); c.rect(116, 34, 11, 2, '#ffe9a8')      # 스탠드
    return c.outline()
def staff_lean():
    """작업대에 기대 둔 헤르메스의 지팡이. 뱀이 떠난 자리에 감긴 자국만 남았다"""
    c = Canvas(34, 84); c.line(12, 82, 22, 10, Y_[1], 4); c.line(12, 82, 22, 10, Y_[2], 3); c.line(12, 82, 22, 10, Y_[3], 1); X, Y = c.xy(22.6, 9); c.mask(np.hypot(X, Y) < 4, Y_[2]); c.mask(np.hypot(X + 1, Y + 1) < 2, '#fff0a6')
    for s in (-1, 1):
        for k in range(4): c.line(22 + s * 3, 16 + k * 2, 22 + s * (12 - k * 2.4), 10 + k * 3.2, [CR[3], CR[2], CR[2], CR[1]][k], 2)
    for k in range(6): y = 28 + k * 9; x = 22 - (y - 10) / 7.2; c.line(x - 1, y, x + 3, y - 2, Y_[0])
    return c.outline()
def stove():
    """난로: 연통이 천장까지 이어진다"""
    c = Canvas(46, 150); c.rect(18, 0, 9, 104, S_[1]); c.rect(18, 0, 2, 104, S_[3]); c.rect(25, 0, 2, 104, S_[0]); [(c.rect(16, y, 13, 4, S_[2]), c.rect(16, y, 13, 1, S_[4])) for y in (30, 74, 100)]
    c.rect(4, 104, 38, 5, S_[2]); c.rect(4, 104, 38, 1, S_[4]); c.rect(6, 109, 34, 32, S_[1]); c.rect(6, 109, 3, 32, S_[2]); c.rect(36, 109, 4, 32, S_[0]); c.rect(12, 114, 22, 19, OUT); c.rect(14, 116, 18, 15, E[1]); c.rect(14, 122, 18, 9, E[2]); c.rect(16, 125, 14, 6, E[3]); c.rect(19, 127, 8, 4, E[4]); c.rect(21, 129, 4, 2, E[5])
    [c.rect(x, 116, 1, 15, OUT) for x in (18, 22, 27)]; c.rect(8, 141, 5, 8, S_[2]); c.rect(33, 141, 5, 8, S_[2]); c.rect(12, 135, 22, 2, S_[3])
    c.rect(25, 92, 14, 12, '#7f9b9c'); c.rect(25, 92, 14, 1, '#cfdcd8'); c.rect(36, 93, 3, 11, '#50686c'); c.rect(28, 89, 8, 3, '#7f9b9c'); c.line(25, 98, 21, 93, '#7f9b9c', 2); c.line(27, 90, 32, 85, S_[3]); c.line(32, 85, 38, 90, S_[3])        # 주전자
    return c.outline()
def desk():
    """반장의 책상: 낡은 모니터, 전화기, 서류"""
    c = Canvas(112, 74); c.rect(2, 36, 106, 6, WD[3]); c.rect(2, 36, 106, 1, WD[5]); c.rect(2, 41, 106, 1, WD[1]); c.rect(6, 42, 34, 30, WD[2]); c.rect(6, 42, 34, 1, WD[1]); c.rect(72, 42, 32, 30, WD[2]); c.rect(72, 42, 32, 1, WD[1])
    for y in (45, 54, 63): c.rect(8, y, 30, 8, WD[3]); c.rect(8, y, 30, 1, WD[4]); c.rect(20, y + 3, 6, 2, Y_[2]); c.rect(74, y, 28, 8, WD[3]); c.rect(74, y, 28, 1, WD[4]); c.rect(85, y + 3, 6, 2, Y_[2])
    c.rect(8, 8, 38, 26, CR[1]); c.rect(8, 8, 38, 1, CR[3]); c.rect(8, 8, 1, 26, CR[2]); c.rect(12, 11, 28, 19, OUT); c.rect(13, 12, 26, 17, '#0c2a22'); [c.rect(15, 14 + i * 3, w, 1, GR[2]) for i, w in enumerate((18, 11, 20, 7))]; c.rect(15, 26, 3, 1, GR[3]); c.rect(42, 14, 2, 2, R_[2]); c.rect(18, 34, 18, 2, CR[0])       # 모니터
    c.rect(54, 28, 18, 8, R_[1]); c.rect(54, 28, 18, 1, R_[2]); c.rect(51, 23, 24, 5, R_[1]); c.rect(51, 23, 24, 1, R_[3]); c.rect(51, 27, 5, 3, R_[0]); c.rect(70, 27, 5, 3, R_[0]); c.rect(59, 30, 8, 4, OUT); [c.px(60 + i * 3, 31, CR[2]) for i in range(3)]        # 전화기
    c.rect(80, 32, 20, 4, CR[2]); c.rect(80, 32, 20, 1, CR[3]); c.rect(82, 29, 17, 3, CR[1]); c.rect(82, 29, 17, 1, CR[3]); return c.outline()
def order_board(done):
    """작업 게시판"""
    c = Canvas(98, 66); c.rect(2, 4, 94, 58, WD[2]); c.rect(2, 4, 94, 1, WD[5]); c.rect(4, 6, 90, 54, '#6e5238'); c.rect(4, 6, 90, 1, '#543c2a'); c.rect(16, 0, 66, 10, '#20393b'); c.rect(16, 0, 66, 1, '#6b8876'); t = text('작업 지시', 'Galmuri9'); c.mask(t, CR[3], 49 - t.shape[1] / 2, 1.4)
    for x, y, w, h, k in ((8, 14, 18, 22, 2), (10, 40, 20, 16, 1), (68, 13, 20, 18, 1), (70, 36, 18, 21, 2)): c.rect(x, y, w, h, CR[k]); c.rect(x, y, w, 1, CR[3]); [c.rect(x + 3, y + 5 + i * 3, w - 6 - i % 2 * 4, 1, CR[0]) for i in range((h - 7) // 3)]; c.rect(x + w / 2 - 1, y - 1, 3, 3, '#31708a')
    c.rect(35, 13, 28, 40, CR[3]); c.rect(35, 13, 28, 7, R_[2]); c.rect(35, 13, 28, 1, R_[3]); [c.rect(39, 24 + i * 4, 20 - i % 3 * 5, 1, KH[1]) for i in range(5 if done < 2 else 0)]; c.rect(47, 11, 4, 4, R_[2]); c.rect(47, 11, 2, 1, R_[3])
    if done > 1: [c.rect(39, 26 + i * 6, 20, 1, CR[2]) for i in range(4)]                # 3 = 빈 지시서, 2 = 거기에 손으로 적은 '하부 수로'
    if done == 2:
        [c.rect(x, y, w, h, '#23407a') for x, y, w, h in ((40, 27, 3, 1), (41, 29, 2, 2), (44, 27, 1, 4), (47, 27, 1, 2), (49, 27, 1, 2), (47, 29, 3, 1), (52, 27, 3, 1), (52, 30, 3, 1), (56, 27, 3, 1), (56, 29, 3, 1), (57, 30, 1, 1))]
    if done == 1: X, Y = c.xy(49, 44); d = np.hypot(X, Y); c.mask((d < 8) & (d > 5.8), R_[2]); c.line(45, 44, 48, 47, R_[2], 2); c.line(48, 47, 53, 40, R_[2], 2)
    return c.outline()
def lift(op):
    """점검 승강기"""
    c = Canvas(78, 108); c.rect(1, 1, 76, 107, S_[1]); c.rect(1, 1, 76, 1, S_[4]); c.rect(4, 4, 70, 12, OUT); t = text('점검 승강기', 'Galmuri9'); c.mask(t, '#ffb84a', 39 - t.shape[1] / 2, 5.6); c.rect(5, 18, 68, 90, Y_[2])
    for i in range(-8, 100, 12): [c.dots(R(5) + k, R(18 + i) + k, 1, 9, OUT) for k in range(R(5))]; [c.dots(R(68) + k, R(18 + i) + k, 1, 9, OUT) for k in range(R(5))]
    c.rect(10, 19, 58, 89, OUT)
    if op:
        c.rect(11, 20, 56, 88, '#5a4c3a'); c.rect(11, 20, 56, 6, '#ffe9a8'); c.rect(11, 26, 56, 2, '#c0913f'); [c.rect(x, 28, 1, 72, '#463a2d') for x in (24, 39, 54)]; c.rect(11, 62, 56, 2, S_[4]); c.rect(11, 100, 56, 8, S_[2]); c.rect(11, 100, 56, 1, S_[4])
        for x in (10, 63): [c.line(x + 2 * i, 20, x + 2 * i, 107, S_[2 + i % 2], 1) for i in range(3)]
    else:
        c.rect(11, 20, 56, 88, '#121a1d')
        for x in range(12, 67, 8):                                                                                                                             # 접이식 철망문
            c.rect(x, 20, 2, 88, S_[3]); c.rect(x, 20, 1, 88, S_[5])
            for y in range(20, 104, 16): c.line(x, y, x + 8, y + 16, S_[2]); c.line(x + 8, y, x, y + 16, S_[2])
        c.rect(36, 58, 6, 14, Y_[2]); c.rect(36, 58, 6, 1, Y_[3])
    return c.outline()
def callbox():
    c = Canvas(14, 24); c.rect(2, 2, 10, 20, S_[2]); c.rect(2, 2, 10, 1, S_[5]); X, Y = c.xy(6.5, 8.5); c.mask(np.hypot(X, Y) < 3, GR[2]); c.mask(np.hypot(X + .6, Y + .8) < 1.2, GR[3]); X, Y = c.xy(6.5, 16); c.mask(np.hypot(X, Y) < 3, OUT); return c.outline()
def sofa():
    c = Canvas(104, 44); a, b, d = '#7a3a30', '#a35442', '#4b2224'; c.rect(6, 4, 90, 22, a); c.rect(6, 4, 90, 1, b); c.rect(50, 5, 1, 20, d); c.rect(2, 14, 10, 24, a); c.rect(2, 14, 10, 1, b); c.rect(90, 14, 10, 24, a); c.rect(90, 14, 10, 1, b); c.rect(12, 24, 78, 8, b); c.rect(12, 24, 78, 1, '#c47a5c'); c.rect(12, 31, 78, 6, a); c.rect(50, 24, 1, 8, d); c.rect(12, 37, 78, 1, d); c.rect(8, 38, 5, 5, WD[1]); c.rect(89, 38, 5, 5, WD[1])
    c.rect(22, 9, 12, 8, d); c.rect(23, 10, 10, 6, '#8a4536'); c.line(66, 25, 72, 30, d)
    c.rect(62, 14, 26, 12, '#3a5a70'); c.rect(62, 14, 26, 1, '#6a8ca0'); c.rect(66, 14, 3, 12, '#c9a24a'); c.rect(78, 14, 3, 12, '#c9a24a'); c.rect(62, 25, 26, 1, '#24394a'); return c.outline()                       # 담요
def coats():
    """못에 걸린 안전모와 조끼"""
    c = Canvas(92, 58); c.rect(2, 6, 88, 4, WD[3]); c.rect(2, 6, 88, 1, WD[5]); c.rect(2, 9, 88, 1, WD[1])
    for x, col, hi in ((12, Y_[2], Y_[3]), (36, CR[2], CR[3]), (76, Y_[2], Y_[3])):
        X, Y = c.xy(x, 20); c.mask((np.hypot(X, Y) < 8) & (Y < 1), col); c.mask((np.hypot(X + 1, Y + 1) < 6) & (Y < -2) & (X < 0), hi); c.rect(x - 9, 20, 19, 2, col); c.rect(x - 9, 21, 19, 1, '#5a3c18'); c.rect(x - .5, 9, 1, 4, S_[4])
    x = 50; c.rect(x + 6, 9, 1, 5, S_[4]); [c.run(x + 1 - i * .1, 14 + i, 13 + i * .2, 1, '#d8703a') for i in range(30)]; c.rect(x + 1, 24, 14, 4, '#d8dc80'); c.rect(x + 3, 14, 3, 30, '#d8dc80'); c.rect(x + 10, 14, 3, 30, '#d8dc80'); c.rect(x + 7, 14, 1, 30, '#7a3a30'); c.rect(x - 1, 14, 2, 30, '#a85030'); return c.outline()
def shelf():
    """전선 뭉치와 상자를 쌓은 선반"""
    c = Canvas(82, 92); [(c.rect(x, 2, 4, 89, S_[2]), c.rect(x, 2, 1, 89, S_[4])) for x in (2, 76)]
    for y in (28, 58, 86): c.rect(2, y, 78, 3, S_[3]); c.rect(2, y, 78, 1, S_[5])
    for x, y, w, h, k in ((10, 10, 24, 18, 2), (38, 14, 18, 14, 3), (12, 70, 30, 16, 2), (46, 66, 26, 20, 3)): c.rect(x, y, w, h, WD[k]); c.rect(x, y, w, 1, WD[k + 2]); c.rect(x + w / 2 - 2, y, 4, h, WD[k + 1]); c.rect(x + 3, y + h - 6, 6, 3, CR[1])
    for x, col in ((22, '#c4532f'), (42, '#31708a'), (62, '#2f7a5a')): X, Y = c.xy(x, 47.5); d = np.hypot(X, Y); c.mask(d < 10, S_[1]); c.mask(d < 8.4, col); c.mask((d < 6.8) & (d > 6), S_[1]); c.mask(d < 3.4, S_[3]); c.mask(d < 1.4, OUT)
    c.rect(60, 8, 12, 20, R_[1]); c.rect(60, 8, 12, 1, R_[3]); c.rect(63, 4, 6, 4, S_[3]); c.rect(62, 14, 8, 6, CR[2]); return c.outline()
def dummy():
    """연습용 허수아비: 낡은 작업복을 입힌 표적"""
    c = Canvas(40, 66); c.rect(18, 40, 4, 22, WD[3]); c.rect(18, 40, 1, 22, WD[5]); c.rect(8, 60, 24, 5, WD[2]); c.rect(8, 60, 24, 1, WD[4]); c.rect(4, 22, 32, 5, WD[3]); c.rect(4, 22, 32, 1, WD[5]); X, Y = c.xy(20, 11); c.mask(np.hypot(X, Y) < 8.4, KH[2]); c.mask((np.hypot(X + 2, Y + 2) < 5), KH[3]); c.line(16, 9, 18, 11, OUT); c.line(18, 9, 16, 11, OUT); c.line(23, 9, 25, 11, OUT); c.line(25, 9, 23, 11, OUT); c.rect(16, 15, 9, 1, OUT)
    [c.run(10 - (i > 16) * .5, 20 + i, 21 + (i > 16), 1, '#4b5c78') for i in range(24)]; c.rect(10, 20, 3, 24, '#374560'); c.rect(10, 20, 21, 1, '#7388a4'); X, Y = c.xy(20.5, 32); d = np.hypot(X, Y); c.mask(d < 8, CR[3]); c.mask(d < 5.6, R_[2]); c.mask(d < 3, CR[3]); c.mask(d < 1.3, R_[2]); return c.outline()
def pendant():
    """천장에 매단 갓등"""
    c = Canvas(34, 40); c.rect(16, 0, 1, 24, S_[1]); [c.run(16 - 3 - i * 1.2, 24 + i, 7 + i * 2.4, 1, '#2f6b52') for i in range(9)]; c.rect(12, 24, 2, 9, '#5f9a7a'); c.rect(3, 33, 28, 2, '#1d4236'); c.rect(10, 35, 14, 3, '#fff0b0'); return c.outline()
def frame_small():
    c = Canvas(30, 24); c.rect(1, 1, 28, 22, WD[2]); c.rect(1, 1, 28, 1, WD[5]); c.rect(4, 4, 22, 16, '#31565a'); [(c.rect(6 + i * 5, 11, 3, 9, k), c.rect(6 + i * 5, 8, 3, 3, h)) for i, (k, h) in enumerate((('#55688a', '#e4e7df'), ('#d8703a', '#e6c559'), ('#4a5a4c', '#8a8f8a'), ('#55688a', '#5a4038')))]; return c.outline()
def calendar():
    c = Canvas(26, 34); c.rect(2, 2, 22, 30, CR[3]); c.rect(2, 2, 22, 8, R_[2]); c.rect(2, 2, 22, 1, R_[3]); [[c.rect(5 + i * 4, 14 + j * 4, 2, 1, KH[1]) for i in range(5)] for j in range(4)]; X, Y = c.xy(14, 22.5); d = np.hypot(X, Y); c.mask((d < 3.6) & (d > 2.4), R_[2]); return c.outline()
def pipes(w=160):
    """천장 배관"""
    c = Canvas(w, 22)
    for y, h, a in ((3, 5, S_), (11, 7, ['#24352f', '#2f4a40', '#3f6152', '#567d68', '#7fa58a', '#a9c6a6'])): c.rect(0, y, w, h, a[2]); c.rect(0, y, w, 1, a[4]); c.rect(0, y + 1, w, 1, a[3]); c.rect(0, y + h - 1, w, 1, a[1]); [(c.rect(x, y - 1, 4, h + 2, a[3]), c.rect(x, y - 1, 1, h + 2, a[5]), c.rect(x + 3, y - 1, 1, h + 2, a[1])) for x in range(18, w, 52)]
    c.rect(0, 2, w, 1, OUT); c.rect(0, 8, w, 1, OUT); c.rect(0, 10, w, 1, OUT); c.rect(0, 18, w, 1, OUT); return c
def window_frame(w=224, h=64):
    """선로가 내다보이는 창틀"""
    c = Canvas(w + 8, h + 12); a = np.ones((c.H, c.W), bool); X, Y = c.xy(); hole = (X > 4) & (X < w + 3) & (Y > 4) & (Y < h + 3); c.mask(~hole, WD[2]); c.rect(0, 0, w + 8, 1, WD[4]); c.rect(3, 3, w + 2, 1, WD[1]); [(c.rect(x, 4, 4, h, WD[2]), c.rect(x, 4, 1, h, WD[4]), c.rect(x + 3, 4, 1, h, WD[1])) for x in (w // 3 + 2, w * 2 // 3 + 2)]; c.rect(0, h + 4, w + 8, 5, WD[3]); c.rect(0, h + 4, w + 8, 1, WD[5]); c.rect(0, h + 9, w + 8, 3, WD[1])
    return c

def items():
    return dict(lockers1=lockers(True), lockers0=lockers(False), lockers2=lockers(False, False), workbench=workbench(), staffLean=staff_lean(), stove=stove(), desk=desk(), orders0=order_board(0), orders1=order_board(1), orders2=order_board(2), orders3=order_board(3), lift0=lift(False), lift1=lift(True), callbox=callbox(), sofa=sofa(), coats=coats(), shelf=shelf(), dummy=dummy(), pendant=pendant(), frameS=frame_small(), calendar=calendar(), pipes=pipes(), winframe=window_frame())
