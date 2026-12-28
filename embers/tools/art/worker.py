"""정비공 두 사람: 주인공(hero)과 동료(mate). 주인공의 색과 비율은 원화 ref_hero.png(47x91)에서 뽑았다."""
import numpy as np
from pix import *
from sdf import Model, render, rot, V

W, H, OX, OY = 104, 88, 48, 80      # 프레임 크기와 발 위치
INK = '#110919'
MATS = {
    'coat': dict(ramp=['#2b2640', '#393550', '#4c5470', '#647396'], th=[.2, .4, .86], rim='#77849c', fold=.62),
    'pants': dict(ramp=['#180f27', '#241c36', '#37334d', '#474564'], th=[.2, .42, .9], rim='#4c5470', fold=.5),
    'patch': dict(ramp=['#3b2d2f', '#5c4d4a', '#86736a'], th=[.28, .6], rim='#a08d80'),
    'glove': dict(ramp=['#3b2019', '#6b3826', '#96573a'], th=[.3, .68]),
    'mask': dict(ramp=['#2a2326', '#453c41', '#625c5f', '#8d888a'], th=[.2, .5, .86], rim='#77747a'),
    'visor': dict(ramp=['#071416', '#0c2226'], th=[.5]),
    'dark': dict(ramp=['#160d24', '#2b212d'], th=[.55]),
    'hair': dict(ramp=['#9a9aae', '#c4c2d4', '#ffffff'], th=[.1, .34], line='#8a8a9e'),
    'belt': dict(ramp=['#4a3414', '#7d5a22'], th=[.45]),
    'gold': dict(ramp=['#8a6424', '#c79642', '#f0cd78'], th=[.3, .8]),
    'boot': dict(ramp=['#1c1a1d', '#3b2d2f', '#5c4a42'], th=[.3, .65]),
    'toe': dict(ramp=['#45474b', '#7a7a78', '#cfcdc8'], th=[.3, .75]),
    'steel': dict(ramp=['#34424c', '#5f7480', '#a3b8bd', '#eef6ee'], th=[.22, .5, .84]),
    # 동료
    'vest': dict(ramp=['#4f5a24', '#8b9a34', '#c6cf5c'], th=[.28, .62], rim='#dfe39a'),
    'tape': dict(ramp=['#8d9a9c', '#dfe6da'], th=[.4]),
    'skin': dict(ramp=['#55616e', '#8b9a9e', '#bfcac4'], th=[.25, .55], rim='#dfe6da'),
    'cap': dict(ramp=['#1d2036', '#2f3553', '#4a5476'], th=[.3, .66], rim='#77849c'),
    'brow': dict(ramp=['#1a1722', '#2d2834'], th=[.5]),
}
BASE = dict(hx=0, hy=22, lean=3, twist=0, head=0, tN=8, kN=7, tF=-9, kF=5, sN=4, eN=14, sF=4, eF=16, oN=.8, oF=.8, hem=0, coil=1, yaw=46)

