"""CCC × Mega Showdown 아르세우스·우라오스 호환 리소스팩 생성기.

사용: python3 build_fix.py <mega_showdown jar> <CCC zip> <출력 zip>

CCC(리소스팩)는 Mega Showdown jar 안의 파일과 '같은 경로'에 다른 내용을 넣어 그것들을 가린다.
이 스크립트는 두 아카이브를 비교해, 같은 경로인데 내용이 다른 아르세우스·우라오스 파일만 골라
Mega Showdown 원본 바이트 그대로 새 리소스팩에 담는다. 이 팩을 CCC보다 위에 두면 원본이 다시 이긴다.
"""
import hashlib, json, sys, zipfile

SPECIES = ('0493_arceus', '0892_urshifu')
KINDS = ('bedrock/pokemon/resolvers', 'bedrock/pokemon/models', 'bedrock/pokemon/posers',
         'bedrock/pokemon/animations', 'textures/pokemon')
MCMETA = {'pack': {'pack_format': 34,
                   'description': 'CCC × Mega Showdown compatibility fix for Arceus and Urshifu'}}


def wanted(n):
    return n.startswith('assets/cobblemon/') and not n.endswith('/') and \
        any(f'/{k}/{s}/' in n for k in KINDS for s in SPECIES)


def main(msd_path, ccc_path, out):
    msd, ccc = zipfile.ZipFile(msd_path), zipfile.ZipFile(ccc_path)
    msd_names = set(msd.namelist())
    picks = sorted(n for n in ccc.namelist() if wanted(n) and n in msd_names and ccc.read(n) != msd.read(n))
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('pack.mcmeta', json.dumps(MCMETA, ensure_ascii=False, indent=2) + '\n')
        for n in picks:
            z.writestr(n, msd.read(n))
    for n in picks:
        print(hashlib.sha256(msd.read(n)).hexdigest()[:16], n)
    print(len(picks), 'files ->', out)


if __name__ == '__main__':
    main(*sys.argv[1:4])
