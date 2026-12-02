#!/usr/bin/env python3
"""간단한 아이소메트릭 미리보기 렌더러 (gen_gym.py 가 만든 그리드 덤프 사용)."""
import json, sys, os
from PIL import Image, ImageDraw

COL = {
    'white_concrete': (235, 237, 238), 'red_concrete': (175, 35, 35), 'black_concrete': (25, 26, 30),
    'smooth_quartz': (240, 235, 228), 'quartz_pillar': (236, 230, 222), 'chiseled_quartz_block': (230, 224, 214),
    'quartz_bricks': (234, 228, 220), 'quartz_stairs': (236, 230, 222), 'smooth_quartz_slab': (240, 235, 228),
    'polished_andesite': (132, 135, 134), 'smooth_stone': (160, 160, 160), 'polished_diorite': (200, 200, 202),
    'grass_block': (95, 160, 60), 'light_blue_stained_glass': (110, 170, 230, 150), 'sea_lantern': (200, 230, 230),
    'red_nether_brick_stairs': (110, 20, 22), 'crimson_stairs': (120, 45, 70), 'crimson_trapdoor': (120, 45, 70),
    'oak_log': (110, 85, 50), 'oak_leaves': (60, 120, 40), 'azalea_leaves': (90, 140, 50), 'flowering_azalea_leaves': (120, 150, 90),
    'red_carpet': (160, 40, 40), 'white_carpet': (230, 230, 230), 'dark_oak_planks': (66, 43, 20), 'dark_oak_slab': (66, 43, 20),
    'dark_oak_stairs': (66, 43, 20), 'bookshelf': (120, 90, 55), 'light_gray_concrete': (140, 140, 132),
    'gold_block': (240, 200, 50), 'diamond_block': (100, 220, 210), 'emerald_block': (40, 190, 80), 'amethyst_block': (140, 100, 190),
    'polished_blackstone_wall': (50, 45, 50), 'lantern': (240, 180, 80), 'chain': (60, 60, 70), 'white_stained_glass_pane': (240, 240, 240, 110),
    'iron_block': (210, 210, 210), 'barrel': (130, 95, 55), 'birch_slab': (200, 180, 120), 'spruce_stairs': (110, 80, 50),
    'red_wall_banner': (175, 35, 35), 'moss_block': (90, 120, 40),
}

def color(n):
    if n in COL: return COL[n]
    if n in ('poppy', 'red_tulip'): return (200, 30, 30)
    if n in ('dandelion',): return (240, 220, 40)
    if n in ('cornflower', 'allium'): return (100, 110, 220)
    if 'sign' in n: return (70, 50, 30)
    if 'potted' in n: return (120, 70, 50)
    return (180, 0, 180)

def render(cells, out, s=10, view='fl', clip=None):
    occ = {}
    for x, y, z, n in cells:
        if n in ('air', 'light'): continue
        if clip and not clip(x, y, z): continue
        occ[(x, y, z)] = n
    sgn = 1 if view == 'fl' else -1      # fl: 앞-왼쪽(-x,-z)에서, fr: 앞-오른쪽(+x,-z)에서
    def P(x, y, z):
        u = x * sgn
        return ((z - u) * 0.866 * s, -(u + z) * 0.5 * s - y * s)
    pts = [P(x, y, z) for (x, y, z) in occ] + [P(x + 1, y + 1, z + 1) for (x, y, z) in occ]
    minx = min(p[0] for p in pts) - 2 * s; maxx = max(p[0] for p in pts) + 2 * s
    miny = min(p[1] for p in pts) - 2 * s; maxy = max(p[1] for p in pts) + 2 * s
    img = Image.new('RGBA', (int(maxx - minx), int(maxy - miny)), (205, 225, 245, 255))
    dr = ImageDraw.Draw(img, 'RGBA')
    T = lambda p: (p[0] - minx, p[1] - miny)
    order = sorted(occ, key=lambda c: (-(c[0] * sgn + c[2]), c[1]))
    for (x, y, z) in order:
        n = occ[(x, y, z)]
        c = color(n); a = c[3] if len(c) == 4 else 255; c = c[:3]
        h = 0.5 if ('slab' in n or 'carpet' in n) else 1.0
        if 'carpet' in n: h = 0.1
        x0, x1 = (x, x + 1) if sgn == 1 else (x + 1, x)
        near_x = x0                                    # 보이는 측면 x
        top = [P(x, y + h, z), P(x + 1, y + h, z), P(x + 1, y + h, z + 1), P(x, y + h, z + 1)]
        front = [P(x, y, z), P(x + 1, y, z), P(x + 1, y + h, z), P(x, y + h, z)]
        side = [P(near_x, y, z), P(near_x, y, z + 1), P(near_x, y + h, z + 1), P(near_x, y + h, z)]
        sh = lambda k: tuple(int(v * k) for v in c) + (a,)
        dr.polygon([T(p) for p in side], fill=sh(0.72), outline=(0, 0, 0, 25))
        dr.polygon([T(p) for p in front], fill=sh(0.86), outline=(0, 0, 0, 25))
        dr.polygon([T(p) for p in top], fill=sh(1.0), outline=(0, 0, 0, 25))
    img.convert('RGB').save(out)
    print('wrote', out, img.size)

if __name__ == '__main__':
    grid_path, outdir = sys.argv[1], sys.argv[2]
    cells = json.load(open(grid_path))
    render(cells, os.path.join(outdir, 'preview_exterior.png'), view='fl')
    render(cells, os.path.join(outdir, 'preview_exterior_right.png'), view='fr')
    render(cells, os.path.join(outdir, 'preview_cutaway_upper.png'), view='fl', clip=lambda x, y, z: y <= 13 and z >= 10 or z < 10 and y <= 13)
    render(cells, os.path.join(outdir, 'preview_cutaway_ground.png'), view='fr', clip=lambda x, y, z: y <= 6)
    render(cells, os.path.join(outdir, 'preview_top.png'), view='fl', clip=lambda x, y, z: y <= 0)
