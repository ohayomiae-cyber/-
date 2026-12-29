"""데메테르. 원본 도트(src/demeter/ref*.png)를 tidy.py 로 정리한 그림(clean*.png, *_c.png)을 쓴다. 얼굴·관·손·낫의 도트는 원본 그대로이고, 옷과 머리카락과 볏짚은 결을 따라 잔점만 걷어 냈다. 얼굴·머리카락·몸통·옷자락·손·낫은 원본의 도트를 옮겨 찍기만 하고, 움직이는 팔만 원본의 색으로 새로 그린다.
몸을 숙이거나 낮출 때는 줄을 통째로 옆으로 옮기거나 덜어 낸다. 그래서 선이 번지거나 끊기지 않는다. 얼굴이 있는 줄은 언제나 한 덩어리로만 움직인다.
2페이즈의 공격 스물네 장은 받은 그림 그대로다."""
import os
from functools import lru_cache
import numpy as np
from PIL import Image
from straw import band, claw, ear, wisp, wound
from apollo import Part, Sheet, V, D, col, cut, fill, grow, grow8, hx, inside, limb, rim, solid, yx
HERE = os.path.dirname(os.path.abspath(__file__))
def load(n): return np.array(Image.open(f'{HERE}/src/demeter/{n}.png').convert('RGBA'))
INK = '271e2c'; OUT = '170f1a'; HAIR = ('533129', '67372f', '714032', '8b5039', 'a06543', 'b57e3e', 'bd7046', '9d4d39', '79512f', '986733', '5d402d'); WHITE = ('fef0c9', 'ecd8b6', 'd2bea2', 'bba58c', '977c65', '796253', 'f5d2a8', 'ffefcc', '77606a')
FOOT = (48, 145); WAIST = 56; NECK = 30                                           # WAIST 위로는 숙이는 만큼 줄이 밀리고, NECK 위(얼굴)는 한 덩어리다
poly = lambda x, y, *p: inside(x, y, p)

@lru_cache(None)
def one():
    a = load('ref1'); b = load('clean1'); y, x = yx(a); on = b[..., 3] > 0; edge = on & (a[..., 3] == 0); R = {'whole': b}          # 자리는 원본(a)의 색으로 가르고, 찍는 도트는 정리한 그림(b)에서 가져온다. edge = 원본 바깥에 두른 외곽선
    # 낫을 쥔 먼 팔
    sick = on & ((x > 69.9) | edge & (x > 66) & (y > 63)) & (y > 41) & (y < 71); far = on & (x > 60.9) & (y > 53) & (y < 64) & (x < 72) & ~poly(x, y, (60, 50), (61.5, 54), (62, 57), (61.9, 60), (65, 64), (60, 66)); R['sickle'] = Part(cut(b, sick & ~edge), (74.5, 61), 1); R['sick'] = cut(b, sick)
    # 가까운 팔: 어깨 · 흰 천 · 팔 보호대 · 손
    arm = on & (poly(x, y, (33, 33), (35, 30.9), (39, 30.9), (40, 34), (40, 45), (39.1, 48), (38, 55), (36.1, 61), (35, 62), (33.1, 74), (33.1, 88), (31, 89), (26, 84), (26, 78), (27, 74), (28, 66), (29.9, 60), (27, 58), (28, 53), (30, 47), (33, 42))) & ~(col(a, INK) & (x > 36)); R['arm'] = cut(b, arm)
    R['hand'] = Part(cut(b, arm & (y > 74) & (y < 89)), (30, 74.5))
    # 머리와 머리카락
    brown = col(a, *HAIR, '3b2a34', INK); hair = on & ~arm & ((y < 25.9) | (poly(x, y, (30, 20), (45, 20), (41, 30.5), (38, 30.5), (35, 31), (33, 34), (33, 41), (30, 46), (27.5, 53), (27, 58), (24, 62), (22, 70), (18, 82), (18, 98), (0, 98), (0, 50), (20, 30)) & brown) | (x < 18) & (y < 98) & brown | edge & (y < 30)); R['hair'] = cut(b, hair)
    body = on & ~arm & ~hair & ~sick & ~far; e = cut(a, body); b = cut(b, body); s = np.zeros_like(a)
    # 팔과 머리카락에 가려 있던 등과 망토. 원본의 그늘색과 주름을 잇는다
    m = poly(x, y, (40, 30), (34, 32), (29, 40), (25, 50), (22, 60), (18.5, 72), (17, 86), (14, 100), (26, 100), (34, 90), (40, 70), (42, 50)); s[m] = (*hx('3b2a34'), 255); s[poly(x, y, (40, 34), (35, 46), (31, 62), (27, 80), (27, 92), (36, 92), (39, 74), (41, 52))] = (*hx(INK), 255)
    s[poly(x, y, (27, 54), (22.6, 72), (18.6, 90), (17, 98), (18.6, 98), (21, 90), (25, 74), (29, 56))] = (*hx('30433f'), 255); s[poly(x, y, (31, 64), (26.6, 82), (24, 99), (26, 99), (29.5, 84), (33.4, 66))] = (*hx('373036'), 255); q = (b[..., 3] > 0) & ~((x < 35) & (y < 78) & (y > 26) & col(e, *HAIR)); q = solid(cut(b, q), 30)[..., 3] > 0; s[q] = b[q]; R['body'] = s
    # 이마부터 턱까지: 어느 장면에서도 줄이 밀리지 않는 자리인지 확인할 때 쓴다
    R['face'] = cut(a, on & (y > 10) & (y < 27) & (x > 42) & (x < 58)); return R

