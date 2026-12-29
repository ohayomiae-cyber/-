// 4번 승강장 대합실. 바깥으로 나가는 출구는 둘인데 모두 잠겨 있다. 다친 동료는 이곳 의자에 남아 무전으로 셔터의 상태를 알려 준다
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';
import { U } from '../../core/view.js';

const W = 76, H = 26, LOW = 21.6, F = 17, SEAT = 32, OUT = 9, p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(0, 5, 70, F - 1, 'h').box(58, F, 70, H - 2, 'h');          // LOW: 승강장으로 내려가는 계단에서 방이 바뀌는 높이
const BEAM = [[5.2, 3.8, 116, .1], [5.2, 3.8, 88, .1], [5.2, 3.8, 60, .11], [5.2, 3.8, 34, .13]];          // 빛줄기 [위쪽 줄, 굵기, 길이, 세기]. 안으로 들어올수록 한 단씩 옅어진다
const pal = s => s.actors.find(a => a.sheet === 'pal');
/** open: 셔터가 모두 올라간 뒤 */
const room = open => ({
  theme: 'hall', floor: F, rows: p.rows, start: [64.2, 21], band: 99, shutters: [['E1', OUT, 5, F - 1, open]],
  ramps: [{ x0: -4 * T, y0: 5 * T, x1: 8 * T, y1: F * T }, { x0: 58 * T, y0: F * T, x1: 70 * T, y1: 25 * T }],
  signs: [['plateOut1', 12.6, 5], ['plateHall', 29.2, 5], ['clock', 38.2, 5], ['platePf', 57.8, 5], ['poster1', 33.4, 8.6], ['poster0', 40.2, 8.6], ['linemap', 49.6, 9], ['shutpanel' + (open ? 2 : 0), 23.8, 9.2, { id: 'panel', glow: [45, 28, 44, open ? '#1f6f54' : '#6a2418', .7] }]],
  props: [['turn' + (open ? 1 : 0), 12.2, F, { gate: -1 }], ['turn' + (open ? 1 : 0), 15.4, F, { gate: -1 }], ['vending', 20.4, F], ['bench', 29.9, F], ['outway' + (open ? 1 : 0), 42.2, F, { id: 'out2', glow: [50, 58, 80, '#24506a', open ? .9 : 0] }], ['hydrant', 53.4, F], ['lost0', 51.6, F]],
  lamps: [[6, 5, open ? 1 : .4], [18, 5, 1], [31, 5, 1], [45, 5, open ? 1 : .6], [56, 5, 1]],
  // 1번 출구의 계단은 화면 밖 길거리까지 이어진다. 셔터가 올라가면 바깥 불빛이 계단을 따라 비쳐 든다
  mid(ctx, cam) { if (!open || cam.x > 9 * T) return; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#24506a'; for (const [top, h, w, a] of BEAM) { ctx.globalAlpha = a; for (let i = 0; i < w * U; i++) ctx.fillRect(i / U - cam.x, top * T + i / U - cam.y, 1 / U, h * T); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; },
  under(ctx, cam) { for (let i = 0; i < 7; i++) { ctx.globalAlpha = Math.min(1, .14 * (i + 1)); ctx.fillStyle = '#04070c'; ctx.fillRect(58 * T - cam.x, (19 + i) * T - cam.y, 13 * T, T); } ctx.globalAlpha = 1; },
});

// ───────── 동료를 앉히고 두 출구를 확인한다 ─────────
const sit = s => { const m = s.addActor('pal', SEAT, F, { face: 1 }); m.pose('seat', -1, 5); s.addProp('maskHang', 30.4, F - .72, { id: 'mask' }); return m; };
function* settle(s) {
  const h = s.player; h.auto = { x: 34 * T, v: 56 }; yield () => !h.auto; yield .3; s.fadeTo = 1; yield .45; h.duo = null; s.pace = null; const m = sit(s); h.place(35 * T, F * T); h.face = -1; s.focus = { x: 33.4 * T, foot: F * T }; s.snap(); yield .4; s.fadeTo = 0; yield .7; yield* s.say(m, '하…. 살겠다.', 1.1);
  yield* s.say(h, '전화가 안 터져. 출구부터 보고 올게.', 1.3); m.pose('seatGrin', 0); yield* s.say(m, '그래. 난 어디 안 가.', 1.2); m.pose('seat', -1, 5); s.focus = null; s.flags.sat = 1; s.saved = true;
}
function* tryOut(s, k) {
  const h = s.player, one = k === 'e1'; h.auto = { x: (one ? 10.6 : 45.3) * T, v: 80 }; yield () => !h.auto; if (one) h.face = -1; h.pose = ['pull', 0]; yield .3; for (let i = 0; i < 2; i++) { h.pose = ['pull', 1]; sfx('clink'); sfx('shutter', .5); s.shake(2); yield .28; h.pose = ['pull', 0]; yield .3; } h.pose = null; s.flags[k] = 1;
  yield* s.say(h, one ? '꿈쩍도 안 해.' : '여기도 안에서 물렸다.', 1.1); if (s.flags.e1 && s.flags.e2) s.wire = [['h', '나가는 문은 이 둘뿐인데. 돌아가서 말해 줘야겠다.', 2]];
}
function* tell(s) {
  const h = s.player, m = pal(s); h.auto = { x: 35 * T, v: 90 }; yield () => !h.auto; h.face = -1; if (s.flags.told) { yield* s.say(m, '빨리 갔다 와. 여기 은근히 춥다.', 1.2); return; }
  yield* s.say(m, '둘 다 잠겼지?', 1); m.face = -1; s.focus = { x: 28 * T, foot: 15 * T }; yield .6; yield* s.say(m, '저기 표시반도 전부 빨간불이야. 역 안쪽까지 다 내려왔어.', 1.7); s.focus = null; m.face = 1; yield* s.say(h, '여는 방법은.', .9);
  yield* s.say(m, '중앙 개찰구에 비상 개방 레버가 있을 거야. 그거 하나면 셔터가 한꺼번에 올라가.', 1.9); yield* s.say(h, '승강장 지나서 가야겠네.', 1.1); m.pose('give', 0); yield .4; yield* s.say(m, '이거 가져가. 셔터 움직이는 거 보이면 불러 줄게.', 1.5); h.pose = ['use', 0]; yield .3; sfx('pick'); m.pose('seat', -1, 5); h.pose = null; yield .3;
  yield* s.say(h, '졸지 말고 있어.', 1); m.pose('seatGrin', 0); yield* s.say(m, '이 다리로 잠이 오겠냐.', 1.2); m.pose('radio', 1); s.flags.told = 1; s.saved = true;
}
export const hall = {
  ...room(false), id: 'hall',
  uses: [
    { x: 11, y: F, r: 1.8, label: '1번 출구 셔터를 들어 올린다', when: s => s.flags.sat && !s.flags.e1, act: s => s.run(tryOut(s, 'e1')) }, { x: 45.3, y: F, r: 2.2, h: 6.8, label: '2번 출구 셔터를 들어 올린다', when: s => s.flags.sat && !s.flags.e2, act: s => s.run(tryOut(s, 'e2')) },
    { x: 34, y: F, r: 2, label: '동료와 이야기한다', when: s => s.flags.told || s.flags.e1 && s.flags.e2, act: s => s.run(tell(s)) }],
  mark: s => { const f = s.flags; if (!f.sat) return [33.6, 12.4]; if (f.told) return [63, 15.4]; if (f.e1 && f.e2) return [33.4, 12.4]; const l = !f.e1, r = !f.e2; return l && (!r || s.player.cx < 28 * T) ? [11, 9.6] : r ? [45.3, 9.2] : [11, 9.6]; },
  setup(s) { if (s.flags.sat) { sit(s).pose(s.flags.told ? 'radio' : 'seat', s.flags.told ? 1 : -1, 5); s.player.place(36 * T, F * T); s.player.face = -1; } else { s.player.duo = 'aid'; s.pace = 60; s.player.startClimb(61 * T, 19 * T, -1, 14.5, 16 / 3, 6); } },
  *enter(s) { s.fadeTo = 0; if (!s.flags.sat) s.once('up', () => { s.wire = [['h', '거의 다 왔어. 저기 의자.', 1.8]]; }); },
  tick(s) {
    const h = s.player, f = s.flags; if (s.cutscene) return; if (!f.sat && h.cx < 38 * T) { s.wire = []; return s.run(settle(s)); }
    if (h.foot > LOW * T && h.cx > 63 * T && f.sat) { if (f.told) { s.fadeTo = 1; s.leave('platform', { hall: 1 }); } else { h.x -= 3; h.vx = 0; s.once('no', () => s.mutter('아래는 셔터에 막혔다. 바깥으로 나가는 출구부터 보자.')); } }
  },
};

// ───────── 야누스를 쓰러뜨리고 돌아온 대합실 ─────────
function* found(s) {
  const h = s.player, m = pal(s), r = s.prop('radio'); h.vx = 0; s.wire = []; s.focus = { x: 34.6 * T, foot: F * T }; yield 2.6; h.auto = { x: 36.6 * T, v: 162 }; yield () => !h.auto; h.face = -1; yield .3; yield* s.say(h, '야.', .7); yield .9; h.pose = ['down', 0]; yield .5; yield* s.say(h, '…야. 내 말 들려?', 1.2); yield 1.2;
  s.quiet = 1; r.n = 'wradio0'; r.glow = null; sfx('pick'); yield 1.6; yield* s.say(h, '숨은 쉰다.', 1.1); yield* s.say(h, '업힌다. 가만있어.', 1.2); s.fadeTo = 1; yield .5; m.gone = true; s.props = s.props.filter(q => q.id !== 'mask'); h.place(33.6 * T, F * T); h.face = -1; h.duo = 'carry'; h.pose = ['lift', 0]; s.snap(); yield .5; s.fadeTo = 0; yield .7; h.pose = ['lift', 1]; yield .3; h.pose = ['lift', 2]; sfx('step'); yield .28; h.pose = null; yield .6;
  s.pace = 68; s.focus = null; s.flags.carry = 1; s.saved = true; s.wire = [['h', '문 다 열렸어. 네 말대로 레버 하나면 되더라.', 2.4], ['h', '…듣고 있는 거 알아.', 2.4]];
}
function* out(s) {
  const h = s.player, off = (l, t) => setLater(s, t, () => { l.on = 0; sfx('tick'); }), L = [...s.lights].sort((a, b) => b.x - a.x), last = L.pop(); s.wire = []; s.aside = null; h.auto = { x: 8 * T + 6, v: 60 }; s.focus = { x: 4 * T, foot: 14.6 * T }; sfx('bell'); yield () => !h.auto;
  h.startClimb(8 * T, F * T, -1, 14.5); L.forEach((l, i) => off(l, i < 3 ? 1.6 + i * .5 : 5.2)); yield 1.2; const c = s.announce('금일 열차 운행이 종료되었습니다.', 4.4); yield* c;          // 한 칸씩 끝까지 오른다. 등 뒤의 불이 하나씩 꺼진다
  yield () => h.cx < -30; h.hide = true; yield .9; last.on = 0; sfx('tick'); yield 1.1; s.fadeTo = 1; yield .9; s.done = true; yield 1e9;                                                      // 바깥으로 나가 보이지 않게 된 다음에 마지막 불이 꺼진다
}
const setLater = (s, t, f) => (s.later ??= []).push([s.t + t, f]);
export const hallBack = {
  ...room(true), id: 'hallBack', mark: s => s.flags.carry ? [11, 9.6] : null,
  setup(s) {
    if (!s.flags.carry) for (const [i, [x, to]] of [[24, 2], [50, 46], [17, 2]].entries()) { const a = s.addActor('soul', x, F, { walkAnim: 'walk' + i, anim: 'stand' + i, alpha: .9 }); a.walk(to * T, 40); a.home = 1; } s.player.face = -1; if (s.flags.carry) { s.player.place(33 * T, F * T); s.player.duo = 'carry'; s.pace = 68; s.quiet = 1; s.addProp('wradio0', 35.6, F, { id: 'radio' }); return; }
    const m = s.addActor('pal', 33.2, F, { face: 1 }); m.pose('lie', -1, 1.1); s.addProp('wradio1', 35.8, F, { id: 'radio', glow: [8, 3, 22, '#2f9a6a', .9] }); s.addProp('maskHang', 30.4, F - .72, { id: 'mask' });
  },
  *enter(s) { s.fadeTo = 0; },
  tick(s, dt) {
    const h = s.player, r = s.prop('radio'); for (const q of s.later || []) if (s.t > q[0]) { q[1](); q[0] = 1e9; } for (const a of s.actors) if (a.home && a.to === null) a.alphaTo = 0;
    if (!s.quiet) { s.ct = (s.ct ?? .6) - dt; const on = s.ct > 1.15; r.n = 'wradio' + (on ? 1 : 0); if (r.glow) r.glow[4] = on ? .9 : .1; if (s.ct < 0) { s.ct = 1.6; sfx('call', Math.max(.12, 1 - Math.abs(h.cx - r.x) / 460)); } }          // 바닥에 떨어진 무전기에서 주인공의 호출음이 울린다
    if (s.cutscene) return; if (!s.flags.carry && h.cx < 41 * T) return s.run(found(s)); if (s.flags.carry && h.cx < 10.6 * T) return s.run(out(s)); if (h.foot > LOW * T && h.cx > 64.6 * T) { h.x -= 2; h.vx = 0; }
  },
};
