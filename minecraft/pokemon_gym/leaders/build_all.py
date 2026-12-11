#!/usr/bin/env python3
"""관장별 체육관 14종 빌드: ../leader_gyms/ 에 .nbt + 데이터팩 생성.

사용법: python3 build_all.py [key ...] [--grid out.json]
"""
import sys, os, json, zipfile, io, importlib

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
OUT = os.path.join(HERE, '..', 'leader_gyms')

LEADERS = [
    # no, key, 이름, 타입, Lv, TM, 모듈, 함수
    (1, 'minhwa', '민화', '풀', 30, '기가드레인', 'gyms_1', 'minhwa'),
    (2, 'woong', '웅', '바위', 40, '스톤에지', 'gyms_1', 'woong'),
    (3, 'kiawe', '키아웨', '불꽃', 45, '니트로차지', 'gyms_1', 'kiawe'),
    (4, 'korni', '코르니', '격투', 50, '드레인펀치', 'gyms_1', 'korni'),
    (5, 'choryeon', '초련', '에스퍼', 55, '사이코키네시스', 'gyms_2', 'choryeon'),
    (6, 'jeonjin', '전진', '전기', 60, '10만볼트', 'gyms_2', 'jeonjin'),
    (7, 'acerola', '아세로라', '고스트', 65, '섀도볼', 'gyms_5', 'acerola'),
    (8, 'seongho', '성호', '강철', 70, '러스터캐논', 'gyms_5', 'seongho'),
    (9, 'mari', '마리', '악', 75, '악의파동', 'gyms_3', 'mari'),
    (10, 'chumyeong', '추명', '독', 80, '오물폭탄', 'gyms_3', 'chumyeong'),
    (11, 'karne', '카르네', '페어리', 85, '문포스', 'gyms_5', 'karne'),
    (12, 'ryuong', '류옹', '얼음', 90, '냉동빔', 'gyms_4', 'ryuong'),
    (13, 'mokho', '목호', '드래곤', 95, '용성군', 'gyms_5', 'mokho'),
    (14, 'guzma', '구즈마', '벌레', 100, '유턴', 'gyms_4', 'guzma'),
]

# 48칸을 넘는 대형 건물: 48칸 조각으로 나눠 저장하고 데이터팩 함수가 이어 붙여 설치한다.
# no, key, 모듈, 함수, 이름, 메뉴 설명, 마우스 올렸을 때 설명, 기준점 x 오프셋(건물 중심을 내 앞에)
BIG = [
    (15, 'league', 'league', 'league', '포켓몬 리그 콜로세움', '95×64×95 · 5층 · 사천왕 Lv.100 · 옥상 챔피언',
     '1층 비주기(땅) · 2층 야청(물) · 3층 풍란(비행) · 4층 월로(노말) · 옥상 챔피언', -47),
    (16, 'tower', 'tower', 'tower', '배틀타워', '71×140×71 · 프리즘 철탑 · 배틀홀 3개 · 타워 타이쿤',
     '1층 로비 · 2~4층 배틀홀 · 5층 타워 타이쿤 홀 · 꼭대기 크리스탈 프리즘 · 나선 계단과 물기둥 엘리베이터', -35),
    (17, 'center', 'center', 'center', '포켓몬센터', '35×16×31 · 회복 카운터 · 프렌들리숍 · PC',
     '흰 벽 + 빨간 지붕 + 몬스터볼 간판 · 회복 카운터 · 회복 장치 자리 · 프렌들리숍 · PC 코너 · 대기 소파 · 앞마당', -17),
]
BIG_TILES = {}     # key -> (size, {(x0,y0,z0): bytes})


def fname(no, key):
    return f'{no:02d}_{key}'


TYPE_COLOR = {'풀': 'green', '바위': 'gold', '불꽃': 'red', '격투': 'dark_red', '에스퍼': 'light_purple', '전기': 'yellow',
              '고스트': 'dark_purple', '강철': 'gray', '악': 'dark_gray', '독': 'dark_purple', '페어리': 'light_purple',
              '얼음': 'aqua', '드래곤': 'blue', '벌레': 'green'}
