// 손맛을 결정하는 숫자는 전부 여기 있습니다. 단위: px, 초.
export const TILE = 16;
export const STEP = 1 / 120;          // 물리 고정 간격

export const PLAYER = {
  w: 12, h: 44, hp: 100,
  run: 162, accel: 1500, decel: 1900, airAccel: 1000, airDecel: 420,
  gravity: 920, fallMul: 1.12, cutMul: 2.3, maxFall: 440,
  jump: 354, doubleJump: 318, airJumps: 1,
  coyote: .1, buffer: .13,
  dashSpeed: 430, dashTime: .16, dashCool: .42, dashInv: .24, dashBrake: .17,       // dashBrake: 돌진이 끝나고 버티며 일어서는 그림의 시간. 조작은 막지 않는다
  wallSlide: 66, wallJumpX: 200, wallJumpY: 318, wallCoyote: .1, wallLock: .13,
  hurtInv: 1.0,
};

export const SNAKE = {
  range: 216, speed: 1500, minLen: 30, reel: 150,
  swingAccel: 480, boost: 215, maxSpeed: 550,
  releaseMul: 1.08, jumpOff: 160,
  zipSpeed: 620, zipDamage: 14,
  windUp: 260,           // 매달린 채 발이 땅에 닿으면 줄을 감아 다시 뜨는 빠르기
  grip: 2.4, gripBoss: 1.5, slack: 1.3,       // 적을 걸어 둘 수 있는 시간(잡몹, 보스)과, 사거리의 몇 배까지 끌려가 주는가
  weld: 4, sear: 2,      // 점용접이 버티는 시간, 떨어진 장비를 다시 붙일 수 있을 때까지
  sun: 4,                // 태양 용접을 쓸 수 있는 첫 스테이지
  reap: 5, reapDamage: 6,          // 거두기를 쓸 수 있는 첫 스테이지, 걸어 올 때 주는 피해
  linkRange: 330,        // 단자에 물린 채 끌고 갈 수 있는 거리
  doorReach: 420,        // 보스전: 반대편 문에서 튀어나와 뻗는 거리
};

// t: 프레임별 시간, hit: 타격이 나오는 프레임, box: 발 기준 [앞 시작, 위, 너비, 높이]
export const ATTACKS = {
  atk1: { t: [.035, .035, .04, .07, .08], hit: 2, box: [-10, -62, 76, 62], dmg: 9, kb: 80, lunge: 130, fx: 'slash1', next: 'atk2', stop: .045, shake: 1.5 },
  atk2: { t: [.035, .035, .08, .09], hit: 1, box: [-10, -66, 76, 66], dmg: 9, kb: 90, lunge: 110, fx: 'slash2', next: 'atk3', stop: .045, shake: 1.5 },
  atk3: { t: [.045, .06, .035, .08, .1, .08], hit: 2, box: [-14, -76, 90, 76], dmg: 18, kb: 230, lunge: 210, fx: 'slash3', next: 'atk1', stop: .09, shake: 4, heavy: true },
  air: { t: [.03, .035, .07, .08], hit: 1, box: [-18, -66, 82, 84], dmg: 10, kb: 90, lunge: 0, fx: 'slashAir', next: 'air', stop: .045, shake: 1.5 },
};

/** 난이도. hurt: 받는 피해, might: 주는 피해, heal: 빛 조각 하나로 차는 체력, rest: 보스가 공격 사이에 쉬는 시간(+ 짧아진다, - 길어진다) */
export const LEVELS = [
  { name: '쉬움', hurt: .6, might: 1.2, heal: 1.5, rest: -.35, about: ['받는 피해가 줄고 주는 피해가 늘어납니다.', '보스가 공격 사이에 더 오래 쉽니다.'] },
  { name: '보통', hurt: 1, might: 1, heal: 1, rest: 0, about: ['기본 난이도입니다.'] },
  { name: '어려움', hurt: 1.4, might: .9, heal: .6, rest: .5, about: ['받는 피해가 늘고 회복이 줄어듭니다.', '보스가 거의 쉬지 않고 공격합니다.'] },
];

