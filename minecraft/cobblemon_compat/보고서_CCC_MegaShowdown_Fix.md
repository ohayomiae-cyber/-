# CCC × Mega Showdown 호환 팩 보고서

> **2차 확장판 (CCC_MegaShowdown_Fix.zip)** — 아르세우스·우라오스에 더해 나머지 충돌 종까지 고친 판입니다.
> 아래 "## 0." 절이 최신 내용이고, "## 1." 이후는 1차(아르세우스·우라오스) 판의 상세 기록입니다.
> 1차 판의 12개 파일은 2차 판에 그대로(같은 바이트로) 들어 있습니다.

## 0. 2차 확장판

### 0-1. 종별 원인과 처리

| 종 | 원인 (실제 파일로 확인) | 처리 |
|---|---|---|
| 아르세우스 / 우라오스 | 1차 보고서와 같음 | 복원 (MSD 원본) |
| 버드렉스 (백마/흑마 탄 모습) | CCC 리졸버가 aspect `ice`/`shadow` 를 쓰지만 MSD는 `ice-rider`/`shadow-rider` | 리졸버·모델·포저·애니·텍스처 17개 복원 |
| 드닐레이브 (메가) | CCC 전용 `1_baxcalibur_base.json` (order 1, aspect 없음)이 MSD `1_baxcalibur_mega` 와 동순위라 경로순으로 메가를 덮음 | 기본 모델 3개 복원 + 그 리졸버 무력화 |
| 오거폰 (테라스탈) | CCC `0_ogerpon_base.json` 이 MSD 것을 가려 `embody-aspect`(테라) 변형이 사라짐, CCC 전용 가면 리졸버 3개가 MSD 가면/테라 변형을 덮음 | 기본 파일 7개 복원 + 가면 리졸버 3개 무력화 |
| 테오키스 (녹색 코어) | CCC 리졸버 4개에 `green-color` 변형이 없음 | 24개 복원 |
| 메로엣타 (스텝폼) | CCC 애니메이션이 MSD 스텝폼 애니메이션 이름을 지움 → 스텝폼 애니메이션 전부 없음 | 12개 복원 |
| 페조피티 | MSD는 `1016_ferandipiti` 폴더, CCC는 `1016_fezandipiti` 폴더에 **같은 ID**(fezandipiti) 모델·포저를 넣음. Cobblemon은 경로 알파벳순으로 나중 것을 쓰므로 CCC 모델 + MSD 텍스처가 섞임 | CCC 경로 4개에 MSD 내용을 넣어 동일화 + 텍스처 2개 복원 |
| 히스이 가디 | CCC 전용 리졸버가 존재하지 않는 포저 `cobblemon:growlithe_hisuian` 을 가리킴 (어디에도 없음) | 리졸버 무력화 → 히스이 aspect여도 일반 가디 모습 |
| 히스이 윈디 | CCC 애니메이션 파일이 `animation.arcanine.ground_idle/battle_idle(2)` 이름을 써서 **일반 윈디** 애니메이션을 덮고, 히스이 포저는 없는 `arcanine_hisuian.ground_idle/battle_idle`, `riolu.sleep` 을 참조 | 이름 4개를 `arcanine_hisuian.*` 로, `riolu.sleep` → `arcanine_hisuian.sleep` 으로 치환 (히스이 윈디 유지) |
| 달마무스 (일반) | CCC `darmanitan_galar.animation.json` 에 남은 `animation.darmanitan.*` 14개가 일반 달마무스 애니메이션을 덮음. 가라르 포저는 `darmanitan_galar.*` 만 사용 | 그 14개 이름을 `darmanitan_galar_unused.*` 로 치환 |
| 제르네아스 | Cobblemon 1.8.4 저장소에 제르네아스 포저가 없음(MSD 단독이면 포저 없음). CCC가 유일한 포저 제공자이고, CCC 리졸버가 경로순으로 MSD 뒤에 와서 중립/액티브 모두 CCC 모습이 일관되게 적용됨 → 충돌 아님 | CCC 포저 `float` 포즈의 따옴표 오타 `'ground_idle'')` 1곳만 수정 |

