"""오프닝: 하늘에서 떨어진 밤. 패인 땅과 거기 누운 사람, 함께 꽂힌 지팡이, 야간 전기반 건물, 소파에 뉘어 돌보는 모습.
주인공은 원본 도트를 그대로 돌리거나 옮겨 쓰고, 그 위에 천만 덮는다. 얼굴(용접면)과 머리에는 손대지 않는다"""
import numpy as np
from pix import *
from text import text
from metro import S_, Y_, CR
from lobby import WD, sofa
from story import poly

BURN = ['#0e0b10', '#1d181e', '#322a30', '#4a3e42', '#64555a']; EM = ['#7c1a1e', '#c5341f', '#f2622a', '#ffa14a', '#ffe19a']; BL = ['#1c2c3a', '#24394a', '#3a5a70', '#4c7088', '#6a8ca0']; ST = ['#c9a24a', '#a07c34']
D_ = lambda *P: [(x / U, y / U) for x, y in P]                                              # 도트 자리 → 세계 단위
def me(**o):
    """원본 도트로 찍은 주인공 한 장을 여백 없이 잘라 온다"""
    from people import hero
    a = hero.draw(o)[0]; ys, xs = np.nonzero(a[..., 3]); return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def drape(c, pts, cols, *parts):
    """덮은 천: 바탕과 외곽선, 그리고 바탕 밖으로 나가지 않는 조각들 (색, 꼭짓점...). 자리는 도트"""
    t = Canvas(c.w, c.h); m = poly(t, D_(*pts), cols); [poly(t, D_(*q), col) for col, *q in parts]; t.a[~m] = 0; t.outline(); c.blit(t, 0, 0); return m

# ───────── 떨어진 자리 ─────────
def fallen(b):
    """등을 대고 누운 사람. 옷은 다 타서 남은 천이 몸을 덮고 있다. b = 숨"""
    a = np.rot90(me(rest='NFlegs')); h, w = a.shape[:2]; c = Canvas(84, 34); X0, Y0 = 8, 49 - h; q = np.zeros_like(c.a); q[Y0:Y0 + h, X0:X0 + w] = a; n = 32; q[:, X0 + n + 4:] = 0; q = np.roll(q, 6, 0); c.a[:] = q                       # 머리와 목까지만 원본, 그 아래는 천
    s = X0 + n; k = -b
    def put(q, x, y, dark=1): m = q[..., 3] > 0; q = q.copy(); q[..., :3] = (q[..., :3] * dark).astype(np.uint8); c.a[y:y + q.shape[0], x:x + q.shape[1]][m] = q[m]
    boot = a[19:31, -13:]; put(boot, s + 60, 35, .74); put(boot, s + 63, 38)                                        # 천 밖으로 나온 장화와 장갑도 원본
    drape(c, [(s - 3, 27), (s + 2, 22 + k), (s + 12, 19 + k), (s + 26, 21 + k), (s + 35, 26), (s + 43, 24), (s + 50, 26), (s + 57, 32), (s + 63, 35), (s + 65, 41), (s + 67, 44), (s + 63, 46), (s + 65, 49), (s + 54, 47), (s + 46, 49), (s + 36, 47), (s + 30, 48), (s + 24, 44), (s + 14, 44), (s + 11, 48), (s - 2, 49), (s - 5, 40)], BURN[2],
          (BURN[3], (s + 2, 22 + k), (s + 12, 18 + k), (s + 27, 20 + k), (s + 33, 26), (s + 22, 25 + k), (s + 8, 27 + k)), (BURN[3], (s + 41, 23), (s + 51, 25), (s + 58, 32), (s + 50, 30), (s + 44, 28)),
          (BURN[1], (s - 6, 38), (s + 6, 36), (s + 18, 39), (s + 34, 38), (s + 50, 41), (s + 70, 40), (s + 70, 50), (s - 6, 50)), (BURN[1], (s + 33, 26), (s + 38, 28), (s + 35, 38), (s + 31, 39)), (BURN[1], (s + 12, 27 + k), (s + 16, 28 + k), (s + 13, 37), (s + 9, 36)),
          (BURN[0], (s - 6, 45), (s + 10, 43), (s + 26, 43), (s + 48, 46), (s + 70, 47), (s + 70, 52), (s - 6, 52)), (BURN[4], (s + 6, 21 + k), (s + 13, 19 + k), (s + 20, 20 + k), (s + 12, 21 + k)))
    put(a[23:33, 48:62], s + 11, 40)
    for x, y, k_ in ((s + 63, 36, 3), (s + 65, 41, 2), (s + 63, 46, 3), (s + 55, 46, 2), (s + 46, 48, 1), (s + 36, 46, 2), (s + 30, 47, 1), (s + 57, 32, 2), (s + 61, 34, 1), (s + 3, 48, 1)): c.dots(x, y, 2, 1, EM[k_ if b else max(1, k_ - 1)])          # 아직 꺼지지 않은 가장자리
    return c
