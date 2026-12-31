// ② 하역 선로. 끝에서 분기기를 돌려 빈 화차를 사무소 밑으로 보내고, 그 화차를 딛고 올라간다. 여기서 선로를 돌리는 방법을 익힌다(보스전의 결정타)
import { NIGHT, Plan, T, aside, beam, clamp, drawBuffers, drawProp, ease, gateposts, lamp, mast, put, runBuffers, steps } from './common.js';
import { Points, Wagon } from '../../game/points.js';
import { sfx } from '../../core/audio.js';

const W = 158, G = 22, H = 25, FY = G * T, LEVER = 120.4, SWITCH = 130, TOP = 136, FLAT = FY - 32, OFF = G - 11, REST = 143 * T, FROM = 124.6 * T;          // LEVER: 전환 레버, SWITCH: 분기점, TOP: 비탈이 끝나는 칸, OFF: 사무소 발판의 줄, REST: 화차가 멈추는 자리
const p = new Plan(W, H).box(0, G, W - 1, H - 1, '#').box(26, G - 3, 32, G - 3, '=').box(47, G - 3, 53, G - 1, 'C').box(64, G - 3, 69, G - 3, '=').box(75, G - 3, 80, G - 3, '=').box(97, G - 4, 102, G - 4, '=').box(105, G - 4, 109, G - 4, '=').box(138, OFF, W - 1, OFF, '=');
const DECK = [139, 146, G - 5];          // 멈춘 화차의 윗면

