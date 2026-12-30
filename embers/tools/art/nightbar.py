"""5스테이지 두 보스의 체력 막대 틀(잠수부 D, 카론 C. 2 는 절반이 닳은 뒤)과 잠수부가 던지는 갈고리, 따로 올라오는 납 신발."""
import numpy as np
from figure import *
from cel import Cel
from hospital import D
import diver as V_, charon as Ch, dragon as Dr
from wharf import IR, OW, RS, YP
from street import K0
BR = ['#20120e', '#5c3617', '#98632b', '#d0963f', '#f3cb6a', '#fff4be']
def crop(a): ys, xs = np.nonzero(a[..., 3]); return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def paste(c, a, x, y):
    """(x, y) 에 겹쳐 찍는다. 밖으로 나간 부분은 버린다"""
    h, w = a.shape[:2]; x0, y0, x1, y1 = max(0, x), max(0, y), min(c.W, x + w), min(c.H, y + h)
    if x1 > x0 and y1 > y0: q = a[y0 - y:y1 - y, x0 - x:x1 - x]; m = q[..., 3] > 0; c.a[y0:y1, x0:x1][m] = q[m]
def hooks():
    o = {}
    for i, a in enumerate((0, -24, 24)): p = Paper(64, 64, 32, 32); V_.hook(p, V(*(U(a) * -13)), a, .92); p.rim('170f1a'); c = D(64, 64); c.a = p.a; o[f'qHook{i}'] = c
    p = V_.Cel(56, 44, 20, 24); V_.boot(p, (0, 0), 0); p.rim('170f1a'); a = crop(p.a); c = D(a.shape[1], a.shape[0]); c.a = a.copy(); o['qShoe'] = c; return o
def diverbar(hot):
    """황동 잠수모와 어깨판, 양쪽으로 흘러내리는 공기 호스. 절반이 닳으면 유리창이 달아오르고 압력계의 바늘이 넘어간다"""
    W, H = 132, 62; p = Paper(W, H, 66, 31); R = ('1a0d10', '4a1f1f', '7c3b30', 'a85c42', 'd08a5e')
    for s in (1, -1): V_.rope(p, [(s * 24, 4), (s * 40, -6), (s * 54, 8), (s * 63, 25)], 8, R)
    V_.corselet(p, (0, 23), 0, 1.05); V_.helmet(p, (-2, -5), 3, 2 if hot else 1, 1.12); p.rim('170f1a'); c = D(W, H); c.a = p.a
    if hot:                                                                                                              # 갈라진 틈에서 김이 샌다
        [c.r(x, y, 2, 2, '#fff4be') for x, y in ((40, 18), (37, 14), (33, 12))]; [c.r(x, y, w, 2, '#e8f4f0') for x, y, w in ((96, 13, 5), (100, 9, 7), (105, 5, 5))]
    j = D(38, 36); r = j.r; r(14, 6, 24, 24, K0); r(15, 7, 22, 22, BR[1]); r(15, 7, 22, 2, BR[3]); r(15, 26, 22, 3, BR[0]); j.ds(15, 18, 15, K0); j.ds(15, 18, 13.8, BR[2]); j.ds(14.4, 17.2, 12.6, BR[4]); j.ds(15, 18, 11, K0); j.ds(15, 18, 10, '#f0e6cc' if not hot else '#ffd9a8')
    for a in range(-210, 31, 30): x, y = 15 + 8.2 * np.cos(np.radians(a)), 18 + 8.2 * np.sin(np.radians(a)); r(int(x), int(y), 2, 2, '#b8321f' if a > -40 else '#3a3230')
    a = np.radians(18 if hot else -150); j.ln(15, 18, 15 + 8 * np.cos(a), 18 + 8 * np.sin(a), '#b8321f', 2); j.ds(15, 18, 2.4, K0); return c, j
