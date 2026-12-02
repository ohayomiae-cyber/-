# -*- coding: utf-8 -*-
"""ExteriorPrimavera 계열(봄·가을·여름 등 같은 배치) 지형 그리기.
포켓몬 Z 맵에서 타일 쓰는 법을 분석해 만든 규칙(배치 자체는 새로 설계).
  - 숲: 6칸 높이 나무(525~530행 2~3열). 윗부분 2칸은 위층(2), 몸통 4칸은 1층. 4칸 간격으로 겹친다.
  - 고지대: 절벽 상자(53~58행 0~4열). 뒤 테두리 53행, 옆면 0/4열, 앞면 55~58행(4칸).
  - 계단: 돌 55~58행 5~6열 / 나무 59~62행 5~6열.
  - 바닥: 풀 676~679행, 모래 682~685행(+안쪽 모서리 682~683행 4~5열), 물 673~675행(+673~674행 3~4열)
  - 풀숲 672~673행 5열, 풀숲 테두리 668~670행 2~4열, 꽃 672~675행 6~7열
"""
from tiles import tid

GRASS = (676, 0, 4, 4)
SAND = dict(TL=(682, 0), T=(682, 1), TR=(682, 3), L=(683, 0), C=(683, 1), R=(683, 3), BL=(685, 0), B=(685, 1), BR=(685, 3),
            iNW=(682, 4), iNE=(682, 5), iSW=(683, 4), iSE=(683, 5), C2=[(683, 1), (683, 2), (684, 1), (684, 2)])
WATER = dict(TL=(673, 0), T=(673, 1), TR=(673, 2), L=(674, 0), C=(674, 1), R=(674, 2), BL=(675, 0), B=(675, 1), BR=(675, 2),
             iNW=(673, 3), iNE=(673, 4), iSW=(674, 3), iSE=(674, 4), C2=[(674, 1)])
TALLGRASS = [(672, 5), (673, 5)]
FLOWERS = [(672, 6), (672, 7), (673, 6), (673, 7), (674, 5), (674, 6), (674, 7), (675, 6), (675, 7)]


def edge_key(cells, x, y, inside):
    def has(dx, dy):
        n = (x + dx, y + dy)
        return n in cells or not inside(*n)
    n, s, e, w = has(0, -1), has(0, 1), has(1, 0), has(-1, 0)
    if not n and not w: return 'TL'
    if not n and not e: return 'TR'
    if not s and not w: return 'BL'
    if not s and not e: return 'BR'
    if not n: return 'T'
    if not s: return 'B'
    if not w: return 'L'
    if not e: return 'R'
    if not has(-1, -1): return 'iNW'
    if not has(1, -1): return 'iNE'
    if not has(-1, 1): return 'iSW'
    if not has(1, 1): return 'iSE'
    return 'C'


def paint_edged(c, cells, table, bucket, layer=0):
    cells = set(cells)
    for (x, y) in cells:
        if not c.inside(x, y):
            continue
        k = edge_key(cells, x, y, c.inside)
        rc = table[k]
        if k == 'C':
            rc = table['C2'][(x * 7 + y * 3) % len(table['C2'])]
        t = tid(*rc)
        c.put(layer, x, y, t)
        bucket.add(t)


def grass(c, rect=None):
    c.fill_pattern(GRASS[0], GRASS[1], GRASS[2], GRASS[3], rect)


def sand(c, cells):
    paint_edged(c, cells, SAND, c.ground_ids)


def water(c, cells):
    paint_edged(c, cells, WATER, c.water_ids)


# --------------------------------------------------------------------- 숲
TREE_TOP = (525, 2)     # 2행 (위층, 통행 가능·우선순위 1)
TREE_BODY = (527, 2)    # 4행 (1층, 막힘)
TREE_SMALL = [(527, 4), (527, 6)]   # 4칸 높이 단독 나무


