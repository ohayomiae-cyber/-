# 타입별 포켓몬 체육관 (Minecraft Java 1.21.1)

원본 체육관과 같은 건물(47 × 30 × 47)을 타입마다 색과 재질을 바꿔 만들었습니다.
물·땅·비행·노말을 뺀 14개 타입입니다. 몬스터볼 엠블럼과 동상은 모든 체육관에서 빨강·흰색 그대로입니다.

| 파일 | 타입 | 지붕/포인트 색 | 배틀 필드 | 무대 장식 |
|---|---|---|---|---|
| `gym_fire.nbt` | 불꽃 | 주황 | 네더랙·붉은 테라코타 | 마그마 + 모닥불 |
| `gym_grass.nbt` | 풀 | 초록 | 잔디·이끼 | 꽃 핀 진달래 |
| `gym_electric.nbt` | 전기 | 노랑 | 노란 테라코타·구리 | 구리 + 피뢰침 |
| `gym_ice.nbt` | 얼음 | 하늘 | 얼음·눈 (미끄러움) | 푸른 얼음, 영혼 랜턴 |
| `gym_fighting.nbt` | 격투 | 갈색 | 나무 마루 (도장) | 과녁 |
| `gym_poison.nbt` | 독 | 보라 | 균사체·보라/연두 테라코타 | 붉은 버섯 |
| `gym_psychic.nbt` | 에스퍼 | 자홍 | 분홍 테라코타·퍼퍼 | 자수정 |
| `gym_bug.nbt` | 벌레 | 연두 | 이끼·잔디 | 벌집 |
| `gym_rock.nbt` | 바위 | 갈색 테라코타 (사암 외벽) | 돌·조약돌·응회암 | 점적석 |
| `gym_ghost.nbt` | 고스트 | 보라 (회색 외벽) | 영혼 흙·응회암 | 우는 흑요석 + 영혼 랜턴 |
| `gym_dragon.nbt` | 드래곤 | 파랑 | 엔드 돌·퍼퍼 | 드래곤 머리 |
| `gym_dark.nbt` | 악 | 검정 (회색 외벽) | 흑암 | 위더 스켈레톤 해골 |
| `gym_steel.nbt` | 강철 | 연회색 | 철 블록·매끄러운 돌 | 모루 |
| `gym_fairy.nbt` | 페어리 | 분홍 | 분홍/흰 테라코타 | 분홍 튤립 |

관중석 의자, 소파, 카펫, 창유리, 현수막 색도 타입에 맞췄고, 표지판에는 타입 이름이 들어갑니다(예: "불꽃 타입 / 포켓몬 체육관").

![외관](preview/all_exterior.png)
![내부](preview/all_interior.png)

## 불러오는 법

**구조물 블록**
1. 원하는 `gym_<타입>.nbt` 파일을 `saves/<월드>/generated/minecraft/structures/` 에 넣습니다.
2. 구조물 블록을 불러오기(LOAD) 모드로 두고, 이름에 `.nbt`를 뺀 파일 이름(예: `gym_fire`)을 입력합니다.
3. **엔티티 포함(Include entities)을 켜기**로 바꿉니다. 꺼져 있으면 배지 액자가 빠집니다.
4. 불러오기 버튼을 두 번 누릅니다.

**데이터팩 (14개 전부 포함)**
`type_gyms_datapack.zip` 을 `saves/<월드>/datapacks/` 에 넣고 `/reload` 한 뒤,
`/place template gym:fire ~ ~ ~` 처럼 `gym:<타입>` 으로 설치합니다.
(fire, grass, electric, ice, fighting, poison, psychic, bug, rock, ghost, dragon, dark, steel, fairy)

다시 생성하려면 상위 폴더에서 `python3 gen_gym.py` 를 실행하세요. 색 설정은 `gen_gym.py` 의 `THEMES` 에 있습니다.
