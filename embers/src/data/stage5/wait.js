// ② 빈 대합나루. 건너편에 잠시 붙은 카론의 배에 망자들이 오른다. 닿기 전에 배는 떠나고, 운항 안내에서 폐계류장을 가로지르는 지름길을 찾는다
import { F, H5, Plan, T, TUNNEL, WET, WL, aside, bulk, clamp, ease, far, lines, moorings, post, quay, steps, sway } from './common.js';
import { drawProp, glow, img, wash } from '../../core/assets.js';
import { fresh } from '../../game/boons.js';
import { U } from '../../core/view.js';
import { sfx } from '../../core/audio.js';

const W = 132, FY = F * T, HUT = 106, GATE = 124, DOCK = 92 * T, DY = WL * T - 20 / U;          // DOCK: 카론의 배가 붙은 자리, DY: 그 갑판의 높이
const p = quay(quay(quay(new Plan(W, H5), 0, 22), 46, 51), 104, W - 1).box(78, F, 103, F, '='); for (const x of [78, 91]) p.box(x, F, x, H5 - 1, '#'); p.box(GATE, 0, GATE, F - 8, '#').box(GATE + 1, 0, W - 1, 7, '#');
const SEATS = [-62, -40, 50, 30], PALE = '#9fd4e0';

/** 망자 하나가 동전을 내밀고 배에 오른다. 카론은 말없이 받고 비켜선다 */
function* board(s, i, quick) {
  const c = s.char, a = s.souls[i], k = quick ? .7 : 1; yield a.walk(c.x + 66, 62); a.face = -1; yield .25 * k; a.pose('give' + a.folk, 0); yield .16; a.pose('give' + a.folk, 1); s.coin = { x: a.x - 32, y: a.y - 48, k: 1 }; sfx('coin', .35); yield .45 * k;
  c.pose('take', 0); yield .16; c.pose('take', 1); yield .3 * k; const t0 = s.t, x0 = s.coin.x, y0 = s.coin.y; while (s.t - t0 < .16) { const q = (s.t - t0) / .16; s.coin.x = x0 + (c.x + 38 - x0) * q; s.coin.y = y0 + (c.y - 46 - y0) * q - Math.sin(q * Math.PI) * 5; yield .008; } s.coin = null; c.pose('take', 2); sfx('coin', .8); a.pose('stand' + a.folk, -1, 3); yield .5 * k;
  c.pose('take', 3); yield .34 * k; a.behind = true; a.y = DY; sfx('board', .35); yield a.walk(DOCK + SEATS[i], 54); a.face = 1; a.pose('stand' + a.folk, -1, 3); c.pose('idle'); yield .3 * k;
}
/** 건너편을 바라본다 */
function* across(s) {
  const h = s.player; h.vx = 0; h.face = 1; s.flags.across = 1; const f = s.focus = { x: h.cx, foot: FY }; sfx('oar', .5); yield .5; const x0 = f.x, x1 = DOCK + 34, t0 = s.t; while (s.t - t0 < 2.1) { f.x = x0 + (x1 - x0) * ease((s.t - t0) / 2.1); yield .008; } f.x = x1; yield .3;
  yield* board(s, 0); aside(s, function* () { yield* board(s, 1, true); yield* board(s, 2, true); }()); yield 3.4; const t1 = s.t; while (s.t - t1 < 1.7) { f.x = x1 + (h.cx - x1) * ease((s.t - t1) / 1.7); yield .008; } f.x = h.cx; yield* s.say(h, '이름도, 어디로 가는지도 안 묻네. …저 사람이 카론이구나.', 1.7); s.saved = true;
}
/** 주인공이 나루에 올라서자마자 배가 떠난다 */
function* late(s) {
  const h = s.player, c = s.char, w = s.water; s.flags.late = 1; s.side = []; s.coin = null; s.souls.forEach((a, i) => { if (i < 3) { a.to = null; a.behind = true; a.x = DOCK + SEATS[i]; a.y = DY; a.face = 1; a.pose('stand' + a.folk, -1, 3); } }); c.face = -1; c.pose('push', 0); const f = s.focus = { x: h.cx + 70, foot: FY }; h.auto = { x: 87 * T, v: 162 }; yield .2;
  for (let i = 0; i < 3; i++) { c.pose('push', 2); yield .18; c.pose('push', 3); sfx('oar'); w.splash(s.ship.x - 70, .7); s.ship.go = 60 + i * 55; yield .12; c.pose('push', 4); yield .5; if (i === 0) f.x = 91 * T; c.pose('push', 5); yield .22; c.pose('push', 1); yield .12; if (i === 1) h.auto = { x: 94 * T, v: 162 }; }
  c.pose('idle'); c.face = 1; yield () => !h.auto; h.face = 1; f.x = 98 * T; yield 1.5; for (let i = 0; i < 2; i++) { sfx('oar', .5 - i * .2); yield .8; } s.ship.gone = 1; for (const a of [c, ...s.souls.slice(0, 3)]) a.gone = true; yield* s.say(h, '…한 발 늦었네.', 1.1); f.x = (HUT + 2) * T; yield 1.1; s.saved = true;
}
function* read(s) {
  const h = s.player, again = s.flags.times; h.vx = 0; h.face = 1; h.pose = ['use', 0]; yield .25; h.pose = ['use', 1]; sfx('ui'); s.photo = { n: 'qTimes', t: 0 }; yield 1.1; if (again) { s.finger = s.t; yield () => s.photo.t > 4 || s.skip(); s.photo = null; s.finger = 0; h.pose = null; return; }
  yield* s.say(h, '마지막 배가 끝나면 밤나루에 묶는다….', 1.4); yield .3; yield* s.say(h, '배는 물길을 멀리 돌아서 가네.', 1.3); s.finger = s.t; sfx('tick'); yield .7; yield* s.say(h, '폐계류장을 곧장 가로지르면, 내가 먼저 닿는다.', 1.8); s.photo = null; s.finger = 0; h.pose = null; s.flags.times = 1; s.saved = true; yield .2;
}
/** 폐계류장으로 가는 문의 사슬을 끊는다 */
function* cut(s) {
  const h = s.player; h.vx = 0; h.auto = { x: GATE * T - 17, v: 90 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .2; h.pose = ['use', 1]; sfx('weld'); for (let i = 0; i < 16; i++) { const q = h.hand(); s.fx.sparks(GATE * T - 4, q.y + 4, i % 2 ? '#ffd66b' : '#ffb84a', 3, 130); s.arc = 1; yield .06; } s.arc = 0; s.flags.cut = 1; sfx('snap'); sfx('clink'); s.shake(2); for (let i = 0; i < 9; i++) s.fx.p.push({ x: GATE * T - 4, y: FY - 34, vx: -20 - Math.random() * 90, vy: -Math.random() * 120, g: 640, l: .9, c: ['#6b7a84', '#a0adb0', '#ffb84a'][i % 3], z: 3, solid: 1 }); h.pose = null; yield .3; s.open('G'); s.flags.cut = 1; s.saved = true; yield .5;
}
export const wait = {
  id: 'wait', parts: [['fender', 101, F]], theme: 'canal', amb: 'canal', floor: F, rows: p.rows, start: [2.4, F], air: { ...TUNNEL, dx: 380, every: 14 }, ...WET,
  water: { y: WL, lamps: [[12.4, '#ffcf7a'], [48.6, '#ffcf7a'], [80.6, '#ffcf7a'], [103, '#ffcf7a']] }, boats: [['barge', 29, { nest: true }], ['scow', 36], ['barge', 56.6, { nest: true }], ['scow', 65]],
  props: [post(12), ['qBuoy', 7.4, F], ['qDrum1', 18.4, F], post(48), far('qPier', 47.6, H5 + .1), post(80.2), ...[84, 88, 96, 100].map(x => far('qPile', x, H5 + 4)), post(102.6), ['qHut', HUT, F, { glow: [79, 27, 62, '#b87c34', .8] }], ['qSignB', 118, F], ['qCrates', 126, F], bulk(127.6, 10), ['qCoil', 130, F], ...[33.5, 61.9].map(x => far('qPile', x - .8, H5 + .4))],
  cps: [[49.6, F], [82, F], [116, F]], shutters: [['G', GATE, F - 7, F - 1]],
  foes: [...[-2.7, -1.7, 1.7, 2.7].map(o => ['k', 29 + o, F]), ['u', 50, F, -1], ...[-2.7, -1.8, 1.8, 2.7].map(o => ['k', 56.6 + o, F]), ['r', 112, F], ['u', 119, F, -1]],
  hints: [{ x: 29, y: F - 7, label: '세 번째 공격을 길게 누르고 있으면 작은 적을 앞으로 거두어 모은다', kb: '{attack} 길게', pad: 'X 길게', touch: '공격 길게', far: 2, when: s => s.reaps && !s.used.reap && s.foes.some(f => f.alive && f.light && !f.due) }, { x: 29, y: F - 7, label: '〈거두기〉를 아직 더하지 않았습니다. 대기실의 특수 모루에서 더할 수 있습니다', far: 2, when: s => fresh(s.env).includes('reap') }],
  uses: [{ x: HUT + 3, y: F, r: 2, h: 7.6, label: '운항 안내를 본다', when: s => s.flags.late, act: s => s.run(read(s)) },
    { x: GATE - 1.6, y: F, r: 1.7, h: 6, label: '쇠사슬로 잠긴 문을 살핀다', when: s => s.flags.late && !s.flags.times, act: s => s.mutter('폐계류장으로 가는 문이네. …안내부터 읽어 보자.') },
    { x: GATE - 1.6, y: F, r: 1.7, h: 6, label: '쇠사슬을 녹여 끊는다', when: s => s.flags.times && !s.flags.cut, act: s => s.run(cut(s)) }],
  setup(s) {
    moorings(s, [[1, { x: 33.5, y: F - .9, a: 35.8, b: 42, post: '', near: 1.3 }], [3, { x: 61.9, y: F - .9, a: 64.5, b: 73, post: '', haul: 170, at: -.6 }]]); img.soul_pale ??= wash('soul', PALE, .46);
    s.ship = { x: DOCK, v: 0, go: 0, gone: s.flags.late }; s.shipP = ['qPole', 'qLantern1', 'qFerry'].map(n => s.addProp(n, 0, 0, { far: true, flip: n === 'qFerry' })); s.shipP[1].glow = [6.6, 10, 92, '#c98a3a', .95]; s.char = s.addActor('charon', DOCK / T - .4, DY / T, { fixed: true, behind: true, face: 1 }); s.char.x = DOCK - 6;
    s.souls = [[1, 99.4], [3, 102.6], [0, 105.6], [4, 108.6]].map(([k, x]) => { const a = s.addActor('soul', x, F, { fixed: true, folk: k, walkAnim: 'walk' + k, stride: 6.67, skin: '_pale', alpha: .82, alphaTo: .82, face: -1 }); a.pose('stand' + k, -1, 3); a.t = x; return a; });
    if (s.flags.late) { s.char.gone = true; s.souls.forEach(a => { a.gone = true; }); } else if (s.flags.across) [0, 1, 2].forEach(i => { const a = s.souls[i]; a.behind = true; a.x = DOCK + SEATS[i]; a.y = DY; a.face = 1; }); if (s.flags.cut) s.open('G');
  },
  *enter(s) { s.fadeTo = 0; yield .2; },
  tick(s, dt) {
    const h = s.player, b = s.ship, x = h.cx / T; steps(s, dt); sway(s, dt); if (h.reap) s.used.reap = 1;
    b.v += (b.go - b.v) * Math.min(1, dt * 1.6); const d = b.v * dt, y = DY + Math.sin(s.t * 1.2) * 1.1; b.x += d; s.shipP.forEach((q, i) => { q.hide = !!b.gone; q.x = b.x + [-104, -84, -108][i]; q.y = y - [130, 118, 58][i] / U; }); for (const a of [s.char, ...s.souls]) if (a.behind) { a.x += d; a.y = y; } if (b.v > 20 && Math.random() < dt * b.v * .4) s.water.foam(b.x - 90 + Math.random() * 190, 1);
    const w = s.souls[3]; if (w && !w.gone && s.flags.late && b.gone && w.alphaTo) { w.alphaTo = 0; } if (w && w.alpha <= .02) w.gone = true;
    if (s.cutscene || h.dead) return; if (!s.flags.across && x > 19.4 && h.ground) s.run(across(s)); else if (!s.flags.late && x > 79.4 && h.ground && h.foot < FY + 4) s.run(late(s)); if (x > W - 2.2) s.leave('moor');
  },
  mark: s => !s.flags.late || s.cutscene ? null : !s.flags.times ? [HUT + 3, 8.4] : !s.flags.cut ? [GATE - 1.6, 9] : null,
  mid: lines,
  fore(ctx, cam, s) { if (!s.flags.cut) drawProp(ctx, 'qLock', GATE * T - 8 - cam.x, FY - 62 - cam.y); },
  last(ctx, cam, s) { const c = s.coin; if (c) { drawProp(ctx, 'qCoin', c.x - 3 - cam.x, c.y - 3 - cam.y); ctx.globalCompositeOperation = 'lighter'; glow(ctx, c.x - cam.x, c.y - cam.y, 14, '#c9942c', .8); ctx.globalCompositeOperation = 'source-over'; } if (s.arc) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, GATE * T - 4 - cam.x, FY - 34 - cam.y, 60, '#ffb84a', .7 + Math.random() * .3); ctx.globalCompositeOperation = 'source-over'; } },
  over(g, s, W_, H_) { if (!s.photo || !s.finger) return; const x = Math.round((W_ - 332) / 2), y = Math.round((H_ - 226) / 2) - 20, k = clamp((s.t - s.finger) / .9); g.fillStyle = '#ffb84a'; for (let i = 0; i < 23 * k; i++) if ((i + 40 - Math.floor(s.t * 8)) % 4 && (i < 8 || i > 14)) g.fillRect(x + 54 + i * 9.6, y + 95, 7, 5); },
};
