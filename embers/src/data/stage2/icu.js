// ⑦ 지하 집중치료실. 병동에서 내려온 관이 낡은 침대 하나로 모인다. 아스클레피오스는 침대 뒤에서 일어나지 않는다.
// 들어가는 길에 전선관을 이어 승강기를 살려 두면, 싸움이 끝난 뒤 곧장 병동으로 올라간다
import { F, H, T, Plan, cool, drawWeld, mine, weldAt } from './common.js';
import { Asclepius, drawTubes, drawWard, tubesOf } from '../../game/asclepius.js';
import { addHeart, goldTube } from '../../game/hospital.js';
import { glow } from '../../core/assets.js';
import { ambience, sfx } from '../../core/audio.js';

const X0 = 28, X1 = 58, C = 43, W = 60, EL = 9.8, PX = 17.4, CX = 21.2, ARENA = { x0: X0 * T, x1: X1 * T, y: F * T }, L = X0 + .5, R = X1 - .5, TOP = 8.3;
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, 8, X0 - 1, F - 1, ':').box(X0, 4, X1 - 1, F - 1, ':');
const PIPES = [{ pts: [[L, 15.8], [L, TOP], [R, TOP], [R, 15.8]], joints: [[L, 15, 1, 0], [L, 11.4, 1, 0], ...[-11.6, -8.6, -5.6, 0, 5.6, 8.6, 11.6].map(d => C + d).map(x => [x, TOP, 0, 1]), [R, 11.4, -1, 0], [R, 15, -1, 0]] }];
const man = s => s.actors.find(a => a.sheet === 'asclepius'), bed = s => s.actors.find(a => a.sheet === 'sickbed'), MAN = a => ({ get cx() { return a.x; }, get foot() { return a.y; }, get top() { return a.y - 68; } });

function* meet(s) {
  const h = s.player, m = man(s), b = bed(s), who = MAN(m); s.flags.saw = 1; h.vx = 0; s.shut('L'); h.auto = { x: (C - 9.4) * T, v: 70 }; s.focus = { x: C * T, foot: F * T }; yield 1.5; m.pose('idle', 0); sfx('rattle', .5); yield .5; m.pose('idle', -1, 5); yield () => !h.auto; h.face = 1; yield .8;           // 등 뒤의 금빛 뱀이 먼저 고개를 돌린다
  yield* s.say(h, '기록 봤어. 이 사람, 오래전에 이미 떠났잖아.', 1.8); yield .5; yield* s.say(who, '아니야. 맥이 멎었을 때도 내 손을 쥐고 있었어.', 2.1); s.focus = { x: (C - 9) * T, foot: F * T }; yield .5; yield* s.say(who, '하루만 더 해 보자고 했지. 그게 여기까지 왔어.', 2); yield 1; s.focus = { x: C * T, foot: F * T }; yield .7;              // 침대 곁에 허리 높이로 쌓인 경과 기록
  yield* s.say(h, '그래서 위에 있는 사람들 걸 끌어다 쓰는 거야?', 1.6); yield* s.say(who, '나눠 받는 거야. 아무도 안 죽을 만큼만.', 1.8); yield .4;
  yield* s.say(h, '위에 있는 사람들도 죽어 가. 줄을 풀어.', 1.7); yield .7; yield* s.say(who, '잠깐만. 방금 내 손을 잡았어.', 1.9); yield .5;
  b.pose('finger', 0); yield .5; b.pose('finger', 1); yield .2; b.pose('finger', 2); s.flags.pulse = 44; s.showPulse = 1; sfx('beep', 1, .8); yield 1; b.pose('finger', 1); yield .2; b.pose('finger', 0); yield .5;                    // 손가락이 정말로 움직인다. 같은 순간 동료의 숫자가 떨어진다
  h.pose = ['use', 0]; yield 1; h.pose = null; b.pose('old', 0); yield* s.say(h, '…동료가 위에 있어. 여기서 끊어야겠다.', 1.5); s.showPulse = 0; s.title = { t: 0, zone: '의술의 신', name: '아스클레피오스' }; sfx('rattle'); yield 1.9; begin(s);
}
function begin(s) { s.flags.met = 1; s.bounds = [ARENA.x0, ARENA.x1]; s.boss = new Asclepius(ARENA, s, man(s), bed(s)); s.tubes = s.boss.tubes; s.ward = s.boss.ward; s.saved = true; }

