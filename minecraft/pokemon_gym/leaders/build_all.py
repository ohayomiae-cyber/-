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


def write_datapack(built):
    """체육관 14종 + 클릭 메뉴 함수가 든 데이터팩 zip 하나를 만든다."""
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
    menu = ['tellraw @s ' + J({'text': '━━━━━ 포켓몬 관장 체육관 ━━━━━', 'color': 'gold', 'bold': True}),
            'tellraw @s ' + J({'text': '[설치]를 누르면 지금 서 있는 곳 바로 앞(남쪽)에 지어집니다. 입구가 나를 향합니다.', 'color': 'gray'})]
    for no, key, name, typ, lv, tm, mod, fn in LEADERS:
        f = fname(no, key)
        files[f'data/gym/function/place/{f}.mcfunction'] = '\n'.join([
            f'place template gym:{f} ~-23 ~-1 ~2',
            'tellraw @s ' + J([{'text': '[포켓몬 체육관] ', 'color': 'gold'},
                               {'text': f'{no}번째 체육관 · 관장 {name} ({typ}) 설치 완료', 'color': 'white'}]),
            'playsound minecraft:block.anvil.use master @s ~ ~ ~ 0.6 1.4']) + '\n'
        menu.append('tellraw @s ' + J([
            {'text': f'{no:>2}. ', 'color': 'gray'},
            {'text': f'{name}', 'color': 'white', 'bold': True},
            {'text': f' {typ}', 'color': TYPE_COLOR[typ]},
            {'text': f' Lv.{lv} · TM {tm} ', 'color': 'gray'},
            {'text': '[설치]', 'color': 'green', 'underlined': True,
             'clickEvent': {'action': 'run_command', 'value': f'/function gym:place/{f}'},
             'hoverEvent': {'action': 'show_text', 'contents': CONCEPT[key]}}]))
    menu.append('tellraw @s ' + J({'text': '━━━━━ 포켓몬 리그 · 배틀 시설 ━━━━━', 'color': 'gold', 'bold': True}))
    for no, key, mod, fn, title, desc, hover, LX in BIG:
        if key not in BIG_TILES: continue
        (BW, BH, BD), tiles = BIG_TILES[key]
        lf, tag, LZ = fname(no, key), f'gym_{key}_origin', 2
        files[f'data/gym/function/place/{lf}.mcfunction'] = '\n'.join([
            f'kill @e[type=marker,tag={tag}]',
            f'summon marker ~ ~ ~ {{Tags:["{tag}"]}}',
            f'forceload add ~{LX} ~{LZ} ~{LX + BW} ~{LZ + BD}',
            'tellraw @s ' + J({'text': f'[{title}] 주변을 불러오는 중... 2초 뒤 설치합니다.', 'color': 'gold'}),
            f'schedule function gym:big_place/{key} 2s']) + '\n'
        lines = []
        for (x0, y0, z0) in sorted(tiles):
            lines.append(f'execute at @e[type=marker,tag={tag},limit=1] run place template gym:{lf}/{x0}_{y0}_{z0} '
                         f'~{LX + x0} ~{y0 - 1} ~{LZ + z0}')
        lines += [f'execute at @e[type=marker,tag={tag},limit=1] run forceload remove ~{LX} ~{LZ} ~{LX + BW} ~{LZ + BD}',
                  f'kill @e[type=marker,tag={tag}]',
                  'tellraw @a ' + J([{'text': f'[{title}] ', 'color': 'gold'}, {'text': f'설치 완료 ({hover})', 'color': 'white'}]),
                  'playsound minecraft:ui.toast.challenge_complete master @a ~ ~ ~ 0.8 1']
        files[f'data/gym/function/big_place/{key}.mcfunction'] = '\n'.join(lines) + '\n'
        for (x0, y0, z0), data in tiles.items():
            files[f'data/gym/structure/{lf}/{x0}_{y0}_{z0}.nbt'] = data
        menu.append('tellraw @s ' + J([
            {'text': f'{no}. ', 'color': 'gray'}, {'text': title, 'color': 'white', 'bold': True},
            {'text': f' {desc} ', 'color': 'gray'},
            {'text': '[설치]', 'color': 'green', 'underlined': True,
             'clickEvent': {'action': 'run_command', 'value': f'/function gym:place/{lf}'},
             'hoverEvent': {'action': 'show_text', 'contents': hover}}]))
    menu.append('tellraw @s ' + J([{'text': '체육관 14개를 한꺼번에: ', 'color': 'gray'},
        {'text': '[모두 설치]', 'color': 'aqua', 'underlined': True,
         'clickEvent': {'action': 'suggest_command', 'value': '/function gym:all'},
         'hoverEvent': {'action': 'show_text', 'contents': '내 위치에서 남동쪽으로 약 390×110칸을 사용합니다. 엔터로 실행.'}}]))
    files['data/gym/function/menu.mcfunction'] = '\n'.join(menu) + '\n'
    # 전체 설치: 기준점 표시 → 청크 강제 로드 → 3초 뒤 설치 → 강제 로드 해제
    files['data/gym/function/all.mcfunction'] = '\n'.join([
        'kill @e[type=marker,tag=gym_origin]',
        'summon marker ~ ~ ~ {Tags:["gym_origin"]}',
        f'forceload add ~ ~ ~{GAP_X * ROW} ~{GAP_Z * 2}',
        'tellraw @s ' + J({'text': '[포켓몬 체육관] 주변을 불러오는 중... 3초 뒤 14개를 설치합니다.', 'color': 'gold'}),
        'schedule function gym:all_place 3s']) + '\n'
    lines = []
    for i, (no, key, *_rest) in enumerate(LEADERS):
        dx, dz = (i % ROW) * GAP_X, (i // ROW) * GAP_Z
        lines.append(f'execute at @e[type=marker,tag=gym_origin,limit=1] run place template gym:{fname(no, key)} ~{dx} ~-1 ~{dz + 2}')
    lines += [f'execute at @e[type=marker,tag=gym_origin,limit=1] run forceload remove ~ ~ ~{GAP_X * ROW} ~{GAP_Z * 2}',
              'kill @e[type=marker,tag=gym_origin]',
              'tellraw @a ' + J({'text': '[포켓몬 체육관] 14개 체육관 설치 완료!', 'color': 'gold'})]
    files['data/gym/function/all_place.mcfunction'] = '\n'.join(lines) + '\n'
    for no, key, data in built:
        files[f'data/gym/structure/{fname(no, key)}.nbt'] = data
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
        built.append((no, key, data))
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
