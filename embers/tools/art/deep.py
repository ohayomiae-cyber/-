"""1스테이지 뒤쪽 두 구역(선로 터널, 출구 계단)의 소품과 달리는 막차"""
import numpy as np
from pix import *
from text import text
from metro import S_, Y_, R_, GR, CR, F_, W_, train, board

SH = ['#12101f', '#1f1b38', '#332c58', '#4a4478', '#7a70b4']                              # 승객 그림자의 보라
def niche():
    """선로 벽의 대피소. 지나가는 열차를 피하는 자리"""
    c = Canvas(76, 118); X, Y = c.xy(37.5, 48); arch = lambda r, b: (np.abs(X) < r) & (Y > 0) & (Y < b) | (np.hypot(X, Y) < r) & (Y <= 0)
    c.mask(arch(36, 71), '#56645f'); c.mask(arch(36, 71) & (X < -33), '#8a988a'); c.mask(arch(31, 71), OUT); c.mask(arch(30, 71), '#1a2529'); c.mask(arch(30, 71) & (X < -20), '#11191c'); c.mask(arch(30, 71) & (X > 4), '#223036')
    for y in range(56, 118, 12): c.rect(18, y, 50, 1, '#141d20')
    c.rect(28, 104, 34, 3, S_[3]); c.rect(28, 104, 34, 1, S_[5]); c.rect(31, 107, 3, 10, S_[2]); c.rect(56, 107, 3, 10, S_[2])                                    # 걸터앉는 턱
    c.rect(27, 4, 22, 5, S_[2]); c.rect(27, 4, 22, 1, S_[4]); c.rect(29, 9, 18, 3, '#ffe9a8')
    c.rect(14, 22, 48, 14, OUT); c.rect(15, 23, 46, 12, Y_[2]); c.rect(15, 23, 46, 1, Y_[3]); t = text('대피소', 'Galmuri9'); c.mask(t, OUT, 38 - t.shape[1] / 2, 25); return c.outline()
def signal(on):
    """열차 접근등"""
    c = Canvas(22, 92); c.rect(9, 30, 4, 61, S_[2]); c.rect(9, 30, 1, 61, S_[4]); c.rect(5, 87, 12, 4, S_[1]); c.rect(3, 2, 16, 32, S_[0]); c.rect(3, 2, 16, 1, S_[3]); c.rect(3, 2, 1, 32, S_[2])
    for y, a in ((10.5, on), (25, not on)):
        X, Y = c.xy(10.6, y); d = np.hypot(X, Y); red = y < 20; c.mask(d < 5.6, OUT); c.mask(d < 4.6, (R_[2] if red else GR[2]) if a else ('#2a1412' if red else '#0f2a20'))
        if a: c.mask(np.hypot(X + 1, Y + 1) < 2, R_[3] if red else GR[3])
    return c.outline()