def split(y): return np.interp(y, [58, 110, 117, 126, 131, 145], [53.5, 51.5, 48, 47, 44.5, 44.5])
def rowmap(drop, squash):
    """원본의 줄 → 옮겨진 줄. drop: 치마에서 덜어 낼 줄 수, squash: 허리 위에서 덜어 낼 줄 수. 덜어 낸 줄은 None"""
    gone = set()
    if drop: gone |= {int(v) for v in np.linspace(60, 60 + max(38, min(52, drop * 1.35)), int(drop), endpoint=False)}
    i = 0
    while drop and len([g for g in gone if g > 57]) < drop: gone.add(60 + i); i += 1
    if squash: gone |= {int(v) for v in np.linspace(33, 50, int(squash), endpoint=False)}
    at = {}; Y = 144
    for y in range(144, -1, -1):
        if y in gone: at[y] = None; continue
        at[y] = Y; Y -= 1
    return at
class Pose:
    """몸통의 자세 하나. lean: 앞으로 숙인 기울기(한 줄에 몇 칸), drop, squash: rowmap 참고, front, back: 앞발과 뒷발을 옮긴 칸, hem: 망토 끝이 날린 칸, wind: 머리카락 끝이 날린 칸, dx: 몸 전체"""
    def __init__(p, lean=0, drop=0, squash=0, front=0, back=0, hem=0, wind=0, dx=0, dy=0): p.__dict__.update(locals()); p.at = rowmap(drop, squash)
    def top(p, y): return int(round(p.lean * (WAIST - max(y, NECK)))) if y < WAIST else 0
    def pt(p, x, y):
        """원본의 자리가 옮겨 간 곳"""
        Y = p.at[int(y)]; k = int(y)
        while Y is None: k += 1; Y = p.at[k]
        return V(x + p.top(k) + p.dx, Y + (y - int(y)) + p.dy)
    def rows(p, s, a, src, sh):
        """sh(y) = 그 줄을 옆으로 옮길 칸 수(줄 전체) 또는 칸마다의 배열"""
        for y in range(src.shape[0]):
            Y = p.at[y]
            if Y is None: continue
            X = np.nonzero(src[y, :, 3])[0]
            if not len(X): continue
            k = sh(y, X); T = X + k + p.dx + s.X; Y += p.dy + s.Y; ok = (T >= 0) & (T < a.shape[1])
            if 0 <= Y < a.shape[0]: a[Y, T[ok]] = src[y, X[ok]]
    def body(p, s):
        a = s.new(); src = one()['body']; ease = lambda y, y0, y1: np.clip((y - y0) / (y1 - y0), 0, 1)
        def sh(y, X):
            if y < WAIST + 2: return np.full(len(X), p.top(y))
            f = int(round(p.front * ease(y, 58, 122))); b = int(round(p.back * ease(y, 58, 122))); h = int(round(p.hem * ease(y, 84, 138))); cx = np.interp(y, [84, 104, 116, 145], [30, 28, 24, 17.5]); return np.where(X + .5 >= split(y), f, b + np.where(X + .5 < cx, h, 0))
        # 벌어진 옷자락 사이에는 안감의 주름이 보인다
        for y in range(58, 143):
            Y = p.at[y]
            if Y is None: continue
            X = np.nonzero(src[y, :, 3])[0]; b = X + .5 < split(y); k = sh(y, X)
            if p.hem < 0 and y > 84:                                         # 망토가 뒤로 날려 벌어진 틈
                T = X + k; miss = np.setdiff1d(np.arange(T.min(), int((X + k)[b].max())), T); miss = miss[miss > 4]
                if y < 141 and len(miss): a[Y + p.dy + s.Y, miss + p.dx + s.X] = (*hx(INK), 255)
            if not b.any() or b.all(): continue
            l, r = int((X + k)[b].max()) + 1, int((X + k)[~b].min()); w = r - l
            r = max(r, l)
            for t in range(l, r):
                u = (t - l + .5) / w; v = w * u; c = INK if w < 5 or y > 139 else 'x3b343e'[1:] if abs(u - .30 - (y - 100) * .0012) < 1.2 / w else '30433f' if .46 < u < .46 + min(.2, (y - 66) * .004) else '253036' if u > .7 and u < .84 else INK; a[Y + p.dy + s.Y, t + p.dx + s.X] = (*hx(c), 255)
        p.rows(s, a, src, sh)
        if p.drop > 38:                                                          # 깊이 앉으면 망토의 어깨선이 둥글게 흘러내린다
            top = p.at[57] + p.dy; x, y = s.gx, s.gy; q = (x < 40) & (y > top) & (x < p.dx + p.back + 26 - 27 * np.sqrt(np.clip((y - top) / 34, 0, 1))); e = (a[..., 3] > 0) & ~q & grow(q); a[q] = 0; a[e] = (*hx(INK), 255)
        w = col(a, 'ecd8b6', 'bba58c', '977c65', 'edbd70', 'ce954c'); a[w & (solid(cut(a, w), 6)[..., 3] == 0)] = (*hx(INK), 255)                    # 옷자락이 겹치며 남은 외톨이 흰 점
        s.over(a)
    def hair(p, s): a = s.new(); p.rows(s, a, one()['hair'], lambda y, X: np.full(len(X), p.top(min(y, 40)) if y >= WAIST else p.top(y)) + np.where((X < 31) & (y > 40), int(round(p.wind * np.clip((y - 40) / 45, 0, 1.2))), 0)); s.over(a)
    def rest(p, s): a = s.new(); p.rows(s, a, one()['arm'], lambda y, X: np.full(len(X), p.top(y))); s.over(a)

