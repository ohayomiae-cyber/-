"""5~8번 관장 체육관: 초련(에스퍼) · 전진(전기) · 아세로라(고스트) · 성호(강철)."""
import math
from gymlib import Gym, LEAF


def glass_railing(g, x1, z1, x2, z2, y, n='glass_pane'):
    for x in range(x1, x2 + 1):
        for z in range(z1, z2 + 1):
            if (x in (x1, x2) or z in (z1, z2)) and g.air(x, y, z): g.S(x, y, z, n)


# ═══════════════════ 5. 초련 — 검은 모노리스와 떠 있는 역피라미드 ═══════════════════
def choryeon(L):
    g = Gym(47, 46, 47, seed=505); r = g.r
    g.cut = 9
    W, D = g.W, g.D
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, 'polished_blackstone' if (x + z) % 2 else 'blackstone')
    # 앞마당: 보라색 길과 떠다니는 수정
    for z in range(0, 4):
        for x in range(19, 28): g.S(x, 0, z, 'purpur_block')
    for x in (19, 27):
        for z in range(0, 4): g.S(x, 0, z, 'crying_obsidian')
    for x, z, h in ((5, 1, 5), (41, 1, 5), (12, 2, 7), (34, 2, 7)):
        g.S(x, 1, z, 'polished_blackstone_bricks'); g.S(x, 2, z, 'end_rod', facing='up')
        g.ell(x, h, z, 0.9, 1.6, 0.9, 'amethyst_block')
        g.S(x, h + 2, z, 'amethyst_cluster', facing='up', waterlogged=False)
    # ── 로비 (세 개의 방) x 4..42, z 4..16 ──
    g.F(4, 1, 4, 42, 9, 16, 'polished_blackstone_bricks')
    g.F(5, 1, 5, 41, 8, 15, 'air')
    for x in range(4, 43):
        g.S(x, 10, 4, 'purpur_block'); g.S(x, 10, 16, 'purpur_block')
    for z in range(4, 17):
        g.S(4, 10, z, 'purpur_block'); g.S(42, 10, z, 'purpur_block')
    for x in range(6, 41, 4):
        if not 19 <= x <= 27: g.F(x, 3, 4, x + 1, 7, 4, 'purple_stained_glass')
    g.F(21, 1, 4, 25, 6, 4, 'air')
    g.F(20, 1, 4, 20, 7, 4, 'crying_obsidian'); g.F(26, 1, 4, 26, 7, 4, 'crying_obsidian'); g.F(20, 7, 4, 26, 7, 4, 'crying_obsidian')
    g.F(21, 1, 4, 25, 1, 4, 'purpur_slab', type='bottom', waterlogged=False)
    g.info_sign(19, 3, 3, 'north', L, glow=True, color='magenta')
    g.hsign(23, 8, 3, 'north', ['§l포켓몬 체육관', '관장 초련', '에스퍼 타입', '마음의 방'], wood='crimson')
    # 방 나누기
    for x in (16, 30):
        g.F(x, 1, 5, x, 8, 15, 'polished_blackstone_bricks')
    # 가운데 방(입구): 거울의 방 — 사방이 유리, 뒤쪽 문 없음
    for x in range(17, 30):
        for z in range(5, 16):
            g.S(x, 0, z, 'black_concrete' if (x + z) % 2 else 'magenta_concrete')
    for z in range(6, 15, 2):
        g.F(17, 2, z, 17, 6, z, 'tinted_glass'); g.F(29, 2, z, 29, 6, z, 'tinted_glass')
    g.door(16, 1, 13, 'crimson_door', 'west'); g.door(30, 1, 13, 'crimson_door', 'east')
    g.sign(23, 3, 15, 'north', ['§l수수께끼', '정답은 막힌 벽이', '아닌 양옆에', '있다'], wood='crimson', glow=True, color='magenta')
    g.chandelier(23, 8, 10, drop=2, core='amethyst_block', ring='crying_obsidian', soul=True)
    # 왼쪽 방: 서재 (마법책)
    for x in range(5, 16):
        for z in range(5, 16): g.S(x, 0, z, 'dark_oak_planks')
    g.bookshelf_wall(5, 1, 15, 15, 6, 15); g.bookshelf_wall(5, 1, 5, 5, 6, 15)
    g.F(6, 1, 5, 15, 6, 5, 'bookshelf')
    g.F(8, 3, 5, 9, 5, 5, 'purple_stained_glass')
    g.S(10, 1, 10, 'enchanting_table')
    for x, z in ((8, 8), (12, 8), (8, 12), (12, 12)): g.S(x, 1, z, 'chiseled_bookshelf', facing='north', **{f'slot_{i}_occupied': (i % 2 == 0) for i in range(6)})
    g.S(10, 1, 13, 'lectern', facing='south', has_book=False, powered=False)
    for x, z in ((7, 10), (13, 10)): g.candle(x, 1, z, 'purple', 4)
    g.door(6, 1, 15, 'crimson_door', 'south')
    g.clear(6, 1, 16, 6, 2, 16)
    # 오른쪽 방: 명상실 (수정 구슬)
    for x in range(31, 42):
        for z in range(5, 16): g.S(x, 0, z, 'purple_carpet' if False else 'purpur_block')
    for x in range(33, 40):
        for z in range(7, 14):
            if math.hypot(x - 36, z - 10) < 3.6: g.S(x, 1, z, 'magenta_carpet' if math.hypot(x - 36, z - 10) > 2 else 'white_carpet')
    g.S(36, 1, 10, 'quartz_pillar', axis='y'); g.S(36, 2, 10, 'tinted_glass') if False else g.S(36, 2, 10, 'pearlescent_froglight', axis='y')
    for a in range(0, 360, 60):
        x, z = round(36 + 4.6 * math.cos(math.radians(a))), round(10 + 4.6 * math.sin(math.radians(a)))
        g.candle(x, 1, z, 'magenta', 3)
    g.S(41, 2, 7, 'amethyst_cluster', facing='west', waterlogged=False) if False else None
    for z in (7, 13): g.S(40, 1, z, 'budding_amethyst'); g.S(40, 2, z, 'amethyst_cluster', facing='up', waterlogged=False)
    g.door(40, 1, 15, 'crimson_door', 'south')
    g.clear(40, 1, 16, 40, 2, 16)
    # ── 배틀홀 x 3..43, z 16..46 ──
    def wallmat(x, y, z):
        return ('crying_obsidian', {}) if (x + z) % 6 == 0 and y < 18 else ('black_concrete', {})
    for x in range(3, 44):
        for z in range(16, 47):
            if x in (3, 43) or z in (16, 46):
                for y in range(1, 20):
                    n, p = wallmat(x, y, z); g.S(x, y, z, n, **p)
    g.clear(6, 1, 16, 6, 2, 16); g.clear(40, 1, 16, 40, 2, 16)
    for x in range(3, 44):
        for z in range(16, 47):
            g.S(x, 20, z, 'black_concrete')
            if 6 <= x <= 40 and 19 <= z <= 43 and (x % 5 == 3 and z % 5 == 1): g.S(x, 20, z, 'purple_stained_glass')
    for x in range(4, 43):
        for z in range(17, 46):
            g.S(x, 0, z, 'black_concrete' if ((x // 2) + (z // 2)) % 2 else 'purple_concrete')
    g.field(14, 21, 32, 41, 0, lambda x, y, z: ('magenta_concrete', {}) if (x + z) % 2 else ('pink_concrete', {}), line='white_concrete')
    # 떠다니는 관중석 섬
    for cx, cz, y in ((8, 24, 4), (8, 34, 6), (38, 24, 4), (38, 34, 6), (8, 42, 8), (38, 42, 8)):
        g.ell(cx, y - 1.5, cz, 3, 1.8, 3, lambda x, yy, z: ('purpur_block', {}) if yy >= y - 1 else ('obsidian', {}), )
        g.F(cx - 2, y, cz - 2, cx + 2, y, cz + 2, 'air')
        for dz in range(-1, 2): g.stair(cx + (1 if cx < 23 else -1), y, cz + dz, 'purpur', 'west' if cx < 23 else 'east')
        g.S(cx - (1 if cx < 23 else -1), y, cz, 'end_rod', facing='up')
    # 유리 계단 (섬을 잇는 길)
    for i in range(4):
        g.S(5 + (i % 2), 1 + i, 19 + i, 'glass'); g.S(41 - (i % 2), 1 + i, 19 + i, 'glass')
    # 관장 공중 단상 (뒤쪽, y6) + 유리 계단
    g.ell(23, 4.5, 44, 5, 2, 2, lambda x, y, z: ('purpur_block', {}) if y >= 5 else ('obsidian', {}))
    g.F(18, 6, 43, 28, 6, 45, 'purpur_block'); g.F(19, 7, 43, 27, 7, 45, 'air')
    for i in range(5):
        g.S(23, 1 + i, 42 - (4 - i), 'glass') if False else g.S(23, 1 + i, 38 + i, 'glass')
    g.S(23, 7, 45, 'purpur_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
    g.S(22, 7, 45, 'purpur_slab', type='bottom', waterlogged=False); g.S(24, 7, 45, 'purpur_slab', type='bottom', waterlogged=False)
    for x in (19, 27): g.S(x, 7, 44, 'end_rod', facing='up')
    g.sign(21, 7, 43, 'north', ['§l관장 초련', '에스퍼 타입', 'Lv.55', '이미 다 보였어요'], wood='crimson', standing=True, glow=True, color='magenta')
    # 벽의 눈 모자이크 (뒷벽 안쪽, z=46 → 북쪽을 봄)
    for x in range(12, 35):
        for y in range(9, 19):
            dx, dy = (x - 23) / 11, (y - 13.5) / 4.6
            if abs(dy) <= (1 - dx * dx) ** 0.5 if abs(dx) <= 1 else False:
                d = math.hypot(x - 23, (y - 13.5) * 1.2)
                n = 'black_concrete' if d < 1.8 else ('magenta_concrete' if d < 3.6 else ('purple_concrete' if d < 4.6 else 'white_concrete'))
                g.S(x, y, 45, n)
    g.S(22, 15, 45, 'white_concrete')
    for x in (10, 36):
        for y in (12, 15): g.S(x, y, 45, 'crying_obsidian')
    # 천장 샹들리에
    for x in (12, 23, 34):
        for z in (24, 34): g.chandelier(x, 19, z, drop=3, core='pearlescent_froglight', ring='purpur_block', soul=True)
    # ── 지붕 위: 떠 있는 역피라미드 + 숟가락 + 모노리스 ──
    for i in range(9):
        y = 24 + i
        hs = i + 1
        for x in range(23 - hs, 24 + hs):
            for z in range(31 - hs, 32 + hs):
                edge = x in (23 - hs, 23 + hs) or z in (31 - hs, 31 + hs)
                g.S(x, y, z, 'purpur_block' if edge or i == 8 else 'obsidian')
    g.S(23, 23, 31, 'end_rod', facing='down')
    for x in range(14, 33):
        for z in (22, 40):
            if x % 2 == 0: g.S(x, 33, z, 'end_rod', facing='up')
    # 숟가락 (휘어진)
    for t in range(16):
        x, y = 40 - t // 5, 22 + t
        g.S(x, y, 16, 'iron_block')
    g.ell(37.6, 40.5, 16, 1.7, 2.6, 1.1, 'iron_block')
    g.ell(38.4, 40.5, 15.7, 1.1, 1.9, 0.6, 'air')
    # 모노리스 (뒤쪽 위)
    for x in range(18, 29):
        for z in range(40, 46):
            for y in range(21, 46):
                strip = x in (20, 26) and z == 40 and y % 3 != 0
                g.S(x, y, z, 'crying_obsidian' if strip else ('obsidian' if (x in (18, 28) or z in (40, 45)) else 'black_concrete'))
    for y in range(37, 44): g.S(23, y, 39, 'magenta_stained_glass') if False else None
    g.ell(23, 40, 39.6, 2.5, 2.5, 0.4, 'magenta_concrete')
    g.S(23, 40, 39, 'black_concrete'); g.S(22, 41, 39, 'white_concrete')
    return g


# ═══════════════════ 6. 전진 — 등대와 발전소 ═══════════════════
def jeonjin(L):
    g = Gym(47, 48, 47, seed=606); r = g.r
    g.cut = 9
    W, D = g.W, g.D
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, 'smooth_stone')
    # 바다(왼쪽) — 둘러싼 수조
    for x in range(0, 16):
        for z in range(0, 47):
            g.S(x, 0, z, 'sand')
    for x in range(0, 13):
        for z in range(0, 22):
            if x == 0 or z == 0 or x == 12 or z == 21: g.S(x, 1, z, 'smooth_sandstone')
            else: g.S(x, 0, z, 'sand'); g.S(x, 1, z, 'water', level=0)
    for x, z in ((4, 6), (8, 12), (3, 16)):
        g.S(x, 0, z, 'sand'); g.S(x, 1, z, 'seagrass') if False else None
    for x in range(12, 17):
        for z in range(23, 40): g.S(x, 0, z, 'polished_andesite')
    for x, z in ((14, 2), (14, 8), (14, 14)): g.boulder(x, 1, z, 1.3)
    # ── 등대 (x 7, z 32) ──
    cx, cz = 7, 32
    for y in range(1, 37):
        n = 'yellow_concrete' if (y - 1) // 5 % 2 == 0 else 'white_concrete'
        g.cyl(cx, cz, 4.5 - y * 1.2 / 36, y, y, n, hollow=True, thick=1.2)
    g.disc(cx, 0, cz, 5, 'stone_bricks')
    g.disc(cx, 36, cz, 5.2, 'smooth_stone')
    for a in range(0, 360, 15):
        x, z = round(cx + 5 * math.cos(math.radians(a))), round(cz + 5 * math.sin(math.radians(a)))
        g.S(x, 37, z, 'iron_bars')
    g.cyl(cx, cz, 2.4, 37, 41, 'glass', hollow=True)
    g.F(cx, 37, cz, cx, 38, cz, 'redstone_lamp', lit=True); g.S(cx, 39, cz, 'sea_lantern'); g.S(cx, 40, cz, 'redstone_lamp', lit=True)
    g.cone(cx, cz, 42, 3, 45, 0.5, 'waxed_oxidized_cut_copper')
    g.S(cx, 46, cz, 'lightning_rod', facing='up', powered=False, waterlogged=False)
    for y in range(1, 36):
        g.S(cx, y, cz + 2, 'ladder', facing='north', waterlogged=False) if g.air(cx, y, cz + 2) else None
    g.F(cx, 1, cz + 3, cx, 35, cz + 3, 'yellow_concrete') if False else None
    g.clear(cx + 3, 1, cz, cx + 4, 2, cz); g.door(cx + 3, 1, cz, 'iron_door', 'west') if False else g.clear(cx + 3, 1, cz, cx + 4, 2, cz)
    for y in range(1, 36):
        if g.air(cx, y, cz + 2): g.S(cx, y, cz + 2, 'ladder', facing='north', waterlogged=False)
    g.clear(cx, 36, cz + 2)
    g.S(cx, 36, cz + 2, 'ladder', facing='north', waterlogged=False)
    g.S(cx, 36, cz + 1, 'air')
    for y in (8, 16, 24): g.F(cx - 4, y, cz, cx - 4, y + 1, cz, 'glass_pane')
    for y in (1, 12, 20, 28): g.lantern(cx - 1, y, cz - 1) if y == 1 else None
    # ── 발전소 x 18..45, z 4..45 ──
    X1, X2, Z1, Z2 = 18, 45, 4, 45
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2):
                for y in range(1, 15):
                    n = 'white_concrete'
                    if y in (1, 14): n = 'light_gray_concrete'
                    elif y == 10: n = 'yellow_concrete' if (x + z) // 2 % 2 else 'black_concrete'
                    elif 3 <= y <= 8 and (x + z) % 4 in (1, 2) and not (x in (X1, X2) and z in (Z1, Z2)): n = 'cyan_stained_glass'
                    g.S(x, y, z, n)
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            g.S(x, 15, z, 'light_gray_concrete')
    # 태양광 패널 + 풍력 발전기 + 피뢰침
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2):
            if (z - Z1) % 4 != 0 and x not in (31, 32): g.S(x, 16, z, 'daylight_detector', inverted=False, power=0)
    for tx, tz in ((24, 12), (39, 12), (24, 38), (39, 38)):
        g.F(tx, 16, tz, tx, 27, tz, 'white_concrete')
        g.S(tx, 28, tz - 1, 'iron_block')
        for k in range(1, 6):
            g.S(tx, 28 + k, tz - 1, 'white_concrete'); g.S(tx + k, 28 - k // 2, tz - 1, 'white_concrete'); g.S(tx - k, 28 - k // 2, tz - 1, 'white_concrete')
    for x in (31, 32):
        for z in range(Z1 + 2, Z2 - 1, 6):
            g.S(x, 16, z, 'lightning_rod', facing='up', powered=False, waterlogged=False)
    # 전면: 자동문 + GYM 글씨 + 전광판
    g.F(29, 1, Z1, 34, 6, Z1, 'air')
    g.F(28, 1, Z1, 28, 7, Z1, 'yellow_concrete'); g.F(35, 1, Z1, 35, 7, Z1, 'yellow_concrete'); g.F(28, 7, Z1, 35, 7, Z1, 'yellow_concrete')
    g.F(29, 1, Z1, 34, 1, Z1, 'heavy_weighted_pressure_plate', power=0) if False else None
    for x in range(29, 35): g.S(x, 0, Z1 - 1, 'yellow_concrete' if x % 2 else 'black_concrete')
    tw = g.text_width('GYM')
    g.text('GYM', 31 + tw // 2 + 6, 13, Z1 - 1, 'yellow_concrete')
    g.text('GYM', 31 + tw // 2 + 6, 13, Z1 - 1, 'yellow_concrete')
    g.info_sign(27, 2, Z1 - 1, 'north', L, wood='birch')
    g.hsign(31, 6, Z1 + 1, 'south', ['§l전진 체육관', '전기 타입', '감전 주의!', ''], wood='birch') if False else None
    # 내부 바닥
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2):
            g.S(x, 0, z, 'polished_andesite' if z < 14 else 'gray_concrete')
    # 라운지 z 5..13
    g.F(X1 + 1, 1, 14, X2 - 1, 6, 14, 'light_gray_concrete')
    g.F(29, 1, 14, 34, 5, 14, 'air')
    g.F(20, 1, 6, 20, 1, 12, 'cyan_concrete') if False else None
    for z in (6, 7, 8): g.stair(21, 1, z, 'quartz', 'west')
    g.stair(22, 1, 9, 'quartz', 'south'); g.stair(23, 1, 9, 'quartz', 'south')
    g.F(23, 1, 6, 24, 1, 7, 'yellow_carpet')
    g.F(X1 + 1, 2, 9, X1 + 1, 4, 12, 'black_concrete') if False else None
    g.F(20, 3, 5, 26, 6, 5, 'black_concrete'); g.F(21, 4, 5, 25, 5, 5, 'light_blue_concrete') if False else None
    for x in range(39, 44):
        g.S(x, 1, 6, 'quartz_block'); g.slab(x, 2, 6, 'smooth_quartz') if False else None
    g.S(40, 2, 6, 'waxed_copper_bulb', lit=True, powered=False); g.S(42, 2, 6, 'waxed_copper_bulb', lit=True, powered=False)
    for x, z in ((38, 10), (43, 12)): g.pot(x, 1, z, 'bamboo')
    g.sign(31, 3, 13, 'south', ['§l안내', '배틀 필드는 안쪽', '컨베이어를', '조심하세요!'], wood='birch')
    g.S(41, 1, 9, 'jukebox', has_record=False)
    # 배틀 필드
    g.field(23, 18, 40, 40, 0, lambda x, y, z: ('yellow_concrete', {}) if (x * 3 + z) % 11 == 0 else ('light_gray_concrete', {}), line='black_concrete')
    # 컨베이어 (양 옆)
    for z in range(16, 44):
        for x in (20, 21, 42, 43):
            g.S(x, 0, z, 'black_concrete' if (z + (0 if x < 30 else 1)) % 2 else 'yellow_concrete')
        g.S(19, 1, z, 'iron_bars') if False else None
    # 톱니바퀴 (벽면)
    for gz in (22, 34):
        for (gx, face) in ((X1 + 1, 'e'), (X2 - 1, 'w')):
            for a in range(-4, 5):
                for b in range(-4, 5):
                    d = math.hypot(a, b)
                    ang = math.degrees(math.atan2(b, a)) % 45
                    if d <= 2.4 or (2.4 < d <= 3.4 and ang < 22) or (d <= 3.0 and d > 2.4):
                        if d > 1.0: g.S(gx, 6 + b, gz + a, 'waxed_copper_block' if d > 2.4 else 'waxed_cut_copper')
                        else: g.S(gx, 6 + b, gz + a, 'redstone_lamp', lit=True)
    # 캣워크 (y8)
    for z in range(15, 44):
        for x in (X1 + 1, X1 + 2, X2 - 2, X2 - 1):
            g.slab(x, 8, z, 'smooth_stone', 'top')
        g.S(X1 + 3, 9, z, 'iron_bars'); g.S(X2 - 3, 9, z, 'iron_bars')
    for x in range(X1 + 1, X2):
        g.slab(x, 8, 15, 'smooth_stone', 'top'); g.S(x, 9, 16, 'iron_bars') if X1 + 3 <= x <= X2 - 3 else None
    for y in range(1, 9): g.S(X1 + 1, y, 16, 'ladder', facing='east', waterlogged=False) if False else None
    for i in range(7):
        g.stair(X1 + 2, 1 + i, 37 - i, 'smooth_stone' if False else 'polished_andesite', 'north')
    g.clear(X1 + 3, 9, 30, X1 + 3, 9, 37) if False else None
    # 관장 발전기 단상
    g.F(25, 1, 41, 38, 2, 44, 'iron_block')
    for x in range(27, 37): g.stair(x, 1, 40, 'polished_andesite', 'south'); g.stair(x, 2, 41, 'polished_andesite', 'south')
    g.F(26, 3, 43, 37, 3, 44, 'air')
    for x in (26, 37):
        g.S(x, 3, 44, 'redstone_block'); g.S(x, 4, 44, 'lightning_rod', facing='up', powered=False, waterlogged=False)
    for x in range(28, 36, 2):
        g.F(x, 3, 44, x, 6, 44, 'waxed_copper_grate'); g.S(x, 7, 44, 'waxed_copper_bulb', lit=True, powered=False)
    g.stair(31, 3, 44, 'quartz', 'south'); g.stair(32, 3, 44, 'quartz', 'south')
    g.sign(30, 3, 42, 'north', ['§l관장 전진', '전기 타입', 'Lv.60', '찌릿하게 가자!'], wood='birch', standing=True)
    # 천장 조명
    for x in range(22, 43, 5):
        for z in range(18, 43, 6):
            g.chain(x, 12, z, 14); g.S(x, 11, z, 'sea_lantern')
    # 송전탑 (오른쪽 앞) — 공간 밖 대신 앞마당
    for px in (40,):
        pz = 1
        for y in range(1, 14):
            w = 1 if y > 8 else (2 if y > 4 else 3)
            for dx in (-w, w):
                g.S(px + dx, y, pz, 'iron_bars') if 0 <= px + dx < W else None
        for y in (5, 9, 13): g.F(px - 3, y, pz, px + 3, y, pz, 'iron_bars')
        for dx in (-3, 3): g.S(px + dx, y - 1, pz, 'waxed_copper_bulb', lit=True, powered=False)
    return g


# ═══════════════════ 7. 아세로라 — 폐업한 슈퍼마켓 ═══════════════════
def acerola(L):
    g = Gym(47, 26, 47, seed=707); r = g.r
    g.cut = 8
    g.light_level = 4
    W, D = g.W, g.D
    # 주차장 (갈라진 아스팔트)
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, r.choices(['gray_concrete', 'cyan_terracotta', 'gray_concrete_powder' if False else 'tuff', 'cobbled_deepslate', 'coarse_dirt'], [60, 10, 10, 10, 6])[0])
    for x in range(4, 43, 5):
        for z in range(3, 11): g.S(x, 0, z, 'white_concrete' if r.random() < 0.8 else 'gray_concrete')
    for _ in range(30):
        x, z = r.randint(0, 46), r.randint(0, 14)
        if g.G(x, 0, z) in ('coarse_dirt', 'tuff') and g.air(x, 1, z): g.S(x, 1, z, r.choice(['short_grass', 'dead_bush', 'fern']))
    for x, z in ((8, 6.6), (27, 5.4), (37, 8.2)):
        g.entity('minecart', x + 0.5, 1.05, z)
    g.dead_tree(2, 1, 2, 6); g.dead_tree(44, 1, 12, 5)
    # 부러진 가로등
    g.F(15, 1, 12, 15, 6, 12, 'polished_blackstone_wall'); g.S(16, 6, 12, 'polished_blackstone_wall'); g.lantern(16, 5, 12, hang=True, soul=True)
    g.F(32, 1, 12, 32, 3, 12, 'polished_blackstone_wall')
    for i in range(3): g.S(33 + i, 1, 12 - i, 'polished_blackstone_wall')
    # ── 건물 x 3..43, z 14..45 ──
    X1, X2, Z1, Z2, H = 3, 43, 14, 45, 10
    def wall(x, y, z):
        return (r.choices(['light_gray_concrete', 'white_terracotta', 'stone', 'mossy_cobblestone', 'cracked_stone_bricks'], [55, 15, 12, 8, 10])[0], {})
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2):
                for y in range(1, H + 1):
                    n, p = wall(x, y, z); g.S(x, y, z, n, **p)
            g.S(x, H + 1, z, 'gray_concrete' if r.random() > 0.05 else 'air')
    for x in range(X1, X2 + 1):
        g.S(x, H + 1, Z1, 'blue_concrete'); g.S(x, H, Z1, 'white_concrete')
    # 천장 구멍
    for cx, cz, rr in ((14, 30, 2.5), (33, 22, 1.8), (28, 39, 2.2)):
        for x in range(cx - 3, cx + 4):
            for z in range(cz - 3, cz + 4):
                if math.hypot(x - cx, z - cz) <= rr + r.uniform(-0.4, 0.4): g.S(x, H + 1, z, 'air')
    # 정면 유리창 — 깨지고 판자로 막힘
    for x in range(X1 + 1, X2):
        if 20 <= x <= 26: continue
        for y in range(2, 8):
            k = r.random()
            g.S(x, y, Z1, 'gray_stained_glass_pane' if k < 0.45 else ('air' if k < 0.75 else 'spruce_planks'))
    for x in range(X1 + 1, X2, 7):
        for y in (3, 6): g.F(x, y, Z1 - 1, x + 3, y, Z1 - 1, 'stripped_spruce_log', axis='x') if g.air(x, y, Z1 - 1) else None
    # 자동문 (부서짐)
    g.F(20, 1, Z1, 26, 7, Z1, 'air')
    g.F(21, 1, Z1, 22, 7, Z1, 'glass_pane'); g.S(22, 4, Z1, 'air'); g.S(21, 6, Z1, 'air')
    g.S(25, 1, Z1 - 2, 'glass_pane') if False else None
    # 간판 MART (T 가 떨어짐)
    w = g.text_width('MAR')
    g.text('MAR', 23 + w // 2 + 3, H + 7, Z1 - 1, 'blue_concrete')
    g.F(X1 + 4, H + 1, Z1 - 1, X2 - 4, H + 1, Z1 - 1, 'white_concrete')
    for x in range(36, 41): g.S(x, 1, 8, 'blue_concrete')
    for y in range(1, 5): g.S(38, y, 9, 'blue_concrete') if y == 1 else None
    g.S(38, 1, 9, 'blue_concrete'); g.S(38, 1, 10, 'blue_concrete'); g.S(38, 1, 11, 'blue_concrete')
    g.info_sign(27, 2, Z1 - 1, 'north', L, wood='pale_oak' if False else 'spruce', glow=True, color='light_gray')
    g.sign(19, 2, Z1 - 1, 'north', ['§l영업 종료', 'CLOSED', '...정말로?', ''], wood='spruce', glow=True, color='purple')
    # 덩굴/이끼
    for _ in range(140):
        x = r.choice([X1 - 1, X2 + 1]) if r.random() < 0.4 else r.randint(X1, X2)
        z = r.randint(Z1, Z2) if x in (X1 - 1, X2 + 1) else Z1 - 1
        y = r.randint(2, H)
        if g.air(x, y, z):
            face = 'south' if z == Z1 - 1 else ('east' if x == X1 - 1 else 'west')
            if face == 'south': g.S(x, y, z, 'vine', south=True, north=False, east=False, west=False, up=False)
            elif face == 'east': g.S(x, y, z, 'vine', east=True, north=False, south=False, west=False, up=False)
            else: g.S(x, y, z, 'vine', west=True, north=False, south=False, east=False, up=False)
    # 내부 바닥
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2):
            g.S(x, 0, z, 'white_terracotta' if (x + z) % 2 else r.choice(['light_gray_terracotta', 'light_gray_terracotta', 'cyan_terracotta']))
    # 계산대
    for x0 in (6, 12, 31, 37):
        g.F(x0, 1, 17, x0 + 3, 1, 17, 'smooth_quartz'); g.S(x0 + 3, 1, 18, 'smooth_quartz')
        g.slab(x0 + 1, 2, 17, 'smooth_quartz', 'bottom') if r.random() < 0.5 else None
        g.S(x0, 2, 17, 'black_concrete') if False else None
        g.frame(x0 + 2, 2, 17, 'south', r.choice(['potion', 'bread', 'apple', 'cookie']))
    # 진열대 (일부 쓰러짐)
    for i, x in enumerate(range(7, 40, 6)):
        for z in range(21, 31):
            fallen = (i == 2 and z > 25) or (i == 4 and z < 25)
            if fallen:
                g.S(x + (1 if i == 2 else -1), 1, z, 'spruce_trapdoor', facing='north', half='top', open=False, powered=False, waterlogged=False)
                g.S(x + (2 if i == 2 else -2), 1, z, 'barrel', facing='east', open=False) if r.random() < 0.4 else None
            else:
                g.F(x, 1, z, x, 4, z, 'dark_oak_planks')
                for y in (1, 2, 3):
                    for dx in (-1, 1):
                        if g.air(x + dx, y, z) and r.random() < 0.6:
                            g.S(x + dx, y, z, r.choice(['barrel', 'flower_pot', 'decorated_pot', 'cobweb', 'spruce_trapdoor']),
                                **({'facing': 'up', 'open': False} if False else {}))
    for (x, y, z), (n, p) in list(g.g.items()):
        if n == 'barrel' and not p: g.g[(x, y, z)] = ('barrel', {'facing': 'up', 'open': 'false'})
        if n == 'decorated_pot' and not p: g.g[(x, y, z)] = ('decorated_pot', {'facing': 'south', 'cracked': 'true', 'waterlogged': 'false'})
        if n == 'spruce_trapdoor' and not p: g.g[(x, y, z)] = ('spruce_trapdoor', {'facing': 'east', 'half': 'top', 'open': 'false', 'powered': 'false', 'waterlogged': 'false'})
    # 냉장고 (왼쪽 벽)
    for z in range(17, 34):
        g.F(X1 + 1, 1, z, X1 + 1, 5, z, 'iron_block' if z % 3 == 0 else 'white_concrete')
        if z % 3: g.F(X1 + 2, 1, z, X1 + 2, 4, z, 'glass_pane' if r.random() < 0.7 else 'air')
    for z in range(17, 34):
        g.F(X2 - 1, 1, z, X2 - 1, 5, z, 'quartz_block' if z % 4 == 0 else 'white_concrete')
        if z % 4: g.F(X2 - 2, 1, z, X2 - 2, 3, z, r.choice(['light_blue_stained_glass_pane', 'air']))
    # 배틀 구역 (안쪽) z 33..44
    g.field(11, 33, 35, 43, 0, lambda x, y, z: (r.choice(['purple_terracotta', 'black_terracotta', 'gray_terracotta']), {}), line='magenta_concrete', boxes=False, ball_r=2.0)
    for x in range(X1 + 1, X2):
        if x % 4 == 0: g.S(x, 1, 32, 'purple_candle', candles=r.randint(1, 4), lit=True, waterlogged=False)
    # 왕좌
    g.F(19, 1, 44, 27, 1, 44, 'purple_wool')
    g.F(21, 1, 43, 25, 1, 43, 'purple_carpet') if False else None
    g.S(23, 2, 44, 'purpur_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
    g.F(22, 2, 44, 22, 5, 44, 'purpur_pillar', axis='y'); g.F(24, 2, 44, 24, 5, 44, 'purpur_pillar', axis='y')
    g.F(23, 3, 44, 23, 6, 44, 'purple_wool'); g.S(23, 7, 44, 'gold_block')
    g.S(22, 6, 44, 'purple_candle', candles=3, lit=True, waterlogged=False); g.S(24, 6, 44, 'purple_candle', candles=3, lit=True, waterlogged=False)
    for x in (19, 27):
        g.S(x, 2, 44, 'gold_block'); g.candle(x, 3, 44, 'purple', 4)
    g.sign(21, 1, 42, 'north', ['§l관장 아세로라', '고스트 타입', 'Lv.65', '같이 놀자~♪'], wood='spruce', standing=True, glow=True, color='purple')
    for x in (14, 32):
        g.banner(x, 8, 44, 'north', 'purple', [('skull', 'black'), ('border', 'magenta')])
    # 거미줄 / 영혼 랜턴
    for _ in range(90):
        x, y, z = r.randint(X1 + 1, X2 - 1), r.randint(1, H), r.randint(Z1 + 1, Z2 - 1)
        if g.air(x, y, z) and (y >= H - 1 or not g.air(x, y - 1, z)) and not (12 <= x <= 34 and 33 <= z <= 43 and y < 4):
            g.S(x, y, z, 'cobweb')
    for x in range(9, 40, 8):
        for z in (20, 28, 38):
            if g.air(x, H, z): g.chain(x, H - 1, z, H); g.lantern(x, H - 2, z, hang=True, soul=True)
    for _ in range(14):
        x, z = r.randint(X1 + 2, X2 - 2), r.randint(Z1 + 2, Z2 - 2)
        if g.air(x, 1, z): g.S(x, 1, z, r.choice(['skeleton_skull', 'cobweb', 'dead_bush' if False else 'cobweb']), **({'rotation': r.randint(0, 15)} if False else {}))
    for (x, y, z), (n, p) in list(g.g.items()):
        if n == 'skeleton_skull': g.g[(x, y, z)] = (n, {'rotation': str(r.randint(0, 15)), 'powered': 'false'})
    # 창고 (뒤쪽 오른쪽 작은 방) 출입
    g.walls(36, 37, X2, Z2, 1, H, 'light_gray_concrete')
    g.door(36, 1, 40, 'iron_door', 'west')
    g.S(40, 1, 42, 'chest', facing='west', type='single', waterlogged=False)
    for x, z in ((38, 39), (41, 40)): g.S(x, 1, z, 'barrel', facing='up', open=False)
    g.S(39, 1, 43, 'jack_o_lantern', facing='north') if False else g.S(39, 1, 43, 'carved_pumpkin', facing='west')
    return g


# ═══════════════════ 8. 성호 — 강철 박물관 ═══════════════════
def seongho(L):
    g = Gym(47, 30, 47, seed=808); r = g.r
    g.cut = 11
    W, D = g.W, g.D
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, 'smooth_stone' if (x % 4 == 0 or z % 4 == 0) else 'light_gray_concrete')
    # 반사 연못 + 정동석 조각
    for x in range(2, 17):
        for z in range(1, 12):
            if x in (2, 16) or z in (1, 11): g.S(x, 1, z, 'polished_deepslate')
            else: g.S(x, 0, z, 'black_concrete'); g.S(x, 1, z, 'water', level=0)
    g.ell(9, 3.5, 6, 2.6, 2.6, 2.6, 'smooth_basalt', shell=0.55)
    g.ell(9, 3.5, 6, 2.6, 2.6, 2.6, 'calcite', shell=0.35) if False else None
    g.ell(9, 3.5, 6, 1.9, 1.9, 1.9, 'calcite')
    g.ell(9, 3.5, 6, 1.4, 1.4, 1.4, 'amethyst_block')
    g.ell(9, 3.5, 6, 0.8, 0.8, 0.8, 'budding_amethyst')
    g.F(6, 3, 3, 12, 7, 5, 'air')
    g.S(9, 3, 6, 'amethyst_cluster', facing='north', waterlogged=False) if g.air(9, 3, 5) else None
    for x in range(30, 45, 4):
        g.S(x, 1, 2, 'iron_block'); g.S(x, 2, 2, 'end_rod', facing='up')
    # 강철 조각 (메타그로스 X)
    for t in range(-4, 5):
        g.S(37 + t, 5 + t // 2, 7, 'iron_block'); g.S(37 + t, 5 - t // 2, 7, 'iron_block')
    g.F(37, 1, 7, 37, 4, 7, 'iron_block'); g.S(37, 5, 7, 'diamond_block')
    # ── 본관 x 3..43, z 14..45 ──
    X1, X2, Z1, Z2 = 3, 43, 14, 45
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            edge = x in (X1, X2) or z in (Z1, Z2)
            if edge:
                for y in range(1, 15):
                    post = (x - X1) % 5 == 0 if z in (Z1, Z2) else (z - Z1) % 5 == 0
                    g.S(x, y, z, 'iron_block' if post or y in (1, 14) else ('light_gray_stained_glass' if z != Z1 else 'glass'))
            g.S(x, 15, z, 'smooth_quartz')
    # 캔틸레버 상자 (y16..23, 앞으로 튀어나옴)
    for x in range(10, 46):
        for z in range(6, 31):
            for y in range(16, 24):
                if x in (10, 45) or z in (6, 30) or y in (16, 23):
                    stripe = y in (19, 20) and not (x in (10, 45) and z in (6, 30))
                    g.S(x, y, z, 'gray_stained_glass' if stripe else 'iron_block' if y in (16, 23) else 'smooth_quartz')
    for x in range(11, 45):
        for z in range(7, 30): g.S(x, 16, z, 'polished_andesite')
    for x in range(12, 44, 6):
        for z in range(9, 29, 6): g.S(x, 17, z, 'end_rod', facing='up') if False else None
    # 캔틸레버 사무실 (데본 스타일)
    for x in range(14, 22):
        g.slab(x, 17, 10, 'dark_oak', 'top') if False else None
    g.F(30, 17, 24, 36, 17, 25, 'dark_oak_slab', type='top', waterlogged=False)
    g.S(33, 17, 27, 'dark_oak_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
    g.frame(33, 18, 24, 'north', 'compass') if False else None
    g.bookshelf_wall(11, 17, 29, 20, 19, 29)
    for x in (24, 26): g.pot(x, 17, 28, 'bamboo')
    g.sign(33, 18, 24, 'north', ['', '관장실', '스톤 컬렉션', ''], wood='dark_oak') if False else None
    for x, z, item in ((13, 8, 'diamond'), (16, 8, 'emerald'), (19, 8, 'amethyst_shard'), (22, 8, 'lapis_lazuli')):
        g.S(x, 17, z, 'quartz_pillar', axis='y'); g.frame(x, 18, z, 'up' if False else 'south', item) if False else g.S(x, 18, z, 'glass')
    # 정면 입구 (캔틸레버 아래)
    g.F(19, 1, Z1, 27, 8, Z1, 'air')
    for x in range(19, 28): g.S(x, 9, Z1, 'iron_block')
    g.ddoor(22, 1, Z1, 'iron_door', 'north') if False else None
    g.text('GYM', 23 + 6, 22, 5, 'gray_concrete') if False else None
    tw = g.text_width('STEEL')
    g.text('STEEL', 27 + tw // 2, 21, 5, 'black_concrete') if False else None
    g.info_sign(18, 3, Z1 - 1, 'north', L, wood='dark_oak')
    g.hsign(23, 15, Z1 - 1, 'north', ['§l포켓몬 체육관', '관장 성호', '강철 타입', '강철 박물관'], wood='dark_oak')
    # 바닥: 주변 y3 플랫폼, 중앙 y0 가라앉은 경기장
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2):
            g.F(x, 1, z, x, 2, z, 'polished_deepslate')
            g.S(x, 3, z, 'polished_diorite' if (x + z) % 2 else 'smooth_quartz')
    AX1, AX2, AZ1, AZ2 = 12, 34, 22, 42
    g.F(AX1, 1, AZ1, AX2, 3, AZ2, 'air')
    g.field(AX1 + 2, AZ1 + 2, AX2 - 2, AZ2 - 2, 0, lambda x, y, z: ('iron_block', {}) if (x + z) % 2 else ('polished_andesite', {}), line='black_concrete')
    for x in range(AX1, AX2 + 1):
        for z in range(AZ1, AZ2 + 1):
            if x in (AX1, AX1 + 1, AX2 - 1, AX2) or z in (AZ1, AZ1 + 1, AZ2 - 1, AZ2):
                g.S(x, 0, z, 'polished_deepslate')
    for x in range(AX1, AX2 + 1):
        for z in (AZ1, AZ2): g.F(x, 1, z, x, 2, z, 'polished_deepslate'); g.S(x, 3, z, 'polished_deepslate_slab', type='bottom', waterlogged=False)
    for z in range(AZ1, AZ2 + 1):
        for x in (AX1, AX2): g.F(x, 1, z, x, 2, z, 'polished_deepslate'); g.S(x, 3, z, 'polished_deepslate_slab', type='bottom', waterlogged=False)
    for i in range(3):
        for x in range(21, 26):
            g.clear(x, 1, AZ1, x, 3, AZ1)
            g.stair(x, 3 - i, AZ1 + i if i else AZ1, 'polished_deepslate', 'north') if False else None
    for x in range(21, 26):
        g.F(x, 1, AZ1, x, 3, AZ1, 'air')
        g.stair(x, 1, AZ1 + 1, 'polished_deepslate', 'north'); g.stair(x, 2, AZ1, 'polished_deepslate', 'north')
        g.slab(x, 3, AZ1 - 1, 'polished_deepslate', 'bottom') if False else None
    # 관장 자리 (뒤쪽 계단 위 y3)
    g.F(19, 4, 43, 27, 4, 44, 'iron_block'); g.stair(23, 5, 44, 'polished_deepslate', 'south')
    g.S(22, 5, 44, 'heavy_core', waterlogged=False) if False else g.S(22, 5, 44, 'iron_block')
    g.S(24, 5, 44, 'iron_block')
    g.sign(21, 5, 43, 'north', ['§l관장 성호', '강철 타입', 'Lv.70', '돌은 거짓말을 안 해'], wood='dark_oak', standing=True)
    # 전시대 (좌우 회랑)
    gems = ['diamond_block', 'emerald_block', 'lapis_block', 'amethyst_block', 'gold_block', 'redstone_block', 'raw_iron_block',
            'raw_copper_block', 'copper_block', 'quartz_block', 'prismarine', 'budding_amethyst']
    k = 0
    for x in (6, 40):
        for z in range(18, 44, 4):
            g.S(x, 4, z, 'quartz_pillar', axis='y'); g.S(x, 5, z, gems[k % len(gems)]); k += 1
            g.F(x, 6, z, x, 6, z, 'glass')
            for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)): g.S(x + dx, 5, z + dz, 'glass_pane')
    for x in range(8, 39, 6):
        g.S(x, 4, 17, 'quartz_pillar', axis='y'); g.S(x, 5, 17, gems[k % len(gems)]); g.S(x, 6, 17, 'glass'); k += 1
    g.sign(10, 4, 16, 'south', ['', '희귀한 돌 전시', '만지지 마세요', ''], wood='dark_oak')
    # 메자닌 (y9) + 유리 난간
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2):
            if x <= X1 + 5 or x >= X2 - 5 or z >= Z2 - 3:
                g.S(x, 9, z, 'smooth_quartz_slab', type='top', waterlogged=False)
    for x in range(X1 + 6, X2 - 5):
        g.S(x, 10, Z2 - 4, 'glass_pane')
    for z in range(Z1 + 1, Z2 - 3):
        g.S(X1 + 6, 10, z, 'glass_pane'); g.S(X2 - 6, 10, z, 'glass_pane')
    for i in range(5):
        g.stair(X1 + 2, 4 + i, Z1 + 9 - i, 'quartz', 'north')
        g.F(X1 + 2, 9, Z1 + 4 - i, X1 + 2, 9, Z1 + 9 - i, 'air') if i == 4 else None
    g.F(X1 + 1, 9, Z1 + 3, X1 + 3, 9, Z1 + 9, 'air')
    for x in range(8, 40, 8):
        for z in range(20, 44, 8):
            if not (X1 + 6 < x < X2 - 6 and z < Z2 - 4): continue
    for x in range(10, 38, 6):
        for z in range(22, 42, 6): g.chain(x, 13, z, 14); g.S(x, 12, z, 'sea_lantern')
    return g
