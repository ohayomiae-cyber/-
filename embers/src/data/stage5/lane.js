// ⑤ 밤나루로 가는 물가 길. 매달아 올린 배들을 딛고 배 고치는 터를 지나, 줄배의 줄을 당겨 너른 물을 건넌다. 건너는 동안 다른 물길로 가는 카론의 마지막 배가 보인다
import { F, H5, Plan, T, TUNNEL, WET, WL, bulk, clamp, far, post, quay, steps } from './common.js';
import { FOES } from '../../game/foes.js';
import { cord, hang, hitch } from '../../game/water.js';
import { drawProp, glow } from '../../core/assets.js';
import { U, view } from '../../core/view.js';
import { sfx } from '../../core/audio.js';

const W = 152, FY = F * T, YARD = [45, 76], FAR = 124, HANG = [[27, 14], [35, 11]], HALF = 88, RISE = 35;          // HANG: 매달아 올린 배의 [첫 칸, 갑판의 줄], HALF: 줄배의 반폭, RISE: 갑판에서 줄까지의 높이
const NEAR = (YARD[1] + 1) * T + 3 + HALF, OVER = FAR * T - 3 - HALF, V = 52, STAY = [75.4, 124.3], ROPE = STAY.map(x => [x * T + 8, FY - RISE]);          // NEAR, OVER: 줄배가 이쪽 · 건너편에 닿은 자리
const p = quay(quay(quay(new Plan(W, H5), 0, 24), ...YARD), FAR, W - 1); for (const [x, y] of HANG) p.box(x, y, x + 5, y, '='); p.box(50, 14, 55, 14, '=').box(58, 11, 63, 11, '=').box(66, 14, 71, 14, '=');
/** 줄배 위에 소환진으로 나오는 몹. [글자, 배의 가운데에서 떨어진 거리] */
const FIRST = [['k', -74], ['k', -58], ['k', 58], ['k', 74]], SECOND = [['r', 34], ['u', -60], ['u', 72]];

