"""역의 존재들: 환승객 그림자(shade)와 승객(soul), 개찰원(gateman), 마지막 역장 야누스(janus)"""
import numpy as np
from pix import *
from sdf import Model, render, rot, V
from worker import sn, TAU, gait, lerp as _lerp

INK = '#0a0712'
def lerp(b, x, y, t):
    x, y = {**b, **x}, {**b, **y}; return {k: x[k] + (y[k] - x[k]) * t if isinstance(x[k], (int, float)) else x[k] for k in x}

def figure(q, s=1, slim=1):
    """몸 뼈대. s: 크기 배율. 뼈 위치 사전을 돌려준다."""
    hip = V(q.get('hx', 0), q['hy'], 0); L = np.radians(q['lean']); up = V(np.sin(L), np.cos(L), 0); fw = V(up[1], -up[0], 0); tw = np.radians(q['twist'])
    b = dict(hip=hip, up=up, fw=fw, side=V(-np.sin(tw), 0, np.cos(tw)), front=V(np.cos(tw), 0, np.sin(tw))); b['chest'] = hip + up * 11.4 * s; b['neck'] = hip + up * 16.4 * s
    ha = q['lean'] * .5 + q['head']; b['ha'] = ha; b['hu'] = V(np.sin(np.radians(ha)), np.cos(np.radians(ha)), 0); b['hf'] = V(b['hu'][1], -b['hu'][0], 0); b['hd'] = b['neck'] + b['hu'] * 5.6 * s + V(.6, 0, 0)
    for n, z, t, k in (('N', 1, 'tN', 'kN'), ('F', -1, 'tF', 'kF')):
        h = hip + V(0, 0, 2.4 * z * s * slim); kn = h + rot(q[t]) * 10.6 * s; an = kn + rot(q[t] - q[k]) * 9.8 * s; b['leg' + n] = (h, kn, an, q[t] - q[k])
        p = b['chest'] + up * 2.6 * s + b['side'] * 5.2 * z * s * slim; el = p + rot(q['s' + n]) * 7.8 * s + V(0, 0, z * .8); fa = rot(q['s' + n] + q['e' + n]); b['arm' + n] = (p, el, el + fa * 8 * s, fa)
    return b

# ───────── 환승객: 서류 가방을 든 퇴근길 승객 ─────────
PBASE = dict(hy=23.6, lean=6, twist=0, head=26, tN=-6, kN=2, tF=8, kF=5, sN=4, eN=8, sF=6, eF=10, yaw=36, toe=0, kind=0, pal=0)
def _pal(p):
    if p:   # 풀려난 승객: 색이 돌아온다
        return {'cloth': dict(ramp=['#3a3d52', '#5b6078', '#8b90a2'], th=[.25, .6], rim='#dcd8c0', fold=.8), 'low': dict(ramp=['#2b2c3e', '#45485e'], th=[.45]), 'skin': dict(ramp=['#8d8478', '#cbbda3', '#f0e6cc'], th=[.25, .6]), 'hair': dict(ramp=['#2f2a30', '#554a4c'], th=[.5]), 'bag': dict(ramp=['#5a3b28', '#8d6240', '#b98a5a'], th=[.3, .7]), 'shoe': dict(ramp=['#1b1822', '#3b3644'], th=[.5])}
    return {'cloth': dict(ramp=['#0f0b18', '#191427', '#282039'], th=[.35, .8], rim='#5d5288'), 'low': dict(ramp=['#0d0a15', '#161122'], th=[.6], rim='#4a4070'), 'skin': dict(ramp=['#1b1629', '#2b2440'], th=[.5], rim='#6d62a0'), 'hair': dict(ramp=['#0d0a15', '#191427'], th=[.6], rim='#5d5288'), 'bag': dict(ramp=['#120e1c', '#221a30'], th=[.5], rim='#5d5288'), 'shoe': dict(ramp=['#3b3358', '#6f639c', '#a99ed0'], th=[.3, .7])}

