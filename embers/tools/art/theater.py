"""3스테이지: 야외공연장. 멀리서 본 모습(d_hall), 무대에서 바라본 빈 객석(d_seats), 무대의 막과 조명, 지붕 뼈대 타일."""
import numpy as np
from functools import partial
from pix import *
from hospital import D, cells, N as TN
from street import K0, LT, MT, WD, BIG, SML, foliage
from plaza import BZ, ST, SUNF, big, sunmark
from dawn import V

# ───────── 멀리서 본 공연장 ─────────
HZ = ['#2f2850', '#3f3563', '#554775', '#6f5a86', '#927592', '#c79a96', '#f2c79c']; HW, HH = 980, 300
def hall():
    """둥근 바깥벽 두 층, 그 위로 솟은 무대 지붕과 휴관 현수막"""
    c = D(HW, HH); r = c.r; Y, X = np.mgrid[:HH, :HW].astype(float); cx = 500
    # 무대 지붕: 쇠 뼈대 활 두 줄과 그 사이의 격자. 양쪽 탑이 받친다
    arc = lambda x, h: 26.3 + ((x - cx) / 232) ** 2 * h
    for x in (296, 688): r(x, 66, 18, 170, K0); r(x + 1, 66, 16, 170, HZ[1]); r(x + 14, 66, 3, 170, HZ[4]); [(c.ln(x + 2, y, x + 14, y + 14, HZ[3], 1), c.ln(x + 14, y, x + 2, y + 14, HZ[3], 1)) for y in range(66, 232, 14)]; r(x - 5, 58, 28, 10, K0); r(x - 4, 59, 26, 8, HZ[2]); r(x - 4, 59, 26, 1, HZ[6])
    top, low = arc(X, 34), arc(X, 40) + 30; on = np.abs(X - cx) < 238; c.mask(on & (Y > top - 2) & (Y < low + 2), K0); c.mask(on & (Y > top) & (Y < low), HZ[0]); [c.ln(x, arc(x, 34) + 4, x + 11, arc(x + 11, 40) + 28, HZ[3], 1) or c.ln(x + 11, arc(x + 11, 34) + 4, x, arc(x, 40) + 28, HZ[2], 1) for x in range(264, 736, 11)]
    c.mask(on & (Y >= top) & (Y < top + 5), HZ[4]); c.mask(on & (Y >= top) & (Y < top + 2), HZ[6]); c.mask(on & (Y >= low - 4) & (Y < low), HZ[3]); c.mask(on & (Y >= low - 4) & (Y < low - 3), HZ[5])
    for i in range(9): x = 330 + i * 42; y = int(arc(x, 40)) + 32; r(x, y, 2, 6, K0); r(x - 5, y + 5, 12, 9, K0); r(x - 4, y + 6, 10, 7, HZ[2]); r(x - 3, y + 11, 8, 2, HZ[4])
    r(330, 104, 340, 132, '#2a2348'); r(330, 104, 340, 5, '#221c3e')                                                    # 지붕 아래 어두운 무대 뒷벽
    w = 268; x0 = cx - w // 2; m = (X >= x0) & (X < x0 + w); sag = np.sin((X - x0) / w * np.pi) * 6 + .3; c.mask(m & (Y > 113 + sag) & (Y < 163 + sag * 1.2), K0); q = m & (X > x0 + 1) & (X < x0 + w - 2) & (Y > 115 + sag) & (Y < 161 + sag * 1.2); c.mask(q, '#d8c0b8'); c.mask(q & (Y < 118 + sag), '#ffecd0'); c.mask(q & (Y > 154 + sag * 1.2), '#9a3a48'); c.mask(q & (np.sin(X * .09) < -.8), '#bca2a6'); big(c, x0 + 101, 124, 29, '#8a2a3c'); [c.ln(x0 + (0 if s < 0 else w), 115, x0 + (-26 if s < 0 else w + 26), 92, K0, 1.5) for s in (-1, 1)]
    # 둥근 바깥벽: 가운데가 앞으로 나온 두 층 아치
    base = 292; bow = np.clip(1 - ((X - cx) / 420) ** 2, 0, 1) ** .5; t0 = 200.3 + 20 * (1 - bow); in_ = np.abs(X - cx) < 412; c.mask(in_ & (Y > t0 - 2), K0); c.mask(in_ & (Y > t0), HZ[2]); u = np.arcsin(np.clip((X - cx) / 420, -1, 1)) * 11.2
    c.mask(in_ & (Y > t0) & (Y < t0 + 8), HZ[4]); c.mask(in_ & (Y > t0) & (Y < t0 + 2), HZ[6]); c.mask(in_ & (Y > t0 + 8) & (Y < t0 + 10), HZ[1]); mid = t0 + 46 + (1 - bow) * -6; c.mask(in_ & (Y > mid) & (Y < mid + 5), HZ[4]); c.mask(in_ & (Y > mid) & (Y < mid + 1), HZ[5]); c.mask(in_ & (Y > mid + 5) & (Y < mid + 7), HZ[1])
    f = np.abs(u - np.round(u)); 
    for y0, h in ((t0 + 14, 30), (mid + 11, 40)): a = f < .3; hh = np.sqrt(np.clip(1 - (f / .3) ** 2, 0, 1)) * 9; c.mask(in_ & a & (Y > y0 + 9 - hh) & (Y < y0 + h), HZ[0]); c.mask(in_ & a & (f > .24) & (Y > y0 + 9) & (Y < y0 + h), '#282146'); c.mask(in_ & (f > .44) & (Y > y0 - 2) & (Y < y0 + h), HZ[3])
    c.mask(in_ & (X > cx + 250) & (Y > t0 + 10) & (c.a[..., :3] == np.array(rgb(HZ[2]))).all(-1), HZ[3])
    foliage(c, [(x, 278 + (i * 7) % 9, 24 + (i * 5) % 9) for i, x in enumerate(list(range(0, 130, 26)) + list(range(860, 990, 26)))], 3, P=['#251f45', '#332a55', '#4a3d68', '#6a5478', '#9a7486']); foliage(c, [(x, 292, 17 + (i * 5) % 6) for i, x in enumerate(range(120, 880, 30))], 4, P=['#211b3e', '#2d264c', '#41365e', '#5a4870', '#7e6280']); return c

