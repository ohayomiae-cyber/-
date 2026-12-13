"""사거리 2배 빛블록 데이터팩 (Minecraft 1.21.1, pack_format 48).

동작: 등록된 빛블록(light, level 0)을 가운데로 한 20×20×20칸 안에 있는 플레이어의
엔티티 사거리(player.entity_interaction_range, 기본 3: 때리기·포켓몬/NPC 클릭)만 2배로 만든다.
블록 사거리(설치·부수기)는 그대로 둔다. 0.5초마다 범위를 검사해 들어오면 켜고 나가면 끈다.
"""
import json, os, sys, zipfile

SIZE = 20                   # 한 변 길이(칸). 블록 중심에서 ±SIZE/2
PERIOD = 10                 # 몇 틱마다 검사할지 (10틱 = 0.5초)
NS = 'reach'
OTHER = 'nospawn'           # 스폰 금지 빛블록 데이터팩 마커 태그(같은 빛블록을 잘못 등록하지 않도록)
LEVEL = 0
MOD = f'{NS}:double'        # 속성 수정자 ID
ATTRS = ('minecraft:player.entity_interaction_range',)
OLD_ATTRS = ('minecraft:player.block_interaction_range',)  # 이전 버전이 늘려 둔 것 정리용
J = lambda o: json.dumps(o, ensure_ascii=False)
SEE = ['air', 'cave_air', 'void_air', 'light', 'water', 'short_grass', 'tall_grass', 'fern', 'large_fern', 'snow',
       'dead_bush', 'vine', 'glow_lichen', 'seagrass', 'tall_seagrass']


def item():
    name = "'" + J({'text': f'사거리 2배 빛블록 ({SIZE}×{SIZE})', 'color': 'aqua', 'italic': False}) + "'"
    lore = ("['" + J({'text': f'설치하면 둘레 {SIZE}×{SIZE}×{SIZE}칸 안의 플레이어', 'color': 'gray', 'italic': False}) + "','"
            + J({'text': '때리기·포켓몬/NPC 상호작용 거리가 2배가 됩니다.', 'color': 'gray', 'italic': False}) + "','"
            + J({'text': '빛블록을 든 채 크리에이티브에서 부수면 해제', 'color': 'dark_gray', 'italic': False}) + "']")
    return (f'light[block_state={{level:"{LEVEL}"}},custom_name={name},lore={lore},'
            f'custom_data={{{NS}:1b}},enchantment_glint_override=true]')


