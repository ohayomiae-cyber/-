// 아레나 데이터: reference(원형 데이터)와 arena(실시간 튜닝)를 분리한다.
// 모든 시간은 ms 정수(10 ms 배수), 거리는 월드 m.

export const CONFIG = {
  tickMs: 10,
  snapshotHz: 30,
  matchDurationMs: 240000,
  pickMs: 30000,
  countdownMs: 3000,
  replacementPickMs: 3000,
  switchCooldownMs: 8000,
  entryProtectionMs: 200,
  dodgeRechargeMs: 3000,
  dodgeTravelMs: 240,
  dodgeInvulnMs: 100,
  dodgeDistanceM: 3.0,
  overdriveTransformMs: 300,
  stab: 1.5,
  reconnectWindowMs: 15000,
  reconnectsPerPlayer: 1,
  moveSpeed: { min: 4.6, max: 6.0, speedLo: 80, speedHi: 130 },
  hurtboxRadiusM: 0.6,
  castMoveMul: 0.4, // 선딜·후딜 중 이동 배율
  channelMoveMul: 0.3, // 채널 중 이동 배율
  paralysisMoveMul: 0.6,
  paralysisDodgeMul: 1.5,
};

export const ARENA = {
  minX: -12, maxX: 12, minY: -8, maxY: 8,
  spawns: [{ x: -8, y: 0, facing: 0 }, { x: 8, y: 0, facing: Math.PI }],
  obstacles: [
    { x: -1, y: 2.9, w: 2, h: 1.2 },
    { x: -1, y: -4.1, w: 2, h: 1.2 },
  ],
};

export const TYPES = {
  Normal: '노말', Fire: '불꽃', Water: '물', Electric: '전기', Grass: '풀', Ice: '얼음',
  Poison: '독', Flying: '비행', Psychic: '에스퍼', Bug: '벌레', Dragon: '드래곤',
  Dark: '악', Steel: '강철', Fairy: '요정',
};

// 공격 타입 -> 방어 타입 배율 (기재 없는 조합은 1)
const CHART = {
  Normal: { Steel: 0.5 },
  Fire: { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 2, Bug: 2, Steel: 2, Dragon: 0.5 },
  Water: { Fire: 2, Water: 0.5, Grass: 0.5, Dragon: 0.5 },
  Electric: { Water: 2, Electric: 0.5, Grass: 0.5, Dragon: 0.5, Flying: 2 },
  Grass: { Fire: 0.5, Water: 2, Grass: 0.5, Poison: 0.5, Flying: 0.5, Bug: 0.5, Dragon: 0.5, Steel: 0.5 },
  Ice: { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 0.5, Flying: 2, Dragon: 2, Steel: 0.5 },
  Poison: { Grass: 2, Poison: 0.5, Fairy: 2, Steel: 0 },
  Flying: { Grass: 2, Electric: 0.5, Bug: 2, Steel: 0.5 },
  Psychic: { Poison: 2, Psychic: 0.5, Steel: 0.5, Dark: 0 },
  Bug: { Fire: 0.5, Grass: 2, Psychic: 2, Poison: 0.5, Flying: 0.5, Steel: 0.5, Fairy: 0.5, Dark: 2 },
  Dragon: { Dragon: 2, Steel: 0.5, Fairy: 0 },
  Dark: { Psychic: 2, Dark: 0.5, Fairy: 0.5 },
  Steel: { Fire: 0.5, Water: 0.5, Electric: 0.5, Ice: 2, Steel: 0.5, Fairy: 2 },
  Fairy: { Fire: 0.5, Poison: 0.5, Steel: 0.5, Dragon: 2, Dark: 2 },
};

export function typeMultiplier(atkType, defTypes) {
  let m = 1;
  for (const d of defTypes) m *= CHART[atkType]?.[d] ?? 1;
  return m;
}

