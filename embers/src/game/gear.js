// 부품과 개조. 스테이지에서 주운 부품 하나가 1포인트이고, 대기실의 모루에서 원하는 칸에 찍는다. 자라는 것은 기본 공격과 생존력뿐이다.
// 새 능력과 기존 기술의 강화는 올림포스 12신을 쓰러뜨렸을 때만 얻으므로 여기에 두지 않는다(boons.js). 한 칸에 오르는 값은 tuning.js 의 GEAR
//
// 길이: 스테이지마다 부품 네 개, 칸은 도면 세 장에 모두 72번 = 18스테이지 분량. 도면은 앞 장을 어느 만큼 찍어야 펼쳐지고, 뒤로 갈수록 한 칸 값이 작다.
// 스테이지를 늘릴 때는 PARTS 에 네 줄(그림은 tools/art/forge.py 의 pt_*)과 그 방의 parts 만 더하면 된다
import { GEAR, PLAYER } from './tuning.js';

/** 부품: 이름, 찾을 수 있는 스테이지. 놓인 자리는 각 방의 parts */
export const PARTS = {
  spring: ['개찰기 용수철', 1], bolt: ['레일 볼트', 1], grip: ['객차 손잡이 고리', 1], chain: ['셔터 사슬', 1],
  caster: ['침대 바퀴', 2], clamp: ['수액대 죔쇠', 2], pull: ['서류함 손잡이', 2], valve: ['낡은 밸브', 2],
  pulley: ['셔터 도르래', 3], cargo: ['짐 갈고리', 3], balls: ['까마귀가 모은 쇠구슬', 3], clip: ['조명 집게', 3],
  joint: ['급수관 이음쇠', 4], cog: ['농부 로봇의 톱니', 4], motor: ['선별기 모터', 4], pin: ['열차 연결핀', 4],
  lamp: ['등불 걸이', 5], fender: ['뱃전 고무', 5], shackle: ['닻줄 고리', 5], brass: ['잠수 헬멧 죔쇠', 5],
  lock: ['컨테이너 잠금쇠', 6], shoe: ['제동륜 굽쇠', 6], lens: ['신호등 렌즈', 6], joiner: ['선로 이음판', 6],
};
export const partsOf = no => Object.keys(PARTS).filter(k => PARTS[k][1] === no);
/** 부품이 놓여 있는 마지막 스테이지 */
export const lastStage = () => Math.max(...Object.values(PARTS).map(q => q[1]));