def body(o, who):
    q = {**BASE, **o}; m = Model(); hero = who == 'hero'
    hip = V(q['hx'], q['hy'] + 2.6, 0); L = np.radians(q['lean']); up = V(np.sin(L), np.cos(L), 0); fw = V(up[1], -up[0], 0)
    chest = hip + up * 11.6; neck = hip + up * 16.8; tw = np.radians(q['twist']); side = V(-np.sin(tw), 0, np.cos(tw)); front = V(np.cos(tw), 0, np.sin(tw)); out = {}
    yr = np.radians(q['yaw']); vr = V(np.cos(yr), 0, -np.sin(yr))      # 화면 오른쪽 방향
    # 다리: 통 넓은 작업복 바지
    for s, t, k in ((1, 'tN', 'kN'), (-1, 'tF', 'kF')):
        m.g = 2 + s
        h = hip + V(0, .6, 2.8 * s); kn = h + rot(q[t]) * 10.8; an = kn + rot(q[t] - q[k]) * 9.8; ft = rot(q[t] - q[k] + 82)
        m.cone(h, kn, 3.7, 3.3, 'pants', .8); m.cone(kn, kn * .15 + an * .85, 3.3, 3.3, 'pants', .8)
        m.cone(kn * .25 + an * .75, an, 2.5, 2.6, 'boot'); fa_ = q[t] - q[k]; m.ball(an + V(0, -1.4, 0) + ft * .6, (3.4, 1.9, 2.5), 'boot', ang=fa_ - 8); m.ball(an + V(0, -1.3, 0) + ft * 3.6, (3.1, 2.1, 2.7), 'toe', ang=fa_ - 8)
    # 품이 큰 웃옷
    m.g = 5
    b0 = hip + up * .6 - fw * q['hem'] * .5
    m.cone(b0, hip + up * 6.6, 5, 5, 'coat', 1.4); m.cone(hip + up * 6.6, chest, 5, 5.5, 'coat', 1.4); m.ball(chest + up * 2, (4.9, 3.8, 6.8), 'coat', 1.6)
    if q['hem']: m.cone(b0, b0 - fw * q['hem'] + up * -.6, 5.2, 4.2, 'coat', 1.5)
    m.ball(hip + up * 5.6, (5.7, 1.25, 5.8), 'belt', ang=-q['lean'])
    if hero: m.box(hip + up * 5.6 + front * 5.4 + side * .4, (1.1, 1.6, 1.7), 'gold', rnd=.4)
    else:
        m.cone(chest - up * 4, chest + up * 1.6, 5.7, 5.9, 'vest', 1); m.ball(chest - up * 3.2, (6.5, 1.1, 6.6), 'tape', ang=-q['lean']); m.ball(chest + up * .6, (6.6, .9, 6.7), 'tape', ang=-q['lean'])
    m.cone(neck - up * 1.8 - fw * .6, neck + up * 1.2, 4.3, 3.7, 'coat', .8)              # 세운 깃
    # 머리
    m.g = 6; ha = q['lean'] * .45 + q['head']; hu = V(np.sin(np.radians(ha)), np.cos(np.radians(ha)), 0); hf = V(hu[1], -hu[0], 0); hd = neck + hu * 6 + V(.6, 0, 0); P = lambda f, u, z=0: hd + hf * f + hu * u + V(0, 0, z)
    m.cone(neck, hd, 2.6, 2.6, 'dark' if hero else 'skin')
    if hero:
        m.ball(P(-1.2, 0), (4.2, 4.4, 4.1), 'dark', ang=-ha); m.cone(P(-2, .8, 3.6), P(-3.4, 2, 4.6), 1.1, .7, 'patch')
        m.box(P(1.9, -.3), (3, 4.7, 3.7), 'mask', ang=-ha, rnd=2); m.box(P(2.4, 3.2), (2.8, 1.3, 3.8), 'mask', ang=-ha, rnd=1)
        m.box(P(4.3, .5, 0), (.9, 1.35, 3.5), 'visor', ang=-ha, rnd=.3)
        ht = np.radians(ha); r2 = vr * np.cos(ht) - V(0, 1, 0) * np.sin(ht) * (1 if vr[0] >= 0 else -1); u2 = V(0, 1, 0) * np.cos(ht) + vr * np.sin(ht); S = lambda x, u, z=0: hd + r2 * x + u2 * u + V(vr[2] * -1, 0, vr[0]) * z
        for a, b, r in (((-3, 1), (-8.4, 5.4), 2.2), ((-3, 2.4), (-6.4, 9.2), 2.3), ((-1.6, 3.4), (-3, 12.4), 2.4), ((.2, 3.8), (1.4, 14.6), 2.5), ((2.4, 3.6), (4.6, 10.8), 2.1), ((3.4, 3.2), (7.4, 9), 1.9), ((3.6, 2.6), (8, 5), 1.5), ((-3.2, .4), (-6, 1.4), 1.8)):
            m.cone(S(*a, 1), S(*b, 1.6), r, .35, 'hair', .35)
        m.ball(S(-.4, 3.4), (4.4, 2.2, 4.4), 'hair', .8)
    else:
        m.ball(P(.4, 0), (4, 4.6, 3.7), 'skin', ang=-ha); m.cone(P(4, .2), P(5, -.8), .7, .9, 'skin'); m.ball(P(-1.6, .6), (3.4, 3.6, 3.9), 'brow', ang=-ha)
        m.ball(P(-.4, 3.2), (4.6, 2.7, 4.3), 'cap', ang=-ha); m.cone(P(3, 2.3), P(7, 1.7), 1.5, .8, 'cap')
    # 팔: 부푼 소매 → 걷은 단 → 가죽 장갑
    sh = chest + up * 3
    for s, a, e, ol, nm in ((1, 'sN', 'eN', 'oN', 'near'), (-1, 'sF', 'eF', 'oF', 'far')):
        m.g = 8 + s; p = sh + side * 6 * s; z = V(0, 0, s * q[ol]); el = p + (rot(q[a]) + z * .35) * 8; fa = rot(q[a] + q[e]); wr = el + fa * 5.6 + z * .5; ha_ = wr + fa * 3.2
        m.cone(p, el, 3.3, 3.5, 'coat', 1); m.cone(p - rot(q[a]) * .6 + side * s * 1.3, p + rot(q[a]) * 1.6 + side * s * 1.5, 2.7, 2.8, 'patch'); m.cone(el, wr - fa * 1.6, 3.5, 3.4, 'coat', .8)
        m.cone(wr - fa * .6, wr + fa * .5, 3.3, 3.2, 'patch'); m.cone(wr + fa * 1.6, ha_, 2.3, 2.6, 'glove' if hero else 'skin')
        if hero and s > 0 and q['coil']:                                                    # 손목에 감긴 쇠뱀
            for i in range(14):
                an_ = i * 1.05; c = wr + fa * (-.8 + i * .2); n1 = V(-fa[1], fa[0], 0); m.ball(c + n1 * np.cos(an_) * 3.5 + V(0, 0, 1) * np.sin(an_) * 3.5, .85, 'steel')
        out[nm] = ha_ + fa * 1.5
    out['chest'] = chest; out['up'] = up; out['front'] = front; out['head'] = hd; out['hf'] = hf; out['hu'] = hu; return m, out

