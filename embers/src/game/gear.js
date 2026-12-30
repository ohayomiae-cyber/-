// 부품과 개조. 스테이지에서 주운 부품 하나가 1포인트이고, 대기실의 모루에서 원하는 칸에 찍는다. 자라는 것은 기본 공격과 생존력뿐이다.
// 새 능력과 기존 기술의 강화는 올림포스 12신을 쓰러뜨렸을 때만 얻으므로 여기에 두지 않는다. 숫자는 tuning.js 의 GEAR
import { GEAR, PLAYER } from './tuning.js';

/** 부품: 이름, 찾을 수 있는 스테이지. 놓인 자리는 각 방의 parts */
export const PARTS = {
  spring: ['개찰기 용수철', 1], bolt: ['레일 볼트', 1], grip: ['객차 손잡이 고리', 1], chain: ['셔터 사슬', 1],
  caster: ['침대 바퀴', 2], clamp: ['수액대 죔쇠', 2], pull: ['서류함 손잡이', 2], valve: ['낡은 밸브', 2],
  pulley: ['셔터 도르래', 3], cargo: ['짐 갈고리', 3], balls: ['까마귀가 모은 쇠구슬', 3], clip: ['조명 집게', 3],
  joint: ['급수관 이음쇠', 4], cog: ['농부 로봇의 톱니', 4], motor: ['선별기 모터', 4], pin: ['열차 연결핀', 4],
  lamp: ['등불 걸이', 5], fender: ['뱃전 고무', 5], shackle: ['닻줄 고리', 5], brass: ['잠수 헬멧 죔쇠', 5],
};
export const partsOf = no => Object.keys(PARTS).filter(k => PARTS[k][1] === no);

const pct = (n, sign = '+') => n ? sign + Math.round(n * 100) + '%' : '0%';
/** 칸: 어느 장비의 것인가, 몇 번까지 찍는가, 먼저 찍어야 하는 칸(하나만 찍어도 된다), stat(찍은 수) = 지금의 값 */
export const NODES = {
  power: { on: 'tool', name: '무게추', max: 4, need: [], about: '손잡이 끝에 쇠를 달아 휘두르는 힘을 싣는다.', stat: '기본 공격 피해', at: n => pct(n * GEAR.power) },
  pace: { on: 'tool', name: '되감기 용수철', max: 3, need: ['power'], about: '용수철이 케우스를 되당겨 다음 공격이 빨라진다.', stat: '기본 공격 속도', at: n => pct(n * GEAR.pace) },
  reach: { on: 'tool', name: '긴 이음쇠', max: 2, need: ['power'], about: '손잡이와 케우스 사이를 이어 더 멀리 닿는다.', stat: '기본 공격 거리', at: n => pct(n * GEAR.reach) },
  last: { on: 'tool', name: '이중 잠금쇠', max: 2, need: ['pace', 'reach'], about: '걸쇠가 하나 더 버텨 마지막 공격을 힘껏 내리친다.', stat: '세 번째 공격 피해', at: n => pct(n * GEAR.last) },
  hp: { on: 'suit', name: '누빈 안감', max: 4, need: [], about: '안감을 한 겹 더 누벼 몸을 감싼다.', stat: '최대 체력', at: n => String(PLAYER.hp + n * GEAR.hp) },
  guard: { on: 'suit', name: '가슴 철판', max: 3, need: ['hp'], about: '가슴 양쪽에 철판을 덧댄다.', stat: '받는 피해', at: n => pct(n * GEAR.guard, '-') },
  mend: { on: 'suit', name: '구리 솔기', max: 2, need: ['hp'], about: '솔기에 구리 선을 박아 빛 조각을 더 많이 받아들인다.', stat: '빛 조각 회복', at: n => pct(n * GEAR.mend) },
  calm: { on: 'suit', name: '무릎 보호대', max: 2, need: ['guard', 'mend'], about: '무릎을 두껍게 대어 맞고도 금방 일어선다.', stat: '맞은 뒤 무적 시간', at: n => (PLAYER.hurtInv + n * GEAR.calm).toFixed(1) + '초' },
};

export const rank = (env, k) => env.gear?.[k] || 0;
export const spent = env => Object.keys(NODES).reduce((n, k) => n + rank(env, k), 0);
/** 아직 쓰지 않은 부품 */
export const spare = env => (env.parts?.length || 0) - spent(env);
/** 앞 칸이 이어졌는가 */
export const linked = (env, k) => !NODES[k].need.length || NODES[k].need.some(q => rank(env, q) > 0);
/** 왜 찍을 수 없는가. 찍을 수 있으면 '' */
export const barred = (env, k) => rank(env, k) >= NODES[k].max ? '더 고칠 데가 없다.' : !linked(env, k) ? '이어진 앞 칸부터 고쳐야 한다.' : spare(env) < 1 ? '부품이 없다.' : '';
/** 지금 찍을 수 있는 칸이 하나라도 있는가 */
export const ready = env => Object.keys(NODES).some(k => !barred(env, k));
export function fit(env, k) { if (barred(env, k)) return false; (env.gear ??= {})[k] = rank(env, k) + 1; return true; }
/** 저장된 값을 다듬는다. 없는 부품과 넘치게 찍은 칸은 버린다 */
export function mended(env) {
  env.parts = [...new Set(env.parts || [])].filter(k => PARTS[k]); const g = {}; for (const k of Object.keys(NODES)) { const n = Math.min(NODES[k].max, Math.max(0, Math.floor(+env.gear?.[k] || 0))); if (n) g[k] = n; }
  env.gear = g; if (spare(env) < 0 || Object.keys(g).some(k => !linked(env, k))) env.gear = {};
}
/** 찍은 것을 값으로 바꾼다 */
export function tuned(env) {
  const r = k => rank(env, k);
  return { power: 1 + r('power') * GEAR.power, pace: 1 + r('pace') * GEAR.pace, reach: 1 + r('reach') * GEAR.reach, last: 1 + r('last') * GEAR.last, max: PLAYER.hp + r('hp') * GEAR.hp, guard: 1 - r('guard') * GEAR.guard, mend: 1 + r('mend') * GEAR.mend, calm: r('calm') * GEAR.calm };
}
