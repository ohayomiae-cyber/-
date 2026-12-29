// ④ 소품 하역장. 지붕이 아폴론의 눈을 가린다. 문틈으로 따라 들어온 마지막 화살에서 금빛 현이 풀려, 매달려 있던 인형의 손가락에 걸린다
import { F, H, Plan, T, aside, steps } from './common.js';
import { Shaft } from '../../game/shaft.js';
import { cord, drawCord, lay, peg, shine } from '../../game/thread.js';
import { drawProp, glow } from '../../core/assets.js';
import { U } from '../../core/view.js';
import { ambience, sfx } from '../../core/audio.js';

const W = 122, UP = 14, DOOR = 1.8, DX = DOOR * T + 56, HIT = [24 * T, 9.7 * T], EX = 113.4, FY = F * T;
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, 6, 23, F - 1, ':').box(24, 11, 25, F - 1, ':').box(26, 3, 57, F - 1, ':').box(47, UP, 57, F - 1, '#').box(58, 8, 59, UP - 1, ':').box(60, 4, 84, UP - 1, ':').box(85, 8, 86, UP - 1, ':').box(87, 4, 107, F - 1, ':').box(108, 11, 109, F - 1, ':').box(110, 6, W - 2, F - 1, ':');
/** 올라설 수 있는 짐. [그림, 첫 칸, 칸 수, 윗면의 행, 그림의 바닥 행] */
const LOAD = [['dkCrate2', 31, 4, F - 3, F], ['dkCrate1', 32, 3, F - 5, F - 3], ['dkCrate1', 44, 3, F - 2, F], ['dkCrate2', 65, 4, UP - 3, UP], ['dkCrate2', 95, 4, F - 3, F], ['dkCrate1', 96, 3, F - 5, F - 3]], WALK = [[38, 42, 11], [71, 75, 9]];
for (const [, x, n, r] of LOAD) p.box(x, r, x + n - 1, r, '='); for (const [a, b, r] of WALK) p.box(a, r, b, r, '=');
const lamp = (x, row) => ['dkLamp', x, row, { glow: [14.7, 35, 66, '#ffc98a', .75] }];
/** 첫 화살에서 풀린 현이 도르래를 타고 안쪽까지 이어진다 */
const LINE = [[22.6, 6.4], [26.5, 6.4], [34, 5.3], [42, 5.3], [50, 5.3], [57.3, 6], [60.7, 6], [68, 5.4], [77, 5.4], [84.4, 6], [87.6, 6], [94, 5.4], [101, 5.4], [107.4, 6]].map(([x, y]) => [x * T, y * T]);
const doll = (s, x) => s.foes.find(f => f.sleep && f.c.reach && Math.abs(f.x0 - x * T) < 9), quiver = s => s.shots.find(q => q.stay);
const grit = (s, x, y = 6 * T, n = 7) => { for (let i = 0; i < n; i++) s.fx.p.push({ x: x + (Math.random() - .5) * 26, y: y + Math.random() * 5, vx: (Math.random() - .5) * 16, vy: Math.random() * 20, g: 190, l: .7 + Math.random() * .5, c: ['#9a86a8', '#6f5f86', '#c9b4c4'][i % 3], z: 1 + i % 2 }); };
const thud = (s, x, y, v = .9) => { sfx('roof', v); s.shake(2.2 * v); grit(s, x, y, 12); };

