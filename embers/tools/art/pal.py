"""종점역에서 다리를 다치는 같은 근무조의 정비 동료(pal)와, 주인공이 그 동료를 부축하거나 업은 두 사람의 그림(duo).
죽은 동료(folk.mate)와는 다른 사람이다. 밝은 밤색 머리, 이마 위로 올린 용접면, 올리브색 작업복과 가죽 앞치마로 구별한다."""
import numpy as np
from draw import Frame, D, FX, FY, ring
from folk import Folk, V, INK, SKIN, SK, hair, shape, limb, grid, hand, axes, walk, jog, blink, work_boot
from pix import rgb

OV = ((150, 156, 104), (112, 120, 80), (74, 84, 64), (26, 28, 34)); AP = ((184, 122, 76), (142, 90, 58), (98, 60, 48), (42, 26, 32)); GV = ((214, 176, 116), (178, 136, 84), (132, 94, 66), (44, 28, 32))
SC = ((224, 170, 78), (182, 124, 56), (58, 34, 34)); HAIR = hair((226, 172, 108), (178, 122, 74), (118, 76, 58)); MK = dict(g=(91, 96, 108), G=(135, 141, 152), d=(60, 63, 74), x=(23, 48, 44), X=(47, 106, 94))
# 얼굴: 짧게 헝클어진 머리, 볼의 주근깨
FACE = ['....hhh..hhhh..', '..hhHHhhHHhhhh.', '.hhHHhhHHhhhhh.', '.hHHhhhhhhhhhhh', 'hhHhhhhhhhhhhh.', 'hhhhhhfhhhhfhh.', '.hhhhsffhffhff.', '.hohhsfoofffoo.', '..hodsfweffwe..', '...ossffffFff..', '...ossrfffrFf..', '....ssffffff...', '....sssffmmf...', '.....ssssff....', '......dsss.....']
TALK = [*FACE[:11], '....ssffmmm....', '....sssfdmf....', *FACE[13:]]; HURT = [*FACE[:7], '.hohhsofffoff..', '..hodsfkkfkk...', '...ossffffFff..', '...ossrfffrFf..', '....ssfwwwf....', '....sssfmmf....', *FACE[13:]]; SMILE = [*blink(FACE[:11]), '....sfmwwwm....', '....sssmmmf....', *FACE[13:]]
SHUT = [*blink(FACE[:12]), '....sssfmmf....', *FACE[13:]]
# 이마 위로 올린 용접면. 유리창이 하늘을 본다
MASK = ['.....ggggggg......', '...ggGGGGGGGgg....', '..gGGGGGGkkkkGgg..', '.gGGgggGkXxXxkGGg.', '.gGggggggkkkkkgGGg', '.dggggggggggggggdd', '.ddddddddddddddd..', '..kkd......dkk....']

