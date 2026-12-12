"""스폰 금지 블록 데이터팩 (Minecraft 1.21.1, pack_format 48).

동작: 등록된 자석석(lodestone) 둘레 반경 R칸 안에 나타난 야생 포켓몬·적대 몹을 0.5초마다 치운다.
데이터팩은 스폰 자체를 막을 수 없으므로 '나타나자마자 치우는' 방식이다.
"""
import json, math, os, sys, zipfile

R = 20                      # 반경(칸)
PERIOD = 10                 # 몇 틱마다 검사할지 (10틱 = 0.5초)
NS = 'nospawn'
J = lambda o: json.dumps(o, ensure_ascii=False)

HOSTILE = ['zombie', 'zombie_villager', 'husk', 'drowned', 'skeleton', 'stray', 'bogged', 'creeper', 'spider',
           'cave_spider', 'enderman', 'witch', 'slime', 'phantom', 'silverfish', 'endermite', 'pillager', 'vindicator',
           'evoker', 'ravager', 'vex', 'guardian', 'magma_cube', 'blaze', 'ghast', 'wither_skeleton', 'piglin_brute',
           'hoglin', 'zoglin', 'breeze']

ITEM = ('lodestone[custom_name=' + "'" + J({'text': '스폰 금지 블록', 'color': 'red', 'italic': False}) + "'"
        + ',lore=[' + "'" + J({'text': f'설치하면 반경 {R}칸 안에 야생 포켓몬과', 'color': 'gray', 'italic': False}) + "','"
        + J({'text': '적대 몹이 나타나지 않습니다. 부수면 해제.', 'color': 'gray', 'italic': False}) + "'"
        + '],custom_data={nospawn:1b},enchantment_glint_override=true]')


def T(*parts):
    return 'tellraw @a[tag=ns_user] ' + J(list(parts))


