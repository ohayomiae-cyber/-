// ⑤ 지하 집중치료실. 병동에서 내려온 관이 낡은 침대 하나로 모인다. 아스클레피오스는 침대 뒤에서 일어나지 않는다
import { F, H, T, Plan, mine } from './common.js';
import { Asclepius, drawTubes, drawWard, tubesOf } from '../../game/asclepius.js';
import { addHeart, goldTube } from '../../game/hospital.js';
import { glow } from '../../core/assets.js';
import { ambience, sfx } from '../../core/audio.js';

const X0 = 22, X1 = 52, C = 37, W = 54, ARENA = { x0: X0 * T, x1: X1 * T, y: F * T }, L = X0 + .5, R = X1 - .5, TOP = 8.3;
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, 8, X0 - 1, F - 1, ':').box(X0, 4, X1 - 1, F - 1, ':');
const PIPES = [{ pts: [[L, 15.8], [L, TOP], [R, TOP], [R, 15.8]], joints: [[L, 15, 1, 0], [L, 11.4, 1, 0], ...[25.4, 28.4, 31.4, C, 42.6, 45.6, 48.6].map(x => [x, TOP, 0, 1]), [R, 11.4, -1, 0], [R, 15, -1, 0]] }];
const man = s => s.actors.find(a => a.sheet === 'asclepius'), bed = s => s.actors.find(a => a.sheet === 'sickbed'), MAN = a => ({ get cx() { return a.x; }, get foot() { return a.y; }, get top() { return a.y - 68; } });

function* meet(s) {
  const h = s.player, m = man(s), b = bed(s), who = MAN(m); s.flags.saw = 1; h.vx = 0; s.shut('L'); h.auto = { x: 27.6 * T, v: 70 }; s.focus = { x: C * T, foot: F * T }; yield 1.5; m.pose('idle', 0); sfx('rattle', .5); yield .5; m.pose('idle', -1, 5); yield () => !h.auto; h.face = 1; yield .8;           // 등 뒤의 금빛 뱀이 먼저 고개를 돌린다
  yield* s.say(h, '위에 있는 사람들도 죽어 가. 줄을 풀어.', 1.7); yield .7; yield* s.say(who, '잠깐만. 방금 내 손을 잡았어.', 1.9); yield .5;
  b.pose('finger', 0); yield .5; b.pose('finger', 1); yield .2; b.pose('finger', 2); s.flags.pulse = 44; s.showPulse = 1; sfx('beep', 1, .8); yield 1; b.pose('finger', 1); yield .2; b.pose('finger', 0); yield .5;                    // 손가락이 정말로 움직인다. 같은 순간 동료의 숫자가 떨어진다
  h.pose = ['use', 0]; yield 1; h.pose = null; b.pose('old', 0); yield* s.say(h, '…동료가 위에 있어. 여기서 끊어야겠다.', 1.5); s.showPulse = 0; s.title = { t: 0, zone: '의술의 신', name: '아스클레피오스' }; sfx('rattle'); yield 1.9; begin(s);
}
function begin(s) { s.flags.met = 1; s.bounds = [ARENA.x0, ARENA.x1]; s.boss = new Asclepius(ARENA, s, man(s), bed(s)); s.tubes = s.boss.tubes; s.ward = s.boss.ward; s.saved = true; }

