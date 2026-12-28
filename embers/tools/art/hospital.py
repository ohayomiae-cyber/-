"""2스테이지 중앙재생병원: 타일 · 배경 · 소품. 모두 도트 단위로 찍는다(D 의 좌표는 도트).
낡은 옥색 벽과 크림색 손잡이 띠, 찬 형광등. 금빛은 아스클레피오스의 것에만 쓴다."""
import numpy as np
from pix import *
from text import text

W_ = ['#17242a', '#22363c', '#30494e', '#40605f', '#517572', '#6a8f88', '#94b3a8']           # 옥색 벽
F_ = ['#12181d', '#20292f', '#36434a', '#5a6a6c', '#97a7a0', '#cdd8cc']                         # 리놀륨 바닥
CM = ['#5a5748', '#8f8a70', '#c4be9e', '#e8e3c8']                                               # 손잡이 띠, 문틀
S_ = ['#16181f', '#2a313c', '#454f5c', '#6b7785', '#9aa6b0', '#d2dade']                         # 스테인리스
SH = ['#3f4556', '#5a6480', '#757f97', '#a0aabe', '#d6cdc4']                                     # 침구
G_ = ['#2a2016', '#604c2a', '#8f6c34', '#c39446', '#f9db7e', '#fff3b8']                         # 금빛
R_ = ['#3a1512', '#7a261d', '#c4432f', '#f07850']; GN = ['#0c2c22', '#14614a', '#27b37f', '#9ff5c8']

class D(Canvas):
    """크기와 좌표를 도트로 적는 도화지"""
    def __init__(self, W, H): super().__init__(W / U, H / U); self.W, self.H = W, H; self.a = np.zeros((H, W, 4), np.uint8)
    r = Canvas.dots
    def fr(self, x, y, w, h, c): self.r(x, y, w, 1, c); self.r(x, y + h - 1, w, 1, c); self.r(x, y, 1, h, c); self.r(x + w - 1, y, 1, h, c)
    def box(self, x, y, w, h, c, k=OUT): self.r(x, y, w, h, k); self.r(x + 1, y + 1, w - 2, h - 2, c)
    def ln(self, x0, y0, x1, y1, c, w=1):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(int(n) + 1): self.r(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), w, w, c)
    def ds(self, x, y, rad, c): Y, X = np.mgrid[:self.H, :self.W]; self.a[np.hypot(X - x + .0, Y - y + .0) <= rad] = (*rgb(c), 255)
    def tx(self, s, x, y, c, font='Galmuri7', mid=True): t = text(s, font); w = t.m.shape[1]; ys, xs = np.nonzero(t.m); xs = xs + int(x - (w / 2 if mid else 0)); ys = ys + int(y); ok = (xs >= 0) & (xs < self.W) & (ys >= 0) & (ys < self.H); self.a[ys[ok], xs[ok]] = (*rgb(c), 255); return w
    def art(self, rows, x, y, pal):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch in pal: self.r(x + i, y + j, 1, 1, pal[ch])
    def put(self, a, x, y):
        a = a.a if isinstance(a, Canvas) else a; h, w = a.shape[:2]; m = a[..., 3] > 0; self.a[y:y + h, x:x + w][m] = a[m]
N = 24
def cells(f): return lambda: f(D(N, N))

# ───────── 타일 ─────────
def tiles(p, w):
    """p = 이름 앞글자, w = 벽 색 (줄눈, 바탕, 밝은 줄, 아래 벽, 아래 벽 그늘)"""
    ln, bg, hi, lo, ld = w; o = []
    def wall(k):
        def f(c):
            c.r(0, 0, N, N, bg); c.r(0, 23, N, 1, ln)
            if k: c.r(0, 0, 1, N, ln); c.r(1, 0, 1, N, hi)
            c.r(0, 0, N, 1, hi)
            if k == 2: c.r(9, 8, 6, 1, ln); c.r(15, 9, 3, 1, ln); c.r(12, 15, 4, 1, ln)
            return c
        return cells(f)
    def band(k):
        def f(c): c.r(0, 0, N, N, lo); c.r(0, 0, N, 5, bg); c.r(0, 5, N, 1, ln); c.r(0, 6, N, 2, CM[3]); c.r(0, 8, N, 5, CM[2]); c.r(0, 13, N, 2, CM[1]); c.r(0, 15, N, 1, CM[0]); c.r(0, 16, N, 3, ld); k and (c.r(11, 9, 2, 3, CM[1]), c.r(11, 9, 2, 1, CM[3])); return c
        return cells(f)
    def low(k):
        def f(c): c.r(0, 0, N, N, lo); k == 1 and (c.r(5, 10, 9, 1, ld), c.r(10, 11, 7, 1, ld)); return c
        return cells(f)
    def skirt(c): c.r(0, 0, N, N, lo); c.r(0, 13, N, 1, ld); c.r(0, 14, N, 10, F_[1]); c.r(0, 14, N, 1, F_[3]); c.r(0, 22, N, 2, F_[0]); return c
    o += [(p + 'w0', wall(0)), (p + 'w1', wall(1)), (p + 'w2', wall(2)), (p + 'b0', band(0)), (p + 'b1', band(1)), (p + 'l0', low(0)), (p + 'l1', low(1)), (p + 's', cells(skirt))]; return o
def floor(k):
    def f(c):
        c.r(0, 0, N, N, F_[1]); c.r(0, 0, N, 1, F_[5]); c.r(0, 1, N, 4, F_[4]); c.r(0, 5, N, 2, F_[3]); c.r(0, 7, N, 1, F_[0]); c.r(0, 8, N, 7, F_[2]); c.r(0, 15, N, 1, F_[0]); c.r(0, 16, N, 8, F_[1])
        if k % 2: c.r(0, 1, 1, 6, F_[3])
        if k == 2: c.r(6, 2, 9, 1, F_[5])
        if k == 3: c.r(13, 3, 5, 1, F_[3]); c.r(4, 11, 8, 1, F_[1])
        return c
    return cells(f)
def inner(k): return cells(lambda c: (c.r(0, 0, N, N, '#151c21'), c.r(0, 23, N, 1, '#10161a'), c.r(0, 0, N, 1, '#1c252b'), k and c.r(11, 0, 1, N, '#10161a'), c)[-1])
def ceil(c): c.r(0, 6, N, 18, '#1b242a'); c.r(0, 6, N, 1, OUT); c.r(0, 7, N, 11, S_[1]); c.r(0, 18, N, 1, S_[2]); c.r(0, 19, N, 3, '#8fa39c'); c.r(0, 19, N, 1, '#b9c9bd'); c.r(0, 22, N, 2, OUT); c.r(0, 19, 1, 3, S_[2]); return c
def side(s): return cells(lambda c: (c.r(0 if s < 0 else 20, 0, 4, N, CM[1]), c.r(0 if s < 0 else 23, 0, 1, N, CM[2]), c.r(4 if s < 0 else 19, 0, 1, N, OUT), c)[-1])
TILES = tiles('x', ('#31504f', '#3d615f', '#4a716c', '#28454a', '#1f373c')) + tiles('y', ('#17262b', '#1e3238', '#273f44', '#16272d', '#101d22')) + [(f'xt{i}', floor(i)) for i in range(4)] + [('xf0', inner(0)), ('xf1', inner(1)), ('xc', cells(ceil)), ('xL', side(-1)), ('xR', side(1))]

