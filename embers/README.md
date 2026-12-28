# Embers

타락한 신과 괴물이 숨어든 현대 도시를 배경으로 한 도트 액션 플랫포머입니다. 주인공은 철제 용접면을 쓴 흰 머리의 지하철 야간 전기 정비공, 헤파이스토스의 후예입니다.
빌드 과정이나 외부 라이브러리 없이 브라우저에서 바로 돕니다.

지금 들어 있는 것: **제1스테이지 〈이번 역은 종점입니다〉** (폐쇄 승강장 → 환승 통로 → 유치선의 폐객차 → 옛 중앙 개찰구, 보스 야누스)

## 실행

웹 서버로 열어야 합니다. (`index.html` 을 더블클릭하면 브라우저가 막습니다)

```
cd embers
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

효과음, 환경음, 화면 흔들림, 전체 화면, 조작 방법은 타이틀이나 멈춤 화면의 **설정** 한 곳에 모여 있습니다.

쇠뱀은 고리와 벽에 걸면 매달리고, 적에게 걸면 끌려가 강타합니다. 회로 단자 두 곳을 이으면 전류가 흐르고, 늘어진 손잡이는 뽑을 수 있습니다.

## 구조

| 경로 | 내용 |
|---|---|
| `src/game/tuning.js` | 속도, 점프, 쇠뱀, 공격, 몹과 보스 능력치. **손맛은 여기서 조절** |
| `src/data/stage1/` | 방 네 개. 지도, 소품, 몹, 안내문, **대사와 연출 대본** |
| `src/data/plan.js` | 글자 지도를 짜는 도우미와 글자 뜻 |
| `src/game/player.js`, `snake.js` | 주인공과 쇠뱀 |
| `src/game/foes.js` | 환승객의 그림자, 개찰원, 막차 손잡이. 새 몹은 `Foe` 를 상속하고 `FOES` 에 글자를 등록. 싸우는 도중에 내보낼 때는 `arrive(stage)` 를 부르면 나올 자리가 먼저 표시된다(시간은 `tuning.js` 의 `SIGN`) |
| `src/game/janus.js` | 보스 야누스 |
| `src/game/actor.js` | 연출에 나오는 인물 |
| `src/game/stage.js` | 카메라, 판정, 전투 구간, 비상등(부활 지점), 대본 진행 |
| `src/game/backdrop.js`, `tiles.js` | 배경과 타일 그리기 |
| `src/game/menu.js`, `hud.js` | 메뉴와 설정, 체력과 보스 막대 |
| `src/core/` | 화면 크기(`view.js`), 그리기 도구(`pen.js`), 그림 읽기(`assets.js`), 입력, 타일 충돌, 효과음 |
| `assets/` | 게임이 읽는 PNG 와 `atlas.json` |
| `tools/art/` | 위 PNG 를 만드는 파이썬 코드 |

### 대본 쓰는 법

연출은 `function*` 로 씁니다. `yield 1.5` 는 1.5초 기다리기, `yield () => 조건` 은 참이 될 때까지 기다리기입니다.

```js
const m = s.addActor('mate', 26.9, 17, { face: -1 });   // 동료를 세우고 (칸 단위)
yield m.walk(24 * 16, 62);                              // 걸어올 때까지 기다린 다음 (px)
yield* s.say(m, '아직도 야간이냐? 난 먼저 들어간다.');    // 말풍선
```

## 화면과 도트

- 화면은 약 640x360 도트이고, 모니터의 실제 픽셀에 **정수배로만** 확대합니다. 그래서 도트가 번지거나 크기가 들쭉날쭉해지지 않습니다.
- 물리와 대본은 "세계 단위"(한 타일 16)를 쓰고, 그림만 1.5배 촘촘합니다(한 타일 24도트). 비율은 `src/core/view.js` 와 `tools/art/pix.py` 의 `U` 입니다.
- 캐릭터 그림은 장면마다 크기가 달라도 됩니다. 발 위치만 맞으면 큰 보스도, 길게 뻗는 무기도 잘리지 않습니다.
- 그림을 게임 안에서 줄이거나 돌리지 않습니다. PNG 의 1픽셀이 화면의 1도트입니다.

## 직접 그린 도트 넣기

`tools/art/src/<이름>/<동작>_<번호>.png` 로 두고 `build.py <이름>` 을 돌리면, 코드로 만든 그림 대신 그 그림이 **픽셀 그대로** 들어갑니다. 번호는 0부터이고, 한 동작만 바꿔도 됩니다.

```
tools/art/src/hero/run_0.png … run_7.png      # 투명 배경, 오른쪽을 보는 자세, 확대하지 않은 1배 크기
tools/art/src/janus/snip_0.png …
```

- 이름: `hero`(주인공) `mate`(동료) `shade`(그림자) `soul`(승객) `gateman`(개찰원) `janus`(보스) `janus2`(보스 2페이즈)
- 발 위치는 그림 맨 아래 가운데로 봅니다. 다르면 같은 폴더의 `meta.json` 에 적습니다. 형식은 `build.py` 맨 위에 있습니다.
- 확대해서 저장한 그림이나 배경이 붙은 그림은 `tools/art/dots.py` 로 원래 도트 크기로 되돌릴 수 있습니다.

## 그림 다시 만들기

주인공은 `tools/art/people.py`, 동료와 승객은 `folk.py`, 몹은 `mobs.py`, 보스는 `janus.py`, 배경과 소품은 `metro.py` 에 있습니다. 원본 도트는 `tools/art/src/` 에 있습니다.

```
pip install pillow numpy
npm pack galmuri && tar xzf galmuri-*.tgz                  # 간판 글자용 폰트
GALMURI=$PWD/package/dist python3 tools/art/build.py       # 전부. 일부만: build.py hero janus props
```

## 라이선스

글꼴은 [갈무리](https://github.com/quiple/galmuri)(SIL OFL 1.1, `assets/fonts/OFL-Galmuri.txt`)입니다.
