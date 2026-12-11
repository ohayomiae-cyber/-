"""포켓몬 리그 콜로세움 (대형, 95×64×95, 5층).

1층 비주기(땅) · 2층 야청(물) · 3층 풍란(비행) · 4층 월로(노말) · 옥상 챔피언 경기장.
구조물 블록 한도(48칸)를 넘기 때문에 build_all 에서 48칸 조각 8개로 나눠 저장하고,
데이터팩 함수가 조각을 이어 붙여 설치한다.

계단 (3칸 폭, 12단):
  1·3층: 동쪽 x82~84, z41 → z52 (남쪽으로 오름)
  2·4층: 서쪽 x10~12, z52 → z41 (북쪽으로 오름)
"""
import math
from gymlib import Gym, FONT

W = D = 95
H = 64
CX, CZ, R = 47, 47, 45.5          # 원형 외벽 중심과 반지름
FH = 12                            # 층 높이 (바닥 y = 12k)
ROOF = 48                          # 옥상 바닥 y

# 경기장 배치 (층 공통)
FX1, FX2, FZ1, FZ2 = 35, 59, 27, 59      # 배틀 필드
DZ = 61                                  # 사천왕 단상 앞줄 z

ELITE = [
    dict(name='비주기', type='땅', badge='대지의 증표', candy='XL ×2', title='대지의 방',
         wall='packed_mud', pil=('mud_bricks', {}), band='smooth_red_sandstone', glass='orange_stained_glass',
         floor=('smooth_sandstone', 'cut_sandstone'), field=['coarse_dirt', 'packed_mud', 'coarse_dirt', 'rooted_dirt'],
         line='smooth_sandstone', seat='sandstone', fill='cut_sandstone', banner=('orange', 'brown'), wood='jungle',
         statue='packed_mud'),
    dict(name='야청', type='물', badge='해류의 증표', candy='XL ×2', title='해류의 방',
         wall='prismarine', pil=('dark_prismarine', {}), band='sea_lantern', glass='blue_stained_glass',
         floor=('prismarine_bricks', 'dark_prismarine'), field=['prismarine', 'prismarine_bricks'],
         line='light_blue_concrete', seat='prismarine_brick', fill='prismarine_bricks', banner=('blue', 'cyan'), wood='warped',
         statue='prismarine_bricks'),
    dict(name='풍란', type='비행', badge='창공의 증표', candy='XL ×2', title='창공의 방',
         wall='white_concrete', pil=('calcite', {}), band='light_blue_concrete', glass='light_blue_stained_glass',
         floor=('white_concrete', 'light_blue_concrete'), field=['light_blue_concrete', 'light_blue_concrete', 'white_concrete'],
         line='yellow_concrete', seat='quartz', fill='quartz_block', banner=('light_blue', 'white'), wood='birch',
         statue='light_blue_concrete'),
    dict(name='월로', type='노말', badge='기원의 증표', candy='XL ×3', title='기원의 방',
         wall='white_terracotta', pil=('stripped_oak_log', {'axis': 'y'}), band='oak_planks', glass='white_stained_glass',
         floor=('oak_planks', 'birch_planks'), field=['grass_block'], line='white_concrete', seat='oak', fill='oak_planks',
         banner=('white', 'red'), wood='oak', statue='white_concrete'),
]


def polar(x, z):
    return math.hypot(x - CX, z - CZ), math.degrees(math.atan2(z - CZ, x - CX)) % 360


def inside(x, z, m=1.5):
    return polar(x, z)[0] <= R - m


def ring(lo, hi):
    """lo < d <= hi 인 (x, z, d, 각도) 모두."""
    for x in range(W):
        for z in range(D):
            d, a = polar(x, z)
            if lo < d <= hi: yield x, z, d, a


def stair_cells(k):
    """(계단 x 세 칸, i번째 단의 z, 오르는 방향)"""
    if k % 2 == 0: return (82, 83, 84), [41 + i for i in range(12)], 'south'
    return (10, 11, 12), [52 - i for i in range(12)], 'north'


