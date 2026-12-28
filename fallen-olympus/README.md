# 폐신 (廢神) — 타락한 올림포스

타락한 올림포스 신들이 지배하는 현대 도시를 배경으로 한 도트 액션 플랫포머의 기반입니다.
빌드 과정이나 외부 라이브러리 없이 브라우저에서 바로 돕니다.

## 실행

웹 서버로 열어야 합니다. (`index.html` 을 더블클릭하면 브라우저가 막습니다)

```
cd fallen-olympus
python3 -m http.server 8000     # http://localhost:8000
```

## 조작

| 동작 | 키보드 + 마우스 | 키보드만 | 패드 |
|---|---|---|---|
| 이동 | A D | ← → | 왼쪽 스틱 |
| 점프 (2단, 벽 점프) | Space | C | A |
| 베기 (3연격) | 좌클릭 | X | X |
| 돌진 (무적) | Shift | Z | B |
| 사슬 (누르고 있는 동안 매달림) | 우클릭 | V | RT |
| 사슬 줄이기 / 늘이기 | W S | ↑ ↓ | 스틱 위아래 |
| 발판 내려가기 | S + Space | ↓ + C | 스틱 아래 + A |
| 멈춤 | Esc | Esc | Start |

휴대폰에서는 화면 조작판이 뜹니다. `` ` `` 키를 누르면 판정 상자와 좌표가 보입니다.

매달린 채 돌진하면 진자가 가속됩니다. 적에게 사슬을 걸면 끌려가 강타합니다. 올빼미 드론의 전격은 베어서 되돌려 보낼 수 있습니다.

## 구조

| 경로 | 내용 |
|---|---|
| `src/game/tuning.js` | 속도, 점프, 사슬, 공격, 적 능력치. **손맛은 여기서 조절** |
| `src/data/stage1.js` | 글자로 그린 지도, 소품, 간판, 안내문, 전투 구역 |
| `src/game/player.js`, `chain.js` | 주인공과 사슬 |
| `src/game/foes.js` | 적. `Foe` 를 상속해 `think()` 와 `draw()` 를 채우고 `FOES` 에 글자를 등록 |
| `src/game/backdrop.js` | 시차 배경, 비, 번개 |
| `src/game/stage.js` | 카메라, 전투 판정, 전투 구역, 부활 |
| `src/core/` | 화면 확대, 입력, 타일 충돌, 그리기, 효과음 |
| `assets/` | 게임이 읽는 PNG 와 `atlas.json` |
| `tools/art/` | 위 PNG 를 만드는 파이썬 코드 |

## 그림 바꾸기

- **직접 그리기**: `assets/*.png` 를 도트 편집기로 고치면 바로 반영됩니다. 칸 크기와 순서는 `atlas.json` 과 맞춰 주세요. `build.py` 를 다시 돌리면 손으로 고친 그림이 덮어써집니다.
- **코드로 만들기**: 캐릭터는 관절 각도로 포즈를 잡은 작은 3D 모형을 저해상도로 찍어 만듭니다. `tools/art/hero.py` 의 `anims()` 에 포즈를 추가하면 새 동작이 나옵니다.

```
pip install pillow numpy
npm pack galmuri && tar xzf galmuri-*.tgz                  # 간판 글자용 폰트
GALMURI=$PWD/package/dist python3 tools/art/build.py       # 전부. 일부만: build.py hero props
```

## 라이선스

글꼴은 [갈무리](https://github.com/quiple/galmuri)(SIL OFL 1.1, `assets/fonts/OFL-Galmuri.txt`)입니다. 로고 글자 `tools/art/logo_mask.png` 의 바탕은 Noto Serif KR(SIL OFL 1.1)입니다.
