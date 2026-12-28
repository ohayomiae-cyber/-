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
    lines(c, [(f'{at}   심장 멎음', RED), f'{back}   금빛 관을 이음', f'{back}   맥박 돌아옴  54'], 24, 58, 24); rule(c, 22, 246, 134); ecgline(c, 24, 158, 220, RED, 64, 132); c.r(88, 170, 68, 1, RED); c.tx('멎음', 122, 173, RED); return c
def memo():
    """간호사실의 인계 노트"""
    c = paper(330, 214, False, 5); [c.ds(x, 7, 3, OUT) for x in range(20, 320, 22)]; c.tx('야간 인계 사항', 20, 18, IK, 'Galmuri9', False); rule(c, 18, 312, 40, IK)
    lines(c, ['· 선생님이 환자들을 금빛 관 한 줄로 이으심.', '· 한 사람이 멎으면 나머지가 나눠 주는 방식.', ('· 관을 뽑으면 그 사람은 그대로 멎음. 절대 금지.', RED), '· 지하 1번 침대는 받기만 함.', '· 이유를 여쭤봐도 대답이 없으심.'], 20, 52, 26); c.r(18, 144, 230, 2, RED); [rule(c, 18, 312, 69 + i * 26, PP[2]) for i in range(5)]; c.tx('지하 1번이 누구길래?', 176, 188, BLUE, mid=False); return c
def order():
    """제우스의 지시문"""
    c = paper(320, 214, False, 7); c.r(1, 1, 318, 30, '#22304a'); c.tx('제우스 님 지시 사항', 160, 8, '#f2e6b4', 'Galmuri9'); c.art(['...yy', '..yy.', '.yyyy', '...yy', '..yy.', '.yy..', '.y...'], 22, 12, dict(y='#f2d066'))
    lines(c, ['받는 곳   중앙재생병원 아스클레피오스', '', '숨이 멎은 환자를 되살리는 일을 금지합니다.', '따르지 않으면 병원의 전기를 끊겠습니다.'], 22, 44, 22); rule(c, 20, 300, 66); rule(c, 20, 300, 142)
    for r0, r1 in ((19, 21), (15, 16)): Y, X = np.mgrid[:214, :320]; d = np.hypot(X - 268, Y - 178); c.a[(d >= r0) & (d <= r1)] = (*rgb(RED), 255)
    c.tx('경고', 268, 172, RED); c.tx('환자부터.', 28, 162, BLUE, 'Galmuri9', False); c.ln(26, 184, 104, 181, BLUE); return c
def record():
    """지하 1번 침대의 기록"""
    c = paper(320, 214, True, 9); c.tx('지하 집중치료실 1번 침대', 24, 27, IK, 'Galmuri9', False); rule(c, 22, 298, 49, IK)
    lines(c, ['수술 잘 끝남.', '스스로 숨 쉬는 연습 중. 많이 좋아짐.', ('내일 아침 8시   호흡기 떼기', BLUE), ('내일 낮   퇴원', BLUE)], 24, 60, 27); [rule(c, 22, 298, 78 + i * 27, PP[2]) for i in range(4)]; c.ds(204, 121, 0, BLUE)
    c.tx('짐 싸 두셨음. 신나 하심!', 24, 176, '#6a5a3a', mid=False); return c
def log(k):
    """그날 밤의 근무 일지. k 줄까지 보인다"""
    c = paper(336, 214, False, 11); c.tx('근무 일지', 20, 14, IK, 'Galmuri9', False); rule(c, 18, 318, 36, IK); rows_ = [(('04시 00분', RED), '병원 전기 끊김. 1번 침대 호흡기 멈춤.', ''), (('04시 03분', IK), '선생님이 손으로 숨을 불어넣으심.', '교대를 거부하심.'), (('04시 17분', RED), '맥박 없음.', '환자가 손을 잡고 있다고 하심.')]
    for i, (a, b, d) in enumerate(rows_[:k]): y = 46 + i * 56; c.tx(a[0], 20, y, a[1], mid=False); c.tx(b, 88, y, IK, mid=False); d and c.tx(d, 88, y + 22, IK, mid=False); rule(c, 18, 318, y + 44, PP[2])
    return c