SKIN = ('edbd70', 'd79965', 'bd8055', 'a06543'); CUFF = ('8b5039', '67372f', '533129')
def bare_arm(s, S, E, W, dg, near=True, band=True):
    """맨팔: 어깨 S → 팔꿈치 E → 손목 W. 아래팔은 가죽 보호대, 가까운 팔에는 흰 천이 감겨 있다. 손은 원본 도트"""
    c = SKIN if near else SKIN[1:] + ('8b5039',); a = s.new(); w = (4.2, 3.7, 3.1) if near else (3.6, 3.2, 2.9)
    limb(s, a, [tuple(S), tuple(E), tuple(W)], w, c[2], [(0, c[1], (0, 1), (1, 1), (1, -.45), (0, -.45)), (0, c[0], (0, .75), (.95, .75), (.95, .05), (0, .05)), (1, CUFF[1], (0, 1), (1, 1), (1, -1), (0, -1)), (1, CUFF[0], (.05, .8), (1, .8), (1, .1), (.05, .1)), (1, CUFF[2], (0, -.4), (1, -.4), (1, -1), (0, -1)), (1, CUFF[2], (0, 1), (.14, 1), (.14, -1), (0, -1)), (1, CUFF[2], (.42, 1), (.52, 1), (.52, -1), (.42, -1))], cap=near)
    if near and band:                                                            # 위팔에 비스듬히 감긴 천
        S_, E_ = V(*S), V(*E); d = E_ - S_; L = np.hypot(*d); d /= L; n = V(d[1], -d[0]); q = lambda u, v: tuple(S_ + d * L * u + n * v); s.poly(a, 'bba58c', q(.34, 5), q(.34, -5), q(1.02, -5), q(.86, 5)); s.poly(a, 'ecd8b6', q(.38, 5), q(.38, -3.2), q(.96, -3.4), q(.8, 5)); s.poly(a, 'fef0c9', q(.44, 4), q(.44, .4), q(.72, .2), q(.66, 4)); s.line(a, '977c65', q(.62, 5), q(.74, -4)); s.line(a, '977c65', q(.46, 4), q(.54, -4))
    s.over(rim(a, OUT))