def keep_clear(x, z):
    """계단 둘레와 통로 자리: 장식을 두지 않는다."""
    if (x <= 15 or x >= 79) and 37 <= z <= 57: return True
    if 44 <= x <= 50 and z <= 26: return True        # 정문 → 경기장 통로
    return False


def text2(g, s, xr, ytop, z, n, sc=2):
    """북쪽에서 읽는 큰 글자 (sc배). xr = 오른쪽 끝(북쪽에서 볼 때 왼쪽 시작) x."""
    cx = xr
    for ch in s.upper():
        gl = FONT.get(ch, FONT[' '])
        for r_, row in enumerate(gl):
            for c, v in enumerate(row):
                if v == '#':
                    for a in range(sc):
                        for b in range(sc): g.S(cx - c * sc - a, ytop - r_ * sc - b, z, n)
        cx -= (len(gl[0]) + 1) * sc


def facade(g, b, T):
    """한 층 외벽: 아치 창 + 바깥 기둥 + 돌림띠."""
    N = 48
    for x, z, d, a in ring(R - 1.3, R + 1.3):
        f = (a / 360 * N) % 1.0
        pier = f < 0.2
        if d <= R + 0.35:
            for y in range(b + 1, b + FH):
                if y in (b + 1, b + FH - 1): g.S(x, y, z, T['band'])
                elif pier: g.S(x, y, z, T['pil'][0], **T['pil'][1])
                else:
                    mid = abs(f - 0.6) / 0.4              # 0(가운데) ~ 1(가장자리)
                    top = b + 9 - int(round(mid * mid * 3))
                    g.S(x, y, z, T['glass'] if b + 3 <= y <= top else T['wall'])
        elif pier:                                       # 바깥으로 튀어나온 기둥
            for y in range(b + 1, b + FH): g.S(x, y, z, T['pil'][0], **T['pil'][1])
        g.S(x, b + FH, z, 'quartz_bricks')                # 층 사이 돌림띠


def floor_disc(g, y, mats):
    for x in range(W):
        for z in range(D):
            if inside(x, z, 1.0): g.S(x, y, z, mats[(x + z) % 2])


def build_stair(g, k, T):
    """k층 → 위층 계단. 12단, 마지막 단이 위층 바닥 높이."""
    b = k * FH
    t = b + FH
    xs, zs, face = stair_cells(k)
    for i, z in enumerate(zs):
        y = b + 1 + i
        for x in xs:
            for yy in range(b + 1, y): g.S(x, yy, z, T['fill'])
            g.stair(x, y, z, T['seat'], face)
            for yy in range(y + 1, y + 4):
                if yy == t and i < 8: continue
                if yy <= t + 2: g.S(x, yy, z, 'air')
    for i, z in enumerate(zs[:11]):                    # 아래층 계단 옆 난간
        for x in (xs[0] - 1, xs[-1] + 1):
            if inside(x, z, 1.3) and g.air(x, b + 2 + i, z): g.S(x, b + 2 + i, z, 'glass_pane')
    hole = zs[8:11]                                    # 위층 구멍 둘레 난간
    for z in hole:
        for x in (xs[0] - 1, xs[-1] + 1):
            if inside(x, z, 1.3): g.S(x, t + 1, z, 'glass_pane')
    endz = hole[0] - 1 if face == 'south' else hole[0] + 1
    for x in range(xs[0] - 1, xs[-1] + 2):
        if inside(x, endz, 1.3): g.S(x, t + 1, endz, 'glass_pane')
    nxt = f"{k + 2}층 {ELITE[k + 1]['name']}" if k < 3 else '옥상 챔피언'
    sz = zs[0] - 2 if face == 'south' else zs[0] + 2
    g.sign(xs[1], b + 1, sz, 'north' if face == 'south' else 'south', ['§l↑ 위층으로', nxt, '', ''],
           wood=T['wood'], standing=True)


