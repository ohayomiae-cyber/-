"""6스테이지의 소품: 빈 화차와 대형 화차, 창문 달린 화차, 분기기, 완충기, 짐더미, 야간 하역 사무소, 아르고스의 체력 막대. 좌표는 도트(D)."""
import numpy as np
from pix import *
from hospital import D
from street import K0
from freight import CO, RS, ST, WH, BOX, SK, truss, crate
from canal import OW, LP
from cel import Cel
G = np.random.default_rng
SIGN = ['#1c2c33', '#2f4a50', '#cfe0d2', '#f4f8ea']
def plain(W, H): return D(W, H)
def wheel(c, x, y, r, a=0.):
    c.ds(x, y, r, K0); c.ds(x, y, r - 1, ST[3]); c.ds(x, y, r - 3, ST[1]); c.ds(x, y, r - 4, ST[2])
    for i in range(3): t = np.radians(a + i * 120); c.ds(x + np.cos(t) * (r - 6.4), y + np.sin(t) * (r - 6.4), max(1.2, r * .17), K0)
    c.ds(x, y, 2.4, ST[4]); m = [(x + np.cos(t) * (r - 1.6), y + np.sin(t) * (r - 1.6)) for t in np.linspace(-2.6, -1.2, 12)]; [c.r(int(u), int(v), 1, 1, ST[5]) for u, v in m]
def bogie(c, x, y, a, r=11):
    """바퀴 두 개와 틀"""
    for d in (-17, 17): wheel(c, x + d, y - r, r, a)
    c.r(x - 25, y - r - 5, 51, 8, K0); c.r(x - 24, y - r - 4, 49, 6, ST[2]); c.r(x - 24, y - r - 4, 49, 1, ST[4]); [c.r(x + d - 4, y - r - 3, 8, 8, K0) or c.r(x + d - 3, y - r - 2, 6, 6, ST[3]) for d in (-17, 17)]; c.r(x - 9, y - r - 15, 19, 11, K0); [c.r(x - 7 + i * 4, y - r - 15, 3, 10, ST[3]) for i in range(4)]; c.r(x - 25, y - r - 5, 51, 1, K0)
def wagon(k, left=False):
    """빈 화차: 뚜껑 없는 낮은 짐칸"""
    W, H = 186, 72; c = D(W, H); r = c.r; P = BOX['r']; a = k * 60
    for x in (40, 146): bogie(c, x, H, a)
    r(6, H - 34, 174, 10, K0); r(7, H - 33, 172, 8, ST[1]); r(7, H - 33, 172, 2, ST[3]); [r(x, H - 29, 2, 2, ST[4]) for x in range(14, 176, 12)]
    r(10, 6, 166, 33, K0); r(11, 7, 164, 31, P[2]); r(11, 7, 164, 3, P[4]); r(11, 10, 164, 1, P[1]); r(11, 34, 164, 4, P[1])
    for x in range(11, 176, 27): r(x, 5, 6, 35, K0); r(x + 1, 6, 4, 33, P[3]); r(x + 1, 6, 1, 33, P[4])
    g = G(4); [r(int(g.integers(14, 168)), int(g.integers(13, 30)), int(g.integers(4, 13)), int(g.integers(1, 4)), RS[int(g.integers(1, 3))]) for _ in range(22)]; label = lambda x: (r(x - 22, 15, 44, 14, P[1]), c.tx('폐 07', x, 16, '#d8c9a0', 'Galmuri11')); left or label(94)
    for s in (0, 1): x = 0 if not s else W - 10; r(x, H - 32, 10, 7, K0); r(x + 1, H - 31, 8, 5, ST[3]); r(x + (0 if not s else 6), H - 35, 4, 13, K0); r(x + (1 if not s else 7), H - 34, 2, 11, ST[4])
    if left: c.a[:] = c.a[:, ::-1].copy(); label(W - 94)                                                                                       # 왼쪽으로 가는 화차: 글자는 뒤집지 않는다
    return c
def big(k):
    """대형 화차: 고철을 가득 실은 높은 짐칸"""
    W, H = 262, 118; c = D(W, H); r = c.r; P = BOX['b']; a = k * 60; g = G(14)
    for x in (52, 210): bogie(c, x, H, a, 13)
    for _ in range(60): x = int(g.integers(22, 232)); y = 24 + int(abs(x - 131) / 11) + int(g.integers(-12, 6)); w, h = int(g.integers(8, 24)), int(g.integers(6, 16)); q = [ST[1:5], RS[0:4], [CO[1], CO[2], CO[3], CO[4]]][int(g.integers(0, 3))]; r(x, y, w, h + 14, K0); r(x + 1, y + 1, w - 2, h + 12, q[1]); r(x + 1, y + 1, w - 2, 2, q[3])
    for x, y in ((70, 14), (150, 8), (196, 22)): c.ds(x, y + 8, 11, K0); c.ds(x, y + 8, 10, RS[2]); c.ds(x, y + 8, 6, K0); c.ds(x, y + 8, 4.6, RS[1])
    r(8, H - 40, 246, 12, K0); r(9, H - 39, 244, 10, ST[1]); r(9, H - 39, 244, 2, ST[3]); [r(x, H - 34, 3, 3, ST[4]) for x in range(16, 248, 14)]
    r(12, 34, 238, 47, K0); r(13, 35, 236, 45, P[2]); r(13, 35, 236, 4, P[4]); r(13, 39, 236, 1, P[0]); r(13, 74, 236, 6, P[1])
    for x in range(13, 250, 29): r(x, 32, 8, 50, K0); r(x + 1, 33, 6, 48, P[3]); r(x + 1, 33, 1, 48, P[4])
    for _ in range(30): r(int(g.integers(18, 238)), int(g.integers(44, 70)), int(g.integers(5, 16)), int(g.integers(1, 5)), RS[int(g.integers(1, 4))])
    r(100, 48, 60, 20, P[1]); c.tx('고철', 130, 51, '#dfe6d4', 'Galmuri11')
    for s in (0, 1): x = 0 if not s else W - 12; r(x, H - 38, 12, 9, K0); r(x + 1, H - 37, 10, 7, ST[3]); r(x + (0 if not s else 7), H - 42, 5, 17, K0); r(x + (1 if not s else 8), H - 41, 3, 15, ST[4])
    return c
