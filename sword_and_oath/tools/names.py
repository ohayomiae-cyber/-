import csv, re, os
# PokeAPI CSV 폴더(SAO_POKEAPI)와 Essentials v21.1 PBS 폴더(SAO_ESS_PBS)는 환경변수로 지정한다.
POKEAPI=os.environ.get('SAO_POKEAPI','pokeapi')
ESS=os.environ.get('SAO_ESS_PBS','../../maruno17/pokemon-essentials/PBS')
def norm(s): return re.sub(r'[^a-z0-9]','',s.lower().replace('é','e'))
def ess_ids(fname):
    ids={}; cur=None
    for line in open(os.path.join(ESS,fname),encoding='utf-8-sig'):
        m=re.match(r'^\[([A-Z0-9_]+)(?:,\d+)?\]',line)
        if m: cur=m.group(1); continue
        m=re.match(r'^Name\s*=\s*(.*)$',line.strip())
        if m and cur: ids.setdefault(norm(m.group(1)),cur)
    return ids
def ko_map(csvname, idcol):
    ko={}; en={}
    for r in csv.DictReader(open(os.path.join(POKEAPI,csvname),encoding='utf-8')):
        if r['local_language_id']=='3': ko.setdefault(r[idcol],r['name'])
        if r['local_language_id']=='9': en.setdefault(r[idcol],r['name'])
    return {k_name: en.get(i) for i,k_name in ko.items()}
TABLES={
 'species':(ko_map('pokemon_species_names.csv','pokemon_species_id'),ess_ids('pokemon.txt')),
 'move':(ko_map('move_names.csv','move_id'),ess_ids('moves.txt')),
 'ability':(ko_map('ability_names.csv','ability_id'),ess_ids('abilities.txt')),
 'item':(ko_map('item_names.csv','item_id'),ess_ids('items.txt')),
}
# manual fixes for spacing / translation variants used in the spec
ALIAS={'move':{'10만볼트':'Thunderbolt','10만마력':'High Horsepower','G의힘':'Grav Apple','HP회복':'Recover','만나자마자':'First Impression',
               '사이코커터':'Psycho Cut','성스러운칼':'Sacred Sword','볼부비부비':'Nuzzle','엉겨붙기':'Infestation'},
       'item':{'검은진흙':'Black Sludge','진화의휘석':'Eviolite','울퉁불퉁멧':'Rocky Helmet','통굽부츠':'Heavy-Duty Boots','대파':'Leek','자뭉열매':'Sitrus Berry'},
       'ability':{'통째로꿀꺽':'Gulp Missile'},'species':{}}
def lookup(kind,name):
    name=name.strip()
    ko,ess=TABLES[kind]
    en=ALIAS[kind].get(name) or ko.get(name) or ko.get(name.replace(' ',''))
    if not en:
        for k,v in ko.items():
            if k.replace(' ','')==name.replace(' ',''): en=v;break
    if not en: return None,None
    return en, ess.get(norm(en))
