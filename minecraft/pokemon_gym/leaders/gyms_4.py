"""12~14번 관장 체육관: 류옹(얼음) · 목호(드래곤) · 구즈마(벌레)."""
import math
from gymlib import Gym, LEAF


# ═══════════════════ 12. 류옹 — 설산 오두막과 얼음 동굴 ═══════════════════
def ryuong(L):
    g = Gym(47, 38, 47, seed=1212); r = g.r
    g.cut = 9
    W, D = g.W, g.D
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, 'snow_block')
    # 설산 (뒤)
    def mtn(x, y, z):
        n = r.choices(['stone', 'andesite', 'packed_ice', 'snow_block'], [40, 20, 15, 25])[0]
        return (n, {})
    g.ell(23, -3, 36, 24, 36, 14, mtn, noise=0.1, ymin=0)
    g.surface(0, 20, W - 1, D - 1, lambda x, y, z, n: ('snow_block', {}) if y > 2 else None, only=('stone', 'andesite', 'packed_ice'))
    for _ in range(8):
        x, z = r.randint(3, 43), r.randint(26, 45)
        y = g.top_y(x, z)
        if 3 < y < 26 and g.G(x, y, z) == 'snow_block': g.spruce(x, y + 1, z, r.randint(5, 7), snow=False)
    # 얼음 동굴
    g.ell(23, 1, 36, 17, 12, 9.5, None, mode='carve', noise=0.05, ymin=1)
    for x in range(4, 43):
        for z in range(25, 47):
            if g.air(x, 1, z) and g.G(x, 0, z) in ('snow_block', 'stone', 'andesite', 'packed_ice', 'air'): g.S(x, 0, z, 'packed_ice')
    for _ in range(140):
        x, y, z = r.randint(5, 41), r.randint(1, 13), r.randint(26, 46)
        if not g.air(x, y, z) and any(g.air(x + dx, y, z + dz) for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1), (0, 0))):
            g.S(x, y, z, r.choice(['blue_ice', 'packed_ice', 'packed_ice']))
    # 얼음 미끄럼 퍼즐 (동굴 입구 쪽): 파란 얼음 바닥 + 막는 바위
    for x in range(13, 34):
        for z in range(27, 33):
            if g.air(x, 1, z): g.S(x, 0, z, 'blue_ice')
    for x, z in ((15, 28), (20, 31), (26, 28), (31, 30), (18, 29), (29, 32)):
        g.S(x, 1, z, 'packed_ice'); g.S(x, 2, z, 'snow_block') if False else None
    # 얼어붙은 호수 배틀 필드
    g.field(15, 33, 31, 44, 0, lambda x, y, z: ('packed_ice', {}) if (x + z) % 3 else ('ice' if False else 'blue_ice', {}), line='snow_block', boxes=False, ball_r=2.0)
    g.F(19, 1, 44, 27, 1, 45, 'packed_ice')
    g.F(21, 2, 45, 25, 2, 45, 'blue_ice'); g.stair(23, 2, 44, 'spruce', 'south'); g.S(22, 2, 44, 'spruce_slab', type='bottom', waterlogged=False); g.S(24, 2, 44, 'spruce_slab', type='bottom', waterlogged=False)
    g.sign(21, 2, 43, 'north', ['§l관장 류옹', '얼음 타입', 'Lv.90', '얼음처럼 단단하게'], wood='spruce', standing=True)
    g.hangers(40, 5, 41, 27, 45, 3, lambda x, y, z: g.S(x, y, z, 'packed_ice') or (g.S(x, y - 1, z, 'blue_ice') if r.random() < 0.5 and g.air(x, y - 1, z) else None))
    for x, z in ((17, 36), (29, 36), (17, 41), (29, 41)):
        cy = g.ceil_y(x, 3, z)
        if cy: g.chain(x, cy - 2, z, cy - 1); g.S(x, cy - 3, z, 'sea_lantern')
    for x in (14, 32):
        for z in (35, 40): g.S(x, 1, z, 'snow_block'); g.lantern(x, 2, z, soul=True)
    # ── 통나무 오두막 (A자 지붕) x 9..37, z 7..24 ──
    X1, X2, Z1, Z2 = 9, 37, 7, 24
    g.F(X1 - 1, 0, Z1 - 1, X2 + 1, 0, Z2, 'cobblestone')
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            g.S(x, 0, z, 'spruce_planks')
            if x in (X1, X2) or z in (Z1, Z2):
                corner = x in (X1, X2) and z in (Z1, Z2)
                for y in range(1, 7):
                    if corner: g.S(x, y, z, 'spruce_log', axis='y')
                    elif z in (Z1, Z2): g.S(x, y, z, 'stripped_spruce_log' if y % 2 else 'spruce_log', axis='x')
                    else: g.S(x, y, z, 'stripped_spruce_log' if y % 2 else 'spruce_log', axis='z')
    for z in range(Z1, Z2 + 1): g.S(X1, 0, z, 'cobblestone'); g.S(X2, 0, z, 'cobblestone')
    for x in range(X1 + 3, X2 - 2, 4):
        if 20 <= x <= 26: continue
        g.F(x, 3, Z1, x + 1, 4, Z1, 'glass_pane')
    for z in range(Z1 + 3, Z2 - 2, 4):
        g.F(X1, 3, z, X1, 4, z + 1, 'glass_pane'); g.F(X2, 3, z, X2, 4, z + 1, 'glass_pane')
    top = g.gable_roof(X1 - 2, Z1 - 1, X2 + 2, Z2 + 1, 7, 'spruce', 'spruce_planks', axis='z', end='spruce_planks')
    # 지붕 위 눈
    for (x, y, z), (n, p) in list(g.g.items()):
        if n == 'spruce_stairs' and y >= 7 and g.air(x, y + 1, z) and X1 - 2 <= x <= X2 + 2 and Z1 - 1 <= z <= Z2 + 1:
            g.S(x, y + 1, z, 'snow', layers=2)
    # 박공창
    g.F(21, 11, Z1 - 1, 25, 14, Z1 - 1, 'glass_pane')
    for y in range(11, 15):
        for x in range(21, 26): g.S(x, y, Z1 - 1, 'glass_pane') if g.G(x, y, Z1 - 1) in ('spruce_planks', 'air') else None
    # 굴뚝
    g.F(33, 1, 21, 35, 15, 23, 'cobblestone'); g.F(34, 2, 22, 34, 15, 22, 'air')
    g.S(34, 1, 22, 'campfire', facing='north', lit=True, signal_fire=True, waterlogged=False)
    g.F(34, 2, 21, 34, 3, 21, 'air')
    # 현관 (포치)
    g.F(19, 1, Z1, 27, 4, Z1, 'air'); g.ddoor(22, 1, Z1, 'spruce_door', 'north')
    for x in range(19, 28):
        for z in range(2, Z1): g.S(x, 1, z, 'spruce_slab', type='top', waterlogged=False) if z > 3 else None
    for x in (19, 27): g.F(x, 2, 4, x, 5, 4, 'spruce_log', axis='y')
    for x in range(18, 29):
        for z in range(3, Z1): g.S(x, 6, z, 'spruce_slab', type='bottom', waterlogged=False)
    for x in range(20, 27): g.S(x, 1, 3, 'spruce_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
    g.S(24, 1, 3, 'air'); g.stair(24, 1, 3, 'spruce', 'south')
    g.info_sign(20, 3, Z1 - 1, 'north', L, wood='spruce')
    g.hsign(23, 5, 5, 'north', ['§l포켓몬 체육관', '관장 류옹', '얼음 타입', '어서 오게'], wood='spruce')
    for x in (19, 27): g.lantern(x, 5, 3, hang=True)
    # 장작더미, 눈사람, 얼어붙은 연못
    for x in range(4, 8):
        for y in (1, 2): g.S(x, y, 10, 'spruce_log', axis='x'); g.S(x, y, 11, 'oak_log', axis='x')
    g.S(5, 3, 10, 'spruce_log', axis='x')
    for x, z in ((4, 3), (42, 4), (41, 14)):
        g.S(x, 1, z, 'snow_block'); g.S(x, 2, z, 'snow_block'); g.S(x, 3, z, 'carved_pumpkin', facing='north')
    for x in range(36, 46):
        for z in range(1, 6):
            if ((x - 40.5) / 4.5) ** 2 + ((z - 3) / 2.5) ** 2 <= 1: g.S(x, 0, z, 'packed_ice')
    for x, z in ((3, 15), (44, 20), (2, 6), (44, 9)):
        g.spruce(x, 1, z, r.randint(6, 8), snow=True)
    # 오두막 내부
    g.F(X1 + 1, 1, Z1 + 1, X2 - 1, 1, Z2 - 1, 'air')
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2): g.S(x, 0, z, 'spruce_planks')
    for x in range(15, 31):
        for z in range(12, 19): g.S(x, 1, z, 'red_carpet' if x in (15, 30) or z in (12, 18) else 'white_carpet')
    # 벽난로
    g.F(31, 1, Z2 - 1, 36, 5, Z2 - 1, 'cobblestone') if False else None
    g.F(30, 1, 22, 36, 6, 23, 'cobblestone')
    g.F(32, 1, 22, 34, 3, 22, 'air'); g.campfire(33, 1, 22); g.S(32, 1, 22, 'iron_bars') if False else None
    g.F(33, 2, 23, 33, 6, 23, 'air') if False else None
    for x in (32, 34): g.S(x, 4, 21, 'spruce_slab', type='top', waterlogged=False) if False else None
    g.F(31, 4, 21, 35, 4, 21, 'spruce_slab', type='top', waterlogged=False)
    g.S(32, 5, 21, 'candle', candles=3, lit=True, waterlogged=False); g.pot(34, 5, 21, 'spruce_sapling')
    # 흔들의자 / 책장 / 테이블
    g.stair(29, 1, 19, 'spruce', 'south') if False else None
    g.stair(31, 1, 18, 'spruce', 'north'); g.stair(35, 1, 18, 'spruce', 'north')
    g.bookshelf_wall(X1 + 1, 1, Z2 - 1, X1 + 7, 4, Z2 - 1)
    g.table(13, 1, 12); g.table(13, 1, 13); g.stair(12, 1, 12, 'spruce', 'west') if False else None
    g.S(14, 1, 12, 'spruce_stairs', facing='west', half='bottom', shape='straight', waterlogged=False)
    g.lantern(13, 2, 12)
    g.bed(X1 + 1, 1, Z1 + 2, 'light_blue', 'east') if False else None
    g.S(X1 + 1, 1, Z1 + 1, 'barrel', facing='up', open=False); g.S(X1 + 2, 1, Z1 + 1, 'smoker', facing='south', lit=False)
    g.S(X1 + 3, 1, Z1 + 1, 'crafting_table')
    for x in range(14, 33, 6): g.chain(x, 8, 15, 9) if g.air(x, 8, 15) else None
    for x in range(14, 33, 6): g.lantern(x, 7, 15, hang=True) if g.air(x, 7, 15) else None
    # 동굴로 가는 뒷문 + 터널
    g.F(21, 1, Z2, 25, 4, Z2, 'air')
    for z in range(Z2 + 1, 28):
        g.F(20, 1, z, 26, 5, z, 'packed_ice'); g.F(21, 1, z, 25, 4, z, 'air'); g.F(21, 0, z, 25, 0, z, 'packed_ice')
    g.ddoor(22, 1, Z2, 'spruce_door', 'south')
    g.S(24, 1, Z2, 'air'); g.S(24, 2, Z2, 'air')
    return g


