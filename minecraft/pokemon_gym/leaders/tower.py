"""배틀타워 (63×128×63, 48칸 조각 12개로 나눠 설치).

1층 로비 · 2~9층 배틀룸 8개(층마다 다른 색) · 10층 타워 타이쿤 홀(유리 돔) · 첨탑.
계단: 뒤쪽 계단실, 두 줄(A: z44~45 동쪽으로 오름 / B: z41~42 서쪽으로 오름)을 층마다 번갈아 씀.
엘리베이터: 서쪽 뒤 (21, 44) 물기둥(소울 샌드 거품) → 1층에서 10층까지 직행.
"""
import math
from gymlib import Gym

W = D = 63
H = 128
CX, CZ = 31, 31
HALF, CHAM = 17, 28          # 팔각형: |dx|<=17, |dz|<=17, |dx|+|dz|<=28
LOBBY_H = 12
FH = 10
FLOORS = [LOBBY_H + FH * i for i in range(8)]   # 2~9층 바닥 y: 12, 22, ..., 82
TOP = LOBBY_H + FH * 8                           # 10층 바닥 y = 92
EX, EZ = 21, 44                                  # 엘리베이터 물기둥

THEMES = [  # 2~9층 배틀룸: (이름, 필드, 라인, 벽 포인트, 유리)
    ('그린 룸', ['moss_block', 'grass_block'], 'white_concrete', 'lime_concrete', 'lime_stained_glass'),
    ('샌드 룸', ['sandstone', 'smooth_sandstone'], 'orange_concrete', 'orange_terracotta', 'orange_stained_glass'),
    ('아이스 룸', ['packed_ice', 'snow_block'], 'light_blue_concrete', 'light_blue_concrete', 'light_blue_stained_glass'),
    ('볼케이노 룸', ['magma_block', 'blackstone'], 'red_concrete', 'red_nether_bricks', 'red_stained_glass'),
    ('사이킥 룸', ['purpur_block', 'purple_concrete'], 'magenta_concrete', 'purple_concrete', 'purple_stained_glass'),
    ('오션 룸', ['prismarine', 'dark_prismarine'], 'cyan_concrete', 'cyan_concrete', 'cyan_stained_glass'),
    ('나이트 룸', ['black_concrete', 'gray_concrete'], 'yellow_concrete', 'black_concrete', 'gray_stained_glass'),
    ('골드 룸', ['white_concrete', 'smooth_quartz'], 'gold_block', 'gold_block', 'yellow_stained_glass'),
]


def oct_in(x, z, m=0):
    dx, dz = abs(x - CX), abs(z - CZ)
    return dx <= HALF - m and dz <= HALF - m and dx + dz <= CHAM - m


def is_wall(x, z):
    return oct_in(x, z) and not oct_in(x, z, 2)


def is_corner(x, z):
    """팔각형 모서리 기둥 자리."""
    dx, dz = abs(x - CX), abs(z - CZ)
    return is_wall(x, z) and ((dx >= HALF - 1 and dz >= CHAM - HALF - 1) or (dz >= HALF - 1 and dx >= CHAM - HALF - 1)
                              or (dx >= HALF - 1 and dz <= 1) or (dz >= HALF - 1 and dx <= 1))


def slab_floor(g, y, mats, band='quartz_bricks'):
    for x in range(W):
        for z in range(D):
            if oct_in(x, z, 2): g.S(x, y, z, mats[(x + z) % 2] if isinstance(mats, (list, tuple)) else mats)
            elif oct_in(x, z): g.S(x, y, z, band)
            elif oct_in(x, z, -1): g.S(x, y, z, band)          # 바깥으로 튀어나온 띠


def curtain(g, y1, y2, glass, accent=None):
    """유리 커튼월 + 모서리 흰 기둥 + 2칸마다 세로 멀리언."""
    for x in range(W):
        for z in range(D):
            if not is_wall(x, z): continue
            outer = not oct_in(x, z, 1)
            for y in range(y1, y2 + 1):
                if is_corner(x, z): g.S(x, y, z, 'quartz_pillar', axis='y')
                elif not outer: continue
                elif (x + z) % 4 == 0: g.S(x, y, z, 'white_concrete')
                elif accent and y == y1: g.S(x, y, z, accent)
                else: g.S(x, y, z, glass)