def death():
    """사망 시각만 비어 있는 기록지"""
    c = paper(300, 200, False, 13); c.tx('사 망 기 록', 150, 18, IK, 'Galmuri9'); rule(c, 40, 260, 40, IK); rule(c, 40, 260, 42, IK)
    for y, a, b in ((56, '장소', '지하 집중치료실 1번 침대'), (86, '담당', '아스클레피오스')): c.tx(a, 30, y, '#6a5a3a', mid=False); c.tx(b, 92, y, IK, mid=False); rule(c, 26, 274, y + 20)
    c.fr(24, 118, 252, 46, IK); c.tx('사망 시각', 34, 134, IK, mid=False); [c.r(x, 154, 14, 1, PP[0]) for x in range(112, 262, 20)]
    for x, y in ((150, 146), (152, 147), (151, 149)): c.r(x, y, 2, 2, BLUE)                                          # 펜을 댔다가 뗀 자국
    c.tx('(빈칸)', 0, -40, IK); return c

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
def bag():
    """퇴원 가방. 개어 둔 옷과 신발이 그대로 있다"""
    c = D(62, 44); c.box(0, 34, 62, 5, S_[4]); [c.r(x, 39, 4, 5, S_[2]) for x in (5, 53)]; c.box(6, 12, 36, 22, '#4f6a8a'); c.r(7, 13, 34, 2, '#7f9ab8'); c.r(7, 24, 34, 1, '#33486a'); c.r(16, 6, 2, 7, OUT); c.r(30, 6, 2, 7, OUT); c.r(16, 5, 16, 2, OUT); c.box(20, 20, 8, 6, G_[3]); c.box(44, 26, 16, 8, '#d6cdc4'); c.r(45, 27, 14, 2, '#f2ece0'); c.r(45, 30, 14, 1, '#a89c8c'); c.box(46, 21, 12, 5, '#a06a5a'); return c

# ───────── 그날 밤 ─────────
def _dim(a, k): b = a.copy(); b[..., :3] = (b[..., :3] * np.array(k)).astype(np.uint8); return b
def night(k):
    """불이 나간 집중치료실. 책상등 하나로 비추며 손으로 숨을 불어넣는다. k = 눌렀다 뗐다"""
    import asclepius as A; W, H = 320, 190; c = D(W, H); c.r(0, 0, W, H, '#0a1118'); c.r(0, 0, W, 20, '#070c11'); [c.r(x, 20, 1, 122, '#0d161e') for x in range(0, W, 40)]; c.r(0, 96, W, 3, '#141f27'); c.r(0, 142, W, 48, '#080d12'); c.r(0, 142, W, 2, '#18242c')
    c.r(18, 38, 74, 40, '#0f1a24'); c.r(20, 40, 70, 36, '#152432'); c.r(54, 40, 2, 36, '#0a1118'); [c.r(24 + i * 9, 66 - i % 3 * 4, 3, 3, '#0a1118') for i in range(7)]                    # 창밖 도시까지 불이 꺼져 있다
    from hospital import old_vent, clock_small; c.put(_dim(old_vent().a, (.42, .5, .62)), 226, 52); c.put(_dim(clock_small(4, 3, 15).a, (.5, .58, .7)), 176, 26)
    c.box(30, 26 + 90, 34, 26, '#141d24'); Y, X = np.mgrid[:H, :W]
    def cut(a, x, y): c.put(_dim(a, (.74, .74, .86)), x, y)
    m, _ = A.asclepius.draw(dict(snake=0, hands='press', head='bow', jit=k)); b, _ = A.sickbed.draw(dict(who='old', br=k)); m = m.copy(); g = (m[..., 0] > 150) & (m[..., 1] > 110) & (m[..., 2] < 110); m[g] = (*A.C['b'], 255) if 'b' in A.C else (40, 60, 60, 255); cut(m, 100, 47); cut(b, 100, 47)
    c.box(38, 104, 20, 12, '#2b3138'); c.r(56, 106, 5, 8, '#fff3c4')                                                               # 침대 옆에 세워 둔 손전등
    d = (Y - 110) / np.maximum(1, X - 58); beam = (X > 60) & (np.abs(d + .03) < .32); near_ = np.hypot((X - 160) / 1.5, Y - 100)
    f = np.full((H, W), .8); f[near_ < 96] = 1.05; f[near_ < 62] = 1.2; f[beam & (X < 270)] = 1.45; f[beam & (X < 206)] = 1.75; f[beam & (X < 120)] = 1.5
    c.a[..., :3] = np.clip(c.a[..., :3] * f[..., None] * np.where(beam[..., None], np.array([1.1, 1.02, .86]), 1), 0, 255).astype(np.uint8); m2 = beam & (c.a[..., :3].sum(-1) < 100); c.a[m2, :3] = (44, 48, 46)
    c.fr(0, 0, W, H, OUT); c.fr(1, 1, W - 2, H - 2, S_[1]); return c

