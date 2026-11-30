# -*- coding: utf-8 -*-
"""명세서 06부 전투표(data/battles_source.json) -> Essentials v21.1 PBS/trainers_sao.txt
그리고 플러그인용 전투 메타데이터(Plugins/.../005_Data_Battles.rb)를 만든다.

사용법 (sword_and_oath/tools 에서):
  SAO_POKEAPI=<PokeAPI csv 폴더> SAO_ESS_PBS=<Essentials v21.1 PBS 폴더> python3 gen_trainers.py
"""
import json, re, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from names import lookup

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SRC = json.load(open(os.path.join(ROOT, 'data', 'battles_source.json'), encoding='utf-8'))

# ---------------------------------------------------------------------------
# 창작 개체·리전폼(명세서 † / ‡) -> (종 ID, 폼 번호)
# ---------------------------------------------------------------------------
FAKE_SPECIES = {
    '윽우지 진화체 [창작]':          ('SAO_CRAMORANT_EVO', 0),
    '순백모카 [창작]':               ('SAO_SUNBAEKMOCHA', 0),
    '감옥 모래성이당 [창작]':         ('PALOSSAND', 1),
    '요테리 리전폼 [창작]':           ('LILLIPUP', 1),
    '배우르 진화체 [창작]':           ('SAO_DUBWOOL_EVO', 0),
    '바랜드 리전폼 [창작]':           ('STOUTLAND', 1),
    '고대 가라르 크레베이스 [창작]':   ('AVALUGG', 1),
    '고대 가라르 킬가르도 [창작]':     ('AEGISLASH', 2),
    '고대 가라르 견고라스 [창작]':     ('TYRANTRUM', 1),
    '돌헨진 진화체 [창작]':           ('SAO_STONJOURNER_EVO', 0),
    '고대 칼로스 무장조 [창작]':       ('SKARMORY', 1),
    '고대 칼로스 샹델라 [창작]':       ('CHANDELURE', 1),
    '고대 칼로스 골루그 [창작]':       ('GOLURK', 1),
    '드라피독스 [창작]':             ('SAO_DRAPIDOGS', 0),
    '영원의 꽃 플라엣테':            ('FLOETTE', 5),
    '날쌩마 가라르폼':               ('PONYTA_GALAR_PLACEHOLDER', 0),  # 아래에서 RAPIDASH,1 로 교체
}
SPECIAL_SPECIES = {'날쌩마 가라르폼': ('RAPIDASH', 1), '날쌩마': ('RAPIDASH', 0)}
FAKE_MOVES = {'함포사격': 'SAOCANNONBARRAGE', '홀리실드': 'SAOHOLYSHIELD'}
FAKE_ABILITIES = {'배틀스위치 변형': 'SAOSTANCEVARIANT'}
# Gen 9 / 레전드 아르세우스 데이터: v21.1 기본 PBS에 없으므로 PBS/*_sao_gen9.txt 로 보충한다.
GEN9 = {
    'species': {'다투곰': 'URSALUNA', '대도각참': 'KINGAMBIT', '카디나르마': 'ARMAROUGE', '키키링': 'FARIGIRAF'},
    'move': {'도각참': 'KOWTOWCLEAVE', '들이받기': 'HEADLONGRUSH', '아머캐논': 'ARMORCANNON'},
    'ability': {'예리함': 'SHARPNESS', '총대장': 'SUPREMEOVERLORD', '테일아머': 'ARMORTAIL'},
}

