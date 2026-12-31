// ⑥ 분장실 복도와 무대 탑. 휴관이라 사람은 없고, 거울 불만 켜져 있다. 끊어 낸 것 말고도 현은 아직 많고, 모두 무대 쪽으로 모여든다.
// 복도 → 비계를 타고 조명 다리로 → 돌고 있는 톱니바퀴 위를 건너 → 아무도 없이 저절로 울리는 현 사이로 → 무대 옆 → 방음문
import { Plan, T, aside, steps } from './common.js';
import { cord, crosses, drawCord, drawPlan, peg, shine } from '../../game/thread.js';
import { drawProp, glow } from '../../core/assets.js';
import { ambience, sfx } from '../../core/audio.js';

const F = 27, H = 31, W = 170, FY = F * T, HALL = 17, PIT = [58, 90], A = 15, CLOUD = [72, 13], STEP = [97, 21], HARP = [107, 121], AR = [124, 146], EX = 162, sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, HALL, 44, F - 1, 'r').box(45, 21, 46, F - 1, ':').box(47, 3, 102, F - 1, ':').box(PIT[0], F, PIT[1], H - 1, ':').box(103, 21, 104, F - 1, ':').box(105, HALL, 122, F - 1, ':').box(123, 21, 123, F - 1, ':').box(AR[0], 13, AR[1], F - 1, ':').box(147, 21, 148, F - 1, ':').box(149, HALL, W - 2, F - 1, 'r')
  .box(53, 23, 56, 23, '=').box(48, 19, 51, 19, '=').box(52, A, 60, A, '#').box(CLOUD[0], CLOUD[1], CLOUD[0] + 4, CLOUD[1], '=').box(87, A, 95, A, '#').box(STEP[0], STEP[1], STEP[0] + 4, STEP[1], '=').box(30, F - 3, 33, F - 3, '=').box(31, F - 5, 33, F - 5, '=').box(134, F - 4, 138, F - 4, '=');
const lamp = (x, row) => ['dkLamp', x, row, { glow: [14.7, 35, 62, '#ffc98a', .7] }], van = x => ['wgVan', x, F, { van: 1, glow: [63, 24, 84, '#e8a860', .75] }];
/** 천장을 따라 무대로 모여드는 현. 들어오는 자리의 x. 앞으로 갈수록 늘어난다. CEIL: 방마다 [왼쪽 끝, 천장의 줄] */
const LINES = [1.4, 20, 38, 62, 84, 110, 131], CEIL = [[1, HALL], [45, 21], [47, 3], [103, 21], [105, HALL], [123, 21], [124, 13], [147, 21], [149, HALL]], DOOR = F - 7.3;
/** 천장에 붙어 가다가 문틀을 만나면 벽을 타고 내려가 문 밑으로 지나간다 */
const PATHS = LINES.map((x0, n) => {
  const o = 6 + n * 4, at = CEIL.findLastIndex(q => q[0] <= x0), pts = [[x0 * T, CEIL[at][1] * T], [x0 * T, CEIL[at][1] * T + o]], to = (x, y) => { const [a, b] = pts.at(-1), k = Math.ceil(Math.hypot(x - a, y - b) / 110); for (let i = 1; i <= k; i++) pts.push([a + (x - a) * i / k, b + (y - b) * i / k]); };
  for (let i = at + 1; i < CEIL.length; i++) { const [X, r] = CEIL[i], q = CEIL[i - 1][1], x = X * T + (r > q ? -o : o); to(x, q * T + o); to(x, r * T + o); } const x = (EX - 1.6) * T + n * 7; to(x, HALL * T + o); to(x, DOOR * T); return pts;
});
/** 복도를 가로지르는 현 넷. 위쪽 끝, 아래쪽 끝, 차례 */
const WIRES = [[109, 111.6], [113.6, 111.4], [115.4, 118], [120, 117.6]].map(([a, b], i) => ({ a: [a * T, HALL * T + 3], b: [b * T, FY - 2], i })), BEAT = .62, CYCLE = 3.1, WARN = .72, SNAP = .13;

/** 방음문을 열면 추격 내내 들리던 소리가 사라진다 */
function* open(s) {
  const h = s.player, d = s.prop('stage'); h.auto = { x: (EX - 1.4) * T, v: 90 }; yield () => !h.auto; h.face = 1; s.focus = { x: EX * T, foot: FY }; h.pose = ['use', 0]; yield .35; h.pose = ['use', 1]; sfx('heavydoor'); yield .75; ambience('none'); s.still = 1; d.n = 'dkStage1'; d.glow = [42, 70, 96, '#f0b468', 1]; h.pose = null; yield 2; h.auto = { x: EX * T, v: 90 }; yield () => !h.auto; yield .25; h.hide = true; s.leave('theater'); yield 9;
}

