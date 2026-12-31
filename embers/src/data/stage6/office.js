// ③ 야간 하역 사무소. 교대표와 근무 일지에서, 밤 근무를 서는 사람이 하나뿐이고 그가 배에서 내린 자들의 부탁으로 주인공을 기다린다는 것을 안다
import { F, H, NIGHT, Plan, T, clamp, steps } from './common.js';
import { show } from '../stage2/common.js';
import { drawEye, shineEye, toward } from '../../game/gaze.js';
import { sfx } from '../../core/audio.js';

const W = 60, TOP = 8, EYES = [[11.6, 11.2], [28.4, 10.6], [38.5, 11.2], [50.4, 10.6]];          // EYES: 벽에 붙은 눈 상자 [칸, 줄]
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, TOP, W - 1, F - 1, ':').box(W - 1, F - 4, W - 1, F - 1, ':');

/** 교대표 */
function* roster(s) { const h = s.player; h.vx = 0; h.pose = ['use', 0]; yield* show(s, 'yRoster', 2.6); yield* s.say(h, '낮에는 이름이 다 다른데… 밤은 전부 한 사람이야.', 1.8); s.photo = null; h.pose = null; yield .2; s.flags.rost = 1; }
/** 야간 근무 일지. 두 쪽을 읽고 나면 벽의 눈들이 한꺼번에 뜬다 */
function* log(s) {
  const h = s.player; h.vx = 0; h.auto = { x: 23 * T, v: 80 }; yield () => !h.auto; h.face = 1; yield .1; h.pose = ['use', 0]; yield* show(s, 'yLog1', 4.4); yield* s.say(h, '지팡이와 함께 떨어진 남자. …나잖아.', 1.7); yield* show(s, 'yLog2', 4.4); yield* s.say(h, '날 붙잡으면 교대가 온다고 믿고, 여길 지키고 있는 거야.', 2); s.photo = null; h.pose = null; yield .5;
  s.eyes.forEach(e => { e.wide = 1; }); sfx('gaze'); sfx('still'); yield 1; h.face = -1; yield .35; h.face = 1; yield .5; yield* s.say(h, '……언제부터 보고 있었어.', 1.4); s.eyes.forEach(e => { e.wide = 0; e.shut = 1; }); sfx('hush'); yield .7; s.flags.log6 = 1; s.saved = true;
}
export const office = {
  id: 'office', ...NIGHT, amb: 'room', skin: 'office', band: 14, floor: F, rows: p.rows, start: [3, F], air: { layers: ['shed'], rain: 0 }, parts: [['lens', 41.6, F]],
  props: [['yWindow', 3.2, 12.2, { glow: [50, 24, 90, '#4f7688', .5] }], ['yHang', 8.6, 11.4], ...EYES.map(([x, y]) => ['yEyebox', x, y + 2.2]), ['yRoster', 14.4, 13.2], ['yDesk', 22.6, F, { glow: [15, 7, 74, '#c98a3a', .95] }], ['yStool', 21, F], ['yBunk', 31, F], ['yWindow', 31.6, 12.2, { glow: [50, 24, 90, '#4f7688', .5] }], ['yLocker', 40, F], ['yHang', 44.4, 11.4], ['ySignD', 53, 12.6]],
  lamps: [[19, TOP], [36, TOP], [48, TOP]], cps: [[29.4, F]], foes: [['j', 45, F, -1], ['j', 51, F, -1]],
  uses: [{ x: 17.6, y: F, r: 2.4, h: 9.7, label: '근무 교대표를 본다', when: s => !s.flags.rost, act: s => s.run(roster(s)) }, { x: 24.6, y: F, r: 2, label: '야간 근무 일지를 읽는다', when: s => !s.flags.log6, act: s => s.run(log(s)) }],
  mark: s => s.flags.log6 ? null : s.flags.rost ? [24.6, F - 6.2] : [17.6, 7.6],
  setup(s) { s.eyes = EYES.map(([x, y]) => ({ x: x * T + 13.3, y: y * T + 10, k: 0, want: 0, look: [0, 0] })); if (!s.flags.log6) for (const f of s.foes) f.lead = 1; },
  *enter(s) { s.fadeTo = 0; yield .2; },
  tick(s, dt) {
    steps(s, dt); const h = s.player, x = h.cx / T; if (s.flags.log6) for (const f of s.foes) f.lead = 0;
    // 지나갈 때만 슬그머니 눈을 뜨고 따라 보다가, 마주 보면 감는다
    for (const e of s.eyes) { const d = h.cx - e.x, near = Math.abs(d) < 120, seen = near && Math.sign(-d) === h.face && Math.abs(d) < 84; e.want = e.wide ? 1 : e.shut || seen || !near ? 0 : .5; e.k += clamp(e.want - e.k, -dt * 7, dt * (e.wide ? 9 : 3)); const to = toward(e.x, e.y, h.cx, h.cy - 8, 60); e.look = [e.look[0] + (to[0] - e.look[0]) * Math.min(1, dt * 8), e.look[1] + (to[1] - e.look[1]) * Math.min(1, dt * 8)]; }
    if (s.cutscene || h.dead) return; if (!s.flags.log6 && x > 33) { h.x = 33 * T - h.w / 2; h.vx = Math.min(0, h.vx); if (!(s.askT > s.t)) { s.askT = s.t + 6; s.mutter('책상에 일지가 있었어. 누가 있었는지부터 보자.', 1.6); } } if (x > W - 1.6) s.leave('barn');
  },
  mid(ctx, cam, s) { for (const e of s.eyes) if (e.k > .04) drawEye(ctx, e.x - cam.x, e.y - cam.y, 7, { open: e.k, look: e.look, lock: e.wide ? 1 : 0 }); },
  top(ctx, cam, s) { ctx.globalCompositeOperation = 'lighter'; for (const e of s.eyes) if (e.k > .1) shineEye(ctx, e.x - cam.x, e.y - cam.y, 26, e.wide ? 1 : 0, e.k); ctx.globalCompositeOperation = 'source-over'; },
};
