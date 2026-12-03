"""태초마을 · 모험이 시작되는 마을 (80×20×80, 48칸 조각 4개로 나눠 설치).

북쪽(z0) 마을 입구 아치 → 큰길(남북) → 가운데 분수 광장 → 남쪽 모래사장과 바다 선착장.
  북동  포켓몬센터 (흰 벽 + 빨간 지붕 + 몬스터볼 간판): 회복 카운터, 프렌들리숍, PC 코너, 대기 소파
  북서  내 집 · 이웃집 (목조 단층집 2채)
  서쪽  포켓몬 연구소: 스타팅 포켓몬 받침대 3개, 연구 책장, 실험대, 데이터 서버
  동쪽  꽃밭과 작은 텃밭
Cobblemon 같은 모드 블록은 쓰지 않았다. 회복 장치와 PC 자리에는 바닐라 블록과 안내 표지판을 두었다.
"""
import math
from gymlib import Gym, FLOWERS, LEAF

W = D = 80
H = 20
RX1, RX2 = 38, 42             # 큰길 (남북)
PCX, PCZ, PR = 40, 44, 9      # 광장 중심 · 반지름
BEACH_Z = 66                  # 모래사장 시작


def shore(x):
    return 72 + round(1.3 * math.sin(x / 6.0))


def path(g, x1, z1, x2, z2):
    r = g.r
    for x in range(min(x1, x2), max(x1, x2) + 1):
        for z in range(min(z1, z2), max(z1, z2) + 1):
            g.S(x, 0, z, r.choice(['dirt_path'] * 6 + ['coarse_dirt', 'gravel']))


def lamp(g, x, z):
    g.S(x, 1, z, 'stone_brick_wall'); g.F(x, 2, z, x, 3, z, 'spruce_fence'); g.lantern(x, 4, z)


def bench(g, x, z, facing, n=3, axis='x'):
    for i in range(n):
        bx, bz = (x + i, z) if axis == 'x' else (x, z + i)
        g.stair(bx, 1, bz, 'spruce', facing)


