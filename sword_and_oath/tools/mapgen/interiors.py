# -*- coding: utf-8 -*-
"""실내 맵 (InteriorZ1 타일셋). 포켓몬 Z 실내 맵의 구성 규칙을 따름:
  바깥은 검은 칸(0,0), 방 둘레에 금색 테두리(181~183행), 뒷벽 3칸(3x3 벽 패널), 바닥, 아래쪽 가운데 출구 매트.
"""
from tiles import Canvas, tid

TS = 'InteriorZ1'
# 벽 패널 (행, 열) - 3x3: 왼/가운데/오른 열, 위·가운데·아래 행
WALL_PLASTER = (13, 0)
WALL_BRICK_TIMBER = (13, 3)
WALL_BRICK = (16, 3)
WALL_STONE = (19, 0)
WALL_WHITE_TIMBER = (19, 3)
FLOOR_WOOD = [(1, 6), (1, 7)]
FLOOR_PLANK = [(7, 0), (7, 1), (8, 0), (8, 1)]

# 가구 (행, 열, 너비, 높이)
F = dict(
    rug_blue=(36, 0, 3, 2), rug_blue2=(36, 3, 3, 2), rug_red=(22, 0, 3, 2), rug_red2=(22, 3, 3, 2),
    stove=(36, 6, 1, 2), clock=(36, 7, 1, 2), pot=(38, 0, 1, 1), jug=(38, 2, 1, 1),
    plant=(38, 3, 1, 2), clay=(39, 4, 1, 1), sidetable=(39, 5, 1, 1),
    table=(39, 0, 3, 3), table2=(40, 3, 2, 2), stool=(41, 5, 1, 1), crates=(40, 6, 2, 2),
    chair=(42, 0, 1, 2), chair2=(42, 2, 1, 2), chair3=(42, 3, 1, 2),
    desk=(44, 0, 2, 2), bed=(44, 3, 3, 2), bed2=(47, 0, 3, 2), bed3=(58, 3, 3, 2),
    pans=(47, 3, 2, 2), window=(49, 6, 2, 1), barrel=(49, 3, 1, 2), barrels=(49, 4, 2, 2),
    firewood=(51, 2, 2, 2), hay=(51, 4, 2, 2), fireplace=(53, 0, 2, 4), fireplace_grand=(53, 2, 3, 5),
    candle=(54, 5, 1, 1), candles=(54, 6, 2, 1), candle_table=(55, 5, 3, 2),
    bookshelf=(16, 6, 2, 3), wardrobe=(13, 6, 2, 3), ladder=(20, 6, 1, 2), lantern=(59, 6, 1, 1),
    flowers=(68, 5, 1, 1),
)
SOLID = {'rug_blue', 'rug_blue2', 'rug_red', 'rug_red2'}   # 밟을 수 있는 가구(깔개)


def room(w, h, x0, y0, rw, rh, wall, floor, door_x):
    """맵 w x h 안에 방 (x0,y0) 크기 rw x rh. 뒷벽 3행 포함. door_x: 출구 매트 왼쪽 x (2칸)."""
    c = Canvas(w, h, TS)
    black = tid(0, 0)
    for y in range(h):
        for x in range(w):
            c.put(0, x, y, black)
    c.object_ids.add(black)     # 검은 칸 = 막힘
    x1, y1 = x0 + rw - 1, y0 + rh - 1
    wr, wc = wall
    for y in range(y0, y0 + 3):
        for x in range(x0, x1 + 1):
            col = wc if x == x0 else (wc + 2 if x == x1 else wc + 1)
            t = tid(wr + (y - y0), col)
            c.put(0, x, y, t); c.cliff_ids.add(t)
    for y in range(y0 + 3, y1 + 1):
        for x in range(x0, x1 + 1):
            t = tid(*floor[(x + y * 3) % len(floor)])
            c.put(0, x, y, t); c.ground_ids.add(t)
    # 금색 테두리
    def frame(x, y, rc):
        t = tid(*rc); c.put(1, x, y, t); c.cliff_ids.add(t)
    for x in range(x0, x1 + 1):
        frame(x, y0 - 1, (183, 1))
        if x not in (door_x, door_x + 1):
            frame(x, y1 + 1, (181, 1))
    for y in range(y0, y1 + 1):
        frame(x0 - 1, y, (182, 2))
        frame(x1 + 1, y, (182, 0))
    # 출구 매트
    for dx in range(2):
        t = tid(3, dx); c.put(1, door_x + dx, y1, t); c.ground_ids.add(t)
        t = tid(4, dx); c.put(1, door_x + dx, y1 + 1, t); c.ground_ids.add(t)
    c.passable_override[tid(4, 0)] = False
    c.passable_override[tid(4, 1)] = False
    c.points['EXIT'] = (door_x, y1)
    c.points['EXIT2'] = (door_x + 1, y1)
    c.points['ARRIVE'] = (door_x, y1 - 1)
    c.room = (x0, y0, x1, y1)
    return c


