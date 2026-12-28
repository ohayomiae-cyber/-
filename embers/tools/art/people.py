"""사람 크기의 등장인물. 한 줄이 한 장면이고, 숫자는 관절의 각도(0 = 아래, + = 앞)이다.
t = 허벅지, k = 무릎(굽히면 +), s = 위팔, e = 팔꿈치 / N = 화면 앞쪽, F = 뒤쪽. rest 에 적은 부위는 원본 도트를 그대로 쓴다."""
import numpy as np
from draw import Frame, Body, load, HERO, FX, FY

TAU = 6.2832
sn = lambda x: float(np.sin(x))
BASE = dict(tN=-13, kN=3, tF=2, kF=2, sN=-14, eN=20, sF=12, eF=-6, lean=0)
def mix(a, b, t):
    a, b = {**BASE, **a}, {**BASE, **b}; return {k: a.get(k, 0) + (b.get(k, 0) - a.get(k, 0)) * t if not isinstance(b.get(k, a.get(k)), (str, bool)) else b.get(k, a.get(k)) for k in {**a, **b}}

W, H, OX, OY = 156, 124, 74, 112
class Person:
    W, H, OX, OY = W, H, OX, OY; pal = HERO; _b = None
    @classmethod
    def body(c):
        if c.__dict__.get('_b') is None: c._b = c.make()
        return c._b
    @classmethod
    def make(c): return Body(load('hero'))
    @classmethod
    def draw(c, o): f = Frame(c.W, c.H, c.OX, c.OY); pts = c.body().draw(f, {**BASE, **o}); c.after(f, pts, o); return f.a, pts
    @staticmethod
    def after(f, pts, o): pass

def stand(n):
    """숨쉬기: 원본 그대로에서 윗몸이 한 칸 내려앉았다 돌아온다"""
    return [dict(rest='NFlegs', breath=b, ay=a) for b, a in ([(0, 0), (0, 0), (0, 0), (1, 0), (1, 0), (1, 0)] if n == 6 else [(0, 0), (0, 0), (1, 0), (1, 0)])]

# 달리기 한 바퀴(8장): 닿기 → 눌림 → 지나감 → 뛰어오름, 그리고 반대 발
_RUN = [(38, 14, -22, 62, 0), (30, 42, -4, 96, -1), (8, 30, 26, 92, 0), (-20, 12, 50, 74, 3)]
_ARM = [(-52, 62), (-34, 66), (4, 72), (40, 78)]
def run():
    A = []
    for i in range(8):
        a = _RUN[i % 4]; o = _ARM[i % 4]; p = _ARM[(i + 2) % 4]; lead = i < 4; t = a[:2]; u = a[2:4]; back = {0: (46, 74), 1: (30, 76), 2: (-6, 66), 3: (-40, 56)}[i % 4]
        d = dict(lean=16, up=a[4], hair=[3, 4, 4, 5, 3, 4, 4, 5][i], sway=[-1, -2, -2, -1][i % 4], nod=1)
        if lead: d.update(tN=t[0], kN=t[1], tF=u[0], kF=u[1], sN=o[0], eN=o[1], sF=back[0], eF=back[1])
        else: d.update(tF=t[0], kF=t[1], tN=u[0], kN=u[1], sF=o[0], eF=o[1], sN=back[0], eN=back[1])
        A.append(d)
    return A
_WALK = [(24, 4, -20, 12, 0), (16, 14, -12, 40, 0), (2, 6, 10, 50, 1), (-12, 2, 24, 26, 1)]
def walk(lean=2, arm=1):
    A = []
    for i in range(8):
        a = _WALK[i % 4]; sw = [-20, -14, 0, 14][i % 4] * arm; d = dict(lean=lean, up=a[4], hair=.6)
        if i < 4: d.update(tN=a[0], kN=a[1], tF=a[2], kF=a[3], sN=-8 + sw, eN=18, sF=10 - sw, eF=12)
        else: d.update(tF=a[0], kF=a[1], tN=a[2], kN=a[3], sN=-8 - sw, eN=18, sF=10 + sw, eF=12)
        A.append(d)
    return A

