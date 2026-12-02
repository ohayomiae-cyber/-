"""타입별 고유 디자인 모듈.

gen_gym.py 의 공통 건물(로비·경기장·관중석)에 색 테마를 입힌 뒤,
타입마다 지붕·외관·앞마당·배틀 필드를 다르게 꾸민다.
"""
import math, random

class Ed:
    def __init__(s, g, b, C, seed):
        s.g, s.b, s.C = g, b, C
        s.r = random.Random(seed)
        s.W, s.H, s.D = C['W'], C['H'], C['D']

    # ── 기본 ──
    def S(s, x, y, z, n, **p):
        if 0 <= x < s.W and 0 <= y < s.H and 0 <= z < s.D:
            s.g[(x, y, z)] = (n, {k: (str(v).lower() if isinstance(v, bool) else str(v)) for k, v in p.items()})
            s.b.pop((x, y, z), None)

    def F(s, x1, y1, z1, x2, y2, z2, n, **p):
        for x in range(min(x1, x2), max(x1, x2) + 1):
            for y in range(min(y1, y2), max(y1, y2) + 1):
                for z in range(min(z1, z2), max(z1, z2) + 1):
                    s.S(x, y, z, n, **p)

    def G(s, x, y, z):
        return s.g.get((x, y, z), ('air', {}))[0]

    def air(s, x, y, z):
        return s.G(x, y, z) in ('air', 'light')

    def SA(s, x, y, z, n, **p):
        if s.air(x, y, z): s.S(x, y, z, n, **p)

    def clear(s, x, y, z):
        s.S(x, y, z, 'air')

    def outside(s, x, z):
        C = s.C
        return not (C['X0'] <= x <= C['X1'] and C['Z0'] <= z <= C['Z1'])

    # ── 지면/식생 ──
    def ground(s, fn):
        for x in range(s.W):
            for z in range(s.D):
                if s.outside(x, z) and s.G(x, 0, z) == 'grass_block':
                    res = fn(x, z)
                    if res: s.S(x, 0, z, res[0], **res[1])

    def flowers(s, fn):
        names = set(s.C['FLOWERS']) | {'short_grass'}
        for (x, y, z), (n, p) in list(s.g.items()):
            if y == 1 and n in names:
                res = fn(x, z)
                if res is None: s.clear(x, 1, z)
                else: s.S(x, 1, z, res[0], **res[1])

    def is_hedge(s, x, y, z):
        return y == 1 and (x in (1, 45) or z == s.C['Z0'] - 1)

    def hedges(s, n, **p):
        for (x, y, z), (nm, pp) in list(s.g.items()):
            if nm in ('azalea_leaves', 'flowering_azalea_leaves') and s.is_hedge(x, y, z):
                if n is None: s.clear(x, y, z)
                else: s.S(x, y, z, n, **p)

    def remove_trees(s):
        """참나무/진달래 나무 제거 후 [(x, z, 앞마당여부)] 반환."""
        trunks = sorted({(x, z) for (x, y, z), (n, p) in s.g.items() if n == 'oak_log' and y == 1})
        for (x, y, z), (n, p) in list(s.g.items()):
            if n == 'oak_log' or (n in ('oak_leaves', 'flowering_azalea_leaves', 'azalea_leaves') and not s.is_hedge(x, y, z)):
                s.clear(x, y, z)
        return [(x, z, z < 10) for x, z in trunks]

    # ── 형상 ──
    def blob(s, cx, cy, cz, rx, ry, rz, blocks, only_air=True, noise=0.25, ymin=0):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            for y in range(max(ymin, int(cy - ry - 1)), int(cy + ry + 2)):
                for z in range(int(cz - rz - 1), int(cz + rz + 2)):
                    d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2
                    if d <= 1 + s.r.uniform(-noise, noise) * 0.5:
                        b = s.r.choice(blocks)
                        p = b[1] if isinstance(b, tuple) else {}
                        b = b[0] if isinstance(b, tuple) else b
                        if only_air: s.SA(x, y, z, b, **p)
                        else: s.S(x, y, z, b, **p)

    def leaves_ball(s, cx, cy, cz, r, leaves):
        s.blob(cx, cy, cz, r, r * 0.8, r, [(l, dict(persistent=True, distance=1, waterlogged=False)) for l in leaves], noise=0.4)

    def roof_top(s, x, z):
        for y in range(s.H - 1, 13, -1):
            if not s.air(x, y, z): return y
        return None

    def roof_under(s, x, z):
        """경기장 천장 아랫면 바로 아래 y (매달기용)."""
        for y in range(16, s.H):
            if not s.air(x, y, z):
                return y - 1 if y >= 18 else None
        return None

    def hang_spots(s, n, xr=(5, 41), zr=(21, 44)):
        out = []
        for _ in range(n * 4):
            x, z = s.r.randint(*xr), s.r.randint(*zr)
            if 16 <= x <= 30 and 24 <= z <= 38 and (x % 6 in (4, 5, 0)): continue  # 샹들리에 근처 회피
            y = s.roof_under(x, z)
            if y: out.append((x, y, z))
            if len(out) >= n: break
        return out

    def wall_bays(s):
        """경기장 측벽 1층의 장식 가능한 칸: (x_wall, z_start) — 각 5칸 폭, y2..6."""
        return [(xw, p + 1) for xw in (s.C['X0'], s.C['X1']) for p in (22, 28, 34, 40)]

    def paint_bay(s, rows, blk, wall_names):
        for xw, z0 in s.wall_bays():
            for i, row in enumerate(rows):
                y = 6 - i
                for c, v in enumerate(row):
                    z = z0 + (c if xw == s.C['X0'] else 4 - c)
                    if v == '#' and s.G(xw, y, z) in wall_names:
                        s.S(xw, y, z, blk)

    def exterior_wall_cells(s):
        C = s.C
        for (x, y, z), (n, p) in list(s.g.items()):
            if 1 <= y <= 14 and ((x in (C['X0'], C['X1']) and C['Z0'] <= z <= C['Z1']) or
                                 (z in (C['Z0'], C['Z1']) and C['X0'] <= x <= C['X1'])):
                yield x, y, z, n

    def chimney(s, x, z, mat, top=27):
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                y0 = s.roof_top(x + dx, z + dz) or 20
                s.F(x + dx, y0 + 1, z + dz, x + dx, top, z + dz, mat)
        s.S(x, top, z, 'hay_block', axis='y')
        s.S(x, top + 1, z, 'campfire', facing='north', lit=True, signal_fire=True, waterlogged=False)

    def dripstone(s, x, y, z, n, up=True):
        names = {1: ['tip'], 2: ['frustum', 'tip'], 3: ['base', 'frustum', 'tip'], 4: ['base', 'middle', 'frustum', 'tip']}[n]
        for i, th in enumerate(names):
            yy = y + i if up else y - i
            s.S(x, yy, z, 'pointed_dripstone', thickness=th, vertical_direction='up' if up else 'down', waterlogged=False)



