"""주인공 '사슬' — 프로메테우스의 족쇄를 왼팔에 감은 신살자."""
import numpy as np
from pix import *
from sdf import Model, render, rot, V

W, H, OX, OY = 64, 56, 28, 50      # 프레임 크기와 발 위치
MATS = {
    'coat': dict(ramp=['#182234', '#283850', '#3d5472', '#5d7c98'], th=[.22, .55, .86], rim='#6fa39a'),
    'coatin': dict(ramp=['#0d111b', '#161f2e'], th=[.5]),
    'pants': dict(ramp=['#141a26', '#222d3f', '#34435a'], th=[.3, .7], rim='#4b877c'),
    'boot': dict(ramp=['#1b1210', '#3a261d', '#6a4530'], th=[.3, .7]),
    'skin': dict(ramp=S[:3], th=[.2, .5]),
    'hair': dict(ramp=['#6f7c8c', '#a9b6bd', '#e6ece6', '#ffffff'], th=[.2, .48, .86]),
    'strap': dict(ramp=E[1:4], th=[.3, .7]),
    'bronze': dict(ramp=B[1:], th=[.25, .55, .85]),
    'blade': dict(ramp=E[3:6], glow=True),
    'steel': dict(ramp=M[1:5], th=[.25, .5, .8]),
}
BASE = dict(hx=0, hy=14.4, lean=4, twist=0, head=0,
            tN=6, kN=8, tF=-8, kF=6, sN=-14, eN=18, sF=10, eF=26, oN=.5, oF=.5,
            w=-58, coat=-6, flare=0, wl=15)

def hero(o):
    q = {**BASE, **o}; m = Model()
    hip = V(q['hx'], q['hy'], 0)
    up = -rot(180 - 0) * 0 + V(np.sin(np.radians(q['lean'])), np.cos(np.radians(q['lean'])), 0)
    chest = hip + up * 6.6; neck = hip + up * 9.6
    tw = np.radians(q['twist']); side = V(-np.sin(tw), 0, np.cos(tw))
    # 다리
    for s, t, k in ((1, 'tN', 'kN'), (-1, 'tF', 'kF')):
        h = hip + V(0, -.4, 1.5 * s); kn = h + rot(q[t]) * 6.4; an = kn + rot(q[t] - q[k]) * 6.2
        m.cone(h, kn, 2.3, 1.75, 'pants', .4); m.cone(kn, an, 1.7, 1.4, 'pants', .4)
        ft = rot(q[t] - q[k] + 80)
        m.cone(kn * .35 + an * .65, an, 1.75, 1.75, 'boot'); m.cone(an + V(0, -.4, 0), an + ft * 2.6 + V(0, -.3, 0), 1.6, 1.15, 'boot')
    # 몸통 · 롱코트
    m.cone(hip + up * 1, chest, 2.7, 3.35, 'coat', 1); m.ball(chest + up * 1, (3.1, 2.3, 4), 'coat', 1, )
    cd = rot(q['coat']); f = q['flare']
    for z in (1.6, -1.6):
        m.cone(hip + up * 1.4 + V(-.4, 0, z * .8), hip + cd * 6.6 + V(-.6 - f, 0, z * 1.5), 2.5, 2.2 + f * .15, 'coat', .8)
    m.cone(hip + up * .8 + V(0, 0, -2.6), hip + up * .8 + V(.3, 0, 2.6), 2.5, 2.5, 'strap')
    # 머리
    ha = q['lean'] * .4 + q['head']; hu = V(np.sin(np.radians(ha)), np.cos(np.radians(ha)), 0); hf = V(hu[1], -hu[0], 0)
    hd = neck + hu * 3.9 + V(.4, 0, 0)
    m.cone(neck - up * .6, hd, 1.4, 1.4, 'skin'); m.ball(hd + hf * .7, (3.5, 3.8, 3.3), 'skin', ang=-ha)
    m.ball(hd + hu * 2 - hf * .8, (4, 2.9, 3.9), 'hair', ang=-ha); m.ball(hd - hf * 2 + hu * .1, (2.3, 3.4, 3.4), 'hair', ang=-ha)
    for a, b, r in ((( -1.5, 2.6), (-6, 4.6), 1.7), ((-2.4, .8), (-6.6, .6), 1.6), ((.2, 3.4), (-2.6, 7), 1.6), ((1.6, 3.6), (4.6, 5), 1.3), ((1.6, 3), (4.6, .8), 1.2), ((-2, -1), (-5.2, -2.8), 1.2)):
        m.cone(hd + hf * a[0] + hu * a[1] + V(0, 0, .8), hd + hf * b[0] + hu * b[1] + V(0, 0, 1.6), r, .3, 'hair')
    # 목도리 매듭 (펄럭이는 부분은 게임에서 물리로 그림)
    m.cone(neck + V(0, .3, -1.7), neck + V(.3, .3, 1.7), 2.15, 2.15, 'strap')
    # 팔
    sh = chest + up * 1.7
    out = {}
    for s, a, e, o_, nm in ((1, 'sN', 'eN', 'oN', 'near'), (-1, 'sF', 'eF', 'oF', 'far')):
        p = sh + side * 3.5 * s; z = V(0, 0, s * q[o_])
        el = p + (rot(q[a]) + z * .5) * 4.9; ha_ = el + rot(q[a] + q[e]) * 4.8 + z
        m.cone(p, el, 1.85, 1.5, 'coat', .3)
        if s > 0:
            m.cone(el, ha_, 1.5, 1.3, 'coat', .3); m.ball(ha_, 1.35, 'skin')
        else:   # 족쇄 팔
            m.cone(el, ha_, 1.75, 1.9, 'bronze'); m.ball(ha_, 1.75, 'bronze')
        out[nm] = ha_
    # 불씨 검
    if q['wl']:
        wd = rot(q['w']); hN = out['near']
        m.cone(hN - wd * 2, hN + wd * 1.6, .75, .75, 'steel'); m.box(hN + wd * 1.9, (.7, 1.8, .9), 'bronze', ang=q['w'] - 90 + 90)
        m.cone(hN + wd * 2.4, hN + wd * q['wl'], 1.15, .55, 'blade')
    out['neck'] = neck + V(-1.2, .2, 0); out['head'] = hd; out['hf'] = hf; out['hu'] = hu
    return m, out