def turned(c, deg):
    """기운 화차. 도트를 여덟 배로 넓혀 돌린 다음, 칸마다 한가운데의 색을 고른다"""
    a = c.a; h, w = a.shape[:2]; t = np.radians(deg); W, H = int(abs(w * np.cos(t)) + abs(h * np.sin(t))) + 4, int(abs(w * np.sin(t)) + abs(h * np.cos(t))) + 4; o = D(W, H); Y, X = np.mgrid[:H, :W]; x, y = X + .5 - W / 2, Y + .5 - H / 2; u = np.cos(t) * x - np.sin(t) * y + w / 2; v = np.sin(t) * x + np.cos(t) * y + h / 2; ok = (u >= 0) & (u < w) & (v >= 0) & (v < h); o.a[ok] = a[v[ok].astype(int), u[ok].astype(int)]; return o
def coach(lit=0):
    """차장차: 창문 네 개가 달린 화차. 창문 안의 눈은 게임이 그린다"""
    W, H = 300, 124; c = D(W, H); r = c.r; P = ['#0f1420', '#1d2a3a', '#2c4054', '#3f5870', '#5b7790']; g = G(6)
    for x in (54, 246): bogie(c, x, H, 10, 12)
    r(6, H - 38, 288, 11, K0); r(7, H - 37, 286, 9, ST[1]); r(7, H - 37, 286, 2, ST[3]); r(12, 12, 276, 76, K0); r(13, 13, 274, 74, P[2])
    for x in range(16, 286, 8): r(x, 14, 1, 72, P[1]); r(x + 1, 14, 1, 72, P[3])
    r(13, 13, 274, 3, P[4]); r(13, 66, 274, 5, '#8a6a35'); r(13, 66, 274, 1, '#c9a45e'); r(13, 80, 274, 7, P[1]); r(4, 4, 292, 10, K0); r(5, 5, 290, 7, P[1]); r(5, 5, 290, 2, P[4]); r(130, 0, 40, 6, K0); r(131, 1, 38, 4, P[2])
    for i in range(4): x = 28 + i * 66; r(x, 24, 46, 36, K0); r(x + 1, 25, 44, 34, P[4]); r(x + 3, 27, 40, 30, K0); r(x + 4, 28, 38, 28, '#0a0d14'); r(x + 4, 28, 38, 8, '#121a26'); r(x - 1, 59, 48, 4, K0); r(x, 60, 46, 2, P[4])
    for _ in range(26): r(int(g.integers(16, 276)), int(g.integers(62, 84)), int(g.integers(3, 12)), int(g.integers(1, 4)), RS[int(g.integers(1, 3))])
    for s in (0, 1): x = 0 if not s else W - 8; r(x, H - 36, 8, 8, K0); r(x + 1, H - 35, 6, 6, ST[3])
    return c
def buffer(k=0):
    """선로 끝의 완충기. 1 은 눌린 모습"""
    W, H = 62, 58; c = D(W, H); r = c.r; p = 7 * k
    c.ln(18, 14, 46, H - 5, K0, 8); c.ln(19, 15, 46, H - 5, RS[2], 6); c.ln(19, 15, 46, H - 7, RS[3], 1); r(12, 8, 14, H - 8, K0); r(13, 9, 12, H - 9, ST[2]); r(13, 9, 3, H - 9, ST[4]); r(8, H - 9, 50, 9, K0); r(9, H - 8, 48, 7, CO[3]); r(9, H - 8, 48, 1, CO[6])
    r(8 - 0, 4, 22, 11, K0); [r(9 + i * 5, 5, 5, 9, '#d8573c' if i % 2 else '#efe6d2') for i in range(4)]; r(8, 5, 1, 9, K0)
    for y in (22, 38): r(4 + p, y, 9 - p + 2, 7, K0); r(5 + p, y + 1, 8 - p, 5, ST[4]); r(0 + p, y - 3, 6, 13, K0); r(1 + p, y - 2, 4, 11, ST[3]); r(1 + p, y - 2, 1, 11, ST[5])
    return c
def lever(k):
    """분기기 레버. 0 아래 선로로, 1 가운데, 2 정비선으로"""
    W, H = 58, 62; c = D(W, H); r = c.r; r(12, H - 11, 36, 11, K0); r(13, H - 10, 34, 9, ST[1]); r(13, H - 10, 34, 2, ST[4]); r(20, H - 20, 20, 11, K0); r(21, H - 19, 18, 9, '#c9a23a'); r(21, H - 19, 18, 2, '#f3da7a'); [r(21 + i * 6, H - 14, 3, 4, '#2a2620') for i in range(3)]
    x1, y1 = ((8, 16), (29, 6), (50, 16))[k]; c.ln(27, H - 20, x1 - 2, y1, K0, 6); c.ln(28, H - 20, x1 - 1, y1 + 1, ST[4], 4); c.ln(28, H - 20, x1 - 1, y1 + 1, ST[5], 1); c.ds(x1, y1 + 1, 6, K0); c.ds(x1, y1 + 1, 5, '#d8573c'); c.ds(x1 - 1, y1 - 1, 2, '#f79a68'); return c