def flight(g, b, n, lane, mat, fill):
    """b층 바닥에서 n단 오르는 계단. lane A: x(36-n+1)→36 동쪽으로, lane B: x36→(36-n+1) 서쪽으로."""
    zs = (44, 45) if lane == 'A' else (41, 42)
    face = 'east' if lane == 'A' else 'west'
    xs = [36 - n + 1 + i for i in range(n)] if lane == 'A' else [36 - i for i in range(n)]
    t = b + n
    for i, x in enumerate(xs):
        y = b + 1 + i
        for z in zs:
            for yy in range(b + 1, y): g.S(x, yy, z, fill)
            g.stair(x, y, z, mat, face)
            for yy in range(y + 1, y + 4):
                if yy == t and y + 2 < t: continue
                if yy <= t + 2: g.S(x, yy, z, 'air')
    # 위층 구멍 둘레 난간
    hole = [x for i, x in enumerate(xs) if b + 1 + i + 2 >= t and i < n - 1]
    zr = (43, 46) if lane == 'A' else (40, 43)
    for x in hole:
        for z in zr:
            if oct_in(x, z, 2) and g.air(x, t + 1, z): g.S(x, t + 1, z, 'glass_pane')
    endx = min(hole) - 1 if lane == 'A' else max(hole) + 1
    for z in range(zr[0], zr[1] + 1):
        if g.air(endx, t + 1, z): g.S(endx, t + 1, z, 'glass_pane')
    # 아래층 계단 옆 난간
    for i, x in enumerate(xs[:-1]):
        for z in zr:
            if oct_in(x, z, 2) and g.air(x, b + 2 + i, z): g.S(x, b + 2 + i, z, 'glass_pane')


def elevator(g):
    """1층 → 10층 물기둥 엘리베이터 (소울 샌드 위 위로 올리는 거품 기둥)."""
    g.S(EX, 0, EZ, 'soul_sand')
    for y in range(1, TOP + 1):
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                if dx or dz: g.S(EX + dx, y, EZ + dz, 'glass' if y < TOP else 'gold_block')
        g.S(EX, y, EZ, 'bubble_column', drag=False)
    # 1층 입구: 표지판 두 장이 물을 막고 사람은 지나감
    g.sign(EX, 1, EZ - 1, 'east', ['', '엘리베이터', '입구', ''], wood='birch')
    g.sign(EX, 2, EZ - 1, 'east', ['', '엘리베이터', '입구', ''], wood='birch')
    g.sign(EX, 1, EZ - 3, 'north', ['§l엘리베이터', '10층 직행', '물기둥 속으로', '걸어 들어가기'], wood='birch', standing=True)
    for y in (3, 4): g.S(EX, y, EZ - 1, 'glass')
    g.S(EX, 5, EZ - 1, 'sea_lantern')