"무력화" 리졸버 내용 (같은 경로에 둬서 CCC 리졸버를 대체):

```json
{
  "species": "cobblemon:<종>",
  "order": 0,
  "variations": []
}
```

Cobblemon 1.8.4 `ModelVariationSet` 의 `variations` 기본값이 빈 리스트이고, 리졸버들은 `sortedBy { order }.flatMap { variations }` 로 합쳐지므로 빈 리스트는 아무것도 바꾸지 않습니다.

### 0-2. 파일 목록 (처리 종류, SHA-256 앞 16자리, 경로)

```
patch      491f119f1f44fe14 assets/cobblemon/bedrock/pokemon/animations/0059_arcanine/arcanine_hisuian.animation.json
restore    efff44a41d78ac25 assets/cobblemon/bedrock/pokemon/animations/0386_deoxys/deoxys.animation.json
restore    dd18c76d82dda70e assets/cobblemon/bedrock/pokemon/animations/0386_deoxys/deoxys_attack.animation.json
restore    ac631c4d80c83e0a assets/cobblemon/bedrock/pokemon/animations/0386_deoxys/deoxys_defense.animation.json
restore    2e510c7a663f286a assets/cobblemon/bedrock/pokemon/animations/0386_deoxys/deoxys_speed.animation.json
restore    6e8ac2f3d7d96f4f assets/cobblemon/bedrock/pokemon/animations/0493_arceus/arceus.animation.json
patch      a28fa02019b9a5a6 assets/cobblemon/bedrock/pokemon/animations/0555_darmanitan/darmanitan_galar.animation.json
restore    22bb38b70196a33d assets/cobblemon/bedrock/pokemon/animations/0648_meloetta/meloetta.animation.json
restore    1dcde8365c2dace8 assets/cobblemon/bedrock/pokemon/animations/0648_meloetta/meloetta_pirouette.animation.json
restore    dab934f09ba6e566 assets/cobblemon/bedrock/pokemon/animations/0898_calyrex/calyrex.animation.json
restore    e710d490577e7cac assets/cobblemon/bedrock/pokemon/animations/0898_calyrex/calyrex_ice_rider.animation.json
restore    25cddbfc49f584d6 assets/cobblemon/bedrock/pokemon/animations/0898_calyrex/calyrex_shadow_rider.animation.json
restore    d5829b8816d093bb assets/cobblemon/bedrock/pokemon/animations/0998_baxcalibur/baxcalibur.animation.json
align      6c51c305a6100919 assets/cobblemon/bedrock/pokemon/animations/1016_fezandipiti/fezandipiti.animation.json
restore    b7937b3b51a8b5eb assets/cobblemon/bedrock/pokemon/animations/1017_ogerpon/ogerpon_teal.animation.json
restore    77bf69ee3288e1f5 assets/cobblemon/bedrock/pokemon/models/0386_deoxys/deoxys.geo.json
restore    344b7e05888f806a assets/cobblemon/bedrock/pokemon/models/0386_deoxys/deoxys_attack.geo.json
restore    75f9641ccd2a642d assets/cobblemon/bedrock/pokemon/models/0386_deoxys/deoxys_defense.geo.json
restore    bd2428e3ce5db47f assets/cobblemon/bedrock/pokemon/models/0386_deoxys/deoxys_speed.geo.json
restore    b4de9457e324d7b3 assets/cobblemon/bedrock/pokemon/models/0493_arceus/arceus.geo.json
restore    72bc8ba00f7cd683 assets/cobblemon/bedrock/pokemon/models/0648_meloetta/meloetta.geo.json
restore    cbdbe0494120caaf assets/cobblemon/bedrock/pokemon/models/0648_meloetta/meloetta_pirouette.geo.json
restore    ef09edc94bd9a312 assets/cobblemon/bedrock/pokemon/models/0892_urshifu/urshifu.geo.json
restore    57f6a47bd34abf28 assets/cobblemon/bedrock/pokemon/models/0898_calyrex/calyrex.geo.json
restore    2ced9c5adb3a556a assets/cobblemon/bedrock/pokemon/models/0898_calyrex/calyrex_ice_rider.geo.json
restore    385a51c0a49a492a assets/cobblemon/bedrock/pokemon/models/0898_calyrex/calyrex_shadow_rider.geo.json
restore    55c9527532aa03ca assets/cobblemon/bedrock/pokemon/models/0998_baxcalibur/baxcalibur.geo.json
align      15bce1b28717ae06 assets/cobblemon/bedrock/pokemon/models/1016_fezandipiti/fezandipiti.geo.json
restore    c5ea4303a9df885e assets/cobblemon/bedrock/pokemon/models/1017_ogerpon/ogerpon_teal.geo.json
patch      b7e1b7615cd66eee assets/cobblemon/bedrock/pokemon/posers/0059_arcanine/arcanine_hisuian.json
restore    7c58b99f8f93162e assets/cobblemon/bedrock/pokemon/posers/0386_deoxys/deoxys.json
restore    6d547f0294fc34f7 assets/cobblemon/bedrock/pokemon/posers/0386_deoxys/deoxys_attack.json
restore    5c14ee446bb14b84 assets/cobblemon/bedrock/pokemon/posers/0386_deoxys/deoxys_defense.json
restore    ff741c7f4eb0bf2f assets/cobblemon/bedrock/pokemon/posers/0386_deoxys/deoxys_speed.json
restore    c068da2258fa086a assets/cobblemon/bedrock/pokemon/posers/0493_arceus/arceus.json
restore    4aafeca1e624335d assets/cobblemon/bedrock/pokemon/posers/0648_meloetta/meloetta.json
restore    6871842ef3cd4550 assets/cobblemon/bedrock/pokemon/posers/0648_meloetta/meloetta_pirouette.json
patch      ed454f63ad331644 assets/cobblemon/bedrock/pokemon/posers/0716_xerneas/xerneas.json
restore    b1d8cf750e7e88cd assets/cobblemon/bedrock/pokemon/posers/0892_urshifu/urshifu.json
restore    127936aee38c6712 assets/cobblemon/bedrock/pokemon/posers/0898_calyrex/calyrex.json
restore    34e8b28ac336f6ea assets/cobblemon/bedrock/pokemon/posers/0898_calyrex/calyrex_ice_rider.json
restore    8208466c0ac457c2 assets/cobblemon/bedrock/pokemon/posers/0898_calyrex/calyrex_shadow_rider.json
restore    0f835aaa0464f349 assets/cobblemon/bedrock/pokemon/posers/0998_baxcalibur/baxcalibur.json
align      82b6e52f9ab280a7 assets/cobblemon/bedrock/pokemon/posers/1016_fezandipiti/fezandipiti.json
restore    d8374f57f9061e85 assets/cobblemon/bedrock/pokemon/posers/1017_ogerpon/ogerpon_teal.json
neutralize b0ee6701794ab22b assets/cobblemon/bedrock/pokemon/resolvers/0058_growlithe/1_growlithe_hisui.json
restore    e788481c96820dd4 assets/cobblemon/bedrock/pokemon/resolvers/0386_deoxys/0_deoxys_base.json
restore    8b53f5ab12bd923c assets/cobblemon/bedrock/pokemon/resolvers/0386_deoxys/1_deoxys_attack.json
restore    ecd06f27bb80724f assets/cobblemon/bedrock/pokemon/resolvers/0386_deoxys/2_deoxys_speed.json
restore    0cecf7df4a370880 assets/cobblemon/bedrock/pokemon/resolvers/0386_deoxys/3_deoxys_defense.json
restore    bf741fe75a1ffe4e assets/cobblemon/bedrock/pokemon/resolvers/0493_arceus/0_arceus_base.json
restore    79e02edfe4e69e71 assets/cobblemon/bedrock/pokemon/resolvers/0648_meloetta/0_meloetta_base.json
restore    7cef79f32fc4ecba assets/cobblemon/bedrock/pokemon/resolvers/0648_meloetta/1_meloetta_pirouette.json
restore    a1ce02e7c83ab635 assets/cobblemon/bedrock/pokemon/resolvers/0892_urshifu/0_urshifu_base.json
restore    e122a7206f8077dc assets/cobblemon/bedrock/pokemon/resolvers/0898_calyrex/0_calyrex_base.json
restore    6009068facead3ee assets/cobblemon/bedrock/pokemon/resolvers/0898_calyrex/1_calyrex_ice.json
restore    1f1c732740c618e6 assets/cobblemon/bedrock/pokemon/resolvers/0898_calyrex/2_calyrex_shadow.json
neutralize 53afcd1e8152ea5e assets/cobblemon/bedrock/pokemon/resolvers/0998_baxcalibur/1_baxcalibur_base.json
align      063d7a791765e42a assets/cobblemon/bedrock/pokemon/resolvers/1016_fezandipiti/0_fezandipiti_base.json
restore    ea83fb8033c1c2f3 assets/cobblemon/bedrock/pokemon/resolvers/1017_ogerpon/0_ogerpon_base.json
neutralize be7487675747be4f assets/cobblemon/bedrock/pokemon/resolvers/1017_ogerpon/1_ogerpon_hearthflame.json
neutralize be7487675747be4f assets/cobblemon/bedrock/pokemon/resolvers/1017_ogerpon/2_ogerpon_wellspring.json
neutralize be7487675747be4f assets/cobblemon/bedrock/pokemon/resolvers/1017_ogerpon/3_ogerpon_cornerstone.json
restore    9d0d34c9855bd562 assets/cobblemon/textures/pokemon/0386_deoxys/deoxys.png
restore    8548313c5ac0c63d assets/cobblemon/textures/pokemon/0386_deoxys/deoxys_attack.png
restore    3e72aafc2014e840 assets/cobblemon/textures/pokemon/0386_deoxys/deoxys_attack_shiny.png
restore    deedff274f7f253b assets/cobblemon/textures/pokemon/0386_deoxys/deoxys_defense.png
restore    bd3c69b427df38ef assets/cobblemon/textures/pokemon/0386_deoxys/deoxys_defense_shiny.png
restore    e9258d1c2c952e19 assets/cobblemon/textures/pokemon/0386_deoxys/deoxys_shiny.png
restore    2e65c84ba5d1d85e assets/cobblemon/textures/pokemon/0386_deoxys/deoxys_speed.png
restore    ce2ca25fefdb7edf assets/cobblemon/textures/pokemon/0386_deoxys/deoxys_speed_shiny.png
restore    90dce4e9f19416f6 assets/cobblemon/textures/pokemon/0493_arceus/arceus.png
restore    2dec6ae7b4b0f183 assets/cobblemon/textures/pokemon/0493_arceus/arceus_emmisive.png
restore    95222a1fde234fe9 assets/cobblemon/textures/pokemon/0493_arceus/arceus_shiny.png
restore    d86d0a4d1bd6faa7 assets/cobblemon/textures/pokemon/0648_meloetta/meloetta.png
restore    bdf29e718df561f9 assets/cobblemon/textures/pokemon/0648_meloetta/meloetta_pirouette.png
restore    8c9364b4aba5666c assets/cobblemon/textures/pokemon/0648_meloetta/meloetta_pirouette_shiny.png
restore    08d81413fb309f6a assets/cobblemon/textures/pokemon/0648_meloetta/meloetta_shiny.png
restore    2bc3b5a9b16d3551 assets/cobblemon/textures/pokemon/0892_urshifu/urshifu.png
restore    4995143ffa2e39e3 assets/cobblemon/textures/pokemon/0892_urshifu/urshifu_shiny.png
restore    00099efa4da99f3c assets/cobblemon/textures/pokemon/0898_calyrex/calyrex.png
restore    9d77d8a0b6dbc7fa assets/cobblemon/textures/pokemon/0898_calyrex/calyrex_ice_rider.png
restore    5256463c3fed756b assets/cobblemon/textures/pokemon/0898_calyrex/calyrex_ice_rider_shiny.png
restore    04fd4291e1a301dc assets/cobblemon/textures/pokemon/0898_calyrex/calyrex_shadow_rider.png
restore    19f229b69cd1adb7 assets/cobblemon/textures/pokemon/0898_calyrex/calyrex_shadow_rider_shiny.png
restore    6fce55a3ae21104e assets/cobblemon/textures/pokemon/1016_fezandipiti/fezandipiti.png
restore    17edc02c6b6c8e57 assets/cobblemon/textures/pokemon/1016_fezandipiti/fezandipiti_shiny.png
restore    220a02702220e9fd assets/cobblemon/textures/pokemon/1017_ogerpon/ogerpon.png
restore    9935460b905c8d21 assets/cobblemon/textures/pokemon/1017_ogerpon/ogerpon_emissive.png
restore    2c81dbdfbddbbe5d assets/cobblemon/textures/pokemon/1017_ogerpon/ogerpon_shiny.png
```

