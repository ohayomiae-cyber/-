"""4번 승강장 대합실: 바깥으로 나가는 두 출구, 셔터 표시반, 바닥에 떨어진 무전기. 좌표는 도트"""
from pix import *
from text import text
from metro import board, S_, Y_, R_, GR, CR, W_
from hospital import D, MASK

def outway(k):
    """2번 출구. 0 닫힌 셔터, 1 열려서 지상으로 올라가는 계단이 보인다"""
    c = D(150, 156); c.r(0, 0, 150, 156, OUT); c.r(2, 2, 146, 154, S_[2]); c.r(2, 2, 146, 2, S_[4]); c.r(2, 2, 2, 154, S_[3]); c.r(12, 26, 126, 130, OUT)
    c.r(6, 6, 138, 16, GR[1]); c.r(6, 6, 138, 1, GR[2]); c.tx('2번 출구', 75, 7, '#eafff2', 'Galmuri11-Bold')
    if k:
        c.r(13, 27, 124, 129, '#101a26')
        for i in range(11): y = 146 - i * 9; x = 13 + i * 4; c.r(x, y, 124 - i * 8, 10, ['#2b3a44', '#26333d'][i % 2]); c.r(x, y, 124 - i * 8, 2, ['#8fa3a0', '#7c918f'][i % 2])
        c.r(53, 33, 44, 14, '#27455c'); c.r(53, 40, 44, 7, '#3a627a'); [c.r(x, y, 1, 1, '#cfe3ea') for x, y in ((58, 36), (66, 34), (77, 37), (88, 35), (92, 38))]; c.r(13, 27, 124, 6, S_[2]); c.r(13, 32, 124, 1, OUT)
        for s in (0, 1): x = 13 if not s else 133; c.r(x, 60, 4, 96, S_[1]); c.r(x + (3 if not s else 0), 60, 1, 96, S_[3])
    else:
        for y in range(27, 146, 6): c.r(13, y, 124, 6, S_[2]); c.r(13, y, 124, 1, S_[4]); c.r(13, y + 1, 124, 1, S_[3]); c.r(13, y + 5, 124, 1, S_[1])
        c.r(13, 146, 124, 10, OUT)
        for x in range(13, 137, 12): c.r(x, 147, 6, 8, Y_[2])
        c.r(66, 134, 18, 6, S_[1]); c.r(68, 136, 14, 2, S_[4])
    return c
def panel(k):
    """셔터 표시반. 0 모두 닫힘, 1 통로만 열림, 2 모두 열림"""
    c = D(136, 64); c.box(0, 0, 136, 64, S_[2]); c.r(1, 1, 134, 1, S_[4]); c.r(4, 4, 128, 15, '#13211f'); c.tx('셔터 표시반', 68, 5, CR[2], 'Galmuri9')
    for i, (n, on) in enumerate((('1번 출구', k > 1), ('2번 출구', k > 1), ('환승 통로', k > 0), ('개찰구', k > 1))):
        x, y = 5 + i % 2 * 64, 22 + i // 2 * 20; c.box(x, y, 62, 17, S_[1]); c.r(x + 3, y + 5, 7, 7, OUT); c.r(x + 4, y + 6, 5, 5, GR[2] if on else R_[2]); c.r(x + 4, y + 6, 2, 2, GR[3] if on else R_[3]); c.tx(n, x + 13, y + 5, CR[2], 'Galmuri7', False)
    return c
def radio(on):
    c = D(30, 9); c.box(0, 1, 17, 8, S_[1]); c.r(1, 2, 15, 1, S_[3]); c.r(17, 3, 12, 3, OUT); c.r(17, 4, 11, 1, S_[3]); [c.r(x, 4, 1, 3, OUT) for x in (3, 5, 7)]; c.r(11, 4, 3, 3, GR[3] if on else R_[1]); return c
def floormask():
    """바닥에 떨어진 찌그러진 용접면"""
    a = np.rot90(MASK.a, 1); c = D(a.shape[1], a.shape[0]); c.put(a, 0, 0); return c
def items(): return dict(outway0=outway(0), outway1=outway(1), shutpanel0=panel(0), shutpanel1=panel(1), shutpanel2=panel(2), wradio0=radio(0), wradio1=radio(1), maskFloor=floormask(), plateHall=board('대합실', 'WAITING HALL'), platePf=board('타는 곳', '4번 승강장', num='4', w=92), plateOut1=board('1번 출구', 'EXIT 1', col='#14614a'))
