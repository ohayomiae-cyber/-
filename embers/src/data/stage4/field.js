// ② 지하 재배단지. 화물 승강기가 상가 바닥 아래로 내려가면 밀밭이 펼쳐진다. 태양 용접을 처음 쓰는 구간
import { CAVE, F, GOLD, Plan, T, aside, clamp, ease, far, steps } from './common.js';
import { WIND, drawTrain, length } from '../../game/harvester.js';
import { fresh } from '../../game/boons.js';
import { drawProp } from '../../core/assets.js';
import { U } from '../../core/view.js';
import { ambience, sfx } from '../../core/audio.js';

// 거울과 거기서 떨어지는 빛. 천장에 매단다
const mirror = (x, top) => [['frBeam', x - 1.6, top + 3.6, { far: true }], ['frMirror', x, top, { far: true }]], KINDS = ['flat', 'hop', 'hop', 'flat'];
/** 올라설 수 있는 짚단: [그림, 첫 칸, 칸 수, 윗면의 행, 바닥의 행] */
const stack = (p, L) => { for (const [, x, n, r] of L) p.box(x, r, x + n - 1, r, '='); return L.map(([n, x, , , row]) => [n, x, row]); }, bare = L => L.map(([, x, n, r]) => [x, x + n, r]);
/** 밭고랑을 지나가는 수확 열차. 주인공의 뒤를 스쳐 간다 */
function* pass(s, x0, x1, FY) {
  s.bells = 1; for (let i = 0; i < 3; i++) { sfx('toll', .8); yield .84; } const v = 470; s.train = { x: x0 - length(KINDS), v, y: FY }; sfx('horn', .7); yield .5; sfx('train', .8); yield () => s.train.x + length(KINDS) > s.cam.x - 60; sfx('pass'); let q = 0;
  while (s.train.x < x1) { if (s.t - q > .34) { q = s.t; if (Math.abs(s.train.x + length(KINDS) / 2 - s.player.cx) < 760) { sfx('clack', .8); s.shake(1.2); } } yield .01; } s.train = null; yield 1.2; s.bells = 0;
}
const runTrain = (s, dt) => { const r = s.train; if (!r) return; r.x += r.v * dt; const a = r.x, b = r.x + length(KINDS) + 60; s.wheat?.lay(a, b, r.y, 1, .9); if (Math.random() < dt * 40) s.fx.p.push({ x: a + Math.random() * (b - a), y: r.y - Math.random() * 20, vx: 120 + Math.random() * 160, vy: -Math.random() * 90, g: 160, l: .8, c: ['#dcae5e', '#f6d68c', '#b98242'][Math.random() * 3 | 0], z: 2 }); };
const bells = s => { for (const p of s.props) if (p.bell) { const on = s.bells ? 1 + Math.floor(s.t * 2.4) % 2 : 0; p.n = 'frBell' + on; p.glow = on ? [on === 1 ? 5 : 22, 28, 34, '#e0463a', .9] : null; } };