pack.mcmeta 포함 총 91 개. `restore`/`align` 은 Mega Showdown jar 원본 바이트, `neutralize` 는 위 JSON, `patch` 는 CCC 원본에서 표시한 문자열만 바꾼 것입니다.

### 0-3. 검증 (Cobblemon 적재 순서 시뮬레이션)

Cobblemon 1.8.4 원본 → Mega Showdown → CCC → 이 팩 순으로 겹친 뒤, Cobblemon 코드대로(경로 알파벳순 적재, order 안정 정렬, 부분집합 aspect 덮어쓰기) 모든 aspect 조합의 최종 포저·모델·텍스처 **파일 내용**을 비교했습니다.

| 종 | 조합 수 | CCC 때문에 달라진 조합 | 이 팩 적용 후 MSD 단독과 다른 조합 |
|---|---|---|---|
| arceus | 988 | 988 | 0 |
| urshifu | 15 | 13 | 0 |
| calyrex | 26 | 26 | 0 |
| baxcalibur | 8 | 4 | 0 |
| ogerpon | 26 | 15 | 0 |
| deoxys | 42 | 42 | 0 |
| meloetta | 4 | 4 | 0 |
| fezandipiti | 2 | 2 | 0 |

- 애니메이션 이름 충돌(같은 이름, 다른 내용): CCC 적용 시 13개 → 이 팩 적용 후 0개.
- 리졸버가 가리키는 모델 누락(Cobblemon 에셋 로딩이 예외로 멈추는 경우): 0개.
- 남은 것: 32종의 포저가 없는 애니메이션 일부(주로 배틀 동작 physical/special/status/recoil)를 참조. 해당 동작만 재생 안 되고 모델·텍스처는 정상. CCC 자체 내용이라 이 팩에서는 건드리지 않음.
  `darumaka_galarian`, `origindialga` 포저는 애니메이션이 전혀 없지만 어떤 리졸버도 이 포저를 쓰지 않음.
