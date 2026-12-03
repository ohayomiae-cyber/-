"""태초마을 · 마인크래프트 평원 마을 + 포켓몬센터 (64×16×64, 48칸 조각 4개로 나눠 설치).

십자 흙길 가운데에 우물과 마을 종, 길가에 작은 목조집 5채, 밭 2개, 건초 더미와 마을 가로등.
남동쪽에 포켓몬센터(흰 벽 + 빨간 지붕 + 몬스터볼 간판): 회복 카운터, 프렌들리숍, PC 코너, 대기 소파.
Cobblemon 같은 모드 블록은 쓰지 않았다. 회복 장치와 PC 자리에는 바닐라 블록과 안내 표지판을 두었다.
"""
from gymlib import Gym, FLOWERS

W = D = 64
H = 16
RX1, RX2 = 30, 32             # 남북 큰길
RZ1, RZ2 = 30, 32             # 동서 큰길
CX, CZ = 31, 31               # 우물
OUT = {'north': (0, -1), 'south': (0, 1), 'west': (-1, 0), 'east': (1, 0)}
INWARD = {'north': 'south', 'south': 'north', 'west': 'east', 'east': 'west'}


def path(g, x1, z1, x2, z2, ragged=False):
    r = g.r
    for x in range(min(x1, x2), max(x1, x2) + 1):
        for z in range(min(z1, z2), max(z1, z2) + 1):
            g.S(x, 0, z, r.choice(['dirt_path'] * 7 + ['coarse_dirt', 'gravel']))
    if ragged:                                                # 길 가장자리를 들쭉날쭉하게
        for x in range(min(x1, x2) - 1, max(x1, x2) + 2):
            for z in range(min(z1, z2) - 1, max(z1, z2) + 2):
                if g.G(x, 0, z) == 'grass_block' and r.random() < 0.3: g.S(x, 0, z, 'dirt_path')


def lamp(g, x, z):
    """평원 마을 가로등: 울타리 2칸 + 흰 양털 + 횃불 4개."""
    g.F(x, 1, z, x, 2, z, 'oak_fence'); g.S(x, 3, z, 'white_wool')
    for f, (dx, dz) in OUT.items(): g.wtorch(x + dx, 3, z + dz, f)


# ─────────────────────────── 작은 목조집 ───────────────────────────
def house(g, X1, Z1, X2, Z2, door, roof='oak', log='oak_log', bed='red', stone_base=False, extra=None):
    wood = log.replace('_log', '')
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            edge = x in (X1, X2) or z in (Z1, Z2)
            g.S(x, 0, z, 'cobblestone' if edge else f'{wood}_planks')
            if not edge: continue
            corner = x in (X1, X2) and z in (Z1, Z2)
            u = (x - X1) if z in (Z1, Z2) else (z - Z1)
            L = (X2 - X1) if z in (Z1, Z2) else (Z2 - Z1)
            for y in range(1, 4):
                if corner: g.S(x, y, z, log, axis='y')
                elif y == 1 and stone_base: g.S(x, y, z, 'cobblestone')
                elif y == 2 and u in (2, L - 2): g.S(x, y, z, 'glass_pane')
                else: g.S(x, y, z, f'{wood}_planks')
    if (X2 - X1) >= (Z2 - Z1): g.gable_roof(X1, Z1 - 1, X2, Z2 + 1, 4, roof, f'{roof}_planks', axis='x', end=f'{wood}_planks')
    else: g.gable_roof(X1 - 1, Z1, X2 + 1, Z2, 4, roof, f'{roof}_planks', axis='z', end=f'{wood}_planks')
    # 문 + 앞 돌계단 + 횃불
    MX, MZ = (X1 + X2) // 2, (Z1 + Z2) // 2
    dx, dz = OUT[door]
    if door in ('north', 'south'): px, pz = MX, (Z1 if door == 'north' else Z2)
    else: px, pz = (X1 if door == 'west' else X2), MZ
    g.door(px, 1, pz, f'{wood}_door', INWARD[door])
    g.S(px + dx, 0, pz + dz, 'cobblestone')
    sx, sz = (1, 0) if door in ('north', 'south') else (0, 1)
    g.wtorch(px + dx + sx, 3, pz + dz + sz, door)
    # 실내: 침대 · 작업대 · 통 · 상자
    ix1, ix2, iz1, iz2 = X1 + 1, X2 - 1, Z1 + 1, Z2 - 1
    if door in ('north', 'south'):
        far = iz2 if door == 'north' else iz1
        g.bed(ix1, 1, far + (1 if door == 'north' else -1) * -1, bed, 'north' if door == 'south' else 'south')
        g.S(ix2, 1, far, 'crafting_table'); g.S(ix2 - 1, 1, far, 'barrel', facing='up', open=False)
        g.S(ix2, 1, far + (-1 if door == 'north' else 1), 'chest', facing='west', type='single', waterlogged=False)
    else:
        far = ix1 if door == 'east' else ix2
        g.bed(far + (1 if door == 'east' else -1), 1, iz1, bed, 'west' if door == 'east' else 'east')
        g.S(far, 1, iz2, 'crafting_table'); g.S(far, 1, iz2 - 1, 'barrel', facing='up', open=False)
        g.S(far + (1 if door == 'east' else -1), 1, iz2, 'chest', facing='north', type='single', waterlogged=False)
    if extra: extra(g, ix1, iz1, ix2, iz2)
    return px + dx * 2, pz + dz * 2


