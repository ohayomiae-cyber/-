# -*- coding: utf-8 -*-
"""맵 데이터 내보내기 -> data/maps_v2.json (설치기가 읽는 형식은 tools/mapgen/to_dat.rb 로 변환)
- 타일 3층, 타일셋별 통행/우선순위/지형 태그, 이벤트(문·NPC·도착 지점·연출)
- NPC·문 위치가 실제로 걸어서 닿는 칸인지 Essentials 통행 규칙으로 검사한다.
"""
import json, os, sys
from collections import deque
import hometown, interiors

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def passable_grid(c, table):
    """Game_Map#playerPassable? 규칙 (층 2->0, 0번 타일 건너뜀, 우선순위 0 이면 결정)."""
    g = [[False] * c.w for _ in range(c.h)]
    for y in range(c.h):
        for x in range(c.w):
            ok = True
            for L in (2, 1, 0):
                t = c.layers[L][y][x]
                if t == 0:
                    continue
                p, pri, _tag = table.get(t, (0, 0, 0))
                if p & 0x0f:
                    ok = False; break
                if pri == 0:
                    ok = True; break
            g[y][x] = ok
    return g


def bfs(g, start):
    h, w = len(g), len(g[0])
    seen = {start}
    q = deque([start])
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if 0 <= n[0] < w and 0 <= n[1] < h and n not in seen and g[n[1]][n[0]]:
                seen.add(n); q.append(n)
    return seen


def near(reach, taken, anchor, min_gap=2):
    best = None
    for p in reach:
        if any(abs(p[0] - t[0]) + abs(p[1] - t[1]) < min_gap for t in taken):
            continue
        d = abs(p[0] - anchor[0]) + abs(p[1] - anchor[1])
        if best is None or d < best[0]:
            best = (d, p)
    return best[1]