const pct = (n, sign = '+') => n ? sign + Math.round(n * 100) + '%' : '0%', less = n => pct(n, '-');
/** 자라는 것: 이름, 모인 값을 적는 법. 여러 칸이 같은 것을 올리면 더한다 */
export const STATS = {
  power: ['기본 공격 피해', pct], pace: ['기본 공격 속도', pct], reach: ['기본 공격 거리', pct], last: ['세 번째 공격 피해', pct], air: ['공중 공격 피해', pct], boss: ['보스에게 주는 기본 공격 피해', pct],
  hp: ['최대 체력', n => String(PLAYER.hp + n)], guard: ['받는 피해', less], low: ['체력 1/3 이하일 때 받는 피해', less], feed: ['적을 쓰러뜨렸을 때 회복', n => n ? '+' + n : '0'], mend: ['빛 조각 회복', pct], calm: ['맞은 뒤 무적 시간', n => (PLAYER.hurtInv + n).toFixed(1) + '초'],
};
/** 도면: 몇 번을 찍어야 펼쳐지는가 */
export const SHEETS = [0, 16, 38];
/** 칸: 몇째 도면, 어느 장비, 자리(0 위, 1 왼쪽, 2 오른쪽, 3 아래), 몇 번까지, 먼저 찍어야 하는 칸(하나만 찍어도 된다), 올리는 것 */
export const NODES = {
  power: { sheet: 0, on: 'tool', at: 0, max: 4, need: [], stat: 'power', name: '무게추', about: '손잡이 끝에 쇠를 달아 휘두르는 힘을 싣는다.' },
  pace: { sheet: 0, on: 'tool', at: 1, max: 3, need: ['power'], stat: 'pace', name: '되감기 용수철', about: '용수철로 케우스를 되당겨 더 빨리 휘두른다.' },
  reach: { sheet: 0, on: 'tool', at: 2, max: 2, need: ['power'], stat: 'reach', name: '긴 이음쇠', about: '손잡이와 케우스 사이를 이어 더 멀리 휘두른다.' },
  last: { sheet: 0, on: 'tool', at: 3, max: 2, need: ['pace', 'reach'], stat: 'last', name: '이중 잠금쇠', about: '걸쇠를 하나 더 채워 마지막 공격을 힘껏 내리친다.' },
  hp: { sheet: 0, on: 'suit', at: 0, max: 4, need: [], stat: 'hp', name: '누빈 안감', about: '안감을 한 겹 더 누벼 몸을 감싼다.' },
  guard: { sheet: 0, on: 'suit', at: 1, max: 3, need: ['hp'], stat: 'guard', name: '가슴 철판', about: '가슴 양쪽에 철판을 덧댄다.' },
  mend: { sheet: 0, on: 'suit', at: 2, max: 2, need: ['hp'], stat: 'mend', name: '구리 솔기', about: '솔기에 구리 선을 박아 빛 조각을 더 많이 받아들인다.' },
  calm: { sheet: 0, on: 'suit', at: 3, max: 2, need: ['guard', 'mend'], stat: 'calm', name: '무릎 보호대', about: '무릎을 두껍게 대어 맞고도 금방 일어선다.' },

  plumb: { sheet: 1, on: 'tool', at: 0, max: 4, need: [], stat: 'power', name: '납 심', about: '손잡이 속을 파내고 납을 채운다.' },
  air: { sheet: 1, on: 'tool', at: 1, max: 3, need: ['plumb'], stat: 'air', name: '허리 걸쇠', about: '줄을 허리에 걸어, 뛰어오른 채로도 힘을 싣는다.' },
  gnaw: { sheet: 1, on: 'tool', at: 2, max: 3, need: ['plumb'], stat: 'boss', name: '톱니 이빨', about: '케우스의 이빨에 날을 세워 두꺼운 몸도 파고든다.' },
  rewind: { sheet: 1, on: 'tool', at: 3, max: 3, need: ['air', 'gnaw'], stat: 'pace', name: '겹용수철', about: '용수철을 하나 더 물려 더 빨리 되감는다.' },
  quilt: { sheet: 1, on: 'suit', at: 0, max: 4, need: [], stat: 'hp', name: '겹안감', about: '바지까지 안감을 이어 누빈다.' },
  brace: { sheet: 1, on: 'suit', at: 1, max: 3, need: ['quilt'], stat: 'low', name: '비상 조임끈', about: '많이 다쳤을 때 끈을 조여 몸을 붙든다.' },
  pouch: { sheet: 1, on: 'suit', at: 2, max: 2, need: ['quilt'], stat: 'feed', name: '불씨 주머니', about: '흩어지는 불씨를 담아 두었다가 몸을 데운다.' },
  plate: { sheet: 1, on: 'suit', at: 3, max: 3, need: ['brace', 'pouch'], stat: 'guard', name: '어깨 철판', about: '어깨에 둥근 철판을 얹는다.' },

  temper: { sheet: 2, on: 'tool', at: 0, max: 4, need: [], stat: 'power', name: '담금질', about: '케우스의 마디를 달구었다 식혀 단단하게 한다.' },
  third: { sheet: 2, on: 'tool', at: 1, max: 2, need: ['temper'], stat: 'reach', name: '늘린 마디', about: '마디를 길게 펴서 한 뼘 더 뻗는다.' },
  oil: { sheet: 2, on: 'tool', at: 2, max: 3, need: ['temper'], stat: 'pace', name: '기름 먹인 축', about: '축에 기름을 먹여 손목을 가볍게 돌린다.' },
  pin: { sheet: 2, on: 'tool', at: 3, max: 3, need: ['third', 'oil'], stat: 'last', name: '공이', about: '마지막 공격에 맞추어 공이로 한 번 더 때린다.' },
  felt: { sheet: 2, on: 'suit', at: 0, max: 4, need: [], stat: 'hp', name: '방열 안감', about: '깃과 소매까지 열을 막는 천을 댄다.' },
  shin: { sheet: 2, on: 'suit', at: 1, max: 3, need: ['felt'], stat: 'guard', name: '정강이 철판', about: '정강이에 긴 철판을 묶는다.' },
  vein: { sheet: 2, on: 'suit', at: 2, max: 3, need: ['felt'], stat: 'mend', name: '은 솔기', about: '다리까지 은실을 이어 빛 조각을 온몸에 돌린다.' },
  sole: { sheet: 2, on: 'suit', at: 3, max: 3, need: ['shin', 'vein'], stat: 'calm', name: '완충 깔창', about: '두꺼운 깔창으로 발끝까지 충격을 받아 낸다.' },
};
/** 끝까지 찍는 데 드는 부품 */
export const TOTAL = Object.values(NODES).reduce((n, q) => n + q.max, 0);