class pal(Folk):
    THIN = .81; L1, L2, HIP = 18.8, 17.8, -41.4; CUFF = 2.6
    @classmethod
    def draw(c, o):
        if o.get('ball'): f = Frame(c.W, c.H, c.OX, c.OY, 0, 0); _ball(f); f.rim(INK); return quarter(f.a, c, o['turn'], o['pivot']), {}
        q, f, P = c.setup(o); s = q['sway']; up = q.get('mask', 1); gl, cu = (SK, (OV[2], OV[2])) if q.get('bare') else (GV, (GV[1], GV[2]))
        if q.get('armF', 1): c.arm(f, P(11.8, -58), q['aF'], OV, hand(gl, q['hF'], 1.), rad=(4.4, 5., 4.6), far=True, cuff=cu, cl=3.4)
        c.legs(f, q, OV, work_boot, x=5.2, rad=(6.8, 5.9, 5.4)) if q.get('legs', 1) else None
        # 작업복 윗도리
        shape(f, [P(-12.4, -57), P(-9, -61), P(-4, -63), P(8, -63), P(11.4, -60.6), P(13.2, -56), P(12.8, -46), P(12.6, -38), P(12.8 + s * .2, -31.6), P(-13.2 - s * .3, -31.6), P(-12.8, -40), P(-13.2, -49)], (OV[1], OV[3]),
              (OV[2], P(-18, -66), P(-9.4, -66), P(-8.4, -48), P(-9.4, -28), P(-20, -28)), (OV[2], P(11, -62), P(18, -62), P(18, -28), P(10.8, -28)), (OV[0], P(8.8, -58), P(11, -58), P(11, -52), P(8.8, -52)))
        # 가죽 앞치마: 가슴받이에서 허벅지까지 한 장으로 내려온다
        k = q.get('apron', 1)
        if k: shape(f, [P(-4.6, -56), P(8.6, -56), P(9.4, -47), P(11.8, -40), P(12.2 + s * .3, -24.6 if k == 1 else -33), P(-8.6 - s * .5, -24 if k == 1 else -33), P(-8.4, -40), P(-5.8, -47)], (AP[1], AP[3]), (AP[2], P(-12, -57), P(-4.4, -57), P(-4.8, -46), P(-6 - s * .4, -20), P(-14, -20)), (AP[0], P(-3, -56.4), P(8, -56.4), P(8, -54.4), P(-3, -54.4)), (AP[2], P(-2, -46), P(6.6, -46), P(6.6, -45), P(-2, -45)), (AP[2], P(-2, -46), P(-1, -46), P(-1, -40), P(-2, -40)), (AP[2], P(5.8, -46), P(6.8, -46), P(6.8, -40), P(5.8, -40)), (AP[2], P(9.6, -40), P(14, -40), P(14, -20), P(9.8, -20)))
        shape(f, [P(-12.8, -39.6), P(12.4, -39.6), P(12.6, -37), P(-13, -37)], (AP[2], AP[3]), ((222, 178, 84), P(3, -40), P(6, -40), P(6, -36), P(3, -36)))
        shape(f, [P(-5.6, -62.6), P(-2.6, -63), P(-1.8, -55.4), P(-4.6, -55.4)], (AP[1], AP[3])); shape(f, [P(6.4, -62.8), P(9, -62), P(8.6, -55.4), P(6, -55.4)], (AP[1], AP[3]))
        # 목과 스카프
        shape(f, [P(-1, -67), P(6, -67), P(6.6, -60), P(-1.4, -60)], (SKIN['s'], INK), (SKIN['d'], P(-3, -69), P(8, -69), P(8, -65), P(-3, -66)))
        shape(f, [P(-6, -61.4), P(-4.4, -64.8), P(1, -63), P(7.4, -64.8), P(9, -61.4), P(5.6, -58.6), P(3, -56.6), P(0, -58.6)], (SC[0], SC[2]), (SC[1], P(-7, -62), P(2.4, -59.6), P(10, -62), P(6, -55), P(-2, -56)))
        rows = {0: FACE, 1: blink(FACE), 2: TALK, 3: SMILE, 4: HURT, 5: SHUT}[q['face']]; hx, hy = V(*P(0, -61)) + (-6.4 + q['head'][0], -16.4 + q['head'][1]); f.head = (hx, hy)
        def head():
            if q.get('nohead'): return
            grid(f, rows, {**SKIN, **HAIR, 'r': (206, 140, 108), 'o': HAIR['o']}, hx, hy)
            if up: grid(f, MASK, {**MK, 'k': INK}, hx - 1, hy - 4.6)
        def near():
            if not q.get('armN', 1): return
            wr, d = c.arm(f, P(-11.4, -57.2), q['aN'], OV, (lambda *_: None) if q['hN'] == 'none' else hand(gl, q['hN'], 1.), rad=(4.5, 5.1, 4.7), l=q.get('lN', (13.8, 12.)), cuff=None if q['hN'] == 'none' else cu, cl=3.4, root=3.4)
            if q.get('radio'):                                                              # 손에 쥔 무전기
                m = wr + d * 5 + V(1, -2); w = lambda *Q: [tuple(m + V(*p)) for p in Q]; shape(f, w((-3, -7), (3, -7), (3, 6), (-3, 6)), ((52, 56, 66), INK), ((92, 98, 110), *w((-3, -7), (-1.4, -7), (-1.4, 6), (-3, 6))), ((242, 98, 42), *w((.6, -5.4), (2.2, -5.4), (2.2, -3.8), (.6, -3.8)))); shape(f, w((1.2, -14), (2.6, -14), (2.6, -7), (1.2, -7)), ((52, 56, 66), INK))
        for g in ((head, near) if q['over'] else (near, head)): g()
        if q.get('raw'): return f, q
        f.rim(INK); a = f.a
        if q.get('turn'): a = quarter(a, c, q['turn'], q.get('pivot', -30))
        return a, {}
    @staticmethod
    def anims():
        b = dict(aN=(-8, 18), aF=(6, 14)); A = dict(idle=[dict(b, br=int(i % 6 > 2), face=int(i == 9)) for i in range(12)])
        A['talk'] = [dict(b, face=2, aN=(6, 44)), dict(b, aN=(8, 50)), dict(b, face=2, aN=(6, 46), head=(0, 1)), dict(b, aN=(4, 42))]; A['grin'] = [dict(b, face=3)]
        A['walk'] = walk(lean=3); A['run'] = jog(); A['point'] = [dict(b, aF=(46, 60), hF='point', lean=1), dict(b, aF=(80, 10), hF='point', lean=3, F=(8, 0, 0))]; A['look'] = [dict(b, head=(0, 1))]
        A['up'] = [dict(b, aF=(108, 30), hF='flat', head=(-1, 0), lean=-2)]                                                             # 위쪽 셔터에 손을 뻗어 살핀다
        # 셔터가 떨어진다: 뒤로 젖히며 물러서다 발이 빠지고, 웅크린 채 계단을 구른다
        A['slip'] = [dict(face=4, lean=-12, N=(-10, 0, -20), F=(16, 8, 30), aN=(-110, -20), aF=(128, 20), hN='flat', hF='flat'), dict(face=4, lean=-26, N=(2, 6, 10), F=(26, 20, 50), aN=(-128, -30), aF=(140, 16), hN='flat', hF='flat', dy=2)]
        A['roll'] = [dict(ball=1, turn=k, pivot=-24) for k in (0, 3, 2, 1)]
        # 바닥에 주저앉아 다친 다리를 잡는다
        fl = dict(hip=-9, lean=-8, N=(35, 0, 62), F=(17, 0, 8), aN=(42, 34), aF=(50, 20), apron=2, mask=0); A['floor'] = [dict(fl, face=4), dict(fl, face=4, br=1)]; A['floorTalk'] = [dict(fl, face=2), dict(fl, face=0)]
        # 의자에 앉아 다친 다리를 뻗고 있다. 무전기를 쥔 모습
        st = dict(hip=-24, lean=-4, N=(31, 0, 34), F=(17, 0, 0), aN=(24, 44), aF=(34, 24), apron=2, mask=0); rd = dict(st, aN=(46, 92), radio=1); A['seat'] = [dict(st, br=int(i % 6 > 2), face=int(i == 9)) for i in range(12)]; A['seatTalk'] = [dict(st, face=2), dict(st), dict(st, face=2, head=(0, 1)), dict(st)]; A['seatGrin'] = [dict(st, face=3)]
        A['radio'] = [dict(rd, face=2), dict(rd), dict(rd, face=2, head=(0, 1)), dict(rd)]; A['give'] = [dict(st, aN=(78, 14), radio=1)]
        # 의자 옆에 쓰러져 있다
        ly = dict(lean=-4, N=(-9, 0, 0), F=(3, 0, -14), hip=-39, aN=(-6, 4), aF=(6, 34), face=5, head=(-2, 1), mask=0, apron=1, turn=1, pivot=0); A['lie'] = [ly, dict(ly, br=1)]
        return A