# ───────── 무대에서 본 객석 ─────────
SW_, SH_ = 900, 300; RW = ['#241430', '#3a1c3a', '#5a2a48', '#84405a', '#c4705e', '#ffcf96']; SS = ['#2a2040', '#43325a', '#634a70', '#8c6a80', '#c8988e', '#ffd8a8']
def seats(warm=0):
    """반원으로 둘러싼 빈 객석. 가운데 계단 위로 해가 뜬다. 아랫변이 무대 앞 끝에 놓인다"""
    c = D(SW_, SH_); n = 11; cx, y0, f, back, eye = 450, 262, 430, 250, 30; R0, dr, dh = 250, 40, 21.5; Rr = lambda i: R0 + i * dr; Hh = lambda i: 2 + i * dh; th = np.radians(np.linspace(-84, 84, 4001)); xs = np.arange(SW_)
    def line(r, h): z = r * np.cos(th) + back; x = cx + f * r * np.sin(th) / z; y = y0 - f * (h - eye) / z; return np.interp(xs, x, th), np.interp(xs, x, y), x[0], x[-1]
    Y = np.mgrid[:SH_, :SW_][0]; c.r(0, 236, SW_, 64, '#1d1430')
    for i in reversed(range(n)):
        t, a, l, r = line(Rr(i), Hh(i)); _, b, _, _ = line(Rr(i), Hh(i - 1) if i else -14); _, e, l2, r2 = line(Rr(i + 1), Hh(i)); on = (xs >= l) & (xs <= r); deg = np.degrees(t); A, B, E = np.round(a), np.round(b), np.round(e); fade = i / (n - 1)
        if i == n - 1: E = A - 5
        c.mask(on & (Y >= E) & (Y < A), SS[2] if i < 7 else SS[3]); c.mask(on & (Y >= A) & (Y < B + 1), RW[0])                              # 통로 바닥과 뒷면
        sw = 3.1; q = (deg + 90) / sw; k = np.floor(q); fr = q - k; w = np.maximum(3, np.gradient(cx + f * Rr(i) * np.sin(np.radians(np.arange(-84, 84.01, .5))) / (Rr(i) * np.cos(np.radians(np.arange(-84, 84.01, .5))) + back)).mean() * sw * 2); aisle = (np.abs(deg) < 4.4) | (np.abs(np.abs(deg) - 33) < 2.4); seat = on & ~aisle & (fr > .1) & (fr < .9); up = np.round((B - A) * .36)
        c.mask(seat & (Y >= A - up) & (Y < B - 1), RW[2] if i % 2 else '#532644'); c.mask(seat & (Y >= A - up) & (Y < A - up + 1), RW[4] if i > 4 else RW[3]); c.mask(seat & (fr > .74) & (Y > A - up) & (Y < B - 1), RW[3] if i > 5 else '#6a3250'); c.mask(seat & (fr < .24) & (Y > A - up) & (Y < B - 1), RW[1]); c.mask(on & ~aisle & (Y >= B - 1) & (Y < B + 1), RW[0]); c.mask(on & ~aisle & ~seat & (Y >= A) & (Y < B), RW[0])
        st = on & aisle; M = np.round((A + B) / 2); c.mask(st & (Y >= E) & (Y < A), SS[4] if i > 5 else SS[3]); c.mask(st & (Y >= A) & (Y < B + 1), SS[1]); c.mask(st & (Y >= A) & (Y < A + 1), SS[5] if i > 6 else SS[4]); c.mask(st & (Y >= M) & (Y < M + 2), SS[3]); c.mask(st & (Y >= M) & (Y < M + 1), SS[4]); c.mask(on & (np.abs(np.abs(deg) - 4.6) < .5) & (Y >= A - up - 3) & (Y < B), SS[0])
        if i == n - 1: c.mask(on & (Y >= E - 2) & (Y < E), K0); c.mask(on & (Y >= E) & (Y < E + 2), SS[5])
    _, a, l, r = line(R0 - 12, -8); c.mask((Y >= np.round(a)), '#191129'); _, a, _, _ = line(R0 - 12, -2); m = (Y >= np.round(a)) & (Y < np.round(a) + 7); c.mask(m, SS[1]); c.mask((Y >= np.round(a)) & (Y < np.round(a) + 1), SS[4])      # 객석과 무대 사이의 난간
    top = np.round(line(Rr(n - 1), Hh(n - 1))[1] - 5).astype(int); c.top = top; c.stairs = [line(Rr(i), Hh(i))[1][cx] for i in range(n)]
    for x in range(26, SW_, 62):                                                                                         # 맨 뒷줄의 깃대. 깃발은 감겨 있다
        if abs(x - cx) < 60: continue
        y = top[min(SW_ - 1, x)]; c.r(x, y - 40, 3, 41, K0); c.r(x + 1, y - 40, 1, 41, SS[3]); c.r(x - 1, y - 43, 5, 4, K0); c.r(x, y - 42, 3, 2, BZ[3]); [c.r(x + 3 + (j % 5 == 0), y - 38 + j, 4 if j < 18 else 3, 1, '#7a2f4a' if j % 6 < 4 else '#a84a58') for j in range(22)]
    return c