def draw(o, yaw=None):
    q = {**BASE, **o}
    m, pts = hero(o)
    yw = 17 + q.get('yaw', 0) if yaw is None else yaw
    img, proj = render(m, W, H, OX, OY, MATS, yaw=yw)
    ex, ey = proj(pts['head'] + pts['hf'] * 3.2 + pts['hu'] * -.5 + V(0, 0, 1.2))   # 눈
    ex, ey = int(ex), int(ey)
    for dx, dy, c in ((0, 0, '#10141d'), (0, 1, '#10141d')):
        if img[ey + dy, ex + dx, 3]: img[ey + dy, ex + dx] = (*rgb(c), 255)
    a = {k: [round(proj(pts[k])[0] - OX, 1), round(proj(pts[k])[1] - OY, 1)] for k in ('neck', 'far', 'near')}
    return img, a

def lerp(a, b, t):
    a, b = {**BASE, **a}, {**BASE, **b}
    return {k: a[k] + (b.get(k, a[k]) - a[k]) * t for k in a}

def anims():
    A = {}
    sn = lambda x: float(np.sin(x))
    A['idle'] = [dict(hy=14.4 - .45 * (1 - np.cos(i / 6 * 6.283)), lean=5 + sn(i / 6 * 6.283), sN=-16 + 2 * sn(i / 6 * 6.283), eN=20, sF=14, eF=30 + 3 * sn(i / 6 * 6.283), w=-60 + 2 * sn(i / 6 * 6.283), tN=12, kN=12, tF=-10, kF=4, coat=-8 - 2 * sn(i / 6 * 6.283)) for i in range(6)]
    run = []
    for i in range(8):
        f = i / 8 * 6.283
        leg = lambda p: (14 + 44 * sn(p), 14 + 82 * max(0, np.cos(p + .35)) ** 1.1)
        (tN, kN), (tF, kF) = leg(f), leg(f + 3.1416)
        run.append(dict(hy=13.6 + 1.3 * abs(sn(f + .5)), lean=24, head=-10, tN=tN, kN=kN, tF=tF, kF=kF,
                        sN=-38 - 16 * sn(f), eN=22, sF=10 + 52 * sn(f), eF=74, w=-78 - 8 * sn(f), coat=-46 + 8 * sn(2 * f), flare=2, twist=12 * sn(f)))
    A['run'] = run
    A['jump'] = [dict(hy=15, lean=10, tN=48, kN=74, tF=-14, kF=22, sN=-40, eN=30, sF=70, eF=60, w=-70, coat=4, head=-8),
                 dict(hy=15, lean=8, tN=56, kN=92, tF=4, kF=48, sN=-52, eN=30, sF=52, eF=60, w=-80, coat=-10, head=-4)]
    A['fall'] = [dict(hy=15, lean=4, tN=44, kN=70, tF=-6, kF=34, sN=-78, eN=20, sF=60, eF=30, w=-112, coat=-46, flare=2.5, head=6),
                 dict(hy=15, lean=6, tN=38, kN=58, tF=-10, kF=30, sN=-86, eN=16, sF=66, eF=24, w=-120, coat=-58, flare=3, head=8)]
    A['flip'] = [dict(hy=15, lean=34, tN=96, kN=116, tF=74, kF=104, sN=40, eN=60, sF=60, eF=60, w=-60, coat=10),]
    A['land'] = [dict(hy=9.6, lean=26, tN=66, kN=96, tF=8, kF=72, sN=-50, eN=16, sF=40, eF=20, w=-84, coat=-30, flare=2, head=-14),
                 dict(hy=12, lean=16, tN=42, kN=60, tF=-4, kF=36, sN=-34, eN=18, sF=26, eF=26, w=-72, coat=-20, head=-8)]
    A['dash'] = [dict(hy=11.4, lean=52, head=-34, tN=70, kN=70, tF=-52, kF=16, sN=-64, eN=8, sF=62, eF=26, w=-88, coat=-78, flare=3),
                 dict(hy=11.0, lean=58, head=-38, tN=62, kN=78, tF=-60, kF=12, sN=-70, eN=6, sF=70, eF=20, w=-92, coat=-84, flare=3.5)]
    A['wall'] = [dict(hy=14, lean=-6, tN=52, kN=88, tF=20, kF=54, sN=-20, eN=24, sF=118, eF=14, w=-50, coat=-20, flare=1.4, head=10, hx=1)]
    A['swing'] = [dict(hy=15, lean=16 + d, tN=30 + d * 1.4, kN=44, tF=2 + d * 1.6, kF=26, sN=-50 + d, eN=20, sF=150, eF=8, w=-80 + d, coat=-20 - d * 1.3, flare=2, head=-6) for d in (-22, 0, 24)]
    A['throw'] = [dict(lean=12, twist=-24, sF=96, eF=4, sN=-46, eN=20, w=-80, tN=26, kN=24, tF=-24, kF=8, hy=13.4, coat=-18)]
    # 3연격
    w1 = dict(lean=-6, twist=26, sN=-120, eN=-30, w=-160, tN=18, kN=20, tF=-14, kF=16, hy=13.6, sF=40, eF=40)
    w1b = dict(lean=26, twist=-34, sN=78, eN=8, w=84, tN=42, kN=42, tF=-34, kF=6, hy=12, sF=-40, eF=30, coat=-34, flare=2)
    w1c = dict(lean=22, twist=-28, sN=34, eN=6, w=20, tN=40, kN=42, tF=-32, kF=8, hy=12.2, sF=-34, eF=30, coat=-22, flare=1)
    A['atk1'] = [lerp({}, w1, .7), w1, lerp(w1, w1b, .75), w1b, w1c]
    w2 = dict(lean=22, twist=-40, sN=10, eN=-20, w=-40, tN=40, kN=44, tF=-30, kF=10, hy=12, sF=-20, eF=40, coat=-20)
    w2b = dict(lean=4, twist=34, sN=128, eN=14, w=146, tN=30, kN=24, tF=-26, kF=10, hy=13.6, sF=-30, eF=40, coat=-40, flare=2.4)
    w2c = dict(lean=0, twist=30, sN=150, eN=20, w=186, tN=26, kN=20, tF=-22, kF=10, hy=13.8, sF=-20, eF=40, coat=-24, flare=1)
    A['atk2'] = [w2, lerp(w2, w2b, .6), w2b, w2c]
    w3 = dict(lean=-16, twist=30, sN=176, eN=40, w=236, tN=36, kN=60, tF=-18, kF=18, hy=14.6, sF=150, eF=30, coat=6)
    w3b = dict(lean=40, twist=-26, sN=66, eN=6, w=66, tN=68, kN=78, tF=-44, kF=8, hy=9.8, sF=30, eF=30, coat=-62, flare=3.4, head=-16)
    w3c = dict(lean=38, twist=-22, sN=44, eN=4, w=52, tN=66, kN=78, tF=-42, kF=10, hy=9.6, sF=24, eF=30, coat=-34, flare=2, head=-16)
    A['atk3'] = [lerp({}, w3, .8), w3, lerp(w3, w3b, .7), w3b, w3c, lerp(w3c, {}, .45)]
    a1 = dict(hy=15, tN=50, kN=84, tF=6, kF=54, lean=-4, twist=30, sN=-130, eN=-20, w=-170, sF=50, eF=40, coat=-20)
    a2 = dict(hy=15, tN=36, kN=70, tF=-20, kF=50, lean=30, twist=-34, sN=70, eN=6, w=70, sF=-50, eF=20, coat=-50, flare=3)
    A['air'] = [a1, lerp(a1, a2, .7), a2, lerp(a2, dict(hy=15, sN=10, w=0), .4)]
    A['hurt'] = [dict(hy=13.4, lean=-24, head=-14, tN=30, kN=20, tF=2, kF=30, sN=50, eN=40, sF=60, eF=50, w=20, coat=20)]
    A['down'] = [dict(hy=9, lean=20, head=20, tN=84, kN=100, tF=0, kF=88, sN=20, eN=10, sF=30, eF=10, w=-86, coat=-20),
                 dict(hy=7.2, lean=46, head=30, tN=88, kN=120, tF=-6, kF=84, sN=30, eN=10, sF=40, eF=6, w=-90, coat=-34)]
    return A
