"""의술의 신 아스클레피오스와 침대에 누운 사람들. 원본 그림은 src/asclepius/ref.png.
원본의 픽셀을 몸 · 뱀 · 침대 · 빛으로 나눠 그대로 쓰고, 원본에 없는 순간(고개를 드는 얼굴, 내린 손, 다른 환자의 머리)만 같은 색으로 한 칸씩 찍는다.
그림을 돌리거나 늘리지 않는다. 숨쉬기는 줄 하나를 접었다 펴는 것으로 만든다. 좌표는 원본 그림 안의 (열, 행)."""
import numpy as np
from draw import load, ring
from pix import rgb

REF = load('asclepius/ref'); hh, ww = REF.shape[:2]; gy, gx = np.mgrid[:hh, :ww]; FOOT = (53, 91)
C = dict(a='#161a1d', b='#757f97', c='#3e5756', d='#3f4556', e='#192023', f='#55565c', g='#324144', h='#2a3036', i='#26292e', j='#72592e', k='#9c999c', l='#27201e', m='#c39446', n='#8f8c92', o='#411821', p='#bfa799', q='#671e26', r='#a4aea5', s='#b22f31', t='#868284',
         u='#2f2c21', v='#f9db7e', w='#6e7d76', x='#606368', y='#423922', z='#d6cdc4', A='#988982', B='#7c869d', D='#b28842', F='#f6ec03', G='#604c2a', H='#7d6232', C='#c5afa1', J='#a78b58', E='#81756f', I='#101417', K='#17120f', W='#fff3b8', P='#dcc4b4', R='#8f7468')
C = {k: rgb(v) for k, v in C.items()}
def isc(keys, a=REF): return np.any([(a[..., :3] == C[k]).all(-1) for k in keys], 0) & (a[..., 3] > 0)
def cut(m, a=REF): return np.where(m[..., None], a, 0).astype(np.uint8)
def paint(a, m, k): a[m] = (*C[k], 255)
def grid(a, rows, x, y, pal=C):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == ' ' or ch == '.': continue
            if 0 <= y + j < a.shape[0] and 0 <= x + i < a.shape[1]: a[y + j, x + i] = 0 if ch == '_' else (*pal[ch], 255)
    return a
def over(*L):
    o = np.zeros_like(L[0])
    for a in L: m = a[..., 3] > 0; o[m] = a[m]
    return o
