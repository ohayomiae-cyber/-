// ③ 폐계류장. 버려진 배들이 물살에 밀려 붙었다 떨어진다. 홋줄이 팽팽해지는 소리로 어느 배가 움직일지 안다
import { F, H5, Plan, T, TUNNEL, WET, WL, bulk, far, lines, moorings, post, quay, steps, sway } from './common.js';
import { sfx } from '../../core/audio.js';

const W = 150, p = quay(quay(quay(new Plan(W, H5), 0, 13), 52, 78), 119, W - 1);
export const moor = {
  id: 'moor', theme: 'canal', amb: 'canal', floor: F, rows: p.rows, start: [2.4, F], air: { ...TUNNEL, dx: 120, every: 12 }, ...WET,
  water: { y: WL, lamps: [[9.4, '#ffcf7a'], [54.2, '#ffcf7a'], [77, '#ffcf7a'], [121, '#ffcf7a'], [142, '#ffcf7a']] },
  boats: [['barge', 25], ['scow', 32], ['dinghy', 47.5], ['barge', 84.6, { nest: true }], ['scow', 97], ['lighter', 110.4]],
  props: [post(9), ['qCrates', 1, F], far('qWreck', 16.6, WL + 2.2), bulk(28, 9), far('qPile', 30, H5 + 2), far('qWreck', 44, WL + 3, { flip: true }), far('qPile', 50, H5 + 3.4),
    post(53.8), ['qNet', 57, F], ['qSignC', 60, F], ['qDrum0', 66, F], ['qDrum1', 68.2, F], bulk(64, 8.4), ['qCoil', 72, F], post(76.6), far('qPier', 88.4, H5 + .1), far('qWreck', 92, WL + 3), bulk(96.4, 8.6), far('qWreck', 101.6, WL + 2.4, { flip: true }), far('qPile', 116.6, H5 + 1),
    post(120.6), ['qNet', 126, F], ['qCrates', 130.4, F], ['qBuoy', 136.6, F], post(141.6), ['qLadder', 146.4, F]],
  rings: [[100.4, 8.2]], cps: [[11, F], [53.4, F], [122.4, F]], shutters: [['L', 51, F - 7, F - 1, true], ['R', 79, F - 7, F - 1, true]],
  arenas: [{ x0: 53, x1: 77, floor: F, L: 'L', R: 'R', waves: [[['u', 57, F, 1], ['r', 65, F], ['u', 74, F, -1]], [['r', 58, F, 1], ['u', 62, F, 1], ['u', 70, F, -1], ['r', 75, F, -1]]] }],
  foes: [['r', 6.6, F], ...[-2.7, -1.7, 1.7, 2.7].map(o => ['k', 84.6 + o, F]), ['u', 107, F, -1], ['r', 113.4, F], ['u', 128, F, -1], ['r', 134, F], ['u', 144, F, -1]],
  hints: [{ x: 14, y: F - 7, label: '줄이 팽팽해지면 배가 끌려옵니다', kb: '', pad: '', touch: '', far: 3, when: s => s.player.cx < 17 * T }],
  mark: s => s.player.cx > 122 * T ? [146, 9] : null,
  setup(s) {
    moorings(s, [[0, { x: 13.4, y: F - .9, foot: F, a: 18.8, b: 25, at: .4 }], [1, { x: 39.6, y: F - .9, a: 36, b: 32, dir: 1, post: '', at: -1.4 }], [2, { x: 40.8, y: F - .9, a: 43.4, b: 47.5, post: '', at: 1, near: 1.2 }], [4, { x: 88.9, y: F - .9, a: 92, b: 97, post: '' }]]);
  },
  *enter(s) { s.fadeTo = 0; yield .2; },
  tick(s, dt) {
    const h = s.player; steps(s, dt); sway(s, dt); if (h.cx > 118 * T && (s.gasp = (s.gasp ?? 1) - dt) < 0) { s.gasp = 2.6; const k = Math.min(1, (h.cx / T - 116) / 34); sfx('breathOut2', .25 + k * .6); }          // 다음 방에서 잠수복에 공기를 대는 펌프 소리
    if (s.cutscene || h.dead) return; const x = h.cx / T; if (x > 136) s.once('pump', () => s.mutter('…펌프 소리? 문 닫은 지 오래됐다더니.')); if (x > W - 2.4) s.leave('diver');
  },
  mid: lines,
};
