// ④ 폐계류장 (시험)
import { F, H5, Plan, T, TUNNEL, WET, WL, post, quay } from './common.js';
const W = 150, p = quay(quay(new Plan(W, H5), 0, 34), 120, W - 1);
export const moor = {
  id: 'moor', theme: 'canal', amb: 'canal', floor: F, rows: p.rows, start: [4, F], air: { ...TUNNEL, every: 9 }, ...WET,
  water: { y: WL, lamps: [[9, '#ffcf7a'], [36, '#ffcf7a'], [60, '#8fd0ff', .6]] },
  boats: [['barge', 42, { nest: true }], ['scow', 52], ['pontoon', 63], ['ferry', 78], ['tug', 95], ['barge', 108]],
  props: [post(8)], rings: [[65.4, 9]],
  foes: [['r', 14, F], ['u', 27, F], ['r', 54, F], ...[-3.2, -2.1, 2.1, 3.2].map(o => ['k', 42 + o, F])],
  *enter(s) { s.fadeTo = 0; yield .2; },
};
