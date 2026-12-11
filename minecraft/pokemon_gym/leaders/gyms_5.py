"""재설계: 7 아세로라(귀신의 집) · 8 성호(강철 박물관) · 13 목호(용의 성)."""
import math
from gymlib import Gym, LEAF


# ═══════════════════ 7. 아세로라 — 귀신의 집 (유령 저택) ═══════════════════
def acerola(L):
    g = Gym(47, 36, 47, seed=7070); r = g.r
    g.cut = 5
    g.light_level = 4
    W, D = g.W, g.D
    # 메마른 땅
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, r.choices(['podzol', 'coarse_dirt', 'rooted_dirt', 'grass_block'], [35, 35, 10, 20])[0])
    for (x, y, z), (n, p) in list(g.g.items()):
        if n in ('podzol', 'grass_block'): g.g[(x, y, z)] = (n, {'snowy': 'false'})
    # 녹슨 철책 + 돌기둥 + 영혼 랜턴
    for x in range(W):
        for z in range(D):
            if (x in (0, W - 1) or z in (0, D - 1)) and not (z == 0 and 20 <= x <= 26):
                if (x + z) % 6 == 0:
                    g.F(x, 1, z, x, 3, z, 'mossy_stone_bricks'); g.lantern(x, 4, z, soul=True)
                else:
                    g.S(x, 1, z, 'iron_bars'); g.S(x, 2, z, 'iron_bars' if r.random() > 0.12 else 'air')
                    if r.random() < 0.15: g.S(x, 2, z, 'cobweb')
    # 정문 아치
    for x in (19, 27):
        g.F(x, 1, 0, x, 7, 0, 'mossy_stone_bricks'); g.S(x, 8, 0, 'carved_pumpkin', facing='north')
    for x in range(19, 28):
        g.S(x, 7, 0, 'mossy_stone_bricks' if x in (19, 27) else 'stone_brick_wall')
    g.F(20, 6, 0, 26, 6, 0, 'iron_bars')
    g.S(20, 1, 1, 'iron_bars'); g.S(21, 1, 2, 'iron_bars'); g.S(20, 2, 1, 'iron_bars')       # 반쯤 열린 철문
    g.S(26, 1, 1, 'iron_bars'); g.S(25, 1, 2, 'iron_bars')
    g.hsign(23, 5, 0, 'north', ['§l유령의 저택', '관장 아세로라', '고스트 타입', '들어오면...'], wood='dark_oak')
    # 구불구불한 돌길
    for z in range(1, 14):
        off = int(round(math.sin(z * 0.6) * 1.2))
        for x in range(21 + off, 26 + off):
            g.S(x, 0, z, r.choice(['cobblestone', 'mossy_cobblestone', 'cobblestone', 'coarse_dirt']))
    # 묘지 (왼쪽 앞)
    for gx in range(3, 17, 3):
        for gz in range(3, 12, 4):
            if r.random() < 0.15: continue
            g.S(gx, 1, gz, r.choice(['polished_andesite', 'cobblestone', 'mossy_cobblestone', 'stone_bricks']))
            kind = r.randint(0, 2)
            if kind == 0:
                g.S(gx, 2, gz, 'stone_brick_wall'); g.S(gx, 3, gz, 'stone_brick_wall')
                g.S(gx - 1, 3, gz, 'stone_button', face='wall', facing='west', powered=False)
                g.S(gx + 1, 3, gz, 'stone_button', face='wall', facing='east', powered=False)
            elif kind == 1:
                g.S(gx, 2, gz, 'andesite_slab', type='bottom', waterlogged=False)
            else:
                g.S(gx, 2, gz, 'mossy_stone_brick_wall')
            for dz in (1, 2): g.S(gx, 0, gz + dz, 'coarse_dirt')
            if r.random() < 0.35: g.S(gx, 1, gz + 1, r.choice(['skeleton_skull', 'dead_bush', 'cobweb']))
    for (x, y, z), (n, p) in list(g.g.items()):
        if n == 'skeleton_skull': g.g[(x, y, z)] = (n, {'rotation': str(r.randint(0, 15)), 'powered': 'false'})
    g.sign(10, 1, 13, 'north', ['', '여기 잠들다', '...아직은', ''], wood='dark_oak', standing=True)
    # 오른쪽 앞: 마른 우물, 호박밭, 죽은 나무
    g.cyl(37, 6, 1.6, 1, 2, 'mossy_cobblestone', hollow=True, thick=1.0)
    g.S(37, 1, 6, 'cobweb'); g.F(36, 3, 6, 36, 4, 6, 'dark_oak_fence'); g.F(38, 3, 6, 38, 4, 6, 'dark_oak_fence')
    g.F(36, 5, 6, 38, 5, 6, 'dark_oak_slab', type='bottom', waterlogged=False); g.S(37, 4, 6, 'chain', axis='y', waterlogged=False)
    for x, z in ((31, 3), (33, 9), (41, 10), (43, 4), (30, 11)):
        g.S(x, 1, z, r.choice(['carved_pumpkin', 'jack_o_lantern', 'pumpkin']), **({} if False else {}))
    for (x, y, z), (n, p) in list(g.g.items()):
        if n in ('carved_pumpkin', 'jack_o_lantern') and not p: g.g[(x, y, z)] = (n, {'facing': 'north'})
    for x, z, h in ((2, 15, 7), (44, 14, 6), (14, 2, 5), (43, 31, 7), (2, 34, 6)):
        g.dead_tree(x, 1, z, h)
    for _ in range(25):
        x, z = r.randint(1, 45), r.randint(1, 13)
        if g.air(x, 1, z) and g.G(x, 0, z) in ('podzol', 'coarse_dirt', 'grass_block'): g.S(x, 1, z, r.choice(['dead_bush', 'short_grass', 'fern']))
    for (x, y, z), (n, p) in list(g.g.items()):
        if n in ('short_grass', 'fern') and g.G(x, 0, z) not in ('podzol', 'grass_block'): g.S(x, y, z, 'dead_bush')

    # ── 저택 x 5..41, z 15..44, 2층 + 다락 ──
    X1, X2, Z1, Z2, H = 5, 41, 15, 44, 12
    def wallblk(x, y, z, post):
        if post: return ('stripped_dark_oak_log', {'axis': 'y'})
        if y in (1, 6, 12): return ('dark_oak_planks', {})
        return (r.choices(['spruce_planks', 'dark_oak_planks', 'mossy_cobblestone'], [60, 32, 8])[0], {})
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2):
                post = (x - X1) % 4 == 0 if z in (Z1, Z2) else (z - Z1) % 4 == 0
                for y in range(1, H + 1):
                    n, p = wallblk(x, y, z, post); g.S(x, y, z, n, **p)
    g.F(X1 - 1, 0, Z1 - 1, X2 + 1, 0, Z2 + 1, 'cobbled_deepslate')
    # 창문: 깨진 창, 판자로 막은 창, 안쪽에서 빛나는 창, 덧문
    for fy in (3, 8):
        for i, x in enumerate(range(X1 + 2, X2 - 1, 4)):
            if 20 <= x <= 26 and fy == 3: continue
            k = r.random()
            for y in (fy, fy + 1, fy + 2):
                g.S(x, y, Z1, 'gray_stained_glass_pane' if k < 0.5 else ('black_stained_glass_pane' if k < 0.75 else 'purple_stained_glass_pane'))
            if 0.85 < k: g.S(x, fy + 1, Z1 - 1, 'stripped_spruce_log', axis='x')
            if r.random() < 0.6:
                g.S(x - 1, fy + 1, Z1 - 1, 'dark_oak_trapdoor', facing='north', half='bottom', open=True, powered=False, waterlogged=False)
            if r.random() < 0.5:
                g.S(x + 1, fy + r.randint(0, 1), Z1 - 1, 'dark_oak_trapdoor', facing='north', half='top', open=True, powered=False, waterlogged=False)
        for z in range(Z1 + 2, Z2 - 1, 4):
            for xx in (X1, X2):
                k = r.random()
                for y in (fy, fy + 1, fy + 2):
                    g.S(xx, y, z, 'gray_stained_glass_pane' if k < 0.6 else ('black_stained_glass_pane' if k < 0.8 else 'purple_stained_glass_pane'))
    # 지붕: 가파른 맞배 + 앞쪽 박공 + 둥근 창
    g.gable_roof(X1 - 1, Z1 - 1, X2 + 1, Z2 + 1, H + 1, 'deepslate_tile', 'deepslate_tiles', axis='x', end='dark_oak_planks')
    for i in range(3):
        g.S(X1 - 1, H + 5 + i, 29 + (i - 1), 'purple_stained_glass') if False else None
    for xx in (X1 - 1 + 1, X2 + 1 - 1):
        for y in range(H + 6, H + 10):
            for z in range(28, 32):
                if (y - (H + 8)) ** 2 + ((z - 29.5) * 0.9) ** 2 <= 3.2: g.S(xx, y, z, 'purple_stained_glass')
    # 앞 박공 (현관 위)
    g.F(17, 1, Z1 - 1, 29, 12, Z1 - 1, 'air')
    for x in range(17, 30):
        for y in range(7, 13):
            if x in (17, 29): g.S(x, y, Z1 - 2, 'stripped_dark_oak_log', axis='y')
    g.F(18, 7, Z1 - 2, 28, 12, Z1 - 2, 'spruce_planks')
    for y in range(8, 11):
        for x in range(21, 26): g.S(x, y, Z1 - 2, 'purple_stained_glass_pane' if not (x == 23 and y == 9) else 'purple_stained_glass')
    g.gable_roof(16, Z1 - 3, 30, Z1 + 1, 13, 'deepslate_tile', 'deepslate_tiles', axis='z', end='spruce_planks')
    for x in range(X1, X2 + 1):                                 # 박공 지붕과 본채 처마 사이 틈 막기
        for z in (Z1 - 1, Z1):
            if g.air(x, 13, z): g.S(x, 13, z, 'dark_oak_planks')
    g.S(23, 11, Z1 - 3, 'wither_skeleton_skull' if False else 'skeleton_skull', rotation=8, powered=False) if False else None
    # 현관 (포치) z 10..14
    for x in range(17, 30):
        for z in range(10, Z1 - 1): g.S(x, 1, z, 'dark_oak_slab', type='top', waterlogged=False) if not (x == 23 and z == 12) else None
    for x in range(20, 27): g.stair(x, 1, 9, 'dark_oak', 'south')
    for x in (17, 29):
        g.F(x, 2, 10, x, 6, 10, 'dark_oak_fence'); g.F(x, 2, 11, x, 2, 13, 'dark_oak_fence')
    g.F(17, 6, 10, 29, 6, Z1 - 2, 'dark_oak_slab', type='top', waterlogged=False)
    for x in range(16, 31): g.S(x, 7, 10, 'deepslate_tile_slab', type='bottom', waterlogged=False)
    g.S(29, 6, 10, 'air'); g.S(29, 5, 10, 'dark_oak_fence') ; g.S(28, 6, 10, 'dark_oak_slab', type='bottom', waterlogged=False)   # 기울어진 기둥
    g.lantern(20, 5, 11, hang=True, soul=True); g.lantern(26, 5, 11, hang=True, soul=True)
    g.F(21, 1, Z1, 25, 5, Z1, 'air'); g.ddoor(22, 1, Z1, 'dark_oak_door', 'north'); g.F(24, 1, Z1, 25, 2, Z1, 'air')
    g.S(24, 1, Z1, 'dark_oak_door', facing='north', half='lower', hinge='left', open=True, powered=False)
    g.S(24, 2, Z1, 'dark_oak_door', facing='north', half='upper', hinge='left', open=True, powered=False)
    g.info_sign(20, 3, Z1 - 1, 'north', L, wood='dark_oak', glow=True, color='purple')
    for x in range(18, 29, 3):
        if g.air(x, 2, 13): g.S(x, 2, 13, 'cobweb') if r.random() < 0.5 else None
    # 탑 (오른쪽 앞 모서리) + 첨탑
    tx, tz = 39, 16
    g.cyl(tx, tz, 3.6, 1, 22, lambda x, y, z: (('stripped_dark_oak_log', {'axis': 'y'}) if (x + z) % 3 == 0 else ('spruce_planks', {})), hollow=True, thick=1.1)
    g.cyl(tx, tz, 2.6, 1, 22, 'air')
    for y in (6, 12): g.disc(tx, y, tz, 2.7, 'dark_oak_planks')
    g.F(tx, 6, tz, tx, 6, tz, 'air'); g.F(tx, 12, tz, tx, 12, tz, 'air')
    for y in range(1, 22): g.S(tx, y, tz, 'dark_oak_log', axis='y') if y not in (6, 12) else None
    for a in range(0, 360, 90):
        for y in (8, 9, 10, 15, 16, 17):
            x, z = round(tx + 3.6 * math.cos(math.radians(a + 45))), round(tz + 3.6 * math.sin(math.radians(a + 45)))
            g.S(x, y, z, 'purple_stained_glass_pane')
    g.cyl(tx, tz, 4.3, 22, 22, 'deepslate_tiles')
    g.cone(tx, tz, 23, 4.0, 33, 0.3, 'deepslate_tiles')
    g.S(tx, 34, tz, 'lightning_rod', facing='up', powered=False, waterlogged=False)
    g.lantern(tx, 21, tz - 1, hang=True, soul=True) if g.air(tx, 21, tz - 1) else None
    # 굴뚝 (기울어짐)
    g.F(9, 13, 36, 10, 24, 37, 'mossy_cobblestone'); g.F(10, 25, 36, 11, 26, 37, 'mossy_cobblestone')
    g.S(10, 27, 36, 'campfire', facing='north', lit=False, signal_fire=False, waterlogged=False)
    # 덩굴
    for _ in range(170):
        side = r.randint(0, 2)
        y = r.randint(1, H)
        if side == 0: x, z, f = r.randint(X1, X2), Z1 - 1, 'north'
        elif side == 1: x, z, f = X1 - 1, r.randint(Z1, Z2), 'west'
        else: x, z, f = X2 + 1, r.randint(Z1, Z2), 'east'
        if g.air(x, y, z) and not (16 <= x <= 30 and side == 0):
            props = dict(north=False, south=False, east=False, west=False, up=False)
            props[{'north': 'south', 'west': 'east', 'east': 'west'}[f]] = True
            g.S(x, y, z, 'vine', **props)

    # ── 내부 ──
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2):
            g.S(x, 0, z, r.choices(['dark_oak_planks', 'spruce_planks', 'stripped_dark_oak_wood'], [60, 30, 10])[0])
    for (x, y, z), (n, p) in list(g.g.items()):
        if n == 'stripped_dark_oak_wood': g.g[(x, y, z)] = (n, {'axis': 'y'})
    # 2층 바닥 (앞쪽 절반, 현관 홀은 뚫림)
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, 27):
            if not (16 <= x <= 30 and z <= 24): g.S(x, 6, z, 'dark_oak_planks')
    for x in range(16, 31): g.S(x, 7, 25, 'dark_oak_fence')
    for z in range(Z1 + 1, 25): g.S(15, 7, z, 'dark_oak_fence'); g.S(31, 7, z, 'dark_oak_fence')
    # 중앙 계단 (홀 뒤쪽에서 2층으로)
    for i in range(5):
        for x in range(21, 26): g.stair(x, 1 + i, 20 + i, 'dark_oak', 'south')
        for x in range(21, 26):
            for y in range(1, 1 + i): g.S(x, y, 20 + i, 'dark_oak_planks')
    for x in (20, 26):
        for i in range(5): g.S(x, 2 + i, 20 + i, 'dark_oak_fence')
    g.F(21, 6, 25, 25, 6, 25, 'dark_oak_planks')
    for x in range(21, 26): g.S(x, 7, 25, 'air')
    # 현관 홀: 거미줄 샹들리에, 초상화, 깨진 거울, 낡은 카펫
    for x in range(18, 29):
        for z in range(16, 20): g.S(x, 1, z, 'red_carpet' if r.random() > 0.25 else 'air')
    g.chandelier(23, H - 1, 19, drop=3, soul=True, core='redstone_lamp', ring='dark_oak_fence') if False else None
    g.chain(23, 9, 18, 11); g.S(23, 8, 18, 'dark_oak_fence');
    for dx, dz in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        g.S(23 + dx, 8, 18 + dz, 'dark_oak_fence'); g.candle(23 + dx, 9, 18 + dz, 'white', r.randint(1, 3))
        g.S(23 + 2 * dx, 8, 18 + 2 * dz, 'cobweb')
    for x, item in ((18, 'skeleton_skull'), (28, 'wither_rose')):
        g.frame(x, 4, Z1 + 1, 'south', item)
    g.F(16, 2, 16, 16, 4, 16, 'gray_stained_glass') if False else None
    # 왼쪽 1층: 식당 (긴 식탁, 촛대, 깨진 접시)
    for x in range(8, 15):
        for z in (20, 21): g.table(x, 1, z)
    for x in range(8, 15, 2):
        g.stair(x, 1, 19, 'dark_oak', 'north'); g.stair(x, 1, 22, 'dark_oak', 'south')
        g.candle(x, 2, 20, 'black' if x % 4 else 'white', r.randint(1, 4))
    g.frame(11, 2, 21, 'up', 'bone') if False else None
    g.S(7, 1, 20, 'dark_oak_stairs', facing='west', half='bottom', shape='straight', waterlogged=False)
    g.F(6, 1, 16, 6, 4, 25, 'spruce_planks'); g.S(6, 2, 18, 'smoker', facing='east', lit=False); g.S(6, 2, 23, 'barrel', facing='east', open=False)
    for x in range(X1 + 1, 16): g.F(x, 1, 26, x, 5, 26, 'dark_oak_planks')
    g.F(15, 1, 17, 15, 5, 25, 'dark_oak_planks'); g.F(15, 1, 20, 15, 2, 21, 'air')
    # 오른쪽 1층: 서재 (책장 비밀 통로)
    g.F(31, 1, 16, 31, 5, 25, 'dark_oak_planks'); g.F(31, 1, 20, 31, 2, 21, 'air')
    for x in range(31, X2): g.F(x, 1, 26, x, 5, 26, 'dark_oak_planks')
    for z in range(17, 26):
        g.F(X2 - 1, 1, z, X2 - 1, 4, z, 'bookshelf')
    for x in range(33, X2 - 1, 2): g.F(x, 1, 25, x, 4, 25, 'bookshelf')
    g.S(36, 1, 19, 'lectern', facing='south', has_book=False, powered=False); g.candle(37, 1, 19, 'purple', 2)
    g.F(35, 1, 25, 35, 2, 25, 'air'); g.F(35, 1, 26, 35, 2, 26, 'air')         # 비밀 통로
    g.sign(33, 2, 24, 'north', ['', '책장 뒤로', '바람이 분다...', ''], wood='dark_oak', glow=True, color='purple')
    # 탑 안 꼭대기 방
    g.S(tx, 13, tz + 1, 'skeleton_skull', rotation=8, powered=False) if g.air(tx, 13, tz + 1) else None
    # 2층 왼쪽: 관 방
    for x0 in (8, 11, 14):
        g.F(x0, 7, 19, x0, 7, 21, 'dark_oak_planks')
        for z in (19, 20, 21): g.S(x0, 8, z, 'dark_oak_trapdoor', facing='north', half='bottom', open=False, powered=False, waterlogged=False)
    g.S(11, 8, 20, 'air'); g.candle(11, 8, 22, 'red', 3) if False else None
    g.candle(9, 7, 23, 'red', 3); g.candle(13, 7, 23, 'red', 3)
    # 2층 오른쪽: 아이 방 (작은 침대, 오르골, 인형)
    g.bed(33, 7, 18, 'purple', 'north') if False else g.bed(34, 7, 19, 'purple', 'south')
    g.S(37, 7, 18, 'jukebox', has_record=False)
    for x, z in ((36, 23), (38, 22)):
        g.S(x, 7, z, 'oak_fence'); g.S(x, 8, z, 'carved_pumpkin', facing='north')
    g.S(39, 7, 20, 'white_carpet'); g.S(38, 7, 20, 'purple_carpet')
    # 2층 거미줄
    for _ in range(60):
        x, y, z = r.randint(X1 + 1, X2 - 1), r.randint(1, H - 1), r.randint(Z1 + 1, Z2 - 1)
        if g.air(x, y, z) and (not g.air(x, y + 1, z) or not g.air(x + 1, y, z) or not g.air(x - 1, y, z)) and not (8 <= x <= 38 and 28 <= z <= 42 and y < 4):
            g.S(x, y, z, 'cobweb')
    # 천장 (2층 위 / 무도회장 위)
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2): g.S(x, H, z, 'dark_oak_planks')
    # ── 무도회장 = 배틀 필드 (z 27..43, 천장 y12) ──
    g.F(21, 1, 26, 25, 4, 26, 'air'); g.ddoor(22, 1, 26, 'dark_oak_door', 'south'); g.F(24, 1, 26, 24, 2, 26, 'air')
    g.F(X1 + 1, 1, 26, X2 - 1, 5, 26, 'dark_oak_planks') if False else None
    for x in range(X1 + 1, X2):
        for z in range(27, Z2): g.S(x, 0, z, 'black_concrete' if (x + z) % 2 else 'purple_terracotta')
    g.field(10, 29, 36, 41, 0, lambda x, y, z: ('black_concrete' if (x // 2 + z // 2) % 2 else 'purple_concrete', {}), line='magenta_concrete', boxes=False, ball_r=2.0)
    for z in range(28, 43, 3):
        for x in (7, 39):
            g.S(x, 1, z, 'dark_oak_fence'); g.candle(x, 2, z, 'purple', r.randint(2, 4))
    # 관 (좌우 벽)
    for z0 in (30, 36):
        for x in (X1 + 1, X2 - 1):
            g.F(x, 1, z0, x, 3, z0 + 1, 'dark_oak_planks'); g.S(x + (1 if x < 20 else -1), 2, z0, 'dark_oak_trapdoor', facing='east' if x < 20 else 'west', half='bottom', open=True, powered=False, waterlogged=False)
    # 떠다니는 유령 (흰 양털 + 검은 눈)
    for gx, gy, gz in ((13, 7, 33), (32, 8, 37), (22, 9, 30)):
        g.F(gx, gy, gz, gx + 2, gy + 2, gz, 'white_wool')
        g.S(gx + 1, gy + 3, gz, 'white_wool'); g.S(gx, gy - 1, gz, 'white_wool'); g.S(gx + 2, gy - 1, gz, 'white_wool')
        g.S(gx, gy + 1, gz - 1, 'black_carpet') if False else None
        g.S(gx, gy + 2, gz - 1, 'black_wool') if False else None
        g.S(gx, gy + 1, gz, 'black_wool'); g.S(gx + 2, gy + 1, gz, 'black_wool')
    # 거미줄 샹들리에
    for x in (14, 23, 32):
        g.chandelier(x, H - 1, 35, drop=3, soul=True, core='crying_obsidian', ring='dark_oak_fence')
        g.S(x - 2, H - 4, 35, 'cobweb'); g.S(x + 2, H - 4, 35, 'cobweb')
    # 거울 (뒷벽)
    for x in (9, 37):
        g.F(x, 3, Z2 - 1, x + 1, 7, Z2 - 1, 'tinted_glass'); g.F(x - 1, 2, Z2 - 1, x + 2, 2, Z2 - 1, 'gold_block')
    # 왕좌
    g.F(18, 1, 42, 28, 1, 43, 'purple_wool')
    g.S(23, 2, 43, 'purpur_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
    g.F(22, 2, 43, 22, 6, 43, 'purpur_pillar', axis='y'); g.F(24, 2, 43, 24, 6, 43, 'purpur_pillar', axis='y')
    g.F(23, 3, 43, 23, 7, 43, 'purple_wool'); g.S(23, 8, 43, 'gold_block')
    g.candle(22, 7, 43, 'purple', 3); g.candle(24, 7, 43, 'purple', 3)
    for x in (19, 27): g.S(x, 2, 43, 'gold_block'); g.candle(x, 3, 43, 'purple', 4)
    g.sign(21, 2, 41, 'north', ['§l관장 아세로라', '고스트 타입', 'Lv.65', '같이 놀자~♪'], wood='dark_oak', standing=True, glow=True, color='purple')
    for x in (14, 32): g.banner(x, 9, Z2 - 1, 'north', 'purple', [('skull', 'black'), ('border', 'magenta')])
    return g


# ═══════════════════ 8. 성호 — 강철 박물관 ═══════════════════
def seongho(L):
    g = Gym(47, 30, 47, seed=8080); r = g.r
    g.cut = 9
    W, D = g.W, g.D
    # 광장: 화강암 판석 격자
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, 'polished_andesite' if (x % 5 == 0 or z % 5 == 0) else 'smooth_stone')
    X1, X2, Z1, Z2, H = 4, 42, 15, 45, 16
    # 반사 연못 (양쪽) + 정동석 조각 / 메타그로스 조각
    for px0, px1 in ((2, 16), (30, 44)):
        for x in range(px0, px1 + 1):
            for z in range(2, 12):
                if x in (px0, px1) or z in (2, 11): g.S(x, 1, z, 'polished_deepslate')
                else: g.S(x, 0, z, 'black_concrete'); g.S(x, 1, z, 'water', level=0)
    # 정동석
    gx, gy, gz = 9, 4, 6.5
    g.ell(gx, gy, gz, 2.8, 2.8, 2.8, 'smooth_basalt')
    g.ell(gx, gy, gz, 2.1, 2.1, 2.1, 'calcite')
    g.ell(gx, gy, gz, 1.6, 1.6, 1.6, 'amethyst_block')
    g.ell(gx, gy, gz, 1.0, 1.0, 1.0, 'air')
    for x in range(5, 14):                                  # 앞면을 잘라 속이 보이게
        for y in range(1, 8):
            for z in range(3, 6):
                if z <= 4 or (z == 5 and abs(x - gx) <= 1 and abs(y - gy) <= 1): g.S(x, y, z, 'air') if g.G(x, y, z) in ('smooth_basalt', 'calcite', 'amethyst_block') else None
    g.S(9, 2, 6, 'quartz_pillar', axis='y') if g.air(9, 2, 6) else None
    for x, z, f in ((9, 6, 'up'),):
        pass
    for p in ((8, 4, 6), (10, 4, 6), (9, 5, 7)):
        if g.air(*p): g.S(*p, 'amethyst_cluster', facing='up', waterlogged=False)
    g.F(8, 1, 6, 10, 1, 7, 'polished_deepslate')
    # 강철 조각 (원반 몸통 + X자 다리)
    sx, sy, sz = 37, 6, 7
    g.ell(sx, sy, sz, 2.6, 1.4, 2.6, 'iron_block')
    g.S(sx, sy, sz - 2, 'blue_concrete') if False else None
    for dx in (-1, 0, 1):
        g.S(sx + dx, sy + 1, sz - 3, 'light_gray_concrete') if False else None
    g.F(sx - 1, sy, sz - 3, sx + 1, sy, sz - 3, 'iron_block'); g.S(sx, sy + 1, sz - 3, 'iron_block')
    g.S(sx - 1, sy + 1, sz - 3, 'red_concrete'); g.S(sx + 1, sy + 1, sz - 3, 'red_concrete')
    g.F(sx - 1, sy + 2, sz - 2, sx + 1, sy + 2, sz - 2, 'iron_block')
    for dx, dz in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        for k in range(1, 5):
            y = sy - k
            if y < 1: break
            g.S(sx + dx * (1 + k), y, sz + dz * (1 + k) if 2 <= sz + dz * (1 + k) <= 11 else sz + dz * k, 'iron_block')
    for dx, dz in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        g.S(sx + dx * 5, 1, sz + dz * 4, 'polished_deepslate')
    # ── 본관 ──
    def facade(x, y, z, front):
        pil = ((x - X1) % 4 == 0) if z in (Z1, Z2) else ((z - Z1) % 4 == 0)
        if y <= 2: return ('polished_deepslate', {})
        if y >= H - 1: return ('iron_block', {})
        if pil: return ('iron_block', {})
        if y in (8, 9): return ('waxed_cut_copper', {})
        return ('cyan_stained_glass', {}) if front else ('gray_stained_glass', {})
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2):
                for y in range(1, H + 1):
                    n, p = facade(x, y, z, z == Z1); g.S(x, y, z, n, **p)
    # 처마 (얇은 강철판 돌출)
    for x in range(X1 - 1, X2 + 2):
        for z in (Z1 - 1, Z2 + 1): g.S(x, H, z, 'smooth_stone_slab', type='top', waterlogged=False)
    for z in range(Z1 - 1, Z2 + 2):
        for x in (X1 - 1, X2 + 1): g.S(x, H, z, 'smooth_stone_slab', type='top', waterlogged=False)
    # 톱니 지붕 (북쪽 채광창) y H+1..H+3
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1): g.S(x, H + 1, z, 'smooth_stone')
    for z0 in range(Z1 + 2, Z2 - 3, 6):
        for x in range(X1 + 1, X2):
            g.S(x, H + 2, z0, 'glass'); g.S(x, H + 3, z0, 'glass')
            g.S(x, H + 2, z0 + 1, 'iron_block'); g.S(x, H + 3, z0 + 1, 'iron_block')
            g.stair(x, H + 2, z0 + 2, 'smooth_quartz', 'north'); g.stair(x, H + 4, z0 + 1, 'smooth_quartz', 'north') if False else g.slab(x, H + 4, z0 + 1, 'smooth_quartz', 'bottom')
            g.slab(x, H + 4, z0, 'smooth_quartz') if False else None
        for x in range(X1 + 1, X2): g.S(x, H + 1, z0, 'glass')
    # 정면 강철 아치 캐노피 (입구)
    def rib(x, y, z):
        return ('iron_block', {}) if (z % 3 == 2 or x in (16, 30)) else ('glass', {})
    hfun = g.barrel(16, 30, 5, 12, 5, 4, rib)
    for x in (16, 30):
        for z in range(5, 13, 3): g.F(x, 1, z, x, 5, z, 'iron_block')
    for z in range(5, Z1): g.S(16, 0, z, 'polished_deepslate'); g.S(30, 0, z, 'polished_deepslate')
    for x in range(17, 30):
        for z in range(5, Z1): g.S(x, 0, z, 'polished_diorite' if (x + z) % 2 else 'smooth_quartz')
    # 입구 회전문 + 강철 간판
    g.F(20, 1, Z1, 26, 6, Z1, 'air')
    g.F(20, 1, Z1, 20, 6, Z1, 'iron_block'); g.F(26, 1, Z1, 26, 6, Z1, 'iron_block')
    g.F(21, 1, Z1, 25, 1, Z1, 'air')
    for x in (22, 24): g.F(x, 1, Z1, x, 5, Z1, 'glass_pane')
    g.F(21, 6, Z1, 25, 6, Z1, 'iron_block')
    tw = g.text_width('STEEL')
    for x in range(X1 + 1, X2):
        for y in (H - 5, H - 4, H - 3, H - 2, H - 1):
            pass
    g.F(10, 10, Z1, 36, 14, Z1, 'polished_deepslate')
    g.text('STEEL', 23 + tw // 2, 14, Z1 - 1, 'iron_block')
    g.F(9, 9, Z1 - 1, 37, 9, Z1 - 1, 'iron_block'); g.F(9, 15, Z1 - 1, 37, 15, Z1 - 1, 'iron_block')
    g.info_sign(19, 3, Z1 - 1, 'north', L, wood='dark_oak')
    g.hsign(23, 5, Z1, 'north', ['§l포켓몬 체육관', '관장 성호', '강철 타입', '강철 박물관'], wood='dark_oak')
    for x in (18, 28): g.lantern(x, 5, 9, hang=True) if False else None
    # 진입로 볼라드
    for x in (14, 32):
        for z in range(1, 13, 3): g.S(x, 1, z, 'iron_block'); g.S(x, 2, z, 'end_rod', facing='up')

    # ── 내부: 바닥 y3 플랫폼, 가운데 가라앉은 경기장 ──
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2):
            g.F(x, 1, z, x, 2, z, 'polished_deepslate')
            g.S(x, 3, z, 'polished_diorite' if (x + z) % 2 else 'smooth_quartz')
    for x in range(21, 26):                             # 입구에서 플랫폼으로 오르는 계단
        g.F(x, 1, Z1 + 1, x, 3, Z1 + 3, 'air')
        g.stair(x, 1, Z1 + 1, 'polished_deepslate', 'south'); g.stair(x, 2, Z1 + 2, 'polished_deepslate', 'south'); g.stair(x, 3, Z1 + 3, 'quartz', 'south')
        for zz in (Z1 + 2, Z1 + 3): g.S(x, 1, zz, 'polished_deepslate')
        g.S(x, 2, Z1 + 3, 'polished_deepslate')
    AX1, AX2, AZ1, AZ2 = 12, 34, 22, 42
    g.F(AX1, 1, AZ1, AX2, 3, AZ2, 'air')
    g.field(AX1 + 2, AZ1 + 2, AX2 - 2, AZ2 - 2, 0, lambda x, y, z: ('iron_block', {}) if (x + z) % 2 else ('polished_andesite', {}), line='black_concrete')
    for x in range(AX1, AX2 + 1):
        for z in range(AZ1, AZ2 + 1):
            if x in (AX1, AX1 + 1, AX2 - 1, AX2) or z in (AZ1, AZ1 + 1, AZ2 - 1, AZ2): g.S(x, 0, z, 'polished_deepslate')
    for x in range(AX1, AX2 + 1):
        for z in (AZ1, AZ2): g.F(x, 1, z, x, 2, z, 'polished_deepslate'); g.S(x, 3, z, 'polished_deepslate_slab', type='bottom', waterlogged=False)
    for z in range(AZ1, AZ2 + 1):
        for x in (AX1, AX2): g.F(x, 1, z, x, 2, z, 'polished_deepslate'); g.S(x, 3, z, 'polished_deepslate_slab', type='bottom', waterlogged=False)
    for x in range(21, 26):
        g.F(x, 1, AZ1, x, 3, AZ1 + 1, 'air')
        g.stair(x, 1, AZ1 + 1, 'polished_deepslate', 'north'); g.stair(x, 2, AZ1, 'polished_deepslate', 'north')
        g.S(x, 1, AZ1, 'polished_deepslate')
    # 경기장 둘레 유리 난간
    for x in range(AX1, AX2 + 1):
        for z in (AZ1 - 1, AZ2 + 1):
            if not (21 <= x <= 25 and z == AZ1 - 1): g.S(x, 4, z, 'glass_pane')
    for z in range(AZ1 - 1, AZ2 + 2):
        for x in (AX1 - 1, AX2 + 1): g.S(x, 4, z, 'glass_pane')
    # 관장 자리 (뒤 플랫폼)
    g.F(19, 4, 43, 27, 4, 44, 'iron_block'); g.stair(23, 5, 44, 'polished_deepslate', 'south')
    g.S(22, 5, 44, 'iron_block'); g.S(24, 5, 44, 'iron_block')
    g.sign(21, 5, 43, 'north', ['§l관장 성호', '강철 타입', 'Lv.70', '돌은 거짓말 안 해'], wood='dark_oak', standing=True)
    # 희귀한 돌 진열장
    gems = ['diamond_block', 'emerald_block', 'lapis_block', 'amethyst_block', 'gold_block', 'redstone_block', 'raw_iron_block',
            'raw_copper_block', 'copper_block', 'quartz_block', 'prismarine', 'budding_amethyst', 'netherite_block', 'ancient_debris']
    k = 0
    for x in (7, 39):
        for z in range(20, 44, 4):
            g.S(x, 4, z, 'quartz_pillar', axis='y'); g.S(x, 5, z, gems[k % len(gems)]); g.S(x, 6, z, 'glass'); k += 1
            for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)): g.S(x + dx, 5, z + dz, 'glass_pane')
            g.S(x, 7, z, 'end_rod', facing='up') if False else None
    g.sign(8, 4, 19, 'north', ['', '희귀한 돌 전시', '만지지 마세요', ''], wood='dark_oak') if False else None
    g.sign(10, 4, Z1 + 1, 'south', ['', '희귀한 돌 전시', '만지지 마세요', ''], wood='dark_oak')
    # 메자닌 (y10) + 유리 난간 + 관장실
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2):
            if x <= X1 + 5 or x >= X2 - 5 or z >= Z2 - 3:
                g.S(x, 10, z, 'smooth_quartz_slab', type='top', waterlogged=False)
    for x in range(X1 + 6, X2 - 5): g.S(x, 11, Z2 - 4, 'glass_pane')
    for z in range(Z1 + 1, Z2 - 3): g.S(X1 + 6, 11, z, 'glass_pane'); g.S(X2 - 6, 11, z, 'glass_pane')
    for i in range(6):
        g.stair(X1 + 2, 4 + i, Z1 + 11 - i, 'quartz', 'north')
        for y in range(4, 4 + i): g.S(X1 + 2, y, Z1 + 11 - i, 'smooth_quartz')
    g.F(X1 + 1, 10, Z1 + 5, X1 + 3, 10, Z1 + 11, 'air')
    # 관장실 (메자닌 뒤)
    g.F(16, 11, Z2 - 2, 30, 11, Z2 - 2, 'dark_oak_slab', type='top', waterlogged=False) if False else None
    g.F(20, 11, Z2 - 2, 26, 11, Z2 - 2, 'dark_oak_slab', type='top', waterlogged=False)
    g.stair(23, 11, Z2 - 3, 'dark_oak', 'north') if False else g.stair(23, 11, Z2 - 3, 'dark_oak', 'south')
    g.bookshelf_wall(13, 11, Z2 - 1, 19, 13, Z2 - 1); g.bookshelf_wall(27, 11, Z2 - 1, 33, 13, Z2 - 1)
    for x in (21, 25): g.pot(x, 12, Z2 - 2, 'bamboo')
    g.frame(23, 12, Z2 - 2, 'north', 'compass') if False else None
    # 천장 조명
    for x in range(10, 38, 6):
        for z in range(21, 43, 6): g.chain(x, H - 2, z, H); g.S(x, H - 3, z, 'sea_lantern')
    return g


