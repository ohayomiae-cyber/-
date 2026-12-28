// 손맛을 결정하는 숫자는 전부 여기 있습니다. 단위: px, 초.
export const TILE = 16;
export const STEP = 1 / 120;          // 물리 고정 간격

export const PLAYER = {
  w: 10, h: 28, hp: 100,
  run: 152, accel: 1500, decel: 1900, airAccel: 980, airDecel: 420,
  gravity: 920, fallMul: 1.12, cutMul: 2.3, maxFall: 430,
  jump: 316, doubleJump: 286, airJumps: 1,
  coyote: .1, buffer: .13,
  dashSpeed: 390, dashTime: .15, dashCool: .42, dashInv: .22,
  wallSlide: 66, wallJumpX: 196, wallJumpY: 292, wallCoyote: .1, wallLock: .13,
  hurtInv: 1.0,
};

export const CHAIN = {
  range: 208, speed: 1500, minLen: 26, reel: 150,
  swingAccel: 470, boost: 215, maxSpeed: 540,
  releaseMul: 1.08, jumpOff: 150,
  zipSpeed: 590, zipDamage: 14,
};

// t: 프레임별 시간, hit: 타격이 나오는 프레임, box: 발 기준 [앞 시작, 위, 너비, 높이]
export const ATTACKS = {
  atk1: { t: [.035, .035, .04, .07, .08], hit: 2, box: [-6, -36, 50, 40], dmg: 9, kb: 80, lunge: 130, fx: 'slash1', next: 'atk2', stop: .045, shake: 1.5 },
  atk2: { t: [.035, .035, .08, .09], hit: 1, box: [-6, -40, 50, 42], dmg: 9, kb: 90, lunge: 110, fx: 'slash2', next: 'atk3', stop: .045, shake: 1.5 },
  atk3: { t: [.045, .06, .035, .08, .1, .08], hit: 2, box: [-10, -44, 62, 48], dmg: 18, kb: 230, lunge: 210, fx: 'slash3', next: 'atk1', stop: .09, shake: 4, heavy: true },
  air: { t: [.03, .035, .07, .08], hit: 1, box: [-14, -40, 56, 52], dmg: 10, kb: 90, lunge: 0, fx: 'slashAir', next: 'air', stop: .045, shake: 1.5 },
};

export const GUARD = { w: 14, h: 38, hp: 46, walk: 34, chase: 74, sight: 170, range: 40, wind: .5, dmg: 12, cool: .9, ichor: 6 };
export const OWL = { w: 16, h: 16, hp: 22, speed: 92, sight: 210, cool: 2.1, charge: .62, bolt: 185, dmg: 9, ichor: 4 };