# ─────────────────────────── 포켓몬센터 ───────────────────────────
def pokecenter(g):
    X1, X2, Z1, Z2 = 50, 72, 6, 26
    MX = (X1 + X2) // 2                                       # 61
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            g.S(x, 0, z, 'white_concrete' if (x + z) % 2 else 'light_gray_concrete')
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if not (x in (X1, X2) or z in (Z1, Z2)): continue
            corner = x in (X1, X2) and z in (Z1, Z2)
            u = (x - X1) if z in (Z1, Z2) else (z - Z1)
            for y in range(1, 8):
                if corner: g.S(x, y, z, 'quartz_pillar', axis='y')
                elif y >= 6: g.S(x, y, z, 'red_concrete')
                elif z == Z1 and y <= 4 and (52 <= x <= 58 or 64 <= x <= 70): g.S(x, y, z, 'glass')      # 앞면 통유리
                elif y in (2, 3, 4) and u % 4 in (1, 2, 3) and z != Z1: g.S(x, y, z, 'glass_pane')
                else: g.S(x, y, z, 'white_concrete')
    # 지붕: 빨간 평지붕 + 흰 테두리, 천장 조명
    g.F(X1, 8, Z1, X2, 8, Z2, 'red_concrete')
    for x in range(X1 + 3, X2 - 1, 5):
        for z in range(Z1 + 3, Z2 - 1, 5): g.S(x, 8, z, 'sea_lantern')
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2):
                g.S(x, 8, z, 'smooth_quartz'); g.slab(x, 9, z, 'smooth_quartz')
    # 정면 간판 판넬 + 몬스터볼 엠블럼
    g.F(MX - 5, 8, Z1, MX + 5, 13, Z1 + 1, 'white_concrete')
    for x in range(MX - 5, MX + 6):
        g.S(x, 13, Z1, 'red_concrete'); g.S(x, 13, Z1 + 1, 'red_concrete'); g.slab(x, 14, Z1, 'smooth_quartz'); g.slab(x, 14, Z1 + 1, 'smooth_quartz')
    for y in range(8, 13): g.S(MX - 5, y, Z1, 'red_concrete'); g.S(MX + 5, y, Z1, 'red_concrete')
    g.pokeball('xy', MX, 10, Z1, 2.3, 3.0)
    # 입구 (3칸 자동문 느낌의 열린 입구) + 차양
    g.F(MX - 1, 1, Z1, MX + 1, 3, Z1, 'air')
    g.F(MX - 1, 4, Z1, MX + 1, 4, Z1, 'glass')
    g.F(MX - 4, 5, Z1 - 3, MX + 4, 5, Z1 - 1, 'red_concrete')
    for x in range(MX - 4, MX + 5): g.slab(x, 6, Z1 - 3, 'smooth_quartz')
    for x in (MX - 4, MX + 4): g.F(x, 1, Z1 - 3, x, 4, Z1 - 3, 'quartz_pillar', axis='y')
    for x in (MX - 2, MX + 2): g.lantern(x, 4, Z1 - 2, hang=True)
    g.F(MX - 1, 0, Z1 - 3, MX + 1, 0, Z1, 'red_concrete')
    g.sign(MX - 6, 1, Z1 - 3, 'north', ['§l포켓몬센터', '포켓몬 회복', 'PC · 프렌들리숍', '언제든 환영!'], wood='birch', standing=True)
    g.sign(MX + 6, 1, Z1 - 3, 'north', ['§l포켓몬센터', '태초마을점', '', ''], wood='birch', standing=True)
    for x in (X2 - 3, X2 - 1):
        g.S(x, 0, Z1 - 1, 'grass_block', snowy=False); g.S(x, 1, Z1 - 1, 'rose_bush', half='lower'); g.S(x, 2, Z1 - 1, 'rose_bush', half='upper')
    # 실내: 빨간 카펫 길
    g.F(MX - 1, 1, Z1 + 1, MX + 1, 1, Z1 + 11, 'red_carpet')
    # 회복 카운터
    CZ = Z1 + 13                                               # 19
    for x in range(MX - 5, MX + 6):
        g.S(x, 1, CZ, 'white_concrete'); g.slab(x, 2, CZ, 'smooth_quartz')
    g.S(MX - 5, 1, CZ, 'red_concrete'); g.S(MX + 5, 1, CZ, 'red_concrete')
    g.sign(MX, 1, CZ - 1, 'north', ['§l회복 카운터', '포켓몬을', '맡겨 주세요', ''], wood='birch')
    g.F(MX - 1, 1, Z2 - 3, MX + 1, 1, Z2 - 3, 'quartz_block')
    g.S(MX, 2, Z2 - 3, 'daylight_detector', inverted=False, power=0)
    g.pot(MX - 1, 2, Z2 - 3, 'red_tulip'); g.pot(MX + 1, 2, Z2 - 3, 'pink_tulip')
    g.pokeball('xy', MX, 4, Z2, 1.3, 1.9)
    g.sign(MX + 2, 1, Z2 - 2, 'north', ['§l회복 장치 자리', 'Cobblemon', 'Healing Machine', '을 여기에 설치'], wood='birch', standing=True)
    for x in (MX - 4, MX + 4): g.pot(x, 1, Z2 - 1, 'fern')
    # 프렌들리숍 (서쪽)
    for z in range(Z1 + 2, Z1 + 10):
        for y in (1, 2, 3): g.S(X1 + 1, y, z, 'barrel', facing='east', open=False)
    for z in range(Z1 + 3, Z1 + 8):
        g.S(X1 + 5, 1, z, 'birch_planks'); g.slab(X1 + 5, 2, z, 'birch')
    g.sign(X1 + 6, 1, Z1 + 5, 'east', ['§l프렌들리숍', '몬스터볼', '상처약', '팝니다'], wood='birch')
    g.banner(X1 + 1, 5, Z1 + 5, 'east', 'light_blue', [('stripe_middle', 'white'), ('border', 'blue')])
    g.pot(X1 + 5, 3, Z1 + 3, 'cactus')
    # PC 코너 (동쪽)
    for z in range(Z1 + 3, Z1 + 7):
        g.S(X2 - 1, 1, z, 'crafter', orientation='west_up', triggered=False, crafting=False)
        g.S(X2 - 1, 2, z, 'black_concrete')
    g.sign(X2 - 1, 3, Z1 + 4, 'west', ['§lPC', 'Cobblemon PC를', '여기에 설치', ''], wood='birch')
    g.S(X2 - 3, 1, Z1 + 5, 'birch_stairs', facing='west', half='bottom', shape='straight', waterlogged=False)
    # 대기 소파
    for z in range(Z1 + 10, Z1 + 13):
        g.stair(X2 - 1, 1, z, 'quartz', 'east'); g.stair(X1 + 1, 1, z, 'quartz', 'west')
        g.S(X2 - 3, 1, z, 'red_carpet'); g.S(X1 + 3, 1, z, 'red_carpet')
    g.table(X2 - 3, 1, Z1 + 11, 'birch'); g.table(X1 + 3, 1, Z1 + 11, 'birch')
    g.pot(X2 - 1, 1, Z1 + 9, 'oak_sapling'); g.pot(X1 + 1, 1, Z1 + 13, 'oak_sapling')
    g.pot(X2 - 1, 1, Z1 + 13, 'azalea_bush')
    # 직원 공간
    g.S(X1 + 1, 1, Z2 - 1, 'bookshelf'); g.S(X1 + 2, 1, Z2 - 1, 'bookshelf'); g.S(X1 + 3, 1, Z2 - 1, 'chest', facing='north', type='single', waterlogged=False)
    g.S(X2 - 1, 1, Z2 - 1, 'bookshelf'); g.S(X2 - 2, 1, Z2 - 1, 'bookshelf'); g.S(X2 - 3, 1, Z2 - 1, 'brewing_stand', has_bottle_0=True, has_bottle_1=False, has_bottle_2=True)
    return X1, X2, Z1, Z2


