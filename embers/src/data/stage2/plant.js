// ⑥ 지하 설비층. 끊어진 산소 배관을 잇고, 배관뱀을 만난다
import { F, H, T, Plan, cool, drawWeld, mine, weldAt } from './common.js';
import { sfx } from '../../core/audio.js';
import { U } from '../../core/view.js';

const W = 118, VX = 14, PX = 20, GX = 27, p = new Plan(W, H).box(0, 0, W - 1, 5, '#').box(0, F, W - 1, H - 1, '#').box(0, 0, 0, H - 1, '#').box(W - 1, 0, W - 1, H - 1, '#').box(1, 6, 9, F - 1, 'v').box(100, 6, W - 2, F - 1, 'v').box(42, 14, 45, 14, '=').box(51, 14, 54, 14, '=').box(76, 13, 78, 13, '=').box(86, 13, 88, 13, '=');
const PIPES = [{ pts: [[VX - 1.6, 16.1], [GX + 1, 16.1]], joints: [] }, { pts: [[37, 15.6], [37, 8.6], [60, 8.6], [60, 15.6]], joints: [[37, 15.2, 1, 0], [37, 11.6, 1, 0], [41, 8.6, 0, 1], [45.4, 8.6, 0, 1], [50, 8.6, 0, 1], [54.6, 8.6, 0, 1], [60, 11.6, -1, 0], [60, 15.2, -1, 0]] }, { pts: [[68, 15.6], [68, 8.6], [96, 8.6], [96, 15.6]], joints: [[68, 15.2, 1, 0], [68, 11.6, 1, 0], [73, 8.6, 0, 1], [79, 8.6, 0, 1], [85, 8.6, 0, 1], [91, 8.6, 0, 1], [96, 11.6, -1, 0], [96, 15.2, -1, 0]] }];
/** 압력계 바늘 */
const needle = s => { const g = s.prop('gauge'); return [g.x + 17.5 / U, g.y + 17.5 / U]; };
function* turn(s, open) {
  const h = s.player; h.auto = { x: (VX + .4) * T, v: 80 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; sfx('valve'); for (let i = 1; i <= 6; i++) { s.prop('valve').n = 'valve' + (open ? (12 - i) % 4 : i % 4); h.pose = ['use', i % 2]; yield .13; } h.pose = null;
  if (!open) { s.flags.closed = 1; s.want = -1.9; sfx('steam'); yield .5; return; }
  s.flags.opened = 1; s.want = .1; s.focus = { x: (GX - 3) * T, foot: F * T }; sfx('gauge'); yield 2; s.hush = 1; for (const m of s.hearts) m.vol = 0; yield .8; s.focus = { x: PX * T, foot: F * T }; for (const [a, b, c] of [[.9, 1.5, 1], [.7, 1, .8], [1.3, 1.9, .9]]) { sfx('breathIn', c); yield a; sfx('breathOut', c); yield b; }                    // 똑같은 박자 속에서, 한 사람이 자기 속도로 쉬는 숨
  h.face = 1; yield* s.say(h, '위층 누구 숨소리다.', 1.4); sfx('breathIn'); yield .9; sfx('breathOut'); yield* s.say(h, '박자가 하나도 안 맞네. …다행이다.', 1.7); s.focus = { x: 33 * T, foot: F * T }; yield .6; s.open('G'); s.flags.pulse = 52; yield .8; s.focus = null; s.saved = true;
}
function* weld(s) {
  const h = s.player; if (!s.flags.closed) { sfx('deny'); s.mutter('새는 채로는 못 붙여. 밸브부터 잠그자.', 2.4); return; }
  yield* weldAt(s, PX - .9, (PX + 1.05) * T, F * T - 56, () => { s.prop('pipe').n = 'pipeV1'; s.flags.welded = 1; });
}
export default {
  id: 'plant', theme: 'plant', amb: 'metro', floor: F, rows: p.rows, band: 99, aura: '#2a4a48', pool: '#3a5a52', start: [8.6, F], pipes: PIPES,
  props: [['elev1', 2, F, { id: 'elev', glow: [44, 50, 70, '#a8842e', .8] }], ['pipeT', PX, 10.2], ['pipeV0', PX, F, { id: 'pipe' }], ['valve0', VX, 16.2, { id: 'valve' }], ['gauge', GX, 16, { id: 'gauge' }], ['boiler', 47, F], ['crates', 31 - 6.6 + 30, F], ['boiler', 72, F], ['crates', 90, F], ['signIcu', 101.4, 8.4], ['swingI0', 107, F, { id: 'exit' }]].filter(q => !(q[0] === 'crates' && q[1] < 60)),
  lamps: [[6, 6, 1], [17, 6, 1], [30, 6, .6], [48, 6, 1], [64, 6, 1], [82, 6, .6], [103, 6, 1]], cps: [[34.6, F], [63.6, F], [101, F]],
  shutters: [['G', 32, 6, 16], ['L', 66, 6, 16, true], ['R', 98, 6, 16, true]], foes: [['n', 48, 8]], arenas: [{ x0: 67, x1: 98, floor: F, L: 'L', R: 'R', waves: [[['n', 82, 8], ['b', 92, F, -1]], [['n', 82, 8], ['i', 90, F, -1], ['b', 74, F, 1]]] }],
  uses: [{ x: VX + .9, y: F, r: 1.6, label: '밸브를 잠근다', when: s => !s.flags.closed, act: s => s.run(turn(s, false)) }, { x: PX + 1, y: F, r: 1.6, label: '배관을 용접한다', when: s => !s.flags.welded, act: s => s.run(weld(s)) }, { x: VX + .9, y: F, r: 1.6, label: '밸브를 연다', when: s => s.flags.welded && !s.flags.opened, act: s => s.run(turn(s, true)) }],
  mark: s => s.flags.opened ? null : !s.flags.closed || s.flags.welded ? [VX + .9, 11.4] : [PX + 1, 10.4],
  setup(s) { mine(s); s.gv = s.want = s.flags.opened ? .1 : s.flags.closed ? -1.9 : -1.3; if (s.flags.welded) s.prop('pipe').n = 'pipeV1'; if (s.flags.opened) s.open('G'); if (s.cp >= 1) s.foes = []; },
  *enter(s) { s.fadeTo = 0; const h = s.player; if (s.cp >= 0) { yield .2; return; } yield .5; s.flags.pulse = 50; sfx('steam'); yield* s.say(h, '위로 가는 산소 배관이 끊겼네.', 1.4); yield* s.say(h, '이건 내가 할 수 있는 일이다.', 1.3); },
  mid(ctx, cam, s) {
    const [x, y] = needle(s), a = s.gv + (s.flags.opened ? Math.sin(s.t * 2.3) * .05 : 0); ctx.fillStyle = '#17242a'; for (let i = 0; i < 11; i++) ctx.dots(x - cam.x, y - cam.y, Math.round(Math.sin(a) * i), -Math.round(Math.cos(a) * i), 2, 2); ctx.fillStyle = '#c4432f'; ctx.dots(x - cam.x, y - cam.y, -1, -1, 4, 4);
    drawWeld(ctx, cam, s);
  },
  tick(s, dt) {
    const h = s.player, x = h.cx / T; s.gv += (s.want - s.gv) * Math.min(1, dt * 1.6); cool(s, dt);
    if (!s.flags.closed) { for (let i = 0; i < 2; i++) if (Math.random() < dt * 60) s.fx.p.push({ x: (PX + 1) * T + (Math.random() - .5) * 8, y: F * T - 58, vx: 60 + Math.random() * 90, vy: -20 + (Math.random() - .5) * 60, g: -40, l: .5 + Math.random() * .4, c: i ? '#b9ccbf' : '#7d9a8c', z: 3 }); if ((s.st = (s.st || 0) + dt) > .6) { s.st = 0; if (Math.abs(x - PX) < 14) sfx('steam', .5); } }
    if (s.flags.opened && (s.br = (s.br ?? 3) - dt) < 0 && Math.abs(x - PX) < 16) { s.br = 2.2 + Math.random() * 1.6; s.bi = !s.bi; sfx(s.bi ? 'breathIn' : 'breathOut', .5); }
    if (s.cutscene) return; if (x > 36 && x < 60) s.once('viper', () => s.mutter('배관 속에 뭔가 있어. 이음새가 차례로 빛난다.', 2.6)); if (x > 110) { s.fadeTo = 1; s.prop('exit').n = 'swingI1'; s.leave('icu'); }
  },
};