PT = ['#4a3440', '#9a6e66', '#c99c88', '#e4c2aa', '#f2dccb']; DR = ['#3a2430', '#8a5a50', '#b98470', '#d8a78e', '#e8c0a6']            # 환자의 손, 그의 손
class Hands:
    """두 손의 확대 그림. 손가락은 굵기가 변하는 관으로, 마디와 손톱은 한 점씩 찍는다"""
    def __init__(s, W, H): s.c = D(W, H); s.W, s.H = W, H; s.Y, s.X = np.mgrid[:H, :W] + .5
    def mask(s, pts, rad):
        m = np.zeros((s.H, s.W), bool); P = np.array(pts, float); R = np.array(rad, float)
        for (a, b), (r0, r1) in zip(zip(P[:-1], P[1:]), zip(R[:-1], R[1:])):
            d = b - a; L = d @ d; t = np.clip(((s.X - a[0]) * d[0] + (s.Y - a[1]) * d[1]) / L, 0, 1); m |= np.hypot(s.X - a[0] - t * d[0], s.Y - a[1] - t * d[1]) <= r0 + (r1 - r0) * t
        return m
    def poly(s, pts):
        q = np.zeros((s.H, s.W), bool); p = np.array(pts, float)
        for i in range(len(p)):
            (x0, y0), (x1, y1) = p[i], p[(i + 1) % len(p)]
            if y0 != y1: q ^= ((y0 <= s.Y) != (y1 <= s.Y)) & (s.X < (x1 - x0) * (s.Y - y0) / (y1 - y0) + x0)
        return q
    def paint(s, m, P, hi=3, lo=5):
        """외곽선 → 바탕 → 아래쪽 그늘 → 위쪽 빛"""
        sh = lambda m, dx, dy: np.roll(np.roll(m, dy, 0), dx, 1); ring = m.copy()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1), (1, -1), (-1, -1)): ring |= sh(m, dx, dy)
        a = s.c.a; a[ring] = (*rgb(P[0]), 255); a[m] = (*rgb(P[2]), 255); a[m & ~sh(m, -1, -lo)] = (*rgb(P[1]), 255); a[m & ~sh(m, 1, hi)] = (*rgb(P[3]), 255); a[m & ~sh(m, 0, 1)] = (*rgb(P[4]), 255)
