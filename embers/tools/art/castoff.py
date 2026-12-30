"""카론이 벗어 던진 것: 바람을 안고 날아가는 겉천 세 장과 펠트 모자. 천과 모자는 카론을 그린 붓(charon.py) 그대로다."""
import numpy as np
from figure import *
from charon import rag, pilos, RAG, near
class Out:
    def __init__(s, a): ys, xs = np.nonzero(a[..., 3]); s.a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy(); s.H, s.W = s.a.shape[:2]
POSE = [((-34, -70), (30, -84), [(-66, -20), (-30, -6), (14, -14), (52, -34)], (-10, 4)), ((-46, -58), (20, -86), [(-78, -30), (-44, 0), (6, -4), (44, -46)], (-26, 16)), ((-58, -40), (6, -78), [(-66, -14), (-24, -2), (26, -20), (58, -52)], (10, 26))]
def cloak(i):
    def f(): a, b, tips, bow = POSE[i]; p = Paper(200, 140, 100, 110); rag(p, a, b, tips, RAG, n=7, seed=4 + i, fray=.2, bow=bow, dark=((0, .04), (.5, -.02), (1, .1)), side=1, lean=-.1, inner=['120a0e', '241214', '3a1e1a', '4a281f', '4a281f']); p.rim(); return Out(p.a)
    return f
def hat(deg):
    def f():
        p = Paper(80, 80, 40, 52); t = np.radians(deg); c, s = np.cos(t), np.sin(t); Q = lambda x, y: np.array([x * c + y * s, x * s - y * c]) + (0, 0); pilos(p, Q, 1., deg); p.rim(); return Out(p.a)
    return f
THINGS = dict(qCloak0=cloak(0), qCloak1=cloak(1), qCloak2=cloak(2), qHat0=hat(0), qHat1=hat(50))
def items(): return {k: f() for k, f in THINGS.items()}
if __name__ == '__main__':
    from farmyard import show; import sys; show(items(), sys.argv[1], W=640)