function* down(s) {                                                    // 마지막 관이 끊어진 뒤에도 그는 자기 힘으로 몇 번 더 기운을 불어넣는다
  const h = s.player, m = man(s), b = bed(s), who = MAN(m); s.msg = s.aside = null; h.vx = 0; s.flags.over = 1; for (const q of s.hearts) if (q.id !== 'mine') q.mute = 1; m.pose('strain', 0); yield 1.2; s.boss = null; s.focus = { x: C * T, foot: F * T }; h.auto = { x: (h.cx < C * T ? 29.6 : 44.4) * T, v: 80 }; yield () => !h.auto; h.face = Math.sign(C * T - h.cx) || 1;
  for (const [a, w, v] of [[.42, .7, 1], [.42, .9, .85], [.5, 1.2, .7], [.6, 1.7, .5], [.7, 2.3, .3]]) { m.pose('press', 1); sfx('breathOut', v); b.pose('old', v > .4 ? 1 : 0); s.glowK = v; yield a; m.pose('press', 0); b.pose('old', 0); s.glowK = 0; yield w; }
  s.hearts.find(q => q.id === 'mOld').flat = 1; b.pose('finger', 0); yield 2.6; s.focus = { x: C * T, foot: F * T + 6 }; yield 1.4; b.pose('old', 0); m.pose('rest', -1, 1.6); yield 3;                        // 이불 밖의 손은 다시 움직이지 않는다. 한참 지나서야 자기 손을 내린다
  m.pose('clock', 0); yield .8; s.focus = { x: C * T, foot: 15.4 * T }; yield 2.2; yield* s.say(who, '사망 시각….', 1.5); yield 1; yield* s.say(who, '오전 네 시 십칠 분.', 2.2); yield .8; s.focus = { x: C * T, foot: F * T }; m.pose('close', -1, 1.2); yield 2.6;
  s.flags.pulse = 63; s.showPulse = 1; Object.assign(mineOf(s), { bpm: 63, base: 63, vary: 6, mute: 0, vol: .7, x: undefined }); h.pose = ['use', 0]; yield 3.4; h.pose = null; s.showPulse = 0; s.focus = null; s.bounds = null; s.open('L'); s.saved = true; ambience('ward');
}
const mineOf = s => s.hearts.find(q => q.id === 'mine');
/** 근무 일지. 이 환자가 누구인지, 왜 아직도 여기에 있는지 */
function* log(s) {
  const h = s.player; h.face = 1; h.pose = ['use', 0]; yield .3; sfx('ui'); yield* s.say(null, '“04시 00분. 제우스 님 지시로 병원 전력 차단. 지하 집중치료실 호흡기 정지.”', 2); yield* s.say(null, '“아스클레피오스 선생님이 손으로 호흡을 이어 가는 중. 교대를 거부하심.”', 2); h.pose = null; yield .2; yield* s.say(h, '이 뒤로는 아무도 안 적었네.', 1.4); s.flags.log = 1;
}
export default {
  id: 'icu', theme: 'ward', skin: 'y', amb: 'metro', floor: F, rows: p.rows, band: 13, aura: '#1f3a3e', pool: '#31504c', start: [3.4, F], pipes: PIPES,
  props: [['swingI1', 1.2, F, { id: 'exit' }], ['cabinet', 9.4, F], ['tray', 13.6, F, { id: 'log' }], ['oldvent', C + 5.4, F], ['monitor', C - 7.8, F, { id: 'mOld' }], ['wardlamps', C - 3.2, 9.4 + 1.6, { id: 'ward' }], ['bigclock', C + 4.8, 12]],
  lamps: [[6, 8, 1], [16, 8, .6], [31, 4, .6], [43, 4, .6]], cps: [[7.4, F]], shutters: [['L', X0 - 1, 8, 16, true]],
  uses: [{ x: 15, y: F, r: 1.7, label: '근무 일지를 본다', when: s => !s.flags.saw, act: s => s.run(log(s)) }],
  mark: s => s.flags.over ? s.player.cx > 9 * T ? null : [3.3, 9] : s.flags.log || s.flags.saw ? null : [15, 11.4],
  setup(s) {
    const f = s.flags, m = s.addActor('asclepius', C, F, { fixed: true }), b = s.addActor('sickbed', C, F, { fixed: true }); s.tubes = tubesOf(ARENA).map(q => ({ ...q, cut: 0, k: 1 })); s.ward = [1, 1, 1, 1]; s.glowK = 0; m.pose('turn', 0); b.pose('old', 0); addHeart(s, 'mOld', { bpm: 54, ph: 0, vol: .55, gold: 1 }); mine(s);
    if (f.over) { m.pose('close', -1, 1.2); b.pose('old', 0); s.tubes.forEach(q => { q.cut = 9; }); s.ward = [1.4, 1.4, 1.4, 1.4]; s.hearts[0].flat = 1; Object.assign(mineOf(s), { bpm: 63, base: 63, vary: 6 }); s.player.place(30 * T, F * T); s.player.face = -1; }
    else if (f.met) { f.pulse = 44; m.pose('idle', -1, 5); s.player.place(28 * T, F * T); s.shut('L', true); } else f.pulse = 48;
  },
  *enter(s) {
    const h = s.player; s.fadeTo = 0; if (s.flags.over) { ambience('ward'); return; } if (s.flags.met) { ambience('none'); yield .6; s.title = { t: 0, zone: '의술의 신', name: '아스클레피오스' }; begin(s); return; } if (s.cp >= 0) { yield .2; return; } h.auto = { x: 5.4 * T, v: 80 }; yield () => !h.auto;
  },
  tick(s) {
    const h = s.player, x = h.cx / T; if (s.cutscene) return; if (s.cp >= 0 && !s.flags.over && !s.hush) { s.hush = 1; ambience('none'); } if (!s.flags.saw && !s.flags.met && x > X0 + 2) s.run(meet(s));
    if (s.flags.over && x < 4) { s.fadeTo = 1; s.leave('plantBack'); }
  },
  mid(ctx, cam, s) {
    const m = s.hearts[0], on = s.flags.over ? 0 : 1; for (const y of [8.35, 8.95]) goldTube(ctx, cam, [[0, y * T], [X0 * T, y * T]], m.ph, on); drawTubes(ctx, cam, s.tubes, m.ph, 1); drawWard(ctx, cam, s.prop('ward'), s.ward, s.t);
  },
  fore(ctx, cam, s) { const k = s.flags.over ? s.glowK : .55 + .45 * (s.hearts[0].kick || 0); if (k > .02) handGlow(ctx, C * T - cam.x, F * T - 30 - cam.y, k); },
  down,
};
/** 환자 위에 띄운 두 손 사이의 빛 */
function handGlow(ctx, x, y, k) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x - 12, y, 18, '#e0a040', k * .8); glow(ctx, x + 10, y, 18, '#e0a040', k * .8); glow(ctx, x, y + 2, 40, '#8a6428', k * .7); ctx.globalCompositeOperation = 'source-over'; }