def _ball(f):
    """몸을 웅크리고 구르는 모습"""
    far = dict(far=True); limb(f, [(-6, -9), (14, -20), (9, -4)], [(0, 5.6), (.5, 5.2), (1, 4.2)], OV, **far); work_boot(f, lambda *P: [(9 + x * .9, -4 + y * .9) for x, y in P], True)
    limb(f, [(-9, -11), (-15, -26), (-3, -39)], [(0, 9), (.45, 10.4), (1, 7.6)], OV, folds=((.3, -1.1, .42, .4, .05), (.62, -1.1, .7, .3, .04)), bend=12)
    limb(f, [(-8, -8), (12, -23), (3, -5)], [(0, 6.4), (.5, 5.6), (.62, 5), (1, 4.5)], OV, folds=((.46, 1.1, .54, -.5, .04),)); work_boot(f, lambda *P: [(3 + x * .9, -4 + y * .9) for x, y in P], False)
    shape(f, [(-8, -43), (0, -47), (6, -41), (2, -36), (-6, -37)], (SC[0], SC[2]), (SC[1], (-8, -40), (6, -39), (4, -34), (-8, -35))); grid(f, HURT, {**SKIN, **HAIR, 'r': (206, 140, 108), 'o': HAIR['o']}, -5, -56)
    limb(f, [(-7, -36), (6, -31), (13, -17)], [(0, 4.4), (.5, 4.6), (1, 4)], OV, folds=((.5, 1.1, .6, -.4, .05),), light=(.45, -.9)); hand(GV, 'rest', 1.)(f, V(13, -17), V(.1, 1.), False)