def passenger(o):
    q = {**PBASE, **o}; m = Model(); b = figure(q); k = q['kind']; up, hd, hu, hf = b['up'], b['hd'], b['hu'], b['hf']; P = lambda f, u, z=0: hd + hf * f + hu * u + V(0, 0, z)
    for i, n in enumerate('NF'):
        h, kn, an, a = b['leg' + n]; m.g = 1 + i; r = 2.7 if k != 1 else 2.1
        m.cone(h, kn, 3.1, r, 'low', .5); m.cone(kn, an, r, 2.1 if k != 1 else 1.7, 'low', .5); m.ball(an + V(0, -1.2, 0) + rot(a + 82) * 2.2, (3.7, 1.7, 2), 'shoe', ang=a - 8 + q['toe'])
    m.g = 5; m.cone(b['hip'], b['chest'], 4.2 if k != 2 else 4.8, 4.8 if k != 2 else 5.2, 'cloth', 1); m.ball(b['chest'] + up * 1.8, (4.2, 3.4, 5.8), 'cloth', 1.4)
    if k == 1: m.cone(b['hip'] + up * 2, b['hip'] + rot(-q['lean'] * .6) * 9, 4.4, 5.6, 'cloth', 1)       # 긴 외투
    else: m.cone(b['hip'] + up * 1, b['hip'] - up * 2.4, 4.4, 4.7, 'cloth', .6)
    m.g = 6; m.cone(b['neck'] - up, hd, 1.9, 1.9, 'skin'); m.ball(hd + hf * .3, (3.4, 4, 3.2), 'skin', ang=-b['ha'])
    if k == 0: m.ball(P(-.8, 1.4), (3.7, 3.3, 3.7), 'hair', ang=-b['ha'])
    elif k == 1: m.ball(P(-1, 1.2), (3.8, 3.7, 3.9), 'hair', ang=-b['ha']); m.cone(P(-2, 0), P(-2.6, -6.4), 3, 2.2, 'hair', .6)
    else: m.ball(P(-.2, 2.6), (5.2, .9, 5), 'hair', ang=-b['ha']); m.ball(P(-.4, 3.8), (3.6, 2.4, 3.5), 'hair', ang=-b['ha'])
    for i, n in enumerate('NF'):
        p, el, ha, fa = b['arm' + n]; m.g = 8 + i; m.cone(p, el, 2.5, 2.2, 'cloth', .5); m.cone(el, ha, 2.2, 1.8, 'cloth', .5); m.ball(ha + fa * .6, 1.6, 'skin')
        if n == 'N': m.g = 10; m.box(ha + V(.6, -6, .6), (6, 3.8, 1.5), 'bag', ang=q.get('bag', 0), rnd=.6); m.cone(ha + V(-1.4, -1.6, .6), ha + V(2.4, -1.6, .6), .5, .5, 'bag')
    return m, b

class shade:
    W, H, OX, OY = 72, 72, 34, 64; pal = 0; kinds = 3
    @classmethod
    def draw(c, o):
        m, b = passenger(o); return render(m, c.W, c.H, c.OX, c.OY, _pal(c.pal), yaw={**PBASE, **o}['yaw'], outline=INK, zmax=40, ss=2)[0], {}
    @classmethod
    def anims(c):
        A = {}
        for k in range(3):
            A[f'stand{k}'] = [dict(kind=k, hy=23.6 - .4 * (1 - np.cos(i / 4 * TAU)), head=26 + 2 * sn(i / 4 * TAU)) for i in range(4)]
            A[f'run{k}'] = [dict(f, kind=k, head=20, yaw=22, bag=14 * sn(i / 8 * TAU)) for i, f in enumerate(gait(8, 40, 74, 22, 34, eN=22, eF=50))]
            for f in A[f'run{k}']: f['hy'] += 1.8
        if c.pal:
            for k in range(3): A[f'walk{k}'] = [dict(f, kind=k, head=-4, lean=3, yaw=40) for f in gait(8, 22, 34, 4, 12, eN=10, eF=14)]; [f.update(hy=f['hy'] + 2) for f in A[f'walk{k}']]
        return A
class soul(shade): pal = 1

