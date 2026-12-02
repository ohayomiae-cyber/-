# -*- coding: utf-8 -*-
"""북동부 고향·애드먼드 영지 (명세서 MAP-028 기반, 새로 그린 배치).
① 주인공 집 ② 애드먼드 장원 ③ 로언 첫 대결 마당 ④ 해안 초원길 ⑤ 애드먼드 시험장 ⑥ 남쪽 관문 + 북동부 출항항
"""
import random
from tiles import Canvas, tid

W, H = 64, 50
TS = 'ExteriorPrimavera'
rng = random.Random(28)

# 물체 도장: (행, 열, 너비, 높이)
TREE = (45, 4, 2, 4)
TREE_B = (45, 6, 2, 4)
HOUSE = (157, 0, 7, 11)          # 목조 주택(오른쪽 창고), 아래 3행은 그림자
HOUSE_L = (78, 0, 8, 10)         # 목조 주택(왼쪽 창고)
TOWNHOUSE = (735, 0, 5, 9)       # 붉은 지붕 2층집
MANOR = (625, 0, 7, 13)          # 장원
SHOP = (247, 0, 8, 8)            # 잡화점(노점 지붕)
CABIN = (705, 0, 6, 7)           # 통나무 창고 (항구)
TOWER = (639, 3, 5, 7)           # 망루
WELL = (727, 4, 2, 3)
BOAT = (933, 0, 4, 3)
SIGN = (26, 5, 1, 2)
FLOWERS = [(14, 6), (14, 7), (15, 6), (15, 7), (16, 5), (16, 6), (16, 7), (17, 6), (17, 7)]
TALLGRASS = (14, 4)


