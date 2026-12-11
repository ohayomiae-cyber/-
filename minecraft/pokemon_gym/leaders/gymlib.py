"""관장별 체육관 빌더 공용 라이브러리 (Minecraft Java 1.21.1, DataVersion 3955)."""
import gzip, struct, math, random, json

# ───────────────────────── NBT ─────────────────────────
class Byte(int): pass
class Int(int): pass
class Float(float): pass
class Double(float): pass
class TList(list):
    def __init__(s, tid, items=()):
        super().__init__(items); s.tid = tid

def _tid(v):
    if isinstance(v, (Byte, bool)): return 1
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

def _pl(v, o):
    t = _tid(v)
    if t == 1: o.append(struct.pack('>b', int(v)))
    elif t == 3: o.append(struct.pack('>i', v))
    elif t == 5: o.append(struct.pack('>f', v))
    elif t == 6: o.append(struct.pack('>d', v))
    elif t == 8: o.append(_s(v))
    elif t == 9:
        o.append(struct.pack('>bi', v.tid if len(v) else 0, len(v)))
        for e in v: _pl(e, o)
    else:
        for k, e in v.items():
            o.append(struct.pack('>b', _tid(e))); o.append(_s(k)); _pl(e, o)
        o.append(b'\x00')

def nbt_bytes(root):
    o = [b'\x0a', _s('')]; _pl(root, o); return b''.join(o)

# ───────────────────────── 3x5 글꼴 ─────────────────────────
FONT = {
 'A': ["###", "#.#", "###", "#.#", "#.#"], 'B': ["##.", "#.#", "##.", "#.#", "##."], 'C': ["###", "#..", "#..", "#..", "###"],
 'D': ["##.", "#.#", "#.#", "#.#", "##."], 'E': ["###", "#..", "##.", "#..", "###"], 'F': ["###", "#..", "##.", "#..", "#.."],
 'G': ["###", "#..", "#.#", "#.#", "###"], 'H': ["#.#", "#.#", "###", "#.#", "#.#"], 'I': ["###", ".#.", ".#.", ".#.", "###"],
 'J': ["..#", "..#", "..#", "#.#", "###"], 'K': ["#.#", "#.#", "##.", "#.#", "#.#"], 'L': ["#..", "#..", "#..", "#..", "###"],
 'M': ["#...#", "##.##", "#.#.#", "#...#", "#...#"], 'N': ["#..#", "##.#", "#.##", "#..#", "#..#"],
 'O': ["###", "#.#", "#.#", "#.#", "###"], 'P': ["###", "#.#", "###", "#..", "#.."], 'Q': ["###", "#.#", "#.#", "###", "..#"],
 'R': ["###", "#.#", "##.", "#.#", "#.#"], 'S': ["###", "#..", "###", "..#", "###"], 'T': ["###", ".#.", ".#.", ".#.", ".#."],
 'U': ["#.#", "#.#", "#.#", "#.#", "###"], 'V': ["#.#", "#.#", "#.#", "#.#", ".#."], 'W': ["#...#", "#...#", "#.#.#", "##.##", "#...#"],
 'X': ["#.#", "#.#", ".#.", "#.#", "#.#"], 'Y': ["#.#", "#.#", ".#.", ".#.", ".#."], 'Z': ["###", "..#", ".#.", "#..", "###"],
 '0': ["###", "#.#", "#.#", "#.#", "###"], '1': [".#.", "##.", ".#.", ".#.", "###"], '2': ["###", "..#", "###", "#..", "###"],
 '3': ["###", "..#", "###", "..#", "###"], '4': ["#.#", "#.#", "###", "..#", "..#"], '5': ["###", "#..", "###", "..#", "###"],
 '6': ["###", "#..", "###", "#.#", "###"], '7': ["###", "..#", "..#", "..#", "..#"], '8': ["###", "#.#", "###", "#.#", "###"],
 '9': ["###", "#.#", "###", "..#", "###"], ' ': ["..", "..", "..", "..", ".."], '!': ["#", "#", "#", ".", "#"],
}

FLOWERS = ['poppy', 'dandelion', 'cornflower', 'allium', 'oxeye_daisy', 'azure_bluet', 'red_tulip', 'white_tulip', 'pink_tulip', 'orange_tulip']
LEAF = dict(persistent=True, distance=1, waterlogged=False)
DIRS = {'north': (0, -1), 'south': (0, 1), 'west': (-1, 0), 'east': (1, 0)}
OPP = {'north': 'south', 'south': 'north', 'west': 'east', 'east': 'west'}


def _props(p):
    return {k: (str(v).lower() if isinstance(v, bool) else str(v)) for k, v in p.items()}


