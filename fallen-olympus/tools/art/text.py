"""갈무리 비트맵 폰트로 한글 간판 글자를 찍는다. (npm: galmuri 의 ttf 경로를 GALMURI 환경변수로 지정)"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
DIR = os.environ.get('GALMURI', os.path.join(os.path.dirname(__file__), 'fonts'))
SIZE = {'Galmuri7': 8, 'Galmuri9': 10, 'Galmuri11': 12, 'Galmuri11-Bold': 12, 'Galmuri14': 15}

def text(s, font='Galmuri9', vertical=False, gap=1):
    f = ImageFont.truetype(f'{DIR}/{font}.ttf', SIZE[font])
    def one(t):
        im = Image.new('1', (len(t) * 18 + 8, 24)); d = ImageDraw.Draw(im); d.fontmode = '1'; d.text((2, 3), t, 1, font=f)
        a = np.array(im); ys, xs = np.nonzero(a)
        return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1] if len(ys) else np.zeros((4, 4), bool)
    if not vertical: return one(s)
    g = [one(c) for c in s]; w = max(a.shape[1] for a in g); rows = []
    for a in g:
        b = np.zeros((a.shape[0] + gap + 1, w), bool); o = (w - a.shape[1]) // 2; b[:a.shape[0], o:o + a.shape[1]] = a; rows.append(b)
    return np.vstack(rows)[:-(gap + 1)]