def put(c, name, x, y, layer=1):
    r, col, w, h = F[name]
    c.stamp(r, col, w, h, x, y, layer=layer)
    if name in SOLID:
        for dy in range(h):
            for dx in range(w):
                c.passable_override[tid(r + dy, col + dx)] = True


def player_house():
    c = room(20, 15, 4, 2, 12, 9, WALL_WHITE_TIMBER, FLOOR_WOOD, 9)
    put(c, 'window', 6, 3); put(c, 'window', 12, 3); put(c, 'clock', 9, 2)
    put(c, 'bookshelf', 4, 3); put(c, 'wardrobe', 14, 3)
    put(c, 'bed', 12, 6)
    put(c, 'rug_blue', 8, 7)
    put(c, 'table2', 6, 6); put(c, 'chair', 5, 6); put(c, 'stool', 8, 6)
    put(c, 'plant', 4, 8); put(c, 'plant', 15, 8); put(c, 'pot', 11, 5)
    c.points['BED'] = (13, 8)
    return c


def manor_hall():
    c = room(22, 16, 2, 2, 18, 11, WALL_BRICK_TIMBER, FLOOR_PLANK, 10)
    put(c, 'fireplace_grand', 10, 1)
    put(c, 'window', 4, 3); put(c, 'window', 16, 3)
    put(c, 'bookshelf', 2, 3); put(c, 'bookshelf', 18, 3); put(c, 'wardrobe', 7, 3); put(c, 'clock', 14, 2)
    for y in range(6, 12):
        put(c, 'rug_red' if y % 2 == 0 else 'rug_red2', 9, y) if y % 2 == 0 else None
    put(c, 'table', 4, 7); put(c, 'chair', 3, 8); put(c, 'chair2', 7, 8)
    put(c, 'candle_table', 15, 7)
    put(c, 'plant', 2, 10); put(c, 'plant', 19, 10); put(c, 'barrels', 17, 10)
    c.points['EDMUND'] = (11, 7)
    c.points['ROWAN'] = (13, 9)
    return c


def clinic(name='clinic'):
    c = room(20, 15, 3, 2, 14, 9, WALL_PLASTER, FLOOR_WOOD, 9)
    put(c, 'window', 5, 3); put(c, 'window', 12, 3)
    put(c, 'bed', 4, 6); put(c, 'bed2', 4, 8)
    put(c, 'bed', 13, 6); put(c, 'bed2', 13, 8)
    put(c, 'desk', 9, 5); put(c, 'bookshelf', 15, 3) if False else None
    put(c, 'plant', 3, 10); put(c, 'plant', 16, 10); put(c, 'jug', 8, 5)
    c.points['NURSE'] = (10, 7)
    c.points['DOCTOR'] = (10, 7)
    return c


ROOMS = {'player_house': player_house, 'manor_hall': manor_hall, 'clinic': clinic}

if __name__ == '__main__':
    import sys
    from PIL import Image
    imgs = [ROOMS[k]().render(scale=0.5, marks=False) for k in ROOMS]
    out = Image.new('RGB', (sum(i.size[0] for i in imgs) + 20, max(i.size[1] for i in imgs)), (20, 20, 20))
    x = 0
    for i in imgs:
        out.paste(i, (x, 0)); x += i.size[0] + 10
    out.save(sys.argv[1])
    print('ok')