def sickle(s, W, dg): s.over(rim(s.turn(one()['sickle'], tuple(W), dg), OUT))
def palm(s, W, dg): s.over(rim(s.turn(one()['hand'], tuple(W), dg), OUT))
def reach(S, H, l1, l2, up=1):
    """어깨 S 에서 손 H 까지 굽힌 팔의 팔꿈치. up: 팔꿈치가 꺾이는 쪽"""
    S, H = V(*S), V(*H); d = H - S; L = min(np.hypot(*d), l1 + l2 - .5); d /= np.hypot(*d) + 1e-6; k = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = np.sqrt(max(0, l1 * l1 - k * k)); return S + d * k + V(-d[1], d[0]) * h * up, S + d * L
def figure(s, body, far, near=None, front=False):
    """front: 낫을 쥔 팔이 옷자락 앞을 지난다(아래팔과 낫만 몸보다 나중에 찍는다). far = (손의 자리, 낫의 각도, 팔꿈치 쪽), near = None(원본 그대로 늘어뜨린 팔) 또는 (손목의 자리, 손의 각도, 팔꿈치 쪽). 자리는 발 기준이 아니라 원본의 눈금"""
    p = body if isinstance(body, Pose) else Pose(**body); SF = p.pt(56, 37); SN = p.pt(36.5, 35); P = {}
    H, dg, up = far; E, W = reach(SF, H, 20, 20, up); bare_arm(s, SF, E, W, 0, near=False); sickle(s, W, dg); P['sick'] = tuple(V(*W) + V(np.cos(np.radians(dg - 28)), -np.sin(np.radians(dg - 28))) * 17)
    p.body(s); p.hair(s)
    if front: bare_arm(s, E, E + (W - E) * .02, W, 0, near=False); sickle(s, W, dg)
    if near is None: p.rest(s)
    else: H, dg, up = near[:3]; E, W = reach(SN, H, 21, 20, up); bare_arm(s, SN, E, W, dg); palm(s, W, dg); P['hand'] = tuple(W)
    return P
def orig(s, breath=0, wind=0, hem=0):
    """원본 그대로 선 모습. breath: 숨을 쉬며 낮아진 줄 수"""
    p = Pose(drop=breath, wind=wind, hem=hem); s.stamp(s.a, np.zeros_like(one()['whole']) if 0 else fararm(), 0, breath); p.body(s); p.hair(s); p.rest(s); return {'sick': (90, 52 + breath)}
@lru_cache(None)
def fararm(): a = one()['whole'].copy(); y, x = yx(a); m = (a[..., 3] > 0) & (x > 58) & (y > 41) & (y < 71) & ((x > 60.9) & (y > 53) & (y < 64) | (x > 69.9) | (x > 66) & (y > 63)); return cut(a, m)

def do_idle(s, i=0): return orig(s, [0, 0, 1, 1, 1, 0][i], [0, -1, -1, 0, 1, 1][i], [0, 0, -1, -1, 0, 0][i])
def do_step(s, i=0):
    """발을 끄는 걸음: 앞발을 들고 → 넓게 딛고 → 무게를 옮기고 → 뒷발이 따라붙는다. 게임에서는 디딘 발이 미끄러지지 않게 몸을 옮긴다"""
    f, b, d, l = [(5, 0, 1, .02), (13, 0, 4, .08), (13, 5, 3, .08), (6, 0, 1, .03)][i]; return figure(s, dict(front=f, back=b, drop=d, lean=l, wind=-[1, 3, 4, 2][i], hem=-[0, 1, 3, 2][i]), ((75, 62 + d), -2 * i, 1))
