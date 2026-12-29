// ④ 수확 열차. 달리는 객차를 건너 앞칸으로 간다. 경고종을 울리면 앞쪽 선로에 아직 한 사람이 남아 있는 것이 보인다
import { CAVE, GOLD, T, aside, clamp, crew, dash, ease, put, steps } from './common.js';
import { Plan } from '../plan.js';
import { drawCar, layout } from '../../game/harvester.js';
import { drawChar, drawProp, glow, propSize } from '../../core/assets.js';
import { U, view } from '../../core/view.js';
import { sfx } from '../../core/audio.js';

const W = 192, H = 19, F = 14, FY = F * T, RAIL = FY + 84 / U, KINDS = ['flat', 'hop', 'flat', 'hop', 'hop', 'flat', 'hop'], X0 = 6, at = i => X0 + 16 * i, ENG = at(7), BELL = at(5) + 6.2, BRAKE = ENG + 9.4, RING = [(ENG + 17.4) * T, 74];
const SET = 152 * T, LAD = SET + 17.4 * T, TOP = RAIL - 128;          // 앞쪽 선로: 사다리의 자리, 통로에서 발을 딛는 높이
const FAST = 430, SLOW = 150, p = new Plan(W, H);
KINDS.forEach((k, i) => p.box(at(i), k === 'hop' ? F - 3 : F, at(i) + 13, F + 1, 'D')); p.box(ENG, F, ENG + 15, F + 1, 'D').box(ENG + 13, F - 2, ENG + 14, F - 1, 'D');

