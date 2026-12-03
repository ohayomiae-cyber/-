"""포켓몬 리그 콜로세움 (5층).

1층 비주기(땅) · 2층 풍란(비행) · 3층 야청(물) · 4층 월로(노말) · 옥상 챔피언 경기장.
계단은 층마다 동쪽/서쪽을 번갈아 오른다.
  1·3층: 동쪽 x40~41, z15 → z23 (남쪽으로 오름)
  2·4층: 서쪽 x5~6,  z28 → z20 (북쪽으로 오름)
"""
import math
from gymlib import Gym

CX, CZ, R = 23, 23, 21.5          # 원형 외벽 중심과 반지름
FLOOR_H = 9                        # 층 높이 (바닥 y = 9k)
ROOF = 36                          # 옥상 바닥 y

ELITE = [
    dict(name='비주기', type='땅', badge='대지의 증표', candy='XL ×2', title='대지의 방',
         wall='packed_mud', pil=('mud_bricks', {}), band='smooth_red_sandstone', glass='orange_stained_glass',
         floor=('smooth_sandstone', 'cut_sandstone'), field=['coarse_dirt', 'packed_mud', 'coarse_dirt', 'rooted_dirt'],
         line='smooth_sandstone', seat='sandstone', fill='cut_sandstone', banner=('orange', 'brown'), wood='jungle'),
    dict(name='풍란', type='비행', badge='창공의 증표', candy='XL ×2', title='창공의 방',
         wall='white_concrete', pil=('calcite', {}), band='light_blue_concrete', glass='light_blue_stained_glass',
         floor=('white_concrete', 'light_blue_concrete'), field=['light_blue_concrete', 'light_blue_concrete', 'white_concrete'],
         line='yellow_concrete', seat='quartz', fill='quartz_block', banner=('light_blue', 'white'), wood='birch'),
    dict(name='야청', type='물', badge='해류의 증표', candy='XL ×2', title='해류의 방',
         wall='prismarine', pil=('dark_prismarine', {}), band='sea_lantern', glass='blue_stained_glass',
         floor=('prismarine_bricks', 'dark_prismarine'), field=['prismarine', 'prismarine_bricks'],
         line='light_blue_concrete', seat='prismarine_brick', fill='prismarine_bricks', banner=('blue', 'cyan'), wood='warped'),
    dict(name='월로', type='노말', badge='기원의 증표', candy='XL ×3', title='기원의 방',
         wall='white_terracotta', pil=('stripped_oak_log', {'axis': 'y'}), band='oak_planks', glass='white_stained_glass',
         floor=('oak_planks', 'birch_planks'), field=['grass_block'], line='white_concrete', seat='oak', fill='oak_planks',
         banner=('white', 'red'), wood='oak'),
]


def polar(x, z):
    return math.hypot(x - CX, z - CZ), math.degrees(math.atan2(z - CZ, x - CX)) % 360


def inside(x, z, m=1.5):
    return polar(x, z)[0] <= R - m


def stair_cells(k):
    """(계단 x 두 칸, i번째 칸의 z, 오르는 방향)"""
    if k % 2 == 0: return (40, 41), [15 + i for i in range(9)], 'south'
    return (5, 6), [28 - i for i in range(9)], 'north'


def keep_clear(x, z):
    """통로 자리: 장식을 두지 않는다."""
    return x <= 7 or x >= 39 or 29 <= z <= 30 or 10 <= z <= 11


def facade(g, b, T):
    """한 층 외벽: 아치 창이 둘러진 원형 벽 (y b+1..b+8) + 돌림띠."""
    N = 28
    for x in range(g.W):
        for z in range(g.D):
            d, a = polar(x, z)
            if R - 1.3 < d <= R + 0.35:
                f = (a / 360 * N) % 1.0
                for y in range(b + 1, b + 9):
                    if y in (b + 1, b + 8): g.S(x, y, z, T['band'])
                    elif f < 0.2: g.S(x, y, z, T['pil'][0], **T['pil'][1])
                    elif b + 2 <= y <= (b + 6 if 0.32 < f < 0.88 else b + 5): g.S(x, y, z, T['glass'])
                    else: g.S(x, y, z, T['wall'])
            if R - 1.3 < d <= R + 1.0: g.S(x, b + 9, z, 'quartz_bricks')


def floor_disc(g, y, mats):
    for x in range(g.W):
        for z in range(g.D):
            if inside(x, z, 1.0): g.S(x, y, z, mats[(x + z) % 2])


