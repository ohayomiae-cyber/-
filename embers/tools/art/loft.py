"""3스테이지: 무대 뒤. 매달아 둔 배경막과 그림 구름, 까마귀들이 앉은 철봉. 뤼키오스는 배경막의 달 앞에 소품처럼 앉아 있다. 좌표는 도트(D)."""
import numpy as np
from PIL import Image, ImageDraw
from pix import *
from hospital import D
from street import K0
from dock import PL, RP
MT = ['#1d1a30', '#3a3654', '#5a5678', '#8b86a6', '#c9c2d6']

def poly(c, col, *pts, on=None):
    """여러 모난 면. on 안에만 칠할 수도 있다"""
    im = Image.new('1', (c.W, c.H)); ImageDraw.Draw(im).polygon([(round(x), round(y)) for x, y in pts], fill=1); m = np.array(im); m = m if on is None else m & on; c.a[m] = (*rgb(col), 255); return m
def outline(c, col=K0): m = c.a[..., 3] > 0; q = m.copy(); q[1:] |= m[:-1]; q[:-1] |= m[1:]; q[:, 1:] |= m[:, :-1]; q[:, :-1] |= m[:, 1:]; c.a[q & ~m] = (*rgb(col), 255); return c
def rope(c, x, y0, y1):
    c.r(x - 1, y0, 4, y1 - y0, K0); c.r(x, y0, 2, y1 - y0, RP[2])
    for y in range(y0, y1, 4): c.r(x, y, 1, 2, RP[3]); c.r(x + 1, y + 2, 1, 2, RP[1])