def leader_dais(g, b, T, k):
    g.F(39, b + 1, DZ + 1, 55, b + 1, DZ + 7, T['fill'])
    g.F(41, b + 2, DZ + 3, 53, b + 2, DZ + 7, T['fill'])
    for x in range(39, 56): g.stair(x, b + 1, DZ, T['seat'], 'south')
    for x in range(41, 54): g.stair(x, b + 2, DZ + 2, T['seat'], 'south')
    g.stair(47, b + 3, DZ + 6, 'quartz', 'south')
    g.slab(46, b + 3, DZ + 6, 'smooth_quartz'); g.slab(48, b + 3, DZ + 6, 'smooth_quartz')
    g.F(46, b + 3, DZ + 7, 48, b + 5, DZ + 7, 'gold_block'); g.S(47, b + 6, DZ + 7, 'gold_block')
    g.banner(47, b + 7, DZ + 7, 'north', T['banner'][0], [('rhombus', T['banner'][1]), ('border', T['banner'][1])], wall=False)
    for x in (42, 52):
        g.F(x, b + 3, DZ + 5, x, b + 5, DZ + 5, T['pil'][0], **T['pil'][1]); g.lantern(x, b + 6, DZ + 5)
    for x in (40, 54):
        g.banner(x, b + 2, DZ + 2, 'north', T['banner'][0], [('triangles_bottom', T['banner'][1]), ('border', T['banner'][1])], wall=False)
    g.sign(45, b + 3, DZ + 4, 'north', [f"§l사천왕 {T['name']}", f"{T['type']} 타입", 'Lv.100', T['badge']],
           wood=T['wood'], standing=True)
    g.sign(49, b + 3, DZ + 4, 'north', [f"§l{k + 1}층", T['title'], '승리 보상', f"사탕 {T['candy']}"],
           wood=T['wood'], standing=True)


def ok(g, x, y, z, m=2.0):
    return inside(x, z, m) and not keep_clear(x, z) and g.air(x, y, z)


def scatter(g, n, y, fn, zone, tries=400):
    """zone(x,z) 가 참인 빈 칸에 fn(x,y,z) 를 n번."""
    r = g.r; done = 0
    for _ in range(tries):
        x, z = r.randint(3, W - 4), r.randint(3, D - 4)
        if zone(x, z) and ok(g, x, y, z) and ok(g, x, y + 1, z):
            fn(x, y, z); done += 1
            if done >= n: break


def corridor(x, z):
    """관중석 바깥 고리 통로."""
    d = polar(x, z)[0]
    return d > 29 and not (FX1 - 12 <= x <= FX2 + 12 and FZ1 - 9 <= z <= FZ2 + 10)


def back(x, z):
    return z >= DZ + 10


# ── 층별 장식 ──
def deco_ground(g, b, T):
    r = g.r

    def pillar(x, y, z):                              # 바닥~천장 종유석 기둥
        h = r.randint(2, 4)
        g.F(x, y, z, x, y + h - 1, z, 'dripstone_block'); g.dripstone(x, y + h, z, r.randint(2, 4), up=True)
        g.F(x, b + FH - 1, z, x, b + FH - 2, z, 'dripstone_block'); g.dripstone(x, b + FH - 3, z, r.randint(2, 4), up=False)
    scatter(g, 14, b + 1, pillar, corridor)
    scatter(g, 10, b + 1, lambda x, y, z: g.boulder(x, y, z, r.uniform(1.2, 2.0),
            mats=('packed_mud', 'mud_bricks', 'coarse_dirt', 'terracotta')), corridor)
    for x in range(W):                                 # 모래 둔덕 + 마른 덤불
        for z in range(D):
            if (corridor(x, z) or back(x, z)) and ok(g, x, b + 1, z) and g.G(x, b, z) in T['floor']:
                v = math.sin(x * 0.35) + math.cos(z * 0.3)
                if v > 1.1:
                    g.S(x, b, z, 'sand')
                    if r.random() < 0.12: g.S(x, b + 1, z, 'dead_bush')
                elif r.random() < 0.04: g.S(x, b, z, 'coarse_dirt')
    # 뒤쪽: 화석 (뼈 블록 척추 + 갈비뼈 + 머리)
    zf = 78
    for x in range(36, 59):
        y = b + 2 + int(round(1.5 * math.sin((x - 36) / 22 * math.pi)))
        g.F(x, b + 1, zf, x, y - 1, zf, 'cut_sandstone') if x % 6 == 0 else None
        g.S(x, y, zf, 'bone_block', axis='x')
        if 40 <= x <= 54 and x % 2 == 0:
            for dz in (-1, 1):
                for j in range(1, 4):
                    g.S(x, y + (1 if j < 3 else 0), zf + dz * j, 'bone_block', axis='z')   # 갈비뼈가 척추에 붙어 휘어 내려옴
    g.F(58, b + 2, zf - 1, 61, b + 4, zf + 1, 'bone_block', axis='x')
    g.S(61, b + 3, zf, 'coal_block'); g.F(59, b + 2, zf - 1, 61, b + 2, zf - 1, 'air')
    g.sign(47, b + 1, zf - 4, 'north', ['§l고대의 화석', '땅의 힘이', '깃든 뼈', ''], wood=T['wood'], standing=True)
    for x, z, d, a in ring(R - 1.3, R + 0.35):        # 벽 지층 무늬
        for y, m in ((b + 2, 'terracotta'), (b + 10, 'terracotta')):
            if g.G(x, y, z) == T['wall']: g.S(x, y, z, m)