# ─────────────────────────── 포켓몬 연구소 ───────────────────────────
def lab(g):
    X1, X2, Z1, Z2 = 6, 28, 46, 64
    MZ = (Z1 + Z2) // 2                                       # 55
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            g.S(x, 0, z, 'smooth_stone' if (x + z) % 2 else 'polished_diorite')
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if not (x in (X1, X2) or z in (Z1, Z2)): continue
            corner = x in (X1, X2) and z in (Z1, Z2)
            u = (x - X1) if z in (Z1, Z2) else (z - Z1)
            for y in range(1, 7):
                if corner: g.S(x, y, z, 'polished_andesite')
                elif y == 1 or y == 6: g.S(x, y, z, 'light_gray_concrete')
                elif y in (2, 3, 4) and u % 4 in (1, 2): g.S(x, y, z, 'glass_pane')
                else: g.S(x, y, z, 'white_concrete')
    g.gable_roof(X1 - 1, Z1, X2 + 1, Z2, 7, 'deepslate_tile', 'deepslate_tiles', axis='z', end='white_concrete', slope=2)
    for x in range(X1 + 1, X2):
        for z in range(Z1 + 1, Z2):
            if g.air(x, 7, z): g.S(x, 7, z, 'smooth_stone')
    for x in range(X1 + 3, X2 - 1, 5):
        for z in range(Z1 + 3, Z2 - 1, 5): g.S(x, 7, z, 'sea_lantern')
    # 입구 (동쪽) + 차양 + 간판
    g.F(X2, 1, MZ - 1, X2, 3, MZ + 1, 'air')
    g.F(X2 + 1, 4, MZ - 2, X2 + 2, 4, MZ + 2, 'light_gray_concrete')
    for z in (MZ - 2, MZ + 2): g.F(X2 + 2, 1, z, X2 + 2, 3, z, 'polished_andesite')
    g.lantern(X2 + 1, 3, MZ, hang=True)
    g.sign(X2 + 3, 1, MZ - 3, 'east', ['§l포켓몬 연구소', '포켓몬 박사의', '연구소', '견학 환영'], wood='spruce', standing=True)
    g.F(X2 + 1, 0, MZ - 1, X2 + 2, 0, MZ + 1, 'polished_andesite')
    # 서쪽 벽 책장
    g.bookshelf_wall(X1 + 1, 1, Z1 + 1, X1 + 1, 4, Z2 - 1)
    for z in range(Z1 + 2, Z2 - 1, 4): g.S(X1 + 1, 2, z, 'chiseled_bookshelf', facing='east',
                                           slot_0_occupied=True, slot_1_occupied=False, slot_2_occupied=True,
                                           slot_3_occupied=True, slot_4_occupied=True, slot_5_occupied=False)
    # 박사님 책상
    for z in range(MZ - 2, MZ + 3): g.table(X1 + 4, 1, z, 'spruce')
    g.S(X1 + 4, 2, MZ, 'lectern', facing='east', has_book=False, powered=False)
    g.S(X1 + 3, 1, MZ, 'spruce_stairs', facing='west', half='bottom', shape='straight', waterlogged=False)
    g.pot(X1 + 4, 2, MZ - 2, 'blue_orchid'); g.candle(X1 + 4, 2, MZ + 2, 'white', 2)
    # 스타팅 포켓몬 받침대 3개
    for dz, carpet, label in ((-4, 'red_carpet', '불꽃'), (0, 'light_blue_carpet', '물'), (4, 'lime_carpet', '풀')):
        z = MZ + dz
        g.S(X1 + 9, 1, z, 'quartz_pillar', axis='y'); g.S(X1 + 9, 2, z, carpet)
        g.sign(X1 + 10, 1, z, 'east', [f'§l{label} 타입', '스타팅', '포켓몬', ''], wood='spruce')
    g.F(X1 + 8, 0, MZ - 5, X1 + 10, 0, MZ + 5, 'red_concrete')
    g.F(X1 + 8, 0, MZ - 4, X1 + 10, 0, MZ + 4, 'white_concrete')
    # 북쪽 실험대
    for x in range(X1 + 4, X2 - 2):
        g.S(x, 1, Z1 + 1, 'smooth_quartz')
        k = (x - X1) % 4
        if k == 0: g.S(x, 2, Z1 + 1, 'brewing_stand', has_bottle_0=True, has_bottle_1=True, has_bottle_2=False)
        elif k == 2: g.pot(x, 2, Z1 + 1, 'cactus')
    g.S(X2 - 2, 1, Z1 + 1, 'cauldron'); g.S(X2 - 1, 1, Z1 + 1, 'smithing_table')
    # 남쪽 데이터 서버
    for x in range(X1 + 4, X2 - 2):
        g.S(x, 1, Z2 - 1, 'crafter', orientation='north_up', triggered=False, crafting=False)
        g.S(x, 2, Z2 - 1, 'black_concrete' if x % 2 else 'crafter', **({} if x % 2 else dict(orientation='north_up', triggered=False, crafting=False)))
    g.sign(X1 + 12, 3, Z2 - 1, 'north', ['§l포켓몬 도감', '데이터 서버', '만지지 마세요', ''], wood='spruce')
    # 연구소 앞 화단
    for z in list(range(Z1, MZ - 3)) + list(range(MZ + 4, Z2 + 1)):
        g.S(X2 + 1, 0, z, 'grass_block', snowy=False)
        g.S(X2 + 1, 1, z, g.r.choice(['white_tulip', 'azure_bluet', 'oxeye_daisy']))
    return X1, X2, Z1, Z2


