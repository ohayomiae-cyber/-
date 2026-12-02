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

DYE = {'white': (235, 237, 238), 'orange': (225, 97, 0), 'magenta': (170, 48, 160), 'light_blue': (36, 137, 200),
       'yellow': (240, 175, 21), 'lime': (94, 168, 24), 'pink': (214, 101, 143), 'gray': (55, 58, 62),
       'light_gray': (125, 125, 115), 'cyan': (21, 119, 136), 'purple': (100, 32, 156), 'blue': (45, 47, 143),
       'brown': (96, 60, 32), 'green': (73, 91, 36), 'red': (142, 33, 33), 'black': (8, 10, 15)}
EXTRA = {'netherrack': (110, 50, 50), 'red_terracotta': (143, 61, 46), 'orange_terracotta': (161, 83, 37), 'blackstone': (42, 36, 41),
         'packed_ice': (140, 180, 250), 'snow_block': (245, 250, 250), 'blue_ice': (115, 165, 250), 'oak_planks': (162, 130, 78),
         'birch_planks': (192, 175, 121), 'mycelium': (111, 99, 105), 'purple_terracotta': (118, 70, 86), 'lime_terracotta': (103, 117, 52),
         'pink_terracotta': (161, 78, 78), 'purpur_block': (169, 125, 169), 'magenta_terracotta': (149, 88, 108), 'rooted_dirt': (144, 103, 76),
         'stone': (125, 125, 125), 'cobblestone': (120, 120, 120), 'andesite': (136, 136, 136), 'tuff': (108, 109, 102),
         'soul_soil': (75, 57, 46), 'gray_terracotta': (57, 42, 35), 'end_stone': (219, 222, 158), 'end_stone_bricks': (218, 224, 162),
         'polished_blackstone': (53, 48, 56), 'black_terracotta': (37, 22, 16), 'white_terracotta': (209, 178, 161),
         'yellow_terracotta': (186, 133, 35), 'waxed_cut_copper': (191, 106, 80), 'smooth_sandstone': (223, 214, 170),
         'brown_terracotta': (77, 51, 35), 'magma_block': (140, 60, 20), 'obsidian': (15, 10, 24), 'crying_obsidian': (40, 10, 70)}
WOOD = {'acacia': (168, 90, 50), 'mangrove': (117, 54, 48), 'bamboo': (193, 173, 80), 'birch': (192, 175, 121),
        'spruce': (114, 84, 48), 'jungle': (160, 115, 80), 'cherry': (226, 178, 172), 'warped': (43, 104, 99),
        'dark_oak': (66, 43, 20), 'crimson': (120, 45, 70), 'mossy_stone': (115, 121, 105), 'smooth_sandstone': (223, 214, 170),
        'prismarine_brick': (99, 171, 158), 'dark_prismarine': (51, 91, 75), 'purpur': (169, 125, 169), 'granite': (149, 103, 85),
        'deepslate_tile': (54, 54, 55), 'polished_blackstone_brick': (48, 42, 49), 'polished_andesite': (132, 135, 134)}
def color(n):
    if n in COL: return COL[n]
    for k in sorted(WOOD, key=len, reverse=True):
        if n.startswith(k + '_') and ('stairs' in n or 'trapdoor' in n): return WOOD[k]
    if n == 'glass': return (220, 240, 250, 90)
    if n in EXTRA: return EXTRA[n]
    for k in sorted(DYE, key=len, reverse=True):
        if n.startswith(k + '_'):
            c = DYE[k]
            if 'glass' in n: return c + (150,)
            if 'terracotta' in n: return tuple(int(v * 0.8) for v in c)
            return c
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
    data = json.load(open(grid_path))
    if isinstance(data, list): data = {'gym': data}
    for key, cells in data.items():
        render(cells, os.path.join(outdir, f'{key}_exterior.png'), s=6, view='fl')
        render(cells, os.path.join(outdir, f'{key}_interior.png'), s=6, view='fl', clip=lambda x, y, z: y <= 13)