# ═══════════════════ 13. 목호 — 용의 성 ═══════════════════
def dragon_head(g, cx, zf, yb, wall_z):
    """정문 위 용머리. cx: 가운데 x, zf: 주둥이 끝 z, yb: 아래턱 바닥 y, wall_z: 붙는 벽 z."""
    S = g.S
    B, B2, D2, R = 'polished_blackstone', 'blackstone', 'black_concrete', 'red_nether_bricks'
    scale = lambda x, y, z: B if (x + y + z) % 3 else B2
    # 목 (벽에 붙음, 붉은 비늘 테두리)
    for z in range(wall_z - 2, wall_z + 1):
        for x in range(cx - 4, cx + 5):
            for y in range(yb + 1, yb + 11):
                d = ((x - cx) / 4.4) ** 2 + ((y - (yb + 6)) / 5.0) ** 2
                if d <= 1: S(x, y, z, R if d > 0.75 and z == wall_z - 2 else scale(x, y, z))
    # 머리통
    for z in range(wall_z - 4, wall_z - 2):
        for x in range(cx - 3, cx + 4):
            for y in range(yb + 3, yb + 10):
                if ((x - cx) / 3.5) ** 2 + ((y - (yb + 6.5)) / 3.5) ** 2 <= 1: S(x, y, z, scale(x, y, z))
    # 위 주둥이 (zf..wall-5), 끝으로 갈수록 좁고 낮아짐
    for z in range(zf, wall_z - 4):
        t = z - zf
        w = 1 if t == 0 else 2
        top = yb + (6 if t < 2 else 7)
        for x in range(cx - w, cx + w + 1):
            for y in range(yb + 4, top + 1): S(x, y, z, scale(x, y, z))
        S(cx, top + 1, z, 'blackstone_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
    S(cx - 1, yb + 6, zf, D2); S(cx + 1, yb + 6, zf, D2)               # 콧구멍
    S(cx, yb + 4, zf, B)
    # 아래턱 (벌린 입) zf+1..wall-4
    for z in range(zf + 1, wall_z - 3):
        w = 1 if z == zf + 1 else 2
        for x in range(cx - w, cx + w + 1):
            S(x, yb, z, R if z > zf + 1 else B)
            S(x, yb + 1, z, B if abs(x - cx) == w else 'red_nether_bricks')
    for z in range(zf + 1, wall_z - 3):
        for x in range(cx - 1, cx + 2):
            S(x, yb + 2, z, 'air'); S(x, yb + 3, z, 'air')
    for x in range(cx - 1, cx + 2):                                  # 목구멍
        S(x, yb + 2, wall_z - 3, 'magma_block'); S(x, yb + 3, wall_z - 3, 'magma_block')
    # 이빨 (엔드 막대)
    for x, z in ((cx - 1, zf + 1), (cx + 1, zf + 1), (cx - 2, zf + 3), (cx + 2, zf + 3)):
        S(x, yb + 3, z, 'end_rod', facing='down')
    for x, z in ((cx - 2, zf + 2), (cx + 2, zf + 2)):
        S(x, yb + 2, z, 'end_rod', facing='up')
    # 눈 + 눈썹뼈
    for x in (cx - 2, cx + 2):
        S(x, yb + 8, wall_z - 5, 'shroomlight')
        S(x, yb + 9, wall_z - 5, 'blackstone_stairs', facing='south', half='top', shape='straight', waterlogged=False)
    for x in (cx - 3, cx + 3): S(x, yb + 8, wall_z - 4, 'shroomlight')
    # 볏 (붉은 가시)
    for z in range(wall_z - 4, wall_z + 1):
        y = yb + 10 + (1 if z >= wall_z - 2 else 0)
        S(cx, y, z, 'red_nether_brick_wall' if z % 2 else R)
    # 뿔 (뼈, 뒤로 휘어짐)
    for side in (-1, 1):
        for dx, dy, dz in ((3, 9, -3), (3, 10, -2), (4, 11, -1), (4, 12, 0), (5, 13, 1), (5, 14, 2)):
            S(cx + side * dx, yb + dy, wall_z + dz, 'bone_block', axis='y')
        S(cx + side * 5, yb + 15, wall_z + 2, 'pointed_dripstone', thickness='tip', vertical_direction='up', waterlogged=False)
    # 옆 지느러미
    for side in (-1, 1):
        for dx, dy in ((5, 7), (6, 6), (6, 5), (5, 4)):
            S(cx + side * dx, yb + dy, wall_z - 2, R)
    # 입 속 불
    S(cx, yb + 1, zf + 3, 'campfire', facing='north', lit=True, signal_fire=False, waterlogged=False)


def mokho(L):
    g = Gym(47, 44, 47, seed=1313); r = g.r
    g.cut = 9
    g.seal_mat = 'cobbled_deepslate'
    W, D = g.W, g.D
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, 'grass_block', snowy=False)
    CB = ['deepslate_bricks', 'deepslate_bricks', 'cracked_deepslate_bricks', 'polished_deepslate', 'deepslate_tiles']
    X1, X2, Z1, Z2, H = 4, 42, 7, 44, 14
    # 해자 (성 둘레) + 바깥 테두리
    for x in range(0, 47):
        for z in range(1, 47):
            if x in (0, 46) or z in (1, 46):
                if not (20 <= x <= 26 and z == 1): g.S(x, 1, z, 'cobbled_deepslate')
                continue
            ring = not (3 <= x <= 43 and 4 <= z <= 45)
            if ring and not (20 <= x <= 26 and z <= 3):
                g.S(x, 0, z, 'mud'); g.S(x, 1, z, 'water', level=0)
    # 성벽
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2):
                for y in range(1, H + 1): g.S(x, y, z, r.choice(CB))
                if (x + z) % 2 == 0: g.S(x, H + 1, z, 'deepslate_bricks')
    for x in range(X1 - 1, X2 + 2):
        for z in range(Z1 - 1, Z2 + 2):
            if g.G(x, 1, z) == 'grass_block' or (g.G(x, 0, z) == 'grass_block' and g.air(x, 1, z) and (x in (X1 - 1, X2 + 1) or z in (Z1 - 1, Z2 + 1))):
                g.S(x, 0, z, 'cobbled_deepslate')
    # 모서리 탑 (원뿔 지붕)
    for tx, tz in ((X1, Z1), (X2, Z1), (X1, Z2), (X2, Z2)):
        g.cyl(tx, tz, 3.5, 1, H + 6, lambda x, y, z: (r.choice(CB), {}))
        g.cyl(tx, tz, 2.3, 1, H + 5, 'air')
        g.cyl(tx, tz, 2.3, H + 6, H + 6, 'deepslate_bricks')
        g.cone(tx, tz, H + 7, 4.3, H + 14, 0.3, 'red_nether_bricks')
        g.S(tx, H + 15, tz, 'lightning_rod', facing='up', powered=False, waterlogged=False)
        for y in (5, 10, 15):
            for dx, dz in ((3, 0), (-3, 0), (0, 3), (0, -3)):
                if not g.air(tx + dx, y, tz + dz) and (tx + dx < X1 or tx + dx > X2 or tz + dz < Z1 or tz + dz > Z2):
                    g.S(tx + dx, y, tz + dz, 'red_stained_glass_pane')
    # 탑 안쪽 원래 성벽이 지나던 자리 문
    for tx, tz in ((X1, Z1), (X2, Z1)):
        g.F(tx, 1, tz, tx, 2, tz, 'air')
    # 정문 아치 + 내리닫이 쇠창살 + 도개교
    g.F(20, 1, Z1, 26, 9, Z1, 'air')
    for x in range(20, 27):
        for y in range(1, 10):
            if ((x - 23) / 3.6) ** 2 + ((y - 1) / 7.6) ** 2 > 1: g.S(x, y, Z1, r.choice(CB))
    for x in range(19, 28):
        for y in range(1, 11):
            d = ((x - 23) / 4.4) ** 2 + ((y - 1) / 8.6) ** 2
            if 1 < d <= 1.45 and not g.air(x, y, Z1): g.S(x, y, Z1, 'polished_blackstone_bricks')
    g.F(21, 6, Z1 + 1, 25, 8, Z1 + 1, 'iron_bars')
    for z in range(1, Z1):
        for x in range(21, 26): g.S(x, 1, z, 'dark_oak_planks') if z >= 2 else g.S(x, 0, z, 'cobbled_deepslate')
        g.S(20, 2, z, 'dark_oak_fence') if z >= 2 else None; g.S(26, 2, z, 'dark_oak_fence') if z >= 2 else None
    for z in range(1, Z1):
        g.S(20, 1, z, 'cobbled_deepslate'); g.S(26, 1, z, 'cobbled_deepslate')
    g.chain(20, 3, Z1 - 1, 9) if False else None
    for x in (20, 26): g.S(x, 3, 2, 'lantern', hanging=False, waterlogged=False)
    for x in range(21, 26): g.S(x, 0, 0, 'cobbled_deepslate')
    for x in (18, 28): g.banner(x, 11, Z1 - 1, 'north', 'red', [('flower', 'black'), ('stripe_bottom', 'yellow'), ('border', 'black')])
    for x in (13, 33): g.banner(x, 11, Z1 - 1, 'north', 'black', [('rhombus', 'red'), ('border', 'yellow')])
    g.info_sign(19, 3, Z1 - 1, 'north', L, wood='dark_oak')
    # 용머리 (정문 위)
    dragon_head(g, 23, 0, 11, Z1)
    g.hsign(23, 10, 2, 'north', ['§l포켓몬 체육관', '관장 목호', '드래곤 타입', '용의 성'], wood='dark_oak')
    # 성벽 위 화톳불
    for x in range(X1 + 5, X2 - 4, 6):
        if 17 <= x <= 29: continue
        y = H + 2 if (x + Z1) % 2 == 0 else H + 1
        g.campfire(x, y, Z1)
    # 안뜰 / 홀
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2): g.S(x, 0, z, 'polished_deepslate' if (x + z) % 2 else 'deepslate_tiles')
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2): g.S(x, H, z, 'dark_oak_planks')
    for x in range(X1 + 1, X2, 4):
        for z in range(Z1 + 1, Z2): g.S(x, H - 1, z, 'dark_oak_log', axis='z')
    for z in range(Z1 + 1, 18):
        for x in range(21, 26): g.S(x, 0, z, 'red_wool' if 22 <= x <= 24 else 'gold_block')
    g.field(12, 18, 34, 36, 0, lambda x, y, z: (r.choice(['polished_blackstone', 'blackstone', 'polished_blackstone_bricks']), {}), line='gold_block')
    # 관중석
    g.stands('z', 18, 36, 11, -1, 3, 'deepslate_brick', 'deepslate_bricks', aisle_every=6, aisle_seat='polished_deepslate')
    g.stands('z', 18, 36, 35, 1, 3, 'deepslate_brick', 'deepslate_bricks', aisle_every=6, aisle_seat='polished_deepslate')
    # 화로 기둥 (필드 네 모서리 바깥)
    for x, z in ((13, 17), (33, 17), (13, 37), (33, 37)):
        g.F(x, 1, z, x, 4, z, 'polished_blackstone_bricks'); g.S(x, 5, z, 'gilded_blackstone'); g.campfire(x, 6, z)
    # 벽의 깃발
    for z in range(20, 36, 5):
        g.banner(X1 + 1, 9, z, 'east', 'red', [('flower', 'black'), ('border', 'yellow')])
        g.banner(X2 - 1, 9, z, 'west', 'red', [('flower', 'black'), ('border', 'yellow')])
    # 왕좌 (용의 둥지)
    g.F(16, 1, 38, 30, 2, Z2 - 1, 'polished_blackstone_bricks')
    for x in range(18, 29): g.stair(x, 1, 37, 'polished_blackstone_brick', 'south'); g.stair(x, 2, 38, 'polished_blackstone_brick', 'south')
    g.F(20, 3, 42, 26, 3, 43, 'gold_block')
    g.F(22, 3, 43, 24, 7, 43, 'red_nether_bricks'); g.S(23, 8, 43, 'dragon_head', rotation=0, powered=False)
    g.stair(23, 4, 42, 'red_nether_brick', 'south')
    g.S(22, 4, 42, 'red_nether_brick_slab', type='bottom', waterlogged=False); g.S(24, 4, 42, 'red_nether_brick_slab', type='bottom', waterlogged=False)
    for x in (20, 26): g.S(x, 4, 42, 'gold_block'); g.campfire(x, 5, 42)
    g.sign(21, 3, 40, 'north', ['§l관장 목호', '드래곤 타입', 'Lv.95', '용의 힘을 받아라'], wood='dark_oak', standing=True)
    g.sign(25, 3, 40, 'north', ['', '리그로 가는', '마지막 시련', ''], wood='dark_oak', standing=True)
    for x in (14, 23, 32):
        for z in (22, 32): g.chandelier(x, H - 1, z, drop=3, core='shroomlight', ring='polished_blackstone')
    # 용의 굴 (왼쪽 앞 방)
    g.walls(X1, Z1, 16, 16, 1, H - 1, 'deepslate_bricks')
    g.clear(16, 1, 12, 16, 2, 13)
    g.F(6, 0, 9, 14, 0, 15, 'prismarine_bricks')
    g.walls(7, 10, 13, 14, 1, 1, 'dark_prismarine'); g.F(8, 1, 11, 12, 1, 13, 'water', level=0)
    g.F(8, 0, 11, 12, 0, 13, 'dark_prismarine')
    g.S(10, 2, 12, 'dark_prismarine'); g.S(10, 3, 12, 'sea_lantern'); g.S(10, 4, 12, 'dragon_head', rotation=8, powered=False)
    g.sign(15, 3, 11, 'west', ['', '용의 굴', '용의 연못', ''], wood='dark_oak')
    # 무기고 (오른쪽 앞 방)
    g.walls(30, Z1, X2, 16, 1, H - 1, 'deepslate_bricks')
    g.clear(30, 1, 12, 30, 2, 13)
    for z in range(10, 16, 2): g.S(39, 1, z, 'anvil', facing='west')
    for z in range(10, 16, 2): g.frame(X2 - 1, 3, z, 'west', ['iron_sword', 'diamond_sword', 'shield'][(z // 2) % 3])
    g.S(33, 1, 10, 'smithing_table'); g.S(34, 1, 10, 'blast_furnace', facing='south', lit=True)
    # 천수각 (중앙 뒤 탑)
    kx1, kx2, kz1, kz2 = 16, 30, 30, 43
    for x in range(kx1, kx2 + 1):
        for z in range(kz1, kz2 + 1):
            if x in (kx1, kx2) or z in (kz1, kz2):
                for y in range(H + 1, H + 13): g.S(x, y, z, r.choice(CB))
            g.S(x, H + 13, z, 'deepslate_bricks')
    for x in range(kx1 + 2, kx2 - 1, 3): g.F(x, H + 4, kz1, x, H + 7, kz1, 'red_stained_glass')
    for z in range(kz1 + 2, kz2 - 1, 3):
        g.F(kx1, H + 4, z, kx1, H + 7, z, 'red_stained_glass'); g.F(kx2, H + 4, z, kx2, H + 7, z, 'red_stained_glass')
    top = g.hip_roof(kx1 - 1, kz1 - 1, kx2 + 1, kz2 + 1, H + 14, 'red_nether_brick', 'red_nether_bricks')
    ty = g.top_y(23, 36); g.S(23, ty + 1, 36, 'gold_block'); g.S(23, ty + 2, 36, 'lightning_rod', facing='up', powered=False, waterlogged=False)
    for x in (kx1 + 1, kx2 - 1):
        g.banner(x, H + 11, kz1 - 1, 'north', 'red', [('flower', 'black'), ('border', 'yellow')])
    return g


# ═══════════════════ 11. 카르네 — 동화 속 요정 왕궁 ═══════════════════
def karne(L):
    g = Gym(47, 40, 47, seed=1111); r = g.r
    g.cut = 7
    W, D = g.W, g.D
    WALL, TRIM, BASE, GOLD, GLASS = 'smooth_quartz', 'quartz_bricks', 'polished_diorite', 'gold_block', 'light_blue_stained_glass'
    F0 = 2                                                  # 궁전 바닥 높이 (걷는 높이 y3)
    X1, X2, Z1, Z2, H = 7, 39, 17, 44, 15
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, 'grass_block', snowy=False)

    # ── 정원 (z 0..14) ──
    # 흰 울타리 + 기둥 랜턴
    for x in range(W):
        for z in range(0, 16):
            if (x in (0, W - 1) or z == 0) and not (z == 0 and 19 <= x <= 27):
                if (x + z) % 5 == 0:
                    g.F(x, 1, z, x, 2, z, 'quartz_pillar', axis='y'); g.S(x, 3, z, GOLD); g.lantern(x, 4, z)
                else:
                    g.S(x, 1, z, 'birch_fence')
    # 정문
    for x in (19, 27):
        g.F(x, 1, 0, x, 6, 0, 'quartz_pillar', axis='y'); g.S(x, 7, 0, 'chiseled_quartz_block'); g.S(x, 8, 0, GOLD)
        g.S(x, 9, 0, 'end_rod', facing='up')
    for x in range(20, 27):
        y = 7 if x in (20, 26) else (8 if x in (21, 25) else 9 if x != 23 else 9)
        g.S(x, y, 0, TRIM)
        if x == 23: g.S(x, 10, 0, GOLD)
    g.hsign(23, 8, 0, 'north', ['§l포켓몬 체육관', '관장 카르네', '페어리 타입', '요정의 왕궁'], wood='birch')
    g.sign(18, 1, 1, 'north', [f"§l{L['no']}번째 체육관", f"관장 {L['name']}", f"{L['type']}타입 Lv.{L['lv']}", f"TM {L['tm']}"], wood='birch', standing=True)
    # 중앙 길 + 분수 둘레 길
    for z in range(0, 13):
        for x in range(21, 26): g.S(x, 0, z, 'calcite')
        g.S(20, 0, z, BASE); g.S(26, 0, z, BASE)
    fx, fz = 23, 6
    for x in range(fx - 6, fx + 7):
        for z in range(fz - 6, fz + 7):
            d = math.hypot(x - fx, z - fz)
            if d <= 5.6: g.S(x, 0, z, 'calcite' if d > 4.4 else 'quartz_bricks')
            elif d <= 6.3: g.S(x, 0, z, BASE)
    # 3단 분수
    g.cyl(fx, fz, 4.0, 1, 1, TRIM, hollow=True, thick=1.0)
    g.cyl(fx, fz, 3.1, 1, 1, 'water')
    g.F(fx, 1, fz, fx, 3, fz, 'quartz_pillar', axis='y')
    g.cyl(fx, fz, 2.0, 4, 4, TRIM, hollow=True, thick=0.9); g.cyl(fx, fz, 1.2, 4, 4, 'water'); g.S(fx, 4, fz, 'quartz_pillar', axis='y')
    g.S(fx, 5, fz, 'quartz_pillar', axis='y'); g.S(fx, 6, fz, GOLD); g.S(fx, 7, fz, 'end_rod', facing='up')
    for (x, y, z), (n, p) in list(g.g.items()):
        if n == 'water': g.g[(x, y, z)] = ('water', {'level': '0'})
    g.cyl(fx, fz, 3.1, 0, 0, 'light_blue_concrete')
    # 화단 (생울타리 + 꽃)
    FL = ['white_tulip', 'allium', 'cornflower', 'lily_of_the_valley', 'azure_bluet', 'oxeye_daisy', 'white_tulip', 'cornflower', 'pink_tulip']
    for x0, x1 in ((3, 15), (31, 43)):
        for x in range(x0, x1 + 1):
            for z in range(2, 13):
                edge = x in (x0, x1) or z in (2, 12)
                if edge and not (z == 7 and x in (x0, x1)):
                    g.S(x, 1, z, 'azalea_leaves', **LEAF)
                elif not edge:
                    g.S(x, 0, z, 'grass_block', snowy=False)
                    if (x + z) % 2 == 0: g.S(x, 1, z, FL[(x * 3 + z) % len(FL)])
        cx = (x0 + x1) // 2
        for z in (4, 10):
            g.S(cx, 1, z, 'birch_fence'); g.ell(cx, 3, z, 1.2, 1.2, 1.2, lambda a, b, c: ('flowering_azalea_leaves', LEAF), mode='air_only')
        g.S(cx, 1, 7, 'quartz_pillar', axis='y'); g.S(cx, 2, 7, 'quartz_pillar', axis='y'); g.lantern(cx, 3, 7)
    for (x, y, z), (n, p) in list(g.g.items()):
        if n == 'grass_block' and not p: g.g[(x, y, z)] = (n, {'snowy': 'false'})
    for x, z in ((2, 14), (44, 14), (17, 13), (29, 13)):
        g.cherry(x, 1, z, 4)
    for z in range(2, 13, 4):
        for x in (19, 27): g.S(x, 1, z, 'quartz_pillar', axis='y'); g.lantern(x, 2, z)

    # ── 궁전 본체 ──
    g.F(X1 - 1, 1, Z1 - 1, X2 + 1, F0, Z2, BASE)               # 기단
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2):
                pil = ((x - X1) % 4 == 0) if z in (Z1, Z2) else ((z - Z1) % 4 == 0)
                for y in range(F0 + 1, H + 1):
                    n, p = (('quartz_pillar', {'axis': 'y'}) if pil else ((TRIM, {}) if y in (F0 + 1, H) else (WALL, {})))
                    g.S(x, y, z, n, **p)
                if not pil:
                    for y in range(5, 11): g.S(x, y, z, GLASS)
                    g.S(x, 4, z, GOLD); g.S(x, 11, z, 'quartz_stairs', facing='south' if z == Z1 else 'north' if z == Z2 else 'east' if x == X1 else 'west', half='top', shape='straight', waterlogged=False)
                    for y in (12, 13): g.S(x, y, z, 'light_blue_stained_glass' if (x + z) % 2 else WALL) if (x - X1) % 4 == 2 or (z - Z1) % 4 == 2 else None
    # 처마 + 난간
    for x in range(X1 - 1, X2 + 2):
        for z in range(Z1 - 1, Z2 + 2):
            if x in (X1 - 1, X2 + 1) or z in (Z1 - 1, Z2 + 1):
                g.S(x, H, z, 'quartz_slab', type='top', waterlogged=False)
                g.S(x, H + 1, z, 'quartz_pillar' if (x + z) % 2 == 0 else 'quartz_slab', **({'axis': 'y'} if (x + z) % 2 == 0 else {'type': 'bottom', 'waterlogged': False}))
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1): g.S(x, H + 1, z, WALL) if not (x in (X1 - 1, X2 + 1)) else None
    for x in range(X1 - 1, X2 + 2):
        for z in (Z1 - 1, Z2 + 1): g.S(x, H + 2, z, GOLD) if (x - X1) % 8 == 0 else None
    # 앞쪽 망사르드 지붕 (z17..25)
    g.hip_roof(X1, Z1, X2, 25, H + 2, 'prismarine_brick', 'prismarine_bricks')
    for x in range(X1 + 4, X2 - 3, 6):                       # 지붕창
        if 19 <= x <= 27: continue
        g.S(x, H + 3, Z1 + 1, GLASS); g.S(x, H + 4, Z1 + 1, 'quartz_slab', type='bottom', waterlogged=False)
    # 모서리 탑 4개 (요정 첨탑)
    for tx, tz in ((X1, Z1), (X2, Z1), (X1, Z2), (X2, Z2)):
        g.cyl(tx, tz, 3.4, 1, 24, lambda x, y, z: ((TRIM, {}) if y in (F0 + 1, 12, 24) else (WALL, {})))
        g.cyl(tx, tz, 2.3, F0 + 1, 23, 'air')
        g.cyl(tx, tz, 2.3, 12, 12, 'birch_planks')
        for a in range(0, 360, 90):
            x, z = round(tx + 3.4 * math.cos(math.radians(a + 45))), round(tz + 3.4 * math.sin(math.radians(a + 45)))
            for y in list(range(5, 10)) + list(range(15, 20)): g.S(x, y, z, GLASS)
        g.cyl(tx, tz, 4.3, 25, 25, 'quartz_slab', hollow=True, thick=1.0)
        g.cone(tx, tz, 25, 3.6, 35, 0.3, 'prismarine_bricks')
        g.S(tx, 36, tz, GOLD); g.S(tx, 37, tz, 'end_rod', facing='up')
        for a in range(0, 360, 60):
            x, z = round(tx + 3.2 * math.cos(math.radians(a))), round(tz + 3.2 * math.sin(math.radians(a)))
            if not g.air(x, 27, z): g.S(x, 27, z, GOLD)
    # 정면 포르티코 (z 11..16)
    g.F(16, 1, 11, 30, F0, 16, BASE)
    for x in range(16, 31): g.stair(x, 1, 10, 'quartz', 'south'); g.stair(x, 2, 11, 'quartz', 'south')
    for x in range(16, 31): g.S(x, 1, 11, BASE)
    for x in range(17, 30):
        for z in range(12, 17): g.S(x, F0, z, 'calcite' if (x + z) % 2 else 'smooth_quartz')
    for x in (17, 20, 26, 29):
        g.F(x, F0 + 1, 12, x, 11, 12, 'quartz_pillar', axis='y'); g.S(x, 12, 12, 'chiseled_quartz_block')
    g.F(16, 13, 11, 30, 13, 16, TRIM); g.F(16, 14, 11, 30, 14, 11, GOLD)
    top = g.gable_roof(15, 10, 31, 16, 15, 'prismarine_brick', 'prismarine_bricks', axis='z')
    for i in range(1, 9):                                      # 박공벽 (흰색) — 지붕 계단 바로 안쪽까지 채움
        for x in range(15 + i, 32 - i): g.S(x, 14 + i, 11, WALL)
    for x, y in ((23, 17), (22, 16), (24, 16), (23, 15), (23, 18)):
        g.S(x, y, 11, GOLD if (x, y) != (23, 17) else 'pink_concrete')    # 박공 꽃 문장
    for z in range(10, 13): g.S(23, F0 - 1, z, BASE)
    for z in range(10, 17):
        for x in range(21, 26):
            if g.G(x, F0 + 1, z) in ('air',) and z >= 12: g.S(x, F0 + 1, z, 'light_blue_carpet')
    # 정문 (금 테두리 아치)
    g.F(20, F0 + 1, Z1, 26, 10, Z1, 'air')
    for x in range(20, 27):
        for y in range(F0 + 1, 11):
            d = ((x - 23) / 3.4) ** 2 + ((y - F0) / 7.6) ** 2
            if d > 1: g.S(x, y, Z1, WALL)
            elif d > 0.72: g.S(x, y, Z1, GOLD)
    g.info_sign(19, 5, Z1 - 1, 'north', L, wood='birch')
    for x in (18, 28): g.banner(x, 10, Z1 - 1, 'north', 'white', [('flower', 'pink'), ('border', 'light_blue'), ('stripe_bottom', 'yellow')])
    for x in (18, 28): g.lantern(x, 12, 13, hang=True)

    # ── 내부 ──
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2):
            g.S(x, F0, z, 'calcite' if (x + z) % 2 else 'polished_diorite')
            g.S(x, H, z, WALL)
    # 현관 홀 (z18..25): 하늘색 카펫, 양쪽 계단, 회랑
    for z in range(Z1 + 1, 27):
        for x in range(21, 26): g.S(x, F0 + 1, z, 'light_blue_carpet' if 22 <= x <= 24 else 'yellow_carpet')
    for side in (-1, 1):
        sx = 14 if side < 0 else 31                          # 계단 x (2칸)
        gx1, gx2 = (X1 + 1, 15) if side < 0 else (31, X2 - 1)
        for z in (18, 19):
            for x in range(gx1, gx2 + 1): g.S(x, 8, z, TRIM)
        for x in range(X1 + 1, 14) if side < 0 else range(33, X2):
            for z in range(18, 26): g.S(x, 8, z, TRIM)
        for i in range(6):
            for dx in (0, 1):
                x = sx + dx
                g.stair(x, F0 + 1 + i, 25 - i, 'quartz', 'north')
                for y in range(F0 + 1, F0 + 1 + i): g.S(x, y, 25 - i, TRIM)
        for z in range(18, 26):
            xr = 14 if side < 0 else 32
            if g.air(xr, 9, z): g.S(xr, 9, z, 'glass_pane')
        for i in range(6):
            xo = sx - 1 if side < 0 else sx + 2
            g.S(xo, F0 + 2 + i, 25 - i, 'glass_pane') if g.air(xo, F0 + 2 + i, 25 - i) else None
    for x in (13, 33):
        for z in (21, 24): g.pot(x, 9, z, 'flowering_azalea_bush') if g.air(x, 9, z) else None
    for x in (11, 23, 35):
        g.chandelier(x, H - 1, 21, drop=3, core='sea_lantern', ring=GOLD)
    for x in (17, 29):
        g.S(x, F0 + 1, 20, 'quartz_pillar', axis='y'); g.pot(x, F0 + 2, 20, 'azure_bluet')
    # 탑 1층 방: 왼쪽 = 분장실(화장대, 거울), 오른쪽 = 왕실 서재
    g.S(5, F0 + 1, 17, 'birch_planks'); g.S(5, F0 + 2, 17, 'candle', candles=3, lit=True, waterlogged=False)
    g.S(5, F0 + 1, 16, 'quartz_stairs', facing='west', half='bottom', shape='straight', waterlogged=False) if False else None
    g.F(4, F0 + 2, 17, 4, F0 + 4, 18, 'light_blue_stained_glass') if False else None
    g.S(6, F0 + 1, 15, 'pink_bed', facing='north', part='head', occupied=False) if False else None
    g.S(8, F0 + 1, 15, 'white_carpet') if g.air(8, F0 + 1, 15) else None
    g.S(6, F0 + 1, 15, 'light_blue_carpet') if g.air(6, F0 + 1, 15) else None
    g.bookshelf_wall(41, F0 + 1, 16, 41, F0 + 3, 18)
    g.S(40, F0 + 1, 15, 'lectern', facing='south', has_book=False, powered=False) if g.air(40, F0 + 1, 15) else None
    # 알현실 입구 벽 (z26)
    for x in range(X1 + 1, X2): g.F(x, F0 + 1, 26, x, H - 1, 26, WALL)
    for x in range(X1 + 1, X2):
        for y in (F0 + 1, 8): g.S(x, y, 26, TRIM)
    for x in range(18, 29):
        for y in range(F0 + 1, 13):
            d = ((x - 23) / 4.6) ** 2 + ((y - F0) / 9.6) ** 2
            if d <= 0.78: g.S(x, y, 26, 'air')
            elif d <= 1: g.S(x, y, 26, GOLD)

    # ── 알현실 = 배틀 필드 (z27..43) + 유리 돔 ──
    for x in range(X1 + 1, X2):
        for z in range(27, Z2): g.S(x, F0, z, 'smooth_quartz' if (x + z) % 2 else 'calcite')
    g.field(14, 29, 32, 41, F0, lambda x, y, z: ('white_concrete' if (x // 2 + z // 2) % 2 else 'light_blue_concrete', {}), line=GOLD, boxes=False)
    g.pokeball('xz', 23, F0, 35, 2.6, 3.6, red='pink_concrete')
    # 열주 + 위층 회랑
    for z in range(28, 43, 3):
        for x in (11, 35):
            g.F(x, F0 + 1, z, x, H - 1, z, 'quartz_pillar', axis='y'); g.S(x, 8, z, 'chiseled_quartz_block')
    for z in range(27, Z2):
        for x in list(range(X1 + 1, 11)) + list(range(36, X2)): g.S(x, 8, z, TRIM)
        g.S(11, 9, z, 'glass_pane') if g.air(11, 9, z) else None
        g.S(35, 9, z, 'glass_pane') if g.air(35, 9, z) else None
    for z in range(29, 43, 3):
        g.stair(9, 9, z, 'quartz', 'west'); g.stair(37, 9, z, 'quartz', 'east')
    for i in range(5):                                       # 회랑으로 오르는 계단 (뒤쪽 모서리)
        for x in (X1 + 1, X2 - 1):
            g.stair(x, F0 + 1 + i, 37 + i, 'quartz', 'south')
            for y in range(F0 + 1, F0 + 1 + i): g.S(x, y, 37 + i, TRIM)
        g.S(X1 + 1, 8, 37 + i, 'air') if i < 5 else None; g.S(X2 - 1, 8, 37 + i, 'air')
    g.S(X1 + 1, 8, 42, TRIM); g.S(X2 - 1, 8, 42, TRIM)
    # 장미창 (뒷벽)
    rc_y, rc_x = 10, 23
    for x in range(rc_x - 5, rc_x + 6):
        for y in range(rc_y - 5, rc_y + 6):
            d = math.hypot(x - rc_x, y - rc_y)
            if d > 5.2 or y > H - 1 or y < F0 + 1: continue
            ang = math.degrees(math.atan2(y - rc_y, x - rc_x)) % 360
            if d > 4.4: n = GOLD
            elif d < 1.2: n = 'yellow_stained_glass'
            elif int(ang + 22.5) % 45 < 8: n = GOLD
            elif d < 2.8: n = 'pink_stained_glass'
            else: n = 'light_blue_stained_glass' if int(ang // 45) % 2 else 'white_stained_glass'
            g.S(x, y, Z2, n)
    # 왕좌 단상
    g.F(16, F0 + 1, 41, 30, F0 + 1, 43, TRIM)
    for x in range(17, 30): g.stair(x, F0 + 1, 40, 'quartz', 'south')
    g.F(19, F0 + 2, 42, 27, F0 + 2, 43, 'light_blue_carpet')
    g.S(23, F0 + 2, 43, 'quartz_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
    g.F(22, F0 + 2, 43, 22, F0 + 3, 43, GOLD); g.F(24, F0 + 2, 43, 24, F0 + 3, 43, GOLD)
    g.F(23, F0 + 3, 43, 23, F0 + 5, 43, 'light_blue_wool'); g.S(23, F0 + 6, 43, GOLD); g.S(23, F0 + 7, 43, 'end_rod', facing='up')
    g.S(22, F0 + 4, 43, 'end_rod', facing='up'); g.S(24, F0 + 4, 43, 'end_rod', facing='up')
    for x in (18, 28):
        g.S(x, F0 + 2, 42, 'quartz_pillar', axis='y'); g.pot(x, F0 + 3, 42, 'flowering_azalea_bush')
    for x in (16, 30): g.banner(x, 10, Z2 - 1, 'north', 'white', [('flower', 'pink'), ('border', 'light_blue'), ('stripe_bottom', 'yellow')])
    g.sign(21, F0 + 2, 41, 'north', ['§l관장 카르네', '페어리 타입', 'Lv.85', '오늘의 주인공은'], wood='birch', standing=True)
    g.sign(25, F0 + 2, 41, 'north', ['', '아름답게', '이겨 보세요', ''], wood='birch', standing=True)
    # 천장 구멍 + 드럼 + 유리 돔 (중심 23,35)
    dcx, dcz, R = 23, 35, 7.6
    for x in range(dcx - 9, dcx + 10):
        for z in range(dcz - 9, dcz + 10):
            d = math.hypot(x - dcx, z - dcz)
            if d <= R - 0.8: g.S(x, H, z, 'air'); g.S(x, H + 1, z, 'air')
    g.cyl(dcx, dcz, R, H + 1, H + 4, lambda x, y, z: ((TRIM, {}) if y in (H + 1, H + 4) or (x + z) % 3 else (GLASS, {})), hollow=True, thick=1.0)
    for x in range(dcx - 9, dcx + 10):
        for z in range(dcz - 9, dcz + 10):
            for y in range(H + 5, H + 14):
                d = math.sqrt(((x - dcx) / R) ** 2 + ((y - (H + 4)) / 8.6) ** 2 + ((z - dcz) / R) ** 2)
                if 0.86 < d <= 1.0:
                    ang = math.degrees(math.atan2(z - dcz, x - dcx)) % 45
                    rib = ang < 6 or ang > 39 or y in (H + 5, H + 9)
                    g.S(x, y, z, GOLD if rib else GLASS)
    ty = g.top_y(dcx, dcz)
    g.F(dcx - 1, ty + 1, dcz - 1, dcx + 1, ty + 1, dcz + 1, TRIM)
    for dx, dz in ((-1, -1), (1, -1), (-1, 1), (1, 1)): g.S(dcx + dx, ty + 2, dcz + dz, 'quartz_pillar', axis='y')
    g.F(dcx - 1, ty + 3, dcz - 1, dcx + 1, ty + 3, dcz + 1, GOLD)
    g.S(dcx, ty + 2, dcz, 'sea_lantern'); g.S(dcx, ty + 4, dcz, 'end_rod', facing='up')
    # 돔 아래 큰 샹들리에
    g.chain(dcx, H - 1, dcz, ty)
    g.chandelier(dcx, H - 2, dcz, drop=2, core='sea_lantern', ring=GOLD, size=2)
    for dx, dz in ((-3, 0), (3, 0), (0, -3), (0, 3)): g.S(dcx + dx, H - 4, dcz + dz, 'end_rod', facing='down')
    for x in (14, 32):
        for z in (30, 40): g.chandelier(x, H - 1, z, drop=2, core='sea_lantern', ring=GOLD, size=1)
    return g
