"""적: 대리석 경호원(guard), 올빼미 감시 드론(owl)"""
import numpy as np
from pix import *
from sdf import Model, render, rot, V

# ───────── 대리석 경호원: 검은 양복을 입은 석상 ─────────
W, H, OX, OY = 80, 64, 36, 58
MARB = dict(ramp=M[1:5], th=[.2, .42, .74], rim='#6fa39a')
MATS = {
    'suit': dict(ramp=['#171a28', '#262b3f', '#3b4259', '#59627d'], th=[.25, .55, .86], rim='#4b877c'),
    'shirt': dict(ramp=M[2:5], th=[.3, .6]),
    'tie': dict(ramp=G[2:5], th=[.3, .65]),
    'marble': dict(ramp=M[2:6], th=[.12, .3, .8]),
    'hair': dict(ramp=M[0:3], th=[.3, .72]),
    'laurel': dict(ramp=G[2:5], th=[.3, .6]),
    'shoe': dict(ramp=['#0c0d14', '#1f2230'], th=[.6]),
    'rod': dict(ramp=['#1b1e29', '#3b4356', '#6b7690'], th=[.3, .7]),
    'volt': dict(ramp=['#dca233', '#f7d264', '#fffbe0'], glow=True),
}
BASE = dict(hx=0, hy=17.5, lean=4, twist=0, head=0, tN=8, kN=6, tF=-8, kF=4, sN=8, eN=34, sF=-6, eF=16, w=64, volt=0)

def guard(o):
    q = {**BASE, **o}; m = Model()
    hip = V(q['hx'], q['hy'], 0); L = np.radians(q['lean']); up = V(np.sin(L), np.cos(L), 0); fw = V(up[1], -up[0], 0)
    chest = hip + up * 9; neck = hip + up * 13.4; tw = np.radians(q['twist']); side = V(-np.sin(tw), 0, np.cos(tw)); front = V(np.cos(tw), 0, np.sin(tw))
    for s, t, k in ((1, 'tN', 'kN'), (-1, 'tF', 'kF')):
        h = hip + V(0, 0, 2.4 * s); kn = h + rot(q[t]) * 8; an = kn + rot(q[t] - q[k]) * 7.6
        m.cone(h, kn, 3.1, 2.4, 'suit', .4); m.cone(kn, an, 2.4, 2, 'suit', .4)
        m.cone(an + V(0, -.6, 0), an + rot(q[t] - q[k] + 82) * 3.6 + V(0, -.6, 0), 1.9, 1.4, 'shoe')
    m.cone(hip, chest, 3.7, 4.6, 'suit', 1); m.ball(chest + up * 1.4, (4.6, 3.6, 6.4), 'suit', 1.2)
    m.cone(chest + up * 3.6 + front * 2.6, chest - up * 3 + front * 4.4, 1.5, .8, 'shirt'); m.cone(chest + up * 3 + front * 4, chest - up * 3 + front * 5.1, .7, .9, 'tie')
    ha = q['lean'] * .5 + q['head']; hu = V(np.sin(np.radians(ha)), np.cos(np.radians(ha)), 0); hf = V(hu[1], -hu[0], 0)
    hd = neck + hu * 4.2 + fw * .8
    m.cone(neck - up, hd, 2.1, 2, 'marble'); m.ball(hd + hf * .9, (4, 4.8, 3.8), 'marble', ang=-ha)
    m.cone(hd + hf * 4 + hu * .9, hd + hf * 5.4 - hu * .7, .7, 1, 'marble')
    for a, r in (((-3, 1.4), 2.4), ((-1.8, 3.8), 2.4), ((.6, 4.9), 2), ((-3.2, -1.2), 2.1), ((2.6, 4.7), 1.4)):   # 곱슬머리
        m.ball(hd + hf * a[0] + hu * a[1] + V(0, 0, .6), r, 'hair')
    for a, r in (((2.9, -3.9), 1.9), ((1.2, -4.7), 1.9), ((3.2, -6), 1.4), ((-.6, -3.6), 1.6)): m.ball(hd + hf * a[0] + hu * a[1], r, 'hair')
    for i in range(5):   # 월계관
        t = i / 4; m.cone(hd + hf * (-4.4 + 7.6 * t) + hu * (1.8 + 1.5 * t) + V(0, 0, 3.1 - 1.2 * abs(t - .4)), hd + hf * (-5.2 + 7.6 * t) + hu * (3.5 + 1.5 * t) + V(0, 0, 3.6 - 1.2 * abs(t - .4)), .8, .3, 'laurel')
    out = {'head': hd, 'hf': hf, 'hu': hu}
    for s, a, e in ((1, 'sN', 'eN'), (-1, 'sF', 'eF')):
        sh = chest + up * 2.4 + side * 5.8 * s; el = sh + rot(q[a]) * 6.6 + V(0, 0, s * .6); ha_ = el + rot(q[a] + q[e]) * 6.4
        m.cone(sh, el, 2.6, 2.1, 'suit', .3); m.cone(el, ha_, 2.1, 1.8, 'suit', .3); m.ball(ha_ + rot(q[a] + q[e]) * .8, 1.9, 'marble')
        if s > 0:
            wd = rot(q['w']); hp = ha_ + rot(q[a] + q[e]) * .8
            m.cone(hp - wd * 2.4, hp + wd * 11, .95, .95, 'rod'); m.cone(hp + wd * 10, hp + wd * 15, 1.35, 1.2, 'volt')
            out['tip'] = hp + wd * 15
    return m, out