# ───────── 개찰원 ─────────
GMAT = {'coat': dict(ramp=['#1c2420', '#2e3b33', '#47584a', '#64775f'], th=[.22, .46, .84], rim='#93a184', fold=.7), 'low': dict(ramp=['#141a18', '#222c28', '#33403a'], th=[.3, .66], rim='#5d6d5a', fold=.7), 'skin': dict(ramp=['#343a40', '#59636a', '#87949a'], th=[.25, .62]),
        'cap': dict(ramp=['#161d1b', '#28332d', '#425044'], th=[.3, .7], rim='#7c8b70'), 'gold': dict(ramp=['#6b4d1e', '#b58a3c', '#ecc974'], th=[.3, .75]), 'pole': dict(ramp=['#7d2a22', '#c4432f', '#f07850'], th=[.28, .7]), 'pole2': dict(ramp=['#8b8878', '#cfcab4', '#fbf6e2'], th=[.28, .7]),
        'iron': dict(ramp=['#23272c', '#454d54', '#7a868c'], th=[.3, .7]), 'lamp': dict(ramp=['#0c0f0e', '#1a1f1d'], th=[.5]), 'shoe': dict(ramp=['#0e1110', '#262c2a'], th=[.5])}
GBASE = dict(hy=25, lean=8, twist=0, head=6, tN=-12, kN=4, tF=16, kF=10, sN=46, eN=46, sF=30, eF=60, pa=2, pl=0, yaw=40, px=0)
class gateman:
    W, H, OX, OY = 150, 112, 66, 98
    @staticmethod
    def draw(o):
        q = {**GBASE, **o}; m = Model(); b = figure(q, 1.12, 1.1); up, hd, hu, hf = b['up'], b['hd'], b['hu'], b['hf']; P = lambda f, u, z=0: hd + hf * f + hu * u + V(0, 0, z)
        for i, n in enumerate('NF'):
            h, kn, an, a = b['leg' + n]; m.g = 1 + i; m.cone(h, kn, 3.8, 3, 'low', .6); m.cone(kn, an, 3, 2.7, 'low', .6); m.ball(an + V(0, -1.5, 0) + rot(a + 82) * 2.6, (4.4, 2.1, 2.6), 'shoe', ang=a - 8)
        m.g = 5; m.cone(b['hip'] - up * 2, b['chest'], 5.6, 6.2, 'coat', 1.2); m.ball(b['chest'] + up * 2.4, (5.4, 4.2, 7.4), 'coat', 1.6); m.ball(b['hip'] + up * 4.4, (6.3, 1.2, 6.4), 'iron', ang=-q['lean'])
        m.box(b['chest'] + b['front'] * 5.6 + b['side'] * -.6 + up * .4, (1.4, 2.6, 2.6), 'lamp', ang=-q['lean'], rnd=.6)
        for z in (1, -1): m.ball(b['chest'] + up * 4.4 + b['side'] * 6.2 * z, (2.6, .9, 2.2), 'gold')
        m.g = 6; m.cone(b['neck'] - up, hd, 2.6, 2.5, 'skin'); m.ball(hd + hf * .4, (4.2, 4.9, 3.9), 'skin', ang=-b['ha']); m.ball(P(-.4, 3.6), (5, 2.6, 4.8), 'cap', ang=-b['ha']); m.cone(P(-1, 5), P(0, 5.6), 5.2, 4.6, 'cap', .6); m.cone(P(3.4, 2.2), P(6.6, 1), 1.6, 1.1, 'iron'); m.ball(P(4.2, 4, .4), 1.1, 'gold')
        pd = rot(q['pa'] + 180); hN = b['armN'][2]; hF = b['armF'][2]; c = (hN + hF) / 2 + V(q['px'], 0, 3) + pd * q['pl']
        m.g = 12                                                                      # 사람 키만 한 차단봉
        for i in range(9): a, e = c + pd * (-26 + i * 6), c + pd * (-20 + i * 6); m.cone(a, e, 1.7, 1.7, 'pole' if i % 2 else 'pole2')
        m.cone(c + pd * -29, c + pd * -26, 2.6, 2.6, 'iron'); m.ball(c + pd * 29, 2.4, 'iron')
        for i, n in enumerate('NF'):
            p, el, ha, fa = b['arm' + n]; m.g = 8 + i; m.cone(p, el, 3.4, 3, 'coat', .6); m.cone(el, ha, 3, 2.6, 'coat', .6); m.ball(ha + fa * 1, 2.3, 'skin')
        img, proj, at = render(m, gateman.W, gateman.H, gateman.OX, gateman.OY, GMAT, yaw=q['yaw'], outline=INK, zmax=60, ss=2, info=True)
        r = lambda p: [round(proj(p)[0] - gateman.OX, 1), round(proj(p)[1] - gateman.OY, 1)]
        return img, dict(lamp=r(b['chest'] + b['front'] * 7 + b['side'] * -.6 + up * .4), tip=r(c + pd * 28))
    @staticmethod
    def anims():
        A = {}; L = lambda a, b, t: lerp(GBASE, a, b, t)
        A['idle'] = [dict(hy=25 - .5 * (1 - np.cos(i / 4 * TAU))) for i in range(4)]
        A['walk'] = [dict(f, sN=46, eN=46, sF=30, eF=60) for f in gait(8, 22, 36, 9, 0)]; [f.update(hy=f['hy'] + 4) for f in A['walk']]
        gd = dict(lean=12, sN=78, eN=14, sF=64, eF=30, tN=-20, kN=4, tF=30, kF=24, hy=23.4, pa=0, px=3); A['guard'] = [L({}, gd, .6), gd, dict(gd, lean=13)]
        w = dict(lean=-12, twist=-26, sN=168, eN=20, sF=140, eF=30, tN=-16, kN=8, tF=22, kF=30, hy=24.6, pa=-46, pl=10, head=-4); A['wind'] = [L({}, w, .5), w, dict(w, lean=-15, pa=-52)]
        h = dict(lean=34, twist=20, sN=66, eN=8, sF=52, eF=16, tN=-34, kN=8, tF=54, kF=58, hy=20, pa=104, pl=12, head=-16); A['swing'] = [L(w, h, .55), h]; A['stuck'] = [dict(h, pa=112, lean=36), dict(h, pa=112, lean=30, sN=58, twist=12), dict(h, pa=110, lean=26, sN=62)]
        A['hurt'] = [dict(lean=-18, head=-14, tN=20, kN=16, tF=2, kF=28, sN=40, eN=40, sF=70, eF=30, pa=30)]
        return A

