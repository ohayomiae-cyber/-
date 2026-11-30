# -*- coding: utf-8 -*-
"""Essentials v21.1 의 Text_english_core 를 바탕으로 Text_korean_core 를 만든다.
포켓몬·기술·특성·도구·타입 이름과 설명, 도감 설명, 분류를 PokeAPI 한국어 데이터로 채운다.
번역이 없는 줄은 영어 원문을 유지한다(SCRIPT_TEXTS 등 UI 문구는 대상 외).

사용법:
  SAO_POKEAPI=<PokeAPI csv 폴더> SAO_ESS=<Essentials v21.1 루트> python3 gen_korean_text.py
"""
import csv, os, re, sys
csv.field_size_limit(10**8)
sys.path.insert(0, os.path.dirname(__file__))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
API = os.environ.get('SAO_POKEAPI', 'pokeapi')
ESS = os.environ.get('SAO_ESS', '../../maruno17/pokemon-essentials')
KO, EN = '3', '9'

def rows(name):
    return csv.DictReader(open(os.path.join(API, name + '.csv'), encoding='utf-8'))

def clean(t):
    t = t.replace('­\n', '').replace('­', '').replace('\f', ' ').replace('\n', ' ')
    return re.sub(r'\s+', ' ', t).strip()

def name_map(csvname, idcol, langcol='local_language_id', extra=None):
    ko, en, ko_extra, en_extra = {}, {}, {}, {}
    for r in rows(csvname):
        if r[langcol] == KO:
            ko.setdefault(r[idcol], r['name'])
            if extra: ko_extra.setdefault(r[idcol], r[extra])
        elif r[langcol] == EN:
            en.setdefault(r[idcol], r['name'])
            if extra: en_extra.setdefault(r[idcol], r[extra])
    m = {en[i]: ko[i] for i in ko if i in en}
    mx = {en_extra[i]: ko_extra[i] for i in ko_extra if i in en_extra and ko_extra[i]} if extra else {}
    return m, mx

def flavor_map(csvname, idcol, groupcol):
    """같은 ID의 영어 설명 '전부'를 가장 최근 한국어 설명에 연결한다."""
    ko, en = {}, {}
    for r in rows(csvname):
        g = int(r[groupcol])
        if r['language_id'] == KO:
            if r[idcol] not in ko or g >= ko[r[idcol]][0]: ko[r[idcol]] = (g, clean(r['flavor_text']))
        elif r['language_id'] == EN:
            en.setdefault(r[idcol], []).append(clean(r['flavor_text']))
    return ko, en

def norm(s): return re.sub(r'[^a-z0-9]', '', s.lower().replace('é', 'e'))

species, genus = name_map('pokemon_species_names', 'pokemon_species_id', extra='genus')
moves, _ = name_map('move_names', 'move_id')
abilities, _ = name_map('ability_names', 'ability_id')
items, _ = name_map('item_names', 'item_id')
types, _ = name_map('type_names', 'type_id')
NAME_TABLES = {'SPECIES_NAMES': species, 'MOVE_NAMES': moves, 'ABILITY_NAMES': abilities,
               'ITEM_NAMES': items, 'ITEM_NAME_PLURALS': items, 'TYPE_NAMES': types,
               'SPECIES_CATEGORIES': {k.replace(' Pokémon', ''): v.replace('포켓몬', '').strip() for k, v in genus.items()}}
# 영어 이름 -> 한국어 설명 (Essentials 설명문은 PokeAPI 영어 원문과 다를 수 있어 '이름'으로 연결한다)
def desc_by_name(csvname, idcol, groupcol, names_csv, names_id):
    ko, _ = flavor_map(csvname, idcol, groupcol)
    en_name = {}
    for r in rows(names_csv):
        if r['local_language_id'] == EN: en_name.setdefault(r[names_id], r['name'])
    return {norm(en_name[i]): t for i, (g, t) in ko.items() if i in en_name}

MOVE_DESC = desc_by_name('move_flavor_text', 'move_id', 'version_group_id', 'move_names', 'move_id')
ABIL_DESC = desc_by_name('ability_flavor_text', 'ability_id', 'version_group_id', 'ability_names', 'ability_id')
ITEM_DESC = desc_by_name('item_flavor_text', 'item_id', 'version_group_id', 'item_names', 'item_id')
DEX_DESC = desc_by_name('pokemon_species_flavor_text', 'species_id', 'version_id', 'pokemon_species_names', 'pokemon_species_id')

# PBS 에서 (설명문 -> 이름) 역참조
def pbs_desc_owner(fname, key):
    owner = {}; cur_name = None
    for line in open(os.path.join(ESS, 'PBS', fname), encoding='utf-8-sig'):
        line = line.rstrip('\n')
        if line.startswith('['): cur_name = None
        m = re.match(r'^Name\s*=\s*(.*)$', line)
        if m: cur_name = m.group(1)
        m = re.match(r'^%s\s*=\s*(.*)$' % key, line)
        if m and cur_name: owner.setdefault(m.group(1).strip(), cur_name)
    return owner