# ─────────────────────────── 목조 단층집 ───────────────────────────
def house(g, X1, Z1, X2, Z2, roof, roof_fill, wall, log, title, bed):
    MZ = (Z1 + Z2) // 2
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1): g.S(x, 0, z, f'{wall}')
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if not (x in (X1, X2) or z in (Z1, Z2)): continue
            corner = x in (X1, X2) and z in (Z1, Z2)
            u = (x - X1) if z in (Z1, Z2) else (z - Z1)
            for y in range(1, 6):
                if corner or (u % 6 == 0 and y < 5): g.S(x, y, z, log, axis='y')
                elif y == 1: g.S(x, y, z, 'cobblestone')
                elif y == 5: g.S(x, y, z, f'stripped_{log}', axis='x' if z in (Z1, Z2) else 'z')
                elif y in (2, 3) and u % 6 in (2, 4): g.S(x, y, z, 'glass_pane')
                else: g.S(x, y, z, wall)
    g.gable_roof(X1, Z1 - 1, X2, Z2 + 1, 6, roof, roof_fill, axis='x', end=wall)
    g.F(X1 + 3, 6, Z1 + 3, X1 + 3, 12, Z1 + 3, 'bricks')            # 굴뚝
    g.slab(X1 + 3, 13, Z1 + 3, 'brick')
    # 문 (동쪽)
    g.door(X2, 1, MZ, f'{wood_of(log)}_door', 'west')
    g.stair(X2 + 1, 0, MZ, 'cobblestone', 'west')
    g.wtorch(X2 + 1, 3, MZ - 1, 'east')
    g.sign(X2 + 1, 2, MZ + 1, 'east', [f'§l{title}', '', '', ''], wood=wood_of(log))
    # 우편함
    g.S(X2 + 3, 1, MZ - 2, f'{wood_of(log)}_fence'); g.S(X2 + 3, 2, MZ - 2, 'barrel', facing='east', open=False)
    # 실내
    g.bed(X1 + 1, 1, Z1 + 2, bed, 'north')
    g.S(X1 + 2, 1, Z1 + 1, 'chest', facing='south', type='single', waterlogged=False)
    g.S(X1 + 1, 1, Z2 - 1, 'crafting_table'); g.S(X1 + 2, 1, Z2 - 1, 'furnace', facing='north', lit=False)
    g.S(X1 + 3, 1, Z2 - 1, 'smoker', facing='north', lit=False); g.S(X1 + 4, 1, Z2 - 1, 'barrel', facing='up', open=False)
    for x in range(X1 + 6, X1 + 9): g.S(x, 1, Z2 - 1, 'bookshelf')
    g.table(X1 + 6, 1, MZ, wood_of(log)); g.table(X1 + 7, 1, MZ, wood_of(log))
    g.stair(X1 + 6, 1, MZ - 1, wood_of(log), 'north'); g.stair(X1 + 7, 1, MZ + 1, wood_of(log), 'south')
    g.pot(X1 + 6, 2, MZ, 'red_tulip')
    g.F(X1 + 2, 1, Z1 + 4, X1 + 4, 1, Z1 + 6, f'{bed}_carpet')
    g.S(X2 - 1, 1, Z1 + 1, 'jukebox', has_record=False)
    g.S(X2 - 1, 1, Z2 - 1, 'potted_fern')
    # 담장 텃밭
    return X1, X2, Z1, Z2