def draw_as(who, o):
    m, pts = body(o, who); yw = {**BASE, **o}['yaw']; img, proj, at = render(m, W, H, OX, OY, MATS, yaw=yw, outline=INK, zmax=50, info=True)
    if who == 'hero':
        c = proj(pts['head'] + pts['hf'] * 5.2 + pts['hu'] * .5); u = proj(pts['head'] + pts['hf'] * 5.2 + pts['hu'] * 1.5); tilt = np.arctan2(u[0] - c[0], c[1] - u[1])
        for k in (-2, 0, 2):                                                                # 가면 속 불빛 세 점
            x, y = int(round(c[0] - .5 + k * np.cos(tilt))), int(round(c[1] - .5 + k * np.sin(tilt)))
            if at(x, y) in ('visor', 'mask'): img[y, x] = (*rgb('#2fc9b4'), 255)
        for k in (9.4, 5, .8, -3.4, -9.6):                                                  # 단추
            x, y = proj(pts['chest'] + pts['up'] * (k - 5) + pts['front'] * 6.2); x, y = int(x), int(y)
            if at(x, y) == 'coat': img[y, x] = (*rgb('#cfccc4'), 255); img[y + 1, x] = (*rgb('#2b2640'), 255) if at(x, y + 1) == 'coat' else img[y + 1, x]
    else:
        x, y = map(int, proj(pts['head'] + pts['hf'] * 3.8 + pts['hu'] * .4 + V(0, 0, 1.6)))
        if img[y, x, 3]: img[y, x] = (*rgb('#1a1722'), 255); img[y + 1, x] = (*rgb('#55616e'), 255)
    return img, {k: [round(proj(pts[k])[0] - OX, 1), round(proj(pts[k])[1] - OY, 1)] for k in ('near', 'far', 'head')}

def lerp(a, b, t):
    a, b = {**BASE, **a}, {**BASE, **b}
    return {k: a[k] + (b.get(k, a[k]) - a[k]) * t for k in a}