- 게임 안에서 직접 실행한 테스트는 아님 (이 환경에서 마인크래프트 실행 불가).

### 0-4. 다시 만들기

```
python3 build_fix.py mega_showdown-neoforge-1.4-1.8.4-1.21.1-release.jar CCC_1.8.4.zip CCC_MegaShowdown_Fix.zip
```

CCC 버전이 바뀌어 패치할 문자열 개수가 달라지면 스크립트가 멈추고 알려줍니다.

## (1차 판) 아르세우스·우라오스

검사한 파일: `CCC_1.8.4.zip`(2,679개 항목), `mega_showdown-neoforge-1.4-1.8.4-1.21.1-release.jar`(6,301개 항목), Cobblemon 1.8.4 공식 소스(GitLab, 태그 1.8.4).

## 1. 파일 트리
```
CCC_MegaShowdown_Arceus_Urshifu_Fix.zip
├── pack.mcmeta
└── assets/
    └── cobblemon/
        ├── bedrock/
        │   └── pokemon/
        │       ├── animations/
        │       │   └── 0493_arceus/
        │       │       └── arceus.animation.json
        │       ├── models/
        │       │   ├── 0493_arceus/
        │       │   │   └── arceus.geo.json
        │       │   └── 0892_urshifu/
        │       │       └── urshifu.geo.json
        │       ├── posers/
        │       │   ├── 0493_arceus/
        │       │   │   └── arceus.json
        │       │   └── 0892_urshifu/
        │       │       └── urshifu.json
        │       └── resolvers/
        │           ├── 0493_arceus/
        │           │   └── 0_arceus_base.json
        │           └── 0892_urshifu/
        │               └── 0_urshifu_base.json
        └── textures/
            └── pokemon/
                ├── 0493_arceus/
                │   ├── arceus.png
                │   ├── arceus_emmisive.png
                │   └── arceus_shiny.png
                └── 0892_urshifu/
                    ├── urshifu.png
                    └── urshifu_shiny.png
```