def wood_of(log):
    return log.replace('_log', '')


# ─────────────────────────── 마을 전체 ───────────────────────────
def town(L=None):
    g = Gym(W, H, D, seed=1700, big=True); r = g.r
    g.cut = 6
    g.seal_mat = 'smooth_sandstone'
    # 바닥: 잔디 / 모래사장 / 바다
    for x in range(W):
        sz = shore(x)
        for z in range(D):
            if z >= sz: g.S(x, 0, z, 'water', level=0)
            elif z >= BEACH_Z + (1 if (x // 7) % 2 else 0): g.S(x, 0, z, 'sand')
            else: g.S(x, 0, z, 'grass_block', snowy=False)
    for x in range(W):                                        # 바다 가장자리 둑 (물이 밖으로 새지 않게)
        g.S(x, 0, D - 1, 'smooth_sandstone')
    for z in range(BEACH_Z, D):
        g.S(0, 0, z, 'smooth_sandstone'); g.S(W - 1, 0, z, 'smooth_sandstone')

    # 큰길 · 광장
    path(g, RX1, 0, RX2, BEACH_Z)
    for x in range(PCX - PR - 1, PCX + PR + 2):
        for z in range(PCZ - PR - 1, PCZ + PR + 2):
            d = math.hypot(x - PCX, z - PCZ)
            if d <= PR + 0.4:
                ring = int(d)
                g.S(x, 0, z, 'polished_andesite' if ring % 3 == 0 else ('stone_bricks' if ring % 3 == 1 else 'smooth_stone'))
    g.cyl(PCX, PCZ, 3, 1, 1, 'stone_bricks')
    g.cyl(PCX, PCZ, 2, 1, 1, 'water')
    g.F(PCX, 1, PCZ, PCX, 3, PCZ, 'quartz_pillar', axis='y'); g.S(PCX, 4, PCZ, 'sea_lantern')
    for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)): g.slab(PCX + dx, 4, PCZ + dz, 'smooth_quartz')
    for x in range(PCX - 7, PCX + 8):
        for z in range(PCZ - 7, PCZ + 8):
            d = math.hypot(x - PCX, z - PCZ)
            if 5.5 <= d <= 6.6 and abs(x - PCX) > 2 and abs(z - PCZ) > 2:
                g.S(x, 0, z, 'grass_block', snowy=False); g.S(x, 1, z, r.choice(FLOWERS))
    for sx, sz in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        lamp(g, PCX + sx * 6, PCZ + sz * 6)
    for bx in (PCX - 5, PCX + 3):
        bench(g, bx, PCZ - 7, 'north'); bench(g, bx, PCZ + 7, 'south')
    g.sign(PCX - 3, 1, PCZ - 4, 'north', ['§l태초마을', '새로운 모험이', '시작되는 곳', ''], wood='spruce', standing=True)

    # 마을 입구 아치 (북쪽)
    for x in (RX1 - 2, RX2 + 2):
        g.F(x, 1, 2, x, 5, 2, 'spruce_log', axis='y'); g.lantern(x, 7, 2)
    g.F(RX1 - 2, 6, 2, RX2 + 2, 6, 2, 'stripped_spruce_log', axis='x')
    for x in (RX1 - 1, RX2 + 1): g.stair(x, 5, 2, 'spruce', 'west' if x < PCX else 'east', 'top')
    g.hsign(PCX, 5, 2, 'north', ['§l태초마을', '어서 오세요!', '', ''], wood='spruce')
    for x in (RX1 - 3, RX2 + 3):
        for y in (1, 2): g.S(x, y, 2, 'spruce_fence')

    # 건물
    pokecenter(g)
    lab(g)
    house(g, 8, 8, 22, 20, 'brick', 'bricks', 'oak_planks', 'oak_log', '내 집', 'red')
    house(g, 8, 26, 22, 38, 'spruce', 'spruce_planks', 'birch_planks', 'spruce_log', '이웃집', 'light_blue')

    # 갈림길
    path(g, RX2 + 1, 4, 63, 5)
    path(g, 24, 13, RX1 - 1, 15); path(g, 24, 31, RX1 - 1, 33)
    path(g, 31, 54, PCX - PR, 56)
    path(g, PCX + PR, 43, 52, 45)

    # 동쪽 꽃밭 + 텃밭
    for x in range(53, 73):
        for z in range(37, 63):
            if x in (53, 72) or z in (37, 62):
                g.S(x, 1, z, 'oak_fence'); continue
            if 41 <= z <= 50 and 56 <= x <= 69:
                if z == 45: g.S(x, 0, z, 'water'); continue
                g.S(x, 0, z, 'farmland', moisture=7)
                g.S(x, 1, z, ['wheat', 'carrots', 'potatoes', 'beetroots'][(x // 4) % 4], age=7 if (x // 4) % 4 < 3 else 3)
            elif 53 <= z <= 59:
                g.S(x, 1, z, r.choice(FLOWERS))
    g.S(53, 1, 44, 'oak_fence_gate', facing='east', in_wall=False, open=False, powered=False)
    g.S(53, 1, 43, 'oak_fence'); g.S(53, 1, 45, 'oak_fence')
    g.sign(52, 1, 41, 'west', ['§l마을 텃밭', '함께 가꿔요', '', ''], wood='oak', standing=True)
    g.S(70, 1, 39, 'composter', level=0); g.S(69, 1, 39, 'barrel', facing='up', open=False)
    g.F(55, 1, 39, 55, 2, 39, 'hay_block', axis='y'); g.S(55, 3, 39, 'carved_pumpkin', facing='west')

    # 모래사장 · 선착장
    for z in range(BEACH_Z - 1, D - 1):
        for x in (39, 40, 41):
            g.S(x, 0, z, 'spruce_planks')
        if z >= 70 and z % 3 == 0:
            for x in (38, 42): g.S(x, 0, z, 'spruce_planks'); g.S(x, 1, z, 'spruce_fence')
    g.lantern(38, 2, 75); g.lantern(42, 2, 75)
    for x, z, c in ((16, 69, 'red'), (60, 69, 'white')):
        g.F(x, 1, z, x, 3, z, 'spruce_fence'); g.S(x, 4, z, f'{c}_wool')
        for dx in (-1, 1): g.S(x + dx, 4, z, f'{c}_wool' if c == 'white' else 'white_wool')
    for x, z in ((24, 68), (52, 68), (66, 67)):
        g.palm(x, 1, z, h=6, lean=(1 if x < 40 else -1, 0))

    # 가장자리 생울타리 + 나무
    for x in range(W):
        if RX1 - 3 <= x <= RX2 + 3: continue
        g.S(x, 1, 0, 'oak_leaves', **LEAF)
    for z in range(BEACH_Z):
        g.S(0, 1, z, 'oak_leaves', **LEAF); g.S(W - 1, 1, z, 'oak_leaves', **LEAF)
    trees = [(3, 4), (3, 24), (3, 42), (32, 5), (27, 22), (30, 40), (46, 10), (46, 30), (76, 32), (76, 6), (76, 50), (76, 62),
             (47, 62), (33, 62)]
    for x, z in trees:
        if g.G(x, 1, z) not in ('air', 'oak_leaves'): continue
        g.tree(x, 1, z, h=r.randint(4, 6), log='oak_log' if r.random() < 0.6 else 'birch_log',
               leaves='oak_leaves' if r.random() < 0.6 else 'birch_leaves', r=2.2)
    # 풀 · 꽃 흩뿌리기
    for _ in range(420):
        x, z = r.randint(1, W - 2), r.randint(1, BEACH_Z - 1)
        if g.G(x, 0, z) == 'grass_block' and g.air(x, 1, z) and g.air(x, 2, z):
            g.S(x, 1, z, r.choice(['short_grass'] * 5 + FLOWERS))
    # 길가 가로등
    for z in (8, 22, 34, 58):
        lamp(g, RX1 - 1, z); lamp(g, RX2 + 1, z)
    return g