def crater():
    """깨져 들린 콘크리트. 가운데가 패였고 갈라진 틈에 불기가 남았다"""
    r = np.random.default_rng(7); c = Canvas(168, 34); y0 = 25                          # y0: 원래 바닥의 높이
    A, B_, H_, K_ = '#22343a', '#2f474c', '#5d7a78', '#0b1418'
    poly(c, [(18, y0 - 1), (34, y0 + 3), (60, y0 + 6), (108, y0 + 6), (134, y0 + 3), (150, y0 - 1), (150, y0 + 9), (18, y0 + 9)], K_); poly(c, [(30, y0 + 3), (62, y0 + 7), (106, y0 + 7), (138, y0 + 3), (138, y0 + 9), (30, y0 + 9)], '#15242a')
    for x, w, h, t in ((4, 22, 9, -7), (20, 17, 13, -11), (132, 17, 13, 11), (146, 20, 9, 7), (34, 11, 7, -5), (122, 12, 7, 5)):          # 바깥으로 들려 기운 판
        a, b = (0, t) if t < 0 else (t, 0); p = [(x, y0 + 1 + (a if t > 0 else 0) * -.2), (x, y0 - h * .3 + (a if t < 0 else -t) * .5), (x + w, y0 - h * .3 + (t if t < 0 else 0) * .5), (x + w, y0 + 3)]
        poly(c, p, A); poly(c, [p[1], p[2], (p[2][0], p[2][1] + 3), (p[1][0], p[1][1] + 3)], B_); c.line(*p[1], *p[2], H_)
    for x, w in ((44, 4), (52, 3), (61, 5), (72, 3), (97, 4), (109, 5), (117, 3), (124, 4)): y = y0 + 1 + min(5, min(x - 34, 134 - x) * .22); c.rect(x, y, w, 9, '#15242a'); c.rect(x, y, w, 2, B_ if w > 3 else A); c.rect(x, y, w, .7, H_)
    for P_ in ([(66, y0 + 6), (58, y0 + 4), (47, y0 + 5), (38, y0 + 2)], [(104, y0 + 6), (113, y0 + 4), (122, y0 + 5), (133, y0 + 1)], [(84, y0 + 7), (80, y0 + 9)]):
        for (a, b), (d, e) in zip(P_, P_[1:]): c.line(a, b, d, e, EM[2]); c.line(a, b + .7, d, e + .7, EM[0])
    return c.outline()
def staff(snake=1, A=(14, 82), B=(24, 10)):
    """헤르메스의 지팡이. 쇠로 된 뱀이 감긴 채 자물쇠로 묶여 있다. 기본은 작업대 옆의 staffLean 과 같은 기울기다"""
    c = Canvas(40, 86); t = lambda y: A[0] + (B[0] - A[0]) * (A[1] - y) / (A[1] - B[1])
    X, Y = c.xy(); coil = [(y, t(y) + s * np.sin((y - 20) / 7.6 * np.pi / 2) * 6.6, s * np.cos((y - 20) / 7.6 * np.pi / 2)) for s in (1, -1) for y in np.arange(20, 72, .5)]
    def beads(front):
        for i, (y, x, z) in enumerate(coil):
            if (z >= 0) == front and i % 5 == 0:
                d = np.hypot(X - x, Y - y); c.mask(d < 2.5, OUT)
        for i, (y, x, z) in enumerate(coil):
            if (z >= 0) == front and i % 5 == 0: d = np.hypot(X - x, Y - y); c.mask(d < 1.8, S_[4] if front else S_[2]); d2 = np.hypot(X - x + .5, Y - y + .6); c.mask(d2 < .8, S_[5] if front else S_[3])
    if snake: beads(False)
    c.line(*A, *B, OUT, 5); c.line(*A, *B, Y_[1], 4); c.line(*A, *B, Y_[2], 3); c.line(*A, *B, Y_[3], 1)
    for s in (-1, 1):
        for k in range(4): c.line(B[0] + s * 3, 16 + k * 2, B[0] + s * (12 - k * 2.4), 10 + k * 3.2, [CR[3], CR[2], CR[2], CR[1]][k], 2)
    c.mask(np.hypot(X - B[0] - .6, Y - 9) < 4, Y_[2]); c.mask(np.hypot(X - B[0] + .4, Y - 8) < 2, '#fff0a6')
    if not snake: return c.outline()
    beads(True)
    x, y = t(46), 46; c.rect(x - 6, y - 6, 13, 12, OUT); c.rect(x - 5, y - 5, 11, 10, S_[2]); c.rect(x - 5, y - 5, 11, 1, S_[5]); c.rect(x - 5, y - 5, 1, 10, S_[4]); c.mask(np.hypot(X - x - .4, Y - y) < 3, Y_[2]); c.rect(x, y - 1.4, 1, 3, OUT)                 # 자물쇠
    c.rect(t(20) - 9, 17, 8, 5, OUT); c.rect(t(20) - 8, 18, 6, 3, S_[4]); c.rect(t(20) - 8, 18, 6, 1, S_[5]); c.px(t(20) - 6.4, 19, '#1a2a30'); return c.outline()                      # 눈을 감은 뱀의 머리