def curtain(flip=0):
    """걷어 묶은 막"""
    c = D(120, 270); Y, X = np.mgrid[:270, :120].astype(float); w = np.where(Y < 168, 112 - 66 * (Y / 168) ** 1.7, 46 + 16 * np.clip((Y - 168) / 90, 0, 1)); m = (X < w) & (Y < 262); c.mask((X < w + 2) & (Y < 264), K0); fold = (X / np.maximum(w, 1) * 6.2 + np.sin(Y * .02) * .3) % 1; c.mask(m, '#6a1f34'); c.mask(m & (fold > .55), '#8f2d3e'); c.mask(m & (fold > .82), '#c4504a'); c.mask(m & (fold < .16), '#43142a')
    c.mask(m & (Y > 252), BZ[2]); c.mask(m & (Y > 252) & (Y < 254), BZ[4]); c.r(0, 164, 50, 10, K0); c.r(0, 165, 49, 8, BZ[2]); c.r(0, 165, 49, 2, BZ[4]); c.r(40, 172, 8, 22, K0); c.r(41, 172, 6, 20, BZ[2]); [c.r(x, 178, 1, 14, BZ[0]) for x in (42, 44, 46)]; c.r(0, 0, 118, 16, K0); c.r(0, 1, 116, 13, '#8f2d3e'); [c.r(x, 1, 2, 13, '#43142a') for x in range(6, 116, 12)]; c.r(0, 12, 116, 3, BZ[3]); c.r(0, 12, 116, 1, BZ[4])
    if flip: c.a = c.a[:, ::-1].copy()
    return c
