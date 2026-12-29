"""3스테이지: 병원 앞 상가 · 매표소 광장. 가게 앞면, 차양, 길가의 물건, 바닥 타일. 좌표는 모두 도트(D).
동트기 전이라 그늘은 남보라이고, 문을 여는 가게에서만 따뜻한 빛이 샌다."""
import numpy as np
from pix import *
from hospital import D, cells, N as TN
from dawn import V
from text import text

K0 = V[0]
BR = ['#2a1a30', '#432640', '#5f3549', '#7d4a52', '#b07a64']; CR = ['#3a3050', '#57486a', '#786484', '#a08a96', '#d4b6a6']; TL = ['#17223c', '#223452', '#324c6c', '#4c6c84', '#86a3a2']; WD = ['#21142a', '#38222f', '#563539', '#7a5043', '#b0805a']
MT = ['#1d1b32', '#33334e', '#50546f', '#787d95', '#b8b4ba']; GN = ['#13202c', '#1e383b', '#305648', '#52794f', '#8fac60']; LT = ['#6a3742', '#ab623e', '#dd9b4a', '#f9cf7c', '#fff2bc']; CL = ['#1c3a54', '#2f6680', '#5aa6b0', '#a5e0d4', '#e8fff4']; WN = ['#321230', '#571c40', '#862f4c', '#b85358', '#e69a78']
RIM = '#e8b08a'; BIG = 'Galmuri9'; SML = 'Galmuri7'