# ─────────────────────────── 포켓몬센터 ───────────────────────────
def pokecenter(g, X1, Z1, X2, Z2):
    MX = (X1 + X2) // 2
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            g.S(x, 0, z, 'white_concrete' if (x + z) % 2 else 'light_gray_concrete')
            if not (x in (X1, X2) or z in (Z1, Z2)): continue
            corner = x in (X1, X2) and z in (Z1, Z2)
            u = (x - X1) if z in (Z1, Z2) else (z - Z1)
            for y in range(1, 7):
                if corner: g.S(x, y, z, 'quartz_pillar', axis='y')
                elif y >= 5: g.S(x, y, z, 'red_concrete')
                elif z == Z1 and y <= 3 and (X1 + 2 <= x <= MX - 3 or MX + 3 <= x <= X2 - 2): g.S(x, y, z, 'glass')
                elif y in (2, 3) and u % 4 in (1, 2, 3) and z != Z1: g.S(x, y, z, 'glass_pane')
                else: g.S(x, y, z, 'white_concrete')
    # 지붕
    g.F(X1, 7, Z1, X2, 7, Z2, 'red_concrete')
    for x in range(X1 + 3, X2 - 1, 4):
        for z in range(Z1 + 3, Z2 - 1, 4): g.S(x, 7, z, 'sea_lantern')
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2): g.S(x, 7, z, 'smooth_quartz'); g.slab(x, 8, z, 'smooth_quartz')
    # 정면 간판 + 몬스터볼
    g.F(MX - 4, 7, Z1, MX + 4, 11, Z1 + 1, 'white_concrete')
    for x in range(MX - 4, MX + 5):
        for z in (Z1, Z1 + 1): g.S(x, 12, z, 'red_concrete'); g.slab(x, 13, z, 'smooth_quartz')
    for y in range(7, 12): g.S(MX - 4, y, Z1, 'red_concrete'); g.S(MX + 4, y, Z1, 'red_concrete')
    g.pokeball('xy', MX, 9, Z1, 2.0, 2.7)
    # 입구 + 차양
    g.F(MX - 1, 1, Z1, MX + 1, 3, Z1, 'air'); g.F(MX - 1, 4, Z1, MX + 1, 4, Z1, 'glass')
    g.F(MX - 3, 5, Z1 - 2, MX + 3, 5, Z1 - 1, 'red_concrete')
    for x in range(MX - 3, MX + 4): g.slab(x, 6, Z1 - 2, 'smooth_quartz')
    for x in (MX - 3, MX + 3): g.F(x, 1, Z1 - 2, x, 4, Z1 - 2, 'quartz_pillar', axis='y')
    g.lantern(MX, 4, Z1 - 1, hang=True)
    g.F(MX - 1, 0, Z1 - 2, MX + 1, 0, Z1, 'red_concrete')
    g.sign(MX - 5, 1, Z1 - 2, 'north', ['§l포켓몬센터', '포켓몬 회복', 'PC · 프렌들리숍', '언제든 환영!'], wood='birch', standing=True)
    # 실내: 카펫 길 · 회복 카운터
    g.F(MX - 1, 1, Z1 + 1, MX + 1, 1, Z1 + 7, 'red_carpet')
    cz = Z1 + 9
    for x in range(MX - 4, MX + 5): g.S(x, 1, cz, 'white_concrete'); g.slab(x, 2, cz, 'smooth_quartz')
    g.S(MX - 4, 1, cz, 'red_concrete'); g.S(MX + 4, 1, cz, 'red_concrete')
    g.sign(MX, 1, cz - 1, 'north', ['§l회복 카운터', '포켓몬을', '맡겨 주세요', ''], wood='birch')
    g.F(MX - 1, 1, Z2 - 2, MX + 1, 1, Z2 - 2, 'quartz_block')
    g.S(MX, 2, Z2 - 2, 'daylight_detector', inverted=False, power=0)
    g.pot(MX - 1, 2, Z2 - 2, 'red_tulip'); g.pot(MX + 1, 2, Z2 - 2, 'pink_tulip')
    g.pokeball('xy', MX, 4, Z2, 1.3, 1.9)
    g.sign(MX + 2, 1, Z2 - 1, 'north', ['§l회복 장치 자리', 'Cobblemon', 'Healing Machine', '을 여기에 설치'], wood='birch', standing=True)
    # 프렌들리숍 (서쪽)
    for z in range(Z1 + 2, Z1 + 7):
        for y in (1, 2, 3): g.S(X1 + 1, y, z, 'barrel', facing='east', open=False)
    for z in range(Z1 + 3, Z1 + 6): g.S(X1 + 4, 1, z, 'birch_planks'); g.slab(X1 + 4, 2, z, 'birch')
    g.sign(X1 + 5, 1, Z1 + 4, 'east', ['§l프렌들리숍', '몬스터볼', '상처약', '팝니다'], wood='birch')
    g.banner(X1 + 1, 4, Z1 + 4, 'east', 'light_blue', [('stripe_middle', 'white'), ('border', 'blue')])
    # PC 코너 (동쪽)
    for z in range(Z1 + 2, Z1 + 5):
        g.S(X2 - 1, 1, z, 'crafter', orientation='west_up', triggered=False, crafting=False); g.S(X2 - 1, 2, z, 'black_concrete')
    g.sign(X2 - 1, 3, Z1 + 4, 'west', ['§lPC', 'Cobblemon PC를', '여기에 설치', ''], wood='birch')
    # 대기 소파 · 화분
    for z in (Z1 + 6, Z1 + 7): g.stair(X2 - 1, 1, z, 'quartz', 'east')
    for z in (Z1 + 7, Z1 + 8): g.stair(X1 + 1, 1, z, 'quartz', 'west')
    g.pot(X2 - 1, 1, Z1 + 8, 'fern'); g.pot(X2 - 1, 1, Z2 - 1, 'azalea_bush'); g.pot(X1 + 1, 1, Z2 - 1, 'azalea_bush')
    g.S(X1 + 2, 1, Z2 - 1, 'bookshelf'); g.S(X2 - 2, 1, Z2 - 1, 'bookshelf')


