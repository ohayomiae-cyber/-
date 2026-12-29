"""무대로 끌어내린 진짜 해. 아폴론의 최강기에서 객석 위에 떠 있다. 불길이 도는 여섯 장"""
import numpy as np
from pix import rgb
W = H = 330; C = W / 2; R = 88
P = ['#6e1420', '#a8241f', '#de4a22', '#ff8a26', '#ffc23e', '#ffe884', '#fffbe0']
def noise(th, r, k, seed):
    """각도와 거리에 따라 매끈하게 물결치는 값 0..1. 여섯 장이 이어지게 돈다"""
    g = np.random.default_rng(seed); v = np.zeros_like(th); s = 0
    for n, a in ((5, 1.), (9, .8), (14, .55), (23, .3)):
        for _ in range(2): f, w = g.uniform(0, 6.283, 2); d = g.choice((-1, 1)); v += a * np.sin(n * th + f + d * k / 6 * 6.283 + r * g.uniform(.01, .05) * np.cos(w)); s += a
    return .5 + .5 * v / s * 1.7
def swirl(x, y, k):
    """느리게 뒤섞이는 얼룩 0..1. 여섯 장이 이어진다"""
    g = np.random.default_rng(8); p = k / 6 * 6.283; wx, wy = (6 * np.sin(y * .06 + a + np.cos(p + a)) for a in (.4, 2.1)); X, Y = x + wx, y + wy; v = np.zeros_like(x); s = 0
    for f, a in ((.055, 1.), (.1, .8), (.17, .5)):
        for _ in range(4): t, h = g.uniform(0, 6.283, 2); v += a * np.sin((X * np.cos(t) + Y * np.sin(t)) * f + h + .55 * np.sin(p + h)); s += a
    return np.clip(.5 + 1.15 * v / s, 0, 1)
def draw_sun(k):
    Y, X = np.mgrid[:H, :W] + .5; x, y = X - C, Y - C; d = np.hypot(x, y); th = np.arctan2(y, x); a = np.zeros((H, W, 4), np.uint8)
    def f(m, c): a[m] = (*rgb(c), 255)
    q = noise(th + d * .004, d, k, 3); tong = np.clip(q, 0, 1) ** 2.2; e = R + 6 + tong * 46                                   # 불길의 끝
    for lim, c in ((1., P[0]), (.82, P[1]), (.62, P[2]), (.42, P[3]), (.22, P[4])): f(d < R + (e - R) * lim, c)
    q2 = noise(th * 1. - d * .01, d, k, 11); f((d < R + 5 + q2 * 5), P[5]); f(d < R + 1, P[6])
    f(d < R - 3, P[5]); f(d < R - 9 + 3 * q2, P[4])                                                                        # 가장자리는 어둡고 가운데로 갈수록 밝다
    v = swirl(x, y, k); bri = 1 - (d / R) ** 2; q = v * .62 + bri * .62                                                    # 끓는 표면. 가운데로 갈수록 희고, 가장자리로 갈수록 붉은 골이 보인다
    inn = d < R - 11 + 3 * q2; f(inn & (q < .34), P[3]); f(inn & (q > .62), P[5]); f(inn & (q > .84), P[6])
    for ang, w, hh in ((.75, .3, 30), (2.6, .26, 24), (4.4, .34, 32)):                                                     # 홍염: 가장자리에서 솟았다 되돌아오는 불의 다리. 뿌리는 굵고 꼭대기는 가늘다
        an = ang + .04 * np.sin(k / 6 * 6.283 + ang); u = (np.angle(np.exp(1j * (th - an)))) / w; arch = np.sqrt(np.clip(1 - u ** 2, 0, 1)); top = R + 1 + hh * arch * (.92 + .08 * np.sin(k / 6 * 6.283 + ang * 3)); t = np.abs(d - top); m = (np.abs(u) < 1.12) & (d > R - 2); z = 1.4 + 3.2 * np.abs(u) ** 1.5
        f(m & (t < z + 2.6), P[2]); f(m & (t < z + .8), P[3]); f(m & (t < z - .6), P[4]); f(m & (t < z - 2.2), P[5])
    return a
class sun:
    W, H, OX, OY = W, H, W // 2, H // 2
    @staticmethod
    def draw(o): return draw_sun(o['k']), {}
    @staticmethod
    def anims(): return dict(burn=[dict(k=k) for k in range(6)])