/** 풀려 내려온 벨트 끝에서 뒷칸으로 떨어진다. 벨트는 뒤로 멀어진다 */
function* arrive(s) {
  const h = s.player; h.place(at(0) * T + 96, FY - 178); h.face = 1; s.focus = { x: at(0) * T + 150, foot: FY - 20 }; s.snap(); s.belt = { x: h.cx + 6, y: FY - 150, v: 0 }; h.pose = ['swing', 1]; s.fade = 1; s.fadeTo = 0; sfx('train', .9); let was = s.t; const hold = s.t; while (s.t - hold < .55) { h.x = at(0) * T + 96 - h.w / 2; h.y = FY - 178 - h.h + 30 * (s.t - hold); h.vy = 0; yield .008; }
  h.pose = ['fall', 0]; s.belt.v = -FAST; h.vx = -70; yield () => h.ground; h.vx = -90; h.pose = ['down', 0]; sfx('thud'); s.shake(3); s.fx.dust(h.cx - 10, FY); s.fx.dust(h.cx + 10, FY); yield .55; h.pose = ['land', 1]; yield .3; h.pose = null; yield .4; yield* s.say(h, '뒤칸이네. …앞까지 가야 해.', 1.3); s.focus = null; s.flags.on = 1; s.saved = true;
}
/** 경고종. 선로 앞쪽의 작업자들이 옆 통로로 뛰고, 먼저 올라간 두 사람은 사다리를 거두지 않는다 */
function* warn(s) {
  const h = s.player, b = s.prop('bell'), ring = () => { b.n = 'frBell2'; sfx('toll'); }; h.auto = { x: (BELL - 1.2) * T, v: 90 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .25; h.pose = ['use', 1]; ring(); s.bells = 1; yield 1; yield 1.1; s.fadeTo = 1; yield .55;
  const [a, c, d] = s.gang; s.cut = { t: s.t }; s.focus = { x: SET + 11.6 * T, foot: RAIL + 18 }; s.snap(); s.fadeTo = 0; a.pose('stand1', -1, 4); c.pose('stand2', -1, 4); yield .9; sfx('toll', .5); yield .3; for (const q of [a, c]) { q.face = -1; q.pose('stand' + q.k, -1, 9); } yield .55; aside(s, up(s, a, 0, 14)); yield .22; aside(s, up(s, c, .5, -14)); yield .5; dash(d, SET + 15 * T, 58); sfx('step', .7); yield () => s.topped >= 2; yield .5; sfx('horn', .35); yield 1.7;
  s.fadeTo = 1; yield .5; s.cut = null; s.focus = null; h.pose = null; s.snap(); s.fadeTo = 0; s.flags.rung = 1; s.bounds = null; s.saved = true; yield .5; yield* s.say(h, '한 사람이 아직 못 올라왔어.', 1.2);
}
/** 사다리까지 뛰어가 올라간 다음, 돌아서서 아래로 손을 내민다 */
function* up(s, a, wait, dx) { const go = dash(a, LAD + 4, 150); yield go; yield wait; a.face = 1; a.pose('climb' + a.k, -1, 9); a.x = LAD; let was = s.t; while (a.y > TOP + 4) { a.y -= (s.t - was) * 104; was = s.t; yield .008; } a.y = TOP; a.x = LAD + dx; a.face = -1; a.pose('reach' + a.k, 0); yield .16; a.pose('reach' + a.k, 1); yield .16; a.pose('reach' + a.k, 2); s.topped = (s.topped || 0) + 1; }
/** 비상제동. 바퀴에 불꽃이 튀고 열차가 실제로 느려진다. 그래도 멈추지는 않는다 */
function* brake(s) {
  const h = s.player, b = s.prop('brake'); h.auto = { x: (BRAKE - .4) * T, v: 90 }; yield () => !h.auto; h.face = 1; h.pose = ['pull', 0]; yield .4; h.pose = ['pull', 1]; b.n = 'hvBrake1'; sfx('lever'); s.shake(5); s.flags.braked = 1; s.brk = s.t; sfx('brake'); s.vTo = SLOW; s.focus = { x: (ENG + 8) * T, foot: RAIL }; yield .5; s.shake(4); yield 1; sfx('brake', .8, .8); s.shake(4); yield 1.1; h.pose = null; s.focus = { x: (ENG + 17) * T, foot: FY - 6 }; s.board = { x: s.cam.x + view.ww + 60 }; yield 1.6; sfx('tick'); yield 1.1;
  yield* s.say(h, '이걸론 못 멈춰. …내가 먼저 가야 해.', 1.5); s.focus = null; s.flags.last = 1; s.saved = true;
}
/** 점검 고리를 물고 열차보다 먼저 앞으로 나간다 */
function* away(s) {
  const h = s.player, r = s.ring; h.vx = h.vy = 0; h.face = 1; s.focus = { x: Math.min(s.cx + view.ww / 2 + 30, (ENG + 16) * T), foot: FY - 6 }; s.on = 1; sfx('clamp'); s.fx.sparks(r.x, r.y, '#ffd9a0', 14, 160); h.pose = ['swing', 0]; let v = 0, was = s.t, x = h.cx, y = h.foot, t0 = s.t; sfx('dash');
  while (h.cx < s.cam.x + view.ww + 90) { const dt = s.t - was, k = ease(clamp((s.t - t0) / .45)); was = s.t; v = Math.min(560, v + 820 * dt); r.x += v * dt; h.x = x + (r.x - 40 * (1 - k) - 10 - x) * k - h.w / 2; h.y = y + (r.y + 74 - y) * k - h.h; h.vy = 0; h.pose = ['swing', v > 300 ? 2 : 1]; if (Math.random() < .25) s.fx.sparks(r.x, r.y - 8, '#ffd9a0', 2, 90); yield .008; } s.fadeTo = 1; sfx('gust', .7); h.hide = true; yield .7; s.leave('vault'); yield 9;
}

export const train = {
  id: 'train', theme: 'dawn', skin: 'farm', amb: 'rail', floor: F, rows: p.rows, start: [at(0) + 5, F], air: { ...CAVE, lights: false }, ...GOLD,
  props: [['frSack3', at(0) + 1.2, F], ['frHay1', at(0) + 10.4, F], ['frHay1', at(2) + 10.6, F], ['frSack1', at(2) + 1, F], ['frHay2', at(5) + .4, F], ['frBell0', BELL, F, { id: 'bell' }], ['frSack3', at(5) + 10, F], ['hvBrake0', BRAKE, F, { id: 'brake', glow: [20, 6, 30, '#e0463a', .7] }]],
  cps: [[at(2) + 2, F], [at(5) + 8.6, F], [ENG + 1.6, F]],
  foes: [['m', at(1) + 6, F - 9, -1], ['f', at(1) + 10, F - 3, -1], ['o', at(2) + 5, F, -1], ['o', at(2) + 7.2, F, -1], ['o', at(2) + 9.4, F, -1], ['h', at(3) + 10, F - 3, -1], ['f', at(3) + 6, F - 3, -1], ['m', at(4) + 3, F - 10, -1], ['h', at(4) + 7, F - 3, -1], ['m', at(4) + 11, F - 9, -1], ['o', at(6) + 4, F - 3, -1], ['o', at(6) + 6.2, F - 3, -1], ['f', at(6) + 10.6, F - 3, -1]],
  uses: [{ x: BELL + .4, y: F, r: 1.8, h: 7.6, label: '경고종을 울린다', when: s => !s.flags.rung, act: s => s.run(warn(s)) }, { x: BRAKE + .4, y: F, r: 2, h: 7, label: '비상제동을 건다', when: s => s.flags.rung && !s.flags.braked, act: s => s.run(brake(s)) }],
  hints: [{ x: ENG + 11, y: 4.2, label: '점검 고리에 케우스를 건다', kb: '우클릭 / V', pad: 'RB', touch: '케우스', far: 4, when: s => s.flags.last }],
  mark: s => { const x = s.player.cx / T; return !s.flags.rung ? x > at(4) + 6 ? [BELL + .7, F - 6] : null : !s.flags.braked ? x > at(6) + 4 ? [BRAKE + .8, F - 4.6] : null : s.flags.last ? [RING[0] / T, 3.2] : null; },
  setup(s) {
    if (!s.flags.rung) s.bounds = [0, (at(5) + 14) * T];                    // 종을 울리기 전에는 다음 칸으로 건너가지 못한다
    s.v = s.vTo = s.flags.braked ? SLOW : FAST; s.turn = 0; s.ring = { x: RING[0], y: RING[1] }; if (s.flags.braked) { s.flags.last = 1; s.prop('brake').n = 'hvBrake1'; } if (s.cp < 0 && s.flags.on) s.player.place((at(0) + 5) * T, FY);
    s.gang = [crew(s, 1, 0, 0, 1), crew(s, 2, 0, 0, -1), crew(s, 3, 0, 0, 1)]; [[5.6, 1], [7.4, 2], [-2.4, 3]].forEach(([x], i) => { const a = s.gang[i]; a.x = SET + x * T; a.y = RAIL; }); s.gang[2].pose('stand3', -1, 4);
    s.hooks.push({ kind: 'rail', thru: 1, get x() { return s.ring.x; }, get y() { return s.ring.y; }, on: () => !!s.flags.last && !s.on, onHook: () => { s.run(away(s)); return 'ring'; } });
  },
  *enter(s) { if (s.flags.on || s.cp >= 0) { s.fadeTo = 0; yield .2; return; } yield* arrive(s); },
  tick(s, dt) {
    steps(s, dt); const h = s.player; if (!s.flags.rung && !s.cutscene && !h.dead && h.ground && h.cx > (BELL + 3.2) * T) s.run(warn(s));          // 지나치면 돌아서서 울린다
    s.v += clamp(s.vTo - s.v, -dt * 105, dt * 105); if (!s.cut) { s.turn += s.v * dt; s.back.run += s.v * U * dt; } if (s.belt) { s.belt.x += s.belt.v * dt; if (s.belt.x < -80) s.belt = null; } if (s.board) { s.board.x -= s.v * dt; if (s.board.x < s.cam.x - 200) s.board = null; }
    if (s.t - (s.ck || 0) > 330 / s.v * .84) { s.ck = s.t; if (!s.cut) sfx('clack', .5); if (!s.cutscene) s.shake(.6); } if (s.bells && !s.cut) { const b = s.prop('bell'), on = 1 + Math.floor(s.t * 2.4) % 2; if (s.flags.rung && s.t - (s.off ??= s.t) > 3) { s.bells = 0; b.n = 'frBell0'; b.glow = null; } else { b.n = 'frBell' + on; b.glow = [on === 1 ? 5 : 22, 28, 34, '#e0463a', .9]; } }
    if (s.brk && s.v > SLOW + 4 || s.brk && s.t - s.brk < 1) for (let i = 0; i < 6; i++) if (Math.random() < dt * 80) { const x = ENG * T - i * 16 * T * (i > 3) + [46, 88, 246, 288, 200, 60][i] / U, y = RAIL - 2; s.fx.p.push({ x, y, vx: -120 - Math.random() * 300, vy: -20 - Math.random() * 150, g: 420, l: .25 + Math.random() * .45, c: ['#ffb84a', '#fff3b8', '#ff7e36'][i % 3], z: 1 + i % 2, tail: 1 }); }
    if (h.foot > RAIL - 6 && !h.dead && !s.cutscene) { s.fx.sparks(h.cx, RAIL - 6, '#ffb84a', 16, 200); h.damage(10, 0, s, true); if (!h.dead) s.warp(h.safe.x, h.safe.y); }
  },
  under(ctx, cam, s) { s.cut ? drawSet(ctx, cam, s) : drawRide(ctx, cam, s); },
  fore(ctx, cam, s) {
    if (s.belt) for (let y = s.belt.y - 160; y < s.belt.y; y += 9.33) drawProp(ctx, 'sfBelt', s.belt.x - 8 - cam.x + (s.belt.v ? (s.belt.y - y) * -.12 : 0), y - cam.y);
    if (!s.cut) { const r = s.ring, x = r.x - cam.x, y = r.y - cam.y; ctx.fillStyle = '#0e0b14'; ctx.fillRect(0, 50 - cam.y, view.ww, 5); ctx.fillStyle = '#3a4a4a'; ctx.fillRect(0, 51 - cam.y, view.ww, 2); for (let i = -1; i < 5; i++) { const q = i * 120 - (s.turn + cam.x) % 120; ctx.fillStyle = '#0e0b14'; ctx.fillRect(q, 20 - cam.y, 5, 32); } if (s.flags.last || s.brk) { ctx.fillStyle = '#28313b'; ctx.fillRect(x - 1, 54 - cam.y, 2, y - 14 - 54 + cam.y); ctx.fillStyle = '#7a8494'; ctx.fillRect(x - 6, 50 - cam.y, 12, 6); drawProp(ctx, 'ring', x - 11, y - 16); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 2, 30, '#e6a83a', .7 + .3 * Math.sin(s.t * 5)); ctx.globalCompositeOperation = 'source-over'; } }
    if (s.board) drawProp(ctx, 'hvBoard', s.board.x - cam.x, 52 - cam.y); if (s.on) { const h = s.player; if (!h.hide) h.snake.body(ctx, cam, h.hand(), s.ring, t => Math.sin(t * Math.PI) * Math.sin(s.t * 30) * 2, 1); }
  },
};
const TUN = 300 / U, EVERY = 5600, LONG = 8;
/** 달리는 열차: 뒤로 흘러가는 밀밭과 터널, 그리고 레일 */
function drawRide(ctx, cam, s) {
  const o = s.turn, y = RAIL - cam.y, first = -((o + 2600) % EVERY) + 900; let shade = null;
  for (let x = -((o + cam.x) % 13) - 13, i = Math.floor((o + cam.x) / 13); x < view.ww + 30; x += 13, i++) drawChar(ctx, 'wheat', 'b' + ((i * 7 % 4) + 4) % 4, s.v > 250 ? 0 : 1, x, y + 10 + (i & 1) * 3, 1);
  for (const f of [first, first + EVERY]) if (f < view.ww + 60 && f + TUN * LONG > -20) { shade = 1; for (let i = 0; i < LONG; i++) { const x = f + i * TUN; if (x < view.ww && x + TUN > -4) { drawProp(ctx, 'hvTun', x, y - 220); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x + 110, y - 178, 64, '#c8904a', .7); ctx.globalCompositeOperation = 'source-over'; } } drawProp(ctx, 'hvTun', f + TUN * LONG - 200, y - 220, true); }
  const rw = propSize('hvRail')[0]; for (let x = -((o + cam.x) % rw); x < view.ww; x += rw) drawProp(ctx, 'hvRail', x, y); layout(KINDS, X0 * T).forEach(([k, x], i) => drawCar(ctx, cam, k, x, RAIL, o, !i));
  const e = ENG * T; ctx.globalCompositeOperation = 'lighter'; const X = e + 326 / U - cam.x, Y = y - 112 / U; glow(ctx, X, Y, 60, '#ffd98a', .9); for (let i = 1; i < 7; i++) glow(ctx, X + i * 34, Y + i * 5, 34 + i * 12, '#e0a840', .4 - i * .05); ctx.globalCompositeOperation = 'source-over';
}
/** 앞쪽 선로. 벽의 사다리가 옆 통로로 이어지고, 왼쪽에서 전조등 빛이 다가온다 */
function drawSet(ctx, cam, s) {
  const y = RAIL - cam.y, t = s.t - s.cut.t, k = clamp(t / 7); for (let x = SET - 4 * T; x < SET + 34 * T; x += TUN) drawProp(ctx, 'hvTun', x - cam.x, y - 220); const rw = propSize('hvRail')[0]; for (let x = SET - 4 * T; x < SET + 34 * T; x += rw) drawProp(ctx, 'hvRail', x - cam.x, y);
  put(ctx, cam, 'vtHatch', LAD - 50, TOP + 5); put(ctx, cam, 'vtLadder', LAD - 14.6, RAIL + 1); ctx.globalCompositeOperation = 'lighter'; glow(ctx, LAD - cam.x, TOP - 26 - cam.y, 74, '#e0a840', .6); glow(ctx, 6, y - 34, 90 + k * 150, '#ffd98a', .25 + k * .65); glow(ctx, 0, y - 34, 40 + k * 60, '#fff3c8', k * .9); for (let i = 0; i < 5; i++) glow(ctx, i * 50 * k, y + 2, 40, '#e0a840', k * .5); ctx.globalCompositeOperation = 'source-over';
}
