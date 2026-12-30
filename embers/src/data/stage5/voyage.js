// ⑦ 왼쪽 물길. 점검정의 작은 작업등 앞으로 폐화물 부두의 녹슨 하역 크레인이 하나씩 나타난다. 아무도 말하지 않는다
import { F, H5, Plan, T, TUNNEL, WET, WL, clamp, far } from './common.js';
import { murk } from '../../game/murk.js';
import { drawProp, glow } from '../../core/assets.js';
import { U, view } from '../../core/view.js';
import { ambience, sfx } from '../../core/audio.js';

const W = 118, FY = F * T, FROM = 1690, TO = 470, CRANES = [['qCrane1', 1330, false], ['qCrane0', 1010, true], ['qCrane1', 690, true], ['qCrane0', 330, false]];
const p = new Plan(W, H5);

function* sail(s) {
  const h = s.player, A = s.decks[0]; s.focus = { get x() { return A.x - 66 - (s.lead || 0); }, foot: FY }; h.place(A.x + 11, A.top(A.x)); h.deck = A; h.face = -1; h.pose = ['use', 1]; s.snap(); ambience('night'); A.pull = 1; A.go(TO, 88); s.fadeTo = 0; yield 1.2; h.pose = null; yield () => A.x < TO + 230; A.go(TO + 40, 46); h.pose = ['use', 0]; yield .2; h.pose = ['use', 1]; s.lever = 0; sfx('latch'); s.slow = 1; yield .5; h.pose = null; const t0 = s.t; while (s.t - t0 < 2.6) { s.lead = 44 * clamp((s.t - t0) / 2.6); yield .008; } yield 1.6; s.fadeTo = 1; yield 2.2; s.done = true; yield 1e9;
}
export const voyage = {
  id: 'voyage', theme: 'canal', amb: 'night', floor: F, rows: p.rows, deep: 0, start: [FROM / T, F], calm: true, ...WET, air: { ...TUNNEL, layers: ['dock'], sx: 60 },
  water: { y: WL, lamps: [] }, boats: [['tug', FROM / T]],
  props: CRANES.flatMap(([n, x, flip]) => [far(n, x / T, 17.75, { flip }), far('qQuay', x / T, 19.2)]).concat([['qBuoy', 1180 / T, 18.7], ['qBuoy', 850 / T, 18.8]]),
  setup(s) { s.gloom = .86; s.lever = 1; s.decks[0].gear = [['qPost', 46], ['qPost', -52]]; s.shown = CRANES.map(() => 0); },
  *enter(s) { yield* sail(s); },
  tick(s, dt) {
    const A = s.decks[0]; CRANES.forEach(([, x], i) => { if (A.x0 - x < 176) { if (!s.shown[i]) { s.shown[i] = .001; sfx('creak', .35, .6); } s.shown[i] = Math.min(1, s.shown[i] + dt * .9); } });
    if (Math.random() < dt * (s.slow ? 5 : 14)) s.fx.p.push({ x: A.x + 41, y: A.top(A.x + 40) - 26, vx: 20 + Math.random() * 22, vy: -30 - Math.random() * 20, g: -10, l: .7 + Math.random() * .6, c: ['#6a7280', '#4a5262', '#343b4a'][Math.random() * 3 | 0], z: 3 }); if (Math.random() < dt * (s.slow ? 6 : 22)) s.water.foam(A.x0 - 2, 2); if (s.t - (s.put || 0) > (s.slow ? .5 : .3)) { s.put = s.t; sfx('motor', .16); }
  },
  mid(ctx, cam, s) { const A = s.decks[0]; drawProp(ctx, 'qLever' + s.lever, A.x - 13 - cam.x, A.top(A.x) - 34 / U + 1 - cam.y); },
  top(ctx, cam, s) {
    const A = s.decks[0], h = s.player, y = A.top(A.x0) - 32, holes = [{ x: h.cx, y: h.foot - 30, r: 66, a: .85 }]; CRANES.forEach(([, x], i) => { const k = s.shown[i]; if (k) holes.push({ x: x + 6, y: FY - 70, r: 138 * (.5 + .5 * k), a: .74 * k }); });
    murk(ctx, cam, s.gloom, holes, [{ x: A.x0 + 6, y, dir: -1, len: 250, w0: 6, w1: 128, a: .95, fall: -.16 }]); ctx.globalCompositeOperation = 'lighter'; { const g = ctx.g, X = (A.x0 + 6 - cam.x) * U, Y = (y - cam.y) * U; g.fillStyle = '#ffcf7a'; for (let i = 0; i < 380; i += 4) { const u = i / 380, w = 8 + u * 184; for (const [q, a] of [[1, .035], [.6, .05]]) { g.globalAlpha = a * (1 - u); g.fillRect(Math.round(X - i), Math.round((Y - w * q / 2 - i * .16) / 2) * 2, 4, Math.round(w * q)); } } g.globalAlpha = 1; } glow(ctx, A.x0 + 8 - cam.x, y - cam.y, 44, '#d8b070', .7); ctx.globalCompositeOperation = 'source-over';
  },
};