# ---------------------------------------------------------------------------
# 전투 메타데이터: 파싱된 표 제목 -> 구현 ID와 진행 정보
#   type: 트레이너 타입 / name: 표시 이름 / chapter / ace: 에이스 레벨
#   status: confirmed(확정 순서·에이스) | provisional(잠정) | optional(선택전)
#   lose: retry(패배 시 회복 후 재도전 선택) — 원문 미정이므로 프로토타입 정책
# ---------------------------------------------------------------------------
META = [
    # 제목(부분 일치),                     id,                 type,            name,      chapter, status
    ('로언 애시포드 1부 첫 대결',           'ROWAN_P1_FIRST',     'SAO_ROWAN1',    '로언',     1, 'confirmed'),
    ('로언 애시포드 1부 원정 중',           'ROWAN_P1_EXPEDITION','SAO_ROWAN1',    '로언',     1, 'confirmed'),
    ('로언 애시포드 2부 탈옥 직후',         'ROWAN_P2_ESCAPE',    'SAO_ROWAN2',    '로언',     2, 'confirmed'),
    ('로언 애시포드 2부 추격전 선택',       'ROWAN_P2_CHASE',     'SAO_ROWAN2',    '로언',     2, 'optional'),
    ('로언 애시포드 2부 증인 보호',         'ROWAN_P2_WITNESS',   'SAO_ROWAN2',    '로언',     2, 'confirmed'),
    ('뤼시앵 드 발루아 1부 사라 성채',      'LUCIEN_P1_SARA',     'SAO_LUCIEN',    '뤼시앵',   1, 'confirmed'),
    ('뤼시앵 드 발루아 3부 사절단 출발 전', 'LUCIEN_P3_TRAINING', 'SAO_LUCIEN',    '뤼시앵',   3, 'confirmed'),
    ('개러스 솔트미어 1부 출정 시험',       'GARRETH_P1_TEST',    'SAO_GARRETH',   '개러스',   1, 'confirmed'),
    ('개러스 솔트미어 2부 바우 재대결',     'GARRETH_P2_BAU',     'SAO_GARRETH',   '개러스',   2, 'confirmed'),
    ('엘리너 휘트필드 2부 터프 영지',       'ELEANOR_P2_TURFF',   'SAO_ELEANOR',   '엘리너',   2, 'confirmed'),
    ('세드릭 콜드웰 2부 엔진 영지',         'CEDRIC_P2_ENGINE',   'SAO_CEDRIC',    '세드릭',   2, 'confirmed'),
    ('베아트리스 펜윅 2부 폐쇄 연구 시설',  'BEATRICE_P2_LAB',    'SAO_BEATRICE',  '베아트리스', 2, 'confirmed'),
    ('로웨나 손브룩 2부 래터럴 성채',       'ROWENA_P2_LATERAL',  'SAO_ROWENA',    '로웨나',   2, 'confirmed'),
    ('알리스터 프로스트펠 2부 북부 방어선', 'ALISTAIR_P2_NORTH',  'SAO_ALISTAIR',  '알리스터', 2, 'confirmed'),
    ('휴고 펜브리지 2부 감옥 탈출',         'HUGO_P2_PRISON',     'SAO_HUGO',      '휴고',     2, 'confirmed'),
    ('애드먼드 애시필드 1부 첫 시험',       'EDMUND_P1_TEST',     'SAO_EDMUND',    '애드먼드', 1, 'confirmed'),
    ('애드먼드 애시필드 최종장 사천왕 4',   'EDMUND_FINAL',       'SAO_EDMUND',    '애드먼드', 4, 'confirmed'),
    ('브라이오니 레드메인 최종장 사천왕 1', 'BRIONY_FINAL',       'SAO_BRIONY',    '브라이오니', 4, 'confirmed'),
    ('비비언 실버미어 최종장 사천왕 2',     'VIVIAN_FINAL',       'SAO_VIVIAN',    '비비언',   4, 'confirmed'),
    ('랜들 블랙손 최종장 사천왕 3',         'RANDALL_FINAL',      'SAO_RANDALL',   '랜들',     4, 'confirmed'),
    ('오스윈 크라운워드 최종장 가라르 왕전', 'OSWIN_FINAL',        'SAO_OSWIN',     '오스윈',   4, 'confirmed'),
    ('아르망 드 벨로슈 1부 삼채 상륙',      'ARMAND_P1_SANCHAE',  'SAO_ARMAND',    '아르망',   1, 'confirmed'),
    ('아르망 드 벨로슈 3부 상륙 후 선택',   'ARMAND_P3_OPTIONAL', 'SAO_ARMAND',    '아르망',   3, 'optional'),
    ('엘로이즈 드 몽클레르 1부 비익 고지',  'ELOISE_P1_BIIK',     'SAO_ELOISE',    '엘로이즈', 1, 'confirmed'),
    ('엘로이즈 드 몽클레르 3부 선택 재대결','ELOISE_P3_OPTIONAL', 'SAO_ELOISE',    '엘로이즈', 3, 'optional'),
    ('고티에 드 모르네 1부 고목내 고성',    'GAUTIER_P1_CASTLE',  'SAO_GAUTIER',   '고티에',   1, 'confirmed'),
    ('고티에 드 모르네 3부 선택 재대결',    'GAUTIER_P3_OPTIONAL','SAO_GAUTIER',   '고티에',   3, 'optional'),
    ('실뱅 드 모르벨 1부 성 기록실',        'SYLVAIN_P1_ARCHIVE', 'SAO_SYLVAIN',   '실뱅',     1, 'confirmed'),
    ('아스터 아바이스 1부 최종 성채',       'ABYSS_P1_CASTLE',    'SAO_ABYSS',     '아바이스', 1, 'confirmed'),
    ('아스터 아바이스 3부 2차전 잠정 편성', 'ABYSS_P3_MANOR',     'SAO_ABYSS',     '아바이스', 3, 'provisional'),
    ('아스터 제피르와 AZ 3부 아스터 제피르 1차전', 'ZEPHYR_P3_FIRST', 'SAO_ZEPHYR', '아스터 제피르', 3, 'confirmed'),
    ('아스터 제피르와 AZ 3부 2차전',        'AZ_P3_SECOND',       'SAO_AZ',        'AZ',       3, 'confirmed'),
    ('메리온 골드윅',                       'MERION_HIDDEN',      'SAO_MERION',    '메리온',   0, 'provisional'),
]
# 표 제목이 다른 문단 제목으로 잡힌 표(첫 줄 번호) -> 메타 제목
BY_LINE = {1271: '로언 애시포드 1부 첫 대결', 3369: '메리온 골드윅'}