def grip(k):
    """맞잡은 손. k = 0 그날 밤(환자의 손가락이 그의 손을 쥐고 있다), 1 지금(환자의 손은 펴져 있고, 쥐고 있는 것은 그의 손뿐이다)"""
    W, H = 340, 190; h = Hands(W, H); c = h.c; dk = ['#101a22', '#16232c', '#1e2f39', '#2a3f49'] if k == 0 else ['#1b2c30', '#28403f', '#365452', '#4a6e68']
    c.r(0, 0, W, H, dk[0]); c.r(0, 96, W, H, dk[2]); Y, X = np.mgrid[:H, :W]
    for x0, y0, x1, y1, w in ((0, 120, 110, 104, 5), (60, 176, 200, 150, 6), (190, 178, 330, 128, 5), (230, 116, 340, 104, 4), (0, 158, 60, 168, 5), (120, 190, 260, 172, 4)): c.ln(x0, y0, x1, y1, dk[1], w); c.ln(x0, y0 - w, x1, y1 - w, dk[3], 2)
    c.r(0, 95, W, 2, dk[3])
    # 그의 팔과 손바닥: 오른쪽 위에서 내려와 환자의 손을 밑에서 받친다
    h.paint(h.mask([(350, 34), (268, 74), (232, 92)], [25, 21, 18]), DR, 4, 7); h.paint(h.poly([(248, 74), (252, 104), (226, 124), (178, 128), (160, 118), (170, 98), (206, 80)]), DR, 3, 6)
    if k == 0: c.ln(300, 46, 262, 70, DR[1], 2)
    else:                                                                                                                      # 금빛 핏줄이 손등까지 번져 있다
        for a, b in (((340, 30), (306, 52)), ((306, 52), (290, 52)), ((290, 52), (262, 74)), ((262, 74), (240, 82)), ((306, 52), (298, 66)), ((262, 74), (258, 92))): c.ln(*a, *b, G_[2], 3); c.ln(a[0], a[1] - 1, b[0], b[1] - 1, G_[4], 1)
    # 환자의 팔과 손등
    h.paint(h.mask([(-14, 132), (70, 116), (120, 104)], [19, 15.5, 14]), PT, 4, 7); c.a[h.poly([(-1, 100), (34, 104), (40, 140), (-1, 152)])] = (*rgb('#7f9ab0' if k else '#53677a'), 255); c.ln(34, 104, 40, 140, '#b7c9d4' if k else '#7f94a4', 3)                          # 환자복 소매
    q = h.poly([(80, 97), (94, 94), (99, 126), (85, 129)]); c.a[q] = (*rgb('#e8e3c8'), 255); [c.ln(x, 96, x + 5, 128, '#5a5748', 1) for x in (80, 94)]; c.r(86, 107, 6, 2, IK); c.r(87, 112, 5, 2, IK)                         # 손목띠
    h.paint(h.poly([(112, 88), (142, 80), (172, 82), (186, 92), (184, 108), (166, 118), (134, 120), (114, 118)]), PT, 4, 6)
    if k == 0:                                                                                                                 # 손가락 넷이 그의 손을 감아쥐었다
        for i, (x, y) in enumerate(((176, 112), (184, 104), (190, 96), (190, 87))): h.paint(h.mask([(x - 14, y - 2), (x + 10, y - 6 + i), (x + 25, y + 5), (x + 17, y + 15)], [6.6, 6.6, 6.2, 5.4]), PT, 2, 3); c.ln(x + 12, y - 9 + i, x + 14, y - 4 + i, PT[1], 1)
    else:                                                                                                                      # 손가락이 펴진 채 힘없이 놓여 있다
        for i, (x, y, e, f) in enumerate(((166, 113, 200, 140), (176, 108, 216, 132), (182, 100, 226, 118), (182, 90, 224, 103))): h.paint(h.mask([(x - 12, y - 3), (x + 14, y + 4), (e, f)], [6.6, 6.2, 4.6]), PT, 2, 3); c.ln(x + 13, y - 1, x + 11, y + 6, PT[1], 1); c.r(e - 1, f - 2, 4, 3, PT[4])
    h.paint(h.mask([(124, 90), (146, 76), (168, 73)] if k == 0 else [(124, 92), (146, 82), (166, 84)], [7.4, 6.8, 5.4]), PT, 2, 3)                          # 환자의 엄지
    # 그의 손가락: 밑에서 넘어와 환자의 손등을 덮는다
    for i, x in enumerate((128, 142, 156, 170)): h.paint(h.mask([(x + 10, 128 - i), (x + 1, 118 - i), (x + 1, 104 - i * 2), (x + 7, 95 - i * 2)], [7, 7, 6.6, 5.4]), DR, 2, 3); c.ln(x - 4, 112 - i, x + 5, 111 - i, DR[1], 1); c.r(x + 6, 91 - i * 2, 5, 3, DR[4])
    h.paint(h.mask([(238, 82), (214, 76), (194, 80)], [9.6, 8.6, 6.4]), DR, 3, 4); c.r(190, 76, 6, 4, DR[4]); c.ln(214, 69, 216, 79, DR[1], 1)
    if k == 0: f = np.hypot((X - 170) / 1.4, Y - 100); [c.a.__setitem__((f > r, slice(0, 3)), (c.a[f > r, :3] * .72).astype(np.uint8)) for r in (62, 88, 112)]
    c.fr(0, 0, W, H, OUT); c.fr(1, 1, W - 2, H - 2, S_[2]); return c

def items():
    import hospital as h
    o = dict(clip=clip(), chart301=chart('301', '02:40', '02:41'), chart302=chart('302', '23:15', '23:16'), docMemo=memo(), docOrder=order(), docRecord=record(), docLog1=log(1), docLog2=log(2), docLog3=log(3), docDeath=death(), board=board(), boardBig=board(True), station=station(), cork=cork(),
             shelf0=shelf(1), shelf1=shelf(2), shelf2=shelf(5, 72), mover=mover(), archdesk=cage(), bag=bag(), night0=night(0), night1=night(1), grip0=grip(0), grip1=grip(1), signNurse=dir_sign('간호사실'), signArch=dir_sign('기록 보관실'),
             swingN0=swing(0, '간호사실'), swingN1=swing(1, '간호사실'), swingR0=swing(0, '기록 보관실'), swingR1=swing(1, '기록 보관실'), elevU1=h.elevator(1, '3F'), bay300=h.bay(True, '300', 3), swingE1=swing(1, '응급실'), signEr=dir_sign('응급실'))
    return o
