// ③ 유치선의 폐객차: 손잡이 그림자를 피하고, 지붕 위에서는 고리를 타고 건넌다
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';

const W = 152, H = 21, F = 17, R = 10;
const p = new Plan(W, H).box(0, 0, W - 1, 1, '#').box(0, 19, W - 1, H - 1, '#').box(0, 2, 0, 18, '#').box(1, 2, 7, 16, 'v').box(0, F, 8, H - 1, '#').box(0, 2, 8, 9, '#').box(148, 2, W - 1, H - 1, '#')
  .car(9, 44, R, F, { left: false, holes: [[41, 42]] }).box(40, 14, 43, 14, '=').box(45, 18, 58, 18, '^')
  .car(59, 100, R, F).box(101, 18, 112, 18, '^')
  .car(113, 147, R, F, { holes: [[116, 117]] }).box(115, 14, 118, 14, '=').box(137, 12, 144, 13, 'K').box(134, 12, 136, 13, 'k');

function* note(s) {                                               // 한쪽만 먼지가 닦인 좌석, 그 앞 유리창의 손글씨
  const h = s.player; h.face = 1; h.pose = ['use', 0]; yield .5; s.photo = { n: 'writing', t: 0 }; sfx('ui'); yield 1.4; yield* s.say(null, '동료의 글씨다. 매일 밤, 여기까지는 혼자 왔던 거다.', 2.2); s.photo = null; h.pose = null; yield .3; s.flags.note = 1; s.prop('door').n = 'cardoor1'; sfx('doors'); yield .4;
}
export default {
  id: 'depot', parts: [['grip', 146.6, F]], theme: 'tunnel', floor: F, rows: p.rows, start: [3, F], band: 99, tact: [[0, 9]],
  signs: [['writing', 137.6, 12.1], ['exitOff', 1.2, 11.6]],
  props: [['seats', 11, F], ['seats', 20, F], ['seats', 29.5, F], ['seats', 63, F], ['seats', 73, F], ['seats', 83, F], ['seats', 119.6, F], ['seats', 128, F], ['seatsHalf', 136.6, F], ['cardoor0', 143.6, F, { id: 'door' }]],
  lamps: [[4, 10, 1], [14, 11, .5], [28, 11, 1], [38, 11, 1], [66, 11, .3], [92, 11, .3], [122, 11, 1], [132, 11, .5], [141, 11, 1]],
  straps: [[12, 11, 2, 2], [19, 11, 2, 2], [25.4, 11, 2, 2.2], [33, 11, 3, 2], [62, 11, 9, 4], [120, 11, 1, 1], [124, 11, 1, 1], [130, 11, 3, 2], [138, 11, 3, 2]],
  foes: [['s', 16.6, F], ['s', 23, F], ['s', 30.6, F], ['g', 35, F, -1], ['g', 72, R, -1], ['z', 94, R, -1], ['s', 122, F], ['s', 126, F], ['s', 128.4, F], ['g', 133, F, -1]],
  rings: [[48, 4], [54, 4], [104, 4], [109, 4]], cps: [[38, F], [61, R], [119.4, F]],
  hints: [{ x: 16.6, y: 7.8, label: '', kb: '{hook}', pad: 'RB', touch: '케우스', far: 2.4, when: s => s.foes.some(f => f.ax && f.cx < 24 * T && f.st === 'out') }, { x: 46, y: 6, label: '고리를 이어 타고 건넌다', kb: '{hook}', pad: 'RB', touch: '케우스', far: 2.2, use: 'hook' }],
  uses: [{ x: 141, y: F, r: 2.4, label: '유리창을 본다', when: s => !s.flags.note, act: s => { if (s.foes.some(f => f.lamp !== undefined && f.cx > 113 * T)) { sfx('deny'); return s.mutter('저 개찰원부터 떼어 내야겠는데.'); } s.run(note(s)); } }, { x: 145.9, y: F, r: 1.5, label: '객차에서 내린다', when: s => s.flags.note, act: s => s.leave('stairs') }, { x: 145.9, y: F, r: 1.2, label: '객차 문을 연다', when: s => !s.flags.note, act: s => { sfx('deny'); s.say2('꿈쩍도 하지 않습니다'); } }],
  setup(s) { const d = s.foes.find(f => f.ax); if (d) d.demo = true; if (s.flags.note) s.prop('door').n = 'cardoor1'; },
  *enter(s) { s.fadeTo = 0; s.once('radio0', () => s.radio(['h', '유치선까지 왔어. 다리는.', 1.4], ['r', '…괜찮아.', 1.6])); },
  tick(s) { if (!s.cutscene && s.player.cx > 60 * T) s.once('radio1', () => s.radio(['h', '자는 거 아니지.', 1.3], ['r', '…응. 듣고 있어.', 1.8])); },
  under(ctx, cam) {                                               // 객차 아래의 대차
    for (const [a, b] of [[9, 44], [59, 100], [113, 147]]) { const y = 18 * T - cam.y; ctx.fillStyle = '#0c1114'; ctx.fillRect(a * T - cam.x, y, (b - a + 1) * T, 5); for (const x of [a + 3, a + 7, b - 8, b - 4]) { const X = x * T - cam.x; if (X < -40 || X > 660) continue; ctx.fillStyle = '#1b2329'; ctx.fillRect(X - 6, y + 3, 28, 9); ctx.fillStyle = '#414e5a'; ctx.fillRect(X, y + 5, 14, 11); ctx.fillStyle = '#161b22'; ctx.fillRect(X + 4, y + 8, 6, 5); } }
  },
};
