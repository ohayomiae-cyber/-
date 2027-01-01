"""assets/ 의 모든 PNG 와 atlas.json 을 다시 만든다:  python3 tools/art/build.py [이름 ...]

직접 그린 그림 넣기: tools/art/src/<이름>/<동작>_<번호>.png (번호는 0부터) 를 두면 그 동작은 통째로 그 그림을 쓴다. 픽셀은 하나도 바꾸지 않는다.
크기와 장수는 자유. 발 자리는 그림 맨 아래 줄의 가운데이고, 다르면 같은 폴더의 meta.json 에 적는다:
  {"foot": [x, y], "run": {"foot": [x, y], "base": 8, "pts": [{"near": [x, y]}, ...]}}      (도트 단위, 왼쪽 위 기준)"""
import glob, json, os, re, sys
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS'): os.environ.setdefault(k, '1')          # 장면마다 프로세스를 나누므로 계산은 한 줄기씩
from concurrent.futures import ProcessPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from PIL import Image
from pix import Canvas, U
OUT = os.path.abspath(os.path.join(HERE, '..', '..', 'assets'))
CAST = dict(hero='people', mate='folk', pal='pal', duo='pal', shade='mobs', soul='folk', vendor='folk', gateman='mobs', signal='mobs', janus='janus', janus2='janus', chief='folk', asclepius='asclepius', apollo='apollo', apollo2='apollo', wings='apollo', shaft='apollo', sun='sun', crow='crow', cymbal='strings', puppet='strings', hunter='hunter', stair='hunter', lykeios='lykeios', demeter='demeter', demeter2='demeter', hound='hound', moth='harvest', farmer='robots', wheelbot='robots', wheat='farm', crew='folk', charon='charon', charon2='charon', dragon='dragon', drakemane='dragon', drakeclaw='dragon', coat='rivermobs', barnacle='rivermobs', hawser='rivermobs', diver='diver', argus='argus', argus2='argus', docker='dockmobs', brakeman='dockmobs', semaphor='dockmobs', sickbed='asclepius', bed='instruments', stitch='instruments', drip='instruments', viper='instruments', serpent='serpent')

# 소품은 쓰이는 곳끼리 모아 여러 장으로 나눈다. 게임은 지금 있는 스테이지의 장만 펼쳐 둔다(src/data/packs.js). 여기 없는 모듈의 소품과 SHARED 는 늘 펼쳐 두는 props.png 에 들어간다
PAGES = dict(p_home='lobby story arcade boons fall', p_forge='forge', p_line='deep waiting', p_ward='hospital', p_record='records', p_street='street', p_mall='plaza dock loft theater wing', p_farm='farmyard mill crash swathe reaper', p_river='wharf slipway nightbar castoff', p_yard='goods')
SHARED = {'bench', 'nut', 'frCable', 'frCar', 'frCarF', 'qPost', 'qTug', 'stacks', 'bay300', 'sfStone0', 'sfStone1', 'sfStone2'}          # 만든 곳은 한 스테이지지만 다른 스테이지에서도 쓰는 것. 부품(pt_*)도 늘 쓴다

def _mod(name): return getattr(__import__(CAST[name]), name)
def _frame(a): return _mod(a[0]).draw(a[1])
def _items(m): return __import__(m).items()

def drawn(name):
    """src/<이름>/ 에 놓인 그림들: 동작 → [(번호, 파일)]"""
    out = {}
    for p in glob.glob(f'{HERE}/src/{name}/*_*.png'):
        m = re.fullmatch(r'(.+)_(\d+)', os.path.basename(p)[:-4])
        if m: out.setdefault(m[1], []).append((int(m[2]), p))
    return {k: sorted(v) for k, v in out.items()}

def pack(sizes, W=1024):
    """높이 순으로 줄을 채워 넣는다. 그림 사이는 한 칸 띄운다"""
    x = y = h = 0; pos = [None] * len(sizes)
    for i in sorted(range(len(sizes)), key=lambda i: -sizes[i][1]):
        w, k = sizes[i]
        if x + w > W: x = 0; y += h + 1; h = 0
        pos[i] = (x, y); x += w + 1; h = max(h, k)
    return pos, y + h

