// ⑦ 지하 집중치료실. 병동에서 내려온 관이 낡은 침대 하나로 모인다. 아스클레피오스는 침대 뒤에서 일어나지 않는다.
// 들어가기 전에 차단기를 올려 승강기를 살리고, 금빛 관이 뚫고 지나간 산소 배관을 때운다. 싸움이 끝나면 살려 둔 승강기로 곧장 병동에 올라간다
import { F, H, T, Plan, cool, drawWeld, mine, weldAt } from './common.js';
import { Asclepius, drawTubes, drawWard, tubesOf } from '../../game/asclepius.js';
import { addHeart, goldTube } from '../../game/hospital.js';
import { drawScar } from '../../game/serpent.js';
import { glow } from '../../core/assets.js';
import { U } from '../../core/view.js';
import { ambience, sfx } from '../../core/audio.js';

const X0 = 28, X1 = 58, C = 43, W = 60, EL = 9.8, BK = 7.2, VX = 16.2, PX = 19.4, GX = 22.4, WY = F * T - 56, ARENA = { x0: X0 * T, x1: X1 * T, y: F * T }, L = X0 + .5, R = X1 - .5, TOP = 8.3;
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, 8, X0 - 1, F - 1, ':').box(X0, 4, X1 - 1, F - 1, ':');
const PIPES = [{ pts: [[L, 15.8], [L, TOP], [R, TOP], [R, 15.8]], joints: [[L, 15, 1, 0], [L, 11.4, 1, 0], ...[-11.6, -8.6, -5.6, 0, 5.6, 8.6, 11.6].map(d => C + d).map(x => [x, TOP, 0, 1]), [R, 11.4, -1, 0], [R, 15, -1, 0]] }, { pts: [[VX - .4, 16.6], [VX - .4, 16.1], [GX + 1.6, 16.1], [GX + 1.6, 16.6]], joints: [] }];
const man = s => s.actors.find(a => a.sheet === 'asclepius'), bed = s => s.actors.find(a => a.sheet === 'sickbed'), MAN = a => ({ get cx() { return a.x; }, get foot() { return a.y; }, get top() { return a.y - 68; } });

function* meet(s) {
  const h = s.player, m = man(s), b = bed(s), who = MAN(m); s.flags.saw = 1; h.vx = 0; s.shut('L'); h.auto = { x: (C - 9.4) * T, v: 70 }; s.focus = { x: C * T, foot: F * T }; yield 1.5; m.pose('idle', 0); sfx('rattle', .5); yield .5; m.pose('idle', -1, 5); yield () => !h.auto; h.face = 1; yield .8;           // 등 뒤의 금빛 뱀이 먼저 고개를 돌린다
  yield* s.say(h, '기록 봤어. 이 사람, 오래전에 이미 떠났잖아.', 1.8); yield .5; yield* s.say(who, '그렇지 않다. 심장이 멎었을 때도 내 손을 쥐고 있었다.', 2.1); s.focus = { x: (C - 9) * T, foot: F * T }; yield .5; yield* s.say(who, '하루만 더 해 보자고 했지. 그게 여기까지 왔다.', 2); yield 1; s.focus = { x: C * T, foot: F * T }; yield .7;              // 침대 곁에 허리 높이로 쌓인 경과 기록
  yield* s.say(h, '그래서 위에 있는 사람들 걸 끌어다 쓰는 거야?', 1.6); yield* s.say(who, '나누어 받는 것뿐이다. 아무도 죽지 않을 만큼만.', 1.8); yield .4;
  yield* s.say(h, '위에 있는 사람들도 죽어 가. 관을 끊어.', 1.7); yield .7; yield* s.say(who, '잠깐. 방금 내 손을 잡았다.', 1.9); yield .5;
  b.pose('finger', 0); yield .5; b.pose('finger', 1); yield .2; b.pose('finger', 2); s.flags.pulse = 44; s.showPulse = 1; sfx('beep', 1, .8); yield 1; b.pose('finger', 1); yield .2; b.pose('finger', 0); yield .5;                    // 손가락이 정말로 움직인다. 같은 순간 동료의 숫자가 떨어진다
  h.pose = ['use', 0]; yield 1; h.pose = null; b.pose('old', 0); yield* s.say(h, '…동료가 위에 있어. 여기서 끊어야겠다.', 1.5); s.showPulse = 0; s.title = { t: 0, zone: '의술의 신', name: '아스클레피오스' }; sfx('rattle'); yield 1.9; begin(s);
}
function begin(s) { s.flags.met = 1; s.flags.scar = 0; s.bounds = [ARENA.x0, ARENA.x1]; s.boss = new Asclepius(ARENA, s, man(s), bed(s)); s.tubes = s.boss.tubes; s.ward = s.boss.ward; s.saved = true; }