def deco_flying(g, b, T):
    r = g.r
    scatter(g, 22, b + 8, lambda x, y, z: g.ell(x, y + r.randint(0, 2), z, r.uniform(2.5, 4), 0.9, r.uniform(1.6, 2.6),
            'white_wool', noise=0.2, mode='air_only'), lambda x, z: corridor(x, z) or back(x, z))

    def windmill(x, y, z):
        g.F(x, y, z, x, y + 6, z, 'birch_fence')
        for j in range(1, 4):
            for dx, dz in ((j, 0), (-j, 0), (0, j), (0, -j)):
                g.S(x + dx, y + 7, z + dz, 'white_wool' if j < 3 else 'light_blue_wool')
        g.S(x, y + 7, z, 'yellow_concrete')
    scatter(g, 6, b + 1, windmill, corridor)
    scatter(g, 12, b + 1, lambda x, y, z: (g.S(x, y, z, 'birch_fence'), g.S(x, y + 1, z, 'birch_fence'),
            g.banner(x, y + 2, z, 'north', 'light_blue', [('triangles_bottom', 'white'), ('border', 'white')], wall=False)), corridor)
    # 뒤쪽: 커다란 새 둥지와 알
    cx, cz = 47, 79
    for x, z, d, a in ring(0, 99):
        dd = math.hypot(x - cx, z - cz)
        if dd <= 7.5:
            g.S(x, b + 1, z, 'hay_block', axis='y' if dd < 5 else 'x')
            if 5.2 < dd <= 7.5: g.S(x, b + 2, z, 'hay_block', axis='y')
            if 6.3 < dd <= 7.5: g.S(x, b + 3, z, 'oak_leaves', persistent=True, distance=1, waterlogged=False)
    for x, z in ((46, 78), (48, 80), (49, 77)):
        g.S(x, b + 2, z, 'white_concrete'); g.S(x, b + 3, z, 'white_concrete' if x != 48 else 'light_blue_concrete')
    for x, z, d, a in ring(R - 1.3, R + 0.35):        # 벽 위쪽 하늘색 줄
        if g.G(x, b + 10, z) == T['wall']: g.S(x, b + 10, z, 'light_blue_concrete')


