// ④ 수확 열차. 달리는 객차를 건너 앞칸으로 간다. 경고종을 울리면 앞쪽 선로에 아직 한 사람이 남아 있는 것이 보인다
import { CAVE, GOLD, T, aside, clamp, crew, dash, ease, steps } from './common.js';
import { FY as YF, L as YX0, LAD as YL, MOUTH, POST, R as YX1, TOP as YT, yard } from './yard.js';
import { Plan } from '../plan.js';
import { WIND, drawCar, layout } from '../../game/harvester.js';
import { drawChar, drawProp, glow, propSize } from '../../core/assets.js';
import { U, view } from '../../core/view.js';
import { sfx } from '../../core/audio.js';

const W = 192, H = 19, F = 14, FY = F * T, RAIL = FY + 84 / U, KINDS = ['flat', 'hop', 'flat', 'hop', 'hop', 'flat', 'hop'], X0 = 6, at = i => X0 + 16 * i, ENG = at(7), BELL = at(5) + 6.2, BRAKE = ENG + 9.4, RING = [(ENG + 17.4) * T, 74];
const X1 = 150 * T, Y1 = RAIL - 22 - YF, GY = Y1 + YF, LAD = X1 + YL, TOP = Y1 + YT;          // 열차가 가는 곳(종자 보관고)을 비출 때 그 방이 놓이는 자리, 바닥, 사다리, 통로에서 발을 딛는 높이
const FAST = 430, SLOW = 150, p = new Plan(W, H);
KINDS.forEach((k, i) => p.box(at(i), k === 'hop' ? F - 3 : F, at(i) + 13, F + 1, 'D')); p.box(ENG, F, ENG + 15, F + 1, 'D').box(ENG + 13, F - 2, ENG + 14, F - 1, 'D');