def do_reap(s, i=0):
    """밑동 베기: 0 허리를 낮추며 낫을 내민다 · 1 낫끝을 바닥에 댄다 · 2, 3 발밑까지 뒤로 긁어 온다 · 4, 5 발목 높이로 크게 벤다 · 6 끝까지 휘둘러 멈춘 자세 · 7 일어선다"""
    B = [dict(lean=.12, drop=10, squash=1, front=6, back=-3), dict(lean=.36, drop=27, squash=4, front=8, back=-7, wind=2), dict(lean=.2, drop=28, squash=3, front=7, back=-10, wind=3, hem=2), dict(lean=.06, drop=30, squash=2, front=6, back=-13, wind=5, hem=3), dict(lean=.5, drop=33, squash=5, front=16, back=-9, wind=-5, hem=-4), dict(lean=.58, drop=35, squash=6, front=21, back=-8, wind=-8, hem=-7), dict(lean=.52, drop=33, squash=5, front=20, back=-7, wind=-4, hem=-4), dict(lean=.2, drop=14, squash=2, front=10, back=-2, wind=1)][i]
    F = [((84, 92), -44, 1), ((93, 114), -62, 1), ((76, 119), -78, 1), ((56, 121), -96, 1), ((96, 123), -34, 1), ((108, 120), -6, 1), ((108, 106), 34, 1), ((86, 88), 4, 1)][i]; N = [None, ((40, 100), -78, 1), ((34, 98), -88, 1), ((60, 104), -40, 1), ((16, 88), -160, -1), ((8, 76), 176, -1), ((14, 84), -170, -1), None][i]
    return figure(s, B, F, N, front=i in (2, 3))
def do_hook(s, i=0):
    """이삭 걸기: 0, 1 빈손이 먼저 올라가고 낫의 오목한 쪽이 위를 본다 · 2, 3 머리 위로 훑어 올린다 · 4 안쪽으로 끌어당긴다 · 5 자세를 거둔다"""
    B = [dict(lean=.03, drop=5, front=3), dict(lean=-.12, drop=13, squash=1, front=6, back=-4, wind=-2), dict(lean=.04, drop=3, front=11, wind=5, hem=3), dict(lean=-.14, front=10, wind=8, hem=5), dict(lean=.08, drop=9, front=8, back=-2, wind=3, hem=2), dict(lean=.03, drop=3, front=4)][i]
    F = [((78, 80), 2, 1), ((80, 92), 58, 1), ((95, 30), 66, -1), ((84, 0), 112, -1), ((84, 48), 136, 1), ((76, 60), 10, 1)][i]; N = [((13, 20), 116, 1), ((22, 0), 96, 1), ((14, 70), -140, -1), ((10, 62), -156, -1), ((22, 72), -116, -1), None][i]
    return figure(s, B, F, N)
def do_knock(s, i=0):
    """낫자루로 바닥을 두드린다: 0 든다 · 1 찍는다"""
    return figure(s, [dict(lean=.1, drop=12, squash=1, front=6, back=-2), dict(lean=.4, drop=32, squash=5, front=9, back=-8, wind=3, hem=2)][i], [((86, 88), 24, 1), ((88, 126), 16, 1)][i], [((26, 74), -104, -1), ((44, 104), -70, 1)][i])
def do_pull(s, i=0):
    """거두기: 0 낫을 멀리 걸고 · 1, 2 두 손으로 버티며 끌어당긴다 · 3 다 끌었다"""
    B = [dict(lean=.3, drop=16, squash=2, front=14, back=-4, wind=-3, hem=-3), dict(lean=.02, drop=15, squash=1, front=16, back=-9, wind=3, hem=2), dict(lean=-.16, drop=18, squash=1, front=16, back=-12, wind=5, hem=4), dict(lean=-.24, drop=20, squash=1, front=15, back=-14, wind=7, hem=5)][i]
    F = [((100, 78), 6, 1), ((86, 74), 0, 1), ((70, 72), -4, 1), ((56, 74), -10, 1)][i]; N = [((22, 70), -120, -1), ((74, 80), -10, 1), ((62, 78), -14, 1), ((20, 74), -120, -1)][i]
    return figure(s, B, F, N)
def do_reel(s, i=0):
    """휘청인다: 걸린 밀단에 낫을 빼앗길 듯 앞으로 쏠렸다가 뒤로 무너진다"""
    B = [dict(lean=.42, drop=16, squash=3, front=12, back=2, wind=-5, hem=-4), dict(lean=-.3, drop=20, squash=1, front=10, back=-12, wind=8, hem=5), dict(lean=-.18, drop=28, squash=2, front=12, back=-9, wind=3, hem=2), dict(lean=.16, drop=32, squash=3, front=11, back=-7), dict(lean=.2, drop=33, squash=3, front=11, back=-7, wind=-1)][i]
    F = [((104, 70), -22, 1), ((88, 48), 60, -1), ((84, 92), -40, 1), ((80, 116), -72, 1), ((80, 117), -72, 1)][i]; N = [((68, 52), 8, 1), ((8, 52), 176, -1), ((24, 92), -100, -1), ((60, 112), -66, 1), ((60, 113), -66, 1)][i]
    return figure(s, B, F, N)