/** 줄배 위로 몹을 부른다. 이미 잡은 것은 나오지 않는다 */
function board(s, key, list) {
  const R = s.raft; return list.map(([k, o], i) => { const id = `${key}.${i}`; if (s.slain.has(id)) return null; const had = s.foes.find(f => f.id === id); if (had) return had; const f = new FOES[k](R.x + o, R.top(R.x + o), s); f.id = id; f.face = o < 0 ? 1 : -1; f.hide().arrive(s, i * .14); s.foes.push(f); return f; }).filter(Boolean);
}
/** 줄을 잡아당기면 배가 물살을 타고 줄을 따라 미끄러진다 */
function* pull(s) {
  const h = s.player, R = s.raft; h.vx = 0; h.auto = { x: R.x + 4, v: 96 }; yield () => !h.auto; h.face = 1; yield .1;
  for (let i = 0; i < 3; i++) { h.pose = ['pull', 0]; yield .16; h.pose = ['pull', 1]; s.tug = 1; sfx(i ? 'row' : 'creak', .8); if (!i) sfx('taut', .5); R.pull = 2; R.go(OVER, 18 + i * 17); s.water.foam(R.x0, 4); yield .3; } h.pose = null; R.go(OVER, V); s.cross = { t: 0 };
}
/** 줄배: 건너는 동안 두 번 몹이 올라온다. 두 번째에는 홋줄뱀이 줄을 휘감아 배가 멈춘다 */
function drift(s, dt) {
  const R = s.raft, h = s.player, c = s.cross, k = (R.x - NEAR) / (OVER - NEAR), side = h.deck === R || !h.ground ? 0 : h.cx < NEAR - HALF ? NEAR : h.cx > OVER + HALF ? OVER : 0;
  if (side && Math.abs(R.x - side) > 3 && !(c && side === OVER)) { if ((s.alone = (s.alone || 0) + dt) > .7) { s.cross = null; R.go(side, 130); } } else s.alone = 0;          // 배만 떠내려가면 사람이 있는 쪽으로 되돌아온다
  if (!c || !s.cross) return; c.t += dt; if (Math.random() < dt * 5) s.water.foam(R.x1, 1); if (!c.hold && (c.ck = (c.ck || 0) - dt) < 0) { c.ck = 1.5; sfx('creak', .16, .8); }
  if (c.t > .9) s.once('last', () => s.mutter('저 등불, 마지막 배네. …제때 왔어.', 2));
  if (!c.a && k > .24) { c.a = 1; if (board(s, 'w0', FIRST).length) { Object.assign(R, { nest: true, tipped: true, tipT: 0, way: h.cx < R.x ? -1 : 1 }); sfx('row', .8); } }
  if (!c.b && k > .58) { c.b = 1; const l = board(s, 'w1', SECOND); if (l.length) { c.hold = l; R.pull = 6; R.go(R.x + 5, 40); s.tug = 1; sfx('taut'); sfx('bump', .6); s.shake(3); s.water.splash(R.x1, .7); } }
  if (c.hold) for (const f of c.hold) if (f.alive && (f.st === 'vault' || f.st === 'land')) f.x = clamp(f.x, R.x0 + 6, R.x1 - 6 - f.w);          // 삿대로 뛰어넘어도 배 밖으로는 나가지 않는다
  if (c.hold && !c.hold.some(f => f.alive)) { c.hold = null; R.pull = 1.6; R.go(OVER, V); s.tug = .6; sfx('creak', .7); sfx('row', .6); }
  if (Math.abs(R.x - OVER) < 1.5) { s.cross = null; R.pull = 5; R.slam(R.x1, .7); s.water.splash(R.x1 + 2, .5); sfx('bump', .8); s.shake(2); }
}
export const lane = {
  id: 'lane', parts: [['shackle', 61, 11]], theme: 'canal', amb: 'canal', floor: F, rows: p.rows, start: [2.4, F], air: { ...TUNNEL, dx: 820, every: 15 }, ...WET, bare: [...HANG.map(([x, y]) => [x, x + 6, y]), [50, 56, 14], [58, 64, 11], [66, 72, 14]],
  water: { y: WL, lamps: [[9.8, '#ffcf7a'], [47.8, '#ffcf7a'], [64.8, '#ffcf7a'], [129.8, '#ffcf7a'], [143, '#ffcf7a']] }, boats: [['raft', NEAR / T]],
  props: [['qNet', 3.6, F], post(9.2), ['qCrates', 12, F], bulk(17.4, 9), ['qBuoy', 19.4, F], far('qPile', 25.4, H5 + 3), far('qWreck', 29.6, WL + 3), bulk(33.4, 8.6), far('qPile', 42.4, H5 + 2),
    post(47.2), ['qCareen0', 49.5, F], ['qTar0', 56, F, { id: 'tar', glow: [15, 26, 44, '#e0641e', .8] }], ['qBench', 58.9, F], ['qRack', 57.75, F], post(64.2), ['qCareen1', 65.5, F], bulk(53, 8.4), bulk(70.6, 8.4), ['qSignR', 72.9, F], ['qStay', STAY[0], F],
    far('qPile', 88, H5 + 2.6), bulk(91, 9), far('qPier', 98.6, H5 + .1), far('qWreck', 104, WL + 2.6, { flip: true }), bulk(109.4, 8.6), far('qPile', 114.6, H5 + 1.4),
    ['qStay', STAY[1], F], post(129.2), ['qDrum0', 132, F], ['qDrum1', 134.2, F], ['qNet', 137.4, F], post(142.4), ['qCoil', 145, F], ['qSignC', 147.6, F]],
  signs: HANG.flatMap(([x, y]) => [['qChain', x + 5 / 2 + .3, y - 92 / 24 - 328 / 24], ['qHung', x - .5, y - 92 / 24]]),
  cps: [[23, F], [48.2, F], [126.8, F]], shutters: [['L', YARD[0] + 1, F - 7, F - 1, true], ['R', YARD[1], F - 7, F - 1, true]],
  arenas: [{ x0: 47, x1: 75, floor: F, L: 'L', R: 'R', waves: [[['r', 57.2, F, -1], ['u', 65, F, -1], ['k', 68, 14], ['k', 70, 14]], [['u', 61, 11, -1], ['r', 49, F, 1], ['u', 73.6, F, -1], ['k', 52, 14], ['k', 54, 14]]] }],
  foes: [['u', 16.6, F, -1], ['r', 21.4, F], ['k', 29, 14], ['k', 31.6, 14], ['u', 38.6, 11, -1], ['r', 131, F], ['u', 136.4, F, -1], ['u', 140.6, F, -1]],
  uses: [{ x: NEAR / T, y: F, r: 5, h: 6.4, label: '줄을 당겨 건너간다', when: s => s.player.deck === s.raft && !s.cross && Math.abs(s.raft.x - NEAR) < 4, act: s => s.run(pull(s)) }],
  mark: s => { const x = s.player.cx / T; return s.arena || s.cross ? null : x > 126 ? [W - 2.6, 9.6] : s.cleared.has(0) && x > 56 && x < 90 && Math.abs(s.raft.x - NEAR) < 4 ? [NEAR / T, 11] : null; },
  setup(s) { const R = s.raft = s.decks[0]; R.gear = [['qStay', -100], ['qStay', 100]]; R.x = R.home = s.cp >= 2 ? OVER : NEAR; R.go(R.x, V); s.tug = 0; s.ship = 0; },
  *enter(s) { s.fadeTo = 0; yield .2; },
  tick(s, dt) {
    const h = s.player, x = h.cx / T; steps(s, dt); drift(s, dt); s.tug = Math.max(0, s.tug - dt * 1.8); if (s.cross || s.ship) s.ship += dt; const q = s.prop('tar'); q.n = 'qTar' + Math.floor(s.t * 5) % 3; q.glow[4] = .7 + Math.sin(s.t * 9) * .06 + Math.sin(s.t * 23) * .05;
    if (x > 134 && (s.bail = (s.bail ?? .4) - dt) < 0) { s.bail = 1.46; const k = clamp((x - 134) / 16); sfx('drops', .12 + k * .3); }          // 다음 방에서 카론이 물을 푸는 소리
    if (s.cutscene || h.dead) return; if (s.cleared.has(0) && x > 47 && x < 74) s.once('yard', () => s.mutter('화덕이 아직 따뜻해. 밤나루 쪽은 지금도 쓰는 거네.')); if (x > W - 2.4) s.leave('ferry');
  },
  /** 멀리 다른 물길로 지나가는 마지막 배. 화면의 도트로 찍는다 */
  air0(g, cam, s) {
    if (!s.ship || s.ship > 17) return; const x = Math.round(-190 + (view.w + 400) * s.ship / 17 - (s.player.cx - s.raft.x) * .35), y = Math.round((s.water.y - cam.y) * U) - 14 + Math.round(Math.sin(s.t * 1.3)), n = [0, 1, 2, 2, 3, 0][Math.floor(s.t * 2.4) % 6]; drawProp(g, 'qLast' + n, x, y - 94); g.globalCompositeOperation = 'lighter'; glow(g, x + 25, y - 56, 54, '#c98a3a', .85); g.globalCompositeOperation = 'source-over';
  },
  mid(ctx, cam, s) {
    const R = s.raft, y = o => [R.x + o, R.top(R.x + o) - RISE], j = s.tug * Math.sin(s.t * 60) * 2, L = [[ROPE[0], y(-100)], [y(-100), y(100)], [y(100), ROPE[1]]]; L.forEach(([a, b], i) => { const l = Math.abs(b[0] - a[0]); if (l > 4) cord(ctx, cam, hang(a, b, (i === 1 ? 2 : Math.min(15, l * .035)) * (s.cross?.hold ? .3 : 1) + j, Math.max(6, Math.round(l / 30))), 4, 0); });          // 이쪽 기둥 → 배의 두 기둥 → 건너편 기둥
    if (s.cross?.hold) for (const f of s.cross.hold) if (f.alive && f.px !== undefined && !f.spawning && !f.free) hitch(ctx, cam, f.px, R.top(f.px) - RISE - 5, 13, 1);          // 줄을 휘감은 홋줄뱀
  },
};