def spot(on=0):
    """지붕에 매단 조명"""
    def f(): c = D(30, 40); r = c.r; r(13, 0, 4, 12, K0); r(5, 10, 20, 4, K0); r(6, 11, 18, 2, MT[2]); r(5, 12, 4, 14, K0); r(21, 12, 4, 14, K0); [r(15 - w, 14 + j, w * 2, 1, K0) for j, w in enumerate((6, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 11, 11, 12, 12))]; [r(16 - w, 15 + j, w * 2 - 2, 1, MT[1]) for j, w in enumerate((6, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 11, 11))]; [r(14 + w - 3, 15 + j, 2, 1, MT[3]) for j, w in enumerate((6, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 11, 11))]; r(4, 28, 22, 6, K0); r(5, 29, 20, 4, LT[4] if on else '#3a3450'); return c
    return f
def foot():
    """무대 앞 끝의 발판 조명"""
    c = D(26, 14); r = c.r; r(1, 3, 24, 11, K0); r(2, 4, 22, 10, MT[1]); r(2, 4, 22, 1, MT[4]); r(5, 0, 16, 5, K0); r(6, 1, 14, 4, LT[2]); r(6, 1, 14, 1, LT[4]); return c
def truss(k):
    """지붕 뼈대 두 줄짜리. k: 0~1 윗줄, 2~3 아랫줄"""
    def f(c):
        r = c.r; Q = ['#241d3a', '#453b60', '#75658a', '#c49a98', '#ffd9a0']
        a = k % 2
        if k < 2: r(0, 0, TN, 9, K0); r(0, 1, TN, 7, Q[1]); r(0, 1, TN, 2, Q[4]); r(0, 3, TN, 2, Q[2])
        else: r(0, 15, TN, 9, K0); r(0, 16, TN, 7, Q[1]); r(0, 16, TN, 2, Q[3]); r(0, 18, TN, 1, Q[2])
        s = 1 if a == 0 else -1; o = 0 if k < 2 else 24
        for q, w in ((K0, 7), (Q[1], 4), (Q[2], 1)): c.ln(-2 if s > 0 else 26, 6 - o + (0 if k < 2 else 0), 25 if s > 0 else -1, 44 - o, q, w)
        if k < 2: r(0, 0, TN, 9, K0); r(0, 1, TN, 7, Q[1]); r(0, 1, TN, 2, Q[4]); r(0, 3, TN, 2, Q[2])
        else: r(0, 15, TN, 9, K0); r(0, 16, TN, 7, Q[1]); r(0, 16, TN, 2, Q[3]); r(0, 18, TN, 1, Q[2])
        a and (r(20 if 0 else 0, 2 if k < 2 else 17, 3, 5, Q[2]), r(1, 3 if k < 2 else 18, 1, 2, Q[4])); return c
    return cells(f)
