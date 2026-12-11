"""5~8번 관장 체육관: 초련(에스퍼) · 전진(전기) · 아세로라(고스트) · 성호(강철)."""
import math
from gymlib import Gym, LEAF


def glass_railing(g, x1, z1, x2, z2, y, n='glass_pane'):
    for x in range(x1, x2 + 1):
        for z in range(z1, z2 + 1):
            if (x in (x1, x2) or z in (z1, z2)) and g.air(x, y, z): g.S(x, y, z, n)


# ═══════════════════ 5. 초련 — 흰 대리석 신전과 유리 돔, 떠 있는 고리 ═══════════════════
def choryeon(L):
    g = Gym(47, 46, 47, seed=505); r = g.r
    g.cut = 9
    W, D = g.W, g.D
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, 'smooth_quartz' if (x + z) % 2 else 'calcite')
            if x in (0, 1, 45, 46) or (z <= 1 and not 18 <= x <= 28): g.S(x, 0, z, 'grass_block', snowy=False)
    # 앞마당: 보라 길, 양옆 꽃밭, 떠 있는 자수정
    for z in range(0, 4):
        for x in range(19, 28): g.S(x, 0, z, 'purpur_block' if 20 <= x <= 26 else 'amethyst_block')
    for x in range(W):
        for z in range(D):
            if g.G(x, 0, z) == 'grass_block' and r.random() < 0.35:
                g.S(x, 1, z, r.choice(['allium', 'lilac', 'pink_tulip', 'white_tulip', 'lily_of_the_valley']))
                if g.G(x, 1, z) == 'lilac': g.S(x, 1, z, 'lilac', half='lower'); g.S(x, 2, z, 'lilac', half='upper')
    for x, z, h in ((5, 2, 6), (41, 2, 6), (12, 2, 8), (34, 2, 8)):
        g.S(x, 1, z, 'quartz_pillar', axis='y'); g.S(x, 2, z, 'purpur_pillar', axis='y'); g.S(x, 3, z, 'end_rod', facing='up')
        g.ell(x, h, z, 0.9, 1.6, 0.9, 'amethyst_block')
        g.S(x, h + 2, z, 'amethyst_cluster', facing='up', waterlogged=False)
    # ── 로비 (세 개의 방) x 4..42, z 4..16 ──
    g.F(4, 1, 4, 42, 9, 16, 'quartz_bricks')
    g.F(5, 1, 5, 41, 8, 15, 'air')
    for x in range(4, 43):                                      # 기둥 + 아치 창
        for z in (4,):
            if (x - 4) % 4 == 0: g.F(x, 1, z, x, 9, z, 'purpur_pillar', axis='y')
        if (x - 4) % 4 == 2 and not 18 <= x <= 28:
            g.F(x - 1, 3, 4, x + 1, 6, 4, 'purple_stained_glass'); g.S(x, 7, 4, 'purple_stained_glass')
    for z in range(4, 17, 4):
        g.F(4, 1, z, 4, 9, z, 'purpur_pillar', axis='y'); g.F(42, 1, z, 42, 9, z, 'purpur_pillar', axis='y')
    for x in range(4, 43):
        for z in (4, 16): g.S(x, 10, z, 'purpur_block'); g.S(x, 11, z, 'purpur_slab', type='bottom', waterlogged=False) if x % 2 == 0 else None
    for z in range(4, 17):
        for x in (4, 42): g.S(x, 10, z, 'purpur_block'); g.S(x, 11, z, 'purpur_slab', type='bottom', waterlogged=False) if z % 2 == 0 else None
    # 정문: 자수정 아치 + 위쪽 눈 문장 박공
    g.F(21, 1, 4, 25, 6, 4, 'air')
    for x in range(19, 28):
        for y in range(1, 9):
            e = ((x - 23) / 3.6) ** 2 + ((y - 0.5) / 7.2) ** 2
            if 1 < e <= 1.6: g.S(x, y, 4, 'amethyst_block')
    g.F(21, 1, 4, 25, 1, 4, 'purpur_slab', type='bottom', waterlogged=False)
    for x in range(15, 32):                                     # 박공 (y10..16)
        top = 16 - abs(x - 23) * 6 // 8
        for y in range(10, top + 1): g.S(x, y, 4, 'quartz_bricks')
        g.S(x, top + 1, 4, 'purpur_stairs' if x != 23 else 'purpur_block', **({'facing': 'east' if x < 23 else 'west', 'half': 'bottom', 'shape': 'straight', 'waterlogged': False} if x != 23 else {}))
    for x in range(18, 29):                                     # 눈 문장 (북쪽에서 보임)
        for y in range(10, 15):
            dx, dy = (x - 23) / 5.2, (y - 12) / 2.3
            if dx * dx + dy * dy <= 1:
                d = math.hypot(x - 23, (y - 12) * 1.6)
                g.S(x, y, 4, 'black_concrete' if d < 1.2 else ('magenta_concrete' if d < 2.4 else ('purple_concrete' if d < 3.2 else 'white_concrete')))
    g.S(23, 18, 4, 'amethyst_block'); g.S(23, 19, 4, 'amethyst_cluster', facing='up', waterlogged=False)
    for x in range(20, 27):                                     # 차양
        for z in range(1, 4): g.S(x, 8, z, 'purpur_slab', type='top', waterlogged=False)
    for x in (20, 26): g.F(x, 1, 1, x, 7, 1, 'purpur_pillar', axis='y'); g.S(x, 1, 1, 'quartz_pillar', axis='y')
    g.info_sign(19, 3, 3, 'north', L, glow=True, color='magenta')
    g.hsign(23, 7, 2, 'north', ['§l포켓몬 체육관', '관장 초련', '에스퍼 타입', '마음의 방'], wood='crimson')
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
        u = x if z in (16, 46) else z
        if u % 5 == 3 or (x in (3, 43) and z in (16, 46)): return ('purpur_pillar', {'axis': 'y'})
        if y in (1, 19): return ('purpur_block', {})
        if 5 <= y <= 16 and u % 5 in (0, 1): return ('purple_stained_glass', {})
        return ('quartz_bricks', {})
    for x in range(3, 44):
        for z in range(16, 47):
            if x in (3, 43) or z in (16, 46):
                for y in range(1, 20):
                    n, p = wallmat(x, y, z); g.S(x, y, z, n, **p)
    g.clear(6, 1, 16, 6, 2, 16); g.clear(40, 1, 16, 40, 2, 16)
    for x in range(3, 44):
        for z in range(16, 47):
            edge = x in (3, 43) or z in (16, 46)
            g.S(x, 20, z, 'purpur_block' if edge or x % 5 == 3 or z % 5 == 1 else 'white_stained_glass')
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
    # ── 지붕: 유리 돔 + 떠 있는 고리 + 수정 첨탑 ──
    cx, cz = 23, 31
    for x in range(3, 44):
        for z in range(16, 47):
            for y in range(21, 37):
                dd = ((x - cx) / 19.5) ** 2 + ((y - 20) / 15.5) ** 2 + ((z - cz) / 14.5) ** 2
                if 0.84 < dd <= 1.0:
                    a_ = math.degrees(math.atan2(z - cz, (x - cx) * 14.5 / 19.5)) % 45
                    rib = a_ < 4 or a_ > 41 or y in (24, 29)
                    g.S(x, y, z, 'purpur_block' if rib else ('white_stained_glass' if (y // 3) % 2 else 'purple_stained_glass'))
    top = max(y for y in range(21, 37) if g.G(cx, y, cz) != 'air')
    g.S(cx, top + 1, cz, 'purpur_block'); g.ell(cx, top + 3, cz, 1.2, 2.2, 1.2, 'amethyst_block')
    g.F(cx, top + 6, cz, cx, min(g.H - 2, top + 9), cz, 'end_rod', facing='up')
    for a_ in range(0, 360, 6):                                 # 떠 있는 고리
        x = round(cx + 11 * math.cos(math.radians(a_))); z = round(cz + 11 * math.sin(math.radians(a_)))
        g.S(x, top + 3, z, 'purpur_block')
        if a_ % 30 == 0: g.S(x, top + 4, z, 'end_rod', facing='up')
    for x, z in ((7, 20), (39, 20), (7, 42), (39, 42)):         # 떠 있는 자수정 구슬
        g.ell(x, 26, z, 1.5, 1.5, 1.5, 'amethyst_block'); g.S(x, 28, z, 'amethyst_cluster', facing='up', waterlogged=False)
        g.S(x, 21, z, 'end_rod', facing='up')
    # 숟가락 (휘어진) — 로비 지붕 위
    for t in range(12):
        x, y = 38 - t // 4, 11 + t
        g.S(x, y, 10, 'iron_block')
    for y in range(10, 0, -1):                                  # 숟가락 손잡이를 지붕까지 내려 붙임
        if not g.air(38, y, 10): break
        g.S(38, y, 10, 'iron_block')
    g.ell(35.6, 25.5, 10, 1.7, 2.6, 1.1, 'iron_block')
    g.ell(36.4, 25.5, 9.7, 1.1, 1.9, 0.6, 'air')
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