// 종족: base = 원형 능력치, 실능치 = HP+75 / 나머지+20 (레벨 50 공통 프리셋)
export const SPECIES = {
  voltkit: {
    name: '볼트킷', color: '#38c3d6', accent: '#ffe25a', shape: 'kit',
    forms: {
      base: { types: ['Electric'], ability: 'charged_hide', base: { hp: 40, atk: 55, def: 40, spa: 55, spd: 50, spe: 95 } },
    },
    moves: ['spark_shot', 'flash_dash', 'static_net', 'iron_lash'],
  },
  pyrowyrm: {
    name: '파이로웜', color: '#e8692c', accent: '#3a6fb0', shape: 'wyrm',
    forms: {
      base: { types: ['Fire', 'Flying'], ability: 'last_ember', base: { hp: 78, atk: 84, def: 78, spa: 108, spd: 85, spe: 100 } },
      od: { name: '흑염 파이로웜', color: '#2b2b38', accent: '#3fb6ff', types: ['Fire', 'Dragon'], ability: 'keen_talons', base: { hp: 78, atk: 128, def: 110, spa: 128, spd: 85, spe: 100 } },
    },
    moves: ['cinder', 'flame_jet', 'drake_claw', 'blaze_rush'],
  },
  tidalshell: {
    name: '타이달셸', color: '#3b7dd8', accent: '#8a6a3a', shape: 'shell',
    forms: {
      base: { types: ['Water'], ability: 'undertow', base: { hp: 80, atk: 82, def: 100, spa: 86, spd: 105, spe: 78 } },
      od: { name: '포격 타이달셸', color: '#2357a8', accent: '#d0d6e0', types: ['Water'], ability: 'resonance_cannon', base: { hp: 80, atk: 102, def: 120, spa: 134, spd: 115, spe: 78 } },
    },
    moves: ['water_jet', 'surge_ring', 'frost_beam', 'shadow_wave'],
  },
  thornbloom: {
    name: '쏜블룸', color: '#3f9a5a', accent: '#d9487a', shape: 'bloom',
    forms: {
      base: { types: ['Grass', 'Poison'], ability: 'last_bloom', base: { hp: 80, atk: 82, def: 84, spa: 100, spd: 100, spe: 80 } },
    },
    moves: ['leaf_fan', 'toxic_mortar', 'drain_seed', 'sap_beam'],
  },
  ironmantis: {
    name: '아이언맨티스', color: '#b8323a', accent: '#c9ccd4', shape: 'mantis',
    forms: {
      base: { types: ['Bug', 'Steel'], ability: 'finesse', base: { hp: 70, atk: 128, def: 100, spa: 55, spd: 80, spe: 66 } },
    },
    moves: ['steel_jab', 'cross_slash', 'whet_blades', 'swoop'],
  },
  lumiseer: {
    name: '루미시어', color: '#e9e4f7', accent: '#5bb58a', shape: 'seer',
    forms: {
      base: { types: ['Psychic', 'Fairy'], ability: 'mirror_bond', base: { hp: 68, atk: 65, def: 65, spa: 124, spd: 115, spe: 80 } },
    },
    moves: ['mind_bolt', 'moon_orb', 'psi_burst', 'blink'],
  },
  // 오리지널 검사: 은발·남색 코트·양손 장검. 필살기(오버드라이브)로 뿔 달린 철가면을 쓰면
  // 네 기술이 모두 붉은 강화판으로 바뀐다(재사용 대기는 원래 기술과 공유).
  kael: {
    name: '카엘', color: '#27345e', accent: '#e0b54a', shape: 'swordsman', tall: true,
    forms: {
      base: { types: ['Steel'], ability: 'swordsmanship', base: { hp: 72, atk: 118, def: 82, spa: 70, spd: 78, spe: 104 } },
      od: { name: '혈면 카엘', color: '#1b1a24', accent: '#d01e36', types: ['Steel', 'Dark'], ability: 'crimson_mask', base: { hp: 72, atk: 140, def: 92, spa: 70, spd: 88, spe: 118 },
        moves: ['cleave_r', 'lunge_r', 'rising_slash_r', 'sword_wave_r'] },
    },
    moves: ['cleave', 'lunge', 'rising_slash', 'sword_wave'],
  },
};

// 현재 형태의 기술 목록(형태별 목록이 있으면 그것을 쓴다)
export function movesOf(species, form) {
  const sp = SPECIES[species];
  return sp.forms[form]?.moves || sp.moves;
}
// 재사용 대기 키: 강화판 기술은 원래 기술과 대기를 공유한다
export function cdKey(id) { return MOVES[id]?.cdKey || id; }

export const ROSTER = ['voltkit', 'pyrowyrm', 'tidalshell', 'thornbloom', 'ironmantis', 'lumiseer', 'kael'];

export function calcStats(base) {
  return {
    hp: base.hp + 75, atk: base.atk + 20, def: base.def + 20,
    spa: base.spa + 20, spd: base.spd + 20, spe: base.spe + 20,
  };
}

