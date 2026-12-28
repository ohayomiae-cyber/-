"""assets/ 의 모든 PNG 와 atlas.json 을 다시 만든다:  python3 tools/art/build.py [이름 ...]"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from pix import Canvas
OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets'))

def _frame(a):
    import hero, foes
    mod = {'hero': hero, 'guard': foes, 'owl': foes.owl}[a[0]]; return mod.draw(a[1])

def character(name, pool):
    """가로 = 프레임, 세로 = 동작"""
    import hero, foes
    mod = {'hero': hero, 'guard': foes, 'owl': foes.owl}[name]; A = mod.anims(); jobs = [(name, p) for v in A.values() for p in v]
    res = list(pool.map(_frame, jobs, chunksize=2)); cols = max(map(len, A.values())); c = Canvas(cols * mod.W, len(A) * mod.H); meta = {}; k = 0
    for row, (an, v) in enumerate(A.items()):
        pts = []
        for i in range(len(v)): img, p = res[k]; k += 1; c.blit(img, i * mod.W, row * mod.H); pts.append(p)
        meta[an] = dict(row=row, n=len(v)); 
        if pts[0]: meta[an]['pts'] = pts
    c.save(f'{OUT}/{name}.png'); return dict(w=mod.W, h=mod.H, ox=mod.OX, oy=mod.OY, anims=meta)

def main():
    want = set(sys.argv[1:]); os.makedirs(OUT, exist_ok=True); p = f'{OUT}/atlas.json'; at = json.load(open(p)) if os.path.exists(p) else {}
    go = lambda n: not want or n in want
    with ProcessPoolExecutor() as pool:
        for n in ('hero', 'guard', 'owl'):
            if go(n): at.setdefault('chars', {})[n] = character(n, pool); print(n)
        fs = []
        if go('sky'): import sky; fs += [('sky', sky.sky), ('colossus', sky.colossus), ('far', sky.far)]
        if go('city'): import city; fs += [('mid', city.mid), ('near', city.near), ('fore', city.fore)]
        for n, c in zip([f[0] for f in fs], pool.map(_call, [f[1] for f in fs])): c.save(f'{OUT}/{n}.png'); print(n)
        if go('sky'): _call2(sky.sky, True).save(f'{OUT}/sky_lit.png')
    if go('tiles'): import tiles; c, names = tiles.build(); c.save(f'{OUT}/tiles.png'); at['tiles'] = names
    if go('props'):
        import props as P
        from city import sign
        items = dict(column=P.column(72), columnTall=P.column(112), broken=P.column(46, True), head=P.head(), brazier0=P.brazier(0), brazier1=P.brazier(1), ring=P.ring(), vending=P.vending(), lamp=P.lamp(), aircon=P.aircon(), trash=P.trash(),
                     poster1=P.poster('순종', 'gold'), poster2=P.poster('사랑', 'pink'), gate=P.gate(), logo=P.logo(), hud=P.hud(),
                     signOracle=sign('신탁 24시', 'cyan', 'Galmuri11-Bold', sub='ORACLE MART'), signBar=sign('디오니소스', 'red', 'Galmuri11-Bold', True), signClinic=sign('아프로디테', 'pink', 'Galmuri11-Bold', sub='성형외과'),
                     signFuneral=sign('하데스 상조', 'pale', 'Galmuri11-Bold', sub='가시는 길 편안히'), signParcel=sign('헤르메스 택배', 'cyan', 'Galmuri9'), signZeus=sign('제우스전력', 'gold', 'Galmuri14', sub='ZEUS ELECTRIC POWER'))
        W = 512; x = y = hh = 0; pos = {}
        for n, c in sorted(items.items(), key=lambda t: -t[1].h):
            if x + c.w > W: x = 0; y += hh; hh = 0
            pos[n] = [x, y, c.w, c.h]; x += c.w; hh = max(hh, c.h)
        s = Canvas(W, y + hh)
        for n, c in items.items(): s.blit(c, pos[n][0], pos[n][1])
        s.save(f'{OUT}/props.png'); at['props'] = pos
        fx = dict(slash1=P.slash(115, -55, 20, 40, .8), slash2=P.slash(-60, 125, 20, 41, .85), slash3=P.slash(165, -75, 22, 47, .86), slashAir=P.slash(140, -120, 20, 40, .9), spark=P.spark(), dust=P.dust(), flame=P.flame(), bolt=P.bolt(), mote=P.mote())
        W = max(f[0].w * len(f) for f in fx.values()); s = Canvas(W, sum(f[0].h for f in fx.values())); y = 0; at['fx'] = {}
        for n, f in fx.items(): s.blit(P.strip(f), 0, y); at['fx'][n] = dict(x=0, y=y, w=f[0].w, h=f[0].h, n=len(f)); y += f[0].h
        s.save(f'{OUT}/fx.png')
    json.dump(at, open(p, 'w'), ensure_ascii=False, separators=(',', ':')); print('ok')

def _call(f): return f()
def _call2(f, a): return f(a)
if __name__ == '__main__': main()
