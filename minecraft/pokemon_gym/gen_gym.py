#!/usr/bin/env python3
"""포켓몬 체육관 구조물(.nbt) 생성기 — Minecraft Java 1.21.1 (DataVersion 3955).

크기 47 x 30 x 47 (구조물 블록 최대 48 이내).
정면(입구)은 북쪽(-Z). 구조물 블록 기준 원점에서 +X, +Y, +Z 방향으로 지어진다.

  python3 gen_gym.py   ->  pokemon_gym.nbt, pokemon_gym_datapack.zip 생성
"""
import gzip, struct, math, random, json, os, zipfile
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import type_features

# ───────────────────────── NBT writer ─────────────────────────
class Byte(int): pass
class Short(int): pass
class Int(int): pass
class Long(int): pass
class Float(float): pass
class Double(float): pass
class TList(list):
    def __init__(self, tid, items=()):
        super().__init__(items); self.tid = tid

def _tid(v):
    if isinstance(v, Byte) or isinstance(v, bool): return 1
    if isinstance(v, Short): return 2
    if isinstance(v, Long): return 4
    if isinstance(v, Float): return 5
    if isinstance(v, Double): return 6
    if isinstance(v, TList): return 9
    if isinstance(v, dict): return 10
    if isinstance(v, str): return 8
    if isinstance(v, int): return 3
    if isinstance(v, float): return 6
    raise TypeError(type(v))

def _s(s):
    b = s.encode('utf-8'); return struct.pack('>H', len(b)) + b

def _payload(v, out):
    t = _tid(v)
    if t == 1: out.append(struct.pack('>b', int(v)))
    elif t == 2: out.append(struct.pack('>h', v))
    elif t == 3: out.append(struct.pack('>i', v))
    elif t == 4: out.append(struct.pack('>q', v))
    elif t == 5: out.append(struct.pack('>f', v))
    elif t == 6: out.append(struct.pack('>d', v))
    elif t == 8: out.append(_s(v))
    elif t == 9:
        out.append(struct.pack('>bi', v.tid if len(v) else 0, len(v)))
        for e in v: _payload(e, out)
    elif t == 10:
        for k, e in v.items():
            out.append(struct.pack('>b', _tid(e))); out.append(_s(k)); _payload(e, out)
        out.append(b'\x00')

def nbt_bytes(root):
    out = [b'\x0a', _s('')]; _payload(root, out); return b''.join(out)

# ───────────────────────── world grid ─────────────────────────
W, H, D = 47, 30, 47
CX = 23                      # 건물 중심 X
grid = {}                    # (x,y,z) -> (name, props-dict)
bent = {}                    # block entities
ents = []                    # entities
rng = random.Random(151)

def S(x, y, z, name, **p):
    if 0 <= x < W and 0 <= y < H and 0 <= z < D:
        grid[(x, y, z)] = (name, {k: str(v).lower() if isinstance(v, bool) else str(v) for k, v in p.items()})
        bent.pop((x, y, z), None)

def F(x1, y1, z1, x2, y2, z2, name, **p):
    for x in range(min(x1, x2), max(x1, x2) + 1):
        for y in range(min(y1, y2), max(y1, y2) + 1):
            for z in range(min(z1, z2), max(z1, z2) + 1):
                S(x, y, z, name, **p)

def G(x, y, z):
    return grid.get((x, y, z), ('air', {}))[0]

def is_air(x, y, z):
    return G(x, y, z) in ('air', 'light')

def SA(x, y, z, name, **p):          # 비어 있을 때만
    if is_air(x, y, z): S(x, y, z, name, **p)

LEAF = dict(persistent=True, distance=1, waterlogged=False)

def sign(x, y, z, facing, lines, wood='dark_oak', glow=False, color='black'):
    S(x, y, z, f'{wood}_wall_sign', facing=facing, waterlogged=False)
    bent[(x, y, z)] = sign_nbt('minecraft:sign', lines, glow, color, both=False)

def hanging_sign(x, y, z, rotation, lines, wood='dark_oak'):
    S(x, y, z, f'{wood}_hanging_sign', rotation=rotation, attached=False, waterlogged=False)
    bent[(x, y, z)] = sign_nbt('minecraft:hanging_sign', lines, False, 'black', both=True)

def sign_nbt(eid, lines, glow, color, both):
    def comp(l):
        c = {"text": l.replace('§l', '').replace('§4', '')}
        if '§l' in l: c['bold'] = True
        if '§4' in l: c['color'] = 'dark_red'
        return json.dumps(c, ensure_ascii=False)
    msgs = TList(8, [comp(l) for l in (lines + [''] * 4)[:4]])
    txt = {'messages': msgs, 'color': color, 'has_glowing_text': Byte(1 if glow else 0)}
    empty = {'messages': TList(8, ['""'] * 4), 'color': 'black', 'has_glowing_text': Byte(0)}
    return {'id': eid, 'front_text': txt, 'back_text': txt if both else empty, 'is_waxed': Byte(1)}

def banner(x, y, z, facing):
    S(x, y, z, 'red_wall_banner', facing=facing)
    pats = [('half_horizontal_bottom', 'white'), ('stripe_middle', 'black'),
            ('circle', 'white'), ('border', 'black')]
    bent[(x, y, z)] = {'id': 'minecraft:banner', 'patterns': TList(10, [
        {'pattern': 'minecraft:' + p, 'color': c} for p, c in pats])}

FACE = {'north': (2, 180.0), 'south': (3, 0.0), 'west': (4, 90.0), 'east': (5, 270.0)}
def item_frame(x, y, z, facing, item):
    code, yaw = FACE[facing]
    t = 0.03125
    px, py, pz = x + 0.5, y + 0.5, z + 0.5
    if facing == 'north': pz = z + 1 - t
    if facing == 'south': pz = z + t
    if facing == 'west': px = x + 1 - t
    if facing == 'east': px = x + t
    pos = TList(6, [Double(px), Double(py), Double(pz)])
    ents.append({'pos': pos, 'blockPos': TList(3, [Int(x), Int(y), Int(z)]), 'nbt': {
        'id': 'minecraft:item_frame', 'Pos': TList(6, list(pos)),
        'Motion': TList(6, [Double(0), Double(0), Double(0)]),
        'Rotation': TList(5, [Float(yaw), Float(0)]),
        'Facing': Byte(code), 'TileX': Int(x), 'TileY': Int(y), 'TileZ': Int(z),
        'Item': {'id': 'minecraft:' + item, 'count': Int(1)},
        'ItemRotation': Byte(0), 'ItemDropChance': Float(1.0),
        'Fixed': Byte(1), 'Invisible': Byte(0)}})