def do_kneel(s, i=0):
    """무릎을 꿇고 씨앗을 줍는다: 0 손을 뻗는다 · 1, 2 낟알을 쓸어 모은다 · 3 손바닥에 올려 본다 · 4 고개를 든다"""
    q = [0, 1, 1, 0, 0][i]; return figure(s, dict(lean=[.4, .44, .44, .3, .14][i], drop=[44, 45, 45, 44, 43][i], squash=[4, 5, 5, 3, 1][i], front=10, back=-8, wind=[0, 1, 0, 0, 0][i]), ((90, 102 + q), 12, 1), [((78, 130), -58, 1), ((84, 135), -46, 1), ((76, 135), -58, 1), ((74, 112), 10, 1), ((60, 122), -66, 1)][i])
def do_swat(s, i=0):
    """낫자루로 손을 쳐낸다"""
    return figure(s, [dict(lean=.04, drop=40, squash=1, front=10, back=-9, wind=3), dict(lean=.32, drop=37, squash=3, front=14, back=-8, wind=-6, hem=-3), dict(lean=.2, drop=35, squash=2, front=13, back=-7, wind=-2)][i], [((78, 82), 150, 1), ((106, 100), 96, 1), ((102, 90), 74, 1)][i], [((44, 118), -70, 1), ((22, 102), -116, -1), ((24, 104), -112, -1)][i])
def do_brace(s, i=0):
    """달려오는 것을 막아선다: 0, 1 다리를 넓게 벌리고 빈손과 낫을 함께 내밀어 버틴다 · 2 뒤꿈치가 끌리며 밀려난다"""
    B = [dict(lean=.26, drop=20, squash=1, front=17, back=-15, wind=2, hem=3), dict(lean=.2, drop=23, squash=1, front=18, back=-17, wind=4, hem=4), dict(lean=-.06, drop=26, squash=1, front=21, back=-14, wind=-5, hem=-5)][i]
    return figure(s, B, [((104, 72), 40, 1), ((102, 74), 44, 1), ((96, 70), 52, 1)][i], [((80, 58), 26, 1), ((78, 60), 30, 1), ((70, 60), 38, 1)][i])
def do_skid(s, i=0):
    """튕겨 나가 떨어진다: 0 한 무릎과 낫으로 바닥을 긁으며 밀려난다 · 1 멈춘다 · 2 고개를 든다"""
    return figure(s, [dict(lean=.12, drop=39, squash=2, front=18, back=-9, wind=-7, hem=-6), dict(lean=.3, drop=42, squash=4, front=14, back=-9, wind=-2, hem=-2), dict(lean=.12, drop=42, squash=1, front=12, back=-9)][i], [((90, 124), 20, 1), ((88, 127), 14, 1), ((88, 127), 14, 1)][i], [((18, 84), -150, -1), ((56, 128), -66, 1), ((54, 124), -70, 1)][i])
def crest():
    """2페이즈 원본의 머리: 이삭이 얼굴을 덮은 모습"""
    a = load('clean2'); y, x = yx(a); m = inside(x, y, [(100, 26), (104, 10), (128, 0), (147, -1), (150, 14), (142, 41), (138, 41), (128, 33), (112, 34), (104, 32)]) & (a[..., 3] > 0); return cut(a, m)
@lru_cache(None)
def grown():
    """2페이즈 원본에서 볏짚이 자라나는 차례. 0 → 1: 두 발에서 다리를 타고 올라와 가슴에서 엇갈리고, 어깨를 지나 두 손끝에서 끝난다"""
    a = load('clean2'); y, x = yx(a); on = a[..., 3] > 0; r = np.random.default_rng(5); K = np.full(on.shape, 9.)
    parts = [([(10, 184), (45, 150), (80, 120), (112, 88)], 26, 0, .34), ([(225, 184), (185, 150), (180, 118), (138, 84)], 34, .04, .36), ([(112, 100), (122, 62), (120, 40)], 30, .3, .52), ([(112, 46), (80, 52), (55, 76), (28, 110), (15, 148)], 30, .5, .86), ([(140, 60), (165, 74), (200, 70), (245, 60)], 40, .54, .9), ([(118, 40), (130, 22), (145, 0)], 34, .46, .62)]
    from straw import field
    for pts, w, t0, t1 in parts: u, v, m, _ = field(x, y, pts, [(0, w), (1, w)]); k = t0 + (t1 - t0) * u + (r.random(14)[np.clip(((v + 1) * 7).astype(int), 0, 13)] - .5) * .05; K = np.where(m & (k < K), k, K)
    K[K > 8] = .8; K[(y < 46 - np.abs(x - 126) * .35) & (x > 100) & (x < 152)] = .45; K[~on] = 9; return a, K