class hero(Person):
    @staticmethod
    def anims():
        A = {}; A['idle'] = stand(6); A['run'] = run(); A['walk'] = walk()
        A['jump'] = [dict(air=1, dy=-2, lean=8, tN=50, kN=78, tF=-16, kF=20, sN=-46, eN=40, sF=62, eF=60, hair=3), dict(air=1, dy=-3, lean=6, tN=56, kN=92, tF=2, kF=48, sN=-34, eN=44, sF=44, eF=60, hair=1)]
        A['fall'] = [dict(air=1, lean=4, tN=44, kN=66, tF=-8, kF=34, sN=-122, eN=-26, sF=118, eF=34, hair=-2, nod=1, sway=-1), dict(air=1, lean=5, tN=36, kN=54, tF=-12, kF=28, sN=-132, eN=-30, sF=126, eF=28, hair=-3, nod=2, sway=-2)]
        A['flip'] = [dict(air=1, dy=4, lean=26, tN=98, kN=118, tF=76, kF=108, sN=44, eN=60, sF=60, eF=60, hair=3, nod=2)]
        A['land'] = [dict(lean=20, tN=66, kN=104, tF=-4, kF=70, sN=-40, eN=30, sF=44, eF=30, nod=-1, hair=-2), dict(lean=11, tN=38, kN=60, tF=-6, kF=36, sN=-22, eN=24, sF=24, eF=26)]
        A['dash'] = [dict(lean=34, tN=70, kN=74, tF=-54, kF=16, sN=-60, eN=20, sF=62, eF=40, sway=-3, hair=8, nod=-2), dict(lean=36, tN=64, kN=80, tF=-60, kF=12, sN=-68, eN=14, sF=70, eF=34, sway=-4, hair=9, nod=-2)]
        A['wall'] = [dict(air=1, lean=-5, tN=52, kN=88, tF=22, kF=56, sN=-16, eN=30, sF=122, eF=12, hair=-2, nod=1)]
        A['swing'] = [dict(air=1, lean=12 + d * .7, tN=28 + d * 1.3, kN=46, tF=2 + d * 1.5, kF=28, sN=156, eN=8, sF=-34 + d, eF=30, hair=2 + d * .1, sway=-1) for d in (-22, 0, 24)]
        A['throw'] = [dict(lean=12, twist=3, sN=90, eN=0, sF=-36, eF=36, tN=28, kN=26, tF=-28, kF=6, hair=2, sway=-1)]
        w1 = dict(lean=-6, twist=-2, sN=-100, eN=-24, tN=14, kN=20, tF=-10, kF=8, sF=44, eF=44)
        w1b = dict(lean=20, twist=4, sN=88, eN=2, tN=46, kN=46, tF=-38, kF=6, sF=-40, eF=36, hair=3, sway=-2); w1c = dict(lean=18, twist=3, sN=52, eN=8, tN=44, kN=45, tF=-36, kF=8, sF=-34, eF=36, hair=1, sway=-1)
        A['atk1'] = [mix({}, w1, .7), w1, mix(w1, w1b, .75), w1b, w1c]
        w2 = dict(lean=18, twist=4, sN=10, eN=-10, tN=42, kN=46, tF=-34, kF=10, sF=-20, eF=44); w2b = dict(lean=3, twist=1, sN=132, eN=10, tN=30, kN=26, tF=-28, kF=8, sF=-28, eF=44, hair=3, sway=-2); w2c = dict(lean=0, sN=156, eN=14, tN=26, kN=22, tF=-24, kF=8, sF=-20, eF=44, sway=-1)
        A['atk2'] = [w2, mix(w2, w2b, .6), w2b, w2c]
        w3 = dict(lean=-12, twist=-2, sN=172, eN=30, tN=30, kN=56, tF=-14, kF=12, sF=140, eF=30, up=4); w3b = dict(lean=32, twist=4, sN=74, eN=4, tN=68, kN=82, tF=-48, kF=6, sF=30, eF=36, hair=5, sway=-3, nod=-1); w3c = dict(lean=30, twist=4, sN=52, eN=6, tN=66, kN=82, tF=-46, kF=8, sF=24, eF=36, hair=2, sway=-2, nod=-1)
        A['atk3'] = [mix({}, w3, .8), w3, mix(w3, w3b, .7), w3b, w3c, mix(w3c, {}, .45)]
        a1 = dict(air=1, tN=50, kN=86, tF=6, kF=54, lean=-4, sN=-120, eN=-24, sF=50, eF=44, hair=1); a2 = dict(air=1, twist=4, tN=36, kN=72, tF=-22, kF=50, lean=22, sN=76, eN=4, sF=-50, eF=24, hair=4, sway=-2)
        A['air'] = [a1, mix(a1, a2, .7), a2, mix(a2, dict(air=1, sN=10), .4)]
        A['hurt'] = [dict(lean=-16, tN=30, kN=18, tF=0, kF=30, sN=50, eN=44, sF=62, eF=50, hair=-3, nod=-2, sway=1)]
        A['down'] = [dict(lean=18, tN=80, kN=104, tF=-18, kF=78, sN=20, eN=14, sF=30, eF=14, nod=3), dict(lean=32, tN=86, kN=120, tF=-26, kF=78, sN=30, eN=14, sF=40, eF=10, nod=5, hair=-2)]
        far = lambda s, e, **k: dict(rest='Nlegs', sF=s, eF=e, **k); A['wave'] = [far(80, 40), far(136, 26), far(138, 44), far(132, 10)]                         # 손을 들어 인사
        A['use'] = [far(56, 34, nod=1), far(64, 26, nod=2)]
        A['pull'] = [dict(lean=4, twist=2, sN=116, eN=16, sF=112, eF=26, tN=14, kN=12, tF=-16, kF=6), dict(lean=18, twist=3, sN=54, eN=28, sF=48, eF=34, tN=42, kN=48, tF=-26, kF=12, sway=-1)]
        return A

