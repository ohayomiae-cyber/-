// ④ 차량 보관소. 첫 화면에서 눈붙이 신호등 하나와 멈춰 있는 손수레 한 대를 마주친다: 눈이 주인공을 본다 → 동공이 멈춘다 → 제동수가 출발한다
// 화물 더미(C)는 신호등의 시야(SEMAPHOR.sight) 안에 두어야 뒤에 숨어 신호를 끊을 수 있다.
import { F, H, NIGHT, Plan, T, clamp, drawBuffers, gateposts, lamp, road, runBuffers, steps } from './common.js';
import { sfx } from '../../core/audio.js';

const W = 146, C = (x0, h = 3, w = 7) => p.box(x0, F - h, x0 + w - 1, F - 1, 'C'), D = (x0, x1, r = F - 4) => p.box(x0, r, x1, r, '=');
const p = road(W); C(4, 3, 2); C(31, 3, 5); D(44, 49); C(60, 3, 7); C(62, 6, 5).box(62, F - 6, 66, F - 4, 'C'); D(82, 87); D(94, 99); C(108, 3, 7); D(120, 125); D(128, 133, F - 7);
export const barn = {
  id: 'barn', ...NIGHT, floor: F, rows: p.rows, start: [2, F], air: { layers: ['shed'], rain: 0 }, parts: [['joiner', 64.4, F - 6]], hues: [[4, 6, 'o'], [31, 36, 'g'], [60, 67, 'r'], [108, 115, 'b']],
  rails: [[8, 28, F], [37, 58, F], [78, 104, F], [116, 138, F]],
  props: [['yGate', .6, F, { far: true }], lamp(12, 7), lamp(25, 7), lamp(39, 7), ['yCoach', 41, F, { far: true }], lamp(54, 7), ['yDrums0', 67.4, F], lamp(70, 7), ['yHeap0', 71.6, F, { far: true }], lamp(85, 7), ['yStack0', 88, F, { far: true }], lamp(100, 7), ['yStack2', 98, F, { far: true }], ['ySacks1', 105.8, F], lamp(113, 7), ['yCoach', 121, F, { far: true }], lamp(127, 7), lamp(140, 7), ['yDrums1', 140, F]],
  cps: [[29.6, F], [73.4, F], [106.4, F], [142.4, F]], shutters: [['L', 76, F - 7, F - 1, true], ['R', 105, F - 7, F - 1, true]],
  arenas: [{ x0: 77, x1: 104, floor: F, L: 'L', R: 'R', waves: [[['e', 90, F, -1], ['q', 100.6, F]], [['j', 80, F, 1], ['j', 96.6, F - 4, -1], ['q', 82, F]], [['e', 91, F, -1], ['q', 100.6, F], ['j', 84.6, F - 4, 1]]] }],
  foes: [['e', 17.6, F, -1], ['Q', 24, F], ['e', 41.6, F, -1], ['q', 54, F], ['j', 46.4, F - 4, -1], ['j', 70, F, -1], ['j', 111, F - 3, -1], ['e', 118.4, F, -1], ['q', 134.4, F], ['j', 130.6, F - 7, -1]],
  *enter(s) { s.fadeTo = 0; yield .2; },
  tick(s, dt) {
    steps(s, dt); runBuffers(s, dt); const h = s.player, x = h.cx / T; if (s.cutscene || h.dead) return; if (s.foes.find(f => f.id === 'f0')?.st === 'lock') s.once('locked', () => s.mutter('눈이 멈췄어—', .8)); if (x > W - 2) s.leave('yard');
  },
  under(ctx, cam, s) { gateposts(ctx, cam, s); },
  mid(ctx, cam, s) { drawBuffers(ctx, cam, s); },
};