def forest(c, mask, reserved):
    """mask 안을 나무로 빽빽이 채운다. 몸통이 mask 밖이나 reserved 에 걸리면 심지 않는다(잘린 나무 없음)."""
    body_cells = set()
    for y in range(-2, c.h + 2, 4):
        for x in range(-1, c.w + 1, 2):
            body = {(x + dx, y + dy) for dx in range(2) for dy in range(4)}
            vis = {p for p in body if c.inside(*p)}
            if not vis or not vis <= mask or vis & reserved:
                continue
            top = {(x + dx, y - 2 + dy) for dx in range(2) for dy in range(2) if c.inside(x + dx, y - 2 + dy)}
            if top & reserved:
                continue
            for dx in range(2):
                for dy in range(4):
                    t = tid(TREE_BODY[0] + dy, TREE_BODY[1] + dx)
                    c.put(1, x + dx, y + dy, t); c.object_ids.add(t)
                for dy in range(2):
                    t = tid(TREE_TOP[0] + dy, TREE_TOP[1] + dx)
                    c.put(2, x + dx, y - 2 + dy, t); c.overhead_ids.add(t)
            body_cells |= vis
    # 가장자리 틈: 반 칸 어긋난 자리에 작은 나무
    for y in range(0, c.h + 2, 2):
        for x in range(-1, c.w + 1, 1):
            body = {(x + dx, y + dy) for dx in range(2) for dy in range(4)}
            vis = {p for p in body if c.inside(*p)}
            if not vis or not vis <= mask or vis & reserved or vis & body_cells:
                continue
            if any(c.layers[1][py][px] for (px, py) in vis):
                continue
            r, col = TREE_SMALL[(x + y) % 2]
            for dx in range(2):
                for dy in range(4):
                    t = tid(r + dy, col + dx)
                    c.put(1, x + dx, y + dy, t); c.object_ids.add(t)
            body_cells |= vis
    return body_cells


# --------------------------------------------------------------------- 고지대
def plateau(c, x0, y0, x1, y1, stairs=(), stair_kind='stone', rim=True, left=True, right=True):
    """(x0..x1, y0..y1) 이 높은 땅의 위쪽 걷는 면. 테두리는 그 바깥 1칸, 앞면은 아래 4칸.
    stairs: 앞면을 뚫는 계단의 x 목록(2칸 폭, 왼쪽 x)."""
    blocked = set()
    def put(x, y, rc):
        t = tid(*rc)
        c.put(1, x, y, t); c.cliff_ids.add(t); blocked.add((x, y))
    # 뒤 테두리
    if rim:
        for x in range(x0 - 1, x1 + 2):
            col = 0 if x == x0 - 1 else (4 if x == x1 + 1 else (1 if x == x0 else (3 if x == x1 else 2)))
            put(x, y0 - 1, (53, col))
    # 옆면
    for y in range(y0, y1 + 1):
        if left: put(x0 - 1, y, (54, 0))
        if right: put(x1 + 1, y, (54, 4))
    # 앞면 4칸
    stair_cols = set()   # 앞면은 계단 아래에도 그린다
    for i, row in enumerate((55, 56, 57, 58)):
        y = y1 + 1 + i
        xa = x0 - 1 if left else x0
        xb = x1 + 1 if right else x1
        for x in range(xa, xb + 1):
            if x in stair_cols:
                continue
            if x == x0 - 1: col = 0
            elif x == x1 + 1: col = 4
            elif x == x0 and left: col = 1
            elif x == x1 and right: col = 3
            else: col = 2
            put(x, y, (row, col))
    # 계단: 포켓몬 Z 방식 - 절벽 앞면은 그대로 두고 위층(2)에 나무 계단(361~363행 5~7열)을 덧그린다. 3칸 폭.
    for sx in stairs:
        for i, row in enumerate((361, 362, 362, 363)):
            for dx in range(3):
                col = 5 if dx == 0 else (7 if dx == 2 else 6)
                t = tid(row, col)
                c.put(2, sx + dx, y1 + 1 + i, t); c.stair_ids.add(t)
                blocked.discard((sx + dx, y1 + 1 + i))
    return blocked