# ───────── 마지막 역장, 야누스: 얼굴이 앞뒤로 둘 ─────────
JMAT = {'coat': dict(ramp=['#120f22', '#1f1b38', '#312c54', '#4a4478'], th=[.22, .46, .86], rim='#7d74a8', fold=.66), 'low': dict(ramp=['#0e0b1a', '#1a1630', '#282345'], th=[.3, .7], rim='#4a4478', fold=.6), 'marb': dict(ramp=['#5b5a66', '#96959c', '#cfccc6', '#f6f2e6'], th=[.18, .4, .76]),
        'gold': dict(ramp=['#6b4d1e', '#b58a3c', '#f2cf6e', '#fff3c0'], th=[.25, .6, .9]), 'cap': dict(ramp=['#120f22', '#231f3e', '#3b3564'], th=[.3, .7], rim='#7d74a8'), 'iron': dict(ramp=['#262a33', '#4d5663', '#8b98a4', '#dbe4e6'], th=[.25, .55, .88]), 'shirt': dict(ramp=['#8b8a92', '#d6d3cc'], th=[.45]), 'shoe': dict(ramp=['#0c0a14', '#2a2638'], th=[.55]), 'glove': dict(ramp=['#8b8a92', '#cfccc6', '#f6f2e6'], th=[.25, .6])}
