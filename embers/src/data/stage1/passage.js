// ② 환승 통로: 환승객의 그림자와 개찰원, 비상등 회로, 유리 너머의 옛 승강장
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';

const W = 152, H = 21, F = 17, GL = { x0: 124, x1: 144, y0: 6, y1: 15 };
const p = new Plan(W, H).box(0, 0, W - 1, 4, '#').box(0, 5, W - 1, F - 1, ':').box(0, F, W - 1, H - 1, '#').box(0, 5, 0, F - 1, '#')
  .box(75, 12, 96, 12, '=').box(71, 14, 73, 14, '=')                                      // 위아래 두 갈래 통로
  .box(107, 5, 117, 18, 'v').box(107, 19, 117, 19, '^')                                   // 무너진 바닥
  .box(GL.x0, GL.y0, GL.x1 - 1, GL.y1 - 1, '.');

function* relight(s) {                                            // 끊어진 비상등 회로를 쇠뱀으로 잇는다
  const h = s.player; s.msg = null; h.snake.link = null; h.vx = 0; s.flags.lit = 1; sfx('spark'); for (const k of ['A', 'B']) s.prop('t' + k).n = 'term1'; for (let i = 0; i < 9; i++) s.fx.sparks((123.4 + i * 2.2) * T, 13.8 * T, i % 2 ? '#7fe8d6' : '#eafff6', 5); s.shake(2.5); yield .7;
  for (const l of s.lights.filter(l => l.g === 'end').sort((a, b) => a.x - b.x)) { l.on = 1; sfx('lamp'); yield .28; }
  const m = s.addActor('mate', 130.1, 15.3, { behind: true, fixed: true, alpha: 0, alphaTo: 0, face: -1 }); s.focus = { x: 133 * T, foot: F * T }; for (let k = 0; k <= 1.001; k += .05) { s.glassK = k; yield .05; } yield .5; m.alphaTo = 1; yield 1; m.face = Math.sign(h.cx - m.x) || 1; h.face = -m.face; m.pose('look', 0); yield 1.6;       // 이쪽을 본다. 이번에는 같은 말을 하지 않는다
  m.face = 1; m.pose('point', 0); yield .15; m.pose('point', 1); yield 1.9; h.face = 1; m.alphaTo = 0; yield .7; s.open('end'); yield .6;
}
const term = (s, k, x) => ({ kind: 'term', k, x: x * T, y: 13.8 * T, on: () => !s.flags.lit && s.player.snake.link?.k !== k, onHook(st, sn) { sfx('spark'); st.fx.sparks(x * T, 13.8 * T, '#7fe8d6', 14); if (sn.link) st.run(relight(st)); else { sn.link = this; st.prop('t' + k).n = 'term1'; st.say2('쇠뱀이 단자를 물었습니다. 반대쪽 단자로 이어야 합니다', 4); } } });

export default {
  id: 'passage', theme: 'platform', floor: F, rows: p.rows, start: [4, F], band: 12, glass: GL,
  signs: [['plateOld', 12, 5], ['poster0', 14, 8.4], ['poster2', 24, 8.4], ['poster1', 31, 8.4], ['plateOld', 52, 5], ['poster1', 62, 8.4], ['clock', 70, 5], ['poster2', 101, 8.4], ['exitOff', 118.4, 6.4], ['exitR', 148.3, 6.4]],
  props: [['door1', 2.2, F], ['bench', 20.5, F], ['bench', 40, F], ['turn0', 53, F], ['turn0', 56.2, F], ['turn0', 63, F], ['bench', 99, F], ['term0', 122.6, 14.7, { id: 'tA' }], ['term0', 144.5, 14.7, { id: 'tB' }]],
  lamps: [[7, 5, 1], [21, 5, .6], [35, 5, 1], [51, 5, 1], [62, 5, .5], [78, 5, 1], [92, 5, .6], [103, 5, 1], [121, 5, 0, 'end'], [128, 5, 0, 'end'], [135, 5, 0, 'end'], [142, 5, 0, 'end'], [149, 5, 0, 'end']],
  shutters: [['h0', 17, 5, 16, 'half'], ['a0', 48, 5, 16, true], ['a1', 67, 5, 16, true], ['h1', 105, 5, 16, 'half'], ['end', 147, 5, 16, false]],
  squads: [{ x0: 18, x1: 47, row: F, home: 36 }, { x0: 70, x1: 100, row: F, home: 89, dir: -1 }, { x0: 75, x1: 97, row: 12, home: 81, dir: 1 }, { x0: 120, x1: 146, row: F, home: 141, delay: 1 }],
  foes: [['g', 98, F, -1]], arenas: [{ x0: 48, x1: 67, floor: F, L: 'a0', R: 'a1', waves: [[['g', 61]], [['g', 51], ['g', 64]]] }], rings: [[109, 7], [114, 7]], cps: [[9, F], [69, F], [103, F]],
  hints: [{ x: 11, y: 9, label: '쇠뱀을 휘두릅니다. 세 번까지 이어집니다', kb: '좌클릭 / X', pad: 'X', touch: '공격' }, { x: 25, y: 9, label: '알림음이 울리면 발끝이 향한 쪽으로 달려듭니다', far: 2.6 }, { x: 52, y: 7.4, label: '빨간불일 때는 앞이 막힙니다. 등 뒤로 넘어가거나 휘두른 직후를 노려야 합니다', far: 2.6, when: s => !s.cleared.has(0) }, { x: 106, y: 9, label: '쇠뱀을 고리에 겁니다. 놓으면 날아갑니다', kb: '우클릭 / V', pad: 'RB', touch: '쇠뱀', far: 2.2 }, { x: 121.6, y: 10, label: '단자에 쇠뱀을 물립니다', kb: '우클릭 / V', pad: 'RB', touch: '쇠뱀', far: 2.2, when: s => !s.flags.lit && !s.player.snake.link }],
  setup(s) { s.hooks.push(term(s, 'A', 123.35), term(s, 'B', 145.25)); if (s.flags.lit) { s.glassK = 1; s.light('end', 1); s.open('end'); } },
  *enter(s) { s.fadeTo = 0; },
  tick(s) { if (!s.cutscene && s.player.cx > 150.4 * T) s.leave('depot'); },
};