sn = lambda x: float(np.sin(x)); TAU = 6.2832
def stand(n, **kw): return [dict(tN=-13, kN=3, tF=19, kF=13, oN=2.4, oF=2, hy=22 - .5 * (1 - np.cos(i / n * TAU)), lean=3 + .8 * sn(i / n * TAU), sN=3 + 2 * sn(i / n * TAU), sF=4 + 2 * sn(i / n * TAU), **kw) for i in range(n)]
def gait(n, amp, knee, lean, arm, **kw):
    r = []
    for i in range(n):
        f = i / n * TAU; leg = lambda p: (8 + amp * sn(p), 8 + knee * max(0, np.cos(p + .35)) ** 1.1); (tN, kN), (tF, kF) = leg(f), leg(f + 3.1416)
        r.append(dict(hy=21 - amp * .035 + 1.6 * amp / 44 * abs(sn(f + .5)), lean=lean, tN=tN, kN=kN, tF=tF, kF=kF, sN=6 - arm * sn(f), sF=6 + arm * sn(f), twist=arm * .22 * sn(f), **kw))
    return r

class hero:
    W, H, OX, OY = W, H, OX, OY
    draw = staticmethod(lambda o: draw_as('hero', o))
    @staticmethod
    def anims():
        A = {}; A['idle'] = stand(6)
        A['run'] = [dict(f, yaw=36, eN=62, eF=62, hem=1.4 + .8 * sn(i / 8 * TAU * 2), head=-12) for i, f in enumerate(gait(8, 42, 82, 21, 44))]
        A['walk'] = gait(8, 22, 34, 5, 16, eN=18, eF=18)
        A['jump'] = [dict(hy=22, lean=9, tN=46, kN=74, tF=-14, kF=22, sN=-46, eN=40, sF=62, eF=60, head=-8, hem=-.6), dict(hy=22, lean=7, tN=52, kN=88, tF=4, kF=46, sN=-34, eN=44, sF=44, eF=60, head=-4, hem=.4)]
        A['fall'] = [dict(hy=22, lean=4, tN=42, kN=66, tF=-6, kF=34, sN=-72, eN=-20, sF=78, eF=30, hem=1.6, head=6), dict(hy=22, lean=6, tN=36, kN=56, tF=-10, kF=30, sN=-80, eN=-24, sF=84, eF=24, hem=2, head=8)]
        A['flip'] = [dict(hy=22, lean=36, tN=94, kN=116, tF=74, kF=106, sN=40, eN=60, sF=58, eF=60, head=14)]
        A['land'] = [dict(hy=14.6, lean=26, tN=66, kN=100, tF=8, kF=76, sN=-40, eN=30, sF=40, eF=30, head=-14, hem=1.6), dict(hy=18.6, lean=15, tN=42, kN=62, tF=-4, kF=38, sN=-20, eN=24, sF=22, eF=26, head=-8)]
        A['dash'] = [dict(hy=16.6, lean=50, head=-34, tN=70, kN=72, tF=-50, kF=18, sN=-60, eN=20, sF=58, eF=40, hem=3), dict(hy=16, lean=56, head=-38, tN=62, kN=80, tF=-58, kF=14, sN=-68, eN=14, sF=66, eF=34, hem=3.6)]
        A['wall'] = [dict(hy=21, lean=-5, tN=50, kN=88, tF=20, kF=56, sN=-16, eN=30, sF=122, eF=12, head=10, hem=1, hx=1)]
        A['swing'] = [dict(hy=22, lean=14 + d, tN=28 + d * 1.3, kN=46, tF=2 + d * 1.5, kF=28, sN=152, eN=8, sF=-34 + d, eF=30, hem=1 + abs(d) * .05, head=-6, coil=0) for d in (-22, 0, 24)]
        A['throw'] = [dict(lean=12, twist=24, sN=94, eN=4, sF=-36, eF=36, tN=26, kN=24, tF=-24, kF=8, hy=20.6, hem=1, coil=0)]
        c = dict(coil=0)
        w1 = dict(c, lean=-5, twist=-30, sN=-104, eN=-34, tN=18, kN=20, tF=-14, kF=16, hy=20.8, sF=44, eF=44)
        w1b = dict(c, lean=22, twist=30, sN=80, eN=8, tN=42, kN=42, tF=-34, kF=6, hy=18.6, sF=-40, eF=36, hem=1.6); w1c = dict(c, lean=20, twist=26, sN=44, eN=10, tN=40, kN=42, tF=-32, kF=8, hy=18.8, sF=-34, eF=36, hem=1)
        A['atk1'] = [lerp({}, w1, .7), w1, lerp(w1, w1b, .75), w1b, w1c]
        w2 = dict(c, lean=20, twist=34, sN=14, eN=-10, tN=40, kN=44, tF=-30, kF=10, hy=18.6, sF=-20, eF=44); w2b = dict(c, lean=3, twist=-30, sN=128, eN=14, tN=30, kN=24, tF=-26, kF=10, hy=20.8, sF=-28, eF=44, hem=1.8); w2c = dict(c, lean=0, twist=-26, sN=152, eN=20, tN=26, kN=20, tF=-22, kF=10, hy=21, sF=-20, eF=44, hem=1)
        A['atk2'] = [w2, lerp(w2, w2b, .6), w2b, w2c]
        w3 = dict(c, lean=-14, twist=-30, sN=178, eN=34, tN=36, kN=60, tF=-18, kF=18, hy=22, sF=140, eF=30); w3b = dict(c, lean=38, twist=26, sN=70, eN=6, tN=68, kN=80, tF=-44, kF=8, hy=15.4, sF=30, eF=36, hem=2.6, head=-16); w3c = dict(c, lean=36, twist=22, sN=50, eN=6, tN=66, kN=80, tF=-42, kF=10, hy=15.2, sF=24, eF=36, hem=1.6, head=-16)
        A['atk3'] = [lerp({}, w3, .8), w3, lerp(w3, w3b, .7), w3b, w3c, lerp(w3c, {}, .45)]
        a1 = dict(c, hy=22, tN=48, kN=84, tF=6, kF=54, lean=-4, twist=-30, sN=-120, eN=-24, sF=50, eF=44); a2 = dict(c, hy=22, tN=36, kN=70, tF=-20, kF=50, lean=28, twist=34, sN=72, eN=6, sF=-50, eF=24, hem=2)
        A['air'] = [a1, lerp(a1, a2, .7), a2, lerp(a2, dict(hy=22, sN=10, coil=0), .4)]
        A['hurt'] = [dict(hy=20.4, lean=-22, head=-14, tN=30, kN=20, tF=2, kF=30, sN=50, eN=44, sF=60, eF=50, hem=-1)]
        A['down'] = [dict(hy=13.6, lean=20, head=20, tN=84, kN=106, tF=0, kF=90, sN=20, eN=14, sF=30, eF=14), dict(hy=11.4, lean=44, head=28, tN=88, kN=122, tF=-6, kF=86, sN=30, eN=14, sF=40, eF=10)]
        g = dict(lean=2, sN=3, sF=128, eF=26, head=-2); A['wave'] = [lerp({}, g, .55), g, dict(g, sF=132, eF=44), dict(g, sF=126, eF=12)]     # 손을 들어 인사
        A['use'] = [dict(lean=7, sF=70, eF=26, sN=8, tN=12, head=6), dict(lean=9, sF=78, eF=18, sN=10, tN=14, head=8)]
        A['pull'] = [dict(lean=4, sN=118, eN=20, sF=112, eF=26, tN=18, kN=12, tF=-14, kF=8), dict(lean=22, sN=52, eN=30, sF=48, eF=34, tN=40, kN=46, tF=-20, kF=14, hy=18.6, head=-8)]
        return A

class mate:
    W, H, OX, OY = W, H, OX, OY
    draw = staticmethod(lambda o: draw_as('mate', o))
    @staticmethod
    def anims():
        A = {'idle': stand(4), 'walk': gait(8, 24, 36, 6, 20, eN=16, eF=16)}
        A['tap'] = [dict(sN=60, eN=30, lean=5), dict(sN=84, eN=16, lean=7), dict(sN=76, eN=12, lean=8)]
        A['point'] = [dict(sN=62, eN=40), dict(sN=112, eN=6, lean=2, head=-6)]
        A['look'] = [dict(yaw=70, lean=1, tN=8, tF=-10)]
        return A
