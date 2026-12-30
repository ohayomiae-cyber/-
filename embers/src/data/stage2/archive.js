// ⑤ 기록 보관실. 이동식 서가를 케우스로 당겨 길을 열고, 지하 1번 침대가 언제부터 그렇게 누워 있었는지를 읽는다
import { F, T, BAND, corridor, mine, show } from './common.js';
import { goldTube } from '../../game/hospital.js';
import { glow } from '../../core/assets.js';
import { sfx } from '../../core/audio.js';

const W = 92, MOV = [16, 40], DESK = 60, EL = 78, p = corridor(W);
/** 이동식 서가 하나. 길을 막고 있다가 손잡이를 물어 당기면 옆 서가 앞으로 굴러간다 */
function mover(s, i, open) {
  const x = MOV[i], q = s.addProp('mover', x, F, { id: 'mv' + i, i, k: open ? 1 : 0, open }); const wall = on => { for (let y = 8; y < F; y++) for (let c = 0; c < 3; c++) s.map.set(x + c, y, on ? 'S' : ':'); }; q.x0 = q.x; if (open) q.x += 3.6 * T; else wall(true);
  s.hooks.push({ kind: 'shelf', thru: true, x: q.x0 + 24, y: q.y + 78, on: () => !q.open, onHook: st => { q.open = true; q.t = 0; sfx('lever'); st.shake(2); st.fx.sparks(q.x0 + 24, q.y + 78, '#ffd9a0', 12); st.flags['mv' + i] = 1; st.later = [.35, () => wall(false)]; } }); return q;
}
/** 어제의 기록 밑에서 점점 낡은 종이가 나온다. 맨 밑이 처음 숨이 멎은 밤이다 */
function* dig(s) {
  const h = s.player; h.auto = { x: (DESK + 1.6) * T, v: 80 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; sfx('pick'); yield .5; h.pose = ['idle', 0]; yield* s.say(h, '지하 1번 침대…. 이거다.', 1.2);
  yield* show(s, 'docRecord', 6); yield* s.say(h, '어제도 변화 없음. 그제도 변화 없음.', 1.5); yield* show(s, 'docRecord2', 4); yield* s.say(h, '몇 년 전 것도 똑같아.', 1.4); yield* show(s, 'docRecord3', 4); yield* s.say(h, '…종이가 다 삭았는데. 대체 언제부터 누워 있던 거야.', 1.9);
  yield* show(s, 'docLog1', 3); yield* show(s, 'docLog2', 4);
  s.photo = { n: 'night0', t: 0 }; s.hush = 1; for (let i = 0; i < 5; i++) { s.photo.n = 'night1'; sfx(i % 2 ? 'breathIn' : 'breathOut', .9); yield .45; s.photo.n = 'night0'; yield .55; }                                                    // 등 하나만 켜 두고 손으로 숨을 불어넣는다
  yield* show(s, 'docLog3', 6); s.photo = { n: 'grip0', t: 0 }; yield 3.6; yield* show(s, 'docDeath', 5); yield* s.say(h, '사망 시각이 비어 있어.', 1.5); yield* s.say(h, '이 사람, 아주 오래전에 이미 떠난 거야.', 1.8); yield* s.say(h, '…그걸 못 받아들이고 여태 붙잡고 있는 거고.', 2);
  s.photo = null; yield .8; h.pose = null; yield* s.say(h, '그래도 위에 있는 사람들은 아직 살아 있어. 가서 말해 보자.', 2); s.focus = { x: (EL + 2.7) * T, foot: F * T }; yield .6; s.prop('elev').glow = [44, 50, 70, '#a8842e', .8]; sfx('green'); yield 1; s.focus = null; s.flags.dug = 1; s.saved = true;
}
export default {
  id: 'archive', parts: [['pull', 84, F]], theme: 'ward', skin: 'y', amb: 'ward', floor: F, rows: p.rows, band: BAND, aura: '#2a4448', pool: '#46685e', start: [3.4, F],
  props: [['swingO1', .8, F], ['shelf0', 7.6, F], ['shelf1', 19.8, F], ['shelf0', 24.6, F], ['shelf2', 29.4, F], ['crates', 33, F], ['shelf1', 43.8, F], ['shelf0', 48.6, F], ['archdesk', DESK, F, { id: 'desk', glow: [76, 6, 60, '#b98f2e', .9] }], ['cork', DESK + .6, 12.4], ['shelf2', 67.4, F], ['shelf1', 70.8, F], ['signPlant', EL - 6.4, 9.2], ['elev0', EL, F, { id: 'elev' }]],
  lamps: [[9, 8, 1], [25, 8, .6], [36, 8, 1], [51, 8, .6], [63, 8, 1, 'd'], [EL + 2.7, 8, 1]], cps: [[56.6, F]], foes: [['c', 31, F]],
  hints: [{ x: 12, y: 9.6, far: 6, label: '서가 손잡이를 케우스로 당긴다', kb: '{hook}', pad: 'RB', touch: '케우스', when: s => !s.flags.mv0 }],
  uses: [{ x: DESK + 2, y: F, r: 2.4, label: '지하 1번 침대의 기록을 꺼낸다', when: s => !s.flags.dug, act: s => s.run(dig(s)) },
    { x: EL + 2.7, y: F, r: 2, label: '환자용 승강기를 탄다', when: s => s.flags.dug, act: s => s.run((function* () { const h = s.player; h.auto = { x: (EL + 2.7) * T, v: 80 }; yield () => !h.auto; s.prop('elev').n = 'elev1'; sfx('doors'); yield .7; s.fadeTo = 1; sfx('lift'); yield .8; s.leave('plant'); yield 9; })()) }],
  mark: s => s.flags.dug ? null : s.player.cx > 50 * T ? [DESK + 2, 9.6] : null,
  setup(s) { mine(s); s.flags.pulse = 49; for (const i of [0, 1]) mover(s, i, !!s.flags['mv' + i] || s.cp >= 0); if (s.cp >= 0) s.foes = []; if (s.flags.dug) s.prop('elev').glow = [44, 50, 70, '#a8842e', .8]; },
  *enter(s) { s.fadeTo = 0; if (s.cp >= 0 || s.again) { yield .2; return; } const h = s.player; h.auto = { x: 5.4 * T, v: 90 }; yield () => !h.auto; yield* s.say(h, '기록 보관실이네. 지하 1번이 누군지는 알고 가자.', 1.8); },
  mid(ctx, cam, s) { for (const y of [4, 8, 12]) goldTube(ctx, cam, [[0, F * T - y], [W * T, F * T - y]], s.hearts[0].ph, 1); },
  fore(ctx, cam, s) { for (const q of s.props) if (q.n === 'mover' && !q.open) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, q.x + 24 - cam.x, q.y + 78 - cam.y, 34, '#b98f2e', .55 + Math.sin(s.t * 3) * .15); ctx.globalCompositeOperation = 'source-over'; } },
  tick(s, dt) {
    for (const q of s.props) if (q.n === 'mover' && q.open && q.k < 1) { q.k = Math.min(1, q.k + dt * 1.1); q.x = q.x0 + (1 - (1 - q.k) ** 2) * 3.6 * T; if ((q.t += dt) > .14) { q.t = 0; sfx('roll'); s.fx.dust(q.x + 8, F * T); } if (q.k === 1) { sfx('land'); s.shake(2); } }
    if (s.later && (s.later[0] -= dt) <= 0) { s.later[1](); s.later = null; } const h = s.player, x = h.cx / T; if (s.cutscene) return; if (x > EL - .6 && !s.flags.dug) { h.x -= 2; h.vx = 0; s.once('wait', () => s.mutter('기록부터 보고 내려가자.', 1.8)); }
  },
};
