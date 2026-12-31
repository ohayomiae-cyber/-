// ⑤ 중앙 개찰구로 올라가는 계단. 방재실의 기록에서 역장이 한 일을 보고, 맨 위층 왼쪽 통로로 나가면 개찰구 오른쪽 출구 계단의 꼭대기(gates)다
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';

const W = 64, H = 50, [A, B, C, D] = [45, 35, 25, 15], TA = 27, TB = 46.4, ROW = 22;
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, B + 2, W - 2, A - 1, 'h').box(1, C + 2, W - 2, B - 1, 'h').box(1, D + 2, W - 2, C - 1, 'h').box(1, 6, W - 2, D - 1, 'h').box(0, 6, 9, 7, '#').box(0, 8, 0, D - 1, 'h')
  .box(44, B, 57, B + 1, 'h').box(6, C, 19, C + 1, 'h').box(44, D, 57, D + 1, 'h');                       // 계단이 지나가는 구멍

function* board(s) { const h = s.player; h.face = -1; h.pose = ['use', 0]; yield .4; yield* s.say(h, '그날을 기억합니다….', 1.3); yield* s.say(h, '다들 여기까지도 못 올라왔구나. 바로 저 앞 계단에서.', 1.7); h.pose = null; s.flags.board = 1; }
function* boot(s) {                                                 // 끊어진 방재실 회로를 이으면 기록이 돌아간다
  const h = s.player; s.msg = s.aside = null; h.snake.link = null; h.vx = 0; s.flags.boot = 1; sfx('spark'); for (const k of ['A', 'B']) s.prop('t' + k).n = 'term1'; for (let i = 0; i < 9; i++) s.fx.sparks((TA + i * (TB - TA) / 8) * T, ROW * T, i % 2 ? '#7fe8d6' : '#eafff6', 5); s.shake(2.5); yield .7;
  s.prop('mon').n = 'mon1'; s.prop('mon').glow = [84, 46, 120, '#2f7a62', .9]; s.prop('con').n = 'console1'; sfx('static'); s.light('cctv', 1); yield .7; h.auto = { x: 37 * T, v: 90 }; yield () => !h.auto; h.face = -1; s.focus = { x: 37 * T, foot: C * T }; yield .5; yield* s.say(h, '방재실이 살아났다. 사고 난 날 기록이 남아 있어.', 1.4); sfx('static'); s.fadeTo = 1; yield .6; s.exit ??= { ...s.keep, room: 'record' }; yield 9;
}
function* back(s) {                                                 // 기록이 끝난 자리에 동료가 서 있다
  const h = s.player; s.flags.tape = 2; h.place(37 * T, C * T); h.face = -1; s.focus = { x: 39 * T, foot: C * T }; s.snap(); s.fade = 1; s.fadeTo = 0; s.prop('mon').n = 'mon0'; s.prop('mon').glow = null; sfx('static'); yield 1.4; yield* s.say(h, '…역장이 문을 열어 줬는데, 다들 한쪽으로 몰렸던 거야.', 1.8); yield* s.say(h, '그 뒤로 문을 아예 잠가 버렸고. 그래서 여태 아무도 집에 못 간 거네.', 1.9); yield .3;
  const m = s.addActor('mate', 44.6, C, { alpha: 0, face: -1 }); yield 1; yield* s.say(m, '야, 내 사물함에 충전기 꽂아 둔 거 좀 빼 줘.', 1.8); h.face = 1; yield .4; h.pose = ['wave', 0]; yield .7; h.pose = null; yield .5; yield* s.say(h, '…집에 가서 직접 빼. 데려다줄 테니까.', 1.8); m.pose('look', 0); yield 1.1;
  s.focus = m; yield m.walk(57 * T, 88); m.alphaTo = 0; yield .7; s.focus = null; yield .5; s.saved = true; s.mutter('그 역장, 아직 저 위 개찰구에 있어. 문을 열게 해야 돼.', 3.2);
}
const term = (s, k, x) => ({ kind: 'term', k, x: x * T, y: ROW * T, on: () => !s.flags.boot && s.player.snake.link?.k !== k, onHook(st, sn) { sfx('spark'); st.fx.sparks(x * T, ROW * T, '#7fe8d6', 14); if (sn.link) st.run(boot(st)); else { sn.link = this; st.prop('t' + k).n = 'term1'; st.mutter('물었다. 저쪽 단자까지 끌고 가면 되겠다.'); } } });

