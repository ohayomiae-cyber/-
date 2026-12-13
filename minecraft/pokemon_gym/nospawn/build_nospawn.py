"""스폰 금지 빛블록 데이터팩 (Minecraft 1.21.1, pack_format 48).

동작: 등록된 빛블록(light, level 0) 둘레 반경 30/50칸 안에 나타난 야생 포켓몬·적대 몹을 0.5초마다 치운다.
데이터팩은 스폰 자체를 막을 수 없으므로 '나타나자마자 치우는' 방식이다.
"""
import json, math, os, sys, zipfile

RADII = (30, 50)            # 만들 반경 종류(칸)
PERIOD = 10                 # 몇 틱마다 검사할지 (10틱 = 0.5초)
NS = 'nospawn'
LEVEL = 0                   # 빛블록 밝기: 0 = 빛도 안 내고 안 보임 (체육관 조명 빛블록은 13·4라 구분됨)
J = lambda o: json.dumps(o, ensure_ascii=False)

HOSTILE = ['zombie', 'zombie_villager', 'husk', 'drowned', 'skeleton', 'stray', 'bogged', 'creeper', 'spider',
           'cave_spider', 'enderman', 'witch', 'slime', 'phantom', 'silverfish', 'endermite', 'pillager', 'vindicator',
           'evoker', 'ravager', 'vex', 'guardian', 'magma_cube', 'blaze', 'ghast', 'wither_skeleton', 'piglin_brute',
           'hoglin', 'zoglin', 'breeze']
# 레이캐스트가 지나갈 수 있는 블록(여기 없는 블록에 닿으면 멈춤)
SEE = ['air', 'cave_air', 'void_air', 'light', 'water', 'short_grass', 'tall_grass', 'fern', 'large_fern', 'snow',
       'dead_bush', 'vine', 'glow_lichen', 'seagrass', 'tall_seagrass']


def item(r):
    name = "'" + J({'text': f'스폰 금지 빛블록 ({r}칸)', 'color': 'red', 'italic': False}) + "'"
    lore = ("['" + J({'text': f'설치하면 반경 {r}칸 안에 야생 포켓몬과', 'color': 'gray', 'italic': False}) + "','"
            + J({'text': '적대 몹이 나타나지 않습니다. (안 보이는 블록)', 'color': 'gray', 'italic': False}) + "','"
            + J({'text': '빛블록을 든 채 크리에이티브에서 부수면 해제', 'color': 'dark_gray', 'italic': False}) + "']")
    return (f'light[block_state={{level:"{LEVEL}"}},custom_name={name},lore={lore},'
            f'custom_data={{nospawn:{r}}},enchantment_glint_override=true]')