/** 풀려 내려온 벨트 끝에서 뒷칸으로 떨어진다. 벨트는 뒤로 멀어진다 */
function* arrive(s) {
  const h = s.player; h.place(at(0) * T + 96, FY - 178); h.face = 1; s.focus = { x: at(0) * T + 150, foot: FY - 20 }; s.snap(); s.belt = { x: h.cx + 6, y: FY - 150, v: 0 }; h.pose = ['swing', 1]; s.fade = 1; s.fadeTo = 0; sfx('train', .9); let was = s.t; const hold = s.t; while (s.t - hold < .55) { h.x = at(0) * T + 96 - h.w / 2; h.y = FY - 178 - h.h + 30 * (s.t - hold); h.vy = 0; yield .008; }
  h.pose = ['fall', 0]; s.belt.v = -FAST; h.vx = -70; yield () => h.ground; h.vx = -90; h.pose = ['down', 0]; sfx('thud'); s.shake(3); s.fx.dust(h.cx - 10, FY); s.fx.dust(h.cx + 10, FY); yield .55; h.pose = ['land', 1]; yield .3; h.pose = null; yield .4; yield* s.say(h, '뒤칸이네. …앞까지 가야 해.', 1.3); s.focus = null; s.flags.on = 1; s.saved = true;
}
/** 경고종. 열차가 가는 곳, 종자 보관고를 비춘다. 선로에서 일하던 사람들이 사다리로 뛰고, 지친 한 사람만 아래에 남는다. 분기기 옆의 데메테르는 불러도 움직이지 않는다 */
function* warn(s) {
  const h = s.player, b = s.prop('bell'), ring = () => { b.n = 'frBell2'; sfx('toll'); }; s.aside = null; h.auto = { x: (BELL - 1.2) * T, v: 90 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .25; h.pose = ['use', 1]; ring(); s.bells = 1; yield 1.7; s.fadeTo = 1; yield .55;
  const [a, c, d] = s.gang, w = s.her; s.cut = { t: s.t }; s.frame = [X1 + YX0 * T, X1 + (YX1 + 1) * T]; s.focus = { x: X1 + 17.2 * T, foot: GY }; s.snap(); s.fadeTo = 0; s.cast = { s: '열차가 가는 곳 · 종자 보관고', t: 0 }; yield 1.2; sfx('toll', .5); yield .5; for (const q of [a, c, d]) q.face = q === a ? 1 : -1; s.focus = { x: X1 + 13.6 * T, foot: GY }; yield .5;
  yield* s.say(a, '경고종이다! 차가 또 온다!', .9); s.cast = null; aside(s, up(s, a, 0, 28)); yield .25; aside(s, up(s, c, .5, -28)); yield* s.say(c, '선로에서 나가! 사다리로!', .7);
  dash(d, X1 + 11.4 * T, 62); yield () => d.to === null; d.pose('reach3', 0); sfx('thunk', .6); s.fx.dust(d.x, GY); yield .4; yield* s.say(d, '먼저 가…. 다리가 말을 안 들어.', 1.3); dash(d, LAD + 4, 58); yield () => d.to === null; d.x = LAD; d.y = GY - 12; aside(s, cling(s, d)); yield () => s.topped >= 2; yield .8;
  yield* s.say(a, '데메테르 님! 선로 좀 바꿔 주세요!', 1.3); s.focus = { x: X1 + 21 * T, foot: GY }; sfx('horn', .35); yield 2.6;
  s.fadeTo = 1; yield .5; s.cut = s.frame = s.bounds = null; s.focus = null; h.pose = null; s.snap(); s.fadeTo = 0; s.flags.rung = 1; s.bounds = null; s.saved = true; yield .5; yield* s.say(h, '한 사람이 아직 못 올라왔어. 열차를 세워야 해.', 1.5);
}
/** 사다리까지 뛰어가 올라간 다음, 돌아서서 아래로 손을 내민다 */
function* up(s, a, wait, dx) { const go = dash(a, LAD + 4, 150); yield go; yield wait; a.face = 1; a.pose('climb' + a.k, -1, 9); a.x = LAD; let was = s.t; while (a.y > TOP + 4) { a.y -= (s.t - was) * 104; was = s.t; yield .008; } a.y = TOP; a.x = LAD + dx; a.face = -Math.sign(dx); a.pose('reach' + a.k, 0); yield .16; a.pose('reach' + a.k, 1); yield .16; a.pose('reach' + a.k, 2); s.topped = (s.topped || 0) + 1; }
/** 지친 사람은 몇 단 오르다 미끄러진다 */
function* cling(s, d) { d.face = 1; d.pose('climb3', -1, 3); let was = s.t; while (s.cut) { const e = GY - 36; while (d.y > e && s.cut) { d.y -= (s.t - was) * 20; was = s.t; yield .008; } sfx('clink', .5); while (d.y < GY - 16 && s.cut) { d.y += (s.t - was) * 60; was = s.t; yield .008; } yield .3; was = s.t; } }
/** 비상제동. 궤도에 불꽃이 튀고 열차가 실제로 느려진다. 그래도 멈추지는 않는다. 벽의 노선도에서 이 선로가 사람 쪽으로 이어져 있는 것을 본다 */
function* brake(s) {
  const h = s.player, b = s.prop('brake'); s.aside = null; h.auto = { x: (BRAKE - .4) * T, v: 90 }; yield () => !h.auto; h.face = 1; h.pose = ['pull', 0]; yield .4; h.pose = ['pull', 1]; b.n = 'hvBrake1'; sfx('lever'); s.shake(5); s.flags.braked = 1; s.brk = s.t; sfx('brake'); s.vTo = SLOW; s.focus = { x: (ENG + 8) * T, foot: RAIL }; yield .5; s.shake(4); yield 1; sfx('brake', .8, .8); s.shake(4); yield 1.1; h.pose = null; s.focus = { x: (ENG + 17) * T, foot: FY - 6 }; s.board = { x: s.cam.x + view.ww + 60 }; yield 1.6; sfx('tick'); yield 1.1;
  yield* s.say(h, '느려지긴 했는데 멈추질 않아.', 1.2); s.focus = null; yield* map(s); s.flags.last = 1; s.saved = true;
}
/** 노선도를 들여다본다 */
function* map(s) {
  const h = s.player; h.face = 1; h.pose = ['use', 0]; yield .3; s.photo = { n: 'hvMap', t: 0 }; sfx('ui'); yield 1.1; yield* s.say(h, '앞에서 길이 둘로 갈라지네.', 1.2); s.at = 1; sfx('tick'); yield* s.say(h, '지금은 왼쪽이야. 사람이 있는 선로로 가고 있어.', 1.8); s.at = 2; sfx('tick'); yield* s.say(h, '내가 먼저 가서 분기기를 돌려야 해.', 1.5); s.at = 0; s.photo = null; h.pose = null;
}
/** 점검 고리를 물고 열차보다 먼저 앞으로 나간다 */
function* away(s) {
  const h = s.player, r = s.ring; h.vx = h.vy = 0; h.face = 1; s.focus = { x: Math.min(s.cx + view.ww / 2 + 30, (ENG + 16) * T), foot: FY - 6 }; s.on = 1; sfx('clamp'); s.fx.sparks(r.x, r.y, '#ffd9a0', 14, 160); h.pose = ['swing', 0]; let v = 0, was = s.t, x = h.cx, y = h.foot, t0 = s.t; sfx('dash');
  while (h.cx < s.cam.x + view.ww + 90) { const dt = s.t - was, k = ease(clamp((s.t - t0) / .45)); was = s.t; v = Math.min(560, v + 820 * dt); r.x += v * dt; h.x = x + (r.x - 40 * (1 - k) - 10 - x) * k - h.w / 2; h.y = y + (r.y + 74 - y) * k - h.h; h.vy = 0; h.pose = ['swing', v > 300 ? 2 : 1]; if (Math.random() < .25) s.fx.sparks(r.x, r.y - 8, '#ffd9a0', 2, 90); yield .008; } s.fadeTo = 1; sfx('gust', .7); h.hide = true; yield .7; s.leave('vault'); yield 9;
}

export const train = {
  id: 'train', parts: [['pin', at(4) + 9, F - 3]], theme: 'dawn', skin: 'farm', amb: 'rail', floor: F, rows: p.rows, start: [at(0) + 5, F], air: { ...CAVE, lights: false }, ...GOLD,
  props: [['frSack3', at(0) + 1.2, F], ['frHay1', at(0) + 10.4, F], ['frHay1', at(2) + 10.6, F], ['frSack1', at(2) + 1, F], ['frHay2', at(5) + .4, F], ['frBell0', BELL, F, { id: 'bell' }], ['frSack3', at(5) + 10, F], ['hvBrake0', BRAKE, F, { id: 'brake', glow: [20, 6, 30, '#e0463a', .7] }]],
  cps: [[at(2) + 2, F], [at(5) + 8.6, F], [ENG + 1.6, F]],
  foes: [['m', at(1) + 6, F - 9, -1], ['f', at(1) + 10, F - 3, -1], ['o', at(2) + 7.4, F, -1], ['o', at(2) + 9.4, F, -1], ['o', at(2) + 11.4, F, -1], ['h', at(3) + 10, F - 3, -1], ['f', at(3) + 6, F - 3, -1], ['m', at(4) + 3, F - 10, -1], ['h', at(4) + 7, F - 3, -1], ['m', at(4) + 11, F - 9, -1], ['o', at(6) + 4, F - 3, -1], ['o', at(6) + 6.2, F - 3, -1], ['f', at(6) + 10.6, F - 3, -1]],
  uses: [{ x: BELL + .4, y: F, r: 1.8, h: 7.6, label: '경고종을 울린다', when: s => !s.flags.rung, act: s => s.run(warn(s)) }, { x: BRAKE + .4, y: F, r: 2, h: 7, label: '비상제동을 건다', when: s => s.flags.rung && !s.flags.braked, act: s => s.run(brake(s)) }, { x: BRAKE + .4, y: F, r: 2, h: 7, label: '노선도를 본다', when: s => s.flags.last, act: s => s.run(map(s)) }],
  hints: [{ x: ENG + 11, y: 4.2, label: '점검 고리에 케우스를 건다', kb: '{hook}', pad: 'RB', touch: '케우스', far: 4, when: s => s.flags.last }],
  mark: s => { const x = s.player.cx / T; return !s.flags.rung ? x > at(4) + 6 ? [BELL + .7, F - 6] : null : !s.flags.braked ? x > at(6) + 4 ? [BRAKE + .8, F - 4.6] : null : s.flags.last ? [RING[0] / T, 3.2] : null; },
  setup(s) {
    if (!s.flags.rung) s.bounds = [0, (at(5) + 14) * T];                    // 종을 울리기 전에는 다음 칸으로 건너가지 못한다
    s.v = s.vTo = s.flags.braked ? SLOW : FAST; s.turn = 0; s.ring = { x: RING[0], y: RING[1] }; if (s.flags.braked) { s.flags.last = 1; s.prop('brake').n = 'hvBrake1'; } if (s.cp < 0 && s.flags.on) s.player.place((at(0) + 5) * T, FY);
    s.gang = [crew(s, 1, 0, 0, -1), crew(s, 2, 0, 0, 1), crew(s, 3, 0, 0, 1)]; [8.8, 11, 15].forEach((x, i) => { const a = s.gang[i]; a.x = X1 + x * T; a.y = GY; }); const w = s.her = s.addActor('demeter', 0, 0, { fixed: true }); w.x = X1 + POST * T; w.y = GY; w.face = -1; w.pose('idle', -1, 5); s.yard = yard(X1, Y1); s.wind = 0;
    s.hooks.push({ kind: 'rail', thru: 1, get x() { return s.ring.x; }, get y() { return s.ring.y; }, on: () => !!s.flags.last && !s.on, onHook: () => { s.run(away(s)); return 'ring'; } });
  },
  *enter(s) { if (s.flags.on || s.cp >= 0) { s.fadeTo = 0; yield .2; return; } yield* arrive(s); },
  tick(s, dt) {
    steps(s, dt); const h = s.player; if (!s.flags.rung && !s.cutscene && !h.dead && h.ground && h.cx > (BELL + 3.2) * T) s.run(warn(s)); if (!s.flags.rung && !s.cutscene && h.cx > (at(5) + 1) * T) s.once('ahead', () => s.mutter('앞쪽 선로에 아직 사람들이 있다고 했어. 종부터 울리자.', 2.6));          // 지나치면 돌아서서 울린다
    s.v += clamp(s.vTo - s.v, -dt * 105, dt * 105); s.wind += WIND * (.25 + .75 * s.v / FAST) * dt; if (!s.cut) { s.turn += s.v * dt; s.back.run += s.v * U * dt; } if (s.belt) { s.belt.x += s.belt.v * dt; if (s.belt.x < -80) s.belt = null; } if (s.board) { s.board.x -= s.v * dt; if (s.board.x < s.cam.x - 200) s.board = null; }
    if (s.t - (s.ck || 0) > 330 / s.v * .84) { s.ck = s.t; if (!s.cut) sfx('clack', .5); if (!s.cutscene) s.shake(.6); } if (s.bells && !s.cut) { const b = s.prop('bell'), on = 1 + Math.floor(s.t * 2.4) % 2; if (s.flags.rung && s.t - (s.off ??= s.t) > 3) { s.bells = 0; b.n = 'frBell0'; b.glow = null; } else { b.n = 'frBell' + on; b.glow = [on === 1 ? 5 : 22, 28, 34, '#e0463a', .9]; } }
    if (s.brk && s.v > SLOW + 4 || s.brk && s.t - s.brk < 1) for (let i = 0; i < 6; i++) if (Math.random() < dt * 80) { const x = ENG * T - 16 * T * (i > 3) + [46, 130, 210, 288, 112, 296][i] / U, y = RAIL - 2; s.fx.p.push({ x, y, vx: -120 - Math.random() * 300, vy: -20 - Math.random() * 150, g: 420, l: .25 + Math.random() * .45, c: ['#ffb84a', '#fff3b8', '#ff7e36'][i % 3], z: 1 + i % 2, tail: 1 }); }
    if (h.foot > RAIL - 6 && !h.dead && !s.cutscene) { s.fx.sparks(h.cx, RAIL - 6, '#ffb84a', 16, 200); h.damage(10, 0, s, true); if (!h.dead) s.warp(h.safe.x, h.safe.y); }
  },
  over(g, s, W, H) { if (!s.photo || !s.at || s.t % .8 > .55) return; const x = Math.round((W - 316) / 2), y = Math.round((H - 196) / 2) - 20; g.strokeStyle = '#e0463a'; g.lineWidth = 2; s.at === 1 ? g.strokeRect(x + 26, y + 74, 72, 90) : g.strokeRect(x + 139, y + 75, 38, 38); },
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
  const rw = propSize('hvRail')[0]; for (let x = -((o + cam.x) % rw); x < view.ww; x += rw) drawProp(ctx, 'hvRail', x, y); layout(KINDS, X0 * T).forEach(([k, x], i) => drawCar(ctx, cam, k, x, RAIL, s.wind, !i));
  const e = ENG * T; ctx.globalCompositeOperation = 'lighter'; const X = e + 326 / U - cam.x, Y = y - 112 / U; glow(ctx, X, Y, 60, '#ffd98a', .9); for (let i = 1; i < 7; i++) glow(ctx, X + i * 34, Y + i * 5, 34 + i * 12, '#e0a840', .4 - i * .05); ctx.globalCompositeOperation = 'source-over';
}
/** 열차가 가는 곳. 나중에 내려설 종자 보관고 그대로이고, 굴 안쪽에서 전조등 빛이 차오른다 */
function drawSet(ctx, cam, s) {
  s.yard(ctx, cam, view.ww, s.cut, s.t); const k = clamp((s.t - s.cut.t) / 14), x = X1 + MOUTH - cam.x, y = GY - cam.y; ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 40, 34 + k * 60, '#c8904a', .2 + k * .7); glow(ctx, x, y - 34, 10 + k * 26, '#fff3c8', k); ctx.globalCompositeOperation = 'source-over';
}