def build():
    c = Canvas(W, H, TS)
    # 1) 풀밭
    c.fill_pattern(0, 0, 4, 4)

    # 2) 바다 (동쪽 해안 + 남동쪽 만)
    sea = set()
    for y in range(H):
        edge = 52 + int(2 * __import__('math').sin(y / 4.0)) + (0 if y < 30 else -3)
        if 30 <= y <= 44: edge -= (y - 30) // 2
        for x in range(edge, W):
            sea.add((x, y))
    c.autotile(sea, 'water')

    # 3) 개울 (남서쪽, 북→남) - 다리는 아래에서
    stream = set()
    x = 14
    for y in range(20, H):
        if y % 5 == 0: x += rng.choice([-1, 0, 1])
        stream |= {(x, y), (x + 1, y), (x + 2, y)}
    c.autotile(stream, 'water')

    # 4) 길 (모래길)
    path = set()
    def road(x0, y0, x1, y1, wdt=2):
        for xx in range(min(x0, x1), max(x0, x1) + wdt):
            for yy in range(min(y0, y1), max(y0, y1) + wdt):
                path.add((xx, yy))
    road(30, 46, 30, 18)          # 남쪽 관문 -> 마을 중심
    road(30, 18, 30, 15)          # -> 장원 앞
    road(10, 30, 46, 30)          # 동서 해안 초원길
    road(36, 22, 47, 22)          # 마을 안 골목 -> 주인공 집
    road(44, 30, 44, 38)          # -> 항구
    road(10, 16, 10, 30)          # -> 시험장
    road(10, 16, 22, 16)
    road(23, 14, 30, 14)
    road(44, 38, 50, 38)
    path -= stream                # 개울 위는 다리로 처리
    c.autotile(path, 'sand')

    # 다리 (개울을 가로지르는 해안 초원길)
    for (sx, sy) in sorted(stream):
        if sy in (30, 31):
            xs = sorted(x for (x, y) in stream if y == sy)
            col = 0 if sx == xs[0] else (2 if sx == xs[-1] else 1)
            c.put(2, sx, sy, tid(21, col))
    for col in range(3):
        c.passable_override[tid(21, col)] = True

    # 5) 장원 마당(로언 첫 대결) - 돌바닥
    court = c.rect_cells(31, 6, 41, 13)
    for (x, y) in court:
        t = tid(652 + (y % 2), 1 + (x % 2))
        c.put(0, x, y, t); c.ground_ids.add(t)
    # 시험장 - 돌바닥 원형 느낌의 사각 + 울타리
    arena = c.rect_cells(5, 6, 16, 14)
    for (x, y) in arena:
        t = tid(652 + (y % 2), 1 + (x % 2))
        c.put(0, x, y, t); c.ground_ids.add(t)
    for x in range(5, 16):
        if x not in (10, 11):
            c.stamp(73, 5, 1, 1, x, 14)   # 아래쪽 나무 울타리 (입구 10~11)
    for y in range(6, 14):
        c.stamp(65, 0, 1, 1, 4, y)
        c.stamp(65, 0, 1, 1, 16, y)

    # 6) 건물
    c.stamp(*MANOR[:2], MANOR[2], MANOR[3], 22, 2)          # 장원 (문: 25,12)
    c.points['MANOR_DOOR'] = (25, 11)
    # 장원 산울타리
    for x in range(20, 42):
        if x not in (30, 31): c.stamp(64, 1, 1, 1, x, 15)
    c.stamp(*HOUSE[:2], HOUSE[2], HOUSE[3], 41, 15)         # ① 주인공 집 (문: 43,21)
    c.points['PLAYER_DOOR'] = (43, 21)
    c.stamp(*TOWNHOUSE[:2], TOWNHOUSE[2], TOWNHOUSE[3], 33, 17)  # 회복소 (문: 34,23)
    c.points['CLINIC_DOOR'] = (34, 23)
    c.stamp(*SHOP[:2], SHOP[2], SHOP[3], 33, 31)            # 잡화점 (해안길 남쪽)
    c.points['SHOP_FRONT'] = (36, 37)
    c.stamp(*HOUSE_L[:2], HOUSE_L[2], HOUSE_L[3], 20, 31)   # 이웃집 (문: 25,37)
    c.points['NEIGHBOR_DOOR'] = (25, 37)
    c.stamp(*CABIN[:2], CABIN[2], CABIN[3], 38, 39)         # 항구 창고

    # 7) 항구 잔교 + 배
    for x in range(48, 58):
        for y in (38, 39):
            t = tid(21, 1)
            c.put(2, x, y, t)
    c.stamp(*BOAT[:2], BOAT[2], BOAT[3], 54, 40, layer=2)
    c.points['PIER'] = (55, 38)

    # 8) 남쪽 관문: 길 양옆 망루 + 표지판
    c.stamp(*SIGN[:2], SIGN[2], SIGN[3], 33, 43)
    c.points['SOUTH_GATE'] = (30, 49)

    # 9) 숲 (지도 가장자리, 2층을 번갈아 써서 겹치기)
    occupied = {(x, y) for L in (1, 2) for y in range(H) for x in range(W) if c.layers[L][y][x]}
    blocked_zone = path | sea | stream | court | arena | occupied
    def tree_ok(x, y):
        cells = {(x + dx, y + dy) for dx in range(2) for dy in range(4)}
        return not (cells & blocked_zone) and x + 1 < W and y + 3 < H + 2
    row = 0
    for y in range(-2, H, 2):
        layer = 1 if row % 2 == 0 else 2
        off = 0 if row % 2 == 0 else 1
        for x in range(-1 + off, W, 2):
            border = x < 3 or y < 1 or y > H - 6 or (x > 46 and y < 14)
            cluster = (2 <= x <= 7 and 34 <= y <= 44) or (18 <= x <= 26 and 20 <= y <= 27) or (48 <= x <= 52 and 14 <= y <= 24)
            if (border or cluster) and tree_ok(x, y):
                t = TREE if (x + y) % 3 else TREE_B
                c.stamp(t[0], t[1], 2, 4, x, y, layer=layer)
        row += 1

    # 10) 풀숲 (해안 초원길 야생 포켓몬) + 꽃
    for (x, y) in c.rect_cells(18, 24, 28, 29) | c.rect_cells(5, 20, 12, 28):
        if (x, y) in blocked_zone or c.layers[1][y][x] or c.layers[2][y][x]:
            continue
        t = tid(*TALLGRASS); c.put(1, x, y, t); c.grass_ids.add(t)
    for _ in range(90):
        x, y = rng.randrange(3, 48), rng.randrange(3, 46)
        if (x, y) in blocked_zone or c.layers[1][y][x] or c.layers[2][y][x]:
            continue
        t = tid(*rng.choice(FLOWERS)); c.put(1, x, y, t); c.ground_ids.add(t)

    # 바위·통나무 장식
    for (x, y) in [(6, 32), (24, 44), (45, 12), (8, 18), (40, 45)]:
        if not c.layers[1][y][x] and (x, y) not in blocked_zone:
            c.stamp(52, 6, 1, 1, x, y)
    c.stamp(50, 6, 2, 2, 18, 40)

    # 이벤트 기준점
    c.points['START'] = (43, 22)
    c.points['ROWAN_COURT'] = (37, 9)
    c.points['ARENA'] = (10, 9)
    return c


if __name__ == '__main__':
    import sys
    cv = build()
    cv.render(scale=0.5, marks=False).save(sys.argv[1] if len(sys.argv) > 1 else 'hometown.png')
    print('ok')
