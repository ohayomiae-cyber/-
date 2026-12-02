# -*- coding: utf-8 -*-
"""타일 좌표 사전과 그리기 도구.
타일 번호 = 384 + 행*8 + 열 (RMXP 타일셋 규칙, 자동 타일 없음).
타일셋 그림은 저장소에 넣지 않는다(포켓몬 Z 제작팀 소유, 사용 허락). SAO_TILESETS 환경변수로 폴더 지정.
"""
import os
from PIL import Image

TILESET_DIR = os.environ.get('SAO_TILESETS', 'tilesets')


def tid(row, col):
    return 384 + row * 8 + col


class Canvas:
    """3층 타일 지도 + 칸별 통행 정보."""

    def __init__(self, w, h, tileset):
        self.w, self.h, self.tileset = w, h, tileset
        self.layers = [[[0] * w for _ in range(h)] for _ in range(3)]
        self.ground_ids = set()     # 통행 가능 바닥
        self.water_ids = set()      # 물 (통행 불가, 지형 태그 물)
        self.grass_ids = set()      # 풀숲 (야생 출현)
        self.object_ids = set()     # 물체: 그림 불투명도로 통행 판정
        self.overhead_ids = set()   # 나무 윗부분: 통행 가능, 캐릭터 위에 그림(우선순위 1)
        self.cliff_ids = set()      # 절벽: 막힘
        self.stair_ids = set()      # 계단: 통행 가능
        self.passable_override = {} # 타일 ID -> True/False (문 등)
        self.points = {}            # 이름 붙인 좌표 (이벤트 배치용)

    def inside(self, x, y):
        return 0 <= x < self.w and 0 <= y < self.h

    def put(self, layer, x, y, t):
        if self.inside(x, y):
            self.layers[layer][y][x] = t

    # ------------------------------------------------------------ 바닥
    def fill_pattern(self, r0, c0, pw, ph, rect=None):
        x0, y0, x1, y1 = rect or (0, 0, self.w, self.h)
        for y in range(y0, y1):
            for x in range(x0, x1):
                t = tid(r0 + y % ph, c0 + x % pw)
                self.put(0, x, y, t)
                self.ground_ids.add(t)

    def autotile(self, cells, kind, layer=0):
        """cells(집합)를 테두리 있는 바닥/물로 칠한다.
        kind='sand': 4x4 블록(6~9행 0~3열) + 안쪽 모서리(6~7행 4~5열)
        kind='water': 3x3 블록(25~27행 0~2열) + 안쪽 모서리(25~26행 3~4열)"""
        if kind == 'sand':
            T = dict(TL=(6, 0), T=(6, 1), TR=(6, 3), L=(7, 0), C=(7, 1), R=(7, 3), BL=(9, 0), B=(9, 1), BR=(9, 3),
                     iNW=(6, 4), iNE=(6, 5), iSW=(7, 4), iSE=(7, 5), C2=[(7, 1), (7, 2), (8, 1), (8, 2)])
            bucket = self.ground_ids
        else:
            T = dict(TL=(25, 0), T=(25, 1), TR=(25, 2), L=(26, 0), C=(26, 1), R=(26, 2), BL=(27, 0), B=(27, 1), BR=(27, 2),
                     iNW=(25, 3), iNE=(25, 4), iSW=(26, 3), iSE=(26, 4), C2=[(26, 1)])
            bucket = self.water_ids
        cells = set(cells)
        for (x, y) in cells:
            def has(dx, dy):
                nx, ny = x + dx, y + dy
                return (nx, ny) in cells or not self.inside(nx, ny)
            n, s, e, w_ = has(0, -1), has(0, 1), has(1, 0), has(-1, 0)
            if not n and not w_: key = 'TL'
            elif not n and not e: key = 'TR'
            elif not s and not w_: key = 'BL'
            elif not s and not e: key = 'BR'
            elif not n: key = 'T'
            elif not s: key = 'B'
            elif not w_: key = 'L'
            elif not e: key = 'R'
            elif not has(-1, -1): key = 'iNW'
            elif not has(1, -1): key = 'iNE'
            elif not has(-1, 1): key = 'iSW'
            elif not has(1, 1): key = 'iSE'
            else: key = 'C'
            rc = T[key]
            if key == 'C':
                opts = T['C2']
                rc = opts[(x * 7 + y * 3) % len(opts)]
            t = tid(*rc)
            self.put(layer, x, y, t)
            bucket.add(t)

    # ------------------------------------------------------------ 물체
    def stamp(self, r0, c0, w, h, x, y, layer=1, skip_empty=True):
        """타일셋의 (r0,c0)부터 w x h 영역을 지도 (x,y)에 찍는다. 투명 칸은 건너뛴다."""
        img = sheet(self.tileset)
        for dy in range(h):
            for dx in range(w):
                t = tid(r0 + dy, c0 + dx)
                if skip_empty and tile_alpha(img, t) == (0, 0):
                    continue
                self.put(layer, x + dx, y + dy, t)
                self.object_ids.add(t)

    def rect_cells(self, x0, y0, x1, y1):
        return {(x, y) for x in range(x0, x1) for y in range(y0, y1)}

    def shift_down(self, n):
        """위쪽에 n 행을 끼워 넣는다 (테두리 숲 자리)."""
        for L in range(3):
            self.layers[L] = [[0] * self.w for _ in range(n)] + self.layers[L]
        self.h += n
        self.points = {k: (x, y + n) for k, (x, y) in self.points.items()}

    # ------------------------------------------------------------ 출력
    def passages(self):
        """타일 ID -> (passage 비트, priority, terrain_tag)"""
        img = sheet(self.tileset)
        out = {}
        for t in self.ground_ids:
            out[t] = (0, 0, 0)
        for t in self.grass_ids:
            out[t] = (0, 0, 2)   # Essentials 지형 태그 2 = 풀숲
        for t in self.water_ids:
            out[t] = (0x0f, 0, 7)  # 7 = 물(파도타기 가능)
        for t in self.cliff_ids:
            out[t] = (0x0f, 0, 0)
        for t in self.stair_ids:
            out[t] = (0, 0, 0)
        for t in self.overhead_ids:
            out[t] = (0, 1, 0)
        for t in self.object_ids:
            if t in out:
                continue
            solid, semi = tile_alpha(img, t)
            blocked = solid > 0.18   # 반투명 그림자만 있는 칸은 통행 가능
            out[t] = (0x0f if blocked else 0, 0, 0)
        for t, ok in self.passable_override.items():
            p = out.get(t, (0, 0, 0))
            out[t] = (0 if ok else 0x0f, p[1], p[2])
        return out

    def render(self, scale=1, grid=False, marks=True):
        img = sheet(self.tileset)
        out = Image.new('RGBA', (self.w * 32, self.h * 32), (0, 0, 0, 255))
        for L in range(3):
            for y in range(self.h):
                for x in range(self.w):
                    t = self.layers[L][y][x]
                    if t >= 384:
                        out.alpha_composite(tile_img(img, t), (x * 32, y * 32))
        if marks:
            from PIL import ImageDraw
            d = ImageDraw.Draw(out)
            for name, (x, y) in self.points.items():
                d.rectangle((x * 32 + 4, y * 32 + 4, x * 32 + 27, y * 32 + 27), outline=(255, 40, 40, 255), width=3)
        if scale != 1:
            out = out.resize((int(out.size[0] * scale), int(out.size[1] * scale)), Image.LANCZOS)
        return out.convert('RGB')