# 승리 시 상대 대사(LoseText). 원문 대사가 있는 경우 원문, 없으면 짧은 중립 대사(교체 가능).
LOSE_TEXT = {
    'ROWAN_P1_FIRST': '……다음엔 내가 이긴다.',
    'ROWAN_P1_EXPEDITION': '판단이 빨라졌군. 인정한다.',
    'ROWAN_P2_ESCAPE': '……부하들의 상태부터 확인하겠다. 다음 추격로는 정해져 있다.',
    'ROWAN_P2_CHASE': '이번에도 놓쳤군. 하지만 명령은 끝나지 않았다.',
    'ROWAN_P2_WITNESS': '……전령을 직접 심문하겠다. 문서와 날짜를 대조하지.',
    'LUCIEN_P1_SARA': '……네가 받은 명령, 내가 받은 명령과 다르군.',
    'LUCIEN_P3_TRAINING': '준비는 끝났다. 원정에서도 이렇게 싸워 주십시오.',
    'GARRETH_P1_TEST': '좋아, 합격이다! 배에 오를 자격이 있군.',
    'GARRETH_P2_BAU': '항구의 기록을 보여 주지. 따라오게.',
    'EDMUND_P1_TEST': '열매와 방어의 의미를 잊지 마라.',
    'EDMUND_FINAL': '가거라. 이제 폐하를 뵈어라.',
    'OSWIN_FINAL': '그대가 이겼다고 해서, 죽은 이들이 돌아오는 것은 아니다.',
    'SYLVAIN_P1_ARCHIVE': '……시간은 충분히 벌었습니다.',
    'MERION_HIDDEN': '하하, 졌네. 좋아, 특별한 물건을 보여 주지.',
}

STARTER_LINES = ['FROAKIE', 'SCORBUNNY', 'TREECKO']       # 표의 행 순서
# 플레이어 선택 -> 로언이 쓰는 계열 (명세서 확정)
RIVAL_FOR = {'FROAKIE': 'TREECKO', 'SCORBUNNY': 'FROAKIE', 'TREECKO': 'SCORBUNNY'}
STARTER_FAMILY = {'FROAKIE': ['FROAKIE', 'FROGADIER', 'GRENINJA'],
                  'SCORBUNNY': ['SCORBUNNY', 'RABOOT', 'CINDERACE'],
                  'TREECKO': ['TREECKO', 'GROVYLE', 'SCEPTILE']}

problems = []

def conv(kind, name):
    name = name.strip()
    if name in ('없음', ''):
        return None
    base = re.sub(r'\s*제안$', '', name)
    if kind == 'move' and base in FAKE_MOVES: return FAKE_MOVES[base]
    if kind == 'ability' and base in FAKE_ABILITIES: return FAKE_ABILITIES[base]
    if base in GEN9.get(kind, {}): return GEN9[kind][base]
    en, eid = lookup(kind, base)
    if not eid:
        problems.append(f'{kind}: {name} -> {en}')
        return 'UNKNOWN_' + kind.upper()
    return eid

def species_of(name):
    if name in SPECIAL_SPECIES: return SPECIAL_SPECIES[name]
    if name in FAKE_SPECIES: return FAKE_SPECIES[name]
    if name in GEN9['species']: return (GEN9['species'][name], 0)
    return (conv('species', name), 0)

def row_to_pkmn(r):
    first, second = r['first'], r['second']
    sp_name = first[0]
    ability = first[1] if len(first) > 1 else ''
    moves = []
    for part in first[2:3] + second[1:2]:
        if '/' not in part:   # 첫 대결(기술 2개)의 둘째 줄은 역할 설명 칸
            continue
        moves += [m.strip() for m in part.split('/') if m.strip()]
    item = second[0] if second else ''
    sid, form = species_of(sp_name)
    return {
        'source_name': sp_name, 'species': sid, 'form': form, 'level': r['level'],
        'ability': conv('ability', ability), 'item': conv('item', item),
        'moves': [conv('move', m) for m in moves][:4],
        'ace': '★' in r['marks'], 'gmax': '◆' in r['marks'], 'gmax_candidate': '◇' in r['marks'],
        'creative': '[창작]' in sp_name,
    }

