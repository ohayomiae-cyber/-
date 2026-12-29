"""4스테이지 보스 데메테르의 궤적: 낫이 지나간 자리, 갈퀴 자국, 바닥을 타고 가는 이랑, 내리꽂을 자리. 좌표는 도트(D)."""
import numpy as np
from hospital import D

INK = '#2a1d18'; BLADE = ('#fffdf0', '#f6e2a0', '#d8ae5c', '#8a6434'); STRAW = ('#fff3c4', '#f0c45e', '#c0893a', '#6e4a22')
def rim(on):
    q = np.pad(on, 1); return (q[2:, 1:-1] | q[:-2, 1:-1] | q[1:-1, 2:] | q[1:-1, :-2]) & ~on
def arc(W, H, cx, cy, rx, ry, a0, a1, th, P=BLADE, lines=1, gap=.2, wear=0., seed=3):
    """초승달 자국. a0 → a1: 지나간 각도(도, 오른쪽 0, 위 90). 앞서 간 끝이 굵고 밝으며 꼬리는 가늘게 갈라진다. wear: 흩어진 정도(0~1)"""
    c = D(W, H); Y, X = np.mgrid[:H, :W].astype(float); dx, dy = (X + .5 - cx) / rx, (cy - Y - .5) / ry; r = np.hypot(dx, dy); a = np.degrees(np.arctan2(dy, dx)); s = 1 if a1 > a0 else -1; u = ((a - a0) * s % 360) / abs(a1 - a0); g = np.random.default_rng(seed); n = g.random(400)
    for i in range(lines):
        R = 1 - i * gap; t = th * np.clip(u, 0, 1) ** .7 * np.clip((1 - u) * 3.6, 0, 1) ** .7 * (1 - wear * .72); d = (R - r) / np.maximum(t, 1e-6); on = (u <= 1) & (d > 0) & (d < 1)
        k = n[(np.clip(d, 0, .999) * 7).astype(int) + (i * 7)]; on &= u > k * (.34 + wear * .5)                                                    # 꼬리는 결을 따라 갈라진다
        if wear: on &= n[((u * 23).astype(int) % 23) + 40 + i * 23] > wear * .55
        c.mask(rim(on), INK); c.mask(on, P[2]); c.mask(on & (d < .74), P[1]); c.mask(on & (d < .4) & (u > .28), P[0]); c.mask(on & (u < .3), P[3 if wear else 2])
    return c
def bits(c, n, box, P, seed):
    """흩날리는 짚 토막"""
    g = np.random.default_rng(seed)
    for _ in range(n):
        x, y, l = int(g.integers(box[0], box[2])), int(g.integers(box[1], box[3])), int(g.integers(4, 10)); s = int(g.integers(-1, 2)); [c.r(x + i, y + (i * s) // 2, 2, 3, INK) for i in range(l)]; [c.r(x + i, y + (i * s) // 2, 1, 2, P[int(g.integers(0, 3))]) for i in range(l)]
    return c
LOW = [(188, 52, 58, 27, 122, 17, 200, 300, .62, 0), (188, 52, 58, 27, 122, 17, 200, 356, .62, 0), (188, 52, 58, 27, 122, 17, 250, 366, .5, .8)]
UP = [(190, 210, 44, 128, 118, 118, -34, 34, .24, 0), (190, 210, 44, 128, 118, 118, -34, 104, .26, 0), (190, 210, 44, 128, 118, 118, 20, 118, .22, .8)]
CLAW = [(230, 92, 74, 40, 146, 30, 196, 290, .3, 0), (230, 92, 74, 40, 146, 30, 200, 356, .3, 0), (230, 92, 74, 40, 146, 30, 250, 366, .24, .8)]
KICK = [(210, 200, 40, 140, 146, 120, -28, 12, .26, 0), (210, 200, 40, 140, 146, 120, -28, 56, .28, 0), (210, 200, 40, 140, 146, 120, 6, 68, .22, .8)]
def low(i): *q, w = LOW[i]; return lambda: arc(*q, wear=w)
def up(i): *q, w = UP[i]; return lambda: arc(*q, wear=w)
def claw(i): *q, w = CLAW[i]; return lambda: arc(*q, P=STRAW, lines=3, gap=.27, wear=w)
def kick(i): *q, w = KICK[i]; return lambda: arc(*q, P=STRAW, lines=2, gap=.24, wear=w)
def furrow(i):
    """바닥을 타고 오른쪽으로 달리는 이랑: 휘어진 날 모양의 바람 앞에서 밀짚이 누우며 튄다"""
    def f():
        w = [0, 2, 3, 1][i]; c = arc(66, 56, 4, 40 - w // 2, 56 + w, 40 + w, -24, 78, .36, seed=5 + i); g = np.random.default_rng(5 + i)
        for k in range(9):                                                                                                      # 뒤로 누운 밀대
            x = 2 + k * 6 + int(g.integers(0, 4)); l = int(g.integers(9, 20)); [c.r(x - j // 2, 53 - j // 2, 3, 3, INK) for j in range(l)]; [c.r(x - j // 2, 54 - j // 2, 1, 1, STRAW[k % 3]) or c.r(x + 1 - j // 2, 54 - j // 2, 1, 1, STRAW[1 + k % 3]) for j in range(l)]
        return bits(c, 4, (4, 12, 40, 40), STRAW, 9 + i)
    return f
def spot(i):
    """내리꽂을 자리: 바닥에 둥글게 눕는 짚. 1: 자리가 굳었다"""
    def f():
        c = D(226, 26); Y, X = np.mgrid[:26, :226].astype(float); r = np.hypot((X - 112.5) / 111, (Y - 13) / 11.5); a = np.arctan2(Y - 13, X - 112.5); st = np.sin(a * 46 + r * 9) > -.2; ring = (r < 1) & (r > .8) & st; inn = (r < .5) & (r > .38) & (np.sin(a * 22 - r * 6) > .1); on = ring | inn; c.mask(rim(on), INK); c.mask(on, [STRAW[2], STRAW[1]][i]); c.mask(on & (np.sin(a * 46 + r * 9) > .5), [STRAW[1], STRAW[0]][i]); return c
    return f
THINGS = {f'{n}{i}': f(i) for n, f, k in (('dmLow', low, 3), ('dmUp', up, 3), ('dmClaw', claw, 3), ('dmKick', kick, 3), ('dmFurrow', furrow, 4), ('dmSpot', spot, 2)) for i in range(k)}
def items(): return {k: f() for k, f in THINGS.items()}
if __name__ == '__main__':
    from farmyard import show; import sys; show(items(), sys.argv[1])