_sheets, _tiles, _alpha = {}, {}, {}

# 합본 타일셋: [(원본 그림, 시작 행, 끝 행)] 을 위에서부터 이어 붙인다.
COMPOSITES = {
    # 봄 외부 + 여름3의 나무 선착장(350~358행) -> 선착장은 937행부터
    'SAO_Exterior': [('ExteriorPrimavera', 0, 937), ('ExteriorVerano3', 350, 359)],
}
DOCK_BASE = 937 - 350   # 여름3 행 번호에 더하면 합본 행 번호


def sheet(name):
    if name not in _sheets:
        if name in COMPOSITES:
            parts = []
            for src, r0, r1 in COMPOSITES[name]:
                im = Image.open(os.path.join(TILESET_DIR, src + '.png')).convert('RGBA')
                parts.append(im.crop((0, r0 * 32, 256, r1 * 32)))
            out = Image.new('RGBA', (256, sum(p.size[1] for p in parts)), (0, 0, 0, 0))
            y = 0
            for p in parts:
                out.alpha_composite(p, (0, y)); y += p.size[1]
            _sheets[name] = out
        else:
            _sheets[name] = Image.open(os.path.join(TILESET_DIR, name + '.png')).convert('RGBA')
    return _sheets[name]


def tile_img(img, t):
    key = (id(img), t)
    if key not in _tiles:
        i = t - 384
        r, c = divmod(i, 8)
        _tiles[key] = img.crop((c * 32, r * 32, c * 32 + 32, r * 32 + 32))
    return _tiles[key]


def tile_alpha(img, t):
    key = (id(img), t)
    if key not in _alpha:
        a = tile_img(img, t).getchannel('A').getdata()
        n = len(a)
        solid = sum(1 for v in a if v > 200) / n
        semi = sum(1 for v in a if 0 < v <= 200) / n
        _alpha[key] = (solid, semi) if (solid or semi) else (0, 0)
    return _alpha[key]