def build():
    h = SIZE // 2
    f = {}
    f['pack.mcmeta'] = J({'pack': {'pack_format': 48, 'description': [
        {'text': f'사거리 2배 빛블록 ({SIZE}×{SIZE})\n', 'color': 'aqua'}, {'text': f'/function {NS}:menu', 'color': 'yellow'}]}})
    f['data/minecraft/tags/function/load.json'] = J({'values': [f'{NS}:load']})
    f[f'data/{NS}/tags/block/see_through.json'] = J({'values': [{'id': f'minecraft:{m}', 'required': False} for m in SEE]})
    f[f'data/{NS}/advancement/placed.json'] = J({
        'criteria': {'placed': {'trigger': 'minecraft:placed_block', 'conditions': {'location': [
            {'condition': 'minecraft:block_state_property', 'block': 'minecraft:light'},
            {'condition': 'minecraft:match_tool', 'predicate': {'items': 'minecraft:light',
                                                                'predicates': {'minecraft:custom_data': f'{{{NS}:1b}}'}}}]}}},
        'rewards': {'function': f'{NS}:on_place'}})

    xyz = lambda sel: [f'execute store result score #{c} {NS} run data get entity {sel} Pos[{i}]' for i, c in enumerate('xyz')]
    XYZ = [{'score': {'name': f'#{c}', 'objective': NS}} if c != ' ' else ' ' for c in 'x y z']
    tag = lambda text, color='gray': [{'text': '[사거리] ', 'color': 'aqua'}, {'text': text, 'color': color}]
    fn = {}
    fn['load'] = [
        f'scoreboard objectives add {NS} dummy',
        f'schedule function {NS}:loop {PERIOD}t replace',
        'tellraw @a ' + J(tag('불러옴 · ') + [{'text': '[메뉴 열기]', 'color': 'yellow',
                                              'clickEvent': {'action': 'run_command', 'value': f'/function {NS}:menu'}}])]
    fn['loop'] = [
        f'schedule function {NS}:loop {PERIOD}t replace',
        f'execute as @e[type=marker,tag={NS}] at @s unless block ~ ~ ~ minecraft:light run function {NS}:lost',
        f'tag @a remove {NS}_in',
        # 블록 중심(~ ~ ~)에서 -h 만큼 옮긴 모서리부터 SIZE칸 상자 안의 플레이어
        f'execute as @e[type=marker,tag={NS}] at @s positioned ~-{h} ~-{h} ~-{h} '
        f'run tag @a[dx={SIZE - 1},dy={SIZE - 1},dz={SIZE - 1}] add {NS}_in',
        # 이미 있으면 add는 실패하고 없으면 remove가 실패할 뿐이라 상태 태그 없이 매번 맞춘다(죽거나 재접속해도 안전)
    ] + [f'execute as @a[tag={NS}_in] run attribute @s {a} modifier add {MOD} 1 add_multiplied_total' for a in ATTRS] \
      + [f'execute as @a[tag=!{NS}_in] run attribute @s {a} modifier remove {MOD}' for a in ATTRS] \
      + [f'execute as @a run attribute @s {a} modifier remove {MOD}' for a in OLD_ATTRS]
    fn['on_place'] = [f'advancement revoke @s only {NS}:placed', f'function {NS}:add']
    fn['lost'] = xyz('@s') + ['tellraw @a[distance=..64] ' + J(tag('빛블록이 사라져 해제됨: ') + XYZ), 'kill @s']
    fn['add'] = [
        f'tag @s add {NS}_user', f'scoreboard players set #steps {NS} 0', f'scoreboard players set #found {NS} 0',
        f'execute anchored eyes positioned ^ ^ ^ run function {NS}:ray',
        f'execute if score #found {NS} matches 0 run tellraw @s ' + J(tag('설치한 빛블록을 찾지 못했습니다. 블록을 바라본 채로 설치해 주세요.')),
        f'tag @s remove {NS}_user']
    fn['ray'] = [
        f'execute if block ~ ~ ~ minecraft:light[level={LEVEL}] align xyz positioned ~.5 ~.5 ~.5 '
        f'unless entity @e[type=marker,tag={NS},distance=..0.6] unless entity @e[type=marker,tag={OTHER},distance=..0.6] '
        f'run return run function {NS}:register',
        f'execute unless block ~ ~ ~ #{NS}:see_through run return 0',
        f'scoreboard players add #steps {NS} 1',
        f'execute if score #steps {NS} matches ..60 positioned ^ ^ ^0.1 run function {NS}:ray']
    fn['register'] = [f'scoreboard players set #found {NS} 1',
                      f'summon marker ~ ~ ~ {{Tags:["{NS}","{NS}_new"]}}'] + xyz(f'@e[type=marker,tag={NS}_new,limit=1]') + [
        f'tag @e[type=marker,tag={NS}_new] remove {NS}_new',
        f'tellraw @a[tag={NS}_user] ' + J(tag(f'등록 완료 · {SIZE}×{SIZE}×{SIZE} · ', 'white') + XYZ),
        f'function {NS}:box']
    # 범위 상자 테두리(블록 높이의 가로 사각형 + 네 모서리 기둥)
    box = []
    for i in range(-h, h + 1):
        for x, z in ((i, -h), (i, h), (-h, i), (h, i)):
            box.append(f'particle minecraft:end_rod ~{x} ~ ~{z} 0 0 0 0 1 force @a[distance=..96]')
    for x, z in ((-h, -h), (-h, h), (h, -h), (h, h)):
        for y in range(-h, h + 1, 2):
            box.append(f'particle minecraft:end_rod ~{x} ~{y} ~{z} 0 0 0 0 1 force @a[distance=..96]')
    box.append('particle minecraft:end_rod ~ ~ ~ 0.2 1 0.2 0.02 30 force @a[distance=..96]')
    fn['box'] = sorted(set(box), key=box.index)
    fn['give'] = [f'give @s {item()} 1']
    fn['show'] = [f'execute as @e[type=marker,tag={NS}] at @s run function {NS}:box',
                  'tellraw @s ' + J(tag('등록된 블록마다 범위를 파티클 상자로 표시했습니다. (가까이 있어야 보임)'))]
    fn['list'] = [f'execute store result score #n {NS} if entity @e[type=marker,tag={NS}]',
                  'tellraw @s ' + J(tag('불러온 범위 안에 등록된 블록 ') + [{'score': {'name': '#n', 'objective': NS}, 'color': 'yellow'},
                                                                   {'text': '개', 'color': 'gray'}]),
                  f'tag @s add {NS}_user', f'execute as @e[type=marker,tag={NS}] run function {NS}:list_one', f'tag @s remove {NS}_user']
    fn['list_one'] = xyz('@s') + [f'tellraw @a[tag={NS}_user] ' + J([{'text': ' · ', 'color': 'gray'}] + XYZ)]
    fn['remove_all'] = [f'kill @e[type=marker,tag={NS}]',
                        'tellraw @s ' + J(tag('불러온 범위 안의 등록을 모두 해제했습니다. (빛블록은 그대로 남음)'))]
    # 데이터팩을 빼기 전에 실행: 접속 중인 모든 플레이어의 사거리를 원래대로
    fn['clear'] = [f'execute as @a run attribute @s {a} modifier remove {MOD}' for a in ATTRS + OLD_ATTRS] + [
        'tellraw @s ' + J(tag('접속 중인 모든 플레이어의 사거리를 원래대로 돌렸습니다.'))]
    btn = lambda label, cmd, hover, color='yellow': {'text': label, 'color': color,
                                                     'clickEvent': {'action': 'run_command', 'value': cmd},
                                                     'hoverEvent': {'action': 'show_text', 'contents': hover}}
    fn['menu'] = [
        'tellraw @s ' + J({'text': '━━━━━ 사거리 2배 빛블록 ━━━━━', 'color': 'aqua', 'bold': True}),
        'tellraw @s ' + J({'text': f'받은 빛블록을 설치하면 둘레 {SIZE}×{SIZE}×{SIZE}칸 안의 플레이어가 때리기·포켓몬/NPC 클릭을 '
                                   '2배 거리(3→6칸)에서 할 수 있습니다. 블록 설치·부수기 거리는 그대로입니다.', 'color': 'gray'}),
        'tellraw @s ' + J([btn('[블록 받기]', f'/function {NS}:give', '사거리 2배 빛블록 1개'), ' ',
                           btn('[범위 보기]', f'/function {NS}:show', '등록된 블록마다 범위를 파티클 상자로 표시', 'aqua'), ' ',
                           btn('[목록]', f'/function {NS}:list', '등록된 블록 좌표 보기', 'aqua'), ' ',
                           btn('[모두 해제]', f'/function {NS}:remove_all', '불러온 범위 안의 등록을 모두 해제', 'red'), ' ',
                           btn('[사거리 초기화]', f'/function {NS}:clear', '데이터팩을 빼기 전에 눌러 주세요', 'red')])]
    for k, v in fn.items():
        f[f'data/{NS}/function/{k}.mcfunction'] = '\n'.join(v) + '\n'
    return f


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'reach_datapack.zip')
    files = build()
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for p, c in sorted(files.items()): z.writestr(p, c)
    print(out, len(files), 'files')
