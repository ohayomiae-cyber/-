#!/usr/bin/env python3
"""관장 체육관 미리보기: python3 render_leaders.py grid.json outdir"""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import render_preview as rp
from PIL import Image

MORE = {
    'cut_sandstone': (217, 206, 159), 'sandstone_stairs': (216, 203, 155), 'mud_bricks': (137, 104, 79),
    'brain_coral_block': (207, 91, 159), 'tube_coral_block': (49, 87, 207), 'fire_coral_block': (164, 35, 47),
    'horn_coral_block': (216, 199, 66), 'bubble_coral_block': (165, 26, 162), 'coal_block': (16, 16, 16), 'sandstone': (216, 203, 155), 'soul_sand': (81, 62, 50), 'bubble_column': (64, 110, 220),
    'azure_bluet': (200, 220, 240), 'oxeye_daisy': (240, 240, 220), 'blast_furnace': (90, 90, 95), 'cauldron': (60, 60, 70),
    'chest': (160, 110, 40), 'chiseled_bookshelf': (120, 90, 55), 'cobbled_deepslate': (77, 77, 80), 'copper_block': (192, 107, 79),
    'cracked_deepslate_bricks': (68, 68, 70), 'crafting_table': (130, 95, 60), 'deepslate_bricks': (70, 70, 72), 'enchanting_table': (130, 30, 40),
    'flower_pot': (120, 70, 50), 'jukebox': (110, 75, 55), 'ladder': (150, 120, 70), 'lapis_block': (30, 70, 160), 'lectern': (160, 125, 75),
    'note_block': (100, 65, 45), 'prismarine': (99, 156, 151), 'prismarine_bricks': (99, 171, 158), 'quartz_block': (236, 230, 222),
    'short_grass': (90, 150, 50), 'dead_bush': (140, 100, 40), 'wall_torch': (250, 200, 80), 'soul_wall_torch': (90, 210, 230),
    'waxed_weathered_cut_copper': (108, 153, 110), 'mud': (60, 55, 60), 'red_nether_bricks': (69, 7, 9), 'wither_rose': (30, 30, 20),
    'purpur_block': (169, 125, 169), 'purple_glazed_terracotta': (110, 48, 152), 'bricks': (150, 97, 83), 'brick_slab': (150, 97, 83), 'brick_stairs': (150, 97, 83), 'beetroots': (90, 140, 50), 'carrots': (80, 150, 40), 'potatoes': (90, 150, 50), 'wheat': (200, 180, 80), 'farmland': (100, 70, 45), 'crafter': (110, 100, 100), 'furnace': (110, 110, 110), 'gravel': (130, 125, 122), 'gold_block': (240, 200, 50),
    'calcite': (223, 224, 220), 'clay': (160, 166, 179), 'water': (50, 90, 200, 170), 'lily_pad': (40, 110, 30),
    'crimson_planks': (101, 48, 70), 'crimson_fence': (101, 48, 70), 'crimson_slab': (101, 48, 70),
    'bamboo_mosaic': (190, 170, 75), 'bamboo_planks': (193, 173, 80), 'stripped_bamboo_block': (190, 170, 80), 'bamboo': (110, 150, 40),
    'bamboo_fence': (193, 173, 80), 'stripped_dark_oak_log': (72, 56, 36), 'deepslate_tiles': (54, 54, 55), 'deepslate_tile_slab': (54, 54, 55),
    'cherry_planks': (226, 178, 172), 'cherry_slab': (226, 178, 172), 'brewing_stand': (120, 110, 90), 'decorated_pot': (150, 80, 60),
    'bell': (230, 190, 60), 'flowering_azalea': (110, 140, 70), 'rose_bush': (180, 40, 40), 'peony': (220, 160, 200), 'lilac': (200, 150, 210),
    'dirt_path': (148, 122, 65), 'dirt': (134, 96, 67), 'smooth_stone': (160, 160, 160), 'granite': (149, 103, 85), 'polished_granite': (154, 106, 89),
    'coal_ore': (105, 105, 105), 'iron_ore': (136, 129, 122), 'copper_ore': (124, 125, 120), 'gold_ore': (145, 133, 106),
    'raw_iron_block': (166, 135, 107), 'raw_gold_block': (221, 169, 46), 'raw_copper_block': (154, 105, 79), 'glowstone': (250, 210, 120),
    'bone_block': (229, 225, 207), 'skeleton_skull': (200, 200, 200), 'rail': (120, 110, 90), 'spruce_planks': (114, 84, 48),
    'spruce_fence': (114, 84, 48), 'spruce_slab': (114, 84, 48), 'cake': (240, 230, 220), 'smoker': (90, 85, 80), 'water_cauldron': (60, 60, 70),
    'composter': (110, 80, 40), 'smithing_table': (60, 40, 40), 'sand': (219, 207, 163), 'smooth_basalt': (72, 72, 78),
    'smooth_red_sandstone': (181, 98, 31), 'red_sandstone': (186, 99, 29), 'terracotta': (152, 94, 67), 'jungle_planks': (160, 115, 80),
    'stripped_jungle_log': (171, 132, 84), 'powder_snow_cauldron': (230, 240, 240), 'quartz_pillar': (236, 230, 222),
    'cracked_polished_blackstone_bricks': (45, 40, 46), 'gilded_blackstone': (70, 55, 30),
}


def color(n):
    if n in MORE: return MORE[n]
    c = _orig(n)
    if c != (180, 0, 180): return c
    base = n
    for suf in ('_stairs', '_slab', '_wall', '_fence_gate', '_fence', '_trapdoor', '_door', '_pressure_plate', '_button', '_pane'):
        if base.endswith(suf): base = base[: -len(suf)]; break
    for cand in (base, base + 's', base + '_block', base + '_planks', base.replace('_brick', '_bricks'), base.replace('_tile', '_tiles')):
        if cand in MORE: return MORE[cand]
        c = _orig(cand)
        if c != (180, 0, 180): return c
    if n.startswith('potted') or 'sapling' in n: return (110, 140, 60)
    if 'log' in n or 'wood' in n: return (100, 75, 45)
    if 'leaves' in n: return (60, 120, 40)
    if 'glass' in n: return (220, 240, 250, 90)
    if 'carpet' in n or 'wool' in n: return (200, 200, 200)
    if 'candle' in n: return (230, 220, 200)
    UNK.add(n)
    return (180, 0, 180)


UNK = set()
_orig = rp.color
rp.color = color


if __name__ == '__main__':
    grid, outdir = sys.argv[1], sys.argv[2]
    data = json.load(open(grid))
    os.makedirs(outdir, exist_ok=True)
    for key, d in data.items():
        W, H, D = d['size']; cells = d['cells']
        cut = d.get('cut', 12)
        rp.render(cells, os.path.join(outdir, f'{key}_ext.png'), s=6, view='fl')
        rp.render(cells, os.path.join(outdir, f'{key}_int.png'), s=6, view='fl', clip=lambda x, y, z: y <= cut)
    if UNK: print('UNKNOWN COLORS:', sorted(UNK))
