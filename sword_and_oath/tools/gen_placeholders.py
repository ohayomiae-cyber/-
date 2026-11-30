# -*- coding: utf-8 -*-
"""임시 그림 생성: 명세서 "자료가 없는 스프라이트는 명확히 구별되는 임시 리소스로 두고 교체 가능하게".
  Graphics/Trainers/SAO_<ID>.png            160x160 배틀 그림 (실루엣 + 이름 + '임시')
  Graphics/Characters/trainer_SAO_<ID>.png  128x192 필드 캐릭터 (32x48, 4방향 x 4프레임)
  Graphics/Characters/sao_npc_*.png, sao_obj_*.png
원본 캐릭터 디자인(얼굴·나이·의상·색)은 최종 그림에서 지킨다. 여기서는 색으로만 구별한다.
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FONT = os.path.join(ROOT, 'Fonts', 'Galmuri11.ttf')
TR = os.path.join(ROOT, 'Graphics', 'Trainers')
CH = os.path.join(ROOT, 'Graphics', 'Characters')
os.makedirs(TR, exist_ok=True)
os.makedirs(CH, exist_ok=True)

# ID, 표시 이름, 옷 색, 포인트 색(망토·장식)
PEOPLE = [
    ('SAO_ROWAN1', '로언 (1부)', (120, 96, 70), (200, 60, 40)),
    ('SAO_ROWAN2', '로언 (2부)', (150, 150, 165), (200, 30, 30)),
    ('SAO_LUCIEN', '뤼시앵', (70, 60, 120), (210, 200, 230)),
    ('SAO_GARRETH', '개러스', (40, 80, 130), (230, 230, 230)),
    ('SAO_ELEANOR', '엘리너', (200, 170, 60), (90, 140, 60)),
    ('SAO_CEDRIC', '세드릭', (90, 90, 100), (210, 120, 40)),
    ('SAO_BEATRICE', '베아트리스', (230, 220, 120), (60, 60, 70)),
    ('SAO_ROWENA', '로웨나', (80, 110, 60), (140, 40, 50)),
    ('SAO_ALISTAIR', '알리스터', (170, 200, 230), (80, 90, 110)),
    ('SAO_HUGO', '휴고', (120, 100, 70), (60, 60, 60)),
    ('SAO_EDMUND', '애드먼드', (150, 150, 150), (110, 100, 90)),
    ('SAO_BRIONY', '브라이오니', (180, 40, 30), (240, 170, 60)),
    ('SAO_VIVIAN', '비비언', (220, 220, 235), (230, 150, 190)),
    ('SAO_RANDALL', '랜들', (40, 40, 50), (120, 40, 140)),
    ('SAO_OSWIN', '오스윈', (150, 30, 40), (230, 190, 60)),
    ('SAO_ARMAND', '아르망', (120, 110, 100), (40, 90, 150)),
    ('SAO_ELOISE', '엘로이즈', (230, 230, 240), (110, 170, 210)),
    ('SAO_GAUTIER', '고티에', (90, 70, 110), (190, 170, 120)),
    ('SAO_SYLVAIN', '실뱅', (60, 50, 80), (140, 60, 160)),
    ('SAO_ABYSS', '아바이스', (30, 30, 40), (150, 20, 40)),
    ('SAO_ZEPHYR', '아스터 제피르', (60, 50, 70), (200, 180, 90)),
    ('SAO_AZ', 'AZ', (70, 60, 60), (120, 30, 30)),
    ('SAO_MERION', '메리온', (160, 120, 50), (60, 120, 60)),
]
NPCS = [('sao_npc_villager', (140, 110, 80), (90, 120, 60)),
        ('sao_npc_sailor', (40, 60, 120), (240, 240, 240)),
        ('sao_npc_medic', (235, 235, 235), (200, 50, 50)),
        ('sao_npc_envoy', (70, 90, 60), (200, 160, 40)),
        ('sao_npc_soldier', (110, 110, 120), (140, 40, 40))]
SKIN = (238, 200, 160)
OUT = (30, 24, 24)

def font(size):
    return ImageFont.truetype(FONT, size)

def battle_sprite(tid, name, cloth, accent):
    img = Image.new('RGBA', (160, 160), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 실루엣 (정면에서 약간 왼쪽)
    d.ellipse((62, 22, 98, 58), fill=SKIN, outline=OUT, width=2)
    d.polygon([(52, 62), (108, 62), (118, 140), (42, 140)], fill=cloth, outline=OUT)
    d.polygon([(52, 62), (40, 66), (30, 140), (46, 140)], fill=accent, outline=OUT)
    d.rectangle((70, 140, 78, 152), fill=OUT)
    d.rectangle((84, 140, 92, 152), fill=OUT)
    f = font(12)
    d.rectangle((0, 0, 159, 15), fill=(255, 255, 255, 200))
    d.text((3, 1), '임시 ' + name, font=f, fill=(200, 0, 0))
    img.save(os.path.join(TR, tid + '.png'))

def charset(path, cloth, accent, obj=None):
    img = Image.new('RGBA', (128, 192), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for row in range(4):          # 0=아래 1=왼쪽 2=오른쪽 3=위
        for col in range(4):
            ox, oy = col * 32, row * 48
            bob = 1 if col in (1, 3) else 0
            if obj == 'crate':
                d.rectangle((ox + 6, oy + 22, ox + 26, oy + 44), fill=(150, 105, 60), outline=OUT)
                d.line((ox + 6, oy + 22, ox + 26, oy + 44), fill=OUT)
                d.line((ox + 26, oy + 22, ox + 6, oy + 44), fill=OUT)
                continue
            if obj == 'door':
                d.rectangle((ox + 4, oy + 14, ox + 28, oy + 47), fill=(90, 70, 50), outline=OUT)
                d.ellipse((ox + 21, oy + 30, ox + 25, oy + 34), fill=(220, 200, 80))
                continue
            d.rectangle((ox + 9, oy + 26 + bob, ox + 23, oy + 42 + bob), fill=cloth, outline=OUT)
            if row == 3:
                d.rectangle((ox + 9, oy + 26 + bob, ox + 23, oy + 40 + bob), fill=accent, outline=OUT)
            elif row in (1, 2):
                side = ox + 9 if row == 2 else ox + 19
                d.rectangle((side, oy + 27 + bob, side + 4, oy + 40 + bob), fill=accent)
            d.ellipse((ox + 8, oy + 12 + bob, ox + 24, oy + 28 + bob), fill=SKIN, outline=OUT)
            if row == 0:
                d.point((ox + 13, oy + 20 + bob), fill=OUT)
                d.point((ox + 19, oy + 20 + bob), fill=OUT)
            leg = 2 if col == 1 else (-2 if col == 3 else 0)
            d.rectangle((ox + 11 + leg, oy + 42, ox + 14 + leg, oy + 47), fill=OUT)
            d.rectangle((ox + 18 - leg, oy + 42, ox + 21 - leg, oy + 47), fill=OUT)
    img.save(path)

for tid, name, cloth, accent in PEOPLE:
    battle_sprite(tid, name, cloth, accent)
    charset(os.path.join(CH, 'trainer_' + tid + '.png'), cloth, accent)
for nid, cloth, accent in NPCS:
    charset(os.path.join(CH, nid + '.png'), cloth, accent)
charset(os.path.join(CH, 'sao_obj_crate.png'), None, None, obj='crate')
charset(os.path.join(CH, 'sao_obj_door.png'), None, None, obj='door')
print('ok', len(PEOPLE), 'trainers')