def roof_h(x):
    dx = x - CX
    return 14 + int(round(12 * math.sqrt(max(0.0, 1 - (dx / 21.0) ** 2))))

def pokeball(cells_fn, cx, cy, r_in, r_out, band_axis_val, top_is_positive=True,
             white='smooth_quartz', btn_in=1.5, btn_ring=2.6):
    """원판 형태 몬스터볼 무늬. cells_fn(a, b, block) 로 배치 (a=가로, b=세로)."""
    R = int(math.ceil(r_out))
    for a in range(-R, R + 1):
        for b in range(-R, R + 1):
            d = math.hypot(a, b)
            if d > r_out: continue
            if d > r_in: blk = 'black_concrete'
            elif d <= btn_in: blk = white
            elif d <= btn_ring: blk = 'black_concrete'
            elif b == 0: blk = 'black_concrete'
            elif (b > 0) == top_is_positive: blk = 'BALL_RED'
            else: blk = white
            cells_fn(cx + a, cy + b, blk)

# ═════════════════════════ BUILD ═════════════════════════
X0, X1 = 3, 43            # 외벽 X
Z0, Z1 = 10, 46           # 외벽 Z (정면 z=10, 후면 z=46)
ZW = 19                   # 로비/경기장 사이 벽
PIL_X = [3, 9, 15, 31, 37, 43]
PIL_Z = [10, 16, 22, 28, 34, 40, 46]

# ── 지면 ──
F(0, 0, 0, W - 1, 0, D - 1, 'grass_block', snowy=False)

# ── 앞마당 (z 0..9) ──
for z in range(0, 10):
    for x in range(20, 27):
        if x in (20, 26): S(x, 0, z, 'smooth_quartz')
        elif x == 23: S(x, 0, z, 'red_concrete' if z % 2 == 0 else 'polished_andesite')
        else: S(x, 0, z, 'polished_andesite' if (z + x) % 2 else 'smooth_stone')
# 동상 광장 패드 + 연결 통로
for sx in (14, 32):
    for x in range(sx - 3, sx + 4):
        for z in range(1, 8):
            if abs(x - sx) + abs(z - 4) <= 4:
                S(x, 0, z, 'smooth_stone' if (x + z) % 2 else 'polished_andesite')
    a, b = (sx + 4, 19) if sx < CX else (27, sx - 4)
    for x in range(a, b + 1):
        S(x, 0, 4, 'polished_andesite')
# 입구 앞 매트
F(21, 0, 8, 25, 0, 9, 'red_concrete')
F(22, 0, 8, 24, 0, 9, 'polished_andesite')

# ── 체육관 동상 (몬스터볼 동상) ──
def statue(sx, sz):
    F(sx - 1, 1, sz - 1, sx + 1, 1, sz + 1, 'polished_andesite')
    F(sx - 1, 2, sz - 1, sx + 1, 2, sz + 1, 'smooth_quartz')
    S(sx, 3, sz, 'quartz_pillar', axis='y'); S(sx, 4, sz, 'chiseled_quartz_block')
    cy = 7
    for dx in range(-3, 4):
        for dy in range(-3, 4):
            for dz in range(-3, 4):
                if dx * dx + dy * dy + dz * dz > 5.3: continue
                if dy > 0: b = 'BALL_RED'
                elif dy == 0: b = 'black_concrete'
                else: b = 'BALL_WHITE'
                if dy == 0 and dx == 0 and abs(dz) == 2: b = 'BALL_WHITE'
                S(sx + dx, cy + dy, sz + dz, b)
    S(sx, 7, sz - 3, 'stone_button', face='wall', facing='north', powered=False)
    sign(sx, 2, sz - 2, 'north', ['§l{TYPE} 타입', '§l포켓몬 체육관', '{TYPE_EN} GYM', '도전자 환영!'])
    sign(sx, 1, sz - 2, 'north', ['', '관장을 이기면', '배지를 드립니다', ''])
statue(14, 4); statue(32, 4)

# ── 가로등 ──
for lx, lz in [(18, 1), (28, 1), (18, 7), (28, 7), (8, 9), (38, 9)]:
    F(lx, 1, lz, lx, 3, lz, 'polished_blackstone_wall', up=True, north='none', south='none', east='none', west='none', waterlogged=False)
    S(lx, 4, lz, 'lantern', hanging=False, waterlogged=False)

# ── 나무 ──
def tree(tx, tz, hgt=5):
    for y in range(1, hgt + 1): S(tx, y, tz, 'oak_log', axis='y')
    for dx in range(-2, 3):
        for dy in range(-2, 2):
            for dz in range(-2, 3):
                if dx * dx + dy * dy * 1.6 + dz * dz <= 5.2 and (dx, dz) != (0, 0) or (dx, dz) == (0, 0) and dy > 0:
                    SA(tx + dx, hgt + dy, tz + dz, rng.choice(['oak_leaves', 'oak_leaves', 'flowering_azalea_leaves']), **LEAF)
tree(4, 4); tree(42, 4); tree(9, 1, 4); tree(37, 1, 4)

