# -*- coding: utf-8 -*-
"""북동부 고향·애드먼드 영지 v2 (명세서 MAP-028 기반, 새 배치).
높이: [장원 고지대] > [마을·초원 (중단)] > [항구·남쪽 관문 (하단, 해안 절벽 아래)]
"""
import math
import random
from tiles import Canvas, tid, DOCK_BASE
import features as F

W, H = 66, 58
TS = 'SAO_Exterior'   # 봄 외부 + 나무 선착장 합본
rng = random.Random(28)

HOUSE = (157, 0, 7, 11)          # 목조 주택 (문: 열 2, 행 7)
HOUSE_L = (78, 0, 8, 10)         # 목조 주택, 왼쪽 창고 (문: 열 4, 행 6)
TOWNHOUSE = (735, 0, 5, 9)       # 붉은 지붕 2층집 (문: 열 1, 행 5~6)
MANOR = (625, 0, 7, 12)          # 장원 (문: 열 3, 행 8~9)
SHOP = (247, 0, 8, 8)            # 노점 지붕 잡화점
CABIN = (705, 0, 6, 7)           # 통나무 창고
BOAT = (933, 0, 4, 3)
SIGN = (26, 5, 1, 2)
ROCK_BIG = (50, 6, 2, 2)
ROCK = (52, 6, 1, 1)
STUMP = (666, 6, 2, 2)
HEDGE = (64, 1, 1, 1)


def cobble(c, cells):
    for (x, y) in cells:
        t = tid(652 + (y % 2), 1 + (x % 2))
        c.put(0, x, y, t); c.ground_ids.add(t)


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