def bossbar():
    """아폴론의 체력 막대 틀. 얼굴과 활은 원본 도트를 그대로 떼어 쓴다. 가운데는 해를 등진 머리, 양 끝은 막대를 감싸 쥔 활 끝. 2 는 두 번째 줄이 시작된 뒤"""
    import apollo as A; o = {}; G = [K0, '#8a4a1c', '#cb8a34', '#f0c76d', '#fff3b8']; crop = lambda a: a[np.nonzero(a[..., 3])[0].min():np.nonzero(a[..., 3])[0].max() + 1, np.nonzero(a[..., 3])[1].min():np.nonzero(a[..., 3])[1].max() + 1]
    for k in (1, 2):
        L = A.LOOK(k); W = 105 if k == 1 else 149; H = W // 2; N = 42 if k == 1 else 46; f = D(W, N); Y, X = np.mgrid[:N, :W].astype(float); X -= H; Y -= 23; d = np.hypot(X, Y); an = np.degrees(np.arctan2(-Y, X)); R = (G if k == 1 else [K0, '#5c0f16', '#a81f24', '#f0a02c', '#fff0a0'])          # 아래 8줄은 막대 뒤로 들어간다
        for w, c, z in ((3.2, R[0], 0), (1.6, R[2], 1.4), (.6, R[4], 2.4)): q = np.abs((an + 7.5) % 15 - 7.5) * np.pi / 180 * d; ln = np.where(np.round(an / 15) % 2 == 0, 33, 27); f.mask((Y < 14) & (d > 18) & (d < ln - z) & (q < w * np.clip((ln - z - d) / 9, 0, 1) + (.5 if z == 0 else 0)), c)
        for r, c in ((21.6, R[0]), (20.4, R[2]), (18.6, R[3]), (16.4, R[1])): f.mask(d < r, c)
        f.mask((d > 18.6) & (d < 20.4) & (X - Y * 1.4 > 8), R[4])
        if k == 2: w = crop(L.R['wingF'])[:38]; w = crop(w); f.put(w, W - w.shape[1], 1); f.put(w[:, ::-1], 0, 1)
        h = crop(L.R['head']); y, x = -2, H - h.shape[1] // 2                                                    # 2페이즈: 턱이 막대에 가리지 않는 높이
        if k == 1:                                                                                             # 턱이 잘리지 않게 옷깃과 어깨까지 담고, 어깨는 해의 테 안에 넣는다
            h, t = L.R['head'].copy(), L.body; q = (h[..., 3] == 0) & (t[..., 3] > 0); h[q] = t[q]; y, x = 6 - 17, H - 45; gy, gx = np.mgrid[:h.shape[0], :h.shape[1]]; h[(gy > 38) & (np.hypot(gx + x - H, gy + y - 23) > 18.4) | (gy + y > 41)] = 0; ys, xs = np.nonzero(h[..., 3]); y, x, h = y + ys.min(), x + xs.min(), crop(h)
        m = h[..., 3] > 0; e = np.pad(m, 1); e = e | np.roll(e, 1, 0) | np.roll(e, -1, 0) | np.roll(e, 1, 1) | np.roll(e, -1, 1); ys, xs = np.nonzero(e); ys, xs = ys + y - 1, xs + x - 1; g = (ys >= 0) & (ys < N); f.a[ys[g], xs[g]] = (*rgb(K0), 255); q = slice(max(0, -y), N - y); f.put(h[q], x, max(0, y)); o['bossFaceP' + ('' if k == 1 else '2')] = f
        B = L.R['bow']; gy, gx = np.mgrid[:B.i.shape[0] // 8, :B.i.shape[1] // 8] + .5; b = A.rim(np.pad(crop(B.at(gx - B.p[0], gy - B.p[1])), ((1, 1), (1, 1), (0, 0))), L.K); b = np.rot90(b[:34]).copy(); b[b[..., 3] == 0] = 0; b = crop(b); j = D(34, 32); q = b if k == 2 else b[::-1]; j.put(q[::-1], 0, 32 - b.shape[0]); j.put(q, 0, 0); o['bossJawP' + ('' if k == 1 else '2')] = j
    return o
TILES = [(f'tr{k}', truss(k)) for k in range(4)]
THINGS = dict(thCurL=curtain, thCurR=partial(curtain, 1), thSpot0=spot(0), thSpot1=spot(1), thFoot=foot)
BACK = dict(d_hall=hall, d_seats=seats)
def items(): return {**{k: f() for k, f in THINGS.items()}, **bossbar()}
if __name__ == '__main__':
    import sys; from PIL import Image
    for n in sys.argv[2:]: c = {**BACK, **THINGS}[n](); o = D(c.W, c.H); o.r(0, 0, c.W, c.H, '#d89a8c'); o.put(c, 0, 0); Image.fromarray(o.a).resize((c.W * 2, c.H * 2), 0).save(f'{sys.argv[1]}/{n}.png')