export default {
  id: 'stairs', theme: 'hall', floor: A, rows: p.rows, start: [3.4, A], band: 99,
  ramps: [{ x0: 44 * T, y0: B * T, x1: 58 * T, y1: A * T }, { x0: 6 * T, y0: B * T, x1: 20 * T, y1: C * T }, { x0: 44 * T, y0: D * T, x1: 58 * T, y1: C * T }],
  signs: [['plateUp', 9, B + 2], ['plateUp', 27, C + 2], ['plateUp', 20.6, D + 2], ['plateGate', 27.6, 6], ['plateGate', 11, 6], ['memorial', 12.4, D - 5.6], ['linemap', 47, C + 3.4], ['poster2', 31, B - 5.6], ['poster0', 21, A - 5.6]],
  props: [['lost0', 29, A], ['lost1', 36, A], ['lost2', 52, A], ['vending', 14.6, A], ['hydrant', 40, A], ['lost2', 27.6, B], ['lost0', 34, B], ['hydrant', 39.4, B], ['mon0', 31.4, C - 2.7, { id: 'mon' }], ['console0', 32, C, { id: 'con' }], ['term0', TA - .8, ROW + .9, { id: 'tA' }], ['term0', TB - .8, ROW + .9, { id: 'tB' }], ['hydrant', 51, C], ['flowers', 12.9, D], ['lost1', 30.6, D], ['lost0', 24, D]],
  lamps: [[6, B + 2, 1], [20, B + 2, 1], [33, B + 2, .5], [60, B + 2, 1], [24, C + 2, 1], [36, C + 2, 1], [60, C + 2, .4], [29, D + 2, .6], [48.6, D + 2, 0, 'cctv'], [51, 6, 1], [5, 8, 1], [21, 6, 1], [37, 6, .6]],
  shutters: [['b0', 21, C + 2, B - 1, true], ['b1', 40, C + 2, B - 1, true]], arenas: [{ x0: 21, x1: 40, floor: B, L: 'b0', R: 'b1', waves: [[['g', 31]], [['g', 25], ['z', 37.6]]] }],
  squads: [{ x0: 24, x1: 57, row: A, home: 44, dir: -1 }, { x0: 21, x1: 57, row: C, home: 52, delay: 1 }, { x0: 21, x1: 43, row: D, home: 27, dir: 1 }, { x0: 21, x1: 43, row: D, home: 37, dir: -1, delay: 1.4 }],
  foes: [['g', 33, A, -1], ['z', 41, D, -1]], cps: [[5.6, A], [42, B], [22.4, C], [42.4, D]],
  hints: [{ x: TA, y: C - 4.6, f: C, label: '단자에 케우스를 물린다', kb: '{hook}', pad: 'RB', touch: '케우스', far: 2.2, when: s => !s.flags.boot && !s.player.snake.link }],
  uses: [{ x: 15.6, y: D, r: 2.4, h: 6.55, label: '게시판을 본다', act: s => s.run(board(s)) }],
  setup(s) { s.hooks.push(term(s, 'A', TA), term(s, 'B', TB)); if (s.flags.boot) { for (const k of ['A', 'B']) s.prop('t' + k).n = 'term1'; s.prop('con').n = 'console1'; s.light('cctv', 1); } },
  *enter(s) { if (s.flags.tape === 1) return yield* back(s); s.fadeTo = 0; yield .5; s.once('below', () => s.radio(['h', '개찰구 바로 밑이야. 사고 난 데가 여기였지.', 1.8], ['r', '…어.', 2.2])); },
  tick(s) {
    const h = s.player; if (s.cutscene) return; if (h.foot < (D + 1) * T && h.cx < 1.8 * T) s.leave('gates');
    if (!s.flags.boot && h.foot < (C + 1) * T && h.foot > (D + 2) * T && h.cx > 54 * T) { h.x = 54 * T - h.w / 2; h.vx = Math.min(0, h.vx); s.once('dark', () => s.mutter('위층은 불이 나갔다. 방재실 회로부터 이어야겠어.', 2.6)); }
  },
  under(ctx, cam, s) {                                              // 회로가 끊긴 동안 위층은 캄캄하다. 왼쪽 통로 끝은 어둠 속으로 이어진다
    for (let i = 0; i < 6; i++) { ctx.globalAlpha = .85 - i * .15; ctx.fillStyle = '#04070c'; ctx.fillRect(i * 12 - cam.x, 8 * T - cam.y, 12, 7 * T); } ctx.globalAlpha = 1;
    if (s.flags.boot) return; const y = (D - 9) * T - cam.y; ctx.fillStyle = 'rgba(4,7,12,.82)'; ctx.fillRect(-cam.x, y, (W - 1) * T, (D + 2) * T - cam.y - y); ctx.fillRect(44 * T - cam.x, (D + 2) * T - cam.y, 18 * T, 5 * T);
  },
};