// 치트 mods.parts: 1 만든 부품을 모두 가진 것으로, 2 끝까지 찍을 만큼 있는 것으로 친다. 그동안 찍은 것은 toy 에 따로 두어, 끄면 원래의 장비로 돌아온다
const fake = env => env.cheats?.parts || 0;
const rack = env => fake(env) ? (env.toy ??= {}).gear ??= { ...env.gear } : env.gear ??= {};
/** 가진 부품 */
export const owned = env => fake(env) ? Object.keys(PARTS) : env.parts || [];
export const has = (env, id) => fake(env) ? !!PARTS[id] : !!env.parts?.includes(id);
export const rank = (env, k) => rack(env)[k] || 0;
export const spent = env => Object.keys(NODES).reduce((n, k) => n + rank(env, k), 0);
/** 아직 쓰지 않은 부품 */
export const spare = env => (fake(env) > 1 ? TOTAL : owned(env).length) - spent(env);
/** 그 도면이 펼쳐졌는가 */
export const spread = (env, i) => fake(env) > 1 || spent(env) >= SHEETS[i];
/** 모루에 보이는 도면의 수. 지금까지 만든 부품을 다 모아도 펼칠 수 없는 도면은 아직 내놓지 않는다 */
export const sheets = env => fake(env) > 1 ? SHEETS.length : SHEETS.filter(n => n <= Object.keys(PARTS).length).length;
/** 앞 칸이 이어졌는가 */
export const linked = (env, k) => spread(env, NODES[k].sheet) && (!NODES[k].need.length || NODES[k].need.some(q => rank(env, q) > 0));
/** 왜 찍을 수 없는가. 찍을 수 있으면 '' */
export const barred = (env, k) => rank(env, k) >= NODES[k].max ? '더 고칠 데가 없습니다.' : !spread(env, NODES[k].sheet) ? '아직 펼치지 않은 도면입니다.' : !linked(env, k) ? '이어진 앞 칸부터 고쳐야 합니다.' : spare(env) < 1 ? '부품이 없습니다.' : '';
/** 지금 찍을 수 있는 칸이 하나라도 있는가. sheet 를 주면 그 도면에서만 본다 */
export const ready = (env, sheet) => Object.keys(NODES).some(k => (sheet === undefined || NODES[k].sheet === sheet) && !barred(env, k));
export function fit(env, k) { if (barred(env, k)) return false; rack(env)[k] = rank(env, k) + 1; return true; }
export function strip(env) { if (fake(env)) env.toy.gear = {}; else env.gear = {}; }

/** 찍은 것이 가진 부품으로 될 수 있는 모양인가. 넘치거나 끊겨 있으면 비운다 */
function sound(g, points, free) {
  const o = {}; for (const k of Object.keys(NODES)) { const n = Math.min(NODES[k].max, Math.max(0, Math.floor(+g?.[k] || 0))); if (n) o[k] = n; }
  const all = Object.values(o).reduce((a, n) => a + n, 0); return all > points || Object.keys(o).some(k => !free && Object.keys(o).reduce((a, q) => a + (NODES[q].sheet < NODES[k].sheet ? o[q] : 0), 0) < SHEETS[NODES[k].sheet] || NODES[k].need.length && !NODES[k].need.some(q => o[q])) ? {} : o;
}
/** 저장된 값을 다듬는다. 없는 부품과 넘치게 찍은 칸은 버린다. 치트를 바꾼 다음에도 부른다 */
export function mended(env) {
  env.parts = [...new Set(env.parts || [])].filter(k => PARTS[k]); env.gear = sound(env.gear, env.parts.length); const f = fake(env); if (!f) { if (env.toy) delete env.toy.gear; return; }
  rack(env); env.toy.gear = sound(env.toy.gear, f > 1 ? TOTAL : Object.keys(PARTS).length, f > 1);
}
/** 어떤 것이 지금까지 모두 얼마나 올랐는가. plus: 이 칸을 한 번 더 찍는다면 */
export const total = (env, stat, plus) => Object.keys(NODES).reduce((a, k) => NODES[k].stat === stat ? a + (rank(env, k) + (k === plus ? 1 : 0)) * GEAR[k] : a, 0);
/** 찍은 것을 값으로 바꾼다 */
export function tuned(env) {
  const q = Object.fromEntries(Object.keys(STATS).map(k => [k, total(env, k)]));
  return { power: 1 + q.power, pace: 1 + q.pace, reach: 1 + q.reach, last: 1 + q.last, air: 1 + q.air, boss: 1 + q.boss, max: PLAYER.hp + q.hp, guard: 1 - q.guard, low: 1 - q.low, feed: q.feed, mend: 1 + q.mend, calm: q.calm };
}