모든 파일은 Mega Showdown jar 안의 같은 경로 파일을 **바이트 그대로** 복사한 것입니다(pack.mcmeta 제외).

## 2. JSON 파일 전체 내용

### `pack.mcmeta`
```json
{
  "pack": {
    "pack_format": 34,
    "description": "CCC × Mega Showdown compatibility fix for Arceus and Urshifu"
  }
}
```

### `assets/cobblemon/bedrock/pokemon/resolvers/0493_arceus/0_arceus_base.json`
```json
{
  "species": "cobblemon:arceus",
  "order": 0,
  "variations": [
    {
      "aspects": [],
      "poser": "cobblemon:arceus",
      "model": "cobblemon:arceus.geo",
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_emmisive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_emmisive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fire-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fire.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fire_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "water-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_water.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_water_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "grass-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_grass.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_grass_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "electric-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_electric.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_electric_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ice-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ice.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ice_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fighting-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fighting.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fighting_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "poison-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_poison.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_poison_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ground-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ground.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ground_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "flying-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_flying.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_flying_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "psychic-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_psychic.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_psychic_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "bug-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_bug.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_bug_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "rock-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_rock.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_rock_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ghost-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ghost.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ghost_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "dragon-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dragon.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dragon_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "dark-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dark.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dark_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "steel-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_steel.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_steel_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fairy-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fairy.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fairy_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fire-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fire_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fire_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "water-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_water_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_water_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "grass-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_grass_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_grass_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "electric-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_electric_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_electric_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ice-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ice_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ice_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fighting-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fighting_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fighting_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "poison-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_poison_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_poison_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ground-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ground_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ground_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "flying-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_flying_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_flying_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "psychic-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_psychic_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_psychic_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "bug-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_bug_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_bug_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "rock-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_rock_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_rock_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ghost-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ghost_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ghost_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "dragon-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dragon_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dragon_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "dark-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dark_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dark_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "steel-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_steel_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_steel_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fairy-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fairy_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fairy_emissive.png",
          "emissive": true
        }
      ]
    }
  ]
}
```