# ═══════════════════ 13. 목호 — 용의 성 ═══════════════════
def mokho(L):
    g = Gym(47, 44, 47, seed=1313); r = g.r
    g.cut = 9
    g.seal_mat = 'cobbled_deepslate'
    W, D = g.W, g.D
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, 'grass_block', snowy=False)
    CB = ['deepslate_bricks', 'deepslate_bricks', 'cracked_deepslate_bricks', 'polished_deepslate', 'deepslate_tiles']
    # 해자
    for x in range(0, 47):
        for z in range(4, 47):
            if (x in (1, 2, 44, 45) or z in (4, 5)) and not (21 <= x <= 25 and z in (4, 5)):
                g.S(x, 0, z, 'mud'); g.S(x, 1, z, 'water', level=0)
            if x in (0, 46) or z == 3:
                if not (21 <= x <= 25 and z == 3): g.S(x, 1, z, 'cobbled_deepslate')
    X1, X2, Z1, Z2, H = 4, 42, 7, 45, 14
    # 성벽
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2):
                for y in range(1, H + 1): g.S(x, y, z, r.choice(CB))
                if (x + z) % 2 == 0: g.S(x, H + 1, z, 'deepslate_bricks')
    # 모서리 탑 (원뿔 지붕)
    for tx, tz in ((X1, Z1), (X2, Z1), (X1, Z2), (X2, Z2)):
        g.cyl(tx, tz, 3.5, 1, H + 6, lambda x, y, z: (r.choice(CB), {}))
        g.cyl(tx, tz, 2.3, 1, H + 6, 'air')
        g.cyl(tx, tz, 2.3, H + 6, H + 6, 'deepslate_bricks')
        g.cone(tx, tz, H + 7, 4.3, H + 14, 0.3, 'red_nether_bricks')
        for y in (6, 12): g.S(tx, y, tz - 3 if tz == Z1 else tz + 3, 'iron_bars') if False else None
        g.banner(tx, H + 3, tz - 4 if tz == Z1 else tz + 4, 'north' if tz == Z1 else 'south', 'red', [('flower', 'black'), ('border', 'yellow')]) if tz == Z1 else None
    # 정문 + 내리닫이 쇠창살 + 도개교
    g.F(20, 1, Z1, 26, 8, Z1, 'air')
    for x in range(20, 27):
        for y in range(1, 9):
            if ((x - 23) / 3.6) ** 2 + ((y - 1) / 7.6) ** 2 > 1: g.S(x, y, Z1, r.choice(CB))
    g.F(21, 5, Z1 + 1, 25, 7, Z1 + 1, 'iron_bars')
    for z in range(2, Z1):
        for x in range(21, 26): g.S(x, 1, z, 'dark_oak_planks')
    for z in range(0, 2):
        for x in range(21, 26): g.S(x, 0, z, 'cobbled_deepslate')
    g.chain(20, 2, 2, 8); g.chain(26, 2, 2, 8) if False else None
    for x in (20, 26): g.F(x, 2, 2, x, 3, 2, 'dark_oak_fence')
    for x in (19, 27): g.banner(x, 11, Z1 - 1, 'north', 'red', [('flower', 'black'), ('stripe_bottom', 'yellow'), ('border', 'black')])
    for x in (15, 31): g.banner(x, 11, Z1 - 1, 'north', 'black', [('rhombus', 'red'), ('border', 'yellow')])
    g.info_sign(19, 3, Z1 - 1, 'north', L, wood='dark_oak')
    g.hsign(23, 9, Z1 - 1, 'north', ['§l포켓몬 체육관', '관장 목호', '드래곤 타입', '용의 성'], wood='dark_oak')
    # 용머리 조각 (정문 위)
    for z in range(Z1 - 4, Z1 + 1):
        for x in range(20, 27):
            for y in range(13, 19):
                d = ((x - 23) / 3.2) ** 2 + ((y - 15.5) / 2.7) ** 2 + ((z - (Z1 - 1)) / 3.4) ** 2
                if d <= 1: g.S(x, y, z, 'black_concrete' if z > Z1 - 4 else 'deepslate_tiles')
    for x in (21, 25): g.S(x, 16, Z1 - 4, 'redstone_block'); g.S(x, 19, Z1 - 1, 'deepslate_tiles'); g.S(x, 20, Z1, 'deepslate_tiles')
    for x in range(21, 26): g.S(x, 14, Z1 - 5, 'quartz_block' if x % 2 else 'air')
    g.S(23, 14, Z1 - 5, 'air')
    # 성벽 위 횃불
    for x in range(X1 + 4, X2 - 3, 6): g.campfire(x, H + 1, Z1) if (x + Z1) % 2 else g.S(x, H + 2, Z1, 'campfire', facing='north', lit=True, signal_fire=False, waterlogged=False)
    # 안뜰 / 홀
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2): g.S(x, 0, z, 'polished_deepslate' if (x + z) % 2 else 'deepslate_tiles')
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2): g.S(x, H, z, 'dark_oak_planks')
    for x in range(X1 + 1, X2, 4):
        for z in range(Z1 + 1, Z2): g.S(x, H - 1, z, 'dark_oak_log', axis='z')
    # 레드카펫
    for z in range(Z1 + 1, 18):
        for x in range(21, 26): g.S(x, 0, z, 'red_wool' if 22 <= x <= 24 else 'gold_block')
    # 배틀 필드 (금 테두리)
    g.field(12, 18, 34, 36, 0, lambda x, y, z: (r.choice(['polished_blackstone', 'blackstone', 'polished_blackstone_bricks']), {}), line='gold_block')
    # 화로 기둥
    for z in range(10, 40, 6):
        for x in (8, 38):
            g.F(x, 1, z, x, 7, z, 'polished_blackstone_bricks'); g.S(x, 8, z, 'magma_block') if False else g.campfire(x, 8, z)
            g.banner(x + (1 if x < 20 else -1), 6, z, 'east' if x < 20 else 'west', 'red', [('flower', 'black'), ('border', 'yellow')])
    # 관중석 (좌우 높은 회랑)
    g.stands('z', 18, 36, 11, -1, 3, 'deepslate_brick', 'deepslate_bricks', aisle_every=6, aisle_seat='polished_deepslate')
    g.stands('z', 18, 36, 35, 1, 3, 'deepslate_brick', 'deepslate_bricks', aisle_every=6, aisle_seat='polished_deepslate')
    # 왕좌 (용의 둥지)
    g.F(16, 1, 38, 30, 2, Z2 - 1, 'polished_blackstone_bricks')
    for x in range(18, 29): g.stair(x, 1, 37, 'polished_blackstone_brick', 'south'); g.stair(x, 2, 38, 'polished_blackstone_brick', 'south')
    g.F(20, 3, 43, 26, 3, 44, 'gold_block')
    g.F(22, 3, 44, 24, 7, 44, 'red_nether_bricks'); g.S(23, 8, 44, 'dragon_head', rotation=0) if False else g.S(23, 8, 44, 'dragon_head', rotation=0, powered=False)
    g.stair(23, 4, 43, 'red_nether_brick', 'south')
    g.S(22, 4, 43, 'red_nether_brick_slab', type='bottom', waterlogged=False); g.S(24, 4, 43, 'red_nether_brick_slab', type='bottom', waterlogged=False)
    for x in (20, 26): g.S(x, 4, 43, 'gold_block'); g.campfire(x, 5, 43)
    g.sign(21, 3, 41, 'north', ['§l관장 목호', '드래곤 타입', 'Lv.95', '용의 힘을 받아라'], wood='dark_oak', standing=True)
    g.sign(25, 3, 41, 'north', ['', '마지막 관문 전', '마지막 시련', ''], wood='dark_oak', standing=True)
    for x in (14, 23, 32):
        for z in (22, 32): g.chandelier(x, H - 1, z, drop=3, core='shroomlight', ring='polished_blackstone')
    # 용의 굴 (용의 연못) 왼쪽 앞 방
    g.walls(X1, Z1, 16, 16, 1, H - 1, 'deepslate_bricks')
    g.clear(16, 1, 12, 16, 2, 13)
    g.F(6, 0, 9, 14, 0, 15, 'prismarine_bricks')
    g.walls(7, 10, 13, 14, 1, 1, 'dark_prismarine'); g.F(8, 1, 11, 12, 1, 13, 'water', level=0)
    g.F(8, 0, 11, 12, 0, 13, 'dark_prismarine')
    g.S(10, 2, 12, 'dark_prismarine'); g.S(10, 3, 12, 'sea_lantern'); g.S(10, 4, 12, 'dragon_head', rotation=8, powered=False)
    g.sign(15, 3, 9, 'west', ['', '용의 굴', '용의 연못', ''], wood='dark_oak')
    # 오른쪽 앞 방: 무기고
    g.walls(30, Z1, X2, 16, 1, H - 1, 'deepslate_bricks')
    g.clear(30, 1, 12, 30, 2, 13)
    for z in range(9, 16, 2): g.S(41, 1, z, 'armor_stand') if False else g.S(41, 1, z, 'anvil', facing='west')
    for z in range(9, 16): g.frame(X2 - 1, 3, z, 'west', r.choice(['iron_sword', 'diamond_sword', 'shield', 'trident'])) if z % 2 else None
    g.S(33, 1, 9, 'smithing_table'); g.S(34, 1, 9, 'blast_furnace', facing='south', lit=True)
    # 천수각 (중앙 뒤 탑) y H+1..
    kx1, kx2, kz1, kz2 = 16, 30, 30, 44
    for x in range(kx1, kx2 + 1):
        for z in range(kz1, kz2 + 1):
            if x in (kx1, kx2) or z in (kz1, kz2):
                for y in range(H + 1, H + 13): g.S(x, y, z, r.choice(CB))
            g.S(x, H + 13, z, 'deepslate_bricks')
    for x in range(kx1 + 2, kx2 - 1, 3):
        g.F(x, H + 4, kz1, x, H + 7, kz1, 'red_stained_glass')
    for z in range(kz1 + 2, kz2 - 1, 3):
        g.F(kx1, H + 4, z, kx1, H + 7, z, 'red_stained_glass'); g.F(kx2, H + 4, z, kx2, H + 7, z, 'red_stained_glass')
    g.hip_roof(kx1 - 1, kz1 - 1, kx2 + 1, kz2 + 1, H + 14, 'red_nether_brick', 'red_nether_bricks')
    ty = g.top_y(23, 37); g.S(23, ty + 1, 37, 'gold_block'); g.S(23, ty + 2, 37, 'lightning_rod', facing='up', powered=False, waterlogged=False)
    for x, z in ((kx1, kz1), (kx2, kz1)):
        g.banner(x + (1 if x == kx1 else -1), H + 11, kz1 - 1, 'north', 'red', [('flower', 'black'), ('border', 'yellow')])
    return g