CONCEPT = {'minhwa': '동양식 정원과 유리 온실', 'woong': '산을 깎은 요새와 동굴 경기장', 'kiawe': '알로라 해변과 화산',
           'korni': '롤러 링크와 수련의 탑', 'choryeon': '흰 대리석 신전과 유리 돔', 'jeonjin': '해안 등대와 발전소',
           'acerola': '귀신의 집', 'seongho': '강철 박물관', 'mari': '뒷골목 라이브 하우스', 'chumyeong': '독안개 닌자 저택',
           'karne': '동화 속 요정 왕궁', 'ryuong': '설산 오두막과 얼음 동굴', 'mokho': '용머리를 단 용의 성',
           'guzma': '낙서 저택과 리그로 가는 문'}
ROW = 7            # 한꺼번에 설치할 때 한 줄에 7개
GAP_X, GAP_Z = 55, 60


# 되돌리기용 원래 땅 백업 위치: 아주 먼 곳(x=BACKUP_X)에 건물마다 칸을 하나씩 둔다. y는 원래 높이 그대로.
BACKUP_X = 1_000_000
BACKUP_GAP_Z = 160
CLONE_MAX = 32768          # /clone 한 번에 복사할 수 있는 최대 블록 수


def _slices(W, H, D):
    step = max(1, CLONE_MAX // (W * D))
    return [(y, min(H - 1, y + step - 1)) for y in range(0, H, step)]


def _grid(a, n):
    """길이 n 구간을 16칸 간격으로 훑는 점들 (청크마다 하나 이상)."""
    pts = list(range(a, a + n, 16))
    if pts[-1] != a + n - 1: pts.append(a + n - 1)
    return pts


def _placeable_files(J, f, title, size, structs, LX, slot):
    """설치(땅 백업 → 구조물 놓기)와 되돌리기(땅 복원) 함수들."""
    W, H, D = size
    LZ = 2
    tag = f'gk_{f}'
    M = f'@e[type=marker,tag={tag},limit=1]'
    BZ = slot * BACKUP_GAP_Z
    out = {}
    load_checks = []
    for x in _grid(0, W):
        for z in _grid(0, D):
            load_checks.append(f'execute at {M} unless loaded ~{x} ~ ~{z} run return run schedule function gym:{{fn}} 1s')
            load_checks.append(f'execute at {M} unless loaded {BACKUP_X + x} ~ {BZ + z} run return run schedule function gym:{{fn}} 1s')
    fl_add = [f'execute at {M} run forceload add ~ ~ ~{W - 1} ~{D - 1}',
              f'execute at {M} run forceload add {BACKUP_X} {BZ} {BACKUP_X + W - 1} {BZ + D - 1}']
    fl_rem = [l.replace('forceload add', 'forceload remove') for l in fl_add]
    # 설치 시작: 기준점 표시 + 청크 강제 로드 → 1초 뒤 do_place
    out[f'place/{f}'] = [
        f'kill @e[type=marker,tag={tag}]',
        f'execute align xyz run summon marker ~{LX} ~-1 ~{LZ} {{Tags:["{tag}","gym_mark"]}}',
        *fl_add,
        f'data modify storage gym:undo last set value "{f}"',
        'tellraw @s ' + J({'text': f'[{title}] 원래 땅을 백업하는 중... 잠시 뒤 설치합니다.', 'color': 'gold'}),
        f'schedule function gym:do_place/{f} 1s']
    lines = [c.replace('{fn}', f'do_place/{f}') for c in load_checks]
    for y0, y1 in _slices(W, H, D):
        lines.append(f'execute at {M} run clone ~ ~{y0} ~ ~{W - 1} ~{y1} ~{D - 1} {BACKUP_X} ~{y0} {BZ}')
    for path, (x0, y0, z0) in structs:
        lines.append(f'execute at {M} run place template {path} ~{x0} ~{y0} ~{z0}')
    lines += fl_rem
    lines += ['tellraw @a ' + J([{'text': f'[{title}] ', 'color': 'gold'}, {'text': '설치 완료 ', 'color': 'white'},
                                {'text': '[되돌리기]', 'color': 'red', 'underlined': True,
                                 'clickEvent': {'action': 'suggest_command', 'value': f'/function gym:undo/{f}'},
                                 'hoverEvent': {'action': 'show_text', 'contents': '설치 전 땅으로 되돌립니다. 엔터로 실행.'}}]),
              'playsound minecraft:block.anvil.use master @a ~ ~ ~ 0.6 1.4']
    out[f'do_place/{f}'] = lines
    # 되돌리기
    out[f'undo/{f}'] = [
        f'execute unless entity {M} run return run tellraw @s ' + J({'text': f'[{title}] 되돌릴 설치 기록이 없습니다. (이미 되돌렸거나, 건물에서 너무 멀리 있음 → 건물 근처에서 다시 실행)', 'color': 'red'}),
        *fl_add,
        'tellraw @s ' + J({'text': f'[{title}] 되돌리는 중...', 'color': 'gold'}),
        f'schedule function gym:do_undo/{f} 1s']
    lines = [c.replace('{fn}', f'do_undo/{f}') for c in load_checks]
    lines.append(f'execute at {M} run kill @e[type=!player,type=!marker,dx={W - 1},dy={H - 1},dz={D - 1}]')
    for y0, y1 in _slices(W, H, D):
        lines.append(f'execute at {M} run clone {BACKUP_X} ~{y0} {BZ} {BACKUP_X + W - 1} ~{y1} {BZ + D - 1} ~ ~{y0} ~')
    lines.append(f'execute at {M} run kill @e[type=item,dx={W - 1},dy={H - 1},dz={D - 1}]')
    lines += fl_rem
    lines += [f'execute if data storage gym:undo {{last:"{f}"}} run data remove storage gym:undo last',
              f'kill @e[type=marker,tag={tag}]',
              'tellraw @a ' + J([{'text': f'[{title}] ', 'color': 'gold'}, {'text': '설치 전으로 되돌렸습니다.', 'color': 'white'}]),
              'playsound minecraft:entity.enderman.teleport master @a ~ ~ ~ 0.6 1']
    out[f'do_undo/{f}'] = lines
    # 삭제: 건물 자리를 비우고 바닥을 잔디로 (원래 땅 복원 없이)
    rtag = f'gr_{f}'
    R = f'@e[type=marker,tag={rtag},limit=1]'
    rfl_add = [f'execute at {R} run forceload add ~ ~ ~{W - 1} ~{D - 1}']
    rfl_rem = [rfl_add[0].replace('forceload add', 'forceload remove')]
    out[f'remove/{f}'] = [            # 설치 기록(기준점)으로 찾아서 삭제
        f'execute unless entity {M} run return run tellraw @s ' + J([{'text': f'[{title}] 설치 기록이 없습니다. 예전에 설치한 건물이면 입구 정면 가운데(설치할 때 서 있던 자리)에서 ', 'color': 'red'},
                                                                  {'text': f'/function gym:remove_here/{f}', 'color': 'yellow'}, {'text': ' 를 쓰세요.', 'color': 'red'}]),
        f'kill @e[type=marker,tag={rtag}]',
        f'tag {M} add {rtag}',
        *rfl_add,
        'tellraw @s ' + J({'text': f'[{title}] 삭제하는 중...', 'color': 'gold'}),
        f'schedule function gym:do_remove/{f} 1s']
    out[f'remove_here/{f}'] = [       # 지금 서 있는 자리 기준(설치할 때와 같은 자리)으로 삭제
        f'kill @e[type=marker,tag={rtag}]',
        f'execute align xyz run summon marker ~{LX} ~-1 ~{LZ} {{Tags:["{rtag}","gym_mark"]}}',
        *rfl_add,
        'tellraw @s ' + J({'text': f'[{title}] 내 앞(남쪽) {W}×{D}칸, 높이 {H}칸을 비우는 중...', 'color': 'gold'}),
        f'schedule function gym:do_remove/{f} 1s']
    lines = []
    for x in _grid(0, W):
        for z in _grid(0, D):
            lines.append(f'execute at {R} unless loaded ~{x} ~ ~{z} run return run schedule function gym:do_remove/{f} 1s')
    lines.append(f'execute at {R} run kill @e[type=!player,type=!marker,dx={W - 1},dy={H - 1},dz={D - 1}]')
    for y0, y1 in _slices(W, H, D):
        lo = max(y0, 1)
        if lo <= y1: lines.append(f'execute at {R} run fill ~ ~{lo} ~ ~{W - 1} ~{y1} ~{D - 1} air')
    lines.append(f'execute at {R} run fill ~ ~ ~ ~{W - 1} ~ ~{D - 1} grass_block')
    lines.append(f'execute at {R} run kill @e[type=item,dx={W - 1},dy={H - 1},dz={D - 1}]')
    lines += rfl_rem
    lines += [f'execute if entity @e[type=marker,tag={rtag},tag={tag}] if data storage gym:undo {{last:"{f}"}} run data remove storage gym:undo last',
              f'kill @e[type=marker,tag={rtag}]',
              'tellraw @a ' + J([{'text': f'[{title}] ', 'color': 'gold'}, {'text': '삭제했습니다. (바닥은 잔디로 채움)', 'color': 'white'}]),
              'playsound minecraft:entity.generic.explode master @a ~ ~ ~ 0.4 1.2']
    out[f'do_remove/{f}'] = lines
    return out


def write_datapack(built):
    """체육관 14종 + 대형 건물 + 클릭 메뉴 + 되돌리기 함수가 든 데이터팩 zip 하나를 만든다."""
    T = (1980, 1, 1, 0, 0, 0)
    files = {}
    J = lambda o: json.dumps(o, ensure_ascii=False)
    files['pack.mcmeta'] = json.dumps({'pack': {'pack_format': 48, 'description': [
        {'text': '포켓몬 관장 체육관 14종 + 리그 + 배틀타워 + 포켓몬센터\n', 'color': 'gold'}, {'text': '/function gym:menu', 'color': 'yellow'}]}},
        ensure_ascii=False, indent=2)
    files['data/minecraft/tags/function/load.json'] = J({'values': ['gym:load']})
    files['data/gym/function/load.mcfunction'] = 'tellraw @a ' + J([
        {'text': '[포켓몬 체육관] ', 'color': 'gold', 'bold': True},
        {'text': '데이터팩을 불러왔습니다. ', 'color': 'white', 'bold': False},
        {'text': '[메뉴 열기]', 'color': 'yellow', 'bold': False, 'underlined': True,
         'clickEvent': {'action': 'run_command', 'value': '/function gym:menu'},
         'hoverEvent': {'action': 'show_text', 'contents': '/function gym:menu'}}]) + '\n'
    undo_btn = lambda f: [{'text': ' [되돌리기]', 'color': 'red', 'underlined': True,
                           'clickEvent': {'action': 'suggest_command', 'value': f'/function gym:undo/{f}'},
                           'hoverEvent': {'action': 'show_text', 'contents': '설치 전 땅으로 되돌립니다. 건물 근처에서 엔터로 실행.'}},
                          {'text': ' [삭제]', 'color': 'dark_red', 'underlined': True,
                           'clickEvent': {'action': 'suggest_command', 'value': f'/function gym:remove/{f}'},
                           'hoverEvent': {'action': 'show_text', 'contents': '건물 자리를 비우고 바닥을 잔디로 채웁니다. 건물 근처에서 엔터로 실행.\n'
                                          f'설치 기록이 없는 예전 건물은 입구 정면 가운데(설치할 때 서 있던 자리)에서 /function gym:remove_here/{f}'}}]
    menu = ['tellraw @s ' + J({'text': '━━━━━ 포켓몬 관장 체육관 ━━━━━', 'color': 'gold', 'bold': True}),
            'tellraw @s ' + J({'text': '[설치]를 누르면 지금 서 있는 곳 바로 앞(남쪽)에 지어집니다. 입구가 나를 향합니다.', 'color': 'gray'}),
            'tellraw @s ' + J({'text': '[되돌리기]는 설치 전 땅으로 복원, [삭제]는 건물 자리를 비우고 잔디로 채웁니다. 건물 근처에서 누르세요.', 'color': 'gray'})]
    funcs = {}
    slot = 0
    order = []
    for no, key, data, size in built:
        f = fname(no, key)
        name, typ, lv, tm = next((n, t, l, m) for nn, k, n, t, l, m, *_ in LEADERS if k == key)
        funcs.update(_placeable_files(J, f, f'{no}번째 체육관 · 관장 {name}', size, [(f'gym:{f}', (0, 0, 0))], -23, slot))   # 예전 데이터팩과 같은 자리(~-23)
        files[f'data/gym/structure/{f}.nbt'] = data
        slot += 1; order.append((no, key, f, size))
        menu.append('tellraw @s ' + J([
            {'text': f'{no:>2}. ', 'color': 'gray'},
            {'text': f'{name}', 'color': 'white', 'bold': True},
            {'text': f' {typ}', 'color': TYPE_COLOR[typ]},
            {'text': f' Lv.{lv} · TM {tm} ', 'color': 'gray'},
            {'text': '[설치]', 'color': 'green', 'underlined': True,
             'clickEvent': {'action': 'run_command', 'value': f'/function gym:place/{f}'},
             'hoverEvent': {'action': 'show_text', 'contents': CONCEPT[key]}}, *undo_btn(f)]))
    menu.append('tellraw @s ' + J({'text': '━━━━━ 포켓몬 리그 · 배틀 시설 ━━━━━', 'color': 'gold', 'bold': True}))
    for no, key, mod, fn, title, desc, hover, LX in BIG:
        if key not in BIG_TILES: continue
        size, tiles = BIG_TILES[key]
        f = fname(no, key)
        structs = [(f'gym:{f}/{x0}_{y0}_{z0}', (x0, y0, z0)) for (x0, y0, z0) in sorted(tiles)]
        funcs.update(_placeable_files(J, f, title, size, structs, LX, slot)); slot += 1
        for (x0, y0, z0), data in tiles.items():
            files[f'data/gym/structure/{f}/{x0}_{y0}_{z0}.nbt'] = data
        menu.append('tellraw @s ' + J([
            {'text': f'{no}. ', 'color': 'gray'}, {'text': title, 'color': 'white', 'bold': True},
            {'text': f' {desc} ', 'color': 'gray'},
            {'text': '[설치]', 'color': 'green', 'underlined': True,
             'clickEvent': {'action': 'run_command', 'value': f'/function gym:place/{f}'},
             'hoverEvent': {'action': 'show_text', 'contents': hover}}, *undo_btn(f)]))
    menu.append('tellraw @s ' + J([{'text': '체육관 14개를 한꺼번에: ', 'color': 'gray'},
        {'text': '[모두 설치]', 'color': 'aqua', 'underlined': True,
         'clickEvent': {'action': 'suggest_command', 'value': '/function gym:all'},
         'hoverEvent': {'action': 'show_text', 'contents': '내 위치에서 남동쪽으로 약 390×110칸을 사용합니다. 엔터로 실행.'}},
        {'text': ' [모두 되돌리기]', 'color': 'red', 'underlined': True,
         'clickEvent': {'action': 'suggest_command', 'value': '/function gym:undo_all'},
         'hoverEvent': {'action': 'show_text', 'contents': '설치했던 체육관 14개를 모두 설치 전 땅으로 되돌립니다. 엔터로 실행.'}}]))
    menu.append('tellraw @s ' + J([{'text': '방금 설치한 것 되돌리기: ', 'color': 'gray'},
        {'text': '[마지막 설치 되돌리기]', 'color': 'red', 'underlined': True,
         'clickEvent': {'action': 'suggest_command', 'value': '/function gym:undo'},
         'hoverEvent': {'action': 'show_text', 'contents': '/function gym:undo · 엔터로 실행.'}}]))
    funcs['menu'] = menu
    # 체육관 14개 한꺼번에: 각 체육관 설치 함수를 자리만 옮겨 실행 (각자 땅 백업 + 되돌리기 가능)
    allf = []
    for i, (no, key, f, size) in enumerate(order):
        dx, dz = (i % ROW) * GAP_X + 23, (i // ROW) * GAP_Z
        allf.append(f'execute positioned ~{dx} ~ ~{dz} run function gym:place/{f}')
    allf.append('data remove storage gym:undo last')
    funcs['all'] = allf
    funcs['undo_all'] = [f'execute if entity @e[type=marker,tag=gk_{f}] run function gym:undo/{f}' for _, _, f, _ in order] + \
                        ['tellraw @s ' + J({'text': '[포켓몬 체육관] 설치 기록이 있는 체육관을 모두 되돌리는 중...', 'color': 'gold'})]
    # 마지막 설치 되돌리기
    allkeys = [f for _, _, f, _ in order] + [fname(no, key) for no, key, *_ in BIG if key in BIG_TILES]
    funcs['undo'] = ['execute unless data storage gym:undo last run return run tellraw @s ' +
                     J({'text': '[포켓몬 체육관] 되돌릴 마지막 설치 기록이 없습니다. 메뉴에서 건물별 [되돌리기]를 쓰세요.', 'color': 'red'})] + \
                    [f'execute if data storage gym:undo {{last:"{f}"}} run return run function gym:undo/{f}' for f in allkeys]
    for k, v in funcs.items():
        files[f'data/gym/function/{k}.mcfunction'] = '\n'.join(v) + '\n'
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        for path in sorted(files):
            d = files[path]
            z.writestr(zipfile.ZipInfo(path, T), d.encode() if isinstance(d, str) else d, zipfile.ZIP_DEFLATED)
    open(os.path.join(OUT, 'leader_gyms_datapack.zip'), 'wb').write(buf.getvalue())


def build(keys=None, grid=None):
    os.makedirs(OUT, exist_ok=True)
    dump = {}
    built = []
    for no, key, name, typ, lv, tm, mod, fn in LEADERS:
        if keys and key not in keys: continue
        L = dict(no=no, name=name, type=typ, lv=lv, tm=tm)
        g = getattr(importlib.import_module(mod), fn)(L)
        g.finish()
        data = g.nbt()
        path = os.path.join(OUT, fname(no, key) + '.nbt')
        open(path, 'wb').write(data)
        built.append((no, key, data, (g.W, g.H, g.D)))
        print(f'{fname(no, key)}: {g.W}x{g.H}x{g.D}, blocks={len(g.g)}, ents={len(g.ents)}, {len(data)//1024}KB')
        if grid is not None: dump[fname(no, key)] = dict(size=[g.W, g.H, g.D], cells=g.dump(), cut=getattr(g, 'cut', 12))
    import shutil
    for no, key, mod, fn, *_ in BIG:
        if keys and key not in keys: continue
        g = getattr(importlib.import_module(mod), fn)(); g.finish()
        tiles = g.tiles()
        BIG_TILES[key] = ((g.W, g.H, g.D), tiles)
        tdir = os.path.join(OUT, fname(no, key))
        shutil.rmtree(tdir, ignore_errors=True); os.makedirs(tdir)
        for (x0, y0, z0), data in tiles.items():
            open(os.path.join(tdir, f'{x0}_{y0}_{z0}.nbt'), 'wb').write(data)
        print(f'{fname(no, key)}: {g.W}x{g.H}x{g.D}, blocks={len(g.g)}, tiles={len(tiles)}, {sum(map(len, tiles.values()))//1024}KB')
        if grid is not None: dump[fname(no, key)] = dict(size=[g.W, g.H, g.D], cells=g.dump(), cut=g.cut)
    if not keys:
        write_datapack(built)
    if grid: json.dump(dump, open(grid, 'w'))


if __name__ == '__main__':
    args = sys.argv[1:]
    grid = None
    if '--grid' in args:
        i = args.index('--grid'); grid = args[i + 1]; del args[i:i + 2]
    build(args or None, grid)
