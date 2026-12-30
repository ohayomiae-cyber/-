// 12신에게서 얻은 강화. 신을 쓰러뜨리고 그 스테이지를 마치면 얻고, 대기실의 특수 모루에서 케우스에 더해야 쓸 수 있다. 더한 것은 언제든 다시 뗀다
import { SNAKE } from './tuning.js';

/** 케우스의 몸에 박힌 자리의 수 */
export const SEATS = 12;
/** 자리에 놓이는 순서대로. won: 얻는 스테이지, from: 쓸 수 있는 첫 스테이지, craft: 더하는 일, does: 하는 일, use: 쓰는 법({동작}은 지금 배치의 키로 바뀐다), tell: 얻고 나서 대기실에 돌아왔을 때 */
export const BOONS = {
  sun: {
    name: '태양 용접', god: '태양의 신, 아폴론', won: 3, from: SNAKE.sun, craft: '케우스가 삼킨 금빛 현을 턱에 이어 박는다.', does: '쇠붙이가 없는 적도 몸을 조금 녹여 바닥에 붙인다. 떠 있는 적은 금빛 실로 그 자리에 묶는다.',
    use: { keyboard: ['적을 문 채', '{up}', '{down}'], pad: ['적을 문 채', '스틱 위', '스틱 아래'], touch: ['적을 문 채', '위', '아래'] }, tell: '케우스가 다 식었다. 삼킨 현은 모루에서 박아 넣자.',
  },
  reap: {
    name: '거두기', god: '수확의 여신, 데메테르', won: 4, from: SNAKE.reap, craft: '케우스의 마디를 낫처럼 휘도록 벌린다.', does: '케우스가 크게 휘었다가 돌아오며 흩어진 작은 적을 앞으로 모은다.',
    use: { keyboard: ['땅에서 세 번째 공격을 길게', '{attack}'], pad: ['땅에서 세 번째 공격을 길게', 'X'], touch: ['땅에서 세 번째 공격을 길게', '공격'] }, tell: '낫처럼 휘던 그 움직임. 모루에서 마디를 손보면 계속 쓸 수 있겠다.',
  },
};
export const ORDER = Object.keys(BOONS);

// 치트 mods.boons: 모두 얻은 것으로 치고 어느 스테이지에서나 쓴다. 그동안 더하고 뗀 것은 toy 에 따로 두어, 끄면 원래대로 돌아온다
const fake = env => !!env.cheats?.boons, real = (env, k) => (env.cleared || 0) >= BOONS[k].won;
const box = env => fake(env) ? (env.toy ??= {}).boons ??= Object.fromEntries(ORDER.map(k => [k, 1])) : env.boons ??= {};
/** 얻었는가 */
export const won = (env, k) => !!BOONS[k] && (fake(env) || real(env, k));
/** 케우스에 더했는가 */
export const added = (env, k) => won(env, k) && !!box(env)[k];
/** 얻고 나서 아직 한 번도 더하지 않은 것 */
export const fresh = env => ORDER.filter(k => won(env, k) && box(env)[k] === undefined);
/** no 번째 스테이지에서 쓸 수 있는가. 신을 만나지 않고 건너뛰어 온 판(치트)에서는 더한 것으로 친다 */
export const usable = (env, k, no) => (fake(env) || no >= BOONS[k].from) && (!won(env, k) || added(env, k));
/** 더하거나 뗀다. 할 수 없으면 false */
export function toggle(env, k) { if (!won(env, k)) return false; box(env)[k] = added(env, k) ? 0 : 1; return true; }
/** 특수 모루가 생기기 전의 저장: 이미 쓰고 있던 강화는 더해진 채로 이어 간다 */
export const carry = env => Object.fromEntries(ORDER.filter(k => real(env, k)).map(k => [k, 1]));
/** 저장된 값을 다듬는다. 치트를 바꾼 다음에도 부른다 */
export const neat = env => { env.boons = Object.fromEntries(ORDER.filter(k => real(env, k) && env.boons?.[k] !== undefined).map(k => [k, env.boons[k] ? 1 : 0])); if (!fake(env)) { if (env.toy) delete env.toy.boons; } else { const b = box(env); env.toy.boons = Object.fromEntries(ORDER.map(k => [k, b[k] ? 1 : 0])); } };