# ───────── 벽 ─────────
def wall(c, x, y, w, h, mat, P):
    c.r(x, y, w, h, P[2])
    if mat == 'brick':
        for j in range(0, h, 6):
            c.r(x, y + j, w, 1, P[1])
            for i in range((j // 6 % 2) * 8, w, 16): c.r(x + i, y + j + 1, 1, 5, P[1])
            for i in range((j // 6 % 2) * 8 + 1, w, 16): (i * 7 + j * 13) % 11 == 0 and c.r(x + i, y + j + 1, min(15, w - i), 5, P[3]); (i * 5 + j * 3) % 13 == 0 and c.r(x + i, y + j + 1, min(15, w - i), 5, '#533043' if P is BR else P[1])
    elif mat == 'tile':
        for j in range(0, h, 9): c.r(x, y + j, w, 1, P[1])
        for i in range(0, w, 9): c.r(x + i, y, 1, h, P[1])
        for j in range(0, h, 9): [c.r(x + i + 1, y + j + 1, 8 if i + 9 <= w else w - i - 1, 1, P[3]) for i in range(0, w, 9) if (i + j * 2) % 5 < 3]
    elif mat == 'wood':
        for i in range(0, w, 12): c.r(x + i, y, 1, h, P[0]); c.r(x + i + 1, y, 1, h, P[3]); (i * 7) % 5 == 0 and c.r(x + i + 6, y + h // 3, 1, h // 3, P[1])
    else:
        for j in range(18, h, 34): c.r(x + (j * 37) % max(1, w - 30), y + j, 22, 1, P[1]); c.r(x + (j * 37) % max(1, w - 30) + 4, y + j + 1, 13, 1, P[1])
def cornice(c, w, P, h=9):
    c.r(0, 0, w, h + 3, K0); c.r(1, 1, w - 2, h, P[2]); c.r(1, 1, w - 2, 2, '#ffd9a0'); c.r(1, 3, w - 2, 1, RIM); c.r(1, h - 2, w - 2, 3, P[1])
    for i in range(6, w - 8, 14): c.r(i, h - 2, 6, 5, P[3]); c.r(i, h + 2, 6, 1, K0)
def board(c, x, y, w, h, s, fg, bg, hi, font=BIG, glow_=True, sub=None):
    """간판"""
    c.r(x - 2, y - 2, w + 4, h + 4, K0); c.r(x - 1, y - 1, w + 2, h + 2, hi); c.r(x, y, w, h, bg); c.r(x, y, w, 1, hi); t = text(s, font); tw, th = t.m.shape[1], t.m.shape[0]; X, Y = x + (w - tw) // 2, y + (h - th) // 2 - (5 if sub else 0)
    if glow_:
        g = np.zeros((c.H, c.W), bool); g[Y:Y + th, X:X + tw] = t.m; q = g.copy(); q[1:] |= g[:-1]; q[:-1] |= g[1:]; q[:, 1:] |= g[:, :-1]; q[:, :-1] |= g[:, 1:]; c.mask(q, hi)
    ys, xs = np.nonzero(t.m); c.a[ys + Y, xs + X] = (*rgb(fg), 255)
    if sub: c.tx(sub, x + w // 2, Y + th + 4, hi, SML)
def goose(c, x, y):
    """간판을 비추는 등"""
    c.ln(x, y, x, y - 7, K0, 2); c.ln(x, y - 7, x + 7, y - 9, K0, 2); c.r(x + 5, y - 9, 9, 5, K0); c.r(x + 6, y - 8, 7, 3, MT[3]); c.r(x + 7, y - 5, 5, 1, LT[4])
def glass(c, x, y, w, h, lit, P=WD, bars=2, P2=LT):
    """진열창. lit 0 불 꺼짐, 1 켜짐"""
    c.r(x - 4, y - 4, w + 8, h + 8, K0); c.r(x - 3, y - 3, w + 6, h + 6, P[2]); c.r(x - 3, y - 3, w + 6, 1, P[4]); c.r(x - 3, y - 3, 1, h + 6, P[3]); c.r(x - 1, y - 1, w + 2, h + 2, K0)
    if lit: c.r(x, y, w, h, P2[1]); c.r(x, y, w, h * 2 // 3, P2[2]); c.r(x, y, w, h // 4, P2[3]); c.r(x, y, w, 2, P2[4])
    else:
        c.r(x, y, w, h, '#1b1733')
        for i in range(w + h): 0
        for q, ww, col in ((.18, 9, '#2c2850'), (.3, 4, '#2c2850'), (.62, 12, '#28244a')):
            for j in range(h): X = int(x + w * q + (h - j) * .45); c.r(max(x, X), y + j, max(0, min(ww, x + w - X)), 1, col) if X < x + w else 0
def bars(c, x, y, w, h, n, P=WD):
    for i in range(1, n): X = x + w * i // n; c.r(X - 2, y, 4, h, K0); c.r(X - 1, y, 2, h, P[3])
def door(c, x, y, w, h, lit, P=WD, P2=LT, sign=None):
    """유리문. y 는 문 위쪽"""
    c.r(x - 4, y - 4, w + 8, h + 4, K0); c.r(x - 3, y - 3, w + 6, h + 3, P[2]); c.r(x - 3, y - 3, w + 6, 1, P[4]); c.r(x - 1, y - 1, w + 2, h + 1, K0); c.r(x, y, w, h, P[1]); c.r(x, y, 2, h, P[3]); c.r(x + w - 2, y, 2, h, P[0]); gx, gy, gw, gh = x + 6, y + 6, w - 12, h - 32; c.r(gx - 1, gy - 1, gw + 2, gh + 2, K0)
    if lit: c.r(gx, gy, gw, gh, P2[1]); c.r(gx, gy, gw, gh * 2 // 3, P2[2]); c.r(gx, gy, gw, gh // 4, P2[3])
    else:
        c.r(gx, gy, gw, gh, '#1b1733')
        for j in range(gh): X = int(gx + (gh - j) * .4 - 4); (gx <= X < gx + gw) and c.r(X, gy + j, min(6, gx + gw - X), 1, '#2f2a55')
    c.r(x + 5, y + h - 21, w - 10, 15, P[0]); c.r(x + 6, y + h - 20, w - 12, 13, P[2]); c.r(x + w - 8, y + h // 2 - 4, 3, 14, K0); c.r(x + w - 7, y + h // 2 - 3, 1, 12, '#f0c078')
    if sign: tw = text(sign[0], SML).m.shape[1]; X = x + w // 2 - tw // 2; c.r(X - 5, y + 24, tw + 10, 18, K0); c.r(X - 4, y + 25, tw + 8, 16, sign[1]); c.tx(sign[0], x + w // 2, y + 28, sign[2], SML); c.ln(X, y + 24, x + w // 2, y + 17, K0); c.ln(X + tw, y + 24, x + w // 2, y + 17, K0)
def base(c, w, H, P, h=9): c.r(0, H - h, w, h, K0); c.r(0, H - h + 1, w, h - 1, P[1]); c.r(0, H - h + 1, w, 1, P[3])
SHOP_H = 160
def front(w, mat, P): c = D(w, SHOP_H); wall(c, 1, 8, w - 2, SHOP_H - 8, mat, P); c.r(0, 8, 1, SHOP_H, K0); c.r(w - 1, 8, 1, SHOP_H, K0); c.r(1, 12, 5, SHOP_H, P[1]); c.r(w - 6, 12, 5, SHOP_H, P[3]); cornice(c, w, P); return c
def slats(c, x, y, w, h, P=MT):
    """내려진 셔터"""
    c.r(x - 3, y - 3, w + 6, h + 3, K0); c.r(x, y, w, h, P[2])
    for j in range(0, h, 6): c.r(x, y + j, w, 1, P[3]); c.r(x, y + j + 1, w, 1, '#646984'); c.r(x, y + j + 4, w, 2, P[1])
    for i in (0, w - 5): c.r(x + i, y, 5, h, P[1]); c.r(x + i + 1, y, 1, h, P[3])
    c.r(x, y + h - 9, w, 9, P[1]); c.r(x, y + h - 9, w, 1, P[4]); c.r(x + w // 2 - 9, y + h - 6, 18, 3, K0); c.r(x + w // 2 - 8, y + h - 6, 16, 1, P[3])

# ───────── 가게 ─────────
def pharmacy():
    """첫 화살이 꽂히는 약국. 셔터가 내려져 있다"""
    c = front(216, 'plain', CR); board(c, 12, 16, 192, 24, '파나케이아 약국', '#eafff0', '#1d4a42', '#4fae86'); x, y = 22, 28
    for X in (24, 180): c.r(X, 21, 14, 14, '#eafff0'); c.r(X + 1, 22, 12, 12, '#1d4a42'); c.r(X + 5, 23, 4, 10, '#8ff0bc'); c.r(X + 2, 26, 10, 4, '#8ff0bc')
    slats(c, 14, 62, 142, 98); c.r(164, 60, 46, 100, K0); door(c, 168, 66, 38, 94, 0, CR); c.r(174, 82, 26, 30, '#e7dcd0'); c.r(174, 82, 26, 8, '#3f9a78'); c.tx('야간', 187, 91, '#4a3a58', SML); c.r(178, 105, 18, 1, '#a08a96'); c.r(178, 108, 13, 1, '#a08a96'); base(c, 13, SHOP_H, CR); return c
def flower():
    c = front(192, 'wood', GN); board(c, 14, 16, 164, 24, '히아신스 꽃집', '#ffe9f4', '#3a1c4a', '#c06a9a'); glass(c, 16, 66, 96, 62, 1, GN); r = np.random.default_rng(3)
    for i in range(9):                                                                                              # 창 안의 꽃
        X = 22 + i * 10; h = int(r.integers(16, 34)); c.r(X, 128 - 12, 8, 12, WD[1 + i % 2]); [c.ln(X + 4, 116, X + 4 + d, 116 - h + abs(d), GN[1]) for d in (-3, 0, 3)]; col = [('#c04a78', '#ffa8bc'), ('#7a5ac0', '#c4aaf4'), ('#f0c050', '#fff0b0'), ('#e8e0ea', '#ffffff')][i % 4]
        for d, e in ((-4, 2), (3, 0), (0, -5)): c.r(X + 2 + d, 116 - h + e, 5, 5, col[0]); c.r(X + 3 + d, 116 - h + e, 3, 2, col[1])
    bars(c, 16, 66, 96, 62, 2, GN); c.r(12, 134, 104, 18, GN[0]); c.r(13, 135, 102, 16, GN[2]); [c.r(18 + i * 34, 138, 28, 10, GN[1]) for i in range(3)]; door(c, 132, 66, 40, 94, 1, GN, sign=('준비 중', '#f3e6d0', '#5a2c44')); base(c, 128, SHOP_H, GN); return c
def loaf(c, x, y, k=0):
    a, b, d = [('#8a4a34', '#d08a4c', '#ffd690'), ('#7a3c34', '#b8683e', '#f0b064'), ('#a8683c', '#e8b468', '#fff0b8')][k % 3]; w = [15, 11, 9][k % 3]; c.r(x, y - 6, w, 6, a); c.r(x + 1, y - 7, w - 2, 6, b); c.r(x + 2, y - 7, w - 4, 2, d); k % 3 == 0 and [c.r(x + 3 + i * 4, y - 6, 1, 3, a) for i in range(3)]
def bakery():
    c = front(216, 'brick', BR); board(c, 16, 16, 184, 24, '헤스티아 베이커리', '#fff2bc', '#53262e', '#e08c4a'); [goose(c, x, 16) for x in ()]
    glass(c, 62, 64, 136, 66, 1)
    for j, y in enumerate((88, 108, 130)): c.r(62, y - 1, 136, 2, WD[1]); c.r(62, y - 1, 136, 1, WD[4]); [loaf(c, 66 + i * 19 + j * 3, y - 1, (i + j)) for i in range(7)]
    bars(c, 62, 64, 136, 66, 3); c.r(58, 136, 144, 16, WD[0]); c.r(59, 137, 142, 14, WD[2]); [c.r(64 + i * 28, 140, 22, 8, WD[1]) for i in range(5)]; door(c, 14, 66, 38, 94, 1, sign=('영업 중', '#fff2bc', '#7a2f3a')); base(c, 9, SHOP_H, BR); return c
def crate(c, x, y, w, col, k=0):
    """과일이 담긴 나무 상자"""
    a, b, d = col; r = np.random.default_rng(int(x * 7 + y)); n = w // 7
    for j in range(2):
        for i in range(n - j): X, Y = x + 2 + i * 7 + j * 3, y - 12 - j * 5; c.r(X, Y, 6, 6, a); c.r(X + 1, Y, 5, 4, b); c.r(X + 2, Y + 1, 2, 2, d)
    c.r(x - 1, y - 9, w + 2, 9, K0); c.r(x, y - 8, w, 7, WD[2]); c.r(x, y - 8, w, 1, WD[4]); c.r(x, y - 4, w, 1, WD[0]); c.r(x, y - 8, 3, 7, WD[3]); c.r(x + w - 3, y - 8, 3, 7, WD[1])
FRUIT = [('#8a2f34', '#d0523e', '#ffb088'), ('#a8622c', '#f0a040', '#ffe49a'), ('#4a6a34', '#8fae4c', '#dcec94'), ('#5a2f5e', '#8d4f8c', '#d49ac8'), ('#a88a2c', '#ecd050', '#fff6b0')]
def grocer():
    """앞이 트인 청과상"""
    c = front(216, 'plain', TL); board(c, 14, 16, 188, 24, '데메테르 청과', '#fff6d0', '#5a3a1e', '#e8b04c'); c.r(10, 52, 196, 108, K0); c.r(12, 54, 192, 106, '#3a2338'); c.r(12, 54, 192, 60, '#5c3540'); c.r(12, 54, 192, 30, '#8a4f42')
    for j, y in enumerate((92, 116, 140)): c.r(12, y, 192, 3, K0); c.r(12, y, 192, 1, WD[3]); [crate(c, 16 + i * 38 - (j == 2) * 0, y, 34, FRUIT[(i * 2 + j) % 5]) for i in range(5)]
    for i in (48, 108, 168): c.r(i, 54, 1, 9, K0); c.r(i - 3, 63, 7, 6, LT[3]); c.r(i - 2, 64, 5, 5, LT[4])
    c.r(12, 143, 192, 17, WD[0]); c.r(13, 144, 190, 16, WD[1]); [c.r(13 + i * 24, 144, 1, 16, K0) for i in range(8)]; c.r(13, 144, 190, 1, WD[3]); return c
def barber():
    c = front(168, 'tile', CR); board(c, 12, 16, 144, 24, '나르키소스 이발관', '#f0f6ff', '#23305c', '#7d9fd0'); glass(c, 44, 64, 66, 62, 1, MT, P2=CL); c.r(50, 70, 24, 34, K0); c.r(51, 71, 22, 32, '#cfeee6'); c.r(53, 73, 6, 28, '#f4fffa'); c.r(80, 70, 24, 34, K0); c.r(81, 71, 22, 32, '#a5e0d4'); c.r(83, 73, 6, 28, '#e8fff4')
    for X in (58, 88): c.r(X - 4, 104, 16, 12, WN[1]); c.r(X - 3, 100, 12, 14, WN[3]); c.r(X, 116, 6, 10, K0)
    bars(c, 44, 64, 66, 62, 2, MT); c.r(40, 132, 74, 20, CR[0]); c.r(41, 133, 72, 18, CR[2]); door(c, 122, 66, 34, 94, 0, MT, sign=('휴무', '#e7dcd0', '#4a3a58'))
    c.r(18, 66, 14, 46, K0); c.r(19, 72, 12, 34, '#f4eef0'); c.r(16, 64, 18, 7, K0); c.r(17, 65, 16, 5, MT[3]); c.r(16, 106, 18, 7, K0); c.r(17, 107, 16, 5, MT[3])
    for j in range(34): X = (j * 2) % 24; [c.r(19 + (X + o) % 24, 72 + j, min(4, 12 - (X + o) % 24), 1, col) for o, col in ((0, '#c4402f'), (12, '#3a5cb0')) if (X + o) % 24 < 12]
    c.r(28, 72, 3, 34, '#8a7f9a'); base(c, 116, SHOP_H, CR); return c
def lyre(c, x, y, col='#d99a44'): c.r(x, y, 2, 16, col); c.r(x + 12, y, 2, 16, col); c.r(x - 1, y - 2, 3, 3, col); c.r(x + 12, y - 2, 3, 3, col); c.r(x + 1, y + 15, 12, 4, col); c.r(x + 3, y + 18, 8, 2, col); c.r(x, y + 3, 14, 2, col); [c.r(x + 3 + i * 2, y + 5, 1, 11, '#fff0c0') for i in range(5)]
def fiddle(c, x, y, a='#8a3f2c', b='#d07a44'):
    c.r(x + 4, y, 3, 22, K0); c.r(x + 3, y - 2, 5, 4, a); c.r(x + 1, y + 18, 9, 7, a); c.r(x + 2, y + 24, 7, 5, a); c.r(x, y + 28, 11, 9, a); c.r(x + 2, y + 19, 3, 6, b); c.r(x + 1, y + 29, 4, 6, b); c.r(x + 5, y + 4, 1, 28, '#f0d8a0')
def music():
    c = front(192, 'plain', WN); board(c, 14, 16, 164, 24, '오르페우스 악기', '#ffe3a0', '#24182f', '#c98a3c'); glass(c, 56, 64, 120, 66, 1)
    c.r(56, 64, 120, 66, '#4a2a3a'); c.r(56, 64, 120, 30, '#6e3e40'); c.r(56, 64, 120, 3, LT[2]); [c.r(X, 64, 9, 4, LT[4]) for X in (70, 110, 150)]
    for i, X in enumerate((64, 84, 106, 130, 150)): c.r(X + 5, 67, 1, 8, K0); (fiddle(c, X, 76, *[('#8a3f2c', '#d07a44'), ('#6e2c34', '#b0544a')][i % 2]) if i % 2 == 0 else lyre(c, X, 80))
    c.r(56, 122, 120, 8, WD[0]); c.r(56, 121, 120, 1, WD[4]); bars(c, 56, 64, 120, 66, 2); c.r(52, 136, 128, 16, WN[0]); c.r(53, 137, 126, 14, WN[1]); c.r(53, 137, 126, 1, WN[3]); door(c, 12, 66, 34, 94, 0, WN); base(c, 8, SHOP_H, WN); return c
def soup():
    c = front(216, 'wood', WD); board(c, 14, 16, 188, 24, '암브로시아 국밥', '#fff2bc', '#7a2430', '#f0a04c'); glass(c, 70, 62, 130, 60, 1)
    for i in range(6): c.r(74 + i * 21, 62, 18, 28, WN[1]); c.r(75 + i * 21, 62, 16, 26, WN[2]); c.tx('국밥순대술국'[i], 83 + i * 21, 74, '#ffe3a0', SML)          # 차양 끝이 71번째 줄까지 내려온다. 글자는 그 아래에 둔다
    for i in range(3): X = 84 + i * 38; c.r(X, 112, 26, 3, WD[1]); c.r(X + 6, 100, 14, 12, '#8a4f42'); c.r(X + 7, 92, 11, 9, '#5c3540')
    bars(c, 70, 62, 130, 60, 3); c.r(66, 128, 138, 24, WD[0]); c.r(67, 129, 136, 22, WD[2]); [c.r(67 + i * 17, 129, 1, 22, WD[0]) for i in range(8)]; door(c, 16, 66, 42, 94, 1); c.r(12, 62, 50, 35, K0)
    for i in range(3): c.r(13 + i * 16, 63, 15, 33, '#2c3f72'); c.r(14 + i * 16, 73, 13, 1, '#5a74a8'); c.tx('해장국'[i], 21 + i * 16, 78, '#f0e6d8', SML)
    base(c, 11, SHOP_H, WD); return c
def laundry():
    c = front(168, 'tile', TL); board(c, 12, 16, 144, 24, '나우시카 빨래방', '#eaffff', '#174a5e', '#5ac0c8'); glass(c, 14, 64, 96, 88, 1, MT, P2=CL)
    for j in range(2):
        for i in range(3): X, Y = 18 + i * 31, 70 + j * 41; c.r(X, Y, 28, 38, K0); c.r(X + 1, Y + 1, 26, 36, '#d6e4e4'); c.r(X + 1, Y + 1, 26, 7, '#8fb0b8'); c.r(X + 18, Y + 3, 3, 3, '#3a5c70'); c.r(X + 23, Y + 3, 2, 3, '#e8705a'); c.ds(X + 14, Y + 22, 10.5, '#5f8290'); c.ds(X + 14, Y + 22, 8.4, '#1f3a54'); c.ds(X + 12, Y + 19, 3, '#5aa6b0')
    bars(c, 14, 64, 96, 88, 2, MT); door(c, 122, 66, 34, 94, 1, MT, CL, sign=('24시', '#174a5e', '#a5f0e8')); return c
def travel():
    """문을 열지 않은 여행사"""
    c = front(168, 'brick', TL); board(c, 14, 16, 140, 24, '이카로스 여행사', '#bfc9d4', '#2b2a4a', '#5f6590', glow_=False); slats(c, 14, 62, 96, 98); c.r(30, 84, 40, 50, '#cfc2bb'); c.r(31, 85, 38, 26, '#5a74a8'); c.r(31, 100, 38, 11, '#e6ad83'); c.r(45, 88, 9, 9, '#ffe3ae'); c.tx('임대', 50, 115, '#8a3040', SML); c.ln(24, 118, 27, 132, MT[1]); c.ln(78, 78, 84, 74, MT[1]); door(c, 122, 66, 34, 94, 0, MT); base(c, 11, SHOP_H, TL); return c
SHOPS = dict(sPharm=pharmacy, sFlower=flower, sBake=bakery, sFruit=grocer, sBarber=barber, sMusic=music, sSoup=soup, sWash=laundry, sTravel=travel)

def books():
    c = front(192, 'wood', TL); board(c, 14, 16, 164, 24, '칼리오페 서점', '#fff2d8', '#2a1c3e', '#8f78c0'); glass(c, 16, 64, 108, 66, 1); r = np.random.default_rng(9); cols = ['#7a2f3a', '#2f4f7a', '#3a6a4c', '#b07a3a', '#5a3a6e', '#c4a890', '#8a4a2c']
    for y in (88, 109, 130):
        c.r(16, y - 1, 108, 2, WD[1]); c.r(16, y - 1, 108, 1, WD[4]); x = 18
        while x < 120: w, h = int(r.integers(3, 6)), int(r.integers(12, 18)); k = cols[int(r.integers(7))]; (c.r(x, y - 1 - h, w, h, k), c.r(x, y - 1 - h, 1, h, '#e8c8a8' if w > 4 else k), c.r(x, y - h + 2, w, 1, '#f0d8a0')) if r.random() < .86 else None; x += w + 1
    bars(c, 16, 64, 108, 66, 3); c.r(12, 136, 116, 16, TL[0]); c.r(13, 137, 114, 14, TL[2]); door(c, 142, 66, 36, 94, 1, TL, sign=('준비 중', '#f3e6d0', '#2f4f7a')); base(c, 138, SHOP_H, TL); return c
def snack():
    c = front(168, 'tile', WN); board(c, 12, 16, 144, 24, '에로스 분식', '#fff0c4', '#a83440', '#ffb060'); c.r(12, 60, 98, 60, K0); c.r(14, 62, 94, 56, LT[1]); c.r(14, 62, 94, 34, LT[2]); c.r(14, 62, 94, 14, LT[3]); c.r(14, 62, 94, 3, LT[4])
    for q, X, w in (('떡볶이', 16, 36), ('순대', 54, 25), ('어묵', 82, 25)): c.r(X - 1, 62, w + 2, 28, K0); c.r(X, 62, w, 27, '#fff0c4'); c.tx(q, X + w // 2, 75, '#a83440', SML)
    for i, k in enumerate((('#c4402f', '#ff8a5a'), ('#5a3a3a', '#8a6050'), ('#c48a4a', '#f0c884'))): X = 18 + i * 31; c.r(X, 104, 26, 12, K0); c.r(X + 1, 105, 24, 10, MT[3]); c.r(X + 2, 106, 22, 5, k[0]); [c.r(X + 4 + j * 6, 106, 4, 2, k[1]) for j in range(3)]
    c.r(8, 118, 106, 5, K0); c.r(9, 119, 104, 2, WD[4]); c.r(10, 123, 102, 37, K0); c.r(11, 123, 100, 37, WN[2]); [c.r(11 + i * 20, 123, 10, 37, WN[3]) for i in range(5)]; c.r(11, 150, 100, 10, WN[1]); door(c, 122, 66, 34, 94, 1, WN); return c
def tailor():
    """실과 바늘을 파는 집"""
    c = front(168, 'brick', CR); board(c, 12, 16, 144, 24, '아라크네 수선', '#ffe9f4', '#3d1836', '#c06a9a'); glass(c, 56, 64, 98, 66, 1); cols = [('#a83c40', '#e8806a'), ('#d28f42', '#ffd89a'), ('#35705a', '#8ac0a0'), ('#4660a0', '#a0b8e0'), ('#8a4a8a', '#d49ac8')]
    for j, y in enumerate((84, 100)): c.r(56, y, 98, 2, WD[1]); [(c.r(60 + i * 12, y - 10, 9, 10, WD[2]), c.r(61 + i * 12, y - 8, 7, 6, cols[(i + j) % 5][0]), c.r(61 + i * 12, y - 8, 3, 6, cols[(i + j) % 5][1])) for i in range(8)]
    c.r(72, 104, 10, 4, K0); c.r(70, 108, 14, 18, '#8a4a5e'); c.r(72, 108, 5, 18, '#c0788a'); c.r(76, 126, 2, 4, K0); c.r(104, 116, 40, 3, WD[1]); c.r(112, 106, 22, 10, K0); c.r(113, 107, 20, 5, MT[2]); c.r(114, 112, 5, 4, MT[3]); c.r(128, 104, 4, 3, MT[4]); bars(c, 56, 64, 98, 66, 2); c.r(52, 136, 106, 16, CR[0]); c.r(53, 137, 104, 14, CR[2]); door(c, 12, 66, 34, 94, 0, CR); base(c, 8, SHOP_H, CR); return c
SHOPS.update(sBook=books, sSnack=snack, sSew=tailor)

# ───────── 차양 ─────────  맨 윗줄을 밟는다. 끝이 물결 모양인 천
def awning(w, a, b, h=30):
    c = D(w + 8, h + 2); P = dict(red=('#6e2134', '#a83c40', '#d8705a'), cream=('#7f6a80', '#b59a9a', '#f0cfae'), green=('#1d4038', '#35705a', '#6aa878'), blue=('#26366a', '#4660a0', '#84a0cc'), wine=('#3d1836', '#6b2a4c', '#a0506a'), gold=('#8a5230', '#d28f42', '#ffd07a'))
    c.r(3, 0, w + 2, 6, K0); c.r(4, 1, w, 4, MT[2]); c.r(4, 1, w, 1, '#ffdca8')
    for j in range(5, h - 6):
        q = (j - 5) / (h - 11); x0, x1 = int(4 - 4 * q), int(4 + w + 4 * q); c.r(x0, j, x1 - x0, 1, K0)
        for i in range((w + 8) // 12 + 1): X0, X1 = max(x0 + 1, x0 + i * 12), min(x1 - 1, x0 + i * 12 + 12); p = P[a if i % 2 else b]; X1 > X0 and c.r(X0, j, X1 - X0, 1, p[2] if j < 8 else p[1])
    for i in range((w + 8) // 12 + 1):                                                                            # 앞으로 늘어진 단
        X0, X1 = max(1, i * 12), min(w + 7, i * 12 + 12); p = P[a if i % 2 else b]
        if X1 <= X0: continue
        c.r(X0, h - 6, X1 - X0, 5, p[0]); c.r(X0 + 1, h - 1, X1 - X0 - 2, 1, p[0]); c.r(X0 + 1, h, max(0, X1 - X0 - 2), 1, K0); c.r(X0, h - 6, X1 - X0, 1, p[1])
    c.r(0, h - 7, 1, 6, K0); c.r(w + 7, h - 7, 1, 6, K0); return c
AWN = {f'aw{k}{w}': (lambda w=w * 24, a=a, b=b: awning(w, a, b)) for k, a, b in (('R', 'red', 'cream'), ('G', 'green', 'cream'), ('B', 'blue', 'cream'), ('W', 'wine', 'gold')) for w in (6, 8)}
# ───────── 병원 정면 ─────────
HW = ['#24324a', '#33506a', '#4e7486', '#7a9ea2', '#cfe0d4']
def hospital(h=236, w=408):
    """중앙재생병원 정문. 문은 따로(hDoor) 놓는다"""
    c = D(w, h); wall(c, 1, 8, w - 2, h - 8, 'tile', HW); c.r(0, 8, 1, h, K0); c.r(w - 1, 8, 1, h, K0); c.r(1, 12, 6, h, HW[1]); c.r(w - 7, 12, 6, h, HW[3]); cornice(c, w, HW); board(c, 84, 18, 240, 30, '중앙재생병원', '#f4fffa', '#14414e', '#5ac0b8')
    for X in (92, 304): c.r(X, 24, 12, 18, '#5ac0b8') if 0 else None
    c.r(98, 25, 3, 16, '#a5f0e0'); c.r(92, 31, 15, 3, '#a5f0e0'); c.r(307, 25, 3, 16, '#a5f0e0'); c.r(301, 31, 15, 3, '#a5f0e0')
    for i, X in enumerate((14, 70, 292, 348)):                                                                  # 2층 병실의 창
        glass(c, X, 66, 46, 34, i in (1, 2), HW, P2=CL); c.r(X + 22, 66, 2, 34, K0)
        if i in (1, 2): c.r(X, 66, 46, 7, '#8fc8c8'); [c.r(X + 2 + j * 5, 73, 1, 27, '#7fbcc0') for j in range(4)]
    c.r(124, 58, 160, 14, K0); c.r(125, 59, 158, 12, HW[2]); c.r(125, 59, 158, 2, '#ffd9a0'); c.r(125, 67, 158, 4, HW[0]); [c.r(133 + i * 25, 69, 14, 2, CL[4]) for i in range(6)]                    # 현관 처마와 등
    c.r(134, 72, 140, h - 72, K0); c.r(136, 72, 136, h - 72, HW[1]); c.r(136, 72, 136, 21, HW[0]); board(c, 160, 73, 88, 19, '응급실', '#fff0e4', '#a8283a', '#f07858', SML, False)
    for X in (20, 306): glass(c, X, 134, 76, 62, 0, HW); c.r(X + 37, 134, 2, 62, K0); c.r(X - 6, 200, 88, 5, K0); c.r(X - 5, 201, 86, 3, HW[3])
    c.r(22, 150, 30, 22, '#28405a'); c.r(101, 134, 30, 40, K0); c.r(102, 135, 28, 38, '#e4ece2'); c.r(102, 135, 28, 15, '#2f7a78'); c.tx('진료', 116, 137, '#f4fffa', SML); [c.r(106, 154 + i * 4, 19 - (i * 5) % 9, 1, HW[2]) for i in range(5)]; base(c, 140, h, HW, 14); c.r(268, h - 14, w - 268, 14, K0); c.r(268, h - 13, w - 268, 13, HW[1]); c.r(268, h - 13, w - 268, 1, HW[3]); return c
def hdoor(op, W=120, H=143):
    """정문의 자동문"""
    def f():
        c = D(W, H); I = W - 14; w = I // 2; c.r(0, 0, W, H, K0); c.r(2, 2, W - 4, H, HW[2]); c.r(2, 2, W - 4, 1, HW[4]); c.r(6, 8, W - 12, H, K0); c.r(7, 9, I, H, CL[2]); c.r(7, 9, I, 52, CL[3]); c.r(7, 9, I, 5, CL[4]); [c.r(20 + i * 34, 18, 20, 4, CL[4]) for i in range(3)]; c.r(7, H - 24, I, 24, CL[1]); c.r(7, H - 14, I, 14, '#2a5a74')
        c.r(16, H - 58, 44, 28, '#4a94a2'); c.r(16, H - 60, 44, 3, '#7fc4c4'); c.r(24, H - 74, 9, 15, '#3f8494'); c.r(23, H - 80, 11, 8, '#3f8494'); c.r(74, H - 88, 24, 58, '#4a94a2'); c.r(78, H - 82, 16, 14, CL[3])                                                         # 안쪽: 접수대와 자판기의 그림자
        for i in (0, 1):
            X = (7 - w + 11 if op else 7) if i == 0 else (7 + I - 11 if op else 7 + w)
            for x in range(w):
                q = X + x
                if 7 <= q < 7 + I: edge = x < 3 or x > w - 4; c.r(q, 9, 1, H, HW[3] if x in (1, w - 2) else HW[1]) if edge else (c.r(q, 9, 1, 3, HW[1]), c.r(q, H - 6, 1, 6, HW[1]), c.r(q, H - 6, 1, 1, HW[3]), c.r(q, H - 56, 1, 3, '#e8fff4' if (x // 4) % 2 else '#5ac0b8'))
            for j in range(12, H - 6):
                q = X + 8 + (H - 6 - j) // 4; [c.r(q + o, j, 1, 1, '#c4f2e8') for o in range(5) if 7 < q + o < 6 + I and 3 < q + o - X < w - 4 and c.a[j, q + o, 1] < 250]
        c.r(46, 3, 28, 4, K0); c.r(47, 4, 26, 2, '#27b37f' if op else '#5a7a80'); return c
    return f

# ───────── 길가의 물건 ─────────
CO = ['#2a2440', '#413a5c', '#5d5676', '#857c94', '#c4b0ac']
def pole():
    """전봇대. 까마귀가 앉는 가로대"""
    c = D(92, 292); c.r(41, 6, 12, 286, K0); c.r(42, 7, 10, 285, CO[2]); c.r(42, 7, 2, 285, CO[1]); c.r(49, 7, 2, 285, CO[3]); c.r(51, 7, 1, 285, '#d9a08a'); [c.r(43, y, 8, 1, CO[1]) for y in range(60, 236, 23)]
    for y, w in ((14, 80), (34, 64)):
        c.r(47 - w // 2, y, w, 6, K0); c.r(48 - w // 2, y + 1, w - 2, 4, WD[3]); c.r(48 - w // 2, y + 1, w - 2, 1, RIM)
        for X in (51 - w // 2, 47 - w // 4, 45 + w // 4, 41 + w // 2): c.r(X - 1, y - 7, 6, 8, K0); c.r(X, y - 6, 4, 6, '#8a4f42'); c.r(X, y - 6, 4, 2, '#e0a07a')
    c.r(18, 50, 24, 40, K0); c.r(19, 51, 22, 38, CO[2]); c.r(19, 51, 4, 38, CO[1]); c.r(35, 51, 4, 38, CO[3]); [c.r(19, y, 22, 1, CO[1]) for y in (58, 82)]; c.r(22, 46, 4, 5, '#8a4f42'); c.r(32, 46, 4, 5, '#8a4f42'); c.ln(41, 40, 24, 47, K0)
    for j in range(248, 284): [c.r(42 + i, j, 1, 1, '#e8b43c' if ((i + j) // 6) % 2 else '#2a2036') for i in range(10)]
    c.r(36, 126, 22, 30, K0); c.r(37, 127, 20, 28, '#e7d6c4'); c.r(37, 127, 20, 9, '#b8404a'); c.r(40, 140, 13, 1, '#8a7080'); c.r(40, 143, 9, 1, '#8a7080'); c.r(40, 146, 12, 1, '#8a7080'); [c.r(39 + i * 4, 152, 1, 4, '#8a7080') for i in range(5)]; return c
def lamp():
    """가로등. 아직 켜져 있다"""
    c = D(66, 214); c.r(11, 16, 6, 198, K0); c.r(12, 17, 4, 197, CO[1]); c.r(14, 17, 1, 197, CO[3]); c.r(8, 190, 12, 24, K0); c.r(9, 191, 10, 23, CO[1]); c.r(16, 191, 2, 23, CO[3]); c.r(8, 188, 12, 3, K0)
    for i in range(38): y = int(16 - 10 * np.sin(i / 38 * 1.57)); c.r(13 + i, y - 1, 1, 6, K0); c.r(13 + i, y, 1, 3, CO[1]); c.r(13 + i, y, 1, 1, RIM)
    c.r(44, 3, 21, 9, K0); c.r(45, 4, 19, 5, CO[2]); c.r(45, 4, 19, 1, RIM); c.r(47, 9, 15, 3, LT[4]); return c
def vend():
    c = D(60, 100); c.r(0, 0, 60, 98, K0); c.r(1, 1, 58, 95, '#8a2c40'); c.r(1, 1, 58, 2, '#e88a70'); c.r(54, 1, 5, 95, '#b84a50'); c.r(1, 1, 4, 95, '#5a1c34'); c.r(6, 8, 46, 48, K0); c.r(7, 9, 44, 46, CL[3]); c.r(7, 9, 44, 6, CL[4])
    for j in range(3):
        for i in range(6): X, Y = 10 + i * 7, 17 + j * 14; q = [('#c4402f', '#ff9a80'), ('#2f6aa8', '#8ac0ec'), ('#3a8a5a', '#9ae0a0'), ('#e0a030', '#ffe49a')][(i + j * 2) % 4]; c.r(X, Y, 5, 9, q[0]); c.r(X + 1, Y, 1, 8, q[1]); c.r(X, Y, 5, 1, '#e8f0f0'); c.r(X, Y + 10, 5, 1, '#3f8494')
    c.tx('넥타르', 29, 60, '#ffe3a0', SML); c.r(40, 74, 10, 12, K0); c.r(41, 75, 8, 10, MT[3]); c.r(43, 77, 4, 1, K0); c.r(43, 80, 3, 3, '#9ff5c8'); c.r(8, 80, 28, 12, K0); c.r(9, 81, 26, 10, '#3a1430'); c.r(4, 97, 8, 3, K0); c.r(48, 97, 8, 3, K0); return c
def truck():
    """짐을 내리던 용달차. 짐칸 위로 올라설 수 있다"""
    c = D(222, 122); f = c.r; f(0, 24, 140, 74, K0); f(2, 26, 136, 70, '#c9b6b0'); f(2, 26, 136, 3, '#ffe3c0'); f(2, 29, 136, 1, '#e8cfc0'); f(2, 78, 136, 18, '#8f7f90'); f(2, 26, 6, 70, '#8f7f90'); f(132, 26, 6, 70, '#e6d2c4'); [f(14 + i * 22, 32, 1, 60, '#a8979c') for i in range(6)]
    c.tx('헤르메스 택배', 70, 42, '#2c5f8a', BIG); f(20, 62, 100, 3, '#e08a3c'); f(20, 67, 72, 3, '#2c5f8a')
    for i, y in enumerate((44, 48, 52)): f(4, y, 9 - i * 2, 2, '#e08a3c')
    for j in range(40, 98): x1 = 196 + min(18, max(0, (j - 40) * 18 // 26)); f(142, j, x1 - 142, 1, K0); j > 41 and (f(144, j, x1 - 146, 1, '#3f6f9a'), f(x1 - 5, j, 3, 1, '#6f9cc0'))
    f(144, 42, 52, 2, '#a8c4d8')
    for j in range(49, 73): x1 = 194 + min(16, max(0, (j - 42) * 18 // 26)) - 4; f(171, j, x1 - 171, 1, '#1f2a4a'); X = 182 + (72 - j) // 3; f(X, j, 6, 1, '#4f6f9a'); f(170, j, 1, 1, K0)
    f(170, 48, 26, 1, K0); f(170, 73, 40, 1, K0); f(148, 48, 18, 26, K0); f(149, 49, 16, 24, '#1f2a4a'); [f(152 + (72 - j) // 3, j, 3, 1, '#4f6f9a') for j in range(49, 73)]; f(144, 80, 68, 3, '#2a4f78'); f(150, 77, 9, 2, K0); f(206, 78, 8, 8, K0); f(207, 79, 7, 6, LT[4]); f(204, 90, 18, 8, K0); f(205, 91, 16, 5, MT[2]); f(0, 96, 214, 8, K0); f(1, 97, 212, 5, MT[1])
    for X in (34, 178): c.ds(X, 106, 15.4, K0); c.ds(X, 106, 13, '#2a2438'); c.ds(X, 106, 7.6, MT[3]); c.ds(X, 106, 5.4, MT[1]); c.ds(X, 106, 2, MT[4])
    return c
def stall():
    """길가에 내놓은 과일 좌판"""
    c = D(124, 64); c.r(4, 30, 4, 34, K0); c.r(116, 30, 4, 34, K0); c.r(5, 30, 2, 34, WD[3]); c.r(117, 30, 2, 34, WD[3]); [crate(c, 6 + i * 38, 34 - 0, 34, FRUIT[i]) for i in range(3)]; c.r(0, 34, 124, 7, K0); c.r(1, 35, 122, 4, WD[3]); c.r(1, 35, 122, 1, WD[4]); [crate(c, 14 + i * 50, 63, 40, FRUIT[(i + 3) % 5]) for i in range(2)]; return c
def boxes(k=0):
    """플라스틱 상자 더미. 밟고 오른다"""
    def f():
        c = D(74, 72); P = [('#23386a', '#3f62a0', '#7f9fcc'), ('#6e2134', '#b04a48', '#e89070'), ('#2a4a3c', '#4a8060', '#90c090')]
        for i, (x, y) in enumerate(((0, 48), (37, 48), (1, 24), (36, 24), (0, 0), (38, 0))[:4 if k else 6]): a, b, d = P[(i + k) % 3]; y -= 0; c.r(x, y, 36, 24, K0); c.r(x + 1, y + 1, 34, 22, b); c.r(x + 1, y + 1, 34, 2, d); [c.r(x + 4 + q * 8, y + 7, 5, 11, a) for q in range(4)]; c.r(x + 12, y + 4, 12, 3, K0); c.r(x + 1, y + 20, 34, 3, a)
        if k: c.a = np.roll(c.a, 0, 0); c.a = c.a[24:] if 0 else c.a
        return c
    return f
def aboard(s, fg, bg):
    def f(): c = D(42, 56); c.ln(6, 2, 2, 55, K0, 3); c.ln(33, 2, 37, 55, K0, 3); c.r(5, 0, 32, 44, K0); c.r(6, 1, 30, 42, WD[3]); c.r(8, 3, 26, 38, bg); [c.tx(q, 21, 6 + i * 15, fg, SML) for i, q in enumerate((s[:2], s[2:]))]; return c
    return f
def scooter():
    c = D(104, 66); f = c.r
    for X in (18, 84): c.ds(X, 53, 12.4, K0); c.ds(X, 53, 10, '#2a2438'); c.ds(X, 53, 5.4, MT[3]); c.ds(X, 53, 3, MT[1])
    f(2, 4, 38, 30, K0); f(3, 5, 36, 28, '#c4452f'); f(3, 5, 36, 2, '#ffb088'); f(3, 28, 36, 5, '#7a2430'); c.tx('국밥', 21, 12, '#fff2bc', SML); f(8, 34, 48, 9, K0); f(9, 35, 46, 6, '#33334e'); f(36, 30, 26, 6, K0); f(37, 31, 24, 3, '#54597a'); f(24, 42, 48, 9, K0); f(25, 43, 46, 6, '#8a2f3a'); f(25, 43, 46, 1, '#e8806a')
    c.ln(66, 46, 76, 14, K0, 5); c.ln(67, 46, 77, 15, '#8a2f3a', 3); c.ln(76, 14, 86, 50, K0, 4); c.ln(77, 16, 86, 50, MT[3], 2); f(64, 10, 18, 5, K0); f(65, 11, 16, 2, MT[3]); f(78, 18, 9, 8, K0); f(79, 19, 7, 6, LT[4]); f(78, 38, 18, 5, K0); f(79, 39, 16, 2, '#c4452f'); return c
def bins():
    c = D(66, 44)
    for x, y, w, col in ((2, 14, 26, '#3a3458'), (24, 8, 24, '#4a4268'), (42, 18, 22, '#332d50')): c.ds(x + w / 2, y + 16, w / 2 + 1, K0); c.r(x - 1, y + 16, w + 2, 44 - y - 16, K0); c.ds(x + w / 2, y + 16, w / 2 - .6, col); c.r(x + 1, y + 16, w - 2, 43 - y - 16, col); c.r(x + w // 2 - 3, y - 3, 7, 6, K0); c.r(x + w // 2 - 2, y - 2, 5, 4, col); c.ln(x + w * .62, y + 6, x + w * .72, y + 18, '#7a6a96'); c.ln(x + w * .3, y + 8, x + w * .26, y + 22, V[2])
    return c
def foliage(c, blobs, seed=1, P=GN, flowers=None, n=0, sun=1):
    """잎 덩어리. blobs: 뒤에서 앞으로 [(x, y, 반지름)]. 빛은 오른쪽 위에서 온다"""
    Y, X = np.mgrid[:c.H, :c.W].astype(float); r = np.random.default_rng(seed); lv = np.full((c.H, c.W), -1)
    for bx, by, R in blobs:
        a = np.arctan2(Y - by, X - bx); s = r.random() * 9; d = np.hypot(X - bx, (Y - by) * 1.12); rr = R + np.sin(a * 5 + s) * R * .08 + np.sin(a * 9 + s * 2) * R * .06 + .3; on = d < rr; q = ((X - bx) * .55 * sun - (Y - by)) / R
        k = np.where(q > .62, 3, np.where(q > .08, 2, np.where(q > -.55, 1, 0))); lv[on] = k[on]; lv[on & (d > rr - 1.3) & (q < .35)] = 0
    m = lv >= 0
    for y in range(0, c.H, 4):
        for x in range((y // 4 % 2) * 3, c.W, 6):
            i, j = x + int(r.integers(0, 4)), y + int(r.integers(0, 3))
            if j + 1 < c.H and i + 3 < c.W and m[j, i] and m[j + 1, i + 2]: k = lv[j, i]; t = min(4, k + 1) if r.random() < .62 else max(0, k - 1); lv[j, i:i + 3] = np.where(m[j, i:i + 3], t, -1); lv[j + 1, i + 1:i + 3] = np.where(m[j + 1, i + 1:i + 3], t, -1)
    o = np.zeros_like(m); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; c.mask(o & ~m, K0)
    for i in range(5): c.mask(lv == i, P[i])
    ys, xs = np.nonzero(m)
    for _ in range(n): i = int(r.integers(len(ys))); y, x = int(ys[i]), int(xs[i]); f, h = flowers; c.r(x - 1, y - 1, 4, 4, P[0]); c.r(x - 1, y - 1, 3, 3, f); c.r(x, y - 1, 2, 1, h)
def planter(k=0):
    def f():
        c = D(76, 58); foliage(c, [(16, 20, 11), (60, 21, 11), (38, 15, 13), (26, 27, 11), (50, 27, 12)], 5 + k, flowers=[('#c04a78', '#ffa8bc'), ('#f0c050', '#fff0b0')][k], n=10)
        c.r(2, 36, 72, 22, K0); c.r(3, 37, 70, 21, CO[2]); c.r(3, 37, 70, 2, RIM); c.r(3, 39, 70, 1, CO[3]); c.r(3, 50, 70, 1, CO[1]); [c.r(3 + i * 18, 40, 1, 18, CO[1]) for i in range(1, 4)]; return c
    return f
def shelter():
    """버스 정류장. 지붕이 화살을 막아 준다"""
    c = D(200, 122); f = c.r; f(0, 0, 200, 9, K0); f(1, 1, 198, 7, MT[2]); f(1, 1, 198, 2, '#ffd9a0'); f(1, 6, 198, 2, MT[1]); [f(X, 9, 6, 113, K0) for X in (10, 182)]; [f(X + 1, 9, 4, 113, MT[2]) for X in (10, 182)]; [f(X + 4, 9, 1, 113, MT[4]) for X in (10, 182)]
    c.a[14:98, 16:182] = (*rgb('#4a4476'), 255); f(16, 12, 166, 3, K0); f(16, 97, 166, 3, K0); [[f(max(16, 30 + q + (90 - j) // 2), 15 + j, 14 if q % 2 == 0 else 5, 1, '#5d5590') for q in (0, 27, 80)] for j in range(82)]; f(98, 12, 3, 87, K0)
    f(128, 18, 48, 72, K0); f(129, 19, 46, 70, LT[4]); f(131, 21, 42, 66, '#d8704a'); f(131, 21, 42, 30, '#e8a04c'); c.ds(152, 42, 11, '#ffe9a8'); f(131, 54, 42, 12, '#8a3a4a'); c.tx('음악회', 152, 68, '#fff2bc', SML)
    f(24, 20, 34, 40, K0); f(25, 21, 32, 38, '#e7dcd0'); f(25, 21, 32, 9, '#2c5f8a'); [f(28, 34 + i * 4, 24 - (i * 7) % 11, 1, '#8a7a90') for i in range(6)]; f(26, 102, 96, 7, K0); f(27, 103, 94, 4, WD[3]); f(27, 103, 94, 1, WD[4]); [f(X, 109, 4, 13, K0) for X in (34, 110)]; return c
def cone(): c = D(26, 32); [c.r(12 - j // 4, 2 + j, 3 + j // 4 * 2, 1, '#e8703c' if (j // 6) % 2 == 0 else '#f0e0d0') for j in range(25)]; c.r(1, 27, 24, 5, K0); c.r(2, 28, 22, 3, '#c4502c'); return c.outline(K0)
def postbox(): c = D(40, 74); c.r(0, 0, 40, 54, K0); c.r(1, 1, 38, 52, '#a8323a'); c.r(1, 1, 38, 2, '#ffa890'); c.r(33, 1, 5, 52, '#d05a4c'); c.r(7, 12, 26, 5, K0); c.r(8, 24, 20, 14, '#e7dcd0'); c.r(10, 28, 14, 1, '#8a7a90'); c.r(10, 32, 10, 1, '#8a7a90'); c.r(6, 54, 4, 20, K0); c.r(30, 54, 4, 20, K0); return c
THINGS = dict(hFront=hospital, hDoor0=hdoor(0), hDoor1=hdoor(1), pole=pole, slamp=lamp, vend=vend, truck=truck, stall=stall, boxes0=boxes(0), boxes1=boxes(1), abSoup=aboard('국밥정식', '#ffe3a0', '#4a2430'), abFlow=aboard('생화배달', '#5a2c44', '#f0dcd4'), scooter=scooter, bins=bins, planter0=planter(0), planter1=planter(1), shelter=shelter, cone=cone, postbox=postbox)
def ambulance():
    """현관 앞에 세워 둔 구급차"""
    c = D(214, 118); f = c.r; f(0, 20, 150, 74, K0); f(2, 22, 146, 70, '#cfd6da'); f(2, 22, 146, 3, '#ffe9cf'); f(2, 74, 146, 18, '#8f97ac'); f(2, 22, 6, 70, '#8f97ac'); f(2, 58, 146, 9, '#c4402f'); f(2, 58, 146, 1, '#ff9a7a'); c.tx('구급차', 78, 30, '#c4402f', BIG); f(18, 32, 5, 17, '#c4402f'); f(12, 38, 17, 5, '#c4402f'); f(116, 32, 26, 20, K0); f(117, 33, 24, 18, '#1f2a4a'); [f(122 + (18 - j) // 3, 33 + j, 5, 1, '#5a7aa0') for j in range(18)]
    for j in range(34, 94): x1 = 188 + min(18, max(0, (j - 34) * 18 // 26)); f(148, j, x1 - 148, 1, K0); j > 35 and (f(150, j, x1 - 152, 1, '#cfd6da'), f(x1 - 5, j, 3, 1, '#f4f0ea'))
    for j in range(42, 64): x1 = 186 + min(16, max(0, (j - 36) * 18 // 26)) - 4; f(158, j, x1 - 158, 1, '#1f2a4a'); f(168 + (63 - j) // 3, j, 6, 1, '#5a7aa0')
    f(157, 41, 30, 1, K0); f(157, 64, 44, 1, K0); f(157, 41, 1, 24, K0); f(150, 66, 54, 7, '#c4402f'); f(150, 76, 52, 14, '#8f97ac'); f(198, 74, 8, 8, K0); f(199, 75, 7, 6, LT[4]); f(60, 13, 34, 8, K0); f(61, 14, 15, 6, '#e8503c'); f(78, 14, 15, 6, '#3a6ae0'); f(61, 14, 15, 2, '#ffb0a0'); f(78, 14, 15, 2, '#a8c4ff'); f(0, 92, 206, 8, K0); f(1, 93, 204, 5, MT[1])
    for X in (36, 170): c.ds(X, 102, 15.4, K0); c.ds(X, 102, 13, '#2a2438'); c.ds(X, 102, 7.6, MT[4]); c.ds(X, 102, 5.4, MT[2]); c.ds(X, 102, 2, K0)
    return c
def bridge(w=192):
    """육교 난간 한 칸. 아래 판은 발판 줄에 맞춘다"""
    c = D(w, 58); f = c.r; f(0, 0, w, 5, K0); f(0, 1, w, 3, '#8a7a9e'); f(0, 1, w, 1, '#ffd2a0'); f(0, 28, w, 2, K0)
    for x in range(0, w, 12): f(x, 5, 3, 30, K0); f(x + 1, 5, 1, 30, '#6d6088')
    for x in range(0, w, 48): f(x, 0, 7, 38, K0); f(x + 1, 1, 5, 36, '#6d6088'); f(x + 4, 1, 2, 36, '#a08aa6')
    f(0, 34, w, 24, K0); f(0, 35, w, 5, '#b39ea6'); f(0, 35, w, 1, '#ffd2a0'); f(0, 41, w, 14, '#4a4168'); f(0, 41, w, 1, '#6d6088'); f(0, 51, w, 4, '#322b4a')
    for x in range(10, w, 24): f(x, 45, 3, 3, '#8a7a9e'); f(x, 45, 3, 1, '#c4a8b0')
    return c
def pier():
    """육교 다리"""
    c = D(40, 170); f = c.r; f(8, 0, 24, 170, K0); f(9, 0, 22, 170, '#4a4168'); f(9, 0, 5, 170, '#322b4a'); f(24, 0, 5, 170, '#6d6088'); f(29, 0, 2, 170, '#c4938e'); f(0, 0, 40, 9, K0); f(1, 0, 38, 7, '#5d5276'); f(1, 0, 38, 1, '#a08aa6'); f(4, 154, 32, 16, K0); f(5, 155, 30, 15, '#5d5276'); f(5, 155, 30, 1, '#c4938e')
    for y in range(120, 148): [f(9 + i, y, 1, 1, '#e8b43c' if ((i + y) // 6) % 2 else '#2a2036') for i in range(20)]
    return c
def roadsign(s, arrow=1):
    """길 안내판. 판이 가게 지붕보다 높아서 간판을 가리지 않는다"""
    def f():
        c = D(136, 206); g = c.r; g(64, 34, 8, 172, K0); g(65, 34, 6, 172, CO[2]); g(69, 34, 2, 172, CO[4]); g(0, 0, 136, 40, K0); g(1, 1, 134, 38, '#e8f0e8'); g(3, 3, 130, 34, '#2a5a78'); g(3, 3, 130, 1, '#6aa0b8'); c.tx(s, 58 if arrow > 0 else 79, 12, '#f4fffa', BIG if arrow > 0 else SML); X = 116 if arrow > 0 else 18
        for i in range(8): g(X + (i if arrow > 0 else -i), 12 + i, 2, 16 - i * 2, '#f4fffa')
        g(X - 9 if arrow > 0 else X + 2, 18, 9, 4, '#f4fffa'); return c
    return f
def barrier():
    c = D(76, 48); f = c.r; [(f(x, 8, 4, 40, K0), f(x + 1, 8, 2, 39, MT[3])) for x in (8, 64)]; f(0, 6, 76, 16, K0); [[f(1 + i, 7 + j, 1, 1, '#e8703c' if ((i + j) // 9) % 2 else '#f0e0d0') for i in range(74)] for j in range(14)]; f(0, 28, 76, 9, K0); f(1, 29, 74, 7, '#f0e0d0'); [f(x, 0, 7, 7, K0) for x in (7, 62)]; [f(x + 1, 1, 5, 5, '#ffd66b') for x in (7, 62)]; return c
THINGS.update(ambul=ambulance, brail=bridge, bpier=pier, rsign=roadsign('야외공연장'), rsignB=roadsign('중앙재생병원', -1), barr=barrier)

# ───────── 바닥 ─────────  맨 위 줄, 둘째 줄, 그 아래
PV = ['#2e2848', '#51476c', '#776a8a', '#9a8a9e', '#d3a79c']; RD = ['#17142a', '#211d38', '#2b2646', '#3a3458']
def side_top(k):
    """보도블록과 연석, 그 앞의 찻길"""
    def f(c):
        c.r(0, 0, TN, TN, RD[2]); c.r(0, 0, TN, 1, '#ffd2a0' if 0 else PV[4]); c.r(0, 1, TN, 6, PV[3]); c.r(0, 4, TN, 3, PV[2])
        for i, x in enumerate((0, 12)): c.r(x, 1, 1, 3, PV[2]); c.r((x + 6) % 24, 4, 1, 3, PV[1])
        c.r(0, 7, TN, 1, K0); c.r(0, 8, TN, 9, PV[1]); c.r(0, 8, TN, 1, PV[2]); c.r(0, 15, TN, 2, PV[0]); c.r(0, 17, TN, 1, K0); k % 2 == 0 and c.r(0, 8, 1, 9, K0); c.r(0, 18, TN, 6, RD[3]); c.r(0, 21, TN, 3, RD[2])
        if k == 1: c.r(5, 2, 9, 1, PV[4])
        if k == 2: c.r(13, 10, 6, 3, PV[0]); c.r(14, 10, 4, 1, K0)
        if k == 3: c.r(3, 5, 7, 1, PV[1]); c.r(15, 2, 5, 1, PV[4])
        return c
    return cells(f)
def road(k):
    def f(c):
        c.r(0, 0, TN, TN, RD[2]); c.r(0, 14, TN, 10, RD[1]); c.r(4, 5, 5, 1, RD[3]); c.r(15, 9, 4, 1, RD[1])
        if k == 1: [c.r(4 - j // 2 + 2, 6 + j, 20, 1, '#8a7688') for j in range(5)]; c.r(6, 6, 20, 1, '#c9a9a0')
        if k == 2: [c.r(0, 6 + j, 16 - j // 2, 1, '#8a7688') for j in range(5)]; c.r(0, 6, 16, 1, '#c9a9a0')
        return c
    return cells(f)
def deep(c): c.r(0, 0, TN, TN, RD[0]); c.r(0, 0, TN, 6, RD[1]); return c
def plaza_top(k):
    """광장의 넓은 돌판. 틈에 놋쇠 줄을 박았다"""
    Q = ['#3a3152', '#5f5274', '#8d7c94', '#b39ea6', '#ecc0a4']
    def f(c):
        c.r(0, 0, TN, TN, '#2f2946'); c.r(0, 0, TN, 1, Q[4]); c.r(0, 1, TN, 3, Q[3]); c.r(0, 4, TN, 4, Q[2]); c.r(0, 8, TN, 1, K0); c.r(0, 9, TN, 11, Q[1]); c.r(0, 9, TN, 1, Q[2]); c.r(0, 18, TN, 2, Q[0]); c.r(0, 20, TN, 1, K0); c.r(0, 21, TN, 3, '#2f2946')
        if k % 2 == 0: c.r(0, 1, 1, 7, Q[1]); c.r(0, 9, 1, 11, K0)
        c.r(0, 13, TN, 1, '#8a5a38'); c.r(0, 13, TN, 1, '#c98a4a') if k == 1 else None
        if k == 2: c.r(7, 2, 8, 1, Q[4])
        if k == 3: c.r(12, 5, 7, 1, Q[1]); c.r(13, 6, 3, 1, Q[1])
        return c
    return cells(f)
def plaza_low(k):
    def f(c): c.r(0, 0, TN, TN, '#2a2540'); c.r(0, 11, TN, 1, '#1b1730'); c.r((k * 12) % 24, 0, 1, 11, '#1b1730'); c.r((k * 12 + 12) % 24, 12, 1, 12, '#1b1730'); c.r(0, 12, TN, 1, '#352f50'); return c
    return cells(f)
def stage_top(k):
    """무대 마루. 아래는 무대 앞면의 널과 금빛 테"""
    Q = ['#2a1426', '#4a2434', '#7a4238', '#b06c46', '#eaa864', '#ffd894']
    def f(c):
        c.r(0, 0, TN, TN, Q[0]); c.r(0, 0, TN, 1, Q[5]); c.r(0, 1, TN, 2, Q[4]); c.r(0, 3, TN, 4, Q[3]); c.r(0, 7, TN, 1, Q[2]); c.r(0, 8, TN, 1, K0); c.r(0, 9, TN, 3, '#8a5228'); c.r(0, 9, TN, 1, '#f0c060'); c.r(0, 12, TN, 1, K0); c.r(0, 13, TN, 11, Q[1])
        x = (5, 14, 0, 19)[k]; c.r(x, 1, 1, 6, Q[2]); k == 1 and c.r(16, 4, 6, 1, Q[2]); k == 3 and c.r(3, 2, 9, 1, Q[5]); [c.r(q, 13, 1, 11, Q[0]) for q in (0, 12)]; c.r(1, 13, 1, 11, '#5d3040'); c.r(13, 13, 1, 11, '#5d3040'); return c
    return cells(f)
def stage_low(k):
    def f(c): c.r(0, 0, TN, TN, '#3a1c2e'); [c.r(q, 0, 1, TN, '#241021') for q in (0, 12)]; k and c.r(5, 9, 3, 1, '#241021'); c.r(0, 12, TN, 12, '#2c1526'); [c.r(q, 12, 1, 12, '#1c0c1b') for q in (0, 12)]; return c
    return cells(f)
def stage_deep(c): c.r(0, 0, TN, TN, '#170a18'); return c
def dock_top(k):
    """하역장의 콘크리트 바닥. 앞턱에 노랑 검정 띠"""
    Q = ['#211c36', '#3b3452', '#5a5070', '#7c7088', '#b8a29e']
    def f(c):
        c.r(0, 0, TN, TN, Q[1]); c.r(0, 0, TN, 1, Q[4]); c.r(0, 1, TN, 5, Q[3]); c.r(0, 4, TN, 2, Q[2]); c.r(0, 6, TN, 1, K0)
        for i in range(TN):
            for j in range(5): c.r(i, 7 + j, 1, 1, '#c98f34' if ((i + j) // 6) % 2 else '#241d30')
        c.r(0, 12, TN, 1, K0); c.r(0, 13, TN, 11, Q[1]); c.r(0, 13, TN, 1, Q[2]); k == 1 and c.r(6, 2, 8, 1, Q[4]); k == 2 and (c.r(9, 16, 6, 1, Q[0]), c.r(12, 17, 5, 1, Q[0])); k == 3 and c.r(2, 5, 9, 1, Q[1]); return c
    return cells(f)
def dock_fill(k):
    def f(c): c.r(0, 0, TN, TN, '#2a2440'); k == 1 and (c.r(5, 8, 9, 1, '#1e1930'), c.r(9, 9, 4, 1, '#1e1930')); k == 2 and c.r(14, 15, 7, 1, '#352e4e'); return c
    return cells(f)
def dock_wall(k):
    """안쪽 벽: 골진 철판. 칸이 넓은 기둥이 섞인다"""
    def f(c):
        c.r(0, 0, TN, TN, '#322b4a'); [(c.r(x, 0, 4, TN, '#3d3558'), c.r(x, 0, 1, TN, '#4a4168'), c.r(x + 4, 0, 1, TN, '#272139')) for x in (0, 8, 16)]
        if k == 1: c.r(0, 0, TN, 3, '#1e1930'); c.r(0, 1, TN, 1, '#54496f'); [c.r(x, 1, 2, 1, '#8a7a90') for x in (5, 17)]
        if k == 2: c.r(3, 9, 7, 9, '#2c2542'); c.r(4, 10, 5, 7, '#3a3154')
        return c
    return cells(f)
def dock_beam(c): c.r(0, 0, TN, TN, '#231d38'); c.r(2, 0, 20, TN, '#4a4168'); c.r(2, 0, 3, TN, '#6d6088'); c.r(9, 0, 6, TN, '#322b4a'); c.r(19, 0, 3, TN, '#322b4a'); [c.r(x, y, 2, 2, '#8a7a90') for x in (6, 16) for y in (4, 16)]; return c
def edge(l):
    def f(c): c.r(0 if l else 23, 0, 1, TN, K0); c.r(1 if l else 21, 0, 2, TN, '#6d6088' if l else '#d9a08a'); return c
    return cells(f)
def under(c): c.r(0, 21, TN, 3, K0); c.r(0, 20, TN, 1, '#4a4168'); return c
def wing_wall(k):
    """무대 옆벽: 나무 널에 놋쇠 띠"""
    def f(c): c.r(0, 0, TN, TN, '#3a1c2e'); [(c.r(q, 0, 1, TN, '#1c0c1b'), c.r(q + 1, 0, 1, TN, '#5d3040')) for q in (0, 8, 16)]; k and (c.r(0, 8, TN, 6, K0), c.r(0, 9, TN, 4, '#8a5228'), c.r(0, 9, TN, 1, '#f0c060')); return c
    return cells(f)
def plank(k):
    """발판: 무대용 널빤지"""
    def f(c): c.r(0, 0, TN, 9, K0); c.r(0, 1, TN, 6, '#7a4a42'); c.r(0, 1, TN, 1, '#e8b07c'); c.r(0, 2, TN, 2, '#a86c50'); c.r(11, 2, 1, 5, '#563539'); k == 0 and c.r(0, 0, 1, 9, K0); k == 2 and c.r(23, 0, 1, 9, K0); (k == 0 or k == 2) and (c.r(6 if k == 0 else 12, 8, 6, 9, K0), c.r(7 if k == 0 else 13, 8, 4, 8, '#4a4168')); return c
    return cells(f)
TILES = [(f'dt{k}', side_top(k)) for k in range(4)] + [(f'dc{k}', road(k)) for k in range(3)] + [('df', cells(deep))] + [(f'pt{k}', plaza_top(k)) for k in range(4)] + [(f'pc{k}', plaza_low(k)) for k in range(2)] + [(f'st{k}', stage_top(k)) for k in range(4)] + [(f'sc{k}', stage_low(k)) for k in range(2)] + [('sf', cells(stage_deep))] \
    + [(f'kt{k}', dock_top(k)) for k in range(4)] + [(f'kf{k}', dock_fill(k)) for k in range(3)] + [(f'kw{k}', dock_wall(k)) for k in range(3)] + [('kb', cells(dock_beam)), ('dkL', edge(1)), ('dkR', edge(0)), ('dkB', cells(under)), ('sw0', wing_wall(0)), ('sw1', wing_wall(1)), ('bdL', plank(0)), ('bdM', plank(1)), ('bdR', plank(2))]
def items(): return {k: f() for d in (SHOPS, AWN, THINGS) for k, f in d.items()}
if __name__ == '__main__':
    import sys; A = {**SHOPS, **AWN, **THINGS}
    from PIL import Image
    L = [A[k]() for k in (sys.argv[2:] or A)]; W = 900; x = y = h = 0; P = []
    for c in L:
        if x + c.W > W: x = 0; y += h + 8; h = 0
        P.append((x, y)); x += c.W + 8; h = max(h, c.H)
    im = Image.new('RGBA', (W, y + h), '#6a5488'); [im.alpha_composite(Image.fromarray(c.a), p) for c, p in zip(L, P)]; im.resize((W * 2, (y + h) * 2), 0).save(sys.argv[1])