# ── 동료: 같은 작업복, 노란 안전모, 가린 데 없는 얼굴 ──
MATE = ['......yyyyyyyy......', '....yyyYYYYYYyyy....', '...yyYYYYYYYYYyyy...', '..yyyYYYYYYYYyyyyy..', '..yyyYYyyyyyyyyyyo..', '..yyyyyyyyyyyyyyyo..', '..ooyyyyyyyyyyyyoo..', '..oooooooooooooooooo', '...hhhhhffffffffoo..', '...hhhhsffffffffk...', '...hhhssffkkffkkf...', '...hhfssffkkffkkff..', '....hfsffffffffffff.', '....hsssffffffffff..', '....hsssffffffffff..', '.....sssfffssssff...', '.....ssssfffffff....', '......sssssffff.....', '.......ssssss.......', '.......ssssss.......']
class mate(Person):
    pal = {**HERO, 'coat': [(92, 106, 100), (62, 72, 78), (30, 28, 44)], 'trim': [(176, 128, 56), (128, 86, 44)], 'glove': [(196, 150, 118), (222, 178, 142), (120, 80, 70)], 'pants': [(66, 74, 84), (46, 50, 64), (26, 24, 40)]}
    @classmethod
    def make(c):
        src = load('hero'); table = {tuple(a): tuple(b) for k in ('coat', 'trim', 'glove', 'pants') for a, b in zip(HERO[k], c.pal[k])}; table[(72, 77, 101)] = c.pal['coat'][0]; o = src.copy()                                                     # 원본의 주름과 명암은 그대로, 색만 바꾼다
        for a, b in table.items(): m = (src[..., :3] == a).all(2) & (src[..., 3] > 0); o[m, :3] = b
        head = np.zeros_like(src); P = dict(y=(176, 128, 56), Y=(226, 180, 86), o=(110, 74, 42), h=(58, 44, 48), f=(216, 168, 132), s=(164, 112, 92), k=(40, 28, 40))
        for j, r in enumerate(MATE):
            for i, ch in enumerate(r):
                if ch in P: head[6 + j, 15 + i] = (*P[ch], 255)
        f = Frame(50, 94, FX, FY); f.line(head, ink=(23, 14, 32)); return Body(o, c.pal, head)
    @staticmethod
    def anims():
        A = {'idle': stand(4), 'walk': walk(1)}; near = lambda s, e, **k: dict(rest='Flegs', sN=s, eN=e, **k)
        A['tap'] = [near(44, 56), near(70, 34, lean=3), near(62, 34, lean=4)]; A['point'] = [near(50, 52), near(100, 6)]; A['look'] = [dict(rest='NFlegs', nod=-1, hx=-1)]; return A