def quarter(a, c, k, pv):
    """그림을 90도씩 돌려 놓는다. 픽셀은 바뀌지 않는다. pv = 돌리는 중심의 높이. 0 이면 바닥에 누인다"""
    ys, xs = np.nonzero(a[..., 3]); b = np.rot90(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1], k); o = np.zeros_like(a); h, w = b.shape[:2]
    x = c.OX - w // 2; y = c.OY - h if pv == 0 else c.OY + pv - h // 2; o[y:y + h, x:x + w] = b; return o

# ───────── 두 사람 ─────────
from people import hero, walk as hwalk, mix
from poses import CLIMB, CLIMB8, TOP8
class duo:
    """aid = 다친 동료를 부축해 걷는다, carry = 업고 걷는다, lift = 업고 일어선다. 앞에 보이는 사람이 주인공이다"""
    W, H, OX, OY = 190, 136, 90, 122
    @classmethod
    def draw(c, o):
        a = np.zeros((c.H, c.W, 4), np.uint8); full, pt = hero.draw(o['hero']); hx, hy = pt['head']; F_ = Frame(c.W, c.H, c.OX, c.OY, 0, 0)
        def put(img, ox, oy, m=None):
            y0, x0 = c.OY - oy, c.OX - ox; m = img[..., 3] > 0 if m is None else m & (img[..., 3] > 0); ys, xs = np.nonzero(m); ok = (ys + y0 >= 0) & (ys + y0 < c.H) & (xs + x0 >= 0) & (xs + x0 < c.W); a[ys[ok] + y0, xs[ok] + x0] = img[ys[ok], xs[ok]]
        def layer(fn):
            f = Frame(c.W, c.H, c.OX, c.OY, 0, 0); fn(f); f.rim(INK); put(f.a, c.OX, c.OY)
        dx, dy = o.get('at', (0, 0)); him = lambda **k: pal.draw({**o['pal'], **k})[0]; bare = hero.draw({**o['hero'], 'hideN': 1, 'hideF': 1})[0]; nofar = hero.draw({**o['hero'], 'hideF': 1})[0]; arm = (nofar != bare).any(-1) | (hero.draw({**o['hero'], 'hideF': 1, 'onlyN': 1})[0][..., 3] > 0)
        if o['kind'] == 'aid':                                       # 동료의 몸 → 주인공 → 목 뒤로 두른 동료의 팔 → 그 손목을 쥔 주인공의 팔
            put(him(), pal.OX - dx, pal.OY - dy); layer(lambda f: _dent(f, hx - 16.4, hy + 38)); put(bare, hero.OX, hero.OY)
            layer(lambda f: _hang(f, V(hx - 3, hy + 12), V(hx - 8, hy + 13), V(hx - 9.4, hy + 21))); put(nofar, hero.OX, hero.OY, arm); return a, {}
        # 업기: 먼 다리 → 등에 기댄 윗몸 → 주인공 → 가까운 다리 → 다리를 받친 주인공의 팔 → 어깨에 얹힌 머리와 늘어진 팔
        x, y = hx - 15 + dx, hy + 1 + dy; w = o.get('swing', 0); t = o.get('tuck', 0)          # tuck: 추어올려 정강이가 몸 쪽으로 당겨진 칸
        layer(lambda f: _leg(f, V(x + 2, y + 25), V(x + 23, y + 24), V(x + 23 + w - t, y + 39 - t * .4), True))
        layer(lambda f: _back(f, x, y)); put(bare, hero.OX, hero.OY)
        layer(lambda f: _leg(f, V(x - 4, y + 26), V(x + 17, y + 27), V(x + 16 - w - t, y + 43 - t * .4), False)); put(nofar, hero.OX, hero.OY, arm)
        layer(lambda f: grid(f, o['pal'].get('rows', SHUT), {**SKIN, **HAIR, 'r': (206, 140, 108), 'o': HAIR['o']}, x - 11, y - 15 + o.get('nod', 0)))
        layer(lambda f: _hang(f, V(x + 1, y + 6), V(x + 12, y + 12), V(x + 15 + w * .3, y + 24)))
        return a, {}
    @staticmethod
    def anims():
        A = {}; hs = hwalk(lean=9); ps = walk(lean=9, step=12.75); aid = lambda h, p, **k: dict(kind='aid', at=(16, 1), hero=dict(h, sN=4, eN=138), pal=dict(p, mask=0, aN=(-108, 0), lN=(12, 1), hN='none', aF=(10, 28), F=(9, 10, -34), head=(1, 1), **k))
        A['aid'] = [aid(dict(rest='legs', breath=b, lean=0), dict(face=f, lean=2, br=b)) for b, f in ((0, 0), (0, 0), (0, 0), (1, 4), (1, 4), (1, 4))]
        A['aidWalk'] = [aid(dict(h, lean=6), dict(N=ps[(i + 4) % 8]['N'], dy=ps[(i + 4) % 8]['dy'], lean=8, face=4 if i in (2, 3, 4) else 0)) for i, h in enumerate(hs)]
        ca = lambda h, w=0, at=(0, 0), tuck=0, **k: dict(kind='carry', hero=dict(h, sN=-2, eN=52), swing=w, at=at, tuck=tuck, pal=dict(k))
        st = dict(lean=17, tN=16, kN=22, tF=-14, kF=14, nod=1); A['carry'] = [ca(st), ca(st), ca(dict(st, kN=26, tN=19)), ca(dict(st, kN=26, tN=19))]
        A['carryWalk'] = [ca(dict(h, lean=18, nod=1, hair=1), [2, 1, 0, -1, -2, -1, 0, 1][i]) for i, h in enumerate(hwalk(lean=18))]
        # 업고 계단을 오른다(poses.CLIMB). 업힌 사람은 한 박자 늦게 눌렸다가 따라 올라온다
        A['carryUp'] = [ca(dict(stair=i, lean=q['lean'], sway=q['sway'], hair=q['hair'], nod=1), [1, 0, -1, -1, 0, 1][i % 6], at=(0, [0, 1, 1, 0, -1, 0][i % 6]), tuck=5) for i in range(12) for q in [CLIMB[i % 6]]]
        # 부축하고 계단을 오른다(poses.CLIMB8, TOP8). 두 사람의 발은 저마다 디딘 칸에 붙어 있다. 동료는 한 칸 위에 선다
        def up(i, low=1):
            q = (CLIMB8, TOP8)[low - 1][i % 6]; x, y = int(round(q['hip'][0] + 15)), int(round(q['mate'] + pal.HIP)); tx, ty, t = q['good']; r = np.radians(t); bx, by, bt = q['bad']          # (x, y) = 동료의 자리. 골반 바로 아래, 곧게 섰을 때의 발바닥 높이
            p = dict(mask=0, lean=9, dy=0, N=(tx - 9.4 * np.cos(r) - 5 * np.sin(r) - x, ty - y, t), F=(bx, by, bt), aN=(-74 if low < 2 or i % 6 < 3 else -92, 0), lN=(13, 1), hN='none', aF=(16, 34), head=(1, 1), face=4 if i % 6 in (1, 2) else 0, sway=q['sway'])
            return dict(kind='aid', at=(x, -y), hero=dict(stair=i, low=low, lean=q['lean'], sway=q['sway'], hair=q['hair'], sN=4, eN=138), pal=p)
        def rail(o, q):
            """먼 손으로 난간을 잡는다. 팔꿈치는 아래로 처진다"""
            p = o['pal']; x, y = o['at']; sh = V(*pal.setup(p)[2](11.8, -58)) + (1.2, -1.4); g = V(q['rail'] - x - 3, -y - 38 - q['rail'] * 2 / 3); d = g - sh; L = min(np.hypot(*d), 25.)
            s = np.arctan2(d[0], d[1]) - np.arccos((13.8 ** 2 + L * L - 12 ** 2) / (2 * 13.8 * L)); w = g - sh - 13.8 * V(np.sin(s), np.cos(s)); return dict(o, pal=dict(p, aF=(np.degrees(s), np.degrees(np.arctan2(w[0], w[1]) - s))))
        A['aidUp'] = [rail(up(i), CLIMB8[i % 6]) for i in range(12)]; A['aidUpB'] = [up(i) for i in range(12)]; A['aidTop'] = [up(i, 2) for i in range(7, 12)]
        A['lift'] = [ca(dict(lean=26, tN=84, kN=110, tF=-14, kF=80, nod=2)), ca(dict(lean=30, tN=62, kN=88, tF=-20, kF=60, nod=2)), ca(dict(lean=24, tN=38, kN=54, tF=-20, kF=34, nod=1))]
        return A