def charonbar(hot):
    """뱃머리 두 개가 양쪽으로 휘어 오르고 가운데에 뱃사공이 있다. 불을 끈 뒤에는 뱃머리 자리에 자줏빛 용이 감긴다"""
    W, H = 149, 58; c = D(W, H)
    if not hot:
        for s in (1, -1):                                                                                                # 카론의 배와 같은 뱃머리
            for i in range(66):
                x = 74 + s * (8 + i); u = i / 65; y = int(round(53 - 34 * u ** 2.3)); h = int(round(15 - 10 * u)); c.r(x, y - 1, 1, h + 2, K0)
                for k in range(h): c.r(x, y + k, 1, 1, OW[7] if k == 0 else OW[6] if k == 1 else OW[2 + (k * 3 + i // 11) % 3] if k < h - 1 else OW[1])
            q = 74 + s * 72; c.ds(q, 19, 4.6, K0); c.ds(q, 19, 3.4, OW[6]); c.ds(q, 19, 1.4, K0)
    else:
        S, M = ['#1d0a20', '#43123a', '#74194a', '#a8264f', '#d4454f', '#f08a62'], ['#2e1246', '#4c1f6a', '#7338a0', '#a96fd0']
        for s in (1, -1):                                                                                                # 물 밖으로 솟은 용의 몸통
            for i in range(66):
                x = 74 + s * (8 + i); u = i / 65; y = 42 - 21 * np.sin(u * np.pi * .95) ** 1.1 + 5 * u; h = 17 - 6 * u; y0, y1 = int(round(y)), int(round(y + h)); c.r(x, y0 - 1, 1, y1 - y0 + 2, K0)
                for y_ in range(y0, y1): v = (y_ - y0) / max(1, y1 - y0); k = 4 if v < .16 else 3 if v < .44 else 2 if v < .7 else 1; k = max(1, k - ((i * 1 + (y_ - y0) * (1 if (y_ - y0) // 3 % 2 else -1)) % 7 == 0)); c.r(x, y_, 1, 1, S[k])
                if i % 6 < 4: t = 3 + i % 6; c.r(x, y0 - t, 1, t, M[1 + (i % 6) // 2]); c.r(x, y0 - t - 1, 1, 1, K0)
        for s in (1, -1): [c.r(74 + s * (62 + i) - (i > 6), 53 - i // 3, 2, 2, '#a9d6d4' if i % 2 else '#eafaf2') for i in range(11)]
    p = Cel(150, 150, 75, 40); Ch.bust(p, (4, 0) if hot else (2, 0), 2 if hot else -2, 1.12, int(hot), blen=22 if hot else 26, b=(-3, 0) if hot else (0, 0), m=(-6, -2)); p.rim('170f1a')      # 두건 속의 뱃사공, 겉옷을 벗은 뒤에는 흰 갈기
    a = p.a[(8 if hot else 6):][:H]; a[H - 1:] = 0; m = a[..., 3] > 0; X = np.abs(np.arange(150) - 75); a[(np.arange(H)[:, None] > 0) & (X[None] > 40) & m] = 0; paste(c, a, 0, 0); j = D(38, 36); r = j.r
    if not hot:                                                                                                          # 뱃등
        r(14, 3, 10, 5, K0); r(15, 4, 8, 3, IR[4]); r(8, 7, 22, 5, K0); r(9, 8, 20, 3, BR[2]); r(9, 8, 20, 1, BR[4]); r(9, 11, 20, 19, K0); r(11, 12, 16, 17, '#e8a83c'); r(13, 14, 12, 13, '#ffd66b'); r(16, 16, 6, 10, '#fff6d0'); r(10, 11, 2, 19, BR[2]); r(26, 11, 2, 19, BR[2]); r(18, 11, 2, 19, BR[1]); r(7, 29, 24, 6, K0); r(8, 30, 22, 4, BR[2]); r(8, 30, 22, 1, BR[4]); r(30, 16, 8, 6, K0); r(31, 17, 7, 4, IR[3]); r(31, 17, 7, 1, IR[5])
    else:
        b, Dr.BIG = Dr.BIG, .42
        try: q, _ = Dr.head(180, .55); a = crop(q.a)
        finally: Dr.BIG = b
        a = a[:36, :38]; j.a[(36 - a.shape[0]) // 2:(36 - a.shape[0]) // 2 + a.shape[0], :a.shape[1]] = a
    return c, j
def items():
    o = hooks()
    for k in ('', '2'): o['bossFaceD' + k], o['bossJawD' + k] = diverbar(bool(k)); o['bossFaceC' + k], o['bossJawC' + k] = charonbar(bool(k))
    return o
if __name__ == '__main__':
    from farmyard import show; import sys; from wharf import THINGS; show({**items(), **{k: THINGS[k]() for k in ('qLighter0', 'qLighter1', 'qGrip', 'qJunk0', 'qJunk1', 'qJunk2')}}, sys.argv[1], W=620, bg='#22384a')