def build():
    f = {}
    f['pack.mcmeta'] = J({'pack': {'pack_format': 48, 'description': [
        {'text': '스폰 금지 블록\n', 'color': 'red'}, {'text': '/function nospawn:menu', 'color': 'yellow'}]}})
    f['data/minecraft/tags/function/load.json'] = J({'values': [f'{NS}:load']})
    f[f'data/{NS}/tags/entity_type/hostile.json'] = J({'values': [{'id': f'minecraft:{m}', 'required': False} for m in HOSTILE]})
    f[f'data/{NS}/advancement/placed.json'] = J({
        'criteria': {'placed': {'trigger': 'minecraft:placed_block', 'conditions': {'location': [
            {'condition': 'minecraft:block_state_property', 'block': 'minecraft:lodestone'},
            {'condition': 'minecraft:match_tool', 'predicate': {'items': 'minecraft:lodestone',
                                                                'predicates': {'minecraft:custom_data': '{nospawn:1b}'}}}]}}},
        'rewards': {'function': f'{NS}:on_place'}})

    fn = {}
    fn['load'] = [
        'scoreboard objectives add ns dummy',
        f'schedule function {NS}:loop {PERIOD}t replace',
        'tellraw @a ' + J([{'text': '[스폰 금지 블록] ', 'color': 'red'}, {'text': '불러옴 · ', 'color': 'gray'},
                           {'text': '[메뉴 열기]', 'color': 'yellow', 'underlined': True,
                            'clickEvent': {'action': 'run_command', 'value': f'/function {NS}:menu'}}])]
    fn['loop'] = [
        f'schedule function {NS}:loop {PERIOD}t replace',
        # 블록이 부서졌으면 등록 해제
        f'execute as @e[type=marker,tag={NS}] at @s unless block ~ ~ ~ minecraft:lodestone run function {NS}:lost',
        f'execute as @e[type=marker,tag={NS}] at @s run function {NS}:sweep',
        f'execute as @e[type=marker,tag={NS}] at @s run function {NS}:sweep_pokemon']
    # 적대 몹: 이름표를 붙였거나 사라지지 않게 고정된 몹은 남김
    fn['sweep'] = [f'execute as @e[type=#{NS}:hostile,distance=..{R}] unless data entity @s CustomName '
                   f'unless data entity @s {{PersistenceRequired:1b}} run function {NS}:remove']
    # 야생 포켓몬만: 주인(Owner)·배틀 중(BattleId)·목장(Tethering)·고정(PersistenceRequired)·배틀 불가(Unbattleable) 제외.
    # Cobblemon이 없으면 이 함수만 불러오기에 실패하고 나머지는 그대로 동작한다.
    fn['sweep_pokemon'] = [f'execute as @e[type=cobblemon:pokemon,distance=..{R}] unless data entity @s Owner '
                           'unless data entity @s BattleId unless data entity @s Tethering '
                           'unless data entity @s {PersistenceRequired:1b} unless data entity @s {Unbattleable:1b} '
                           f'run function {NS}:remove']
    fn['remove'] = ['tp @s ~ -2000 ~', 'kill @s']   # 공허로 보낸 뒤 처리 → 전리품·경험치가 남지 않음
    fn['lost'] = [
        'execute store result score #x ns run data get entity @s Pos[0]',
        'execute store result score #y ns run data get entity @s Pos[1]',
        'execute store result score #z ns run data get entity @s Pos[2]',
        'tellraw @a[distance=..64] ' + J([{'text': '[스폰 금지 블록] ', 'color': 'red'}, {'text': '블록이 사라져 해제됨: ', 'color': 'gray'},
                                           {'score': {'name': '#x', 'objective': 'ns'}}, ' ', {'score': {'name': '#y', 'objective': 'ns'}},
                                           ' ', {'score': {'name': '#z', 'objective': 'ns'}}]),
        'kill @s']

    # 등록: 바라보는 자석석을 찾는다(최대 6칸)
    fn['on_place'] = [f'advancement revoke @s only {NS}:placed', f'function {NS}:add']
    fn['add'] = [
        'tag @s add ns_user', 'scoreboard players set #steps ns 0', 'scoreboard players set #found ns 0',
        f'execute anchored eyes positioned ^ ^ ^ run function {NS}:ray',
        'execute if score #found ns matches 0 run ' + T({'text': '[스폰 금지 블록] ', 'color': 'red'},
                                                         {'text': '바라보는 곳(6칸 안)에 아직 등록되지 않은 자석석이 없습니다.', 'color': 'gray'}),
        'tag @s remove ns_user']
    fn['ray'] = [
        f'execute if block ~ ~ ~ minecraft:lodestone align xyz positioned ~.5 ~.5 ~.5 '
        f'unless entity @e[type=marker,tag={NS},distance=..0.6] run return run function {NS}:register',
        'scoreboard players add #steps ns 1',
        f'execute if score #steps ns matches ..60 positioned ^ ^ ^0.1 run function {NS}:ray']
    fn['register'] = [
        'scoreboard players set #found ns 1',
        f'summon marker ~ ~ ~ {{Tags:["{NS}","ns_new"]}}',
        'execute store result score #x ns run data get entity @e[type=marker,tag=ns_new,limit=1] Pos[0]',
        'execute store result score #y ns run data get entity @e[type=marker,tag=ns_new,limit=1] Pos[1]',
        'execute store result score #z ns run data get entity @e[type=marker,tag=ns_new,limit=1] Pos[2]',
        'tag @e[type=marker,tag=ns_new] remove ns_new',
        T({'text': '[스폰 금지 블록] ', 'color': 'red'}, {'text': f'등록 완료 (반경 {R}칸): ', 'color': 'white'},
          {'score': {'name': '#x', 'objective': 'ns'}}, ' ', {'score': {'name': '#y', 'objective': 'ns'}}, ' ',
          {'score': {'name': '#z', 'objective': 'ns'}}),
        f'function {NS}:ring']
    # 범위 표시: 반경 R 원을 따라 파티클
    ring = []
    for i in range(48):
        a = 2 * math.pi * i / 48
        ring.append(f'particle minecraft:end_rod ~{R * math.cos(a):.2f} ~ ~{R * math.sin(a):.2f} 0 0.4 0 0 3 force @a[distance=..96]')
    ring.append('particle minecraft:end_rod ~ ~1 ~ 0.2 1 0.2 0.02 30 force @a[distance=..96]')
    fn['ring'] = ring
    fn['show'] = [f'execute as @e[type=marker,tag={NS}] at @s run function {NS}:ring',
                  'tellraw @s ' + J({'text': '[스폰 금지 블록] 등록된 블록마다 범위를 표시했습니다. (가까이 있어야 보임)', 'color': 'gray'})]
    fn['list'] = [
        'tag @s add ns_user',
        'execute store result score #n ns if entity @e[type=marker,tag=nospawn]',
        T({'text': '[스폰 금지 블록] ', 'color': 'red'}, {'text': '불러온 범위 안에 등록된 블록 ', 'color': 'gray'},
          {'score': {'name': '#n', 'objective': 'ns'}, 'color': 'yellow'}, {'text': '개', 'color': 'gray'}),
        f'execute as @e[type=marker,tag={NS}] run function {NS}:list_one',
        'tag @s remove ns_user']
    fn['list_one'] = [
        'execute store result score #x ns run data get entity @s Pos[0]',
        'execute store result score #y ns run data get entity @s Pos[1]',
        'execute store result score #z ns run data get entity @s Pos[2]',
        T({'text': ' · ', 'color': 'gray'}, {'score': {'name': '#x', 'objective': 'ns'}}, ' ',
          {'score': {'name': '#y', 'objective': 'ns'}}, ' ', {'score': {'name': '#z', 'objective': 'ns'}})]
    fn['remove_all'] = [f'kill @e[type=marker,tag={NS}]',
                        'tellraw @s ' + J({'text': '[스폰 금지 블록] 불러온 범위 안의 등록을 모두 해제했습니다. (자석석 블록은 그대로)', 'color': 'gray'})]
    fn['give'] = [f'give @s {ITEM} 1']
    btn = lambda label, cmd, hover, color='yellow': {'text': label, 'color': color, 'underlined': False,
                                                     'clickEvent': {'action': 'run_command', 'value': cmd},
                                                     'hoverEvent': {'action': 'show_text', 'contents': hover}}
    fn['menu'] = [
        'tellraw @s ' + J({'text': '━━━━━ 스폰 금지 블록 ━━━━━', 'color': 'red', 'bold': True}),
        'tellraw @s ' + J({'text': f'받은 블록을 설치하면 반경 {R}칸 안에 야생 포켓몬·적대 몹이 나타나지 않습니다. 부수면 해제됩니다.', 'color': 'gray'}),
        'tellraw @s ' + J([btn('[블록 받기]', f'/function {NS}:give', '스폰 금지 블록(자석석) 1개 받기'), ' ',
                           btn('[바라보는 자석석 등록]', f'/function {NS}:add', '이미 설치된 일반 자석석을 바라보고 누르면 등록'), ' ',
                           btn('[범위 보기]', f'/function {NS}:show', f'반경 {R}칸 원을 파티클로 표시', 'aqua'), ' ',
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