// ── 첫 번째 밭 ──
const W1 = 152, G = 41, H1 = 44, CAR = { x: 3.35 * T, top: 9 * T }, GY = G * T;
const p1 = new Plan(W1, H1).box(0, 0, W1 - 1, H1 - 1, '#').box(3, 1, 9, 25, ':').box(3, 26, W1 - 1, G - 1, '.').box(78, G, 83, H1 - 1, '.').box(100, 26, 101, G - 8, '#').box(122, 26, 123, G - 8, '#');
const HAY1 = [['frHay1', 46, 3, G - 2, G], ['frHay2', 49, 4, G - 3, G], ['frHay1', 86, 3, G - 2, G], ['frHay1', 128, 3, G - 2, G]], hay1 = stack(p1, HAY1); p1.box(53, G - 6, 57, G - 6, '=');
const DESC = 7.4;          // 승강기가 내려가는 데 걸리는 시간
function* descend(s) {
  const h = s.player, c = s.car; s.flags.carded = 1; h.face = 1; h.pose = ['idle', 0]; s.focus = { get x() { return Math.max(9 * T, h.cx + (s.pan || 0)); }, get foot() { return h.foot - 10; } }; s.snap(); s.fade = 1; s.fadeTo = 0; ambience('metro'); sfx('lift'); s.go = s.t;
  yield () => c.y > 24 * T; ambience('farm'); sfx('gust', .4); aside(s, function* () { const t0 = s.t; while (s.pan !== 260) { s.pan = 260 * ease(clamp((s.t - t0) / 2.2)); yield .008; } }());                    // 천장을 지나면 밀밭이 보인다
  yield 1.5; s.title = { t: 0, zone: '제4스테이지', name: '두 번째 아침' }; sfx('harp', .4); yield () => c.y >= GY; sfx('clamp'); sfx('thud'); s.shake(3); for (const x of [4, 9]) s.fx.dust(x * T, GY); s.flags.in = 1; yield 2.2; const a = s.pan, t0 = s.t; while (s.t - t0 < 1.1) { s.pan = a * (1 - ease((s.t - t0) / 1.1)); yield .008; } s.pan = 0;
  h.pose = null; yield .3; const q = h.hand(); s.fx.sparks(q.x, q.y, '#ffd66b', 9, 90); sfx('pluck', .5, 1.4); yield .5; yield* s.say(h, '…이제 다 식었네. 쓸 수 있겠다.', 1.5); s.focus = null; s.saved = true;
}
export const field1 = {
  id: 'field1', parts: [['joint', 55, G - 6]], theme: 'dawn', skin: 'farm', amb: 'farm', floor: G, rows: p1.rows, start: [6.4, G], air: CAVE, ...GOLD, bare: bare(HAY1),
  wheat: [[60, 75, G], [89, 98, G], [106, 118, G]],
  props: [far('frSignA', 11, G), ['frTank', 15.4, G], far('frHay3', 19.6, G), ['frCart', 72.4, G], ...hay1, ['frSack3', 41, G], ['frSack1', 43.6, G], ['frDuct', 57.6, G - 2, { far: true }], ['frSack3', 125, G], ['frBell0', 132, G, { bell: 1 }], ['frBell0', 146, G, { bell: 1, flip: true }], ['frSignB', 134.4, G], ['frSignD', 30.4, G]],
  signs: [18, 38, 64, 92, 112, 138].flatMap((x, i) => mirror(x + (i % 2), 26)),
  cps: [[27.4, G], [76.6, G], [125.4, G]], rings: [[80.6, G - 9]], shutters: [['L', 100, G - 7, G - 1, true], ['R', 122, G - 7, G - 1, true]],
  arenas: [{ x0: 102, x1: 121, floor: G, L: 'L', R: 'R', waves: [[['h', 118, G, -1], ['h', 105, G, 1]], [['f', 112, G], ['m', 116, G - 7]]] }],
  foes: [['h', 37, G, -1], ['m', 55.5, G - 9, -1], ['f', 69, G, -1], ['m', 88, G - 8, -1], ['f', 95, G, -1], ['h', 140, G, -1]],
  hints: [{ x: 34, y: G - 8, label: '사냥개를 케우스로 건다. 내달리는 동안에도 걸린다', kb: '{hook}', pad: 'RB', touch: '케우스', use: 'melt', far: 2.4, when: s => s.sun }, { x: 34, y: G - 8, label: '〈태양 용접〉을 아직 더하지 않았습니다. 대기실의 특수 모루에서 더할 수 있습니다', far: 2.4, when: s => fresh(s.env).includes('sun') }, { x: 80.6, y: G - 6, label: '고리에 케우스를 걸고 건너간다', kb: '{hook}', pad: 'RB', touch: '케우스', far: 1.7 }],
  setup(s) { s.car = { y: s.flags.in ? GY : CAR.top }; s.pan = 0; if (!s.flags.in) s.player.place(6.4 * T, CAR.top); },
  *enter(s) { if (s.flags.in) { s.fadeTo = 0; yield .2; return; } yield* descend(s); },
  tick(s, dt) {
    const h = s.player, c = s.car; steps(s, dt); bells(s); runTrain(s, dt);
    if (!s.flags.in) { const k = clamp((s.t - (s.go ?? s.t)) / DESC); c.y = CAR.top + (GY - CAR.top) * (k < .85 ? k / .925 : 1 - (1 - k) ** 2 / .15 / .925 * .5); if (k >= 1) c.y = GY; h.y = c.y - h.h; h.vy = 0; h.x = 6.4 * T - h.w / 2; h.pose = ['idle', Math.floor(s.t * 7) % 6]; if (Math.random() < dt * 8) s.fx.sparks(CAR.x + (Math.random() < .5 ? 6 : 90), c.y - 74, '#ffd9a0', 2, 60); if (s.t - (s.ck || 0) > .7) { s.ck = s.t; sfx('clack', .3); } return; }
    if (s.cutscene || h.dead) return; const x = h.cx / T; if (x > 130) s.once('pass', () => aside(s, pass(s, 118 * T - 200, W1 * T + 80, GY))); if (x > W1 - 2.4) s.leave('field2');
  },
  mark: s => s.flags.in && s.player.cx < 26 * T ? [27.4, G - 6] : null,
  under(ctx, cam, s) {
    const c = s.car, x = CAR.x - cam.x, y = c.y - 114 / U - cam.y; for (let r = 0; r * 128 < c.y - 60; r++) { ctx.save(); ctx.beginPath(); ctx.rect(x, -cam.y, 96, y + cam.y - 0 + cam.y); ctx.clip(); drawProp(ctx, 'frCable', x + 39, r * 128 - cam.y); ctx.restore(); } drawProp(ctx, 'frCar', x, y); if (s.train) drawTrain(ctx, cam, KINDS, s.train.x, GY, s.train.x * WIND / s.train.v);
  },
  last(ctx, cam, s) { drawProp(ctx, 'frCarF', CAR.x - cam.x, s.car.y - 26 / U - cam.y); },
};