def build_stair(g, k, T):
    """k층 → 위층 계단. 9칸, 마지막 칸이 위층 바닥 높이."""
    b = k * FLOOR_H
    t = b + FLOOR_H
    xs, zs, face = stair_cells(k)
    for i, z in enumerate(zs):
        y = b + 1 + i
        for x in xs:
            for yy in range(b + 1, y): g.S(x, yy, z, T['fill'])
            g.stair(x, y, z, T['seat'], face)
            for yy in range(y + 1, y + 4):
                if yy == t and i < 5: continue       # 위층 바닥은 머리 닿는 곳만 뚫음
                if yy <= t + 2: g.S(x, yy, z, 'air')
    for i, z in enumerate(zs[:8]):                    # 아래층 계단 옆 난간
        for x in (xs[0] - 1, xs[1] + 1):
            if inside(x, z, 1.3) and g.air(x, b + 2 + i, z): g.S(x, b + 2 + i, z, 'glass_pane')
    hole = zs[5:8]                                    # 위층 구멍 둘레 난간
    for z in hole:
        for x in (xs[0] - 1, xs[1] + 1):
            if inside(x, z, 1.3): g.S(x, t + 1, z, 'glass_pane')
    endz = hole[0] - 1 if face == 'south' else hole[0] + 1
    for x in range(xs[0] - 1, xs[1] + 2):
        if inside(x, endz, 1.3): g.S(x, t + 1, endz, 'glass_pane')
    # 계단 입구 안내판
    nxt = f"{k + 2}층 {ELITE[k + 1]['name']}" if k < 3 else '옥상 챔피언'
    sx, sz = (39, 13) if face == 'south' else (7, 30)
    g.sign(sx, b + 1, sz, 'north' if face == 'south' else 'south', ['§l↑ 위층으로', nxt, '', ''], wood=T['wood'], standing=True)


def leader_dais(g, b, T, k):
    g.F(17, b + 1, 32, 29, b + 1, 35, T['fill'])
    for x in range(17, 30): g.stair(x, b + 1, 31, T['seat'], 'south')
    g.stair(23, b + 2, 35, 'quartz', 'south')
    g.slab(22, b + 2, 35, 'smooth_quartz'); g.slab(24, b + 2, 35, 'smooth_quartz')
    g.F(23, b + 2, 36, 23, b + 4, 36, 'gold_block')
    g.S(22, b + 2, 36, T['fill']); g.S(24, b + 2, 36, T['fill'])
    g.banner(23, b + 5, 36, 'north', T['banner'][0], [('rhombus', T['banner'][1]), ('border', T['banner'][1])], wall=False)
    for x in (18, 28):
        g.S(x, b + 2, 34, T['pil'][0], **T['pil'][1]); g.lantern(x, b + 3, 34)
    g.sign(21, b + 2, 33, 'north', [f"§l사천왕 {T['name']}", f"{T['type']} 타입", 'Lv.100', T['badge']],
           wood=T['wood'], standing=True)
    g.sign(25, b + 2, 33, 'north', [f"§l{k + 1}층", T['title'], '승리 보상', f"사탕 {T['candy']}"],
           wood=T['wood'], standing=True)


def ok(g, x, y, z):
    return inside(x, z, 1.6) and not keep_clear(x, z) and g.air(x, y, z)


def deco_ground(g, b, T):
    r = g.r
    for x, z in ((12, 33), (34, 33), (14, 37), (32, 37), (10, 7), (36, 7)):
        if ok(g, x, b + 1, z):
            g.S(x, b + 1, z, 'dripstone_block'); g.dripstone(x, b + 2, z, r.randint(2, 4), up=True)
    for x, z in ((10, 35), (36, 35), (16, 38), (30, 38)):
        if ok(g, x, b + 1, z): g.boulder(x, b + 1, z, 1.2, mats=('packed_mud', 'mud_bricks', 'coarse_dirt', 'terracotta'))
    for x in range(8, 39):
        for z in range(31, 41):
            if ok(g, x, b + 1, z) and g.G(x, b, z) in T['floor'] and r.random() < 0.08:
                g.S(x, b, z, 'coarse_dirt'); g.S(x, b + 1, z, 'dead_bush')
    for x in range(g.W):                               # 벽의 지층 무늬
        for z in range(g.D):
            if g.G(x, b + 7, z) == T['wall']: g.S(x, b + 7, z, 'terracotta')