def riders(c, x, y, w, seed):
    """창 너머에 고개를 숙이고 선 승객들"""
    r = np.random.default_rng(seed); n = max(1, int(w // 12)); H = 31
    for i in range(n):
        X = x + 7 + i * (w - 6) / n + r.uniform(-1.5, 1.5); h = r.uniform(17, 22); a, b = SH[1], SH[2]; top = y + H - h
        c.rect(X - 5, top + 8, 10, h - 8, a); c.rect(X - 3, top + 6, 6, 3, a); Xg, Yg = c.xy(X + 1, top + 4); c.mask((np.hypot(Xg, Yg) < 3.8), a); c.rect(X - 5, top + 8, 1, h - 8, b)
def train_run(k):
    """막차 객차. 불이 켜진 창마다 승객이 서 있다"""
    c = train(True); 
    for i in range(4): riders(c, 18 + i * 90 + 45, 19, 36, 7 + i + k * 9)
    c.rect(2, 97, 380, 3, OUT); [(c.rect(x, 96, 22, 8, S_[0]), c.rect(x + 3, 97, 7, 7, S_[2]), c.rect(x + 12, 97, 7, 7, S_[2])) for x in (30, 58, 304, 332)]; return c
def train_head(left=False):
    """막차의 앞머리(오른쪽으로 달린다). left: 뒤집어 그릴 그림이라 행선지 글자만 미리 거꾸로 새긴다"""
    c = Canvas(120, 104); H = 104; X, Y = c.xy(); nose = 96 + np.clip((Y - 6) / 26, 0, 1) * 16 - np.clip((Y - 80) / 20, 0, 1) * 4; body = (X >= 0) & (X < nose) & (Y >= 4) & (Y < H - 6); c.mask(body, S_[3]); c.mask(body & (Y < 7), S_[4]); c.mask((X < 98) & (Y >= 0) & (Y < 5), S_[2]); c.mask(body & (Y > H - 13), S_[1]); c.mask(body & (X > nose - 4), S_[4])
    for y in range(72, H - 12, 3): c.mask(body & (np.abs(Y - y) < .4), S_[2])
    c.mask(body & (Y >= 60) & (Y < 67), '#1f6b46'); c.mask(body & (Y >= 60) & (Y < 61), '#37a06b')
    c.rect(10, 13, 30, H - 25, S_[1]); [(c.rect(11 + q, 14, 14, H - 26, S_[3]), c.rect(11 + q, 14, 1, H - 26, S_[4]), c.rect(14 + q, 20, 8, 30, OUT), c.rect(15 + q, 21, 6, 28, '#ffe9a8'), c.rect(11 + q, 60, 14, 7, '#1f6b46')) for q in (0, 14)]
    w = (X > 56) & (X < nose - 6) & (Y > 16) & (Y < 50); c.mask((X > 54) & (X < nose - 4) & (Y > 14) & (Y < 52), OUT); c.mask(w, '#13262c'); c.mask(w & (np.abs(X - Y - 48) < 4), '#1f3c44'); c.mask(w & (np.abs(X - Y - 38) < 1.4), '#1f3c44'); c.rect(76, 15, 2, 36, OUT)
    c.rect(56, 6, 34, 9, OUT); t = text('막차', 'Galmuri7'); t.m = t.m[:, ::-1] if left else t.m; c.mask(t, '#ffb84a', 73 - t.shape[1] / 2, 7)
    hl = (np.hypot(X - 103, Y - 74) < 6.4); c.mask(hl, OUT); c.mask(np.hypot(X - 103, Y - 74) < 5.2, '#fff8dc'); c.rect(92, 82, 12, 4, R_[2]); c.rect(92, 82, 12, 1, R_[3])
    c.rect(6, H - 6, 92, 5, S_[0]); c.rect(98, 92, 12, 9, S_[1]); c.rect(98, 92, 12, 1, S_[3]); [(c.rect(x, 96, 22, 8, S_[0]), c.rect(x + 3, 97, 7, 7, S_[2]), c.rect(x + 12, 97, 7, 7, S_[2])) for x in (20, 62)]; return c.outline()
def belt(f):
    """무빙워크 발판. 화살표가 흐른다"""
    c = Canvas(48, 12); c.rect(0, 0, 48, 1, S_[5]); c.rect(0, 1, 48, 3, S_[2]); c.rect(0, 4, 48, 7, S_[1]); c.rect(0, 10, 48, 1, OUT)
    for x in range(-12, 60, 12):
        X = x + f * 3; c.rect(X, 1, 1, 3, S_[0]); [c.dots(R(X + 4) + k, R(5) + k, 3, 1, Y_[2]) for k in range(4)]; [c.dots(R(X + 4) + 3 - k, R(5) + 4 + k, 3, 1, Y_[1]) for k in range(4)]
    return c
def handrail():
    """무빙워크 옆 유리 난간"""
    c = Canvas(96, 42); c.rect(0, 8, 96, 32, '#22353a'); [(c.line(x, 38, x + 26, 10, '#2f474d'), c.line(x + 6, 38, x + 32, 10, '#2f474d')) for x in (6, 58)]; c.rect(0, 2, 96, 6, OUT); c.rect(0, 3, 96, 4, S_[1]); c.rect(0, 3, 96, 1, S_[3]); [(c.rect(x, 8, 2, 32, S_[2]), c.rect(x, 8, 1, 32, S_[4])) for x in (0, 48)]; c.rect(0, 38, 96, 4, S_[2]); c.rect(0, 38, 96, 1, S_[4]); return c
def flowers():
    """닫힌 계단 앞에 놓인 국화와 촛불"""
    c = Canvas(92, 34); r = np.random.default_rng(3)
    for x0, n in ((6, 5), (30, 6), (60, 5)):
        c.line(x0 + 2, 30, x0 + 18, 18, '#cfc9ac', 5); c.line(x0 + 2, 31, x0 + 16, 21, '#97927a', 2)
        for i in range(n):
            X, Y = c.xy(x0 + 8 + i * 3.4 + r.uniform(-1, 1), 15 - (i % 3) * 3 + i * .6); d = np.hypot(X, Y); c.mask(d < 4, '#e4e7df'); c.mask((d < 4) & (Y > 1.4), '#a9b3ac'); c.mask(d < 1.5, '#e6c559')
        c.line(x0 + 4, 26, x0 + 20, 15, '#3f6b4c', 2)
    for x, h in ((24, 9), (54, 12), (86, 8)): c.rect(x, 32 - h, 4, h, '#e8dcc0'); c.rect(x + 3, 32 - h, 1, h, '#a89a7c'); c.rect(x + 1, 29 - h, 2, 3, '#ffce70'); c.rect(x + 1, 28 - h, 1, 1, '#fff3c4')
    return c.outline()
def lost(k):
    """그날 두고 간 것들"""
    c = Canvas(54, 18)
    if k == 0: c.rect(4, 11, 14, 5, '#5a3a30'); c.rect(4, 7, 7, 6, '#5a3a30'); c.rect(4, 7, 7, 1, '#8a5c48'); c.rect(3, 15, 16, 2, '#2a1c1c'); c.line(26, 15, 48, 11, '#31527a', 3); c.line(26, 14, 46, 10, '#5a7ca8'); c.line(22, 15, 27, 15, '#a06a40', 2)                 # 구두, 우산
    if k == 1: c.rect(6, 5, 24, 11, '#80503a'); c.rect(6, 5, 24, 1, '#a86c4a'); c.rect(6, 12, 24, 4, '#563228'); c.rect(14, 2, 8, 3, '#563228'); c.rect(16, 9, 3, 3, Y_[2]); c.rect(37, 11, 12, 5, '#a83c4c'); c.rect(37, 11, 12, 1, '#d8707a'); c.rect(47, 13, 2, 4, '#5a2030')         # 서류 가방, 구두
    if k == 2: c.rect(8, 3, 16, 13, '#c88c3e'); c.rect(8, 3, 16, 1, '#ecb858'); c.rect(8, 11, 16, 1, '#8e5a36'); c.rect(12, 7, 8, 1, '#8e5a36'); c.rect(32, 13, 12, 3, CR[2]); c.rect(32, 13, 12, 1, CR[3]); c.rect(36, 10, 9, 3, '#31565a')                                            # 책가방, 책
    return c.outline()
def monitors(on):
    """방재실 감시 화면 여섯 대"""
    c = Canvas(168, 92); c.rect(2, 2, 164, 88, S_[1]); c.rect(2, 2, 164, 1, S_[4]); r = np.random.default_rng(8)
    for j in range(2):
        for i in range(3):
            x, y = 8 + i * 52, 7 + j * 41; c.rect(x, y, 48, 37, S_[2]); c.rect(x, y, 48, 1, S_[4]); c.rect(x + 3, y + 3, 42, 28, OUT); c.rect(x + 4, y + 4, 40, 26, '#0f2621' if on else '#0c1316'); c.rect(x + 36, y + 33, 3, 2, GR[2] if on else R_[1]); [c.rect(x + 6 + k * 4, y + 33, 2, 1, S_[0]) for k in range(5)]
            if on:
                c.rect(x + 4, y + 22, 40, 8, '#1a4438'); c.rect(x + 4, y + 22, 40, 1, '#2f7a62'); [c.rect(x + 8 + k * 9, y + 10, 3, 12, '#1a4438') for k in range(4)]; [c.rect(x + 7 + int(v), y + 17, 2, 6, '#5fbf9a') for v in r.integers(0, 32, 4)]; c.rect(x + 6, y + 6, 8, 1, '#9ff5c8')
            else: c.line(x + 8, y + 26, x + 22, y + 8, '#141f23'); c.line(x + 13, y + 26, x + 27, y + 8, '#141f23')
    return c.outline()
def console(on):
    """방재실 조작대"""
    c = Canvas(150, 40); X, Y = c.xy(); top = (Y >= 6) & (Y < 18) & (X > 14 - Y) & (X < 134 + Y); c.mask(top, S_[3]); c.mask(top & (Y < 7), S_[5]); c.rect(4, 18, 142, 21, S_[1]); c.rect(4, 18, 142, 1, S_[0]); c.rect(4, 19, 142, 1, S_[2]); [c.rect(x, 19, 1, 20, S_[0]) for x in (50, 98)]
    for i in range(26): c.rect(18 + i * 4.4, 9 + i % 2 * 4, 2, 2, ([GR[2], Y_[3], R_[2]][i % 3] if on else S_[1]))
    c.rect(66, 0, 3, 9, S_[1]); c.rect(63, 0, 9, 2, S_[2]); return c.outline()
def memorial():
    """추모 게시판"""
    c = Canvas(104, 66); c.rect(3, 6, 98, 54, '#20303a'); c.rect(3, 6, 98, 1, '#5b747c'); c.rect(5, 60, 4, 5, S_[2]); c.rect(95, 60, 4, 5, S_[2]); t = text('그날을 기억합니다', 'Galmuri9'); c.mask(t, '#e4e7df', 52 - t.shape[1] / 2, 11); r = np.random.default_rng(6)
    for i in range(14): x, y = 9 + (i % 7) * 13 + r.uniform(-1, 1), 27 + i // 7 * 16 + r.uniform(-1.5, 1.5); k = ['#efe9cf', '#e6c559', '#a9c6a6', '#cfc9ac'][int(r.integers(0, 4))]; c.rect(x, y, 10, 11, k); c.rect(x, y, 10, 1, '#ffffff'); [c.rect(x + 2, y + 3 + q * 2, 6 - q, 1, '#7a745c') for q in range(3)]
    return c.outline()
def tape():
    """막아 둔 자리"""
    c = Canvas(120, 46); [(c.rect(x, 6, 4, 38, S_[2]), c.rect(x, 6, 1, 38, S_[4]), c.rect(x - 5, 42, 14, 3, S_[1])) for x in (12, 104)]
    for y in (12, 26): c.rect(14, y, 92, 6, Y_[2]); c.rect(14, y, 92, 1, Y_[3]); [[c.dots(R(x) + k, R(y) + k, 5, 1, OUT) for k in range(9)] for x in range(14, 98, 10)]
    c.rect(42, 14, 36, 17, CR[2]); c.rect(42, 14, 36, 1, CR[3]); t = text('폐쇄', 'Galmuri9'); c.mask(t, R_[1], 60 - t.shape[1] / 2, 17); return c.outline()
def vending():
    c = Canvas(50, 92); c.rect(2, 2, 46, 86, '#5b2f30'); c.rect(2, 2, 46, 1, '#94504a'); c.rect(2, 2, 1, 86, '#94504a'); c.rect(42, 3, 6, 85, '#3a1d22'); c.rect(6, 8, 32, 44, OUT); c.rect(7, 9, 30, 42, '#142126'); c.line(10, 48, 30, 14, '#203238'); c.line(14, 48, 34, 14, '#203238')
    for j in range(3): c.rect(8, 21 + j * 13, 28, 1, S_[2]); [c.rect(10 + i * 7, 14 + j * 13, 4, 7, ['#6a3a3a', '#3a5a6a', '#6a5a34', '#3a5a44'][(i + j) % 4]) for i in range(4) if (i * 3 + j) % 4]
    c.rect(8, 58, 28, 16, '#3a1d22'); c.rect(10, 64, 20, 9, OUT); c.rect(32, 56, 4, 8, S_[2]); c.rect(4, 88, 6, 3, S_[0]); c.rect(38, 88, 6, 3, S_[0]); return c.outline()
def hydrant():
    c = Canvas(42, 62); c.rect(2, 2, 38, 58, R_[1]); c.rect(2, 2, 38, 1, R_[2]); c.rect(2, 2, 1, 58, R_[2]); c.rect(35, 3, 5, 57, R_[0]); t = text('소화전', 'Galmuri7'); c.mask(t, CR[2], 20 - t.shape[1] / 2, 8); c.rect(6, 22, 28, 34, R_[0]); c.rect(7, 23, 26, 32, '#5e1f1a'); c.rect(29, 36, 2, 7, S_[4]); return c.outline()
def linemap():
    """노선도. 끝 역에 가위표"""
    c = Canvas(136, 54); c.rect(2, 2, 132, 50, CR[2]); c.rect(2, 2, 132, 1, '#ffffff'); c.rect(2, 2, 132, 14, '#2f6b52'); t = text('노선 안내', 'Galmuri9'); c.mask(t, CR[3], 7, 4); c.rect(12, 32, 108, 3, '#2f7a5a'); c.line(40, 33, 62, 20, '#b3552f', 3); c.line(62, 20, 116, 20, '#b3552f', 3)
    for i in range(8): x = 12 + i * 15.4; c.rect(x - 2, 30, 6, 6, OUT); c.rect(x - 1, 31, 4, 4, '#ffffff')
    c.rect(116, 28, 10, 10, CR[2]); c.line(117, 29, 125, 37, R_[2], 2); c.line(125, 29, 117, 37, R_[2], 2); t = text('폐쇄', 'Galmuri7'); c.mask(t, R_[1], 110, 40); return c.outline()

def items():
    return dict(niche=niche(), sig0=signal(0), sig1=signal(1), run0=train_run(0), run1=train_run(1), runHead=train_head(), runHeadL=train_head(True), belt0=belt(0), belt1=belt(1), belt2=belt(2), belt3=belt(3), handrail=handrail(), flowers=flowers(), lost0=lost(0), lost1=lost(1), lost2=lost(2), mon0=monitors(0), mon1=monitors(1), console0=console(0), console1=console(1),
                memorial=memorial(), tape=tape(), vending=vending(), hydrant=hydrant(), linemap=linemap(), plateTrk=board('선로 출입 금지', '전원 차단 구역', col='#5a1f1a'), plateGate=board('← 중앙 개찰구', 'TICKET GATE', w=104), plateUp=board('↑ 중앙 개찰구', 'TICKET GATE', w=104))