def _hang(f, a, b, e):
    """어깨에 걸쳐 앞으로 늘어진 동료의 팔"""
    d = (e - b) / np.hypot(*(e - b)); hand(GV, 'rest', 1.)(f, e, d, False); limb(f, [a, b, e], [(0, 3.4), (.4, 3.9), (.75, 4), (1, 3.5)], OV, folds=((.5, 1.1, .6, -.4, .05),), light=(.45, -.9), bend=5); n = V(-d[1], d[0]); r = 4.1
    shape(f, [tuple(e + n * r - d * 3), tuple(e - n * r - d * 3), tuple(e - n * r + d * 1.4), tuple(e + n * r + d * 1.4)], (GV[1], GV[3]), (GV[0], tuple(e - n * r - d * 3), tuple(e - n * r - d * 1.4), tuple(e + n * r - d * 1.4), tuple(e + n * r - d * 3)))
def _leg(f, hip, kn, an, far):
    """주인공의 허리를 감싼 동료의 다리"""
    d = an - kn; d /= np.hypot(*d) + 1e-6; n = V(d[1], -d[0]); w = lambda *P: [tuple(an + n * x + d * y) for x, y in P]; work_boot(f, w, far); limb(f, [hip, kn, an - d * 1], [(0, 5.4), (.4, 5.4), (.56, 4.8), (.8, 4.7), (1, 4.3)], OV, folds=((.46, 1.1, .54, -.5, .04), (.6, -1.1, .68, .4, .04)), far=far, bend=5)