def laid(snake):
    """작업대 위에 뉘어 놓은 지팡이: 똑바로 세워 그린 것을 도트 그대로 옆으로 돌린다"""
    a = np.rot90(staff(snake, (20, 80), (20, 10)).a, -1); c = Canvas(86, 40); c.a[:a.shape[0], :a.shape[1]] = a; return c
def hut(on):
    """선로 옆의 야간 전기반 건물. on = 문이 열려 불빛이 새어 나온다"""
    W_, H_ = 178, 116; c = Canvas(W_, H_); a, b, d, k = '#1d3138', '#274049', '#14242a', '#0b1519'; c.rect(6, 16, 166, 100, a)
    for j in range(13):
        c.rect(6, 23 + j * 7, 166, 1, d); [c.rect(6 + i * 14 + (j % 2) * 7, 16 + j * 7, 1, 7, d) for i in range(12)]
        [c.rect(7 + int(v) * 14 + (j % 2) * 7, 17 + j * 7, 13, 6, b) for v in np.random.default_rng(j).integers(0, 11, 2)]
    c.rect(6, 16, 4, 100, b); c.rect(168, 16, 4, 100, d); c.rect(1, 9, 176, 8, S_[1]); c.rect(1, 9, 176, 1, S_[4]); c.rect(1, 16, 176, 1, k)
    c.rect(18, 48, 74, 38, k); c.rect(20, 50, 70, 34, '#e0a04a'); c.rect(20, 50, 70, 12, '#f2c06a'); c.rect(20, 76, 70, 8, '#b87434'); [c.rect(x, 50, 2, 34, S_[1]) for x in (42, 66)]; c.rect(20, 65, 70, 2, S_[1]); c.rect(16, 86, 78, 4, S_[2]); c.rect(16, 86, 78, 1, S_[4])          # 불 켜진 창
    c.rect(26, 56, 9, 14, '#8a4f28'); c.rect(26, 56, 9, 1, '#5a3018'); c.rect(72, 70, 14, 14, '#6e3f24'); c.rect(75, 66, 8, 5, '#6e3f24')
    c.rect(118, 44, 38, 72, k); c.rect(120, 46, 34, 70, '#f2c06a' if on else S_[2])
    if on: c.rect(120, 46, 34, 26, '#ffd98a'); c.rect(120, 100, 34, 16, '#c98a3e'); c.rect(148, 46, 6, 70, S_[1]); c.rect(148, 46, 1, 70, S_[3]); c.rect(126, 88, 16, 28, '#a86a30')          # 안으로 열린 문
    else: c.rect(120, 46, 34, 1, S_[4]); c.rect(120, 46, 2, 70, S_[3]); c.rect(126, 54, 22, 16, k); c.rect(127, 55, 20, 14, '#d89a48'); c.rect(126, 80, 22, 26, S_[1]); c.rect(126, 80, 22, 1, OUT); c.rect(147, 76, 3, 7, Y_[2])
    c.rect(106, 22, 62, 17, OUT); c.rect(107, 23, 60, 15, '#20393b'); c.rect(107, 23, 60, 1, S_[4]); t = text('야간 전기반', 'Galmuri9'); c.mask(t, CR[3], 137 - t.shape[1] / 2, 26); c.rect(100, 18, 3, 98, S_[2]); c.rect(100, 18, 1, 98, S_[4]); [c.rect(99, y, 5, 2, S_[1]) for y in (40, 78)]          # 간판과 홈통
    c.rect(130, 40, 14, 3, S_[3]); c.rect(132, 43, 10, 2, '#fff0b0'); return c.outline()