def deco_flying(g, b, T):
    for cx, cz, y in ((11, 34, b + 6), (35, 34, b + 6), (23, 6, b + 7), (14, 6, b + 6), (32, 6, b + 6), (23, 39, b + 7)):
        g.ell(cx, y, cz, 2.6, 0.9, 1.8, 'white_wool', noise=0.2, mode='air_only')
    for x, z in ((12, 37), (34, 37), (16, 39), (30, 39)):
        if ok(g, x, b + 1, z):
            g.S(x, b + 1, z, 'birch_fence'); g.S(x, b + 2, z, 'birch_fence')
            g.banner(x, b + 3, z, 'north', 'light_blue', [('triangles_bottom', 'white'), ('border', 'white')], wall=False)
    for x in (10, 13, 33, 36):
        if ok(g, x, b + 1, 32): g.S(x, b + 1, 32, 'potted_azure_bluet')
    for x, z in ((10, 8), (36, 8)):                    # 바람개비 기둥
        if ok(g, x, b + 1, z):
            g.F(x, b + 1, z, x, b + 5, z, 'birch_fence')
            for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)): g.S(x + dx, b + 6, z + dz, 'white_wool')
            g.S(x, b + 6, z, 'light_blue_wool')


def deco_water(g, b, T):
    for x0, x1 in ((10, 16), (30, 36)):
        g.walls(x0, 33, x1, 38, b + 1, b + 1, 'dark_prismarine')
        for x in range(x0 + 1, x1):
            for z in range(34, 38):
                g.S(x, b, z, ['brain_coral_block', 'tube_coral_block', 'sand', 'fire_coral_block', 'sand', 'horn_coral_block'][(x * 2 + z) % 6])
                g.S(x, b + 1, z, 'water', level=0)
    for x, z in ((11, 8), (35, 8), (18, 39), (28, 39)):
        if ok(g, x, b + 1, z):
            g.F(x, b + 1, z, x, b + 7, z, 'prismarine_bricks'); g.S(x, b + 4, z, 'sea_lantern')
    g.seal_mat = 'dark_prismarine'


def deco_normal(g, b, T):
    for x, z in ((11, 34), (35, 34), (14, 38), (32, 38)):
        if ok(g, x, b + 1, z):
            g.S(x, b + 1, z, 'quartz_pillar', axis='y'); g.S(x, b + 2, z, 'gold_block'); g.S(x, b + 3, z, 'glass')
    for x in (10, 13, 33, 36):
        if ok(g, x, b + 1, 7): g.pot(x, b + 1, 7, 'oak_sapling')
    for x in (17, 29):
        for z in (37, 38):
            if ok(g, x, b + 1, z): g.S(x, b + 1, z, 'bookshelf'); g.S(x, b + 2, z, 'bookshelf')
    for x, z in ((12, 31), (34, 31)):
        if ok(g, x, b + 1, z): g.pot(x, b + 1, z, 'flowering_azalea_bush')


DECO = [deco_ground, deco_flying, deco_water, deco_normal]