# ───────── 배경 ─────────
def bg_ward():
    """창 너머 건너편 병동. 창문마다 불이 켜져 있거나 꺼져 있다"""
    W, H = 960, 500; c = D(W, H); c.r(0, 0, W, H, '#0b1319'); r = np.random.default_rng(8)
    for i in range(6): c.r(0, i * 26, W, 26, ['#0b131b', '#0d1720', '#101c26', '#13222c', '#162832', '#1a2f38'][i])
    c.r(0, 156, W, H - 156, '#1a2f38')
    for x, y, w in ((20, 96, 250), (330, 60, 300), (700, 110, 230)):                      # 멀리 있는 건물
        c.r(x, y, w, H, '#13222b'); c.r(x, y, w, 2, '#22404a')
        for j in range(y + 14, 330, 22):
            for i in range(x + 12, x + w - 12, 20): c.r(i, j, 9, 11, '#e0c98a' if r.random() < .1 else '#0d1920')
    for x, y, w in ((-30, 200, 420), (430, 176, 560)):                                       # 같은 병원의 건너편 동
        c.r(x, y, w, H, '#21383d'); c.r(x, y, w, 5, '#3b5c5c'); c.r(x, y + 5, w, 3, '#152529')
        for j in range(y + 24, H, 52):
            c.r(x, j + 34, w, 3, '#182b30')
            for i in range(x + 20, x + w - 34, 46):
                on = r.random(); k = '#a9c4b2' if on < .22 else '#5d7f7c' if on < .34 else '#14252b'; c.r(i, j, 30, 28, '#12201f'); c.r(i + 1, j + 1, 28, 26, k); c.r(i + 14, j + 1, 2, 26, '#12201f')
                if on < .34: c.r(i + 1, j + 1, 28, 5, '#e6efd9' if on < .22 else '#7d9c94'); c.r(i + 3, j + 18, 9, 9, '#3b5c5c'); 
    c.r(486, 128, 6, 50, '#1b2f34'); c.r(462, 112, 54, 20, '#1b2f34'); c.r(464, 114, 50, 16, '#142428'); [c.r(a, b, w, h, '#4fb58c') for a, b, w, h in ((486, 115, 6, 14), (482, 119, 14, 6))]; return c