def deco_water(g, b, T):
    r = g.r
    for x0, x1 in ((28, 44), (50, 66)):               # 뒤쪽 산호 수조 2개
        z0, z1 = 72, 84
        g.walls(x0, z0, x1, z1, b + 1, b + 2, 'dark_prismarine')
        for x in range(x0 + 1, x1):
            for z in range(z0 + 1, z1):
                g.S(x, b, z, r.choice(['sand', 'sand', 'brain_coral_block', 'tube_coral_block', 'fire_coral_block',
                                       'horn_coral_block', 'bubble_coral_block']))
                g.S(x, b + 1, z, 'water', level=0); g.S(x, b + 2, z, 'water', level=0)
                if r.random() < 0.15 and g.G(x, b, z) == 'sand': g.S(x, b + 1, z, 'seagrass')
        for x in range(x0 + 2, x1, 4): g.S(x, b, z0 + 1, 'sea_lantern')

    def tank(x, y, z):                                 # 원통 수조
        for dx in range(-3, 4):
            for dz in range(-3, 4):
                dd = math.hypot(dx, dz)
                if dd > 3.2: continue
                g.S(x + dx, y - 1, z + dz, 'sea_lantern' if dd < 1 else 'dark_prismarine')
                for yy in range(y, y + 9):
                    if dd > 2.2: g.S(x + dx, yy, z + dz, 'glass')
                    else: g.S(x + dx, yy, z + dz, 'water', level=0)
                g.S(x + dx, y + 9, z + dz, 'dark_prismarine')
        g.S(x, y, z, 'tube_coral_block'); g.S(x + 1, y, z, 'brain_coral_block')
    for x, z in ((24, 18), (70, 18), (22, 74), (72, 74)):
        if inside(x, z, 6): tank(x, b + 1, z)
    scatter(g, 12, b + 1, lambda x, y, z: (g.F(x, y, z, x, y + 9, z, 'prismarine_bricks'), g.S(x, y + 4, z, 'sea_lantern'),
            g.S(x, y + 8, z, 'sea_lantern')), corridor)
    g.seal_mat = 'dark_prismarine'