def grand(k):
    """싸움터의 큰 분기기 레버. 0 아래 선로로, 1 가운데, 2 정비선으로"""
    W, H = 94, 98; c = D(W, H); r = c.r; r(14, H - 13, 66, 13, K0); r(15, H - 12, 64, 11, ST[1]); r(15, H - 12, 64, 2, ST[4]); [r(x, H - 8, 4, 4, K0) or r(x + 1, H - 7, 2, 2, ST[5]) for x in (19, 71)]
    r(25, H - 31, 44, 19, K0); r(26, H - 30, 42, 17, '#c9a23a'); r(26, H - 30, 42, 2, '#f3da7a'); r(26, H - 15, 42, 2, '#8a672f'); [c.ln(31 + i * 10, H - 16, 37 + i * 10, H - 24, '#2a2620', 4) for i in range(4)]
    for a in np.linspace(-2.5, -.64, 26): c.ds(47 + np.cos(a) * 24, H - 26 + np.sin(a) * 24, 2.6, K0)
    for a in np.linspace(-2.5, -.64, 26): c.ds(47 + np.cos(a) * 24, H - 26 + np.sin(a) * 24, 1.5, ST[3])
    x1, y1 = ((13, 24), (47, 12), (81, 24))[k]; x0, y0 = 47, H - 27; c.ln(x0, y0, x1, y1, K0, 11); c.ln(x0, y0, x1, y1, ST[3], 8); c.ln(x0 - 1, y0, x1 - 1, y1, ST[4], 5); c.ln(x0 - 2, y0, x1 - 2, y1, ST[5], 2)
    c.ds(x0, y0, 8, K0); c.ds(x0, y0, 7, ST[2]); c.ds(x0, y0, 4, ST[4]); c.ds(x1, y1, 11.5, K0); c.ds(x1, y1, 10.4, '#8f2f26'); c.ds(x1 - .6, y1 - .8, 9, '#d8573c'); c.ds(x1 - 2.4, y1 - 3, 5, '#f79a68'); c.ds(x1 - 3.4, y1 - 4.4, 2, '#ffe0c0'); return c
def arrow(k):
    """분기 표시판. 0 아래 선로, 1 오른쪽 위 정비선"""
    c = D(40, 40); r = c.r; r(0, 0, 40, 32, K0); r(1, 1, 38, 30, SIGN[0]); r(1, 1, 38, 2, SIGN[1]); col = '#ffb84a' if k else '#7fe8d6'; r(18, 32, 4, 8, K0)
    if not k: r(8, 18, 20, 4, col); [r(26 + i, 14 + i, 2, 12 - i * 2, col) for i in range(6)]
    else: c.ln(8, 24, 26, 10, col, 4); r(20, 6, 12, 4, col); r(28, 6, 4, 12, col)
    return c
def lampmast(on=1):
    """부두 바닥에 세운 조명탑"""
    W, H = 66, 220; c = D(W, H); truss(c, 33, H - 8, 33, 26, 14, ST[1], ST[3], 15); c.r(20, H - 9, 27, 9, K0); c.r(21, H - 8, 25, 7, CO[3]); c.r(21, H - 8, 25, 1, CO[6]); c.r(2, 4, 62, 24, K0); c.r(3, 5, 60, 22, ST[2]); c.r(3, 5, 60, 2, ST[4])
    for i in range(3): x = 6 + i * 19; c.r(x, 9, 16, 15, K0); c.r(x + 1, 10, 14, 13, WH[1] if on else '#2a333f'); on and (c.r(x + 2, 11, 12, 11, WH[3]), c.r(x + 4, 13, 8, 7, WH[4]))
    return c
def walllamp(): c = D(26, 22); r = c.r; r(9, 0, 8, 8, K0); r(10, 0, 6, 7, ST[3]); r(2, 6, 22, 7, K0); r(3, 7, 20, 5, ST[2]); r(3, 7, 20, 1, ST[4]); r(5, 13, 16, 5, K0); r(6, 13, 14, 4, WH[3]); r(8, 13, 10, 2, WH[4]); return c
def stack(seed, n=2, w=112):
    """세워 둔 컨테이너 더미(앞을 지나다니는 배경)"""
    H = 44 * n + 2; c = D(w + 8, H); g = G(seed); [crate(c, 2 + (4 if k % 2 and seed % 2 else 0), H - 44 * (k + 1), w, 44, BOX['rbgow'[(seed + k * 2) % 5]], g, (seed + k) % 2 == 0) for k in range(n)]; return c
def drums(k):
    c = D(78, 58); r = c.r; P = [['#0f1c1c', '#1f3f3c', '#336560', '#5a948a', '#9cc7b4'], RS[:5], ['#1d1812', '#4a3a1c', '#7e642c', '#b8963f', '#e6cc7a']]
    def d(x, y, p): r(x, y, 24, 32, K0); r(x + 1, y + 1, 22, 30, p[2]); r(x + 1, y + 1, 5, 30, p[1]); r(x + 14, y + 1, 5, 30, p[3]); r(x + 16, y + 1, 1, 30, p[4]); [r(x, y + q, 24, 2, K0) or r(x + 1, y + q, 22, 1, p[3]) for q in (9, 20)]; r(x + 1, y + 1, 22, 2, p[4])
    d(2, 26, P[k % 3]); d(27, 26, P[(k + 1) % 3]); d(52, 26, P[(k + 2) % 3]) if k != 1 else None; k != 2 and d(15, 0 - 5 + 0, P[(k + 2) % 3]) if 0 else None; r(34, 36, 9, 9, '#efe6d2'); r(37, 38, 3, 3, K0); r(36, 42, 5, 1, K0); return c
def sacks(k):
    c = D(94, 46); g = G(k + 3); P = ['#241a14', '#51402f', '#7d674a', '#a98e66', '#d0b98c']
    for j, n in ((0, 4), (1, 3), (2, 2))[: 3 if k else 2]:
        for i in range(n): x, y = 2 + j * 11 + i * 22, 31 - j * 13; c.r(x + 1, y, 22, 15, K0); c.r(x, y + 2, 24, 11, K0); c.r(x + 2, y + 1, 20, 13, P[2]); c.r(x + 1, y + 3, 22, 9, P[2]); c.r(x + 3, y + 1, 16, 3, P[3]); c.r(x + 2, y + 11, 20, 3, P[1]); c.r(x + 9 + (i + j) % 3, y + 3, 2, 8, P[1]); c.r(x + 5, y + 2, 7, 1, P[4])
    return c