def farm(g, X1, Z1, X2, Z2, crops):
    """평원 마을 밭: 통나무 테두리 + 가운데 물길."""
    MZ = (Z1 + Z2) // 2
    for x in range(X1, X2 + 1):
        for z in range(Z1, Z2 + 1):
            if x in (X1, X2) or z in (Z1, Z2): g.S(x, 0, z, 'oak_log', axis='x' if z in (Z1, Z2) else 'z'); continue
            if z == MZ: g.S(x, 0, z, 'water'); continue
            g.S(x, 0, z, 'farmland', moisture=7)
            c = crops[(x - X1) // 3 % len(crops)]
            g.S(x, 1, z, c, age=3 if c == 'beetroots' else g.r.choice([5, 6, 7]))


# ─────────────────────────── 마을 전체 ───────────────────────────
def town(L=None):
    g = Gym(W, H, D, seed=1717, big=True); r = g.r
    g.cut = 5
    g.seal_mat = 'cobblestone'
    for x in range(W):
        for z in range(D): g.S(x, 0, z, 'grass_block', snowy=False)
    path(g, RX1, 0, RX2, D - 1, ragged=True)
    path(g, 0, RZ1, W - 1, RZ2, ragged=True)
    # 우물 + 종
    g.F(CX - 2, 0, CZ - 2, CX + 1, 1, CZ + 1, 'cobblestone')
    g.F(CX - 1, 0, CZ - 1, CX, 0, CZ, 'water'); g.F(CX - 1, 1, CZ - 1, CX, 1, CZ, 'air')
    for x, z in ((CX - 2, CZ - 2), (CX + 1, CZ - 2), (CX - 2, CZ + 1), (CX + 1, CZ + 1)): g.F(x, 2, z, x, 3, z, 'oak_fence')
    g.F(CX - 2, 4, CZ - 2, CX + 1, 4, CZ + 1, 'cobblestone_slab', type='bottom', waterlogged=False)
    g.F(CX - 1, 4, CZ - 1, CX, 4, CZ, 'cobblestone')
    g.S(CX + 3, 0, CZ - 3, 'cobblestone'); g.S(CX + 3, 1, CZ - 3, 'bell', attachment='floor', facing='north', powered=False)
    g.sign(CX - 4, 1, CZ - 3, 'north', ['§l태초마을', '새로운 모험이', '시작되는 곳', ''], wood='oak', standing=True)
    g.sign(RX1 - 2, 1, 2, 'north', ['§l태초마을', '어서 오세요!', '', ''], wood='oak', standing=True)

    # 집 5채 (문 → 큰길까지 흙길)
    def kitchen(g, x1, z1, x2, z2):
        g.S(x2, 1, z1, 'furnace', facing='west', lit=False); g.S(x2, 1, z1 + 1, 'smoker', facing='west', lit=False)

    def library(g, x1, z1, x2, z2):
        g.F(x1 + 2, 1, z2, x1 + 3, 2, z2, 'bookshelf'); g.S(x2 - 1, 1, z1, 'lectern', facing='south', has_book=False, powered=False)

    def music(g, x1, z1, x2, z2):
        g.S(x1, 1, z2, 'jukebox', has_record=False); g.F(x1 + 2, 1, z1 + 1, x1 + 4, 1, z1 + 2, 'white_carpet')

    d = house(g, 22, 7, 28, 13, 'east', extra=kitchen); path(g, d[0], d[1], RX1 - 1, d[1])
    d = house(g, 20, 18, 28, 24, 'east', roof='spruce', bed='light_blue', extra=library); path(g, d[0], d[1], RX1 - 1, d[1])
    d = house(g, 36, 7, 42, 13, 'west', bed='yellow', stone_base=True); path(g, RX2 + 1, d[1], d[0], d[1])
    d = house(g, 46, 18, 53, 24, 'south', roof='spruce', bed='green', extra=music); path(g, d[0], d[1], d[0], RZ1 - 1)
    d = house(g, 20, 37, 28, 43, 'east', bed='orange', stone_base=True, extra=kitchen); path(g, d[0], d[1], RX1 - 1, d[1])

    # 포켓몬센터 (남동)
    pokecenter(g, 38, 38, 54, 52)
    path(g, 45, RZ2 + 1, 47, 35)

    # 밭 2개 + 건초 · 퇴비통
    farm(g, 46, 3, 59, 11, ['wheat', 'carrots', 'potatoes', 'wheat'])
    farm(g, 6, 46, 18, 56, ['wheat', 'beetroots', 'potatoes', 'carrots'])
    for x, z, h in ((44, 4, 2), (43, 4, 1), (44, 5, 1), (20, 50, 2), (20, 51, 1), (21, 50, 1)):
        g.F(x, 1, z, x, h, z, 'hay_block', axis='y')
    g.S(44, 1, 10, 'composter', level=3); g.S(20, 1, 54, 'composter', level=5)

    # 가로등
    for x, z in ((RX1 - 1, 5), (RX2 + 1, 16), (RX1 - 1, 46), (RX2 + 1, 58), (10, RZ1 - 1), (58, RZ2 + 1), (24, RZ2 + 1), (40, RZ1 - 1)):
        lamp(g, x, z)

    # 나무 · 풀 · 꽃
    spots = [(4, 4), (12, 8), (5, 18), (13, 22), (4, 38), (12, 36), (3, 60), (25, 60), (34, 60), (58, 58), (60, 40), (59, 22),
             (60, 15), (40, 22), (14, 14), (8, 27)]
    for x, z in spots:
        if all(g.inb(x + a, 1, z + b) and g.air(x + a, 1, z + b) and g.G(x + a, 0, z + b) == 'grass_block'
               for a in range(-2, 3) for b in range(-2, 3)):
            if r.random() < 0.55: g.tree(x, 1, z, h=r.randint(4, 6), r=2.2)
            else: g.tree(x, 1, z, h=r.randint(5, 6), log='birch_log', leaves='birch_leaves', r=2.0)
    for _ in range(500):
        x, z = r.randint(0, W - 1), r.randint(0, D - 1)
        if g.G(x, 0, z) == 'grass_block' and g.air(x, 1, z) and g.air(x, 2, z):
            n = r.choice(['short_grass'] * 6 + ['tall_grass'] + FLOWERS)
            if n == 'tall_grass': g.S(x, 1, z, n, half='lower'); g.S(x, 2, z, n, half='upper')
            else: g.S(x, 1, z, n)
    return g
