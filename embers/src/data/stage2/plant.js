// ⑥ 지하 설비층. 압력이 없는 산소 배관을 따라가다가, 그 속에 사는 배관뱀을 만난다. 끊어진 자리는 집중치료실 앞에 있다
import { F, H, T, Plan, mine } from './common.js';
import { U } from '../../core/view.js';

const W = 118, GX = 13, p = new Plan(W, H).box(0, 0, W - 1, 5, '#').box(0, F, W - 1, H - 1, '#').box(0, 0, 0, H - 1, '#').box(W - 1, 0, W - 1, H - 1, '#').box(1, 6, 9, F - 1, 'v').box(100, 6, W - 2, F - 1, 'v').box(42, 14, 45, 14, '=').box(51, 14, 54, 14, '=').box(76, 13, 78, 13, '=').box(86, 13, 88, 13, '=');
const PIPES = [{ pts: [[10.2, 16.6], [10.2, 16.1], [21, 16.1], [21, 8.6], [32, 8.6], [32, 16.6]], joints: [[21, 12.4, 1, 0], [26.5, 8.6, 0, 1], [32, 12.4, 1, 0]] }, { pts: [[37, 16.6], [37, 8.6], [60, 8.6], [60, 16.6]], joints: [[37, 15.2, 1, 0], [37, 11.6, 1, 0], [41, 8.6, 0, 1], [45.4, 8.6, 0, 1], [50, 8.6, 0, 1], [54.6, 8.6, 0, 1], [60, 11.6, -1, 0], [60, 15.2, -1, 0]] }, { pts: [[68, 16.6], [68, 8.6], [96, 8.6], [96, 16.6]], joints: [[68, 15.2, 1, 0], [68, 11.6, 1, 0], [73, 8.6, 0, 1], [79, 8.6, 0, 1], [85, 8.6, 0, 1], [91, 8.6, 0, 1], [96, 11.6, -1, 0], [96, 15.2, -1, 0]] }];
/** 압력계 바늘 */
const needle = s => { const g = s.prop('gauge'); return [g.x + 17.5 / U, g.y + 17.5 / U]; };
export default {
  id: 'plant', theme: 'plant', amb: 'metro', floor: F, rows: p.rows, band: 99, aura: '#2a4a48', pool: '#3a5a52', start: [8.6, F], pipes: PIPES,
  props: [['elev1', 2, F, { id: 'elev', glow: [44, 50, 70, '#a8842e', .8] }], ['gauge', GX, 16, { id: 'gauge' }], ['boiler', 47, F], ['boiler', 72, F], ['crates', 90, F], ['signIcu', 101.4, 8.4], ['swingI0', 107, F, { id: 'exit' }]],
  lamps: [[6, 6, 1], [17, 6, 1], [30, 6, .6], [48, 6, 1], [64, 6, 1], [82, 6, .6], [103, 6, 1]], cps: [[34.6, F], [63.6, F], [101, F]],
  shutters: [['L', 66, 6, 16, true], ['R', 98, 6, 16, true]], foes: [['i', 27, F, -1], ['n', 48, 8]], arenas: [{ x0: 67, x1: 98, floor: F, L: 'L', R: 'R', waves: [[['n', 82, 8], ['b', 92, F, -1]], [['n', 82, 8], ['i', 90, F, -1], ['b', 74, F, 1]]] }],
  setup(s) { mine(s); s.flags.pulse = 48; if (s.cp >= 0) s.foes = s.foes.filter(f => f.cx > 40 * T); else s.late = s.foes.shift(); if (s.cp >= 1) s.foes = []; },
  *enter(s) { s.fadeTo = 0; const h = s.player; if (s.cp >= 0) { yield .2; return; } h.auto = { x: 11.4 * T, v: 80 }; yield () => !h.auto; yield .3; yield* s.say(h, '산소 배관이다. 압력이 하나도 없네.', 1.5); yield* s.say(h, '이걸 따라가면 새는 데가 나오겠지.', 1.4); },
  mid(ctx, cam, s) {
    const [x, y] = needle(s), a = -1.9 + Math.max(0, Math.sin(s.t * 1.7)) * .05; ctx.fillStyle = '#17242a'; for (let i = 0; i < 11; i++) ctx.dots(x - cam.x, y - cam.y, Math.round(Math.sin(a) * i), -Math.round(Math.cos(a) * i), 2, 2); ctx.fillStyle = '#c4432f'; ctx.dots(x - cam.x, y - cam.y, -1, -1, 4, 4);
  },
  tick(s, dt) {
    const x = s.player.cx / T;
    if (s.cutscene) return; if (s.late) { s.foes.push(s.late.arrive(s)); s.late = null; } if (x > 36 && x < 60) s.once('viper', () => s.mutter('배관 속에 뭔가 있어. 이음새가 차례로 빛난다.', 2.6)); if (x > 110) { s.fadeTo = 1; s.prop('exit').n = 'swingI1'; s.leave('icu'); }
  },
};