export const ABILITIES = {
  charged_hide: { name: '대전 외피', event: 'onHitConfirmed', desc: '접촉 공격을 받으면 30% 확률로 공격자를 마비시킨다.' },
  last_ember: { name: '최후의 불씨', event: 'onOutgoingDamage', desc: 'HP 1/3 이하에서 불꽃 기술 피해 ×1.5.' },
  keen_talons: { name: '날선 발톱', event: 'onOutgoingDamage', desc: '접촉 기술 피해 ×1.3.' },
  undertow: { name: '역류', event: 'onOutgoingDamage', desc: 'HP 1/3 이하에서 물 기술 피해 ×1.5.' },
  resonance_cannon: { name: '공명포', event: 'onOutgoingDamage', desc: '파동 기술 피해 ×1.5.' },
  last_bloom: { name: '최후의 개화', event: 'onOutgoingDamage', desc: 'HP 1/3 이하에서 풀 기술 피해 ×1.5.' },
  finesse: { name: '잔기술', event: 'onOutgoingDamage', desc: '원형 위력 60 이하 기술 피해 ×1.5.' },
  swordsmanship: { name: '검술', event: 'onOutgoingDamage', desc: '검 기술(베기·찌르기·검기) 피해 ×1.2.' },
  crimson_mask: { name: '혈면', event: 'onOutgoingDamage', desc: '모든 기술 피해 ×1.25. 가면을 쓰면 기술이 붉게 강화된다.' },
  mirror_bond: { name: '거울 결속', event: 'onStatusReceived', desc: '상대에게 마비·독을 받으면 원인에게 같은 상태를 돌려준다.' },
};