def character(name, pool):
    mod = _mod(name); A = mod.anims(); mine = drawn(name); p = f'{HERE}/src/{name}/meta.json'; meta = json.load(open(p)) if os.path.exists(p) else {}
    jobs = [(name, p) for v in A.values() for p in v]; res = iter(pool.map(_frame, jobs, chunksize=2)); frames = []; out = {}; seen = {}
    for an, v in A.items():
        made = [next(res) for _ in v]; o = out[an] = dict(n=len(v), f=[]); shots = [(img, mod.OX, mod.OY, pt) for img, pt in made]
        if an in mine:
            m = meta.get(an, {}); shots = []
            for i, (_, p) in enumerate(mine[an]):
                img = np.array(Image.open(p).convert('RGBA')); ys, xs = np.nonzero(img[..., 3]); foot = m.get('foot') or meta.get('foot') or [int(round((xs[ys >= ys.max() - 2].min() + xs[ys >= ys.max() - 2].max()) / 2)), int(ys.max()) + 1]
                q = m.get('pts'); pt = {k: [a - foot[0], b - foot[1]] for k, (a, b) in q[min(i, len(q) - 1)].items()} if q else made[min(len(made) - 1, i * len(made) // len(mine[an]))][1]; shots.append((img, *foot, pt))
            o['n'] = len(shots); o['base'] = m.get('base', len(v))
        for img, ox, oy, _ in shots:
            ys, xs = np.nonzero(img[..., 3]); x0, y0 = xs.min(), ys.min(); a = img[y0:ys.max() + 1, x0:xs.max() + 1].copy(); a[a[..., 3] == 0] = 0; key = (a.shape, a.tobytes())
            if key not in seen: seen[key] = len(frames); frames.append(a)                       # 같은 그림은 한 번만 담는다
            o['f'].append([seen[key], int(ox - x0), int(oy - y0)])
        if shots[0][3]: o['pts'] = [{k: [round(a / U, 1) for a in v] for k, v in s[3].items()} for s in shots]
    pos, H = pack([a.shape[1::-1] for a in frames]); s = np.zeros((H, 1024, 4), np.uint8)
    for (x, y), a in zip(pos, frames): s[y:y + a.shape[0], x:x + a.shape[1]] = a
    for o in out.values(): o['f'] = [[*pos[i], frames[i].shape[1], frames[i].shape[0], ox, oy] for i, ox, oy in o['f']]
    w = max(x + a.shape[1] for (x, _), a in zip(pos, frames)); Image.fromarray(s[:, :w]).save(f'{OUT}/{name}.png', optimize=True); return dict(anims=out)

def main():
    want = set(sys.argv[1:]); os.makedirs(OUT, exist_ok=True); p = f'{OUT}/atlas.json'; at = json.load(open(p)) if os.path.exists(p) else {}
    go = lambda n: not want or n in want
    with ProcessPoolExecutor() as pool:
        kits = {m: pool.submit(_items, m) for m in ('story', 'records', 'hospital', 'metro', 'lobby', 'deep', 'waiting', 'street', 'plaza', 'dock', 'loft', 'theater', 'wing', 'arcade', 'forge', 'boons', 'fall', 'farmyard', 'mill', 'crash', 'swathe', 'reaper', 'wharf', 'slipway', 'nightbar', 'castoff', 'goods')} if go('props') else {}
        for n in CAST:
            if go(n): at.setdefault('chars', {})[n] = character(n, pool); print(n)
        fs = []
        if go('sky'): import sky; fs += [('sky', sky.sky), ('sky_lit', sky.lit), ('colossus', sky.colossus), ('far', sky.far)]
        if go('city'): import city; fs += [('mid', city.mid), ('near', city.near), ('fore', city.fore)]
        if go('metro'): import metro; fs += list(metro.BACK.items())
        if go('hospital'): import hospital; fs += list(hospital.BACK.items())
        import dawn, theater, farm, mill, canal, freight
        B3 = {**dawn.BACK, **theater.BACK, **farm.BACK, **mill.BACK, **canal.BACK, **freight.BACK}; fs += [(k, f) for k, f in B3.items() if go('dawn') or k in want]; at['roof'] = dict(h=dawn.RH, w=dawn.RW, at=dawn.ROOF)
        for n, c in zip([f[0] for f in fs], pool.map(_call, [f[1] for f in fs])): c.save(f'{OUT}/{n}.png'); print(n)
    if go('title'):
        import title; parts, meta = title.build(); y = 0; pos = {}
        for n, a in parts.items(): pos[n] = [0, y, a.shape[1], a.shape[0]]; y += a.shape[0]
        s = np.zeros((y, title.FULL_W, 4), np.uint8)
        for n, a in parts.items(): x, y, w, h = pos[n]; s[y:y + h, x:x + w] = a
        s[s[..., 3] == 0] = 0; Image.fromarray(s).save(f'{OUT}/title.png', optimize=True); at['title'] = {**pos, **meta}; print('title')
    if go('tiles'): import tiles, metro, lobby, hospital, street, theater, wing, farm, canal, freight; tiles.TILES += metro.TILES + lobby.TILES + hospital.TILES + street.TILES + theater.TILES + wing.TILES + farm.TILES + canal.TILES + freight.TILES; c, names = tiles.build(); c.save(f'{OUT}/tiles.png'); at['tiles'] = names
    if go('props'):
        import props as P
        page = {k: p for p, v in PAGES.items() for m in v.split() for k in kits[m].result()} | {f'wrist{i}': 'p_ward' for i in range(4)}; items = dict(aircon=P.aircon(), hud=P.hud(), **P.bossbar(), **{k: c for m in kits for k, c in kits[m].result().items()}); at['props'] = {}
        for pg in ('props', *PAGES):
            own = {n: c for n, c in items.items() if ('props' if n in SHARED or n.startswith('pt_') else page.get(n, 'props')) == pg}; pos, H = pack([(c.W, c.H) for c in own.values()]); W = max(x + c.W for c, (x, _) in zip(own.values(), pos)); s = np.zeros((H, W, 4), np.uint8)
            for (n, c), (x, y) in zip(own.items(), pos): s[y:y + c.H, x:x + c.W] = c.a; at['props'][n] = [x, y, c.W, c.H, pg]
            s[s[..., 3] == 0] = 0; Image.fromarray(s).save(f'{OUT}/{pg}.png', optimize=True)
        fx = dict(slash1=P.slash(120, -50, 34, 62, .74), slash2=P.slash(-55, 130, 34, 63, .8), slash3=P.slash(165, -62, 38, 74, .8), slashAir=P.slash(140, -120, 34, 60, .88), spark=P.spark(), dust=P.dust(), mote=P.mote(), signR=P.sign('R'), signV=P.sign('V', 52, 20, 22, 7), signG=P.sign('G'), beamG=P.beam('G'), beamR=P.beam('R'), beamV=P.beam('V', 38), signW=P.sign('W'), beamW=P.beam('W'), flare=P.flare(), burst=P.burst(), burn=P.burn(), mark=P.mark())
        W = max(f[0].W * len(f) for f in fx.values()); a = np.zeros((sum(f[0].H for f in fx.values()), W, 4), np.uint8); y = 0; at['fx'] = {}
        for n, f in fx.items():
            w, h = f[0].W, f[0].H; at['fx'][n] = dict(x=0, y=y, w=w, h=h, n=len(f))
            for i, c in enumerate(f): a[y:y + h, i * w:i * w + w] = c.a
            y += h
        Image.fromarray(a).save(f'{OUT}/fx.png', optimize=True)
    json.dump(at, open(p, 'w'), ensure_ascii=False, separators=(',', ':')); print('ok')

def _call(f): return f()
if __name__ == '__main__': main()