function* down(s) {                                                    // 마지막 관이 끊어진 뒤에도 그는 자기 힘으로 몇 번 더 기운을 불어넣는다
  const h = s.player, m = man(s), b = bed(s), who = MAN(m); s.msg = s.aside = null; h.vx = 0; s.flags.over = 1; for (const q of s.hearts) if (q.id !== 'mine') q.mute = 1; m.pose('strain', 0); yield 1.2; s.boss = null; s.focus = { x: C * T, foot: F * T }; h.auto = { x: (h.cx < C * T ? C - 7.4 : C + 7.4) * T, v: 80 }; yield () => !h.auto; h.face = Math.sign(C * T - h.cx) || 1;
  for (const [a, w, v] of [[.42, .7, 1], [.42, .9, .85], [.5, 1.2, .7], [.6, 1.7, .5], [.7, 2.3, .3]]) { m.pose('press', 1); sfx('breathOut', v); b.pose('old', v > .4 ? 1 : 0); s.glowK = v; yield a; m.pose('press', 0); b.pose('old', 0); s.glowK = 0; yield w; }
  s.hearts.find(q => q.id === 'mOld').flat = 1; b.pose('finger', 0); yield 2.6; s.focus = { x: C * T, foot: F * T + 6 }; yield 1.4; b.pose('old', 0); m.pose('rest', -1, 1.6); yield 1.6; s.photo = { n: 'grip1', t: 0 }; yield 3; yield* s.say(who, '쥐고 있던 건… 나였구나.', 2.2); s.photo = null; yield 1.8;                        // 이불 밖의 손은 다시 움직이지 않는다. 환자의 손은 펴져 있고, 놓지 않은 것은 자기 손이었다
  m.pose('clock', 0); yield .8; s.focus = { x: C * T, foot: 15.4 * T }; yield 2.2; yield* s.say(who, '사망 시각….', 1.5); yield 1; yield* s.say(who, '오전 네 시 십칠 분.', 2.2); yield .8; s.focus = { x: C * T, foot: F * T }; m.pose('close', -1, 1.2); yield 2.6;
  s.flags.pulse = 63; s.showPulse = 1; Object.assign(mineOf(s), { bpm: 63, base: 63, vary: 6, mute: 0, vol: .7, x: undefined }); h.pose = ['use', 0]; yield 3.4; h.pose = null; s.showPulse = 0; s.bounds = null; s.open('L'); ambience('ward'); s.focus = { x: (EL + 5) * T, foot: F * T }; yield .8; s.prop('cover').n = 'cover1'; sfx('green'); s.prop('elev').n = 'elev1'; sfx('doors'); yield 1.4; s.focus = null; s.saved = true;                                   // 아까 살려 둔 승강기가 문을 열고 기다린다
}
const mineOf = s => s.hearts.find(q => q.id === 'mine');
/** 끊긴 전선관을 잇는다. 승강기와 집중치료실 문이 함께 살아난다 */
function* power(s) {
  const h = s.player; yield* weldAt(s, PX - .9, (PX + 1.05) * T, F * T - 56, () => { s.prop('pipe').n = 'pipeV1'; s.flags.power = 1; }); sfx('lamp'); s.light('e', 1); s.prop('elev').glow = [44, 50, 70, '#a8842e', .8]; s.focus = { x: (EL + 3) * T, foot: F * T }; yield .9; yield* s.say(h, '승강기도 살아났네. 올라갈 땐 이걸 타면 되겠다.', 1.7); s.focus = { x: (X0 - 2) * T, foot: F * T }; yield .6; s.open('L'); yield .9; s.focus = null; s.saved = true;
}
/** 덮개 안쪽. 대사는 없다. 오래된 자국도 방금 남긴 자국도 끝이 같은 갈고리 모양이다 */
function* clue(s) {
  const h = s.player, c = s.prop('cover'); h.auto = { x: (CX + .4) * T, v: 70 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; sfx('squeak'); yield .5; s.photo = { n: 'weld0', t: 0 }; yield 1.3; s.photo.n = 'weld1'; sfx('ui'); yield 3; for (const n of [2, 3, 4]) { s.photo.n = 'weld' + n; if (n === 2) sfx('step'); yield .55; } yield .5; s.photo.n = 'weld1'; yield 1.8; s.photo.n = 'weld5'; sfx('land', .5); yield .5; s.photo = null; c.n = 'cover0'; sfx('land', .6); s.flags.clue = 1; yield .6; h.pose = null; yield .4;
}
function* ride(s) { const h = s.player; h.auto = { x: (EL + 2.7) * T, v: 80 }; yield () => !h.auto; s.fadeTo = 1; sfx('doors'); sfx('lift'); yield .9; s.leave('wardBack'); yield 9; }
export default {
  id: 'icu', theme: 'ward', skin: 'y', amb: 'metro', floor: F, rows: p.rows, band: 13, aura: '#1f3a3e', pool: '#31504c', start: [3.4, F], pipes: PIPES,
  props: [['swingI1', 1.2, F, { id: 'exit' }], ['elev0', EL, F, { id: 'elev' }], ['pipeV0', PX, F, { id: 'pipe' }], ['cover0', CX, 15.4, { id: 'cover' }], ['stacks', C - 13, F], ['oldvent', C + 5.4, F], ['monitor', C - 7.8, F, { id: 'mOld' }], ['wardlamps', C - 3.2, 9.4 + 1.6, { id: 'ward' }], ['bigclock', C + 4.8, 12]],
  lamps: [[4, 8, .6], [EL + 2.7, 8, 1, 'e'], [CX + 1.4, 8, .6], [C - 6, 4, .6], [C + 6, 4, .6]], cps: [[24.4, F]], shutters: [['L', X0 - 1, 8, 16]],
  uses: [{ x: PX + 1, y: F, r: 1.8, label: '전선관을 용접한다', when: s => !s.flags.power, act: s => s.run(power(s)) }, { x: CX + 1.4, y: F, r: 1.5, label: '덮개 안을 본다', when: s => s.flags.over && !s.flags.clue, act: s => s.run(clue(s)) }, { x: EL + 2.7, y: F, r: 2, label: '병동으로 올라간다', when: s => s.flags.over, act: s => s.run(ride(s)) }],
  mark: s => s.flags.over ? s.player.cx > (EL + 7) * T ? [EL + 2.7, 9] : null : s.flags.power ? null : [PX + 1, 10.4],
  setup(s) {
    const f = s.flags, m = s.addActor('asclepius', C, F, { fixed: true }), b = s.addActor('sickbed', C, F, { fixed: true }); s.tubes = tubesOf(ARENA).map(q => ({ ...q, cut: 0, k: 1 })); s.ward = [1, 1, 1, 1]; s.glowK = 0; m.pose('turn', 0); b.pose('old', 0); addHeart(s, 'mOld', { bpm: 54, ph: 0, vol: .55, gold: 1 }); mine(s); if (f.met || f.over) f.power = 1; if (f.power) { s.prop('pipe').n = 'pipeV1'; s.prop('elev').glow = [44, 50, 70, '#a8842e', .8]; s.open('L'); } else s.light('e', 0);
    if (f.over) { s.prop('elev').n = 'elev1'; s.prop('cover').n = f.clue ? 'cover0' : 'cover1'; m.pose('close', -1, 1.2); b.pose('old', 0); s.tubes.forEach(q => { q.cut = 9; }); s.ward = [1.4, 1.4, 1.4, 1.4]; s.hearts[0].flat = 1; Object.assign(mineOf(s), { bpm: 63, base: 63, vary: 6 }); s.player.place((C - 7) * T, F * T); s.player.face = -1; }
    else if (f.met) { f.pulse = 44; m.pose('idle', -1, 5); s.player.place((X0 + 6) * T, F * T); s.shut('L', true); } else f.pulse = 48;
  },
  *enter(s) {
    const h = s.player; s.fadeTo = 0; if (s.flags.over) { ambience('ward'); return; } if (s.flags.met) { ambience('none'); yield .6; s.title = { t: 0, zone: '의술의 신', name: '아스클레피오스' }; begin(s); return; } if (s.cp >= 0) { yield .2; return; } h.auto = { x: 5.4 * T, v: 80 }; yield () => !h.auto; if (!s.flags.power) yield* s.say(h, '전기가 나갔네. 문도 승강기도 안 움직여.', 1.5);
  },
  tick(s, dt) {
    const h = s.player, x = h.cx / T; cool(s, dt); if (s.cutscene) return; if (s.cp >= 0 && !s.flags.over && !s.hush) { s.hush = 1; ambience('none'); } if (!s.flags.saw && !s.flags.met && x > X0 + 2) s.run(meet(s));
  },
  mid(ctx, cam, s) {
    const m = s.hearts[0], on = s.flags.over ? 0 : 1; for (const y of [8.35, 8.95]) goldTube(ctx, cam, [[0, y * T], [X0 * T, y * T]], m.ph, on); drawTubes(ctx, cam, s.tubes, m.ph, 1); drawWard(ctx, cam, s.prop('ward'), s.ward, s.t); drawWeld(ctx, cam, s);
  },
  fore(ctx, cam, s) { const k = s.flags.over ? s.glowK : .55 + .45 * (s.hearts[0].kick || 0); if (k > .02) handGlow(ctx, C * T - cam.x, F * T - 30 - cam.y, k); },
  down,
};
/** 환자 위에 띄운 두 손 사이의 빛 */
function handGlow(ctx, x, y, k) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x - 12, y, 18, '#e0a040', k * .8); glow(ctx, x + 10, y, 18, '#e0a040', k * .8); glow(ctx, x, y + 2, 40, '#8a6428', k * .7); ctx.globalCompositeOperation = 'source-over'; }
