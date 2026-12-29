"""2스테이지의 조사 구간: 병실 차트, 간호사실, 기록 보관실, 그리고 그날 밤을 보여 주는 확대 그림. 좌표는 모두 도트."""
import numpy as np
from hospital import D, OUT, S_, W_, F_, CM, G_, SH, R_, GN, swing, dir_sign, sign, monitor
from pix import rgb
from text import text

PP = ['#8f8468', '#b9ae8e', '#d6cba8', '#ebe3c8', '#f6f0dc']; IK = '#2b2a35'; RED = '#a8321f'; BLUE = '#33518a'

# ───────── 종이 ─────────
def paper(W, H, clip=False, seed=0):
    c = D(W, H); r = np.random.default_rng(seed)
    if clip: c.box(0, 8, W, H - 8, '#6e4a30'); c.r(1, 9, W - 2, 2, '#93603a'); c.box(8, 16, W - 16, H - 24, PP[3]); x0, y0, x1, y1 = 9, 17, W - 9, H - 9
    else: c.box(0, 0, W, H, PP[3]); x0, y0, x1, y1 = 1, 1, W - 1, H - 1
    c.r(x0, y0, x1 - x0, 1, PP[4]); c.r(x0, y1 - 2, x1 - x0, 2, PP[1]); c.r(x1 - 2, y0, 2, y1 - y0, PP[2])
    for _ in range(9): c.r(int(r.integers(x0 + 4, x1 - 20)), int(r.integers(y1 - 9, y1 - 3)), int(r.integers(4, 16)), 1, PP[2])
    if clip: c.box(W // 2 - 26, 0, 52, 17, S_[3]); c.r(W // 2 - 25, 1, 50, 2, S_[5]); c.box(W // 2 - 8, 3, 16, 7, S_[1])
    return c
def lines(c, rows, x, y, gap=21):
    """rows: (글, 색, 글꼴) 또는 글"""
    for i, q in enumerate(rows):
        s, col, font = (q if isinstance(q, tuple) else (q, IK, 'Galmuri7')) if not (isinstance(q, tuple) and len(q) == 2) else (*q, 'Galmuri7'); s and c.tx(s, x, y + i * gap, col, font, False)
def rule(c, x0, x1, y, col=PP[1]): c.r(x0, y, x1 - x0, 1, col)
def ecgline(c, x, y, w, col, flat=0, back=0):
    """종이에 찍힌 심전도. flat 부터 back 까지는 멎어 있다"""
    p = None
    for i in range(w):
        u = (i % 34) / 34; v = 0 if flat <= i < back else (-10 if .3 < u < .36 else 5 if .36 <= u < .42 else -3 if .6 < u < .75 else 0); a = y + v; q = a if p is None else p; c.r(x + i, min(a, q), 1, abs(a - q) + 1, col); p = a
def chart(num, at, back):
    """병실 차트: 이 사람도 한 번 멎었다가 돌아왔다"""
    c = paper(268, 200, True, int(num)); c.tx(f'환자 기록  {num}호', 24, 26, IK, 'Galmuri9', False); rule(c, 22, 246, 48, IK)
    lines(c, [(f'{at}   심장 멎음', RED), f'{back}   금빛 관을 이음', f'{back}   맥박 돌아옴  54'], 24, 58, 24); rule(c, 22, 246, 134); ecgline(c, 24, 158, 220, RED, 64, 132); c.r(88, 170, 68, 1, RED); c.tx('심장 멎음', 122, 173, RED); return c
def memo():
    """간호사실의 인계 노트"""
    c = paper(330, 170, False, 5); [c.ds(x, 7, 3, OUT) for x in range(20, 320, 22)]; c.tx('야간 인계 사항', 20, 18, IK, 'Galmuri9', False); rule(c, 18, 312, 40, IK)
    lines(c, [('· 관을 뽑으면 그대로 심장이 멎는다. 절대 금지.', RED), '· 지하 1번은 우리가 오기 훨씬 전부터 있던 환자.', ('· 선생님 자신의 생명도 1번에게 불어넣고 계심.', RED)], 20, 51, 26); [rule(c, 18, 312, 69 + i * 26, PP[2]) for i in range(3)]; c.tx('지하 1번이 누구길래?', 176, 138, BLUE, mid=False); return c
def state():
    """병실 환자 상태표. 위층은 다들 나아 가는데 지하 1번만 살릴 수 없는 몸이라는 것이 한눈에 보이게 한다"""
    c = paper(384, 252, False, 17); c.tx('병실 환자 상태표', 20, 14, IK, 'Galmuri9', False); rule(c, 18, 366, 36, IK); [c.tx(t, x, 42, '#6a5a3a', mid=False) for t, x in (('병실', 20), ('상태', 82), ('맥박', 254), ('판정', 312))]; rule(c, 18, 366, 58, PP[1]); GRN = '#2f7a4a'
    for i, (n, a, z, col) in enumerate((('301호', '폐렴. 열이 내림.', '회복 중', GRN), ('302호', '갈비뼈 골절 1곳. 붙는 중.', '회복 중', GRN), ('303호', '심부전. 약이 잘 들음.', '치료 중', '#a8741f'), ('305호', '맹장 수술 마침.', '퇴원 예정', GRN))):
        y = 64 + i * 20; c.tx(n, 20, y, IK, mid=False); c.tx(a, 82, y, IK, mid=False); ecgline(c, 254, y + 8, 48, col); c.tx(z, 312, y, col, mid=False); rule(c, 18, 366, y + 15, PP[2])
    c.r(12, 148, 360, 94, RED); c.r(14, 150, 356, 90, '#e6c3ac'); c.r(14, 150, 356, 1, '#f3dcc8'); c.tx('지하 1번', 20, 158, RED, 'Galmuri9', False)
    lines(c, [('전신 감전', IK), ('심장마비', IK), ('골절 32곳', IK), ('자발 호흡 · 뇌파 없음', IK)], 96, 158, 20); ecgline(c, 20, 224, 62, RED, 0, 99); c.r(20, 225, 62, 1, RED)
    x, y, w, h = 258, 155, 106, 80; [c.r(x + k, y + k, w - 2 * k, h - 2 * k, q) for k, q in ((0, RED), (3, '#f0d8c4'), (5, RED), (6, '#f0d8c4'))]; stamp(c, '소생', x + w // 2, y + 11); stamp(c, '불가', x + w // 2, y + 42); return c
def stamp(c, t, x, y):
    """두 배로 키우되 모서리를 다듬은 굵은 도장 글자"""
    g = text(t, 'Galmuri9').m; g = np.pad(g, 1); n, s, w, e = np.roll(g, 1, 0), np.roll(g, -1, 0), np.roll(g, 1, 1), np.roll(g, -1, 1); o = np.zeros((g.shape[0] * 2, g.shape[1] * 2), bool)
    o[0::2, 0::2] = np.where((w == n) & (w != s) & (n != e), w, g); o[0::2, 1::2] = np.where((n == e) & (n != w) & (e != s), e, g); o[1::2, 0::2] = np.where((w == s) & (w != n) & (s != e), w, g); o[1::2, 1::2] = np.where((s == e) & (w != s) & (n != e), e, g)
    o |= np.roll(o, 1, 1); ys, xs = np.nonzero(o); ys, xs = ys - ys.min(), xs - xs.min(); c.a[ys + y, xs + x - (xs.max() + 1) // 2] = (*rgb(RED), 255)
def age(c, k, seed=3):
    """종이를 묵힌다. k = 1 누렇게 바램, 2 가장자리가 삭고 귀퉁이가 떨어져 나감"""
    r = np.random.default_rng(seed); H, W = c.a.shape[:2]; Y, X = np.mgrid[:H, :W]; e = np.minimum(np.minimum(X, W - 1 - X), np.minimum(Y, H - 1 - Y)) + 0.
    n = sum(np.sin(X * a + p) * np.cos(Y * b + q) for a, b, p, q in r.random((5, 4)) * (.12, .12, 6, 6)) * 2.4; t = np.array([(1, .955, .84), (.93, .82, .64)][k - 1]); f = np.ones((H, W, 3)) * t
    for d, m in (((12, .95), (5, .9)), ((26, .92), (13, .84), (6, .74)))[k - 1]: f[e + n < d] *= (m, m * .96, m * .88)
    for _ in range((2, 5)[k - 1]): x, y, q = r.integers(20, W - 20), r.integers(20, H - 20), r.integers(9, 22); d = np.hypot(X - x, (Y - y) * 1.15) + n; f[(d < q) & (d > q - 2)] *= (.9, .84, .74); f[d < q - 2] *= (.97, .94, .88)
    c.a[..., :3] = np.clip(c.a[..., :3] * f, 0, 255).astype(np.uint8)
    if k == 2:                                                                                      # 떨어져 나간 귀퉁이와 좀먹은 자리
        g = np.zeros((H, W), bool); tri = lambda x, y, w, h: (np.abs(X - x) / w + np.abs(Y - y) / h + n * .035) < 1; [np.logical_or(g, tri(*q), out=g) for q in ((W, 0, 44, 30), (0, H, 30, 40), (W, H * .62, 11, 16), (W * .4, H, 20, 9))]
        for x, y in zip(r.integers(8, W - 8, 30), r.integers(6, H - 6, 30)): g |= (np.hypot(X - x, Y - y) < 2.2) & (min(x, y, W - x, H - y) < 17)
        o = np.zeros_like(g); [np.logical_or(o, np.roll(g, d, (0, 1)), out=o) for d in ((0, 1), (0, -1), (1, 0), (-1, 0))]; c.a[o & ~g, :3] = rgb('#5a4028'); c.a[g] = 0
    return c
def record(k=0):
    """지하 1번 침대의 경과 기록. k = 0 이번 주, 1 몇 해 전, 2 그보다 훨씬 오래전. 날짜만 다르고 적힌 말은 똑같다"""
    c = paper(320, 214, k == 0, 9 + k); y = 27 if k == 0 else 20; c.tx('지하 집중치료실 1번 침대   경과 기록', 24, y, IK, 'Galmuri9', False); rule(c, 22, 298, y + 22, IK); day = [(9, 5), (3, 11), (6, 23)][k]
    for i in range(4): c.tx(f'{day[0]}월 {day[1] + i}일', 26, y + 32 + i * 23, '#6a5a3a', mid=False); c.tx('변화 없음', 118, y + 32 + i * 23, IK, mid=False); rule(c, 22, 298, y + 49 + i * 23, PP[2])
    c.tx('내일 한 번만 더 해 보자.', 26, y + 130, BLUE, mid=False); c.ln(24, y + 146, 176, y + 144, BLUE); c.tx('아스클레피오스', 214, y + 152, '#6a5a3a', mid=False); return age(c, k, 5 + k) if k else c
def log(k):
    """처음 숨이 멎은 밤의 근무 일지. k 줄까지 보인다"""
    c = paper(336, 214, False, 11); c.tx('근무 일지', 20, 14, IK, 'Galmuri9', False); rule(c, 18, 318, 36, IK); rows_ = [(('04시 02분', RED), '1번 침대 환자, 숨이 멎음.', ''), (('04시 03분', IK), '선생님이 손으로 숨을 불어넣으심.', '교대를 거부하심.'), (('04시 17분', RED), '심장이 멎음.', '환자가 아직 손을 쥐고 있다고 하심.')]
    for i, (a, b, d) in enumerate(rows_[:k]): y = 46 + i * 56; c.tx(a[0], 20, y, a[1], mid=False); c.tx(b, 88, y, IK, mid=False); d and c.tx(d, 88, y + 22, IK, mid=False); rule(c, 18, 318, y + 44, PP[2])
    return age(c, 2, 8)
def death():
    """사망 시각만 비어 있는 기록지"""
    c = paper(300, 200, False, 13); c.tx('사 망 기 록', 150, 18, IK, 'Galmuri9'); rule(c, 40, 260, 40, IK); rule(c, 40, 260, 42, IK)
    for y, a, b in ((56, '장소', '지하 집중치료실 1번 침대'), (86, '담당', '아스클레피오스')): c.tx(a, 30, y, '#6a5a3a', mid=False); c.tx(b, 92, y, IK, mid=False); rule(c, 26, 274, y + 20)
    c.fr(24, 118, 252, 46, IK); c.tx('사망 시각', 34, 134, IK, mid=False); [c.r(x, 154, 14, 1, PP[0]) for x in range(112, 262, 20)]
    for x, y in ((150, 146), (152, 147), (151, 149)): c.r(x, y, 2, 2, BLUE)                                          # 펜을 댔다가 뗀 자국
    return age(c, 2, 12)

# ───────── 간호사실 ─────────
def board(big=False):
    """중앙 감시판: 화면 여덟. 숫자와 파형은 게임이 그린다. big: 확대 그림(한 화면 88x92, 첫 화면의 왼쪽 위 = 12, 24)"""
    names = ['처치실', '300', '301', '302', '303', '305', '306', '지하 1']
    if big:
        c = D(388, 226); c.box(0, 0, 388, 226, '#2a363c'); c.r(1, 1, 386, 2, '#52666c'); c.tx('중앙 감시판', 194, 7, '#b9c9bd')
        for i, n in enumerate(names):
            x, y = 12 + i % 4 * 92, 24 + i // 4 * 98; last = i == 7; c.box(x, y, 88, 92, '#c9c6b0' if not last else '#8f6c34'); c.r(x + 1, y + 1, 86, 1, '#efe9d2' if not last else '#f9db7e'); c.box(x + 4, y + 4, 80, 84, '#07130f'); c.tx(n, x + 9, y + 9, '#9ff5c8' if i < 7 else '#f9db7e', mid=False)
        return c
    c = D(214, 110); c.box(0, 0, 214, 110, '#2a363c'); c.r(1, 1, 212, 2, '#52666c'); c.r(4, 104, 206, 3, '#1b252a')
    for i in range(8):
        x, y = 7 + i % 4 * 51, 7 + i // 4 * 48; last = i == 7; c.box(x, y, 47, 44, '#c9c6b0' if not last else '#8f6c34'); c.r(x + 1, y + 1, 45, 1, '#efe9d2' if not last else '#f9db7e'); c.box(x + 3, y + 3, 41, 34, '#07130f'); c.r(x + 5, y + 39, 3, 3, GN[2] if i < 7 else G_[4])
    return c
def station():
    """간호사실의 긴 책상. 작은 화면, 전화, 스탠드, 펼쳐진 인계 노트"""
    c = D(258, 96); c.box(0, 34, 258, 62, '#3a5a58'); c.r(1, 35, 256, 6, CM[2]); c.r(1, 35, 256, 1, CM[3]); c.r(1, 40, 256, 1, CM[0]); [c.box(x, 47, 58, 40, '#33504e') or c.r(x + 1, 48, 56, 1, '#517572') or c.r(x + 23, 64, 12, 3, S_[4]) for x in (8, 72, 136, 194)]; c.r(1, 89, 256, 6, F_[1])
    c.box(14, 6, 46, 27, '#c9c6b0'); c.r(17, 9, 40, 20, '#07130f'); [c.r(21, 12 + i * 4, 26 - i * 6, 1, '#3fbf8a') for i in range(4)]; c.r(30, 33, 14, 2, S_[2]); c.box(66, 28, 30, 6, S_[3]); [c.r(x, 29, 2, 2, S_[5]) for x in range(68, 94, 4)]
    c.box(108, 22, 24, 12, '#2f2f3a'); c.r(110, 18, 20, 4, OUT); c.r(111, 18, 18, 3, '#4a4a58'); [c.r(x, y, 2, 2, '#c4be9e') for x in (114, 119, 124) for y in (25, 29)]
    c.box(150, 27, 50, 7, PP[3]); c.r(174, 27, 1, 7, PP[0]); c.r(154, 30, 16, 1, PP[0]); c.r(179, 30, 16, 1, RED); c.r(222, 12, 2, 20, S_[3]); c.box(214, 30, 20, 4, S_[2]); c.r(208, 6, 26, 8, OUT); c.r(209, 7, 24, 6, '#2f6a5e'); c.r(209, 12, 24, 2, '#fff3c4'); return c
def cork():
    """근무표와 쪽지가 붙은 게시판"""
    c = D(120, 84); c.box(0, 0, 120, 84, '#6e4a30'); c.r(3, 3, 114, 78, '#9a7448'); r = np.random.default_rng(3); [c.r(int(x), int(y), 2, 1, '#7d5a38') for x, y in zip(r.integers(4, 114, 90), r.integers(4, 80, 90))]
    for x, y, w, h, k in ((9, 9, 48, 34, PP[3]), (63, 7, 22, 24, '#e6d27a'), (91, 11, 22, 30, PP[4]), (12, 50, 28, 26, PP[4]), (47, 48, 40, 28, '#b9d0c4'), (93, 50, 20, 22, '#e0b494')): c.r(x + 1, y + 1, w, h, '#5a3c26'); c.r(x, y, w, h, k); c.r(x + w // 2, y - 1, 3, 3, RED); [c.r(x + 3, y + 6 + i * 5, w - 6 - i % 3 * 4, 1, PP[0]) for i in range((h - 8) // 5)]
    return c
def clip():
    """침대 발치에 걸린 차트"""
    c = D(17, 24); c.box(0, 2, 17, 22, '#6e4a30'); c.r(2, 5, 13, 17, PP[3]); c.r(2, 5, 13, 1, PP[4]); [c.r(4, y, 9 - i % 2 * 3, 1, PP[0]) for i, y in enumerate((8, 11, 14, 17))]; c.r(4, 19, 9, 1, RED); c.box(5, 0, 7, 5, S_[4]); return c

# ───────── 기록 보관실 ─────────
SHF = ['#1d282d', '#33444a', '#4a6066', '#6c868a', '#93aaaa']; BND = [('#7a3a2c', '#a8573c'), ('#38566a', '#567c90'), ('#6a6448', '#948c64'), ('#4a5f4c', '#6c8a6a'), ('#5a4a62', '#7c6a86'), ('#8a7a54', '#b4a478')]
def files(c, x, y, w, h, r):
    """한 칸을 채운 서류철과 상자"""
    e = x + w
    while x < e - 5:
        if r.random() < .16 and e - x > 26: k = 24; c.box(x, y + h - 20, k, 20, '#7d6440'); c.r(x + 1, y + h - 19, k - 2, 2, '#a88a5a'); c.r(x + 6, y + h - 12, 12, 6, PP[3]); x += k + 1; continue
        if r.random() < .1: x += 7; continue
        a, b = BND[int(r.integers(len(BND)))]; k = int(r.integers(5, 8)); t = int(r.integers(0, 5)); c.r(x, y + t, k, h - t, a); c.r(x, y + t, 1, h - t, b); c.r(x + 1, y + t, k - 1, 1, b); c.r(x + 2, y + t + 6, max(1, k - 3), 5, PP[3]); c.r(x + k - 1, y + t, 1, h - t, SHF[0]); x += k
def shelf(seed=1, W=108, H=172):
    c = D(W, H); r = np.random.default_rng(seed); c.box(0, 0, W, H, SHF[1]); c.r(1, 1, W - 2, 3, SHF[3]); c.r(1, 1, 4, H - 2, SHF[2]); c.r(W - 5, 1, 4, H - 2, SHF[2]); c.r(1, 1, 1, H - 2, SHF[4])
    for i in range(5): y = 7 + i * 32; c.r(5, y, W - 10, 28, SHF[0]); files(c, 6, y + 3, W - 12, 25, r); c.r(5, y + 28, W - 10, 3, SHF[3]); c.r(5, y + 28, W - 10, 1, SHF[4])
    c.r(5, H - 6, W - 10, 5, SHF[2]); return c
def mover(W=72, H=216):
    """길을 막은 이동식 서가. 옆면의 바퀴 손잡이를 케우스가 문다(중심 36, 118)"""
    c = D(W, H); c.box(0, 0, W, H - 6, SHF[2]); c.r(1, 1, W - 2, 3, SHF[4]); c.r(1, 1, 3, H - 8, SHF[3]); c.r(W - 4, 1, 3, H - 8, SHF[1]); c.box(9, 12, W - 18, 42, SHF[1]); c.box(14, 18, W - 28, 16, PP[3]); c.r(18, 22, W - 38, 1, IK); c.r(18, 26, W - 44, 1, IK); c.box(9, 62, W - 18, 118, SHF[1]); c.r(10, 63, W - 20, 1, SHF[3])
    Y, X = np.mgrid[:H, :W]; d = np.hypot(X - 35.5, Y - 118)
    for a, b, k in ((18, 24, OUT), (19, 23, S_[4]), (21.6, 23, S_[5])): c.a[(d >= a) & (d <= b)] = (*rgb(k), 255)
    for i in range(3): t = i * 2.094 + .3; [c.ln(35, 118, 35 + np.sin(t) * 20, 118 - np.cos(t) * 20, k, w) for k, w in ((OUT, 5), (S_[4], 3))]
    c.ds(35.5, 118, 6, OUT); c.ds(35.5, 118, 4.6, '#c39446'); c.ds(34.5, 117, 2, '#f9db7e'); [(c.ds(x, H - 6, 5.4, OUT), c.ds(x, H - 6, 4, S_[3])) for x in (14, W - 15)]; c.r(9, 186, W - 18, 12, '#b98f2e'); [c.ln(12 + i * 12, 197, 18 + i * 12, 187, OUT, 3) for i in range(4)]; return c
def cage():
    """기록을 꺼내 보는 책상과 스탠드. 서랍 하나가 열려 있다"""
    c = D(132, 84); c.box(0, 30, 132, 8, '#7d5a38'); c.r(1, 31, 130, 2, '#a87c4c'); c.box(6, 38, 44, 46, '#5a3c26'); [(c.box(9, y, 38, 13, '#6e4a30'), c.r(25, y + 5, 7, 2, G_[3])) for y in (41, 68)]; c.box(4, 54, 48, 14, '#7d5a38'); c.r(8, 50, 34, 5, PP[3]); c.r(12, 48, 34, 4, PP[4]); c.r(5, 55, 46, 1, '#a87c4c'); c.r(120, 38, 6, 46, OUT); c.r(121, 38, 4, 46, '#6e4a30')
    c.box(66, 25, 42, 6, PP[3]); c.r(70, 27, 24, 1, IK); c.box(56, 22, 22, 9, '#33518a'); c.r(57, 23, 20, 1, '#567ab0'); c.r(116, 8, 2, 22, S_[3]); c.box(110, 27, 14, 4, S_[2]); c.r(100, 2, 26, 9, OUT); c.r(101, 3, 24, 6, '#2f6a5e'); c.r(101, 8, 24, 3, '#fff3c4'); return c
def stacks():
    """침대 곁에 허리 높이로 쌓인 경과 기록. 아래로 갈수록 낡은 종이다"""
    c = D(96, 92); r = np.random.default_rng(6); T_ = [('#5e4a30', '#7a6240'), ('#7d6744', '#9a8258'), ('#a08c62', '#bca97c'), ('#bfae88', '#d8caa6'), ('#d9cda9', '#ebe3c8')]
    for x, w, top in ((2, 32, 30), (60, 34, 44), (30, 36, 8)):
        y = 92; n = (92 - top) // 7
        for i in range(n):
            h = 7; y -= h; dx = int(r.integers(-2, 3)); a, b = T_[min(4, int(i / n * 5.2))]; c.box(x + dx, y, w, h, a); c.r(x + dx + 1, y + 1, w - 2, 1, b); [c.r(x + dx + 2 + int(q), y + 3 + j * 2, int(r.integers(6, 14)), 1, b) for j, q in enumerate(r.integers(0, w - 16, 2))]
            if i % 3 == 1: c.r(x + dx + w // 2, y, 2, h, '#6a3a2c')                                       # 묶은 끈
    c.box(33, 5, 30, 4, PP[4]); c.r(36, 6, 18, 1, IK); c.ln(50, 4, 58, 1, BLUE, 2); return c

# ───────── 그날 밤 ─────────
def _dim(a, k): b = a.copy(); b[..., :3] = (b[..., :3] * np.array(k)).astype(np.uint8); return b
def night(k):
    """옛날의 집중치료실, 새벽 네 시. 침대 곁의 등 하나만 켜 두고 손으로 숨을 불어넣는다. k = 눌렀다 뗐다"""
    import asclepius as A; W, H = 320, 190; c = D(W, H); c.r(0, 0, W, H, '#18262c'); c.r(0, 0, W, 20, '#111c21'); [c.r(x, 20, 1, 122, '#1e2f36') for x in range(0, W, 40)]; c.r(0, 96, W, 3, '#2a3f46'); c.r(0, 142, W, 48, '#141f24'); c.r(0, 142, W, 2, '#33494f')
    c.r(8, 27, 104, 2, '#5f7672'); [(c.r(x, 29, 9, 106 + (x // 9 % 2) * 2, q), c.r(x, 29, 1, 106, '#223539'), c.r(x + 3, 26, 2, 4, '#7d9490')) for x, q in ((12 + i * 9, ('#34504e', '#2b4445', '#3a5955')[i % 3]) for i in range(11))]      # 침대 곁에 드리운 가림막
    from hospital import old_vent, clock_small; c.put(_dim(old_vent().a, (.7, .74, .8)), 236, 52); c.put(_dim(clock_small(4, 12, 15).a, (.8, .84, .88)), 186, 24); Y, X = np.mgrid[:H, :W]
    m, _ = A.asclepius.draw(dict(snake=0, hands='press', head='bow', jit=k)); b, _ = A.sickbed.draw(dict(who='old', br=k)); m = m.copy(); g = (m[..., 0] > 150) & (m[..., 1] > 110) & (m[..., 2] < 110); m[g] = (*A.C['b'], 255) if 'b' in A.C else (40, 60, 60, 255); c.put(m, 112, 47); c.put(b, 112, 47)
    c.box(40, 116, 38, 26, '#3a4a4a'); c.r(41, 117, 36, 2, '#5f7672'); c.r(43, 128, 32, 1, '#22302f'); c.r(57, 100, 3, 16, OUT); c.box(48, 112, 20, 4, S_[3]); [c.r(51 - i // 2, 88 + i, 15 + i // 2 * 2, 1, '#e9c56c' if i > 8 else '#c99a48') for i in range(12)]; c.r(49, 99, 19, 1, '#fff3c4')      # 탁자 위의 등
    d = np.hypot((X - 58) / 1.5, Y - 104); f = np.full((H, W, 3), .55); f *= (.86, .96, 1.12)
    for q, w in ((170, .74), (128, .95), (88, 1.16), (52, 1.36), (26, 1.6)): f[d < q] = np.array([1.08, 1., .84]) * w
    f[(X > 43) & (X < 73) & (Y > 86) & (Y < 101)] = 1; c.a[..., :3] = np.clip(c.a[..., :3] * f, 0, 255).astype(np.uint8); c.fr(0, 0, W, H, OUT); c.fr(1, 1, W - 2, H - 2, S_[1]); return c

PT = ['#4a3440', '#97706b', '#c4a093', '#dec3b2', '#efdccf']; DR = ['#3a1f28', '#8d5547', '#bd8068', '#dba285', '#efc4a4']            # 환자의 손, 그의 손
def grip(k):
    """침대 위의 두 손. 환자의 손은 손바닥을 위로 하고 누워 있고, 그의 손이 위에서 가로질러 쥐고 있다.
    k = 0 그날 밤(환자의 손가락도 그의 손등을 감아쥐었다), 1 지금(환자의 손가락은 펴진 채 놓여 있고, 쥔 것은 그의 손뿐이다)"""
    from hands import Scene, Hand
    W, H = 340, 190; c = D(W, H); dk = ['#101a22', '#16232c', '#1e2f39', '#2a3f49'] if k == 0 else ['#1b2c30', '#28403f', '#365452', '#4a6e68']
    c.r(0, 0, W, H, dk[0]); c.r(0, 58, W, H, dk[2]); Y, X = np.mgrid[:H, :W]; c.r(0, 57, W, 2, dk[3])
    for x0, y0, x1, y1, w in ((0, 84, 60, 76, 5), (40, 180, 170, 164, 6), (214, 176, 332, 150, 5), (286, 92, 340, 80, 4), (0, 160, 52, 172, 5), (150, 188, 236, 178, 4)): c.ln(x0, y0, x1, y1, dk[1], w); c.ln(x0, y0 - w, x1, y1 - w, dk[3], 2)
    S = Scene(W, H, (-.4, -.66, .64)); pt, dr = S.material(PT), S.material(DR); q = 8.4
    o = [(10, 16, 10), (6, 14, 8), (8, 18, 12), (14, 24, 16)] if k else [(66, 74, 34), (64, 78, 36), (62, 80, 38), (60, 78, 40)]
    p = Hand(S, (88, 116, 0), (1, -.02, 0), (0, .16, -1), q, right=False, bend=o, fan=(6, 1, -4, -10), thumb=((.66, .7, .1), (.84, .5, -.1), (.93, .3, -.2)) if k else ((.62, .66, -.35), (.84, .2, -.5), (.8, -.3, -.5)), nail=(.1, .75, .66), mat=pt, fore=((-1, .1, .02), 14, 2.3, pt))
    h = Hand(S, (206, 50, 35), (-.42, .9, -.06), (.12, .16, 1), q, right=False, bend=[(30, 74, 46), (32, 78, 46), (36, 80, 46), (42, 78, 46)], fan=(5, 1, -2, -6), thumb=((.6, .74, -.36), (.86, .34, -.34), (.93, -.05, -.4)), nail=(.1, .35, .93), mat=dr, fore=((.56, -.82, .06), 16, 2.6, dr))
    p.band(2.6, 4.2, .1, S.material(['#8f8468', '#b9ae8e', '#d6cba8', '#efe7cf', '#fbf6e4'])); p.band(8.4, 16, .7, S.material(['#35485a', '#4f667c', '#7189a0', '#94abc0', '#c3d3de']), 1.1)                          # 손목띠와 환자복 소매
    if k == 0: p.nails('#e8d2c6', PT[1], (0, 1, 2, 3))
    h.nails('#f2d2b8', DR[1], (4,)); h.creases(DR[1]); a = S.bake(OUT); on = np.isin(S.id, [h.palm, h.fore]); g = D(W, H)
    if k:                                                                                                                      # 금빛 핏줄이 손등까지 번져 있다
        for q0, q1 in (((256, -4), (234, 22)), ((234, 22), (222, 27)), ((222, 27), (203, 53)), ((203, 53), (184, 66)), ((203, 53), (198, 80)), ((234, 22), (228, 40)), ((184, 66), (172, 68)), ((198, 80), (188, 94))): g.ln(*q0, *q1, G_[2], 3); g.ln(q0[0], q0[1] - 1, q1[0], q1[1] - 1, G_[4], 1)
        m = on & (g.a[..., 3] > 0) & (S.T > 0); a[m] = g.a[m]
    c.put(a, 0, 0); [c.r(x, 108, 5, 2, IK) or c.r(x, 113, 4, 2, IK) for x in (57,)]
    if k == 0: f = np.hypot((X - 176) / 1.4, Y - 96); [c.a.__setitem__((f > r, slice(0, 3)), (c.a[f > r, :3] * .7).astype(np.uint8)) for r in (74, 98, 122)]
    c.fr(0, 0, W, H, OUT); c.fr(1, 1, W - 2, H - 2, S_[2]); return c

def items():
    import hospital as h
    o = dict(clip=clip(), chart301=chart('301', '02:40', '02:41'), chart302=chart('302', '23:15', '23:16'), docMemo=memo(), docState=state(), docRecord=record(), docRecord2=record(1), docRecord3=record(2), docLog1=log(1), docLog2=log(2), docLog3=log(3), docDeath=death(), board=board(), boardBig=board(True), station=station(), cork=cork(),
             shelf0=shelf(1), shelf1=shelf(2), shelf2=shelf(5, 72), mover=mover(), archdesk=cage(), stacks=stacks(), night0=night(0), night1=night(1), grip0=grip(0), grip1=grip(1), signNurse=dir_sign('간호사실'), signArch=dir_sign('기록 보관실'),
             swingN0=swing(0, '간호사실'), swingN1=swing(1, '간호사실'), swingR0=swing(0, '기록 보관실'), swingR1=swing(1, '기록 보관실'), elevU1=h.elevator(1, '3F'), bay300=h.bay(True, '300', 3), swingE1=swing(1, '응급실'), signEr=dir_sign('응급실'))
    return o