# ═════════════════════ 공통 좌표 ═════════════════════
FIELD_CORNERS = [(16, 24), (30, 24), (16, 38), (30, 38)]
INNER_CORNERS = [(17, 25), (29, 25), (17, 37), (29, 37)]
LAMPS = [(18, 1), (28, 1), (18, 7), (28, 7), (8, 9), (38, 9)]
LEAFP = dict(persistent=True, distance=1, waterlogged=False)


def field_cells(e, grass_only=False):
    C = e.C
    for x in range(C['FX0'] + 1, C['FX1']):
        for z in range(C['FZ0'] + 1, C['FZ1']):
            if math.hypot(x - C['CX'], z - C['FCZ']) <= 4.6: continue
            if 20 <= x <= 26 and (25 <= z <= 28 or 34 <= z <= 37): continue
            n = e.G(x, 0, z)
            if n in ('white_concrete', 'red_concrete', 'black_concrete', 'blue_concrete', 'lime_concrete', 'smooth_quartz'): continue
            yield x, z


# ═════════════════════ 1. 불꽃 — 화산 ═════════════════════
def fire(e):
    r, C = e.r, e.C
    e.ground(lambda x, z: (r.choice(['coarse_dirt', 'blackstone', 'netherrack', 'coarse_dirt', 'tuff']), {}))
    e.flowers(lambda x, z: ('crimson_roots', {}) if e.G(x, 0, z) == 'coarse_dirt' and r.random() < 0.5 else None)
    e.hedges('nether_brick_fence', north=False, south=False, east=False, west=False, waterlogged=False)
    trunks = e.remove_trees()
    # 앞마당 용암 연못 (돌출형)
    for (x1, x2) in ((2, 8), (38, 44)):
        for x in range(x1, x2 + 1):
            for z in range(1, 6):
                edge = x in (x1, x2) or z in (1, 5)
                e.S(x, 0, z, 'magma_block')
                e.S(x, 1, z, 'polished_blackstone_bricks' if edge else 'lava', **({} if edge else {'level': 0}))
                e.clear(x, 2, z)
        e.S((x1 + x2) // 2, 1, 3, 'magma_block'); e.S((x1 + x2) // 2, 2, 3, 'campfire', facing='north', lit=True, signal_fire=False, waterlogged=False)
    # 나무 자리 → 화로 기둥
    for x, z, front in trunks:
        if e.G(x, 1, z) in ('lava', 'polished_blackstone_bricks', 'magma_block'): continue
        e.F(x, 1, z, x, 2, z, 'polished_blackstone'); e.S(x, 3, z, 'magma_block')
        e.S(x, 4, z, 'campfire', facing='north', lit=True, signal_fire=False, waterlogged=False)
    # 지붕 굴뚝 4개 (봉화 연기)
    for cx, cz in ((12, 26), (34, 26), (12, 38), (34, 38)):
        e.chimney(cx, cz, 'nether_bricks')
    # 캐노피 화로
    for x in (19, 27):
        e.S(x, 7, 5, 'magma_block'); e.S(x, 8, 5, 'campfire', facing='north', lit=True, signal_fire=False, waterlogged=False)
    # 정면 엠블럼 테두리 → 마그마/셔룸라이트
    for (x, y, z), (n, p) in list(e.g.items()):
        if z == C['Z0'] and n == 'sea_lantern' and y >= 15: e.S(x, y, z, 'shroomlight')
    # 배틀 필드: 용암 수로 + 화산 분화구
    for lx in (17, 29):
        for z in range(26, 37):
            for x in (lx - 1, lx, lx + 1):
                e.S(x, 0, z, 'magma_block')
                if x == lx and 27 <= z <= 35: e.S(x, 1, z, 'lava', level=0)
                else: e.S(x, 1, z, 'polished_blackstone_bricks')
    for x, z in FIELD_CORNERS:
        e.F(x, 1, z, x, 2, z, 'basalt', axis='y'); e.S(x, 3, z, 'magma_block')
        e.S(x, 4, z, 'campfire', facing='north', lit=True, signal_fire=True, waterlogged=False)
        e.S(x, 0, z, 'hay_block', axis='y')
    # 관중석 앞 화염 기둥 (셔룸라이트)
    for z in (21, 44):
        for x in (14, 32): e.F(x, 1, z, x, 3, z, 'polished_blackstone'); e.S(x, 4, z, 'shroomlight')


# ═════════════════════ 2. 풀 — 온실 식물원 ═════════════════════
def grass(e):
    r, C = e.r, e.C
    acc = 'green_concrete'
    # 유리 온실 지붕
    for (x, y, z), (n, p) in list(e.g.items()):
        if y >= 15 and n == acc: e.S(x, y, z, 'glass')
        if y >= 15 and n == 'green_stained_glass': e.S(x, y, z, 'lime_stained_glass')
    # 엠블럼 둘레 잎사귀 화환
    for a in range(-9, 10):
        for b in range(-9, 10):
            d = math.hypot(a, b)
            if 7.3 < d <= 8.4 and 20 + b >= 15:
                e.SA(C['CX'] + a, 20 + b, C['Z0'] - 1, r.choice(['azalea_leaves', 'flowering_azalea_leaves']), **LEAFP)
    # 외벽 담쟁이
    for z in range(C['Z0'], C['Z1'] + 1):
        for xw, face in ((C['X0'] - 1, 'east'), (C['X1'] + 1, 'west')):
            if r.random() < 0.45:
                for y in range(13, 13 - r.randint(3, 11), -1):
                    if y < 2: break
                    if e.air(xw, y, z): e.S(xw, y, z, 'vine', **{face: True})
    for x in list(range(C['X0'], 16)) + list(range(31, C['X1'] + 1)):
        if r.random() < 0.4:
            for y in range(13, 13 - r.randint(3, 9), -1):
                if y < 2: break
                if e.air(x, y, C['Z0'] - 1): e.S(x, y, C['Z0'] - 1, 'vine', south=True)
    # 앞마당: 진달래 나무 추가 + 꽃밭
    for x, z in ((12, 8), (34, 8), (2, 14), (44, 14)):
        e.F(x, 1, z, x, 3, z, 'oak_log', axis='y'); e.leaves_ball(x, 4, z, 2, ['azalea_leaves', 'flowering_azalea_leaves'])
    for x in range(e.W):
        for z in range(10):
            if e.G(x, 0, z) == 'grass_block' and e.air(x, 1, z) and r.random() < 0.18:
                e.S(x, 1, z, r.choice(C['FLOWERS']))
    # 경기장 천장에 빛나는 덩굴
    for x, y, z in e.hang_spots(34):
        L = r.randint(3, 8)
        for i in range(L):
            if not e.air(x, y - i, z): break
            last = i == L - 1 or not e.air(x, y - i - 1, z)
            if last: e.S(x, y - i, z, 'cave_vines', age=25, berries=r.random() < 0.7); break
            e.S(x, y - i, z, 'cave_vines_plant', berries=r.random() < 0.4)
    # 필드: 모서리 나무, 덤불, 꽃
    for x, z in INNER_CORNERS:
        e.F(x, 1, z, x, 4, z, 'oak_log', axis='y'); e.leaves_ball(x, 5, z, 2.2, ['oak_leaves', 'azalea_leaves', 'flowering_azalea_leaves'])
    for x, z in field_cells(e):
        if e.G(x, 0, z) in ('grass_block', 'moss_block') and e.air(x, 1, z):
            v = r.random()
            if v < 0.12: e.S(x, 1, z, r.choice(C['FLOWERS']))
            elif v < 0.2:
                e.S(x, 1, z, 'tall_grass', half='lower'); e.S(x, 2, z, 'tall_grass', half='upper')
    for x, z in ((17, 31), (29, 31)):
        e.blob(x, 1, z, 1.6, 1.2, 2.2, [('azalea_leaves', LEAFP), ('flowering_azalea_leaves', LEAFP)], ymin=1)


# ═════════════════════ 3. 전기 — 발전소 ═════════════════════
BOLT = ["...##", "..##.", ".####", "..##.", ".##.."]
def electric(e):
    r, C = e.r, e.C
    # 태양광 패널
    for x in list(range(5, 18)) + list(range(29, 42)):
        for z in range(C['Z0'], C['Z1'] + 1):
            if z in C['PIL_Z']: continue
            yt = e.roof_top(x, z)
            if yt and e.G(x, yt, z) == 'yellow_concrete': e.SA(x, yt + 1, z, 'daylight_detector', inverted=False, power=0)
    # 송신탑
    for z in (14, 30, 42):
        e.S(23, 27, z, 'iron_block'); e.S(23, 28, z, 'iron_bars'); e.S(23, 29, z, 'lightning_rod', facing='up', powered=False, waterlogged=False)
    # 측벽 번개 문양
    e.paint_bay(BOLT, 'yellow_concrete', ('white_concrete',))
    # 빛나는 GYM 글자
    for (x, y, z), (n, p) in list(e.g.items()):
        if z == C['Z0'] - 1 and 8 <= y <= 12 and 17 <= x <= 29 and n == 'yellow_concrete':
            e.S(x, y, z, 'ochre_froglight', axis='y')
    # 가로등 → 구리 전구
    for x, z in LAMPS: e.S(x, 4, z, 'waxed_copper_bulb', lit=True, powered=False)
    # 앞마당 변압기
    for x in (6, 40):
        e.F(x - 1, 1, 3, x + 1, 2, 4, 'waxed_cut_copper'); e.S(x, 3, 3, 'lightning_rod', facing='up', powered=False, waterlogged=False)
        e.S(x - 1, 3, 4, 'waxed_copper_bulb', lit=True, powered=False); e.S(x + 1, 3, 4, 'waxed_copper_bulb', lit=True, powered=False)
    # 필드: 지그재그 전류선 + 테슬라 코일
    for base in (17, 29):
        for z in range(C['FZ0'] + 1, C['FZ1']):
            off = [-1, 0, 1, 0][(z // 2) % 4]
            e.S(base + off, 0, z, 'ochre_froglight', axis='y')
    for x, z in FIELD_CORNERS:
        e.S(x, 1, z, 'waxed_copper_block'); e.S(x, 2, z, 'waxed_copper_grate', waterlogged=False)
        e.S(x, 3, z, 'waxed_copper_bulb', lit=True, powered=False); e.S(x, 4, z, 'lightning_rod', facing='up', powered=False, waterlogged=False)
    # 천장 케이블 (사슬) + 구리 전구 조명
    for x, y, z in e.hang_spots(14):
        L = r.randint(3, 6)
        e.F(x, y - L + 1, z, x, y, z, 'chain', axis='y', waterlogged=False)
        e.S(x, y - L, z, 'waxed_copper_bulb', lit=True, powered=False)


# ═════════════════════ 4. 얼음 — 설원 ═════════════════════
def ice(e):
    r, C = e.r, e.C
    e.ground(lambda x, z: ('snow_block', {}))
    e.flowers(lambda x, z: None)
    e.hedges('spruce_leaves', **LEAFP)
    trunks = e.remove_trees()
    def spike(x, z, h):
        e.F(x, 1, z, x, h, z, 'packed_ice')
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            e.F(x + dx, 1, z + dz, x + dx, max(1, h // 3), z + dz, 'packed_ice')
        e.S(x, h, z, 'blue_ice')
    def spruce(x, z, h):
        e.F(x, 1, z, x, h, z, 'spruce_log', axis='y')
        for y in range(3, h + 2):
            rad = max(0, (h + 1 - y) // 2 + (1 if y % 2 else 0))
            for dx in range(-rad, rad + 1):
                for dz in range(-rad, rad + 1):
                    if abs(dx) + abs(dz) <= rad + 0.5 and (dx, dz) != (0, 0) or y > h:
                        e.SA(x + dx, y, z + dz, 'spruce_leaves', **LEAFP)
        e.SA(x, h + 2, z, 'snow_block')
    for i, (x, z, front) in enumerate(trunks):
        if front: spike(x, z, r.randint(6, 9))
        else: spruce(x, z, 5)
    for x, z in ((12, 8), (34, 8), (1, 28), (45, 28), (1, 44), (45, 44)):
        spruce(x, z, r.randint(4, 6))
    # 지붕 적설
    for x in range(C['X0'] - 1, C['X1'] + 2):
        for z in range(C['Z0'] - 1, C['Z1'] + 1):
            yt = e.roof_top(x, z)
            if yt is None or e.G(x, yt, z) in ('light_blue_stained_glass', 'lightning_rod'): continue
            if abs(x - C['CX']) <= 13 or r.random() < 0.55: e.SA(x, yt + 1, z, 'snow_block')
    # 처마 고드름
    eaves = [(C['X0'] - 1, z) for z in range(C['Z0'] - 1, C['Z1'] + 1)] + [(C['X1'] + 1, z) for z in range(C['Z0'] - 1, C['Z1'] + 1)] + \
            [(x, C['Z0'] - 1) for x in range(C['X0'], C['X1'] + 1)]
    for x, z in eaves:
        if r.random() < 0.55:
            for y in range(13, 13 - r.randint(1, 3), -1): e.SA(x, y, z, 'packed_ice')
    # 필드: 얼음 기둥 + 눈 둔덕
    for x, z in INNER_CORNERS: spike(x, z, 5)
    for x, z in ((17, 31), (29, 31)): e.blob(x, 1, z, 1.6, 1.0, 2.4, ['snow_block'], ymin=1)
    # 경기장 천장 고드름
    for x, y, z in e.hang_spots(36):
        for i in range(r.randint(1, 3)): e.SA(x, y - i, z, 'packed_ice')
    # 입구 얼음 아치
    for a in range(-6, 7):
        for b in range(0, 8):
            if 4.6 < math.hypot(a, b) <= 5.7 and b >= 0:
                for z in (2, 3): e.SA(C['CX'] + a, 1 + b, z, 'packed_ice' if (a + b) % 3 else 'blue_ice')


# ═════════════════════ 5. 격투 — 도장 & 링 ═════════════════════
def fighting(e):
    r, C = e.r, e.C
    # 외벽 기둥 → 가문비 원목
    for x, y, z, n in list(e.exterior_wall_cells()):
        if n == 'quartz_pillar': e.S(x, y, z, 'stripped_spruce_log', axis='y')
    for (x, y, z), (n, p) in list(e.g.items()):
        if z == C['Z0'] and y >= 15 and n == 'quartz_pillar': e.S(x, y, z, 'stripped_spruce_log', axis='y')
    # 도리이 정문
    for px in (19, 27): e.F(px, 1, 0, px, 6, 0, 'red_terracotta')
    e.F(17, 7, 0, 29, 7, 0, 'dark_oak_planks'); e.F(18, 5, 0, 28, 5, 0, 'red_terracotta')
    e.S(16, 7, 0, 'dark_oak_slab', type='top', waterlogged=False); e.S(30, 7, 0, 'dark_oak_slab', type='top', waterlogged=False)
    e.S(17, 8, 0, 'dark_oak_slab', type='bottom', waterlogged=False); e.S(29, 8, 0, 'dark_oak_slab', type='bottom', waterlogged=False)
    e.S(23, 6, 0, 'dark_oak_planks')
    # 수련장 마당: 샌드백, 허수아비
    trunks = e.remove_trees()
    for x1 in (3, 39):
        for x in range(x1, x1 + 6):
            for z in range(1, 7):
                if e.G(x, 0, z) == 'grass_block': e.S(x, 0, z, r.choice(['coarse_dirt', 'packed_mud', 'coarse_dirt']))
                if e.G(x, 1, z) in C['FLOWERS'] or e.G(x, 1, z) == 'short_grass': e.clear(x, 1, z)
        e.F(x1, 1, 2, x1, 4, 2, 'spruce_log', axis='y'); e.F(x1 + 4, 1, 2, x1 + 4, 4, 2, 'spruce_log', axis='y')
        e.F(x1, 5, 2, x1 + 4, 5, 2, 'spruce_log', axis='x')
        for bx, col in ((x1 + 1, 'red_wool'), (x1 + 3, 'brown_wool')):
            e.S(bx, 4, 2, 'chain', axis='y', waterlogged=False); e.F(bx, 2, 2, bx, 3, 2, col)
        for dx in (1, 3):
            e.S(x1 + dx, 1, 5, 'oak_fence', north=False, south=False, east=False, west=False, waterlogged=False)
            e.S(x1 + dx, 2, 5, 'hay_block', axis='y'); e.S(x1 + dx, 3, 5, 'carved_pumpkin', facing='north')
    # 배틀 필드 → 복싱 링
    for x in range(16, 31):
        for z in range(24, 39):
            border = x in (16, 30) or z in (24, 38)
            e.S(x, 1, z, 'dark_oak_planks' if border else 'white_wool')
            for y in (2, 3):
                if e.G(x, y, z) == 'light': e.clear(x, y, z)
    C['pokeball'](lambda a, b, blk: e.S(a, 1, b, 'red_wool' if blk == 'BALL_RED' else ('white_wool' if blk == 'smooth_quartz' else blk)),
                  C['CX'], C['FCZ'], 2.6, 3.6, 0, btn_in=0.5, btn_ring=1.2)
    posts = {(16, 24): 'red_concrete', (30, 38): 'blue_concrete', (30, 24): 'white_concrete', (16, 38): 'white_concrete'}
    for (x, z), c in posts.items():
        e.F(x, 2, z, x, 4, z, c)
    for y in (3, 4):
        for x in range(17, 30):
            if 22 <= x <= 24: continue
            for z in (24, 38): e.S(x, y, z, 'chain', axis='x', waterlogged=False)
        for z in range(25, 38):
            for x in (16, 30): e.S(x, y, z, 'chain', axis='z', waterlogged=False)
    for x in range(22, 25):
        e.S(x, 1, 23, 'dark_oak_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
        e.S(x, 1, 39, 'dark_oak_stairs', facing='north', half='bottom', shape='straight', waterlogged=False)
    # 경기장 벽 위 '수련' 현판 대신 북 (과녁)
    for z in (21, 44):
        for x in (14, 32): e.S(x, 1, z, 'spruce_log', axis='y'); e.S(x, 2, z, 'target', power=0)


# ═════════════════════ 6. 독 — 독늪 ═════════════════════
def poison(e):
    r, C = e.r, e.C
    e.ground(lambda x, z: (r.choice(['grass_block', 'podzol', 'mud', 'podzol']), {}))
    def fl(x, z):
        g = e.G(x, 0, z)
        if g == 'podzol': return (r.choice(['red_mushroom', 'brown_mushroom']), {})
        return ('fern', {}) if r.random() < 0.5 else None
    e.flowers(fl)
    e.hedges('mangrove_roots', waterlogged=False)
    trunks = e.remove_trees()
    def mushroom(x, z, red, h):
        e.F(x, 1, z, x, h, z, 'mushroom_stem')
        if red:
            for dx in range(-2, 3):
                for dz in range(-2, 3):
                    if abs(dx) == 2 and abs(dz) == 2: continue
                    e.S(x + dx, h + 1, z + dz, 'red_mushroom_block')
                    if abs(dx) == 2 or abs(dz) == 2: e.S(x + dx, h, z + dz, 'red_mushroom_block')
        else:
            for dx in range(-3, 4):
                for dz in range(-3, 4):
                    if abs(dx) == 3 and abs(dz) == 3: continue
                    e.S(x + dx, h + 1, z + dz, 'brown_mushroom_block')
    for i, (x, z, front) in enumerate(trunks):
        mushroom(x, z, i % 2 == 0, r.randint(4, 6) if front else 3)
    # 독 웅덩이 (슬라임)
    for cx in (6, 40):
        for x in range(cx - 4, cx + 5):
            for z in range(0, 5):
                d = ((x - cx) / 3.2) ** 2 + ((z - 2) / 1.8) ** 2
                if d <= 1: e.S(x, 0, z, 'slime_block'); e.clear(x, 1, z)
                elif d <= 1.6: e.S(x, 0, z, 'mud')
    # 외벽 흘러내리는 독액
    cols = [(x, C['Z0']) for x in range(C['X0'], C['X1'] + 1)] + [(C['X0'], z) for z in range(C['Z0'], C['Z1'] + 1)] + \
           [(C['X1'], z) for z in range(C['Z0'], C['Z1'] + 1)]
    for x, z in cols:
        if r.random() < 0.3:
            for y in range(13, 13 - r.randint(2, 8), -1):
                if e.G(x, y, z) == 'white_concrete': e.S(x, y, z, 'lime_concrete')
    # 녹슨 구리 배관
    for z in (16, 28, 40):
        for xw in (C['X0'] - 1, C['X1'] + 1):
            for y in range(1, 14):
                e.S(xw, y, z, 'waxed_oxidized_cut_copper' if y % 4 == 0 else 'waxed_oxidized_copper')
    # 필드: 독 웅덩이 + 버섯
    for lx in (17, 29):
        for x in range(lx - 2, lx + 3):
            for z in range(27, 36):
                if ((x - lx) / 1.8) ** 2 + ((z - 31) / 4.3) ** 2 <= 1: e.S(x, 0, z, 'slime_block')
    for i, (x, z) in enumerate(INNER_CORNERS):
        e.F(x, 1, z, x, 2, z, 'mushroom_stem')
        e.F(x - 1, 3, z - 1, x + 1, 3, z + 1, 'red_mushroom_block' if i % 2 else 'brown_mushroom_block')
    for x, z in list(field_cells(e)):
        if r.random() < 0.05 and e.G(x, 0, z) != 'slime_block': e.S(x, 0, z, 'verdant_froglight', axis='y')
    # 천장에서 늘어진 뿌리
    for x, y, z in e.hang_spots(20):
        e.S(x, y, z, 'hanging_roots', waterlogged=False)


# ═════════════════════ 7. 에스퍼 — 공중 부유섬 & 워프 패널 ═════════════════════
def psychic(e):
    r, C = e.r, e.C
    def island(cx, cy, cz, rad):
        for dx in range(-3, 4):
            for dz in range(-3, 4):
                d = math.hypot(dx, dz)
                if d <= rad: e.S(cx + dx, cy, cz + dz, r.choice(['purpur_block', 'amethyst_block', 'purpur_block']))
                if d <= rad - 1.2: e.S(cx + dx, cy - 1, cz + dz, 'amethyst_block')
        e.S(cx, cy - 2, cz, 'budding_amethyst'); e.S(cx, cy - 3, cz, 'amethyst_cluster', facing='down', waterlogged=False)
        e.S(cx, cy, cz, 'pearlescent_froglight', axis='y')
        for dx, dz in ((1, 1), (-1, -1), (1, -1)):
            e.SA(cx + dx, cy + 1, cz + dz, 'amethyst_cluster', facing='up', waterlogged=False)
        e.SA(cx, cy + 1, cz, 'end_rod', facing='up')
    # 워프 패널 (배틀 필드)
    for x in (17, 20, 26, 29):
        for z in (25, 28, 34, 37):
            e.S(x, 0, z, 'magenta_glazed_terracotta', facing='north')
    for x, z in INNER_CORNERS: island(x, 9, z + (2 if z < 31 else -2), 2.3)
    # 앞마당: 부유섬 + 바닥 패드
    trunks = e.remove_trees()
    for x, z, front in trunks:
        if front:
            island(x, 7, z, 2.2)
            e.S(x, 0, z, 'magenta_glazed_terracotta', facing='north')
    e.hedges('amethyst_block')
    # 엠블럼 테두리 → 진주빛 개구리불
    for (x, y, z), (n, p) in list(e.g.items()):
        if z == C['Z0'] and n == 'sea_lantern' and y >= 15: e.S(x, y, z, 'pearlescent_froglight', axis='y')
    # 지붕 용마루 엔드 막대 (안테나)
    for z in range(11, 46, 3): e.SA(23, 27, z, 'end_rod', facing='up')
    # 정면 위 떠 있는 고리 (엠블럼 후광)
    for ang in range(0, 360, 20):
        x = C['CX'] + round(9 * math.cos(math.radians(ang)))
        y = 20 + round(9 * math.sin(math.radians(ang)))
        if 15 <= y <= 28: e.SA(x, y, C['Z0'] - 2, 'amethyst_block')
    # 천장 자수정 결정
    for x, y, z in e.hang_spots(24):
        e.S(x, y, z, r.choice(['amethyst_cluster', 'large_amethyst_bud']), facing='down', waterlogged=False)


# ═════════════════════ 8. 벌레 — 정글 & 벌집 ═════════════════════
def bug(e):
    r, C = e.r, e.C
    trunks = e.remove_trees()
    def jungle(x, z, h):
        e.F(x, 1, z, x, h, z, 'jungle_log', axis='y')
        e.leaves_ball(x, h, z, 2.6, ['jungle_leaves', 'jungle_leaves', 'oak_leaves'])
        e.S(x, h + 1, z, 'jungle_leaves', **LEAFP)
        e.SA(x + 1, 2, z, 'cocoa', facing='west', age=2); e.SA(x - 1, 3, z, 'cocoa', facing='east', age=1)
        e.SA(x, 3, z - 1, 'bee_nest', facing='north', honey_level=5)
    for x, z, front in trunks: jungle(x, z, 7 if front else 4)
    e.hedges('jungle_leaves', **LEAFP)
    for x in range(e.W):
        for z in range(10):
            if e.G(x, 0, z) == 'grass_block' and e.air(x, 1, z) and r.random() < 0.15:
                if r.random() < 0.5: e.S(x, 1, z, 'tall_grass', half='lower'); e.SA(x, 2, z, 'tall_grass', half='upper')
                else: e.S(x, 1, z, r.choice(['fern', 'dandelion', 'oxeye_daisy', 'short_grass']))
    # 측벽 1층 → 벌집 패턴 + 벌집 상자
    for xw, z0 in e.wall_bays():
        for y in range(2, 7):
            for z in range(z0, z0 + 5):
                if e.G(xw, y, z) == 'white_concrete':
                    e.S(xw, y, z, 'honeycomb_block' if (y + z + (y % 2)) % 3 else 'yellow_terracotta')
        e.S(xw - 1 if xw == C['X0'] else xw + 1, 4, z0 + 2, 'bee_nest', facing='west' if xw == C['X0'] else 'east', honey_level=5)
    # 지붕 이끼
    for x in range(C['X0'], C['X1'] + 1):
        for z in range(C['Z0'] - 1, C['Z1'] + 1):
            yt = e.roof_top(x, z)
            if yt and e.G(x, yt, z) == 'lime_concrete' and r.random() < 0.28:
                e.S(x, yt, z, 'moss_block')
                if r.random() < 0.3: e.SA(x, yt + 1, z, 'moss_carpet')
    # 거미줄 (외관·경기장 구석)
    for x in (C['X0'] - 1, C['X1'] + 1):
        for z in (C['Z0'] - 1, C['Z1']):
            e.SA(x, 13, z, 'cobweb'); e.SA(x, 12, z, 'cobweb')
    for x in (4, 5, 41, 42):
        for z in range(20, 46):
            for y in range(13, 18):
                if r.random() < 0.06: e.SA(x, y, z, 'cobweb')
    # 필드: 정글 덤불, 풀숲, 벌집
    for x, z in INNER_CORNERS:
        e.S(x, 1, z, 'jungle_log', axis='y'); e.leaves_ball(x, 2, z, 1.8, ['jungle_leaves', 'oak_leaves'])
        e.SA(x, 1, z + (1 if z < 31 else -1), 'bee_nest', facing='south' if z < 31 else 'north', honey_level=5)
    for x, z in field_cells(e):
        if e.G(x, 0, z) in ('grass_block', 'moss_block', 'rooted_dirt') and e.air(x, 1, z) and r.random() < 0.22:
            if r.random() < 0.6: e.S(x, 1, z, 'tall_grass', half='lower'); e.SA(x, 2, z, 'tall_grass', half='upper')
            else: e.S(x, 1, z, 'fern')
    for x, y, z in e.hang_spots(18):
        L = r.randint(2, 5)
        for i in range(L): e.SA(x, y - i, z, 'cave_vines_plant' if i < L - 1 else 'cave_vines', berries=r.random() < 0.5, **({} if i < L - 1 else {'age': 20}))


# ═════════════════════ 9. 바위 — 채석장 동굴 ═════════════════════
ROCKS = ['stone', 'cobblestone', 'andesite', 'stone', 'mossy_cobblestone', 'tuff']
def rock(e):
    r, C = e.r, e.C
    e.ground(lambda x, z: (r.choice(['grass_block', 'coarse_dirt', 'stone', 'grass_block', 'rooted_dirt']), {}))
    e.flowers(lambda x, z: (e.g[(x, 1, z)][0], {}) if e.G(x, 0, z) == 'grass_block' and r.random() < 0.6 else None)
    e.hedges('mossy_cobblestone')
    trunks = e.remove_trees()
    for x, z, front in trunks:
        e.blob(x, 1, z, 2.2 if front else 1.4, 1.8 if front else 1.2, 2.0 if front else 1.4, ROCKS, ymin=1)
    # 입구 자연석 아치
    for x, z in ((18, 1), (28, 1)): e.F(x, 1, z, x, 4, z, 'air')
    for a in range(-7, 8):
        for b in range(0, 9):
            d = math.hypot(a, b)
            if 4.6 + r.uniform(-0.3, 0.3) < d <= 6.6 + r.uniform(-0.4, 0.3):
                for z in (0, 1, 2): e.S(C['CX'] + a, 1 + b, z, r.choice(ROCKS))
    for a in (-6, 6):
        e.S(C['CX'] + a, 1, 3, 'lantern', hanging=False, waterlogged=False)
    # 외벽: 석재 하단부 + 석벽 기둥
    for x, y, z, n in list(e.exterior_wall_cells()):
        if n == 'quartz_pillar': e.S(x, y, z, 'chiseled_stone_bricks' if y in (1, 14) else 'stone_bricks')
        elif y <= 6 and n in ('smooth_sandstone', 'polished_andesite'):
            e.S(x, y, z, r.choice(['stone_bricks', 'stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks']))
    # 필드: 바위 + 석순
    for x, z in ((17, 31), (29, 31), (17, 26), (29, 36)):
        e.blob(x, 1, z, 1.5, 1.4, 1.6, ROCKS, ymin=1)
    for _ in range(14):
        x, z = r.choice(list(field_cells(e)))
        if e.air(x, 1, z): e.S(x, 0, z, 'dripstone_block'); e.dripstone(x, 1, z, r.randint(1, 3), up=True)
    for x, z in INNER_CORNERS:
        e.S(x, 0, z, 'dripstone_block'); e.dripstone(x, 1, z, 4, up=True)
    # 천장 종유석
    for x, y, z in e.hang_spots(40):
        e.dripstone(x, y, z, r.randint(1, 3), up=False)


# ═════════════════════ 10. 고스트 — 유령 저택 ═════════════════════
def ghost(e):
    r, C = e.r, e.C
    e.ground(lambda x, z: (r.choice(['podzol', 'coarse_dirt', 'podzol', 'soul_soil', 'grass_block']), {}))
    e.flowers(lambda x, z: ('dead_bush', {}) if e.G(x, 0, z) in ('podzol', 'coarse_dirt') else None)
    e.hedges('dark_oak_fence', north=False, south=False, east=False, west=False, waterlogged=False)
    trunks = e.remove_trees()
    def dead_tree(x, z, h):
        e.F(x, 1, z, x, h, z, 'dark_oak_log', axis='y')
        for dx, dz, ax in ((1, 0, 'x'), (-1, 0, 'x'), (0, 1, 'z'), (0, -1, 'z')):
            if r.random() < 0.7:
                yb = r.randint(h - 2, h)
                e.SA(x + dx, yb, z + dz, 'dark_oak_log', axis=ax)
                e.SA(x + 2 * dx, yb + 1, z + 2 * dz, 'dark_oak_log', axis=ax)
    for x, z, front in trunks: dead_tree(x, z, 6 if front else 4)
    # 묘비
    graves = [(2, 1), (6, 1), (7, 5), (2, 6), (11, 8)]
    for gx, gz in graves + [(46 - x, z) for x, z in graves]:
        if not e.air(gx, 1, gz) and e.G(gx, 1, gz) not in ('dead_bush',): continue
        e.S(gx, 1, gz, 'mossy_stone_bricks')
        e.S(gx, 2, gz, 'stone_brick_wall', up=True, north='none', south='none', east='none', west='none', waterlogged=False)
        if r.random() < 0.5: e.SA(gx, 1, gz - 1, 'jack_o_lantern', facing='north')
    # 철책 담장
    for x in list(range(0, 19)) + list(range(28, 47)):
        if e.air(x, 1, 0) or e.G(x, 1, 0) in ('dead_bush',):
            e.S(x, 1, 0, 'iron_bars'); e.S(x, 2, 0, 'iron_bars')
        if x % 6 == 0: e.F(x, 1, 0, x, 2, 0, 'polished_deepslate'); e.S(x, 3, 0, 'soul_lantern', hanging=False, waterlogged=False)
    # 고딕 첨탑 (지붕 네 모서리)
    for x in (C['X0'], C['X1']):
        for z in (C['Z0'], C['Z1']):
            e.F(x, 15, z, x, 22, z, 'polished_deepslate')
            e.S(x, 23, z, 'polished_deepslate_wall', up=True, north='none', south='none', east='none', west='none', waterlogged=False)
            e.S(x, 24, z, 'lightning_rod', facing='up', powered=False, waterlogged=False)
    # 캐노피·코니스 호박등, 거미줄
    for x in (19, 27): e.S(x, 7, 5, 'jack_o_lantern', facing='north')
    for x in range(C['X0'], C['X1'] + 1, 6): e.SA(x, 13, C['Z0'] - 1, 'cobweb')
    for x in (4, 5, 41, 42):
        for z in range(11, 46):
            for y in range(11, 18):
                if r.random() < 0.07: e.SA(x, y, z, 'cobweb')
    # 필드: 묘지 + 영혼불
    for gx in (17, 29):
        for gz in (26, 29, 33, 36):
            e.S(gx, 1, gz, 'cobbled_deepslate_wall', up=True, north='none', south='none', east='none', west='none', waterlogged=False)
            e.S(gx, 2, gz, 'cobbled_deepslate_slab', type='bottom', waterlogged=False)
    for x, z in FIELD_CORNERS:
        e.S(x, 0, z, 'soul_soil'); e.S(x, 1, z, 'soul_campfire', facing='north', lit=True, signal_fire=False, waterlogged=False)
    # 공중에 떠도는 영혼 등불
    for x, y, z in e.hang_spots(16):
        L = r.randint(3, 9)
        e.F(x, y - L + 1, z, x, y, z, 'chain', axis='y', waterlogged=False)
        e.S(x, y - L, z, 'soul_lantern', hanging=True, waterlogged=False)


# ═════════════════════ 11. 드래곤 — 용의 둥지 ═════════════════════
def dragon(e):
    r, C = e.r, e.C
    # 용마루 등가시
    for i, z in enumerate(range(11, 46, 3)):
        if i % 2 == 0:
            e.F(22, 27, z, 24, 27, z, 'dark_prismarine'); e.S(23, 28, z, 'dark_prismarine'); e.S(23, 29, z, 'end_rod', facing='up')
        else:
            e.S(23, 27, z, 'dark_prismarine'); e.S(23, 28, z, 'end_rod', facing='up')
    # 정면 날개
    for x in range(7, 17):
        u = 16 - x
        top = min(int(17 + u * 0.6), C['roof_h'](x) - 1)
        depth = 4 + (1 if u % 3 == 0 else 0)
        for y in range(top - depth, top + 1):
            blk = 'dark_prismarine' if (y == top or u % 3 == 0) else 'light_blue_concrete'
            for xx in (x, 46 - x): e.S(xx, y, C['Z0'] - 1, blk)
    # 앞마당 흑요석 기둥 (엔드 기둥)
    trunks = e.remove_trees()
    for x, z, front in trunks:
        h = 6 if front else 3
        for y in range(1, h + 1): e.S(x, y, z, 'crying_obsidian' if r.random() < 0.25 else 'obsidian')
        e.S(x, h + 1, z, 'respawn_anchor', charges=4); e.S(x, h + 2, z, 'end_rod', facing='up')
    e.flowers(lambda x, z: (r.choice(['allium', 'cornflower', 'blue_orchid']), {}))
    for x in (20, 26):
        for z in range(10):
            if e.G(x, 0, z) == 'smooth_quartz': e.S(x, 0, z, 'purpur_block')
    # 필드: 흑요석 기둥 + 드래곤 머리
    rot = {(16, 24): 14, (30, 24): 2, (16, 38): 10, (30, 38): 6}
    for (x, z), rv in rot.items():
        e.F(x, 1, z, x, 4, z, 'obsidian'); e.S(x, 5, z, 'respawn_anchor', charges=4)
        e.S(x, 6, z, 'dragon_head', rotation=rv, powered=False)
    for x in (17, 29):
        for z in range(26, 37, 2): e.S(x, 0, z, 'purpur_pillar', axis='y')
    # 경기장 천장 엔드 막대 조명
    for x, y, z in e.hang_spots(20):
        e.S(x, y, z, 'end_rod', facing='down')


# ═════════════════════ 12. 악 — 네온 아지트 ═════════════════════
def dark(e):
    r, C = e.r, e.C
    # 붉은 네온 띠 (레드스톤 블록이 램프를 켬)
    for x in range(C['X0'] + 1, C['X1']):
        e.SA(x, 13, C['Z0'] - 1, 'redstone_lamp' if x % 2 == 0 else 'redstone_block', **({'lit': True} if x % 2 == 0 else {}))
    for z in range(C['Z0'], C['Z1'] + 1):
        for xw in (C['X0'] - 1, C['X1'] + 1):
            e.SA(xw, 13, z, 'redstone_lamp' if z % 2 == 0 else 'redstone_block', **({'lit': True} if z % 2 == 0 else {}))
    e.ground(lambda x, z: (r.choice(['grass_block', 'podzol', 'podzol']), {}))
    e.flowers(lambda x, z: None)
    e.hedges('polished_blackstone_wall', up=True, north='none', south='none', east='none', west='none', waterlogged=False)
    # 나무 → 짙은 참나무
    for (x, y, z), (n, p) in list(e.g.items()):
        if n == 'oak_log': e.S(x, y, z, 'dark_oak_log', axis='y')
        elif n in ('oak_leaves', 'flowering_azalea_leaves', 'azalea_leaves') and not e.is_hedge(x, y, z): e.S(x, y, z, 'dark_oak_leaves', **LEAFP)
    # 철창 담장 + 영혼 등불 기둥
    for x in list(range(0, 19)) + list(range(28, 47)):
        e.S(x, 1, 0, 'iron_bars'); e.S(x, 2, 0, 'iron_bars')
        if x % 5 == 0: e.F(x, 1, 0, x, 3, 0, 'polished_blackstone_bricks'); e.S(x, 4, 0, 'soul_lantern', hanging=False, waterlogged=False)
    # 용마루 철창 가시
    for z in range(C['Z0'], C['Z1'] + 1): e.SA(23, 27, z, 'iron_bars')
    # 필드: 스컬크 침식
    for x, z in field_cells(e):
        if r.random() < 0.35: e.S(x, 0, z, 'sculk')
        elif r.random() < 0.08: e.SA(x, 1, z, 'sculk_vein', down=True, waterlogged=False)
    for x, z in FIELD_CORNERS:
        e.S(x, 1, z, 'sculk_catalyst', bloom=False); e.S(x, 2, z, 'soul_lantern', hanging=False, waterlogged=False)
    for x, z in ((17, 31), (29, 31)): e.S(x, 0, z, 'crying_obsidian')
    # 천장에서 내려오는 쇠사슬
    for x, y, z in e.hang_spots(22):
        e.F(x, y - r.randint(2, 7), z, x, y, z, 'chain', axis='y', waterlogged=False)
    # 관장 무대 양옆 레드 네온 기둥
    for x in (15, 31):
        for y in range(2, 9): e.S(x, y, 45, 'redstone_lamp' if y % 2 else 'redstone_block', **({'lit': True} if y % 2 else {}))


# ═════════════════════ 13. 강철 — 공장 ═════════════════════
def steel(e):
    r, C = e.r, e.C
    for x, y, z, n in list(e.exterior_wall_cells()):
        if n == 'quartz_pillar': e.S(x, y, z, 'iron_block')
    for (x, y, z), (n, p) in list(e.g.items()):
        if y >= 15 and n == 'quartz_pillar' and z == C['Z0']: e.S(x, y, z, 'iron_block')
        if y >= 15 and n == 'smooth_quartz' and (z in C['PIL_Z'] or z == C['Z0'] - 1): e.S(x, y, z, 'iron_block')
    # 엠블럼 뒤 톱니바퀴
    for a in range(-9, 10):
        for b in range(-9, 10):
            d = math.hypot(a, b); y = 20 + b
            if y < 15: continue
            tooth = int((math.atan2(b, a) + math.pi) / (2 * math.pi) * 18) % 2 == 0
            if 6.6 < d <= 7.6 or (7.6 < d <= 8.7 and tooth):
                e.S(C['CX'] + a, y, C['Z0'] - 1, 'iron_block')
    # 공장 굴뚝
    for cx, cz in ((10, 40), (36, 40)): e.chimney(cx, cz, 'polished_andesite')
    for cx, cz in ((10, 40), (36, 40)):
        for dx, dz in ((-1, -1), (1, -1), (-1, 1), (1, 1)): e.S(cx + dx, 27, cz + dz, 'iron_block')
    # 외벽 배관
    for z in (19, 31, 43):
        for xw in (C['X0'] - 1, C['X1'] + 1):
            for y in range(1, 14): e.S(xw, y, z, 'chain', axis='y', waterlogged=False) if y % 5 == 0 else e.S(xw, y, z, 'iron_block' if y in (1, 13) else 'waxed_cut_copper')
    e.hedges('iron_bars')
    # 앞마당: 금속 조형물
    trunks = e.remove_trees()
    for x, z, front in trunks:
        if front:
            e.F(x, 1, z, x, 3, z, 'iron_block'); e.S(x, 4, z, 'grindstone', face='floor', facing='north')
            e.S(x, 5, z, 'lightning_rod', facing='up', powered=False, waterlogged=False)
        else:
            e.S(x, 1, z, 'anvil', facing='north')
    # 필드: 철판 + 기계 기둥
    for x, z in field_cells(e):
        if r.random() < 0.08 and e.air(x, 1, z): e.S(x, 1, z, 'heavy_weighted_pressure_plate', power=0)
    for x, z in INNER_CORNERS:
        e.F(x, 1, z, x, 3, z, 'iron_block'); e.S(x, 4, z, 'anvil', facing='north')
        e.S(x + (1 if x < 23 else -1), 2, z, 'grindstone', face='wall', facing='east' if x < 23 else 'west')
    for x, y, z in e.hang_spots(18):
        L = r.randint(3, 7)
        e.F(x, y - L + 1, z, x, y, z, 'chain', axis='y', waterlogged=False)
        if r.random() < 0.5: e.S(x, y - L, z, 'iron_bars')
        else: e.S(x, y - L, z, 'waxed_copper_bulb', lit=True, powered=False)


# ═════════════════════ 14. 페어리 — 벚꽃 정원 ═════════════════════
HEART = [".#.#.", "#####", "#####", ".###.", "..#.."]
def fairy(e):
    r, C = e.r, e.C
    # 캔디 줄무늬 지붕
    for (x, y, z), (n, p) in list(e.g.items()):
        if y >= 15 and n == 'pink_concrete' and ((x - 3) // 3) % 2: e.S(x, y, z, 'white_concrete')
    e.paint_bay(HEART, 'magenta_concrete', ('white_concrete',))
    trunks = e.remove_trees()
    def cherry(x, z, h):
        e.F(x, 1, z, x, h, z, 'cherry_log', axis='y')
        e.leaves_ball(x, h + 1, z, 2.8, ['cherry_leaves', 'cherry_leaves', 'flowering_azalea_leaves'])
    for x, z, front in trunks: cherry(x, z, 5 if front else 3)
    for x, z in ((12, 8), (34, 8)): cherry(x, z, 4)
    e.hedges('cherry_leaves', **LEAFP)
    def petals(x, z):
        return ('pink_petals', {'facing': r.choice(['north', 'south', 'east', 'west']), 'flower_amount': r.randint(1, 4)})
    e.flowers(lambda x, z: petals(x, z) if r.random() < 0.6 else (r.choice(['pink_tulip', 'allium', 'lily_of_the_valley']), {}))
    for x in range(e.W):
        for z in range(10):
            if e.G(x, 0, z) == 'grass_block' and e.air(x, 1, z) and r.random() < 0.25:
                e.S(x, 1, z, 'pink_petals', **petals(x, z)[1])
    # 꽃 아치 (보행로)
    for zc in (1, 3):
        for a in range(-6, 7):
            for b in range(0, 7):
                if 4.2 < math.hypot(a, b) <= 5.2:
                    e.SA(C['CX'] + a, 1 + b, zc, r.choice(['cherry_leaves', 'flowering_azalea_leaves']), **LEAFP)
    # 엠블럼 테두리 → 진주빛 개구리불
    for (x, y, z), (n, p) in list(e.g.items()):
        if z == C['Z0'] and n == 'sea_lantern' and y >= 15: e.S(x, y, z, 'pearlescent_froglight', axis='y')
    # 필드: 벚나무 + 꽃잎 + 꽃 고리
    for x, z in INNER_CORNERS:
        e.S(x, 0, z, 'grass_block', snowy=False); cherry(x, z, 3)
    for x, z in field_cells(e):
        if r.random() < 0.18 and e.air(x, 1, z):
            e.S(x, 0, z, 'grass_block', snowy=False); e.S(x, 1, z, 'pink_petals', **petals(x, z)[1])
    # 포자 꽃 (천장)
    for x, y, z in e.hang_spots(22): e.S(x, y, z, 'spore_blossom')
    for _ in range(8):
        x, z = r.randint(5, 41), r.randint(11, 18)
        if e.air(x, 6, z) and not e.air(x, 7, z): e.S(x, 6, z, 'spore_blossom')


FEATURES = dict(fire=fire, grass=grass, electric=electric, ice=ice, fighting=fighting, poison=poison,
                psychic=psychic, bug=bug, rock=rock, ghost=ghost, dragon=dragon, dark=dark, steel=steel, fairy=fairy)


# ═════════════════════ 후처리: 연결 / 조명 ═════════════════════
PLANTS = {'poppy', 'dandelion', 'cornflower', 'allium', 'oxeye_daisy', 'azure_bluet', 'red_tulip', 'white_tulip', 'pink_tulip',
          'short_grass', 'tall_grass', 'fern', 'dead_bush', 'red_mushroom', 'brown_mushroom', 'crimson_roots', 'pink_petals',
          'flowering_azalea', 'cobweb', 'vine', 'cave_vines', 'cave_vines_plant', 'hanging_roots', 'spore_blossom', 'blue_orchid',
          'lily_of_the_valley', 'moss_carpet', 'cocoa', 'sculk_vein', 'lava', 'water', 'end_rod', 'daylight_detector',
          'dragon_head', 'anvil', 'grindstone', 'pointed_dripstone', 'chain', 'iron_bars'}
NONFULL = ('slab', 'stairs', 'carpet', 'lantern', 'potted', 'flower_pot', 'door', 'sign', 'banner', 'trapdoor', 'button',
           'campfire', 'bell', 'wall', 'leaves', 'rod', 'plate', 'cluster', 'bud', 'fence', 'pane', 'skull', 'head')

def is_full(n):
    if n in ('air', 'light') or n in PLANTS: return False
    if n == 'sea_lantern': return True
    return not any(s in n for s in NONFULL)

def connect_pass(e):
    dirs = {'north': (0, -1), 'south': (0, 1), 'west': (-1, 0), 'east': (1, 0)}
    for (x, y, z), (n, p) in list(e.g.items()):
        pane = 'pane' in n or n == 'iron_bars'
        fence = n.endswith('_fence')
        if not (pane or fence): continue
        q = dict(p)
        for d, (dx, dz) in dirs.items():
            m = e.G(x + dx, y, z + dz)
            if pane: ok = 'pane' in m or m == 'iron_bars' or is_full(m) or m.endswith('_wall')
            else: ok = (m.endswith('_fence') and (('nether' in m) == ('nether' in n))) or m.endswith('_fence_gate') or is_full(m)
            q[d] = 'true' if ok else 'false'
        q['waterlogged'] = 'false'
        e.g[(x, y, z)] = (n, q)

def light_pass(e):
    for x in range(1, e.W - 1, 4):
        for z in range(1, e.D - 1, 4):
            for y in range(1, 26):
                if e.air(x, y, z) and not e.air(x, y - 1, z) and e.G(x, y - 1, z) not in ('lava',) and e.air(x, y + 1, z):
                    ty = y + 1 if e.air(x, y + 2, z) else y
                    if e.G(x, ty, z) == 'air': e.S(x, ty, z, 'light', level=13, waterlogged=False)

def apply(key, g, b, C):
    e = Ed(g, b, C, seed=sum(map(ord, key)) * 7)
    FEATURES[key](e)
    connect_pass(e)
    light_pass(e)