def meta_for(b):
    title = BY_LINE.get(b['line']) or b['context'][0]
    for m in META:
        if title.startswith(m[0]) or m[0] in title:
            return m
    raise SystemExit('메타데이터 없음: %s (line %d)' % (title, b['line']))

battles = []
for b in SRC:
    m = meta_for(b)
    party = [row_to_pkmn(r) for r in b['rows']]
    if m[1].startswith('ROWAN'):
        # 스타팅 3행은 플레이어 선택 분기. 버전 0/1/2 = 플레이어 FROAKIE/SCORBUNNY/TREECKO
        common = [p for p in party if not any(p['species'] in fam for fam in STARTER_FAMILY.values())]
        starters = {}
        for p in party:
            for line, fam in STARTER_FAMILY.items():
                if p['species'] in fam: starters[line] = p
        for v, player_choice in enumerate(STARTER_LINES):
            rival = RIVAL_FOR[player_choice]
            battles.append(dict(id=m[1], type=m[2], name=m[3], chapter=m[4], status=m[5],
                                branch=player_choice, party=common + [starters[rival]]))
    else:
        battles.append(dict(id=m[1], type=m[2], name=m[3], chapter=m[4], status=m[5], branch=None, party=party))

# 버전 번호 배정: (type,name) 별로 순서대로
ver = {}
for b in battles:
    key = (b['type'], b['name'])
    b['version'] = ver.get(key, 0)
    ver[key] = b['version'] + 1

# ---------------------------------------------------------------------------
out = []
out.append('# 레전드 소드 엔드 오스 - 트레이너 편성 (자동 생성: tools/gen_trainers.py)')
out.append('# 원본: 통합 개발 명세서 06부 전투표(11월 11일 추천 세트). 기술·특성·도구는 "추천" 상태 그대로.')
out.append('# 창작 개체(†/‡)의 종족값·타입은 pokemon_sao.txt / pokemon_forms_sao.txt 의 임시값을 사용한다.')
for b in battles:
    out.append('#-------------------------------')
    tag = f"{b['id']}" + (f" / 플레이어 스타팅 {b['branch']}" if b['branch'] else '') + f" / 상태: {b['status']}"
    out.append(f"# {tag}")
    out.append(f"[{b['type']},{b['name']},{b['version']}]")
    out.append('LoseText = ' + LOSE_TEXT.get(b['id'], '...잘 싸웠다.'))
    for p in b['party']:
        out.append(f"Pokemon = {p['species']},{p['level']}")
        if p['form']: out.append(f"    Form = {p['form']}")
        if p['moves']: out.append(f"    Moves = {','.join(p['moves'])}")
        if p['ability']: out.append(f"    Ability = {p['ability']}")
        if p['item']: out.append(f"    Item = {p['item']}")
        note = []
        if p['ace']: note.append('★에이스')
        if p['gmax']: note.append('◆거다이맥스')
        if p['gmax_candidate']: note.append('◇거다이맥스 후보')
        if p['creative']: note.append('창작:' + p['source_name'])
        if note: out[-1] += '   # ' + ' '.join(note)
open(os.path.join(ROOT, 'PBS', 'trainers_sao.txt'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')

# ---------------------------------------------------------------------------
# 플러그인용 메타데이터 (Ruby)
rb = ['# 자동 생성 파일 (tools/gen_trainers.py). 직접 고치지 말고 생성기를 수정한다.',
      'module SAO', '  # id => [{type:, name:, version:, branch:, chapter:, status:, gmax_index:, ace_level:}]',
      '  BATTLES = {']
by_id = {}
for b in battles:
    by_id.setdefault(b['id'], []).append(b)
for bid, lst in by_id.items():
    rb.append(f'    :{bid} => [')
    for b in lst:
        gi = next((i for i, p in enumerate(b['party']) if p['gmax']), None)
        ci = next((i for i, p in enumerate(b['party']) if p['gmax_candidate']), None)
        ace = max(p['level'] for p in b['party'])
        rb.append('      { type: :%s, name: "%s", version: %d, branch: %s, chapter: %d, status: :%s, gmax_index: %s, gmax_candidate_index: %s, ace_level: %d },'
                  % (b['type'], b['name'], b['version'], (':' + b['branch']) if b['branch'] else 'nil',
                     b['chapter'], b['status'], 'nil' if gi is None else gi, 'nil' if ci is None else ci, ace))
    rb.append('    ],')
rb += ['  }', 'end', '']
open(os.path.join(ROOT, 'Plugins', 'Sword and Oath', '005_Data_Battles.rb'), 'w', encoding='utf-8').write('\n'.join(rb))

json.dump(battles, open(os.path.join(ROOT, 'data', 'trainer_battles.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(battles), 'trainer entries')
if problems:
    print('변환 실패 항목:'); [print('  ', p) for p in sorted(set(problems))]