def _back(f, x, y):
    """주인공의 등에 기댄 동료의 윗몸. (x, y) = 목덜미"""
    w = lambda *P: [(x + a, y + b) for a, b in P]
    shape(f, w((-7, 1), (0, -2), (10, 0), (13, 10), (10, 22), (5, 31), (-9, 32), (-14, 27), (-14, 14), (-11, 5)), (OV[1], OV[3]), (OV[2], *w((-20, 12), (-9, 11), (-9, 22), (-10, 36), (-20, 36))), (OV[0], *w((-8, 2), (0, -1), (-3, 5), (-9, 9))), (OV[2], *w((-12, 16), (2, 18), (2, 19.4), (-12, 17.6))))
    shape(f, w((-14.4, 21), (9, 23), (8, 26.4), (-14.6, 24.4)), (AP[1], AP[3])); shape(f, w((-3, 0), (.6, -1), (-5, 22), (-8.4, 21.6)), (AP[1], AP[3]))                                         # 앞치마 끈
    shape(f, w((-6, 1), (-3, -4), (6, -4), (7.4, .4), (4.6, 3), (-2, 4)), (SC[0], SC[2]), (SC[1], *w((-6, 1), (12, 1), (10, 6), (-4, 6))))
    _dent(f, x - 9.6, y + 29)
def _dent(f, x, y):
    """허리에 매단 찌그러진 용접면. (x, y) = 가운데"""
    w = lambda *P: [(x + a, y + b) for a, b in P]; m = w((-6.8, -6), (-2.4, -9), (4.6, -7.4), (6.6, -2), (5, 5), (0, 9), (-5, 6), (-7.4, 0))
    shape(f, m, ((91, 96, 108), INK), ((135, 141, 152), *w((-1.4, -9), (5.6, -8), (6.6, -3), (.6, -4))), ((60, 63, 74), *w((-11, -7), (-4.4, -9), (-2.4, 9), (-11, 9))), ((23, 48, 44), *w((-4.2, -2.6), (4.6, -1.4), (4.2, 1.4), (-4.6, .2))), ((47, 106, 94), *w((-1.4, -1.4), (.6, -1), (.6, 0), (-1.4, -.2))), ((24, 16, 32), *w((-4.4, -6.4), (-1.4, -4), (-2.4, -2.6), (-5.4, -5))))