// ── 두 번째 밭 ──
const W2 = 146, FY = F * T, PX = 121, GX = 133;
const p2 = new Plan(W2, 20).box(0, 0, W2 - 1, 19, '#').box(0, 2, W2 - 4, F - 1, '.').box(55, F, 62, 19, '.').box(88, 2, 89, F - 8, '#').box(113, 2, 114, F - 8, '#').box(129, 2, W2 - 4, F - 1, ':');
const HAY2 = [['frHay1', 48, 3, F - 2, F], ['frHay2', 72, 4, F - 3, F], ['frHay1', 73, 3, F - 5, F - 3]], hay2 = stack(p2, HAY2); p2.box(51, F - 5, 55, F - 5, '=').box(59, F - 7, 63, F - 7, '=');
function* look(s) {
  const h = s.player, g = s.prop('gate'), again = s.flags.open; s.flags.log = 1; h.vx = 0; h.face = 1; h.pose = ['use', 0]; yield .3; h.pose = ['use', 1]; sfx('ui'); yield .3; s.photo = { n: 'frLog', t: 0 }; sfx('gauge', .5); yield 2.4; s.finger = s.t; sfx('tick'); yield 1.7; sfx('tick'); yield 3; s.photo = null; s.finger = 0; h.pose = null; if (again) { yield .2; return; } yield .5;
  s.focus = { x: (GX + 2) * T, foot: FY }; sfx('horn', .4); yield .9; g.n = 'frGate1'; sfx('heavydoor'); s.shake(1.5); yield 1.1; s.focus = null; s.flags.open = 1; s.saved = true;                    // 두 번째 가동 신호가 닿자 선별동의 문이 저절로 열린다
}
export const field2 = {
  id: 'field2', parts: [['cog', 73.8, F - 3]], theme: 'dawn', skin: 'farm', amb: 'farm', floor: F, rows: p2.rows, start: [3, F], air: { ...CAVE, dx: 410 }, ...GOLD, bare: bare(HAY2),
  wheat: [[31, 46, F], [77, 87, F], [95, 108, F]],
  props: [['frSignC', 7, F], ['frSack3', 12, F], far('frHay3', 14.6, F), ['frCart', 28, F, { flip: true }], ...hay2, ['frTank', 65.4, F], ['frSack3', 69, F], ['frSack1', 85, F], ['frCart', 116, F], ['frPanel', PX, F, { glow: [32, 16, 40, '#c8b04a', .6] }], ['frSack3', 128.4, F], far('frGate0', GX, F, { id: 'gate' }), ['frHay1', 139, F]],
  signs: [5, 24, 41, 66, 81, 101, 124].flatMap((x, i) => mirror(x + (i % 2), 2)),
  cps: [[4.6, F], [64.6, F - 0], [117.6, F]], rings: [[57, F - 10]], shutters: [['L', 88, F - 7, F - 1, true], ['R', 113, F - 7, F - 1, true]],
  arenas: [{ x0: 90, x1: 112, floor: F, L: 'L', R: 'R', waves: [[['o', 104, F, -1], ['o', 106.4, F, -1], ['o', 108.8, F, -1]], [['h', 109, F, -1], ['m', 98, F - 7, 1], ['f', 103, F]], [['o', 93, F, 1], ['o', 95.4, F, 1], ['m', 107, F - 7, -1], ['h', 110, F, -1]]] }],
  foes: [['o', 20, F, -1], ['o', 22.4, F, -1], ['o', 24.8, F, -1], ['f', 40, F, -1], ['m', 45, F - 8, -1], ['m', 61.4, F - 11, -1], ['h', 70.6, F, -1], ['f', 83, F, -1], ['o', 78, F, -1], ['o', 80.4, F, -1]],
  hints: [{ x: 18, y: F - 8, label: '굴러오는 줄의 맨 앞 하나를 바닥에 붙인다', kb: '{hook}', pad: 'RB', touch: '케우스', far: 2, when: s => s.foes.some(f => f.id === 'f0' && f.alive) && s.foes.some(f => f.id === 'f1' && f.alive) }],
  uses: [{ x: PX + 3, y: F, r: 2.4, h: 7.4, label: '채광 기록을 본다', when: s => s.cleared.has(0), act: s => s.run(look(s)) }, { x: GX + 2.4, y: F, r: 1.8, h: 7.6, label: '선별동으로 들어간다', when: s => s.flags.open, act: s => s.run((function* () { const h = s.player; h.auto = { x: (GX + 2.4) * T, v: 90 }; yield () => !h.auto; s.fadeTo = 1; for (let i = 0; i < 3; i++) { sfx('step', .7 - i * .2); yield .26; } s.leave('sift'); yield 9; })()) }],
  setup(s) { if (s.flags.open) s.prop('gate').n = 'frGate1'; if (s.flags.log) s.flags.open = 1; },
  *enter(s) { s.fadeTo = 0; yield .2; },
  tick(s, dt) { steps(s, dt); bells(s); runTrain(s, dt); },
  mark: s => s.cp < 1 && !s.cleared.has(0) ? null : !s.cleared.has(0) ? null : !s.flags.log ? [PX + 3, 9.6] : s.flags.open ? [GX + 2.4, 9.4] : null,
  /** 먼저 갑자기 솟은 첫 번째 빛을, 다음에 그 옆의 안내판을 짚는다 */
  over(g, s, W, H) { if (!s.photo || !s.finger) return; const x = Math.round((W - 438) / 2), y = Math.round((H - 184) / 2) - 20, k = s.t - s.finger, q = k < 1.7 ? [74, 50, 34, 102] : [291, 30, 150, 124]; if ((k < 1.7 ? k : k - 1.7) % .8 >= .55) return; g.strokeStyle = '#ffb84a'; g.lineWidth = 2; g.strokeRect(x + q[0], y + q[1], q[2], q[3]); },
};
