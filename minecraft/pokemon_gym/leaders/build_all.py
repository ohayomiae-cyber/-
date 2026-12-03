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
    (11, 'karne', '카르네', '페어리', 85, '문포스', 'gyms_3', 'karne'),
    (12, 'ryuong', '류옹', '얼음', 90, '냉동빔', 'gyms_4', 'ryuong'),
    (13, 'mokho', '목호', '드래곤', 95, '용성군', 'gyms_5', 'mokho'),
    (14, 'guzma', '구즈마', '벌레', 100, '유턴', 'gyms_4', 'guzma'),
]


def fname(no, key):
    return f'{no:02d}_{key}'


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
    if not keys:
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
            z.writestr(zipfile.ZipInfo('pack.mcmeta', (1980, 1, 1, 0, 0, 0)), json.dumps({'pack': {'pack_format': 48, 'description': '포켓몬 관장 체육관 14종 (/place template gym:<이름>)'}}, ensure_ascii=False, indent=2))
            for no, key, data in built:
                z.writestr(zipfile.ZipInfo(f'data/gym/structure/{fname(no, key)}.nbt', (1980, 1, 1, 0, 0, 0)), data, zipfile.ZIP_DEFLATED)
        open(os.path.join(OUT, 'leader_gyms_datapack.zip'), 'wb').write(buf.getvalue())
    if grid: json.dump(dump, open(grid, 'w'))


if __name__ == '__main__':
    args = sys.argv[1:]
    grid = None
    if '--grid' in args:
        i = args.index('--grid'); grid = args[i + 1]; del args[i:i + 2]
    build(args or None, grid)