def build():
    f = {}
    f['pack.mcmeta'] = J({'pack': {'pack_format': 48, 'description': [
        {'text': '스폰 금지 빛블록 (30·50칸)\n', 'color': 'red'}, {'text': '/function nospawn:menu', 'color': 'yellow'}]}})
    f['data/minecraft/tags/function/load.json'] = J({'values': [f'{NS}:load']})
    f[f'data/{NS}/tags/entity_type/hostile.json'] = J({'values': [{'id': f'minecraft:{m}', 'required': False} for m in HOSTILE]})
    f[f'data/{NS}/tags/block/see_through.json'] = J({'values': [{'id': f'minecraft:{m}', 'required': False} for m in SEE]})
    for r in RADII:
        f[f'data/{NS}/advancement/placed_{r}.json'] = J({
            'criteria': {'placed': {'trigger': 'minecraft:placed_block', 'conditions': {'location': [
                {'condition': 'minecraft:block_state_property', 'block': 'minecraft:light'},
                {'condition': 'minecraft:match_tool', 'predicate': {'items': 'minecraft:light',
                                                                    'predicates': {'minecraft:custom_data': f'{{nospawn:{r}}}'}}}]}}},
            'rewards': {'function': f'{NS}:on_place_{r}'}})

    xyz = lambda sel: [f'execute store result score #{c} ns run data get entity {sel} Pos[{i}]' for i, c in enumerate('xyz')]
    XYZ = [{'score': {'name': '#x', 'objective': 'ns'}}, ' ', {'score': {'name': '#y', 'objective': 'ns'}}, ' ',
           {'score': {'name': '#z', 'objective': 'ns'}}]
    fn = {}
    fn['load'] = [
        'scoreboard objectives add ns dummy',
        f'schedule function {NS}:loop {PERIOD}t replace',
        'tellraw @a ' + J([{'text': '[스폰 금지] ', 'color': 'red'}, {'text': '불러옴 · ', 'color': 'gray'},
                           {'text': '[메뉴 열기]', 'color': 'yellow',
                            'clickEvent': {'action': 'run_command', 'value': f'/function {NS}:menu'}}])]
    fn['loop'] = [f'schedule function {NS}:loop {PERIOD}t replace',
                  f'execute as @e[type=marker,tag={NS}] at @s unless block ~ ~ ~ minecraft:light run function {NS}:lost']
    for r in RADII:
        fn['loop'] += [f'execute as @e[type=marker,tag=ns{r}] at @s run function {NS}:sweep_{r}',
                       f'execute as @e[type=marker,tag=ns{r}] at @s run function {NS}:sweep_pokemon_{r}']
        # 적대 몹: 이름표를 붙였거나 사라지지 않게 고정된 몹은 남김
        fn[f'sweep_{r}'] = [f'execute as @e[type=#{NS}:hostile,distance=..{r}] unless data entity @s CustomName '
                            f'unless data entity @s {{PersistenceRequired:1b}} run function {NS}:remove']
        # 야생 포켓몬만: 주인(Owner)·배틀 중(BattleId)·목장(Tethering)·고정·배틀 불가 제외.
        # Cobblemon이 없으면 이 함수만 불러오기에 실패하고 나머지는 그대로 동작한다.
        fn[f'sweep_pokemon_{r}'] = [f'execute as @e[type=cobblemon:pokemon,distance=..{r}] unless data entity @s Owner '
                                    'unless data entity @s BattleId unless data entity @s Tethering '
                                    'unless data entity @s {PersistenceRequired:1b} unless data entity @s {Unbattleable:1b} '
                                    f'run function {NS}:remove']
        fn[f'on_place_{r}'] = [f'advancement revoke @s only {NS}:placed_{r}', f'scoreboard players set #r ns {r}',
                               f'function {NS}:add']
        ring = []
        n = 64 if r <= 30 else 96
        for i in range(n):
            a = 2 * math.pi * i / n
            ring.append(f'particle minecraft:end_rod ~{r * math.cos(a):.2f} ~ ~{r * math.sin(a):.2f} 0 0.4 0 0 3 force @a[distance=..160]')
        ring.append('particle minecraft:end_rod ~ ~ ~ 0.2 1 0.2 0.02 30 force @a[distance=..160]')
        fn[f'ring_{r}'] = ring
        fn[f'give_{r}'] = [f'give @s {item(r)} 1']
    fn['remove'] = ['tp @s ~ -2000 ~', 'kill @s']   # 공허로 보낸 뒤 처리 → 전리품·경험치가 남지 않음
    fn['lost'] = xyz('@s') + [
        'tellraw @a[distance=..96] ' + J([{'text': '[스폰 금지] ', 'color': 'red'}, {'text': '빛블록이 사라져 해제됨: ', 'color': 'gray'}] + XYZ),
        'kill @s']
    # 등록: 방금 설치한 빛블록을 시선 방향으로 찾는다(최대 6칸, 단단한 블록에 닿으면 멈춤)
    fn['add'] = [
        'tag @s add ns_user', 'scoreboard players set #steps ns 0', 'scoreboard players set #found ns 0',
        f'execute anchored eyes positioned ^ ^ ^ run function {NS}:ray',
        'execute if score #found ns matches 0 run tellraw @s ' + J([{'text': '[스폰 금지] ', 'color': 'red'},
            {'text': '설치한 빛블록을 찾지 못했습니다. 블록을 바라본 채로 설치해 주세요.', 'color': 'gray'}]),
        'tag @s remove ns_user']
    fn['ray'] = [
        f'execute if block ~ ~ ~ minecraft:light[level={LEVEL}] align xyz positioned ~.5 ~.5 ~.5 '
        f'unless entity @e[type=marker,tag={NS},distance=..0.6] unless entity @e[type=marker,tag=reach,distance=..0.6] '
        f'run return run function {NS}:register',
        f'execute unless block ~ ~ ~ #{NS}:see_through run return 0',
        'scoreboard players add #steps ns 1',
        f'execute if score #steps ns matches ..60 positioned ^ ^ ^0.1 run function {NS}:ray']
    fn['register'] = ['scoreboard players set #found ns 1']
    for r in RADII:
        fn['register'].append(f'execute if score #r ns matches {r} run summon marker ~ ~ ~ {{Tags:["{NS}","ns{r}","ns_new"]}}')
    fn['register'] += xyz('@e[type=marker,tag=ns_new,limit=1]') + [
        'tag @e[type=marker,tag=ns_new] remove ns_new',
        'tellraw @a[tag=ns_user] ' + J([{'text': '[스폰 금지] ', 'color': 'red'}, {'text': '등록 완료 · 반경 ', 'color': 'white'},
                                        {'score': {'name': '#r', 'objective': 'ns'}, 'color': 'yellow'}, {'text': '칸 · ', 'color': 'white'}] + XYZ)]
    for r in RADII:
        fn['register'].append(f'execute if score #r ns matches {r} run function {NS}:ring_{r}')
    fn['show'] = [f'execute as @e[type=marker,tag=ns{r}] at @s run function {NS}:ring_{r}' for r in RADII] + [
        'tellraw @s ' + J({'text': '[스폰 금지] 등록된 블록마다 범위를 파티클 원으로 표시했습니다. (가까이 있어야 보임)', 'color': 'gray'})]
    fn['list'] = [
        'execute store result score #n ns if entity @e[type=marker,tag=nospawn]',
        'tellraw @s ' + J([{'text': '[스폰 금지] ', 'color': 'red'}, {'text': '불러온 범위 안에 등록된 블록 ', 'color': 'gray'},
                           {'score': {'name': '#n', 'objective': 'ns'}, 'color': 'yellow'}, {'text': '개', 'color': 'gray'}]),
        'tag @s add ns_user']
    for r in RADII:
        fn['list'].append(f'execute as @e[type=marker,tag=ns{r}] run function {NS}:list_{r}')
        fn[f'list_{r}'] = xyz('@s') + ['tellraw @a[tag=ns_user] ' + J([{'text': f' · {r}칸  ', 'color': 'gray'}] + XYZ)]
    fn['list'].append('tag @s remove ns_user')
    fn['remove_all'] = [f'kill @e[type=marker,tag={NS}]',
                        'tellraw @s ' + J({'text': '[스폰 금지] 불러온 범위 안의 등록을 모두 해제했습니다. (빛블록은 그대로 남음)', 'color': 'gray'})]
    btn = lambda label, cmd, hover, color='yellow': {'text': label, 'color': color,
                                                     'clickEvent': {'action': 'run_command', 'value': cmd},
                                                     'hoverEvent': {'action': 'show_text', 'contents': hover}}
    fn['menu'] = [
        'tellraw @s ' + J({'text': '━━━━━ 스폰 금지 빛블록 ━━━━━', 'color': 'red', 'bold': True}),
        'tellraw @s ' + J({'text': '받은 빛블록을 설치하면 그 둘레 안에 야생 포켓몬·적대 몹이 나타나지 않습니다. 블록은 손에 빛블록을 들었을 때만 보입니다.', 'color': 'gray'}),
        'tellraw @s ' + J([btn(f'[{r}칸 블록 받기]', f'/function {NS}:give_{r}', f'반경 {r}칸 스폰 금지 빛블록 1개') for r in RADII]
                          + [' ', btn('[범위 보기]', f'/function {NS}:show', '등록된 블록마다 범위를 파티클 원으로 표시', 'aqua'), ' ',
                             btn('[목록]', f'/function {NS}:list', '등록된 블록 좌표 보기', 'aqua'), ' ',
                             btn('[모두 해제]', f'/function {NS}:remove_all', '불러온 범위 안의 등록을 모두 해제', 'red')])]
    for k, v in fn.items():
        f[f'data/{NS}/function/{k}.mcfunction'] = '\n'.join(v) + '\n'
    return f


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nospawn_datapack.zip')
    files = build()
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for p, c in sorted(files.items()): z.writestr(p, c)
    print(out, len(files), 'files')
