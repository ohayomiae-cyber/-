// ① 교각 아래 점검로. 승강기로 철길 밑까지 내려와, 자신이 떨어졌던 자리를 처음으로 아래에서 올려다본다
import { Plan, T, TUNNEL, WET, aside, bulk, clamp, ease, far, lines, moorings, quay, steps, sway } from './common.js';
import { drawProp } from '../../core/assets.js';
import { U, view } from '../../core/view.js';
import { ambience, sfx } from '../../core/audio.js';

const W = 160, G = 39, H = 44, GY = G * T, CAR = { x: 3.35 * T, top: 9 * T }, HOLE = 87.4, UP = 108, DESC = 7;          // HOLE: 떨어진 자리(칸), UP: 올려다볼 때 화면이 올라가는 높이
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '.').box(0, 0, 40, 22, '#').box(41, 0, 46, 15, '#').box(47, 0, W - 1, 9, '#').box(0, 23, 2, G - 1, '#').box(3, 1, 9, G - 1, ':');
quay(p, 0, 33, G); p.box(34, 43, 48, 43, '#'); quay(p, 49, 63, G); p.box(68, G - 3, 71, G - 3, '=').box(75, G - 5, 78, G - 5, '='); quay(p, 82, 127, G); quay(p, 153, W - 1, G);