/** 분기기를 돌린다. 쇠끝이 움직여 비탈 레일에 붙는 모습을 가까이서 보여 준다 */
function* turn(s) {
  const h = s.player; h.vx = 0; h.auto = { x: LEVER * T - 12, v: 80 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .2; h.pose = ['use', 1]; s.lever = 1; yield .12; s.lever = 2; const f = s.focus = { x: h.cx, foot: FY }; const x0 = f.x, t0 = s.t; s.pts.turn(1); while (s.t - t0 < .7) { f.x = x0 + (SWITCH * T - 20 - x0) * ease((s.t - t0) / .7); yield .008; } s.flags.points = 1; yield .9; h.pose = null; yield* s.say(h, '됐다. 이제 저쪽 선로로 붙었어.', 1.2); s.focus = null; s.saved = true;
}
/** 제동을 풀면 화차가 분기점을 지나 사무소 밑으로 굴러간다 */
function* roll(s) {
  const h = s.player, w = s.wagon; h.vx = 0; h.auto = { x: FROM - 72, v: 90 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .2; h.pose = ['use', 1]; sfx('latch'); sfx('hush', .7); yield .4; h.pose = null; const f = s.focus = { get x() { return Math.max(h.cx, w.x - 20); }, foot: FY }; w.stop = false; w.v = 20; w.acc = 90; w.max = 150; sfx('freight', .5);
  yield () => w.x > REST - 60; w.acc = 0; yield () => { w.v = Math.max(16, (REST - w.x) * 2.6); return w.x >= REST - .6; }; w.x = REST; w.stop = true; w.v = 0; sfx('clamp'); sfx('thud', .8); s.shake(3); s.flags.parked6 = 1; park(s); yield .8; s.focus = null; yield* s.say(h, '이 정도면 밟고 올라갈 수 있겠다.', 1.2); s.saved = true;
}
function park(s) { for (let x = DECK[0]; x <= DECK[1]; x++) s.map.set(x, DECK[2], '='); }
export const track = {
  id: 'track', ...NIGHT, floor: G, rows: p.rows, start: [2.4, G], air: { sx: 120, dx: 300 }, parts: [['shoe', 107, G - 4]], hues: [[47, 54, 'b']], bare: [[DECK[0], DECK[1] + 1, DECK[2]]],
  rails: [[17, 44, G], [57, 86, G], [92, 115, G]], tracks: [[118, W, G]],
  props: [['ySignB', 7, G], mast(12, G), ['yStack1', 0, G, { far: true }], ['yDrums0', 13.4, G, { far: true }], mast(36, G), ['yHeap0', 48.6, G - 3, { far: true }], ['ySacks0', 54.4, G], mast(60, G), ['yStack2', 69, G, { far: true }], mast(82, G), ['yStack0', 99, G, { far: true }], mast(94, G), ['yBox', 117.4, G, { far: true }], ['ySignC', 131.4, G, { far: true }], ['yOffice', 140, OFF, { far: true, glow: [28, 50, 56, '#c98a3a', .5] }], ['yHeap1', 149, G, { far: true }], mast(121.8, G)],
  signs: [], cps: [[55.4, G], [88.6, G], [118.4, G]], shutters: [['L', 90, G - 7, G - 1, true], ['R', 116, G - 7, G - 1, true]],
  arenas: [{ x0: 91, x1: 115, floor: G, L: 'L', R: 'R', waves: [[['q', 111, G], ['j', 97, G, 1]], [['q', 95.6, G], ['j', 107, G - 4, -1], ['j', 111, G, -1]]] }],
  foes: [['q', 41, G], ['j', 51.6, G - 3, -1], ['q', 82.6, G], ['j', 66.6, G - 3, -1]],
  uses: [{ x: LEVER, y: G, r: 1.8, label: '선로 전환 레버를 당긴다', when: s => !s.flags.points && s.cleared.has(0), act: s => s.run(turn(s)) }, { x: 120.6, y: G, r: 2.2, label: '화차의 제동을 푼다', when: s => s.flags.points && !s.flags.parked6, act: s => s.run(roll(s)) }, { x: 148.6, y: OFF, r: 1.8, label: '사무소로 들어간다', act: s => { s.player.hide = false; s.leave('office'); } }],
  mark: s => { const x = s.player.cx / T; return s.arena || !s.cleared.has(0) || x < 104 ? null : !s.flags.points ? [LEVER, G - 6] : !s.flags.parked6 ? [120.6, G - 6] : s.player.foot > OFF * T + 8 ? s.player.foot > DECK[2] * T + 8 ? [142.4, DECK[2] - 1.6] : [142.4, OFF - 1.4] : [148.6, OFF - 6.2]; },
  setup(s) { s.pts = new Points(s, SWITCH * T, FY, TOP * T, FLAT, s.flags.points ? 1 : 0); s.pts.flat = true; s.lever = s.flags.points ? 2 : 0; const w = s.wagon = new Wagon(s, 'wagon', s.flags.parked6 ? REST : FROM, FY, 1, 0, { pts: s.pts, stop: true }); if (s.flags.parked6) { w.up = w.past = true; park(s); } },
  *enter(s) { s.fadeTo = 0; yield .2; },
  tick(s, dt) {
    steps(s, dt); runBuffers(s, dt); s.pts.update(dt); s.wagon.update(dt); const h = s.player, x = h.cx / T; if (s.cutscene || h.dead) return;
    if (x > 121 && s.cleared.has(0) && !s.flags.points) s.once('stairs', () => s.run((function* () { h.vx = 0; const f = s.focus = { x: h.cx, foot: FY }, x0 = f.x; for (let t0 = s.t; s.t - t0 < 1.2;) { const k = ease((s.t - t0) / 1.2); f.x = x0 + (146 * T - x0) * k; f.foot = FY - 104 * k; yield .008; } yield .5; yield* s.say(h, '저 위가 사무소네. 계단은 막혀 있고.', 1.4); yield* s.say(h, '이 빈 화차를 밑에 대면 올라갈 수 있겠어.', 1.5); s.focus = null; })()));
    if (h.cx > (W - 1.4) * T) h.x = (W - 1.4) * T - h.w / 2;
  },
  under(ctx, cam, s) {
    gateposts(ctx, cam, s); s.pts.drawBack(ctx, cam); rail(ctx, cam); for (let x = 139; x < W; x += 4) post(ctx, cam, x * T + 4, OFF * T + 8, FY); ctx.globalCompositeOperation = 'lighter'; for (const x of [12, 36, 60, 82, 94, 121.8]) beam(ctx, cam, x * T + 22, FY - 138, 138); ctx.globalCompositeOperation = 'source-over'; stairs(ctx, cam);
  },
  mid(ctx, cam, s) { s.pts.draw(ctx, cam); s.wagon.draw(ctx, cam); put(ctx, cam, 'yLever' + s.lever, LEVER * T - 19, FY + 1); drawBuffers(ctx, cam, s); },
  last(ctx, cam, s) { s.pts.shine(ctx, cam); },
};
/** 비탈 끝에서 이어지는 높은 선로 */
function rail(ctx, cam) {
  const g = ctx.g, U = 1.5, x0 = Math.round((TOP * T - cam.x) * U), x1 = Math.round((149 * T - cam.x) * U), y = Math.round((FLAT - cam.y) * U), b = Math.round((FY - cam.y) * U); for (let x = x0 + 26; x < x1; x += 48) { g.fillStyle = '#0a0d16'; g.fillRect(x - 6, y + 6, 12, b - y - 6); g.fillStyle = '#28303f'; g.fillRect(x - 5, y + 6, 10, b - y - 6); g.fillStyle = '#4a566a'; g.fillRect(x - 5, y + 6, 2, b - y - 6); }
  for (let x = x0; x < x1; x += 12) { g.fillStyle = '#0a0a12'; g.fillRect(x, y + 1, 9, 8); g.fillStyle = '#5e3228'; g.fillRect(x + 1, y + 3, 7, 5); g.fillStyle = '#8a4d30'; g.fillRect(x + 1, y + 3, 7, 1); } g.fillStyle = '#0a0a12'; g.fillRect(x0, y - 1, x1 - x0, 5); g.fillStyle = '#74829a'; g.fillRect(x0, y, x1 - x0, 3); g.fillStyle = '#dbe2dd'; g.fillRect(x0, y, x1 - x0, 1);
  g.fillStyle = '#0a0a12'; g.fillRect(x1 - 2, y - 22, 10, 26); g.fillStyle = '#d8573c'; g.fillRect(x1, y - 20, 6, 22); g.fillStyle = '#e4e7df'; g.fillRect(x1, y - 14, 6, 6);
}
function post(ctx, cam, x, y0, y1) { const g = ctx.g, X = Math.round((x - cam.x) * 1.5), Y = Math.round((y0 - cam.y) * 1.5), h = Math.round((y1 - cam.y) * 1.5) - Y; g.fillStyle = '#070a12'; g.fillRect(X - 6, Y, 12, h); g.fillStyle = '#1b2330'; g.fillRect(X - 5, Y, 10, h); g.fillStyle = '#323e50'; g.fillRect(X - 5, Y, 2, h); for (let y = Y + 20; y < Y + h; y += 44) { g.fillStyle = '#070a12'; g.fillRect(X - 7, y, 14, 4); g.fillStyle = '#323e50'; g.fillRect(X - 6, y + 1, 12, 2); } }
/** 막힌 계단: 아래쪽 단이 떨어져 나갔다 */
function stairs(ctx, cam) {
  const g = ctx.g, U = 1.5, X = Math.round((138 * T - cam.x) * U), Y = Math.round((OFF * T - cam.y) * U), n = 7; for (let i = 0; i < n; i++) { const x = X - 4 - i * 9, y = Y + 6 + i * 13; g.fillStyle = '#0a0d16'; g.fillRect(x - 10, y, 14, 5); g.fillStyle = '#4a566a'; g.fillRect(x - 9, y + 1, 12, 2); g.fillStyle = '#28303f'; g.fillRect(x - 9, y + 3, 12, 1); } g.fillStyle = '#0a0d16'; for (let i = 0; i < n * 13 - 4; i++) { const x = X + 2 - Math.round(i * 9 / 13); g.fillRect(x - 1, Y + 6 + i, 5, 1); } g.fillStyle = '#3a475a'; for (let i = 0; i < n * 13 - 6; i++) g.fillRect(X + 2 - Math.round(i * 9 / 13), Y + 6 + i, 2, 1);
  const cx = X - 6, cy = Y - 34; g.fillStyle = '#0a0d16'; g.fillRect(cx - 2, cy, 5, 38); g.fillStyle = '#c9a23a'; g.fillRect(cx - 1, cy, 3, 36); for (let k = 0; k < 3; k++) { g.fillStyle = '#d8573c'; g.fillRect(cx - 1, cy + 4 + k * 12, 3, 5); }
}