def scene():
    """밤 숲을 그린 커다란 배경막. 물감은 넓은 붓으로 평평하게 칠했다"""
    W, HH = 632, 250; c = D(W, HH); r = c.r; [rope(c, x, 0, 14) for x in (40, 214, 416, 590)]; Y, X = np.mgrid[:HH, :W]; top, bot = 22, 238; cloth = (X >= 8) & (X < W - 8) & (Y >= top) & (Y < bot + 2 * np.sin(X / 23.) + 1.5 * np.sin(X / 9.))
    c.mask(cloth, '#1f2550'); [c.mask(cloth & (Y > y + 2.4 * np.sin(X / 31. + i * 2)), q) for i, (y, q) in enumerate(((62, '#262d5e'), (104, '#2f386e'), (146, '#3a437c'), (184, '#474f8a')))]
    M = np.hypot(X - W / 2, Y - 116); [c.mask(cloth & (M < q), k) for q, k in ((96, '#333d74'), (80, '#4a5290'), (68, '#b9b2d6'), (66, '#e4dced'))]; [c.mask(cloth & (M < 66) & (np.hypot(X - W / 2 - x, Y - 116 - y) < q), '#cdc3df') for x, y, q in ((-26, -18, 15), (20, 22, 20), (28, -28, 8), (-8, 36, 9), (-40, 20, 7))]; c.mask(cloth & (M < 66) & (np.hypot(X - W / 2 - 16, Y - 100) > 66), '#a79fca')
    for x, y in ((48, 52), (96, 88), (150, 44), (196, 72), (232, 38), (404, 46), (452, 80), (500, 40), (548, 70), (596, 50), (74, 124), (560, 112)): [r(x + i, y + j, 1, 1, '#f0dfae') for i, j in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0), (0, 2), (0, -2))]; r(x, y, 1, 1, '#fff8dc')
    rnd = np.random.RandomState(5)
    for base, col, hi, step, hh in ((232, '#2a3468', '#35407a', 34, 118), (240, '#1b2148', '#262e5c', 46, 88), (244, '#12142e', '#1b1f42', 62, 58)):          # 겹겹이 선 나무
        for x in range(-10, W + 30, step):
            x += rnd.randint(-9, 9); h = hh * (.72 + .5 * abs(x - W / 2) / (W / 2)) * (.86 + rnd.rand() * .28); w = step * .62; T = [(x - w * .12, base), (x - w * .12, base - h * .2)]
            for k in range(4): a = 1 - k * .22; T += [(x - w * a, base - h * (.18 + k * .21)), (x - w * a * .44, base - h * (.34 + k * .19))]
            T += [(x, base - h)]; T += [(2 * x - p, q) for p, q in T[:-1][::-1]]; m = poly(c, col, *T, on=cloth); poly(c, hi, (x, base - h), (x - w, base - h * .18), (x - w * .5, base - h * .2), on=m)
    n = np.random.RandomState(3).rand(HH // 2, W // 8).repeat(2, 0).repeat(8, 1)[:HH, :W]; m = cloth & (n > .93); c.a[m, :3] = np.clip(c.a[m, :3].astype(int) + 9, 0, 255); m = cloth & (n < .05); c.a[m, :3] = np.clip(c.a[m, :3].astype(int) - 8, 0, 255)                    # 마른 붓 자국
    for x in (120, 262, 372, 508): c.a[top:bot - 4, x, :3] = (c.a[top:bot - 4, x, :3] * .78).astype(np.uint8); c.a[top:bot - 4, x + 1, :3] = np.clip(c.a[top:bot - 4, x + 1, :3].astype(int) + 14, 0, 255)                    # 천을 이은 자리
    e = cloth & ~(np.roll(cloth, 1, 0) & np.roll(cloth, -1, 0) & np.roll(cloth, 1, 1) & np.roll(cloth, -1, 1)); c.mask(e, K0); r(0, 12, W, 13, K0); r(1, 13, W - 2, 11, PL[2]); r(1, 13, W - 2, 2, PL[4]); r(1, 21, W - 2, 3, PL[1]); [(r(x - 3, 9, 8, 19, K0), r(x - 2, 10, 6, 17, MT[2]), r(x - 2, 10, 6, 2, MT[4])) for x in (40, 214, 416, 590)]; return c

def deadtree():
    """널빤지를 오려 만든 마른 나무. 뒤에서 버팀목이 받친다. 가운데 가지의 윗면은 바닥에서 128 도트"""
    c = D(240, 232); cx, g = 112, 232; r = c.r; B, S, L = '#241a36', '#171026', '#3b2b50'; poly(c, PL[1], (cx + 16, g - 104), (cx + 24, g - 104), (cx + 70, g - 4), (cx + 60, g - 4)); r(cx + 48, g - 8, 34, 8, PL[1])
    P = [(cx - 32, g - 4), (cx - 17, g - 22), (cx - 13, g - 70), (cx - 17, g - 112), (cx - 34, g - 126), (cx - 58, g - 131), (cx - 84, g - 150), (cx - 102, g - 153), (cx - 80, g - 157), (cx - 62, g - 145), (cx - 66, g - 170), (cx - 86, g - 190), (cx - 60, g - 176), (cx - 53, g - 141), (cx - 32, g - 137), (cx - 24, g - 129), (cx + 26, g - 129), (cx + 38, g - 137), (cx + 62, g - 141), (cx + 78, g - 164), (cx + 72, g - 192), (cx + 86, g - 166), (cx + 106, g - 178), (cx + 88, g - 156), (cx + 72, g - 134), (cx + 98, g - 134), (cx + 124, g - 144), (cx + 102, g - 126), (cx + 66, g - 125), (cx + 38, g - 122), (cx + 18, g - 108), (cx + 15, g - 68), (cx + 19, g - 22), (cx + 36, g - 4)]
    m = poly(c, B, *P); poly(c, L, (cx - 17, g - 112), (cx - 13, g - 70), (cx - 17, g - 22), (cx - 32, g - 4), (cx - 20, g - 4), (cx - 9, g - 24), (cx - 6, g - 70), (cx - 9, g - 118), on=m); poly(c, S, (cx + 4, g - 120), (cx + 38, g - 122), (cx + 18, g - 108), (cx + 15, g - 68), (cx + 19, g - 22), (cx + 36, g - 4), (cx + 12, g - 4), (cx + 7, g - 60), on=m)
    for x0, y0, x1, y1 in ((-2, 34, 0, 62), (3, 72, 2, 98), (-6, 82, -7, 104)): c.ln(cx + x0, g - y0, cx + x1, g - y1, S, 1)
    c.ds(cx - 1, g - 90, 6, S); c.ds(cx - 1, g - 90, 4, '#0c0816'); outline(c); r(cx - 24, g - 130, 50, 1, '#5a4470'); r(cx - 44, g - 8, 90, 8, K0); r(cx - 43, g - 7, 88, 6, PL[2]); r(cx - 43, g - 7, 88, 1, PL[4]); return c

def cloud(k=0):
    """밧줄에 매단 그림 구름. 위쪽 널을 딛고 설 수 있다. 널의 윗면은 위에서 240 도트"""
    def f():
        c = D(136, 294); r = c.r; [rope(c, x, 0, 241) for x in (16, 118)]; A, B, S, Hh = '#8f9cc8', '#b9c2e2', '#6a76a8', '#e6e9f6'; L = [(x, y + 40, q) for x, y, q in (((22, 216, 17), (44, 224, 22), (70, 220, 25), (96, 226, 20), (116, 215, 16)) if k == 0 else ((20, 214, 15), (40, 221, 20), (66, 227, 22), (92, 220, 23), (117, 217, 17)))]; Y, X = np.mgrid[:c.H, :c.W]; U_ = np.zeros((c.H, c.W), bool)
        for x, y, q in L: U_ |= np.hypot(X - x, Y - y) < q
        U_ &= Y >= 246; c.mask(U_, A); hi = np.zeros_like(U_)
        for x, y, q in L: hi |= np.hypot(X - x + 3, Y - y + 5) < q - 7
        c.mask(U_ & hi, B); lo = U_ & ~np.roll(U_, -7, 0); c.mask(lo, S); outline(c)
        for x, y in ((40, 218), (84, 222), (108, 214)) if k == 0 else ((30, 214), (62, 222), (98, 216)): [r(x - i, y + 40 + abs(i) // 2, 1, 1, Hh) for i in range(-6, 7)]
        r(4, 240, 128, 9, K0); r(5, 241, 126, 7, PL[3]); r(5, 241, 126, 1, PL[5]); r(5, 246, 126, 2, PL[1]); [r(x, 243, 9, 1, PL[2]) for x in (24, 52, 88, 104)]; [(r(x - 4, 237, 10, 15, K0), r(x - 3, 238, 8, 13, MT[2]), r(x - 3, 238, 8, 2, MT[4]), r(x, 244, 2, 2, K0)) for x in (16, 118)]; return c
    return f
def batten(n):
    """천장에서 내려온 철봉. 까마귀들이 앉는다"""
    def f():
        W = n * 24; c = D(W, 74); r = c.r; [rope(c, x, 0, 66) for x in (14, W // 2, W - 16)]; r(0, 65, W, 8, K0); r(1, 66, W - 2, 6, MT[2]); r(1, 66, W - 2, 1, MT[4]); r(1, 67, W - 2, 1, MT[3]); r(1, 70, W - 2, 2, MT[1]); [(r(x - 3, 62, 8, 12, K0), r(x - 2, 63, 6, 10, MT[1]), r(x - 2, 63, 6, 2, MT[3])) for x in (14, W // 2, W - 16)]; return c
    return f
def counter():
    """평형추를 채운 줄 당김대"""
    c = D(110, 210); r = c.r; r(0, 0, 110, 8, K0); r(1, 1, 108, 6, MT[2]); r(1, 1, 108, 1, MT[4])
    for i in range(4):
        x = 12 + i * 24; [rope(c, x + q, 6, 176) for q in (0, 9)]; y = (96, 60, 118, 82)[i]; n = (5, 3, 6, 4)[i]; r(x - 5, y - 6, 22, n * 9 + 10, K0); r(x - 4, y - 5, 20, 3, MT[3]); [(r(x - 4, y - 1 + j * 9, 20, 8, MT[2]), r(x - 4, y - 1 + j * 9, 20, 1, MT[4]), r(x - 4, y + 5 + j * 9, 20, 2, MT[1])) for j in range(n)]
    r(0, 172, 110, 14, K0); r(1, 173, 108, 12, PL[2]); r(1, 173, 108, 2, PL[4]); [(r(14 + i * 24, 160, 8, 22, K0), r(15 + i * 24, 161, 6, 20, ('#a83440', '#d9992b', '#3f8a6a', '#a83440')[i]), r(15 + i * 24, 161, 6, 2, '#ffe9c0')) for i in range(4)]; [(r(x, 184, 8, 26, K0), r(x + 1, 184, 6, 26, PL[1])) for x in (6, 96)]; return c
def hallway(k=0, name='무대 뒤'):
    """무대 뒤로 들어가는 문. 여는 순간의 안쪽은 어둡다. k = 2 는 안쪽에서 본 닫힌 문"""
    def f():
        from dock import sdoor, SML; c = sdoor(0)(); r = c.r; r(31, 1, 66, 16, '#1b1f42' if k != 1 else '#2a3468'); r(33, 3, 62, 12, '#262d5e' if k != 1 else '#4a5290'); c.tx(name, 64, 3, '#a7b0dc' if k != 1 else '#f0f2ff', SML)
        if k == 1: r(12, 32, 104, 146, '#1c1830'); r(12, 32, 104, 40, '#141020'); r(12, 156, 104, 22, '#33294a'); r(12, 156, 104, 1, '#4d3f68'); [(rope(c, x, 32, y), r(x - 5, y, 12, 16, K0), r(x - 4, y + 1, 10, 14, '#4a3b34'), r(x - 4, y + 1, 10, 2, '#7a5a48')) for x, y in ((34, 84), (52, 66))]; r(74, 44, 34, 112, '#20264c'); r(74, 44, 34, 1, '#4a5290'); c.ds(98, 84, 13, '#8f88b4'); r(107, 32, 9, 146, '#231a30'); r(12, 32, 104, 1, K0)
        return c
    return f
def tuft(kind='dark', ang=8, L=50):
    """바닥에 떨어진 깃 하나. 팔뚝만 하다"""
    def f():
        import lykeios as Q; a = np.zeros((Q.H, Q.W, 4), np.uint8); Q.quill(a, (-L / 2, -5), -ang, L, 12, kind, -1, .16); Q.stroke(a, 'c9c2d6', (-L / 2 - 6, -6), (-L / 2 + 6, -5)); ys, xs = np.nonzero(a[..., 3]); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; c = D(a.shape[1], a.shape[0]); c.put(a, 0, 0); return c
    return f
def bossbar():
    """뤼키오스의 체력 막대. 가운데는 금빛 월계관을 쓴 머리, 양 끝은 막대를 덮은 깃. 2 는 현이 다시 그를 끌어올린 뒤"""
    import lykeios as Q; o = {}
    for k in (1, 2):
        a = np.zeros((Q.H, Q.W, 4), np.uint8); [Q.quill(a, (-10 * s, 0), 90 + s * (34 + i * 17), 56 - i * 5, 11, 'gold' if k == 2 else 'dark', s, .06) for i in range(4) for s in (-1, 1)]; Q.head(a, (-9, -18), 2 if k == 1 else 5, 0 if k == 1 else 24, 'on', True, .0); a[Q.OY + 2:] = 0; ys, xs = np.nonzero(a[..., 3]); y0 = ys.min(); a = a[y0:Q.OY + 2, Q.OX - 66:Q.OX + 66]; c = D(132, 62); c.put(a[-62:], 0, 62 - min(62, a.shape[0])); o['bossFaceK' + ('' if k == 1 else '2')] = c
        a = np.zeros((Q.H, Q.W, 4), np.uint8); [Q.quill(a, (12 - i * 2, -9 + i * 4.4), 172 + i * 7, 33 - abs(i - 1) * 4, 9, 'gild' if k == 1 else 'gold', -1, .04) for i in (4, 3, 2, 1, 0)]; ys, xs = np.nonzero(a[..., 3]); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; c = D(a.shape[1], a.shape[0]); c.put(a, 0, 0); o['bossJawK' + ('' if k == 1 else '2')] = c
    return o
THINGS = dict(lfScene=scene, lfTree=deadtree, lfCloud0=cloud(0), lfCloud1=cloud(1), lfPipe=batten(12), lfPipe1=batten(7), lfWeight=counter, lfDoor0=hallway(0), lfDoor1=hallway(1), lfDoor2=hallway(2, '하역장'), lfQuill=tuft(), lfWhite=tuft('white', 6, 46))
def items(): return {**{k: f() for k, f in THINGS.items()}, **bossbar()}
if __name__ == '__main__':
    import sys; A = items(); S = [A[n] for n in (sys.argv[2:] or A)]; W = 900; x = y = h = 0; pos = []
    for c in S:
        if x + c.W > W: x = 0; y += h + 8; h = 0
        pos.append((x, y)); x += c.W + 8; h = max(h, c.H)
    o = D(W, y + h); o.r(0, 0, W, y + h, '#3d3558'); [o.put(c, *p) for c, p in zip(S, pos)]; im = Image.fromarray(o.a); im.resize((W * 2, (y + h) * 2), 0).save(sys.argv[1])