function* arrive(s) {
  const h = s.player, d = doll(s, 17); s.fadeTo = 0; h.pose = ['land', 0]; s.focus = { x: 13 * T, foot: FY }; yield .5; const a = [DX, FY - 74], l = Math.hypot(HIT[0] - a[0], HIT[1] - a[1]), q = new Shaft(a[0], a[1], (HIT[0] - a[0]) / l, (HIT[1] - a[1]) / l, { speed: 700, harmless: true, bare: true, goal: HIT, stay: 1 }); s.shots.push(q); s.str = { st: 'fly', k: 0 }; sfx('loose', .9); yield () => q.stuck; q.floor = FY; s.shake(4); s.str = { st: 'drop', k: 0 };          // 머리 위로 지나간 화살이 안쪽 문설주에 꽂힌다
  yield .3; s.slip = 1; yield () => s.slat >= 1; yield .5; h.pose = null; ambience('dock'); yield .7; thud(s, 8 * T, 6 * T); yield .55; thud(s, 12 * T, 6 * T); yield 1.1; yield* s.say(h, '지붕까지는 못 뚫네. …이제 내가 안 보일 거야.', 1.6);
  s.focus = { x: 17.4 * T, foot: FY }; yield .9; sfx('slack', .6); yield .8; s.str = { st: 'taut', k: 1, hum: 1 }; sfx('pluck'); s.fx.sparks(...d.at('tipN'), '#ffd66b', 12, 120); d.wake(); yield 1.35; s.focus = null; s.flags.in = 1; s.saved = true;                                       // 늘어진 현이 손가락에 걸렸다가 팽팽해진다
}
/** 방음문을 열면 추격 내내 들리던 소리가 사라진다 */
function* open(s) {
  const h = s.player, d = s.prop('stage'); h.auto = { x: (EX - 1.4) * T, v: 90 }; yield () => !h.auto; h.face = 1; s.focus = { x: EX * T, foot: FY }; h.pose = ['use', 0]; yield .35; h.pose = ['use', 1]; sfx('heavydoor'); yield .75; ambience('none'); d.n = 'dkStage1'; d.glow = [42, 70, 96, '#f0b468', 1]; h.pose = null; yield 2; h.auto = { x: EX * T, v: 90 }; yield () => !h.auto; yield .25; h.hide = true; s.leave('theater'); yield 9;
}
/** 지붕 위의 발소리가 앞질러 간다 */
function* above(s, x0, y) { for (let i = 0; i < 8; i++) { sfx('roof', .34, 1.5); grit(s, x0 + i * 40, y, 5); yield .3; } }