def bg_plant():
    """지하 설비층: 큰 관과 탱크가 겹겹이 지나간다"""
    W, H = 840, 495; c = D(W, H); A, B_, C_, L, K_ = '#101c20', '#182a2f', '#21383d', '#345357', '#0a1215'; c.r(0, 0, W, H, A)
    for x in range(0, W, 60): c.r(x, 0, 2, H, '#0c1619')
    for y, h in ((64, 34), (120, 18), (250, 26)): c.r(0, y, W, h, B_); c.r(0, y, W, 3, L); c.r(0, y + 3, W, 4, C_); c.r(0, y + h - 5, W, 5, K_); [(c.r(x, y - 3, 10, h + 6, C_), c.r(x, y - 3, 10, 2, L), c.r(x + 8, y - 3, 2, h + 6, K_)) for x in range(40 + y % 60, W, 140)]
    for x, w in ((90, 86), (380, 110), (650, 78)):                                        # 탱크
        c.r(x, 170, w, 260, B_); c.r(x + 5, 162, w - 10, 8, B_); c.r(x + 5, 162, w - 10, 2, L); c.r(x + 6, 170, 6, 260, L); c.r(x + 12, 170, 12, 260, C_); c.r(x + w - 14, 170, 14, 260, K_)
        for y in (206, 300, 394): c.r(x - 2, y, w + 4, 7, C_); c.r(x - 2, y, w + 4, 1, L); [c.r(i, y + 3, 2, 2, K_) for i in range(x + 4, x + w, 12)]
        c.ds(x + w // 2, 252, 13, K_); c.ds(x + w // 2, 252, 11, '#5f7a74'); c.ln(x + w // 2, 252, x + w // 2 + 6, 245, '#c4432f', 2)
    for x in (30, 246, 320, 560, 790): c.r(x, 0, 14, 440, B_); c.r(x, 0, 2, 440, L); c.r(x + 2, 0, 3, 440, C_); c.r(x + 11, 0, 3, 440, K_); [(c.r(x - 3, y, 20, 9, C_), c.r(x - 3, y, 20, 1, L), c.r(x - 3, y + 8, 20, 1, K_)) for y in (30, 190, 350)]
    c.r(0, 430, W, 70, K_); c.r(0, 430, W, 2, C_); return c
BACK = dict(m_ward=bg_ward, m_plant=bg_plant)

# ───────── 사람 손이 닿는 것들 ─────────
def sign(s, bg, fg='#f2f6ea', w=0, sub=''):
    t = text(s, 'Galmuri9'); W = max(w, t.m.shape[1] + 24); c = D(W, 30); c.r(8, 0, 2, 5, S_[2]); c.r(W - 10, 0, 2, 5, S_[2]); c.box(0, 4, W, 25, bg); c.r(1, 5, W - 2, 1, '#ffffff' if bg != OUT else S_[3]); c.tx(s, W // 2, 9, fg, 'Galmuri9'); return c
def dir_sign(s, w=0, col='#1d4a4a'):
    """안내판: 글자와 오른쪽 화살표"""
    t = text(s, 'Galmuri9'); W = max(w, t.m.shape[1] + 44); c = D(W, 28); c.r(8, 0, 2, 5, S_[2]); c.r(W - 10, 0, 2, 5, S_[2]); c.box(0, 4, W, 23, col); c.r(1, 5, W - 2, 1, '#4a8a80'); c.tx(s, 10, 9, '#e6efdf', 'Galmuri9', False); x = W - 24; c.r(x, 15, 12, 2, '#e6efdf'); [c.r(x + 8 + i, 15 - (3 - i), 1, 2 + (3 - i) * 2, '#e6efdf') for i in range(4)]; return c
def autodoor(op):
    """응급실 자동문"""
    W, H = 168, 176; c = D(W, H); c.r(0, 0, W, H, OUT); c.r(1, 1, W - 2, 26, S_[2]); c.r(1, 1, W - 2, 2, S_[4]); c.box(20, 6, W - 40, 16, '#8e1f1a'); c.r(21, 7, W - 42, 1, '#f07850'); c.tx('응급실', W // 2, 6, '#fff1dc', 'Galmuri9'); c.r(4, 28, W - 8, H - 28, '#0a1217')
    def leaf(x, w): c.r(x, 28, w, H - 28, '#21434a'); c.r(x, 28, w, 3, S_[4]); c.r(x, 28, 3, H - 28, S_[4]); c.r(x + w - 3, 28, 3, H - 28, S_[2]); c.r(x, H - 14, w, 14, S_[2]); c.r(x, H - 14, w, 1, S_[4]); [c.ln(x + 8 + k, 110, min(x + w - 6, x + 44 + k), 110 - min(36, w - 14 - k), '#3a666b') for k in (0, 1, 2, 9)]; c.r(x + 3, 96, w - 6, 5, '#d8a23c')
    if op: leaf(4, 26); leaf(W - 30, 26)
    else: leaf(4, 80); leaf(84, 80)
    return c
def bay(lit, num, seed=0):
    """복도에서 들여다보이는 병실 한 칸. 안쪽 벽, 산소 단자, 창, 커튼"""
    W, H = 204, 192; c = D(W, H); w = ['#9fb8a6', '#87a496', '#6d8c82', '#c6d6c2'] if lit else ['#20343a', '#1b2d33', '#15242a', '#29434a']; c.r(0, 0, W, H, OUT); c.r(4, 24, W - 8, H - 24, w[0]); c.r(4, 24, W - 8, 4, w[3]); c.r(4, 132, W - 8, 60, w[1]); c.r(4, 132, W - 8, 2, w[2]); c.r(4, 182, W - 8, 10, w[2])
    c.r(26, 48, 62, 62, OUT); c.r(28, 50, 58, 58, '#0f1d27'); c.r(28, 50, 58, 20, '#14262f'); c.r(56, 50, 2, 58, OUT); c.r(24, 110, 66, 4, w[3]); [c.r(30 + i * 7, 78 + (i * 5 + seed * 7) % 13, 3, 4, '#d8c07a') for i in range(8) if (i + seed) % 3]; c.ln(32, 72, 50, 54, '#1f3a45', 2)
    c.r(112, 66, 74, 13, S_[4] if lit else S_[2]); c.r(112, 66, 74, 1, S_[5] if lit else S_[3]); c.r(112, 78, 74, 1, S_[1]); [(c.r(x, 69, 6, 6, S_[1]), c.r(x + 1, 70, 4, 4, k if lit else S_[2])) for x, k in ((118, '#4fb58c'), (130, '#d8a23c'), (142, '#e8e3c8'))]; c.r(160, 70, 18, 5, S_[1])
    cu = ['#c8b98e', '#ab9a72', '#e2d6b0'] if lit else ['#33413f', '#2a3634', '#3d4d4a']; c.r(4, 30, W - 8, 2, S_[3])
    for i in range(5): c.r(6 + i * 4, 32, 4, 140 - (i % 2) * 2, cu[i % 3])
    if lit: c.r(118, 36, 60, 6, '#f4f8e6'); c.r(118, 42, 60, 1, S_[3])
    else: c.r(118, 36, 60, 6, S_[2])
    c.r(0, 0, W, 24, CM[1]); c.r(0, 0, W, 2, CM[3]); c.r(0, 22, W, 2, CM[0]); c.r(0, 0, 5, H, CM[1]); c.r(0, 0, 1, H, CM[3]); c.r(5, 24, 1, H, OUT); c.r(W - 5, 0, 5, H, CM[1]); c.r(W - 1, 0, 1, H, CM[0]); c.r(W - 6, 24, 1, H, OUT); c.box(W // 2 - 22, 4, 44, 16, '#e8e3c8'); c.tx(num, W // 2, 7, '#22363c'); return c
def warddoor(num, lit=False):
    W, H = 78, 150; c = D(W, H); c.r(0, 0, W, H, OUT); c.r(1, 1, W - 2, H, CM[1]); c.r(1, 1, W - 2, 2, CM[3]); c.r(6, 8, W - 12, H, OUT); c.r(7, 9, W - 14, H, '#7f9a90'); c.r(7, 9, 2, H, '#a9c0b2'); c.r(W - 10, 9, 3, H, '#5b766f'); c.box(44, 24, 18, 56, '#14252b' if not lit else '#cfe0c8'); c.ln(47, 60, 58, 38, '#2a454c' if not lit else '#f2f8e4', 2); c.r(12, 84, 5, 24, S_[1]); c.r(13, 85, 3, 22, S_[4]); c.r(7, H - 20, W - 14, 20, S_[3]); c.r(7, H - 20, W - 14, 1, S_[5]); c.box(11, 25, 30, 16, '#e8e3c8'); c.tx(num, 26, 28, '#22363c'); return c
def swing(op, s):
    """양쪽으로 여닫는 큰 문"""
    W, H = 138, 168; c = D(W, H); c.r(0, 0, W, H, OUT); c.r(1, 1, W - 2, 22, S_[2]); c.r(1, 1, W - 2, 2, S_[4]); c.box(16, 4, W - 32, 16, '#1d4a4a'); c.tx(s, W // 2, 5, '#e6efdf', 'Galmuri9'); c.r(4, 24, W - 8, H, '#070b0e')
    for x in ((4, 69) if not op else ()):
        c.r(x, 24, 65, H, '#7d9391'); c.r(x, 24, 2, H, '#a9bcb4'); c.r(x + 62, 24, 3, H, '#4f6665'); c.box(x + 21, 46, 24, 40, '#13232a'); c.ln(x + 25, 74, x + 38, 54, '#2f5058', 2); c.r(x, 110, 65, 14, S_[4]); c.r(x, 110, 65, 1, S_[5]); c.r(x, 123, 65, 1, S_[2]); c.r(x, H - 16, 65, 16, S_[3])
    if op: [(c.r(x, 24, 12, H, '#5f7674'), c.r(x + (0 if x < 60 else 10), 24, 2, H, '#a9bcb4')) for x in (4, W - 16)]
    return c
def monitor():
    """환자 감시 장치. 화면(4,4,34x20)은 게임이 그린다"""
    c = D(44, 104); c.r(20, 30, 4, 62, OUT); c.r(21, 30, 2, 62, S_[4]); c.r(6, 92, 32, 4, OUT); c.r(7, 93, 30, 2, S_[3]); [c.r(x, 96, 5, 6, OUT) for x in (6, 33)]; [c.r(x + 1, 97, 3, 4, S_[3]) for x in (6, 33)]; c.box(0, 0, 44, 31, '#c9c6b0'); c.r(1, 1, 42, 1, '#efe9d2'); c.r(3, 3, 36, 22, OUT); c.r(4, 4, 34, 20, '#06120f'); c.r(5, 26, 3, 3, '#c4432f'); c.r(10, 26, 3, 3, '#8f8a70'); c.r(15, 26, 3, 3, '#8f8a70'); c.r(40, 6, 2, 12, '#8f8a70'); return c
def _mask():
    """찌그러진 용접면: 왼쪽 이마가 움푹 들어가고 유리창 위로 금이 가 있다"""
    p = dict(k='#120e18', a='#3c3f4a', b='#5b606c', c='#878d98', d='#24262f', g='#17302c', G='#2f6a5e', w='#c6ccd2', r='#6e4a34', s='#a8a49a')
    rows = ['......kkkkkkk.....', '....kkbbbbbbbkk...', '...kbbkkbcccccbk..', '..kaakdakbcccccbk.', '.krrkddakbbbcccbk.', '.krkadakbbbbbcbbk.', '.kakaakbbbbbbbbbk.', '.kabkkkkkkkkkkkbk.', '.kabkgggGgggGgkbk.', '.kabkggGgwgGggkbk.', '.kabkkkkkwkkkkkbk.', '.kaabbbbkwkbbbbbk.', '..kabbbbbkbbbbbk..', '..kaabbkbbbbbbbk..', '..kaabbbbbbkbbbk..', '...kaabbbbbbbbk...', '...kaaabbbbbbk....', '....kaaabbbbk.....', '.....kkaaakk......', '.......kkk........']
    c = D(18, 20); c.art(rows, 0, 0, p); return c
MASK = _mask()
def lowchair(mask=False):
    """침대 옆의 낮은 보조 의자, 옆모습. mask: 찌그러진 용접면이 등받이에 기대어 있다"""
    c = D(38, 50); P = ['#2c5a58', '#3f7a74', '#67a397']; c.r(4, 34, 4, 15, OUT); c.r(5, 34, 2, 14, S_[4]); c.r(28, 34, 4, 15, OUT); c.r(29, 34, 2, 14, S_[3]); c.r(8, 42, 20, 2, S_[2]); c.box(0, 0, 8, 34, P[1]); c.r(1, 1, 2, 32, P[2]); c.r(5, 1, 2, 32, P[0]); c.box(2, 33, 33, 7, P[1]); c.r(3, 34, 31, 2, P[2]); c.r(3, 38, 31, 1, P[0])
    if mask: c.put(MASK, 10, 14)
    return c
def hung():
    """침대 난간에 걸어 온 용접면"""
    c = D(len(MASK[0]) if isinstance(MASK, list) else 18, 20); c.put(MASK, 0, 0); return c
def seats():
    c = D(150, 62); P = ['#2c5a58', '#3f7a74', '#67a397']; c.r(6, 44, 138, 4, OUT); c.r(7, 45, 136, 2, S_[3])
    for i in range(4): x = 4 + i * 36; c.box(x, 0, 32, 28, P[1]); c.r(x + 1, 1, 30, 2, P[2]); c.r(x + 1, 24, 30, 3, P[0]); c.box(x - 1, 32, 34, 10, P[1]); c.r(x, 33, 32, 2, P[2]); c.r(x, 39, 32, 2, P[0])
    for x in (20, 126): c.r(x, 48, 5, 10, OUT); c.r(x + 1, 48, 3, 10, S_[3]); c.r(x - 5, 58, 15, 4, OUT); c.r(x - 4, 59, 13, 1, S_[4])
    return c
def desk():
    """접수대"""
    c = D(186, 86); c.box(0, 22, 186, 64, '#3a5a58'); c.r(1, 23, 184, 6, CM[2]); c.r(1, 23, 184, 1, CM[3]); c.r(1, 28, 184, 1, CM[0]); [c.r(x, 34, 1, 48, '#2b4745') for x in range(24, 186, 27)]; c.box(28, 40, 74, 22, '#1d4a4a'); c.tx('응급 접수', 65, 46, '#e6efdf'); c.r(1, 78, 184, 7, F_[1]); c.box(122, 0, 36, 23, S_[2]); c.r(124, 2, 32, 17, '#0c211d'); [c.r(127, 5 + i * 4, 20 - i * 5, 1, '#3fbf8a') for i in range(4)]; c.box(12, 13, 28, 9, '#e8e3c8'); c.r(15, 16, 18, 1, '#8f8a70'); c.r(15, 18, 13, 1, '#8f8a70'); c.r(54, 10, 5, 12, '#7a261d'); c.r(55, 6, 1, 5, '#e6c559'); c.r(57, 4, 1, 7, '#4fb58c'); return c
def curtain(op):
    W, H = (96, 150); c = D(W, H); P = ['#4e7c78', '#66988f', '#86b5a8', '#3b6361']; c.r(0, 0, W, 3, S_[4]); c.r(0, 3, W, 1, OUT); n = 24 if not op else 7
    for i in range(n): c.r(i * 4, 5, 4, H - 10 - (i % 3), P[[0, 1, 2, 1, 0, 3][i % 6]]); c.r(i * 4 + 1, 2, 1, 4, S_[5])
    return c
def cabinet():
    c = D(66, 108); c.box(0, 0, 66, 108, '#8ba39a'); c.r(1, 1, 64, 2, '#b9ccbf'); c.box(5, 8, 56, 44, '#17282d'); [c.r(6, y, 54, 2, S_[3]) for y in (22, 37)]; [c.r(x, y, w, h, k) for x, y, w, h, k in ((9, 14, 5, 8, '#c4be9e'), (16, 11, 6, 11, '#7a9c94'), (26, 15, 9, 7, '#e8e3c8'), (42, 12, 5, 10, '#a06a3a'), (50, 14, 7, 8, '#c4be9e'), (10, 28, 12, 9, '#e8e3c8'), (13, 31, 6, 2, '#c4432f'), (15, 29, 2, 6, '#c4432f'), (30, 29, 5, 8, '#7a9c94'), (38, 27, 6, 10, '#c4be9e'), (8, 44, 18, 7, '#5a6480'), (32, 43, 20, 8, '#d6cdc4'))]; [(c.box(5, y, 56, 22, '#7a9289'), c.r(28, y + 9, 10, 3, S_[1])) for y in (56, 80)]; return c
def clock_small(h=4, m=17, r=15):
    c = D(r * 2 + 2, r * 2 + 2); o = r + .5; c.ds(o, o, r, OUT); c.ds(o, o, r - 1, S_[3]); c.ds(o, o, r - 3, '#e8e3c8'); [c.r(round(o + np.sin(k * np.pi / 6) * (r - 5)), round(o - np.cos(k * np.pi / 6) * (r - 5)), 1, 1, '#22363c') for k in range(12)]
    a, b = (h % 12 + m / 60) * np.pi / 6, m * np.pi / 30; c.ln(o, o, o + np.sin(a) * r * .42, o - np.cos(a) * r * .42, '#17242a', 2); c.ln(o, o, o + np.sin(b) * r * .66, o - np.cos(b) * r * .66, '#17242a'); c.r(int(o), int(o), 2, 2, '#c4432f'); return c
def tray():
    c = D(58, 58); c.r(8, 18, 3, 34, S_[3]); c.r(47, 18, 3, 34, S_[2]); c.box(0, 12, 58, 7, S_[4]); c.r(1, 13, 56, 1, S_[5]); c.box(4, 40, 50, 5, S_[3]); [c.r(x, 52, 5, 5, S_[1]) for x in (7, 46)]; c.r(8, 9, 12, 2, S_[5]); c.r(24, 8, 14, 1, S_[5]); c.r(36, 7, 3, 3, S_[4]); c.r(44, 5, 7, 7, '#5fa08f'); c.r(10, 33, 14, 7, '#d6cdc4'); c.r(30, 35, 12, 5, '#5a6480'); return c
def scrub():
    """손 씻는 수술 준비대"""
    c = D(116, 96); c.box(6, 0, 104, 26, '#a9c0b2'); c.r(8, 2, 100, 10, '#d8e6d6'); [c.ln(14 + k * 34, 20, 26 + k * 34, 5, '#eef6e6', 2) for k in range(3)]; [(c.r(x, 28, 3, 12, S_[4]), c.r(x, 28, 10, 3, S_[4]), c.r(x + 8, 28, 3, 7, S_[3])) for x in (26, 74)]; c.box(0, 42, 116, 16, S_[4]); c.r(1, 43, 114, 2, S_[5]); c.r(8, 47, 100, 8, S_[2]); c.box(8, 58, 100, 38, '#5b766f'); c.r(56, 60, 2, 35, '#3f5a55'); return c
def oplamp():
    c = D(118, 30); c.r(12, 0, 3, 5, S_[2]); c.r(103, 0, 3, 5, S_[2]); c.box(0, 4, 118, 25, '#2a0f10'); c.r(1, 5, 116, 1, '#7a261d'); c.tx('수 술 중', 59, 9, '#ff8a6a', 'Galmuri9'); return c
def step():
    """벽에서 펼쳐지는 정비 사다리 발판"""
    c = D(72, 14); c.r(0, 0, 72, 9, OUT); c.r(1, 1, 70, 3, S_[4]); c.r(1, 1, 70, 1, S_[5]); c.r(1, 4, 70, 4, '#b98f2e'); [c.r(x, 4, 6, 4, OUT) for x in range(4, 70, 14)]; [c.ln(x, 9, x + 4, 13, S_[2], 2) for x in (6, 58)]; return c
def valve(k):
    """차단 밸브 손잡이. k = 돌아간 정도 0..3"""
    c = D(46, 46); c.r(18, 18, 10, 28, OUT); c.r(19, 18, 8, 28, S_[2]); c.r(19, 18, 2, 28, S_[4]); Y, X = np.mgrid[:46, :46]; d = np.hypot(X - 22.5, Y - 20.5)
    for lo, hi, col in ((14, 20, OUT), (15, 19, '#a8321f'), (17.4, 19, '#e2674a')): c.a[(d >= lo) & (d <= hi)] = (*rgb(col), 255)
    for i in range(4): t = np.radians(k * 24 + i * 90); [c.ln(22, 20, 22 + np.sin(t) * 16, 20 - np.cos(t) * 16, col, w) for col, w in ((OUT, 4), ('#c4432f', 2))]
    c.ds(22.5, 20.5, 5, OUT); c.ds(22.5, 20.5, 3.6, S_[4]); return c
def gauge():
    """압력계. 바늘은 게임이 그린다(중심 17,17)"""
    c = D(35, 48); c.r(14, 32, 7, 16, OUT); c.r(15, 32, 5, 16, '#93603a'); c.r(15, 32, 1, 16, '#cf9a5c'); c.ds(17, 17, 17, OUT); c.ds(17, 17, 15.6, '#b98f2e'); c.ds(17, 17, 13.4, '#efe9cf')
    for i in range(-5, 6): t = np.radians(i * 24); c.ln(17 + np.sin(t) * 10, 17 - np.cos(t) * 10, 17 + np.sin(t) * 12, 17 - np.cos(t) * 12, '#c4432f' if i > 2 else '#27b37f' if i > -2 else '#3a4a4e')
    return c
PIPE = ['#0b1215', '#2a3d40', '#48645f', '#7d9a8c', '#b9cdb8']
def pipe_v(h):
    """세로로 오르는 굵은 산소 배관"""
    c = D(34, h); c.r(6, 0, 22, h, PIPE[0]); c.r(7, 0, 20, h, PIPE[2]); c.r(9, 0, 3, h, PIPE[4]); c.r(12, 0, 3, h, PIPE[3]); c.r(21, 0, 6, h, PIPE[1])
    for y in (14, h - 26): c.box(1, y, 32, 12, PIPE[2]); c.r(2, y + 1, 30, 2, PIPE[4]); c.r(2, y + 8, 30, 3, PIPE[1]); [c.r(x, y + 4, 3, 3, PIPE[0]) for x in (5, 26)]
    return c
def pipe_h(w):
    c = D(w, 22); c.r(0, 0, w, 22, PIPE[0]); c.r(0, 1, w, 20, PIPE[2]); c.r(0, 3, w, 3, PIPE[4]); c.r(0, 6, w, 3, PIPE[3]); c.r(0, 15, w, 6, PIPE[1]); return c
def riser(k):
    """집중치료실 앞에서 위층으로 오르는 산소 배관. k = 0 금빛 관이 뚫고 지나가 끊어졌다, 1 용접했다. 이은 자리보다 위에 오래된 용접 자국이 있다"""
    h, m = 220, 136; c = pipe_v(h); J = [0, 3, 1, 5, 2, 4, 0, 3, 2, 5, 1]
    def bead(y, pal):
        """관을 한 바퀴 도는 자국. 오른쪽 끝이 작은 갈고리처럼 아래로 꺾인다"""
        c.r(5, y - 6, 24, 11, PIPE[0]); [(c.r(6 + i * 3, y - 4 + i % 2, 3, 6, pal[i % 3]), c.r(6 + i * 3, y - 4 + i % 2, 2, 1, pal[3])) for i in range(7)]; c.r(22, y + 3, 7, 7, PIPE[0]); c.r(26, y + 2, 3, 6, pal[1]); c.r(23, y + 6, 5, 3, pal[1]); c.r(23, y + 4, 2, 3, pal[2])
    bead(m - 42, ['#5a3826', '#7d5230', '#946238', '#b98350']); [c.r(x, y, 2, n, '#6b4428') for x, y, n in ((9, m - 37, 9), (15, m - 37, 5), (20, m - 37, 12))]                                              # 녹물이 흘러내린 오래된 자국
    if not k:
        c.a[m - 11:m + 11, 6:28] = 0; [c.r(6 + i, m - 11 - J[i // 2], 1, J[i // 2] + 3, PIPE[0]) for i in range(22)]; [c.r(6 + i, m + 9, 1, J[-1 - i // 2], PIPE[0]) for i in range(22)]
        for x, y, w, q in ((3, m - 15, 4, 7), (27, m - 14, 5, 6), (2, m + 9, 5, 6), (28, m + 8, 4, 7)): c.r(x, y, w, q, PIPE[0]); c.r(x + 1, y + 1, w - 2, q - 2, PIPE[3])                                # 바깥으로 벌어진 쇳조각
    else: bead(m, ['#6e6258', '#8f8478', '#a89c8c', '#d8cbb4'])
    return c
def breaker(k):
    """벽의 차단기 상자. k = 0 내려감(붉은 등), 1 올림(초록 등)"""
    c = D(52, 82); c.box(0, 0, 52, 82, S_[2]); c.r(1, 1, 50, 2, S_[5]); c.r(1, 1, 2, 80, S_[4]); c.r(48, 2, 3, 79, S_[1]); c.tx('차단기', 26, 6, '#e6d9a8'); o = c; c = D(52, 74); c.box(8, 14, 36, 48, '#131b20'); c.r(9, 15, 34, 1, '#2b3a42')
    c.r(23, 20, 6, 36, S_[0]); c.r(24, 21, 1, 34, S_[2]); [c.r(x, y, 6, 3, '#c39446') for x in (14, 32) for y in (22, 50)]; y = 20 if k else 44; c.r(25, min(y + 6, 38), 3, 14, S_[4]); c.box(16, y, 21, 11, '#c4432f'); c.r(17, y + 1, 19, 2, '#e8785a'); c.r(17, y + 8, 19, 2, '#8e2a1e')
    c.ds(12, 67, 3.4, OUT); c.ds(12, 67, 2.2, '#5fe0a0' if k else '#3a4a44'); c.ds(40, 67, 3.4, OUT); c.ds(40, 67, 2.2, '#4a2a26' if k else '#ff6a4a'); c.r(20, 66, 12, 2, S_[0]); o.put(c.a, 0, 7); return o
def oxypanel():
    """간호사실 벽의 산소 압력계. 바늘은 바닥에 붙어 있다"""
    c = D(50, 70); c.box(0, 0, 50, 70, '#33464c'); c.r(1, 1, 48, 2, '#6c868a'); c.r(1, 1, 2, 68, '#4a6066'); c.tx('산소', 25, 4, '#d8e6d6'); dial(c, 24.5, 36, 17, -1.9); c.ds(10, 61, 3.6, OUT); c.ds(10, 61, 2.4, '#ff6a4a'); c.r(18, 59, 24, 5, '#1b262b'); return c
def dial(c, x, y, r, a):
    """눈금판과 바늘. a = 바늘의 각도(라디안, 0 이 위쪽). 왼쪽 아래가 바닥"""
    c.ds(x, y, r, OUT); c.ds(x, y, r - 1.4, '#b98f2e'); c.ds(x, y, r - 1.4 - max(1.6, r * .06), '#efe9cf'); w = 3 if r > 30 else 1
    for i in range(-10, 11): t = i * .2; col = '#c4432f' if i < -4 else '#d9a13a' if i < -1 else '#27b37f'; q = .62 if i % 5 == 0 else .7; c.ln(x + np.sin(t) * r * q, y - np.cos(t) * r * q, x + np.sin(t) * r * .8, y - np.cos(t) * r * .8, col, w)
    c.ln(x - np.sin(a) * r * .16, y + np.cos(a) * r * .16, x + np.sin(a) * r * .64, y - np.cos(a) * r * .64, '#17242a', w + 1); c.ds(x, y, max(2, r * .1), '#c4432f')
def oxyshot(k):
    """산소 압력계의 확대 그림. k = 0..3 바늘이 바닥으로 떨어지고, 3 에서 붉은 등이 켜진다"""
    c = D(300, 196); c.box(0, 0, 300, 196, '#33464c'); c.r(1, 1, 298, 3, '#6c868a'); c.r(1, 1, 3, 194, '#4a6066'); c.r(295, 3, 4, 192, '#223036'); [(c.ds(x, y, 5, OUT), c.ds(x, y, 3.6, '#6c868a'), c.r(x - 2, y, 5, 1, '#223036')) for x in (14, 285) for y in (16, 181)]
    c.tx('병동 산소 압력', 150, 14, '#e8f0e2', 'Galmuri9'); dial(c, 104, 114, 70, [-.55, -1.05, -1.55, -1.96][k]); c.tx('0', 60, 146, '#5a4a3a'); c.box(196, 54, 84, 40, '#1b262b'); c.ds(214, 74, 11, OUT); c.ds(214, 74, 9, '#ff5a3a' if k == 3 else '#4a2a26'); k == 3 and c.ds(211, 71, 3, '#ffd0b0'); c.tx('낮음', 252, 68, '#ff8a6a' if k == 3 else '#6a7a78', 'Galmuri9')
    c.box(196, 108, 84, 52, '#d6cba8'); c.tx('공급 배관', 238, 116, '#2b2a35'); c.r(204, 132, 68, 1, '#8f8468'); c.tx('지하 설비층', 238, 139, '#a8321f'); return c
def boiler():
    c = D(150, 168); P = PIPE; c.box(6, 20, 138, 148, P[2]); c.r(7, 21, 136, 3, P[4]); c.r(7, 21, 5, 146, P[3]); c.r(128, 21, 15, 146, P[1]); [(c.r(6, y, 138, 6, P[1]), c.r(6, y, 138, 1, P[3])) for y in (48, 120)]; c.box(44, 66, 58, 44, P[1]); c.r(45, 67, 56, 1, P[3]); [c.r(50, y, 46, 3, OUT) for y in (76, 84, 92, 100)]; c.r(50, 100, 46, 2, '#a8502a'); c.r(56, 92, 30, 1, '#c8641e'); c.r(60, 0, 22, 22, P[0]); c.r(61, 0, 20, 20, P[2]); c.r(63, 0, 4, 20, P[4]); c.r(14, 56, 20, 8, '#d8a23c'); c.r(14, 56, 20, 1, '#f7d264'); return c
def crates():
    c = D(96, 60); c.box(0, 22, 50, 38, '#4a5a58'); c.r(1, 23, 48, 2, '#7d9a8c'); c.r(1, 38, 48, 2, '#2a3d40'); c.box(46, 30, 50, 30, '#5a4a38'); c.r(47, 31, 48, 2, '#8a7050'); c.box(8, 0, 34, 24, '#5a4a38'); c.r(9, 1, 32, 2, '#8a7050'); c.r(14, 10, 20, 8, '#c4be9e'); c.r(18, 13, 12, 1, '#5a5748'); return c
def old_vent():
    """집중치료실의 낡은 인공호흡기"""
    c = D(56, 96); c.box(4, 6, 48, 74, '#5c6a5e'); c.r(5, 7, 46, 2, '#8a988a'); c.box(9, 13, 38, 22, '#0b1613'); c.r(12, 25, 32, 1, '#1f4a3c'); [c.ds(x, 44, 4.4, '#28313b') for x in (15, 28, 41)]; [c.r(x, 41, 1, 3, '#cfdcd8') for x in (15, 28, 41)]; c.box(12, 54, 32, 20, '#3a453f'); [c.r(14, y, 28, 1, '#5c6a5e') for y in (58, 62, 66, 70)]; c.r(6, 80, 44, 8, OUT); [c.r(x, 88, 8, 7, S_[1]) for x in (6, 42)]; c.ln(52, 24, 55, 60, '#3a453f', 2); return c
def big_clock():
    """집중치료실의 벽시계. 4시 17분"""
    return clock_small(4, 17, 29)
def lamps_panel():
    """병동 표시등 넷. 등은 게임이 켠다(가운데 x = 20, 58, 96, 134, y = 18)"""
    c = D(154, 44); c.box(0, 0, 154, 44, '#26343a'); c.r(1, 1, 152, 1, '#4a6166')
    for i in range(4): x = 20 + i * 38; c.ds(x, 17, 11, OUT); c.ds(x, 17, 9.6, S_[2]); c.ds(x, 17, 8, '#0c1614'); c.tx(f'{i + 3}병동', x, 31, '#b9c9bd', 'Galmuri7')
    return c
def poster(k):
    c = D(52, 72); c.box(0, 0, 52, 72, ['#d6d2b4', '#b9ccc0'][k]); c.r(1, 1, 50, 15, ['#2f6a5e', '#8e1f1a'][k]); c.tx(['손 씻기', '정숙'][k], 26, 2, '#f2f6ea')
    if k == 0: [c.ds(x, 34, 8, '#e0b494') for x in (18, 32)]; [c.r(x, 22 + i % 2, 3, 12, '#e0b494') for i, x in enumerate((12, 16, 20, 28, 32, 36))]; [c.ds(x, y, 3, '#eef6ee') for x, y in ((12, 44), (25, 47), (39, 42))]; [c.r(8, y, 36, 1, '#8f8a70') for y in (56, 60, 64)]
    else: c.ds(26, 38, 15, '#8e1f1a'); c.ds(26, 38, 12, '#e8e3c8'); c.r(24, 28, 4, 14, '#22363c'); c.r(24, 45, 4, 4, '#22363c'); [c.r(10, y, 32, 1, '#5b766f') for y in (60, 64)]
    return c
def exam():
    """천장에서 내려온 진찰등"""
    c = D(80, 50); c.r(38, 0, 4, 20, OUT); c.r(39, 0, 2, 20, S_[4]); c.r(8, 20, 64, 4, OUT); c.r(4, 24, 72, 16, OUT); c.r(5, 25, 70, 6, S_[4]); c.r(8, 21, 64, 4, S_[3]); c.r(5, 31, 70, 6, S_[2]); [c.r(x, 36, 14, 4, '#fff8dc') for x in (11, 33, 55)]; return c
def vent():
    c = D(64, 26); c.box(0, 0, 64, 26, S_[2]); c.r(1, 1, 62, 1, S_[4]); [(c.r(5, y, 54, 2, OUT), c.r(5, y + 2, 54, 1, S_[3])) for y in (5, 10, 15, 20)]; return c
def helmet():
    """동료의 노란 안전모와 머리등"""
    c = D(24, 17); c.art(['.......kkkkkkkk.........', '.....kkyYYWWYykkk.......', '....kyYYWYYYyyyykk......', '...kyYYWYYYYyyyyyyk.....', '..kyYYYYYYYyyyykkkk.....', '..kyYYYYYYyyyyykLLLk....', '.kyyYYYyyyyyyyokLWWk....', '.kyyyyyyyyyyyyokLLLk....', '.kooyyyyyyyyooookkkk....', '.kkkkkooooookkkkkkkkkk..', 'koooooooooooooooooooook.', '.kkkkkkkkkkkkkkkkkkkkk..'], 0, 3, dict(k='#181020', y='#e8ae34', Y='#fad05c', W='#fff6ce', o='#b0702a', L='#969ea4')); return c
def elevator(op, floor='B2'):
    """환자용 승강기"""
    W, H = 132, 172; c = D(W, H); c.r(0, 0, W, H, OUT); c.r(1, 1, W - 2, 24, S_[2]); c.r(1, 1, W - 2, 2, S_[4]); c.box(44, 6, 44, 14, '#0c0f0c'); c.tx(floor, 66, 8, '#ffb84a'); c.r(5, 26, W - 10, H, '#0a1013' if not op else '#7a7458')
    if op: c.r(5, 26, W - 10, 8, '#efe6bc'); c.r(5, 90, W - 10, 3, '#a89c70'); c.r(5, H - 12, W - 10, 12, '#4a4838'); [c.r(x, 34, 1, H - 46, '#68624a') for x in (36, 66, 96)]
    for x, w in ((5, 61), (66, 61)) if not op else ((5, 13), (W - 18, 13)): c.r(x, 26, w, H, S_[3]); c.r(x, 26, 2, H, S_[5]); c.r(x + w - 2, 26, 2, H, S_[1]); w > 20 and (c.r(x + 8, 40, w - 16, 1, S_[2]), c.r(x + 8, 130, w - 16, 1, S_[2]))
    return c
def weldshot(k):
    """산소 배관의 확대 그림. 위: 녹슨 오래된 용접 자국, 아래: 방금 남긴 용접 자국. 두 자국은 같은 갈고리 모양으로 끝난다.
    k = 0 아직 달아오른 새 자국만 보인다, 1 식으면서 위쪽의 오래된 자국이 드러난다, 2~4 검지가 오래된 자국을 따라간다, 5 똑같이 꺾인 두 끝"""
    W, H = 380, 220; c = D(W, H); c.r(0, 0, W, H, '#0b1418'); Y, X = np.mgrid[:H, :W]; [c.r(x, 0, 1, H, '#142026') for x in (6, 374)]; old = ['#1a1412', '#33241c', '#4c3426', '#6e4a30', '#8f6238', '#b98350']; new = ['#141c20', '#27343a', '#3e5055', '#5f757a', '#8ea3a4', '#d8e2d8']; hot = ['#3a1810', '#7a2a14', '#c4501e', '#f08a32', '#ffc45a', '#fff3b8']
    for x, w, q in ((12, 356, '#0b1215'), (14, 352, '#22343a'), (24, 330, '#2c4247'), (44, 280, '#3b5557'), (58, 226, '#48645f'), (66, 66, '#5d7a72'), (74, 40, '#7d9a8c'), (82, 14, '#a3b9a6')): c.r(x, 0, w, H, q)                # 둥근 관의 색면
    r = np.random.default_rng(2); [c.r(int(a), int(b), int(w), 1, q) for a, b, w, q in zip(r.integers(26, 320, 44), r.integers(4, 216, 44), r.integers(5, 26, 44), ['#2c4247', '#3b5557'] * 22)]
    for y0, n in ((58, 23),):                                                                                               # 오래된 자국 둘레의 녹
        d = np.abs(Y - y0 - 3 + np.sin(X * .11) * 1.6 + np.sin(X * .31 + 1) * 1.4); on = (X > 14) & (X < 366)
        for t, f in ((n, .22), (n - 7, .45)): m = on & (d < t); c.a[m, :3] = (c.a[m, :3] * (1 - f) + np.array(rgb('#6b4428')) * f).astype(np.uint8)
        [c.r(int(x), y0 + 6, 3, int(h), '#5a3a26') for x, h in zip((52, 96, 131, 188, 239, 283, 307), (40, 24, 52, 30, 46, 22, 34))]
    def bead(y0, pal, rust):
        """왼쪽에서 오른쪽으로 이어진 비늘 무늬 용접 자국. 끝에서 아래로 짧게 꺾여 되돌아온다"""
        pts = [(22 + i * 7, y0 + [0, 1, 0, -1][i % 4]) for i in range(41)] + [(308, y0 + 3), (313, y0 + 9), (314, y0 + 16), (310, y0 + 22), (303, y0 + 25), (296, y0 + 24)]
        for x, y in pts: c.ds(x, y + 1, 9.5, pal[0])
        for i, (x, y) in enumerate(pts): c.ds(x, y, 8, pal[2]); c.ds(x - .5, y - 1, 6.4, pal[3 + (i % 3 == 0)]); c.ds(x + 2.6, y + 1, 5.4, pal[2 + (i % 2)]); c.r(x - 3, y - 6, 4, 2, pal[5])
        if rust: r = np.random.default_rng(4); [c.r(int(a), int(y0 + b), 2, 2, pal[1 + int(v * 2)]) for a, b, v in zip(r.integers(20, 312, 60), r.integers(-8, 9, 60), r.random(60))]
    bead(56, old, True); bead(156, hot if k == 0 else new, False)
    if k == 0:                                                                                                              # 달아오른 자국의 불빛만 닿는다
        d = np.hypot(np.maximum(0, np.abs(X - 165) - 145), np.maximum(0, np.abs(Y - 162) - 14)); own = d < 1
        for lo, hi, f in ((1, 14, (1.3, 1., .74)), (14, 32, (1.04, .76, .58)), (32, 52, (.7, .52, .46)), (52, 76, (.4, .34, .34)), (76, 999, (.2, .2, .24))): m = (d >= lo) & (d < hi) & ~own; c.a[m, :3] = np.clip(c.a[m, :3] * np.array(f), 0, 255).astype(np.uint8)
        q = own & (np.abs(c.a[..., 0].astype(int) - c.a[..., 2]) < 30); c.a[q, :3] = np.clip(c.a[q, :3] * np.array([1.5, 1.05, .7]), 0, 255).astype(np.uint8)
    else:                                                                                                                   # 용접면의 불빛. 5 에서는 꺾인 두 끝으로 좁아진다
        d = np.hypot((X - 220) / 1.5, Y - 100) if k < 5 else np.hypot((X - 296) / .8, (Y - 116) / 1.25)
        for t in ((128, 160, 190) if k < 5 else (76, 100, 130)): m = d > t; c.a[m, :3] = (c.a[m, :3] * .6).astype(np.uint8)
        m = d < (90 if k < 5 else 62); c.a[m, :3] = np.clip(c.a[m, :3] * np.array([1.16, 1.1, .98]), 0, 255).astype(np.uint8)
    if 2 <= k <= 4: thumb(c, [120, 214, 300][k - 2], 58)
    c.fr(0, 0, W, H, OUT); c.fr(1, 1, W - 2, H - 2, S_[2]); return c
def thumb(c, x, y):
    """가죽 장갑을 낀 손. 오른쪽 아래에서 뻗어 와 검지 끝으로 자국을 짚는다"""
    from hands import Scene, Hand; from story import GLV, SLV, POINT, TH_IN
    S = Scene(380, 220); gl, sl = S.material(GLV), S.material(SLV); k = 8.4; fwd = np.array([-.62, -.78, .06]); fwd /= np.linalg.norm(fwd); tip = np.array([x, y - 7, 20.])
    h = Hand(S, tip - fwd * 18.5 * k + np.array([-6, -2, 0]), fwd, (-.3, -.24, .92), k, bend=((10, 14, 8), *POINT[1:]), fan=(2, 0, -2, -4), thumb=TH_IN, mat=gl, glove=.16, fore=((.66, .75, 0), 18, 2.8, gl)); h.creases(GLV[1], .3); h.band(3.4, 18, .55, sl, 1.08); h.band(1.6, 3.5, .34, gl, 1.06); a = S.bake(OUT); m = a[..., 3] > 0; c.a[m] = a[m]
def bossbar():
    """아스클레피오스의 체력 막대 틀: 가운데 붉은 머리와 두 손의 빛, 양 끝은 막대를 문 금빛 뱀 머리. 2 는 두 번째 줄이 시작된 뒤"""
    import asclepius as A, instruments as I; o = {}
    for k in ('', '2'):
        a = A.spent(A.BARE) if k else A.BARE; f = D(104, 42); src = a[0:36, 34:74].copy(); src[33:, :] = 0; src[27:33][np.abs(np.arange(40)[None].repeat(6, 0) - 19) > np.array([19, 18, 16, 14, 11, 8])[:, None]] = 0; f.put(src, 32, 4)
        if k: [f.r(32 + x, 4 + y, w, h, '#fff3b8') for x, y, w, h in ((15, 13, 3, 2), (21, 13, 3, 2))]
        f.outline('#12151d'); o['bossFaceA' + k] = f
        j = D(34, 32); j.art([r[::-1] for r in (I.BIGO if k else I.BIG)], 4, 8 if k else 10, {q: '#%02x%02x%02x' % v for q, v in I.GP.items()}); j.outline('#12151d'); o['bossJawA' + k] = j
    return o
def items():
    o = dict(erDoor0=autodoor(0), erDoor1=autodoor(1), recep=desk(), hseats=seats(), curtain0=curtain(0), curtain1=curtain(1), monitor=monitor(), stool=lowchair(), stoolMask=lowchair(True), maskHang=hung(), cabinet=cabinet(), clockW=clock_small(3, 52), exam=exam(), helmetP=helmet(), posterH0=poster(0), posterH1=poster(1), vent=vent(),
             signWard=dir_sign('야간 병동'), signOp=dir_sign('수술 준비실'), signPlant=dir_sign('설비층 B2'), signIcu=dir_sign('집중치료실'), signTreat=sign('처치실', '#1d4a4a'), oplamp=oplamp(), swing0=swing(0, '야간 병동'), swing1=swing(1, '야간 병동'), swingO0=swing(0, '수술 준비실'), swingO1=swing(1, '수술 준비실'), swingP0=swing(0, '설비층'), swingP1=swing(1, '설비층'), swingI0=swing(0, '집중치료실'), swingI1=swing(1, '집중치료실'),
             scrub=scrub(), tray=tray(), step=step(), valve0=valve(0), valve1=valve(1), valve2=valve(2), valve3=valve(3), gauge=gauge(), riser0=riser(0), riser1=riser(1), breaker0=breaker(0), breaker1=breaker(1), oxyP=oxypanel(), **{f'oxy{k}': oxyshot(k) for k in range(4)}, boiler=boiler(), crates=crates(), oldvent=old_vent(), bigclock=big_clock(), wardlamps=lamps_panel(), elev0=elevator(0), elev1=elevator(1))
    for i, n in enumerate(('301', '302', '303', '305', '306')): o[f'bay{n}'] = bay(True, n, i); o[f'bayD{n}'] = bay(False, n, i)
    for n in ('307', '308'): o['doorW' + n] = warddoor(n)
    for k in range(6): o[f'weld{k}'] = weldshot(k)
    o.update(bossbar()); return o