# ── 벤치 ──
for bx in (5, 39):
    F(bx, 1, 7, bx + 2, 1, 7, 'spruce_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)

# ── 건물 바닥 ──
F(X0, 0, Z0, X1, 0, Z1, 'polished_andesite')

# ── 외벽 ──
def wall_column(x, z, pil):
    for y in range(1, 15):
        if pil: S(x, y, z, 'quartz_pillar', axis='y')
        elif y == 1: S(x, y, z, 'polished_andesite')
        elif y in (7, 14): S(x, y, z, 'red_concrete')
        else: S(x, y, z, 'white_concrete')

for z in range(Z0, Z1 + 1):            # 측벽
    for x in (X0, X1):
        wall_column(x, z, z in PIL_Z)
for x in range(X0, X1 + 1):            # 정면/후면
    for z in (Z0, Z1):
        wall_column(x, z, x in PIL_X if z == Z0 else x in (3, 9, 15, 23, 31, 37, 43))

# 측벽 창 (위층 / 경기장 상단 띠창, 로비 1층 창)
for z in range(Z0, Z1 + 1):
    seg = [p for p in PIL_Z if p <= z]
    if not seg or z in PIL_Z: continue
    off = z - seg[-1]
    if 2 <= off <= 4:
        for x in (X0, X1):
            F(x, 9, z, x, 12, z, 'light_blue_stained_glass')
            if z < ZW: F(x, 2, z, x, 5, z, 'light_blue_stained_glass')
            if z > ZW + 4: S(x, 13, z, 'sea_lantern')

# 정면 창
for xs in [(5, 7), (11, 13), (33, 35), (39, 41)]:
    F(xs[0], 2, Z0, xs[1], 5, Z0, 'light_blue_stained_glass')
    F(xs[0], 9, Z0, xs[1], 12, Z0, 'light_blue_stained_glass')
    F(xs[0], 1, Z0 - 1, xs[1], 1, Z0 - 1, 'smooth_quartz_slab', type='top', waterlogged=False)  # 창턱
    F(xs[0], 8, Z0 - 1, xs[1], 8, Z0 - 1, 'smooth_quartz_slab', type='top', waterlogged=False)

# 정문
F(20, 1, Z0, 20, 6, Z0, 'quartz_pillar', axis='y'); F(26, 1, Z0, 26, 6, Z0, 'quartz_pillar', axis='y')
F(21, 1, Z0, 21, 4, Z0, 'light_blue_stained_glass'); F(25, 1, Z0, 25, 4, Z0, 'light_blue_stained_glass')
F(22, 1, Z0, 24, 4, Z0, 'air')
F(20, 5, Z0, 26, 5, Z0, 'chiseled_quartz_block')
F(21, 6, Z0, 25, 6, Z0, 'light_blue_stained_glass')

# 캐노피
F(19, 6, 5, 27, 6, 9, 'smooth_quartz')
for x in range(19, 28):
    for z in range(5, 10):
        if x in (19, 27) or z == 5: S(x, 6, z, 'red_concrete')
F(19, 7, 5, 27, 7, 5, 'smooth_quartz_slab', type='bottom', waterlogged=False)
for px in (19, 27):
    F(px, 1, 5, px, 5, 5, 'quartz_pillar', axis='y')
    S(px, 0, 5, 'chiseled_quartz_block')
for lx in (21, 23, 25):
    S(lx, 5, 7, 'lantern', hanging=True, waterlogged=False)

# 'GYM' 글자 (정면 z=9, 바라보는 사람 기준 좌→우 = +X→-X)
FONT = {
    'G': ["###", "#..", "#.#", "#.#", "###"],
    'Y': ["#.#", "#.#", ".#.", ".#.", ".#."],
    'M': ["#...#", "##.##", "#.#.#", "#...#", "#...#"],
}
cur = 29
for ch in "GYM":
    g = FONT[ch]
    for r, row in enumerate(g):
        for c, v in enumerate(row):
            if v == '#': S(cur - c, 12 - r, Z0 - 1, 'red_concrete')
    cur -= len(g[0]) + 1

# 정면 현수막
for bx in (9, 15, 31, 37):
    banner(bx, 12, Z0 - 1, 'north')
banner(17, 5, Z0 - 1, 'north'); banner(29, 5, Z0 - 1, 'north')

# 정면 화단
for x in list(range(4, 18)) + list(range(29, 43)):
    if x in (19, 27): continue
    if x in (8, 38): continue
    S(x, 1, Z0 - 1, 'flowering_azalea_leaves' if x % 3 == 0 else 'azalea_leaves', **LEAF)
FLOWERS = ['poppy', 'dandelion', 'cornflower', 'allium', 'oxeye_daisy', 'azure_bluet', 'red_tulip', 'white_tulip']
for x in list(range(4, 18)) + list(range(29, 43)):
    if x not in (8, 38) and is_air(x, 1, Z0 - 2) and G(x, 0, Z0 - 2) == 'grass_block':
        S(x, 1, Z0 - 2, rng.choice(FLOWERS))

# ── 처마 코니스 (y=14 링) ──
for x in range(X0 - 1, X1 + 2):
    SA(x, 14, Z0 - 1, 'smooth_quartz_slab', type='top', waterlogged=False)
for z in range(Z0 - 1, Z1 + 1):
    SA(X0 - 1, 14, z, 'smooth_quartz_slab', type='top', waterlogged=False)
    SA(X1 + 1, 14, z, 'smooth_quartz_slab', type='top', waterlogged=False)

# ── 박공벽 (정면/후면/내부) ──
for x in range(X0, X1 + 1):
    for y in range(15, roof_h(x)):
        for z in (Z0, Z1, ZW):
            S(x, y, z, 'white_concrete')
    if x in PIL_X and x not in (3, 43):
        for y in range(15, roof_h(x)):
            S(x, y, Z0, 'quartz_pillar', axis='y')

# ── 볼트 지붕 ──
for x in range(X0 - 1, X1 + 2):
    top = roof_h(min(max(x, X0), X1)) - (1 if x in (X0 - 1, X1 + 1) else 0)
    nb = min(roof_h(x - 1) if X0 <= x - 1 <= X1 else 14, roof_h(x + 1) if X0 <= x + 1 <= X1 else 14)
    lo = min(top, nb + 1) if X0 <= x <= X1 else 15
    if x in (X0 - 1, X1 + 1): lo, top = 15, 15
    for z in range(Z0 - 1 if x in range(X0, X1 + 1) else Z0, Z1 + 1):
        for y in range(lo, top + 1):
            if z in PIL_Z or z == Z0 - 1: blk = 'smooth_quartz'
            elif 20 <= x <= 26 and ZW + 1 <= z <= Z1 - 1 and y == top: blk = 'light_blue_stained_glass'
            else: blk = 'red_concrete'
            S(x, y, z, blk)
# 피뢰침
S(CX, 27, Z0 - 1, 'lightning_rod', facing='up', powered=False, waterlogged=False)
S(CX, 27, Z1, 'lightning_rod', facing='up', powered=False, waterlogged=False)

# 정면 대형 몬스터볼 엠블럼 (z=9, 돌출)
pokeball(lambda a, b, blk: S(a, b, Z0 - 1, blk), CX, 20, 5.6, 6.6, 0)
# 엠블럼 테두리 조명
for a in range(-7, 8):
    for b in range(-7, 8):
        d = math.hypot(a, b)
        if 6.6 < d <= 7.3 and (a + b) % 3 == 0 and 20 + b >= 15:
            S(CX + a, 20 + b, Z0, 'sea_lantern')

# ═════════════════ 내부 ═════════════════
# ── 로비 1층 (z 11..18, y1..6) ──
for x in range(X0 + 1, X1):
    for z in range(Z0 + 1, ZW):
        S(x, 0, z, 'smooth_quartz' if ((x // 2) + (z // 2)) % 2 else 'polished_diorite')
F(22, 0, Z0 + 1, 24, 0, ZW, 'red_concrete')
pokeball(lambda a, b, blk: S(a, 0, b, blk), CX, 15, 2.6, 3.6, 0, btn_in=0.5, btn_ring=1.2)
# 로비/경기장 사이 벽
for x in range(X0 + 1, X1):
    for y in range(1, 7):
        S(x, y, ZW, 'polished_andesite' if y == 1 else ('red_concrete' if y == 6 else 'white_concrete'))
F(20, 1, ZW, 20, 6, ZW, 'quartz_pillar', axis='y'); F(26, 1, ZW, 26, 6, ZW, 'quartz_pillar', axis='y')
F(21, 1, ZW, 25, 5, ZW, 'air')
F(21, 6, ZW, 25, 6, ZW, 'chiseled_quartz_block')
hanging_sign(CX, 6, ZW - 1, 0, ['', '▶ 배틀 필드', 'BATTLE FIELD', ''])

# 2층 바닥 (y=7) + 천장 조명
F(X0 + 1, 7, Z0 + 1, X1 - 1, 7, ZW, 'polished_andesite')
for x in range(X0 + 1, X1):
    for z in range(Z0 + 1, ZW):
        if x % 6 == 2 and z in (13, 17): S(x, 7, z, 'sea_lantern')

# 계단 (좌: +X로 상승, 우: -X로 상승)
for i in range(6):
    xl, xr = 6 + i, 40 - i
    for z in (17, 18):
        if i > 0: F(xl, 1, z, xl, i, z, 'white_concrete'); F(xr, 1, z, xr, i, z, 'white_concrete')
        S(xl, 1 + i, z, 'quartz_stairs', facing='east', half='bottom', shape='straight', waterlogged=False)
        S(xr, 1 + i, z, 'quartz_stairs', facing='west', half='bottom', shape='straight', waterlogged=False)
F(6, 7, 17, 11, 7, 18, 'air'); F(35, 7, 17, 40, 7, 18, 'air')
for z in (17, 18):
    S(12, 7, z, 'smooth_quartz'); S(34, 7, z, 'smooth_quartz')

# 대기석 소파 (좌측)
def sofa(x1, x2, z, facing):
    F(x1, 1, z, x2, 1, z, 'crimson_stairs', facing=facing, half='bottom', shape='straight', waterlogged=False)
    S(x1 - 1, 1, z, 'crimson_trapdoor', facing='west', half='bottom', open=True, powered=False, waterlogged=False)
    S(x2 + 1, 1, z, 'crimson_trapdoor', facing='east', half='bottom', open=True, powered=False, waterlogged=False)
sofa(7, 11, 12, 'north'); sofa(7, 11, 15, 'south')
F(8, 1, 13, 10, 1, 14, 'dark_oak_slab', type='top', waterlogged=False)
S(9, 2, 13, 'potted_red_tulip'); S(8, 2, 14, 'lantern', hanging=False, waterlogged=False)
sofa(15, 17, 12, 'north')
S(14, 1, 15, 'dark_oak_slab', type='top', waterlogged=False); S(14, 2, 15, 'potted_fern')
for x in range(6, 13):
    for z in range(11, 17):
        SA(x, 1, z, 'red_carpet')
# 화분
for px, pz in [(4, 11), (19, 11), (27, 11), (42, 11), (19, 18), (27, 18), (4, 16), (42, 16)]:
    S(px, 1, pz, 'potted_flowering_azalea_bush')
for px in (19, 27):
    S(px, 1, 17, 'DECO_BASE'); S(px, 2, 17, 'DECO_TOP')

# 공지판 / 규칙
sign(4, 3, 16, 'east', ['§l체육관 규칙', '1. 정정당당하게', '2. 1:1 배틀', '3. 승자에게 배지'])
sign(4, 4, 16, 'east', ['', '§4§l{TYPE} 타입 체육관', '체육관 리그 공인', ''])

# 접수 카운터 (우측)
F(30, 1, 14, 36, 1, 14, 'quartz_bricks')
F(30, 1, 12, 30, 1, 13, 'quartz_bricks'); F(36, 1, 12, 36, 1, 13, 'quartz_bricks')
F(30, 2, 14, 36, 2, 14, 'smooth_quartz_slab', type='bottom', waterlogged=False)
S(33, 2, 14, 'bell', attachment='floor', facing='north', powered=False)
S(31, 2, 14, 'potted_red_tulip'); S(35, 2, 14, 'potted_bamboo')
S(33, 1, 12, 'dark_oak_stairs', facing='north', half='bottom', shape='straight', waterlogged=False)
S(32, 1, 11, 'bookshelf'); S(34, 1, 11, 'bookshelf'); S(31, 1, 11, 'barrel', facing='up', open=False)
hanging_sign(33, 6, 14, 0, ['', '접 수 처', 'RECEPTION', ''])

# 자판기
for vx in (38, 40):
    S(vx, 1, 11, 'iron_block'); S(vx, 2, 11, 'light_blue_stained_glass'); S(vx, 3, 11, 'red_concrete')
    S(vx, 2, 12, 'stone_button', face='wall', facing='south', powered=False)

# 로비 진열 (경기장 벽면 액자)
for i, it in enumerate(['ender_pearl', 'golden_apple', 'totem_of_undying', 'experience_bottle']):
    item_frame(14 + i, 3, ZW - 1, 'north', it)
sign(15, 2, ZW - 1, 'north', ['', '추천 도구', '', ''])
for i, it in enumerate(['nautilus_shell', 'blaze_rod', 'prismarine_shard', 'phantom_membrane']):
    item_frame(29 + i, 3, ZW - 1, 'north', it)
sign(31, 2, ZW - 1, 'north', ['', '체육관 기념품', '', ''])

# ── 로비 2층 (y8..13) ──
F(X0 + 1, 14, Z0 + 1, X1 - 1, 14, ZW, 'white_concrete')
for x in range(X0 + 1, X1):
    for z in range(Z0 + 1, ZW):
        if x % 6 == 5 and z in (13, 17): S(x, 14, z, 'sea_lantern')
# 칸막이
F(X0 + 1, 8, 16, X1 - 1, 13, 16, 'white_concrete')
F(16, 8, Z0 + 1, 16, 13, 15, 'white_concrete'); F(30, 8, Z0 + 1, 30, 13, 15, 'white_concrete')
F(X0 + 1, 13, 16, X1 - 1, 13, 16, 'red_concrete')
# 문
for dx in (14, 32):
    S(dx, 8, 16, 'dark_oak_door', facing='south', half='lower', hinge='left', open=False, powered=False)
    S(dx, 9, 16, 'dark_oak_door', facing='south', half='upper', hinge='left', open=False, powered=False)
F(22, 8, 16, 24, 10, 16, 'air'); F(21, 8, 16, 21, 11, 16, 'quartz_pillar', axis='y'); F(25, 8, 16, 25, 11, 16, 'quartz_pillar', axis='y')
F(22, 11, 16, 24, 11, 16, 'chiseled_quartz_block')
# 발코니 난간 (경기장 조망)
F(X0 + 1, 8, ZW, X1 - 1, 8, ZW, 'white_stained_glass_pane')
F(5, 8, 17, 5, 8, 18, 'white_stained_glass_pane'); F(41, 8, 17, 41, 8, 18, 'white_stained_glass_pane')
F(X0 + 1, 7, ZW, X1 - 1, 7, ZW, 'smooth_quartz')

# 관장실 (좌, x4..15)
F(4, 7, 11, 15, 7, 15, 'dark_oak_planks')
F(15, 8, 11, 15, 10, 15, 'bookshelf')
F(8, 8, 13, 11, 8, 13, 'dark_oak_slab', type='top', waterlogged=False)
S(10, 8, 12, 'dark_oak_stairs', facing='north', half='bottom', shape='straight', waterlogged=False)
S(8, 8, 15, 'dark_oak_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
S(11, 8, 15, 'dark_oak_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
S(8, 9, 13, 'lantern', hanging=False, waterlogged=False)
S(11, 9, 13, 'potted_cactus')
S(4, 8, 11, 'potted_flowering_azalea_bush'); S(4, 8, 15, 'lectern', facing='east', has_book=False, powered=False)
banner(4, 12, 15, 'east')
for x in range(5, 15):
    for z in range(11, 16): SA(x, 8, z, 'red_carpet')

# 트로피 홀 (중앙, x17..29)
F(17, 7, 11, 29, 7, 15, 'smooth_quartz')
for i, (tb, tp) in enumerate([('gold_block', 'light_weighted_pressure_plate'), ('diamond_block', 'heavy_weighted_pressure_plate'),
                               ('emerald_block', 'light_weighted_pressure_plate'), ('amethyst_block', 'amethyst_cluster')]):
    px, pz = [(17, 12), (17, 14), (29, 12), (29, 14)][i]
    S(px, 8, pz, 'quartz_pillar', axis='y'); S(px, 9, pz, tb)
    if tp == 'amethyst_cluster': S(px, 10, pz, tp, facing='up', waterlogged=False)
    else: S(px, 10, pz, tp, power=0)
BADGES = ['heart_of_the_sea', 'emerald', 'diamond', 'amethyst_shard',
          'prismarine_crystals', 'blaze_powder', 'nether_star', 'echo_shard']
for i, xx in enumerate([17, 18, 19, 20, 26, 27, 28, 29]):
    item_frame(xx, 10, 15, 'north', BADGES[i])
sign(19, 9, 15, 'north', ['', '§l배지 컬렉션', 'BADGES', ''])
sign(27, 9, 15, 'north', ['', '역대 챔피언', '명예의 전당', ''])
F(20, 8, 12, 26, 8, 12, 'crimson_stairs', facing='north', half='bottom', shape='straight', waterlogged=False)
for x in range(18, 29):
    for z in range(11, 16): SA(x, 8, z, 'white_carpet')

# 라커룸 (우, x31..42)
F(31, 7, 11, 42, 7, 15, 'light_gray_concrete')
for z in range(11, 16):
    S(31, 8, z, 'barrel', facing='east', open=False); S(31, 9, z, 'barrel', facing='east', open=False)
F(34, 8, 13, 39, 8, 13, 'birch_slab', type='bottom', waterlogged=False)
for wx in (41, 42):
    S(wx, 8, 11, 'water_cauldron', level=3)
    S(wx, 11, 11, 'iron_bars')
S(42, 8, 15, 'potted_bamboo')

# ── 경기장 (z 20..45) ──
# 바닥: 통로 + 배틀 필드
for x in range(X0 + 1, X1):
    for z in range(ZW + 1, Z1):
        S(x, 0, z, 'smooth_stone' if x in (14, 32) else 'polished_andesite')
FX0, FX1, FZ0, FZ1, FCZ = 15, 31, 23, 39, 31
for x in range(FX0, FX1 + 1):
    for z in range(FZ0, FZ1 + 1):
        line = x in (FX0, FX1) or z in (FZ0, FZ1) or z == FCZ
        if line: S(x, 0, z, 'LINE')
        else: S(x, 0, z, 'FIELD')
# 센터 서클 + 몬스터볼
for a in range(-5, 6):
    for b in range(-5, 6):
        d = math.hypot(a, b)
        if 3.6 < d <= 4.5: S(CX + a, 0, FCZ + b, 'LINE')
pokeball(lambda a, b, blk: S(a, 0, b, blk), CX, FCZ, 2.6, 3.6, 0, btn_in=0.5, btn_ring=1.2)
# 트레이너 박스
for z0 in (25, 34):
    for x in range(20, 27):
        for z in range(z0, z0 + 4):
            if x in (20, 26) or z in (z0, z0 + 3): S(x, 0, z, 'LINE')

# 도전자 단상
F(20, 1, 20, 26, 1, 22, 'smooth_quartz_slab', type='bottom', waterlogged=False)

# 관장 무대
F(15, 1, 42, 31, 1, 45, 'smooth_quartz')
F(16, 1, 41, 30, 1, 41, 'quartz_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
F(20, 2, 43, 26, 2, 45, 'quartz_bricks')
F(21, 2, 42, 25, 2, 42, 'quartz_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
for x in range(20, 27):
    for z in range(43, 46): S(x, 3, z, 'red_carpet')
S(CX, 3, 45, 'quartz_stairs', facing='south', half='bottom', shape='straight', waterlogged=False)
S(CX - 1, 3, 45, 'smooth_quartz_slab', type='bottom', waterlogged=False)
S(CX + 1, 3, 45, 'smooth_quartz_slab', type='bottom', waterlogged=False)
F(CX - 1, 2, Z1, CX + 1, 5, Z1, 'red_concrete'); S(CX, 6, Z1, 'gold_block')
S(CX - 1, 6, Z1, 'gold_block'); S(CX + 1, 6, Z1, 'gold_block'); S(CX, 7, Z1, 'gold_block')
for bx in (17, 29):
    S(bx, 2, 43, 'campfire', facing='north', lit=True, signal_fire=False, waterlogged=False)
    F(bx, 2, 45, bx, 6, 45, 'quartz_pillar', axis='y'); S(bx, 7, 45, 'sea_lantern')
for bx in (15, 31):
    S(bx, 2, 42, 'DECO_BASE'); S(bx, 3, 42, 'DECO_TOP')

# 전광판
F(17, 7, Z1 - 1, 29, 13, Z1 - 1, 'smooth_quartz')
F(18, 8, Z1 - 1, 28, 12, Z1 - 1, 'black_concrete')
sign(19, 10, Z1 - 2, 'north', ['', 'CHALLENGER', '도전자', ''], glow=True, color='light_blue')
sign(CX, 10, Z1 - 2, 'north', ['', '§lVS', '', ''], glow=True, color='yellow')
sign(27, 10, Z1 - 2, 'north', ['', 'GYM LEADER', '{TYPE} 관장', ''], glow=True, color='red')
# 내부 후면 엠블럼
pokeball(lambda a, b, blk: S(a, b, Z1 - 1, blk), CX, 19, 4.6, 5.6, 0, btn_in=1.2, btn_ring=2.2)

# 관중석 (좌/우, 5단)
AISLES = (26, 32, 38)
for z in range(21, 45):
    aisle = z in AISLES
    for k in range(5):
        for side in (0, 1):
            if side == 0: xa, xb, fac = 13 - 2 * k, 12 - 2 * k, 'west'
            else: xa, xb, fac = 33 + 2 * k, 34 + 2 * k, 'east'
            if k > 0:
                F(xa, 1, z, xa, k, z, 'white_concrete' if z % 2 else 'smooth_quartz')
                F(xb, 1, z, xb, k, z, 'white_concrete')
            seat = 'quartz_stairs' if aisle else 'red_nether_brick_stairs'
            S(xb, 1 + k, z, seat, facing=fac, half='bottom', shape='straight', waterlogged=False)
    # 관중석 앞 난간 끝 (z 양 끝)
for z in (20, 45):
    for k in range(5):
        for xb in (12 - 2 * k, 13 - 2 * k, 33 + 2 * k, 34 + 2 * k):
            F(xb, 1, z, xb, k + 1, z, 'white_concrete')
# 관중석 뒤쪽 현수막, 벽 조명
for z in (22, 28, 34, 40):
    banner(X0 + 1, 12, z, 'east'); banner(X1 - 1, 12, z, 'west')

# 샹들리에 (스타디움 조명)
for cz in (25, 31, 37):
    for cx in (17, CX, 29):
        top = roof_h(cx) - 1
        F(cx, 19, cz, cx, top, cz, 'chain', axis='y', waterlogged=False)
        F(cx - 1, 18, cz - 1, cx + 1, 18, cz + 1, 'smooth_quartz')
        S(cx, 18, cz, 'sea_lantern')
        for dx, dz in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            S(cx + dx, 17, cz + dz, 'lantern', hanging=True, waterlogged=False)
# 내부 박공(ZW 경기장 측) 장식
for x in (9, 15, 31, 37):
    banner(x, 18, ZW + 1, 'south')
for x in range(X0 + 1, X1):
    if x % 4 == 1 and roof_h(x) > 16: S(x, 15, ZW, 'sea_lantern')

# ── 측면 조경 ──
for z in range(Z0, D):
    for x in (0, 1, 45, 46):
        if x in (1, 45): S(x, 1, z, 'flowering_azalea_leaves' if z % 4 == 0 else 'azalea_leaves', **LEAF)
    for x in (2, 44):
        if rng.random() < 0.6: SA(x, 1, z, rng.choice(FLOWERS))
for (tx, tz) in ((1, 20), (45, 20), (1, 36), (45, 36)):
    S(tx, 1, tz, 'oak_log', axis='y'); S(tx, 2, tz, 'oak_log', axis='y')
    for dy in (3, 4):
        for dx, dz in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            SA(tx + dx, dy, tz + dz, 'flowering_azalea_leaves', **LEAF)
# 앞마당 꽃
for x in range(0, W):
    for z in range(0, 10):
        if G(x, 0, z) == 'grass_block' and is_air(x, 1, z) and rng.random() < 0.07:
            S(x, 1, z, rng.choice(FLOWERS + ['short_grass', 'short_grass']))

# ── 투명 조명 블록 (몹 스폰 방지) ──
SOFT = ('air', 'light')
for x in range(1, W - 1, 4):
    for z in range(1, D - 1, 4):
        for y in range(1, 26):
            if is_air(x, y, z) and G(x, y - 1, z) not in SOFT and is_air(x, y + 1, z):
                ty = y + 1 if is_air(x, y + 2, z) else y
                if (x, ty, z) not in grid: S(x, ty, z, 'light', level=13, waterlogged=False)
                pass

# ── 판유리/철창 연결 계산 ──
NONFULL = ('slab', 'stairs', 'carpet', 'lantern', 'chain', 'potted', 'flower_pot', 'door', 'sign', 'banner',
           'trapdoor', 'button', 'campfire', 'bell', 'light', 'air', 'wall', 'leaves', 'rod', 'plate', 'cluster')
def full(name):
    return not any(s in name for s in NONFULL) and name not in FLOWERS + ['short_grass', 'flowering_azalea']
CONN = ('pane', 'iron_bars')
for (x, y, z), (name, props) in list(grid.items()):
    if any(c in name for c in CONN):
        p = dict(props)
        for d, (dx, dz) in {'north': (0, -1), 'south': (0, 1), 'west': (-1, 0), 'east': (1, 0)}.items():
            n = G(x + dx, y, z + dz)
            p[d] = 'true' if (any(c in n for c in CONN) or full(n)) else 'false'
        p['waterlogged'] = 'false'
        grid[(x, y, z)] = (name, p)

# ═════════════════════════ 타입 테마 ═════════════════════════
# accent: 지붕·띠·글자 / wall: 외벽·내벽 / seat: 관중석 / sofa: 소파 나무 / field: 배틀 필드 블록
# deco: 무대·게이트 옆 장식 (아래 블록, 위 블록, 위 블록 속성)
THEMES = {
 'fire':     dict(ko='불꽃',   en='FIRE',     accent='orange_concrete',     wall='white_concrete',      banner='orange',
                  seat='red_nether_brick_stairs', sofa='acacia', carpet='orange', glass='orange_stained_glass',
                  field=['netherrack', 'red_terracotta', 'orange_terracotta', 'blackstone'], line='white_concrete',
                  lantern='lantern', fire='campfire', deco=('magma_block', 'campfire', dict(facing='north', lit=True, signal_fire=False, waterlogged=False))),
 'grass':    dict(ko='풀',     en='GRASS',    accent='green_concrete',      wall='white_concrete',      banner='green',
                  seat='mossy_stone_brick_stairs', sofa='mangrove', carpet='green', glass='green_stained_glass',
                  field=['grass_block', 'grass_block', 'moss_block'], line='white_concrete',
                  lantern='lantern', fire='campfire', deco=('moss_block', 'flowering_azalea', {})),
 'electric': dict(ko='전기',   en='ELECTRIC', accent='yellow_concrete',     wall='white_concrete',      banner='yellow',
                  seat='smooth_sandstone_stairs', sofa='bamboo', carpet='yellow', glass='yellow_stained_glass',
                  field=['yellow_terracotta', 'smooth_stone', 'waxed_cut_copper'], line='white_concrete',
                  lantern='lantern', fire='campfire', deco=('waxed_copper_block', 'lightning_rod', dict(facing='up', powered=False, waterlogged=False))),
 'ice':      dict(ko='얼음',   en='ICE',      accent='light_blue_concrete', wall='white_concrete',      banner='light_blue',
                  seat='prismarine_brick_stairs', sofa='birch', carpet='light_blue', glass='light_blue_stained_glass',
                  field=['packed_ice', 'snow_block', 'blue_ice'], line='blue_concrete',
                  lantern='soul_lantern', fire='soul_campfire', deco=('packed_ice', 'blue_ice', {})),
 'fighting': dict(ko='격투',   en='FIGHTING', accent='brown_concrete',      wall='white_concrete',      banner='brown',
                  seat='spruce_stairs', sofa='spruce', carpet='brown', glass='glass',
                  field=['oak_planks', 'oak_planks', 'birch_planks'], line='red_concrete',
                  lantern='lantern', fire='campfire', deco=('stripped_oak_log', 'target', dict(power=0))),
 'poison':   dict(ko='독',     en='POISON',   accent='purple_concrete',     wall='white_concrete',      banner='purple',
                  seat='purpur_stairs', sofa='crimson', carpet='purple', glass='purple_stained_glass',
                  field=['mycelium', 'purple_terracotta', 'lime_terracotta'], line='lime_concrete',
                  lantern='lantern', fire='soul_campfire', deco=('mycelium', 'red_mushroom', {})),
 'psychic':  dict(ko='에스퍼', en='PSYCHIC',  accent='magenta_concrete',    wall='white_concrete',      banner='magenta',
                  seat='cherry_stairs', sofa='cherry', carpet='magenta', glass='magenta_stained_glass',
                  field=['pink_terracotta', 'purpur_block', 'magenta_terracotta'], line='white_concrete',
                  lantern='lantern', fire='soul_campfire', deco=('amethyst_block', 'amethyst_cluster', dict(facing='up', waterlogged=False))),
 'bug':      dict(ko='벌레',   en='BUG',      accent='lime_concrete',       wall='white_concrete',      banner='lime',
                  seat='jungle_stairs', sofa='jungle', carpet='lime', glass='lime_stained_glass',
                  field=['moss_block', 'grass_block', 'rooted_dirt'], line='white_concrete',
                  lantern='lantern', fire='campfire', deco=('moss_block', 'bee_nest', dict(facing='north', honey_level=0))),
 'rock':     dict(ko='바위',   en='ROCK',     accent='brown_terracotta',    wall='smooth_sandstone',    banner='brown',
                  seat='granite_stairs', sofa='spruce', carpet='brown', glass='brown_stained_glass',
                  field=['stone', 'cobblestone', 'andesite', 'tuff'], line='white_concrete',
                  lantern='lantern', fire='campfire', deco=('tuff', 'dripstone_block', {})),
 'ghost':    dict(ko='고스트', en='GHOST',    accent='purple_concrete',     wall='light_gray_concrete', banner='purple',
                  seat='deepslate_tile_stairs', sofa='warped', carpet='purple', glass='purple_stained_glass',
                  field=['soul_soil', 'gray_terracotta', 'tuff'], line='white_concrete',
                  lantern='soul_lantern', fire='soul_campfire', deco=('crying_obsidian', 'soul_lantern', dict(hanging=False, waterlogged=False))),
 'dragon':   dict(ko='드래곤', en='DRAGON',   accent='blue_concrete',       wall='white_concrete',      banner='blue',
                  seat='dark_prismarine_stairs', sofa='warped', carpet='blue', glass='blue_stained_glass',
                  field=['end_stone', 'end_stone_bricks', 'purpur_block'], line='white_concrete',
                  lantern='soul_lantern', fire='soul_campfire', deco=('obsidian', 'dragon_head', dict(rotation=8, powered=False))),
 'dark':     dict(ko='악',     en='DARK',     accent='black_concrete',      wall='gray_concrete',       banner='black',
                  seat='polished_blackstone_brick_stairs', sofa='dark_oak', carpet='black', glass='gray_stained_glass',
                  field=['blackstone', 'polished_blackstone', 'black_terracotta'], line='white_concrete',
                  lantern='soul_lantern', fire='soul_campfire', deco=('obsidian', 'wither_skeleton_skull', dict(rotation=8, powered=False))),
 'steel':    dict(ko='강철',   en='STEEL',    accent='light_gray_concrete', wall='white_concrete',      banner='light_gray',
                  seat='polished_andesite_stairs', sofa='birch', carpet='light_gray', glass='light_gray_stained_glass',
                  field=['smooth_stone', 'iron_block', 'polished_andesite'], line='white_concrete',
                  lantern='lantern', fire='campfire', deco=('iron_block', 'anvil', dict(facing='north'))),
 'fairy':    dict(ko='페어리', en='FAIRY',    accent='pink_concrete',       wall='white_concrete',      banner='pink',
                  seat='cherry_stairs', sofa='cherry', carpet='pink', glass='pink_stained_glass',
                  field=['pink_terracotta', 'white_terracotta', 'pink_concrete'], line='white_concrete',
                  lantern='lantern', fire='campfire', deco=('pink_terracotta', 'potted_pink_tulip', {})),
}

def themed(t):
    """원본 그리드에 테마를 적용한 (grid, bent) 사본."""
    r = random.Random(sum(map(ord, t['en'])))
    sub = {'red_concrete': t['accent'], 'white_concrete': t['wall'],
           'red_nether_brick_stairs': t['seat'], 'crimson_stairs': t['sofa'] + '_stairs',
           'crimson_trapdoor': t['sofa'] + '_trapdoor', 'red_carpet': t['carpet'] + '_carpet',
           'light_blue_stained_glass': t['glass'], 'lantern': t['lantern'], 'campfire': t['fire'],
           'red_wall_banner': t['banner'] + '_wall_banner',
           'BALL_RED': 'red_concrete', 'BALL_WHITE': 'white_concrete', 'LINE': t['line']}
    g2 = {}
    for pos, (n, p) in grid.items():
        if n == 'FIELD':
            g2[pos] = (r.choice(t['field']), {})
        elif n == 'DECO_BASE':
            g2[pos] = (t['deco'][0], {'axis': 'y'} if 'log' in t['deco'][0] else {})
        elif n == 'DECO_TOP':
            g2[pos] = (t['deco'][1], {k: str(v).lower() if isinstance(v, bool) else str(v) for k, v in t['deco'][2].items()})
        else:
            g2[pos] = (sub.get(n, n), p)
    b2 = {}
    for pos, e in bent.items():
        e = dict(e)
        for side in ('front_text', 'back_text'):
            if side in e:
                txt = dict(e[side])
                txt['messages'] = TList(8, [m.replace('{TYPE}', t['ko']).replace('{TYPE_EN}', t['en']) for m in txt['messages']])
                e[side] = txt
        b2[pos] = e
    return g2, b2

# ═════════════════════════ SAVE ═════════════════════════
def build_nbt(grid, bent):
    palette, pidx, blocks = [], {}, []
    for y in range(H):
        for z in range(D):
            for x in range(W):
                name, props = grid.get((x, y, z), ('air', {}))
                key = (name, tuple(sorted(props.items())))
                if key not in pidx:
                    pidx[key] = len(palette)
                    e = {'Name': 'minecraft:' + name}
                    if props: e['Properties'] = dict(sorted(props.items()))
                    palette.append(e)
                b = {'pos': TList(3, [Int(x), Int(y), Int(z)]), 'state': Int(pidx[key])}
                if (x, y, z) in bent: b['nbt'] = bent[(x, y, z)]
                blocks.append(b)
    return {'DataVersion': Int(3955),
            'size': TList(3, [Int(W), Int(H), Int(D)]),
            'palette': TList(10, palette),
            'blocks': TList(10, blocks),
            'entities': TList(10, ents)}

if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    outdir = os.path.join(here, 'type_gyms'); os.makedirs(outdir, exist_ok=True)
    dump = {}
    with zipfile.ZipFile(os.path.join(outdir, 'type_gyms_datapack.zip'), 'w', zipfile.ZIP_DEFLATED) as zf:
        zf.writestr('pack.mcmeta', json.dumps({'pack': {'pack_format': 48,
                    'description': 'Pokemon type gyms (gym:<type>)'}}, ensure_ascii=False, indent=2))
        for key, t in THEMES.items():
            g2, b2 = themed(t)
            type_features.apply(key, g2, b2, globals())
            data = gzip.compress(nbt_bytes(build_nbt(g2, b2)))
            with open(os.path.join(outdir, f'gym_{key}.nbt'), 'wb') as f: f.write(data)
            zf.writestr(f'data/gym/structure/{key}.nbt', data)
            dump[key] = [[x, y, z, n] for (x, y, z), (n, p) in g2.items()]
            print(f'gym_{key}.nbt  {t["ko"]:<4} {len(data)} bytes')
    if os.environ.get('GYM_GRID'):
        with open(os.environ['GYM_GRID'], 'w') as f: json.dump(dump, f)
