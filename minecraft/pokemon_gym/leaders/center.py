"""포켓몬센터 (35×16×31, 단독 건물).

흰 벽 + 빨간 평지붕 + 정면 몬스터볼 간판, 통유리 앞면과 빨간 차양, 앞마당.
실내: 빨간 카펫 길, 회복 카운터와 회복 장치 자리, 서쪽 프렌들리숍, 동쪽 PC 코너, 양쪽 대기 소파, 직원 공간.
Cobblemon 같은 모드 블록은 쓰지 않았다. 회복 장치와 PC 자리에는 바닐라 블록과 "여기에 설치" 표지판을 두었다.
"""
from gymlib import Gym, FLOWERS, LEAF

W, H, D = 35, 16, 31
X1, Z1, X2, Z2 = 6, 6, 28, 26


def building(g, X1, Z1, X2, Z2):
    MX = (X1 + X2) // 2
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
                elif z == Z1 and y <= 4 and (X1 + 2 <= x <= MX - 3 or MX + 3 <= x <= X2 - 2): g.S(x, y, z, 'glass')      # 앞면 통유리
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
    g.sign(MX + 6, 1, Z1 - 3, 'north', ['§l포켓몬센터', '어서 오세요!', '', ''], wood='birch', standing=True)
    for x in (X2 - 3, X2 - 1):
        g.S(x, 0, Z1 - 1, 'grass_block', snowy=False); g.S(x, 1, Z1 - 1, 'rose_bush', half='lower'); g.S(x, 2, Z1 - 1, 'rose_bush', half='upper')
    # 실내: 빨간 카펫 길
    g.F(MX - 1, 1, Z1 + 1, MX + 1, 1, Z1 + 11, 'red_carpet')
    # 회복 카운터
    CZ = Z1 + 13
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

def center(L=None):
    g = Gym(W, H, D, seed=1717); r = g.r
    g.cut = 6
    for x in range(W):
        for z in range(D): g.S(x, 0, z, 'grass_block', snowy=False)
    # 앞마당 포장
    for x in range(W):
        for z in range(0, Z1):
            g.S(x, 0, z, 'polished_andesite' if (x + z) % 2 else 'smooth_stone')
    for z in range(0, Z1): g.S((X1 + X2) // 2, 0, z, 'red_concrete'); g.S((X1 + X2) // 2 - 1, 0, z, 'white_concrete'); g.S((X1 + X2) // 2 + 1, 0, z, 'white_concrete')
    # 앞마당 화단
    for x0 in (1, W - 5):
        for x in range(x0, x0 + 4):
            for z in range(1, 4):
                if x in (x0, x0 + 3) or z in (1, 3): g.S(x, 0, z, 'stone_bricks'); g.slab(x, 1, z, 'stone_brick')
                else: g.S(x, 0, z, 'grass_block', snowy=False); g.S(x, 1, z, r.choice(['red_tulip', 'pink_tulip', 'white_tulip', 'poppy']))
    # 가로등 · 벤치
    for x in (6, W - 7):
        g.S(x, 1, 1, 'stone_brick_wall'); g.F(x, 2, 1, x, 3, 1, 'spruce_fence'); g.lantern(x, 4, 1)
    for x0 in (8, W - 11):
        for x in range(x0, x0 + 3): g.stair(x, 1, 1, 'spruce', 'north')
    building(g, X1, Z1, X2, Z2)
    # 옆·뒤 생울타리와 나무
    for z in range(Z1 - 2, D):
        g.S(0, 1, z, 'oak_leaves', **LEAF); g.S(W - 1, 1, z, 'oak_leaves', **LEAF)
    for x in range(W): g.S(x, 1, D - 1, 'oak_leaves', **LEAF)
    for x, z in ((3, 10), (W - 4, 10), (3, 23), (W - 4, 23)):
        g.tree(x, 1, z, h=r.randint(5, 6), log='birch_log' if z < 20 else 'oak_log', leaves='birch_leaves' if z < 20 else 'oak_leaves', r=2.0)
    for _ in range(140):
        x, z = r.randint(1, W - 2), r.randint(Z1, D - 2)
        if g.G(x, 0, z) == 'grass_block' and g.air(x, 1, z) and g.air(x, 2, z):
            g.S(x, 1, z, r.choice(['short_grass'] * 5 + FLOWERS))
    return g