// delivery: projectile | cone | beam | melee | dash | ring | lob | delayed | self | blink
// hits[].at: 효과 시작(선딜 종료) 기준 ms
export const MOVES = {
  // 볼트킷
  spark_shot: { name: '전격탄', type: 'Electric', cat: 'special', refPower: 40, flags: {},
    arena: { delivery: 'projectile', startup: 120, recovery: 150, cooldown: 1500, speed: 18, range: 7, radius: 0.2, power: 14, blocked: true } },
  flash_dash: { name: '섬광 돌진', type: 'Normal', cat: 'physical', refPower: 40, flags: { contact: true },
    arena: { delivery: 'dash', startup: 100, active: 150, recovery: 200, cooldown: 3500, distance: 3, power: 20, invuln: 0 } },
  static_net: { name: '마비 그물', type: 'Electric', cat: 'status', refPower: 0, flags: {},
    arena: { delivery: 'projectile', startup: 250, recovery: 200, cooldown: 12000, speed: 14, range: 7, radius: 0.25, power: 0, blocked: true, effect: 'par' } },
  iron_lash: { name: '강철 꼬리치기', type: 'Steel', cat: 'physical', refPower: 100, flags: { contact: true },
    arena: { delivery: 'melee', startup: 450, active: 100, recovery: 450, cooldown: 7000, range: 2.2, angle: 120, power: 45 } },

  // 파이로웜
  cinder: { name: '불씨탄', type: 'Fire', cat: 'special', refPower: 40, flags: {},
    arena: { delivery: 'projectile', startup: 120, recovery: 150, cooldown: 1600, speed: 16, range: 7, radius: 0.2, power: 14, blocked: true } },
  flame_jet: { name: '화염 분사', type: 'Fire', cat: 'special', refPower: 90, flags: {},
    arena: { delivery: 'cone', startup: 300, active: 600, recovery: 350, cooldown: 5000, channel: true, range: 6, angle: 40, turnRate: 90,
      hits: [{ at: 0, power: 15 }, { at: 200, power: 15 }, { at: 400, power: 15 }, { at: 600, power: 15 }], blocked: true } },
  drake_claw: { name: '용발톱', type: 'Dragon', cat: 'physical', refPower: 80, flags: { contact: true },
    arena: { delivery: 'melee', startup: 200, active: 80, recovery: 300, cooldown: 4000, range: 2.0, angle: 100, power: 35 } },
  blaze_rush: { name: '업화 돌진', type: 'Fire', cat: 'physical', refPower: 120, flags: { contact: true },
    arena: { delivery: 'dash', startup: 400, active: 250, recovery: 500, cooldown: 10000, distance: 4, power: 45, recoil: 1 / 3, invuln: 0 } },

  // 타이달셸
  water_jet: { name: '물총', type: 'Water', cat: 'special', refPower: 40, flags: {},
    arena: { delivery: 'projectile', startup: 120, recovery: 150, cooldown: 1400, speed: 20, range: 8, radius: 0.15, power: 14, blocked: true } },
  surge_ring: { name: '파동탄', type: 'Water', cat: 'special', refPower: 60, flags: { pulse: true },
    arena: { delivery: 'projectile', startup: 250, recovery: 250, cooldown: 4500, speed: 14, range: 9, radius: 0.4, power: 24, blocked: true } },
  frost_beam: { name: '서리 광선', type: 'Ice', cat: 'special', refPower: 90, flags: {},
    arena: { delivery: 'beam', startup: 400, active: 300, recovery: 400, cooldown: 8000, channel: true, range: 9, width: 0.5, pierce: true,
      hits: [{ at: 0, power: 12 }, { at: 150, power: 12 }, { at: 300, power: 12 }], blocked: true, lockAim: true } },
  shadow_wave: { name: '암흑 파동', type: 'Dark', cat: 'special', refPower: 80, flags: { pulse: true },
    arena: { delivery: 'ring', startup: 350, active: 300, recovery: 350, cooldown: 9000, radius: 4.5, power: 34, blocked: true } },

  // 쏜블룸
  leaf_fan: { name: '잎사귀 부채', type: 'Grass', cat: 'physical', refPower: 55, flags: {},
    arena: { delivery: 'projectile', startup: 150, recovery: 200, cooldown: 1800, speed: 16, range: 7, radius: 0.15, power: 7, count: 3, spread: 15, blocked: true } },
  toxic_mortar: { name: '독 박격', type: 'Poison', cat: 'special', refPower: 90, flags: {},
    arena: { delivery: 'lob', startup: 300, active: 500, recovery: 300, cooldown: 7000, range: 8, radius: 1.8, power: 40, blocked: false, effect: 'psn' } },
  drain_seed: { name: '흡혈 씨앗', type: 'Grass', cat: 'status', refPower: 0, flags: {},
    arena: { delivery: 'projectile', startup: 200, recovery: 250, cooldown: 12000, speed: 12, range: 7, radius: 0.2, power: 0, blocked: true, effect: 'seed' } },
  sap_beam: { name: '수액 광선', type: 'Grass', cat: 'special', refPower: 75, flags: {},
    arena: { delivery: 'beam', startup: 350, active: 500, recovery: 350, cooldown: 8000, channel: true, rooted: true, range: 6, width: 0.4, pierce: false,
      hits: [{ at: 0, power: 14 }, { at: 250, power: 14 }, { at: 500, power: 14 }], blocked: true, drain: 0.5 } },

  // 아이언맨티스
  steel_jab: { name: '강철 잽', type: 'Steel', cat: 'physical', refPower: 40, flags: { contact: true },
    arena: { delivery: 'melee', startup: 80, active: 60, recovery: 120, recoveryMiss: 300, cooldown: 2000, range: 2.0, width: 1.0, power: 18 } },
  cross_slash: { name: '교차 베기', type: 'Bug', cat: 'physical', refPower: 80, flags: { contact: true },
    arena: { delivery: 'melee', startup: 250, active: 100, recovery: 350, cooldown: 4500, range: 2.4, angle: 140, power: 38 } },
  whet_blades: { name: '날 세우기', type: 'Normal', cat: 'status', refPower: 0, flags: {},
    arena: { delivery: 'self', startup: 450, recovery: 150, cooldown: 12000, effect: 'atkBoost', boost: 1.5, duration: 5000 } },
  swoop: { name: '급강하 찌르기', type: 'Flying', cat: 'physical', refPower: 60, flags: { contact: true },
    arena: { delivery: 'dash', startup: 150, active: 200, recovery: 300, cooldown: 6000, distance: 3.5, power: 26, homing: 15, invuln: 0 } },

  // 루미시어
  mind_bolt: { name: '염동탄', type: 'Psychic', cat: 'special', refPower: 50, flags: {},
    arena: { delivery: 'projectile', startup: 120, recovery: 150, cooldown: 1600, speed: 17, range: 7.5, radius: 0.2, power: 16, blocked: true } },
  moon_orb: { name: '월광구', type: 'Fairy', cat: 'special', refPower: 95, flags: {},
    arena: { delivery: 'projectile', startup: 350, recovery: 300, cooldown: 6000, speed: 10, range: 9, radius: 0.6, power: 42, blocked: true } },
  psi_burst: { name: '사이 폭발', type: 'Psychic', cat: 'special', refPower: 90, flags: {},
    arena: { delivery: 'delayed', startup: 250, active: 600, recovery: 250, cooldown: 7000, range: 8, radius: 1.5, power: 38, blocked: false } },
  blink: { name: '순간 도약', type: 'Psychic', cat: 'status', refPower: 0, flags: {},
    arena: { delivery: 'blink', startup: 200, recovery: 150, cooldown: 9000, distance: 4, invuln: 0 } },

  // 카엘(기본): 푸른 강철빛 검
  cleave: { name: '가로베기', type: 'Steel', cat: 'physical', refPower: 60, flags: { contact: true, blade: true }, anim: 'cleave', fx: 'Blade', color: '#9fd0ff',
    arena: { delivery: 'melee', startup: 160, active: 80, recovery: 260, cooldown: 1800, range: 2.4, angle: 150, power: 26 } },
  lunge: { name: '돌진 찌르기', type: 'Normal', cat: 'physical', refPower: 70, flags: { contact: true, blade: true }, anim: 'lunge', fx: 'Blade', color: '#9fd0ff',
    arena: { delivery: 'dash', startup: 140, active: 180, recovery: 260, cooldown: 5000, distance: 4.2, power: 30, invuln: 0 } },
  rising_slash: { name: '올려베기', type: 'Steel', cat: 'physical', refPower: 80, flags: { contact: true, blade: true }, anim: 'rising', fx: 'Blade', color: '#9fd0ff',
    arena: { delivery: 'melee', startup: 220, active: 100, recovery: 340, cooldown: 4500, range: 2.2, angle: 100, power: 38 } },
  sword_wave: { name: '검기', type: 'Steel', cat: 'physical', refPower: 90, flags: { blade: true }, anim: 'wave', fx: 'Blade', color: '#9fd0ff',
    arena: { delivery: 'projectile', startup: 300, recovery: 300, cooldown: 7000, speed: 15, range: 9, radius: 0.6, power: 40, blocked: true } },

  // 혈면 카엘(필살기 후): 붉은 강화판
  cleave_r: { name: '혈·가로베기', type: 'Dark', cat: 'physical', refPower: 75, flags: { contact: true, blade: true }, anim: 'cleave', fx: 'Crimson', color: '#ff2a44', cdKey: 'cleave',
    arena: { delivery: 'melee', startup: 130, active: 90, recovery: 230, cooldown: 1500, range: 2.8, angle: 180, power: 34 } },
  lunge_r: { name: '혈·돌진 찌르기', type: 'Dark', cat: 'physical', refPower: 90, flags: { contact: true, blade: true }, anim: 'lunge', fx: 'Crimson', color: '#ff2a44', cdKey: 'lunge',
    arena: { delivery: 'dash', startup: 110, active: 200, recovery: 240, cooldown: 4000, distance: 5, power: 40, invuln: 0 } },
  rising_slash_r: { name: '혈·올려베기', type: 'Dark', cat: 'physical', refPower: 100, flags: { contact: true, blade: true }, anim: 'rising', fx: 'Crimson', color: '#ff2a44', cdKey: 'rising_slash',
    arena: { delivery: 'melee', startup: 190, active: 110, recovery: 320, cooldown: 4000, range: 2.6, angle: 120, power: 50 } },
  sword_wave_r: { name: '혈·검기', type: 'Dark', cat: 'physical', refPower: 120, flags: { blade: true }, anim: 'wave', fx: 'Crimson', color: '#ff2a44', cdKey: 'sword_wave',
    arena: { delivery: 'projectile', startup: 280, recovery: 280, cooldown: 6000, speed: 17, range: 10, radius: 0.9, power: 55, blocked: true } },
};

export const STATUS_INFO = {
  par: { name: '마비', durationMs: 6000 },
  psn: { name: '독', durationMs: 8000, intervalMs: 2000, fraction: 20 },
  seed: { name: '흡혈 씨앗', durationMs: 8000, intervalMs: 1500, fraction: 24 },
  atkBoost: { name: '공격 강화' },
};
