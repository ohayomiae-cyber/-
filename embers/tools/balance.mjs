// 부품을 다 모으며 왔을 때 스테이지마다 얼마나 세져 있는지, 그때 보스의 체력과 피해를 얼마로 잡으면 되는지 보여 준다: node tools/balance.mjs [스테이지 수]
// 공격은 보스를 잡는 빠르기, 버팀은 견디는 양의 배율이다. 공구와 작업복에 번갈아 찍은 것으로 셈한다.
import { CHARON } from '../src/game/tuning.js'; import { NODES, SHEETS, TOTAL, tuned } from '../src/game/gear.js';
const last = +process.argv[2] || 18, HIT = 15;          // HIT: 5스테이지까지 보스의 보통 공격 한 번. 아르고스는 여기에 맞췄다
/** 부품 n 개를 찍은 장비. first: 'tool' 이나 'suit' 를 먼저 채운다. 없으면 번갈아 */
export function rack(n, first) {
  const g = {}, sum = () => Object.values(g).reduce((a, v) => a + v, 0), next = on => Object.keys(NODES).find(k => NODES[k].on === on && (g[k] || 0) < NODES[k].max && sum() >= SHEETS[NODES[k].sheet] && (!NODES[k].need.length || NODES[k].need.some(q => g[q])));
  for (let i = 0; i < Math.min(n, TOTAL); i++) { const on = first || ['tool', 'suit'][i % 2], k = next(on) || next(on === 'tool' ? 'suit' : 'tool'); g[k] = (g[k] || 0) + 1; } return tuned({ gear: g });
}
export const force = g => g.power * g.pace * (1 + (g.last - 1) / 2) * g.boss, bear = g => g.max / 100 / g.guard;          // 세 번째 공격은 3연격 피해의 절반이다
const at = no => { const g = rack((no - 1) * 4); return [force(g), bear(g), g]; }, [f5, b5] = at(5);
console.log('스테이지 | 부품 | 공격 | 버팀 | 최대 체력 | 카론과 같은 느낌의 보스 체력, 한 번 피해');
for (let no = 1; no <= last; no++) { const [f, b, g] = at(no); console.log([no, (no - 1) * 4, f.toFixed(2) + '배', b.toFixed(2) + '배', g.max, no > 5 ? `${Math.round(CHARON.hp * f / f5 / 10) * 10}, ${(HIT * b / b5).toFixed(0)}` : '-'].join(' | ')); }