def sprout(s, k, at):
    """k 까지 자란 볏짚을 찍는다. at = 원본의 발 가운데가 놓일 자리. 자라는 끝은 어둡고 들쭉날쭉하다"""
    a, K = grown(); m = K < k; q = cut(a, m); e = m & grow(~m) & (a[..., 3] > 0) & grow(K < 8); q[e] = (*hx(OUT), 255); s.stamp(s.a, solid(q, 90) if k < 1 else q, at[0] - 131, at[1] - 185)
def do_shift(s, i=0):
    """거신이 된다: 0 고개를 숙이고 관이 꿈틀한다 · 1 이삭이 눈을 덮는다 · 2 턱까지 덮는다 · 3~7 볏짚이 다리에서 가슴, 두 팔로 감겨 오르며 몸을 들어 올린다"""
    j = min(i, 3); B = [dict(lean=.2, drop=16, squash=2, front=6, back=-3, wind=1), dict(lean=.26, drop=20, squash=3, front=8, back=-5), dict(lean=.02, drop=12, front=10, back=-8, wind=-4, hem=-3), dict(lean=-.12, drop=9, front=13, back=-11, wind=4, hem=-4)][j]; up = [0, 0, 0, 0, 4, 9, 13, 16][i]
    F = [((74, 92), -30, 1), ((76, 96), -40, 1), ((90, 66), -6, 1), ((96, 52), 12, 1)][j]; N = [((26, 84), -100, -1), ((20, 78), -120, -1), ((6, 70), -160, -1), ((0, 54), 176, -1)][j]
    P = {} if i > 6 else figure(s, dict(B, dy=-up), (V(*F[0]) - (0, up), *F[1:]), (V(*N[0]) - (0, up), *N[1:])); H = Pose(**dict(B, dy=-up)).pt(42, 11)
    if i < 6:                                                                    # 관에서 자라난 이삭
        n = [6, 9, 12, 13, 13, 13][i]; L = [9, 13, 16, 18, 19, 20][i]
        for q in sorted(range(n), key=lambda q: -(q % 2)): u = q / (n - 1); ear(s, tuple(H + V(-9 + 23 * u, 2 - 5 * u)), 152 - 90 * u + (q % 3) * 6, L + (q % 2) * 4, 3, 1 - q % 2)
        c = [0, 5, 8, 8, 8, 8][i]
        for q in sorted(range(c), key=lambda q: q % 2): u = q / max(1, c - 1); ear(s, tuple(H + V(15 - u * 13, 0 + u * 2)), -70 - u * 44, [0, 11, 18, 19, 19, 19][i], 3, q % 2)
    if i > 2: sprout(s, [.17, .34, .52, .72, 9][i - 3], (50, 145))
    return P
def do_hurt(s, i=0): return figure(s, dict(lean=-.2, drop=10, squash=1, front=4, back=-5, wind=5, hem=3), ((80, 58), 34, -1), ((16, 58), -160, -1))
def do_turn(s, i=0): return figure(s, dict(lean=.05, drop=5, front=-6, back=4, wind=-5, hem=-5), ((70, 66), -16, 1), ((32, 74), -92, -1))
def do_grip(s, i=0):
    """낫을 고쳐 쥔다: 0 내려다본다 · 1 자루를 고쳐 잡는다 · 2 앞으로 겨눈다"""
    return figure(s, [dict(lean=.06, drop=2), dict(lean=.1, drop=5, front=3), dict(lean=.16, drop=10, squash=1, front=9, back=-3, wind=-2, hem=-1)][i], [((68, 72), -48, 1), ((66, 66), -10, 1), ((84, 64), 4, 1)][i], [None, ((62, 74), -14, 1), ((26, 72), -112, -1)][i])