DESC_TABLES = {
    'MOVE_DESCRIPTIONS': (pbs_desc_owner('moves.txt', 'Description'), MOVE_DESC),
    'ABILITY_DESCRIPTIONS': (pbs_desc_owner('abilities.txt', 'Description'), ABIL_DESC),
    'ITEM_DESCRIPTIONS': (pbs_desc_owner('items.txt', 'Description'), ITEM_DESC),
    'POKEDEX_ENTRIES': (pbs_desc_owner('pokemon.txt', 'Pokedex'), DEX_DESC),
}

# 복수형 도구 이름: PBS 의 NamePlural -> Name -> 한국어
_plural = {}; _nm = None
for line in open(os.path.join(ESS, 'PBS', 'items.txt'), encoding='utf-8-sig'):
    m = re.match(r'^Name\s*=\s*(.*)$', line.strip())
    if m: _nm = m.group(1)
    m = re.match(r'^NamePlural\s*=\s*(.*)$', line.strip())
    if m and _nm and _nm in items: _plural[m.group(1)] = items[_nm]
NAME_TABLES['ITEM_NAME_PLURALS'] = dict(items, **_plural)
# 트레이너 타입(기본 Essentials 샘플용) 일부 한국어화
NAME_TABLES['TRAINER_TYPE_NAMES'] = {
    'Pokémon Trainer': '포켓몬 트레이너', 'Rival': '라이벌', 'Aroma Lady': '아로마아가씨', 'Beauty': '아가씨',
    'Biker': '폭주족', 'Bird Keeper': '새조련사', 'Bug Catcher': '곤충채집소년', 'Burglar': '도둑',
    'Channeler': '기도사', 'Cue Ball': '빡빡이', 'Engineer': '엔지니어', 'Fisherman': '낚시꾼',
    'Gambler': '갬블러', 'Gentleman': '신사', 'Hiker': '등산가', 'Juggler': '저글러', 'Lady': '아가씨',
    'Painter': '화가', 'Poké Maniac': '포켓몬 마니아', 'Psychic': '초능력자', 'Rocker': '로커',
    'Ruin Maniac': '유적 마니아', 'Sailor': '뱃사람', 'Scientist': '과학자', 'Super Nerd': '괴짜',
    'Tamer': '조련사', 'Black Belt': '태권왕', 'Crush Girl': '격투소녀', 'Camper': '캠프보이',
    'Picnicker': '피크닉걸', 'Cool Trainer': '엘리트트레이너', 'Youngster': '반바지 꼬마', 'Lass': '짧은치마',
    'Swimmer': '수영팬티 소년', 'Gym Leader': '체육관 관장', 'Elite Four': '사천왕', 'Champion': '챔피언',
    'Team Rocket': '로켓단', 'Pokémon Ranger': '포켓몬 레인저', 'Twins': '쌍둥이', 'Young Couple': '젊은 부부',
    'Sis and Bro': '오누이', 'Leader': '관장', 'Cool Couple': '엘리트 커플', 'Sr. and Jr.': '선배와 후배',
}

src_dir = os.path.join(ESS, 'Text_english_core')
dst_dir = os.path.join(ROOT, 'Text_korean_core')
os.makedirs(dst_dir, exist_ok=True)
stats = {}
for fname in sorted(os.listdir(src_dir)):
    section = fname[:-4]
    lines = open(os.path.join(src_dir, fname), encoding='utf-8-sig').read().split('\n')
    out, done, total = [], 0, 0
    i = 0
    header_end = next(k for k, l in enumerate(lines) if l.startswith('['))
    out = lines[:header_end + 1]
    body = lines[header_end + 1:]
    k = 0
    while k + 1 < len(body):
        orig, trans = body[k], body[k + 1]
        if orig == '' and trans == '':
            k += 1; continue
        total += 1
        new = None
        if section in NAME_TABLES:
            new = NAME_TABLES[section].get(orig)
            if new is None and section == 'SPECIES_CATEGORIES':
                new = NAME_TABLES[section].get(orig + ' Pokémon')
        elif section in DESC_TABLES:
            owner, table = DESC_TABLES[section]
            nm = owner.get(orig)
            if nm: new = table.get(norm(nm))
        if new:
            done += 1; trans = new
        out += [orig, trans]
        k += 2
    out += body[k:]
    open(os.path.join(dst_dir, fname), 'w', encoding='utf-8-sig').write('\n'.join(out))
    stats[section] = (done, total)
for s, (d, t) in stats.items():
    print(f'{s:28s} {d:5d}/{t:5d}')
