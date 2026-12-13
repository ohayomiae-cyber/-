"""CCC × Mega Showdown 호환 리소스팩 생성기.

사용: python3 build_fix.py <mega_showdown jar> <CCC zip> <출력 zip>

CCC(리소스팩)는 Mega Showdown jar 안의 파일과 '같은 경로'에 다른 내용을 넣어 그것들을 가린다.
이 스크립트는 두 아카이브를 비교해 아래 네 가지를 새 리소스팩에 담는다. 팩을 CCC보다 위에 두면 적용된다.

1. 복원: RESTORE 종 폴더에서 CCC가 Mega Showdown과 같은 경로에 다른 내용을 넣은 파일
   → Mega Showdown 원본 바이트 그대로.
2. ID 맞추기(Fezandipiti): CCC의 1016_fezandipiti 모델/포저/애니메이션/리졸버가
   Mega Showdown의 1016_ferandipiti 것과 같은 ID라서 경로순으로 CCC가 이긴다
   → 그 CCC 경로에 Mega Showdown 내용을 넣어 둘을 같게 만든다.
3. 무력화: NEUTRALIZE 종 폴더에서 CCC에만 있는 리졸버 → 빈 variations 리졸버
   (Cobblemon ModelVariationSet은 variations 기본값이 빈 리스트라 유효하다).
4. 패치: CCC 파일 안의 명백한 이름 오류만 최소 문자열 치환.
"""
import hashlib, json, sys, zipfile

A = 'assets/cobblemon/'
P = A + 'bedrock/pokemon/'
RESTORE = ('0493_arceus', '0892_urshifu', '0898_calyrex', '0998_baxcalibur', '1017_ogerpon',
           '0386_deoxys', '0648_meloetta', '1016_fezandipiti')
NEUTRALIZE = ('0998_baxcalibur', '1017_ogerpon', '0058_growlithe')
KINDS = ('bedrock/pokemon/resolvers', 'bedrock/pokemon/models', 'bedrock/pokemon/posers',
         'bedrock/pokemon/animations', 'textures/pokemon')
ALIGN = {  # CCC 경로 -> 같은 ID를 가진 Mega Showdown 경로
    P + 'models/1016_fezandipiti/fezandipiti.geo.json': P + 'models/1016_ferandipiti/fezandipiti.geo.json',
    P + 'posers/1016_fezandipiti/fezandipiti.json': P + 'posers/1016_ferandipiti/fezandipiti.json',
    P + 'animations/1016_fezandipiti/fezandipiti.animation.json':
        P + 'animations/1016_ferandipiti/pokemans_fezandipiti.animation.json',
    P + 'resolvers/1016_fezandipiti/0_fezandipiti_base.json': P + 'resolvers/1016_ferandipiti/0_fezandipiti_base.json',
}
PATCHES = {  # CCC 경로 -> [(찾을 문자열, 바꿀 문자열, 기대 횟수)]
    # 히스이 윈디 애니메이션이 일반 윈디 이름(animation.arcanine.*)을 써서 원본 윈디 애니메이션을 덮어씀
    P + 'animations/0059_arcanine/arcanine_hisuian.animation.json': [
        ('"animation.arcanine.', '"animation.arcanine_hisuian.', 4)],
    # 히스이 윈디 포저가 존재하지 않는 riolu.sleep 을 참조
    P + 'posers/0059_arcanine/arcanine_hisuian.json': [("'riolu', 'sleep'", "'arcanine_hisuian', 'sleep'", 1)],
    # 가라르 달마무스 애니메이션 파일에 남은 일반 달마무스 이름(animation.darmanitan.*) 14개가
    # 원본 달마무스 애니메이션을 덮어씀. 가라르 포저는 darmanitan_galar.* 만 쓰므로 안 쓰는 이름으로 옮김
    P + 'animations/0555_darmanitan/darmanitan_galar.animation.json': [
        ('"animation.darmanitan.', '"animation.darmanitan_galar_unused.', 14)],
    # 제르네아스 포저 float 포즈의 따옴표 오타
    P + 'posers/0716_xerneas/xerneas.json': [("'ground_idle'')", "'ground_idle')", 1)],
}
MCMETA = {'pack': {'pack_format': 34,
                   'description': 'CCC × Mega Showdown compatibility fix (Arceus, Urshifu and other forms)'}}


def in_folders(n, folders):
    return n.startswith(A) and not n.endswith('/') and \
        any(f'/{k}/{s}/' in n for k in KINDS for s in folders)


def build(msd, ccc):
    msd_names, out = set(msd.namelist()), {}
    for n in ccc.namelist():
        if in_folders(n, RESTORE) and n in msd_names and ccc.read(n) != msd.read(n):
            out[n] = ('restore', msd.read(n))
    for c, m in ALIGN.items():
        if c in ccc.namelist():
            out[c] = ('align', msd.read(m))
    for n in ccc.namelist():
        if in_folders(n, NEUTRALIZE) and '/resolvers/' in n and n not in msd_names and n.endswith('.json'):
            species = json.loads(ccc.read(n))['species']
            out[n] = ('neutralize', (json.dumps({'species': species, 'order': 0, 'variations': []},
                                                indent=2) + '\n').encode())
    for n, subs in PATCHES.items():
        text = ccc.read(n).decode('utf-8')
        for old, new, count in subs:
            if text.count(old) != count:
                raise SystemExit(f'{n}: "{old}" 가 {text.count(old)}번 (기대 {count}번) — CCC 버전이 다름')
            text = text.replace(old, new)
        out[n] = ('patch', text.encode('utf-8'))
    return out


def main(msd_path, ccc_path, dest):
    files = build(zipfile.ZipFile(msd_path), zipfile.ZipFile(ccc_path))
    with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('pack.mcmeta', json.dumps(MCMETA, ensure_ascii=False, indent=2) + '\n')
        for n in sorted(files):
            z.writestr(n, files[n][1])
    for n in sorted(files):
        print(f'{files[n][0]:10} {hashlib.sha256(files[n][1]).hexdigest()[:16]} {n}')
    print(len(files), 'files ->', dest)


if __name__ == '__main__':
    main(*sys.argv[1:4])
