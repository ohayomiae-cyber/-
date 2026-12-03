"""배틀타워 · 프리즘 철탑 스타일 (71×140×71, 48칸 조각 12개로 나눠 설치).

네 다리가 휘어 올라가는 철골 격자 탑. 다리 사이 아치, 모서리마다 빛나는 조명, 꼭대기 무지개 유리 프리즘.
  1층(y0)   로비 파빌리온
  2층(y28)  배틀홀 스카이   ┐ 아래 데크
  3층(y40)  배틀홀 포레스트 ┘ (지붕 y52 전망대)
  4층(y72)  배틀홀 프리즘   (위 데크)
  5층(y104) 타워 타이쿤 홀 + 프리즘 왕관
가운데 7×7 유리 계단통: 반 블록씩 오르는 나선 계단 + 가운데 물기둥 엘리베이터(로비 → 5층 직행).
"""
import math
from gymlib import Gym

W = D = 71
H = 140
CX, CZ = 35, 35
FLOORS = [0, 28, 40, 72, 104]                                       # 층 바닥 y
ROOMS = [(0, 11, 14), (28, 52, 13), (72, 84, 11), (104, 115, 9)]    # (바닥, 지붕, 반폭)
SHAFT_TOP = 104

POST, BRACE, LIGHT = 'iron_block', 'light_gray_concrete', 'sea_lantern'


def hw(y):
    """다리 바깥 모서리의 반폭 (아래는 넓게 휘고, 위는 곧게 좁아짐)."""
    if y <= 60: return 11 + 18 * (1 - y / 60) ** 1.6
    return 11 - 6 * (y - 60) / 44


def lt(y):
    return 6 - 3 * min(1, y / 60)


def room_half(y):
    for f, top, h in ROOMS:
        if f <= y <= top: return h
    return -1


def lattice(g):
    for y in range(1, SHAFT_TOP + 1):
        h, rh = hw(y), room_half(y)
        for x in range(W):
            for z in range(D):
                ax, az = abs(x - CX), abs(z - CZ)
                if max(ax, az) <= rh: continue                      # 방 안은 비움
                if y < 60:
                    lo = h - lt(y)
                    if not (lo - 0.5 <= ax <= h + 0.5 and lo - 0.5 <= az <= h + 0.5): continue
                    ex = ax <= lo + 0.5 or ax >= h - 0.5
                    ez = az <= lo + 0.5 or az >= h - 0.5
                    if not (ex or ez): continue
                    if ex and ez:
                        outer = ax >= h - 0.5 and az >= h - 0.5
                        g.S(x, y, z, LIGHT if outer and y % 5 == 0 else POST)
                    else:
                        u = az if ex else ax
                        outer_face = (ex and ax >= h - 0.5) or (ez and az >= h - 0.5)
                        if y % 10 == 0 or (outer_face and ((int(u) + y) % 10 == 0 or (int(u) - y) % 10 == 0)):
                            g.S(x, y, z, BRACE)
                else:
                    m = max(ax, az)
                    if not (h - 0.5 <= m <= h + 0.5): continue
                    if ax >= h - 0.5 and az >= h - 0.5:
                        g.S(x, y, z, LIGHT if y % 5 == 0 else POST)
                    else:
                        u = min(ax, az)
                        if y % 8 == 0 or (int(u) + y) % 8 == 0 or (int(u) - y) % 8 == 0: g.S(x, y, z, BRACE)


def arches(g):
    """다리 사이 네 면의 큰 아치."""
    span, ytop = 21, 22
    for side in range(4):
        for a in range(-span, span + 1):
            yc = int(ytop * math.sqrt(max(0, 1 - (a / span) ** 2)))
            for y in range(yc - 1, yc + 2):
                if y < 6: continue
                for off in (23, 24):
                    x, z = [(CX + a, CZ - off), (CX + a, CZ + off), (CX - off, CZ + a), (CX + off, CZ + a)][side]
                    if g.air(x, y, z): g.S(x, y, z, LIGHT if (a % 6 == 0 and y == yc + 1) else POST)