class Gym:
    def __init__(s, W, H, D, seed=1, big=False):
        assert big or (W <= 48 and H <= 48 and D <= 48)
        s.W, s.H, s.D = W, H, D
        s.g, s.b, s.ents = {}, {}, []
        s.r = random.Random(seed)

    # ── 기본 배치 ──
    def inb(s, x, y, z):
        return 0 <= x < s.W and 0 <= y < s.H and 0 <= z < s.D

    def S(s, x, y, z, n, **p):
        if s.inb(x, y, z):
            s.g[(x, y, z)] = (n, _props(p)); s.b.pop((x, y, z), None)

    def F(s, x1, y1, z1, x2, y2, z2, n, **p):
        for x in range(min(x1, x2), max(x1, x2) + 1):
            for y in range(min(y1, y2), max(y1, y2) + 1):
                for z in range(min(z1, z2), max(z1, z2) + 1):
                    s.S(x, y, z, n, **p)

    def FR(s, x1, y1, z1, x2, y2, z2, choices, **p):
        for x in range(min(x1, x2), max(x1, x2) + 1):
            for y in range(min(y1, y2), max(y1, y2) + 1):
                for z in range(min(z1, z2), max(z1, z2) + 1):
                    s.S(x, y, z, s.r.choice(choices), **p)

    def G(s, x, y, z):
        return s.g.get((x, y, z), ('air', {}))[0]

    def air(s, x, y, z):
        return s.G(x, y, z) in ('air', 'light')

    def SA(s, x, y, z, n, **p):
        if s.air(x, y, z): s.S(x, y, z, n, **p)

    def clear(s, x1, y1, z1, x2=None, y2=None, z2=None):
        if x2 is None: x2, y2, z2 = x1, y1, z1
        s.F(x1, y1, z1, x2, y2, z2, 'air')

    def walls(s, x1, z1, x2, z2, y1, y2, n, **p):
        for x in range(x1, x2 + 1):
            for z in range(z1, z2 + 1):
                if x in (x1, x2) or z in (z1, z2):
                    for y in range(y1, y2 + 1): s.S(x, y, z, n, **p)

    def pick(s, n, x, y, z):
        if callable(n): return n(x, y, z)
        if isinstance(n, list): n = s.r.choice(n)
        return (n, {}) if isinstance(n, str) else n

    def ell(s, cx, cy, cz, rx, ry, rz, n, mode='set', noise=0.0, ymin=None, shell=None):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
                if ymin is not None and y < ymin: continue
                for z in range(int(cz - rz) - 1, int(cz + rz) + 2):
                    d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2
                    lim = 1 + (s.r.uniform(-noise, noise) if noise else 0)
                    if d > lim: continue
                    if shell is not None and d < shell: continue
                    if mode == 'carve': s.S(x, y, z, 'air'); continue
                    if mode == 'air_only' and not s.air(x, y, z): continue
                    nm, p = s.pick(n, x, y, z); s.S(x, y, z, nm, **p)

    def cyl(s, cx, cz, r, y1, y2, n, hollow=False, thick=1.0):
        for x in range(int(cx - r) - 1, int(cx + r) + 2):
            for z in range(int(cz - r) - 1, int(cz + r) + 2):
                d = math.hypot(x - cx, z - cz)
                if d > r + 0.35: continue
                if hollow and d < r + 0.35 - thick: continue
                for y in range(y1, y2 + 1):
                    nm, p = s.pick(n, x, y, z); s.S(x, y, z, nm, **p)

    def disc(s, cx, y, cz, r, n):
        s.cyl(cx, cz, r, y, y, n)

    def cone(s, cx, cz, y1, r1, y2, r2, n, hollow=False):
        for y in range(y1, y2 + 1):
            t = (y - y1) / max(1, y2 - y1)
            s.cyl(cx, cz, r1 + (r2 - r1) * t, y, y, n, hollow=hollow, thick=1.4)

    # ── 부품 ──
    def stair(s, x, y, z, mat, facing, half='bottom'):
        s.S(x, y, z, f'{mat}_stairs', facing=facing, half=half, shape='straight', waterlogged=False)

    def slab(s, x, y, z, mat, t='bottom'):
        s.S(x, y, z, f'{mat}_slab', type=t, waterlogged=False)

    def door(s, x, y, z, n, facing, hinge='left'):
        s.S(x, y, z, n, facing=facing, half='lower', hinge=hinge, open=False, powered=False)
        s.S(x, y + 1, z, n, facing=facing, half='upper', hinge=hinge, open=False, powered=False)

    def ddoor(s, x, y, z, n, facing):
        """x(또는 z)와 그 다음 칸에 양문. facing 이 north/south 면 x, x+1."""
        if facing in ('north', 'south'):
            a, b = (x, y, z), (x + 1, y, z)
        else:
            a, b = (x, y, z), (x, y, z + 1)
        left_first = facing in ('north', 'east')
        s.door(*a, n, facing, 'right' if left_first else 'left')
        s.door(*b, n, facing, 'left' if left_first else 'right')

    def lantern(s, x, y, z, hang=False, soul=False):
        s.S(x, y, z, 'soul_lantern' if soul else 'lantern', hanging=hang, waterlogged=False)

    def wtorch(s, x, y, z, facing, soul=False):
        s.S(x, y, z, 'soul_wall_torch' if soul else 'wall_torch', facing=facing)

    def pot(s, x, y, z, plant='flowering_azalea_bush'):
        s.S(x, y, z, f'potted_{plant}')

    def campfire(s, x, y, z, soul=False, signal=False):
        s.S(x, y, z, 'soul_campfire' if soul else 'campfire', facing='north', lit=True, signal_fire=signal, waterlogged=False)

    def candle(s, x, y, z, color='', n=3):
        s.S(x, y, z, f'{color}_candle' if color else 'candle', candles=n, lit=True, waterlogged=False)

    def bed(s, x, y, z, color, facing):
        dx, dz = DIRS[facing]
        s.S(x, y, z, f'{color}_bed', facing=facing, part='foot', occupied=False)
        s.S(x + dx, y, z + dz, f'{color}_bed', facing=facing, part='head', occupied=False)

    def chain(s, x, y1, z, y2, axis='y'):
        s.F(x, y1, z, x, y2, z, 'chain', axis=axis, waterlogged=False)

    def chandelier(s, cx, ytop, cz, drop=3, soul=False, size=1, core='sea_lantern', ring='polished_blackstone'):
        s.chain(cx, ytop - drop + 1, cz, ytop)
        y = ytop - drop
        for dx in range(-size, size + 1):
            for dz in range(-size, size + 1):
                s.S(cx + dx, y, cz + dz, ring if (dx or dz) else core)
        for dx, dz in ((-size, 0), (size, 0), (0, -size), (0, size)):
            s.lantern(cx + dx, y - 1, cz + dz, hang=True, soul=soul)

    def table(s, x, y, z, mat='dark_oak'):
        s.slab(x, y, z, mat, 'top')

    def bookshelf_wall(s, x1, y1, z1, x2, y2, z2):
        for x in range(min(x1, x2), max(x1, x2) + 1):
            for y in range(y1, y2 + 1):
                for z in range(min(z1, z2), max(z1, z2) + 1):
                    s.S(x, y, z, 'bookshelf')

    def flowers(s, x1, z1, x2, z2, y, dens, choices=FLOWERS, onto=('grass_block',)):
        for x in range(x1, x2 + 1):
            for z in range(z1, z2 + 1):
                if s.G(x, y - 1, z) in onto and s.air(x, y, z) and s.r.random() < dens:
                    s.S(x, y, z, s.r.choice(choices))

    def tallgrass(s, x, y, z, n='tall_grass'):
        s.S(x, y, z, n, half='lower'); s.S(x, y + 1, z, n, half='upper')

    # ── 지붕 ──
    def hip_roof(s, x1, z1, x2, z2, y, mat, fill, upturn=True):
        """우진각 지붕. mat 은 계단 재질 접두어(예: 'deepslate_tile'), fill 은 꼭대기/모서리 블록."""
        i = 0
        while True:
            xa, xb, za, zb, yy = x1 + i, x2 - i, z1 + i, z2 - i, y + i
            if xa > xb or za > zb: break
            if xa == xb or za == zb or xb - xa == 1 or zb - za == 1:
                s.F(xa, yy, za, xb, yy, zb, fill); s.F(xa, yy + 1, za, xb, yy + 1, zb, f'{mat}_slab', type='bottom', waterlogged=False)
                break
            for x in range(xa + 1, xb):
                s.stair(x, yy, za, mat, 'south'); s.stair(x, yy, zb, mat, 'north')
            for z in range(za + 1, zb):
                s.stair(xa, yy, z, mat, 'east'); s.stair(xb, yy, z, mat, 'west')
            for cx, cz in ((xa, za), (xa, zb), (xb, za), (xb, zb)):
                s.S(cx, yy, cz, fill)
                if upturn and i == 0: s.slab(cx, yy + 1, cz, mat, 'bottom')
            i += 1
        return y + i

    def gable_roof(s, x1, z1, x2, z2, y, mat, fill, axis='z', end=None, slope=1):
        """맞배 지붕. axis='z' 면 용마루가 z 방향. end 가 있으면 박공벽을 채움."""
        lo, hi = (x1, x2) if axis == 'z' else (z1, z2)
        a1, a2 = (z1, z2) if axis == 'z' else (x1, x2)
        i = 0
        while lo + i <= hi - i:
            pa, pb = lo + i, hi - i
            yy = y + i // slope
            for a in range(a1, a2 + 1):
                if pa == pb:
                    P = (pa, yy, a) if axis == 'z' else (a, yy, pa)
                    s.S(*P, fill); continue
                if axis == 'z':
                    s.stair(pa, yy, a, mat, 'east'); s.stair(pb, yy, a, mat, 'west')
                    if slope > 1 and i % slope: s.S(pa, yy, a, f'{mat}_slab', type='top', waterlogged=False); s.S(pb, yy, a, f'{mat}_slab', type='top', waterlogged=False)
                else:
                    s.stair(a, yy, pa, mat, 'south'); s.stair(a, yy, pb, mat, 'north')
                    if slope > 1 and i % slope: s.S(a, yy, pa, f'{mat}_slab', type='top', waterlogged=False); s.S(a, yy, pb, f'{mat}_slab', type='top', waterlogged=False)
            if end:
                for p in range(pa + 1, pb):
                    for e in (a1, a2):
                        P = (p, yy, e) if axis == 'z' else (e, yy, p)
                        s.S(*P, end)
            i += 1
        if lo + i - 1 < hi - i + 1:
            for a in range(a1, a2 + 1):
                for p in (lo + i - 1, hi - i + 1):
                    pass
        return y + (i - 1) // slope

    def barrel(s, x1, x2, z1, z2, ybase, rise, fn, ends=None):
        """x 방향으로 휘는 아치형 지붕(용마루는 z 방향). fn(x,y,z)->(name,props)."""
        cx, half = (x1 + x2) / 2, (x2 - x1) / 2 + 0.5
        h = lambda x: ybase + int(round(rise * math.sqrt(max(0.0, 1 - ((x - cx) / half) ** 2))))
        for x in range(x1, x2 + 1):
            top = h(x)
            nb = min(h(x - 1) if x > x1 else ybase, h(x + 1) if x < x2 else ybase)
            for y in range(min(top, nb + 1), top + 1):
                for z in range(z1, z2 + 1):
                    nm, p = fn(x, y, z); s.S(x, y, z, nm, **p)
            if ends:
                for y in range(ybase, top):
                    for z in (z1, z2):
                        nm, p = ends(x, y, z); s.S(x, y, z, nm, **p)
        return h

    # ── 지형 ──
    def top_y(s, x, z, ymax=None):
        for y in range((ymax or s.H - 1), -1, -1):
            if not s.air(x, y, z): return y
        return -1

    def ceil_y(s, x, y0, z):
        for y in range(y0, s.H):
            if not s.air(x, y, z): return y
        return None

    def surface(s, x1, z1, x2, z2, fn, only=None):
        """각 기둥의 맨 윗 블록을 fn(x,y,z,name) 결과로 바꿈 (None 이면 그대로)."""
        for x in range(x1, x2 + 1):
            for z in range(z1, z2 + 1):
                y = s.top_y(x, z)
                if y < 0: continue
                n = s.G(x, y, z)
                if only and n not in only: continue
                res = fn(x, y, z, n)
                if res: s.S(x, y, z, res[0], **res[1])

    def hangers(s, n, x1, x2, z1, z2, y0, fn, minh=6):
        """천장(y0 이상 첫 블록) 아래에 fn(x, y_below, z) 실행."""
        done = 0
        for _ in range(n * 6):
            x, z = s.r.randint(x1, x2), s.r.randint(z1, z2)
            if not s.air(x, y0, z): continue
            cy = s.ceil_y(x, y0, z)
            if cy is None or cy - y0 < minh - 3: continue
            fn(x, cy - 1, z); done += 1
            if done >= n: break

    def dripstone(s, x, y, z, n, up=True):
        names = {1: ['tip'], 2: ['frustum', 'tip'], 3: ['base', 'frustum', 'tip'], 4: ['base', 'middle', 'frustum', 'tip']}[n]
        for i, th in enumerate(names):
            yy = y + i if up else y - i
            if not s.air(x, yy, z): break
            s.S(x, yy, z, 'pointed_dripstone', thickness=th, vertical_direction='up' if up else 'down', waterlogged=False)

    # ── 나무 ──
    def tree(s, x, y, z, h=5, log='oak_log', leaves='oak_leaves', r=2.3, leaves2=None):
        s.F(x, y, z, x, y + h - 1, z, log, axis='y')
        ls = [leaves] + ([leaves2] if leaves2 else [])
        s.ell(x, y + h - 1, z, r, r * 0.75, r, lambda a, b, c: (s.r.choice(ls), LEAF), mode='air_only', noise=0.25)
        s.S(x, y + h, z, leaves, **LEAF)

    def spruce(s, x, y, z, h=7, snow=False):
        s.F(x, y, z, x, y + h - 1, z, 'spruce_log', axis='y')
        for i, yy in enumerate(range(y + 2, y + h + 1)):
            rad = max(0.6, (y + h - yy) * 0.45 + (0.6 if i % 2 == 0 else 0))
            for dx in range(-3, 4):
                for dz in range(-3, 4):
                    if math.hypot(dx, dz) <= rad and (dx or dz or yy >= y + h):
                        s.SA(x + dx, yy, z + dz, 'spruce_leaves', **LEAF)
                        if snow and s.air(x + dx, yy + 1, z + dz) and s.r.random() < 0.5:
                            s.S(x + dx, yy + 1, z + dz, 'snow', layers=1)
        s.SA(x, y + h + 1, z, 'spruce_leaves', **LEAF)

    def palm(s, x, y, z, h=7, lean=(1, 0)):
        cx, cz = x, z
        for i in range(h):
            if i in (h // 2, h - 2): cx += lean[0]; cz += lean[1]
            s.S(cx, y + i, cz, 'jungle_log', axis='y')
        top = y + h
        s.S(cx, top, cz, 'jungle_leaves', **LEAF)
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            for k in range(1, 4):
                yy = top if k < 3 else top - 1
                s.SA(cx + dx * k, yy, cz + dz * k, 'jungle_leaves', **LEAF)
        s.SA(cx + 1, top - 1, cz, 'cocoa', facing='west', age=2)

    def cherry(s, x, y, z, h=4):
        s.tree(x, y, z, h, 'cherry_log', 'cherry_leaves', 2.8, 'flowering_azalea_leaves')

    def dead_tree(s, x, y, z, h=6, log='dark_oak_log'):
        s.F(x, y, z, x, y + h - 1, z, log, axis='y')
        for d, (dx, dz) in DIRS.items():
            if s.r.random() < 0.7:
                yb = y + s.r.randint(h - 3, h - 1)
                ax = 'x' if dx else 'z'
                s.SA(x + dx, yb, z + dz, log, axis=ax); s.SA(x + 2 * dx, yb + 1, z + 2 * dz, log, axis=ax)

    def bamboo(s, x, y, z, h=8):
        for i in range(h):
            s.S(x, y + i, z, 'bamboo', age=1, leaves='large' if i >= h - 2 else ('small' if i >= h - 4 else 'none'), stage=0)

    def boulder(s, x, y, z, r=1.8, mats=('stone', 'cobblestone', 'andesite', 'mossy_cobblestone', 'tuff')):
        s.ell(x, y, z, r, r * 0.8, r, list(mats), noise=0.3, ymin=y - 1)

    # ── 표시물 ──
    def text(s, string, x0, ytop, z0, n, face='north', depth_axis=None, **p):
        """face: 글자를 바라보는 쪽. north = 북쪽(-Z)에서 읽음."""
        step = {'north': (-1, 0), 'south': (1, 0), 'west': (0, 1), 'east': (0, -1)}[face]
        cx, cz = x0, z0
        for ch in string.upper():
            g = FONT.get(ch, FONT[' '])
            for r_, row in enumerate(g):
                for c, v in enumerate(row):
                    if v == '#': s.S(cx + step[0] * c, ytop - r_, cz + step[1] * c, n, **p)
            w = len(g[0]) + 1
            cx += step[0] * w; cz += step[1] * w

    def text_width(s, string):
        return sum(len(FONT.get(c, FONT[' '])[0]) + 1 for c in string.upper()) - 1

    def sign(s, x, y, z, facing, lines, wood='dark_oak', glow=False, color='black', standing=False):
        if standing:
            rot = {'south': 0, 'west': 4, 'north': 8, 'east': 12}[facing]
            s.S(x, y, z, f'{wood}_sign', rotation=rot, waterlogged=False)
        else:
            s.S(x, y, z, f'{wood}_wall_sign', facing=facing, waterlogged=False)
        s.b[(x, y, z)] = s._sign_nbt('minecraft:sign', lines, glow, color, standing)

    def hsign(s, x, y, z, facing, lines, wood='dark_oak'):
        rot = {'south': 0, 'west': 4, 'north': 8, 'east': 12}[facing]
        s.S(x, y, z, f'{wood}_hanging_sign', rotation=rot, attached=False, waterlogged=False)
        s.b[(x, y, z)] = s._sign_nbt('minecraft:hanging_sign', lines, False, 'black', True)

    def _sign_nbt(s, eid, lines, glow, color, both):
        def comp(l):
            c = {'text': l.replace('§l', '')}
            if '§l' in l: c['bold'] = True
            return json.dumps(c, ensure_ascii=False)
        msgs = TList(8, [comp(l) for l in (list(lines) + [''] * 4)[:4]])
        t = {'messages': msgs, 'color': color, 'has_glowing_text': Byte(1 if glow else 0)}
        e = {'messages': TList(8, ['""'] * 4), 'color': 'black', 'has_glowing_text': Byte(0)}
        return {'id': eid, 'front_text': t, 'back_text': t if both else e, 'is_waxed': Byte(1)}

    def banner(s, x, y, z, facing, base, pats=(), wall=True):
        if wall: s.S(x, y, z, f'{base}_wall_banner', facing=facing)
        else: s.S(x, y, z, f'{base}_banner', rotation={'south': 0, 'west': 4, 'north': 8, 'east': 12}[facing])
        s.b[(x, y, z)] = {'id': 'minecraft:banner', 'patterns': TList(10, [
            {'pattern': 'minecraft:' + p, 'color': c} for p, c in pats])}

    def frame(s, x, y, z, facing, item, glow=False):
        code, yaw = {'north': (2, 180.0), 'south': (3, 0.0), 'west': (4, 90.0), 'east': (5, 270.0)}[facing]
        t = 0.03125
        px, py, pz = x + 0.5, y + 0.5, z + 0.5
        if facing == 'north': pz = z + 1 - t
        if facing == 'south': pz = z + t
        if facing == 'west': px = x + 1 - t
        if facing == 'east': px = x + t
        pos = TList(6, [Double(px), Double(py), Double(pz)])
        s.ents.append({'pos': pos, 'blockPos': TList(3, [Int(x), Int(y), Int(z)]), 'nbt': {
            'id': 'minecraft:glow_item_frame' if glow else 'minecraft:item_frame', 'Pos': TList(6, list(pos)),
            'Motion': TList(6, [Double(0)] * 3), 'Rotation': TList(5, [Float(yaw), Float(0)]),
            'Facing': Byte(code), 'TileX': Int(x), 'TileY': Int(y), 'TileZ': Int(z),
            'Item': {'id': 'minecraft:' + item, 'count': Int(1)}, 'ItemRotation': Byte(0),
            'ItemDropChance': Float(1.0), 'Fixed': Byte(1), 'Invisible': Byte(0)}})

    def entity(s, eid, x, y, z, **extra):
        pos = TList(6, [Double(x), Double(y), Double(z)])
        nbt = {'id': 'minecraft:' + eid, 'Pos': TList(6, list(pos)), 'Motion': TList(6, [Double(0)] * 3),
               'Rotation': TList(5, [Float(s.r.uniform(0, 360)), Float(0)])}
        nbt.update(extra)
        s.ents.append({'pos': pos, 'blockPos': TList(3, [Int(int(x)), Int(int(y)), Int(int(z))]), 'nbt': nbt})

    def pokeball(s, plane, cx, cy, c3, r_in, r_out=None, white='white_concrete', red='red_concrete', top_pos=True):
        """plane='xz'(바닥: cy=y, c3=z 중심) 또는 'xy'(벽면: c3=z 고정)."""
        r_out = r_out if r_out is not None else r_in + 1
        R = int(math.ceil(r_out))
        btn_in, btn_ring = max(0.5, r_in * 0.22), max(1.2, r_in * 0.42)
        for a in range(-R, R + 1):
            for b in range(-R, R + 1):
                d = math.hypot(a, b)
                if d > r_out: continue
                if d > r_in: blk = 'black_concrete'
                elif d <= btn_in: blk = white
                elif d <= btn_ring: blk = 'black_concrete'
                elif b == 0: blk = 'black_concrete'
                elif (b > 0) == top_pos: blk = red
                else: blk = white
                if plane == 'xz': s.S(cx + a, cy, c3 + b, blk)
                else: s.S(cx + a, cy + b, c3, blk)

    # ── 배틀 필드 / 관중석 ──
    def field(s, x1, z1, x2, z2, y, surface, line='white_concrete', ball=True, boxes=True, ball_r=2.6):
        cx, cz = (x1 + x2) // 2, (z1 + z2) // 2
        for x in range(x1, x2 + 1):
            for z in range(z1, z2 + 1):
                if x in (x1, x2) or z in (z1, z2) or z == cz: s.S(x, y, z, line)
                else:
                    nm, p = s.pick(surface, x, y, z); s.S(x, y, z, nm, **p)
        if ball:
            m = int(ball_r + 2)
            for a in range(-m, m + 1):
                for b in range(-m, m + 1):
                    if ball_r + 1 < math.hypot(a, b) <= ball_r + 1.9: s.S(cx + a, y, cz + b, line)
            s.pokeball('xz', cx, y, cz, ball_r, ball_r + 1)
        if boxes:
            for zz in (z1 + 2, z2 - 5):
                for x in range(cx - 3, cx + 4):
                    for z in range(zz, zz + 4):
                        if x in (cx - 3, cx + 3) or z in (zz, zz + 3): s.S(x, y, z, line)
        return cx, cz

    def stands(s, axis, a1, a2, base, out, tiers, seat, fill, y0=1, aisle_every=0, aisle_seat=None):
        """axis='z': 좌석 줄이 z 방향으로, 단은 x 방향(out=±1)으로 올라감."""
        facing = {('z', -1): 'west', ('z', 1): 'east', ('x', -1): 'north', ('x', 1): 'south'}[(axis, out)]
        for a in range(a1, a2 + 1):
            aisle = aisle_every and (a - a1) % aisle_every == aisle_every // 2
            for k in range(tiers):
                pa, pb = base + out * 2 * k, base + out * (2 * k + 1)
                for p in (pa, pb):
                    for y in range(y0, y0 + k):
                        if axis == 'z': s.S(p, y, a, fill)
                        else: s.S(a, y, p, fill)
                xs = (pb, y0 + k, a) if axis == 'z' else (a, y0 + k, pb)
                s.stair(*xs, aisle_seat if aisle and aisle_seat else seat, facing)

    def info_sign(s, x, y, z, facing, L, wood='dark_oak', glow=False, color='black'):
        s.sign(x, y, z, facing, [f"§l{L['no']}번째 체육관", f"관장 {L['name']}", f"{L['type']}타입 Lv.{L['lv']}", f"TM {L['tm']}"],
               wood, glow, color)

    # ── 후처리 ──
    PLANTS = set(FLOWERS) | {'short_grass', 'tall_grass', 'fern', 'large_fern', 'dead_bush', 'red_mushroom', 'brown_mushroom',
              'crimson_roots', 'pink_petals', 'flowering_azalea', 'azalea', 'cobweb', 'vine', 'cave_vines', 'cave_vines_plant',
              'hanging_roots', 'spore_blossom', 'blue_orchid', 'lily_of_the_valley', 'moss_carpet', 'cocoa', 'sculk_vein', 'lava',
              'water', 'end_rod', 'daylight_detector', 'anvil', 'grindstone', 'pointed_dripstone', 'chain', 'bamboo', 'lily_pad',
              'sugar_cane', 'snow', 'rail', 'torch', 'wall_torch', 'soul_torch', 'soul_wall_torch', 'sunflower', 'rose_bush',
              'peony', 'lilac', 'glow_lichen', 'seagrass', 'kelp', 'kelp_plant', 'small_dripleaf', 'big_dripleaf', 'ladder',
              'lever', 'tripwire_hook', 'scaffolding', 'brewing_stand', 'cauldron', 'water_cauldron', 'lava_cauldron',
              'powder_snow_cauldron', 'enchanting_table', 'lectern', 'decorated_pot', 'composter', 'hopper', 'conduit',
              'iron_bars'}
    NONFULL = ('slab', 'stairs', 'carpet', 'lantern', 'potted', 'flower_pot', 'door', 'sign', 'banner', 'trapdoor', 'button',
               'campfire', 'bell', '_wall', 'leaves', 'rod', 'plate', 'cluster', '_bud', 'fence', 'pane', 'skull', 'head', 'candle',
               '_bed', 'chest', 'stand', 'petals', 'coral', 'pickle', 'glass')

    def full(s, n):
        if n in ('air', 'light') or n in s.PLANTS: return False
        if n in ('sea_lantern', 'glass', 'tinted_glass') or n.endswith('stained_glass'): return True
        return not any(t in n for t in s.NONFULL)

    def connect_pass(s):
        for (x, y, z), (n, p) in list(s.g.items()):
            pane = 'pane' in n or n == 'iron_bars'
            fence = n.endswith('_fence')
            wall = n.endswith('_wall') and 'sign' not in n and 'banner' not in n and 'torch' not in n
            if not (pane or fence or wall): continue
            q = dict(p)
            for d, (dx, dz) in DIRS.items():
                m = s.G(x + dx, y, z + dz)
                if pane: ok = 'pane' in m or m == 'iron_bars' or s.full(m) or (m.endswith('_wall') and 'sign' not in m)
                elif fence: ok = (m.endswith('_fence') and (('nether' in m) == ('nether' in n))) or m.endswith('_fence_gate') or s.full(m)
                else: ok = (m.endswith('_wall') and 'sign' not in m and 'banner' not in m and 'torch' not in m) or s.full(m) \
                           or 'pane' in m or m == 'iron_bars' or m.endswith('_fence_gate')
                if wall: q[d] = 'low' if ok else 'none'
                else: q[d] = 'true' if ok else 'false'
            if wall: q['up'] = 'true'
            q['waterlogged'] = 'false'
            s.g[(x, y, z)] = (n, q)

    def light_pass(s, step=4, level=13):
        for x in range(1, s.W - 1, step):
            for z in range(1, s.D - 1, step):
                for y in range(1, s.H - 2):
                    below = s.G(x, y - 1, z)
                    if s.air(x, y, z) and below not in ('air', 'light', 'lava', 'water') and s.air(x, y + 1, z):
                        ty = y + 1 if s.air(x, y + 2, z) else y
                        if s.G(x, ty, z) == 'air': s.S(x, ty, z, 'light', level=level, waterlogged=False)

    def seal_fluids(s, mat=None):
        mat = mat or getattr(s, 'seal_mat', 'stone_bricks')
        for (x, y, z), (n, p) in list(s.g.items()):
            if n not in ('water', 'lava'): continue
            for dx, dy, dz in ((1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, 0, -1), (0, -1, 0)):
                q = (x + dx, y + dy, z + dz)
                if s.inb(*q) and (s.air(*q) or (s.G(*q) in s.PLANTS and s.G(*q) not in ('water', 'lava', 'lily_pad'))):
                    s.S(*q, mat)

    def repair_pass(s):
        """붙을 곳 없는 장식 보정: 표지판·깃발·걸이 간판·사슬·랜턴·반쪽 식물."""
        WOODS = ('dark_oak', 'oak', 'spruce', 'birch', 'jungle', 'acacia', 'mangrove', 'cherry', 'bamboo', 'crimson', 'warped', 'pale_oak')
        def wood_of(n):
            for w in WOODS:
                if n.startswith(w + '_'): return w
            return 'oak'
        def planks(w):
            return 'bamboo_planks' if w == 'bamboo' else f'{w}_planks'
        empty = lambda x, y, z: s.G(x, y, z) in ('air', 'light')
        ROT = {'south': 0, 'west': 4, 'north': 8, 'east': 12}
        def ground(x, y, z):
            # 아래로 6칸 안에 단단한 바닥이 있고 그 사이가 비어 있으면 그 높이
            for yy in range(y - 1, max(-1, y - 7), -1):
                if s.full(s.G(x, yy, z)): return yy
                if not empty(x, yy, z): return None
            return None
        def post(x, y, z, n):
            w = wood_of(n); g0 = ground(x, y, z)
            for yy in range(g0 + 1, y): s.S(x, yy, z, f'{w}_fence')
        for (x, y, z), (n, p) in list(s.g.items()):
            if (x, y, z) not in s.g or s.g[(x, y, z)][0] != n: continue
            # 벽 표지판 · 벽 깃발: 뒤가 비었으면 아래가 단단할 때 세우는 표지판/깃발로, 아니면 뒤에 판자
            if (n.endswith('_wall_sign') or n.endswith('_wall_banner')) and 'facing' in p:
                dx, dz = DIRS[p['facing']]; bx, bz = x - dx, z - dz
                if not s.full(s.G(bx, y, bz)):
                    if s.full(s.G(x, y - 1, z)):
                        nn = n.replace('_wall_sign', '_sign').replace('_wall_banner', '_banner')
                        q = {'rotation': str(ROT[p['facing']])}
                        if 'sign' in nn: q['waterlogged'] = 'false'
                        s.g[(x, y, z)] = (nn, q)
                    elif 'sign' in n and ground(x, y, z) is not None:
                        q = {'rotation': str(ROT[p['facing']]), 'waterlogged': 'false'}
                        s.g[(x, y, z)] = (n.replace('_wall_sign', '_sign'), q); post(x, y, z, n)
                    elif empty(bx, y, bz) and s.inb(bx, y, bz):
                        s.S(bx, y, bz, planks(wood_of(n)) if 'sign' in n else 'white_wool'); s.b.pop((bx, y, bz), None)
            # 걸이 간판: 위가 비었으면 → 바로 아래 땅이 가까우면 기둥 팻말, 아니면 위에 판자
            elif n.endswith('_hanging_sign') and 'wall' not in n and empty(x, y + 1, z) and s.inb(x, y + 1, z):
                if ground(x, y, z) is not None:
                    s.g[(x, y, z)] = (n.replace('_hanging_sign', '_sign'), {'rotation': p.get('rotation', '0'), 'waterlogged': 'false'})
                    post(x, y, z, n)
                else:
                    s.S(x, y + 1, z, planks(wood_of(n)))
            # 세우는 표지판: 아래가 비었으면 같은 나무 울타리
            elif n.endswith('_sign') and 'wall' not in n and 'hanging' not in n and empty(x, y - 1, z) and y > 0:
                s.S(x, y - 1, z, f'{wood_of(n)}_fence' if wood_of(n) not in ('bamboo',) else 'bamboo_fence')
            # 랜턴: 바닥형인데 아래가 비면 → 위가 막혀 있으면 매단 랜턴으로
            elif n in ('lantern', 'soul_lantern') and p.get('hanging') == 'false' and empty(x, y - 1, z):
                if not empty(x, y + 1, z): s.g[(x, y, z)] = (n, dict(p, hanging='true'))
                else: s.S(x, y - 1, z, 'chain', axis='y', waterlogged=False) if not empty(x, y - 2, z) else None
            # 매단 랜턴: 위가 비면 사슬을 천장까지(최대 6칸)
            elif n in ('lantern', 'soul_lantern') and p.get('hanging') == 'true' and empty(x, y + 1, z):
                top = next((yy for yy in range(y + 1, min(s.H, y + 8)) if not empty(x, yy, z)), None)
                if top is not None:
                    for yy in range(y + 1, top): s.S(x, yy, z, 'chain', axis='y', waterlogged=False)
            # 세로 사슬: 위 끝이 비어 있으면 천장까지 이어 붙임(최대 6칸)
            elif n == 'chain' and p.get('axis') == 'y' and empty(x, y + 1, z):
                top = next((yy for yy in range(y + 1, min(s.H, y + 8)) if not empty(x, yy, z)), None)
                if top is not None:
                    for yy in range(y + 1, top): s.S(x, yy, z, 'chain', axis='y', waterlogged=False)
            # 두 칸짜리 식물·문 반쪽
            elif p.get('half') == 'upper' and s.G(x, y - 1, z) != n and n in ('rose_bush', 'peony', 'lilac', 'sunflower', 'tall_grass', 'large_fern'):
                s.S(x, y, z, 'air')
            elif p.get('half') == 'lower' and s.G(x, y + 1, z) != n and n in ('rose_bush', 'peony', 'lilac', 'sunflower', 'tall_grass', 'large_fern'):
                if empty(x, y + 1, z): s.S(x, y + 1, z, n, half='upper')
                else: s.S(x, y, z, 'air')

    def finish(s):
        s.seal_fluids()
        s.repair_pass()
        s.connect_pass(); s.light_pass(level=getattr(s, 'light_level', 13))

    def nbt(s):
        palette, pidx, blocks = [], {}, []
        for y in range(s.H):
            for z in range(s.D):
                for x in range(s.W):
                    n, p = s.g.get((x, y, z), ('air', {}))
                    key = (n, tuple(sorted(p.items())))
                    if key not in pidx:
                        pidx[key] = len(palette)
                        e = {'Name': 'minecraft:' + n}
                        if p: e['Properties'] = dict(sorted(p.items()))
                        palette.append(e)
                    b = {'pos': TList(3, [Int(x), Int(y), Int(z)]), 'state': Int(pidx[key])}
                    if (x, y, z) in s.b: b['nbt'] = s.b[(x, y, z)]
                    blocks.append(b)
        return gzip.compress(nbt_bytes({'DataVersion': Int(3955), 'size': TList(3, [Int(s.W), Int(s.H), Int(s.D)]),
                                        'palette': TList(10, palette), 'blocks': TList(10, blocks),
                                        'entities': TList(10, s.ents)}), mtime=0)

    def tiles(s, T=48):
        """48칸 이하 조각들로 나눈 nbt: {(x0, y0, z0): bytes}."""
        out = {}
        for x0 in range(0, s.W, T):
            for y0 in range(0, s.H, T):
                for z0 in range(0, s.D, T):
                    w, h, d = min(T, s.W - x0), min(T, s.H - y0), min(T, s.D - z0)
                    sub = Gym(w, h, d)
                    for (x, y, z), v in s.g.items():
                        if x0 <= x < x0 + w and y0 <= y < y0 + h and z0 <= z < z0 + d: sub.g[(x - x0, y - y0, z - z0)] = v
                    for (x, y, z), v in s.b.items():
                        if x0 <= x < x0 + w and y0 <= y < y0 + h and z0 <= z < z0 + d: sub.b[(x - x0, y - y0, z - z0)] = v
                    out[(x0, y0, z0)] = sub.nbt()
        return out

    def dump(s):
        return [[x, y, z, n] for (x, y, z), (n, p) in s.g.items()]