### `assets/cobblemon/bedrock/pokemon/resolvers/0892_urshifu/0_urshifu_base.json`
```json
{
  "species": "cobblemon:urshifu",
  "order": 0,
  "variations": [
    {
      "aspects": [],
      "poser": "cobblemon:urshifu",
      "model": "cobblemon:urshifu.geo",
      "texture": "cobblemon:textures/pokemon/0892_urshifu/urshifu.png"
    },
    {
      "aspects": [
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0892_urshifu/urshifu_shiny.png"
    }
  ]
}
```

### `assets/cobblemon/bedrock/pokemon/posers/0493_arceus/arceus.json`
```json
{
  "head": "head",
  "portraitScale": 1.4,
  "portraitTranslation": [
    -1.4,
    5.6,
    0
  ],
  "profileScale": 0.29,
  "profileTranslation": [
    0.1,
    1.39,
    0
  ],
  "firstPersonCameraOffset": {
    "seat_1": [
      0,
      0.45,
      0
    ]
  },
  "thirdPersonCameraOffset": {
    "seat_1": [
      0,
      1.5,
      1
    ],
    "seat_1_reverse": [
      0,
      1,
      0
    ]
  },
  "thirdPersonCameraOffsetNoViewBobbing": {
    "seat_1": [
      0,
      1,
      1
    ],
    "seat_1_reverse": [
      0,
      1,
      0
    ]
  },
  "animations": {
    "cry": "q.bedrock_stateful('arceus', 'cry')",
    "recoil": "q.bedrock_stateful('arceus', 'recoil')"
  },
  "poses": {
    "battle-standing": {
      "poseTypes": [
        "STAND"
      ],
      "isBattle": true,
      "animations": [
        "q.look('head')",
        "q.bedrock('arceus', 'battle_idle')"
      ],
      "quirks": [
        "q.bedrock_quirk('arceus', 'blink')",
        "q.bedrock_primary_quirk('arceus', q.array('quirk_battle_idle'), 20, 40, 1, q.curve('symmetrical'))"
      ]
    },
    "standing": {
      "poseTypes": [
        "STAND",
        "NONE",
        "PORTRAIT",
        "PROFILE",
        "FLOAT"
      ],
      "isBattle": false,
      "animations": [
        "q.look('head')",
        "q.bedrock('arceus', 'ground_idle')"
      ],
      "quirks": [
        "q.bedrock_quirk('arceus', 'blink')"
      ]
    },
    "walking": {
      "poseTypes": [
        "WALK",
        "FLOAT"
      ],
      "animations": [
        "q.look('head')",
        "q.bedrock('arceus', 'ground_walk')"
      ],
      "quirks": [
        "q.bedrock_quirk('arceus', 'blink')"
      ]
    },
    "hover": {
      "poseTypes": [
        "HOVER"
      ],
      "animations": [
        "q.look('head')",
        "q.bedrock('arceus', 'air_idle')"
      ],
      "quirks": [
        "q.bedrock_quirk('arceus', 'blink')"
      ]
    },
    "fly": {
      "poseTypes": [
        "FLY"
      ],
      "animations": [
        "q.look('head')",
        "q.bedrock('arceus', 'air_fly')"
      ],
      "quirks": [
        "q.bedrock_quirk('arceus', 'blink')"
      ]
    }
  }
}
```