def deco_normal(g, b, T):
    r = g.r

    def planter(x, y, z):
        g.walls(x - 2, z - 2, x + 2, z + 2, y, y, 'stripped_oak_log', axis='y')
        for dx in range(-1, 2):
            for dz in range(-1, 2): g.S(x + dx, y, z + dz, 'grass_block', snowy=False)
        g.tree(x, y + 1, z, h=5, r=2.2)
    for x, z in ((24, 30), (70, 30), (24, 64), (70, 64), (30, 80), (64, 80)):
        if inside(x, z, 4): planter(x, b + 1, z)
    scatter(g, 10, b + 1, lambda x, y, z: (g.S(x, y, z, 'quartz_pillar', axis='y'), g.S(x, y + 1, z, 'quartz_pillar', axis='y'),
            g.S(x, y + 2, z, 'gold_block'), g.S(x, y + 3, z, 'lantern', hanging=False, waterlogged=False)), corridor)
    # 뒤쪽: 기원의 금빛 고리
    cx, cy, cz = 47, b + 6, 80
    for a in range(0, 360, 4):
        x, y = round(cx + 4.6 * math.cos(math.radians(a))), round(cy + 4.6 * math.sin(math.radians(a)))
        g.S(x, y, cz, 'gold_block')
    for a in range(0, 360, 30):
        x, y = round(cx + 5.6 * math.cos(math.radians(a))), round(cy + 5.6 * math.sin(math.radians(a)))
        g.S(x, y, cz, ['emerald_block', 'diamond_block', 'redstone_block', 'lapis_block'][(a // 30) % 4])
    g.F(44, b + 1, cz, 50, b + 1, cz, 'quartz_block')
    g.sign(47, b + 1, cz - 3, 'north', ['§l기원의 고리', '모든 포켓몬의', '시작', ''], wood='oak', standing=True)
    for x in range(36, 59):                           # 책장 벽
        for y in range(b + 1, b + 4):
            if inside(x, 87, 1.2) and g.air(x, y, 87): g.S(x, y, 87, 'bookshelf')


DECO = [deco_ground, deco_water, deco_flying, deco_normal]


def crown(g, cx, y, cz):
    g.disc(cx, y - 1, cz, 3.4, 'red_wool')
    for a in range(0, 360, 15):
        x, z = round(cx + 3.4 * math.cos(math.radians(a))), round(cz + 3.4 * math.sin(math.radians(a)))
        g.S(x, y, z, 'gold_block')
        if (a // 15) % 3 == 0:
            g.S(x, y + 1, z, 'gold_block'); g.S(x, y + 2, z, ['diamond_block', 'emerald_block', 'redstone_block', 'lapis_block'][(a // 45) % 4])


def league(L=None):
    g = Gym(W, H, D, seed=1500, big=True); r = g.r
    g.cut = 6
    # ── 바깥 광장 ──
    for x in range(W):
        for z in range(D):
            d, _ = polar(x, z)
            if d <= R + 3.5: g.S(x, 0, z, 'polished_andesite' if int(d) % 4 else 'stone_bricks')
            else: g.S(x, 0, z, 'grass_block', snowy=False)
    for cx, cz in ((6, 6), (88, 6), (6, 88), (88, 88)):
        for x in range(cx - 6, cx + 7):
            for z in range(cz - 6, cz + 7):
                if g.inb(x, 1, z) and g.G(x, 0, z) == 'grass_block' and r.random() < 0.4:
                    g.S(x, 1, z, r.choice(['poppy', 'dandelion', 'cornflower', 'azure_bluet', 'oxeye_daisy']))
        g.tree(cx, 1, cz, h=6, r=2.6)
    for x, z in ((14, 14), (80, 14), (14, 80), (80, 80), (47, 92)):
        if g.inb(x, 1, z): g.F(x, 1, z, x, 6, z, 'polished_blackstone_wall'); g.lantern(x, 7, z)
    flags = [('orange', 'brown'), ('blue', 'cyan'), ('light_blue', 'white'), ('white', 'red')]
    for (c1, c2), x in zip(flags, (6, 13, 81, 88)):
        g.F(x, 1, 2, x, 10, 2, 'iron_bars')
        g.banner(x, 11, 2, 'north', c1, [('rhombus', c2), ('border', c2)], wall=False)

    # ── 1~4층 사천왕 ──
    for k, T in enumerate(ELITE):
        b = k * FH
        floor_disc(g, b, T['floor'])
        facade(g, b, T)
        g.field(FX1, FZ1, FX2, FZ2, b, T['field'], line=T['line'], ball_r=3.6)
        g.stands('z', FZ1, FZ2, FX1 - 2, -1, 5, T['seat'], T['fill'], y0=b + 1, aisle_every=8)
        g.stands('z', FZ1, FZ2, FX2 + 2, 1, 5, T['seat'], T['fill'], y0=b + 1, aisle_every=8)
        if k > 0:
            g.stands('x', FX1, FX2, FZ1 - 2, -1, 4, T['seat'], T['fill'], y0=b + 1, aisle_every=8)
        leader_dais(g, b, T, k)
        for cx_, cz_ in ((47, 33), (47, 53), (38, 43), (56, 43)):
            g.chandelier(cx_, b + FH - 1, cz_, drop=3, size=1, core='sea_lantern', ring=T['fill'])
        DECO[k](g, b, T)

    # ── 1층 정문: 게이트하우스 + 로비 ──
    GX1, GX2 = 22, 72
    for x in range(GX1, GX2 + 1):
        for z in range(0, 9):
            for y in range(1, 25):
                if g.air(x, y, z) or polar(x, z)[0] > R - 1.3:
                    g.S(x, y, z, 'polished_blackstone_bricks' if y in (1, 24) else 'quartz_bricks')
        if (x - GX1) % 2 == 0: g.S(x, 25, 0, 'gold_block')
    for x in (GX1, GX2):
        for z in range(0, 9): g.S(x, 25, z, 'gold_block')
    for x in (GX1, GX1 + 4, GX2 - 4, GX2):
        g.F(x, 1, 0, x, 23, 0, 'quartz_pillar', axis='y')
    for z in range(0, 14):
        for x in range(40, 55):
            for y in range(1, 12):                     # y12는 2층 바닥이라 남김
                if ((x - 47) / 5.6) ** 2 + ((y - 0.5) / 11.5) ** 2 <= 1: g.S(x, y, z, 'air')
    for x in range(39, 56):
        for y in range(1, 14):
            e = ((x - 47) / 6.6) ** 2 + ((y - 0.5) / 12.6) ** 2
            if 1 < e <= 1.35 and g.G(x, y, 0) != 'air': g.S(x, y, 0, 'gold_block')
    text2(g, 'LEAGUE', 47 + 23, 23, 0, 'gold_block')
    for x in (28, 34, 60, 66):
        g.F(x, 4, 0, x, 11, 0, 'red_stained_glass')
    g.sign(37, 2, 0, 'north', ['§l포켓몬 리그', '1~4층 사천왕', '옥상 챔피언', '도전권 필요'], wood='dark_oak')
    g.sign(57, 2, 0, 'north', ['§l포켓몬 리그', '사천왕 4명을', '이기면 옥상', '챔피언에게'], wood='dark_oak')
    for x in range(44, 51):
        for z in range(0, FZ1): g.S(x, 0, z, 'red_wool' if 45 <= x <= 49 else 'gold_block')
    # 로비: 회복 카운터 / PC / 사천왕 석상 / 안내판
    for x in range(27, 37): g.S(x, 1, 16, 'quartz_block')
    for x in (29, 31, 33): g.S(x, 2, 16, 'red_concrete')
    for x in (30, 32, 34): g.S(x, 2, 16, 'white_concrete')
    for x in range(58, 68): g.S(x, 1, 16, 'iron_block')
    for x in (60, 63, 66): g.S(x, 2, 16, 'light_blue_stained_glass')
    g.sign(31, 1, 15, 'north', ['', '회복 카운터', '도전 전에', '회복하세요'], wood='birch')
    g.sign(33, 1, 15, 'north', ['§l층 안내', '1층 비주기 땅', '2층 야청 물', '3층 풍란 비행'], wood='birch')
    g.sign(61, 1, 15, 'north', ['§l층 안내', '4층 월로 노말', '옥상 챔피언', '계단은 양옆'], wood='birch')
    g.sign(63, 1, 15, 'north', ['§l보상', '사천왕 4명 격파', '마스터볼 ×1', '+ 챔피언 도전'], wood='birch')
    for i, (T, (x, z)) in enumerate(zip(ELITE, ((40, 12), (54, 12), (40, 21), (54, 21)))):
        g.F(x - 1, 1, z - 1, x + 1, 1, z + 1, 'polished_blackstone_bricks')
        g.F(x, 2, z, x, 4, z, T['statue']); g.S(x, 5, z, 'gold_block')
        g.banner(x, 6, z, 'north', T['banner'][0], [('rhombus', T['banner'][1]), ('border', T['banner'][1])], wall=False)
        sx = x + (1 if x < 47 else -1)
        g.sign(sx, 2, z - 1, 'north', [f"§l{i + 1}층", f"{T['name']}", f"{T['type']} 타입", ''], wood=T['wood'], standing=True)

    # ── 옥상 챔피언 경기장 ──
    b = ROOF
    floor_disc(g, b, ('polished_blackstone_bricks', 'polished_blackstone'))
    for x, z, d, a in ring(R - 1.3, R + 0.35): g.S(x, b, z, 'polished_blackstone_bricks')
    RX1, RX2, RZ1, RZ2 = 33, 61, 25, 57
    g.field(RX1, RZ1, RX2, RZ2, b, lambda x, y, z: ('black_concrete' if (x // 3 + z // 3) % 2 else 'gray_concrete', {}),
            line='gold_block', ball_r=4.6)
    for x, z, d, a in ring(27, R - 1.25):            # 원형 관중석
        if z >= RZ2 + 1 and 28 <= x <= 66: continue      # 챔피언 단상 뒤
        if x <= 27 and 30 <= z <= 52: continue           # 서쪽 계단 도착 광장
        tier = min(9, int((d - 27) / 1.9))
        aisle = int(a) % 30 < 3
        for y in range(b + 1, b + 1 + tier): g.S(x, y, z, 'polished_blackstone_bricks')
        dx, dz = x - CX, z - CZ
        face = ('east' if dx > 0 else 'west') if abs(dx) > abs(dz) else ('south' if dz > 0 else 'north')
        g.stair(x, b + 1 + tier, z, 'quartz' if aisle else 'red_nether_brick', face)
    for x, z, d, a in ring(R - 1.25, R + 0.35):       # 난간 벽
        for y in range(b + 1, b + 11): g.S(x, y, z, 'gold_block' if y == b + 10 else 'polished_blackstone_bricks')
    for x, z, d, a in ring(R + 0.35, R + 1.3):
        if (a / 360 * 48) % 1.0 < 0.2: g.F(x, b + 1, z, x, b + 11, z, 'polished_blackstone_bricks')
    for i, a in enumerate(range(7, 360, 15)):         # 깃발
        x, z = round(CX + (R - 0.6) * math.cos(math.radians(a))), round(CZ + (R - 0.6) * math.sin(math.radians(a)))
        g.F(x, b + 11, z, x, b + 12, z, 'polished_blackstone_wall')
        c = ['orange', 'light_blue', 'blue', 'white', 'red'][i % 5]
        g.banner(x, b + 13, z, 'north', c, [('rhombus', 'yellow'), ('border', 'black')], wall=False)
    for a in (45, 135, 225, 315):                     # 조명탑 4개
        tx, tz = round(CX + 39 * math.cos(math.radians(a))), round(CZ + 39 * math.sin(math.radians(a)))
        g.F(tx, b + 1, tz, tx, b + 12, tz, 'iron_block')
        for dx in (-2, -1, 0, 1, 2):
            for dz in (-1, 0, 1):
                ddx, ddz = (dx, dz) if a in (45, 225) else (dz, dx)
                g.S(tx + ddx, b + 13, tz + ddz, 'iron_block')
                g.S(tx + ddx, b + 14, tz + ddz, 'sea_lantern' if (dx or dz) else 'glowstone')
    # 챔피언 단상
    g.F(33, b + 1, RZ2 + 2, 61, b + 1, RZ2 + 14, 'gold_block')
    g.F(35, b + 2, RZ2 + 4, 59, b + 2, RZ2 + 14, 'red_wool')
    for x in range(33, 62): g.stair(x, b + 1, RZ2 + 1, 'quartz', 'south')
    for x in range(35, 60): g.stair(x, b + 2, RZ2 + 3, 'quartz', 'south')
    BZ = RZ2 + 15
    g.F(38, b + 1, BZ, 56, b + 2, BZ, 'gold_block')
    g.F(38, b + 3, BZ, 56, b + 10, BZ, 'polished_blackstone_bricks')
    g.F(38, b + 11, BZ, 56, b + 11, BZ, 'gold_block')
    for x in (38, 56): g.F(x, b + 1, BZ, x, b + 12, BZ, 'gold_block')
    g.F(44, b + 3, BZ - 1, 50, b + 3, BZ - 2, 'gold_block')
    g.stair(47, b + 4, BZ - 1, 'quartz', 'south'); g.slab(46, b + 4, BZ - 1, 'smooth_quartz'); g.slab(48, b + 4, BZ - 1, 'smooth_quartz')
    g.F(47, b + 5, BZ - 1, 47, b + 7, BZ - 1, 'red_wool'); g.S(47, b + 8, BZ - 1, 'gold_block')
    crown(g, 47, b + 13, BZ)
    for x in (41, 53):
        g.S(x, b + 3, BZ - 2, 'gold_block'); g.campfire(x, b + 4, BZ - 2)
    for x in (40, 43, 51, 54): g.banner(x, b + 9, BZ - 1, 'north', 'red', [('rhombus', 'yellow'), ('border', 'yellow')])
    g.banner(47, b + 10, BZ - 1, 'north', 'yellow', [('triangles_top', 'red'), ('circle', 'white'), ('border', 'red')])
    g.sign(44, b + 3, RZ2 + 6, 'north', ['§l포켓몬 리그', '챔피언', '옥상 결전장', '최후의 배틀'], wood='dark_oak', standing=True)
    g.sign(50, b + 3, RZ2 + 6, 'north', ['§l사천왕 전원 격파', '마스터볼 ×1', '챔피언 도전', '해금'], wood='dark_oak', standing=True)

    # ── 계단 (바닥을 다 깐 뒤에 뚫는다) ──
    for k, T in enumerate(ELITE): build_stair(g, k, T)
    # 비행 층 바닥 가장자리 한 칸 구멍 메우기
    for x, y, z, m in ((16, 34, 78, 'light_blue_concrete'), (34, 32, 89, 'light_blue_stained_glass')):
        if g.air(x, y, z): g.S(x, y, z, m)
    return g