# ───────── 소파 ─────────
def bed(b):
    """소파에 뉘고 담요를 덮었다. 머리는 왼쪽 팔걸이에 기댔다. b = 숨"""
    base = sofa(); c = Canvas(104, 50); c.blit(base, 0, 6); a = np.rot90(me(rest='NFlegs')); h, w = a.shape[:2]; X0, Y0 = 10, 48 - h
    dd = c.a[9 + 21:9 + 39, 93:133].copy(); c.a[9 + 20:9 + 39, 93:133] = c.a[9 + 20:9 + 39, 53:93]                     # 개어 두었던 담요는 치웠다
    drape(c, [(14, 27), (30, 25), (41, 29), (42, 43), (30, 46), (15, 45)], CR[2], (CR[3], (14, 26), (30, 24), (40, 28), (30, 30), (16, 31)), (CR[1], (14, 42), (42, 40), (42, 48), (14, 48)))          # 베개
    q = a[:, :30]; m = q[..., 3] > 0; Y1 = Y0 - 2; c.a[Y1:Y1 + h, X0:X0 + 30][m] = q[m]
    k = -b; s = 38
    drape(c, [(s - 3, 30 + k), (s + 6, 23 + k), (s + 18, 20 + k), (s + 32, 22 + k), (s + 44, 27), (s + 56, 26), (s + 66, 22), (s + 76, 24), (s + 80, 32), (s + 81, 48), (s + 80, 58), (s + 62, 56), (s + 44, 59), (s + 24, 57), (s + 6, 59), (s - 3, 56), (s - 5, 42)], BL[2],
          (BL[4], (s - 3, 30 + k), (s + 6, 23 + k), (s + 18, 20 + k), (s + 32, 22 + k), (s + 32, 24 + k), (s + 18, 22 + k), (s + 7, 26 + k), (s, 33 + k)), (BL[3], (s + 7, 26 + k), (s + 18, 22 + k), (s + 32, 24 + k), (s + 40, 29), (s + 20, 30 + k)), (BL[3], (s + 56, 26), (s + 66, 22), (s + 76, 24), (s + 78, 29), (s + 66, 28)),
          (BL[1], (s - 6, 47), (s + 14, 45), (s + 34, 48), (s + 56, 45), (s + 82, 47), (s + 82, 60), (s - 6, 60)), (BL[1], (s + 43, 28), (s + 50, 28), (s + 47, 45), (s + 42, 45)), (BL[1], (s + 3, 34), (s + 6, 34), (s + 4, 44), (s, 44)),
          *[(col, (s + x, 16), (s + x + 5, 16), (s + x + 4, 61), (s + x - 1, 61)) for x, col in ((13, ST[0]), (34, ST[0]), (59, ST[0]))], *[(ST[1], (s + x, 46), (s + x + 5, 46), (s + x + 4, 61), (s + x - 1, 61)) for x in (13, 34, 59)],
          (BL[0], (s - 6, 57), (s + 82, 57), (s + 82, 61), (s - 6, 61)))
    return c
def track():
    """전기반 앞을 지나는 철길 한 마디: 침목 위에 놓인 레일"""
    c = Canvas(64, 8)
    for x in (2, 18, 34, 50): c.rect(x, 4, 12, 4, '#0b1418'); c.rect(x + .7, 4, 10.6, 3, '#3a2c28'); c.rect(x + .7, 4, 10.6, .7, '#6a4e40')
    c.rect(0, 0, 64, 5, '#0b1418'); c.rect(0, .7, 64, 1.4, '#8fa3aa'); c.rect(0, .7, 64, .7, '#c8d6d4'); c.rect(0, 2, 64, 1.4, '#3c4c54'); c.rect(0, 3.3, 64, 1, '#56666c'); return c
def items(): return dict(fallen0=fallen(0), fallen1=fallen(1), crater=crater(), trackL=track(), staffCoil=staff(), staffLay1=laid(1), staffLay0=laid(0), hut0=hut(0), hut1=hut(1), sofaBed0=bed(0), sofaBed1=bed(1))
if __name__ == '__main__':
    import sys; from PIL import Image
    o = Image.new('RGBA', (560, 420), (62, 84, 88, 255)); x = y = m = 0
    for k, v in items().items():
        if x + v.W > 560: x = 0; y += m + 6; m = 0
        o.alpha_composite(Image.fromarray(v.a), (x, y)); x += v.W + 6; m = max(m, v.H)
    o.resize((1680, 1260), 0).convert('RGB').save(sys.argv[1])
