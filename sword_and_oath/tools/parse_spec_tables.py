import re, json, sys
lines = open(sys.argv[1], encoding='utf-8').read().split('\n')
def cols(s): return [c.strip() for c in re.split(r'\s{2,}', s.strip()) if c.strip()]
battles=[]; cur=None
nonblank=[]
i=0
while i < len(lines):
    l=lines[i]
    if '포켓몬과 레벨' in l and '특성' in l:
        if cur is None:
            # title = look back for non-blank lines
            back=[x.strip() for x in lines[max(0,i-40):i] if x.strip() and 'SWORD AND OATH' not in x]
            t=[x for x in back if re.search(r'(1부|2부|3부|최종장)', x) and len(x)<40]
            cur={'line':i+1,'context':[t[-1] if t else back[-3]],'rows':[]}
            battles.append(cur)
        i+=1; continue
    m = re.match(r'^\s*Lv\.\s*(\d+)\s*([★◆◇]*)\s*(.*)$', l)
    if m and cur is not None:
        # previous nonblank line is the first row line
        j=i-1
        while not lines[j].strip(): j-=1
        a=cols(lines[j]); b=cols(m.group(3))
        row={'first':a,'level':int(m.group(1)),'marks':m.group(2),'second':b,'line':i+1}
        cur['rows'].append(row)
    if l.strip().startswith('운용과 대응'):
        cur=None
    i+=1
json.dump(battles, open(sys.argv[2],'w'), ensure_ascii=False, indent=0)
for b in battles:
    print('##', b['line'], ' | '.join(b['context'][:1]))
    for r in b['rows']:
        print('  ', r['level'], r['marks'], r['first'][:3], r['second'][:2])