class demeter:
    W, H, OX, OY = 280, 240, 140, 205
    @classmethod
    def draw(k, o):
        o = dict(o); fn = o.pop('fn'); s = Sheet(k.W, k.H, k.OX, k.OY, FOOT); P = globals()['do_' + fn](s, **o) or {}; return s.a, {n: [v[0] - FOOT[0], v[1] - FOOT[1]] for n, v in P.items()}
    @staticmethod
    def anims(): return {n: [dict(fn=n, i=i) for i in range(k)] for n, k in dict(idle=6, step=4, reap=8, hook=6, knock=2, pull=4, reel=5, hurt=1, turn=1, grip=3, kneel=5, swat=3, brace=3, skid=3, shift=8).items()}

# ── 2페이즈 ──
MID, SOLE = 145, 218                                                             # 받은 그림 한 칸(300x240)에서 두 발의 가운데와 바닥
@lru_cache(None)
def strip(n, i): return load(n + '_c')[:, i * 300:i * 300 + 300]
def lower(a, n, y0=150):
    """y0 줄 언저리에서 n 줄을 덜어 내 몸을 그만큼 가라앉힌다"""
    a = a.copy()
    for k in range(n): r = y0 - k * 3; a[1:r + 1] = a[:r].copy(); a[0] = 0
    return a
def heap(W, seed, n, h, spread):
    """풀어져 쌓인 짚단. 굵은 가닥 사이사이에 가는 지푸라기와 이삭이 흩어져 있다"""
    s = Sheet(W, 240, W // 2, 218, (0, 0)); r = np.random.default_rng(seed)
    for i in range(n):
        z = (i + .5) / n; x = (r.random() * 2 - 1) * spread * (.5 + .5 * z); y = -h * max(0, 1 - (x / spread) ** 2) ** .8 * (1 - z) - 2.5; l = 34 + 44 * r.random(); d = (r.random() - .5) * .8 + x / spread * .35; f = V(np.cos(d), np.sin(d) * .5); c = V(x, y); q = [(a, min(b, -1.8)) for a, b in (tuple(c - f * l * .5), tuple(c - f * l * .15 + V(0, -2 - 3 * r.random())), tuple(c + f * l * .5 + V(0, 2)))]; k = r.random()
        if k < .62: band(s, q, 1.7 + 2.1 * r.random(), seed * 50 + i, 1.6 - 1.4 * z, (.5, .15))
        elif k < .85: wisp(s, q[0], q[2], seed * 70 + i, 4, 1, 3.5)
        else: ear(s, q[1], np.degrees(-d) + (0 if r.random() < .5 else 180), 16, 3, 1)
    a = s.a; a[218:] = 0; return s
def do2_frame(src, i=0, drop=0, dx=0):
    a = strip(src, i); a = lower(a, drop) if drop else a
    if dx: a = np.roll(a, dx, 1)
    return a
def do2_melt(i=0):
    """X 자 짚단이 느슨해지고 거대한 팔다리가 바닥에 풀어진다"""
    return strip('harvest', 4) if i == 0 else strip('melt', i)
def do2_loose(i):
    """tidy.py 가 정리하기 전의 풀어진 짚단"""
    if i == 1: a = lower(strip('harvest', 4), 16, 196); s = heap(300, 3, 40, 16, 104); m = s.a[..., 3] > 0; a = a.copy(); a[m] = s.a[m]; return a
    s = heap(300, 3 + (i == 3), [0, 0, 90, 80][i], [0, 0, 46, 28][i], [0, 0, 104, 118][i]); return s.a
class demeter2:
    W, H, OX, OY = 300, 240, MID, SOLE
    @classmethod
    def draw(k, o): o = dict(o); return globals()['do2_' + o.pop('fn')](**o), {}
    @staticmethod
    def anims():
        f = lambda n, *q: [dict(fn='frame', src=n, i=i) for i in (q or range(6))]
        return dict(sweep=f('sweep'), thresh=f('thresh'), wheel=f('wheel'), harvest=f('harvest'), idle=[dict(fn='frame', src='thresh', i=5, drop=d) for d in (0, 1, 2, 2, 1, 0)], loom=[dict(fn='frame', src='thresh', i=0, drop=d) for d in (0, 1, 2, 1)], step=f('thresh', 1, 2, 3, 5), spent=[dict(fn='frame', src='harvest', i=5, drop=d) for d in (0, 1, 2, 3, 2, 1)], hurt=[dict(fn='frame', src='wheel', i=4)], melt=[dict(fn='melt', i=i) for i in range(4)])
