# 폐신 (廢神)

타락한 신과 괴물이 숨어든 현대 도시를 배경으로 한 도트 액션 플랫포머입니다. 주인공은 철제 용접면을 쓴 흰 머리의 지하철 야간 전기 정비공, 헤파이스토스의 후예입니다.
빌드 과정이나 외부 라이브러리 없이 브라우저에서 바로 돕니다.

지금 들어 있는 것: **제1스테이지 〈이번 역은 종점입니다〉** (폐쇄 승강장 → 환승 통로 → 유치선의 폐객차 → 옛 중앙 개찰구, 보스 야누스)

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
| 쇠뱀 휘두르기 (3연격) | 좌클릭 | X | X |
| 돌진 (무적) | Shift | Z | B |
| 쇠뱀 걸기 (누르고 있는 동안 매달림) | 우클릭 | V | RB |
| 쇠뱀 줄이기 / 늘이기 | W S | ↑ ↓ | 스틱 위아래 |
| 조사 / 문 열기 | E | F | Y |
| 발판 내려가기 | S + Space | ↓ + C | 스틱 아래 + A |
| 멈춤 | Esc | Esc | Start |

휴대폰에서는 화면 조작판이 뜹니다. 연출은 점프나 공격을 꾹 누르면 빨리 감깁니다. `` ` `` 키를 누르면 판정 상자와 좌표가 보입니다.

쇠뱀은 고리와 벽에 걸면 매달리고, 적에게 걸면 끌려가 강타합니다. 회로 단자 두 곳을 이으면 전류가 흐르고, 늘어진 손잡이는 뽑을 수 있습니다.

## 구조

| 경로 | 내용 |
|---|---|
| `src/game/tuning.js` | 속도, 점프, 쇠뱀, 공격, 몹과 보스 능력치. **손맛은 여기서 조절** |
| `src/data/stage1/` | 방 네 개. 지도, 소품, 몹, 안내문, **대사와 연출 대본** |
| `src/data/plan.js` | 글자 지도를 짜는 도우미와 글자 뜻 |
| `src/game/player.js`, `snake.js` | 주인공과 쇠뱀 |
| `src/game/foes.js` | 환승객의 그림자, 개찰원, 막차 손잡이. 새 몹은 `Foe` 를 상속하고 `FOES` 에 글자를 등록 |
| `src/game/janus.js` | 보스 야누스 |
| `src/game/actor.js` | 연출에 나오는 인물 |
| `src/game/stage.js` | 카메라, 판정, 전투 구간, 비상등(부활 지점), 대본 진행 |
| `src/game/backdrop.js`, `tiles.js` | 배경과 타일 그리기 |
| `src/core/` | 화면 확대, 입력, 타일 충돌, 그림 읽기, 효과음 |
| `assets/` | 게임이 읽는 PNG 와 `atlas.json` |
| `tools/art/` | 위 PNG 를 만드는 파이썬 코드 |

### 대본 쓰는 법

연출은 `function*` 로 씁니다. `yield 1.5` 는 1.5초 기다리기, `yield () => 조건` 은 참이 될 때까지 기다리기입니다.

```js
const m = s.addActor('mate', 26.9, 17, { face: -1 });   // 동료를 세우고 (칸 단위)
yield m.walk(24 * 16, 62);                              // 걸어올 때까지 기다린 다음 (px)
yield* s.say(m, '아직도 야간이냐? 난 먼저 들어간다.');    // 말풍선
```

## 그림 바꾸기

- **직접 그리기**: `assets/*.png` 를 도트 편집기로 고치면 바로 반영됩니다. 칸 크기와 순서는 `atlas.json` 과 맞춰 주세요. `build.py` 를 다시 돌리면 손으로 고친 그림이 덮어써집니다.
- **코드로 만들기**: 캐릭터는 관절 각도로 포즈를 잡은 작은 3D 모형을 저해상도로 찍어 만듭니다. 주인공과 동료는 `tools/art/worker.py`, 몹과 야누스는 `tools/art/cast.py` 에 있고, 포즈를 추가하면 새 동작이 나옵니다.

```
pip install pillow numpy
npm pack galmuri && tar xzf galmuri-*.tgz                  # 간판 글자용 폰트
GALMURI=$PWD/package/dist python3 tools/art/build.py       # 전부. 일부만: build.py hero janus props
```

## 라이선스

글꼴은 [갈무리](https://github.com/quiple/galmuri)(SIL OFL 1.1, `assets/fonts/OFL-Galmuri.txt`)입니다. 로고 글자 `tools/art/logo_mask.png` 의 바탕은 Noto Serif KR(SIL OFL 1.1)입니다.