export const wing = {
  id: 'wing', parts: [['clip', CLOUD[0] + 2.4, CLOUD[1]]], theme: 'dawn', skin: 'dock', amb: 'dock', floor: F, rows: p.rows, start: [3.6, F], air: { sky: 1, layers: [] }, aura: '#4a3a66', pool: '#7a5a5e', fence: true, dado: F - 5, bare: [[CLOUD[0], CLOUD[0] + 5, CLOUD[1]], [STEP[0], STEP[0] + 5, STEP[1]], [30, 34, F - 3], [31, 34, F - 5], [134, 139, F - 4]],
  props: [['wgDoor2', 1, F], ['wgCall', 7.2, F - 4.4], ['wgRoom1', 12, F], van(16), ['wgRoom2', 24.6, F], ['dkCrate2', 30, F], ['dkCrate1', 31, F - 3], ['wgPost0', 27.9, F - 3.4], van(35.2), lamp(10.2, 19.7), lamp(28.6, 19.7), lamp(43, 19.7), ['dkCase', 8, F],
    ['wgScaf', 47.4, F], ['wgDrop', 65.2, 15.2], ['wgWinch', 92, F], ['wgWarn', 57.2 - 2.75, F], ['wgWalk0', 52, A + 98 / 24 - 40 / 24], ['wgWalk1', 87, A + 98 / 24 - 40 / 24], ['dkRack', 97, F], lamp(48.8, 5.7), lamp(99.2, 5.7),
    ['wgGear0', PIT[0], H + 1.1, { gear: 0 }], ['wgGear0', PIT[0] + 16.5, H + 1.1, { gear: 3 }],
    lamp(106.4, 19.7), lamp(121, 19.7), ['dkCase', 119.4, F], ['dkSun', 125.6, F], ['dkShelf', 139.8, F], lamp(131.6, 15.7), lamp(141, 15.7), ['wgRoom3', 152.4, F], ['wgPost1', 156.4, F - 3.4], ['dkStage0', EX - 64 / 24, F, { id: 'stage' }], lamp(150.8, 19.7), lamp(166.4, 19.7), ['dkCase', 165.4, F]],
  signs: [['lfPipe', 61, 3], ['lfPipe1', 80, 3], ['lfCloud0', CLOUD[0] - 8 / 24, 3], ['dkMoon', 66, 3], ['dkRope', 82.4, 3], ['lfCloud1', STEP[0] - 8 / 24, STEP[1] - 10], ['wgRopes', STEP[0] - 8 / 24, 3], ['dkHoist', 92.2, 3], ['wgSign', 101, 19.6], ['lfCloud0', 134 - 8 / 24, F - 14]],
  cps: [[43.4, F], [101.6, F], [151, F]], shutters: [['L', 123, 21, F - 1, true], ['R', 147, 21, F - 1, true]], arenas: [{ x0: 124, x1: 146, floor: F, L: 'L', R: 'R', waves: [[['w', 128, F - 6, 1], ['p', 143.4, F, -1]], [['y', 144, F, -1], ['w', 136.4, F - 7, -1], ['p', 126.6, F, 1]]] }],
  rings: [[66, 7], [82, 7]], perches: [[65, 5.75], [70.4, 5.75], [82.4, 5.75], [130, F - 7.3], [136.4, F - 7], [141.6, F - 5.5], [127.2, F - 7], [132, F, true], [140.4, F, true], [128, F, true], [145, F, true], [74, CLOUD[1], true], [55, A, true], [90, A, true]],
  foes: [['p', 14, F, -1], ['y', 22.6, F, 1], ['w', 29.4, F - 8, -1], ['p', 40.4, F, -1], ['w', 70.4, 5.75, -1], ['p', 92.6, A, -1], ['y', 99.4, F, -1]],
  hints: [{ x: 66.4, y: 10.4, far: 3.2, label: '고리에 케우스를 건다', kb: '{hook}', pad: 'RB', touch: '케우스', f: A, use: 'hook' }],
  uses: [{ x: EX, y: F, r: 2, h: 8.6, label: '방음문을 연다', when: s => s.cleared.has(0), act: s => s.run(open(s)) }], mark: s => s.cleared.has(0) && s.player.cx > 140 * T ? [EX, F - 8.6] : null,
  setup(s) {
    s.gearT = 0; s.beat = -1; for (const q of s.foes) { q.x0 = q.cx; if (q.sleep && !(q.cx > 98 * T)) q.sleep(); } if (s.cp >= 0) s.foes = s.foes.filter(q => q.cx > s.cps[s.cp].x - 20);
    s.vans = s.props.filter(q => q.van); for (const v of s.vans) { v.lit = v.glow; v.glow = null; v.k = 0; }
  },
  *enter(s) { s.fadeTo = 0; if (s.cp >= 0 || s.again) { yield .2; return; } const h = s.player; h.auto = { x: 5.6 * T, v: 90 }; yield () => !h.auto; yield* s.say(h, '분장실이네. 오늘은 휴관이라 비어 있고.', 1.5); s.saved = true; },
  tick(s, dt) {
    const h = s.player, x = h.cx / T; steps(s, dt); s.gearT += dt; for (const q of s.props) if (q.gear !== undefined) q.n = 'wgGear' + (Math.floor(s.gearT * 9) + q.gear) % 6;
    for (const v of s.vans) if (!v.k && h.cx > v.x + 20) { v.k = 1; sfx('lamp', .5); aside(s, (function* () { for (const q of [0, 1, 0, 1]) { v.glow = q ? v.lit : null; yield .07; } })()); }
    if (s.cutscene || h.dead) return;
    if (!s.resting) for (const d of s.foes) { if (d.st === 'limp' && Math.abs(d.cx - h.cx) < (d.foot < FY - 20 ? 7.5 : 9.5) * T && Math.abs(d.foot - h.foot) < 90 && s.sees(d)) d.wake(); if (d.st === 'off' && h.cx > d.cx + 2.6 * T && s.sees(d)) d.wake(s); }
    if (x > 20) s.once('many', () => s.mutter('끊어도 끊어도 또 있네. 전부 저 앞으로 이어져 있어.', 2.4)); if (x > 47.6) s.once('tower', () => s.mutter('무대 장치가 저 혼자 돌고 있어. 위로 건너자.', 2.2));
    if (x > 153.6 && s.cleared.has(0)) s.once('empty', () => s.mutter('여기까지 한 사람도 없었어. 여기라면 휘말릴 사람이 없다.', 2.6));
    // 저절로 울리는 현: 차례로 한 줄씩, 먼저 점선이 짙어진 다음 튕긴다
    const near = x > HARP[0] - 8 && x < HARP[1] + 5; if (near) { s.beat = Math.max(0, s.beat) + dt; for (const w of WIRES) { const t = (s.beat - w.i * BEAT + CYCLE * 9) % CYCLE; if (t < WARN) w.did = 0; else if (!w.did) { w.did = 1; sfx('pluck', .8); } if (w.did === 1 && t < WARN + SNAP && crosses(w.a, w.b, h, 1) && h.damage(11, sign(h.cx - (w.a[0] + w.b[0]) / 2) || -1, s)) w.did = 2; } } else s.beat = -1;
  },
  under(ctx, cam, s) {
    // 천장의 현. 방음문이 열리면 울림이 멎는다
    PATHS.forEach((q, n) => { for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], flat = a[1] === b[1]; if (b[0] > cam.x - 20 && a[0] < cam.x + 660) drawCord(ctx, cam, cord(a, b, flat && b[0] - a[0] > 60 ? 3 : 0, s.still ? 0 : .35, s.t * 7 + n * 2 + i), 0, .85); } });
    ctx.fillStyle = '#0d0a16'; for (let i = 0; i < 4; i++) { ctx.globalAlpha = .22; ctx.fillRect(PIT[0] * T - cam.x, FY + 12 + i * 13 - cam.y, (PIT[1] - PIT[0] + 1) * T, 64); } ctx.globalAlpha = 1;
  },
  mid(ctx, cam, s) {
    // 화장대의 불이 켜지기 전에는 거울이 어둡다
    for (const v of s.vans) if (!v.glow) { ctx.globalAlpha = .5; ctx.fillStyle = '#1b1226'; for (const x of [13, 113 - 2]) ctx.fillRect(v.x + (x === 13 ? 13 : 107) / 1.5 - cam.x, v.y + 3 / 1.5 - cam.y, 68 / 1.5, 64 / 1.5); ctx.globalAlpha = 1; }
    if (cam.x < (HARP[1] + 4) * T && cam.x > (HARP[0] - 34) * T) for (const w of WIRES) {
      const t = s.beat < 0 ? CYCLE - .1 : (s.beat - w.i * BEAT + CYCLE * 9) % CYCLE, mx = w.a[0]; peg(ctx, cam, w.a, t < WARN ? .3 + t : .4); peg(ctx, cam, w.b, t < WARN ? .3 + t : .4); if (s.still) { drawCord(ctx, cam, cord(w.a, w.b, 10, 0), 0); continue; }
      if (t < WARN) { drawPlan(ctx, cam, w.a, w.b, t / WARN, s.t); drawCord(ctx, cam, cord(w.a, w.b, 9 * (1 - t / WARN), 0), .1); } else if (t < WARN + .3) { const k = Math.exp(-(t - WARN) * 9); drawCord(ctx, cam, cord(w.a, w.b, 0, 5 * k, s.t * 160), t < WARN + SNAP ? 1 : .4); if (t < WARN + .16) shine(ctx, () => { for (let i = 0; i < 6; i++) glow(ctx, w.a[0] + (w.b[0] - w.a[0]) * i / 5 - cam.x, w.a[1] + (w.b[1] - w.a[1]) * i / 5 - cam.y, 24, '#ffd66b', 1 - (t - WARN) / .16); }); } else drawCord(ctx, cam, cord(w.a, w.b, 9, .3, s.t * 6 + mx), 0);
    }
  },
};
