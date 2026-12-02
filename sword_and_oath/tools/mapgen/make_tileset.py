# -*- coding: utf-8 -*-
"""합본 타일셋 그림 만들기: SAO_Exterior.png = ExteriorPrimavera 전체 + ExteriorVerano3 350~358행(나무 선착장).
포켓몬 Z 타일셋 원본이 있는 폴더를 지정한다. 결과를 프로젝트의 Graphics/Tilesets 에 넣는다.
  python3 make_tileset.py <포켓몬Z Tilesets 폴더> <출력 폴더>
"""
import os, sys
os.environ['SAO_TILESETS'] = sys.argv[1]
import tiles
out = os.path.join(sys.argv[2], 'SAO_Exterior.png')
tiles.sheet('SAO_Exterior').save(out)
print('ok', out)