export const dock = {
  id: 'dock', theme: 'dawn', skin: 'dock', amb: 'dock', floor: F, rows: p.rows, start: [DX / T, F], air: { sky: 1, layers: [] }, aura: '#4a3a66', pool: '#7a5a5e', fence: true, bare: LOAD.map(([, x, n, r]) => [x, x + n, r]),
  props: [['dkIn', DOOR, F, { id: 'in' }], ['dkWin', 11.6, F - 6.4], ['dkCase', 10.6, F], ['dkShelf', 17.2, F], lamp(8.7, 8.7), lamp(20.2, 8.7),
    ['dkTree', 26.6, F], ['dkWin', 34.4, F - 6.6], ['dkWave', 35.8, F], ['dkCol', 43.4, F], ['dkRack', 49.4, UP], lamp(30, 5.7), lamp(43.4, 5.7), ['dkMoon', 52.8, 9.25],
    ['dkShelf', 60.4, UP], ['dkSun', 75.4, UP], ['dkCase', 82, UP], lamp(63.4, 6.7), lamp(82, 6.7), ['dkLimbs', 66, 8], ['dkRack', 88.4, F], ['dkCol', 103.4, F], ['dkWin', 95, F - 6.4], lamp(91.4, 6.7), lamp(102.4, 6.7), ['dkRope', 99.8, 11.9], ['dkRope', 28.6, 10.9], ...LOAD.map(([n, x, , , row]) => [n, x, row]), ['dkStage0', EX - 64 / 24, F, { id: 'stage' }], lamp(117.4, 8.7), ['dkCase', 117, F]],
  signs: [['dkSignA', 26.6, 8.6], ['dkSignC', 60.9, 6.8], ['dkSignB', 104.6, 8.6], ['dkHoist', 46.4, 3]],
  cps: [[27.8, F], [61.4, UP], [111, F]], shutters: [['L', 86, 8, UP - 1, true], ['R', 108, 11, F - 1, true]], arenas: [{ x0: 87, x1: 107, floor: F, L: 'L', R: 'R', waves: [[['y', 101, F, -1], ['p', 104.6, F, -1]]] }], rings: [[36, 6], [44, 6]],
  foes: [['p', 17, F, -1], ['p', 41, F, -1], ['p', 54, UP, -1], ['p', 73, 9, -1], ['p', 79.4, UP, -1]],
  uses: [{ x: EX, y: F, r: 2, h: 8.6, label: '방음문을 연다', when: s => s.cleared.has(0), act: s => s.run(open(s)) }], mark: s => s.cleared.has(0) ? [EX, 8.4] : null,
  setup(s) {
    const f = s.flags; if (s.cp >= 0) f.in = 1; for (const q of s.foes) { q.x0 = q.cx; q.sleep(); } s.slat = f.in ? 1 : 0; s.str = null; if (f.in) { s.shots.push(Object.assign(Shaft.at(HIT[0], HIT[1], 11, 1, { bare: true, stay: 1 }), { floor: FY })); s.str = { st: 'taut', k: 1 }; if (s.cp < 0) s.player.place(8.4 * T, FY); const d = doll(s, 17); d.set('idle'); d.cd = 1.2; }
    if (s.cp >= 0) { s.str = null; const q = quiver(s); if (q) q.bare = false; s.foes = s.foes.filter(q => q.cx > s.cps[s.cp].x - 20); }
  },
  *enter(s) { if (s.flags.in) { s.fadeTo = 0; yield .2; return; } yield* arrive(s); },
  tick(s, dt) {
    const h = s.player, x = h.cx / T, S = s.str; steps(s, dt); if (s.slip && s.slat < 1) { s.fallV = (s.fallV || 0) + dt * 9; s.slat = Math.min(1, s.slat + s.fallV * dt); if (s.slat === 1) { sfx('crash'); s.shake(8); for (let i = -4; i <= 4; i++) s.fx.dust(DX + i * 10, FY); } }
    if (S?.st === 'drop') S.k = Math.min(1, S.k + dt * 2.2); if (S?.hum) S.hum = Math.max(0, S.hum - dt * 1.4); if (S && S.st === 'taut') { const d = doll(s, 17); if (!d) { s.str = null; const q = quiver(s); if (q) q.bare = false; sfx('slack'); } else if (d.st === 'flick' && d.stT < .05) { S.hum = 1; s.once('snap', () => s.mutter('저 소리가 날 때 줄이 팽팽해진다.', 2.2)); } }
    if (s.pulse >= 0 && (s.pulse += dt * 620) > LINE.at(-1)[0]) s.pulse = -1; if (s.cutscene || h.dead) return;
    for (const d of s.foes) if (d.st === 'limp' && Math.abs(d.cx - h.cx) < 11 * T) { s.pulse = Math.max(LINE[0][0], d.cx - 200); d.wake(); }
    if (x > 44) s.once('roofA', () => aside(s, above(s, h.cx - 70, 3 * T))); if (x > 88) s.once('roofB', () => aside(s, above(s, h.cx - 60, 4 * T))); if (s.cleared.has(0) && !s.loose) { s.loose = .001; sfx('slack'); } if (s.loose) s.loose = Math.min(1, s.loose + dt * .9);
  },
  under(ctx, cam, s) {
    const L = s.loose || 0; for (let i = 1; i < LINE.length; i++) { const a = LINE[i - 1], b = LINE[i]; if (b[0] < cam.x - 20 || a[0] > cam.x + 460) continue; drawCord(ctx, cam, cord(a, b, 5 + L * 40, 0), 0, .9); } for (const q of LINE) if (q[0] > cam.x - 20 && q[0] < cam.x + 460) peg(ctx, cam, q, .3);
    if (s.pulse >= 0) for (let i = 1; i < LINE.length; i++) { const a = LINE[i - 1], b = LINE[i]; if (s.pulse >= a[0] && s.pulse < b[0]) { const u = (s.pulse - a[0]) / (b[0] - a[0]), y = a[1] + (b[1] - a[1]) * u + 20 * u * (1 - u); shine(ctx, () => { glow(ctx, s.pulse - cam.x, y - cam.y, 26, '#ffd66b', 1); glow(ctx, s.pulse - 22 - cam.x, y - cam.y, 18, '#d9992b', .7); }); } }          // 현을 타고 달리는 빛이 다음 인형에게 닿는다
  },
  mid(ctx, cam, s) {
    const k = s.slat; if (k > 0) { const x = DOOR * T + 15 / U - cam.x, y0 = FY - 164 / U - cam.y, h = 164 / U * k; ctx.save(); ctx.beginPath(); ctx.rect(x, y0, 92, h); ctx.clip(); drawProp(ctx, 'dkSlat', x, y0 + h - 164 / U); ctx.restore(); }
    const S = s.str, q = quiver(s), d = doll(s, 17); if (!S || !q) return; const t = q.tail; if (S.st === 'fly') { drawCord(ctx, cam, cord([DX, FY - 74], t, 3, 1.5, s.t * 50), .4); return; } if (!d) return; const h = d.at('tipN'), e = 1 - (1 - S.k) ** 2;
    if (S.st === 'drop') { drawCord(ctx, cam, cord(t, h, 26 * e, 0), 0); drawCord(ctx, cam, lay(cord(h, [DX + 26, FY - 74 + 73 * e], 10 + 26 * e), FY - 1), 0); } else drawCord(ctx, cam, cord(t, h, 0, .4 + (S.hum || 0) * 4, s.t * 90), .5 + (S.hum || 0) * .5);
  },
};