def crown(g, cx, y, cz):
    g.disc(cx, y - 1, cz, 2.4, 'red_wool')
    for a in range(0, 360, 20):
        x, z = round(cx + 2.4 * math.cos(math.radians(a))), round(cz + 2.4 * math.sin(math.radians(a)))
        g.S(x, y, z, 'gold_block')
        if (a // 20) % 3 == 0:
            g.S(x, y + 1, z, 'gold_block'); g.S(x, y + 2, z, ['diamond_block', 'emerald_block', 'redstone_block'][(a // 60) % 3])


def league(L=None):
    g = Gym(47, 48, 47, seed=1500); r = g.r
    g.cut = 5
    W, D = g.W, g.D
    # ── 바깥 광장 ──
    for x in range(W):
        for z in range(D):
            d, _ = polar(x, z)
            if d <= R + 1.6: g.S(x, 0, z, 'polished_andesite' if int(d) % 3 else 'stone_bricks')
            else: g.S(x, 0, z, 'grass_block', snowy=False)
    for cx, cz in ((3, 3), (43, 3), (3, 43), (43, 43)):
        for x in range(cx - 3, cx + 4):
            for z in range(cz - 3, cz + 4):
                if g.G(x, 0, z) == 'grass_block' and r.random() < 0.45:
                    g.S(x, 1, z, r.choice(['poppy', 'dandelion', 'cornflower', 'azure_bluet', 'oxeye_daisy']))
        g.F(cx, 1, cz, cx, 5, cz, 'polished_blackstone_wall'); g.lantern(cx, 6, cz)
    flags = [('orange', 'brown'), ('light_blue', 'white'), ('blue', 'cyan'), ('white', 'red')]
    for (c1, c2), x in zip(flags, (6, 8, 38, 40)):
        g.F(x, 1, 1, x, 7, 1, 'iron_bars')
        g.banner(x, 8, 1, 'north', c1, [('rhombus', c2), ('border', c2)], wall=False)

    # ── 1~4층 사천왕 ──
    for k, T in enumerate(ELITE):
        b = k * FLOOR_H
        floor_disc(g, b, T['floor'])
        facade(g, b, T)
        g.field(15, 12, 31, 28, b, T['field'], line=T['line'])
        g.stands('z', 12, 28, 13, -1, 3, T['seat'], T['fill'], y0=b + 1, aisle_every=6)
        g.stands('z', 12, 28, 33, 1, 3, T['seat'], T['fill'], y0=b + 1, aisle_every=6)
        leader_dais(g, b, T, k)
        for cx_, cz_ in ((15, 20), (31, 20), (23, 14), (23, 26)):
            g.chandelier(cx_, b + 8, cz_, drop=2, size=1, core='sea_lantern', ring=T['fill'])
        DECO[k](g, b, T)

    # ── 1층 정문: 게이트하우스 + 로비 ──
    for x in range(11, 36):
        for z in range(0, 5):
            for y in range(1, 17):
                if g.air(x, y, z) or polar(x, z)[0] > R - 1.3:
                    g.S(x, y, z, 'polished_blackstone_bricks' if y in (1, 16) else 'quartz_bricks')
    for x in range(11, 36):
        if (x - 11) % 2 == 0: g.S(x, 17, 0, 'gold_block')
    for x in (11, 35):
        for z in range(0, 5): g.S(x, 17, z, 'gold_block')
        g.F(x, 1, 0, x, 16, 0, 'quartz_pillar', axis='y')
    for z in range(0, 8):
        for x in range(19, 28):
            for y in range(1, 9):
                if ((x - 23) / 3.6) ** 2 + ((y - 0.5) / 8.1) ** 2 <= 1: g.S(x, y, z, 'air')
    for x in range(18, 29):
        for y in range(1, 10):
            d = ((x - 23) / 4.4) ** 2 + ((y - 0.5) / 8.9) ** 2
            if 1 < d <= 1.5 and g.G(x, y, 0) != 'air': g.S(x, y, 0, 'gold_block')
    tw = g.text_width('LEAGUE')
    g.text('LEAGUE', 23 + tw // 2, 15, 0, 'gold_block')
    for x in (14, 32): g.F(x, 3, 0, x, 8, 0, 'red_stained_glass')
    g.sign(16, 2, 0, 'north', ['§l포켓몬 리그', '1~4층 사천왕', '옥상 챔피언', '도전권 필요'], wood='dark_oak')
    for x in range(20, 27):
        for z in range(0, 10): g.S(x, 0, z, 'red_wool' if 21 <= x <= 25 else 'gold_block')
    # 로비: 회복 카운터 / 층 안내 / 보상 안내
    for x in range(14, 19): g.S(x, 1, 7, 'quartz_block')
    g.S(15, 2, 7, 'red_concrete'); g.S(16, 2, 7, 'white_concrete')
    for x in range(28, 33): g.S(x, 1, 7, 'iron_block')
    g.S(31, 2, 7, 'light_blue_stained_glass'); g.S(32, 2, 7, 'light_blue_stained_glass')
    g.sign(17, 1, 6, 'north', ['', '회복 카운터', '도전 전에', '회복하세요'], wood='birch')
    g.sign(18, 1, 6, 'north', ['§l층 안내', '1층 비주기 땅', '2층 풍란 비행', '3층 야청 물'], wood='birch')
    g.sign(28, 1, 6, 'north', ['§l층 안내', '4층 월로 노말', '옥상 챔피언', '계단은 양옆'], wood='birch')
    g.sign(29, 1, 6, 'north', ['§l보상', '사천왕 4명 격파', '마스터볼 ×1', '+ 챔피언 도전'], wood='birch')

    # ── 옥상 챔피언 경기장 ──
    b = ROOF
    floor_disc(g, b, ('polished_blackstone_bricks', 'polished_blackstone'))
    for x in range(W):
        for z in range(D):
            if R - 1.3 < polar(x, z)[0] <= R + 0.35: g.S(x, b, z, 'polished_blackstone_bricks')
    g.field(14, 9, 32, 31, b, lambda x, y, z: ('black_concrete' if (x // 2 + z // 2) % 2 else 'gray_concrete', {}),
            line='gold_block', ball_r=3.2)
    # 원형 관중석 (바깥으로 올라감). 뒤쪽 단상과 서쪽 계단 도착 자리는 비움
    for x in range(W):
        for z in range(D):
            d, a = polar(x, z)
            if not (15.6 < d <= R - 1.25): continue
            if z >= 32 and 12 <= x <= 34: continue
            if x <= 9 and 12 <= z <= 30: continue
            tier = min(4, int(d - 15.6))
            aisle = int(a) % 45 < 5
            for y in range(b + 1, b + 1 + tier): g.S(x, y, z, 'polished_blackstone_bricks')
            dx, dz = x - CX, z - CZ
            face = ('east' if dx > 0 else 'west') if abs(dx) > abs(dz) else ('south' if dz > 0 else 'north')
            g.stair(x, b + 1 + tier, z, 'quartz' if aisle else 'red_nether_brick', face)
    # 난간 벽 + 깃발
    for x in range(W):
        for z in range(D):
            if R - 1.25 < polar(x, z)[0] <= R + 0.35:
                for y in range(b + 1, b + 7): g.S(x, y, z, 'gold_block' if y == b + 6 else 'polished_blackstone_bricks')
    for i, a in enumerate(range(15, 360, 30)):
        x, z = round(CX + (R - 0.6) * math.cos(math.radians(a))), round(CZ + (R - 0.6) * math.sin(math.radians(a)))
        g.F(x, b + 7, z, x, b + 9, z, 'polished_blackstone_wall')
        c = ['orange', 'light_blue', 'blue', 'white', 'red'][i % 5]
        g.banner(x, b + 10, z, 'north', c, [('rhombus', 'yellow'), ('border', 'black')], wall=False)
    # 조명탑 4개
    for a in (45, 135, 225, 315):
        tx, tz = round(CX + 18.4 * math.cos(math.radians(a))), round(CZ + 18.4 * math.sin(math.radians(a)))
        g.F(tx, b + 1, tz, tx, b + 9, tz, 'iron_block')
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                g.S(tx + dx, b + 10, tz + dz, 'iron_block')
                g.S(tx + dx, b + 11, tz + dz, 'sea_lantern' if (dx or dz) else 'glowstone')
    # 챔피언 단상
    g.F(15, b + 1, 32, 31, b + 1, 38, 'gold_block')
    g.F(16, b + 2, 33, 30, b + 2, 38, 'red_wool')
    for x in range(15, 32): g.stair(x, b + 1, 31, 'quartz', 'south')
    for x in range(16, 31): g.stair(x, b + 2, 32, 'quartz', 'south')
    g.F(18, b + 1, 39, 28, b + 2, 39, 'gold_block')
    g.F(18, b + 3, 39, 28, b + 8, 39, 'polished_blackstone_bricks')
    g.F(18, b + 9, 39, 28, b + 9, 39, 'gold_block')
    for x in (18, 28): g.F(x, b + 1, 39, x, b + 10, 39, 'gold_block')
    g.F(21, b + 3, 38, 25, b + 3, 38, 'gold_block')
    g.stair(23, b + 4, 38, 'quartz', 'south'); g.slab(22, b + 4, 38, 'smooth_quartz'); g.slab(24, b + 4, 38, 'smooth_quartz')
    crown(g, 23, b + 11, 39)
    for x in (19, 27):
        g.S(x, b + 3, 37, 'gold_block'); g.campfire(x, b + 4, 37)
    for x in (20, 26): g.banner(x, b + 7, 38, 'north', 'red', [('rhombus', 'yellow'), ('border', 'yellow')])
    g.banner(23, b + 7, 38, 'north', 'yellow', [('triangles_top', 'red'), ('circle', 'white'), ('border', 'red')])
    g.sign(21, b + 3, 34, 'north', ['§l포켓몬 리그', '챔피언', '옥상 결전장', '최후의 배틀'], wood='dark_oak', standing=True)
    g.sign(25, b + 3, 34, 'north', ['§l사천왕 전원 격파', '마스터볼 ×1', '챔피언 도전', '해금'], wood='dark_oak', standing=True)

    # ── 계단 (바닥을 다 깐 뒤에 뚫는다) ──
    for k, T in enumerate(ELITE): build_stair(g, k, T)
    return g