def battle_floor(g, k, b):
    name, field, line, accent, glass = THEMES[k]
    slab_floor(g, b, ('polished_andesite', 'smooth_stone'))
    curtain(g, b + 1, b + FH - 1, glass, accent)
    g.field(22, 17, 40, 37, b, field, line=line, ball_r=2.6)
    # 관전석: 양옆 벤치
    for x, face in ((18, 'east'), (44, 'west')):
        for z in range(20, 35):
            if z % 5 == 2: g.pot(x, b + 1, z, 'azalea_bush') if g.air(x, b + 1, z) else None
            else: g.stair(x, b + 1, z, 'quartz', 'west' if face == 'east' else 'east')
    # 심판대
    g.S(20, b + 1, 27, 'white_concrete'); g.S(20, b + 2, 27, 'white_concrete'); g.lantern(20, b + 3, 27)
    # 앞쪽 전광판 (실내에서 읽히게 남쪽 면)
    for x in range(24, 39):
        for y in range(b + 4, b + 9): g.S(x, y, 16, 'black_concrete')
    num = str(k + 2)
    tw = g.text_width(num + 'F')
    g.text(num + 'F', CX - tw // 2, b + 8, 16, 'sea_lantern', face='south')
    g.S(31, b + 3, 16, 'black_concrete')
    g.sign(31, b + 3, 17, 'south', [f'§l{k + 2}층 {name}', f'{k * 7 + 1}~{k * 7 + 7}번째', '배틀', ''], wood='dark_oak')
    # 조명
    for cx_, cz_ in ((26, 22), (36, 22), (26, 32), (36, 32)):
        g.chandelier(cx_, b + FH - 1, cz_, drop=2, size=1, core='sea_lantern', ring='iron_block')
    # 모서리 화분
    for x, z in ((19, 18), (43, 18), (19, 38), (43, 38)):
        if g.air(x, b + 1, z): g.pot(x, b + 1, z, 'flowering_azalea_bush')



def tower(L=None):
    g = Gym(W, H, D, seed=1600, big=True); r = g.r
    g.cut = 8
    # ── 광장 ──
    for x in range(W):
        for z in range(D):
            g.S(x, 0, z, 'grass_block', snowy=False)
            if oct_in(x, z, -4): g.S(x, 0, z, 'polished_andesite' if (x + z) % 2 else 'smooth_stone')
    for z in range(0, 15):
        for x in range(27, 36): g.S(x, 0, z, 'light_blue_concrete' if x in (27, 35) else 'white_concrete')
    for cx in (12, 50):                                      # 분수 2개
        g.cyl(cx, 8, 3.4, 0, 1, 'quartz_bricks')
        g.cyl(cx, 8, 2.4, 1, 1, 'water')
        g.S(cx, 1, 8, 'quartz_pillar', axis='y'); g.S(cx, 2, 8, 'quartz_pillar', axis='y'); g.S(cx, 3, 8, 'sea_lantern')
    for x, z in ((4, 4), (58, 4), (4, 58), (58, 58), (4, 31), (58, 31)):
        g.tree(x, 1, z, h=5, log='birch_log', leaves='birch_leaves', r=2.2)
    for x in (24, 38):
        for z in (2, 8):
            g.F(x, 1, z, x, 4, z, 'iron_bars'); g.lantern(x, 5, z)
    for x, c in zip((19, 22, 40, 43), ('blue', 'light_blue', 'light_blue', 'blue')):
        g.F(x, 1, 6, x, 8, 6, 'iron_bars'); g.banner(x, 9, 6, 'north', c, [('stripe_center', 'white'), ('border', 'white')], wall=False)
    for x in range(W):                                       # 꽃 화단
        for z in range(D):
            if g.G(x, 0, z) == 'grass_block' and not oct_in(x, z, -6) and r.random() < 0.1 and g.air(x, 1, z):
                if not (26 <= x <= 36 and z < 15):
                    g.S(x, 1, z, r.choice(['cornflower', 'azure_bluet', 'oxeye_daisy', 'lily_of_the_valley', 'blue_orchid']))

    # ── 1층 로비 ──
    slab_floor(g, 0, ('white_concrete', 'light_gray_concrete'), band='polished_andesite')
    curtain(g, 1, LOBBY_H - 1, 'light_blue_stained_glass', 'white_concrete')
    for x in range(26, 37):                                  # 정문 (5칸 높이)
        for z in range(13, 17):
            for y in range(1, 6): g.S(x, y, z, 'air')
    for x in range(25, 38):                                  # 차양
        for z in range(10, 14): g.S(x, 6, z, 'white_concrete' if z > 10 else 'light_blue_concrete')
    for x in (25, 37): g.F(x, 1, 10, x, 5, 10, 'quartz_pillar', axis='y')
    for x in range(20, 43):                                  # 정면 글자 띠
        for y in range(7, 12):
            if is_wall(x, 14): g.S(x, y, 14, 'white_concrete')
    g.S(24, 1, 10, 'quartz_block'); g.S(24, 2, 10, 'quartz_block')
    g.sign(24, 2, 9, 'north', ['§l배틀타워', '2~9층 배틀룸', '10층 타워', '타이쿤 홀'], wood='birch')
    # 접수 카운터
    for x in range(24, 39):
        g.S(x, 1, 24, 'light_blue_concrete'); g.slab(x, 2, 24, 'smooth_quartz')
    g.F(24, 1, 25, 24, 1, 27, 'light_blue_concrete'); g.F(38, 1, 25, 38, 1, 27, 'light_blue_concrete')
    g.F(24, 1, 30, 38, 6, 30, 'white_concrete')               # 카운터 뒤 벽
    g.text('BT', CX + 3, 6, 30, 'light_blue_concrete')
    g.S(31, 1, 29, 'smooth_quartz_slab', type='bottom', waterlogged=False)
    for x, lines in ((27, ['', '배틀 접수', '싱글·더블', '배틀']), (31, ['§l배틀타워', '7연승마다', '다음 층으로', '']),
                     (35, ['', '렌탈 포켓몬', '대여 카운터', ''])):
        g.sign(x, 1, 23, 'north', lines, wood='birch')
    # 회복 / PC / 기록판 / 휴게 공간
    for x in range(16, 22): g.S(x, 1, 20, 'white_concrete')
    g.S(17, 2, 20, 'red_concrete'); g.S(19, 2, 20, 'red_concrete')
    g.sign(18, 1, 19, 'north', ['', '포켓몬 회복', '', ''], wood='birch')
    for x in range(41, 47): g.S(x, 1, 20, 'iron_block')
    for x in (42, 44): g.S(x, 2, 20, 'light_blue_stained_glass')
    g.sign(43, 1, 19, 'north', ['', 'PC', '박스 관리', ''], wood='birch')
    for z in range(33, 39):                                   # 연승 기록판 (서쪽 벽 안쪽)
        for y in range(1, 6): g.S(16, y, z, 'black_concrete')
    for z, lines in ((34, ['§l연승 기록', '1위 ???', '2위 ???', '3위 ???']), (37, ['§l오늘의 도전', '목표 49연승', '', ''])):
        g.sign(17, 3, z, 'east', lines, wood='dark_oak', glow=True, color='yellow')
    for x, z in ((43, 33), (43, 39), (19, 16), (43, 16)):
        if g.air(x, 1, z): g.pot(x, 1, z, 'flowering_azalea_bush')
    for z in range(34, 39): g.stair(45, 1, z, 'quartz', 'east')        # 소파
    g.table(42, 1, 36, 'birch')
    # 로비 바닥 중앙 문양
    g.pokeball('xz', CX, 0, 19, 2.6, 3.6)
    for cx_, cz_ in ((24, 19), (38, 19), (31, 36)):
        g.chandelier(cx_, LOBBY_H - 1, cz_, drop=3, size=1, core='sea_lantern', ring='white_concrete')

    # ── 2~9층 배틀룸 ──
    for k, b in enumerate(FLOORS): battle_floor(g, k, b)
    g.text('BATTLE', CX + 11, 11, 14, 'blue_concrete')
    g.text('TOWER', CX + 10, 18, 14, 'gold_block')

    # ── 10층 타워 타이쿤 홀 + 유리 돔 ──
    b = TOP
    slab_floor(g, b, ('polished_blackstone', 'polished_blackstone_bricks'), band='gold_block')
    curtain(g, b + 1, b + 11, 'yellow_stained_glass', 'gold_block')
    for x in range(W):                                        # 돔 받침 고리
        for z in range(D):
            if oct_in(x, z, -1) and not oct_in(x, z, 2): g.S(x, b + 12, z, 'gold_block')
            elif oct_in(x, z, 2): g.S(x, b + 12, z, 'white_concrete') if not oct_in(x, z, 5) else None
    for x in range(W):
        for z in range(D):
            if oct_in(x, z, 5) and not oct_in(x, z, 6): g.S(x, b + 12, z, 'quartz_bricks')
    # 돔: 금빛 갈비뼈 + 유리
    for x in range(CX - 13, CX + 14):
        for z in range(CZ - 13, CZ + 14):
            for y in range(b + 12, b + 27):
                dd = ((x - CX) / 12.5) ** 2 + ((y - b - 12) / 13.5) ** 2 + ((z - CZ) / 12.5) ** 2
                if 0.84 < dd <= 1.0:
                    rib = abs(x - CX) <= 0 or abs(z - CZ) <= 0 or abs(abs(x - CX) - abs(z - CZ)) <= 0
                    g.S(x, y, z, 'gold_block' if rib else 'light_blue_stained_glass')
    # 첨탑
    g.cone(CX, CZ, b + 25, 2.2, b + 33, 0.3, 'gold_block')
    g.S(CX, b + 30, CZ, 'sea_lantern')
    g.F(CX, b + 34, CZ, CX, H - 2, CZ, 'end_rod', facing='up')
    g.S(CX, H - 1, CZ, 'lightning_rod', facing='up', powered=False, waterlogged=False)
    # 타이쿤 필드와 왕좌
    g.field(22, 17, 40, 33, b, ['black_concrete', 'gray_concrete'], line='gold_block', ball_r=2.6)
    g.F(26, b + 1, 35, 36, b + 1, 39, 'gold_block')
    for x in range(26, 37): g.stair(x, b + 1, 34, 'quartz', 'south')
    g.F(27, b + 2, 36, 35, b + 2, 39, 'red_wool')
    g.stair(31, b + 3, 38, 'quartz', 'south'); g.slab(30, b + 3, 38, 'smooth_quartz'); g.slab(32, b + 3, 38, 'smooth_quartz')
    g.F(30, b + 3, 39, 32, b + 6, 39, 'gold_block'); g.S(31, b + 7, 39, 'diamond_block')
    for x in (27, 35): g.S(x, b + 3, 37, 'gold_block'); g.campfire(x, b + 4, 37)
    g.banner(31, b + 8, 39, 'north', 'yellow', [('triangles_top', 'blue'), ('circle', 'white'), ('border', 'blue')], wall=False)
    g.sign(29, b + 3, 36, 'north', ['§l배틀타워 10층', '타워 타이쿤', '최강의 도전자를', '기다린다'], wood='dark_oak', standing=True)
    g.sign(33, b + 3, 36, 'north', ['§l49연승 달성', '타이쿤에게', '도전 가능', ''], wood='dark_oak', standing=True)
    for x, z in ((20, 20), (42, 20), (20, 34), (42, 34)):
        g.F(x, b + 1, z, x, b + 5, z, 'quartz_pillar', axis='y'); g.S(x, b + 6, z, 'gold_block'); g.lantern(x, b + 7, z)

    # ── 계단 + 엘리베이터 (바닥을 다 깐 뒤) ──
    flight(g, 0, LOBBY_H, 'A', 'quartz', 'white_concrete')
    for k, b in enumerate(FLOORS):
        flight(g, b, FH, 'B' if k % 2 == 0 else 'A', 'quartz', 'white_concrete')
    elevator(g)
    for k, b in enumerate([0] + FLOORS):                      # 층마다 계단·엘리베이터 안내
        lane = 'A' if (k == 0 or (k - 1) % 2 == 1) else 'B'
        sx, sz = (26, 43) if lane == 'A' else (37, 40)
        nxt = f'{k + 2}층' if k < 8 else '10층 타이쿤'
        if g.air(sx, b + 1, sz):
            g.sign(sx, b + 1, sz, 'north', ['§l↑ 계단', nxt, '', ''], wood='birch', standing=True)
    # 10층 엘리베이터 도착 표시
    g.sign(EX, TOP + 1, EZ - 2, 'south', ['§l엘리베이터', '도착: 10층', '내려갈 때는', '계단으로'], wood='birch', standing=True)
    return g