def heap(k):
    """폐기물 더미"""
    W, H = 150, 62; c = D(W, H); g = G(20 + k); top = [H - 8 - (H - 14) * np.sin(np.pi * (i + 6) / (W + 12)) ** .8 for i in range(W)]
    for _ in range(90): x = int(g.integers(0, W - 16)); w, h = int(g.integers(6, 26)), int(g.integers(5, 14)); y = int(max(top[x], top[min(W - 1, x + w)]) + g.random() ** .6 * (H - 6 - top[x])); P = [ST[:4], RS[:4], CO[:4], BOX['g'][:4], BOX['o'][:4]][int(g.integers(0, 5))]; c.r(x, y, w, h, K0); c.r(x + 1, y + 1, w - 2, h - 2, P[2]); c.r(x + 1, y + 1, w - 2, 2, P[3]); c.r(x + 1, y + h - 3, w - 2, 1, P[1])
    for x, y, rr in ((38, H - 20, 14), (108, H - 16, 12)): c.ds(x, y, rr, K0); c.ds(x, y, rr - 1, '#262a36'); c.ds(x, y, rr - 5, K0); c.ds(x, y, rr - 6, '#171a24'); [c.r(int(x + np.cos(t) * (rr - 2.6)), int(y + np.sin(t) * (rr - 2.6)), 2, 2, '#3d4354') for t in np.arange(0, 6.28, .5)]
    return c
def hookc():
    """크레인 줄 끝의 커다란 갈고리"""
    c = D(30, 250); r = c.r; [r(x, 0, 2, 196, K0) for x in (9, 18)]; r(10, 0, 1, 196, ST[3]); r(5, 190, 20, 22, K0); r(6, 191, 18, 20, '#c9a23a'); r(6, 191, 18, 3, '#f3da7a'); [r(8 + i * 6, 200, 3, 8, '#2a2620') for i in range(3)]; r(12, 212, 6, 10, K0); r(13, 212, 4, 10, ST[4])
    for t in np.linspace(-1.5, 3.4, 60): x, y = 14 + np.cos(t) * 8, 230 + np.sin(t) * 8; r(int(x) - 2, int(y) - 2, 6, 6, K0)
    for t in np.linspace(-1.5, 3.4, 60): x, y = 14 + np.cos(t) * 8, 230 + np.sin(t) * 8; r(int(x) - 1, int(y) - 1, 4, 4, ST[4] if t < 1 else ST[3])
    return c