def main():
    maps = {}
    tilesets = {}
    # ---------------------------------------------------------------- 맵
    home = hometown.build()
    house = interiors.player_house()
    hall = interiors.manor_hall()
    clinic = interiors.clinic()
    hospital = interiors.clinic()
    defs = [
        (201, '[SAO] 북동부 고향·애드먼드 영지', home),
        (202, '[SAO] 주인공의 집', house),
        (203, '[SAO] 애드먼드 장원', hall),
        (207, '[SAO] 고향 회복소', clinic),
        (221, '[SAO] 너클 왕립 병원', hospital),
    ]
    tables = {}
    for mid, name, c in defs:
        t = c.passages()
        tables[mid] = t
        ts = tilesets.setdefault(c.tileset, {})
        for k, v in t.items():
            ts[k] = v
    grids = {mid: passable_grid(c, tables[mid]) for mid, _, c in defs}
    cmap = {mid: c for mid, _, c in defs}

    events = {mid: [] for mid, _, _ in defs}
    taken = {mid: [] for mid, _, _ in defs}

    def door_front(c, door):
        return (door[0], door[1] + 1)

    # 문 연결: (바깥 맵, 바깥 문 칸, 실내 맵)
    links = [
        (201, home.points['PLAYER_DOOR'], 202),
        (201, home.points['MANOR_DOOR'], 203),
        (201, home.points['CLINIC_DOOR'], 207),
    ]
    for out_id, door, in_id in links:
        inn = cmap[in_id]
        fx, fy = door_front(home, door)
        ax, ay = inn.points['ARRIVE']
        events[out_id].append(dict(kind='door', name='SAO_DOOR', x=door[0], y=door[1], dest=in_id, dx=ax, dy=ay, dir=8))
        for key in ('EXIT', 'EXIT2'):
            ex, ey = inn.points[key]
            events[in_id].append(dict(kind='door', name='SAO_DOOR', x=ex, y=ey + 1, dest=out_id, dx=fx, dy=fy, dir=2))
        taken[out_id] += [door, (fx, fy)]
        taken[in_id] += [inn.points['EXIT'], inn.points['EXIT2'], (ax, ay)]
    # 병원은 바깥과 이어지지 않는다 (2부 이후 너클 시가지를 만들면 연결)
    for key in ('EXIT', 'EXIT2'):
        ex, ey = hospital.points[key]
        events[221].append(dict(kind='locked', name='SAO_LOCKED', x=ex, y=ey + 1,
                                text='지금은 병원 밖으로 나갈 수 없다. (너클 시가지 맵 제작 예정)'))

    # 도착 지점
    spawns = {201: home.points['START'], 202: house.points['ARRIVE'], 203: hall.points['ARRIVE'],
              207: clinic.points['ARRIVE'], 221: hospital.points['BED'] if 'BED' in hospital.points else hospital.points['ARRIVE']}
    for mid, p in spawns.items():
        events[mid].append(dict(kind='spawn', name='SAO_SPAWN:DEFAULT', x=p[0], y=p[1]))
        events[mid].append(dict(kind='director', name='SAO_DIRECTOR', x=0, y=0))
        taken[mid].append(p)

    # 남쪽 관문 (바우 방면, 1부에서는 잠김)
    gx, gy = home.points['SOUTH_GATE']
    events[201].append(dict(kind='locked', name='SAO_LOCKED', x=gx, y=gy,
                            text='남쪽 관문 너머는 바우 방면이다. 지금은 출정 준비가 먼저다.'))
    events[201].append(dict(kind='locked', name='SAO_LOCKED', x=gx + 1, y=gy,
                            text='남쪽 관문 너머는 바우 방면이다. 지금은 출정 준비가 먼저다.'))

    # NPC: (맵, 키, 그림, 기준점)
    P = home.points
    npcs = [
        (201, 'VILLAGER_HOME', 'sao_npc_villager', (P['CLINIC_DOOR'][0] + 4, P['CLINIC_DOOR'][1] + 3)),
        (201, 'GARRETH', 'trainer_SAO_GARRETH', (P['PIER'][0] - 4, P['PIER'][1] - 6)),
        (201, 'SAILOR', 'sao_npc_sailor', (P['PIER'][0] - 1, P['PIER'][1] - 5)),
        (201, 'CARGO', 'sao_obj_crate', (P['PIER'][0] - 7, P['PIER'][1] - 3)),
        (201, 'ROWAN_PORT', 'trainer_SAO_ROWAN1', (P['PIER'][0] - 9, P['PIER'][1] - 6)),
        (201, 'BRIONY_PORT', 'trainer_SAO_BRIONY', (P['PIER'][0] - 12, P['PIER'][1] - 8)),
        (201, 'RANDALL_PORT', 'trainer_SAO_RANDALL', (P['PIER'][0] - 12, P['PIER'][1] - 3)),
        (203, 'EDMUND', 'trainer_SAO_EDMUND', hall.points['EDMUND']),
        (203, 'ROWAN_HALL', 'trainer_SAO_ROWAN1', hall.points['ROWAN']),
        (207, 'NURSE', 'sao_npc_medic', clinic.points['NURSE']),
        (221, 'DOCTOR', 'sao_npc_medic', hospital.points['DOCTOR']),
    ]
    problems = []
    for mid, key, gfx, anchor in npcs:
        reach = bfs(grids[mid], spawns[mid])
        p = near(reach, taken[mid], anchor)
        taken[mid].append(p)
        events[mid].append(dict(kind='npc', name='SAO:' + key, x=p[0], y=p[1], graphic=gfx, dir=2))
        if abs(p[0] - anchor[0]) + abs(p[1] - anchor[1]) > 4:
            problems.append(f'{mid} {key}: 기준점 {anchor} -> {p}')
    # 문·도착 지점 도달 검사
    for mid in spawns:
        reach = bfs(grids[mid], spawns[mid])
        for e in events[mid]:
            if e['kind'] == 'door':
                ok = any((e['x'] + dx, e['y'] + dy) in reach for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0)))
                if not ok: problems.append(f'{mid} 문 {e["x"]},{e["y"]} 에 닿을 수 없음')
        print(f'map {mid}: 걸을 수 있는 칸 {len(reach)}')

    for mid, name, c in defs:
        data = [c.layers[z][y][x] for z in range(3) for y in range(c.h) for x in range(c.w)]
        maps[mid] = dict(id=mid, name=name, tileset=c.tileset, w=c.w, h=c.h, data=data, events=events[mid],
                         outdoor=(mid == 201))
    ts_out = {}
    for key, table in tilesets.items():
        from tiles import sheet
        n = 384 + (sheet(key).size[1] // 32) * 8
        passages = [0] * n; priorities = [0] * n; terrain = [0] * n
        img_name = key
        # 사용하지 않은 타일은 막힘으로 둔다 (RMXP 에디터에서 칠해도 안전하도록)
        for i in range(384, n):
            passages[i] = 0x0f
        for t, (p, pri, tag) in table.items():
            passages[t] = p; priorities[t] = pri; terrain[t] = tag
        ts_out[key] = dict(name='[SAO] ' + key, image=img_name, passages=passages, priorities=priorities, terrain=terrain)
    out = dict(version=2, maps=maps, tilesets=ts_out)
    path = os.path.join(ROOT, 'data', 'maps_v2.json')
    json.dump(out, open(path, 'w', encoding='utf-8'), ensure_ascii=False)
    print('written', path, os.path.getsize(path))
    for p in problems: print('확인:', p)
    # 미리보기 (이벤트 위치 표시)
    if len(sys.argv) > 1:
        from PIL import ImageDraw
        img = home.render(scale=1, marks=False)
        d = ImageDraw.Draw(img)
        for e in events[201]:
            col = {'npc': (255, 60, 60), 'door': (60, 160, 255), 'spawn': (60, 255, 60), 'locked': (255, 200, 0)}.get(e['kind'], (255, 255, 255))
            d.rectangle((e['x'] * 32 + 3, e['y'] * 32 + 3, e['x'] * 32 + 28, e['y'] * 32 + 28), outline=col, width=3)
        img.save(sys.argv[1])


if __name__ == '__main__':
    main()