### `assets/cobblemon/bedrock/pokemon/posers/0892_urshifu/urshifu.json`
```json
{
  "portraitScale": 1,
  "portraitTranslation": [
    0.1,
    2.2,
    0
  ],
  "profileScale": 0.5,
  "profileTranslation": [
    0,
    1.2,
    0
  ],
  "poses": {
    "battle-standing": {
      "poseTypes": [
        "STAND",
        "PORTRAIT",
        "PROFILE"
      ],
      "isBattle": true,
      "animations": [
        "q.look('neck')",
        "q.bedrock('urshifu', 'single_battle_idle')"
      ]
    },
    "standing": {
      "poseTypes": [
        "STAND",
        "NONE"
      ],
      "isBattle": false,
      "animations": [
        "q.look('neck')",
        "q.bedrock('urshifu', 'ground_idle')"
      ]
    },
    "walking": {
      "poseTypes": [
        "WALK"
      ],
      "animations": [
        "q.look('neck')",
        "q.bedrock('urshifu', 'ground_walk')"
      ]
    }
  }
}
```

### 대용량 모델·애니메이션 JSON (Mega Showdown 원본과 바이트 동일)

아래 세 파일은 각각 64~127KB의 Bedrock 모델/애니메이션 데이터(정점·키프레임 숫자)라 본문 대신 SHA-256으로 원본과 같음을 표시합니다. 내용은 ZIP 안에 그대로 있습니다.

| 파일 | 크기 | SHA-256 (Mega Showdown jar 원본과 동일) |
|---|---|---|
| `assets/cobblemon/bedrock/pokemon/models/0493_arceus/arceus.geo.json` | 65,259 B | `b4de9457e324d7b38f2de15435ec631bf216519570c35f732f25bd4a1f02d20d` |
| `assets/cobblemon/bedrock/pokemon/models/0892_urshifu/urshifu.geo.json` | 64,388 B | `ef09edc94bd9a3124febe328094529e781db16db7eaadef3aa103d916e287ba0` |
| `assets/cobblemon/bedrock/pokemon/animations/0493_arceus/arceus.animation.json` | 127,002 B | `6e8ac2f3d7d96f4f7a5ad11b66c571f4b076c0db9a8f6ecdcfb0667d26aaf12b` |