# ═══════════════════ 14. 구즈마 — 낙서투성이 저택과 왕좌 ═══════════════════
def guzma(L):
    g = Gym(47, 36, 47, seed=1414); r = g.r
    g.cut = 11
    W, D = g.W, g.D
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, r.choices(['gray_concrete', 'cobblestone', 'gravel' if False else 'tuff', 'coarse_dirt', 'cracked_stone_bricks'], [40, 20, 15, 15, 10])[0])
    # 낙서 담장
    for x in range(W):
        for z in range(D):
            if (x in (0, W - 1) or z in (0, D - 1)) and not (z == 0 and 20 <= x <= 26):
                for y in range(1, 8):
                    c = 'white_concrete'
                    if r.random() < 0.3: c = r.choice(['lime_concrete', 'magenta_concrete', 'light_blue_concrete', 'yellow_concrete', 'black_concrete'])
                    g.S(x, y, z, c)
                g.S(x, 8, z, 'iron_bars')
    # 담장 "BOSS"
    tw = g.text_width('BOSS')
    g.text('BOSS', 14, 7, 0, 'black_concrete') if False else None
    g.text('BOSS', 17, 7, -1 + 1, 'black_concrete') if False else None
    g.text('BOSS', 17, 7, 0, 'black_concrete')
    tw2 = g.text_width('SKULL')
    g.text('SKULL', 45, 7, 0, 'black_concrete')
    # 사슬로 묶인 문
    for x in (19, 27): g.F(x, 1, 0, x, 10, 0, 'black_concrete')
    g.F(19, 10, 0, 27, 10, 0, 'black_concrete')
    for x in range(20, 27):
        g.S(x, 1, 0, 'iron_bars'); g.S(x, 4, 0, 'chain', axis='x', waterlogged=False)
    g.S(23, 4, 0, 'iron_block')
    for x in range(20, 27): g.S(x, 2, 0, 'air'); g.S(x, 3, 0, 'air')
    g.F(21, 1, 0, 25, 1, 0, 'air')
    g.info_sign(18, 3, 0, 'north', L, wood='dark_oak', glow=True, color='white') if False else None
    for x in (19, 27): g.banner(x, 9, -1 + 1, 'north', 'black', [('skull', 'white'), ('border', 'white')]) if False else None
    g.hsign(23, 9, 1, 'south', ['§l포켓몬 체육관', '관장 구즈마', '벌레 타입', '파괴의 화신'], wood='dark_oak')
    # 쓰레기 / 판잣집 / 바리케이드
    for x, z in ((4, 4), (8, 3), (40, 5), (37, 10), (5, 12)):
        g.S(x, 1, z, 'composter', level=r.randint(0, 7)); g.S(x + 1, 1, z, 'barrel', facing='up', open=False)
        g.S(x, 2, z, 'cobweb') if r.random() < 0.5 else None
    for sx in (3, 36):
        g.walls(sx, 15, sx + 7, 22, 1, 4, 'spruce_planks')
        g.F(sx, 5, 15, sx + 7, 5, 22, 'waxed_weathered_cut_copper_slab', type='bottom', waterlogged=False)
        g.clear(sx + 3, 1, 15, sx + 4, 2, 15)
        g.S(sx + 2, 1, 17, 'red_bed' if False else 'hay_block', axis='y')
    for x in range(10, 18, 2):
        g.S(x, 1, 9, 'iron_bars'); g.S(x + 1, 1, 9, 'oak_fence')
    for _ in range(20):
        x, z = r.randint(2, 44), r.randint(2, 20)
        if g.air(x, 1, z) and not (19 <= x <= 27): g.S(x, 1, z, r.choice(['dead_bush', 'cobweb', 'cobweb']))
    for (x, y, z), (n, p) in list(g.g.items()):
        if n == 'dead_bush' and g.G(x, 0, z) not in ('coarse_dirt',): g.S(x, y, z, 'cobweb')
    # ── 저택 x 6..40, z 23..45 (3층) ──
    X1, X2, Z1, Z2 = 6, 40, 23, 45
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2):
                for y in range(1, 22):
                    n = 'gray_concrete' if y % 7 else 'black_concrete'
                    if r.random() < 0.08: n = 'cracked_stone_bricks'
                    g.S(x, y, z, n)
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2):
            g.S(x, 0, z, 'dark_oak_planks' if (x + z) % 3 else 'black_concrete')
            g.S(x, 22, z, 'black_concrete')
    for x in range(X1, X2 + 1):
        for z in (Z1, Z2):
            g.S(x, 22, z, 'black_concrete'); g.S(x, 23, z, 'iron_bars') if x % 2 else None
    for z in range(Z1, Z2 + 1):
        for x in (X1, X2): g.S(x, 23, z, 'iron_bars') if z % 2 else None
    # 창문 (깨진 것 포함)
    for fl in (3, 10, 17):
        for x in range(X1 + 2, X2 - 1, 4):
            if 20 <= x <= 26 and fl == 3: continue
            for y in (fl, fl + 1, fl + 2):
                g.S(x, y, Z1, r.choice(['gray_stained_glass_pane', 'gray_stained_glass_pane', 'air'])); g.S(x + 1, y, Z1, r.choice(['gray_stained_glass_pane', 'air']))
        for z in range(Z1 + 2, Z2 - 1, 4):
            for y in (fl, fl + 1, fl + 2):
                g.S(X1, y, z, r.choice(['gray_stained_glass_pane', 'air'])); g.S(X2, y, z, r.choice(['gray_stained_glass_pane', 'air']))
    # 중앙 탑
    for x in range(18, 29):
        for z in range(28, 39):
            if x in (18, 28) or z in (28, 38):
                for y in range(22, 31): g.S(x, y, z, 'black_concrete' if y % 3 else 'gray_concrete')
            g.S(x, 31, z, 'black_concrete')
    for y in range(24, 29):
        for x in (22, 23, 24): g.S(x, y, 28, 'gray_stained_glass_pane' if y < 28 else 'black_concrete')
    g.hip_roof(17, 27, 29, 39, 32, 'deepslate_tile', 'deepslate_tiles')
    tw = g.text_width('BUG')
    g.text('BUG', 23 + tw // 2, 34, 26, 'lime_concrete') if False else None
    # 벌집 / 거미줄 (외벽)
    for _ in range(16):
        x, y = r.randint(X1 + 1, X2 - 1), r.randint(5, 20)
        if g.air(x, y, Z1 - 1) and not g.air(x, y, Z1): g.S(x, y, Z1 - 1, r.choice(['cobweb', 'bee_nest', 'cobweb']))
    for (x, y, z), (n, p) in list(g.g.items()):
        if n == 'bee_nest' and not p: g.g[(x, y, z)] = ('bee_nest', {'facing': 'north', 'honey_level': '5'})
    # 현관
    g.F(21, 1, Z1, 25, 6, Z1, 'air')
    g.ddoor(22, 1, Z1, 'dark_oak_door', 'north'); g.S(24, 1, Z1, 'air'); g.S(24, 2, Z1, 'air')
    g.info_sign(20, 3, Z1 - 1, 'north', L, wood='dark_oak', glow=True, color='white')
    for x in (20, 26): g.banner(x, 8, Z1 - 1, 'north', 'black', [('skull', 'white'), ('border', 'white')])
    for z in range(Z1 - 2, Z1):
        for x in range(21, 26): g.S(x, 0, z, 'black_concrete')
    # 1층: 대연회장 + 양쪽 계단
    for y in (7, 14):
        for x in range(X1 + 1, X2):
            for z in range(Z1 + 1, Z2):
                hole = 15 <= x <= 31 and Z1 + 4 <= z <= Z2 - 6 and y == 7
                if not hole: g.S(x, y, z, 'dark_oak_planks')
    for i in range(6):
        for z in (Z1 + 1, Z1 + 2):
            g.stair(X1 + 2 + i, 1 + i, z, 'dark_oak', 'east'); g.stair(X2 - 2 - i, 1 + i, z, 'dark_oak', 'west')
            for y in range(1, 1 + i): g.S(X1 + 2 + i, y, z, 'dark_oak_planks'); g.S(X2 - 2 - i, y, z, 'dark_oak_planks')
        g.S(X1 + 2 + i, 7, Z1 + 1, 'air'); g.S(X1 + 2 + i, 7, Z1 + 2, 'air'); g.S(X2 - 2 - i, 7, Z1 + 1, 'air'); g.S(X2 - 2 - i, 7, Z1 + 2, 'air')
    g.S(X1 + 8, 7, Z1 + 1, 'dark_oak_planks') if False else None
    for x in range(15, 32):
        for z in range(Z1 + 4, Z2 - 5): pass
    for x in range(15, 32):
        g.S(x, 8, Z1 + 3, 'dark_oak_fence'); g.S(x, 8, Z2 - 5, 'dark_oak_fence')
    for z in range(Z1 + 3, Z2 - 4):
        g.S(14, 8, z, 'dark_oak_fence'); g.S(32, 8, z, 'dark_oak_fence')
    for x in range(10, 37, 6):
        for z in (27, 40): g.S(x, 1, z, 'skeleton_skull', rotation=r.randint(0, 15), powered=False) if r.random() < 0.3 else None
    g.chandelier(23, 13, 34, drop=4, core='redstone_lamp' if False else 'shroomlight', ring='polished_blackstone', size=2)
    for z in range(Z1 + 4, Z2 - 4):
        for x in range(21, 26): g.S(x, 0, z, 'purple_wool' if 22 <= x <= 24 else 'black_wool')
    # 벌레 둥지 / 거미줄 (내부)
    for _ in range(60):
        x, y, z = r.randint(X1 + 1, X2 - 1), r.randint(1, 21), r.randint(Z1 + 1, Z2 - 1)
        if g.air(x, y, z) and (not g.air(x, y + 1, z) or not g.air(x + 1, y, z) or not g.air(x - 1, y, z)):
            g.S(x, y, z, 'cobweb')
    # 2층: 왕좌실 배틀 필드 (y14 바닥)
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2): g.S(x, 14, z, 'black_concrete' if (x + z) % 2 else 'gray_concrete')
    g.field(13, 26, 33, 41, 14, lambda x, y, z: (r.choice(['gray_concrete', 'gray_concrete', 'cyan_terracotta']), {}), line='white_concrete')
    for i in range(6):
        g.stair(X1 + 2 + i, 8 + i, Z2 - 1, 'dark_oak', 'east')
        for y in range(8, 8 + i): g.S(X1 + 2 + i, y, Z2 - 1, 'dark_oak_planks')
        g.S(X1 + 2 + i, 14, Z2 - 1, 'air'); g.S(X1 + 2 + i, 14, Z2 - 2, 'air') if i > 2 else None
    # 왕좌
    g.F(19, 15, 43, 27, 15, 44, 'black_concrete')
    g.F(22, 16, 44, 24, 20, 44, 'black_concrete'); g.S(23, 21, 44, 'skeleton_skull', rotation=0, powered=False)
    g.stair(23, 16, 43, 'blackstone', 'south'); g.S(22, 16, 43, 'blackstone_slab', type='bottom', waterlogged=False); g.S(24, 16, 43, 'blackstone_slab', type='bottom', waterlogged=False)
    for x in (19, 27): g.S(x, 16, 44, 'iron_bars'); g.S(x, 17, 44, 'iron_bars'); g.lantern(x, 18, 44)
    g.banner(21, 19, 44, 'north', 'white', [('skull', 'black'), ('border', 'black')]); g.banner(25, 19, 44, 'north', 'white', [('skull', 'black'), ('border', 'black')])
    g.sign(21, 16, 42, 'north', ['§l관장 구즈마', '벌레 타입', 'Lv.100', '파괴의 화신이다!'], wood='dark_oak', standing=True)
    for x in range(10, 37, 6):
        for z in (29, 38): g.chain(x, 20, z, 21); g.lantern(x, 19, z, hang=True)
    # 왕좌 뒤 "포켓몬 리그로" 황금 문 (뒷벽)
    for x in range(30, 38):
        for y in range(15, 21):
            if x in (30, 37) or y == 20: g.S(x, y, Z2, 'gold_block')
            else: g.S(x, y, Z2 - 1, 'air')
    g.F(31, 15, Z2, 36, 19, Z2, 'air')
    g.F(31, 15, Z2 + 0, 36, 19, Z2, 'air')
    g.ddoor(33, 15, Z2 - 1, 'iron_door', 'north') if False else None
    g.F(31, 15, Z2, 36, 19, Z2, 'yellow_stained_glass')
    g.F(33, 15, Z2, 34, 16, Z2, 'air'); g.door(33, 15, Z2, 'iron_door', 'north'); g.door(34, 15, Z2, 'iron_door', 'north', 'right')
    g.sign(32, 18, Z2 - 1, 'north', ['§l→ 포켓몬 리그로', '체육관 배지 14개를', '모두 모은 자만', '사천왕에게'], wood='dark_oak', glow=True, color='yellow')
    g.S(35, 18, Z2 - 1, 'air')
    return g