def room_box(g, f, top, h, glass, floor_mats, band='quartz_bricks'):
    for x in range(CX - h, CX + h + 1):
        for z in range(CZ - h, CZ + h + 1):
            ax, az = abs(x - CX), abs(z - CZ)
            edge = max(ax, az) == h
            g.S(x, f, z, band if edge else floor_mats[(x + z) % 2])
            g.S(x, top, z, band if edge else 'smooth_quartz')
            if edge:
                for y in range(f + 1, top):
                    g.S(x, y, z, POST if (ax == h and az == h) else (band if y == f + 1 else glass))


def deck(g, y, half):
    for x in range(CX - half, CX + half + 1):
        for z in range(CZ - half, CZ + half + 1):
            m = max(abs(x - CX), abs(z - CZ))
            if g.air(x, y, z) or g.G(x, y, z) in (BRACE, POST, LIGHT):
                g.S(x, y, z, 'smooth_stone' if m < half else POST)
            if m == half:
                if (x + z) % 6 == 0: g.S(x, y + 1, z, POST); g.lantern(x, y + 2, z)
                else: g.S(x, y + 1, z, 'iron_bars')


def side_field(g, y, x1, x2, z1, z2, surf, line):
    """x 방향으로 긴 필드 (트레이너가 동·서 끝에 섬)."""
    cx, cz = (x1 + x2) // 2, (z1 + z2) // 2
    for x in range(x1, x2 + 1):
        for z in range(z1, z2 + 1):
            if x in (x1, x2) or z in (z1, z2) or x == cx: g.S(x, y, z, line)
            else: g.S(x, y, z, surf[(x // 2 + z // 2) % len(surf)])
    rr = min(2.6, (z2 - z1) / 2 - 1.2)
    g.pokeball('xz', cx, y, cz, rr, rr + 1)
    for x in (x1 + 1, x2 - 1): g.S(x, y, cz, 'gold_block')


# ── 나선 계단 + 엘리베이터 ──
RING = ([(-2 + i, -2) for i in range(4)] + [(2, -2 + i) for i in range(4)] +
        [(2 - i, 2) for i in range(4)] + [(-2, 2 - i) for i in range(4)])     # 5×5 테두리 16칸, 시계 방향


def outward(dx, dz):
    if dz == -2: return 0, -1
    if dz == 2: return 0, 1
    return (1, 0) if dx == 2 else (-1, 0)


def core(g):
    last = 2 * SHAFT_TOP + 1
    exits = {f: RING[(2 * f + 1) % 16] for f in FLOORS[1:]}   # 위쪽 반 블록이 층 바닥 높이와 같은 칸
    for y in range(1, SHAFT_TOP + 3):
        for dx in range(-3, 4):
            for dz in range(-3, 4):
                m = max(abs(dx), abs(dz))
                if m == 3: g.S(CX + dx, y, CZ + dz, 'glass_pane')
                elif y <= SHAFT_TOP: g.S(CX + dx, y, CZ + dz, 'glass' if m == 1 else 'air')
    for i in range(2, last + 1):
        dx, dz = RING[i % 16]
        g.slab(CX + dx, i // 2, CZ + dz, 'smooth_stone', 'bottom' if i % 2 == 0 else 'top')
    for f, (dx, dz) in exits.items():                          # 층 출입구
        ox, oz = outward(dx, dz)
        x, z = CX + dx + ox, CZ + dz + oz
        g.S(x, f, z, 'smooth_stone'); g.S(x, f + 1, z, 'air'); g.S(x, f + 2, z, 'air')
        if g.air(x + ox, f, z + oz): g.S(x + ox, f, z + oz, 'smooth_stone')
    for y in (1, 2): g.S(CX, y, CZ - 3, 'air')                # 로비 입구 (북쪽)
    g.S(CX, 0, CZ, 'soul_sand')                                # 엘리베이터
    for y in range(1, SHAFT_TOP + 1): g.S(CX, y, CZ, 'bubble_column', drag=False)
    for y in (1, 2): g.sign(CX, y, CZ - 1, 'east', ['', '엘리베이터', '입구', ''], wood='birch')
    for dx in (-1, 0, 1):
        for dz in (-1, 0, 1):
            if dx or dz: g.S(CX + dx, SHAFT_TOP, CZ + dz, 'gold_block')
    return exits


def prism(g):
    """꼭대기 무지개 유리 프리즘 + 첨탑."""
    cy, base, top = 125, 116, 136
    colors = ['red', 'orange', 'yellow', 'lime', 'cyan', 'light_blue', 'blue', 'purple', 'magenta']
    for y in range(base, top + 1):
        r = 10 * (1 - (y - cy) / (top - cy + 0.5)) if y >= cy else 10 * (1 - (cy - y) / (cy - base + 0.5))
        r = max(0.6, r)
        band = colors[int((y - base) / (top - base + 1) * len(colors))]
        for x in range(CX - 11, CX + 12):
            for z in range(CZ - 11, CZ + 12):
                d = abs(x - CX) + abs(z - CZ)
                if d <= r + 0.4:
                    if d > r - 1.2: g.S(x, y, z, f'{band}_stained_glass')
                    elif d <= 1.2: g.S(x, y, z, 'sea_lantern')
    g.F(CX, top + 1, CZ, CX, H - 2, CZ, 'end_rod', facing='up')
    g.S(CX, H - 1, CZ, 'lightning_rod', facing='up', powered=False, waterlogged=False)


def tower(L=None):
    g = Gym(W, H, D, seed=1600, big=True); r = g.r
    g.cut = 8
    # ── 광장 ──
    for x in range(W):
        for z in range(D):
            ax, az = abs(x - CX), abs(z - CZ)
            g.S(x, 0, z, 'grass_block', snowy=False)
            if max(ax, az) <= 31: g.S(x, 0, z, 'polished_andesite' if (ax + az) % 4 else 'smooth_stone')
            if ax <= 3 or az <= 3: g.S(x, 0, z, 'white_concrete' if (ax + az) % 2 else 'light_gray_concrete')
    for x, z in ((4, 4), (66, 4), (4, 66), (66, 66)):
        g.tree(x, 1, z, h=5, log='birch_log', leaves='birch_leaves', r=2.2)
        for dx in range(-3, 4):
            for dz in range(-3, 4):
                if g.inb(x + dx, 1, z + dz) and g.air(x + dx, 1, z + dz) and g.G(x + dx, 0, z + dz) == 'grass_block' and r.random() < 0.3:
                    g.S(x + dx, 1, z + dz, r.choice(['cornflower', 'azure_bluet', 'oxeye_daisy', 'allium']))
    for x, z in ((CX - 6, 3), (CX + 6, 3), (CX - 6, 9), (CX + 6, 9)):
        g.F(x, 1, z, x, 4, z, 'iron_bars'); g.lantern(x, 5, z)
    for cx in (CX - 15, CX + 15):                                # 분수
        g.cyl(cx, 6, 3.4, 0, 1, 'quartz_bricks'); g.cyl(cx, 6, 2.4, 1, 1, 'water')
        g.F(cx, 1, 6, cx, 3, 6, 'quartz_pillar', axis='y'); g.S(cx, 4, 6, 'sea_lantern')

    # ── 철골 다리와 아치 ──
    lattice(g)
    arches(g)

    # ── 1층 로비 파빌리온 ──
    f, top, h = ROOMS[0]
    room_box(g, f, top, h, 'light_blue_stained_glass', ('white_concrete', 'light_gray_concrete'))
    for x in range(CX - 3, CX + 4):                              # 정문
        for y in range(1, 6): g.S(x, y, CZ - h, 'air')
    for x in range(CX - 4, CX + 5):                              # 차양
        for z in range(CZ - h - 4, CZ - h + 1): g.S(x, 6, z, 'white_concrete' if z > CZ - h - 4 else 'light_blue_concrete')
    for x in (CX - 4, CX + 4): g.F(x, 1, CZ - h - 4, x, 5, CZ - h - 4, 'quartz_pillar', axis='y')
    for x in range(CX - 11, CX + 12):
        for y in range(7, 11): g.S(x, y, CZ - h, 'white_concrete')
    g.text('BATTLE', CX + 11, 10, CZ - h, 'blue_concrete')
    g.S(CX - 6, 1, CZ - h - 1, 'quartz_block'); g.S(CX - 6, 2, CZ - h - 1, 'quartz_block')
    g.sign(CX - 6, 2, CZ - h - 2, 'north', ['§l배틀타워', '1층 로비', '2~4층 배틀홀', '5층 타이쿤'], wood='birch')
    for x0 in (CX - 10, CX + 5):                                 # 접수 카운터 2개
        for x in range(x0, x0 + 6):
            g.S(x, 1, CZ - 8, 'light_blue_concrete'); g.slab(x, 2, CZ - 8, 'smooth_quartz')
    g.sign(CX - 7, 1, CZ - 9, 'north', ['', '배틀 접수', '싱글·더블', ''], wood='birch')
    g.sign(CX + 8, 1, CZ - 9, 'north', ['', '렌탈 포켓몬', '대여 카운터', ''], wood='birch')
    for x in range(CX - 12, CX - 6): g.S(x, 1, CZ + 8, 'white_concrete')
    g.S(CX - 10, 2, CZ + 8, 'red_concrete'); g.S(CX - 8, 2, CZ + 8, 'red_concrete')
    g.sign(CX - 9, 1, CZ + 7, 'north', ['', '포켓몬 회복', '', ''], wood='birch')
    for x in range(CX + 7, CX + 13): g.S(x, 1, CZ + 8, 'iron_block')
    g.S(CX + 9, 2, CZ + 8, 'light_blue_stained_glass'); g.S(CX + 11, 2, CZ + 8, 'light_blue_stained_glass')
    g.sign(CX + 10, 1, CZ + 7, 'north', ['', 'PC', '박스 관리', ''], wood='birch')
    for z in range(CZ - 4, CZ + 5):                              # 기록판 (동쪽 벽 안쪽)
        for y in range(1, 6): g.S(CX + h - 1, y, z, 'black_concrete')
    g.sign(CX + h - 2, 3, CZ - 2, 'west', ['§l연승 기록', '1위 ???', '2위 ???', '3위 ???'], wood='dark_oak', glow=True, color='yellow')
    g.sign(CX + h - 2, 3, CZ + 2, 'west', ['§l층 안내', '2·3층 배틀홀', '4층 배틀홀', '5층 타이쿤'], wood='dark_oak', glow=True, color='aqua')
    for x, z in ((CX - 12, CZ - 12), (CX + 12, CZ - 12), (CX - 12, CZ + 12), (CX + 12, CZ + 12)):
        g.pot(x, 1, z, 'flowering_azalea_bush')
    for cx_, cz_ in ((CX - 8, CZ - 10), (CX + 8, CZ - 10), (CX - 8, CZ + 10), (CX + 8, CZ + 10)):
        g.chandelier(cx_, top - 1, cz_, drop=2, size=1, core='sea_lantern', ring='white_concrete')

    # ── 2·3층 배틀홀 (아래 데크) ──
    f, top, h = ROOMS[1]
    deck(g, f, 21)
    room_box(g, f, top, h, 'white_stained_glass', ('polished_andesite', 'smooth_stone'))
    for x in range(CX - h + 1, CX + h):                          # 3층 바닥
        for z in range(CZ - h + 1, CZ + h): g.S(x, 40, z, ('birch_planks', 'oak_planks')[(x + z) % 2])
    side_field(g, f, CX - 11, CX + 11, CZ - 12, CZ - 5, ['light_blue_concrete', 'white_concrete'], 'yellow_concrete')
    side_field(g, 40, CX - 11, CX + 11, CZ - 12, CZ - 5, ['moss_block', 'grass_block'], 'white_concrete')
    deck(g, top, h + 1)
    for fl, lines, wood in ((f, ['§l2층', '배틀홀', '스카이', ''], 'birch'), (40, ['§l3층', '배틀홀', '포레스트', ''], 'oak')):
        for x in range(CX - 10, CX + 10, 4):                     # 남쪽 관전석
            for z in range(CZ + 6, CZ + 12, 3):
                g.stair(x, fl + 1, z, 'quartz', 'south'); g.stair(x + 1, fl + 1, z, 'quartz', 'south')
        g.S(CX - 12, fl + 1, CZ - 9, 'white_concrete'); g.S(CX - 12, fl + 2, CZ - 9, 'white_concrete'); g.lantern(CX - 12, fl + 3, CZ - 9)
        g.sign(CX + 12, fl + 1, CZ - 9, 'west', lines, wood=wood, standing=True)
        for cx_, cz_ in ((CX - 7, CZ - 9), (CX + 7, CZ - 9), (CX - 7, CZ + 8), (CX + 7, CZ + 8)):
            g.chandelier(cx_, fl + 11, cz_, drop=2, size=1, core='sea_lantern', ring='iron_block')
    for x, z in ((CX - 11, CZ + 11), (CX + 11, CZ + 11)):
        g.pot(x, 41, z, 'flowering_azalea_bush'); g.pot(x, 29, z, 'flowering_azalea_bush')

    # ── 4층 배틀홀 (위 데크) ──
    f, top, h = ROOMS[2]
    deck(g, f, 15)
    room_box(g, f, top, h, 'light_blue_stained_glass', ('purpur_block', 'smooth_quartz'))
    side_field(g, f, CX - 9, CX + 9, CZ - 10, CZ - 5, ['purple_concrete', 'magenta_concrete'], 'white_concrete')
    deck(g, top, h + 1)
    g.sign(CX + 10, f + 1, CZ - 7, 'west', ['§l4층', '배틀홀', '프리즘', ''], wood='birch', standing=True)
    for cx_, cz_ in ((CX - 6, CZ - 7), (CX + 6, CZ - 7), (CX - 6, CZ + 7), (CX + 6, CZ + 7)):
        g.chandelier(cx_, top - 1, cz_, drop=2, size=1, core='sea_lantern', ring='iron_block')
    for x in range(CX - 8, CX + 9, 3): g.stair(x, f + 1, CZ + 9, 'quartz', 'south')

    # ── 5층 타워 타이쿤 홀 ──
    f, top, h = ROOMS[3]
    deck(g, f, h + 2)
    room_box(g, f, top, h, 'yellow_stained_glass', ('polished_blackstone', 'polished_blackstone_bricks'), band='gold_block')
    side_field(g, f, CX - 7, CX + 7, CZ - 8, CZ - 4, ['black_concrete', 'gray_concrete'], 'gold_block')
    g.F(CX - 4, f + 1, CZ + 5, CX + 4, f + 1, CZ + 8, 'gold_block')
    for x in range(CX - 4, CX + 5): g.stair(x, f + 1, CZ + 4, 'quartz', 'south')
    g.F(CX - 3, f + 2, CZ + 6, CX + 3, f + 2, CZ + 8, 'red_wool')
    g.stair(CX, f + 3, CZ + 7, 'quartz', 'south'); g.slab(CX - 1, f + 3, CZ + 7, 'smooth_quartz'); g.slab(CX + 1, f + 3, CZ + 7, 'smooth_quartz')
    g.F(CX - 1, f + 3, CZ + 8, CX + 1, f + 6, CZ + 8, 'gold_block'); g.S(CX, f + 7, CZ + 8, 'diamond_block')
    g.sign(CX - 3, f + 3, CZ + 6, 'north', ['§l배틀타워 5층', '타워 타이쿤', '최강의 도전자를', '기다린다'], wood='dark_oak', standing=True)
    g.sign(CX + 3, f + 3, CZ + 6, 'north', ['§l연승 달성 시', '타이쿤에게', '도전 가능', ''], wood='dark_oak', standing=True)
    prism(g)

    # ── 가운데 계단통 + 엘리베이터 (마지막에) ──
    core(g)
    g.sign(CX + 4, 1, CZ - 5, 'north', ['§l엘리베이터', '5층 직행', '물기둥 속으로', '걸어 들어가기'], wood='birch', standing=True)
    g.sign(CX - 4, 1, CZ - 5, 'north', ['§l나선 계단', '유리통 안에서', '시계 방향으로', '올라가기'], wood='birch', standing=True)
    return g
