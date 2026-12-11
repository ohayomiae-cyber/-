"""1~4번 관장 체육관: 민화(풀) · 웅(바위) · 키아웨(불꽃) · 코르니(격투)."""
import math
from gymlib import Gym, LEAF, FLOWERS


ROCK = lambda r: (lambda x, y, z: (r.choices(
    ['stone', 'andesite', 'tuff', 'cobblestone', 'granite', 'coal_ore', 'iron_ore', 'copper_ore', 'gold_ore'],
    [50, 15, 10, 10, 5, 3, 2, 2, 1])[0], {}))


# ═══════════════════ 1. 민화 — 향기로운 꽃 정원과 유리 온실 ═══════════════════
def minhwa(L):
    cut = 7
    g = Gym(45, 26, 47, seed=101); r = g.r
    W, D = g.W, g.D
    g.F(0, 0, 0, W - 1, 0, D - 1, 'grass_block', snowy=False)

    # 담장 (흰 회벽 + 기와) 과 정문
    for x in range(W):
        for z in range(D):
            if (x in (0, W - 1) or z == 0) and not (z == 0 and 18 <= x <= 26):
                g.S(x, 1, z, 'stone_bricks'); g.F(x, 2, z, x, 3, z, 'white_terracotta')
                g.slab(x, 4, z, 'deepslate_tile')
    for px in (18, 26):
        g.F(px, 1, 0, px, 6, 0, 'stripped_dark_oak_log', axis='y')
    g.F(17, 7, 0, 27, 7, 0, 'dark_oak_planks')
    for x in range(15, 30): g.slab(x, 8, 0, 'deepslate_tile')
    for x in (15, 29): g.slab(x, 7, 0, 'deepslate_tile', 'top')
    g.hsign(22, 6, 0, 'north', ['§l포켓몬 체육관', '관장 민화', '풀 타입', '꽃향기 정원'])
    for x in (19, 25): g.banner(x, 6, 1, 'south', 'pink', [('flower', 'white'), ('border', 'green')])

    # 앞뜰: 디딤돌 길
    for z in range(1, 14):
        for x in range(20, 25):
            g.S(x, 0, z, 'calcite')
        if z % 3 != 0: g.F(21, 0, z, 23, 0, z, 'smooth_stone')
    # 연못 + 붉은 다리 + 비단잉어
    for x in range(1, 18):
        for z in range(1, 14):
            d = ((x - 9) / 6.5) ** 2 + ((z - 7) / 5) ** 2
            if d <= 1:
                g.S(x, 0, z, 'clay')
                inner = ((x - 9) / 5.5) ** 2 + ((z - 7) / 4) ** 2 <= 1
                if inner:
                    g.S(x, 1, z, 'water', level=0)
                    if r.random() < 0.18: g.S(x, 2, z, 'lily_pad')
                else: g.S(x, 1, z, r.choice(['mossy_cobblestone', 'stone', 'mossy_stone_bricks']))
    for x in range(4, 15):
        y = 3 if 6 <= x <= 12 else 2
        g.S(x, y, 7, 'crimson_planks')
        for z in (6, 8):
            g.S(x, y + 1, z, 'crimson_fence'); g.S(x, y, z, 'crimson_slab', type='top', waterlogged=False)
    g.stair(3, 2, 7, 'crimson', 'east'); g.stair(15, 2, 7, 'crimson', 'west')
    g.stair(5, 3, 7, 'crimson', 'east') if False else None
    for i, v in enumerate([67108864, 117506305, 50660352, 917504]):
        g.entity('tropical_fish', 6.5 + i * 1.5, 1.2, 5.5 + (i % 2) * 3, Variant=v, PersistenceRequired=True, FromBucket=True)
    # 석등
    for x, z in ((17, 4), (27, 4), (17, 11), (27, 11)):
        g.S(x, 1, z, 'stone_bricks'); g.S(x, 2, z, 'stone_brick_wall'); g.lantern(x, 3, z); g.slab(x, 4, z, 'stone_brick')
    # 대나무 숲
    for x in range(29, 44):
        for z in range(1, 13):
            g.S(x, 0, z, 'podzol', snowy=False)
            if r.random() < 0.3: g.bamboo(x, 1, z, r.randint(6, 11))
    g.cherry(16, 1, 12, 4); g.cherry(28, 1, 12, 4)
    g.flowers(1, 1, 18, 13, 1, 0.12)

    # ── 본채 (향수 가게 + 다실) x 7..37, z 13..22 ──
    g.F(6, 1, 13, 38, 1, 23, 'stone_bricks')
    for x in range(19, 26): g.stair(x, 1, 12, 'stone_brick', 'south')
    for x in range(8, 37):
        for z in range(15, 22):
            g.S(x, 1, z, 'bamboo_mosaic' if x in (8, 36) or z in (15, 21) else ('birch_planks' if (x // 3 + z // 2) % 2 else 'stripped_bamboo_block'), **({} if x in (8, 36) or z in (15, 21) or (x // 3 + z // 2) % 2 else {'axis': 'x'}))
    posts_x = [7, 13, 19, 25, 31, 37]
    for z in (14, 22):
        for x in range(7, 38):
            if x in posts_x: g.F(x, 2, z, x, 7, z, 'stripped_dark_oak_log', axis='y'); continue
            g.S(x, 2, z, 'dark_oak_planks'); g.F(x, 3, z, x, 6, z, 'white_stained_glass' if z == 14 else 'white_terracotta')
            g.S(x, 7, z, 'dark_oak_planks')
    for x in (7, 37):
        for z in range(14, 23):
            if z in (14, 18, 22): g.F(x, 2, z, x, 7, z, 'stripped_dark_oak_log', axis='y'); continue
            g.S(x, 2, z, 'dark_oak_planks'); g.F(x, 3, z, x, 6, z, 'white_stained_glass'); g.S(x, 7, z, 'dark_oak_planks')
    g.clear(20, 2, 14, 24, 5, 14)
    for x in (20, 24): g.banner(x, 6, 13, 'north', 'pink', [('flower', 'white')])
    g.banner(22, 6, 13, 'north', 'lime', [('flower', 'pink'), ('border', 'white')])
    g.clear(20, 2, 22, 24, 5, 22)
    g.F(8, 8, 15, 36, 8, 21, 'dark_oak_planks')
    for x in range(10, 36, 5):
        for z in (16, 20): g.lantern(x, 7, z, hang=True)
    g.hip_roof(5, 12, 39, 23, 9, 'deepslate_tile', 'deepslate_tiles')
    # 향수 가게 (왼쪽)
    for x in range(9, 17):
        g.S(x, 2, 15, 'cherry_planks')
        g.S(x, 3, 15, 'brewing_stand' if x % 2 else 'decorated_pot', **({'has_bottle_0': True, 'has_bottle_1': True, 'has_bottle_2': x % 3 == 0} if x % 2 else {'facing': 'south', 'cracked': False, 'waterlogged': False}))
        g.S(x, 2, 18, 'cherry_planks'); g.slab(x, 3, 18, 'cherry', 'bottom')
    g.S(12, 4, 18, 'bell', attachment='floor', facing='south', powered=False) if False else g.S(12, 3, 18, 'bell', attachment='floor', facing='south', powered=False)
    for x in (10, 15): g.pot(x, 4, 18, r.choice(['pink_tulip', 'allium', 'lily_of_the_valley']))
    g.hsign(12, 6, 18, 'south', ['', '향수 가게', 'PERFUME', ''])
    # 다실 (오른쪽)
    g.slab(31, 2, 18, 'cherry', 'bottom'); g.slab(32, 2, 18, 'cherry', 'bottom')
    g.S(31, 3, 18, 'decorated_pot', facing='south', cracked=False, waterlogged=False); g.pot(32, 3, 18, 'cherry_sapling')
    for x, z in ((30, 18), (33, 18), (31, 17), (32, 17), (31, 19), (32, 19)): g.S(x, 2, z, 'pink_carpet')
    g.F(29, 2, 21, 35, 2, 21, 'dark_oak_slab', type='top', waterlogged=False)
    for x in (29, 32, 35): g.pot(x, 3, 21, r.choice(['pink_tulip', 'cherry_sapling', 'azure_bluet', 'flowering_azalea_bush']))
    g.banner(32, 5, 21, 'north', 'white', [('flower', 'pink'), ('stripe_bottom', 'green')])
    g.info_sign(19, 4, 21, 'north', L)
    g.sign(25, 4, 21, 'north', ['§l체육관 안내', '안쪽 온실이', '배틀 필드입니다', '꽃을 밟지 마세요'])

    # ── 유리 온실 (배틀 필드) x 3..41, z 23..46 ──
    g.walls(3, 23, 41, 46, 1, 3, 'stone_bricks')
    g.clear(20, 1, 23, 24, 3, 23)
    for x in range(20, 25): g.stair(x, 1, 23, 'stone_brick', 'north')
    def gh(x, y, z):
        return ('dark_oak_planks', {}) if z % 4 == 3 or x in (3, 41) or z in (23, 46) else ('glass', {})
    def ends(x, y, z):
        return ('dark_oak_planks', {}) if x % 4 == 0 else ('glass', {})
    h = g.barrel(3, 41, 23, 46, 4, 14, gh, ends)
    for z in (23, 46):
        for x in range(4, 41): g.S(x, 3, z, 'dark_oak_planks')
    for x in range(4, 41):
        for z in range(24, 46):
            g.S(x, 0, z, 'grass_block', snowy=False)
    for z in range(24, 46):
        for x in (13, 31): g.S(x, 0, z, 'dirt_path')
    for x in range(13, 32): g.S(x, 0, 25, 'dirt_path')
    g.field(14, 27, 30, 41, 0, ['grass_block', 'grass_block', 'moss_block'], line='calcite')
    # 화단 + 작은 벚나무 + 꽃
    for x0, x1 in ((4, 12), (32, 40)):
        g.flowers(x0, 24, x1, 45, 1, 0.45, FLOWERS + ['lily_of_the_valley', 'blue_orchid'])
        for z in range(26, 45, 5):
            g.S((x0 + x1) // 2, 1, z, 'flowering_azalea')
            g.tallgrass(x0 + 1, 1, z + 2, r.choice(['rose_bush', 'peony', 'lilac']))
    for x, z in ((8, 30), (36, 30), (8, 40), (36, 40)): g.cherry(x, 1, z, 4)
    for x in range(14, 31, 4):
        for z in (26, 42): pass
    for z in (29, 32, 35, 38):
        g.stair(12, 1, z, 'cherry', 'west'); g.stair(32, 1, z, 'cherry', 'east')
    # 매달린 등 / 포자꽃
    for z in range(27, 45, 4):
        for x in (16, 22, 28):
            top = h(x)
            g.chain(x, top - 3, z, top - 1); g.lantern(x, top - 4, z, hang=True)
    g.hangers(14, 5, 39, 24, 45, 6, lambda x, y, z: g.S(x, y, z, 'spore_blossom'))
    # 관장 다정자 (무대)
    g.F(16, 1, 42, 28, 1, 45, 'dark_oak_planks')
    for x in range(18, 27): g.stair(x, 1, 41, 'dark_oak', 'south')
    for x, z in ((16, 42), (28, 42), (16, 45), (28, 45)): g.F(x, 2, z, x, 5, z, 'stripped_dark_oak_log', axis='y')
    g.hip_roof(15, 41, 29, 45, 6, 'deepslate_tile', 'deepslate_tiles')
    for x in range(18, 27):
        for z in range(43, 46): g.S(x, 2, z, 'green_carpet' if (x + z) % 2 else 'lime_carpet')
    g.slab(22, 2, 43, 'cherry'); g.pot(22, 3, 43, 'pink_tulip')
    g.stair(22, 2, 45, 'cherry', 'south')
    g.sign(20, 2, 42, 'north', ['§l관장 민화', '풀 타입', 'Lv.30', '향기로 맞이합니다'], standing=True)
    # 작은 연못 (온실 안)
    g.walls(5, 41, 11, 45, 1, 1, 'mossy_stone_bricks')
    g.F(6, 1, 42, 10, 1, 44, 'water', level=0)
    for x, z in ((7, 42), (9, 44)): g.S(x, 2, z, 'lily_pad')
    g.cut = cut
    return g


# ═══════════════════ 2. 웅 — 산을 깎아 만든 바위 요새와 동굴 경기장 ═══════════════════
def woong(L):
    cut = 9
    g = Gym(47, 34, 47, seed=202); r = g.r
    W, D = g.W, g.D
    g.F(0, 0, 0, W - 1, 0, D - 1, 'grass_block', snowy=False)
    rock = ROCK(r)
    # 산
    g.ell(23, -2, 31, 23, 32, 17, rock, noise=0.12, ymin=0)
    g.surface(0, 14, W - 1, D - 1, lambda x, y, z, n: ('grass_block', {'snowy': False}) if y >= 3 and r.random() < 0.65 else
              (('moss_block', {}) if y >= 3 and r.random() < 0.3 else None), only=('stone', 'andesite', 'tuff', 'cobblestone', 'granite'))
    for _ in range(9):
        x, z = r.randint(6, 40), r.randint(20, 44)
        y = g.top_y(x, z)
        if 4 <= y <= 24 and g.G(x, y, z) in ('grass_block', 'moss_block'): g.spruce(x, y + 1, z, r.randint(5, 7))
    # 동굴
    g.ell(23, 1, 31, 18.5, 15, 12.5, None, mode='carve', noise=0.06, ymin=1)
    for x in range(4, 43):
        for z in range(18, 45):
            if g.air(x, 1, z): g.S(x, 0, z, r.choice(['stone', 'andesite', 'tuff']))
    # 요새 정면
    g.FR(9, 1, 12, 37, 14, 13, ['stone_bricks', 'stone_bricks', 'cracked_stone_bricks', 'mossy_stone_bricks'])
    for x0 in (8, 33):
        g.FR(x0, 1, 10, x0 + 5, 18, 14, ['stone_bricks', 'stone_bricks', 'cracked_stone_bricks', 'mossy_stone_bricks'])
        for x in range(x0, x0 + 6):
            for z in (10, 14):
                if (x + z) % 2 == 0: g.S(x, 19, z, 'stone_bricks')
        for z in range(10, 15):
            for x in (x0, x0 + 5):
                if z % 2 == 0: g.S(x, 19, z, 'stone_bricks')
        g.F(x0 + 2, 8, 9, x0 + 3, 12, 9, 'air'); g.F(x0 + 2, 8, 10, x0 + 3, 12, 10, 'iron_bars')
    for x in range(9, 38):
        if x % 2 == 0: g.S(x, 15, 12, 'stone_bricks')
    # 아치 입구 + 터널
    for z in range(9, 22):
        for x in range(17, 30):
            for y in range(1, 11):
                d = ((x - 23) / 4.5) ** 2 + ((y - 0.5) / 8) ** 2
                if d <= 1: g.S(x, y, z, 'air')
                elif d <= 1.35 and 14 <= z <= 21 and not g.air(x, y, z): g.S(x, y, z, 'stone_bricks')
                elif d <= 1.35 and z == 12: g.S(x, y, z, 'chiseled_stone_bricks')
        for x in range(19, 28): g.S(x, 0, z, 'stone_bricks')
    g.text('GYM', 29, 14, 11, 'raw_gold_block')
    for x in (17, 29): g.wtorch(x, 6, 11, 'north')
    g.info_sign(18, 2, 11, 'north', L, wood='spruce')
    # 레일 + 광차
    for z in range(0, 26):
        g.S(23, 0, z, 'stone_bricks'); g.S(23, 1, z, 'rail', shape='north_south', waterlogged=False)
    g.entity('minecart', 23.5, 1.1, 4.5); g.entity('chest_minecart', 23.5, 1.1, 24.5)
    # 앞마당: 흙길, 바위, 화석 전시, 야외 주방
    for z in range(0, 9):
        for x in range(19, 28):
            if x != 23: g.S(x, 0, z, r.choice(['coarse_dirt', 'dirt_path', 'coarse_dirt']))
    for x, z in ((3, 11), (44, 11), (14, 2), (32, 3)): g.boulder(x, 1, z, 1.7)
    # 화석 (뼈 블록 공룡)
    g.F(3, 1, 3, 13, 1, 7, 'polished_andesite')
    for x in range(5, 12): g.S(x, 4, 5, 'bone_block', axis='x')
    for x in (6, 10): g.F(x, 2, 5, x, 3, 5, 'bone_block', axis='y')
    for x in (7, 8, 9):
        g.S(x, 3, 4, 'bone_block', axis='z'); g.S(x, 3, 6, 'bone_block', axis='z')
    g.S(12, 5, 5, 'bone_block', axis='y'); g.S(12, 6, 5, 'bone_block', axis='x'); g.S(13, 6, 5, 'skeleton_skull', rotation=12)
    g.S(4, 3, 5, 'bone_block', axis='x'); g.S(3, 2, 5, 'bone_block', axis='x')
    g.sign(8, 2, 2, 'north', ['', '화석 전시', '태고의 바위 포켓몬', ''], wood='spruce')
    g.S(8, 1, 2, 'polished_andesite') if False else None
    # 야외 주방 (브리더의 요리)
    g.campfire(37, 1, 5); g.S(37, 2, 5, 'water_cauldron', level=3)
    for x in range(34, 41):
        for z in (2, 8): g.S(x, 1, z, 'stripped_spruce_log', axis='x')
    g.slab(41, 1, 5, 'spruce', 'top'); g.slab(42, 1, 5, 'spruce', 'top'); g.S(41, 2, 5, 'cake', bites=0)
    g.S(43, 1, 4, 'smoker', facing='west', lit=False); g.S(43, 1, 6, 'barrel', facing='up', open=False)
    g.hsign(37, 4, 5, 'south', ['', '브리더의 주방', '', '']) if False else None

    # 동굴 내부: 배틀 필드, 관중석, 관장 바위단
    g.field(15, 24, 31, 40, 0, ['stone', 'andesite', 'cobblestone', 'tuff'], line='calcite')
    g.stands('z', 24, 40, 13, -1, 4, 'stone_brick', 'stone_bricks', aisle_every=6, aisle_seat='mossy_stone_brick')
    g.stands('z', 24, 40, 33, 1, 4, 'stone_brick', 'stone_bricks', aisle_every=6, aisle_seat='mossy_stone_brick')
    for z in range(24, 41, 4):
        for x in (14, 32):
            g.S(x, 1, z, 'spruce_fence'); g.lantern(x, 2, z)
    g.F(17, 1, 42, 29, 2, 45, 'stone_bricks')
    for x in range(19, 28): g.stair(x, 1, 41, 'stone_brick', 'south'); g.stair(x, 2, 42, 'stone_brick', 'south')
    g.F(18, 2, 43, 28, 2, 45, 'polished_granite')
    g.stair(23, 3, 45, 'granite', 'south'); g.S(22, 3, 45, 'granite_slab', type='bottom', waterlogged=False); g.S(24, 3, 45, 'granite_slab', type='bottom', waterlogged=False)
    g.boulder(17, 3, 44, 1.5); g.boulder(29, 3, 44, 1.5)
    g.sign(21, 3, 43, 'north', ['§l관장 웅', '바위 타입', 'Lv.40', '단단한 의지!'], wood='spruce', standing=True)
    for x in range(20, 27): g.S(x, 1, 22, 'polished_andesite')
    # 종유석, 광맥, 천장 랜턴
    g.hangers(45, 5, 41, 19, 44, 3, lambda x, y, z: g.dripstone(x, y, z, r.randint(1, 3), up=False))
    for _ in range(80):
        x, y, z = r.randint(4, 42), r.randint(2, 15), r.randint(18, 44)
        if not g.air(x, y, z) and any(g.air(x + dx, y, z + dz) for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            g.S(x, y, z, r.choice(['amethyst_block', 'raw_iron_block', 'raw_gold_block', 'raw_copper_block', 'glowstone']))
    for x, z in ((19, 28), (27, 28), (19, 36), (27, 36)):
        cy = g.ceil_y(x, 3, z)
        if cy: g.chain(x, cy - 3, z, cy - 1); g.lantern(x, cy - 4, z, hang=True)
    # 돌봄방 (왼쪽 굴) / 광부 창고 (오른쪽 굴)
    g.ell(8, 1, 21, 5, 4, 3.5, None, mode='carve', ymin=1); g.clear(9, 1, 20, 16, 3, 22)
    g.F(4, 0, 18, 15, 0, 24, 'spruce_planks')
    g.bed(5, 1, 20, 'brown', 'west'); g.bed(5, 1, 22, 'red', 'west')
    g.S(9, 1, 19, 'hay_block', axis='y'); g.S(10, 1, 19, 'composter', level=3); g.S(11, 1, 19, 'water_cauldron', level=3)
    g.lantern(8, 1, 23); g.sign(12, 2, 23, 'north', ['', '포켓몬 돌봄방', '', ''], wood='spruce') if False else None
    g.ell(38, 1, 21, 5, 4, 3.5, None, mode='carve', ymin=1); g.clear(30, 1, 20, 37, 3, 22)
    g.F(31, 0, 18, 42, 0, 24, 'spruce_planks')
    for x, z in ((40, 19), (41, 20), (41, 22)): g.S(x, 1, z, 'barrel', facing='up', open=False)
    g.S(36, 1, 19, 'anvil', facing='north'); g.S(37, 1, 19, 'grindstone', face='floor', facing='north'); g.S(38, 1, 19, 'smithing_table')
    g.lantern(36, 1, 23)
    g.cut = cut
    # 산을 깎다 남은 외톨이 블록 정리(주변 26칸이 모두 비어 있으면 제거)
    for (x, y, z), (n, _) in list(g.g.items()):
        if y > 0 and n in ('moss_block', 'stone', 'andesite', 'tuff', 'cobblestone', 'granite', 'grass_block', 'dirt') and \
                all(g.air(x + a, y + b, z + c) for a in (-1, 0, 1) for b in (-1, 0, 1) for c in (-1, 0, 1) if (a, b, c) != (0, 0, 0)):
            g.S(x, y, z, 'air')
    return g


# ═══════════════════ 3. 키아웨 — 화산과 알로라 불꽃 춤 무대 ═══════════════════
def kiawe(L):
    cut = 7
    g = Gym(47, 40, 47, seed=303); r = g.r
    W, D = g.W, g.D
    g.F(0, 0, 0, W - 1, 0, D - 1, 'grass_block', snowy=False)
    for x in range(W):
        for z in range(0, 6): g.S(x, 0, z, 'sand')
    VOLC = lambda x, y, z: (r.choices(['basalt', 'blackstone', 'tuff', 'smooth_basalt', 'magma_block'], [30, 30, 15, 15, 4])[0],
                            {'axis': 'y'} if False else {})
    def volc(x, y, z):
        n = r.choices(['basalt', 'blackstone', 'tuff', 'smooth_basalt', 'magma_block'], [30, 30, 15, 15, 4])[0]
        return (n, {'axis': 'y'} if n == 'basalt' else {})
    # 화산
    for y in range(0, 36):
        rad = 16 - y * 12 / 35
        g.cyl(23, 38, rad, y, y, volc)
    g.cyl(23, 38, 2.6, 31, 35, 'air')
    g.cyl(23, 38, 2.6, 31, 31, 'lava')
    for i in range(30, 36):
        for p in g.g.copy():
            pass
        break
    for ang in (-50, -25, 0, 25, 50):
        a = math.radians(ang)
        for y in range(1, 32):
            rad = 16 - y * 12 / 35
            x, z = round(23 + rad * math.sin(a)), round(38 - rad * math.cos(a))
            if not g.air(x, y, z): g.S(x, y, z, 'magma_block')
    # 화산 속 관장의 방
    g.ell(23, 1, 36, 9, 9, 6.5, None, mode='carve', ymin=1)
    g.F(13, 0, 28, 33, 0, 44, 'blackstone')
    for x0 in (15, 28):
        g.walls(x0, 31, x0 + 3, 39, 1, 1, 'polished_blackstone_bricks')
        g.F(x0 + 1, 0, 32, x0 + 2, 0, 38, 'magma_block'); g.F(x0 + 1, 1, 32, x0 + 2, 1, 38, 'lava', level=0)
    g.F(19, 1, 37, 27, 2, 41, 'obsidian'); g.F(20, 3, 39, 26, 3, 41, 'crying_obsidian') if False else None
    for x in range(20, 27): g.stair(x, 1, 36, 'polished_blackstone', 'south'); g.stair(x, 2, 37, 'polished_blackstone', 'south')
    g.F(20, 2, 38, 26, 2, 41, 'polished_blackstone_bricks')
    for x, z in ((19, 37), (27, 37), (19, 41), (27, 41)): g.S(x, 3, z, 'magma_block'); g.campfire(x, 4, z)
    g.stair(23, 3, 41, 'polished_blackstone', 'south')
    g.sign(21, 3, 39, 'north', ['§l관장 키아웨', '불꽃 타입', 'Lv.45', '불꽃의 춤을 보라!'], wood='jungle', standing=True)
    g.hangers(8, 16, 30, 31, 41, 4, lambda x, y, z: g.S(x, y, z, 'shroomlight'))
    # 띠집(롱하우스) x 8..38, z 6..26
    g.F(8, 1, 6, 38, 17, 26, 'air')
    for x in range(8, 39):
        for z in range(6, 27):
            g.S(x, 0, z, 'bamboo_mosaic' if (x + z) % 4 else 'bamboo_planks')
    posts = [(x, z) for x in (8, 13, 18, 28, 33, 38) for z in (6, 16, 26)] + [(8, 11), (38, 11), (8, 21), (38, 21)]
    for x, z in posts: g.F(x, 1, z, x, 7, z, 'jungle_log', axis='y')
    for x in range(8, 39):
        for z in (6, 26):
            if not (18 < x < 28) and g.air(x, 1, z): g.S(x, 1, z, 'bamboo_fence')
    for z in range(6, 27):
        for x in (8, 38):
            if g.air(x, 1, z): g.S(x, 1, z, 'bamboo_fence')
    g.gable_roof(6, 4, 40, 27, 8, 'bamboo_mosaic', 'hay_block', axis='z', slope=2)
    for x in range(9, 38):
        for z in (6, 26): g.S(x, 7, z, 'stripped_jungle_log', axis='x')
    # 배틀 필드 + 횃불 + 관중석
    g.field(15, 8, 31, 24, 0, ['smooth_red_sandstone', 'red_sandstone', 'terracotta', 'red_terracotta'])
    for x in range(14, 33, 4):
        for z in (7, 25):
            g.S(x, 1, z, 'bamboo_fence'); g.S(x, 2, z, 'bamboo_fence'); g.campfire(x, 3, z)
    for z in range(11, 24, 4):
        for x in (14, 32):
            g.S(x, 1, z, 'bamboo_fence'); g.S(x, 2, z, 'bamboo_fence'); g.campfire(x, 3, z)
    g.stands('z', 8, 24, 12, -1, 2, 'jungle', 'jungle_planks')
    g.stands('z', 8, 24, 34, 1, 2, 'jungle', 'jungle_planks')
    for x in (18, 28):
        for z in (10, 22): pass
    g.ell(23, 1, 27, 4.5, 5.5, 4, None, mode='carve', ymin=1)
    g.F(19, 0, 24, 27, 0, 31, 'blackstone')
    # 토템 정문, 해변, 야자수, 횃불
    for tx in (16, 30):
        g.F(tx, 1, 3, tx, 7, 3, 'stripped_jungle_log', axis='y')
        g.S(tx, 3, 2, 'jack_o_lantern', facing='north'); g.S(tx, 6, 2, 'carved_pumpkin', facing='north')
        g.campfire(tx, 8, 3)
    for z in range(0, 6):
        for x in range(20, 27): g.S(x, 0, z, 'bamboo_planks')
    for (x, z, lean) in ((3, 2, (1, 0)), (10, 1, (0, 1)), (36, 1, (0, 1)), (43, 3, (-1, 0)), (2, 24, (1, 0)), (44, 22, (-1, 0))):
        g.palm(x, 1, z, r.randint(6, 8), lean)
    g.hsign(23, 5, 6, 'north', ['§l포켓몬 체육관', '관장 키아웨', '불꽃 타입', '알로하!'], wood='jungle')
    g.info_sign(19, 2, 7, 'north', L, wood='jungle') if False else None
    g.sign(19, 1, 5, 'north', [f"§l{L['no']}번째 체육관", f"관장 {L['name']}", f"{L['type']} · Lv.{L['lv']}", f"TM {L['tm']}"], wood='jungle', standing=True)
    # 목장 (왼쪽)
    for x in range(0, 8):
        for z in range(7, 23):
            if x in (0, 7) or z in (7, 22):
                if not (x == 7 and 13 <= z <= 14): g.S(x, 1, z, 'oak_fence')
    g.walls(1, 16, 6, 21, 1, 4, 'red_terracotta'); g.clear(3, 1, 16, 4, 3, 16)
    g.gable_roof(0, 15, 7, 22, 5, 'spruce', 'spruce_planks', axis='z')
    for x, z in ((2, 9), (3, 9), (2, 10)): g.S(x, 1, z, 'hay_block', axis='y')
    g.S(5, 1, 17, 'powder_snow_cauldron', level=3); g.S(4, 1, 20, 'powder_snow_cauldron', level=3); g.S(2, 1, 20, 'barrel', facing='up', open=False)
    for i in range(2):
        g.entity('cow', 3.5 + i * 2, 1.0, 11.5 + i * 2, PersistenceRequired=True)
    g.sign(7, 2, 13, 'east', ['', '파니올라 목장', '신선한 우유', ''], wood='spruce') if False else None
    # 불꽃 춤 연습장 (오른쪽)
    g.campfire(42, 1, 13)
    for a in range(0, 360, 45):
        x, z = round(42 + 3 * math.cos(math.radians(a))), round(13 + 3 * math.sin(math.radians(a)))
        g.S(x, 1, z, 'stripped_jungle_log', axis='x' if a in (90, 270) else 'z')
    for z in (8, 18):
        g.S(41, 1, z, 'bamboo_fence'); g.S(41, 2, z, 'bamboo_fence'); g.campfire(41, 3, z)
    g.cut = cut
    return g


# ═══════════════════ 4. 코르니 — 수련의 탑과 롤러 링크 ═══════════════════
def korni(L):
    cut = 9
    g = Gym(45, 48, 45, seed=404); r = g.r
    W, D = g.W, g.D
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, 'smooth_stone' if (x // 3 + z // 3) % 2 else 'polished_andesite')
    SB = ['stone_bricks', 'stone_bricks', 'stone_bricks', 'cracked_stone_bricks', 'mossy_stone_bricks']
    # 도장 홀 x 3..41, z 4..22
    g.FR(3, 1, 4, 41, 11, 22, SB)
    g.F(4, 1, 5, 40, 11, 21, 'air')
    g.walls(3, 4, 41, 22, 9, 9, 'red_nether_bricks')
    g.F(3, 12, 4, 41, 12, 22, 'stone_bricks')
    for x in range(3, 42):
        for z in (4, 22):
            if x % 2 == 0: g.S(x, 13, z, 'stone_bricks')
    for z in range(4, 23):
        for x in (3, 41):
            if z % 2 == 0: g.S(x, 13, z, 'stone_bricks')
    for z in range(7, 21, 4):
        for x in (3, 41): g.F(x, 3, z, x, 7, z + 1, 'glass')
    for x in range(7, 38, 5):
        if not 18 <= x <= 26: g.F(x, 3, 4, x + 1, 7, 4, 'glass')
    for x in range(19, 26):
        for y in range(1, 9):
            if ((x - 22) / 3.6) ** 2 + ((y - 0.5) / 7.5) ** 2 <= 1: g.S(x, y, 4, 'air')
    g.text('GYM', 28, 11, 3, 'red_concrete') if False else None
    g.F(4, 0, 5, 40, 0, 21, 'polished_diorite')
    # 롤러 링크 (배틀 필드)
    for x in range(5, 40):
        for z in range(6, 21):
            d = ((x - 22) / 15.5) ** 2 + ((z - 13) / 7) ** 2
            if d <= 1: g.S(x, 0, z, 'smooth_quartz')
            if 1 < d <= 1.22:
                if not (19 <= x <= 25):
                    g.S(x, 1, z, 'white_concrete'); g.S(x, 2, z, 'glass_pane')
            if 0.84 < d <= 1: g.S(x, 0, z, 'red_concrete' if z < 13 else 'blue_concrete')
    g.field(14, 7, 30, 19, 0, 'smooth_quartz', line='light_blue_concrete', ball_r=2.2, boxes=False)
    for x in range(4, 41, 4):
        for z in (6, 20): pass
    for x in (5, 39):
        for z in (7, 19): g.banner(x if x == 5 else x, 6, z, 'east' if x == 5 else 'west', 'red' if z == 7 else 'blue', [('cross', 'white')]) if False else None
    for z in range(6, 21, 4):
        g.banner(4, 8, z, 'east', 'red', [('stripe_center', 'white'), ('border', 'black')])
        g.banner(40, 8, z, 'west', 'blue', [('stripe_center', 'white'), ('border', 'black')])
    for x in range(6, 39, 6): g.chandelier(x, 11, 13, drop=2, size=1)
    g.info_sign(18, 3, 5, 'south', L, wood='spruce')
    g.sign(26, 3, 5, 'south', ['§l롤러 링크', '스케이트를 신고', '배틀에 임하라!', ''], wood='spruce')
    # 관장 단상
    g.F(19, 1, 20, 25, 1, 21, 'stone_bricks'); g.F(20, 2, 21, 24, 2, 21, 'red_carpet')
    g.sign(22, 2, 20, 'north', ['§l관장 코르니', '격투 타입', 'Lv.50', '자, 겨뤄보자!'], wood='spruce', standing=True)
    # 탑으로 가는 통로
    g.FR(18, 1, 22, 26, 7, 27, SB); g.F(19, 1, 22, 25, 6, 27, 'air')
    # 수련의 탑 center (22, 34) r 9
    cx, cz = 22, 34
    g.cyl(cx, cz, 9, 1, 40, lambda x, y, z: (r.choice(SB), {}), hollow=True, thick=1.6)
    for y in (10, 20, 30): g.cyl(cx, cz, 9.3, y, y, 'red_nether_bricks', hollow=True, thick=0.8)
    g.clear(19, 1, 25, 25, 6, 27)
    for y0 in (6, 15, 24, 31):
        for a in range(0, 360, 45):
            x, z = round(cx + 8.8 * math.cos(math.radians(a + y0 * 7))), round(cz + 8.8 * math.sin(math.radians(a + y0 * 7)))
            g.F(x, y0, z, x, y0 + 2, z, 'glass_pane')
    g.disc(cx, 0, cz, 8, 'spruce_planks')
    # 나선 계단
    steps = 66
    for t in range(steps):
        ang = math.radians(t * 9 + 100)
        y = 1 + t // 2
        for rr in (6.8, 7.8):
            x, z = round(cx + rr * math.cos(ang)), round(cz + rr * math.sin(ang))
            if t % 2 == 0: g.stair(x, y, z, 'stone_brick', 'east' if False else ('north', 'east', 'south', 'west')[int(((t * 9 + 100 + 90) % 360) // 90)])
            else: g.S(x, y, z, 'stone_bricks')
    # 최상층 사원 바닥(y34)
    end_ang = (steps * 9 + 100) % 360
    for x in range(cx - 9, cx + 10):
        for z in range(cz - 9, cz + 10):
            d = math.hypot(x - cx, z - cz)
            if d > 8.4: continue
            a = math.degrees(math.atan2(z - cz, x - cx)) % 360
            if d > 6.3 and (end_ang - 110) % 360 <= a <= end_ang % 360 if (end_ang - 110) % 360 < end_ang % 360 else False: continue
            g.S(x, 34, z, 'polished_andesite' if d > 3 else 'chiseled_stone_bricks')
    g.disc(cx, 41, cz, 9, 'stone_bricks')
    for a in range(0, 360, 20):
        x, z = round(cx + 8.6 * math.cos(math.radians(a))), round(cz + 8.6 * math.sin(math.radians(a)))
        if (a // 20) % 2 == 0: g.S(x, 42, z, 'stone_bricks')
    g.F(cx, 42, cz, cx, 43, cz, 'quartz_pillar', axis='y')
    g.ell(cx, 45.5, cz, 2.4, 2.4, 2.4, lambda x, y, z: (r.choice(['pearlescent_froglight', 'ochre_froglight', 'verdant_froglight', 'diamond_block', 'amethyst_block']), {'axis': 'y'} if False else {}))
    for (x, y, z), (n, p) in list(g.g.items()):
        if n.endswith('froglight') and not p: g.g[(x, y, z)] = (n, {'axis': 'y'})
    # 사원 내부: 열쇠돌 제단
    g.F(cx, 35, cz, cx, 36, cz, 'quartz_pillar', axis='y')
    g.ell(cx, 38, cz, 1.6, 1.6, 1.6, lambda x, y, z: (r.choice(['diamond_block', 'amethyst_block', 'emerald_block']), {}))
    for dx, dz in ((3, 0), (-3, 0), (0, 3), (0, -3)):
        g.S(cx + dx, 35, cz + dz, 'red_carpet'); g.candle(cx + dx, 36, cz + dz, 'red') if False else g.lantern(cx + dx, 35, cz + dz)
    g.sign(cx, 35, cz - 2, 'north', ['§l수련의 탑', '마음과 몸을', '하나로', ''], wood='spruce', standing=True)
    for y in range(36, 41, 4): g.chandelier(cx, 40, cz + 5, drop=2, size=0) if False else None
    # 1층 수련실
    for dx in (-4, 4):
        cyy = 40
        g.chain(cx + dx, 5, cz, 8); g.F(cx + dx, 3, cz, cx + dx, 4, cz, 'red_wool' if dx < 0 else 'blue_wool')
    g.chain(cx, 5, cz + 4, 8); g.F(cx, 3, cz + 4, cx, 4, cz + 4, 'brown_wool')
    g.F(cx - 2, 9, cz - 2, cx + 2, 9, cz + 2, 'spruce_planks')
    for d in range(-9, 10):                                     # 샌드백을 거는 들보: 탑 벽에서 벽까지
        if g.air(cx + d, 9, cz): g.S(cx + d, 9, cz, 'stripped_spruce_log', axis='x')
        if d > 2 and g.air(cx, 9, cz + d): g.S(cx, 9, cz + d, 'stripped_spruce_log', axis='z')
    for x, z in ((cx - 5, cz - 4), (cx + 5, cz - 4)): g.S(x, 1, z, 'anvil', facing='north')
    for x in range(cx - 3, cx + 4):
        for z in range(cz - 2, cz + 3): g.S(x, 1, z, 'red_carpet' if x < cx else 'blue_carpet')
    for a in range(0, 360, 60):
        x, z = round(cx + 7.6 * math.cos(math.radians(a + 30))), round(cz + 7.6 * math.sin(math.radians(a + 30)))
        if g.air(x, 4, z) and any(g.full(g.G(x + ddx, 4, z + ddz)) for ddx, ddz in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            g.S(x, 4, z, 'target', power=0)
    # 스케이트 파크 (탑 양옆)
    for c in (6.5, 37.5):
        for x in range(int(c - 5.5), int(c + 6.5)):
            o = abs(x - c)
            for z in range(26, 44):
                if o >= 5: g.F(x, 1, z, x, 4, z, 'polished_andesite'); g.S(x, 5, z, 'chain', axis='z', waterlogged=False)
                elif o >= 4: g.F(x, 1, z, x, 2, z, 'polished_andesite'); g.stair(x, 3, z, 'polished_andesite', 'west' if x < c else 'east')
                elif o >= 3: g.S(x, 1, z, 'polished_andesite'); g.slab(x, 2, z, 'polished_andesite')
                elif o >= 2: g.slab(x, 1, z, 'polished_andesite')
                else: g.S(x, 0, z, 'smooth_stone')
        for z in (26, 43): pass
    for x in range(1, 13):
        g.S(x, 1, 44, 'iron_bars')
    # 앞마당: 화로 + 깃발
    for x in (8, 36):
        g.S(x, 1, 1, 'stone_bricks'); g.campfire(x, 2, 1)
        g.S(x + 3, 1, 1, 'spruce_fence'); g.S(x + 3, 2, 1, 'spruce_fence'); g.banner(x + 3, 3, 1, 'north', 'red' if x < 20 else 'blue', [('cross', 'white'), ('border', 'black')], wall=False)
    g.cut = cut
    return g