def signb(s, w, sub='', col=0):
    """안내판"""
    H = 47 if sub else 28; c = D(w, H + 14); r = c.r; [r(x, H - 2, 3, 16, K0) for x in (10, w - 13)]; r(0, 0, w, H, K0); bg = ('#1f3f46', '#5a2a24', '#6b5320')[col]; r(1, 1, w - 2, H - 2, bg); r(1, 1, w - 2, 1, '#8fb3ae'); r(3, 3, w - 6, H - 6, bg); c.fr(3, 3, w - 6, H - 6, '#d8d6b8'); c.tx(s, w // 2, 8, '#f4f1d8', 'Galmuri11')
    if sub: c.tx(sub, w // 2, 28, '#cfd6c0', 'Galmuri7')
    return c
def gate():
    """차량 보관소의 큰 문틀"""
    W, H = 178, 206; c = D(W, H); r = c.r
    for x in (0, W - 22): r(x, 0, 22, H, K0); r(x + 1, 1, 20, H - 1, ST[2]); r(x + 1, 1, 5, H - 1, ST[4]); r(x + 15, 1, 4, H - 1, ST[1]); [r(x + 1, y, 20, 10, '#c9a23a') or [r(x + 1 + i * 8, y, 4, 10, '#2a2620') for i in range(3)] for y in range(H - 60, H - 8, 20)]
    r(0, 0, W, 36, K0); r(1, 1, W - 2, 34, ST[2]); r(1, 1, W - 2, 3, ST[4]); r(26, 6, W - 52, 24, K0); r(27, 7, W - 54, 22, '#1f3f46'); c.tx('차량 보관소', W // 2, 12, '#f4f1d8', 'Galmuri11'); return c
# ── 야간 하역 사무소 ──
def office():
    """선로 위에 올라앉은 사무소의 바깥"""
    W, H = 330, 190; c = D(W, H); r = c.r; P = ['#141a26', '#263244', '#384a60', '#50677e', '#7b94a4']; r(8, 24, 314, 150, K0); r(9, 25, 312, 148, P[2]); [r(x, 25, 1, 148, P[1]) or r(x + 1, 25, 1, 148, P[3]) for x in range(13, 320, 9)]; r(0, 12, W, 16, K0); r(1, 13, W - 2, 13, P[1]); r(1, 13, W - 2, 3, P[4]); r(9, 150, 312, 23, P[1]); r(9, 150, 312, 2, P[3])
    for x in (30, 104, 236): r(x, 50, 58, 54, K0); r(x + 1, 51, 56, 52, P[4]); r(x + 4, 54, 50, 46, '#d9a24a'); r(x + 4, 54, 50, 16, '#f0c878'); r(x + 28, 54, 3, 46, P[3]); r(x + 4, 76, 50, 2, P[3]); r(x - 2, 103, 62, 5, K0); r(x - 1, 104, 60, 3, P[4])
    r(176, 60, 44, 114, K0); r(178, 62, 40, 112, '#5a3a2a'); r(180, 64, 36, 44, '#d9a24a'); r(180, 64, 36, 14, '#f0c878'); r(210, 116, 4, 8, BR := '#c9a45e'); r(100, 0, 120, 22, K0); r(101, 1, 118, 20, '#1f3f46'); c.tx('야간 하역 사무소', 160, 5, '#f4f1d8', 'Galmuri11'); r(0, 172, W, 8, K0); r(1, 173, W - 2, 5, ST[3]); r(1, 173, W - 2, 1, ST[5]); return c
def roster():
    """근무 교대표. 낮 근무 칸은 이름이 모두 다르고, 밤 근무 칸은 한 사람뿐이다"""
    W, H = 156, 118; c = D(W, H); r = c.r; r(0, 0, W, H, K0); r(1, 1, W - 2, H - 2, OW[3]); r(1, 1, W - 2, 2, OW[5]); r(5, 5, W - 10, H - 10, '#d9d3bc'); r(5, 5, W - 10, 18, '#2f4a50'); c.tx('근무 교대표', W // 2, 8, '#f4f1d8', 'Galmuri7'); c.tx('낮', 41, 26, '#3a3a3c', 'Galmuri7'); c.tx('밤', 110, 26, '#3a3a3c', 'Galmuri7'); r(9, 39, W - 18, 1, '#6d6856')
    for i, n in enumerate(['니코스', '디미트리스', '엘레니', '코스타스', '마놀리스']): y = 42 + i * 14; r(9, y + 12, W - 18, 1, '#a9a48e'); c.tx(n, 41, y, '#55564f', 'Galmuri7'); c.tx('아르고스', 110, y, '#8a2f26', 'Galmuri7')
    r(75, 25, 1, 88, '#8b866f'); return c
def note(k):
    """야간 근무 일지 두 쪽. 아르고스가 쓴 것"""
    W, H = 284, 150; c = D(W, H); r = c.r; r(0, 0, W, H, K0); r(1, 1, W - 2, H - 2, '#2a3a40'); r(6, 5, W - 12, H - 10, '#8b866f'); r(6, 5, W - 12, H - 12, '#e2dcc4'); r(6, 5, W - 12, 20, '#cfc8ab'); c.tx('야간 근무 일지', W // 2, 9, '#3a3a3c', 'Galmuri7'); r(26, 25, 1, H - 32, '#c08a7a')
    L = (['배가 들어왔다. 내린 자들이 사람을 찾는다.', '지팡이와 함께 떨어진 남자라고 한다.', '붙잡으면 교대를 보내 주겠다고 했다.', '밤을 혼자 서는 것도 이제 끝이다.'], ['부두 곳곳에 눈을 붙여 두었다.', '화차 창문에도 붙였다. 이상 없음.', '남자는 아직 오지 않았다.', '교대할 사람도 아직 오지 않았다.'])[k]
    for i, n in enumerate(L): y = 34 + i * 27; r(12, y + 17, W - 24, 1, '#b9b396'); c.tx(n, 34, y, '#33404a', 'Galmuri7', False)
    return c
def table(k=0):
    """책상: 근무 일지와 등, 식은 잔"""
    W, H = 118, 74; c = D(W, H); r = c.r; r(0, 30, W, 9, K0); r(1, 31, W - 2, 7, OW[4]); r(1, 31, W - 2, 2, OW[6]); [r(x, 38, 8, H - 38, K0) or r(x + 1, 38, 6, H - 39, OW[3]) for x in (6, W - 14)]; r(62, 38, 42, 28, K0); r(63, 38, 40, 27, OW[3]); [r(66, y, 34, 10, OW[4]) or r(80, y + 4, 7, 2, OW[6]) for y in (40, 53)]
    r(22, 25, 34, 6, K0); r(23, 25, 16, 5, '#e6e0c8'); r(40, 25, 15, 5, '#d2cbb0'); r(39, 24, 1, 6, '#8b866f'); r(76, 22, 12, 9, K0); r(77, 23, 10, 7, '#9fb0ae'); r(88, 25, 4, 4, K0); r(8, 26, 12, 5, K0); r(9, 27, 10, 3, ST[3]); c.ln(13, 26, 19, 8, K0, 3); r(12, 2, 20, 9, K0); r(13, 3, 18, 7, '#2f5b52'); r(13, 3, 18, 2, '#5f9484'); r(16, 10, 13, 3, LP[3] if not k else ST[2]); return c
def locker(): c = D(74, 104); r = c.r; [(r(x, 0, 25, 104, K0), r(x + 1, 1, 23, 102, '#3c5058'), r(x + 1, 1, 3, 102, '#587078'), [r(x + 6, y, 13, 2, '#22313a') for y in (10, 15, 20)], r(x + 18, 48, 3, 9, ST[4]), r(x + 1, 100, 23, 3, '#22313a')) for x in (0, 24, 48)]; r(50, 1, 21, 102, '#141a22'); r(56, 30, 12, 44, BOX['o'][3]); r(56, 30, 4, 44, BOX['o'][4]); r(54, 28, 16, 4, BOX['o'][2]); return c
def bunk():
    """한 번도 눕지 않은 간이침대. 담요가 네모지게 개켜 있다"""
    c = D(116, 48); r = c.r; [r(x, 14, 5, 34, K0) or r(x + 1, 14, 3, 33, ST[3]) for x in (2, 108)]; r(0, 26, 116, 9, K0); r(1, 27, 114, 7, ST[2]); r(4, 17, 108, 11, K0); r(5, 18, 106, 9, '#8c98a0'); r(5, 18, 106, 2, '#c9d3c6'); r(8, 8, 28, 11, K0); r(9, 9, 26, 9, '#dbe2dd'); r(9, 15, 26, 3, '#8c98a0'); r(82, 5, 26, 14, K0); [r(83, 6 + i * 4, 24, 4, ('#5f7a70', '#48605a', '#5f7a70')[i]) or r(83, 6 + i * 4, 24, 1, '#8fae9f') for i in range(3)]; return c
def window(k=0):
    """부두가 내다보이는 넓은 창"""
    W, H = 150, 78; c = D(W, H); r = c.r; r(0, 0, W, H, K0); r(1, 1, W - 2, H - 2, OW[4]); r(1, 1, W - 2, 2, OW[6]); r(6, 6, W - 12, H - 14, SK[2]); r(6, 30, W - 12, H - 38, SK[3]); r(6, 46, W - 12, H - 54, SK[1]); c.ds(104, 22, 9, SK[8]); [r(x, 46 - h, w, h, BOX['b'][1]) or r(x, 46 - h, w, 1, BOX['b'][3]) for x, w, h in ((8, 22, 12), (32, 26, 20), (86, 30, 9))]; r(66, 12, 3, 40, ST[1]); r(60, 9, 15, 5, WH[2]); [r(x, 6, 3, H - 14, OW[4]) for x in (48, 98)]; r(0, H - 8, W, 8, K0); r(1, H - 7, W - 2, 5, OW[5]); return c
def eyehole(k=0):
    """사무소 벽의 작은 신호 기계. 눈이 하나 박혀 있던 자리"""
    c = D(40, 52); r = c.r; r(0, 0, 40, 52, K0); r(1, 1, 38, 50, ST[2]); r(1, 1, 38, 2, ST[4]); c.ds(20, 20, 14, K0); c.ds(20, 20, 13, RS[2]); c.ds(20, 20, 10, '#0a0810'); [r(7 + i * 9, 40, 6, 6, K0) or r(8 + i * 9, 41, 4, 4, ('#c5341f', '#3a3a4c', '#3a3a4c')[i]) for i in range(3)]; return c
def stool(): c = D(30, 34); r = c.r; r(1, 6, 28, 7, K0); r(2, 7, 26, 5, OW[4]); r(2, 7, 26, 1, OW[6]); c.ln(6, 12, 3, 33, K0, 3); c.ln(22, 12, 25, 33, K0, 3); r(6, 22, 18, 3, K0); return c
def hang():
    """줄에 걸린 갈고리와 밧줄 다발"""
    c = D(60, 58); r = c.r; r(0, 0, 60, 6, K0); r(1, 1, 58, 4, OW[4]); r(1, 1, 58, 1, OW[6])
    for x in (12, 42): r(x, 5, 2, 10, K0); [c.ds(x + 1 + np.cos(t) * 7, 32 + np.sin(t) * 15, 2.6, K0) for t in np.linspace(0, 6.28, 40)]; [c.ds(x + 1 + np.cos(t) * 7, 32 + np.sin(t) * 15, 1.5, '#a88e62' if i % 4 else '#7a6446') for i, t in enumerate(np.linspace(0, 6.28, 40))]
    for t in np.linspace(-1.4, 3, 30): c.ds(28 + np.cos(t) * 6, 30 + np.sin(t) * 6, 2.4, K0)
    r(27, 5, 3, 20, K0); [c.ds(28 + np.cos(t) * 6, 30 + np.sin(t) * 6, 1.3, ST[4]) for t in np.linspace(-1.4, 3, 30)]; r(28, 6, 1, 18, ST[4]); return c
def bollard(): c = D(30, 24); r = c.r; r(7, 6, 16, 18, K0); r(8, 7, 14, 17, ST[2]); r(8, 7, 4, 17, ST[4]); r(2, 1, 26, 8, K0); r(3, 2, 24, 6, ST[3]); r(3, 2, 24, 2, ST[5]); [r(5, y, 20, 3, K0) or r(6, y, 18, 2, '#a88e62') for y in (12, 15, 18)]; return c
def ghook(k):
    """날아가는 하역 갈고리"""
    from dockmobs import hook
    p = Cel(44, 30, 14, 15); hook(p, (0, 0), 0 if k == 0 else 12, .84); p.rim('170f1a'); c = D(44, 30); c.a[:] = p.a; return c
def cable(): c = D(92, 14); [c.r(x, 5 + int(3 * np.sin(x * .13) + 1.4 * np.sin(x * .31)), 1, 4, K0) or c.r(x, 6 + int(3 * np.sin(x * .13) + 1.4 * np.sin(x * .31)), 1, 1, ST[2]) for x in range(92)]; return c
def switchbox(): c = D(34, 44); r = c.r; r(2, 0, 30, 40, K0); r(3, 1, 28, 38, '#46603f'); r(3, 1, 28, 2, '#7a9a6a'); r(6, 6, 22, 14, K0); r(7, 7, 20, 12, '#101a16'); r(9, 9, 7, 3, '#7fe8d6'); r(9, 14, 13, 2, '#2f6b62'); r(8, 24, 5, 5, '#c5341f'); r(17, 24, 5, 5, '#f0b040'); r(6, 40, 5, 4, K0); r(24, 40, 5, 4, K0); return c
def handA(k):
    """발판을 훑는 큰 손(아르고스). 손목이 (왼쪽 끝) 이 아니라 아래에 있고, 손가락을 위로 걸어 갈고리처럼 굽혔다. k: 0 더듬기 1·2 훑기 3 난간을 붙잡음"""
    import argus as A; from figure import V, U; from cel import stroke
    p = Cel(96, 96, 48, 60); R = A.SKIN; W = [(34, 26), (30, 30), (34, 26), (26, 34)][k]
    if k == 0: A.hand(p, (12, 24), 128, 1.9, .5, 1, R, .5)
    else:
        w = V(26, 30) if k < 3 else V(16, 34); m = V(8, 8) if k < 3 else V(2, 4)                                         # 손등은 발판 밑에서 올라와, 손가락 네 개가 발판 위로 넘어온다
        p.part([(w[0] - 7, w[1] + 2, 1), (m[0] - 14, m[1] + 4), (m[0] - 13, m[1] - 8), (m[0] - 2, m[1] - 13), (m[0] + 11, m[1] - 9), (m[0] + 14, m[1] + 2), (w[0] + 7, w[1] - 3, 1)], R, 3, [(2, [(m[0] - 20, m[1] + 20, 1), (m[0] - 4, m[1] + 8), (m[0] + 2, m[1] - 4), (m[0] + 24, m[1] - 2, 1), (m[0] + 30, m[1] + 30, 1)]), (4, stroke([(m[0] - 10, m[1] - 6), (m[0], m[1] - 10), (m[0] + 8, m[1] - 7)], [(0, 1), (.5, 3), (1, 1)]))], line=0)
        for i in range(4):
            b = V(m[0] + 8 - i * 6.4, m[1] - 9 + abs(i - 1.4) * 1.2); s = (1.4 if k == 2 else 0) * (1 if i % 2 else -1); pts = [tuple(b + V(1, 4)), tuple(b + V(-3, -11 + s)), tuple(b + V(-12, -16 + s)), tuple(b + V(-20, -9 + s))] if k < 3 else [tuple(b + V(1, 4)), tuple(b + V(-1, -10)), tuple(b + V(-8, -14)), tuple(b + V(-11, -5))]
            p.part(stroke(pts, [(0, 6.6), (.4, 6), (.8, 4.8), (1, 2.4)]), R, 3, [(2, stroke(pts, [(0, 3), (1, 1.4)], off=-.36)), (4, stroke(pts, [(0, 1), (.5, 2), (1, .8)], off=.3)), (1, stroke([tuple(V(*pts[1]) + V(-3, 1)), tuple(V(*pts[1]) + V(2, -1))], 1.2))], line=0)
        t = [(m[0] + 9, m[1] + 2), (m[0] + 17, m[1] - 5), (m[0] + 15, m[1] - 14)]; p.part(stroke(t, [(0, 7.6), (.5, 6), (1, 3)]), R, 3, [(4, stroke(t, 1.6, off=.3))], line=0)
    p.rim('170f1a'); c = D(96, 96); c.a[:] = p.a; return c
def bossbar():
    """아르고스의 체력 막대: 신호등의 불갓 사이로 얼굴이 보인다. 2페이즈에는 청록 안감이 펼쳐진다"""
    import argus as A; from charon import Trunk, Head; from figure import V
    out = {}
    for hot in (0, 1):
        W, H = 150, 66; c = D(W, H); r = c.r
        if hot:
            for i, t in enumerate(np.linspace(np.pi * 1.02, np.pi * 1.98, 11)):                                          # 꽁지깃처럼 벌어진 안감과 눈
                x, y = 75 + np.cos(t) * 60, 62 + np.sin(t) * 50; n = 40
                for j in range(n): u = j / n; w = 3 + u * 9; c.ds(75 + (x - 75) * u, 62 + (y - 62) * u, w / 2 + 1, K0)
                for j in range(n): u = j / n; w = 3 + u * 9; c.ds(75 + (x - 75) * u, 62 + (y - 62) * u, w / 2, A.LINE[2 + i % 2] if u > .1 else A.LINE[1])
            for i, t in enumerate(np.linspace(np.pi * 1.02, np.pi * 1.98, 11)): x, y = 75 + np.cos(t) * 60, 62 + np.sin(t) * 50; c.ds(x, y, 6, K0); c.ds(x, y, 5, A.LINE[4]); c.ds(x, y, 3.6, '#f4f6ee'); c.ds(x, y, 1.6, '#c5341f'); c.r(int(x), int(y), 1, 1, K0)
        else:
            for s in (-1, 1):
                x = 75 + s * 50; r(x - 13, 16, 27, 50, K0); r(x - 12, 17, 25, 49, ST[2]); r(x - 12, 17, 3, 49, ST[4]); c.ds(x, 34, 11, K0); c.ds(x, 34, 10, RS[3]); c.ds(x, 34, 8, '#0a0810'); r(x - 6, 32, 13, 5, '#e6ebe2'); r(x - 5, 31, 11, 7, '#f4f6ee'); c.ds(x, 34, 2.6, '#6b8894'); r(x, 34, 1, 1, K0); r(x - 8, 29, 17, 2, '#6d5a4a'); r(x - 16, 12, 33, 6, K0); r(x - 15, 13, 31, 4, ST[3]); r(x - 15, 13, 31, 1, ST[5]); [c.ds(x + d, 54, 4, K0) or c.ds(x + d, 54, 2.6, RS[1]) for d in (-6, 6)]
        p = Cel(150, 170, 75, 60); k = 1.12; C = V(-9, 32); T = Trunk(C + V(-6, 36) * k, C, k); q = Head(V(*T(9.6, 33)) + V(0, 0), -2 if not hot else 4, k * .9); A.collar(p, T, 0); A.body(p, T, hot); A.neck(p, T, q); A.collar(p, T, 1); A.face(p, q, 'on', 0, .6 * hot); A.hair(p, q); p.rim('170f1a'); a = p.a[36:36 + H].copy(); a[H - 1:] = 0; X = np.abs(np.arange(150) - 75); a[(X > 31)[None].repeat(H, 0)] = 0; m = a[..., 3] > 0; c.a[m] = a[m]; out['bossFaceY' + ('2' if hot else '')] = c
        j = D(38, 34); r = j.r; P = [ST[1], ST[3], ST[5]] if not hot else [A.LINE[1], A.LINE[3], A.LINE[4]]; P = [h if h.startswith('#') else '#' + h for h in P]                                                                                  # 양 끝: 신호등 / 뜬 눈
        r(4, 3, 26, 28, K0); r(5, 4, 24, 26, P[0]); r(5, 4, 24, 2, P[2]); r(5, 4, 2, 26, P[1]); j.ds(17, 17, 10, K0); j.ds(17, 17, 9, '#f4f6ee'); j.ds(17, 17, 5, '#c5341f' if hot else '#6b8894'); j.ds(17, 17, 2.2, K0); r(14, 13, 2, 2, '#ffffff')
        if not hot: r(8, 7, 19, 6, P[1]); r(8, 12, 19, 1, K0); r(8, 21, 19, 6, P[1]); r(8, 21, 19, 1, K0)
        out['bossJawY' + ('2' if hot else '')] = j
    return out
def load():
    """삭도에 매달려 오는 짐. 위에는 줄을 거는 쇠막대, 아래에는 빛을 되쏘는 경고 띠"""
    c = D(104, 88); r = c.r; r(8, 0, 88, 8, K0); r(9, 1, 86, 6, ST[2]); r(9, 1, 86, 1, ST[5]); r(48, 0, 9, 8, K0); r(49, 1, 7, 6, ST[4])
    for x0, x1 in ((14, 5), (89, 98)): c.ln(x0, 7, x1, 22, K0, 4); c.ln(x0, 7, x1, 21, ST[4], 2)
    crate(c, 1, 20, 102, 62, BOX['o'], G(11), True); r(1, 78, 102, 9, K0); r(2, 79, 100, 7, '#e2c84a')
    for x in range(-4, 104, 14): [r(max(2, x + 6 - j), 79 + j, min(7, 102 - max(2, x + 6 - j)), 1, '#1c1511') for j in range(7) if 2 <= x + 6 - j < 101]
    r(2, 79, 100, 1, '#fff0b0'); return c
def pulley():
    """삭도의 도르래 두 개와 틀"""
    c = D(46, 30); r = c.r; r(3, 10, 40, 11, K0); r(4, 11, 38, 9, '#8a672f'); r(4, 11, 38, 2, '#c9a23a'); [c.ds(x, 9, 9, K0) or c.ds(x, 9, 8, ST[3]) or c.ds(x, 9, 5, ST[1]) or c.ds(x, 9, 2.4, ST[5]) for x in (12, 34)]; r(18, 19, 10, 11, K0); r(19, 19, 8, 10, ST[3]); r(20, 19, 2, 10, ST[5]); return c
THINGS = dict(yLoad=load, yPulley=pulley, yWagon0=lambda: wagon(0), yWagon1=lambda: wagon(1), yWagonL0=lambda: wagon(0, True), yWagonL1=lambda: wagon(1, True), yBig0=lambda: big(0), yBig1=lambda: big(1), yCoach=coach, yBuffer0=lambda: buffer(0), yBuffer1=lambda: buffer(1), yLever0=lambda: lever(0), yLever1=lambda: lever(1), yLever2=lambda: lever(2), yGrand0=lambda: grand(0), yGrand1=lambda: grand(1), yGrand2=lambda: grand(2), yArrow0=lambda: arrow(0), yArrow1=lambda: arrow(1),
    yMast=lampmast, yMast0=lambda: lampmast(0), yLamp=walllamp, yStack0=lambda: stack(1, 2), yStack1=lambda: stack(2, 1), yStack2=lambda: stack(5, 3), yDrums0=lambda: drums(0), yDrums1=lambda: drums(1), ySacks0=lambda: sacks(0), ySacks1=lambda: sacks(1), yHeap0=lambda: heap(0), yHeap1=lambda: heap(1), yCrane=hookc,
    ySignA=lambda: signb('선착장', 74), ySignB=lambda: signb('하역 선로', 96, '진입 금지', 1), ySignC=lambda: signb('사무소', 74, '계단 폐쇄', 2), ySignD=lambda: signb('차량 보관소', 116, '눈이 멈추면 출발', 0), yGate=gate, yOffice=office, yRoster=roster, yLog1=lambda: note(0), yLog2=lambda: note(1), yDesk=table, yLocker=locker, yBunk=bunk, yWindow=window, yEyebox=eyehole, yStool=stool, yHang=hang, yBollard=bollard, yHook0=lambda: ghook(0), yHook1=lambda: ghook(1), yCable=cable, yBox=switchbox, yHand0=lambda: handA(0), yHand1=lambda: handA(1), yHand2=lambda: handA(2), yHand3=lambda: handA(3),
    **{f'yBigS{i}': (lambda d: lambda: turned(big(0), d))(d) for i, d in enumerate((8, 16, 24, 30))}, **{f'yWagonS{i}': (lambda d: lambda: turned(wagon(0), d))(d) for i, d in enumerate((8, 16, 24, 30))})
FAR = {'yStack': .56, 'yHeap': .3, 'yCoach': .22}          # 뒤에 서 있는 것은 밤빛에 잠기게 해, 딛고 설 수 있는 것과 구별한다
def items():
    o = {**{k: f() for k, f in THINGS.items()}, **bossbar()}
    for k, c in o.items():
        for n, a in FAR.items():
            if k.startswith(n): m = c.a[..., 3] > 0; c.a[m, :3] = np.round(c.a[m, :3] * (1 - a) + np.array(rgb('#0f1626')) * a).astype(np.uint8)
    return o
if __name__ == '__main__':
    from PIL import Image
    L = list(items().items()); W = 1300; x = y = h = 6; pos = []
    for n, c in L:
        if x + c.W > W: x = 6; y += h + 6; h = 0
        pos.append((x, y)); x += c.W + 8; h = max(h, c.H)
    im = np.zeros((y + h + 6, W, 3), np.uint8); im[:] = (58, 66, 84)
    for (n, c), (x, y) in zip(L, pos): m = c.a[..., 3] > 0; im[y:y + c.H, x:x + c.W][m] = c.a[..., :3][m]
    Image.fromarray(im).save('/tmp/claude-0/s/308230097164/scratchpad/a48/goods.png'); print(im.shape)