JBASE = dict(hy=40, lean=2, twist=0, head=0, tN=-7, kN=2, tF=9, kF=5, sN=6, eN=22, sF=4, eF=20, yaw=24, tail=0, jaw=10, pinch=0, ta=20, back=1)
class janus:
    W, H, OX, OY = 190, 132, 92, 122
    @staticmethod
    def draw(o):
        q = {**JBASE, **o}; m = Model(); S = 1.62; b = figure(q, S, .86); up, hd, hu, hf = b['up'], b['hd'] + b['hu'] * -1, b['hu'], b['hf']; P = lambda f, u, z=0: hd + hf * f + hu * u + V(0, 0, z)
        for i, n in enumerate('NF'):
            h, kn, an, a = b['leg' + n]; m.g = 1 + i; m.cone(h, kn, 4.8, 3.8, 'low', .8); m.cone(kn, an, 3.8, 3.1, 'low', .8); m.ball(an + V(0, -1.6, 0) + rot(a + 82) * 3.4, (5.8, 2.4, 2.9), 'shoe', ang=a - 8)
        m.g = 5; m.cone(b['hip'], b['chest'], 6.2, 7.6, 'coat', 1.6); m.ball(b['chest'] + up * 3.6, (6.6, 5, 9.4), 'coat', 2)
        for z in (2.6, -2.6): m.cone(b['hip'] + up * 3 + V(0, 0, z), b['hip'] + rot(q['tail'] - 4) * 24 + V(0, 0, z * 1.5), 6, 6.6, 'coat', 1.6)          # 긴 제복 자락
        m.ball(b['hip'] + up * 4.6, (7, 1.3, 7), 'gold', ang=-q['lean'])
        m.cone(b['chest'] + up * 5 + b['front'] * 5.2, b['chest'] + b['front'] * 7, 1.8, 1, 'shirt')
        for i in range(4): m.ball(b['hip'] + up * (7.6 + i * 3.6) + b['front'] * (6.2 + i * .45) + b['side'] * 2, .95, 'gold')
        for z in (1, -1): m.ball(b['chest'] + up * 6 + b['side'] * 7.8 * z, (3.6, 1.2, 3), 'gold')
        m.g = 6; m.cone(b['neck'] - up * 2, hd, 3.2, 3.2, 'marb'); m.ball(hd, (5.6, 6.6, 5), 'marb', ang=-b['ha'])
        for f in (1, -1):                                                                                                                                 # 앞 얼굴과 뒤통수의 얼굴
            m.cone(P(5 * f, 1.4), P(7.2 * f, -1), 1, 1.5, 'marb'); m.ball(P(4.6 * f, 2.2), (1.8, .8, 4), 'marb', ang=-b['ha']); m.ball(P(4 * f, -4.6), (2.6, 2.6, 3.2), 'marb', .8); m.cone(P(4.9 * f, -2.2), P(5.8 * f, -2.7), .9, .8, 'iron')
            m.cone(P(5 * f, 4.2), P(10 * f, 3), 1.9, 1.1, 'shoe')
        m.ball(P(0, 5.4), (6.8, 2.2, 6), 'gold', ang=-b['ha']); m.ball(P(0, 7.6), (7.8, 2.6, 7), 'cap', ang=-b['ha']); m.ball(P(6.4, 7, 0), 1.5, 'gold'); m.ball(P(-6.4, 7, 0), 1.5, 'gold')
        for i, n in enumerate('NF'):
            p, el, ha, fa = b['arm' + n]; m.g = 8 + i; m.cone(p, el, 4, 3.5, 'coat', .8); m.cone(el, ha, 3.5, 3.1, 'coat', .8); m.cone(ha - fa * 1, ha, 3.5, 3.5, 'gold'); m.ball(ha + fa * 2, 2.8, 'glove')
            if n == 'N' and q['pinch'] < 2:                                                                                                               # 검표 집게
                m.g = 12; t = rot(q['ta']); w = V(-t[1], t[0], 0); c = ha + fa * 2; j = np.radians(q['jaw'])
                m.ball(c + t * 9, 2.4, 'gold')
                for sg in (1, -1): d = t * np.cos(j * .5) + w * np.sin(j * .5) * sg; m.cone(c + w * sg * 2.2 * (1 + q['jaw'] / 40), c + t * 9, 1.4, 1.5, 'iron'); m.cone(c + t * 9, c + t * 9 + d * 15, 2.6, 1.9, 'iron'); m.ball(c + t * 9 + d * 15, 2.5, 'iron')
        img, proj, at = render(m, janus.W, janus.H, janus.OX, janus.OY, JMAT, yaw=q['yaw'], outline=INK, zmax=80, ss=2, info=True)
        rr = lambda p: [round(proj(p)[0] - janus.OX, 1), round(proj(p)[1] - janus.OY, 1)]
        t = rot(q['ta']); c = b['armN'][2] + b['armN'][3] * 2
        return img, dict(eyeF=rr(P(5.6, .6, 1)), eyeB=rr(P(-5.6, .6, 1)), tip=rr(c + t * 24), hand=rr(b['armF'][2]))
    @staticmethod
    def anims():
        A = {}; L = lambda a, b, t: lerp(JBASE, a, b, t)
        A['idle'] = [dict(hy=40 - .7 * (1 - np.cos(i / 6 * TAU)), sN=6 + 2 * sn(i / 6 * TAU), tail=1.5 * sn(i / 6 * TAU)) for i in range(6)]
        A['walk'] = [dict(f, sN=10, eN=24, tail=-10 + 4 * sn(i / 8 * TAU * 2), lean=6) for i, f in enumerate(gait(8, 22, 30, 6, 12, eF=18))]; [f.update(hy=f['hy'] + 18.6) for f in A['walk']]
        up_ = dict(sN=128, eN=24, ta=150, jaw=46, lean=0, head=-4); A['ticket'] = [L({}, up_, .6), up_, dict(up_, jaw=4), dict(up_, jaw=4)]                # 표를 끊는다
        w = dict(lean=-10, twist=-24, sN=-60, eN=-30, ta=-70, jaw=52, tN=-14, kN=8, tF=20, kF=24, hy=38.6, sF=50, eF=30, tail=8); A['wind'] = [L({}, w, .5), w, dict(w, lean=-12)]
        s1 = dict(lean=22, twist=22, sN=84, eN=4, ta=88, jaw=50, tN=-34, kN=10, tF=46, kF=44, hy=34, sF=-40, eF=30, tail=-26, head=-10); A['snip'] = [L(w, s1, .6), s1, dict(s1, jaw=2), dict(s1, jaw=2, lean=20)]
        A['stuck'] = [dict(s1, sN=58, ta=48, jaw=2, lean=30, hy=32, head=-6), dict(s1, sN=62, ta=48, jaw=2, lean=26, hy=33, head=-10)]
        ar = dict(sN=-96, eN=-6, sF=96, eF=6, ta=-100, jaw=20, lean=0, yaw=16); A['arms'] = [L({}, ar, .4), L({}, ar, .8), ar, dict(ar, hy=39.4)]            # 두 팔을 벌린다
        A['punchF'] = [dict(ar, sF=60, eF=60), dict(ar, sF=96, eF=0, lean=10, twist=14)]; A['punchB'] = [dict(ar, sF=60, eF=60, pinch=0), dict(ar, sN=-96, eN=0, lean=-10)]
        A['daze'] = [dict(lean=-14, head=18, sN=-34, eN=20, sF=60, eF=60, tN=-20, kN=20, tF=24, kF=40, hy=36, ta=-10, jaw=30, tail=6), dict(lean=-8, head=-20, sN=-24, eN=20, sF=70, eF=70, tN=-20, kN=24, tF=24, kF=44, hy=35.4, ta=-10, jaw=30, tail=2)]
        A['hurt'] = [dict(lean=-20, head=-12, sN=50, eN=40, sF=70, eF=40, tN=-10, kN=20, tF=20, kF=30, hy=38, ta=60, jaw=30, tail=14)]
        cnt = dict(pinch=2, sF=118, eF=24, sN=40, eN=60, lean=-4, tN=-16, kN=14, tF=20, kF=34, hy=37); A['count'] = [cnt, dict(cnt, sN=52, eN=48), dict(cnt, sN=46, eN=56, head=6)]; A['turn'] = [dict(cnt, head=0, lean=-10, twist=-30, yaw=60)]
        A['kneel'] = [dict(pinch=2, hy=26, lean=14, head=20, tN=-30, kN=88, tF=80, kF=100, sN=20, eN=30, sF=30, eF=20, tail=-20)]
        return A