def move(a, dx, dy):
    o = np.zeros_like(a); H, W = a.shape[:2]; o[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = a[max(0, -dy):H - max(0, dy), max(0, -dx):W - max(0, dx)]; return o

# ───────── 원본 나누기 ─────────
ON = REF[..., 3] > 0; SHEETC = isc('bdB')
_bed = ((gy >= 53) & (gy <= 64) & SHEETC) | ((gx >= 80) & (gy >= 50) & (gy <= 64) & ON) | ((gy >= 62) & (gy <= 69) & ON) | ((gy >= 70) & ((gx <= 18) | (gx >= 87)) & ON)
BED = cut(_bed); BED[isc('B', BED)] = (*C['b'], 255); paint(BED, (gy >= 55) & (gy <= 60) & (gx >= 48) & (gx <= 62) & ~_bed, 'b'); paint(BED, (gy == 54) & (gx >= 40) & (gx <= 62), 'b'); paint(BED, (gy == 69) & (gx > 16) & (gx < 90), 'i')
_lit = ((gy >= 50) & (gy <= 59) & (gx >= 44) & (gx <= 63) & isc('vyutJ')) | ((gy >= 49) & (gy <= 53) & isc('v')); LIGHT = cut(_lit & isc('vyJ'))
MAN = cut(ON & ~_bed); paint(MAN, (gy >= 49) & (gy <= 54) & (gx >= 44) & (gx <= 62) & isc('vyutl', MAN), 'e'); MAN[(gy >= 54) & (gy < 65)] = 0
GOLD = isc('jmDHGFl', MAN) | ((gy >= 15) & (gy <= 16) & (gx < 36) & isc('u'))
NECK = GOLD & (gx <= 46) & (gy <= 25); SNAKE = cut(NECK)
BARE = MAN.copy(); BARE[NECK] = 0                                                   # 뱀 머리가 몸을 떠난 모습
for y, x0 in {17: 45, 18: 42, 19: 41, 20: 40, 21: 38, 22: 37, 23: 37, 24: 36, 25: 36}.items():
    r = (gy == y) & (gx >= x0) & (gx <= 47) & (BARE[..., 3] == 0); paint(BARE, r, 'e'); paint(BARE, r & (gx - x0 > 2) & (gx - x0 < 6) & (y > 18), 'c'); paint(BARE, r & (gx == x0), 'a')
HANDS = (gy >= 42) & (gy <= 52) & (((gx >= 34) & (gx <= 51)) | ((gx >= 55) & (gx <= 72))) & isc('pCErxwfkjmDylAn', MAN) & ~((gx > 46) & (gx < 60) & isc('nk', MAN))

def light(k):
    """두 손 사이의 빛. k = 0 꺼짐, 1 원본, 2 커짐, 3 가늘어짐"""
    a = LIGHT.copy()
    if k == 0: return np.zeros_like(a)
    if k == 2: grid(a, ['....v....', '....v....', '...vWv...', 'vvvWWWvvv', '...vWv...', '....v....', '....v....'], 49, 53); grid(a, ['v'], 45, 51); grid(a, ['v'], 60, 50)
    if k == 3: a[isc('y', a)] = 0; grid(a, ['_'], 53, 58); grid(a, ['_____'], 51, 57)
    return a
def breathe(a, on, row=36):
    """가슴 위쪽이 한 칸 내려앉는다"""
    if not on: return a
    o = a.copy(); o[1:row + 1] = a[:row]; o[0] = 0; return o
UPFACE = ['.....qqoqqq......', '...qqqssqqqqo....', '..qqqsssssqqqoo..', '.oqqssqsssssqqoo.', '.oqsssqqssssqqqo.', 'ooqsqqqsqqssqqqoo', 'ooqqoqqqqosqqqooo', '.oqohqqooqhoqqoo.', '.oqofhhPPhhfoqoo.', '.oohPKvPPKvPhooo.', '..ohPPPnPPPPhoo..', '...hPPAnAPPPh....', '...hnPPPPPPnh....', '...hnPAffAPnh....', '....hnPPPPnh.....', '....hhnnnnhh.....', '.....hAAAAh......']
def head_up(a):
    """고개를 들어 벽시계를 본다"""
    a = a.copy(); a[(gy <= 17) & (gx >= 44) & (gx <= 63) & ~((gy == 17) & (isc('cdgaA', a)))] = 0; a[(gy <= 16) & (gx >= 42) & (gx <= 63)] = 0; return grid(grid(a, ['..hhe......eaa..', '.cdgaae..eaaagd.'], 45, 16), UPFACE, 45, 0)
def bow(a, n=2):
    """고개를 떨군다"""
    m = (gy <= 14) & (gx >= 45) & (gx <= 63) & isc('oqsvhiaeAn', a) | (gy <= 12) & (gx >= 45) & (gx <= 63) & (a[..., 3] > 0); h = cut(m, a); h[isc('v', h)] = (*C['o'], 255); b = a.copy(); b[m & (gy < n + 2)] = 0; return over(b, move(h, 0, n))
def lower(a, n):
    """두 손을 n 칸 내린다. 팔뚝은 그만큼 길어지고, 떠난 자리에는 옷이 드러난다"""
    row = 43; h = cut(HANDS & (gy >= row), a); b = a.copy(); b[HANDS & (gy >= row)] = 0; paint(b, HANDS & (gy >= row) & (gx >= 40) & (gx <= 68), 'a'); arm = over(cut(isc('rxwfkp', a) & (gy == row) & (gx < 46), a), move(cut(isc('rw', a) & (gy == 40) & (gx > 60), a), 0, row - 40))
    for k in range(n + 1): b = over(b, move(arm, 0, k))
    return over(b, move(h, 0, n))

VEIN = [(37, 34), (37, 35), (36, 36), (36, 37), (35, 38), (36, 39), (37, 40), (38, 41), (39, 42), (40, 43), (41, 44), (42, 45), (43, 46), (66, 36), (67, 37), (66, 38), (67, 39), (68, 40), (67, 41), (55, 18), (56, 19), (56, 20), (57, 21), (56, 22), (55, 23), (55, 24), (54, 25), (55, 26), (50, 18), (49, 19), (48, 20), (48, 21), (47, 22), (46, 23), (47, 24), (46, 25), (46, 26), (45, 27)]
GREY = [(46, 7), (46, 8), (47, 9), (47, 10), (47, 11), (48, 12), (48, 13), (60, 7), (61, 8), (61, 9), (60, 10), (60, 11), (59, 12), (59, 13), (49, 4), (48, 5), (57, 4), (58, 5), (58, 6)]
def spent(a):
    """자기 생명까지 내주는 모습: 팔과 가슴에 금빛 핏줄이 비치고 귀밑머리가 하얗게 센다"""
    a = a.copy()
    for x, y in GREY:
        if a[y, x, 3]: a[y, x] = (*C['k' if y % 3 else 'n'], 255)
    for i, (x, y) in enumerate(VEIN):
        if a[y, x, 3]: a[y, x] = (*C['v' if i % 4 < 2 else 'm'], 255)
    return a

class asclepius:
    """침대 뒤에 앉은 사람. 침대와 빛은 따로 겹쳐 그린다"""
    OX, OY = 60, 95
    @staticmethod
    def draw(o):
        snake, br, hd, hands, jit, eyes = (o.get(k, d) for k, d in (('snake', 1), ('br', 0), ('head', ''), ('hands', ''), ('jit', 0), ('eyes', 1)))
        a = (MAN if snake else BARE).copy()
        if o.get('spent'): a = spent(a)
        if hands == 'rest': a = lower(a, 6)
        elif hands == 'press': a = lower(a, 2 + jit)
        elif jit: m = HANDS & (gy >= 44); h = cut(m, a); a[m & (gx > 40) & (gx < 68)] = (*C['a'], 255); a[m & ((gx <= 40) | (gx >= 68))] = 0; a = over(a, move(h, jit, 0))
        if not eyes: a[isc('v', a) & (gy < 16)] = (*C['o'], 255)
        if hd == 'up': a = head_up(a)
        elif hd == 'bow': a = bow(a)
        elif hd == 'low': a = bow(a, 4)
        a = breathe(a, br)
        if snake == 2: a = turned(a, br)
        out = np.zeros((104, 124, 4), np.uint8); out[95 - FOOT[1]:95 - FOOT[1] + hh, 60 - FOOT[0]:60 - FOOT[0] + ww] = a; return out, {}
    @staticmethod
    def anims():
        B = [0, 0, 0, 1, 1, 1]; f = lambda **k: [dict(br=b, **k) for b in B]
        return dict(idle=f(), turn=f(snake=2), bare=f(snake=0), strain=[dict(snake=0, br=b, jit=j, spent=1) for b, j in ((0, 0), (0, 1), (0, 0), (1, -1), (1, 0), (1, 1))], press=[dict(snake=0, hands='press', head='bow', spent=1), dict(snake=0, hands='press', head='bow', spent=1, jit=1)],
                    rest=f(snake=0, hands='rest', spent=1, head='bow'), clock=[dict(snake=0, hands='rest', spent=1, head='up')], close=f(snake=0, hands='rest', spent=1, head='low'))
TURN = ['..kkkkkk....', '.kmmmmjjkk..', 'kmmmmmjFjmmk', 'kjmmmmjjmmmk', '.kjjjjjjjjk.', '..kkkkkkkk..']
def turned(a, br):
    """어깨 위의 뱀이 오른쪽(주인공)으로 머리를 돌린다"""
    b = a.copy(); m = (gx < 38) & (gy < 10 + br) & (a[..., 3] > 0); b[m] = 0; pal = {**C, 'k': C['l']}
    return grid(b, ['..kkkkk.....', '.kmmmmmkk...', 'kmmjjmFmmmk.', 'kmjkkjjjjjmk', 'kmjk.kkkkkk.', 'kmmjk.......', '.kmmjk......', '..kmmjk.....', '..kmmjk.....'], 34, 1 + br, pal)

# ───────── 침대에 누운 사람 ─────────
SK = dict(F='#eec098', f='#daa47e', s='#b27660', d='#804e48', L='#e2d6cc'); SK = {k: rgb(v) for k, v in SK.items()}
def lying(hair, skin=SK, eye='closed', mouth=0):
    """베개를 베고 천장을 보는 옆얼굴. 원본 환자의 머리와 같은 크기"""
    H, h, o = (rgb(c) for c in hair); p = {**C, **skin, 'H': H, 'h': h, 'o': o, 'i': C['i'], 'e': rgb('#241a28'), 'M': rgb('#96484a')}
    e = 'e' if eye == 'open' else 's'
    rows = ['......Ff.hhhh...', '..f' + 'fFFFF' + 'hhHHhh.', '.FFF' + e + 'FFfhHHhhhh', '.fFFFFffhhHhhhho', ('.MFFFffshhhhhhho' if mouth == 0 else '.MMFFffshhhhhhho'), '.fffffsshohhhhoo', '..sffssdohohhooo', '...sssddoohhooo.', '....dd..ooooo...']
    return rows, p
PILLOW = ['.LLLLLLLLLLLLL..', 'LLLLLLLLLLLLLLL.', 'tLLLLLLLLLLLLLLt', '.ttLLLLLLLLLLtt.']
def strip_head(a):
    b = a.copy(); b[(gx >= 80) & (gy < 59)] = 0; m = (gy >= 59) & (gy <= 61) & (gx >= 81) & (gx <= 91) & isc('tngh', b); b[m] = (*C['b'], 255); return b
EMPTY = strip_head(BED)
HAIRS = dict(p1=('#8c8a96', '#5a5a68', '#3a3a48'), p2=('#6e5048', '#463034', '#2a1e28'), p3=('#d8d4d0', '#a8a4aa', '#74707c'), m=('#60504e', '#3e3036', '#2a1e2a'))
def chest(a, on):
    """가슴이 한 칸 올라온다"""
    if not on: return a
    m = (gx >= 62) & (gx <= 80) & (gy >= 53) & (gy <= 60); o = a.copy(); up = move(cut(m, a), 0, -1); s = up[..., 3] > 0; o[s] = up[s]; return o
VEST = ['...oOOOOo.', '.oOOYYOOOo', 'oOOOYYOOOo', 'oOOOYYOOoo']
class sickbed:
    """환자가 누운 바퀴 달린 침대. old = 원본의 환자, p1~p3 = 병동 환자, m = 동료"""
    OX, OY = 60, 95
    @staticmethod
    def draw(o):
        who, br, up, e, mo, tap, hand = (o.get(k, d) for k, d in (('who', 'old'), ('br', 0), ('up', 0), ('eye', 'closed'), ('mouth', 0), ('tap', None), ('hand', None)))
        a = (BED if who == 'old' else EMPTY).copy()
        if who != 'old': a = grid(a, PILLOW, 84, 56, {'L': rgb('#c9ccd4'), 't': rgb('#8d93a5')})
        a = chest(a, br); rows = None
        if who not in ('old', 'none') and not up: rows, p = lying(HAIRS[who], eye=e, mouth=mo); h = grid(np.zeros_like(a), rows, 80, 50, p); on = a[..., 3] > 0; paint(a, ring(h[..., 3] > 0) & ~on, 'i'); a = over(a, h)
        if up:                                                                       # 등받이를 세우고 기대앉은 동료
            back = {'k': C['i'], 'L': rgb('#c9ccd4'), 't': rgb('#8d93a5'), 'n': C['n']}; a[(gx >= 78) & (gy < 59)] = 0
            for j in range(26): x = 90 + j // 3; grid(a, ['kLLLLLtnk'], x - 4, 59 - j, back)
            grid(a, ['kkkkkkk'], 95, 33, back)
            vp = {'W': (218, 210, 196), 'O': (226, 112, 48), 'o': (168, 70, 46), 'Y': (224, 230, 122), 'J': (88, 100, 114), 'j': (58, 64, 84), 'k': (24, 16, 32), 'L': (118, 132, 140), 'F': SK['F'], 's': SK['s']}
            grid(a, ['.......kkkkkkk.......', '.....kkOOYYOOOkk.....', '...kkJkOOOYYOOOkk....', '..kLJJkOOOYYOOOOJk...', '.kLJJJkOOOOYYOOOJJk..', '.kLJJjkOOOOYYOOOJJk..', 'kLJJJjkOOOOYYOOokJJk.', 'kLJJjkYYYYYYYYYokJJk.', 'kLJJjkYYYYYYYYYokJjk.', 'kLJJjkoOOOOYYOOokJjk.', '.kLJJjkOOOOYYOOokJjk.', '.kLJJjkOOOOYYOOokJjk.', '..kLJJjkOOOYYOOokJjk.', '...kLJJjkOOYYOOokJjk.', '....kWWWkOOYYOOokWWk.', '....kFFFskkkkkkkkFFk.', '.....kFFsk.......kkk.'], 73, 40, vp)
            f = SITH[up]; grid(a, f, 79, 25 + (1 if br else 0), {**p0(), 'k': (24, 16, 32)})
        if o.get('only'): a[:] = 0
        if tap is not None:                                                            # 이불 밖으로 나온 팔. 손가락이 옆 의자를 두드린다
            vp = {'J': (88, 100, 114), 'j': (58, 64, 84), 'L': (118, 132, 140), 'k': (24, 16, 32), 'F': SK['F'], 'f': SK['f'], 's': SK['s'], 'W': (218, 210, 196)}
            arm = ['...kkkkk..', '..kLLJJJk.', '.kLLJJjk..', '.kLJJjk...', 'kLJJjk....', 'kLJjk.....', 'kLJjk.....', 'kWWWk.....', 'kFFfk.....']; grid(a, arm, 70, 50, vp)
            grid(a, [['kFFFfk....', 'kFFFfsk...', '.kFfkfk...', '..kFkfk...', '...k.k....'], ['kFFFfkkk..', 'kFFFffffk.', '.kFfkkkk..', '..kFk.....', '...k......'], ['kFFFfk....', 'kFFFfsk...', '.kFfkfk...', '..kFkfk...', '...k.k....']][tap], 70, 59, vp)
        if hand is not None: grid(a, [['.kkkkk..', 'kkkkkkt.', 'tkkkktt.', 'xktktkx.', '.x.x.x..'], ['.kkkkk..', 'kkkkkkt.', 'tkkkkkkk', 'xktkxxx.', '.x.x....']][hand], 65, 59, C)
        out = np.zeros((104, 124, 4), np.uint8); out[95 - FOOT[1]:95 - FOOT[1] + hh, 60 - FOOT[0]:60 - FOOT[0] + ww] = a; return out, {}
    @staticmethod
    def anims():
        A = {}
        for w in ('old', 'p1', 'p2', 'p3', 'm'): A[w] = [dict(who=w, br=0), dict(who=w, br=1)]
        A['none'] = [dict(who='none')]; A['finger'] = [dict(hand=0), dict(hand=1), dict(hand=0)]; A['mTap'] = [dict(who='m', tap=0), dict(who='m', tap=1)]; A['arm'] = [dict(who='m', tap=0, only=1), dict(who='m', tap=1, only=1)]; A['mOpen'] = [dict(who='m', eye='open')]
        A['mUp'] = [dict(who='none', up='a', br=0), dict(who='none', up='a', br=1)]; A['mTalk'] = [dict(who='none', up='t'), dict(who='none', up='a')]; A['mGrin'] = [dict(who='none', up='g')]; A['mStop'] = [dict(who='none', up='s')]
        return A
def p0():
    p = {k: v for k, v in SK.items()}; p.update(H=rgb('#60504e'), h=rgb('#3e3036'), o=rgb('#2a1e2a'), w=(240, 236, 222), e=(36, 26, 40), b=(62, 42, 48), M=(150, 72, 68), W=(248, 244, 232)); return p
# 기대앉은 얼굴: 안전모를 벗은 동료가 왼쪽(주인공)을 본다
_S = ['...kkkkkkk....', '..khhhhhhhkk..', '.khhHHhhhhhhk.', '.khHHhhhhhhhhk', 'khhhhhhhhhhhhk', 'khfhhhhhhhhhhk', 'kfffhfhfhhhhhk', 'kbbffbbffshhhk', 'kewffewffsshhk', 'kffffffffsFshk', 'kfFfffffsssdk.', '.kfffffffssk..']
SITH = dict(a=[*_S, '.kfMMMffssk...', '..kffffssk....', '...kkkddsk....', '.....kssk.....'], t=[*_S, '.kfMMMMfssk...', '..kfMMfssk....', '...kkkddsk....', '.....kssk.....'], g=[*_S[:8], 'kkkffkkffsshhk', *_S[9:], '.kMWWWWMssk...', '..kfMMfssk....', '...kkkddsk....', '.....kssk.....'], s=[*_S, '.kffffffssk...', '..kffffssk....', '...kkkddsk....', '.....kssk.....'])