def build():
    c = Canvas(W, H, TS)
    F.grass(c)
    reserved = set()

    # ---------------- 바다 (동쪽). 위쪽은 절벽 아래 바다, 아래쪽은 항구 만
    sea = set()
    for y in range(H):
        edge = 55 + (1 if math.sin(y / 3.5) > 0.6 else 0)   # 절벽(x=54) 바로 아래가 바다
        if y >= 44: edge = 48 + int(1.2 * math.sin(y / 2.0))
        sea |= {(x, y) for x in range(edge, W)}
    F.water(c, sea)
    reserved |= sea
    # 바다 바위
    for (x, y) in [(60, 6), (62, 15), (60, 30), (61, 55)]:
        c.stamp(*ROCK_BIG[:2], 2, 2, x, y)

    # ---------------- 고지대
    top_manor = rect(16, 2, 45, 13)
    reserved |= F.plateau(c, 16, 2, 45, 13, stairs=[30])
    top_arena = rect(3, 3, 12, 10)
    reserved |= F.plateau(c, 3, 3, 12, 10, stairs=[7])
    # 마을 단(중단) - 남쪽 앞면이 해안 절벽, 동쪽은 바다로 떨어지는 옆면
    reserved |= F.plateau(c, 0, 18, 53, 39, stairs=[30, 44], rim=False, left=False, right=True)
    upper_right_side = {(54, y) for y in range(0, 18)}
    for (x, y) in upper_right_side:
        t = tid(54, 4); c.put(1, x, y, t); c.cliff_ids.add(t)
    reserved |= upper_right_side
    stairs_cells = rect(30, 14, 32, 17) | rect(7, 11, 9, 14) | rect(30, 40, 32, 43) | rect(44, 40, 46, 43)
    reserved |= stairs_cells

    # ---------------- 길
    path = set()
    path |= rect(30, 18, 31, 39) | rect(30, 44, 31, H - 1)          # 남북 큰길 (장원 계단 -> 남쪽 관문)
    path |= rect(6, 26, 45, 27)                                        # 해안 초원길 (동서)
    path |= rect(7, 15, 8, 26)                                         # 시험장 계단 -> 초원길
    path |= rect(44, 26, 45, 39) | rect(44, 44, 45, 47) | rect(44, 46, 49, 47)  # 항구 계단 -> 잔교
    path |= rect(22, 35, 31, 36)                                       # 이웃집 골목
    path |= rect(32, 37, 43, 38)                                       # 잡화점 앞 광장
    path |= rect(23, 12, 31, 13)                                       # 장원 문 -> 계단 (고지대 위)
    stream = set()
    sx = 15
    for y in range(20, 34):
        if y % 4 == 0: sx += rng.choice([-1, 0, 1])
        stream |= {(sx, y), (sx + 1, y), (sx + 2, y)}
    pond = rect(11, 33, 18, 37) - {(11, 33), (18, 33), (11, 37), (18, 37)}
    stream |= pond
    path -= stream
    F.sand(c, path)
    F.water(c, stream)
    reserved |= path | stream
    # 다리 (초원길이 개울을 건넘)
    for y in (26, 27):
        xs = sorted(x for (x, yy) in stream if yy == y)
        for x in xs:
            col = 0 if x == xs[0] else (2 if x == xs[-1] else 1)
            t = tid(21, col); c.put(2, x, y, t); c.stair_ids.add(t)

    # ---------------- 장원 고지대
    c.stamp(*MANOR[:2], MANOR[2], MANOR[3], 20, 2)
    c.points['MANOR_DOOR'] = (23, 11)
    reserved |= rect(20, 2, 26, 13)
    court = rect(33, 5, 43, 12)                       # ③ 로언 첫 대결 마당
    cobble(c, court); reserved |= court
    for x in range(33, 44):
        c.stamp(*HEDGE[:2], 1, 1, x, 4)
    reserved |= rect(33, 4, 43, 4)
    c.points['ROWAN_COURT'] = (38, 8)
    # 장원 정원 (고지대 왼쪽): 꽃
    for (x, y) in rect(16, 3, 19, 12):
        if (x + y) % 2 == 0:
            t = tid(*F.FLOWERS[(x * 3 + y) % len(F.FLOWERS)]); c.put(1, x, y, t); c.ground_ids.add(t)
    reserved |= rect(16, 2, 19, 13)
    # ⑤ 시험장
    arena = rect(4, 4, 11, 9)
    cobble(c, arena); reserved |= arena
    c.points['ARENA'] = (7, 6)

    # ---------------- 마을 (중단)
    c.stamp(*HOUSE[:2], HOUSE[2], HOUSE[3], 42, 18)    # ① 주인공 집
    c.points['PLAYER_DOOR'] = (44, 25)
    reserved |= rect(42, 18, 48, 28)
    c.stamp(*TOWNHOUSE[:2], TOWNHOUSE[2], TOWNHOUSE[3], 33, 18)   # 회복소
    c.points['CLINIC_DOOR'] = (34, 24)
    reserved |= rect(33, 18, 37, 26)
    c.stamp(*SHOP[:2], SHOP[2], SHOP[3], 34, 29)       # 잡화점
    c.points['SHOP_FRONT'] = (37, 37)
    reserved |= rect(34, 29, 41, 36)
    c.stamp(*HOUSE_L[:2], HOUSE_L[2], HOUSE_L[3], 20, 28)  # 이웃집
    c.points['NEIGHBOR_DOOR'] = (24, 34)
    reserved |= rect(20, 28, 27, 37)
    c.stamp(*SIGN[:2], 1, 2, 28, 24); reserved |= rect(28, 24, 28, 25)

    # ---------------- 항구 (하단)
    c.stamp(*CABIN[:2], CABIN[2], CABIN[3], 36, 45)
    reserved |= rect(36, 45, 41, 51)
    # 나무 선착장 (포켓몬 Z 여름 항구의 구성: 2칸 높이 가로 널길 + 아래 기둥 그림자, 3칸 폭 세로 널길, 끝 발판)
    def dock(r, col):
        return tid(r + DOCK_BASE, col)
    walk = set()
    for x in range(47, 58):
        c.put(2, x, 46, dock(351, 3)); c.put(2, x, 47, dock(352, 3))
        walk |= {(x, 46), (x, 47)}
    for x in range(47, 58):
        if not (52 <= x <= 54):
            t = dock(353, 3); c.put(2, x, 48, t); c.cliff_ids.add(t)
    for y in range(48, 52):
        for dx in range(3):
            c.put(2, 52 + dx, y, dock(354, dx)); walk.add((52 + dx, y))
    for dx in range(3):
        c.put(2, 52 + dx, 52, dock(351, dx)); c.put(2, 52 + dx, 53, dock(352, dx))
        t = dock(353, dx); c.put(2, 52 + dx, 54, t); c.cliff_ids.add(t)
        walk |= {(52 + dx, 52), (52 + dx, 53)}
    for (x, y) in walk:
        c.stair_ids.add(c.layers[2][y][x])
    for (x, y) in [(50, 49), (57, 49), (51, 51)]:
        t = dock(353, 6); c.put(2, x, y, t); c.cliff_ids.add(t)
    reserved |= walk | rect(47, 48, 58, 54)
    c.stamp(*BOAT[:2], BOAT[2], BOAT[3], 55, 50, layer=1)
    c.points['PIER'] = (53, 52)
    c.points['SOUTH_GATE'] = (30, H - 1)
    c.stamp(*SIGN[:2], 1, 2, 33, 50); reserved |= rect(33, 50, 33, 51)

    # ---------------- 풀숲 (테두리 + 속)
    RING = dict(TL=(668, 2), T=(668, 3), TR=(668, 4), L=(669, 2), R=(669, 4), BL=(670, 2), B=(670, 3), BR=(670, 4))
    def tall_grass(cells):
        cells = set(cells) - reserved
        for (x, y) in cells:
            k = F.edge_key(cells, x, y, c.inside)
            if k in RING:
                t = tid(*RING[k]); c.put(1, x, y, t); c.ground_ids.add(t)
            else:
                t = tid(*F.TALLGRASS[(x + y) % 2]); c.put(1, x, y, t); c.grass_ids.add(t)
        reserved.update(cells)
    tall_grass(rect(3, 17, 13, 23))
    tall_grass(rect(20, 19, 27, 24))
    tall_grass(rect(3, 29, 11, 37))

    # ---------------- 숲
    mask = set()
    for y in range(H):
        for x in range(W):
            if x <= 2:   # 위쪽 띠는 맨 끝에서 따로 채운다
                mask.add((x, y))
    mask |= rect(13, 2, 15, 17) | rect(46, 2, 53, 17)
    mask |= rect(0, 44, 27, H - 1) | rect(33, 52, 47, H - 1) | rect(0, 28, 2, 39)
    mask |= rect(48, 18, 53, 25) | rect(9, 38, 12, 39)
    F.forest(c, mask, reserved)

    # ---------------- 꽃·바위·그루터기
    free = [(x, y) for y in range(H) for x in range(W)
            if (x, y) not in reserved and not c.layers[1][y][x] and not c.layers[2][y][x]]
    rng.shuffle(free)
    for (x, y) in free[:70]:
        t = tid(*rng.choice(F.FLOWERS)); c.put(1, x, y, t); c.ground_ids.add(t)
    for (x, y) in [(15, 21), (25, 41 + 4), (36, 15 - 12), (9, 41), (50, 30)]:
        if 0 <= y < H and not c.layers[1][y][x] and (x, y) not in reserved:
            c.stamp(*ROCK[:2], 1, 1, x, y)

    c.points['START'] = (44, 26)

    # ---------------- 위쪽 숲 띠: 4행 끼워 넣고 채운다
    TOP = 5   # 나무 몸통(4칸) 간격과 맞춰 고지대 뒤 테두리 바로 위에서 숲이 끝나게
    c.shift_down(TOP)
    F.grass(c, (0, 0, c.w, TOP))
    # 새로 넣은 위쪽 행에도 바다와 동쪽 절벽을 이어 준다
    sea2 = reserved_shift(sea, TOP) | {(x, y) for y in range(TOP) for x in range(55, c.w)}
    F.water(c, sea2)
    for y in range(TOP):
        t = tid(54, 4); c.put(1, 54, y, t); c.cliff_ids.add(t)
    reserved |= {(x, y - TOP) for (x, y) in sea2} | {(54, y - TOP) for y in range(TOP)}
    # 꽃(바닥 장식)은 나무 자리를 막지 않는다 - 나무가 덮을 칸의 꽃은 지운다
    taken = {(x, y) for y in range(c.h) for x in range(c.w)
             if c.layers[1][y][x] and y >= TOP and c.layers[1][y][x] not in c.ground_ids}
    taken |= {(x, y) for (x, y) in reserved_shift(reserved, TOP)}
    top_mask = {(x, y) for x in range(c.w) for y in range(0, TOP + 2)}
    left_mask = {(x, y) for x in range(0, 5) for y in range(c.h)}
    planted = F.forest(c, (top_mask | left_mask) - taken, taken)

    # ---------------- 마을 나무 (작은 나무) · 항구 모래사장
    for (x, y) in [(39, 25), (50, 31), (26, 22), (12, 26), (48, 39), (20, 41)]:
        y += TOP
        body = {(x + dx, y + dy) for dx in range(2) for dy in range(4)}
        if any(c.layers[1][py][px] for (px, py) in body if c.inside(px, py)):
            continue
        if body & reserved_shift(reserved, TOP):
            continue
        r, col = F.TREE_SMALL[(x + y) % 2]
        c.stamp(r, col, 2, 4, x, y)
    return c


def reserved_shift(cells, n):
    return {(x, y + n) for (x, y) in cells}


if __name__ == '__main__':
    import sys
    cv = build()
    cv.render(scale=float(sys.argv[2]) if len(sys.argv) > 2 else 0.5, marks=False).save(sys.argv[1] if len(sys.argv) > 1 else 'hometown.png')
    print('ok')