def draw(o):
    m, pts = guard(o); yw = 32
    img, proj = render(m, W, H, OX, OY, MATS, yaw=yw)
    ex, ey = proj(pts['head'] + pts['hf'] * 4.2 + pts['hu'] * 1 + V(0, 0, 1.6)); ex, ey = int(ex), int(ey)
    for dx, dy, c in ((0, 0, G[4]), (-1, 0, '#2b3140'), (1, 0, '#2b3140'), (0, 1, G[3]), (0, 2, G[2]), (-3, 0, '#2b3140')):    # 금이 간 눈물 자국
        if img[ey + dy, ex + dx, 3]: img[ey + dy, ex + dx] = (*rgb(c), 255)
    return img, {'tip': [round(proj(pts['tip'])[0] - OX, 1), round(proj(pts['tip'])[1] - OY, 1)]}

def lerp(a, b, t):
    a, b = {**BASE, **a}, {**BASE, **b}
    return {k: a[k] + (b[k] - a[k]) * t for k in a}

def anims():
    sn = lambda x: float(np.sin(x)); A = {}
    A['idle'] = [dict(hy=17.5 - .35 * (1 - np.cos(i / 4 * 6.283)), lean=3 + sn(i / 4 * 6.283)) for i in range(4)]
    wk = []
    for i in range(8):
        f = i / 8 * 6.283; leg = lambda p: (4 + 26 * sn(p), 6 + 40 * max(0, np.cos(p + .3)))
        (tN, kN), (tF, kF) = leg(f), leg(f + 3.1416)
        wk.append(dict(hy=16.8 + .7 * abs(sn(f)), lean=7, tN=tN, kN=kN, tF=tF, kF=kF, sN=6 - 10 * sn(f), sF=16 * sn(f), twist=8 * sn(f)))
    A['walk'] = wk
    w1 = dict(lean=-10, twist=34, sN=-150, eN=-24, w=-196, tN=20, kN=22, tF=-16, kF=18, sF=40, eF=40, head=8)
    w2 = dict(lean=30, twist=-30, sN=72, eN=6, w=76, tN=46, kN=48, tF=-34, kF=8, hy=14.8, sF=-40, eF=30, head=-12)
    w3 = dict(lean=34, twist=-24, sN=40, eN=8, w=46, tN=46, kN=50, tF=-34, kF=8, hy=14.6, sF=-30, eF=30, head=-14)
    A['wind'] = [lerp({}, w1, .5), w1, lerp(w1, dict(w1, lean=-14), 1)]
    A['hit'] = [lerp(w1, w2, .7), w2, w3, lerp(w3, {}, .5)]
    A['hurt'] = [dict(lean=-20, head=-16, tN=24, kN=10, tF=-4, kF=26, sN=40, eN=30, sF=50, eF=40, w=30)]
    return A

# ───────── 올빼미 감시 드론 ─────────
class owl:
    W, H, OX, OY = 48, 40, 24, 20
    MATS = {
        'shell': dict(ramp=M[1:5], th=[.2, .45, .78], rim='#6fa39a'),
        'dark': dict(ramp=['#12141f', '#232a3a', '#3b475c'], th=[.35, .75]),
        'gold': dict(ramp=G[1:5], th=[.25, .5, .8]),
        'belly': dict(ramp=M[0:3], th=[.3, .7]),
        'eye': dict(ramp=['#a8701f', '#f7d264', '#fff3b8'], glow=True),
        'red': dict(ramp=['#7c1a1e', '#e0366f', '#ff6a4a'], glow=True),
    }
    @staticmethod
    def anims():
        return {'fly': [dict(f=a, y=b) for a, b in ((38, 0), (10, -.6), (-24, -1), (-42, 0), (-10, .8), (20, .6))],
                'charge': [dict(f=48, red=1, r=2.3), dict(f=52, red=1, r=2.9), dict(f=48, red=1, r=3.3)],
                'hurt': [dict(f=60, y=1, tilt=24)]}
    @staticmethod
    def draw(o):
        q = {**dict(f=0, y=0, red=0, tilt=0, r=2.1), **o}; m = Model(); c = V(0, q['y'], 0); t = q['tilt']
        m.ball(c, (5.4, 6.6, 5), 'shell', ang=t); m.ball(c + V(1.6, -1.2, 0), (4.5, 4.6, 3.6), 'belly', ang=t)
        for z in (1, -1):
            m.cone(c + V(1.6, 5, 2.4 * z), c + V(-1, 9.4, 4 * z), 1.5, .3, 'gold')           # 귀깃
            m.ball(c + V(3.2, 2.4, 2.7 * z), (2.2, 3.2, 3), 'dark'); m.ball(c + V(4.8, 2.4, 2.8 * z), (1.1, q['r'] * .85, q['r'] * .85), 'red' if q['red'] else 'eye')
            for i, l in enumerate((13, 11, 8)):   # 칼날 깃
                a = np.radians(q['f'] - i * 15); b = c + V(-1.2, 2 - i * .8, 4 * z)
                e = b + V(-6 - i * .3, np.sin(a) * l * .9, z * np.cos(a) * l * .45)
                m.cone(b, e, 1.5, .5, 'shell' if i % 2 == 0 else 'dark')
            m.cone(c + V(1, -6, 1.6 * z), c + V(2.4, -9, 1.8 * z), .9, .6, 'gold')
        m.cone(c + V(5.2, 1.4, 0), c + V(6.6, -1.4, 0), 1.1, .5, 'gold')
        img, proj = render(m, owl.W, owl.H, owl.OX, owl.OY, owl.MATS, yaw=52)
        return img, {}