function* down(s) {                                                    // 마지막 관이 끊어진 뒤에도 그는 자기 힘으로 몇 번 더 기운을 불어넣는다
  const h = s.player, m = man(s), b = bed(s), who = MAN(m); s.msg = s.aside = null; h.vx = 0; s.flags.over = 1; for (const q of s.hearts) if (q.id !== 'mine') q.mute = 1; m.pose('strain', 0); yield 1.2; s.boss = null; s.focus = { x: C * T, foot: F * T }; h.auto = { x: (h.cx < C * T ? C - 7.4 : C + 7.4) * T, v: 80 }; yield () => !h.auto; h.face = Math.sign(C * T - h.cx) || 1;
  for (const [a, w, v] of [[.42, .7, 1], [.42, .9, .85], [.5, 1.2, .7], [.6, 1.7, .5], [.7, 2.3, .3]]) { m.pose('press', 1); sfx('breathOut', v); b.pose('old', v > .4 ? 1 : 0); s.glowK = v; yield a; m.pose('press', 0); b.pose('old', 0); s.glowK = 0; yield w; }
  s.hearts.find(q => q.id === 'mOld').flat = 1; b.pose('finger', 0); yield 2.6; s.focus = { x: C * T, foot: F * T + 6 }; yield 1.4; b.pose('old', 0); m.pose('rest', -1, 1.6); yield 1.6; s.photo = { n: 'grip1', t: 0 }; yield 3; yield* s.say(who, '쥐고 있던 건… 나였구나.', 2.2); s.photo = null; yield 1.8;                        // 이불 밖의 손은 다시 움직이지 않는다. 환자의 손은 펴져 있고, 놓지 않은 것은 자기 손이었다
  m.pose('clock', 0); yield .8; s.focus = { x: C * T, foot: 15.4 * T }; yield 2.2; yield* s.say(who, '사망 시각….', 1.5); yield 1; yield* s.say(who, '오전 4시 17분.', 2.2); yield .8; s.focus = { x: C * T, foot: F * T }; m.pose('close', -1, 1.2); yield 2.6;
  s.flags.pulse = 63; s.showPulse = 1; Object.assign(mineOf(s), { bpm: 63, base: 63, vary: 6, mute: 0, vol: .7, x: undefined }); h.pose = ['use', 0]; yield 3.4; h.pose = null; s.showPulse = 0; s.bounds = null; s.open('L'); ambience('ward'); s.focus = { x: (EL + 5) * T, foot: F * T }; yield .8; sfx('green'); s.prop('elev').n = 'elev1'; sfx('doors'); yield 1.4; s.focus = null; s.saved = true;                                   // 아까 살려 둔 승강기가 문을 열고 기다린다
}
const mineOf = s => s.hearts.find(q => q.id === 'mine');
/** 내려간 차단기를 올린다. 승강기와 집중치료실 문이 함께 살아난다 */
function* power(s) {
  const h = s.player; h.auto = { x: (BK + .4) * T, v: 80 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .35; h.pose = ['use', 1]; s.prop('breaker').n = 'breaker1'; s.flags.power = 1; sfx('lever'); s.fx.sparks((BK + 1.1) * T, F * T - 64, '#ffd9a0', 10); yield .3; sfx('lamp'); s.light('e', 1); s.light('p', 1); h.pose = null; lit(s); s.focus = { x: (EL + 3) * T, foot: F * T }; yield .8; yield* s.say(h, '승강기도 살아났네. 올라갈 땐 이걸 타면 되겠다.', 1.7);
  s.focus = { x: (X0 - 2) * T, foot: F * T }; yield .7; s.open('L'); yield .8; s.focus = { x: PX * T, foot: F * T }; sfx('steam'); yield 1; yield* s.say(h, '산소는 저기서 새고 있었구나. 금빛 관이 배관을 뚫고 지나갔어.', 2); s.focus = null; s.saved = true;
}
const lit = s => { s.prop('elev').glow = [44, 50, 70, '#a8842e', .8]; s.prop('breaker').glow = [8, 49.5, 18, '#27b37f', .7]; };
function* turn(s, open) { const h = s.player; h.auto = { x: (VX + .2) * T, v: 80 }; yield () => !h.auto; h.face = 1; sfx('valve'); for (let i = 1; i <= 6; i++) { s.prop('valve').n = 'valve' + (open ? (12 - i) % 4 : i % 4); h.pose = ['use', i % 2]; yield .13; } h.pose = null; }
/** 밸브를 잠그고, 금빛 관을 위로 밀어 올리고, 끊어진 자리를 때운다. 다 때우고 나니 바로 위에 똑같은 자국이 하나 더 있다 */
function* weld(s) {
  const h = s.player; yield* turn(s, false); s.flags.closed = 1; s.want = -1.9; sfx('steam', .5); yield .5; h.auto = { x: (PX - .7) * T, v: 80 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .3; h.pose = ['use', 1]; sfx('squeak'); while (s.lift < 1) { s.lift = Math.min(1, s.lift + .05); yield .03; } sfx('clink'); yield .35; h.pose = null;
  yield* weldAt(s, PX - .7, (PX + .75) * T, WY, () => { s.prop('riser').n = 'riser1'; s.flags.welded = 1; }); s.photo = { n: 'weld0', t: 0 }; yield 1.7; s.photo.n = 'weld1'; sfx('ui'); yield 1.9; for (const n of [2, 3, 4]) { s.photo.n = 'weld' + n; if (n === 2) sfx('step'); yield .55; } yield .4; s.photo.n = 'weld5'; yield 1.3;
  yield* s.say(h, '…내가 이곳에 온 적이 있었나?', 2.4); s.photo = null; yield .5; s.focus = null; s.saved = true;
}
/** 밸브를 열면 압력이 오르고, 위층에서 한 사람이 자기 속도로 숨을 쉰다 */
function* flow(s) {
  const h = s.player; yield* turn(s, true); s.flags.oxy = 1; s.want = .1; s.focus = { x: (GX - 2) * T, foot: F * T }; sfx('gauge'); yield 2; const v = s.hearts.map(m => m.vol); for (const m of s.hearts) m.vol = 0; yield .6; s.focus = { x: PX * T, foot: F * T }; for (const [a, b, c] of [[.9, 1.5, 1], [.7, 1, .8], [1.3, 1.6, .9]]) { sfx('breathIn', c); yield a; sfx('breathOut', c); yield b; }                    // 똑같은 박자 속에서, 한 사람이 자기 속도로 쉬는 숨
  h.face = 1; yield* s.say(h, '위층 누구 숨소리다.', 1.4); sfx('breathIn'); yield .9; sfx('breathOut'); yield* s.say(h, '이제 관을 끊어도 버틸 수 있겠어.', 1.6); s.hearts.forEach((m, i) => { m.vol = v[i]; }); s.focus = null; s.saved = true;
}
function* ride(s) { const h = s.player; h.auto = { x: (EL + 2.7) * T, v: 80 }; yield () => !h.auto; s.fadeTo = 1; sfx('doors'); sfx('lift'); yield .9; s.leave('wardBack'); yield 9; }
export default {
  id: 'icu', tune: 'asclepius', theme: 'ward', skin: 'y', amb: 'metro', floor: F, rows: p.rows, band: 13, aura: '#1f3a3e', pool: '#31504c', start: [3.4, F], pipes: PIPES,
  props: [['swingI1', 1.2, F, { id: 'exit' }], ['elev0', EL, F, { id: 'elev' }], ['breaker0', BK, 14.6, { id: 'breaker', glow: [26.7, 49.5, 18, '#c4502e', .8] }], ['valve0', VX, 16.2, { id: 'valve' }], ['riser0', PX, F, { id: 'riser' }], ['gauge', GX, 16, { id: 'gauge' }], ['stacks', C - 13, F], ['oldvent', C + 5.4, F], ['monitor', C - 7.8, F, { id: 'mOld' }], ['wardlamps', C - 3.2, 9.4 + 1.6, { id: 'ward' }], ['bigclock', C + 4.8, 12]],
  lamps: [[4, 8, .6], [EL + 2.7, 8, 1, 'e'], [PX + 2.6, 8, 1, 'p'], [C - 6, 4, .6], [C + 6, 4, .6]], cps: [[25.4, F]], shutters: [['L', X0 - 1, 8, 16]],
  uses: [{ x: BK + 1.1, y: F, r: 1.6, label: '차단기를 올린다', when: s => !s.flags.power, act: s => s.run(power(s)) }, { x: PX + .3, y: F, r: 1.8, label: '산소 배관을 용접한다', when: s => s.flags.power && !s.flags.welded, act: s => s.run(weld(s)) }, { x: VX + .9, y: F, r: 1.5, label: '산소 밸브를 연다', when: s => s.flags.welded && !s.flags.oxy, act: s => s.run(flow(s)) }, { x: EL + 2.7, y: F, r: 2, label: '병동으로 올라간다', when: s => s.flags.over, act: s => s.run(ride(s)) }],
  mark: s => { const f = s.flags; return f.over ? s.player.cx > (EL + 7) * T ? [EL + 2.7, 9] : null : !f.power ? [BK + 1.1, 10.2] : !f.welded ? [PX + .7, 9.4] : !f.oxy ? [VX + .9, 13] : null; },
  setup(s) {
    const f = s.flags, m = s.addActor('asclepius', C, F, { fixed: true }), b = s.addActor('sickbed', C, F, { fixed: true }); s.tubes = tubesOf(ARENA).map(q => ({ ...q, cut: 0, k: 1 })); s.ward = [1, 1, 1, 1]; s.glowK = 0; m.pose('turn', 0); b.pose('old', 0); addHeart(s, 'mOld', { bpm: 54, ph: 0, vol: .55, gold: 1 }); mine(s); if (f.met || f.over) f.power = f.welded = f.oxy = 1; if (f.power) { s.prop('breaker').n = 'breaker1'; lit(s); s.open('L'); } else { s.light('e', 0); s.light('p', 0); } if (f.welded) s.prop('riser').n = 'riser1'; s.lift = f.welded ? 1 : 0; s.gv = s.want = f.oxy ? .1 : f.closed ? -1.9 : -1.7;
    if (f.over) { s.prop('elev').n = 'elev1'; m.pose('close', -1, 1.2); b.pose('old', 0); s.tubes.forEach(q => { q.cut = 9; }); s.ward = [1.4, 1.4, 1.4, 1.4]; s.hearts[0].flat = 1; Object.assign(mineOf(s), { bpm: 63, base: 63, vary: 6 }); s.player.place((C - 7) * T, F * T); s.player.face = -1; }
    else if (f.met) { f.pulse = 44; m.pose('idle', -1, 5); s.player.place((X0 + 6) * T, F * T); s.shut('L', true); } else f.pulse = 48;
  },
  *enter(s) {
    const h = s.player; s.fadeTo = 0; if (s.flags.over) { ambience('ward'); return; } if (s.flags.met) { ambience('none'); yield .6; s.title = { t: 0, zone: '의술의 신', name: '아스클레피오스' }; begin(s); return; } if (s.cp >= 0) { yield .2; return; } h.auto = { x: 5.4 * T, v: 80 }; yield () => !h.auto; if (!s.flags.power) yield* s.say(h, '전기가 나갔네. 문도 승강기도 안 움직여.', 1.5);
  },
  tick(s, dt) {
    const h = s.player, x = h.cx / T, f = s.flags; cool(s, dt); s.gv += (s.want - s.gv) * Math.min(1, dt * 1.6);
    if (!f.closed && !f.welded) { for (let i = 0; i < 2; i++) if (Math.random() < dt * 60) s.fx.p.push({ x: (PX + .7) * T + (Math.random() - .5) * 8, y: WY + (i ? 5 : -5), vx: (Math.random() - .3) * 120, vy: -20 + (Math.random() - .5) * 60, g: -40, l: .5 + Math.random() * .4, c: i ? '#b9ccbf' : '#7d9a8c', z: 3 }); if ((s.st = (s.st || 0) + dt) > .6) { s.st = 0; if (Math.abs(x - PX) < 12) sfx('steam', .4); } }
    if (f.oxy && !f.met && !f.over && (s.br = (s.br ?? 3) - dt) < 0 && Math.abs(x - PX) < 14) { s.br = 2.2 + Math.random() * 1.6; s.bi = !s.bi; sfx(s.bi ? 'breathIn' : 'breathOut', .4); }
    if (s.cutscene) return; if (!f.oxy && x > X0 - 2.4) { h.x -= 2; h.vx = 0; s.once(f.power ? 'wait2' : 'wait', () => s.mutter(f.power ? '산소부터 살려 놓고 들어가자. 위층 사람들이 못 버텨.' : '문이 안 열려. 전기부터 살리자.', 2.4)); } if (s.cp >= 0 && !s.flags.over && !s.hush) { s.hush = 1; ambience('none'); } if (!s.flags.saw && !s.flags.met && x > X0 + 2) s.run(meet(s));
  },
  mid(ctx, cam, s) {
    const m = s.hearts[0], on = s.flags.over ? 0 : 1; goldTube(ctx, cam, [[0, 8.35 * T], [X0 * T, 8.35 * T]], m.ph, on); const k = s.lift * s.lift * (3 - 2 * s.lift), y = WY + (9.5 * T - WY) * k, a = (PX - 1.1) * T, b = (PX + 2.4) * T; goldTube(ctx, cam, [[0, 8.95 * T], [a, 8.95 * T], [a, y], [b, y], [b, 8.95 * T], [X0 * T, 8.95 * T]], m.ph, on);             // 한 줄이 벽에서 내려와 산소 배관을 뚫고 지나간다
    const g = s.prop('gauge'), gx = g.x + 17.5 / U - cam.x, gy = g.y + 17.5 / U - cam.y, q = s.gv + (s.flags.oxy ? Math.sin(s.t * 2.3) * .05 : 0); ctx.fillStyle = '#17242a'; for (let i = 0; i < 11; i++) ctx.dots(gx, gy, Math.round(Math.sin(q) * i), -Math.round(Math.cos(q) * i), 2, 2); ctx.fillStyle = '#c4432f'; ctx.dots(gx, gy, -1, -1, 4, 4); drawTubes(ctx, cam, s.tubes, m.ph, 1); drawWard(ctx, cam, s.prop('ward'), s.ward, s.t); drawWeld(ctx, cam, s); if (s.flags.scar && (!s.boss?.big || s.boss.big.part === 'omen')) drawScar(ctx, cam, C * T, F * T); s.boss?.paint(ctx, cam);
  },
  fore(ctx, cam, s) { const k = s.flags.over ? s.glowK : .55 + .45 * (s.hearts[0].kick || 0); if (k > .02) handGlow(ctx, C * T - cam.x, F * T - 30 - cam.y, k); },
  down,
};
/** 환자 위에 띄운 두 손 사이의 빛 */
function handGlow(ctx, x, y, k) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x - 12, y, 18, '#e0a040', k * .8); glow(ctx, x + 10, y, 18, '#e0a040', k * .8); glow(ctx, x, y + 2, 40, '#8a6428', k * .7); ctx.globalCompositeOperation = 'source-over'; }