function* descend(s) {
  const h = s.player, c = s.car; h.face = 1; h.pose = ['idle', 0]; s.focus = { get x() { return Math.max(9 * T, h.cx + (s.pan || 0)); }, get foot() { return h.foot - 10; } }; s.snap(); s.fade = 1; s.fadeTo = 0; ambience('metro'); sfx('lift'); s.go = s.t;
  yield () => c.y > 21 * T; ambience('canal'); sfx('drops', .8); aside(s, function* () { const t0 = s.t; while (s.pan !== 250) { s.pan = 250 * ease(clamp((s.t - t0) / 2.2)); yield .008; } }());                    // 천장을 지나면 물길이 열린다
  yield 1.3; s.title = { t: 0, zone: '제5스테이지', name: '건너간 사람들' }; sfx('sonar', .5); yield () => c.y >= GY; sfx('clamp'); sfx('thud'); s.shake(3); for (const x of [4, 9]) s.fx.dust(x * T, GY); s.flags.in = 1; yield 1.9; const a = s.pan, t0 = s.t; while (s.t - t0 < 1.1) { s.pan = a * (1 - ease((s.t - t0) / 1.1)); yield .008; } s.pan = 0;
  h.pose = null; yield .3; yield* s.say(h, '…정말 물이 흐르네. 철길 바로 밑인데.', 1.4); s.focus = null; s.saved = true;
}
/** 열차가 지나가며 부러진 난간이 드러난다 */
function* look(s) {
  const h = s.player; h.vx = 0; s.flags.seen = 1; h.auto = { x: HOLE * T - 52, v: 96 }; yield () => !h.auto; h.face = 1; yield .3; const f = s.focus = { x: HOLE * T, foot: GY }; s.back.pass(1, 6, 640); yield 1.1; const t0 = s.t; while (s.t - t0 < 1.7) { f.foot = GY - UP * ease((s.t - t0) / 1.7); yield .008; } f.foot = GY - UP;
  yield () => !s.back.train; for (let i = 0; i < 5; i++) { s.fx.p.push({ x: HOLE * T - 20 + i * 9, y: GY - 230, vx: 0, vy: 20, g: 260, l: 1.5, c: ['#6d4a34', '#9a6a44', '#43333a'][i % 3], z: 2, solid: 1 }); yield .12; } yield .5; yield* s.say(h, '……저기구나. 내가 떨어진 자리.', 1.9); yield .3;
  const t1 = s.t; while (s.t - t1 < 1.4) { f.foot = GY - UP * (1 - ease((s.t - t1) / 1.4)); yield .008; } f.foot = GY; s.water.splash(81 * T, .3); yield .4; h.face = 1; yield* s.say(h, '여기서 보이는 거면, 배에서도 보였겠네.', 1.6); s.saved = true;
}
export const pier = {
  id: 'pier', parts: [['lamp', 76.6, G - 5]], theme: 'canal', amb: 'canal', floor: G, rows: p.rows, start: [6.4, G], air: { ...TUNNEL, every: 13 }, ...WET,
  water: { y: G + 1, lamps: [[31, '#ffcf7a'], [50.6, '#ffcf7a'], [83, '#ffcf7a'], [126, '#ffcf7a'], [154, '#ffcf7a']] }, boats: [['barge', 131]],
  props: [['qSignA', 12, G], ['qPump', 17.4, G], bulk(14, G - 6), bulk(24, G - 6), bulk(30.4, G - 6), ['qDrum0', 26.4, G], ['qDrum1', 28.6, G], ['qLadder', 0, G, { hide: true }], far('qPier', 54, 44), bulk(55.6, G - 8), ['qCoil', 50, G], ['qGauge', 61, G + 3.4, { far: true }], ['qLamp', 82.6, G, { glow: [11, 8, 78, '#b87c34', .95] }], ['qCrates', 95, G], far('qPier', 109, 44), bulk(110.6, G - 8), ['qNet', 104.4, G], ['qLamp', 124, G, { glow: [11, 8, 78, '#b87c34', .95] }], ['qCoil', 119, G], ['qBuoy', 156.4, G], ['qLamp', 154, G, { glow: [11, 8, 78, '#b87c34', .95] }]],
  cps: [[28, G], [84.6, G], [126, G]], rings: [[41, G - 10], [66, G - 9]], shutters: [['L', 100, G - 7, G - 1, true], ['R', 123, G - 7, G - 1, true]],
  arenas: [{ x0: 102, x1: 121, floor: G, L: 'L', R: 'R', waves: [[['r', 106, G, 1], ['u', 118, G, -1]], [['u', 105, G, 1], ['r', 112, G], ['u', 119, G, -1]]] }],
  foes: [['r', 21, G], ['r', 53, G], ['u', 60, G, -1], ['u', 95, G, -1], ['r', 157, G]],
  hints: [{ x: 20, y: G - 7, label: '기둥에 감긴 밧줄을 케우스로 건다', kb: '{hook}', pad: 'RB', touch: '케우스', far: 2.2, when: s => s.foes.some(f => f.id === 'f0' && f.alive && !f.asleep) && !s.used.free }, { x: 34, y: G - 7, label: '고리에 케우스를 걸고 건너간다', kb: '{hook}', pad: 'RB', touch: '케우스', far: 1.6, when: s => !s.used.ring5 }],
  setup(s) { s.car = { y: s.flags.in ? GY : CAR.top }; s.pan = 0; if (!s.flags.in) s.player.place(6.4 * T, CAR.top); moorings(s, [[0, { x: 126.6, y: G - 1, foot: G, a: 131.8, b: 146, haul: 170, drift: 60 }]]); },
  *enter(s) { if (s.flags.in) { s.fadeTo = 0; yield .2; return; } yield* descend(s); },
  tick(s, dt) {
    const h = s.player, c = s.car; steps(s, dt); sway(s, dt); if (h.cx > 44 * T) s.used.ring5 = 1; if (s.foes.some(f => f.free)) s.used.free = 1;
    if (!s.flags.in) { const k = clamp((s.t - (s.go ?? s.t)) / DESC); c.y = CAR.top + (GY - CAR.top) * (k < .85 ? k / .925 : 1 - (1 - k) ** 2 / .15 / .925 * .5); if (k >= 1) c.y = GY; h.y = c.y - h.h; h.vy = 0; h.x = 6.4 * T - h.w / 2; h.pose = ['idle', Math.floor(s.t * 7) % 6]; if (Math.random() < dt * 8) s.fx.sparks(CAR.x + (Math.random() < .5 ? 6 : 90), c.y - 74, '#ffd9a0', 2, 60); if (s.t - (s.ck || 0) > .7) { s.ck = s.t; sfx('clack', .3); } return; }
    if (s.cutscene || h.dead) return; const x = h.cx / T; if (!s.flags.seen && x > 84.4 && h.ground && !s.foes.some(f => f.alive && !f.due && Math.abs(f.cx - h.cx) < 150)) s.run(look(s)); if (x > W - 2.4) s.leave('wait');
  },
  mark: s => s.flags.in && s.player.cx < 26 * T ? [28, G - 6] : null,
  under(ctx, cam, s) {
    const c = s.car, x = CAR.x - cam.x, y = c.y - 114 / U - cam.y; for (let r = 0; r * 128 < c.y - 60; r++) { ctx.save(); ctx.beginPath(); ctx.rect(x, -cam.y, 96, y + cam.y); ctx.clip(); drawProp(ctx, 'frCable', x + 39, r * 128 - cam.y); ctx.restore(); } if (x > -120) drawProp(ctx, 'frCar', x, y);
  },
  air0(g, cam, s) { hole(g, cam, s); },
  mid: lines,
  last(ctx, cam, s) { if (CAR.x - cam.x > -120) drawProp(ctx, 'frCarF', CAR.x - cam.x, s.car.y - 26 / U - cam.y); },
};
const NIGHT = ['#1d1838', '#2a2148', '#372b5a', '#46376c'];
/** 철길 밑면에 뚫린 자리. 배경의 철길과 같은 시차로 움직이고, 구멍과 철길 너머로 밤하늘이 보인다 */
function hole(g, cam, s) {
  const rise = (cam.y0 - cam.y) * U, y = Math.round(view.h - 470 + rise * .72), X = Math.round(view.w / 2 - 105 + (HOLE * T - view.ww / 2 - cam.x) * U * .6), W_ = view.w, sky = (x, w, y1) => { let q = Math.min(y - 150, 0); NIGHT.forEach((c, i) => { const e = i === NIGHT.length - 1 ? y1 : y - 96 + i * 34; if (e > q) { g.fillStyle = c; g.fillRect(x, q, w, Math.min(e, y1) - q); q = e; } }); };
  if (y > 0) { sky(0, W_, y); g.fillStyle = '#c9bfe0'; for (let i = 0; i < 26; i++) { const x = i * 197 % W_, v = y - 6 - i * 53 % 120; if (v > 0 && Math.sin(s.t * 1.3 + i * 2) > -.6) g.fillRect(x, v, 1, 1); } s.back.windows(g, y); }
  if (X > W_ || X < -230) return; const a = X + 62; if (y + 66 > 0) { sky(X + 2, 206, y + 62); s.back.windows(g, y, [X, X + 210]); drawProp(g, 'qBroken', X, y); }
  // 구멍으로 떨어지는 옅은 빛
  g.globalCompositeOperation = 'lighter'; g.fillStyle = '#6fa0a8'; const y1 = Math.round((GY - cam.y) * U); for (let q = Math.max(0, y + 56); q < y1; q += 5) { const k = (q - y - 56) / 420; g.globalAlpha = .13 * (1 - k * .55); g.fillRect(Math.round(a + 6 - k * 46), q, Math.round(76 + k * 60), Math.min(5, y1 - q)); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
