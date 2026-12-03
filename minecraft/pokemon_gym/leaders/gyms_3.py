"""9~11번 관장 체육관: 마리(악) · 추명(독) · 카르네(페어리)."""
import math
from gymlib import Gym, LEAF, FLOWERS


# ═══════════════════ 9. 마리 — 뒷골목 라이브 하우스 ═══════════════════
def mari(L):
    g = Gym(47, 28, 47, seed=909); r = g.r
    g.cut = 9
    W, D = g.W, g.D
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, r.choices(['black_concrete', 'gray_concrete', 'cobbled_deepslate', 'deepslate_tiles'], [40, 30, 15, 15])[0])
    # 골목 (z 0..14): 양쪽 셔터 내린 가게들
    for x0, x1, h, col in ((0, 7, 9, 'gray_terracotta'), (0, 7, 7, 'brown_terracotta'), (39, 46, 10, 'black_terracotta'), (39, 46, 8, 'gray_terracotta')):
        pass
    shops = [(0, 0, 7, 6, 9, 'gray_terracotta'), (0, 7, 7, 14, 7, 'brown_terracotta'), (39, 0, 46, 6, 10, 'black_terracotta'), (39, 7, 46, 14, 8, 'cyan_terracotta')]
    for x1, z1, x2, z2, h, col in shops:
        for x in range(x1, x2 + 1):
            for z in range(z1, z2 + 1):
                for y in range(1, h + 1):
                    g.S(x, y, z, col)
                g.S(x, h + 1, z, 'deepslate_tile_slab', type='bottom', waterlogged=False)
        fx = x2 + 1 if x1 == 0 else x1 - 1
        face = 'east' if x1 == 0 else 'west'
        for z in range(z1 + 1, z2):
            for y in range(1, 4): g.S(fx, y, z, 'iron_trapdoor', facing=face, half='bottom', open=True, powered=False, waterlogged=False)
            g.S(fx, 5, z, 'pink_concrete' if (z + h) % 3 == 0 else 'black_concrete')
        # 그래피티
        for _ in range(10):
            z, y = r.randint(z1, z2), r.randint(4, h)
            g.S(x2 if x1 == 0 else x1, y, z, r.choice(['pink_concrete', 'magenta_concrete', 'lime_concrete', 'light_blue_concrete']))
    # 전깃줄
    for z in (3, 10):
        for x in range(8, 39): g.S(x, 10 - (1 if 14 < x < 32 else 0), z, 'chain', axis='x', waterlogged=False)
    for x in (12, 20, 28):
        g.lantern(x, 8, 10, hang=True) if g.G(x, 9, 10) == 'chain' else None
    # 네온 아치 "SPIKE" 대신 정문 아치
    for x in (14, 32):
        g.F(x, 1, 13, x, 12, 13, 'black_concrete')
        for y in range(2, 12, 3): g.S(x, y, 12, 'pink_stained_glass')
    g.F(14, 12, 13, 32, 13, 13, 'black_concrete')
    tw = g.text_width('LIVE')
    g.text('LIVE', 23 + tw // 2, 18, 13, 'magenta_concrete')
    for x in range(15, 32, 2): g.S(x, 13, 12, 'end_rod', facing='north')
    g.info_sign(16, 2, 12, 'north', L, wood='crimson', glow=True, color='pink')
    g.sign(30, 2, 12, 'north', ['§l오늘 밤 공연', '마리 LIVE', '악 타입 배틀', '입장 무료'], wood='crimson', glow=True, color='pink')
    # 쓰레기통 / 통 / 상자
    for x, z in ((9, 2), (37, 5), (9, 12), (36, 11)):
        g.S(x, 1, z, 'composter', level=r.randint(0, 6)); g.S(x + (1 if x < 20 else -1), 1, z, 'barrel', facing='up', open=False)
    # ── 공연장 x 2..44, z 14..46 ──
    X1, X2, Z1, Z2, H = 2, 44, 14, 46, 13
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2):
                for y in range(1, H + 1):
                    g.S(x, y, z, 'black_concrete' if y < H else 'polished_blackstone_bricks')
            g.S(x, H + 1, z, 'black_concrete')
    for x in range(X1, X2 + 1):
        if x % 3 == 0:
            for y in range(4, 11): g.S(x, y, Z1, 'pink_concrete' if y % 2 else 'black_concrete') if x in (5, 41) else None
    g.F(19, 1, Z1, 27, 6, Z1, 'air')
    for x in range(19, 28): g.S(x, 7, Z1 - 1, 'pink_stained_glass')
    for (x, y) in ((6, 5), (9, 7), (36, 4), (40, 8), (33, 9)):
        g.S(x, y, Z1, r.choice(['pink_concrete', 'magenta_concrete', 'white_concrete']))
    # 바닥 + 모시핏 필드
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2): g.S(x, 0, z, 'polished_blackstone')
    g.field(12, 18, 34, 38, 0, lambda x, y, z: (r.choice(['black_concrete', 'gray_concrete', 'cracked_polished_blackstone_bricks']), {}), line='pink_concrete', boxes=False)
    # 바 (왼쪽)
    for z in range(17, 30):
        g.S(5, 1, z, 'dark_oak_planks'); g.slab(5, 2, z, 'polished_blackstone', 'bottom') if False else g.S(5, 2, z, 'polished_blackstone_slab', type='bottom', waterlogged=False)
        if z % 3 == 0: g.stair(7, 1, z, 'crimson', 'west') if False else g.S(7, 1, z, 'crimson_fence')
    for z in range(17, 30, 2): g.S(7, 2, z, 'crimson_pressure_plate', powered=False) if g.G(7, 1, z) == 'crimson_fence' else None
    for z in range(17, 30): g.S(3, 3, z, 'bookshelf' if False else ('brewing_stand' if z % 2 else 'barrel'), **({'has_bottle_0': True, 'has_bottle_1': False, 'has_bottle_2': True} if z % 2 else {'facing': 'east', 'open': False}))
    g.F(3, 1, 17, 3, 2, 29, 'dark_oak_planks')
    g.hsign(5, 6, 23, 'east', ['', 'BAR', '라운지', ''], wood='crimson')
    # 2층 발코니 (y7) 오른쪽 + 뒤
    for x in range(36, X2):
        for z in range(Z1 + 1, Z2):
            g.S(x, 7, z, 'dark_oak_slab', type='top', waterlogged=False)
    for z in range(Z1 + 1, Z2): g.S(36, 8, z, 'iron_bars')
    for i in range(6): g.stair(X2 - 1, 1 + i, Z1 + 8 - i, 'dark_oak', 'north')
    g.F(X2 - 1, 7, Z1 + 2, X2 - 1, 7, Z1 + 8, 'air')
    g.S(X2 - 2, 8, Z1 + 2, 'iron_bars')
    for z in range(20, 40, 5): g.stair(X2 - 1, 8, z, 'dark_oak', 'east'); g.stair(X2 - 2, 8, z, 'dark_oak', 'east') if False else None
    # 무대 (뒤쪽) + 스피커 + 트러스 + 조명
    g.F(8, 1, 39, 36, 2, Z2 - 1, 'polished_blackstone_bricks')
    for x in range(10, 35): g.stair(x, 1, 38, 'polished_blackstone', 'south')
    for x in range(8, 37):
        for z in range(39, Z2): g.S(x, 2, z, 'black_concrete')
    for x in (9, 35):
        for dx in (0, 1):
            g.F(x + dx * (1 if x < 20 else -1), 3, 42, x + dx * (1 if x < 20 else -1), 7, 44, 'black_concrete')
        for y in (4, 6): g.S(x, y, 41, 'note_block', instrument='bass', note=0, powered=False)
    g.S(11, 3, 41, 'note_block', instrument='bass', note=0, powered=False)
    for x in range(8, 37):
        g.S(x, 11, 39, 'iron_bars'); g.S(x, 12, 39, 'iron_bars')
    for x in (8, 36): g.F(x, 3, 39, x, 10, 39, 'iron_bars')
    for x in range(11, 35, 4):
        g.S(x, 10, 39, 'redstone_lamp', lit=True); g.S(x + 2, 10, 39, 'pink_stained_glass')
    g.F(15, 3, 45, 31, 10, 45, 'pink_wool')
    tw = g.text_width('MARNIE')
    g.text('MARNIE', 23 + tw // 2, 9, 44, 'black_wool', face='north')
    g.S(23, 3, 41, 'lightning_rod', facing='up', powered=False, waterlogged=False); g.S(23, 4, 41, 'iron_bars')
    g.sign(21, 3, 40, 'north', ['§l관장 마리', '악 타입', 'Lv.75', '...응원해 줘'], wood='crimson', standing=True, glow=True, color='pink')
    for x in (12, 34):
        g.banner(x, 9, 44, 'north', 'black', [('rhombus', 'pink'), ('border', 'pink')]) if False else None
    for z in range(18, 38, 6):
        g.banner(X1 + 1, 10, z, 'east', 'black', [('rhombus', 'pink'), ('border', 'pink')])
        g.banner(X2 - 1, 11, z, 'west', 'pink', [('rhombus', 'black'), ('border', 'black')])
    # 백스테이지 분장실 (뒤쪽 오른쪽 위?) → 무대 왼쪽 방
    g.walls(3, 38, 8, Z2, 1, 6, 'black_concrete'); g.door(8, 1, 40, 'crimson_door', 'west') if False else g.clear(8, 3, 41, 8, 4, 41)
    for z in (40, 42, 44): g.S(4, 3, z, 'pink_carpet')
    g.S(4, 3, 41, 'pink_bed', facing='north', part='foot', occupied=False) if False else None
    g.F(4, 1, 39, 7, 2, Z2 - 1, 'polished_blackstone_bricks')
    g.S(5, 3, Z2 - 1, 'white_concrete') if False else None
    for y in (4, 5): g.S(4, y, 44, 'light_gray_stained_glass')
    g.lantern(6, 3, 44)
    # 천장 조명
    for x in range(10, 36, 6):
        for z in (20, 28, 35): g.chain(x, H - 1, z, H); g.S(x, H - 2, z, 'pink_stained_glass'); g.lantern(x, H - 3, z, hang=True)
    return g


# ═══════════════════ 10. 추명 — 독안개 닌자의 목조 저택 (연보라 지붕) ═══════════════════
def chumyeong(L):
    g = Gym(47, 30, 47, seed=1010); r = g.r
    g.cut = 7
    g.seal_mat = 'mossy_stone_bricks'
    W, D = g.W, g.D
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, r.choice(['mycelium', 'podzol', 'coarse_dirt', 'mycelium']), **({'snowy': False} if False else {}))
    for (x, y, z), (n, p) in list(g.g.items()):
        if n in ('mycelium', 'podzol'): g.g[(x, y, z)] = (n, {'snowy': 'false'})
    # 해자 (독물 = 뾰족한 산호 대신 보라색 유리 아래 물)
    for x in range(1, 46):
        for z in range(5, 46):
            ring = (x in (1, 2, 44, 45) or z in (5, 6)) and not (20 <= x <= 26 and z in (5, 6))
            if ring:
                g.S(x, 0, z, 'purple_concrete'); g.S(x, 1, z, 'water', level=0)
                if r.random() < 0.08: g.S(x, 2, z, 'lily_pad')
    for x in range(0, 47):
        for z in range(4, 47):
            if (x in (0, 46) or z == 4) and not (20 <= x <= 26 and z == 4): g.S(x, 1, z, 'mossy_stone_bricks')
    # 도개교
    for z in range(3, 8):
        for x in range(21, 26): g.S(x, 1, z, 'dark_oak_planks')
        g.S(20, 2, z, 'dark_oak_fence'); g.S(26, 2, z, 'dark_oak_fence')
    g.chain(20, 3, 7, 7); g.chain(26, 3, 7, 7)
    # 외벽 (가시 담장)
    X1, X2, Z1, Z2 = 3, 43, 7, 45
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2):
                post = (x + z) % 6 == 0
                g.S(x, 1, z, 'mossy_cobblestone')
                for y in range(2, 7):
                    g.S(x, y, z, 'dark_oak_log' if post else 'spruce_log', axis='y')
                if not post:                                    # 무늬 띠: 보라 유약 테라코타
                    if (x + z) % 2 == 0: g.S(x, 4, z, 'purple_glazed_terracotta', facing=('north', 'east', 'south', 'west')[((x + z) // 2) % 4])
                    else: g.S(x, 4, z, 'stripped_dark_oak_log', axis='x' if z in (Z1, Z2) else 'z')
                g.S(x, 7, z, 'spruce_fence' if (x + z) % 2 == 0 else 'air')
                if post: g.S(x, 7, z, 'dark_oak_fence'); g.S(x, 8, z, 'dark_oak_fence')
    g.F(21, 1, Z1, 25, 5, Z1, 'air')
    g.F(20, 1, Z1, 20, 8, Z1, 'dark_oak_log', axis='y'); g.F(26, 1, Z1, 26, 8, Z1, 'dark_oak_log', axis='y')
    g.F(20, 8, Z1 - 1, 26, 8, Z1 + 1, 'dark_oak_planks')
    for i, dz in enumerate((-2, -1, 0, 1, 2)):
        for x in range(18, 29): g.stair(x, 9, Z1 + dz, 'purpur', 'south' if dz < 0 else 'north') if dz else g.S(x, 10, Z1, 'purpur_slab', type='bottom', waterlogged=False)
    for x in range(18, 29): g.S(x, 9, Z1, 'purpur_block')
    for x in (18, 28): g.stair(x, 10, Z1, 'purpur', 'east' if x == 18 else 'west', 'top')
    g.hsign(23, 7, Z1 - 1, 'north', ['§l포켓몬 체육관', '관장 추명', '독 타입', '그림자 저택'], wood='dark_oak')
    g.info_sign(19, 3, Z1 - 1, 'north', L, wood='dark_oak', glow=True, color='purple')
    for x in (19, 27): g.lantern(x, 6, Z1 - 1, soul=True) if False else g.wtorch(x, 5, Z1 - 1, 'north', soul=True)
    # 마당: 독 늪, 버섯
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z1 + 8):
            g.S(x, 0, z, r.choice(['mycelium', 'mud', 'podzol']))
            if g.G(x, 0, z) == 'mud': g.g[(x, 0, z)] = ('mud', {})
            elif g.G(x, 0, z) in ('mycelium', 'podzol'): g.g[(x, 0, z)] = (g.G(x, 0, z), {'snowy': 'false'})
    for x in range(21, 26):
        for z in range(Z1 + 1, Z1 + 8): g.S(x, 0, z, 'deepslate_tiles')
    for _ in range(25):
        x, z = r.randint(X1 + 1, X2 - 1), r.randint(Z1 + 1, Z1 + 7)
        if g.G(x, 0, z) in ('mycelium', 'podzol') and g.air(x, 1, z): g.S(x, 1, z, r.choice(['red_mushroom', 'brown_mushroom']))
    for cx, cz in ((8, 11), (38, 11)):
        g.F(cx, 1, cz, cx, 4, cz, 'mushroom_stem', up=True, down=False, north=True, south=True, east=True, west=True)
        g.ell(cx, 5, cz, 2.3, 1, 2.3, lambda x, y, z: ('red_mushroom_block', {'up': 'true', 'down': 'false', 'north': 'true', 'south': 'true', 'east': 'true', 'west': 'true'}))
    # 독 연못 2개 (보라 바닥 + 연잎) 와 이끼
    for x0 in (11, 29):
        for x in range(x0, x0 + 7):
            for z in range(9, 14):
                edge = x in (x0, x0 + 6) or z in (9, 13)
                g.S(x, 0, z, 'mossy_cobblestone' if edge else 'purple_concrete')
                g.S(x, 1, z, 'moss_carpet' if edge else 'water', **({} if edge else {'level': 0}))
                if not edge and r.random() < 0.25: g.S(x, 2, z, 'lily_pad')
    for _ in range(40):
        x, z = r.randint(4, 42), r.randint(8, 15)
        if g.air(x, 1, z) and g.G(x, 0, z) in ('mycelium', 'podzol', 'mud'): g.S(x, 1, z, 'moss_carpet')
    # 감시탑 (왼쪽 뒤)
    tx, tz = 8, 40
    g.F(tx - 2, 1, tz - 2, tx + 2, 14, tz + 2, 'dark_oak_planks')
    g.F(tx - 1, 1, tz - 1, tx + 1, 14, tz + 1, 'air')
    for y in range(1, 15):
        for dx, dz in ((-2, -2), (2, -2), (-2, 2), (2, 2)): g.S(tx + dx, y, tz + dz, 'dark_oak_log', axis='y')
    for y in range(1, 14): g.S(tx, y, tz - 1, 'ladder', facing='south', waterlogged=False) if False else g.S(tx + 1, y, tz, 'ladder', facing='west', waterlogged=False)
    g.F(tx - 3, 15, tz - 3, tx + 3, 15, tz + 3, 'dark_oak_planks'); g.S(tx + 1, 15, tz, 'air')
    for x in range(tx - 3, tx + 4):
        for z in range(tz - 3, tz + 4):
            if x in (tx - 3, tx + 3) or z in (tz - 3, tz + 3): g.S(x, 16, z, 'dark_oak_fence')
    for dx, dz in ((-3, -3), (3, -3), (-3, 3), (3, 3)): g.F(tx + dx, 17, tz + dz, tx + dx, 18, tz + dz, 'dark_oak_fence')
    g.hip_roof(tx - 4, tz - 4, tx + 4, tz + 4, 19, 'purpur', 'purpur_block')
    for y in (5, 10): g.F(tx - 2, y, tz, tx - 2, y + 1, tz, 'purple_stained_glass_pane')
    g.lantern(tx, 15, tz - 1, soul=True)
    # ── 본채 x 13..41, z 16..44 ──
    BX1, BX2, BZ1, BZ2 = 12, 42, 16, 44
    for x in range(BX1, BX2 + 1):
        for z in range(BZ1, BZ2 + 1):
            g.S(x, 0, z, 'spruce_planks' if (x + z) % 2 else 'dark_oak_planks')
            if x in (BX1, BX2) or z in (BZ1, BZ2):
                u = (x - BX1) if z in (BZ1, BZ2) else (z - BZ1)
                post = u % 6 == 0
                ax = 'x' if z in (BZ1, BZ2) else 'z'
                for y in range(1, 8):
                    if post: g.S(x, y, z, 'dark_oak_log', axis='y')
                    elif y in (1, 4, 7): g.S(x, y, z, 'stripped_dark_oak_log', axis=ax)
                    elif u % 6 in (2, 3, 4) and y in (2, 3, 5, 6) and y != 2: g.S(x, y, z, 'purple_stained_glass_pane')
                    elif u % 6 == 1 and y == 5 and z == BZ1: g.S(x, y, z, 'verdant_froglight', axis='y')
                    elif y == 2 and u % 6 in (2, 3, 4):          # 창 아래 무늬 띠
                        g.S(x, y, z, 'purple_glazed_terracotta', facing=('north', 'east', 'south', 'west')[u % 4])
                    elif u % 6 in (1, 5) and y in (2, 6): g.S(x, y, z, 'dark_oak_planks')   # 모서리 가새
                    elif u % 6 in (1, 5) and y in (3, 5): g.S(x, y, z, 'spruce_planks')
                    else: g.S(x, y, z, 'oak_planks')
    g.F(BX1, 8, BZ1, BX2, 8, BZ2, 'dark_oak_planks')
    # 2층 처마 지붕 + 위쪽 작은 지붕 (2단)
    for i in range(3):                                          # 아래 처마 (3단 계단식)
        x1, z1, x2, z2, y = BX1 - 2 + i, BZ1 - 2 + i, BX2 + 2 - i, BZ2 + 2 - i, 9 + i
        m = 'dark_oak' if i == 0 else 'purpur'
        for x in range(x1, x2 + 1):
            g.stair(x, y, z1, m, 'south'); g.stair(x, y, z2, m, 'north')
        for z in range(z1 + 1, z2):
            g.stair(x1, y, z, m, 'east'); g.stair(x2, y, z, m, 'west')
        for x in range(x1 + 1, x2):                             # 연보라 + 나무 마름모 격자
            for z in range(z1 + 1, z2):
                g.S(x, y, z, 'dark_oak_planks' if (x + z) % 4 == 0 or (x - z) % 4 == 0 else 'purpur_block')
    # 2층 (안쪽으로 들인 목조 벽)
    UX1, UX2, UZ1, UZ2 = 18, 36, 23, 37
    for x in range(UX1, UX2 + 1):
        for z in range(UZ1, UZ2 + 1):
            if x in (UX1, UX2) or z in (UZ1, UZ2):
                u = (x - UX1) if z in (UZ1, UZ2) else (z - UZ1)
                for y in range(12, 17):
                    if u % 4 == 0: g.S(x, y, z, 'dark_oak_log', axis='y')
                    elif y in (12, 16): g.S(x, y, z, 'stripped_dark_oak_log', axis='x' if z in (UZ1, UZ2) else 'z')
                    elif y in (13, 14) and u % 4 == 2: g.S(x, y, z, 'purple_stained_glass_pane')
                    elif y == 15: g.S(x, y, z, 'purple_glazed_terracotta', facing=('north', 'east', 'south', 'west')[u % 4])
                    else: g.S(x, y, z, 'dark_oak_planks' if (u + y) % 2 == 0 else 'oak_planks')
    for x in range(UX1 - 1, UX2 + 2):                           # 2층 난간
        for z in range(UZ1 - 1, UZ2 + 2):
            if (x in (UX1 - 1, UX2 + 1) or z in (UZ1 - 1, UZ2 + 1)) and g.G(x, 12, z) in ('air', 'light'): g.S(x, 12, z, 'dark_oak_fence')
    top2 = g.hip_roof(UX1 - 2, UZ1 - 2, UX2 + 2, UZ2 + 2, 17, 'purpur', 'purpur_block')
    for (x, y, z), (n, pr) in list(g.g.items()):               # 지붕 줄무늬: 3단마다 나무 계단
        if n == 'purpur_stairs' and y >= 18 and (y - 17) % 3 == 0: g.g[(x, y, z)] = ('dark_oak_stairs', pr)
        elif n == 'purpur_block' and y >= 18 and (y - 17) % 3 == 0 and UX1 - 2 <= x <= UX2 + 2 and UZ1 - 2 <= z <= UZ2 + 2: g.g[(x, y, z)] = ('dark_oak_planks', pr)
    for x in range(UX1 - 2, UX2 + 3):                         # 지붕 끝 나무 테두리
        for z in (UZ1 - 2, UZ2 + 2): g.stair(x, 17, z, 'dark_oak', 'south' if z < UZ1 else 'north')
    for x, z in ((UX1 - 2, UZ1 - 2), (UX2 + 2, UZ1 - 2), (UX1 - 2, UZ2 + 2), (UX2 + 2, UZ2 + 2)):
        g.lantern(x, 16, z, hang=True, soul=True)
    for x in range(BX1 - 2, BX2 + 3):
        for z in (BZ1 - 2, BZ2 + 2): g.S(x, 8, z, 'spruce_slab', type='top', waterlogged=False)
    # 앞 툇마루 (나무 마루 + 기둥 + 처마)
    for x in range(BX1, BX2 + 1):
        for z in range(BZ1 - 3, BZ1):
            g.S(x, 0, z, 'spruce_planks'); g.S(x, 1, z, 'spruce_slab', type='bottom', waterlogged=False)
        if (x - BX1) % 6 == 0: g.F(x, 1, BZ1 - 3, x, 7, BZ1 - 3, 'dark_oak_log', axis='y')
        g.stair(x, 8, BZ1 - 3, 'dark_oak', 'south')
        for z in (BZ1 - 2, BZ1 - 1): g.S(x, 8, z, 'dark_oak_planks')
    for x in range(BX1, BX2 + 1):
        if (x - BX1) % 6 and not 20 <= x <= 26: g.S(x, 2, BZ1 - 3, 'spruce_fence')
    for x in range(BX1 + 3, BX2, 6): g.lantern(x, 7, BZ1 - 2, hang=True, soul=True)
    for x in range(BX1 + 6, BX2, 6):
        if not 20 <= x <= 26: g.banner(x, 6, BZ1 - 4, 'north', 'purple', [('skull', 'lime'), ('border', 'lime')])
    g.F(21, 1, BZ1, 25, 5, BZ1, 'air')
    for x in range(20, 27): g.stair(x, 0, BZ1 - 1, 'deepslate_tile', 'north') if False else g.S(x, 0, BZ1 - 1, 'deepslate_tiles')
    # 마당 랜턴 길
    for z in range(Z1 + 2, BZ1, 3):
        for x in (19, 27):
            if z < BZ1 - 3: g.S(x, 1, z, 'dark_oak_fence'); g.lantern(x, 2, z, soul=True)
    # 내부: 투명벽 미로 (z 17..27)
    rows = {18: (14, 20, 28, 36), 20: (16, 24, 32), 22: (14, 22, 30, 38), 24: (18, 26, 34), 26: (14, 20, 30, 36)}
    for z in range(17, 28):
        for x in range(BX1 + 1, BX2): g.S(x, 0, z, 'dark_oak_planks' if (x + z) % 2 else 'spruce_planks')
    for zz, gaps in rows.items():
        for x in range(BX1 + 1, BX2):
            if any(abs(x - gp) <= 1 for gp in gaps): continue
            g.F(x, 1, zz, x, 4, zz, 'glass' if (x + zz) % 5 else 'tinted_glass')
    for x in range(BX1 + 1, BX2):
        if not 21 <= x <= 25:
            g.F(x, 1, 28, x, 7, 28, 'dark_oak_planks' if x % 4 else 'stripped_dark_oak_log', **({} if x % 4 else {'axis': 'y'}))
    # 숨은 문: 벽 끝의 회전 그림 대신 가짜 책장 통로
    g.F(39, 1, 28, 40, 2, 28, 'air'); g.F(39, 3, 28, 40, 3, 28, 'bookshelf')
    g.F(21, 1, 28, 25, 7, 28, 'dark_oak_planks')
    g.F(15, 1, 28, 16, 2, 28, 'air')
    g.sign(23, 3, 27, 'north', ['§l막다른 길?', '진짜 길은', '보이지 않는 곳에', '...'], wood='dark_oak', glow=True, color='purple')
    # 독 연구실 (뒤 왼쪽) z 29..43 x 13..20
    g.walls(BX1, 29, 20, BZ2, 1, 7, 'spruce_planks')
    g.clear(20, 1, 33, 20, 2, 34)
    for z in range(30, 44):
        g.S(13, 1, z, 'dark_oak_planks')
        g.S(13, 2, z, 'brewing_stand', has_bottle_0=True, has_bottle_1=z % 2 == 0, has_bottle_2=True) if z % 2 else g.S(13, 2, z, 'cauldron')
    for x in range(15, 20):
        g.S(x, 1, 43, 'bookshelf'); g.S(x, 2, 43, 'bookshelf')
    g.S(17, 1, 35, 'water_cauldron', level=2); g.S(17, 1, 37, 'cauldron')
    g.S(16, 1, 30, 'chest', facing='east', type='single', waterlogged=False)
    g.lantern(17, 1, 40, soul=True)
    for z in (31, 36, 41): g.S(14, 4, z, 'slime_block') if False else None
    # 배틀 필드 (오른쪽 뒤) x 21..41, z 29..43
    g.field(22, 29, 41, 43, 0, lambda x, y, z: (r.choice(['purple_concrete', 'purple_concrete', 'magenta_terracotta']), {}), line='lime_concrete', boxes=False, ball_r=2.0)
    for x in range(24, 41, 4):
        g.chain(x, 7, 36, 7); g.lantern(x, 6, 36, hang=True, soul=True)
    # 관장 두루마리 방 (필드 뒤 단상)
    g.F(27, 1, 42, 36, 1, 43, 'dark_oak_planks')
    g.S(31, 2, 43, 'dark_oak_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
    for x in (28, 35): g.F(x, 2, 43, x, 6, 43, 'purple_banner' if False else 'stripped_dark_oak_log', axis='y')
    for x in (29, 30, 32, 33, 34): g.banner(x, 6, 43, 'north', 'purple', [('skull', 'lime'), ('border', 'black')]) if x in (29, 33) else None
    g.frame(31, 5, 43, 'north', 'paper'); g.frame(30, 4, 43, 'north', 'spider_eye'); g.frame(32, 4, 43, 'north', 'iron_sword')
    g.sign(29, 2, 42, 'north', ['§l관장 추명', '독 타입', 'Lv.80', '이미 독이 퍼졌다'], wood='dark_oak', standing=True, glow=True, color='lime')
    # 뒤쪽 정원: 독초
    for x in range(X1 + 1, X2):
        for z in range(BZ2 + 1, Z2):
            pass
    for _ in range(40):
        x, z = r.randint(X1 + 1, X2 - 1), r.randint(Z1 + 8, Z2 - 1)
        if g.G(x, 0, z) in ('mycelium', 'podzol', 'coarse_dirt') and g.air(x, 1, z) and not (BX1 <= x <= BX2 and BZ1 <= z <= BZ2):
            g.S(x, 1, z, r.choice(['red_mushroom', 'brown_mushroom', 'lily_of_the_valley', 'dead_bush', 'wither_rose']))
    for (x, y, z), (n, p) in list(g.g.items()):
        if n in ('lily_of_the_valley', 'wither_rose') and g.G(x, y - 1, z) not in ('podzol', 'coarse_dirt', 'mycelium', 'grass_block'): g.S(x, y, z, 'air')
        if n in ('lily_of_the_valley', 'wither_rose') and g.G(x, y - 1, z) == 'mycelium': g.S(x, y, z, 'red_mushroom')
        if n.endswith('_mushroom') and g.G(x, y - 1, z) not in ('mycelium', 'podzol'): g.S(x, y, z, 'dead_bush')
    return g