/** 개조 한 칸에 오르는 값. 칸 이름은 gear.js 의 NODES 와 같다. 스테이지마다 네 개씩 다 모으며 왔을 때 다음 보스가 편해지되, 앞 보스보다 쉬워지지는 않게 맞추었다.
 *  바꾸면 node tools/balance.mjs 로 스테이지마다 얼마나 세지는지 다시 본다. brace: 체력이 LOW 이하일 때만, pouch: 적 하나에 차는 체력
 *  끝까지 찍으면 피해 +28%, 속도 +18%, 거리 +18%, 세 번째 공격 +27%, 체력 140, 받는 피해 -18% */
export const GEAR = {
  power: .03, pace: .02, reach: .05, last: .06, hp: 4, guard: .02, mend: .15, calm: .1,
  plumb: .02, air: .04, gnaw: .02, rewind: .02, quilt: 3, brace: .05, pouch: 1, plate: .02,
  temper: .02, third: .04, oil: .02, pin: .05, felt: 3, shin: .02, vein: .15, sole: .1,
}, LOW = .33;

export const SHADE = { w: 16, h: 44, hp: 16, speed: 240, dmg: 10, stand: 1.7, chime: .95, drop: 1 };
export const GATEMAN = { w: 22, h: 50, hp: 62, walk: 38, sight: 250, near: 92, red: 1.25, green: .5, stuck: 1.15, turn: .5, dmg: 14, drop: 8 };
export const SIGNAL = { w: 18, h: 52, hp: 46, walk: 40, sight: 300, near: 66, far: 185, wind: .72, load: .46, reach: 58, rest: .8, cool: 1.7, hop: 1.5, dmg: 11, drop: 7 };
export const FLARE = { g: 900, dmg: 11, back: 26, fire: 1.7, burn: 8 };      // 신호수가 던지는 불씨. back: 되받아쳤을 때 주는 피해, fire: 바닥에 불이 남는 시간
export const STRAP = { reach: 13, warn: .3, lash: .09, out: 1.2, cool: .9, hp: 18, dmg: 14, drop: 4 };
export const JANUS = { w: 30, h: 78, hp: 620, dmg: 15, crowd: 13, fist: 14, leap: 14, scorn: 12, poise: 60, stuck: 1.15, land: .66, daze: 2.7, bite: 2.4 };      // bite: 케우스에 물린 뒤 다시 물 수 있을 때까지, poise: 이만큼 이어 맞으면 떨쳐 낸다(scorn)
export const TRAIN = { every: 5.2, warn: 1.9, speed: 820, dmg: 22, foe: 40, niche: 24 };       // 선로를 지나가는 막차
export const SIGN = 1;                  // 몹이 나오기 전에 나올 자리를 알려 주는 시간
// 2스테이지
export const GURNEY = { w: 56, h: 23, hp: 52, shell: .45, roll: 24, sight: 236, snap: .82, dash: 345, reach: 620, dmg: 14, open: 2.3, drop: 7 };      // shell: 바퀴로 서 있을 때 피해가 들어가는 비율
export const STITCH = { w: 44, h: 40, hp: 48, sight: 130, rail: 84, slide: 150, track: .55, aim: .95, grip: 1.7, hold: .7, cool: 1.1, lift: 24.7, dmg: 11, drop: 7, hang: 4 };
export const DRIP = { w: 18, h: 74, hp: 34, walk: 34, sight: 270, seek: 330, gap: 44, feed: 2, wind: .42, reach: 48, cool: 1.5, dmg: 9, drop: 7 };
export const VIPER = { w: 8, h: 8, hp: 30, sight: 210, step: .24, peek: .42, reach: 92, taut: 1.15, pulled: 1.7, cool: .9, dmg: 11, drop: 6 };
export const ASCLEPIUS = { hp: 560, knots: 4, fang: 13, surge: 26, rubble: 9, taut: 1.45, expose: 2.1 };          // surge: 솟구치는 거대한 뱀, rubble: 천장에서 떨어지는 조각
// 3스테이지
export const CROW = { w: 26, h: 26, hp: 26, tall: 50, sight: 250, warn: .62, dive: 400, tired: 1.4, fly: 200, cool: 1.1, dmg: 11, drop: 5 };
export const CYMBAL = { w: 30, h: 76, hp: 74, tall: 92, walk: 36, sight: 300, near: 66, wind: .56, lock: 1.75, turn: .55, cool: .7, dmg: 16, drop: 9 };
export const PUPPET = { w: 24, h: 66, hp: 46, tall: 80, sight: 340, reach: 430, cast: .42, hold: .95, snap: .13, rest: 1.15, dmg: 12, drop: 8 };
export const APOLLO = { w: 26, h: 92, hp: 1040, shot: 18, bow: 20, speed: 780, near: 80, aim: .88, lock: .28, turned: 1.05, grab: 1.25, tired: 2.5, bite: 5, poise: 40, keep: 6, harp: 19, rain: 15, burn: 11, shade: 36, nova: 40, swell: 1.3, alt: 56, spike: 21, ripple: 11, stuck: 1.3 };      // lock: 방향이 굳고 나서 쏠 때까지, turned: 헛쳐서 등이 드러나는 시간, grab: 돌아온 화살을 받는 시간, tired: 세 줄을 다 튕기고 활을 내린 시간, bite: 케우스가 다시 물 수 있을 때까지, poise: 이만큼 맞으면 훌쩍 물러난다, keep: 무대에 남는 화살 수, harp: 리라의 현에 닿았을 때, rain: 화살비에 맞았을 때, burn: 해에 데었을 때, shade: 달 그늘의 반폭, nova: 해가 터질 때 그늘 밖에 있으면, swell: 해가 하얗게 죄어드는 시간, alt: 날아오른 높이, spike: 내리꽂을 때, ripple: 바닥의 현을 타고 달리는 떨림, stuck: 박은 화살에 매달려 있는 시간
export const LYKEIOS = { hp: 640, dive: 15, skim: 13, plume: 9, slap: 14, spite: 19, crow: 10, stuck: 1.75, daze: 1.35, bite: 7, poise: 40, home: 62 };          // stuck: 부리가 바닥에 박혀 있는 시간, daze: 케우스에 끌려 내려와 정신이 없는 시간, bite: 케우스가 다시 물 수 있을 때까지, poise: 이만큼 이어 맞으면 되받아친다(땅에서는 날개로 치고, 떠 있으면 물러나며 깃을 뿌린다), home: 떠 있을 때의 높이
// 4스테이지
export const HOUND = { w: 34, h: 34, hp: 36, tall: 52, sight: 260, near: 60, warn: .84, walk: 92, dash: 410, reach: 262, tired: 1.15, cool: .8, dmg: 12, drop: 6 };      // reach: 한 번에 내달리는 거리
export const FARMER = { w: 30, h: 62, hp: 54, tall: 74, sight: 210, reach: 72, low: 15, near: 60, warn: .46, wind: .34, plant: 1.35, walk: 46, cool: .9, dmg: 12, drop: 7 };      // low: 바닥을 훑는 낫의 높이, plant: 바닥에 박힌 낫을 뽑는 데 걸리는 시간
export const MOTH = { w: 26, h: 24, hp: 24, tall: 62, body: 18.7, sight: 250, shed: .8, aim: .24, dive: 430, tired: 1.45, fly: 150, cool: 1.2, up: 112, dmg: 10, drop: 5 };      // body: 몸통 아래에서 그림의 바닥까지
export const WHEEL = { w: 20, h: 40, low: 24, hp: 20, tall: 46, sight: 220, near: 34, walk: 40, lie: .52, gap: .16, roll: 236, reach: 300, tired: .95, cool: 1.5, knock: 12, dmg: 9, drop: 3 };      // low: 바퀴로 접었을 때의 높이, gap: 뒤따르는 바퀴가 늦게 구르는 시간, knock: 붙은 것에 부딪혔을 때 다치는 값
export const SIFTER = { hp: 800, quake: 11, sweep: 16, stone: 9, wheel: 10, fan: 12, steam: 10, shut: .4, ajar: .8, open: 1.1, gap: 2.1, choke: 5.6, bite: 5, bots: 3, bot: 40, near: 34, pull: 74, grind: 2.8 };          // shut · ajar · open: 선별통이 닫혔을 때, 틈이 났을 때, 활짝 열렸을 때 피해가 들어가는 비율, gap: 체를 끌어올리는 동안 틈이 나 있는 시간, choke: 흡입구가 막혀 활짝 열려 있는 시간, bot: 배출구에서 나온 바퀴 로봇의 체력, near: 흡입구로 치는 거리, grind: 흡입구에 닿은 바퀴 로봇이 갈려 나갈 때까지
export const DEMETER = { hp: 1400, w: 26, h: 86, w2: 46, h2: 100, reap: 16, hook: 15, swath: 12, wheel: 11, sweep: 17, thresh: 19, kick: 19, harvest: 21, wave: 13, bite: 5, poise: 46, reel: 3.6, slip: 1.5, spent: .57, tired: 2, mown: 24, reaped: 34, worn: 2.9, gather: [.42, .17], haul: 210, alt: 94, weak: 1.25 };          // reel: 끌던 바퀴 로봇 하나가 바닥에 붙어 낫을 놓칠 때 휘청이는 시간, slip: 끌던 것이 다 부서졌을 때, poise: 가만히 서서 이만큼 맞으면 곧바로 되받아친다, spent: 마지막 수확 뒤의 빈틈, tired: 세 번 이어 내리꽂은 뒤의 빈틈, mown · reaped: 권능 〈가을걷이〉의 앞 두 번 · 마지막 낫, worn: 권능이 끝난 뒤의 빈틈, gather: 체력이 이만큼 남으면 권능을 쓴다(첫 번째, 두 번째), haul: 바퀴를 끄는 속도, alt: 도약 높이, weak: 빈틈에 들어가는 피해(권능이 끝난 뒤의 긴 빈틈은 그대로)
// 5스테이지
export const HAWSER = { w: 24, h: 32, hp: 28, tall: 40, wake: 150, reach: 128, out: .34, draw: .58, snap: .2, low: 15, limp: 1.3, cool: .8, dmg: 8, haul: 210, drop: 5 };      // wake: 깨어나는 거리, reach: 줄이 뻗는 길이, draw: 늘어진 줄이 일자로 펴지는 시간(예고), low: 튀어 오르는 높이, limp: 낚아챈 뒤 늘어져 있는 시간, haul: 기둥 쪽으로 끌어당기는 빠르기
export const COAT = { w: 22, h: 62, hp: 48, tall: 88, sight: 250, near: 62, far: 176, walk: 48, plant: .56, stick: .16, vault: 310, lift: 212, rest: .95, cool: 1, dmg: 11, drop: 7 };      // near · far: 이 사이에 있으면 찌른다, stick: 쇠촉이 박히는 순간, vault · lift: 반동으로 나는 빠르기
export const BARNACLE = { w: 20, h: 15, hp: 24, shell: .5, tall: 24, sight: 190, walk: 58, crouch: .4, hop: 170, lift: 196, near: 62, rest: .75, cool: .5, dmg: 6, drop: 1 };          // shell: 껍데기를 닫고 붙어 있을 때 피해가 들어가는 비율. 뛰어오르거나 거두기로 떼어 내면 속이 드러난다
export const DOCKER = { w: 22, h: 56, hp: 50, tall: 64, sight: 250, near: 60, reach: 150, scrape: .7, wind: .2, cast: 330, pull: 300, low: 14, reel: .95, cool: .9, walk: 44, dmg: 11, drop: 7 };      // scrape: 갈고리를 두 번 긁는 시간(예고), cast · pull: 갈고리가 나가고 돌아오는 빠르기, low: 갈고리의 높이, reel: 늘어진 줄을 감는 시간(틈)
export const BRAKEMAN = { w: 56, h: 44, hp: 58, tall: 56, sight: 420, crank: .72, drop0: .26, dash: 420, low: 24, limp: 1.8, cool: .9, weak: 1.6, dmg: 14, drop: 8 };          // crank: 제동륜을 한 바퀴 돌리는 시간, drop0: 앞바퀴가 내려앉고 나서 출발하기까지, limp: 완충기에 부딪혀 넘어가 있는 시간, weak: 그동안 피해가 늘어나는 정도
export const SEMAPHOR = { w: 24, h: 76, hp: 40, tall: 80, sight: 230, track: 1.25, lock: .52, go: 1, cool: 1.7, ray: 10, drop: 6 };       // track: 주인공을 계속 보고 있어야 하는 시간, lock: 동공이 멈추고 나서 빛을 쏘고 신호를 보내기까지, ray: 빛줄기의 피해
export const DIVER = { hp: 900, hook: 10, swat: 12, back: 8, stomp: 15, crash: 15, junk: 9, bite: 3.2, slide: 128, brace: .5, down: 2.8, stuck: 1.3, lean: 2.5, knock: 1.7, leak: 84, weak: 1.15, valve: 1.5 };          // slide: 배가 기울 때 물 쪽으로 미끄러지는 빠르기, brace: 난간을 잡고 이만큼 버티면 잠수부가 끌려 나온다, down · stuck · lean · knock: 틈이 나는 시간, leak: 호스 연결부에 이만큼 맞으면 휘청인다, weak · valve: 틈이 났을 때, 연결부를 맞혔을 때 피해가 늘어나는 정도
export const ARGUS = { hp: 1900, w: 26, h: 92, h2: 100, walk: 58, rest: .7, rest2: .5, poise: 60, bite: 5, wagon: 22, big: 30, reap: 16, slam: 20, hand: 20, swat: 12, lash: 14, load: 18, loadV: 400, heave: 18, ray: 10, rayAll: 12, skid: 10, skidV: 250, wagonV: 470, bigV: [80, 170, 320], track: .85, track2: .5, lock: .7, lock2: .55, take: 1.3, eyes: .38, reach: .55, lamp: .13, stalk: .34, aim: .42, neck: 1.45, feel: .8, curl: .3, drag: .44, hold: 1.9, gather: .8, early: .45, down: 3.4, wind: .5, wind2: .36, spent: .85, pant: 1.15, camp: 3.2, brace: .62, bud: .8, budGap: .42, aimBud: .5, aimFan: .62, aimAll: .68, gap: .22, weak: 1.15, grab: 1.5, fell: 1.4, last: .3, lift: -32, chain: .76, twice: .4 };      // track · track2: 눈이 따라다니는 시간, lock · lock2: 눈이 멈추고 화차가 나타나기까지, take: 눈을 회수하느라 한쪽 팔을 벌린 시간, eyes: 등판의 눈이 열리고 팔이 나오기까지, neck: 목덜미가 드러난 시간, curl · drag: 손가락이 발판에 걸리고 훑는 시간, hold: 난간을 붙잡은 시간, early: 점호의 눈이 멈추기 이만큼 전부터 레버가 넘어간다, down: 화차에 받혀 떨어진 시간, weak · grab · fell: 틈의 배수, last: 화차가 세 대로 늘어나는 체력, chain: 이어서 두 번 내려찍는 체력, twice: 손이 발판을 왕복해서 훑는 체력. wind · wind2: 긴 팔을 휘두르기까지, spent: 휘두르고 나서 멈춘 시간, pant: 내려와 찍은 뒤 숨을 고르는 시간, camp: 발판에 이만큼 머물면 발판째 흔든다, brace: 판자가 떨리는 시간, bud · budGap: 뿌린 눈이 처음 멈추기까지와 그 사이, aimBud · aimFan · aimAll: 가는 선이 그어지고 빛이 나가기까지, gap: 부채 빛줄기의 사이(라디안)
export const CHARON = { hp: 1800, wind: { sweep: .93, thrust: .97, again: .6 }, under: [318, 1.1], underNext: [415, .96], w: 30, h: 94, h2: 106, sweep: 15, thrust: 14, push: 8, line: 10, swing: 17, stroke: 18, wave: 11, berth: 17, head: 26, body: 14, bite: 5, poise: 60, lean: 1.5, stuck: 2.7, brace: 5.6, weak: 1.3, back: 1.25, last: .3, floor: .14 };      // wind: 1페이즈에서 노를 들고부터 닿기까지의 시간(휘두르기, 찌르기, 이어 찌르기. 2페이즈는 .72와 .42로 찌른다), under · underNext: 뱃전 아래 한 획의 [물결이 다가오는 빠르기, 물이 솟기까지의 시간](첫 번째, 이어지는 것), wave: 역류 젓기의 물마루, berth: 배를 몰고 들어와 휘두르는 마지막 접안, lean: 배를 밀고 나서 노에 기대 있는 시간, stuck: 노가 기둥에 박혀 있는 시간, brace: 권능 뒤에 교각을 짚고 버티는 시간, weak · back: 틈이 났을 때 · 되거두는 등 뒤를 칠 때의 배수, last: 이만큼 남으면 권능, floor: 권능가 끝나기 전에는 체력이 이 아래로 내려가지 않는다
